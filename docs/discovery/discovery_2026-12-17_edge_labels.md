# Discovery 2026-12-17 — edge labels: name labels on the wrong edge, end labels piled up

- Prompt-ID: P-2026-12-17-0100 (Phase 1, read-only), prompt `docs/prompts/claude_2026-12-17_0100_prompt_edge_labels.md`
- Sessions: ebe76c26-69c2-4f94-a15f-8debfb7594fb (baseline, causes, prototypes; context ceiling),
  149e74ff-5af1-4d6f-a302-a31f0a3fb75d (lane `session.txt`; report)
- Tree: `~/jjodel-w-edgelabels`, branch `edge-labels`, HEAD 88162d99a; executor model Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Measures were taken on HEAD 88162d99a (tag `base`)
  and on HEAD plus the uncommitted prototype diff (tags `pB`, `pP`, `pBP`..`pBP3`), saved as
  `~/.jjodel-lanes/P-2026-12-17-0100/prototype-full.diff` with the new helper in `edgeLabelPlacement.final.ts` (same
  directory), reverted before this commit (`git status` clean at report time).

## 1. Hypotheses under test

| # | Hypothesis (from the prompt and discovery 0952 / 1032) | Verdict |
|---|---|---|
| H1 | Name labels land on the wrong edge because ELK edge labels are attributed to the nearest drawn path (EditorV2.tsx ~4550-4563) | **partly**: the distance attribution explains why a second Auto layout differs from the first; it does not draw any label. The wrong-edge reading comes from the label anchor in UnifiedEdge (F1, F2) |
| H2 | End labels pile up because the only separation is the 11 px staircase (EditorV2.tsx ~1572); nothing checks a label against labels, nodes or edges | **holds** (F3, F4) |
| H3 | Fix B (labels carry edge id and end) removes the misattribution without touching routing | **partly**: Auto layout becomes stable (cold == warm on every scene) but its output moves against trunk on 4 of 7 scenes (F5) |
| H4 | A collision-checked, deterministic placement of end and name labels brings misattributed and labLab to 0 on gcd2 and lowers labNode / labEdge without changing routing | **partly**: gcd2 mis 0, labLab 0, labEdge 0 after Auto layout; labNode 0 -> 1 on gcd2 cold and fsm; fsm mis rises 6 -> 8; routing identical on gcd2 (F6) |

## 2. Goal

Name both defects on Alfonso's project (`~/.jjodel-lanes/fixtures/alfonso_tiny_gcd2.jjodel`, metamodel tab) and on the
audit scenes (tiny, tinyExpr, tinyStmt, tiny2ebnf, fsm, petri), find the code that decides each label's position,
prototype fix B and a collision-checked placement, measure them alone and together.

## 3. Files read (windows, HEAD 88162d99a)

- `frontend/src/components/editor-v2/EditorV2.tsx` lines 178, 1555-1574, 4521-4568 (blob 34fd9480b2e93f3bfe80f94bd36ac8875e36b424)
- `frontend/src/components/editor-v2/edges/UnifiedEdge.tsx` lines 74-75, 664-742, 1320-1400 (blob a7456394ae334a325eabc631cc31cba41fd0c2f0)
- `frontend/src/components/editor-v2/utils/edgeUtils.ts` lines 1002-1028, 1078-1129, 1978-2014 (blob b2fad9ca671abf759079da331c0d85e4bc2fd398)
- `frontend/src/components/editor-v2/utils/edgeLanes.ts` lines 594-683 (blob e1b167de61c4f4d6805f6db1142ab56082e4a2b1)
- `docs/discovery/discovery_2026-12-15_stacked_edges.md`, `docs/discovery/discovery_2026-12-14_autolayout_slot_dependency.md`,
  `docs/log-inbox/stacked-edges.md`, `docs/decisions.md` R-VP-61

## 4. Method

Page probe `frontend/scripts/probe/_tmp_edge_labels.ts` (gitignored, vite on lane port 3097, stopped), measures of
P-2026-12-15-1032 (x, xT, col, near, graze16, labLab, labNode, labEdge, labTree) plus two new ones:

