/**
 * The OL nucleus (R-OL-22, lane L1, P-2026-12-05-0253; discovery docs/discovery/discovery_2026-12-05_ol_nucleus.md).
 * The counterexamples of the pilots are replayed on it by `smvOracle.test.ts`; here the semantics the oracle
 * suite does not reach (choosers, termination, halts, Sync collisions, id stability) and the reachable sets of
 * the DCN fixtures, by hash against the nuXmv sets already recorded there. Each test name says which mutation
 * kills it; the bench is in the commit message.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { SimState, SimValue, StepOutcome } from '../../simulation/netTypes';
import { fromDcnRun } from '../fromDcnRun';
import { OL_SYNC_SELECTOR, olNucleus, olTransitionId } from '../olNucleus';
import type { OlFreeVariable, OlNucleus } from '../olNucleus';
import { olToSmv } from '../olToSmv';
import type { OlProgram } from '../olTypes';
import { act, expr, range, state } from './fixtures/olFixture';
import { BENCH_VARIANTS, loadBenchRun } from './fixtures/dcn/benchDcn';
import type { BenchVariant } from './fixtures/dcn/benchDcn';
import { loadPipeRun } from './fixtures/dcn/pipeDcn';

// ── fixtures (copied from olInitialTerminated.test.ts and olHalts.test.ts: importing a test file runs its suite) ──

/** A counter whose `n` has no initial value: `inc` below 3, `reset` at 3. */
const freeCounter: OlProgram = {
    name: 'free',
    classes: [{
        name: 'C',
        features: [state('n', range(0, 3)), state('m', range(0, 1), '1')],
        operations: [
            { name: 'inc', pre: expr('self.[n] < 3'), body: [act('self.[n] := self.[n] + 1')] },
            { name: 'reset', pre: expr('self.[n] == 3'), body: [act('self.[n] := 0')] },
        ],
    }],
    objects: [{ name: 'c', class: 'C' }],
};

/** A counter that stops at 3 and says so. */
const countTo3: OlProgram = {
    name: 'countTo3',
    classes: [{
        name: 'C',
        features: [state('n', range(0, 3))],
        operations: [{ name: 'inc', pre: expr('self.[n] < 3'), body: [act('self.[n] := self.[n] + 1')] }],
    }],
    objects: [{ name: 'c', class: 'C', values: [{ feature: 'n', expr: expr('0') }] }],
    terminatedWhen: expr('c.[n] == 3'),
};

/** A counter: `inc` below 3, `reset` at 3. */
const counter: OlProgram = {
    name: 'counter',
    classes: [{
        name: 'C',
        features: [state('n', range(0, 3))],
        operations: [
            { name: 'inc', pre: expr('self.[n] < 3'), body: [act('self.[n] := self.[n] + 1')] },
            { name: 'reset', pre: expr('self.[n] == 3'), body: [act('self.[n] := 0')] },
        ],
    }],
    objects: [{ name: 'c', class: 'C', values: [{ feature: 'n', expr: expr('0') }] }],
};

const withInc = (p: OlProgram, extra: Record<string, unknown>): OlProgram => ({
    ...p,
    classes: p.classes.map(c => ({ ...c, operations: c.operations!.map(o => (o.name === 'inc' ? { ...o, ...extra } : o)) })),
});

// ── helpers ─────────────────────────────────────────────────────────────────

function nucleusOf(p: OlProgram, choose?: (v: OlFreeVariable) => SimValue): OlNucleus {
    const r = olNucleus(p, { choose });
    if (!r.ok) throw new Error(r.defects.map(d => `${d.code}: ${d.message}`).join('\n'));
    return r.nucleus;
}

const read = (s: SimState, object: string, attr: string): SimValue | undefined => s.attrs.get(object)?.get(attr);

/** Fires `selectors` in turn from σ0 under ε; stops at the first outcome that is not `fired`. */
function run(n: OlNucleus, selectors: readonly (string | null)[]): { states: SimState[]; last: StepOutcome | null } {
    let state = n.initial;
    const states = [state];
    let last: StepOutcome | null = null;
    for (const sel of selectors) {
        last = n.step({ state, event: null }, sel, n.guards, n.actions);
        if (last.kind !== 'fired') break;
        state = last.next.state;
        states.push(state);
    }
    return { states, last };
}

const inc = olTransitionId('c', 'inc');

// ── R-OL-20: σ0 from the chooser ────────────────────────────────────────────

