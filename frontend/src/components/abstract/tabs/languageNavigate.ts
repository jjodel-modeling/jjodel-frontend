/**
 * Routing of the language navigator (R-LN-1, R-LN-2, slice S3 of the language navigator discovery, P-2026-12-10-1730).
 * The chip dispatches `JjodelEvents.LANGUAGE_NAVIGATE`; the listener turns its detail into a route here, then opens it.
 *
 * Pure: plain values in, plain values out. No React, no store, nothing from `src/codegen/` (R-GEN-2): the bench executes
 * it. Navigation never writes (Q4 of the S3 report): a creation action opens the place where the artifact is made.
 */
import { languageEntries } from './languageOfTab';
import type { LanguageCreateAction, LanguageEntry, LanguageEntryKind, LanguageInput, TabLanguage } from './languageOfTab';

/** The detail of `JjodelEvents.LANGUAGE_NAVIGATE` (R-LN-1); `beside` added by S3. */
export interface LanguageNavigateDetail {
    readonly metamodelId: string;
    readonly entry: LanguageEntryKind;
    readonly create?: LanguageCreateAction;
    readonly fromTabId?: string;
    /** Open in the group right of the active one, splitting when there is none (Q2); else in the active group. */
    readonly beside?: boolean;
}

/** Where an entry opens. */
export type LanguageRoute =
    | { readonly kind: 'metamodel'; readonly metamodelId: string; readonly beside: boolean }
    | { readonly kind: 'ebnf'; readonly metamodelId: string; readonly beside: boolean }
    | { readonly kind: 'language-text'; readonly metamodelId: string; readonly mode: 'syntax' | 'semantics'; readonly beside: boolean }
    | { readonly kind: 'none'; readonly reason: string };

const ENTRY_KINDS: readonly LanguageEntryKind[] = ['metamodel', 'ebnf', 'syntax', 'semantics'];

const isMetamodel = (o: any): boolean => o?.className === 'DModel' && o.isMetamodel === true;

/**
 * The route of a `jjodel:language-navigate` detail. Unknown or malformed detail, a metamodel the lookup does not know,
 * an entry the language does not list (Syntax of an EBNF-primary language) → none. Semantics opens on its `definedOn`
 * (R-LN-4). `create` does not change the route: every creation action opens where its entry opens.
 */
export function languageRoute(detail: unknown, input: LanguageInput): LanguageRoute {
    if (!detail || typeof detail !== 'object') return { kind: 'none', reason: 'no detail' };
    const d = detail as Partial<LanguageNavigateDetail>;
    if (typeof d.metamodelId !== 'string' || !d.metamodelId) return { kind: 'none', reason: 'no metamodel id' };
    if (!ENTRY_KINDS.includes(d.entry as LanguageEntryKind)) return { kind: 'none', reason: 'unknown entry' };
    if (!isMetamodel(input.lookup[d.metamodelId])) return { kind: 'none', reason: 'not a metamodel' };
    const entry = languageEntries(d.metamodelId, input).find(e => e.kind === d.entry);
    if (!entry) return { kind: 'none', reason: 'entry not in the language' };
    const beside = d.beside === true;
    switch (entry.kind) {
        case 'metamodel': return { kind: 'metamodel', metamodelId: d.metamodelId, beside };
        case 'ebnf': return { kind: 'ebnf', metamodelId: d.metamodelId, beside };
        case 'syntax': return { kind: 'language-text', metamodelId: d.metamodelId, mode: 'syntax', beside };
        case 'semantics': return { kind: 'language-text', metamodelId: entry.definedOn, mode: 'semantics', beside };
    }
}

/** One row of the chip's popover. */
export interface LanguageChipRow {
    readonly entry: LanguageEntry;
    readonly label: 'Metamodel' | 'EBNF' | 'Syntax' | 'Semantics';
    /** «primary» / «derived», or the creation action's label when a derived artifact is missing. */
    readonly state: string;
    /** «on <name>» when `definedOn` is not the language's metamodel (Semantics through `desugaring`). */
    readonly on?: string;
    /** The entry this editor shows (checked, still clickable: it focuses the tab). */
    readonly current: boolean;
}

const LABELS: Readonly<Record<LanguageEntryKind, LanguageChipRow['label']>> = {
    metamodel: 'Metamodel', ebnf: 'EBNF', syntax: 'Syntax', semantics: 'Semantics',
};

const CREATE_LABELS: Readonly<Record<LanguageCreateAction, string>> = {
    'derive-ebnf': 'Derive EBNF', 'new-syntax': 'New syntax', 'new-jjsem': 'New JjSem',
};

/** The rows of the popover, in navigator order. */
export function languageChipRows(language: TabLanguage, current: LanguageEntryKind | null, nameOf: (id: string) => string): readonly LanguageChipRow[] {
    return language.entries.map(entry => ({
        entry,
        label: LABELS[entry.kind],
        // A primary artifact is never derived: an empty primary EBNF (New EBNF) reads «primary», not «Derive EBNF».
        state: entry.role !== 'primary' && !entry.present && entry.create ? CREATE_LABELS[entry.create] : entry.role,
        ...(entry.definedOn !== language.metamodelId ? { on: `on ${nameOf(entry.definedOn)}` } : {}),
        current: entry.kind === current,
    }));
}
