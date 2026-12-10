# Discovery: side switch inside the target extent, and nesting of ends on one side (Phase 1)

Prompt-ID: P-2026-12-10-2010 · prompt `docs/prompts/claude_2026-12-10_2010_prompt_side_switch_inside_extent.md` ·
session ec63f977 · tree `~/jjodel-w-sideswitch2`, branch `side-switch-extent`, HEAD `a9089f45b` · executor Opus 5.5
(`claude-opus-5-5`). This report is a set of hypotheses with evidence, not a reference: read the real files downstream.

## 0. Answer in brief

- **img1 is not an extent problem.** Reproduced through the real pipeline at canvas = screenshot px / 2 (measured:
  corridor x 411, turn y 987, leftmost slot x 184, `transition` 4 crossings, as in img1). At that scale the pass-1 route
  of `transition` (side centre to side centre) is **direct**: its vertical at x 201.5 clears State's right edge (190).
  `detourOf` returns nothing, so neither the approach key nor the switch fires. The partner centre (FSM, x 102) then
  sorts `transition` leftmost. The 20:10 reading (k 5 px inside the extent) describes the drawn route, not the gate that
  actually stopped the switch. At scale 1 the same screenshot numbers give a detour (k 424) and the shipped switch fires.
- **Items 2 and 3 have one cause: the order comes from partner centres or the corridor coordinate, never from how far
  from the node each end turns.** Automaton: `alphabet` gets key 29.5 (detour), `symbol` gets 45.5 (partner centre), so
  `alphabet` takes the left slot. Statemachine: both are direct and get partner centres y 230 < 250, so `states` takes
  the upper slot.
- **Recommended: rule KN, sort only, two code files.** (K) The approach key is the far end of the run parallel to the
  side, taken from the pass-1 route for direct and detour routes alike. (N) When that far end lies beyond the own
  side's extent, the end goes into a band at that end of the side, ordered by turn depth: the shallowest end is
  outermost. Measured with the patch applied:
  - img1, Automaton, Statemachine: 0 crossings. In img1 `transition` takes the rightmost slot of Transition.top; it
    does not move to the right side as in img2.
  - img2 and the §11 table: unchanged.
  - grids: grid10 73 -> 70, grid40 1204 = 1204.
  - existing tests: none change (editor-v2 5060/5061, the one red pre-existing).
  - cost: +0.01 ms on img1, about +0.08 ms (+3%) on grid10.
- **Petri net (item 4) needs a side change, and no cheap rule reaches it reliably.** The general local repair (G) clears
  all five scenes and takes grid10 73 -> 31 and grid40 1204 -> 733, but costs 0.4-1 s per run on the grids, against
  1.6-2.7 ms today. The switch extended to direct routes (S1) fixes a Petri variant but not the main reconstruction, and
  moves plain Z edges on the Automaton scene. Recommended: item 4 in its own lane (Q3).

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | img1: the corridor k (about 410) lies inside Transition's extent, so `approachSideSwitches` does not switch | **Falsified as the cause** (measured): at the reproducing scale there is no detour, so the extent test (`approachSideSwitch.ts:238-240`) is never reached; `:233-234` exits first |
| H2 | The approach sort left `transition` leftmost because of a tie, pins or persisted handles | **Falsified** (measured): no detour gives no key (`approachSideSwitch.ts:180-183`), so the partner centre applies (`handlePosition.ts:271`); the reproduction needs no pin and no persisted handle |
| H3 | Saved projects carry `targetPinned` for these edges | **Not decidable here** (read): the flag is `data.targetAnchor.mode === 'pinned'` (`EditorV2.tsx:1536`); no project file is available in this worktree; the reproduction does not need it |
| H4 | Item 2: today's order is partner centre vs corridor, or a tie | **Holds, partly** (measured on a reconstruction): detour key 29.5 vs partner centre 45.5, no tie |
| H5 | The bend coordinates are available where the slots are ordered | **Holds** (read): `computeSidePositions` already routes every endpoint between side centres through `approachCoordinate` -> `routeOf`, cached; the direct route is computed and discarded (`approachSideSwitch.ts:132`) |
| H6 | The crossings are available to the distribution step | **Partly** (read): `laneEdgesFromLayout` (`edgeLanes.ts:347-380`) builds every polyline at distribution time; the hops are computed per edge at render (`UnifiedEdge.tsx`, `getEdgeCrossings`, prior report §3.2) |

