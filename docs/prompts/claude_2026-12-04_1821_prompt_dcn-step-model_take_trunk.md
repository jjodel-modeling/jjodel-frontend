# Prompt: dcn-step-model takes the trunk before its own merge

Prompt-ID: P-2026-12-04-1821
Chat: C-2026-12-04-1527
Request: https://claude.ai/code/session_01DQt9R4ye5mgEuo3QAonver (merge of dcn-step-model launched by chat C-2026-12-04-1527)
Lane: full (merge of the trunk into the branch; 1 conflict: `docs/log-inbox/dcn.md` measured)
Status: eseguito 2026-12-04 · lane dcn-step-model · 326200186 · verifica visiva passata 2026-12-04 (chat, unattended; Alfonso in the morning digest)

Worktree: `/Users/alfonso/jjodel-w-dcnstepmodel`, branch `dcn-step-model`, a fresh session started by `lane-run`. Before anything else: `pwd` is `/Users/alfonso/jjodel-w-dcnstepmodel`, branch `dcn-step-model`, `git log -1` is the commit that adds this file (its parent `778f322bb`), `git status` empty apart from gitignored `frontend/scripts/smoke/_tmp_*`, `MERGE_HEAD` absent. Otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1821 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task.

## COSA

RC-14: a branch resolves its conflicts with the trunk on the branch, before the trunk takes it. Bring the trunk `alfonso-frontend-jjtl` at the explicit sha `4dd075fdb` into `dcn-step-model` with one merge commit, `--no-ff`, in the shape of `eceb38793` (the last merge commit on `dcn-step-model`; read its body first). Merge base `7bccaf220`. The trunk brings, since the base, 256 commits:

- `4dd075fdb` chore: ignore frontend/scripts/probe/_tmp_* scratch probes
- `75843d993` docs(log-inbox): object-layer tickets for the dcn and object-layer fronts (P-2026-12-04-1605)
- `fc135aae2` merge: dcn-planner-s2 into alfonso-frontend-jjtl (P-2026-12-04-1816)
- `53c1c05a4` docs: R-HWF-1..2, the Transaction-Level Modeling layer between Brief and SyncRTL
- `f671b3627` docs: session checkpoint, object layer DCN slice 3 (halts, 3a, 3b)
- `43a633c54` docs: add prompt P-2026-12-04-1816, merge dcn-planner-s2 into alfonso-frontend-jjtl
- `0f090196d` docs: Status flip and log entry for the ol-dcn-3b merge (P-2026-12-04-1802)
- `c5e4b1af2` docs: Status of P-2026-12-04-1745, S2 done
- `cad5e75dc` docs: log entry for dcn planner S2 (P-2026-12-04-1745)
- `7fd13e61a` merge: ol-dcn-3b into alfonso-frontend-jjtl (P-2026-12-04-1802)
- `be7ad40aa` test(dcn): readonly slot lists in the product oracle fixture (P-2026-12-04-1745)
- `30cd7a950` docs: add prompt P-2026-12-04-1802, merge ol-dcn-3b into alfonso-frontend-jjtl
- `21a87a500` feat(dcn): oracle projects a product state onto each pair (P-2026-12-04-1745)
- `ba0974a3e` feat(dcn): MachinePair pairs and parts for product machines (P-2026-12-04-1745)
- `3e9e96a74` docs: Status flip and log entry for object layer 3b (P-2026-12-04-1737)
- `595167628` test(object-layer): bench parity and mutation bench for 3b redefinitions (P-2026-12-04-1737)
- `a49346d39` feat(dcn): plan multi-machine steps on a product machine (P-2026-12-04-1745)
- `1247b775a` docs: amend P-2026-12-04-1745, dcnToEsmBuiltins.ts in scope
- `643242847` feat(object-layer): redefinitions in the DCN front end C (P-2026-12-04-1737)
- `0910327b8` docs: prompt renamed to P-2026-12-04-1748 (Prompt-ID taken by another chat)
- `be3630ae8` docs: prompt P-2026-12-04-1745, SyncRTL in Jjodel discovery
- `26b9037aa` docs(discovery): object layer 3b, redefinitions in DCN front end C (P-2026-12-04-1737)
- `390d6e888` docs: R-DCN-72, a product machine per component (P-2026-12-04-1745)
- `f5ccb09f1` docs: prompt P-2026-12-04-1745, dcn planner two-machine steps (S2)
- `ce9d75173` docs(prompts): object layer slice 3b, redefinitions in the DCN front end C (P-2026-12-04-1737)
- `24850c096` docs: Status flip and log entry for the ol-dcn-3a merge (P-2026-12-04-1729)
- `eff0b5f66` merge: ol-dcn-3a into alfonso-frontend-jjtl (P-2026-12-04-1729)
- `6eddb69d8` docs: add prompt P-2026-12-04-1729, merge ol-dcn-3a into alfonso-frontend-jjtl
- `b75a3791b` docs: Status flip and log entry, ol-dcn-3a took the trunk (P-2026-12-04-1658)
- `4a83040b6` docs: Status flip and log entry for the ebnf-import-entry-points merge (P-2026-12-04-1710)
- `6c2f65ba9` merge: ebnf-import-entry-points into alfonso-frontend-jjtl (P-2026-12-04-1710)
- `d81895ca9` docs: add prompt P-2026-12-04-1710, merge ebnf-import-entry-points into alfonso-frontend-jjtl
- `f501e43d0` docs: Status flip for P-2026-12-04-1640
- `c5f936833` merge: ol-dcn-3a takes alfonso-frontend-jjtl (P-2026-12-04-1658)
- `c1dbc2e68` test(codegen): no long dash in the ebnfImportEntry header (P-2026-12-04-1640)
- `fe426035d` docs: log entry, Import from EBNF entry points (P-2026-12-04-1640)
- `e8a943a8c` test(probe): ebnf-import-entry probe, tree and Tools (P-2026-12-04-1640)
- `0f2d30c50` fix(navbar): Tools Import from EBNF follows the metamodel (P-2026-12-04-1640)
- `fd6211c62` docs: add prompt P-2026-12-04-1658, merge alfonso-frontend-jjtl into ol-dcn-3a
- `ba030b946` docs(prompts): P-2026-12-04-1605 executed, Status flip (P-2026-12-04-1605)
- and 216 more: `git log --oneline 7bccaf220..4dd075fdb`

