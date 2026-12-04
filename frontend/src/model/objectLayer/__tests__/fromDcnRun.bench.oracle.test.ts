/**
 * nuXmv parity for front end C on the bench model with `land` and its
 * redefinition in Flying (slice 3b, P-2026-12-04-1737; discovery
 * docs/discovery/discovery_2026-12-04_object_layer_dcn_3b.md).
 *
 * Three variants of `fixtures/dcn/benchDcn.ts`: `bench` as written (the static
 * `land` has no precondition, so it fires with its redefinition), `pre` (the
 * static `land` needs `speed < 2`, so in Flying at a higher speed the
 * redefinition fires alone), `double` (pre, and the redefinition writes
 * `speed` too, so a firing where both are active is a double write).
 *
 * `fixtures/dcn/dcn-bench-oracle.json` is written with OL_WRITE_BENCH_ORACLE=1
 * by running nuXmv (NUXMV, else ~/.local/bin/nuXmv); read otherwise. Checked
 * here, without nuXmv:
 * - the oracle is current (sha256 of each `.smv`) and its verdicts are false;
 * - the reachable set nuXmv prints equals a breadth-first search of
 *   `dcnNucleus` under Interleave (σ with `halted` false, and σ with `halted`
 *   true for every σ some step halts from);
 * - the counterexample of `INVARSPEC !halted` halts the nucleus at its last step;
 * - the counterexample of each witness (`check_ltlspec -p`, not in the `.smv`)
 *   is a run of the nucleus, and at the `land` step the nucleus does what the
 *   witness names: both contributions (bench), the redefinition alone with the
 *   static guard false (pre), a `double-assignment` halt on `speed` (double).
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { dcnNucleus } from '../../simulation/dcn/dcnStep';
import type { DcnNucleus } from '../../simulation/dcn/dcnStep';
import type { NetConfiguration, SimState, StepOutcome } from '../../simulation/netTypes';
import { dcnRunToSmv } from '../fromDcnRun';
import type { DcnRunSmvResult } from '../fromDcnRun';
import { BENCH_VARIANTS, loadBenchRun } from './fixtures/dcn/benchDcn';
import type { BenchRun, BenchVariant } from './fixtures/dcn/benchDcn';
import { reachable } from './fixtures/dcn/droneDcn';

type Vals = Record<string, string>;
interface Trace { readonly loop: number | null; readonly states: readonly Vals[]; readonly inputs: readonly Vals[] }
/** `source` is the text checked; `printed`, nuXmv's echo of it, when they differ. */
interface Property { readonly source: string; readonly printed?: string; readonly holds: boolean; readonly counterexample?: Trace }
interface VariantOracle {
    readonly sha256: string;
    readonly seconds: number;
    readonly reachable: string;
    readonly states: { readonly count: number; readonly sha256: string };
    readonly invariant: Property;
    readonly witness: Property;
}
interface Oracle { readonly nuxmv: string; readonly variants: Record<Variant, VariantOracle> }
type Variant = BenchVariant;
type Smv = Extract<DcnRunSmvResult, { ok: true }>;

const ORACLE_URL = new URL('./fixtures/dcn/dcn-bench-oracle.json', import.meta.url);
const WRITE = Boolean(process.env.OL_WRITE_BENCH_ORACLE);
const VARIANTS: readonly Variant[] = ['bench', 'pre', 'double'];
/** Each witness is false: its counterexample reaches a `land` step of the kind the variant shows. */
const WITNESS: Record<Variant, string> = {
    bench: 'G !(dji_speed > 0 & dji_distance > 0 & sel = dji_land & X (dji_speed = 0 & dji_distance = 0 & !halted))',
    pre: 'G !(dji_speed >= 2 & dji_distance > 0 & sel = dji_land & X (dji_speed >= 2 & dji_distance = 0 & !halted))',
    double: 'G !(dji_speed = 1 & dji_battery > 0 & sel = dji_land & X halted)',
};

const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');

// ── reading the `.smv` and the nuXmv output (as fromDcnRun.oracle.test.ts) ──

function stateVars(text: string): string[] {
    const vars: string[] = [];
    let section: string | null = null;
    for (const line of text.split('\n')) {
        const head = /^([A-Z]+)\b/.exec(line);
        if (head) { section = head[1]; continue; }
        const decl = /^\s+([A-Za-z][A-Za-z0-9_]*)\s*:/.exec(line);
        if (decl && section === 'VAR') vars.push(decl[1]);
    }
    return vars;
}

