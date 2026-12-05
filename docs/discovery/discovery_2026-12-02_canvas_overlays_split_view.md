# Canvas overlays drift in split view: discovery

- Prompt-ID: P-2026-12-02-0953 (chat C-2026-12-04-2354, continues C-2026-12-02-0953)
- Session: e173776e-ccf3-4ae5-b41c-2aab915662a4, lane `canvas-overlays-split`, tree `/Users/alfonso/jjodel-w-ovlsplit`, HEAD `5df3120b1`
- Executor: Opus 5.5 (`claude-opus-5-5`)
- Read-only on product code. This report is a set of hypotheses with evidence, not a reference: whoever acts on it re-reads the files.
- Measured on HEAD `5df3120b1`, dev server on port 3093 (lane-run probe), Chromium 1440x900, light theme, the DCN drone export (`~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel`), M1 model `drone`, a simulation run created by Reset.

## 0. Answer in brief

- **One mechanism, for the switch and the MiniMap.** Both overlays sit at `right: calc(var(--jj-canvas-right-inset) + 16px)`. That variable is one number for the whole page, the rail width plus 8 (368 px here), written on `<body>` by `PropertiesWithTreeView.tsx:721`. The rail covers only the last group (`style.scss:1112-1119`), so every other pane reserves 368 px for a rail that is not there. Measured: in the left pane the switch is 384 px from the pane's right edge instead of 16. At 1440 px it sits at x = -18, off the pane's left edge and under the palette. After a 200 px divider drag it sits at x = -218. On a wider window the same 384 px puts it near the middle of the screen, which matches the report.
- **Why the right pane is fine:** it is the last pane. Its content runs under the rail (`style.scss:1112-1119`), so the body inset is true for it.
- **Why the MiniMap looked fine:** the MiniMap was patched once (P-2026-11-08-1729), but only for `.dock-panel:first-child` (`EditorV2.scss:4651-4653`, `right: 16px !important`). The switch, added later, never got that patch. With three groups the middle pane's MiniMap shows the same defect (measured: 384 instead of 16).
- **The pills (Simulation, Code) use a second mechanism.** They are pane-relative and never move with zoom or drag: measured left offset 280 in every pane at every step. But they keep the single view's reservation, palette 200 + 16 + Jodie 48 + 16 (`simulation-panel.scss:55`). In a split that reservation is real only in the first pane: the palette goes to the first pane's slot (`EditorV2.tsx:5640-5643`), and Jodie is fixed at x = 216..264. Measured effects:
  - In every other pane the pills start 280 px in from the divider, over empty canvas (x = 822 in the right pane, toward the middle of the screen).
  - In a narrow pane the pills collide with the MiniMap. In the left pane at 538 px, the MiniMap spans x 323..523 and the pills x 281..490.
  - In a narrow pane the pills are also cut at the pane edge (338 px pane, «Simu...»).
- **Primary hypothesis: partly holds.** The position does come from a global quantity rather than from the pane. That quantity is not `window.innerWidth` or an unscaled rect: it is the body-level rail inset.
- **Zoom plays no role.** The left pane went from 30% to 90% and no overlay moved by even 1 px (OV-3).
- **Fix design:** one pane-local override of `--jj-canvas-right-inset` (0 px) on every pane that is not under the rail. It is driven by the predicate `paneUnderRail` that EditorV2 already computes for fit and centring (`EditorV2.tsx:619-623`). The predicate should be redefined by dock row rather than by canvas, so it holds when the last group shows a textual tab (P-2026-12-04-1809).
- **Control:** the probe wrote the override inline on the left pane, as a probe-only DOM write. The switch and the MiniMap went to 16 px (OV-C, PASS), and the right pane was unchanged.
- **Critical zone:** none of the files involved is in it.
- **The pills need a decision from Alfonso** (Q1, Q2).

## Hypotheses under test

