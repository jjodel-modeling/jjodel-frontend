# Discovery: the EBNF as an editable artifact, «New EBNF» in the project dashboard

Prompt: P-2026-12-08-2230 (chat C-2026-12-05-2352). Spec: `docs/spec/claude_spec_2026-12-08_ebnf_editable_artifact.md`
(R-TXT-90..96, A1..A6).

## Obiettivo

Map what exists for R-TXT-90..96: how the import creates a language and stores its text, the source map, the syntax
record and `primary`; where the dashboard «New» menu lives; what the Text tab does on an EBNF edit; how undo groups a
metamodel change; what references a class, to count for R-TXT-94.

## File letti

- `frontend/src/codegen/textual/ebnfImport.ts` 1-165 (whole).
- `frontend/src/codegen/textual/ui/openTextualTab.tsx` 1-160, 300-471 (`writeTextualSyntax`, `TEXTUAL_SEMANTICS_KEY`, `openEbnfImportDialog`, `importEbnf`).
- `frontend/src/codegen/textual/ui/EbnfImportDialog.tsx` 1-176 (whole).
- `frontend/src/codegen/textual/ui/TextualTab.tsx` grep only: modes 1054-1080, `ui` lazy load 1124 and 1382-1383, EBNF mode 2300-2350.
- `frontend/src/codegen/textual/ui/textualMonaco.ts` 1-40, 225-231 (`EBNF_LANGUAGE_ID`, `registerTextualMonaco`).
- `frontend/src/codegen/textual/syntaxRecord.ts` 1-30, 160-196 (`elementIdsOf`); `annotations.ts` 104-125 (`primary`, `ElementIds`); `metamodel.ts` 1-75.
- Headers of `textApply.ts`, `textDiff.ts`, `textMatch.ts`, `textReprint.ts`, `textFile.ts`, `ebnfInverse.ts`, `ebnfParse.ts`.
- `frontend/src/pages/components/LeftBar.tsx` 396-454 (`renderSection`), 540-580 (Metamodels section); `pages/components/Navbar.tsx` 88-110 (`createM2`).
- `frontend/src/jjscript/executor/commands/set.ts` 170-256; examples of `rename`, `delete`, `set`, `extends` in `frontend/src/jjscript/**/__tests__`.
- `frontend/src/view/viewElement/view.tsx` 300-333 (`oclCondition`, `appliableToClasses`).
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/tiny2.ebnf`.

## Findings

F1. The import (`openTextualTab.tsx:421 importEbnf`) runs `inverseEbnf`, turns the metamodel into JjScript M2 lines
(`ebnfImport.ts metamodelScript`), runs them through `applyAsOneStep` inside `beginUndoGroup`/`endUndoGroup`, then writes
the record keyed by ids with `primary: 'ebnf'` (`:449`). The text itself is **discarded**: nothing stores it. It refuses
a metamodel that already has classes or enumerations (`:426`).

F2. The text-as-master machinery the prompt names as the base **does not exist in code**. R-TXT-72..79 is a draft spec;
its discovery prompt P-2026-12-05-2330 is `Status: to run` and no `discovery_2026-12-05_ebnf_text_delta.md` exists.
There is no EBNF source map stored, no anchored identity, no EBNF delta. `textMatch.ts`/`textDiff.ts`/`textApply.ts`
are the M1 model-text delta (objects of a model against its printed text), not usable on a metamodel without rewriting
them. So "do not write a second delta engine" cannot be honoured literally: there is no first one for EBNF (Q1).

F3. The EBNF mode of the Text tab (`TextualTab.tsx:2329-2350`) is the read-only print of the metamodel (`metamodelEbnf`),
or the Syntax draft's preview. The tab belongs to an M1 model (`txt_<modelId>`), not to the language. There is no tab
for a metamodel's EBNF. `primary` is shown read-only in the tab bar (`:2327`).

F4. Storage pattern available: a string key in the metamodel's `_state`, written with the `state` setter, one undo step,
survives save/load with no VersionFixer step (`syntaxRecord.ts` header; `TEXTUAL_SEMANTICS_KEY = 'textSemantics'` is the
precedent, `openTextualTab.tsx:84-101`).

F5. The project dashboard is the project LeftBar (`LeftBar.tsx`, `leftbar--project`): section «Metamodels» rendered by
`renderSection` with one `+ New metamodel` row (`:447-450`) and an optional per-row action (used for «New model from
text»). `createM2(project, name)` (`Navbar.tsx:88`) builds the metamodel with a `default` package and opens its canvas;
it returns nothing, so the new id is found by name in `project.metamodels`.

F6. Undo: `beginUndoGroup`/`endUndoGroup` (reducer) wrap the import into one step; nested groups count depth. An Apply
wrapped the same way is one undo step (R-TXT-95).

F7. JjScript M2 lines usable for a delta: `create class|abstract class|enum|literal|attribute|reference|containment`
(as the import), `rename A to B`, `rename A.f to g`, `delete class X`, `delete attribute A.f`, `delete reference A.r`,
`delete literal L`, `A extends B`. Bounds, type and containment of an existing feature are not covered by a tested line;
L-proxy setters (`lowerBound`, `upperBound`, `containment`, `abstract`) are the safe route.

F8. References to a class, for R-TXT-94: M1 objects (`DObject` with `instanceof` = the class id), view elements whose
`oclCondition` names the class (`view.tsx:327`), JjSem texts in `_state.textSemantics` of every metamodel naming it
as a word, and references of other metamodels typed by it (`type` = its id). Features: values held by instances.

## Dipendenze e rischi

- P-2026-12-08-2216 touches the LL(1) check and the parser: not needed here; nothing in this lane edits `parser.ts`
  or the LL(1) check.
- Critical zone: not touched (no sync files, no creators in a TRANSACTION: the JjScript executor creates as the import does).
- Rename identity without anchors rests on matching (name, then structure): a rename that also changes the body beyond
  the threshold reads as delete plus add, and R-TXT-94 then asks for confirmation, so nothing is lost silently.
- Files outside the textual UI/import/inverse and the dashboard: `LeftBar.tsx` (dashboard, named by the prompt), a
  template `frontend/src/model/opsem/__tests__/fixtures/expr/expr.ebnf` (next to the existing fixtures, as the prompt
  asks), `frontend/src/vite-env.d.ts` (one ambient `*?raw` declaration, so `tsc` types the template imports).

## Domande aperte

Q1. The EBNF delta engine the prompt calls "the base" does not exist (F2). Recommended: a small state-based delta in
one new pure module `codegen/textual/ebnfDelta.ts`: the inverse of the last applied text against the inverse of the
edited one, classes, enumerations and features matched by name, the remainder paired by structure (a unique pair is a
rename, keeping the id), applied as JjScript lines plus L-proxy setters in one undo group. It is the state-based design of
P-2026-12-05-2330 §1 and §4 without anchors (§2); anchors stay for that lane.

Q2. Where the text is stored. Recommended: `_state.textEbnf` of the metamodel, one string, the last **applied** text,
written in the same undo group as the Apply; the draft lives in the tab. Saved state is therefore always in step (A5).

Q3. "On save, which applies first" (R-TXT-93). Recommended: Ctrl/Cmd+S in the EBNF tab applies (with the R-TXT-94
confirmation); the project-wide save is not hooked (outside scope); an unapplied draft is shown out of step.

Q4. Where the EBNF opens. Recommended: a tab of its own per language, `ebnf_<metamodelId>`, opened from the dashboard row
(a `bi-braces` action) and after «New EBNF»; the M1 Text tab's EBNF mode stays as it is.

Q5. R-TXT-91 entry points. Recommended: one dialog (`EbnfImportDialog`, extended) with the source chooser Empty /
Template / From file / Paste; the dashboard opens it in «New EBNF» mode (name field, creates the metamodel), the tree and
Tools entries open it on their empty metamodel; both run `importEbnf`, which now also stores the text.

Q6. Primary `metamodel` (R-TXT-96). Recommended: the same tab and Apply; the initial text is the canonical print
(R-TXT-73), stored on first Apply. Conflict rules of R-TXT-81 beyond that are not built here.

Q7. Template for the expression grammar. Recommended: `fixtures/expr/expr.ebnf` beside `tiny2/`, both imported with `?raw`.

## 2026-12-09 addendum

Prompt P-2026-12-09-0655 (chat C-2026-12-05-2352): «New EBNF» opens the EBNF tab directly, no dialog (R-TXT-108, amends
R-TXT-102). Short read of `openTextualTab.tsx` 290-340, 419-481, 643-728; `EbnfTab.tsx` whole; `EbnfImportDialog.tsx`
whole; `LeftBar.tsx` 401-614; `Navbar.tsx` 88-110 (`createM2`); `DockManager.tsx` 75-151; `MetamodelTab.tsx` 151.

- Callers of the dialog: `openNewEbnfDialog` (dashboard «New EBNF», `LeftBar.tsx:612`, the only `mode: 'new'` caller) and
  the import mode from the tree row (`TreeViewContent.tsx:696`), Tools (`Navbar.tsx:1527`) and the new model tab
  (`TextualTab.tsx:2906`). After the change the dialog keeps three callers; its `new` mode and `openNewEbnfDialog` have
  none and stay (rule 9, `// TODO: cleanup`). No dashboard «Import from EBNF» entry exists: the import entries work
  into an existing empty metamodel and are unchanged.
- Naming: `createM2(project, 'language_1')` applies `U.increaseEndingNumber` against every metamodel name, so the next
  free `language_N` comes from the existing rule.
- Rename: the dashboard rows of metamodels have no rename (only Refactorings do) and no tab title is renamable; a
  language is a metamodel, renamed in the Megamodel view (F2) and the tree. The EBNF tab title was a static string; it
  now reads the name from the store, as `ScriptTabTitle`.
- Undo, measured on 3021: one undo after «New metamodel» removes it and its canvas tab closes (`MetamodelTab.tsx:151`,
  `closeTabsForEntity` when the model is gone); after «New EBNF» it removed the language and the canvas but left the
  EBNF tab, whose id `txt_ebnf_<id>` is not among those `closeTabsForEntity` closes. `EbnfTab` now closes itself the
  same way (optional `onGone`).
- Monaco's `getLayoutInfo().contentLeft` and `getScrolledVisiblePosition` report 65 px in the EBNF tab while the text is
  painted at 30 px (`.editor-scrollable`): a stylesheet of the app narrows the gutter. The empty-state line reads the
  painted left.