function parseTrace(lines: readonly string[], start: number, vars: readonly string[]): { next: number; trace: Trace } {
    const states: Vals[] = [];
    const inputs: Vals[] = [];
    let loop: number | null = null;
    let pendingLoop = false;
    let current: Vals | null = null;
    let i = start;
    for (; i < lines.length; i++) {
        const line = lines[i];
        if (/^-- (invariant|specification)\b/.test(line) || /^nuXmv >/.test(line)) break;
        if (/^\s*-- Loop starts here/.test(line)) { pendingLoop = true; continue; }
        if (/^\s*-> State: \d+\.\d+ <-/.test(line)) {
            current = {};
            if (pendingLoop) { loop = states.length; pendingLoop = false; }
            states.push(current);
            continue;
        }
        if (/^\s*-> Input: \d+\.\d+ <-/.test(line)) { current = {}; inputs.push(current); continue; }
        const kv = /^\s+([A-Za-z][A-Za-z0-9_]*) = (.*?)\s*$/.exec(line);
        if (kv && current) current[kv[1]] = kv[2];
    }
    const pick = (o: Vals, names: readonly string[]): Vals => Object.fromEntries(names.filter(n => n in o).map(n => [n, o[n]]));
    return {
        next: i,
        trace: { loop, states: states.map(s => pick(s, vars)), inputs: inputs.slice(0, Math.max(0, states.length - 1)).map(s => pick(s, ['sel', 'ev'])) },
    };
}

function runNuxmv(smv: string, commands: readonly string[], tag: string): string {
    const bin = process.env.NUXMV ?? join(homedir(), '.local/bin/nuXmv');
    const model = join(tmpdir(), `dcn-bench-oracle-${tag}.smv`);
    const cmd = join(tmpdir(), `dcn-bench-oracle-${tag}.cmd`);
    writeFileSync(model, smv);
    writeFileSync(cmd, ['set on_failure_script_quits 1', `read_model -i ${model}`, ...commands, 'quit', ''].join('\n'));
    const r = spawnSync(bin, ['-source', cmd], { encoding: 'utf8', maxBuffer: 1 << 30 });
    if (r.status !== 0) throw new Error(`nuXmv ${tag}: exit ${r.status}\n${r.stderr}`);
    return r.stdout;
}

/** The reachable states as sorted `var=value` lines over `vars`. */
function reachableLines(out: string, vars: readonly string[]): string[] {
    const states: Vals[] = [];
    let current: Vals | null = null;
    for (const line of out.split('\n')) {
        if (/^\s*-+ State\s+\d+ -+/.test(line)) { current = {}; states.push(current); continue; }
        const kv = /^\s+([A-Za-z][A-Za-z0-9_]*) = (.*?)\s*$/.exec(line);
        if (kv && current) current[kv[1]] = kv[2];
    }
    return states.map(s => vars.map(v => `${v}=${s[v]}`).join(' ')).sort();
}

function writeOracle(smvs: Record<Variant, Smv>): Oracle {
    let version = 'unknown';
    const variants = {} as Record<Variant, VariantOracle>;
    for (const v of VARIANTS) {
        const smv = smvs[v].smv;
        const vars = stateVars(smv);
        const t0 = Date.now();
        const out = runNuxmv(smv, ['set default_trace_plugin 1', 'go', 'print_reachable_states', 'check_invar', `check_ltlspec -p "${WITNESS[v]}"`], v);
        const seconds = (Date.now() - t0) / 1000;
        version = /This is nuXmv (\S+)/.exec(out)?.[1] ?? version;
        const lines = out.split('\n');
        const verdicts: Property[] = [];
        for (let i = 0; i < lines.length; i++) {
            const m = /^-- (invariant|specification) (.*?)\s+is (true|false)\s*$/.exec(lines[i]);
            if (!m) continue;
            if (m[3] === 'true') { verdicts.push({ source: m[2], holds: true }); continue; }
            const r = parseTrace(lines, i + 2, vars);
            verdicts.push({ source: m[2], holds: false, counterexample: r.trace });
            i = r.next - 1;
        }
        if (verdicts.length !== 2) throw new Error(`${v}: ${verdicts.length} verdicts, expected 2`);
        const all = reachableLines(runNuxmv(smv, ['go', 'print_reachable_states -v'], `${v}-reach`), vars);
        variants[v] = {
            sha256: sha256(smv), seconds, reachable: /reachable states: (\S+)/.exec(out)?.[1] ?? '?',
            states: { count: all.length, sha256: sha256(all.join('\n')) },
            invariant: verdicts[0], witness: { ...verdicts[1], source: WITNESS[v], printed: verdicts[1].source },
        };
    }
    return { nuxmv: version, variants };
}

