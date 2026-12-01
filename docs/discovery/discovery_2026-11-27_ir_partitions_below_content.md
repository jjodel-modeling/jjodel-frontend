# Discovery: partitions below the container's own content, an additive IR key

Prompt-ID: P-2026-11-27-2340 · Prompt: `docs/prompts/claude_2026-11-27_2340_prompt_ir_partitions_below_content.md`
Chat: C-2026-11-27-2037 · Front: dcn · Session: d0143f70 · Tree: `~/jjodel-w-dcn-notation`, branch `dcn-notation` at
`ed051acd2` · Executor: Claude Opus 5.5 · Date: 2026-11-27

This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream rereads the
real files. Every claim below is **read** (a file of this tree at `ed051acd2`) unless it says **measured**; this phase
ran no probe, so the only measured numbers are the ones quoted from the discovery of P-2026-11-27-2058 §3a.

## 0. Objective and verdict

R-DCN-39 draws a viewpoint as a partition of its static class, below the class's own rows. Today a `partitions`
container lays its partitions from its own top edge. Find where the region origin is computed, where the container's
content size comes from, how the R-GV-17 cover interacts with an offset origin, and fix the file list of Phase 2.

**Verdict.** The key is honourable inside `viewpoint/ir/` with no critical-zone file. The one gap the prompt did not
expect: **no production caller measures the container's own content.** `contentW`/`contentH` exist on the input of
`layoutPartitions` but only tests set them (§2.2). Phase 2 therefore needs a small measurement channel, DOM to layout
pass, in addition to the geometry.

## 1. Hypotheses under test

1. H1: the region origin is computed in one place, `layoutPartitions`, from the container's position, band and padding.
   **Holds** (§2.1).
2. H2: the caller feeds `contentH` from a measurement of the container's labels and compartments (the prompt's «the
   caller that feeds `contentH`»). **Falsified** (§2.2): no caller in `frontend/src` passes it.
3. H3: with the key absent, an offset of zero leaves every existing view's geometry unchanged to the pixel. **Holds by
   construction** if the offset is gated on the key and the content is measured only for views that declare it (§4).
4. H4: the R-GV-17 cover composes with an offset origin without a new branch. **Holds** (§2.3): the origin test
   compares `t[0]` with the region start, which only needs the offset added on both sides.
5. H5: a horizontal stack gets «content on the left» from the same code. **Partly** (§2.4): the pure function does
   it for free, but the key's name says `above`, and the authoring and runtime would accept an inapplicable key unless
   refused. Recommended: refuse on horizontal.

## 2. Findings

### 2.1 Where the region origin is computed

`frontend/src/components/editor-v2/viewpoint/ir/irPartitions.ts:119`:

> `const t: number[] = [atMain + bandMain + pad];`

and the origin, moved only by a cover, `irPartitions.ts:128`:

> `const originMain = t[0] < atMain + bandMain + pad ? t[0] - pad - bandMain : atMain;`

The content only floors the far border, `irPartitions.ts:125`:

> `const endMain = Math.max(t[n] + pad, atMain + storedMain, atMain + contentMain);`

and the cross extent, `irPartitions.ts:139`:

> `const endCross = Math.max(regionEnd + pad, atCross + storedCross, atCross + contentCross);`

So point 2 of the prompt (width = the larger of the content's and the partitions') already holds for any `contentW`
handed in; only the main-axis start is missing.

### 2.2 Where `contentH` comes from: nowhere in production

Search: `command grep -rn 'layoutPartitions\|contentH' frontend/src --include='*.ts' --include='*.tsx'`, and the same
for `contentW`. Positive control in the same run: the declaration `irPartitions.ts:37` and the read `irPartitions.ts:109`
were found. Hits outside `irPartitions.ts`, `shapeRegistry.ts` and `useContentSize.ts` (another `contentH`, a local of
the shape-sizing contract): only `__tests__/irPartitions.test.ts:68` and `:128`. The five production calls never set it:

- `irContainment.ts:780-783`, `needOf` (a nested `partitions` container sized for its parent):
  > `container: { x: 0, y: 0 }, axis: layout.axis, header: layout.header, padding: layout.padding,`
