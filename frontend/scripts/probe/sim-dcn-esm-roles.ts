/**
 * sim-dcn-esm-roles probe (P-2026-11-28-2245, discovery of the simulator roles for the machines `dcn_to_esm` will
 * generate; docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md §3).
 *
 * Node only, in the form of sim-verif-bench.ts. Two subjects are run side by side on one hand-built example:
 *
 *   DCN  a one-object DCN model, built in the form of dcnStep.test.ts (a copy: a test file is not imported):
 *        Tank { level: Integer 0..3; fill: level := level + 1; drain: level := level - 1 }, viewpoint Mode complete and
 *        non-overlapping, Low (level <= 1), High (level == 2); level 3 is in no class (unclassified).
 *   ESM  the extended state machine a generator would write for it, built by rewriting in place the M1 objects of the
 *        committed DemoESM scene: locked (Initial) = Low, unlocked (State) = High, off (Terminal) = Unclassified;
 *        coin = fill, push = drain; the guards decide the post-state class; `level` a model global (R-SIM-94).
 *
 * The ESM run is driven three ways: B the system ESM profile as it is (off is a Terminal); T a user profile = ESM with
 * `activityFinal` in edit, bound to the class of off; H1 a run whose nucleus wraps the Petri nucleus and refuses a
 * firing that marks off, as the DCN nucleus refuses a step that leaves the object unclassified (σ kept, the halt
 * reason `{ kind: 'halting', place }`, a kind HaltReason does not have yet). H1 is an emulation of a role that does not
 * exist: the probe measures what the run record, the status, step back and replay do with it, and what the panel's
 * halt line prints for an unknown kind.
 *
 * Also measured: K whether a slot edit or a new object of the model moves `runSignature`; P what `decodeProfile` does
 * with a stored user profile missing the mode of one role (a stand-in for a profile saved before a new RoleId).
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/sim-dcn-esm-roles.ts
 */
import { readFileSync } from 'node:fs';
import lz from 'async-lz-string';
import {
    collectModelObjectIds, haltMessage, makeNetModelView, panelInputs, pressInput, runBag, runSignature, runStatus, startRun,
} from '../../src/components/editor-v2/sim/simBridge.ts';
import type { ContextBuilder } from '../../src/components/editor-v2/sim/simBridge.ts';
import { configAt, getSimRun, simReset, simStepBack } from '../../src/components/editor-v2/sim/simRunState.ts';
import type { SimRun } from '../../src/components/editor-v2/sim/simRunState.ts';
import { profileBindings, profilePatch, PROFILE_KEY, storedProfile } from '../../src/components/editor-v2/sim/simRoleStatus.ts';
import { sketchOfMetamodel } from '../../src/components/editor-v2/sim/metamodelSketch.ts';
import { nucleusOf, petriNucleus } from '../../src/components/editor-v2/sim/simNucleus.ts';
import type { SimNucleus } from '../../src/components/editor-v2/sim/simNucleus.ts';
import { systemProfile } from '../../src/model/simulation/simProfiles.ts';
import type { SimProfile } from '../../src/model/simulation/simProfiles.ts';
import { decodeProfile, encodeProfile } from '../../src/model/simulation/profileCodec.ts';
import { eventAlphabet, netStcFromRoles } from '../../src/model/simulation/netCompile.ts';
import { terminated } from '../../src/model/simulation/netStep.ts';
import type { HaltReason, SimState, StepOutcome } from '../../src/model/simulation/netTypes.ts';
import { encodeRoleValues } from '../../src/model/simulation/roleCatalog.ts';
import { dcnStcFromRoles } from '../../src/model/simulation/dcn/dcnRoles.ts';
import type { DcnStc } from '../../src/model/simulation/dcn/dcnRoles.ts';
import { compileDcn } from '../../src/model/simulation/dcn/dcnCompile.ts';
import type { DcnCompileInput, DcnReadView } from '../../src/model/simulation/dcn/dcnCompile.ts';
import { readDcnModel } from '../../src/model/simulation/dcn/dcnHandles.ts';
import { dcnNucleus, readDcnStep } from '../../src/model/simulation/dcn/dcnStep.ts';
import type { DcnNucleus } from '../../src/model/simulation/dcn/dcnStep.ts';
import { freezeSnapshot } from '../../src/model/simulation/guardContext.ts';
import type { OntoBinding } from '../../src/model/ontological/bindingCodec.ts';

