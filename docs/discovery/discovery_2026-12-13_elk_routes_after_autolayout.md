# Discovery: ELK routes after auto-layout (P-2026-12-13-2021, Phase 1)

Chat C-2026-12-10-1316. Worktree `~/jjodel-w-elkroutes`, branch `elk-routes-drop`, tip `e4513c3a1`. Read-only phase;
the only files written are this report and an uncommitted, gitignored probe (`frontend/scripts/probe/_tmp_elk_routes_after_layout.ts`).

## 1. Hypothesis and goal

Hypothesis under test: after the toolbar Auto layout the canvas loses the router's work (lanes, tree occupants,
approach order) because every edge with a valid ELK route is drawn from ELK's sections, and a drag hands the moved
node's edges back to the router. Goal: confirm on the real page, measure ELK routes against the router on the same
positions, price the router after a layout, and propose the smallest change for option A (ELK keeps node positions
only; the router draws every edge).

## 2. Files read (full paths)

- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/utils/elkLayout.ts` (560-866)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/EditorV2.tsx` (4475-4696, 5120-5173)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/edges/UnifiedEdge.tsx` (290-644, 688-708, 880-915, 1310-1330)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/viewpoint/ir/irEdgeViews.ts` (280-293, 440-479)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/utils/elkContainers.ts` (grep of `routes`: 148, 222, 323-331)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/hooks/useTreeLayout.ts` (205-240)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/utils/edgeUtils.ts` (1912-2011, registry)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/utils/__tests__/overlapAudit.ts` (all)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/utils/__tests__/treeCorridorScenes.ts` (all)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/src/components/editor-v2/Toolbar.tsx` (grep: 1016-1026)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/scripts/lane-run.mjs` (2155-2224, `probe`)
- `/Users/alfonso/jjodel-w-elkroutes/frontend/scripts/probe/subclass-edge-gesture.ts` (50-90, 320-365), `elk-handles-loop.ts` (1-60)
- `/Users/alfonso/jjodel-w-elkroutes/docs/discovery/discovery_2026-10-01_elk_layout_quality.md` (grep: §1, §4.1, §6 F2)
- `/Users/alfonso/jjodel-w-elkroutes/docs/prompts/claude_2026-10-01_2215_fase2_elk_layout.md` (grep)
- `/Users/alfonso/jjodel-w-elkroutes/docs/decisions.md` (5134-5178, 5236-5260, 5310-5334)
- `/Users/alfonso/jjodel-w-elkroutes/docs/log-inbox/maintenance.md` (9-21)

## 3. Findings

### 3.1 Producers and consumers (step 1)

`grep -rn "getElkRoute\|elkRouteStore\|setElkRoutes\|isElkRouteValid\|fitRouteToEnds\|elkRoutesRevision" src`
(non-test) returns 23 lines in 4 files. Positive control: the same grep finds the definition at `elkLayout.ts:845`.

- **One writer.** `EditorV2.tsx:4620` `setElkRoutes(currentEdges.map(e => e.id), routed);`, only in the `opts.full`
  branch of `handleAutoLayout`, i.e. the toolbar button (`handleToolbarAutoLayout`, `EditorV2.tsx:4707`
  `handleAutoLayout({ full: true })`). `autoLayoutOnOpen` (`EditorV2.tsx:706-707`) and the re-layout watcher
  (`EditorV2.tsx:4748`) call `autoLayoutRef.current()` without `full`: `computeElkLayout`, no routes.
- **Routes produced** by `readElkResult` (`elkLayout.ts:613-700`), passed through `computeContainedAutoLayout`
  (`elkContainers.ts:323-331`, translated per container). `computeElkAutoLayout` also reads them internally to move
  outside labels off route ends (`elkLayout.ts:733-745`); `outsideAnchors` has no consumer outside `elkLayout.ts`/
  `elkContainers.ts` (grep).
- **Sides from the route.** `EditorV2.tsx:4621` «Sides: from the route where there is one (Q5), else geometry on
  the final rects» and `:4628` `const a = route ? { sourceHandle: route.sourceSide, targetHandle: route.targetSide } : geometric.get(edge.id);`
- **Readers.** `UnifiedEdge.tsx:310-382`: `elkRouteAny` (valid route, not self-loop, not non-orthogonal IR, not
  grouped inheritance), `elkRoute`, `elkDiamondFit`, `elkPoints`, `elkCenterLabel`, `elkArcEnds`; then
  `rawPoints = elkPoints ?? parsePathPoints(rawPath)` (`:417`) and every later stage skips on `elkPoints`:
  bundle spread (`:444`), node avoidance (`:464` «An ELK route already avoids the nodes it was laid out with»),
  lanes (`:487` «An ELK route keeps its own lanes too»). The label: `:688`
  `if (elkCenterLabel) return { x: elkCenterLabel.x, y: elkCenterLabel.y, isHorizontal: true };` and no nudge (`:702`).
  Arcs: `:587-603` read opposite/same arcs' route ends. `irEdgeViews.ts:453-478`: a synthetic edge with a valid
  route takes the route's sides and pins (`irSourcePin`/`irTargetPin`, R-VP-60).
- **Invalidation.** `elkLayout.ts:790-793`: valid while both rects match within 0.5 px (and bar orientation).
  Nothing deletes the entry on a drag; the reader stops drawing it.

### 3.2 Why routes were kept (step 2)

`git log -S getElkRoute`: `803b84e3a` (P-2026-10-01-2215, ELK in full), `104f2c0cf` (arcs alone take ELK's
route), `d914d540c` (diamonds), `6756eddd2`/`04c13e039`/`dd21d2e45` (R-VP-60 pins, reverted and reinstated).
The reason is `discovery_2026-10-01_elk_layout_quality.md` §1 point 2: «The decisive defect is point 1: ELK's routes
are discarded. Fixing ELK's input alone ... while keeping our router does not help and sometimes hurts: label-edge
collisions on Activity (UML) go 2 → 7 → 5». That was measured before lanes (2026-12-11), tree occupants
(2026-12-13), approach order and node avoidance above 10 nodes existed: its §4.1 notes `AVOID_MAX_RECTS = 10`.

Decisions that rest on drawn routes: R-VP-41 (routes drawn, session only), R-VP-43 (sides from the route), R-VP-49
(grips on drawn ends), R-VP-60 (IR handle pins), R-VP-54's clause «an arc alone between its two nodes takes ELK's
route», R-VP-56's clause «an ELK route ending on a diamond is refitted». R-VP-42 (8 px snap) and R-VP-44 (ER
stress) concern positions and stay.

What each consumer relies on, and what changes under option A:

| Consumer | Relies on the route for | Under option A |
|---|---|---|
| reference edges (class view, M1) | whole polyline + centre label | router + lanes + trees, label on the line (as after a drag) |
| grouped inheritance (`isGrouped`) | sides only (`UnifiedEdge.tsx:312` excludes it) | sides from geometry; trees unchanged |
| containers (`elkContainers.ts`) | routes translated per container | positions and sizes unchanged; routes unused |
| bars (`BarOrientation`) | validity guard only | nothing to guard |
| IR arcs (`isArcIR`, `arcOnElkRoute`, `elkArcEnds`) | arc alone on the route; arc chords from route ends | arcs at rest geometry (handles) |
| diamond fit (`elkDiamondFit`) | one ELK end per diamond vertex | `endSideFor` at rest (R-VP-56 without the ELK clause) |
| junction branches (`branchEnds` + `fitRouteToEnds`) | route refitted to the diamond | router branch as at rest |
| self-loops | nothing (excluded at `:312`) | unchanged |
| onto rail / non-orthogonal IR | nothing (excluded at `:312`) | unchanged |
| IR handle pins (`irEdgeViews.ts:453`) | handles on drawn ends | uniform slots, as at rest |
| model mode (M1) | same as class view | same as class view |

Everything in the right column is what the same canvas shows today after one drag of each node: no new geometry.

### 3.3 Before/after on the real page (step 3)

Probe: `frontend/scripts/probe/_tmp_elk_routes_after_layout.ts` (gitignored), run with `lane-run probe --port 3092`.
Per scene an `.ecore` generated in `/tmp/elkroutes-fixtures/` (classes and references of the `treeCorridorScenes.ts`
scenes), imported into a fresh project, its metamodel tab opened, toolbar Auto layout clicked. Switch through
Playwright route patches of the served modules, no tracked file touched: `elkRouteStore.set` skipped and
`routed.set` skipped (mode R: router, sides from geometry); `elkRouteStore.set` skipped only (mode S: router, ELK's
sides). Every patch hit exactly once (`hits={"editor":1,"label":1,"elk":1,"reg":1}`), 0 page errors. Geometry read
from the app's own edge-path registry (`edgeUtils.ts:1933`, the polylines `UnifiedEdge` and `useTreeLayout`
register), counts by `overlapAudit.ts` `audit()`; body crossings and centre-label box distance added in the probe.
ELK positions are identical in A and R (same ELK run), so the rows compare routing only. Raw JSON:
`~/.jjodel-lanes/P-2026-12-13-2021/elk_routes_probe_all.json`, screenshots beside it.

Counts: onTree = collinear with a bar/trunk/branch (colT); near16 = parallel under 16 px from a tree segment (nearT);
col = collinear edge pairs; x / xT = crossings edge-edge / edge-tree; body = edge segments through a non-incident
node; lab>12 = centre labels whose box is more than 12 px from their own path (max in brackets).

| scene | mode | ELK-drawn | onTree | near16 | col | near | x | xT | body | lab>12 (max) |
|---|---|---|---|---|---|---|---|---|---|---|
| tinyExpr (5) | ELK | 3/3 | 1 | 3 | 0 | 0 | 0 | 4 | 0 | 0 (7.0) |
| tinyExpr | router R | 0 | **0** | **0** | 0 | 0 | 1 | 3 | 0 | 0 (0) |
| tinyStmt (5) | ELK | 3/3 | 2 | 3 | 0 | 1 | 0 | 4 | 0 | 0 (4.0) |
| tinyStmt | router R | 0 | **0** | **0** | 0 | 0 | 0 | 3 | 0 | 0 (0) |
| tiny (14) | ELK | 14/14 | 0 | 7 | 0 | 0 | 0 | 10 | 0 | 0 (8.5) |
| tiny | router R | 0 | 1 | **0** | 0 | 0 | 2 | 7 | 0 | 0 (0) |
| tiny | router S (ELK sides) | 0 | 2 | 0 | 0 | 0 | 5 | 7 | 0 | 0 (0) |
| fsm (3) | ELK | 10/10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 (7.0) |
| fsm | router R | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 (0) |
| petri (8) | ELK | 9/9 | 1 | 0 | 0 | 0 | 1 | 0 | 0 | 0 (8.0) |
| petri | router R | 0 | **0** | 0 | 0 | 0 | 5 | 3 | 0 | 0 (0) |

Repeat runs (A2/A3, R2/R3, and a second Tiny run) gave the same counts, except petri R3 near 2 and xT 2.

- The screenshot's defects are ELK's: on Tiny, ELK draws `UnaryExpr.operand` 12 px under the Expr bar over 277 px
  (`y=1086/1074`), `If.then` 10 px from the Stmt bar (`588/578`), `While.body` 8.7 px beside a Stmt branch over
  108 px. The router puts none of them under 16 px from a tree.
- The router's one Tiny onTree is `While.body` collinear with a Stmt branch (`x=688/686.7`, overlap 44 px): the
  pre-existing case the 1345 report already counted on its fixture (tiny col 1).
- What the router costs on these scenes: more crossings on Tiny (0 → 2, xT 10 → 7) and on petri (1 → 5, xT 0 → 3).
- Labels: no label is farther than 12 px from its path in either mode. ELK's centre labels sit 4 to 8.5 px off their
  line (ELK's label slot beside the edge); the router's labels sit on the line (distance 0). «Labels away from
  their lines» is this 4-8.5 px gap, under the prompt's 12 px threshold.
- Router with ELK's sides (S) is worse than with geometric sides (R) on Tiny: onTree 2, x 5. So option A should take
  sides from geometry too, not only drop the polyline.
- grid40 (generated from `grid(40, 8, 11)`): React Flow mounts only the nodes in view (40 nodes, 11-19 mounted,
  edge count 69-89 between snapshots), so its counts are over a partial, varying canvas and are not reported.

**Drag (verified).** After an ELK layout, a +48 px drag of one node: every edge incident to it switches to the router
(tinyExpr 3/3, tinyStmt 3/3, tiny 6/6, fsm 9/9, petri 4/4 incident edges no longer ELK-drawn), the others keep
ELK's routes (tiny: 8 of 14 still ELK). The mixed canvas is worse than either pure one on Tiny: col 2, near16 4.

### 3.4 Cost (step 4)

Page, main thread, from the click to 2 s (Tiny) / 4 s (grid40) without a change of the registry or of a node
transform; long tasks by `PerformanceObserver('longtask')` in that window. Both modes run the same ELK layout (in
the worker); the difference is what the main thread does with the edges.

| scene | run | ELK settle / long tasks (ms) | router settle / long tasks (ms) |
|---|---|---|---|
| Tiny full (14 nodes, 22 edges) | cold | 396 / 0 | 114 / 0 (second run: 170 / 102, max 52) |
| Tiny full | warm | 59-157 / 0 | 121-195 / 0-52 |
| grid40 | cold | 2861 / 1920 (max 1482) | 2095 / 1865 (max 1540) |
| grid40 | warm | 2329-2454 / 1974-2071 | 1520-2478 / 1205-2166 |

- Tiny: the router after a layout adds about 60-100 ms of settle and at most one 52 ms long task; no frame visible.
- grid40: a single 1.5-1.7 s long task in **both** modes. It is not the router: the ELK-route path pays it too. The
  router mode is within the run-to-run spread (1205-2166 vs 1920-2071).
- Drag frames (24 steps, 16 ms): Tiny p50 16.7 ms both, max 50 ms both; grid40 max 35 ms (ELK) vs 66.6 ms (router),
  one run each.

## 4. Proposal for option A (step 5)

Smallest change, one source file plus one new pure module and its test:

1. `EditorV2.tsx` `handleAutoLayout` (`:4609-4642`): stop keeping routes and stop taking sides from them. Every
   unpinned edge takes its sides from `computeGeometricAnchorsForAllEdges(unpinned, placedRects)`, exactly as the
   non-full branch does (`:4663-4693`), then `applyDistribution`. The store is cleared for the canvas's edges
   (`setElkRoutes(ids, new Map())`), so a route left by an earlier layout of the session is not drawn either.
   Positions, the box sizes and the container geometry from `computeContainedAutoLayout` are kept as they are.
2. To make it testable, move that block (filter of unpinned edges, the side choice, the store reset) into a pure
   function in a new `utils/autoLayoutEdges.ts`; `EditorV2.tsx` calls it. Test: feed it the Tiny positions and an
   ELK result with routes; assert the store holds no route afterwards, the sides are the geometric ones, and that
   `overlapAudit.render`/`audit` on the result gives the pinned counts of §3.3 for tinyExpr/tinyStmt (onTree 0,
   near16 0). Red today: the current block keeps the routes and ELK's sides.
3. Labels: nothing to do. With no route, `elkCenterLabel` is null and the router's `computeLabelPosition` places
   them, as after a drag.
4. Readers in `UnifiedEdge.tsx` and `irEdgeViews.ts` become inert (the store stays empty). Rule 9: not removed now,
   a `// TODO: cleanup` is out of this scope; a later lane can delete them with the decisions they carry.