This branch brings, 4 commits:

- `778f322bb` docs(dcn): status eseguito, panel row accepted in scope (P-2026-12-01-0700)
- `48d529d84` docs(dcn): log the simDcnStep step mode, ticket on dcn-drone-run (P-2026-12-01-0700)
- `9e124abf2` feat(dcn): step mode declared by the model through the simDcnStep role (P-2026-12-01-0700)
- `b87399b59` docs(dcn): discovery, the step mode through the simDcnStep role (P-2026-12-01-0700)

Measured by `lane-run merge --trunk-into` at 2026-12-04 18:21, trunk at `4dd075fdb`:

- `git merge-tree --write-tree --name-only dcn-step-model 4dd075fdb`: 1 conflict: `docs/log-inbox/dcn.md`.
- Files changed since the base: 16 on the branch side, 216 on the trunk side; on both sides: `docs/log-inbox/dcn.md`.
- `git diff --name-only 7bccaf220 778f322bb -- CLAUDE.md AGENTS.md docs/PROTOCOL.md .claude/settings.json`: empty.
- Prompt files the branch adds under `docs/prompts/`: none.
- `git worktree list`: `dcn-step-model` in `/Users/alfonso/jjodel-w-dcnstepmodel`; `alfonso-frontend-jjtl` in `/Users/alfonso/jjodel-release`.

## COME

