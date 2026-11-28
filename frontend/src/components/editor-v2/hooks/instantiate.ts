/**
 * instantiate — the ontological instantiation services of the editor-v2 canvas (R-OI-2, R-OI-3, R-OI-10; discovery
 * 2026-10-20 §3.2, §3.3, slice S2; plan `docs/discovery/discovery_2026-10-20_onto_s2_plan.md`).
 *
 * Two halves in one file, split the way `createAdapter.ts` / `createDraw.ts` are split:
 *
 *  - the READ half is pure. It takes `get`, a lookup of the store's D records by id (`store.getState().idlookup` in the
 *    app, a plain object in the bench), and imports nothing from the joiner, whose barrel reaches monaco and fails at
 *    import under vitest. `ontoReadView` is the `OntoReadView` of `bindingReader.ts` over those records; the menu
 *    options and the synthesis plan are computed from it. Reads only.
 *  - the WRITE half, `instantiate`, reaches the store and `createInstance` (`createAdapter.ts:491`) through a dynamic
 *    `import()`, so the bench never loads them. It writes through `createInstance`, and the node layout below. The instance's vertex is the
 *    one `useJjomSync` Step 2bis gives a new root: a `createVertexForObject` at the click point, right after the
 *    create, left the instantiation out of the undo history (measured, P-2026-10-21-0100: Cmd+Z never removed it and
 *    walked back the entries before it instead; without it one Cmd+Z removes the instance and its slots). The click
 *    reaches the node through the layout write instead (ticket (a), P-2026-10-21-1016). `syncSlots` (S3a) is the same
 *    path on an existing instance: only its missing slots, through the slot loop `synthesize` uses.
 *
 * ── The synthesis ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * One instance of the record's instance metaclass (the owner of `typeReference`) with `typeReference = classifier`;
 * then, for each feature of `dueFeatures` in order (the closure itself without a feature potency, R-OI-26), one slot
 * (the type of `slotContainer`) whose `definingFeature`
 * is the feature; then, when the feature has a `defaultValue` and `valueKinds` an entry for its type, one value object
 * in the slot's `valueHolder`. Every create is contained, so each waits for its owner's slot to exist: the DValues of a
 * new object come from its constructor actions, which have not run when `addObject` returns (`createAdapter.ts`
 * header, «The values arrive with the create, not after it»). Each slot is also awaited in its owner's list before the
 * next one is made, so the order of the list is the closure's.
 *
 * The value kinds, the type of a new feature and its defaults are the service's parameters (`readOntoParameters`,
 * P-2026-11-28-1200, decision 6), read before a record's own value kinds. A metamodel with no parameters key is read as
 * before them: its record's value kinds, and the UML defaults of a new feature found by name (`propertyDefaults`).
 *
 * No outer TRANSACTION (rule 12): `addObject` opens its own. One instantiation is one undo entry by an undo group of
 * the history reducer instead (`beginUndoGroup` / `endUndoGroup`, `reducer.ts`, P-2026-10-21-1016): every write lands
 * in the store as it is made, so the waits below see it, and the group keeps them as one entry whose undo removes every
 * record created, `idlookup` included. The group closes after the deferred seeding of every created object has landed
 * (`seedLanded`) and after the node layout has landed (`layoutLanded`), so neither pushes an entry of its own.
 *
 * ── The node layout ───────────────────────────────────────────────────────────────────────────────────────────────
 *
 * A view that authors a `defaultSize` draws a vertex with no manual size at exactly that box (`nodeSizing.ts`,
 * manual > default > derived), so an object box 60 high clipped the header and all rows but two (ticket of
 * 2026-10-21, P-2026-10-21-0655). After the slots, the instance's vertex is given the box of `instanceBoxSize` under the
 * layout in force, through the layout resolver, as a manual size: the rule the UML fixture sizes every drawn box with.
 * Every other exclusive viewpoint that draws the instance gets its box under its own layout too, so an instance made
 * from the class diagram is not left at the default box in the object diagram (ticket (c), P-2026-10-21-1016). The same
 * write gives the node the position the caller's `InstancePlacement` asks for under each of those layouts: the right
 * click of the pane menu, the centre of the view where there is no click (ticket (a)).
 */

import {
    decodeOntoBindings, decodeOntoParameters, ONTO_BINDINGS_KEY, ONTO_PARAMETERS_KEY, type OntoBinding, type OntoParameters, type OntoValueKind,
} from '../../../model/ontological/bindingCodec';
import {
    clabjectPotency, dueFeatures, featureClosure, featurePotencyOf, instantiableClassifiers, linkEnds, ontoLevel, recordFor, slotDiff,
    typeChain, type OntoReadView,
} from '../../../model/ontological/bindingReader';
import { classRailGroups, containerFor, type ClassRailGroup } from '../../../model/ontological/classRail';
import { sketchOfMetamodel } from '../sim/metamodelSketch';
import { authoredDefaultSize } from '../nodes/nodeSizing';
import type { VertexLayoutWrite } from '../viewpoint/layout/vertexLayout';

/** A D record of the store by id, `undefined` when there is none. */
export type DGet = (id: string) => any;

/** The record of the bindings that feeds the creation menu (R-OI-8: links are the `link` record, S4). */
export const OBJECT_RECORD = 'object';

const isId = (v: unknown): v is string => typeof v === 'string' && v !== '';

/** The DValue of the M1 object `objectId` that instantiates the M2 feature `featureId`. */
function featureValue(get: DGet, objectId: string, featureId: string): any {
    for (const vid of get(objectId)?.features ?? []) {
        const v = isId(vid) ? get(vid) : undefined;
        if (v?.instanceof === featureId) return v;
    }
    return undefined;
}

/** The `OntoReadView` over the store's D records. */
export function ontoReadView(get: DGet): OntoReadView {
    return {
        metaclassOf: id => {
            const m = get(id)?.instanceof;
            return isId(m) ? m : undefined;
        },
        referenceTargets: (objectId, referenceId) =>
            ((featureValue(get, objectId, referenceId)?.values ?? []) as unknown[]).filter(isId).filter(t => get(t) !== undefined),
        attributeValue: (objectId, attributeId) => featureValue(get, objectId, attributeId)?.values?.[0],
        ownerOf: featureId => {
            const f = get(featureId)?.father;
            return isId(f) ? f : undefined;
        },
        conformsTo: (metaclassId, superId) => {
            const seen = new Set<string>();
            const stack = [metaclassId];
            while (stack.length > 0) {
                const c = stack.pop()!;
                if (c === superId) return true;
                if (seen.has(c)) continue;
                seen.add(c);
                for (const s of get(c)?.extends ?? []) if (isId(s)) stack.push(s);
            }
            return false;
        },
    };
}

/** The bindings declared on the metamodel of the M1 model `modelId`; none when the key is absent or unreadable. */
export function readOntoBindings(get: DGet, modelId: string): OntoBinding[] {
    const metamodel = get(modelId)?.instanceof;
    if (!isId(metamodel)) return [];
    const decoded = decodeOntoBindings(get(metamodel)?._state?.[ONTO_BINDINGS_KEY]);
    return decoded.ok ? decoded.value.bindings : [];
}

/** A single-entry memo of the last parameters key decoded, as `memoBindings` keeps the bindings'. */
let parametersMemo: { bag: unknown; value: OntoParameters | null } | null = null;

/** The service parameters on the metamodel of the M1 model `modelId`; `null` when the key is absent or unreadable. */
export function readOntoParameters(get: DGet, modelId: string): OntoParameters | null {
    const metamodel = get(modelId)?.instanceof;
    const bag = isId(metamodel) ? get(metamodel)?._state?.[ONTO_PARAMETERS_KEY] : undefined;
    if (bag === undefined || bag === null) return null;
    if (parametersMemo !== null && parametersMemo.bag === bag) return parametersMemo.value;
    const decoded = decodeOntoParameters(bag);
    parametersMemo = { bag, value: decoded.ok ? decoded.value : null };
    return parametersMemo.value;
}

/** The value kinds the service reads for `record`: the parameters', else the record's own, else `fallback`'s. */
export function valueKindsOf(params: OntoParameters | null, record: OntoBinding, fallback?: OntoBinding | null): readonly OntoValueKind[] {
    return params?.valueKinds ?? record.valueKinds ?? fallback?.valueKinds ?? [];
}

/** The `object` record of the model's metamodel, `null` without one. */
export function objectRecord(get: DGet, modelId: string): OntoBinding | null {
    return readOntoBindings(get, modelId).find(b => b.name === OBJECT_RECORD) ?? null;
}

/** The `object` record when it is the most specific record of `instanceId` (S3a, decision D4), `null` otherwise. */
export function instanceObjectRecord(get: DGet, modelId: string, instanceId: string): OntoBinding | null {
    const record = recordFor(ontoReadView(get), readOntoBindings(get, modelId), instanceId);
    return record?.name === OBJECT_RECORD ? record : null;
}

/** The M1 objects of the model: its roots, then breadth first every object contained in their slots; each once. */
export function modelObjectIds(get: DGet, modelId: string): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    const queue: string[] = ((get(modelId)?.objects ?? []) as unknown[]).filter(isId);
    while (queue.length > 0) {
        const id = queue.shift()!;
        if (seen.has(id) || get(id)?.className !== 'DObject') continue;
        seen.add(id);
        out.push(id);
        for (const vid of get(id)?.features ?? []) {
            for (const child of (get(vid)?.values ?? []) as unknown[]) {
                if (isId(child) && get(child)?.father === vid) queue.push(child);
            }
        }
    }
    return out;
}

export interface CreationOption {
    id: string;
    name: string;
}

/**
 * The classifiers the record lets an instance be made of, sorted by name; with a viewpoint, only those whose instances
 * land at one of its levels (R-OI-29). No viewpoint reads `both`, as `ontoLevelOf` does: every classifier.
 */
