/**
 * nuXmv parity for front end C under the Sync step mode (slice 3c,
 * P-2026-12-04-1858; discovery docs/discovery/discovery_2026-12-04_object_layer_dcn_3c.md):
 * the `.smv` of the pipe (`fixtures/dcn/pipeDcn.ts`, `System.step = sync`)
 * allows what `dcnNucleus` allows under Sync.
 *
 * `fixtures/dcn/dcn-pipe-oracle.json` is written with OL_WRITE_PIPE_ORACLE=1 by
 * running nuXmv (NUXMV, else ~/.local/bin/nuXmv); read otherwise. Checked here,
 * without nuXmv:
 * - the oracle is current (sha256 of each `.smv`) and its verdicts are the
 *   expected ones: `!halted` false, the four W6 obligations (R-OL-1) true but
 *   shift2/cap, φ false, ψ false; the witness false under Sync and true on the
 *   same pipe under Interleave (one tick fires one monitor there);
 * - the reachable set nuXmv prints equals a breadth-first search of
 *   `dcnNucleus` under Sync (σ with `halted` false, and σ with `halted` true for
 *   every σ some step halts from);
 * - every counterexample is a run of the nucleus under Sync: an event with no
 *   candidate stutters, otherwise the one candidate `DCN_SYNC_SELECTOR` fires
 *   the real ones in one parallel assignment, σ for σ, the same halt at the
 *   same step; for φ and ψ the first violation an independent reading of the
 *   spec text finds on the trace is the first hit of `coherenceHits`;
 * - the witness counterexample has a tick where `shift1` and `shift2` fire
 *   together, in the `.smv` (s1 and s2 both move) and in the nucleus (both in
 *   the label of one step).
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { coherenceHits } from '../../simulation/dcn/dcnCoherence';
import { DCN_SYNC_SELECTOR, dcnNucleus } from '../../simulation/dcn/dcnStep';
import type { DcnNucleus } from '../../simulation/dcn/dcnStep';
import type { HaltReason, NetConfiguration, SimState, StepOutcome } from '../../simulation/netTypes';
import { dcnRunToSmv } from '../fromDcnRun';
import type { DcnRunSmvResult } from '../fromDcnRun';
import { reachable } from './fixtures/dcn/droneDcn';
import { loadPipeRun } from './fixtures/dcn/pipeDcn';
import type { PipeRun } from './fixtures/dcn/pipeDcn';

type Vals = Record<string, string>;
interface Trace { readonly loop: number | null; readonly states: readonly Vals[]; readonly inputs: readonly Vals[] }
interface Property { readonly kind: string; readonly source: string; readonly holds: boolean; readonly counterexample?: Trace }
interface SyncOracle {
    readonly sha256: string;
    readonly seconds: number;
    readonly reachable: string;
    readonly states: { readonly count: number; readonly sha256: string };
    readonly properties: readonly Property[];
    readonly witness: Property;
}
interface Oracle {
    readonly nuxmv: string;
    readonly sync: SyncOracle;
    readonly interleave: { readonly sha256: string; readonly witness: Property };
}
type Smv = Extract<DcnRunSmvResult, { ok: true }>;

const ORACLE_URL = new URL('./fixtures/dcn/dcn-pipe-oracle.json', import.meta.url);
const WRITE = Boolean(process.env.OL_WRITE_PIPE_ORACLE);
/** `!halted`, feed/drop, clear/shift2, clear/cap, shift2/cap, φ, ψ: in the order of the `.smv`. */
const VERDICTS = [false, true, true, true, false, false, false];
/** Both stages move in one tick: possible only when two viewpoints fire together (Sync). */
const WITNESS = 'G !(pipe_s0 = 2 & pipe_s1 = 1 & pipe_s2 = 0 & X (pipe_s1 = 2 & pipe_s2 = 1 & !halted))';

const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');

// ── reading the `.smv` and the nuXmv output (as fromDcnRun.oracle.test.ts) ──

