# Prompt: merge ebnf-operand-bounds into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-04-1134
Chat: C-2026-12-04-0035
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (merge of ebnf-operand-bounds launched by chat C-2026-12-04-0035)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-04 · lane merge · ff71a2203 · verifica visiva passata 2026-12-04 (chat, unattended: 8 of 8 gates green (17399 tests), codegen/textual only, inverse and operand bounds, no UI)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1134 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `898ce88d0`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `ebnf-operand-bounds` into the trunk with one merge commit, `--no-ff`, of the explicit sha `174d88bbe`, in the shape of `c0d5f0cbe` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `898ce88d0`. The branch carries, on top of the base, 11 commits:

- `174d88bbe` docs: Status flip for P-2026-12-04-1125
- `d81d68207` docs: log entry of the operand bounds, lane a3 (P-2026-12-04-1125)
- `36f561cd4` feat(textual): operand bounds in the operator comment (P-2026-12-04-1125)
- `b7f9c25d1` docs: discovery of the operand bounds, lane a3 (P-2026-12-04-1125)
- `a1b548122` Merge commit '898ce88d0d23eb15caa85298f6b2b0eec337dd98' into ebnf-operand-bounds
- `cf12a37b5` docs: Status flip for P-2026-12-04-0925
- `71a4f12ae` docs: log entry of the EBNF inverse, lane c2 (P-2026-12-04-0925)
- `5dc48ec4e` feat(textual): EBNF inverse, slice 3: A2 and the seeds (P-2026-12-04-0925)
- `fba1f83c6` feat(textual): EBNF inverse, slice 2: the record by search (P-2026-12-04-0925)
- `b9e8a0446` feat(textual): EBNF inverse, slice 1: the metamodel from the text (P-2026-12-04-0925)
- `73e7f157e` docs: discovery report of the EBNF inverse, lane c2 (P-2026-12-04-0925)

The trunk carries, since the base, 0 commits:

- none

Measured by `lane-run merge` at 2026-12-04 11:34, trunk at `898ce88d0`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 174d88bbe`: zero conflicts.
- Files changed since the base: 9 on the branch side, 0 on the trunk side; on both sides: none.
- `git diff --name-only 898ce88d0 174d88bbe -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `ebnf-operand-bounds` in `/Users/alfonso/jjodel-w-ebnfops`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-04-1134/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `174d88bbe` is the tip of `ebnf-operand-bounds`; the prompt files of the branch read `Status: eseguito` at `174d88bbe`; `git worktree list` shows `ebnf-operand-bounds` only in `/Users/alfonso/jjodel-w-ebnfops`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 174d88bbe` (measured above: zero conflicts). `git diff --name-only 898ce88d0 174d88bbe -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 898ce88d0 alfonso-frontend-jjtl` with `git diff --name-only 898ce88d0 174d88bbe` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat: EBNF inverse, the metamodel and its record from the text (P-2026-12-04-0925)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat: operand bounds in the operator comment, lane a3 (P-2026-12-04-1125)` once (branch).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 174d88bbe`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: ebnf-operand-bounds into alfonso-frontend-jjtl (P-2026-12-04-1134)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `174d88bbe` in `/Users/alfonso/jjodel-w-ebnfops`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-ebnfops`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 898ce88d0 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/codegen.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the ebnf-operand-bounds merge (P-2026-12-04-1134)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-ebnfops`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
