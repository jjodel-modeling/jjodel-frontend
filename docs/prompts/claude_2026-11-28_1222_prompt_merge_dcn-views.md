# Prompt: merge dcn-views into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-28-1222
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of dcn-views launched by chat C-2026-11-27-2037)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-11-28 · lane merge · 93951f7fb · verifica visiva passata 2026-11-28 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-1222 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `7c8e62fe9`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-views` into the trunk with one merge commit, `--no-ff`, of the explicit sha `6decc2be4`, in the shape of `c89cd6881` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `c89cd6881`. The branch carries, on top of the base, 12 commits:

- `6decc2be4` docs(dcn): R-GV-22 ratified by Alfonso
- `d6d015bc9` docs(dcn): R-GV-22 hollowTriangleBar, log entry and Status (P-2026-11-28-0810)
- `897486a48` test(probe): DCN viewpoints outside their class, K-8 (P-2026-11-28-0810)
- `4fadee387` feat(ir): hollowTriangleBar edge end, a triangle with a bar (P-2026-11-28-0810)
- `6576fe4c4` docs(dcn): Phase 1 note, viewpoints outside and the triangle-bar end (P-2026-11-28-0810)
- `29390dd68` docs(dcn): R-DCN-44, viewpoints outside the static class, and prompt (P-2026-11-28-0810)
- `d43133b07` docs(dcn): log entry and Status of the DCN class views (P-2026-11-28-0310)
- `25b202ebf` test(probe): DCN class viewpoint K-7, no box clips its text (P-2026-11-28-0310)
- `4783852c4` fix(probe): DCN class boxes hold their rows, fit the visible pane (P-2026-11-28-0310)
- `273709816` test(probe): DCN class viewpoint acceptance (P-2026-11-28-0310)
- `bb248f5c1` feat(probe): DCN class diagram viewpoint in the drone fixture (P-2026-11-28-0310)
- `a71993f6e` docs(dcn): prompt for the DCN class views (P-2026-11-28-0310)

The trunk carries, since the base, 9 commits:

- `7c8e62fe9` docs(stc): prompt for the instantiation STC as an instance of the mechanism (P-2026-11-28-1200)
- `e5d2660d3` docs(stc): discovery of the instantiation STC against paper definitions (P-2026-11-28-1010)
- `efbf73ff8` docs(decisions): R-TACK-8 header, reversible value the register parser accepts
- `f5eab317c` docs(decisions): R-TACK-8 header, verified value the register parser accepts
- `fdef5ba00` docs(stc): Front line for P-2026-11-28-1010
- `18a73ea31` chore(tack): remove tack/, now in jjodel-modeling/tack (R-TACK-8)
- `b02ec1333` docs(decisions): R-TACK-8, Tack moves to jjodel-modeling/tack
- `7bb78432b` docs(stc): prompt for the discovery of the instantiation STC (P-2026-11-28-1010)
- `a8fafc426` docs: Status flip and log entry for the fixture-check merge (P-2026-11-28-0303)

Measured by `lane-run merge` at 2026-11-28 12:22, trunk at `7c8e62fe9`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 6decc2be4`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 13 on the branch side, 131 on the trunk side; on both sides: `docs/decisions.md`, `docs/log-inbox/dcn.md`.
- `git diff --name-only c89cd6881 6decc2be4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-28_0310_prompt_dcn_class_views.md` (eseguito 2026-11-28 · lane full · bb248f5c1, 273709816, 4783852c4, 25b202ebf · drone 40 pass (GV_SAVE), probe 10/10, UML 29/32 (2 GV_SAVE, R-O1 flaky), BPMN 12/12), `claude_2026-11-28_0810_prompt_dcn_viewpoints_outside.md` (eseguito 2026-11-28 · lane full · 897486a48 · log entry in docs/log-inbox/dcn.md).
- `git worktree list`: `dcn-views` in `/Users/alfonso/jjodel-w-dcnviews`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `6decc2be4` is the tip of `dcn-views`; the prompt files of the branch read `Status: eseguito` at `6decc2be4`; `git worktree list` shows `dcn-views` only in `/Users/alfonso/jjodel-w-dcnviews`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 6decc2be4` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only c89cd6881 6decc2be4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only c89cd6881 alfonso-frontend-jjtl` with `git diff --name-only c89cd6881 6decc2be4` (measured above: `docs/decisions.md`, `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-GV-22` (branch), `R-DCN-44` (branch), `R-TACK-8` (trunk); control: `- **R-TACK-9**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — feat: DCN class diagram viewpoint in the drone fixture, acceptance probe` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — feat: DCN viewpoints outside their static class, hollowTriangleBar end, K-8` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: fixture-check into alfonso-frontend-jjtl (P-2026-11-28-0303)` once (trunk).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-28 — docs: discovery of the instantiation STC against the STC paper definitions (P-2026-11-28-1010)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 6decc2be4`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-views into alfonso-frontend-jjtl (P-2026-11-28-1222)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `6decc2be4` in `/Users/alfonso/jjodel-w-dcnviews`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcnviews`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 7c8e62fe9 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-views merge (P-2026-11-28-1222)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcnviews`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
