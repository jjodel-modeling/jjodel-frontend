/**
 * D4 in the panel (lane L6b, P-2026-12-05-0615; report docs/discovery/discovery_2026-12-05_opsem_d4_panel.md): nuXmv's
 * counterexample of Tiny's `gcd` without initial values, loaded against the live OL run as a scenario, replayed from
 * its initial values up to the lasso; the `.smv` the menu downloads; a malformed trace reported, never thrown; an OL
 * run's recording keeps its initial values; the timeline's loop marker.
 *
 * The modules the panel loads behind the codegen flag are handed in directly, as in simOlRun.test.ts.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { compileOpsem } from '../../../../model/opsem/opsemCompile';
import { tiny, tinyFile } from '../../../../model/opsem/__tests__/tinyFixture';
import { olNucleus } from '../../../../model/objectLayer/olNucleus';
import { exportOlSmv } from '../../../../model/objectLayer/olSmvExport';
import type { ScenarioInput, ScenarioRecord } from '../../../../model/simulation/scenarioCodec';
import { olRunProgram, olSmvFile, pressStep, startRun } from '../simBridge';
import type { InputLabel, OlRunDeps, RunStart } from '../simBridge';
import { getSimRun, simClear, simReset } from '../simRunState';
import type { SimRun } from '../simRunState';
import { olRunOf, TEXTUAL_SEMANTICS_KEY } from '../simOlRuns';
import { counterexampleScenarioName, recordScenario, replayScenario, scenarioFromCounterexample } from '../simScenarios';
import { SimTimelineRow, timelineLoopLeft } from '../SimTimeline';

const FIXTURE = join(__dirname, '../../../../model/objectLayer/__tests__/fixtures/counterexample/gcd_free.cex.txt');
const PROPERTY = 'F (gcd_pc = done & gcd_a = gcd_b)';
const SEMANTICS = tinyFile('tiny.opsem');

const lookup: Record<string, any> = {
    MM: { id: 'MM', className: 'DModel', name: 'Tiny', _state: { simProfile: 'operationalSemantics', [TEXTUAL_SEMANTICS_KEY]: SEMANTICS } },
    M: { id: 'M', className: 'DModel', name: 'gcd', instanceof: 'MM' },
};

function depsOf(program: string): OlRunDeps {
    const { mm, parse } = tiny();
    const objects = parse(program);
    return { compile: compileOpsem, textInput: () => ({ metamodel: mm, objects }), nucleus: olNucleus };
}

const DEPS = depsOf(tinyFile('gcd_free.tiny'));
const build = (): Record<string, any> => ({});
const label: InputLabel = e => (e === null ? 'ε' : e);

function started(r: RunStart): SimRun {
    if (r.kind !== 'started') throw new Error(`refused: ${r.reason}`);
    return r.run;
}

/** The panel's Reset for an OL run: the recorded initials to the chooser, else seed `seed`'s draws. */
const resetWith = (seed: number) => (initial?: readonly ScenarioInput[]): string | null => {
    const r = startRun(lookup, 'M', 'MM', 'P', build, seed, { deps: DEPS, ...(initial ? { initials: initial } : {}) });
    if (r.kind === 'refused') return r.reason;
    simReset('M', r.run);
    return null;
};

/** The name table of the run's `.smv`, as the panel takes it before opening the dialog. */
function namesOfRun() {
    const p = olRunProgram(lookup, 'M', 'MM', 'P', build, DEPS);
    if (!p.ok) throw new Error(p.reason);
    const r = exportOlSmv(p.program);
    if (!r.ok) throw new Error('no smv');
    return r.names;
}

/** A live gcd_free run, seeded so its draws are not the counterexample's values. */
function liveRun(seed = 5): SimRun {
    expect(resetWith(seed)()).toBeNull();
    return getSimRun('M')!;
}

const attrs = (run: SimRun): Record<string, unknown> => {
    const object = olRunOf(run.net)!.trace.object.name;
    return Object.fromEntries([...(run.config.state.attrs.get(object) ?? new Map())]);
};

afterEach(() => simClear('M'));

