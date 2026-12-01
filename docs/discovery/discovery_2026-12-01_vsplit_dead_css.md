# Discovery — dead splitter CSS: the five items of Q5, re-measured before deletion

- Prompt-ID: P-2026-12-01-1226
- Prompt: `docs/prompts/claude_2026-12-01_1226_prompt_vsplit_dead_css.md`
- Session: a98ae41d-f8df-44d5-b216-de9cf6b8b60c
- Tree: `~/jjodel-w-vsdead`, branch `vsplit-dead`, HEAD `31fb4e5cc` (every read and run on this HEAD)
- Executor: Opus 5.5 (`claude-opus-5-5`)
- Runtime: dev server on port 3190 started by `lane-run probe`, Advanced mode, fixture `scene_3_DemoESM.jjodel`
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it re-reads the real files.

## 0. Answer in brief

All five items are still dead on `31fb4e5cc`: no TSX, probe, script or config reaches them, and the runtime
DOM count of each selector is 0 (§4). They can be deleted with nothing visible changing:

| Item | Rule to delete | Lines |
|------|----------------|-------|
| site 5 `.editor-split-divider` | nested in `.editor-split-container` | `frontend/src/components/editor-v2/EditorV2.scss:76-87` |
| site 6 `.editor-split__divider` | `&__divider` nested in `.editor-split` | `frontend/src/components/abstract/tabs/EditorSwitch.scss:93-104` |
| site 11 MTM `.separator` | `>.separator` nested in `.MTM-tab .editors` | `frontend/src/components/editors/mtm.scss:82-90` |
| `.tree-view-panel-resize-handle` | top-level rule and its comment | `frontend/src/components/editors/properties-with-tree-view.scss:832-867` |
| `style_ap.scss` | the whole file, 991 lines, no importer | `frontend/src/components/abstract/style_ap.scss` |

No bare `.separator` rule exists in any stylesheet of `frontend/src`: the only `.separator` selector is the MTM one.
The JSX that would render site 5 (`EditorV2.tsx:5717-5745`) stays: it is code, not CSS, and goes to a ticket.

## 1. Hypotheses under test

| # | Hypothesis | Verdict | Evidence |
|---|-----------|---------|----------|
| H1 | No component renders any of the five today | Holds | §3, searches with exit status and controls |
| H2 | No probe, smoke or book script under `frontend/scripts` (or elsewhere in the repo) names them | Holds | §3.6 |
| H3 | The MTM `.separator` rule is the only `.separator` selector, so deleting it touches nothing else | Holds | §3.3 |
| H4 | `style_ap.scss` still has no importer | Holds | §3.5 |
| H5 | The runtime DOM holds 0 instances in the states the shots cover | Holds | §4 (measured) |

## 2. Files read (full paths from the repo root)

`frontend/src/components/editor-v2/EditorV2.scss` (55-100), `frontend/src/components/editor-v2/EditorV2.tsx`
(5700-5745), `frontend/src/components/abstract/tabs/EditorSwitch.scss` (whole, 105),
`frontend/src/components/editors/mtm.scss` (50-110), `frontend/src/components/abstract/Dock.tsx` (400-415, 440-452),
`frontend/src/components/editors/properties-with-tree-view.scss` (795-870), `frontend/scripts/probe/vsplit-uniform.ts`
(1-134, 557-616), `docs/discovery/discovery_2026-11-19_vertical_splitters_inventory.md` (§0, §4 evidence 134-150, §9).

## 3. Findings (read; searches with BSD grep via `command grep`, exit status recorded)

### 3.1 Site 5, `.editor-split-divider`

- Rule, `EditorV2.scss:76-87`, nested in `.editor-split-container` (`:64`): `.editor-split-divider {` /
  `flex: 0 0 4px;` / `cursor: col-resize;` … `&:hover,` / `&:active {` `background: rgba(14, 165, 233, 0.4);`.
- The only writer of the class is `EditorV2.tsx:5729` `className="editor-split-divider"`, inside the branch
  `EditorV2.tsx:5717` `) : (editorMode === 'split' && classicSlot) ? (`.
- `classicSlot` has no caller: `command grep -rn -m 20 classicSlot src scripts`, filtered of `EditorV2.tsx`, prints
  only two comments, `EditorSwitch.tsx:282` «classicSlot/editorMode wiring intentionally dropped;» and
  `MetamodelTab.tsx:175` «Classic shutdown (Fase 5a): the M2 classicSlot was already dead». The control is the same
  search unfiltered, which finds the prop declaration `EditorV2.tsx:409` `classicSlot?: React.ReactNode;`.
- The siblings `.editor-split-container`, `.editor-split-classic`, `.editor-split-flow` sit in the same dead branch
  and in `EditorV2.scss:4731-4747` (the active-editor ring); they are not among the five and stay.

### 3.2 Site 6, `.editor-split__divider`

- Rule, `EditorSwitch.scss:93-104`, `&__divider {` nested in `.editor-split {` (`:20`): `width: 4px;`
  `cursor: col-resize;` `background: #e2e8f0;` … `&:hover {` `background: #0ea5e9;`.
- `command grep -rn editor-split src scripts index.html` (exit 0) lists no TSX with `editor-split__` nor
  `editor-split ` as a class: every TSX hit is `editor-split-container`, `-classic`, `-divider`, `-flow` in
  `EditorV2.tsx`. A BEM name built by concatenation would still carry the stem `editor-split`, so this search covers
  it. The other `&__*` elements of `.editor-split` are equally unrendered; only `__divider` is in scope.

### 3.3 Site 11, MTM `.separator`

