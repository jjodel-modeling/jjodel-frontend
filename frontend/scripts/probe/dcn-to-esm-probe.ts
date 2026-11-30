/**
 * dcn-to-esm-probe (P-2026-11-30-2200, slice e4 of dcn_to_esm): `dcn_to_esm.jjtl` run on the ranged drone
 * (dcn-drone-ranged-fixture.ts) with the host builtins of `dcnToEsmBuiltins`, node only, no browser.
 *
 * The source is the drone model as ProjectEditor's `serializeSourceObject` hands it to the executor; the target
 * metamodel is GeneratedESM (generated-esm-fixture.ts) as the executor's plain descriptor. MEAS:
 *   - counts equal the plan: machines, the states of each (kind Initial / State / Halting), 11 Mode transitions,
 *     12 variables, 12 events; every nextState a state of its own machine, every event a placed Event;
 *   - every guard strict-parses, every effect parses in plain mode, no `self` left;
 *   - the trace: one link per generated element, each from a DCN element;
 *   - the generated model written into GeneratedESM conforms (structural check on the raw idlookup) and compiles in
 *     the ESM profile with no defect; Reset gives Mode in Charging and Alert in Safe;
 *   - one Tick after Reset (step 1 of dcn-drone-run.ts) on the DCN nucleus and `tick` on the ESM one give the same
 *     classification and the same battery.
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/dcn-to-esm-probe.ts
 * Env:  DCN_FILE        the drone export (dcn-drone-ranged-fixture.ts)
 *       E4_PLAN_CACHE   a JSON file to read the plan from, or write it to (iteration only)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import {
    collectModelObjectIds, defectsLine, makeNetModelView, pressInput, runBag, runStatus, startRun,
} from '../../src/components/editor-v2/sim/simBridge.ts';
import type { ContextBuilder } from '../../src/components/editor-v2/sim/simBridge.ts';
import { getSimDcnNode, getSimRun, simReset } from '../../src/components/editor-v2/sim/simRunState.ts';
import { serializeFeatureValues } from '../../src/components/project/jjtlSourceValues.ts';
import { JjtlLexer } from '../../src/jjtl/lexer/lexer.ts';
import { JjtlParser } from '../../src/jjtl/parser/parser.ts';
import { JjtlExecutor } from '../../src/jjtl/executor/executor.ts';
import { parseAction, parseExpressionStrict } from '../../src/jjel/parser/index.ts';
import { eventAlphabet, netStcFromRoles } from '../../src/model/simulation/netCompile.ts';
import type { SimState } from '../../src/model/simulation/netTypes.ts';
import { modelGlobals } from '../../src/model/simulation/variableDomain.ts';
import { compileDcn } from '../../src/model/simulation/dcn/dcnCompile.ts';
import { planDcnToEsm } from '../../src/model/dcn/dcnToEsm.ts';
import type { EsmPlan } from '../../src/model/dcn/dcnToEsm.ts';
import { dcnToEsmBuiltins } from '../../src/model/dcn/dcnToEsmBuiltins.ts';
import { addObject, buildGeneratedEsm, setAttr, setRefs } from './generated-esm-fixture.ts';
import type { EsmScene } from './generated-esm-fixture.ts';
import { loadRangedDrone } from './dcn-drone-ranged-fixture.ts';
import type { DroneScene } from './dcn-drone-ranged-fixture.ts';

const JJTL = new URL('./dcn_to_esm.jjtl', import.meta.url);

let failures = 0;
const check = (label: string, ok: boolean, detail = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};
const note = (label: string, d: unknown): void => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);

/** The source model as ProjectEditor `serializeSourceObject` hands it to the executor. */
function sourceOf(s: DroneScene): any[] {
    const L = s.lookup;
    const wrapIfRef = (val: any): any => {
        if (typeof val === 'string' && val.startsWith('Pointer')) {
            if (L[val]?.className === 'DEnumLiteral') return L[val].name;
            return { __ref: val };
        }
        return val;
    };
    return collectModelObjectIds(L, s.m1Id).map(id => {
        const d = L[id];
        const className = L[d.instanceof]?.name ?? d.name;
        const r: Record<string, any> = { id, name: d.name, className, __type: className };
        for (const v of d.features ?? []) {
            const slot = L[v];
            if (!slot?.name) continue;
            const decl = L[slot.instanceof];
            r[slot.name] = serializeFeatureValues(slot.values, decl?.upperBound, wrapIfRef, decl?.unique);
        }
        const f = L[d.father];
        if (f?.className === 'DValue' && f.father) r._containerId = String(f.father);
        return r;
    });
}

