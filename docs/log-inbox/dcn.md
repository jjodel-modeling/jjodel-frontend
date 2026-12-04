# log-inbox — lane «dcn»

Entries written by the DCN lanes on `dcn` (P9, parallel lanes). Whoever closes the batch moves them
into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this file. The
active log is not touched by this lane.

---


## 2026-12-01 — test: reduced BFS on the walk survivors of the dcn oracle mutation bench, slice f2 closure (P-2026-12-01-2215)
**Prompt**: commit the uncommitted `MUTANTS=bfs` mode of the mutation bench after the gates, run the summary once, flip the Status of 1040 and 1450
**Files touched**: frontend/scripts/probe/dcn-oracle-mutants.ts, docs/prompts/claude_2026-12-01_1040_prompt_dcn_oracle_f2_mutants.md, docs/prompts/claude_2026-12-01_1450_prompt_dcn_oracle_f2b_close.md, docs/prompts/claude_2026-12-01_2215_prompt_dcn_oracle_f2c_commit.md, docs/log-inbox/dcn.md
**Outcome**: ✅ completed
**Corregge**: 2026-12-01 14:50
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Kill matrix (killed, equivalent, survived): effect 21 (20,1,0), guard 149 (37,110,2), target 55 (40,10,5), halting 2 (1,1,0), classes 21 (15,4,2); event: blind spot before P-2026-12-01-1451, 49 of 209 sampled, 49 survived, rerun pending (the prompt said 30; f725cfb62 and the JSON say 49). Reduced BFS on the 9 walk survivors: all killed, step 120 (2 guard) or 121 (5 target, 2 classes). Code 0aa3df2ea; 1450 moved from subject to body (72-char hook).
**Prompt document name**: 2026-12-01 22:15

## 2026-12-01 — merge: dcn-oracle-f2 into alfonso-frontend-jjtl (P-2026-12-01-2246)
**Prompt**: merge dcn-oracle-f2 at 4323defd6 into the trunk with one --no-ff merge commit, base d664f97da, gates on the merge, smoke on 3001 by the chat
**Files touched**: docs/log-inbox/dcn.md, docs/prompts/claude_2026-12-01_1040_prompt_dcn_oracle_f2_mutants.md, docs/prompts/claude_2026-12-01_1450_prompt_dcn_oracle_f2b_close.md, docs/prompts/claude_2026-12-01_2215_prompt_dcn_oracle_f2c_commit.md, frontend/scripts/probe/dcn-oracle-mutants.ts (by the merge f808f36a2); docs/prompts/claude_2026-12-01_2246_prompt_merge_dcn-oracle-f2.md (Status)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Zero conflicts, no union, both probes 1. Gates green: typecheck 0, typecheck:scripts 0, build 0, check:docs 5/5 (prompt said 4/4), agents/scripts/addonly PASS, hooks 990/990. Vitest 17310 passed + 3 skipped as expected (branch adds no test); 2 red at import as on the tip, plus 3 Chromium files at setup timeout under load avg 40-53, 26/26 alone. Lane board untouched, 3001 up, not restarted.
**Prompt document name**: 2026-12-01 22:46

## 2026-12-01 — test: dcn oracle mutation bench, event operator over all 209 sites (P-2026-12-01-2318)
**Prompt**: rerun MUTANTS=event of dcn-oracle-mutants.ts on all 209 sites with the event-aware oracle (P-2026-12-01-1451), in slices of 30, BFS on every walk survivor, fold into the summary
**Files touched**: 45c51c495 frontend/scripts/probe/dcn-oracle-mutants.ts (PARTIAL emptied: event no longer sampled); this commit docs/log-inbox/dcn.md, docs/prompts/claude_2026-12-01_2318_prompt_dcn_oracle_event_rerun.md (Status)
**Outcome**: ✅ completed
**Corregge**: 2026-12-01 10:40
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Event 209 (209 killed, 0 equivalent, 0 survived), all event divergences: 161 at step 0, 45 at 117, 3 at 110. Slices 34/388/347/30/13/14/13 s. No walk survivor, no BFS; the nine earlier BFS verdicts stay killed. Summary ALL GREEN; other rows from the f2 JSONs of the dcnf2 archive. typecheck 0, typecheck:scripts 0, check:scripts PASS. The 30:209 loop passed the 600 s tool cap and was backgrounded by the harness, still one probe at a time.
**Prompt document name**: 2026-12-01 23:18

