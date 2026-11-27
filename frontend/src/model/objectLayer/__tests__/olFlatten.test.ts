/**
 * The resolver of the object layer (olFlatten.ts), one test per rule of the
 * slice-1 prompt, point 1. Each test names the mutation that kills it; the
 * bench is in the commit message of P-2026-11-27-1630.
 */

import { describe, expect, it } from 'vitest';
import { olFlatten } from '../olFlatten';
import type { OlFlatOperation, OlFlatProgram, OlFlattenResult } from '../olFlatten';
import { olExprToSmv } from '../olExprToSmv';
import type { JjelExpression } from '../../../jjel/types/ast';
import type { OlClass, OlProgram } from '../olTypes';
import { act, expr, forEach, range, ref, state } from './fixtures/olFixture';
import { counterWord, petri, shiftInterleave, shiftSync } from './fixtures/pilots';

function flat(p: OlProgram): OlFlatProgram {
    const r = olFlatten(p);
    if (!r.ok) throw new Error(r.defects.map(d => `${d.code}: ${d.message}`).join('\n'));
    return r.program;
}

function codes(r: OlFlattenResult): string[] {
    return r.ok ? [] : r.defects.map(d => d.code);
}

function op(p: OlFlatProgram, object: string, operation: string): OlFlatOperation {
    const o = p.operations.find(x => x.object === object && x.operation === operation);
    if (!o) throw new Error(`no ${object}.${operation}`);
    return o;
}

const txt = (e: JjelExpression | null): string | null => (e === null ? null : olExprToSmv(e).text);

/** A root class with state attributes `x, y : 0..9`, or a subclass with no features. */
const cls = (name: string, operations: OlClass['operations'], supers?: string[]): OlClass => ({
    name,
    ...(supers ? { supers } : {}),
    features: supers ? [] : [state('x', range(0, 9), '0'), state('y', range(0, 9), '0')],
    operations,
});

describe('olFlatten: dispatch and extension (§3.6, R-OL-2)', () => {
    const base = cls('Base', [{ name: 'go', pre: expr('self.[x] < 9'), body: [act('self.[x] := self.[x] + 1')] }]);
    const ext = cls('Ext', [{ name: 'go', pre: expr('self.[y] == 0'), body: [act('self.[y] := 1')] }], ['Base']);

    it('dispatches per object: a base object does not take the extension (mutation: dispatch by the first class)', () => {
        const p = flat({ name: 'd', classes: [base, ext], objects: [{ name: 'b', class: 'Base' }, { name: 'e', class: 'Ext' }] });
        expect(op(p, 'b', 'go').writes.map(w => w.attribute)).toEqual(['x']);
        expect(op(p, 'e', 'go').writes.map(w => w.attribute)).toEqual(['x', 'y']);
    });

    it('takes the enabledness from the declaring class, not the conjunction (mutation: and the extension guard)', () => {
        const go = op(flat({ name: 'd', classes: [base, ext], objects: [{ name: 'e', class: 'Ext' }] }), 'e', 'go');
        expect(go.declaredBy).toBe('Base');
        expect(txt(go.pre)).toBe('(e_x < 9)');
    });

    it('gates the extension write by its own guard and leaves the base write unguarded (mutation: guard on every contribution)', () => {
        const go = op(flat({ name: 'd', classes: [base, ext], objects: [{ name: 'e', class: 'Ext' }] }), 'e', 'go');
        expect(go.writes.map(w => txt(w.guard))).toEqual([null, '(e_y = 0)']);
    });

    it('starts from the nearest replacing class (mutation: the first replacing class)', () => {
        const r1 = cls('R1', [{ name: 'go', replaces: true, pre: expr('self.[x] == 1'), body: [act('self.[x] := 2')] }], ['Base']);
        const r2 = cls('R2', [{ name: 'go', replaces: true, pre: expr('self.[x] == 3'), body: [act('self.[x] := 4')] }], ['R1']);
        const go = op(flat({ name: 'd', classes: [base, r1, r2], objects: [{ name: 'o', class: 'R2' }] }), 'o', 'go');
        expect(go.declaredBy).toBe('R2');
        expect(txt(go.pre)).toBe('(o_x = 3)');
        expect(go.writes.map(w => txt(w.values[0]))).toEqual(['4']);
    });

    it('refuses an extension that writes an inherited target (mutation: drop the inherited-target check)', () => {
        const bad = cls('Bad', [{ name: 'go', body: [act('self.[x] := 0')] }], ['Base']);
        expect(codes(olFlatten({ name: 'd', classes: [base, bad], objects: [{ name: 'o', class: 'Bad' }] }))).toEqual(['inherited-target']);
    });

    it('resolves the counter pilot: inc of c carries both contributions', () => {
        const inc = op(flat(counterWord), 'c', 'inc');
        expect(inc.declaredBy).toBe('Counter');
        expect(inc.writes.map(w => `${w.attribute}:${txt(w.guard)}`)).toEqual(['n:null', 'last:null']);
    });
});

