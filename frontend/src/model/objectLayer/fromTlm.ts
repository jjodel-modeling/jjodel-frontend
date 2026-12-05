/**
 * fromTlm: a Transaction-Level Modeling model (`public/examples/syncrtl/tlm/TLM.ecore`, R-HWF-12) as an
 * `OlProgram`, so that the back end (`olToSmv.ts`) prints it as nuXmv (lane L4, P-2026-12-05-0006;
 * docs/discovery/discovery_2026-12-04_tlm.md §3, docs/discovery/discovery_2026-12-05_brief2tlm.md §4).
 *
 * The TLM concepts are OL-Core's, so the bridge is close to an identity:
 * - a component class is an `OlClass`: its states are state attributes, its params frozen attributes, its references
 *   frozen references; an operation keeps its guard, parameters, parallel assignment, `halt` and `haltWhen`;
 * - the decode marker (inputName, mask, match) becomes guard conjuncts, one slice comparison per maximal run of mask
 *   bits, as the q2 probe wrote them (JjEL cannot parse `x.and(y)`, gap G3);
 * - the transaction marker and the origin are not semantics: they go to the operation's comment on every object of
 *   the class;
 * - a property formula is JjEL: the identifier `halted` is the back end's halt flag, the calls G, F, X, U and the
 *   CTL operators are the temporal skeleton, `not`, `and` and `or` over them stay in it, anything else is an atom.
 * The step is `interleave`: one operation per step, no clock.
 *
 * Expressions are JjEL text and are parsed here; a text that does not parse, or an element without what OL-Core
 * needs, is a defect and the program is refused (no throw). Input: the model as a plain object tree, one object
 * per element with its features by name (single containments as an object or a one-element list). Pure.
 */

import { parseAction, parseExpressionStrict } from '../../jjel/parser/parser';
import type { JjelExpression } from '../../jjel/types/ast';
import type {
    OlAction, OlAttribute, OlClass, OlDefect, OlFeature, OlFormula, OlInput, OlObject, OlOperation, OlParameter,
    OlProgram, OlReference, OlSpec, OlSpecKind, OlType, OlValue,
} from './olTypes';

/** A TLM element as a plain object: the features of TLM.ecore by name. */
export type TlmElement = Readonly<Record<string, unknown>>;

export type FromTlmResult =
    | { readonly ok: true; readonly program: OlProgram }
    | { readonly ok: false; readonly defects: readonly OlDefect[] };

const UNARY_TEMPORAL = new Set(['G', 'F', 'X', 'AG', 'AF', 'AX', 'EG', 'EF', 'EX']);

const many = (v: unknown): TlmElement[] => (v == null ? [] : Array.isArray(v) ? v.filter(x => x != null) : [v]) as TlmElement[];
const one = (v: unknown): TlmElement | undefined => many(v)[0];
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v : undefined);
const num = (v: unknown): number | undefined => (v == null || v === '' ? undefined : Number(v));

/** Decode as slice comparisons over the input, one per maximal run of set mask bits; empty for a zero mask. */
export function decodeConditions(input: string, mask: bigint, match: bigint, width: number): string[] {
    const conds: string[] = [];
    let b = 0;
    while (b < width) {
        if (((mask >> BigInt(b)) & 1n) === 0n) { b++; continue; }
        let hi = b;
        while (hi + 1 < width && ((mask >> BigInt(hi + 1)) & 1n) === 1n) hi++;
        const w = hi - b + 1;
        const v = (match >> BigInt(b)) & ((1n << BigInt(w)) - 1n);
        conds.push(`input.${input}.slice(${hi}, ${b}) == bits(${w}, ${v})`);
        b = hi + 1;
    }
    return conds;
}

