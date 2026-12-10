# Prompt: merge run-pill-everywhere into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-10-2106
Chat: C-2026-12-10-1315
Request: https://claude.ai/code/session_01DQt9R41VBFzML3yyoUgmU6 (merge of run-pill-everywhere launched by chat C-2026-12-10-1315)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-10-2106 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `c7156e338`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `run-pill-everywhere` into the trunk with one merge commit, `--no-ff`, of the explicit sha `1e331f742`, in the shape of `1ed8f7d4b` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `31db68ff6`. The branch carries, on top of the base, 3 commits:

- `1e331f742` docs: log entry and tickets, run pill everywhere S4 (P-2026-12-10-1731)
- `81fff9605` feat: run pill in every tab, derivations to the navigator (S4) (P-2026-12-10-1731)
- `a756ceba2` docs: discovery run pill everywhere, Phase 1 (P-2026-12-10-1731)

The trunk carries, since the base, 6 commits:

- `c7156e338` docs(prompts): JjSem Model view, slice 1 (P-2026-12-10-2045)
- `249d9c0e4` docs(decisions): R-OPS-13..20, Fragments and Model views of JjSem (P-2026-12-10-1900)
- `1ed8f7d4b` merge: jjsem-fragments-discovery into alfonso-frontend-jjtl (P-2026-12-10-1900)
- `41ec5c871` docs: log entry, JjSem Fragments and Model views discovery (P-2026-12-10-1900)
- `4921a3bbc` docs(discovery): read-only Fragments and Model views of JjSem (P-2026-12-10-1900)
- `39a9c3352` docs(prompts): header of P-2026-12-10-1900 fit for lane-run --auto

Measured by `lane-run merge` at 2026-12-10 21:06, trunk at `c7156e338`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 1e331f742`: zero conflicts.
- Files changed since the base: 18 on the branch side, 5 on the trunk side; on both sides: none.
- `git diff --name-only 31db68ff6 1e331f742 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `run-pill-everywhere` in `/Users/alfonso/jjodel-w-runpill`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-10-2106/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `1e331f742` is the tip of `run-pill-everywhere`; the prompt files of the branch read `Status: eseguito` at `1e331f742`; `git worktree list` shows `run-pill-everywhere` only in `/Users/alfonso/jjodel-w-runpill`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 1e331f742` (measured above: zero conflicts). `git diff --name-only 31db68ff6 1e331f742 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 31db68ff6 alfonso-frontend-jjtl` with `git diff --name-only 31db68ff6 1e331f742` (measured above: none). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-13` (trunk), `R-OPS-14` (trunk), `R-OPS-15` (trunk), `R-OPS-16` (trunk), `R-OPS-17` (trunk), `R-OPS-18` (trunk), `R-OPS-19` (trunk), `R-OPS-20` (trunk); control: `- **R-OPS-21**` none.
   - `docs/log-inbox/run-pill-everywhere.md`: the heading `## 2026-12-10 — feat: run pill in every tab, derivations to the navigator (S4)` once (branch).
   - `docs/log-inbox/run-pill-everywhere.md`: the heading `## 2026-12-10 — ticket: «Edit semantics…» request outlives its click` once (branch).
   - `docs/log-inbox/run-pill-everywhere.md`: the heading `## 2026-12-10 — ticket: tip gates red at a756ceba2 (tests and codegen-lazy)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-10 — docs: discovery, read-only Fragments and Model views of JjSem (P-2026-12-10-1900)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 1e331f742`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: run-pill-everywhere into alfonso-frontend-jjtl (P-2026-12-10-2106)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `1e331f742` in `/Users/alfonso/jjodel-w-runpill`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-runpill`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only c7156e338 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/run-pill-everywhere.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the run-pill-everywhere merge (P-2026-12-10-2106)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-runpill`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