// ── replaying on the nucleus ────────────────────────────────────────────────

const smvValue = (v: unknown): string => (typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(v));

interface Step { readonly at: number; readonly sel: string; readonly before: Vals; readonly after: Vals; readonly out: StepOutcome }
interface Replay { readonly steps: Step[]; readonly halt: number | null }

/** `t` run on `n`: each smv step is the nucleus step it names, σ for σ; stops at the first halted state. */
function replay(n: DcnNucleus, smv: Smv, t: Trace): Replay {
    const vars = stateVars(smv.smv).filter(v => v !== 'halted');
    const slotOf = (v: string): { instance: string; attr: string } => {
        const name = smv.names.get(v);
        if (name?.kind !== 'state') throw new Error(`${v}: not a state variable`);
        const slot = smv.trace.slots.get(`${name.object}.${name.attribute}`);
        if (!slot) throw new Error(`${v}: no slot`);
        return slot;
    };
    const same = (state: SimState, s: Vals, where: string): void => {
        for (const v of vars) {
            const { instance, attr } = slotOf(v);
            expect(smvValue(state.attrs.get(instance)?.get(attr)), `${where}: ${v}`).toBe(s[v]);
        }
    };
    same(n.initial, t.states[0], 'state 0');
    expect(t.states[0].halted).toBe('FALSE');
    const steps: Step[] = [];
    let state = n.initial;
    for (let j = 0; j < t.inputs.length; j++) {
        if (t.states[j].halted === 'TRUE') break;
        const { sel, ev } = t.inputs[j];
        const event = ev === 'eps' ? null : smv.trace.events.get(ev);
        if (event === undefined) throw new Error(`${ev}: no trigger`);
        const cfg: NetConfiguration = { state, event };
        const candidates = event === null ? [] : n.candidates(cfg, n.guards).candidates;
        const where = `step ${j + 1} (${sel}, ${ev})`;
        if (sel === 'idle') {
            expect(candidates, where).toEqual([]);
            expect(t.states[j + 1].halted, where).toBe('FALSE');
            same(state, t.states[j + 1], where);
            continue;
        }
        const op = smv.names.get(sel);
        if (op?.kind !== 'instance') throw new Error(`${sel}: not an operation`);
        const tid = smv.trace.transitions.get(`${op.object}.${op.operation}`);
        expect(candidates.map(c => c.transition), where).toContain(tid);
        const out = n.step(cfg, tid as string, n.guards, n.actions);
        steps.push({ at: j, sel, before: t.states[j], after: t.states[j + 1], out });
        if (out.kind === 'halted') {
            expect(t.states[j + 1].halted, where).toBe('TRUE');
            same(state, t.states[j + 1], where);
            return { steps, halt: j + 1 };
        }
        expect(out.kind, where).toBe('fired');
        if (out.kind !== 'fired') break;
        expect(t.states[j + 1].halted, where).toBe('FALSE');
        same(out.next.state, t.states[j + 1], where);
        state = out.next.state;
    }
    return { steps, halt: null };
}

// ── the tests ───────────────────────────────────────────────────────────────

let runs: Record<Variant, BenchRun>;
let smvs: Record<Variant, Smv>;
let oracle: Oracle;

beforeAll(() => {
    runs = {} as Record<Variant, BenchRun>;
    smvs = {} as Record<Variant, Smv>;
    for (const v of VARIANTS) {
        runs[v] = loadBenchRun(BENCH_VARIANTS[v]);
        const out = dcnRunToSmv(runs[v].step, runs[v].snapshot);
        if (!out.ok) throw new Error(JSON.stringify(out.defects));
        smvs[v] = out;
    }
    if (WRITE) writeFileSync(ORACLE_URL, `${JSON.stringify(writeOracle(smvs), null, 1)}\n`);
    oracle = JSON.parse(readFileSync(ORACLE_URL, 'utf8')) as Oracle;
}, 120_000);

