# Prompt: sync-3.2.0 takes the trunk before its own merge

Prompt-ID: P-2026-12-04-1524
Chat: C-2026-12-04-0035
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (merge of sync-3.2.0 launched by chat C-2026-12-04-0035)
Lane: full (merge of the trunk into the branch; zero conflicts measured)
Status: eseguito 2026-12-04 · lane merge · 2ec276f9a · check:addonly flagged the trunk-side log rotations (trunk-into-branch measured against the branch parent, a false positive); the chat ran typecheck (exit 0) and editor-v2 vitest (4913 passed)

Worktree: `/Users/alfonso/jjodel-w-sync32`, branch `sync-3.2.0`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-sync32`, branch `sync-3.2.0`, `git log -1` is the commit that adds this file (its parent `cb1e0ec08`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1524 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `47410ea2c` into `sync-3.2.0` with one merge commit, `--no-ff`, in the shape of `cb1e0ec08` (the last merge commit on `sync-3.2.0`; read its body first). Merge base `734dbfcd9`. The trunk brings, since the base, 248 commits:

- `47410ea2c` docs: session checkpoint update, EBNF import complete
- `531693afb` docs: P-2026-12-04-1248 superseded by P-2026-12-04-1256
- `a30b0c8a1` docs: Status flip and log entry for the ebnf-import-command merge (P-2026-12-04-1256)
- `3e521abcf` merge: ebnf-import-command into alfonso-frontend-jjtl (P-2026-12-04-1256)
- `f33aecb96` docs: add prompt P-2026-12-04-1256, merge ebnf-import-command into alfonso-frontend-jjtl
- `e6f56e5bd` fix: keep test code out of the dev bundle (UDComparatorDiagnostics)
- `fa83ee550` docs: Status flip for P-2026-12-04-1145
- `e3838158d` docs: add prompt P-2026-12-04-1248, merge ebnf-import-command into alfonso-frontend-jjtl
- `94d1f3551` docs: log entry and boot ticket for the EBNF import command (P-2026-12-04-1145)
- `146ce31dc` style(codegen): no long dash in the EbnfImportDialog headers (P-2026-12-04-1145)
- `28776b07d` test(probe): Import from EBNF end to end, one undo step (P-2026-12-04-1145)
- `2a9b2caf6` feat(codegen): Import from EBNF command on an empty metamodel (P-2026-12-04-1145)
- `a3b94f227` test(codegen): the EBNF import script, read back on every fixture (P-2026-12-04-1145)
- `ee40ae28e` feat(codegen): JjScript M2 script from an inverse metamodel (P-2026-12-04-1145)
- `8640a8a9d` docs: discovery for the Import from EBNF command (P-2026-12-04-1145)
- `3e16f4c9d` docs: prompt P-2026-12-04-1145, Import from EBNF command (lane d)
- `3484a7a61` docs: Status flip and log entry for the ebnf-operand-bounds merge (P-2026-12-04-1134)
- `ff71a2203` merge: ebnf-operand-bounds into alfonso-frontend-jjtl (P-2026-12-04-1134)
- `ebc55adc0` docs: add prompt P-2026-12-04-1134, merge ebnf-operand-bounds into alfonso-frontend-jjtl
- `174d88bbe` docs: Status flip for P-2026-12-04-1125
- `d81d68207` docs: log entry of the operand bounds, lane a3 (P-2026-12-04-1125)
- `36f561cd4` feat(textual): operand bounds in the operator comment (P-2026-12-04-1125)
- `b7f9c25d1` docs: discovery of the operand bounds, lane a3 (P-2026-12-04-1125)
- `a1b548122` Merge commit '898ce88d0d23eb15caa85298f6b2b0eec337dd98' into ebnf-operand-bounds
- `898ce88d0` docs: R-TXT-69 (operand bounds, loss L15), prompt P-2026-12-04-1125
- `cf12a37b5` docs: Status flip for P-2026-12-04-0925
- `71a4f12ae` docs: log entry of the EBNF inverse, lane c2 (P-2026-12-04-0925)
- `5dc48ec4e` feat(textual): EBNF inverse, slice 3: A2 and the seeds (P-2026-12-04-0925)
- `fba1f83c6` feat(textual): EBNF inverse, slice 2: the record by search (P-2026-12-04-0925)
- `b9e8a0446` feat(textual): EBNF inverse, slice 1: the metamodel from the text (P-2026-12-04-0925)
- `73e7f157e` docs: discovery report of the EBNF inverse, lane c2 (P-2026-12-04-0925)
- `cde1acd48` docs: prompt P-2026-12-04-0925, EBNF inverse lane c2
- `671026516` docs: Status flip and log entry for the ebnf-extends-comments merge (P-2026-12-04-0916)
- `c0d5f0cbe` merge: ebnf-extends-comments into alfonso-frontend-jjtl (P-2026-12-04-0916)
- `c85969f96` docs: add prompt P-2026-12-04-0916, merge ebnf-extends-comments into alfonso-frontend-jjtl
- `7f0ed350a` docs: Status flip for P-2026-12-04-0905
- `a5e475543` fix(codegen): keep GrammarNotice's doc comment on it (P-2026-12-04-0905)
- `0c1b50600` docs: log entry for the EBNF extends comments, lane a2 (P-2026-12-04-0905)
- `62c78ecf7` feat(codegen): EBNF comments for inheritance, lane a2 (P-2026-12-04-0905)
- `9343c306a` docs: discovery for the EBNF extends comments, lane a2 (P-2026-12-04-0905)
- and 208 more: `git log --oneline 734dbfcd9..47410ea2c`

This branch brings, 6 commits:

- `cb1e0ec08` Merge pull request #232 from jjodel-modeling/staging
- `a8d1f7c4c` docs(log): entry for reference kind toggle fix
- `55b0de236` fix(editor-v2): unchecking composition/aggregation repaints the edge
- `1a5218887` docs(log): entry for metamodel layout key fix
- `8b04481af` fix(editor-v2): metamodel layout ignores a model tab's viewpoint
- `bb730fcc5` Merge pull request #230 from jjodel-modeling/alfonso-frontend-jjtl

Measured by `lane-run merge --trunk-into` at 2026-12-04 15:24, trunk at `47410ea2c`:

- `git merge-tree --write-tree --name-only sync-3.2.0 47410ea2c`: zero conflicts.
- Files changed since the base: 8 on the branch side, 285 on the trunk side; on both sides: `frontend/src/components/editor-v2/EditorV2.tsx`.
- `git diff --name-only 734dbfcd9 cb1e0ec08 -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `sync-3.2.0` in `/Users/alfonso/jjodel-w-sync32`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

