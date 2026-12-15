import { describe, it, expect } from 'vitest';
import {
    computeAttributeDefaults,
    convertDefaultLiteral,
    describeAttributes,
    writeAttributeDefaults,
    canHaveDefault,
    defaultValueKind,
    type SeedAttribute,
} from '../defaultValueSeed';

/** #235 — attribute default values seeded on new M1 instances. */

const attr = (p: Partial<SeedAttribute>): SeedAttribute =>
    ({ name: 'a', defaultValueLiteral: 'x', useDefaultValue: true, typeName: 'EString', ...p });

describe('computeAttributeDefaults', () => {
    it('seeds an attribute whose toggle is on', () => {
        expect(computeAttributeDefaults([attr({ name: 'title', defaultValueLiteral: 'Untitled' })]))
            .toEqual([{ name: 'title', kind: 'primitive', value: 'Untitled' }]);
    });

    it('leaves the slot empty when the toggle is off (kills: drop useDefaultValue guard)', () => {
        expect(computeAttributeDefaults([attr({ useDefaultValue: false })])).toEqual([]);
    });

    it('never seeds the name attribute (kills: drop canHaveDefault guard)', () => {
        expect(computeAttributeDefaults([attr({ name: 'name', defaultValueLiteral: 'Bob' })])).toEqual([]);
        expect(canHaveDefault('name')).toBe(false);
        expect(canHaveDefault('title')).toBe(true);
    });

    it('does not overwrite a value the caller provided, with or without $ (kills: drop provided guard)', () => {
        const attrs = [attr({ name: 'a' }), attr({ name: 'b' }), attr({ name: 'c' })];
        expect(computeAttributeDefaults(attrs, ['a', '$b']).map(v => v.name)).toEqual(['c']);
    });

    it('skips an empty literal', () => {
        expect(computeAttributeDefaults([attr({ defaultValueLiteral: '' })])).toEqual([]);
        expect(computeAttributeDefaults([attr({ defaultValueLiteral: '   ' })])).toEqual([]);
    });
});

describe('defaultValueKind', () => {
    it('picks the form control kind from the attribute type', () => {
        expect(defaultValueKind('Color', true)).toBe('enum');
        expect(defaultValueKind('EBoolean', false)).toBe('boolean');
        expect(defaultValueKind('EInt', false)).toBe('integer');
        expect(defaultValueKind('ELong', false)).toBe('integer');
        expect(defaultValueKind('EDouble', false)).toBe('decimal');
        expect(defaultValueKind('EFloat', false)).toBe('decimal');
        expect(defaultValueKind('EString', false)).toBe('text');
        expect(defaultValueKind('EDate', false)).toBe('text');
        expect(defaultValueKind(undefined, false)).toBe('text');
    });
});

describe('convertDefaultLiteral', () => {
    it('converts integers, decimals and booleans', () => {
        expect(convertDefaultLiteral(attr({ typeName: 'EInt', defaultValueLiteral: '42' }))?.value).toBe(42);
        expect(convertDefaultLiteral(attr({ typeName: 'ELong', defaultValueLiteral: '-7' }))?.value).toBe(-7);
        expect(convertDefaultLiteral(attr({ typeName: 'EDouble', defaultValueLiteral: '2.5' }))?.value).toBe(2.5);
        expect(convertDefaultLiteral(attr({ typeName: 'EBoolean', defaultValueLiteral: 'TRUE' }))?.value).toBe(true);
        expect(convertDefaultLiteral(attr({ typeName: 'EBoolean', defaultValueLiteral: 'false' }))?.value).toBe(false);
    });

    it('rejects a literal that does not fit the type', () => {
        expect(convertDefaultLiteral(attr({ typeName: 'EInt', defaultValueLiteral: '4.2' }))).toBeUndefined();
        expect(convertDefaultLiteral(attr({ typeName: 'EInt', defaultValueLiteral: 'abc' }))).toBeUndefined();
        expect(convertDefaultLiteral(attr({ typeName: 'EFloat', defaultValueLiteral: 'abc' }))).toBeUndefined();
        expect(convertDefaultLiteral(attr({ typeName: 'EBoolean', defaultValueLiteral: 'yes' }))).toBeUndefined();
    });

    it('keeps a string literal as typed', () => {
        expect(convertDefaultLiteral(attr({ typeName: 'EString', defaultValueLiteral: ' hi ' }))?.value).toBe(' hi ');
    });

    it('resolves an enum literal by name to its pointer', () => {
        const enumLiterals = [{ name: 'RED', id: 'L1' }, { name: 'GREEN', id: 'L2' }];
        expect(convertDefaultLiteral(attr({ typeName: 'Color', enumLiterals, defaultValueLiteral: 'GREEN' })))
            .toEqual({ name: 'a', kind: 'enum', value: 'L2' });
        expect(convertDefaultLiteral(attr({ typeName: 'Color', enumLiterals, defaultValueLiteral: 'BLUE' }))).toBeUndefined();
    });
});

describe('describeAttributes + writeAttributeDefaults', () => {
    it('reads the raw fields of L-proxies, enum included', () => {
        const lattrs = [
            { name: 'pages', type: { name: 'EInt', className: 'DClass' }, __raw: { defaultValueLiteral: '100', useDefaultValue: true } },
            { name: 'color', type: { name: 'Color', className: 'DEnumerator', literals: [{ name: 'RED', id: 'L1' }] },
              __raw: { defaultValueLiteral: 'RED', useDefaultValue: true } },
            { name: 'off', type: { name: 'EString' }, __raw: { defaultValueLiteral: 'z' } },
        ];
        expect(computeAttributeDefaults(describeAttributes(lattrs))).toEqual([
            { name: 'pages', kind: 'primitive', value: 100 },
            { name: 'color', kind: 'enum', value: 'L1' },
        ]);
    });

    it('writes primitives with .value and enums with .values', () => {
        const lobj: any = { $pages: {}, $color: {} };
        const n = writeAttributeDefaults(lobj, [
            { name: 'pages', kind: 'primitive', value: 100 },
            { name: 'color', kind: 'enum', value: 'L1' },
            { name: 'missing', kind: 'primitive', value: 1 },
        ]);
        expect(n).toBe(2);
        expect(lobj.$pages.value).toBe(100);
        expect(lobj.$pages.values).toBeUndefined();
        expect(lobj.$color.values).toEqual(['L1']);
        expect(lobj.$color.value).toBeUndefined();
    });
});
