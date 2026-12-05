/**
 * Lane L5 (P-2026-12-05-0522): an operational-semantics run on the Text tab. `simRunMarks` turns the carried spans and
 * the run's marks (simOlRuns.ts `olTextMarks`) into the offsets the tab paints: the current statement's line, and each
 * variable's value after its declaration. The mutation each test kills is in its name; the bench is in the commit body.
 */

import { describe, it, expect, vi } from 'vitest';

vi.mock('@monaco-editor/react', () => ({ default: () => null }));
vi.mock('../../../jjscript', () => ({ buildEvalContext: () => ({}) }));
vi.mock('../../../components/editor-v2/sim/simBridge', () => ({ evalContextFor: () => ({}) }));
vi.mock('../../../components/abstract/DockManager', () => ({ default: { closeTab: () => true } }));

import { simRunMarks } from '../ui/TextualTab';
import type { OlTextMarks } from '../../../components/editor-v2/sim/simOlRuns';

const TEXT = [
    'program gcd {',
    '  var a : 0..15 = 12',
    '  var b : 0..15 = 8',
    '  while {',
    '    { !(a == b) }',
    '  }',
    '}',
].join('\n');

const at = (needle: string): number => TEXT.indexOf(needle);
// The spans as the printer carries them: a declaration up to its newline included, the while over its body.
const SPANS = [
    { id: 'P', start: 0, end: TEXT.length },
    { id: 'A', start: at('var a'), end: at('  var b') },
    { id: 'B', start: at('var b'), end: at('  while') },
    { id: 'W', start: at('while'), end: at('  }\n}') + 3 },
];

const marks = (current: string | null, a: number, aChanged: boolean): OlTextMarks => ({
    current,
    values: [
        { id: 'A', attr: 'a', value: a, changed: aChanged },
        { id: 'B', attr: 'b', value: 8, changed: false },
    ],
});

describe('simRunMarks: an OL run on the text', () => {
    it('the current statement is marked at the start of its span, not over its body (mutant: the span end used)', () => {
        const current = simRunMarks(TEXT, SPANS, marks('W', 12, false)).filter(m => m.kind === 'current');
        expect(current).toEqual([{ kind: 'current', at: at('while') }]);
    });

    it('each value sits after its declaration, trailing newline off, labelled `= v` (mutants: the trailing blanks kept; the label without `=`)', () => {
        const values = simRunMarks(TEXT, SPANS, marks('W', 12, false)).filter(m => m.kind === 'value');
        expect(values.map(v => [TEXT.slice(0, v.at).split('\n').pop(), v.label])).toEqual([
            ['  var a : 0..15 = 12', '= 12'],
            ['  var b : 0..15 = 8', '= 8'],
        ]);
    });

    it('a step that wrote a moves its label and emphasizes it, b stays plain (mutant: changed read from another variable)', () => {
        const values = simRunMarks(TEXT, SPANS, marks('W', 4, true)).filter(m => m.kind === 'value');
        expect(values.map(v => [v.label, v.changed])).toEqual([['= 4', true], ['= 8', false]]);
    });

    it('at done no line is marked; an id no span carries paints nothing (mutant: a missing span painted at offset 0)', () => {
        expect(simRunMarks(TEXT, SPANS, marks(null, 4, false)).some(m => m.kind === 'current')).toBe(false);
        expect(simRunMarks(TEXT, SPANS, marks('X', 4, false)).some(m => m.kind === 'current')).toBe(false);
        expect(simRunMarks(TEXT, SPANS.filter(s => s.id !== 'B'), marks('W', 4, false)).filter(m => m.kind === 'value')).toHaveLength(1);
    });

    it('a variable with no value yet reads as a dash', () => {
        const m: OlTextMarks = { current: null, values: [{ id: 'A', attr: 'a', value: null, changed: false }] };
        expect(simRunMarks(TEXT, SPANS, m)[0].label).toBe('= —');
    });
});
