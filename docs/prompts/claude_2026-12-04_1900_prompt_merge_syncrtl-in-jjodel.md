# Prompt: merge syncrtl-in-jjodel into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-04-1900
Chat: C-2026-12-04-0035
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (merge of syncrtl-in-jjodel launched by chat C-2026-12-04-0035)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-04 · lane merge · 925541402 · docs-only (12 files under docs/); vitest red resolved: dcnToEsm.test.ts timeouts under load, one present before the merge, 26/26 green in isolation

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1900 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `4f9169652`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `syncrtl-in-jjodel` into the trunk with one merge commit, `--no-ff`, of the explicit sha `3e67a1c90`, in the shape of `18fef8100` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `49e69dbca`. The branch carries, on top of the base, 7 commits:

- `3e67a1c90` docs: Status flip for P-2026-12-04-1748
- `f7c4e659b` docs(log-inbox): hw-notation entry for the SyncRTL discovery (P-2026-12-04-1748)
- `3861707de` docs: SyncRTL discovery, questions 5 and 6, Brief2SyncRTL probe and plan (P-2026-12-04-1748)
- `f6fe6a773` Merge branch 'alfonso-frontend-jjtl' into syncrtl-in-jjodel
- `faf358422` docs: SyncRTL discovery, question 4 with its textual grammar probe (P-2026-12-04-1748)
- `666e11bd8` docs: SyncRTL discovery, question 3 with its save and reload probe (P-2026-12-04-1748)
- `680aac822` docs: SyncRTL discovery, questions 1 and 2 with their probe (P-2026-12-04-1748)

The trunk carries, since the base, 12 commits:

- `4f9169652` docs: Status flip and log entry for the dcn-step-model merge (P-2026-12-04-1849)
- `18fef8100` merge: dcn-step-model into alfonso-frontend-jjtl (P-2026-12-04-1849)
- `6632ff8c6` docs: add prompt P-2026-12-04-1851, merge dcn-crossing-cert into alfonso-frontend-jjtl
- `b286ef5b5` docs: add prompt P-2026-12-04-1850, merge syncrtl-in-jjodel into alfonso-frontend-jjtl
- `b62784eeb` docs: add prompt P-2026-12-04-1849, merge dcn-step-model into alfonso-frontend-jjtl
- `69720c0f1` docs: Status flip and log entry, dcn-step-model took the trunk (P-2026-12-04-1821)
- `326200186` merge: dcn-step-model takes alfonso-frontend-jjtl (P-2026-12-04-1821)
- `2bdb150d5` docs: add prompt P-2026-12-04-1821, merge alfonso-frontend-jjtl into dcn-step-model
- `778f322bb` docs(dcn): status eseguito, panel row accepted in scope (P-2026-12-01-0700)
- `48d529d84` docs(dcn): log the simDcnStep step mode, ticket on dcn-drone-run (P-2026-12-01-0700)
- `9e124abf2` feat(dcn): step mode declared by the model through the simDcnStep role (P-2026-12-01-0700)
- `b87399b59` docs(dcn): discovery, the step mode through the simDcnStep role (P-2026-12-01-0700)

Measured by `lane-run merge` at 2026-12-04 19:00, trunk at `4f9169652`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 3e67a1c90`: zero conflicts.
- Files changed since the base: 11 on the branch side, 20 on the trunk side; on both sides: none.
- `git diff --name-only 49e69dbca 3e67a1c90 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `syncrtl-in-jjodel` in `/Users/alfonso/jjodel-w-syncrtl`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-04-1900/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `3e67a1c90` is the tip of `syncrtl-in-jjodel`; the prompt files of the branch read `Status: eseguito` at `3e67a1c90`; `git worktree list` shows `syncrtl-in-jjodel` only in `/Users/alfonso/jjodel-w-syncrtl`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 3e67a1c90` (measured above: zero conflicts). `git diff --name-only 49e69dbca 3e67a1c90 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 49e69dbca alfonso-frontend-jjtl` with `git diff --name-only 49e69dbca 3e67a1c90` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/hw-notation.md`: the heading `## 2026-12-04 — discovery: SyncRTL in Jjodel, prototype chain measured on the trunk` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — feat: DCN step mode declared by the model, the simDcnStep role (C7)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — ticket: dcn-drone-run aborts, a tips card covers the Simulation chip` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — merge: dcn-step-model takes alfonso-frontend-jjtl (P-2026-12-04-1821)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — merge: dcn-step-model into alfonso-frontend-jjtl (P-2026-12-04-1849)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 3e67a1c90`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: syncrtl-in-jjodel into alfonso-frontend-jjtl (P-2026-12-04-1900)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `3e67a1c90` in `/Users/alfonso/jjodel-w-syncrtl`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-syncrtl`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 4f9169652 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/hw-notation.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the syncrtl-in-jjodel merge (P-2026-12-04-1900)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-syncrtl`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
