/**
 * Lane L4 (P-2026-12-05-0343): the lint of the Semantics mode and its gate. `opsemProblems` locates every finding of
 * `lintOpsem` on a range; the mode shows only where Syntax shows. The metamodel is the Tiny fixture of the opsem core.
 * Mutations each test kills are in its name; the bench is in the commit body.
 */

import { describe, it, expect, vi } from 'vitest';

// The tab's module imports the app at load, as in outline.test.ts: only its pure functions are read here.
vi.mock('@monaco-editor/react', () => ({ default: () => null }));
vi.mock('../../../jjscript', () => ({ buildEvalContext: () => ({}) }));
vi.mock('../../../components/editor-v2/sim/simBridge', () => ({ evalContextFor: () => ({}) }));
vi.mock('../../../components/abstract/DockManager', () => ({ default: { closeTab: () => true } }));

import { tiny, tinyFile } from '../../../model/opsem/__tests__/tinyFixture';
import { opsemMarkers, opsemNamedRange, opsemProblemCounts, opsemProblemRange, opsemProblems } from '../ui/opsemMonaco';
import { shownModes } from '../ui/TextualTab';

const TINY = tinyFile('tiny.opsem');

describe('opsemProblems, the lint of the Semantics mode', () => {
    it('the fixture semantics of Tiny lints with no error', () => {
        expect(opsemProblems(TINY, tiny().mm).filter(p => p.severity === 'error')).toEqual([]);
    });

    it('an unknown class is one error on the class name, end exclusive (mutants: no end derived; the end one past the name; the start column shifted)', () => {
        const text = TINY.replace('control Stmt\n', 'control Stmtx\n');
        const line = text.split('\n').findIndex(l => l === 'control Stmtx') + 1;
        const errors = opsemProblems(text, tiny().mm).filter(p => p.severity === 'error');
        expect(errors.map(p => [p.code, p.startLine, p.startCol, p.endLine, p.endCol])).toEqual([['unknown-class', line, 9, line, 14]]);
        expect(text.split('\n')[line - 1].slice(errors[0].startCol - 1, errors[0].endCol - 1)).toBe('Stmtx');
    });

    it('a syntax error is located too, and an empty text is no finding (mutant: the empty-text guard dropped)', () => {
        const ps = opsemProblems('control Stmt\nrule', tiny().mm);
        expect(ps.length).toBeGreaterThan(0);
        expect(ps.every(p => p.startLine >= 1 && p.endCol > p.startCol)).toBe(true);
        expect(opsemProblems('  \n', tiny().mm)).toEqual([]);
    });

    it('a range off a non-identifier is one character, clamped to the text (mutants: the clamp dropped; a zero-width range)', () => {
        expect(opsemProblemRange(['a := b'], 1, 3)).toEqual({ line: 1, startCol: 3, endCol: 4 });
        expect(opsemProblemRange(['abc'], 9, 99)).toEqual({ line: 1, startCol: 4, endCol: 5 });
    });

    it('a quoted name is found as a whole word from the located column, else the located token (mutants: substring match; search from the line start)', () => {
        expect(opsemNamedRange(['eval Lt = eval(lefty) + left'], 1, 11, "no feature 'left' in Lt")).toEqual({ line: 1, startCol: 25, endCol: 29 });
        expect(opsemNamedRange(['x left y'], 1, 3, "'x' is no binder")).toEqual({ line: 1, startCol: 3, endCol: 7 });
        expect(opsemNamedRange(['eval A = b.[v]'], 1, 10, "no state 'v' declared")).toEqual({ line: 1, startCol: 13, endCol: 14 });
    });

    it('the head counts errors and warnings in the singular and the plural (mutant: warnings counted as errors)', () => {
        const e = { code: 'x', message: 'm', startLine: 1, startCol: 1, endLine: 1, endCol: 2 };
        expect(opsemProblemCounts([])).toBe('0 errors, 0 warnings');
        expect(opsemProblemCounts([{ ...e, severity: 'error' }, { ...e, severity: 'warning' }, { ...e, severity: 'warning' }])).toBe('1 error, 2 warnings');
    });

    it('an error is a red marker, a warning an amber one (mutant: one severity for both)', () => {
        const monaco = { MarkerSeverity: { Error: 8, Warning: 4 } } as any;
        const e = { code: 'x', message: 'm', startLine: 1, startCol: 1, endLine: 1, endCol: 2 };
        expect(opsemMarkers(monaco, [{ ...e, severity: 'error' }, { ...e, severity: 'warning' }]).map(m => m.severity)).toEqual([8, 4]);
    });
});

describe('shownModes, the gate of the Semantics mode', () => {
    it('hidden where Syntax is hidden, even with the semantics access (mutant: Semantics gated on its own access only)', () => {
        expect(shownModes(false, true)).toEqual(['ebnf']);
    });

    it('shown with Syntax when both can be written, hidden without its access (mutant: the mode never shown; always shown)', () => {
        expect(shownModes(true, true)).toEqual(['ebnf', 'syntax', 'semantics']);
        expect(shownModes(true, false)).toEqual(['ebnf', 'syntax']);
    });
});
