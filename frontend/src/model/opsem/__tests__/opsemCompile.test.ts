/**
 * The compiler (memo §5 model checks, §6, §7): positions, names and the trace, unrolled guards, empty blocks, every
 * model-level check, and the free variables and termination through the back end (R-OL-20, R-OL-21).
 */

import { describe, expect, it } from 'vitest';
import type { TextObject } from '../../../codegen/textual/metamodel';
import { olToSmv } from '../../objectLayer/olToSmv';
import { compileOpsem, opsemDynText, opsemGuardText, opsemIdName, opsemOperationName, opsemPositionName } from '../opsemCompile';
import type { OpsemCompileResult } from '../opsemCompile';
import { opsemToSmv } from '../opsemSmv';
import { tiny, tinyFile } from './tinyFixture';

const SEM = tinyFile('tiny.opsem');

function compile(program: string, sem = SEM): OpsemCompileResult & { objects: readonly TextObject[] } {
    const objects = tiny().parse(program);
    return { ...compileOpsem(sem, tiny().mm, objects), objects };
}

/** P-2026-12-08-2216: a model the text no longer reads, a part of lower bound 1 missing, built from one it reads. */
function compileWithout(program: string, cls: string, feature: string, sem = SEM): OpsemCompileResult & { objects: readonly TextObject[] } {
    const objects = tiny().parse(program).map(o => (o.cls === cls ? { ...o, slots: Object.fromEntries(Object.entries(o.slots).filter(([k]) => k !== feature)) } : o));
    return { ...compileOpsem(sem, tiny().mm, objects), objects };
}

const ids = (objects: readonly TextObject[], cls: string): string[] => objects.filter(o => o.cls === cls).map(o => o.id);
const codes = (r: OpsemCompileResult): string[] => r.diagnostics.map(d => `${d.severity === 'warning' ? 'w:' : ''}${d.code}${d.object ? `[${d.object}]` : ''}`);
const write = (r: OpsemCompileResult, op: string, attr: string): string => opsemDynText(r.dyn!.get(op)!.writes.get(attr)!);
const initial = (r: OpsemCompileResult, feature: string): unknown => (r.program!.objects[0].values!.find(v => v.feature === feature)!.expr as { value?: unknown }).value;

