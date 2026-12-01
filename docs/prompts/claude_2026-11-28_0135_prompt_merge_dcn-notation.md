# Prompt: merge dcn-notation into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-28-0135
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of dcn-notation launched by chat C-2026-11-27-2037)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-11-28 · lane merge · 02c931451 · verifica visiva passata 2026-11-28 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-0135 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `8cc36729e`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-notation` into the trunk with one merge commit, `--no-ff`, of the explicit sha `cf37906a4`, in the shape of `9373d58b9` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `8dbba62ff`. The branch carries, on top of the base, 15 commits:

- `cf37906a4` docs(dcn): layer impact report for R-GV-19 and R-GV-20 before the merge
- `a634d157e` docs(dcn): log entry and Status of rows that wrap (P-2026-11-28-0105)
- `8368d260e` docs(dcn): spec addendum §13 and R-GV-20, rows that wrap (P-2026-11-28-0105)
- `f68e8a572` feat(ir): rows wrap at a maximum width (P-2026-11-28-0105)
- `0f046464b` docs(dcn): discovery of rows that wrap (P-2026-11-28-0105)
- `5f6421a9c` docs(dcn): prompt for rows that wrap at a maximum width (P-2026-11-28-0105)
- `963ba0413` docs(dcn): log entry and Status of partitions below content (P-2026-11-27-2340)
- `a90c93adc` docs(dcn): spec addendum §13 and R-GV-19, partitions below content (P-2026-11-27-2340)
- `348c6a61f` fix(probe): pickViewpoint clicks the syntax chip of the active pane (P-2026-11-27-2340)
- `cac807bdd` feat(ir): partitions start below the container's own content (P-2026-11-27-2340)
- `e8268764f` fix(probe): pickViewpoint clicks the syntax chip (P-2026-11-27-2340)
- `b30dfd607` docs(dcn): discovery of partitions below the container content (P-2026-11-27-2340)
- `ed051acd2` docs(dcn): ratify the class-level concrete syntax, R-DCN-38..43, and prompt for partitions below content (P-2026-11-27-2340)
- `8382072ae` docs(dcn): log entry and Status of the class viewpoint discovery (P-2026-11-27-2058)
- `e8b8c40d0` docs(dcn): discovery of the class-level DCN viewpoint (P-2026-11-27-2058)

The trunk carries, since the base, 4 commits:

- `8cc36729e` docs(sim): STC paper memo, target moved to SoSyM
- `07b0d0640` docs(sim): name the textbook behind request 1 of the STC paper memo
- `10f8ce3f5` docs(sim): state who reads profile constraints in the STC paper memo
- `531371c34` docs(sim): memo with evaluation requests for the STC paper

Measured by `lane-run merge` at 2026-11-28 01:35, trunk at `8cc36729e`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl cf37906a4`: zero conflicts.
- Files changed since the base: 28 on the branch side, 1 on the trunk side; on both sides: none.
- `git diff --name-only 8dbba62ff cf37906a4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-27_2340_prompt_ir_partitions_below_content.md` (eseguito (b30dfd607, e8268764f, cac807bdd, 348c6a61f, a90c93adc)), `claude_2026-11-28_0105_prompt_ir_row_wrap.md` (eseguito (0f046464b, f68e8a572, 8368d260e)).
- `git worktree list`: `dcn-notation` in `/Users/alfonso/jjodel-w-dcn-notation`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `cf37906a4` is the tip of `dcn-notation`; the prompt files of the branch read `Status: eseguito` at `cf37906a4`; `git worktree list` shows `dcn-notation` only in `/Users/alfonso/jjodel-w-dcn-notation`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl cf37906a4` (measured above: zero conflicts). `git diff --name-only 8dbba62ff cf37906a4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 8dbba62ff alfonso-frontend-jjtl` with `git diff --name-only 8dbba62ff cf37906a4` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-GV-19` (branch), `R-GV-20` (branch), `R-DCN-38` (branch), `R-DCN-39` (branch), `R-DCN-40` (branch), `R-DCN-41` (branch), `R-DCN-42` (branch), `R-DCN-43` (branch); control: `- **R-DCN-44**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-27 — discovery: the class-level DCN viewpoint «DCN class diagram» (P-2026-11-27-2058)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — feat: partitions below the container's own content, `content: 'above'` (P-2026-11-27-2340)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — feat: rows that wrap at a maximum width, `TextStyle.wrap` (P-2026-11-28-0105)` once (branch).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit cf37906a4`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-notation into alfonso-frontend-jjtl (P-2026-11-28-0135)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `cf37906a4` in `/Users/alfonso/jjodel-w-dcn-notation`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcn-notation`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 8cc36729e HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-notation merge (P-2026-11-28-0135)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcn-notation`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
