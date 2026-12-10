# Discovery: the edge labels of the JjSem Model view, measured (P-2026-12-10-2350)

Prompt-ID: P-2026-12-10-2350 · prompt `docs/prompts/claude_2026-12-10_2350_prompt_jjsem_model_labels.md` ·
session 5134d2ff-e608-47f2-9779-c07a75a2175e · tree `jjodel-w-jjsemlabels`, branch `jjsem-model-labels`, measured
before on HEAD `4f2a848a0` (view as of `cc4d98b38`) and after on the fix `3b645b8f4` · executor: Claude Opus 5.5.
Hypotheses with evidence; every number below was measured in the probe, not read.

## 0. Answer in brief

- **Defect 1** (`a := a - b` cut at the left): not H1. The text is narrower than the box dagre reserved (6.6 px a
  character against 7). The cause is Fit: never below 1, it centred a 584 px graph in a 548 px canvas
  (`translate(-18.125 16) scale(1)`) and in a 452 px one (`translate(-65.625 16)`), where the label starts at
  x = -42.6 px. Fixed by capping Fit by the width without the floor of 1.
- **Defects 2 and 3** (label over a line): H2 holds. All 9 labels were crossed by their own edge (`labelpos: 'c'`),
  and `!!(a == b)` was also crossed by the `a1→w` path. H3 holds in part: the quadratic smoothing used dagre's
  points as control points only, so the curve left the routed corridor at the bends.
- **After the fix**: at both widths every label is inside the visible SVG, no label meets another label or a node, and
  no edge path, sampled every 2 px, passes through a label box.
- **R-OPS-21**: `w→done` reads `a == b`; `w→i` keeps `!(a == b)`.

## 1. Goal and method

