# Discovery: parallel corridors, wider spacing, nested order, and the 10-node cap (Phase 1)

Prompt-ID: P-2026-12-11-1050 · prompt `docs/prompts/claude_2026-12-11_1050_prompt_lane_spacing_nesting.md` ·
session 38b7ea77 · tree `~/jjodel-w-lanegap`, branch `lane-gap-nesting`, HEAD `3637c9c33` · executor Opus 5.5
(`claude-opus-5-5`). This report is a set of hypotheses with evidence, not a reference: read the real files downstream.
All numbers are measured in this phase on HEAD `3637c9c33` unless tagged "read".

## 0. Answer in brief

- **The scene reproduces with 8 sized nodes: the 10-node cap is not hit and is not the cause.** Fixture `p8sw`
  (canvas = screenshot px / 2) gives, in screenshot px: `transition` leaves PetriNet.bottom at x 187.5 (screenshot
  194), turns at y 855.3 (855), corridor x 123 (122), enters at y 1517.5 (1515); `arcTP` leaves at x 235 (250), turns
  at y 241 (240), corridor x 132 (130), enters at y 1982.5 (1950). Three crossings between the two, the three defects
  of the prompt. With more than 10 classes the scene looks different (no avoidance at all, §3.4).
- **Defect (1), 8 px, is a clamped rung, not the gap.** The ladder puts the two corridors 9 canvas px apart, then
  `transition`'s rung is clamped by its own approach-run bound (`edgeLanes.ts:293`) back onto the old position, so the
  pair ends 4.5 canvas px (9 screenshot px) apart. The same clamp gives `min=4.5` in 8 of the 10 x-table scenes and on
  grid10.
- **Defect (2) is a tie in rule KN.** Both runs end at x 70 = PetriNet's left edge exactly, so the strict `<` of
  `handlePosition.ts:281` keeps both in band 0 with equal keys, the partner projection ties too (both enter a left
  side at x 94), and the edge id decides (`handlePosition.ts:252`). With ids sorting the other way (`p8`) the same
  scene has 0 crossings between the pair.
- **Defect (3) is the edge id as well**: lanes are ordered by position, then id (`edgeLanes.ts:263-265`), and both
  corridors start at the same x.
