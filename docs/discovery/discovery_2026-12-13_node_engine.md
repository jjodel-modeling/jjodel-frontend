# Discovery 2026-12-13: one node engine for lanes and gates

- Prompt-ID: P-2026-12-13-1301, `docs/prompts/claude_2026-12-13_1301_prompt_lane_run_node_engine.md`
- Session: lane session of P-2026-12-13-1301 (id not exposed to the agent)
- Tree: `~/jjodel-w-nodeengine`, branch `lane-run-node-engine`, HEAD at start `2f6ced8ac`; code commit `492ca1f07`
- Executor: Anthropic Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Re-read the real files.

## 0. Answer in brief

Before this lane every path of `lane-run` ran its children on the node that happened to start it: the chat's PATH
node (v23.3.0 in a Homebrew-first shell) or `~/.local/bin/node` (v26.8.1) as P16 told the chat. Nothing found needs
node 26: the Claude Code binary is native, the CI pins `22.x`, `package.json` declares no engine. So the engine is the
`.nvmrc` major (22), resolved on this Mac to `/opt/homebrew/opt/node@22/bin/node` (v22.23.3). `lane-run` now re-execs
under it, prints `engine: node vX.Y.Z (<path>)`, puts it first on every child's PATH, writes `engine.txt`, and
`status <id>` shows it; `--engine <path>` overrides and says so. The dev server on 3001 and the `lane-board` launchd
job still run node 23.3.0: outside this lane's scope (question 1).

## 1. Hypotheses

1. H1: every child of `lane-run` (sessions, the `direct-run` worker, its gates, chain merges) takes its node from
   `process.execPath`, so one engine fixed at entry fixes them all. **Holds.**
2. H2: some component needs node 26, which would make 22 the wrong choice. **Falsified.**
3. H3: a scheduled job starts `lane-run` on its own node. **Falsified** (no job calls it).
4. H4: the direct merge gates already ran on the engine beside the running node. **Partly**: `findNpm` took the npm
   beside `process.execPath`, but that npm is a `#!/usr/bin/env node` script, so its node came from the inherited
   PATH, which the `launch` of the worker had prefixed (read, see 2.3).

## 2. Findings

### 2.1 Which engine each path used (read, HEAD `2f6ced8ac`)

- `frontend/scripts/lane-run.mjs:355-356` (HEAD): "the child's PATH starts with the directory of the node running
  this script, so the lane's own gates do not meet the node 16 of a bare shell."
- `:371` (HEAD): "Run by: ~/.local/bin/node <tree>/frontend/scripts/lane-run.mjs <command> ..."
- `:574`, `:2010`, `:3417` (HEAD): `const env = { ...process.env, PATH: dirname(process.execPath) + delimiter + (process.env.PATH || '') };`
  (session launch, probe, chain).
- `:2965` (HEAD): `launch(f, process.execPath, o.top, '/dev/null', [SELF, 'direct-run', id]);` and `:3510` the
  chain's `spawnSync(process.execPath, [SELF, 'merge', ...])`.
- `:3163` (HEAD): `const r = spawnSync(npm, args, { cwd, stdio: ['ignore', fd, fd] });`, no `env`: the gates
  inherit the worker's env.
- `docs/PROTOCOL.md:408-409` (HEAD): "run by an absolute node (`~/.local/bin/node`)"; `.claude/commands/lane.md:10`:
  "`node frontend/scripts/lane-run.mjs status --all`", the PATH node.

So `start`, `resume`, `merge` and their workers ran on the node of the caller; the chat's caller differed by shell.

### 2.2 Installed engines and other consumers (measured 2026-12-13 on the Mac)

