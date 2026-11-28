# Prompt: merge row-gap into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-28-1420
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of row-gap launched by chat C-2026-11-27-2037)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-11-28 · lane merge · 8945f48fb · verifica visiva passata 2026-11-28 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-1420 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `5239a32ea`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `row-gap` into the trunk with one merge commit, `--no-ff`, of the explicit sha `190cf52eb`, in the shape of `93951f7fb` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `93951f7fb`. The branch carries, on top of the base, 7 commits:

- `190cf52eb` docs(dcn): R-GV-23 ratified, Status of the row gap lane (P-2026-11-28-1250)
- `4ea12b77b` docs(dcn): log entry for the IR row gap, ticket on generated_images (P-2026-11-28-1250)
- `8985824f1` docs(dcn): R-GV-23 row gap, discovery addendum (P-2026-11-28-1250)
- `08188dc54` feat(dcn): ψ and range rows with gap 0, probe K-11 (P-2026-11-28-1250)
- `d4a603cf4` feat(ir): row gap between segments, rowFormat.gap and RowViewIR.gap (P-2026-11-28-1250)
- `f9f96b135` docs(dcn): discovery of the IR row gap option (P-2026-11-28-1250)
- `dc2718905` docs(dcn): prompt for the row gap option (P-2026-11-28-1250)

The trunk carries, since the base, 2 commits:

- `5239a32ea` chore: ignore frontend/src/generated_images, written by the running app
- `07af34860` docs: Status flip and log entry for the dcn-views merge (P-2026-11-28-1222)

Measured by `lane-run merge` at 2026-11-28 14:20, trunk at `5239a32ea`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 190cf52eb`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 13 on the branch side, 3 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only 93951f7fb 190cf52eb -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-28_1250_prompt_ir_row_gap.md` (eseguito 2026-11-28 · lane full · d4a603cf4, 08188dc54, 8985824f1, 4ea12b77b · probe 14/0, drone 40/0, BPMN 12/12).
- `git worktree list`: `row-gap` in `/Users/alfonso/jjodel-w-rowgap`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `190cf52eb` is the tip of `row-gap`; the prompt files of the branch read `Status: eseguito` at `190cf52eb`; `git worktree list` shows `row-gap` only in `/Users/alfonso/jjodel-w-rowgap`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 190cf52eb` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only 93951f7fb 190cf52eb -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 93951f7fb alfonso-frontend-jjtl` with `git diff --name-only 93951f7fb 190cf52eb` (measured above: `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-GV-23` (branch); control: `- **R-GV-24**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — feat: IR row gap, the DCN ψ and range rows run together (P-2026-11-28-1250)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — ticket: the app writes exec-*.png into frontend/src/generated_images/, untracked and not gitignored` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — merge: dcn-views into alfonso-frontend-jjtl (P-2026-11-28-1222)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 190cf52eb`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: row-gap into alfonso-frontend-jjtl (P-2026-11-28-1420)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `190cf52eb` in `/Users/alfonso/jjodel-w-rowgap`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-rowgap`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 5239a32ea HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the row-gap merge (P-2026-11-28-1420)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-rowgap`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
