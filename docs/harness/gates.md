# Gates reference

The verification gates and development commands of `CLAUDE.md` §17, in one document (report
`docs/discovery/discovery_2026-10-15_lean_context_model_routing.md` §5.2, batch B1,
P-2026-10-18-0100). The root `CLAUDE.md` keeps the same lists until B5a moves them out; until
then, if the two disagree, `CLAUDE.md` §17 is the one that binds.

## Development commands

Run from `frontend/`.

```bash
npm start            # Vite dev server
npm run build        # vite build (production bundle)
npm run typecheck    # tsc --noEmit (real type gate; vite/esbuild does not type-check)
npm run test         # vitest run
npm run test:watch   # vitest (watch mode)
npm run smoke        # smoke tests (frontend/scripts/smoke/)
npm run dev          # docker-compose dev stack, not the dev server (use npm start)
```

No `lint` script: ESLint is not installed, so do not run it. No coverage script.

## Verification gates before commit

- `npm run build` must pass (exit 0, only the pre-existing chunk-size warning).
- `npm run typecheck` must exit 0, with no `error TS` line. The baseline is zero from
  2026-10-12: P-2026-10-12-2000 and P-2026-10-12-2001 cleared the 14 errors it had carried
  (RC-48, `docs/decisions.md`). An error on your tree is yours, or a regression of the tip that
  you prove by running the typecheck on the tip; it is never recorded as pre-existing, and no
  list of known errors is kept. Fix it or stop.
- `npm run test` where the touched area has tests. The suite has known failures: nine files fail
  at import with `ReferenceError: window is not defined` (through the `monaco-editor` import)
  and collect no test:
  - `src/jjscript/__tests__/context-binding.test.ts`
  - `src/jjtl/__tests__/abstract-target.test.ts`
  - `src/jjtl/__tests__/ai-prompt-sanitization.test.ts`
  - `src/jjtl/__tests__/circular-refs.test.ts`
  - `src/jjtl/__tests__/executor-bridge.test.ts`
  - `src/jjtl/__tests__/executor-llayer.test.ts`
  - `src/jjtl/__tests__/forall-mapping.test.ts`
  - `src/jjtl/__tests__/source-alias.test.ts`
  - `src/utils/__tests__/UDComparator.test.ts`

  Do not treat any other red as pre-existing without checking.
- `scripts/hooks/__tests__/agentModels.test.ts` (AM-1, B8c, P-2026-10-18-2125), when you touch `.claude/settings.json`, `.claude/agents/` or a skill's frontmatter: the three IDs of the settings are present and well formed, every `model:` of an agent or skill frontmatter is one of them, and `Explore`, `explorer` and `general-purpose` name `env.JJODEL_LIGHT_MODEL`. It reads the `.claude/` of the tree it runs in.

## The `check:*` scripts

- `npm run check:agents`, when you touch any `CLAUDE.md`. It regenerates every `AGENTS.md` into
  a temp directory and compares it byte for byte with the committed one. When red, run
  `npm run gen:agents` and include the regenerated files in the same commit; never hand-edit
  them.
- `npm run check:docs`, when you touch `CLAUDE.md`, `docs/PROTOCOL.md`,
  `docs/claude-code-log.md` or a lane inbox `docs/log-inbox/*.md`. It rejects a §21.2
  entry-format block that is not byte-identical to `docs/PROTOCOL.md` P9, and a recent entry, in
  the active log or in an inbox, that lacks the fields of its type (`Corregge` and `Causa` for a
  task; `Ticket`, `Priority` and `Found in` for a ticket). If a recent entry uses prose instead
  of the strict format, note it in `**Notes**` rather than failing the gate.
- `npm run check:scripts`, when you add or edit any file under `frontend/scripts/`. It rejects a
  compound assignment, or `x = x <op> ...`, whose right side awaits: `failures += await run()`
  reads the counter before the await and overwrites the increments made during it, and printed
  ALL GREEN over failures on 2026-09-24. Fix: `const r = await run(); failures += r;`. It reads
  the disk, gitignored `_tmp_*` probes included, so its verdict depends on the untracked files of
  the worktree it runs in, and it runs only when someone runs it.

## Running the gates

- The quiet runner, `node scripts/run-quiet.mjs LABEL -- CMD ...` from `frontend/`, keeps the
  whole log of a build, test or type-check in `.agent-logs/LABEL-YYYYMMDD-HHMMSS.log` at the
  repository root of the tree that holds the runner, and prints the exit code, the error lines
  and the tail.
