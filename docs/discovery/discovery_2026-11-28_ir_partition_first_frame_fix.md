# Discovery note: the partition first-frame fix, Phase 1

- Prompt-ID: P-2026-11-28-0205, chat C-2026-11-27-2037, front dcn, lane full (critical zone `viewpoint/ir/`)
- Session: 6f429fcc-a5cf-48c6-a6a2-d0efb83c3e3f
- Tree: `~/jjodel-w-partfix`, branch `partition-fix`, HEAD `1d3e04797`
- Executor model: Claude Opus 5.5 (`claude-opus-5-5`)
- Based on: `docs/discovery/discovery_2026-11-28_partition_first_frame_size.md` (P-2026-11-28-0110), §5.1 adopted.

This note is the Phase 1 of the lane: the first-step probe, the plan with `file:line`, the reading's lifecycle, the
risks and the Layer Impact Report. A hypothesis document; Phase 2 rereads the files.

## 1. First step: a child's reading is there before the container's first paint (measured)

Throwaway probe `frontend/scripts/smoke/_tmp_dcn_childread.ts` (gitignored), port 3149, on `1d3e04797` with the DCN class
viewpoint of P-2026-11-27-2340 (key `content: 'above'` on). A `MutationObserver` reads each child's
`.react-flow__node` wrapper (`offsetWidth`, `offsetHeight`) in the microtask after the commit that inserts or restyles
it, the slot a layout effect occupies; a `requestAnimationFrame` counter `fc` numbers the frames. Output in
`~/.jjodel-lanes/P-2026-11-28-0205/step1-out.json`.

| Scene | Children read at | Drone first painted at | Read = child's first painted box | Read = settled box |
|---|---|---|---|---|
| Switch | fc 34 (t 1008.3) | fc 35 (t 1011.1), 2960×664 | 4 of 4 | 0 of 4: each is 1 px taller |
| Reload | fc 98 (t 2699.6), `visibility: hidden` | fc 99 (t 2699.8), 2616×516 | 4 of 4 | 4 of 4 |

So the reading exists in the commit before the container's first paint, and at reload it already holds the settled
box (552×101, 560×83, 349×120, 209×56). That the publish then re-renders the canvas before the paint is the chain
measured for the container's own content (report §4.4, `framesAfterFirst: 0`); the gate probe of Phase 3 measures it
end to end for the children.

**New finding, the switch.** Every child shrinks by exactly 1 px one commit later (fc 36, t 1168.6). A diff of the
child's elements between the two reads: only the invariant row of the class changes, `.ir-row` 19 → 18 px, its
`span.mm-object__scalar` 16 → 17 px; the wrapper's class and inline style are the same in both reads. The child's own
content settles; it is not the layout. Its cause was not located (no change of `ensureViewCss`, called in
`irResolveCore.ts:290` at compile, was seen). Consequence for the fix: a reading taken only after a commit of
`IRNodeContent` can miss a change of the child's DOM that commits elsewhere, and a missed reading would then beat a
correct `measured` for good. The reading therefore also follows the wrapper with a `ResizeObserver` (§3). Consequence
for the acceptance: at the switch the children's first painted box is 1 px taller than one second later, whatever the
container does; the container follows them within one round trip. Reported, not chased.

## 2. Plan, by file

Every file is under `frontend/src/components/editor-v2/viewpoint/ir/` unless named otherwise.

1. `irContainerContent.ts` (90 lines). Beside the content registry, a child-size registry on the same `version` and
   listeners (`bump`, `:24`), so `useContainerContentVersion` (`:54`) and the memo dep `contentVersion`
   (`useIRContainment.ts:106`, `:288`) carry it with no new dep:
   `childSizeOf(vertexId)`, `publishChildSize(vertexId, size)` (the `CONTENT_EPSILON` rule of `:35-42`),
   `setChildSizeWanted(owner, ids | null)` (which vertices are read, per canvas, no bump; a vertex no owner wants loses
   its reading), `isChildSizeWanted(vertexId)`, and the hook `useChildSizeReading(vertexId, ref)`.
2. `IRNodeContent.tsx:321`, one line after `useContainerContentReading`: `useChildSizeReading(vertexId, contentRef)`.
3. `irContainment.ts`. `sizeOf` (`:600-603`) takes an optional reader and prefers its reading over `measured`;
   `applyContainerLayout` (`:652-659`) takes `childSizeOf` after `contentOf` and passes it at the four calls of `sizeOf`
   (`:700`, `:732`, `:766`, `:971`). A pure helper `layoutChildVertices(model)` returns the vertex ids of the visible
   children of the layout containers, the containers with a `layout` excluded (their box is computed, never read).