export function creationOptions(get: DGet, binding: OntoBinding, modelId: string, viewpointId?: string | null): CreationOption[] {
    const view = ontoReadView(get);
    const ids = atLevels(view, binding, instantiableClassifiers(view, binding, modelObjectIds(get, modelId)), ontoLevelsOf(get, viewpointId));
    return ids
        .map(id => ({ id, name: String(get(id)?.name ?? id) }))
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** The record of the links between two instances (R-OI-8, S4): the rail lists it, not instantiable (R-OI-18). */
export const LINK_RECORD = 'link';

/** The dataTransfer key of a drag from the «Instances of» rail (R-OI-18). Not `application/reactflow`, which routes a
 *  drop into the linguistic palette and the ClassNode/EnumNode drop handlers; a module constant, not an event. */
export const ONTO_DRAG_MIME = 'application/jjodel-onto';

export interface OntoRailSection {
    record: OntoBinding;
    options: CreationOption[];
    /** The `link` record before S4: a link is drawn between two instances, never dropped alone (R-OI-5). */
    disabled: boolean;
}

/**
 * The «Instances of» groups of the rail (R-OI-18): the `object` record, then the `link` record disabled, each with the
 * options of `creationOptions`; none without a binding. The signature is `''` with no group and changes with any
 * record or option, id or name: the rail's selector compares it, so the scan below runs once per dispatch.
 */
export function ontoRailSections(get: DGet, modelId: string, viewpointId?: string | null): { sections: OntoRailSection[]; signature: string } {
    const bindings = memoBindings(get, modelId);
    const records = [OBJECT_RECORD, LINK_RECORD].map(name => bindings.find(b => b.name === name)).filter((b): b is OntoBinding => !!b);
    if (records.length === 0) return { sections: [], signature: '' };
    const view = ontoReadView(get);
    const ids = modelObjectIds(get, modelId);
    const levels = ontoLevelsOf(get, viewpointId);
    const sections = records.map(record => ({
        record,
        options: atLevels(view, record, instantiableClassifiers(view, record, ids), levels)
            .map(id => ({ id, name: String(get(id)?.name ?? id) }))
            .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)),
        disabled: record.name !== OBJECT_RECORD,
    }));
    const signature = sections.map(s => `${JSON.stringify(s.record)}|${s.options.map(o => `${o.id}=${o.name}`).join(',')}`).join(';');
    return { sections, signature };
}

/** The ontological level a viewpoint authors (R-OI-19): the classes, the instances, or both of one model's two (R-OI-1). */
export type OntoLevel = 'class' | 'instance' | 'both';

/** The key of a viewpoint's `_state` that holds its level. */
export const ONTO_LEVEL_KEY = 'ontoLevel';

/**
 * The levels a viewpoint authors (R-OI-29), numbered from the top (R-OI-27): `levels`, and with `from` every level from it
 * down. The stored value stays a string: absent, `both` or unknown is every level; `class` is {0}; `instance` every level
 * below the top; `'n'` and `'n,m'` those levels. On two levels `instance` is {1}, so R-OI-19 and R-OI-20 read the same.
 */
export interface OntoLevelSet {
    levels: readonly number[];
    from?: number;
}

const ALL_LEVELS: OntoLevelSet = { levels: [], from: 0 };

/** The sorted, distinct whole numbers of a stored `'n'` or `'n,m'`; `null` for anything else. */
function levelList(raw: unknown): number[] | null {
    if (typeof raw !== 'string') return null;
    const parts = raw.split(',').map(p => p.trim());
    if (parts.some(p => !/^\d+$/.test(p))) return null;
    return [...new Set(parts.map(Number))].sort((a, b) => a - b);
}

/** The stored level of `viewpointId`, `undefined` with no viewpoint (`undefined` no tab, `null` abstract syntax). */
function storedLevel(get: DGet, viewpointId: string | null | undefined): unknown {
    return isId(viewpointId) ? get(viewpointId)?._state?.[ONTO_LEVEL_KEY] : undefined;
}

/** The levels of the viewpoint `viewpointId` (R-OI-29): every level when the key is absent or unknown, and with no viewpoint. */
export function ontoLevelsOf(get: DGet, viewpointId: string | null | undefined): OntoLevelSet {
    const raw = storedLevel(get, viewpointId);
    if (raw === 'class') return { levels: [0] };
    if (raw === 'instance') return { levels: [], from: 1 };
    const list = levelList(raw);
    return list ? { levels: list } : ALL_LEVELS;
}

/** Whether `level` is one of `set`. */
export function ontoLevelIn(set: OntoLevelSet, level: number): boolean {
    return set.levels.includes(level) || (set.from !== undefined && level >= set.from);
}

/** The stored level in its canonical form, for the select (R-OI-29): an alias, or the sorted integers joined by commas. */
export function ontoLevelKeyOf(get: DGet, viewpointId: string | null | undefined): string {
    const raw = storedLevel(get, viewpointId);
    if (raw === 'class' || raw === 'instance') return raw;
    return levelList(raw)?.join(',') ?? 'both';
}

/**
 * The level of the viewpoint `viewpointId` (R-OI-19): `class` exactly when its levels are {0}, `instance` when they leave
 * out the top, `both` otherwise, so the aliases read as before (R-OI-29). The id comes from the caller, the tab's:
 * `useIRInteractionPlan` follows the root.
 */
export function ontoLevelOf(get: DGet, viewpointId: string | null | undefined): OntoLevel {
    const set = ontoLevelsOf(get, viewpointId);
    if (set.from === undefined && set.levels.length === 1 && set.levels[0] === 0) return 'class';
    return ontoLevelIn(set, 0) ? 'both' : 'instance';
}

/**
 * The classifiers of `ids` whose instances land at one of `set`'s levels, `ontoLevel(c) + 1` (R-OI-29), in their order.
 * From level 0 or 1 down every classifier passes, so no type chain is walked: UML's two levels cost what they did.
 */
function atLevels(view: OntoReadView, binding: OntoBinding, ids: string[], set: OntoLevelSet): string[] {
    if (set.from !== undefined && set.from <= 1) return ids;
    return ids.filter(id => ontoLevelIn(set, ontoLevel(view, binding, id) + 1));
}

/**
 * True when a binding of one of the metamodels `metamodelIds` declares `potency` or `featurePotency` (R-OI-25): the
 * level select then offers «Level 0» to «Level 4» beside the aliases (R-OI-29).
 */
export function bindingsDeclarePotency(get: DGet, metamodelIds: readonly unknown[]): boolean {
    return metamodelIds.some(mm => {
        if (!isId(mm)) return false;
        const decoded = decodeOntoBindings(get(mm)?._state?.[ONTO_BINDINGS_KEY]);
        return decoded.ok && decoded.value.bindings.some(b => b.potency !== undefined || b.featurePotency !== undefined);
    });
}

/** The payload of a rail drag or click: the record by name and the classifier, never the record itself, so a binding
 *  edited between the drag and the drop cannot run a stale record. */
export function ontoDragPayload(record: OntoBinding, classifierId: string): string {
    return JSON.stringify({ record: record.name, classifier: classifierId });
}

/** The instantiation a rail payload asks for, its record re-read from the store by name: `null` when it does not
 *  parse, names no `object` record (no link without its two ends, R-OI-5), or the classifier is no longer offered. */
export function ontoDropRequest(
    get: DGet, modelId: string, payload: string, viewpointId?: string | null,
): { classifierId: string; record: OntoBinding } | null {
    let parsed: { record?: unknown; classifier?: unknown } | null;
    try { parsed = JSON.parse(payload); } catch { return null; }
    const classifierId = parsed?.classifier;
    if (parsed?.record !== OBJECT_RECORD || !isId(classifierId)) return null;
    const record = objectRecord(get, modelId);
    // The level read at the drop (R-OI-20, R-OI-29): a payload dragged from a viewpoint of another level writes nothing.
    if (!record || !creationOptions(get, record, modelId, viewpointId).some(o => o.id === classifierId)) return null;
    return { classifierId, record };
}

/**
 * What the rail and the pane menu offer at the `class` level (R-OI-21), from the `object` record; `null` without one. The
 * signature changes with any group or item: the rail's selector compares it.
 */
export function classRail(lookup: Record<string, any>, modelId: string): { groups: ClassRailGroup[]; signature: string } | null {
    const get: DGet = id => lookup[id];
    const bindings = memoBindings(get, modelId);
    const record = bindings.find(b => b.name === OBJECT_RECORD);
    const metamodel = get(modelId)?.instanceof;
    if (!record || !isId(metamodel)) return null;
    const link = bindings.find(b => b.name === LINK_RECORD) ?? null;
    const groups = classRailGroups(sketchOfMetamodel(lookup, metamodel), record, link);
    return { groups, signature: groups.map(g => `${g.kind}:${g.items.map(i => `${i.metaclass}=${i.name}`).join(',')}`).join(';') };
}

/**
 * The «Attributes» group of the rail below the top (R-OI-29): `classRail`'s `property` group when the viewpoint authors a
 * level ≥ 1 and the record's instance metaclass, the owner of `typeReference`, conforms to the owner of
 * `featureContainer`, so an instance is a classifier too (a clabject); `null` otherwise, and on UML, whose
 * `InstanceSpecification` is no `Class`.
 */
export function clabjectPropertyGroup(lookup: Record<string, any>, modelId: string, viewpointId: string | null | undefined): ClassRailGroup | null {
    const get: DGet = id => lookup[id];
    const set = ontoLevelsOf(get, viewpointId);
    if (set.from === undefined && !set.levels.some(l => l >= 1)) return null;
    const record = memoBindings(get, modelId).find(b => b.name === OBJECT_RECORD);
    if (!record || !isId(record.featureContainer)) return null;
    const view = ontoReadView(get);
    const instanceMeta = view.ownerOf(record.typeReference);
    const classifierMeta = view.ownerOf(record.featureContainer);
    if (instanceMeta === undefined || classifierMeta === undefined || !view.conformsTo(instanceMeta, classifierMeta)) return null;
    return classRail(lookup, modelId)?.groups.find(g => g.kind === 'property') ?? null;
}

