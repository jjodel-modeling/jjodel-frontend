/**
 * Acceptance of P-2026-12-16-1709: integer division and remainder in JjSem (`div`, `mod`), with Pascal-0 as a fixture
 * (`fixtures/pascal0/`). The grammar is imported by «Import from EBNF», the programs parsed by the Text tab parser,
 * `pascal0.frag.opsem` compiles them to OL-Core, and the OL nucleus runs them, with compiled closures and with JjEL
 * alone. An independent Pascal-0 interpreter, written here over the program text, is the reference; nuXmv checks the
 * `.smv` where it is installed. `div` and `mod` truncate (nuXmv's `/` and `mod`); a zero divisor halts the run through
 * the halting operation of its position; `and` and `or` short-circuit left to right.
 *
 * P-2026-12-16-2040: the grammar writes `;` as a separator between statements (none before `end` or `until`) and
 * `if e then s [else s]`, the `else` going to the nearest `if`; the semantics gives `else` its branch.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../codegen/textual/style';
import { parseText } from '../../../codegen/textual/parser';
import { printTextModel } from '../../../codegen/textual/printer';
import type { TextObject } from '../../../codegen/textual/metamodel';
import { olNucleus } from '../../objectLayer/olNucleus';
import type { OlFreeVariable } from '../../objectLayer/olNucleus';
import type { SimValue } from '../../simulation/netTypes';
import { compileOpsem, lintOpsem, opsemDivZeroOperationName } from '../opsemCompile';
import { desugarOpsem } from '../opsemDesugar';
import { parseOpsem } from '../opsemParse';
import type { OpsemCompileResult } from '../opsemCompile';
import { opsemToSmv } from '../opsemSmv';
import { olPositionLabel } from '../../../components/editor-v2/sim/simOlRuns';

const DIR = join(__dirname, 'fixtures', 'pascal0');
const file = (name: string): string => readFileSync(join(DIR, name), 'utf8');
const SEMANTICS = file('pascal0.frag.opsem');

/** `If` as a fragment, with the explicit choice on `else` (P-2026-12-16-2202), and the rules form it replaced. */
const IF_FRAGMENT = `fragment If i {
  i -> test eval(i.cond) {
    true  -> i.then
    false -> i.else ?? final
  }
  final(i.then) -> final
  final(i.else) -> final
}
`;
const IF_RULES = `rule If i: pc = i &  eval(i.cond) -> pc := initial(i.then)
rule If i: pc = i & !eval(i.cond) -> pc := case i.else of Stmt s: initial(s) ; else: final(i)
attr final(If i . then s) = final(i)
attr final(If i . else s) = final(i)
`;
const RULES_SEMANTICS = SEMANTICS.replace(IF_FRAGMENT, IF_RULES);

/**
 * P-2026-12-18-0816 (R-OPS-75): For as the fixture writes it, guards on the arcs that leave the body, and the form with
 * `f.[active]` it replaced, kept here as the reference. `OLD_SEMANTICS` is the fixture before this prompt, byte for byte.
 */
const NEW_FOR = `fragment For f {
  f -> test eval(f.from) <= eval(f.to) {
    true  -> f.body / f.var.[value] := eval(f.from), f.[limit] := eval(f.to)
    false -> final
  }
  final(f.body) -> f.body [f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  final(f.body) -> final [else]
}
`;
const OLD_FOR = `fragment For f {
  f -> f.body [!f.[active] & eval(f.from) <= eval(f.to)] / f.var.[value] := eval(f.from), f.[limit] := eval(f.to), f.[active] := true
  f -> final  [!f.[active] & eval(f.from) > eval(f.to)]
  f -> f.body [f.[active] & f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  f -> final  [f.[active] & f.var.[value] >= f.[limit]] / f.[active] := false
  final(f.body) -> f
}
`;
const LIMIT_DECL = `state For f .[limit] : domain(f.var.type)
  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi
`;
const OLD_SEMANTICS = SEMANTICS.replace(NEW_FOR, OLD_FOR).replace(LIMIT_DECL, `${LIMIT_DECL}state For f .[active] : bool init false\n`);

const inv = inverseEbnf(file('pascal0.ebnf'));
const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);

function compile(text: string): OpsemCompileResult {
    const r = parseText(text, grammar);
    if (r.errors.length) throw new Error(`parse: ${JSON.stringify(r.errors.slice(0, 3))}`);
    return compileOpsem(SEMANTICS, inv.metamodel, r.objects);
}

function compiled(text: string): OpsemCompileResult {
    const c = compile(text);
    if (!c.ok || !c.program) throw new Error(`compile: ${JSON.stringify(c.diagnostics)}`);
    return c;
}

// ── the nucleus, one deterministic run ─────────────────────────────────────────

type Vars = Record<string, number | boolean | string>;

interface Run {
    readonly steps: number;
    /** `done`, `halt` with the operation, or `domain` with the attribute and the value. */
    readonly end: { readonly kind: 'done' } | { readonly kind: 'halt'; readonly operation: string } | { readonly kind: 'domain'; readonly attr: string; readonly value: SimValue };
    readonly vars: Vars;
    /** The operation of every step, with the state after it. */
    readonly trail: readonly string[];
    readonly fallbacks?: number;
}

const norm = (v: SimValue): number | boolean | string => (typeof v === 'number' ? v + 0 : (v as number | boolean | string));
const lowest = (v: OlFreeVariable): SimValue => (v.type.kind === 'boolean' ? false : v.type.kind === 'range' ? v.type.lo : 0);

function run(c: OpsemCompileResult, compiledExpressions: boolean, free: (v: OlFreeVariable) => SimValue = lowest): Run {
    const nr = olNucleus(c.program!, { choose: free, compiledExpressions });
    if (!nr.ok) throw new Error(`nucleus: ${JSON.stringify(nr.defects)}`);
    const n = nr.nucleus;
    const o = c.trace!.object.name;
    const varsOf = (s: typeof n.initial): Vars => Object.fromEntries([...(s.attrs.get(o) ?? new Map<string, SimValue>())].map(([k, v]) => [k, norm(v)]));
    let cfg = { state: n.initial, event: null as string | null };
    const trail: string[] = [];
    for (let steps = 0; steps < 100_000; steps++) {
        const cs = n.candidates(cfg, n.guards);
        if (cs.candidates.length === 0) {
            const vars = varsOf(cfg.state);
            if (vars.pc !== 'done') throw new Error(`stuck at ${String(vars.pc)}`);
            return { steps, end: { kind: 'done' }, vars, trail, fallbacks: n.compiled?.fallbacks };
        }
        if (cs.candidates.length > 1) throw new Error(`nondeterministic at step ${steps}`);
        const t = cs.candidates[0].transition;
        const op = n.instances.get(t)!.operation;
        const out = n.step(cfg, t, n.guards, n.actions);
        if (out.kind === 'halted') {
            const r = out.reason;
            const vars = varsOf(out.next.state);
            const done = { steps: steps + 1, vars, trail: [...trail, op], fallbacks: n.compiled?.fallbacks };
            if (r.kind === 'ol-halt') return { ...done, end: { kind: 'halt', operation: n.instances.get(r.transition ?? '')?.operation ?? String(r.transition) } };
            if (r.kind === 'domain') return { ...done, end: { kind: 'domain', attr: r.attr, value: r.value } };
            throw new Error(`halt ${JSON.stringify(r)}`);
        }
        if (out.kind !== 'fired') throw new Error(`step ${steps}: ${out.kind}`);
        cfg = { state: out.next.state, event: null };
        trail.push(`${op} ${JSON.stringify(varsOf(cfg.state))}`);
    }
    throw new Error('no end in 100000 steps');
}

