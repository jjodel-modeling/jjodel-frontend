# Discovery: node avoidance above the 10-node cap, cost-bounded (Phase 1)

Prompt-ID: P-2026-12-11-1935 · prompt `docs/prompts/claude_2026-12-11_1935_prompt_avoidance_above_cap.md` ·
session 9b81ce63 · tree `~/jjodel-w-avoidcap`, branch `avoid-above-cap`, HEAD `23c07675d` · executor Opus 5.5
(`claude-opus-5-5`). This report is a set of hypotheses with evidence, not a reference: read the real files downstream.
Every number is measured in this phase on HEAD `23c07675d` (lane-gap-nesting merged) unless tagged "read". The
prototypes ran as a temporary patch of `edgeUtils.ts` and `approachSideSwitch.ts` behind `globalThis` knobs; the patch
is reverted (tree clean) and kept with the probes in `~/.jjodel-lanes/P-2026-12-11-1935/probe/` (`temp_patch.diff`,
`_tmp_ac_*.ts`, outputs `probe1..4*.txt`, `timing.txt`, `final.txt`, `fuzz.txt`).

## 0. Answer in brief

- **The cost above the cap is the router, nothing else.** With the cap at 40, `routeAroundRects` takes 99 % of the
  pass (grid40 cold: 392.7 of 375..489 ms; `pathBlockingRects` 0.4 ms). The Dijkstra extracts its minimum by a linear
  scan over every state (`edgeUtils.ts:2485`) and tests every rect on every relaxation (`:2499`, `:2501`). Warm passes
  stay at 111..147 ms because only the pass-1 routes are cached (`approachSideSwitch.ts:130`); the lane polylines
  (`edgeLanes.ts:449`) and the render (`UnifiedEdge.tsx:471`) route again every time.
- **Recommended design: four pieces, all in `edgeUtils.ts` and `edgeLanes.ts`, plus a one-line change in
  `EditorV2.tsx`. Nothing from CLAUDE.md §3.2 is touched.**
  1. above 10 rects, an A* router (binary heap, Manhattan heuristic, cost memo per grid edge). Today's Dijkstra stays
     for up to 10 rects. A* returns **byte-identical** routes on all 26 scenes, and differs on 11 of 1322 random
     re-routes through tie-breaks (corridor y 474 vs 476), so the small scenes keep the Dijkstra;
  2. a local obstacle set: only the rects within 96 px of the route's bounding box, widened when the result hits a
     rect outside it (at most 4 rounds), and always checked against every rect;
  3. a memo of the result, keyed by the points plus the local set, and valid only while the rects inside the regions it
     read are unchanged. The result is the same with or without the memo;
  4. lane bounds from the bodies: a lane shift does not move an interior segment into a body beside it (clearance
     0.5 px). Without it, the lanes push detours back into bodies (grid40: 0 before the lanes, 19 after).
  The approach passes (KN, switch, swap) **stay at 10** (`approachSideSwitch.ts:38`): above the cap they cost more and
  give grid40 1805 crossings against 1583 without them.
- **Measured on the recommended design (bounds 0.5, local 96, memo, approach at 10):** edges through a node body are
  0 on every scene (today grid40 97, mm40 37, mm30 27, grid20 41, p12sw 2). grid40 costs 13.0 ms cold, **4.7 ms warm**,
  13.2 ms per drag frame (today 1.9 ms with no avoidance; cap 40 as-is 375..489 cold, 111..147 warm). All 21 scenes with
  at most 10 nodes are byte-identical to today.
- **The crossing target cannot be met while removing the body crossings.** Every variant that takes edges out of
  bodies raises crossings, because a route that used to run hidden under nodes now runs in a shared corridor: grid40
  1170 -> 1583 (visible 503 -> 1583), mm40 88 -> 140, mm30 76 -> 123, grid20 306 -> 409. p12sw stays at 2. Near-
  parallel pairs (< 8 px): grid40 279 -> 269, mm30 26 -> 25, mm40 36 -> 21, grid20 75 -> 88. Q1.
