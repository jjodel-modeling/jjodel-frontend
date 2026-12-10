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

// ---------------------------------------------------------------------------------------------------------------------
// Outputs (S4, P-2026-12-10-1731, R-GEN-45): the derivations of a language, out of the Simulation pill and the Code pill.
// The chip dispatches `JjodelEvents.LANGUAGE_OUTPUT`; the listener turns its detail into a route here, then runs it.
// ---------------------------------------------------------------------------------------------------------------------

/** An output of the language: a generator's tab, or the nuXmv export of a model's operational semantics. */
export type LanguageOutputKind = 'generator' | 'export-smv';

/** The detail of `JjodelEvents.LANGUAGE_OUTPUT` (S4). */
export interface LanguageOutputDetail {
    readonly metamodelId: string;
    readonly output: LanguageOutputKind;
    /** `generator` only: the generator to open (`default` when the metamodel stores none). */
    readonly generatorId?: string;
    /** The model of the tab the chip sits in: the generator tab opens on it; `export-smv` exports it. */
    readonly modelId?: string;
    readonly fromTabId?: string;
}

/** What the output rows read, plain values the chip collects. */
export interface LanguageOutputInput {
    /** The language's generators (`codegen/setting.ts` `generatorEntries`); `null` when code generation is not shown (off, Basic, consumer mode, R-GEN-23). */
    readonly generators: readonly { readonly id: string; readonly name: string }[] | null;
    /** The language's simulation profile has shape `opsem` (R-SIM-152). */
    readonly opsem: boolean;
    /** The language's metamodel stores a JjSem text (`textSemantics`). */
    readonly jjsem: boolean;
    /** The model of the tab, null on a metamodel or EBNF tab. */
    readonly modelId: string | null;
}

/** One row of the chip's Output group. */
export interface LanguageOutputRow {
    readonly key: string;
    readonly detail: LanguageOutputDetail;
    readonly label: string;
    readonly state: string;
    /** Why the row is off, shown in its title; absent when it can run (R-LN-7: never hidden, disabled with the reason). */
    readonly disabled?: string;
}

/** `codegen/engine/generatorCodec.ts` `DEFAULT_GENERATOR_ID`, copied (R-GEN-2), as `codegen/setting.ts` does. */
const DEFAULT_GENERATOR = 'default';

/** Why «Export to nuXmv…» is off on a tab without a model. */
export const EXPORT_NEEDS_MODEL = 'Export to nuXmv exports a model: open a model of the language.';
/** Why «Export to nuXmv…» is off when the language has no JjSem text. */
export const EXPORT_NEEDS_SEMANTICS = 'The language has no semantics: open Semantics in the language menu.';

/**
 * The Output group (S4): one row per generator, the default one when the metamodel stores none (the Code pill opened
 * it); then «Export to nuXmv…» when the profile is opsem, disabled with its reason without a model or without JjSem.
 */
export function languageOutputRows(metamodelId: string, input: LanguageOutputInput, fromTabId?: string): readonly LanguageOutputRow[] {
    const rows: LanguageOutputRow[] = [];
    const base = { metamodelId, ...(input.modelId ? { modelId: input.modelId } : {}), ...(fromTabId ? { fromTabId } : {}) };
    if (input.generators) {
        const generators = input.generators.length > 0 ? input.generators : [{ id: DEFAULT_GENERATOR, name: 'Default' }];
        for (const g of generators) {
            rows.push({ key: `generator:${g.id}`, detail: { ...base, output: 'generator', generatorId: g.id }, label: g.name, state: 'generator' });
        }
    }
    if (input.opsem) {
        const disabled = !input.modelId ? EXPORT_NEEDS_MODEL : !input.jjsem ? EXPORT_NEEDS_SEMANTICS : undefined;
        rows.push({ key: 'export-smv', detail: { ...base, output: 'export-smv' }, label: 'Export to nuXmv…', state: 'nuXmv', ...(disabled ? { disabled } : {}) });
    }
    return rows;
}

/** What an output detail runs. */
export type LanguageOutputRoute =
    | { readonly kind: 'generator'; readonly metamodelId: string; readonly metamodelName: string; readonly generatorId: string; readonly modelId?: string }
    | { readonly kind: 'export-smv'; readonly modelId: string }
    | { readonly kind: 'none'; readonly reason: string };

/**
 * The route of a `jjodel:language-output` detail. Malformed detail, a metamodel the lookup does not know → none.
 * `export-smv` needs a model of that metamodel (`instanceof`); a generator opens on the model when it is one.
 */
export function languageOutputRoute(detail: unknown, lookup: LanguageInput['lookup']): LanguageOutputRoute {
    if (!detail || typeof detail !== 'object') return { kind: 'none', reason: 'no detail' };
    const d = detail as Partial<LanguageOutputDetail>;
    if (typeof d.metamodelId !== 'string' || !d.metamodelId) return { kind: 'none', reason: 'no metamodel id' };
    const mm = lookup[d.metamodelId];
    if (!isMetamodel(mm)) return { kind: 'none', reason: 'not a metamodel' };
    const model = typeof d.modelId === 'string' && d.modelId && lookup[d.modelId]?.className === 'DModel'
        && lookup[d.modelId].instanceof === d.metamodelId ? d.modelId : undefined;
    switch (d.output) {
        case 'generator':
            return {
                kind: 'generator', metamodelId: d.metamodelId, metamodelName: typeof mm.name === 'string' ? mm.name : d.metamodelId,
                generatorId: typeof d.generatorId === 'string' && d.generatorId ? d.generatorId : DEFAULT_GENERATOR,
                ...(model ? { modelId: model } : {}),
            };
        case 'export-smv':
            return model ? { kind: 'export-smv', modelId: model } : { kind: 'none', reason: 'no model of the language' };
        default:
            return { kind: 'none', reason: 'unknown output' };
    }
}
