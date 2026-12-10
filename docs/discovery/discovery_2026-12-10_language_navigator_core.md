# Discovery: language navigator core (S1), Phase 1 delta check

- Prompt-ID: P-2026-12-10-1500 (`docs/prompts/` entry added by `0fc3a20ff`)
- Chat: C-2026-12-10-1315
- Session: ca8d05da-0026-4274-a160-93ead46ccfe6
- Tree: `~/jjodel-w-lncore`, branch `language-navigator-core`, HEAD `0fc3a20ff`, clean at start
- Executor: Anthropic Claude Opus 5.5 (`claude-opus-5-5`)
- Phase 1 only, read-only. Every claim is **read** at `0fc3a20ff` unless marked **inferred**; identifier counts are **measured** with `command grep` (BSD grep, not the ugrep wrapper), each with a positive control. No build, typecheck or test was run in this phase.

This report is a set of hypotheses with evidence, not a reference. Phase 2 rereads the files.

## 0. Goal

Slice S1 of `discovery_2026-12-10_language_navigator_run_pill.md` §8 (commit `12f539668`), under R-LN-1, R-LN-4, R-LN-6, R-GEN-45: a pure, bench-executable module that maps a tab to its language and returns the navigator's four entries; one decoder of `primary` used by it and by `LeftBar.tsx:384`; the R-LN-4 optional field on the syntax record type; `JjodelEvents.LANGUAGE_NAVIGATE`; unit tests with a mutation bench. No UI.

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | A1 still holds: `primary` lives in `SyntaxAnnotations`, written only by `importEbnf`, and `LeftBar.tsx:384` decodes it by regex | **holds**, §3.1 |
| H2 | A2 still holds: every artifact is a key of the metamodel's `_state` | **holds**, §3.2 |
| H3 | A4 still holds: no sibling-artifact function exists | **holds**, §3.3 |
| H4 | D2 still holds: the candidate identifiers are free and the registry uses `jjodel:` | **holds**, with one control count that differs from the earlier report, §3.4 |
| H5 | The module can read the keys it needs without importing `codegen/` | **partly**: `textSyntax` and `textSemantics` are importable from pure shell modules; `textEbnf`, `textEbnfDraft` and the `txt_` tab-id spellings live only in `codegen/`, so they are copied, §4.3 |
| H6 | The new field can be added to the type alone and survive | **falsified for writes**: `encodeSyntax` writes a fixed field list and would drop it, §3.1, Q2 |

## 2. Files read (full paths, at `0fc3a20ff`)

Docs:
- `/Users/alfonso/jjodel-w-lncore/CLAUDE.md`, `/Users/alfonso/jjodel-w-lncore/frontend/src/components/editor-v2/CLAUDE.md` (loaded by the harness)
- `/Users/alfonso/jjodel-w-lncore/docs/PROTOCOL.md` (lines 18-146)
- `/Users/alfonso/jjodel-w-lncore/docs/decisions.md` (lines 8862-8883, R-LN-1..7 and R-GEN-45)
- `git show 12f539668:docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md` (whole, 250 lines)
- `/Users/alfonso/jjodel-w-lncore/docs/log-inbox/multi-tab.md` (lines 1-40), `/Users/alfonso/jjodel-w-lncore/docs/claude-code-log.md` (headings of the first 60 lines)

Code (`/Users/alfonso/jjodel-w-lncore/frontend/src/...`):
- `components/abstract/tabs/modelTabId.ts` (1-37, whole)
- `components/abstract/tabs/TabDataMaker.tsx` (18-65)
- `codegen/textual/annotations.ts` (95-125)
- `codegen/textual/syntaxRecord.ts` (1-31 header and imports, 55-135 `encodeSyntax`, `decodeSyntax`)
- `codegen/textual/ui/openTextualTab.tsx` (60-91 by grep, 125-162, 457, 605, 645)
- `codegen/textual/ui/TextualTab.tsx` (2327, by grep)
- `codegen/textual/ebnfDelta.ts` (15-23), `codegen/textual/ebnfDrafts.ts` (11-15)
- `components/editor-v2/dataManagerOption.ts` (75-110; import list)
- `components/editor-v2/sim/simOlRuns.ts` (import list, 19), `components/editor-v2/sim/simRoleStatus.ts` (import list, 249, 289)
- `model/simulation/simRandom.ts` (import list)
- `pages/components/LeftBar.tsx` (imports 1-31, 370-400, 586-600)
- `events/registry.ts` (7, 110-124)
- `jjtl/types/transformation.ts` (8-34), `joiner/classes.ts` (597-602, `makeID`)
- `components/editor-v2/__tests__/dataManagerPicker.test.ts` (195-234, a source read of `LeftBar.tsx`)
- `frontend/scripts/gates/check-codegen-lazy.ts` (header 1-51)