5. ELK keeps computing sections internally (used for the outside-label reservation, `elkLayout.ts:733-745`): no
   change in `elkLayout.ts`.

No consumer of §3.2 needs ELK routes to stay for correctness; each falls back to its at-rest geometry, which is what
it already shows after a drag. The one place where a narrow exception is defensible is the derived IR notations
(Petri, Activity, Flowchart, Statechart, ER): R-VP-54/56/60 were tuned and accepted visually on ELK routes there,
and this probe did not measure those canvases. If wanted, the exception is one condition: keep routes only when the
viewpoint carries a derived layout profile (`DERIVED_LAYOUT_KEY`, `EditorV2.tsx:4504`).

No critical-zone file: `useJjomSync.ts`, `syncState.ts`, `canvasToJjom.ts`, `portDistribution.ts`,
`useM1ReferenceEdges.ts`, `VersionFixer.tsx` untouched; no D-layer write changes (positions are written by the
same `syncPositionBatchToJjom` call as today).

## 5. Risks

- More crossings after auto-layout on some scenes (Tiny x 0 → 2, petri 1 → 5): the router trades crossings for no
  edge on or beside a tree. This is the canvas a user already gets after one drag.
- Derived IR notations lose ELK's arc, diamond and junction geometry after auto-layout (R-VP-54 clause, R-VP-56
  clause, R-VP-60): unmeasured here; their demo scenes change after an auto-layout (not at rest).
- Decisions R-VP-41, R-VP-43, R-VP-49 and R-VP-60 are superseded for the toolbar layout: a decision row is owed.
- grid40 counts could not be read (virtualised canvas); its cost is measured, its geometry is not.
- `handleAutoLayout` is a component callback: the test covers the extracted function, not the click; the click
  path is covered by this probe only.

## 6. Questions for Alfonso

1. Scope of option A: every canvas, or every canvas except derived IR notations (one condition on the derived
   layout profile)?
   Recommended: every canvas, as chosen at 20:21; the IR exception only if the demo scenes show a regression.
2. Sides after auto-layout: geometric (as the non-full branch and the drag), not ELK's?
   Recommended: geometric; ELK's sides with the router measured worse on Tiny (onTree 2, x 5 against 1 and 2).
3. Files for Phase 2: `EditorV2.tsx`, new `utils/autoLayoutEdges.ts`, new
   `utils/__tests__/autoLayoutEdges.test.ts`, a decision row in `docs/decisions.md` superseding R-VP-41/43/49/60 for
   the toolbar layout?
   Recommended: yes, those four; the inert readers stay until a cleanup lane.
