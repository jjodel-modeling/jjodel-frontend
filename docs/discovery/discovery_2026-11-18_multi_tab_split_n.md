# Discovery: multi-tab repeatable split, per-pane viewpoint, persistence (Phase 1)

- Prompt-ID: P-2026-11-18-2337, Phase 1. Started by session `c531057c-4dfe-4acd-93df-749257921e50`, which stopped at the
  context ceiling (RC-51). Finished by P-2026-11-19-0020, session `e7849df8-2e6c-4469-a99a-641301d0199e`.
- Prompt files: `docs/prompts/claude_2026-11-18_2337_prompt_multi-tab-split-n.md` (decisions D1..D7, steps 1..6) and the
  continuation prompt P-2026-11-19-0020.
- Tree: `~/jjodel-w-mtsplitn`, branch `multi-tab-split-n`. The reading was done on HEAD `65c9eccea`, the measurements and
  quote re-checks on HEAD `89aeb1434`. Only docs commits lie between the two, so the source is identical.
- Trunk: `alfonso-frontend-jjtl` at `99d00399c`.
- Executor model: Opus 5.5 (session banner).
- This report is a set of hypotheses with evidence, not a definitive reference. Read the real files again before acting
  on it.

Tags: **[read]** means a file or doc was read (by the parent session unless noted). **[measured]** means a run in this
phase. **[re-read]** means a line re-quoted verbatim on `89aeb1434` by the finishing session.

## 0. Answer in brief

1. **Base.** Merging the trunk into this branch gives 2 conflicts: `docs/log-inbox/multi-tab.md` (a union) and one text
   hunk in `EditorV2.tsx` (keep the trunk's `autoLayoutBusy ||` and L6f's three new props). No critical-zone file
   conflicts. **[measured]** with `git merge-tree`.
2. **Navbar squeezed-tab fix** (inbox ticket `multi-tab.md:367`): not on the trunk. **[measured]**
3. **L4c has not landed.** The sync registries are module-level and unkeyed. N panes on one model are already protected
   by L4's populate owner: the registries clear only when the last instance of the model unmounts. The L4c hazard is
   cross-model. D5 fixes each pane to the source model, so L4c is not a prerequisite for this lane; it must precede
   L6g's model selector. The parent prompt calls L4c a hard prerequisite, so this is **question Q2**.
4. **P-2026-11-09-1115** (rail in a split pane) is on the trunk. It reads the same per-pane refs that L6f sets, so after
   the merge it covers in-tab panes and auto-merges.
5. **Pane model.** L6f's split is a fixed pair: `PANE_KEYS = ['a', 'b']`, one `ratio`, and a divider only at index 1.
   `canvasSplit.ts` and `DockManager.refreshCanvasSplit` are already N-ary. Going to N means an ordered pane list with
   per-pane weights, insertion right of the source, one divider per pair, and no toggle.
6. **Viewpoint selector (D5).** Each pane already has its own toolbar picker, so the cost is about zero.
7. **No textual pane exists on this branch.** D2's textual step and D7's text rules are L6h scope (Q4).
8. **Persistence.** Tabs are not persisted across a reload: the dock rebuilds with `ModelsSummary` only. "Restore on
   reload" therefore means "restore at the next opening of the model's tab". Proposed: one `localStorage` key per
   (user, project), with records keyed by model id, not by tab id. Details in §5.
9. **Measurements (dev build, headless Chromium, model `Office`, 28 objects, 3 runs x 2 rounds per configuration):**
   - Adding the 2nd or 3rd pane settles in about 0.5 s; adding the 4th in 0.58 to 0.70 s.
   - The synchronous part of an attribute edit stays at 2 ms or less for every N.
   - Long-task time per edit: 0 ms at N = 1..2, about 56 to 70 ms at N = 3..4.
   - The edit reaches the DOM in about 80 ms with one pane and about 350 ms with two or more. The delay does not grow
     from 2 to 4 panes, which points at a deferred step rather than per-pane render work. Not diagnosed (risk R3).
10. **D3 is not satisfiable as written at 1600 or 1280.** In split mode the pane row measures about 1185 px at 1600 and
    about 910 px at 1280, so two panes are 596 or 456 px wide. "Disable when the source is below 2 x 360 px" therefore
    disables the icon after the first split, at both widths. Acceptance item 3 cannot pass (Q11).
