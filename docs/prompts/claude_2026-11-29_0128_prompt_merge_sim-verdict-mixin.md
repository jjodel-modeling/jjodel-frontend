# Prompt: merge sim-verdict-mixin into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-29-0128
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge; 1 conflict: `docs/log-inbox/simulation.md` measured)
Status: eseguito 2026-11-29 · lane merge · 61e4c9861 · verifica visiva passata 2026-11-29 (bindingCompat verdict change for mixin cases only (R-SIM-150); 0 of 94 demo binding candidates move (P-2026-11-28-2355 probe); gates green; no demo scene change)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-0128 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `b0876b20c`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `sim-verdict-mixin` into the trunk with one merge commit, `--no-ff`, of the explicit sha `2fef4c7a4`, in the shape of `a81105858` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `296f675c6`. The branch carries, on top of the base, 3 commits:

- `2fef4c7a4` docs(log): entry for the mixin verdicts lane (P-2026-11-29-0055)
- `57852b5dc` feat(sim): mixin rule for the reference-type and subclass verdicts (P-2026-11-29-0055)
- `bef84048a` test(sim): mixin rule for the reference-type and subclass verdicts, red (P-2026-11-29-0055)

The trunk carries, since the base, 15 commits:

- `b0876b20c` docs: Status flip and log entry for the sim-stc-facts merge (P-2026-11-29-0113)
- `a81105858` merge: sim-stc-facts into alfonso-frontend-jjtl (P-2026-11-29-0113)
- `6bf2ee08e` docs: add prompt P-2026-11-29-0113, merge sim-stc-facts into alfonso-frontend-jjtl
- `9451fb768` docs: Status flip and log entry for the sim-dcn-roles merge (P-2026-11-29-0059)
- `152bff11f` merge: sim-dcn-roles into alfonso-frontend-jjtl (P-2026-11-29-0059)
- `1d1bead84` docs: add prompt P-2026-11-29-0059, merge sim-dcn-roles into alfonso-frontend-jjtl
- `20a4164ea` docs: Status flip and log entry for the onto-stc-graded merge (P-2026-11-28-2350)
- `dbadaa4e6` docs(sessioni): checkpoint of chat C-2026-11-27-2037 (DCN crossing, first-frame fixes)
- `8ac543a3b` docs: Status flip for the STC paper facts discovery (P-2026-11-28-2355)
- `bb91df051` docs(discovery): STC paper facts and request 5, measured (P-2026-11-28-2355)
- `689f86d7b` chore(probe): STC paper facts and request 5 verdicts (P-2026-11-28-2355)
- `609c49599` docs: Status flip for the dcn_to_esm roles discovery (P-2026-11-28-2245)
- `522686b12` Merge branch 'alfonso-frontend-jjtl' into sim-dcn-roles
- `04d1b11c3` docs(discovery): simulator roles for dcn_to_esm machines (P-2026-11-28-2245)
- `e2f6fdac6` chore(probe): DCN vs ESM halting bench for dcn_to_esm roles (P-2026-11-28-2245)

Measured by `lane-run merge` at 2026-11-29 01:28, trunk at `b0876b20c`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 2fef4c7a4`: 1 conflict: `docs/log-inbox/simulation.md`.
- Files changed since the base: 4 on the branch side, 14 on the trunk side; on both sides: `docs/log-inbox/simulation.md`.
- `git diff --name-only 296f675c6 2fef4c7a4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `sim-verdict-mixin` in `/Users/alfonso/jjodel-w-verdictmixin`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-11-29-0128/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `2fef4c7a4` is the tip of `sim-verdict-mixin`; the prompt files of the branch read `Status: eseguito` at `2fef4c7a4`; `git worktree list` shows `sim-verdict-mixin` only in `/Users/alfonso/jjodel-w-verdictmixin`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 2fef4c7a4` (measured above: 1 conflict: `docs/log-inbox/simulation.md`). `git diff --name-only 296f675c6 2fef4c7a4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 296f675c6 alfonso-frontend-jjtl` with `git diff --name-only 296f675c6 2fef4c7a4` (measured above: `docs/log-inbox/simulation.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — feat: mixin rule for the reference-type and subclass verdicts (P-2026-11-29-0055)` once (branch).
   - `docs/log-inbox/instance-of.md`: the heading `## 2026-11-29 — merge: onto-stc-graded into alfonso-frontend-jjtl (P-2026-11-28-2350)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-28 — discovery: simulator roles for dcn_to_esm machines (P-2026-11-28-2245)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-dcn-roles into alfonso-frontend-jjtl (P-2026-11-29-0059)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — discovery: STC paper facts and request 5 verdicts, measured` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-stc-facts into alfonso-frontend-jjtl (P-2026-11-29-0113)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 2fef4c7a4`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: sim-verdict-mixin into alfonso-frontend-jjtl (P-2026-11-29-0128)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `2fef4c7a4` in `/Users/alfonso/jjodel-w-verdictmixin`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-verdictmixin`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only b0876b20c HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/simulation.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the sim-verdict-mixin merge (P-2026-11-29-0128)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-verdictmixin`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
