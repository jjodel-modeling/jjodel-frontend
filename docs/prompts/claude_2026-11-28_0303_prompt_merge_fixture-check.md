# Prompt: merge fixture-check into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-28-0303
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of fixture-check launched by chat C-2026-11-27-2037)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-11-28 · lane merge · c89cd6881 · verifica visiva passata 2026-11-28 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-0303 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `44c53a877`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `fixture-check` into the trunk with one merge commit, `--no-ff`, of the explicit sha `5c132cbcf`, in the shape of `02c931451` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `44c53a877`. The branch carries, on top of the base, 14 commits:

- `5c132cbcf` docs: Status flip and log entry, fixture-check took the trunk (P-2026-11-28-0239)
- `cfcde713d` merge: fixture-check takes alfonso-frontend-jjtl (P-2026-11-28-0239)
- `b774bf9c9` docs: add prompt P-2026-11-28-0239, merge alfonso-frontend-jjtl into fixture-check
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

The trunk carries, since the base, 0 commits:

- none

Measured by `lane-run merge` at 2026-11-28 03:03, trunk at `44c53a877`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 5c132cbcf`: zero conflicts.
- Files changed since the base: 20 on the branch side, 0 on the trunk side; on both sides: none.
- `git diff --name-only 44c53a877 5c132cbcf -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-28_0100_prompt_fixture_check_on_trunk.md` (eseguito 2026-11-28 · lane fixture-check · d8fbacd51), `claude_2026-11-28_0140_prompt_probes_syntax_chip_and_fixtures.md` (eseguito 2026-11-28 · lane full · 21bdd75fa, d24f5cc03, 701be43a0, 1847e44e2 · drone 33 pass, UML 30 pass, BPMN 12/12 (EX checks need GV_SAVE)), `claude_2026-11-28_0239_prompt_fixture-check_take_trunk.md` (eseguito 2026-11-28 · lane fixture-check · cfcde713d · verifica visiva passata 2026-11-28 (chat, unattended; Alfonso in the morning digest)).
- `git worktree list`: `fixture-check` in `/Users/alfonso/jjodel-w-fixcheck`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `5c132cbcf` is the tip of `fixture-check`; the prompt files of the branch read `Status: eseguito` at `5c132cbcf`; `git worktree list` shows `fixture-check` only in `/Users/alfonso/jjodel-w-fixcheck`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 5c132cbcf` (measured above: zero conflicts). `git diff --name-only 44c53a877 5c132cbcf -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 44c53a877 alfonso-frontend-jjtl` with `git diff --name-only 44c53a877 5c132cbcf` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: drone and UML fixtures on the trunk with the picker fix (P-2026-11-28-0100)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — fix: probes back to green on the syntax chip (P-2026-11-28-0140)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: fixture-check takes alfonso-frontend-jjtl (P-2026-11-28-0239)` once (branch).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 5c132cbcf`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: fixture-check into alfonso-frontend-jjtl (P-2026-11-28-0303)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `5c132cbcf` in `/Users/alfonso/jjodel-w-fixcheck`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-fixcheck`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 44c53a877 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the fixture-check merge (P-2026-11-28-0303)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-fixcheck`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