11. **Phase 2** touches 12 files plus `docs/decisions.md`; none is in the CLAUDE.md §3.1 critical zone. Rule 19 applies:
    the list is in §7.
12. **Recommended order:** merge `alfonso-frontend-jjtl` into `multi-tab-split-n` (2 text conflicts, gates on the merged
    tree), then Phase 2. Navbar fix and L4c as separate lanes (§9).

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The branch merges with the trunk without a critical-zone conflict | holds (§3.1) |
| H2 | The Navbar squeezed-tab fix is on the trunk | falsified (§3.2) |
| H3 | L4c landed, so the sync registries are keyed by model | falsified (§3.3) |
| H4 | Without L4c, N panes on one model clear each other's registries | falsified, because L4's populate owner protects one model (§3.3) |
| H5 | `SplitStage` already represents a list of N panes | partly: the data shape is a list, but behaviour is pinned to 2 (§4) |
| H6 | N mounted EditorV2 on one model cost roughly N times one | partly: mount grows, edit main-thread cost is flat beyond N = 3, edit latency steps once at N = 2 (§6) |
| H7 | `jjodel.editorPrefs.<modelid>` can hold the split state | falsified: per model only, no user or project scope, one viewpoint (§5) |

## 2. Files read (full paths, under `/Users/alfonso/jjodel-w-mtsplitn/`)

Rules and docs: `CLAUDE.md`, `docs/PROTOCOL.md`, `docs/claude-code-log.md`, `docs/decisions.md` (R-MT rows),
`docs/discovery/discovery_2026-11-08_l6e_split_toggle.md`, `docs/log-inbox/multi-tab.md`.

Source, all under `frontend/src/`:

- `components/abstract/tabs/splitTabs.ts`
- `components/abstract/tabs/SplitStage.tsx`
- `components/abstract/tabs/TabDataMaker.tsx`
- `components/abstract/tabs/EditorSwitch.tsx`
- `components/abstract/tabs/modelTabId.ts`
- `components/abstract/tabs/__tests__/splitTabs.test.ts`
- `components/abstract/DockManager.tsx`
- `components/abstract/Dock.tsx`
- `components/editor-v2/EditorV2.tsx`
- `components/editor-v2/Toolbar.tsx`
- `components/editor-v2/utils/canvasSplit.ts`
- `components/editor-v2/sync/syncState.ts` (critical zone, read only)
- `components/editor-v2/hooks/useJjomSync.ts` (critical zone, read only, region 1640-1665)
- `utils/lastViewpoint.ts`
- `joiner/classes.ts` (regions 2769-2811 and 3546)
- `pages/components/Navbar.tsx` (region 1869-1878)
- `components/symbolEditor/SymbolEditorModal.tsx` (lines 221 and 415)
- `api/persistance/projects.ts` (line 515)
- `redux/VersionFixer.tsx` (line 1300)
- `model/logicWrapper/LModelElement.tsx` (DObject, line 6045, by the finishing session)

## 3. Base and prerequisites (step 2)

### 3.1 Merging the trunk

**[measured]** `git merge-tree --write-tree --name-only alfonso-frontend-jjtl HEAD` exits 1 with two conflicting
paths, re-run on `89aeb1434`:

```
docs/log-inbox/multi-tab.md
frontend/src/components/editor-v2/EditorV2.tsx
```

- The trunk is 432 commits ahead and the branch 12 (L6f accounts for 10). The merge base is `5a9887622`.
- The `EditorV2.tsx` conflict is one hunk, at merged lines 5558-5565 of the parent session's run:
  - trunk: `commandsDisabled={autoLayoutBusy || (paneEl !== null && paneIsInactive(canvasSplit, paneEl))}`
  - L6f: `commandsDisabled={paneEl !== null && paneIsInactive(...)}`, plus the props `splitOpen`, `onToggleSplit` and
    `onClosePane`.
  - Resolution: keep the trunk's `autoLayoutBusy ||` and L6f's three props.
- The inbox conflict is a union of entries.
- Auto-merged on both sides: `docs/decisions.md`, `EditorV2.scss`, `Toolbar.tsx`.
- L6f touches 12 code files, none in CLAUDE.md §3.1. The trunk side touched `canvasToJjom.ts` (critical) and
  `Navbar.tsx`, neither of which L6f touched.
- The typecheck of the merged tree was not run: it can only run on a real merge.

### 3.2 Navbar squeezed-tab fix

