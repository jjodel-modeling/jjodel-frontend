/**
 * dcn-esm-target-probe (P-2026-11-30-2135, slice e3 of dcn_to_esm): the target metamodel GeneratedESM and the ranged
 * drone copy, node only, in the form of sim-dcn-halting.ts.
 *
 * (a) The empty GeneratedESM (generated-esm-fixture.ts): every class and feature of the shape present; the panel's
 *     Apply writes, no overlap; the bag binds every role the ESM profile needs plus halting and the three variable
 *     roles, `runBag` keeps them, the summary is Checkable with nothing missing and no choice; a second Apply on the
 *     final bag (the overlap check of R-SIM-16 over the explicit roles too) writes nothing but `simProfile`, no overlap.
 * (b) A hand-built model: one EsmModel holding two machines, two events (go, flip), two variables (x 0..3 = 0,
 *     flag boolean = false). Machine A: a_idle (Initial) --go [x < 3] / x := x + 1--> a_busy --go / x := x + 1-->
 *     a_stop (Halting). Machine B: b_off (Initial) --flip / flag := not flag--> b_on --flip / flag := not flag--> b_off.
 *     `modelGlobals` reads x and flag; Reset gives no defect; the path go, flip, flip fires three steps, one firing
 *     each (Interleave, R-SIM-7); the fourth press, go, is halted `{ kind: 'halting', place: a_stop }`, x and the
 *     marking kept, status Halted (R-SIM-149). A measure, not a check: an enumeration variable with the planner's
 *     initial text `"OK"` (R-DCN-60, report Q6) as `modelGlobals` reads it.
 * (c) The planner on the ranged drone (dcn-drone-ranged-fixture.ts): no defect; Mode 6 states, 11 transitions; Alert
 *     4 states, 0 transitions; four sensor machines of one state and two self-loops; 12 variables (e1 log entry).
 *     Control: the plain drone gives the six `no-range` defects of the e1 entry.
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/dcn-esm-target-probe.ts
 */
import {
    collectModelObjectIds, defectsLine, makeNetModelView, pressInput, runBag, runStatus, startRun,
} from '../../src/components/editor-v2/sim/simBridge.ts';
import type { ContextBuilder } from '../../src/components/editor-v2/sim/simBridge.ts';
import { getSimRun, simReset } from '../../src/components/editor-v2/sim/simRunState.ts';
import { profileBindings, profilePatch, profileSummary, missingEngineRoles, PROFILE_KEY } from '../../src/components/editor-v2/sim/simRoleStatus.ts';
import { sketchOfMetamodel } from '../../src/components/editor-v2/sim/metamodelSketch.ts';
import { systemProfile } from '../../src/model/simulation/simProfiles.ts';
import { eventAlphabet, netStcFromRoles } from '../../src/model/simulation/netCompile.ts';
import type { SimState } from '../../src/model/simulation/netTypes.ts';
import { modelGlobals } from '../../src/model/simulation/variableDomain.ts';
import { planDcnToEsm } from '../../src/model/dcn/dcnToEsm.ts';
import {
    addObject, buildGeneratedEsm, explicitRoles, GENERATED_ESM, GENERATED_ESM_SHAPE, setAttr, setRefs,
} from './generated-esm-fixture.ts';
import type { EsmScene } from './generated-esm-fixture.ts';
import { loadDrone, loadRangedDrone, plannerInput } from './dcn-drone-ranged-fixture.ts';

let failures = 0;
const check = (label: string, ok: boolean, detail = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};
const note = (label: string, d: unknown): void => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);

/** The roles the system ESM profile binds through Apply on DemoESM (sim-dcn-halting.ts), plus the explicit four. */
const NEEDED_ROLES: Record<string, string> = {
    simNode: 'State', simInitial: 'Initial', simTerminal: 'Terminal', simTransition: 'Transition',
    simOwnedTransitions: 'State.transitions', simNextState: 'Transition.nextState', simTrigger: 'Transition.event',
    simGuard: 'Transition.guard', simAction: 'Transition.effect', simEntry: 'State.entry',
    simHalting: 'Halting', simVariable: 'Variable', simVariableDomain: 'Variable.domain', simVariableInitial: 'Variable.initial',
};

