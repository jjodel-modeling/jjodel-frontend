/**
 * The parser of the operational semantics rules (memo §4): located errors with recovery, precedence, `case`, effects,
 * and Tiny's text read in full.
 */

import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseOpsem } from '../opsemParse';
import type { OpsemDecl, OpsemExpr, OpsemFragEffect, OpsemFragItem, OpsemFragSource, OpsemFragTarget, OpsemSpan } from '../opsemTypes';
import { tinyFile } from './tinyFixture';

/** The expression as a compact string, for precedence and associativity. */
function show(e: OpsemExpr): string {
    switch (e.k) {
        case 'int': case 'bool': return String(e.value);
        case 'done': case 'pc': case 'self': return e.k;
        case 'name': return e.name;
        case 'feature': return `${show(e.target)}.${e.name}`;
        case 'state': return `${show(e.target)}.[${e.name}]`;
        case 'call': return `${e.name}(${show(e.arg)})`;
        case 'unary': return `(${e.op}${show(e.arg)})`;
        case 'binary': return `(${show(e.left)} ${e.op} ${show(e.right)})`;
        case 'case': return `case ${show(e.subject)} of ${e.arms.map(a => `${a.cls}${a.binder ? ` ${a.binder}` : ''}: ${show(a.body)}`).join('; ')}${e.otherwise ? `; else: ${show(e.otherwise)}` : ''}`;
    }
}

const attrBody = (src: string): string => {
    const r = parseOpsem(`attr f(C x) = ${src}`);
    expect(r.errors).toEqual([]);
    return show((r.spec.decls[0] as Extract<OpsemDecl, { k: 'attr' }>).body);
};