**[measured]** `git log 5a9887622..alfonso-frontend-jjtl -- frontend/src/pages/components/Navbar.tsx` returns a single
commit, `e0ecdfffa feat(notices): tips browser in the Help menu`. The parent session found no commit matching
squeez or app-bar tab. The positive control is the same command, which returns that commit. The fix has not landed.

### 3.3 L4c and the sync registries

**[measured]** On all refs, `git log --all -i --grep='L4c'` returns 0 commits. The control `--grep='multi-tab L4'`
returns 5.

**[read]** `syncState.ts` is identical on HEAD and on the trunk. Its registries are module-level and unkeyed: lines 14,
37, 59, 81, 129 and 159. **[re-read]** `syncState.ts:14`:

```
const syncModes = new Map<string, SyncMode>();
```

Only the populate owner is keyed by model. **[re-read]** `syncState.ts:194`:

```
const populateInstances = new Map<string, object[]>();
```

The registries clear only on release of the last instance. **[re-read]** `useJjomSync.ts:1655-1656`:

```
if (heldModel === undefined || releasePopulateOwner(heldModel, populateTokenRef.current)) {
    clearAllCanvasUpdated();
```

Conclusion: closing one of N panes on one model does not clear the registries of the others (L4, R-MT-17). The L4c
hazard, where closing the last tab of model N clears model M, is cross-model, and this feature does not change it while
D5 keeps every pane on the source model. This is the measurement that exercises it: all 18 runs close panes `d`, `c`
and `b` and then check that the last pane still has its nodes, with 0 failures (§6). The parent prompt called L4c a hard
prerequisite: **Q2**.

### 3.4 P-2026-11-09-1115 (rail in a split pane)

**[read]** Lane oi-rail, commit `e52cfa569`, reached the trunk through `b103b2481`. Two changes, at merged-tree
`EditorV2.tsx:2863`, `2891` and `3462`:

- the rail's click centre uses `paneRightInset()`;
- `ONTO_DRAG_MIME` drops honour `paneAcceptsDropRef`.

It was written on the trunk's dock-panel split (L6c), but it reads the same `paneAcceptsDropRef` and `paneUnderRailRef`
that L6f panes set (`EditorV2.tsx:602-617` on HEAD). After the merge it therefore covers in-tab panes too. It is not a
conflict.

## 4. Pane representation (step 3)

**[re-read]** `splitTabs.ts` is a fixed pair. Line 21 holds one ratio:

```
readonly ratio: number;
```

Line 26 fixes two keys:

```
const PANE_KEYS = ['a', 'b'];
```

`openPane` at lines 36-39 refuses a third pane and always inserts at index 1:

```
export function openPane(split: TabSplit, modelId: string, content: string | null): TabSplit {
    if (split.panes.length > 1) return split;
    const key = PANE_KEYS.find(k => k !== split.panes[0].key) as string;
    return { ...split, panes: [split.panes[0], { key, modelId, content }], active: key };
```

**[read]**

- `closeInactivePane` (line 50) is the toggle's second click.
- `retainTabSplits` (lines 104-108) drops the state of a closed tab.
- `SplitStage.tsx:41-48` has one drag handler, for one divider.

**[re-read]** `SplitStage.tsx` draws a divider only at index 1 (line 54) and sizes from the one ratio (line 63):

```
{index === 1 && (
style={two ? { flex: `${index === 0 ? split.ratio : 1 - split.ratio} 1 0` } : undefined}
```

**[read]** What is already N-ary:

- `canvasSplit.ts` holds a list of panes and an active pane.
- `DockManager.refreshCanvasSplit` (lines 43-63) reads every `.split-stage__pane` in order.
- What is not N-ary: `nextPaneContent` knows only the left pane. **[re-read]** `canvasSplit.ts:73`:
  ```
  export function nextPaneContent(left: string | null, viewpoints: readonly string[]): string | null {
  ```
- The EditorV2 `toggleSplit` (lines 607-611) closes the split when it is open.

**[read]** The viewpoint picker is already per pane. **[re-read]** `Toolbar.tsx:418`:

```
if (modelId && !isMetamodel) saveViewpointPreference(modelId, vpId || null);
```

The picker sits inside the fieldset that is disabled on an inactive pane, at `Toolbar.tsx:877`.

**[read]** The tab name takes the first viewpoint label in the tab panel. **[re-read]** `Navbar.tsx:1876`:

