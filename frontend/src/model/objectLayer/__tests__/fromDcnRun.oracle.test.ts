/**
 * nuXmv parity for front end C (slice 3a, P-2026-12-04-1605): the `.smv` of the
 * ranged drone allows what `dcnNucleus` allows under Interleave.
 *
 * `fixtures/dcn/dcn-oracle.json` is written with OL_WRITE_ORACLE=1 by running
 * nuXmv (NUXMV, else ~/.local/bin/nuXmv) on the generated `.smv` of the reduced
 * copy and of the full drone; read otherwise. Checked here, without nuXmv:
 * - the oracle is current (sha256 of each `.smv`) and its verdicts are the
 *   expected ones;
 * - reduced copy: the reachable set nuXmv prints equals a breadth-first search
 *   of `dcnNucleus` over every event (σ with `halted` false, and σ with `halted`
 *   true for every σ some step halts from). The full drone is not searched here
 *   (2.9e6 states for nuXmv; the search of the nucleus does not fit a test run);
 * - every counterexample is a run of `dcnNucleus`: the same transition at each
 *   step, the same σ after it, the same halt at the same step; for ψ, the first
 *   window an independent reading of the LTLSPEC text finds on the trace is the
 *   first hit `coherenceHits` reports on the replayed configurations.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { coherenceHits } from '../../simulation/dcn/dcnCoherence';
import { dcnNucleus } from '../../simulation/dcn/dcnStep';
import type { DcnNucleus } from '../../simulation/dcn/dcnStep';
import type { HaltReason, NetConfiguration, SimState } from '../../simulation/netTypes';
import { dcnRunToSmv } from '../fromDcnRun';
import type { DcnRunSmvResult } from '../fromDcnRun';
import { loadDroneRun, reachable } from './fixtures/dcn/droneDcn';
import type { DroneRun } from './fixtures/dcn/droneDcn';

type Vals = Record<string, string>;
interface Trace { readonly loop: number | null; readonly states: readonly Vals[]; readonly inputs: readonly Vals[] }
interface Property { readonly kind: string; readonly source: string; readonly holds: boolean; readonly counterexample?: Trace }
interface DroneOracle {
    readonly sha256: string;
    readonly seconds: number;
    readonly reachable: string;
    readonly states?: { readonly count: number; readonly sha256: string };
    readonly properties: readonly Property[];
}
interface Oracle { readonly nuxmv: string; readonly drones: Record<Drone, DroneOracle> }
type Drone = 'reduced' | 'full';
type Smv = Extract<DcnRunSmvResult, { ok: true }>;

const ORACLE_URL = new URL('./fixtures/dcn/dcn-oracle.json', import.meta.url);
const WRITE = Boolean(process.env.OL_WRITE_ORACLE);
const DRONES: readonly Drone[] = ['reduced', 'full'];
/** `INVARSPEC !halted`, φ, persistence, response: discovery §5 and §6. */
const VERDICTS = [false, true, false, false];

const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');

// ── reading the `.smv` and the nuXmv output ─────────────────────────────────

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
    const model = join(tmpdir(), `dcn-oracle-${tag}.smv`);
    const cmd = join(tmpdir(), `dcn-oracle-${tag}.cmd`);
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

function writeOracle(smv: Record<Drone, Smv>): Oracle {
    let version = 'unknown';
    const drones = {} as Record<Drone, DroneOracle>;
    for (const d of DRONES) {
        const decl = declarations(smv[d].smv);
        const t0 = Date.now();
        const out = runNuxmv(smv[d].smv, ['set default_trace_plugin 1', 'go', 'print_reachable_states', 'check_invar', 'check_ltlspec'], d);
        const seconds = (Date.now() - t0) / 1000;
        version = /This is nuXmv (\S+)/.exec(out)?.[1] ?? version;
        const lines = out.split('\n');
        const verdicts: Omit<Property, 'kind' | 'source'>[] = [];
        for (let i = 0; i < lines.length; i++) {
            const m = /^-- (invariant|specification) (.*?) is (true|false)\s*$/.exec(lines[i]);
            if (!m) continue;
            if (m[3] === 'true') { verdicts.push({ holds: true }); continue; }
            const r = parseTrace(lines, i + 2, decl.vars);
            verdicts.push({ holds: false, counterexample: r.trace });
            i = r.next - 1;
        }
        if (verdicts.length !== decl.properties.length) throw new Error(`${d}: ${verdicts.length} verdicts, ${decl.properties.length} properties`);
        const count = /reachable states: (\S+)/.exec(out)?.[1] ?? '?';
        let states: DroneOracle['states'];
        if (d === 'reduced') {
            const all = reachableLines(runNuxmv(smv[d].smv, ['go', 'print_reachable_states -v'], `${d}-reach`), decl.vars);
            states = { count: all.length, sha256: sha256(all.join('\n')) };
        }
        drones[d] = {
            sha256: sha256(smv[d].smv), seconds, reachable: count, ...(states ? { states } : {}),
            properties: decl.properties.map((p, i) => ({ ...p, ...verdicts[i] })),
        };
    }
    return { nuxmv: version, drones };
}

// ── replaying on the nucleus ────────────────────────────────────────────────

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

interface Replay { readonly configurations: NetConfiguration[]; readonly halt: { readonly step: number; readonly reason: HaltReason } | null }

