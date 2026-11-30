# Prompt: merge sim-variables into alfonso-frontend-jjtl

Prompt-ID: P-2026-11-30-2114
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-11-30 · lane merge · ab7227f70 · verifica visiva passata 2026-11-30 (R-SIM-148 S3+S4 variables as model objects; visual GO by Alfonso 2026-11-30; DemoESM unchanged; gates green)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-2114 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `406686168`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `sim-variables` into the trunk with one merge commit, `--no-ff`, of the explicit sha `956f417cc`, in the shape of `5b9825256` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `5b9825256`. The branch carries, on top of the base, 13 commits:

- `956f417cc` docs: Status flip and log entry, sim-variables took the trunk (P-2026-11-30-2044)
- `ed6907709` merge: sim-variables takes alfonso-frontend-jjtl (P-2026-11-30-2044)
- `40b9b9f3a` docs: add prompt for merging alfonso-frontend-jjtl into sim-variables
- `84b20175a` docs(log): sim-variables closure, R-SIM-148 S3+S4 (P-2026-11-29-0858)
- `ab5f36cf4` chore(probe): sim-variables status, all checks pass after cde98a416 (P-2026-11-29-0858)
- `cde98a416` fix(sim): the Variables header note reads like the Globals one (P-2026-11-29-0858)
- `aba2851f0` chore(probe): sim-variables, the State page check reads the row text (P-2026-11-29-0858)
- `3b7876eb4` feat(sim): the State page lists the variables read-only (P-2026-11-29-0858)
- `53a5a9c0b` chore(probe): sim-variables, a model global as a Variable object (P-2026-11-29-0858)
- `7a80de47d` feat(sim): variables as model objects, modelGlobals (P-2026-11-29-0858)
- `67c196f2b` test(sim): the variable roles and modelGlobals, red at the base (P-2026-11-29-0858)
- `1fe312d22` feat(sim): domain-text parser of a variable instance (P-2026-11-29-0858)
- `195d40d82` test(sim): domain-text parser of a variable instance, red at the base (P-2026-11-29-0858)

The trunk carries, since the base, 1 commit:

- `406686168` docs: Status flip and log entry for the as-custom merge (P-2026-11-30-2037)

Measured by `lane-run merge` at 2026-11-30 21:14, trunk at `406686168`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 956f417cc`: zero conflicts.
- Files changed since the base: 25 on the branch side, 2 on the trunk side; on both sides: none.
- `git diff --name-only 5b9825256 956f417cc -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-11-30_2044_prompt_sim-variables_take_trunk.md` (eseguito 2026-11-30 · lane sim-variables · ed6907709 · verifica visiva passata 2026-11-30 (chat, unattended; Alfonso in the morning digest)).
- `git worktree list`: `sim-variables` in `/Users/alfonso/jjodel-w-simvars`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-11-30-2114/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `956f417cc` is the tip of `sim-variables`; the prompt files of the branch read `Status: eseguito` at `956f417cc`; `git worktree list` shows `sim-variables` only in `/Users/alfonso/jjodel-w-simvars`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 956f417cc` (measured above: zero conflicts). `git diff --name-only 5b9825256 956f417cc -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 5b9825256 alfonso-frontend-jjtl` with `git diff --name-only 5b9825256 956f417cc` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-30 — feat: variables as model objects, domain-text parser and variable roles (P-2026-11-29-0858)` once (branch).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-30 — merge: sim-variables takes alfonso-frontend-jjtl (P-2026-11-30-2044)` once (branch).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-11-30 — merge: as-custom into alfonso-frontend-jjtl (P-2026-11-30-2037)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 956f417cc`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: sim-variables into alfonso-frontend-jjtl (P-2026-11-30-2114)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `956f417cc` in `/Users/alfonso/jjodel-w-simvars`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-simvars`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 406686168 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/simulation.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the sim-variables merge (P-2026-11-30-2114)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-simvars`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