describe('opsemCompile: gcd', () => {
    const r = compile(tinyFile('gcd.tiny'));
    const [w] = ids(r.objects, 'While');
    const [i] = ids(r.objects, 'If');
    const [then, otherwise] = ids(r.objects, 'Assign');
    const [program] = ids(r.objects, 'Program');

    it('compiles with no diagnostic, even free', () => {
        expect(r.ok).toBe(true);
        expect(r.diagnostics).toEqual([]);
        expect(r.free).toEqual(['even']);
    });

    it('positions: the control instances in preorder, then done; names from the M1 ids', () => {
        expect([...r.trace!.positions]).toEqual([
            [opsemPositionName(w), w], [opsemPositionName(i), i], [opsemPositionName(then), then], [opsemPositionName(otherwise), otherwise], ['done', null],
        ]);
        expect(r.program!.classes[0].features![0]).toEqual({ kind: 'attribute', name: 'pc', type: { kind: 'enum', literals: [...r.trace!.positions.keys()] }, isFrozen: false });
        expect(initial(r, 'pc')).toBe(opsemPositionName(w));
    });

    it('the object is named after the start instance, the variables after the Var names', () => {
        expect(r.trace!.object).toEqual({ name: 'gcd', id: program });
        expect(r.program!.objects.map(o => [o.name, o.class])).toEqual([['gcd', 'Machine']]);
        const vars = ids(r.objects, 'Var');
        expect([...r.trace!.vars]).toEqual([['a', { id: vars[0], state: 'value' }], ['b', { id: vars[1], state: 'value' }], ['even', { id: vars[2], state: 'value' }]]);
        expect(r.program!.classes[0].features!.slice(1).map(f => [f.name, f.kind === 'attribute' ? f.type : null])).toEqual([
            ['a', { kind: 'range', lo: 0, hi: 15 }], ['b', { kind: 'range', lo: 0, hi: 15 }], ['even', { kind: 'boolean' }],
        ]);
        expect([initial(r, 'a'), initial(r, 'b')]).toEqual([12, 8]);
    });

    it('operations: one per (rule, instance), named by rule number and M1 id, traced to both', () => {
        expect([...r.trace!.operations].map(([n, t]) => [n, t.rule, t.id])).toEqual([
            [opsemOperationName(1, then), 1, then], [opsemOperationName(1, otherwise), 1, otherwise],
            [opsemOperationName(2, w), 2, w], [opsemOperationName(3, w), 3, w],
            [opsemOperationName(4, i), 4, i], [opsemOperationName(5, i), 5, i],
        ]);
        expect(r.program!.classes[0].operations!.map(o => o.name)).toEqual([...r.trace!.operations.keys()]);
    });

    it('eval unrolls into fully parenthesised JjEL (memo §7)', () => {
        const pos = (id: string): string => `(self.[pc] == '${opsemPositionName(id)}')`;
        expect(opsemGuardText(r, opsemOperationName(2, w))).toBe(`(${pos(w)} and (not (self.[a] == self.[b])))`);
        expect(opsemGuardText(r, opsemOperationName(3, w))).toBe(`(${pos(w)} and (not (not (self.[a] == self.[b]))))`);
        expect(opsemGuardText(r, opsemOperationName(4, i))).toBe(`(${pos(i)} and (self.[b] < self.[a]))`);
        expect(write(r, opsemOperationName(1, then), 'a')).toBe('(self.[a] - self.[b])');
        expect(write(r, opsemOperationName(1, then), 'pc')).toBe(`'${opsemPositionName(w)}'`);
        expect(write(r, opsemOperationName(3, w), 'pc')).toBe("'done'");
        expect(write(r, opsemOperationName(4, i), 'pc')).toBe(`'${opsemPositionName(then)}'`);
        expect(write(r, opsemOperationName(5, i), 'pc')).toBe(`'${opsemPositionName(otherwise)}'`);
    });

    it('names do not move when another element is added (simulator report §8 A3)', () => {
        const objects = r.objects.map(o => (o.cls === 'Program' ? { ...o, slots: { ...o.slots, body: ['new_skip', ...(o.slots.body as string[])] } } : o));
        const more = compileOpsem(SEM, tiny().mm, [...objects, { id: 'new_skip', cls: 'Skip', slots: {} }]);
        expect(more.ok).toBe(true);
        for (const [lit, id] of r.trace!.positions) expect(more.trace!.positions.get(lit)).toBe(id);
        for (const [op, t] of r.trace!.operations) expect(more.trace!.operations.get(op)).toEqual(t);
        expect(more.trace!.positions.get(opsemPositionName('new_skip'))).toBe('new_skip');
    });
});

describe('opsemCompile: names', () => {
    it('opsemIdName is injective and gives identifiers', () => {
        const all = ['t8', 'a_b', 'a__b', 'a-b', 'a_x2d_b', 'a.b', 'a_x2e_b', 'Pointer_1_x'].map(opsemIdName);
        expect(new Set(all).size).toBe(all.length);
        for (const n of all) expect(opsemPositionName(n)).toMatch(/^[A-Za-z][A-Za-z0-9_]*$/);
        expect(opsemIdName('a-b')).toBe('a_x2d_b');
        expect(opsemIdName('a_b')).toBe('a__b');
    });
});