function declarations(text: string): { vars: string[]; properties: { kind: string; source: string }[] } {
    const vars: string[] = [];
    const properties: { kind: string; source: string }[] = [];
    let section: string | null = null;
    for (const line of text.split('\n')) {
        const prop = /^(INVARSPEC|LTLSPEC)\s+(.*);\s*$/.exec(line);
        if (prop) { properties.push({ kind: prop[1], source: prop[2] }); section = null; continue; }
        const head = /^([A-Z]+)\b/.exec(line);
        if (head) { section = head[1]; continue; }
        const decl = /^\s+([A-Za-z][A-Za-z0-9_]*)\s*:/.exec(line);
        if (decl && section === 'VAR') vars.push(decl[1]);
    }
    return { vars, properties };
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
    const model = join(tmpdir(), `dcn-pipe-oracle-${tag}.smv`);
    const cmd = join(tmpdir(), `dcn-pipe-oracle-${tag}.cmd`);
    writeFileSync(model, smv);
    writeFileSync(cmd, ['set on_failure_script_quits 1', `read_model -i ${model}`, ...commands, 'quit', ''].join('\n'));
    const r = spawnSync(bin, ['-source', cmd], { encoding: 'utf8', maxBuffer: 1 << 30 });
    if (r.status !== 0) throw new Error(`nuXmv ${tag}: exit ${r.status}\n${r.stderr}`);
    return r.stdout;
}