function nameOfElement(s: EsmScene, id: unknown): string {
    if (typeof id !== 'string') return String(id);
    const d = s.lookup[id];
    if (!d) return id;
    return d.className === 'DClass' ? d.name : `${s.lookup[d.father]?.name}.${d.name}`;
}

function recordOf(s: EsmScene): ContextBuilder {
    return () => {
        const h: Record<string, any> = {};
        for (const id of collectModelObjectIds(s.lookup, s.m1Id)) h[id] = { id, __type: 'Object', name: s.lookup[id]?.name ?? id };
        const rec: Record<string, any> = { instances: Object.values(h), classes: [] };
        for (const x of Object.values(h)) rec[x.name] = x;
        return rec;
    };
}

// ── (a) ─────────────────────────────────────────────────────────────────────────────────────────

async function partA(): Promise<void> {
    console.log('== (a) the empty GeneratedESM');
    const s = await buildGeneratedEsm();
    const mm = s.lookup[s.mmId];
    note('(a) metamodel', { name: mm.name, model: s.lookup[s.m1Id].name, objects: collectModelObjectIds(s.lookup, s.m1Id).length });
    const shape: Record<string, string[]> = {};
    for (const c of s.lookup[mm.packages[0]].classes) {
        const d = s.lookup[c];
        const sup = (d.extends ?? []).map((x: string) => s.lookup[x].name);
        shape[d.name + (sup.length ? ` extends ${sup.join(',')}` : '')] = [...d.attributes, ...d.references].map((f: string) => {
            const x = s.lookup[f];
            const type = x.className === 'DAttribute' ? String(x.type).replace('Pointer_', '') : s.lookup[x.type]?.name;
            return `${x.name}: ${type}[${x.lowerBound}..${x.upperBound === -1 ? '*' : x.upperBound}]${x.composition ? ' comp' : ''}`;
        });
    }
    note('(a) classes', shape);
    const owned = (cls: string) => [...s.lookup[s.classes[cls]].attributes, ...s.lookup[s.classes[cls]].references].map((f: string) => s.lookup[f].name);
    check('(a) every class and owned feature of the shape, nothing else', mm.name === GENERATED_ESM
        && Object.keys(s.classes).sort().join() === Object.keys(GENERATED_ESM_SHAPE).sort().join()
        && Object.entries(GENERATED_ESM_SHAPE).every(([c, fs]) => owned(c).join() === fs.join()));
    check('(a) Halting extends State; Machine.states, EsmModel.* compositions', s.lookup[s.classes.Halting].extends.join() === s.classes.State
        && ['Machine.states', 'EsmModel.machines', 'EsmModel.events', 'EsmModel.variables'].every(k => s.lookup[s.features[k]].composition === true));
    check('(a) the panel Apply writes, no overlap', s.apply?.kind === 'write' && s.apply.overlap === null, JSON.stringify(s.apply?.overlap ?? null));

    const bag = mm._state;
    const bound: Record<string, string> = {};
    for (const [k, v] of Object.entries(bag)) if (k.startsWith('sim') && k !== PROFILE_KEY && typeof v === 'string') bound[k] = nameOfElement(s, v);
    note('(a) bag roles', bound);
    note('(a) explicit roles', Object.fromEntries(Object.entries(explicitRoles(s)).map(([k, v]) => [k, nameOfElement(s, v)])));
    const wrong = Object.entries(NEEDED_ROLES).filter(([k, v]) => bound[k] !== v);
    check('(a) every needed role bound to its element', wrong.length === 0, JSON.stringify(wrong));
    const rb = runBag(bag, s.lookup);
    const dropped = Object.keys(NEEDED_ROLES).filter(k => rb[k] !== bag[k]);
    check('(a) runBag keeps every bound role under the ESM profile', dropped.length === 0, JSON.stringify(dropped));
    check('(a) no engine role missing', missingEngineRoles(rb as any).length === 0, JSON.stringify(missingEngineRoles(rb as any)));

    const esm = systemProfile('extendedStateMachine')!;
    const sketch = sketchOfMetamodel(s.lookup, s.mmId);
    const bindings = profileBindings(esm, sketch, bag)!;
    const sum = profileSummary(esm, bag, bindings, null, sketch);
    note('(a) summary', { status: sum.status, missing: sum.missing, choices: sum.choices, kept: sum.kept, setButOff: sum.setButOff, proposals: sum.proposals.length, pending: sum.pending });
    check('(a) summary Checkable, nothing missing, no choice, nothing set but off, nothing pending', sum.status === 'checkable'
        && sum.missing.length === 0 && sum.choices.length === 0 && sum.setButOff.length === 0 && !sum.pending);
    const classIds = Object.keys(s.lookup).filter(id => s.lookup[id]?.className === 'DClass' && !s.lookup[id].abstract);
    const again = profilePatch(esm, bag, bindings, s.lookup, classIds);
    check('(a) Apply on the final bag: write, only simProfile, no overlap', again.kind === 'write' && again.overlap === null
        && Object.keys(again.patch).join() === PROFILE_KEY, JSON.stringify(again));
    const g = modelGlobals(s.lookup, s.m1Id, bag);
    check('(a) modelGlobals on the empty model: no declaration, no defect', g.decls.length === 0 && g.defects.length === 0, JSON.stringify(g));
}

