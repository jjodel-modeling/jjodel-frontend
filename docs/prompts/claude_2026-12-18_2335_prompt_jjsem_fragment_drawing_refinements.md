# Prompt for Claude Code: JjSem fragment drawing, last refinements

Prompt-ID: P-2026-12-18-2335
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-19 · lane object-layer · 6b324c884 · verifica visiva non applicabile (probe ALL GREEN, crops jjsem_fragment_drawing_*.png read by the lane; Alfonso not yet) · open: tiny4.opsem Program drawn vertical 5285 px wide with 4 defects under the budget
Lane: full (single phase: what is left of P-2026-12-18-1555)
Front: object-layer
Depends: P-2026-12-18-1555 (its handoff `~/.jjodel-lanes/P-2026-12-18-1555/handoff.md`), R-OPS-73..78, R-OPS-90..94
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-18 23:05 («si»: the new drawing is merged and pushed once the crops are right and the gates green). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragdraw`, branch `jjsem-fragment-drawing`, head `d4a567ed5` plus the commit of this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier: the repo default.

## Lane discipline

Every reply opens with `[P-2026-12-18-2335 · session <id>]`; the final message ends with `Outcome: done | hard-stop | question | blocked`. No subagents, no background tasks, no push, no merge. Long commands in the foreground. Never `git add .`. Read only what a step needs: the handoff, then the functions it names, never whole files above 400 lines. Commit after each step.

## COSA

1. **Time of a derived card.** The card of `If` of `tiny4.opsem` in the rules form takes 5.1 s to route, two others 1.5 s: opening such a project blocks the page. Give the routing of one card a budget of work units (deterministic, never the clock); when it ends, keep the best drawing found so far. Target: no card above 300 ms, idle, fastest of 3. Every card of Pascal-0 and every written fragment card of the repo keeps the routes it has today, held by a test that compares the routes with and without the budget. More defects on derived cards are acceptable; overlapping nodes are not.
2. **Named exits on derived cards.** On the derived `If` the ends of `next`, `break` and `continue` are three identical finals. An end that is a named exit gets the mark of the Break card (circle with cross, name beside it); the final stays for the normal end.
3. **The rules crop.** The committed crop `docs/discovery/crops/jjsem_fragment_drawing_rules.png` (`d79ed6741`) DOES show derived cards (Program 12 nodes, `case ...` boxes), not the cards of the tiny4 crop: the chat looked at it. So the open point of the previous lane most likely comes from comparing the wrong files. Confirm in one sentence, fix nothing unless the crop regenerated in step 4 is different in kind.
4. **Close.** Regenerate the crops with the probe (pascal0 and tiny4 without the empty lower half); run the tests of `src/codegen/textual` and `src/model/opsem`, typecheck, build, check:scripts, check:docs; update rows R-OPS-92..94 where they describe what changed; log entry in `docs/log-inbox/object-layer.md`; Status of this prompt and of P-2026-12-18-1555.

Not in scope: the lighter stroke of arcs of kind attr (R-OPS-53 stands, the previous lane was right to stop); rows R-OPS-14, 24, 28, 52, 54, 57, 62, 70 (the chat amends them); the Model view; the language and the compiler; removing `fragmentLayout`.

## DOVE

`frontend/src/codegen/textual/ui/opsemFragRoute.ts`, `opsemFragDraw.ts`, `OpsemGraphView.tsx` (marks only), their tests, `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts`, the crops, the docs of step 4. Any other file: stop and ask.

## COME

Step 1 first, test before code: the test of identical routes must be green before the budget goes in, and red if the budget is set to 1 unit (mutation, then reverted). Measure the 57 cards before and after, print only the cards above 100 ms or with a defect.

## Acceptance

1. No card above 300 ms; Pascal-0 and written cards unchanged.
2. Derived `If` of tiny and tiny4: one final, named exits with their name.
3. Probe all green, 0 page errors, crops committed.
4. Tests green but the five known of `requiredRepeats`; typecheck, build, check:scripts 0; check:docs red only on the known Check B.

## Final message

The table of derived cards before and after, what each step changed with its commit, what was not verified. Under 60 lines.

## RIFERIMENTI

`docs/design/jjsem-fragments-visual/main.html`, `~/.jjodel-lanes/P-2026-12-18-1555/cards-table.md`.