| # | Hypothesis | Verdict | Evidence |
|---|---|---|---|
| H1 | The overlays are positioned against the editor area, the viewport or an unscaled rect instead of the pane | **partly**: the switch and the MiniMap are positioned inside the pane, but their inset is the global body variable; nothing reads `innerWidth` for them | §3.1, OV-1 |
| H2 | The pane's zoom is a second factor | **falsified** | OV-3: 0 px of movement for 30%→90% |
| H3 | One shared mechanism explains the three reported elements | **partly**: the switch (and MiniMap) share one mechanism; the pills a second one (the palette+Jodie reservation) | §3.1, §3.2 |
| H4 | The right pane is fine because it is the last pane, under the rail | **holds** | OV-1 pane1 = single view, 384 = 384 |

## 1. Inventory

Floating elements over a canvas, read on HEAD. The containing block is `.editor-switch-container` (`position: relative`, per `simulation-panel.scss:9-12`) unless stated otherwise. The `.editor-v2` pane is static.

| Element | File | Positioning | Inset source | Per pane? | Split-correct? |
|---|---|---|---|---|---|
| «Inspect node.[x]» switch, Coverage, Globals card (`.sim-canvas-layer`) | `sim/SimCanvasLayer.tsx:66-112`, CSS `sim/simNodeRunState.scss:309-313` | absolute, `top: toolbar+16`, `right: calc(var(--jj-canvas-right-inset) + 16px)` | body var | per pane | **no**: every non-last pane |
| MiniMap | `EditorV2.tsx:5518-5521` | absolute inline, `right: calc(var(--jj-canvas-right-inset) + 16px)`, bottom 16 | body var, patched `EditorV2.scss:4651-4653` for `:first-child` only | per pane | **no** for a middle pane (3+ groups) |
| Simulation pill / open panel (`.sim-panel`) | `sim/SimulationPanel.tsx:983-996`, CSS `sim/simulation-panel.scss:45-64` | absolute, `left: calc(200px + 16px + 48px + 16px)`, bottom 16/24 | constant (palette + Jodie) | per pane | spurious reservation in non-first panes; collides with the MiniMap in narrow panes |
| Code pill / Code panel (`.codegen-pill`) | `EditorV2.tsx:471-519` (`CodegenSlot`) | absolute inline, `left` = `.sim-panel` offsetLeft + width + 8 (`:495`), else `SIM_SLOT_LEFT` (`:472`) | follows the Simulation pill | per pane | as the Simulation pill |
| SimBoard / devices card | `sim/SimBoard.scss:86, :413`, `sim/simBoardDevices.tsx:505` | max-width / clamp minus `--jj-canvas-right-inset` (read through `cssPx(card, ...)`, so a pane-local value would be inherited) | body var | per pane | too narrow in non-last panes (read, not measured) |
| SimInspector | `sim/SimInspector.scss:31` | `max-width: calc(100% - 584px - var(--jj-canvas-right-inset) - 234px)` | body var | per pane | too narrow in non-last panes (read) |
| Script preview bar (`.jj-preview-bar`) | `preview/PreviewBar.scss:4-10`, mounted `EditorV2.tsx:5537` | absolute, `left: calc(50% - var(--jj-rail-width) / 2)` | body var `--jj-rail-width` | per pane | off-centre by 180 px in non-last panes (read) |
| Palette (in split) | `EditorV2.tsx:5640-5655` | portalled into the first pane's `.editor-v2-palette-slot` (`display: contents`, `EditorV2.scss:34-36`) | n/a | one, in pane 0 | as designed (L6c) |
| Jodie minimized button | `components/Jodie/JodieWindow.css:854-` | `position: fixed`, viewport left (measured x 216..264) | viewport | global | over pane 0 only |
| Node problem overlay | `problems/NodeProblemOverlay.tsx:178` (portal to body), clamp `:63-70` against `window.innerWidth` | fixed, anchored to the node's rect | node rect | follows its node | yes: it follows its anchor; the viewport clamp only matters at the window edge |
| Renderer inspector popover | `nodes/RendererInspector.tsx:169` (portal), `:84` | fixed, anchored to a rect, viewport clamp | anchor rect | follows its anchor | yes (same reason) |
| Context menu | `EditorV2.tsx:5764` (portal), `ContextMenu.tsx:40-43`, CSS `EditorV2.scss:4296, :4312` | fixed at the pointer | pointer | global | yes |
| Toolbar dropdowns (notation, scheme) | `EditorV2.scss:1300-1316` | fixed with CSS anchor positioning | anchor | per toolbar | yes |
| Toolbar syntax / palette-manager popovers, overflow menu | `Toolbar.tsx:1344, :1390`, `ToolbarOverflow.tsx:147` | portal, from the trigger's rect | trigger rect | follows trigger | yes |
| Toolbar rail cell | `EditorV2.scss:984`, `:1207-1218` | in the toolbar, width `--jj-rail-width` | body var | per pane | not an overlay; listed because the fix must not zero it by accident (§4) |