describe('opsemParse', () => {
    it("reads Tiny's semantics in full: 2 + 1 + 3 + 11 + 6 declarations, rules numbered in text order", () => {
        const r = parseOpsem(tinyFile('tiny.opsem'));
        expect(r.errors).toEqual([]);
        const kinds = r.spec.decls.map(d => d.k);
        expect(kinds.filter(k => k === 'attr')).toHaveLength(3);
        expect(kinds.filter(k => k === 'eval')).toHaveLength(11);
        expect(r.spec.decls.filter((d): d is Extract<OpsemDecl, { k: 'rule' }> => d.k === 'rule').map(d => [d.index, d.cls])).toEqual([
            [1, 'Assign'], [2, 'While'], [3, 'While'], [4, 'If'], [5, 'If'], [6, 'Skip'],
        ]);
        const state = r.spec.decls.find((d): d is Extract<OpsemDecl, { k: 'state' }> => d.k === 'state')!;
        expect([state.cls, state.binder, state.name, state.domain.k, state.where.map(w => `${w.name}(${w.cls}${w.binder ? ` ${w.binder}` : ''})`)]).toEqual(
            ['Var', 'v', 'value', 'call', ['domain(BoolType)', 'domain(RangeType r)']],
        );
        expect(show(state.init!)).toBe('v.type.init');
    });

    it('precedence: * over + over comparison over & over |, ?? lowest and right-associative', () => {
        expect(attrBody('a + b * c')).toBe('(a + (b * c))');
        expect(attrBody('a - b - c')).toBe('((a - b) - c)');
        expect(attrBody('a < b & c = d | e')).toBe('(((a < b) & (c = d)) | e)');
        expect(attrBody('!a & -b < c')).toBe('((!a) & ((-b) < c))');
        expect(attrBody('a ?? b ?? c | d')).toBe('(a ?? (b ?? (c | d)))');
        expect(attrBody('x.f.[v].g')).toBe('x.f.[v].g');
        expect(attrBody('(a + b) * c')).toBe('((a + b) * c)');
    });

    it('a comparison does not chain', () => {
        const r = parseOpsem('attr f(C x) = a < b < c');
        expect(r.errors.map(e => [e.code, e.line, e.col])).toEqual([['syntax', 1, 21]]);
    });

    it('case: arms with and without binder, else, and the arm list ends at the first token that is not ;', () => {
        const r = parseOpsem('attr f(C x) = case x.owner of P: done ; W w: w ; else: x\nattr g(block C b) = b.first');
        expect(r.errors).toEqual([]);
        expect(show((r.spec.decls[0] as Extract<OpsemDecl, { k: 'attr' }>).body)).toBe('case x.owner of P: done; W w: w; else: x');
        expect(r.spec.decls[1]).toMatchObject({ k: 'attr', name: 'g', block: true, cls: 'C', binder: 'b' });
    });

    it('eval with and without binder, eval( as a call inside an expression, keywords as members (s.block)', () => {
        const r = parseOpsem('eval Add = eval(left) + eval(right) eval Neg n = - eval(n.operand) attr h(S s) = s.block');
        expect(r.errors).toEqual([]);
        expect(r.spec.decls.map(d => d.k)).toEqual(['eval', 'eval', 'attr']);
        expect(r.spec.decls[1]).toMatchObject({ k: 'eval', cls: 'Neg', binder: 'n' });
        expect(show((r.spec.decls[2] as Extract<OpsemDecl, { k: 'attr' }>).body)).toBe('s.block');
    });

    it('effects: pc := and x.[v] :=, in parallel', () => {
        const r = parseOpsem('rule A a: pc = a -> pc := next(a), a.target.[value] := eval(a.value), x.[w] := 1');
        expect(r.errors).toEqual([]);
        const rule = r.spec.decls[0] as Extract<OpsemDecl, { k: 'rule' }>;
        expect(rule.effects.map(f => (f.k === 'pc' ? `pc := ${show(f.value)}` : `${show(f.target)}.[${f.name}] := ${show(f.value)}`))).toEqual([
            'pc := next(a)', 'a.target.[value] := eval(a.value)', 'x.[w] := 1',
        ]);
    });

    it('an effect that is no assignment of pc or of a state variable is a located error', () => {
        const r = parseOpsem('rule A a: pc = a -> a.f := 1');
        expect(r.errors.map(e => [e.code, e.line, e.col])).toEqual([['syntax', 1, 25]]);
    });

    it('errors are located, and the parser resumes at the next declaration', () => {
        const r = parseOpsem('control Stmt\nrule A a: pc = a pc := done\nattr f(C x) = ?\nstart P p = entry(p.body)');
        expect(r.errors.map(e => [e.line, e.col, e.message])).toEqual([
            [2, 18, "expected '->', found 'pc'"],
            [3, 15, "unexpected character '?'"],
            [4, 1, "expected an expression, found 'start'"],
        ]);
        expect(r.spec.decls.map(d => d.k)).toEqual(['control', 'start']);
    });

    it('a text that is no declaration, and the end of the text, are reported', () => {
        expect(parseOpsem('foo').errors.map(e => [e.line, e.col])).toEqual([[1, 1]]);
        expect(parseOpsem('attr f(C x) =').errors.map(e => e.message)).toEqual(['expected an expression, found the end of the text']);
    });

    it('comments run from -- to the end of the line', () => {
        const r = parseOpsem('-- a comment\ncontrol Stmt -- another\n');
        expect(r.errors).toEqual([]);
        expect(r.spec.decls).toMatchObject([{ k: 'control', cls: 'Stmt', at: { line: 2, col: 1 } }]);
    });

    it('domains: bool, a range, a domain function; anything else is an error', () => {
        const r = parseOpsem('state V v .[x] : 0 .. 3 init 1\nstate V w .[y] : bool\nstate V u .[z] : d(u) where d(T) = bool ; d(R r) = r.lo .. r.hi');
        expect(r.errors).toEqual([]);
        expect(r.spec.decls.map(d => (d.k === 'state' ? d.domain.k : ''))).toEqual(['range', 'bool', 'call']);
        expect(parseOpsem('state V v .[x] : 3').errors.map(e => e.message)).toEqual(["expected 'bool', a range 'lo .. hi' or a domain function, found the end of the text"]);
    });

    it('owner equations (P-2026-12-12-1305): C x . feature, with and without a child binder, a keyword as the feature', () => {
        const r = parseOpsem('attr last(For f . step) = f\nattr next(Block k . stmts s) = s.following ?? next(k)\nattr next(If i . else) = next(i)\nattr g(C x) = x');
        expect(r.errors).toEqual([]);
        const attrs = r.spec.decls as readonly Extract<OpsemDecl, { k: 'attr' }>[];
        expect(attrs.map(d => [d.name, d.block, d.cls, d.binder, d.slot, d.child, show(d.body)])).toEqual([
            ['last', false, 'For', 'f', 'step', undefined, 'f'],
            ['next', false, 'Block', 'k', 'stmts', 's', '(s.following ?? next(k))'],
            ['next', false, 'If', 'i', 'else', undefined, 'next(i)'],
            ['g', false, 'C', 'x', undefined, undefined, 'x'],
        ]);
        // A class equation carries neither field, so it is the same object as before the owner form.
        expect('slot' in attrs[3] || 'child' in attrs[3]).toBe(false);
        expect(attrs[0].at).toMatchObject({ line: 1, col: 1 });
    });

    it('owner equations: block with a slot, a missing feature, a second word after the child are located errors', () => {
        expect(parseOpsem('attr f(block C x . g) = 1').errors.map(e => [e.line, e.col, e.message])).toEqual([
            [1, 18, "an owner equation takes no 'block': write attr f(C x . feature [child])"],
        ]);
        expect(parseOpsem('attr f(C x . ) = 1').errors.map(e => [e.col, e.message])).toEqual([[14, "expected a feature name, found ')'"]]);
        expect(parseOpsem('attr f(C x . g c d) = 1').errors.map(e => [e.col, e.message])).toEqual([[18, "expected ')', found 'd'"]]);
        expect(parseOpsem('attr f(C x . g done) = 1').errors.map(e => [e.col, e.message])).toEqual([[16, "expected a child binder or ')', found 'done'"]]);
    });
});

