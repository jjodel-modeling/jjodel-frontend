/**
 * ontoCatalog — the one catalog of the instantiation STC (P-2026-11-28-1200, decisions 1 to 3; discovery 2026-11-28
 * §Q1, §Q4), declared as data on the model of the simulation's `roleCatalog.ts`.
 *
 * A role has the shape of its stored value (an id, the generalization's two forms, the value-kind table, the list of
 * feature-source paths), the sorts its ids may have, the class role whose instances carry the feature it names (its
 * context, read by the owner rule), what its values are (its target), a cardinality, the roles it depends on, and the
 * group it belongs to. Codec, checker, detector and dialog read their role lists, sorts and labels from here.
 *
 * `valueKinds` is in the `parameters` group (decision 6): the service reads it from its parameters (bindingCodec.ts,
 * `ontoParameters`), a record that still carries it is read as before, and the dialog lists it on the `object` record.
 *
 * There are no class roles of their own: the instance, classifier, feature and slot classes are derived, the owners and
 * types of bound references (`ONTO_CLASS_ROLES`), as the simulation derives its event class. The payload of a literal is
 * a derived feature role, `literalValue` (`ONTO_FEATURE_ROLES`), the field of a value kind on its literal class.
 *
 * `object` and `link` are two contexts of the one catalog, two records of one binding (R-OI-8), not two catalogs.
 *
 * The four clients are four shapes of one alternative group (`ONTO_SHAPES`): types only, two-level (UML), multilevel
 * (plus the level roles), dynamic features (plus the feature sources). A shape turns on the core group and its own; a
 * shape's closure lists what it requires, so the slot group is all-or-none through the closure of the shapes that have
 * it, and `featurePotency` and `featureSources` exclude each other because no shape turns on both groups. No profile
 * object and no profile UI: the shapes are data, read by the checker.
 *
 * Pure data and functions: no import.
 */

/** The roles, in the order a record is written (bindingCodec.ts). */
export const ONTO_ROLE_IDS = [
    'typeReference', 'featureContainer', 'generalization', 'slotContainer', 'definingFeature', 'valueHolder', 'abstractFlag',
    'featureType', 'defaultValue', 'valueKinds', 'featureSources', 'potency', 'featurePotency', 'lower', 'upper', 'visibility',
] as const;

export type OntoRoleId = typeof ONTO_ROLE_IDS[number];

/** The sort of a metamodel element a role's id may have. */
export type OntoElementSort = 'reference' | 'attribute' | 'class';

/** How a role's value is stored: one id, or one of three composite shapes. */
export type OntoValueShape = 'id' | 'generalization' | 'valueKinds' | 'featureSources';

/** The derived class roles, owners and types of bound references (`ONTO_CLASS_ROLES`). */
export type OntoClassRole = 'instance' | 'classifier' | 'feature' | 'slot' | 'generalizationLink' | 'literal';

/** What a role's values are: a class role, a data type, or a value or type the catalog does not constrain. */
export type OntoTarget = OntoClassRole | 'boolean' | 'integer' | 'enumeration' | 'value' | 'type';

/** `parameters` holds what a record stored before it became a parameter of the service (decision 6): no shape turns it on,
 *  and a record's shape does not count it. */
export type OntoGroup = 'core' | 'slots' | 'levels' | 'sources' | 'parameters';

/** A part of a composite role, as the dialog lists it (`generalization.via`, `valueKinds.<i>.field`). */
export interface OntoRolePart {
    readonly sorts: readonly OntoElementSort[];
    readonly context: OntoClassRole | null;
    readonly target: OntoTarget | null;
    readonly label: string;
    readonly help: string;
}

export interface OntoRoleDescriptor {
    readonly id: OntoRoleId;
    readonly group: OntoGroup;
    readonly value: OntoValueShape;
    /** The sorts of an `id` role's value; empty for a composite role (its parts say). */
    readonly sorts: readonly OntoElementSort[];
    /** The class role whose instances carry the feature the role names; `null` when the role defines that class. */
    readonly context: OntoClassRole | null;
    readonly target: OntoTarget | null;
    readonly cardinality: 'single' | 'multi';
    /** Every record binds it (the codec refuses one without it). */
    readonly required: boolean;
    readonly dependsOn: readonly OntoRoleId[];
    /** A reference role that expects a composition (the containment rule of bindingCheck.ts). */
    readonly composition?: boolean;
    readonly label: string;
    readonly help: string;
    /** Listed in the dialog's role table; a role not listed is kept as it is stored. */
    readonly inDialog: boolean;
    /** The parts of a composite role, by name. */
    readonly parts?: { readonly [part: string]: OntoRolePart };
}

const id = (sorts: readonly OntoElementSort[]) => ({ value: 'id' as const, sorts, cardinality: 'single' as const, required: false });

