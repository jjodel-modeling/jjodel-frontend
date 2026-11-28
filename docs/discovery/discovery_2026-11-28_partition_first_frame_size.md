# Discovery: a partitions container changes size after its first frame

- Prompt-ID: P-2026-11-28-0110 (prompt committed in `72e92c2d9`), chat C-2026-11-27-2037
- Session: 18a94e60-f96f-443f-90c6-fabc7fca573b
- Tree: `~/jjodel-w-partsize`, branch `partition-size`, HEAD `72e92c2d9` (the prompt commit on `963ba0413`)
- Executor model: Claude Opus 5.5 (`claude-opus-5-5`)
- Lane: discovery, read-only. Two throwaway probes, gitignored, not committed:
  `frontend/scripts/smoke/_tmp_partsize_bpmn_frames.ts` and `frontend/scripts/smoke/_tmp_partsize_dcn_frames.ts`.
  Both ran through `node frontend/scripts/lane-run.mjs probe ... --port 3148`. Logs are in `~/.jjodel-lanes/P-2026-11-28-0110/`.

This report is a set of hypotheses with evidence, not a reference. A downstream lane rereads the real files.

## 1. Objective

On the DCN class level, the box of `Drone` (a `partitions` container) and of its partition `Mode` changes size for
200 to 600 ms after the first painted frame (P-2026-11-27-2340). The prompt asks four things:

1. where the first pass reads the children's sizes, and why the first and settled passes differ by these amounts;
2. whether a BPMN pool shows the same jump;
3. the smallest fix that makes the first painted frame the settled one, and whether it touches the critical zone;
4. the tests that would pin it.

## 2. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The first pass sizes the partitions before React Flow has measured the children (the guess of P-2026-11-27-2340). | **Partly.** It holds for the reload. At a viewpoint switch the children were already measured, but under the previous viewpoint (§4.2). |
| H2 | The children's boxes are final in the first frame. | **Holds for their DOM box.** At reload, though, the children are `visibility: hidden` in that frame. The 360 px overhang that P-2026-11-27-2340 measured was never painted (§4.1). |
| H3 | A BPMN pool shows the same jump. | **Falsified on `bpmn-lanes-fixture.ts`.** Its pools keep the same box from the first frame in both scenes. The mechanism is still there: the hand-set size hides it (§4.3). |
| H4 | The jump is caused by `content: 'above'` (R-GV-19). | **Falsified.** The jump happens with and without the key. With the key, the content reading is already applied in the first painted frame (§4.4). |

## 3. Files read

Code was read in windows; no fixture or the forbidden files (`irCompile.ts`, `irTypes.ts`, `EditorV2.tsx`) was read whole.

- `frontend/src/components/editor-v2/viewpoint/ir/useIRContainment.ts` (whole, 301 lines)
- `frontend/src/components/editor-v2/viewpoint/ir/irContainment.ts` windows 578, 590-689, 689-734, 735-884, 983-997
- `frontend/src/components/editor-v2/viewpoint/ir/irPartitions.ts` (grep of `cover`, `contentW`, `contentAbove`)
- `frontend/src/components/editor-v2/viewpoint/ir/irContainerContent.ts` lines 80-90 (and a grep)
- `frontend/src/components/editor-v2/viewpoint/ir/IRNodeContent.tsx` (grep: lines 110, 321)
- `frontend/src/components/editor-v2/EditorV2.tsx` windows 1770-1819, 1894-1943, 5128-5177 (and a grep)
- `frontend/node_modules/@xyflow/react/dist/esm/index.mjs` (v12.10.2) windows 2080-2124, 2180-2239, 3312-3333, 276-300 (and a grep)
- `frontend/node_modules/@xyflow/system/dist/esm/index.mjs` line 777 (`nodeHasDimensions`)
- `frontend/scripts/smoke/_tmp_dcn_content_frames.ts` (windows 85-160, 205-260), `frontend/scripts/probe/bpmn-lanes-fixture.ts` (windows 133-157, 184-187, 331-365, 422-441)
- `~/.jjodel-lanes/P-2026-11-27-2340/probe-frames-nokey.log` (whole), `probe-frames-key.log` (the `B reopen` lines)
- `docs/log-inbox/dcn.md` lines 688-720

## 4. Findings

### 4.1 Where the first pass reads the children's sizes (read)