/** The payload of a class-level drag or click, under `ONTO_DRAG_MIME`: the metaclass by id, read again at the drop. */
export function classDragPayload(metaclassId: string): string {
    return JSON.stringify({ classElement: metaclassId });
}

/** The metaclass a class-level payload asks for: `null` when it does not parse or is no longer a classifier of the rail. */
export function classDropRequest(lookup: Record<string, any>, modelId: string, payload: string): string | null {
    let parsed: { classElement?: unknown } | null;
    try { parsed = JSON.parse(payload); } catch { return null; }
    const metaclass = parsed?.classElement;
    if (!isId(metaclass)) return null;
    const classifiers = classRail(lookup, modelId)?.groups.find(g => g.kind === 'classifier')?.items ?? [];
    return classifiers.some(i => i.metaclass === metaclass) ? metaclass : null;
}

/** True when `selectedId` is an object of the model that can hold a property: it conforms to the owner of `featureContainer`. */
export function selectionTakesProperty(lookup: Record<string, any>, modelId: string, selectedId: string | null | undefined): boolean {
    if (!isId(selectedId)) return false;
    const get: DGet = id => lookup[id];
    const container = memoBindings(get, modelId).find(b => b.name === OBJECT_RECORD)?.featureContainer;
    if (!isId(container) || get(selectedId)?.className !== 'DObject' || modelOf(get, selectedId) !== modelId) return false;
    const view = ontoReadView(get);
    const metaclass = view.metaclassOf(selectedId);
    const owner = view.ownerOf(container);
    return metaclass !== undefined && owner !== undefined && view.conformsTo(metaclass, owner);
}

/** One element `createClassElement` makes. */
export interface ClassElementPlan {
    modelId: string;
    /** The metaclass by name, as `createInstance` takes it. */
    metaclass: string;
    ownerId: string | null;
    childKey: string | null;
    seed: Record<string, string>;
}

/** The metaclass name, its capital kept, then the first integer from 1 no object of the model has. */
function classifierName(get: DGet, modelId: string, metaclassName: string): string {
    const taken = new Set(modelObjectIds(get, modelId).map(id => get(id)?.name));
    let n = 1;
    while (taken.has(`${metaclassName}${n}`)) n++;
    return `${metaclassName}${n}`;
}

/** A classifier of the rail, in the container of `containerFor` (R-OI-22), or why it cannot be made. Pure. */
export function classElementPlan(lookup: Record<string, any>, modelId: string, metaclassId: string): ClassElementPlan | { error: string } {
    const get: DGet = id => lookup[id];
    const metamodel = get(modelId)?.instanceof;
    const metaclass = get(metaclassId)?.name;
    if (!isId(metamodel) || !isId(metaclass)) return { error: 'the metaclass does not resolve' };
    const objects = modelObjectIds(get, modelId).flatMap(id => {
        const m = get(id)?.instanceof;
        return isId(m) ? [{ id, metaclass: m }] : [];
    });
    const slot = containerFor(sketchOfMetamodel(lookup, metamodel), metaclassId, objects);
    const seed: Record<string, string> = hasFeatureNamed(get, metaclassId, 'name') ? { name: classifierName(get, modelId, metaclass) } : {};
    return { modelId, metaclass, ownerId: slot?.owner ?? null, childKey: slot?.reference.name ?? null, seed };
}

/** A property's plan: a class element whose seed also holds the numbers of its multiplicity. */
export type PropertyPlan = Omit<ClassElementPlan, 'seed'> & { seed: Record<string, string | number> };

/** A property of the selected class, in the record's `featureContainer`, or why it cannot be made. Pure. */
export function propertyPlan(lookup: Record<string, any>, modelId: string, metaclassId: string, ownerId: string | null | undefined): PropertyPlan | { error: string } {
    if (!selectionTakesProperty(lookup, modelId, ownerId)) return { error: 'the selection takes no attribute' };
    const get: DGet = id => lookup[id];
    const record = memoBindings(get, modelId).find(b => b.name === OBJECT_RECORD);
    const container = record?.featureContainer;
    const childKey = isId(container) ? get(container)?.name : undefined;
    const metaclass = get(metaclassId)?.name;
    if (!isId(childKey) || !isId(metaclass)) return { error: 'the feature container does not resolve' };
    const seed: Record<string, string> = hasFeatureNamed(get, metaclassId, 'name') ? { name: instanceName(get, modelId, metaclass) } : {};
    return { modelId, metaclass, ownerId: ownerId!, childKey, seed: { ...seed, ...propertyDefaults(get, modelId, metaclassId, record) } };
}

/**
 * The defaults of a new attribute (decision 5): through the record's `lower`, `upper`, `visibility` and `featureType`,
 * each only where the metaclass is a kind of the role's owner, the values of the service parameters: the two bounds, the
 * visibility literal of that name, and the M1 object of the default feature type. A role unbound, or a parameter
 * absent, sets nothing. A metamodel with no parameters gets the UML defaults found by name, as before them. Pure.
 */
function propertyDefaults(get: DGet, modelId: string, metaclassId: string, record: OntoBinding | undefined): Record<string, string | number> {
    const params = readOntoParameters(get, modelId);
    if (params === null) return namedPropertyDefaults(get, modelId, metaclassId, record?.featureType);
    const view = ontoReadView(get);
    const keyOf = (role: unknown): string | undefined => {
        if (!isId(role)) return undefined;
        const owner = view.ownerOf(role);
        const key = owner !== undefined && view.conformsTo(metaclassId, owner) ? get(role)?.name : undefined;
        return isId(key) ? key : undefined;
    };
    const seed: Record<string, string | number> = {};
    const d = params.featureDefaults ?? {};
    const lower = keyOf(record?.lower);
    if (lower !== undefined && typeof d.lower === 'number') seed[lower] = d.lower;
    const upper = keyOf(record?.upper);
    if (upper !== undefined && typeof d.upper === 'number') seed[upper] = d.upper;
    const visibility = keyOf(record?.visibility);
    if (visibility !== undefined && isId(d.visibility)) {
        const literals: unknown[] = get(get(record!.visibility!)?.type)?.literals ?? [];
        const literal = literals.find(l => isId(l) && get(l)?.name === d.visibility);
        if (isId(literal)) seed[visibility] = literal;
    }
    const typeKey = keyOf(record?.featureType);
    const t = params.defaultFeatureType;
    if (typeKey !== undefined && t) {
        const type = modelObjectIds(get, modelId).find(id => get(id)?.name === t.name && get(id)?.instanceof === t.metaclass);
        if (type !== undefined) seed[typeKey] = type;
    }
    return seed;
}

/**
 * The UML defaults of a new attribute, each only where the metaclass has the feature: multiplicity 1..1, visibility
 * `public`, and for the binding's `featureType` the model's `String` PrimitiveType, untyped when it has none: the
 * defaults of a metamodel with no service parameters. Pure.
 */
function namedPropertyDefaults(get: DGet, modelId: string, metaclassId: string, featureType: unknown): Record<string, string | number> {
    const seed: Record<string, string | number> = {};
    for (const bound of ['lower', 'upper']) if (hasFeatureNamed(get, metaclassId, bound)) seed[bound] = 1;
    const visibility = featureNamed(get, metaclassId, 'visibility');
    const literals: unknown[] = (visibility !== undefined ? get(get(visibility)?.type)?.literals : undefined) ?? [];
    const open = literals.find(l => isId(l) && get(l)?.name === 'public');
    if (isId(open)) seed.visibility = open;
    const typeKey = isId(featureType) ? get(featureType)?.name : undefined;
    if (isId(typeKey) && hasFeatureNamed(get, metaclassId, typeKey)) {
        const primitive = modelObjectIds(get, modelId).find(id => get(id)?.name === 'String' && get(get(id)?.instanceof)?.name === 'PrimitiveType');
        if (primitive !== undefined) seed[typeKey] = primitive;
    }
    return seed;
}

/**
 * The slot a new generalization goes in when the class view's edge drag draws it, at a tab at `class` with a declared
 * binding: `generalization.via` of its source, the specific classifier (R-OI-22). `null` anywhere else, and the edge
 * path shared by every notation decides. Pure.
 */
export function generalizationSlot(
    lookup: Record<string, any>, viewpointId: string | null | undefined, edgeClassId: string, sourceId: string,
): { ownerId: string; feature: string } | null {
    const get: DGet = id => lookup[id];
    if (ontoLevelOf(get, viewpointId) !== 'class') return null;
    const modelId = modelOf(get, sourceId);
    const generalization = modelId !== undefined ? objectRecord(get, modelId)?.generalization as { via?: string } | undefined : undefined;
    const via = generalization?.via;
    const feature = isId(via) ? get(via)?.name : undefined;
    if (!isId(via) || !isId(feature)) return null;
    const view = ontoReadView(get);
    const source = view.metaclassOf(sourceId);
    const owner = view.ownerOf(via);
    const accepted = get(via)?.type;
    return source !== undefined && owner !== undefined && isId(accepted) && view.conformsTo(source, owner) && view.conformsTo(edgeClassId, accepted)
        ? { ownerId: sourceId, feature }
        : null;
}

/** True when the M2 class `classId`, or one of its ancestors, has a feature named `name`. */
function hasFeatureNamed(get: DGet, classId: string, name: string): boolean {
    return featureNamed(get, classId, name) !== undefined;
}

/** The feature named `name` of the M2 class `classId` or of one of its ancestors. */
function featureNamed(get: DGet, classId: string, name: string): string | undefined {
    const seen = new Set<string>();
    const stack = [classId];
    while (stack.length > 0) {
        const c = stack.pop()!;
        if (seen.has(c)) continue;
        seen.add(c);
        const cls = get(c);
        for (const f of [...(cls?.attributes ?? []), ...(cls?.references ?? [])]) if (get(f)?.name === name) return f;
        for (const s of cls?.extends ?? []) if (isId(s)) stack.push(s);
    }
    return undefined;
}

