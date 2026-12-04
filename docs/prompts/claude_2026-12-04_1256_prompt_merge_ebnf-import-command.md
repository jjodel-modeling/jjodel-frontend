# Prompt: merge ebnf-import-command into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-04-1256
Chat: C-2026-12-04-0035
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (merge of ebnf-import-command launched by chat C-2026-12-04-0035)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-04 · lane merge · 3e521abcf · verifica visiva passata 2026-12-04 (chat: probe 0 errors on the lane port, A.2 round trip and one-Undo verified, crops accepted RC-23; new command only; 8 of 8 gates green (17405 tests))

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1256 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `e6f56e5bd`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `ebnf-import-command` into the trunk with one merge commit, `--no-ff`, of the explicit sha `fa83ee550`, in the shape of `ff71a2203` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `3e16f4c9d`. The branch carries, on top of the base, 8 commits:

- `fa83ee550` docs: Status flip for P-2026-12-04-1145
- `94d1f3551` docs: log entry and boot ticket for the EBNF import command (P-2026-12-04-1145)
- `146ce31dc` style(codegen): no long dash in the EbnfImportDialog headers (P-2026-12-04-1145)
- `28776b07d` test(probe): Import from EBNF end to end, one undo step (P-2026-12-04-1145)
- `2a9b2caf6` feat(codegen): Import from EBNF command on an empty metamodel (P-2026-12-04-1145)
- `a3b94f227` test(codegen): the EBNF import script, read back on every fixture (P-2026-12-04-1145)
- `ee40ae28e` feat(codegen): JjScript M2 script from an inverse metamodel (P-2026-12-04-1145)
- `8640a8a9d` docs: discovery for the Import from EBNF command (P-2026-12-04-1145)

The trunk carries, since the base, 2 commits:

- `e6f56e5bd` fix: keep test code out of the dev bundle (UDComparatorDiagnostics)
- `e3838158d` docs: add prompt P-2026-12-04-1248, merge ebnf-import-command into alfonso-frontend-jjtl

Measured by `lane-run merge` at 2026-12-04 12:56, trunk at `e6f56e5bd`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl fa83ee550`: zero conflicts.
- Files changed since the base: 12 on the branch side, 4 on the trunk side; on both sides: none.
- `git diff --name-only 3e16f4c9d fa83ee550 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `ebnf-import-command` in `/Users/alfonso/jjodel-w-ebnfcmd`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-04-1256/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `fa83ee550` is the tip of `ebnf-import-command`; the prompt files of the branch read `Status: eseguito` at `fa83ee550`; `git worktree list` shows `ebnf-import-command` only in `/Users/alfonso/jjodel-w-ebnfcmd`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl fa83ee550` (measured above: zero conflicts). `git diff --name-only 3e16f4c9d fa83ee550 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 3e16f4c9d alfonso-frontend-jjtl` with `git diff --name-only 3e16f4c9d fa83ee550` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat(codegen): Import from EBNF command (P-2026-12-04-1145)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — ticket: dev app boots blank, index.tsx pulls a vitest file` once (branch).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit fa83ee550`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: ebnf-import-command into alfonso-frontend-jjtl (P-2026-12-04-1256)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `fa83ee550` in `/Users/alfonso/jjodel-w-ebnfcmd`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-ebnfcmd`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only e6f56e5bd HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/codegen.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the ebnf-import-command merge (P-2026-12-04-1256)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-ebnfcmd`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
