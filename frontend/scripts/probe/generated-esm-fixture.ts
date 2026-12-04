/**
 * generated-esm-fixture (P-2026-11-30-2135, slice e3 of dcn_to_esm): the target metamodel `GeneratedESM` the `.jjtl`
 * of e4 writes into, node only, no browser (the form of sim-dcn-halting.ts).
 *
 * Built on the committed DemoESM scene (`fixtures/scene_3_DemoESM.jjodel`, read, never written): its idlookup is
 * copied in memory, the metamodel renamed `GeneratedESM`, the model `generatedESM` emptied of DemoESM's objects, and
 * the classes of docs/discovery/discovery_2026-11-30_dcn_to_esm.md §2 added (R-DCN-57 root, R-SIM-148, R-SIM-149):
 *
 *   State      entry: Action[0..*], transitions: Transition[0..*] (composition)   — DemoESM
 *              + classes: EString                     sorted class names joined by `_` (planner `EsmPlanState.classes`)
 *   Initial    extends State                                                         — DemoESM
 *   Terminal   extends State                                                         — DemoESM
 *   Halting    extends State, reason: EString         `unclassified` | `ambiguous` (planner `halting`)
 *   Transition guard: Expression[0..1], effect: Action[0..*], nextState: State[0..1], event: Event[0..1] — DemoESM
 *              + dcnEntry: EString                    the DCN entry id (planner `EsmPlanTransition.entry`)
 *   Event      name: EString                                                         — DemoESM
 *   EsmModel   machines: Machine[0..*], events: Event[0..*], variables: Variable[0..*], all compositions (root)
 *   Machine    name, object, viewpoint: EString; states: State[0..*] (composition)
 *   Variable   name, domain, initial, object, feature: EString
 *   MachinePair object, viewpoint, classes, reason: EString   one (object, viewpoint) of a product machine (R-DCN-72)
 *   Machine    + pairs: MachinePair[0..*] (composition)  the pairs of a product machine; empty for one machine
 *   State      + parts: MachinePair[0..*] (composition)  a product state seen from each pair: its `classes`, `reason`
 *
 * The R-DCN-72 additions are created last, after every other class and feature.
 *
 * Every class is concrete; Machine and EsmModel bind no role. The roles are the system «Extended state machine»
 * profile as the panel's Apply writes it (profileBindings, profilePatch; sim-dcn-halting.ts `configure`), then
 * `simHalting` = Halting and `simVariable`, `simVariableDomain`, `simVariableInitial` = Variable, its `domain`, its
 * `initial` (sim-variables.ts CONFIGURE). DemoESM itself is not changed.
 *
 * The M1 helpers (`addObject`, `setAttr`, `setRefs`) write the raw idlookup the way the app stores it: a contained
 * object's `father` is the containing slot, every object listed in the model's `objects`.
 */
import { readFileSync } from 'node:fs';
import lz from 'async-lz-string';
import { profileBindings, profilePatch } from '../../src/components/editor-v2/sim/simRoleStatus.ts';
import type { ProfileApply } from '../../src/components/editor-v2/sim/simRoleStatus.ts';
import { sketchOfMetamodel } from '../../src/components/editor-v2/sim/metamodelSketch.ts';
import { systemProfile } from '../../src/model/simulation/simProfiles.ts';

type Lookup = Record<string, any>;
const decompressFromUTF16: (s: string) => Promise<string> = (lz as any).decompressFromUTF16 ?? (lz as any).default?.decompressFromUTF16;

export const GENERATED_ESM = 'GeneratedESM';
export const GENERATED_ESM_MODEL = 'generatedESM';

const ESTRING = 'Pointer_ESTRING';
type Bound = [number, number];
type AttrSpec = [name: string, type: string, bounds: Bound];
type RefSpec = [name: string, target: string, bounds: Bound, composition: boolean];
interface ClassSpec { name: string; supers?: string[]; attrs?: AttrSpec[]; refs?: RefSpec[] }

const ONE: Bound = [0, 1];
const MANY: Bound = [0, -1];