Inline `position: 'fixed'` in editor-v2 TSX: only `components/InlineObjectSelect.tsx:48`, an anchored dropdown. Search: `command grep -rn "position: 'fixed'" --include='*.tsx' components/editor-v2`. Positive control: the same search found that line.

The writers of `--jj-canvas-right-inset`: one, `components/editors/PropertiesWithTreeView.tsx:721` (`document.body.style.setProperty('--jj-canvas-right-inset', `${inset}px`)`). The search was `grep -rn "jj-canvas-right-inset\|setProperty('--jj"` over `src`; it returned that line, which is its own positive control. Every other hit is a reader.

## 2. Reproduction (measured)

Probe: `docs/discovery/harness/probe_2026-12-02_canvas_overlays_split.test.ts`. It is a tsx browser script run by `lane-run probe` (command in its header), not a vitest file. Output: `docs/discovery/harness/probe_2026-12-02_canvas_overlays_split.out.txt`. Final run: 24 PASS, 6 FAIL, 0 page errors. All 6 FAILs are the defect.

The acceptance criterion the probe checks (OV-1) is this: in every pane, the switch's and the MiniMap's right offset from the pane equals the single view's offset in the last pane, and 16 px in every other pane.

Offsets are taken from the pane's editor box: `right` = editor right minus overlay right, `left` = overlay left minus editor left.

| Step | Pane (x range, width) | zoom | switch right | switch box x | MiniMap right | Sim pill left (x) | Code pill left |
|---|---|---|---|---|---|---|---|
| 1 single | 1..1439, 1438 | 70% | 384 | 823..1055 | 384 | 280 (281) | 409 |
| 2 split | L 1..539, 538 | 30% | **384** | **-18..155** | 16 | 280 (281) | 409 |
| 2 split | R 542..1439, 898 | 10% | 384 | 823..1055 | 384 | 280 (822) | 409 |
| 3 zoom 90 | L 1..539, 538 | **90%** (scale 0.869) | **384** | **-18..155** | 16 | 280 | 409 |
| 3 zoom 90 | R | 10% | 384 | 823..1055 | 384 | 280 | 409 |
| 4 drag -200 | L 1..339, 338 | 90% | **384** | **-218..-45** | 16 | 280 (cut at 339) | 409 (outside the pane) |
| 4 drag -200 | R 342..1439, 1097 | 10% | 384 | 823..1055 | 384 | 280 (622) | 409 |
| 5 control (override on L) | L 1..339 | 90% | **16** | 91..323 | 16 | 280 | 409 |
| 6 three groups | 0: 1..201, 200 | 90% | **384** | -355..-183 | 16 | 280 | 409 |
| 6 three groups | 1: 204..640, 436 | 10% | **384** | 84..256 | **384** | 280 (484) | 409 |
| 6 three groups | 2: 643..1439, 796 | 10% | 384 | 823..1055 | 384 | 280 (923) | 409 |

Globals at every step: body `--jj-canvas-right-inset` 368 px, `--jj-rail-width` 360 px, rail at x 1080..1440, Jodie at x 216..264, divider at x 540 (340 after the drag).

Crops (window and left pane):

- `docs/discovery/harness/shots/canvas_overlays_1-single_window.png`
- `canvas_overlays_3-zoom90_window.png` and `canvas_overlays_3-zoom90_pane0.png`: the switch cut at the left edge, under the palette, its label wrapped on three lines.
- `canvas_overlays_4-drag_window.png`: the switch fully off the pane.
- `canvas_overlays_5-control_window.png`: the override in place.
- `canvas_overlays_6-three_window.png`

The probe writes one crop per pane at every step; only these six are committed.

