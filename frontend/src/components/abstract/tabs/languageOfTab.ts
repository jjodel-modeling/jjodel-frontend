/**
 * The language of a tab and the four entries of its navigator (R-LN-1, slice S1 of the language navigator discovery,
 * P-2026-12-10-1500). A language is its metamodel: every artifact is a key of that metamodel's `_state` bag
 * (`textSyntax`, `textEbnf` / `textEbnfDraft`, `textSemantics`, `simProfile` / `simEnabled`), and a model reaches it
 * through `instanceof`. No language record exists (R-LN-6).
 *
 * Pure: plain values in, plain values out. No React, no store, nothing from `src/codegen/` (R-GEN-2): the bench
 * executes it and the eager left bar imports it. The keys and tab-id spellings owned by `codegen/` and by
 * `sim/simRoleStatus.ts` are copied here and pinned by the tests where their owners import in the bench.
 */
import { modelOfTabId } from './modelTabId';
import { TEXTUAL_SYNTAX_KEY } from '../../editor-v2/dataManagerOption';
import { TEXTUAL_SEMANTICS_KEY } from '../../editor-v2/sim/simOlRuns';

/** R-TXT-80: the language's primary artifact, `metamodel` when the record does not say `ebnf`. */
export type LanguagePrimary = 'metamodel' | 'ebnf';
/** R-LN-1: the entries, in navigator order. */
export type LanguageEntryKind = 'metamodel' | 'ebnf' | 'syntax' | 'semantics';
/** The creation action of a missing artifact (R-LN-1). */
export type LanguageCreateAction = 'derive-ebnf' | 'new-syntax' | 'new-jjsem';

export interface LanguageEntry {
    readonly kind: LanguageEntryKind;
    readonly present: boolean;
    /** `primary` on exactly one entry, the R-TXT-80 artifact (Metamodel or EBNF); every other entry is `derived`. */
    readonly role: 'primary' | 'derived';
    /** The metamodel the artifact belongs to; Semantics: the MM2 of the record's `desugaring` when it resolves (R-LN-4), else the language's. */
    readonly definedOn: string;
    /** Only when `present` is false. */
    readonly create?: LanguageCreateAction;
    /** Semantics only: which of its two parts exist on `definedOn`, the JjSem text and the simulation roles (STC). */
    readonly parts?: { readonly jjsem: boolean; readonly roles: boolean };
}

export interface TabLanguage {
    readonly metamodelId: string;
    /** The model of an M1 tab (canvas or Text), null on a metamodel or EBNF tab. */
    readonly modelId: string | null;
    readonly primary: LanguagePrimary;
    /** Metamodel, EBNF, Syntax, Semantics; Syntax omitted when the EBNF is primary (R-LN-1). */
    readonly entries: readonly LanguageEntry[];
}

/** Plain values only: the D-layer `idlookup` and the project's JjTL transformations (`DProject.transformations`). */
export interface LanguageInput {
    readonly lookup: Readonly<Record<string, any>>;
    readonly transformations?: readonly { readonly id: string; readonly targetMetamodelId?: string }[];
}

/** `codegen/textual/ebnfDelta.ts` `TEXTUAL_EBNF_KEY`. */
const EBNF_KEY = 'textEbnf';
/** `codegen/textual/ebnfDrafts.ts` `TEXTUAL_EBNF_DRAFT_KEY`. */
const EBNF_DRAFT_KEY = 'textEbnfDraft';
/** `sim/simRoleStatus.ts` `PROFILE_KEY`. */
const SIM_PROFILE_KEY = 'simProfile';
/** `sim/simRoleStatus.ts` `SIM_ENABLED_KEY`. */
const SIM_ENABLED_KEY = 'simEnabled';
/** `codegen/textual/ui/openTextualTab.tsx`: `TEXTUAL_TAB_PREFIX`, `ebnfTabId`, `newTextualTabId`. */
const TEXT_TAB_PREFIX = 'txt_';
const EBNF_TAB_PREFIX = `${TEXT_TAB_PREFIX}ebnf_`;
const NEW_TEXT_TAB_PREFIX = `${TEXT_TAB_PREFIX}new_`;

/** The stored syntax record as a plain version-1 object, or null (the rule of `syntaxRecord.ts` `decodeSyntax`). */
function syntaxRecordOf(stored: unknown): Record<string, unknown> | null {
    if (typeof stored !== 'string') return null;
    let r: unknown;
    try {
        r = JSON.parse(stored);
    } catch {
        return null;
    }
    if (!r || typeof r !== 'object' || Array.isArray(r) || (r as any).v !== 1) return null;
    return r as Record<string, unknown>;
}

/** The one decoder of `primary` (R-LN-6): `ebnf` only for a readable version-1 record that says so. */
export function syntaxPrimaryOf(stored: unknown): LanguagePrimary {
    return syntaxRecordOf(stored)?.primary === 'ebnf' ? 'ebnf' : 'metamodel';
}