// ── an independent Pascal-0 interpreter, over the text ─────────────────────────

class DivisionByZero extends Error {}
const tdiv = (a: number, b: number): number => { if (b === 0) throw new DivisionByZero(); return Math.trunc(a / b) + 0; };
const tmod = (a: number, b: number): number => { if (b === 0) throw new DivisionByZero(); return (a % b) + 0; };

function interpret(src: string): Vars {
    const toks = src.match(/:=|<>|<=|>=|\.\.|[A-Za-z_][A-Za-z0-9_]*|\d+|[-+*=<>();:.,]/g)!;
    let i = 0;
    const peek = (): string => toks[i];
    const eat = (t?: string): string => { const x = toks[i++]; if (t !== undefined && x !== t) throw new Error(`expected ${t}, got ${x}`); return x; };
    const env: Vars = {};
    type E = () => number | boolean;
    type S = () => void;
    const atom = (): E => {
        const t = eat();
        if (t === '(') { const e = expr(); eat(')'); return e; }
        if (/^\d+$/.test(t)) return () => Number(t);
        if (t === 'true') return () => true;
        if (t === 'false') return () => false;
        return () => env[t] as number | boolean;
    };
    const factor = (): E => {
        if (peek() === 'not') { eat(); const a = factor(); return () => !a(); }
        if (peek() === '-') { eat(); const a = factor(); return () => -(a() as number) + 0; }
        return atom();
    };
    // Left to right; `and` and `or` short-circuit (P-2026-12-16-1709, Q3).
    const level = (next: () => E, ops: readonly string[], once = false) => (): E => {
        let l = next();
        while (ops.includes(peek())) {
            const op = eat();
            const a = l;
            const b = next();
            l = () => {
                if (op === 'and') return (a() as boolean) && (b() as boolean);
                if (op === 'or') return (a() as boolean) || (b() as boolean);
                const x = a() as number;
                const y = b() as number;
                switch (op) {
                    case '*': return x * y;
                    case 'div': return tdiv(x, y);
                    case 'mod': return tmod(x, y);
                    case '+': return x + y;
                    case '-': return x - y;
                    case '=': return x === y;
                    case '<>': return x !== y;
                    case '<': return x < y;
                    case '<=': return x <= y;
                    case '>': return x > y;
                    default: return x >= y;
                }
            };
            if (once) break;
        }
        return l;
    };
    const term = level(factor, ['*', 'div', 'mod', 'and']);
    const simple = level(term, ['+', '-', 'or']);
    const rel = level(simple, ['=', '<>', '<', '<=', '>', '>='], true);
    function expr(): E { return rel(); }
    const block = (end: string): S[] => { const ss: S[] = []; while (peek() !== end) { const s = stmt(); if (s) ss.push(s); } eat(end); return ss; };
    function stmt(): S | null {
        const t = peek();
        if (t === ';') { eat(); return null; }
        if (t === 'begin') { eat(); const ss = block('end'); return () => ss.forEach(s => s()); }
        if (t === 'if') {
            // The `else` goes to the nearest `if`: the innermost call meets it first.
            eat(); const c = expr(); eat('then'); const s = stmt()!;
            const e = peek() === 'else' ? (eat(), stmt()!) : undefined;
            return () => { if (c()) s(); else e?.(); };
        }
        if (t === 'while') { eat(); const c = expr(); eat('do'); const s = stmt()!; return () => { while (c()) s(); }; }
        if (t === 'repeat') { eat(); const ss = block('until'); const c = expr(); return () => { do ss.forEach(s => s()); while (!c()); }; }
        if (t === 'for') {
            eat(); const v = eat(); eat(':='); const from = expr(); eat('to'); const to = expr(); eat('do'); const s = stmt()!;
            return () => { const lo = from() as number; const hi = to() as number; for (let x = lo; x <= hi; x++) { env[v] = x; s(); } };
        }
        const v = eat(); eat(':='); const e = expr();
        return () => { env[v] = e(); };
    }
    eat('program'); eat(); eat(';'); eat('var');
    while (peek() !== 'begin') { while (peek() !== ';') eat(); eat(';'); }
    eat('begin');
    block('end').forEach(s => s());
    return env;
}

// ── nuXmv ───────────────────────────────────────────────────────────────────────

const NUXMV = process.env.NUXMV ?? join(homedir(), '.local/bin/nuXmv');

/** Each spec's verdict, in order, and the whole output; `undefined` where nuXmv is not installed. */
function nuxmv(smv: string, specs: readonly { readonly kind: 'invar' | 'ltl'; readonly p: string }[], tag: string): { verdicts: boolean[]; out: string } | undefined {
    if (!existsSync(NUXMV)) return undefined;
    const model = join(tmpdir(), `pascal0-${tag}.smv`);
    const cmd = join(tmpdir(), `pascal0-${tag}.cmd`);
    writeFileSync(model, smv);
    const checks = specs.map(s => (s.kind === 'invar' ? `check_invar -p "${s.p}"` : `check_ltlspec -p "${s.p}"`));
    writeFileSync(cmd, ['set on_failure_script_quits 1', `read_model -i ${model}`, 'go', ...checks, 'quit', ''].join('\n'));
    const r = spawnSync(NUXMV, ['-source', cmd], { encoding: 'utf8', maxBuffer: 1 << 28 });
    if (r.status !== 0) throw new Error(`nuXmv ${tag}: exit ${r.status}\n${r.stderr}\n${r.stdout.slice(-2000)}`);
    const verdicts = [...r.stdout.matchAll(/^-- (?:invariant|specification) .* is (true|false)$/gm)].map(m => m[1] === 'true');
    if (verdicts.length !== specs.length) throw new Error(`nuXmv ${tag}: ${verdicts.length} verdicts for ${specs.length} specs`);
    return { verdicts, out: r.stdout };
}

/**
 * Steps of goldbach on the nucleus, Block steps included (measured). 864 under P-2026-12-16-1709; 825 under P-2026-12-16-2040,
 * where `else d := d + 1` skips the increment on a divisor and `found := prime` replaces an `if`. 710 under
 * P-2026-12-17-2346 (R-OPS-77), where Compound is its list, `initial -> c.stmts`, and no longer takes a step of its own
 * on entry; edge goes from 23 to 20 by the same change.
 */
const GOLDBACH_STEPS = 710;
/** Steps of divzero up to its halt, the halting step included (measured). */
const DIVZERO_STEPS = 5;

// ── the tests ───────────────────────────────────────────────────────────────────