## 2. Files read (full paths)

- `/Users/alfonso/jjodel-w-sideswitch2/frontend/src/components/editor-v2/utils/approachSideSwitch.ts` (whole, 282 lines)
- `/Users/alfonso/jjodel-w-sideswitch2/frontend/src/components/editor-v2/utils/handlePosition.ts` (130-364)
- `/Users/alfonso/jjodel-w-sideswitch2/frontend/src/components/editor-v2/utils/edgeLanes.ts` (75-85, 323-385)
- `/Users/alfonso/jjodel-w-sideswitch2/frontend/src/components/editor-v2/components/DynamicHandles.tsx` (186-263)
- `/Users/alfonso/jjodel-w-sideswitch2/frontend/src/components/editor-v2/EditorV2.tsx` (1524-1553)
- `/Users/alfonso/jjodel-w-sideswitch2/frontend/src/components/editor-v2/utils/portDistribution.ts` (export line 558 only; not modified, §3.2 file)
- `/Users/alfonso/jjodel-w-sideswitch2/docs/discovery/discovery_2026-12-10_port_approach_order.md` (§3-§7, §10-§11)
- `/Users/alfonso/jjodel-w-sideswitch2/frontend/src/components/editor-v2/CLAUDE.md`
- `/Users/alfonso/.jjodel-lanes/P-2026-12-10-1325/probe/_tmp_loadpath_probe4.test.ts` (crossing counter and grid reused)

## 3. Findings

### 3.1 The gates (read, HEAD `a9089f45b`)

- `approachSideSwitch.ts:132`: «`if (raw.length < 2 || pathBlockingRects(raw, g.obstacles).length === 0) route = { blocked: false, routed: raw };`»
  The direct route is computed and cached, then
- `:145` «`return r.blocked && r.routed && r.routed.length >= 3 ? r.routed : undefined;`» discards it for both consumers:
- `:180-182` (key) «`if (routed) { const p = role === 'source' ? routed[2] : routed[routed.length - 3];`»
- `:233-234` (switch) «`const detour = detourOf(geo, src, ss, tgt, ts); if (!detour) continue;`»
- `:238-240` (extent) «`? (k > tb.x + tb.width ? 'right' : k < tb.x ? 'left' : undefined)`»
- `handlePosition.ts:225-229`: the partner centre, «`return useY ? p.centerY : p.centerX;`»; `:271` «`coord.set(e, approach ?? oppositeCoord(e));`»
- `DynamicHandles.tsx:251-255`: the map holds every React Flow node with its size, so the 10-node cap of
  `approachEnabled` counts every node on the canvas; `:263` the memo is keyed on `[edgeTopologyKey, nodeId]`.

### 3.2 Reproduction of img1 and img2 (measured, probes 1, 1b, 2)

Fixture: the ten FSM edges of P-2026-12-10-1325, load sides from `computeGeometricAnchorsForAllEdges`, then
`distributeWithApproachSwitch`, `computeSidePositions`, `laneEdgesFromLayout`, lane shifts. The crossing counter
counts orthogonal segment crossings after the lane shifts.

Zoom scan of img1, canvas = image / s:
- s ≤ 1.5: pass-1 is a detour at k = Transition.right + 9; the shipped switch moves `transition` to the right side;
  0 crossings. Not img1.
- s ≥ 1.75: pass-1 is direct, no switch, 4 crossings.
- s = 2 matches img1. The drawn route in image px is `[[351,157],[411,157],[411,987],[184.2,987],[184.2,1035]]`.
  Transition.top order: `transition@0.167 incomingTransition@0.333 outgoingTransition@0.500 source@0.667 target@0.833`.
  Pass-1 route in canvas px: `[[171.5,78.5],[201.5,78.5],[201.5,497.5],[138.3,497.5],[138.3,521.5]]`. State's right
  edge is 190, so the route is not blocked.

img2 at s = 2, screenshot sides: `transition` right->right, direct, 0 crossings, unchanged by every candidate.

### 3.3 Items 2-4 (measured on reconstructions)

