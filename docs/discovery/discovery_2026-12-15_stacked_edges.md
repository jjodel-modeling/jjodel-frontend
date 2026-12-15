# Discovery 2026-12-15 — stacked edges: near-parallel runs, end labels, grazes

- Prompt-ID: P-2026-12-15-1032 (Phase 1, read-only), prompt `docs/prompts/claude_2026-12-15_1032_*`
- Sessions: 01523941-6a0f-4138-a82c-6f027fe62a17 (baseline, context ceiling), f32b4087-52d0-4fad-9bce-ca76a87a626c (prototypes, report)
- Tree: `~/jjodel-w-stacked`, branch `stacked-edges`, HEAD f09882396; executor model Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Measures were taken on HEAD f09882396
  (baseline) and on HEAD plus the uncommitted prototype diff (saved as `~/.jjodel-lanes/P-2026-12-15-1032/proto.diff`,
  reverted before this commit).

## 1. Goal

Name items 1-7 of the prompt on Alfonso's project (`alfonso_tiny_gcd2.jjodel`) and on the audit scenes, find for each the
mechanism that decides the geometry, design the smallest fixes, prototype two and measure them on the page and offline.

## 2. Files read (windows)

- `frontend/src/components/editor-v2/utils/edgeLanes.ts` lines 40-97, 186-310, 343-460
- `frontend/src/components/editor-v2/utils/edgeUtils.ts` lines 1002-1129, 1523-1600, 2356-2385, 2496-2560, 2645-2690
- `frontend/src/components/editor-v2/EditorV2.tsx` lines 1535-1639
- `frontend/src/components/editor-v2/edges/UnifiedEdge.tsx` lines 665-742, 1320-1400
- `frontend/src/components/editor-v2/utils/routeSlotSwaps.ts` lines 165-182
- `frontend/src/components/editor-v2/utils/__tests__/overlapAudit.ts` lines 1-123

## 3. Method and instruments

- Page probe `frontend/scripts/probe/_tmp_stacked_edges.ts` (gitignored), vite on 3096, RS_ZOOM=0; scenes gcd2 (stored,
  cold, warm, drag), tiny, tinyExpr, tinyStmt, tiny2ebnf, fsm, petri (cold, warm after toolbar Auto layout, drag). Counts:
  `x`/`xT` crossings edge-edge / edge-tree, `col` collinear, `onTree` collinear with a tree, `near` parallel < 16 px,
  `nearTT` two terminal segments < 16 px, `graze` < 8 px from a non-incident node, `graze16` 8-16 px, `body` through a
  node, `labLab`/`labNear`/`labNode`/`labEdge`/`labTree` label boxes overlapping a label, near a label, a node, a foreign
  edge, a tree. Evidence in `~/.jjodel-lanes/P-2026-12-15-1032/` (`base_*`, `proto2_*`, `protoP1_*`, `*_detail.txt`).
- Offline replay (uncommitted vitest over `treeCorridorScenes` + `overlapAudit.render`), flags through `globalThis`.
  Positive control: the flags-off replay reproduces the pinned baseline counts of every scene (`replay_base.json`).
  The page flag plumbing was controlled the same way: a flags-off tinyExpr run equals the baseline.
- Protocol slips, recorded: the first gcd2 run started at 1-minute load 49 (rule: < 20); the baseline page probe ran in
  the background, not the foreground. Page costs of the baseline were therefore taken at high load and are not comparable
  with the prototype runs (load 2-6): the cold/warm figures below are reported, not compared.
- An instrument fault, recorded: after HMR of `edgeLanes.ts` the vite server served a page whose snapshot returned null
  (every scene FAIL, flags off included). Restarting vite cleared it; all prototype numbers below come after the restart.
- Caveat on names: the probe attributes role names to edges by label matching, and the same edge can be named
  differently across runs (`Assign.target`/`Assign.left`, `BinaryExpr.left`/`BinaryExpr.target`). Edge ids
  (`SER_69`, `SER_70`) and coordinates are the reliable key.

## 4. Baseline (measured, HEAD)