type FragmentDecl = Extract<OpsemDecl, { k: 'fragment' }>;

const showSource = (x: OpsemFragSource): string => {
    switch (x.k) {
        case 'initial': return 'initial';
        case 'binder': return x.name;
        case 'final': return `final(${x.slot.binder}.${x.slot.feature})`;
        case 'exit': return `${x.name}(${x.slot.binder}.${x.slot.feature})`;
    }
};
/** A named exit target prints as `^E`, so that it cannot be mistaken for the binder. */
const showTarget = (x: OpsemFragTarget): string => {
    switch (x.k) {
        case 'binder': return x.name;
        case 'slot': return `${x.slot.binder}.${x.slot.feature}`;
        case 'final': case 'done': return x.k;
        case 'exit': return `^${x.name}`;
        case 'expr': return `{${show(x.expr)}}`;
    }
};
const showEffects = (fs: readonly OpsemFragEffect[]): string => (fs.length === 0 ? '' : ` / ${fs.map(f => `${show(f.target)}.[${f.name}] := ${show(f.value)}`).join(', ')}`);
const showItem = (it: OpsemFragItem): string => (it.k === 'arc'
    ? `${showSource(it.source)} -> ${showTarget(it.target)}${it.guard ? ` [${show(it.guard)}]` : ''}${showEffects(it.effects)}`
    : `${showSource(it.source)} -> test ${show(it.test)} { true -> ${showTarget(it.branches.true.target)}${showEffects(it.branches.true.effects)} ; false -> ${showTarget(it.branches.false.target)}${showEffects(it.branches.false.effects)} }`);

const fragments = (decls: readonly OpsemDecl[]): FragmentDecl[] => decls.filter((d): d is FragmentDecl => d.k === 'fragment');
const cut = (text: string, s: OpsemSpan | undefined): string => (s ? text.slice(s.start, s.end) : '<no span>');
const sha = (text: string): string => createHash('sha256').update(JSON.stringify(parseOpsem(text))).digest('hex');