/**
 * GeneratedESM as the executor's plain target-metamodel descriptor. `allAttributes` and `allReferences` carry the
 * inherited features too, as an LClass proxy's accessors do: the executor reads them first, so `Initial.transitions`
 * is a containment.
 */
function targetMetamodelOf(e: EsmScene): any {
    const L = e.lookup;
    const typeName = (t: unknown) => (typeof t === 'string' ? L[t]?.name ?? t.replace(/^Pointer_/, '') : undefined);
    const supers = (c: string): string[] => [c, ...(L[c].extends ?? []).flatMap(supers)];
    const attr = (f: string) => ({ name: L[f].name, type: { name: typeName(L[f].type) }, upperBound: L[f].upperBound });
    const ref = (f: string) => ({ ...attr(f), composition: !!L[f].composition });
    return {
        classes: Object.values(e.classes).map(c => {
            const d = L[c];
            const all = supers(c);
            return {
                className: 'DClass', name: d.name, isAbstract: !!d.abstract,
                attributes: d.attributes.map(attr), references: d.references.map(ref),
                allAttributes: all.flatMap(x => L[x].attributes.map(attr)), allReferences: all.flatMap(x => L[x].references.map(ref)),
                extends: (d.extends ?? []).map((x: string) => L[x].name),
            };
        }),
    };
}

// ── the generated model, read off the executor's target objects ─────────────────────────────────

type T = Record<string, any>;

/** The targets a reference value holds: a target, a list, or a realized call (`__ref_result`, `targets`). */
function targetsOf(v: any): T[] {
    if (v === null || v === undefined) return [];
    if (Array.isArray(v)) return v.flatMap(targetsOf);
    if (typeof v === 'object' && v.__ref_result !== undefined) return targetsOf(v.targets ?? v.__ref_result);
    if (typeof v === 'object' && typeof v.__type === 'string') return [v];
    return [];
}
const listOf = (v: any): any[] => (v === null || v === undefined ? [] : Array.isArray(v) ? v : [v]);
const STATE_CLASSES = new Set(['State', 'Initial', 'Halting', 'Terminal']);

interface Generated {
    root: T;
    machines: Array<{ m: T; states: Array<{ s: T; transitions: T[] }> }>;
    events: T[];
    variables: T[];
}

function generatedOf(root: T): Generated {
    return {
        root,
        machines: targetsOf(root.machines).map(m => ({ m, states: targetsOf(m.states).map(s => ({ s, transitions: targetsOf(s.transitions) })) })),
        events: targetsOf(root.events),
        variables: targetsOf(root.variables),
    };
}
const stateName = (m: T, s: T): string => `${m.name}_${s.classes || 'none'}`;

/** The generated model written into a fresh GeneratedESM scene; target object to its id. */
async function materialize(g: Generated): Promise<{ e: EsmScene; ids: Map<T, string> }> {
    const e = await buildGeneratedEsm();
    const ids = new Map<T, string>();
    const root = addObject(e, 'EsmModel', 'esm');
    ids.set(g.root, root);
    for (const ev of g.events) ids.set(ev, addObject(e, 'Event', ev.name, [root, 'events']));
    for (const v of g.variables) {
        const id = addObject(e, 'Variable', v.name, [root, 'variables']);
        ids.set(v, id);
        for (const f of ['domain', 'initial', 'object', 'feature']) setAttr(e, id, f, listOf(v[f]));
    }
    let n = 0;
    for (const { m, states } of g.machines) {
        const mid = addObject(e, 'Machine', m.name, [root, 'machines']);
        ids.set(m, mid);
        setAttr(e, mid, 'object', listOf(m.object));
        setAttr(e, mid, 'viewpoint', listOf(m.viewpoint));
        for (const { s } of states) {
            const sid = addObject(e, s.__type, stateName(m, s), [mid, 'states']);
            ids.set(s, sid);
            setAttr(e, sid, 'classes', listOf(s.classes));
            if (s.__type === 'Halting') setAttr(e, sid, 'reason', listOf(s.reason));
        }
    }
    for (const { states } of g.machines) {
        for (const { s, transitions } of states) {
            for (const t of transitions) {
                const tid = addObject(e, 'Transition', `t${++n}`, [ids.get(s)!, 'transitions']);
                ids.set(t, tid);
                setAttr(e, tid, 'guard', listOf(t.guard));
                setAttr(e, tid, 'effect', listOf(t.effect));
                setAttr(e, tid, 'dcnEntry', listOf(t.dcnEntry));
                setRefs(e, tid, 'nextState', targetsOf(t.nextState).map(x => ids.get(x) ?? `<unplaced ${x.__type}>`));
                setRefs(e, tid, 'event', targetsOf(t.event).map(x => ids.get(x) ?? `<unplaced ${x.__type}>`));
            }
        }
    }
    return { e, ids };
}

