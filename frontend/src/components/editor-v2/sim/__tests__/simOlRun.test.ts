/**
 * The operational-semantics run in the panel (lane L2, P-2026-12-05-0426): Reset on a Tiny model compiles the
 * metamodel's semantics and starts the OL nucleus; the bridge's readers dispatch through `simOlRuns.ts`.
 * The modules the panel loads behind the codegen flag are handed in directly; the model's objects come from the
 * Tiny fixture, as `textInputOf` would read them from the store.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { compileOpsem } from '../../../../model/opsem/opsemCompile';
import { olNucleus } from '../../../../model/objectLayer/olNucleus';
import { tiny, tinyFile } from '../../../../model/opsem/__tests__/tinyFixture';
import { candidateLabel, olFreeInitials, pressStep, runSignature, runStatus, startRun } from '../simBridge';
import type { OlRunDeps, RunStart } from '../simBridge';
import { getSimOlText, getSimRun, getSimShown, isSimOlCurrent, simClear, simReset, simSetView, simStepBack } from '../simRunState';
import type { SimRun } from '../simRunState';
import { olAtChips, olInitialRows, olRunOf, olValueText, olWatchRows, TEXTUAL_SEMANTICS_KEY } from '../simOlRuns';
import { markSemanticsDraft } from '../semanticsDrafts';

const SEMANTICS = tinyFile('tiny.opsem');

function lookupOf(semantics: string | undefined): Record<string, any> {
    return {
        MM: { id: 'MM', className: 'DModel', name: 'Tiny', _state: { simProfile: 'operationalSemantics', ...(semantics === undefined ? {} : { [TEXTUAL_SEMANTICS_KEY]: semantics }) } },
        M: { id: 'M', className: 'DModel', name: 'gcd', instanceof: 'MM' },
    };
}

function depsOf(program: string): OlRunDeps {
    const { mm, parse } = tiny();
    const objects = parse(program);
    return { compile: compileOpsem, textInput: () => ({ metamodel: mm, objects }), nucleus: olNucleus };
}

const build = (): Record<string, any> => ({});

function started(r: RunStart): SimRun {
    if (r.kind !== 'started') throw new Error(`refused: ${r.reason}`);
    return r.run;
}

const valueOf = (run: SimRun, attr: string): unknown => run.config.state.attrs.get(olRunOf(run.net)!.trace.object.name)?.get(attr);

afterEach(() => simClear('M'));

describe('Reset on an Operational semantics model (startOlRun)', () => {
    it('gcd reaches Terminated with a = b = 4 after 7 steps, At reads done (R-OL-21; mutant: runStatus without the OL branch reads Deadlock)', () => {
        const lookup = lookupOf(SEMANTICS);
        const run = started(startRun(lookup, 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) }));
        simReset('M', run);
        expect(runStatus(run)).toBe('Running');
        const text = olRunOf(run.net)!;
        expect(olAtChips(text, run.config.state).map(c => c.text)).toEqual(['while #1']);
        let steps = 0;
        while (runStatus(getSimRun('M')!) === 'Running' && steps < 100) {
            expect(pressStep('M', lookup).outcome?.kind).toBe('fired');
            steps++;
        }
        const end = getSimRun('M')!;
        expect(runStatus(end)).toBe('Terminated');
        // while, if, set a := 4, while, if, set b := 4, while to done.
        expect(steps).toBe(7);
        expect(valueOf(end, 'a')).toBe(4);
        expect(valueOf(end, 'b')).toBe(4);
        expect(olAtChips(text, end.config.state).map(c => c.text)).toEqual(['done']);
        // The Watch rows: the variables, never pc.
        expect(olWatchRows(text, end.config.state, null, null).map(r => `${r.name}=${String(r.value)}`).slice(0, 2)).toEqual(['a=4', 'b=4']);
        expect(olWatchRows(text, end.config.state, null, null).some(r => r.attr === 'pc')).toBe(false);
    });

    it('the inspector names pc as the At chip does, other rows keep their value (P-2026-12-06-2336; mutants: no pc test, no element test, the literal back)', () => {
        const run = started(startRun(lookupOf(SEMANTICS), 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) }));
        simReset('M', run);
        const text = olRunOf(run.net)!;
        const object = text.trace.object.name;
        const pc = valueOf(run, 'pc') as string;
        expect(pc).toMatch(/^s_/);
        expect(olValueText(text, object, 'pc', pc)).toBe(olAtChips(text, run.config.state)[0].text);
        expect(olValueText(text, object, 'pc', pc)).toBe('while #1');
        expect(olValueText(text, object, 'a', 12)).toBeNull();
        expect(olValueText(text, object, 'a', pc)).toBeNull();
        expect(olValueText(text, 'other', 'pc', pc)).toBeNull();
        expect(olValueText(text, object, 'pc', null)).toBeNull();
        expect(olValueText(undefined, object, 'pc', pc)).toBeNull();
        const done = [...text.trace.positions].find(([, id]) => id === null)![0];
        expect(olValueText(text, object, 'pc', done)).toBe('done');
    });

    it('the choice list and «Last step» name a transition by its position and rule (mutant: candidateLabel without the OL branch returns the raw id)', () => {
        const run = started(startRun(lookupOf(SEMANTICS), 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) }));
        const first = olRunOf(run.net)!.nucleus.candidates(run.config, run.guards).candidates[0].transition;
        expect(candidateLabel(run.net, first, {})).toMatch(/^while #1: rule \d+$/);
    });

    it('a broken semantics refuses Reset with the count of its errors (mutant: the count read from the warnings)', () => {
        const broken = `${SEMANTICS}\nattr ???\n`;
        const { mm, parse } = tiny();
        const errors = compileOpsem(broken, mm, parse(tinyFile('gcd.tiny'))).diagnostics.filter(d => d.severity === 'error').length;
        expect(errors).toBeGreaterThan(0);
        const r = startRun(lookupOf(broken), 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) });
        expect(r).toEqual({ kind: 'refused', reason: `The semantics has ${errors} error${errors === 1 ? '' : 's'}: open the Semantics mode.` });
    });

    it('a metamodel without semantics text refuses Reset', () => {
        const r = startRun(lookupOf(undefined), 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) });
        expect(r).toEqual({ kind: 'refused', reason: 'The metamodel has no semantics: open the Semantics mode.' });
    });

    it('no stored semantics and an unsaved draft of that metamodel: the refusal names the draft (P-2026-12-06-0002; mutant: the registry not read)', () => {
        const release = markSemanticsDraft('MM');
        try {
            for (const stored of [undefined, '', '  \n']) {
                const r = startRun(lookupOf(stored), 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) });
                expect(r).toEqual({ kind: 'refused', reason: 'The semantics has unsaved changes: save it in the Semantics mode (Save, or Cmd+S in the editor).' });
            }
        } finally {
            release();
        }
        // The draft saved or dropped: the plain refusal again.
        const r = startRun(lookupOf(undefined), 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) });
        expect(r).toEqual({ kind: 'refused', reason: 'The metamodel has no semantics: open the Semantics mode.' });
    });

    it('an unsaved draft of another metamodel leaves the plain refusal (mutant: any draft counts)', () => {
        const release = markSemanticsDraft('OTHER');
        try {
            const r = startRun(lookupOf(undefined), 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) });
            expect(r).toEqual({ kind: 'refused', reason: 'The metamodel has no semantics: open the Semantics mode.' });
        } finally {
            release();
        }
    });

    it('a stored semantics runs whatever the draft (the stored text is what Reset reads)', () => {
        const release = markSemanticsDraft('MM');
        try {
            expect(startRun(lookupOf(SEMANTICS), 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) }).kind).toBe('started');
        } finally {
            release();
        }
    });

    it('free initials under Random: two seeds draw different values, kept with the run as step 0 and consumed from the stream (D3a; mutant: drawn with a fixed seed)', () => {
        const deps = depsOf(tinyFile('gcd_free.tiny'));
        const one = started(startRun(lookupOf(SEMANTICS), 'M', 'MM', 'P', build, 1, { deps }));
        const two = started(startRun(lookupOf(SEMANTICS), 'M', 'MM', 'P', build, 2, { deps }));
        const values = (run: SimRun) => olRunOf(run.net)!.initial.map(v => `${v.attr}=${String(v.value)}`);
        expect(values(one).map(v => v.split('=')[0])).toEqual(['a', 'b', 'even']);
        expect(values(one)).not.toEqual(values(two));
        expect(one.draws).toBe(3);
        // The values recorded are σ0's.
        for (const v of olRunOf(one.net)!.initial) expect(valueOf(one, v.attr)).toBe(v.value);
        // Same seed, same values: the draw is the seed's.
        expect(values(started(startRun(lookupOf(SEMANTICS), 'M', 'MM', 'P', build, 1, { deps })))).toEqual(values(one));
    });

    it('free initials under Ask: the dialog rows, then the values given are σ0 and nothing is drawn (mutant: given values ignored)', () => {
        const deps = depsOf(tinyFile('gcd_free.tiny'));
        const free = olFreeInitials(lookupOf(SEMANTICS), 'M', 'MM', 'P', build, deps);
        const rows = olInitialRows(free);
        expect(rows.map(r => `${r.label}:${r.domain.kind}`)).toEqual(['a:range', 'b:range', 'even:boolean']);
        const initials = [
            { element: rows[0].element, attr: rows[0].attr, value: 9 },
            { element: rows[1].element, attr: rows[1].attr, value: 6 },
            { element: rows[2].element, attr: rows[2].attr, value: false },
        ];
        const run = started(startRun(lookupOf(SEMANTICS), 'M', 'MM', 'P', build, 1, { deps, initials }));
        expect([valueOf(run, 'a'), valueOf(run, 'b'), valueOf(run, 'even')]).toEqual([9, 6, false]);
        expect(run.draws).toBe(0);
        expect(olRunOf(run.net)!.initial).toEqual(initials);
        // gcd itself has only `even` free.
        expect(olFreeInitials(lookupOf(SEMANTICS), 'M', 'MM', 'P', build, depsOf(tinyFile('gcd.tiny'))).map(v => v.attribute)).toEqual(['even']);
    });

    it('step back restores the previous position and values (R-SIM-138 on an OL run)', () => {
        const lookup = lookupOf(SEMANTICS);
        const run = started(startRun(lookup, 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) }));
        simReset('M', run);
        const text = olRunOf(run.net)!;
        const snap = (r: SimRun) => [olAtChips(text, r.config.state)[0]?.text, valueOf(r, 'a'), valueOf(r, 'b')];
        for (let i = 0; i < 3; i++) pressStep('M', lookup);
        const at3 = snap(getSimRun('M')!);
        pressStep('M', lookup);
        expect(snap(getSimRun('M')!)).not.toEqual(at3);
        expect(simStepBack('M')).toBe(true);
        expect(snap(getSimRun('M')!)).toEqual(at3);
        expect(getSimRun('M')!.trace).toHaveLength(3);
    });

    it('an edit of the semantics text changes the run signature; another profile ignores the key', () => {
        const a = runSignature(lookupOf(SEMANTICS), 'M', 'MM');
        expect(runSignature(lookupOf(`${SEMANTICS}\n`), 'M', 'MM')).not.toBe(a);
        const petri = (text: string) => {
            const l = lookupOf(text);
            l.MM._state.simProfile = 'stateMachine';
            return runSignature(l, 'M', 'MM');
        };
        expect(petri(SEMANTICS)).toBe(petri(`${SEMANTICS}\n`));
    });
});

describe('lane L5 (P-2026-12-05-0522): the OL run on the text and on the canvas', () => {
    const begin = () => {
        const lookup = lookupOf(SEMANTICS);
        const run = started(startRun(lookup, 'M', 'MM', 'P', build, 7, { deps: depsOf(tinyFile('gcd.tiny')) }));
        simReset('M', run);
        return { lookup, text: olRunOf(run.net)! };
    };
    const vals = () => getSimOlText('M')!.values.map(v => `${v.attr}=${String(v.value)}${v.changed ? '*' : ''}`).slice(0, 2);

    it('at Reset: the first while, a = 12 and b = 8 unchanged; the canvas lights that object only (mutant: current read as the pc literal)', () => {
        const { text } = begin();
        const marks = getSimOlText('M')!;
        expect(marks.current).not.toBeNull();
        expect(text.classOf.get(marks.current!)?.toLowerCase()).toBe('while');
        expect(vals()).toEqual(['a=12', 'b=8']);
        // The variables are named by their declarations' M1 objects, as the text's spans are.
        expect(marks.values.map(v => v.id)).toEqual([...text.trace.vars.values()].map(v => v.id));
        expect(isSimOlCurrent(marks.current!)).toBe(true);
        expect(isSimOlCurrent(marks.values[0].id)).toBe(false);
    });

    it('a step that writes a marks it changed, the next one does not; step back brings both marks back (mutants: changed against σ0; the cache kept per run)', () => {
        const { lookup } = begin();
        for (let i = 0; i < 3; i++) pressStep('M', lookup);
        const at3 = getSimOlText('M')!.current;
        expect(vals()).toEqual(['a=4*', 'b=8']);
        pressStep('M', lookup);
        expect(vals()).toEqual(['a=4', 'b=8']);
        expect(getSimOlText('M')!.current).not.toBe(at3);
        expect(simStepBack('M')).toBe(true);
        expect(getSimOlText('M')!.current).toBe(at3);
        expect(vals()).toEqual(['a=4*', 'b=8']);
        expect(isSimOlCurrent(at3!)).toBe(true);
    });

    it('the slider: a viewed step shows its marks while the run stays live (mutant: getSimOlText reads the live run)', () => {
        const { lookup } = begin();
        const reset = getSimOlText('M')!.current;
        for (let i = 0; i < 3; i++) pressStep('M', lookup);
        simSetView('M', 0);
        expect(getSimShown('M')!.record).not.toBe(getSimRun('M'));
        expect(getSimShown('M')!.before).toBeNull();
        expect(getSimOlText('M')!.current).toBe(reset);
        expect(vals()).toEqual(['a=12', 'b=8']);
        simSetView('M', null);
        expect(getSimShown('M')!.record).toBe(getSimRun('M'));
        expect(vals()).toEqual(['a=4*', 'b=8']);
    });

    it('at done no statement is current and no node is lit; without a run there are no marks', () => {
        const { lookup, text } = begin();
        let steps = 0;
        while (runStatus(getSimRun('M')!) === 'Running' && steps++ < 100) pressStep('M', lookup);
        expect(getSimOlText('M')!.current).toBeNull();
        for (const id of text.trace.positions.values()) if (id !== null) expect(isSimOlCurrent(id)).toBe(false);
        simClear('M');
        expect(getSimOlText('M')).toBeNull();
        expect(getSimShown('M')).toBeNull();
    });
});
