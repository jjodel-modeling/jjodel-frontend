# Prompt: merge test-flakes-disc into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-01-1614
Chat: C-2026-12-01-1207
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (merge of test-flakes-disc launched by chat C-2026-12-01-1207)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-01 · lane merge · eeda15bdc · docs only, no visual check

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-1614 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `09717ff3b`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `test-flakes-disc` into the trunk with one merge commit, `--no-ff`, of the explicit sha `8727a937f`, in the shape of `3fb11c8b5` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `1d0f689f0`. The branch carries, on top of the base, 3 commits:

- `8727a937f` docs: Status flip for the test flakes discovery (P-2026-12-01-1227)
- `04d7d8846` docs: discovery on red-at-import and load-sensitive tests (P-2026-12-01-1227)
- `570b4485a` docs: add prompt P-2026-12-01-1227, test flakes discovery

The trunk carries, since the base, 23 commits:

- `09717ff3b` docs: checkpoint of chat C-2026-12-01-1207, close-out and three lanes
- `1b9088eca` docs: Status flip and log entry for the dcn-oracle-f1b merge (P-2026-12-01-1538)
- `3fb11c8b5` merge: dcn-oracle-f1b into alfonso-frontend-jjtl (P-2026-12-01-1538)
- `cd22390fd` docs: add prompt P-2026-12-01-1538, merge dcn-oracle-f1b into alfonso-frontend-jjtl
- `2b5b45985` docs: Status flip and log entry for the vsplit-dead merge (P-2026-12-01-1525)
- `7f1c43b41` merge: vsplit-dead into alfonso-frontend-jjtl (P-2026-12-01-1525)
- `975441b70` docs: Status flip of P-2026-12-01-1451 on dcn-oracle-f1b
- `a2a03edfb` docs: add prompt P-2026-12-01-1525, merge vsplit-dead into alfonso-frontend-jjtl
- `afea70a0c` docs: Status flip and log entry for the dead splitter CSS (P-2026-12-01-1226)
- `904794ac0` docs: add prompt P-2026-12-01-1518, merge dcn-oracle-f1b into alfonso-frontend-jjtl
- `3dbf5a92b` docs: log the dcn oracle event check, slice f1b (P-2026-12-01-1451)
- `f8f0c9a50` fix(dcn): oracle compares the DCN input with the ESM event (P-2026-12-01-1451)
- `7aa496c05` style(ui): delete the dead splitter CSS of the splitter inventory (P-2026-12-01-1226)
- `667ecec47` docs: Status flip and log entry for the as-rename merge (P-2026-12-01-1438)
- `5c2d03f06` docs: prompts for the dcn oracle f2 continuation and the event mapping fix (P-2026-12-01-1450, P-2026-12-01-1451)
- `f9e0c497f` docs(discovery): dead splitter CSS re-measured before deletion (P-2026-12-01-1226)
- `76696bfc4` merge: as-rename into alfonso-frontend-jjtl (P-2026-12-01-1438)
- `586c41ff8` docs: add prompt P-2026-12-01-1438, merge as-rename into alfonso-frontend-jjtl
- `74055388e` docs: closure of the «Abstract syntax» label lane (P-2026-12-01-1225)
- `6357573d3` feat(editor-v2): label the uml notation «Abstract syntax» (P-2026-12-01-1225)
- `31fb4e5cc` docs: add prompt P-2026-12-01-1226, dead splitter CSS
- `6b13e5954` docs: discovery of the «Structured» label call sites (P-2026-12-01-1225)
- `f8ac36ea7` docs: add prompt P-2026-12-01-1225, rename Structured

Measured by `lane-run merge` at 2026-12-01 16:14, trunk at `09717ff3b`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8727a937f`: zero conflicts.
- Files changed since the base: 2 on the branch side, 29 on the trunk side; on both sides: none.
- `git diff --name-only 1d0f689f0 8727a937f -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-01_1227_prompt_test_flakes_discovery.md` (eseguito 2026-12-01 · lane discovery · 04d7d8846 · Phase 1 only, report committed, six questions for Alfonso (§6)).
- `git worktree list`: `test-flakes-disc` in `/Users/alfonso/jjodel-w-flakes`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-01-1614/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `8727a937f` is the tip of `test-flakes-disc`; the prompt files of the branch read `Status: eseguito` at `8727a937f`; `git worktree list` shows `test-flakes-disc` only in `/Users/alfonso/jjodel-w-flakes`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8727a937f` (measured above: zero conflicts). `git diff --name-only 1d0f689f0 8727a937f -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 1d0f689f0 alfonso-frontend-jjtl` with `git diff --name-only 1d0f689f0 8727a937f` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-MT-50` (trunk); control: `- **R-MT-51**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — fix: dcn oracle compares the DCN input with the ESM event, slice f1b (P-2026-12-01-1451)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — merge: dcn-oracle-f1b into alfonso-frontend-jjtl (P-2026-12-01-1538)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-01 — style(ui): dead splitter CSS deleted, five items of Q5 (P-2026-12-01-1226)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-01 — ticket: dead classicSlot split branch in EditorV2 and its .editor-split CSS` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-01 — merge: vsplit-dead into alfonso-frontend-jjtl (P-2026-12-01-1525)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-01 — feat: label the uml notation «Abstract syntax», no long dash in two disabled titles` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-01 — ticket: long dashes left in editor-v2 user strings` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-01 — ticket: «Show members» truncated in the syntax chip popover` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-01 — merge: as-rename into alfonso-frontend-jjtl (P-2026-12-01-1438)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 8727a937f`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: test-flakes-disc into alfonso-frontend-jjtl (P-2026-12-01-1614)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `8727a937f` in `/Users/alfonso/jjodel-w-flakes`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-flakes`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 09717ff3b HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of the `docs/log-inbox/` file of this branch's front (the branch adds headings to none), both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the test-flakes-disc merge (P-2026-12-01-1614)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-flakes`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
