/**
 * semanticsDrafts — the Semantics editors that hold unsaved changes, by metamodel id (P-2026-12-06-0002, fix 1;
 * report docs/discovery/discovery_2026-12-05_opsem_semantics_save.md §5, §7).
 *
 * The text of the Semantics mode is a draft until its own Save writes it to the metamodel; Reset reads the stored text
 * only. Written by the Semantics editor (TextualTab.tsx), read by the refusal of an OL run (simBridge.ts) so it can say
 * the text exists but is not saved. A plain module singleton with no imports: the panel reads it without loading any
 * module of the generator (R-GEN-2).
 *
 * P-2026-12-06-2335 (report docs/discovery/discovery_2026-12-06_semantics_project_save.md): a dirty editor also
 * registers how to save its draft, so the project save flushes every draft first (`flushSemanticsDrafts`), and the page
 * unload asks while one is unsaved (`semanticsUnloadPrompt`).
 */

/** What saving one draft did: the lint errors of the text it stored (saved anyway, it is text). */
export interface SemanticsFlush {
    readonly errors: number;
}

/** Saves one editor's draft exactly as its own Save does. */
export type SemanticsFlusher = () => SemanticsFlush;

/** What `flushSemanticsDrafts` did: the drafts it saved and their lint errors, summed. */
export interface SemanticsFlushResult {
    readonly saved: number;
    readonly errors: number;
}

/** Per metamodel, one token per editor whose draft differs from the stored text, with its flusher when it has one. */
const drafts = new Map<string, Map<object, SemanticsFlusher | undefined>>();

/** Marks an unsaved draft of `metamodelId`; the function returned unmarks it, once. */
export function markSemanticsDraft(metamodelId: string, flush?: SemanticsFlusher): () => void {
    const token = {};
    let set = drafts.get(metamodelId);
    if (!set) drafts.set(metamodelId, set = new Map());
    set.set(token, flush);
    return () => {
        const s = drafts.get(metamodelId);
        if (!s) return;
        s.delete(token);
        if (s.size === 0) drafts.delete(metamodelId);
    };
}

/**
 * The Semantics editor's effect on `[metamodelId, dirty]`: marks while the draft is dirty, and its cleanup unmarks,
 * so Save and Discard (draft equal to the stored text again) and unmount all clear the mark. `flush` saves the draft.
 */
export function trackSemanticsDraft(metamodelId: string | undefined, dirty: boolean, flush?: SemanticsFlusher): (() => void) | undefined {
    return metamodelId && dirty ? markSemanticsDraft(metamodelId, flush) : undefined;
}

/** Some open Semantics editor of `metamodelId` holds unsaved changes. */
export function hasUnsavedSemantics(metamodelId: string | null | undefined): boolean {
    return !!metamodelId && (drafts.get(metamodelId)?.size ?? 0) > 0;
}

/** Some open Semantics editor, of any metamodel, holds unsaved changes. */
export function hasAnySemanticsDraft(): boolean {
    return drafts.size > 0;
}

/**
 * The project save, before it serializes: saves every unsaved draft as the editor's Save does. A draft with lint errors
 * is saved anyway; a flusher that throws is skipped, so nothing here ever blocks the project save.
 */
export function flushSemanticsDrafts(): SemanticsFlushResult {
    let saved = 0;
    let errors = 0;
    const flushers: SemanticsFlusher[] = [];
    drafts.forEach(set => set.forEach(f => { if (f) flushers.push(f); }));
    for (const flush of flushers) {
        try {
            errors += flush().errors;
            saved += 1;
        } catch {
            // The draft stays unsaved and marked; the project save goes on.
        }
    }
    return { saved, errors };
}

/** The body of the «Project Saved!» toast after a flush; undefined when no saved draft had errors. */
export function semanticsSaveNote(result: SemanticsFlushResult): string | undefined {
    if (result.errors <= 0) return undefined;
    return result.errors === 1
        ? 'The semantics was saved with 1 error: fix it in the Semantics mode.'
        : `The semantics was saved with ${result.errors} errors: fix them in the Semantics mode.`;
}

/**
 * The `beforeunload` of a dirty Semantics editor: the browser's prompt while any draft is unsaved, unless the app is
 * navigating on purpose (`bypass`, `U.shouldBypassBeforeUnload`). True when it asked.
 */
export function semanticsUnloadPrompt(e: { preventDefault(): void; returnValue?: unknown }, bypass: boolean): boolean {
    if (bypass || !hasAnySemanticsDraft()) return false;
    e.preventDefault();
    e.returnValue = '';
    return true;
}
