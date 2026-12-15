# Prompt for Claude Code: load-aware rerun of timeout-only reds in the merge gates

Prompt-ID: P-2026-12-15-0935
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-15 · lane full · a71f2c648 · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md
Lane: full (harness script, tests and governance docs; short discovery inside the lane)
Front: harness
Depends: P-2026-12-13-2345 (RC-59, merge gates against the receiving tip, merged on the trunk)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-15 09:27 («si» to the proposed fix for load-induced timeouts in the merge gates)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-loadrerun`, branch `harness-load-rerun`, cut from `alfonso-frontend-jjtl` at 1d8a7c194; this prompt is
the branch's first commit. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status`
are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-0935 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. `frontend/scripts/lane-run.mjs` is about
5000 lines: grep, never read it whole. The direct-merge worker's gate loop is around lines 4130-4200 (`rerunCandidates`,
`vitest('rerun', …)`, RC-57 rerun); the load reading is `admitLoad` around line 935.
No subagents, no background tasks, no push, no merge. Never run the full vitest suite more than once; tests of the gates run
on temporary repos with stubbed vitest output and a stubbed load (`LANE_RUN_LOADAVG` already exists). Commit as soon as the
gates are green.

## Evidence

Merge P-2026-12-14-1403 was blocked by vitest: every new red was `Test timed out in 15000ms` in ebnfDelta, ebnfDiagnostics,
lowerBound, requiredParts and the laneRun script tests, at load 75 to 380. The RC-57 rerun ran at once, at the same load,
and stayed red. Alfonso resolved it by hand (`~/.jjodel-lanes/P-2026-12-14-1403/resolved.txt`); at load about 10 the same
files failed only with timeouts, never with an assertion, and the four laneRun suites pass 217/217 at load 3. In the same
merge the receiving tip's before-suite was red on `laneRun.test.ts` and `laneRunDirect.test.ts` for the same reason, so they
counted as inherited: a real regression in those files would have passed unseen.

## COSA

1. **Failure class per file.** From the vitest JSON the gates already read, classify each failing test as `timeout` (its
   message matches vitest's test or hook timeout, `Test timed out in` / `Hook timed out in`) or `assertion` (anything else).
   A file is timeout-only when it has failures, none of class `assertion`, and is not red at import. Keep the classes for the
   before-suite, the after-suite and the rerun.
2. **Deferred rerun (the fix).** When vitest is the only red gate and every candidate of the existing RC-57 rerun is
   timeout-only, the worker waits for the 1-minute load average to fall to at most `LOAD_RERUN_MAX` (default 8), polling
   once a minute, for at most `LOAD_RERUN_WAIT` (default 20 minutes), then reruns only those files once. Green alone with
   the expected test count: the gate is green, as RC-57 already does. Still red, or the wait runs out: the merge stays
   blocked, as today. Record in `result.json` under `rerun`: the files, the load at the first run and at the rerun, the
   seconds waited, and the outcome. If any candidate has an `assertion` failure, no wait: behaviour as today. Both limits
   are flags on `merge` (`--rerun-max-load`, `--rerun-wait`) with these defaults; the stub `LANE_RUN_LOADAVG` drives the tests.
3. **Inherited is not a blank cheque.** A file red on the receiving tip with timeout-only failures, that after the merge has
   an `assertion` failure, counts as a new red (it blocks). A file red on the tip with assertion failures keeps today's
   inherited rule. Record such files in `res.reds.vitest.new` with the reason `assertion after timeout-only tip`.
4. **Decision row.** Next free RC number in `docs/decisions.md`, header `(2026-12-15, decided by Alfonso in chat
   C-2026-12-13-1850, «si» 09:27 on the fix proposed after merge P-2026-12-14-1403, implemented by P-2026-12-15-0935,
   evidence: measured, verified: none, reversible: trunk)`: points 1 to 3, amending RC-57 (rerun) and RC-59 (inherited reds).
5. **Docs.** `docs/harness/gates.md`, P16 in `docs/PROTOCOL.md` if it describes the rerun, the `lane-run.mjs` header comment
   for `merge`. English.

## DOVE

`frontend/scripts/lane-run.mjs`, its tests under `frontend/scripts/hooks/__tests__/` (a new file
`laneRunLoadRerun.test.ts` is fine; check the name is free), `docs/decisions.md`, `docs/PROTOCOL.md`,
`docs/harness/gates.md`, the log entry in `docs/log-inbox/harness.md`. Nothing under `frontend/src/`, no hook, no
`.claude/settings.json`, no `CLAUDE.md`. The merge session path (`merge --launch`) is out of scope: only the direct worker.

## COME

Tests first: timeout-only candidates wait and turn green when the stubbed load falls; the wait runs out and the merge stays
blocked; an assertion failure among the candidates skips the wait; a tip file with timeout-only failures that gains an
assertion failure blocks; a tip file with assertion failures stays inherited; the `result.json` fields are written. Break
each rule once on purpose and see the matching test fail (record the mutations killed). The worker must not hold the trunk
lock while it waits longer than it does today without saying so: find out whether the lock is held during the gates and
report it; if waiting under the lock would block other chats' merges for up to 20 minutes, release nothing yourself, stop
and ask (hard stop below). Then implementation, gates (`typecheck`, `typecheck:scripts`, scripts tests, one full vitest
run, `check:docs`), one commit for code and tests, one for docs (RC-13), Status flip and log entry in the docs commit
(RC-17). No visual check is due.

## HARD STOP

A change needed in a hook, in `.claude/settings.json` or in `CLAUDE.md`; the wait would hold the RC-56 tree lock and keep
other merges out (report how long and recommend); any doubt on how vitest's JSON names a timeout.

## RIFERIMENTI

RC-16, RC-56, RC-57, RC-59; `~/.jjodel-lanes/P-2026-12-14-1403/` (result.json, resolved.txt, vitest-*.json);
`docs/harness/gates.md`.