describe('olFlatten: quantifiers and for over frozen references (§3.5)', () => {
    const hub = (targets: string[], pre: string): OlProgram => ({
        name: 'q',
        classes: [
            { name: 'Node', features: [state('x', range(0, 9), '0')] },
            { name: 'Hub', features: [ref('out', 'Node')], operations: [{ name: 'go', pre: expr(pre), body: [] }] },
        ],
        objects: [
            { name: 'n1', class: 'Node' },
            { name: 'n2', class: 'Node' },
            { name: 'h', class: 'Hub', values: [{ feature: 'out', objects: targets }] },
        ],
    });
    const preOf = (targets: string[], pre: string): string | null => txt(op(flat(hub(targets, pre)), 'h', 'go').pre);

    it('unrolls .all to a conjunction, TRUE when empty (mutation: all as or)', () => {
        expect(preOf(['n1', 'n2'], 'self.out.all(n => n.[x] > 0)')).toBe('((n1_x > 0) & (n2_x > 0))');
        expect(preOf([], 'self.out.all(n => n.[x] > 0)')).toBe('TRUE');
    });

    it('unrolls .any and exists to a disjunction, FALSE when empty (mutation: any as and)', () => {
        expect(preOf(['n1', 'n2'], 'self.out.any(n => n.[x] > 0)')).toBe('((n1_x > 0) | (n2_x > 0))');
        expect(preOf([], 'self.out.any(n => n.[x] > 0)')).toBe('FALSE');
        expect(preOf(['n1', 'n2'], 'exists n in self.out such that n.[x] == 1')).toBe('((n1_x = 1) | (n2_x = 1))');
        expect(preOf([], 'exists n in self.out such that n.[x] == 1')).toBe('FALSE');
    });

    it('unrolls .none to a conjunction of negations (mutation: none without not)', () => {
        expect(preOf(['n1', 'n2'], 'self.out.none(n => n.[x] > 0)')).toBe('(!(n1_x > 0) & !(n2_x > 0))');
    });

    it('writes once per object of a for (mutation: for writes the first object only)', () => {
        expect(op(flat(petri), 't1', 'fire').writes.map(w => `${w.object}.${w.attribute}`)).toEqual(['p1.tokens', 'p2.tokens']);
        const fan: OlProgram = {
            ...hub(['n1', 'n2'], 'true'),
            classes: [
                { name: 'Node', features: [state('x', range(0, 9), '0')] },
                { name: 'Hub', features: [ref('out', 'Node')], operations: [{ name: 'go', body: [forEach('n', 'self.out', [act('n.[x] := 1')])] }] },
            ],
        };
        expect(op(flat(fan), 'h', 'go').writes.map(w => `${w.object}.${w.attribute}`)).toEqual(['n1.x', 'n2.x']);
    });

    it('resolves a target reached through a frozen reference (mutation: target object is self)', () => {
        const p: OlProgram = {
            name: 't',
            classes: [
                { name: 'Node', features: [state('x', range(0, 9), '0')] },
                { name: 'Ptr', features: [ref('to', 'Node', 1, 1)], operations: [{ name: 'poke', body: [act('self.to.[x] := 1')] }] },
            ],
            objects: [{ name: 'n', class: 'Node' }, { name: 'q', class: 'Ptr', values: [{ feature: 'to', objects: ['n'] }] }],
        };
        expect(op(flat(p), 'q', 'poke').writes.map(w => `${w.object}.${w.attribute}`)).toEqual(['n.x']);
    });

    it('picks the branch of a frozen if without reading the other (mutation: resolve both branches)', () => {
        const p = flat(shiftInterleave);
        expect(txt(op(p, 's1', 'shift').writes[0].values[0])).toBe('input_data');
        expect(txt(op(p, 's2', 'shift').writes[0].values[0])).toBe('s1_v');
    });
});

