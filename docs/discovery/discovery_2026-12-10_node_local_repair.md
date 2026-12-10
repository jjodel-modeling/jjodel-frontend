# Discovery: node-local crossing repair, side swaps near a shared node (Phase 1)

Prompt-ID: P-2026-12-10-2250 · prompt `docs/prompts/claude_2026-12-10_2250_prompt_node_local_crossing_repair.md` ·
session 676cd506 · tree `~/jjodel-w-nodelocal`, branch `node-local-repair`, HEAD `76c01851a` (rule KN shipped) ·
executor Opus 5.5 (`claude-opus-5-5`). This report is a set of hypotheses with evidence, not a reference: read the
real files downstream.

## 0. Answer in brief

- **Both scenes reproduce through the real pipeline** (canvas = screenshot px / 2, as in the 2010 report). Petri:
  `input` `[[1192,523],[297.7,523],[297.7,572]]`, `output` `[[828,140],[613,140],[613,640],[398,640]]` (screenshot px),
  1 crossing, matching the prompt's numbers. AssociationStateState: reproduced with a node between the two classes
  (fixture `ass3`). `transition` turns at y 1584 onto the outer corridor x 743; `associationStateState` turns at
  y 483 onto the inner corridor x 725. 1 crossing near AssociationStateState, as in the screenshot.
- **The scene-2 crossing does not exist on pass-1 routes.** Between side centres both edges share the corridor x 367
  collinearly; the crossing appears only after the lanes separate them. Lane order is position, then edge id
  (`edgeLanes.ts:263-265`), so which node the crossing sits near is an id artefact: `ass2` (ids sorting the other way)
  crosses near Transition.
- **A repair that scores on the real laned polylines works but is unaffordable.** It clears both scenes. On grid10 it
  costs 19 ms at 6 trials against 2.9 ms today, and 6.7 ms at 1 trial. One trial costs about 3 ms, almost all of it
  in `laneEdgesFromLayout` (2.19 ms, about 75 µs per edge in routing). Memoising the slot fractions saves nothing
  (2.14 ms, identical output).
- **Recommended: swap-only repair on pass-1 routes, one code file (`approachSideSwitch.ts`).** For two reference ends
  on different sides of a shared node, take their pass-1 routes. When they cross within 2 segments of that node on
  both, or overlap collinearly within 3, try swapping the two sides. Keep the swap if the pair's conflicts with each
  other and with every other route strictly drop. At most one pair per node and 4 trials per run; node-id order; one
  redistribution at the end. Measured as real code (temporary patch, reverted):
  - Petri, ass2, ass3: 0 crossings. In ass2 and ass3 the swap is exactly Alfonso's: `transition` leaves
    AssociationStateState.right and `associationStateState` enters its top.
  - img1, img2, Automaton, Statemachine and the §11 x-table: sides and slot order byte-identical.
  - grid10 70 -> 63, with one swap and two ends moved. grid40 1204, identical: it is above the cap.
  - editor-v2 tests: 5068/5069. The one red is the pre-existing `dataManagerPicker.test.ts`, red unpatched too.
  - Cost: +0.10 to +0.19 ms warm on grid10, no change on grid40 or img1.
