# Discovery 2026-12-13: node 22 also for the 3001 dev server, the lane board and the chat's own gates

- Prompt-ID: P-2026-12-13-1651, `docs/prompts/claude_2026-12-13_1651_prompt_node22_everywhere.md`
- Session: lane session of P-2026-12-13-1651 (id not exposed to the agent)
- Tree: `~/jjodel-w-node22all`, branch `node22-everywhere`, HEAD at start `93b20ab0a`
- Executor: Anthropic Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Re-read the real files.

## 0. Answer in brief

One mechanism serves all three consumers: a new subcommand
`lane-run exec [--engine <path>] -- <command> [<arg>...]`. It resolves the engine with the lookup of
P-2026-12-13-1301 (extracted into `wantedEngine`, shared with `engineSetup`, precedence unchanged), prints
`engine: node vX.Y.Z (<path>)` on stderr, puts the engine's directory first on the PATH (`node` is the engine binary
itself), hands `LANE_RUN_ENGINE` down, and then either replaces itself with the command (`process.execve`, same pid:
what launchd and a kill by pid expect) or, on a node without `execve` (node 23.3.0, the Homebrew default), spawns it,
forwards TERM, INT, HUP and QUIT, and exits with its code (128 + signal number when a signal ended it). Refusals exit 2
before the command starts. No separate wrapper file was needed. The `laneRunLock` `--wait` race is fixed by writing the
fake lane's `exit.txt` only after the merge has printed its first `busy:` line.

The plist and the 3001 start are not changed by the lane: the patch and the commands are in section 4, for the chat.

## 1. How each service starts today (measured 2026-12-13 on the Mac)

- Lane board: `~/Library/LaunchAgents/io.jjodel.lane-board.plist`, `ProgramArguments` =
  `/opt/homebrew/bin/node /Users/alfonso/jjodel-release/frontend/scripts/lane-board/lane-board.mjs --refresh 30`
  (read with `head -n 60`): node v23.3.0. Documented in `frontend/scripts/lane-board/README.md` "launchd agent".
- 3001: pid 23039, `node /Users/alfonso/jjodel-release/frontend/node_modules/.bin/vite --host 127.0.0.1 --port 3001
  --strictPort`, parent 23028 `npm exec vite --host 127.0.0.1 --port 3001 --strictPort`, whose parent is launchd (pid
  1): started by hand and detached, no script and no launchd agent. `~/Library/LaunchAgents` holds no other jjodel
  agent but `io.jjodel.lane-monitor` (native). `frontend/package.json` `start` is plain `vite` (port 3000 from
  `vite.config.ts:53`). No harness doc gave the 3001 command; the nearest is the restart recipe in
  `docs/prompts/claude_2026-09-25_1353_prompt_harness_worktree_isolation.md:49` (`nohup npx vite --port 3001 --strictPort`).