## 2026-12-02 — merge: dcn-oracle-event into alfonso-frontend-jjtl (P-2026-12-01-2348)
**Prompt**: merge dcn-oracle-event at 20adc118c into the trunk with one --no-ff merge commit, base 75256778a, gates on the merge, smoke on 3001 by the chat
**Files touched**: docs/log-inbox/dcn.md, docs/prompts/claude_2026-12-01_2318_prompt_dcn_oracle_event_rerun.md, frontend/scripts/probe/dcn-oracle-mutants.ts (by the merge 3f815904b); docs/prompts/claude_2026-12-01_2348_prompt_merge_dcn-oracle-event.md (Status), docs/log-inbox/dcn.md (this entry)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat GO: scripts and docs only, no runtime change
**Notes**: Zero conflicts, no union, 8 probes once each, R-MT-52 absent. Gates green: typecheck 0, typecheck:scripts 0, build 0, check:docs 5/5 (prompt said 4/4), agents/scripts/addonly PASS, hooks 990/990. Vitest 17322 (17319 passed + 3 skipped) as expected (branch adds no test); UDComparator red at import as on the tip. One trunk-tip baseline irCollapsedRender afterAll timeout came from three suites run at once; 13/13 alone. Lane board untouched, 3001 up, not restarted.
**Prompt document name**: 2026-12-01 23:48