/** The model with its ids replaced by the order of the objects: equal for two parses of texts that mean the same. */
const shape = (os: readonly TextObject[]): string => {
    const index = new Map(os.map((o, i) => [o.id, `#${i}`]));
    const swap = (v: unknown): unknown => (typeof v === 'string' && index.has(v) ? index.get(v) : Array.isArray(v) ? v.map(swap) : v);
    return JSON.stringify(os.map(o => [o.cls, Object.fromEntries(Object.entries(o.slots).map(([k, v]) => [k, swap(v)]))]));
};

const PROGRAMS = ['goldbach.pas', 'edge.pas', 'overflow.pas', 'divzero.pas', 'guarded.pas', 'nearest.pas'] as const;

describe('Pascal-0 with div and mod (P-2026-12-16-1709)', () => {
    it('the grammar imports with no issue, the semantics lints clean, the six programs parse', () => {
        expect(inv.issues).toEqual([]);
        expect(lintOpsem(SEMANTICS, inv.metamodel).diagnostics).toEqual([]);
        for (const p of PROGRAMS) expect([p, parseText(file(p), grammar).errors]).toEqual([p, []]);
    });

    it('each program prints and parses again to the same model, with no `;` before `end` or `until` (P-2026-12-16-2040)', () => {
        for (const p of PROGRAMS) {
            const r = parseText(file(p), grammar);
            const printed = printTextModel(grammar, r.objects);
            expect([p, printed.unprinted]).toEqual([p, []]);
            expect(printed.text).not.toMatch(/;\s*(end|until)\b/);
            const again = parseText(printed.text, grammar);
            expect([p, again.errors]).toEqual([p, []]);
            expect([p, shape(again.objects)]).toEqual([p, shape(r.objects)]);
        }
    });

    it('nearest: the else goes to the nearest if, in the model and in the run (P-2026-12-16-2040)', () => {
        const objs = parseText(file('nearest.pas'), grammar).objects;
        const ifs = objs.filter(o => o.cls === 'If');
        const outers = ifs.filter(o => ifs.some(i => i.id === o.slots.then));
        expect(outers).toHaveLength(2);
        for (const outer of outers) {
            const inner = ifs.find(i => i.id === outer.slots.then)!;
            expect(outer.slots.else).toBeUndefined();
            expect(inner.slots.else).toBeDefined();
        }
        // The third if has an else that is itself an if with an else.
        const chained = ifs.filter(o => ifs.some(i => i.id === o.slots.else));
        expect(chained).toHaveLength(1);
        const ref = interpret(file('nearest.pas'));
        expect(ref).toMatchObject({ x: 2, y: 3 });
        const c = compiled(file('nearest.pas'));
        const a = run(c, true);
        const b = run(c, false);
        expect(a.trail).toEqual(b.trail);
        expect(a.end).toEqual({ kind: 'done' });
        for (const v of ['x', 'y', 'a', 'b']) expect([v, a.vars[v]]).toEqual([v, ref[v]]);
    });

    const goldbach = compiled(file('goldbach.pas'));

    it('goldbach: the nucleus gives the independent interpreter\'s values; closures and JjEL agree at every step', () => {
        const ref = interpret(file('goldbach.pas'));
        const closures = run(goldbach, true);
        const oracle = run(goldbach, false);
        expect(closures.fallbacks).toBe(0);
        expect(closures.end).toEqual({ kind: 'done' });
        expect(closures.trail).toEqual(oracle.trail);
        for (const v of ['ok', 'k', 'n', 'p', 'q', 'd', 'r', 'prime', 'found']) expect([v, closures.vars[v]]).toEqual([v, ref[v]]);
        expect({ k: ref.k, n: ref.n, p: ref.p, q: ref.q, d: ref.d, r: ref.r, ok: ref.ok }).toEqual({ k: 15, n: 30, p: 8, q: 23, d: 5, r: 3, ok: true });
        expect(closures.steps).toBe(GOLDBACH_STEPS);
        // d ranges over 2..6 and 2 is a constant: no position can divide by zero, so no halting operation.
        expect(goldbach.trace!.divisionByZero).toBeUndefined();
    });

    it('goldbach: the .smv prints mod and the truncated quotient', () => {
        const smv = opsemToSmv(goldbach);
        if (!smv.ok) throw new Error(JSON.stringify(smv.defects));
        expect(smv.smv).toMatch(/ mod main_d\)/);
        expect(smv.smv).toMatch(/\(main_n \/ 2\)/);
    });

    it('nuXmv gives the four verdicts of the evidence on goldbach, where installed', () => {
        const smv = opsemToSmv(goldbach);
        if (!smv.ok) throw new Error(JSON.stringify(smv.defects));
        const r = nuxmv(smv.smv, [
            { kind: 'invar', p: 'main_pc = done -> main_ok' },
            { kind: 'invar', p: '!halted' },
            { kind: 'invar', p: 'main_pc = done -> main_k < 15' },
            { kind: 'ltl', p: 'F main_pc = done' },
        ], 'goldbach');
        if (!r) return;
        expect(r.verdicts).toEqual([true, true, false, true]);
    }, 300_000);

    it('edge and overflow run as before', () => {
        const edge = run(compiled(file('edge.pas')), true);
        expect(edge.steps).toBe(20);
        expect(edge.vars).toMatchObject({ i: 2, j: 2, n: 4, m: 9, b: true });
        const overflow = run(compiled(file('overflow.pas')), true);
        expect(overflow.steps).toBe(2);
        expect(overflow.end).toEqual({ kind: 'domain', attr: 'a', value: 7 });
    });

    const divzero = compiled(file('divzero.pas'));
    const guarded = compiled(file('guarded.pas'));

    it('divzero halts with its reason, closures and JjEL at the same step; the interpreter divides by zero too', () => {
        expect(() => interpret(file('divzero.pas'))).toThrow(DivisionByZero);
        const a = run(divzero, true);
        const b = run(divzero, false);
        expect(a.trail).toEqual(b.trail);
        expect(a.end).toEqual(b.end);
        expect(a.end.kind).toBe('halt');
        const op = (a.end as { operation: string }).operation;
        const at = divzero.trace!.divisionByZero!.get(op)!;
        expect(op).toBe(opsemDivZeroOperationName(at.id));
        expect(divzero.program!.objects[0].comments![op]).toMatch(/^division by zero at .*: rule \d+, line \d+$/);
        // Not a rule: the Model view and the run's labels read `trace.operations`.
        expect(divzero.trace!.operations.has(op)).toBe(false);
        // c := a div b ran (c = 3) and b := b - 2 ran; c := a mod b did not, so its masked 0 is never a value.
        expect(a.vars).toMatchObject({ a: 7, b: 0, c: 3 });
        expect(a.steps).toBe(DIVZERO_STEPS);
    });

    it('guarded does not halt: the left operand of and/or decides first; the untaken branch never divides', () => {
        const ref = interpret(file('guarded.pas'));
        const a = run(guarded, true);
        const b = run(guarded, false);
        expect(a.trail).toEqual(b.trail);
        expect(a.end).toEqual({ kind: 'done' });
        expect(a.vars).toMatchObject({ n: 6, d: 0, c: 0, ok: true });
        for (const v of ['n', 'd', 'c', 'ok']) expect([v, a.vars[v]]).toEqual([v, ref[v]]);
        // The while, the if's then branch and the last assignment each may divide by zero: three halting operations.
        expect(guarded.trace!.divisionByZero!.size).toBe(3);
    });

    it('nuXmv: divzero halts at the same step through its operation, guarded never halts, where installed', () => {
        const dz = opsemToSmv(divzero);
        const gd = opsemToSmv(guarded);
        if (!dz.ok || !gd.ok) throw new Error('smv');
        const r1 = nuxmv(dz.smv, [{ kind: 'invar', p: '!halted' }], 'divzero');
        const r2 = nuxmv(gd.smv, [{ kind: 'invar', p: '!halted' }, { kind: 'ltl', p: 'F (main_pc = done & main_ok & main_d = 0)' }], 'guarded');
        if (!r1 || !r2) return;
        expect(r1.verdicts).toEqual([false]);
        expect(r2.verdicts).toEqual([true, true]);
        const states = [...r1.out.matchAll(/-> State: \d+\.(\d+) <-/g)].map(m => Number(m[1]));
        expect(Math.max(...states) - 1).toBe(DIVZERO_STEPS);
        const sels = [...r1.out.matchAll(/^\s*sel = (\S+)$/gm)].map(m => m[1]);
        const halt = run(divzero, true).end;
        const op = halt.kind === 'halt' ? halt.operation : '';
        expect(divzero.trace!.divisionByZero!.size).toBe(2);
        expect(sels[sels.length - 1]).toBe(`main_${op}`);
    }, 120_000);

    // ── the table: -7..7 by -3..3 ──────────────────────────────────────────────

    const lit = (v: number): string => (v < 0 ? `(0 - ${-v})` : String(v));
    const expected = (a: number, b: number): { q: number; m: number } => ({ q: Math.trunc(a / b) + 0, m: (a % b) + 0 });
    const pairs: [number, number][] = [];
    for (let a = -7; a <= 7; a++) for (let b = -3; b <= 3; b++) pairs.push([a, b]);

    it('the table: the compiler folds constants as truncation, and a constant zero divisor is a compile error', () => {
        for (const [a, b] of pairs) {
            const c = compile(`program t; var q: 0..20; m: 0..20; begin q := ${lit(a)} div ${lit(b)} + 7; m := ${lit(a)} mod ${lit(b)} + 7 end.`);
            if (b === 0) {
                expect(c.ok).toBe(false);
                expect(c.diagnostics.map(d => d.code)).toContain('division-by-zero');
                continue;
            }
            const writes = [...c.dyn!.values()].flatMap(d => [...d.writes].filter(([k]) => k === 'q' || k === 'm'));
            const got = Object.fromEntries(writes.map(([k, v]) => [k, v.k === 'int' ? v.v - 7 : NaN]));
            expect([a, b, got]).toEqual([a, b, expected(a, b)]);
        }
    });

    const table = compiled('program t; var x: 0..14; y: 0..6; q: 0..20; m: 0..20; begin q := (x - 7) div (y - 3) + 7; m := (x - 7) mod (y - 3) + 7 end.');

    it('the table: closures and JjEL give truncation, and halt on a zero divisor', () => {
        for (const [a, b] of pairs) {
            const free = (v: OlFreeVariable): SimValue => (v.attribute === 'x' ? a + 7 : v.attribute === 'y' ? b + 3 : lowest(v));
            const r1 = run(table, true, free);
            const r2 = run(table, false, free);
            expect(r1.trail).toEqual(r2.trail);
            expect(r1.end).toEqual(r2.end);
            expect(r1.fallbacks).toBe(0);
            if (b === 0) {
                expect(r1.end.kind).toBe('halt');
                continue;
            }
            expect([a, b, (r1.vars.q as number) - 7, (r1.vars.m as number) - 7]).toEqual([a, b, expected(a, b).q, expected(a, b).m]);
        }
    });

    it('the table: nuXmv gives truncation and halts on a zero divisor, where installed', () => {
        const smv = opsemToSmv(table);
        if (!smv.ok) throw new Error(JSON.stringify(smv.defects));
        const cells = pairs.filter(([, b]) => b !== 0).map(([a, b]) => `(main_x = ${a + 7} & main_y = ${b + 3} -> main_q = ${expected(a, b).q + 7} & main_m = ${expected(a, b).m + 7})`);
        const r = nuxmv(smv.smv, [
            { kind: 'invar', p: `main_pc = done -> (${cells.join(' & ')})` },
            { kind: 'invar', p: 'main_y = 3 -> main_pc != done' },
            { kind: 'invar', p: 'halted -> main_y = 3' },
            { kind: 'invar', p: '!halted' },
        ], 'table');
        if (!r) return;
        expect(r.verdicts).toEqual([true, true, true, false]);
    }, 120_000);
});