- `.nvmrc`: `22.12.0`. `/opt/homebrew/opt/node@22/bin/node` v22.23.3; `/opt/homebrew/bin/node` v23.3.0 (the
  first `node` of this session's PATH); `~/.local/bin/node` -> `~/.hermes/node/bin/node` v26.8.1;
  `~/.nvm/versions/node/v18.20.8`. No `$NVM_DIR`, no `$HOMEBREW_PREFIX` set.
- Claude Code: `file -L ~/.local/bin/claude` -> "Mach-O 64-bit executable arm64": native, no node dependency.
- CI: `.github/workflows/dotnet-backend-integration_test-jjodel.yml:24` and `staging_test-jjodel(staging).yml:24`:
  `node-version: '22.x'`. Neither runs the script tests (their `run:` steps build and zip).
- `frontend/package.json`: no `engines` field (`command grep -n '"engines"'` empty; positive control: the same grep
  for `"typecheck:scripts"` finds `:103`).
- Port 3001: pid 23039, `node .../jjodel-release/frontend/node_modules/.bin/vite ...`, its `txt` mapping
  `/opt/homebrew/Cellar/node/23.3.0/bin/node`, parent `npm exec vite`: node 23.3.0.
- launchd: `io.jjodel.lane-board.plist` runs `/opt/homebrew/bin/node .../lane-board.mjs` (node 23, a board, no gate);
  `io.jjodel.lane-monitor.plist` a native app. `command grep -rln "lane-run" ~/Library/LaunchAgents` exits 1;
  positive control `command grep -rln "lane-board"` on the same dir finds the board plist. `crontab -l` exits 1
  (no crontab).

### 2.3 What the lane changed (read, this tree)

- `lane-run.mjs:474` `const ENGINE_COMMANDS = ['start', 'resume', 'handoff', 'go', 'merge', 'probe', 'direct-run', 'chain', 'chain-run'];`
- `:508` `engineCandidates`: nvm versions of the major newest first (numeric), Homebrew `node@<major>` then `node`,
  then the PATH; `findEngine` keeps the first whose `--version` has the major.
- `:563` `engineSetup`: precedence `--engine`, inherited `LANE_RUN_ENGINE`, `.nvmrc` major when the running node
  differs, else the running node; one re-exec (`LANE_RUN_ENGINE_HOP`), refusal with exit 2 when no binary is found.
- `:740` `writeFileSync(f.engine, engineLine() + '\n');` in `launch`, so every session and worker launch records it.
- `:1921` `console.log('engine: ' + (readTrim(f.engine) || '-'));` in `status <id>`.
- `:3132` the worker is launched by `ENGINE.path`; npm, npx and the gate CLIs are looked up beside it.
- `:4167` `const setup = engineSetup(argv);` at the top of `main`.

## 3. Tests (measured on node v23.3.0 running vitest, the engine resolving to node@22)

- `frontend/scripts/hooks/__tests__/laneRunEngine.test.ts`, 7 tests, fake nvm/Homebrew/PATH layouts with fake node
  wrappers: the mapping, the numeric sort, nvm before Homebrew, Homebrew and PATH fallbacks, the refusal, no hop on
  a matching major, the override printed/recorded/shown by status, `--engine` refused on a read-only command and on a
  non-node, an inherited engine kept by a descendant.
- `laneRun.test.ts:370` now asserts the session PATH starts with the directory of the engine in `engine.txt`, not
  of the suite's node.
- `npx vitest run scripts/`: 42 files, 1451 of 1451 passed in 251 s (log
  `.agent-logs/scripts-tests2-20261213-142150.log`). `npm run typecheck:scripts` exit 0, no `error TS`; `npm run check:scripts` PASS on 186 files.
- First run of the suite: 3 `lane-run probe` tests red (20 s timeouts). Cause: the first version also rewrote
  `process.env.PATH` with the engine first, so `onPath('npx')` found the engine's real npx before the test's fake.
  Fixed by leaving `process.env.PATH` alone; the spawn sites (`launch`, `probe`, `chain`) put the engine first.
- Mutation bench on `laneRunEngine.test.ts` (copy under `LANE_RUN`): 15 of 15 mutants killed (no re-exec, string
  sort, no nvm / node@ / PATH lookup, major unchecked, engine.txt unwritten, launch PATH on the own node, override
  ignored, inherited engine ignored, no refusal, lookup on a matching major, `--engine` on a read-only command,
  status without engine, override suffix dropped).

## 4. Dependencies and risks

- The existing lane-run suites run the repository's script, whose `.nvmrc` says 22: on a machine without a node 22
  every `start`/`merge` test refuses. Measured fine on this Mac; the CI does not run them.
- Each engine command on a non-22 node costs one extra node start (the re-exec).
- `requiredRepeats.test.ts` pins were measured on node 26 (trunk reds report §1): lanes now gate on 22, so that file
  stays red in lanes until P-2026-12-13-1300 removes the engine dependence of the corpus.
- The chat's own direct gates (outside `lane-run`) and the dev server on 3001 are not covered.

## 5. Questions

1. Should the 3001 dev server (`~/jjodel-release`, node 23.3.0) and the `lane-board` plist move to node@22 too?
2. Should P16 tell the chat to run its direct gates through `lane-run` or with `/opt/homebrew/opt/node@22/bin`
   first on PATH?