- `irContainment.ts:841-842`, `stackOf` (a `partitions` container held by a self frame):
  > `container: { x: at.x, y: at.y, w: rec.w, h: rec.h, isResized: !!rec.isResized }, axis: layout.axis, header: layout.header,`
- `irContainment.ts:902`, the stack at rest during a paired resize; `irContainment.ts:915-918`, the drawn stack, both
  with `container: box`, where `box` is `irContainment.ts:888-890`:
  > `: { x: at.x, y: at.y, w: rec.w, h: rec.h, isResized: !!rec.isResized };`
- `utils/elkContainers.ts:267-268`, the toolbar Auto layout:
  > `container: { x: 0, y: 0, w: storedC?.w, h: storedC?.h, isResized: !!storedC?.isResized },`

The «measured content» of the discovery §3a (the 5 rows at 32, 50, 68 flow px) is the DOM of the node, rendered by
`IRNodeContent.tsx`; the layout pass (`applyContainerLayout`, `irContainment.ts:651`) is pure over React Flow nodes and
the idlookup and never sees it. The node's `measured` size is not the content either: the pass itself writes the
node's `w`/`h` (`irContainment.ts:920`).

**What can measure it.** The container's own content is the flex column `.ir-node-content`
(`IRNodeContent.tsx:647-650`, style `irStyle.ts:24`), with the labels and compartments in flow and the header band
absolute (`irStyle.ts:256`: `.ir-node-content .ir-header-band { position: absolute; top: 0; left: 0; ...`). Its
reading at `max-content` is already the project's method for content size, `useContentSize.ts:58-77`
(`measureIntrinsic`), with the measured fact that the reading does not move with the box (`useContentSize.ts:14-19`:
«At `max-content` the reading is invariant over every box tried (75 cases)»). At `max-content` an absolute band adds
nothing, so the reading is exactly «name labels and field compartments», border included. The reading is cached per
element by `intrinsicMeasureCache.ts` (`readIntrinsic`, `:119`). The partitions are separate React Flow nodes, so they
are not inside the element measured.

**How it can reach the pass.** The decoration memo of `useIRContainment.ts:177-284` recomputes on its deps; a
module-level reading needs a version in the deps, as `useCollapseVersion` does (`irCollapseState.ts:60-61`:
`return useSyncExternalStore(subscribe, getCollapseVersion, getCollapseVersion);`). With no container declaring the
key the version never moves, so the memo's invalidation stays as it is (the same inert-dep pattern as `markDep`,
`useIRContainment.ts:149-160`).

### 2.3 The cover of R-GV-17 with an offset origin

The borders are pushed up by covers, `irPartitions.ts:121-124`:

> `t[i] = Math.min(t[i], covers[i]?.m0 ?? Infinity, t[i + 1] - floorOf(i));`

and the origin follows `t[0]` when it goes above the region start (§2.1, `:128`). With a lead `L` (the content's main
extent) the region start becomes `atMain + bandMain + L + pad`, and the origin `t[0] - pad - L - bandMain` when a cover
takes `t[0]` above it. A child dragged up into the rows then moves the whole frame, content included, up: the content
stays above the partitions, the children do not move (R-GV-6, R-GV-17). No new branch: the lead is added to the two
expressions. A drag of the container as a whole is untouched: `box` follows `anchorOf` (`irContainment.ts:712-717`),
and the partitions are placed from `box`, so they move with it.

### 2.4 Horizontal

`irPartitions.ts:109` already reads the content on the main axis (`vertical ? c.contentH : c.contentW`), so a lead of
`contentMain` gives a horizontal stack «content on the left» with no extra branch in the pure function. Two reasons to
refuse it anyway: the key's value reads `above`, which is false on that axis; and the content's rows flow top to
bottom, so on a horizontal stack the rows would occupy a full-height column of the content's width, a picture no view
asks for. The compile reads keys permissively and drops a key that does not apply (`irCompile.ts:447-448`:
`if (out.mode === 'partitions' && r.separator === 'dashed') out.separator = 'dashed';`), and `validateIR` refuses a key
off its mode (`irValidate.ts:374-376`). The same two rules for `content` make the refusal hold at authoring time and at
run time, where `validateIR` does not gate (it is called by the authoring panels and `irCreationSeed.ts:153` only).