- **Petri gets a third crossing-free layout, not one of the two drawn by hand.** `input` moves to Place.right and
  `output` to Place.top. Their two horizontal runs end up 1 px apart (y 523 and 524) with a 15 px gap end to end,
  which may read as one line (Q2). Single moves onto the partner's side would give Alfonso's layouts, but pass-1
  scoring cannot see them (§3.4).

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | Both scenes cross today with KN shipped | **Holds** (measured, HEAD `76c01851a`): Petri 1, AssociationStateState 1 (reconstructions `petri`, `ass2`, `ass3`) |
| H2 | The crossings can be detected on pass-1 routes (`routeOf`) | **Partly** (measured): Petri yes (perpendicular crossing); scene 2 only as a collinear overlap on x 367, the crossing comes from the lanes |
| H3 | Swapping the two ends' sides on the shared node removes both crossings | **Holds** (measured): 0/0 on Petri, ass2, ass3, petriB, laned real pipeline |
| H4 | A repair scored on the laned polylines fits +0.5 ms on grid10 | **Falsified** (measured): +16 ms at 6 trials, +3.8 ms at 1 trial |
| H5 | Memoising side fractions in the polyline build makes laned trials cheap | **Falsified** (measured): 2.14 vs 2.28 ms; the cost is routing, not fractions |
| H6 | A repair scored on pass-1 routes fits the budget and changes nothing without a gated pair | **Holds for swaps** (measured): +0.10..0.19 ms grid10, unchanged scenes byte-identical; **falsified for single moves** (moves to the partner's side are blind on pass-1, §3.4) |

## 2. Files read (full paths)

- `/Users/alfonso/jjodel-w-nodelocal/frontend/src/components/editor-v2/utils/approachSideSwitch.ts` (whole, 328 lines)
- `/Users/alfonso/jjodel-w-nodelocal/frontend/src/components/editor-v2/utils/handlePosition.ts` (200-349; 140, 181, 379 by grep)
- `/Users/alfonso/jjodel-w-nodelocal/frontend/src/components/editor-v2/utils/edgeLanes.ts` (200-301, 340-405)
- `/Users/alfonso/jjodel-w-nodelocal/frontend/src/components/editor-v2/EditorV2.tsx` (1518-1562, 1580-1609)
- `/Users/alfonso/jjodel-w-nodelocal/frontend/src/components/editor-v2/utils/edgeUtils.ts` (1336-1358)
- `/Users/alfonso/jjodel-w-nodelocal/frontend/src/components/editor-v2/utils/portDistribution.ts` (19-31 only; §3.2 file, not modified)
- `/Users/alfonso/jjodel-w-nodelocal/docs/discovery/discovery_2026-12-10_side_switch_extent.md` (whole)
- `/Users/alfonso/jjodel-w-nodelocal/frontend/src/components/editor-v2/CLAUDE.md`
- `/Users/alfonso/.jjodel-lanes/P-2026-12-10-2010/probe/_tmp_se_{lib,scenes,proto,probe3,probe4}.ts` (crossing counter, scenes, grid reused)

## 3. Findings

### 3.1 Where crossings can be counted (read)

- Pass-1 routes: `approachSideSwitch.ts:129-143` `routeOf`, cached by geometry («`const key = \`${g.signature}|${src.key}|${ss}|${tgt.key}|${ts}\`;`»), straight when unblocked (`:135`), avoided otherwise (`:137`). Every reference end of a ≤10-node map already routes through it via `approachRun` (`handlePosition.ts:276`), so the cache is warm when the distribution runs.
- Laned polylines: built after the distribution in `EditorV2.tsx:1595` «`setLaneShifts(computeLaneShifts(laneEdgesFromLayout(`», from the distributed handles (`:1600-1601`). `laneEdgesFromLayout` (`edgeLanes.ts:347-383`) computes each anchor through `computeHandlePositionForNode`, which rebuilds the side's endpoints each time (`handlePosition.ts:379` «`const positions = computeSidePositions(computeSideEndpoints(edges, nodeId, side), nodePositions);`»), then Manhattan + bundle spread + `avoidNodeRects` (`edgeLanes.ts:375-379`).
- Hops at render (`getEdgeCrossings`, prior report §3.2) are per edge, after the handles are fixed: too late for a side choice.
- Both consumers of the distribution go through one function: `EditorV2.tsx:1540` and `edgeUtils.ts:1356` call `distributeWithApproachSwitch` (`approachSideSwitch.ts:310-328`). A repair placed there needs no other file.

### 3.2 Reproduction (measured, probe 1, HEAD `76c01851a`)

Fixtures in `_tmp_nl_scenes.ts`; laned through `laneEdgesFromLayout` + `computeLaneShifts` (the `EditorV2` chain).

| scene | fixture | today |
|---|---|---|
| Petri | 2010 `petri` (Place = half(113,580,277,120), TPArc, PTArc, PetriNet) | 1/1; drawn as in the prompt (above) |
| Petri, no PetriNet | `petriB` | 1/1 |
| AssociationStateState, two nodes only | `ass` | 1/1, but the turns are at mid-height (Z at y 1013/1054), not near the nodes as in the screenshot |
| with a node between (Middle = half(200,700,516,700)) | `ass2` | 1/1; `transition` inner x 725, crossing near Transition |
| same, ids sorted the other way | `ass3` | 1/1; `transition` `[[403.5,1632],[403.5,1584],[743,1584],...]` outer, crossing near AssociationStateState as in the screenshot |

Pass-1 routes in `ass2`: `transition` `[[201.8,820],[201.8,796],[367,796],[367,197.3],[246.5,197.3]]`, `associationStateState`
`[[177,213.5],[177,237.5],[367,237.5],[367,836.3],[280,836.3]]` (canvas px): 0 crossings, collinear on x 367 over
y 237.5..796. On Petri the pass-1 routes cross once.

### 3.3 Repair scored on laned polylines (measured, probes 2-4)

Gate: crossing within 2 segments of the shared node on both laned routes. Candidates: swap, move A to B's side, move B to A's side.
Each trial redistributes (`computePortDistribution`) and re-lanes all.

- Results: Petri 0, ass2 0, ass3 0, unchanged scenes `=`, x-table 0, grid10 70 -> 69 (all candidates) or 61 (swap
  only), grid40 untouched (cap).
- The tie-break decides the layout. "Fewest bends over all edges, then fewest moved ends" gives Alfonso's swap on
  ass3; on Petri it gives the swap, because a single move bends `PetriNet.places` into a Z (Place.top 0.333 -> 0.5).
  On `petriB` it gives "both on top, `output` left of `input`". "Fewest moved ends first" gives "both on right,
  `output` above" on Petri and petriB, and a single move on ass3.
- Cost, grid10 (median of 21, ms): today 2.87; 6 trials 19.07; 3 trials 14.43; 1 trial 6.75. Gate alone: 2.83.
  Split of one trial: distribution 0.12, `laneEdgesFromLayout` 2.19, `computeLaneShifts` 0.16, crossing count 0.06,
  gate 0.09. The memoised builder takes 2.14 ms, with identical output (control `memo==real true`).

### 3.4 Repair scored on pass-1 routes (measured, probe 5 prototype, probe 6 real code)

Score of a pair = crossings(A,B) + collinear overlaps(A,B) (≥ 8 px) + crossings of A and of B with every other pass-1
route. Single moves put both ends on one side, where pass-1 routes converge on the side centre. They then score 0
and still cross once laned: in `ass2` a move was kept and the crossing stayed (1/1). With moves allowed, grid10
worsened 70 -> 72. Swaps keep the ends on different sides, where pass-1 is faithful.

Swap-only variants (prototype; overhead over the distribution, grid10): 6 trials 63 (+0.57..0.70 ms), 4 trials 70
(+0.36), **1 pair per node and 4 trials 63 (+0.45)**. The prototype rebuilt every route on each trial; the real
code does not.

Real code (temporary patch to `approachSideSwitch.ts`, then `git checkout`; the diff is kept in the lane's
`temp_patch.diff`):

| scene | today | patched |
|---|---|---|
| img1, img2, Automaton, Statemachine, `ass` | 0, 0, 0, 0, 1 | identical (sides and slot order, 29 lines byte-equal) |
| Petri | 1/1 | **0/0**: `input` left->right, `output` left->top |
| petriB | 1/1 | **0/0**, same swap |
| ass2, ass3 | 1/1 | **0/0**: `transition` right->right, `associationStateState` bottom->top |
| §11 x-table (10 T.x) | 0 ×10 | identical (66 lines of sides and slot order) |
| grid10 | 70 | **63** (e0 right->left becomes top->left, e27 left->top becomes left->right) |
| grid40 | 1204 | 1204 (cap) |
| editor-v2 vitest | 1 red (pre-existing) | 235 passed, 1 red `dataManagerPicker.test.ts` (red unpatched too, 38/39) |

Bench (distribution only, median of 21, three runs, ms):

| scene | unpatched | patched |
|---|---|---|
| img1 | 0.049, 0.043, 0.032 | 0.102, 0.050, 0.043 |
| grid10 | 0.285, 0.236, 0.184 | 0.534, 0.339, 0.371 |
| grid40 | 0.402, 0.277, 0.268 | 0.407, 0.275, 0.248 |

Warm runs 1-2 give +0.10..0.19 ms on grid10, inside the +0.5 budget. Run 0 is JIT warm-up.

Repaired routes (screenshot px):
- ass3: `transition` `[[568,1672.5],[734,1672.5],[734,394.5],[501,394.5]]`, `associationStateState`
  `[[354,435],[354,483],[182,483],[182,1584],[403.5,1584],[403.5,1632]]`. The second goes round the invented Middle
  node on its left.
- Petri: `input` `[[1192,523],[795,523],[795,640],[398,640]]`, `output`
  `[[828,140],[780,140],[780,524],[297.7,524],[297.7,572]]`.

## 4. Recommended design (Phase 2)

1. `frontend/src/components/editor-v2/utils/approachSideSwitch.ts`:
   - A new export `nodeLocalSideSwaps(edges, nodePositions)`, built on the module's `geometryOf`/`routeOf`. The
     probe's version is ~95 lines.
   - Eligible edges: reference ends only, so no inheritance, no self-loops, no `hasOwnRoute`; pinned ends are never
     moved; at most 10 sized nodes.
   - Gate: two ends of distinct edges on different sides of a shared node whose pass-1 routes cross within 2
     segments of that node on both (`SWAP_SEGS`), or overlap collinearly by ≥ 8 px within 3 (`SWAP_OVERLAP_SEGS`).
   - Pairs are taken in node-id, then edge-id order: one pair per node, 4 trials per run.
   - Keep a swap on a strict drop of the pair's score (§3.4).
   - `distributeWithApproachSwitch` runs it on the post-switch edges and redistributes once only when something
     swapped. With no swap it returns exactly today's result.
2. `frontend/src/components/editor-v2/utils/__tests__/nodeLocalSwap.test.ts` (new): the acceptance fixtures of §6.

One code file and one test file, none in CLAUDE.md §3.2; `portDistribution.ts` is only called. No D-layer write of
its own: the handles flow where the switch's already do (`EditorV2.tsx:1540`). Layer Impact Report: not required.
`approachSideSwitch.test.ts`, `sideNestingOrder.test.ts` and `edgeLanes.test.ts` stay unmodified.

## 5. Risks

- **Petri look**: the swap gives `input` on Place.right and `output` on Place.top. Their horizontals at y 523 and
  y 524 meet end to end with a 15 px gap and may read as one line. The lanes do not separate them because they do
  not overlap. Neither of the hand layouts (Q2).
- **The pass-1 proxy ignores slots, lanes and bundle spread**: a swap it accepts can, in principle, add a laned
  crossing elsewhere. Measured: grid10 dropped and no other scene changed; nothing guarantees it.
- **The reconstructions are mine**: the Middle node of ass2/ass3 and the PetriNet edge are not in Alfonso's
  projects. The on-screen check decides. The two-node `ass` (Z through the middle) is not gated at 2 segments
  (segs 3 would catch it: `R segs3`, `P s3/o3`).
- **Above 10 sized nodes nothing changes**, as for the switch and KN.
- **The swap runs after the switch**: a swap could move back an end the switch moved. Not observed in any measured scene.
- **Cost depends on the route cache**: a cold cache (first render, new geometry) pays avoidance for the two
  alternative routes per trial. At most 4 trials, so at most 8 routes.

## 6. Acceptance tests (Phase 2)

| scene | expected |
|---|---|
| Petri (2010 fixture) | `input` × `output` 0 |
| ass3 (screenshot lane order) | `transition` × `associationStateState` 0; `transition` source on AssociationStateState.right, `associationStateState` target on its top |
| ass2 | same pair 0, same sides |
| img1, img2, Automaton, Statemachine | sides and fractions identical to today |
| §11 x-table | sides and fractions identical (all 0) |
| grids | grid10 ≤ 70, grid40 = 1204 |
| no gated pair | `distributeWithApproachSwitch` returns the first/second distribution unchanged |
| pinned end | never swapped |
| existing tests | unmodified |

## 7. Questions

1. Phase 2 = swap-only repair in `approachSideSwitch.ts` plus the new test file? Recommended: yes; measured, within budget, no existing test moves.
2. Petri: accept the swap layout, or require a hand layout (same-side moves, which need slot-aware scoring at about +0.3 ms per trial)? Recommended: accept the swap now and judge the 1 px join at the visual check.
3. Fixtures for scene 2: ass3 (screenshot lane order) and ass2 (mirror), with the invented Middle node? Recommended: yes, both.
4. Limits: one pair per node, 4 trials, gate 2 segments (crossing) and 3 (overlap)? Recommended: yes, as measured.

## 8. Lane artefacts

Probes, not committed, in `/Users/alfonso/.jjodel-lanes/P-2026-12-10-2250/probe/` (copied from the worktree
`frontend/src/components/editor-v2/utils/__tests__/`, then removed there):
- Code: `_tmp_nl_lib.ts`, `_tmp_nl_scenes.ts`, `_tmp_nl_proto.ts`, `_tmp_nl_probe1..6.test.ts`
- Outputs: `probe1.txt`, `probe2.txt`/`_detail`, `probe3.txt`, `probe4.txt`, `probe5.txt`/`_detail`,
  `probe5b.txt`/`_detail`, `probe6_{patched,unpatched,patched2,unpatched2}.txt`
- The temporary patch: `temp_patch.diff`, `approachSideSwitch.patched.ts`