const decompressFromUTF16: (s: string) => Promise<string> = (lz as any).decompressFromUTF16 ?? (lz as any).default?.decompressFromUTF16;

type Lookup = Record<string, any>;
let failures = 0;
const check = (label: string, ok: boolean, detail = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};
const note = (label: string, d: unknown): void => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);

// ── DCN: the Tank, in the form of dcnStep.test.ts ────────────────────────────────────────────────────────────────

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
    simStaticClass: 'StaticClass', simViewpoints: 'StaticClass.viewpoints', simDynamicClasses: 'Viewpoint.classes',
    simInvariant: 'DynamicClass.invariant', simOperation: encodeRoleValues(['Class.ownedOperations', 'DynamicClass.operations']),
    simPrecondition: 'Operation.pre', simBody: encodeRoleValues(['Operation.body', 'Monitor.body']), simRedefines: 'Operation.redefines',
    simMonitor: 'DynamicClass.monitors', simOverlapping: 'Viewpoint.isOverlapping', simComplete: 'Viewpoint.isComplete',
}) as DcnStc;
const BINDING: OntoBinding = {
    name: 'object', typeReference: 'InstanceSpecification.classifier', slotContainer: 'InstanceSpecification.slots',
    definingFeature: 'Slot.definingFeature', valueHolder: 'Slot.values', featureContainer: 'Class.ownedAttributes',
    generalization: { via: 'Classifier.generalizations', general: 'Generalization.general' }, abstractFlag: 'Classifier.isAbstract',
    featureType: 'TypedElement.type', defaultValue: 'Property.defaultValue',
    valueKinds: [
        { when: 'primitive:Boolean', create: 'LiteralBoolean', field: 'LiteralBoolean.value' },
        { when: 'primitive:Integer', create: 'LiteralInteger', field: 'LiteralInteger.value' },
        { when: 'instance', create: 'InstanceValue', field: 'InstanceValue.instance' },
    ],
    featureSources: [{ path: ['StaticClass.viewpoints', 'Viewpoint.classes', 'DynamicClass.attributes'] }],
};
const FEATURES = { rangeMin: 'Property.rangeMin', rangeMax: 'Property.rangeMax', literals: 'Enumeration.ownedLiterals', parameters: 'Operation.ownedParameters' };
const UPPER = 'Property.upper';

interface Obj { meta: string; name?: string; refs?: Record<string, string[]>; attrs?: Record<string, unknown> }
type Model = Record<string, Obj>;

