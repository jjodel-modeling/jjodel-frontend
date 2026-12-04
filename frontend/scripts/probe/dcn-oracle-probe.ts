/**
 * dcn-oracle-probe (P-2026-12-01-0926, slice f1 of dcn_to_esm): the trace oracle (src/model/dcn/dcnOracle.ts,
 * R-DCN-67) on the ranged drone, node only, no browser.
 *
 * The drone is planned once (the plan cached as plain JSON under .agent-logs/, keyed on the run signature, never
 * committed), `dcn_to_esm.jjtl` runs, the generated model is written into GeneratedESM, and the oracle drives the DCN
 * run and the ESM run side by side (dcn-to-esm-probe.ts `oracleOf`). Both runs are started with the stand-in of
 * buildEvalContext (`recordOf`), declared in the report; the harness binds no enumeration: SensorStatus is resolved by
 * the DCN binding (bindDcn, R-DCN-66), and the report lists the DCN model's enumerations to show it.
 *
 *   - walks: seeds 1000..1199, at most 500 steps each;
 *   - BFS reduced by report §8: the four sensor `status` slots dropped from the state keys, the reduction's mechanical
 *     check run and reported.
 *
 * Expected: no bridge defect, 0 divergences, the reduction held. The JSON report goes to .agent-logs/.
 *
 * Opt-in, P-2026-12-01-1041 (slice f3): `ORACLE_PARTS=full` runs the BFS of the product with no reduction, resumable
 * (`runFull` below). It runs alone, never with `walks` or `bfs`, and the default run does not reach it.
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/dcn-oracle-probe.ts
 * Env:  ORACLE_PARTS         `walks`, `bfs`, or both comma-separated (default both); `full` alone for the full product
 *       ORACLE_BFS_SECONDS   the BFS time cap in seconds (default 540)
 *       ORACLE_FULL_DIR      full: the checkpoint folder (default .agent-logs/dcn-oracle-full/)
 *       ORACLE_FULL_FRESH    full: `1` ignores the checkpoint and starts from Reset (default: resume when one exists)
 *       ORACLE_FULL_SECONDS  full: the slice's time cap in seconds, at most 420 (default 420), so an invocation stays
 *                            under 8 minutes with the setup
 *       ORACLE_FULL_EVERY    full: a checkpoint every this many expanded states (default 100000), and at the slice's end
 *       ORACLE_FULL_STOP_AT  full: stop once this many states are expanded in all (the resume check; default none)
 *       FORCE                `1` runs walks, BFS and the full product even when the plan has defects (the oracle's
 *                            `force`, P-2026-12-02-1000, for diagnosis); unset, they are skipped and the defects listed
 *       MODEL                `drone` (default: the ranged drone, every recipe above) or `crossing` (P-2026-12-04-1820):
 *                            the traffic-light crossing of dcn-crossing-fixture.ts, its object-level export read by the
 *                            drone fixture's generic `loadDrone` and `plannerInput` (no ranges: the crossing declares its
 *                            own). On the crossing the default parts are `walks`, 100 of them (seeds 1000..1099, <= 500
 *                            steps), and `bfs` is refused
 *                            (no slot to drop, discovery_2026-12-02_dcn_crossing_planner.md §5, D6), and the full
 *                            product's checkpoint folder defaults to .agent-logs/dcn-oracle-full-crossing/
 *       CROSSING_FILE        crossing: the export (default ~/jjodel-demo-exports/dcn/dcn-crossing-objects.jjodel)
 *
 * Digests (P-2026-12-04-1820), printed by `walks`, both over the run's walks report with the wall-clock `seconds` left out:
 *   walksDigest    sha256 of JSON.stringify(report.walks) with every `seconds` key dropped, 16 hex (the S0/S1 recipe);
 *   summaryDigest  sha256 of JSON.stringify of the `MEAS walks` object without `seconds`, 16 hex (the S2 recipe).
 * The plan is read from its cache when present (`MEAS plan` says `cached`); the cache is keyed on the model, not on
 * the planner's code, so a rerun after a planner change deletes .agent-logs/dcn-oracle-plan-*.json first.
 */
