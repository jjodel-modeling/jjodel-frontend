/**
 * OL-Core unconstrained initial values (R-OL-20) and `terminatedWhen` (R-OL-21), P-2026-12-05-0228.
 * Each test name says which mutation kills it; the bench is in the commit message. The nuXmv verdicts
 * quoted here were measured with nuXmv 2.2.0 in the lane and are not rerun.
 */

import { describe, expect, it } from 'vitest';
import { olFlatten } from '../olFlatten';
import { olPrint } from '../olPrint';
import { olToSmv } from '../olToSmv';
import type { OlProgram } from '../olTypes';
import { act, expr, range, state } from './fixtures/olFixture';

/** A counter whose `n` has no initial value: `inc` below 3, `reset` at 3. */
export const freeCounter: OlProgram = {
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

/** A counter that stops at 3 and says so: nothing is enabled at n = 3, and `terminated` holds there. */
export const countTo3: OlProgram = {
    name: 'countTo3',
    classes: [{
        name: 'C',
        features: [state('n', range(0, 3))],
        operations: [{ name: 'inc', pre: expr('self.[n] < 3'), body: [act('self.[n] := self.[n] + 1')] }],
    }],
    objects: [{ name: 'c', class: 'C', values: [{ feature: 'n', expr: expr('0') }] }],
    terminatedWhen: expr('c.[n] == 3'),
};

function smv(p: OlProgram): string {
    const r = olToSmv(p);
    if (!r.ok) throw new Error(r.defects.map(d => `${d.code}: ${d.message}`).join('\n'));
    return r.smv;
}

const flatOf = (p: OlProgram) => {
    const r = olFlatten(p);
    if (!r.ok) throw new Error(r.defects.map(d => `${d.code}: ${d.message}`).join('\n'));
    return r.program;
};

/*
 * nuXmv 2.2.0 on the text of freeCounter, Interleave and Sync alike: 4 reachable states, c_n in 0..3 with
 * c_m = 1; each of INVARSPEC !(c_n = k), k = 0..3, is false with a one-state counterexample (State: 1.1),
 * so every value of the domain is an initial state; INVARSPEC c_m = 1 is true.
 */
describe('R-OL-20: a state attribute without an initial value starts unconstrained', () => {
    it('flattens without defect, a state variable without initial (mutant: the no-initial defect restored)', () => {
        const vars = flatOf(freeCounter).stateVars;
        expect(vars.map(v => `${v.object}.${v.attribute}`)).toEqual(['c.n', 'c.m']);
        expect(vars[0].initial).toBeUndefined();
        expect(vars[1].initial).toBeDefined();
    });

    it('Interleave: declared in VAR, no INIT conjunct (mutant: the skip removed; mutant: the variable not pushed)', () => {
        const text = smv(freeCounter);
        expect(text).toContain('VAR\n  c_n : 0..3;\n  c_m : 0..1;\n  halted : boolean;\n');
        expect(text).toContain('INIT\n  c_m = 1 & !halted;\n');
        expect(text).toContain('      & next(c_n) = (halt_c_inc ? c_n : (c_n + 1))\n      & next(c_m) = c_m;');
    });

    it('Sync: no INIT conjunct, the variable still assigned', () => {
        const text = smv({ ...freeCounter, stepMode: 'sync' });
        expect(text).toContain('INIT\n  c_m = 1 & !halted;\n');
        expect(text).toContain('  next(c_n) :=\n');
    });

    it('a given initial value is still checked against the domain', () => {
        const p: OlProgram = { ...freeCounter, objects: [{ name: 'c', class: 'C', values: [{ feature: 'n', expr: expr('7') }] }] };
        const r = olToSmv(p);
        expect(r.ok ? [] : r.defects.map(d => d.code)).toEqual(['expression']);
    });
});

/*
 * nuXmv 2.2.0 on the text of countTo3 with three properties appended, Interleave and Sync alike: INVARSPEC !halted
 * true; INVARSPEC !terminated false, counterexample c_n = 0, 1, 2, 3 with terminated = TRUE in State 1.4;
 * INVARSPEC (terminated -> !en_c_inc) and (!en_c_inc -> terminated) both true: the only state where nothing is
 * enabled is a terminated one, which the simulator reports as Terminated instead of Deadlock.
 */
describe('R-OL-21: terminatedWhen', () => {
    it('Interleave: the last DEFINE (mutant: not printed; mutant: not carried by the flattening)', () => {
        expect(smv(countTo3)).toContain('  halt_c_inc := !((c_n + 1) in 0..3);\n  terminated := (c_n = 3);\nINIT\n');
    });

    it('Sync: the last DEFINE, after halting', () => {
        expect(smv({ ...countTo3, stepMode: 'sync' })).toContain('  halting := (en_c_inc & !((c_n + 1) in 0..3));\n  terminated := (c_n = 3);\nINIT\n');
    });

    it('absent, nothing is printed and the text is the one without the field', () => {
        const { terminatedWhen: _, ...without } = countTo3;
        expect(smv(without)).not.toContain('terminated');
        expect(smv({ ...without, terminatedWhen: undefined })).toBe(smv(without));
    });

    it('is resolved over object names; an unknown object is a defect (mutant: not resolved)', () => {
        const r = olFlatten({ ...countTo3, terminatedWhen: expr('d.[n] == 3') });
        expect(r.ok).toBe(false);
    });

    it('reserves the name terminated (mutant: the name not registered)', () => {
        const p: OlProgram = {
            ...countTo3,
            classes: [{ ...countTo3.classes[0], features: [...countTo3.classes[0].features!, state('s', { kind: 'enum', literals: ['running', 'terminated'] }, "'running'")] }],
        };
        const r = olToSmv(p);
        expect(r.ok ? [] : r.defects.map(d => d.code)).toContain('name-collision');
        expect(olToSmv({ ...p, terminatedWhen: undefined }).ok).toBe(true);
    });

    it('prints it (olPrint; mutant: the line dropped)', () => {
        expect(olPrint(countTo3)).toContain('\nterminated when (c.[n] == 3)\n');
    });
});
