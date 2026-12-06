/**
 * The unsaved Semantics drafts (P-2026-12-06-0002, fix 1) and «Edit semantics…» of «Simulation roles» (fix 3).
 *
 * `trackSemanticsDraft` is the body of the Semantics editor's effect on `[metamodelId, dirty]` (TextualTab.tsx): React
 * runs the previous cleanup before the next body and on unmount, which the lifecycle below replays. Save and Discard
 * both make the draft equal the stored text, so both reach the registry as `dirty` going false.
 */

import { afterEach, describe, expect, it } from 'vitest';
import {
    flushSemanticsDrafts, hasAnySemanticsDraft, hasUnsavedSemantics, markSemanticsDraft, semanticsSaveNote, semanticsUnloadPrompt,
    trackSemanticsDraft,
} from '../semanticsDrafts';
import { editSemantics } from '../simBridge';

/** One mounted editor: the effect's body and cleanup, as React runs them. */
function editor(metamodelId: string | undefined, dirty: boolean) {
    let cleanup = trackSemanticsDraft(metamodelId, dirty);
    return {
        rerender(nextId: string | undefined, nextDirty: boolean): void {
            cleanup?.();
            cleanup = trackSemanticsDraft(nextId, nextDirty);
        },
        unmount(): void {
            cleanup?.();
            cleanup = undefined;
        },
    };
}

const open: Array<{ unmount(): void }> = [];
function mount(metamodelId: string | undefined, dirty: boolean) {
    const e = editor(metamodelId, dirty);
    open.push(e);
    return e;
}

afterEach(() => {
    for (const e of open.splice(0)) e.unmount();
});

describe('the registry of unsaved Semantics drafts', () => {
    it('a clean editor marks nothing; a dirty one marks its metamodel only (mutant: marked whatever dirty)', () => {
        mount('MM', false);
        expect(hasUnsavedSemantics('MM')).toBe(false);
        const e = mount('MM2', false);
        e.rerender('MM2', true);
        expect(hasUnsavedSemantics('MM2')).toBe(true);
        expect(hasUnsavedSemantics('MM')).toBe(false);
    });

    it('Save clears the mark: the draft equals the stored text (mutant: the cleanup does not unmark)', () => {
        const e = mount('MM', true);
        expect(hasUnsavedSemantics('MM')).toBe(true);
        e.rerender('MM', false);
        expect(hasUnsavedSemantics('MM')).toBe(false);
    });

    it('Discard clears the mark, and a new edit sets it again', () => {
        const e = mount('MM', true);
        e.rerender('MM', false);
        expect(hasUnsavedSemantics('MM')).toBe(false);
        e.rerender('MM', true);
        expect(hasUnsavedSemantics('MM')).toBe(true);
    });

    it('unmount clears the mark of a dirty editor', () => {
        const e = mount('MM', true);
        e.unmount();
        expect(hasUnsavedSemantics('MM')).toBe(false);
    });

    it('two editors of one metamodel: the clean one does not clear the dirty one (mutant: a boolean per metamodel)', () => {
        const a = mount('MM', true);
        const b = mount('MM', true);
        b.rerender('MM', false);
        expect(hasUnsavedSemantics('MM')).toBe(true);
        a.unmount();
        expect(hasUnsavedSemantics('MM')).toBe(false);
    });

    it('an editor that moves to another metamodel takes its mark with it', () => {
        const e = mount('MM', true);
        e.rerender('MM2', true);
        expect(hasUnsavedSemantics('MM')).toBe(false);
        expect(hasUnsavedSemantics('MM2')).toBe(true);
    });

    it('no metamodel id marks nothing and reads false; a release twice is harmless', () => {
        expect(trackSemanticsDraft(undefined, true)).toBeUndefined();
        expect(hasUnsavedSemantics(null)).toBe(false);
        expect(hasUnsavedSemantics(undefined)).toBe(false);
        const release = markSemanticsDraft('MM');
        const other = markSemanticsDraft('MM');
        release();
        release();
        expect(hasUnsavedSemantics('MM')).toBe(true);
        other();
        expect(hasUnsavedSemantics('MM')).toBe(false);
    });
});

