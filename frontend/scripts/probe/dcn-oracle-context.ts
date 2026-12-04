/**
 * dcn-oracle-context (P-2026-12-01-1041, slice f3 of dcn_to_esm): the stand-in evaluation context of the oracle
 * (dcn-to-esm-probe.ts `recordOf`, after sim-verif-bench.ts) against the app's `buildEvalContext`, on the ranged drone.
 *
 * f1 starts both runs of the oracle with the stand-in, because `buildEvalContext` reads L proxies through the store
 * and does not load in node. This file is the node half of the measure of that gap; dcn-oracle-context-browser.ts is
 * the app half, which starts the same run in the page with `buildEvalContext`, as SimulationPanel.tsx does
 * (`startRun(lookup, modelid, configModelId, projectId, buildEvalContext)`), and compares.
 *
 * `measureContext` is the measure, one function run on both sides (the browser gets its source and its imports from
 * the dev server): it reads the drone's own texts off the started DCN run, as f1's reduction check scans them
 * (dcnOracle.ts `checkReduction`): every invariant, precondition and body of the DCN model, and the coherence
 * constraints, with the bare names qualified as the nucleus qualifies them (R-DCN-54). From each text it takes every
 * name it reads (a free identifier, a member chain or a state read rooted at one, a classification test), and
 * evaluates each name in the DCN context of the text's site (`buildGuardContext` over `bindDcn`, the operation's
 * arguments bound as the nucleus binds them), at Reset and after a fixed walk of 20 steps (mulberry32 over the enabled
 * DCN steps sorted by label, the first seed from 1000 that walks 20 steps without a halt). Values are rendered without
 * ids: a handle as its type, name and keys one level down, a string that is an id of the model as `#name`.
 *
 * The node half also writes the ranged drone as an export (`.agent-logs/dcn-drone-ranged.jjodel`, the plain export with
 * the ranges of dcn-drone-ranged-fixture.ts), which the browser half imports, and counts f1's texts: the oracle's
 * reduction check scans 72 texts, of which the generated ESM's guards and effects are read in the ESM run's context,
 * not the DCN one, and are listed apart with the names they read.
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/dcn-oracle-context.ts
 * Out:  .agent-logs/dcn-oracle-context-node.json, .agent-logs/dcn-drone-ranged.jjodel
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import lz from 'async-lz-string';
import { collectModelObjectIds, runSignature, startRun } from '../../src/components/editor-v2/sim/simBridge.ts';
import { dcnRunOf } from '../../src/components/editor-v2/sim/simDcnRuns.ts';
import { bindDcn } from '../../src/model/simulation/dcn/dcnHandles.ts';
import { buildGuardContext, toJjelStateAccess } from '../../src/model/simulation/guardContext.ts';
import { JjelEvaluator } from '../../src/jjel/evaluator/index.ts';
import { parseAction, parseExpressionStrict } from '../../src/jjel/parser/index.ts';
import { printJjel, qualifyBareNames } from '../../src/jjel/transform/index.ts';
import { mapJjelChildren } from '../../src/jjel/transform/substitute.ts';
import { mulberry32 } from '../../src/model/dcn/dcnOracle.ts';
import { planDcnToEsm } from '../../src/model/dcn/dcnToEsm.ts';
import type { EsmPlan } from '../../src/model/dcn/dcnToEsm.ts';
import { generatedOf, materialize, oracleOf, recordOf, runDcnToEsm } from './dcn-to-esm-probe.ts';
import { applyDroneRanges, DRONE_FILE, loadRangedDrone, requireDroneFile } from './dcn-drone-ranged-fixture.ts';

export const LOGS = new URL('../../../.agent-logs/', import.meta.url);
export const NODE_OUT = new URL('dcn-oracle-context-node.json', LOGS);
export const RANGED_EXPORT = new URL('dcn-drone-ranged.jjodel', LOGS);
export const CONTEXT_STEPS = 20;
export const CONTEXT_FIRST_SEED = 1000;

/** What `measureContext` imports: the same modules in node and, from the dev server, in the page. */
export interface ContextDeps {
    bindDcn: typeof bindDcn;
    buildGuardContext: typeof buildGuardContext;
    toJjelStateAccess: typeof toJjelStateAccess;
    JjelEvaluator: typeof JjelEvaluator;
    parseAction: typeof parseAction;
    parseExpressionStrict: typeof parseExpressionStrict;
    printJjel: typeof printJjel;
    qualifyBareNames: typeof qualifyBareNames;
    mapJjelChildren: typeof mapJjelChildren;
    mulberry32: typeof mulberry32;
}

