# Prompt: fixture-check takes the trunk before its own merge

Prompt-ID: P-2026-11-28-0239
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of fixture-check launched by chat C-2026-11-27-2037)
Lane: full (merge of the trunk into the branch; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-11-28 · lane fixture-check · cfcde713d · verifica visiva passata 2026-11-28 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-fixcheck`, branch `fixture-check`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-fixcheck`, branch `fixture-check`, `git log -1` is the commit that adds this file (its parent `e442e3dbe`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-0239 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `44c53a877` into `fixture-check` with one merge commit, `--no-ff`, in the shape of `9373d58b9` (the last merge commit on `fixture-check`; read its body first). Merge base `07b0d0640`. The trunk brings, since the base, 20 commits:

- `44c53a877` docs(dcn): session checkpoint 2026-11-28, DCN class viewpoint
- `6b2fe62e7` docs: Status flip and log entry for the dcn-notation merge (P-2026-11-28-0135)
- `02c931451` merge: dcn-notation into alfonso-frontend-jjtl (P-2026-11-28-0135)
- `816b053a5` docs: add prompt P-2026-11-28-0135, merge dcn-notation into alfonso-frontend-jjtl
- `cf37906a4` docs(dcn): layer impact report for R-GV-19 and R-GV-20 before the merge
- `a634d157e` docs(dcn): log entry and Status of rows that wrap (P-2026-11-28-0105)
- `8368d260e` docs(dcn): spec addendum §13 and R-GV-20, rows that wrap (P-2026-11-28-0105)
- `f68e8a572` feat(ir): rows wrap at a maximum width (P-2026-11-28-0105)
- `8cc36729e` docs(sim): STC paper memo, target moved to SoSyM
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

This branch brings, 11 commits:

- `e442e3dbe` docs(dcn): Status of the probes back to green (P-2026-11-28-0140)
- `1847e44e2` docs(dcn): close the probes back to green (P-2026-11-28-0140)
- `701be43a0` fix(probe): every viewpoint picker on the syntax chip (P-2026-11-28-0140)
- `d24f5cc03` fix(probe): abstract syntax through the Structured notation (P-2026-11-28-0140)
- `21bdd75fa` fix(probe): count objects after framing and survive an undefined detail (P-2026-11-28-0140)
- `dea6feb02` docs(dcn): prompt for the probes back to green (P-2026-11-28-0140)
- `0cd54ed00` docs(dcn): close the fixture check on the trunk (P-2026-11-28-0100)
- `d8fbacd51` docs(dcn): drone and UML fixtures fail on the trunk too (P-2026-11-28-0100)
- `d328efe43` docs(dcn): prompt for the fixture check on the trunk (P-2026-11-28-0100)
- `a72ec05c6` fix(probe): pickViewpoint clicks the syntax chip of the active pane (P-2026-11-27-2340)
- `f99a43139` fix(probe): pickViewpoint clicks the syntax chip (P-2026-11-27-2340)

Measured by `lane-run merge --trunk-into` at 2026-11-28 02:39, trunk at `44c53a877`:

- `git merge-tree --write-tree --name-only fixture-check 44c53a877`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 19 on the branch side, 31 on the trunk side; on both sides: `docs/log-inbox/dcn.md`, `frontend/scripts/probe/bpmn-lanes-fixture.ts`.
- `git diff --name-only 07b0d0640 e442e3dbe -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-28_0100_prompt_fixture_check_on_trunk.md` (eseguito 2026-11-28 · lane fixture-check · d8fbacd51), `claude_2026-11-28_0140_prompt_probes_syntax_chip_and_fixtures.md` (eseguito 2026-11-28 · lane full · 21bdd75fa, d24f5cc03, 701be43a0, 1847e44e2 · drone 33 pass, UML 30 pass, BPMN 12/12 (EX checks need GV_SAVE)).
- `git worktree list`: `fixture-check` in `/Users/alfonso/jjodel-w-fixcheck`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

## COME

1. Preconditions above, plus: `44c53a877` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `44c53a877` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only fixture-check 44c53a877` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 44c53a877`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-GV-19` (trunk), `R-GV-20` (trunk), `R-DCN-38` (trunk), `R-DCN-39` (trunk), `R-DCN-40` (trunk), `R-DCN-41` (trunk), `R-DCN-42` (trunk), `R-DCN-43` (trunk); control: `- **R-DCN-44**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: drone and UML fixtures on the trunk with the picker fix (P-2026-11-28-0100)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — fix: probes back to green on the syntax chip (P-2026-11-28-0140)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-27 — discovery: the class-level DCN viewpoint «DCN class diagram» (P-2026-11-27-2058)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — feat: partitions below the container's own content, `content: 'above'` (P-2026-11-27-2340)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — feat: rows that wrap at a maximum width, `TextStyle.wrap` (P-2026-11-28-0105)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: dcn-notation into alfonso-frontend-jjtl (P-2026-11-28-0135)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/log-inbox/dcn.md`, `frontend/scripts/probe/bpmn-lanes-fixture.ts`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: fixture-check takes alfonso-frontend-jjtl (P-2026-11-28-0239)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-fixcheck/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane fixture-check · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, fixture-check took the trunk (P-2026-11-28-0239)` (P16, RC-17). `Outcome: done`. The merge of `fixture-check` into the trunk gets its own prompt (`lane-run merge fixture-check --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