/** The classifier name with its first letter lowered, then the first integer from 1 no object of the model has. */
export function instanceName(get: DGet, modelId: string, classifierName: string): string {
    const base = (classifierName.charAt(0).toLowerCase() + classifierName.slice(1)) || 'instance';
    const taken = new Set(modelObjectIds(get, modelId).map(id => get(id)?.name));
    let n = 1;
    while (taken.has(`${base}${n}`)) n++;
    return `${base}${n}`;
}

/** A default value typed by the M2 attribute that will hold it; `undefined` when it does not parse. */
function typedDefault(get: DGet, fieldId: string, raw: string): string | number | boolean | undefined {
    const typeName = String(get(get(fieldId)?.type)?.name ?? '');
    if (typeName === 'EBoolean') return raw.trim().toLowerCase() === 'true';
    if (/^E(Int|Short|Long|Byte|BigInteger)$/.test(typeName)) {
        const n = Number.parseInt(raw, 10);
        return Number.isNaN(n) ? undefined : n;
    }
    if (/^E(Float|Double|BigDecimal)$/.test(typeName)) {
        const n = Number.parseFloat(raw);
        return Number.isNaN(n) ? undefined : n;
    }
    return raw;
}

export interface PlannedValue {
    /** M2 class name of the value object. */
    metaclass: string;
    /** Its seed: the value-kind field, by name. */
    seed: Record<string, string | number | boolean>;
}

export interface PlannedSlot {
    /** The defining feature (M1 id). */
    feature: string;
    /** Its seed: the defining-feature reference, by name. */
    seed: Record<string, string>;
    value: PlannedValue | null;
}

export interface SynthesisPlan {
    modelId: string;
    classifier: string;
    /** M2 class name of the instance. */
    instanceMetaclass: string;
    instanceSeed: Record<string, string>;
    /** Name of the slot container on the instance, `null` when the record has no slot roles. */
    slotKey: string | null;
    slotMetaclass: string | null;
    /** Name of the value holder on the slot. */
    valueKey: string | null;
    slots: PlannedSlot[];
    cycles: string[][];
}

/** The M1 model that owns `objectId`, walking `father`. */
export function modelOf(get: DGet, objectId: string): string | undefined {
    let id: unknown = objectId;
    for (let i = 0; i < 64 && isId(id); i++) {
        const r = get(id);
        if (r?.className === 'DModel') return id;
        id = r?.father;
    }
    return undefined;
}

/** The value kind of the record for a feature typed by `typeId`; `null` when the record has none. */
function valueKindFor(get: DGet, view: OntoReadView, binding: OntoBinding, kinds: readonly OntoValueKind[], typeId: string): OntoValueKind | null {
    const typeName = String(get(typeId)?.name ?? '');
    const primitive = kinds.find(k => k.when === `primitive:${typeName}`);
    if (primitive) return primitive;
    // An instance value names an object classified by the type (an enumeration literal): a type the record itself
    // instantiates (a Class) gives no default (discovery §3.3).
    const owner = binding.featureContainer !== undefined ? view.ownerOf(binding.featureContainer) : undefined;
    const meta = view.metaclassOf(typeId);
    if (owner !== undefined && meta !== undefined && view.conformsTo(meta, owner)) return null;
    return kinds.find(k => k.when === 'instance') ?? null;
}

/** The value object a feature's default asks for, or `null`. */
function plannedValue(get: DGet, view: OntoReadView, binding: OntoBinding, modelId: string, feature: string): PlannedValue | null {
    if (binding.defaultValue === undefined || binding.featureType === undefined) return null;
    const raw = view.attributeValue(feature, binding.defaultValue);
    if (raw === undefined || raw === null || String(raw) === '') return null;
    return valueOfText(get, view, binding, modelId, feature, String(raw));
}

/** The value object that holds the text `raw` for `feature`, typed by the feature's type: its default, or the text a
 *  ghost row is given (S3b). `null` when the type gives no value kind or the text does not parse for it. */
function valueOfText(get: DGet, view: OntoReadView, binding: OntoBinding, modelId: string, feature: string, raw: string): PlannedValue | null {
    if (binding.featureType === undefined) return null;
    const type = view.referenceTargets(feature, binding.featureType)[0];
    if (type === undefined) return null;
    const kind = valueKindFor(get, view, binding, valueKindsOf(readOntoParameters(get, modelId), binding), type);
    if (!kind) return null;
    const metaclass = get(kind.create)?.name;
    const field = get(kind.field)?.name;
    if (!isId(metaclass) || !isId(field)) return null;
    if (kind.when === 'instance') {
        const target = modelObjectIds(get, modelId).find(id =>
            view.referenceTargets(id, binding.typeReference)[0] === type && get(id)?.name === raw);
        return target !== undefined ? { metaclass, seed: { [field]: target } } : null;
    }
    const value = typedDefault(get, kind.field, raw);
    return value !== undefined ? { metaclass, seed: { [field]: value } } : null;
}

/** What `instantiate` will create for `classifierId`, or why it cannot. Pure. */
export function synthesisPlan(get: DGet, binding: OntoBinding, classifierId: string): SynthesisPlan | { error: string } {
    const view = ontoReadView(get);
    const modelId = modelOf(get, classifierId);
    if (modelId === undefined) return { error: 'the classifier is in no model' };
    const instanceClass = view.ownerOf(binding.typeReference);
    const instanceMetaclass = instanceClass !== undefined ? get(instanceClass)?.name : undefined;
    const typeKey = get(binding.typeReference)?.name;
    if (!isId(instanceMetaclass) || !isId(typeKey)) return { error: 'the type reference does not resolve' };
    if (get(instanceClass!)?.abstract === true) return { error: `${instanceMetaclass} is abstract` };

    const instanceSeed: Record<string, string> = { [typeKey]: classifierId };
    if (hasFeatureNamed(get, instanceClass!, 'name')) instanceSeed.name = instanceName(get, modelId, String(get(classifierId)?.name ?? ''));

    const plan: SynthesisPlan = {
        modelId, classifier: classifierId, instanceMetaclass, instanceSeed,
        slotKey: null, slotMetaclass: null, valueKey: null, slots: [], cycles: [],
    };
    if (binding.slotContainer === undefined || binding.definingFeature === undefined) return plan;
    const roles = slotRoles(get, binding);
    if (!roles) return { error: 'the slot roles do not resolve' };

    const { features, cycles } = dueFeatures(view, binding, classifierId);
    plan.slotKey = roles.slotKey;
    plan.slotMetaclass = roles.slotMetaclass;
    plan.valueKey = roles.valueKey;
    plan.cycles = cycles;
    plan.slots = features.map(feature => plannedSlot(get, view, binding, modelId, roles, feature));
    return plan;
}

/** An association a link can be made of between two instances: `ends` are the two instances, in `memberEnds` order. */
export interface LinkOption extends CreationOption {
    ends: [string, string];
}

/** The `link` record of the model's metamodel, `null` without one. */
export function linkRecord(get: DGet, modelId: string): OntoBinding | null {
    return readOntoBindings(get, modelId).find(b => b.name === LINK_RECORD) ?? null;
}

/** The associations whose two ends accept the classifiers of the two instances, generalizations included (R-OI-5), sorted
 *  by name. Empty unless both are instances under the `object` record of one model, at one ontological level (R-OI-30). */
export function linkOptions(get: DGet, sourceId: unknown, targetId: unknown): LinkOption[] {
    if (!isId(sourceId) || !isId(targetId)) return [];
    const modelId = modelOf(get, sourceId);
    if (modelId === undefined || modelOf(get, targetId) !== modelId) return [];
    const link = linkRecord(get, modelId);
    const object = objectRecord(get, modelId);
    if (!link || !object || !instanceObjectRecord(get, modelId, sourceId) || !instanceObjectRecord(get, modelId, targetId)) return [];
    const view = ontoReadView(get);
    if (ontoLevel(view, object, sourceId) !== ontoLevel(view, object, targetId)) return [];
    return creationOptions(get, link, modelId).flatMap(({ id, name }) => {
        const ends = linkEnds(view, link, object, id, sourceId, targetId);
        return ends ? [{ id, name, ends }] : [];
    });
}

/** What `instantiateLink` will create: `synthesisPlan` for the association, each end's slot holding one instance value
 *  that names its instance, the slots in `memberEnds` order. Pure. */
export function linkPlan(get: DGet, link: OntoBinding, associationId: string, ends: readonly [string, string]): SynthesisPlan | { error: string } {
    const plan = synthesisPlan(get, link, associationId);
    if ('error' in plan) return plan;
    if (plan.slots.length !== 2 || plan.valueKey === null) return { error: 'a link needs two ends and a value holder' };
    // The parameters' value kinds; a record without them reads those of `object` (R-OI-8: the same relation).
    const kind = valueKindsOf(readOntoParameters(get, plan.modelId), link, objectRecord(get, plan.modelId)).find(k => k.when === 'instance');
    const metaclass = kind ? get(kind.create)?.name : undefined;
    const field = kind ? get(kind.field)?.name : undefined;
    if (!isId(metaclass) || !isId(field)) return { error: 'the record has no instance value kind' };
    return { ...plan, slots: plan.slots.map((slot, i) => ({ ...slot, value: { metaclass, seed: { [field]: ends[i] } } })) };
}

/** The names the slot roles of `binding` resolve to: the container on the instance, its type, the defining feature and
 *  the value holder on the slot. `null` when one of the first three does not resolve. */
interface SlotRoles {
    slotKey: string;
    slotMetaclass: string;
    definingKey: string;
    valueKey: string | null;
}