export function fromTlm(model: TlmElement): FromTlmResult {
    const defects: OlDefect[] = [];
    const defect = (code: string, message: string): void => { defects.push({ code, message }); };

    const expr = (source: string, where: string): JjelExpression | undefined => {
        const r = parseExpressionStrict(source);
        if (!r.expression || r.errors.length > 0) {
            defect('tlm-parse', `${where}: cannot parse '${source.slice(0, 160)}': ${r.errors.map(e => e.message).join('; ')}`);
            return undefined;
        }
        return r.expression;
    };

    const typeOf = (t: TlmElement, where: string): OlType | undefined => {
        switch (t.type) {
            case 'boolean': return { kind: 'boolean' };
            case 'enum': {
                const literals = (str(t.literals) ?? '').split(/\s+/).filter(Boolean);
                if (literals.length === 0) { defect('tlm-type', `${where}: an enum without literals`); return undefined; }
                return { kind: 'enum', literals };
            }
            case 'range': {
                const lo = num(t.lo), hi = num(t.hi);
                if (lo === undefined || hi === undefined || !(lo <= hi)) { defect('tlm-type', `${where}: a range needs lo <= hi`); return undefined; }
                return { kind: 'range', lo, hi };
            }
            case 'word': {
                const width = num(t.width);
                if (width === undefined || !(width > 0)) { defect('tlm-type', `${where}: a word needs a positive width`); return undefined; }
                return { kind: 'word', width, signed: t.signed === true };
            }
            default:
                defect('tlm-type', `${where}: no type`);
                return undefined;
        }
    };

    const named = (e: TlmElement, kind: string): string => {
        const n = str(e.name);
        if (!n) defect('tlm-shape', `a ${kind} without a name`);
        return n ?? `?${kind}`;
    };

    // ---- inputs, first: decode reads their widths
    const inputs: OlInput[] = [];
    for (const i of many(model.inputs)) {
        const name = named(i, 'input');
        const type = typeOf(i, `input ${name}`);
        if (type) inputs.push({ name, type });
    }
    const inputWidth = new Map(inputs.map(i => [i.name, i.type.kind === 'word' ? i.type.width : 0]));

    // ---- classes
    const comments = new Map<string, Record<string, string>>();
    const classes: OlClass[] = [];
    for (const c of many(model.classes)) {
        const cname = named(c, 'class');
        const features: OlFeature[] = [];
        for (const s of many(c.states)) {
            const name = named(s, 'state');
            const type = typeOf(s, `${cname}.${name}`);
            const init = str(s.init);
            const defaultValue = init === undefined ? undefined : expr(init, `${cname}.${name} init`);
            if (type) features.push({ kind: 'attribute', name, type, isFrozen: false, ...(defaultValue ? { defaultValue } : {}) } satisfies OlAttribute);
        }
        for (const p of many(c.params)) {
            const name = named(p, 'param');
            const type = typeOf(p, `${cname}.${name}`);
            if (type) features.push({ kind: 'attribute', name, type, isFrozen: true } satisfies OlAttribute);
        }
        for (const r of many(c.refs)) {
            const name = named(r, 'reference');
            const target = str(r.target);
            if (!target) { defect('tlm-shape', `${cname}.${name}: a reference without a target`); continue; }
            features.push({ kind: 'reference', name, target, lower: num(r.lower) ?? 1, upper: num(r.upper) ?? 1 } satisfies OlReference);
        }
        const operations: OlOperation[] = [];
        const notes: Record<string, string> = {};
        for (const o of many(c.operations)) {
            const oname = named(o, 'operation');
            const where = `${cname}.${oname}`;
            const conjuncts: string[] = [];
            const guard = str(o.guard);
            if (guard !== undefined && guard.trim() !== 'true') conjuncts.push(guard);
            const dec = one(o.decode);
            if (dec) {
                const input = str(dec.inputName);
                const width = input === undefined ? undefined : inputWidth.get(input);
                if (!input || !width) defect('tlm-decode', `${where}: decode on '${input ?? ''}', not a word input`);
                else conjuncts.push(...decodeConditions(input, BigInt(String(dec.mask ?? 0)), BigInt(String(dec.match ?? 0)), width));
            }
            const pre = conjuncts.length === 0 ? undefined
                : expr(conjuncts.length === 1 ? conjuncts[0] : conjuncts.map(x => `(${x})`).join(' and '), `${where} guard`);
            const params: OlParameter[] = [];
            for (const p of many(o.params)) {
                const name = named(p, 'parameter');
                const type = typeOf(p, `${where}(${name})`);
                if (type) params.push({ name, type });
            }
            const body: OlAction[] = [];
            for (const a of many(o.body)) {
                const target = str(a.target), value = str(a.value);
                if (!target || !value) { defect('tlm-shape', `${where}: an assignment without target or value`); continue; }
                const r = parseAction(`${target} := ${value}`);
                if (!r.action || r.errors.length > 0) {
                    defect('tlm-parse', `${where}: cannot parse '${target} := ${value.slice(0, 120)}': ${r.errors.map(e => e.message).join('; ')}`);
                    continue;
                }
                body.push({ kind: 'assign', op: ':=', target: r.action.target as unknown as JjelExpression, value: r.action.value });
            }
            const haltWhenText = str(o.haltWhen);
            const haltWhen = haltWhenText === undefined ? undefined : expr(haltWhenText, `${where} haltWhen`);
            operations.push({
                name: oname, body,
                ...(pre ? { pre } : {}),
                ...(params.length ? { params } : {}),
                ...(o.halt === true ? { halt: true } : {}),
                ...(haltWhen ? { haltWhen } : {}),
            });
            const tx = one(o.transaction);
            const note = [tx ? `transaction, initiator ${str(tx.initiator) ?? '?'}` : '', str(o.origin) ? `origin ${str(o.origin)}` : '']
                .filter(Boolean).join('; ');
            if (note) notes[oname] = note;
        }
        comments.set(cname, notes);
        classes.push({ name: cname, features, ...(operations.length ? { operations } : {}) });
    }

    // ---- objects
    const objects: OlObject[] = [];
    for (const o of many(model.objects)) {
        const name = named(o, 'object');
        const cls = str(o.type);
        if (!cls) { defect('tlm-shape', `object ${name}: no class`); continue; }
        const values: OlValue[] = [];
        for (const v of many(o.values)) {
            const feature = str(v.feature);
            if (!feature) { defect('tlm-shape', `object ${name}: a value without a feature`); continue; }
            const e = str(v.expr);
            const objs = str(v.objects);
            if (e !== undefined) {
                const parsed = expr(e, `${name}.${feature}`);
                if (parsed) values.push({ feature, expr: parsed });
            } else if (objs !== undefined) values.push({ feature, objects: objs.split(/\s+/).filter(Boolean) });
        }
        const notes = comments.get(cls);
        objects.push({ name, class: cls, ...(values.length ? { values } : {}), ...(notes && Object.keys(notes).length ? { comments: notes } : {}) });
    }

    // ---- properties
    const properties: OlSpec[] = [];
    for (const p of many(model.properties)) {
        const name = named(p, 'property');
        const text = str(p.formula);
        if (!text) { defect('tlm-shape', `property ${name}: no formula`); continue; }
        const e = expr(text, `property ${name}`);
        if (!e) continue;
        const kind = (str(p.kind) ?? 'invar') as OlSpecKind;
        if (kind !== 'invar' && kind !== 'ltl' && kind !== 'ctl') { defect('tlm-shape', `property ${name}: kind ${kind}`); continue; }
        properties.push({ kind, formula: formulaOf(e) });
    }

    if (defects.length > 0) return { ok: false, defects };
    return {
        ok: true,
        program: {
            name: str(model.name) ?? 'tlm',
            stepMode: 'interleave',
            classes, objects,
            ...(inputs.length ? { inputs } : {}),
            ...(properties.length ? { properties } : {}),
        },
    };
}

