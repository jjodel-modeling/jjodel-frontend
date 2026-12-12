/**
 * The static checks of memo §5 that need only the metamodel, one test per code, on Tiny's metamodel.
 */

import { describe, expect, it } from 'vitest';
import type { TextMetamodel } from '../../../codegen/textual/metamodel';
import { checkOpsem } from '../opsemCheck';
import { lintOpsem } from '../opsemCompile';
import { parseOpsem } from '../opsemParse';
import { tiny, tinyFile } from './tinyFixture';

const BASE = 'control Stmt\nstart Program p = entry(p.body)\nattr entry(block Stmt b) = b.first ?? done\n';

function codes(extra: string, mm: TextMetamodel = tiny().mm, base = BASE): string[] {
    const r = parseOpsem(base + extra);
    expect(r.errors).toEqual([]);
    return checkOpsem(r.spec, mm).map(d => `${d.severity === 'warning' ? 'w:' : ''}${d.code}@${d.line}:${d.col}`);
}

describe('opsemCheck', () => {
    it("Tiny's semantics is clean", () => {
        expect(lintOpsem(tinyFile('tiny.opsem'), tiny().mm).diagnostics).toEqual([]);
    });

    it('the base of these tests is clean', () => {
        expect(codes('')).toEqual([]);
    });

    it('unknown-class: in a rule, an eval, a state, an attr parameter, a case arm, a where', () => {
        expect(codes('rule Foo f: pc = f -> pc := done')).toEqual(['unknown-class@4:1']);
        expect(codes('eval Foo = 1')).toEqual(['unknown-class@4:1']);
        expect(codes('state Foo f .[x] : bool')).toEqual(['unknown-class@4:1']);
        expect(codes('attr g(Foo f) = done')).toEqual(['unknown-class@4:1']);
        expect(codes('attr g(Stmt s) = case s of Foo: done ; else: done')).toEqual(['unknown-class@4:28']);
        expect(codes('state Var v .[x] : d(v) where d(Foo) = bool')).toEqual(['unknown-class@4:31']);
    });

    it('unknown-feature: on a statically known class, subclasses searched', () => {
        expect(codes('rule Assign a: pc = a -> pc := entry(a.nope)')).toEqual(['unknown-feature@4:39']);
        // `cond` is declared by If and While, both subclasses of Stmt: no error.
        expect(codes('rule Stmt s: pc = s & eval(s.cond) -> pc := done')).toEqual([]);
    });

    it('unknown-state: no state declaration of that name for the class', () => {
        const state = 'state Var v .[value] : bool\n';
        expect(codes(`${state}rule Assign a: pc = a -> pc := done, a.target.[nope] := true`)).toEqual(['unknown-state@5:38']);
        expect(codes(`${state}rule Assign a: pc = a -> pc := done, a.[value] := true`)).toEqual(['unknown-state@5:38']);
        expect(codes(`${state}rule Assign a: pc = a -> pc := done, a.target.[value] := true`)).toEqual([]);
    });

    it('unknown-name: no binder, no feature of self, no attribute, no domain function', () => {
        expect(codes('attr g(Stmt s) = t')).toEqual(['unknown-name@4:18']);
        expect(codes('attr g(Stmt s) = nope(s)')).toEqual(['unknown-name@4:18']);
        expect(codes('eval IntLit = nope')).toEqual(['unknown-name@4:15']);
        expect(codes('eval IntLit = value')).toEqual([]);
        expect(codes('state Var v .[x] : d(v)')).toEqual(['unknown-name@4:20']);
    });

    it('misplaced: pc, eval and .[v] in an attribute; self outside eval', () => {
        const state = 'state Var v .[value] : bool\n';
        expect(codes('attr g(Stmt s) = pc')).toEqual(['misplaced@4:18']);
        expect(codes('attr g(Stmt s) = eval(s)')).toEqual(['misplaced@4:18']);
        expect(codes(`${state}attr g(Var v) = v.[value]`)).toEqual(['misplaced@5:18']);
        expect(codes('attr g(Stmt s) = self')).toEqual(['misplaced@4:18']);
        expect(codes(`${state}state Var w .[other] : bool init w.[value]`)).toEqual(['misplaced@5:35']);
    });

    it('control: none, or two, of control and start', () => {
        expect(codes('', tiny().mm, 'start Program p = done\n')).toEqual(['control@1:1']);
        expect(codes('', tiny().mm, 'control Stmt\n')).toEqual(['control@1:1']);
        expect(codes('control Stmt\nstart Program q = done')).toEqual(['control@4:1', 'control@5:1']);
    });

    it('guard-without-pc: a guard that never reads pc', () => {
        expect(codes('rule Skip k: true -> pc := done')).toEqual(['guard-without-pc@4:14']);
        expect(codes('rule Skip k: pc = k -> pc := done')).toEqual([]);
    });

    it('double-write: pc twice, or one state variable twice in one rule', () => {
        const state = 'state Var v .[value] : bool\n';
        expect(codes('rule Skip k: pc = k -> pc := done, pc := done')).toEqual(['double-write@4:36']);
        expect(codes(`${state}rule Assign a: pc = a -> a.target.[value] := true, a.target.[value] := false`)).toEqual(['double-write@5:52']);
        expect(codes(`${state}rule Assign a: pc = a -> pc := done, a.target.[value] := true`)).toEqual([]);
    });

    it('duplicate-equation: an attr, an eval, a domain function, a state on overlapping classes', () => {
        expect(codes('attr entry(block Stmt c) = done')).toEqual(['duplicate-equation@4:1']);
        expect(codes('eval IntLit = 1\neval IntLit = 2')).toEqual(['duplicate-equation@5:1']);
        expect(codes('state Var v .[x] : d(v) where d(BoolType) = bool ; d(BoolType) = bool')).toEqual(['duplicate-equation@4:52']);
        // The same state name on a class and on its subclass, in either order; not on two unrelated classes.
        expect(codes('state Stmt s .[x] : bool\nstate Assign a .[x] : bool')).toEqual(['duplicate-equation@5:1']);
        expect(codes('state Assign a .[x] : bool\nstate Stmt s .[x] : bool')).toEqual(['duplicate-equation@5:1']);
        expect(codes('state If i .[x] : bool\nstate While w .[x] : bool')).toEqual([]);
        // An attribute on an object and on a block of the same class is two equations.
        expect(codes('attr entry(Stmt s) = done')).toEqual([]);
    });

    it('navigation: first on an object, following and block on a block, a feature on a block', () => {
        expect(codes('attr g(Stmt s) = s.first')).toEqual(['navigation@4:19']);
        expect(codes('attr g(block Stmt b) = b.following')).toEqual(['navigation@4:25']);
        expect(codes('attr g(block Stmt b) = b.block')).toEqual(['navigation@4:25']);
        expect(codes('attr g(block Stmt b) = b.cond')).toEqual(['navigation@4:25']);
        expect(codes('attr g(block Stmt b) = b.owner')).toEqual([]);
    });

    it('owner equations: an unknown class, an unknown feature, an attribute or a reference in place of a containment', () => {
        expect(codes('attr g(While w . body s) = s')).toEqual([]);
        expect(codes('attr g(Foo f . body) = f')).toEqual(['unknown-class@4:1']);
        expect(codes('attr g(While w . nope) = w')).toEqual(['unknown-feature@4:1']);
        expect(codes('attr g(Program p . name) = p')).toEqual(['not-containment@4:1']);
        expect(codes('attr g(Assign a . target) = a')).toEqual(['not-containment@4:1']);
        // Any containment qualifies, not only one typed by the control class.
        expect(codes('attr g(While w . cond c) = c')).toEqual([]);
    });

    it('owner equations: the owner binds as its class, the child as the type of the slot, an object even in a list slot', () => {
        expect(codes('attr g(While w . body s) = w.cond')).toEqual([]);
        expect(codes('attr g(While w . body s) = w.then')).toEqual(['unknown-feature@4:29']);
        expect(codes('attr g(While w . body s) = s.cond ?? s.following')).toEqual([]);
        expect(codes('attr g(While w . body s) = s.first')).toEqual(['navigation@4:29']);
        expect(codes('attr g(While w . cond c) = c.left')).toEqual([]);
        expect(codes('attr g(While w . cond c) = c.body')).toEqual(['unknown-feature@4:29']);
        expect(codes('attr g(While w . body s) = t')).toEqual(['unknown-name@4:28']);
    });

    it('owner equations: duplicates by name, class and feature; an owner and a class equation of one name coexist', () => {
        expect(codes('attr g(While w . body) = w\nattr g(While x . body s) = x')).toEqual(['duplicate-equation@5:1']);
        expect(codes('attr g(While w . body) = w\nattr g(While w . cond) = w')).toEqual([]);
        expect(codes('attr g(While w . body) = w\nattr g(While w) = w')).toEqual([]);
        expect(codes('attr g(Stmt s) = s\nattr g(While w . body) = w\nattr g(If i . then) = i')).toEqual([]);
    });

    it('owner equations: an inherited containment qualifies, a subclass feature does not', () => {
        const mm: TextMetamodel = {
            classes: [
                { name: 'Stmt', isAbstract: true },
                { name: 'Program', references: [{ name: 'body', type: 'Stmt', containment: true, many: true }] },
                { name: 'Loop', isAbstract: true, supers: ['Stmt'], references: [{ name: 'body', type: 'Stmt', containment: true, many: true }] },
                { name: 'While', supers: ['Loop'], references: [{ name: 'extra', type: 'Stmt', containment: true }] },
            ],
            enumerations: [],
        };
        expect(codes('attr g(While w . body s) = s\nattr g(Loop l . body) = l', mm)).toEqual([]);
        expect(codes('attr g(Loop l . extra) = l', mm)).toEqual(['unknown-feature@4:1']);
    });

    it('shadowed-primitive: a metaclass feature named like a navigation primitive is a warning', () => {
        const mm: TextMetamodel = {
            classes: [
                { name: 'Stmt', isAbstract: true, attributes: [{ name: 'owner', type: 'EString' }] },
                { name: 'Program', references: [{ name: 'body', type: 'Stmt', containment: true, many: true }] },
            ],
            enumerations: [],
        };
        expect(codes('', mm)).toEqual(['w:shadowed-primitive@1:1']);
    });

    it('lintOpsem: syntax errors first, and the checker only on a text that parses', () => {
        expect(lintOpsem('control', tiny().mm).diagnostics.map(d => d.code)).toEqual(['syntax']);
        expect(lintOpsem('control Foo\nstart Program p = done', tiny().mm).diagnostics.map(d => d.code)).toEqual(['unknown-class']);
    });
});