## 2026-12-02 — fix: dcn minor tickets, guard message, comment, inherited containments, probes (P-2026-12-02-0926)
**Prompt**: five minor tickets of the dcn front, one commit each, after a discovery: T1 guard message for an absent enumeration literal, T2 stale guardContext comment, T3 executor warning on containments only a superclass declares, T4 DCN probes fail early on a missing export, T5 typecheck:probe-dcn at zero
**Files touched**: 92ade95dd docs/discovery/discovery_2026-12-02_dcn_minor_tickets.md; 42c423939 frontend/src/model/simulation/guardContext.ts; 379f30f5a frontend/src/jjtl/executor/executor.ts, frontend/src/jjtl/__tests__/inherited-containment-warning.test.ts; b059109fc frontend/scripts/probe/dcn-{class-viewpoint-probe,crossing-probe,drone-ranged-fixture,drone-run,oracle-context,snapshot}.ts; 67c2d1428 frontend/scripts/probe/dcn-{drone-run,to-esm-probe}.ts; 10e2a029b frontend/src/model/simulation/guardEvaluator.ts, its test, frontend/src/model/dcn/__tests__/dcnEnumLiterals.test.ts; f2a0a5c8d frontend/scripts/tsconfig.probe-dcn.json, frontend/package.json, frontend/scripts/probe/uml-class-object-fixture.ts; docs/log-inbox/dcn.md, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Above five files (18). Two outside DOVE, approved after a hard stop: dcnEnumLiterals.test.ts:363 (it pinned the old guard text) and uml-class-object-fixture.ts:194 (imported by two DCN fixtures). T5: 683 errors with probe/** under nodenext, 570 in src/ (extensionless imports); the new config uses bundler. Gates: typecheck 0, typecheck:scripts 0, typecheck:probe-dcn 0, check:scripts 0, vitest 130 files 3134 green, build 0. Benches in the commit bodies.
**Prompt document name**: 2026-12-02 09:26

**Ticket** (P-2026-12-02-0926): the other probes count 23 errors under bundler resolution (petri-drag-loop 5, elk-handles-loop 5, console-errors-demo 3, jjodie-dock 2, derived-notations-edges 2, one each in six more), discovery F5.5; a later lane can extend typecheck:probe-dcn or add a sibling config.

## 2026-12-02 — merge: dcn-minor-tickets into alfonso-frontend-jjtl (P-2026-12-02-0941)
**Prompt**: `claude_2026-12-02_0941_prompt_merge_dcn-minor-tickets.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-minor-tickets` at `b98b70a75` into `alfonso-frontend-jjtl`, merge base `a02100adb`, 10 commits on the branch side.
**Files touched**: merge `d2bfcca27`: 19 files from the branch side (`docs/discovery/discovery_2026-12-02_dcn_minor_tickets.md`, `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-12-02_0926_prompt_dcn_minor_tickets.md`, `frontend/package.json`, `frontend/scripts/probe/dcn-class-viewpoint-probe.ts`, `frontend/scripts/probe/dcn-crossing-probe.ts`, `frontend/scripts/probe/dcn-drone-ranged-fixture.ts`, `frontend/scripts/probe/dcn-drone-run.ts`, and 11 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `d2bfcca27` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17330 tests in 671 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: non-visual merge (guard message, JjTL executor warning, probe scripts, tsconfig): 3001 answers 200, all 8 gates green, no UI file touched
**Notes**: Rollback tag `pre-dcn-minor-tickets` on `6376f0126` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-02-0941/result.json`.
**Prompt document name**: 2026-12-02 09:41

## 2026-12-02 — discovery: dcn_to_esm on the crossing, redefinitions and two-machine steps (P-2026-12-02-0925)
**Prompt**: discovery, read-only: what planner, adapter, .jjtl, nucleus and oracle need so the crossing plans with no defects and the oracle runs on it; five questions, slices, decisions
**Files touched**: docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md (c04bb3281, 17190c91b, 052b6765c, 073334aa7, 4e6038c8d), docs/prompts/claude_2026-12-02_0925_prompt_dcn_crossing_planner_discovery.md (Status), docs/log-inbox/dcn.md (this entry)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Subset fold (static pre AND redef pre falsified: switch pre false). Hidden blockers: self.in not rewritten, ns/ew color collision. Counts: sync 7 machines 57 tr; product per component 3 machines 16 states 65 tr. Oracle refuses but reports only the defect count. DCN BFS exhausted: 24,800 states, 43 s. Recommended D2 (b), amends R-DCN-47. Two sessions (context ceiling). Probes deleted; the heading keeps the format's em dash.
**Prompt document name**: 2026-12-02 09:25

**Ticket** (low): `.gitignore:68` covers `scripts/smoke/_tmp_*` only; `frontend/scripts/probe/_tmp_*` probes show as untracked though prompts call them gitignored (D7 in the report).

## 2026-12-02 — merge: dcn-crossing-planner-disc into alfonso-frontend-jjtl (P-2026-12-02-0952)
**Prompt**: `claude_2026-12-02_0952_prompt_merge_dcn-crossing-planner-disc.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-crossing-planner-disc` at `1179d9e3f` into `alfonso-frontend-jjtl`, merge base `a02100adb`, 8 commits on the branch side.
**Files touched**: merge `0b7ccdba6`: 3 files from the branch side (`docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md`, `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-12-02_0925_prompt_dcn_crossing_planner_discovery.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `0b7ccdba6` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17330 tests in 671 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: docs-only merge (discovery report, prompt, log): 3001 answers 200, all 8 gates green
**Notes**: Rollback tag `pre-dcn-crossing-planner-disc` on `2cb1a1920` (RC-31). Union: `docs/log-inbox/dcn.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-02-0952/result.json`.
**Prompt document name**: 2026-12-02 09:52

## 2026-12-02 — feat: dcn_to_esm planner covers redefinitions by subset fold, slice S1 (P-2026-12-02-1001)
**Prompt**: slice S1 of the crossing discovery: rewrite self.in(V::C) in preconditions (D5), key foreign slots by instance, fold an invocation with its redefinitions over subsets (D1, R-DCN-22)
**Files touched**: frontend/src/model/dcn/dcnToEsm.ts (41f4f470a, 4c6018d3c, 58eefa6c7), frontend/src/model/dcn/__tests__/dcnToEsm.test.ts (58eefa6c7), docs/prompts/claude_2026-12-02_1001_prompt_dcn_planner_redefinitions_s1.md (Status), docs/log-inbox/dcn.md
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Crossing: 19 defects (16 redefinition) -> 5 two-machines; 15 states, 12 -> 18 transitions (report's 57 = 27 leaders, ours 18 + 9 of the defective two-machine steps). Drone plan byte-identical (sha256 14d30c9d); 200 walks, 0 divergences, digest d51de60da9205865 as trunk. Foreign slot keyed obj_f only on name clash (drone byte-identity). New defect code double-assignment. 6 fragment tests, red on trunk. Gates: typecheck, probe-dcn, 111 dcn tests, build green.
**Prompt document name**: 2026-12-02 10:01

## 2026-12-02 — merge: dcn-planner-s1 into alfonso-frontend-jjtl (P-2026-12-02-1037)
**Prompt**: `claude_2026-12-02_1037_prompt_merge_dcn-planner-s1.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-planner-s1` at `1533751f6` into `alfonso-frontend-jjtl`, merge base `7864b4a02`, 5 commits on the branch side.
**Files touched**: merge `eb8e0baeb`: 4 files from the branch side (`docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-12-02_1001_prompt_dcn_planner_redefinitions_s1.md`, `frontend/src/model/dcn/__tests__/dcnToEsm.test.ts`, `frontend/src/model/dcn/dcnToEsm.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `eb8e0baeb` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17336 tests in 671 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: non-visual merge (dcnToEsm planner and tests only): 3001 answers 200, all 8 gates green
**Notes**: Rollback tag `pre-dcn-planner-s1` on `7864b4a02` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-02-1037/result.json`.
**Prompt document name**: 2026-12-02 10:37

## 2026-12-02 — feat: dcn oracle refuses a defective plan, slice S0 (P-2026-12-02-1000)
**Prompt**: under D4, carry the plan defects verbatim in `report.bridge.planDefects`, make walks, BFS and replay return a `skipped: plan defects` result unless forced, never certify with a skipped mode; probe `FORCE=1`
**Files touched**: frontend/src/model/dcn/__tests__/dcnOracle.test.ts (5fdc17971), frontend/src/model/dcn/dcnOracle.ts (e3aefeba9), frontend/scripts/probe/dcn-oracle-probe.ts (a781661eb), docs/prompts/claude_2026-12-02_1000_prompt_dcn_oracle_refusal_s0.md (Status), docs/log-inbox/dcn.md (this entry)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: `force` is a per-call option (`OracleModeOptions`), so `oracleOf` in dcn-to-esm-probe.ts stays untouched; `planDefects` only when non-empty. Bench: 4 mutants killed. Drone, trunk vs branch, digests without `seconds`: bridge 5a5c7955967c1f83, walks d51de60da9205865, BFS b059e759dbbd19e6 (142974 states, exhausted), certified. Crossing: 3 skipped, 19 defects (16 redefinition, 3 two-machines), certified false.
**Prompt document name**: 2026-12-02 10:00

## 2026-12-02 — merge: dcn-oracle-s0 into alfonso-frontend-jjtl (P-2026-12-02-1055)
**Prompt**: `claude_2026-12-02_1055_prompt_merge_dcn-oracle-s0.md`, a merge by `lane-run merge` in session 9320b318-cf2f-425e-b46e-72abbf28e2c5: `dcn-oracle-s0` at `fe2528c5b` into `alfonso-frontend-jjtl`, merge base `7864b4a02`, 5 commits on the branch side.
**Files touched**: merge `2d9548ce1`: 5 files from the branch side (`docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-12-02_1000_prompt_dcn_oracle_refusal_s0.md`, `frontend/scripts/probe/dcn-oracle-probe.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`, `frontend/src/model/dcn/dcnOracle.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `2d9548ce1`: typecheck 0 errors; typecheck:scripts exit 0; vitest 17340 tests (17337 passed, 3 skipped) in 671 files, the tip's 17336 plus 4, 0 red at import; hooks 990 (1 load-only timeout, passes alone); build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: non-visual merge (dcnOracle refusal), gates green
**Notes**: Tip moved to `5ef0f08ad` (test-leftovers code merge) during the first attempt: aborted before any commit, re-measured on the new tip on the chat's instruction (RC-21). Union: `docs/log-inbox/dcn.md`, trunk entries first, then the S0 entry. Hook red: `laneRun.test.ts` chat-link case timed out at 15 s under load 110, 157/157 alone at load 30.
**Prompt document name**: 2026-12-02 10:55

## 2026-12-04 — docs: R-DCN-69..71 and R-SIM-151, dcn-tick on a Clock and class predicates (P-2026-12-04-1545)
**Prompt**: `claude_2026-12-04_1545_prompt_dcn_tick_clock_rows.md`: register the rows of Alfonso's 15:39 ratification (Q1, Q2, Q3 as recommended) of the proposal memo on dcn-tick, classification LEDs and dynamic class names as predicates, and write the memo to the simulator front.
**Files touched**: `docs/decisions.md` (`de6391247`: R-DCN-69, R-DCN-70, R-DCN-71 after R-DCN-68; new subsection with R-SIM-151 after R-SIM-150); `docs/ratifiche/claude_2026-12-04_memo_dcn_to_simulator_tick_clock_led.md` (`beb31ca3d`); this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: No later R-DCN or R-SIM row existed. The R-SIM section carries no rule reserving rows to the simulator chat. R-DCN-71 reads in the register as amending R-DCN-7; R-DCN-7 untouched. Both commit subjects shortened for the 72-char gate. Gates: check:addonly, decisionsQuery.test.ts 25/25, check:docs. Status flip waits for the chat's GO.
**Prompt document name**: 2026-12-04 15:45

## 2026-12-04 — merge: dcn-tick-rows into alfonso-frontend-jjtl (P-2026-12-04-1552)
**Prompt**: `claude_2026-12-04_1552_prompt_merge_dcn-tick-rows.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-tick-rows` at `c77ee261c` into `alfonso-frontend-jjtl`, merge base `c35614870`, 4 commits on the branch side.
**Files touched**: merge `9f9e1f6ac`: 4 files from the branch side (`docs/decisions.md`, `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-12-04_1545_prompt_dcn_tick_clock_rows.md`, `docs/ratifiche/claude_2026-12-04_memo_dcn_to_simulator_tick_clock_led.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `9f9e1f6ac` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17407 tests in 674 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat: docs-only merge, gates green
**Notes**: Rollback tag `pre-dcn-tick-rows` on `7c39c553f` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1552/result.json`.
**Prompt document name**: 2026-12-04 15:52

## 2026-12-04 — docs: discovery, how the DCN step treats an empty tick (P-2026-12-04-1550)
**Prompt**: `claude_2026-12-04_1550_prompt_dcn_empty_tick_discovery.md`: read-only discovery on the empty dcn-tick (step, deadlock, manual Tick, Clock, oracle, dcn_to_esm, export) after Alfonso's 15:39 ratification of part A of the dcn-tick memo.
**Files touched**: `docs/discovery/discovery_2026-12-04_dcn_empty_tick.md` (`6e3b07ad9`); Status flip (`e7d7c9d2a`); this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: The engine treats an empty tick as a discard; the manual Tick is already off on every empty tick (2038 states); no test pins a DCN Deadlock; dcn_to_esm emits no self-loop for an empty tick and the self-loops of objects without viewpoints follow R-DCN-51, not R-DCN-53; drone oracle digests unchanged. The board Clock and Button press on the unguarded set (simulator front). Five questions for Alfonso in the report. Session at its context ceiling: the chat wrote the flip and this entry.
**Prompt document name**: 2026-12-04 15:50

## 2026-12-04 — merge: dcn-empty-tick-disc into alfonso-frontend-jjtl (P-2026-12-04-1602)
**Prompt**: `claude_2026-12-04_1602_prompt_merge_dcn-empty-tick-disc.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-empty-tick-disc` into `alfonso-frontend-jjtl`, merge base `c35614870`.
**Files touched**: merge `8cd6ed143` (the discovery report, the 1550 prompt, `docs/log-inbox/dcn.md`); `e39984621` (Notes of the 1550 entry shortened); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Worker gates on `8cd6ed143`: all green but check:docs, red on Check C (the 1550 Notes at 522 chars); after `e39984621` check:docs 5/5. Resolved with `lane-run resolve`.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat: docs-only merge
**Notes**: Rollback tag `pre-dcn-empty-tick-disc` on `a8a1ed4e8` (RC-31). `go` refuses a blocked merge, so the chat wrote this entry and the Status by hand. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1602/result.json`.
**Prompt document name**: 2026-12-04 16:02

## 2026-12-04 — feat: dcn_to_esm plans two-machine steps on a product machine per component, S2 (P-2026-12-04-1745)
**Prompt**: `claude_2026-12-04_1745_prompt_dcn_planner_two_machines_s2.md`: R-DCN-72 (D2 = b); planner union-find and product per component; MachinePair in the target metamodel and the `.jjtl`; oracle bridge projects a product state onto each (object, viewpoint); amendment 17:56 adds `dcnToEsmBuiltins.ts`.
**Files touched**: `390d6e888` docs/decisions.md (R-DCN-72); `a49346d39` dcnToEsm.ts and test; `ba0974a3e` generated-esm-fixture.ts, dcn_to_esm.jjtl, dcnToEsmBuiltins.ts and test; `21a87a500`, `be7ad40aa` dcnOracle.ts and test; this entry; the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no (ten files, all in DOVE with the 17:56 amendment)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Crossing plan: 0 defects, 3 machines, 16 states (4+6+6), 65 transitions. Drone plans byte-identical to trunk f5ccb09f1: ranged 110f576b, plain 9dae216f (S1's 14d30c9d is another recipe). Drone 200 walks: 53601 steps, 0 divergences, digest 71617e9f equal on trunk (logged d51de60d recipe not reproduced). Crossing 100 walks, no FORCE: 50000 steps, 0 divergences, 0 halts. 3 oracle mutants killed. Gates green: typecheck, probe-dcn, dcn tests 123, build, check:docs.
**Prompt document name**: 2026-12-04 17:45

**Ticket** (S3): `materialize` in `frontend/scripts/probe/dcn-to-esm-probe.ts` (outside DOVE) writes no MachinePair, so the committed oracle probe cannot see product machines; the crossing walks above added them in a throwaway probe after `materialize`. `dcn-oracle-probe.ts` loads only the ranged drone. A product over wide domains (ranged drone with a heat body `self.value := 0`, `wau1_Alert+temp`) passes the 200,000-valuation cap of `classificationSpace`, and `wp` leaves literal atoms (`0 >= 0`) it does not fold: `space` defects, measured in the dcnToEsm test, not fixed.

## 2026-12-04 — ticket: fromDcnRun.ts now owned by object-layer; both psi false on the ranged drone
**Ticket**: From the object-layer front (chat C-2026-12-04-1527), on Alfonso request of 2026-12-04.

1. frontend/src/model/objectLayer/fromDcnRun.ts (DCN front end C) is on the trunk: 3a eff0b5f66 (ranged drone, Interleave) and 3b 7fd13e61a (redefinitions, R-OL-10). The memo of 2026-12-01 had the dcn front writing it; it is now owned by the object-layer front. 3c (Sync) waits for C7 (P-2026-12-01-0700, branch dcn-step-model).
2. On the ranged drone both psi properties are false in nuXmv (persistence k=10, response k=15) and every counterexample replays on dcnNucleus; the first violation is the step where coherenceHits reports it. Decide whether the drone model or its coherence constraints are wrong. Evidence: frontend/src/model/objectLayer/__tests__/fixtures/dcn/dcn-oracle.json, docs/sessioni/sessione_2026-12-04_object-layer-3.md.
**Priority**: medium
**Found in**: P-2026-12-04-1605

## 2026-12-04 — merge: dcn-planner-s2 into alfonso-frontend-jjtl (P-2026-12-04-1816)
**Prompt**: `claude_2026-12-04_1816_prompt_merge_dcn-planner-s2.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-planner-s2` into `alfonso-frontend-jjtl`, rollback tag `pre-dcn-planner-s2` on `0f090196d`.
**Files touched**: merge `fc135aae2` (S2 P-2026-12-04-1745: R-DCN-72, planner product machines, `MachinePair` in the target metamodel and `.jjtl`, `pairs`/`parts` in `dcnToEsmBuiltins.ts`, oracle projection); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `fc135aae2` in the worker: typecheck 0; typecheck:scripts 0; vitest 17495 tests in 680 files, 2 red (both in `src/model/dcn/__tests__/dcnToEsm.test.ts`, about 14 s each, timed out under load 22); rerun alone on the trunk: 26/26 passed in 53 s; `lane-run resolve` with that reason. build 0; check:docs, check:agents, check:scripts, check:addonly 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-12-01-2232, unattended: non-visual merge (planner, target metamodel, oracle); 3001 answers 200
**Notes**: Closure written by hand: `lane-run go` refuses a direct merge whose gates were red even after `resolve`. Ticket: the two slow `dcnToEsm.test.ts` cases need a per-test timeout or a smaller fixture, else they will keep timing out under load.
**Prompt document name**: 2026-12-04 18:16

## 2026-12-01 — feat: DCN step mode declared by the model, the simDcnStep role (C7)
**Prompt**: P-2026-12-01-0700 (R-DCN-63, option S1): a dcn role `simDcnStep` names an attribute of the root metaclass; the simulator reads it on the M1 root, Sync for `sync`/true, else Interleave; the bridge passes it to `dcnNucleus`; reuse the unmerged `dcn-step-mode` work (565a1523c) by hand, without its bag key and M2 select.
**Files touched**: b87399b59 `docs/discovery/discovery_2026-12-01_dcn_step_mode_role.md`; 9e124abf2 `frontend/src/model/simulation/roleCatalog.ts`, `profileCodec.ts`, `dcn/dcnRoles.ts`, `dcn/dcnStep.ts`, `__tests__/roleCatalog.test.ts`, `__tests__/simProfiles.test.ts`, `dcn/__tests__/dcnStep.test.ts`; `frontend/src/components/editor-v2/sim/simBridge.ts`, `SimulationPanel.tsx`, `simulation-panel.scss`, `__tests__/simBridge.test.ts`, `__tests__/simRolesDraft.test.ts`; `frontend/scripts/probe/dcn-drone-fixture.ts`
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: unknown
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: fallito (dcn-drone-run 0/1: a tips card intercepts the Simulation chip click; same 0/1 on a control at 7bccaf220; the Step mode row is not seen in the app)
**Notes**: Out of scope: SimulationPanel.tsx and its scss (read-only Step mode row; dcnPanelText prints no policy), accepted as in scope by Alfonso on 2026-12-04; three catalog-pinning tests; 13 files. Ported by hand from 565a1523c: the bridge line passing the mode, the M1 Step mode row and its scss rule, four bridge tests. Bench 12/12. Gates green; fixtures drone 40/0, crossing 34/0. Closes ticket C7 by reference (archive, 2026-11-27). Status flipped 2026-12-04; ⚠️ until the row is seen on 3001.
**Prompt document name**: 2026-12-01 07:00

## 2026-12-01 — ticket: dcn-drone-run aborts, a tips card covers the Simulation chip
**Ticket**: `frontend/scripts/probe/dcn-drone-run.ts` fails 0/1 at its first click: `.sim-panel--closed .sim-panel__chip` is covered by `div.tips-card` (`Turn off tips`), Playwright times out after 30 s. Reproduced on `dcn-step-model` and on a detached control at 7bccaf220, same export. The probe needs to dismiss the tips card (or seed tips off) before opening the panel; until then it takes no panel crop.
**Priority**: medium
**Found in**: P-2026-12-01-0700

## 2026-12-04 — merge: dcn-step-model takes alfonso-frontend-jjtl (P-2026-12-04-1821)
**Prompt**: `claude_2026-12-04_1821_prompt_dcn-step-model_take_trunk.md`: bring the trunk at `4dd075fdb` into `dcn-step-model` with one --no-ff merge commit (RC-14), base `7bccaf220`, union on `docs/log-inbox/dcn.md`, gates on the merge, visual GO by the chat.
**Files touched**: merge `326200186`: 216 files from the trunk side, `docs/log-inbox/dcn.md` resolved by union (trunk entries, then the branch's two); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: GO on the gates; the Step mode row accepted by Alfonso, not yet seen on 3001
**Notes**: 91/91 probes. Gates: typecheck 0, typecheck:scripts 0, build 0, check:docs 5/5, check:scripts, check:addonly PASS, hooks 990/990. Vitest 17508 = trunk 17495 + 13 (387 vs 374 on the branch's 5 files), 0 red at import; 2 load timeouts in dcnToEsm.test.ts (lines 434, 663), same on the trunk tip, 26/26 alone on both. Trunk moved to `49e69dbca` (docs only) during the lane; `4dd075fdb` merged.
**Prompt document name**: 2026-12-04 18:21

## 2026-12-04 — merge: dcn-step-model into alfonso-frontend-jjtl (P-2026-12-04-1849)
**Prompt**: `claude_2026-12-04_1849_prompt_merge_dcn-step-model.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-step-model` (C7, P-2026-12-01-0700, after the trunk-into P-2026-12-04-1821) into `alfonso-frontend-jjtl`, launched by chat C-2026-12-04-1527 on Alfonso's «ok alle raccomandazioni» of 18:17.
**Files touched**: merge `18fef8100`, branch side: the `simDcnStep` role and its read (`roleCatalog.ts`, `dcnRoles.ts`, `profileCodec.ts`, `dcnStep.ts`, `simBridge.ts`), the read-only Step mode row (`SimulationPanel.tsx`, `simulation-panel.scss`), tests, docs; union on `docs/log-inbox/dcn.md`.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: unknown. Gates on `18fef8100`: typecheck 0 errors; typecheck:scripts exit 0; vitest 17508 tests in 680 files, 2 failed, both `dcnToEsm.test.ts` timeouts already red on the trunk tip before the merge, file alone 26/26 (resolved by the chat 18:57); build, check:docs, check:agents, check:scripts, check:addonly green.
**Out-of-scope changes**: the Step mode row, accepted by Alfonso on 2026-12-04
**Layer Impact Report**: not-required
**Smoke visivo**: non eseguito: the Step mode row has not been seen on 3001 (the dcn-drone-run probe is blocked by the tips card, ticket on the branch)
**Notes**: Rollback tag `pre-dcn-step-model` on `49e69dbca`. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1849/result.json`. Ticket for the dcn front: the two `dcnToEsm.test.ts` tests run close to their 15 s timeout.
**Prompt document name**: 2026-12-04 18:49

## 2026-12-04 — feat: dcn_to_esm certified on the traffic-light crossing, S3 (P-2026-12-04-1820)
**Prompt**: `claude_2026-12-04_1820_prompt_dcn_crossing_certification_s3.md`: probe support for product machines (S2 ticket), reproducible walk digests, 100 crossing walks, exhaustive full product of the crossing (D6, no reduction), drone walks unchanged.
**Files touched**: `027378a44` frontend/scripts/probe/dcn-to-esm-probe.ts (`materialize` writes MachinePair pairs and parts); `cabfc343c` frontend/scripts/probe/dcn-oracle-probe.ts (`MODEL=crossing`, `CROSSING_FILE`, walk digests, memory in the full summary); this entry; the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Crossing full product exhausted: 24800 states, 208240 edges, 0 halting, 0 deadlocks, depth 32, 0 divergences, 1 slice, 44.1 s, rss 196 MB, certified. Walks: 100, 50000 steps, 0 halts, entries 13, 0 divergences. Drone 200 walks: both digests equal trunk. Digest gap: two recipes on one run, cause found. dcnToEsm.test.ts 2 timeouts at 15 s, 26/26 at 120 s. Gates green.
**Prompt document name**: 2026-12-04 18:20

**Commands** (from `frontend/`, the plan cache under `.agent-logs/` empty at the first run; it is keyed on the model, not the planner code):
- Crossing walks: `MODEL=crossing npx --no-install tsx scripts/probe/dcn-oracle-probe.ts` (seeds 1000..1099, <= 500 steps). Plan 8e6a33ce37a14747, 0 defects; bridge 3 machines (pairs 3, 2, 2), 16 states, 9 variables, 65 transitions. 50000 steps, 100 maxed, 0 halts, 0 deadlocks, 13 entries taken, 0 divergences, 24.0 s, rss 246 MB. walksDigest f113be1223aa75ab, summaryDigest ea0de57166f2f3c0.
- Crossing full: `MODEL=crossing ORACLE_PARTS=full ORACLE_FULL_FRESH=1 npx --no-install tsx scripts/probe/dcn-oracle-probe.ts`; `"stop":"exhausted"`, halts `{}`, seenDigest e449dddda1d99bcf; report `.agent-logs/dcn-oracle-report-crossing-full.json`. Depth 32 against the discovery's 33 (§5 measured the DCN side alone, its depth counted otherwise; not chased).
- Drone walks: `ORACLE_PARTS=walks npx --no-install tsx scripts/probe/dcn-oracle-probe.ts` (seeds 1000..1199, <= 500 steps). Plan 0dbc6d2a5038ac20, 53601 steps, 0 divergences; walksDigest d51de60da9205865, summaryDigest 71617e9f307026a3.
- Digests: walksDigest is sha256 of `JSON.stringify(report.walks)` with every `seconds` key dropped, 16 hex (S0/S1); summaryDigest is sha256 of the `MEAS walks` object without `seconds` (S2). Recomputed from S2's own `dcn-oracle-report-walks.json`: it gives d51de60d under the first recipe, 71617e9f under the second. S2's run did reproduce S1.

**Ticket** (crossing export): `dcn-crossing-fixture.ts` is a browser fixture with no node loader; the probe reads the crossing export `~/jjodel-demo-exports/dcn/dcn-crossing-objects.jjodel` (Nov 29) through the drone fixture's generic `loadDrone`. That file is not committed, unlike the drone's copy under `scripts/probe/fixtures/` (P-2026-12-04-1605): a paper reader cannot rerun the crossing from the repo alone. Copying it in is a small lane of its own.

## 2026-12-04 — merge: dcn-crossing-cert into alfonso-frontend-jjtl (P-2026-12-04-1911)
**Prompt**: `claude_2026-12-04_1911_prompt_merge_dcn-crossing-cert.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-crossing-cert` into `alfonso-frontend-jjtl`, rollback tag `pre-dcn-crossing-cert` on `387550170`. Supersedes P-2026-12-04-1851 (blocked: the trunk moved under it).
**Files touched**: merge `37bbad802` (S3 P-2026-12-04-1820: `dcn-to-esm-probe.ts` materializes `MachinePair`, `dcn-oracle-probe.ts` takes `MODEL=crossing` and prints both digests, log entry with the crossing certification); this commit: this entry and the Status of the two merge prompts.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `37bbad802`: typecheck 0; typecheck:scripts 0; vitest 17508 tests in 680 files, 2 red, the same two slow cases of `src/model/dcn/__tests__/dcnToEsm.test.ts` as in P-2026-12-04-1816 (load-only, rerun alone 26/26); `lane-run resolve` with that reason. build 0; check:docs, check:agents, check:scripts, check:addonly 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-12-01-2232, unattended: probes and docs only, no UI file
**Notes**: Closure written by hand: `lane-run go` refuses a direct merge whose gates were red even after `resolve`.
**Prompt document name**: 2026-12-04 19:11