- Rule, `mtm.scss:82-90`, `>.separator{` nested in `.editors` inside `.MTM-tab{` (`:1`): `order: 2;` `width: 1ic;`
  … `cursor: col-resize;`.
- The writer `MTM.tsx:406` `<div className={'separator'}/>` lives in `MTMEditor`, mounted only through `MTM`.
  `MTM` (`editors/MTM`) is imported once, `Dock.tsx:20`, and used once, `Dock.tsx:406`
  `const mtm = {id: id(), title: <TabHeader tid={tid()}>Languages</TabHeader>, …}`; `command grep -n '\bmtm\b'
  Dock.tsx` finds that line only, so the const is never placed in a layout. `Dock.tsx:446-449` «the right dock child
  (editors group — Properties, Node, Console, MTM, Logger) is no longer built» / «the editors tab consts above are
  still left in place (orphaned)». Control: the same search finds the import line of `MTM` and the test mock
  `dockSecondTabEvents.test.ts:31`.
- `.separator` as a selector: `command grep -rn separator src scripts --include=*.scss --include=*.css` (exit 0)
  lists `.toolbar-separator`, `.section-separator`, `.path-separator`, `.style-separator`, `.events-separator`,
  `&__separator` (BEM) and comments; the only bare `.separator` is `mtm.scss:82`. The TSX search for `'separator'`
  as a class lists only `MTM.tsx:406`.

### 3.4 `.tree-view-panel-resize-handle`

- Rule, `properties-with-tree-view.scss:837-867`, with its comment `:832-836` «Resize handle: lato sinistro del tree
  panel (verso le properties).».
- `command grep -rn tree-view-panel-resize src scripts` (exit 0) prints the rule and a comment, `:801` «Anchor for
  the absolute-positioned resize handle (vedi .tree-view-panel-resize-handle)», and no TSX. Concatenation: the
  TSX search for `tree-view-panel|panel-resize|-panel-${` finds `tree-view-panel-container`, `-scroll`, `-body`,
  `-fade`, `-vsplit`, the JjTL `*-panel-resize-handle`, and `PropertiesWithTreeView.tsx:996`
  `className="properties-panel-resize-handle"` (the control), never a built `tree-view-panel-…-handle`.
- The `:801` comment and its `position: relative` stay (rule 8; the anchor serves other children too).

### 3.5 `style_ap.scss`

- 991 lines, last touched `85c4398f6` (2026-08-21, a token sweep).
- `command grep -rn -m 10 style_ap src scripts index.html vite.config.* package.json tsconfig*.json`: exit 1.
  Control, same tool: `abstract/style.scss` and `./style.scss` find `Dock.tsx:1` `import './style.scss';` and others.
  No `import.meta.glob` anywhere in `src` (exit 1 on the pattern), so no glob can pull it in.

### 3.6 Outside `frontend/src`

`command grep -rl` of `style_ap|editor-split-divider|editor-split__divider|tree-view-panel-resize-handle|MTM-tab`
over the whole repo, excluding `node_modules`, `.git`, `docs`, `dist`, `.agent-logs`: six files, all under
`frontend/src` (the five stylesheets or writers above, and `_form-system.scss:783`, `.MTM-tab .monaco-editor-wrapper`,
not in scope). The same pattern over the scripts kept under `docs` (`*.ts`, `*.mjs`, `*.js`, `*.cjs`, `*.py`,
`*.sh`): exit 1. No probe, smoke or book script names any of them.

## 4. Runtime (measured, port 3190, HEAD `31fb4e5cc`)

`frontend/scripts/smoke/_tmp_vsdead_shots.ts` (gitignored scratch, run by `lane-run probe`, exit 0), 1600x1000,
counts `document.querySelectorAll(sel).length` in three states, mouse parked at the bottom:

| Selector | M1 canvas + Properties/tree | M2 canvas + Properties/tree | JjTL editor |
|----------|----:|----:|----:|
| `.editor-split-divider` | 0 | 0 | 0 |
| `.editor-split__divider` | 0 | 0 | 0 |
| `.editor-split`, `.editor-split-container` | 0 | 0 | 0 |
| `.MTM-tab`, `.MTM-tab .separator` | 0 | 0 | 0 |
| `.tree-view-panel-resize-handle` | 0 | 0 | 0 |
| control `.properties-panel-resize-handle` | 1 | 1 | 0 |
| control `.tree-view-panel-container` | 1 | 1 | 0 |

The controls read 1 where the panel is open, so the count runs and sees the live DOM. `vsplit-uniform.ts` on the
same HEAD, port 3190, scenarios A..F: 408 PASS, 1 FAIL, exit 1; the FAIL is `script-tab: visible
.script-tab__handle` (scenario E), on the untouched tree, not one of the five. Its 30 crops and the six panel shots
are the baseline in `~/.jjodel-lanes/P-2026-12-01-1226/shots/baseline/`. Load average above 20 throughout
(50 at start, over 400 during the probe).

## 5. Dependencies and risks

- Rule 8 of `CLAUDE.md`: the `:801` comment in `properties-with-tree-view.scss` names the deleted rule and stays.
- `.editor-split-*` and the `.editor-split` BEM block outlive their dividers: dead too, but out of this prompt.
- Baseline probe: `vsplit-uniform.ts` reports one FAIL in scenario E, `script-tab: visible .script-tab__handle`,
  on the untouched tree; it is not one of the five and stays a pre-existing fact of this HEAD.

## 6. Questions

1. The dead JSX branch `EditorV2.tsx:5708-5745` (`classicSlot`) and the rest of the dead `.editor-split*` CSS:
   a later lane? (ticket in the log entry)