```
const viewpoint = pane?.querySelector('.toolbar-viewpoint-trigger__label')?.textContent?.trim();
```

The first match is the leftmost pane, so D4's "takes the name of the new leftmost pane" holds by construction.

What changes to reach N panes:

- A pane array with generated unique keys, and per-pane weights in place of `ratio`.
- `openPane(split, afterKey, modelId, content)`: insert right of the source and give the new pane half of the source's
  weight.
- Divider i resizes panes i and i+1 only, against a minimum in pixels.
- The icon always splits: no toggle.
- `closePane` keeps the other panes' weights and gives the closed weight to a neighbour.
- `nextPaneContent(shown[], viewpoints)` considers every pane.

**Textual pane: absent.** **[measured]** `grep -ci textual` returns 0 in `SplitStage.tsx`, `splitTabs.ts` and
`TabDataMaker.tsx`. The control, `grep -rli textual` over `components/editor-v2`, returns 11 files. `SplitPane.content`
is `string | null` **[read]**. D2's textual step and D7's text rules are therefore all of L6h (L6e S5).

## 5. Persistence (step 5, D6)

**[read]** What exists today:

- **Tabs are not persisted.** `Dock.tsx:339-346` builds a layout that holds `ModelsSummary` only:
  ```
  layout.dockbox.children.push({tabs: [ModelsSummary], size: leftSize});
  ```
  `DockManager.tsx` and `DockLayout.tsx` have no `localStorage`. After a reload no model tab is open, so the split can
  only be restored at the next opening of the model's tab.
- **Tab ids are not stable.** **[re-read]** `modelTabId.ts:19-21`: the first tab takes the bare model id, a further tab
  `<modelId>~tab<N>` with the first free N:
  ```
  if (!openTabIds.includes(modelId)) return modelId;
  for (let n = 2; ; n++) {
      const id = `${modelId}${FURTHER_TAB_INFIX}${n}`;
  ```
  A `~tabN` id is not stable across reloads.
- **editorPrefs.** **[re-read]** `EditorSwitch.tsx:18-21` describes the key as per model, not per project and not per
  user:
  ```
  * Per-model editor preferences, persisted in localStorage keyed per model
  * (`jjodel.editorPrefs.${modelid}`), ...
  ```
  It is restored at mount on the dock-active tab only (`EditorSwitch.tsx:65-77`, R-MT-16). A pane whose `content` is
  not `undefined` skips that restore (`TabDataMaker.tsx:20` and `EditorSwitch.tsx:153-154`), so a restored split
  record overrides editorPrefs by construction.
- **Ids available for the key.** The project id is `U.getProjectID_URL()` (used at `SymbolEditorModal.tsx:221,415`).
  The user is `DUser.current` (`joiner/classes.ts:2769`), which is `''` when there is no user (`:2811`). No existing
  key is scoped by user and project.
- **R-LAY-10.** Its premise is gone: `NestedView.tsx` was deleted by `0494a9cad` (2026-08-30). Writers of
  `project.activeViewpoint`:
  - `utils/lastViewpoint.ts:57,75` (`activateViewpoint`)
  - the L setter, `joiner/classes.ts:3546`
  - project load, `api/persistance/projects.ts:515`
  - `VersionFixer.tsx:1300`

  The split adds no writer.

**Proposed shape.** One key per (user, project), `jjodel.tabSplits.<userId|anon>.<projectId>`:

```
{ v: 1, models: { <modelId>: { panes: [{ modelId, viewpointId: string | null, weight }], active: <index> } } }
```

How the key behaves:

- **Keyed by model.** The record belongs to the model's first tab, the one with the bare id. `~tabN` tabs stay in
  memory only.
- **Written** from `splitTabs` on every change. A pane's viewpoint arrives through `recordTabPaneContent`, from tab
  state, as it does today.
- **Read** when `SplitStage` mounts a tab that has no in-memory entry.
- **Validated at read:**
  - an unknown viewpoint falls back to the model's default (Q8);
  - a pane whose model is gone is dropped;
  - weights are renormalised;
  - weights that would go below the minimum width are clamped (Q9).
- **editorPrefs** stays the default of a single, unsplit tab.
- **No project content:** no dirty flag and no VersionFixer entry, per D6.