- Three existing tests pin grid40 at 1170 crossings "above the cap, nothing changes"; they turn red (1593 without the
  bounds, 1583 with them) and must be re-pinned in Phase 2 (§3.6).

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The 95..244 ms of the 1050 report is spent in the router | **Holds** (measured): `routeMs` 392.7 of a 375..489 ms cold pass on grid40; 288 routes per pass, 185 634 grid states |
| H2 | A spatial index (rects near the route) alone brings grid40 under 10 ms | **Falsified** (measured): Dijkstra + local set 85 cold / 46 warm |
| H3 | A faster search keeps the routes unchanged | **Holds above the cap, partly below it** (measured): A* is byte-identical on 26 scenes (≈ 700 routes); 11 of 1322 random ≤ 10-rect re-routes differ by tie-break |
| H4 | Avoidance only for edges whose straight route hits a rect | **Already the case** (read): `avoidNodeRects` returns early when `pathBlockingRects` is empty (`edgeUtils.ts:2579`); 116 calls, 97 routes on grid40 |
| H5 | A time budget per pass with a fallback is needed | **Not needed** (measured): 13 ms cold and 4.7 ms warm without one; a budget would make the result depend on the machine |
| H6 | KN and the swaps limited to nodes touched by a detour pay off | **Falsified as a goal** (measured): with the approach passes on above the cap grid40 has 1805 crossings and 299 near pairs, against 1583 and 269 without them; mm30 116 vs 123, mm40 136 vs 140. Keeping them at 10 is cheaper and on balance better |
| H7 | With a detour for every blocked edge, no edge crosses a body | **Falsified** (measured): the lanes move 19 detours back into bodies on grid40 (2 on grid20, 2 on mm30); a bound on the lane shift fixes it |
| H8 | Crossings need not rise | **Falsified** (measured, §3.5) |

## 2. Files read (full paths)

- `/Users/alfonso/jjodel-w-avoidcap/frontend/src/components/editor-v2/utils/edgeUtils.ts` (2300-2600)
- `/Users/alfonso/jjodel-w-avoidcap/frontend/src/components/editor-v2/utils/approachSideSwitch.ts` (20-441, whole after line 20)
- `/Users/alfonso/jjodel-w-avoidcap/frontend/src/components/editor-v2/utils/edgeLanes.ts` (100-234, 366-385; grep of exports)
- `/Users/alfonso/jjodel-w-avoidcap/frontend/src/components/editor-v2/edges/UnifiedEdge.tsx` (440-484)
- `/Users/alfonso/jjodel-w-avoidcap/frontend/src/components/editor-v2/EditorV2.tsx` (1588-1610)
- `/Users/alfonso/jjodel-w-avoidcap/frontend/src/components/editor-v2/CLAUDE.md`
- `/Users/alfonso/jjodel-w-avoidcap/docs/discovery/discovery_2026-12-11_lane_gap_nesting.md` (1-160)
- Probe library and scenes of P-2026-12-11-1050 (`~/.jjodel-lanes/P-2026-12-11-1050/probe/_tmp_lg_{lib,scenes,petri,proto,probe5,bench}`), copied.
- `portDistribution.ts`, `handlePosition.ts` not read and not touched.

Callers of `avoidNodeRects` (`grep -rn` over `frontend/src`, excluding tests and probes; positive control: the
definition itself is listed): `approachSideSwitch.ts:137`, `edgeLanes.ts:449`, `UnifiedEdge.tsx:471`. Callers of
`computeLaneShifts`: `EditorV2.tsx:1595` only.

## 3. Findings

### 3.1 Where the cap applies (read)

