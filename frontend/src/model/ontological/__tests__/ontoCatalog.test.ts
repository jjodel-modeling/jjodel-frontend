import { describe, expect, it } from 'vitest';
import { decodeOntoBindings, encodeOntoBindings } from '../bindingCodec';
import type { OntoBinding } from '../bindingCodec';
import { keptKeys, rolePaths, roleSorts } from '../bindingDetect';
import {
    ONTO_CATALOG, ONTO_CLASS_ROLES, ONTO_FEATURE_ROLES, ONTO_ID_ROLES, ONTO_ROLE_IDS, ONTO_SHAPES, boundRoles, missingOf, ontoRole, rolesOfGroup, shapeOf, shapeRoles,
} from '../ontoCatalog';
import type { OntoRoleId } from '../ontoCatalog';

/** The declared keys of `OntoBinding` but `name`: the index signature is dropped by the remapping. */
type RoleKey = keyof { [K in keyof OntoBinding as string extends K ? never : number extends K ? never : K extends 'name' ? never : K]: true };

/** Every role key of `OntoBinding`, typed so that a role added to the interface and not here fails to compile. */
const EVERY_ROLE: Record<RoleKey, true> = {
    typeReference: true, featureContainer: true, generalization: true, slotContainer: true, definingFeature: true, valueHolder: true,
    abstractFlag: true, featureType: true, defaultValue: true, valueKinds: true, featureSources: true, potency: true, featurePotency: true,
    lower: true, upper: true, visibility: true,
};

const FULL: OntoBinding = {
    name: 'object', typeReference: 'IS.classifier', featureContainer: 'Class.ownedAttributes', generalization: { via: 'C.gens', general: 'G.general' },
    slotContainer: 'IS.slots', definingFeature: 'Slot.df', valueHolder: 'Slot.values', abstractFlag: 'C.isAbstract', featureType: 'TE.type',
    defaultValue: 'P.default', valueKinds: [{ when: 'primitive:String', create: 'LS', field: 'LS.value' }],
};

describe('ontoCatalog', () => {
    it('declares every role of OntoBinding once, in the order a record is written', () => {
        expect([...ONTO_ROLE_IDS].sort()).toEqual(Object.keys(EVERY_ROLE).sort());
        expect(new Set(ONTO_ROLE_IDS).size).toBe(ONTO_ROLE_IDS.length);
        expect(ONTO_CATALOG.map(d => d.id)).toEqual([...ONTO_ROLE_IDS]);
    });

    it('the codec writes a record in catalog order, whatever order it was read in', () => {
        const reversed = Object.fromEntries([...ONTO_ROLE_IDS].reverse().map(r => [r, ontoRole(r).value === 'id' ? `${r}-id` : undefined]).filter(([, v]) => v));
        const raw = JSON.stringify({ v: 1, bindings: [{ hint: 'x', ...reversed, generalization: { direct: 'd' }, name: 'o' }] });
        const d = decodeOntoBindings(raw);
        expect(d.ok).toBe(true);
        const back = JSON.parse(encodeOntoBindings((d as { ok: true; value: any }).value)).bindings[0];
        expect(Object.keys(back)).toEqual(['name', ...ONTO_ROLE_IDS.filter(r => r === 'generalization' || ontoRole(r).value === 'id'), 'hint']);
    });

    it('the codec judges the three new roles as ids (decision 5)', () => {
        const r = decodeOntoBindings({ v: 1, bindings: [{ name: 'a', typeReference: 't', lower: 1, upper: '', visibility: 'P.visibility' }] });
        expect(r).toEqual({ ok: false, errors: ['bindings[0].lower: not an id.', 'bindings[0].upper: not an id.'] });
    });

    it('the id roles are the single-valued ones whose value is an id', () => {
        expect(ONTO_ID_ROLES).not.toContain('generalization');
        expect(ONTO_ID_ROLES).not.toContain('valueKinds');
        expect(ONTO_ID_ROLES).not.toContain('featureSources');
        expect(ONTO_CATALOG.filter(d => d.value === 'id').every(d => d.cardinality === 'single' && d.sorts.length > 0)).toBe(true);
    });

    it('typeReference is the one required role and has no dependency; every dependency is a role of the catalog', () => {
        expect(ONTO_CATALOG.filter(d => d.required).map(d => d.id)).toEqual(['typeReference']);
        expect(ontoRole('typeReference').dependsOn).toEqual([]);
        for (const d of ONTO_CATALOG) for (const dep of d.dependsOn) expect(ONTO_ROLE_IDS).toContain(dep);
    });

    it('the dialog lists the roles it listed before, in the same order, then the three feature-default roles, and keeps the others', () => {
        expect(rolePaths(FULL)).toEqual([
            'typeReference', 'featureContainer', 'generalization.via', 'generalization.general', 'slotContainer', 'definingFeature', 'valueHolder',
            'abstractFlag', 'featureType', 'defaultValue', 'valueKinds.0.create', 'valueKinds.0.field', 'lower', 'upper', 'visibility',
        ]);
        expect(rolePaths({ ...FULL, generalization: { direct: 'C.supers' } })).toContain('generalization.direct');
        const more: OntoBinding = { ...FULL, featureSources: [{ path: ['p'] }], potency: 'q', featurePotency: 'f', lower: 'l', upper: 'u', visibility: 'v', hint: 1 };
        expect(keptKeys(more)).toEqual(['featureSources', 'potency', 'featurePotency', 'hint']);
    });

    it('the sorts of a row are the catalog’s', () => {
        expect(roleSorts('typeReference')).toEqual(['reference']);
        expect(roleSorts('valueHolder')).toEqual(['reference', 'attribute']);
        expect(roleSorts('abstractFlag')).toEqual(['attribute']);
        expect(roleSorts('defaultValue')).toEqual(['attribute']);
        expect(roleSorts('generalization.via')).toEqual(['reference']);
        expect(roleSorts('valueKinds.2.create')).toEqual(['class']);
        expect(roleSorts('valueKinds.2.field')).toEqual(['reference', 'attribute']);
        expect(roleSorts('potency')).toEqual(['attribute']);
    });
});

