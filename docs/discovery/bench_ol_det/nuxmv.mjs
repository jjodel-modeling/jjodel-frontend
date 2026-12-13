#!/usr/bin/env node
/**
 * P-2026-12-13-0146: a copy of P-2026-12-13-0115 bench B (`bench_jjsem/nuxmv.mjs`) run on the two variants written by
 * `gen_det.mjs` next to this file, `<id>.gen.smv` (olToSmv today) and `<id>.det.smv` (deterministic ASSIGN). Changes:
 * the sides, the ids, the output file, and an engine `reach` that prints the reachable set with `-v` and hashes it
 * (sorted state lines over the shared VARs), outside the timed runs. Original header follows.
 * P-2026-12-13-0115, bench B: nuXmv on the generated `.smv` ($TMPDIR/bench_jjsem/gen, written by `build.mjs`) and on
 * the hand `.smv` (`hand/`, written by `hand/gen_hand.mjs`), with the same two INVARSPECs on both sides. Engines: BDD
 * (`compute_reachable`, `check_invar`, `print_bdd_stats`) and IC3 (`build_boolean_model`, `check_invar_ic3`). Each run
 * under `/usr/bin/time -l` (max RSS; `print_usage` reports nothing on macOS) with a 120 s timeout; a timeout is a
 * data point. Median of 3 wall times; a run over 30 s is run once.
 *
 * Usage, from the repo root, after build.mjs: node docs/discovery/bench_jjsem/nuxmv.mjs
 */

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const TMP = join(tmpdir(), 'bench_ol_det');
mkdirSync(TMP, { recursive: true });
const NUXMV = process.env.NUXMV ?? join(homedir(), '.local/bin/nuXmv');
const TIMEOUT = 120_000;

const gcdOf = (a, b) => (b === 0 ? a : gcdOf(b, a % b));
/** One INVARSPEC that holds and one that fails, over the observable variables both sides share. */
function props(id) {
    let m = /^count(\d+)$/.exec(id);
    if (m) return [`count_pc = done -> count_i = ${m[1]}`, `count_i < ${m[1]}`];
    m = /^gcd_(\d+)_(\d+)_w\d+$/.exec(id);
    if (m) { const g = gcdOf(+m[1], +m[2]); return [`gcd_pc = done -> (gcd_a = ${g} & gcd_b = ${g})`, `!(gcd_pc = done)`]; }
    return null;
}
const EXPECT = [true, false];

const ENGINES = {
    bdd: ['go', 'compute_reachable', 'print_reachable_states', 'check_invar', 'print_bdd_stats'],
    ic3: ['go', 'build_boolean_model', 'check_invar_ic3'],
    reach: ['go', 'compute_reachable', 'print_reachable_states -v'],
};

function run(model, engine, tag) {
    const smv = join(TMP, `${tag}.smv`);
    const cmd = join(TMP, `${tag}.cmd`);
    writeFileSync(smv, model);
    writeFileSync(cmd, ['set on_failure_script_quits 1', `read_model -i ${smv}`, ...ENGINES[engine], 'quit', ''].join('\n'));
    const t = performance.now();
    const r = spawnSync('/usr/bin/time', ['-l', NUXMV, '-source', cmd], { encoding: 'utf8', timeout: TIMEOUT, maxBuffer: 1 << 28 });
    const ms = performance.now() - t;
    if (r.error || r.signal) return { timeout: true, ms };
    const out = r.stdout;
    const num = re => { const x = re.exec(out); return x ? Number(x[1]) : undefined; };
    return {
        ms, exit: r.status,
        rssMB: (Number(/(\d+)\s+maximum resident set size/.exec(r.stderr)?.[1] ?? NaN) / 1048576),
        verdicts: [...out.matchAll(/^-- invariant (.*?)\s+is (true|false)/gm)].map(x => ({ p: x[1], holds: x[2] === 'true' })),
        reachable: num(/reachable states: (\d+(?:\.\d+)?(?:e\+\d+)?)/),
        diameter: num(/system diameter: (\d+)/),
        peakNodes: num(/Peak number of nodes: (\d+)/),
        peakLive: num(/Peak number of live nodes: (\d+)/),
        bddVars: num(/Number of BDD variables: (\d+)/),
        reachSet: engine === 'reach' ? reachSet(out) : undefined,
        error: r.status !== 0 ? (out + r.stderr).split('\n').filter(l => /error|cannot|aborting/i.test(l)).slice(0, 3).join(' | ') : undefined,
    };
}

