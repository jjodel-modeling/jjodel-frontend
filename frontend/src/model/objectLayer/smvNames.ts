/**
 * smvNames — the flat identifiers front end C gives the elements of a model
 * and the literals of its enumerations, with their inverse
 * (docs/discovery/discovery_2026-11-27_object_layer_frontend_c_petri.md §4).
 *
 * An element's base name is its handle name, the model's `name` for the model
 * id, `<node>_<edge>` for a fused transition `node#edge`, else its id. It is
 * sanitized to `[A-Za-z][A-Za-z0-9_]*`: every other character becomes `_`, a
 * leading non-letter gets `e_`, a nuXmv keyword or a name the back end fixes
 * gets a trailing `_`. Two tables, one for elements and one for literals, each
 * injective: a clash gets `_2`, `_3`, … in order of first use. The back end
 * still checks the names it composes from these (`olToSmv.ts`, `name-collision`).
 * Pure.
 */

import type { SimSnapshot } from '../simulation/guardContext';

/** A copy of the keyword list of `olToSmv.ts`, which does not export it, plus the back end's fixed names. */
const RESERVED = new Set([
    'MODULE', 'DEFINE', 'MDEFINE', 'CONSTANTS', 'VAR', 'IVAR', 'FROZENVAR', 'INIT', 'TRANS', 'INVAR', 'SPEC', 'CTLSPEC',
    'LTLSPEC', 'PSLSPEC', 'COMPUTE', 'NAME', 'INVARSPEC', 'FAIRNESS', 'JUSTICE', 'COMPASSION', 'ISA', 'ASSIGN',
    'CONSTRAINT', 'SIMPWFF', 'CTLWFF', 'LTLWFF', 'PSLWFF', 'COMPWFF', 'IN', 'MIN', 'MAX', 'MIRROR', 'PRED',
    'PREDICATES', 'process', 'array', 'of', 'boolean', 'integer', 'real', 'word', 'word1', 'bool', 'signed',
    'unsigned', 'extend', 'resize', 'sizeof', 'uwconst', 'swconst', 'EX', 'AX', 'EF', 'AF', 'EG', 'AG', 'E', 'F',
    'O', 'G', 'H', 'X', 'Y', 'Z', 'A', 'U', 'S', 'V', 'T', 'BU', 'EBF', 'ABF', 'EBG', 'ABG', 'case', 'esac', 'mod',
    'next', 'init', 'union', 'in', 'xor', 'xnor', 'self', 'TRUE', 'FALSE', 'count', 'abs', 'max', 'min', 'toint',
    'floor', 'typeof', 'READ', 'WRITE', 'CONSTARRAY', 'time', 'clock', 'FUN', 'ITYPE',
    'sel', 'ev', 'eps', 'idle', 'halted', 'any_enabled', 'halting', 'input',
]);

/** `raw` as an identifier `[A-Za-z][A-Za-z0-9_]*` that is neither a keyword nor a fixed name. */
export function smvIdentifier(raw: string): string {
    let s = raw.replace(/[^A-Za-z0-9_]/g, '_');
    if (!/^[A-Za-z]/.test(s)) s = `e_${s}`;
    if (RESERVED.has(s)) s = `${s}_`;
    return s;
}

function nameOf(handle: unknown): string | null {
    const n = handle !== null && typeof handle === 'object' ? (handle as { name?: unknown }).name : undefined;
    return typeof n === 'string' && n !== '' ? n : null;
}

/** The unsanitized name of an element: its handle name, the model's name, `<node>_<edge>` when fused, else the id. */
export function elementBaseName(snapshot: SimSnapshot, id: string): string {
    if (id === snapshot.modelId) return nameOf(snapshot.model) ?? id;
    const own = nameOf(snapshot.handleById.get(id));
    if (own !== null) return own;
    const hash = id.indexOf('#');
    if (hash > 0) return `${elementBaseName(snapshot, id.slice(0, hash))}_${elementBaseName(snapshot, id.slice(hash + 1))}`;
    return id;
}

export interface SmvNameTable {
    /** Element id → identifier. */
    readonly element: ReadonlyMap<string, string>;
    /** Identifier → element id. */
    readonly elementOf: ReadonlyMap<string, string>;
    /** Literal → constant. */
    readonly literal: ReadonlyMap<string, string>;
    /** Constant → literal. */
    readonly literalOf: ReadonlyMap<string, string>;
}

/** One injective table: first use wins, a clash gets `_2`, `_3`, …. */
class Table {
    readonly to = new Map<string, string>();
    readonly from = new Map<string, string>();

    get(key: string, base: string): string {
        const known = this.to.get(key);
        if (known !== undefined) return known;
        let name = base;
        for (let i = 2; this.from.has(name); i++) name = `${base}_${i}`;
        this.to.set(key, name);
        this.from.set(name, key);
        return name;
    }
}

/** The names of one translation, handed out in order of first use. */
export class SmvNamer {
    private readonly elements = new Table();
    private readonly literals = new Table();

    constructor(private readonly snapshot: SimSnapshot) {}

    /** The identifier of the element `id`. */
    element(id: string): string {
        return this.elements.get(id, smvIdentifier(elementBaseName(this.snapshot, id)));
    }

    /** The identifier of the element `id` from a base of the caller's (`raw`, sanitized); same table as `element`. */
    elementAs(id: string, raw: string): string {
        return this.elements.get(id, smvIdentifier(raw));
    }

    /** The constant of the enumeration literal `value`. */
    literal(value: string): string {
        return this.literals.get(value, smvIdentifier(value));
    }

    table(): SmvNameTable {
        return {
            element: new Map(this.elements.to),
            elementOf: new Map(this.elements.from),
            literal: new Map(this.literals.to),
            literalOf: new Map(this.literals.from),
        };
    }
}
