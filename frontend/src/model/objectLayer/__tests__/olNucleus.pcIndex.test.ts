/**
 * The position index of the OL nucleus (P-2026-12-13-0145): the guard scan asks only the instances whose guard can
 * hold at the current value of the designated position variable, plus the residual ones, and `step` reuses the scan
 * of the `candidates` call before it. Neither is observable: on seeded random walks of 200 steps the nucleus with the
 * index and the nucleus without it give equal candidate sets and equal step outcomes, labels included. The guard
 * calls are counted to show the index is in use where a position exists and empty where none does.
 */

import { describe, expect, it } from 'vitest';
import type { ActionOracle, GuardOracle, NetConfiguration, SimStateAccess, SimValue } from '../../simulation/netTypes';
import { compileOpsem } from '../../opsem/opsemCompile';
import { tiny, tinyFile } from '../../opsem/__tests__/tinyFixture';
import { olNucleus } from '../olNucleus';
import type { OlFreeVariable, OlNucleus } from '../olNucleus';
import type { OlProgram, OlType } from '../olTypes';
import { act, expr, range, state } from './fixtures/olFixture';

// ── fixtures ────────────────────────────────────────────────────────────────

/** A JjSem Tiny program compiled to OL-Core: one object, a `pc`, every guard `self.[pc] == '<lit>' and ...`. */
function tinyProgram(file: string): OlProgram {
    const t = tiny();
    const compiled = compileOpsem(tinyFile('tiny.opsem'), t.mm, t.parse(tinyFile(file)));
    if (!compiled.ok || !compiled.program) throw new Error(`${file}: ${JSON.stringify(compiled.diagnostics)}`);
    return compiled.program;
}

const mode: OlType = { kind: 'enum', literals: ['a', 'b', 'c'] };

/**
 * Two objects with an enum `s`: the designated variable is one object's `s`, the other object's tests are residual;
 * `back` reads an input (residual, so an unanswered input stays a defect), `tock` is triggered and has the literal on
 * the left, `dec` has no position conjunct at all.
 */
const modes = (stepMode?: 'sync'): OlProgram => ({
    name: 'modes',
    ...(stepMode ? { stepMode } : {}),
    inputs: [{ name: 'go', type: { kind: 'boolean' } }],
    events: [{ name: 'tick' }],
    classes: [{
        name: 'M',
        features: [state('s', mode, "'a'"), state('x', range(0, 3), '0')],
        operations: [
            { name: 'inc', pre: expr("self.[s] == 'a' and self.[x] < 3"), body: [act('self.[x] := self.[x] + 1')] },
            { name: 'adv', pre: expr("self.[s] == 'a' and self.[x] == 3"), body: [act("self.[s] := 'b'")] },
            { name: 'back', pre: expr("self.[s] == 'b' and input.go"), body: [act("self.[s] := 'a'")] },
            { name: 'toC', pre: expr("self.[s] == 'b' and not input.go"), body: [act("self.[s] := 'c'")] },
            { name: 'tock', triggers: ['tick'], pre: expr("'c' == self.[s]"), body: [act("self.[s] := 'a'")] },
            { name: 'dec', pre: expr("self.[x] > 0 and self.[s] == 'c'"), body: [act('self.[x] := self.[x] - 1')] },
        ],
    }],
    objects: [{ name: 'm1', class: 'M' }, { name: 'm2', class: 'M' }, { name: 'm3', class: 'M' }],
});

/** No enum anywhere: the index is empty. */
const counter: OlProgram = {
    name: 'counter',
    classes: [{
        name: 'C',
        features: [state('n', range(0, 3), '0')],
        operations: [
            { name: 'inc', pre: expr('self.[n] < 3'), body: [act('self.[n] := self.[n] + 1')] },
            { name: 'reset', pre: expr('self.[n] == 3'), body: [act('self.[n] := 0')] },
        ],
    }],
    objects: [{ name: 'c', class: 'C' }, { name: 'd', class: 'C' }],
};

// ── helpers ─────────────────────────────────────────────────────────────────

/** mulberry32: a seeded generator, so a failing walk replays. */
function rng(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];

