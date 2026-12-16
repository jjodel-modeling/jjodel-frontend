# Prompt: jjsem-frame-arrows takes the trunk before its own merge

Prompt-ID: P-2026-12-13-2351
Chat: C-2026-12-12-1200
Request: https://claude.ai/code/session_01DQt9R4X9sXU87UQx9RLX7M (merge of jjsem-frame-arrows launched by chat C-2026-12-12-1200)
Lane: full (merge of the trunk into the branch; 3 conflicts: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/codegen/textual/ui/opsemFragLayout.ts` measured)
Status: eseguito 2026-12-14 · lane jjsem-frame-arrows · 2b097f841 · verifica visiva passata 2026-12-14 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-jjsemarrows`, branch `jjsem-frame-arrows`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-jjsemarrows`, branch `jjsem-frame-arrows`, `git log -1` is the commit that adds this file (its parent `84d1c3099`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-13-2351 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `8669543c7` into `jjsem-frame-arrows` with one merge commit, `--no-ff`, in the shape of `a51cfb32b` (the last merge commit on `jjsem-frame-arrows`; read its body first). Merge base `030364754`. The trunk brings, since the base, 8 commits:

- `8669543c7` docs: add prompts P-2026-12-13-2345 (merge gates) and 2350 (ceilings)
- `b69832fa7` merge: jjsem-self-exit-terminate into alfonso-frontend-jjtl (P-2026-12-13-2324)
- `6947cc15c` docs: P-2026-12-13-2245 status eseguito
- `8be1cea3b` docs: crops and log entry, self final and done terminate (P-2026-12-13-2245)
- `d1b46a74e` docs: R-OPS-44 self final bare, R-OPS-45 done as terminate (P-2026-12-13-2245)
- `4409ad073` feat(jjsem): done drawn as the BPMN terminate end event (P-2026-12-13-2245)
- `b52d7abf3` feat(jjsem): self final captioned bare in Fragments (P-2026-12-13-2245)
- `cc629f155` docs: add prompt P-2026-12-13-2245, JjSem self final caption and done as terminate

This branch brings, 6 commits:

- `84d1c3099` docs: Status of P-2026-12-13-2325 to eseguito
- `bafbb206a` docs: log entry, JjSem arrowheads in the model tab (P-2026-12-13-2325)
- `b1cd8c050` docs: crop of the frame card with arrowheads at the end of a run (P-2026-12-13-2325)
- `1872efc2d` fix(jjsem): each card and Model view names its own arrowhead marker (P-2026-12-13-2325)
- `ae06ebb48` feat(jjsem): arrowhead marker id per view and card (P-2026-12-13-2325)
- `0f923b640` docs: add prompt P-2026-12-13-2325, JjSem Fragments view arcs without arrowheads at the end of a run

Measured by `lane-run merge --trunk-into` at 2026-12-13 23:51, trunk at `8669543c7`:

- `git merge-tree --write-tree --name-only jjsem-frame-arrows 8669543c7`: 3 conflicts: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/codegen/textual/ui/opsemFragLayout.ts`.
- Files changed since the base: 6 on the branch side, 14 on the trunk side; on both sides: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/codegen/textual/ui/opsemFragLayout.ts`.
- `git diff --name-only 030364754 84d1c3099 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: `claude_2026-12-13_2325_prompt_jjsem_frame_arrows.md` (eseguito 2026-12-13 · full · ae06ebb48 (helper), 1872efc2d (view); cause: marker ids shared across views).
- `git worktree list`: `jjsem-frame-arrows` in `/Users/alfonso/jjodel-w-jjsemarrows`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

**Findings.** `lane-run merge` refuses `--launch` on this measurement:

- a conflict the union rule does not cover: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/codegen/textual/ui/opsemFragLayout.ts`

## COME

1. Preconditions above, plus: `8669543c7` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `8669543c7` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only jjsem-frame-arrows 8669543c7` (measured above: 3 conflicts: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/codegen/textual/ui/opsemFragLayout.ts`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 8669543c7`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `R-OPS-44` (trunk), `R-OPS-45` (trunk); control: `- **R-OPS-46**` none.
   - `docs/log-inbox/jjsem-frame-arrows.md`: the heading `## 2026-12-13 — fix: JjSem Fragments view, arrowheads in the model tab` once (branch).
   - `docs/log-inbox/jjsem-self-exit-terminate.md`: the heading `## 2026-12-13 — feat: JjSem views, self final captioned bare, done as the BPMN terminate` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/codegen/textual/ui/opsemFragLayout.ts`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: jjsem-frame-arrows takes alfonso-frontend-jjtl (P-2026-12-13-2351)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-jjsemarrows/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane jjsem-frame-arrows · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/jjsem-frame-arrows.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, jjsem-frame-arrows took the trunk (P-2026-12-13-2351)` (P16, RC-17). `Outcome: done`. The merge of `jjsem-frame-arrows` into the trunk gets its own prompt (`lane-run merge jjsem-frame-arrows --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
