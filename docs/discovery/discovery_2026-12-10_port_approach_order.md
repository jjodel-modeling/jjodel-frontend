# Discovery: port order by approach coordinate (Phase 1)

- Prompt-ID: P-2026-12-10-1325 (chat C-2026-12-10-1316)
- Prompt: `docs/prompts/claude_2026-12-10_1325_prompt_port_approach_order.md`
- Sessions: 56f83acb-06af-4a6d-a50b-cc693cac15a3 (discovery, probes 1 and 2), 5dc9e0d1-8d74-45c7-81f7-1451532b98b7
  (continuation after the context ceiling: decision rows, probe 3, this report)
- Tree: `~/jjodel-w-portorder`, branch `port-approach-order`, HEAD `5d90c6a54` (every measure below ran on this HEAD,
  no tracked change)
- Executor: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it re-reads the real files.

## 0. Answer in brief

1. **The hypothesis is wrong about where the slot is decided, right about the mechanism.** The slot drawn on screen comes
   from `computeSidePositions` (`handlePosition.ts:196-267`), which sorts by the centre of the partner node
   (`oppositeCoord`, :209-214). `sortSideGroups` (`portDistribution.ts:126-152`) only assigns handle ids. Measured:
   permuting the handle indices on Transition.top leaves the five screen fractions identical.
2. **Reproduced.** With `FSM.transition` on right→top (scene B, the screenshot), it takes slot 0.167 (leftmost) and has
   4 crossings: `outgoingTransition`, `incomingTransition`, `source` and `target`, the four hops.
3. **Sorting by the approach coordinate alone** moves `transition` to the right end (0.833) and cuts its crossings
   from 4 to 2. The 2 that remain are both with `Transition.target`: its Z jog from `applyBundleSpread` sits at
   y=473, inside the band where `transition` arrives (y 468..496). That is not a slot-order problem. The sort alone
   cannot reach zero.
4. **Entering on the right side gives 0 crossings** with today's code. The current side choice does not pick it
   because it only sees the source and target rects, not State in between (`edgeRouting.ts:133`).