export interface ContextSample {
    /** The site's label: the instance's name, or the entry's `instance.element[/viewpoint]`. */
    readonly site: string;
    readonly name: string;
    /** Where the name is read: `invariant`, `pre`, `body`, `coherence`. */
    readonly where: readonly string[];
    readonly reset: string;
    readonly after: string;
}

export interface ContextMeasure {
    readonly seed: number;
    /** The walk: the label of each step taken, `entry@input kind`. */
    readonly walk: readonly string[];
    readonly walkEnd: string;
    /** σ after the walk, by instance name, ids rendered as names. */
    readonly sigma: string;
    readonly texts: Readonly<Record<string, number>>;
    readonly unparsed: readonly string[];
    readonly samples: readonly ContextSample[];
}

/**
 * The measure (see the module comment). Self-contained: it reads nothing but its arguments, so its source runs in the
 * page as it runs here. `nameOf` is the name of a model id, `undefined` for any other string.
 */
export function measureContext(run: any, part: any, nameOf: (id: string) => string | undefined, deps: ContextDeps, steps: number, firstSeed: number): ContextMeasure {
    const model = part.model.model;
    const compiled = model.compiled;
    const snapshot = run.snapshot;
    const evaluator = new deps.JjelEvaluator();
    const instName = (id: string): string => model.instances.get(id)?.name ?? nameOf(id) ?? id;
    const label = (id: unknown): string => (typeof id === 'string' ? nameOf(id) ?? id : String(id));
    const entryLabel = (id: string): string => {
        const e = compiled.entries.get(id);
        return e ? `${instName(e.instance)}.${label(e.element)}${e.viewpoint ? `/${label(e.viewpoint)}` : ''}` : label(id);
    };

    const render = (v: any, depth: number): string => {
        if (v === undefined) return 'undefined';
        if (v === null) return 'null';
        if (typeof v === 'string') { const n = nameOf(v); return n !== undefined ? `#${n}` : JSON.stringify(v); }
        if (typeof v !== 'object') return typeof v === 'function' ? 'function' : String(v);
        if (Array.isArray(v)) return `[${v.map(x => render(x, depth)).join(',')}]`;
        if (v instanceof Map) return `Map{${[...v.keys()].map(k => `${render(k, 0)}:${render(v.get(k), depth - 1)}`).sort().join(',')}}`;
        if (v instanceof Set) return `Set{${[...v].map(x => render(x, depth - 1)).sort().join(',')}}`;
        const head = `<${String(v.__type ?? 'obj')} ${typeof v.name === 'string' ? v.name : ''}>`;
        if (depth <= 0) return head;
        return `${head}{${Object.keys(v).filter(k => k !== 'id').sort().map(k => `${k}:${render(v[k], depth - 1)}`).join(',')}}`;
    };

    // ── the texts and the names they read ──
    const unparsed: string[] = [];
    const texts: Record<string, number> = { invariant: 0, pre: 0, body: 0, coherence: 0 };
    const reads = new Map<string, { site: string; siteLabel: string; name: string; ast: any; where: Set<string> }>();
    const chainRoot = (e: any): any => {
        let x = e;
        while (x && (x.type === 'MemberAccess' || x.type === 'NullSafeMemberAccess' || x.type === 'StateAccess')) x = x.object;
        return x;
    };
    const collect = (expr: any, site: string, siteLabel: string, where: string): void => {
        const add = (node: any): void => {
            const name = deps.printJjel(node);
            const key = `${siteLabel}\u0000${name}`;
            const known = reads.get(key);
            if (known) known.where.add(where);
            else reads.set(key, { site, siteLabel, name, ast: node, where: new Set([where]) });
        };
        const go = (e: any, bound: ReadonlySet<string>): void => {
            const root = chainRoot(e.type === 'ClassificationTest' ? e.object : e);
            const free = root && root.type === 'Identifier' && !bound.has(root.name);
            if (free && (e.type === 'Identifier' || e.type === 'MemberAccess' || e.type === 'NullSafeMemberAccess' || e.type === 'StateAccess' || e.type === 'ClassificationTest')) add(e);
            deps.mapJjelChildren(e, (c: any, binds: readonly string[]) => { go(c, binds.length ? new Set([...bound, ...binds]) : bound); return c; });
        };
        go(expr, new Set());
    };
    const scopeOf = (site: string): any => part.model.bareNames?.get(site)?.scope;

    for (const info of model.instances.values()) {
        for (const [vp, dcs] of info.viewpoints) {
            for (const dc of dcs.values()) {
                if (dc.invariant === null) { unparsed.push(`invariant ${info.name}/${label(vp)}/${dc.name}`); continue; }
                texts.invariant++;
                collect(dc.invariant, info.id, info.name, 'invariant');
            }
        }
    }
    for (const e of compiled.entries.values()) {
        const scope = scopeOf(e.id);
        if (e.guard.precondition) {
            texts.pre++;
            const p = deps.parseExpressionStrict(e.guard.precondition);
            if (!p.expression) unparsed.push(`pre ${entryLabel(e.id)}: ${e.guard.precondition}`);
            else collect(scope ? deps.qualifyBareNames(p.expression, scope).ast : p.expression, e.id, entryLabel(e.id), 'pre');
        }
        for (const b of e.body) {
            texts.body++;
            const p = deps.parseAction(b, { dcn: true, bareTarget: true } as any);
            if (!p.action) { unparsed.push(`body ${entryLabel(e.id)}: ${b}`); continue; }
            const a: any = scope ? deps.qualifyBareNames(p.action, scope).ast : p.action;
            collect(a.value, e.id, entryLabel(e.id), 'body');
            if (a.target.type === 'SlotTarget') {
                collect(a.target.object, e.id, entryLabel(e.id), 'body');
                collect({ type: 'MemberAccess', object: a.target.object, property: a.target.attribute }, e.id, entryLabel(e.id), 'body');
            } else collect(a.target, e.id, entryLabel(e.id), 'body');
        }
    }
    for (const m of part.coherence?.compiled.monitors ?? []) {
        const p = m.pattern;
        const guards = [m.pointwise, ...(p === null ? [] : p.kind === 'persistence' ? [p.condition] : [p.trigger, p.response])];
        for (const g of guards) {
            if (!g) continue;
            texts.coherence++;
            if (!g.expr) { unparsed.push(`coherence ${instName(m.instance)}: ${g.source}`); continue; }
            collect(g.expr, m.instance, instName(m.instance), 'coherence');
        }
    }

    // ── the contexts ──
    const accessOf = (state: any): any => ({
        read: (el: string, attr: string) => state.attrs.get(el)?.get(attr),
        isMarked: (p: string) => (state.marking.get(p) ?? 0) !== 0,
        tokens: (p: string) => state.marking.get(p) ?? 0,
        readPresentation: () => undefined,
    });
    const valuesAt = (state: any): Map<string, string> => {
        const binding = deps.bindDcn(model, state, snapshot);
        const access = accessOf(state);
        const out = new Map<string, string>();
        for (const [key, r] of reads) {
            const e = compiled.entries.get(r.site);
            const named: Record<string, unknown> = { ...binding.named };
            for (const { attr } of e?.inputs ?? []) {
                const v = state.attrs.get(e.instance)?.get(attr);
                if (v !== undefined) named[attr] = v;
            }
            const ctx = deps.buildGuardContext(snapshot, { transitionId: r.site }, { event: null }, deps.toJjelStateAccess(access, run.net.places), undefined, { ...binding, named } as any);
            if (ctx === null) { out.set(key, 'no context'); continue; }
            try {
                const res = evaluator.evaluateWithDiagnostics(r.ast, ctx);
                const warn = [...new Set(res.warnings.map((w: any) => String(w.kind)))].sort();
                out.set(key, `${render(res.value, 1)}${warn.length ? ` !${warn.join(',')}` : ''}`);
            } catch (x: any) {
                out.set(key, `throws: ${String(x?.message ?? x)}`);
            }
        }
        return out;
    };

    // ── the walk ──
    const inputs: Array<string | null> = [null, ...run.alphabet];
    const walkFrom = (seed: number): { taken: string[]; end: string; state: any } => {
        const rng = deps.mulberry32(seed);
        let state = run.config.state;
        const taken: string[] = [];
        for (let n = 0; n < steps; n++) {
            const choices: Array<{ input: string | null; entry: string; label: string }> = [];
            for (const input of inputs) {
                for (const c of part.nucleus.candidates({ state, event: input }, run.guards).candidates) {
                    // The input's id is the run's own (`dcn-<hash>`), not stable across an import: its kind only.
                    const kind = input === null ? 'eps' : input === 'dcn-tick' ? 'tick' : nameOf(input) ?? 'press';
                    choices.push({ input, entry: c.transition, label: `${entryLabel(c.transition)}@${kind}` });
                }
            }
            choices.sort((a, b) => (a.label < b.label ? -1 : a.label > b.label ? 1 : 0));
            if (new Set(choices.map(c => c.label)).size !== choices.length) return { taken, end: `labels not unique at step ${n}`, state };
            if (choices.length === 0) return { taken, end: `deadlock at step ${n}`, state };
            const c = choices[Math.floor(rng() * choices.length)];
            const o = part.nucleus.step({ state, event: c.input }, c.entry, run.guards, run.actions, run.derived);
            taken.push(c.label);
            if (o.kind === 'halted') return { taken, end: `halted ${o.reason.kind} at step ${n + 1}`, state };
            if (o.kind === 'inadmissible') return { taken, end: `inadmissible at step ${n + 1}`, state };
            state = o.next.state;
        }
        return { taken, end: 'complete', state };
    };
    let seed = firstSeed;
    let w = walkFrom(seed);
    while (w.end !== 'complete' && seed < firstSeed + 100) w = walkFrom(++seed);

    const sigma = [...w.state.attrs.keys()].map((el: string) => {
        const m = w.state.attrs.get(el);
        return `${instName(el)}{${[...m.keys()].sort().map((a: string) => `${a}=${render(m.get(a), 0)}`).join(',')}}`;
    }).sort().join(' ');
    const atReset = valuesAt(run.config.state);
    const atEnd = valuesAt(w.state);
    const samples: ContextSample[] = [...reads].map(([key, r]) => ({
        site: r.siteLabel, name: r.name, where: [...r.where].sort(), reset: atReset.get(key)!, after: atEnd.get(key)!,
    })).sort((a, b) => (`${a.site} ${a.name}` < `${b.site} ${b.name}` ? -1 : 1));
    return { seed, walk: w.taken, walkEnd: w.end, sigma, texts, unparsed, samples };
}