const nonBlank = (v: unknown): boolean => typeof v === 'string' && v.trim() !== '';

const isMetamodel = (o: any): boolean => o?.className === 'DModel' && o.isMetamodel === true;

/**
 * Tab id to language: `txt_ebnf_<mm>` and `txt_new_<mm>` name the metamodel, `txt_<model>` a model; any other id goes
 * through `modelOfTabId` (canvas tabs, `<id>~tab<N>`). A metamodel is its own language, a model reaches it by
 * `instanceof`. Null for any other tab, and for an id the lookup does not know.
 */
export function languageTabTarget(tabId: string, lookup: LanguageInput['lookup']): { readonly metamodelId: string; readonly modelId: string | null } | null {
    if (tabId.startsWith(EBNF_TAB_PREFIX) || tabId.startsWith(NEW_TEXT_TAB_PREFIX)) {
        const metamodelId = tabId.slice(tabId.startsWith(EBNF_TAB_PREFIX) ? EBNF_TAB_PREFIX.length : NEW_TEXT_TAB_PREFIX.length);
        return isMetamodel(lookup[metamodelId]) ? { metamodelId, modelId: null } : null;
    }
    const id = tabId.startsWith(TEXT_TAB_PREFIX) ? tabId.slice(TEXT_TAB_PREFIX.length) : modelOfTabId(tabId);
    const o = lookup[id];
    if (o?.className !== 'DModel') return null;
    if (o.isMetamodel === true) return { metamodelId: id, modelId: null };
    const metamodelId = typeof o.instanceof === 'string' ? o.instanceof : null;
    return metamodelId && isMetamodel(lookup[metamodelId]) ? { metamodelId, modelId: id } : null;
}

/** The metamodel the semantics is defined on: the target of the `desugaring` transformation when it resolves (R-LN-4), else the language's. */
function semanticsMetamodelOf(metamodelId: string, record: Record<string, unknown> | null, input: LanguageInput): string {
    const desugaring = record?.desugaring;
    if (typeof desugaring !== 'string' || !desugaring) return metamodelId;
    const target = input.transformations?.find(t => t.id === desugaring)?.targetMetamodelId;
    return target && isMetamodel(input.lookup[target]) ? target : metamodelId;
}

/** The entries of the language `metamodelId` (R-LN-1). */
export function languageEntries(metamodelId: string, input: LanguageInput): readonly LanguageEntry[] {
    const bag = input.lookup[metamodelId]?._state ?? {};
    const stored = bag[TEXTUAL_SYNTAX_KEY];
    const record = syntaxRecordOf(stored);
    const primary = syntaxPrimaryOf(stored);
    const entries: LanguageEntry[] = [
        { kind: 'metamodel', present: true, role: primary === 'metamodel' ? 'primary' : 'derived', definedOn: metamodelId },
    ];
    const ebnf = nonBlank(bag[EBNF_KEY]) || nonBlank(bag[EBNF_DRAFT_KEY]);
    entries.push({ kind: 'ebnf', present: ebnf, role: primary === 'ebnf' ? 'primary' : 'derived', definedOn: metamodelId, ...(ebnf ? {} : { create: 'derive-ebnf' as const }) });
    if (primary !== 'ebnf') {
        // `{"v":1}` is the emptied record and reads as none (syntaxRecord.ts `EMPTY_SYNTAX`).
        const syntax = record !== null && Object.keys(record).some(k => k !== 'v');
        entries.push({ kind: 'syntax', present: syntax, role: 'derived', definedOn: metamodelId, ...(syntax ? {} : { create: 'new-syntax' as const }) });
    }
    const definedOn = semanticsMetamodelOf(metamodelId, record, input);
    const semBag = input.lookup[definedOn]?._state ?? {};
    const jjsem = nonBlank(semBag[TEXTUAL_SEMANTICS_KEY]);
    const profile = semBag[SIM_PROFILE_KEY];
    const roles = semBag[SIM_ENABLED_KEY] === true || (profile !== undefined && profile !== null && profile !== '');
    const semantics = jjsem || roles;
    entries.push({ kind: 'semantics', present: semantics, role: 'derived', definedOn, ...(semantics ? {} : { create: 'new-jjsem' as const }), parts: { jjsem, roles } });
    return entries;
}

/** The language of a tab and its entries, or null when the tab belongs to no language. */
export function languageOfTab(tabId: string, input: LanguageInput): TabLanguage | null {
    const target = languageTabTarget(tabId, input.lookup);
    if (!target) return null;
    const stored = input.lookup[target.metamodelId]?._state?.[TEXTUAL_SYNTAX_KEY];
    return { ...target, primary: syntaxPrimaryOf(stored), entries: languageEntries(target.metamodelId, input) };
}