## 3. Delta check of the earlier findings

### 3.1 A1, `primary` (read): holds

- `codegen/textual/annotations.ts:115-116`: `/** R-TXT-80: the language's primary artifact; \`metamodel\` when absent (P-2026-12-06-1940). */` `readonly primary?: 'metamodel' | 'ebnf';` Unchanged.
- Written: `openTextualTab.tsx:457` `written = writeTextualSyntax(metamodelId, { ...recordWithIds(...), primary: 'ebnf' });` Unchanged.
- Read: `TextualTab.tsx:2327` `primary: {decoded.record?.primary ?? 'metamodel'}`; `openTextualTab.tsx:605` `const primary = readSyntax(lookupOf() as any, metamodelId).record?.primary;` (not listed in the earlier report; it reads through `decodeSyntax` too); `LeftBar.tsx:383-384`:
  ```
  // R-TXT-92 (P-2026-12-08-2230): which languages have the EBNF as primary artifact, read off the stored record.
  const ebnfPrimary: boolean[] = useSelector((state: any) =>
      (codegenOn ? pMetamodels.map(m => /"primary":"ebnf"/.test(String(state?.idlookup?.[m.id]?._state?.textSyntax ?? ''))) : []), shallowEqual);
  ```
  So the decoders are two: `decodeSyntax` (codegen, `syntaxRecord.ts:106`) and the regex (shell). The regex is the only reader outside `decodeSyntax`.
- **New for S1**: `encodeSyntax` (`syntaxRecord.ts:67-78`) writes a fixed list, `v`, `language`, `style`, `roots`, `classes`, `features`, `enums`, `primary`, each `...(record.X !== undefined ? { X: ... } : {})`. `decodeSyntax` keeps unknown keys (`const record = { ...parsed, v: SYNTAX_RECORD_VERSION, style, classes, features, enums }`, `:131`). So a new field is **read** today but **dropped by the next write** of the record (any Apply of the Syntax mode, `importEbnf`). Q2.
- No test pins the regex text: `command grep -r -l -F -- '"primary":"ebnf"' src scripts` → `LeftBar.tsx`, `dataManagerPicker.test.ts`, `projectsEmptyState.test.ts`; the second reads `LeftBar.tsx` source only for `DockManager.openManager(` (`:205-207`), the third names `LeftBar.tsx:190` in a comment. Neither asserts the regex.

### 3.2 A2, the bag keys (read): holds

| Key | Declared at | Importable by a pure shell module? |
|---|---|---|
| `textSyntax` | `components/editor-v2/dataManagerOption.ts:84` `export const TEXTUAL_SYNTAX_KEY = 'textSyntax';` | **yes**: `dataManagerOption.ts` has no `import` line (positive control: the same grep listed the imports of `simOlRuns.ts` and `simRoleStatus.ts`); `syntaxRecord.ts:24` already imports the key from it |
| `textSemantics` | `sim/simOlRuns.ts:19` and `openTextualTab.tsx:91`, same value | **yes** from `simOlRuns.ts`: its runtime import is `model/simulation/simRandom.ts` (one `import type`), and `codegen/textual/__tests__/simRunText.test.ts` imports it in the bench |
| `textEbnf` | `codegen/textual/ebnfDelta.ts:19` only | **no** (codegen) |
| `textEbnfDraft` | `codegen/textual/ebnfDrafts.ts:11` only | **no** (codegen) |
| `simProfile`, `simEnabled` | `sim/simRoleStatus.ts:249`, `:289` | not needed by S1 (Q4); `simRoleStatus.ts` imports thirteen simulation modules |

Model to metamodel: `openTextualTab.tsx:131-133` reads the raw D-layer: `o?.className === 'DModel' && o.isMetamodel !== true && o.instanceof === metamodelId`. The module uses the same reading (`instanceof` as a pointer string).

### 3.3 A4, sibling-artifact function (measured): holds

`siblingArtifacts` 0, `languageArtifacts` 0, `languageOfTab` 0, `languageEntries` 0, `LanguageEntry` 0 (`command grep -r -l -F -- <term> src scripts | wc -l` from `frontend/`).