function slotRoles(get: DGet, binding: OntoBinding): SlotRoles | null {
    if (binding.slotContainer === undefined || binding.definingFeature === undefined) return null;
    const slotKey = get(binding.slotContainer)?.name;
    const slotMetaclass = get(get(binding.slotContainer)?.type)?.name;
    const definingKey = get(binding.definingFeature)?.name;
    if (!isId(slotKey) || !isId(slotMetaclass) || !isId(definingKey)) return null;
    const valueKey = binding.valueHolder !== undefined ? get(binding.valueHolder)?.name : undefined;
    return { slotKey, slotMetaclass, definingKey, valueKey: isId(valueKey) ? valueKey : null };
}

/** The slot of `feature`: its seed and the value its default asks for. */
function plannedSlot(get: DGet, view: OntoReadView, binding: OntoBinding, modelId: string, roles: SlotRoles, feature: string): PlannedSlot {
    return {
        feature,
        seed: { [roles.definingKey]: feature },
        value: roles.valueKey !== null ? plannedValue(get, view, binding, modelId, feature) : null,
    };
}

/** What «Sync slots» will create on an existing instance: only the missing slots (R-OI-9). */
export interface SlotSyncPlan {
    modelId: string;
    instance: string;
    slotKey: string;
    slotMetaclass: string;
    valueKey: string | null;
    /** One per feature of the closure with no slot (`slotDiff`), in closure order; orphans and duplicates left alone. */
    slots: PlannedSlot[];
}

/** What `syncSlots` will create on `instanceId`, or why it cannot. Pure. */
export function syncSlotsPlan(get: DGet, binding: OntoBinding, instanceId: string): SlotSyncPlan | { error: string } {
    const view = ontoReadView(get);
    const modelId = modelOf(get, instanceId);
    if (modelId === undefined) return { error: 'the instance is in no model' };
    const roles = slotRoles(get, binding);
    if (!roles) return { error: 'the slot roles do not resolve' };
    const { missing } = slotDiff(view, binding, instanceId);
    return {
        modelId, instance: instanceId, slotKey: roles.slotKey, slotMetaclass: roles.slotMetaclass, valueKey: roles.valueKey,
        slots: missing.map(feature => plannedSlot(get, view, binding, modelId, roles, feature)),
    };
}

// ── Ghost rows and orphan rows (S3b, R-OI-3) ────────────────────────────────────────────────────────────────────────

/** A ghost row: a feature of the closure with no slot, drawn by name; no store object stands behind it. */
export interface GhostRow {
    feature: string;
    name: string;
    /** The text a materialization in flight is writing into it, `null` otherwise. */
    text: string | null;
}

/** What the binding adds to, and marks on, the rows of an instance's node. */
export interface InstanceRows {
    /** The missing features, in closure order. */
    ghosts: GhostRow[];
    /** Every orphan slot by id, with why it is one: the S3a problem's own description. */
    orphans: Record<string, string>;
    /** The slots of a run in flight not to draw yet (see `InstanceFlight`). */
    hidden: string[];
}

/** A single-entry memo of the last bag decoded: the read runs on every node at every dispatch (S3b report, Q2 «Cost»). */
let bindingsMemo: { bag: unknown; bindings: OntoBinding[] } | null = null;

function memoBindings(get: DGet, modelId: string): OntoBinding[] {
    const metamodel = get(modelId)?.instanceof;
    const bag = isId(metamodel) ? get(metamodel)?._state?.[ONTO_BINDINGS_KEY] : undefined;
    if (bag === undefined || bag === null) return [];
    if (bindingsMemo !== null && bindingsMemo.bag === bag) return bindingsMemo.bindings;
    const decoded = decodeOntoBindings(bag);
    bindingsMemo = { bag, bindings: decoded.ok ? decoded.value.bindings : [] };
    return bindingsMemo.bindings;
}

/** How many levels below `instanceId` (above, when negative) `feature` is due, met on the instance's type chain at the
 *  nearest type whose closure holds it (R-OI-26); 0 when no type holds it, or it is due there or never. */
function levelsOff(view: OntoReadView, binding: OntoBinding, instanceId: string, feature: string): number {
    const { chain } = typeChain(view, binding, instanceId);
    for (let k = 1; k <= chain.length; k++) {
        if (!featureClosure(view, binding, chain[k - 1]).features.includes(feature)) continue;
        const p = featurePotencyOf(view, binding, feature);
        return p < 1 || p > clabjectPotency(view, binding, chain[k - 1]) ? 0 : p - k;
    }
    return 0;
}

/**
 * Why the slot of `instanceId` that `feature` defines is an orphan (S3a): the feature is gone; with a feature potency it
 * is due at another level of the type chain, «due N levels below» or «above» the instance (R-OI-26); else it is not a
 * feature of `classifier`. The text of the S3a problem and of the node's orphan mark alike. Pure.
 */
export function orphanReason(
    get: DGet, view: OntoReadView, binding: OntoBinding, instanceId: string, classifier: string, feature: string | null,
): string {
    const name = (id: string) => String(get(id)?.name ?? id);
    if (feature === null) return 'Its feature is gone';
    const off = binding.featurePotency !== undefined ? levelsOff(view, binding, instanceId, feature) : 0;
    if (off === 0) return `${name(feature)} is not a feature of ${name(classifier)}`;
    const n = Math.abs(off);
    return `${name(feature)} is due ${n} level${n === 1 ? '' : 's'} ${off > 0 ? 'below' : 'above'} ${name(instanceId)}`;
}

/**
 * The ghost rows and the orphan marks of `instanceId` under its `object` record (S3a D4), `null` when the model has no
 * bindings or the instance is not under that record (a link, S4). While a run is in flight on the instance (`flight`),
 * the features it makes are no ghosts, its slots are no orphans and stay hidden until their defining feature has landed,
 * and the ghost a materialization writes keeps the typed text until the run ends. Pure over `get` and `flight`.
 */
export function instanceRows(get: DGet, instanceId: string, flight: InstanceFlight | null = instanceFlight(instanceId)): InstanceRows | null {
    const modelId = modelOf(get, instanceId);
    if (modelId === undefined) return null;
    const bindings = memoBindings(get, modelId);
    if (bindings.length === 0) return null;
    const view = ontoReadView(get);
    const record = recordFor(view, bindings, instanceId);
    if (record?.name !== OBJECT_RECORD || record.slotContainer === undefined || record.definingFeature === undefined) return null;
    const classifier = view.referenceTargets(instanceId, record.typeReference)[0];
    if (classifier === undefined) return null;
    const diff = slotDiff(view, record, instanceId);
    const name = (id: string) => String(get(id)?.name ?? id);
    const running = flight?.features ?? [];
    const runSlots = flight?.slots ?? {};
    const writing = flight?.materializing ?? null;

    // The ghost being written stays where it was once its slot has landed: the due features give its place.
    const missing = writing && !diff.missing.includes(writing.feature)
        ? dueFeatures(view, record, classifier).features.filter(f => f === writing.feature || diff.missing.includes(f))
        : diff.missing;
    const ghosts = missing
        .filter(f => f === writing?.feature || !running.includes(f))
        .map(f => ({ feature: f, name: name(f), text: f === writing?.feature ? writing.text : null }));
    const orphans: Record<string, string> = {};
    for (const { slot, feature } of diff.orphans) {
        if (slot in runSlots) continue;
        orphans[slot] = orphanReason(get, view, record, instanceId, classifier, feature);
    }
    const hidden = Object.keys(runSlots).filter(slot => runSlots[slot] === writing?.feature
        || view.referenceTargets(slot, record.definingFeature!)[0] !== runSlots[slot]);
    return { ghosts, orphans, hidden };
}

/**
 * The value object for the text typed into a ghost row: typed by the feature's type, else a String value (S3b, decision
 * 3), so the write is not refused (R-VAL-4) and S3a's value-type problem reports it. `null` when the record has no
 * String kind either.
 */
function valueOfTypedText(get: DGet, view: OntoReadView, binding: OntoBinding, modelId: string, feature: string, text: string): PlannedValue | null {
    const typed = valueOfText(get, view, binding, modelId, feature, text);
    // `typedDefault` reads any text as a Boolean: a typed text is one only when it says true or false.
    const parses = typed !== null
        && Object.values(typed.seed).every(v => typeof v !== 'boolean' || /^(true|false)$/i.test(text));
    if (parses) return typed;
    const kind = valueKindsOf(readOntoParameters(get, modelId), binding).find(k => k.when === 'primitive:String');
    const metaclass = kind ? get(kind.create)?.name : undefined;
    const field = kind ? get(kind.field)?.name : undefined;
    return isId(metaclass) && isId(field) ? { metaclass, seed: { [field]: text } } : null;
}

/**
 * What `materializeSlot` will create: one slot of `featureId` on `instanceId`, holding the value `text` asks for. `null`
 * when the text is empty: nothing to write, as an edit that changed nothing. An error when the feature is no longer
 * missing (someone made its slot meanwhile: the row redraws real) or no value kind holds the text. Pure.
 */
export function materializePlan(
    get: DGet, binding: OntoBinding, instanceId: string, featureId: string, text: string,
): SlotSyncPlan | { error: string } | null {
    const raw = text.trim();
    if (raw === '') return null;
    const view = ontoReadView(get);
    const modelId = modelOf(get, instanceId);
    if (modelId === undefined) return { error: 'the instance is in no model' };
    const roles = slotRoles(get, binding);
    if (!roles) return { error: 'the slot roles do not resolve' };
    const featureName = String(get(featureId)?.name ?? featureId);
    if (!slotDiff(view, binding, instanceId).missing.includes(featureId)) return { error: `${featureName} has a slot already` };
    const value = roles.valueKey !== null ? valueOfTypedText(get, view, binding, modelId, featureId, raw) : null;
    if (!value) return { error: `no value of ${featureName} holds «${raw}»` };
    return {
        modelId, instance: instanceId, slotKey: roles.slotKey, slotMetaclass: roles.slotMetaclass, valueKey: roles.valueKey,
        slots: [{ feature: featureId, seed: { [roles.definingKey]: featureId }, value }],
    };
}

/** Box metrics of the UML fixture (`box`, `scripts/probe/uml-class-object-fixture.ts:222`): chrome, one top label, one row. */
export const BOX_METRICS = { chrome: 26, label: 20, row: 18 } as const;