- A gate run outside a lane, by a chat or by hand (an isolated rerun before a `resolve`, a
  `check:*`), runs on the engine of the tree's `.nvmrc`, as the lanes' gates do
  (P-2026-12-13-1651): from `frontend/`,
  `node scripts/run-quiet.mjs LABEL -- node scripts/lane-run.mjs exec -- npx vitest run <file>`
  (or `-- npm run check:docs`, ...). `lane-run exec [--engine <path>] -- <command> [<arg>...]`
  resolves the engine as `start` does, prints `engine: node vX.Y.Z (<path>)` on stderr (so in
  the runner's log), puts the engine's directory first on the PATH (`node` is the engine
  itself), and execs the command (same pid) on a node with `process.execve`, else spawns it,
  forwards TERM, INT, HUP and QUIT, and exits with its code; exit 2 when refused before the
  command starts. The same command runs the two long-lived servers on the engine:
  - the dev server on 3001, started by hand from `~/jjodel-release/frontend`:
    `nohup node scripts/lane-run.mjs exec -- npx vite --host 127.0.0.1 --port 3001 --strictPort > /tmp/vite3001.log 2>&1 &`;
  - the lane board, the launchd agent `io.jjodel.lane-board`, whose `ProgramArguments` are
    `<node> <tree>/frontend/scripts/lane-run.mjs exec -- node <tree>/frontend/scripts/lane-board/lane-board.mjs --refresh 30`
    (`frontend/scripts/lane-board/README.md`).
- The output-budget hook denies those commands outside the runner. The marker
  `# allow-large-output` in a command lets it through and is logged in
  `.agent-logs/guard-overrides.log`.
- The measurement source for what a lane spent against the plan limits is
  `node frontend/scripts/lane-usage.mjs <Prompt-ID>` (`npm run lane:usage`), which reads the
  lane folder in `~/.jjodel-lanes/`.

## What `lane-run` records and injects (AM-5, AM-7)

- `~/.jjodel-lanes/<Prompt-ID>/runs.jsonl`, one JSON line per launch, appended at launch: `at`, `kind` (`start`, `resume`, `merge`, `chain`), `session` (null at a start), `tier`, `requestedModel` (the settings pin for heavy, the light model for light, null for a resume), `effort`, `reason`, `injectedBytes` (starts only), `logFrom` (the byte offset of the run in `log.jsonl`), `errFrom` (its byte offset in `stderr.log`), `compact` (the RC-65 profile the launch passed, absent when off), and `findings` (starts in a worktree with `docs/discovery/index/`, merges excepted: `{ injected, bytes, withheld }`, RC-70).
- `lane-run status <id>` (and `--all`, each lane once) completes the last line after the run exits, written back once: `effectiveModel` (the first `init` event of the run), `outcome` (`done`, `hard-stop`, `question`, `blocked`, `unparsed`, `none`) and `exit`. A lane without the file prints `runs: none`; `tier.txt` is unchanged.
- `lane-run status` reads the `Outcome:` line of the latest run only, from the `logFrom` of the last `runs.jsonl` line (issue #181): an exited latest run without one prints `limit` when its last `result` event or its `stderr.log` tail (from `errFrom`) carries the usage-limit message, `died` on any other non-zero exit, else `none`.
- `~/.jjodel-lanes/<Prompt-ID>/engine.txt`, rewritten at every launch (P-2026-12-13-1301): the node engine of the lane, `node vX.Y.Z (<path>)`, with `; --engine override, .nvmrc <declared>` after an override. `start`, `resume`, `handoff`, `go`, `merge`, `probe`, `chain` and the two workers run under the major of the tree's `.nvmrc`, looked up in the nvm versions (`$NVM_DIR`, else `~/.nvm`, newest first), then Homebrew's `node@<major>` and `node` (`/opt/homebrew`, `/usr/local`), then the PATH; a lane-run on another major re-execs under it once and refuses (exit 2) when none is installed; `--engine <path>` overrides the lookup. Each such command prints one line `engine: node vX.Y.Z (<path>)` (the workers excepted), puts the engine's directory first on every child's PATH (sessions, workers, gates) and hands it to descendants in `LANE_RUN_ENGINE`; `status <id>` shows `engine:`. The other commands (`status`, `wait`, `monitor`, `track`, `ticket`, `objective`, `resolve`) launch no session and no gate: they run on the node that starts them and refuse `--engine`.
- The effort passed as `claude -p --effort <level>`: heavy `xhigh` for `--critical-zone-goahead`, a CLAUDE.md §3.2 file in DOVE or `visual bug` on the Lane line, else `high`; light `high`; `--effort` overrides it; a resume reuses the last line's.
- `## Decisions in scope (injected by lane-run, AM-5)`, appended by `start` and `merge --launch` to `stdin.md` after the prompt and before the closing reminder: `npm run decisions -- <IDs> --no-related`, the related rows at depth one, the IDs `not found`. The IDs are the prompt's tokens the worktree's register has, and its series' `<SERIES>-<n>` tokens it lacks.
- `## Log entries in scope (injected by lane-run, AM-5)`: the headers of `npm run log:find -- --prompt <Depends> --front <Front> --limit 10`, then the `Depends:` entries `--full`, dropped above 40,000 characters (`injected: trimmed to headers`). A CLI failure other than an ID not found refuses the start.

## Gates `lane-run` closes itself (RC-57, P-2026-12-13-1855)

What a gate or the harness has verified is no longer a question to Alfonso. These run in `lane-run`, not in
a session and not in the chat:

- **Push after a green direct merge.** The `direct-run` worker, every gate green (and after the rotation
  below), runs `git push origin <branch>` for the receiving branch and, into the trunk, for the merged lane
  branch; never `--force`. `PUSH_POLICY` in `lane-run.mjs` is the one allowlist: `alfonso-frontend-jjtl`
  or a lane branch (one lowercase segment, no slash); `main`, `master`, `release*` and `auto/*` are never
  pushed. The foreground prints `push: after green gates, origin <branches>` (or why not);
  `~/.jjodel-lanes/<Prompt-ID>/push.txt` and `result.json` (`push`) hold the outcome, one of
  `pushed <branch> <remote sha>`, `skipped: --no-push`, `skipped: no remote origin`,
  `refused (exit 2): <reason>`, `failed (exit <n>): git push origin <branch>: ...`. A refusal leaves the
  outcome `hard-stop`; a failed push turns it `blocked` with the merge in place. Run inside a Claude Code
  session (`CLAUDECODE=1` or `JJODEL_LANE_LOG`), the push is refused: `bash-guard` keeps denying
  `git push` to sessions, and `lane-run` does not lend them its own.
- **Isolated rerun.** When vitest is the only red gate of a direct merge, its red or unexpected files run
  alone once (`npm run test -- <files> --reporter=json`, same engine). Green per file means present, no
  failure, not red at import and as many tests as expected; then the gate turns green, its detail and
  `result.json` (`rerun.files`, `rerun.outcome: green`) name the files, and the `go` closure's Notes say
  `rerun: <files>`. Still red: the merge stays `blocked`, as before. Under load the rerun waits first
  (RC-61, below).
- **Rotation at merge.** Into the trunk, every gate green, when the merge commit's
  `docs/claude-code-log.md` holds more than 40 entries, the worker runs
  `npm run log:rotate -- --fold --rotate --write` inside the RC-56 lock and commits the changed log files
  alone (`docs: rotate the prompt log at merge (<Prompt-ID>)`), then runs `check:addonly` and `check:docs`
  on that commit. A refusal or a red check undoes the rotation, leaves the merge, and is reported in
  `result.json` (`rotation`); the push carries the rotation commit.
- **Governance cited by a decision.** `merge` lifts the governance finding without `--governance-goahead`
  (`--launch` and `--direct`) when every branch commit touching `CLAUDE.md`, `AGENTS.md`,
  `docs/PROTOCOL.md` or `.claude/settings.json` names a Prompt-ID that a `docs/decisions.md` row cites,
  the row's header saying `decided by Alfonso` or `ratified by Alfonso`.
- **Critical zone by default.** `start` and `resume` give the RC-30 go-ahead when DOVE names a CLAUDE.md
  3.2 file and the prompt demands the Layer Impact Report (`goahead.txt`, `JJODEL_CRITICAL_ZONE_GOAHEAD`);
  never for `--auto` or a merge prompt. `--critical-zone-goahead` still works.
- **Admission on load.** `start` exits 4 with `deferred: load <x> above <limit>` when the 1-minute load
  average is above 20 (`--max-load <n>`; `LANE_RUN_LOADAVG` stubs the reading in tests). The same start is
  retried. Merges are not gated by load. Since RC-67 our own suite does not count and a deferral is written
  to `board/deferred-starts.jsonl` (see "Suite slot" below).

## Merge gates against the receiving tip (RC-59, P-2026-12-13-2345)

- **Vitest.** A red file is a test file with a failed test or red at import. The `direct-run` worker takes
  the receiving tip's red files from the before-suite, measured before the incoming side's tests are
  overlaid. The gate passes when the red files after the merge are a subset of them and the test counts are
  as expected; a file red only after the merge blocks. The isolated rerun retries only the new reds and
  the files not as expected, never an inherited red. The detail names `inherited red:` and `new red:`.
- **check:docs.** The worker runs `check:docs` once before the merge (`check-docs-before`) and once after.
  It reads the ids of the `FAIL  Check <id> — ...` lines. The gate passes when the failing ids after the merge
  are a subset of those before it. A non-zero exit that names no check is red. The comparison is per
  check: a new error inside a check already failing on the tip passes.
- **Scope.** When `git diff --name-only base incomingTip` names no file under `frontend/` outside
  `frontend/scripts/`, both vitest runs take only the tracked test files under `frontend/scripts/`
  (`*.perf.test.*` excluded), passed by name with `--passWithNoTests`. When there are none, vitest does
  not run. A change to `frontend/package.json` or a vitest config runs the full suite. `typecheck`,
  `typecheck:scripts`, `build` and the `check:*` gates do not change.
- **result.json.** `scope` (`full` or `scripts`), `reds.vitest` and `reds.checkDocs`, each
  `{ inherited, new }`. `new: null` on `check:docs` means a red exit that named no check.
- **Merge sessions.** `merge-into-trunk.md` and `trunk-into-branch.md` state the same subset rule and the
  same scripts scope (`npx vitest run scripts/hooks scripts/gates`).
- **Light tier trial: closed (RC-68, P-2026-12-15-1630).** RC-59 (3) ran merge sessions on the light tier for
  20 merges counted in `~/.jjodel-lanes/board/tier-trial.json`. The file was never written: conflict merges
  are started with `start`, so `merge` never fell back to a session, and the trial drew 0. Alfonso closed it
  as not measured. A merge that falls back to a session runs heavy (forced, reason `a merge session runs heavy
  (RC-68: the RC-59 light-tier trial closed, not measured)`); `merge --tier light` is refused, `--tier heavy` is the only
  value; `lane-run` no longer reads or writes `tier-trial.json`. Discovery lanes and other lanes keep
  `chooseTier` as before.

## Load-deferred rerun (RC-61, P-2026-12-15-0935)

- **Trigger.** In the `direct-run` worker, vitest the only red gate and the 1-minute load average read at
  the start or at the end of the after-suite above 20 (`MAX_LOAD`, the limit `start` admits under). The
  candidates are those of the RC-57 rerun: the files not as expected and the new reds. At a load of 20 or
  less during the after-suite the rerun runs at once, as before.
- **Wait.** The worker reads the load once a minute until it is at most `--rerun-max-load` (default 8), for at
  most `--rerun-wait` minutes (default 20), then reruns the candidates once. Green alone with the expected
  test count turns the gate green, as RC-57. Still red, or the wait runs out with nothing rerun: the merge
  stays `blocked`. Both flags belong to `merge --direct` and are refused without it; they travel in
  `direct.json` (`rerunPolicy`). `LANE_RUN_LOADAVG` stubs the reading (`a,b,c`: one value a reading, the last
  repeated) and `LANE_RUN_RERUN_POLL_MS` the poll, in tests.
- **The tree lock is held during the wait.** The worker keeps the RC-56 lock from launch to `result.json`,
  so another merge into the same tree is refused with exit 3 (or polls with `--wait`) for up to 20 minutes
  more than the gates take. Measured on P-2026-12-14-1403: the worker held the lock about 61 minutes
  without a wait. Releasing the lock for the wait would let another merge land on top of an ungated merge
  commit, so it is held, and the summary says so.
- **result.json.** `rerun`: `{ files, deferred, maxLoad, waitMinutes, load: { afterStart, afterEnd, atRerun, last },
  waitedSeconds, lock: 'held', outcome }`, `outcome` one of `green`, `red`, `wait ran out`; `null` when no rerun
  was due. Before RC-61, `rerun` was the array of the files green alone; `go` reads both shapes. `load`:
  `{ before, afterStart, afterEnd }`. The worker's log carries a `rerun-wait` system line when the wait starts.
- **Failure class, information only.** `failures.before`, `failures.after` and `failures.rerun` list, per red
  file, each failing test `{ test, class }`. The class is `timeout` when its messages contain
  `Test timed out in` or `Hook timed out in`, or when the first one starts with `Error: STACK_TRACE_ERROR` and
  the test ran at least the `testTimeout` of `frontend/vitest.config.ts` (vitest's 5000 when unset); else
  `assertion`. vitest 4.1.4's JSON reporter writes a test timeout as `Error: STACK_TRACE_ERROR` and a stack,
  never the words `Test timed out`. Hook timeouts are not measured on 4.1.4. The class gates nothing: under
  load the scripts tests also fail with assertion-shaped load artefacts (a child killed by its own timeout,
  `expected null to be +0`; a lock message missing), measured on P-2026-12-14-1403.
- **Open point, not a rule: inherited reds measured under load.** A file red on the receiving tip with
  timeouts only, that gains a real assertion after the merge, still reads as inherited (RC-59). Classifying it
  by message is unreliable for the reason above, so nothing gates on it; `load.before` and `load.afterStart`
  / `load.afterEnd` make an inherited red measured under load visible in `result.json`.

## Suite slot, load net of our own suite, handoff checks (RC-67, P-2026-12-15-1630)

Amends RC-57 (start admission), RC-60 (the automatic handoff) and RC-61 (the wait). Tests in
`laneRunSuiteSlot.test.ts` and `laneRunHandoffChecks.test.ts` under `frontend/scripts/hooks/__tests__/`.

- **Measured.** One full vitest suite alone drives the 1-minute load to 55-88 on this 8-core Mac (sampled
  every 15 s on 2026-12-15, report §2c says about 63); the scripts-scope suite (43 files) holds it at 17-22.
  The 1-minute average decays with a 60 s time constant: after a suite at 63 ends, its own share takes about
  69 s to fall under 20 and 124 s under 8.
- **The slot.** At most one suite of `lane-run` runs at a time on this Mac. The `direct-run` worker's
  before-, incoming- and after-suites (both scopes), a fenced run of more than 5 files, and the RC-61 rerun
  when it is deferred by load or has more than 5 files take `~/.jjodel-lanes/locks/suite.slot/`
  (`owner.json`: slot, tree, pid, promptId, command, started, token), broken when stale by the tree lock's
  rule (holder pid dead). A held slot is polled every 15 s (`LANE_RUN_SLOT_POLL_MS` in tests); the wait goes
  to `result.json` `slot.waits` (`{ suite, holder, seconds }`), to `board/lock-events.jsonl` (kind
  `suite-wait`) and to the summary (`Suite slot (RC-67): waited ...`). Release writes
  `locks/suite.last.json` (`{ at, load, promptId, suite }`, the load at the suite's end).
- **No deadlock with RC-56.** The slot is taken only by the worker, after it holds the tree lock, and the
  slot's holder never asks for a tree lock; a worker waiting for the slot holds a tree lock nobody holding
  the slot needs.
- **Not covered.** Suites a session runs through `run-quiet` do not take the slot: `lane-run.mjs` runs its
  main on import, so the code would need a shared module (`frontend/scripts/suite-slot.mjs`), and a
  session's shell call ends at 10 minutes, so its wait would need a bound under that. The RC-61 wait sees
  those gates by `ps` instead.
- **Start admission.** While a live holder has the slot the limit is 90 (`LOAD_CEILING`: above one suite,
  below two; a larger `--max-load` wins); otherwise `--max-load` (20) plus the residual share of the last
  suite, `min(load at its end, 63) * exp(-dt / 60 s)`. A deferral prints, as before, `deferred: load <x>
  above <limit>` (with the reason in parentheses when the slot or a residual set it) and appends
  `{ at, prompt, load, limit, reason, slot, residual }` to `~/.jjodel-lanes/board/deferred-starts.jsonl`.
  The alternative, the load minus 63 per running suite, was rejected: it masks up to 63 of foreign load while
  a suite ramps up and goes negative after it ends.
- **The RC-61 wait.** The worker takes the slot first, then reads every poll: the load, the lane gates
  running on the Mac (`vitest`, `tsc` or `vite build` by command line in `ps`, its own pid excluded;
  `LANE_RUN_GATE_COUNT` stubs the count as `a,b,c`, and with the load stubbed and no count it reads 0), and
  the residual share. It reruns when no lane gate runs and the load minus the residual is at most
  `--rerun-max-load`; `--rerun-wait` still caps it. `result.json` `rerun` gains `load.residual`, `gates` and
  `slot` (`held` or `null`).
- **Automatic handoff.** The seal of `after-exit` (and `wait --continue-on-ceiling`) checks six conditions
  and names each that fails, with the values compared, in the message and in `continuation-refused.json`
  `checks: [{ name, detail }]`: `session` (handoff Session vs the lane's), `head` (handoff Head vs the
  worktree HEAD), `base` (a full sha), `fresh` (`handoff.md` written after `ceiling-stop.json`'s `at`),
  `untracked`, `diff` (`handoff.diff` equal to `git diff --binary <Base>`; not compared when `base` fails).
  Untracked files git does not ignore, regular and resolving inside the worktree, are the lane's new files:
  they pass, `handoff-new.json` holds `{ schema: 1, files: [{ path, blob }] }`, `handoff-new.diff` their
  content (`git diff --no-index --binary /dev/null <path>`), the seal `newFiles`, and the fresh input lists
  them. Nothing stages or commits them. Both files are removed by a seal with no new file. `untracked`
  still fails for a symlink or a path leaving the tree, a non-regular file, and an ignored file the Read
  windows name (the diff cannot carry it); ignored files the handoff does not name (build outputs,
  `.agent-logs/`) change in every lane and are not checked.

## The tree lock for every trunk writer, push after resolve and GO (RC-62, P-2026-12-15-1430)

Amends RC-56 (the lock) and RC-57 (the push). Tests in `frontend/scripts/hooks/__tests__/laneRunTrunkLock.test.ts`.

- **The pre-commit hook.** `frontend/scripts/hooks/git/pre-commit.mjs`, Node built-ins only. For a commit in a
  tree (the realpath of the hook's cwd, the worktree root) whose lock `~/.jjodel-lanes/locks/<hash>.lock/` is
  held by a live holder, it refuses unless the committer is the holder: the committer is
  `LANE_RUN_LOCK_HOLDER` (a Prompt-ID), else the lane folder of `JJODEL_LANE_LOG`, else `unknown`; the holder
  is the lock's `lane`, else its `promptId`. The refusal is one line on stderr naming the holder, its chat and
  command, since when, the committer, and what to do (wait, `lane-run status <id>`, or `git commit
  --no-verify`, the human override). No lock, a stale or released lock (the rule of `lane-run`'s lock state),
  or another tree: it passes and prints nothing. `launch` sets `LANE_RUN_LOCK_HOLDER` for every session and
  worker; `merge` sets it for its own commits under the lock. Chats commit as before and are refused only
  while a lock is held on the tree they commit in.
- **Installed form.** `lane-run install-hooks` writes `<hooks>/jjodel-pre-commit.mjs` (a copy of the
  versioned script) and the shim `<hooks>/pre-commit`, which carries the marker `jjodel-lane-lock
  pre-commit`, fails open (no node, a crash of the script) and maps only the refusal exit (42) to 1.
  `<hooks>` is `git rev-parse --git-path hooks`: the common git dir, so every worktree of the repository,
  `core.hooksPath` honoured. A pre-commit without the marker is never overwritten (refused, exit 2, the file
  named); other hooks there, `pre-push` included, are not touched. `--check` prints `hooks: ok|missing|
  outdated|foreign <path>` and exits 1 unless `ok`. `merge` and `start` print one `hooks: check failed
  (<state>)` line when it is not `ok`, and go on. Cost: about 90 ms a commit, 10 ms over a bare node start
  (measured 2026-12-15 at load 9). The chat installs it in `~/jjodel` after the merge of this lane.
- **Session lanes in the trunk tree.** `start`, `resume` (the GO included) and `resume --fresh` (the
  after-exit continuation included) whose worktree has `alfonso-frontend-jjtl` checked out, the receiver of
  `merge --into`, take the RC-56 lock before writing anything: exit 3 while another holds it or a lane runs
  there, `--wait <seconds>` as `merge`. The lock passes to the launched run and reads released once
  `exit.txt` is written; after-exit removes it. A lane in its own worktree, the receiver of `--trunk-into`
  included, takes none; the session of `merge --launch` inherits the merge's lock instead of claiming again.
- **Lock events.** `~/.jjodel-lanes/board/lock-events.jsonl`, one JSON line per lock wait (after a claim that
  polled) and per busy refusal, `lane-run`'s and the hook's: `{ at, tree, holder, asker, kind, seconds }`,
  `kind` one of `wait`, `refused`, `hook-refused`. Writing it never fails a commit or a merge.
- **Push after a resolve.** `resolve` on a direct merge (`direct.json` in the lane folder) whose merge commit
  stands and whose only red gate was vitest pushes as the green path does: `pushAfterMerge` on the plan of
  `direct.json`, so the same refs, the same `PUSH_POLICY` refusals and the merge's `--no-push`. Any other red
  gate prints `push: none: ...` and pushes nothing. `push.txt` and `result.json` `push` hold the outcome.
- **Push after the GO of a session merge.** `go` on a merge lane that ran as a session (`merge.json` of `merge
  --launch`, else a prompt titled `# Prompt: merge X into Y` or `X takes the trunk` with `Lane: full (merge`)
  plans the push in the foreground into `go-push.json`; the wrapper hands the exit to after-exit, which
  pushes the trunk and the merged branch once the run ended on `Outcome: done` (after the closure commit) and
  writes `push.txt` and `push.json`. Another outcome pushes nothing; a refused GO plans nothing.
- **The record, no longer a trial (RC-71, P-2026-12-16-1005).** The trial of ten ended on 2026-12-16 with ten
  pushes of ten `pushed` (seven `go`, one `resolve`, two `go-resolved`), and Alfonso made the push permanent.
  Each pushed or failed push of the three paths is still appended to `~/.jjodel-lanes/board/push-trial.json`
  (`path` `resolve`, `go` or `go-resolved`, Prompt-ID, at, state, refs, lines), with no cap: the file past ten
  entries is valid, and the re-measure of 2026-12-29 counts pushes by path from it. A record that is unreadable
  or cannot be written is left as it is and never blocks the push: one line `record: not written, <file> ...;
  the push stands (RC-71)` goes to `push.txt` and to the `lines` of the result's `push`. Unchanged: inside a
  Claude Code session (`CLAUDECODE=1` or `JJODEL_LANE_LOG`) none pushes (RC-19); `PUSH_POLICY` refuses `main`,
  `master`, `release*` and `auto/*`, which stay Alfonso's (RC-57); only the receiving and the merged branch;
  `--no-push` honoured; a refused or failed push is recorded and reported, never retried by itself.
- **Closure after a resolve (RC-70, P-2026-12-16-0100).** `go` on a direct merge that exited blocked, whose merge
  commit stands and that holds `resolved.txt`, makes the closure commit all the same: the Status gains
  ` · resolved: <the line of resolved.txt>` before the smoke, the entry reads `Regressions: unknown.` and its
  Notes open with `Blocked (red: <gates>), resolved: <line>.`. After the commit it pushes under the rule of
  resolve (vitest the one red gate, never from a session; no cap since RC-71), so the push carries the
  closure commit; the record logs it as `go-resolved`. Without `resolved.txt` the refusal `no closure over
  it` is unchanged.
- **Push of the closure of a green direct merge (RC-72, P-2026-12-16-1120).** After the closure commit of a
  direct merge whose gates were all green, `go` pushes the receiving branch alone (the merged branch is not
  pushed again), through the same `closurePush` as the resolved closure, on the plan of `direct.json`
  (`PUSH_POLICY`, `--no-push`), never from a session. It pushes only when the closure sits on the tip the
  worker left, the merge commit or its rotation commit; a commit landed after the merge keeps the closure
  local, with `push: none: the closure of a direct merge pushes only over the tip the merge left, ...`. The
  record logs it as `go-direct`; `push.txt` and `result.json` `closurePush` hold the outcome, the merge's own
  `push` is kept. A merge whose own push failed (blocked, every gate green) is closed after `resolve` and takes
  the same push; a merge whose push the plan refused is closed and pushes nothing.
- **Every push of `go` carries only the merge's own commits (RC-73, P-2026-12-16-1250).** One rule for the
  reader: a push of `go` carries the commits of the merge it closes and nothing else. The resolved closure
  (`go-resolved`) now takes the tip guard of `go-direct`, one guard in `closurePush`: it pushes only when the
  closure sits on the merge commit (or its rotation commit); a commit landed on the receiving branch after the
  merge, before or after `resolve`, keeps the closure local, with `push: none: the closure of a direct merge
  pushes only over the tip the merge left, <tip>; it sits on <foreign tip>, ...`, nothing recorded and
  `result.json` `push` left as `resolve` wrote it. The GO of a session merge (`go`): the launch wrapper writes
  the HEAD of the run's tree to `exit-head.txt` before the exit code, at every exit (removed at each launch), so
  the tip the session left at its hard stop is on record; `go` plans the push only when the tree is still at it,
  otherwise it prints `push: none: the GO of a session merge pushes only over the tip the session left at its hard
  stop, ...`, writes no `go-push.json` and pushes nothing. No lane run is alive between the hard stop and `go`,
  and the GO's own run holds the RC-56 lock of a trunk tree (RC-62), so the commits it makes are its own. A lane
  whose last run predates RC-73 has no `exit-head.txt` and pushes as before, with one `push: tip guard: ...`
  line. Unchanged: what `resolve` itself pushes, the refusals (session, `PUSH_POLICY`, `--no-push`), the record and
  its paths. Open: the merged branch the resolved closure and the session GO push along with the trunk is pushed
  by name, without a tip guard of its own. Tests in `laneRunDirect.test.ts` (two) and `laneRunTrunkLock.test.ts`
  (one); the rotation commit as the merge's own stays covered by `laneRunVerifiedGates.test.ts`.

## Before-suite cache (RC-63, P-2026-12-15-1530)

Amends RC-59: in the `direct-run` worker the receiving tip's red files may come from a cached record instead of
a live before-suite. The incoming suite, the after-suite, the RC-59 comparison and the RC-61 rerun are unchanged.
Tests in `frontend/scripts/hooks/__tests__/laneRunSuiteCache.test.ts`.

- **What tests read outside `frontend/`** (survey of 2026-12-15, the reason for the key):
  `scripts/gates/__tests__/decisionsQuery.test.ts:279` and `docsDigest.test.ts:222` read `docs/decisions.md`;
  `scripts/hooks/__tests__/laneTracking.test.ts:120-121,297,574` read `docs/harness/fronts.json`, the board
  config and every `docs/log-inbox/*.md`; `agentModels.test.ts:16,153,161` read `.claude/settings.json`, the
  agents and the skills; `jjel-path-parity.test.ts:48` resolves the repo root; the hook tests run with the repo
  root as cwd (`hookRunner.ts:17`), and `bash-guard` reads the live tree's git state (`MERGE_HEAD`,
  `CHERRY_PICK_HEAD`, `REVERT_HEAD`), which is fixed at before-suite time because the worker merges after it.
  The oracle tests `skipIf` the nuXmv binary is absent (`counterexample.test.ts:34`). No test found reads
  `docs/prompts/`, the prompt log, its archive or `docs/sessioni/` (patterns `prompts|claude-code-log|sessioni`
  next to a repo-root, `import.meta`, `__dirname` or `process.cwd()` path, 759 test files: 0 hits), the
  network (the `gh` of `autoIntake` is stubbed) or the history of the live `.git`.
- **The key.** A sha256 over: the tree shas of every root entry of the receiving tip, and of every entry of
  `docs/` except `docs/prompts/`, `docs/claude-code-log.md`, `docs/claude-code-log-archive.md` and
  `docs/sessioni/`; the scope (`full` or `scripts`); the tree path and the checked-out branch; the day (the
  clock, at day granularity); the engine (`process.version`, the version in
  `frontend/node_modules/vitest/package.json`, the nuXmv binary of `NUXMV` or `~/.local/bin/nuXmv` by size and
  mtime); the blob of `frontend/vitest.config.ts`; the hash of the environment variables matching
  `JJODEL_`, `NUXMV`, `OL_`, `OPSEM_`, `TLM_`, `NODE_`, `TZ`, `LANG`, `LC_`, `VITEST`, `CI`, minus the per-lane
  `JJODEL_LANE_LOG`, `JJODEL_LANE_LOG_FROM`, `LANE_RUN_LOCK_HOLDER` (names recorded, values never). The tip sha
  is recorded, not keyed: a prompt commit changes it and nothing a test reads. `docs/log-inbox/` is keyed, so
  a log entry committed on the trunk changes the key.
- **Fenced, not keyed.** A tree that is not its commit (a tracked change or an untracked file outside the
  unkeyed paths), or a gitignored `*.test.ts` under `frontend/src` or `frontend/scripts`, runs the before-suite
  live: `before.cache` is `off: <reason>` and nothing is written. `merge --direct` already refuses a dirty tree,
  so the ignored test file is the fence that can fire.
- **Hit and miss.** A record `~/.jjodel-lanes/board/suite-cache/<key>.json` is a hit only when it parses, is
  marked complete (written whole after a run that ended) and holds every test file the scope expects; it is
  copied as `vitest-before.json`. Anything else is a miss: the before-suite runs live and the record is written.
- **Never under load.** A run whose 1-minute load at its start or end was above `MAX_LOAD` (20), or could not be
  read, is not written (`not-written: load`): its reds may be load artefacts, and every later merge would inherit
  them as already red. A run missing an expected file is `not-written: incomplete`. The end reading uses
  `readLoad.peek()`, so the RC-61 readings keep their order.
- **Live check.** On a hit one draw in 4, one in 10 after 20 `agree` lines in `checks.jsonl`, never zero, runs
  the before-suite live anyway (`randomInt`; `LANE_RUN_SUITE_CHECK_DRAW=always|never` fixes it in tests, as
  RC-58's `LANE_RUN_CACHE_DRAW`). It compares the red state and the test count of every file and appends
  `{ at, promptId, key, from, outcome, files, load }` to `~/.jjodel-lanes/board/suite-cache/checks.jsonl`:
  `agree`; `differ` at load 20 or less, which deletes the record and prints one `suite-cache:` warning line;
  `inconclusive` under load. The live result is used whenever the check ran. A deleted record is rewritten by
  the next miss.
- **Housekeeping and flag.** Records older than 14 days (by their `at`) go at write time.
  `merge --direct --no-suite-cache` forces a live before-suite and writes nothing; without `--direct` it is
  refused. `lane-run status --all` is unchanged.
- **result.json.** `before`: `{ cache, key, written, load: { start, end } }`, `cache` one of `hit`, `miss`,
  `not-written: load`, `not-written: incomplete`, `off: <reason>`; on a hit also `from` (the Prompt-ID that wrote
  the record), `at` and `check` (`null`, or `{ outcome, rate, files }`). `load` keeps its RC-61 shape.
- **After-suite records (RC-64, P-2026-12-15-1615).** The receiving tip of the next merge is, in the common case,
  the previous merge commit plus its closure commit (an inbox entry and a prompt's Status). So the after-suite of
  a direct merge writes a record too, under the merge commit's key computed before it runs (the tree is its
  commit then), when it is complete and its load at start and end was 20 or less, whatever the gate's outcome:
  the record holds reds and counts. The RC-57/RC-61 rerun's files that came back green alone, with the load at
  the rerun's start and end 20 or less, replace their entries in it (`folded`). `result.json` `afterRecord`:
  `{ cache, key, base, written, folded }`, `cache` one of `written`, `not-written: load`, `not-written:
  incomplete`, `off: <reason>`. `--no-suite-cache` turns it off as well.
- **Fenced paths (RC-64).** The key splits into a base key (everything above except the fenced paths, plus the
  fence table) and, per fenced path, its tree sha. Records are `<base>.json`, version 2 (version 1 records are
  ignored and pruned at 14 days). The table, `SUITE_CACHE_FENCES` in `lane-run.mjs`, holds one fence:
  `docs/log-inbox` → `scripts/hooks/__tests__/laneTracking.test.ts` (`:574`). A fence must be a root entry or a
  `docs/` entry of the key, else its container still keys it (a miss, never a wrong hit). A record whose base
  matches and whose fenced shas differ is a **partial hit**: the readers of the differing fences that the scope
  expects run alone (`vitest-fenced.json`), their entries replace the record's in `vitest-before.json`, and
  `before` holds `cache: 'partial'`, `fenced` (the differing paths), `ran` (the readers), `source` (`before` or
  `after`, the suite that wrote the record) besides the hit fields. More than 10 readers (`LANE_RUN_SUITE_FENCE_MAX`
  lowers the bound in tests), a record whose fences cannot be told, or a reader missing from the live run is a
  miss. A partial hit writes no record. The RC-63 live check draws on partial hits as on hits; `checks.jsonl`
  lines carry `cache`. `laneTracking.test.ts` writes only to temporary directories, so its result does not
  depend on other test files.
- **The reader guard (RC-64).** A test in `laneRunSuiteCache.test.ts` walks the test files of `frontend/src` and
  `frontend/scripts` and takes as a reader of a fence every file with a line naming the fence's last segment next
  to a live-repo root (`REPO`, `ROOT`, `repoRoot`, `process.cwd()`, `__dirname`, `import.meta`, `'..'`); the set
  must equal the table lane-run keys (from `before.parts.fences`). Fixture writes (`dir`, `repo`, `worktree`) are
  not readers. A reader that splits the root and the path over two lines, or reads the inbox through a module, is
  not seen: the RC-63 survey above is the other half of the evidence, and a new fence or reader needs both.

## Compact profile (RC-65, P-2026-12-15-1645)

- **Off by default, one machine, not versioned.** `~/.jjodel-lanes/compact.json` (`<lanes root>/compact.json`)
  holds `disableSynced` (synced plugin names, `lane` refused), `batchReads` (boolean) and, from RC-70,
  `disableConnectors` (boolean). The first adds `--settings {"enabledPlugins":{"<name>@synced":false}}`, the
  second one `--append-system-prompt` sentence, the third `"disableClaudeAiConnectors": true` to the same
  `--settings` object (alone when `disableSynced` is empty or absent), to the four Claude launches: start,
  resume, the fresh continuation and the fresh Phase 2. The lane's `compact` carries `disableConnectors` only
  when true, so a file without it records what it recorded before. Any other key or shape makes the file
  invalid: one `lane-run: ignoring <file>: ...` line on stderr and the original arguments.
- **Sticky per lane.** `start`, merge sessions included, reads the file. `resume`, `go`, `resume --fresh`,
  `after-exit` and the fresh Phase 2 inherit the `compact` of the lane's last `runs.jsonl` line; none there
  means none now. Creating or editing the file never changes a lane already started, so a resumed session keeps
  its prompt cache and every lane belongs to one arm of a comparison.
- **Off always wins.** A missing, unreadable or invalid file, or `LANE_RUN_COMPACT=0`, gives the original
  arguments at any launch; the line it appends carries no `compact`, so the lane stays off once the file is back.
- **One object.** Each launch resolves the profile once, before its `appendRun` (`resume --fresh` appends before
  launching, the others after), and passes the same object to the arguments and to the `runs.jsonl` line.
- **Measured** by the chat on 2026-12-15, Claude Code 2.1.326, `bypassPermissions`, one session each way, both
  options on: skills 63 to 40, MCP servers 5 to 0, first context 45 113 to 41 959 tokens; the project hooks still
  fire (`bash-guard` denied a `git push --dry-run` in both). A check, not a rate.
- **Connectors measured** (RC-70) on 2026-12-16 with a throwaway `claude -p` in a temporary directory and
  `lane-run`'s flags, one run each way: first-call context 31 933 tokens without the key, 25 897 with
  `disableClaudeAiConnectors` (-6 036), the claude.ai servers gone from the init event. A check, not a rate.

## Findings injection and the tier rule (RC-70, P-2026-12-16-0100)

- **What selects a finding** (amends RC-58). A finding of `npm run findings`, verified or stale, is injected
  in `## Findings in scope` only when one of its `rests_on` or `depends_on` paths is named in the prompt's DOVE
  or `## RIFERIMENTI`, as a path or as a directory that contains it. A sentence that forbids (opening on No,
  Not, Nothing, Never or Do not, with no except, but, unless or apart from) selects nothing, nor does a whole
  tree: a directory of at most two segments (`docs/`, `frontend/src/`, `docs/harness/`). The rest of the prompt
  selects nothing.
- **The cap.** The block holds at most 4 000 bytes (`CACHE_CAP`): findings ordered by their report's
  Prompt-ID, most recent first, kept while the block and one line `left out by the 4000-byte cap, older
  reports: <ids>` fit. `start` prints `findings: N injected, B bytes[, M left out by the 4000-byte cap]`;
  `cache-check.json` and the sampled check (1 in 4) see only the kept findings. Never skip Phase 1, unchanged.
- **The tier rule reads writes** (amends RC-32). `tierRule` counts the paths the DOVE writes (`doveWrites`),
  not those it mentions: a sentence that opens on a prohibition as above, or on «Read» without a write verb,
  writes nothing. Any other sentence counts as a write, so heavy stays the answer when in doubt. The RC-45
  draw eligibility keeps reading every DOVE path.

## Rule triggers (B4, P-2026-10-18-1420)

- `docs/harness/rule-triggers.json`, schema 1: entries `{ glob, docs, why }`, a doc being `<repo path>[#<heading fragment>]`; one entry per nested `CLAUDE.md`, glob `<its directory>/**`. The root `CLAUDE.md` has none (it loads by itself).
- `frontend/scripts/hooks/rule-trigger.mjs`, PreToolUse on `Edit|Write|NotebookEdit`: the first write of a session under an entry's glob is denied with the entry's docs named (read them, retry the same write), once per session and entry (marker `jjodel-rule-trigger-<session_id>.json` in `os.tmpdir()`); fails open. Registered in `.claude/settings.json` by B7 (P-2026-10-18-1655), after `critical-zone.mjs` in the `Edit|Write|NotebookEdit` entry.
- `npm run check:triggers`, when you touch the map or add a nested `CLAUDE.md`: fails on a missing doc or `#fragment`, a glob matching no tracked file, a nested `CLAUDE.md` no entry covers, a duplicate glob; exit 2 on a map that is not JSON or not schema 1.

## Context ceiling (B8b, P-2026-10-18-1530; RC-51)

- `frontend/scripts/hooks/context-ceiling.mjs`, PreToolUse on every tool (AM-8, report §7.3). Source: `JJODEL_LANE_LOG` when set and readable, else the hook input's `transcript_path`; the measure is input + cache_read + cache_creation of the latest main `assistant` event, read from a 512 KB tail. Thresholds soft 200000, hard 250000, ratified by RC-51 (2026-10-18, B8c), overridable by `JJODEL_CONTEXT_SOFT`/`JJODEL_CONTEXT_HARD`; a change of the defaults needs a ratified row.
- Lane session (lane folder by `session.txt` under `~/.jjodel-lanes/`, or `JJODEL_LANES_DIR`): at soft, once per session (marker `jjodel-context-ceiling-<session_id>.json` in `os.tmpdir()`), deny naming `handoff.md`, `handoff.diff` and `Outcome: hard-stop`; at hard, deny all but the handoff writes and one unchained `git status`/`git diff`. Interactive session: once at soft, no hard stop. Fails open. Registered by B7 (P-2026-10-18-1655, merge `b93c3fd46`) in `.claude/settings.json`, its own PreToolUse entry with matcher `*`.
- Under `claude -p` the measure lags one call: at the first PreToolUse of a fresh session the transcript does not exist yet (fail open), and at call n the transcript holds the `assistant` events of calls 1..n-1 only. The first call of a session is never stopped, and calls issued in parallel in one message are all measured on the previous call (B7; ticket for B8a).
- Read windows (RC-60, P-2026-12-14-0010): `handoff.md` has seven sections, the seventh `## Read windows`, one line per file `- <path> lines a-b[, c-d] blob <sha>` or one line `none: <reason>`. `lane-run handoff` refuses a seal without the section, with a malformed line, or with a blob that differs from `git hash-object <path>`; the hook allows `git hash-object <path>...` above hard (paths only, no flag). A mechanical handoff writes `none: not recorded (mechanical handoff)`.
- Continuation without the chat (RC-60): the detached wrapper runs `lane-run after-exit <Prompt-ID>` when the provider exits with `ceiling-stop.json` in the lane folder (marker `after-exit.pending` meanwhile, which `wait` counts as live). It starts `resume --fresh` from the sealed handoff (runs line `trigger: after-exit`), resealing a seal that names the previous session. Cap: three continuations per lane, counted in `runs.jsonl` by reason `context-ceiling continuation`, binding a manual `resume --fresh` too; the fourth ceiling writes `ceiling-blocked.json` and the lane state reads `Outcome: blocked`. A refusal writes `continuation-refused.json`, since RC-67 with the failed conditions by name in `checks`; the lane's new untracked files pass ("Suite slot, load net of our own suite, handoff checks" above). `LANE_RUN_AFTER_EXIT=0` disables it.
- Phase 2 fresh (RC-60): `resume` after a run that exited 0 with `Outcome: hard-stop` and wrote a `docs/discovery/` report, tracked and clean at HEAD, starts a fresh session (prompt + report + Phase 2 message, the run's `--model`; runs line kind `fresh`). `go` keeps the session.

## Settings env and agent models (AM-1, B7, P-2026-10-18-1655)

- `.claude/settings.json` `env`: `JJODEL_LIGHT_MODEL` `claude-sonnet-5-5` (read by `lane-run` for the light tier, which otherwise falls back to the constant with `light model: constant (settings env not set, B7)`) and `JJODEL_REPORT_MODEL` `claude-haiku-5-5`. Never `JJODEL_CONTEXT_*`: those belong to a launch, not to the project.
- `.claude/agents/`: `explorer.md`, `Explore.md` (overrides the built-in) and `general-purpose.md` (overrides the built-in, every tool kept) all name `model: claude-sonnet-5-5`, the full ID, equal to `JJODEL_LIGHT_MODEL`. The agent `model` field accepts the full ID, and a project agent with a built-in's name overrides it (measured in B7). `agentModels.test.ts` compares the agent and skill files with the settings keys (B8c).
