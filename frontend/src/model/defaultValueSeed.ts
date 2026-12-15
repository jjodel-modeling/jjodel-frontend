/**
 * Attribute default values for new M1 instances (#235).
 *
 * Pure on purpose: it imports nothing from the L-layer, so the bench can execute it
 * (see `nameLookup.ts` for the same pattern). The callers — `LValue.get_addObject` and
 * `canvasToJjom.syncCreateObject` — map the metaclass attributes into `SeedAttribute`
 * descriptors and write the returned values into the slots themselves.
 *
 * An attribute is seeded only when:
 *  - its per-attribute toggle `useDefaultValue` is on;
 *  - its `defaultValueLiteral` is not empty;
 *  - it is not the `name` attribute (internal rule: the instance name is never defaulted,
 *    it belongs to the identity slot, model/CLAUDE.md §3.12);
 *  - the caller did not already provide a value for it.
 */

export interface SeedAttribute {
    name: string;
    defaultValueLiteral?: string;
    useDefaultValue?: boolean;
    /** Name of the attribute type: `EInt`, `EBoolean`, ... or the enum name. */
    typeName?: string;
    /** Literals of the enum type, when the attribute is typed by an enum. */
    enumLiterals?: { name: string; id: string }[];
}

export interface SeedValue {
    name: string;
    /** `primitive`: write with `slot.value = v`. `enum`: write with `slot.values = [v]` (a pointer). */
    kind: 'primitive' | 'enum';
    value: string | number | boolean;
}

/** The attribute that can never carry a default. */
export const NON_DEFAULTABLE_ATTRIBUTE = 'name';

export function canHaveDefault(attributeName: string | undefined | null): boolean {
    return attributeName !== NON_DEFAULTABLE_ATTRIBUTE;
}

const INTEGER_TYPES = new Set(['EInt', 'ELong', 'EShort', 'EByte', 'EBigInteger',
    'EIntegerObject', 'ELongObject', 'EShortObject', 'EByteObject']);
const DECIMAL_TYPES = new Set(['EFloat', 'EDouble', 'EBigDecimal', 'EFloatObject', 'EDoubleObject']);
const BOOLEAN_TYPES = new Set(['EBoolean', 'EBooleanObject']);

/** How a default literal is edited and converted, by attribute type. */
export type DefaultValueKind = 'enum' | 'boolean' | 'integer' | 'decimal' | 'text';

export function defaultValueKind(typeName: string | undefined | null, isEnum: boolean): DefaultValueKind {
    if (isEnum) return 'enum';
    const t = typeName ?? '';
    if (BOOLEAN_TYPES.has(t)) return 'boolean';
    if (INTEGER_TYPES.has(t)) return 'integer';
    if (DECIMAL_TYPES.has(t)) return 'decimal';
    return 'text';
}

/**
 * Converts one literal into the value the slot stores, or `undefined` when the literal
 * does not fit the type (a non-numeric literal on an `EInt`, an unknown enum literal).
 */
export function convertDefaultLiteral(attr: SeedAttribute): SeedValue | undefined {
    const literal = (attr.defaultValueLiteral ?? '').trim();
    if (!literal) return undefined;
    const kind = defaultValueKind(attr.typeName, !!attr.enumLiterals);
    if (kind === 'enum') {
        const lit = (attr.enumLiterals ?? []).find(l => l.name === literal);
        return lit ? { name: attr.name, kind: 'enum', value: lit.id } : undefined;
    }
    if (kind === 'boolean') {
        const lower = literal.toLowerCase();
        if (lower !== 'true' && lower !== 'false') return undefined;
        return { name: attr.name, kind: 'primitive', value: lower === 'true' };
    }
    if (kind === 'integer') {
        if (!/^[+-]?\d+$/.test(literal)) return undefined;
        return { name: attr.name, kind: 'primitive', value: parseInt(literal, 10) };
    }
    if (kind === 'decimal') {
        const n = Number(literal);
        if (!Number.isFinite(n)) return undefined;
        return { name: attr.name, kind: 'primitive', value: n };
    }
    // EString, EChar, EDate and anything else: the literal as typed (not trimmed).
    return { name: attr.name, kind: 'primitive', value: attr.defaultValueLiteral as string };
}

/**
 * Maps L-attribute proxies into descriptors. Duck-typed, so this module still imports
 * nothing from the L-layer. L-proxies report the D-layer className (model/CLAUDE.md §3.13).
 */
export function describeAttributes(lattrs: any[] | undefined | null): SeedAttribute[] {
    const out: SeedAttribute[] = [];
    for (const a of lattrs ?? []) {
        if (!a) continue;
        const raw = a.__raw ?? a;
        const type = a.type;
        const isEnum = type?.className === 'DEnumerator';
        out.push({
            name: a.name,
            defaultValueLiteral: raw.defaultValueLiteral,
            useDefaultValue: !!raw.useDefaultValue,
            typeName: type?.name,
            enumLiterals: isEnum ? (type.literals ?? []).map((l: any) => ({ name: l?.name, id: l?.id })) : undefined,
        });
    }
    return out;
}

/**
 * Writes the defaults into the slots of an L-object proxy. Attribute slots take
 * `.value = v`; an enum slot holds a pointer and takes `.values = [id]`
 * (model/CLAUDE.md §9.3). The caller owns the TRANSACTION and the deferral.
 */
export function writeAttributeDefaults(lobj: any, values: SeedValue[]): number {
    let written = 0;
    for (const v of values) {
        const slot = lobj?.['$' + v.name];
        if (!slot) continue;
        if (v.kind === 'enum') slot.values = [v.value];
        else slot.value = v.value;
        written++;
    }
    return written;
}

/** The defaults to write on a new instance, in attribute order. */
export function computeAttributeDefaults(attrs: SeedAttribute[], providedKeys: Iterable<string> = []): SeedValue[] {
    const provided = new Set<string>();
    for (const k of providedKeys) provided.add(k.startsWith('$') ? k.substring(1) : k);
    const out: SeedValue[] = [];
    for (const attr of attrs) {
        if (!attr?.useDefaultValue) continue;
        if (!canHaveDefault(attr.name)) continue;
        if (provided.has(attr.name)) continue;
        const v = convertDefaultLiteral(attr);
        if (v) out.push(v);
    }
    return out;
}