describe('the project save flushes the drafts (P-2026-12-06-2335, fix 1)', () => {
    /** A dirty editor whose Save is recorded; `errors` is what its lint finds on the text. */
    function dirtyEditor(metamodelId: string, errors: number, log: string[]) {
        const release = trackSemanticsDraft(metamodelId, true, () => { log.push(metamodelId); return { errors }; })!;
        open.push({ unmount: release });
        return release;
    }

    it('every dirty editor is saved once, and the count says so (mutant: flush skipped)', () => {
        const log: string[] = [];
        dirtyEditor('MM', 0, log);
        dirtyEditor('MM2', 0, log);
        expect(flushSemanticsDrafts()).toEqual({ saved: 2, errors: 0 });
        expect(log.sort()).toEqual(['MM', 'MM2']);
    });

    it('a clean editor is not saved: its flusher is not registered (mutant: registered whatever dirty)', () => {
        const log: string[] = [];
        const clean = trackSemanticsDraft('MM', false, () => { log.push('MM'); return { errors: 0 }; });
        expect(clean).toBeUndefined();
        expect(flushSemanticsDrafts()).toEqual({ saved: 0, errors: 0 });
        expect(log).toEqual([]);
    });

    it('a draft with lint errors is saved anyway, and its errors are summed (mutant: errors dropped)', () => {
        const log: string[] = [];
        dirtyEditor('MM', 2, log);
        dirtyEditor('MM2', 1, log);
        expect(flushSemanticsDrafts()).toEqual({ saved: 2, errors: 3 });
        expect(log).toHaveLength(2);
    });

    it('a flusher that throws does not stop the others nor the project save', () => {
        const log: string[] = [];
        const release = trackSemanticsDraft('MM', true, () => { throw new Error('boom'); })!;
        open.push({ unmount: release });
        dirtyEditor('MM2', 0, log);
        expect(flushSemanticsDrafts()).toEqual({ saved: 1, errors: 0 });
        expect(log).toEqual(['MM2']);
    });

    it('a mark without a flusher still counts as a draft but is not saved', () => {
        const release = markSemanticsDraft('MM');
        open.push({ unmount: release });
        expect(hasAnySemanticsDraft()).toBe(true);
        expect(flushSemanticsDrafts()).toEqual({ saved: 0, errors: 0 });
    });

    it('the toast note names the errors, and is absent without them (mutant: a note on a clean save)', () => {
        expect(semanticsSaveNote({ saved: 1, errors: 0 })).toBeUndefined();
        expect(semanticsSaveNote({ saved: 0, errors: 0 })).toBeUndefined();
        expect(semanticsSaveNote({ saved: 1, errors: 1 })).toBe('The semantics was saved with 1 error: fix it in the Semantics mode.');
        expect(semanticsSaveNote({ saved: 2, errors: 3 })).toBe('The semantics was saved with 3 errors: fix them in the Semantics mode.');
    });
});

describe('the page unload asks while a draft is unsaved (fix 3)', () => {
    function unloadEvent() {
        const e = { prevented: false, returnValue: undefined as unknown, preventDefault() { this.prevented = true; } };
        return e;
    }

    it('no draft: no prompt (mutant: always prompts)', () => {
        const e = unloadEvent();
        expect(semanticsUnloadPrompt(e, false)).toBe(false);
        expect(e.prevented).toBe(false);
        expect(hasAnySemanticsDraft()).toBe(false);
    });

    it('a dirty draft: the prompt, preventDefault and returnValue as the browsers want', () => {
        mount('MM', true);
        const e = unloadEvent();
        expect(semanticsUnloadPrompt(e, false)).toBe(true);
        expect(e.prevented).toBe(true);
        expect(e.returnValue).toBe('');
    });

    it('the bypass of a programmatic navigation wins (mutant: bypass ignored)', () => {
        mount('MM', true);
        const e = unloadEvent();
        expect(semanticsUnloadPrompt(e, true)).toBe(false);
        expect(e.prevented).toBe(false);
    });

    it('the draft saved or discarded: no prompt any more', () => {
        const ed = mount('MM', true);
        ed.rerender('MM', false);
        expect(semanticsUnloadPrompt(unloadEvent(), false)).toBe(false);
    });
});

describe('«Edit semantics…» (editSemantics)', () => {
    function steps(pending: boolean, applies: boolean) {
        const log: string[] = [];
        editSemantics(pending, () => { log.push('apply'); return applies; }, () => log.push('open'), () => log.push('close'));
        return log;
    }

    it('nothing to apply: opens the Semantics mode, then closes the modal (mutant: no close)', () => {
        expect(steps(false, true)).toEqual(['open', 'close']);
    });

    it('unapplied changes: applies them first, then opens and closes (mutant: open before apply)', () => {
        expect(steps(true, true)).toEqual(['apply', 'open', 'close']);
    });

    it('Apply refused: the modal stays with its reason, nothing opens (mutant: close whatever apply says)', () => {
        expect(steps(true, false)).toEqual(['apply']);
    });
});
