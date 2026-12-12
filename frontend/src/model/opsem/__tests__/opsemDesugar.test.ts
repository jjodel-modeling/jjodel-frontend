/**
 * P-2026-12-12-0200, slice S2 of the fragment form (discovery_2026-12-12_jjsem_fragment_form.md §3, §4, §9.3): the
 * desugarer turns `tiny2.frag.opsem` into core that compiles to the same `OlProgram` as `tiny2.opsem` (the gate), leaves
 * a text without fragments untouched, and diagnoses what this slice does not support.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../codegen/textual/style';
import { parseText } from '../../../codegen/textual/parser';
import type { TextObject } from '../../../codegen/textual/metamodel';
import { compileOpsem, lintOpsem } from '../opsemCompile';
import type { OpsemCompileResult } from '../opsemCompile';
import { desugarOpsem, opsemArmKey } from '../opsemDesugar';
import { opsemExprText } from '../opsemFragments';
import { parseOpsem } from '../opsemParse';
import type { OpsemDecl, OpsemEffect, OpsemSpec } from '../opsemTypes';
import { tiny, tinyFile } from './tinyFixture';

const DIR = join(__dirname, 'fixtures', 'tiny2');
const file = (name: string): string => readFileSync(join(DIR, name), 'utf8');

const CORE = file('tiny2.opsem');
const FRAG = file('tiny2.frag.opsem');

const inv = inverseEbnf(file('tiny2.ebnf'));
const mm = inv.metamodel;
const resolved = resolveAnnotations(inv.record, namedIds(mm), mm);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);

function model(text: string): readonly TextObject[] {
    const r = parseText(text, grammar);
    if (r.errors.length) throw new Error(JSON.stringify(r.errors));
    return r.objects;
}

/** An empty block, a block of three, a while in an if, an if in a while (report §3.3, the inline model). */
const INLINE = `program e {
  var n : 0..3 = 0
  var f : 0..1 = 1
  { }
  { set n := 1 set n := 2 set n := 0 }
  if (n < 1) then while (n < 2) do set n := n + 1 else { }
  while (n < 3) do { if (0 < f) then set f := 0 else set n := n + 1 }
}`;

const MODELS: Record<string, readonly TextObject[]> = {
    'gcd2.tiny': model(file('gcd2.tiny')),
    'gcd2_free.tiny': model(file('gcd2_free.tiny')),
    inline: model(INLINE),
};

function parsed(text: string): OpsemSpec {
    const r = parseOpsem(text);
    if (r.errors.length) throw new Error(JSON.stringify(r.errors));
    return r.spec;
}

/**
 * The program, its trace and its diagnostics with the text lines taken out: the comment of an operation names the line
 * of its rule (`opsemCompile.ts`, `comments`), which is where the rule is written, and is the only place they differ.
 */
function comparable(r: OpsemCompileResult, binders = true): unknown {
    const comment = (c: string): string => {
        const out = c.replace(/, line \d+\)/, ')');
        return binders ? out : out.replace(/\((\w+) \w+\)/, '($1)');
    };
    const program = JSON.parse(JSON.stringify(r.program, (k, v) => (k === 'comments'
        ? Object.fromEntries(Object.entries(v as Record<string, string>).map(([op, c]) => [op, comment(c)]))
        : v)));
    return {
        ok: r.ok,
        program,
        free: r.free,
        positions: [...(r.trace?.positions ?? [])],
        operations: [...(r.trace?.operations ?? [])].map(([op, t]) => [op, t.rule, t.id]),
        diagnostics: r.diagnostics.map(d => [d.severity, d.code, d.object]),
    };
}

// ── the printed core ─────────────────────────────────────────────────────────

const effectText = (e: OpsemEffect): string => (e.k === 'pc' ? `pc := ${opsemExprText(e.value)}` : `${opsemExprText(e.target)}.[${e.name}] := ${opsemExprText(e.value)}`);