/** The reachable set of `print_reachable_states -v`: one sorted `v=x,...` line per state, sorted, count and sha256. */
function reachSet(out) {
    // nuXmv 2.2.0 indents the header: `  ------- State    1 ------` (a first version anchored at column 0 matched nothing).
    const states = out.split(/^\s*-+ State\s+\d+\s+-+\s*$/m).slice(1).map(s =>
        [...s.matchAll(/^\s+(\w+) = (\S+)$/gm)].map(m => `${m[1]}=${m[2]}`).sort().join(','));
    states.sort();
    return { count: states.length, sha256: createHash('sha256').update(states.join('\n')).digest('hex') };
}

function measure(model, engine, tag) {
    const first = run(model, engine, tag);
    if (engine === 'reach') return { ...first, runs: 1 };
    if (first.timeout || first.ms > 30_000 || first.exit !== 0) return { ...first, runs: 1 };
    const ms = [first.ms, run(model, engine, tag).ms, run(model, engine, tag).ms].sort((a, b) => a - b);
    return { ...first, ms: ms[1], runs: 3 };
}

const IDS = process.argv.slice(2).length > 0 ? process.argv.slice(2) : ['count1000', 'gcd_255_1_w255', 'gcd_1000_1_w1023'];
// Variants to run (gen_det.mjs writes gen, det, deti, detn) and engines, from the environment; default gen,det and all.
const SIDES = (process.env.SIDES ?? 'gen,det').split(',');
const ENGINE_LIST = (process.env.ENGINES ?? Object.keys(ENGINES).join(',')).split(',');
const OUT_NAME = process.env.OUT ?? 'benchDet.json';
const results = [];
for (const id of IDS) {
    const p = props(id);
    const spec = p ? p.map(x => `INVARSPEC ${x};`).join('\n') + '\n' : '';
    const sides = SIDES.map(v => [v, join(HERE, `${id}.${v}.smv`)]);
    for (const [side, file] of sides) {
        if (!existsSync(file)) continue;
        let model = readFileSync(file, 'utf8');
        if (p) model = model.replace(/^INVARSPEC !halted;\n?/m, '') + spec;
        for (const engine of ENGINE_LIST) {
            const r = measure(model, engine, `${id}.${side}.${engine}`);
            if (p && !r.timeout && r.verdicts.length === 2 && r.verdicts.some((v, i) => v.holds !== EXPECT[i])) r.verdictMismatch = true;
            results.push({ id, side, engine, ...r });
            process.stderr.write(`${id} ${side} ${engine} ${r.timeout ? '> 120 s' : `${r.ms.toFixed(0)} ms`}\n`);
        }
    }
}
writeFileSync(join(HERE, 'results', OUT_NAME), JSON.stringify(results, null, 1));
for (const r of results) {
    console.log([r.id.padEnd(20), r.side.padEnd(5), r.engine, r.timeout ? '> 120 s' : `${r.ms.toFixed(0)}ms`, `rss=${r.rssMB?.toFixed(1)}MB`,
        `reach=${r.reachable ?? '-'}`, `diam=${r.diameter ?? '-'}`, `peak=${r.peakNodes ?? '-'}`, `live=${r.peakLive ?? '-'}`, `bddvars=${r.bddVars ?? '-'}`,
        `v=${(r.verdicts ?? []).map(v => (v.holds ? 'T' : 'F')).join('')}`, r.reachSet ? `set=${r.reachSet.count}:${r.reachSet.sha256.slice(0, 16)}` : '', r.verdictMismatch ? 'MISMATCH' : '', r.error ?? ''].join(' '));
}
