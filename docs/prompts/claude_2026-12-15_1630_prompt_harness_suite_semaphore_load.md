# Prompt for Claude Code: one full suite at a time, a load measure net of our own suite, handoff diagnostics, light-tier trial closed (levers 3, 4, 9)

Prompt-ID: P-2026-12-15-1630
Chat: C-2026-12-13-1850
Status: eseguito 2026-12-16 · lane harness-suite-load · 95685044c and the docs commit
Lane: full (harness scripts, tests and governance docs; short discovery inside the lane)
Front: harness
Depends: P-2026-12-15-1350 (report `docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md` §1c, §2c, §2e, levers 3, 4, 9), P-2026-12-15-1530 (before-suite cache, merged)
Request: Alfonso, chat C-2026-12-13-1850, 2026-12-15 14:22 («si» to the four recommendations of the report: closing the light-tier trial is his; levers 3 and 4 are the chat's under RC-25, his veto in the digest)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-suiteload`, branch `harness-suite-load`, cut from `alfonso-frontend-jjtl` after the merge of
`harness-suite-cache`; this prompt is the branch's first commit. Model and tier as pinned (RC-16). Before anything else:
`pwd`, branch, `git log -1` (this prompt's commit) and a clean `git status`. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-1630 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 90 minutes. `frontend/scripts/lane-run.mjs` is
large: grep, never read it whole (`MAX_LOAD`, `admitLoad`, the RC-61 wait, `after-exit`, the automatic handoff refusal
around «automatic handoff needs current Session/Head», `tierRule`, `tier-trial`). No subagents, no background tasks, no
push, no merge. Never run the full vitest suite more than once; tests run on temporary repos with stubbed vitest and a
stubbed load (`LANE_RUN_LOADAVG` in every lab). Commit as soon as the gates are green. Handoffs carry `## Read windows`.

## Evidence

Report §2c: one full vitest suite alone drives the 1-minute load to about 63 on this 8-core Mac; the limit for starts and
for the RC-61 wait is a fixed 20. So any start during any suite is deferred, and the RC-61 rerun waits for the load its own
after-suite made. Merge P-2026-12-14-1403 went red on 15 s timeouts at load 75 to 380 (several suites and lanes at once)
and Alfonso resolved it by hand. §1c: three of five automatic ceiling continuations were refused with one message for six
conditions, so the failing condition is unknown; one condition is «no untracked file», which a lane's new file is until its
final commit. `tier-trial.json` was never written: conflict merges are started with `start`, so `merge` never falls back to a
session and the RC-59 light-tier trial cannot draw.

## COSA

1. **A machine-wide suite slot.** At most one full-scope vitest suite launched by `lane-run` runs at a time on this Mac
   (the before-, incoming- and after-suites of direct merges, and the rerun when it runs more than a handful of files).
   A lock file under `~/.jjodel-lanes/locks/` with holder, pid and start time, stale by the existing stale rule. A worker
   that finds the slot taken waits (poll every 15 s) and records the wait in `result.json` and in `lock-events.jsonl`
   (RC-62 format, kind `suite-wait`). Scripts-scope suites take the slot too unless you measure that they do not load the
   machine (measure once at low load and say what you found). Suites that lanes run themselves through `run-quiet` are
   out of reach of `lane-run`: say how they could take the slot and do it only if it is a small change in a file under DOVE.
2. **Load net of our own suite.** Replace the bare comparison of the 1-minute load with `MAX_LOAD` by a measure that does
   not count what the harness itself is running: decide between (a) admission by the suite slot and the count of running
   `lane-run` suites and sessions, with the load average only as a ceiling well above one suite's own load, and (b) the
   load average minus an expected share per running suite, measured. Recommend one in the lane notes with the numbers
   and implement it for both `start` admission and the RC-61 wait. The RC-61 wait must end when the other load is gone,
   not when its own suite's decay is over: with the slot held, the rerun can start as soon as no other suite or lane gate
   is running and the residual load is under the limit. Keep `--max-load`, `--rerun-max-load`, `--rerun-wait`.
   A deferred start now writes one line to `~/.jjodel-lanes/board/deferred-starts.jsonl` (time, prompt, load, reason):
   today it writes nothing and cannot be counted.
3. **Automatic handoff says what failed and accepts the lane's new files.** The refusal names which of the six conditions
   failed, with the values compared, in `continuation-refused.json` and in the message. Untracked files are no longer a
   refusal when they are new files inside the lane's worktree and not ignored: the handoff records them (path and blob,
   by `git hash-object`), includes their content in the handoff diff or beside it so the fresh session starts from the
   same tree, and never stages or commits them itself. Any other untracked state (outside the tree, ignored files that
   changed) still refuses, by name.
4. **The light-tier trial is closed (Alfonso's decision).** Merge sessions run on the heavy tier as before RC-59 (3); the
   trial is recorded as not measured (0 draws: conflict merges start with `start`); `--tier light` stays refused as it is
   today; the tier-trial code path and its tests are removed or reduced to a refusal with a clear message, whichever is
   the smaller diff. RC-59 (3) is amended, not deleted.
5. **Decision rows.** Next free RC numbers in `docs/decisions.md`: one row for points 1 to 3, header `(2026-12-15,
   provisional, unattended, decided by the chat C-2026-12-13-1850 under RC-25 on levers 3 and 4 of the report of
   P-2026-12-15-1350, implemented by P-2026-12-15-1630, evidence: measured, verified: none, reversible: trunk)`, amending
   RC-57 (start admission), RC-60 (automatic handoff) and RC-61 (the wait); one row for point 4, header `(2026-12-15,
   decided by Alfonso in chat C-2026-12-13-1850, «si» 14:22 on the recommendations of the report of P-2026-12-15-1350,
   implemented by P-2026-12-15-1630, evidence: measured, verified: none, reversible: trunk)`, amending RC-59 (3). Copy
   the exact shape of recent rows so the register parser reads them (commas inside one parenthesis, no semicolons).
6. **Docs.** `docs/harness/gates.md`, P16 in `docs/PROTOCOL.md`, the `lane-run.mjs` header. English.

## DOVE

`frontend/scripts/lane-run.mjs`; `frontend/scripts/run-quiet.mjs` only for point 1's last sentence and only if small;
tests under `frontend/scripts/hooks/__tests__/` (new files are fine; check names are free); `docs/decisions.md`,
`docs/PROTOCOL.md`, `docs/harness/gates.md`; the log entry in `docs/log-inbox/harness.md`. Nothing under `frontend/src/`,
nothing in `.claude/` (the `context-ceiling.mjs` hook included), no `CLAUDE.md`. Not the before-suite cache, not the
RC-62 lock and hook.

## COME

Tests first: two workers asking for the slot run one after the other and the wait is recorded; a stale slot is taken
over; a start is admitted while only our own suite loads the machine and deferred when other load is above the limit,
with the deferral written; the RC-61 rerun starts when the other load is gone and still gives up at `--rerun-wait`; each
of the six handoff conditions refuses with its own name; a new untracked file in the worktree no longer refuses and is
in the handoff record, an ignored or outside file still refuses; a merge session is heavy and `tier-trial.json` is never
written. Break each rule once and see the matching test fail; record the mutants killed. Then gates (`typecheck`,
`typecheck:scripts`, scripts tests, one full vitest run, `check:docs`), one commit for code and tests, one for docs
(RC-13), Status flip and log entry in the docs commit (RC-17). No visual check.

## HARD STOP

A change needed in a hook under `.claude/`, in `.claude/settings.json` or in `CLAUDE.md`; the slot could deadlock with
the RC-56 tree lock (a worker holding the tree lock waits for the slot while the slot's holder waits for the tree: show
the order of acquisition and recommend); option (a) or (b) of point 2 cannot be decided on the numbers.

## RIFERIMENTI

RC-13, RC-17, RC-25, RC-32, RC-56, RC-57, RC-59, RC-60, RC-61, RC-62; report of P-2026-12-15-1350 §1c, §2c, §2e, §4, §8.
