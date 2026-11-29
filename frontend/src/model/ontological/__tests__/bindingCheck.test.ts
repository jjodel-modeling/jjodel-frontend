import { describe, expect, it } from 'vitest';
import type { MetamodelSketch } from '../../simulation/profileBinder';
import type { OntoBinding, OntoParameters, OntoValueKind } from '../bindingCodec';
import { checkBinding, checkBindings, checkLevels, gradeBinding } from '../bindingCheck';
import type { OntoReadView } from '../bindingReader';

// The UML subset of the class/object notation design (§2), as a sketch of its metamodel.

const cls = (id: string, abstract = false) => ({ id, name: id, abstract, supers: [] as string[] });
const ref = (id: string, owner: string, type: string) => ({ id, name: id, owner, type, composition: false, aggregation: false });
const attr = (id: string, owner: string, type = 'Pointer_ESTRING') => ({ id, name: id, owner, type });

const SKETCH: MetamodelSketch = {
    classes: [
        cls('InstanceSpecification'), cls('Slot'), cls('Class'), cls('Association'), cls('Enumeration'), cls('Property'),
        cls('Generalization'), cls('LiteralString'), cls('LiteralBoolean'), cls('InstanceValue'), cls('Activity'),
    ],
    references: [
        ref('IS.classifier', 'InstanceSpecification', 'Class'),
        ref('IS.slots', 'InstanceSpecification', 'Slot'),
        ref('Slot.definingFeature', 'Slot', 'Property'),
        ref('Slot.values', 'Slot', 'LiteralString'),
        ref('Class.ownedAttributes', 'Class', 'Property'),
        ref('Class.generalizations', 'Class', 'Generalization'),
        ref('Generalization.general', 'Generalization', 'Class'),
        ref('Association.memberEnds', 'Association', 'Property'),
        ref('Property.type', 'Property', 'Class'),
        ref('InstanceValue.instance', 'InstanceValue', 'InstanceSpecification'),
        ref('Activity.activityTypedBy', 'Activity', 'Class'),
        ref('Other.slots', 'Class', 'Slot'),
        ref('Class.superClass', 'Class', 'Class'),
    ],
    attributes: [
        attr('Class.isAbstract', 'Class', 'Pointer_EBOOLEAN'),
        attr('Property.defaultValue', 'Property'),
        attr('LiteralString.value', 'LiteralString'),
        attr('LiteralBoolean.value', 'LiteralBoolean', 'Pointer_EBOOLEAN'),
        attr('Slot.text', 'Slot'),
    ],
};

