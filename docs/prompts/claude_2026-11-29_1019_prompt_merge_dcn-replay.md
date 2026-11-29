# Prompt: merge dcn-replay into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-29-1019
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (merge of dcn-replay launched by chat C-2026-11-27-2037)
Lane: full (merge; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-11-29 · lane merge · 91fc983e6 · verifica visiva passata 2026-11-29 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1019 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `bc51bf715`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `dcn-replay` into the trunk with one merge commit, `--no-ff`, of the explicit sha `d3a25dc60`, in the shape of `f955ecbb4` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `aa8f12c22`. The branch carries, on top of the base, 10 commits:

- `d3a25dc60` docs(dcn): Status flip of the DCN scenario replay discovery (P-2026-11-29-0855)
- `1bd277c4a` docs(dcn): closure of the DCN scenario replay fix (P-2026-11-29-0920)
- `d59cc22ad` docs(dcn): log entry for the DCN scenario replay fix (P-2026-11-29-0920)
- `380f2f593` chore(dcn): crossing probe C-26 no longer known-failing (P-2026-11-29-0920)
- `b5a71b0d7` fix(sim): scenario replay reads the press's own candidates (P-2026-11-29-0920)
- `f3a8f3ce1` docs(dcn): memo to the sim front on the scenario replay fix (P-2026-11-29-0920)
- `369f4345d` docs(dcn): prompt P-2026-11-29-0920, scenario replay reads the press candidates
- `dd0cdc038` docs(dcn): log entry for the DCN scenario replay discovery (P-2026-11-29-0855)
- `5ea3a50bc` docs(dcn): discovery of the DCN scenario replay at step 1 (P-2026-11-29-0855)
- `f0477b893` docs(dcn): prompt P-2026-11-29-0855, discovery of the DCN scenario replay

The trunk carries, since the base, 23 commits:

- `bc51bf715` docs: Status flip and log entry for the vp-switch merge (P-2026-11-29-0933)
- `f955ecbb4` merge: vp-switch into alfonso-frontend-jjtl (P-2026-11-29-0933)
- `015c5957a` docs(sessioni): addendum on the trace accessor ticket and the simulator answer (C-2026-11-28-1305)
- `121cf8522` docs: add prompt P-2026-11-29-0933, merge vp-switch into alfonso-frontend-jjtl
- `5060f50a3` docs: Status flip and log entry for the trace-last-binding merge (P-2026-11-29-0853)
- `73a88156e` merge: trace-last-binding into alfonso-frontend-jjtl (P-2026-11-29-0853)
- `461940ff7` docs: add prompt P-2026-11-29-0854, merge vp-switch into alfonso-frontend-jjtl
- `7fca60a2f` docs: add prompt P-2026-11-29-0853, merge trace-last-binding into alfonso-frontend-jjtl
- `0e2800fd2` docs: Status flip for the viewpoint-switch discovery (P-2026-11-28-2100)
- `145bfbb1e` docs(prompts): lane P-2026-11-29-0858 (renamed from 0850, Prompt-ID taken by another chat)
- `5c5688d5b` docs(prompts): lane P-2026-11-29-0850, variables as model objects (R-SIM-148, S3+S4)
- `c2fd9c9dd` docs(log): trace-link last-binding accessor, ticket closed (P-2026-11-29-0845)
- `f1e3ac9d0` test(jjtl): translate with a bare self key and inside forall (P-2026-11-29-0845)
- `3e7db5f78` refactor(jjtl): public accessor for the last binding of a trace link (P-2026-11-29-0845)
- `6f136fd6a` docs(dcn): closure, Status flip of the viewpoint-switch fix (P-2026-11-28-2310)
- `fbef50808` docs: log entry for the viewpoint-switch fix (P-2026-11-28-2310)
- `f26b18aae` test(probe): viewpoint-switch first-frame cases (P-2026-11-28-2310)
- `a31aafe67` fix(editor-v2): viewpoint-switch positions before paint (P-2026-11-28-2310)
- `7c11c11e4` docs(dcn): Layer Impact Report, viewpoint-switch positions before paint (P-2026-11-28-2310)
- `6440b8d5b` docs(dcn): prompt P-2026-11-28-2310, viewpoint-switch positions before paint (option A)
- `97dc9b4db` docs: log entry for the viewpoint-switch discovery (P-2026-11-28-2100)
- `554785830` docs(dcn): discovery of the stale-children frame at a viewpoint switch (P-2026-11-28-2100)
- `955a3b63c` docs(dcn): prompt P-2026-11-28-2100, discovery of the viewpoint-switch stale frame

Measured by `lane-run merge` at 2026-11-29 10:19, trunk at `bc51bf715`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl d3a25dc60`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 9 on the branch side, 18 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only aa8f12c22 d3a25dc60 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-29_0855_prompt_dcn_replay_discovery.md` (eseguito 2026-11-29 · lane discovery · 5ea3a50bc), `claude_2026-11-29_0920_prompt_dcn_replay_fix.md` (eseguito 2026-11-29 · lane full · 380f2f593).
- `git worktree list`: `dcn-replay` in `/Users/alfonso/jjodel-w-replay`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `d3a25dc60` is the tip of `dcn-replay`; the prompt files of the branch read `Status: eseguito` at `d3a25dc60`; `git worktree list` shows `dcn-replay` only in `/Users/alfonso/jjodel-w-replay`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl d3a25dc60` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). `git diff --name-only aa8f12c22 d3a25dc60 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only aa8f12c22 alfonso-frontend-jjtl` with `git diff --name-only aa8f12c22 d3a25dc60` (measured above: `docs/log-inbox/dcn.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — discovery: DCN scenario replay diverges at step 1 (P-2026-11-29-0855)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — fix: DCN scenario replay reads the press's own candidates (P-2026-11-29-0920)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — refactor: public accessor for the last binding of a trace link (P-2026-11-29-0845)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: trace-last-binding into alfonso-frontend-jjtl (P-2026-11-29-0853)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-28 — discovery: stale-children frame at a viewpoint switch (P-2026-11-28-2100)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — fix: viewpoint-switch positions before paint (P-2026-11-28-2310)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-11-29 — merge: vp-switch into alfonso-frontend-jjtl (P-2026-11-29-0933)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit d3a25dc60`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-replay into alfonso-frontend-jjtl (P-2026-11-29-1019)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `d3a25dc60` in `/Users/alfonso/jjodel-w-replay`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-replay`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only bc51bf715 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the dcn-replay merge (P-2026-11-29-1019)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-replay`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