describe('olNucleus: a variable without initial value takes the chooser\'s value (R-OL-20)', () => {
    it('two choosers give two different traces (mutant: the chooser ignored, a fixed value used)', () => {
        const asked: string[] = [];
        const low = nucleusOf(freeCounter, v => { asked.push(`${v.object}.${v.attribute}`); return 0; });
        const high = nucleusOf(freeCounter, () => 2);
        expect(asked).toEqual(['c.n']);
        expect(read(low.initial, 'c', 'n')).toBe(0);
        expect(read(high.initial, 'c', 'n')).toBe(2);
        expect(read(low.initial, 'c', 'm')).toBe(1);
        expect(run(low, [inc, inc]).states.map(s => read(s, 'c', 'n'))).toEqual([0, 1, 2]);
        expect(run(high, [inc, inc]).states.map(s => read(s, 'c', 'n'))).toEqual([2, 3]);
        expect(run(high, [inc, inc]).last?.kind).toBe('inadmissible');
    });

    it('refuses a free variable with no chooser, and a chosen value outside the domain (mutant: the domain check of σ0 dropped)', () => {
        const none = olNucleus(freeCounter);
        expect(none.ok).toBe(false);
        if (!none.ok) expect(none.defects.map(d => d.code)).toEqual(['no-choice']);
        const out = olNucleus(freeCounter, { choose: () => 9 });
        expect(out.ok).toBe(false);
        if (!out.ok) expect(out.defects.map(d => d.code)).toEqual(['initial']);
    });
});

// ── R-OL-21: Terminated, not Deadlock ───────────────────────────────────────

describe('olNucleus: terminatedWhen (R-OL-21)', () => {
    it('countTo3 is terminated at n = 3 and not before (mutant: terminated always false)', () => {
        const n = nucleusOf(countTo3);
        const { states } = run(n, [inc, inc, inc]);
        expect(states.map(s => read(s, 'c', 'n'))).toEqual([0, 1, 2, 3]);
        expect(states.map(s => n.terminated!(s))).toEqual([false, false, false, true]);
        const end = n.candidates({ state: states[3], event: null }, n.guards);
        expect(end).toMatchObject({ terminated: true, candidates: [] });
        expect(n.step({ state: states[3], event: null }, null, n.guards, n.actions).kind).toBe('quiescence');
        expect(n.structuralInputs(states[3]).epsilon).toBe(false);
    });

    it('a predicate that holds with an instance enabled is not termination (mutant: the enabledness check dropped)', () => {
        const n = nucleusOf({ ...countTo3, terminatedWhen: expr('c.[n] >= 2') });
        const { states } = run(n, [inc, inc]);
        expect(n.terminated!(states[2])).toBe(false);
        expect(n.candidates({ state: states[2], event: null }, n.guards).candidates.map(c => c.transition)).toEqual([inc]);
    });
});

// ── halts ───────────────────────────────────────────────────────────────────

describe('olNucleus: halts keep σ and name their reason', () => {
    it('a value outside its range halts with reason domain (mutant: the domain check dropped)', () => {
        const n = nucleusOf(withInc(counter, { pre: expr('true') }));
        const { states, last } = run(n, [inc, inc, inc, inc]);
        expect(states.map(s => read(s, 'c', 'n'))).toEqual([0, 1, 2, 3]);
        expect(last?.kind).toBe('halted');
        if (last?.kind === 'halted') {
            expect(last.reason).toEqual({ kind: 'domain', element: 'c', attr: 'n', value: 4 });
            expect(read(last.next.state, 'c', 'n')).toBe(3);
        }
    });

    it('halt: the first firing halts (mutant: explicitHalt always false)', () => {
        const { states, last } = run(nucleusOf(withInc(counter, { halt: true })), [inc]);
        expect(states).toHaveLength(1);
        expect(last).toMatchObject({ kind: 'halted', reason: { kind: 'ol-halt', cause: 'halt', transition: inc } });
    });

    it('haltWhen is read on σ: inc halts when it fires from n = 2 (mutant: read on σ′)', () => {
        const { states, last } = run(nucleusOf(withInc(counter, { haltWhen: expr('self.[n] == 2') })), [inc, inc, inc]);
        expect(states.map(s => read(s, 'c', 'n'))).toEqual([0, 1, 2]);
        expect(last).toMatchObject({ kind: 'halted', reason: { kind: 'ol-halt', cause: 'haltWhen', transition: inc } });
    });

    it('haltUnless is read on σ′: the step into n = 2 halts (mutant: read on σ)', () => {
        const { states, last } = run(nucleusOf({ ...counter, haltUnless: [expr('c.[n] != 2')] }), [inc, inc]);
        expect(states.map(s => read(s, 'c', 'n'))).toEqual([0, 1]);
        expect(last).toMatchObject({ kind: 'halted', reason: { kind: 'ol-halt', cause: 'haltUnless', transition: null, index: 0 } });
        if (last?.kind === 'halted') expect(read(last.next.state, 'c', 'n')).toBe(1);
    });
});

