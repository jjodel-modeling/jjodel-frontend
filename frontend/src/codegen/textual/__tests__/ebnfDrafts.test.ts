/**
 * ebnfDrafts (P-2026-12-08-2230, R-TXT-93, A5): what the project save does with an unapplied EBNF draft. A draft that
 * parses is applied (after the loss confirmation when it deletes referenced elements); one that does not parse, or
 * whose losses are refused, is kept as a stored draft. The run on a real project is the probe of the lane.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { ebnfSaveNote, ebnfTextWrite, flushEbnfDrafts, hasAnyEbnfDraft, saveAction, storedEbnfDraft, trackEbnfDraft, TEXTUAL_EBNF_DRAFT_KEY } from '../ebnfDrafts';
import type { EbnfFlush } from '../ebnfDrafts';

const clean = { errors: [], delta: { issues: [] }, lost: [] };
const untracks: Array<() => void> = [];
afterEach(() => { while (untracks.length) untracks.pop()!(); });
const track = (pending: boolean, outcome: EbnfFlush['outcome'] | 'throw') => {
    const u = trackEbnfDraft(pending, async () => { if (outcome === 'throw') throw new Error('x'); return { outcome }; });
    if (u) untracks.push(u);
    return u;
};

describe('saveAction', () => {
    it('applies a draft that parses and loses nothing, without asking', () => {
        let asked = 0;
        expect(saveAction(clean, () => { asked++; return false; })).toBe('apply');
        expect(asked).toBe(0);
    });
    it('keeps a draft that does not parse (mutant: errors ignored)', () => {
        expect(saveAction({ ...clean, errors: [{}], delta: null }, () => true)).toBe('keep');
    });
    it('keeps a draft the script cannot spell (mutant: issues ignored)', () => {
        expect(saveAction({ ...clean, delta: { issues: ['x'] } }, () => true)).toBe('keep');
    });
    it('asks on losses: applies when confirmed, keeps when refused', () => {
        const lossy = { ...clean, lost: [{}] };
        expect(saveAction(lossy, () => true)).toBe('apply');
        expect(saveAction(lossy, () => false)).toBe('keep');
    });
});

describe('the draft registry', () => {
    it('registers only a pending tab, and unregisters once', () => {
        expect(track(false, 'applied')).toBeUndefined();
        expect(hasAnyEbnfDraft()).toBe(false);
        const u = track(true, 'applied')!;
        expect(hasAnyEbnfDraft()).toBe(true);
        u(); u();
        expect(hasAnyEbnfDraft()).toBe(false);
    });
    it('flushes every draft and counts the outcomes; a flusher that throws is a failure', async () => {
        track(true, 'applied'); track(true, 'kept'); track(true, 'none'); track(true, 'throw');
        expect(await flushEbnfDrafts()).toEqual({ applied: 1, kept: 1, failed: 1 });
    });
    it('notes the drafts saved without being applied, none when all applied', () => {
        expect(ebnfSaveNote({ applied: 2, kept: 0, failed: 0 })).toBeUndefined();
        expect(ebnfSaveNote({ applied: 0, kept: 1, failed: 0 })).toMatch(/^1 EBNF draft was saved without being applied/);
        expect(ebnfSaveNote({ applied: 0, kept: 1, failed: 1 })).toMatch(/^2 EBNF drafts were/);
    });
});

describe('storedEbnfDraft', () => {
    it('reads the draft key only when it holds a string', () => {
        expect(storedEbnfDraft({ m: { _state: { [TEXTUAL_EBNF_DRAFT_KEY]: 'A ::= ;' } } }, 'm')).toBe('A ::= ;');
        expect(storedEbnfDraft({ m: { _state: { textEbnf: 'A ::= ;' } } }, 'm')).toBeNull();
        expect(storedEbnfDraft({}, 'm')).toBeNull();
    });
});

describe('ebnfTextWrite', () => {
    it('a complete Apply stores the text as applied and clears a stored draft', () => {
        expect(ebnfTextWrite('A', 'B', 'B', true)).toEqual({ text: 'B', draft: null });
        expect(ebnfTextWrite('A', null, 'B', true)).toEqual({ text: 'B' });
    });
    it('an Apply with a failed line keeps the text as the draft, the applied text untouched (mutant: complete ignored)', () => {
        expect(ebnfTextWrite('A', null, 'B', false)).toEqual({ draft: 'B' });
        expect(ebnfTextWrite('A', 'C', 'B', false)).toEqual({ draft: 'B' });
    });
    it('writes nothing that is already stored', () => {
        expect(ebnfTextWrite('A', null, 'A', true)).toEqual({});
        expect(ebnfTextWrite('A', 'B', 'B', false)).toEqual({});
        expect(ebnfTextWrite('A', 'B', 'A', false)).toEqual({ draft: null });
    });
});