function declText(d: OpsemDecl): string {
    switch (d.k) {
        case 'control': return `control ${d.cls}`;
        case 'start': return `start ${d.cls} ${d.binder} = ${opsemExprText(d.value)}`;
        case 'state': return `state ${d.cls} ${d.binder} .[${d.name}]`;
        case 'attr': return `attr ${d.name}(${d.block ? 'block ' : ''}${d.cls} ${d.binder}) = ${opsemExprText(d.body)}`;
        case 'eval': return `eval ${d.cls}`;
        case 'rule': return `rule ${d.index} ${d.cls} ${d.binder}: ${opsemExprText(d.guard)} -> ${d.effects.map(effectText).join(', ')}`;
        case 'fragment': return `fragment ${d.cls} ${d.binder}`;
    }
}

/** Report §3.3 variant D2, as the desugarer writes it: owner arms most specific first, then text order. */
const EXPECTED_CORE = [
    'control Stmt',
    'start Program p = initial(p)',
    'state Decl v .[value]',
    'eval BinaryExpr',
    'eval UnaryExpr',
    'eval VarRef',
    'eval IntLit',
    'attr initial(Stmt s) = s',
    'attr initial(block Stmt b) = case b.first of Stmt t: initial(t) ; else: final(b)',
    'attr final(block Stmt b) = case b.owner of Block k: final(k) ; Program p: done',
    'attr final(Stmt s) = case s.owner of Block k: (case s.following of Stmt t: initial(t) ; else: final(k.stmts)) ; While w: w ; If i: final(i) ; '
        + 'Program p: case s.following of Stmt t: initial(t) ; else: final(p.body)',
    'attr initial(Program p) = initial(p.body)',
    'rule 1 Block k: pc = k -> pc := initial(k.stmts)',
    'rule 2 Assign a: pc = a -> pc := final(a), a.target.[value] := eval(a.value)',
    'rule 3 While w: pc = w & eval(w.cond) -> pc := initial(w.body)',
    'rule 4 While w: pc = w & !eval(w.cond) -> pc := final(w)',
    'rule 5 If i: pc = i & eval(i.cond) -> pc := initial(i.then)',
    'rule 6 If i: pc = i & !eval(i.cond) -> pc := initial(i.else)',
];

describe('opsemDesugar: the gate, Tiny in fragments compiles to the OlProgram of tiny2.opsem', () => {
    for (const [name, objects] of Object.entries(MODELS)) {
        it(`${name}: the two programs are deeply equal`, () => {
            const core = compileOpsem(CORE, mm, objects);
            const frag = compileOpsem(FRAG, mm, objects);
            expect(core.ok, JSON.stringify(core.diagnostics)).toBe(true);
            expect(frag.ok, JSON.stringify(frag.diagnostics)).toBe(true);
            expect(frag.diagnostics).toEqual([]);
            expect(comparable(frag)).toEqual(comparable(core));
            // The guards and writes before printing agree too, operation by operation.
            expect([...frag.dyn!]).toEqual([...core.dyn!]);
        });
    }

    it('the inline model has what the gate needs to see: an empty block, a block of three, nested loops', () => {
        const r = compileOpsem(FRAG, mm, MODELS.inline);
        expect(r.trace!.positions.size).toBe(15);
        expect(r.program!.classes[0].operations!.length).toBe(18);
    });
});

describe('opsemDesugar: the declarations it writes', () => {
    it('tiny2.frag.opsem desugars to the attr and rule set of report §3.3 (D2), with no diagnostic', () => {
        const r = desugarOpsem(parsed(FRAG), mm);
        expect(r.diagnostics).toEqual([]);
        expect(r.spec.decls.map(declText)).toEqual(EXPECTED_CORE);
    });

    it('every generated declaration carries the place of the item it comes from', () => {
        const r = desugarOpsem(parsed(FRAG), mm);
        const lines = FRAG.split('\n');
        const rules = r.spec.decls.filter((d): d is Extract<OpsemDecl, { k: 'rule' }> => d.k === 'rule');
        expect(rules.map(d => lines[d.at.line - 1].trim())).toEqual([
            'k -> k.stmts', 'a -> final / a.target.[value] := eval(a.value)',
            'w -> test eval(w.cond) {', 'w -> test eval(w.cond) {', 'i -> test eval(i.cond) {', 'i -> test eval(i.cond) {',
        ]);
        for (const d of rules) expect(FRAG.slice(d.span!.start, d.span!.end).startsWith(lines[d.at.line - 1].trim())).toBe(true);
        const finals = r.spec.decls.filter(d => d.k === 'attr' && d.name === 'final');
        expect(finals.map(d => lines[d.at.line - 1].trim())).toEqual(['final(p.body) -> done', 'final(p.body) -> done']);
    });

    it('a text without fragments is returned as it is: tiny2.opsem and tiny.opsem', () => {
        const s2 = parsed(CORE);
        expect(desugarOpsem(s2, mm)).toEqual({ spec: s2, diagnostics: [], origin: { rules: new Map(), arms: new Map() } });
        expect(desugarOpsem(s2, mm).spec).toBe(s2);
        const s1 = parsed(tinyFile('tiny.opsem'));
        expect(desugarOpsem(s1, tiny().mm).spec).toBe(s1);
        expect(lintOpsem(CORE, mm).diagnostics).toEqual([]);
    });

    it('lint of the fragment text is clean, and keeps the parsed spec with its fragments', () => {
        const r = lintOpsem(FRAG, mm);
        expect(r.diagnostics).toEqual([]);
        expect(r.spec.decls.filter(d => d.k === 'fragment').map(d => d.cls)).toEqual(['Program', 'Block', 'Assign', 'While', 'If']);
    });
});