import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, writeFileSync, writeSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runSignature } from '../../src/components/editor-v2/sim/simBridge.ts';
import { planDcnToEsm } from '../../src/model/dcn/dcnToEsm.ts';
import type { EsmPlan } from '../../src/model/dcn/dcnToEsm.ts';
import type { BfsReport, Oracle, OracleDivergence, ProductState, WalksReport } from '../../src/model/dcn/dcnOracle.ts';
import type { SimState } from '../../src/model/simulation/netTypes.ts';
import { generatedOf, materialize, oracleOf, runDcnToEsm } from './dcn-to-esm-probe.ts';
import { loadDrone, loadRangedDrone, plannerInput } from './dcn-drone-ranged-fixture.ts';
import type { DroneScene } from './dcn-drone-ranged-fixture.ts';
import type { DcnToEsmInput } from '../../src/model/dcn/dcnToEsm.ts';

const LOGS = new URL('../../../.agent-logs/', import.meta.url);
/** `drone` (the ranged drone, default) or `crossing` (P-2026-12-04-1820). */
const MODEL = process.env.MODEL === 'crossing' ? 'crossing' : 'drone';
const CROSSING_FILE = process.env.CROSSING_FILE || join(homedir(), 'jjodel-demo-exports/dcn/dcn-crossing-objects.jjodel');
/** The report and checkpoint names: the drone's are unchanged, the crossing's carry `crossing`. */
const tag = (base: string): string => (MODEL === 'drone' ? base : `${base}-crossing`);
const digest = (x: unknown): string => createHash('sha256').update(JSON.stringify(x, (k, v) => (k === 'seconds' ? undefined : v))).digest('hex').slice(0, 16);

/** The model under test: the ranged drone, or the crossing as exported (the generic loader, no ranges written). */
async function loadModel(): Promise<{ scene: DroneScene; input: DcnToEsmInput | null; name: string }> {
    if (MODEL === 'drone') {
        const { scene, input } = await loadRangedDrone();
        return { scene, input, name: 'ranged drone' };
    }
    const scene = await loadDrone(CROSSING_FILE);
    return { scene, input: plannerInput(scene), name: 'traffic-light crossing' };
}

let failures = 0;
const check = (label: string, ok: boolean, detail = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};
const note = (label: string, d: unknown): void => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);

// ── the full product, resumable (P-2026-12-01-1041) ─────────────────────────────────────────────
//
// The BFS of dcnOracle.ts `bfs` with no reduction, driven from outside through the oracle's own `enabled`, `lockstep`
// and `observe`, so dcnOracle.ts does not change: the same key (marking and attributes of both sides, sorted), the
// same order (one FIFO queue is the level-by-level order of `bfs`), the same counts, stop at the first divergence.
// What it adds is the checkpoint: the visited set (each key as its sha256, 128 bits, so 2.3 million keys fit), the
// queue still to expand (each product state as JSON, Maps tagged), and the counters, written atomically to
// ORACLE_FULL_DIR every ORACLE_FULL_EVERY expanded states and at the end of the slice. The next invocation resumes
// from it; a checkpoint whose plan signature or initial key differs (the generated ESM's ids are a per-process
// counter, stable while the setup runs the same code) is refused, never resumed.

interface FullCounters {
    expanded: number;
    edges: number;
    haltingEdges: number;
    halts: Record<string, number>;
    deadlocks: number;
    depth: number;
    divergences: number;
    firstDivergences: OracleDivergence[];
    seconds: number;
    slices: number;
}

interface FullMeta extends FullCounters {
    readonly version: 1;
    readonly signature: string;
    readonly initialKey: string;
    readonly states: number;
    readonly queue: number;
    readonly done: 'exhausted' | 'divergence' | null;
}

/** dcnOracle.ts `valueKey`, verbatim: the key must be the oracle's own. */
function fullValueKey(v: unknown): string {
    if (v === undefined) return 'undefined';
    if (typeof v === 'string') return JSON.stringify(v);
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    try {
        return JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? `${x}n` : x));
    } catch {
        return String(v);
    }
}