| scene | x | xT | col | onTree | near | nearTT | graze | graze16 | labLab | labNode | labEdge |
|---|---|---|---|---|---|---|---|---|---|---|---|
| gcd2 stored | 4 | 9 | 0 | 0 | 1 | 1 | 0 | 4 | 1 | 1 | 5 |
| gcd2 warm | 5 | 12 | 0 | 0 | 1 | 1 | 0 | 5 | 3 | 1 | 4 |
| tiny warm | 0 | 5 | 0 | 2 | 0 | 0 | 0 | 3 | 2 | 1 | 0 |
| tinyStmt warm | 0 | 3 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 | 1 |
| tiny2ebnf warm | 1 | 7 | 0 | 0 | 0 | 1 | 1 | 3 | 1 | 1 | 2 |
| fsm warm | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 10 | 0 | 18 |
| petri warm | 5 | 2 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 2 | 5 |

gcd2: the stored node positions equal the Auto layout positions; stored keeps Alfonso's saved sides, Auto layout
recomputes them (R-VP-61), hence the different routes. Offline totals over all replay scenes: x 2392, col 325, near 288,
nearTT 82, graze 134, graze16 62 (grid40 alone: col 223, graze 101).

## 5. Findings by item

### Item 2 — `then`/`else` 4.5 px apart (gcd2, both states) — mechanism found

Measured (gcd2 warm, flow coords): `then` SER_70 terminal vertical x=577 y516→390; `else` SER_69 internal vertical
x=572.5 y499→335, overlap 109 px. The Stmt tree branch of If runs at x=556 (y483→353).