describe('ontoCatalog shapes (decision 3)', () => {
    const slots = rolesOfGroup('slots');
    const base = { name: 'o', typeReference: 't' };
    const withSlots = { ...base, slotContainer: 's', definingFeature: 'd', valueHolder: 'h', valueKinds: [] };

    it('are four alternatives, from the smallest', () => {
        expect(ONTO_SHAPES.map(s => s.id)).toEqual(['typesOnly', 'twoLevel', 'multilevel', 'dynamicFeatures']);
        expect(shapeRoles(ONTO_SHAPES[0])).not.toContain('slotContainer');
        expect(slots).toEqual(['slotContainer', 'definingFeature', 'valueHolder']);
    });

    it('the value kinds are a parameter (decision 6): in no shape, and not a role a record binds', () => {
        expect(rolesOfGroup('parameters')).toEqual(['valueKinds']);
        expect(ONTO_SHAPES.some(s => shapeRoles(s).includes('valueKinds'))).toBe(false);
        expect(boundRoles(FULL)).not.toContain('valueKinds');
        expect(shapeOf({ ...base, valueKinds: [] })?.id).toBe('typesOnly');
    });

    it('a record has the first shape that turns on every role it binds', () => {
        expect(shapeOf(base)?.id).toBe('typesOnly');
        expect(shapeOf(FULL)?.id).toBe('twoLevel');
        expect(shapeOf({ ...withSlots, potency: 'p', featurePotency: 'f' })?.id).toBe('multilevel');
        expect(shapeOf({ ...withSlots, featureSources: [{ path: ['x'] }] })?.id).toBe('dynamicFeatures');
    });

    it('featurePotency and featureSources exclude each other: no shape has both', () => {
        expect(shapeOf({ ...withSlots, featurePotency: 'f', featureSources: [{ path: ['x'] }] })).toBeNull();
        expect(ONTO_SHAPES.some(s => shapeRoles(s).includes('featurePotency') && shapeRoles(s).includes('featureSources'))).toBe(false);
    });

    it('the slot group is all or none: the closure of every shape that turns it on', () => {
        for (const s of ONTO_SHAPES) {
            const on = slots.every(r => shapeRoles(s).includes(r));
            expect(slots.every(r => s.closure.includes(r))).toBe(on);
        }
        const half = { ...base, slotContainer: 's', definingFeature: 'd' };
        expect(missingOf(shapeOf(half)!, half)).toEqual(['valueHolder']);
        expect(missingOf(shapeOf(withSlots)!, withSlots)).toEqual([]);
    });

    it('a multilevel record binds one of the two level roles at least', () => {
        const multilevel = ONTO_SHAPES.find(s => s.id === 'multilevel')!;
        expect(missingOf(multilevel, withSlots)).toEqual([{ either: ['potency', 'featurePotency'] }]);
        expect(missingOf(multilevel, { ...withSlots, potency: 'p' })).toEqual([]);
    });

    it('boundRoles reads the catalog’s keys only', () => {
        expect(boundRoles({ ...base, hint: 1 } as Record<string, unknown>)).toEqual(['typeReference'] as OntoRoleId[]);
    });
});

describe('ontoCatalog derived roles (P-2026-11-28-2352)', () => {
    it('literalValue is a derived feature role: the field of a value kind, in the context of the literal class', () => {
        expect(ONTO_FEATURE_ROLES.literalValue).toEqual({
            from: 'valueKinds.field', context: 'literal', sorts: ['reference', 'attribute'], cardinality: 'multi', label: 'literal value',
        });
        // It reads the part the dialog edits, with that part's sorts and context.
        const field = ontoRole('valueKinds').parts?.field;
        expect(field?.sorts).toEqual(ONTO_FEATURE_ROLES.literalValue.sorts);
        expect(field?.context).toBe(ONTO_FEATURE_ROLES.literalValue.context);
        // The derived class role it lives on stays, and stays the class a value kind creates.
        expect(ONTO_CLASS_ROLES.literal).toEqual({ from: 'valueKinds.create', end: 'class', label: 'literal class' });
    });
});