- `edgeUtils.ts:2330` «`const AVOID_MAX_RECTS = 10;`» and `:2578` «`if (points.length < 2 || rects.length === 0 || rects.length > AVOID_MAX_RECTS) return points;`».
- `approachSideSwitch.ts:38` «`const MAX_OBSTACLES = 10;`»; above it `geometryOf` returns `NO_GEOMETRY` (`:84`
  «`g = NO_GEOMETRY;`»), so `approachEnabled`, `approachCoordinate`, `approachRun`, the switch and the swap all return
  early, and `handlePosition` keeps its order without runs.
- The lanes have no cap of their own: `laneEdgesFromLayout` calls `avoidNodeRects` per edge (`edgeLanes.ts:449`
  «`const routed = e.type === 'inheritance' ? spread : avoidNodeRects(spread, rects as any);`»), so they inherit it.
- The render calls it again per edge with every canvas node (`UnifiedEdge.tsx:471` «`return avoidNodeRects(spreadPoints, rects);`»).

### 3.2 What the cost is spent on (measured, probe 1, cap 40, Dijkstra as today)

Per cold pass on grid40 (40 nodes, 116 edges): 307 `avoidNodeRects` calls, 288 routes, 185 634 grid states,
`routeMs` 392.7, `blockMs` 0.4. mm40: 134 calls, 110 routes, 226 002 states, 519 ms. The search
(`edgeUtils.ts:2483-2507`) extracts the minimum with «`for (let s = 0; s < total; s++) if (!visited[s] && dist[s] < bestD)`»
(`:2485`), so each route is quadratic in its states, and each relaxation runs «`rects.some((r) => segmentHitsRect(...))`»
(`:2499`) and `segmentClearance` over every rect (`:2501`), each edge of the grid up to six times (two directions, three
arrival states). Warm stays high because only the pass-1 route between side centres is cached
(`approachSideSwitch.ts:130` «`const key = `${g.signature}|${src.key}|${ss}|${tgt.key}|${ts}`;`»), and the key holds the
signature of every box, so one moved node invalidates every route.

### 3.3 Variants (measured, probes 2 and 4; lane bounds off unless said)

grid40 / mm40, ms cold / warm (median of 5..21; vitest wall clock, noisy ±30 %):