There are no coordinates for the screenshots of items 2-4 beyond those in the prompt. The fixtures below are built to
reproduce the described routes through the real pipeline, at canvas = image / 2. They live in `_tmp_se_scenes.ts`
(lane copy, §8).

- **Automaton** (Automaton, State, Transition, AlphabetSymbol): `alphabet` is a detour whose avoided run lies just
  under Automaton. Its key is k 29.5 (`approachSideSwitch.ts:181-182`). `symbol` is direct and keyed by its partner
  centre, 45.5 (`handlePosition.ts:271`). AlphabetSymbol.top orders `alphabet@0.333 symbol@0.667`: 1 crossing.
- **Statemachine**: both ends are direct right->top Ls, keyed by partner centre y, State 230 < Signal 250. The order is
  `states@0.333 signals@0.667`: 1 crossing.
- **Petri net**: `input` is a left->top L from PTArc, far right. `output` is a left->right Z from TPArc with its
  corridor at x 306.5. Both are direct, on different sides of Place: 1 crossing.

### 3.4 Candidates (measured, probe 3; controls: the prototype with no option equals the shipped code on 16/16 scenes)

K = approach key on direct routes. N = nesting band (§4). S1/S2 = the target switch extended to direct routes, with
the extent of the node (S1) or of the outermost slots (S2). G = general local repair over the laned polylines: swap
slots, or move one end to an adjacent side; keep a change on a strict drop; at most 3 passes and 400 trials;
deterministic pair order. Cells read "named pair (or `transition`) / total"; `=` means sides and fractions identical
to today.

| candidate | img1 | img2 | Automaton | Statemachine | Petri | §11 table (10 T.x) | grid10 | grid40 |
|---|---|---|---|---|---|---|---|---|
| today | 4/4 | 0/0 = | 1/1 | 1/1 | 1/1 | 0 ×10 | 73 | 1204 |
| K | **0/0** | 0/0 = | 1/1 | 1/1 | 1/1 | 0 ×10 | 73 | 1204 |
| N | 4/4 | 0/0 = | **0/0** | **0/0** | 1/1 | 0 ×10 | 70 | 1204 |
| **KN** | **0/0** | 0/0 = | **0/0** | **0/0** | 1/1 | 0 ×10 | **70** | 1204 |
| S1 | 4/4 | 0/0 = | 0/0 (moves `symbol` and `states` to left sides) | 1/1 | 1/1 | 0 ×10 | 73 | 1204 |
| S2 | 0/0 (img2 look) | 0/0 = | 0/0 | 1/1 | 1/1 | 0 ×10 | 73 | 1204 |
| S1+KN, S2+KN | 0/0 | 0/0 = | 0/0 | 0/0 | 1/1 | 0 ×10 | 70 | 1204 |
| G | 0/0 | 0/0 = | 0/0 | 0/0 | **0/0** (`input` -> Place.right) | 0 ×10 | 31 (395 ms) | 733 (683 ms) |
| G+KN | 0/0 | 0/0 = | 0/0 | 0/0 | 0/0 | 0 ×10 | 30 (1019 ms) | 733 (721 ms) |

