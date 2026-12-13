/**
 * Compiled expressions in the OL nucleus (P-2026-12-13-0310): guards, write guards and right-hand sides compiled once
 * to closures (`olCompileExpr.ts`), JjEL the oracle. On seeded random walks of 300 steps over every fixture program the
 * object-layer and opsem tests reach (Tiny tiny..tiny4, the pilots and lecture examples of `smvOracle.test.ts`, the DCN
 * pipe and bench), the nucleus with `compiledExpressions` and the one without give equal candidate sets and equal step
 * outcomes at every step: σ′, labels, halts and their reasons. Bit-vector wrap, a width mismatch and a range bound give
 * the same outcome on both paths, and a node outside the subset falls back.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { makeBitVector } from '../../../jjel/evaluator/builtins/bitvectors';
import { inverseEbnf, namedIds } from '../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../codegen/textual/style';
import { parseText } from '../../../codegen/textual/parser';
import { loadExample, recordOf } from '../../../codegen/oracle/__tests__/exampleFixture';
import { compileModelRun } from '../../../codegen/target/js/access';
import type { ActionOracle, Domain, GuardOracle, NetConfiguration, SimStateAccess, SimValue, StepOutcome } from '../../simulation/netTypes';
import { compileOpsem } from '../../opsem/opsemCompile';
import { fromCompiledNet } from '../fromCompiledNet';
import { fromDcnRun } from '../fromDcnRun';
import { olCompileExpr } from '../olCompileExpr';
import { olNucleus } from '../olNucleus';
import type { OlFreeVariable, OlNucleus } from '../olNucleus';
import type { OlProgram, OlType } from '../olTypes';
import { loadBenchRun } from './fixtures/dcn/benchDcn';
import { loadPipeRun } from './fixtures/dcn/pipeDcn';
import { act, expr, range, state } from './fixtures/olFixture';
import { PILOTS } from './fixtures/pilots';

// ── the fixture programs ────────────────────────────────────────────────────

const OPSEM_FIXTURES = join(__dirname, '..', '..', 'opsem', '__tests__', 'fixtures');

/** A Tiny-family program compiled to OL-Core through its own grammar and semantics. */
function opsemProgram(dir: string, ebnf: string, semantics: string, program: string): OlProgram {
    const file = (name: string): string => readFileSync(join(OPSEM_FIXTURES, dir, name), 'utf8');
    const inv = inverseEbnf(file(ebnf));
    const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
    const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
    const r = parseText(file(program), grammar);
    if (r.errors.length) throw new Error(`${program}: ${JSON.stringify(r.errors)}`);
    const compiled = compileOpsem(file(semantics), inv.metamodel, r.objects);
    if (!compiled.ok || !compiled.program) throw new Error(`${program}: ${JSON.stringify(compiled.diagnostics)}`);
    return compiled.program;
}

const TINY: ReadonlyArray<readonly [string, string, string, string]> = [
    ['tiny', 'tiny.ebnf', 'tiny.opsem', 'gcd.tiny'],
    ['tiny', 'tiny.ebnf', 'tiny.opsem', 'gcd_free.tiny'],
    ['tiny', 'tiny.ebnf', 'tiny.opsem', 'overflow.tiny'],
    ['tiny2', 'tiny2.ebnf', 'tiny2.opsem', 'gcd2.tiny'],
    ['tiny2', 'tiny2.ebnf', 'tiny2.frag.opsem', 'gcd2_free.tiny'],
    ['tiny3', 'tiny3.ebnf', 'tiny3.opsem', 'loop3.tiny'],
    ['tiny3', 'tiny3.ebnf', 'tiny3.frag.opsem', 'loop3.tiny'],
    ['tiny4', 'tiny4.ebnf', 'tiny4.opsem', 'for4.tiny'],
    ['tiny4', 'tiny4.ebnf', 'tiny4.frag.opsem', 'for4.tiny'],
];

function exampleProgram(name: 'turnstile' | 'petri-producer-consumer'): OlProgram {
    const ex = loadExample(name);
    const r = compileModelRun(ex.lookup, 'M', recordOf(ex.lookup, 'M'));
    if (r.kind !== 'ok') throw new Error(r.reason);
    const out = fromCompiledNet(r.run);
    if (!out.ok) throw new Error(out.defects.map(d => d.message).join('\n'));
    return out.program;
}

function dcnProgram(run: ReturnType<typeof loadPipeRun> | ReturnType<typeof loadBenchRun>): OlProgram {
    const r = fromDcnRun(run.step, run.snapshot);
    if (!r.ok) throw new Error(JSON.stringify(r.defects));
    return r.program;
}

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

