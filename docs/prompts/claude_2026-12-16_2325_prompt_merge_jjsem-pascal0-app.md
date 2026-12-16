# Prompt: merge jjsem-pascal0-app into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-16-2325
Chat: C-2026-12-16-1112
Request: none (rendered by lane-run, no chat URL known for C-2026-12-16-1112)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-17 · lane merge · 6ad2dc0f4 · verifica visiva passata 2026-12-17 (passed, chat C-2026-12-16-1112, unattended: no product code; Goldbach run to the end in the app (step 825), crops read by the chat; ebnfHints timed out under load, green alone)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-16-2325 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `4b6f48330`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-pascal0-app` into the trunk with one merge commit, `--no-ff`, of the explicit sha `34cba1da4`, in the shape of `34f84fdd3` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `43b80f57e`. The branch carries, on top of the base, 8 commits:

- `34cba1da4` docs: Pascal-0 in the app, Goldbach ends at step 825 (P-2026-12-16-2040)
- `e0f728d08` test(probe): Pascal-0 run to the end in the app, project file (P-2026-12-16-2040)
- `1e4e4fd59` docs: Pascal-0 in the app, F4 cause is the Initial values dialog (P-2026-12-16-2040)
- `865cc4ee3` test(probe): pascal0 probe reads the state right after Run (P-2026-12-16-2040)
- `5c6ee2dba` docs: log entry and five tickets for Pascal-0 in the app (P-2026-12-16-2040)
- `4b9c3ffdc` docs: Pascal-0 in the app, probe and discovery (P-2026-12-16-2040)
- `9f1925ca6` test(opsem): Pascal-0 with ; as a separator and if-then-else (P-2026-12-16-2040)
- `6deafbf42` docs: add prompt P-2026-12-16-2040, Pascal-0 with separators and else in the app

The trunk carries, since the base, 10 commits:

- `4b6f48330` docs: session checkpoint 2026-12-16, node 22, printer call name, self-lock (C-2026-12-13-0108)
- `3433e4be7` docs: Status flip and log entry for the lane-run-self-lock merge (P-2026-12-16-2146)
- `34f84fdd3` merge: lane-run-self-lock into alfonso-frontend-jjtl (P-2026-12-16-2146)
- `40a6c4147` docs: add prompt P-2026-12-16-2146, merge lane-run-self-lock into alfonso-frontend-jjtl
- `96afba959` docs: P-2026-12-16-1911 status eseguito
- `1ec06b0db` docs: log entry, lane-run self lock (P-2026-12-16-1911)
- `a4f99e437` test(lane-run): merge commits pass the RC-62 hook as holder (P-2026-12-16-1911)
- `6ac53008b` docs: discovery, lane-run locked out of its own commit (P-2026-12-16-1911)
- `829d6961f` docs: P-2026-12-16-1911 status da eseguire
- `6af673680` docs: add prompt P-2026-12-16-1911, lane-run commits as the lock holder

Measured by `lane-run merge` at 2026-12-16 23:25, trunk at `4b6f48330`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 34cba1da4`: zero conflicts.
- Files changed since the base: 22 on the branch side, 7 on the trunk side; on both sides: none.
- `git diff --name-only 43b80f57e 34cba1da4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-16_2040_prompt_pascal0_app.md` (eseguito 2026-12-16 · lane full · Phase 2 · Goldbach 825 steps in the app, Pascal-0.jjodel committed · log entry in docs/log-inbox/object-layer.md).
- `git worktree list`: `jjsem-pascal0-app` in `/Users/alfonso/jjodel-w-pascal0app`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-16-2325/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `34cba1da4` is the tip of `jjsem-pascal0-app`; the prompt files of the branch read `Status: eseguito` at `34cba1da4`; `git worktree list` shows `jjsem-pascal0-app` only in `/Users/alfonso/jjodel-w-pascal0app`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 34cba1da4` (measured above: zero conflicts). `git diff --name-only 43b80f57e 34cba1da4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 43b80f57e alfonso-frontend-jjtl` with `git diff --name-only 43b80f57e 34cba1da4` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — test: Pascal-0 with separators and else, run in the app (P-2026-12-16-2040)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: Run in Run mode leaves Not started on Pascal-0 Goldbach` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: a fragment cannot target an optional 0..1 slot such as else` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: importing a .jjodel into an empty profile names it copy` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: the EBNF import keeps the metamodel name metamodel_1` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: the Tip popover covers the Simulation pill` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — test: Pascal-0 in the app, Phase 2: Goldbach to the end, file committed (P-2026-12-16-2040)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: a second model from text while the first applies breaks the first` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: the opsem halt line names an internal transition id` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: no Simulation pill on the metamodel canvas after the Simulation toggle` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: Initial values asks for variables the program writes first` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — fix: lane-run's own commits under its lock pass the hook (P-2026-12-16-1911)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: lane-run-self-lock into alfonso-frontend-jjtl (P-2026-12-16-2146)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 34cba1da4`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-pascal0-app into alfonso-frontend-jjtl (P-2026-12-16-2325)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `34cba1da4` in `/Users/alfonso/jjodel-w-pascal0app`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-pascal0app`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 4b6f48330 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-pascal0-app merge (P-2026-12-16-2325)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-pascal0app`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
