# Prompt: merge harness-cost-reanalysis into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-15-1420
Chat: C-2026-12-13-1850
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-1850)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-15 · lane merge · fa05d06a5 · verifica visiva passata 2026-12-15 (localhost:3001 answers 200; docs-only merge (discovery report, index, log entry), no UI change)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-15-1420 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `fa65aa360`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `harness-cost-reanalysis` into the trunk with one merge commit, `--no-ff`, of the explicit sha `3249b3d1d`, in the shape of `fa65aa360` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `b2e8d01f9`. The branch carries, on top of the base, 2 commits:

- `3249b3d1d` docs(discovery): harness cost after RC-57..RC-61, ranked levers (P-2026-12-15-1350)
- `a0dedb6d3` docs: add prompt P-2026-12-15-1350, harness cost reanalysis (Phase 1)

The trunk carries, since the base, 15 commits:

- `fa65aa360` merge: stacked-edges into alfonso-frontend-jjtl (P-2026-12-15-1351)
- `1e2d644b2` docs: add prompt P-2026-12-15-1351, merge stacked-edges into alfonso-frontend-jjtl
- `4a4d7b9a9` docs: close P-2026-12-15-1032 slice S1 (log entry, Status)
- `674084bb4` docs: log entry and Status flip, ebnf-default-names-impl merged (P-2026-12-15-1345)
- `0e58f6d94` merge: ebnf-default-names-impl into alfonso-frontend-jjtl (P-2026-12-15-1345)
- `9c2244230` docs: add prompt P-2026-12-15-1345, merge ebnf-default-names-impl into alfonso-frontend-jjtl
- `9282af9b4` docs: log entry and Status flip, EBNF default names (P-2026-12-15-1235)
- `59376a5a3` feat(textual): the print omits a binding its read gives back (P-2026-12-15-1235)
- `13bc699b9` fix(editor-v2): tree ladder clears whole terminals (P-2026-12-15-1032)
- `12afcc9a4` feat(textual): a bare non-terminal binds its default feature name (P-2026-12-15-1235)
- `c06ab5336` feat(textual): frozen plural table for default feature names (P-2026-12-15-1235)
- `939c1cdee` feat(textual): read a group binding of one value as the binding inside (P-2026-12-15-1235)
- `1fe4dfc0b` docs: add prompt P-2026-12-15-1235, EBNF default names, group binding, shorter print, plural table
- `05d8337b5` docs: stacked edges discovery report (P-2026-12-15-1032)
- `f09882396` docs: add prompt P-2026-12-15-1032, stacked edges discovery

Measured by `lane-run merge` at 2026-12-15 14:20, trunk at `fa65aa360`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 3249b3d1d`: zero conflicts.
- Files changed since the base: 4 on the branch side, 24 on the trunk side; on both sides: none.
- `git diff --name-only b2e8d01f9 3249b3d1d -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-15_1350_prompt_harness_cost_reanalysis.md` (eseguito 2026-12-15 · lane full (discovery, Phase 1) · report docs/discovery/discovery_2026-12-15_harness_cost_reanalysis.md · verifica visiva non applicabile · log entry in docs/log-inbox/harness.md).
- `git worktree list`: `harness-cost-reanalysis` in `/Users/alfonso/jjodel-w-costreanalysis`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-15-1420/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `3249b3d1d` is the tip of `harness-cost-reanalysis`; the prompt files of the branch read `Status: eseguito` at `3249b3d1d`; `git worktree list` shows `harness-cost-reanalysis` only in `/Users/alfonso/jjodel-w-costreanalysis`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 3249b3d1d` (measured above: zero conflicts). `git diff --name-only b2e8d01f9 3249b3d1d -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only b2e8d01f9 alfonso-frontend-jjtl` with `git diff --name-only b2e8d01f9 3249b3d1d` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-15 — discovery: harness cost after RC-57..RC-61, tokens, time, interventions (P-2026-12-15-1350)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — feat(codegen): EBNF group binding, plural table, default names, shorter print (P-2026-12-15-1235)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-15 — merge: ebnf-default-names-impl into alfonso-frontend-jjtl (P-2026-12-15-1345)` once (trunk).
   - `docs/log-inbox/stacked-edges.md`: the heading `## 2026-12-15 — fix: stacked edges S1, tree ladder clears whole terminals` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 3249b3d1d`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: harness-cost-reanalysis into alfonso-frontend-jjtl (P-2026-12-15-1420)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `3249b3d1d` in `/Users/alfonso/jjodel-w-costreanalysis`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-costreanalysis`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only fa65aa360 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the harness-cost-reanalysis merge (P-2026-12-15-1420)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-costreanalysis`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