/** dcnOracle.ts `bfs` `keyOf` with no slot dropped. */
function fullKeyOf(p: ProductState): string {
    const attrsKey = (attrs: SimState['attrs']): string => {
        const out: string[] = [];
        for (const el of [...attrs.keys()].sort()) {
            const m = attrs.get(el)!;
            for (const a of [...m.keys()].sort()) out.push(`${el}.${a}=${fullValueKey(m.get(a))}`);
        }
        return out.join(',');
    };
    const markingKey = (s: SimState): string => [...s.marking].filter(([, k]) => k !== 0).map(([p, k]) => `${p}:${k}`).sort().join(',');
    return `${markingKey(p.dcn)}|${attrsKey(p.dcn.attrs)}#${markingKey(p.esm)}|${attrsKey(p.esm.attrs)}`;
}
const fullHash = (key: string): string => createHash('sha256').update(key).digest('base64').slice(0, 22);

/** JSON with Maps and bigints tagged, and back: a product state survives the checkpoint as it was. */
const toJson = (x: unknown): string => JSON.stringify(x, (_k, v) => {
    if (v instanceof Map) return { $map: [...v] };
    if (typeof v === 'bigint') return { $bigint: String(v) };
    return v;
});
const fromJson = (s: string): any => JSON.parse(s, (_k, v) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
        if (Array.isArray(v.$map) && Object.keys(v).length === 1) return new Map(v.$map);
        if (typeof v.$bigint === 'string' && Object.keys(v).length === 1) return BigInt(v.$bigint);
    }
    return v;
});

/** Writes `lines` to `file` through a temporary file and a rename, in chunks (the queue can exceed a string's size). */
function writeLines(file: string, lines: Iterable<string>): void {
    const tmp = `${file}.tmp`;
    const fd = openSync(tmp, 'w');
    try {
        let buf: string[] = [];
        let size = 0;
        for (const l of lines) {
            buf.push(l);
            size += l.length + 1;
            if (size > 1 << 24) { writeSync(fd, `${buf.join('\n')}\n`); buf = []; size = 0; }
        }
        if (buf.length > 0) writeSync(fd, `${buf.join('\n')}\n`);
    } finally {
        closeSync(fd);
    }
    renameSync(tmp, file);
}
const readLines = (file: string): string[] => readFileSync(file, 'utf8').split('\n').filter(l => l !== '');

