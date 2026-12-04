# Prompt: merge partition-fix into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-28-1613
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of partition-fix launched by chat C-2026-11-27-2037)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-11-28 · lane merge · e90b69b41 · verifica visiva passata 2026-11-28 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-1613 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `bad029e7c`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `partition-fix` into the trunk with one merge commit, `--no-ff`, of the explicit sha `2908b9566`, in the shape of `8945f48fb` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `b6c74fc47`. The branch carries, on top of the base, 14 commits:

- `2908b9566` docs(dcn): R-GV-21 header without nested parentheses, parseRows reads it (P-2026-11-28-1505)
- `f6268c082` docs: Status flip and log entry for partition-fix takes the trunk (P-2026-11-28-1505)
- `98c9bff6f` docs(dcn): R-GV-21 ratified, layer impact at ratification (P-2026-11-28-1505)
- `415919087` merge: alfonso-frontend-jjtl into partition-fix (P-2026-11-28-1505)
- `ee7a8d098` docs: add prompt P-2026-11-28-1505, partition-fix takes alfonso-frontend-jjtl
- `b615b0755` docs(dcn): log entry and Status of the partition first-frame fix (P-2026-11-28-0205)
- `c7401612c` docs(dcn): R-GV-21 and addendum section 14, children read before paint (P-2026-11-28-0205)
- `23f6a58b0` test(probe): partition first-frame gate (P-2026-11-28-0205)
- `196c782f5` fix(ir): containers lay out from children read before paint (P-2026-11-28-0205)
- `b2ae71c37` docs(dcn): discovery note and layer impact for the partition first frame (P-2026-11-28-0205)
- `1d3e04797` docs(dcn): prompt for the partition first-frame fix (P-2026-11-28-0205)
- `69f37ce14` docs(dcn): log entry and Status of the partition first-frame discovery (P-2026-11-28-0110)
- `a98cc2715` docs(dcn): discovery of the partition first-frame size (P-2026-11-28-0110)
- `ba004a750` docs(dcn): prompt for the discovery of the partition first-frame size (P-2026-11-28-0110)

The trunk carries, since the base, 4 commits:

- `bad029e7c` docs: add prompt P-2026-11-28-1603, merge partition-fix into alfonso-frontend-jjtl
- `dfb0fa0d0` docs(dcn): discovery for the DCN to ESM transformation (P-2026-11-28-1545)
- `8bf3aab0d` docs(prompts): file the dcn-esm discovery under the dcn front (P-2026-11-28-1545)
- `ed238cd2e` docs(prompts): discovery prompt for the dcn-esm front (P-2026-11-28-1545)

Measured by `lane-run merge` at 2026-11-28 16:13, trunk at `bad029e7c`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 2908b9566`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 15 on the branch side, 4 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only b6c74fc47 2908b9566 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-28_0110_prompt_partition_first_frame_size_discovery.md` (eseguito (55d22df4d, report docs/discovery/discovery_2026-11-28_partition_first_frame_size.md)), `claude_2026-11-28_0205_prompt_ir_partition_first_frame_fix.md` (eseguito (196c782f5, gate 23f6a58b0, note docs/discovery/discovery_2026-11-28_ir_partition_first_frame_fix.md)), `claude_2026-11-28_1505_prompt_partition-fix_trunk-into.md` (eseguito 2026-11-28 · lane full · 415919087, 98c9bff6f · verifica visiva passata 2026-11-28 (Alfonso, localhost:3005, 14:59)).
- `git worktree list`: `partition-fix` in `/Users/alfonso/jjodel-w-partfix`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `2908b9566` is the tip of `partition-fix`; the prompt files of the branch read `Status: eseguito` at `2908b9566`; `git worktree list` shows `partition-fix` only in `/Users/alfonso/jjodel-w-partfix`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 2908b9566` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only b6c74fc47 2908b9566 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only b6c74fc47 alfonso-frontend-jjtl` with `git diff --name-only b6c74fc47 2908b9566` (measured above: `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-GV-21` (branch); control: `- **R-GV-24**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: partition first-frame size (P-2026-11-28-0110)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — fix: a partitions container is painted at its settled size from the first frame (P-2026-11-28-0205)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: partition-fix takes alfonso-frontend-jjtl, R-GV-21 ratified (P-2026-11-28-1505)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — docs: discovery for the DCN to ESM transformation (P-2026-11-28-1545)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 2908b9566`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: partition-fix into alfonso-frontend-jjtl (P-2026-11-28-1613)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `2908b9566` in `/Users/alfonso/jjodel-w-partfix`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-partfix`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only bad029e7c HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the partition-fix merge (P-2026-11-28-1613)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-partfix`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