/** Report discovery_2026-12-12_jjsem_fragment_form.md §2.3, verbatim. */
const TINY_FRAGMENTS = `-- Tiny form 2 in fragments (P-2026-12-12-0036, proposal). Same metamodel: tiny2.ebnf.
control Stmt
start Program p

state Decl v .[value] : domain(v.type) init v.init.value
  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi

eval BinaryExpr = case op of "+": eval(left) + eval(right) ; "-": eval(left) - eval(right) ; "*": eval(left) * eval(right) ; "<": eval(left) < eval(right) ; "==": eval(left) = eval(right) ; "&&": eval(left) & eval(right) ; "||": eval(left) | eval(right)
eval UnaryExpr  = case op of "!": ! eval(operand) ; "-": - eval(operand)
eval VarRef = var.[value]               eval IntLit = value

fragment Program p {          -- a frame: Program is no position (R-OPS-22)
  initial -> p.body
  final(p.body) -> done
}

fragment Block k {
  k -> k.stmts
  final(k.stmts) -> final
}

fragment Assign a {
  a -> final / a.target.[value] := eval(a.value)
}

fragment While w {
  w -> test eval(w.cond) {
    true  -> w.body
    false -> final
  }
  final(w.body) -> w
}

fragment If i {
  i -> test eval(i.cond) {
    true  -> i.then
    false -> i.else
  }
  final(i.then) -> final
  final(i.else) -> final
}
`;

const TINY2 = readFileSync(join(__dirname, 'fixtures', 'tiny2', 'tiny2.opsem'), 'utf8');
const ENTRY_NEXT_EXIT = 'attr entry(block Stmt b) = b.first ?? next(b)\nattr next(Stmt s) = s.following ?? exit(s)\nattr exit(Stmt s) = done\nrule A a: pc = a -> pc := next(a), a.[entry] := 1';