describe('opsemDesugar: lists', () => {
    it('an empty Block passes through: its initial is its final', () => {
        const r = compileOpsem(FRAG, mm, model('program e { var n : 0..3 = 0 { } set n := 1 }'));
        expect(r.ok, JSON.stringify(r.diagnostics)).toBe(true);
        // The empty block's step goes straight to the assignment after it.
        const ops = r.program!.classes[0].operations!;
        const [blockLit, assignLit] = [...r.trace!.positions.keys()];
        const step = ops.find(o => JSON.stringify(o.pre).includes(blockLit))!;
        expect(JSON.stringify(step.body)).toContain(`"value":"${assignLit}"`);
        const core = compileOpsem(CORE, mm, model('program e { var n : 0..3 = 0 { } set n := 1 }'));
        expect(comparable(r)).toEqual(comparable(core));
    });

    it('a While whose body is an empty block loops on the test', () => {
        const objects = model('program e { var n : 0..3 = 0 while (n < 1) do { } }');
        const r = compileOpsem(FRAG, mm, objects);
        expect(r.ok, JSON.stringify(r.diagnostics)).toBe(true);
        const [whileLit, blockLit] = [...r.trace!.positions.keys()];
        const ops = r.program!.classes[0].operations!;
        const enter = ops.find(o => JSON.stringify(o.pre).includes(blockLit))!;
        // The body's step goes back to the while, which tests again.
        expect(JSON.stringify(enter.body)).toContain(`"value":"${whileLit}"`);
        expect(comparable(r)).toEqual(comparable(compileOpsem(CORE, mm, objects)));
    });
});

