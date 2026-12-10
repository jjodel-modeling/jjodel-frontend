# Prompt: merge tree-branch-anchor into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-10-1831
Chat: C-2026-12-10-1316
Request: https://claude.ai/code/session_01DQt9R3GEAraubdGddMBf8k (merge of tree-branch-anchor launched by chat C-2026-12-10-1316)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-10-1831 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `bb089aff9`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `tree-branch-anchor` into the trunk with one merge commit, `--no-ff`, of the explicit sha `8511df137`, in the shape of `ccd6909c4` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `b16034080`. The branch carries, on top of the base, 4 commits:

- `8511df137` docs: log entry and Status, tree branch anchor closed (P-2026-12-10-1610)
- `a9017e7b3` fix(editor-v2): tree branch starts at its handle, detours around nodes (P-2026-12-10-1610)
- `d07d04c04` docs: discovery tree branch anchor and partner-side tie (P-2026-12-10-1610)
- `d70419913` docs: add prompt P-2026-12-10-1610, inheritance tree branch anchor

The trunk carries, since the base, 19 commits:

- `bb089aff9` docs: add prompts P-2026-12-10-1730 (navigator UI, S3) and P-2026-12-10-1731 (run pill everywhere, S4)
- `0839754d4` docs: ticket, routing lanes hit the context ceiling (P-2026-12-10-1325)
- `ccd6909c4` merge: port-approach-order into alfonso-frontend-jjtl (P-2026-12-10-1611)
- `791f75236` docs: add prompt P-2026-12-10-1611, merge port-approach-order into alfonso-frontend-jjtl
- `3043a9ca0` merge: sim-run-ownership into alfonso-frontend-jjtl (P-2026-12-10-1554)
- `34d461732` docs: add prompt P-2026-12-10-1554, merge sim-run-ownership into alfonso-frontend-jjtl
- `97e545bfc` docs: log run ownership, two tickets, prompt executed (P-2026-12-10-1501)
- `9701d2430` fix: a model's run ends with its last pill (R-LN-5) (P-2026-12-10-1501)
- `7ca01c128` docs: flip Status of P-2026-12-10-1500 after merge c0d19dd0d
- `c0d19dd0d` merge: language-navigator-core into alfonso-frontend-jjtl (P-2026-12-10-1528)
- `7eaeedef0` docs: add prompt P-2026-12-10-1528, merge language-navigator-core into alfonso-frontend-jjtl
- `bbbf07fc5` docs: log entry, language navigator core S1 (P-2026-12-10-1500)
- `56f5d2fbd` feat: language navigator core (S1) (P-2026-12-10-1500)
- `6dde5d4b0` docs: discovery language navigator core, Phase 1 (P-2026-12-10-1500)
- `d178322e3` docs: discovery run ownership, last pill ends the run (P-2026-12-10-1501)
- `0fc3a20ff` docs: add prompts P-2026-12-10-1500 (navigator core) and P-2026-12-10-1501 (run ownership)
- `6593c9248` docs: register R-LN-1..7 and R-GEN-45, language navigator and run pill
- `5b1a8f85b` docs: link prompt P-2026-12-10-1322 to its chat
- `291dba717` docs: add prompt P-2026-12-10-1322, language navigator and run pill discovery

Measured by `lane-run merge` at 2026-12-10 18:31, trunk at `bb089aff9`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8511df137`: zero conflicts.
- Files changed since the base: 9 on the branch side, 24 on the trunk side; on both sides: none.
- `git diff --name-only b16034080 8511df137 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-10_1610_prompt_tree_branch_anchor.md` (eseguito 2026-12-10, lane tree-branch-anchor, Phase 2 committed a9017e7b3).
- `git worktree list`: `tree-branch-anchor` in `/Users/alfonso/jjodel-w-treeanchor`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-10-1831/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `8511df137` is the tip of `tree-branch-anchor`; the prompt files of the branch read `Status: eseguito` at `8511df137`; `git worktree list` shows `tree-branch-anchor` only in `/Users/alfonso/jjodel-w-treeanchor`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8511df137` (measured above: zero conflicts). `git diff --name-only b16034080 8511df137 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only b16034080 alfonso-frontend-jjtl` with `git diff --name-only b16034080 8511df137` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-LN-1` (trunk), `R-LN-2` (trunk), `R-LN-3` (trunk), `R-LN-4` (trunk), `R-LN-5` (trunk), `R-LN-6` (trunk), `R-LN-7` (trunk), `R-GEN-45` (trunk); control: `- **R-GEN-46**` none.
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-10 — fix: tree branch at its handle, detours, partner-side tie (P-2026-12-10-1610)` once (branch).
   - `docs/decisions.md`: the heading `## R-LN: language navigator and the model's execution surface (decisions 2026-12-10)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-10 — ticket: Routing lanes hit the context ceiling repeatedly; handoff refuses suffixed headings` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-10 — feat: language navigator core (S1) (P-2026-12-10-1500)` once (trunk).
   - `docs/log-inbox/sim-run-ownership.md`: the heading `## 2026-12-10 — fix: a model's run ends with its last pill (R-LN-5)` once (trunk).
   - `docs/log-inbox/sim-run-ownership.md`: the heading `## 2026-12-10 — ticket: a pill stays stale while another pill of its model drives the run` once (trunk).
   - `docs/log-inbox/sim-run-ownership.md`: the heading `## 2026-12-10 — ticket: dataManagerPicker.test.ts red on the tip` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 8511df137`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: tree-branch-anchor into alfonso-frontend-jjtl (P-2026-12-10-1831)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `8511df137` in `/Users/alfonso/jjodel-w-treeanchor`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-treeanchor`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only bb089aff9 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/maintenance.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the tree-branch-anchor merge (P-2026-12-10-1831)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-treeanchor`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
