# Transaction-Level Modeling, lane L5 continued: core refinement batch, gates and closure

Prompt-ID: P-2026-12-05-0532
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-05 · lane full · 7452761d9 · log entry in docs/log-inbox/hw-notation.md
Lane: full, continuation of P-2026-12-05-0302 on the same branch (that session hit the 90-minute limit)
Depends: P-2026-12-05-0302
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-05 03:00 «lancia L5 in /lane auto»; continuation decided by the chat under /lane auto)
Front: hw-notation

Worktree: `/Users/alfonso/jjodel-w-tlm2rtl`, branch `tlm2syncrtl`, a fresh session started by `lane-run`. Before anything else run `pwd`, `git branch --show-current` and `git status --short`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-05-0532 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks: run every test in the foreground, one at a time. Run `uptime` before every test run; above 40, wait.

Context budget: read by line range, keep output short, commit each green step. Handoff headings exactly Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks.

## Context

Everything of `docs/prompts/claude_2026-12-05_0302_prompt_tlm2syncrtl.md` holds (COSA, gates, hard stops, NON FARE), including the chat's answer of 03:15 (option A inside the lane: additive `obligations` on `TLM.ecore` `Program`, filled by `Brief2TLM.jjtl`; the JjEL-to-SyncRTL translator in `frontend/src/model/objectLayer/` in scope). Read `~/.jjodel-lanes/P-2026-12-05-0302/handoff.md` (written 03:46) and `docs/discovery/discovery_2026-12-05_tlm2syncrtl.md` by range. Committed so far: `65d2fe63b` (obligations), `403e82bb1` (design part 21 of 21), `114ddf54a` (arbiter observers end to end), `d41bd4753` (core observers, chk shape).

The previous session left uncommitted work: changes to `docs/discovery/discovery_2026-12-05_tlm2syncrtl.md`, `frontend/public/examples/syncrtl/tlm/fixtures/tlm2syncrtl-oracle.json`, `frontend/src/model/objectLayer/tlmObservers.ts`, and new `refinement/rv_mc4.observers.json`, `rv_mc8.observers.json`. It also left a vitest run of `tlm2syncrtl.refinement.test.ts -t cores` going in the background through `scripts/run-quiet.mjs l5rv`; read its log (the `l5rv` log written by `run-quiet`) if it finished, and do not start a second run while it is alive (`ps -Ao pid,command | grep tlm2syncrtl.refinement`).

## COSA

1. Review the uncommitted diff (`git diff --stat`, then by range), finish the core batch for the rv cores (nuXmv runs over 60 s recorded as skipped, as in L4), and commit.
2. The gate of the prompt: 21 Briefs through the composition; generated observers give the same verdicts as the patterns they replace; `arb3_rr` and `arb3_fixed` product refinement. Report the counts.
3. Observer size: report the bytes of `refinement/` in total; if it exceeds 1 MB, say what drives it and stop with a question.
4. Gates: `typecheck`, `build`, vitest of `src/model/objectLayer/`, `check:scripts`, `check:addonly`, `check:docs` (B and D red on the trunk for entries outside this lane).
5. Closure: log entry in `docs/log-inbox/hw-notation.md` covering both sessions; in the same docs commit flip the `Status:` line of both `claude_2026-12-05_0302_prompt_tlm2syncrtl.md` and this prompt. `Outcome: hard-stop`.