function tankModel(level0: number): Model {
    const m: Model = {
        Integer: { meta: 'PrimitiveType', name: 'Integer' },
        Tank: { meta: 'StaticClass', name: 'Tank', attrs: { 'Classifier.isAbstract': false }, refs: { 'Class.ownedAttributes': ['p_level'], 'Class.ownedOperations': ['op_fill', 'op_drain'], 'StaticClass.viewpoints': ['Mode'] } },
        p_level: { meta: 'Property', name: 'level', refs: { 'TypedElement.type': ['Integer'] }, attrs: { 'Property.rangeMin': 0, 'Property.rangeMax': 3 } },
        op_fill: { meta: 'Operation', name: 'fill', attrs: { 'Operation.body': ['self.level := self.level + 1'] } },
        op_drain: { meta: 'Operation', name: 'drain', attrs: { 'Operation.body': ['self.level := self.level - 1'] } },
        Mode: { meta: 'Viewpoint', name: 'Mode', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true }, refs: { 'Viewpoint.classes': ['Low', 'High'] } },
        Low: { meta: 'DynamicClass', name: 'Low', attrs: { 'DynamicClass.invariant': 'self.level <= 1' } },
        High: { meta: 'DynamicClass', name: 'High', attrs: { 'DynamicClass.invariant': 'self.level == 2' } },
        tank1: { meta: 'InstanceSpecification', name: 'tank1', refs: { 'InstanceSpecification.classifier': ['Tank'], 'InstanceSpecification.slots': ['s_level'] } },
        s_level: { meta: 'Slot', refs: { 'Slot.definingFeature': ['p_level'], 'Slot.values': ['s_level_v0'] } },
        s_level_v0: { meta: 'LiteralInteger', attrs: { 'LiteralInteger.value': level0 } },
    };
    return m;
}
function dcnOf(level0: number): { n: DcnNucleus; fill: string; drain: string } {
    const m = tankModel(level0);
    const view: DcnReadView = {
        objects: () => Object.keys(m), metaclassOf: id => m[id]?.meta, referenceTargets: (id, r) => [...(m[id]?.refs?.[r] ?? [])],
        attributeValue: (id, a) => m[id]?.attrs?.[a], ownerOf: f => (f.includes('.') ? f.split('.')[0] : undefined), conformsTo, nameOf: id => m[id]?.name,
    };
    const input: DcnCompileInput = { modelId: 'tank', stc: STC, binding: BINDING, view, features: FEATURES };
    const compiled = compileDcn(input);
    const instances = Object.entries(m).map(([id, o]) => ({ __type: 'Object', id, name: o.name ?? id, metaclass: o.meta }));
    const globals: Record<string, any> = { instances };
    for (const h of instances) if (m[h.id].name) globals[h.name] = h;
    const n = dcnNucleus(readDcnStep(input, readDcnModel(input, compiled, { upper: UPPER })), freezeSnapshot(globals, { id: 'tank', name: 'Tanks' }), 'interleave');
    const idOf = (el: string) => [...compiled.entries.values()].find(e => e.instance === 'tank1' && e.element === el)!.id;
    return { n, fill: idOf('op_fill'), drain: idOf('op_drain') };
}
function dcnPress(n: DcnNucleus, state: SimState, event: string): StepOutcome {
    const cs = n.candidates({ state, event }, n.guards);
    return n.step({ state, event }, cs.candidates[0]?.transition ?? null, n.guards, n.actions);
}
const levelOf = (s: SimState): unknown => {
    for (const [, a] of s.attrs) if (a.has('level')) return a.get('level');
    return undefined;
};
const reasonText = (o: StepOutcome): string => (o.kind === 'halted' ? `halted ${JSON.stringify(o.reason)}` : o.kind);

// ── ESM: DemoESM rewritten into the generated machine ────────────────────────────────────────────────────────────

interface Scene { lookup: Lookup; projectId: string; mmId: string; m1Id: string }
async function loadEsm(): Promise<Scene> {
    const project = JSON.parse(readFileSync(new URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url), 'utf8'));
    const state = JSON.parse(await decompressFromUTF16(project.state));
    return { lookup: state.idlookup ?? state, projectId: project.id, mmId: project.metamodels[0], m1Id: project.models[0] };
}
const objByName = (s: Scene, name: string): string => {
    const id = collectModelObjectIds(s.lookup, s.m1Id).find(i => s.lookup[i]?.name === name);
    if (!id) throw new Error(`no object ${name}`);
    return id;
};
function setSlot(s: Scene, obj: string, feature: string, values: unknown[]): void {
    const o = s.lookup[objByName(s, obj)];
    const vid = (o.features ?? []).find((v: string) => s.lookup[s.lookup[v]?.instanceof]?.name === feature);
    if (!vid) throw new Error(`no slot ${obj}.${feature}`);
    s.lookup[vid] = { ...s.lookup[vid], values };
}
function rewrite(s: Scene): void {
    const id = (n: string) => objByName(s, n);
    setSlot(s, 'locked', 'transitions', [id('tc'), id('tp')]);
    setSlot(s, 'unlocked', 'transitions', [id('tu'), id('ts')]);
    setSlot(s, 'tc', 'guard', ['model.[level] + 1 <= 1']);
    setSlot(s, 'tc', 'effect', ['model.[level] := model.[level] + 1']);
    setSlot(s, 'tp', 'guard', ['model.[level] + 1 == 2']);
    setSlot(s, 'tp', 'effect', ['model.[level] := model.[level] + 1']);
    setSlot(s, 'tp', 'event', [id('coin')]);
    setSlot(s, 'ts', 'guard', ['model.[level] + 1 == 3']);
    setSlot(s, 'ts', 'effect', ['model.[level] := model.[level] + 1']);
    setSlot(s, 'ts', 'event', [id('coin')]);
    setSlot(s, 'tu', 'guard', []);
    setSlot(s, 'tu', 'effect', ['model.[level] := model.[level] - 1']);
}
const LEVEL = [{ name: 'level', metaclass: null, space: 'semantic', domain: { kind: 'range', min: 0, max: 3 }, initial: '0' }];

