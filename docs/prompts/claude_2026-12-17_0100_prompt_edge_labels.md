# Edge labels: end labels piled up, name labels attached to the wrong edge (S2 + fix B)

Prompt-ID: P-2026-12-17-0100
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge routing labels; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-17, Phase 2 L1 6bc6a71dd (fix B parked)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-16 21:44 (screenshot of If/then/else on Stmt after the S1 merge fa65aa360) and 21:47 («do it around 1h00 in /lane auto and proceed until the end»).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-edgelabels`, branch `edge-labels`, cut from `alfonso-frontend-jjtl` at the trunk tip of the launch plus the
commit that adds this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: `portDistribution.ts` and `useJjomSync.ts`
are not to be touched; if the fix needs them, stop and say so.

## COSA

Two label defects remain on Alfonso's project after slice S1 of P-2026-12-15-1032 (report
`docs/discovery/discovery_2026-12-15_stacked_edges.md`, items 3 and S2; discovery P-2026-12-14-0952, cause 1, fix B):

1. Name labels land on the wrong edge. On gcd2, metamodel tab, If has `then` and `else` (both `1`, both to Stmt). After Auto
   layout the two edges are nested L shapes about 18 px apart; both names are drawn beside the outer vertical (x about 185), so
   `else` reads as the outer edge. Discovery 0952 found that ELK edge labels are attributed to the nearest drawn path
   (EditorV2.tsx about 4550-4563), which also makes a second Auto layout differ from the first. Fix B: labels carry their edge
   id and end (data-edge-id / data-edge-end or equivalent), so attribution never goes by distance.
2. End labels pile up. Under Stmt the multiplicities `1`, `1` and `0..*` form one cluster; the `0..*` belongs to `Block.stmts`
   (arriving at the third arrow) but sits beside the middle arrow. The only separation today is an 11 px staircase
   (EditorV2.tsx about 1572); nothing checks a label against other labels, nodes or edges. fsm is the worst scene
   (labLab 10, labEdge 18 at baseline).

Goal: every name label and end label sits on, and next to, its own edge; no label on another label; label-on-node and
label-on-edge counts fall; nothing in the routing changes (x, xT, col, near, graze identical to trunk on every scene).

## DOVE

Read first: `CLAUDE.md`, `docs/PROTOCOL.md`, the two discovery reports above, the S1 log entry (`docs/log-inbox/stacked-edges.md`).
Likely files: `frontend/src/components/editor-v2/EditorV2.tsx` (ELK label attribution about 4550-4563; end-label staircase about
1572), `frontend/src/components/editor-v2/edges/UnifiedEdge.tsx` (end labels about 1356/1371/1388, label anchor `spreadPath`
about 690), `frontend/src/components/editor-v2/utils/elkLayout.ts` (elkRouteStore about 845) and their tests. A new pure helper
for label placement is fine (check the name with a global grep first).

## COME

Phase 1 (discovery, read-only on product code; probes and temporary tests allowed, removed before the commit):
1. Scenes: Alfonso's project `~/.jjodel-lanes/fixtures/alfonso_tiny_gcd2.jjodel` (primary; stored positions and after toolbar Auto
   layout, twice), tiny, tinyExpr, tinyStmt, tiny2ebnf, fsm, petri; reuse the probe and measures of P-2026-12-15-1032
   (labLab, labNode, labEdge, labTree, plus a new count: labels nearer to another edge than to their own, «misattributed»).
   Baseline on the trunk tip.
2. Confirm both causes on gcd2 with the If/then/else case and the Stmt cluster, naming the code lines.
3. Prototype fix B and a collision-checked placement of end labels (candidate positions along the last segment and on either
   side; first free one wins; deterministic). Measure both, alone and together.
4. Write `docs/discovery/discovery_2026-12-17_edge_labels.md` (objective, files read with paths, findings, measures before and
   after, risks, questions with a Recommended answer each). Commit the report alone with the trailers. Hard stop:
   final line `Outcome: hard-stop`.

Phase 2 (only after the chat's GO): implement the slices the GO names, with tests that are red on the trunk and green after;
acceptance: misattributed 0 and labLab 0 on gcd2 after Auto layout (both runs identical), labNode and labEdge not higher on any
scene, routing measures identical to the trunk, drag p50 within 10%. Typecheck, build, full vitest (reds compared against the
trunk, rerun alone at load < 20), commit with the trailers, inbox log entry `docs/log-inbox/edge-labels.md`, Status line
`eseguito ...`; final line `Outcome: hard-stop`.

Rules: probes and the full suite only at 1-min load < 20, in the foreground; one vite on a lane port, stopped before the end;
no background task left running at a hard stop (the lane must exit). Out of scope: routing, slot spacing (item 1b), S3, S4,
derived IR notations, label halo/background.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-15_stacked_edges.md`, `docs/discovery/discovery_2026-12-14_autolayout_slot_dependency.md`,
`docs/decisions.md` R-VP-61, commits 13bc699b9 (S1) and fa65aa360 (merge).