/** What GeneratedESM adds to DemoESM's classes: new features on kept classes, then the new classes. */
const ADDED_FEATURES: Array<[cls: string, attr: AttrSpec]> = [
    ['State', ['classes', ESTRING, ONE]],
    ['Transition', ['dcnEntry', ESTRING, ONE]],
];
const ADDED_CLASSES: ClassSpec[] = [
    { name: 'Halting', supers: ['State'], attrs: [['reason', ESTRING, ONE]] },
    { name: 'Variable', attrs: [['name', ESTRING, ONE], ['domain', ESTRING, ONE], ['initial', ESTRING, ONE], ['object', ESTRING, ONE], ['feature', ESTRING, ONE]] },
    { name: 'Machine', attrs: [['name', ESTRING, ONE], ['object', ESTRING, ONE], ['viewpoint', ESTRING, ONE]], refs: [['states', 'State', MANY, true]] },
    { name: 'EsmModel', refs: [['machines', 'Machine', MANY, true], ['events', 'Event', MANY, true], ['variables', 'Variable', MANY, true]] },
    { name: 'MachinePair', attrs: [['object', ESTRING, ONE], ['viewpoint', ESTRING, ONE], ['classes', ESTRING, ONE], ['reason', ESTRING, ONE]] },
];
/** R-DCN-72: the references to MachinePair on Machine and State, added after every other feature. */
const ADDED_REFS: Array<[cls: string, ref: RefSpec]> = [
    ['Machine', ['pairs', 'MachinePair', MANY, true]],
    ['State', ['parts', 'MachinePair', MANY, true]],
];

/** The class and owned feature names of GeneratedESM, in stored order (attributes, then references), for the e4 `.jjtl` and the log. */
export const GENERATED_ESM_SHAPE: Readonly<Record<string, readonly string[]>> = {
    State: ['entry', 'classes', 'transitions', 'parts'],
    Initial: [],
    Terminal: [],
    Halting: ['reason'],
    Transition: ['guard', 'effect', 'dcnEntry', 'nextState', 'event'],
    Event: ['name'],
    EsmModel: ['machines', 'events', 'variables'],
    Machine: ['name', 'object', 'viewpoint', 'states', 'pairs'],
    Variable: ['name', 'domain', 'initial', 'object', 'feature'],
    MachinePair: ['object', 'viewpoint', 'classes', 'reason'],
};

export interface EsmScene {
    lookup: Lookup;
    projectId: string;
    mmId: string;
    m1Id: string;
    /** Class name to id. */
    classes: Record<string, string>;
    /** `Class.feature` to id, owned features only. */
    features: Record<string, string>;
    /** The panel's Apply, as `configureGeneratedEsm` received it. */
    apply: ProfileApply | null;
}

let counter = 0;
const freshId = (tag: string) => `Pointer_GESM_${tag}_${++counter}`;

function dropObjects(lookup: Lookup, m1Id: string): void {
    const gone = new Set<string>();
    for (const id in lookup) {
        const d = lookup[id];
        if (d?.className !== 'DObject') continue;
        let o: any = d;
        for (let depth = 0; o && o.className !== 'DModel' && depth < 40; depth++) o = lookup[o.father];
        if (o?.id !== m1Id) continue;
        gone.add(id);
        for (const v of d.features ?? []) gone.add(v);
    }
    // The views of the dropped objects (vertices, edges) point at them through `data`, `model` or `father`.
    for (const id in lookup) {
        const d = lookup[id];
        if (!d || typeof d !== 'object' || gone.has(id)) continue;
        if ([d.data, d.model, d.father].some((x: unknown) => typeof x === 'string' && gone.has(x)) && d.className !== 'DModel') gone.add(id);
    }
    for (const id of gone) delete lookup[id];
    lookup[m1Id] = { ...lookup[m1Id], objects: [] };
    for (const id in lookup) {
        const d = lookup[id];
        if (d && Array.isArray(d.instances) && ['DClass', 'DAttribute', 'DReference'].includes(d.className)) {
            lookup[id] = { ...d, instances: d.instances.filter((x: string) => !gone.has(x)) };
        }
    }
}

