# Discovery: the «Semantics» mode of the Text tab (lane L4)

Prompt: P-2026-12-05-0343 · Chat: C-2026-12-05-0140 · Branch: `textual-semantics-mode` · Phase 1 (read-only), Phase 2 in cascade.
Depends: opsem core (`a8d2eab04`), profile «Operational semantics» (P-2026-12-05-0229), simulator report
`docs/discovery/discovery_2026-12-05_opsem_simulator.md` §3.6 items 1-2, §4 L4, §5 R6.

Ownership rules suspended by Alfonso for tonight (2026-12-05 02:07); UI choices delegated to the chat, provisional.

## 0. Objective

A fourth mode «Semantics» beside Text, EBNF and Syntax, where the record can be written: Monaco with the opsem tokens,
`lintOpsem` markers while typing (debounced), a fixed-height problems list, Save as one `set_state` to the metamodel's
storage key beside the syntax record; `jjodel:open-semantics` opens the Text tab of a model of the metamodel in that mode.

## 1. Hypotheses under test

- H1. The modes are one closed union and one list, so a fourth mode is local to `TextualTab.tsx`. **Holds** (§3.1).
- H2. The syntax record's writer is a pure `state` patch through `LPointerTargetable`, reusable for a second key. **Holds** (§3.2).
- H3. OPS-10 names a storage key. **Falsified in part**: memo §8 fixes the place (an annotation of the metamodel beside
  the syntax record, «keyed like it», one string) but names no key (§3.3).
- H4. `lintOpsem` gives ranges. **Falsified in part**: a diagnostic carries a start (`line`, `col`), no end (§3.4).
- H5. Something already listens to `jjodel:open-semantics`. **Falsified**: only the dispatcher exists (§3.5).
- H6. The textual directory can host the listener. **Falsified**: it is lazy (R-GEN-2); a listener there is registered
  only once the chunk loads (§3.5).

## 2. Files read

- `frontend/src/codegen/textual/ui/TextualTab.tsx` (:24-73, :1036-1105, :1205-1310, :2030-2260)
- `frontend/src/codegen/textual/ui/TextualTab.scss` (:324-335)
- `frontend/src/codegen/textual/ui/openTextualTab.tsx` (:1-160)
- `frontend/src/codegen/textual/ui/textualMonaco.ts` (:35-114, :225-240, :415-427)
- `frontend/src/codegen/textual/__tests__/openTextualTab.test.ts` (:1-85)
- `frontend/src/model/opsem/opsemTypes.ts` (:1-30, :88-98), `opsemCompile.ts` (:13-21, :115-137)
- `frontend/src/model/opsem/__tests__/tinyFixture.ts` (:1-40)
- `frontend/src/components/editor-v2/sim/SimRolesModal.tsx` (:1015-1035)
- `frontend/src/components/editor-v2/dataManagerOption.ts` (:84)
- `frontend/src/components/abstract/DockManager.tsx` (:153-168)
- `frontend/src/pages/components/Navbar.tsx` (:81-83, :755-767, :1517)
- `frontend/src/jjtl/editor/jjtlTheme.ts` (:10-40), `frontend/src/jjscript/editor/jjscriptLanguage.ts` (:115-119)
- `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md` §3, §4, §5, §8, §13 OPS-10

## 3. Findings

### 3.1 Modes

- `TextualTab.tsx:1043` `type TextualMode = 'text' | 'ebnf' | 'syntax';` and `:1067-1072` `const MODES` (label, `bi-*` icon, title).
- Gate of Syntax, `:2150`: `MODES.filter(m => m.mode !== 'text' && (m.mode !== 'syntax' || writeSyntax))`; `writeSyntax`
  is a prop (`:1218`), passed by `openTextualTab.tsx:116` only; the new-model tab has no modes.
- `:1242` `const failed = mode === 'syntax' ? !read.input : ...`: Syntax needs only the metamodel.
- `:1258-1259` the Syntax form stays mounted once opened, in a hidden layer (`.textual-tab__layer--hidden`,
  `TextualTab.scss:328-330` `visibility: hidden`), so a draft survives a toggle.
- Monaco: `@monaco-editor/react` `Editor`, adapter loaded lazily (`:1300-1301` `import('./textualMonaco')`), theme
  `TEXTUAL_THEME_ID`, `EDITOR_OPTIONS` (`:1077`).

### 3.2 The writer