// ── P-2026-12-16-2202: the explicit choice on an optional slot ─────────────────

describe('Pascal-0: If as a fragment, the choice on else resolved at compile time (P-2026-12-16-2202)', () => {
    const rulesOf = (text: string): OpsemCompileResult => {
        const c = compileOpsem(RULES_SEMANTICS, inv.metamodel, parseText(text, grammar).objects);
        if (!c.ok) throw new Error(JSON.stringify(c.diagnostics));
        return c;
    };
    /** The guards and writes of every operation, the names left out: rule numbers move with the text order. */
    const body = (c: OpsemCompileResult): string[] => [...c.dyn!.values()].map(d => JSON.stringify([d.guard, [...d.writes]])).sort();

    it('the fixture writes If as the fragment of the prompt, and the rules form is the one it replaced', () => {
        expect(SEMANTICS).toContain(IF_FRAGMENT);
        expect(RULES_SEMANTICS).not.toBe(SEMANTICS);
        expect(lintOpsem(RULES_SEMANTICS, inv.metamodel).diagnostics).toEqual([]);
    });

    it('the six programs: same end, values and steps as the rules form, on closures and on JjEL', () => {
        for (const p of PROGRAMS) {
            const frag = compiled(file(p));
            const rules = rulesOf(file(p));
            for (const closures of [true, false]) {
                const a = run(frag, closures);
                const b = run(rules, closures);
                expect([p, closures, a.steps, a.end.kind, a.vars]).toEqual([p, closures, b.steps, b.end.kind, b.vars]);
            }
        }
    });

    it('static: no operation, no position and nothing in the .smv of its own; the operations are those of the rules form', () => {
        for (const p of PROGRAMS) {
            const frag = compiled(file(p));
            const rules = rulesOf(file(p));
            expect([p, frag.dyn!.size]).toEqual([p, rules.dyn!.size]);
            expect([p, body(frag)]).toEqual([p, body(rules)]);
            const s1 = opsemToSmv(frag);
            const s2 = opsemToSmv(rules);
            if (!s1.ok || !s2.ok) throw new Error('smv');
            expect([p, s1.smv.length]).toEqual([p, s2.smv.length]);
        }
    });

    it('static: on guarded.pas, which has no else, the false step of each If goes to the If\'s final, one constant', () => {
        const objs = parseText(file('guarded.pas'), grammar).objects;
        const ifs = objs.filter(o => o.cls === 'If');
        expect(ifs.length).toBeGreaterThan(0);
        expect(ifs.every(i => i.slots.else === undefined)).toBe(true);
        const c = compiled(file('guarded.pas'));
        const pcs = [...c.dyn!.values()].map(d => d.writes.get('pc')).filter(v => v !== undefined);
        // Every write of pc is a constant position: no case, no choice left for the run.
        expect(pcs.length).toBeGreaterThan(0);
        for (const v of pcs) expect(v!.k).toBe('pos');
    });

    it('nuXmv gives the same verdicts on guarded with the rules form, where installed', () => {
        const a = opsemToSmv(compiled(file('guarded.pas')));
        const b = opsemToSmv(rulesOf(file('guarded.pas')));
        if (!a.ok || !b.ok) throw new Error('smv');
        const specs = [{ kind: 'invar', p: '!halted' }, { kind: 'ltl', p: 'F (main_pc = done & main_ok & main_d = 0)' }] as const;
        const r1 = nuxmv(a.smv, specs, 'guarded-frag');
        const r2 = nuxmv(b.smv, specs, 'guarded-rules');
        if (!r1 || !r2) return;
        expect(r1.verdicts).toEqual(r2.verdicts);
    }, 120_000);

    const ALONE = SEMANTICS.replace('false -> i.else ?? final', 'false -> i.else');

    it('false -> i.else alone is an error at the target, before any program, with the fallback as its fix', () => {
        const d = lintOpsem(ALONE, inv.metamodel).diagnostics;
        expect(d.map(x => x.code)).toEqual(['fragment-optional']);
        const at = ALONE.indexOf('i.else', ALONE.indexOf('false ->'));
        expect(d[0]).toMatchObject({ severity: 'error', span: { start: at, end: at + 'i.else'.length }, todo: 'i.else ?? ...' });
        expect(d[0].message).toBe("i.else can be absent: say where to go, 'i.else ?? final', or make the slot required (lower bound 1)");
        // The fix, written after the target, gives the text of the prompt.
        const fixed = ALONE.slice(0, d[0].span!.end) + ' ?? final' + ALONE.slice(d[0].span!.end);
        expect(fixed).toBe(SEMANTICS);
        // A wiring of an optional slot is not a target on it: final(i.else) -> final stays as it is.
        expect(SEMANTICS).toContain('final(i.else) -> final');
    });

    it('a fallback on a mandatory slot is a warning, on a list an error; with no bounds stated, nothing', () => {
        const req = lintOpsem(SEMANTICS.replace('true  -> i.then', 'true  -> i.then ?? final'), inv.metamodel).diagnostics;
        expect(req.map(x => [x.code, x.severity])).toEqual([['fragment-fallback-required', 'warning']]);
        expect(req[0].message).toBe('then is required (1..1): the fallback never applies');
        const list = lintOpsem(SEMANTICS.replace('initial -> c.stmts', 'initial -> c.stmts ?? final'), inv.metamodel).diagnostics;
        expect(list.map(x => [x.code, x.severity])).toEqual([['fragment-fallback-list', 'error']]);
        // A metamodel with no bounds: no slot is taken for optional, and a fallback is not checked against them.
        const strip = <T extends { lower?: number; upper?: number }>(f: T): T => { const { lower: _l, upper: _u, ...rest } = f; return rest as T; };
        const bare = { ...inv.metamodel, classes: inv.metamodel.classes.map(c => ({ ...c, attributes: c.attributes?.map(strip), references: c.references?.map(strip) })) };
        expect(lintOpsem(ALONE, bare).diagnostics).toEqual([]);
        expect(lintOpsem(SEMANTICS.replace('true  -> i.then', 'true  -> i.then ?? final'), bare).diagnostics).toEqual([]);
    });

    it('a chain: i.else ?? i.then ?? final nests, and the else body is evaluated outside the arm', () => {
        const text = SEMANTICS.replace('false -> i.else ?? final', 'false -> i.else ?? i.then ?? final');
        const spec = parseOpsem(text);
        expect(spec.errors).toEqual([]);
        const sugar = desugarOpsem(spec.spec, inv.metamodel);
        // i.then is required: the inner fallback never applies, and says so.
        expect(sugar.diagnostics.map(x => x.code)).toEqual(['fragment-fallback-required']);
        const rule = sugar.spec.decls.filter(d => d.k === 'rule' && d.cls === 'If')[1] as Extract<typeof sugar.spec.decls[number], { k: 'rule' }>;
        const pc = rule.effects.find(e => e.k === 'pc')!;
        expect(pc.k === 'pc' && pc.value.k).toBe('case');
        const outer = (pc as { value: { k: 'case'; otherwise?: { k: string } } }).value;
        expect(outer.otherwise?.k).toBe('case');
    });
});


