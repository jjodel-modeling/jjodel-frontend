# Prompt for Claude Code: where lane time and tokens go (measurement, read-only)

Prompt-ID: P-2026-12-13-2230
Chat: C-2026-12-13-1850
Status: da eseguire
Lane: full (discovery only, read-only; hard stop at the report)
Front: harness
Depends: none
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-13 22:22 and 22:26 (understand how to improve the harness in time and in token cost; «si lanciala»)

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-perfmeasure`, branch `harness-perf-measure`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status`
are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-13-2230 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. Read-only except the report, its
measurement scripts under `docs/discovery/harness/` and their commit. `frontend/scripts/lane-run.mjs` is about 4700
lines: grep, never read it whole. No subagents, no background tasks. Never run the vitest suite: this lane measures,
it does not test. Keep tool output short (`tail`, `jq`, `cut`); do the arithmetic in one script per question.

## COSA
Measure where the harness spends wall-clock time and tokens, over the lanes of the last 14 days, and rank the levers.
Sources: `~/.jjodel-lanes/*/` (`runs.jsonl`, `log.jsonl` usage per call, `started.txt`, `exit.txt`, `direct.json`,
`gate-*.log`, `handoff*`, `ceiling-stop.json`), `~/.jjodel-lanes/locks/` history if any, `~/.jjodel-lanes/board/scratch/
chat-polls.tsv`, and the architect chat transcripts `~/.claude/projects/*/*.jsonl` (input + cache_read + cache_creation
per call, dedup by message.id, as in RC-50).

Report `docs/discovery/discovery_2026-12-13_time_and_token_cost.md` (P4) answering, with numbers and the script that
produced each:
1. **Time per phase**, per lane kind (discovery, full Phase 2, fast, merge direct, merge session): Phase 1, implementation,
   gates (split typecheck, vitest, build, check:*), waiting for the RC-56 lock, waiting for a resume or a GO. Medians and
   p90.
2. **Tokens per phase** and per lane kind; how many sessions hit the context ceiling, and what a ceiling costs (the
   handoff, the fresh session's re-reading). How often a Phase 2 resumed in the discovery session hit the ceiling,
   against Phase 2 started fresh.
3. **Gates proportional to the diff:** for merges whose diff has no file under `frontend/src/`, the minutes spent in the
   full vitest suite; how many of those suites found a red caused by the merge (expected: none).
4. **Load:** the load average at each gate start (from the lanes' logs or `uptime` lines you can find), against gate
   duration and timeout reds; how often two full suites ran at once on the Mac.
5. **The architect chat:** tokens per poll turn, polls per lane, and the share of the chat's tokens spent polling.
6. **Tiers:** what the merge sessions and docs-only lanes cost on the heavy tier, and what the light tier would have
   cost at the same calls (relative weights only, RC-49 (1)).
7. **Ranked levers**, each with expected saving in minutes and in tokens per week, the evidence class (measured, read,
   inferred), and the files a fix would touch. Candidates to test, not to assume: affected-tests gates for merges that do
   not touch `src/`; a machine-wide semaphore on full suites; Phase 2 always fresh; a failures-only test reporter;
   light tier for merge sessions and docs-only lanes; fewer chat polls through better estimates or a lane-exit
   notification.

Close with «Decisions taken (unattended)» and «Decisions awaiting Alfonso» (RC-26 as amended by RC-57 only).

## HARD STOP
After the report and its scripts are committed. No implementation in this lane.

## RIFERIMENTI
RC-38, RC-49, RC-50, RC-52, RC-56, RC-57, RC-58; `docs/discovery/discovery_2026-10-15_lean_context_model_routing.md`;
`docs/harness/gates.md`.
