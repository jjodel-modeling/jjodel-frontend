/**
 * dcnOracle — the trace oracle of `dcn_to_esm` (R-DCN-67, P-2026-12-01-0926).
 *
 * A small DCN, built by hand in the style of dcnStep.test.ts, and an ESM built by hand as `dcn_to_esm` would
 * generate it: one Counter `c1` with a bounded `n` and a `flag`, the viewpoint Level (Low, High) and a Halting
 * state for the unclassified exit. The bisimilar pair gives no divergence on a replay, on seeded walks and on the
 * BFS; three broken copies of the ESM (an effect, a guard, a Halting state) each give the divergence of their own
 * kind, at their own step. The bridge refuses a plan with defects, a Variable whose object is no DCN instance, and a
 * DCN name that is not unique. The event check (P-2026-12-01-1451): a transition rewired to another event is an
 * `event` divergence, and an input whose transitions have no event or two makes the bridge refuse.
 */

import { describe, it, expect } from 'vitest';
import type { JjelValue } from '../../../jjel/evaluator';
import { encodeRoleValues } from '../../simulation/roleCatalog';
import { dcnStcFromRoles } from '../../simulation/dcn/dcnRoles';
import type { DcnStc } from '../../simulation/dcn/dcnRoles';
import { compileDcn, DCN_TICK_EVENT } from '../../simulation/dcn/dcnCompile';
import type { DcnCompileInput, DcnCompiled, DcnReadView } from '../../simulation/dcn/dcnCompile';
import { readDcnModel } from '../../simulation/dcn/dcnHandles';
import { dcnNucleus, readDcnStep } from '../../simulation/dcn/dcnStep';
import { freezeSnapshot } from '../../simulation/guardContext';
import type { SimSnapshot } from '../../simulation/guardContext';
import type {
    ActionOracle, CompiledNet, GuardOracle, NetTransition, SimStateAccess, SimValue, StateAttributeDecl,
} from '../../simulation/netTypes';
import type { OntoBinding } from '../../ontological/bindingCodec';
import { createOracle } from '../dcnOracle';
import type { DcnOracleSide, EsmOracleSide, GeneratedView, Oracle } from '../dcnOracle';

// ── the metamodel (as dcnStep.test.ts) ───────────────────────────────────────

const SUPERS: Record<string, string[]> = {
    NamedElement: [], Classifier: ['NamedElement'], Class: ['Classifier'], StaticClass: ['Class'],
    DataType: ['Classifier'], PrimitiveType: ['DataType'], Enumeration: ['DataType'],
    InstanceSpecification: ['NamedElement'], EnumerationLiteral: ['InstanceSpecification'], Slot: [],
    ValueSpecification: [], LiteralInteger: ['ValueSpecification'], LiteralString: ['ValueSpecification'],
    LiteralBoolean: ['ValueSpecification'], InstanceValue: ['ValueSpecification'],
    Property: ['NamedElement'], Parameter: ['NamedElement'], Operation: ['NamedElement'], Generalization: [],
    Viewpoint: ['NamedElement'], DynamicClass: ['NamedElement'], Monitor: ['NamedElement'],
};
const conformsTo = (m: string, s: string): boolean => m === s || (SUPERS[m] ?? []).some(x => conformsTo(x, s));

const STC = dcnStcFromRoles({
    simStaticClass: 'StaticClass',
    simViewpoints: 'StaticClass.viewpoints',
    simDynamicClasses: 'Viewpoint.classes',
    simInvariant: 'DynamicClass.invariant',
    simOperation: encodeRoleValues(['Class.ownedOperations', 'DynamicClass.operations']),
    simPrecondition: 'Operation.pre',
    simBody: encodeRoleValues(['Operation.body', 'Monitor.body']),
    simRedefines: 'Operation.redefines',
    simMonitor: 'DynamicClass.monitors',
    simOverlapping: 'Viewpoint.isOverlapping',
    simComplete: 'Viewpoint.isComplete',
}) as DcnStc;

