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
 *   - the generated model written into GeneratedESM conforms: the app's `validateConformance` over a shim of the raw
 *     idlookup (report §7 of discovery_2026-12-01_dcn_trace_oracle.md), status `conformant`; it compiles in the ESM
 *     profile with no defect; Reset gives Mode in Charging and Alert in Safe;
 *   - the trace oracle (dcnOracle.ts, R-DCN-67): a short run of seeded walks on both nuclei, no bridge defect and no
 *     divergence (P-2026-12-01-0926; the full drone run is dcn-oracle-probe.ts).
 *
 * The helpers are exported for dcn-oracle-probe.ts; `main` runs only when this file is the entry point.
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/dcn-to-esm-probe.ts
 * Env:  DCN_FILE        the drone export (dcn-drone-ranged-fixture.ts)
 *       E4_PLAN_CACHE   a JSON file to read the plan from, or write it to (iteration only)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import {
    collectModelObjectIds, defectsLine, runStatus, startRun,
} from '../../src/components/editor-v2/sim/simBridge.ts';
import type { ContextBuilder } from '../../src/components/editor-v2/sim/simBridge.ts';
import { getSimRun, simReset } from '../../src/components/editor-v2/sim/simRunState.ts';
import { dcnRunOf } from '../../src/components/editor-v2/sim/simDcnRuns.ts';
import { serializeFeatureValues } from '../../src/components/project/jjtlSourceValues.ts';
import { JjtlLexer } from '../../src/jjtl/lexer/lexer.ts';
import { JjtlParser } from '../../src/jjtl/parser/parser.ts';
import { JjtlExecutor } from '../../src/jjtl/executor/executor.ts';
import type { TraceLink } from '../../src/jjtl/executor/traceModel.ts';
import { parseAction, parseExpressionStrict } from '../../src/jjel/parser/index.ts';
import type { SimState } from '../../src/model/simulation/netTypes.ts';
import { modelGlobals } from '../../src/model/simulation/variableDomain.ts';
import { compileDcn } from '../../src/model/simulation/dcn/dcnCompile.ts';
import { dcnCoherenceFromRoles } from '../../src/model/simulation/dcn/dcnRoles.ts';
import { planDcnToEsm } from '../../src/model/dcn/dcnToEsm.ts';
import type { DcnToEsmInput, EsmPlan } from '../../src/model/dcn/dcnToEsm.ts';
import { createOracle, generatedViewOf } from '../../src/model/dcn/dcnOracle.ts';
import type { Oracle } from '../../src/model/dcn/dcnOracle.ts';
import { validateConformance } from '../../src/model/conformance/ConformanceValidator.ts';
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
export function sourceOf(s: DroneScene): any[] {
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
export function targetMetamodelOf(e: EsmScene): any {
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

export type T = Record<string, any>;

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

export interface Generated {
    root: T;
    machines: Array<{ m: T; states: Array<{ s: T; transitions: T[] }> }>;
    events: T[];
    variables: T[];
}

export function generatedOf(root: T): Generated {
    return {
        root,
        machines: targetsOf(root.machines).map(m => ({ m, states: targetsOf(m.states).map(s => ({ s, transitions: targetsOf(s.transitions) })) })),
        events: targetsOf(root.events),
        variables: targetsOf(root.variables),
    };
}
const stateName = (m: T, s: T): string => `${m.name}_${s.classes || 'none'}`;

/** A MachinePair target (R-DCN-72) written into `e` under `container`: its object, viewpoint, and, for a part, classes and reason. */
function pairOf(e: EsmScene, p: T, name: string, container: [string, string]): string {
    const id = addObject(e, 'MachinePair', name, container);
    for (const f of ['object', 'viewpoint', 'classes', 'reason']) if (p[f] !== undefined && p[f] !== null) setAttr(e, id, f, listOf(p[f]));
    return id;
}

/** The generated model written into a fresh GeneratedESM scene; target object to its id. */
export async function materialize(g: Generated): Promise<{ e: EsmScene; ids: Map<T, string> }> {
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
        // R-DCN-72 (P-2026-12-04-1820): a product machine's pairs, and the parts of each of its states.
        for (const p of targetsOf(m.pairs)) ids.set(p, pairOf(e, p, `${m.name}_pair_${p.object}_${p.viewpoint}`, [mid, 'pairs']));
        for (const { s } of states) {
            const sid = addObject(e, s.__type, stateName(m, s), [mid, 'states']);
            ids.set(s, sid);
            setAttr(e, sid, 'classes', listOf(s.classes));
            if (s.__type === 'Halting') setAttr(e, sid, 'reason', listOf(s.reason));
            for (const x of targetsOf(s.parts)) ids.set(x, pairOf(e, x, `${stateName(m, s)}_part_${x.object}_${x.viewpoint}`, [sid, 'parts']));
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
 * The conformance shim of report §7: the raw idlookup as the plain duck-typed objects `validateConformance` reads
 * (ConformanceValidator.test.ts), so the app's own check runs in node with no store. Classes carry `allAttributes`,
 * `allReferences` (inherited ones too) and `extendsChain`; an object carries `instanceof` and its slots, each with
 * `instanceof`, `__raw.values` (the stored ids and values) and `values` (references resolved to the object shims, as
 * the L proxy resolves them, `className` 'DObject'); the metamodel carries its `_state` for the dcn body roles.
 */
export function conformanceShim(e: EsmScene): { model: T; metamodel: T } {
    const L = e.lookup;
    const supers = (c: string): string[] => [c, ...(L[c].extends ?? []).flatMap(supers)];
    const typeOf = (t: unknown): T | undefined => (typeof t === 'string' ? { id: t, name: L[t]?.name ?? t.replace(/^Pointer_/, '') } : undefined);
    const classes = new Map<string, T>();
    for (const c of Object.values(e.classes)) classes.set(c, { id: c, name: L[c].name, abstract: !!L[c].abstract });
    const featureOf = (f: string): T => ({
        id: f, name: L[f].name, lowerBound: L[f].lowerBound ?? 0, upperBound: L[f].upperBound ?? 1, isID: false,
        composition: !!L[f].composition, type: classes.get(L[f].type) ?? typeOf(L[f].type),
    });
    for (const [c, k] of classes) {
        const all = supers(c);
        k.extendsChain = all.slice(1).map(x => classes.get(x) ?? { id: x, name: L[x]?.name });
        k.allAttributes = all.flatMap(x => L[x].attributes.map(featureOf));
        k.allReferences = all.flatMap(x => L[x].references.map(featureOf));
    }
    const ids = collectModelObjectIds(L, e.m1Id);
    const objects = new Map<string, T>();
    for (const id of ids) objects.set(id, { id, name: L[id].name, className: 'DObject', instanceof: classes.get(L[id].instanceof), __raw: L[id] });
    for (const [id, o] of objects) {
        o.features = (L[id].features ?? []).map((v: string) => {
            const raw: unknown[] = Array.isArray(L[v]?.values) ? L[v].values : [];
            const isRef = L[L[v]?.instanceof]?.className === 'DReference';
            return {
                id: v, name: L[v]?.name, instanceof: { id: L[v]?.instanceof }, __raw: { values: raw },
                values: isRef ? raw.map(x => (typeof x === 'string' ? objects.get(x) ?? x : x)) : raw,
            };
        });
    }
    return {
        model: { id: e.m1Id, name: L[e.m1Id]?.name, objects: [...objects.values()] },
        metamodel: { id: e.mmId, name: L[e.mmId]?.name, classes: [...classes.values()], __raw: { _state: L[e.mmId]?._state } },
    };
}

// ── the runs ────────────────────────────────────────────────────────────────────────────────────

/** A stand-in of buildEvalContext's record (sim-verif-bench.ts `recordOf`): the pool, unique names bound, reference slots resolved to handles. */
export function recordOf(lookup: Record<string, any>, m1Id: string): ContextBuilder {
    return () => {
        const ids = collectModelObjectIds(lookup, m1Id);
        const h: Record<string, any> = {};
        for (const id of ids) h[id] = { id, __type: 'Object', name: lookup[id]?.name ?? id };
        for (const id of ids) {
            for (const vid of lookup[id]?.features ?? []) {
                const v = lookup[vid];
                const feat = lookup[v?.instanceof];
                if (!feat?.name) continue;
                const vals = (v.values ?? []).map((x: any) => (typeof x === 'string' && h[x] ? h[x] : x));
                h[id][feat.name] = (feat.upperBound === 1 || feat.upperBound === undefined) && vals.length <= 1 ? (vals[0] ?? null) : vals;
            }
        }
        const rec: Record<string, any> = { instances: Object.values(h), classes: [] };
        const count = new Map<string, number>();
        for (const x of Object.values(h)) count.set(x.name, (count.get(x.name) ?? 0) + 1);
        for (const x of Object.values(h)) if (count.get(x.name) === 1) rec[x.name] = x;
        return rec;
    };
}

/** How the oracle's DCN context is built, declared in its report (P-2026-12-01-0926: never the bare-name record). */
export const ORACLE_CONTEXT = 'stand-in of buildEvalContext (recordOf: the pool, unique names bound, reference slots resolved); '
    + 'buildEvalContext reads L proxies through the joiner store, not loadable in node; the DCN binding shadows instance and '
    + 'enumeration names (bindDcn, R-DCN-66)';

/** The .jjtl run on the drone: the parse errors, and the executor's result when it parsed. */
export async function runDcnToEsm(scene: DroneScene, input: DcnToEsmInput, plan: EsmPlan): Promise<{ parseErrors: string[]; res: any | null }> {
    const entryElements = new Map([...compileDcn(input.compile).entries.values()].map(x => [x.id, x.element] as const));
    const hostBuiltins = dcnToEsmBuiltins(plan, { entryElements });
    const tm = targetMetamodelOf(await buildGeneratedEsm());
    const text = readFileSync(JJTL, 'utf8');
    const lexed = new JjtlLexer(text).tokenize();
    const parsed = new JjtlParser(lexed.tokens, text).parse();
    const parseErrors = [...lexed.errors, ...parsed.errors].map(x => (typeof x === 'string' ? x : (x as any).message ?? JSON.stringify(x)));
    if (!parsed.ast) return { parseErrors, res: null };
    return { parseErrors, res: await new JjtlExecutor(parsed.ast, { hostBuiltins }).execute(sourceOf(scene), tm) };
}

/**
 * The oracle over a DCN run of the drone and an ESM run of the materialized model, both started with `recordOf` and
 * seed 4242. The coherence texts are the constraints' φ and ψ (dcnCoherenceFromRoles on the planner's input).
 */
export function oracleOf(scene: DroneScene, input: DcnToEsmInput, plan: EsmPlan, e: EsmScene, model = 'ranged drone'): { oracle: Oracle; dcn: any } {
    const d0 = startRun(scene.lookup, scene.m1Id, scene.mmId, scene.projectId, recordOf(scene.lookup, scene.m1Id), 4242);
    if (d0.kind !== 'started') throw new Error(`the DCN run does not start: ${JSON.stringify(d0)}`);
    const d = dcnRunOf(d0.run.net);
    if (!d) throw new Error('the DCN run registered no DCN part');
    const coherence = dcnCoherenceFromRoles(input.compile.stc, input.compile.view).constraints.flatMap(c => [
        c.pointwise,
        ...(c.pattern === null ? [] : c.pattern.kind === 'persistence' ? [c.pattern.condition] : [c.pattern.trigger, c.pattern.response]),
    ]).filter((x): x is string => typeof x === 'string' && x.trim() !== '');
    const r = startRun(e.lookup, e.m1Id, e.mmId, e.projectId, recordOf(e.lookup, e.m1Id), 4242);
    if (r.kind !== 'started') throw new Error(`the ESM run does not start: ${JSON.stringify(r)}`);
    const oracle = createOracle(
        { run: d0.run as any, nucleus: d.nucleus, model: d.model, coherence },
        { run: r.run as any, view: generatedViewOf(e.lookup, collectModelObjectIds(e.lookup, e.m1Id)) },
        { model, context: ORACLE_CONTEXT, planDefects: plan.defects },
    );
    return { oracle, dcn: d };
}
const marked = (e: EsmScene, st: SimState): string[] => [...st.marking].filter(([, k]) => k !== 0).map(([p]) => e.lookup[p]?.name ?? p).sort();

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
    const source = sourceOf(scene);
    const sourceById = new Map(source.map(x => [x.id as string, x]));
    note('source objects', source.length);
    t0 = Date.now();
    const { parseErrors, res } = await runDcnToEsm(scene, input, plan);
    check('the .jjtl lexes and parses with no error', parseErrors.length === 0 && res !== null, JSON.stringify(parseErrors.slice(0, 5)));
    if (res === null) return;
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
    const links: TraceLink[] = res.traceModel?.links ?? [];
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
    const shim = conformanceShim(e);
    const conf = validateConformance(shim.model as any, shim.metamodel as any);
    note('validateConformance', { status: conf.status, violations: conf.violations.length, byType: Object.fromEntries([...new Set(conf.violations.map(v => v.violationType))].map(k => [k, conf.violations.filter(v => v.violationType === k).length])) });
    check('the generated model conforms to GeneratedESM (validateConformance over the §7 shim)', conf.status === 'conformant' && unplaced.length === 0,
        JSON.stringify(conf.violations.slice(0, 8).map(v => v.message)));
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

    // ── the trace oracle: a short run of seeded walks on both nuclei (dcn-oracle-probe.ts runs the full one) ──
    const { oracle } = oracleOf(scene, input, plan, e);
    const w = oracle.walks(Array.from({ length: 10 }, (_, i) => 1000 + i), 100);
    const rep = oracle.report({ walks: w });
    note('oracle walks', { walks: w.walks, steps: w.steps, halts: w.halts, deadlocks: w.deadlocks, maxed: w.maxed, entriesTaken: w.entriesTaken, divergences: w.divergences, seconds: w.seconds });
    check('the oracle\'s bridge has no defect', oracle.bridge.defects.length === 0, JSON.stringify(oracle.bridge.defects.slice(0, 8)));
    check('10 seeded walks of 100 steps: no divergence, certified', w.divergences === 0 && rep.certified, JSON.stringify(w.firstDivergences.slice(0, 3)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void (async () => {
    try {
        await main();
    } catch (x: any) {
        failures++;
        console.log(`FAIL  exception  ${x?.stack ?? String(x)}`);
    }
    console.log(failures === 0 ? 'ALL GREEN' : `${failures} FAILED`);
    process.exitCode = failures === 0 ? 0 : 1;
})();