### 2.5 The key's name

Grep `'above'` under `viewpoint/`: only `formAutoLayout.ts:292-326`, `irTypes.ts:372-373` and their tests, the form's
`labelPlacement`, another type. `ContainmentLayout` (`irTypes.ts:606-619`) has no `content` key; `PartitionSpec.content`
(`irPartitions.ts:26`) is a number on another interface. No collision: `content: 'above'` is kept.

### 2.6 Tests that pin today's geometry

Counts of `it(` lines over the whole files: `__tests__/irPartitions.test.ts` 30, `__tests__/irContainerLayout.test.ts`
69, `utils/__tests__/elkContainers.test.ts` 13, `__tests__/irValidate.test.ts` 64; the compile of the layout keys is
pinned in `__tests__/ir.test.ts:2604-2607`. Two pin the content floor: `irPartitions.test.ts:68` and `:128`. None
declares the new key, so all stay as they are.

### 2.7 The probe helper

`frontend/scripts/probe/bpmn-lanes-fixture.ts:331-336`:

> `await page.locator('.toolbar-viewpoint-trigger:not([disabled])').first().click();`

The picker is `button.syntax-chip` (`Toolbar.tsx:1282-1286`, `className={'syntax-chip' + ...}`), its options still
`.toolbar-viewpoint-menu__option`. The same stale class is read at `bpmn-lanes-fixture.ts:726` and `:731` (outside
`pickViewpoint`: with it gone the code always reopens the model and always picks, which works once the helper is
fixed) and in `gv-right-margin.ts:137,142`, `library-gallery-clone.ts:380`, `lost-containment-write.ts:147`. Out of the
prompt's scope (`pickViewpoint` only): a ticket.

## 3. Files read

- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irPartitions.ts` (whole, 176 lines)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irContainment.ts` :19-28, :620-949
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/useIRContainment.ts` :100-296
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/IRNodeContent.tsx` :600-799 (grep :316-317, :562)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/useContentSize.ts` :1-274
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/intrinsicMeasureCache.ts` :1-80 (grep :100, :119)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irCollapseState.ts` (grep :9-17, :55-61)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irTypes.ts` :596-625, :1138-1149
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irCompile.ts` :410-452
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irValidate.ts` :340-382
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/irStyle.ts` (grep :24-65, :256-261)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/authoring/graphVertexAuthoring.ts` :174-200
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/utils/elkContainers.ts` :255-290
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/viewpoint/ir/__tests__/irValidate.test.ts` :695-720; `__tests__/ir.test.ts` (grep :2604-2607)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/scripts/probe/bpmn-lanes-fixture.ts` :325-340, :726-733
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/scripts/smoke/_tmp_dcn_classvp.ts` (whole, 228 lines, gitignored)
- `/Users/alfonso/jjodel-w-dcn-notation/frontend/src/components/editor-v2/Toolbar.tsx` :1280-1290
- `/Users/alfonso/jjodel-w-dcn-notation/docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` :1-179
- `/Users/alfonso/jjodel-w-dcn-notation/docs/spec/claude_spec_2026-10-10_ir_graphvertex_containment_addendum.md` :198-230
- `/Users/alfonso/jjodel-w-dcn-notation/docs/decisions.md` :6345-6362 and grep of R-GV rows (last: R-GV-18 at :6349)

## 4. Phase 2 plan and the exact file list

The key: `containment.layout.content?: 'above'`, `partitions` with axis `vertical` only. Geometry in the pure function,
the measurement in the node, the reading in the pass.