export interface ContextDifference {
    readonly site: string;
    readonly name: string;
    readonly at: 'reset' | 'after' | 'missing';
    readonly standIn: string | null;
    readonly app: string | null;
}

/** Every difference between the stand-in's measure and the app's, keyed on (site, name). */
export function compareMeasures(standIn: ContextMeasure, app: ContextMeasure): ContextDifference[] {
    const key = (s: ContextSample) => `${s.site}\u0000${s.name}`;
    const a = new Map(app.samples.map(s => [key(s), s] as const));
    const out: ContextDifference[] = [];
    for (const s of standIn.samples) {
        const t = a.get(key(s));
        if (!t) { out.push({ site: s.site, name: s.name, at: 'missing', standIn: s.reset, app: null }); continue; }
        if (s.reset !== t.reset) out.push({ site: s.site, name: s.name, at: 'reset', standIn: s.reset, app: t.reset });
        if (s.after !== t.after) out.push({ site: s.site, name: s.name, at: 'after', standIn: s.after, app: t.after });
        a.delete(key(s));
    }
    for (const t of a.values()) out.push({ site: t.site, name: t.name, at: 'missing', standIn: null, app: t.reset });
    return out;
}

// ── node ─────────────────────────────────────────────────────────────────────────────────────────

let failures = 0;
const check = (label: string, ok: boolean, detail = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};
const note = (label: string, d: unknown): void => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);