function drawWord(r: () => number, width: number, signed: boolean): SimValue {
    const span = 2 ** Math.min(width, 30);
    const v = Math.floor(r() * span) - (signed ? span / 2 : 0);
    return makeBitVector(signed ? 'sbits' : 'bits', [width, v]) as unknown as SimValue;
}

function drawDomain(r: () => number, d: Domain, width: number | undefined): SimValue {
    switch (d.kind) {
        case 'boolean': return r() < 0.5;
        case 'range': return d.min + Math.floor(r() * (d.max - d.min + 1));
        case 'enum': return pick(r, d.literals);
        case 'word': return drawWord(r, width ?? 8, d.signed);
        default: throw new Error(`no draw for ${(d as Domain).kind}`);
    }
}

function drawType(r: () => number, t: OlType): SimValue {
    switch (t.kind) {
        case 'boolean': return r() < 0.5;
        case 'range': return t.lo + Math.floor(r() * (t.hi - t.lo + 1));
        case 'enum': return pick(r, t.literals);
        case 'word': return drawWord(r, t.width, t.signed);
    }
}

/** The same program twice, compiled and interpreted, σ0 drawn once and shared. */
function pair(program: OlProgram, r: () => number): { on: OlNucleus; off: OlNucleus } {
    const drawn = new Map<string, SimValue>();
    const choose = (v: OlFreeVariable): SimValue => {
        const key = `${v.object}.${v.attribute}`;
        if (!drawn.has(key)) drawn.set(key, drawType(r, v.type));
        return drawn.get(key)!;
    };
    const make = (compiledExpressions: boolean): OlNucleus => {
        const res = olNucleus(program, { choose, compiledExpressions });
        if (!res.ok) throw new Error(res.defects.map(d => `${d.code}: ${d.message}`).join('\n'));
        return res.nucleus;
    };
    return { on: make(true), off: make(false) };
}

/** Every input and parameter of the net answered by a draw, or left unanswered (an absent read). */
function drawInputs(n: OlNucleus, r: () => number): Map<string, SimValue | undefined> {
    const answers = new Map<string, SimValue | undefined>();
    for (const reads of n.inputs.values()) {
        for (const x of reads) {
            const key = `${x.element}\u0000${x.attr}`;
            if (answers.has(key)) continue;
            answers.set(key, r() < 0.1 ? undefined : drawDomain(r, x.domain, n.net.widths?.get(x.element)?.get(x.attr)));
        }
    }
    return answers;
}

function oracles(n: OlNucleus, answers: ReadonlyMap<string, SimValue | undefined>): { g: GuardOracle; a: ActionOracle } {
    const over = (s: SimStateAccess): SimStateAccess => (answers.size === 0 ? s : {
        ...s,
        read: (e, a) => {
            const key = `${e}\u0000${a}`;
            return answers.has(key) ? answers.get(key) : s.read(e, a);
        },
    });
    return { g: (site, e, s) => n.guards(site, e, over(s)), a: (site, e, s) => n.actions(site, e, over(s)) };
}

interface WalkCounts { fired: number; halted: number; defects: number }

/**
 * A seeded walk of `steps` steps driving both nuclei with the same choices; every candidate set and every outcome
 * compared. A halt, an inadmissible selector or a terminated run restarts from a fresh σ0.
 */
function walk(program: OlProgram, seed: number, steps: number): WalkCounts {
    const r = rng(seed);
    let { on, off } = pair(program, r);
    let cOn: NetConfiguration = { state: on.initial, event: null };
    let cOff: NetConfiguration = { state: off.initial, event: null };
    const events = [null, ...on.program.events];
    const counts: WalkCounts = { fired: 0, halted: 0, defects: 0 };
    for (let i = 0; i < steps; i++) {
        const event = pick(r, events);
        cOn = { state: cOn.state, event };
        cOff = { state: cOff.state, event };
        const answers = drawInputs(on, r);
        const oOn = oracles(on, answers);
        const oOff = oracles(off, answers);
        let selectors: (string | null)[] = [null, ...on.net.transitions.map(t => t.id), 'ol-sync'];
        if (r() < 0.9) {
            const csOn = on.candidates(cOn, oOn.g);
            const csOff = off.candidates(cOff, oOff.g);
            expect(csOn).toEqual(csOff);
            counts.defects += csOn.evaluated.filter(x => x.outcome.kind === 'defect').length;
            if (csOn.candidates.length > 0 && r() < 0.9) selectors = csOn.candidates.map(c => c.transition);
        }
        const selector = pick(r, selectors);
        const outOn: StepOutcome = on.step(cOn, selector, oOn.g, oOn.a);
        const outOff: StepOutcome = off.step(cOff, selector, oOff.g, oOff.a);
        expect(outOn).toEqual(outOff);
        if (outOn.kind === 'fired') counts.fired++;
        if (outOn.kind === 'halted') counts.halted++;
        const restart = outOn.kind === 'inadmissible' || outOn.kind === 'halted'
            || (outOn.kind === 'quiescence' && r() < 0.3) || on.terminated(outOn.next.state);
        if (restart) {
            ({ on, off } = pair(program, r));
            cOn = { state: on.initial, event: null };
            cOff = { state: off.initial, event: null };
            continue;
        }
        cOn = outOn.next;
        cOff = outOff.kind === 'inadmissible' ? cOff : outOff.next;
    }
    return counts;
}