const DESCRIPTORS: { readonly [K in OntoRoleId]: Omit<OntoRoleDescriptor, 'id'> } = {
    typeReference: {
        ...id(['reference']), group: 'core', required: true, context: null, target: 'classifier', dependsOn: [], inDialog: true,
        label: 'Type reference', help: 'Instance to classifier, owned by the instance metaclass',
    },
    featureContainer: {
        ...id(['reference']), group: 'core', context: 'classifier', target: 'feature', dependsOn: ['typeReference'], inDialog: true,
        label: 'Feature container', help: 'Classifier to its properties',
    },
    generalization: {
        value: 'generalization', sorts: [], cardinality: 'single', required: false, group: 'core', context: 'classifier', target: 'classifier',
        dependsOn: ['typeReference'], inDialog: true, label: 'Generalization', help: 'Classifier to its general classifiers',
        parts: {
            via: { sorts: ['reference'], context: 'classifier', target: 'generalizationLink', label: 'Generalization', help: 'Classifier to its generalizations' },
            general: { sorts: ['reference'], context: 'generalizationLink', target: 'classifier', label: 'General', help: 'Generalization to the general classifier' },
            direct: { sorts: ['reference'], context: 'classifier', target: 'classifier', label: 'Generalization', help: 'Classifier to its general classifiers' },
        },
    },
    slotContainer: {
        ...id(['reference']), group: 'slots', context: 'instance', target: 'slot', dependsOn: ['typeReference'], inDialog: true,
        composition: true, label: 'Slot container', help: 'Instance to its slots',
    },
    definingFeature: {
        ...id(['reference']), group: 'slots', context: 'slot', target: 'feature', dependsOn: ['slotContainer'], inDialog: true,
        label: 'Defining feature', help: 'Slot to its property, owned by the slot metaclass',
    },
    valueHolder: {
        ...id(['reference', 'attribute']), group: 'slots', context: 'slot', target: 'value', dependsOn: ['slotContainer'], inDialog: true,
        label: 'Value holder', help: 'Slot to its value',
    },
    abstractFlag: {
        ...id(['attribute']), group: 'core', context: 'classifier', target: 'boolean', dependsOn: ['typeReference'], inDialog: true,
        label: 'Abstract flag', help: 'The abstract flag of a classifier',
    },
    featureType: {
        ...id(['reference']), group: 'core', context: 'feature', target: 'type', dependsOn: ['featureContainer'], inDialog: true,
        label: 'Feature type', help: 'Property to its type',
    },
    defaultValue: {
        ...id(['attribute']), group: 'core', context: 'feature', target: 'value', dependsOn: ['featureContainer'], inDialog: true,
        label: 'Default value', help: 'The default value of a property',
    },
    valueKinds: {
        value: 'valueKinds', sorts: [], cardinality: 'multi', required: false, group: 'parameters', context: 'literal', target: 'value',
        dependsOn: ['valueHolder'], inDialog: true, label: 'Value kinds', help: 'How a primitive type becomes a literal value',
        parts: {
            create: { sorts: ['class'], context: null, target: 'literal', label: 'literal', help: 'The literal metaclass a value of this kind creates' },
            field: { sorts: ['reference', 'attribute'], context: 'literal', target: 'value', label: 'value', help: 'The feature of the literal that holds the value' },
        },
    },
    featureSources: {
        value: 'featureSources', sorts: [], cardinality: 'multi', required: false, group: 'sources', context: 'classifier', target: 'feature',
        dependsOn: ['typeReference'], inDialog: false, label: 'Feature sources', help: 'Paths of references from a classifier to more features',
    },
    potency: {
        ...id(['attribute']), group: 'levels', context: 'instance', target: 'integer', dependsOn: ['typeReference'], inDialog: false,
        label: 'Potency', help: 'How many levels of instances a clabject still admits',
    },
    featurePotency: {
        ...id(['attribute']), group: 'levels', context: 'feature', target: 'integer', dependsOn: ['featureContainer'], inDialog: false,
        label: 'Feature potency', help: 'How many levels below its classifier a feature becomes a slot',
    },
    lower: {
        ...id(['attribute']), group: 'core', context: 'feature', target: 'integer', dependsOn: ['featureContainer'], inDialog: true,
        label: 'Lower bound', help: 'The lower bound of a property, set on a new one',
    },
    upper: {
        ...id(['attribute']), group: 'core', context: 'feature', target: 'integer', dependsOn: ['featureContainer'], inDialog: true,
        label: 'Upper bound', help: 'The upper bound of a property, set on a new one',
    },
    visibility: {
        ...id(['attribute']), group: 'core', context: 'feature', target: 'enumeration', dependsOn: ['featureContainer'], inDialog: true,
        label: 'Visibility', help: 'The visibility of a property, set on a new one',
    },
};

export const ONTO_CATALOG: readonly OntoRoleDescriptor[] = ONTO_ROLE_IDS.map(r => ({ id: r, ...DESCRIPTORS[r] }));

export const isOntoRoleId = (s: string): s is OntoRoleId => (ONTO_ROLE_IDS as readonly string[]).includes(s);

export function ontoRole(r: OntoRoleId): OntoRoleDescriptor {
    return ONTO_CATALOG.find(d => d.id === r) as OntoRoleDescriptor;
}