- `node -e 'typeof process.execve'`: `function` on `/opt/homebrew/opt/node@22/bin/node` v22.23.3, `undefined` on
  `/opt/homebrew/bin/node` v23.3.0. `process.execve` takes argv[0] in its args and keeps the pid (probe: the pid
  printed before and after the exec are equal; exit code of the exec'd shell returned).

## 2. What changed

- `frontend/scripts/lane-run.mjs`: `wantedEngine(flag, declared)` (the precedence block of `engineSetup`, moved
  verbatim); `engineSetup` returns early for `exec` (its `--engine` belongs before the `--`, and what follows is the
  command's); `execCommand`; the `exec` dispatch, usage and header entry; `LANE_RUN_EXEC_SPAWN=1` forces the spawn path
  on a node that has `execve` (the tests). `ENGINE_COMMANDS` is unchanged: `exec` never re-execs lane-run itself,
  because a re-exec through `spawnSync` would leave a parent between launchd and the board.
- `frontend/scripts/hooks/__tests__/laneRunExec.test.ts` (new, 6 tests): engine mapping with args, stdout and exit code
  through; bare names resolved engine-first with `LANE_RUN_ENGINE` handed down; `--engine` override with a binary not
  named `node`; refusals (no `--`, no command, missing command, bad `--engine`, engine not installed); same pid under
  `execve` (skipped on a node without it); TERM forwarded and 128 + signal on the spawn path.
- `frontend/scripts/hooks/__tests__/laneRunLock.test.ts`: the `--wait` half of the test spawns the merge
  asynchronously and writes the lane's `exit.txt` when the merge's stdout first shows `busy: <id> is running in`; it
  also asserts the order (busy before `direct: worker started`). The limit is `--wait 60`, an upper bound only.
- `docs/PROTOCOL.md` P16, one sentence in "Launch and resume": a gate the chat runs by hand runs on the same engine,
  `node scripts/run-quiet.mjs LABEL -- node scripts/lane-run.mjs exec -- <command>` from `frontend/`.
- `docs/harness/gates.md` "Running the gates": the exec bullet, the 3001 command and the board's `ProgramArguments`.
- `frontend/scripts/lane-board/README.md` "launchd agent": the plist example now starts the board through `exec`.

## 3. Evidence

- Manual, both nodes (`/opt/homebrew/opt/node@22/bin/node` and `/opt/homebrew/bin/node` v23.3.0 running lane-run):
  `exec -- node -e '...process.exit(5)' a b` prints `v22.23.3 a,b`, exits 5; `exec -- sh -c 'kill -TERM $$'` exits
  143; a missing command and a missing `--` exit 2.
- The P16 form, bootstrapped from node 23:
  `/opt/homebrew/bin/node scripts/run-quiet.mjs exec-gate -- /opt/homebrew/bin/node scripts/lane-run.mjs exec -- sh -c '...; npm run check:scripts'`:
  the log `.agent-logs/exec-gate-*.log` starts with `engine: node v22.23.3 (/opt/homebrew/opt/node@22/bin/node)`,
  `command -v node` is the node@22 binary, `npx -c "node -v"` prints v22.23.3, check:scripts PASS.
- `lane-run merge` restarts the board only when `plistScript` finds the board in the plist: the function, extracted
  from the source and run on the README's new plist example, returns
  `/Users/alfonso/jjodel-release/frontend/scripts/lane-board/lane-board.mjs` (it prefers an argument ending in
  `/lane-board.mjs` over the first `.mjs`, which is now `lane-run.mjs`).
- Mutation bench on `laneRunExec.test.ts` (copy `scripts/_tmp_mut_lane-run.mjs` under `LANE_RUN`, removed after):
  15 of 15 killed: node not mapped to the engine, engine line on stdout, no engine line, engine not first on the PATH,
  `LANE_RUN_ENGINE` not handed down, arguments dropped, spawn on a node with execve, TERM not forwarded, a signal death
  read as 0, exit code dropped on the spawn path, a missing command reaching spawn, no refusal without `--`,
  `--engine` ignored, exec's `--engine` taken by `engineSetup`, a missing engine run on the own node. Unmutated copy
  green. A first run showed one survivor that was a bench error (the mutant matched the same line in `engineSetup`);
  re-anchored on exec's lines, killed.
- Lock race: `laneRunLock.test.ts` run 20 times in a row under four `yes > /dev/null` (script `/tmp/lock-load-1651.sh`,
  through the quiet runner, log `.agent-logs/lock-load-*.log`): 20 passed, 0 failed, loadavg at the end 18.41 18.42
  33.94. The old version was not re-run under load here; the failure it fixes is the one measured on the merge tree
  of P-2026-12-13-1640 (load 300-600).
- Gates: `npx vitest run scripts/` 43 files, 1457 of 1457 passed in 177 s (`.agent-logs/scripts-tests-20261213-201217.log`);
  `npm run typecheck:scripts` exit 0, no `error TS`; `npm run check:scripts` PASS on 187 files; `npm run check:docs`
  4 of 5, B red only on the two 2026-12-04 entries of the active log, as before this lane.

## 4. For the chat: the plist patch and the restart commands

Prerequisite: `~/jjodel-release` carries this branch (after the merge into the trunk and the release update), so that
`/Users/alfonso/jjodel-release/frontend/scripts/lane-run.mjs exec` exists. Check:
`node ~/jjodel-release/frontend/scripts/lane-run.mjs exec -- node -v` prints `v22.x` and an `engine:` line on stderr.

### 4.1 The lane board plist

```diff
--- ~/Library/LaunchAgents/io.jjodel.lane-board.plist
+++ ~/Library/LaunchAgents/io.jjodel.lane-board.plist
 	<key>ProgramArguments</key>
 	<array>
 		<string>/opt/homebrew/bin/node</string>
+		<string>/Users/alfonso/jjodel-release/frontend/scripts/lane-run.mjs</string>
+		<string>exec</string>
+		<string>--</string>
+		<string>node</string>
 		<string>/Users/alfonso/jjodel-release/frontend/scripts/lane-board/lane-board.mjs</string>
 		<string>--refresh</string>
 		<string>30</string>
 	</array>
```

The bootstrap node stays `/opt/homebrew/bin/node` (always installed; it only runs `lane-run`, which then runs the board
on the engine). On v23.3.0 it has no `execve`, so `lane-run` stays the agent's pid and forwards TERM to the board: a
`kickstart -k` or `bootout` stops both. To have the board take the pid instead, bootstrap with
`/opt/homebrew/opt/node@22/bin/node`; the lookup still follows a later `.nvmrc`, but the plist then depends on node@22
staying installed. Recommended: keep `/opt/homebrew/bin/node`.

Apply and restart (`kickstart` does not reread the plist; README "launchd agent"):

```bash
cp ~/Library/LaunchAgents/io.jjodel.lane-board.plist /tmp/io.jjodel.lane-board.plist.bak
# edit the ProgramArguments as above, then:
plutil -lint ~/Library/LaunchAgents/io.jjodel.lane-board.plist
launchctl bootout gui/$(id -u)/io.jjodel.lane-board
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/io.jjodel.lane-board.plist
head -n 3 ~/.jjodel-lanes/board/board.log; tail -n 3 ~/.jjodel-lanes/board/board.log   # an `engine: node v22...` line
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4700/api                    # 200 within 30 s
ps -o pid,command -p $(lsof -tnP -iTCP:4700 -sTCP:LISTEN)                             # the board's node: node@22
```

Rollback: `cp /tmp/io.jjodel.lane-board.plist.bak ~/Library/LaunchAgents/io.jjodel.lane-board.plist`, then the same
`bootout` and `bootstrap`.

### 4.2 The dev server on 3001

```bash
pid=$(lsof -tnP -iTCP:3001 -sTCP:LISTEN); ps -o command= -p $pid; lsof -a -p $pid -d cwd   # check: vite of ~/jjodel-release/frontend
kill $pid; kill $(ps -o ppid= -p $pid) 2>/dev/null                                          # vite, then its `npm exec` parent
cd ~/jjodel-release/frontend
nohup node scripts/lane-run.mjs exec -- npx vite --host 127.0.0.1 --port 3001 --strictPort > /tmp/vite3001.log 2>&1 &
head -n 1 /tmp/vite3001.log                                                                 # engine: node v22...
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3001/                             # 200
lsof -nP -iTCP:3001 -sTCP:LISTEN; lsof -p $(lsof -tnP -iTCP:3001 -sTCP:LISTEN) | grep txt | head -n 1   # node@22
```

Any bootstrap node works: on node 22 the `npx` replaces `lane-run` (same pid); on node 23 `lane-run` stays as the
parent and forwards a TERM. A kill of the vite pid ends `lane-run` as well (it exits with vite's code).

## 5. Dependencies and risks

- `exec` exits with the command's code, and 2 when it refuses before starting it: a command that itself exits 2 is
  told apart only by the `lane-run:` line on stderr.
- On the spawn path (bootstrap node without `execve`) a SIGKILL to `lane-run` leaves the command running (no signal can
  be forwarded); launchd sends TERM first.
- A Ctrl-C in a terminal reaches both `lane-run` and the command (same process group), so the command may see INT
  twice; harmless for vite and vitest, noted.
- `process.execve` is marked experimental in Node; it printed no warning on v22.23.3.

## 6. Questions

None open. The plist edit and both restarts are the chat's, with Alfonso (section 4).