The left pane's toolbar zoom buttons could not be clicked at 538 px: a first run timed out on them. The probe zooms with React Flow's Ctrl+wheel gesture and reads the scale back from the viewport transform.

Side finding (measured, out of scope): with three groups at 1440 px, group 0 is 200 px wide. That equals the palette width, so its canvas has 0 px, below the 280 px minimum of the editor groups. It is listed for P-2026-12-04-1809, not investigated here.

## 3. Root cause

### 3.1 The switch and the MiniMap: a page-wide inset on a per-pane overlay

- `components/editors/PropertiesWithTreeView.tsx:721`, read: `document.body.style.setProperty('--jj-canvas-right-inset', `${inset}px`);`. There is one value for the page (rail column + 8).
- `components/editor-v2/sim/simNodeRunState.scss:312`, read: `right: calc(var(--jj-canvas-right-inset, 0px) + 16px);`
- `components/editor-v2/EditorV2.tsx:5521`, read: `style={{ position: 'absolute', margin: 0, right: 'calc(var(--jj-canvas-right-inset, 0px) + 16px)', bottom: '16px', ...`
- `components/abstract/style.scss:1108-1119`, read: «The rail gets a column of its own after the last panel … The last panel's content runs under the rail as in a single tab, which is what --jj-canvas-right-inset says about that canvas.» So the variable is true for the last panel only.
- `components/editor-v2/EditorV2.scss:4649-4653`, read: «the inline `right` adds the rail's inset, and no rail lies over the first canvas (P-2026-11-08-1729)» then `... > .dock-panel:first-child .react-flow__minimap { right: 16px !important; }`. This is a per-overlay patch, keyed on the first panel, applied to the MiniMap alone.
- `components/editor-v2/EditorV2.tsx:619-623`, read: `// The rail covers only the last pane of a split (P-2026-11-08-1729): any other canvas reserves nothing for it (D6).` and `const paneUnderRail = !inCanvasSplit || canvasSplit.panes[canvasSplit.panes.length - 1] === paneEl;`. The JS side already knows which pane is under the rail, and uses it for fit padding and the centre (`paneRightInset`, `paneFitPadding`). The CSS readers never got it.

Measured (OV-1, OV-C): in non-last panes the computed `--jj-canvas-right-inset` on the layer is 368 px and its `right` is 384 px. With `--jj-canvas-right-inset: 0px` set on the pane's `.editor-v2`, the layer reads `0px`, `right` becomes 16 px, and the MiniMap stays at 16.

The right pane is fine because it is the last panel. Its box extends under the rail (measured: R editor x 542..1439 while the rail starts at 1080), so 368 + 16 clears the rail exactly as in the single view.

Zoom (H2): none of these overlays is inside `.react-flow__viewport`, so the flow transform does not reach them. Measured OV-3: 0 px.

### 3.2 The pills: the single view's left reservation in every pane

- `components/editor-v2/sim/simulation-panel.scss:47-55`, read: «Clear of the 200px palette rail … AND of the minimized Jodie button: 200px rail + 16px Jodie offset + 48px Jodie width + 16px gutter» `left: calc(200px + 16px + 48px + 16px);`
- `components/editor-v2/EditorV2.tsx:495`, read: `setLeft(sim ? sim.offsetLeft + sim.offsetWidth + 8 : null);`. The Code pill follows the Simulation pill.
- `components/editor-v2/EditorV2.tsx:5640`, read: `// In a split the active pane shows its palette in the first pane's slot, at the window's left edge; the other pane shows none.`

The pills are positioned correctly with respect to their own pane, and do not move with zoom or drag. In a split, the 280 px they keep is real in the first pane only. That gives three measured effects:

- In other panes the pills sit 280 px in from the divider (x = 822 in the right pane, 622 after the drag).
- In a narrow pane they overlap the MiniMap, which is at `right: 16` there (538 px pane: MiniMap x 323..523, pills x 281..490).
- In a pane under about 500 px they are cut at the pane's edge (338 px pane).

Which of these Alfonso read as «shift» is Q1.

## 4. Fix design

**The change.** Every pane not under the rail publishes `--jj-canvas-right-inset: 0px` on its own `.editor-v2` root. CSS custom properties inherit, so every reader inside the pane takes the pane's value with no change of its own:

