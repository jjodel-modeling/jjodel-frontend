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
 * Run (from frontend/): npx --no-install tsx scripts/probe/dcn-oracle-probe.ts
 * Env:  ORACLE_PARTS         `walks`, `bfs`, or both comma-separated (default both)
 *       ORACLE_BFS_SECONDS   the BFS time cap in seconds (default 540)
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { runSignature } from '../../src/components/editor-v2/sim/simBridge.ts';
import { planDcnToEsm } from '../../src/model/dcn/dcnToEsm.ts';
import type { EsmPlan } from '../../src/model/dcn/dcnToEsm.ts';
import type { BfsReport, WalksReport } from '../../src/model/dcn/dcnOracle.ts';
import { generatedOf, materialize, oracleOf, runDcnToEsm } from './dcn-to-esm-probe.ts';
import { loadRangedDrone } from './dcn-drone-ranged-fixture.ts';

const LOGS = new URL('../../../.agent-logs/', import.meta.url);

let failures = 0;
const check = (label: string, ok: boolean, detail = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};
const note = (label: string, d: unknown): void => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);

async function main(): Promise<void> {
    const parts = new Set((process.env.ORACLE_PARTS ?? 'walks,bfs').split(',').map(x => x.trim()).filter(Boolean));
    const bfsSeconds = Number(process.env.ORACLE_BFS_SECONDS ?? 540);
    mkdirSync(LOGS, { recursive: true });

    const { scene, input } = await loadRangedDrone();
    if (!input) { check('the ranged drone has a DCN binding', false); return; }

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

    const { oracle, dcn } = oracleOf(scene, input, plan, e);
    const enumerations = [...(dcn.model.model.enumerations ?? new Map()).keys()];
    note('bridge', { machines: oracle.bridge.machines.length, states: oracle.bridge.states.size, variables: oracle.bridge.variables.length, transitions: oracle.bridge.entryOf.size, constants: (oracle.bridge.constants ?? []).map(c => c.name), defects: oracle.bridge.defects });
    note('DCN model enumerations (bindDcn)', enumerations);
    check('the bridge has no defect', oracle.bridge.defects.length === 0, JSON.stringify(oracle.bridge.defects.slice(0, 8)));
    check('SensorStatus is an enumeration of the DCN model (no harness binding)', enumerations.includes('SensorStatus'), enumerations.join());

    // ── walks ──
    let walks: WalksReport | undefined;
    if (parts.has('walks')) {
        t0 = Date.now();
        walks = oracle.walks(Array.from({ length: 200 }, (_, i) => 1000 + i), 500);
        note('walks', { walks: walks.walks, steps: walks.steps, halts: walks.halts, haltsByReason: walks.haltsByReason, deadlocks: walks.deadlocks, maxed: walks.maxed, entriesTaken: walks.entriesTaken, divergences: walks.divergences, seconds: walks.seconds });
        check('200 seeded walks (1000..1199, <= 500 steps): 0 divergences', walks.divergences === 0, JSON.stringify(walks.firstDivergences.slice(0, 3)));
    }

    // ── the reduced BFS ──
    let bfs: BfsReport | undefined;
    if (parts.has('bfs')) {
        const reduction = plan.variables.filter(v => v.feature === 'status').map(v => ({ object: String(v.object), feature: 'status' }));
        note('reduction', reduction);
        check('the reduction drops the four sensor status slots', reduction.length === 4, JSON.stringify(reduction));
        bfs = oracle.bfs({ reduction, maxSeconds: bfsSeconds });
        note('bfs', { states: bfs.states, edges: bfs.edges, haltingEdges: bfs.haltingEdges, halts: bfs.halts, deadlocks: bfs.deadlocks, depth: bfs.depth, frontier: bfs.frontier, exhausted: bfs.exhausted, cut: bfs.cut, seconds: bfs.seconds, divergences: bfs.divergences });
        note('reduction check', { held: bfs.reduction?.held, texts: bfs.reduction?.texts, controlHits: bfs.reduction?.controlHits, reads: bfs.reduction?.reads, unreadable: bfs.reduction?.unreadable });
        check('BFS: 0 divergences', bfs.divergences === 0, JSON.stringify(bfs.firstDivergences.slice(0, 3)));
        check('BFS: the reduction held', bfs.reduction?.held === true);
        check('BFS: exhausted within the cap', bfs.exhausted, `cut ${bfs.cut}`);
    }

    const report = oracle.report({ walks, bfs });
    check('the oracle certifies', report.certified);
    const out = new URL(`dcn-oracle-report-${[...parts].sort().join('-')}.json`, LOGS);
    writeFileSync(out, JSON.stringify({ ...report, planSignature: signature, enumerations, seeds: '1000..1199', maxSteps: 500 }, null, 1));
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
