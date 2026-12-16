# Prompt: merge jjsem-terminate-frame into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-14-0338
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-14-0338 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `ff714aa4a`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-terminate-frame` into the trunk with one merge commit, `--no-ff`, of the explicit sha `1f8028dea`, in the shape of `36f2148dd` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `0c5565e48`. The branch carries, on top of the base, 10 commits:

- `1f8028dea` docs: Status flip and log entry, jjsem-terminate-frame took the trunk (P-2026-12-14-0245)
- `fe61adc24` merge: jjsem-terminate-frame takes alfonso-frontend-jjtl (P-2026-12-14-0245)
- `dfb01854a` docs: add prompt P-2026-12-14-0245, merge alfonso-frontend-jjtl into jjsem-terminate-frame
- `f79636d7e` docs: P-2026-12-14-0015 Status eseguito
- `fcca88270` docs: crops and log entry, terminate gaps and frame card (P-2026-12-14-0015)
- `b8de90cc6` docs(decisions): R-OPS-46, terminate gaps, done under the list frame (P-2026-12-14-0015)
- `9c347b129` feat(jjsem): frame card, done under the list and labels on their arcs (P-2026-12-14-0015)
- `f8792fc5f` test(jjsem): pin the size of every card with a binder (P-2026-12-14-0015)
- `0bd9746d7` feat(jjsem): terminate disc fills its ring, final dot named (P-2026-12-14-0015)
- `89fb79457` docs: add prompt P-2026-12-14-0015, JjSem terminate contrast and frame layout

The trunk carries, since the base, 6 commits:

- `ff714aa4a` docs: checkpoint of chat C-2026-12-13-1850, final (RC-57 to RC-60)
- `a44f199e0` docs: Status flip and log entry for the harness-ceilings merge (P-2026-12-14-0302)
- `36f2148dd` merge: harness-ceilings into alfonso-frontend-jjtl (P-2026-12-14-0302)
- `28fa46dc1` docs: add prompt P-2026-12-14-0302, merge harness-ceilings into alfonso-frontend-jjtl
- `90cc14e90` docs: RC-60 ceilings without the chat, read windows, Phase 2 fresh (P-2026-12-14-0010)
- `a4717fe2e` feat(lane-run): ceilings continue without the chat, read windows (P-2026-12-14-0010)

Measured by `lane-run merge` at 2026-12-14 03:38, trunk at `ff714aa4a`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 1f8028dea`: zero conflicts.
- Files changed since the base: 9 on the branch side, 12 on the trunk side; on both sides: `docs/decisions.md`.
- `git diff --name-only 0c5565e48 1f8028dea -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-14_0015_prompt_jjsem_terminate_contrast_and_frame_layout.md` (eseguito), `claude_2026-12-14_0245_prompt_jjsem-terminate-frame_take_trunk.md` (eseguito 2026-12-14 · lane jjsem-terminate-frame · fe61adc24 · verifica visiva passata 2026-12-14 (chat, unattended; Alfonso in the morning digest)).
- `git worktree list`: `jjsem-terminate-frame` in `/Users/alfonso/jjodel-w-jjsemframe`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-14-0338/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `1f8028dea` is the tip of `jjsem-terminate-frame`; the prompt files of the branch read `Status: eseguito` at `1f8028dea`; `git worktree list` shows `jjsem-terminate-frame` only in `/Users/alfonso/jjodel-w-jjsemframe`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 1f8028dea` (measured above: zero conflicts). `git diff --name-only 0c5565e48 1f8028dea -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 0c5565e48 alfonso-frontend-jjtl` with `git diff --name-only 0c5565e48 1f8028dea` (measured above: `docs/decisions.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-46` (branch), `RC-60` (trunk); control: `- **RC-61**` none.
   - `docs/log-inbox/jjsem-terminate-frame.md`: the heading `## 2026-12-14 — feat: JjSem terminate against bull's eye, frame card without crossings` once (branch).
   - `docs/log-inbox/jjsem-terminate-frame.md`: the heading `## 2026-12-14 — merge: jjsem-terminate-frame takes alfonso-frontend-jjtl (P-2026-12-14-0245)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — feat: ceilings continue without the chat, read windows, Phase 2 fresh (P-2026-12-14-0010)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — merge: harness-ceilings into alfonso-frontend-jjtl (P-2026-12-14-0302)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 1f8028dea`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-terminate-frame into alfonso-frontend-jjtl (P-2026-12-14-0338)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `1f8028dea` in `/Users/alfonso/jjodel-w-jjsemframe`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-jjsemframe`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only ff714aa4a HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/jjsem-terminate-frame.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-terminate-frame merge (P-2026-12-14-0338)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-jjsemframe`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