Petri variant, with PetriNet moved off the L of `output`: today 1, KN 1, S1+KN and S2+KN 0 (`output` -> Place.top, left
of `input`). The S rules reach item 4 only when the facing route is clean. The fewer-points criterion rejects
`input` -> Place.right (4 points against the L's 3).

**KN as real code** (temporary patch to `approachSideSwitch.ts` and `handlePosition.ts`, measured, then reverted with
`git checkout`; `git status` clean afterwards):
- The real pipeline gives the KN row exactly.
- `vitest run src/components/editor-v2`: 235 files, 5060/5061. The one red is the pre-existing `dataManagerPicker.test.ts`
  (ticket of P-2026-12-10-1325). **No existing test changes.**

**Cost** (probe 4, real code; per run: distribution, then every side's fractions, then laned polylines; 5 warm-ups, median of
21, two runs each, ms):

| scene | patched | unpatched |
|---|---|---|
| img1 | 0.236, 0.247 | 0.233, 0.229 |
| grid10 | 2.621, 2.528 | 2.486, 2.507 |
| grid40 | 1.838, 1.657 | 1.677, 1.592 |

The grid40 path is code-identical (cap), so its spread is the noise floor.

## 4. Recommended design (Phase 2)

1. `frontend/src/components/editor-v2/utils/approachSideSwitch.ts`: a new export `approachRun(nodePositions, role, ownNodeId,
   ownSide, oppositeNodeId, oppositeSide)` returning `{ far, depth }` from `routeOf` for direct and detour routes with ≥ 3
   points. `far` is the far end of the run parallel to the side; `depth` is the length of the perpendicular stub. It is
   memoised per map like `approachCoordinate`. `approachCoordinate` and the switch stay as they are.
2. `frontend/src/components/editor-v2/utils/handlePosition.ts`, `computeSidePositions`: a reference end with a run is
   keyed by `far`. When `far` lies beyond the own side's extent, the end goes into a low or high band, ordered by
   `depth`: ascending in the low band, descending in the high band. Shallow ends are outermost, so runs nest. The bands
   are a tuple key (band, value), not the probe's ±1e6 offsets. Inheritance, self-loops, pins and maps above the cap
   keep today's order. The 1610 tie-break and `byPairStable` follow, unchanged.
3. A new test file `frontend/src/components/editor-v2/utils/__tests__/sideNestingOrder.test.ts` with the acceptance
   fixtures (§6).

Three files, none in CLAUDE.md §3.2, no D-layer, no sync. Layer Impact Report: not required.

## 5. Risks

- Order changes wherever a direct route's parallel run ends away from the partner centre: left/right partner sides,
  L routes. grid10 changed 73 -> 70. No existing test sees it, so the change is visible only on screen.
- Pass-1 is an approximation: side centres, not the drawn slots, lanes or bundle spread. §5.2 of the prior report shows
  the bundle spread can still add crossings.
- Above 10 sized React Flow nodes nothing changes (`approachEnabled`), so large canvases keep today's order.
- img1 ends crossing-free on Transition.top, not on the right side as in img2 (Q2).
- The reconstructions of items 2-4 are geometry I built, not Alfonso's projects. The on-screen check decides.

## 6. Acceptance tests (Phase 2)

| scene | expected |
|---|---|
| img1 (canvas = screenshot / 2) | `transition` 0 crossings, rightmost on Transition.top |
| img2 | sides and fractions identical to today, 0 crossings |
| Automaton | `alphabet` × `symbol` 0, `symbol` left of `alphabet` (slots swapped) |
| Statemachine | `states` × `signals` 0, `states` below `signals` (slots swapped) |
| §11 table | never above today (all 0) |
| grids | grid10 ≤ 73, grid40 ≤ 1204 |
| existing tests | unmodified |

## 7. Questions

1. Phase 2 = KN only (items 1-3), Petri deferred? Recommended: yes, KN; it is measured, cheap and moves no existing test.
2. img1: is crossing-free on the top side enough, or add S2 for img2's right side? Recommended: KN only; S2 changes
   sides of direct edges and its test impact is unmeasured.
3. Item 4: open a separate lane to prototype a node-local repair on pass-1 routes (G restricted to the edges of one
   node), with a cost budget? Recommended: yes; full G costs 150-400× today.
4. Acceptance geometry for img1: canvas = screenshot px / 2, as reproduced? Recommended: yes.

## 8. Lane artefacts

Probes, not committed, in `/Users/alfonso/.jjodel-lanes/P-2026-12-10-2010/probe/`. Copied there from the worktree
`frontend/src/components/editor-v2/utils/__tests__/`:
- `_tmp_se_lib.ts`, `_tmp_se_scenes.ts`, `_tmp_se_proto.ts`
- `_tmp_se_probe1.test.ts`, `_tmp_se_probe1b.test.ts`, `_tmp_se_probe2.test.ts`, `_tmp_se_probe3.test.ts`, `_tmp_se_probe4.test.ts`

Outputs:
- `probe1.txt`, `probe1b.txt`, `probe2.txt`
- `probe3_unpatched.txt`, `probe3_detail_unpatched.txt`
- `probe3.txt` and `probe4.txt`: the patched rerun
- `bench_patched.txt`, `bench_unpatched.txt`
