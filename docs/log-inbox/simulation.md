# log-inbox — lane «simulation»

Entries written by the simulation lane on `simulation-engine` (slice 0), moved here verbatim from
the three log-entry commits that were not cherry-picked (`22a593315`, `960de31d8`, `baf7b2b8a`,
reachable from the tag `archive/simulation-engine-2026-09-14`). Whoever closes the batch moves them
into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this file
(P9, P-2026-09-19-1740 addendum item 2).

---


## 2026-10-20 — feat(sim): compile defect trigger-position for triggers dropped by fork or join fusion (P-2026-10-20-0031)
**Prompt**: ticket of P-2026-10-10-1630 (discovery §11 item 2): a trigger on an out edge of a fork, or an in edge of a join, is dropped silently by fusion; report it at Reset as defect `trigger-position` beside `event` and `event-feature`, run and nuXmv spec unchanged, row R-SIM-147.
**Files touched**: `024dfb142` (red): `frontend/src/model/simulation/__tests__/stcChecks.test.ts`, `frontend/src/components/editor-v2/sim/__tests__/simBridge.test.ts`. `c341ffbd3`: `frontend/src/model/simulation/stcChecks.ts`, `frontend/src/components/editor-v2/sim/simBridge.ts`. Docs commit: `docs/decisions.md` (R-SIM-147), `docs/prompts/claude_2026-10-20_0031_prompt_sim_trigger_position.md` (Status), this inbox.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no — vitest src/model/simulation + editor-v2/sim 1489/1489, editor-v2/problems 101/101, typecheck exit 0, build exit 0
**Out-of-scope changes**: no — seven files over three commits, all in DOVE (RC-11: above five, listed above)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Role `guard` for the defect: `problems/simCheckToProblems.ts` (critical zone, untouched) maps only guard/action, so the registry title reads `Guard: trigger ignored by fork F`; the defects line says `e2 trigger`. Feat subject shortened from the prompt's (86 > 72, CLAUDE.md 6.2). Mutation bench: choice edge reported, join read as fork, fork-and-join judged, each killed. R-SIM-147 provisional, unattended (RC-25).
**Prompt document name**: 2026-10-20 00:31