- `.sim-canvas-layer` and the MiniMap;
- `SimBoard`, `SimInspector`, and `simBoardDevices` (its `cssPx(card, ...)` reads the computed value on the card).

Concretely:

1. `EditorV2.tsx`: add a modifier class `editor-v2--off-rail` on the pane root when `!paneUnderRail`, next to the existing `editor-v2--split-pane` (`:5647`).
2. `styles/tokens/_layout.scss`: add `.editor-v2--off-rail { --jj-canvas-right-inset: 0px; }`. Rule 28 keeps CSS variables in `styles/tokens/`, and `--jj-toolbar-height` already lives there.
3. Redefine `paneUnderRail` by dock row rather than by canvas. Today it is «the last canvas pane» (`EditorV2.tsx:620`), and `DockManager.refreshCanvasSplit` lists only rows whose active tab is a canvas (`DockManager.tsx:56-58`). So a split whose last group shows a textual or script tab would call the last canvas «under the rail» while it is not. The proposal: `refreshCanvasSplit` records the canvas of the hbox's last `.dock-panel` (or null) as an optional field `railPane` on `CanvasSplit` (`utils/canvasSplit.ts:7`, an optional property per Rule 11). `paneUnderRail` becomes `!inCanvasSplit || canvasSplit.railPane === paneEl`. Fit and centring, the existing readers, get the same correction.
4. Optional cleanup: the MiniMap patch `EditorV2.scss:4651-4653` becomes redundant. Rule 9 keeps it with a `// TODO: cleanup` unless Alfonso wants it removed.

**Not in the change:** `--jj-rail-width`. The toolbar rail cell (`EditorV2.scss:984`, `:1207-1218`) and `PreviewBar.scss:9` read it. Zeroing it per pane would also shrink the rail cell of non-last panes, which is a toolbar change not asked for here. `PreviewBar` gets its own question (Q3).

**Files:** `EditorV2.tsx`, `styles/tokens/_layout.scss`, `abstract/DockManager.tsx`, `editor-v2/utils/canvasSplit.ts`. If Q2 is accepted, `sim/simulation-panel.scss` and `EditorV2.tsx:472` (`SIM_SLOT_LEFT`) are added. That is 4 to 5 files, within Rule 19's 5. None is in the critical zone (`useJjomSync.ts`, `portDistribution.ts`, `canvasToJjom.ts`, `syncState.ts` are not touched). `DockManager.tsx` and `canvasSplit.ts` are split code: item 3 is the only point where this lane touches it.

**Regression surface:**

- Every reader of `--jj-canvas-right-inset` inside a pane: switch, MiniMap, SimBoard, SimInspector, devices card. In the last pane and in single view they are unchanged, because the class is absent there.
- `viewportInset.ts` reads the variable on `document.body` (`:16`, `:57`), so the body value is unchanged and fit and centring stay on `paneRightInset` as today.
- The single view: `paneUnderRail` is true when not in a split.
- A Refactoring split (`script-tab--beside`): `refreshCanvasSplit` treats it as no split (`:55`), so it is unchanged.

**Composition with P-2026-12-04-1809** (Split Right on every tab, textual tabs in groups, more than two groups):

- Item 3 is what makes the fix hold when the last group shows a non-canvas tab.
- The class is per pane, so N groups need nothing more (step 6 shows the middle pane wrong today for both the switch and the MiniMap).
- If 1809 changes `refreshCanvasSplit` or `CanvasSplit`, item 3 lands on the same lines. Order: this fix first (as the prompt says), and 1809 rebases on the `railPane` field.

## 5. Tests

- **Probe, fails today, passes after:** `probe_2026-12-02_canvas_overlays_split.test.ts`. These checks FAIL on HEAD `5df3120b1`:
  - OV-1 on pane 0 at steps 2, 3 and 4;
  - OV-1 on panes 0 and 1 at step 6 (switch), and on pane 1 (MiniMap).

  They are expected to PASS after items 1 and 2. OV-C is the same fix written in the DOM, already PASS. OV-3 and the last-pane rows guard against regression.
