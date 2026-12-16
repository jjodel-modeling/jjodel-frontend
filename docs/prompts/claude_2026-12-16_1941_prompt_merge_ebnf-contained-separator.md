# Prompt: merge ebnf-contained-separator into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-16-1941
Chat: C-2026-12-16-1112
Request: none (rendered by lane-run, no chat URL known for C-2026-12-16-1112)
Lane: full (merge; zero conflicts measured)
Status: eseguito 2026-12-16 · lane merge · 8388054b9 · verifica visiva passata 2026-12-16 (passed, chat C-2026-12-16-1112, unattended: no visual surface (grammar, parser, printer, check); the chat read the diff; gates green, ebnfDelta timed out under load and is green alone; Pascal-0 in the app is the next lane)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-16-1941 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `88e0103c7`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `ebnf-contained-separator` into the trunk with one merge commit, `--no-ff`, of the explicit sha `c90199a30`, in the shape of `0d9a382af` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `d8278ddfc`. The branch carries, on top of the base, 8 commits:

- `c90199a30` docs: Status flip and log entry, ebnf-contained-separator took the trunk (P-2026-12-16-1834)
- `9e52faf03` merge: ebnf-contained-separator takes alfonso-frontend-jjtl (P-2026-12-16-1834)
- `94a2060eb` docs: add prompt P-2026-12-16-1834, merge alfonso-frontend-jjtl into ebnf-contained-separator
- `f71ac01e8` docs: log entry and Status flip, contained separator (P-2026-12-16-1708)
- `099158cee` docs: decisions R-TXT-128..130, a separator between contained objects (P-2026-12-16-1708)
- `69d1f8e94` feat(textual): a separator between contained objects (P-2026-12-16-1708)
- `f813d3a24` docs: discovery, a separator between contained objects (P-2026-12-16-1708)
- `449e2537d` docs: add prompt P-2026-12-16-1708, a separator between contained objects

The trunk carries, since the base, 21 commits:

- `88e0103c7` docs: Status flip and log entry for the jjsem-div-mod merge (P-2026-12-16-1913)
- `0d9a382af` merge: jjsem-div-mod into alfonso-frontend-jjtl (P-2026-12-16-1913)
- `1dd46065a` docs: add prompt P-2026-12-16-1913, merge jjsem-div-mod into alfonso-frontend-jjtl
- `dccf501ec` docs: Status flip and log entry for the node22-everywhere merge (P-2026-12-16-1824)
- `b93717ea8` docs: log line for the div/mod infix fix (P-2026-12-16-1709)
- `fe7a02efc` fix(opsem): keep a div or mod right of * in parens (P-2026-12-16-1709)
- `b9c8ffc91` merge: node22-everywhere into alfonso-frontend-jjtl (P-2026-12-16-1824)
- `078b5c4fe` docs: add prompt P-2026-12-16-1824, merge node22-everywhere into alfonso-frontend-jjtl
- `40d636582` docs: R-OPS-66/67, log entry, tickets, Status flip (P-2026-12-16-1709)
- `9303e186e` feat(opsem): div and mod in JjSem, zero divisor halts (P-2026-12-16-1709)
- `ff4521ed6` docs: Status flip and log entry, node22-everywhere took the trunk (P-2026-12-16-1728)
- `e66ebd0f3` merge: node22-everywhere takes alfonso-frontend-jjtl (P-2026-12-16-1728)
- `42f8d01a2` docs: add prompt P-2026-12-16-1728, merge alfonso-frontend-jjtl into node22-everywhere
- `ef6d90c0f` docs: discovery, JjSem div and mod down to the .smv (P-2026-12-16-1709)
- `06cc30989` docs: add prompt P-2026-12-16-1709, div and mod in JjSem, Pascal-0 fixture
- `343ff672b` test(jjsem): Pascal-0 prototype, grammar, semantics and three programs
- `f5be7119a` docs: P-2026-12-13-1651 status eseguito, log entry
- `3e1912877` docs: report node 22 everywhere, plist patch and restarts (P-2026-12-13-1651)
- `b11f4cbe5` docs: chat gates and 3001 on the engine via lane-run exec (P-2026-12-13-1651)
- `f903ada96` docs(lane-board): the plist example starts the board through exec (P-2026-12-13-1651)
- `f6f419cb5` feat(lane-run): exec runs any command on the engine (P-2026-12-13-1651)

Measured by `lane-run merge` at 2026-12-16 19:41, trunk at `88e0103c7`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c90199a30`: zero conflicts.
- Files changed since the base: 15 on the branch side, 32 on the trunk side; on both sides: `docs/decisions.md`.
- `git diff --name-only d8278ddfc c90199a30 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-16_1708_prompt_ebnf_contained_separator.md` (eseguito 2026-12-16 · lane full (Phase 2) · 69d1f8e94 · verifica visiva non applicabile · log entry in docs/log-inbox/codegen.md), `claude_2026-12-16_1834_prompt_ebnf-contained-separator_take_trunk.md` (eseguito 2026-12-16 · lane ebnf-contained-separator · 9e52faf03 · verifica visiva passata 2026-12-16 (chat, unattended; Alfonso in the morning digest)).
- `git worktree list`: `ebnf-contained-separator` in `/Users/alfonso/jjodel-w-ebnfsep`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-16-1941/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `c90199a30` is the tip of `ebnf-contained-separator`; the prompt files of the branch read `Status: eseguito` at `c90199a30`; `git worktree list` shows `ebnf-contained-separator` only in `/Users/alfonso/jjodel-w-ebnfsep`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c90199a30` (measured above: zero conflicts). `git diff --name-only d8278ddfc c90199a30 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only d8278ddfc alfonso-frontend-jjtl` with `git diff --name-only d8278ddfc c90199a30` (measured above: `docs/decisions.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-TXT-128` (branch), `R-TXT-129` (branch), `R-TXT-130` (branch), `R-OPS-66` (trunk), `R-OPS-67` (trunk); control: `- **R-OPS-68**` none.
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-16 — feat: a separator between contained objects (P-2026-12-16-1708)` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-16 — merge: ebnf-contained-separator takes alfonso-frontend-jjtl (P-2026-12-16-1834)` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-13 — feat: lane-run exec puts the board, 3001 and the chat's gates on the engine (P-2026-12-13-1651)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: node22-everywhere takes alfonso-frontend-jjtl (P-2026-12-16-1728)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-16 — merge: node22-everywhere into alfonso-frontend-jjtl (P-2026-12-16-1824)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — feat: JjSem div and mod, a zero divisor halts, Pascal-0 fixture (P-2026-12-16-1709)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: the panel names a division by zero by its bare operation name` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — ticket: the comment of JjEL .mod() says always positive` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-16 — merge: jjsem-div-mod into alfonso-frontend-jjtl (P-2026-12-16-1913)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit c90199a30`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: ebnf-contained-separator into alfonso-frontend-jjtl (P-2026-12-16-1941)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `c90199a30` in `/Users/alfonso/jjodel-w-ebnfsep`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-ebnfsep`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 88e0103c7 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/codegen.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the ebnf-contained-separator merge (P-2026-12-16-1941)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-ebnfsep`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