/** `t` run on `n`: each smv step is the nucleus step it names, σ for σ; stops at the first halted state. */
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
    for (let j = 0; j < t.inputs.length; j++) {
        if (t.states[j].halted === 'TRUE') break;
        const { sel, ev } = t.inputs[j];
        const event = ev === 'eps' ? null : smv.trace.events.get(ev);
        if (event === undefined) throw new Error(`${ev}: no trigger`);
        const state = configurations[configurations.length - 1].state;
        const cfg: NetConfiguration = { state, event };
        const candidates = event === null ? [] : n.candidates(cfg, n.guards).candidates;
        const where = `step ${j + 1} (${sel}, ${ev})`;
        if (sel === 'idle') {
            expect(candidates, where).toEqual([]);
            expect(t.states[j + 1].halted, where).toBe('FALSE');
            same(state, t.states[j + 1], where);
            configurations.push(cfg);
            continue;
        }
        const op = smv.names.get(sel);
        if (op?.kind !== 'instance') throw new Error(`${sel}: not an operation`);
        const tid = smv.trace.transitions.get(`${op.object}.${op.operation}`);
        expect(candidates.map(c => c.transition), where).toContain(tid);
        const out = n.step(cfg, tid as string, n.guards, n.actions);
        if (out.kind === 'halted') {
            expect(t.states[j + 1].halted, where).toBe('TRUE');
            same(state, t.states[j + 1], where);
            configurations.push(cfg);
            return { configurations, halt: { step: j + 1, reason: out.reason } };
        }
        expect(out.kind, where).toBe('fired');
        if (out.kind !== 'fired') break;
        expect(t.states[j + 1].halted, where).toBe('FALSE');
        same(out.next.state, t.states[j + 1], where);
        configurations.push(out.next);
    }
    return { configurations, halt: null };
}

// ── an independent reading of the LTLSPEC text ──────────────────────────────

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

let runs: Record<Drone, DroneRun>;
let smvs: Record<Drone, Smv>;
let oracle: Oracle;

beforeAll(async () => {
    const reduced = await loadDroneRun({ reduced: true });
    const full = await loadDroneRun();
    runs = { reduced, full };
    const gen = (r: DroneRun): Smv => {
        const out = dcnRunToSmv(r.step, r.snapshot, { coherence: r.coherence });
        if (!out.ok) throw new Error(JSON.stringify(out.defects));
        return out;
    };
    smvs = { reduced: gen(reduced), full: gen(full) };
    if (WRITE) writeFileSync(ORACLE_URL, `${JSON.stringify(writeOracle(smvs), null, 1)}\n`);
    oracle = JSON.parse(readFileSync(ORACLE_URL, 'utf8')) as Oracle;
}, 120_000);

describe.each(DRONES)('the %s drone against nuXmv', d => {
    it('the oracle is current and its verdicts are the expected ones', () => {
        expect(oracle.drones[d].sha256).toBe(sha256(smvs[d].smv));
        expect(oracle.drones[d].properties.map(p => p.holds)).toEqual(VERDICTS);
    });

    it('INVARSPEC !halted: the counterexample halts the nucleus at the same step', () => {
        const p = oracle.drones[d].properties[0];
        expect(p.source).toBe('!halted');
        const t = p.counterexample as Trace;
        const n = dcnNucleus(runs[d].step, runs[d].snapshot, 'interleave');
        const r = replay(n, smvs[d], t);
        expect(r.halt?.step).toBe(t.states.length - 1);
        expect(r.halt?.reason.kind).toBe('unclassified');
    });

    for (const at of [2, 3]) {
        it(`LTLSPEC ${at - 1}: the first window on the trace is the first ${at === 2 ? 'persistence' : 'response'} hit of the nucleus`, () => {
            const p = oracle.drones[d].properties[at];
            const t = p.counterexample as Trace;
            const ast = parseSmv(p.source);
            if (ast.op !== 'un' || ast.f !== 'G') throw new Error(`not G: ${p.source}`);
            const k = xDepth(ast.a);
            const long = unroll(t, t.states.length + k + 2);
            let first = -1;
            for (let i = 0; i + k < long.states.length && first < 0; i++) if (!evalAt(ast.a, long.states, i)) first = i;
            expect(first).toBeGreaterThanOrEqual(0);
            const n = dcnNucleus(runs[d].step, runs[d].snapshot, 'interleave');
            const r = replay(n, smvs[d], long);
            const kind = at === 2 ? 'persistence' : 'response';
            const hits = coherenceHits(runs[d].coherence, r.configurations).hits.filter(h => h.kind === kind);
            expect(hits[0]?.step).toBe(first + k);
        });
    }
});

describe('the reduced drone: reachable set', () => {
    it('nuXmv reachable states equal a breadth-first search of dcnNucleus', () => {
        const run = runs.reduced;
        const smv = smvs.reduced;
        const n = dcnNucleus(run.step, run.snapshot, 'interleave');
        const events = [...new Set(n.net.transitions.flatMap(t => t.triggers))];
        const out = reachable(run.step, n, events);
        const vars = declarations(smv.smv).vars;
        const keyOf = new Map<string, SimState>(out.states);
        const line = (state: SimState, halted: boolean): string => vars.map(v => {
            if (v === 'halted') return `halted=${halted ? 'TRUE' : 'FALSE'}`;
            const name = smv.names.get(v);
            if (name?.kind !== 'state') throw new Error(v);
            const slot = smv.trace.slots.get(`${name.object}.${name.attribute}`);
            if (!slot) throw new Error(v);
            return `${v}=${smvValue(state.attrs.get(slot.instance)?.get(slot.attr))}`;
        }).join(' ');
        const lines = [
            ...[...keyOf.values()].map(s => line(s, false)),
            ...[...out.halting].map(k => line(keyOf.get(k) as SimState, true)),
        ].sort();
        expect(lines.length).toBe(oracle.drones.reduced.states?.count);
        expect(sha256(lines.join('\n'))).toBe(oracle.drones.reduced.states?.sha256);
    }, 300_000);
});
