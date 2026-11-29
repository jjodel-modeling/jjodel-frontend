# Prompt: merge inv-self into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-29-1136
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of inv-self launched by chat C-2026-11-27-2037)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-11-29 · lane merge · b4918115c · verifica visiva passata 2026-11-29 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1136 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `314698afa`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `inv-self` into the trunk with one merge commit, `--no-ff`, of the explicit sha `53e6cd3a1`, in the shape of `91fc983e6` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `314698afa`. The branch carries, on top of the base, 10 commits:

- `53e6cd3a1` docs: Status flip and log entry, inv-self took the trunk (P-2026-11-29-1048)
- `3ed2061af` merge: inv-self takes alfonso-frontend-jjtl (P-2026-11-29-1048)
- `8591ab9be` docs: add prompt P-2026-11-29-1048, merge alfonso-frontend-jjtl into inv-self
- `892f11410` docs: Status flip for the dcn inv row without self. (P-2026-11-29-0850)
- `85ac1ae4d` docs(log): dcn inbox, Phase 2 of the inv row without self. (P-2026-11-29-0850)
- `8bec617ea` feat(ir): omitSelf on a row value piece, DCN inv rows without self. (P-2026-11-29-0850)
- `643db9f9a` docs(ratifiche): layer impact of omitSelf on an IR row value (P-2026-11-29-0850)
- `8a8dbf130` docs(log): dcn inbox, Phase 1 of the inv row without self. (P-2026-11-29-0850)
- `a18a45683` docs(discovery): DCN inv row without self. needs an IR change (P-2026-11-29-0850)
- `76d45033f` docs(dcn): prompt P-2026-11-29-0850, invariants without self. in the DCN class diagram

The trunk carries, since the base, 0 commits:

- none

Measured by `lane-run merge` at 2026-11-29 11:36, trunk at `314698afa`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 53e6cd3a1`: zero conflicts.
- Files changed since the base: 14 on the branch side, 0 on the trunk side; on both sides: none.
- `git diff --name-only 314698afa 53e6cd3a1 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-29_0850_prompt_dcn_inv_without_self.md` (eseguito 2026-11-29 · lane full · 8bec617ea · verifica visiva della chat passata 2026-11-29 (RC-23 10:35 on crops 5-mode-viewpoint and 1b-aspect-viewpoint: inv rows without self., no clipping, weight 400 vs 500 barely visible; drone 40/0 15/0, crossing 34/0 31/32, C-27 replay fixed on dcn-replay)), `claude_2026-11-29_1048_prompt_inv-self_take_trunk.md` (eseguito 2026-11-29 · lane inv-self · 3ed2061af · verifica visiva passata 2026-11-29 (chat, unattended; Alfonso in the morning digest)).
- `git worktree list`: `inv-self` in `/Users/alfonso/jjodel-w-invself`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `53e6cd3a1` is the tip of `inv-self`; the prompt files of the branch read `Status: eseguito` at `53e6cd3a1`; `git worktree list` shows `inv-self` only in `/Users/alfonso/jjodel-w-invself`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 53e6cd3a1` (measured above: zero conflicts). `git diff --name-only 314698afa 53e6cd3a1 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 314698afa alfonso-frontend-jjtl` with `git diff --name-only 314698afa 53e6cd3a1` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN inv row without self. needs an IR change (P-2026-11-29-0850)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — feat: DCN inv rows without self. through omitSelf on the IR value piece` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: inv-self takes alfonso-frontend-jjtl (P-2026-11-29-1048)` once (branch).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 53e6cd3a1`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: inv-self into alfonso-frontend-jjtl (P-2026-11-29-1136)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `53e6cd3a1` in `/Users/alfonso/jjodel-w-invself`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-invself`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 314698afa HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the inv-self merge (P-2026-11-29-1136)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-invself`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
