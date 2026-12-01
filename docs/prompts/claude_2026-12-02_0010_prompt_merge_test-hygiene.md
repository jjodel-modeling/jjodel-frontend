# Prompt: merge test-hygiene into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-02-0010
Chat: C-2026-12-01-1207
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (merge of test-hygiene launched by chat C-2026-12-01-1207)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-02 · lane merge · d67309174 · verifica visiva passata 2026-12-02 (Chat C-2026-12-01-1207: no visible change, tests and test configuration only; all gates green, vitest 17323 in 670 files, 0 red at import for the first time.)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-02-0010 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `3f815904b`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `test-hygiene` into the trunk with one merge commit, `--no-ff`, of the explicit sha `a87ea8c75`, in the shape of `3f815904b` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `3ab6c0ac3`. The branch carries, on top of the base, 4 commits:

- `a87ea8c75` docs: RC-54 perf tag and Chromium hook timeouts, Status flip (P-2026-12-01-2220)
- `131d7e451` docs: inbox entry for test hygiene (P-2026-12-01-2220)
- `a2a10dc13` test: UDComparator loads in node, Chromium hook timeouts, perf tag (P-2026-12-01-2220)
- `b75aafdb4` docs: add prompt P-2026-12-01-2220, test-hygiene

The trunk carries, since the base, 4 commits:

- `3f815904b` merge: dcn-oracle-event into alfonso-frontend-jjtl (P-2026-12-01-2348)
- `f4daff03e` docs: add prompt P-2026-12-01-2348, merge dcn-oracle-event into alfonso-frontend-jjtl
- `20adc118c` docs: log entry and Status for the dcn oracle event rerun (P-2026-12-01-2318)
- `45c51c495` test(dcn): event operator over all sites with the event-aware oracle (P-2026-12-01-2318)

Measured by `lane-run merge` at 2026-12-02 00:10, trunk at `3f815904b`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl a87ea8c75`: zero conflicts.
- Files changed since the base: 12 on the branch side, 4 on the trunk side; on both sides: none.
- `git diff --name-only 3ab6c0ac3 a87ea8c75 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-01_2220_prompt_test_hygiene.md` (eseguito 2026-12-01 · lane full · a2a10dc13).
- `git worktree list`: `test-hygiene` in `/Users/alfonso/jjodel-w-testhyg`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-02-0010/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `a87ea8c75` is the tip of `test-hygiene`; the prompt files of the branch read `Status: eseguito` at `a87ea8c75`; `git worktree list` shows `test-hygiene` only in `/Users/alfonso/jjodel-w-testhyg`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl a87ea8c75` (measured above: zero conflicts). `git diff --name-only 3ab6c0ac3 a87ea8c75 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 3ab6c0ac3 alfonso-frontend-jjtl` with `git diff --name-only 3ab6c0ac3 a87ea8c75` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-54` (branch); control: `- **RC-55**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-01 — test: UDComparator loads in node, Chromium hook timeouts, perf tag, single-shot budget dropped (P-2026-12-01-2220)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — test: dcn oracle mutation bench, event operator over all 209 sites (P-2026-12-01-2318)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit a87ea8c75`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: test-hygiene into alfonso-frontend-jjtl (P-2026-12-02-0010)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `a87ea8c75` in `/Users/alfonso/jjodel-w-testhyg`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-testhyg`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 3f815904b HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the test-hygiene merge (P-2026-12-02-0010)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-testhyg`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
