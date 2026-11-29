# Prompt: sim-dcn-halting takes the trunk before its own merge

Prompt-ID: P-2026-11-29-0305
Chat: —
Request: none (rendered by lane-run, no chat URL known for no --chat)
Lane: full (merge of the trunk into the branch; 1 conflict: `docs/log-inbox/simulation.md` measured)
Status: eseguito 2026-11-29 · lane sim-dcn-halting · e6f45aecb · verifica visiva passata 2026-11-29 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-dcnhalting`, branch `sim-dcn-halting`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-dcnhalting`, branch `sim-dcn-halting`, `git log -1` is the commit that adds this file (its parent `36507cecb`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-0305 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `08915207b` into `sim-dcn-halting` with one merge commit, `--no-ff`, in the shape of `152bff11f` (the last merge commit on `sim-dcn-halting`; read its body first). Merge base `152bff11f`. The trunk brings, since the base, 21 commits:

- `08915207b` docs(sessioni): checkpoint of chat C-2026-11-27-1925 (STC paper, onto-stc-graded merged, literal roles on branch)
- `03834c742` docs(sessioni): checkpoint of chat C-2026-10-10-1620 (R-SIM-148..150, mixin verdicts, halting lane on branch)
- `7542d3f43` docs(ratifiche): answers of the simulator front to the dcn front and the STC paper chat
- `acfc673f0` docs: Status flip and log entry for the sim-xref-notes merge (P-2026-11-29-0143)
- `e5f7d70a2` merge: sim-xref-notes into alfonso-frontend-jjtl (P-2026-11-29-0143)
- `ae32834a2` docs: add prompt P-2026-11-29-0143, merge sim-xref-notes into alfonso-frontend-jjtl
- `ff5278c05` docs: Status flip and log entry for the sim-verdict-mixin merge (P-2026-11-29-0128)
- `61e4c9861` merge: sim-verdict-mixin into alfonso-frontend-jjtl (P-2026-11-29-0128)
- `2d188c174` docs: add prompt P-2026-11-29-0128, merge sim-verdict-mixin into alfonso-frontend-jjtl
- `b0876b20c` docs: Status flip and log entry for the sim-stc-facts merge (P-2026-11-29-0113)
- `a81105858` merge: sim-stc-facts into alfonso-frontend-jjtl (P-2026-11-29-0113)
- `6bf2ee08e` docs: add prompt P-2026-11-29-0113, merge sim-stc-facts into alfonso-frontend-jjtl
- `9451fb768` docs: Status flip and log entry for the sim-dcn-roles merge (P-2026-11-29-0059)
- `1a5969e37` docs(log): entry for the R-SIM cross-references lane (P-2026-11-29-0057)
- `7c9087778` docs(decisions): cross-references to R-SIM rows after the dcn front (P-2026-11-29-0057)
- `2fef4c7a4` docs(log): entry for the mixin verdicts lane (P-2026-11-29-0055)
- `57852b5dc` feat(sim): mixin rule for the reference-type and subclass verdicts (P-2026-11-29-0055)
- `bef84048a` test(sim): mixin rule for the reference-type and subclass verdicts, red (P-2026-11-29-0055)
- `8ac543a3b` docs: Status flip for the STC paper facts discovery (P-2026-11-28-2355)
- `bb91df051` docs(discovery): STC paper facts and request 5, measured (P-2026-11-28-2355)
- `689f86d7b` chore(probe): STC paper facts and request 5 verdicts (P-2026-11-28-2355)

This branch brings, 5 commits:

- `36507cecb` docs: log entry for the halting role H1 and the codec fill-in (P-2026-11-29-0056)
- `20fd7e80f` chore(probe): the halting role in the app, the Tank on DemoESM (P-2026-11-29-0056)
- `2379cac8f` chore(probe): the halting role on the Tank of the dcn roles report (P-2026-11-29-0056)
- `67ff9eff0` feat(sim): halting role H1 and the late-role fill-in (P-2026-11-29-0056)
- `f542854e3` test(sim): the halting role and the late-role fill-in, red (P-2026-11-29-0056)

Measured by `lane-run merge --trunk-into` at 2026-11-29 03:05, trunk at `08915207b`:

- `git merge-tree --write-tree --name-only sim-dcn-halting 08915207b`: 1 conflict: `docs/log-inbox/simulation.md`.
- Files changed since the base: 20 on the branch side, 17 on the trunk side; on both sides: `docs/log-inbox/simulation.md`, `frontend/src/model/simulation/bindingCompat.ts`.
- `git diff --name-only 152bff11f 36507cecb -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `sim-dcn-halting` in `/Users/alfonso/jjodel-w-dcnhalting`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

## COME

1. Preconditions above, plus: `08915207b` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `08915207b` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only sim-dcn-halting 08915207b` (measured above: 1 conflict: `docs/log-inbox/simulation.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 08915207b`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — feat(sim): halting role H1 and the late-role codec fill-in (P-2026-11-29-0056)` once (branch).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-dcn-roles into alfonso-frontend-jjtl (P-2026-11-29-0059)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — discovery: STC paper facts and request 5 verdicts, measured` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-stc-facts into alfonso-frontend-jjtl (P-2026-11-29-0113)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — feat: mixin rule for the reference-type and subclass verdicts (P-2026-11-29-0055)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-verdict-mixin into alfonso-frontend-jjtl (P-2026-11-29-0128)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — docs: R-SIM cross-references after the dcn front (P-2026-11-29-0057)` once (trunk).
   - `docs/log-inbox/simulation.md`: the heading `## 2026-11-29 — merge: sim-xref-notes into alfonso-frontend-jjtl (P-2026-11-29-0143)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/log-inbox/simulation.md`, `frontend/src/model/simulation/bindingCompat.ts`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: sim-dcn-halting takes alfonso-frontend-jjtl (P-2026-11-29-0305)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-dcnhalting/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane sim-dcn-halting · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/simulation.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, sim-dcn-halting took the trunk (P-2026-11-29-0305)` (P16, RC-17). `Outcome: done`. The merge of `sim-dcn-halting` into the trunk gets its own prompt (`lane-run merge sim-dcn-halting --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