const fallbacks = (program: OlProgram): { expressions: number; fallbacks: number } => {
    const res = olNucleus(program, { choose: v => drawType(rng(1), v.type) });
    if (!res.ok) throw new Error(res.defects.map(d => d.message).join('\n'));
    return res.nucleus.compiled!;
};

// ── the walks ───────────────────────────────────────────────────────────────

// Two interpreted walks of 300 steps per program: tens of seconds under a parallel suite, not the default 15 s.
describe('olNucleus compiled expressions (P-2026-12-13-0310): JjEL is the oracle, nothing observable changes', { timeout: 120_000 }, () => {
    for (const [dir, ebnf, semantics, file] of TINY) {
        it(`${dir}/${file} under ${semantics}: equal on 300-step walks, no fallback (mutants: a comparison or an arithmetic operator swapped, and short-circuit dropped)`, () => {
            const p = opsemProgram(dir, ebnf, semantics, file);
            let fired = 0;
            for (const seed of [1, 2]) fired += walk(p, seed, 300).fired;
            expect(fired).toBeGreaterThan(30);
            expect(fallbacks(p).fallbacks).toBe(0);
        });
    }

    for (const [file, program] of PILOTS) {
        it(`pilot ${file}: equal on 300-step walks, no fallback (mutants: bit-vector + inlined as a number, Sync double write)`, () => {
            let fired = 0;
            for (const seed of [3, 4]) fired += walk(program, seed, 300).fired;
            expect(fired).toBeGreaterThan(30);
            expect(fallbacks(program).fallbacks).toBe(0);
        });
    }

    for (const name of ['petri-producer-consumer', 'turnstile'] as const) {
        it(`lecture example ${name}: equal on 300-step walks (mutants: an absent input read lazily, events ignored)`, () => {
            const p = exampleProgram(name);
            let fired = 0;
            for (const seed of [5, 6]) fired += walk(p, seed, 300).fired;
            expect(fired).toBeGreaterThan(30);
            expect(fallbacks(p).fallbacks).toBe(0);
        });
    }

    for (const [label, load] of [
        ['pipe, Sync', () => loadPipeRun()],
        ['pipe, Interleave', () => loadPipeRun({ step: 'interleave' })],
        ['bench', () => loadBenchRun()],
    ] as const) {
        it(`DCN ${label}: equal on 300-step walks (mutants: if-then-else branches swapped, implies as and)`, () => {
            const p = dcnProgram(load());
            let fired = 0;
            for (const seed of [7, 8]) fired += walk(p, seed, 300).fired;
            expect(fired).toBeGreaterThan(30);
        });
    }
});

// ── bit-vector and range halts ──────────────────────────────────────────────

const one = (name: string, type: OlType, initial: string, pre: string, body: string): OlProgram => ({
    name,
    classes: [{ name: 'C', features: [state('x', type, initial)], operations: [{ name: 'op', pre: expr(pre), body: [act(body)] }] }],
    objects: [{ name: 'c', class: 'C' }],
});

/** Fire `op` until it halts or `max` steps pass; both paths, every outcome compared; the last outcome. */
function runBoth(program: OlProgram, max: number): { last: StepOutcome; steps: number } {
    const { on, off } = pair(program, rng(9));
    let cOn: NetConfiguration = { state: on.initial, event: null };
    let cOff: NetConfiguration = { state: off.initial, event: null };
    expect(on.compiled).toEqual({ expressions: expect.any(Number), fallbacks: 0 });
    expect(off.compiled).toBeUndefined();
    let last: StepOutcome | null = null;
    let steps = 0;
    while (steps < max) {
        const outOn = on.step(cOn, 'ol:c.op', on.guards, on.actions);
        const outOff = off.step(cOff, 'ol:c.op', off.guards, off.actions);
        expect(outOn).toEqual(outOff);
        last = outOn;
        steps++;
        if (outOn.kind !== 'fired' || outOff.kind !== 'fired') break;
        cOn = outOn.next;
        cOff = outOff.next;
    }
    return { last: last!, steps };
}