describe('«Load counterexample…»: the gcd_free trace on the live run', () => {
    it('converts to a scenario named after the refuted property, with the three free values and the lasso at 0 (mutant: the name from «Counterexample n» always)', () => {
        const run = liveRun();
        const r = scenarioFromCounterexample(readFileSync(FIXTURE, 'utf8'), olRunOf(run.net)!, run.net.modelId, namesOfRun(), []);
        if (!r.ok) throw new Error(r.message);
        expect(r.scenario.name).toBe(PROPERTY);
        expect(r.scenario.initial).toEqual([{ element: 'gcd', attr: 'a', value: 1 }, { element: 'gcd', attr: 'b', value: 0 }, { element: 'gcd', attr: 'even', value: false }]);
        expect(r.scenario.loop).toBe(0);
        expect(r.scenario.steps.map(s => s.kind)).toEqual(['fired', 'fired', 'fired']);
        for (const s of r.scenario.steps) expect(olRunOf(run.net)!.nucleus.instances.has(s.selector!)).toBe(true);
    });

    it('replays from its initial values, not from a draw, and follows its steps back to the lasso (mutant: replayScenario calls reset() without the initial)', () => {
        const run = liveRun();
        const r = scenarioFromCounterexample(readFileSync(FIXTURE, 'utf8'), olRunOf(run.net)!, run.net.modelId, namesOfRun(), []);
        if (!r.ok) throw new Error(r.message);
        // Seed 5 draws other values: a replay that drew would start elsewhere and diverge.
        expect(olRunOf(run.net)!.initial).not.toEqual(r.scenario.initial);
        const replayed = replayScenario('M', r.scenario, lookup, label, resetWith(5));
        expect(replayed.outcome).toEqual({ kind: 'passed', steps: 3 });
        const after = getSimRun('M')!;
        expect(olRunOf(after.net)!.initial).toEqual(r.scenario.initial);
        expect(after.trace).toHaveLength(3);
        // The lasso: the configuration after the last step is the one at `loop` (step 0, the initial values).
        expect(attrs(after)).toMatchObject({ a: 1, b: 0, even: false });
        const fresh = started(startRun(lookup, 'M', 'MM', 'P', build, 9, { deps: DEPS, initials: r.scenario.initial }));
        expect(attrs(after)).toEqual(attrs(fresh));
    });

    it('a malformed trace is a message, never a throw: empty, no state block, a name the run does not know (mutant: no empty-paste check)', () => {
        const run = liveRun();
        const ol = olRunOf(run.net)!;
        const names = namesOfRun();
        const load = (text: string) => scenarioFromCounterexample(text, ol, run.net.modelId, names, []);
        expect(load('  \n')).toEqual({ ok: false, message: expect.stringContaining('Paste') });
        expect(load('-- specification F x is false\nnot a trace')).toEqual({ ok: false, message: expect.stringContaining('No trace') });
        const stranger = readFileSync(FIXTURE, 'utf8').replace('sel = gcd_r2_t8', 'sel = gcd_r9_t8');
        expect(load(stranger)).toEqual({ ok: false, message: expect.stringContaining('gcd_r9_t8 is no operation instance') });
        // A trace with a state but no value for a free variable: the program is not the one exported.
        expect(load('  -> State: 1.1 <-\n    gcd_pc = s_t8\n')).toEqual({ ok: false, message: expect.stringContaining('no value for gcd.a') });
    });

    it('names: the property, then « 2»; without one the first free «Counterexample n» (mutants: no dedup, n from 0)', () => {
        expect(counterexampleScenarioName(PROPERTY, [])).toBe(PROPERTY);
        expect(counterexampleScenarioName(PROPERTY, [PROPERTY, `${PROPERTY} 2`])).toBe(`${PROPERTY} 3`);
        expect(counterexampleScenarioName(null, ['Counterexample 1'])).toBe('Counterexample 2');
        expect(counterexampleScenarioName('  ', [])).toBe('Counterexample 1');
    });
});

describe('«Export to nuXmv…»: the file the menu downloads', () => {
    it('is exportOlSmv\'s text for the run\'s program, as `<model>.smv` (mutant: olSmvFile writes the plain back end text)', () => {
        const direct = (() => {
            const { mm, parse } = tiny();
            const c = compileOpsem(SEMANTICS, mm, parse(tinyFile('gcd_free.tiny')));
            const r = exportOlSmv(c.program!);
            if (!r.ok) throw new Error('no smv');
            return r.smv;
        })();
        const p = olRunProgram(lookup, 'M', 'MM', 'P', build, DEPS);
        if (!p.ok) throw new Error(p.reason);
        const file = olSmvFile('gcd', exportOlSmv(p.program));
        expect(file).toEqual({ ok: true, fileName: 'gcd.smv', text: direct });
        expect(olSmvFile('my model/1', exportOlSmv(p.program))).toMatchObject({ ok: true, fileName: 'my_model_1.smv' });
        expect(olSmvFile('', exportOlSmv(p.program))).toMatchObject({ fileName: 'model.smv' });
        expect(olSmvFile('gcd', { ok: false, defects: [{ message: 'sync has no selector' } as any] })).toEqual({ ok: false, message: 'Export to nuXmv refused: sync has no selector.' });
    });

    it('refuses without a semantics, with the run\'s reason', () => {
        const bare = { ...lookup, MM: { ...lookup.MM, _state: { simProfile: 'operationalSemantics' } } };
        expect(olRunProgram(bare, 'M', 'MM', 'P', build, DEPS)).toEqual({ ok: false, reason: expect.stringContaining('no semantics') });
    });
});

describe('a recorded OL scenario keeps the run\'s initial values', () => {
    it('recordScenario carries `initial`, and its replay under another seed passes (mutant: recordScenario drops `initial`)', () => {
        const run = liveRun(11);
        pressStep('M', lookup);
        const rec = recordScenario(getSimRun('M'));
        if (rec.kind !== 'ok') throw new Error(rec.why);
        expect(rec.initial).toEqual(olRunOf(run.net)!.initial);
        expect(rec.initial!.length).toBe(3);
        const scenario: ScenarioRecord = { name: 's', steps: rec.steps, initial: rec.initial };
        expect(replayScenario('M', scenario, lookup, label, resetWith(12)).outcome).toEqual({ kind: 'passed', steps: rec.steps.length });
    });
});

describe('the timeline\'s loop marker', () => {
    const row = (loop: number | null | undefined) => renderToStaticMarkup(createElement(SimTimelineRow, {
        modelId: 'M', live: 3, viewed: null, onGrab: () => undefined, onContinue: () => undefined, loop,
    }));

    it('marks the loop step at its thumb stop, only within 0..live (mutant: the marker drawn for any loop)', () => {
        expect(timelineLoopLeft(0, 3)).toBe('calc(6px + (100% - 12px) * 0)');
        expect(timelineLoopLeft(3, 3)).toBe('calc(6px + (100% - 12px) * 1)');
        expect(row(0)).toContain('aria-label="Loop starts at step 0"');
        expect(row(0)).toContain('sim-timeline__track');
        expect(row(4)).not.toContain('sim-timeline__loop');
        expect(row(null)).not.toContain('sim-timeline__track');
        expect(row(undefined)).toBe(row(null));
    });
});