| # | File | What changes |
|---|---|---|
| 1 | `viewpoint/ir/irPartitions.ts` | `PartitionLayoutInput.contentAbove?: boolean`; the lead `L = contentMain` when set, added to the region start (`:119`) and to the origin test (`:128`). |
| 2 | `viewpoint/ir/irTypes.ts` | `ContainmentContent = 'above'`; optional `content` on `ContainmentLayout` and `CompiledContainmentLayout`. |
| 3 | `viewpoint/ir/irCompile.ts` | `CONTAINMENT_CONTENTS` vocabulary; `content` kept on vertical `partitions` only. |
| 4 | `viewpoint/ir/irValidate.ts` | refused off `partitions`, on `horizontal`, and outside its vocabulary. |
| 5 | `viewpoint/ir/irContainerContent.ts` (new) | the reading per vertex, its version and hook, and the node-side measuring hook (`max-content` on `.ir-node-content`, published on a change of at least 0.5 px). |
| 6 | `viewpoint/ir/IRNodeContent.tsx` | one call of the measuring hook, enabled only when its layout declares `content: 'above'`. |
| 7 | `viewpoint/ir/irContainment.ts` | `applyContainerLayout(..., contentOf?)`, optional; `contentW`, `contentH` and `contentAbove` handed to the four calls of §2.2 when the container declares the key. |
| 8 | `viewpoint/ir/useIRContainment.ts` | the version in the memo's deps, the reader passed to the pass. |
| 9 | `__tests__/irPartitions.test.ts`, `__tests__/irValidate.test.ts`, `__tests__/ir.test.ts`, `__tests__/irContainerLayout.test.ts` | the tests of the five points, the compile and the validator. |
| 10 | `frontend/scripts/probe/bpmn-lanes-fixture.ts` | `pickViewpoint` only. |
| 11 | docs: the addendum (new §13), `docs/decisions.md` (R-GV-19), `docs/log-inbox/dcn.md`, the prompt's Status | as the prompt says. |

Rows 5, 6 and 8 are outside the prompt's expected list (the measurement of §2.2). Rule 19 (over five files): the list
above is the declaration; the prompt makes Phase 1 the place that fixes it and Phase 2 follows in cascade (RC-21,
RC-25, RC-26).

## 5. Dependencies and risks

1. **Critical zone.** §3.1 of `CLAUDE.md` lists the directory `viewpoint/ir/` («IR execution rendering»); the prompt
   declares the lane outside the critical zone and names its exclusions (`useJjomSync.ts`, `canvasToJjom.ts`,
   `jjomTransformers.ts`, `portDistribution.ts`, `handlePosition.ts`, `DV.tsx`, `VersionFixer.tsx`), none of which is
   touched; the §3.2 trigger list is not hit. A Layer Impact Report is written in chat for the record.
2. **One frame late.** The first render has no reading: the partitions are drawn as today for one commit, then the
   reading lands and the pass recomputes. The reading does not depend on the box (§2.2), so it converges in one step.
3. **Not rendered, not measured.** The canvas renders only visible nodes (`onlyRenderVisible`, discovery
   P-2026-11-27-2058 §2.2): a container never on screen keeps today's geometry until it is. Readings are kept on
   unmount, so scrolling away does not move a frame.
4. **Keyed by vertex.** Two tabs showing one vertex through two views that both declare the key, with different rows,
   share the last reading. No fixture does this.
5. **Auto layout** (`elkContainers.ts:267`) does not know the lead: it places a pool's children from the container's
   top. Out of scope (not in the DOVE); the presentation pass then grows the first partition around them (R-GV-17).
   A ticket.
6. **Authoring form** (`graphVertexAuthoring.ts:193-200`) keeps unknown keys through its spreads, so switching a
   container with the key to `free` or `horizontal` leaves a key `validateIR` refuses. Out of scope: a ticket.
7. **Band and content together.** The band is absolute over the flow (§2.2), so on a container that declares both, the
   content draws under the band while the partitions start below band plus content. No view declares both.

## 6. Decisions taken (unattended)

1. The key is `content: 'above'`, the prompt's name (§2.5). Recommended: keep it.
2. Refused on `horizontal` by `validateIR` and dropped there by the compile; the pure function stays axis-generic,
   and its horizontal test pins «content on the left» on the main axis (§2.4). Recommended: refuse.
3. The content is read from the DOM at `max-content` through a new module, `irContainerContent.ts`, with a version in
   `useIRContainment`'s memo (§2.2). Recommended: this channel, not node data (which `EditorV2` rebuilds) and not an
   estimate from the IR (not «measured»).
4. Readings are kept on unmount (§5.3). Recommended: keep.
5. The decision row is R-GV-19, provisional, unattended.

## 7. Decisions awaiting Alfonso

None of the RC-26 list.