| variant | grid40 | mm40 | output vs full Dijkstra |
|---|---|---|---|
| cap 40, Dijkstra (today's router) | 375..489 / 111..147 | 520..533 / 146..183 | itself |
| Dijkstra + local set (pad 48) | 85 / 46 | 51 / 22 | differs on mm40 |
| A* full set | 48..74 / 15..20 | 30..44 / 11..13 | **identical on all scenes** |
| A* + local 96 | 21 / 8..9 | 13 / 4 | identical except mm40 (+6 crossings) |
| A* + local 96, approach at 10 | 15 / 12 | 5 / 6 | — |
| **A* + local 96 + memo, approach at 10** | **13 / 4.7, drag 13.2** | **4.9 / 1.3, drag 3.8** | — |
| A* full + memo, approach at 10 | 26 / 6.3, drag 28 | 13 / 1.5, drag 12 | — |

Fuzz (`fuzz.txt`): 4000 random scenes with 2..10 rects, 1322 re-routed, 11 differ between Dijkstra and A*, all by an
equal-looking tie (one corridor 2 px apart); whether every one is an exact cost tie was not checked. A* 706 ms vs
Dijkstra 4199 ms over the set. Hence the Dijkstra stays for up to 10 rects.

### 3.4 The lanes move detours back into bodies (measured, probes 3 and 4)

Interior hits (a segment inside a body other than its own two ends, the 6 px end windows excluded), A* full set,
approach on: before lanes 0 on every scene; after lanes grid40 19, grid20 2, mm30 2. `collectLaneSegments` bounds a
movable segment only by its own approach runs (`edgeLanes.ts:201-213`, «`let maxOffset = Infinity;`» at `:202`), never
by a body. Two prototypes:

- whole-edge guard (an edge whose shifted route enters a body keeps no shift): 0 hits, but grid40 near pairs 291 -> 442;
- **per-segment bounds** (a body beside the segment's span sets `maxOffset`/`minOffset` to its edge minus a clearance):
  at 0.5 px, 0 hits everywhere, grid40 near pairs 291 -> 299, crossings 1815 -> 1805, and none of the 21 small scenes
  changes. At 8 px clearance, x260 changes (1 -> 2 crossings), so 8 px is rejected.

The bounds need the rects inside `computeLaneShifts`; today `EditorV2.tsx:1595-1607` passes them only to
`laneEdgesFromLayout`, so the call needs the same array as a second argument.

### 3.5 Crossings (measured, `final.txt`, `timing.txt`)

Recommended design vs today, all lanes on (x = crossings, xVis = crossings outside every body, thru = edges through a
body, n8 = parallel pairs < 8 px):

| scene | today thru / x / xVis / n8 | recommended thru / x / xVis / n8 |
|---|---|---|
| grid20 | 41 / 306 / 205 / 75 | 0 / 409 / 409 / 88 |
| mm30 | 27 / 76 / 56 / 26 | 0 / 123 / 123 / 25 |
| mm40 | 37 / 88 / 50 / 36 | 0 / 140 / 140 / 21 |
| grid40 | 97 / 1170 / 503 / 279 | 0 / 1583 / 1583 / 269 |
| p12sw | 2 / 2 / 2 / 1 | 0 / 2 / 2 / 1 |
| 21 scenes ≤ 10 nodes | — | byte-identical |

No variant measured removes the body crossings without raising crossings: A* full set with approach on is 1805 on grid40,
the whole-edge guard 1672, and every variant gives mm40 136..146. The remedy would be a router that charges for crossing
the routes already laid. The render routes each edge on its own (`UnifiedEdge.tsx:471`), so that router needs one
central routing pass that the render reads, as the lanes do. That is an architectural change, not part of this lane
(Q1).

### 3.6 Existing tests against the design (measured, temporary patch with A* + local + memo, no bounds)

`npx vitest run src/components/editor-v2`: patch at today's knobs, 1 red (`dataManagerPicker.test.ts`, the token
test; the 1050 report measured it red on a clean tree too, unrelated). With avoidance above the cap, 4 red; the 3 new:

- `approachSideSwitch.test.ts` «(3) synthetic grids: 10 nodes <= 73 crossings, 40 nodes == 1204»: `expected 1593 to be 1170`;
- `nodeLocalSwap.test.ts` «grid40: above the cap, nothing swaps (1204 crossings)»: `expected 1593 to be 1170`;
- `sideNestingOrder.test.ts` «grids do not cross more than before KN (grid10 73, grid40 1204)»: `expected 1593 to be less than or equal to 1204`.

All three pin the very premise this lane changes; grid10 holds in all three.

## 4. Recommended design and file list (Phase 2)

1. `frontend/src/components/editor-v2/utils/edgeUtils.ts`: above `AVOID_MAX_RECTS`, `avoidNodeRects` no longer
   returns early; it routes on a local set with an A* search (`routeAroundRects` untouched and still used up to 10
   rects), checks the result against all rects as today, and memoizes it under a bounded map (cleared at 4096 entries)
   whose entry is valid only while the rects in its regions are unchanged. `AVOID_MAX_RECTS` keeps its name and value,
   as the threshold between the two searches.
2. `frontend/src/components/editor-v2/utils/edgeLanes.ts`: optional `rects` argument on `collectLaneSegments` and
   `computeLaneShifts`; with it, a body beside a movable segment bounds that segment's offset (clearance 0.5). Without
   it, behaviour is unchanged.
3. `frontend/src/components/editor-v2/EditorV2.tsx`: pass the rects array already built at `:1606` to
   `computeLaneShifts` too (one variable hoisted, one argument).
4. `frontend/src/components/editor-v2/utils/approachSideSwitch.ts`: comment at `:37` only (it says no detour exists
   above the cap); `MAX_OBSTACLES` stays 10. Optional.
5. Tests: a new `utils/__tests__/avoidAboveCap.test.ts`; re-pin grid40 in `approachSideSwitch.test.ts`,
   `nodeLocalSwap.test.ts`, `sideNestingOrder.test.ts`; one bounds case in `edgeLanes.test.ts`; a budget in a
   `*.perf.test.ts` (RC-54).

That is 3 code files (4 with the comment) plus 5 test files: above the 5 of Rule 19, so the GO confirms the list.
`EditorV2.tsx` is the canvas view layer (Rule 20): its change is one argument, flagged here.

## 5. Risks

- The render pass in the app was not measured. `UnifiedEdge` routes each edge again; the memo serves it only when its
  points equal the lanes pass's points, which depends on xyflow's handle coordinates. Worst case, one more pass of the
  same cost (grid40 about 10 ms cold).
- During a drag grid40 costs about 13 ms per pass with no render, close to a 16 ms frame. mm30/mm40 cost 3..4 ms.
- The local set does not see a rect more than 96 px from the route, so the tight-lane penalty (`AVOID_TIGHT_LANE` 24)
  can rank two routes differently from the full set. Measured against the full set, approach at 10: mm30 121 -> 123, mm40 138 -> 140 crossings, near pairs lower (27 -> 25, 26 -> 21), grid20 and grid40 equal.
- Crossings rise on every scene above the cap (§3.5); a user who opens a 40-class diagram today will see more edges
  cross, and none through a class.
- The memo is module state. Its result equals the computed one by construction (the region check); Phase 2 tests it
  against a fresh computation after a move.
- Timings are vitest wall clock on this Mac, ±30 % between runs.

## 6. Acceptance tests (Phase 2)

1. grid20, grid40, mm30, mm40, p12sw: 0 edges with a segment inside a body other than their two ends, after lanes.
2. Up to 10 rects: `avoidNodeRects` takes the Dijkstra path; the 21 small scenes keep their pinned values (existing
   tests green: grid10 and every fixture of 1325, 2010, 2250, 1050).
3. Above 10 rects: A* routes equal the Dijkstra on grid20/grid40/mm30/mm40 (a test that runs both on the same input,
   the Dijkstra reached through a ≤ 10-rect subset is not equivalent, so via an internal export or a test hook: to be
   decided at the GO).
4. Memo: after moving one node, every route equals a fresh computation with the memo cleared.
5. Lanes: a corridor beside a body is not shifted into it; `computeLaneShifts(edges)` without rects is unchanged
   (existing `edgeLanes.test.ts` green).
6. grid40 re-pinned at the measured value (1583 in the prototype), crossings on mm30/mm40 pinned as ceilings.
7. Perf file: grid40 distribution + polylines + lanes, warm median ≤ 10 ms.
8. Mutation bench on each new test (CLAUDE.md §5): local set off, memo region check dropped, lane bounds dropped.

## 7. Questions

1. Crossings rise on every scene above the cap (grid40 1170 -> 1583, mm40 88 -> 140) as the price of 0 edges through a body. Accept, and open crossing-aware routing as a separate lane?
   Recommended: accept; open the crossing-aware lane only after you have seen a real 30-40 class metamodel in the app.
2. Keep KN, the switch and the swap at 10 nodes, and extend only the avoidance?
   Recommended: yes, keep them at 10; above the cap they add 222 crossings on grid40 and cost more.
3. Confirm the Phase 2 file list of §4, including the one-argument change in `EditorV2.tsx` and the three re-pinned tests?
   Recommended: yes, with `approachSideSwitch.ts` limited to its comment.
4. Local set plus memo (13 ms cold, 4.7 warm on grid40), or full set plus memo (26 cold, 6.3 warm, results equal to the full search)?
   Recommended: local set plus memo; the difference in output is +2 crossings on mm30 and mm40, the difference in cost is 2x per drag frame.
