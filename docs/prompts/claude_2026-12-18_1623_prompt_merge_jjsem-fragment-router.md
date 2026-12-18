# Prompt: merge jjsem-fragment-router into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-18-1623
Chat: C-2026-12-16-1112
Request: none (rendered by lane-run, no chat URL known for C-2026-12-16-1112)
Lane: full (merge; 2 conflicts: `docs/decisions.md`, `docs/log-inbox/object-layer.md` measured)
Status: eseguito 2026-12-18 · lane merge · e71a64973 · verifica visiva passata 2026-12-18 (crops for/if/while/repeat read by the chat, shapes as in main.html; the 18 red files labelled inherited rerun alone at low load: 17 green, only the 5 known of requiredRepeats red)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-18-1623 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `5bf382d4d`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-fragment-router` into the trunk with one merge commit, `--no-ff`, of the explicit sha `c2ec8a5ce`, in the shape of `d528482fd` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `d2221aefa`. The branch carries, on top of the base, 7 commits:

- `c2ec8a5ce` docs: log entry for the fragment router, second round (P-2026-12-18-1352)
- `5c8723417` docs: R-OPS-90/91 second round, crops, Status (P-2026-12-18-1352)
- `ef8289b17` feat(jjsem): fragment router, the look of main.html (P-2026-12-18-1352)
- `5fe299742` docs: the rows of the fragment router renumbered R-OPS-90 and 91 (P-2026-12-18-1352)
- `53012e8fc` docs: log entry for the fragment router (P-2026-12-18-1352)
- `eeb130c95` docs: R-OPS-86/87, crops, Status flip for the fragment router (P-2026-12-18-1352)
- `f3d75ea84` feat(jjsem): orthogonal fragment layout as a pure module (P-2026-12-18-1352)

The trunk carries, since the base, 17 commits:

- `5bf382d4d` docs: Status flip and log entry for the jjsem-fragment-band merge (P-2026-12-18-1548)
- `d528482fd` merge: jjsem-fragment-band into alfonso-frontend-jjtl (P-2026-12-18-1548)
- `e083d990b` docs: add prompt P-2026-12-18-1548, merge jjsem-fragment-band into alfonso-frontend-jjtl
- `1541c54d8` docs: Status flip and log entry for the jjsem-breakpoint-turn merge (P-2026-12-18-1415)
- `d8d761d0e` merge: jjsem-breakpoint-turn into alfonso-frontend-jjtl (P-2026-12-18-1415)
- `8d3fdf406` docs: add prompt P-2026-12-18-1415, merge jjsem-breakpoint-turn into alfonso-frontend-jjtl
- `c28ef28bf` docs: the rows of the fragment band renumbered R-OPS-88 and 89 (P-2026-12-18-1351)
- `53328c508` docs: log entry for the fragment band (P-2026-12-18-1351)
- `3ad87803b` docs: R-OPS-86, R-OPS-87, crops and Status of the fragment band (P-2026-12-18-1351)
- `6039b1bc8` test(jjsem): the band reads a rule over several lines (P-2026-12-18-1351)
- `7e1a082d9` docs: log entry for the breakpoint at every turn (P-2026-12-18-1350)
- `9273702af` docs: R-OPS-86..87, breakpoint crop, Status flip (P-2026-12-18-1350)
- `c1a7d45d3` test(jjsem): the fragment band probe (P-2026-12-18-1351)
- `f1245cbca` test(sim): probe of a For breakpoint stopping at each turn (P-2026-12-18-1350)
- `aa3b1662b` feat(jjsem): each fragment card opens with the band of its EBNF rule (P-2026-12-18-1351)
- `9eace72b8` feat(sim): a breakpoint on a For stops at every turn (P-2026-12-18-1350)
- `73d58f184` feat(jjsem): the band helper, the EBNF rule of a fragment's class (P-2026-12-18-1351)

Measured by `lane-run merge` at 2026-12-18 16:23, trunk at `5bf382d4d`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c2ec8a5ce`: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/object-layer.md`.
- Files changed since the base: 15 on the branch side, 19 on the trunk side; on both sides: `docs/decisions.md`, `docs/log-inbox/object-layer.md`.
- `git diff --name-only d2221aefa c2ec8a5ce -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `jjsem-fragment-router` in `/Users/alfonso/jjodel-w-fragroute`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-18-1623/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `c2ec8a5ce` is the tip of `jjsem-fragment-router`; the prompt files of the branch read `Status: eseguito` at `c2ec8a5ce`; `git worktree list` shows `jjsem-fragment-router` only in `/Users/alfonso/jjodel-w-fragroute`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl c2ec8a5ce` (measured above: 2 conflicts: `docs/decisions.md`, `docs/log-inbox/object-layer.md`). `git diff --name-only d2221aefa c2ec8a5ce -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only d2221aefa alfonso-frontend-jjtl` with `git diff --name-only d2221aefa c2ec8a5ce` (measured above: `docs/decisions.md`, `docs/log-inbox/object-layer.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-90` (branch), `R-OPS-91` (branch), `R-OPS-86` (trunk), `R-OPS-87` (trunk), `R-OPS-88` (trunk), `R-OPS-89` (trunk); control: `- **R-OPS-92**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-18 — feat: JjSem fragments, orthogonal layout as a pure module (P-2026-12-18-1352)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-18 — feat: JjSem fragment router, the look of main.html (P-2026-12-18-1352, second round)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-18 — feat: JjSem, a breakpoint on a For stops at every turn (P-2026-12-18-1350)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-18 — merge: jjsem-breakpoint-turn into alfonso-frontend-jjtl (P-2026-12-18-1415)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-18 — feat: JjSem Fragments view, each card opens with the band of its EBNF rule (P-2026-12-18-1351)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-18 — merge: jjsem-fragment-band into alfonso-frontend-jjtl (P-2026-12-18-1548)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit c2ec8a5ce`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-fragment-router into alfonso-frontend-jjtl (P-2026-12-18-1623)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `c2ec8a5ce` in `/Users/alfonso/jjodel-w-fragroute`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-fragroute`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only 5bf382d4d HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-fragment-router merge (P-2026-12-18-1623)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-fragroute`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
