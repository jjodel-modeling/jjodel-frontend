/**
 * OL-Core halts A1 `haltWhen` and A2 `haltUnless` (R-OL-11), and the halting places of Petri front end C
 * (S5, R-SIM-149), P-2026-12-04-1535. Each test name says which mutation kills it; the bench is in the commit
 * message. The nuXmv verdicts quoted here were measured with nuXmv 2.2.0 in the lane and are not rerun.
 */

import { describe, expect, it } from 'vitest';
import { simulate } from '../../../codegen/oracle/oracle';
import { compileModelRun } from '../../../codegen/target/js/access';
import type { ModelRun } from '../../../codegen/target/js/access';
import { loadExample, recordOf } from '../../../codegen/oracle/__tests__/exampleFixture';
import { compiledNetToSmv, fromCompiledNet } from '../fromCompiledNet';
import { olPrint } from '../olPrint';
import { olToSmv } from '../olToSmv';
import type { OlProgram } from '../olTypes';
import { elementBaseName } from '../smvNames';
import { act, expr, range, state } from './fixtures/olFixture';

/** A counter: `inc` below 3, `reset` at 3. */
export const counter: OlProgram = {
    name: 'counter',
    classes: [{
        name: 'C',
        features: [state('n', range(0, 3))],
        operations: [
            { name: 'inc', pre: expr('self.[n] < 3'), body: [act('self.[n] := self.[n] + 1')] },
            { name: 'reset', pre: expr('self.[n] == 3'), body: [act('self.[n] := 0')] },
        ],
    }],
    objects: [{ name: 'c', class: 'C', values: [{ feature: 'n', expr: expr('0') }] }],
};

const withInc = (p: OlProgram, extra: Partial<NonNullable<OlProgram['classes'][number]['operations']>[number]>): OlProgram => ({
    ...p,
    classes: p.classes.map(c => ({ ...c, operations: c.operations!.map(o => (o.name === 'inc' ? { ...o, ...extra } : o)) })),
});

/** A1: `inc` halts when it fires from n = 2. nuXmv: INVARSPEC !halted false, both modes, halted after inc, inc, inc. */
export const counterHaltWhen = withInc(counter, { haltWhen: expr('self.[n] == 2') });
/** A2: a step halts when n = 2 after it. nuXmv: INVARSPEC !halted false, both modes, halted after inc, inc. */
export const counterHaltUnless: OlProgram = { ...counter, haltUnless: [expr('c.[n] != 2')] };

function smv(p: OlProgram): string {
    const r = olToSmv(p);
    if (!r.ok) throw new Error(r.defects.map(d => `${d.code}: ${d.message}`).join('\n'));
    return r.smv;
}

describe('A1 haltWhen (R-OL-11)', () => {
    it('Interleave: joins the halting condition of the instance (mutant: haltWhen not pushed)', () => {
        const text = smv(counterHaltWhen);
        expect(text).toContain('  halt_c_inc := !((c_n + 1) in 0..3) | (c_n = 2);');
        expect(text).toContain('next(c_n) = (halt_c_inc ? c_n : (c_n + 1))');
        expect(text).not.toContain('halt_c_reset');
    });

    it('Sync: conjoined with the enabledness in halting (mutant: haltWhen not pushed)', () => {
        const text = smv({ ...counterHaltWhen, stepMode: 'sync' });
        expect(text).toContain('  halting := (en_c_inc & !((c_n + 1) in 0..3)) | (en_c_inc & (c_n = 2));');
    });

    it('halt: true still dominates a haltWhen (mutant: the flag no longer replaces the list)', () => {
        expect(smv(withInc(counterHaltWhen, { halt: true }))).toContain('  halt_c_inc := TRUE;');
    });

    it('refuses a haltWhen on an extending contribution (mutant: the extension check reads halt only)', () => {
        const p: OlProgram = {
            name: 'ext',
            classes: [
                { name: 'A', features: [state('n', range(0, 3))], operations: [{ name: 'op', body: [act('self.[n] := 1')] }] },
                { name: 'B', supers: ['A'], operations: [{ name: 'op', pre: expr('true'), body: [], haltWhen: expr('self.[n] == 1') }] },
            ],
            objects: [{ name: 'b', class: 'B', values: [{ feature: 'n', expr: expr('0') }] }],
        };
        const r = olToSmv(p);
        expect(r.ok ? [] : r.defects.map(d => d.code)).toContain('halt-extension');
    });
});