describe('opsemParse, the fragment form (P-2026-12-12-0125)', () => {
    it('reads Tiny in fragments (report §2.3) with no issue: five fragments, state and eval as in tiny2.opsem', () => {
        const r = parseOpsem(TINY_FRAGMENTS);
        expect(r.errors).toEqual([]);
        expect(r.spec.decls.map(d => d.k)).toEqual(['control', 'start', 'state', 'eval', 'eval', 'eval', 'eval', 'fragment', 'fragment', 'fragment', 'fragment', 'fragment']);
        const start = r.spec.decls[1];
        expect(start).toMatchObject({ k: 'start', cls: 'Program', binder: 'p', short: true });
        expect(show((start as Extract<OpsemDecl, { k: 'start' }>).value)).toBe('initial(p)');
        expect(fragments(r.spec.decls).map(f => [f.cls, f.binder, f.raises, f.items.map(showItem)])).toEqual([
            ['Program', 'p', [], ['initial -> p.body', 'final(p.body) -> done']],
            ['Block', 'k', [], ['k -> k.stmts', 'final(k.stmts) -> final']],
            ['Assign', 'a', [], ['a -> final / a.target.[value] := eval(a.value)']],
            ['While', 'w', [], ['w -> test eval(w.cond) { true -> w.body ; false -> final }', 'final(w.body) -> w']],
            ['If', 'i', [], ['i -> test eval(i.cond) { true -> i.then ; false -> i.else }', 'final(i.then) -> final', 'final(i.else) -> final']],
        ]);
        // The kinds behind the strings: a binder target is not a named exit, a slot is not a binder.
        const w = fragments(r.spec.decls)[3];
        expect(w.items.map(i => [i.source.k, i.k === 'arc' ? i.target.k : `${i.branches.true.target.k}/${i.branches.false.target.k}`])).toEqual([['binder', 'slot/final'], ['final', 'binder']]);
        // state and eval are those of tiny2.opsem, declaration for declaration.
        const core = (decls: readonly OpsemDecl[]): string[] => decls.flatMap(d => (d.k === 'eval' ? [`eval ${d.cls}: ${show(d.body)}`]
            : d.k === 'state' ? [`state ${d.cls} ${d.binder}.[${d.name}] ${d.domain.k} init ${show(d.init!)} where ${d.where.map(x => `${x.name}(${x.cls}${x.binder ? ` ${x.binder}` : ''}) ${x.domain.k}`).join('; ')}`] : []));
        const tiny2 = parseOpsem(TINY2);
        expect(core(r.spec.decls)).toEqual(core(tiny2.spec.decls));
        expect(core(r.spec.decls)).toHaveLength(5);
    });

    it('spans of the While fragment slice back to the written text', () => {
        const r = parseOpsem(TINY_FRAGMENTS);
        const w = fragments(r.spec.decls).find(f => f.cls === 'While')!;
        const from = TINY_FRAGMENTS.indexOf('fragment While w');
        expect(cut(TINY_FRAGMENTS, w.span)).toBe(TINY_FRAGMENTS.slice(from, TINY_FRAGMENTS.indexOf('\n}', from) + 2));
        expect(cut(TINY_FRAGMENTS, w.head)).toBe('fragment While w');
        expect(cut(TINY_FRAGMENTS, w.close)).toBe('}');
        const [test, wiring] = w.items;
        if (test.k !== 'test' || wiring.k !== 'arc') throw new Error('While: a test, then an arc');
        expect(cut(TINY_FRAGMENTS, test.span)).toBe('w -> test eval(w.cond) {\n    true  -> w.body\n    false -> final\n  }');
        expect(cut(TINY_FRAGMENTS, test.source.span)).toBe('w');
        expect(cut(TINY_FRAGMENTS, test.testSpan)).toBe('eval(w.cond)');
        expect(cut(TINY_FRAGMENTS, test.branches.true.span)).toBe('true  -> w.body');
        expect(cut(TINY_FRAGMENTS, test.branches.false.span)).toBe('false -> final');
        expect(cut(TINY_FRAGMENTS, test.branches.true.target.span)).toBe('w.body');
        expect(cut(TINY_FRAGMENTS, test.branches.false.target.span)).toBe('final');
        expect(cut(TINY_FRAGMENTS, wiring.span)).toBe('final(w.body) -> w');
        expect(cut(TINY_FRAGMENTS, wiring.source.span)).toBe('final(w.body)');
        expect(cut(TINY_FRAGMENTS, wiring.target.span)).toBe('w');
        const assign = fragments(r.spec.decls).find(f => f.cls === 'Assign')!.items[0];
        if (assign.k !== 'arc') throw new Error('Assign: an arc');
        expect(cut(TINY_FRAGMENTS, assign.effectsSpan)).toBe('/ a.target.[value] := eval(a.value)');
        expect(cut(TINY_FRAGMENTS, assign.effects[0].span)).toBe('a.target.[value] := eval(a.value)');
    });

    it('raises, a catch, a guard, effects, a computed target, a raise, and ; between items', () => {
        const text = 'fragment Loop w raises break, continue {\n'
            + '  w -> w.body [x.[n] < 3] / x.[n] := x.[n] + 1, w.[k] := 0\n'
            + '  w -> { initial(g.target) } ; final(w.body) -> w\n'
            + '  break(w.body) -> final\n'
            + '  continue(w.body) -> w;\n'
            + '  w -> break\n'
            + '}\ncontrol Stmt';
        const r = parseOpsem(text);
        expect(r.errors).toEqual([]);
        expect(r.spec.decls.map(d => d.k)).toEqual(['fragment', 'control']);
        const f = r.spec.decls[0] as FragmentDecl;
        expect(f.raises).toEqual(['break', 'continue']);
        expect(cut(text, f.head)).toBe('fragment Loop w raises break, continue');
        expect(f.items.map(showItem)).toEqual([
            'w -> w.body [(x.[n] < 3)] / x.[n] := (x.[n] + 1), w.[k] := 0',
            'w -> {initial(g.target)}',
            'final(w.body) -> w',
            'break(w.body) -> final',
            'continue(w.body) -> w',
            'w -> ^break',
        ]);
        expect(f.items.map(i => `${i.source.k}>${i.k === 'arc' ? i.target.k : 'test'}`)).toEqual([
            'binder>slot', 'binder>expr', 'final>binder', 'exit>final', 'exit>binder', 'binder>exit',
        ]);
        const [guarded, computed] = f.items;
        if (guarded.k !== 'arc' || computed.k !== 'arc') throw new Error('arcs');
        expect(cut(text, guarded.guardSpan)).toBe('[x.[n] < 3]');
        expect(cut(text, guarded.effectsSpan)).toBe('/ x.[n] := x.[n] + 1, w.[k] := 0');
        expect(guarded.effects.map(e => cut(text, e.span))).toEqual(['x.[n] := x.[n] + 1', 'w.[k] := 0']);
        expect(cut(text, guarded.span)).toBe('w -> w.body [x.[n] < 3] / x.[n] := x.[n] + 1, w.[k] := 0');
        expect(cut(text, computed.target.span)).toBe('{ initial(g.target) }');
        expect(cut(text, computed.span)).toBe('w -> { initial(g.target) }');
    });

    describe('errors carry a span, and the declarations after them are read', () => {
        const one = (text: string): { message: string; span: string; decls: string[] } => {
            const r = parseOpsem(text);
            expect(r.errors).toHaveLength(1);
            return { message: r.errors[0].message, span: cut(text, r.errors[0].span), decls: r.spec.decls.map(d => d.k) };
        };

        it('a guard on an arc from initial', () => {
            expect(one('fragment A a {\n  initial -> a.body [a.[n] < 3]\n}\ncontrol Stmt')).toEqual({
                message: "a guard on a structural arc: an arc from 'initial' carries no guard and no effect", span: '[a.[n] < 3]', decls: ['control'],
            });
        });

        // P-2026-12-18-0816 (R-OPS-75): an arc from final(slot) leaves a part, and may carry a guard, `[else]` and effects;
        // until then it was a structural arc, and an effect on it the error "an effect on a structural arc".
        it('a guard, [else] and an effect on arcs from final(slot) are read', () => {
            const text = 'fragment A a {\n  final(a.body) -> final [a.[n] < 3] / a.[n] := 1\n  final(a.body) -> a.body [else]\n}\ncontrol Stmt';
            const r = parseOpsem(text);
            expect(r.errors).toEqual([]);
            const f = r.spec.decls[0];
            if (f.k !== 'fragment') throw new Error('fragment');
            const [g, e] = f.items;
            if (g.k !== 'arc' || e.k !== 'arc') throw new Error('arcs');
            expect([cut(text, g.guardSpan), cut(text, g.effectsSpan), cut(text, e.guardSpan)]).toEqual(['[a.[n] < 3]', '/ a.[n] := 1', '[else]']);
            expect(e.guard).toMatchObject({ k: 'name', name: 'else' });
        });

        it('[else] on a catch E(slot)', () => {
            expect(one('fragment A a raises e {\n  e(a.body) -> final [else]\n}\ncontrol Stmt')).toEqual({
                message: "'[else]' on a structural arc: an arc from a named exit carries no guard and no effect", span: '[else]', decls: ['control'],
            });
        });

        it('a guard on a catch E(slot)', () => {
            expect(one('fragment A a raises e {\n  e(a.body) -> final [true] / a.[n] := 1\n}\ncontrol Stmt')).toEqual({
                message: 'a guard on a structural arc: an arc from a named exit carries no guard and no effect', span: '[true]', decls: ['control'],
            });
        });

        it('a test with a missing branch', () => {
            expect(one('fragment A a {\n  a -> test eval(a.c) { true -> final }\n}\ncontrol Stmt')).toEqual({
                message: "the test has no 'false' branch", span: 'test eval(a.c) { true -> final }', decls: ['control'],
            });
        });

        it('a test with a repeated branch', () => {
            expect(one('fragment A a {\n  a -> test eval(a.c) { true -> final ; true -> a.body ; false -> final }\n}\ncontrol Stmt')).toEqual({
                message: "the test has a second 'true' branch", span: 'true -> a.body', decls: ['control'],
            });
        });

        it('an unclosed fragment, before the next declaration and at the end of the text', () => {
            expect(one('fragment A a {\n  a -> final\nrule A a: pc = a -> pc := done')).toEqual({
                message: "the fragment A a is not closed: expected '}', found 'rule'", span: 'fragment A a {\n  a -> final', decls: ['rule'],
            });
            expect(parseOpsem('fragment A a {\n  a -> final\nrule A a: pc = a -> pc := done').spec.decls[0]).toMatchObject({ k: 'rule', index: 1 });
            expect(one('control Stmt\nfragment A a { a -> final')).toEqual({
                message: "the fragment A a is not closed: expected '}', found the end of the text", span: 'fragment A a { a -> final', decls: ['control'],
            });
        });

        it("'pc :=' is no effect of a fragment", () => {
            expect(one('fragment A a { a -> final / pc := a }\ncontrol Stmt')).toMatchObject({ span: 'pc := a', decls: ['control'] });
        });
    });

    it('the .opsem fixtures parse exactly as before the fragment form (hashes taken at the start of P-2026-12-12-0125)', () => {
        const tiny = tinyFile('tiny.opsem');
        for (const [text, hash, counts, rules] of [
            [tiny, '0f7f521c2fea72e04f1bb8892eb617c02f181457444e1c06e2e7f023aa097c34', { control: 1, start: 1, state: 1, attr: 3, eval: 11, rule: 6 }, ['1 Assign', '2 While', '3 While', '4 If', '5 If', '6 Skip']],
            [TINY2, '67c366b7ae845c61335b1b4219222346c7c7928619aa65491ff1d8112cb44f1c', { control: 1, start: 1, state: 1, attr: 3, eval: 4, rule: 6 }, ['1 Block', '2 Assign', '3 While', '4 While', '5 If', '6 If']],
        ] as const) {
            const r = parseOpsem(text);
            expect(r.errors).toEqual([]);
            expect(r.spec.decls.reduce((m: Record<string, number>, d) => ({ ...m, [d.k]: (m[d.k] ?? 0) + 1 }), {})).toEqual(counts);
            expect(r.spec.decls.flatMap(d => (d.k === 'rule' ? [`${d.index} ${d.cls}`] : []))).toEqual(rules);
            expect(sha(text)).toBe(hash);
        }
    });

    it('entry, next and exit stay free identifiers: a text naming attributes so parses as before', () => {
        const r = parseOpsem(ENTRY_NEXT_EXIT);
        expect(r.errors).toEqual([]);
        expect(r.spec.decls.map(d => (d.k === 'attr' ? d.name : d.k))).toEqual(['entry', 'next', 'exit', 'rule']);
        expect(sha(ENTRY_NEXT_EXIT)).toBe('cfe871ffc1740d4fc5f18d8772fa94c9cd48ee2ab41556c8df65093799e57613');
    });

    describe('final heads an owner equation, and only there (P-2026-12-12-1907)', () => {
        const attrOf = (text: string): Extract<OpsemDecl, { k: 'attr' }> => {
            const r = parseOpsem(text);
            expect(r.errors).toEqual([]);
            return r.spec.decls[0] as Extract<OpsemDecl, { k: 'attr' }>;
        };
        const refused = (text: string): unknown => parseOpsem(`${text}\ncontrol Stmt`);

        it('attr final(D d . f) and attr final(D d . f s) parse as owner equations', () => {
            expect(attrOf('attr final(While w . body) = w')).toMatchObject({ k: 'attr', name: 'final', cls: 'While', binder: 'w', slot: 'body', block: false });
            expect(attrOf('attr final(While w . body) = w')).not.toHaveProperty('child');
            const listed = attrOf('attr final(Block k . stmts s) = case s.following of Stmt t: initial(t) ; else: final(k)');
            expect(listed).toMatchObject({ name: 'final', cls: 'Block', binder: 'k', slot: 'stmts', child: 's' });
            expect(show(listed.body)).toBe('case s.following of Stmt t: initial(t); else: final(k)');
        });

        it("the class equations of final and every attr initial stay refused, with today's message", () => {
            for (const [text, col] of [
                ['attr final(Stmt s) = s', 6], ['attr final(block Stmt b) = b', 6], ['attr initial(While w . body) = w', 6],
                ['attr initial(Stmt s) = s', 6], ['attr initial(block Stmt b) = b', 6],
            ] as const) {
                const word = text.slice(5, text.indexOf('('));
                expect(refused(text)).toMatchObject({
                    errors: [{ severity: 'error', code: 'syntax', message: `expected an attribute name, found '${word}'`, line: 1, col }],
                    spec: { decls: [{ k: 'control', cls: 'Stmt' }] },
                });
            }
        });

        it('a raised exit name heads an owner equation as any attribute name does', () => {
            expect(attrOf('attr break(While w . body) = w')).toMatchObject({ name: 'break', cls: 'While', slot: 'body' });
        });
    });

    it('start keeps its long form; initial and final are calls in an expression, members after a dot', () => {
        const r = parseOpsem('start P p = entry(p.body)\nattr f(C x) = initial(x.final) ?? final(x)');
        expect(r.errors).toEqual([]);
        expect(r.spec.decls[0]).not.toHaveProperty('short');
        expect(show((r.spec.decls[1] as Extract<OpsemDecl, { k: 'attr' }>).body)).toBe('(initial(x.final) ?? final(x))');
    });
});