/**
 * Conformance to GeneratedESM, structural, on the raw idlookup (the app's `validateConformance` reads L proxies,
 * which need the store): every object's class in the metamodel, every slot a feature of its class or a superclass,
 * every feature's multiplicity held, every reference to an object of the model whose class is the type or under it,
 * every object contained at most once, every Expression strict-parsing and every Action parsing in plain mode.
 */
function conformance(e: EsmScene): string[] {
    const L = e.lookup;
    const out: string[] = [];
    const objects = collectModelObjectIds(L, e.m1Id);
    const inModel = new Set(objects);
    const supers = (c: string): string[] => [c, ...(L[c].extends ?? []).flatMap(supers)];
    const owners = new Map<string, number>();
    for (const id of objects) {
        const d = L[id];
        const cls = L[d.instanceof];
        if (cls?.className !== 'DClass' || L[cls.father]?.father === undefined) { out.push(`${d.name}: no class`); continue; }
        const feats = new Set(supers(cls.id).flatMap(c => [...L[c].attributes, ...L[c].references]));
        for (const v of d.features) {
            const slot = L[v];
            const f = L[slot.instanceof];
            if (!feats.has(slot.instanceof)) { out.push(`${d.name}.${slot.name}: not a feature of ${cls.name}`); continue; }
            const vals = (slot.values ?? []).filter((x: unknown) => x !== null && x !== undefined && x !== '');
            const upper = f.upperBound === -1 ? Infinity : f.upperBound;
            if (vals.length < f.lowerBound || vals.length > upper) out.push(`${d.name}.${f.name}: ${vals.length} values, [${f.lowerBound}..${f.upperBound}]`);
            if (f.className === 'DReference') {
                for (const x of vals) {
                    if (!inModel.has(x)) { out.push(`${d.name}.${f.name}: dangling ${x}`); continue; }
                    if (!supers(L[x].instanceof).includes(f.type)) out.push(`${d.name}.${f.name}: ${L[x].name} is no ${L[f.type].name}`);
                    if (f.composition) owners.set(x, (owners.get(x) ?? 0) + 1);
                }
            } else if (f.type === 'Pointer_EXPRESSION') {
                for (const x of vals) if (parseExpressionStrict(String(x)).errors.length > 0) out.push(`${d.name}.${f.name}: does not strict-parse`);
            } else if (f.type === 'Pointer_ACTION') {
                for (const x of vals) if (parseAction(String(x)).errors.length > 0) out.push(`${d.name}.${f.name}: does not parse`);
            }
        }
    }
    for (const [x, k] of owners) if (k > 1) out.push(`${L[x].name}: contained ${k} times`);
    return out;
}

// ── the runs ────────────────────────────────────────────────────────────────────────────────────