`openTextualTab.tsx:69-75`:
```
export function writeTextualSyntax(metamodelId: string, record: SyntaxAnnotations): boolean {
    const lookup = lookupOf();
    if (!lookup[metamodelId]) return false;
    const patch = syntaxPatch(storedSyntax(lookup, metamodelId), record);
    if (patch) (LPointerTargetable.fromPointer(metamodelId as any) as any).state = patch;
```
One assignment of a one-key patch: one `set_state`, one undo step; the test fakes `fromPointer` with a `state` setter
(`openTextualTab.test.ts:17`) and asserts the patch holds the key alone (`:68`).

### 3.3 OPS-10, the key

Memo §8: «the text is an annotation of the metamodel beside the syntax record (`syntaxRecord.ts`), stored as one string
and keyed like it, its class and feature names resolved to element ids by the same `namedIds` resolution». The syntax
key is `TEXTUAL_SYNTAX_KEY = 'textSyntax'` (`dataManagerOption.ts:84`) in the metamodel's `_state`. No semantics key
exists: `command grep -rn "textSemantics\|SEMANTICS_KEY" frontend/src` is empty (control: `TEXTUAL_SYNTAX_KEY` lists 7 files).
The id resolution for renames is not built anywhere; this lane stores the text as typed.

### 3.4 Diagnostics

`opsemTypes.ts:19-26`: `{ severity, code, message, line, col, object? }`, 1-based, no end. `lintOpsem(text, mm)`
(`opsemCompile.ts:125-129`) runs the parser, and the checker only when the parse is clean. The marker's end has to be
derived: the identifier (or single character) at the start.

### 3.5 The event

`SimRolesModal.tsx:1030` dispatches `JjodelEvents.OPEN_SEMANTICS` with `{ metamodelId: configModelId }`;
`events/registry.ts:118` `OPEN_SEMANTICS: 'jjodel:open-semantics'`. No listener. The textual directory is reached only
by dynamic imports from eager modules (`Navbar.tsx:1517`, `LeftBar.tsx:577`, `TreeViewContent.tsx:696`), under
`CODEGEN_BUILD` (`Navbar.tsx:83`). A listener inside `openTextualTab.tsx` would exist only after the chunk loaded.

### 3.6 Tokens

`textualMonaco.ts:423` the theme holds `jjscriptThemeRules(jjtlTheme.rules)`, i.e. the JjTL palette suffixed
`.jjscript` (`jjscriptLanguage.ts:118`). A Monarch with `tokenPostfix: '.jjscript'` is coloured by the existing theme:
no theme change in `textualMonaco.ts`.

## 4. Plan (Phase 2)

- `ui/opsemMonaco.ts` (new; name unused): `OPSEM_LANGUAGE_ID = 'jjodel-opsem'`, a Monarch from `OPSEM_KEYWORDS`,
  `registerOpsemMonaco(monaco)`, and pure helpers `opsemProblems(text, mm)` (diagnostics with an end column) and
  `opsemProblemCounts`.
- `openTextualTab.tsx`: `TEXTUAL_SEMANTICS_KEY = 'textSemantics'`, `storedSemantics(lookup, id)`,
  `writeTextualSemantics(id, text)` (one `state` patch, none when equal), `openSemantics(metamodelId)`, and a request
  channel passed to the tab as a prop (no import cycle with `TextualTab.tsx`).
- `TextualTab.tsx`: mode `semantics` (`bi-code-square`), gated with Syntax; a `SemanticsEditor` component at the end of
  the file (draft, Save/Discard, debounced lint, markers, problems list).
- `TextualTab.scss`: the problems list, fixed height, scroll, 11px secondary text, tokens only.
- Listener: one effect in `Navbar.tsx` (outside DOVE, §5 Q1).

## 5. Risks and questions

- R1. `TextualTab.tsx` is hot (R6): the diff is confined to the mode list, the gate, `failed`, one prop, one layer and
  one component at the end.
- R2. A metaclass rename does not rewrite the stored text (memo §8 id resolution not built): the text then lints
  `unknown-class`, visibly.
- R3. A metamodel with no model has no Text tab: `openSemantics` has nothing to open.

Q1. Where does the listener live? Recommended: an effect in `Navbar.tsx` beside the other window listeners, lazy-importing
`openTextualTab` under `CODEGEN_BUILD`; reported as out of DOVE (the profile lane's precedent with `events/registry.ts`).

Q2. Which model's tab opens? Recommended: an open Text tab of a model of the metamodel first, else the first model of
the metamodel in the lookup; with none, a toast «Create a model of the language first».

Q3. The key name. Recommended: `textSemantics` in the metamodel's `_state`, beside `textSyntax`.