function recordOf(lookup: Lookup, modelId: string): ContextBuilder {
    return () => {
        const ids = collectModelObjectIds(lookup, modelId);
        const h: Record<string, any> = {};
        for (const id of ids) h[id] = { id, __type: 'Object', name: lookup[id]?.name ?? id };
        const rec: Record<string, any> = { instances: Object.values(h), classes: [] };
        for (const x of Object.values(h)) rec[x.name] = x;
        return rec;
    };
}

/** The ESM preset as the panel's Apply writes it; `profile` replaces the stored `simProfile` afterwards (T). */
function configure(s: Scene, extra: Record<string, unknown> = {}, profile?: SimProfile): void {
    const mm = s.lookup[s.mmId];
    mm._state = { ...(mm._state ?? {}) };
    const esm = systemProfile('extendedStateMachine')!;
    const bindings = profileBindings(esm, sketchOfMetamodel(s.lookup, s.mmId), mm._state)!;
    const classIds = Object.keys(s.lookup).filter(id => s.lookup[id]?.className === 'DClass' && !s.lookup[id].abstract);
    const first = profilePatch(esm, mm._state, bindings, s.lookup, classIds);
    if (first.kind !== 'write') throw new Error('refused');
    mm._state = { ...mm._state, ...first.patch, simEnabled: true, ...extra, ...(profile ? { [PROFILE_KEY]: encodeProfile(profile) } : {}) };
    // A class role holds the metaclass id: `TERMINAL` stands for the id the preset wrote for simTerminal.
    if (mm._state.simActivityFinal === 'TERMINAL') mm._state = { ...mm._state, simActivityFinal: mm._state.simTerminal };
    s.lookup[s.m1Id]._state = { simStateAttributes: JSON.stringify({ v: 1, attrs: LEVEL }) };
}

const OFF = (s: Scene): string => objByName(s, 'off');

/** H1, emulated: the Petri nucleus, a firing that marks a halting place refused with σ kept (the DCN nucleus's form). */
function haltingNucleus(base: SimNucleus, halting: ReadonlySet<string>): SimNucleus {
    return {
        ...base,
        step(cfg, selector, g, a, d) {
            const out = base.step(cfg, selector, g, a, d);
            if (out.kind !== 'fired') return out;
            const place = [...out.next.state.marking].find(([p, k]) => k !== 0 && halting.has(p))?.[0];
            if (place === undefined) return out;
            const reason = { kind: 'halting', place } as unknown as HaltReason;
            return { kind: 'halted', reason, next: { state: cfg.state, event: null }, label: { ...out.label, consumed: [], produced: [], assignments: [] } };
        },
    };
}

function start(s: Scene, wrap?: (r: SimRun) => SimRun): SimRun {
    const r = startRun(s.lookup, s.m1Id, s.mmId, s.projectId, recordOf(s.lookup, s.m1Id), 12345);
    if (r.kind !== 'started') throw new Error(`start: ${r.reason}`);
    const run = wrap ? wrap(r.run) : r.run;
    simReset(s.m1Id, run);
    return run;
}
function eventId(s: Scene, label: string): string {
    const stc = netStcFromRoles(runBag(s.lookup[s.mmId]._state, s.lookup))!;
    const hit = eventAlphabet(stc, makeNetModelView(s.lookup, stc.eventIdentifier), collectModelObjectIds(s.lookup, s.m1Id)).find(e => e.label === label);
    if (!hit) throw new Error(`no event ${label}`);
    return hit.id;
}
const marked = (s: Scene, st: SimState): string => [...st.marking].filter(([, k]) => k !== 0).map(([p]) => s.lookup[p]?.name ?? p).join(',');
const levelGlobal = (s: Scene, st: SimState): unknown => st.attrs.get(s.m1Id)?.get('level');

const PATH = ['coin', 'coin', 'push', 'coin', 'coin', 'coin'];
const DCN_PATH = ['fill', 'fill', 'drain', 'fill', 'fill', 'fill'];