// ── P-2026-12-17-2346: Compound is its list (R-OPS-77) ─────────────────────────

describe('Pascal-0: Compound is its list, with no position of its own (P-2026-12-17-2346, R-OPS-77)', () => {
    const COMPOUND_LIST = `fragment Compound c {
  initial -> c.stmts
  final(c.stmts) -> final
}
`;
    /** The form R-OPS-77 replaced: the compound takes a step of its own on entry. */
    const COMPOUND_SELF = `fragment Compound c {
  c -> c.stmts
  final(c.stmts) -> final
}
`;
    const SELF_SEMANTICS = SEMANTICS.replace(COMPOUND_LIST, COMPOUND_SELF);
    const compileWith = (semantics: string, text: string): OpsemCompileResult => {
        const r = parseText(text, grammar);
        if (r.errors.length) throw new Error(`parse: ${JSON.stringify(r.errors.slice(0, 3))}`);
        const c = compileOpsem(semantics, inv.metamodel, r.objects);
        if (!c.ok || !c.program) throw new Error(`compile: ${JSON.stringify(c.diagnostics)}`);
        return c;
    };

    /** The empty and nested compounds, each with the steps on the list form and on the self form (measured). */
    const CASES: readonly { readonly name: string; readonly text: string; readonly steps: readonly [number, number] }[] = [
        { name: 'alone', text: 'program t; var x: 0..3; begin begin end end.', steps: [0, 1] },
        { name: 'last', text: 'program t; var x: 0..3; begin x := 1; begin end end.', steps: [1, 2] },
        { name: 'first', text: 'program t; var x: 0..3; begin begin end; x := 1 end.', steps: [1, 2] },
        { name: 'nested', text: 'program t; var x: 0..3; begin x := 0; begin begin end; begin x := 1; begin end end end; x := x + 1 end.', steps: [3, 7] },
        { name: 'then', text: 'program t; var x: 0..3; begin x := 0; if x = 0 then begin end else x := 2; x := x + 1 end.', steps: [3, 4] },
        { name: 'else', text: 'program t; var x: 0..3; begin x := 0; if x = 1 then x := 2 else begin end; x := x + 1 end.', steps: [3, 4] },
        { name: 'while', text: 'program t; var x: 0..3; begin x := 0; while x > 0 do begin end; while x < 2 do begin begin end; x := x + 1 end end.', steps: [7, 11] },
        { name: 'for', text: 'program t; var i: 0..3; x: 0..3; begin x := 0; for i := 1 to 3 do begin end; x := i end.', steps: [6, 9] },
        { name: 'repeat', text: 'program t; var x: 0..3; begin x := 0; repeat begin end until true; repeat begin end; x := x + 1 until x = 2 end.', steps: [6, 9] },
    ];

    it('the fixture writes Compound as its list, and the self form is the one it replaced', () => {
        expect(SEMANTICS).toContain(COMPOUND_LIST);
        expect(SELF_SEMANTICS).not.toBe(SEMANTICS);
        expect(lintOpsem(SELF_SEMANTICS, inv.metamodel).diagnostics).toEqual([]);
    });

    it('the empty and nested compounds: same end and values as the self form and the interpreter, closures and JjEL alike', () => {
        for (const k of CASES) {
            const list = compileWith(SEMANTICS, k.text);
            const self = compileWith(SELF_SEMANTICS, k.text);
            const ref = interpret(k.text);
            for (const closures of [true, false]) {
                const a = run(list, closures);
                const b = run(self, closures);
                expect([k.name, closures, a.end, a.vars]).toEqual([k.name, closures, b.end, b.vars]);
                expect([k.name, closures, a.end]).toEqual([k.name, closures, { kind: 'done' }]);
                for (const v of Object.keys(ref)) expect([k.name, v, a.vars[v]]).toEqual([k.name, v, ref[v]]);
                expect([k.name, closures, a.steps, b.steps]).toEqual([k.name, closures, ...k.steps]);
            }
            // Closures and JjEL agree at every step on the list form.
            expect(run(list, true).trail).toEqual(run(list, false).trail);
        }
    });

    it('the six programs: same end and values as the self form, closures and JjEL alike; goldbach and edge lose the compound steps', () => {
        const fewer: Record<string, [number, number]> = {};
        for (const p of PROGRAMS) {
            const list = compileWith(SEMANTICS, file(p));
            const self = compileWith(SELF_SEMANTICS, file(p));
            for (const closures of [true, false]) {
                const a = run(list, closures);
                const b = run(self, closures);
                expect([p, closures, a.end, a.vars]).toEqual([p, closures, b.end, b.vars]);
                if (closures) fewer[p] = [a.steps, b.steps];
            }
        }
        expect(fewer).toEqual({
            'goldbach.pas': [GOLDBACH_STEPS, 825], 'edge.pas': [20, 23], 'overflow.pas': [2, 2],
            'divzero.pas': [DIVZERO_STEPS, DIVZERO_STEPS], 'guarded.pas': [12, 12], 'nearest.pas': [11, 11],
        });
    });

    it('no warning: a Compound no write of pc reaches is not stuck (R-OPS-81); positions, trace and .smv as before', () => {
        const plain = (_k: string, v: unknown): unknown => (v instanceof Map ? [...v] : v instanceof Set ? [...v] : v);
        const fingerprint = (c: OpsemCompileResult): string => {
            const smv = opsemToSmv(c);
            return createHash('sha256').update(JSON.stringify([c.program, c.trace, c.dyn, smv.ok ? smv.smv : smv], plain)).digest('hex').slice(0, 16);
        };
        // P-2026-12-18-0816: the fixture's For now leaves its body with guards; the For it replaced, compiled inline, keeps
        // the fingerprint byte for byte, and gets only the new warning fragment-no-else, on its binder.
        const old = compileWith(OLD_SEMANTICS, file('goldbach.pas'));
        // Measured on the compiler of da1c80074, before R-OPS-81, which gave four w:stuck, one per Compound.
        expect(fingerprint(old)).toBe('0c1ca1284039967e');
        expect(old.diagnostics.map(d => [d.code, d.severity])).toEqual([['fragment-no-else', 'warning']]);
        const c = compileWith(SEMANTICS, file('goldbach.pas'));
        expect(c.diagnostics).toEqual([]);
        // Every Compound keeps its literal in pc's enum.
        const compounds = parseText(file('goldbach.pas'), grammar).objects.filter(o => o.cls === 'Compound').map(o => o.id);
        expect(compounds).toHaveLength(4);
        const positioned = new Set(c.trace!.positions.values());
        for (const id of compounds) expect(positioned.has(id)).toBe(true);
        for (const k of CASES) expect([k.name, compileWith(SEMANTICS, k.text).diagnostics]).toEqual([k.name, []]);
    });

    it('static: the list form gives no Compound a position of its own, the self form one per compound', () => {
        const text = CASES.find(k => k.name === 'nested')!.text;
        const compounds = parseText(text, grammar).objects.filter(o => o.cls === 'Compound').map(o => o.id);
        expect(compounds).toHaveLength(4);
        /** How many writes of pc go to a compound: the position names map back to their objects through the trace. */
        const targets = (c: OpsemCompileResult): number => [...c.dyn!.values()].filter(d => {
            const v = d.writes.get('pc');
            return v !== undefined && v.k === 'pos' && compounds.includes(c.trace!.positions.get(v.lit) ?? '');
        }).length;
        expect(targets(compileWith(SEMANTICS, text))).toBe(0);
        expect(targets(compileWith(SELF_SEMANTICS, text))).toBeGreaterThan(0);
    });
});