4. `useIRContainment.ts`. In the memo (`:180-288`) the wanted set is published per hook instance (a `useRef` token):
   `layoutChildVertices(model)` on the containment path, empty on the early returns (`:193`, `:196`) and when no
   container declares a layout; cleared on unmount. `:235` passes `childSizeOf`.
5. `__tests__/irContainerLayout.test.ts`: the three tests of report §6 and the 0.5 px threshold.
6. `frontend/scripts/probe/partition-first-frame.ts` (the name is free: `ls frontend/scripts/probe/` has no
   `partition-first-frame*`): the gate.

## 3. The reading's lifecycle

- **Wanted.** EditorV2 renders, `useIRContainment`'s memo builds the model and writes the wanted set of its canvas (a
  module write during render, idempotent, no notification, so no update of another component during render).
- **Read.** React Flow renders the nodes; each `IRNodeContent` runs its layout effect after every commit: when its
  vertex is wanted, it reads the `.react-flow__node` wrapper (`closest` from `contentRef`), the quantity React Flow
  stores as `measured`, and publishes. A second layout effect, keyed on the vertex and on whether it is wanted, attaches a
  `ResizeObserver` to the wrapper and publishes on every change the observer reports (the 1 px of §1).
- **Use.** A publish bumps the version; `useContainerContentVersion` re-renders EditorV2 synchronously (a layout-phase
  update); the memo reruns and `sizeOf` prefers the reading. React Flow's `measured` arrives later equal within 0.5 px,
  so the layout does not move again.
- **Kept.** Across a node's unmount, as the content reading (`irContainerContent.ts:9-10`). Dropped when no canvas
  wants its vertex any more, so a vertex that leaves every layout container goes back to `measured`.
- **Inert.** No layout container on the canvas: the wanted set is empty, no wrapper is read, no observer is attached,
  and `applyContainerLayout` returns at `:661` before any `sizeOf`. Without `childSizeOf`, `sizeOf` is today's.

## 4. Risks

- **One more synchronous render** on the first mount and at a switch: the one that today runs 300 to 500 ms later.
- **Feedback.** A child's wrapper is not sized by the layout (only containers are patched, `:992-998`), and the
  containers are excluded from the wanted set, so a reading cannot feed itself. The epsilon bounds the rest.
- **A resize by hand** of a child: React Flow changes the wrapper in the commit, the reading follows; the observer adds
  at most one render per frame of the gesture.
- **Wanted set computed in render**: a vertex that becomes a child of a layout container without its `IRNodeContent`
  re-rendering is read only from its next commit or observer report; until then `measured` is used, as today.
- **Children without `IRNodeContent`** (default view) or never mounted have no reading and behave as today.
- **The children's pop-in at reload** stays (React Flow hides an unmeasured node); a ticket, as the report recommends.

## 5. Files above five (RC-11)

Eleven, all named in the prompt's DOVE: the four of §2, `irContainerLayout.test.ts`, the probe, the addendum (one
section at the end, §14), `docs/decisions.md` (one R-GV row), `docs/log-inbox/dcn.md`, the prompt file, this note.

## 6. Layer Impact Report

```
LAYER IMPACT REPORT

Layers touched:
  [ ] D-layer (Redux raw data)
  [ ] L-layer (computed proxies)
  [ ] JjOM (model entities)
  [x] Canvas v2-flow (ReactFlow nodes/edges)
  [ ] Canvas classic
  [ ] Sync layer (useJjomSync hooks)
  [ ] Persistence (VersionFixer / jsxString)

Canvas v2-flow:
  - What changes: the box a layout container is drawn in, derived in session by applyContainerLayout, is computed from
    each child's wrapper as read in the DOM after its commit, in place of React Flow's measured, when a reading exists.
  - What does NOT change: no node position, no child size, no record under layoutKey, no write to Redux (R-LAY-4); the
    patch shape and the drop of a stale measured (irContainment.ts:992-998); every canvas with no layout container.
  - Cross-layer interaction: reads idlookup as today (recOf); no new subscription to the store; the version it bumps is
    the R-GV-19 one, already a dep of the decoration memo.
  - Side-effect safety vs other layers: no sync file (useJjomSync.ts, syncState.ts, canvasToJjom.ts), no DVertex.new or
    DVoidEdge.new2/new3, no TRANSACTION, no VersionFixer, no EditorV2.tsx.

Smoke-test scenarios potentially affected:
  - DCN class viewpoint, switch and reload after a save: Drone and Mode first painted at the settled box.
  - bpmn-lanes-fixture.ts: 12 of 12, pools at their stored boxes.
  - A canvas with no layout container: no reading, identical nodes (unit test 3).
```