1. Preconditions above, plus: `4dd075fdb` is the tip of `alfonso-frontend-jjtl` (if a docs-only commit moved it, say so and merge `4dd075fdb` all the same); `git worktree list` shows `alfonso-frontend-jjtl` only in `/Users/alfonso/jjodel-release`.
2. Measure again: `git merge-tree --write-tree --name-only dcn-step-model 4dd075fdb` (measured above: 1 conflict: `docs/log-inbox/dcn.md`). A conflict in any file outside `docs/decisions.md` and `docs/log-inbox/*.md`: **stop** with `Outcome: question` and the conflict hunks quoted; do not resolve code by hand in this lane.
3. Right before merging, record `git rev-parse HEAD` as `<pre-merge HEAD>`: this branch's tip, the commit that adds this file. Then `git merge --no-ff --no-commit 4dd075fdb`.
4. Resolve `docs/decisions.md`, if it conflicts, by union: both blocks kept whole and verbatim, the trunk's first, then the branch's, no conflict markers, no edit inside any decision block, each section heading once. Resolve every `docs/log-inbox/*.md` that conflicts by union: preamble, the trunk's entries, then the branch's entries, all verbatim, each heading once. Probes on the resolved tree, each counted with `grep -c -F`:
   - `docs/decisions.md`, each row once, counted on `- **<id>**`: `RC-54` (trunk), `RC-55` (trunk), `R-SIM-151` (trunk), `R-TXT-60` (trunk), `R-TXT-61` (trunk), `R-TXT-62` (trunk), `R-TXT-63` (trunk), `R-TXT-64` (trunk), `R-TXT-65` (trunk), `R-TXT-66` (trunk), `R-TXT-67` (trunk), `R-TXT-68` (trunk), `R-TXT-69` (trunk), `R-DCN-69` (trunk), `R-DCN-70` (trunk), `R-DCN-71` (trunk), `R-DCN-72` (trunk), `R-MT-51` (trunk), `R-OL-13` (trunk), `R-OL-14` (trunk), `R-OL-15` (trunk), `R-OL-16` (trunk), `R-OL-17` (trunk), `R-OL-18` (trunk), `R-HWF-1` (trunk), `R-HWF-2` (trunk); control: `- **R-HWF-3**` none.
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — feat: DCN step mode declared by the model, the simDcnStep role (C7)` once (branch).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-01 — ticket: dcn-drone-run aborts, a tips card covers the Simulation chip` once (branch).
   - `docs/decisions.md`: the heading `### Decisions 2026-12-04: `dcn-tick` on a Clock and classification LEDs (R-SIM-151)` once (trunk).
   - `docs/decisions.md`: the heading `## R-HWF: the hardware design chain, Brief to Transaction-Level Modeling to SyncRTL (decisions 2026-12-04)` once (trunk).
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
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — feat(codegen): Import from EBNF from the tree and Tools (P-2026-12-04-1640)` once (trunk).
   - `docs/log-inbox/codegen.md`: the heading `## 2026-12-04 — merge: ebnf-import-entry-points into alfonso-frontend-jjtl (P-2026-12-04-1710)` once (trunk).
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
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — docs: R-DCN-69..71 and R-SIM-151, dcn-tick on a Clock and class predicates (P-2026-12-04-1545)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — merge: dcn-tick-rows into alfonso-frontend-jjtl (P-2026-12-04-1552)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — docs: discovery, how the DCN step treats an empty tick (P-2026-12-04-1550)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — merge: dcn-empty-tick-disc into alfonso-frontend-jjtl (P-2026-12-04-1602)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — feat: dcn_to_esm plans two-machine steps on a product machine per component, S2 (P-2026-12-04-1745)` once (trunk).
   - `docs/log-inbox/dcn.md`: the heading `## 2026-12-04 — ticket: fromDcnRun.ts now owned by object-layer; both psi false on the ranged drone` once (trunk).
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
   - `docs/log-inbox/maintenance.md`: the heading `## 2026-12-04 — merge: sync-3.2.0 into alfonso-frontend-jjtl (P-2026-12-04-1543)` once (trunk).
   - `docs/log-inbox/metamodel-layout-key.md`: the heading `## 2026-12-01 — fix(editor-v2): metamodel layout no longer follows a model tab's viewpoint` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-01 — feat: syntax popover drops lone headings, «Show members» reads in full` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-01 — merge: as-polish into alfonso-frontend-jjtl (P-2026-12-01-2334)` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-02 — fix: no long dash in the user strings of editor-v2 sim/ and viewpoint/` once (trunk).
   - `docs/log-inbox/multi-tab.md`: the heading `## 2026-12-02 — merge: dash-sim-vp into alfonso-frontend-jjtl (P-2026-12-02-0931)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — feat: object layer halts haltWhen, haltUnless and S5 in front end C (P-2026-12-04-1535)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — merge: ol-halts into alfonso-frontend-jjtl (P-2026-12-04-1619)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — feat: object layer 3a, front end C for the DCN nucleus, ranged drone (P-2026-12-04-1605)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — merge: ol-dcn-3a takes alfonso-frontend-jjtl (P-2026-12-04-1658)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — merge: ol-dcn-3a into alfonso-frontend-jjtl (P-2026-12-04-1729)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — feat: object layer slice 3b, redefinitions in DCN front end C (P-2026-12-04-1737)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — merge: ol-dcn-3b into alfonso-frontend-jjtl (P-2026-12-04-1802)` once (trunk).
   - `docs/log-inbox/object-layer.md`: the heading `## 2026-12-04 — ticket: 3a mutants caught only at load in fromDcnRun tests` once (trunk).
   - `docs/log-inbox/reference-kind-toggle.md`: the heading `## 2026-12-03 — fix(editor-v2): unchecking composition/aggregation repaints the edge` once (trunk).