## COME

1. Preconditions above, plus: `47410ea2c` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `47410ea2c` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only sync-3.2.0 47410ea2c` (measured above: zero conflicts). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 47410ea2c`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-54` (trunk), `RC-55` (trunk), `R-TXT-60` (trunk), `R-TXT-61` (trunk), `R-TXT-62` (trunk), `R-TXT-63` (trunk), `R-TXT-64` (trunk), `R-TXT-65` (trunk), `R-TXT-66` (trunk), `R-TXT-67` (trunk), `R-TXT-68` (trunk), `R-TXT-69` (trunk), `R-DCN-63` (trunk), `R-DCN-64` (trunk), `R-DCN-65` (trunk), `R-DCN-66` (trunk), `R-DCN-67` (trunk), `R-DCN-68` (trunk), `R-MT-50` (trunk), `R-MT-51` (trunk), `R-OL-9` (trunk), `R-OL-10` (trunk), `R-OL-11` (trunk), `R-OL-12` (trunk); control: `- **R-OL-13**` none.
   - `docs/log-inbox/metamodel-layout-key.md`: the heading `## 2026-12-01 — fix(editor-v2): metamodel layout no longer follows a model tab's viewpoint` once (branch).
   - `docs/log-inbox/reference-kind-toggle.md`: the heading `## 2026-12-03 — fix(editor-v2): unchecking composition/aggregation repaints the edge` once (branch).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat(codegen): EBNF comments for reference types and bounds (P-2026-12-04-0058)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — merge: ebnf-forward-comments into alfonso-frontend-jjtl (P-2026-12-04-0108)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — discovery: EBNF import lane b, parser, inverse mapping, round trip` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — merge: ebnf-import into alfonso-frontend-jjtl (P-2026-12-04-0119)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat(codegen): a parser for the printed EBNF dialect, lane c1 (P-2026-12-04-0125)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — merge: ebnf-parser into alfonso-frontend-jjtl (P-2026-12-04-0147)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat(codegen): EBNF comments for inheritance, lane a2 (P-2026-12-04-0905)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — merge: ebnf-extends-comments into alfonso-frontend-jjtl (P-2026-12-04-0916)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat: EBNF inverse, the metamodel and its record from the text (P-2026-12-04-0925)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat: operand bounds in the operator comment, lane a3 (P-2026-12-04-1125)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — merge: ebnf-operand-bounds into alfonso-frontend-jjtl (P-2026-12-04-1134)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat(codegen): Import from EBNF command (P-2026-12-04-1145)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — ticket: dev app boots blank, index.tsx pulls a vitest file` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — merge: ebnf-import-command into alfonso-frontend-jjtl (P-2026-12-04-1256)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — test: reduced BFS on the walk survivors of the dcn oracle mutation bench, slice f2 closure (P-2026-12-01-2215)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — merge: dcn-oracle-f2 into alfonso-frontend-jjtl (P-2026-12-01-2246)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — test: dcn oracle mutation bench, event operator over all 209 sites (P-2026-12-01-2318)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — merge: dcn-oracle-event into alfonso-frontend-jjtl (P-2026-12-01-2348)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — fix: dcn minor tickets, guard message, comment, inherited containments, probes (P-2026-12-02-0926)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — merge: dcn-minor-tickets into alfonso-frontend-jjtl (P-2026-12-02-0941)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — discovery: dcn_to_esm on the crossing, redefinitions and two-machine steps (P-2026-12-02-0925)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — merge: dcn-crossing-planner-disc into alfonso-frontend-jjtl (P-2026-12-02-0952)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — feat: dcn_to_esm planner covers redefinitions by subset fold, slice S1 (P-2026-12-02-1001)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — merge: dcn-planner-s1 into alfonso-frontend-jjtl (P-2026-12-02-1037)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — feat: dcn oracle refuses a defective plan, slice S0 (P-2026-12-02-1000)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-02 — merge: dcn-oracle-s0 into alfonso-frontend-jjtl (P-2026-12-02-1055)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-01 — fix(ai): ai-prompt-sanitization.test.ts loads, preference helpers in a UI-free module (P-2026-12-01-2221)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-01 — merge: ai-sanit-import into alfonso-frontend-jjtl (P-2026-12-01-2233)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-01 — refactor: pure executorContext module, context-binding.test.ts loads in node` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-01 — ticket: CLAUDE.md §17 still counts context-binding.test.ts red at import` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-01 — merge: ctx-binding-pure into alfonso-frontend-jjtl (P-2026-12-01-2320)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-01 — test: UDComparator loads in node, Chromium hook timeouts, perf tag, single-shot budget dropped (P-2026-12-01-2220)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-02 — merge: test-hygiene into alfonso-frontend-jjtl (P-2026-12-02-0010)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-02 — test: perf budgets in *.perf.test.ts, second single-shot budget dropped, afterAll 60 s, CLAUDE.md §17 (P-2026-12-02-0916)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-02 — merge: test-leftovers takes alfonso-frontend-jjtl (P-2026-12-02-1013)` once (trunk).
   - `docs/log-inbox/harness.md`: the heading `## 2026-12-02 — merge: test-leftovers into alfonso-frontend-jjtl (P-2026-12-02-1052)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-02 — fix: no long dash in InstanceManagerTab user strings, two timings to perf files (P-2026-12-02-1550)` once (trunk).
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-03 — merge: minor-leftovers into alfonso-frontend-jjtl (P-2026-12-02-1625)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-01 — feat: syntax popover drops lone headings, «Show members» reads in full` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-01 — merge: as-polish into alfonso-frontend-jjtl (P-2026-12-01-2334)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-02 — fix: no long dash in the user strings of editor-v2 sim/ and viewpoint/` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-02 — merge: dash-sim-vp into alfonso-frontend-jjtl (P-2026-12-02-0931)` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`frontend/src/components/editor-v2/EditorV2.tsx`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: sync-3.2.0 takes alfonso-frontend-jjtl (P-2026-12-04-1524)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-sync32/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane sync-3.2.0 · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of the `docs/log-inbox/` file of this branch's front (the branch adds headings to `docs/log-inbox/metamodel-layout-key.md`, `docs/log-inbox/reference-kind-toggle.md`), both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, sync-3.2.0 took the trunk (P-2026-12-04-1524)` (P16, RC-17). `Outcome: done`. The merge of `sync-3.2.0` into the trunk gets its own prompt (`lane-run merge sync-3.2.0 --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
