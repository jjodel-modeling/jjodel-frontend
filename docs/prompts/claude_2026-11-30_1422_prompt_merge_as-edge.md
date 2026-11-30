# Prompt: merge as-edge into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-30-1422
Chat: C-2026-11-29-1405
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (merge of as-edge launched by chat C-2026-11-29-1405)
Lane: full (merge; 2 conflicts: `docs/decisions.md`, `docs/log-inbox/multi-tab.md` measured)
Status: eseguito 2026-11-30 · lane merge · a2c9177c7 · verifica visiva passata 2026-11-30 (merge gates green per result.json, eight of eight; as-style probe 89/89 on the branch; Alfonso's visual GO on edges-before.png and edges-default.png, 2026-11-30 14:04; no browser smoke on 3001 by the chat)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1422 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `baebff868`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `as-edge` into the trunk with one merge commit, `--no-ff`, of the explicit sha `5f954f07a`, in the shape of `4a6a6c2f5` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `7f541bb5d`. The branch carries, on top of the base, 3 commits:

- `5f954f07a` docs: Status flip, log entry and R-MT-46 for the edge ink (P-2026-11-30-1338)
- `ea128e753` test(probe): edge ink of the abstract syntax in as-style-probe (P-2026-11-30-1338)
- `619d17413` feat(editor-v2): generalizations in neutral-500 under the node styles (P-2026-11-30-1338)

The trunk carries, since the base, 14 commits:

- `baebff868` docs: Status flip and log entry for the as-look merge (P-2026-11-30-1409)
- `16d170039` docs: Status flip and log entry for the dcn-esm merge (P-2026-11-30-1342)
- `4a6a6c2f5` merge: as-look into alfonso-frontend-jjtl (P-2026-11-30-1409)
- `ef58bbc74` docs: add prompt P-2026-11-30-1409, merge as-look into alfonso-frontend-jjtl
- `5dfa3bb8a` merge: dcn-esm into alfonso-frontend-jjtl (P-2026-11-30-1342)
- `6ac43e59c` docs: Status flip, log entry and R-MT-45 for P-2026-11-30-1343
- `bf3fdfa3a` feat(editor-v2): node style and color set as per-tab view prefs (P-2026-11-30-1343)
- `80da2af3c` docs: add prompt P-2026-11-30-1342, merge dcn-esm into alfonso-frontend-jjtl
- `0fe6c9032` docs: add prompt P-2026-11-30-1343, node style and color set as per-tab view prefs
- `2ea59d592` docs: log entry for the dcn_to_esm planner (P-2026-11-30-1320)
- `5c4ad702b` feat(dcn): dcn_to_esm planner (P-2026-11-30-1320)
- `0f410e95a` docs(decisions): R-DCN rows for dcn_to_esm (P-2026-11-30-1320)
- `f414c0b43` docs: log entry for the dcn_to_esm discovery (P-2026-11-30-1215)
- `f2274c4d2` docs(discovery): dcn_to_esm on the drone (P-2026-11-30-1215)

Measured by `lane-run merge` at 2026-11-30 14:22, trunk at `baebff868`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 5f954f07a`: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/multi-tab.md`.
- Files changed since the base: 7 on the branch side, 16 on the trunk side; on both sides: `docs/decisions.md`, `docs/log-inbox/multi-tab.md`.
- `git diff --name-only 7f541bb5d 5f954f07a -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `as-edge` in `/Users/alfonso/jjodel-w-asedge`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-11-30-1422/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `5f954f07a` is the tip of `as-edge`; the prompt files of the branch read `Status: eseguito` at `5f954f07a`; `git worktree list` shows `as-edge` only in `/Users/alfonso/jjodel-w-asedge`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 5f954f07a` (measured above: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/multi-tab.md`). `git diff --name-only 7f541bb5d 5f954f07a -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 7f541bb5d alfonso-frontend-jjtl` with `git diff --name-only 7f541bb5d 5f954f07a` (measured above: `docs/decisions.md`, `docs/log-inbox/multi-tab.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-MT-46` (branch), `R-DCN-55` (trunk), `R-DCN-56` (trunk), `R-DCN-57` (trunk), `R-DCN-58` (trunk), `R-DCN-59` (trunk), `R-DCN-60` (trunk), `R-DCN-61` (trunk), `R-DCN-62` (trunk), `R-MT-45` (trunk); control: `- **R-MT-47**` none.
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — feat: generalizations lighter than references in the three node styles (P-2026-11-30-1338)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — discovery: dcn_to_esm on the drone, slice e (P-2026-11-30-1215)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — feat: dcn_to_esm planner, slice e1 (P-2026-11-30-1320)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-30 — merge: dcn-esm into alfonso-frontend-jjtl (P-2026-11-30-1342)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — feat: node style and color set as per-tab view prefs, no UI (P-2026-11-30-1343)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — merge: as-look into alfonso-frontend-jjtl (P-2026-11-30-1409)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 5f954f07a`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: as-edge into alfonso-frontend-jjtl (P-2026-11-30-1422)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `5f954f07a` in `/Users/alfonso/jjodel-w-asedge`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-asedge`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only baebff868 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/multi-tab.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the as-edge merge (P-2026-11-30-1422)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-asedge`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