- **Unit test for item 3 (vitest, Phase 2):** a test of `refreshCanvasSplit`'s pure part, or of a new helper `railPaneOf(rows)` in `utils/canvasSplit.ts`. It covers three cases:
  - rows [canvas, canvas] → the last canvas;
  - rows [canvas, textual] → null, while today's `panes[panes.length - 1]` rule gives the canvas;
  - three canvases → the third.

  It cannot be written now: the predicate is inline in `EditorV2.tsx:620`, which does not import in the bench (CLAUDE.md §5 on source-text tests), and the helper does not exist yet.
- **For Q2, if accepted:** a probe check that in a non-first pane the Simulation pill's left offset is 16, and that in every pane the pills do not intersect the MiniMap's box.

## Files read

- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/editor-v2/sim/SimCanvasLayer.tsx` (whole)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/editor-v2/sim/simNodeRunState.scss` (295-334)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/editor-v2/sim/simulation-panel.scss` (1-75)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/editor-v2/sim/SimulationPanel.tsx` (975-1014)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/editor-v2/EditorV2.tsx` (440-530, 596-627, 5636-5660, grep hits 5475-5803)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/editor-v2/EditorV2.scss` (1-60, 940-990, 1180-1219, 1300-1320, 4285-4320, 4630-4669)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/editor-v2/viewportInset.ts` (40-70)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/editor-v2/preview/PreviewBar.scss` (1-12)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/editor-v2/sim/simBoardDevices.tsx` (500-508)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/abstract/style.scss` (1090-1134)
- `/Users/alfonso/jjodel-w-ovlsplit/frontend/src/components/abstract/DockManager.tsx` (36-71, grep 336-373)
- grep hits only: `editors/PropertiesWithTreeView.tsx:693-725`, `problems/NodeProblemOverlay.tsx`, `nodes/RendererInspector.tsx`, `ContextMenu.tsx`, `components/InlineObjectSelect.tsx`, `sim/SimBoard.scss`, `sim/SimInspector.scss`, `Toolbar.tsx:1270-1300`, `Jodie/JodieWindow.css:854-900`, `utils/canvasSplit.ts` (exports)
- `/Users/alfonso/jjodel-w-ovlsplit/docs/decisions.md` (R-MT-1..R-MT-37, 8416-8525)

## Risks

- `paneUnderRail` by row (item 3) changes fit padding and centring in a split whose last group is not a canvas. Today they reserve the rail on the last canvas; after the change they would not. This is the correct direction, but it is a behaviour change outside the overlays.
- In a narrow pane the switch at 16 px still covers the palette when the pane is the first one, because the palette is inside the pane's box (step 5 crop: switch x 91..323, palette x 1..201). Anchoring overlays to `.editor-v2__canvas` instead of the editor box would be a larger change (Q4).
- The body inset stays the source for `viewportInset.ts`. A later reader that calls `getCanvasRightInset()` instead of `paneRightInset` would reintroduce the defect in JS.

## Questions for Alfonso

1. Which «shift» of the pills did you see: the pills 280 px in from the divider in the right pane, their overlap with the MiniMap in a narrow pane, or the cut at the pane edge? Recommended: treat all three as the defect and fix them with Q2.
2. In a split, should the pills keep the 280 px reservation only in the pane that hosts the palette and Jodie, and sit 16 px in elsewhere? Recommended: yes, through a second pane-local value next to `editor-v2--off-rail` (an `editor-v2--off-palette` class driven by «pane is not panes[0]»), with the MiniMap overlap left to the narrow-pane ladder.
3. Should the script preview bar (`PreviewBar.scss:9`, `--jj-rail-width`) be centred on its own pane in non-last panes too? Recommended: yes, in the same lane, by reading `--jj-canvas-right-inset` minus the 8 px gutter or by a third pane-local value. It is read, not measured, so the lane measures it first.
4. Should the overlays anchor to the canvas (`.editor-v2__canvas`, right of the palette) instead of the editor box, so a narrow first pane does not put the switch over the palette? Recommended: no, not in this lane: it moves every overlay's containing block. Open it only if the crops after the fix show the overlap in use.
5. Should the redundant MiniMap patch `EditorV2.scss:4651-4653` be removed or kept with `// TODO: cleanup`? Recommended: keep with the TODO (Rule 9), remove in a cleanup lane.
