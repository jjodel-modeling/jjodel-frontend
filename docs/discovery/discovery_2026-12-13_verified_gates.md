# Discovery: lane-run takes over the verified gates (RC-57)

Prompt: P-2026-12-13-1855. Chat: C-2026-12-13-1850. Branch `harness-verified-gates` at `96e7d29b7`.
Contract: RC-57 in `docs/decisions.md` and `docs/ratifiche/claude_2026-12-13_memo_verified_gates_off.md`.

## 0. Answer in brief

- The only place where `lane-run` itself sees a merge commit with green gates is the direct worker
  (`directRun`, `frontend/scripts/lane-run.mjs:3310`). A plain merge only parks a prompt, and `--launch` hands
  the merge to a session whose gates `lane-run` never reads. Push, rotation and the isolated rerun therefore
  live in the direct worker, under the tree lock it already holds (RC-56).
- Push: decided in the foreground (`mergeDirect`) and written to `direct.json`, done by the worker after
  green gates and after the rotation, `git push origin <branch>` per branch, never `--force`, then
  `git ls-remote` for the remote head, written to `push.txt` and `result.json`. Allowlist in one constant
  (`PUSH_POLICY`): the trunk `alfonso-frontend-jjtl`, or a lane branch (one lowercase segment,
  `^[a-z0-9][a-z0-9._-]*$`); `main`, `master`, `release*` and `auto/*` are never pushed. Into the trunk the
  merged branch must pass the same allowlist or nothing is pushed. Refused (exit 2 in `push.txt`) when
  `lane-run` runs inside a Claude Code session (`CLAUDECODE=1` or `JJODEL_LANE_LOG`), so a session still
  cannot push through it (RC-19). No `origin` remote: skipped. A failed push leaves the merge, outcome
  `blocked`.
- Critical zone: `start` and `resume` pass the lane's own Prompt-ID as the RC-30 go-ahead when DOVE names a
  CLAUDE.md 3.2 file (`CRITICAL_FILES` of `hooks/critical-zone.mjs`) and the prompt names the Layer Impact
  Report; never for `--auto` (RC-36) and never for a merge prompt. `--critical-zone-goahead` unchanged.
- Governance: accepted without `--governance-goahead` when every commit on the branch that touches a
  governance file names a Prompt-ID that a `docs/decisions.md` row cites, the row's header holding
  `decided by Alfonso` or `ratified by Alfonso`. Read on both tips.
- Rotation: into-merges only, after green gates, when `docs/claude-code-log.md` at the merge commit holds
  more than 40 entries (the literal reading: the history shows 41 and 42 in the active log, so it fires).
  One docs-only commit, then `check:addonly` and `check:docs` on it; a refusal or a red check leaves the merge
  as it is (the rotation undone) and is reported.
- Rerun: when vitest is the only red gate, its failing or unexpected files run alone once, same npm, same
  engine; green turns the gate green and records `rerun: <files>` in the result and the `go` closure entry.
- Load: `start` (the command, not merge, not chain) defers with exit 4 and `deferred: load <x> above <limit>`
  when `os.loadavg()[0]` is above 20, `--max-load <n>` overriding; checked before the injection and before
  any write. `LANE_RUN_LOADAVG` stubs it for the tests. Only the lane board reads the load today.

Decisions taken (unattended): the six readings above; `master` added to the never-push list (the repo's
default branch is `master`, not `main`); no push from `go`, the closure commit of a direct merge travels
with the next merge's push.

Decisions awaiting Alfonso: none. Hook, settings and `CLAUDE.md` stay untouched.

## 1. Findings

1. Merge ends today. `merge` takes the tree lock (`lane-run.mjs:2663`), `mergeLocked` measures and renders
   (`:2674`); `--direct` with no finding calls `mergeDirect` (`:3099`), which commits the prompt, tags
   `pre-<branch>` on the trunk tip (`:3104`, «tag = tagged('pre-' + o.branch) ? ... : 'pre-' + o.branch»),
   writes `direct.json` and starts `direct-run`. The worker merges `--no-ff`, commits, runs `GATES`
   (`:2766`) and `check:addonly`, writes `result.json`, and releases the lock (`:3458-3460`).
2. `--governance-goahead` (`:2688`): «const goahead = o.governanceGoahead && m.governance.length ? when : null»,
   lifts the governance finding only with `--launch` (`:2689`). `--direct` always refuses governance
   (`directFindings`, `:3017`, «mergeFindings(m, o, false)»). `GOVERNANCE` is `CLAUDE.md`, `AGENTS.md`,
   `docs/PROTOCOL.md`, `.claude/settings.json` (`:429`); `docs/decisions.md` is a union file, not governance.
3. `--critical-zone-goahead` (`goAheadOption`, `:789`) must equal the lane's id; `start` refuses it with
   `--auto` (`:1436`); `goahead.txt` carries it to `resume` (`:1608`); `launch` sets
   `JJODEL_CRITICAL_ZONE_GOAHEAD` (`:744`).
4. `bash-guard.mjs:27`: «git push deny when permission_mode is bypassPermissions». It reads the command a
   session runs; a push run by a child of `lane-run` is not a session command. Untouched.
5. Load-sensitive red: the vitest gate is red when a file's test count, import state or failures differ from
   the receiving tip's (`:3388`, «differ.length === 0 && failedTests === 0»); the outcome is `blocked` and the
   merge commit stays (`:3425`); `resolve` (`:2032`) closes a blocked lane with `resolved.txt`.
6. `log:rotate` (`frontend/scripts/gates/rotate-log.ts:19`): `--write` refuses unless the four log files are
   clean in `git status`; `--fold` refuses on lint (`:158`) before writing; entries are lines matching
   `ENTRY_HEADING` (`log-tools.ts:6`). The active log holds 40 today; rotations of 41 and 42 are in history
   (`bdfc6e880`, `ac88399c5`).
7. Load average: `lane-board.mjs:543` reads `loadavg()` for its footer; nothing gates on it.

## 2. Risks

- A rotation folds the inboxes on the trunk; a branch cut before it that appends to the same inbox meets a
  union hunk with a base section, and its direct merge falls back to a session. It fires only above 40
  entries, as the hand rotations did.
- A push from the worker publishes before the chat's `go`; the merged lane closed at `eseguito`, and the
  RC-23 sampling runs on the lane, not on the merge.