describe('opsemCompile: blocks and navigation', () => {
    it('an empty while body loops on the while; an empty then goes to the next of the if', () => {
        const r = compile('program e { var n : 0..3 = 0 while { { n < 3 } do { } } if { { n < 1 } then { } else { set n := 1 } } }');
        expect(r.ok).toBe(true);
        const [w] = ids(r.objects, 'While');
        const [i] = ids(r.objects, 'If');
        const [a] = ids(r.objects, 'Assign');
        expect(write(r, opsemOperationName(2, w), 'pc')).toBe(`'${opsemPositionName(w)}'`);
        expect(write(r, opsemOperationName(3, w), 'pc')).toBe(`'${opsemPositionName(i)}'`);
        expect(write(r, opsemOperationName(4, i), 'pc')).toBe("'done'");
        expect(write(r, opsemOperationName(5, i), 'pc')).toBe(`'${opsemPositionName(a)}'`);
        expect(write(r, opsemOperationName(1, a), 'pc')).toBe("'done'");
    });

    it('the last statement of a nested block continues after its owner', () => {
        const r = compile('program e { var n : 0..3 = 0 if { { n < 1 } then { skip skip } else { } } skip }');
        const [k1, k2, k3] = ids(r.objects, 'Skip');
        expect(write(r, opsemOperationName(6, k1), 'pc')).toBe(`'${opsemPositionName(k2)}'`);
        expect(write(r, opsemOperationName(6, k2), 'pc')).toBe(`'${opsemPositionName(k3)}'`);
        expect(write(r, opsemOperationName(6, k3), 'pc')).toBe("'done'");
    });

    it('an empty program starts at done and has no operation', () => {
        const r = compile('program z { }');
        expect(r.ok).toBe(true);
        expect(initial(r, 'pc')).toBe('done');
        expect(r.program!.classes[0].operations).toEqual([]);
        expect([...r.trace!.positions.keys()]).toEqual(['done']);
    });

    it('eval dispatches on the most specific class, wherever the superclass equation sits', () => {
        const program = 'program p { var n : 0..3 = 0 set n := 1 }';
        for (const sem of [SEM.replace('eval Add', 'eval Expr = 0\neval Add'), `${SEM}\neval Expr = 0\n`]) {
            const r = compile(program, sem);
            expect(r.ok).toBe(true);
            const [a] = ids(r.objects, 'Assign');
            expect(write(r, opsemOperationName(1, a), 'n')).toBe('1');
        }
    });

    it('a case arm on a superclass matches an instance of a subclass', () => {
        const r = compile('program p { skip skip }', SEM.replace('start Program p = entry(p.body)', 'start Program p = case p.body.first of Stmt s: s.following'));
        expect(r.ok).toBe(true);
        const [, k2] = ids(r.objects, 'Skip');
        expect(initial(r, 'pc')).toBe(opsemPositionName(k2));
    });

    it('the object is main when the start instance has no name', () => {
        const r = compileWithout('program p { skip }', 'Program', 'name');
        expect(r.trace!.object.name).toBe('main');
    });

    it('a negation and a constant fold: - n + 2 is printed with 0 -, 1 < 2 folds to true, and the back end accepts both', () => {
        const r = compile('program e { var n : 0..3 = 0 while { { 1 < 2 } do { set n := - n + 2 } } }');
        const [w] = ids(r.objects, 'While');
        const [a] = ids(r.objects, 'Assign');
        expect(write(r, opsemOperationName(1, a), 'n')).toBe('((0 - self.[n]) + 2)');
        expect(opsemGuardText(r, opsemOperationName(2, w))).toBe(`(self.[pc] == '${opsemPositionName(w)}')`);
        expect(opsemGuardText(r, opsemOperationName(3, w))).toBe('false');
        expect(olToSmv(r.program!).ok).toBe(true);
    });
});

