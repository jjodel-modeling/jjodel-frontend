# Prompt: jjsem-terminate-frame takes the trunk before its own merge

Prompt-ID: P-2026-12-14-0245
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge of the trunk into the branch; 2 conflicts: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts` measured)
Status: eseguito 2026-12-14 · lane jjsem-terminate-frame · fe61adc24 · verifica visiva passata 2026-12-14 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-jjsemframe`, branch `jjsem-terminate-frame`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-jjsemframe`, branch `jjsem-terminate-frame`, `git log -1` is the commit that adds this file (its parent `f79636d7e`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-14-0245 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `0c5565e48` into `jjsem-terminate-frame` with one merge commit, `--no-ff`, in the shape of `b69832fa7` (the last merge commit on `jjsem-terminate-frame`; read its body first). Merge base `2214e9125`. The trunk brings, since the base, 19 commits:

- `0c5565e48` docs: session checkpoint 2026-12-14 (chat C-2026-12-10-1316, edge routing)
- `43c73460d` merge: jjsem-frame-arrows into alfonso-frontend-jjtl (P-2026-12-14-0136)
- `669d23f78` docs: add prompt P-2026-12-14-0136, merge jjsem-frame-arrows into alfonso-frontend-jjtl
- `f7d5b4ff5` merge: harness-merge-gates into alfonso-frontend-jjtl (P-2026-12-14-0111)
- `40b145610` docs: Status flip and log entry, jjsem-frame-arrows took the trunk (P-2026-12-13-2351)
- `9c121562b` docs: add prompt P-2026-12-14-0111, merge harness-merge-gates into alfonso-frontend-jjtl
- `23a9615cc` docs: RC-59 merge gates against the receiving tip, tier trial (P-2026-12-13-2345)
- `1414bfb6b` feat(lane-run): merge gates against the receiving tip, light tier trial (P-2026-12-13-2345)
- `2b097f841` merge: jjsem-frame-arrows takes alfonso-frontend-jjtl (P-2026-12-13-2351)
- `67477b2a5` docs: checkpoint of chat C-2026-12-13-1850 (harness gates, RC-57, RC-58)
- `cc3aaace1` merge: harness-perf-measure into alfonso-frontend-jjtl (P-2026-12-13-2358)
- `85c5ca77a` docs: add prompt P-2026-12-13-2351, merge alfonso-frontend-jjtl into jjsem-frame-arrows
- `84d1c3099` docs: Status of P-2026-12-13-2325 to eseguito
- `bafbb206a` docs: log entry, JjSem arrowheads in the model tab (P-2026-12-13-2325)
- `b1cd8c050` docs: crop of the frame card with arrowheads at the end of a run (P-2026-12-13-2325)
- `1872efc2d` fix(jjsem): each card and Model view names its own arrowhead marker (P-2026-12-13-2325)
- `ae06ebb48` feat(jjsem): arrowhead marker id per view and card (P-2026-12-13-2325)
- `0f923b640` docs: add prompt P-2026-12-13-2325, JjSem Fragments view arcs without arrowheads at the end of a run
- `d63edc190` docs: where lane time and tokens go, 14-day measurement (P-2026-12-13-2230)

This branch brings, 7 commits:

- `f79636d7e` docs: P-2026-12-14-0015 Status eseguito
- `fcca88270` docs: crops and log entry, terminate gaps and frame card (P-2026-12-14-0015)
- `b8de90cc6` docs(decisions): R-OPS-46, terminate gaps, done under the list frame (P-2026-12-14-0015)
- `9c347b129` feat(jjsem): frame card, done under the list and labels on their arcs (P-2026-12-14-0015)
- `f8792fc5f` test(jjsem): pin the size of every card with a binder (P-2026-12-14-0015)
- `0bd9746d7` feat(jjsem): terminate disc fills its ring, final dot named (P-2026-12-14-0015)
- `89fb79457` docs: add prompt P-2026-12-14-0015, JjSem terminate contrast and frame layout

Measured by `lane-run merge --trunk-into` at 2026-12-14 02:45, trunk at `0c5565e48`:

- `git merge-tree --write-tree --name-only jjsem-terminate-frame 0c5565e48`: 2 conflicts: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`.
- Files changed since the base: 8 on the branch side, 27 on the trunk side; on both sides: `docs/decisions.md`, `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/codegen/textual/ui/opsemFragLayout.ts`.
- `git diff --name-only 2214e9125 f79636d7e -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-14_0015_prompt_jjsem_terminate_contrast_and_frame_layout.md` (eseguito).
- `git worktree list`: `jjsem-terminate-frame` in `/Users/alfonso/jjodel-w-jjsemframe`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** `lane-run merge` refuses `--launch` on this measurement:

- a conflict the union rule does not cover: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`

## COME

1. Preconditions above, plus: `0c5565e48` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `0c5565e48` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only jjsem-terminate-frame 0c5565e48` (measured above: 2 conflicts: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 0c5565e48`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-46` (branch), `RC-59` (trunk); control: `- **RC-60**` none.
   - `docs/log-inbox/jjsem-terminate-frame.md`: the heading `## 2026-12-14 — feat: JjSem terminate against bull's eye, frame card without crossings` once (branch).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-14 — feat: merge gates against the receiving tip, light tier trial (P-2026-12-13-2345)` once (trunk).
   - `docs/log-inbox/jjsem-frame-arrows.md`: the heading `## 2026-12-13 — fix: JjSem Fragments view, arrowheads in the model tab` once (trunk).
   - `docs/log-inbox/jjsem-frame-arrows.md`: the heading `## 2026-12-14 — merge: jjsem-frame-arrows takes alfonso-frontend-jjtl (P-2026-12-13-2351)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/decisions.md`, `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/codegen/textual/ui/opsemFragLayout.ts`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-terminate-frame takes alfonso-frontend-jjtl (P-2026-12-14-0245)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-jjsemframe/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, the same files red at import as expected; the red files after the merge (a failed test or red at import) a subset of the red files of this branch's tip measured before the merge: a file red only after the merge blocks, a file red on both is inherited and named in the report (RC-59); when the merge brings no file under `frontend/` outside `frontend/scripts/`, both measurements run only `npx vitest run scripts/hooks scripts/gates` (scope scripts, RC-59); hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs`: its `FAIL  Check` ids a subset of those of this branch's tip measured before the merge, a check failing only after blocks (RC-59); `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane jjsem-terminate-frame · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/jjsem-terminate-frame.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, jjsem-terminate-frame took the trunk (P-2026-12-14-0245)` (P16, RC-17). `Outcome: done`. The merge of `jjsem-terminate-frame` into the trunk gets its own prompt (`lane-run merge jjsem-terminate-frame --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