const compressToUTF16: (s: string) => Promise<string> = (lz as any).compressToUTF16 ?? (lz as any).default?.compressToUTF16;
const decompressFromUTF16: (s: string) => Promise<string> = (lz as any).decompressFromUTF16 ?? (lz as any).default?.decompressFromUTF16;

/** The plain export with the ranges written: the ranged drone as a file the app imports. */
async function writeRangedExport(): Promise<Record<string, string>> {
    requireDroneFile();
    const project = JSON.parse(readFileSync(DRONE_FILE, 'utf8'));
    const state = JSON.parse(await decompressFromUTF16(project.state));
    const lookup = state.idlookup ?? state;
    const written = applyDroneRanges({ lookup, projectId: project.id, mmId: project.metamodels[0], m1Id: project.models[0] });
    writeFileSync(RANGED_EXPORT, JSON.stringify({ ...project, state: await compressToUTF16(JSON.stringify(state)) }));
    return written;
}

export const NODE_DEPS: ContextDeps = {
    bindDcn, buildGuardContext, toJjelStateAccess, JjelEvaluator, parseAction, parseExpressionStrict, printJjel, qualifyBareNames, mapJjelChildren, mulberry32,
};

async function main(): Promise<void> {
    mkdirSync(LOGS, { recursive: true });
    const written = await writeRangedExport();
    note('ranged export', { file: RANGED_EXPORT.pathname, ranges: Object.keys(written) });

    const { scene, input } = await loadRangedDrone();
    if (!input) { check('the ranged drone has a DCN binding', false); return; }
    const started = startRun(scene.lookup, scene.m1Id, scene.mmId, scene.projectId, recordOf(scene.lookup, scene.m1Id), 4242);
    if (started.kind !== 'started') { check('the DCN run starts with the stand-in', false, JSON.stringify(started)); return; }
    const part = dcnRunOf(started.run.net);
    check('the run has a DCN part', !!part);
    if (!part) return;
    const ids = new Set(collectModelObjectIds(scene.lookup, scene.m1Id));
    const nameOf = (id: string): string | undefined => (ids.has(id) || scene.lookup[id]?.className ? scene.lookup[id]?.name ?? id : undefined);
    const t0 = Date.now();
    const m = measureContext(started.run, part, nameOf, NODE_DEPS, CONTEXT_STEPS, CONTEXT_FIRST_SEED);
    note('measure', { ms: Date.now() - t0, seed: m.seed, walkEnd: m.walkEnd, texts: m.texts, unparsed: m.unparsed, samples: m.samples.length });
    check(`the walk takes ${CONTEXT_STEPS} steps`, m.walkEnd === 'complete', m.walkEnd);
    check('every DCN text parses', m.unparsed.length === 0, JSON.stringify(m.unparsed));
    const absent = m.samples.filter(s => s.reset.includes('!') || s.after.includes('!') || s.reset.startsWith('throws'));
    note('names with a warning or a throw (stand-in)', absent.map(s => `${s.site} ${s.name}: ${s.reset}`));

    // f1's 72 texts: the oracle's reduction check, and the ESM texts it adds, read in the ESM run's context.
    const signature = createHash('sha256').update(runSignature(scene.lookup, scene.m1Id, scene.mmId)).digest('hex').slice(0, 16);
    const cache = new URL(`dcn-oracle-plan-${signature}.json`, LOGS);
    const plan: EsmPlan = existsSync(cache) ? JSON.parse(readFileSync(cache, 'utf8')) : planDcnToEsm(input);
    if (!existsSync(cache)) writeFileSync(cache, JSON.stringify(plan));
    const { res } = await runDcnToEsm(scene, input, plan);
    if (!res?.success || !res.targetModel) { check('the generated ESM', false); return; }
    const { e } = await materialize(generatedOf(res.targetModel.roots[0]));
    const { oracle } = oracleOf(scene, input, plan, e);
    const reduction = plan.variables.filter(v => v.feature === 'status').map(v => ({ object: String(v.object), feature: 'status' }));
    const f1 = oracle.checkReduction(reduction);
    const esmTexts: string[] = [];
    for (const id of collectModelObjectIds(e.lookup, e.m1Id)) {
        if (e.lookup[e.lookup[id]?.instanceof]?.name !== 'Transition') continue;
        for (const vid of e.lookup[id].features ?? []) {
            const slot = e.lookup[vid];
            if (slot?.name !== 'guard' && slot?.name !== 'effect') continue;
            for (const x of slot.values ?? []) if (x !== null && x !== undefined && x !== '') esmTexts.push(`${slot.name}: ${x}`);
        }
    }
    const esmNames = new Set<string>();
    for (const t of esmTexts) {
        const body = t.slice(t.indexOf(': ') + 2);
        const p = t.startsWith('guard') ? parseExpressionStrict(body).expression : parseAction(body)?.action as any;
        if (!p) { esmNames.add(`<unparsed> ${body}`); continue; }
        const walk = (x: any): void => {
            if (x.type === 'Identifier' || x.type === 'StateAccess' || x.type === 'MemberAccess') esmNames.add(printJjel(x));
            mapJjelChildren(x, (c: any) => { walk(c); return c; });
        };
        if (t.startsWith('guard')) walk(p); else { walk(p.value); walk(p.target.type === 'SlotTarget' ? p.target.object : p.target); }
    }
    const dcnTexts = m.texts.invariant + m.texts.pre + m.texts.body + m.texts.coherence;
    note('f1 texts', { f1: f1.texts, esmGuardsAndEffects: esmTexts.length, dcnSide: f1.texts - esmTexts.length, measuredDcnTexts: m.texts, measuredDcnTotal: dcnTexts });
    note('ESM text names (read in the ESM run, not compared)', [...esmNames].sort());
    check('f1 scans 72 texts', f1.texts === 72, String(f1.texts));

    writeFileSync(NODE_OUT, JSON.stringify({ context: 'stand-in (recordOf)', f1Texts: f1.texts, esmTexts: esmTexts.length, esmNames: [...esmNames].sort(), ...m }, null, 1));
    note('out', NODE_OUT.pathname);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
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
}
