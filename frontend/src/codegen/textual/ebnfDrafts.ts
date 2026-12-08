/**
 * ebnfDrafts: the EBNF tabs whose text is not the last applied one, and what the project save does with them
 * (P-2026-12-08-2230, R-TXT-93, A5; chat review 22:57). Save applies first: a draft that parses is applied, after the
 * R-TXT-94 confirmation when it deletes referenced elements; a draft that does not parse, or whose losses were not
 * confirmed, is stored in the project next to the last applied text (`textEbnfDraft`), so save and reload keep it and
 * the tab stays out of step. The shape of `semanticsDrafts.ts`: a module singleton with no imports of the store or the
 * UI, so the save path and the tests read it without loading the generator.
 */

/** The key of a metamodel's unapplied EBNF draft in its `_state`: absent when the tab is in step. */
export const TEXTUAL_EBNF_DRAFT_KEY = 'textEbnfDraft';

/** The unapplied EBNF draft stored on `metamodelId`, null when none. */
export function storedEbnfDraft(lookup: Readonly<Record<string, any>>, metamodelId: string): string | null {
    const raw = lookup[metamodelId]?._state?.[TEXTUAL_EBNF_DRAFT_KEY];
    return typeof raw === 'string' ? raw : null;
}

/** What an Apply stores: `text`, the new applied text; `draft`, the new draft (null clears it). An absent key is left as is. */
export interface EbnfTextWrite {
    readonly text?: string;
    readonly draft?: string | null;
}

/**
 * What an Apply of `text` stores, given the stored applied text and draft. `complete`: every line ran and every property
 * was set, so `text` is the applied text and a stored draft is cleared. Otherwise `text` is stored as the draft and the
 * applied text stays, so the tab stays out of step (chat decision 23:35, P-2026-12-08-2230). Only what changes is returned.
 */
export function ebnfTextWrite(stored: string | null, storedDraft: string | null, text: string, complete: boolean): EbnfTextWrite {
    const w: { text?: string; draft?: string | null } = {};
    if (complete || text === stored) {
        if (text !== stored) w.text = text;
        if (storedDraft !== null) w.draft = null;
    } else if (text !== storedDraft) w.draft = text;
    return w;
}

/** The part of an Apply plan (openTextualTab.tsx `EbnfPlan`) the save decides on. */
export interface EbnfSavePlan {
    readonly errors: readonly unknown[];
    readonly delta: { readonly issues: readonly string[] } | null;
    readonly lost: readonly unknown[];
}

/**
 * What the project save does with a draft: `apply` it, or `keep` it as a stored draft. Kept when it does not parse, when
 * the script cannot spell it (the delta's issues), or when it deletes referenced elements and `confirmLoss` says no.
 * `confirmLoss` is asked only when there are losses.
 */
export function saveAction(plan: EbnfSavePlan, confirmLoss: () => boolean): 'apply' | 'keep' {
    if (plan.errors.length || !plan.delta || plan.delta.issues.length) return 'keep';
    if (plan.lost.length && !confirmLoss()) return 'keep';
    return 'apply';
}

/** What flushing one tab did. `none`: the text was the applied one (a stale stored draft is cleared). */
export interface EbnfFlush {
    readonly outcome: 'applied' | 'kept' | 'failed' | 'none';
}

/** Flushes one tab's draft as the project save requires. */
export type EbnfFlusher = () => Promise<EbnfFlush>;

/** What `flushEbnfDrafts` did, counted by outcome. */
export interface EbnfFlushResult {
    readonly applied: number;
    readonly kept: number;
    readonly failed: number;
}

/** One token per tab holding a draft (or a stored draft to clear), with its flusher. */
const drafts = new Map<object, EbnfFlusher>();

/** Registers `flush` while `pending`; the function returned unregisters it, once. The tab's effect on `pending`. */
export function trackEbnfDraft(pending: boolean, flush: EbnfFlusher): (() => void) | undefined {
    if (!pending) return undefined;
    const token = {};
    drafts.set(token, flush);
    return () => { drafts.delete(token); };
}

/** Whether a tab holds a draft. */
export const hasAnyEbnfDraft = (): boolean => drafts.size > 0;

/** Flushes every registered draft, one after the other (each Apply is its own undo step). A flusher that throws counts as failed. */
export async function flushEbnfDrafts(): Promise<EbnfFlushResult> {
    let applied = 0, kept = 0, failed = 0;
    for (const flush of [...drafts.values()]) {
        let r: EbnfFlush;
        try { r = await flush(); } catch { r = { outcome: 'failed' }; }
        if (r.outcome === 'applied') applied++;
        else if (r.outcome === 'kept') kept++;
        else if (r.outcome === 'failed') failed++;
    }
    return { applied, kept, failed };
}

/** The save toast's note for `result`, undefined when every draft was applied or there was none. */
export function ebnfSaveNote(result: EbnfFlushResult): string | undefined {
    const notApplied = result.kept + result.failed;
    if (!notApplied) return undefined;
    return `${notApplied} EBNF draft${notApplied === 1 ? ' was' : 's were'} saved without being applied: the metamodel stays as last applied.`;
}
