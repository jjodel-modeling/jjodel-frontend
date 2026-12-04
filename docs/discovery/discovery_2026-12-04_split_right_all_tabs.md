# Discovery: Split Right on every tab kind, textual tabs included

Prompt: P-2026-12-04-1809 (`docs/prompts/claude_2026-12-04_1809_prompt_split_right_all_tabs_discovery.md`)
Chat: C-2026-12-04-2354. Lane: discovery, read-only on product code.
Branch `split-right-all-tabs`, base `90fcc97c9`. Sessions: 183fb60c (evidence and probes), continued after a context ceiling (this report, then section 6 and section 4 rewritten on resume, unattended).
Coordinated with P-2026-12-02-0953 (canvas overlays in split view, `~/jjodel-w-ovlsplit`, branch `canvas-overlays-split`); its report, commit `8be9ec157`, is read in section 6.

All paths below are relative to `frontend/src/` unless they start with `docs/` or `frontend/`.

## 0. Answer in brief

- **Tab kinds.** An editor group (rc-dock group `models`) hosts eight kinds: model canvas, metamodel canvas, Text (`txt_`), New model from text (`txt_new_`), JjScript script (`jjs_`), JjTL (`jjtl_`), Documentation (`doc_` and Jodie's `documentation`), Instance manager (`mgr_`). Split Right is offered today only on the two canvas kinds. Generator tabs live in their own `codegen` group beside the canvas, not in an editor group. The dashboard is an overlay, settings is a modal, the viewpoint editor is the right panel, the JjEL console is inside Jodie, EBNF and Syntax are modes of the Text tab: none of them is a tab of an editor group.
- **Why not today.** One gate, not many: `splitRightOf` builds the copy through `makeModelTab`, which only knows canvas tabs, and the artifact predicate that makes a group active accepts only `DModel` ids. The tab id scheme (`modelTabId.ts`) and the move veto (`dockMoveAllowed`) are already kind-agnostic: measured by probe.
- **Text ownership.** No textual kind shares a Monaco model today. Every `<Editor>` is mounted without `path`, so each mount gets its own model, disposed by `@monaco-editor/react` on unmount. ScriptTab, JjTL and Documentation hold their text in React state; the Text tab holds its pending edit and sync base in refs; the generator tab creates one model per mount itself. All five need the ownership refactor before a VS Code split. The Instance manager has no text and can split as soon as the mechanism exists.
- **Shared document layer.** One new pure module (`components/abstract/tabs/textDocuments.ts`, no `joiner` import) keyed by `modelOfTabId(tabId)`, with `acquire/release` reference counting and dispose at zero; editors pass `path` and `keepCurrentModel` (probe: without `keepCurrentModel` the first unmount disposes the model under the second editor). It never meets the canvas sync registers: those are already ref-counted per model (R-MT-29) and text tabs do not import `syncState`.
- **Non-splittable.** Alfonso's preference holds on all three items: the dashboard and settings are not tabs at all (overlay, modal), and the only dialog rendered as a tab is New model from text. Added, each with its reason: side panels and the viewpoint editor (not editor-group tabs), generator tabs in v1 (one Monaco model for every template; question). The command is hidden, not disabled, as the Toolbar does today.
- **Plan.** Five slices with disjoint file sets, after P-2026-12-02-0953 merges. No critical-zone file touched (`useJjomSync.ts`, `portDistribution.ts`, `canvasToJjom.ts`, `syncState.ts`). Shared with the overlay lane P-2026-12-02-0953: `DockManager.tsx` only, in different functions (it changes `refreshCanvasSplit` and adds `railPane` to `CanvasSplit`; this lane changes `splitRightOf`, the predicate, `open`, `openTransformation`). S1 rebases on its merge and depends on its `railPane` for a canvas beside a text tab (section 6).

## Hypothesis being falsified

"Split Right is a canvas feature: extending it to other kinds needs a new id scheme, a new move veto and changes to the canvas sync registers." Falsified on all three counts by the probes below; what is really missing is a copy factory per kind and, for textual kinds, document ownership.

## Objective

The five questions of the prompt: tab kinds, text ownership, shared document layer, non-splittable kinds, plan; and, on resume, the coordination with P-2026-12-02-0953 (section 6).

## Files read (full paths)

Under `/Users/alfonso/jjodel-w-splitall/frontend/src/`:
`components/abstract/DockManager.tsx`, `components/abstract/Dock.tsx`, `components/abstract/DockLayout.tsx`, `components/dock/MyRcDock.tsx`,
`components/abstract/tabs/TabDataMaker.tsx`, `components/abstract/tabs/EditorSwitch.tsx`, `components/abstract/tabs/modelTabId.ts`, `components/abstract/tabs/dockGroups.ts`, `components/abstract/tabs/groupPersistence.ts`, `components/abstract/tabs/ScriptTab.tsx`, `components/abstract/tabs/DocumentationTab.tsx`, `components/abstract/tabs/InstanceManagerTab.tsx`, `components/abstract/tabs/instanceManagerModel.ts`,
`components/editor-v2/Toolbar.tsx`, `components/editor-v2/sync/syncState.ts`,
`codegen/textual/ui/TextualTab.tsx`, `codegen/textual/ui/textualMonaco.ts`, `codegen/textual/ui/openTextualTab.tsx`,
`codegen/ui/TemplateEditorTab.tsx`, `codegen/ui/generatorTabs.ts`, `codegen/ui/openTemplateEditor.ts`, `codegen/ui/canvasSelection.ts`,
`jjtl/components/JjtlDevelopmentEnv.tsx`, `jjtl/editor/JjtlEditor.tsx`,
`components/Jodie/Jodie.tsx`, `components/Jodie/console/providers/jjelProvider.ts`,
`components/editor-v2/utils/canvasSplit.ts` (1-30), `components/abstract/style.scss` (1104-1122), `components/abstract/DockManager.tsx` (36-71 on resume).
Overlay lane: `canvas-overlays-split:docs/discovery/discovery_2026-12-02_canvas_overlays_split_view.md` (commit `8be9ec157`, worktree `/Users/alfonso/jjodel-w-ovlsplit`), read whole with `git show` from this tree.
Library: `frontend/node_modules/@monaco-editor/react` 4.7.0 (bundled `dist/index.mjs`, unmount path).

Probes (both green, mutation bench run on each):
- `docs/discovery/harness/probe_2026-12-04_split_all_tab_ids.test.ts`: 6/6.
- `docs/discovery/harness/probe_2026-12-04_split_all_monaco_models.test.ts`: 3/3.

Run from `frontend/` with `node scripts/run-quiet.mjs LABEL -- node node_modules/vitest/vitest.mjs run --root ../docs/discovery/harness --globals --environment node <name>`. Vitest leaves `docs/discovery/harness/node_modules/.vite`; it was deleted after the run.

## 1. Tab kinds

Group `models` (an editor group) unless noted.

| Kind | Component, id | Opened by | Split Right today | Why not |
|---|---|---|---|---|
| Model canvas | `ModelTab`, `<modelId>` and `<modelId>~tab<N>` | TabDataMaker.tsx:20-43; Tree View «Open beside» DockManager.openModelTabBeside :336 | yes (R-MT-30, R-MT-31): EditorSwitch.tsx:263 `splitRight` to Toolbar.tsx:1420-1431 | |
| Metamodel canvas | `MetamodelTab`, same scheme | TabDataMaker.tsx:20-43 | yes | |
| Text | `TextualTab`, `txt_<modelId>` | openTextualTab.tsx:93-123 | no | no copy factory; text ownership per mount (section 2) |
| New model from text | `NewTextualTab`, `txt_new_<mmId>` | openTextualTab.tsx:142-172 | no | creation form, see section 4 |
| JjScript script | `ScriptTab`, `jjs_<id>` | TabDataMaker.tsx:74-83, DockManager.openScript :259 | no | no copy factory; text in React state |
| JjTL | `JjtlDevelopmentEnv`, `jjtl_<id>` | DockManager.openTransformation :665-787 | no | content built from closures passed by the caller (ProjectEditor): a copy needs them cached; text in React state |
| Documentation | `DocumentationTab`, `doc_<projectId>`; Jodie's `documentation` (group `editors`, placed in the active models panel by `open`) | DockManager.openDocumentation :503-559; TabDataMaker.tsx:89-99, Jodie.tsx:868-870 | no | no copy factory; edit buffer in React state |
| Instance manager | `InstanceManagerTab`, `mgr_<modelId>` (`MANAGER_TAB_PREFIX`, instanceManagerModel.ts:27) | TabDataMaker.tsx:59-68 | no | no copy factory only: no text, store-driven, local UI state |
| Generator (group `codegen`) | `TemplateEditorTab`, `closable:false`, `cached:true` | openTemplateEditor.ts:61-131, generatorTabs.ts:37 | not an editor group | has its own split beside the canvas, `dockBeside` 'right' (canvasSelection.ts:77-98) |

Not tabs of an editor group: dashboard (overlay, R-MT-34, DockManager :203-219); settings (modal, `settingsModal.openSettings`); viewpoint editing (right panel, TabDataMaker.tsx:85-87, DockManager.openViewpoint :572); JjEL console (inside Jodie, `components/Jodie/console/providers/jjelProvider.ts`); EBNF and Syntax (modes inside the Text tab); side panels Metadata, Node, Collaborative (group `editors`, Dock.tsx:394-400). Unused: `TestTab` (only DockLayout.tsx), `PersistanceTab` (no importer).

### 1.1 The single gate

Split goes through `splitRightOf`, which only builds canvas tabs (DockManager.tsx:365-369):

```ts
private static splitRightOf(group: PanelData, modelId: string, viewpointId: string | null): boolean {
    const dock = DockManager.dock;
    if (!dock || dock.getLayout()?.maxbox?.children?.length) return false;
    const tab = DockManager.makeModelTab(modelId, viewpointId);
    if (!tab) return false;
```

and the active-group predicate accepts only models and metamodels (DockManager.tsx:790-792):

```ts
// Only a model's or a metamodel's tab makes its group the active one (P-2026-11-19-2236): the test `open` uses, on the model of the tab id.
const isArtifactTabId = (tabId: string): boolean => (store.getState() as any).idlookup?.[modelOfTabId(tabId)]?.className === 'DModel';
setArtifactTabPredicate(isArtifactTabId);
```

The id scheme is kind-agnostic (modelTabId.ts:12-25, verbatim `nextModelTabId`: `if (!openTabIds.includes(modelId)) return modelId;` then `${modelId}${FURTHER_TAB_INFIX}${n}`). Probe `split_all_tab_ids`: `nextModelTabId`/`modelOfTabId` round-trip a `~tab<N>` second id for `txt_`, `txt_new_`, `jjs_`, `jjtl_`, `doc_`, `mgr_`.

The move veto lets `right` through for any models-group tab while splitting (dockGroups.ts:131-132):

```ts
case 'right':
    return !!q.splitting && q.targetGroup === MODELS_GROUP;
```

It does not look at the kind: no change needed. Generator tabs (`codegen`) are not policed by it and their panel is not an editor group (`isModelGroup`).

Two consequences measured by the probe on today's predicate: a group holding only a text tab never becomes the active group (R-MT-32, `noteActiveTab` dockGroups.ts:59), and it is dropped on persistence by `buildGroupsRecord` (groupPersistence.ts:186-206, artifact tabs only, R-MT-33). With the predicate widened to the editor kinds both positive controls pass. Mutation `setArtifactTabPredicate(undefined)`: 1 red.

### 1.2 Where the button lives

Only the canvas Toolbar shows it, and only when given a handler (Toolbar.tsx:1420-1428):

```tsx
{onSplitRight && (
    <div className="toolbar-commands">
        {/* Split Right (R-MT-30): the only way to make an editor group, as in VS Code. */}
        <button
            className="toolbar-commands__btn"
            onClick={onSplitRight}
            aria-label="Split editor right"
            title="Split Right"
```

The Text tab uses `EditorBar` (the only other `EditorBar` user besides Toolbar). Script, JjTL, Documentation and Instance manager have their own toolbars. rc-dock `panelExtra` (a strip-level button, as VS Code puts it) is not used: the only hit in `frontend/src` is a commented block at `components/abstract/DockLayout.tsx:62` (`command grep -rn panelExtra frontend/src`, exit 0, the hit itself is the control); the main dock and `MyRcDock.tsx:295` pass only `groups`.

## 2. Text ownership

Probe `split_all_monaco_models` (headless Chromium, esbuild through `createRequire(frontend/package.json)`, Monaco replaced by a recorder via `loader.config({ monaco })`) measured `@monaco-editor/react` 4.7.0 `<Editor>`:
1. without `path`: one model per editor (today's TextualTab, ScriptTab, DocumentationTab);
2. two editors with the same `path`: one shared model (`getModel(uri) || createModel`), and the FIRST unmount disposes it under the other (unmount: `keepCurrentModel ? saveViewState : getModel().dispose()`);
3. with `keepCurrentModel`: shared and never disposed by the library (the owner must dispose it, else a leak).
Mutation (add `keepCurrentModel` to case 2): red. Declared limit: the behaviour of real Monaco after a dispose under a live editor was not measured, only that the dispose happens.

| Kind | Where the text lives | Monaco model | Undo | Dirty | Diagnostics | Save | Split ready |
|---|---|---|---|---|---|---|---|
| Text | truth is the D-layer model, the text is a print (`modelReading`, TextualTab.tsx:1234); pending edit, status, stale, sync base in React state and refs (:1264-1299); syntax draft `useSyntaxDraft` per component (:1273) | `<Editor defaultValue={view.text}>` without `path` (TextualTab.tsx:2187-2189), one per mount, disposed by the library | Cmd+Z is the app's UndoAction when no pending edit (`APP_UNDO_KEY`, :1990-1994), else Monaco's per-model stack | pending edit per component | `setModelMarkers` by owner (:1399, owners :1108-1114); identity decorations are MODEL decorations (`m.deltaDecorations` :1330, :1450), ids in each component's ref | apply writes the D-layer | needs refactor |
| JjScript | `useState(entry?.text ?? '')` (ScriptTab.tsx:106), `savedText`, follows the store when clean (:115-121) | `<Editor value={text}>` without `path` (:372-379) | Monaco per model | `text !== savedText` per component | markers :185 | writes the store entry | needs refactor |
| JjTL | `useState(initialCode)` (JjtlDevelopmentEnv.tsx:92) | `monaco.editor.create(container, { value, ... })` (JjtlEditor.tsx:113-119), implicit model, only `editor.dispose()` (:151) | Monaco per model | keystrokes debounced into the store via `onCodeChange` (DockManager.tsx:699-741) | markers owner `'jjtl'` (JjtlEditor.tsx:77) | through the store | needs refactor |
| Documentation | `editContent` useState (DocumentationTab.tsx:565); view mode reads the store | `<Editor value={editContent}>` markdown (:1058-1063) | Monaco per model | edit mode per component | none | writes the store | needs refactor (edit mode); view mode splits as is |
| Generator | drafts in useState (TemplateEditorTab.tsx:369), `dirtyCounts` keyed by tabId (:154-170) | own `monaco.editor.createModel` and dispose per mount (:596-630), one model for every template | Monaco per model, shared by all templates | per tab | own | own | needs refactor and per-template documents |
| New model from text | only in Monaco, `defaultValue ""` (TextualTab.tsx:2632-2638) | per mount | Monaco | n/a | n/a | creates a model | not splittable (section 4) |

ScriptTab, verbatim (ScriptTab.tsx:106): `const [text, setText] = useState<string>(entry?.text ?? '');`. Text tab, verbatim (TextualTab.tsx:2187): `<Editor width="100%" height="100%" language={ui.TEXTUAL_LANGUAGE_ID} defaultValue={view.text}`. JjtlEditor, verbatim (:113-115): `const editor = monaco.editor.create(containerRef.current, { ...jjtlEditorOptions, value,`.

### 2.1 Text tab: what breaks with two editors on one model

- Session map keyed by `ITextModel` (textualMonaco.ts:140-188): a second session on the same model overwrites the first, and the dispose guard keeps only the last.
- Reveal and Pin pick the first editor on the URI, not the hovered one (textualMonaco.ts:286-293): `const editor = monaco.editor.getEditors().find(e => e.getModel()?.uri.toString() === uri);`.
- Identity decorations are model decorations with ids held per component: two components on one model would double them.

What already works: another tab's model change reprints a clean text (`onModelPrint`, TextualTab.tsx:1960-1970). So two independent Text tabs on one D-layer model already behave as two projections, each with its own buffer. VS Code semantics (one shared pending buffer, one undo stack, one dirty flag) need the document layer.

### 2.2 Instance manager

No text: the store is the truth, the component keeps only local UI state. Two instances are two views of the store. Ready as soon as the mechanism of slice S1 exists.

## 3. Shared document layer

Smallest layer: one pure module, `components/abstract/tabs/textDocuments.ts`, importing neither `joiner` nor UI (so the bench can execute it, CLAUDE.md §5 sub-rule on source-text tests).

- **Key**: `modelOfTabId(tabId)`, the base tab id. Kind-agnostic (probe 1), so `txt_X` and `txt_X~tab2` resolve to one document.
- **API**: `acquire(key, monaco, init) -> { model, doc, release }`. First acquire creates the `ITextModel` with URI `jj://<kind>/<subject>` and the document entry; each acquire increments the count; `release` decrements; at zero the model is disposed and the entry deleted.
- **Editors** pass `path={uri}` and `keepCurrentModel` to `<Editor>` (probe 2: without `keepCurrentModel` the first unmount disposes the shared model; probe 3: with it the owner must dispose, which the count does). JjTL and Generator create the model through the layer and attach it with `editor.setModel`.
- **Document-level state** moves into the entry: pending edit and dirty, sync base, identity decoration ids, the markers writer (one per document, not per editor), syntax draft, Script `savedText`, JjTL code, Documentation edit buffer. Undo follows: Monaco's stack is per model, so it is shared once the model is.
- **View-level state** stays per editor: cursor, selection, scroll, folding, find widget, canvas highlight (an editor decoration collection, not a model one), outline open.
- **textualMonaco** fixes: session map keyed by editor (or a set per model); Reveal and Pin go to the editor that raised the hover.
- **Close and save**: closing one editor releases; the last release with a dirty document asks, as today's single tab does. Save belongs to the document.

### 3.1 Meeting the sync registers

R-MT 2026-11-19 requires that closing an editor whose model is still open elsewhere must not empty the registers. The canvas registers are already ref-counted per model (syncState.ts:215-262, `releaseModelRegistries`, R-MT-29). Text tabs never touch them: control `command grep -rl sync/syncState components/editor-v2/hooks` = 7 files; the same search over `codegen jjtl components/abstract/tabs components/Jodie` = 0, exit 0. The document layer meets the canvas only through the D-layer (the Text tab apply writes the model, the canvas reacts through the existing sync), never through the registers. Its own count is the analogue of R-MT-29 for text: closing one of two editors on a document leaves the model, the markers and the pending edit alive.

## 4. Non-splittable kinds

### 4.1 Against Alfonso's preference

Alfonso's list (2026-11-20 and the prompt): the project dashboard, settings, dialogs rendered as tabs. Checked against the real kinds of section 1:

| Alfonso's item | What it is in the code | Verdict |
|---|---|---|
| Project dashboard | An overlay over the dock, not a tab (R-MT-34, DockManager.tsx:203-219) | Kept. It is already outside every editor group, so there is nothing to hide: the preference holds by construction, full screen as he wants. |
| Settings | A modal (`settingsModal.openSettings`), not a tab | Kept. Same as the dashboard: no tab, no command. |
| Dialogs rendered as tabs | Exactly one kind in the code: New model from text (`NewTextualTab`, `txt_new_<mmId>`) | Kept, and named. Every other dialog is a modal. |

So the preference holds on all three items, with no change of argument. Of the three, only the third corresponds to a real tab, and so to a real command to hide.

### 4.2 Kinds added to the list, with the reason for each

| Kind | Why not splittable | Reversible later? |
|---|---|---|
| New model from text | A creation form: its text lives only in Monaco (`defaultValue ""`, TextualTab.tsx:2632-2638) and its commit creates a model. Two copies would be two forms that can each create a model from a half-typed text. It is Alfonso's third item made concrete, not a new item. | No reason to: once the model exists it opens as a Text tab, which splits. |
| Side panels Metadata, Node, Collaborative | rc-dock group `editors` (Dock.tsx:394-400), not `models`: they are not editor groups and `dockMoveAllowed` lets them anywhere. They show the current selection, so a copy would show the same thing twice. | No. |
| Viewpoint editor | Not a tab: the right panel (TabDataMaker.tsx:85-87, DockManager.openViewpoint :572). Listed only because the prompt names "viewpoint editors". | No. |
| Generator tab (v1) | Own group `codegen` beside the canvas, `closable:false`, `cached:true` (openTemplateEditor.ts:61-131), already split from its canvas by `dockBeside` (canvasSelection.ts:77-98). Its single Monaco model serves every template (TemplateEditorTab.tsx:596-630) and drafts are keyed by tabId (:154-170): splitting needs per-template documents first, the largest refactor of section 2. | Yes, after S2's layer; question 5. |

The table of section 1 has no other kind: the JjEL console is inside Jodie and EBNF and Syntax are modes of the Text tab, so they split with it.

### 4.3 How the UI shows it

The command is hidden where the kind is not splittable, not shown disabled, as the Toolbar already omits the button without `onSplitRight` (Toolbar.tsx:1420). A disabled icon on a creation form or on a generator tab would suggest a missing feature where there is a design choice.

## 5. Plan

All slices after P-2026-12-02-0953 merges. Disjoint file sets; S2 to S5 depend on S1, and S3 to S5 on the layer of S2.

| Slice | Content | Files | Gates |
|---|---|---|---|
| S1 mechanism | tab-kind table (splittable, copy factory, counts for active group, persisted) in a new pure module with tests; `DockManager.splitRight` generalised to any splittable kind (copy id through `nextModelTabId`); R-MT-32 predicate widened to editor kinds (needs Alfonso, amends R-MT-32); `open` rule G3 for splittable kinds; Instance manager offered first (no text) | `components/abstract/DockManager.tsx`, `components/abstract/tabs/dockGroups.ts` (maybe untouched), new `components/abstract/tabs/tabKinds.ts` + test, `components/abstract/tabs/InstanceManagerTab.tsx` | typecheck, build, vitest `components/abstract/tabs`, smoke: split a manager, close one copy |
| S2 layer + Text | `textDocuments.ts` + tests; Text tab on the layer; textualMonaco fixes; Split Right in the right zone of the Text tab `EditorBar` | new `components/abstract/tabs/textDocuments.ts` + test, `codegen/textual/ui/TextualTab.tsx`, `codegen/textual/ui/textualMonaco.ts`, `codegen/textual/ui/openTextualTab.tsx` | as S1 plus vitest `codegen/textual`; smoke: edit in one copy, see the pending edit in the other, close one, the other keeps it |
| S3 Script | ScriptTab on the layer, markers one per document | `components/abstract/tabs/ScriptTab.tsx` | as S2 |
| S4 JjTL | JjtlDevelopmentEnv and JjtlEditor on the layer; `openTransformation` caches the caller's closures so a copy can be built | `jjtl/components/JjtlDevelopmentEnv.tsx`, `jjtl/editor/JjtlEditor.tsx`, `components/abstract/DockManager.tsx` (openTransformation only) | as S2 plus vitest `jjtl` |
| S5 Documentation | edit mode on the layer | `components/abstract/tabs/DocumentationTab.tsx` | as S2 |

`DockManager.tsx` appears in S1 and S4: they are sequential, not parallel. Critical zone: none of `useJjomSync.ts`, `portDistribution.ts`, `canvasToJjom.ts`, `syncState.ts` is touched; no Layer Impact Report owed. Shared files with P-2026-12-02-0953: section 6.

S1 also owes a width check: the overlay lane measured three groups at 1440 px leaving group 0 at 200 px, below the 280 px minimum of R-MT (its report, section 2, side finding). `splitRightOf` should refuse a split that would leave any group under 280 px, for every kind. Not measured here.

## 6. Coordination with P-2026-12-02-0953

Source: `docs/discovery/discovery_2026-12-02_canvas_overlays_split_view.md` on branch `canvas-overlays-split` (commit `8be9ec157`), read with `git show`. Its fix touches four files: `components/editor-v2/EditorV2.tsx` (class `editor-v2--off-rail`, `paneUnderRail`), `styles/tokens/_layout.scss`, `components/abstract/DockManager.tsx` (`refreshCanvasSplit`), `components/editor-v2/utils/canvasSplit.ts` (optional field `railPane` on `CanvasSplit`, helper `railPaneOf(rows)` with a vitest test); `simulation-panel.scss` too if its Q2 is accepted.

### 6.1 Lines shared, slice by slice

| Slice | Overlay lane's lines | This lane's lines | Same lines? |
|---|---|---|---|
| S1 | `DockManager.refreshCanvasSplit` (DockManager.tsx:48-66 on this base) and `CanvasSplit` (canvasSplit.ts:7-12) | `splitRightOf` (:365-380), `splitRight`, `makeModelTab`, `open` rule G3, the artifact predicate (:790-792); new `tabKinds.ts` | Same file, different functions. No hunk overlaps. `canvasSplit.ts` is not in S1. |
| S2 to S5 | none | TextualTab, textualMonaco, openTextualTab, ScriptTab, JjTL files, DocumentationTab, new `textDocuments.ts` | No shared file. |
| S4 | as S1 | `openTransformation` (DockManager.tsx:665-787) | Same file, different function. |
| none | `EditorV2.tsx`, `EditorV2.scss`, `_layout.scss`, `simulation-panel.scss` | not touched by any slice | n/a |

No slice of this lane edits `refreshCanvasSplit`, `CanvasSplit` or `paneUnderRail`. What `refreshCanvasSplit` does today with a group whose active tab is not a canvas is already the behaviour this lane needs (verbatim, DockManager.tsx:50: «a group whose active tab is no canvas is a group without canvas, not the end of the split (Q6)»): rows are every `models` panel, panes only the canvases.

### 6.2 How the slices rebase

1. The overlay fix merges first, as both prompts say.
2. S1 rebases on it. The rebase is textual only (other functions in `DockManager.tsx`); after it, S1 reads `railPane` and does not redefine it. Gate after the rebase: the overlay lane's `railPaneOf` test and its probe OV-1 rows stay green with S1 in.
3. The overlay lane's item 3 (`railPane` by dock row, `[canvas, textual] -> null`) is exactly what a split of a canvas and a text tab, the first thing S1 and S2 make possible, needs: without it, the last canvas would be treated as under the rail while a text tab is. This lane depends on it; it does not need to duplicate it.

### 6.3 Interactions to check in the smoke of S1 and S2 (read, not measured)

- **Rail over a text tab.** `components/abstract/style.scss:1108-1119` gives the last `models` panel `margin-right: var(--jj-rail-width)` and widens its `.dock` by the rail, «The last panel's content runs under the rail as in a single tab», whenever a later panel holds an `.editor-v2`. When the last group's active tab is a Text, Script, JjTL or Documentation tab, its right 360 px would sit under the rail, including Monaco's scrollbar and minimap. The overlay fix does not cover it: `--jj-canvas-right-inset` has no reader in the textual editors. Owner to decide (question 6).
- **Palette collapse.** `refreshCanvasSplit` collapses the palette when the active group shows no canvas (`!!activeRow && !activeCanvas && panes.length > 0`, :65). Widening R-MT-32 (question 2) makes that path common: a click in a text group collapses the palette of the canvas group. This is the R-MT-30 Q6 design, so the behaviour is intended, but it becomes visible far more often.
- **Overlay class per pane.** `editor-v2--off-rail` is per `.editor-v2`; a text tab has none, so nothing changes for it.

## Risks

- Disposing the shared model under a live editor (probe 2) is the failure a missing `keepCurrentModel` produces: a test of the layer must pin it.
- Leak if a path forgets `release` (probe 3): the count is the only owner.
- Widening R-MT-32 changes where `open` puts a model opened from the Tree View when a text tab's group is active: a behaviour change for canvases too.
- JjTL copy needs the ProjectEditor closures: a copy built after the caller unmounted would hold stale callbacks.
- `DockManager.tsx` is shared with the overlay lane (section 6): different functions, but S1 must rebase on its merge and rerun its `railPaneOf` test and probe.
- Rail over a text tab in the last group (section 6.3): read, not measured.
- A third group can leave a group under the 280 px minimum (measured by the overlay lane): S1's width check.

## Questions for Alfonso

1. Text tab semantics: VS Code shared buffer (one pending edit seen by both editors) or two projections (each editor its own pending edit, the store reprints the clean one; works today).
   Recommended: shared buffer, as the request says, through the document layer.
2. Widen R-MT-32 so a text, script, JjTL or Documentation tab makes its group the active one, as in VS Code.
   Recommended: yes, for every splittable kind.
3. Persist split groups that hold only textual tabs (R-MT-33 v1 drops them on reload).
   Recommended: not in v1; the group closes on reload, documented.
4. Where the command shows for kinds without `EditorBar` (Script, JjTL, Documentation, Instance manager).
   Recommended: one icon at the right end of each kind's own toolbar, same `bi-layout-split`, title «Split Right».
5. Generator tab splittable.
   Recommended: no in v1.
6. When the last group shows a Text, Script, JjTL or Documentation tab, the rail column covers its right 360 px (`style.scss:1108-1119`, read, not measured). Who fixes it, and how?
   Recommended: S2 measures it in its smoke; if confirmed, the rule in `style.scss` keeps the rail's column but stops widening the last panel's `.dock` under the rail when its active tab is not a canvas, as a slice of this front after the overlay fix, not inside the overlay lane.
