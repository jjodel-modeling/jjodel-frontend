# Prompt for Claude Code: merge gates against the receiving tip, light tier on merge sessions (levers 1, 4, 7)

Prompt-ID: P-2026-12-13-2345
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-14 · lane full · 1414bfb6b · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md
Lane: full (more than three files, harness scripts and governance docs; short discovery inside the lane)
Front: harness
Depends: P-2026-12-13-2230 (report `docs/discovery/discovery_2026-12-13_time_and_token_cost.md`, commit d63edc190 on harness-perf-measure)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-13 23:40 («si procedi» on levers 1, 4 and 7 as proposed)

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-mergegates`, branch `harness-merge-gates`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-13-2345 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. `frontend/scripts/lane-run.mjs` is about
4900 lines: grep, never read it whole; read the report's §4 and §8 first (`git show d63edc190:docs/discovery/discovery_2026-12-13_time_and_token_cost.md`).
No subagents, no background tasks, no push, no merge. Never run the full vitest suite more than once; tests of the gates
run on temporary repos. Commit as soon as the gates are green.

## COSA
1. **Vitest against the receiving tip (lever 1).** In the direct-merge worker, the vitest gate passes when the set of red
   test files after the merge is contained in the set red on the receiving tip before the merge (the before-suite it
   already runs), exactly as the typecheck gate compares error sets (`lane-run.mjs:3788`, report F1, F2). A red file that
   is red only after the merge still blocks. Same rule for `check:docs`: pass when its failing checks are a subset of the
   receiving tip's. Record in `result.json` the inherited reds and the new ones. Merge sessions get the same rule in the
   merge prompt `lane-run` renders.
2. **Scripts-only merges (lever 4).** When the merge diff has no file under `frontend/src/`, the vitest gate runs only the
   tests under `frontend/scripts/` (before and after), not the full suite; `typecheck`, `build`, `check:*` unchanged.
   Record `scope: scripts` in `result.json`.
3. **Light tier for merge sessions, trial (lever 7, Alfonso's decision).** A merge that falls back to a session runs on the
   light tier; a counter in `~/.jjodel-lanes/board/tier-trial.json` records each such merge and its outcome; after 20 the
   trial stops choosing light and prints that the trial is complete and waits for a decision row. Discovery lanes stay
   heavy.
4. **Decision row.** Next free RC number in `docs/decisions.md`, header `(2026-12-13, decided by Alfonso in chat
   C-2026-12-13-1850, «si procedi» 23:40 on levers 1, 4 and 7 of the report of P-2026-12-13-2230, implemented by
   P-2026-12-13-2345, evidence: measured, verified: none, reversible: trunk)`: points 1 to 3.
5. **Docs.** `docs/harness/gates.md`, P16 in `docs/PROTOCOL.md`, the `lane-run.mjs` header comment. English.

## DOVE
`frontend/scripts/lane-run.mjs`, its tests under `frontend/scripts/hooks/__tests__/`, `docs/decisions.md`,
`docs/PROTOCOL.md`, `docs/harness/gates.md`, the log entry in `docs/log-inbox/harness.md`. Not the ceiling and handoff
code (`handoff`, `resume --fresh`, continuation): a later lane, P-2026-12-13-2350, owns it.

## COME
Tests first on temporary repos: inherited red passes, new red file blocks, `check:docs` subset, scripts-only scope, tier
trial counter and stop at 20. Deliberately break each rule once and see the matching test fail. Then implementation,
gates (`typecheck`, `typecheck:scripts`, scripts tests, one full vitest run, `check:docs`), one commit for code and tests,
one for docs (RC-13), Status flip and log entry in the docs commit (RC-17). No visual check is due.

## HARD STOP
A change needed in a hook, in `.claude/settings.json` or in `CLAUDE.md`; any doubt on whether a red is inherited.

## RIFERIMENTI
RC-16, RC-32, RC-49, RC-56, RC-57, RC-58; report of P-2026-12-13-2230 §4, §7, §8; `docs/harness/gates.md`.