describe('opsemDesugar: diagnostics', () => {
    const one = (text: string, code: string) => {
        const r = desugarOpsem(parsed(text), mm);
        expect(r.diagnostics.map(d => d.code)).toEqual([code]);
        return { d: r.diagnostics[0], text };
    };
    const swap = (from: string, to: string): string => {
        expect(FRAG).toContain(from);
        return FRAG.replace(from, to);
    };

    it('raises gives one diagnostic on the fragment head', () => {
        const { d, text } = one(swap('fragment Assign a {', 'fragment Assign a raises brk {'), 'fragment-unsupported');
        expect(text.slice(d.span!.start, d.span!.end)).toBe('fragment Assign a raises brk');
    });

    it('raising a named exit gives one diagnostic on the item', () => {
        const { d, text } = one(swap('a -> final / a.target', 'a -> brk / a.target'), 'fragment-unsupported');
        expect(text.slice(d.span!.start, d.span!.end)).toBe('a -> brk / a.target.[value] := eval(a.value)');
    });

    it('a catch gives one diagnostic on the item, and its slot counts as unwired', () => {
        const r = desugarOpsem(parsed(swap('final(w.body) -> w', 'brk(w.body) -> w')), mm);
        expect(r.diagnostics.map(d => d.code)).toEqual(['fragment-unsupported', 'fragment-unwired']);
        const text = swap('final(w.body) -> w', 'brk(w.body) -> w');
        expect(text.slice(r.diagnostics[0].span!.start, r.diagnostics[0].span!.end)).toBe('brk(w.body) -> w');
    });

    it('a computed target gives one diagnostic on the item, in a step and in a test branch', () => {
        const a = one(swap('a -> final / a.target', 'a -> { final(a) } / a.target'), 'fragment-unsupported');
        expect(a.text.slice(a.d.span!.start, a.d.span!.end)).toBe('a -> { final(a) } / a.target.[value] := eval(a.value)');
        const b = one(swap('false -> i.else', 'false -> { initial(i.else) }'), 'fragment-unsupported');
        expect(b.text.slice(b.d.span!.start, b.d.span!.end).startsWith('i -> test eval(i.cond) {')).toBe(true);
    });

    it('none of them crashes the compiler: the errors come back as diagnostics', () => {
        const r = compileOpsem(swap('a -> final / a.target', 'a -> brk / a.target'), mm, MODELS['gcd2.tiny']);
        expect(r.ok).toBe(false);
        expect(r.diagnostics.map(d => d.code)).toContain('fragment-unsupported');
    });

    it('F1: a class with a fragment and a hand-written rule', () => {
        const { d, text } = one(`${FRAG}\nrule Assign a: pc = a -> pc := final(a)\n`, 'fragment-style');
        expect(text.slice(d.span!.start, d.span!.end)).toBe('rule Assign a: pc = a -> pc := final(a)');
    });

    it('an unwired slot of control type is an error of the language', () => {
        const { d } = one(swap('  final(w.body) -> w\n', ''), 'fragment-unwired');
        expect(d.message).toContain('w.body');
    });

    it('a generated attribute name written by hand collides', () => {
        const spec = parsed(FRAG);
        const at = { line: 99, col: 1, offset: 0 };
        const hand: OpsemDecl = { k: 'attr', name: 'final', block: false, cls: 'Assign', binder: 'a', body: { k: 'done', at }, at };
        const r = desugarOpsem({ decls: [...spec.decls, hand] }, mm);
        expect(r.diagnostics.map(d => [d.code, d.line])).toEqual([['fragment-name', 99]]);
    });

    it('generated binders step aside from a fragment binder named s or t', () => {
        const text = FRAG.replace(/\bk\b/g, 's').replace(/fragment Assign a/, 'fragment Assign t').replace(/\ba\b(?=( ->|\.target|\.value))/g, 't');
        const r = compileOpsem(text, mm, MODELS.inline);
        expect(r.ok, JSON.stringify(r.diagnostics)).toBe(true);
        // The comments name the binders, which this text renames; everything else is equal.
        expect(comparable(r, false)).toEqual(comparable(compileOpsem(CORE, mm, MODELS.inline), false));
    });

    it('an owner that wires two single slots to different places needs owner equations: one diagnostic', () => {
        const { d, text } = one(swap('final(i.else) -> final', 'final(i.else) -> i'), 'fragment-unsupported');
        expect(text.slice(d.span!.start, d.span!.end)).toBe('final(i.else) -> i');
    });
});