describe('opsemCompile: model checks (memo §5)', () => {
    it('attr-cycle: an attribute that reaches itself, and an eval that reaches itself', () => {
        const r = compile('program p { skip }', SEM.replace('start Program p = entry(p.body)', 'start Program p = loop(p)\nattr loop(Program p) = loop(p)'));
        expect(codes(r)).toEqual([`attr-cycle[${ids(r.objects, 'Program')[0]}]`]);
        const e = compile('program p { var n : 0..3 = 0 set n := 1 }', SEM.replace('eval IntLit = value', 'eval IntLit = eval(self)'));
        expect(codes(e)).toEqual([`attr-cycle[${ids(e.objects, 'IntLit')[0]}]`]);
        expect(e.ok).toBe(false);
    });

    it('no-equation: an eval with no equation for the class, a case with no arm and no else', () => {
        const r = compile(tinyFile('gcd.tiny'), SEM.replace('eval Not = ! eval(operand)', ''));
        expect(codes(r)).toEqual([`no-equation[${ids(r.objects, 'Not')[0]}]`, `no-equation[${ids(r.objects, 'Not')[0]}]`]);
        const c = compile('program p { skip }', SEM.replace('case b.owner of Program: done ;', 'case b.owner of'));
        expect(codes(c)).toEqual([`no-equation[${ids(c.objects, 'Program')[0]}]`]);
    });

    it('start-instances: two programs in one model', () => {
        const r = compile('program a { } program b { }');
        expect(codes(r)).toEqual(['start-instances']);
    });

    it('not-a-position: pc assigned an object of another class, or a value that reads the state', () => {
        const r = compile('program p { skip }', SEM.replace('rule Skip k:   pc = k                  -> pc := next(k)', 'rule Skip k: pc = k -> pc := k.owner'));
        expect(codes(r)).toEqual([`not-a-position[${ids(r.objects, 'Program')[0]}]`]);
        const d = compile('program p { var n : 0..3 = 0 set n := 1 }', SEM.replace('-> pc := next(a), a.target.[value] := eval(a.value)', '-> pc := a.target.[value]'));
        expect(codes(d)).toEqual([`not-a-position[${ids(d.objects, 'Assign')[0]}]`]);
    });

    it('domain: an empty range, a missing bound, an initial value outside the range', () => {
        const [e, o] = ['var n : 3..1', 'var n : 0..3 = 7'].map(v => compile(`program p { ${v} }`));
        const m = compileWithout('program p { var n : 0..1 }', 'RangeType', 'lo');
        expect([codes(e), codes(m), codes(o)]).toEqual([[`domain[${ids(e.objects, 'Var')[0]}]`], [`domain[${ids(m.objects, 'Var')[0]}]`], [`domain[${ids(o.objects, 'Var')[0]}]`]]);
        expect(compile('program p { var n : 0..3 = 3 var f : bool = true }').ok).toBe(true);
    });

    it('type: a boolean assigned to a range variable, and an integer to a boolean one', () => {
        const r = compile('program p { var n : 0..3 = 0 set n := n < 1 }');
        expect(codes(r)).toEqual([`type[${ids(r.objects, 'Assign')[0]}]`]);
        const b = compile('program p { var f : bool set f := 1 }');
        expect(codes(b)).toEqual([`type[${ids(b.objects, 'Assign')[0]}]`]);
    });

    it('nondeterminism: two rules on one object whose guards hold together, a warning; gcd has none', () => {
        const r = compile('program p { skip }', `${SEM}\nrule Skip k: pc = k -> pc := done`);
        expect(r.ok).toBe(true);
        expect(codes(r)).toEqual([`w:nondeterminism[${ids(r.objects, 'Skip')[0]}]`]);
        // The same pair made disjoint by a guard over a variable: decided by enumeration, no warning.
        const s = compile('program p { var f : bool skip }', `${SEM}\nrule Skip k: pc = k & false -> pc := done`);
        expect(codes(s)).toEqual([]);
    });

    it('nondeterminism-undecided: more than 65536 valuations', () => {
        const sem = `${SEM}\nrule Assign a: pc = a & eval(a.value) < 100 -> pc := done`;
        const r = compile('program p { var a : 0..15 var b : 0..15 var c : 0..15 var d : 0..15 var e : 0..15 set a := a + b + c + d + e }', sem);
        expect(r.ok).toBe(true);
        expect(codes(r)).toEqual([`w:nondeterminism-undecided[${ids(r.objects, 'Assign')[0]}]`]);
        const small = compile('program p { var a : 0..15 set a := a + 1 }', sem);
        expect(codes(small)).toEqual([`w:nondeterminism[${ids(small.objects, 'Assign')[0]}]`]);
    });

    it('stuck: a position that no rule applies to, a warning', () => {
        const r = compile('program p { skip }', SEM.replace(/^rule Skip.*$/m, ''));
        expect(r.ok).toBe(true);
        expect(codes(r)).toEqual([`w:stuck[${ids(r.objects, 'Skip')[0]}]`]);
    });

    it('a checker error stops before the model is read', () => {
        const r = compileOpsem('control Foo\nstart Program p = done', tiny().mm, []);
        expect([r.ok, r.diagnostics.map(d => d.code)]).toEqual([false, ['unknown-class']]);
        expect(compileOpsem('control', tiny().mm, []).diagnostics.map(d => d.code)).toEqual(['syntax']);
    });
});

describe('opsemSmv: free variables (R-OL-20) and termination (R-OL-21)', () => {
    it('gcd: a free variable has no value in the program, so INIT keeps a and b and has no conjunct for even', () => {
        const r = compile(tinyFile('gcd.tiny'));
        expect(r.program!.objects[0].values!.map(v => v.feature)).toEqual(['pc', 'a', 'b']);
        const s = opsemToSmv(r);
        expect(s.ok && s.smv.split('\n').find(l => l.startsWith('  gcd_pc = '))).toMatch(/^ {2}gcd_pc = s_\w+ & gcd_a = 12 & gcd_b = 8 & !halted;$/);
        expect(opsemToSmv({ ok: false, free: [], diagnostics: [] }).ok).toBe(false);
    });

    it('gcd: reaching done is termination, printed as DEFINE terminated', () => {
        const s = opsemToSmv(compile(tinyFile('gcd.tiny')));
        expect(s.ok && s.smv.split('\n').filter(l => /\bterminated :=/.test(l)).map(l => l.trim())).toEqual(['terminated := (gcd_pc = done);']);
    });
});