Tab-id spellings, all in `codegen/textual/ui/openTextualTab.tsx`: `:60` `TEXTUAL_TAB_PREFIX = 'txt_'`, `:62` `txt_<modelId>`, `:65` `txt_new_<metamodelId>`, `:645` `txt_ebnf_<metamodelId>`; no other `${TEXTUAL_TAB_PREFIX}` form (grep, 3 hits). Model and metamodel tabs: bare id or `<id>~tab<N>` (`TabDataMaker.tsx:21`, `:37`; `modelTabId.ts:9-15`). Ids are `Pointer<time>_<user>_<n>` (`joiner/classes.ts:598`), so `txt_ebnf_` / `txt_new_` cannot be mistaken for a model id after `txt_`.

### 3.4 D2, identifiers (measured): holds

Same command, from `frontend/`:

| Candidate | Files |
|---|---|
| `language-navigate` / `LANGUAGE_NAVIGATE` | 0 / 0 |
| `languageNavigator` / `language-navigator` | 0 / 0 |
| `languageOfTab` / `languageEntries` / `LanguageEntry` | 0 / 0 / 0 |
| `syntaxPrimary` / `primaryOfSyntax` | 0 / 0 |
| `desugaring` | 0 (`desugar` alone: 7, the `jjscript/` forall files of the earlier report) |
| `derive-ebnf` / `new-syntax` / `new-jjsem` | 0 / 0 / 0 |
| control `jjodel:open-semantics` | 4 |
| control `sim-panel__chip` | 14 |

Delta: the earlier report gave the `sim-panel__chip` control as 2; the 12 extra files are all under `frontend/scripts/probe/` (listed). The control still discriminates; the difference is the scope of the earlier count, not a change of the code. `events/registry.ts`: 62 lines match `: 'jjodel:`; the last group entry is `SIM_REACH_QUERY` at `:122`, closed by `} as const;` at `:124`; `OPEN_SEMANTICS` (`:118`) is the precedent of an event "registered, no listener yet".

## 4. Design for Phase 2

### 4.1 Path

`frontend/src/components/abstract/tabs/languageOfTab.ts`, next to `modelTabId.ts`, whose `modelOfTabId` it reuses. Imports: `./modelTabId` (no imports), `../../editor-v2/dataManagerOption` (no imports) for `TEXTUAL_SYNTAX_KEY`, `../../editor-v2/sim/simOlRuns` for `TEXTUAL_SEMANTICS_KEY`. Nothing from React, the store or `codegen/`, so it runs in the bench and is legal in `LeftBar.tsx`'s eager chunk (R-GEN-2: the gate reads build chunks, `check-codegen-lazy.ts:11-16`).

Test: `frontend/src/components/abstract/tabs/__tests__/languageOfTab.test.ts`.

### 4.2 API

```ts
/** R-TXT-80 via R-LN-6: the language's primary artifact. */
export type LanguagePrimary = 'metamodel' | 'ebnf';
/** R-LN-1: the four entries, in navigator order. */
export type LanguageEntryKind = 'metamodel' | 'ebnf' | 'syntax' | 'semantics';
/** The creation action of a missing artifact (R-LN-1). */
export type LanguageCreateAction = 'derive-ebnf' | 'new-syntax' | 'new-jjsem';

export interface LanguageEntry {
    readonly kind: LanguageEntryKind;
    readonly present: boolean;
    readonly role: 'primary' | 'derived';
    /** The metamodel the artifact belongs to; Semantics: the MM2 of the R-LN-4 field when it resolves, else the language's. */
    readonly definedOn: string;
    /** Only when `present` is false. */
    readonly create?: LanguageCreateAction;
}

export interface TabLanguage {
    readonly metamodelId: string;
    /** The model of an M1 tab (canvas or Text), null on a metamodel or EBNF tab. */
    readonly modelId: string | null;
    readonly primary: LanguagePrimary;
    /** Metamodel, EBNF, Syntax, Semantics; Syntax omitted when `primary` is `ebnf`. */
    readonly entries: readonly LanguageEntry[];
}

/** Plain values only: the D-layer `idlookup` and the project's JjTL transformations (`DProject.transformations`). */
export interface LanguageInput {
    readonly lookup: Readonly<Record<string, any>>;
    readonly transformations?: readonly { readonly id: string; readonly targetMetamodelId?: string }[];
}

/** The one decoder of `primary` (R-LN-6): `ebnf` only for a readable version-1 record that says so. */
export function syntaxPrimaryOf(stored: unknown): LanguagePrimary;
/** Tab id to language: `txt_ebnf_<mm>`, `txt_new_<mm>`, `txt_<model>`, else `modelOfTabId` and the lookup (a metamodel is its own language, a model reaches it by `instanceof`). Null for any other tab. */
export function languageTabTarget(tabId: string, lookup: LanguageInput['lookup']): { readonly metamodelId: string; readonly modelId: string | null } | null;
/** The entries of the language `metamodelId`. */
export function languageEntries(metamodelId: string, input: LanguageInput): readonly LanguageEntry[];
/** The language of a tab and its entries, or null. */
export function languageOfTab(tabId: string, input: LanguageInput): TabLanguage | null;
```