describe('opsemDesugar: the origin map (P-2026-12-12-1050)', () => {
    const r = desugarOpsem(parsed(FRAG), mm);
    const origin = r.origin!;
    const item = (o: { span: { start: number; end: number } } | undefined): string => (o ? FRAG.slice(o.span.start, o.span.end) : '');

    it('every generated rule has an origin, and it names the item the rule comes from', () => {
        const rules = r.spec.decls.filter((d): d is Extract<OpsemDecl, { k: 'rule' }> => d.k === 'rule');
        expect(rules.map(d => d.index)).toEqual([1, 2, 3, 4, 5, 6]);
        expect([...origin.rules.keys()].sort()).toEqual([1, 2, 3, 4, 5, 6]);
        expect([...origin.rules].map(([n, o]) => [n, o.cls, o.item])).toEqual([
            [1, 'Block', 0], [2, 'Assign', 0], [3, 'While', 0], [4, 'While', 0], [5, 'If', 0], [6, 'If', 0],
        ]);
        expect(item(origin.rules.get(1))).toBe('k -> k.stmts');
        expect(item(origin.rules.get(2))).toBe('a -> final / a.target.[value] := eval(a.value)');
    });

    it('the two rules of a test share one origin', () => {
        expect(origin.rules.get(3)).toBe(origin.rules.get(4));
        expect(origin.rules.get(5)).toBe(origin.rules.get(6));
        expect(item(origin.rules.get(3))).toMatch(/^w -> test eval\(w\.cond\) \{[\s\S]*false -> final\s*\}$/);
    });

    it('every generated arm has an origin: the initial of the frame, each wiring', () => {
        expect([...origin.arms.keys()].sort()).toEqual([
            opsemArmKey('final', true, 'Block'), opsemArmKey('final', true, 'Program'),
            opsemArmKey('final', false, 'Block'), opsemArmKey('final', false, 'If'), opsemArmKey('final', false, 'Program'),
            opsemArmKey('final', false, 'While'), opsemArmKey('initial', false, 'Program'),
        ].sort());
        expect(item(origin.arms.get(opsemArmKey('initial', false, 'Program')))).toBe('initial -> p.body');
        expect(item(origin.arms.get(opsemArmKey('final', false, 'While')))).toBe('final(w.body) -> w');
        // A list wiring gives two arms, one item.
        expect(origin.arms.get(opsemArmKey('final', true, 'Block'))).toBe(origin.arms.get(opsemArmKey('final', false, 'Block')));
        // If wires both slots alike: one arm, from the first of the two items.
        expect(origin.arms.get(opsemArmKey('final', false, 'If'))).toMatchObject({ cls: 'If', item: 1 });
        // Every arm of the generated case equations is in the map.
        const arms = r.spec.decls.flatMap(d => (d.k === 'attr' && d.name === 'final' && d.body.k === 'case' ? d.body.arms.map(a => opsemArmKey('final', d.block, a.cls)) : []));
        expect(arms.length).toBe(6);
        for (const k of arms) expect(origin.arms.has(k), k).toBe(true);
    });

    it('a text without fragments gives an empty map', () => {
        const o = desugarOpsem(parsed(CORE), mm).origin!;
        expect(o.rules.size).toBe(0);
        expect(o.arms.size).toBe(0);
    });
});

// ── P-2026-12-12-1205, slice S5: named exits (report §5) ─────────────────────

const DIR3 = join(__dirname, 'fixtures', 'tiny3');
const file3 = (name: string): string => readFileSync(join(DIR3, name), 'utf8');

const CORE3 = file3('tiny3.opsem');
const FRAG3 = file3('tiny3.frag.opsem');

const inv3 = inverseEbnf(file3('tiny3.ebnf'));
const mm3 = inv3.metamodel;
const resolved3 = resolveAnnotations(inv3.record, namedIds(mm3), mm3);
const grammar3 = deriveConcreteGrammar(deriveBaseGrammar(mm3), withStyleOptions(styleOf(resolved3.style.base), resolved3), resolved3);

function model3(text: string): readonly TextObject[] {
    const r = parseText(text, grammar3);
    if (r.errors.length) throw new Error(JSON.stringify(r.errors));
    return r.objects;
}

const MODELS3: Record<string, readonly TextObject[]> = {
    'loop3.tiny': model3(file3('loop3.tiny')),
    'gcd2.tiny': model3(file('gcd2.tiny')),
};

/** The S2 comparison, with the language warning of the fragment text left out: the core text has no `raises` to warn on. */
function comparable3(r: OpsemCompileResult): unknown {
    const c = comparable(r) as { diagnostics: [string, string, string | undefined][] };
    return { ...c, diagnostics: c.diagnostics.filter(([, code]) => code !== 'exit-escape') };
}

describe('opsemDesugar S5: the gate, Tiny with break and continue in fragments compiles to the OlProgram of tiny3.opsem', () => {
    for (const [name, objects] of Object.entries(MODELS3)) {
        it(`${name}: the two programs are deeply equal`, () => {
            const core = compileOpsem(CORE3, mm3, objects);
            const frag = compileOpsem(FRAG3, mm3, objects);
            expect(core.ok, JSON.stringify(core.diagnostics)).toBe(true);
            expect(frag.ok, JSON.stringify(frag.diagnostics)).toBe(true);
            expect(frag.diagnostics.filter(d => d.code !== 'exit-escape')).toEqual(core.diagnostics);
            expect(comparable3(frag)).toEqual(comparable(core));
            expect([...frag.dyn!]).toEqual([...core.dyn!]);
        });
    }
});