type Node = { type: string; name?: string; args?: JjelExpression[]; operand?: JjelExpression; left?: JjelExpression; right?: JjelExpression; operator?: string };

/** Does the expression reach the halt flag or a temporal operator, so that it cannot be a single atom? */
function temporal(e: JjelExpression): boolean {
    const n = e as unknown as Node;
    if (n.type === 'Identifier') return n.name === 'halted';
    if (n.type === 'FunctionCall') return UNARY_TEMPORAL.has(n.name ?? '') || n.name === 'U';
    if (n.type === 'Unary' && n.operator === 'not') return temporal(n.operand!);
    if (n.type === 'Binary' && (n.operator === 'and' || n.operator === 'or')) return temporal(n.left!) || temporal(n.right!);
    return false;
}

/** A property formula: the temporal skeleton over JjEL atoms (olTypes `OlFormula`). */
export function formulaOf(e: JjelExpression): OlFormula {
    if (!temporal(e)) return { kind: 'atom', expr: e };
    const n = e as unknown as Node;
    if (n.type === 'Identifier') return { kind: 'halted' };
    if (n.type === 'Unary') return { kind: 'not', arg: formulaOf(n.operand!) };
    if (n.type === 'Binary') return { kind: n.operator === 'and' ? 'and' : 'or', left: formulaOf(n.left!), right: formulaOf(n.right!) };
    const args = n.args ?? [];
    if (n.name === 'U' && args.length === 2) return { kind: 'U', left: formulaOf(args[0]), right: formulaOf(args[1]) };
    if (args.length === 1) return { kind: n.name as 'G', arg: formulaOf(args[0]) };
    return { kind: 'atom', expr: e };
}