function runFull(oracle: Oracle, signature: string): void {
    const dir = resolve(process.env.ORACLE_FULL_DIR ?? fileURLToPath(new URL(`${tag('dcn-oracle-full')}/`, LOGS)));
    const sliceSeconds = Math.min(420, Number(process.env.ORACLE_FULL_SECONDS ?? 420));
    const every = Math.max(1, Number(process.env.ORACLE_FULL_EVERY ?? 100000));
    const stopAt = process.env.ORACLE_FULL_STOP_AT ? Number(process.env.ORACLE_FULL_STOP_AT) : Infinity;
    const fresh = process.env.ORACLE_FULL_FRESH === '1';
    mkdirSync(dir, { recursive: true });
    const metaFile = join(dir, 'meta.json');
    const seenFile = join(dir, 'seen.txt');
    const queueFile = join(dir, 'queue.ndjson');
    const t0 = Date.now();
    const rss0 = process.memoryUsage().rss;
    const initialKey = fullHash(fullKeyOf(oracle.initial));

    const seen = new Set<string>();
    let queue: Array<{ pair: ProductState; level: number }> = [];
    let head = 0;
    let c: FullCounters = { expanded: 0, edges: 0, haltingEdges: 0, halts: {}, deadlocks: 0, depth: 0, divergences: 0, firstDivergences: [], seconds: 0, slices: 0 };
    let done: FullMeta['done'] = null;
    const resumed = !fresh && existsSync(metaFile);
    if (resumed) {
        const meta: FullMeta = JSON.parse(readFileSync(metaFile, 'utf8'));
        if (meta.signature !== signature || meta.initialKey !== initialKey) {
            check('the checkpoint belongs to this run (plan signature, initial key)', false, JSON.stringify({ meta: [meta.signature, meta.initialKey], now: [signature, initialKey] }));
            return;
        }
        for (const h of readLines(seenFile)) seen.add(h);
        queue = readLines(queueFile).map(l => { const x = fromJson(l); return { pair: { dcn: x.d, esm: x.e }, level: x.l }; });
        check('the checkpoint reads back whole', seen.size === meta.states && queue.length === meta.queue, JSON.stringify({ seen: seen.size, states: meta.states, queue: queue.length, metaQueue: meta.queue }));
        if (seen.size !== meta.states || queue.length !== meta.queue) return;
        const { version: _v, signature: _s, initialKey: _i, states: _n, queue: _q, done: d, ...counters } = meta;
        c = counters;
        done = d;
        // Every queue state's key is the one recorded when it was first seen: the read lost nothing of a state's key.
        const lost = queue.filter(q => !seen.has(fullHash(fullKeyOf(q.pair)))).length;
        check('every queue state is a visited state after the read', lost === 0, JSON.stringify({ lost, queue: queue.length }));
        if (lost !== 0) return;
    } else {
        const start = oracle.observe(oracle.initial);
        if (start) {
            c.divergences++;
            c.firstDivergences.push({ ...start, step: 0, choice: null });
            done = 'divergence';
        } else {
            seen.add(initialKey);
            queue = [{ pair: oracle.initial, level: 0 }];
        }
    }
    note('full: start', { resumed, dir, expanded: c.expanded, states: seen.size, queue: queue.length, slices: c.slices, done, setupSeconds: (Date.now() - t0) / 1000 });

    const write = (): void => {
        writeLines(seenFile, seen);
        writeLines(queueFile, (function* () { for (let i = head; i < queue.length; i++) yield toJson({ l: queue[i].level, d: queue[i].pair.dcn, e: queue[i].pair.esm }); })());
        const meta: FullMeta = { version: 1, signature, initialKey, states: seen.size, queue: queue.length - head, done, ...c };
        writeFileSync(`${metaFile}.tmp`, JSON.stringify(meta, null, 1));
        renameSync(`${metaFile}.tmp`, metaFile);
    };

    const tSlice = Date.now();
    const elapsed = (): number => (Date.now() - tSlice) / 1000;
    let stop: 'exhausted' | 'divergence' | 'seconds' | 'stop-at' | null = done;
    const record = (d: OracleDivergence): void => { c.divergences++; if (c.firstDivergences.length < 20) c.firstDivergences.push(d); };
    while (stop === null) {
        if (head >= queue.length) { stop = 'exhausted'; break; }
        if (c.expanded >= stopAt) { stop = 'stop-at'; break; }
        if (elapsed() > sliceSeconds) { stop = 'seconds'; break; }
        const { pair, level } = queue[head++];
        c.expanded++;
        const en = oracle.enabled(pair);
        if (en.divergence) { record({ ...en.divergence, step: level, choice: null }); stop = 'divergence'; break; }
        if (en.dcn.length === 0) c.deadlocks++;
        for (const choice of en.dcn) {
            c.edges++;
            const r = oracle.lockstep(pair, choice);
            if (r.divergence) { record({ ...r.divergence, step: level + 1, choice }); stop = 'divergence'; break; }
            if (r.kind === 'halted') {
                c.haltingEdges++;
                if (r.haltKind !== null) c.halts[r.haltKind] = (c.halts[r.haltKind] ?? 0) + 1;
                continue;
            }
            if (r.next === null) continue;
            const k = fullHash(fullKeyOf(r.next));
            if (seen.has(k)) continue;
            seen.add(k);
            queue.push({ pair: r.next, level: level + 1 });
            c.depth = Math.max(c.depth, level + 1);
        }
        if (stop !== null) break;
        if (head > 200000 && head * 2 > queue.length) { queue = queue.slice(head); head = 0; }
        if (c.expanded % every === 0) { write(); note('full: checkpoint', { expanded: c.expanded, states: seen.size, queue: queue.length - head, seconds: elapsed() }); }
    }
    if (stop === 'exhausted' || stop === 'divergence') done = stop;
    c.seconds += elapsed();
    c.slices++;
    write();

    // The digests the resume check compares: the visited set (sorted) and the queue (in order).
    const seenDigest = createHash('sha256').update([...seen].sort().join('\n')).digest('hex').slice(0, 16);
    const queueDigest = createHash('sha256');
    for (let i = head; i < queue.length; i++) queueDigest.update(`${fullHash(fullKeyOf(queue[i].pair))}@${queue[i].level}\n`);
    const summary = {
        stop, expanded: c.expanded, states: seen.size, frontier: queue.length - head, edges: c.edges, haltingEdges: c.haltingEdges, halts: c.halts,
        deadlocks: c.deadlocks, depth: c.depth, divergences: c.divergences, slices: c.slices, seconds: Math.round(c.seconds * 10) / 10,
        sliceSeconds: elapsed(), seenDigest, queueDigest: queueDigest.digest('hex').slice(0, 16),
        memory: { rssStartMB: Math.round(rss0 / 2 ** 20), rssEndMB: Math.round(process.memoryUsage().rss / 2 ** 20), heapUsedMB: Math.round(process.memoryUsage().heapUsed / 2 ** 20) },
    };
    note('full', summary);
    writeFileSync(join(dir, 'summary.json'), JSON.stringify(summary, null, 1));
    check('full: 0 divergences', c.divergences === 0, JSON.stringify(c.firstDivergences.slice(0, 3)));
    if (done === 'exhausted') {
        const bfs: BfsReport = {
            states: seen.size, edges: c.edges, haltingEdges: c.haltingEdges, halts: c.halts, deadlocks: c.deadlocks, depth: c.depth, frontier: 0,
            exhausted: true, cut: null, seconds: c.seconds, reduction: null, divergences: c.divergences, firstDivergences: c.firstDivergences,
        };
        const report = oracle.report({ bfs });
        check('full: the oracle certifies the full product', report.certified);
        const out = new URL(`${MODEL === 'drone' ? 'dcn-oracle-report' : 'dcn-oracle-report-crossing'}-full.json`, LOGS);
        writeFileSync(out, JSON.stringify({ ...report, planSignature: signature, slices: c.slices, summary }, null, 1));
        note('report', out.pathname);
    } else note('full: not done', `${stop}; run the same command again to resume from ${dir}`);
}