describe('A2 haltUnless (R-OL-11)', () => {
    it('Interleave: the predicate on the branch post values (mutant: no substitution; mutant: no negation)', () => {
        const text = smv(counterHaltUnless);
        expect(text).toContain('  halt_c_inc := !((c_n + 1) in 0..3) | !((c_n + 1) != 2);');
        expect(text).toContain('  halt_c_reset := !(0 != 2);');
        // The idle branch is never checked.
        expect(text).toContain('    sel = idle :\n      (halted | !any_enabled)\n      & next(halted) = halted');
    });

    it('Interleave: an unwritten variable keeps its name, a guarded write its guard', () => {
        const p: OlProgram = { ...counterHaltUnless, haltUnless: [expr('c.[n] != 2'), expr('c.[n] >= 0')] };
        expect(smv(p)).toContain('  halt_c_reset := !(0 != 2) | !(0 >= 0);');
    });

    it('Sync: the predicate on the case of next values, gated by an enabledness (mutant: no substitution; mutant: no gate)', () => {
        const text = smv({ ...counterHaltUnless, stepMode: 'sync' });
        expect(text).toContain(
            '  halting := (en_c_inc & !((c_n + 1) in 0..3)) | ((en_c_inc | en_c_reset) & !((case en_c_inc : (c_n + 1); en_c_reset : 0; TRUE : c_n; esac) != 2));',
        );
        expect(text).toContain('  next(halted) := halted | halting;');
    });

    it('leaves a program without A1 or A2 as it was', () => {
        expect(smv({ ...counter, haltUnless: [] })).toBe(smv(counter));
    });

    it('prints both forms (olPrint)', () => {
        const text = olPrint(withInc(counterHaltUnless, { haltWhen: expr('self.[n] == 2') }));
        expect(text).toContain('    halt when (self.[n] == 2)');
        expect(text).toContain('halt unless (c.[n] != 2)');
    });
});

// ── S5: the halting places of front end C (R-SIM-149) ───────────────────────

function turnstile(halting: readonly string[]): ModelRun {
    const ex = loadExample('turnstile');
    const r = compileModelRun(ex.lookup, 'M', recordOf(ex.lookup, 'M'));
    if (r.kind !== 'ok') throw new Error(r.reason);
    const run = r.run;
    const ids = halting.map(n => [...run.net.places].find(p => elementBaseName(run.snapshot, p) === n)!);
    return { ...run, net: { ...run.net, halting: new Set(ids) } };
}

function turnstileSmv(halting: readonly string[]): string {
    const r = compiledNetToSmv(turnstile(halting));
    if (!r.ok) throw new Error(r.defects.map(d => d.message).join('\n'));
    return r.smv;
}

const transition = (run: ModelRun, name: string) => run.net.transitions.find(t => elementBaseName(run.snapshot, t.id) === name)!;

describe('S5: a post-marking that marks a halting place halts (R-SIM-149)', () => {
    it('tokens + δ > 0 per halting place: true when δ > 0, tokens > -δ otherwise (mutant: δ sign flipped; mutant: δ ignored)', () => {
        const text = turnstileSmv(['unlocked']);
        expect(text).toContain('  halt_tp_fire := !((locked_tokens - 1) in 0..1) | !((unlocked_tokens + 1) in 0..1) | TRUE;');
        expect(text).toContain('  halt_tu_fire := !((unlocked_tokens - 1) in 0..1) | !((locked_tokens + 1) in 0..1) | (unlocked_tokens > 1);');
        expect(text).toContain('| (unlocked_tokens > 0);');
    });

    it('a disjunction over the halting places, with a comment (mutant: only the first place)', () => {
        const text = turnstileSmv(['unlocked', 'off']);
        expect(text).toContain('  halt_tc_fire := !((locked_tokens - 1 + 1) in 0..1) | !((demoESM_coins + 1) in 0..3) | ((unlocked_tokens > 0) | (off_tokens > 0));');
        expect(text).toContain('  -- halts when the post-marking marks a halting place (R-SIM-149): unlocked, off\n  en_tc_fire :=');
    });

    it('no role, no haltWhen: the program is the one without S5', () => {
        const run = turnstile([]);
        const r = fromCompiledNet(run);
        expect(r.ok && r.program.classes.flatMap(c => c.operations ?? []).some(o => o.haltWhen !== undefined)).toBe(false);
    });

    it("parity: nuXmv's counterexample to INVARSPEC !halted replays on the simulator, halting at the same step", () => {
        // nuXmv 2.2.0 on turnstileSmv(['unlocked']): `-- invariant !halted is false`, inputs
        // (tc_fire, coin), (tc_fire, coin), (tp_fire, push), halted = TRUE in state 1.4.
        const run = turnstile(['unlocked']);
        const tc = transition(run, 'tc');
        const tp = transition(run, 'tp');
        const steps = [
            { kind: 'fired' as const, selector: tc.id, event: tc.triggers[0] },
            { kind: 'fired' as const, selector: tc.id, event: tc.triggers[0] },
            { kind: 'halted' as const, selector: tp.id, event: tp.triggers[0] },
        ];
        const sim = simulate(run, { name: 'parity', steps });
        expect(sim.failure).toBeNull();
        // Control: without the role the third step fires.
        const plain = simulate(turnstile([]), { name: 'control', steps });
        expect(plain.failure?.message).toBe("the simulator's step 3 is fired, the scenario recorded halted");
    });
});