The partition `cover` comes from the box of each child. That box comes from `sizeOf`, which falls back to a fixed size when a
node has neither a `measured` nor a `width`:

- `irContainment.ts:600-603`:
  ```
  const sizeOf = (n: Node): { w: number; h: number } => ({
      w: (n.measured?.width ?? n.width ?? 160) as number,
      h: (n.measured?.height ?? n.height ?? 60) as number,
  });
  ```
- `irContainment.ts:729-733` `nodeBox`: `const s = sizeOf(n); return { x: p.x, y: p.y, w: s.w, h: s.h };`
- `irContainment.ts:799` in `needOf`: `const r = pinned.get(k) ?? frameOf(k) ?? stackOf(k) ?? nodeBox(k);`
- `irContainment.ts:831` in `specOf`: `...(need.start && need.end ? { cover: { x0: need.start.x, y0: need.start.y, x1: need.end.x, y1: need.end.y } } : {}),`
- `irContainment.ts:578`: `export const PARTITION_CONTENT_MARGIN = 16;` (the margin added past the children's far edges, `:811`).

The pass runs during render, in the decoration memo. Its only size input is the canvas state's `nodes`:

- `useIRContainment.ts:235`: `outNodes = applyContainerLayout(outNodes, model, state.idlookup, ..., hidden, containerContentOf);`
- `useIRContainment.ts:288`: `}, [nodes, edges, irSig, collapseVersion, edgeInteractionVersion, oaeSlotsSig, markDep, channelSig, foldDep, contentVersion]);`
- `EditorV2.tsx:1784-1785` (`stableNodes`): a change of `measured` is what passes a new array to the memo.

`measured` reaches the canvas state only on the round trip through React Flow. The ResizeObserver measures the node, then
`updateNodeInternals` runs, then `triggerNodeChanges` (`index.mjs:3315-3332`), then EditorV2's dimension filter
(`EditorV2.tsx:5170-5175`: `lastMeasuredDimsRef.current.set(...)` ... `onNodesChange(changesToApply);`), then `setNodes`,
then a new render of the whole canvas.

React Flow hides an unmeasured node. The container, though, gets a `width` from the layout patch, so it counts as
dimensioned and is drawn:

- `index.mjs:2123`: `const hasDimensions = nodeHasDimensions(node);`
- `index.mjs:2237`: `visibility: hasDimensions ? 'visible' : 'hidden',`
- `@xyflow/system index.mjs:777-779`: `(node.measured?.width ?? node.width ?? node.initialWidth) !== undefined && ...`
- `irContainment.ts:993-997`: the layout sets `next.width`/`next.height` on the containers it patches.

### 4.2 The amounts, by mechanism (measured on `72e92c2d9`, DCN class viewpoint, no key)

The run `probe-_tmp_partsize_dcn_frames.log` records every child by id, including the frame before the switch.

The children of `Mode` at rest are Charging (1560,280, 552×101), Ready (2460,280, 560×83), Flying (60,500, 349×120)
and Empty (1260,500, 209×56). The settled box is
`2992 × 576 = (2460+560+16−44) × (500+120+16−60)`.

**M1, reload.** The children have no `measured` and no `width`, so `sizeOf` returns 160×60. The first frame is
`2592 × 516 = (2460+160+16−44) × (500+60+16−60)`, which matches exactly. In that frame the four children have
`visibility: hidden` (vis 0 at t=1330.1, `B reopen analysis`). They appear together with the settled container in the next
sampled frame (t=1844.6). Only one frame comes between them: the round trip of §4.1 is a single long task of 335 to 515 ms.

What is painted wrong is an empty container at the fallback size. The 360 px overhang of `Ready` measured by
P-2026-11-27-2340 was in the DOM box of a hidden node.

**M2, viewpoint switch.** The children are visible in the first frame (vis 1), with their new DOM size. The container,
though, is laid out on the `measured` they carried from the previous viewpoint. The last frame before the switch
(t=10) has Ready at 2460,280 with size 528×203. The first frame is 2960 wide = `2460+528+16−44`, which matches exactly.

Its height of 664 requires a child bottom at 708. Flying (y 500) is the only child that can give it, with a height of 208.
Flying had no node in the DOM of the previous viewpoint (`null` in the t=10 state), so the source of its 208 was not seen.
That part is inferred, not measured.

The settling comes in two steps (t=1652.7, then 1895.2, then 2255.9; 603 ms in this run, 321 to 364 ms in
P-2026-11-27-2340). The middle step is the children themselves shrinking by 1 px (Charging 102→101, Ready 84→83, ...),
followed by the container one frame later.

Where the `measured` survives the change of viewpoint was not located. The claim is the size match above, not a code
path.

### 4.3 BPMN pools (measured on `72e92c2d9`, `probe-_tmp_partsize_bpmn_frames.log`)

The scene is `buildBpmnScene` of `bpmn-lanes-fixture.ts`. In scene A the probe switches Structured → BPMN with the sampler
running. In scene B it saves, reloads and reopens the model with BPMN active.

- **Switch.** There is one state after the switch (t=1217.9): Shop 900×360, Customer 900×200, Supplier 900×40,
  Sales and Warehouse 870×180. There is no intermediate frame. The previous viewpoint's sizes were stale (Order received
  213×78 → 36×36, In stock? 228×102 → 50×50) and changed nothing.