Measure the label geometry of the Model view of `tiny2.opsem` on `gcd2` before changing anything, then the same
measures after the fix. Probe `frontend/scripts/probe/_tmp_jjsem-model-labels.ts` (gitignored, derived from the
P-2026-12-10-2045 probe), port 3247, viewport 1700×1000 at DPR 2. The view panel is 710 px wide, the canvas 548 px.
A second measure narrows the viewport to 1230, which makes the panel 615 px and the canvas 452.5 px (the "600 px
column"). Each measure is taken after clicking Fit. For each `text.opsem-graph__label` the probe records:

- `getComputedTextLength()` against the reserved box (`max(len) * 7 + 10`, before only);
- `getBBox()` in world coordinates, tested against every other label bbox and every node `rect`;
- `getBoundingClientRect()` against the SVG rect;
- every `path.opsem-graph__line`, sampled with `getPointAtLength` every 2 px, tested for a point strictly inside the
  label bbox.

Logs: `~/.jjodel-lanes/P-2026-12-10-2350/probe-before.log`, `probe-after.log`.

Files read: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` and `.scss`, `frontend/src/model/opsem/opsemGraph.ts`,
`opsemCompile.ts` (`opsemDynInfix`, read only), `docs/decisions.md` R-OPS-13..20.

## 2. Before (`cc4d98b38` view), canvas 548 px and 452.5 px, after Fit

Font measured on the label: `11px "IBM Plex Mono"`, 6.6 px a character. Fit at 548 px gave `translate(-18.125 16)
scale(1)`; at 452.5 px it gave `translate(-65.625 16) scale(1)`.

| label | text w | box w | screen x @548 | screen x @452 | crossed by |
|---|---|---|---|---|---|
| `a := a - b` | 66 | 80 | 4.9 | **-42.6 (out)** | own |
| `b := b - a` | 66 | 80 | 252.9 | 205.4 | own |
| `!(a == b)` | 59.4 | 73 | 373.9 | 326.4 | own |
| `!!(a == b)` | 66 | 80 | 60.9 | 13.4 | own, `a := a - b` (the `a1→w` path) |
| `b < a` | 33 | 45 | 190.9 | 143.4 | own |
| `!(b < a)` | 52.8 | 66 | 490.7 | **443.2, w 52.8 (out)** | own |
| `next` ×3 | 26.4 | 38 | — | — | own, each |

There were no label–label and no label–node intersections at either width. Crops:
`docs/discovery/crops/jjsem_model_labels_before_reset.png` and `jjsem_model_labels_before_600.png`.

## 3. Hypotheses

- **H1, falsified (measured).** The rendered text is narrower than its box at every label: 66 against 80, down to
  26.4 against 38. The 7 px constant over-reserves. The box is now sized from the rendered width anyway
  (`measureLines`, `OpsemGraphView.tsx:69`): a hidden SVG with the label's own classes, so the italic writes and the
  stylesheet's font are the ones measured.
- **H2, holds (measured).** 9 of 9 labels are crossed by their own edge. This is the line through `b := |b - a` and
  `!!(a == b)` that Alfonso saw (defects 2 and 3).
- **H3, holds in part (measured).** `!!(a == b)` is the only label crossed by another edge, the `a1→w` curve. A
  quadratic path with dagre's inner points as control points does not pass through them. After the fix, the path
  goes through every point (Catmull-Rom, `pathOf`, `OpsemGraphView.tsx:195`).
- **Defect 1, a cause outside the three.** `fitTo` was `max(1, min(heightFit, widthFit))`. Any graph wider than the
  canvas at scale 1 was centred with a negative `tx`. Fixed by `max(ZOOM_MIN, min(widthFit, max(1, heightFit)))`
  (`OpsemGraphView.tsx:50`).

## 4. The fix (`3b645b8f4`)

1. Each label sits beside its edge, `labelpos: 'r'` (`OpsemGraphView.tsx:143`). A straight run through the label's
   point still enters the box when the edge is slanted, on whichever side the box is. So `place` lays out twice:
   - the first layout (`:152`) reads each edge's tangent at its label;
   - the second widens that label's `labeloffset` to `6 + |dx/dy| · h/2`.

   With the offset fixed at 6, `a == b` and `b < a` were still crossed by their own diagonal edge (measured,
   intermediate run).
2. Edge paths go through every dagre point (Catmull-Rom as cubic segments). The tangent at the label is the one the
   offset was computed from.
3. Labels are drawn in their own layer over every path (`opsem-graph__tag` groups, `:348`, keyed by `data-edge`). The
   halo is in `--color-bg-secondary`, the surface the view sits on (it was `--color-bg-primary`, 3 px; now 4 px).
4. Fit is capped by the width (above).
5. `place(graph, label)` keeps its signature (P-2026-12-10-2351 builds on it). What changed inside it: two dagre runs,
   and `labelpos`/`labeloffset` on labelled edges.
6. A label is no longer a child of its edge group. A probe that reads tspans under `.opsem-graph__edge--rule` must now
   read `.opsem-graph__tag--rule`.

## 5. After (`3b645b8f4`), same probe

| label | text w | screen x @548 | screen x @452 | inside | meets label/node | crossed by |
|---|---|---|---|---|---|---|
| `a := a - b` | 66 | 35.7 | 32.1 | yes / yes | none | none |
| `b := b - a` | 66 | 254.0 | 210.2 | yes / yes | none | none |
| `!(a == b)` | 59.4 | 354.2 | 292.0 | yes / yes | none | none |
| `a == b` | 39.6 | 100.3 | 84.8 | yes / yes | none | none |
| `b < a` | 33 | 194.0 | 161.3 | yes / yes | none | none |
| `!(b < a)` | 52.8 | 465.0 | 382.3 | yes / yes | none | none |
| `next` ×3 | 26.4 | 293.4, 166.6, 438.3 | 242.3, 138.9, 360.6 | yes / yes | none | none |

Fit gives scale 0.895 at 548 px and 0.730 at 452.5 px: the labels are about 9.8 px and 8 px on screen. The probe ends
ALL GREEN; the run goes from Reset (while #1) through mid-run (assign #1) to Terminated (done), with no page errors.
Crops: `jjsem_model_labels_after_reset.png`, `_after_mid.png`, `_after_terminated.png`, `_after_600.png`.

## 6. R-OPS-21 (measured in tests)

`opsemDropDoubleNegation` (`opsemGraph.ts:77`) drops `!!` at every depth and nothing else. `opsemGuardSource` prints
both branches through it (`opsemGraph.ts:87`). The gcd2 table in `opsemGraph.test.ts` now has `w→done` with residue
`a == b`. Mutation bench: the normaliser returning its argument turns 4 of 13 tests red.

## 7. Questions

1. At the 600 px column Fit now goes to 0.73, below the floor of 1 that P-2026-12-10-2045 set for readability. Keep
   it, or tighten the layout (`nodesep` 40) to win back scale?
2. The probe hit a pre-existing red outside this scope: `ebnfInverse.test.ts` seed 133 fails on the trunk tip
   `4f2a848a0` as well (measured in `~/jjodel-release`). It is filed as a ticket in the inbox entry.