function drawFrom(r: () => number, v: OlFreeVariable): SimValue {
    switch (v.type.kind) {
        case 'boolean': return r() < 0.5;
        case 'range': return v.type.lo + Math.floor(r() * (v.type.hi - v.type.lo + 1));
        case 'enum': return pick(r, v.type.literals);
        default: throw new Error(`no draw for ${v.type.kind}`);
    }
}

/** The same program twice, with and without the index, σ0 drawn once and shared. */
function pair(program: OlProgram, r: () => number): { on: OlNucleus; off: OlNucleus } {
    const drawn = new Map<string, SimValue>();
    const choose = (v: OlFreeVariable): SimValue => {
        const key = `${v.object}.${v.attribute}`;
        if (!drawn.has(key)) drawn.set(key, drawFrom(r, v));
        return drawn.get(key)!;
    };
    const make = (positionIndex: boolean): OlNucleus => {
        const res = olNucleus(program, { choose, positionIndex });
        if (!res.ok) throw new Error(res.defects.map(d => `${d.code}: ${d.message}`).join('\n'));
        return res.nucleus;
    };
    return { on: make(true), off: make(false) };
}

/** The nucleus's oracles, with `go` answered (or left unanswered), counting the guard calls. */
function oracles(n: OlNucleus, go: boolean | undefined, calls: { n: number }): { g: GuardOracle; a: ActionOracle } {
    const modelId = n.net.modelId;
    const over = (s: SimStateAccess): SimStateAccess =>
        (go === undefined ? s : { ...s, read: (e, a) => (e === modelId && a === 'go' ? go : s.read(e, a)) });
    return {
        g: (site, e, s) => { calls.n++; return n.guards(site, e, over(s)); },
        a: (site, e, s) => n.actions(site, e, over(s)),
    };
}

/**
 * A seeded walk of `steps` steps driving both nuclei with the same choices; every candidate set and every outcome
 * compared. A halt, an inadmissible selector or a stuck run restarts from a fresh σ0 (a fresh pair when σ0 is drawn).
 */
function walk(program: OlProgram, seed: number, steps: number): { on: number; off: number; fired: number } {
    const r = rng(seed);
    let { on, off } = pair(program, r);
    let cOn: NetConfiguration = { state: on.initial, event: null };
    let cOff: NetConfiguration = { state: off.initial, event: null };
    const events = [null, ...on.program.events];
    const callsOn = { n: 0 };
    const callsOff = { n: 0 };
    // `on`: one oracle per input answer, kept across steps, so its memo is keyed by state and event. `off`, the
    // reference: a fresh oracle on every call, so it never hits the memo and scans every guard every time.
    let kept = new Map<string, ReturnType<typeof oracles>>();
    let fired = 0;
    for (let i = 0; i < steps; i++) {
        const event = pick(r, events);
        cOn = { state: cOn.state, event };
        cOff = { state: cOff.state, event };
        const go = on.program.inputs.length === 0 ? undefined : pick(r, [undefined, true, false]);
        const k = String(go);
        if (!kept.has(k)) kept.set(k, oracles(on, go, callsOn));
        const oOn = kept.get(k)!;
        const fresh = (): ReturnType<typeof oracles> => oracles(off, go, callsOff);
        const asked = r() < 0.8; // sometimes `step` without a `candidates` call before it
        let selectors: (string | null)[] = [null, ...on.net.transitions.map(t => t.id), 'ol-sync'];
        if (asked) {
            const csOn = on.candidates(cOn, oOn.g);
            const csOff = off.candidates(cOff, fresh().g);
            expect(csOn).toEqual(csOff);
            // and asked twice on one configuration, the memo answers the same
            expect(on.candidates(cOn, oOn.g)).toEqual(csOff);
            if (csOn.candidates.length > 0 && r() < 0.85) selectors = csOn.candidates.map(c => c.transition);
        }
        const selector = pick(r, selectors);
        const outOn = on.step(cOn, selector, oOn.g, oOn.a);
        const oOff = fresh();
        const outOff = off.step(cOff, selector, oOff.g, oOff.a);
        expect(outOn).toEqual(outOff);
        if (outOn.kind === 'fired') fired++;
        const restart = outOn.kind === 'inadmissible' || outOn.kind === 'halted'
            || (outOn.kind === 'quiescence' && r() < 0.3) || on.terminated(outOn.next.state);
        if (restart) {
            ({ on, off } = pair(program, r));
            kept = new Map();
            cOn = { state: on.initial, event: null };
            cOff = { state: off.initial, event: null };
            continue;
        }
        cOn = outOn.next;
        cOff = outOff.kind === 'inadmissible' ? cOff : outOff.next;
    }
    return { on: callsOn.n, off: callsOff.n, fired };
}

