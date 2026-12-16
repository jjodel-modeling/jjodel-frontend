/**
 * P-2026-12-12-0200, slice S2 of the fragment form (discovery_2026-12-12_jjsem_fragment_form.md §3, §4, §9.3): the
 * desugarer turns `tiny2.frag.opsem` into core that compiles to the same `OlProgram` as `tiny2.opsem` (the gate), leaves
 * a text without fragments untouched, and diagnoses what this slice does not support.
 */

import { readdirSync, readFileSync } from 'node:fs';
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
import { desugarOpsem, opsemArmKey, opsemUncaughtExits } from '../opsemDesugar';
import { opsemExprText, opsemFragClasses } from '../opsemFragments';
import { opsemPatchAddCatch, opsemPatchAddInitial, opsemPatchAddStep, opsemPatchAddWiring, opsemPatchApply, opsemPatchCreateFragments, opsemPatchFragmentBinder, opsemPatchRaise, opsemPatchSetEffects, opsemPatchToTest } from '../opsemPatch';
import type { OpsemPatchStep } from '../opsemPatch';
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
        case 'attr': {
            const slot = d.slot !== undefined ? ` . ${d.slot}${d.child !== undefined ? ` ${d.child}` : ''}` : '';
            return `attr ${d.name}(${d.block ? 'block ' : ''}${d.cls} ${d.binder}${slot}) = ${opsemExprText(d.body)}`;
        }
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

    // S5 (P-2026-12-12-1205): named exits are read; these three now get the errors of the names, not 'fragment-unsupported'.
    it('a raises that no item of its fragment raises: exit-unused on the fragment head', () => {
        const { d, text } = one(swap('fragment Assign a {', 'fragment Assign a raises brk {'), 'exit-unused');
        expect(text.slice(d.span!.start, d.span!.end)).toBe('fragment Assign a raises brk');
    });

    it('raising an exit the fragment does not declare: exit-not-raised on the target', () => {
        const { d, text } = one(swap('a -> final / a.target', 'a -> brk / a.target'), 'exit-not-raised');
        expect(text.slice(d.span!.start, d.span!.end)).toBe('brk');
    });

    it('a catch of an exit nobody raises: exit-unknown on the item, and its slot counts as unwired', () => {
        const r = desugarOpsem(parsed(swap('final(w.body) -> w', 'brk(w.body) -> w')), mm);
        expect(r.diagnostics.map(d => d.code)).toEqual(['exit-unknown', 'fragment-unwired']);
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
        expect(r.diagnostics.map(d => d.code)).toContain('exit-not-raised');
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

    // S6b (P-2026-12-12-1328): what S2 reported as unsupported now generates owner equations.
    it('an owner that wires two single slots to different places gets one owner equation per slot and no arm', () => {
        const r = desugarOpsem(parsed(swap('final(i.else) -> final', 'final(i.else) -> i')), mm);
        expect(r.diagnostics).toEqual([]);
        const texts = r.spec.decls.map(declText);
        expect(texts.filter(t => t.startsWith('attr final(If'))).toEqual(['attr final(If i . then) = final(i)', 'attr final(If i . else) = i']);
        expect(texts.find(t => t.startsWith('attr final(Stmt s)'))).not.toContain('If i');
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

describe('opsemDesugar S5: raising, catches, pass-through', () => {
    const r = desugarOpsem(parsed(FRAG3), mm3);
    const lines = (cls: string | RegExp) => r.spec.decls.map(declText).filter(t => (typeof cls === 'string' ? t.includes(cls) : cls.test(t)));

    it('the exits become one equation each, the raising steps rules 7 and 8; tiny3 desugars with no error', () => {
        expect(r.diagnostics.filter(d => d.severity === 'error')).toEqual([]);
        expect(r.exits).toEqual(['break', 'continue']);
        expect(lines(/^attr (break|continue)\(/)).toEqual([
            'attr break(Stmt s) = case s.owner of Block k: break(k) ; While w: final(w) ; If i: break(i)',
            'attr continue(Stmt s) = case s.owner of Block k: continue(k) ; While w: w ; If i: continue(i)',
        ]);
        expect(lines(/^rule [78] /)).toEqual(['rule 7 Break b: pc = b -> pc := break(b)', 'rule 8 Continue c: pc = c -> pc := continue(c)']);
        // The generated list binder steps aside from the binder b of Break.
        expect(lines('attr initial(block')).toEqual(['attr initial(block Stmt b1) = case b1.first of Stmt t: initial(t) ; else: final(b1)']);
    });

    it('tiny2 has no exits: the field is empty and the S2 core is unchanged', () => {
        const r2 = desugarOpsem(parsed(FRAG), mm);
        expect(r2.exits).toEqual([]);
        expect(r2.spec.decls.map(declText)).toEqual(EXPECTED_CORE);
    });

    it('loop3: the break goes to the statement after the loop, through If, Block and the catch of While; the continue to the While', () => {
        const objects = MODELS3['loop3.tiny'];
        const c = compileOpsem(FRAG3, mm3, objects);
        expect(c.ok, JSON.stringify(c.diagnostics)).toBe(true);
        const byCls = (cls: string) => objects.filter(o => o.cls === cls).map(o => o.id);
        const program = objects.find(o => o.cls === 'Program')!;
        const after = (program.slots.body as string[]).at(-1)!;
        expect(objects.find(o => o.id === after)!.cls).toBe('Assign');
        const [brk] = byCls('Break');
        const [cont] = byCls('Continue');
        const [loop] = byCls('While');
        const target = (op: string): string => {
            const o = c.program!.classes[0].operations!.find(x => x.name === op)!;
            const lit = (o.body[0] as unknown as { value: { value: string } }).value.value;
            return c.trace!.positions.get(lit)!;
        };
        expect(target(`r7_${brk}`)).toBe(after);
        expect(target(`r8_${cont}`)).toBe(loop);
        // Both sit in an If in the Block of the While: the walk crosses two pass-through arms.
        const owner = (id: string) => objects.find(o => Object.values(o.slots).some(v => v === id || (Array.isArray(v) && v.includes(id))))!;
        expect([owner(brk).cls, owner(owner(brk).id).cls, owner(owner(owner(brk).id).id).cls]).toEqual(['If', 'Block', 'While']);
        expect([owner(cont).cls, owner(owner(cont).id).cls, owner(owner(owner(cont).id).id).cls]).toEqual(['If', 'Block', 'While']);
    });

    it('the origin map has the raising rules, each catch and each pass-through arm', () => {
        const o = r.origin!;
        const item = (x: { span: { start: number; end: number } } | undefined): string => (x ? FRAG3.slice(x.span.start, x.span.end) : '');
        expect(item(o.rules.get(7))).toBe('b -> break');
        expect(item(o.rules.get(8))).toBe('c -> continue');
        expect(item(o.arms.get(opsemArmKey('break', false, 'While')))).toBe('break(w.body)    -> final');
        expect(item(o.arms.get(opsemArmKey('continue', false, 'While')))).toBe('continue(w.body) -> w');
        for (const e of ['break', 'continue']) {
            expect(o.arms.get(opsemArmKey(e, false, 'Block'))).toMatchObject({ cls: 'Block', item: -1 });
            expect(item(o.arms.get(opsemArmKey(e, false, 'Block')))).toBe('fragment Block k');
            expect(item(o.arms.get(opsemArmKey(e, false, 'If')))).toBe('fragment If i');
            // A frame gets no arm; a class with no control slot neither.
            expect(o.arms.has(opsemArmKey(e, false, 'Program'))).toBe(false);
            expect(o.arms.has(opsemArmKey(e, false, 'Assign'))).toBe(false);
        }
        const arms = r.spec.decls.flatMap(d => (d.k === 'attr' && (d.name === 'break' || d.name === 'continue') && d.body.k === 'case' ? d.body.arms.map(a => opsemArmKey(d.name, false, a.cls)) : []));
        expect(arms.length).toBe(6);
        for (const k of arms) expect(o.arms.has(k), k).toBe(true);
    });

    it('a catch is structural: the parser rejects a guard or an effect on it', () => {
        const bad = FRAG3.replace('break(w.body)    -> final', 'break(w.body)    -> final [w.cond]');
        expect(parseOpsem(bad).errors.map(e => e.message)).toEqual([expect.stringContaining('a guard on a structural arc')]);
    });

    it('two slots of one owner that treat one exit differently: owner equations for the catches (S6b)', () => {
        const swap3 = (from: string, to: string): string => { expect(FRAG3).toContain(from); return FRAG3.replace(from, to); };
        const breakLines = (text: string): string[] => {
            const r = desugarOpsem(parsed(text), mm3);
            expect(r.diagnostics.filter(d => d.severity === 'error')).toEqual([]);
            return r.spec.decls.map(declText).filter(t => t.startsWith('attr break('));
        };
        // Catches it in then, passes it in else: an owner equation for then, the pass-through arm stays for else.
        const a = swap3('  final(i.else) -> final\n', '  final(i.else) -> final\n  break(i.then) -> final\n');
        expect(breakLines(a)).toEqual([
            'attr break(Stmt s) = case s.owner of Block k: break(k) ; While w: final(w) ; If i: break(i)',
            'attr break(If i . then) = final(i)',
        ]);
        // Catches it in both, to two places: two owner equations, no arm of If.
        const b = swap3('  final(i.else) -> final\n', '  final(i.else) -> final\n  break(i.then) -> final\n  break(i.else) -> i\n');
        expect(breakLines(b)).toEqual([
            'attr break(Stmt s) = case s.owner of Block k: break(k) ; While w: final(w)',
            'attr break(If i . then) = final(i)',
            'attr break(If i . else) = i',
        ]);
        // Catches it in both alike: one arm, from the first.
        const c = swap3('  final(i.else) -> final\n', '  final(i.else) -> final\n  break(i.then) -> final\n  break(i.else) -> final\n');
        const rc = desugarOpsem(parsed(c), mm3);
        expect(rc.diagnostics.filter(d => d.severity === 'error')).toEqual([]);
        expect(rc.spec.decls.map(declText).filter(t => t.startsWith('attr break('))).toEqual(['attr break(Stmt s) = case s.owner of Block k: break(k) ; While w: final(w) ; If i: final(i)']);
        expect(rc.origin!.arms.get(opsemArmKey('break', false, 'If'))).toMatchObject({ cls: 'If', item: 3 });
    });

    it('mixed style: a hand-written rule raises an exit a fragment declares', () => {
        const text = FRAG3
            .replace(/fragment Continue c raises continue \{\n {2}c -> continue\n\}\n/, 'rule Continue c: pc = c -> pc := break(c)\n')
            .replace(/ {2}continue\(w\.body\) -> w[^\n]*\n/, '');
        expect(text).toContain('rule Continue c: pc = c -> pc := break(c)');
        expect(text).not.toContain('continue(w.body)');
        const objects = MODELS3['loop3.tiny'];
        const c = compileOpsem(text, mm3, objects);
        expect(c.ok, JSON.stringify(c.diagnostics)).toBe(true);
        const [brk] = objects.filter(o => o.cls === 'Break').map(o => o.id);
        const [cont] = objects.filter(o => o.cls === 'Continue').map(o => o.id);
        const body = (op: string) => JSON.stringify(c.program!.classes[0].operations!.find(x => x.name === op)!.body);
        // The hand-written continue leaves the loop as the break does.
        expect(body(`r8_${cont}`)).toBe(body(`r7_${brk}`));
    });
});

describe('opsemDesugar S5: the language warning, and the errors of the names', () => {
    const swap3 = (from: string, to: string): string => { expect(FRAG3).toContain(from); return FRAG3.replace(from, to); };
    const errors = (spec: OpsemSpec) => desugarOpsem(spec, mm3).diagnostics.filter(d => d.severity === 'error');

    it('tiny3: one warning per raised exit, on the raises head, naming a shortest path to the frame', () => {
        const ds = desugarOpsem(parsed(FRAG3), mm3).diagnostics;
        expect(ds.map(d => [d.severity, d.code, d.message])).toEqual([
            ['warning', 'exit-escape', "'break' can escape from Break through Program"],
            ['warning', 'exit-escape', "'continue' can escape from Continue through Program"],
        ]);
        expect(ds.map(d => FRAG3.slice(d.span!.start, d.span!.end))).toEqual(['fragment Break b raises break', 'fragment Continue c raises continue']);
    });

    it('a warning stops nothing: lint has no error, compile on loop3 succeeds with the warnings in its diagnostics', () => {
        const lint = lintOpsem(FRAG3, mm3);
        expect(lint.diagnostics.filter(d => d.severity === 'error')).toEqual([]);
        expect(lint.diagnostics.map(d => d.code)).toEqual(['exit-escape', 'exit-escape']);
        const c = compileOpsem(FRAG3, mm3, MODELS3['loop3.tiny']);
        expect(c.ok).toBe(true);
        expect(c.program).toBeDefined();
        expect(c.diagnostics.map(d => [d.severity, d.code])).toEqual([['warning', 'exit-escape'], ['warning', 'exit-escape']]);
    });

    it('a frame that catches the exit closes every path: no warning for it', () => {
        const text = swap3('  final(p.body) -> done\n', '  final(p.body) -> done\n  break(p.body) -> done\n');
        const ds = desugarOpsem(parsed(text), mm3).diagnostics;
        expect(ds.map(d => [d.code, d.message])).toEqual([['exit-escape', "'continue' can escape from Continue through Program"]]);
        expect(compileOpsem(text, mm3, MODELS3['loop3.tiny']).ok).toBe(true);
    });

    it('exit-name: an exit named as a keyword (done, eval) is refused on the head', () => {
        // The parser already refuses a keyword as an exit name; a spec built by other means meets the desugarer's check.
        for (const name of ['done', 'eval']) {
            const spec = JSON.parse(JSON.stringify(parsed(FRAG3)).replace(/"break"/g, `"${name}"`)) as OpsemSpec;
            const ds = errors(spec);
            expect(ds.map(d => d.code)).toEqual(['exit-name']);
            expect(ds[0].message).toBe(`the exit '${name}' of Break has the name of the keyword '${name}': an exit is a generated attribute, give it a name of its own`);
            expect(FRAG3.slice(ds[0].span!.start, ds[0].span!.end)).toBe('fragment Break b raises break');
        }
    });

    it('exit-name: an exit named as a hand-written attribute or a where function of the same semantics', () => {
        const attr = errors(parsed(`${FRAG3}\nattr break(Stmt s) = s\n`));
        expect(attr.map(d => d.code)).toEqual(['exit-name']);
        expect(attr[0].message).toContain("the hand-written attribute 'break' at line");
        const spec = JSON.parse(JSON.stringify(parsed(FRAG3)).replace(/"break"/g, '"domain"')) as OpsemSpec;
        const fn = errors(spec);
        expect(fn.map(d => d.code)).toEqual(['exit-name']);
        expect(fn[0].message).toContain("the function 'domain' of the where at line 6");
    });

    it('exit-name: an exit named as the binder of a fragment that uses it', () => {
        // In a raising fragment the target reads as the binder, so the raises is also unused.
        const raising = errors(parsed(swap3('fragment Break b raises break {\n  b -> break', 'fragment Break break raises break {\n  break -> break')));
        expect(raising.map(d => d.code).sort()).toEqual(['exit-name', 'exit-unused']);
        expect(raising.find(d => d.code === 'exit-name')!.message).toContain("the name of the binder 'break' of the fragment");
        // A catching fragment whose binder is the exit's name.
        const text = FRAG3.replace(/fragment While w \{[\s\S]*?\n\}\n/, m => m.replace(/\bw\b/g, 'continue'));
        const catching = errors(parsed(text));
        expect(catching.map(d => d.code)).toEqual(['exit-name']);
        expect(text.slice(catching[0].span!.start, catching[0].span!.end)).toBe('continue(continue.body) -> continue');
    });
});

describe('opsemDesugar S5: the program check, one error per uncaught instance', () => {
    const UNCAUGHT = file3('uncaught3.tiny');
    const parsedModel = parseText(UNCAUGHT, grammar3);
    const objects = parsedModel.objects;
    const breaks = objects.filter(o => o.cls === 'Break').map(o => o.id);
    const program = objects.find(o => o.cls === 'Program')!;
    // The break in the while is caught; the one in the then and the one in the block of the else are not.
    const loop = objects.find(o => o.cls === 'While')!;
    const caught = loop.slots.body as string;
    const loose = breaks.filter(b => b !== caught);

    it('uncaught3 has three breaks, one inside the loop', () => {
        expect(breaks.length).toBe(3);
        expect(breaks).toContain(caught);
        expect(loose.length).toBe(2);
    });

    it('compile: one exit-uncaught per loose break, on the raising item, and no no-equation for them', () => {
        const c = compileOpsem(FRAG3, mm3, objects);
        expect(c.ok).toBe(false);
        expect(c.program).toBeUndefined();
        const errs = c.diagnostics.filter(d => d.severity === 'error');
        expect(errs.map(d => [d.code, d.object, d.message])).toEqual(loose.map(id => ['exit-uncaught', id, `uncaught 'break' from ${id}: no enclosing fragment catches it`]));
        for (const d of errs) expect(FRAG3.slice(d.span!.start, d.span!.end)).toBe('b -> break');
        expect(c.diagnostics.some(d => d.code === 'no-equation')).toBe(false);
        // The language warnings stay.
        expect(c.diagnostics.filter(d => d.severity === 'warning').map(d => d.code)).toEqual(['exit-escape', 'exit-escape']);
    });

    it('the hand-written core shows what the check replaces: the generic no-equation on the Program', () => {
        const c = compileOpsem(CORE3, mm3, objects);
        expect(c.ok).toBe(false);
        expect(c.diagnostics.map(d => [d.code, d.object])).toEqual(loose.map(() => ['no-equation', program.id]));
    });

    it('an object that carries its line gets it in the message', () => {
        const lineOf = (start: number): number => UNCAUGHT.slice(0, start).split('\n').length;
        const spans = new Map(parsedModel.spans.map(sp => [sp.id, sp.start]));
        const withLines = objects.map(o => ({ ...o, line: lineOf(spans.get(o.id)!) }));
        const c = compileOpsem(FRAG3, mm3, withLines);
        expect(c.diagnostics.filter(d => d.code === 'exit-uncaught').map(d => d.message)).toEqual([
            `uncaught 'break' from ${loose[0]} (line 5 of the model): no enclosing fragment catches it`,
            `uncaught 'break' from ${loose[1]} (line 5 of the model): no enclosing fragment catches it`,
        ]);
    });

    it('the pure check: nothing on loop3, nothing on a text without exits', () => {
        const sugar = desugarOpsem(parsed(FRAG3), mm3);
        expect(opsemUncaughtExits(sugar, mm3, MODELS3['loop3.tiny'])).toEqual({ diagnostics: [], generic: [] });
        expect(opsemUncaughtExits(sugar, mm3, objects).diagnostics.length).toBe(2);
        expect(opsemUncaughtExits(desugarOpsem(parsed(FRAG), mm), mm, MODELS['gcd2.tiny'])).toEqual({ diagnostics: [], generic: [] });
    });
});

// ── P-2026-12-12-1328, slice S6b: the form uses owner equations (report §3.1 case 1) ─

const DIR4 = join(__dirname, 'fixtures', 'tiny4');
const file4 = (name: string): string => readFileSync(join(DIR4, name), 'utf8');

const CORE4 = file4('tiny4.opsem');
const FRAG4 = file4('tiny4.frag.opsem');

const inv4 = inverseEbnf(file4('tiny4.ebnf'));
const mm4 = inv4.metamodel;
const resolved4 = resolveAnnotations(inv4.record, namedIds(mm4), mm4);
const grammar4 = deriveConcreteGrammar(deriveBaseGrammar(mm4), withStyleOptions(styleOf(resolved4.style.base), resolved4), resolved4);

function model4(text: string): readonly TextObject[] {
    const r = parseText(text, grammar4);
    if (r.errors.length) throw new Error(JSON.stringify(r.errors));
    return r.objects;
}

const MODELS4: Record<string, readonly TextObject[]> = {
    'for4.tiny': model4(file4('for4.tiny')),
    'loop3.tiny': model4(file3('loop3.tiny')),
    'gcd2.tiny': model4(file('gcd2.tiny')),
};

describe('opsemDesugar S6b: the gate, Tiny with for in fragments compiles to the OlProgram of tiny4.opsem', () => {
    for (const [name, objects] of Object.entries(MODELS4)) {
        it(`${name}: the two programs are deeply equal`, () => {
            const core = compileOpsem(CORE4, mm4, objects);
            const frag = compileOpsem(FRAG4, mm4, objects);
            expect(core.ok, JSON.stringify(core.diagnostics)).toBe(true);
            expect(frag.ok, JSON.stringify(frag.diagnostics)).toBe(true);
            expect(frag.diagnostics.filter(d => d.code !== 'exit-escape')).toEqual(core.diagnostics);
            expect(comparable3(frag)).toEqual(comparable(core));
            expect([...frag.dyn!]).toEqual([...core.dyn!]);
        });
    }

    it('for4 has what the gate needs to see: two fors, one in a while, a break in the step slot of the second', () => {
        const objects = MODELS4['for4.tiny'];
        const fors = objects.filter(o => o.cls === 'For');
        expect(fors.length).toBe(2);
        const step = objects.find(o => o.id === fors[1].slots.step)!;
        expect(step.cls).toBe('Break');
        expect(objects.find(o => o.cls === 'While')!.slots.body).toBe(fors[1].id);
    });
});

describe('opsemDesugar S6b: the core it writes for For', () => {
    const r = desugarOpsem(parsed(FRAG4), mm4);
    const texts = r.spec.decls.map(declText);

    it('For: its initial, its two rules, one owner equation per wiring and per catch; no arm of final for For', () => {
        expect(r.diagnostics.filter(d => d.severity === 'error')).toEqual([]);
        const start = texts.indexOf('attr initial(For f) = initial(f.init)');
        expect(texts.slice(start)).toEqual([
            'attr initial(For f) = initial(f.init)',
            'rule 9 For f: pc = f & eval(f.cond) -> pc := initial(f.body)',
            'rule 10 For f: pc = f & !eval(f.cond) -> pc := final(f)',
            'attr final(For f . init) = f',
            'attr final(For f . body) = initial(f.step)',
            'attr final(For f . step) = f',
            'attr break(For f . body) = final(f)',
            'attr continue(For f . body) = initial(f.step)',
        ]);
        expect(texts.find(t => t.startsWith('attr final(Stmt s)'))).not.toContain('For f');
        // The exits pass from init and step: For keeps the pass-through arm.
        expect(texts.filter(t => /^attr (break|continue)\(Stmt s\)/.test(t))).toEqual([
            'attr break(Stmt s) = case s.owner of Block k: break(k) ; While w: final(w) ; If i: break(i) ; For f: break(f)',
            'attr continue(Stmt s) = case s.owner of Block k: continue(k) ; While w: w ; If i: continue(i) ; For f: continue(f)',
        ]);
    });

    it('every generated owner equation enters the origin map, under opsemArmKey with its slot', () => {
        const o = r.origin!;
        const item = (x: { span: { start: number; end: number } } | undefined): string => (x ? FRAG4.slice(x.span.start, x.span.end) : '');
        expect(opsemArmKey('final', false, 'For', 'body')).toBe('final For . body');
        expect(item(o.arms.get(opsemArmKey('final', false, 'For', 'init')))).toBe('final(f.init) -> f');
        expect(item(o.arms.get(opsemArmKey('final', false, 'For', 'body')))).toBe('final(f.body) -> f.step');
        expect(item(o.arms.get(opsemArmKey('final', false, 'For', 'step')))).toBe('final(f.step) -> f');
        expect(item(o.arms.get(opsemArmKey('break', false, 'For', 'body')))).toBe('break(f.body)    -> final');
        expect(item(o.arms.get(opsemArmKey('continue', false, 'For', 'body')))).toBe('continue(f.body) -> f.step');
        expect(o.arms.has(opsemArmKey('final', false, 'For'))).toBe(false);
        expect(o.arms.get(opsemArmKey('break', false, 'For'))).toMatchObject({ cls: 'For', item: -1 });
        const owners = r.spec.decls.filter((d): d is Extract<OpsemDecl, { k: 'attr' }> => d.k === 'attr' && d.slot !== undefined);
        expect(owners.length).toBe(5);
        for (const d of owners) expect(o.arms.has(opsemArmKey(d.name, false, d.cls, d.slot)), d.name).toBe(true);
        // Existing keys keep their form.
        expect(opsemArmKey('final', true, 'Block')).toBe('final block Block');
    });
});

describe('opsemDesugar S6b: for4, by the operations of the compiled program', () => {
    const objects = MODELS4['for4.tiny'];
    const c = compileOpsem(FRAG4, mm4, objects);
    const byId = new Map(objects.map(o => [o.id, o]));
    const program = objects.find(o => o.cls === 'Program')!;
    const [outer, inner] = objects.filter(o => o.cls === 'For');
    const loop = objects.find(o => o.cls === 'While')!;
    const body = byId.get(outer.slots.body as string)!;
    const stmts = body.slots.stmts as string[];
    const ofCls = (ids: readonly string[], cls: string) => ids.flatMap(id => [id, ...Object.values(byId.get(id)!.slots).flat()])
        .filter((x): x is string => typeof x === 'string' && byId.get(x)?.cls === cls);
    const target = (op: string): string | undefined => {
        const o = c.program!.classes[0].operations!.find(x => x.name === op);
        expect(o, op).toBeDefined();
        const lit = (o!.body[0] as unknown as { value: { value: string } }).value.value;
        return c.trace!.positions.get(lit) ?? lit;
    };
    const top = program.slots.body as string[];

    it('compiles, and the model has the shape the operations below read', () => {
        expect(c.ok, JSON.stringify(c.diagnostics)).toBe(true);
        expect(top.map(id => byId.get(id)!.cls)).toEqual(['For', 'Assign', 'While', 'Assign']);
        expect(stmts.map(id => byId.get(id)!.cls)).toEqual(['If', 'If', 'Assign']);
    });

    it('the last statement of the body goes to the initial of the step', () => {
        expect(target(`r2_${stmts[2]}`)).toBe(outer.slots.step);
    });

    it('the step goes to the for position, and so does the init', () => {
        expect(target(`r2_${outer.slots.step as string}`)).toBe(outer.id);
        expect(target(`r2_${outer.slots.init as string}`)).toBe(outer.id);
    });

    it('the continue goes to the initial of the step', () => {
        const [cont] = ofCls([stmts[0]], 'Continue');
        expect(target(`r8_${cont}`)).toBe(outer.slots.step);
    });

    it('the break in the body goes to the statement after the loop', () => {
        const [brk] = ofCls([stmts[1]], 'Break');
        expect(target(`r7_${brk}`)).toBe(top[1]);
    });

    it('the break in the step slot of the nested for is not caught by it and leaves the enclosing while', () => {
        expect(loop.slots.body).toBe(inner.id);
        const brk = inner.slots.step as string;
        expect(byId.get(brk)!.cls).toBe('Break');
        expect(target(`r7_${brk}`)).toBe(top[3]);
    });

    it('a for is entered at its init: the start is the init of the first for', () => {
        expect(c.trace!.positions.get((c.program!.objects[0].values!.find(v => v.feature === 'pc')!.expr as { value: string }).value)).toBe(outer.slots.init);
    });
});

describe('opsemDesugar S6b: the cores of tiny2 and tiny3 are those of the trunk', () => {
    /** The printed core of tiny3.frag.opsem, taken on the trunk at 29e0c85bc before this slice. */
    const EXPECTED_CORE3 = [
        'control Stmt',
        'start Program p = initial(p)',
        'state Decl v .[value]',
        'eval BinaryExpr',
        'eval UnaryExpr',
        'eval VarRef',
        'eval IntLit',
        'attr initial(Stmt s) = s',
        'attr initial(block Stmt b1) = case b1.first of Stmt t: initial(t) ; else: final(b1)',
        'attr final(block Stmt b1) = case b1.owner of Block k: final(k) ; Program p: done',
        'attr final(Stmt s) = case s.owner of Block k: (case s.following of Stmt t: initial(t) ; else: final(k.stmts)) ; While w: w ; If i: final(i) ; '
            + 'Program p: case s.following of Stmt t: initial(t) ; else: final(p.body)',
        'attr break(Stmt s) = case s.owner of Block k: break(k) ; While w: final(w) ; If i: break(i)',
        'attr continue(Stmt s) = case s.owner of Block k: continue(k) ; While w: w ; If i: continue(i)',
        'attr initial(Program p) = initial(p.body)',
        'rule 1 Block k: pc = k -> pc := initial(k.stmts)',
        'rule 2 Assign a: pc = a -> pc := final(a), a.target.[value] := eval(a.value)',
        'rule 3 While w: pc = w & eval(w.cond) -> pc := initial(w.body)',
        'rule 4 While w: pc = w & !eval(w.cond) -> pc := final(w)',
        'rule 5 If i: pc = i & eval(i.cond) -> pc := initial(i.then)',
        'rule 6 If i: pc = i & !eval(i.cond) -> pc := initial(i.else)',
        'rule 7 Break b: pc = b -> pc := break(b)',
        'rule 8 Continue c: pc = c -> pc := continue(c)',
    ];

    it('tiny2.frag.opsem and tiny3.frag.opsem: the printed core, and no owner equation', () => {
        const r2 = desugarOpsem(parsed(FRAG), mm);
        const r3 = desugarOpsem(parsed(FRAG3), mm3);
        expect(r2.spec.decls.map(declText)).toEqual(EXPECTED_CORE);
        expect(r3.spec.decls.map(declText)).toEqual(EXPECTED_CORE3);
        for (const r of [r2, r3]) expect(r.spec.decls.some(d => d.k === 'attr' && d.slot !== undefined)).toBe(false);
    });

    it('tiny4.frag.opsem: the printed core of the trunk, taken at 0c666db87 before S6c (P-2026-12-12-1907)', () => {
        // The trunk's core of tiny3 with the arms of For on the exits, then For: its initial, rules, owner equations.
        const rest = [
            'attr initial(For f) = initial(f.init)',
            'rule 9 For f: pc = f & eval(f.cond) -> pc := initial(f.body)',
            'rule 10 For f: pc = f & !eval(f.cond) -> pc := final(f)',
            'attr final(For f . init) = f',
            'attr final(For f . body) = initial(f.step)',
            'attr final(For f . step) = f',
            'attr break(For f . body) = final(f)',
            'attr continue(For f . body) = initial(f.step)',
        ];
        const EXPECTED_CORE4 = [
            ...EXPECTED_CORE3.map(t => (/^attr (break|continue)\(Stmt s\)/.test(t) ? `${t} ; For f: ${t.slice(5, t.indexOf('('))}(f)` : t)),
            ...rest,
        ];
        expect(EXPECTED_CORE4.length).toBe(30);
        expect(desugarOpsem(parsed(FRAG4), mm4).spec.decls.map(declText)).toEqual(EXPECTED_CORE4);
    });
});

describe('opsemDesugar S6b: a list slot beside a single slot wired differently (an inline semantics)', () => {
    // tiny3.ebnf with its statements replaced: Try owns a list and a single slot, Seq two lists. The derived notation
    // closes a Try with a '}' of its own: `try finally S do { S* } }`.
    const EBNF = file3('tiny3.ebnf')
        .replace(/^While .*\n(?:.*\n)*?Continue .*\n/m, [
            // R-TXT-118: the new form, as tiny3.ebnf is written; a text mixing the two forms gets the closest record.
            'Try       ::= "try" "finally" fin=Stmt_ ["do" "{" {stmts+=Stmt_} "}"] ; (* extends Stmt *)',
            'Seq       ::= "seq" "[" {left+=Stmt_} "]" "[" {right+=Stmt_} "]" ; (* extends Stmt *)',
            'Assign    ::= "set" target=REF (* Decl *) ":=" value=Expr_ ; (* extends Stmt *)',
            '',
        ].join('\n'))
        .replace('Stmt_     ::= While | If | Assign | Block | Break | Continue ;', 'Stmt_     ::= Try | Seq | Assign ;');
    const invT = inverseEbnf(EBNF);
    const mmT = invT.metamodel;
    const resT = resolveAnnotations(invT.record, namedIds(mmT), mmT);
    const grammarT = deriveConcreteGrammar(deriveBaseGrammar(mmT), withStyleOptions(styleOf(resT.style.base), resT), resT);
    const modelT = (text: string): readonly TextObject[] => {
        const r = parseText(text, grammarT);
        if (r.errors.length) throw new Error(JSON.stringify(r.errors));
        return r.objects;
    };
    const SEM = [
        'control Stmt',
        'start Program p',
        'state Decl v .[value] : domain(v.type) init v.init.value',
        '  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi',
        'eval BinaryExpr = case op of "+": eval(left) + eval(right) ; "-": eval(left) - eval(right) ; "*": eval(left) * eval(right) ; "<": eval(left) < eval(right) ; "==": eval(left) = eval(right) ; "&&": eval(left) & eval(right) ; "||": eval(left) | eval(right)',
        'eval UnaryExpr  = case op of "!": ! eval(operand) ; "-": - eval(operand)',
        'eval VarRef = var.[value]',
        'eval IntLit = value',
        'fragment Program p {',
        '  initial -> p.body',
        '  final(p.body) -> done',
        '}',
        'fragment Assign a {',
        '  a -> final / a.target.[value] := eval(a.value)',
        '}',
        'fragment Try y {',
        '  y -> y.stmts',
        '  final(y.stmts) -> y.fin',
        '  final(y.fin) -> final',
        '}',
        'fragment Seq q {',
        '  q -> q.left',
        '  final(q.left) -> final',
        '  final(q.right) -> final',
        '}',
        '',
    ].join('\n');

    it('the element equation is an owner equation with the child binder, the block equation keeps its arm', () => {
        const r = desugarOpsem(parsed(SEM), mmT);
        expect(r.diagnostics).toEqual([]);
        const texts = r.spec.decls.map(declText);
        expect(texts.filter(t => t.startsWith('attr final(Try'))).toEqual([
            'attr final(Try y . stmts s) = case s.following of Stmt t: initial(t) ; else: final(y.stmts)',
            'attr final(Try y . fin) = final(y)',
        ]);
        expect(texts.find(t => t.startsWith('attr final(block'))).toBe('attr final(block Stmt b) = case b.owner of Try y: initial(y.fin) ; Seq q: final(q) ; Program p: done');
        expect(texts.find(t => t.startsWith('attr final(Stmt s)'))).not.toContain('Try y');
        expect(r.origin!.arms.get(opsemArmKey('final', true, 'Try'))).toBe(r.origin!.arms.get(opsemArmKey('final', false, 'Try', 'stmts')));
    });

    it('on a model: the elements chain, the last goes to the initial of fin, fin to the final of the try', () => {
        const objects = modelT('program e { var n : 0..3 = 0 try finally set n := 3 do { set n := 1 set n := 2 } } set n := 0 }');
        const c = compileOpsem(SEM, mmT, objects);
        expect(c.ok, JSON.stringify(c.diagnostics)).toBe(true);
        const program = objects.find(o => o.cls === 'Program')!;
        const [tr, after] = program.slots.body as string[];
        const tryObj = objects.find(o => o.id === tr)!;
        const [s1, s2] = tryObj.slots.stmts as string[];
        const fin = tryObj.slots.fin as string;
        const target = (op: string): string => {
            const o = c.program!.classes[0].operations!.find(x => x.name === op)!;
            const lit = (o.body[0] as unknown as { value: { value: string } }).value.value;
            return c.trace!.positions.get(lit) ?? lit;
        };
        // Rules in text order: 1 the step of Assign, 2 of Try, 3 of Seq.
        const assign = (id: string) => `r1_${id}`;
        expect(target(`r2_${tr}`)).toBe(s1);
        expect(target(assign(s1))).toBe(s2);
        expect(target(assign(s2))).toBe(fin);
        expect(target(assign(fin))).toBe(after);
    });

    it('an empty list passes through to where it is wired: the try steps to fin', () => {
        const objects = modelT('program e { var n : 0..3 = 0 try finally set n := 3 do { } } }');
        const c = compileOpsem(SEM, mmT, objects);
        expect(c.ok, JSON.stringify(c.diagnostics)).toBe(true);
        const tryObj = objects.find(o => o.cls === 'Try')!;
        const o = c.program!.classes[0].operations!.find(x => x.name === `r2_${tryObj.id}`)!;
        const lit = (o.body[0] as unknown as { value: { value: string } }).value.value;
        expect(c.trace!.positions.get(lit)).toBe(tryObj.slots.fin);
    });

    it('two list slots of one owner wired differently: fragment-unsupported, naming the reason', () => {
        const text = SEM.replace('  final(q.right) -> final', '  final(q.right) -> q');
        const r = desugarOpsem(parsed(text), mmT);
        expect(r.diagnostics.map(d => d.code)).toEqual(['fragment-unsupported']);
        expect(r.diagnostics[0].message).toBe('Seq wires its list slots q.left and q.right to different places: that needs an owner equation of a block, and a block has none yet');
        expect(text.slice(r.diagnostics[0].span!.start, r.diagnostics[0].span!.end)).toBe('final(q.right) -> q');
    });
});

// ── P-2026-12-12-1907, slice S6c: a hand-written owner of fragment-style children (report §3.1 case 2, §3.2) ─

/** The fragment of `cls` in `text`, from its head to its closing brace at the start of a line. */
const fragmentRe = (cls: string): RegExp => new RegExp(`fragment ${cls} \\w+ \\{\\n[\\s\\S]*?\\n\\}\\n`);
const handWritten = (text: string, cls: string, core: string): string => {
    expect(text).toMatch(fragmentRe(cls));
    return text.replace(fragmentRe(cls), core);
};

const WHILE_RULES = [
    'rule While w: pc = w &  eval(w.cond) -> pc := initial(w.body)',
    'rule While w: pc = w & !eval(w.cond) -> pc := final(w)',
].join('\n');
const WHILE_BY_HAND = `${WHILE_RULES}\nattr final(While w . body) = w\n`;
const BLOCK_CORE = [
    'rule Block k: pc = k -> pc := initial(k.stmts)',
    'attr final(Block k . stmts s) = case s.following of Stmt t: initial(t) ; else: final(k)',
].join('\n');
const BLOCK_PASS = 'attr break(Block k . stmts) = break(k)\nattr continue(Block k . stmts) = continue(k)';

/** Gate 1: tiny2.frag.opsem with While by hand. */
const HAND2 = handWritten(FRAG, 'While', WHILE_BY_HAND);
/** Gate 2: tiny3.frag.opsem with While by hand, its catches as owner equations. */
const HAND3_WHILE = handWritten(FRAG3, 'While', `${WHILE_BY_HAND}attr break(While w . body) = final(w)\nattr continue(While w . body) = w\n`);
/** Gate 3: tiny3.frag.opsem with Block by hand, passing both exits on. */
const HAND3_BLOCK = handWritten(FRAG3, 'Block', `${BLOCK_CORE}\n${BLOCK_PASS}\n`);

describe('opsemDesugar S6c: the gate, a hand-written owner compiles to the OlProgram of the core', () => {
    for (const [name, objects] of Object.entries(MODELS)) {
        it(`tiny2 with While by hand, ${name}: deeply equal to tiny2.opsem`, () => {
            const core = compileOpsem(CORE, mm, objects);
            const hand = compileOpsem(HAND2, mm, objects);
            expect(hand.ok, JSON.stringify(hand.diagnostics)).toBe(true);
            expect(hand.diagnostics).toEqual([]);
            expect(comparable(hand)).toEqual(comparable(core));
            expect([...hand.dyn!]).toEqual([...core.dyn!]);
        });
    }
    for (const [name, text] of [['While', HAND3_WHILE], ['Block', HAND3_BLOCK]] as const) {
        it(`tiny3 with ${name} by hand, loop3.tiny: deeply equal to tiny3.opsem`, () => {
            const objects = MODELS3['loop3.tiny'];
            const core = compileOpsem(CORE3, mm3, objects);
            const hand = compileOpsem(text, mm3, objects);
            expect(hand.ok, JSON.stringify(hand.diagnostics)).toBe(true);
            expect(hand.diagnostics.filter(d => d.code !== 'exit-escape')).toEqual(core.diagnostics);
            expect(comparable3(hand)).toEqual(comparable(core));
            expect([...hand.dyn!]).toEqual([...core.dyn!]);
        });
    }

    it('the hand-written owner gets no generated arm: its owner equations stand beside the generated core', () => {
        const r = desugarOpsem(parsed(HAND3_WHILE), mm3);
        expect(r.diagnostics.filter(d => d.severity === 'error')).toEqual([]);
        const texts = r.spec.decls.map(declText);
        expect(texts.filter(t => /^attr \w+\(While/.test(t))).toEqual([
            'attr final(While w . body) = w',
            'attr break(While w . body) = final(w)',
            'attr continue(While w . body) = w',
        ]);
        for (const name of ['final', 'break', 'continue']) expect(texts.find(t => t.startsWith(`attr ${name}(Stmt s)`))).not.toContain('While w');
        // The language warning: the catch by hand closes the path through While, the frame stays.
        expect(r.diagnostics.map(d => d.message)).toEqual([
            "'break' can escape from Break through Program",
            "'continue' can escape from Continue through Program",
        ]);
    });

    it('a text without fragments may write attr final(D d . f): it parses and compiles, as the same attribute', () => {
        const text = `${CORE}\nattr final(While w . body) = w\n`;
        expect(parseOpsem(text).errors).toEqual([]);
        const c = compileOpsem(text, mm, MODELS['gcd2.tiny']);
        expect(c.ok, JSON.stringify(c.diagnostics)).toBe(true);
        expect(comparable(c)).toEqual(comparable(compileOpsem(CORE, mm, MODELS['gcd2.tiny'])));
    });
});

describe('opsemDesugar S6c: the checks of a hand-written owner', () => {
    const errorsOf = (text: string, m = mm3) => desugarOpsem(parsed(text), m).diagnostics.filter(d => d.severity === 'error');

    it('no implicit pass-through: Block by hand without its pass-through leaves the exits inside it uncaught', () => {
        const text = handWritten(FRAG3, 'Block', `${BLOCK_CORE}\n`);
        expect(errorsOf(text)).toEqual([]);
        const objects = MODELS3['loop3.tiny'];
        const byId = new Map(objects.map(o => [o.id, o]));
        const loop = objects.find(o => o.cls === 'While')!;
        const block = byId.get(loop.slots.body as string)!;
        expect(block.cls).toBe('Block');
        const inside = (cls: string) => (block.slots.stmts as string[]).flatMap(id => Object.values(byId.get(id)!.slots).flat())
            .filter((x): x is string => typeof x === 'string' && byId.get(x)?.cls === cls);
        const [brk] = inside('Break');
        const [cont] = inside('Continue');
        const c = compileOpsem(text, mm3, objects);
        expect(c.ok).toBe(false);
        expect(c.diagnostics.filter(d => d.severity === 'error').map(d => [d.code, d.object, d.message])).toEqual([
            ['exit-uncaught', brk, `uncaught 'break' from ${brk}: no enclosing fragment catches it`],
            ['exit-uncaught', cont, `uncaught 'continue' from ${cont}: no enclosing fragment catches it`],
        ]);
        // The walk on the language names the hand-written owner, beside the frame.
        expect(desugarOpsem(parsed(text), mm3).diagnostics.map(d => [d.code, d.message])).toEqual([
            ['exit-escape', "'break' can escape from Break through Program"],
            ['exit-escape', "'break' can escape from Break through Block"],
            ['exit-escape', "'continue' can escape from Continue through Program"],
            ['exit-escape', "'continue' can escape from Continue through Block"],
        ]);
    });

    it('a pass-through by hand is read as a pass: with it, the walk goes on above the Block', () => {
        expect(desugarOpsem(parsed(HAND3_BLOCK), mm3).diagnostics.map(d => d.message)).toEqual([
            "'break' can escape from Break through Program",
            "'continue' can escape from Continue through Program",
        ]);
    });

    it('the unwired slot: While by hand without attr final(While w . body) is owner-unwired, on its first rule', () => {
        const text = handWritten(FRAG, 'While', `${WHILE_RULES}\n`);
        const ds = errorsOf(text, mm);
        expect(ds.map(d => [d.code, d.message])).toEqual([
            ['owner-unwired', "the slot w.body of While has no wiring: write 'attr final(While w . body) = ...'"],
        ]);
        expect(text.slice(ds[0].span!.start, ds[0].span!.end)).toBe('rule While w: pc = w &  eval(w.cond) -> pc := initial(w.body)');
        expect(ds[0].line).toBe(text.split('\n').findIndex(l => l.startsWith('rule While')) + 1);
    });

    it('the unwired slot of a class with no rule lands on the control declaration; a list slot shows its child binder', () => {
        const text = handWritten(FRAG, 'Block', '');
        const ds = errorsOf(text, mm);
        expect(ds.map(d => [d.code, d.message, d.line, d.col])).toEqual([
            ['owner-unwired', "the slot b.stmts of Block has no wiring: write 'attr final(Block b . stmts s) = ...'", 2, 1],
        ]);
        expect(ds[0].span).toBeUndefined();
    });

    it('one style per class: a fragment of While and a hand-written owner equation of final or of an exit', () => {
        const fin = errorsOf(`${FRAG}\nattr final(While w . body) = w\n`, mm);
        expect(fin.map(d => [d.code, d.message])).toEqual([
            ['fragment-style', 'While has a fragment (line 26) and the hand-written owner equation final(While w . body): a class is written in one style, fragments or rules'],
        ]);
        const brk = errorsOf(`${FRAG3}\nattr break(While w . body) = final(w)\n`);
        expect(brk.map(d => d.code)).toEqual(['fragment-style']);
    });

    it('exit-name still refuses the class equation of a raised exit, not its owner equation', () => {
        expect(errorsOf(`${HAND3_WHILE}\nattr break(Stmt s) = s\n`).map(d => d.code)).toEqual(['exit-name']);
        expect(errorsOf(HAND3_WHILE)).toEqual([]);
    });
});

// ── P-2026-12-16-1112: the fragments of a language created in one step ──────

describe('P-2026-12-16-1112: fragment-no-step (R-OPS-59)', () => {
    const noStep = (text: string, m = mm3) => desugarOpsem(parsed(text), m).diagnostics.filter(d => d.code === 'fragment-no-step');

    it('fires on no .opsem fixture', () => {
        const root = join(__dirname, 'fixtures');
        let seen = 0;
        for (const dir of readdirSync(root)) {
            const names = readdirSync(join(root, dir));
            const texts = names.filter(x => x.endsWith('.opsem'));
            if (texts.length === 0) continue;
            const ebnf = names.find(n => n.endsWith('.ebnf'))!;
            const m = dir === 'tiny2' ? mm : dir === 'tiny3' ? mm3 : inverseEbnf(readFileSync(join(root, dir, ebnf), 'utf8')).metamodel;
            for (const n of texts) {
                const r = lintOpsem(readFileSync(join(root, dir, n), 'utf8'), m);
                expect(r.diagnostics.filter(d => d.code === 'fragment-no-step'), `${dir}/${n}`).toEqual([]);
                seen++;
            }
        }
        expect(seen).toBe(8);
    }, 120_000);

    it('an empty Assign: an error on the head of its fragment that says what to write', () => {
        const empty = FRAG3.replace(/fragment Assign a \{\n[^}]*\}/, 'fragment Assign a {\n}');
        expect(noStep(empty).map(d => [d.severity, d.message])).toEqual([['error', "the position a of Assign has no step out of it: write 'a -> final' or a test"]]);
        const assign = parsed(empty).decls.find((d): d is Extract<OpsemDecl, { k: 'fragment' }> => d.k === 'fragment' && d.cls === 'Assign')!;
        expect(noStep(empty)[0].span).toEqual(assign.head);
    });

    it('a position whose initial skips it needs no step; one entered again through an arc to its binder does; a frame never', () => {
        const block = (body: string) => FRAG3.replace(/fragment Block k \{\n[^}]*\}/, `fragment Block k {\n${body}\n}`);
        expect(noStep(block('  initial -> k.stmts\n  final(k.stmts) -> final'))).toEqual([]);
        expect(noStep(block('  initial -> k.stmts\n  final(k.stmts) -> k')).map(d => d.message)).toEqual([expect.stringContaining('the position k of Block has no step')]);
        expect(noStep(FRAG3.replace(/fragment Program p \{[^\n]*\n[^}]*\}/, 'fragment Program p {\n}'))).toEqual([]);
    });
});

describe('P-2026-12-16-1318: fragment-no-initial, the frame a short start starts in has an initial arc', () => {
    const noInitial = (text: string, m = mm3) => desugarOpsem(parsed(text), m).diagnostics.filter(d => d.code === 'fragment-no-initial');
    const emptyProgram = FRAG3.replace(/fragment Program p \{[^\n]*\n[^}]*\}/, 'fragment Program p {\n  final(p.body) -> done\n}');

    it('fires on no .opsem fixture', () => {
        const root = join(__dirname, 'fixtures');
        let seen = 0;
        for (const dir of readdirSync(root)) {
            const names = readdirSync(join(root, dir));
            const texts = names.filter(x => x.endsWith('.opsem'));
            if (texts.length === 0) continue;
            const ebnf = names.find(n => n.endsWith('.ebnf'))!;
            const m = dir === 'tiny2' ? mm : dir === 'tiny3' ? mm3 : inverseEbnf(readFileSync(join(root, dir, ebnf), 'utf8')).metamodel;
            for (const n of texts) {
                const r = lintOpsem(readFileSync(join(root, dir, n), 'utf8'), m);
                expect(r.diagnostics.filter(d => d.code === 'fragment-no-initial'), `${dir}/${n}`).toEqual([]);
                seen++;
            }
        }
        expect(seen).toBe(8);
    }, 120_000);

    it('a short start on a frame with no initial: an error on its head, with the line to write', () => {
        expect(noInitial(emptyProgram).map(d => [d.severity, d.message, d.todo]))
            .toEqual([['error', "the frame p of Program has no initial arc: write 'initial -> ...'", 'initial -> ...']]);
        const program = parsed(emptyProgram).decls.find((d): d is Extract<OpsemDecl, { k: 'fragment' }> => d.k === 'fragment' && d.cls === 'Program')!;
        expect(noInitial(emptyProgram)[0].span).toEqual(program.head);
    });

    it('none with no start, with a long start, or on a frame the run does not start in', () => {
        expect(noInitial(emptyProgram.replace('start Program p\n', ''))).toEqual([]);
        expect(noInitial(emptyProgram.replace('start Program p\n', 'start Program p = entry(p.body)\n'))).toEqual([]);
        expect(noInitial(emptyProgram.replace('start Program p\n', 'start Block b\n'))).toEqual([]);
    });

    it('the other findings of a card under construction carry their line too', () => {
        const empty = FRAG3.replace(/fragment While w \{\n[\s\S]*?\n\}/, 'fragment While w {\n}');
        const ds = desugarOpsem(parsed(empty), mm3).diagnostics.filter(d => d.code === 'fragment-no-step' || d.code === 'fragment-unwired');
        expect(ds.map(d => d.todo)).toEqual(['final(w.body) -> ...', 'w -> ...']);
    });
});

describe('P-2026-12-16-1112: acceptance 3, the created fragments of tiny3 completed with the card operations', () => {
    const applied = (text: string, step: OpsemPatchStep): string => {
        const r = step(text, parsed(text));
        if (!r.ok) throw new Error(r.reason);
        const a = opsemPatchApply(text, r.replacements);
        if (!a.ok) throw new Error(a.reason);
        return a.text;
    };

    it('compiles to the program of tiny3.frag.opsem with its fragments in metamodel order', () => {
        const { frames, positions } = opsemFragClasses(mm3, 'Stmt');
        const order = [...frames, ...positions];
        expect(order).toEqual(['Program', 'While', 'If', 'Assign', 'Block', 'Break', 'Continue']);
        let text = applied('', (t, s) => opsemPatchCreateFragments(t, s, {
            control: 'Stmt', start: { cls: 'Program', binder: 'p' }, fragments: order.map(cls => ({ cls, binder: opsemPatchFragmentBinder(cls) })),
        }));
        const steps: OpsemPatchStep[] = [
            (t, s) => opsemPatchAddInitial(t, s, 'Program', 'p.body'),
            (t, s) => opsemPatchAddWiring(t, s, 'Program', 'p.body', 'done'),
            (t, s) => opsemPatchAddStep(t, s, 'Break', 'final'),
            (t, s) => opsemPatchRaise(t, s, { fragment: 'Break', item: 0 }, 'break'),
            (t, s) => opsemPatchAddStep(t, s, 'Continue', 'final'),
            (t, s) => opsemPatchRaise(t, s, { fragment: 'Continue', item: 0 }, 'continue'),
            (t, s) => opsemPatchAddStep(t, s, 'While', 'w.body'),
            (t, s) => opsemPatchToTest(t, s, { fragment: 'While', item: 0 }, 'eval(w.cond)', 'w.body', 'final'),
            (t, s) => opsemPatchAddWiring(t, s, 'While', 'w.body', 'w'),
            (t, s) => opsemPatchAddCatch(t, s, 'While', 'break', 'w.body', 'final'),
            (t, s) => opsemPatchAddCatch(t, s, 'While', 'continue', 'w.body', 'w'),
            (t, s) => opsemPatchAddStep(t, s, 'If', 'i.then'),
            (t, s) => opsemPatchToTest(t, s, { fragment: 'If', item: 0 }, 'eval(i.cond)', 'i.then', 'i.else'),
            (t, s) => opsemPatchAddWiring(t, s, 'If', 'i.then', 'final'),
            (t, s) => opsemPatchAddWiring(t, s, 'If', 'i.else', 'final'),
            (t, s) => opsemPatchAddStep(t, s, 'Assign', 'final'),
            (t, s) => opsemPatchSetEffects(t, s, { fragment: 'Assign', item: 0 }, 'a.target.[value] := eval(a.value)'),
            (t, s) => opsemPatchAddStep(t, s, 'Block', 'b.stmts'),
            (t, s) => opsemPatchAddWiring(t, s, 'Block', 'b.stmts', 'final'),
        ];
        for (const step of steps) text = applied(text, step);
        // The state and eval declarations, written as text after the start.
        const decls = FRAG3.slice(FRAG3.indexOf('state Decl'), FRAG3.indexOf('fragment Program'));
        text = text.replace('start Program p\n', `start Program p\n\n${decls}`);
        const blocks = new Map([...FRAG3.matchAll(/^fragment (\w+)[^\n]*\n[\s\S]*?^\}[^\n]*\n?/gm)].map(m => [m[1], m[0]]));
        expect([...blocks.keys()].sort()).toEqual([...order].sort());
        const reordered = FRAG3.slice(0, FRAG3.indexOf('fragment Program')) + order.map(c => blocks.get(c)).join('\n');
        for (const [name, objects] of Object.entries(MODELS3)) {
            const made = compileOpsem(text, mm3, objects);
            const fixture = compileOpsem(reordered, mm3, objects);
            expect(made.ok, `${name}: ${JSON.stringify(made.diagnostics)}`).toBe(true);
            expect(fixture.ok, name).toBe(true);
            expect(comparable(made, false), name).toEqual(comparable(fixture, false));
        }
    });
});

// ── P-2026-12-16-1457: a call to `final` before any slot is wired ──

describe('P-2026-12-16-1457: `final` pending while its slots are unwired', () => {
    const DIR3 = join(__dirname, 'fixtures', 'tiny3');
    const mm3 = inverseEbnf(readFileSync(join(DIR3, 'tiny3.ebnf'), 'utf8')).metamodel;
    const codes = (text: string, m = mm3) => lintOpsem(text, m).diagnostics.map(d => d.code);
    const ONE = 'control Stmt\nstart Program p\n\nfragment Program p {\n}\n\nfragment Assign a {\n  a -> final\n}\n';

    it('with a slot unwired: final is pending, no unknown-name, the unwired slot is said', () => {
        const sugar = desugarOpsem(parsed(ONE), mm3);
        expect(sugar.pending).toEqual(['final']);
        expect(codes(ONE)).not.toContain('unknown-name');
        expect(codes(ONE)).toContain('fragment-unwired');
        expect(codes(ONE)).toContain('owner-unwired');
    });

    it('the gap is never silent: pending only beside a fragment-unwired or owner-unwired; a metamodel with no slot keeps unknown-name', () => {
        const flat = inverseEbnf('Program   ::= "program" name=NAME ;\nSkip      ::= "skip" ; (* extends Stmt *)\n').metamodel;
        const text = 'control Stmt\nstart Skip s\n\nfragment Skip s {\n  s -> final\n}\n';
        const sugar = desugarOpsem(parsed(text), flat);
        expect(sugar.diagnostics.map(d => d.code).filter(c => c === 'fragment-unwired' || c === 'owner-unwired')).toEqual([]);
        expect(sugar.pending).toBeUndefined();
        expect(codes(text, flat)).toContain('unknown-name');
    });

    it('a semantics written wholly in rules keeps unknown-name on a call to an undeclared final', () => {
        const text = 'control Stmt\nstart Program p = p.body\nrule Assign a: pc = a -> pc := final(a)\n';
        expect(desugarOpsem(parsed(text), mm3).pending).toBeUndefined();
        expect(codes(text)).toContain('unknown-name');
    });

    it('acceptance 3: no fixture has a pending name, so its check runs as before', () => {
        for (const d of ['tiny', 'tiny2', 'tiny3', 'tiny4']) {
            const dir = join(__dirname, 'fixtures', d);
            const files = readdirSync(dir);
            const m = inverseEbnf(readFileSync(join(dir, files.find(f => f.endsWith('.ebnf'))!), 'utf8')).metamodel;
            for (const o of files.filter(f => f.endsWith('.opsem'))) {
                expect(desugarOpsem(parsed(readFileSync(join(dir, o), 'utf8')), m).pending, o).toBeUndefined();
            }
        }
    }, 120_000);
});