- The `else` run sat on the tree branch column (556; the tree detour column is Break's right edge 548 + 8) and the tree
  ladder moved it to the first column clear of the tree: 556 + 16.5 = 572.5.
  `edgeLanes.ts:417` `const clash = (y: number, s: LaneSegment) => fixed.some((f) => Math.abs(y - f.at) < LANE_MIN_GAP && overlaps(s, f));`
  `edgeLanes.ts:425` `for (let guard = 0; clash(y, s) && guard < 64; guard++) y += 1;`
- `fixed` is the corridor group's only: `edgeLanes.ts:353` `const fixed = group.filter((s) => s.fixed);`. Groups are formed
  once, on the pre-lane positions (`edgeLanes.ts:350`), and `then`'s terminal at 577 was 21 px from 556: not in the group.
- Even in the group it would not count: a terminal enters the lanes only as its first 24 px,
  `edgeLanes.ts:215` `const run = Math.min(LANE_APPROACH_RUN, length);` (y492-516), overlap with `else` 7 px, under
  `LANE_MIN_OVERLAP` 8 (`edgeLanes.ts:309`).
- Hypothesis "the then/else stacking is the lane clamp": falsified. It is one-shot grouping plus the truncated terminal.
- Labels: both role labels sit at the midpoint of the longest segment (`edgeUtils.ts:1002` `computeLabelAnchor`) with an
  8 px nudge (`UnifiedEdge.tsx:74-75`); two long parallel verticals put them side by side.

### Item 3 — end labels piled up — read + measured

- gcd2 stored, Expr right side: Assign.value end (616,723.3) and BinaryExpr.left end (616,734.7), 11.4 px apart; cards "1"
  at 624,727 and 635,718 read as "1—1". gcd2 warm, Stmt bottom: "1" 459.8,302 / "1" 487.8,313 / "0..*" 502.5,324.
- The staircase is the only separation: `EditorV2.tsx:178` `const CARD_STAGGER_STEP = 11;` and `EditorV2.tsx:1572`
  `ids.forEach((id, i) => cardShift.set(id, i * CARD_STAGGER_STEP));` (sorted by handle index, lateral side from the
  approach, `edgeUtils.ts:1095-1129`). No box check of a label against other labels, nodes or edges: `command grep -n -i
  "overlap\|collid\|collision"` over `EditorV2.tsx` and `edges/UnifiedEdge.tsx` returns 5 lines (exit 0): the staircase
  comment (`EditorV2.tsx:177` "De-overlap steps for edge labels"), the path-vs-body reroute (`UnifiedEdge.tsx:447`), and
  `UnifiedEdge.tsx:693` "Small perpendicular nudge off the line. No cross-edge de-overlap here (see 2c)."; positive
  control `cardShift` on the same files: 3 hits. fsm (3 nodes, 10 edges) is dominated by this: labLab 10, labEdge 18.

### Item 4 — edges grazing node borders — measured

- gcd2 stored: UnaryExpr.operand vertical x=455, VarRef left 464 (9 px), its label "operand" 433-493 over VarRef;
  Decl.init vertical x=613, VarRef right 604 (9 px). 9 is the avoidance lane:
  `edgeUtils.ts:2374` `const AVOID_LANE = AVOID_CLEARANCE + 1;`,
  `edgeUtils.ts:2513` `const obstacleXs = rects.flatMap((r) => [lane(r.x - AVOID_LANE), lane(r.x + r.width + AVOID_LANE)]);`
- Lanes may then push a segment to half a pixel from a body: `edgeLanes.ts:168` `const LANE_BODY_CLEARANCE = 0.5;`.
- Offline, measured: every graze < 8 px comes from the lanes. With the lane body clearance at 8 (P2C) graze falls to 0 on
  every scene (134 → 0) while graze16 rises (62 → 206) and col rises (325 → 358, grid40 223 → 247). The 8-16 band is
  the avoidance lane.

### Item 5 — If's tree branch doglegs into then/else's corridor — read

Stmt branch of If: 507,516 → 507,483 → 556,483 → 556,353. The branch slot on If's top (x 507, leftmost) is fixed by the
distribution; `treeDetourColumn` (`edgeUtils.ts:1538`) moves the riser to the nearest clear column beside Break (548 + 8)
without looking at edges, so it lands where `else` runs (and is the root of item 2). Not prototyped.

### Item 1 — runs on a tree bar / collinear with a branch — measured

Not present on gcd2 (onTree 0 in all states). tiny warm onTree 2 (unchanged by every prototype). Item 1b:
Program.body and While.body terminals reach Stmt's left side 11.3 px apart over 125 px (gcd2 nearTT 1): two slots on a
34 px side; lanes cannot move terminals, only slot spacing or side choice can. Unchanged by every prototype.

### Item 6 — 325 collinear pairs — measured

Collinear before the lanes and not moved by them: grid40 212/223 (196 with neither segment moved), grid20 54/55, mm30
20/22, mm40 14/15, grid10 8/9; moved in by one-shot grouping only grid40 9, mm30 2. The grid40 pairs sit in wide
corridors with one-sided room (e.g. [0, 71.5]); the block shift needed exceeds `LANE_LADDER_SHIFT_MAX` 9, so
`edgeLanes.ts:406` `const feasible = lo <= hi && Math.abs(base0) <= LANE_LADDER_SHIFT_MAX;` fails and the per-rung clamp
(`edgeLanes.ts:454`) collapses rungs onto 0. Verdict on "clamp versus one-shot grouping": clamp, for the counts; but see
§6: most grid40 groups have `lo > hi` (truly infeasible), so lifting the 9 px cap alone fixes grid10, not grid40.

### Item 7 — gcd2 crossings at Program, Decl, If/then/else — measured

gcd2 warm x 5, xT 12. At If: `else` (SER_69) leaves If at 542 and crosses `then`'s terminal region only after the P1
change (§6). At Decl: Decl.init runs 9 px from VarRef and its label overlaps Program.vars (labEdge). At Program:
Program.body/While.body nearTT (item 1b) and labels "0..*"/"1" on top of each other at 383,271 (labLab).

## 6. Prototypes (uncommitted, reverted)

- **P1** lanes: P1a enter the whole terminal segment as a fixed occupant (`edgeLanes.ts:215`); P1b accept any feasible
  block shift (`edgeLanes.ts:406`, drop the 9 px cap when `lo <= hi`); P1c the tree ladder's `clash` checks every fixed
  occupant of the same orientation, not only the group's (`edgeLanes.ts:417`). A first P1c that also widened `blocked`
  to all fixed occupants was measured and rejected: col 325 → 800 offline (block shifts dodged fixed occupants and landed
  on other groups' rungs).
- **P2** avoidance: comfort lanes at obstacle ± 17 beside ± 9 (`edgeUtils.ts:2513-2514`, `2665-2666`) and +1.0 cost
  under 16 px clearance (`2555`, `2687`); P2C (lane body clearance 8) measured separately.

### Offline (measured; all replay scenes, totals and grids)

| flags | x | col | near | nearTT | graze | graze16 | grid10 col | grid40 col | grid40 graze | grid10 ms |
|---|---|---|---|---|---|---|---|---|---|---|
| none | 2392 | 325 | 288 | 82 | 134 | 62 | 9 | 223 | 101 | 10 |
| P1 (a+b+c) | 2407 | 301 | 300 | 90 | 129 | 63 | 1 | 219 | 97 | 11 |
| P1a | 2394 | 325 | 287 | 82 | 134 | 62 | 9 | 223 | 101 | 10 |
| P1b | 2405 | 301 | 301 | 90 | 129 | 63 | 1 | 219 | 97 | 12 |
| P2 | 2288 | 321 | 263 | 82 | 177 | 34 | 9 | 222 | 131 | 34 |
| P2C | 2473 | 358 | 260 | 82 | 0 | 206 | 9 | 247 | 0 | 10 |
| P1+P2 | 2309 | 305 | 273 | 89 | 164 | 38 | 1 | 219 | 122 | 33 |
| P1+P2+P2C | 2465 | 329 | 257 | 89 | 0 | 203 | 1 | 243 | 0 | 34 |

P1c is neutral offline (no replay scene has a tree ladder next to a foreign terminal); P2's penalty term alone is nearly
inert (totals within 1-14 of none); its effect is the comfort lanes. Grid regressions: P1 near +12 and nearTT +8
(grid10 near 6 → 12); P2 graze +43 (lanes push the new 17 px routes back towards bodies); P2C col +33; P2 triples grid10 ms.

### Page (measured, warm after Auto layout unless stated)

| scene | base | P1 | P1+P2 |
|---|---|---|---|
| gcd2 stored | x4 col0 near1 graze16 4 labEdge5 | near 0, labEdge 4, rest same | x2 col3 graze16 1 nearTree1 |
| gcd2 warm | x5 xT12 near1 graze16 5 labLab3 labEdge4 | near 0, labEdge 3, rest same | x8 xT15 col1 nearTree2 graze16 3 labEdge8 |
| gcd2 drag | near3 labEdge5 | near 1, labEdge 4 | x8 xT12 col1 nearTree3 |
| tiny | graze16 3 | same | graze16 0, labNode 1 → 2 |
| tiny2ebnf | nearTT1 graze1 | nearTT 2, graze 0, labTree 1 → 2 | nearTT 3, x 1 → 2, labLab 1 → 3 |
| petri | x5 graze1 | same | near 1, nearTT 1, graze 2 |
| tinyExpr, tinyStmt, fsm | — | not run / same | same (fsm labLab 10 → 6) |

gcd2 with P1, measured: `else` moves to x=593.5 (16.5 px from `then` at 577): item 2's spacing is met. Two residues: its
horizontal at y=499 (542 → 593.5) now passes x=577 inside `then`'s terminal (y390-516), a geometric crossing (the x count
stayed 5); and the role labels still overlap (labLab at 581,419). Inferred, not measured separately on the page: P1a and
P1c are both needed for item 2 (the terminal is outside the group and, truncated, overlaps by 7 < 8).

Cost (measured, low load): gcd2 cold settle 423 ms / long tasks 0 (P1), 428 / 0 (P1+P2); warm 76 / 0 and 85 / 0. Drag
p50 16.7 ms in every run; max gcd2 50 (base) / 50.4 (P1) / 51.7 (P1+P2), tiny 34.4 / 18.7 / 33.3. Baseline cold
(902 ms) ran at load 49 and is not comparable.

## 7. Proposal (slices, in order)

1. **S1 — lanes see terminals (P1a + P1c, narrow).** Whole terminal as fixed occupant; tree-ladder `clash` over all fixed
   occupants of the orientation. Fixes item 2 spacing on gcd2; offline neutral. Must also let the ladder try the
   other direction (556 − 17 = 539, left of the branch) before climbing across a foreign terminal, to avoid the new
   crossing at (577,499). Ships alone. Risk: low; tests red today on a 3-segment fixture (tree branch, foreign terminal 21
   px away, internal run on the branch).
2. **S2 — end labels (P3, not prototyped).** Place cardinality/role end labels on the free side and nudge them apart with a
   box check against labels, nodes and foreign edges, replacing the blind 11 px staircase (`EditorV2.tsx:1572`). Largest
   visible effect on fsm (labLab 10, labEdge 18) and on items 2-3 labels. Ships alone. Risk: medium (label anchors are
   read by the label-attribution work of P-2026-12-14-0952, out of scope here).
3. **S3 — lift the 9 px ladder cap (P1b).** grid10 col 9 → 1, total col 325 → 301; cost near +13, nearTT +8. Ships alone;
   worth it only with a near-aware placement. Grid40 needs a different fix (the groups are infeasible, `lo > hi`).
4. **S4 — clearance (P2/P2C), not ready.** Comfort lanes cut graze16 and crossings offline but add 3 crossings on gcd2 and
   +43 graze offline; P2C zeroes graze < 8 but adds 33 collinear pairs. Needs a combined design (comfort lanes plus a lane
   body clearance that does not collapse ladders), measured again.
5. Item 5 (tree detour aware of edges) and item 1b (slot spacing on short sides): designed only; item 1b touches slot
   distribution (`handlePosition.ts`) and may reach `portDistribution.ts` (critical zone) — a question, not a slice.

## 8. Risks

- Lanes run after the route-slot swaps (`routeSlotSwaps.ts:173-181`, swaps re-run `build`); every lane change can flip a
  swap decision, as P2 did on gcd2 (then/else slots exchanged).
- The probe's edge naming is unreliable across runs (see §3); slice tests should key on ids and coordinates.
- HMR of `edgeLanes.ts` left the dev server in a state where the canvas never rendered; Phase 2 page probes should restart
  vite after editing lane code.

## 9. Questions for Alfonso

1. GO for S1 alone (lanes see terminals, with the two-direction ladder), as the first slice?
2. Is S2 (end-label placement with collision check) in this lane, or a lane of its own given its overlap with fix B of P-2026-12-14-0952?
3. Accept S3's trade (collinear −24, near +13 offline) or hold it until a near-aware ladder exists?
4. Item 1b needs slot spacing on short sides, possibly in `portDistribution.ts` (critical zone): open a separate lane with that go-ahead?

```findings
{"id":"P-2026-12-15-1032#F1","hypothesis":"then/else 4.5 px apart is caused by the lane clamp","outcome":"falsified","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8","lines":"417-425"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8"},{"path":"frontend/src/components/editor-v2/utils/edgeUtils.ts","blob":"b2fad9ca671abf759079da331c0d85e4bc2fd398"}],"quote":"const clash = (y: number, s: LaneSegment) => fixed.some((f) => Math.abs(y - f.at) < LANE_MIN_GAP && overlaps(s, f));"}
{"id":"P-2026-12-15-1032#F2","hypothesis":"a terminal segment enters the lanes only for its first LANE_APPROACH_RUN px","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8","lines":"215"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8"}],"quote":"const run = Math.min(LANE_APPROACH_RUN, length);"}
{"id":"P-2026-12-15-1032#F3","hypothesis":"collinear pairs on grids come from the per-rung clamp when the block shift exceeds 9 px","outcome":"partly","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8","lines":"405-407"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8"}],"quote":"const feasible = lo <= hi && Math.abs(base0) <= LANE_LADDER_SHIFT_MAX;"}
{"id":"P-2026-12-15-1032#F4","hypothesis":"edges 9 px from non-incident nodes come from the avoidance lane","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/utils/edgeUtils.ts","blob":"b2fad9ca671abf759079da331c0d85e4bc2fd398","lines":"2374"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/edgeUtils.ts","blob":"b2fad9ca671abf759079da331c0d85e4bc2fd398"}],"quote":"const AVOID_LANE = AVOID_CLEARANCE + 1;"}
{"id":"P-2026-12-15-1032#F5","hypothesis":"grazes under 8 px come from the lanes' body clearance","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8","lines":"168"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLanes.ts","blob":"48d7ec6152d96d2d1ebee2deafc399d0a0c87ae8"}],"quote":"const LANE_BODY_CLEARANCE = 0.5;"}
{"id":"P-2026-12-15-1032#F6","hypothesis":"end cardinalities on one side are separated only by an 11 px staircase","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"34fd9480b2e93f3bfe80f94bd36ac8875e36b424","lines":"1572"}],"depends_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"34fd9480b2e93f3bfe80f94bd36ac8875e36b424"}],"quote":"ids.forEach((id, i) => cardShift.set(id, i * CARD_STAGGER_STEP));"}
```
