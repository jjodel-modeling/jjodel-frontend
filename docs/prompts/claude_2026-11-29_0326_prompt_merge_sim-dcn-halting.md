# Prompt: merge sim-dcn-halting into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-29-0326
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-11-29 · lane merge · c0a5d7746 · verifica visiva passata 2026-11-29 (halting role R-SIM-149 S1+S2, RC-23 done on the lane crop (halt line, configuration kept); DemoESM unchanged; gates green)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-0326 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `08915207b`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `sim-dcn-halting` into the trunk with one merge commit, `--no-ff`, of the explicit sha `fcde9f40b`, in the shape of `e5f7d70a2` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `08915207b`. The branch carries, on top of the base, 8 commits:

- `fcde9f40b` docs: Status flip and log entry, sim-dcn-halting took the trunk (P-2026-11-29-0305)
- `e6f45aecb` merge: sim-dcn-halting takes alfonso-frontend-jjtl (P-2026-11-29-0305)
- `22bb04ae6` docs: add prompt P-2026-11-29-0305, merge alfonso-frontend-jjtl into sim-dcn-halting
- `36507cecb` docs: log entry for the halting role H1 and the codec fill-in (P-2026-11-29-0056)
- `20fd7e80f` chore(probe): the halting role in the app, the Tank on DemoESM (P-2026-11-29-0056)
- `2379cac8f` chore(probe): the halting role on the Tank of the dcn roles report (P-2026-11-29-0056)
- `67ff9eff0` feat(sim): halting role H1 and the late-role fill-in (P-2026-11-29-0056)
- `f542854e3` test(sim): the halting role and the late-role fill-in, red (P-2026-11-29-0056)

The trunk carries, since the base, 0 commits:

- none

Measured by `lane-run merge` at 2026-11-29 03:26, trunk at `08915207b`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl fcde9f40b`: zero conflicts.
- Files changed since the base: 21 on the branch side, 0 on the trunk side; on both sides: none.
- `git diff --name-only 08915207b fcde9f40b -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-29_0305_prompt_sim-dcn-halting_take_trunk.md` (eseguito 2026-11-29 · lane sim-dcn-halting · e6f45aecb · verifica visiva passata 2026-11-29 (chat, unattended; Alfonso in the morning digest)).
- `git worktree list`: `sim-dcn-halting` in `/Users/alfonso/jjodel-w-dcnhalting`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-11-29-0326/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `fcde9f40b` is the tip of `sim-dcn-halting`; the prompt files of the branch read `Status: eseguito` at `fcde9f40b`; `git worktree list` shows `sim-dcn-halting` only in `/Users/alfonso/jjodel-w-dcnhalting`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl fcde9f40b` (measured above: zero conflicts). `git diff --name-only 08915207b fcde9f40b -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 08915207b alfonso-frontend-jjtl` with `git diff --name-only 08915207b fcde9f40b` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — feat(sim): halting role H1 and the late-role codec fill-in (P-2026-11-29-0056)` once (branch).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-dcn-halting takes alfonso-frontend-jjtl (P-2026-11-29-0305)` once (branch).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit fcde9f40b`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: sim-dcn-halting into alfonso-frontend-jjtl (P-2026-11-29-0326)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `fcde9f40b` in `/Users/alfonso/jjodel-w-dcnhalting`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-dcnhalting`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 08915207b HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/simulation.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the sim-dcn-halting merge (P-2026-11-29-0326)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-dcnhalting`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
