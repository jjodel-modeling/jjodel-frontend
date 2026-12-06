# Discovery 2026-12-06: semantics drafts and project save

- Prompt-ID: P-2026-12-06-2335 (`docs/prompts/claude_2026-12-06_2335_prompt_semantics_draft_project_save.md`), chat C-2026-12-05-2352
- Session: semsave4
- Tree: `~/jjodel-w-semsave4`, branch `semantics-project-save`, HEAD `297badf5b`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it rereads the real files.

## 0. Answer in brief

- **Project save** has one function, `saveProjectWithFeedback` (`frontend/src/common/libraries/saveProject.tsx:60`),
  called by Cmd+S (`Navbar.tsx:1283`), File > Save Project (`Navbar.tsx:1604`), the topbar Save (`Navbar.tsx:2113`),
  Save & Exit (`Navbar.tsx:606`) and four panels. Flushing the drafts at its top, before `ProjectsApi.save`, covers
  every path in one place. The draft registry needs a flusher per editor (today it only marks).
- **The usual save toast** is `U.alert('i', 'Project Saved!', '')` in `ProjectsApi.save` (`api/persistance/projects.ts:196`).
  To «say so» in it, `save` needs an optional `note` in its `opts` (additive).
- **Tab close**: every close of a dock tab (rc-dock's X, the app bar's `requestClose`, `DockManager.closeTab`) goes
  through `PinnableDock.dockMove(..., 'remove')` (`components/dock/MyRcDock.tsx:656`), which already holds a veto. A
  close guard by tab id there catches all of them; the Text tab registers it while its Semantics draft is dirty.