/** Width when the view authors a height only: the seed width Step 2bis gives a new root. */
const SEED_WIDTH = 200;

/** The parts of a vertex view `instanceBoxSize` reads. */
export interface SizedViewIR {
    defaultSize?: unknown;
    visible?: unknown;
    shape?: { labels?: Array<{ position?: string }> };
    fieldCompartments?: unknown[];
}

/**
 * The box of a new instance's node under `view`: the view's width, and a height that holds the top labels and one row
 * per slot (no rows when the view has no field compartment), never below the authored height. `null` when the view
 * authors no `defaultSize` (its box hugs the content already) or is not drawn. Pure.
 */
export function instanceBoxSize(view: SizedViewIR | null | undefined, slots: number): { w: number; h: number } | null {
    if (!view || view.visible === false) return null;
    const defaults = authoredDefaultSize(view.defaultSize);
    if (!defaults) return null;
    const labels = (view.shape?.labels ?? []).filter(l => l?.position === 'top').length;
    const rows = (view.fieldCompartments?.length ?? 0) > 0 ? Math.max(0, slots) : 0;
    const h = BOX_METRICS.chrome + BOX_METRICS.label * labels + BOX_METRICS.row * rows;
    return { w: defaults.width ?? SEED_WIDTH, h: Math.max(defaults.height ?? 0, h) };
}

/** A point in flow coordinates. */
export interface FlowPoint {
    x: number;
    y: number;
}

/**
 * Where the new instance's node goes under a layout key, `null` to keep the position Step 2bis gives it. The caller
 * knows the click and the viewports; `instantiate` knows which layouts draw the instance.
 */
export type InstancePlacement = (layoutKey: string) => FlowPoint | null;

/** The flow point at the centre of a pane `pane` big under the viewport `vp` (screen = flow * zoom + offset). Pure. */
export function viewCentre(vp: { x: number; y: number; zoom: number }, pane: { width: number; height: number }): FlowPoint {
    return { x: (pane.width / 2 - vp.x) / vp.zoom, y: (pane.height / 2 - vp.y) / vp.zoom };
}

/** A layout a new node is laid out in. */
export interface LayoutTarget {
    /** The viewpoint whose views draw the node under that layout; `undefined` when none is active. */
    vp: string | undefined;
    layoutKey: string;
    active: boolean;
}

/**
 * The layouts a new node is laid out in: the one in force (`activeLayoutKey`, under the active viewpoint), then every
 * other exclusive viewpoint under its own key (an instance made from the class diagram is drawn by the object diagram
 * too). A decorative viewpoint that is not active is left out: it shares the abstract-syntax layout. Pure.
 */
export function layoutTargets(lookup: Record<string, any>, activeVp: unknown, activeLayoutKey: string): LayoutTarget[] {
    const active = isId(activeVp) ? activeVp : undefined;
    const out: LayoutTarget[] = [{ vp: active, layoutKey: activeLayoutKey, active: true }];
    for (const id of Object.keys(lookup ?? {})) {
        const d = lookup[id];
        if (id === active || d?.className !== 'DViewPoint' || !d.isExclusiveView) continue;
        if (!out.some(t => t.layoutKey === id)) out.push({ vp: id, layoutKey: id, active: false });
    }
    return out;
}

/**
 * Whether the deferred seeding of `objectId` has landed: every key of `seed` names a slot of the object (by its
 * feature's name) whose first value reads as the seed's. `addObject` writes the seed 600 ms after the create
 * (`createAdapter.ts` header), so the undo group waits for it instead of closing before it. Pure.
 */
export function seedLanded(get: DGet, objectId: string, seed: Readonly<Record<string, string | number | boolean>>): boolean {
    const slots: any[] = ((get(objectId)?.features ?? []) as unknown[]).map(id => (isId(id) ? get(id) : undefined));
    return Object.entries(seed).every(([key, value]) => {
        const slot = slots.find(v => isId(v?.instanceof) && get(v.instanceof)?.name === key);
        const first = slot?.values?.[0];
        return first !== undefined && first !== null && String(first) === String(value);
    });
}

/** One node layout write of `layoutInstanceNode`: the vertex, and the write `resolveVertexLayoutWrite` gave for it. */
export interface NodeLayoutWrite {
    vertex: string;
    write: VertexLayoutWrite;
}

/**
 * Whether every write of `writes` is in the store, by value: the record of the layout (`layoutByViewpoint[vpId]`) or
 * the vertex itself holds each key written. The store sends its actions on its update timer (`COMMIT` every
 * `U.UpdatingTimer` ms, `reducer.ts`), up to 300 ms after the TRANSACTION returns, so the undo group waits for this
 * instead of closing before the write and letting it push an entry of its own (S2-4u, P-2026-10-21-1121). Pure.
 */
export function layoutLanded(get: DGet, writes: readonly NodeLayoutWrite[]): boolean {
    return writes.every(({ vertex, write }) => {
        const held = write.target === 'dictionary' ? get(vertex)?.layoutByViewpoint?.[write.vpId] : get(vertex);
        const wanted: Record<string, unknown> = write.target === 'dictionary' ? write.record : write.patch;
        return !!held && Object.entries(wanted).every(([key, value]) => value === undefined || held[key] === value);
    });
}

// ── The write half ──────────────────────────────────────────────────────────────────────────────────────────────

export interface InstantiateResult {
    ok: boolean;
    instance: string | null;
    slots: string[];
    values: string[];
    /** Every step that did not happen, in order; an instance with problems is kept (R-OI-3: never destructive). */
    problems: string[];
}

const WAIT_STEP_MS = 50;
/**
 * The time every wait of one instantiation shares, from the moment its undo group opens (P-2026-11-06-2225): a fresh
 * limit per wait kept the group open for N times the limit when a write never landed, and every instantiation queued
 * behind it waited as long. 8 s is the single 6 s ceiling of before plus 2 s for the waits that come after it in a
 * healthy run (the seed lands 600 ms after the create, each slot one store COMMIT of up to 300 ms).
 */
const INSTANTIATE_DEADLINE_MS = 8000;

/** Polls `test` until it gives a value or the time `until` (`Date.now()`) passes; past it, one test and no wait. */
async function waitFor<T>(test: () => T | undefined | null | false, until: number): Promise<T | null> {
    for (;;) {
        const r = test();
        if (r) return r;
        if (Date.now() > until) return null;
        await new Promise(resolve => setTimeout(resolve, WAIT_STEP_MS));
    }
}

/** The modules the write half reaches, loaded once before the first create. */
interface WriteModules {
    joiner: typeof import('../../../joiner');
    ir: typeof import('../viewpoint/ir/irResolveCore');
    readCtx: typeof import('../viewpoint/ir/irReadCtxLproxy');
    containment: typeof import('../viewpoint/ir/irContainment');
    layoutKey: typeof import('../viewpoint/layout/vertexLayoutAdapter');
    layout: typeof import('../viewpoint/layout/vertexLayout');
}

/** The vertices that draw `objectId`. */
function verticesOf(lookup: Record<string, any>, objectId: string): string[] {
    const out: string[] = [];
    for (const id of Object.keys(lookup ?? {})) {
        const r = lookup[id];
        if (r?.model === objectId && /Vertex/.test(String(r.className ?? ''))) out.push(id);
    }
    return out;
}

/**
 * Give the instance's node, in every layout of `layoutTargets` whose view draws it, the box of `instanceBoxSize` and
 * the position `placeAt` asks for (see the module comment): one TRANSACTION of SetFieldAction only (rule 12), each write
 * resolved by `resolveVertexLayoutWrite` (R-LAY-16). The layout in force takes the position even when no IR view
 * draws the node there (the click is in its coordinates); another layout only when its IR draws the instance. Not
 * `syncSizeToJjom`: its `markCanvasUpdated` makes the sync skip the vertex for the next 300 ms, which a resize drag
 * wants (the canvas already holds the size) and a new node does not. Inside the instantiation's undo group, so it adds
 * no undo entry: it returns once the write has landed (`layoutLanded`). A problem when the node never appears or the
 * write never lands; nothing when no layout has a size or a position to take.
 */
