# Prompt: merge jjsem-frame-arrows into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-14-0136
Chat: C-2026-12-12-1200
Request: https://claude.ai/code/session_01DQt9R4X9sXU87UQx9RLX7M (merge of jjsem-frame-arrows launched by chat C-2026-12-12-1200)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-14-0136 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `f7d5b4ff5`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-frame-arrows` into the trunk with one merge commit, `--no-ff`, of the explicit sha `40b145610`, in the shape of `f7d5b4ff5` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `8669543c7`. The branch carries, on top of the base, 9 commits:

- `40b145610` docs: Status flip and log entry, jjsem-frame-arrows took the trunk (P-2026-12-13-2351)
- `2b097f841` merge: jjsem-frame-arrows takes alfonso-frontend-jjtl (P-2026-12-13-2351)
- `85c5ca77a` docs: add prompt P-2026-12-13-2351, merge alfonso-frontend-jjtl into jjsem-frame-arrows
- `84d1c3099` docs: Status of P-2026-12-13-2325 to eseguito
- `bafbb206a` docs: log entry, JjSem arrowheads in the model tab (P-2026-12-13-2325)
- `b1cd8c050` docs: crop of the frame card with arrowheads at the end of a run (P-2026-12-13-2325)
- `1872efc2d` fix(jjsem): each card and Model view names its own arrowhead marker (P-2026-12-13-2325)
- `ae06ebb48` feat(jjsem): arrowhead marker id per view and card (P-2026-12-13-2325)
- `0f923b640` docs: add prompt P-2026-12-13-2325, JjSem Fragments view arcs without arrowheads at the end of a run

The trunk carries, since the base, 9 commits:

- `f7d5b4ff5` merge: harness-merge-gates into alfonso-frontend-jjtl (P-2026-12-14-0111)
- `9c121562b` docs: add prompt P-2026-12-14-0111, merge harness-merge-gates into alfonso-frontend-jjtl
- `23a9615cc` docs: RC-59 merge gates against the receiving tip, tier trial (P-2026-12-13-2345)
- `1414bfb6b` feat(lane-run): merge gates against the receiving tip, light tier trial (P-2026-12-13-2345)
- `67477b2a5` docs: checkpoint of chat C-2026-12-13-1850 (harness gates, RC-57, RC-58)
- `cc3aaace1` merge: harness-perf-measure into alfonso-frontend-jjtl (P-2026-12-13-2358)
- `2214e9125` docs: add prompt P-2026-12-13-2358, merge harness-perf-measure into alfonso-frontend-jjtl
- `6d6e5ded4` docs: renumber the ceilings prompt to P-2026-12-14-0010 (ID collision)
- `d63edc190` docs: where lane time and tokens go, 14-day measurement (P-2026-12-13-2230)

Measured by `lane-run merge` at 2026-12-14 01:36, trunk at `f7d5b4ff5`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 40b145610`: zero conflicts.
- Files changed since the base: 7 on the branch side, 20 on the trunk side; on both sides: none.
- `git diff --name-only 8669543c7 40b145610 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-13_2325_prompt_jjsem_frame_arrows.md` (eseguito 2026-12-13 · full · ae06ebb48 (helper), 1872efc2d (view); cause: marker ids shared across views), `claude_2026-12-13_2351_prompt_jjsem-frame-arrows_take_trunk.md` (eseguito 2026-12-14 · lane jjsem-frame-arrows · 2b097f841 · verifica visiva passata 2026-12-14 (chat, unattended; Alfonso in the morning digest)).
- `git worktree list`: `jjsem-frame-arrows` in `/Users/alfonso/jjodel-w-jjsemarrows`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-14-0136/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `40b145610` is the tip of `jjsem-frame-arrows`; the prompt files of the branch read `Status: eseguito` at `40b145610`; `git worktree list` shows `jjsem-frame-arrows` only in `/Users/alfonso/jjodel-w-jjsemarrows`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 40b145610` (measured above: zero conflicts). `git diff --name-only 8669543c7 40b145610 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 8669543c7 alfonso-frontend-jjtl` with `git diff --name-only 8669543c7 40b145610` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-59` (trunk); control: `- **RC-60**` none.
   - `docs/log-inbox/jjsem-frame-arrows.md`: the heading `## 2026-12-13 — fix: JjSem Fragments view, arrowheads in the model tab` once (branch).
   - `docs/log-inbox/jjsem-frame-arrows.md`: the heading `## 2026-12-14 — merge: jjsem-frame-arrows takes alfonso-frontend-jjtl (P-2026-12-13-2351)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — feat: merge gates against the receiving tip, light tier trial (P-2026-12-13-2345)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 40b145610`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-frame-arrows into alfonso-frontend-jjtl (P-2026-12-14-0136)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `40b145610` in `/Users/alfonso/jjodel-w-jjsemarrows`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-jjsemarrows`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only f7d5b4ff5 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/jjsem-frame-arrows.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-frame-arrows merge (P-2026-12-14-0136)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-jjsemarrows`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