- **Recommended (two code files, `edgeLanes.ts` and `handlePosition.ts`, neither in CLAUDE.md §3.2):**
  1. lanes: `LANE_MIN_GAP` 8 -> 16; nesting order inside a corridor (a segment whose end turns toward one side goes to
     that side of the segment it ends beside); ladder translated as a whole to respect the approach-run bounds, only
     when that translation is at most 9 px (else today's clamp);
  2. side order: on an equal run end (band 0), order by turn depth, shallowest toward the end the run goes to.
  Measured together on the Petri scene: corridors 17 canvas px apart (98 and 132 screenshot px), `arcTP` outer,
  0 crossings between the pair. Every other scene of the 2010 and 2250 reports is unchanged or better; grid10 63 -> 62,
  grid40 1204 -> 1170, grid20 305 -> 306 (+1). Parallel pairs under 8 px outside the grids: 29 -> 7.
- **Raising the cap is a separate trade-off, not this fix.** At cap 40, grid40 goes from 97 edges through node bodies
  to 2, but the distribution-plus-lanes pass costs 4.7 -> 95..244 ms, and crossings rise 1204 -> 1885. Not recommended
  here (Q3).

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The canvas has more than 10 sized nodes, so KN, the switch and the swap are off | **Falsified** (measured): the screenshot is reproduced to within 16 px with 8 nodes, `approachEnabled=true`; the 12-node variant draws another shape (§3.4) |
| H2 | The corridors are 8 px apart because `LANE_MIN_GAP = 8` | **Partly** (measured): the ladder step is 9, the 4.5 canvas px come from the rung clamp at `edgeLanes.ts:293` |
| H3 | A larger gap alone fixes (1) | **Falsified** (measured): gap 16 without the clamp-aware ladder leaves Petri at 8.5 px (`nest16nc`) |
| H4 | Nesting by turn direction puts `arcTP` outer and does not worsen other scenes | **Holds** (measured), with the guarded ladder: grid10 62, grid40 1170, grid20 +1 |
| H5 | (2) disappears once the cap does not apply | **Falsified as stated** (measured): (2) exists below the cap; it is a KN tie (§3.2). In the 12-node variant, cap 20 plus the tie-break gives 0 pair crossings, cap 10 gives 1 |

## 2. Files read (full paths)

- `/Users/alfonso/jjodel-w-lanegap/frontend/src/components/editor-v2/utils/edgeLanes.ts` (whole, 423 lines)
- `/Users/alfonso/jjodel-w-lanegap/frontend/src/components/editor-v2/utils/approachSideSwitch.ts` (20-252, by grep 313-412)
- `/Users/alfonso/jjodel-w-lanegap/frontend/src/components/editor-v2/utils/handlePosition.ts` (212-351)
- `/Users/alfonso/jjodel-w-lanegap/frontend/src/components/editor-v2/utils/edgeUtils.ts` (2300-2360; 2577-2578)
- `/Users/alfonso/jjodel-w-lanegap/frontend/src/components/editor-v2/edges/UnifiedEdge.tsx` (440-474)
- `/Users/alfonso/jjodel-w-lanegap/frontend/src/components/editor-v2/EditorV2.tsx` (1500-1610)
- `/Users/alfonso/jjodel-w-lanegap/frontend/src/components/editor-v2/utils/__tests__/edgeLanes.test.ts` (150-210)
- `/Users/alfonso/jjodel-w-lanegap/docs/discovery/discovery_2026-12-10_node_local_repair.md` (1-120)
- `/Users/alfonso/jjodel-w-lanegap/frontend/src/components/editor-v2/CLAUDE.md`
- Probe library and scenes of P-2026-12-10-2250 (`~/.jjodel-lanes/P-2026-12-10-2250/probe/_tmp_nl_{lib,scenes}.ts`), copied.
- `portDistribution.ts` not read and not touched.

## 3. Findings

### 3.1 Reproduction (measured, probes 1-2)

Fixture `_tmp_lg_petri.ts`: PetriNet half(140,68,190,117), ArcPT half(188,1028,190,122), Transition
half(188,1460,190,115), ArcTP half(188,1925,190,115), Place, Arc, Token, NamedElement to the right (8 nodes; `extra`
adds filler classes). 11 edges: the four PetriNet containments, ArcPT/ArcTP source and target, Place.tokens, two
inheritances.

| fixture | nodes | approach | pair crossings | source x (transition, arcTP) | corridors (transition, arcTP) |
|---|---|---|---|---|---|
| `p8` (ids sort arcTP first) | 8 | on | 0 | 235, 187.5 | 132, 123 |
| `p8sw` (ids sort transition first) | 8 | on | 3 | 187.5, 235 | 123, 132 |
| `p12sw` | 12 | off | 2 | 187.5, 235 | 132, 123; `arcTP` turns at y 1087.8, not 241 |

With 12 nodes `avoidNodeRects` returns its input (`edgeUtils.ts:2578` «`if (points.length < 2 || rects.length === 0 || rects.length > AVOID_MAX_RECTS) return points;`»,
`AVOID_MAX_RECTS = 10` at `:2330`), and `UnifiedEdge.tsx:467-471` passes every canvas node, so the turn at y 240 in
the screenshot needs at most 10 nodes. That is the reason H1 is falsified, not only the fixture match.

### 3.2 Why the source order depends on the id (measured probe 2, read)

Pass-1 routes (`approachRun`, `approachSideSwitch.ts:202-240`): `transition` direct, run `{far:70, depth:333.1}`;
`arcTP` detour, run `{far:70, depth:24}`. PetriNet spans x 70..165, so `far` equals the left edge.

- `handlePosition.ts:281` «`if (run.far < centre - halfExtent) {`» is false for both, so both fall to
  `:287` «`} else coord.set(e, run.far);`» with band 0 and key 70.
- `:326-329` projects both on their partner: both enter a left side at x 94, equal.
- `:331` «`return byPairStable(a, b);`» and `:252` «`if (a.edgeId && b.edgeId && a.edgeId !== b.edgeId) return a.edgeId < b.edgeId ? -1 : 1;`».

Prototype tie-break (temporary patch, reverted): when band and key tie, order by depth, ascending when `far` is below
the side centre, descending above. On the whole scene set it changes only `p8sw` (3 -> 0 pair crossings with the lanes
below) and `x300` (4 -> 1 crossings, near pairs 1 -> 0); the pass-1 polylines of every other scene are byte-equal
(signature hash per scene, probe 4).

### 3.3 Spacing and order (measured probes 3, 4, 6; read)

Today: `edgeLanes.ts:37` «`export const LANE_MIN_GAP = 8;`», `:47` «`const LANE_STEP = LANE_MIN_GAP + 1;`», order at
`:263-265` «`movable.sort((a, b) => (a.at !== b.at ? a.at - b.at`» then edge id, clamp at `:293`
«`const offset = Math.min(Math.max(raw, s.minOffset ?? -Infinity), s.maxOffset ?? Infinity);`». The clamp is a
declared price (`edgeLanes.test.ts:190-198`).

Prototype `_tmp_lg_proto.ts` is `assignLanes` copied with three knobs; at today's knobs it equals the shipped
`computeLaneShifts` byte for byte on all 24 scenes (control). Knobs: `gap`; `nest` (adjacent swaps when the turn
directions at the ends that fall inside the neighbour's span say the pair is inverted); `clampAware` (the ladder's
common translation is chosen inside the intersection of every rung's `[minOffset, maxOffset]`, only when it is
non-empty and, with `maxShift`, at most that many px).

Totals over 24 scenes (img1, img2, automaton, statemachine, petri, ass, ass2, ass3, p8, p8sw, p12sw, x-table of 10,
grid10, grid20, grid40), tie-break off:

| variant | crossings | pairs < 8 px | pairs < 8 px, non-grid | grid10 | grid20 | grid40 | p8sw min gap |
|---|---|---|---|---|---|---|---|
| today | 1618 | 420 | 29 | 63 | 305 | 1204 | 0.8 (pair: 4.5) |
| clamp-aware, gap 8 | 1629 | 390 | | 71 | 305 | 1207 | |
| nest + clamp-aware, gap 8 | 1601 | 387 | | 67 | 301 | 1193 | 9 (pair) |
| nest + clamp-aware, gap 12 | 1589 | 364 | | 65 | 300 | 1186 | 13 (pair) |
| nest + clamp-aware, gap 16 | 1581 | 368 | 8 | 65 | 306 | 1170 | 17 (pair) |
| nest, gap 16, no clamp-aware | 1577 | 372 | 7 | 62 | 306 | 1169 | 8.5 (pair) |
| **nest + clamp-aware ≤ 9 px, gap 16** | **1578** | **371** | **7** | **62** | **306** | **1170** | **17 (pair)** |
| nest + clamp-aware ≤ 13 px, gap 12 | 1591 | 366 | 8 | 65 | 300 | 1186 | 13 (pair) |

- img1, img2, automaton, statemachine, petri, ass, ass2, ass3: identical crossings in every variant; automaton gains
  one pair under 16 px (min 15 -> 16), none under 8.
- x-table: today 8 of 10 scenes at min 4.5 or below; recommended variant x200-x240 at 17, x100 at 17, x260 16.5;
  x140/x170/x300 unchanged in min, crossings equal or lower (x260 3 -> 1).
- Petri `p8sw`, recommended variant plus tie-break: `transition` `[[235,193],[235,855.3],[132,855.3],[132,1517.5],[180,1517.5]]`,
  `arcTP` `[[187.5,193],[187.5,241],[98,241],[98,1982.5],[180,1982.5]]` (screenshot px): corridors 34 sp = 17 canvas px
  apart, `arcTP` outer, 0 pair crossings. The scene keeps 5 crossings among its other edges, as `p8` does today.
- A gap that grows with the lane count was not prototyped; the fixed 16 already reaches the criterion here.

### 3.4 The cap (measured probe 5, temporary patch of `approachSideSwitch.ts:38` and `edgeUtils.ts:2578`, reverted)

Distribution + polylines + lanes, median of 6 warm runs, tie-break on (ms are vitest wall-clock, noisy):

| scene | cap 10 | cap 20 | cap 40 | edges through bodies, cap 10 -> 40 | crossings, cap 10 -> 40 |
|---|---|---|---|---|---|
| p12sw (12 nodes) | 0.32 | 1.2 | 1.3..1.7 | 2 -> 0 | 4 -> 7 (pair 1 -> 2 today, 1 -> 0 recommended) |
| grid10 | 4.8 | 3.2..3.6 | 2.8..3.8 | 0 -> 0 | 63 -> 63 |
| grid20 | 1.5..2.0 | 13.9..19.7 | 12.8..15.4 | 41 -> 0 | 305 -> 512 |
| mm30 (30 classes, 45 refs) | 1.0..1.3 | 0.6..0.9 | 57 | 27 -> 2 | 76 -> 128 |
| grid40 | 4.1..4.7 | 2.0..2.8 | 95..244 | 97 -> 2 | 1204 -> 1885 |

The render pass (`UnifiedEdge.tsx:471`, one `avoidNodeRects` per edge) is not in these numbers and would grow too.
A cost-bounded variant (only the edges of nodes with a detour) was not prototyped.

### 3.5 Existing tests against the recommended changes (measured, temporary patch, reverted)

Patch with nest + clamp-aware (unbounded) + tie-break, `npx vitest run src/components/editor-v2`: clean tree 1 red
(`dataManagerPicker.test.ts`, the token test, red on the clean tree too); patched, 5 red at gaps 8, 12 and 16 alike:

- `edgeLanes.test.ts:182` «`expect(corridors).toEqual([494, 500, 506]);`» -> `[506, 500, 494]`. The three Z's of that
  test cross twice in the pinned order and 0 times nested; the test's subject is the clamp, the order is incidental.
- `approachSideSwitch.test.ts:135` and `nodeLocalSwap.test.ts:172` pin grid40 at exactly 1204 -> 1193/1186/1170.
- `nodeLocalSwap.test.ts:166` grid10 `<= 63` -> 67/65/65 unbounded; the ≤ 9 px bound gives 62 in the prototype (to be
  confirmed in real code).
- `edgeLanes.test.ts:190-198` (gaps below `LANE_MIN_GAP` in the clamped scene) still passes: there the bounds are
  infeasible and the clamp stays.

`LANE_MIN_GAP` consumers (grep `src`, excluding `_tmp_`): `edgeLanes.ts` and `edgeLanes.test.ts:19,43,107,109,161` only.

## 4. Recommended design and file list (Phase 2)

1. `frontend/src/components/editor-v2/utils/edgeLanes.ts`: `LANE_MIN_GAP = 16` (step 17); `LaneSegment` gains two
   optional fields, the turn direction at each end (rule 11: optional only); nesting pass after the sort at `:263`;
   clamp-aware ladder translation bounded at 9 px, today's clamp otherwise.
2. `frontend/src/components/editor-v2/utils/handlePosition.ts`: depth tie-break in `byGeometry` for band-0 equal keys.
3. Tests: `edgeLanes.test.ts` (new: Petri corridors ≥ 16 apart, `arcTP` outer, nested Z order; value at `:182`),
   `handlePosition.test.ts` or `approachSideSwitch.test.ts` (new: 0 crossings `transition`/`arcTP` in `p8sw` and `p8`),
   `approachSideSwitch.test.ts:135` and `nodeLocalSwap.test.ts:172` (grid40 value, measured in Phase 2).

Five files; rule 19 does not trip. No sync, D-layer or §3.2 file.

## 5. Risks

- Gap 16 widens what counts as one corridor (`conflicts`, `edgeLanes.ts:214`) and the clearance from fixed approach
  runs: grid20 +1 crossing; automaton one pair at 16 px.
- The nesting pass is a set of adjacent swaps, not a full order: with contradictory votes it keeps today's order.
- The tie-break touches the side order, which the lanes, KN and the swap read; measured only on these 24 scenes.
- Fixture geometry of the right column is invented; the left column is the screenshot.

## 6. Acceptance tests

1. `p8sw` and `p8`: `transition` and `arcTP` vertical corridors ≥ `LANE_MIN_GAP` apart, 0 crossings between them,
   `arcTP` at the lower x.
2. img1, img2, automaton, statemachine, petri, ass, ass2, ass3, x-table: crossings not above today.
3. grid10 ≤ 63; grid40 ≤ 1204 (pinned to the Phase 2 value).
4. `edgeLanes.test.ts` other cases unchanged; `:182` value as listed by the GO.

## 7. Questions

1. Gap: 16 (corridors 17 px apart) or 12 (13 px)? Recommended: 16; 12 is the fallback if the canvas reads too loose.
2. May `edgeLanes.test.ts:182`, `approachSideSwitch.test.ts:135` and `nodeLocalSwap.test.ts:172` take the new values
   (`[506, 500, 494]`, grid40 as measured in Phase 2)? Recommended: yes, the GO lists them.
3. The cap: leave it at 10 in this lane and open a separate lane for a cost-bounded avoidance above it? Recommended:
   yes, raising it costs up to 240 ms per pass on grid40 and adds crossings.
4. Include the `handlePosition.ts` tie-break in this lane (it is what fixes (2)), although the prompt named only lanes
   and the cap? Recommended: yes, two files, outside §3.2.