// ── (b) ─────────────────────────────────────────────────────────────────────────────────────────

interface Built { s: EsmScene; ids: Record<string, string> }

async function buildTwoMachines(): Promise<Built> {
    const s = await buildGeneratedEsm();
    const ids: Record<string, string> = {};
    const root = ids.esm = addObject(s, 'EsmModel', 'esm');
    for (const e of ['go', 'flip']) ids[e] = addObject(s, 'Event', e, [root, 'events']);
    const variable = (name: string, domain: string, initial: string, object: string, feature: string) => {
        const v = ids[name] = addObject(s, 'Variable', name, [root, 'variables']);
        setAttr(s, v, 'domain', [domain]);
        setAttr(s, v, 'initial', [initial]);
        setAttr(s, v, 'object', [object]);
        setAttr(s, v, 'feature', [feature]);
    };
    variable('x', '0..3', '0', 'a', 'x');
    variable('flag', 'boolean', 'false', 'b', 'flag');
    const machine = (name: string, object: string, viewpoint: string) => {
        const m = ids[name] = addObject(s, 'Machine', name, [root, 'machines']);
        setAttr(s, m, 'object', [object]);
        setAttr(s, m, 'viewpoint', [viewpoint]);
        return m;
    };
    const state = (m: string, cls: string, name: string, classes: string) => {
        const x = ids[name] = addObject(s, cls, name, [m, 'states']);
        setAttr(s, x, 'classes', [classes]);
        return x;
    };
    const transition = (from: string, name: string, to: string, event: string, guard: string | null, effect: string[]) => {
        const t = ids[name] = addObject(s, 'Transition', name, [ids[from], 'transitions']);
        setRefs(s, t, 'nextState', [ids[to]]);
        setRefs(s, t, 'event', [ids[event]]);
        if (guard !== null) setAttr(s, t, 'guard', [guard]);
        setAttr(s, t, 'effect', effect);
        setAttr(s, t, 'dcnEntry', [`dcn-${name}`]);
    };
    const A = machine('a_Mode', 'a', 'Mode');
    state(A, 'Initial', 'a_idle', 'Idle');
    state(A, 'State', 'a_busy', 'Busy');
    const stop = state(A, 'Halting', 'a_stop', '');
    setAttr(s, stop, 'reason', ['unclassified']);
    const B = machine('b_Light', 'b', 'Light');
    state(B, 'Initial', 'b_off', 'Off');
    state(B, 'State', 'b_on', 'On');
    transition('a_idle', 't_go1', 'a_busy', 'go', 'model.[x] < 3', ['model.[x] := model.[x] + 1']);
    transition('a_busy', 't_go2', 'a_stop', 'go', null, ['model.[x] := model.[x] + 1']);
    transition('b_off', 't_on', 'b_on', 'flip', null, ['model.[flag] := not model.[flag]']);
    transition('b_on', 't_off', 'b_off', 'flip', null, ['model.[flag] := not model.[flag]']);
    return { s, ids };
}

function eventId(s: EsmScene, label: string): string {
    const stc = netStcFromRoles(runBag(s.lookup[s.mmId]._state, s.lookup))!;
    const hit = eventAlphabet(stc, makeNetModelView(s.lookup, stc.eventIdentifier), collectModelObjectIds(s.lookup, s.m1Id)).find(e => e.label === label);
    if (!hit) throw new Error(`no event ${label}`);
    return hit.id;
}
const marked = (s: EsmScene, st: SimState): string => [...st.marking].filter(([, k]) => k !== 0).map(([p]) => s.lookup[p]?.name ?? p).sort().join(',');
const globalsOf = (s: EsmScene, st: SimState) => ({ x: st.attrs.get(s.m1Id)?.get('x'), flag: st.attrs.get(s.m1Id)?.get('flag') });