**Migration** from L6f's in-memory state: nothing was ever persisted, so there is no data to migrate. In code, `ratio r`
becomes the weights `[r, 1 - r]`; keys `a` and `b` are kept, and new keys come from a counter.

## 6. Measurements (step 4)

### 6.1 Harness, declared

Everything below lives in the lane folder `~/.jjodel-lanes/P-2026-11-18-2337/`. The worktree was not edited.

- **Dev server.** `vite.config.ts` wraps the tree's config on port 3798. A `pre` transform patches `splitTabs.ts` and
  `SplitStage.tsx` in memory: keys a..d, cap 4, append at the end, a divider for index >= 1, equal flex. Each
  replacement throws if it does not apply.
- **Positive controls.** `window.__probeNPanes === 2` passed in every run. The served file shows the patch:
  `const PANE_KEYS = ["a", "b", "c", "d"];`.
- **Probe.** `nperf.mjs` (Playwright, headless Chromium, `deviceScaleFactor` 1). It imports the demo fixture of
  P-2026-11-08-2350 and opens the tab with `DockManager.open2`. It adds panes with `splitTabs.openTabPane`, the call
  behind the split icon, and closes them with `closeTabPane` (d, c, b).
- **Edit.** `LValue.value = <number>` on one attribute (CLAUDE.md model §9.1). The values tried were `original + 1..5`,
  and the original is restored after each round.
- **Model measured.** The probe takes the larger of the fixture's two models: `Office`, 28 objects (the other is
  `Apartment`, 19). The edited attribute is `GroundFloor.level`, a number (original value 0).
- **Fixes made in this phase,** in the lane folder only. The original is kept as `nperf.orig.mjs`.
  - The original lookup wanted a string attribute. This fixture has none: the slots are numbers or references.
  - The edit moved from `SetFieldAction` on `values` to the L-proxy write.
- **Configurations.**
  - **A**: pane 1 on Floor plan, then Control wiring, Abstract syntax and Floor plan again. Measured at 1600 (runs
    1-3) and at 1280 (runs 4-6).
  - **B**: every pane on Abstract syntax, at 1600 (runs 7-9). B is a control: in A only the Abstract syntax pane
    renders `level`.
- **Sample sizes.** Each run has 2 rounds. Mount figures have n = 6 per cell, edit figures n = 30 (5 edits x 2 rounds x
  3 runs).
- **Results of the runs.** 15 of 15 checks passed in every run. 0 page or console errors. 0 of 558 measures timed out.
- **Conditions.** Load average 0.8 to 2.3. React dev build, so compare N against N, not against production.
- **Metrics.**
  - `firstNode`: time until the new pane shows a `.react-flow__node`.
  - `settle`: time to the last DOM mutation in the tab, with a 1000 ms quiet window for a mount and 700 ms for an edit.
  - `LT`: the sum of long tasks of 50 ms or more inside the window. An `LT` of 0 means no task reached 50 ms, not that
    no work ran.
- Cells are written `median [min..max]`, in ms.

### 6.2 Mount

N = 1 is opening the tab. N = 2..4 is adding the Nth pane.

**A at 1600:**

| N | firstNode | settle | LT |
|---|---|---|---|
| 1 | n/a | 412.5 [370..449] | 281.5 [207..302] |
| 2 | 195 [175..211] | 496 [446..542] | 428 [273..462] |
| 3 | 165 [150..172] | 495 [468..570] | 330 [278..401] |
| 4 | 297 [292..305] | 702 [681..718] | 600.5 [580..610] |

**A at 1280:**

| N | firstNode | settle | LT |
|---|---|---|---|
| 1 | n/a | 414 [357..506] | 254 [206..408] |
| 2 | 196.5 [164..216] | 489 [455..517] | 396 [323..474] |
| 3 | 162 [159..168] | 492.5 [431..569] | 332 [280..390] |
| 4 | 295.5 [293..301] | 701 [684..706] | 595.5 [586..600] |

**B at 1600:**

| N | firstNode | settle | LT |
|---|---|---|---|
| 1 | n/a | 383.5 [270..464] | 262 [195..361] |
| 2 | 165 [156..177] | 515 [493..557] | 302.5 [278..349] |
| 3 | 262 [256..266] | 514 [480..528] | 426 [401..450] |
| 4 | 306 [300..308] | 584.5 [578..591] | 466 [461..472] |

### 6.3 One attribute edit

Every cell has n = 30.

