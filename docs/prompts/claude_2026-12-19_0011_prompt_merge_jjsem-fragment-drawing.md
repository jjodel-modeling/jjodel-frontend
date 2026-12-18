# Prompt: merge jjsem-fragment-drawing into alfonso-frontend-jjtl

Prompt-ID: P-2026-12-19-0011
Chat: C-2026-12-16-1112
Request: none (rendered by lane-run, no chat URL known for C-2026-12-16-1112)
Lane: full (merge; 1 conflict: `docs/log-inbox/object-layer.md` measured)
Status: eseguito 2026-12-19 · lane merge · a3420b2a8 · verifica visiva passata 2026-12-19 (crops pascal0, tiny4 and rules read by the chat: nodes, arcs, labels and bands as main.html; arc tint per R-OPS-53)

Worktree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-release` on `alfonso-frontend-jjtl`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-19-0011 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

**Other chats.** Two merges never run at once in this tree: if the tree is dirty, a merge is in progress (`MERGE_HEAD`), or the trunk tip is not the commit that adds this file (its parent `c8e05b715`), stop and say what you see. If the tip moved because another chat added a docs-only commit on top, say so, accept it as part of the trunk, and continue: only a dirty tree or a running merge is a stop.

## COSA

Bring `jjsem-fragment-drawing` into the trunk with one merge commit, `--no-ff`, of the explicit sha `664ae05e4`, in the shape of `e71a64973` (the last merge commit on `alfonso-frontend-jjtl`; read its body first). Merge base `e71a64973`. The branch carries, on top of the base, 18 commits:

- `664ae05e4` docs: R-OPS-14, 52 amended, R-OPS-24, 28, 54, 70 retired by Alfonso (P-2026-12-18-1555)
- `d0c894790` docs: R-OPS-92 amended, Status of the fragment drawing prompts (P-2026-12-18-2335)
- `7177a17c7` docs: log entry, fragment routing budget and named exits (P-2026-12-18-2335)
- `6b324c884` test(jjsem): the overlap test of derived cards gets a 120 s timeout (P-2026-12-18-2335)
- `c97a852f8` test(jjsem): probe of named exits, crops cut to their cards (P-2026-12-18-2335)
- `826cdfbdf` feat(jjsem): named exits on derived cards (P-2026-12-18-2335)
- `ccd829cbe` feat(jjsem): a work budget for the routing of one card (P-2026-12-18-2335)
- `7d277e3af` docs: add prompt P-2026-12-18-2335, JjSem fragment drawing refinements
- `d4a567ed5` feat(jjsem): band variables, class name as written (P-2026-12-18-1555)
- `9af62a51d` docs: R-OPS-92..94, log entry, Status of the fragment drawing (P-2026-12-18-1555)
- `1b0f0512d` refactor(jjsem): drop the view's dead layout imports (P-2026-12-18-1555)
- `d79ed6741` test(jjsem): probe and crops of the fragment drawing (P-2026-12-18-1555)
- `cf2e5faad` fix(jjsem): Wire final from a connector asks for the guard (P-2026-12-18-1555)
- `f8c97ba3c` feat(jjsem): guards and effects on arcs out of a part (P-2026-12-18-1555)
- `f482867f1` feat(jjsem): selection and edit bar on the fragment drawing (P-2026-12-18-1555)
- `7182c20af` feat(jjsem): Fragments view drawn on the router (P-2026-12-18-1555)
- `b62cd478d` feat(jjsem): drawing model of a fragment for the router (P-2026-12-18-1555)
- `6c4a6ebbe` docs: add prompt P-2026-12-18-1555, JjSem fragment drawing

The trunk carries, since the base, 1 commit:

- `c8e05b715` docs: Status flip and log entry for the jjsem-fragment-router merge (P-2026-12-18-1623)

Measured by `lane-run merge` at 2026-12-19 00:11, trunk at `c8e05b715`:

- `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 664ae05e4`: 1 conflict: `docs/log-inbox/object-layer.md`.
- Files changed since the base: 23 on the branch side, 2 on the trunk side; on both sides: `docs/log-inbox/object-layer.md`.
- `git diff --name-only e71a64973 664ae05e4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-18_1555_prompt_jjsem_fragment_drawing.md` (eseguito 2026-12-18 · lane object-layer · 1b0f0512d · verifica visiva non applicabile (probe ALL GREEN, crops jjsem_fragment_drawing_*.png read by the lane; Alfonso not yet) · open: fragmentLayout kept, TODO: cleanup (26 shape tests still call it); the rules-form crop: settled by P-2026-12-18-2335 (it drew the derived cards; the open point came from comparing the wrong files)), `claude_2026-12-18_2335_prompt_jjsem_fragment_drawing_refinements.md` (eseguito 2026-12-19 · lane object-layer · 6b324c884 · verifica visiva non applicabile (probe ALL GREEN, crops jjsem_fragment_drawing_*.png read by the lane; Alfonso not yet) · open: tiny4.opsem Program drawn vertical 5285 px wide with 4 defects under the budget).
- `git worktree list`: `jjsem-fragment-drawing` in `/Users/alfonso/jjodel-w-fragdraw`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Direct.** Merged by `lane-run merge --direct`, no session: the gates and the outcome are in `/Users/alfonso/.jjodel-lanes/P-2026-12-19-0011/result.json`.

**Behaviour brought into force on 3001:** the one the branch's prompts above declare; the chat's smoke on 3001 checks it before the GO.

## COME

1. Preconditions, each a stop if false: `git status` empty; `MERGE_HEAD` absent; `664ae05e4` is the tip of `jjsem-fragment-drawing`; the prompt files of the branch read `Status: eseguito` at `664ae05e4`; `git worktree list` shows `jjsem-fragment-drawing` only in `/Users/alfonso/jjodel-w-fragdraw`.
2. Measure again. `git merge-tree --write-tree --name-only alfonso-frontend-jjtl 664ae05e4` (measured above: 1 conflict: `docs/log-inbox/object-layer.md`). `git diff --name-only e71a64973 664ae05e4 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json` must be empty. No code file may have changed on both sides since the base: compare `git diff --name-only e71a64973 alfonso-frontend-jjtl` with `git diff --name-only e71a64973 664ae05e4` (measured above: `docs/log-inbox/object-layer.md`). A conflict outside `docs/decisions.md` and `docs/log-inbox/*.md`, or a code file changed on both sides: **stop** and report before merging (RC-14: the branch takes the trunk first).
3. Semantic probes on the merge-tree result, each counted with `git show <tree>:<path> | grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-92` (branch), `R-OPS-93` (branch), `R-OPS-94` (branch); control: `- **R-OPS-95**` none.
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-18 — feat: JjSem Fragments view, the new drawing (P-2026-12-18-1555)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-19 — feat: JjSem fragment drawing, routing budget and named exits (P-2026-12-18-2335)` once (branch).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-18 — merge: jjsem-fragment-router into alfonso-frontend-jjtl (P-2026-12-18-1623)` once (trunk).
4. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: the trunk tip this merge starts from, this prompt's commit or a docs-only commit that moved the tip on top of it. Then `git merge --no-ff --no-commit 664ae05e4`. A conflict in `docs/decisions.md` or in a `docs/log-inbox/*.md` file is resolved by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block or log entry, each heading once. Any other conflict: stop.
5. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-fragment-drawing into alfonso-frontend-jjtl (P-2026-12-19-0011)`. Body in the shape of the precedent named in COSA: the branch's shas above; the trunk's commits since the base (this prompt's commit and any docs commit that moved the tip); the measurement of step 2; the probes; the union resolutions, if any; `Model:` and `Co-Authored-By` trailers.
6. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: measure the trunk tip before step 4 and state the expected total first, the trunk tip plus the branch's new tests (measure them on `664ae05e4` in `/Users/alfonso/jjodel-w-fragdraw`, read-only, `node /Users/alfonso/jjodel-release/frontend/scripts/run-quiet.mjs vitest-branch -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-w-fragdraw`/frontend` is allowed, the runner's log goes to this tree's `.agent-logs/`; do not write in that tree), the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of the trunk tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk tip's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of the trunk tip measured before the merge, a check failing only after blocks (RC-59); `check:agents` green; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (the sha recorded in step 4, the merge commit's first parent: it keeps this prompt's commit and any docs-only commit on top, and drops the merge; this is the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 7.
7. If `git diff --name-only c8e05b715 HEAD -- frontend/scripts/lane-board/` lists a file, the shared lane board still runs the module it loaded: run `launchctl kickstart -k gui/$(id -u)/io.jjodel.lane-board`, check that `http://localhost:4700/api` answers 200 within 30 s, and report the line (restarted, or why not). `Outcome: hard-stop`: 3001 runs from `/Users/alfonso/jjodel-release` (do not restart it; say whether it is up with `lsof -nP -iTCP:3001 -sTCP:LISTEN`). The chat runs the smoke on 3001 and gives the GO.
8. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane merge · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/object-layer.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry for the jjsem-fragment-drawing merge (P-2026-12-19-0011)` (P16, RC-17). Then `Outcome: done`.

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 6), `git checkout -- .`, `git clean`, `--no-verify`, `git branch -f`, merging the branch name, squash, rebase, push, editing any line inside a decision block or a log entry, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-w-fragdraw`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge` from `frontend/scripts/lane-templates/merge-into-trunk.md`, in the shape of `claude_2026-09-27_0345_prompt_merge_sim_profiles.md` and `claude_2026-09-27_0300_prompt_merge_sim_derived.md`.