describe('olFlatten: write targets (§10.2, R-OL-4)', () => {
    const one = (ops: OlClass['operations']): OlProgram => ({ name: 'w', classes: [cls('C', ops)], objects: [{ name: 'o', class: 'C' }] });

    it('refuses a static double := (mutation: last := wins)', () => {
        expect(codes(olFlatten(one([{ name: 'go', body: [act('self.[x] := 1'), act('self.[x] := 2')] }])))).toEqual(['double-assign']);
    });

    it('sums several += on one target (mutation: last += wins)', () => {
        const go = op(flat(one([{ name: 'go', body: [act('self.[x] += 1'), act('self.[x] += 2')] }])), 'o', 'go');
        expect(go.writes).toHaveLength(1);
        expect(go.writes[0].op).toBe('+=');
        expect(go.writes[0].values.map(v => txt(v))).toEqual(['1', '2']);
    });

    it('refuses a += beside a := in either order (mutation: treat mixed as a sum)', () => {
        expect(codes(olFlatten(one([{ name: 'go', body: [act('self.[x] := 1'), act('self.[x] += 2')] }])))).toEqual(['mixed-assign']);
        expect(codes(olFlatten(one([{ name: 'go', body: [act('self.[x] += 1'), act('self.[x] := 2')] }])))).toEqual(['mixed-assign']);
    });
});

describe('olFlatten: W6 under Sync (R-OL-1)', () => {
    const shared: OlProgram = {
        name: 'w6',
        stepMode: 'sync',
        classes: [
            { name: 'Cell', features: [state('x', range(0, 9), '0')] },
            { name: 'Writer', features: [ref('cell', 'Cell', 1, 1)], operations: [{ name: 'put', body: [act('self.cell.[x] := 1')] }] },
        ],
        objects: [
            { name: 'c', class: 'Cell' },
            { name: 'a', class: 'Writer', values: [{ feature: 'cell', objects: ['c'] }] },
            { name: 'b', class: 'Writer', values: [{ feature: 'cell', objects: ['c'] }] },
        ],
    };

    it('refuses two writers of one target from different objects (mutation: drop the cross-object check)', () => {
        expect(codes(olFlatten(shared))).toEqual(['w6']);
    });

    it('accepts the same writers under Interleave (mutation: check W6 in every mode)', () => {
        expect(flat({ ...shared, stepMode: 'interleave' }).obligations).toEqual([]);
    });

    it('turns two writers within one object into one obligation (mutation: no obligation)', () => {
        const p: OlProgram = {
            name: 'ob',
            stepMode: 'sync',
            classes: [cls('C', [
                { name: 'up', body: [act('self.[x] := 1'), act('self.[y] := 1')] },
                { name: 'down', body: [act('self.[x] := 0'), act('self.[y] := 0')] },
            ])],
            objects: [{ name: 'o', class: 'C' }],
        };
        expect(flat(p).obligations).toEqual([{ object: 'o', first: 'up', second: 'down', target: 'o.x' }]);
    });

    it('needs no obligation in the shift pilot under Sync', () => {
        expect(flat(shiftSync).obligations).toEqual([]);
    });
});
