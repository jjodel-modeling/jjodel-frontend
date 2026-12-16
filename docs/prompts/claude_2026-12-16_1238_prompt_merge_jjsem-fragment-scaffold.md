# Prompt: merge jjsem-fragment-scaffold into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-16-1238
Chat: C-2026-12-16-1112
Request: none (rendered by lane-run, no chat URL known for C-2026-12-16-1112)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-16 · lane merge · 690eb52d6 · resolved: 2026-12-16 13:03 · chat-C-2026-12-16-1112 · the two new reds (decisionsQuery, docsDigest) were the headers of R-OPS-55..60: annotations and verified: test outside the register vocabulary; headers fixed in a docs commit on top of the merge, both files green alone (101 of 101); the other reds are inherited · verifica visiva passata 2026-12-16 (Chat read the three crops of P-2026-12-16-1112 from the branch, not from the merged tree: empty state with Stmt, Decl, Expr, Type; seven cards with their slots; While with w.body wired to w. Probe of the lane: two Undo return to the empty state.)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-16-1238 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `bb283825e`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-fragment-scaffold` into the trunk with one merge commit, `--no-ff`, of the explicit sha `8af136220`, in the shape of `65e14984e` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `9e61140dc`. The branch carries, on top of the base, 5 commits:

- `8af136220` docs: Status flip and log entry for Create fragments (P-2026-12-16-1112)
- `f22894b43` docs(jjsem): R-OPS-55 to 60 and crops of Create fragments (P-2026-12-16-1112)
- `6bdc118f8` feat(jjsem): create the missing fragments of a language in one step (P-2026-12-16-1112)
- `3cb0577a7` docs(jjsem): discovery report, create the missing fragments in one step (P-2026-12-16-1112)
- `cfb1706d5` docs: add prompt P-2026-12-16-1112, create the missing JjSem fragments in one step

The trunk carries, since the base, 12 commits:

- `bb283825e` docs: Status flip and log entry for the harness-go-direct-push merge (P-2026-12-16-1140)
- `65e14984e` merge: harness-go-direct-push into alfonso-frontend-jjtl (P-2026-12-16-1140)
- `84273b264` docs: add prompt P-2026-12-16-1140, merge harness-go-direct-push into alfonso-frontend-jjtl
- `8a15611c2` docs: RC-72, go pushes the closure of a green direct merge (P-2026-12-16-1120)
- `bb2c788d3` feat(lane-run): go pushes the closure of a green direct merge (P-2026-12-16-1120)
- `cae684e8c` docs: add prompt P-2026-12-16-1120, go pushes the closure of a green direct merge
- `1ad843b85` docs: Status flip and log entry for the harness-push-permanent merge (P-2026-12-16-1014)
- `54afbcab4` merge: harness-push-permanent into alfonso-frontend-jjtl (P-2026-12-16-1014)
- `98033f1c6` docs: add prompt P-2026-12-16-1014, merge harness-push-permanent into alfonso-frontend-jjtl
- `f52521c6c` docs: RC-71, push after resolve and go permanent (P-2026-12-16-1005)
- `06531181e` feat(lane-run): push after resolve and go made permanent (P-2026-12-16-1005)
- `8108339f6` docs: add prompt P-2026-12-16-1005, push after resolve and go made permanent

Measured by `lane-run merge` at 2026-12-16 12:38, trunk at `bb283825e`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8af136220`: zero conflicts.
- Files changed since the base: 18 on the branch side, 12 on the trunk side; on both sides: `docs/decisions.md`.
- `git diff --name-only 9e61140dc 8af136220 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-16_1112_prompt_jjsem_fragment_scaffold.md` (eseguito 2026-12-16 · lane object-layer · 6bdc118f8).
- `git worktree list`: `jjsem-fragment-scaffold` in `/Users/alfonso/jjodel-w-jjsemscaffold`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-16-1238/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `8af136220` is the tip of `jjsem-fragment-scaffold`; the prompt files of the branch read `Status: eseguito` at `8af136220`; `git worktree list` shows `jjsem-fragment-scaffold` only in `/Users/alfonso/jjodel-w-jjsemscaffold`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 8af136220` (measured above: zero conflicts). `git diff --name-only 9e61140dc 8af136220 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 9e61140dc alfonso-frontend-jjtl` with `git diff --name-only 9e61140dc 8af136220` (measured above: `docs/decisions.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-55` (branch), `R-OPS-56` (branch), `R-OPS-57` (branch), `R-OPS-58` (branch), `R-OPS-59` (branch), `R-OPS-60` (branch), `RC-71` (trunk), `RC-72` (trunk); control: `- **RC-73**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — feat: JjSem, create the missing fragments in one step (P-2026-12-16-1112)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat: the push after resolve and after go made permanent (P-2026-12-16-1005)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-push-permanent into alfonso-frontend-jjtl (P-2026-12-16-1014)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat: go pushes the closure of a green direct merge (P-2026-12-16-1120)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: harness-go-direct-push into alfonso-frontend-jjtl (P-2026-12-16-1140)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 8af136220`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-fragment-scaffold into alfonso-frontend-jjtl (P-2026-12-16-1238)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `8af136220` in `/Users/alfonso/jjodel-w-jjsemscaffold`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-jjsemscaffold`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only bb283825e HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-fragment-scaffold merge (P-2026-12-16-1238)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-jjsemscaffold`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