interface Row { step: number; kind: string; level: unknown; marking?: string; status: string; line: string }

function runEsm(tag: string, s: Scene): Row[] {
    const rows: Row[] = [];
    PATH.forEach((e, i) => {
        const run0 = getSimRun(s.m1Id)!;
        const ev = eventId(s, e);
        // The panel's gate (R-SIM-29): a stopped run has no input on; the probe presses only what the panel would.
        const on = panelInputs(runStatus(run0), nucleusOf(run0).structuralInputs(run0.config.state)).events.has(ev);
        if (!on) {
            rows.push({ step: i + 1, kind: 'input off', level: levelGlobal(s, run0.config.state), marking: marked(s, run0.config.state), status: runStatus(run0), line: '' });
            return;
        }
        const before = run0.trace?.length ?? 0;
        const p = pressInput(s.m1Id, ev, undefined, s.lookup, e);
        const run = getSimRun(s.m1Id)!;
        const committed = (run.trace?.length ?? 0) > before;
        const kind = committed ? (run.trace![run.trace!.length - 1] as any).kind : 'not committed';
        rows.push({ step: i + 1, kind, level: levelGlobal(s, run.config.state), marking: marked(s, run.config.state), status: runStatus(run), line: p.lastStep ?? '' });
    });
    for (const r of rows) note(`${tag} step ${r.step}`, r);
    return rows;
}