describe('opsemParse, a fallback on a slot target (P-2026-12-16-2202)', () => {
    const frag = (body: string): OpsemFragItem[] => {
        const r = parseOpsem(`control Stmt\nfragment If i {\n${body}\n}`);
        expect(r.errors).toEqual([]);
        return [...(r.spec.decls[1] as Extract<OpsemDecl, { k: 'fragment' }>).items];
    };
    const errorOf = (body: string): string => parseOpsem(`control Stmt\nfragment If i {\n${body}\n}`).errors.map(e => e.message).join('; ');

    it('x.f ?? T in a test branch: span over the whole choice, fallbackSpan from ?? to the end', () => {
        const text = 'i -> test eval(i.cond) { true -> i.then false -> i.else ?? final }';
        const [item] = frag(text);
        if (item.k !== 'test') throw new Error('test');
        const t = item.branches.false.target as Extract<OpsemFragTarget, { k: 'slot' }>;
        const src = `control Stmt\nfragment If i {\n${text}\n}`;
        const at = src.indexOf('i.else');
        expect(t.k).toBe('slot');
        expect(t.slot.feature).toBe('else');
        expect(t.slot.span).toEqual({ start: at, end: at + 6 });
        expect(src.slice(t.span.start, t.span.end)).toBe('i.else ?? final');
        expect(src.slice(t.fallbackSpan!.start, t.fallbackSpan!.end)).toBe('?? final');
        expect(t.fallback).toMatchObject({ k: 'final' });
    });

    it('everywhere a target stands: initial, a step with guard and effects, a wiring, a catch; right-associative', () => {
        const items = frag('initial -> i.else ?? i\ni -> i.else ?? i.then ?? done [true] / i.[n] := 1\nfinal(i.then) -> i.else ?? final\nE(i.then) -> i.else ?? E');
        expect(items.map(i => (i.k === 'arc' && i.target.k === 'slot' ? i.target.fallback?.k : '-'))).toEqual(['binder', 'slot', 'final', 'exit']);
        const step = items[1];
        if (step.k !== 'arc' || step.target.k !== 'slot' || step.target.fallback?.k !== 'slot') throw new Error('chain');
        expect(step.target.fallback.slot.feature).toBe('then');
        expect(step.target.fallback.fallback).toMatchObject({ k: 'done' });
        expect(step.guard).toBeDefined();
        expect(step.effects).toHaveLength(1);
    });

    it('the left of ?? is a slot: final, done, the binder and an exit are never absent', () => {
        for (const left of ['final', 'done', 'i', 'E']) {
            expect([left, errorOf(`i -> ${left} ?? final`)]).toEqual([left, "the left of '??' is a slot x.f: only a slot can be absent"]);
        }
        expect(errorOf('i -> i.else ??')).toMatch(/a target/);
    });
});

