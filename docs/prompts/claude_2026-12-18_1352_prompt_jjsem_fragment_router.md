# Prompt for Claude Code: JjSem fragments, orthogonal layout as a pure module

Prompt-ID: P-2026-12-18-1352
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-18 · lane object-layer · f3d75ea84 · open point for Alfonso: an arc back from a side column (While) enters its target from below, not round on the left, where going round would cross (R-OPS-86)
Lane: full (single phase: discovery P-2026-12-17-2347, slice B2)
Front: object-layer
Depends: R-OPS-73..76, P-2026-12-17-2347 (sections 6 and 8)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-18 13:48 («decidi tu», on the chat's proposal of 11:35, with merge and push when the checks are green). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragroute`, branch `jjsem-fragment-router`, cut from the trunk commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-18-1352 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Ports 3000, 3001, 3003 are Alfonso's. Time limit 120 minutes. Commit after each green step, so that a context ceiling loses nothing. Commit subjects at most 72 characters without the `(P-...)` suffix. The Status line is flipped by editing it in the prompt file. In a handoff the headings are bare and exact (`## Decisions taken`, nothing after), `Base:` is a full sha, `handoff.diff` is exactly `git diff --binary <Base>`.

## COSA

The layout that the new drawing of the fragments needs, as a pure module with its tests, not wired to the view: the next lane (the new nodes and the edit bar) wires it. The view of today does not change by a pixel.

Design: `docs/design/jjsem-fragments-visual/` (render the pages with playwright). Input, generic: nodes with a size and a kind (initial, action or evaluation, part, connector, final, ghost), arcs with the lines of their label split into guard and effects, a text measure. Output: boxes, orthogonal polylines, label boxes, the size of the card.

## COME

1. A new file `frontend/src/codegen/textual/ui/opsemFragRoute.ts`. Dagre, already there, may give ranks and order; no new dependency. Deterministic: same input, same output, whatever the order of the input arrays.
2. The main flow on one vertical axis from the initial to the final. Arcs of horizontal and vertical segments with few bends; an arc back goes round on the left, outside the nodes; arcs into the final merge at its sides. The connector is a small circle on the path.
3. Labels beside their own segment, guard over the line and effects under it on a horizontal segment, never on a line, a node or another label; the card grows when there is no room. A long label wraps at ` & ` and `, `.
4. Wide cases are told: For laid out left to right as in `main.html` when that is narrower or clearer by a rule you state and measure, not by the name of the class.
5. The quality is a function too: crossings, bends, lines through nodes, labels on lines or nodes, size, exported for the tests and the next lane.

## Acceptance

The seven fragments of Pascal-0 in the new syntax, written by hand as inputs in a test from R-OPS-73..76 and `main.html`: zero crossings, zero lines through nodes, zero labels on lines, nodes or labels, at most 4 bends an arc, no card wider than 900 px. Then the tiny family translated the same way where it has a written fragment form, and stress inputs (8 arcs out of a node, two loops back, 120 character guards, an isolated node, a ghost): no overlap, crossings reported. A property test on random small graphs: determinism, orthogonality, no line through a node. Two mutations red then reverted.

A dev-only page or script that renders the outputs to SVG for the eye, under `frontend/scripts/`, and crops `docs/discovery/crops/jjsem_fragment_router_*.png` (at most 1600 px wide) of the seven fragments beside `main.html`. `src/codegen/textual/ui` tests, typecheck, build, `check:docs`, `check:scripts`. Known reds: 5 of `requiredRepeats`, `dcnToEsm`, `cascade`, `check:docs` Check B; timeouts under load count as green when the file passes alone.

Files: the new module, its tests, the script. Nothing else of `src`. Decision rows from the first free R-OPS number, header `(2026-12-18, provisional, unattended, evidence: measured, verified: <agent|none|probe>, reversible: trunk).`; log entry in `docs/log-inbox/object-layer.md`, Status flip.