// ── P-2026-12-18-0816: guards and effects on the arcs that leave a part, with [else] (R-OPS-75) ─────────────────────

describe('Pascal-0: For leaves its body with guards, the position after the body made by the compiler (P-2026-12-18-0816)', () => {
    const compileWith = (semantics: string, text: string): OpsemCompileResult => {
        const r = parseText(text, grammar);
        if (r.errors.length) throw new Error(`parse: ${JSON.stringify(r.errors.slice(0, 3))}`);
        const c = compileOpsem(semantics, inv.metamodel, r.objects);
        if (!c.ok || !c.program) throw new Error(`compile: ${JSON.stringify(c.diagnostics)}`);
        return c;
    };
    /** The values of a run but pc, whose literals differ, and the old For's `f.[active]` attributes, which the new one has not. */
    const own = (v: Vars): Vars => Object.fromEntries(Object.entries(v).filter(([n]) => n !== 'pc' && !/^v_active_/.test(n)));
    /** The pc of every step of a run's trail, in order. */
    const pcs = (r: Run): string[] => r.trail.map(t => String(JSON.parse(t.slice(t.indexOf(' ') + 1)).pc));

    /** For cases, each with whether the interpreter is a reference: a body that writes the loop variable is not, there. */
    const FOR_CASES: readonly { readonly name: string; readonly text: string; readonly interpreter: boolean }[] = [
        { name: 'empty body', text: 'program t; var i: 0..3; x: 0..3; begin x := 0; for i := 1 to 3 do begin end; x := i end.', interpreter: true },
        { name: 'empty range', text: 'program t; var i: 0..3; x: 0..3; begin x := 2; for i := 3 to 1 do x := 0; x := x + 1 end.', interpreter: true },
        { name: 'one turn', text: 'program t; var i: 0..3; x: 0..3; begin x := 0; for i := 2 to 2 do x := x + 1 end.', interpreter: true },
        { name: 'writes the loop variable', text: 'program t; var i: 0..9; x: 0..9; begin x := 0; for i := 1 to 6 do begin x := x + 1; i := i + 1 end end.', interpreter: false },
        { name: 'nested', text: 'program t; var i: 0..3; j: 0..3; x: 0..9; begin x := 0; for i := 1 to 3 do for j := i to 3 do x := x + 1 end.', interpreter: true },
        { name: 'last of a For', text: 'program t; var i: 0..3; j: 0..3; x: 0..9; begin x := 0; for i := 1 to 2 do begin x := x + 1; for j := 1 to 2 do x := x + 1 end end.', interpreter: true },
        { name: 'empty last of a For', text: 'program t; var i: 0..3; j: 0..3; x: 0..9; begin x := 0; for i := 1 to 2 do begin x := x + 1; for j := 2 to 1 do x := 0 end end.', interpreter: true },
    ];

    it('the fixture writes For as the prompt, with no f.[active]; the old For lints with the new warning only', () => {
        expect(SEMANTICS).toContain(NEW_FOR);
        expect(SEMANTICS).not.toContain('[active]');
        expect(lintOpsem(SEMANTICS, inv.metamodel).diagnostics).toEqual([]);
        const old = lintOpsem(OLD_SEMANTICS, inv.metamodel).diagnostics;
        expect(old.map(d => [d.code, d.severity, d.todo])).toEqual([['fragment-no-else', 'warning', 'f -> ... [else]']]);
        const at = OLD_SEMANTICS.indexOf('f -> f.body [!f.[active]');
        expect(old[0].span?.start).toBe(at);
        expect(old[0].message).toBe("f has guarded arcs and no '[else]': where no guard holds, the run stops there");
    });

    it('the six programs: same end, values and steps as the old For, closures and JjEL alike', () => {
        const steps: Record<string, number> = {};
        for (const p of PROGRAMS) {
            const now = compileWith(SEMANTICS, file(p));
            const old = compileWith(OLD_SEMANTICS, file(p));
            for (const closures of [true, false]) {
                const a = run(now, closures);
                const b = run(old, closures);
                expect([p, closures, a.steps, a.end, own(a.vars)]).toEqual([p, closures, b.steps, b.end, own(b.vars)]);
                if (closures) steps[p] = a.steps;
            }
            expect(run(now, true).trail).toEqual(run(now, false).trail);
        }
        expect(steps['goldbach.pas']).toBe(GOLDBACH_STEPS);
        expect(steps['edge.pas']).toBe(20);
    });

    it('empty body, empty range, a body that writes the loop variable, nested and last For: as the old For and the interpreter', () => {
        for (const k of FOR_CASES) {
            const now = compileWith(SEMANTICS, k.text);
            const old = compileWith(OLD_SEMANTICS, k.text);
            const ref = k.interpreter ? interpret(k.text) : undefined;
            for (const closures of [true, false]) {
                const a = run(now, closures);
                const b = run(old, closures);
                expect([k.name, closures, a.steps, a.end, own(a.vars)]).toEqual([k.name, closures, b.steps, b.end, own(b.vars)]);
                if (ref) for (const v of Object.keys(ref)) expect([k.name, v, a.vars[v]]).toEqual([k.name, v, ref[v]]);
            }
            expect(run(now, true).trail).toEqual(run(now, false).trail);
        }
        // The guard reads the state after the body's last effect: i := i + 1 in the body makes three turns of six.
        const w = run(compileWith(SEMANTICS, FOR_CASES[3].text), true);
        expect(w.vars).toMatchObject({ x: 3, i: 6 });
    });

    it('a step rests after the body, one pc value per For, named in the trace and in no position; an empty body goes straight there', () => {
        const text = FOR_CASES.find(k => k.name === 'nested')!.text;
        const objs = parseText(text, grammar).objects;
        const fors = objs.filter(o => o.cls === 'For').map(o => o.id);
        expect(fors).toHaveLength(2);
        const c = compileWith(SEMANTICS, text);
        const connectors = c.trace!.connectors!;
        expect([...connectors.values()]).toEqual(fors.map(id => ({ id, slot: 'body' })));
        for (const lit of connectors.keys()) expect(c.trace!.positions.has(lit)).toBe(false);
        // The old For has none, and its trace has no field for them.
        expect(compileWith(OLD_SEMANTICS, text).trace!.connectors).toBeUndefined();
        const seen = pcs(run(c, true));
        for (const lit of connectors.keys()) expect(seen).toContain(lit);
        // Empty body: the step that enters the body writes the position after it.
        const empty = compileWith(SEMANTICS, FOR_CASES[0].text);
        const [after] = [...empty.trace!.connectors!.keys()];
        const trail = pcs(run(empty, true));
        // x := 0, then For's test enters the empty body: pc is already the position after it.
        expect(trail[1]).toBe(after);
    });

    it('nuXmv: the verdicts of the old For, and a counterexample that rests after a body, where installed', () => {
        const text = FOR_CASES.find(k => k.name === 'last of a For')!.text;
        const now = compileWith(SEMANTICS, text);
        const old = compileWith(OLD_SEMANTICS, text);
        const a = opsemToSmv(now);
        const b = opsemToSmv(old);
        if (!a.ok || !b.ok) throw new Error('smv');
        const specs = [{ kind: 'invar', p: '!halted' }, { kind: 'ltl', p: 'F (main_pc = done & main_x = 6)' }, { kind: 'invar', p: 'main_pc = done -> main_x < 6' }] as const;
        const r1 = nuxmv(a.smv, specs, 'for-new');
        const r2 = nuxmv(b.smv, specs, 'for-old');
        const [after] = [...now.trace!.connectors!.keys()];
        const r3 = nuxmv(a.smv, [{ kind: 'invar', p: `main_pc != ${after}` }], 'for-after');
        if (!r1 || !r2 || !r3) return;
        expect(r1.verdicts).toEqual([true, true, false]);
        expect(r1.verdicts).toEqual(r2.verdicts);
        expect(r3.verdicts).toEqual([false]);
        const pcsOf = [...r3.out.matchAll(/^\s*main_pc = (\S+)$/gm)].map(m => m[1]);
        expect(pcsOf[pcsOf.length - 1]).toBe(after);
        // The counterexample dialog names the value of pc as the panel does: the For and its slot.
        const classOf = new Map(parseText(text, grammar).objects.map(o => [o.id, o.cls]));
        expect(olPositionLabel({ trace: now.trace!, classOf }, pcsOf[pcsOf.length - 1])).toBe('for #1 · after body');
        expect(now.trace!.connectors!.get(after)).toEqual({ id: parseText(text, grammar).objects.find(o => o.cls === 'For')!.id, slot: 'body' });
    }, 120_000);
});