const BINDING: OntoBinding = {
    name: 'object',
    typeReference: 'InstanceSpecification.classifier',
    slotContainer: 'InstanceSpecification.slots',
    definingFeature: 'Slot.definingFeature',
    valueHolder: 'Slot.values',
    featureContainer: 'Class.ownedAttributes',
    generalization: { via: 'Classifier.generalizations', general: 'Generalization.general' },
    abstractFlag: 'Classifier.isAbstract',
    featureType: 'TypedElement.type',
    defaultValue: 'Property.defaultValue',
    valueKinds: [
        { when: 'primitive:Boolean', create: 'LiteralBoolean', field: 'LiteralBoolean.value' },
        { when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' },
        { when: 'primitive:Integer', create: 'LiteralInteger', field: 'LiteralInteger.value' },
        { when: 'instance', create: 'InstanceValue', field: 'InstanceValue.instance' },
    ],
    featureSources: [{ path: ['StaticClass.viewpoints', 'Viewpoint.classes', 'DynamicClass.attributes'] }],
};

const FEATURES = {
    rangeMin: 'Property.rangeMin', rangeMax: 'Property.rangeMax',
    literals: 'Enumeration.ownedLiterals', parameters: 'Operation.ownedParameters',
};
const UPPER = 'Property.upper';

// ── the DCN: Counter c1, viewpoint Level ─────────────────────────────────────

interface Obj { meta: string; name?: string; refs?: Record<string, string[]>; attrs?: Record<string, unknown> }
type Model = Record<string, Obj>;

function counterModel(): Model {
    const m: Model = {};
    const add = (id: string, o: Obj) => { m[id] = o; };
    const push = (id: string, ref: string, ...targets: string[]) => {
        const refs = (m[id].refs ??= {});
        (refs[ref] ??= []).push(...targets);
    };
    for (const p of ['Integer', 'Boolean']) add(p, { meta: 'PrimitiveType', name: p });
    const prop = (owner: string, id: string, name: string, type: string, attrs: Record<string, unknown> = {}) => {
        add(id, { meta: 'Property', name, refs: { 'TypedElement.type': [type] }, attrs });
        push(owner, 'Class.ownedAttributes', id);
    };
    const op = (owner: string, ref: string, id: string, name: string, body: string[]) => {
        add(id, { meta: 'Operation', name, attrs: { 'Operation.body': body } });
        push(owner, ref, id);
    };
    const dyn = (vp: string, id: string, inv: string) => {
        add(id, { meta: 'DynamicClass', name: id, attrs: { 'DynamicClass.invariant': inv } });
        push(vp, 'Viewpoint.classes', id);
    };

    add('Counter', { meta: 'StaticClass', name: 'Counter', attrs: { 'Classifier.isAbstract': false } });
    prop('Counter', 'p_n', 'n', 'Integer', { 'Property.rangeMin': 0, 'Property.rangeMax': 3 });
    prop('Counter', 'p_flag', 'flag', 'Boolean');
    op('Counter', 'Class.ownedOperations', 'op_reset', 'reset', ['self.n := 0']);
    op('Counter', 'Class.ownedOperations', 'op_mark', 'mark', ['self.flag := true']);
    add('Level', { meta: 'Viewpoint', name: 'Level', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    push('Counter', 'StaticClass.viewpoints', 'Level');
    dyn('Level', 'Low', 'self.n < 2');
    add('mon_grow', { meta: 'Monitor', name: 'grow', attrs: { 'Monitor.body': ['self.n := self.n + 1'] } });
    push('Low', 'DynamicClass.monitors', 'mon_grow');
    dyn('Level', 'High', 'self.n >= 2 and self.n < 3');
    op('High', 'DynamicClass.operations', 'op_bump', 'bump', ['self.n := self.n + 1']);

    const instance = (id: string, name: string) => {
        add(id, { meta: 'InstanceSpecification', name, refs: { 'InstanceSpecification.classifier': ['Counter'] } });
        const slot = (sid: string, feature: string, value: Obj) => {
            add(`${sid}_v0`, value);
            add(sid, { meta: 'Slot', refs: { 'Slot.definingFeature': [feature], 'Slot.values': [`${sid}_v0`] } });
            push(id, 'InstanceSpecification.slots', sid);
        };
        slot(`s_${id}_n`, 'p_n', { meta: 'LiteralInteger', attrs: { 'LiteralInteger.value': 0 } });
        slot(`s_${id}_flag`, 'p_flag', { meta: 'LiteralBoolean', attrs: { 'LiteralBoolean.value': false } });
    };
    instance('c1', 'c1');
    return m;
}

function viewOf(m: Model): DcnReadView {
    return {
        objects: () => Object.keys(m),
        metaclassOf: id => m[id]?.meta,
        referenceTargets: (id, r) => [...(m[id]?.refs?.[r] ?? [])],
        attributeValue: (id, attr) => m[id]?.attrs?.[attr],
        ownerOf: f => (f.includes('.') ? f.split('.')[0] : undefined),
        conformsTo,
        nameOf: id => m[id]?.name,
    };
}

function snapshotOf(m: Model): SimSnapshot {
    const instances = Object.entries(m).map(([id, o]) => ({ __type: 'Object', id, name: o.name ?? id, metaclass: o.meta }));
    const globals: Record<string, JjelValue> = { instances };
    for (const h of instances) if (m[h.id].name) globals[h.name] = h;
    return freezeSnapshot(globals, { id: 'counter', name: 'Counters' });
}

interface DcnFixture { side: DcnOracleSide; compiled: DcnCompiled }

/** The DCN side, started: the nucleus's own guards and actions, σ0 of the compiled net. */
function dcnSide(edit?: (m: Model) => void): DcnFixture {
    const m = counterModel();
    edit?.(m);
    const input: DcnCompileInput = { modelId: 'counter', stc: STC, binding: BINDING, view: viewOf(m), features: FEATURES };
    const compiled = compileDcn(input);
    const model = readDcnStep(input, readDcnModel(input, compiled, { upper: UPPER }));
    const nucleus = dcnNucleus(model, snapshotOf(m));
    const invocations = [...compiled.entries.values()].filter(e => e.kind === 'invocation').map(e => e.id);
    return {
        compiled,
        side: {
            nucleus, model,
            run: {
                net: compiled.net, config: { state: compiled.net.initial, event: null },
                guards: nucleus.guards, actions: nucleus.actions, alphabet: [DCN_TICK_EVENT, ...invocations],
            },
        },
    };
}

const entryOf = (c: DcnCompiled, element: string): string =>
    [...c.entries.values()].find(e => e.instance === 'c1' && e.element === element)!.id;

// ── the ESM, by hand ─────────────────────────────────────────────────────────

const ESM = 'esm';

interface EsmTransition {
    id: string; from: string; to: string; entry: string; event: string;
    guard?: (n: number, flag: boolean) => boolean; guardText?: string;
    effect: (n: number, flag: boolean) => Array<[string, SimValue]>; effectText: string;
}

interface EsmSpec { places: string[]; halting: string[]; transitions: EsmTransition[] }

function esmSpec(c: DcnCompiled): EsmSpec {
    const grow = entryOf(c, 'mon_grow');
    const bump = entryOf(c, 'op_bump');
    const reset = entryOf(c, 'op_reset');
    const mark = entryOf(c, 'op_mark');
    const inc = (n: number): Array<[string, SimValue]> => [['c1_n', n + 1]];
    return {
        places: ['S_Low', 'S_High', 'H_unc'],
        halting: ['H_unc'],
        transitions: [
            { id: 't1', from: 'S_Low', to: 'S_Low', entry: grow, event: DCN_TICK_EVENT, guard: n => n + 1 < 2, guardText: 'c1_n + 1 < 2', effect: inc, effectText: 'c1_n := c1_n + 1' },
            { id: 't2', from: 'S_Low', to: 'S_High', entry: grow, event: DCN_TICK_EVENT, guard: n => n + 1 >= 2 && n + 1 < 3, guardText: 'c1_n + 1 >= 2 and c1_n + 1 < 3', effect: inc, effectText: 'c1_n := c1_n + 1' },
            { id: 't3', from: 'S_High', to: 'H_unc', entry: bump, event: bump, effect: inc, effectText: 'c1_n := c1_n + 1' },
            { id: 't4', from: 'S_Low', to: 'S_Low', entry: reset, event: reset, effect: () => [['c1_n', 0]], effectText: 'c1_n := 0' },
            { id: 't5', from: 'S_High', to: 'S_Low', entry: reset, event: reset, effect: () => [['c1_n', 0]], effectText: 'c1_n := 0' },
            { id: 't6', from: 'S_Low', to: 'S_Low', entry: mark, event: mark, effect: () => [['c1_flag', true]], effectText: 'c1_flag := true' },
            { id: 't7', from: 'S_High', to: 'S_High', entry: mark, event: mark, effect: () => [['c1_flag', true]], effectText: 'c1_flag := true' },
        ],
    };
}

const STATE_CLASSES: Record<string, string> = { S_Low: 'Low', S_High: 'High', H_unc: '' };

type VariableSpec = { name: string; object: string; feature: string };
const VARIABLES: VariableSpec[] = [{ name: 'c1_n', object: 'c1', feature: 'n' }, { name: 'c1_flag', object: 'c1', feature: 'flag' }];

function esmSide(spec: EsmSpec, alphabet: readonly string[], variables: VariableSpec[] = VARIABLES): EsmOracleSide {
    const decl = (name: string, domain: StateAttributeDecl['domain'], initial: SimValue): StateAttributeDecl =>
        ({ name, metaclass: null, space: 'semantic', domain, initial });
    const attributes = [decl('c1_n', { kind: 'range', min: 0, max: 3 }, 0), decl('c1_flag', { kind: 'boolean' }, false)];
    const transitions: NetTransition[] = spec.transitions.map(t => ({
        id: t.id, origin: [t.id], preset: [{ place: t.from, weight: 1 }], postset: [{ place: t.to, weight: 1 }],
        inhibitors: [], triggers: [t.event], guardSites: t.guard ? [t.id] : [], elseOf: null,
        actionSites: [{ element: t.id, role: 'transition' }],
    }));
    const net: CompiledNet = {
        modelId: ESM, places: new Set(spec.places), transitions, bound: 1, final: null,
        halting: spec.halting.length > 0 ? new Set(spec.halting) : null, hasEventRole: true, attributes,
        declared: new Map([[ESM, new Map(attributes.map(a => [a.name, a] as const))]]),
        initial: {
            marking: new Map([['S_Low', 1]]),
            attrs: new Map([[ESM, new Map<string, SimValue>([['c1_n', 0], ['c1_flag', false]])]]),
            presentation: new Map(),
        },
        defects: [],
    };
    const byId = new Map(spec.transitions.map(t => [t.id, t] as const));
    const read = (s: SimStateAccess): [number, boolean] => [s.read(ESM, 'c1_n') as number, s.read(ESM, 'c1_flag') as boolean];
    const guards: GuardOracle = (site, _event, s) => ({ kind: byId.get(site)!.guard!(...read(s)) ? 'true' : 'false' });
    const actions: ActionOracle = (site, _event, s) =>
        ({ kind: 'ok', assignments: byId.get(site.element)!.effect(...read(s)).map(([attr, value]) => ({ element: ESM, attr, value })) });

    // The generated model as the oracle reads it.
    const objects: Record<string, { cls: string; name: string; slots: Record<string, unknown[]> }> = {};
    objects.M_c1_Level = { cls: 'Machine', name: 'c1_Level', slots: { object: ['c1'], viewpoint: ['Level'], states: spec.places } };
    for (const p of spec.places) {
        const halting = spec.halting.includes(p);
        objects[p] = { cls: halting ? 'Halting' : 'State', name: p, slots: { classes: [STATE_CLASSES[p]], ...(halting ? { reason: ['unclassified'] } : {}) } };
    }
    for (const v of variables) objects[`V_${v.name}`] = { cls: 'Variable', name: v.name, slots: { name: [v.name], object: [v.object], feature: [v.feature] } };
    for (const t of spec.transitions) {
        objects[t.id] = { cls: 'Transition', name: t.id, slots: { dcnEntry: [t.entry], event: [t.event], effect: [t.effectText], ...(t.guardText ? { guard: [t.guardText] } : {}) } };
    }
    const view: GeneratedView = {
        objects: () => Object.keys(objects),
        classOf: id => objects[id]?.cls,
        values: (id, feature) => (objects[id]?.slots[feature] ?? []).filter(x => x !== null && x !== undefined && x !== ''),
        nameOf: id => objects[id]?.name,
    };
    return { run: { net, config: { state: net.initial, event: null }, guards, actions, alphabet }, view };
}

interface OracleOf { planDefects?: unknown[]; variables?: VariableSpec[]; dcnEdit?: (m: Model) => void; product?: boolean }

/**
 * The same generated model with its machine written as a product machine of one pair (R-DCN-72): no viewpoint, a
 * `pairs` slot, and every state's own `classes` and `reason` made wrong, the right ones only in its `parts`.
 */
function asProduct(side: EsmOracleSide): EsmOracleSide {
    const v = side.view;
    const extra: Record<string, { cls: string; slots: Record<string, readonly unknown[]> }> = {
        P_pair: { cls: 'MachinePair', slots: { object: ['c1'], viewpoint: ['Level'] } },
    };
    const machine = 'M_c1_Level';
    const states = v.values(machine, 'states').map(String);
    for (const st of states) {
        extra[`P_part_${st}`] = { cls: 'MachinePair', slots: { object: ['c1'], viewpoint: ['Level'], classes: v.values(st, 'classes'), reason: v.values(st, 'reason') } };
    }
    const values = (id: string, feature: string): readonly unknown[] => {
        if (extra[id]) return (extra[id].slots[feature] ?? []).filter(x => x !== null && x !== undefined && x !== '');
        if (id === machine && feature === 'viewpoint') return [];
        if (id === machine && feature === 'pairs') return ['P_pair'];
        if (states.includes(id) && feature === 'parts') return [`P_part_${id}`];
        if (states.includes(id) && feature === 'classes') return [`c1_Level::${v.values(id, 'classes').join() || 'none'}`];
        if (states.includes(id) && feature === 'reason') return ['ambiguous'];
        return v.values(id, feature);
    };
    return {
        ...side,
        view: { objects: () => [...v.objects(), ...Object.keys(extra)], classOf: id => extra[id]?.cls ?? v.classOf(id), values, nameOf: id => (extra[id] ? id : v.nameOf(id)) },
    };
}

function oracleOf(edit?: (spec: EsmSpec) => void, options: OracleOf = {}) {
    const d = dcnSide(options.dcnEdit);
    const spec = esmSpec(d.compiled);
    edit?.(spec);
    const esm = esmSide(spec, d.side.run.alphabet, options.variables);
    const oracle: Oracle = createOracle(d.side, options.product ? asProduct(esm) : esm, {
        model: 'counter', context: 'test: dcnNucleus over freezeSnapshot (as dcnStep.test.ts)', planDefects: options.planDefects,
    });
    const id = (element: string) => entryOf(d.compiled, element);
    return { oracle, id };
}

// ── the bisimilar pair ───────────────────────────────────────────────────────

describe('dcnOracle: a bisimilar pair', () => {
    it('reads a clean bridge off the generated model', () => {
        const { oracle } = oracleOf();
        expect(oracle.bridge.defects).toEqual([]);
        expect(oracle.bridge.machines.map(m => `${m.object}/${m.viewpoint}`)).toEqual(['c1/Level']);
        expect(oracle.bridge.variables.map(v => `${v.object}.${v.feature}`)).toEqual(['c1.n', 'c1.flag']);
        expect(oracle.bridge.entryOf.size).toBe(7);
    });

    it('replays a scenario to the unclassified halt with no divergence', () => {
        const { oracle, id } = oracleOf();
        const r = oracle.replay(['mon_grow', 'op_mark', 'op_reset', 'mon_grow', 'mon_grow', 'op_mark', 'op_bump'].map(id));
        expect(r.divergences).toEqual([]);
        expect(r.end).toBe('halt');
        expect(r.steps).toBe(7);
    });

    it('walks 40 seeds with no divergence, each ending in the unclassified halt or the step cap', () => {
        const { oracle } = oracleOf();
        const seeds = Array.from({ length: 40 }, (_, i) => 1000 + i);
        const w = oracle.walks(seeds, 30);
        expect(w.divergences).toBe(0);
        expect(w.walks).toBe(40);
        expect(Object.keys(w.haltsByReason).every(k => k === 'unclassified c1/Level')).toBe(true);
        expect(w.perWalk.every(x => x.end === 'halt' || x.end === 'max')).toBe(true);
        expect(w.entriesTaken).toBe(4);
        // The same seeds draw the same walks.
        expect(oracle.walks(seeds, 30).perWalk).toEqual(w.perWalk);
    });

    it('explores the product exhaustively: 6 states, the two bump edges halting', () => {
        const { oracle } = oracleOf();
        const b = oracle.bfs();
        expect(b.divergences).toBe(0);
        expect(b.exhausted).toBe(true);
        expect(b.states).toBe(6);
        expect(b.haltingEdges).toBe(2);
        expect(b.halts).toEqual({ unclassified: 2 });
        expect(b.reduction).toBeNull();
        const report = oracle.report({ bfs: b });
        expect(report.certified).toBe(true);
        expect(JSON.parse(JSON.stringify(report))).toEqual(report);
    });

    it('reduces the flag away, and says the reduction held', () => {
        const { oracle } = oracleOf();
        const b = oracle.bfs({ reduction: [{ object: 'c1', feature: 'flag' }] });
        expect(b.divergences).toBe(0);
        expect(b.states).toBe(3);
        expect(b.reduction!.held).toBe(true);
        expect(b.reduction!.reads).toEqual([]);
        expect(b.reduction!.controlHits).toBeGreaterThan(0);
        expect(oracle.report({ bfs: b }).certified).toBe(true);
    });

    it('refuses to reduce a slot a guard and an invariant read', () => {
        const { oracle } = oracleOf();
        const check = oracle.checkReduction([{ object: 'c1', feature: 'n' }]);
        expect(check.held).toBe(false);
        const where = check.reads.map(r => r.where);
        expect(where).toContain('invariant Level.Low');
        expect(where).toContain('guard t1');
        const b = oracle.bfs({ reduction: [{ object: 'c1', feature: 'n' }] });
        expect(oracle.report({ bfs: b }).certified).toBe(false);
    });
});

// ── a product machine (R-DCN-72) ─────────────────────────────────────────────

describe('dcnOracle: a product state is projected onto each pair (R-DCN-72)', () => {
    it('the bridge keys the pair to the product machine and reads the parts (mutant: pairs ignored is a 0-machine defect)', () => {
        const { oracle } = oracleOf(undefined, { product: true });
        expect(oracle.bridge.defects).toEqual([]);
        expect(oracle.bridge.machines.map(m => [m.viewpoint, m.pairs])).toEqual([[null, [{ object: 'c1', viewpoint: 'Level' }]]]);
        expect(oracle.bridge.states.get('S_Low')!.parts).toEqual([{ object: 'c1', viewpoint: 'Level', classes: 'Low', reason: null }]);
    });

    it('walks and BFS compare each pair against its part, a halt against the halting part (mutant: the state classes or reason read)', () => {
        const { oracle } = oracleOf(undefined, { product: true });
        const w = oracle.walks(Array.from({ length: 40 }, (_, i) => 1000 + i), 30);
        expect(w.divergences).toBe(0);
        expect(Object.keys(w.haltsByReason).every(k => k === 'unclassified c1/Level')).toBe(true);
        expect(Object.keys(w.haltsByReason).length).toBe(1);
        const b = oracle.bfs();
        expect([b.divergences, b.states, b.exhausted]).toEqual([0, 6, true]);
    });
});

// ── three broken copies of the ESM ───────────────────────────────────────────

describe('dcnOracle: a broken ESM is caught at its step, with its cause', () => {
    it('an effect changed: a slot divergence at step 1', () => {
        const { oracle, id } = oracleOf(spec => {
            spec.transitions.find(t => t.id === 't1')!.effect = n => [['c1_n', n + 2]];
        });
        const r = oracle.replay([id('mon_grow')]);
        expect(r.divergences).toHaveLength(1);
        const d = r.divergences[0];
        expect(d.kind).toBe('slot');
        expect(d.step).toBe(1);
        expect(d.choice).toEqual({ input: DCN_TICK_EVENT, entry: id('mon_grow') });
        expect(d.cause).toBe('slot c1_n: 1 vs 2');
        expect(oracle.bfs().divergences).toBeGreaterThan(0);
    });

    it('a guard changed: an enabled-set divergence at step 2', () => {
        const { oracle, id } = oracleOf(spec => {
            spec.transitions.find(t => t.id === 't5')!.guard = () => false;
        });
        const r = oracle.replay(['mon_grow', 'mon_grow', 'op_reset'].map(id));
        expect(r.divergences).toHaveLength(1);
        const d = r.divergences[0];
        expect(d.kind).toBe('enabled');
        expect(d.step).toBe(2);
        expect(d.choice).toBeNull();
        expect(d.cause).toContain(`no ESM image for ${id('op_reset')}`);
    });

    it('a Halting state removed: an outcome divergence at step 3', () => {
        const { oracle, id } = oracleOf(spec => {
            spec.places = spec.places.filter(p => p !== 'H_unc');
            spec.halting = [];
            spec.transitions.find(t => t.id === 't3')!.to = 'S_High';
        });
        expect(oracle.bridge.defects).toEqual([]);
        const r = oracle.replay(['mon_grow', 'mon_grow', 'op_bump'].map(id));
        expect(r.divergences).toHaveLength(1);
        const d = r.divergences[0];
        expect(d.kind).toBe('kind');
        expect(d.step).toBe(3);
        expect(d.choice).toEqual({ input: id('op_bump'), entry: id('op_bump') });
        expect(d.dcn).toBe('halted unclassified');
        expect(d.esm).toBe('fired');
    });
});

// ── the DCN input against the ESM event (P-2026-12-01-1451) ──────────────────

describe('dcnOracle: the DCN input and the ESM event', () => {
    it('maps every input of the bisimilar pair to one event, and finds no divergence', () => {
        const { oracle, id } = oracleOf();
        expect(oracle.bridge.defects).toEqual([]);
        expect(Object.fromEntries(oracle.bridge.eventOf!)).toEqual({
            [DCN_TICK_EVENT]: DCN_TICK_EVENT, [id('op_reset')]: id('op_reset'), [id('op_mark')]: id('op_mark'), [id('op_bump')]: id('op_bump'),
        });
        expect(oracle.enabled(oracle.initial).divergence).toBeNull();
        expect(oracle.bfs().divergences).toBe(0);
        expect(oracle.walks([1, 2, 3], 20).divergences).toBe(0);
    });

    it('a transition rewired to another event: an event divergence at Reset, with the input and both events', () => {
        const { oracle, id } = oracleOf(spec => {
            spec.transitions.find(t => t.id === 't3')!.event = spec.transitions.find(t => t.id === 't6')!.event;
        });
        // The pairing by dcnEntry alone still holds: only the event tells the mutant apart.
        expect(oracle.bridge.defects).toEqual([]);
        expect(oracle.bridge.eventOf!.get(id('op_bump'))).toBe(id('op_mark'));
        const r = oracle.replay(['mon_grow', 'mon_grow', 'op_bump'].map(id));
        expect(r.divergences).toHaveLength(1);
        const d = r.divergences[0];
        expect(d.kind).toBe('event');
        expect(d.step).toBe(0);
        expect(d.choice).toBeNull();
        expect(d.input).toBe(id('op_bump'));
        expect(d.cause).toBe(`input ${id('op_bump')} (ESM event ${id('op_mark')}): dcn enables [], esm enables [${id('op_mark')}]`);
        expect(d.dcn).toEqual({ input: id('op_bump'), event: id('op_mark'), entries: [] });
        expect(d.esm).toEqual({ event: id('op_mark'), entries: [id('op_mark')] });
        const b = oracle.bfs();
        expect(b.divergences).toBeGreaterThan(0);
        expect(b.firstDivergences[0].kind).toBe('event');
        expect(oracle.report({ bfs: b }).certified).toBe(false);
    });

    it('a step taken on an input whose event is not the image transition\'s', () => {
        const { oracle, id } = oracleOf();
        const r = oracle.lockstep(oracle.initial, { input: DCN_TICK_EVENT, entry: id('op_reset') });
        expect(r.divergence?.kind).toBe('event');
        expect(r.divergence?.input).toBe(DCN_TICK_EVENT);
        expect(r.divergence?.dcn).toBe(DCN_TICK_EVENT);
        expect(r.divergence?.esm).toBe(id('op_reset'));
        expect(r.next).toBeNull();
    });

    it('refuses an input whose transitions are triggered by two events', () => {
        const { oracle, id } = oracleOf(spec => {
            spec.transitions.find(t => t.id === 't6')!.event = spec.transitions.find(t => t.id === 't4')!.event;
        });
        const two = [id('op_mark'), id('op_reset')].sort().join(', ');
        expect(oracle.bridge.defects).toContain(`the DCN input ${id('op_mark')} maps to 2 ESM events (${two})`);
        expect(oracle.report({ walks: oracle.walks([1, 2, 3], 20) }).certified).toBe(false);
    });

    it('refuses an input with no ESM event', () => {
        const { oracle, id } = oracleOf(spec => {
            spec.transitions = spec.transitions.filter(t => t.id !== 't6' && t.id !== 't7');
        });
        expect(oracle.bridge.defects).toContain(`the DCN input ${id('op_mark')} maps to no ESM event`);
        expect(oracle.report({ replay: oracle.replay([]) }).certified).toBe(false);
    });
});

// ── refusals ─────────────────────────────────────────────────────────────────

describe('dcnOracle: the bridge never certifies with a defect', () => {
    it('a plan with defects', () => {
        const { oracle } = oracleOf(undefined, { planDefects: [{ code: 'x' }] });
        expect(oracle.bridge.defects).toContain('the plan reports 1 defect(s)');
        expect(oracle.report({ bfs: oracle.bfs() }).certified).toBe(false);
    });

    it('a Variable whose object is no DCN instance', () => {
        const { oracle } = oracleOf(undefined, {
            variables: [{ name: 'c1_n', object: 'c9', feature: 'n' }, { name: 'c1_flag', object: 'c1', feature: 'flag' }],
        });
        expect(oracle.bridge.defects).toContain("variable c1_n: the object 'c9' is no DCN instance");
        expect(oracle.bridge.defects).toContain('the DCN slot c1.n has no Variable');
        expect(oracle.report({ walks: oracle.walks([1], 5) }).certified).toBe(false);
    });

    it('a slot no Variable mirrors and no body writes is a constant, checked at every configuration', () => {
        const { oracle } = oracleOf(undefined, {
            dcnEdit: m => {
                m.p_k = { meta: 'Property', name: 'k', refs: { 'TypedElement.type': ['Integer'] }, attrs: {} };
                m.Counter.refs!['Class.ownedAttributes'].push('p_k');
                m.s_c1_k_v0 = { meta: 'LiteralInteger', attrs: { 'LiteralInteger.value': 7 } };
                m.s_c1_k = { meta: 'Slot', refs: { 'Slot.definingFeature': ['p_k'], 'Slot.values': ['s_c1_k_v0'] } };
                m.c1.refs!['InstanceSpecification.slots'].push('s_c1_k');
            },
        });
        expect(oracle.bridge.defects).toEqual([]);
        expect(oracle.bridge.constants?.map(c => c.name)).toEqual(['c1.k']);
        const w = oracle.walks([1, 2, 3], 20);
        expect(w.divergences).toBe(0);
        expect(oracle.report({ walks: w }).certified).toBe(true);
        // The mutant: the constant moved in the DCN configuration.
        const c = oracle.bridge.constants![0];
        const dcnState = oracle.initial.dcn;
        const attrs = new Map([...dcnState.attrs].map(([el, a]) => [el, new Map(a)] as const));
        attrs.get(c.instance)!.set(c.feature, 8);
        const f = oracle.observe({ dcn: { ...dcnState, attrs }, esm: oracle.initial.esm });
        expect(f?.kind).toBe('slot');
        expect(f?.cause).toBe('unmirrored slot c1.k changed: 7 to 8');
    });

    it('a DCN name that is not unique', () => {
        const { oracle } = oracleOf(undefined, {
            dcnEdit: m => {
                m.s_c1b_n_v0 = { meta: 'LiteralInteger', attrs: { 'LiteralInteger.value': 0 } };
                m.s_c1b_flag_v0 = { meta: 'LiteralBoolean', attrs: { 'LiteralBoolean.value': false } };
                m.s_c1b_n = { meta: 'Slot', refs: { 'Slot.definingFeature': ['p_n'], 'Slot.values': ['s_c1b_n_v0'] } };
                m.s_c1b_flag = { meta: 'Slot', refs: { 'Slot.definingFeature': ['p_flag'], 'Slot.values': ['s_c1b_flag_v0'] } };
                m.c1b = { meta: 'InstanceSpecification', name: 'c1', refs: { 'InstanceSpecification.classifier': ['Counter'], 'InstanceSpecification.slots': ['s_c1b_n', 's_c1b_flag'] } };
            },
        });
        expect(oracle.bridge.defects).toContain("the DCN name 'c1' is not unique (2 instances)");
        expect(oracle.report({ replay: oracle.replay([]) }).certified).toBe(false);
    });
});

// ── a defective plan: the modes are skipped unless forced (P-2026-12-02-1000, D4) ──

describe('dcnOracle: a plan with defects skips walks, BFS and replay', () => {
    const DEFECTS = [{ kind: 'redefinition', entry: 'e1', text: 'one' }, { kind: 'two-machines', entry: 'e2', text: 'two' }];
    const SCENARIO = ['mon_grow', 'op_mark', 'op_reset', 'mon_grow', 'mon_grow', 'op_mark', 'op_bump'];

    it('three skipped results, the defects listed verbatim, never certified (mutant: no skip, or certified ignores skipped)', () => {
        const { oracle, id } = oracleOf(undefined, { planDefects: DEFECTS });
        const w = oracle.walks([1, 2, 3], 20);
        const b = oracle.bfs();
        const r = oracle.replay(SCENARIO.map(id));
        expect(w.skipped).toBe('plan defects');
        expect(w.walks).toBe(0);
        expect(w.steps).toBe(0);
        expect(w.perWalk).toEqual([]);
        expect(b.skipped).toBe('plan defects');
        expect(b.states).toBe(0);
        expect(b.edges).toBe(0);
        expect(b.exhausted).toBe(false);
        expect(r.skipped).toBe('plan defects');
        expect(r.steps).toBe(0);
        const report = oracle.report({ walks: w, bfs: b, replay: r });
        expect(report.certified).toBe(false);
        expect(report.bridge.planDefects).toEqual(DEFECTS);
        expect(report.bridge.defects).toContain('the plan reports 2 defect(s)');
        expect(JSON.parse(JSON.stringify(report))).toEqual(report);
    });

    it('with force the modes run as on a plan with no defects, and still never certify (mutant: force ignored)', () => {
        const clean = oracleOf();
        const { oracle, id } = oracleOf(undefined, { planDefects: DEFECTS });
        const seeds = Array.from({ length: 10 }, (_, i) => 1000 + i);
        const w = oracle.walks(seeds, 30, { force: true });
        const b = oracle.bfs({}, { force: true });
        const r = oracle.replay(SCENARIO.map(id), { force: true });
        expect(w.skipped).toBeUndefined();
        expect(b.skipped).toBeUndefined();
        expect(r.skipped).toBeUndefined();
        expect(w.perWalk).toEqual(clean.oracle.walks(seeds, 30).perWalk);
        expect(b.states).toBe(6);
        expect(b.exhausted).toBe(true);
        expect(r.end).toBe('halt');
        expect(r.steps).toBe(7);
        expect(oracle.report({ walks: w, bfs: b, replay: r }).certified).toBe(false);
    });

    it('a skipped mode alone is never certified, even with a clean bridge (mutant: certified ignores skipped)', () => {
        const { oracle } = oracleOf();
        const skipped = { ...oracle.walks([1], 5), skipped: 'plan defects' as const };
        expect(oracle.report({ walks: skipped }).certified).toBe(false);
        const b = { ...oracle.bfs(), skipped: 'plan defects' as const };
        expect(oracle.report({ bfs: b }).certified).toBe(false);
        const r = { ...oracle.replay([]), skipped: 'plan defects' as const };
        expect(oracle.report({ replay: r }).certified).toBe(false);
    });

    it('a plan with no defects: nothing skipped, no planDefects field, force changes nothing (mutant: skip on an empty plan)', () => {
        const { oracle, id } = oracleOf(undefined, { planDefects: [] });
        const seeds = [1, 2, 3, 4, 5];
        const w = oracle.walks(seeds, 20);
        const b = oracle.bfs();
        const r = oracle.replay(SCENARIO.map(id));
        expect(w.skipped).toBeUndefined();
        expect(b.skipped).toBeUndefined();
        expect(r.skipped).toBeUndefined();
        expect('skipped' in w || 'skipped' in b || 'skipped' in r).toBe(false);
        expect(oracle.walks(seeds, 20, { force: true }).perWalk).toEqual(w.perWalk);
        expect(oracle.bfs({}, { force: true }).states).toBe(b.states);
        const report = oracle.report({ walks: w, bfs: b, replay: r });
        expect(report.certified).toBe(true);
        expect('planDefects' in report.bridge).toBe(false);
    });
});