Rules (every one a mutation target, §4.5):

| Entry | `present` | `role` | `definedOn` | `create` |
|---|---|---|---|---|
| Metamodel | true (the language is the metamodel) | `primary` iff `primary` is `metamodel` | the language | — |
| EBNF | non-blank `textEbnf` or `textEbnfDraft` | `primary` iff `primary` is `ebnf` | the language | `derive-ebnf` |
| Syntax (omitted when EBNF primary) | `textSyntax` decodes to a version-1 record with any field besides `v` (`{"v":1}` reads as no record, `syntaxRecord.ts` `EMPTY_SYNTAX`) | `derived` (Q1) | the language | `new-syntax` |
| Semantics | non-blank `textSemantics` on `definedOn` | `derived` (Q1) | target of the transformation named by `desugaring`, else the language | `new-jjsem` |

`syntaxPrimaryOf`: string → `JSON.parse` → plain object with `v === 1` → `primary === 'ebnf' ? 'ebnf' : 'metamodel'`; anything else `metamodel`. Same shape as `textualLanguageOf` (`dataManagerOption.ts:95-108`).

### 4.3 The R-LN-4 field

On `SyntaxAnnotations` (`annotations.ts`), after `primary`:

```ts
/** R-LN-4: the id of the JjTL transformation (`DProject.transformations[].id`) that desugars this language (MM1) into the metamodel (MM2) its semantics is defined on; absent, the semantics is on this metamodel. Read by languageOfTab.ts; written by nobody yet. */
readonly desugaring?: string;
```

Additive and optional (rule 11). The module reads it off the stored JSON by name (no type import from `codegen/`). Copies the module must hold, because their owners are in `codegen/`: `'textEbnf'`, `'textEbnfDraft'`, the prefixes `txt_`, `txt_new_`, `txt_ebnf_`. The test pins the two keys against `ebnfDelta.ts` / `ebnfDrafts.ts` if those import in the bench (`ebnfDelta.ts:15` imports `./ebnfImport`, not yet checked); the tab-id spellings cannot be pinned the same way (`openTextualTab.tsx` imports `DockManager`), a gap Phase 2 states in the log (CLAUDE.md §5), not filled with a source-text test.

### 4.4 Left bar and event

- `LeftBar.tsx:384` becomes `pMetamodels.map(m => syntaxPrimaryOf(state?.idlookup?.[m.id]?._state?.textSyntax) === 'ebnf')`, plus one import line. Same selector, same `shallowEqual`, same gate `codegenOn`.
- Behaviour against the regex: identical on every string `encodeSyntax` writes (`JSON.stringify`, no whitespace, `primary` a top-level key; a nested `"primary":"ebnf"` inside a JSON string is escaped as `\"primary\":\"ebnf\"` and does not match either). They differ only on a string that is not a readable version-1 record and still contains the substring: the regex says `ebnf`, the decoder `metamodel`, as `decodeSyntax` does for the Text tab label. **Inferred**: not producible by the app.
- `events/registry.ts`, in `JjodelEvents` after `SIM_REACH_QUERY`: `LANGUAGE_NAVIGATE: 'jjodel:language-navigate'`, comment with the Prompt-ID, R-LN-1, detail `{ metamodelId: string; entry: LanguageEntryKind; create?: LanguageCreateAction; fromTabId?: string }`, "No sender and no listener yet".

### 4.5 Tests and mutation bench