describe('Pascal-0: Repeat leaves its list with a guard and [else], inline (P-2026-12-18-0816)', () => {
    const REPEAT = `fragment Repeat r {
  initial -> r.stmts
  final(r.stmts) -> r
  r -> test eval(r.cond) {
    true  -> final
    false -> r.stmts
  }
}
`;
    const GUARDED = `fragment Repeat r {
  initial -> r.stmts
  final(r.stmts) -> final [eval(r.cond)]
  final(r.stmts) -> r.stmts [else]
}
`;
    const GUARDED_SEMANTICS = SEMANTICS.replace(REPEAT, GUARDED);
    const REPEATS = [
        'program t; var x: 0..3; begin x := 0; repeat begin end until true; repeat begin end; x := x + 1 until x = 2 end.',
        'program t; var x: 0..9; y: 0..9; begin x := 0; y := 0; repeat repeat y := y + 1 until y >= x; x := x + 2 until x > 6 end.',
    ];
    const compileWith = (semantics: string, text: string): OpsemCompileResult => {
        const c = compileOpsem(semantics, inv.metamodel, parseText(text, grammar).objects);
        if (!c.ok || !c.program) throw new Error(`compile: ${JSON.stringify(c.diagnostics)}`);
        return c;
    };

    it('lints clean, and every program ends with the values and steps of the fixture, closures and JjEL alike', () => {
        expect(SEMANTICS).toContain(REPEAT);
        expect(lintOpsem(GUARDED_SEMANTICS, inv.metamodel).diagnostics).toEqual([]);
        for (const text of [...PROGRAMS.map(file), ...REPEATS]) {
            const a0 = compileWith(GUARDED_SEMANTICS, text);
            const b0 = compileWith(SEMANTICS, text);
            for (const closures of [true, false]) {
                const a = run(a0, closures);
                const b = run(b0, closures);
                const own = (v: Vars): Vars => Object.fromEntries(Object.entries(v).filter(([n]) => n !== 'pc'));
                expect([text.slice(0, 60), closures, a.steps, a.end, own(a.vars)]).toEqual([text.slice(0, 60), closures, b.steps, b.end, own(b.vars)]);
            }
        }
        // The position after the list is the repeat's; an empty list goes straight there.
        const c = compileWith(GUARDED_SEMANTICS, REPEATS[0]);
        expect([...c.trace!.connectors!.values()].map(v => v.slot)).toEqual(['stmts', 'stmts']);
        expect(run(c, true).vars).toMatchObject({ x: 2 });
    });
});