- **Synchronous part:** `tSync` is 2 ms or less in every configuration.
- **Next idle:** `tIdle` has a median of 5 ms or less and a maximum of 8 ms.
- **No-op control** (the same meter with no action): 0 mutations and 0 ms of long tasks at every N, in A and in B.

**Long-task time per edit (`LT`):**

| N | A at 1600 | A at 1280 | B at 1600 |
|---|---|---|---|
| 1 | 0 [0..0] | 0 [0..0] | 0 [0..0] |
| 2 | 0 [0..53] | 0 [0..57] | 0 [0..0] |
| 3 | 60 [55..69] | 58 [0..66] | 56.5 [0..69] |
| 4 | 70 [66..136] | 69 [56..127] | 63 [50..72] |

**Time until the DOM shows the edit (`settle`).** This applies only to panes that render the value.

In A, only the Abstract syntax pane (key `c`) mutates. At N = 1, 3 of 30 edits produced a mutation; at N = 2, none did.

| N | A at 1600 | A at 1280 |
|---|---|---|
| 1 | 74 [72..74], n = 3 | 95 [94..314], n = 3 |
| 2 | no pane renders the value | no pane renders the value |
| 3 | 358.5 [167..370] | 365.5 [136..387] |
| 4 | 368 [131..425] | 375 [107..423] |

In B, every pane shows Abstract syntax:

| N | settle | p25 / p75 | Panes that mutate |
|---|---|---|---|
| 1 | 86.5 [72..280] | 79 / 93 | 1 |
| 2 | 316.5 [72..371] | 81 / 348 | 2 |
| 3 | 373 [94..387] | 350 / 378 | 3 |
| 4 | 358 [209..383] | 346 / 368 | median 2 [2..4] |

### 6.4 Reading the numbers (hypotheses, not diagnosed)

- **Mount.** Adding a pane costs about 0.3 to 0.6 s of main thread and settles in 0.5 to 0.7 s. There is no runaway
  growth with N.
  - The 4th pane in A, a second Floor plan pane, costs more (600 ms of long tasks) than the 4th in B (466 ms).
  - Same-viewpoint shared layout is a candidate cause. Not verified.
- **Edit.** The main-thread cost of an edit is flat:
  - one long task of about 56 to 70 ms from N = 3 onwards;
  - none at N up to 2.
- **Latency step.** The latency to the DOM steps once, from about 80 ms at one pane to about 350 ms at two or more
  (bimodal at N = 2 in B), then stays flat up to 4.
  - A step that does not scale with N, with only about 60 ms of long tasks, looks like a deferred or timed refresh,
    not render work per pane.
  - Not diagnosed: R3.
- **Node counts differ between panes on the same viewpoint (B).** **[measured]** Per pane at 1600:

  | Panes | Nodes rendered in each pane |
  |---|---|
  | 1 | 15 |
  | 2 | 28, 28 |
  | 3 | 19, 19, 28 |
  | 4 | 10, 10, 28, 28 |

  A is stable: 27 on Floor plan, 25 on Control wiring, 28 on Abstract syntax. This fits viewport culling or fit-view
  differences between panes, and would explain why, at N = 4 in B, not every pane mutates. Not investigated.
- **Pane widths** (`getBoundingClientRect`, equal flex) **[measured]**:

  | Panes | At 1600 | At 1280 |
  |---|---|---|
  | 1 | 1598 | 1278 |
  | 2 | 596 each | 456 each |
  | 3 | 395 each | 302 each |
  | 4 | 295 each | 225 each |

  In split mode the pane row sums to about 1185 px at 1600 and about 910 px at 1280. This phase did not attribute the
  remaining width; the L6b width cap and rail column are the likely place to look. Consequence for D3: see Q11.

## 7. Phase 2 file list (step 6, Rule 19)

No file below is in the CLAUDE.md §3.1 critical zone, so no Layer Impact Report is owed. `syncState.ts` and
`useJjomSync.ts` are read, not touched. Check this again at GO.

