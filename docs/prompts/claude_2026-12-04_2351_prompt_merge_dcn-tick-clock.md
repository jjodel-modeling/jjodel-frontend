# Prompt: merge dcn-tick-clock into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-04-2351
Chat: C-2026-12-01-2232
Request: https://claude.ai/code/session_01DQt9R4MnKEBfh2e5hR1RMG (merge of dcn-tick-clock launched by chat C-2026-12-01-2232)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-04 · lane merge · 9481b346d · gates: vitest 3 reds that predate the branch (dcnToEsm slow timeouts x2, dataManagerPicker vs 34cfb9217), check:docs B and D that predate it, check:addonly on 73cd55fb9 (another session, not this merge); the lane reset the trunk, the chat fast-forwarded it back to 73cd55fb9 and resolved; visual check owed (Alfonso on 3001)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-2351 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `9b66e6de1`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-tick-clock` into the trunk with one merge commit, `--no-ff`, of the explicit sha `09e30fd3e`, in the shape of `ae223b3d2` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `14facd929`. The branch carries, on top of the base, 4 commits:

- `09e30fd3e` docs: Status flip of P-2026-12-04-1945
- `694bfba0d` docs(log): inbox entry for dcn-tick-clock (P-2026-12-04-1945)
- `5475aa206` feat(sim): a Clock can press dcn-tick on a DCN run, empty ticks idle (P-2026-12-04-1945)
- `5bb61e378` docs(discovery): dcn-tick on a board Clock, Phase 1 (P-2026-12-04-1945)

The trunk carries, since the base, 19 commits:

- `9b66e6de1` fix: compact NumberInput in column hosts, Visibility under the Symbol section
- `9a1df96fe` docs: close merge P-2026-12-04-2039 (syncrtl-example), Status flip and log entry
- `ae223b3d2` merge: syncrtl-example into alfonso-frontend-jjtl (P-2026-12-04-2039)
- `9912326b4` docs: add prompt P-2026-12-04-2039, merge syncrtl-example into alfonso-frontend-jjtl
- `cd8aa635d` docs(log): syncrtl-sv preview size after review (P-2026-12-04-1905)
- `825256809` fix(library): syncrtl-sv preview at 1100 px wide (P-2026-12-04-1905)
- `fed7b716b` docs(log): hw-notation entry for the SyncRTL gallery example (P-2026-12-04-1905)
- `b5b772d08` test(probe): SyncRTL gallery example end to end (P-2026-12-04-1905)
- `32135ccce` docs: close merge P-2026-12-04-1954 (tlm-discovery), Status flip and log entry
- `2858fc905` docs(library): catalog row syncrtl-sv@1 with its sha256 (P-2026-12-04-1905)
- `dea65c183` feat(library): SyncRTL gallery example with its viewpoint and oracle (P-2026-12-04-1905)
- `fe4f00c1f` merge: tlm-discovery into alfonso-frontend-jjtl (P-2026-12-04-1954)
- `d57371e6f` docs: add prompt P-2026-12-04-1954, merge tlm-discovery into alfonso-frontend-jjtl
- `cfd817f60` docs: log entry for the TLM discovery (P-2026-12-04-1906)
- `75818f408` docs(discovery): TLM plan, risks and questions, Q5 (P-2026-12-04-1906)
- `2c69566ca` docs(discovery): TLM split of Brief2SyncRTL and checks, Q3-Q4 (P-2026-12-04-1906)
- `f58fcfcb1` docs(discovery): SyncRTL gallery example conventions (P-2026-12-04-1905)
- `a18c4f218` feat(examples): SyncRTL sources and build of syncrtl-sv.jjodel (P-2026-12-04-1905)
- `f3427473c` docs(discovery): TLM vocabulary and two cases, Q1-Q2 (P-2026-12-04-1906)

Measured by `lane-run merge` at 2026-12-04 23:51, trunk at `9b66e6de1`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 09e30fd3e`: zero conflicts.
- Files changed since the base: 8 on the branch side, 38 on the trunk side; on both sides: none.
- `git diff --name-only 14facd929 09e30fd3e -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `dcn-tick-clock` in `/Users/alfonso/jjodel-w-dcntickclock`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-04-2351/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `09e30fd3e` is the tip of `dcn-tick-clock`; the prompt files of the branch read `Status: eseguito` at `09e30fd3e`; `git worktree list` shows `dcn-tick-clock` only in `/Users/alfonso/jjodel-w-dcntickclock`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 09e30fd3e` (measured above: zero conflicts). `git diff --name-only 14facd929 09e30fd3e -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 14facd929 alfonso-frontend-jjtl` with `git diff --name-only 14facd929 09e30fd3e` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/dcn-tick-clock.md`: the heading `## 2026-12-04 — feat: a Clock can press dcn-tick on a DCN run, empty ticks idle (P-2026-12-04-1945)` once (branch).
   - `docs/log-inbox/hw-notation.md`: the heading `## 2026-12-04 — discovery: Transaction-Level Modeling between Brief and SyncRTL, lane L3` once (trunk).
   - `docs/log-inbox/hw-notation.md`: the heading `## 2026-12-04 — docs: merge tlm-discovery into alfonso-frontend-jjtl` once (trunk).
   - `docs/log-inbox/hw-notation.md`: the heading `## 2026-12-04 — feat: SyncRTL to SystemVerilog gallery example` once (trunk).
   - `docs/log-inbox/hw-notation.md`: the heading `## 2026-12-04 — feat: merge syncrtl-example into alfonso-frontend-jjtl` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 09e30fd3e`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-tick-clock into alfonso-frontend-jjtl (P-2026-12-04-2351)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `09e30fd3e` in `/Users/alfonso/jjodel-w-dcntickclock`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcntickclock`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 9b66e6de1 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn-tick-clock.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-tick-clock merge (P-2026-12-04-2351)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcntickclock`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