describe('[else] and the arcs that leave a part: errors and the warning, before any program (P-2026-12-18-0816)', () => {
    const lint = (text: string) => lintOpsem(text, inv.metamodel).diagnostics;
    const ELSE = 'final(f.body) -> final [else]';

    it('a second [else] from the same source is an error on its guard', () => {
        const text = SEMANTICS.replace(ELSE, `${ELSE}\n  final(f.body) -> f [else]`);
        const d = lint(text);
        expect(d.map(x => [x.code, x.severity])).toEqual([['fragment-else-duplicate', 'error']]);
        const at = text.indexOf('[else]', text.indexOf('final(f.body) -> f [else]'));
        expect(d[0].span).toEqual({ start: at, end: at + '[else]'.length });
        expect(d[0].message).toBe("a second '[else]' from final(f.body): at most one per source");
    });

    it('[else] with no guarded arc beside it is an error on its guard', () => {
        const text = SEMANTICS.replace('final(f.body) -> f.body [f.var.[value] < f.[limit]] /', 'final(f.body) -> f.body /');
        const d = lint(text);
        expect(d.map(x => [x.code, x.severity])).toEqual([['fragment-else-alone', 'error']]);
        const at = text.indexOf('[else]');
        expect(d[0].span).toEqual({ start: at, end: at + '[else]'.length });
        expect(d[0].message).toBe("'[else]' from final(f.body) has no guarded arc beside it: it holds where no other guard of final(f.body) does, and there is none");
    });

    it('[else] on initial and on a named exit is a syntax error', () => {
        const d = lint(SEMANTICS.replace('initial -> c.stmts', 'initial -> c.stmts [else]'));
        expect(d.map(x => x.code)).toHaveLength(1);
        expect(d[0].severity).toBe('error');
        expect(d[0].message).toBe("'[else]' on a structural arc: an arc from 'initial' carries no guard and no effect");
        const at = SEMANTICS.indexOf('initial -> c.stmts') + 'initial -> c.stmts '.length;
        expect(d[0].span).toEqual({ start: at, end: at + '[else]'.length });
        const exit = parseOpsem('control S\nstart W w\nfragment W w {\n  w -> w.body\n  final(w.body) -> final\n  break(w.body) -> final [else]\n}\n');
        expect(exit.errors.map(e => e.message)).toEqual(["'[else]' on a structural arc: an arc from a named exit carries no guard and no effect"]);
    });

    it('several arcs out of a part, one with no guard: an error on that arc', () => {
        const text = SEMANTICS.replace(ELSE, 'final(f.body) -> final');
        const d = lint(text);
        expect(d.map(x => [x.code, x.severity])).toEqual([['fragment-unguarded', 'error']]);
        const at = text.indexOf('final(f.body) -> final\n');
        expect(d[0].span).toEqual({ start: at, end: at + 'final(f.body) -> final'.length });
        expect(d[0].message).toBe("final(f.body) has 2 arcs: each carries a guard, or '[else]'");
    });

    it('a part left only by guarded arcs, no [else]: the warning fragment-no-else, not an error', () => {
        const text = SEMANTICS.replace(ELSE, 'final(f.body) -> final [f.var.[value] >= f.[limit]]');
        const d = lint(text);
        expect(d.map(x => [x.code, x.severity, x.todo])).toEqual([['fragment-no-else', 'warning', 'final(f.body) -> ... [else]']]);
        const at = text.indexOf('final(f.body) -> f.body [');
        expect(d[0].span?.start).toBe(at);
        expect(d[0].message).toBe("final(f.body) has guarded arcs and no '[else]': where no guard holds, the run stops there");
        // It compiles, and runs as the fixture.
        const c = compileOpsem(text, inv.metamodel, parseText(file('goldbach.pas'), grammar).objects);
        expect(c.ok).toBe(true);
        expect(run(c, true).steps).toBe(GOLDBACH_STEPS);
    });

    it('the text form of the position after a part never reaches a message', () => {
        const texts = [
            SEMANTICS.replace(ELSE, `${ELSE}\n  final(f.body) -> f [else]`),
            SEMANTICS.replace(ELSE, 'final(f.body) -> final'),
            SEMANTICS.replace(ELSE, 'final(f.body) -> final [f.var.[value] >= f.[limit]]'),
            SEMANTICS.replace('final(f.body) -> f.body [f.var.[value] < f.[limit]] /', 'final(f.body) -> f.body /'),
        ];
        for (const t of texts) for (const d of lint(t)) expect(`${d.message} ${d.todo ?? ''}`).not.toMatch(/after:/);
    });
});