5. On the resolved tree, before committing, read every file changed on both sides once from top to bottom (`docs/log-inbox/dcn.md`); an auto-merge is a textual result, not a semantic one: no conflict marker, no duplicated declaration, hook or selector, one root per component.
6. Commit the merge. Subject within 72 characters, counted once the Prompt-ID is dropped: `merge: dcn-step-model takes alfonso-frontend-jjtl (P-2026-12-04-1821)`. Body: the two sides' shas, the merge-tree measurement, the union resolutions, the reading of step 5, `Model:` and `Co-Authored-By` trailers.
7. Gates on the merge commit, from `frontend/`: typecheck exit 0, no error (§17, RC-48); `typecheck:scripts` exit 0; vitest: state the expectation first as the trunk tip's count (measure it read-only in `/Users/alfonso/jjodel-release` with `node /Users/alfonso/jjodel-w-dcnstepmodel/frontend/scripts/run-quiet.mjs vitest-trunk -- npx vitest run --reporter=dot` from ``/Users/alfonso/jjodel-release`/frontend`, the runner's log goes to this tree's `.agent-logs/`; do not write there) plus the tests this branch added, 0 failed, the same files red at import; hook tests (`node scripts/run-quiet.mjs vitest-hooks -- npx vitest run scripts/hooks`) the trunk's count plus the branch's new ones; build exit 0; `check:docs` 4/4; `check:scripts` PASS; `check:addonly` PASS (default `HEAD`, the merge commit). On a `check:addonly` violation, unlike every other gate above: `git reset --hard <pre-merge HEAD>` (this branch's own pre-merge tip, the sha recorded in step 3, the merge commit's first parent: it keeps this prompt's commit and drops the merge; the one exception to the `git reset --hard` ban below), quote the offending lines it printed, and stop at `Outcome: blocked` — do not continue to step 8.
8. `Outcome: hard-stop`: the chat re-runs the visual probes of the branch on this tree and gives the GO. Do not start a server.
9. After the GO (a resume), one docs commit: this prompt's Status flipped to `eseguito <YYYY-MM-DD> · lane dcn-step-model · <merge sha> · verifica visiva passata <YYYY-MM-DD> (chat, unattended; Alfonso in the morning digest)` and the P9 entry of this merge appended at the end of `docs/log-inbox/dcn.md`, both in that commit and nothing else, pathspec after `--`, subject `docs: Status flip and log entry, dcn-step-model took the trunk (P-2026-12-04-1821)` (P16, RC-17). `Outcome: done`. The merge of `dcn-step-model` into the trunk gets its own prompt (`lane-run merge dcn-step-model --into alfonso-frontend-jjtl`).

Never: `git add .`, `-A`, `-u`, `git stash`, `git reset --hard` (except the single `check:addonly` case of step 7), `git checkout -- .`, `git clean`, `--no-verify`, a hand edit to a code file, editing any line inside a decision block or a log entry, rebase, squash, push, any other tree except the read-only vitest count in `/Users/alfonso/jjodel-release`.

## RIFERIMENTI

- `docs/PROTOCOL.md` P9, P13, P14, P16; `docs/decisions.md` RC-13, RC-14, RC-17, RC-29.
- Rendered by `lane-run merge --trunk-into` from `frontend/scripts/lane-templates/trunk-into-branch.md`, in the shape of `claude_2026-09-27_0325_prompt_sim_profiles_take_trunk.md`.