// ── the step ────────────────────────────────────────────────────────────────

describe('olNucleus: Interleave and Sync', () => {
    it('Interleave: idle is admissible only when nothing is enabled (mutant: idle always admissible)', () => {
        const n = nucleusOf(counter);
        expect(n.step({ state: n.initial, event: null }, null, n.guards, n.actions).kind).toBe('inadmissible');
        expect(n.step({ state: n.initial, event: null }, olTransitionId('c', 'reset'), n.guards, n.actions).kind).toBe('inadmissible');
    });

    it('an extending contribution writes only where its own guard holds (mutant: the write guard ignored)', () => {
        const p: OlProgram = {
            name: 'ext',
            classes: [
                { name: 'A', features: [state('n', range(0, 3)), state('k', range(0, 3))], operations: [{ name: 'op', body: [act('self.[n] := 1')] }] },
                { name: 'B', supers: ['A'], operations: [{ name: 'op', replaces: false, pre: expr('self.[k] == 1'), body: [act('self.[k] := self.[k] + 1')] }] },
            ],
            objects: [{ name: 'b', class: 'B', values: [{ feature: 'n', expr: expr('0') }, { feature: 'k', expr: expr('1') }] }],
        };
        const op = olTransitionId('b', 'op');
        const { states } = run(nucleusOf(p), [op, op]);
        expect(states.map(s => [read(s, 'b', 'n'), read(s, 'b', 'k')])).toEqual([[0, 1], [1, 2], [1, 2]]);
    });

    it('Sync: every enabled instance fires in one parallel write on σ, the first writer wins a collision (mutant: last writer)', () => {
        const p: OlProgram = {
            name: 'both',
            stepMode: 'sync',
            classes: [{
                name: 'C',
                features: [state('n', range(0, 3)), state('m', range(0, 3))],
                operations: [
                    { name: 'a', body: [act('self.[n] := 1'), act('self.[m] := self.[n] + 2')] },
                    { name: 'b', body: [act('self.[n] := 2')] },
                ],
            }],
            objects: [{ name: 'c', class: 'C', values: [{ feature: 'n', expr: expr('0') }, { feature: 'm', expr: expr('0') }] }],
        };
        const n = nucleusOf(p);
        const cs = n.candidates({ state: n.initial, event: null }, n.guards);
        expect(cs.candidates.map(c => c.transition)).toEqual([OL_SYNC_SELECTOR]);
        const out = n.step({ state: n.initial, event: null }, OL_SYNC_SELECTOR, n.guards, n.actions);
        expect(out.kind).toBe('fired');
        if (out.kind === 'fired') {
            expect(read(out.next.state, 'c', 'n')).toBe(1);
            expect(read(out.next.state, 'c', 'm')).toBe(2);
            expect(out.label.candidates).toEqual([olTransitionId('c', 'a'), olTransitionId('c', 'b')]);
        }
    });
});

describe('olNucleus: the synthesized net', () => {
    it('transition ids are unchanged when an unrelated object is added ahead (mutant: ids by position)', () => {
        const before = nucleusOf(counter);
        const p: OlProgram = {
            ...counter,
            classes: [...counter.classes, { name: 'D', features: [state('k', range(0, 1))], operations: [{ name: 'tick', body: [act('self.[k] := 1')] }] }],
            objects: [{ name: 'd', class: 'D', values: [{ feature: 'k', expr: expr('0') }] }, ...counter.objects],
        };
        const after = nucleusOf(p);
        const ids = (n: OlNucleus): string[] => n.net.transitions.map(t => t.id);
        expect(ids(before)).toEqual(['ol:c.inc', 'ol:c.reset']);
        expect(ids(after).filter(id => id.startsWith('ol:c.'))).toEqual(ids(before));
        expect(ids(after)).toContain('ol:d.tick');
        expect(after.instances.get('ol:c.inc')).toEqual({ object: 'c', operation: 'inc' });
        expect(after.net.transitions.find(t => t.id === 'ol:c.inc')?.origin).toEqual(['c']);
    });

    it('refuses what olToSmv refuses, with the same defects', () => {
        const bad = withInc(counter, { body: [act('self.[nope] := 1')] });
        const smv = olToSmv(bad);
        const r = olNucleus(bad);
        expect(smv.ok).toBe(false);
        expect(r.ok).toBe(false);
        if (!smv.ok && !r.ok) expect(r.defects).toEqual(smv.defects);
    });
});