function addFeature(s: EsmScene, clsName: string, kind: 'attr' | 'ref', spec: AttrSpec | RefSpec, templates: { attr: any; ref: any }): void {
    const cls = s.classes[clsName];
    const id = freshId(`${clsName}_${spec[0]}`);
    const [lowerBound, upperBound] = spec[2];
    if (kind === 'attr') {
        s.lookup[id] = { ...templates.attr, id, pointedBy: [], name: spec[0], father: cls, type: spec[1], lowerBound, upperBound, instances: [] };
        s.lookup[cls] = { ...s.lookup[cls], attributes: [...s.lookup[cls].attributes, id] };
    } else {
        const r = spec as RefSpec;
        s.lookup[id] = { ...templates.ref, id, pointedBy: [], name: r[0], father: cls, type: s.classes[r[1]], lowerBound, upperBound, instances: [], composition: r[3], target: [], edges: [] };
        s.lookup[cls] = { ...s.lookup[cls], references: [...s.lookup[cls].references, id] };
    }
    s.features[`${clsName}.${spec[0]}`] = id;
}

/** DemoESM's scene, copied, emptied and extended into GeneratedESM; roles not yet bound. */
export async function buildGeneratedEsmMetamodel(): Promise<EsmScene> {
    const project = JSON.parse(readFileSync(new URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url), 'utf8'));
    const state = JSON.parse(await decompressFromUTF16(project.state));
    const lookup: Lookup = state.idlookup ?? state;
    const mmId: string = project.metamodels[0];
    const m1Id: string = project.models[0];
    dropObjects(lookup, m1Id);
    lookup[mmId] = { ...lookup[mmId], name: GENERATED_ESM, _state: {} };
    lookup[m1Id] = { ...lookup[m1Id], name: GENERATED_ESM_MODEL, _state: {} };
    const pkgId: string = lookup[mmId].packages[0];
    const s: EsmScene = { lookup, projectId: project.id, mmId, m1Id, classes: {}, features: {}, apply: null };
    for (const c of lookup[pkgId].classes) {
        s.classes[lookup[c].name] = c;
        for (const f of [...lookup[c].attributes, ...lookup[c].references]) s.features[`${lookup[c].name}.${lookup[f].name}`] = f;
    }
    const templates = { attr: lookup[s.features['Event.name']], ref: lookup[s.features['State.transitions']] };
    const classTemplate = lookup[s.classes.Terminal];
    for (const c of ADDED_CLASSES) {
        const id = freshId(c.name);
        lookup[id] = { ...classTemplate, id, pointedBy: [], name: c.name, father: pkgId, instances: [], features: [], attributes: [], references: [], referencedBy: [], extends: (c.supers ?? []).map(x => s.classes[x]) };
        lookup[pkgId] = { ...lookup[pkgId], classes: [...lookup[pkgId].classes, id] };
        s.classes[c.name] = id;
    }
    for (const [cls, a] of ADDED_FEATURES) addFeature(s, cls, 'attr', a, templates);
    for (const c of ADDED_CLASSES) {
        for (const a of c.attrs ?? []) addFeature(s, c.name, 'attr', a, templates);
        for (const r of c.refs ?? []) addFeature(s, c.name, 'ref', r, templates);
    }
    for (const [cls, r] of ADDED_REFS) addFeature(s, cls, 'ref', r, templates);
    return s;
}

/** The roles GeneratedESM binds by name, after the panel's Apply: R-SIM-149 and R-SIM-148. */
export function explicitRoles(s: EsmScene): Record<string, string> {
    return {
        simHalting: s.classes.Halting,
        simVariable: s.classes.Variable,
        simVariableDomain: s.features['Variable.domain'],
        simVariableInitial: s.features['Variable.initial'],
    };
}

/**
 * The ESM preset as the panel's Apply writes it (sim-dcn-halting.ts `configure`), `simEnabled`, then the explicit
 * roles. A refused Apply leaves the bag as it was and is returned in `s.apply`.
 */