/** Every verdict nuXmv prints, in its order, with the counterexample of each false one. */
function verdicts(out: string, vars: readonly string[]): Omit<Property, 'kind' | 'source'>[] {
    const lines = out.split('\n');
    const all: Omit<Property, 'kind' | 'source'>[] = [];
    for (let i = 0; i < lines.length; i++) {
        const m = /^-- (invariant|specification) (.*?) is (true|false)\s*$/.exec(lines[i]);
        if (!m) continue;
        if (m[3] === 'true') { all.push({ holds: true }); continue; }
        const r = parseTrace(lines, i + 2, vars);
        all.push({ holds: false, counterexample: r.trace });
        i = r.next - 1;
    }
    return all;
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

function writeOracle(sync: Smv, interleave: Smv): Oracle {
    const decl = declarations(sync.smv);
    const t0 = Date.now();
    const out = runNuxmv(sync.smv, ['set default_trace_plugin 1', 'go', 'print_reachable_states', 'check_invar', 'check_ltlspec', `check_ltlspec -p "${WITNESS}"`], 'sync');
    const seconds = (Date.now() - t0) / 1000;
    const version = /This is nuXmv (\S+)/.exec(out)?.[1] ?? 'unknown';
    const found = verdicts(out, decl.vars);
    if (found.length !== decl.properties.length + 1) throw new Error(`sync: ${found.length} verdicts, ${decl.properties.length} properties and a witness`);
    // nuXmv checks every INVARSPEC, then every LTLSPEC, each group in the order of the `.smv`, then the witness.
    const invariants = found.slice(0, decl.properties.filter(p => p.kind === 'INVARSPEC').length);
    const ltl = found.slice(invariants.length, -1);
    let a = 0, b = 0;
    const properties = decl.properties.map(p => ({ ...p, ...(p.kind === 'INVARSPEC' ? invariants[a++] : ltl[b++]) }));
    const all = reachableLines(runNuxmv(sync.smv, ['go', 'print_reachable_states -v'], 'sync-reach'), decl.vars);
    const other = verdicts(runNuxmv(interleave.smv, ['set default_trace_plugin 1', 'go', `check_ltlspec -p "${WITNESS}"`], 'interleave'), declarations(interleave.smv).vars);
    if (other.length !== 1) throw new Error(`interleave: ${other.length} verdicts, expected 1`);
    return {
        nuxmv: version,
        sync: {
            sha256: sha256(sync.smv), seconds, reachable: /reachable states: (\S+)/.exec(out)?.[1] ?? '?',
            states: { count: all.length, sha256: sha256(all.join('\n')) },
            properties, witness: { kind: 'LTLSPEC', source: WITNESS, ...found[found.length - 1] },
        },
        interleave: { sha256: sha256(interleave.smv), witness: { kind: 'LTLSPEC', source: WITNESS, ...other[0] } },
    };
}

// ── replaying on the nucleus under Sync ─────────────────────────────────────

const smvValue = (v: unknown): string => (typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(v));

/** The trace unrolled through its loop to at least `length` states. */
function unroll(t: Trace, length: number): Trace {
    if (t.loop === null || t.states.length >= length) return t;
    const states = [...t.states];
    const inputs = [...t.inputs];
    const n = t.states.length - 1;
    const period = n - t.loop;
    expect(period).toBeGreaterThan(0);
    while (states.length < length) {
        const at = states.length;
        states.push(states[at - period]);
        inputs.push(inputs[at - 1 - period]);
    }
    return { loop: t.loop, states, inputs };
}

interface Step { readonly at: number; readonly before: Vals; readonly after: Vals; readonly out: StepOutcome }
interface Replay {
    readonly configurations: NetConfiguration[];
    readonly steps: Step[];
    readonly halt: { readonly step: number; readonly reason: HaltReason } | null;
}

/** `t` run on `n` under Sync: no `sel`; an event fires the one Sync candidate, or stutters with none. */
function replay(n: DcnNucleus, smv: Smv, t: Trace): Replay {
    const vars = declarations(smv.smv).vars.filter(v => v !== 'halted');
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
    const configurations: NetConfiguration[] = [{ state: n.initial, event: null }];
    const steps: Step[] = [];
    for (let j = 0; j < t.inputs.length; j++) {
        if (t.states[j].halted === 'TRUE') break;
        const { ev } = t.inputs[j];
        expect(t.inputs[j].sel, 'no sel under Sync').toBeUndefined();
        const event = ev === 'eps' ? null : smv.trace.events.get(ev);
        if (event === undefined) throw new Error(`${ev}: no trigger`);
        const state = configurations[configurations.length - 1].state;
        const cfg: NetConfiguration = { state, event };
        const candidates = event === null ? [] : n.candidates(cfg, n.guards).candidates;
        const where = `step ${j + 1} (${ev})`;
        if (candidates.length === 0) {
            expect(t.states[j + 1].halted, where).toBe('FALSE');
            same(state, t.states[j + 1], where);
            configurations.push(cfg);
            continue;
        }
        expect(candidates.map(c => c.transition), where).toEqual([DCN_SYNC_SELECTOR]);
        const out = n.step(cfg, DCN_SYNC_SELECTOR, n.guards, n.actions);
        steps.push({ at: j, before: t.states[j], after: t.states[j + 1], out });
        if (out.kind === 'halted') {
            expect(t.states[j + 1].halted, where).toBe('TRUE');
            same(state, t.states[j + 1], where);
            configurations.push(cfg);
            return { configurations, steps, halt: { step: j + 1, reason: out.reason } };
        }
        expect(out.kind, where).toBe('fired');
        if (out.kind !== 'fired') break;
        expect(t.states[j + 1].halted, where).toBe('FALSE');
        same(out.next.state, t.states[j + 1], where);
        configurations.push(out.next);
    }
    return { configurations, steps, halt: null };
}

// ── an independent reading of the spec text (as fromDcnRun.oracle.test.ts) ──

type Ast = { op: 'lit'; v: string } | { op: 'un'; f: string; a: Ast } | { op: 'bin'; f: string; l: Ast; r: Ast };

function parseSmv(text: string): Ast {
    const toks = text.match(/-?\d+|[A-Za-z_][A-Za-z0-9_]*|<=|>=|!=|->|[()!&|<>=+-]/g) ?? [];
    let i = 0;
    const peek = (): string | undefined => toks[i];
    const eat = (t?: string): string => {
        const x = toks[i++];
        if (t !== undefined && x !== t) throw new Error(`expected ${t}, got ${x} in ${text}`);
        return x;
    };
    const level = (ops: readonly string[], next: () => Ast) => (): Ast => {
        let l = next();
        while (ops.includes(peek() ?? '')) l = { op: 'bin', f: eat(), l, r: next() };
        return l;
    };
    const unary = (): Ast => {
        const t = peek();
        if (t === '!' || t === 'X' || t === 'G' || t === 'F') { eat(); return { op: 'un', f: t, a: unary() }; }
        if (t === '(') { eat(); const e = expr(); eat(')'); return e; }
        return { op: 'lit', v: eat() };
    };
    const add = level(['+', '-'], unary);
    const cmp = level(['=', '!=', '<', '<=', '>', '>='], add);
    const and = level(['&'], cmp);
    const or = level(['|'], and);
    const expr = level(['->'], or);
    const e = expr();
    if (i !== toks.length) throw new Error(`trailing ${toks.slice(i).join(' ')} in ${text}`);
    return e;
}

function evalAt(e: Ast, states: readonly Vals[], at: number): string | number | boolean {
    switch (e.op) {
        case 'lit':
            if (/^-?\d+$/.test(e.v)) return Number(e.v);
            if (e.v === 'TRUE' || e.v === 'FALSE') return e.v === 'TRUE';
            if (e.v in states[at]) {
                const s = states[at][e.v];
                return /^-?\d+$/.test(s) ? Number(s) : s === 'TRUE' || s === 'FALSE' ? s === 'TRUE' : s;
            }
            return e.v;
        case 'un':
            if (e.f === '!') return !evalAt(e.a, states, at);
            if (e.f === 'X') {
                if (at + 1 >= states.length) throw new Error('trace too short');
                return evalAt(e.a, states, at + 1);
            }
            throw new Error(`nested ${e.f}`);
        case 'bin': {
            const l = evalAt(e.l, states, at);
            const r = evalAt(e.r, states, at);
            switch (e.f) {
                case '+': return (l as number) + (r as number);
                case '-': return (l as number) - (r as number);
                case '=': return l === r;
                case '!=': return l !== r;
                case '<': return l < r;
                case '<=': return l <= r;
                case '>': return l > r;
                case '>=': return l >= r;
                case '&': return Boolean(l) && Boolean(r);
                case '|': return Boolean(l) || Boolean(r);
                default: return !l || Boolean(r);
            }
        }
    }
}

function xDepth(e: Ast): number {
    if (e.op === 'lit') return 0;
    if (e.op === 'un') return (e.f === 'X' ? 1 : 0) + xDepth(e.a);
    return Math.max(xDepth(e.l), xDepth(e.r));
}

// ── the tests ───────────────────────────────────────────────────────────────

let run: PipeRun;
let smv: Smv;
let oracle: Oracle;

const nucleus = (): DcnNucleus => dcnNucleus(run.step, run.snapshot, 'sync');
const property = (i: number): Property => oracle.sync.properties[i];

beforeAll(() => {
    run = loadPipeRun();
    const gen = (r: PipeRun): Smv => {
        const out = dcnRunToSmv(r.step, r.snapshot, { coherence: r.coherence });
        if (!out.ok) throw new Error(JSON.stringify(out.defects));
        return out;
    };
    smv = gen(run);
    if (WRITE) writeFileSync(ORACLE_URL, `${JSON.stringify(writeOracle(smv, gen(loadPipeRun({ step: undefined }))), null, 1)}\n`);
    oracle = JSON.parse(readFileSync(ORACLE_URL, 'utf8')) as Oracle;
}, 120_000);

describe('the pipe under Sync against nuXmv', () => {
    it('the oracle is current and its verdicts are the expected ones', () => {
        expect(run.step.policy).toBe('sync');
        expect(oracle.sync.sha256).toBe(sha256(smv.smv));
        expect(oracle.sync.properties.map(p => p.source)).toEqual(declarations(smv.smv).properties.map(p => p.source));
        expect(oracle.sync.properties.map(p => p.holds)).toEqual(VERDICTS);
        expect(oracle.sync.witness.holds).toBe(false);
        const interleave = loadPipeRun({ step: undefined });
        const other = dcnRunToSmv(interleave.step, interleave.snapshot, { coherence: interleave.coherence });
        if (!other.ok) throw new Error(JSON.stringify(other.defects));
        expect(oracle.interleave.sha256).toBe(sha256(other.smv));
        expect(oracle.interleave.witness.holds).toBe(true);
    });

    it('nuXmv reachable states equal a breadth-first search of dcnNucleus under Sync', () => {
        const n = nucleus();
        const events = [...new Set(n.net.transitions.flatMap(t => t.triggers))];
        const out = reachable(run.step, n, events);
        const vars = declarations(smv.smv).vars;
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
        expect(lines.length).toBe(oracle.sync.states.count);
        expect(sha256(lines.join('\n'))).toBe(oracle.sync.states.sha256);
    }, 120_000);

    it('INVARSPEC !halted: the counterexample halts the nucleus at its last step, a double write of s2', () => {
        const p = property(0);
        expect(p.source).toBe('!halted');
        const t = p.counterexample as Trace;
        const r = replay(nucleus(), smv, t);
        expect(r.halt?.step).toBe(t.states.length - 1);
        expect(r.halt?.reason).toEqual({ kind: 'double-assignment', element: 'pipe', attr: 's2' });
    });

    it('the obligation shift2/cap is false: its counterexample is a run of the nucleus that halts on the double write', () => {
        const p = property(4);
        expect(p.source).toBe('G !(en_pipe_shift2 & en_pipe_cap)');
        const r = replay(nucleus(), smv, p.counterexample as Trace);
        expect(r.halt?.reason).toEqual({ kind: 'double-assignment', element: 'pipe', attr: 's2' });
    });

    it('INVARSPEC φ: the first violation on the trace is the first pointwise hit of the nucleus', () => {
        const p = property(5);
        expect(p.kind).toBe('INVARSPEC');
        const t = p.counterexample as Trace;
        const ast = parseSmv(p.source);
        const first = t.states.findIndex((_, i) => !evalAt(ast, t.states, i));
        expect(first).toBe(t.states.length - 1);
        const r = replay(nucleus(), smv, t);
        expect(r.halt).toBeNull();
        expect(coherenceHits(run.coherence, r.configurations).hits.filter(h => h.kind === 'pointwise')[0]?.step).toBe(first);
    });

    it('LTLSPEC ψ: the first window on the trace is the first response hit of the nucleus', () => {
        const p = property(6);
        const t = p.counterexample as Trace;
        const ast = parseSmv(p.source);
        if (ast.op !== 'un' || ast.f !== 'G') throw new Error(`not G: ${p.source}`);
        const k = xDepth(ast.a);
        const long = unroll(t, t.states.length + k + 2);
        let first = -1;
        for (let i = 0; i + k < long.states.length && first < 0; i++) if (!evalAt(ast.a, long.states, i)) first = i;
        expect(first).toBeGreaterThanOrEqual(0);
        const r = replay(nucleus(), smv, long);
        const hits = coherenceHits(run.coherence, r.configurations).hits.filter(h => h.kind === 'response');
        expect(hits[0]?.step).toBe(first + k);
    });

    it('the witness: one tick fires shift1 and shift2 together, in the .smv and in the nucleus', () => {
        const t = oracle.sync.witness.counterexample as Trace;
        const r = replay(nucleus(), smv, t);
        const s = r.steps.find(x => x.before.pipe_s0 === '2' && x.before.pipe_s1 === '1' && x.before.pipe_s2 === '0'
            && x.after.pipe_s1 === '2' && x.after.pipe_s2 === '1' && x.after.halted === 'FALSE');
        if (!s) throw new Error('no step of the witness on the trace');
        expect(s.out.kind).toBe('fired');
        expect(s.out.label.selector).toBe(DCN_SYNC_SELECTOR);
        expect([...s.out.label.candidates].sort()).toEqual([run.idOf('mon_shift1'), run.idOf('mon_shift2')].sort());
    });
});