const valueOf = (o: StepOutcome): unknown => (o.kind === 'fired' ? o.next.state.attrs.get('c')?.get('x') : undefined);

describe('olNucleus compiled expressions: bit-vector width and wrap, range halts, as the evaluator', () => {
    it('unsigned 4-bit + wraps 15 to 0 on both paths (mutant: the bit-vector operator bypassed)', () => {
        const { last, steps } = runBoth(one('w4', { kind: 'word', width: 4, signed: false }, 'bits(4, 0)', 'true', 'self.[x] := self.[x] + bits(4, 1)'), 16);
        expect(steps).toBe(16);
        expect(valueOf(last)).toEqual(makeBitVector('bits', [4, 0]));
    });

    it('signed 4-bit + wraps 7 to -8 on both paths', () => {
        const { last } = runBoth(one('s4', { kind: 'word', width: 4, signed: true }, 'sbits(4, 7)', 'true', 'self.[x] := self.[x] + sbits(4, 1)'), 1);
        expect(valueOf(last)).toEqual(makeBitVector('sbits', [4, -8]));
    });

    it('unary minus on a word, and a method call, as the evaluator (mutant: negateBitVector dropped)', () => {
        const { last } = runBoth(one('neg', { kind: 'word', width: 8, signed: true }, 'sbits(8, 5)', 'self.[x].not() != sbits(8, 0)', 'self.[x] := -self.[x]'), 1);
        expect(last.kind).toBe('fired');
        expect(valueOf(last)).toEqual(makeBitVector('sbits', [8, -5]));
    });

    it('a range bound halts with the same domain reason on both paths (mutant: arithmetic inlined with clamping)', () => {
        const { last, steps } = runBoth(one('r', range(0, 3), '0', 'true', 'self.[x] := self.[x] + 1'), 10);
        expect(steps).toBe(4);
        expect(last.kind).toBe('halted');
        if (last.kind === 'halted') expect(last.reason).toEqual({ kind: 'domain', element: 'c', attr: 'x', value: 4 });
    });

    it('a method call that narrows a width (trunc) gives the same outcome on both paths', () => {
        const program: OlProgram = {
            name: 'mix',
            classes: [{
                name: 'C',
                features: [state('x', { kind: 'word', width: 4, signed: false }, 'bits(4, 0)'), state('y', { kind: 'word', width: 8, signed: false }, 'bits(8, 1)')],
                operations: [{ name: 'op', pre: expr('true'), body: [act('self.[x] := self.[x] + self.[y].trunc(4)')] }],
            }],
            objects: [{ name: 'c', class: 'C' }],
        };
        const { last } = runBoth(program, 1);
        expect(last.kind).toBe('fired');
        expect(valueOf(last)).toEqual(makeBitVector('bits', [4, 1]));
    });
});

describe('olCompileExpr: the subset, and the fallback outside it', () => {
    const slots = new Map([['a', 0], ['b', 1]]);
    const compile = (src: string) => olCompileExpr(expr(src), slots);

    it('compiles the OL-Core forms and returns what the operators give', () => {
        expect(compile('a + b * 2')?.([1, 3])).toBe(7);
        expect(compile('if a > b then a else b')?.([1, 3])).toBe(3);
        expect(compile('a == 0 or b / a > 1')?.([0, 3])).toBe(true);
        expect(compile('a > 0 implies b > 0')?.([0, -1])).toBe(true);
        expect(compile('not (a != b)')?.(['p', 'p'])).toBe(true);
        expect(compile('bits(8, a) + bits(8, b)')?.([250, 10])).toEqual(makeBitVector('bits', [8, 4]));
    });

    it('falls back on a node outside the subset or an identifier that is not a leaf (mutant: unknown nodes compiled to null)', () => {
        expect(compile('a ?? b')).toBeNull();
        expect(compile('c + 1')).toBeNull();
        expect(compile('[a, b]')).toBeNull();
        expect(compile('a.map(x => x)')).toBeNull();
    });

    it('throws what the evaluator throws: a bit-vector has no truth value', () => {
        const f = compile('not bits(4, a)')!;
        expect(() => f([1, 0])).toThrow();
    });
});
