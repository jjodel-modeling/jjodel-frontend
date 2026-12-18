# Prompt for Claude Code: JjSem, a breakpoint on a loop stops at every turn

Prompt-ID: P-2026-12-18-1350
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-18 · lane object-layer · 9eace72b8 · a breakpoint on a For line stops at its entry and after every turn (R-OPS-86, R-OPS-87)
Lane: full (single phase)
Front: object-layer
Depends: R-OPS-85, P-2026-12-18-0816
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-18 13:48 («decidi tu», on the chat's proposal of 11:35, with merge and push when the checks are green). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-bpturn`, branch `jjsem-breakpoint-turn`, cut from the trunk commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-18-1350 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Ports 3000, 3001, 3003 are Alfonso's. Time limit 60 minutes. Commit after each green step, so that a context ceiling loses nothing. Commit subjects at most 72 characters without the `(P-...)` suffix. The Status line is flipped by editing it in the prompt file. In a handoff the headings are bare and exact (`## Decisions taken`, nothing after), `Base:` is a full sha, `handoff.diff` is exactly `git diff --binary <Base>`.

## COSA

A breakpoint on the line of a construct that has a position after one of its parts (the For of Pascal-0, `for #1 · after body`) stops there too, so on a For it stops at the entry and after every turn of the body, as before R-OPS-85. Decided by the chat on Alfonso's delegation.

## DOVE

`frontend/src/components/editor-v2/sim/simOlRuns.ts` (the statement options and the condition made from `at(id)`), the breakpoint code it feeds (`textDebug.ts`, `simBridge.ts`, read them first), their tests. Not the compiler.

## COME

1. A breakpoint on a statement holds when `pc` is its own position or one of the positions after its parts (`OpsemTrace.connectors`). A construct with none keeps today's condition, byte-identical.
2. Reach queries (Verify) and any other user of `at(id)` keep the construct's own position, unless the same option list serves both: then list the users and stop with a question only if the two cannot be told apart without changing an exported interface.
3. Saved breakpoints of existing projects keep working: they are stored by statement, not by condition; if not so, say what is stored and migrate nothing without a question.
4. One stop per rest: at a nested For, the inner For's end and the outer connector are two distinct stops only if they are two steps.

## Acceptance

Tests: goldbach with a breakpoint on the For stops at the entry and after each turn, the count compared with the old For compiled inline; While, Repeat and If unchanged; mutation (connectors ignored) red then reverted. A probe in the app with the fixture `Pascal-0.jjodel`: gutter breakpoint on the For line, Run, three consecutive stops read in the panel; crop `docs/discovery/crops/jjsem_breakpoint_turn.png` (at most 1600 px wide). Simulation and `src/model/opsem` tests, typecheck, build, `check:docs`. Known reds: 5 of `requiredRepeats`, `dcnToEsm`, `cascade`, `check:docs` Check B; timeouts under load count as green when the file passes alone.

Decision rows from the first free R-OPS number, header `(2026-12-18, provisional, unattended, evidence: measured, verified: <agent|none|probe>, reversible: trunk).`; log entry in `docs/log-inbox/object-layer.md`, Status flip. One row amends the last sentence of R-OPS-85 by saying so; R-OPS-85 itself is not rewritten.