Cases (the prompt's five, plus the decoder): EBNF primary, Syntax absent; metamodel primary, four entries; missing EBNF and missing JjSem with `derive-ebnf` / `new-jjsem`; Semantics on an MM2 through `desugaring` and `transformations`, with its presence read on MM2; an M1 canvas tab (`<id>` and `<id>~tab2`) and an M1 Text tab resolving through `instanceof`; `txt_ebnf_`/`txt_new_` tabs; unknown tab null; `syntaxPrimaryOf` on the strings of `encodeSyntax` (benchable: `syntaxRecord.ts` is imported by `codegen/textual/__tests__/blockTokens.test.ts`), equal to `decodeSyntax(s).record?.primary ?? 'metamodel'` on a fixed set, and equal to the old regex on every string `encodeSyntax` produces.

Mutations to run on the module, each expected to be killed: Syntax not omitted on EBNF primary; decoder constant `metamodel`; decoder ignoring `v`; `definedOn` ignoring `desugaring`; Semantics presence read on the language instead of `definedOn`; `instanceof` not followed; `txt_` tested before `txt_ebnf_`; blank text counted as present; `create` set on a present entry; roles swapped. Results go in the commit message (§5, §21.2).

### 4.6 Files Phase 2 touches

1. `frontend/src/components/abstract/tabs/languageOfTab.ts` (new)
2. `frontend/src/components/abstract/tabs/__tests__/languageOfTab.test.ts` (new)
3. `frontend/src/codegen/textual/annotations.ts` (one optional property)
4. `frontend/src/pages/components/LeftBar.tsx` (one import, line 384)
5. `frontend/src/events/registry.ts` (one entry)
6. only if Q2 is yes: `frontend/src/codegen/textual/syntaxRecord.ts` (one spread line in `encodeSyntax`, and a round-trip case in the test)
7. docs commit after the code commit (P13): the log entry in `docs/log-inbox/multi-tab.md`

With Q2 yes the code commit is six files: over five, so this list is the rule-19 listing for the GO.

## 5. Risks

- R1. **Field dropped on write** (§3.1): with the type alone, a hand-set `desugaring` vanishes at the next Apply. Harmless while nobody writes it; a trap for the slice that does. Q2.
- R2. **Copied spellings** (§4.3): `textEbnf`, `textEbnfDraft`, and the three tab prefixes have a second owner in the module. A rename in `codegen/` would not fail the build. Mitigated for the keys by a test if the modules import in the bench; not for the prefixes.
- R3. **Two decoders remain in a weaker sense**: `decodeSyntax` (codegen readers `TextualTab.tsx:2327`, `openTextualTab.tsx:605`) and `syntaxPrimaryOf` (shell). The shell cannot import `decodeSyntax` (R-GEN-2). The test pins their agreement. Switching the two codegen readers to `syntaxPrimaryOf` is possible (codegen may import shell modules) but outside the listed files. Q3.
- R4. **Left bar behaviour**: §4.4; identical on app-written data, inferred not measured. Smoke: a New EBNF language shows the `bi-braces` marker, a metamodel-primary one does not.
- R5. **Layering**: `components/abstract/tabs/` importing `editor-v2/sim/simOlRuns.ts`. Pure, already bench-imported; the alternative is a fourth copy of `'textSemantics'`.
- No §3.1 / §3.2 file is touched; no Layer Impact Report is owed.

## 6. Questions

1. Roles of Syntax and Semantics. R-TXT-80 names one primary artifact, the metamodel or the EBNF. Proposed: `role` is `primary` on exactly that entry and `derived` on the other three, the UI choosing labels. Alternative: Syntax and Semantics carry `primary` (authored, never generated).
   Recommended: exactly one `primary` entry, the R-TXT-80 artifact; Syntax and Semantics `derived`.
2. Add `desugaring` to `encodeSyntax` (`syntaxRecord.ts`, a seventh file, one line) so the field survives a write, or leave it type-only until the slice that writes it?
   Recommended: add it now, with a round-trip test, so the field is not silently erased by the next Apply.
3. Leave `TextualTab.tsx:2327` and `openTextualTab.tsx:605` on `decodeSyntax`, with the agreement test, or switch them to `syntaxPrimaryOf`?
   Recommended: leave them; the prompt names `LeftBar.tsx:384` as the second decoder, and the test holds the agreement.
4. Semantics presence: JjSem text only (`textSemantics`), or also STC roles (`simProfile` / `simEnabled`)? R-LN-7 moves role configuration to this entry, but that is S3/S4.
   Recommended: JjSem only in S1; STC joins the entry with the slice that moves role configuration.
5. A `desugaring` that names no transformation, or one without `targetMetamodelId`: Semantics on the language's metamodel (fallback) or an entry flagged unresolved?
   Recommended: fall back to the language's metamodel, as when the field is absent; the UI slice can add a flag if needed.