const OBJECT: OntoBinding = {
    name: 'object',
    typeReference: 'IS.classifier',
    featureContainer: 'Class.ownedAttributes',
    generalization: { via: 'Class.generalizations', general: 'Generalization.general' },
    slotContainer: 'IS.slots',
    definingFeature: 'Slot.definingFeature',
    valueHolder: 'Slot.values',
    abstractFlag: 'Class.isAbstract',
    featureType: 'Property.type',
    defaultValue: 'Property.defaultValue',
    valueKinds: [
        { when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' },
        { when: 'instance', create: 'InstanceValue', field: 'InstanceValue.instance' },
    ],
};

const roles = (defects: { role: string }[]) => defects.map(d => d.role);

describe('bindingCheck', () => {
    it('the full UML object record is valid', () => {
        expect(checkBinding(OBJECT, SKETCH)).toEqual([]);
        expect(checkBindings([OBJECT], SKETCH)).toMatchObject({ ok: true, defects: [] });
    });

    it('the link record (second application of the relation) is valid beside it', () => {
        const link: OntoBinding = { name: 'link', typeReference: 'IS.classifier', featureContainer: 'Association.memberEnds' };
        // This sketch has no Classifier: an Association is no Class, so the owner rule refuses it (P-2026-11-28-1200).
        expect(roles(checkBindings([OBJECT, link], SKETCH).defects)).toEqual(['featureContainer']);
        expect(checkBindings([UML_OBJECT, { ...link, typeReference: 'InstanceSpecification.classifier' }], UML).ok).toBe(true);
    });

    it('a record with the type reference alone is valid (FTG+PM)', () => {
        const activity: OntoBinding = { name: 'activity', typeReference: 'Activity.activityTypedBy' };
        expect(checkBinding(activity, SKETCH)).toEqual([]);
    });

    it('a direct generalization reference is judged as a reference', () => {
        const ok = { ...OBJECT, generalization: { direct: 'Class.superClass' } };
        expect(checkBinding(ok, SKETCH)).toEqual([]);
        const bad = { ...OBJECT, generalization: { direct: 'Class.isAbstract' } };
        expect(roles(checkBinding(bad, SKETCH))).toEqual(['generalization']);
    });

    it('an id outside the metamodel is a defect of its role', () => {
        const d = checkBinding({ ...OBJECT, featureContainer: 'Class.nope' }, SKETCH);
        expect(roles(d)).toEqual(['featureContainer']);
        expect(d[0].message).toContain('not in the metamodel');
    });

    it('an id of the wrong sort is a defect: attribute for a reference, class for a reference, reference for an attribute', () => {
        expect(roles(checkBinding({ ...OBJECT, typeReference: 'Class.isAbstract' }, SKETCH))).toContain('typeReference');
        expect(roles(checkBinding({ ...OBJECT, featureContainer: 'Class' }, SKETCH))).toEqual(['featureContainer']);
        expect(roles(checkBinding({ ...OBJECT, abstractFlag: 'IS.slots' }, SKETCH))).toEqual(['abstractFlag']);
        expect(roles(checkBinding({ ...OBJECT, defaultValue: 'Property.type' }, SKETCH))).toEqual(['defaultValue']);
        expect(roles(checkBinding({ ...OBJECT, featureType: 'Class.isAbstract' }, SKETCH))).toEqual(['featureType']);
    });

    it('the value holder may be a reference or an attribute', () => {
        expect(checkBinding({ ...OBJECT, valueHolder: 'Slot.text' }, SKETCH)).toEqual([]);
        expect(roles(checkBinding({ ...OBJECT, valueHolder: 'Slot' }, SKETCH))).toEqual(['valueHolder']);
        // An attribute of another class is no feature of the slot class (the owner rule, P-2026-11-28-1200).
        expect(roles(checkBinding({ ...OBJECT, valueHolder: 'LiteralString.value' }, SKETCH))).toEqual(['valueHolder']);
    });

    it('a value kind needs a class to create and a feature to hold the value', () => {
        const bad = { ...OBJECT, valueKinds: [{ when: 'primitive:String', create: 'LiteralString.value', field: 'LiteralString' }] };
        expect(roles(checkBinding(bad, SKETCH))).toEqual(['valueKinds', 'valueKinds']);
    });

    it('the type reference and the slot container must share the instance metaclass', () => {
        const d = checkBinding({ ...OBJECT, slotContainer: 'Other.slots' }, SKETCH);
        expect(roles(d)).toEqual(['slotContainer']);
        expect(d[0].message).toContain('InstanceSpecification');
    });

    it('the defining feature must be owned by the slot metaclass', () => {
        const d = checkBinding({ ...OBJECT, definingFeature: 'Class.generalizations' }, SKETCH);
        expect(roles(d)).toEqual(['definingFeature']);
    });

    it('two of the three slot roles are refused, whichever one is missing', () => {
        const { slotContainer: _s, ...noContainer } = OBJECT;
        const { definingFeature: _d, ...noDefining } = OBJECT;
        const { valueHolder: _h, ...noHolder } = OBJECT;
        for (const [b, missing] of [[noContainer, 'Slot container'], [noDefining, 'Defining feature'], [noHolder, 'Value holder']] as const) {
            const d = checkBinding(b as OntoBinding, SKETCH);
            expect(roles(d)).toEqual(['slotRoles']);
            expect(d[0].message).toContain(missing);
        }
    });

    it('the value kinds are a parameter of the service (decision 6): a record without them keeps its slot roles', () => {
        const { valueKinds: _k, ...noKinds } = OBJECT;
        expect(checkBinding(noKinds as OntoBinding, SKETCH)).toEqual([]);
    });

    it('one slot role alone is refused too; none of them is fine', () => {
        const alone: OntoBinding = { name: 'x', typeReference: 'IS.classifier', valueHolder: 'Slot.values' };
        expect(roles(checkBinding(alone, SKETCH))).toEqual(['slotRoles']);
        const { slotContainer, definingFeature, valueHolder, valueKinds, ...none } = OBJECT;
        void slotContainer; void definingFeature; void valueHolder; void valueKinds;
        expect(checkBinding(none as OntoBinding, SKETCH)).toEqual([]);
    });

    it('two records with the same name are refused', () => {
        const v = checkBindings([OBJECT, { ...OBJECT }], SKETCH);
        expect(v.ok).toBe(false);
        expect(v.defects).toEqual([{ binding: 'object', role: 'name', message: expect.stringContaining('object'), grade: 'incompatible' }]);
    });

    it('defects of several records are all listed and none throws', () => {
        const v = checkBindings([{ ...OBJECT, typeReference: 'nope' }, { name: 'b', typeReference: 'also-nope' }], SKETCH);
        expect(v.defects.map(d => d.binding)).toEqual(['object', 'b']);
    });
});

// DCN (R-DCN-10): viewpoints of a class, dynamic classes of a viewpoint, attributes of a dynamic class.
const sub = (id: string, ...supers: string[]) => ({ ...cls(id), supers });
const DCN_SKETCH: MetamodelSketch = {
    classes: [...SKETCH.classes, cls('Viewpoint'), cls('DynamicClass'), sub('TimedClass', 'DynamicClass'), sub('DynProperty', 'Property'), cls('Event')],
    references: [
        ...SKETCH.references,
        ref('Class.viewpoints', 'Class', 'Viewpoint'),
        ref('Viewpoint.classes', 'Viewpoint', 'DynamicClass'),
        ref('Viewpoint.timed', 'Viewpoint', 'TimedClass'),
        ref('DynamicClass.attributes', 'DynamicClass', 'Property'),
        ref('DynamicClass.dynProps', 'DynamicClass', 'DynProperty'),
        ref('DynamicClass.events', 'DynamicClass', 'Event'),
    ],
    attributes: [...SKETCH.attributes, attr('Viewpoint.name', 'Viewpoint')],
};
const PATH = ['Class.viewpoints', 'Viewpoint.classes', 'DynamicClass.attributes'];
const withPath = (...paths: string[][]): OntoBinding => ({ ...OBJECT, featureSources: paths.map(path => ({ path })) });

describe('bindingCheck of feature sources (DCN)', () => {
    it('a path of references, each owned by the type of the one before, ending on a Property, is valid', () => {
        expect(checkBinding(withPath(PATH), DCN_SKETCH)).toEqual([]);
        expect(checkBinding(withPath(['Class.ownedAttributes']), DCN_SKETCH)).toEqual([]);
    });

    it('an inherited hop and a last hop typed by a subclass of the defining feature type are valid', () => {
        expect(checkBinding(withPath(['Class.viewpoints', 'Viewpoint.timed', 'DynamicClass.attributes']), DCN_SKETCH)).toEqual([]);
        expect(checkBinding(withPath(['Class.viewpoints', 'Viewpoint.classes', 'DynamicClass.dynProps']), DCN_SKETCH)).toEqual([]);
    });

    it('a hop outside the metamodel is a defect', () => {
        const d = checkBinding(withPath(['Class.viewpoints', 'Viewpoint.nope', 'DynamicClass.attributes']), DCN_SKETCH);
        expect(roles(d)).toEqual(['featureSources']);
        expect(d[0].message).toContain('not in the metamodel');
    });

    it('a hop that is an attribute or a class is a defect', () => {
        expect(roles(checkBinding(withPath(['Class.viewpoints', 'Viewpoint.name']), DCN_SKETCH))).toEqual(['featureSources']);
        expect(checkBinding(withPath(['Class.viewpoints', 'Viewpoint.name']), DCN_SKETCH)[0].message).toContain('is an attribute');
        expect(roles(checkBinding(withPath(['Viewpoint', 'DynamicClass.attributes']), DCN_SKETCH))).toEqual(['featureSources']);
    });

    it('a hop not owned by the type of the hop before is a defect', () => {
        const d = checkBinding(withPath(['Class.viewpoints', 'DynamicClass.attributes']), DCN_SKETCH);
        expect(roles(d)).toEqual(['featureSources']);
        expect(d[0].message).toContain('DynamicClass.attributes');
        expect(d[0].message).toContain('Viewpoint');
    });

    it('a last hop whose type does not conform to the type of the defining feature is a defect', () => {
        const short = checkBinding(withPath(['Class.viewpoints', 'Viewpoint.classes']), DCN_SKETCH);
        expect(roles(short)).toEqual(['featureSources']);
        expect(short[0].message).toContain('Property');
        expect(roles(checkBinding(withPath(['Class.viewpoints', 'Viewpoint.classes', 'DynamicClass.events']), DCN_SKETCH))).toEqual(['featureSources']);
    });

    it('every path is judged and its index named; the conformance of the last hop needs a defining feature', () => {
        const d = checkBinding(withPath(PATH, ['Class.viewpoints', 'DynamicClass.attributes'], ['Class.viewpoints', 'Viewpoint.classes']), DCN_SKETCH);
        expect(d.map(x => x.message.slice(0, 16))).toEqual(['Feature source 2', 'Feature source 3']);
        const { slotContainer, definingFeature, valueHolder, valueKinds, ...noSlots } = withPath(['Class.viewpoints', 'Viewpoint.classes']);
        void slotContainer; void definingFeature; void valueHolder; void valueKinds;
        expect(checkBinding(noSlots as OntoBinding, DCN_SKETCH)).toEqual([]);
    });
});

// The clabject metamodel of discovery 2026-11-16 §3.4: one metaclass on both ends of the type reference.
const MLM_SKETCH: MetamodelSketch = {
    classes: [cls('Element', true), sub('Clabject', 'Element'), sub('Field', 'Element'), cls('Slot'), cls('Value', true), sub('IntValue', 'Value'), sub('DataType', 'Element')],
    references: [
        ref('Clabject.type', 'Clabject', 'Clabject'),
        ref('Clabject.supers', 'Clabject', 'Clabject'),
        ref('Clabject.fields', 'Clabject', 'Field'),
        ref('Clabject.slots', 'Clabject', 'Slot'),
        ref('Slot.field', 'Slot', 'Field'),
        ref('Slot.value', 'Slot', 'Value'),
        ref('Field.type', 'Field', 'DataType'),
    ],
    attributes: [
        attr('Element.rank', 'Element', 'Pointer_EINT'),
        attr('Clabject.potency', 'Clabject', 'Pointer_EINT'),
        attr('Clabject.isAbstract', 'Clabject', 'Pointer_EBOOLEAN'),
        attr('Field.potency', 'Field', 'Pointer_EINT'),
        attr('Field.default', 'Field'),
        attr('IntValue.value', 'IntValue', 'Pointer_EINT'),
    ],
};
const MLM: OntoBinding = {
    name: 'object',
    typeReference: 'Clabject.type',
    featureContainer: 'Clabject.fields',
    generalization: { direct: 'Clabject.supers' },
    slotContainer: 'Clabject.slots',
    definingFeature: 'Slot.field',
    valueHolder: 'Slot.value',
    abstractFlag: 'Clabject.isAbstract',
    featureType: 'Field.type',
    defaultValue: 'Field.default',
    valueKinds: [{ when: 'primitive:Integer', create: 'IntValue', field: 'IntValue.value' }],
    potency: 'Clabject.potency',
    featurePotency: 'Field.potency',
};

describe('bindingCheck of the level roles (R-OI-25)', () => {
    it('the clabject record is valid; so are potencies inherited from a common superclass', () => {
        expect(checkBinding(MLM, MLM_SKETCH)).toEqual([]);
        expect(checkBinding({ ...MLM, potency: 'Element.rank', featurePotency: 'Element.rank' }, MLM_SKETCH)).toEqual([]);
    });

    it('a level role needs an attribute of the metamodel', () => {
        expect(roles(checkBinding({ ...MLM, potency: 'Clabject.type' }, MLM_SKETCH))).toEqual(['potency']);
        expect(roles(checkBinding({ ...MLM, featurePotency: 'Field.nope' }, MLM_SKETCH))).toEqual(['featurePotency']);
    });

    it('potency belongs to the instance metaclass, featurePotency to the feature metaclass', () => {
        const wrong = checkBinding({ ...MLM, potency: 'Field.potency', featurePotency: 'Clabject.potency' }, MLM_SKETCH);
        expect(roles(wrong)).toEqual(['potency', 'featurePotency']);
        expect(wrong[0].message).toContain('Field.potency is declared on Field');
        expect(wrong[1].message).toContain('the type of Feature container = Clabject.Clabject.fields');
    });

    it('featurePotency needs the classifier to have a type: on UML (a Class is no InstanceSpecification) it is a defect', () => {
        const uml: MetamodelSketch = { ...SKETCH, attributes: [...SKETCH.attributes, attr('Property.potency', 'Property', 'Pointer_EINT'), attr('IS.potency', 'InstanceSpecification', 'Pointer_EINT')] };
        expect(checkBinding({ ...OBJECT, potency: 'IS.potency' }, uml)).toEqual([]);
        const d = checkBinding({ ...OBJECT, featurePotency: 'Property.potency' }, uml);
        expect(roles(d)).toEqual(['featurePotency']);
        expect(d[0].message).toContain('declared on Class, which is no InstanceSpecification');
    });

    it('featurePotency together with feature sources is a defect', () => {
        const sketch: MetamodelSketch = { ...MLM_SKETCH, references: [...MLM_SKETCH.references, ref('Clabject.more', 'Clabject', 'Field')] };
        const both = checkBinding({ ...MLM, featureSources: [{ path: ['Clabject.more'] }] }, sketch);
        expect(roles(both)).toEqual(['featurePotency']);
        expect(checkBinding({ ...MLM, featurePotency: undefined, featureSources: [{ path: ['Clabject.more'] }] }, sketch)).toEqual([]);
    });
});

interface Obj { meta: string; refs?: Record<string, string[]>; attrs?: Record<string, unknown> }
const levelView = (objects: Record<string, Obj>): OntoReadView => ({
    metaclassOf: id => objects[id]?.meta,
    referenceTargets: (id, r) => objects[id]?.refs?.[r] ?? [],
    attributeValue: (id, a) => objects[id]?.attrs?.[a],
    ownerOf: f => ({ 'Clabject.type': 'Clabject', 'Clabject.fields': 'Clabject' } as Record<string, string>)[f],
    conformsTo: (m, s) => m === s,
});
const field = (potency?: number): Obj => ({ meta: 'Field', attrs: potency === undefined ? {} : { 'Field.potency': potency } });

describe('checkLevels', () => {
    const shop: Record<string, Obj> = {
        ProductType: { meta: 'Clabject', refs: { 'Clabject.fields': ['taxRate', 'price', 'legacy', 'bonus'] }, attrs: { 'Clabject.potency': 2 } },
        taxRate: field(1), price: field(2), legacy: field(0), bonus: field(3),
        Book: { meta: 'Clabject', refs: { 'Clabject.type': ['ProductType'], 'Clabject.fields': ['isbn'] } },
        isbn: field(),
        mobyDick: { meta: 'Clabject', refs: { 'Clabject.type': ['Book'], 'Clabject.fields': ['note'] } },
        note: field(1),
        Thing: { meta: 'Clabject', refs: { 'Clabject.fields': ['deep'] } },
        deep: field(5),
    };
    const ids = Object.keys(shop);

    it('a field below 1 or above its classifier\'s potency is a warning; an unbounded root takes any potency', () => {
        expect(checkLevels(levelView(shop), MLM, ids)).toEqual([
            { kind: 'potency', severity: 'warning', classifier: 'ProductType', feature: 'legacy', potency: 0, classifierPotency: 2 },
            { kind: 'potency', severity: 'warning', classifier: 'ProductType', feature: 'bonus', potency: 3, classifierPotency: 2 },
            { kind: 'potency', severity: 'warning', classifier: 'mobyDick', feature: 'note', potency: 1, classifierPotency: 0 },
        ]);
    });

    it('without featurePotency no potency is judged', () => {
        expect(checkLevels(levelView(shop), { ...MLM, featurePotency: undefined }, ids)).toEqual([]);
    });

    it('each type cycle is one error, whichever member or descendant meets it first', () => {
        const view = levelView({
            A: { meta: 'Clabject', refs: { 'Clabject.type': ['B'] } },
            B: { meta: 'Clabject', refs: { 'Clabject.type': ['A'] } },
            x1: { meta: 'Clabject', refs: { 'Clabject.type': ['A'] } },
            X: { meta: 'Clabject', refs: { 'Clabject.type': ['X'] } },
        });
        expect(checkLevels(view, MLM, ['x1', 'A', 'B', 'X'])).toEqual([
            { kind: 'type-cycle', severity: 'error', cycle: ['A', 'B', 'A'] },
            { kind: 'type-cycle', severity: 'error', cycle: ['X', 'X'] },
        ]);
        expect(checkLevels(view, { ...MLM, featurePotency: undefined, potency: undefined }, ['B'])).toEqual([
            { kind: 'type-cycle', severity: 'error', cycle: ['B', 'A', 'B'] },
        ]);
    });
});

// The UML metamodel of the class/object fixture (scripts/probe/uml-class-object-fixture.ts:66-117), with its
// inheritance and its compositions: the graded verdicts of P-2026-11-28-1200 (decision 4).
const UML_CLASSES: Array<[string, boolean, string[]]> = [
    ['NamedElement', true, []], ['PackageableElement', true, ['NamedElement']], ['Type', true, ['PackageableElement']],
    ['Classifier', true, ['Type']], ['Class', false, ['Classifier']], ['DataType', false, ['Classifier']],
    ['PrimitiveType', false, ['DataType']], ['Association', false, ['Classifier']], ['Generalization', false, []],
    ['TypedElement', true, ['NamedElement']], ['MultiplicityElement', true, []],
    ['Property', false, ['TypedElement', 'MultiplicityElement']], ['Operation', false, ['NamedElement']],
    ['Parameter', false, ['TypedElement', 'MultiplicityElement']], ['InstanceSpecification', false, ['PackageableElement']],
    ['Slot', false, []], ['ValueSpecification', true, ['TypedElement']], ['LiteralInteger', false, ['ValueSpecification']],
    ['LiteralString', false, ['ValueSpecification']], ['LiteralBoolean', false, ['ValueSpecification']], ['InstanceValue', false, ['ValueSpecification']],
];
const UML_REFS: Array<[string, string, string, boolean]> = [
    ['Classifier', 'generalizations', 'Generalization', true], ['Class', 'ownedAttributes', 'Property', true],
    ['Class', 'ownedOperations', 'Operation', true], ['Association', 'memberEnds', 'Property', false],
    ['Generalization', 'specific', 'Classifier', false], ['Generalization', 'general', 'Classifier', false],
    ['TypedElement', 'type', 'Type', false], ['Operation', 'ownedParameters', 'Parameter', true],
    ['InstanceSpecification', 'classifier', 'Classifier', false], ['InstanceSpecification', 'slots', 'Slot', true],
    ['Slot', 'definingFeature', 'Property', false], ['Slot', 'values', 'ValueSpecification', true],
    ['InstanceValue', 'instance', 'InstanceSpecification', false],
];
const UML_ATTRS: Array<[string, string, string]> = [
    ['NamedElement', 'name', 'Pointer_ESTRING'], ['Classifier', 'isAbstract', 'Pointer_EBOOLEAN'],
    ['MultiplicityElement', 'lower', 'Pointer_EINT'], ['MultiplicityElement', 'upper', 'Pointer_EINT'],
    ['Property', 'visibility', 'VisibilityKind'], ['Property', 'isDerived', 'Pointer_EBOOLEAN'], ['Property', 'defaultValue', 'Pointer_ESTRING'],
    ['LiteralInteger', 'value', 'Pointer_EINT'], ['LiteralString', 'value', 'Pointer_ESTRING'], ['LiteralBoolean', 'value', 'Pointer_EBOOLEAN'],
    ['InstanceSpecification', 'weight', 'Pointer_EFLOAT'],
];
const UML: MetamodelSketch = {
    classes: UML_CLASSES.map(([id, abstract, supers]) => ({ id, name: id, abstract, supers })),
    references: UML_REFS.map(([owner, name, type, composition]) => ({ id: `${owner}.${name}`, name, owner, type, composition, aggregation: false })),
    attributes: UML_ATTRS.map(([owner, name, type]) => ({ id: `${owner}.${name}`, name, owner, type })),
};
/** The records Detect writes for UML (bindingDetect.ts), with the three roles of decision 5. */
const UML_SHARED = {
    typeReference: 'InstanceSpecification.classifier', slotContainer: 'InstanceSpecification.slots',
    definingFeature: 'Slot.definingFeature', valueHolder: 'Slot.values',
    valueKinds: [
        { when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' },
        { when: 'instance', create: 'InstanceValue', field: 'InstanceValue.instance' },
    ],
};
const UML_OBJECT: OntoBinding = {
    name: 'object', ...UML_SHARED, featureContainer: 'Class.ownedAttributes',
    generalization: { via: 'Classifier.generalizations', general: 'Generalization.general' },
    abstractFlag: 'Classifier.isAbstract', featureType: 'TypedElement.type', defaultValue: 'Property.defaultValue',
    lower: 'MultiplicityElement.lower', upper: 'MultiplicityElement.upper', visibility: 'Property.visibility',
};
const UML_LINK: OntoBinding = { name: 'link', ...UML_SHARED, featureContainer: 'Association.memberEnds' };
const graded = (b: OntoBinding, sketch: MetamodelSketch = UML) => gradeBinding(b, sketch).map(d => `${d.role}:${d.grade}`);

describe('bindingCheck graded verdicts (P-2026-11-28-1200)', () => {
    it('the UML object record earns one warning, on the feature container: Class is a proper subclass of Classifier', () => {
        const v = checkBindings([UML_OBJECT], UML);
        expect(v.ok).toBe(true);
        expect(v.defects).toEqual([]);
        expect(v.warnings).toEqual([{ binding: 'object', role: 'featureContainer', grade: 'warn', message: expect.stringContaining('a subclass of Classifier') }]);
        expect(v.checkability).toEqual({ status: 'warnings', records: [{ binding: 'object', shape: 'twoLevel', missing: [] }] });
    });

    it('the UML link record earns the same warning on its feature container (Association)', () => {
        expect(graded(UML_LINK)).toEqual(['featureContainer:warn']);
        expect(checkBindings([UML_OBJECT, UML_LINK], UML).ok).toBe(true);
    });

    it('owner rule: a feature of an unrelated class is incompatible and names the context', () => {
        const d = gradeBinding({ ...UML_OBJECT, featureContainer: 'Operation.ownedParameters' }, UML);
        // The feature class becomes Parameter: the roles judged against it follow (lower and upper are inherited).
        // The feature container fails against the classifier class: the type reference, where it comes from, warns
        // (P-2026-11-29-1146); the feature container has its own incompatible finding, so it gets none.
        expect(d.map(x => `${x.role}:${x.grade}`)).toEqual(['featureContainer:incompatible', 'definingFeature:incompatible', 'defaultValue:incompatible', 'visibility:incompatible', 'typeReference:warn']);
        expect(d[0].message).toContain('the classifier class of this record is Classifier (the type of Type reference = InstanceSpecification.classifier), which is not a kind of Operation');
        // A feature on a superclass of the context is ok: the slot class reads the inherited one.
        expect(graded({ ...UML_OBJECT, abstractFlag: 'Classifier.isAbstract', featureType: 'TypedElement.type' })).toEqual(['featureContainer:warn']);
    });

    it('owner rule: a common concrete descendant of the owner and the context warns (a mixin owner)', () => {
        const mixin: MetamodelSketch = {
            ...UML,
            classes: [...UML.classes, { id: 'Flagged', name: 'Flagged', abstract: true, supers: [] }, { id: 'FlaggedClass', name: 'FlaggedClass', abstract: false, supers: ['Class', 'Flagged'] }],
            attributes: [...UML.attributes, { id: 'Flagged.isAbstract', name: 'isAbstract', owner: 'Flagged', type: 'Pointer_EBOOLEAN' }],
        };
        expect(graded({ ...UML_OBJECT, abstractFlag: 'Flagged.isAbstract' }, mixin)).toEqual(['featureContainer:warn', 'abstractFlag:warn']);
    });

    it('reference type: the defining feature leads to the feature class; a wider type warns, an unrelated one is incompatible', () => {
        const wide: MetamodelSketch = { ...UML, references: [...UML.references, { id: 'Slot.wide', name: 'wide', owner: 'Slot', type: 'TypedElement', composition: false, aggregation: false }] };
        expect(graded({ ...UML_OBJECT, definingFeature: 'Slot.wide' }, wide)).toEqual(['featureContainer:warn', 'definingFeature:warn']);
        const d = gradeBinding({ ...UML_OBJECT, definingFeature: 'Slot.values' }, UML).filter(x => x.role === 'definingFeature');
        expect(d.map(x => x.grade)).toEqual(['incompatible']);
        expect(d[0].message).toContain('does not lead to Property');
        expect(graded({ ...UML_OBJECT, generalization: { via: 'Classifier.generalizations', general: 'Generalization.specific' } })).toEqual(['featureContainer:warn']);
    });

    it('containment: the slot container is a composition, else it warns', () => {
        const plain: MetamodelSketch = { ...UML, references: UML.references.map(r => (r.id === 'InstanceSpecification.slots' ? { ...r, composition: false } : r)) };
        expect(graded(UML_LINK, plain)).toEqual(['featureContainer:warn', 'slotContainer:warn']);
        expect(gradeBinding(UML_LINK, plain)[1].message).toContain('is not a composition');
    });

    it('data types: a boolean abstract flag, integer bounds and potency (a decimal one warns); visibility is not judged', () => {
        expect(graded({ ...UML_OBJECT, abstractFlag: 'NamedElement.name' })).toEqual(['featureContainer:warn', 'abstractFlag:incompatible']);
        expect(graded({ ...UML_OBJECT, upper: 'Property.defaultValue' })).toEqual(['featureContainer:warn', 'upper:incompatible']);
        expect(graded({ ...UML_OBJECT, potency: 'InstanceSpecification.weight' })).toEqual(['featureContainer:warn', 'potency:warn']);
        expect(graded({ ...UML_OBJECT, visibility: 'Property.isDerived' })).toEqual(['featureContainer:warn']);
    });

    it('checkBinding keeps the incompatible findings only', () => {
        expect(checkBinding(UML_OBJECT, UML)).toEqual([]);
        expect(roles(checkBinding({ ...UML_OBJECT, featureContainer: 'Operation.ownedParameters' }, UML))).toEqual(['featureContainer', 'definingFeature', 'defaultValue', 'visibility']);
    });
});

describe('bindingCheck checkability (P-2026-11-28-1200)', () => {
    const status = (bindings: OntoBinding[], sketch: MetamodelSketch = SKETCH) => checkBindings(bindings, sketch).checkability?.status;

    it('a record with the type reference alone is checkable (types only)', () => {
        const v = checkBindings([{ name: 'activity', typeReference: 'Activity.activityTypedBy' }], SKETCH);
        expect(v.checkability).toEqual({ status: 'checkable', records: [{ binding: 'activity', shape: 'typesOnly', missing: [] }] });
    });

    it('an incompatible finding makes the binding not checkable; no record is not checkable either', () => {
        expect(status([{ ...OBJECT, featureContainer: 'Class.nope' }])).toBe('notCheckable');
        expect(status([])).toBe('notCheckable');
    });

    it('a shape whose closure is not bound is not checkable: potency without the slot roles', () => {
        const v = checkBindings([{ name: 'object', typeReference: 'Clabject.type', potency: 'Clabject.potency' }], MLM_SKETCH);
        expect(v.ok).toBe(true);
        expect(v.checkability?.status).toBe('notCheckable');
        expect(v.checkability?.records[0].shape).toBe('multilevel');
        expect(v.checkability?.records[0].missing).toEqual(['slotContainer', 'definingFeature', 'valueHolder']);
    });

    it('a record that fits no shape is not checkable: potency with feature sources', () => {
        const sketch: MetamodelSketch = { ...MLM_SKETCH, references: [...MLM_SKETCH.references, ref('Clabject.more', 'Clabject', 'Field')] };
        const v = checkBindings([{ ...MLM, featurePotency: undefined, featureSources: [{ path: ['Clabject.more'] }] }], sketch);
        expect(v.checkability?.records[0].shape).toBeNull();
        expect(v.checkability?.status).toBe('notCheckable');
    });

    it('the MLM record is checkable with warnings: its slot container is no composition in this sketch', () => {
        const v = checkBindings([MLM], MLM_SKETCH);
        expect(v.ok).toBe(true);
        expect(v.warnings?.map(d => d.role)).toEqual(['slotContainer']);
        expect(v.checkability?.status).toBe('warnings');
        expect(v.checkability?.records[0].shape).toBe('multilevel');
    });
});

// The value kinds as a parameter of the service (P-2026-11-28-2352): judged once from the parameters, with the
// checks of the derived role `literalValue` (one field per literal class), one kind per `when`, and the literal class
// concrete and a kind of the type of the value holder.
describe('bindingCheck of the value kinds given by the parameters (P-2026-11-28-2352)', () => {
    const noKinds = (b: OntoBinding): OntoBinding => { const { valueKinds: _k, ...r } = b; return r as OntoBinding; };
    const RECORDS = [noKinds(UML_OBJECT), noKinds(UML_LINK)];
    const KINDS = [
        { when: 'primitive:Boolean', create: 'LiteralBoolean', field: 'LiteralBoolean.value' },
        { when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' },
        { when: 'primitive:Integer', create: 'LiteralInteger', field: 'LiteralInteger.value' },
        { when: 'instance', create: 'InstanceValue', field: 'InstanceValue.instance' },
    ];
    const withKinds = (...kinds: typeof KINDS) => checkBindings(RECORDS, UML, { v: 1, valueKinds: kinds });
    /** The findings on the value kinds, warnings included, as `grade:message`. */
    const kindFindings = (...kinds: typeof KINDS) => {
        const v = withKinds(...kinds);
        return [...v.defects, ...(v.warnings ?? [])].filter(d => d.role === 'valueKinds');
    };

    it('kinds given by the parameters only, none on the records: judged, and a correct table gives no finding', () => {
        const v = withKinds(...KINDS);
        expect(v.ok).toBe(true);
        expect(roles(v.warnings ?? [])).toEqual(['featureContainer', 'featureContainer']);
        expect(v.checkability?.status).toBe('warnings');
        // Without the parameters, the records carry no kinds and none is judged: the function as before.
        const bad = [{ ...KINDS[1], field: 'LiteralInteger.value' }];
        expect(checkBindings(RECORDS, UML).defects).toEqual([]);
        expect(roles(withKinds(...bad).defects)).toEqual(['valueKinds']);
        expect(withKinds(...bad).defects[0].binding).toBe('object');
    });

    it('a field of another class is incompatible, on the field, naming the class the kind creates', () => {
        const d = kindFindings({ when: 'primitive:String', create: 'LiteralString', field: 'LiteralInteger.value' });
        expect(d.map(x => x.grade)).toEqual(['incompatible']);
        expect(d[0].message.startsWith('LiteralInteger.value')).toBe(true);
        expect(d[0].message).toContain('this value kind creates LiteralString, which is not a kind of LiteralInteger');
        // The same kind on a record, without the parameters, as before (bindingCheck.ts, the field of its own kind).
        expect(graded({ ...UML_OBJECT, valueKinds: [{ when: 'primitive:String', create: 'LiteralString', field: 'LiteralInteger.value' }] }))
            .toEqual(['featureContainer:warn', 'valueKinds:incompatible']);
    });

    it('two fields on one literal class are incompatible: a literal class has one literalValue', () => {
        const d = kindFindings(
            { when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' },
            { when: 'primitive:Text', create: 'LiteralString', field: 'NamedElement.name' },
        );
        expect(d.map(x => x.grade)).toEqual(['incompatible']);
        expect(d[0].message.startsWith('NamedElement.name')).toBe(true);
        expect(d[0].message).toContain('LiteralString.value');
        // Two kinds on one class and one field share its literal value: no finding.
        expect(kindFindings(
            { when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' },
            { when: 'primitive:Text', create: 'LiteralString', field: 'LiteralString.value' },
        )).toEqual([]);
    });

    it('a duplicate when is incompatible, on the later kind', () => {
        const d = kindFindings(
            { when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' },
            { when: 'primitive:String', create: 'LiteralInteger', field: 'LiteralInteger.value' },
        );
        expect(d.map(x => x.grade)).toEqual(['incompatible']);
        expect(d[0].message.startsWith('LiteralInteger')).toBe(true);
        expect(d[0].message).toContain('primitive:String');
        // The row is named: the later kind's create, whatever ids the kinds share.
        expect(d[0].path).toBe('valueKinds.1.create');
    });

    it('an abstract create is incompatible, on the create; its field on a subclass still warns', () => {
        const d = kindFindings({ when: 'primitive:String', create: 'ValueSpecification', field: 'LiteralString.value' });
        expect(d.map(x => x.grade)).toEqual(['incompatible', 'warn']);
        expect(d[0].message.startsWith('ValueSpecification')).toBe(true);
        expect(d[0].message).toContain('abstract');
    });

    it('a create outside the type of the value holder is incompatible, on the create', () => {
        const d = kindFindings({ when: 'primitive:String', create: 'Property', field: 'Property.defaultValue' });
        expect(d.map(x => x.grade)).toEqual(['incompatible']);
        expect(d[0].message.startsWith('Property')).toBe(true);
        expect(d[0].message).toContain('ValueSpecification');
        expect(d[0].message).toContain('Slot.values');
    });
});

// Informative findings (P-2026-11-29-1146): a message names elements, never ids, and a rule that fails against a derived
// class role names the derivation; the row the class comes from carries the count of the rows that fail with it.
describe('bindingCheck findings name elements and the derivation behind them (P-2026-11-29-1146)', () => {
    const ENUM: MetamodelSketch = {
        classes: [...UML.classes, { id: 'Enumeration', name: 'Enumeration', abstract: false, supers: ['DataType'] },
            { id: 'EnumerationLiteral', name: 'EnumerationLiteral', abstract: false, supers: ['InstanceSpecification'] }],
        references: [...UML.references, { id: 'Enumeration.ownedLiterals', name: 'ownedLiterals', owner: 'Enumeration', type: 'EnumerationLiteral', composition: true, aggregation: false }],
        attributes: UML.attributes,
    };
    /** The screenshot of 2026-11-29 11:44: the type reference set to `Enumeration.ownedLiterals`. */
    const SHOT: OntoBinding = { ...UML_OBJECT, typeReference: 'Enumeration.ownedLiterals' };
    const FROM = 'Type reference = Enumeration.ownedLiterals';

    it('the four rows of the screenshot each name their feature, its class and the derivation', () => {
        const v = checkBindings([SHOT], ENUM);
        const row = (d: { role: string; path?: string }) => d.path ?? d.role;
        expect(v.defects.map(row)).toEqual(['featureContainer', 'generalization.via', 'generalization.general', 'slotContainer', 'abstractFlag']);
        const [container, via, general, slots, flag] = v.defects.map(d => d.message);
        expect(container).toBe(`Class.ownedAttributes is declared on Class; the classifier class of this record is EnumerationLiteral (the type of ${FROM}), which is not a kind of Class.`);
        expect(via).toBe(`Classifier.generalizations is declared on Classifier; the classifier class of this record is EnumerationLiteral (the type of ${FROM}), which is not a kind of Classifier.`);
        expect(general).toContain('Generalization.general does not lead to EnumerationLiteral');
        expect(general).toContain(`the classifier class of this record, the type of ${FROM}`);
        expect(slots).toBe(`InstanceSpecification.slots is declared on InstanceSpecification; the instance class of this record is Enumeration (the owner of ${FROM}), which is not a kind of InstanceSpecification.`);
        expect(flag).toContain('Classifier.isAbstract is declared on Classifier');
        expect(flag).toContain(FROM);
        expect(v.checkability?.status).toBe('notCheckable');
    });

    it('the type reference carries one warn listing the rows that depend on it and fail; it does not decide the checkability', () => {
        const v = checkBindings([SHOT], ENUM);
        expect(v.warnings?.filter(d => d.role === 'typeReference')).toEqual([{
            binding: 'object', role: 'typeReference', grade: 'warn',
            message: '5 rows depend on this choice and fail: Feature container, Generalization, General, Slot container, Abstract flag. '
                + 'Enumeration.ownedLiterals makes EnumerationLiteral the classifier class and Enumeration the instance class.',
        }]);
        // The record is not checkable through the failing rows: without them it is not, and the warn never comes alone.
        expect(checkBindings([UML_OBJECT], UML).warnings?.map(d => d.role)).toEqual(['featureContainer']);
        // A source row with an incompatible finding of its own gets no warn: the worse grade is already there.
        const own = gradeBinding({ ...UML_OBJECT, featureContainer: 'Operation.ownedParameters' }, UML);
        expect(own.filter(d => d.role === 'featureContainer').map(d => d.grade)).toEqual(['incompatible']);
    });

    it('a warning against a derived class names the derivation too', () => {
        const [w] = checkBindings([UML_OBJECT], UML).warnings ?? [];
        expect(w.message).toContain('a subclass of Classifier');
        expect(w.message).toContain('Classifier is the classifier class of this record, the type of Type reference = InstanceSpecification.classifier.');
    });

    it('a generalization finding carries its row, so the dialog does not read the row from the message', () => {
        const d = checkBindings([SHOT], ENUM).defects.filter(x => x.role === 'generalization');
        expect(d.map(x => x.path)).toEqual(['generalization.via', 'generalization.general']);
    });

    // Every element renamed to a Jjodel id, its name kept: an id in a message shows (the screenshot's `Pointer…_USER_86`).
    function pointerized(sketch: MetamodelSketch, bindings: OntoBinding[], params?: OntoParameters) {
        const ids = new Map<string, string>();
        [...sketch.classes, ...sketch.references, ...sketch.attributes].forEach((x, n) => ids.set(x.id, `Pointer17959486340${String(n).padStart(2, '0')}_USER_${n}`));
        const to = (id: string) => ids.get(id) ?? id;
        const deep = <T,>(x: T): T => JSON.parse(JSON.stringify(x), (k, v) => (typeof v === 'string' && k !== 'name' && k !== 'when' ? to(v) : v));
        return {
            sketch: {
                classes: sketch.classes.map(c => ({ ...c, id: to(c.id), supers: c.supers.map(to) })),
                references: sketch.references.map(r => ({ ...r, id: to(r.id), owner: to(r.owner), type: to(r.type) })),
                attributes: sketch.attributes.map(a => ({ ...a, id: to(a.id), owner: to(a.owner), type: to(a.type) })),
            },
            bindings: deep(bindings),
            params: params && deep(params),
        };
    }

    it('no message of the defective cases of this file holds an id, on Jjodel ids', () => {
        const ID = /Pointer\d|_USER_|\bid\b/;
        expect(ID.test(pointerized(SKETCH, [OBJECT]).sketch.classes[0].id)).toBe(true);
        const MLM_SOURCES: MetamodelSketch = { ...MLM_SKETCH, references: [...MLM_SKETCH.references, ref('Clabject.more', 'Clabject', 'Field')] };
        const UML_POTENCY: MetamodelSketch = { ...SKETCH, attributes: [...SKETCH.attributes, attr('Property.potency', 'Property', 'Pointer_EINT')] };
        const WIDE: MetamodelSketch = { ...UML, references: [...UML.references, { id: 'Slot.wide', name: 'wide', owner: 'Slot', type: 'TypedElement', composition: false, aggregation: false }] };
        const PLAIN: MetamodelSketch = { ...UML, references: UML.references.map(r => (r.id === 'InstanceSpecification.slots' ? { ...r, composition: false } : r)) };
        const { slotContainer: _s, ...noContainer } = OBJECT;
        const noKinds = (b: OntoBinding): OntoBinding => { const { valueKinds: _k, ...r } = b; return r as OntoBinding; };
        const kinds = (...k: OntoValueKind[]): OntoParameters => ({ v: 1, valueKinds: k });
        const CASES: Array<[MetamodelSketch, OntoBinding[], OntoParameters?]> = [
            [SKETCH, [OBJECT, { name: 'link', typeReference: 'IS.classifier', featureContainer: 'Association.memberEnds' }]],
            [SKETCH, [{ ...OBJECT, generalization: { direct: 'Class.isAbstract' } }]],
            [SKETCH, [{ ...OBJECT, featureContainer: 'Class.nope' }]],
            [SKETCH, [{ ...OBJECT, typeReference: 'Class.isAbstract' }]],
            [SKETCH, [{ ...OBJECT, featureContainer: 'Class' }]],
            [SKETCH, [{ ...OBJECT, abstractFlag: 'IS.slots' }]],
            [SKETCH, [{ ...OBJECT, defaultValue: 'Property.type' }]],
            [SKETCH, [{ ...OBJECT, featureType: 'Class.isAbstract' }]],
            [SKETCH, [{ ...OBJECT, valueHolder: 'Slot' }]],
            [SKETCH, [{ ...OBJECT, valueHolder: 'LiteralString.value' }]],
            [SKETCH, [{ ...OBJECT, valueKinds: [{ when: 'primitive:String', create: 'LiteralString.value', field: 'LiteralString' }] }]],
            [SKETCH, [{ ...OBJECT, slotContainer: 'Other.slots' }]],
            [SKETCH, [{ ...OBJECT, definingFeature: 'Class.generalizations' }]],
            [SKETCH, [noContainer as OntoBinding]],
            [SKETCH, [OBJECT, { ...OBJECT }]],
            [SKETCH, [{ ...OBJECT, typeReference: 'nope' }, { name: 'b', typeReference: 'also-nope' }]],
            [DCN_SKETCH, [withPath(['Class.viewpoints', 'Viewpoint.nope', 'DynamicClass.attributes'])]],
            [DCN_SKETCH, [withPath(['Class.viewpoints', 'Viewpoint.name'])]],
            [DCN_SKETCH, [withPath(['Viewpoint', 'DynamicClass.attributes'])]],
            [DCN_SKETCH, [withPath(PATH, ['Class.viewpoints', 'DynamicClass.attributes'], ['Class.viewpoints', 'Viewpoint.classes'])]],
            [DCN_SKETCH, [withPath(['Class.viewpoints', 'Viewpoint.classes', 'DynamicClass.events'])]],
            [MLM_SKETCH, [{ ...MLM, potency: 'Clabject.type' }, { ...MLM, name: 'b', featurePotency: 'Field.nope' }]],
            [MLM_SKETCH, [{ ...MLM, potency: 'Field.potency', featurePotency: 'Clabject.potency' }]],
            [MLM_SOURCES, [{ ...MLM, featureSources: [{ path: ['Clabject.more'] }] }]],
            [UML_POTENCY, [{ ...OBJECT, featurePotency: 'Property.potency' }]],
            [UML, [{ ...UML_OBJECT, featureContainer: 'Operation.ownedParameters' }]],
            [UML, [{ ...UML_OBJECT, abstractFlag: 'NamedElement.name', upper: 'Property.defaultValue', potency: 'InstanceSpecification.weight' }]],
            [UML, [{ ...UML_OBJECT, definingFeature: 'Slot.values' }]],
            [WIDE, [{ ...UML_OBJECT, definingFeature: 'Slot.wide' }]],
            [PLAIN, [UML_LINK]],
            [ENUM, [SHOT]],
            [UML, [noKinds(UML_OBJECT)], kinds({ when: 'primitive:String', create: 'LiteralString', field: 'LiteralInteger.value' })],
            [UML, [noKinds(UML_OBJECT)], kinds({ when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' }, { when: 'primitive:Text', create: 'LiteralString', field: 'NamedElement.name' })],
            [UML, [noKinds(UML_OBJECT)], kinds({ when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' }, { when: 'primitive:String', create: 'LiteralInteger', field: 'LiteralInteger.value' })],
            [UML, [noKinds(UML_OBJECT)], kinds({ when: 'primitive:String', create: 'ValueSpecification', field: 'LiteralString.value' })],
            [UML, [noKinds(UML_OBJECT)], kinds({ when: 'primitive:String', create: 'Property', field: 'Property.defaultValue' })],
        ];
        const messages = CASES.flatMap(([sketch, bindings, params]) => {
            const p = pointerized(sketch, bindings, params);
            const v = checkBindings(p.bindings, p.sketch, p.params);
            return [...v.defects, ...(v.warnings ?? [])].map(d => d.message);
        });
        expect(messages.length).toBeGreaterThan(CASES.length);
        expect(messages.filter(m => ID.test(m))).toEqual([]);
    });
});