async function layoutInstanceNode(
    m: WriteModules, get: DGet, instance: string, slots: number | 'rows' | null, until: number, placeAt?: InstancePlacement, growOnly = false,
    viewpoint?: string | null,
): Promise<string | null> {
    const state: any = m.joiner.store.getState();
    const metaclass = get(instance)?.instanceof;
    if (!isId(metaclass)) return null;
    const lookup = state.idlookup;
    const readCtx = m.readCtx.makeReadCtx(lookup);
    const patches: Array<{ layoutKey: string; patch: { x?: number; y?: number; w?: number; h?: number; isResized?: boolean } }> = [];
    // The layout in force is the one of the canvas the instantiation comes from (the tab's, R-LAY-19); absent, the root's.
    const inForce = viewpoint === undefined
        ? { vp: state.viewpoint, key: m.layoutKey.getLayoutKeyOf(state) }
        : { vp: viewpoint, key: m.layoutKey.getLayoutKeyFor(state, viewpoint) };
    for (const target of layoutTargets(lookup, inForce.vp, inForce.key)) {
        const signature = m.ir.computeIRSignature(state, target.vp);
        const index = signature ? m.ir.getIRIndex(state, signature, target.vp) : null;
        const compiled = index ? m.ir.resolveIRView(instance, metaclass, index, readCtx, lookup) : null;
        const view = compiled?.kind === 'vertex' && (compiled.ir as SizedViewIR).visible !== false ? compiled.ir as SizedViewIR : null;
        if (!target.active && !view) continue;
        // `null` for a class-level element: its box hugs its rows, which a fixed size would clip as they are added.
        // `'rows'` for the owner of a new row: the box of the rows its view draws now, the new one included.
        const count = slots === 'rows' ? (view ? m.containment.rowRenderedChildren(compiled!, readCtx, instance, lookup).length : null) : slots;
        const size = count === null ? null : instanceBoxSize(view, count);
        const point = placeAt?.(target.layoutKey) ?? null;
        if (!size && !point) continue;
        patches.push({
            layoutKey: target.layoutKey,
            patch: { ...(size ? { w: size.w, h: size.h, isResized: true } : {}), ...(point ? { x: point.x, y: point.y } : {}) },
        });
    }
    if (patches.length === 0) return null;
    const vertices = await waitFor(() => {
        const vs = verticesOf((m.joiner.store.getState() as any)?.idlookup, instance);
        return vs.length > 0 ? vs : null;
    }, until);
    if (!vertices) return 'the node of the instance never appeared';
    // «Sync slots» (S3a, decision D6): the box grows to hold the new rows and never shrinks; a box already as large as
    // the rows ask, under a layout, is left as it is there.
    const grown = (vid: string, layoutKey: string, patch: typeof patches[number]['patch']) => {
        if (!growOnly || patch.w === undefined || patch.h === undefined) return patch;
        const now = m.layout.readVertexLayout(get(vid), layoutKey);
        // A new row asks for height only: a box already drawn keeps its width.
        const w = now.isResized ? (slots === 'rows' ? now.w : Math.max(now.w, patch.w)) : patch.w;
        const h = now.isResized ? Math.max(now.h, patch.h) : patch.h;
        return now.isResized && w === now.w && h === now.h ? null : { ...patch, w, h };
    };
    const planned = vertices.flatMap(vid => patches.map(({ layoutKey, patch }) => ({ vid, layoutKey, patch: grown(vid, layoutKey, patch) })))
        .filter((p): p is { vid: string; layoutKey: string; patch: typeof patches[number]['patch'] } => p.patch !== null);
    if (planned.length === 0) return null;
    const writes: NodeLayoutWrite[] = [];
    m.joiner.TRANSACTION('Instantiate: node layout', () => {
        for (const { vid, layoutKey, patch } of planned) {
            const write = m.layout.resolveVertexLayoutWrite(get(vid), patch, layoutKey);
            writes.push({ vertex: vid, write });
            if (write.target === 'dictionary') {
                m.joiner.SetFieldAction.new(vid as any, 'layoutByViewpoint' as any, { [write.vpId]: write.record }, '+=', false);
                continue;
            }
            for (const [key, value] of Object.entries(write.patch)) m.joiner.SetFieldAction.new(vid as any, key as any, value, undefined, false);
        }
    });
    if (await waitFor(() => layoutLanded(get, writes), until)) return null;
    return `the node layout did not land within ${INSTANTIATE_DEADLINE_MS} ms`;
}

/**
 * The instantiations and syncs running now. A run creates its slots one at a time over seconds, so a problem producer
 * reading the store in the middle would report missing slots that are on their way (S3a, decision D5): it asks this
 * instead, since the end of a run is not a store change of its own.
 */
let inFlight = 0;

/** True while an `instantiate`, a `syncSlots` or a `materializeSlot` is running. */
export function instantiationInFlight(): boolean {
    return inFlight > 0;
}

/**
 * A run in flight on one instance, for its node (S3b, decision D5): a run lists each slot before its defining feature
 * lands (the seed, 600 ms after the create), so a read in between would draw the slot as an orphan and its feature as a
 * ghost. `instanceRows` reads this instead.
 */
export interface InstanceFlight {
    /** The features the run makes a slot for. */
    features: string[];
    /** The slots the run has made so far, each with the feature it is for. */
    slots: Record<string, string>;
    /** The ghost a materialization is writing, with the typed text. */
    materializing: { feature: string; text: string } | null;
}

const flights = new Map<string, InstanceFlight>();
const flightListeners = new Set<() => void>();

/** The run in flight on `instanceId`, `null` when none is; a new object at every change, for `useSyncExternalStore`. */
export function instanceFlight(instanceId: string): InstanceFlight | null {
    return flights.get(instanceId) ?? null;
}

/** Called at every change of a flight: the end of a run is not a store change, so a node subscribes here too. */
export function subscribeInstanceFlights(listener: () => void): () => void {
    flightListeners.add(listener);
    return () => { flightListeners.delete(listener); };
}

function setFlight(instance: string, flight: InstanceFlight | null): void {
    if (flight) flights.set(instance, flight);
    else if (!flights.delete(instance)) return;
    for (const listener of Array.from(flightListeners)) listener();
}

/** The created-slot callback of `createSlots` for a run on `instance`. */
const flightSlot = (instance: string) => (slot: string, feature: string): void => {
    const flight = flights.get(instance);
    if (flight) setFlight(instance, { ...flight, slots: { ...flight.slots, [slot]: feature } });
};

/** The modules of the write half, loaded on first use. */
async function writeModules() {
    const [joiner, adapter, ir, readCtx, containment, layoutKey, layout, history] = await Promise.all([
        import('../../../joiner'),
        import('./createAdapter'),
        import('../viewpoint/ir/irResolveCore'),
        import('../viewpoint/ir/irReadCtxLproxy'),
        import('../viewpoint/ir/irContainment'),
        import('../viewpoint/layout/vertexLayoutAdapter'),
        import('../viewpoint/layout/vertexLayout'),
        import('../../../redux/reducer/reducer'),
    ]);
    const modules: WriteModules = { joiner, ir, readCtx, containment, layoutKey, layout };
    const get: DGet = id => (joiner.store.getState() as any)?.idlookup?.[id];
    return { modules, createInstance: adapter.createInstance, history, get };
}

/** The last instantiation or sync asked for: the next one starts once it has settled (see `instantiate`). */
let lastInstantiation: Promise<unknown> = Promise.resolve();

/** Runs `job` once the instantiation or sync asked for before it has settled, also when that one failed. */
function queued<T>(job: () => Promise<T>): Promise<T> {
    const run = lastInstantiation.catch(() => undefined).then(job);
    lastInstantiation = run;
    return run;
}

/**
 * Make one instance of `classifierId` with its slots and default values, laid out by `placeAt` (see the module comment).
 * One at a time: a call waits for the one before it to close its undo group, also when it failed, and then opens its
 * own, so two quick clicks give two undo entries instead of two groups folded into one by nesting (P-2026-11-06-2225).
 * `viewpoint` is the one in force in the canvas the call comes from (a tab's, P-2026-11-07-1620), `null` abstract
 * syntax; absent, the root's (`state.viewpoint`).
 */
export function instantiate(
    classifierId: string, record: OntoBinding, placeAt?: InstancePlacement, viewpoint?: string | null,
): Promise<InstantiateResult> {
    return queued(() => instantiateNow(classifierId, record, placeAt, viewpoint));
}

/**
 * Make the link of `associationId` between `ends` (R-OI-5, R-OI-24): the instance, one slot per end and the value naming
 * its instance, in the queue and the one undo group of `instantiate`. A link draws as an edge, so no position is written.
 */
export function instantiateLink(
    associationId: string, record: OntoBinding, ends: readonly [string, string], viewpoint?: string | null,
): Promise<InstantiateResult> {
    return queued(() => instantiateNow(associationId, record, () => null, viewpoint, ends));
}

/** One instantiation of `instantiate`, or with `ends` of `instantiateLink`, its undo group open while it writes. */
async function instantiateNow(
    classifierId: string, record: OntoBinding, placeAt?: InstancePlacement, viewpoint?: string | null, ends?: readonly [string, string],
): Promise<InstantiateResult> {
    const { modules, createInstance, history, get } = await writeModules();
    const result: InstantiateResult = { ok: false, instance: null, slots: [], values: [], problems: [] };
    const plan = ends ? linkPlan(get, record, classifierId, ends) : synthesisPlan(get, record, classifierId);
    if ('error' in plan) {
        result.problems.push(plan.error);
        return result;
    }
    inFlight++;
    history.beginUndoGroup();
    const until = Date.now() + INSTANTIATE_DEADLINE_MS;
    try {
        const container = ends ? linkContainer(modules, get, plan.modelId, record) : null;
        await synthesize(modules, createInstance, get, plan, record, result, until, placeAt, viewpoint, container);
    } finally {
        // After the last write has landed (`seedLanded`, `layoutLanded`): the store sends actions on its update timer,
        // so one macrotask (P-2026-10-21-1041) was not enough and the node layout pushed an entry of its own. Or once
        // `until` has passed: then the waits left test once each and the group closes all the same.
        history.endUndoGroup();
        if (result.instance) setFlight(result.instance, null);
        inFlight--;
    }
    result.ok = result.problems.length === 0;
    return result;
}

/**
 * Make one class-level element and, with `placeAt`, put its node there (R-OI-21, R-OI-22): one undo entry, in the queue of
 * `instantiate`. Only the position is written. `viewpoint` as in `instantiate`.
 */
export function createClassElement(plan: ClassElementPlan | PropertyPlan, placeAt?: InstancePlacement, viewpoint?: string | null): Promise<InstantiateResult> {
    return queued(() => createClassElementNow(plan, placeAt, viewpoint));
}

async function createClassElementNow(plan: ClassElementPlan | PropertyPlan, placeAt?: InstancePlacement, viewpoint?: string | null): Promise<InstantiateResult> {
    const { modules, createInstance, history, get } = await writeModules();
    const result: InstantiateResult = { ok: false, instance: null, slots: [], values: [], problems: [] };
    inFlight++;
    history.beginUndoGroup();
    const until = Date.now() + INSTANTIATE_DEADLINE_MS;
    try {
        const made = createInstance(plan.modelId, plan.metaclass, plan.ownerId, plan.childKey, plan.seed);
        if (!made.ok || !made.id) {
            result.problems.push(`element: ${made.reason ?? 'not created'}`);
            return result;
        }
        result.instance = made.id;
        await waitSeeded(get, [[made.id, plan.seed]], result, until);
        const laid = await layoutInstanceNode(modules, get, made.id, null, until, placeAt, false, viewpoint);
        if (laid) result.problems.push(laid);
        // An attribute draws as a row of its owner's node: the owner's box holds it, grow-only, in this group (R-OI-16).
        const container = memoBindings(get, plan.modelId).find(b => b.name === OBJECT_RECORD)?.featureContainer;
        if (plan.ownerId !== null && isId(container) && get(container)?.name === plan.childKey) {
            const grown = await layoutInstanceNode(modules, get, plan.ownerId, 'rows', until, undefined, true, viewpoint);
            if (grown) result.problems.push(grown);
        }
    } finally {
        history.endUndoGroup();
        inFlight--;
    }
    result.ok = result.problems.length === 0;
    return result;
}