/** The guards one `candidates` call asks on σ0 under ε, with a fresh oracle. */
function guardsOfOneScan(n: OlNucleus): number {
    const calls = { n: 0 };
    n.candidates({ state: n.initial, event: null }, oracles(n, undefined, calls).g);
    return calls.n;
}

// ── the tests ───────────────────────────────────────────────────────────────

describe('olNucleus position index (P-2026-12-13-0145): unobservable, and in use where a pc exists', () => {
    it('gcd.tiny: equal candidates and outcomes with and without the index, fewer guards asked (mutants: the bucket test inverted, a skipped guard left out of evaluated, the memo blind to σ)', () => {
        const p = tinyProgram('gcd.tiny');
        for (const seed of [1, 2, 3]) {
            const calls = walk(p, seed, 200);
            expect(calls.fired).toBeGreaterThan(20);
            expect(calls.on).toBeLessThan(calls.off);
        }
    });

    it('gcd_free.tiny, σ0 drawn per run: equal on 200-step walks (mutants: the bucket test inverted, a skipped guard left out of evaluated, the memo blind to σ)', () => {
        const p = tinyProgram('gcd_free.tiny');
        for (const seed of [11, 12, 13]) {
            const calls = walk(p, seed, 200);
            expect(calls.fired).toBeGreaterThan(20);
            expect(calls.on).toBeLessThan(calls.off);
        }
    });

    it('enum program with residual instances, inputs and events, Interleave: equal (mutants: an input-reading guard indexed, the memo blind to the event or to σ)', () => {
        for (const seed of [21, 22, 23]) {
            const calls = walk(modes(), seed, 200);
            expect(calls.fired).toBeGreaterThan(20);
            expect(calls.on).toBeLessThan(calls.off);
        }
    });

    it('the same program under Sync: equal (mutants: an input-reading guard indexed, the memo blind to the event)', () => {
        for (const seed of [31, 32]) {
            const calls = walk(modes('sync'), seed, 200);
            expect(calls.fired).toBeGreaterThan(20);
        }
    });

    it('no enum position (a Petri-like counter): equal on walks, and one scan asks every guard, as before the index', () => {
        for (const seed of [41, 42]) {
            const calls = walk(counter, seed, 200);
            expect(calls.fired).toBeGreaterThan(20);
        }
        const { on, off } = pair(counter, rng(43));
        expect(guardsOfOneScan(on)).toBe(on.program.operations.length);
        expect(guardsOfOneScan(off)).toBe(off.program.operations.length);
    });

    it('a pc program: one scan asks only the bucket of the current pc plus the residual (mutant: the index never built)', () => {
        const { on, off } = pair(tinyProgram('gcd.tiny'), rng(44));
        expect(guardsOfOneScan(off)).toBe(off.program.operations.length);
        // every Tiny guard tests the pc, and at σ0 one position is current: its rules alone are asked
        expect(guardsOfOneScan(on)).toBeLessThan(on.program.operations.length);
        expect(guardsOfOneScan(on)).toBeGreaterThan(0);
    });

    it('one scan per step: step after candidates on the same configuration and oracle asks no guard again (mutant: the memo dropped)', () => {
        const { on } = pair(tinyProgram('gcd.tiny'), rng(5));
        const calls = { n: 0 };
        const { g, a } = oracles(on, undefined, calls);
        const cfg: NetConfiguration = { state: on.initial, event: null };
        const cs = on.candidates(cfg, g);
        const afterCandidates = calls.n;
        expect(afterCandidates).toBeGreaterThan(0);
        const out = on.step(cfg, cs.candidates[0].transition, g, a);
        expect(out.kind).toBe('fired');
        expect(calls.n).toBe(afterCandidates);
        // a fresh oracle (an input overlay) is another key: it scans again
        const other = oracles(on, undefined, calls);
        on.step(cfg, cs.candidates[0].transition, other.g, other.a);
        expect(calls.n).toBeGreaterThan(afterCandidates);
    });
});