export function configureGeneratedEsm(s: EsmScene): ProfileApply {
    const mm = s.lookup[s.mmId];
    const bag = { ...(mm._state ?? {}) };
    const esm = systemProfile('extendedStateMachine')!;
    const bindings = profileBindings(esm, sketchOfMetamodel(s.lookup, s.mmId), bag);
    if (!bindings) throw new Error('no bindings for the ESM profile');
    const classIds = Object.keys(s.lookup).filter(id => s.lookup[id]?.className === 'DClass' && !s.lookup[id].abstract);
    const apply = profilePatch(esm, bag, bindings, s.lookup, classIds);
    s.apply = apply;
    if (apply.kind !== 'write') return apply;
    s.lookup[s.mmId] = { ...mm, _state: { ...bag, ...apply.patch, simEnabled: true, ...explicitRoles(s) } };
    return apply;
}

/** GeneratedESM, built and configured: the empty target of e4. */
export async function buildGeneratedEsm(): Promise<EsmScene> {
    const s = await buildGeneratedEsmMetamodel();
    configureGeneratedEsm(s);
    return s;
}

// ── M1 helpers ───────────────────────────────────────────────────────────────────────────────────

/** Every feature of a class, its own then those of its superclasses. */
function allFeatures(lookup: Lookup, cls: string): string[] {
    const c = lookup[cls];
    return [...c.attributes, ...c.references, ...(c.extends ?? []).flatMap((x: string) => allFeatures(lookup, x))];
}

/**
 * A new object of `className` named `name`, one empty slot per feature; contained by `container` (`[object, feature]`,
 * the object appended to that slot) or at the model's root. Returns its id.
 */
export function addObject(s: EsmScene, className: string, name: string, container?: [string, string]): string {
    const cls = s.classes[className];
    if (!cls) throw new Error(`no class ${className}`);
    const id = freshId(`o_${name}`);
    const slots: string[] = [];
    for (const f of allFeatures(s.lookup, cls)) {
        const v = freshId(`v_${name}_${s.lookup[f].name}`);
        s.lookup[v] = { className: 'DValue', id: v, pointedBy: [], _state: {}, name: s.lookup[f].name, parent: [], father: id, annotations: [], values: [], instanceof: f, edges: [], isMirage: false, allowCrossReference: false, topic: '' };
        s.lookup[f] = { ...s.lookup[f], instances: [...(s.lookup[f].instances ?? []), v] };
        slots.push(v);
    }
    let father = s.m1Id;
    if (container) {
        father = slotId(s, container[0], container[1]);
        s.lookup[father] = { ...s.lookup[father], values: [...s.lookup[father].values, id] };
    }
    s.lookup[id] = { className: 'DObject', id, pointedBy: [], _state: {}, name, parent: [], father, initialName: name, instanceof: cls, features: slots };
    s.lookup[cls] = { ...s.lookup[cls], instances: [...(s.lookup[cls].instances ?? []), id] };
    s.lookup[s.m1Id] = { ...s.lookup[s.m1Id], objects: [...s.lookup[s.m1Id].objects, id] };
    // The identity slot carries the instance's name (model/CLAUDE.md §3.12).
    if (allFeatures(s.lookup, cls).some(f => s.lookup[f].name === 'name')) setAttr(s, id, 'name', [name]);
    return id;
}

export function slotId(s: EsmScene, objectId: string, feature: string): string {
    const v = (s.lookup[objectId]?.features ?? []).find((x: string) => s.lookup[x]?.name === feature);
    if (!v) throw new Error(`no slot ${s.lookup[objectId]?.name}.${feature}`);
    return v;
}

export function setAttr(s: EsmScene, objectId: string, feature: string, values: unknown[]): void {
    const v = slotId(s, objectId, feature);
    s.lookup[v] = { ...s.lookup[v], values };
}

export function setRefs(s: EsmScene, objectId: string, feature: string, ids: string[]): void {
    setAttr(s, objectId, feature, ids);
}
