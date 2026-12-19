# Prompt for Claude Code: JjSem, the run inside the fragments, wiring and close

Prompt-ID: P-2026-12-19-1415
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-19 · lane object-layer · 19987b92e, f25f1c186, 71f4655fd · verifica visiva in attesa (probe ALL GREEN, crops jjsem_fragment_run_*.png read by the agent; Alfonso not yet)
Lane: full (single phase: what is left of P-2026-12-19-1342)
Front: object-layer
Depends: P-2026-12-19-1342 (prompt `docs/prompts/claude_2026-12-19_1342_prompt_jjsem_fragment_run.md`, commits `0611d8354` and `7b302040c`), R-OPS-79
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-19 13:39 («si», to: start the lane of the run view of the fragments and, if images and gates are right, merge and push). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragrun`, branch `jjsem-fragment-run`, head `7b302040c` plus the commit of this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier: the repo default.

## Lane discipline

Every reply opens with `[P-2026-12-19-1415 · session <id>]`; the final message ends with `Outcome: done | hard-stop | question | blocked`. No subagents, no background tasks, no push, no merge. Never `git add .`. Dev server on a port other than 3000, 3001, 3003. The context is scarce: read the functions you need, never whole files above 400 lines; print only what decides; commit after every step.

## State

The pure module `opsemFragRun.ts` (12 tests) and the rendering in `OpsemGraphView.tsx` / `.scss` are committed: path, «All fragments» / «Run», last three cards, filled current node, open parts, arcs taken, `2 of 2`, band text. They take optional props that nobody passes, so the view never shows. Measured: the 711 steps of goldbach hold the invariants; 0.59 ms per step for the pure part.

Choices of the previous lane the chat accepted, to record as provisional rows (Alfonso keeps a veto): every open construct has its place in the path, `Block b, 2 of 2` included; the place on the right of a card is `in i.then` for a slot and `in c.stmts, 2 of 2` for a list; the band text cuts contained lists to `…`, two lines at most; the variables beside the band are not shown during a run; a position that cannot be mapped gives today's cards.

## COSA

1. **Wiring.** `frontend/src/codegen/textual/ui/TextualTab.tsx`, about five lines: `SemanticsEditorProps` gets the optional `modelText` and `modelSpans`; the model tab (about line 2521) passes `view.text` and `read.base?.spans`; `SemanticsEditor` passes `objects`, `modelText` and `modelSpans` to `OpsemFragmentsView`. Nothing else in that file.
2. **Probe** `frontend/scripts/probe/jjsem-fragment-run-probe.ts`, on the model of `jjsem-fragment-drawing-probe.ts`, in the real app on Pascal-0: start, step, step back, run to a breakpoint inside the For of goldbach, run to the end, «All fragments» (cards editable) and back, a click on a name of the path, then one step. Checks: one filled node; the innermost card is the statement the Text tab marks; the cards do not move between two steps in the same construct; the Text and Model tabs and the run pill work as before; with no run the view is today's; 0 page errors; the time of one step in the browser.
3. **Crops** `docs/discovery/crops/jjsem_fragment_run_{demo_step3,goldbach_for,deep,end}.png`, cut to their content. Read each against `docs/design/jjsem-fragments-visual/run.html` rendered beside it: say what differs, and fix what is not a choice listed above.
4. **Close.** Tests of `src/codegen/textual`, `src/model/opsem` and the sim folder, typecheck, build, check:scripts, check:docs; rows R-OPS (next free numbers), log entry in `docs/log-inbox/object-layer.md`, Status of this prompt and of P-2026-12-19-1342.

## DOVE

The files named above, `OpsemGraphView.tsx` / `.scss` and `opsemFragRun.ts` with their tests for the fixes of step 3. Any other file: stop and ask.

## Acceptance

Probe all green; the four crops in the shape of `run.html`; reds only the five known of `requiredRepeats` and Check B of check:docs.

## Final message

Commits, differences from `run.html` left and why, time of a step, what was not verified. Under 50 lines.