## 2026-10-20 — merge: sim-trigger-position into alfonso-frontend-jjtl (P-2026-10-20-0026)
**Prompt**: `claude_2026-10-20_0026_prompt_merge_sim-trigger-position.md`, a direct merge by `lane-run merge --direct`, no session: `sim-trigger-position` at `84d476f0e` into `alfonso-frontend-jjtl`, merge base `b91d9bb1a`, 4 commits on the branch side.
**Files touched**: merge `068b862d9`: 7 files from the branch side (`docs/decisions.md`, `docs/log-inbox/simulation.md`, `docs/prompts/claude_2026-10-20_0031_prompt_sim_trigger_position.md`, `frontend/src/components/editor-v2/sim/__tests__/simBridge.test.ts`, `frontend/src/components/editor-v2/sim/simBridge.ts`, `frontend/src/model/simulation/__tests__/stcChecks.test.ts`, `frontend/src/model/simulation/stcChecks.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `068b862d9` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 9436 tests in 384 files, 9 red at import, hooks 952; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: gates only: all green (typecheck 0, vitest 9436 with the 9 known import reds, build 0, checks 0); no UI file changed, the new defect appears only in the existing problems list for triggers on fork out-edges or join in-edges
**Notes**: Rollback tag `pre-sim-trigger-position` on `b91d9bb1a` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-10-20-0026/result.json`.
**Prompt document name**: 2026-10-20 00:26

## 2026-10-20 — docs: simulation guide and semantics reference (P-2026-10-20-0015, P-2026-10-20-0035)
**Prompt**: P-2026-10-20-0015 (user guide plus semantics reference for the simulator, with a discovery report), finished by P-2026-10-20-0035 from the 0015 handoff after the AM-8 context ceiling
**Files touched**: docs/discovery/discovery_2026-10-20_sim_semantics_docs.md, docs/help/simulation/simulation-guide.md, docs/help/simulation/simulation-semantics.md, docs/log-inbox/simulation.md, docs/prompts/claude_2026-10-20_0015_prompt_sim_semantics_docs.md, docs/prompts/claude_2026-10-20_0035_prompt_sim_semantics_docs_continue.md
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Docs commit 45b575dcf, closure in a second commit because the Status sha cannot name its own commit (P13). Twelve findings (spec behind R-SIM rows on R-SIM-18, -20, double assignment, priorities, subset checker, ranges) and four items awaiting Alfonso (A1 profile constraints unenforced, A2 out-of-domain initial applied, A3 scenario expect has no UI, A4 Running on inputs vs R-SIM-29): see the discovery report. No docs/help index exists.
**Prompt document name**: 2026-10-20 00:35

## 2026-10-23 — merge: sim-docs into alfonso-frontend-jjtl (P-2026-10-22-1313)
**Prompt**: `claude_2026-10-22_1313_prompt_merge_sim-docs.md`, a direct merge by `lane-run merge --direct`, no session: `sim-docs` at `3970d3aef` into `alfonso-frontend-jjtl`, merge base `425187033`, 5 commits on the branch side.
**Files touched**: merge `bb9b275ac`: 6 files from the branch side (`docs/discovery/discovery_2026-10-20_sim_semantics_docs.md`, `docs/help/simulation/simulation-guide.md`, `docs/help/simulation/simulation-semantics.md`, `docs/log-inbox/simulation.md`, `docs/prompts/claude_2026-10-20_0015_prompt_sim_semantics_docs.md`, `docs/prompts/claude_2026-10-20_0035_prompt_sim_semantics_docs_continue.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `bb9b275ac` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 11542 tests in 403 files, 9 red at import, hooks 967; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: docs only (simulation guide and semantics reference), no UI; all gates green
**Notes**: Rollback tag `pre-sim-docs` on `48fa3567e` (RC-31). Union: `docs/log-inbox/simulation.md`. Worker and gates: `~/.jjodel-lanes/P-2026-10-22-1313/result.json`.
**Prompt document name**: 2026-10-22 13:13

## 2026-11-28 — discovery: simulator roles for dcn_to_esm machines (P-2026-11-28-2245)
**Prompt**: `claude_2026-11-28_2245_prompt_sim_dcn_esm_roles_discovery.md`, Phase 1 read-only: variables as model objects and a halting state for the machines `dcn_to_esm` will generate (memo of R-DCN-53), a DCN vs ESM probe, the shared-simulator changes since 2026-10-10, parity, draft R-SIM-148/149. Continued after a context ceiling.
**Files touched**: `frontend/scripts/probe/sim-dcn-esm-roles.ts` (`e2f6fdac6`); `docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md`, `docs/discovery/assets/sim-dcn-esm-roles/probe-output.txt`, `docs/log-inbox/simulation.md` (this commit)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Probe ALL GREEN (22 PASS, 0 FAIL, exit 0), positive control DemoESM step 10; check:scripts PASS. No file under frontend/src/ touched. Recommended H1 (new halting role, Halted, σ kept): matches DCN at the halting step, T diverges. Seven decisions await Alfonso, report closing sections.
**Prompt document name**: 2026-11-28 22:45

**Ticket** (for the `dcn` front, read, not measured): a DCN run reads `ontoBindings` from the M2 bag (`dcnToProblems.ts:125,128`) but `runSignature` hashes only that bag's `sim*` keys (`simBridge.ts:945`), so a binding edit does not interrupt a running DCN run; report §4.

## 2026-11-29 — merge: sim-dcn-roles into alfonso-frontend-jjtl (P-2026-11-29-0059)
**Prompt**: `claude_2026-11-29_0059_prompt_merge_sim-dcn-roles.md`, a direct merge by `lane-run merge --direct`, no session: `sim-dcn-roles` at `609c49599` into `alfonso-frontend-jjtl`, merge base `9b9773ef8`, 4 commits on the branch side.
**Files touched**: merge `152bff11f`: 5 files from the branch side (`docs/discovery/assets/sim-dcn-esm-roles/probe-output.txt`, `docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md`, `docs/log-inbox/simulation.md`, `docs/prompts/claude_2026-11-28_2245_prompt_sim_dcn_esm_roles_discovery.md`, `frontend/scripts/probe/sim-dcn-esm-roles.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `152bff11f` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 16920 tests in 651 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: docs-only merge (discovery report, probe, log-inbox lines): no UI change, gates green, no visual check needed
**Notes**: Rollback tag `pre-sim-dcn-roles` on `20a4164ea` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-11-29-0059/result.json`.
**Prompt document name**: 2026-11-29 00:59

## 2026-11-29 — discovery: STC paper facts and request 5 verdicts, measured
**Prompt**: P-2026-11-28-2355, Phase 1: confirm or correct the seven facts of the STC memo's request 4, measure the subclass and reference-type verdicts of request 5 against an engine run, the printed numbers, and the freeze conditions of request 6
**Files touched**: frontend/scripts/probe/sim-stc-verdicts.ts (689f86d7b); docs/discovery/discovery_2026-11-28_sim_stc_paper_facts.md, docs/discovery/assets/sim-stc-facts/probe-output.txt, docs/log-inbox/simulation.md
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Probe ALL GREEN, 36 checks. Facts 1, 2, 5 confirmed; 3, 4, 6, 7 corrected. Request 5: mixin outsider treated no worse than today's warn in all ten roles, no crash or wrong token, 0 of 94 demo candidates move. Freeze: 3 of 4 conditions open. Continued after a context ceiling. Detail in the report.
**Prompt document name**: 2026-11-28 23:55

## 2026-11-29 — merge: sim-stc-facts into alfonso-frontend-jjtl (P-2026-11-29-0113)
**Prompt**: `claude_2026-11-29_0113_prompt_merge_sim-stc-facts.md`, a direct merge by `lane-run merge --direct`, no session: `sim-stc-facts` at `8ac543a3b` into `alfonso-frontend-jjtl`, merge base `9b9773ef8`, 3 commits on the branch side.
**Files touched**: merge `a81105858`: 5 files from the branch side (`docs/discovery/assets/sim-stc-facts/probe-output.txt`, `docs/discovery/discovery_2026-11-28_sim_stc_paper_facts.md`, `docs/log-inbox/simulation.md`, `docs/prompts/claude_2026-11-28_2355_prompt_sim_stc_paper_facts_discovery.md`, `frontend/scripts/probe/sim-stc-verdicts.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `a81105858` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 16920 tests in 651 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: docs-only merge (discovery report, probe): no UI change, gates green, no visual check needed
**Notes**: Rollback tag `pre-sim-stc-facts` on `9451fb768` (RC-31). Union: `docs/log-inbox/simulation.md`. Worker and gates: `~/.jjodel-lanes/P-2026-11-29-0113/result.json`.
**Prompt document name**: 2026-11-29 01:13

## 2026-11-29 — feat: mixin rule for the reference-type and subclass verdicts (P-2026-11-29-0055)
**Prompt**: `claude_2026-11-29_0055_prompt_sim_verdict_mixin.md`: implement R-SIM-150 in `bindingCompat.ts` `judge`: an unrelated class (SUBCLASS_OF roles) or reference type (VALUES_OF roles) with a common concrete subclass warns instead of being incompatible; tests first, parity on the four demo metamodels, mutation bench.
**Files touched**: `bef84048a` test: `frontend/src/model/simulation/__tests__/bindingCompat.test.ts`, `frontend/scripts/probe/sim-verdict-parity.ts` (new probe); `57852b5dc` feat: `frontend/src/model/simulation/bindingCompat.ts`; the closure commit: `docs/log-inbox/simulation.md`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Typecheck exit 0; bindingCompat 40 of 40; src/model/simulation 961 of 961; full suite 16924 passed, 3 known import failures plus 2 Chromium files that timed out under load and pass alone (18 of 18); build exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Parity: the probe dumps 190 verdicts (every role, four scenes), empty diff before and after (the 94 judged by the two tests are a subset). Mutation bench: 5 mutants, all killed (6, 6, 7, 1, 4 tests). The VALUES_OF text is the prompt's single template for all three roles; for ownedTransitions the outsider is a no-target edge, not left out.
**Prompt document name**: 2026-11-29 00:55

## 2026-11-29 — merge: sim-verdict-mixin into alfonso-frontend-jjtl (P-2026-11-29-0128)
**Prompt**: `claude_2026-11-29_0128_prompt_merge_sim-verdict-mixin.md`, a direct merge by `lane-run merge --direct`, no session: `sim-verdict-mixin` at `2fef4c7a4` into `alfonso-frontend-jjtl`, merge base `296f675c6`, 3 commits on the branch side.
**Files touched**: merge `61e4c9861`: 4 files from the branch side (`docs/log-inbox/simulation.md`, `frontend/scripts/probe/sim-verdict-parity.ts`, `frontend/src/model/simulation/__tests__/bindingCompat.test.ts`, `frontend/src/model/simulation/bindingCompat.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `61e4c9861` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 16927 tests in 651 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: bindingCompat verdict change for mixin cases only (R-SIM-150); 0 of 94 demo binding candidates move (P-2026-11-28-2355 probe); gates green; no demo scene change
**Notes**: Rollback tag `pre-sim-verdict-mixin` on `b0876b20c` (RC-31). Union: `docs/log-inbox/simulation.md`. Worker and gates: `~/.jjodel-lanes/P-2026-11-29-0128/result.json`.
**Prompt document name**: 2026-11-29 01:28

## 2026-11-29 — docs: R-SIM cross-references after the dcn front (P-2026-11-29-0057)
**Prompt**: `claude_2026-11-29_0057_prompt_sim_xref_notes.md`, A7 of P-2026-11-28-2245: append a dated cross-reference line under R-SIM-16, 19, 29, 48, 54, 67, 68 (rows not amended) from §4 of the dcn_esm_roles report, plus a note for R-SIM-145 (no row yet).
**Files touched**: `docs/decisions.md` (`7c9087778`); `docs/log-inbox/simulation.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: The report was absent from the tree at start (only on sim-dcn-roles), so the lane stopped (rule 15); resumed after merge 152bff11f. The file:line citations of §4 re-read on the tree and hold. R-SIM-16/29 note on 69d4a4da7 is from its subject and files, diff not read. The R-SIM-145 note stands between the R-SIM-144 row and the R-SIM-146 heading.
**Prompt document name**: 2026-11-29 00:57

## 2026-11-29 — merge: sim-xref-notes into alfonso-frontend-jjtl (P-2026-11-29-0143)
**Prompt**: `claude_2026-11-29_0143_prompt_merge_sim-xref-notes.md`, a direct merge by `lane-run merge --direct`, no session: `sim-xref-notes` at `1a5969e37` into `alfonso-frontend-jjtl`, merge base `152bff11f`, 2 commits on the branch side.
**Files touched**: merge `e5f7d70a2`: 2 files from the branch side (`docs/decisions.md`, `docs/log-inbox/simulation.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `e5f7d70a2` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 16927 tests in 651 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: docs-only merge (cross-reference lines in decisions.md): no UI change, gates green
**Notes**: Rollback tag `pre-sim-xref-notes` on `ff5278c05` (RC-31). Union: `docs/log-inbox/simulation.md`. Worker and gates: `~/.jjodel-lanes/P-2026-11-29-0143/result.json`.
**Prompt document name**: 2026-11-29 01:43

## 2026-11-29 — feat(sim): halting role H1 and the late-role codec fill-in (P-2026-11-29-0056)
**Prompt**: Slices S1 and S2 of the dcn ESM roles report as R-SIM-149 fixes them: late roles a stored profile may lack decode `off` (profileCodec); role `halting` (simHalting), a step marking a halting place returns `halted` with σ pre-step; panel line, coverage, ESM `edit`; tests first, probes, visual check.
**Files touched**: `f542854e3` halting.test.ts, simHalting.test.ts (new); `67ff9eff0` profileCodec.ts, roleCatalog.ts, stcFromRoles.ts, netTypes.ts, netCompile.ts, netStep.ts, simProfiles.ts, bindingCompat.ts, simBridge.ts, simCoverage.ts, pins in roleCatalog.test, simProfiles.test, profileBinder.test, simRoleStatus.test, simRolesDraft.test; `2379cac8f` scripts/probe/sim-dcn-halting.ts; `20fd7e80f` scripts/probe/sim-dcn-halting-visual.ts
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Above five files (RC-11), list in Files touched; out of scope: pins (counts, role lists) in profileBinder.test, simRoleStatus.test, simRolesDraft.test, accepted by the owner chat. halting at ROLE_IDS 28 (base hashes read the first 28). Bench 12/12 mutants killed; sim-verif-bench identical; typecheck, vitest, build, check:docs green. RC-23 on halt_line_600.png. Partial: roles_dialog_600.png not obtained. A shorter list written through the proxy leaves a trailing null.
**Prompt document name**: 2026-11-29 00:56

**Ticket** (probes, medium): no measured path to SimRolesModal in the app. Configure on the model tab opens SimDataModal (`SimDataModal.tsx:117` shares the `sim-roles-modal` class); after `DockManager.open2(mm)` the metamodel pane showed no Configure button. Halting sits in the Optional fold, closed at open (`SimRolesModal.tsx:557`). Dump: `~/.jjodel-lanes/P-2026-11-29-0056/roles_dialog_dump.txt`.

**Ticket** (simulation, low): `simRoleStatus.ts` ROLE_SPECS has no row for `halting`, so the panel's Reset overlap check does not see simHalting (D4).

**Ticket** (codegen, low): the JS codegen target does not copy `halting` from the compiled net (D5).

## 2026-11-29 — merge: sim-dcn-halting takes alfonso-frontend-jjtl (P-2026-11-29-0305)
**Prompt**: `claude_2026-11-29_0305_prompt_sim-dcn-halting_take_trunk.md`, RC-14: the trunk `alfonso-frontend-jjtl` at `08915207b` into `sim-dcn-halting` before its own merge, one merge commit `--no-ff`, merge base `152bff11f`, 21 trunk commits against 5 on the branch.
**Files touched**: merge `e6f45aecb`: 17 files from the trunk side, `docs/log-inbox/simulation.md` resolved by union; this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `e6f45aecb`: typecheck exit 0, 0 errors; typecheck:scripts exit 0; vitest 16955 tests in 653 files (trunk tip 16927 plus 28 of the branch), 3 red at import, the known three; hooks 990, the trunk's; build exit 0; check:docs 5/5; check:scripts PASS; check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no UI file changed by the trunk side; the halt-line RC-23 of P-2026-11-29-0056 stands
**Notes**: merge-tree: 1 conflict, the inbox, resolved trunk entries first, then the branch's, all verbatim, 8 heading probes at 1. bindingCompat.ts auto-merged: halting joins SUBCLASS_OF beside the R-SIM-150 mixin warn, no duplicate. The expectation stated 16951 from a text count of 24; 4 tests of halting.test.ts are generated by a loop, so the branch adds 28.
**Prompt document name**: 2026-11-29 03:05

## 2026-11-29 — merge: sim-dcn-halting into alfonso-frontend-jjtl (P-2026-11-29-0326)
**Prompt**: `claude_2026-11-29_0326_prompt_merge_sim-dcn-halting.md`, a direct merge by `lane-run merge --direct`, no session: `sim-dcn-halting` at `fcde9f40b` into `alfonso-frontend-jjtl`, merge base `08915207b`, 8 commits on the branch side.
**Files touched**: merge `c0a5d7746`: 21 files from the branch side (`docs/log-inbox/simulation.md`, `docs/prompts/claude_2026-11-29_0305_prompt_sim-dcn-halting_take_trunk.md`, `frontend/scripts/probe/sim-dcn-halting-visual.ts`, `frontend/scripts/probe/sim-dcn-halting.ts`, `frontend/src/components/editor-v2/sim/__tests__/simHalting.test.ts`, `frontend/src/components/editor-v2/sim/__tests__/simRoleStatus.test.ts`, `frontend/src/components/editor-v2/sim/__tests__/simRolesDraft.test.ts`, `frontend/src/components/editor-v2/sim/simBridge.ts`, and 13 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `c0a5d7746` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 16955 tests in 653 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: halting role R-SIM-149 S1+S2, RC-23 done on the lane crop (halt line, configuration kept); DemoESM unchanged; gates green
**Notes**: Rollback tag `pre-sim-dcn-halting` on `08915207b` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-11-29-0326/result.json`.
**Prompt document name**: 2026-11-29 03:26

## 2026-11-30 — feat: variables as model objects, domain-text parser and variable roles (P-2026-11-29-0858)
**Prompt**: `claude_2026-11-29_0858_prompt_sim_variables.md`, R-SIM-148 slices S3 and S4 of the DCN/ESM roles report: domain-text parser of a variable instance; roles `variable`, `variableDomain`, `variableInitial`; `modelGlobals` read by the run, board, watches, State page and the JS codegen target; profiles `edit` in Flowchart / Activity and Extended state machine; `simRoleStatus` rows incl. `halting`. Owner GO added a read-only Variables list on the State page.
**Files touched**: S3 `195d40d82` `1fe312d22`: `variableDomain.ts` (new) and `variableDomain.test.ts`. S4 `67c196f2b` `7a80de47d`: `roleCatalog.ts`, `profileCodec.ts`, `simProfiles.ts`, `bindingCompat.ts`, `netCompile.ts`, `netTypes.ts`, `variableDomain.ts`, `simBridge.ts`, `simBoard.ts`, `SimWatchesModal.tsx`, `simStateUsage.ts`, `simRoleStatus.ts`, `codegen/target/js/access.ts`, `simVariables.test.ts` (new) and the count pins of `roleCatalog`, `simProfiles`, `profileBinder`, `simRoleStatus`, `simRolesDraft` tests. State page `3b7876eb4` `cde98a416`: `SimDataModal.tsx`, `simDataModalVariables.test.ts` (new). Probe `53a5a9c0b` `aba2851f0` `ab5f36cf4`: `frontend/scripts/probe/sim-variables.ts` (new). This entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Typecheck 0 errors; vitest `editor-v2/sim` + `model/simulation` 66 files, 1994 passed; build exit 0; the four demo scenes of `sim-verif-bench.ts` identical to base but for MEAS and timing figures (`7a80de47d`).
**Out-of-scope changes**: yes. 23 files, above five (RC-11), listed above. Outside the prompt's DOVE: `netTypes.ts` (optional `variable` on `StateAttributeDecl`, the `element` of the defects) and `SimDataModal.tsx` with its test (owner GO in chat). `stateAttributesCodec.ts` untouched: the parser is the sibling `variableDomain.ts`.
**Layer Impact Report**: not-required
**Smoke visivo**: passato — Alfonso 2026-11-30 20:36 on `state_page_600.png` (Variables read-only, `level : 0..3 · initial 2`, the rule above VARIABLES kept) and `watch_600.png` (`level` 2 after Reset); probe all PASS, 0 page errors
**Notes**: Mutation benches in the commit messages of `7a80de47d` and `3b7876eb4`. One survivor stated as a gap: the variables not passed to `modelDeclarationScope` in SimDataModal, visible only on row selection; the scope itself is pinned in `simVariables.test.ts`. Probe retry 2 failed on its own predicate (textContent joined «object» and «level»), fixed in `aba2851f0`. Encoding (ii) and the `.smv` side (S5) not in this lane.
**Prompt document name**: 2026-11-29 08:58

**Ticket** (to the codegen front, `frontend/src/codegen/target/js/access.ts`): the local copy of `modelRunBag` is removed. `compileModelRun` now reads the model's declarations through `modelGlobals(lookup, modelId, raw)` (`model/simulation/variableDomain.ts`), the helper `simBridge.ts` reads: the bag globals followed by the `Variable` instances in model order, both dropped when the profile turns `stateAttributes` off. The oracle parity on σ0 and five steps is pinned in `simVariables.test.ts`; a future copy in the codegen target must go through the helper (mutant «the codegen copy bypassing the helper», killed there).

## 2026-11-30 — merge: sim-variables takes alfonso-frontend-jjtl (P-2026-11-30-2044)
**Prompt**: `claude_2026-11-30_2044_prompt_sim-variables_take_trunk.md`, RC-14: the trunk `alfonso-frontend-jjtl` at `5b9825256` into `sim-variables` with one `--no-ff` merge before the branch's own merge; merge base `145bfbb1e`, 172 trunk commits against 10 of the branch.
**Files touched**: merge `ed6907709`: 139 files from the trunk side, the only file changed on both sides `frontend/src/components/editor-v2/sim/simBridge.ts`, auto-merged; this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `ed6907709`: typecheck exit 0, no error; typecheck:scripts exit 0; vitest 17232 passed + 3 skipped in 666 files, 3 red at import, exactly the trunk's 17163 in 663 plus the branch's 69 in 3; hooks 990 = trunk; build exit 0; check:docs 5/5; check:scripts PASS; check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended, 2026-11-30: the GO of Alfonso on the Variables section and the Watch list stands on the merged tree; Alfonso in the morning digest
**Notes**: merge-tree zero conflicts; no union needed in `docs/decisions.md` or `docs/log-inbox/*.md`, 21 decision rows and 46 headings probed once each, R-MT-49 absent. `simBridge.ts` read whole: branch hunks (import, `startRun`) and trunk hunk (`runCandidates` exported) disjoint. The trunk's full run had a 4th red, `irOmitSelfEdit.test.ts` `afterAll` timeout under load; 8/8 alone.
**Prompt document name**: 2026-11-30 20:44

## 2026-11-30 — merge: sim-variables into alfonso-frontend-jjtl (P-2026-11-30-2114)
**Prompt**: `claude_2026-11-30_2114_prompt_merge_sim-variables.md`, a direct merge by `lane-run merge --direct`, no session: `sim-variables` at `956f417cc` into `alfonso-frontend-jjtl`, merge base `5b9825256`, 13 commits on the branch side.
**Files touched**: merge `ab7227f70`: 25 files from the branch side (`docs/log-inbox/simulation.md`, `docs/prompts/claude_2026-11-30_2044_prompt_sim-variables_take_trunk.md`, `frontend/scripts/probe/sim-variables.ts`, `frontend/src/codegen/target/js/access.ts`, `frontend/src/components/editor-v2/sim/SimDataModal.tsx`, `frontend/src/components/editor-v2/sim/SimWatchesModal.tsx`, `frontend/src/components/editor-v2/sim/__tests__/simDataModalVariables.test.ts`, `frontend/src/components/editor-v2/sim/__tests__/simRoleStatus.test.ts`, and 17 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `ab7227f70` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17235 tests in 666 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: R-SIM-148 S3+S4 variables as model objects; visual GO by Alfonso 2026-11-30; DemoESM unchanged; gates green
**Notes**: Rollback tag `pre-sim-variables` on `406686168` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-11-30-2114/result.json`.
**Prompt document name**: 2026-11-30 21:14