// ── parity with the DCN fixtures: reachable sets against nuXmv ──────────────

const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');
const smvValue = (v: unknown): string => (typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(v));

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

/** The reachable lines of the OL nucleus, as the oracle hashes them: σ unhalted, and σ halted for every σ some step halts from. */
function reachableLines(program: OlProgram): string[] {
    const smv = olToSmv(program);
    if (!smv.ok) throw new Error(JSON.stringify(smv.defects));
    const n = nucleusOf(program);
    const vars = stateVars(smv.smv);
    const objects = [...new Set(n.program.stateVars.map(v => v.object))];
    const key = (s: SimState): string => objects.map(o => [...(s.attrs.get(o) ?? [])].map(([a, v]) => `${a}=${smvValue(v)}`).join(',')).join(';');
    const states = new Map<string, SimState>([[key(n.initial), n.initial]]);
    const halting = new Set<string>();
    const queue = [n.initial];
    for (let i = 0; i < queue.length; i++) {
        const state = queue[i];
        for (const event of [null, ...n.program.events]) {
            const cfg = { state, event };
            for (const c of n.candidates(cfg, n.guards).candidates) {
                const out = n.step(cfg, c.transition, n.guards, n.actions);
                if (out.kind === 'halted') halting.add(key(state));
                if (out.kind !== 'fired') continue;
                const k = key(out.next.state);
                if (!states.has(k)) { states.set(k, out.next.state); queue.push(out.next.state); }
            }
        }
    }
    const line = (s: SimState, halted: boolean): string => vars.map(x => {
        if (x === 'halted') return `halted=${halted ? 'TRUE' : 'FALSE'}`;
        const name = smv.names.get(x);
        if (name?.kind !== 'state') throw new Error(x);
        return `${x}=${smvValue(read(s, name.object, name.attribute))}`;
    }).join(' ');
    return [...[...states.values()].map(s => line(s, false)), ...[...halting].map(k => line(states.get(k)!, true))].sort();
}

interface StatesOracle { readonly count: number; readonly sha256: string }
const oracleOf = <T,>(file: string): T => JSON.parse(readFileSync(new URL(`./fixtures/dcn/${file}`, import.meta.url), 'utf8')) as T;

describe('olNucleus: the reachable sets of the DCN fixtures are nuXmv\'s', () => {
    it('the pipe under Sync (mutant: Sync last writer; mutant: halted states not reported)', () => {
        const r = loadPipeRun();
        const t = fromDcnRun(r.step, r.snapshot, { coherence: r.coherence });
        if (!t.ok) throw new Error(JSON.stringify(t.defects));
        expect(t.program.stepMode).toBe('sync');
        const lines = reachableLines(t.program);
        const oracle = oracleOf<{ sync: { states: StatesOracle } }>('dcn-pipe-oracle.json');
        expect(lines.length).toBe(oracle.sync.states.count);
        expect(sha256(lines.join('\n'))).toBe(oracle.sync.states.sha256);
    }, 120_000);

    for (const v of ['bench', 'pre', 'double'] as BenchVariant[]) {
        it(`the bench, variant ${v}, under Interleave`, () => {
            const r = loadBenchRun(BENCH_VARIANTS[v]);
            const t = fromDcnRun(r.step, r.snapshot);
            if (!t.ok) throw new Error(JSON.stringify(t.defects));
            const lines = reachableLines(t.program);
            const oracle = oracleOf<{ variants: Record<string, { states: StatesOracle }> }>('dcn-bench-oracle.json');
            expect(lines.length).toBe(oracle.variants[v].states.count);
            expect(sha256(lines.join('\n'))).toBe(oracle.variants[v].states.sha256);
        }, 120_000);
    }
});