async function partB(): Promise<void> {
    console.log('== (b) two machines, two variables, one halting state');
    const { s, ids } = await buildTwoMachines();
    note('(b) objects', collectModelObjectIds(s.lookup, s.m1Id).map(id => `${s.lookup[id].name}:${s.lookup[s.lookup[id].instanceof].name}`).join(' '));
    const g = modelGlobals(s.lookup, s.m1Id, s.lookup[s.mmId]._state);
    note('(b) modelGlobals', g);
    const x = g.decls.find(d => d.name === 'x');
    const flag = g.decls.find(d => d.name === 'flag');
    check('(b) modelGlobals reads x 0..3 = 0 and flag boolean = false, named by the instances, no defect',
        g.defects.length === 0 && g.decls.length === 2 && x?.domain?.kind === 'range' && (x.domain as any).min === 0 && (x.domain as any).max === 3
        && x.initial === 0 && x.variable === ids.x && flag?.domain?.kind === 'boolean' && flag.initial === false && flag.variable === ids.flag);

    const r = startRun(s.lookup, s.m1Id, s.mmId, s.projectId, recordOf(s), 12345);
    if (r.kind !== 'started') { check('(b) the run starts', false, JSON.stringify(r)); return; }
    simReset(s.m1Id, r.run);
    const defects = defectsLine(r.run.net, s.lookup, r.compileDefects);
    const run0 = getSimRun(s.m1Id)!;
    note('(b) Reset', { defects, halting: [...(r.run.net.halting ?? [])].map(p => s.lookup[p]?.name), marking: marked(s, run0.config.state), globals: globalsOf(s, run0.config.state), status: runStatus(run0) });
    check('(b) Reset: no defect, a_idle and b_off marked, x 0, flag false, a_stop the one halting place', defects === null
        && marked(s, run0.config.state) === 'a_idle,b_off' && globalsOf(s, run0.config.state).x === 0 && globalsOf(s, run0.config.state).flag === false
        && [...(r.run.net.halting ?? [])].join() === ids.a_stop, String(defects));

    const rows: Array<{ step: number; event: string; kind: string; moved: number; marking: string; x: unknown; flag: unknown; status: string; line: string }> = [];
    for (const [i, e] of ['go', 'flip', 'flip', 'go'].entries()) {
        const before = getSimRun(s.m1Id)!;
        const n0 = before.trace?.length ?? 0;
        const m0 = new Set(marked(s, before.config.state).split(','));
        const p = pressInput(s.m1Id, eventId(s, e), undefined, s.lookup, e);
        const run = getSimRun(s.m1Id)!;
        const committed = (run.trace?.length ?? 0) > n0;
        const m1 = marked(s, run.config.state);
        rows.push({
            step: i + 1, event: e, kind: committed ? run.trace![run.trace!.length - 1].kind : 'not committed',
            moved: m1.split(',').filter(p2 => !m0.has(p2)).length, marking: m1, ...globalsOf(s, run.config.state), status: runStatus(run), line: p.lastStep ?? '',
        });
    }
    for (const row of rows) note(`(b) step ${row.step}`, row);
    check('(b) steps 1-3 fire one machine each: a_busy,b_off x1; a_busy,b_on flag true; a_busy,b_off flag false',
        rows.slice(0, 3).every(r2 => r2.kind === 'fired' && r2.moved === 1)
        && rows[0].marking === 'a_busy,b_off' && rows[0].x === 1 && rows[0].flag === false
        && rows[1].marking === 'a_busy,b_on' && rows[1].flag === true
        && rows[2].marking === 'a_busy,b_off' && rows[2].flag === false && rows[2].x === 1, JSON.stringify(rows.slice(0, 3)));
    const runH = getSimRun(s.m1Id)!;
    check('(b) step 4 (go into a_stop) is halted: σ kept (a_busy,b_off, x 1), status Halted', rows[3].kind === 'halted'
        && rows[3].marking === 'a_busy,b_off' && rows[3].x === 1 && rows[3].flag === false && rows[3].status === 'Halted', JSON.stringify(rows[3]));
    check('(b) run.halt is { kind: halting, place: a_stop }', runH.halt?.kind === 'halting' && (runH.halt as any).place === ids.a_stop, JSON.stringify(runH.halt));

    // R-DCN-60 / report Q6: how R-SIM-148 reads the planner's enumeration initial `"OK"`. A measure, not a gate.
    const v = addObject(s, 'Variable', 'temp_status', [ids.esm, 'variables']);
    setAttr(s, v, 'domain', ['{OK, Fault, Calibrating}']);
    setAttr(s, v, 'initial', ['"OK"']);
    const ge = modelGlobals(s.lookup, s.m1Id, s.lookup[s.mmId]._state);
    note('(b) enum variable temp_status {OK, Fault, Calibrating} = "OK"', { decl: ge.decls.find(d => d.name === 'temp_status') ?? null, defects: ge.defects });
}