async function main(): Promise<void> {
    const parts = new Set((process.env.ORACLE_PARTS ?? (MODEL === 'drone' ? 'walks,bfs' : 'walks')).split(',').map(x => x.trim()).filter(Boolean));
    const bfsSeconds = Number(process.env.ORACLE_BFS_SECONDS ?? 540);
    const mode = { force: process.env.FORCE === '1' };
    mkdirSync(LOGS, { recursive: true });

    const { scene, input, name } = await loadModel();
    note('model', { model: MODEL, name, file: MODEL === 'crossing' ? CROSSING_FILE : 'DCN_FILE or the committed drone export' });
    if (!input) { check(`the ${name} has a DCN binding`, false); return; }

    // ── the plan, cached on the run signature ──
    const signature = createHash('sha256').update(runSignature(scene.lookup, scene.m1Id, scene.mmId)).digest('hex').slice(0, 16);
    const cache = new URL(`dcn-oracle-plan-${signature}.json`, LOGS);
    let t0 = Date.now();
    const cached = existsSync(cache);
    const plan: EsmPlan = cached ? JSON.parse(readFileSync(cache, 'utf8')) : planDcnToEsm(input);
    if (!cached) writeFileSync(cache, JSON.stringify(plan));
    note('plan', { signature, cached, ms: Date.now() - t0, defects: plan.defects.length });

    // ── the generated ESM ──
    const { parseErrors, res } = await runDcnToEsm(scene, input, plan);
    check('the .jjtl parses and runs with no error', parseErrors.length === 0 && !!res?.success && res.errors.length === 0, JSON.stringify(parseErrors.slice(0, 3)));
    if (!res?.success || !res.targetModel) return;
    const { e } = await materialize(generatedOf(res.targetModel.roots[0]));

    const { oracle, dcn } = oracleOf(scene, input, plan, e, name);
    const enumerations = [...(dcn.model.model.enumerations ?? new Map()).keys()];
    note('bridge', { machines: oracle.bridge.machines.length, pairs: oracle.bridge.machines.map(m => (m.pairs ?? [m]).length), states: oracle.bridge.states.size, variables: oracle.bridge.variables.length, transitions: oracle.bridge.entryOf.size, constants: (oracle.bridge.constants ?? []).map(c => c.name), defects: oracle.bridge.defects });
    note('DCN model enumerations (bindDcn)', enumerations);
    if (plan.defects.length > 0) note(`plan defects (${mode.force ? 'forced' : 'modes skipped'})`, plan.defects);
    check('the bridge has no defect', oracle.bridge.defects.length === 0, JSON.stringify(oracle.bridge.defects.slice(0, 8)));
    if (MODEL === 'drone') check('SensorStatus is an enumeration of the DCN model (no harness binding)', enumerations.includes('SensorStatus'), enumerations.join());

    // ── the full product, opt-in and alone (P-2026-12-01-1041) ──
    if (parts.has('full')) {
        if (parts.size !== 1) { check('the full product runs alone', false, [...parts].join()); return; }
        if (plan.defects.length > 0 && !mode.force) { check('full: skipped, the plan has defects (FORCE=1 to run it)', false); return; }
        runFull(oracle, signature);
        return;
    }

    // ── walks ──
    let walks: WalksReport | undefined;
    const nWalks = MODEL === 'drone' ? 200 : 100;
    if (parts.has('walks')) {
        t0 = Date.now();
        walks = oracle.walks(Array.from({ length: nWalks }, (_, i) => 1000 + i), 500, mode);
        if (walks.skipped) note('walks skipped', walks.skipped);
        const summary = { walks: walks.walks, steps: walks.steps, halts: walks.halts, haltsByReason: walks.haltsByReason, deadlocks: walks.deadlocks, maxed: walks.maxed, entriesTaken: walks.entriesTaken, divergences: walks.divergences, seconds: walks.seconds };
        note('walks', summary);
        note('walks digests', { walksDigest: digest(walks), summaryDigest: digest(summary) });
        check(`${nWalks} seeded walks (1000..${999 + nWalks}, <= 500 steps): 0 divergences`, walks.divergences === 0, JSON.stringify(walks.firstDivergences.slice(0, 3)));
    }

    // ── the reduced BFS ──
    let bfs: BfsReport | undefined;
    if (parts.has('bfs') && MODEL !== 'drone') { check('bfs: refused on the crossing (no slot to drop; ORACLE_PARTS=full)', false); return; }
    if (parts.has('bfs')) {
        const reduction = plan.variables.filter(v => v.feature === 'status').map(v => ({ object: String(v.object), feature: 'status' }));
        note('reduction', reduction);
        check('the reduction drops the four sensor status slots', reduction.length === 4, JSON.stringify(reduction));
        bfs = oracle.bfs({ reduction, maxSeconds: bfsSeconds }, mode);
        if (bfs.skipped) note('bfs skipped', bfs.skipped);
        note('bfs', { states: bfs.states, edges: bfs.edges, haltingEdges: bfs.haltingEdges, halts: bfs.halts, deadlocks: bfs.deadlocks, depth: bfs.depth, frontier: bfs.frontier, exhausted: bfs.exhausted, cut: bfs.cut, seconds: bfs.seconds, divergences: bfs.divergences });
        note('reduction check', { held: bfs.reduction?.held, texts: bfs.reduction?.texts, controlHits: bfs.reduction?.controlHits, reads: bfs.reduction?.reads, unreadable: bfs.reduction?.unreadable });
        check('BFS: 0 divergences', bfs.divergences === 0, JSON.stringify(bfs.firstDivergences.slice(0, 3)));
        check('BFS: the reduction held', bfs.reduction?.held === true);
        check('BFS: exhausted within the cap', bfs.exhausted, `cut ${bfs.cut}`);
    }

    const report = oracle.report({ walks, bfs });
    check('the oracle certifies', report.certified);
    const out = new URL(`${MODEL === 'drone' ? 'dcn-oracle-report' : 'dcn-oracle-report-crossing'}-${[...parts].sort().join('-')}.json`, LOGS);
    writeFileSync(out, JSON.stringify({ ...report, planSignature: signature, enumerations, seeds: `1000..${999 + nWalks}`, maxSteps: 500 }, null, 1));
    note('report', out.pathname);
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
