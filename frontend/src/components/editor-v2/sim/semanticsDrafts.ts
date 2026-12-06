/**
 * semanticsDrafts — the Semantics editors that hold unsaved changes, by metamodel id (P-2026-12-06-0002, fix 1;
 * report docs/discovery/discovery_2026-12-05_opsem_semantics_save.md §5, §7).
 *
 * The text of the Semantics mode is a draft until its own Save writes it to the metamodel; Reset reads the stored text
 * only. Written by the Semantics editor (TextualTab.tsx), read by the refusal of an OL run (simBridge.ts) so it can say
 * the text exists but is not saved. A plain module singleton with no imports: the panel reads it without loading any
 * module of the generator (R-GEN-2).
 */

/** Per metamodel, one token per editor whose draft differs from the stored text. */
const drafts = new Map<string, Set<object>>();

/** Marks an unsaved draft of `metamodelId`; the function returned unmarks it, once. */
export function markSemanticsDraft(metamodelId: string): () => void {
    const token = {};
    let set = drafts.get(metamodelId);
    if (!set) drafts.set(metamodelId, set = new Set());
    set.add(token);
    return () => {
        const s = drafts.get(metamodelId);
        if (!s) return;
        s.delete(token);
        if (s.size === 0) drafts.delete(metamodelId);
    };
}

/**
 * The Semantics editor's effect on `[metamodelId, dirty]`: marks while the draft is dirty, and its cleanup unmarks,
 * so Save and Discard (draft equal to the stored text again) and unmount all clear the mark.
 */
export function trackSemanticsDraft(metamodelId: string | undefined, dirty: boolean): (() => void) | undefined {
    return metamodelId && dirty ? markSemanticsDraft(metamodelId) : undefined;
}

/** Some open Semantics editor of `metamodelId` holds unsaved changes. */
export function hasUnsavedSemantics(metamodelId: string | null | undefined): boolean {
    return !!metamodelId && (drafts.get(metamodelId)?.size ?? 0) > 0;
}