/**
 * «Sync slots» (R-OI-3, R-OI-9; S3a): create the missing slots of `instanceId`, each with its default value, appended to
 * its slot list in closure order (decision D7), and grow its node to hold them (D6). Orphans and duplicates are left
 * alone: nothing is deleted. One undo entry, by the same group and the same deadline as `instantiate`, in the same
 * queue: a sync never shares an entry with an instantiation or another sync, and plans once the one before has
 * written. Nothing to create is a success that writes nothing.
 */
export function syncSlots(instanceId: string, record: OntoBinding): Promise<InstantiateResult> {
    return queued(() => syncSlotsNow(instanceId, record));
}

/** One sync of `syncSlots`, its undo group open while it writes. */
async function syncSlotsNow(instanceId: string, record: OntoBinding): Promise<InstantiateResult> {
    const { modules, createInstance, history, get } = await writeModules();
    const result: InstantiateResult = { ok: false, instance: instanceId, slots: [], values: [], problems: [] };
    const plan = syncSlotsPlan(get, record, instanceId);
    if ('error' in plan) {
        result.problems.push(plan.error);
        return result;
    }
    if (plan.slots.length === 0) {
        result.ok = true;
        return result;
    }
    await addSlots({ modules, createInstance, history, get }, plan, record, result, null);
    return result;
}

/**
 * Materialize a ghost row (S3b, R-OI-3): one slot of `featureId` on `instanceId` holding the value `text` asks for
 * (`materializePlan`), appended to its slot list, the node grown to hold it (D6). One undo entry, by the same group,
 * waits and deadline as «Sync slots», in the same queue: a typed value never shares an entry with an instantiation or a
 * sync, and plans once the one before has written. Empty text writes nothing and is a success.
 */
export function materializeSlot(instanceId: string, featureId: string, text: string): Promise<InstantiateResult> {
    return queued(() => materializeSlotNow(instanceId, featureId, text));
}

/** One materialization of `materializeSlot`, its undo group open while it writes. */
async function materializeSlotNow(instanceId: string, featureId: string, text: string): Promise<InstantiateResult> {
    const w = await writeModules();
    const result: InstantiateResult = { ok: false, instance: instanceId, slots: [], values: [], problems: [] };
    const modelId = modelOf(w.get, instanceId);
    const record = modelId !== undefined ? instanceObjectRecord(w.get, modelId, instanceId) : null;
    if (!record) {
        result.problems.push('the instance is under no object record');
        return result;
    }
    const plan = materializePlan(w.get, record, instanceId, featureId, text);
    if (plan === null) {
        result.ok = true;
        return result;
    }
    if ('error' in plan) {
        result.problems.push(plan.error);
        return result;
    }
    await addSlots(w, plan, record, result, { feature: featureId, text: text.trim() });
    return result;
}

/**
 * The write of «Sync slots» and of a materialization: the planned slots and values in one undo group, the wait for their
 * seeds, then the node grown to hold every slot (grow-only, S3a D6); the instance in flight throughout.
 */
async function addSlots(
    w: Awaited<ReturnType<typeof writeModules>>, plan: SlotSyncPlan, record: OntoBinding, result: InstantiateResult,
    materializing: InstanceFlight['materializing'],
): Promise<void> {
    const instanceId = plan.instance;
    inFlight++;
    setFlight(instanceId, { features: plan.slots.map(s => s.feature), slots: {}, materializing });
    w.history.beginUndoGroup();
    const until = Date.now() + INSTANTIATE_DEADLINE_MS;
    try {
        const seeded: Seeded = [];
        await createSlots(w.createInstance, w.get, plan, plan.slots, record, result, seeded, until, flightSlot(instanceId));
        await waitSeeded(w.get, seeded, result, until);
        const total = (featureValue(w.get, instanceId, record.slotContainer!)?.values ?? []).filter(isId).length;
        const laid = await layoutInstanceNode(w.modules, w.get, instanceId, total, until, undefined, true);
        if (laid) result.problems.push(laid);
    } finally {
        w.history.endUndoGroup();
        setFlight(instanceId, null);
        inFlight--;
    }
    result.ok = result.problems.length === 0;
}

/** Every create with the seed `addObject` writes after it, awaited before the group closes. */
type Seeded = Array<[string, Readonly<Record<string, string | number | boolean>>]>;

async function waitSeeded(get: DGet, seeded: Seeded, result: InstantiateResult, until: number): Promise<void> {
    for (const [id, seed] of seeded) {
        if (!(await waitFor(() => seedLanded(get, id, seed), until))) result.problems.push(`${id}: its seed never landed`);
    }
}

/** A thunk reading the DValue of `featureId` on `ownerId`, for `waitFor`. */
const holder = (get: DGet, ownerId: string, featureId: string | undefined) => () =>
    featureId !== undefined ? featureValue(get, ownerId, featureId) : undefined;

/**
 * The slot loop of `synthesize` and `syncSlots`: one slot per entry of `planned` on `plan.instance`, each awaited in the
 * instance's list before the next one (the list keeps the order), then its default value in the slot's holder.
 */
async function createSlots(
    createInstance: typeof import('./createAdapter').createInstance, get: DGet,
    plan: { modelId: string; instance: string; slotKey: string; slotMetaclass: string; valueKey: string | null },
    planned: readonly PlannedSlot[], record: OntoBinding, result: InstantiateResult, seeded: Seeded, until: number,
    onSlot?: (slot: string, feature: string) => void,
): Promise<void> {
    const instance = plan.instance;
    for (const slotPlan of planned) {
        const slot = createInstance(plan.modelId, plan.slotMetaclass, instance, plan.slotKey, slotPlan.seed);
        if (!slot.ok || !slot.id) {
            result.problems.push(`slot for ${slotPlan.feature}: ${slot.reason ?? 'not created'}`);
            continue;
        }
        const slotId = slot.id;
        // Before it is listed: the node never draws it as an orphan (S3b, the in-flight record).
        onSlot?.(slotId, slotPlan.feature);
        result.slots.push(slotId);
        seeded.push([slotId, slotPlan.seed]);
        // In the owner's list before the next one, so the list keeps the closure order.
        const listed = await waitFor(() => (featureValue(get, instance, record.slotContainer!)?.values ?? []).includes(slotId), until);
        if (!listed) result.problems.push(`slot ${slotId}: not listed in ${plan.slotKey}`);
        if (!slotPlan.value || plan.valueKey === null) continue;
        if (!(await waitFor(holder(get, slotId, record.valueHolder), until))) {
            result.problems.push(`slot ${slotId}: ${plan.valueKey} never appeared`);
            continue;
        }
        const value = createInstance(plan.modelId, slotPlan.value.metaclass, slotId, plan.valueKey, slotPlan.value.seed);
        if (value.ok && value.id) {
            result.values.push(value.id);
            seeded.push([value.id, slotPlan.value.seed]);
        }
        else result.problems.push(`value for ${slotPlan.feature}: ${value.reason ?? 'not created'}`);
    }
}

/** Where a link goes: the container of R-OI-22 for its metaclass, `null` the model root. */
function linkContainer(m: WriteModules, get: DGet, modelId: string, record: OntoBinding): ClassElementPlan | null {
    const metaclassId = ontoReadView(get).ownerOf(record.typeReference);
    const placed = metaclassId !== undefined ? classElementPlan((m.joiner.store.getState() as any)?.idlookup ?? {}, modelId, metaclassId) : null;
    return placed && !('error' in placed) ? placed : null;
}

/** The creates, the wait for their seeding and the node layout of `instantiate`, inside its undo group. */
async function synthesize(
    m: WriteModules, createInstance: typeof import('./createAdapter').createInstance, get: DGet, plan: SynthesisPlan,
    record: OntoBinding, result: InstantiateResult, until: number, placeAt?: InstancePlacement, viewpoint?: string | null,
    container?: ClassElementPlan | null,
): Promise<void> {
    const seeded: Seeded = [];
    const settle = async (slots: number) => {
        await waitSeeded(get, seeded, result, until);
        const laid = await layoutInstanceNode(m, get, result.instance!, slots, until, placeAt, false, viewpoint);
        if (laid) result.problems.push(laid);
    };

    const made = createInstance(plan.modelId, plan.instanceMetaclass, container?.ownerId ?? null, container?.childKey ?? null, plan.instanceSeed);
    if (!made.ok || !made.id) {
        result.problems.push(`instance: ${made.reason ?? 'not created'}`);
        return;
    }
    const instance = made.id;
    result.instance = instance;
    // In flight before its node can draw: a new instance shows no ghost row at any time.
    setFlight(instance, { features: plan.slots.map(s => s.feature), slots: {}, materializing: null });
    seeded.push([instance, plan.instanceSeed]);
    if (plan.slotKey === null || record.slotContainer === undefined) {
        await settle(0);
        return;
    }

    const slotsValue = await waitFor(holder(get, instance, record.slotContainer), until);
    if (!slotsValue) {
        result.problems.push(`${plan.slotKey}: the slot of the instance never appeared`);
        return;
    }

    const target = { modelId: plan.modelId, instance, slotKey: plan.slotKey, slotMetaclass: plan.slotMetaclass!, valueKey: plan.valueKey };
    await createSlots(createInstance, get, target, plan.slots, record, result, seeded, until, flightSlot(instance));
    await settle(result.slots.length);
}
