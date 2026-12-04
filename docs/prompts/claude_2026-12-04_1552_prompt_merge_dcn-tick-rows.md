# Prompt: merge dcn-tick-rows into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-04-1552
Chat: C-2026-11-30-2155
Request: https://claude.ai/code/session_01DQt9R6wQgtUyXDwtCJnB4e (merge of dcn-tick-rows launched by chat C-2026-11-30-2155)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-04 · lane merge · 9f9e1f6ac · verifica visiva passata 2026-12-04 (chat: docs-only merge, gates green)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1552 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `7c39c553f`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-tick-rows` into the trunk with one merge commit, `--no-ff`, of the explicit sha `c77ee261c`, in the shape of `a2ea7a8a9` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `c35614870`. The branch carries, on top of the base, 4 commits:

- `c77ee261c` docs(prompts): status flip P-2026-12-04-1545 (P-2026-12-04-1545)
- `e06f134fc` docs(log): dcn-tick rows and simulator memo entry (P-2026-12-04-1545)
- `beb31ca3d` docs: memo to the simulator front on dcn-tick, Clock and LEDs (P-2026-12-04-1545)
- `de6391247` docs: R-DCN-69..71 and R-SIM-151, dcn-tick on a Clock, class predicates (P-2026-12-04-1545)

The trunk carries, since the base, 13 commits:

- `7c39c553f` chore: version 3.3.0-dev
- `7ad8e2847` docs: Status flip and log entry for the sync-3.2.0 merge (P-2026-12-04-1543)
- `a2ea7a8a9` merge: sync-3.2.0 into alfonso-frontend-jjtl (P-2026-12-04-1543)
- `f83feaaa6` docs: add prompt P-2026-12-04-1543, merge sync-3.2.0 into alfonso-frontend-jjtl
- `a96d37766` docs: Status flip for P-2026-12-04-1524
- `2ec276f9a` merge: sync-3.2.0 takes alfonso-frontend-jjtl (P-2026-12-04-1524)
- `f432bba57` docs: add prompt P-2026-12-04-1524, merge alfonso-frontend-jjtl into sync-3.2.0
- `cb1e0ec08` Merge pull request #232 from jjodel-modeling/staging
- `a8d1f7c4c` docs(log): entry for reference kind toggle fix
- `55b0de236` fix(editor-v2): unchecking composition/aggregation repaints the edge
- `1a5218887` docs(log): entry for metamodel layout key fix
- `8b04481af` fix(editor-v2): metamodel layout ignores a model tab's viewpoint
- `bb730fcc5` Merge pull request #230 from jjodel-modeling/alfonso-frontend-jjtl

Measured by `lane-run merge` at 2026-12-04 15:52, trunk at `7c39c553f`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c77ee261c`: zero conflicts.
- Files changed since the base: 4 on the branch side, 13 on the trunk side; on both sides: none.
- `git diff --name-only c35614870 c77ee261c -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `dcn-tick-rows` in `/Users/alfonso/jjodel-w-dcntickrows`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-04-1552/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `c77ee261c` is the tip of `dcn-tick-rows`; the prompt files of the branch read `Status: eseguito` at `c77ee261c`; `git worktree list` shows `dcn-tick-rows` only in `/Users/alfonso/jjodel-w-dcntickrows`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c77ee261c` (measured above: zero conflicts). `git diff --name-only c35614870 c77ee261c -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only c35614870 alfonso-frontend-jjtl` with `git diff --name-only c35614870 c77ee261c` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-SIM-151` (branch), `R-DCN-69` (branch), `R-DCN-70` (branch), `R-DCN-71` (branch); control: `- **R-DCN-72**` none.
   - `docs/decisions.md`: the heading `### Decisions 2026-12-04: `dcn-tick` on a Clock and classification LEDs (R-SIM-151)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — docs: R-DCN-69..71 and R-SIM-151, dcn-tick on a Clock and class predicates (P-2026-12-04-1545)` once (branch).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-04 — merge: sync-3.2.0 into alfonso-frontend-jjtl (P-2026-12-04-1543)` once (trunk).
   - `docs/log-inbox/metamodel-layout-key.md`: the heading `## 2026-12-01 — fix(editor-v2): metamodel layout no longer follows a model tab's viewpoint` once (trunk).
   - `docs/log-inbox/reference-kind-toggle.md`: the heading `## 2026-12-03 — fix(editor-v2): unchecking composition/aggregation repaints the edge` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit c77ee261c`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-tick-rows into alfonso-frontend-jjtl (P-2026-12-04-1552)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `c77ee261c` in `/Users/alfonso/jjodel-w-dcntickrows`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcntickrows`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 7c39c553f HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-tick-rows merge (P-2026-12-04-1552)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcntickrows`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