// ── (c) ─────────────────────────────────────────────────────────────────────────────────────────

async function partC(): Promise<void> {
    console.log('== (c) the planner on the ranged drone');
    const plain = await loadDrone();
    const pin = plannerInput(plain);
    if (!pin) { check('(c) control: the plain drone has a DCN binding', false); return; }
    const pp = planDcnToEsm(pin);
    const noRange = pp.defects.filter(d => d.code === 'no-range').map(d => `${d.object}.${d.feature}`).sort();
    note('(c) control: plain drone defects', pp.defects.map(d => `${d.code} ${d.object}.${d.feature}`));
    check('(c) control: the plain drone gives the six no-range defects', pp.defects.length === 6
        && noRange.join() === ['dji.distance', 'dji.power', 'dji.speed', 'rain.intensity', 'temp.value', 'wind.speed'].join(), JSON.stringify(noRange));

    const { written, input } = await loadRangedDrone();
    note('(c) ranges written', Object.keys(written));
    if (!input) { check('(c) the ranged drone has a DCN binding', false); return; }
    const t0 = Date.now();
    const plan = planDcnToEsm(input);
    note('(c) plan time ms', Date.now() - t0);
    note('(c) defects', plan.defects);
    for (const m of plan.machines) {
        note(`(c) machine ${m.name}`, {
            object: m.object, viewpoint: m.viewpoint, initial: m.initial, pruned: m.pruned,
            states: m.states.map(x => (x.halting ? `${x.name}(${x.halting})` : x.name)),
            transitions: m.transitions.map(t => `${t.from} --${t.element}--> ${t.to}`),
        });
    }
    note('(c) variables', plan.variables.map(v => `${v.name}: ${v.domain} = ${v.initial}`));
    note('(c) events', plan.events.map(e => `${e.name}:${e.kind}`));
    check('(c) no defect', plan.defects.length === 0);
    const mode = plan.machines.find(m => m.name === 'dji_Mode');
    const alert = plan.machines.find(m => m.name === 'wau1_Alert');
    check('(c) Mode: 6 states, 11 transitions, initial Charging', mode?.states.length === 6 && mode.transitions.length === 11 && mode.initial === 'Charging');
    check('(c) Alert: 4 states, 0 transitions, initial Safe', alert?.states.length === 4 && alert.transitions.length === 0 && alert.initial === 'Safe');
    const sensors = plan.machines.filter(m => m.viewpoint === null);
    check('(c) four sensor machines, one state, two self-loops each', sensors.length === 4
        && sensors.every(m => m.states.length === 1 && m.transitions.length === 2 && m.transitions.every(t => t.from === t.to)),
        sensors.map(m => m.name).join());
    check('(c) 12 variables', plan.variables.length === 12, String(plan.variables.length));
    check('(c) machines 6 in all, the shape GeneratedESM holds: every halting reason unclassified or ambiguous',
        plan.machines.length === 6 && plan.machines.every(m => m.states.every(x => x.halting === null || x.halting === 'unclassified' || x.halting === 'ambiguous')));
}

async function main(): Promise<void> {
    try {
        await partA();
        await partB();
        await partC();
    } catch (e: any) {
        failures++;
        console.log(`FAIL  exception  ${e?.stack ?? String(e)}`);
    }
    console.log(failures === 0 ? 'ALL GREEN' : `${failures} FAILED`);
    process.exitCode = failures === 0 ? 0 : 1;
}

void main();