- **Reload.** The first frame (t=976.6) already has Shop, Customer, Sales and Warehouse at their settled boxes. The
  unmeasured events are hidden (4×4, vis 0), and so is Supplier (200×42, vis 0). The next state (t=1206) only shows them.

Why there is no jump: Shop and Customer carry a size set by hand (`[900, 360]`, `[900, 200]`,
`bpmn-lanes-fixture.ts:138-139`). Their children sit well inside it, so the extent is the stored size whatever `sizeOf`
returns. A pool without a stored size, or with a child near its far edge, would jump by the same mechanism. That case
was not built in this phase.

### 4.4 The key is not the cause, and its reader is the precedent for a fix (measured, P-2026-11-27-2340 log)

The keyed reload in `probe-frames-key.log` has its first frame at t=695 with `v: 2`. The content reading
(`{"w":200,"h":127}`) is already applied there: Mode starts at y 187 in that frame, under the content (`"framesAfterFirst":0`).

So a reading taken in a `useLayoutEffect` and published through `useSyncExternalStore` reaches the container's box
before the first paint:

- `irContainerContent.ts:83-88`: `export function useContainerContentReading(...) { useLayoutEffect(() => { ... publishContainerContent(vertexId, measureContent(el)); }); }`
- `IRNodeContent.tsx:321`: `useContainerContentReading(vertexId, compiled.kind === 'graphVertex' && compiled.containment?.layout?.content === 'above', contentRef);`
- `index.mjs:276-281` (`StoreUpdater`): `// We use layout effects here so that the store is always populated before any child useEffect or useLayoutEffect fires.`
  The nodes reach React Flow's store in the same commit.

Not explained: the keyed reload's first width, 2616, is 24 px wider than the unkeyed 2592. Its children's first-frame
boxes are not in that log.

## 5. Fix proposal

### 5.1 Recommended: read the children's size before paint (covers M1 and M2)

1. **A child-size registry**, next to the content one (in `irContainerContent.ts`, or in a new `irChildSize.ts`).
   It has `publishChildSize(vertexId, {w, h})`, published at 0.5 px or more (`CONTENT_EPSILON`), and `childSizeOf(vertexId)`.
   It bumps the same version that `useContainerContentVersion` already returns, so `useIRContainment.ts:288` needs no new dep.
2. **A reading in `IRNodeContent.tsx`**, a `useLayoutEffect` like `:321`. After every commit it reads the
   `.react-flow__node` wrapper's `offsetWidth`/`offsetHeight`, the same quantity React Flow will store as `measured`.
   It runs only for a vertex whose object is a visible child of a layout container. Inert otherwise.
3. **`applyContainerLayout` gets an optional `childSizeOf` parameter**, like `contentOf` (`irContainment.ts:658`).
   `sizeOf` prefers the reading over `measured` (`:600-603`). The pass stays pure; `useIRContainment.ts:235` passes it.

After this change:

- **M1.** The hidden children's DOM box is already final (552×101 read at vis 0, §4.2). The container settles in the first frame.
- **M2.** The reading replaces the stale `measured`.
- **Later.** React Flow's `measured` arrives equal to the reading within 0.5 px, so the layout does not move again.