/** The `land` step of the witness: the first `sel = dji_land` step whose pre- and post-state satisfy it. */
function landStep(r: Replay, holds: (s: Step) => boolean): Step {
    const s = r.steps.find(x => x.sel === 'dji_land' && holds(x));
    if (!s) throw new Error('no land step of the witness on the trace');
    return s;
}

const num = (s: Vals, v: string): number => Number(s[v]);

describe.each(VARIANTS)('the %s bench against nuXmv', v => {
    it('the oracle is current and both verdicts are false', () => {
        expect(oracle.variants[v].sha256).toBe(sha256(smvs[v].smv));
        expect(oracle.variants[v].invariant.source).toBe('!halted');
        expect(oracle.variants[v].witness.source).toBe(WITNESS[v]);
        expect([oracle.variants[v].invariant.holds, oracle.variants[v].witness.holds]).toEqual([false, false]);
    });

    it('INVARSPEC !halted: the counterexample halts the nucleus at its last step', () => {
        const t = oracle.variants[v].invariant.counterexample as Trace;
        const r = replay(dcnNucleus(runs[v].step, runs[v].snapshot, 'interleave'), smvs[v], t);
        expect(r.halt).toBe(t.states.length - 1);
    });

    it('nuXmv reachable states equal a breadth-first search of dcnNucleus', () => {
        const run = runs[v];
        const smv = smvs[v];
        const n = dcnNucleus(run.step, run.snapshot, 'interleave');
        const events = [...new Set(n.net.transitions.flatMap(t => t.triggers))];
        const out = reachable(run.step, n, events);
        const vars = stateVars(smv.smv);
        const line = (state: SimState, halted: boolean): string => vars.map(x => {
            if (x === 'halted') return `halted=${halted ? 'TRUE' : 'FALSE'}`;
            const name = smv.names.get(x);
            if (name?.kind !== 'state') throw new Error(x);
            const slot = smv.trace.slots.get(`${name.object}.${name.attribute}`);
            if (!slot) throw new Error(x);
            return `${x}=${smvValue(state.attrs.get(slot.instance)?.get(slot.attr))}`;
        }).join(' ');
        const lines = [
            ...[...out.states.values()].map(s => line(s, false)),
            ...[...out.halting].map(k => line(out.states.get(k) as SimState, true)),
        ].sort();
        expect(lines.length).toBe(oracle.variants[v].states.count);
        expect(sha256(lines.join('\n'))).toBe(oracle.variants[v].states.sha256);
    }, 120_000);
});

describe('the witnesses replayed on the nucleus', () => {
    const run = (v: Variant): Replay => replay(dcnNucleus(runs[v].step, runs[v].snapshot, 'interleave'), smvs[v], oracle.variants[v].witness.counterexample as Trace);

    it('bench: land in Flying fires the static operation and its redefinition in one step', () => {
        const s = landStep(run('bench'), x => num(x.before, 'dji_speed') > 0 && num(x.before, 'dji_distance') > 0);
        expect(s.out.kind).toBe('fired');
        expect([...s.out.label.candidates].sort()).toEqual([runs.bench.idOf('dji', 'op_Drone_land'), runs.bench.idOf('dji', 'op_Flying_land')].sort());
        expect([s.after.dji_speed, s.after.dji_distance, s.after.halted]).toEqual(['0', '0', 'FALSE']);
    });

    it('pre: the static guard is false and the redefinition fires alone', () => {
        const s = landStep(run('pre'), x => num(x.before, 'dji_speed') >= 2 && num(x.before, 'dji_distance') > 0);
        expect(s.out.kind).toBe('fired');
        expect(s.out.label.candidates).toEqual([runs.pre.idOf('dji', 'op_Flying_land')]);
        expect(s.after.dji_speed).toBe(s.before.dji_speed);
        expect([s.after.dji_distance, s.after.halted]).toEqual(['0', 'FALSE']);
    });

    it('double: two active contributions write speed, and the nucleus halts on the same step', () => {
        const r = run('double');
        const s = landStep(r, x => x.before.dji_speed === '1' && num(x.before, 'dji_battery') > 0);
        expect(r.halt).toBe(s.at + 1);
        expect(s.out.kind).toBe('halted');
        if (s.out.kind === 'halted') expect(s.out.reason).toEqual({ kind: 'double-assignment', element: 'dji', attr: 'speed' });
    });
});