5. **Combined option (sort + right-side entry when the corridor lies outside the target's x-range): 0 crossings on
   the FSM fixture**, measured. On the existing positioned test fixture it does nothing (0 approach keys, 0 side
   switches). On a synthetic 10-node grid it switches 14 of 28 edges and lowers crossings from 78 to 73. The sort
   alone *raises* that grid from 78 to 81 once lanes are applied (it lowers it from 59 to 56 before lanes).
6. **Cost:** with a per-map cache and a shortcut above 10 rects, +6% on the 10-node worst case and within noise
   elsewhere. Without the cache it is ×10.
7. **Recommended file list for the sort:** `handlePosition.ts` + `DynamicHandles.tsx`. Leave `portDistribution.ts`
   untouched: doing the sort there would create an import cycle. The side switch belongs in the side-choice code
   (`useAutoAnchor.ts`), which is outside the current go-ahead.

Four questions for the GO are in §9.

## 1. Hypotheses under test

| # | Hypothesis | Verdict | Evidence |
|---|---|---|---|
| H1 | `sortSideGroups` orders a side by partner centre, so FSM (x≈213) takes slot 0 on Transition.top | **Partly.** The sort key is the partner centre, but the *visible* slot comes from `computeSidePositions`, not from `sortSideGroups` | §3.1, measured locus check |
| H2 | The route reaches Transition.top from the right corridor (x≈415), not from where FSM sits | **Holds**, measured: polyline `[[310,95],[415,95],[415,472],[173.3,472],[173.3,496]]` | §4, scene B |
| H3 | Sorting by the approach coordinate removes the four crossings | **Partly.** 4 → 2, transition at the right end; 2 remain with `Transition.target` because of `applyBundleSpread` | §5 |
| H4 | The approach coordinate can be computed before slots, in O(k log k) per side, without a global optimiser | **Holds**, but only with a cache; naive cost ×10 on 10 nodes | §5.1, §7 |
| H5 | For a direct edge the new key equals the partner centre (no change) | **Holds by construction**: an unblocked pass-1 route returns no key and falls back to the partner centre. Measured on scene A (identical order) and on `eastFan` (identical fractions) | §6 |

## 2. Files read (full paths)

- `/Users/alfonso/jjodel-w-portorder/CLAUDE.md` §3, §5, §17
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/CLAUDE.md` §3.10
- `/Users/alfonso/jjodel-w-portorder/docs/decisions.md` (rows below)
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/utils/portDistribution.ts`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/utils/handlePosition.ts`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/components/DynamicHandles.tsx`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/utils/edgeRouting.ts`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/utils/edgeUtils.ts`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/utils/edgeLanes.ts`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/unmeasuredNodes.ts`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/edges/UnifiedEdge.tsx`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/edges/bundleSpread.ts`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/hooks/useAutoAnchor.ts`
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/utils/jjomTransformers.ts` (call site only)
- `/Users/alfonso/jjodel-w-portorder/frontend/src/components/editor-v2/EditorV2.tsx` (`applyDistribution`,
  `buildNodePositions`)
- Tests: `utils/__tests__/portDistribution.test.ts`, `utils/__tests__/handlePosition.test.ts`,
  `utils/__tests__/edgeRouting.test.ts`, `hooks/__tests__/useAutoAnchor.test.ts` (paths under
  `frontend/src/components/editor-v2/`)

### 2.1 Decision rows (step 1)

Searches use `command grep` (BSD), because the interactive `grep` here is a shell function wrapping `ugrep`
(`type grep`, CLAUDE.md §5). Hits in `docs/decisions.md`: E-route 4, Manhattan 5, portDistribution 2, line hop|hops 1,
crossing 5. In `docs/ratifiche/`: 2/2/1/1/4 files; in `docs/discovery/`: 13/56/151/16/45 files. Positive controls,
same tool: `RC-16` in `docs/decisions.md` = 5 hits; `docs/ratifiche/` 89 files; `docs/discovery/` 856 `.md` files.

The relevant rows, verbatim:

- `docs/decisions.md:11-13`: «**RC-3** (2026-08-05) — Due corsie. Corsia completa (two-phase, report in
  `docs/discovery/`, ratifiche, verbale, gate pieni, effort xhigh) solo per: critical zone (`useJjomSync.ts`,
  `portDistribution.ts`), migrazioni, task sopra 3 file o che cambiano interfacce esportate.»
- `docs/decisions.md:479-482`: «**R-B12, gate del registry** … `registerEdgePath` è condiviso con gli edge classici:
  mai registrarvi la polilinea ortogonale fantasma di un edge non ortogonale. Stato attuale: gli edge non ortogonali
  non registrano nulla: il crossing detection li ignora.»
- `docs/decisions.md:5140-5143`: «**R-VP-49** … **Aligning React Flow's handles with ELK's ports waits for a
  critical-zone lane (D-B).** Until then an ELK route is drawn from ELK's own ports and the edge's endpoint grips sit on
  the drawn ends; the handles keep their uniform slots (`handlePosition.ts`), the side of each comes from the route.
  `portDistribution.ts` and `handlePosition.ts` untouched.»
- `docs/decisions.md:462-465` (R-B9, routing vocabulary `'orthogonal' | 'straight' | 'curved'`, persisted ids never
  renamed): no constraint on this change, which persists nothing.

No row fixes the slot order of a side. R-VP-49 and the ELK pin (`handlePosition.ts:262-264`) are the precedent for
overriding the uniform slot when the route is known.

## 3. Findings: the pipeline

### 3.1 Where the slot on screen is decided

- `handlePosition.ts:209-214`, the key, verbatim:
  ```ts
  const oppositeCoord = (e: SideEndpoint): number | undefined => {
      if (!nodePositions || !e.oppositeNodeId) return undefined;
      const p = nodePositions.get(e.oppositeNodeId);
      if (!p) return undefined;
      return useY ? p.centerY : p.centerX;
  };
  ```
- `handlePosition.ts:243-248`, the sort: «`if (ca !== undefined && cb !== undefined && ca !== cb) return ca - cb;
  return byPairStable(a, b);`», tie broken by edge id (`:235-238`). `:260-261` give uniform fractions `(k+1)/(N+1)`.
- `portDistribution.ts:126-152`, `sortSideGroups`: sorts *groups* by `averagePosition(a.otherNodeIds, …)` with a tie
  broken by `localeCompare` on the first edge id (`:149`). This sorts handle **ids**. It is not where the screen order
  comes from, as the `frontend/src/components/editor-v2/CLAUDE.md` §3.10 note (2026-05-27) already says.
- **Measured (locus check, probe 2):** reversing the `top-N` indices of every edge entering Transition.top leaves
  `computeSidePositions` with the same five fractions (`index permutation changes screen fractions? false`).
- Consumers of `computeSidePositions`: `DynamicHandles.tsx:243-263` (the memo is keyed on `[edgeTopologyKey, nodeId]`,
  `:262`); its positions map holds centres only (`:250-256`, «`nodePositions.set(id, { centerX: pos.x + w / 2,
  centerY: pos.y + h / 2 });`»); `edgeLanes.laneEdgesFromLayout` (`:347-383`) through
  `computeHandlePositionForNode` (`handlePosition.ts:280-308`); `unmeasuredNodes.ts:90`, only above
  `MOUNT_ALL_MAX_NODES = 150` (`:22`), where obstacle avoidance is already off.

### 3.2 Where the route is computed, and when

The route runs **after** the slot is fixed, in `UnifiedEdge.tsx`:
- `:385-388` `computeManhattanPath(pathSX, pathSY, pathSSide, pathTX, pathTY, pathTSide)` from the rendered handle
  points;
- `:443-446` «`return applyBundleSpread(rawPoints, bundleCenter);`»;
- `:463-473` `avoidNodeRects(spreadPoints, rects)` over `getNodes().filter(occupiesCanvas)`;
- `:486-490` lane shifts, `:495-499` waypoints, `:532-536` `getEdgeCrossings(...)`, from which the hops are drawn.

The corridor comes from `routeAroundRects` (`edgeUtils.ts:2287-2381`). Its lane grid is the obstacle edges ± 9 px
(`:2322-2323`, «`const obstacleXs = rects.flatMap((r) => [lane(r.x - AVOID_LANE), lane(r.x + r.width + AVOID_LANE)]);`»),
searched with Dijkstra and a bend cost of 40. `edgeUtils.ts:2193` «`const AVOID_MAX_RECTS = 10;`» and `:2441`
«`if (points.length < 2 || rects.length === 0 || rects.length > AVOID_MAX_RECTS) return points;`»: above 10 rects there
is no avoidance, so above 10 rects the approach key is the partner centre by construction.

**The corridor can be computed before slots exist.** Route the edge between the two *side centres*
(`edgeRouting.sideCentre`, which does not depend on the slot) with `computeManhattanPath`, and run `avoidNodeRects` on
it only when `pathBlockingRects` is non-empty. This is what `measureSidePair` already does for the side choice
(`edgeRouting.ts:107-109`).

### 3.3 Side choice

- `edgeRouting.chooseEdgeSides` (`edgeRouting.ts:216-236`) ranks 16 pairs with `rankSidePairs` (`:175-195`). Each pair
  is measured by `measureSidePair` (`:101-136`), which marks a pair as blocked only against the source and target:
  `:133` «`blocked: pathBlockingRects(points, [sourceRect, targetRect]).length > 0,`». A third node such as State, lying
  in the path, is not seen.
- Callers: `useAutoAnchor.ts:519` «`const chosen = chooseEdgeSides(sourceRect, targetRect, { occupancy, deny, current });`»
  (context path, frontal-capacity deny `:496-513`, hysteresis through `shouldSwitch`, `edgeRouting.ts:205-210`),
  `useAutoAnchor.ts:162` and `jjomTransformers.ts:577`.
- Handle ids: `EditorV2.applyDistribution` (`EditorV2.tsx:1522-1627`), `:1539` «`const { edgeHandles } =
  computePortDistribution(distributable, nodeIds, positions);`». Its positions come from
  `EditorV2.buildNodePositions` (`:1504-1517`), with sizes.

### 3.4 Import graph

- `edgeUtils.ts:1340` «`import { computePortDistribution, type NodePosition } from './portDistribution';`»
- `edgeRouting.ts:28` «`import { computeManhattanPath, parsePathPoints, pathBlockingRects, MIN_APPROACH_RUN, type Side } from './edgeUtils';`»
- `handlePosition.ts:13` «`import { getBaseSide, MAX_HANDLES_PER_SIDE, type Side, type NodePosition } from './portDistribution';`»

These are the only `import` lines in `edgeUtils.ts` and `edgeRouting.ts`. Control: the same search found the known
`:1340` line. Consequences:
- If `portDistribution.ts` computed the key, it would import `edgeUtils.ts`, and `edgeUtils.ts:1340` already imports
  `portDistribution.ts`: **that is a cycle**.
- `handlePosition.ts` → `edgeUtils.ts` / `edgeRouting.ts` closes no cycle, since neither imports `handlePosition.ts`.

## 4. Reproduction (step 3)

Fixture, measured (probe 1, `probe/portorder_probe.txt`; per-edge counts from probe 3, `probe/portorder_probe3.txt`):
FSM (120,40, 186×110), State (150,270, 256×110), Transition (140,500, 200×70). The ten edges of the screenshot:
FSM `ownedState`, `initialState`, `currentState`, `finalState`, `transition`; State `outgoingTransition`,
`incomingTransition`, `owningFSM`; Transition `source`, `target`. The operations `run()` and `reset()` are not
modelled: they draw no edge. Crossings are counted between orthogonal segments after the lane shifts
(`computeLaneShifts` / `applyLaneShifts`). The current path uses `edgeLanes.laneEdgesFromLayout` itself.

**Scene A**, sides from today's `computeGeometricAnchorsForAllEdges`: `transition` is bottom→top and detours **left**
(corridor x=111): `[[151,154],[151,178],[111,178],[111,472],[173.3,472],[173.3,496]]`. Slot 0 is right there:
`transition` 0 crossings, total 1 (`FSM.ownedState` × `State.owningFSM`, which has nothing to do with this issue).

**Scene B**, `transition` forced right→top as in the screenshot:

| edge | sides | crossings (current) | crossings (approach sort) |
|---|---|---|---|
| FSM.transition | right-0 → top-0 | **4** (outgoingTransition, incomingTransition, source, target) | **2** (target ×2) |
| State.outgoingTransition | bottom-1 → top-2 | 1 | 0 |
| State.incomingTransition | bottom-0 → top-1 | 1 | 0 |
| Transition.source | top-0 → bottom-0 | 1 | 0 |
| Transition.target | top-1 → bottom-1 | 1 | **2** |
| the other five | | 0 | 0 |
| **total** | | **4** | **2** |

Transition.top order, current: `FSM.transition@0.167 incomingTransition@0.333 outgoingTransition@0.500
source@0.667 target@0.833`.
Approach sort: `incomingTransition@0.167 outgoingTransition@0.333 source@0.500 target@0.667 FSM.transition@0.833`.

## 5. Prototype of the approach key (probes 2 and 3)

### 5.1 Definition

Pass 1 does not depend on the slots: route the edge between the two side centres. If `pathBlockingRects` is empty,
the edge is direct and gets **no key**: today's partner centre applies, bit-identical. If the route is blocked,
`avoidNodeRects` gives the detour, and the key is the far end of the last run parallel to the side, i.e. `pts[2]`
walking from the node's own end (x for top/bottom, y for left/right). Inheritance edges and self-loops get no key.
Ties are broken by edge id, as `byPairStable` does today. Pass 2 is the existing sort with this key. Only edges whose
pass-1 route is blocked change position, so the re-route the prompt asked for happens on its own: `UnifiedEdge`
re-routes from the new handle points.

Keys measured on scene B: only `FSM.transition` gets one (source end 476, target end 415). Every other endpoint has
none.

### 5.2 Why `Transition.target` still crosses twice (`applyBundleSpread`)

`Transition.target` (Transition.top → State.bottom) is a 4-point Z, and `applyBundleSpread` shifts its middle segment
(`bundleSpread.ts:76-86`, «`const offset = -shear * (meanX - refX) * BUNDLE_SPREAD_GAIN;`», gain 0.6 at `:34`).
`refX` is the midpoint of the two node centres, (240 + 278)/2 = 259. Once the sort moves `target` from x=307 (slot
0.833) to x=273 (slot 0.667), meanX = (273 + 355)/2 = 314 and the shear is −1, so offset = +33. The jog ends up at
y = 440 + 33 = **473**, measured: `[[273,496],[273,473],[355,473],[355,384]]`. `transition` now arrives along y=468
from x=415 down to x=306.7, then drops to 496. The two paths cross twice:
- the jog of `target` (y=473, x 273..355) crosses the final drop of `transition` (x=306.7, y 468..496);
- the run of `transition` (y=468, x 306.7..415) crosses the vertical leg of `target` (x=355, y 384..473).

Before the sort, the jog sat at y=483 and `transition` crossed the whole bundle at y=472. Getting the top side to zero
would need either the bundle spread or the lanes to keep the approach band free. Both are outside the go-ahead and
under NON FARE.

## 6. Alternatives: right side, combined option, blast radius

### 6.1 Right side, current code

`transition` right→right, measured: `[[310,95],[415,95],[415,535],[344,535]]`, **0 crossings, total 0**. Transition.top
keeps four edges in today's order (0.200 / 0.400 / 0.600 / 0.800). Today's side choice cannot reach it: `measureSidePair`
only checks the source and target rects (`edgeRouting.ts:133`). The right→top Z is "clean" for the ranker, State
included, and it wins on bends before `avoidNodeRects` adds the detour.

A side choice that saw obstacles would pass the other rects to `rankSidePairs` / `measureSidePair` and count bends
*after* avoidance. Effect on the existing tests, **read, not measured**:
- `edgeRouting.test.ts` (10 cases, 9 calls to `chooseEdgeSides`): two rects per call, since the signature takes no
  obstacles (`:216-220`). Inert if obstacles are an optional parameter.
- `useAutoAnchor.test.ts` (10 cases, default rect 180×80, `:10`): the fan fixtures (`:28-31`, `:116-121`) leave the
  corridor between source and target empty, so they would be inert. `denseHub` (`:138-147`) stacks `R0..Rn` at x=1000
  in the same column as the target T (1000,320), overlapping it. Cases `(b)` (`:159`) and `(b-boundary)` (`:174`) are
  **at risk**: every pair entering T would be blocked by an R, and the ranking among blocked pairs is a different path.

### 6.2 Combined option: approach sort + switch to the side facing the corridor

Prototype rule (probe 3, `combinedSides`), applied to the target end only, as the chat phrased it. Pass 1 between side
centres, as in §5.1. If the route is blocked and the corridor coordinate k (§5.1) lies outside the target's extent along
its side (k > right edge or k < left edge for top/bottom; the same along y for left/right), try the side facing the
corridor. **Accept the switch only if the new pass-1 detour has fewer points, i.e. fewer bends**, mirroring the
turns-first criterion of `shouldSwitch` (`edgeRouting.ts:208`). Then run the approach sort.

Measured:

| scene | switches | transition | total | note |
|---|---|---|---|---|
| A (today's sides) | `transition` top→left | 0 → 0 | 1 → 1 | route `[[151,154],[151,178],[112,178],[112,535],[136,535]]`, one bend fewer; the remaining crossing is `ownedState` × `owningFSM`, untouched |
| B (screenshot) | `transition` top→right | 4 → **0** | 4 → **0** | same route as §6.1 |
| `eastFan(n)`, n = 2,3,4,5,6,8,12 (the only positioned fixture of `portDistribution.test.ts`, `:15-46`) | 0 | n/a | unchanged | approach keys defined 0; hub.right fractions identical, sort vs current |
| grid 10 nodes / 28 edges (synthetic, avoidance on) | 14 of 28 | n/a | 78 → **73** | sort alone: 78 → **81** |
| grid 40 nodes / 116 edges (synthetic, > 10 rects) | 0 | n/a | 1213 → 1213 | shortcut, identical |

Blast radius on the existing tests:
- `handlePosition.test.ts`: 18 cases, 0 occurrences of `width`. The key needs sizes, so it is inert by construction.
- `portDistribution.test.ts`: 14 cases. Its only positioned fixture is `eastFan`, inert as measured above. The file
  itself is untouched in the recommended list.
- The side switch would sit in side-choice code (`useAutoAnchor.ts`). Its test file is the one exposed: `denseHub` (b)
  and (b-boundary), not measured, for the reasons in §6.1. The combined rule only fires when the pass-1 route is blocked
  *and* the bends drop, which narrows it compared with a fully obstacle-aware ranker. It is still a different code path.
- On dense small canvases the switch moves many sides (14/28 on the grid). That is a visible change, positive on the
  measured count but large.

Where the switch would live: the side is part of the handle id, so the switch must run before
`computePortDistribution`. The natural place is right after `chooseEdgeSides` in `useAutoAnchor.ts`, which already
has every node rect, plus `jjomTransformers.ts:577` if the import path needs it (to verify in Phase 2).
`portDistribution.ts` is in the go-ahead, but putting the switch there would mean side selection inside the
distribution, which NON FARE excludes, and the import cycle of §3.4.

Check on the prototype itself: wherever no key is defined, the reimplemented polylines of the prototype reproduce
`laneEdgesFromLayout`. Scene A sort = current (1 = 1), right→right sort = current (0 = 0), 40-node grid sort = current
(1213 = 1213).

## 7. Cost (step 4)

No positioned metamodel fixture exists in the tests. The largest positioned test file is the IR containers suite,
`irContainerLayout.test.ts`, 31 hits, and it is not a metamodel. `docs/benchmarks/` holds browser runs only. So the
scenes are synthetic, and declared as such.

Method: probe 2, Node, vitest. Each run does `computePortDistribution`, then `computeSidePositions` for every node and
every side (the DynamicHandles equivalent), then the lane polylines (the `applyDistribution` equivalent). 5 warm-up
runs, then the median of 21 runs, in ms.

| scene | current | prototype, naive | prototype + cache | delta with cache |
|---|---|---|---|---|
| FSM 3 nodes / 10 edges | 0.260 | 1.021 | 0.221 | noise |
| grid 10 / 28 (avoidance on, worst case) | 2.759 | 27.501 | 2.924 | **+6%** |
| grid 40 / 116 (avoidance off) | 1.619 | 3.871 | 1.445 | noise (shortcut) |

The cache is a WeakMap keyed on the positions map, and the key computation returns early above 10 rects
(`AVOID_MAX_RECTS`, exact: avoidance does nothing there). Caveat: the bench shares one positions map across all
consumers, which is the best case for that cache. The real `DynamicHandles` builds one map per node
(`DynamicHandles.tsx:250-256`), so it would miss the cache more often. A module cache keyed on a geometry signature
(rects + edge sides) would close that gap.

## 8. Design of the change, Layer Impact Report, risks, acceptance tests

### 8.1 Design (sort only, inside the current go-ahead)

- `handlePosition.ts`: in `computeSidePositions`, the key becomes `approachCoord(e) ?? oppositeCoord(e)`; the tie-break
  and the ELK pin stay as they are. The new optional fields on `SideEndpoint` (own node id, opposite side) are filled by
  `computeSideEndpoints`; rule 11 allows optional props. The approach key is computed with `sideCentre`,
  `computeManhattanPath`, `pathBlockingRects` and `avoidNodeRects`, under the cache and the >10-rect shortcut.
- `DynamicHandles.tsx`: add `width`/`height` to the `nodePositions` map (`:250-256`). Without sizes the key cannot be
  computed, and DynamicHandles would disagree with `edgeLanes`, whose map (`EditorV2.buildNodePositions`) has sizes.
- Untouched: `portDistribution.ts` (bucket keys, `sortSideGroups`, handle ids), side choice, `UnifiedEdge` routing,
  `bundleSpread`, lanes, `VersionFixer`.
- The two passes: pass 1 (side-centre route, does not depend on the slot) then sort. `UnifiedEdge` re-routes only the
  edges whose handle point moved, through its existing memos.

If Q2 accepts the combined option: add a post-pass after `chooseEdgeSides` in `useAutoAnchor.ts` (+
`jjomTransformers.ts:577` if needed), in a commit of its own.

### 8.2 Layer Impact Report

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
  - What changes: the screen fraction of a handle on its side (DynamicHandles via computeSidePositions), and the same
    fraction read by edgeLanes.laneEdgesFromLayout through computeHandlePositionForNode. Only for endpoints whose
    pass-1 route is blocked by a third node, and only on canvases of 10 rects or fewer. With the combined option, the
    target side of those edges as well (useAutoAnchor).
  - What does NOT change: handle ids and bucket keys (portDistribution untouched), routing (UnifiedEdge, bundleSpread,
    avoidance, lanes), ELK pins, inheritance, self-loops, canvases above 10 rects (byte-identical by construction).
  - Cross-layer interaction: none. Fractions are not persisted, and handle ids do not change (sort only).
  - Side-effect safety: the DynamicHandles memo stays keyed on edgeTopologyKey (a drag does not recompute, the same
    documented limitation as today).

Smoke-test scenarios potentially affected:
  - Scene B (FSM / State / Transition): transition at the right end of Transition.top, 2 hops instead of 4 (sort only)
    or on Transition.right with 0 hops (combined).
  - Import Families.ecore: 8 Family<->Member edges unchanged (no third node in the corridor).
  - A canvas with more than 10 nodes: byte-identical (shortcut).
  - Open an existing project: views render; save, reopen, identical state (nothing persisted changes).
```

### 8.3 Risks

1. The sort alone raised the 10-node synthetic grid from 78 to 81 crossings (+3) after lanes; before lanes it went from
   59 to 56. Acceptance (b) holds on the existing tests (they are inert), but the sort does not always improve. The
   regression on real metamodels is not measured.
2. The key depends on all rects, while `DynamicHandles` only recomputes on `edgeTopologyKey`. After moving a third node
   the order stays stale until the topology changes. That limitation already exists for partner centres.
3. Cost: +6% measured with the cache, in the bench's best case; more misses in the real `DynamicHandles` (§7).
4. Combined option: side changes on many edges of dense small canvases; `useAutoAnchor.test.ts` `denseHub` at risk
   (§6.1); hysteresis (`current`) and the frontal-capacity deny would need to be composed with the new rule.

### 8.4 Acceptance tests (Phase 2)

- (a) FSM fixture: `transition` in the last slot of Transition.top (sort only) with crossings 4 → 2, or on
  Transition.right with 0 crossings (combined, if the GO accepts it).
- (b) Every case of `portDistribution.test.ts` and `handlePosition.test.ts` unchanged. On `eastFan(n)`, fractions
  identical to today's and total crossings not higher. Scene A: order identical.
- (c) Determinism: same input, same order; equal keys tie by edge id. The order of the input edges does not change the
  result.
- Bench: the method of §7 on the new code, median within the budget the GO sets (Q4).

## 9. Questions

1. Acceptance (a): the sort alone cannot make the top side crossing-free (2 remain because of `applyBundleSpread`,
   §5.2). Recommended: for this lane accept "transition at the right end, 4 → 2 crossings", and open a ticket for the
   bundle-spread band.
2. Right side or combined option (0 crossings measured, §6.2), which needs a side switch in `useAutoAnchor.ts`, outside
   the go-ahead. Recommended: a separate lane with its own go-ahead on `useAutoAnchor.ts` (+ `jjomTransformers.ts`),
   after this sort, gated on `useAutoAnchor.test.ts` `denseHub` (b)/(b-boundary) and a smoke on real metamodels.
3. File list for Phase 2. Recommended: `handlePosition.ts` + `DynamicHandles.tsx`, `portDistribution.ts` untouched
   (import cycle, §3.4).
4. Bench budget of 5%: +6% measured on the 10-node worst case with the cache. Recommended: accept ≤ 10% on the 10-node
   worst case and ≤ 5% on the 3- and 40-node scenes, or require the geometry-signature cache.

## 10. Lane artefacts

Probes and their outputs, not committed, in `/Users/alfonso/.jjodel-lanes/P-2026-12-10-1325/probe/`:
`_tmp_portorder_probe.test.ts` → `portorder_probe.txt` (reproduction), `_tmp_portorder_probe2.test.ts` →
`portorder_probe2.txt` (approach key, locus, bench), `_tmp_portorder_probe3.test.ts` → `portorder_probe3.txt`
(per-edge crossings, combined option, blast radius). The copies in the worktree were deleted after checking that the
lane copies are byte-identical (`cmp`).

## 11. Addendum, Phase 2 pre-check (session ef4cd89d, 2026-12-10 14:21-14:30)

The GO of 14:02 put the target-side switch in `useAutoAnchor.ts` (after `chooseEdgeSides`) and, by the chat decision of
14:22, possibly in `jjomTransformers.computeOptimalHandles`. The pre-check required before coding falsifies the premise
that a switch there reaches the §6.2 numbers. No code written.

**Load path.** `chooseEdgeSides(FSM{120,40,186,110}, T{x,500,200,70})` gives `right->top` only for T.x 230..236
(1 px scan 60..360 at step 10, refined; `probe/loadpath_probe.txt`, `loadpath_probe2.txt`). Below 230 it gives
`bottom->top`, above 236 `bottom->left`.

**Where scene B comes from.** In the real pipeline the `right` source side of `FSM.transition` is produced by the
render-time capacity spill, `portDistribution.ts` STEP 2bis (FSM bottom holds 5 endpoints, capacity 4), not by any side
choice: for T.x 200..236 the load sides are `bottom->top` and `computePortDistribution` returns `right-0 -> top-0`, the
screenshot's shape (4 crossings). At T.x 140 (the §4 fixture) the spill moves `FSM.ownedState` instead, so scene B as
defined in §4 is not reachable through the pipeline with these sizes.

**Consequence.** `useAutoAnchor` and `computeOptimalHandles` run before the spill. A switch there decides on the
pre-spill pair `bottom->top`, switches to `bottom->left`, the spill then moves the source to `right`, and the edge
becomes `right->left` with 5 crossings (polyline `[[310,95],[334,95],[334,262],[111,262],[111,535],[216,535]]`).

**Crossings, total over the scene** (`probe/_tmp_loadpath_probe4.test.ts` -> `loadpath_probe4.txt`; same counter and
lane pipeline as §6; load sides and `computeGeometricAnchorsForAllEdges` sides give identical rows):

| T.x | today | sort alone | sort, key only inside own extent | combined, switch before spill (GO site) | combined, switch after spill |
|---|---|---|---|---|---|
| 100 | 1 | 1 | 1 | 1 | 1 |
| 140 | 1 | 1 | 1 | 1 | 1 |
| 170 | 3 | 3 | 3 | 1 | 1 |
| 200 | 4 | 0 | 4 | **5** | 0 |
| 220 | 4 | 0 | 4 | **5** | 0 |
| 230 | 4 | 0 | 4 | 0 | 0 |
| 236 | 4 | 0 | 4 | 0 | 0 |
| 240 | 5 | 5 | 5 | 5 | 0 |
| 260 | 5 | 5 | 5 | 5 | 0 |
| 300 | 4 | 4 | 4 | 4 | 0 |
| grid 10n | 78 | 81 | 78 | 73 | 73 |
| grid 40n | 1213 | 1213 | 1213 | 1213 | 1213 |

The §6.2 numbers (FSM B 4 -> 0, grid 78 -> 73) were measured with the switch applied to distributed, post-spill sides:
that is the last column. The GO site is the fourth column and regresses T.x 200..228 from 4 to 5. The guarded sort
(key only when the corridor lies inside the own node's extent) loses every gain and is dropped.

**Site that reproduces the last column.** `EditorV2.tsx:1539` is the render-time call of `computePortDistribution`, with
the pinned flags already declared (`:1529-1537`); `edgeUtils.ts:1355` (`computeDistributedHandles`) is the second caller.
The switch after the spill means: distribute, switch unpinned reference targets toward the corridor (rule of §6.2, plus a
capacity check on the new side), distribute again only when a switch happened. Inside `portDistribution.ts` it would
close the import cycle of §3.4. Load and drag then agree by construction, since both reach the canvas through this call,
and `useAutoAnchor.ts` / `jjomTransformers.ts` stay untouched.
