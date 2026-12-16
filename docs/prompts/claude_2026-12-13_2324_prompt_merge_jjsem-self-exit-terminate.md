# Prompt: merge jjsem-self-exit-terminate into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-13-2324
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge; zero conflicts measured)
Status: da eseguire

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-13-2324 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `528b9c3cb`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-self-exit-terminate` into the trunk with one merge commit, `--no-ff`, of the explicit sha `6947cc15c`, in the shape of `a51cfb32b` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `504892201`. The branch carries, on top of the base, 6 commits:

- `6947cc15c` docs: P-2026-12-13-2245 status eseguito
- `8be1cea3b` docs: crops and log entry, self final and done terminate (P-2026-12-13-2245)
- `d1b46a74e` docs: R-OPS-44 self final bare, R-OPS-45 done as terminate (P-2026-12-13-2245)
- `4409ad073` feat(jjsem): done drawn as the BPMN terminate end event (P-2026-12-13-2245)
- `b52d7abf3` feat(jjsem): self final captioned bare in Fragments (P-2026-12-13-2245)
- `cc629f155` docs: add prompt P-2026-12-13-2245, JjSem self final caption and done as terminate

The trunk carries, since the base, 9 commits:

- `528b9c3cb` docs: add prompt P-2026-12-13-2230 (harness time and token cost)
- `a51cfb32b` merge: elk-routes-drop into alfonso-frontend-jjtl (P-2026-12-13-2242)
- `4796d8f2f` docs: Front line on the Phase 2 prompt of P-2026-12-13-1856 (Check E)
- `2422d430a` docs: add prompt P-2026-12-13-2242, merge elk-routes-drop into alfonso-frontend-jjtl
- `287a47536` docs: close P-2026-12-13-2021 (log entry, Status)
- `c52821744` docs: R-VP-61, router draws edges after Auto layout (P-2026-12-13-2021)
- `dfb2f03ef` fix(editor-v2): router draws every edge after Auto layout (P-2026-12-13-2021)
- `14bdb395b` docs: ELK routes after auto-layout discovery (P-2026-12-13-2021)
- `e4513c3a1` docs: add prompt P-2026-12-13-2021, ELK routes after auto-layout discovery

Measured by `lane-run merge` at 2026-12-13 23:24, trunk at `528b9c3cb`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 6947cc15c`: zero conflicts.
- Files changed since the base: 12 on the branch side, 10 on the trunk side; on both sides: `docs/decisions.md`.
- `git diff --name-only 504892201 6947cc15c -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-13_2245_prompt_jjsem_self_exit_and_done_terminate.md` (eseguito).
- `git worktree list`: `jjsem-self-exit-terminate` in `/Users/alfonso/jjodel-w-jjsemselfexit`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-13-2324/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `6947cc15c` is the tip of `jjsem-self-exit-terminate`; the prompt files of the branch read `Status: eseguito` at `6947cc15c`; `git worktree list` shows `jjsem-self-exit-terminate` only in `/Users/alfonso/jjodel-w-jjsemselfexit`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 6947cc15c` (measured above: zero conflicts). `git diff --name-only 504892201 6947cc15c -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only 504892201 alfonso-frontend-jjtl` with `git diff --name-only 504892201 6947cc15c` (measured above: `docs/decisions.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-44` (branch), `R-OPS-45` (branch), `R-VP-61` (trunk); control: `- **R-VP-62**` none.
   - `docs/log-inbox/jjsem-self-exit-terminate.md`: the heading `## 2026-12-13 — feat: JjSem views, self final captioned bare, done as the BPMN terminate` once (branch).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-13 — fix: router draws every edge after Auto layout (P-2026-12-13-2021)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 6947cc15c`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-self-exit-terminate into alfonso-frontend-jjtl (P-2026-12-13-2324)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `6947cc15c` in `/Users/alfonso/jjodel-w-jjsemselfexit`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-jjsemselfexit`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 528b9c3cb HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/jjsem-self-exit-terminate.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-self-exit-terminate merge (P-2026-12-13-2324)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-jjsemselfexit`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