function recordOf(lookup: Record<string, any>, m1Id: string): ContextBuilder {
    return () => {
        const h: Record<string, any> = {};
        for (const id of collectModelObjectIds(lookup, m1Id)) h[id] = { id, __type: 'Object', name: lookup[id]?.name ?? id };
        const rec: Record<string, any> = { instances: Object.values(h), classes: [] };
        for (const x of Object.values(h)) rec[x.name] = x;
        return rec;
    };
}
const marked = (e: EsmScene, st: SimState): string[] => [...st.marking].filter(([, k]) => k !== 0).map(([p]) => e.lookup[p]?.name ?? p).sort();
function esmEventId(e: EsmScene, label: string): string {
    const stc = netStcFromRoles(runBag(e.lookup[e.mmId]._state, e.lookup))!;
    const hit = eventAlphabet(stc, makeNetModelView(e.lookup, stc.eventIdentifier), collectModelObjectIds(e.lookup, e.m1Id)).find(x => x.label === label);
    if (!hit) throw new Error(`no event ${label}`);
    return hit.id;
}
/** The active classes of a DCN instance's viewpoint, `_`-joined as the generated state names them. */
function dcnClassOf(objectId: string, viewpoint: string): string {
    const vp = getSimDcnNode(objectId)?.viewpoints.find(v => v.name === viewpoint);
    return vp ? (vp.classes.filter(c => c.active).map(c => c.name).sort().join('_') || 'none') : '<no card>';
}
const dcnSlot = (objectId: string, name: string): unknown => getSimDcnNode(objectId)?.changedStatic.find(x => x.name === name)?.current ?? null;