**Files.** `irContainerContent.ts` (or a new file), `IRNodeContent.tsx`, `irContainment.ts`, `useIRContainment.ts`, plus
tests. All four are under `viewpoint/ir/`, which is in the CLAUDE.md §3.1 table (IR execution rendering). None is a sync
file of §3.2, and there is no D-layer write (R-LAY-4). A Layer Impact Report (Canvas v2-flow only) should be produced, as
P-2026-11-27-2340 did. No `EditorV2.tsx`, no `irCompile.ts`/`irTypes.ts`.

**Risks.**

- **Paint timing not measured.** That the chain (child layout effect, uSES publish, EditorV2 render, StoreUpdater layout
  effect) lands before paint is measured for the container's own content (§4.4), not yet for children. The fix lane's
  first probe must show it.
- **Render cost.** The first mount gains one synchronous re-render. It is the same render that today runs 300 to 500 ms
  later, moved in front of the paint.
- **Feedback loop.** A child whose size depends on its container could loop. The epsilon and the reading of the
  wrapper, not of the content, bound it. A child resized by hand changes its DOM in the same commit, so the reading follows.
- **Children without a reading.** A child without `IRNodeContent` (default view) or never mounted (`decorateUnmeasured`,
  `EditorV2.tsx:1909`) has no reading and behaves as today.
- **Children still pop in.** The children themselves stay hidden at reload until React Flow measures them
  (`index.mjs:2237`). The container is then right but empty for the same 300 to 500 ms. That is React Flow behaviour, not
  this bug.

### 5.2 Smaller alternative: hide the container until its children are measured (M1 only)

In `applyContainerLayout`, a `partitions` container is marked pending when any visible child is sized by the fallback of
`sizeOf` (no `measured`, no `width`). The mark is a class (for example `ir-layout-pending`), with
`visibility: hidden` in a SCSS file under `viewpoint/ir/`. The container then appears in the same frame as its children.

This touches one pure function and one style rule and is easy to unit-test. It does not cover M2: a stale `measured` cannot
be told from a fresh one in the node. Hiding on a switch would need the children's `measured` reset on a viewpoint
change, in `EditorV2.tsx`. That widens the scope and blanks every node for a frame.

## 6. Tests that would pin it

1. **`__tests__/irContainerLayout.test.ts`: fallback child.** A child with no `measured` and a `childSizeOf` reading of
   560×83. The container box covers the reading (`x1 = x + 560 + 16`). Kills: dropping the reading from `sizeOf`.
2. **The same file: stale child.** A child with `measured` 528×203 and a reading 560×83. The reading wins (the height
   shrinks). Kills: inverting the precedence (`measured ?? reading`).
3. **The same file: no reading.** Without `childSizeOf` the output is byte-identical to today's. This pins the inertness.
4. **The registry, next to the content reader's tests.** A move below 0.5 px does not publish; one at 0.5 px or more
   bumps the version.
5. **Probe acceptance gate.** The sampler of this phase, reduced: the first frame with Drone visible equals the settled
   frame, at the switch and at the reload (no key and key), and the BPMN pools are unchanged.
   `bpmn-lanes-fixture.ts` 12 of 12. Committing a reduced sampler under `frontend/scripts/probe/` is question 3.

## 7. Lane plan

1. **Lane 1 (fix, critical zone, xhigh).** Steps 1-3 of §5.1 and tests 1-4. Its first action is a probe of the paint
   timing on the switch and the reload. If that probe shows the container settled only one frame after the reading, the
   lane stops and asks whether to fall back to §5.2.
2. **Lane 1, closing.** Probe gate 5. R-GV-19 is unchanged; a new provisional row (R-GV-20) records the reading's precedence over `measured`.
3. **Optional lane 2.** A BPMN pool without a stored size, with a child near its edge, in `bpmn-lanes-fixture.ts`. That
   case shows the jump on BPMN and pins it there too.

## 8. Open questions

1. Fix shape: the child-size reading (§5.1) or hide-until-measured (§5.2)? Recommended: §5.1, the only one that covers the switch.
2. Should the children's own pop-in at reload (React Flow hides them until measured) be addressed? Recommended: no, a separate ticket at most.
3. Should the reduced frame sampler be committed as a probe gate under `frontend/scripts/probe/`? Recommended: yes, in the fix lane.
4. Should the keyed reload's extra 24 px (2616 vs 2592) be explained before the fix? Recommended: no, the fix lane's probe will show whether it survives.
5. Should the fix lane locate where a child's `measured` survives a viewpoint change? Recommended: no, the reading makes that path irrelevant to the layout.
