# Prompt: merge dcn-oracle-f1 into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-01-1034
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (merge of dcn-oracle-f1 launched by chat C-2026-12-01-0710)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-12-01 · lane merge · 682726dea · verifica visiva passata 2026-12-01 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-1034 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `82e642edd`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-oracle-f1` into the trunk with one merge commit, `--no-ff`, of the explicit sha `20b750d4d`, in the shape of `e44aef05d` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `e44aef05d`. The branch carries, on top of the base, 6 commits:

- `20b750d4d` docs: dcn inbox entry for the f1 oracle probes (P-2026-12-01-0926)
- `8c0cc1782` test(dcn): drone oracle probe (P-2026-12-01-0926)
- `ccc5ef5ad` fix(dcn): oracle bridge keeps unwritten unmirrored slots as constants (P-2026-12-01-0926)
- `79585b83d` merge: alfonso-frontend-jjtl into dcn-oracle-f1 for slice f0 (P-2026-12-01-0926)
- `5824a25bd` docs(log): dcn inbox entry, oracle slice f1 step 1 (P-2026-12-01-0926)
- `5a5a9a870` feat(dcn): trace oracle for dcn_to_esm (P-2026-12-01-0926)

The trunk carries, since the base, 1 commit:

- `82e642edd` docs: Status flip and log entry for the dcn-enum-literal merge (P-2026-12-01-0955)

Measured by `lane-run merge` at 2026-12-01 10:34, trunk at `82e642edd`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 20b750d4d`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 5 on the branch side, 2 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only e44aef05d 20b750d4d -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `dcn-oracle-f1` in `/Users/alfonso/jjodel-w-dcnoracle1`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `20b750d4d` is the tip of `dcn-oracle-f1`; the prompt files of the branch read `Status: eseguito` at `20b750d4d`; `git worktree list` shows `dcn-oracle-f1` only in `/Users/alfonso/jjodel-w-dcnoracle1`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 20b750d4d` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only e44aef05d 20b750d4d -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only e44aef05d alfonso-frontend-jjtl` with `git diff --name-only e44aef05d 20b750d4d` (measured above: `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — feat: trace oracle for dcn_to_esm, slice f1 step 1 (P-2026-12-01-0926)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — test: drone trace oracle probe and dcn-to-esm-probe rework, slice f1 steps 2-3 (P-2026-12-01-0926)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — merge: dcn-enum-literal into alfonso-frontend-jjtl (P-2026-12-01-0955)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 20b750d4d`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-oracle-f1 into alfonso-frontend-jjtl (P-2026-12-01-1034)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `20b750d4d` in `/Users/alfonso/jjodel-w-dcnoracle1`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcnoracle1`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 82e642edd HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-oracle-f1 merge (P-2026-12-01-1034)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcnoracle1`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