| # | File (under `frontend/src/` unless noted) | Change |
|---|---|---|
| 1 | `components/abstract/tabs/splitTabs.ts` | pane list with generated keys, weights, `openPane(afterKey)`, `closePane`, persistence write |
| 2 | `components/abstract/tabs/__tests__/splitTabs.test.ts` | tests for N panes, insertion, weights, close |
| 3 | `components/abstract/tabs/SplitStage.tsx` | one divider per pane pair, flex from weights, minimum width, read of the persisted record |
| 4 | `components/abstract/tabs/EditorSwitch.scss` | divider styles for N |
| 5 | `components/editor-v2/EditorV2.tsx` | split instead of toggle, `nextPaneContent` over all panes, disabled state |
| 6 | `components/editor-v2/Toolbar.tsx` | icon title and disabled state, cross whenever more than one pane |
| 7 | `components/editor-v2/utils/canvasSplit.ts` | `nextPaneContent(shown[], viewpoints)` |
| 8 | `components/editor-v2/utils/__tests__/canvasSplit.test.ts` | tests for the new signature |
| 9 | `components/abstract/tabs/splitPersistence.ts` (new) | key, shape, validation at read |
| 10 | `components/abstract/tabs/__tests__/splitPersistence.test.ts` (new) | tests for validation and fallback |
| 11 | `components/abstract/DockManager.tsx` | `retainTabSplits` versus the persisted record (Q6) |
| 12 | `components/abstract/tabs/TabDataMaker.tsx` | only if the restored viewpoint has to pass through `initialViewpointId` |
| 13 | `docs/decisions.md` (docs commit) | R-MT-28, citing R-MT-27 and the L6e discovery as amended |

That is more than 5 files: confirmation required (Rule 19). The merge, done before Phase 2, touches `EditorV2.tsx`
(the conflict) and `docs/log-inbox/multi-tab.md` (the union).

## 8. Risks and dependencies

- **R1. Base.** Phase 2 on this base is 432 commits behind the trunk. Merge first.
- **R2. L4c.** It becomes blocking the moment a pane can hold another model (L6g). Keep D5.
- **R3. Edit latency.** About 350 ms with two or more panes on one model, against about 80 ms with one. It is
  user-visible and not diagnosed. It is cheap to trace in Phase 2 if it gets worse.
- **R4. D3 cannot be met at the target widths.** See Q11. Acceptance item 3 cannot pass as written.
- **R5. `~tabN` splits are not persisted** under the proposed shape.
- **R6. The numbers come from a React dev build** and a single 28-object model. Larger models were not measured.
- **R7. Node counts differ between same-viewpoint panes** (§6.4). Watch it under acceptance item 5 (no lost elements).

## 9. Recommended order

1. Merge `alfonso-frontend-jjtl` into `multi-tab-split-n`: resolve the two text conflicts, then run typecheck, vitest
   and build on the merged tree. The alternative, merging L6f into the trunk first, is equivalent in conflicts and
   lands L6f's GO'd work earlier, but it needs its own lane.
2. Phase 2 on the merged branch, graphical panes only.
3. As separate lanes: the Navbar squeezed-tab fix; L4c before L6g; L6h (textual pane).

## 10. Open questions for Alfonso

1. Merge the trunk into this branch before Phase 2? Recommended: yes, in its own lane commit.
2. Is L4c a hard prerequisite? Recommended: not for split-N while D5 holds; yes before L6g.
3. D2: is Abstract syntax a candidate between the named viewpoints and the textual syntax? Recommended: yes, after the
   named viewpoints.
4. Textual pane (D2 step 2, D7's text rules)? Recommended: a separate slice (L6h); split-N ships graphical panes first.
5. Persist by model (the bare tab), with `~tabN` tabs in memory? Recommended: yes.
6. Closing a tab: forget or keep its persisted split? Recommended: keep it (a reload closes every tab, so use the same
   rule).
7. Persist the active pane too? Recommended: yes, as one index.
8. Fallback viewpoint at read: Abstract syntax (R-MT-7) or "the model's default"? Recommended: R-MT-7.
9. Restored weights below the minimum width at a narrower window? Recommended: clamp proportionally and drop nothing.
10. editorPrefs is keyed by model only, so a duplicated project with the same model ids shares it. Recommended: a
    ticket, not this lane.
11. D3's halving rule with a 360 px minimum disables the icon after the first split at both 1600 and 1280 (panes of
    596 and 456 px). Recommended: when a new pane is added, redistribute all panes equally, and disable the icon when
    the tab's pane row divided by (N + 1) is below 360 px. That gives 3 panes at 1600 and 2 at 1280.
12. The edit latency of about 350 ms with two or more panes (R3): trace it inside Phase 2 or in a lane of its own?
    Recommended: a lane of its own after Phase 2, unless it blocks acceptance item 6.