- `mis` (misattributed): a label whose box is nearer (by more than 1 px) to a foreign non-tree edge than to its own.
- `amb`: a foreign edge within 1 px of, or nearer than, the label's own (box-to-polyline distance).

The owner of each label is read from the React fiber of the label div (edge id + end), so the probe does not depend on
any attribution heuristic. States per scene: `stored` (gcd2 only, positions as saved), `cold` (first toolbar Auto
layout), `warm` (second Auto layout), `drag` (a node dragged, frame p50).

Metric caveat: the `base`, `pB`, `pP` page runs printed a centre-distance `mis`/`amb`; the box metric above was
recomputed offline for `base`, `pP`, `pBP` by `_tmp_el_an.mjs` over the saved snapshots; `pBP2`/`pBP3` measured it in
page. Tables below mark which metric each column carries.

Prototypes (all reverted):

- **pB, fix B**: `data-edge-id` / `data-edge-end` on the four label divs (UnifiedEdge.tsx 1325, 1355, 1369, 1386);
  `handleAutoLayout` reads them before the nearest-path search (fallback kept).
- **pP, placement** (v1; v3 in `pBP3`): a registry-driven global placement in UnifiedEdge (same pattern as crossings:
  computed once per edgePathsVersion + request revision + node-rect signature, read per edge), in a new pure helper
  `utils/edgeLabelPlacement.ts` (name checked: `command grep -rl edgeLabelPlacement frontend/src` exit 1; positive
  control `computeCardinalityAnchor` through the same command, exit 0, 3 files). Candidates: cardinality depth
  0/11/22/33/44 px on both sides (via `computeCardinalityAnchor`'s `mirror`); name label beside (not centred on) every
  segment, 7 slides of 20 px, both sides. First candidate free of nodes, of placed labels (2 px), of foreign lines
  (1.5 px) and nearest to its own line by 2 px wins; none free -> fewest conflicts. Sizes estimated from text (card
  6+4.5n x 12, role 21+5.6n x 18). Accessor `getEdgePathRegistry` added in `edgeUtils.ts`.

## 5. Findings

### F1 — name label: centred box, 8 px nudge (measured on base, read)

`frontend/src/components/editor-v2/edges/UnifiedEdge.tsx:690`:
`return computeLabelAnchor(spreadPath, roleArcShift);` (midpoint of the longest segment), then `:707`:
`return { x: (sign === 0 ? 1 : sign) * ROLE_LINE_GAP_PX, y: 0 };` with `:74` `const ROLE_LINE_GAP_PX = 8;`, applied to a
box centred on the point, `:1329`:
`transform: \`translate(-50%, -50%) translate(${labelPos.x + labelOffset.x}px, ${labelPos.y + labelOffset.y}px)\`,`.

A label about 40 px wide on a vertical segment, shifted 8 px, still covers its own line and reaches 12 px past it. On
gcd2 warm, If.else (path 577,516 577,390 500,390 500,294) has its label at 565-605 x 433-451; If.then (vertical at
x 594) at 581-622 x 419-437. Both boxes straddle x=577 and x=594, so both read as the outer edge. This is the
If/then/else defect of the screenshot.

### F2 — the ELK attribution does not draw labels (read, measured)

`frontend/src/components/editor-v2/EditorV2.tsx:4555-4558`:
`for (const { id, pts } of sameText.length ? sameText : paths) {` ... `if (!best || d < best.d) best = { id, d, atStart: i < pts.length / 2 };`
then `:4566` `list.push({ kind, text, width: el.offsetWidth, height: el.offsetHeight });`. The result only feeds the
label sizes given to ELK, which move nodes; the router draws the edges and UnifiedEdge places the labels (R-VP-61). So
the distance attribution explains run 1 != run 2 (base: 4 gcd2 nodes and 6 petri nodes move between cold and warm), not
the wrong edge of F1. A centre label with a unique text is attributed by text (`sameText`), so the misattribution there
can only hit end labels and duplicate names.

### F3 — end labels: the 11 px staircase is the only separation (read, measured)

`EditorV2.tsx:1572`: `ids.forEach((id, i) => cardShift.set(id, i * CARD_STAGGER_STEP));` with `:178`
`const CARD_STAGGER_STEP = 11;`, groups keyed by target node and side (`:1563`), ordered by handle index (`:1570-1571`).
Nothing compares a label with another label, a node or an edge.

### F4 — end labels: side = opposite to the approach (read, measured)

`frontend/src/components/editor-v2/utils/edgeUtils.ts:1114`: `const side = from === 0 ? fallback : -from;` (line
`:1111-1112`: «si sceglie il fianco **opposto** a quello da cui arriva»). On gcd2 warm, Stmt bottom side: arrows at
x 472 / 500 / 528. Block.stmts `0..*` arrives from the right, so it goes left of 528, at depth 22 (third in the
staircase): box 502.5-524 x 324-336, nearer to the 500 line than to its own: the `0..*` beside the middle arrow.
On Stmt's left side the Program/While `0..*` and `1` overlap at 383,271 (centres 11.4 px apart).

### F5 — fix B alone: stable but not trunk-identical (measured, pB)

With fix B, node positions cold == warm on every scene. Against trunk the Auto layout output moves: gcd2 13 nodes (row
shifts 0/-16 px, routing counts unchanged), tiny 5 nodes (x 0 -> 2, xT 5 -> 7), tinyStmt 4 nodes (counts unchanged),
petri warm (x 5, xT 0 -> x 4, xT 3). Cause: the labels now reach ELK attached to their own edge (F2, `:4566`), so ELK's
input differs. Label counts barely change with fix B alone (gcd2 warm labLab 3, labEdge 5): it is a stability fix,
not a placement fix. The acceptance «routing identical to trunk» cannot hold with fix B; «cold == warm» does.

### F6 — placement (v3) with and without fix B (measured, pP / pBP3)

After pBP3 on gcd2 warm: Stmt cardinalities `1` at 460 (left of 472), `1` at 488 (left of 500), `0..*` at 532-553
(right of 528), all depth 0; If.else label on its horizontal (505-545 x 365-383), If.then right of 594. gcd2 after
Auto layout: labLab 0, labEdge 0, mis 0, both runs identical. Residuals are places with no free candidate: petri (four
parallel verticals 28 px apart under PetriNet, 48 px labels), fsm (3 nodes, 10 edges); gcd2 labNode 1 is role `left`
(BinaryExpr.left -> Expr) over VarRef. The offline replay `_tmp_el_offline.ts` gives the same boxes as the page.

Placement alone does not change the router: gcd2 routing is identical to base in all four states. It can still move an
Auto layout through F2 (the labels it moves are re-attributed): tiny cold under pP x 2, xT 7 against base 0 / 5 (warm
back to 0 / 5); petri warm under pP equals base cold (base petri itself moves between cold and warm).

### F7 — cost (measured)

Drag p50 16.7 ms on every scene and configuration, base included: the probe is frame-capped at 60 Hz and does not
resolve a change below one frame. Cold settle within run noise (gcd2 472 ms base, 536 pBP3; tiny2ebnf 555 / 602).

### F8 — fsm is not reproducible on trunk (measured)

Three flags-off runs on base gave labLab 6 / 10 / 5 on fsm; three paths' lane jogs move between runs (SER_32/34/39).
fsm numbers below are one run each and are not comparable at ±4.

## 6. Measures

Label counts (labLab / labNode / labEdge / labTree), page; `mis`/`amb` box metric unless marked (c) = centre metric.

| scene | state | base | base mis/amb | pB | pP | pBP3 | pBP3 mis/amb |
|---|---|---|---|---|---|---|---|
| gcd2 | stored | 1/1/5/0 | 3/7 | 1/1/5/0 | 0/0/0/0 | 1/0/0/0 | 0/1 |
| gcd2 | cold | 2/0/5/1 | 4/8 | 3/0/5/1 | 0/1/0/0 | 0/1/0/0 | 0/1 |
| gcd2 | warm | 3/1/5/1 | 4/8 | 3/0/5/1 | 0/1/0/0 | 0/1/0/0 | 0/1 |
| gcd2 | drag | 2/0/5/0 | 3/6 (c) | 2/0/5/0 | 0/0/0/0 | 0/0/0/1 | 0/1 |
| tiny | warm | 2/1/0/2 | 1/7 | 1/1/0/3 | 0/0/0/0 | 0/0/0/0 | 0/5 |
| tinyExpr | warm | 1/0/0/0 | 0/1 | 1/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0 |
| tinyStmt | warm | 0/1/1/0 | 0/2 | 0/1/1/0 | 0/0/0/0 | 0/0/0/0 | 0/0 |
| tiny2ebnf | warm | 1/1/4/2 | 4/7 | 1/1/4/1 | 1/0/1/0 | 1/0/1/0 | 1/1 |
| fsm | warm | 6/0/17/0 | 6/16 | 6/0/17/0 | 0/1/7/0 | 0/1/7/0 | 8/9 |
| petri | warm | 1/1/6/0 | 2/7 | 1/1/4/1 | 0/0/0/1 | 0/0/1/0 | 1/1 |

Routing (x / xT / col / near / graze16), warm unless named:

| scene | base | pB | pP | pBP3 |
|---|---|---|---|---|
| gcd2 stored | 4/9/0/0/4 | same | same | same |
| gcd2 warm | 5/12/0/0/5 | same | same | same |
| tiny cold | 0/5/0/0/3 | 2/7/0/0/3 | 2/7/0/0/3 | 2/7/0/0/3 |
| tiny warm | 0/5/0/0/3 | 2/7/0/0/3 | 0/5/0/0/3 | 2/7/0/0/3 |
| tinyExpr | 1/3/0/0/0 | same | same | same |
| tinyStmt | 0/3/0/0/0 | same | same | same |
| tiny2ebnf | 1/7/0/0/2 | 1/7/0/0/2 | 1/7/0/0/3 | 1/7/0/0/3 |
| fsm | 0/0/0/0/0 | same | same | same |
| petri cold / warm | 4/3/0/0/1 / 5/0/0/0/0 | 4/3/0/0/1 / same as cold | same as pB | same as pB |

Raw: `~/.jjodel-lanes/P-2026-12-17-0100/<tag>_probe.json`, `<tag>_<scene>_<state>.json/.png`, `<tag>_detail.txt`.
tiny2ebnf graze16 2 -> 3 under placement is the same route at the 16 px threshold counted once more; x, xT unchanged.

## 7. Dependencies and risks

1. Fix B moves Auto layout output against trunk on gcd2, tiny, tinyStmt, petri (F5): any pinned layout count or test
   fixture built on the trunk layout of those scenes must be re-measured.
2. Placement estimates label sizes from the text. A measured-size registry (ResizeObserver or a one-shot measure) is
   the Phase 2 upgrade; a custom font or an authored label style (IR halo) can make the estimate wrong.
3. A change of label text alone does not bump the edge-path version, so the global placement would not recompute; the
   key needs a label-text signature.
4. The registry is module-level, shared across canvases; the prototype filters it by node ids. Two open tabs on the
   same model would share it.
5. Left out of the prototype: IR end labels and roles (R-VP-23, slice E), arcs, self loops, ELK centre labels
   (`elkCenterLabel`, `UnifiedEdge.tsx:688`): they keep today's position.
6. The staircase (`cardShift`, F3) becomes dead for placed edges.
7. Placement can still move an Auto layout through F2 while fix B is absent (tiny cold, F6).
8. labNode rises 0 -> 1 on gcd2 cold and fsm; fsm mis rises 6 -> 8 (one run each, F8). The prompt's acceptance
   «labNode not higher on any scene» is not met by pBP3 as is.

## 8. Questions

1. GO for slice L1 = placement (name + cardinality labels; new pure helper `edgeLabelPlacement.ts`, UnifiedEdge, an
   accessor in edgeUtils)? Recommended: yes; it meets mis 0 / labLab 0 / labEdge 0 on gcd2 with routing identical.
2. Fix B as slice L2, accepting that Auto layout output moves on gcd2 / tiny / tinyStmt / petri and relaxing «routing
   identical to trunk» to «cold == warm»? Recommended: yes, after L1, with the pinned counts re-measured.
3. Scope: `edgeUtils.ts` (accessor `getEdgePathRegistry`) is outside the prompt's likely files: accept? Recommended: yes.
4. The staircase in `applyDistribution` (EditorV2.tsx 1557-1573) goes dead for placed edges: keep it with
   `// TODO: cleanup`? Recommended: keep (rule 9).
5. labNode 1 on gcd2 (`left` over VarRef) and fsm: extend the candidate set (more slides, depth beyond 44 px) in L1, or
   accept the residual? Recommended: extend in L1 and re-measure; accept only if no candidate is free.
6. Label sizes: measured registry in L1 or estimate now, measure later? Recommended: measure in L1 (risk 2 is a
   correctness risk on IR-styled labels).

```findings
{"id":"P-2026-12-17-0100#F1","hypothesis":"name labels read as the wrong edge because the centred box nudged 8 px covers its own line and the neighbour","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/edges/UnifiedEdge.tsx","blob":"a7456394ae334a325eabc631cc31cba41fd0c2f0","lines":"707"}],"depends_on":[{"path":"frontend/src/components/editor-v2/edges/UnifiedEdge.tsx","blob":"a7456394ae334a325eabc631cc31cba41fd0c2f0"},{"path":"frontend/src/components/editor-v2/utils/edgeUtils.ts","blob":"b2fad9ca671abf759079da331c0d85e4bc2fd398"}],"quote":"return { x: (sign === 0 ? 1 : sign) * ROLE_LINE_GAP_PX, y: 0 };"}
{"id":"P-2026-12-17-0100#F2","hypothesis":"the ELK nearest-path label attribution places drawn labels on the wrong edge","outcome":"partly","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"34fd9480b2e93f3bfe80f94bd36ac8875e36b424","lines":"4566"}],"depends_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"34fd9480b2e93f3bfe80f94bd36ac8875e36b424"},{"path":"frontend/src/components/editor-v2/edges/UnifiedEdge.tsx","blob":"a7456394ae334a325eabc631cc31cba41fd0c2f0"}],"quote":"list.push({ kind, text, width: el.offsetWidth, height: el.offsetHeight });"}
{"id":"P-2026-12-17-0100#F3","hypothesis":"end labels on one target side are separated only by the 11 px staircase","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"34fd9480b2e93f3bfe80f94bd36ac8875e36b424","lines":"1572"}],"depends_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"34fd9480b2e93f3bfe80f94bd36ac8875e36b424"}],"quote":"ids.forEach((id, i) => cardShift.set(id, i * CARD_STAGGER_STEP));"}
{"id":"P-2026-12-17-0100#F4","hypothesis":"an end label goes on the side opposite to the approach, which puts Block.stmts 0..* beside the neighbouring arrow","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/utils/edgeUtils.ts","blob":"b2fad9ca671abf759079da331c0d85e4bc2fd398","lines":"1114"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/edgeUtils.ts","blob":"b2fad9ca671abf759079da331c0d85e4bc2fd398"},{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"34fd9480b2e93f3bfe80f94bd36ac8875e36b424"}],"quote":"const side = from === 0 ? fallback : -from;"}
{"id":"P-2026-12-17-0100#F5","hypothesis":"fix B (labels carry edge id and end) leaves the Auto layout output identical to trunk","outcome":"falsified","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"34fd9480b2e93f3bfe80f94bd36ac8875e36b424","lines":"4555"}],"depends_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"34fd9480b2e93f3bfe80f94bd36ac8875e36b424"},{"path":"frontend/src/components/editor-v2/utils/elkLayout.ts","blob":"400dbd7bffb70ef24b6ca76ca5be8009ad51da57"}],"quote":"for (const { id, pts } of sameText.length ? sameText : paths) {"}
```