// ── the bench ────────────────────────────────────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
    // DCN: the reference run.
    console.log('== DCN: Tank, level 0, fill fill drain fill fill fill');
    const d = dcnOf(0);
    let st = d.n.initial;
    let dcnStop = -1;
    const dcnRows: Array<{ step: number; kind: string; level: unknown }> = [];
    for (let i = 0; i < DCN_PATH.length && dcnStop < 0; i++) {
        const out = dcnPress(d.n, st, DCN_PATH[i] === 'fill' ? d.fill : d.drain);
        if (out.kind !== 'inadmissible') st = out.next.state;
        dcnRows.push({ step: i + 1, kind: out.kind, level: levelOf(st) });
        note(`DCN step ${i + 1} ${DCN_PATH[i]}`, { outcome: reasonText(out), level: levelOf(st), Mode: d.n.classify(st).classes.get('tank1')?.get('Mode') });
        if (out.kind === 'halted') dcnStop = i + 1;
    }
    check('DCN halts at step 5 (unclassified), σ kept at level 2', dcnStop === 5 && levelOf(st) === 2, `stop ${dcnStop}, level ${String(levelOf(st))}`);
    {
        const z = dcnOf(0);
        const out = dcnPress(z.n, z.n.initial, z.drain);
        note('DCN drain at level 0', reasonText(out));
        check('DCN drain at level 0 is a domain halt (no ESM transition on push from Low: the generator must write one)', out.kind === 'halted' && (out as any).reason.kind === 'domain');
    }

    // Positive control: the ESM scene as committed, the bench's step 10 line.
    console.log('== Positive control: DemoESM as committed');
    {
        const s = await loadEsm();
        const mm = s.lookup[s.mmId];
        mm._state = { ...(mm._state ?? {}) };
        const esm = systemProfile('extendedStateMachine')!;
        const bindings = profileBindings(esm, sketchOfMetamodel(s.lookup, s.mmId), mm._state)!;
        const classIds = Object.keys(s.lookup).filter(id => s.lookup[id]?.className === 'DClass' && !s.lookup[id].abstract);
        const first = profilePatch(esm, mm._state, bindings, s.lookup, classIds);
        if (first.kind !== 'write') throw new Error('refused');
        mm._state = { ...mm._state, ...first.patch, simEnabled: true };
        s.lookup[s.m1Id]._state = { simStateAttributes: JSON.stringify({ v: 1, attrs: [
            { name: 'coins', metaclass: null, space: 'semantic', domain: { kind: 'range', min: 0, max: 3 }, initial: '0' },
            { name: 'paid', metaclass: null, space: 'semantic', domain: { kind: 'boolean' }, equation: 'model.[coins] >= 2' },
        ] }) };
        start(s);
        let last = '';
        for (const e of ['push', 'coin', 'push', 'coin', 'push', 'push', 'coin', 'coin', 'coin', 'coin']) last = pressInput(s.m1Id, eventId(s, e), undefined, s.lookup, e).lastStep ?? '';
        check('control: DemoESM step 10 reads «coin: tc (locked → locked) halted the run»', last === 'coin: tc (locked → locked) halted the run', last);
        note('control bag keys', Object.keys(mm._state).filter(k => k.startsWith('sim')).sort());
    }

    // B: the system ESM profile, off a Terminal.
    console.log('== B: system ESM profile, off is a Terminal');
    const b = await loadEsm();
    rewrite(b);
    configure(b);
    start(b);
    const rowsB = runEsm('B', b);
    check('B: step 6 has its input off (Terminated)', rowsB[5].kind === 'input off', JSON.stringify(rowsB[5]));
    check('B: step 5 fires into off, level 3, Terminated', rowsB[4].kind === 'fired' && rowsB[4].level === 3 && rowsB[4].status === 'Terminated', JSON.stringify(rowsB[4]));

    // T negative control: simActivityFinal in the bag under the system ESM profile is dropped by runBag.
    console.log('== T negative control: simActivityFinal under the system ESM profile');
    {
        const s = await loadEsm();
        rewrite(s);
        configure(s, { simActivityFinal: 'TERMINAL' });
        const kept = 'simActivityFinal' in runBag(s.lookup[s.mmId]._state, s.lookup);
        check('runBag drops simActivityFinal under the system ESM profile (off there: R-SIM-78)', !kept);
        const run = start(s);
        note('net.activityFinal under system ESM', run.net.activityFinal === null ? 'null' : [...run.net.activityFinal]);
    }

    // T: a user profile = ESM + activityFinal edit, bound to the class of off.
    console.log('== T: user profile ESM + activityFinal (edit), bound to Terminal');
    const esm = systemProfile('extendedStateMachine')!;
    const userT: SimProfile = { ...esm, id: 'esm-halting', name: 'ESM with activity final', system: false, basedOn: 'extendedStateMachine', modes: { ...esm.modes, activityFinal: { mode: 'edit' } } };
    const t = await loadEsm();
    rewrite(t);
    configure(t, { simActivityFinal: 'TERMINAL' }, userT);
    const sp = storedProfile(t.lookup[t.mmId]._state);
    note('T stored profile', { id: sp.profile.id, custom: sp.custom, readable: sp.readable, activityFinal: sp.profile.modes.activityFinal });
    const runT = start(t);
    note('T net.activityFinal', runT.net.activityFinal === null ? 'null' : [...(runT.net.activityFinal ?? [])].map(p => t.lookup[p]?.name));
    const rowsT = runEsm('T', t);
    // Two tokens (M2 of the dcn discovery: several Initial instances are several tokens; singleToken is enforced nowhere):
    // off and locked marked together. A Terminal does not end the run, an activity final does (R-SIM-27, R-SIM-53).
    {
        const two = (net: SimRun['net'], s: Scene): SimState => ({ ...net.initial, marking: new Map([[OFF(s), 1], [objByName(s, 'locked'), 1]]) });
        const runB = start(b);
        const tB = terminated(runB.net, two(runB.net, b));
        const tT = terminated(runT.net, two(runT.net, t));
        note('two tokens {off, locked}: terminated', { B: tB, T: tT });
        check('two tokens: off as Terminal does not end the run (B), off as activity final does (T)', tB === false && tT === true);
        start(t);
    }
    check('T: step 5 fires into off, level 3, Terminated (as B: under singleToken an activity final adds nothing to a Terminal)',
        rowsT[4].kind === 'fired' && rowsT[4].level === 3 && rowsT[4].status === 'Terminated', JSON.stringify(rowsT[4]));
    check('T: step 6 has its input off (Terminated)', rowsT[5].kind === 'input off', JSON.stringify(rowsT[5]));

    // H1: the halting place emulated by a nucleus.
    console.log('== H1: emulated halting role on off (refuse, σ kept)');
    const h = await loadEsm();
    rewrite(h);
    configure(h);
    const halting = new Set([OFF(h)]);
    start(h, r => ({ ...r, nucleus: haltingNucleus(petriNucleus(r.net), halting) }));
    const rowsH = runEsm('H1', h);
    const runH = getSimRun(h.m1Id)!;
    check('H1: step 5 is halted, level 2 kept, unlocked marked, status Halted', rowsH[4].kind === 'halted' && rowsH[4].level === 2 && rowsH[4].marking === 'unlocked' && rowsH[4].status === 'Halted', JSON.stringify(rowsH[4]));
    check('H1 and DCN stop at the same step with the same kind and level', dcnStop === 5 && dcnRows[4].kind === rowsH[4].kind && dcnRows[4].level === rowsH[4].level);
    check('T and DCN diverge at step 5 (kind fired vs halted, level 3 vs 2)', rowsT[4].kind !== dcnRows[4].kind && rowsT[4].level !== dcnRows[4].level);
    check('H1: step 6 has its input off (Halted until Reset)', rowsH[5].kind === 'input off', JSON.stringify(rowsH[5]));
    note('H1 run.halt', runH.halt);
    const msg = haltMessage(runH.halt as HaltReason, h.lookup);
    note('H1 haltMessage for the unknown kind', msg === undefined ? 'undefined' : msg);
    check('haltMessage has no line for a kind it does not know (a new kind needs its case)', msg === undefined);
    // Replay and step back on the halted record.
    const n = runH.trace!.length;
    const replayOk = Array.from({ length: n + 1 }, (_, k) => configAt(runH, k)).every(c => c !== null);
    note('H1 trace kinds', runH.trace!.map((x: any) => x.kind));
    check('H1: configAt replays every step of the halted record through the run nucleus', replayOk);
    const back = simStepBack(h.m1Id);
    const afterBack = getSimRun(h.m1Id)!;
    note('H1 step back', { result: typeof back === 'object' ? back : String(back), halt: afterBack.halt ?? null, status: runStatus(afterBack), trace: afterBack.trace!.length });
    check('H1: step back drops the halt with its step (status Running)', (afterBack.halt ?? null) === null && runStatus(afterBack) === 'Running');

    // K: runSignature over an edit of a model object (a variable instance would be one).
    console.log('== K: runSignature');
    {
        const s = await loadEsm();
        rewrite(s);
        configure(s);
        const sig0 = runSignature(s.lookup, s.m1Id, s.mmId);
        setSlot(s, 'tc', 'guard', ['model.[level] + 1 <= 0']);
        const sig1 = runSignature(s.lookup, s.m1Id, s.mmId);
        check('K: a slot edit of a model object moves runSignature', sig0 !== sig1);
        const own = s.lookup[s.m1Id]._state;
        s.lookup[s.m1Id]._state = { ...own, simStateAttributes: JSON.stringify({ v: 1, attrs: [{ ...LEVEL[0], initial: '1' }] }) };
        const sig2 = runSignature(s.lookup, s.m1Id, s.mmId);
        check('K: an edit of a model global (R-SIM-94) moves runSignature', sig1 !== sig2);
        s.lookup[s.m1Id]._state = { ...s.lookup[s.m1Id]._state, ontoBindings: '[]' };
        check('K: a non-sim key of the model bag (ontoBindings) does not move runSignature', runSignature(s.lookup, s.m1Id, s.mmId) === sig2);
    }

    // P: a stored user profile missing one role's mode.
    console.log('== P: profile codec and a new RoleId');
    {
        const json = JSON.parse(encodeProfile(userT));
        check('P: the user profile round-trips', decodeProfile(JSON.stringify(json)) !== null);
        delete json.modes.activityFinal;
        const dec = decodeProfile(JSON.stringify(json));
        note('P: decode with one control-flow role missing', dec === null ? 'null' : 'decoded');
        check('P: a user profile missing a non-dcn role does not decode (a new RoleId needs a fill-in)', dec === null);
        const sp2 = storedProfile({ [PROFILE_KEY]: JSON.stringify(json) });
        note('P: storedProfile on it', { custom: sp2.custom, readable: sp2.readable });
        check('P: a system profile is stored as its id', encodeProfile(esm) === 'extendedStateMachine');
    }

    console.log(failures === 0 ? 'ALL GREEN' : `${failures} FAILED`);
    process.exitCode = failures === 0 ? 0 : 1;
}

void main();