/** The roles stored as one id, in catalog order. */
export const ONTO_ID_ROLES: readonly OntoRoleId[] = ONTO_CATALOG.filter(d => d.value === 'id').map(d => d.id);

/** The roles of `group`, in catalog order. */
export function rolesOfGroup(group: OntoGroup): OntoRoleId[] {
    return ONTO_CATALOG.filter(d => d.group === group).map(d => d.id);
}

/** Where a derived class role is read: the owner or the type of a bound reference, or the class a part binds. */
export const ONTO_CLASS_ROLES: { readonly [K in OntoClassRole]: { readonly from: string; readonly end: 'owner' | 'type' | 'class'; readonly label: string } } = {
    instance: { from: 'typeReference', end: 'owner', label: 'instance class' },
    classifier: { from: 'typeReference', end: 'type', label: 'classifier class' },
    feature: { from: 'featureContainer', end: 'type', label: 'feature class' },
    slot: { from: 'slotContainer', end: 'type', label: 'slot class' },
    generalizationLink: { from: 'generalization.via', end: 'type', label: 'generalization class' },
    literal: { from: 'valueKinds.create', end: 'class', label: 'literal class' },
};

/** The derived feature roles (P-2026-11-28-2352): a feature a part binds, read in the context of a derived class role. */
export type OntoFeatureRole = 'literalValue';

/**
 * `literalValue` is the payload of a literal: the field of a value kind, a feature of the literal class that kind
 * creates. `multi`: the table binds several, one per literal class, which the checker holds (bindingCheck.ts).
 */
export const ONTO_FEATURE_ROLES: {
    readonly [K in OntoFeatureRole]: {
        readonly from: string; readonly context: OntoClassRole; readonly sorts: readonly OntoElementSort[];
        readonly cardinality: 'single' | 'multi'; readonly label: string;
    }
} = {
    literalValue: { from: 'valueKinds.field', context: 'literal', sorts: ['reference', 'attribute'], cardinality: 'multi', label: 'literal value' },
};

/** The contexts of the catalog: the records a binding holds, each a partial map of the roles (R-OI-8). */
export const ONTO_RECORDS = ['object', 'link'] as const;
export type OntoRecordName = typeof ONTO_RECORDS[number];

export const ONTO_RECORD_LABEL: { readonly [K in OntoRecordName]: string } = {
    object: 'instances of classes',
    link: 'instances of associations',
};

// ---------------------------------------------------------------------------
// Shapes (decision 3): four alternatives of one group
// ---------------------------------------------------------------------------

export type OntoShapeId = 'typesOnly' | 'twoLevel' | 'multilevel' | 'dynamicFeatures';

/** A closure item: a role, or one of several roles. */
export type OntoRequiredItem = OntoRoleId | { readonly either: readonly OntoRoleId[] };

export interface OntoShape {
    readonly id: OntoShapeId;
    readonly label: string;
    /** The groups the shape turns on; the roles of the others are off. */
    readonly groups: readonly OntoGroup[];
    /** What a record of the shape binds. */
    readonly closure: readonly OntoRequiredItem[];
}

const SLOTS = rolesOfGroup('slots');

/** In order from the smallest: a record's shape is the first that turns on every role it binds. */
export const ONTO_SHAPES: readonly OntoShape[] = [
    { id: 'typesOnly', label: 'Types only', groups: ['core'], closure: ['typeReference'] },
    { id: 'twoLevel', label: 'Two-level', groups: ['core', 'slots'], closure: ['typeReference', ...SLOTS] },
    { id: 'multilevel', label: 'Multilevel', groups: ['core', 'slots', 'levels'], closure: ['typeReference', ...SLOTS, { either: ['potency', 'featurePotency'] }] },
    { id: 'dynamicFeatures', label: 'Dynamic features', groups: ['core', 'slots', 'sources'], closure: ['typeReference', ...SLOTS, 'featureSources'] },
];

/** The roles a shape turns on, in catalog order. */
export function shapeRoles(shape: OntoShape): OntoRoleId[] {
    return ONTO_CATALOG.filter(d => shape.groups.includes(d.group)).map(d => d.id);
}

/** The roles of the catalog `record` binds, in catalog order; a `parameters` role it still carries is not one. */
export function boundRoles(record: Readonly<Record<string, unknown>>): OntoRoleId[] {
    return ONTO_CATALOG.filter(d => d.group !== 'parameters' && record[d.id] !== undefined).map(d => d.id);
}

/** The shape of a record: the first that turns on every role it binds; `null` when none does (an exclusion broken). */
export function shapeOf(record: Readonly<Record<string, unknown>>): OntoShape | null {
    const bound = boundRoles(record);
    return ONTO_SHAPES.find(s => bound.every(r => shapeRoles(s).includes(r))) ?? null;
}

/** The closure items of `shape` that `record` does not bind, in closure order. */
export function missingOf(shape: OntoShape, record: Readonly<Record<string, unknown>>): OntoRequiredItem[] {
    const has = (r: OntoRoleId) => record[r] !== undefined;
    return shape.closure.filter(item => (typeof item === 'string' ? !has(item) : !item.either.some(has)));
}
