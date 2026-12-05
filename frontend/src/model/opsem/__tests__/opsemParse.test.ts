/**
 * The parser of the operational semantics rules (memo §4): located errors with recovery, precedence, `case`, effects,
 * and Tiny's text read in full.
 */

import { describe, expect, it } from 'vitest';
import { parseOpsem } from '../opsemParse';
import type { OpsemDecl, OpsemExpr } from '../opsemTypes';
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
});