async function main(): Promise<void> {
    const { scene, input } = await loadRangedDrone();
    if (!input) { check('the ranged drone has a DCN binding', false); return; }
    let t0 = Date.now();
    // E4_PLAN_CACHE: a JSON file the plan is read from when present and written to otherwise (iteration only; the
    // plan is plain data). Unset, the planner runs.
    const cache = process.env.E4_PLAN_CACHE;
    const plan: EsmPlan = cache && existsSync(cache) ? JSON.parse(readFileSync(cache, 'utf8')) : planDcnToEsm(input);
    if (cache && !existsSync(cache)) writeFileSync(cache, JSON.stringify(plan));
    note('plan time ms', `${Date.now() - t0}${cache ? ' (E4_PLAN_CACHE)' : ''}`);
    check('the plan has no defect', plan.defects.length === 0, JSON.stringify(plan.defects));
    const entryElements = new Map([...compileDcn(input.compile).entries.values()].map(x => [x.id, x.element] as const));
    const hostBuiltins = dcnToEsmBuiltins(plan, { entryElements });

    const esm0 = await buildGeneratedEsm();
    const tm = targetMetamodelOf(esm0);
    const text = readFileSync(JJTL, 'utf8');
    const lexed = new JjtlLexer(text).tokenize();
    const parsed = new JjtlParser(lexed.tokens, text).parse();
    const parseErrors = [...lexed.errors, ...parsed.errors].map(x => (typeof x === 'string' ? x : (x as any).message ?? JSON.stringify(x)));
    check('the .jjtl lexes and parses with no error', parseErrors.length === 0 && !!parsed.ast, JSON.stringify(parseErrors.slice(0, 5)));
    if (!parsed.ast) return;
    const source = sourceOf(scene);
    const sourceById = new Map(source.map(x => [x.id as string, x]));
    note('source objects', source.length);
    t0 = Date.now();
    const res = await new JjtlExecutor(parsed.ast, { hostBuiltins }).execute(source, tm);
    note('run', { ms: Date.now() - t0, success: res.success, errors: res.errors.slice(0, 10), warnings: res.warnings.slice(0, 10) });
    check('the run succeeds with no error and no warning', res.success && res.errors.length === 0 && res.warnings.length === 0);
    if (!res.success || !res.targetModel) return;

    // ── counts ──
    const roots = res.targetModel.roots;
    const g = generatedOf(roots[0]);
    check('one root, the EsmModel', roots.length === 1 && roots[0].__type === 'EsmModel', roots.map((r: T) => r.__type).join());
    const byMachine = Object.fromEntries(g.machines.map(({ m, states }) => [m.name, {
        states: states.map(({ s }) => `${s.__type}:${s.classes || 'none'}`), transitions: states.reduce((k, x) => k + x.transitions.length, 0),
    }]));
    note('machines', byMachine);
    const planShape = plan.machines.map(m => `${m.name}|${m.object}|${m.viewpoint}|${m.states.map(s => s.classes.join('_') || 'none').join(',')}|${m.transitions.length}`);
    const genShape = g.machines.map(({ m, states }) => `${m.name}|${m.object}|${m.viewpoint}|${states.map(({ s }) => s.classes || 'none').join(',')}|${states.reduce((k, x) => k + x.transitions.length, 0)}`);
    check('machines, their states and transition counts equal the plan, in order', genShape.join(';') === planShape.join(';'), JSON.stringify({ planShape, genShape }));
    const kinds = g.machines.flatMap(({ m, states }) => {
        const pm = plan.machines.find(x => x.name === m.name)!;
        return states.filter(({ s }) => {
            const ps = pm.states.find(x => (x.classes.join('_') || 'none') === (s.classes || 'none'))!;
            const want = ps.halting !== null ? 'Halting' : ps.name === pm.initial ? 'Initial' : 'State';
            return s.__type !== want || (want === 'Halting' && s.reason !== ps.halting);
        }).map(({ s }) => `${m.name}:${s.__type}:${s.classes}`);
    });
    check('every state is Initial for the planner initial, Halting with its reason, State otherwise', kinds.length === 0, kinds.join());
    const initials = g.machines.map(({ m, states }) => `${m.name}=${states.filter(({ s }) => s.__type === 'Initial').map(({ s }) => s.classes || 'none').join('+')}`);
    note('initial states', initials);
    check('one Initial per machine, the planner initial', g.machines.every(({ m, states }) => {
        const ini = states.filter(({ s }) => s.__type === 'Initial');
        return ini.length === 1 && (ini[0].s.classes || 'none') === plan.machines.find(x => x.name === m.name)!.initial;
    }), initials.join(' '));
    const mode = g.machines.find(x => x.m.name === 'dji_Mode');
    check('11 Mode transitions', mode?.states.reduce((k, x) => k + x.transitions.length, 0) === 11);
    check('12 variables equal the plan (name, domain, initial, object, feature)', g.variables.length === 12
        && g.variables.map(v => [v.name, v.domain, v.initial, v.object, v.feature].join('|')).join(';')
        === plan.variables.map(v => [v.name, v.domain, v.initial, v.object, v.feature].join('|')).join(';'));
    check('12 events equal the plan, one target each', g.events.length === 12 && new Set(g.events).size === 12
        && g.events.map(x => x.name).join() === plan.events.map(x => x.name).join(), g.events.map(x => x.name).join());

    // ── transitions: nextState, event, dcnEntry, guards and effects ──
    const all = g.machines.flatMap(({ m, states }) => states.flatMap(({ s, transitions }) => transitions.map(t => ({ m, s, t }))));
        const eventSet = new Set(g.events);
    const wiring = all.flatMap(({ m, s, t }) => {
        const pts = plan.machines.find(x => x.name === m.name)!.transitions.filter(x => x.entry === t.dcnEntry && x.from === (s.classes || 'none'));
        const next = targetsOf(t.nextState);
        const ev = targetsOf(t.event);
        const why: string[] = [];
        if (next.length !== 1 || !g.machines.find(x => x.m === m)!.states.some(x => x.s === next[0])) why.push(`nextState ${next.length}`);
        if (ev.length !== 1 || !eventSet.has(ev[0])) why.push(`event ${ev.length}`);
        const to = next[0]?.classes || 'none';
        if (!pts.some(pt => pt.to === to && pt.event === ev[0]?.name)) why.push(`no planned ${s.classes || 'none'} -> ${to} on ${ev[0]?.name} (${pts.map(x => `${x.from}->${x.to}`).join(' ')})`);
        return why.length ? [`${m.name}:${t.dcnEntry}: ${why.join(', ')}`] : [];
    });
    const pairs = (xs: string[]) => xs.sort().join();
    check('the (from, to, event, entry) of the transitions equal the plan\'s, per machine', g.machines.every(({ m, states }) => pairs(states.flatMap(({ s, transitions }) => transitions.map(t => `${s.classes || 'none'}>${targetsOf(t.nextState)[0]?.classes || 'none'}>${targetsOf(t.event)[0]?.name}>${t.dcnEntry}`)))
        === pairs(plan.machines.find(x => x.name === m.name)!.transitions.map(x => `${x.from}>${x.to}>${x.event}>${x.entry}`))));
    check('every transition: its planned entry, nextState a state of its own machine (the planned one), event a placed Event (the planned one)', wiring.length === 0, wiring.join());
    const badGuard = all.filter(({ t }) => typeof t.guard !== 'string' || parseExpressionStrict(t.guard).errors.length > 0).map(({ t }) => t.dcnEntry);
    const badEffect = all.filter(({ t }) => listOf(t.effect).some(x => typeof x !== 'string' || parseAction(x).errors.length > 0)).map(({ t }) => t.dcnEntry);
    check(`every guard strict-parses (${all.length})`, badGuard.length === 0, badGuard.join());
    check('every effect parses in plain mode', badEffect.length === 0 && all.every(({ t }) => listOf(t.effect).length > 0), badEffect.join());
    const selfLeft = all.filter(({ t }) => [t.guard, ...listOf(t.effect)].some(x => /\bself\b/.test(String(x)))).map(({ t }) => t.dcnEntry);
    check('no self left in a guard or an effect', selfLeft.length === 0, selfLeft.join());
    const untranslated = all.filter(({ m, t }) => {
        const pt = plan.machines.find(x => x.name === m.name)!.transitions.find(x => x.entry === t.dcnEntry)!;
        return /\bself\./.test(pt.guard) !== /model\.\[/.test(t.guard);
    }).map(({ t }) => t.dcnEntry);
    note('source guards with self. whose image reads no model.[...]', untranslated);
    const modeT = mode!.states.flatMap(x => x.transitions)[0];
    const sensor = g.machines.find(x => x.m.viewpoint === null)!;
    const sensorT = sensor.states[0].transitions[0];
    const pModeT = plan.machines.find(x => x.name === 'dji_Mode')!.transitions.find(x => x.entry === modeT.dcnEntry)!;
    const pSensorT = plan.machines.find(x => x.name === sensor.m.name)!.transitions.find(x => x.entry === sensorT.dcnEntry)!;
    note('Mode transition', { from: mode!.states.find(x => x.transitions.includes(modeT))!.s.classes, to: targetsOf(modeT.nextState)[0]?.classes, event: targetsOf(modeT.event)[0]?.name, entry: modeT.dcnEntry });
    note('Mode guard source', pModeT.guard);
    note('Mode guard generated', modeT.guard);
    note('Mode effect source', pModeT.effect);
    note('Mode effect generated', modeT.effect);
    note('sensor self-loop', { machine: sensor.m.name, state: sensor.states[0].s.classes || 'none', to: targetsOf(sensorT.nextState)[0]?.classes || 'none', event: targetsOf(sensorT.event)[0]?.name, entry: sensorT.dcnEntry });
    note('sensor guard source', pSensorT.guard);
    note('sensor guard generated', sensorT.guard);
    note('sensor effect source', pSensorT.effect);
    note('sensor effect generated', sensorT.effect);

    // ── trace ──
    const generated: T[] = [g.root, ...g.machines.flatMap(({ m, states }) => [m, ...states.flatMap(({ s, transitions }) => [s, ...transitions])]), ...g.events, ...g.variables];
    const instCount = [...res.targetModel.instances.values()].reduce((k, v) => k + v.length, 0);
    const links = res.traceModel?.links ?? [];
    note('trace', { links: links.length, generated: generated.length, instances: instCount, byRule: Object.fromEntries([...new Set(links.map(l => l.rule))].map(r => [r, links.filter(l => l.rule === r).length])) });
    const srcNames = new Set(source.map(x => `${x.className}:${x.name}`));
    const badLinks = links.filter(l => l.targetElements.length !== 1 || l.sourceElement.modelName !== 'DCN' || !srcNames.has(`${l.sourceElement.className}:${l.sourceElement.elementName}`));
    check('one trace link per generated element, each to one target, from a DCN element', links.length === generated.length && instCount === generated.length
        && new Set(generated).size === generated.length && badLinks.length === 0, JSON.stringify(badLinks.slice(0, 3)));
    const noSource = generated.filter(x => !sourceById.has(x.__sourceId)).map(x => x.__type);
    check('every generated element names its DCN source element (__sourceId)', noSource.length === 0, noSource.join());
    const subjects = (type: string) => [...new Set(generated.filter(x => x.__type === type).map(x => sourceById.get(x.__sourceId)?.className))].sort().join('+');
    note('source classes per generated class', Object.fromEntries(['EsmModel', 'Machine', 'Initial', 'State', 'Halting', 'Transition', 'Event', 'Variable'].map(c => [c, subjects(c)])));

    // ── materialized: conformance, ESM compile, Reset ──
    const { e, ids } = await materialize(g);
    note('materialized objects', collectModelObjectIds(e.lookup, e.m1Id).length);
    const unplaced = [...ids.values()].filter(x => x.startsWith('<'));
    const defects = conformance(e);
    check('the generated model conforms to GeneratedESM (structural check, raw idlookup)', defects.length === 0 && unplaced.length === 0, JSON.stringify(defects.slice(0, 8)));
    const g0 = modelGlobals(e.lookup, e.m1Id, e.lookup[e.mmId]._state);
    note('modelGlobals', { decls: g0.decls.length, defects: g0.defects });
    const r = startRun(e.lookup, e.m1Id, e.mmId, e.projectId, recordOf(e.lookup, e.m1Id), 4242);
    if (r.kind !== 'started') { check('the ESM run starts', false, JSON.stringify(r)); return; }
    simReset(e.m1Id, r.run);
    const line = defectsLine(r.run.net, e.lookup, r.compileDefects);
    const esmReset = marked(e, getSimRun(e.m1Id)!.config.state);
    note('ESM Reset', { defects: line, marking: esmReset, status: runStatus(getSimRun(e.m1Id)!) });
    check('ESM profile: compiles with no defect', line === null && g0.defects.length === 0, String(line));
    check('ESM Reset: Mode in Charging, Alert in Safe', esmReset.includes('dji_Mode_Charging') && esmReset.includes('wau1_Alert_Safe')
        && esmReset.filter(x => x.startsWith('dji_Mode_') || x.startsWith('wau1_Alert_')).length === 2, esmReset.join());

    // ── one scenario step on both nuclei: the first Tick after Reset (dcn-drone-run.ts step 1) ──
    const dji = plan.machines.find(x => x.name === 'dji_Mode')!.objectId;
    const wau1 = plan.machines.find(x => x.name === 'wau1_Alert')!.objectId;
    const d = startRun(scene.lookup, scene.m1Id, scene.mmId, scene.projectId, recordOf(scene.lookup, scene.m1Id), 4242);
    if (d.kind !== 'started') { check('the DCN run starts', false, JSON.stringify(d)); return; }
    simReset(scene.m1Id, d.run);
    const dcn0 = { mode: dcnClassOf(dji, 'Mode'), alert: dcnClassOf(wau1, 'Alert') };
    const dp = pressInput(scene.m1Id, 'dcn-tick', undefined, scene.lookup, 'Tick');
    const dcn1 = { mode: dcnClassOf(dji, 'Mode'), alert: dcnClassOf(wau1, 'Alert'), battery: dcnSlot(dji, 'battery'), step: dp.lastStep ?? '' };
    const ep = pressInput(e.m1Id, esmEventId(e, 'tick'), undefined, e.lookup, 'tick');
    const st1 = getSimRun(e.m1Id)!.config.state;
    const m1 = marked(e, st1);
    const esm1 = {
        mode: m1.find(x => x.startsWith('dji_Mode_'))?.slice('dji_Mode_'.length), alert: m1.find(x => x.startsWith('wau1_Alert_'))?.slice('wau1_Alert_'.length),
        battery: st1.attrs.get(e.m1Id)?.get('dji_battery') ?? null, step: ep.lastStep ?? '',
    };
    note('DCN Reset', dcn0);
    note('DCN Tick', dcn1);
    note('ESM tick', esm1);
    check('one Tick: the same classification on both nuclei (Mode, Alert) and the same battery', dcn1.mode === esm1.mode && dcn1.alert === esm1.alert
        && dcn1.battery !== null && dcn1.battery === esm1.battery, JSON.stringify({ dcn1, esm1 }));
}

void (async () => {
    try {
        await main();
    } catch (x: any) {
        failures++;
        console.log(`FAIL  exception  ${x?.stack ?? String(x)}`);
    }
    console.log(failures === 0 ? 'ALL GREEN' : `${failures} FAILED`);
    process.exitCode = failures === 0 ? 0 : 1;
})();
