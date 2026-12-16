# Prompt: merge harness-go-tip-guard into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-16-1316
Chat: C-2026-12-13-1850
Request: none (rendered by lane-run, no chat URL known for C-2026-12-13-1850)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-16 · lane merge · b248cc96b · verifica visiva passata 2026-12-16 (no visual surface: lane-run code and governance docs; port 3001 up)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-16-1316 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `ee6293245`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `harness-go-tip-guard` into the trunk with one merge commit, `--no-ff`, of the explicit sha `2859aafb1`, in the shape of `690eb52d6` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `bb283825e`. The branch carries, on top of the base, 3 commits:

- `2859aafb1` docs: RC-73, every push of go carries only the merge's own commits (P-2026-12-16-1250)
- `f0d54b206` feat(lane-run): every push of go carries only the merge's own commits (P-2026-12-16-1250)
- `4ecc570e6` docs: add prompt P-2026-12-16-1250, every push of go carries only the merge commits

The trunk carries, since the base, 9 commits:

- `ee6293245` docs: Status flip and log entry for the jjsem-fragment-scaffold merge (P-2026-12-16-1238)
- `721054b04` docs: R-OPS-55 to 60 headers in the register vocabulary (P-2026-12-16-1238)
- `690eb52d6` merge: jjsem-fragment-scaffold into alfonso-frontend-jjtl (P-2026-12-16-1238)
- `e1a49473c` docs: add prompt P-2026-12-16-1238, merge jjsem-fragment-scaffold into alfonso-frontend-jjtl
- `8af136220` docs: Status flip and log entry for Create fragments (P-2026-12-16-1112)
- `f22894b43` docs(jjsem): R-OPS-55 to 60 and crops of Create fragments (P-2026-12-16-1112)
- `6bdc118f8` feat(jjsem): create the missing fragments of a language in one step (P-2026-12-16-1112)
- `3cb0577a7` docs(jjsem): discovery report, create the missing fragments in one step (P-2026-12-16-1112)
- `cfb1706d5` docs: add prompt P-2026-12-16-1112, create the missing JjSem fragments in one step

Measured by `lane-run merge` at 2026-12-16 13:16, trunk at `ee6293245`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 2859aafb1`: zero conflicts.
- Files changed since the base: 8 on the branch side, 19 on the trunk side; on both sides: `docs/decisions.md`.
- `git diff --name-only bb283825e 2859aafb1 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: `docs/PROTOCOL.md`.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-16_1250_prompt_harness_go_tip_guard.md` (eseguito 2026-12-16 · lane harness-go-tip-guard · f0d54b206 · verifica visiva non applicabile).
- `git worktree list`: `harness-go-tip-guard` in `/Users/alfonso/jjodel-w-gotip`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** governance files changed on the branch: `docs/PROTOCOL.md`; no `--governance-goahead` needed: cited by RC-73, decided or ratified by Alfonso (RC-57)

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-16-1316/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `2859aafb1` is the tip of `harness-go-tip-guard`; the prompt files of the branch read `Status: eseguito` at `2859aafb1`; `git worktree list` shows `harness-go-tip-guard` only in `/Users/alfonso/jjodel-w-gotip`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 2859aafb1` (measured above: zero conflicts). `git diff --name-only bb283825e 2859aafb1 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only bb283825e alfonso-frontend-jjtl` with `git diff --name-only bb283825e 2859aafb1` (measured above: `docs/decisions.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-73` (branch), `R-OPS-55` (trunk), `R-OPS-56` (trunk), `R-OPS-57` (trunk), `R-OPS-58` (trunk), `R-OPS-59` (trunk), `R-OPS-60` (trunk); control: `- **R-OPS-61**` none.
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — feat: every push of go carries only the merge's own commits (P-2026-12-16-1250)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — feat: JjSem, create the missing fragments in one step (P-2026-12-16-1112)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — merge: jjsem-fragment-scaffold into alfonso-frontend-jjtl (P-2026-12-16-1238)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 2859aafb1`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: harness-go-tip-guard into alfonso-frontend-jjtl (P-2026-12-16-1316)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `2859aafb1` in `/Users/alfonso/jjodel-w-gotip`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-gotip`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only ee6293245 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/harness.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the harness-go-tip-guard merge (P-2026-12-16-1316)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-gotip`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
