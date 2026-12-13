# Prompt: merge jjsem-efficiency-discovery into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-13-0147
Chat: C-2026-12-13-0108
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-0108)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-13-0147 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `7295d9591`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-efficiency-discovery` into the trunk with one merge commit, `--no-ff`, of the explicit sha `c2de87c1d`, in the shape of `7295d9591` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `ce18e25ef`. The branch carries, on top of the base, 4 commits:

- `c2de87c1d` docs: status of P-2026-12-13-0115 to eseguito (P-2026-12-13-0115)
- `2d0ebfe01` docs: log entry, JjSem efficiency discovery (P-2026-12-13-0115)
- `4ec7df38c` docs: JjSem efficiency bench scripts, hand .smv, raw results (P-2026-12-13-0115)
- `229c275ee` docs: JjSem efficiency discovery report (P-2026-12-13-0115)

The trunk carries, since the base, 10 commits:

- `7295d9591` merge: jjsem-done-bullseye into alfonso-frontend-jjtl (P-2026-12-13-0131)
- `4038aebdb` docs: add prompt P-2026-12-13-0131, merge jjsem-done-bullseye into alfonso-frontend-jjtl
- `e04e6317f` docs: P-2026-12-13-0015 status eseguito
- `ad4f64649` docs(crops): done as a bull's eye, frame card, Model view, end of run (P-2026-12-13-0015)
- `2480902d8` docs(log): inbox entry of the done bull's eye lane (P-2026-12-13-0015)
- `f469c99bd` docs(decisions): R-OPS-42 done bull's eye on frame, R-OPS-43 Model view (P-2026-12-13-0015)
- `0f3593071` feat(jjsem): done as a bull's eye on the frame card and Model view (P-2026-12-13-0015)
- `d57e0b0d9` feat(jjsem): done on a frame card is decided a bull's eye (P-2026-12-13-0015)
- `d3691697e` test(jjsem): pin the node sizes of every card of tiny2 and tiny3 (P-2026-12-13-0015)
- `04676ec83` docs: add prompt P-2026-12-13-0015, JjSem views, done drawn as a bull eye

Measured by `lane-run merge` at 2026-12-13 01:47, trunk at `7295d9591`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c2de87c1d`: zero conflicts.
- Files changed since the base: 18 on the branch side, 12 on the trunk side; on both sides: none.
- `git diff --name-only ce18e25ef c2de87c1d -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `jjsem-efficiency-discovery` in `/Users/alfonso/jjodel-w-jjsembench`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-13-0147/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `c2de87c1d` is the tip of `jjsem-efficiency-discovery`; the prompt files of the branch read `Status: eseguito` at `c2de87c1d`; `git worktree list` shows `jjsem-efficiency-discovery` only in `/Users/alfonso/jjodel-w-jjsembench`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c2de87c1d` (measured above: zero conflicts). `git diff --name-only ce18e25ef c2de87c1d -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only ce18e25ef alfonso-frontend-jjtl` with `git diff --name-only ce18e25ef c2de87c1d` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-42` (trunk), `R-OPS-43` (trunk); control: `- **R-OPS-44**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-13 — discovery: JjSem efficiency, execution and verification cost (P-2026-12-13-0115)` once (branch).
   - `docs/log-inbox/jjsem-done-bullseye.md`: the heading `## 2026-12-13 — feat: JjSem views, done drawn as a bull's eye` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit c2de87c1d`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-efficiency-discovery into alfonso-frontend-jjtl (P-2026-12-13-0147)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `c2de87c1d` in `/Users/alfonso/jjodel-w-jjsembench`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-jjsembench`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 7295d9591 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-efficiency-discovery merge (P-2026-12-13-0147)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-jjsembench`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
