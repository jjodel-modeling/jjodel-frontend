# Layer Impact Report, at ratification: branch `partition-fix` (R-GV-21)

Written by lane P-2026-11-28-1505 (chat C-2026-11-27-2037) on 2026-11-28, after the merge of `alfonso-frontend-jjtl`
(`b6c74fc47`) into `partition-fix` (merge `415919087`). Lane P-2026-11-28-0205 touched
`frontend/src/components/editor-v2/viewpoint/ir/`, which CLAUDE.md §3.1 lists in the critical zone; its report was
written before the diff, in `docs/discovery/discovery_2026-11-28_ir_partition_first_frame_fix.md` §6. This file is the
ratification copy. Alfonso checked the first frame on localhost:3005 at 14:59 («mi sembra ok») and gave the go-ahead to
merge.

Files under `viewpoint/ir/` that the branch changes against the trunk: `irContainerContent.ts` (+71, the child-size
registry beside the content registry), `irContainment.ts` (+40 -8, `sizeOf` takes a reader, `applyContainerLayout`
takes `childSizeOf`, `layoutChildVertices`), `useIRContainment.ts` (+21 -4, the read set per hook instance), `IRNodeContent.tsx`
(+4 -1, one call, `useChildSizeReading`), `__tests__/irContainerLayout.test.ts` (+73 -2); outside it, the probe
`frontend/scripts/probe/partition-first-frame.ts`. No §3.1 sync file, no D-layer write path, no `VersionFixer`, no
`EditorV2.tsx`.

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
  - What changes: on a canvas with a container that declares a `layout`, the box that applyContainerLayout derives
    in session for that container is computed from each child's `.react-flow__node` box as read in the DOM in a
    layout effect after its commit and on every ResizeObserver report, in place of React Flow's `measured`, when a
    reading exists. The container is painted at its settled size from its first frame instead of growing one
    measurement later.
  - What does NOT change: a canvas with no layout container (nothing is wanted, nothing read, no observer, `sizeOf`
    as before); containers that declare a layout and partitions of a `partitions` container (their box is computed,
    never read); node positions, child sizes, records under layoutKey, any Redux write (R-LAY-4); the patch shape and
    the drop of a stale `measured`; children without IRNodeContent (default view).
  - Cross-layer interaction: reads idlookup as before; no new store subscription; the version it bumps is the R-GV-19
    one, already a dep of the decoration memo.
  - Side-effect safety vs other layers: no sync file (useJjomSync.ts, syncState.ts, canvasToJjom.ts), no DVertex.new
    or DVoidEdge.new2/new3, no TRANSACTION, no VersionFixer. Readings under 0.5 px are ignored; containers are out
    of the read set, so a reading cannot feed itself.

Render paths:
  - Changes: a vertex drawn inside a container that declares a `layout`, at any depth, on the first frame after a
    viewpoint switch and after a reload (one more synchronous render, the one that used to run 300 to 500 ms later).
  - Unchanged: every vertex outside a layout container; the default view; BPMN pools at their stored boxes.

Evidence:
  - frontend/scripts/probe/partition-first-frame.ts, P-2026-11-28-0205 on the DCN class viewpoint: Drone 2992x576
    from the first painted frame at a switch (was 2960x664) and at a reload after a save (was 2616x516), Mode and its
    four children unchanged within 0.5 px, none outside its container; bpmn-lanes-fixture.ts 12 of 12.
  - Lane P-2026-11-28-1505, on the merge: the reload scene again Drone 2992x576 at 44,60 from its first painted
    frame, Mode and its four children stable, none outside; on the trunk tip `b6c74fc47` (without the R-GV-21 path)
    the same scene paints Drone at 2616x516 first and 2992x576 243 ms later, the defect the branch removes. The switch scene and the idle precondition fail on the
    merge and identically on the pre-merge tip `ee7a8d098`: the export `dcn-drone.jjodel` was regenerated at 13:10 by
    a trunk lane and now opens on a viewpoint with layout containers, so the sampler's first frame is the one before
    the switch (a fixture premise, not the code; see the lane's report).

Smoke-test scenarios potentially affected:
  - DCN class viewpoint, switch and reload after a save: Drone and Mode first painted at the settled box.
  - bpmn-lanes-fixture.ts: 12 of 12, pools at their stored boxes.
  - A canvas with no layout container: no reading, identical nodes (unit test).

Known limits, ticketed: the children still pop in at reload (React Flow hides an unmeasured node); a vertex that joins
a layout container without re-rendering is read only from its next commit.
```