- **Dialog**: the app's three-button unsaved-changes dialog is `U.dialog2('Unsaved changes', ..., [Cancel, Don't save,
  Save & Exit])` (`Navbar.tsx:1301`); the same call with `Cancel`, `Discard`, `Save`.
- **beforeunload**: `U.enableUnsavedChangesWarning` (`common/U.tsx:227`) reads only `U.isProjectModified`. A listener
  installed by the Semantics editor while dirty, honouring `U.shouldBypassBeforeUnload`, avoids touching `U.tsx`.
- **Critical zone**: none of §3.1/§3.2. Files: 6 or 7 (rule 19: pause, list below). One dock-layer file (`MyRcDock.tsx`).

## 1. Hypotheses under test

1. H1: one save function serves Cmd+S and File > Save. **Holds** (read): `saveProject.tsx:4-8` «la voce File -> Save
   Project del menu (`Navbar.tsx`), la scorciatoia Ctrl/Cmd+S (`Navbar.tsx`) e la `SaveAndCloseProject`»; calls at
   `Navbar.tsx:1283`, `:1604`, `:606`, `:2113`.
2. H2: flushing a draft synchronously before `ProjectsApi.save` puts it in the saved state. **Holds** (read):
   `writeTextualSemantics` assigns `.state` on the L-proxy (`openTextualTab.tsx:99`), a synchronous action;
   `ProjectsApi.save` reads the live `idlookup` («`store.getState() ... idlookup?.[project.id]`», `projects.ts:141`) and
   `U.compressedState` copies `store.getState()` (`U.tsx:432`). Not measured: a run in Phase 2 confirms it.
3. H3: the draft registry can find the editors to flush. **Partly**: `semanticsDrafts.ts:12` holds only anonymous tokens
   («`const drafts = new Map<string, Set<object>>();`»); it knows *that* a draft exists, not how to save it. Needs an
   additive flusher per token.
4. H4: there is a single choke point for closing a tab. **Holds** (read): rc-dock's close button calls
   «`this.context.dockMove(this.data, null, 'remove');`» (`node_modules/rc-dock/lib/DockTabs.js:70`), context is the
   layout itself («`DockContextProvider, { value: this }`», `DockLayout.js:436`), overridden by `PinnableDock.dockMove`
   (`MyRcDock.tsx:656`); `DockManager.closeTab` calls `dock.dockMove(existingTab, null, 'remove')` (`DockManager.tsx:90`);
   the Text tab's app bar `requestClose` calls `DockManager.closeTab(id)` (`openTextualTab.tsx:232`).
5. H5: an existing `beforeunload` handler can carry the drafts. **Partly**: `U.tsx:233` «`if (U.isProjectModified) {`»
   is the only prompting one (the others: `Dock.tsx:368` flushes groups, does not prompt). It is enabled by
   `ProjectEditor.tsx:451`. Extending it means touching `U.tsx`; a local listener does not.
6. H6: the Semantics draft survives a mode switch inside the Text tab. **Holds** (read): the layer stays mounted hidden
   once opened, «`(mode === 'semantics' || semanticsOpened)`» (`TextualTab.tsx:2339`).

## 2. Files read

- `frontend/src/components/editor-v2/sim/semanticsDrafts.ts` (whole)
- `frontend/src/codegen/textual/ui/TextualTab.tsx` 2328-2347, 2770-2918
- `frontend/src/codegen/textual/ui/openTextualTab.tsx` 84-253
- `frontend/src/common/libraries/saveProject.tsx` (whole); `__tests__/saveProject.test.ts` 1-60
- `frontend/src/api/persistance/projects.ts` 120-209
- `frontend/src/common/U.tsx` 212-253, 416-440
- `frontend/src/pages/components/Navbar.tsx` 1262-1316, 2100-2117
- `frontend/src/components/project/ProjectEditor.tsx` 430-455; `UnsavedChangesDialog.tsx` (whole)
- `frontend/src/components/abstract/Dock.tsx` 350-373, 440-468; `DockManager.tsx` 70-114
- `frontend/src/components/dock/MyRcDock.tsx` 640-687
- `frontend/src/codegen/ui/TemplateEditorTab.tsx` 140-229, 550-564, 905-929 (precedent of a guarded close)
- `node_modules/rc-dock/lib/DockTabs.js:69-70,180`, `DockLayout.js:436`
- `git show opsem-semantics-save:docs/discovery/discovery_2026-12-05_opsem_semantics_save.md` §7

## 3. Findings

F1. Project save, one place (read). `saveProject.tsx:70-72`: «`try { await ProjectsApi.save(project); return true;`».
    `saveProjectWithFeedback` is the right seam: every explicit save passes here, the silent layout autosave does not
    (`useLayoutAutosave.ts:119` calls `ProjectsApi.save(project, { silent: true })` directly), so autosave never flushes a draft.

F2. Toast (read). `projects.ts:196`: «`if (!silent) U.alert('i', 'Project Saved!', '');`». The third argument is the
    body, today empty. An optional `note?: string` in `opts` fills it: «Project Saved!» / «The semantics of X was saved
    with 2 errors.» Omitting it keeps the toast byte for byte.

F3. Lint at flush (read). The editor's lint is debounced (`TextualTab.tsx:2831`, `OPSEM_LINT_DELAY_MS`); the flusher must
    recompute `opsemProblems(text, mm)` synchronously rather than read `problems`, which may lag the last keystroke.

F4. Close guard (read). `MyRcDock.tsx:663-666` already refuses moves: «`if (!dockMoveAllowed({...})) { this.onDragStateChange(false); return; }`».
    A second refusal for `direction === 'remove'` when a guard registered for the tab id returns false is the same shape.
    The Text tab is `closable: true` (`openTextualTab.tsx:238`) so rc-dock's own X is shown; the Template editor's
    alternative (`closable: false` and its own close button, `TemplateEditorTab.tsx:27`) changes the title's look.

F5. Dialog (read). `U.dialog2(title, question, options: {txt, action?}[])` (`U.tsx:416`), used for «Unsaved changes»
    with three buttons at `Navbar.tsx:1301-1308`. `UnsavedChangesDialog.tsx` is the same text as a component, mounted by
    `ProjectEditor`; reusing it would need a host. `dialog2` needs none.

F6. beforeunload (read). `U.tsx:230-237`; bypass flag `U.shouldBypassBeforeUnload` set by programmatic navigation
    (`LeftBar.tsx:157`). A Semantics listener must check the same flag, or «Don't save» then navigating would prompt.

F7. Absence claims. No `beforeunload` handler reads a Semantics draft: `grep -rln beforeunload frontend/src` returned 5
    files (positive control: the search finds `U.tsx`, which has one), none in `codegen/` or `editor-v2/sim/`. No close
    guard exists for the Text tab: `grep requestClose` lists 5 files, the Text tab's is a bare `DockManager.closeTab`.

## 4. Proposal for Phase 2 (files)

| # | File | Change |
|---|------|--------|
| 1 | `components/editor-v2/sim/semanticsDrafts.ts` | additive: optional flusher per mark; `flushSemanticsDrafts()` → `{saved, errors}`; `hasAnySemanticsDraft()`; `semanticsUnloadHandler(bypass)` (pure, testable). Still no imports. |
| 2 | `codegen/textual/ui/TextualTab.tsx` | `SemanticsEditor`: register its flusher (editor value, synchronous lint, `onSave`); while dirty, a `beforeunload` listener reading `U.shouldBypassBeforeUnload`; a close guard for its tab id opening `U.dialog2` (Cancel, Discard, Save). Takes the `tabId` it already has upstream. |
| 3 | `common/libraries/saveProject.tsx` | flush before `ProjectsApi.save`; pass the error note. |
| 4 | `api/persistance/projects.ts` | `opts.note?: string` as the toast body (additive). |
| 5 | `components/dock/MyRcDock.tsx` | on `'remove'`, consult the guard of the tab id; refuse when it returns false. |
| 6 | new `components/dock/tabCloseGuards.ts` | `setTabCloseGuard(tabId, guard)`, `tabCloseAllowed(tabId)`, `closeTabUnguarded(tabId)` for the dialog's Save and Discard. |
| 7 | tests: `sim/__tests__/semanticsDrafts.test.ts`, `common/libraries/__tests__/saveProject.test.ts`, new `components/dock/__tests__/tabCloseGuards.test.ts` | red first. |

More than 5 files (rule 19): listed here for the GO.

## 5. Risks

- R1. A guard that vetoes also blocks `DockManager.closeTabsForEntity` (model deleted). The guard allows the close when
  the model is no longer in the lookup, so a deleted model never leaves a stale tab.
- R2. The dock layer (`MyRcDock.tsx`) is outside the simulator front; the guard is a map lookup per `'remove'`, no
  behaviour change for any tab that registers none.
- R3. Closing the whole project with only a Semantics draft dirty: `isProjectModified()` is false, so Close Project and
  Cmd+W close without asking and the draft is lost. Not in the three points; see Q3.
- R4. Flush order: `SetFieldAction` before `compressedState` is synchronous (H2) but not yet measured; the probe checks it.
- R5. Lane boundaries: no change to `SimulationPanel.tsx`, `SimInspector.tsx`, their scss, oracle tests.

## 6. Questions

1. Toast: note in the «Project Saved!» body via `ProjectsApi.save(..., {note})` (touches `projects.ts`), or a second toast from `saveProject.tsx` only? Recommended: the note, as the prompt says.
2. Close guard: veto in `PinnableDock.dockMove` with a guard registry (keeps rc-dock's X), or the Template editor's own close button? Recommended: the veto.
3. Should Close Project / Cmd+W (R3) also treat a Semantics draft as unsaved? Recommended: no, out of scope; ticket it.
