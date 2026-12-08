# Prompt: merge ebnf-editable-artifact into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-08-2357
Chat: C-2026-12-05-2352
Request: https://claude.ai/code/session_01DQt9R3XgM199XqBPB7P5nF (merge of ebnf-editable-artifact launched by chat C-2026-12-05-2352)
Lane: full (merge; 2 conflicts: `docs/decisions.md`, `docs/log-inbox/codegen.md` measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-08-2357 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `0004edc50`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `ebnf-editable-artifact` into the trunk with one merge commit, `--no-ff`, of the explicit sha `3f7d132fc`, in the shape of `0004edc50` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `842573318`. The branch carries, on top of the base, 8 commits:

- `3f7d132fc` docs: Status flip P-2026-12-08-2230
- `8d30f0bfe` docs: closure P-2026-12-08-2230, R-TXT-98..107 provisional, crops
- `3a45f835a` fix: EBNF Apply sets properties via L proxy, save applies drafts (P-2026-12-08-2230)
- `f6eb6b887` feat: EBNF draft storage and save flush registry (P-2026-12-08-2230)
- `a4f57bd86` feat: New EBNF and the primary marker in the project dashboard (P-2026-12-08-2230)
- `8c94ab9f7` feat: EBNF tab with Apply, New EBNF dialog with sources (P-2026-12-08-2230)
- `fccea5b18` feat: EBNF delta from the applied text to the edited one (P-2026-12-08-2230)
- `c23e41aac` docs: discovery, EBNF as an editable artifact (P-2026-12-08-2230)

The trunk carries, since the base, 5 commits:

- `0004edc50` merge: ll1-lower-bound into alfonso-frontend-jjtl (P-2026-12-08-2307)
- `29c17d17a` docs: add prompt P-2026-12-08-2307, merge ll1-lower-bound into alfonso-frontend-jjtl
- `a26e3aac6` docs: closure P-2026-12-08-2216, R-TXT-97 provisional
- `8f88c067b` docs: R-TXT-90..96 target 3.3 beta
- `681b2ba2a` fix(textual): LL(1) check and parser honour lower bound 1 (P-2026-12-08-2216)

Measured by `lane-run merge` at 2026-12-08 23:57, trunk at `0004edc50`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 3f7d132fc`: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/codegen.md`.
- Files changed since the base: 23 on the branch side, 10 on the trunk side; on both sides: `docs/decisions.md`, `docs/log-inbox/codegen.md`.
- `git diff --name-only 842573318 3f7d132fc -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `ebnf-editable-artifact` in `/Users/alfonso/jjodel-w-ebnfedit`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-08-2357/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `3f7d132fc` is the tip of `ebnf-editable-artifact`; the prompt files of the branch read `Status: eseguito` at `3f7d132fc`; `git worktree list` shows `ebnf-editable-artifact` only in `/Users/alfonso/jjodel-w-ebnfedit`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 3f7d132fc` (measured above: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/codegen.md`). `git diff --name-only 842573318 3f7d132fc -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 842573318 alfonso-frontend-jjtl` with `git diff --name-only 842573318 3f7d132fc` (measured above: `docs/decisions.md`, `docs/log-inbox/codegen.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-TXT-98` (branch), `R-TXT-99` (branch), `R-TXT-100` (branch), `R-TXT-101` (branch), `R-TXT-102` (branch), `R-TXT-103` (branch), `R-TXT-104` (branch), `R-TXT-105` (branch), `R-TXT-106` (branch), `R-TXT-107` (branch), `R-TXT-97` (trunk); control: `- **R-TXT-108**` none.
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-08 — feat(codegen): EBNF as an editable artifact, «New EBNF» in the dashboard (P-2026-12-08-2230)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-08 — ticket: After a failed EBNF Apply the syntax record can be newer than the stored text` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-08 — fix(codegen): LL(1) check and parser honour lower bound 1 (P-2026-12-08-2216)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 3f7d132fc`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: ebnf-editable-artifact into alfonso-frontend-jjtl (P-2026-12-08-2357)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `3f7d132fc` in `/Users/alfonso/jjodel-w-ebnfedit`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-ebnfedit`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 0004edc50 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/codegen.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the ebnf-editable-artifact merge (P-2026-12-08-2357)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-ebnfedit`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
