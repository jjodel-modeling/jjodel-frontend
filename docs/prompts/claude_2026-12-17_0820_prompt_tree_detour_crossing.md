# then/else still cross on gcd2: the tree detour column ignores edges (item 5)

Prompt-ID: P-2026-12-17-0820
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge routing; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-17, Phase 2 P1+P2+P2N 79225980e (gcd2 then/else 0 crossings after Auto layout; If dogleg side moved, dogleg stays)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-17 08:16 («ok alle raccomandazioni», question 3 of the 03:48 summary).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-treedetour`, branch `tree-detour`, cut from `alfonso-frontend-jjtl` at `e7d62ca87` plus the commit that adds
this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: `portDistribution.ts` and `useJjomSync.ts` are not to be
touched; if the fix needs them, stop and say so.

## COSA

After S1 (P-2026-12-15-1032, merge `fa65aa360`) `then` and `else` of If on Alfonso's project no longer run stacked (16.5 px apart),
but they still cross each other twice. The S1 lane traced it to item 5 of `docs/discovery/discovery_2026-12-15_stacked_edges.md`:
the detour column chosen to route an edge around an inheritance tree branch (`edgeUtils.ts` about 1538) ignores the other edges,
and it is also the root of the If dogleg. Goal: on gcd2 after Auto layout `then` and `else` do not cross, the If dogleg goes, and
no routing count rises on any scene.

## DOVE

Read first: `CLAUDE.md`, `docs/PROTOCOL.md`, the stacked-edges report and its S1 log entry, the edge-labels report
`docs/discovery/discovery_2026-12-17_edge_labels.md` (probe and scenes). Likely files: `frontend/src/components/editor-v2/utils/edgeUtils.ts`
(tree detour about 1538), `edgeLanes.ts` (tree ladder after S1), their tests.

## COME

Phase 1 (read-only on product code; probes and temporary tests allowed, removed before the commit): scenes Alfonso's project
`~/.jjodel-lanes/fixtures/alfonso_tiny_gcd2.jjodel` (primary; stored and after toolbar Auto layout twice), tiny, tinyExpr,
tinyStmt, tiny2ebnf, fsm, petri, plus the offline grids of the stacked-edges lane; reuse its probe. Baseline on the trunk tip,
three runs on tiny2ebnf and fsm (they vary between runs on the trunk). Name the code lines that make then/else cross; prototype the
fix (detour column chosen with the other edges' segments as occupants, or the column side chosen by crossing count); measure.
Report `docs/discovery/discovery_2026-12-17_tree_detour.md` (objective, files read with paths, findings, measures, risks, questions
each with a Recommended answer); commit it alone with the trailers; final line `Outcome: hard-stop`.

Phase 2 (only after the chat's GO): the slice the GO names, tests red on trunk and green after; acceptance: gcd2 then/else
crossings 0 after Auto layout (both runs identical), x, xT, col, near, graze not higher on any scene and state (three runs where
the trunk varies), label counts not higher, drag p50 within 10%. Typecheck, build, full vitest (reds compared against trunk, rerun
alone at load < 20), commit with the trailers, inbox log entry `docs/log-inbox/tree-detour.md`, Status line `eseguito ...`; final
line `Outcome: hard-stop`.

Rules: probes and the full suite only at 1-min load < 20, in the foreground; one vite on a lane port, stopped before the end; no
background task left running at a hard stop. Out of scope: labels, slot spacing (item 1b), S3, S4, fix B, derived IR notations.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-15_stacked_edges.md` (item 5), commit `13bc699b9` (S1), `docs/decisions.md` R-VP-61.
