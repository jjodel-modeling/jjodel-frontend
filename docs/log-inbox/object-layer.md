# log-inbox — lane «object-layer»

Entries written by the object-layer lanes on their own branches (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by these lanes.

---


## 2026-12-04 — feat: object layer halts haltWhen, haltUnless and S5 in front end C (P-2026-12-04-1535)
**Prompt**: P-2026-12-04-1535: OL-Core A1 `haltWhen` and A2 `haltUnless` (R-OL-11) in types, flatten, print and the `.smv` back end under both step modes; S5, the halting places of R-SIM-149, in Petri front end C through A1; nuXmv parity; Phase 1 report then Phase 2 in cascade.
**Files touched**: `cc9fcf1b9` `olTypes.ts`, `olFlatten.ts`, `olToSmv.ts`, `olPrint.ts`, `fromCompiledNet.ts`, `__tests__/olHalts.test.ts` (new); `545ae4006` the discovery report (new); docs commit: `docs/decisions.md` R-OL-13..16, this inbox, the prompt's `Status:`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Six code files in one commit, all in the DOVE list (RC-11); `docs/decisions.md` added to the perimeter by the chat's GO for R-OL-13..16.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Gates: typecheck 0, build 0, vitest objectLayer 118/118, goldens byte-identical, oracle:smv left fixtures unchanged. nuXmv 2.2.0: `INVARSPEC !halted` false on turnstile with halting {unlocked}, counterexample replays on netStep halting at step 3; A1, A2 false in both modes. Bench 12/12. Commit subject shortened to pass the 72-char gate. A2 substitutes on text: `olExprToSmv.ts` is outside DOVE.
**Prompt document name**: 2026-12-04 15:35

## 2026-12-04 — merge: ol-halts into alfonso-frontend-jjtl (P-2026-12-04-1619)
**Prompt**: `claude_2026-12-04_1619_prompt_merge_ol-halts.md`, a direct merge by `lane-run merge --direct`, no session: `ol-halts` at `b0e38c0ab` into `alfonso-frontend-jjtl`, merge base `47410ea2c`, 5 commits on the branch side.
**Files touched**: merge `4f7c0e2ad`: 10 files from the branch side (`docs/decisions.md`, `docs/discovery/discovery_2026-12-04_object_layer_halts.md`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-04_1535_prompt_object_layer_halts.md`, `frontend/src/model/objectLayer/__tests__/olHalts.test.ts`, `frontend/src/model/objectLayer/fromCompiledNet.ts`, `frontend/src/model/objectLayer/olFlatten.ts`, `frontend/src/model/objectLayer/olPrint.ts`, and 2 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `4f7c0e2ad` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17420 tests in 675 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: object-layer module and docs only, no UI file; all gates green
**Notes**: Rollback tag `pre-ol-halts` on `550e1b854` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1619/result.json`.
**Prompt document name**: 2026-12-04 16:19

## 2026-12-04 — feat: object layer 3a, front end C for the DCN nucleus, ranged drone (P-2026-12-04-1605)
**Prompt**: P-2026-12-04-1605: front end C turning a compiled DCN run into an `OlProgram` under Interleave on the ranged drone, with nuXmv parity against `dcnNucleus` (reachable set on a reduced copy, counterexample replays), φ and ψ as properties
**Files touched**: `39b5fece0` discovery report (new); `ecbf24e1a` `fromDcnRun.ts` (new), `olTypes.ts`, `olFlatten.ts`, `olToSmv.ts`, `olPrint.ts`, `smvNames.ts`, `dcn-drone-ranged-fixture.ts`, fixture `.jjodel` (new), `__tests__/fromDcnRun.test.ts`, `fixtures/dcn/{droneDcn.ts,drone.smv,drone_reduced.smv}` (new); `0f4fe4f8a` `fromDcnRun.ts`, the two tests, `dcn-oracle.json` (new); docs: `docs/decisions.md` R-OL-17, R-OL-18, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Above five files (RC-11, listed above); `olTypes`, `olFlatten`, `olToSmv`, `olPrint` and `decisions.md` added by the chat at 16:20; `fromDcnRun.ts` also imports `jjel/` (`qualifyBareNames`, types), beyond the prompt's import rule.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: nuXmv 2.2.0, both drones: !halted false (unclassified, replayed), φ true, ψ false/false, replays match `coherenceHits`. Reduced: 49 728 states = BFS 26 992 + 22 736 halting, hash equal. Full: 2.89e6 states in 9 s, BFS not run. Gates: typecheck 0, build 0, vitest 16 files 331 tests. Bench in `0f4fe4f8a`: 17 mutants killed by rule tests, 2 in beforeAll, 1 equivalent.
**Prompt document name**: 2026-12-04 16:05

## 2026-12-04 — merge: ol-dcn-3a takes alfonso-frontend-jjtl (P-2026-12-04-1658)
**Prompt**: `claude_2026-12-04_1658_prompt_ol-dcn-3a_take_trunk.md`: RC-14, the trunk at `e9eb18b76` into `ol-dcn-3a` with one `--no-ff` merge before the branch's own merge into the trunk; merge base `b0e38c0ab`.
**Files touched**: merge `c5f936833`: 7 docs files from the trunk side (empty-tick discovery report, `docs/log-inbox/dcn.md`, `docs/log-inbox/object-layer.md`, 1550 and 1602 Status lines, 1619 and 1640 prompts), no code; this commit: this entry and the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `c5f936833`: typecheck 0, typecheck:scripts 0, vitest 677 files 17453 passed 3 skipped (trunk 675/17417 plus the branch's 2/36), hooks 990 (trunk's), build 0, check:docs 5/5, check:scripts PASS, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no UI file on the branch, no visual probe to rerun
**Notes**: Union: `docs/log-inbox/object-layer.md`, trunk's 1619 entry then the branch's 1605. First run blocked on five untracked `_tmp_dcn3a_*.ts` probes of P-2026-12-04-1605; the chat moved them to `~/.jjodel-lanes/P-2026-12-04-1605/scratch/`. 19 of 23 both-sides files byte-identical to both parents. check:docs now has 5 checks, prompt said 4.
**Prompt document name**: 2026-12-04 16:58

## 2026-12-04 — merge: ol-dcn-3a into alfonso-frontend-jjtl (P-2026-12-04-1729)
**Prompt**: `claude_2026-12-04_1729_prompt_merge_ol-dcn-3a.md`, a direct merge by `lane-run merge --direct`, no session: `ol-dcn-3a` at `b75a3791b` into `alfonso-frontend-jjtl`, merge base `e9eb18b76`, 12 commits on the branch side.
**Files touched**: merge `eff0b5f66`: 19 files from the branch side (`docs/decisions.md`, `docs/discovery/discovery_2026-12-04_object_layer_dcn_3a.md`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-04_1605_prompt_object_layer_dcn_3a.md`, `docs/prompts/claude_2026-12-04_1658_prompt_ol-dcn-3a_take_trunk.md`, `frontend/scripts/probe/dcn-drone-ranged-fixture.ts`, `frontend/scripts/probe/fixtures/dcn-drone-objects.jjodel`, `frontend/src/model/objectLayer/__tests__/fixtures/dcn/dcn-oracle.json`, and 11 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `eff0b5f66` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17464 tests in 678 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: object-layer module, probe fixture and docs only, no UI file; all gates green
**Notes**: Rollback tag `pre-ol-dcn-3a` on `4a83040b6` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1729/result.json`.
**Prompt document name**: 2026-12-04 17:29

## 2026-12-04 — feat: object layer slice 3b, redefinitions in DCN front end C (P-2026-12-04-1737)
**Prompt**: `claude_2026-12-04_1737_prompt_object_layer_dcn_3b.md`: lift the 3a redefinition refusal in `fromDcnRun.ts` under R-OL-10 (one operation per invocation, `pre` the OR of the contribution guards, each write gated by its guard, a double write of two active contributions halting through `haltWhen`) and prove nuXmv parity with `dcnNucleus` under Interleave on the bench model with `land`. Two-phase in session, continued after one context ceiling.
**Files touched**: `26b9037aa` `docs/discovery/discovery_2026-12-04_object_layer_dcn_3b.md`; `643242847` `frontend/src/model/objectLayer/fromDcnRun.ts`, `__tests__/fromDcnRun.test.ts`, `__tests__/fixtures/dcn/benchDcn.ts`; `595167628` `__tests__/fixtures/dcn/benchDcn.ts`, `bench.smv`, `bench_pre.smv`, `bench_double.smv`, `dcn-bench-oracle.json`, `__tests__/fromDcnRun.bench.test.ts`, `__tests__/fromDcnRun.bench.oracle.test.ts`; this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0; build exit 0; vitest `src/model/objectLayer` and `src/model/simulation/dcn` 18 files, 354 tests passed, 3a oracle rerun green, drone goldens and `dcn-oracle.json` byte-identical.
**Out-of-scope changes**: no. Ten files, above five (RC-11), all inside the declared perimeter, listed in Files touched; `smvNames.ts` not needed.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: nuXmv 2.2.0 reachable sets equal the nucleus BFS: bench 6392, pre 2208, double 6508. Witnesses replayed: both contributions in one step; static guard false with the redefinition alone; double write halting `double-assignment dji.speed` on the nucleus and through `haltWhen`. Mutation bench 9/9 killed on assertions; M3 survived the text tests at first (the printer folds `TRUE ? v : x`), killed by reading `op.body`. Detail in the commit body of `595167628`.
**Prompt document name**: 2026-12-04 17:37

## 2026-12-04 — merge: ol-dcn-3b into alfonso-frontend-jjtl (P-2026-12-04-1802)
**Prompt**: `claude_2026-12-04_1802_prompt_merge_ol-dcn-3b.md`, a direct merge by `lane-run merge --direct`, no session: `ol-dcn-3b` at `3e9e96a74` into `alfonso-frontend-jjtl`, merge base `24850c096`, 5 commits on the branch side.
**Files touched**: merge `7fd13e61a`: 12 files from the branch side (`docs/discovery/discovery_2026-12-04_object_layer_dcn_3b.md`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-04_1737_prompt_object_layer_dcn_3b.md`, `frontend/src/model/objectLayer/__tests__/fixtures/dcn/bench.smv`, `frontend/src/model/objectLayer/__tests__/fixtures/dcn/benchDcn.ts`, `frontend/src/model/objectLayer/__tests__/fixtures/dcn/bench_double.smv`, `frontend/src/model/objectLayer/__tests__/fixtures/dcn/bench_pre.smv`, `frontend/src/model/objectLayer/__tests__/fixtures/dcn/dcn-bench-oracle.json`, and 4 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `7fd13e61a` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17487 tests in 680 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: object-layer module and docs only, no UI file; all gates green
**Notes**: Rollback tag `pre-ol-dcn-3b` on `0910327b8` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1802/result.json`.
**Prompt document name**: 2026-12-04 18:02

## 2026-12-04 — ticket: 3a mutants caught only at load in fromDcnRun tests
**Ticket**: Slice 3a (P-2026-12-04-1605): two mutants of fromDcnRun.ts (wrong initial value, no written slot) are caught only because the test file fails at load, not by an assertion. Rewrite those tests so the mutation fails on an assertion, as 3b does for its rules.
**Priority**: low
**Found in**: P-2026-12-04-1605

## 2026-12-04 — ticket: Back end under Sync keeps the first writer on a double write
**Ticket**: Found by slice 3c (P-2026-12-04-1858, report docs/discovery/discovery_2026-12-04_object_layer_dcn_3c.md): under Sync, when two operations of one step write the same target, olToSmv.ts fires both and keeps the first writer value instead of treating the double write as a defect (R-OL-2: a target written twice is a defect). On the pipe fixture the nucleus halts double-assignment (60 states, 4 halting) while the Sync .smv reached 64 states and proved !halted. The DCN front end C now guards this with haltWhen; other front ends (A, B, Petri under Sync) still inherit the gap. Fix in the back end: emit a halt (or a well-formedness refusal) for same-target writers of one Sync step, with existing goldens byte-identical.
**Priority**: medium
**Found in**: P-2026-12-04-1858

## 2026-12-04 — feat: object layer slice 3c, the Sync step mode in the DCN front end C
**Prompt**: `claude_2026-12-04_1858_prompt_object_layer_dcn_3c.md`: front end C (`fromDcnRun.ts`) emits the step mode the model declares (`m.policy`, R-DCN-63) and proves nuXmv parity with `dcnNucleus` under Sync; two-phase, the four recommended answers of the 3c report adopted by the chat (19:11), across two sessions (context ceiling).
**Files touched**: `8a5ad269b` report `docs/discovery/discovery_2026-12-04_object_layer_dcn_3c.md`; `0c2b68374` `frontend/src/model/objectLayer/fromDcnRun.ts`, `__tests__/fixtures/dcn/pipeDcn.ts`; `a464f289d` `__tests__/fromDcnRun.sync.test.ts`, `__tests__/fromDcnRun.pipe.oracle.test.ts`, `__tests__/fixtures/dcn/pipe.smv`, `__tests__/fixtures/dcn/dcn-pipe-oracle.json`, `pipeDcn.ts`; this commit: `docs/decisions.md` (R-OL-19), this entry, the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0; build exit 0; vitest `src/model/objectLayer` `src/model/simulation/dcn` 20 files, 374 tests passed; drone, bench and Petri goldens and oracles byte-identical.
**Out-of-scope changes**: no. Ten files, above five: all in the declared scope (object-layer front end, its tests and fixtures) or docs the protocol and the chat asked for (report, R-OL-19, inbox, Status), listed above.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: nuXmv 2.2.0 on the pipe under Sync: 64 reachable = nucleus 60 + 4 halting, equal by hash; !halted, φ, ψ, obligation shift2/cap and the Sync witness false, all replayed on the nucleus; witness true under Interleave. First run of the Sync path of the oracle. Mutation bench M1..M7 killed on assertions: commit body of `a464f289d`. Back end keeps the first writer under Sync for a double write: R-OL-19, back-end ticket #1111.
**Prompt document name**: 2026-12-04 18:58

## 2026-12-04 — merge: ol-dcn-3c into alfonso-frontend-jjtl (P-2026-12-04-1926)
**Prompt**: `claude_2026-12-04_1926_prompt_merge_ol-dcn-3c.md`, a direct merge by `lane-run merge --direct`, no session: `ol-dcn-3c` (slice 3c, P-2026-12-04-1858) into `alfonso-frontend-jjtl`.
**Files touched**: merge `3374a01fe`, branch side: `frontend/src/model/objectLayer/fromDcnRun.ts` (step mode from the model, Sync double-write `haltWhen`), the pipe fixture, `pipe.smv`, `fromDcnRun.sync.test.ts`, `fromDcnRun.pipe.oracle.test.ts`, `dcn-pipe-oracle.json`, the 3c discovery, R-OL-19 in `docs/decisions.md`, the 3c log entry and prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `3374a01fe`: typecheck 0 errors; typecheck:scripts exit 0; vitest 17521 tests in 682 files, 2 failed, both `dcnToEsm.test.ts` timeouts already red on the trunk tip before the merge, file alone 26/26 (resolved by the chat 19:34); build, check:docs, check:agents, check:scripts, check:addonly green.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: object-layer module and docs only, no UI file
**Notes**: Rollback tag `pre-ol-dcn-3c` on `c637b771b`. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1926/result.json`. Back-end ticket #1111 (double write under Sync).
**Prompt document name**: 2026-12-04 19:26

## 2026-12-05 — feat: OL-Core unconstrained initial values and terminatedWhen (P-2026-12-05-0228)
**Prompt**: P-2026-12-05-0228: R-OL-20, a state attribute without an initial value starts unconstrained (no `no-initial` defect, no `INIT` conjunct), and R-OL-21, `OlProgram.terminatedWhen` printed as `DEFINE terminated`; goldens and oracles byte-identical; nuXmv evidence; Phase 1 report then Phase 2 in cascade.
**Files touched**: `df7b0cf95` discovery report (new); `6c731f469` `olTypes.ts`, `olFlatten.ts`, `olToSmv.ts`, `olPrint.ts`, `__tests__/olInitialTerminated.test.ts` (new); docs commit: this inbox, the prompt's `Status:`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Gates: typecheck 0, build 0, vitest objectLayer 206/206, no fixture touched. nuXmv 2.2.0, both modes: free c_n takes 0..3 in one-state traces; INVARSPEC !terminated refuted at c_n = 3. Bench 9/9. R-OL-23 puts #1111 first; Alfonso suspended the ordering 02:07, C-2026-12-05-0140 scheduled this. Prompt subject 105 chars, shortened for the 72-char gate. `OlStateVar.initial` required to optional, asked by the prompt (rule 11).
**Prompt document name**: 2026-12-05 02:28

## 2026-12-05 — feat: operational semantics rules compiled to OL-Core, Tiny gcd (P-2026-12-05-0215)
**Prompt**: `claude_2026-12-05_0215_prompt_operational_semantics_rules.md`: memo and pure module for a small-step meta-language (attributes, eval, guarded rules) compiled to `OlProgram`, Tiny `gcd` as acceptance with nuXmv oracles.
**Files touched**: report `648a53386`; memo `db17ea893`, amended in this commit; code `334268772`, 18 new files under `frontend/src/model/opsem/` (opsemTypes, opsemParse, opsemModel, opsemCheck, opsemCompile, opsemSmv, five test files, seven Tiny fixtures); R-OPS-1..12 in `docs/decisions.md`; this inbox; Status of the prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0; build exit 0; vitest `src/model/opsem` `src/model/objectLayer` `src/codegen/textual` 59 files, 1732 passed, 3 skipped; no existing file outside `docs/` touched.
**Out-of-scope changes**: no. 18 code files and four docs, above five: all in the declared scope (new module folder, memo, R-OPS, inbox, Status), listed above.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: nuXmv 2.2.0: gcd 16 reachable, nucleus hash equal, LTL true; free 1504, false, counterexample replayed; overflow halts. Mutation bench 47/47 killed, table in `334268772`, whose body wrongly lists opsemModel among the mutated files (only opsemCheck, opsemCompile, opsemSmv). Names now id-based (A3), memo amended. Memo §7 model of D1..D5 refused by nuXmv verbatim: memo §12.
**Prompt document name**: 2026-12-05 02:15

## 2026-12-05 — fix: opsem free initials through R-OL-20, OPS-9 placeholder removed (P-2026-12-05-0326)
**Prompt**: `claude_2026-12-05_0326_prompt_opsem_free_initials.md`: clear the trunk TS2345 at `tiny.oracle.test.ts:148` left by the R-OL-20 and opsem merges, remove the OPS-9 placeholder and `dropFreeInitials`, use `terminatedWhen` for `pc = done`, keep every oracle green, one line on OPS-9 in the memo.
**Files touched**: code `a7d7e7853`: `opsemCompile.ts`, `opsemSmv.ts`, `__tests__/opsemCompile.test.ts`, `__tests__/tiny.oracle.test.ts`, `__tests__/fixtures/tiny/opsem-oracle.json`; docs: the memo OPS-9 line, the prompt's `Status:`, this inbox.
**Outcome**: ✅ completed
**Corregge**: 2026-12-05 03:15
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: yes. Eight files, above five, all in DOVE (opsem module and tests, memo, inbox, Status): listed above.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Gates: typecheck exit 0 (whole project), build exit 0, vitest opsem+objectLayer 18 files 271 passed. nuXmv 2.2.0 oracle rewritten: only three .smv sha256 changed (the new DEFINE terminated); gcd 16 true, free 1504 false with counterexample replayed, overflow halts, all unchanged. Causa (c): the 0315 merge was not typechecked against R-OL-20. check:docs and three vitest reds (NAV2, two R-DCN-72) pre-existing on the tip per the prompt, not run here.
**Prompt document name**: 2026-12-05 03:26

## 2026-12-05 — feat: the OL nucleus, a SimNucleus over OlFlatProgram (P-2026-12-05-0253)
**Prompt**: P-2026-12-05-0253 (R-OL-22, lane L1): `olNucleus`, a pure `SimNucleus` running the step `olToSmv` prints (Interleave/Sync, domain halt, haltWhen/haltUnless, idle, terminatedWhen, σ0 from initial or a chooser), a placeless `CompiledNet` with ids `ol:<object>.<operation>`; the `smvOracle` helper `olStep` routed through it; Phase 1 report then Phase 2.
**Files touched**: `0ef3fb7cc` discovery report (new); `e8eff90e1` `olNucleus.ts` (new), `__tests__/olNucleus.test.ts` (new), `__tests__/smvOracle.test.ts`, `simulation/netTypes.ts`, `editor-v2/sim/simBridge.ts`; docs commit: this inbox, the prompt's `Status:`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Out of scope: one `case 'ol-halt'` line in `simBridge.ts` haltMessage (exhaustive switch), GO in chat 03:04. Gates: typecheck 0, build 0, vitest 82 files 2267 tests. smvOracle 22/22 on the nucleus; DCN pipe and bench x3 reachable sets equal nuXmv hashes; reduced drone not run. Bench 15/15 in the commit body. check:docs red on the tip from pre-existing log debt, not fixed.
**Prompt document name**: 2026-12-05 02:53

## 2026-12-10 — docs: discovery, read-only Fragments and Model views of JjSem (P-2026-12-10-1900)
**Prompt**: `claude_2026-12-10_1900_prompt_jjsem_fragments_view_discovery.md`, Phase 1 read-only: Montages-style Fragments and Model views of a JjSem semantics; data, symbolic fragments, renderer, live run, placement after 1730, first slice.
**Files touched**: `4921a3bbc`: `docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md` (new), Status flip of the prompt; this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Read only, nothing executed. Findings: entry/next values lost in a private memo; no span ends, a binary guard's at is its operator; navigator opens Semantics in the model-less LanguageTextTab. Recommended: Model view on gcd2 first, SVG + dagre (existing dep), selector inside SemanticsEditor. Eight questions in report §10. Report and Status flip in one docs commit as the prompt asked; this inbox entry in its own.
**Prompt document name**: 2026-12-10 19:00

## 2026-12-10 — feat: Model view of a JjSem semantics, slice 1 (P-2026-12-10-2045)
**Prompt**: `claude_2026-12-10_2045_prompt_jjsem_model_view.md`: read-only Model view of a JjSem semantics on one M1 model (Tiny `gcd2`), R-OPS-13..20; Fragments out of scope.
**Files touched**: `3e230db05`: `opsemTypes.ts`, `opsemParse.ts`, `opsemCompile.ts`, `opsemGraph.ts` (new), `__tests__/opsemGraph.test.ts` (new), `OpsemGraphView.tsx` + `.scss` (new), `TextualTab.tsx`. Docs commit: 4 crops `docs/discovery/crops/jjsem_model_view_*.png`, Status flip of the prompt; this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: 8 code files, all named in the prompt's DOVE. gcd2 hides three dashed edges (w→done, a1→w, a2→w), not four as the discovery said. Probe found the SVG at natural size clipped in its pane: now fitted (viewBox meet, max natural size); at the probe's 710 px tab it scales to ~0.4, labels small. Gates: typecheck 0, build 0, dagre not added to the main chunk; tests 1672 green, 9 load timeouts green on rerun (55/55). Mutation bench in the commit message.
**Prompt document name**: 2026-12-10 20:45

## 2026-12-10 — fix: Model view takes the editor column, fit, zoom, pan (P-2026-12-10-2045)
**Prompt**: Visual fix before merge on P-2026-12-10-2045: the Model view graph was too small to read; give it the editor column, fit to the height with a minimum scale of 1, wheel zoom and drag pan, store on the right; replace the four crops.
**Files touched**: `79b906573`: `OpsemGraphView.tsx`, `OpsemGraphView.scss`, `TextualTab.tsx`. Docs commit: the 4 crops `docs/discovery/crops/jjsem_model_view_*.png` replaced; this entry.
**Outcome**: ✅ completed
**Corregge**: 2026-12-10 20:45
**Causa**: (d)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Fit is the height fit capped by the width fit, never below 1: the pure height fit gave 1.71 at a 548 px canvas and left done and block #2 out of sight. Probe: scale 1, rule labels 11 px on screen, zoom, pan, Fit and all earlier checks pass. Gates: typecheck 0, build 0; tests 1675 green, 6 load timeouts (cascade, ebnfDelta, lowerBound) green alone. Supersedes the first entry's note on the 0.4 scale.
**Prompt document name**: 2026-12-10 20:45

## 2026-12-11 — fix: Model view edge labels, double negation dropped (P-2026-12-10-2350)
**Prompt**: `claude_2026-12-10_2350_prompt_jjsem_model_labels.md`: three label defects of the Model view on gcd2 (cut at the left, over the return edge, over its own edge), measured before and after; R-OPS-21, the residue drops double negation.
**Files touched**: `3b645b8f4`: `opsemGraph.ts`, `__tests__/opsemGraph.test.ts`, `OpsemGraphView.tsx`, `OpsemGraphView.scss`. Docs commit: `discovery_2026-12-10_jjsem_model_labels.md`, R-OPS-21 in `decisions.md`, the Status flip, 6 crops `jjsem_model_labels_*.png`; this entry.
**Outcome**: ✅ completed
**Corregge**: 2026-12-10 20:45
**Causa**: (d)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: H1 falsified (6.6 px glyphs, 7 reserved); defect 1 was Fit's floor of 1 centring a 584 px graph, now width-capped (0.73 at the 600 px column, discovery Q1). H2 holds, H3 in part. Probe ALL GREEN at 548 and 452 px. Gates: typecheck 0, build 0; tests 1683 green, 2 red in ebnfInverse seed 133, red on the trunk tip too (ticket below). Log in the inbox, not in claude-code-log.md (log-entry skill).
**Prompt document name**: 2026-12-10 23:50

## 2026-12-11 — ticket: ebnfInverse seed 133 red on the trunk tip
**Ticket**: `src/codegen/textual/__tests__/ebnfInverse.test.ts` fails `A1 on 200 seeds` and `A2 on 200 seeds` on seed 133. It is deterministic: red alone and red on the trunk tip `4f2a848a0` (measured in `~/jjodel-release`, clean tree). It is not in the list of known trunk reds of P-2026-12-10-2350.
**Priority**: medium
**Found in**: P-2026-12-10-2350

## 2026-12-11 — ticket: Spans on attr declarations, so a Fragments dashed edge can point to its equation
**Ticket**: `attr` declarations of a JjSem text carry no source span (R-OPS-20 added spans to rule declarations and guards only), so in the Fragments view a dashed edge names its attribute and, in the tooltip, the equation arm it comes from, but cannot point to that equation in the text or light it on hover as the mockup does (R-OPS-24). Fix: optional start and end offsets on `attr` declarations and their equations in `opsemTypes.ts` and `opsemParse.ts` (additive, as R-OPS-20), then the hover link in `OpsemFragmentsView`.
**Priority**: low
**Found in**: P-2026-12-10-2351

## 2026-12-11 — feat: JjSem Fragments view, slice 2 (P-2026-12-10-2351)
**Prompt**: `claude_2026-12-10_2351_prompt_jjsem_fragments_view.md`: one control-flow fragment per statement class of a JjSem semantics, from the text and the metamodel alone, composed and cross-checked against `opsemGraph` (R-OPS-13); the Fragments view in `SemanticsEditor`; R-OPS-22..24.
**Files touched**: `755f2d62f`: `opsemFragments.ts`, `__tests__/opsemFragments.test.ts`. `02f7f2278`: `OpsemGraphView.tsx`, `OpsemGraphView.scss`, `TextualTab.tsx` (`SemanticsEditor` only). Docs commit: R-OPS-22..24 in `decisions.md`, the Status flip, 8 crops `jjsem_fragments_view_*.png`, this entry and its ticket.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Table matched. Model view unchanged (7 nodes, 8 solid, 3 dashed, same labels). Dagre was already in the main chunk via megamodelLayout.ts (3c8a9ca0b); Fragments code only in the lazy chunk. Monaco mark kept, but the editor is hidden under Fragments as under Model. Gates: typecheck 0, build 0; opsem green; textual reds: ebnfInverse seed 133 and 5 load timeouts (load ~41) in cascade, ebnfDelta, lowerBound. Two context ceilings.
**Prompt document name**: 2026-12-10 23:51

## 2026-12-12 — discovery: the fragment form of JjSem and its editing (P-2026-12-12-0036)
**Prompt**: `claude_2026-12-12_0036_prompt_jjsem_fragment_form_discovery.md`: read-only discovery of a Montages-style fragment form of JjSem (sugar over rule/attr), its desugaring, lists, named exits, the evaluation node, editing as text patches, sharing, code plan, questions
**Files touched**: `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` (`aaa240b64`, `66e307b31`, `c8a5f01ea`, `e2cfbc865`, `ee4cc1a50`, `3043c53d7`, `ffd3dda4d`, `9959ed479`, final commit with §0); this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Tiny in five fragments desugars to core that compiles to the same OlProgram as tiny2.opsem on gcd2, gcd2_free and an inline model (scratch test, 9 passed, deleted). General case needs owner equations. Nine slices, S2 the gate; no critical zone. Twelve questions in report §10. Session continued once after the context ceiling.
**Prompt document name**: 2026-12-12 00:36

## 2026-12-12 — feat: JjSem fragment form, slice S1, the parser reads it (P-2026-12-12-0125)
**Prompt**: `claude_2026-12-12_0125_prompt_jjsem_fragment_parse.md`: slice S1 of the fragment form, types and parser with spans, tests and mutations, R-OPS rows for the twelve answers of the discovery §10.2
**Files touched**: `opsemTypes.ts`, `opsemParse.ts`, `__tests__/opsemParse.test.ts` (`928ae41ae`); `docs/decisions.md` (`783e7ca07`); this inbox; Status line of the prompt. Six files, all declared by the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Tiny §2.3 parses with no issue; opsem 123 tests, registry 85, typecheck 0. Fixtures hash to the pre-change parse. Mutations killed: structural check (3 tests), branch swap (2), span shift (1). Short `start C p` built. New keywords in OPSEM_FRAGMENT_KEYWORDS, not OPSEM_KEYWORDS, so Monaco is unchanged until S7. R-OPS-25..36; R-OPS-30 amends ratified R-OPS-14/17 and waits for Alfonso (RC-26).
**Prompt document name**: 2026-12-12 01:25

## 2026-12-12 — feat: JjSem fragment form, slice S2, desugar Tiny, the gate holds (P-2026-12-12-0200)
**Prompt**: `claude_2026-12-12_0200_prompt_jjsem_fragment_desugar.md`: slice S2, the desugarer between parse and check; Tiny in fragments must compile to the OlProgram of tiny2.opsem; tests, oracle on the fragment text, three mutations
**Files touched**: `opsemDesugar.ts` (new), `opsemCompile.ts`, `__tests__/opsemDesugar.test.ts` (new), `__tests__/fixtures/tiny2/tiny2.frag.opsem` (new) (`cf9dd0971`); `__tests__/tiny2.oracle.test.ts` (`491a053f7`); this inbox; Status line of the prompt. Seven files
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Seven files above five (RC-11); the fixture is in `__tests__/fixtures/tiny2/`, where tiny2 lives, since the prompt's `model/opsem/fixtures/tiny2/` does not exist; the hook rides in the desugarer's commit, its tests compile through it
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Gate holds on gcd2, gcd2_free, inline: deeply equal programs, comments minus the rule line, equal dyn. opsem 146 tests, 6 consumer files 71, typecheck 0, nuXmv ran. Mutations (loop-back, branch swap, reverse rules) each killed by the gate on all three models. Two single slots wired alike share one owner arm (If); wired differently is diagnosed as S6. No origin map yet: lintOpsem returns the parsed spec, S3/S4 will need one.
**Prompt document name**: 2026-12-12 02:00

## 2026-12-12 — feat: JjSem fragment form, slice S3, the Fragments model reads the form (P-2026-12-12-1050)
**Prompt**: `claude_2026-12-12_1050_prompt_jjsem_fragment_read.md`: slice S3, the desugarer's origin map; `opsemFragments` reads written fragments, derives the rest; cross-check and equality with tiny2.opsem; mixed text; three mutations
**Files touched**: `opsemDesugar.ts`, `__tests__/opsemDesugar.test.ts` (`09d9a3963`); `opsemFragments.ts`, `__tests__/opsemFragments.test.ts` (`7e304bb41`); this inbox; Status line of the prompt. Six files
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Six files above five (RC-11), all named by the prompt; one S2 assertion in `opsemDesugar.test.ts` (no-fragment result shape) now carries the empty origin maps
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Cross-check holds on gcd2, gcd2_free, inline; same composition as tiny2.opsem (next read as final, equal residues). Mixed text (Assign by hand) read class by class. opsem 165 tests, ui 21, typecheck 0. Mutations killed: loop-back dropped (8), branches swapped (9), wiring as step (11). `opsemTypes.ts` untouched. The React view still runs `checkOpsem` on the parsed spec, which rejects a fragment text (`no attribute 'initial'`): it shows the check error, no crash; for S4.
**Prompt document name**: 2026-12-12 10:50

## 2026-12-12 — feat: JjSem fragment form, slice S4, the views draw the form (P-2026-12-12-1110)
**Prompt**: `claude_2026-12-12_1110_prompt_jjsem_fragment_draw.md`: slice S4, a fragment text renders (desugar first); Model view drops the generated `initial`; UML dot and bull's eye replace I/T; a written test is a pill with arcs `true`/`false`
**Files touched**: `opsemGraph.ts`, `opsemGraph.test.ts`, `opsemFragments.test.ts` (`a218e7a94`); `OpsemGraphView.tsx`, `OpsemGraphView.scss`, new `opsemFragLayout.ts` and its test (`7d5da1738`); seven crops (`3f7a98980`); this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Seven code files above five (RC-11); beyond the list: `opsemFragments.test.ts` (the S3 cross-check made strict lives there), `opsemFragLayout.ts` and its test (pure helper the prompt anticipated)
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Probe ALL GREEN on both texts at panels 1460 and 990: five cards, one dot each, bull's eye on every final, no I/T, While and If one pill + unarrowed line + arcs true/false, no label crossed or outside card, pill never current over 4 steps of gcd2; Model view 7 positions, 8 solid, 3 dashed, no self-loop. tiny2.opsem keeps guarded edges. Gates: typecheck 0, opsem+ui 197 tests. Unsupported fragment: card with one line, no svg.
**Prompt document name**: 2026-12-12 11:10

## 2026-12-12 — feat: JjSem fragment form, slice S5, named exits (P-2026-12-12-1205)
**Prompt**: `claude_2026-12-12_1205_prompt_jjsem_fragment_exits.md`: slice S5, named exits in fragments (raising, catch, implicit pass-through), the escape warning, the name errors, the program check of uncaught exits hooked in `compileOpsem`; tiny3 fixtures and the equality gate
**Files touched**: five tiny3 fixtures and `opsemDesugar.test.ts` (`0e0bf7bba`); `opsemDesugar.ts`, `opsemDesugar.test.ts` (`9c9047f4d`, `0d9bd7821`); `opsemDesugar.ts`, `opsemCompile.ts`, `opsemDesugar.test.ts` (`9ddbabf29`); this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Eight code files above five (RC-11), all in the prompt's list; none beyond it
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Gate green: tiny3.frag.opsem = tiny3.opsem on loop3 and gcd2; S2 gate untouched. Codes: exit-not-raised, exit-unknown, exit-unused, exit-name, exit-escape (warning), exit-uncaught. opsem 167 -> 187 tests, typecheck 0. Mutations killed: pass-through dropped (9), break catch swapped (6), program check skipped (2). Escape path is BFS-shortest: `through Program` on tiny3. Model view may draw break/continue as dashed statics (read, not measured).
**Prompt document name**: 2026-12-12 12:05

## 2026-12-12 — feat: JjSem fragment form, slice S5b, the Model view reads the origin map (P-2026-12-12-1241)
**Prompt**: `claude_2026-12-12_1241_prompt_jjsem_fragment_origin.md`: slice S5b, Model view edges of a fragment text get the item span, the guard as written and its span from the origin map; generated exit attributes are no dashed edges
**Files touched**: `opsemGraph.ts`, `__tests__/opsemGraph.test.ts` (`96ff934b7`); `OpsemGraphView.tsx` (`be2ee703f`); this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: statics on loop3 held break:9, continue:9 (18 links, 15 drawn); now none. Optional 4th param `sugar` {origin, exits}. Test edges take the branch span. Mixed text: hand-written rule looked up by core number less earlier generated rules (before, it got no span). Focus: span or guardSpan. opsem+ui 216 -> 227, typecheck 0. Mutations killed: origin ignored (6), false guard (3), exits kept (1). Probe @1700 ALL GREEN.
**Prompt document name**: 2026-12-12 12:41

## 2026-12-12 — feat: JjSem slice S6a, owner equations in the core (P-2026-12-12-1305)
**Prompt**: `claude_2026-12-12_1305_prompt_jjsem_owner_equations.md`: slice S6a, `attr NAME(CLASS x . feature [child])` parsed, checked and compiled; an owner equation matching the place of an object wins over its class equations; statics follow; gate tiny2.owner.opsem = tiny2.opsem
**Files touched**: `opsemTypes.ts`, `opsemParse.ts`, `__tests__/opsemParse.test.ts` (`f1d461e7f`); `opsemCheck.ts`, `__tests__/opsemCheck.test.ts` (`059ff205d`); `opsemCompile.ts`, `__tests__/opsemCompile.test.ts`, `fixtures/tiny2/tiny2.owner.opsem` (`dff1678f9`, `15e56b141`); `docs/decisions.md` R-OPS-37; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no (eight code files, above five: all in DOVE)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: opsem 197 -> 214, typecheck 0. New checker code `not-containment`. Mutations: class equations first (3 red: precedence, specificity, self-call), child bound to owner (3 red: inline gate, list slot, self-call), feature ignored survived the first suite (Tiny's If wires then and else alike) and is killed by the added test «the feature matters» (`15e56b141`). `final` is reserved in text (R-OPS-30), so the parser test uses `last`.
**Prompt document name**: 2026-12-12 13:05

## 2026-12-12 — feat: JjSem slice S6b, the fragment form uses owner equations (P-2026-12-12-1328)
**Prompt**: `claude_2026-12-12_1328_prompt_jjsem_fragment_owner.md`: slice S6b, a fragment whose slots are wired apart (For, exits caught on one slot) desugars to owner equations; the Fragments model reads and chases owner equations; gate tiny4.frag.opsem = tiny4.opsem on for4, loop3, gcd2
**Files touched**: `fixtures/tiny4/{tiny4.ebnf,tiny4.frag.opsem,tiny4.opsem,for4.tiny}`, `__tests__/opsemDesugar.test.ts` (`ba2eac304`); `opsemDesugar.ts` (`791857634`, `8fdcc1830`); `opsemFragments.ts`, `__tests__/opsemFragments.test.ts` (`358ac2c90`); this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no (eight code files, above five: all in DOVE)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: opsem+ui 244 -> 272, typecheck 0. opsemArmKey gets an optional 4th param `slot` (key `final For . body`). tiny4.opsem derives For with ghosts of entry only: entry(For f) differs from entry(Stmt s) (R-OPS-23). tiny4.ebnf: three features in one bracket group lose the `)`, so one per group. Mutations killed: body final to for (5 red), break catch dropped (11 red), class equations first in Fragments (2 red). No decision row. Context ceiling crossed once, resumed from handoff.
**Prompt document name**: 2026-12-12 13:28

## 2026-12-12 — feat: JjSem fragment form, slice S7, Monaco tokens and span ranges (P-2026-12-12-1410)
**Prompt**: `claude_2026-12-12_1410_prompt_jjsem_fragment_monaco.md`: slice S7, the Semantics editor colours the fragment form (five keywords, `{ }` brackets, `/` operator) and a lint finding with a span is a marker on that span
**Files touched**: `opsemMonaco.ts`, `__tests__/semanticsLint.test.ts` (`1b5244a97` ranges, `0b3381716` tokens); this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: fallito (one probe check: `{` and `(` share token class mtk11 but differ in Monaco's bracket-pair depth class; the other checks pass)
**Notes**: opsem+ui+lint 281 -> 290, typecheck 0. Monaco tokenizer does not run under vitest: an in-test Monarch runner. Mutations: span ignored 3 red, end inclusive 4 red, final dropped 2 red (+ { }, /, pair, comment order, \r trim, 1 each). `test`/`raises`: reserved as binder and name, usable after a dot; the Monarch colours them keyword there too. Probe @1700: fragment=control mtk18, w mtk14, 0 errors; broken line 31, one error at 31:22-28. opsemTypes untouched. No decision row.
**Prompt document name**: 2026-12-12 14:10

## 2026-12-12 — feat: JjSem fragment form, slice S8a, edits as text patches (P-2026-12-12-1438)
**Prompt**: `claude_2026-12-12_1438_prompt_jjsem_fragment_patch.md`: slice S8a, a pure module that turns the eleven edits of a fragment card (report §7.2) into replacements on the semantics text, from spans only; no UI
**Files touched**: `opsemTypes.ts` (one comment, `fe1f4f892`); new `opsemPatch.ts` and `__tests__/opsemPatch.test.ts` (`d353912e4` ops 1-6, `d19c5af74` ops 7-11); this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: No span missing, parser untouched. opsem 242 -> 285, typecheck 0. Parts checked by parsing them in a one-line probe fragment. One-line fragment: insert after the last item behind ` ; `. Mutations: guard end -1 red on 2 op-5 tests; whole-line delete with a comment red on the trailing-comment test; insert without newline red on 7 insertion tests. To-test drops the step's guard and effects (S8b choice). No decision row.
**Prompt document name**: 2026-12-12 14:38

## 2026-12-12 — feat: JjSem fragment form, slice S5c, exit points in the Fragments view (P-2026-12-12-1816)
**Prompt**: `claude_2026-12-12_1816_prompt_jjsem_fragment_exit_points.md`: the Fragments model reads raised and caught named exits, the composition resolves them through owners, the view draws UML exit points; rows R-OPS-38/39
**Files touched**: `bd2e5c321` `opsemFragments.ts` + test; `b983eac7a` `opsemFragLayout.ts` + test, `OpsemGraphView.tsx`, `.scss`; `e5d6ffcec` `docs/decisions.md`; `d8b32fba6` four crops; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Seven listed files, above five, none outside the list. Card exit point is a layout node, slot exit point a mark at the arc start. opsem+ui 315 -> 331, typecheck 0. Mutations: catch as final link 4 red; pass-through dropped 3 red; card point with position class 1 red (fragNodeClass test). Probe tiny3 @1460/990 panel: 7 cards, Break/Continue 1 point + 1 arc, While 2 slot points on w.body, labels clear, no point current over 9 steps of loop3; tiny2 S4 counts, no point.
**Prompt document name**: 2026-12-12 18:16

## 2026-12-12 — feat: JjSem fragment form, slice S6c, a hand-written owner (P-2026-12-12-1907)
**Prompt**: `claude_2026-12-12_1907_prompt_jjsem_hand_owner.md`: `final` heads an owner equation; a hand-written owner of fragment-style children wires its slots by owner equations; checks owner-unwired and one style per class; row R-OPS-40
**Files touched**: `bc60be534` `opsemParse.ts` + test; `a6eceb7f8` `opsemDesugar.ts` + test; `0272e797d` `opsemFragments.ts` + test; `docs/decisions.md`; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Nine files, above five, all listed (opsemFragments.ts as allowed: compose drew a derived owner's exit equations as model links). exit-escape now warns once per class an exit escapes at. opsem+ui 331 -> 351, typecheck 0. Mutations: final as class eq red on the parse refusal test; unwired check off red on 2 owner-unwired tests; exit-name on owner eqs red on 7 (gates, F1, fragments). Gap: a hand-written list owner cannot wire an empty list (no block owner eq).
**Prompt document name**: 2026-12-12 19:07

## 2026-12-12 — discovery: JjSem fragment editing on its card, slice S8b Phase 1 (P-2026-12-12-1949)
**Prompt**: `claude_2026-12-12_1949_prompt_jjsem_fragment_editing_discovery.md`: read-only discovery of how the Fragments card becomes an editor through text patches of `opsemPatch.ts`: mounting, one undo step, gesture anchors, gesture table, open points, slices, questions
**Files touched**: `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md` (af95fd6f4, 58f638c5b, 5f2e5ebcf, 14a90fd68, 57e05ecec, 6b44654e9, 3d2b15215); this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Q2 read only, no spike (Monaco does not run under vitest). Cmd+Z on the view runs the app undo (Navbar.tsx capture), so the card needs Undo/Redo buttons. Fragments view has no pan/zoom/drag; dashed links carry no span; any lint error blanks the whole view. Slices S8b-1..S8b-5, none in the critical zone. Seven questions with Recommended in report section 7.2. Session crossed one context ceiling (handoff).
**Prompt document name**: 2026-12-12 19:49

## 2026-12-12 — feat: JjSem fragment form slice S8b-1, addresses and patches for the card editor (P-2026-12-12-2014)
**Prompt**: `claude_2026-12-12_2014_prompt_jjsem_fragment_edit_1.md`: pure slice of S8b Phase 2: span on links of written fragments, address/target/candidate/selectable helpers, selection after a patch, `opsemPatchCompose` and step-to-test, operation 12 `opsemPatchAddInitial`, per-card error gate as a function not yet used by the view, row R-OPS-41
**Files touched**: `opsemFragments.ts` + test (8ee034593); `opsemFragLayout.ts` + test (e09d48924, a90076cf9); `opsemPatch.ts` + test (08a25216a); `docs/decisions.md` R-OPS-41; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Seven files of the prompt, above five, all listed. opsem+ui 351 -> 390, typecheck 0. Core check errors on generated rules carry no span, only line/col inside the item; desugarer errors carry span. Mutations: false branch as true red on 4 address tests; compose last step only red on 2 compose tests; error in fragment to view red on 2 gate tests. Session crossed one context ceiling (handoff).
**Prompt document name**: 2026-12-12 20:14

**Ticket** (S8b-2): every control slot must be wired (`fragment-unwired`), so a fragment just added by operation 11 is in error and, under the per-card gate, read-only: the add-fragment then add-step flow on the card is blocked. Recommended: keep a card whose only errors are `fragment-unwired` editable.

## 2026-12-12 — feat: JjSem fragment form, slice S8b-2, the card applies a patch (P-2026-12-12-2052)
**Prompt**: `claude_2026-12-12_2052_prompt_jjsem_fragment_edit_2.md`: apply path in `SemanticsEditor` as one undo step, lint at once, edit bar with Delete/Undo/Redo, selection, per-card error gate switched on, run lock, reveal to Text
**Files touched**: `95ca19ba2` `opsemMonaco.ts`, `semanticsLint.test.ts`; `7ef30c1ff` `opsemFragLayout.ts` + test, `opsemFragments.ts`; `312aaf51a` `OpsemGraphView.tsx`, `.scss`; `7aa371f64` `TextualTab.tsx`; `b30b3142e` four crops; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Eight code files, above five: the seven listed plus `opsemFragments.ts` (optional `tolerate` codes, so an unwired fragment is read). opsem+ui+semanticsLint 408 -> 430, typecheck 0. Mutations: mapping start for both ends 6 red; Delete in a box 1 red; view gate back to opsemFragmentsOf 5 red. Probe tiny2 @1460/990: bar 30 px in all states, boxes unchanged, test delete 8 -> 3 data-edge, Undo byte-equal, w.bdy one card in error, run lock in the model tab. Session continued after a context ceiling.
**Prompt document name**: 2026-12-12 20:52

**Ticket** (S8b-2): Cmd+Z with the focus on a card after a card delete leaves the semantics editor unchanged and undoes the project's last action: in the probe it reverted the stored `textSemantics` (1142 -> null), the write the probe itself had made. Behaviour left as is (Navbar path parked for Alfonso). The run lock holds only in a model's tab (`runLives` needs `modelId`); the language tab stays editable during a run.

## 2026-12-12 — feat: JjSem fragment form, slice S8b-3, picks and menus on the card (P-2026-12-12-2148)
**Prompt**: `claude_2026-12-12_2148_prompt_jjsem_fragment_edit_3.md`: Add step, Wire final, Retarget, Start at by a pick of the target; Catch, Raise, Add fragment by a menu; accelerators A W T C R; all through `opsemEditReduce`
**Files touched**: `c6d2b8ffa` `opsemFragLayout.ts` + test; `a09e02117` `OpsemGraphView.tsx`, `.scss` (picks); `ae98fd786` same two (menus); `26341d5e1` three crops; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: opsem+ui+semanticsLint 430 -> 448, typecheck 0. Mutations: non-candidate confirm, Escape clearing selection, catch menu offering unraised exits, each red. Probe tiny3 @1460/990, two attempts: every operation, Text view, Undo byte-equal; pick 3 candidates = helper, bar 30 px, boxes unchanged; menu over the cards. Not measured: keyboard path @990; error line of a re-added card with a slot (deleting While blanks the view on owner-unwired). Re-added Break: no error, no slot.
**Prompt document name**: 2026-12-12 21:48

**Ticket** (S8b-3): deleting `fragment While` in tiny3 leaves `owner-unwired` (an error of the frame, not of a card), so the whole Fragments view is blanked and Add fragment cannot bring While back from the card; only a class whose owner wiring survives can be re-added. Recommended: route `owner-unwired` to the card of the class it names, like `fragment-unwired`.

## 2026-12-12 — feat: JjSem fragment form, slice S8b-4, text boxes on the card (P-2026-12-12-2255)
**Prompt**: `claude_2026-12-12_2255_prompt_jjsem_fragment_edit_4.md`: Guard, Effects, Edit test, To test, computed target, New exit, binder of a new fragment as text boxes through `opsemEditReduce`; accelerators G E X Enter; `owner-unwired` no longer blanks the Fragments view
**Files touched**: `c9d374d71` `opsemFragLayout.ts` + test, `OpsemGraphView.tsx`; `291b5b67a` `OpsemGraphView.tsx`, `.scss`; `32957806e` `OpsemGraphView.tsx`; `f3be4a48d` `OpsemGraphView.tsx` (focus fix); `c0d509a8d` three crops; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: opsem+ui+semanticsLint 448 -> 467, typecheck 0. Mutations red: Escape applying, empty guard as brackets, To test on a guarded step. Probe @1460/990: first run found label boxes unfocused (mounted after the focus effect), fixed in f3be4a48d; then tiny2 62/62, tiny3 37/39: the 2 FAIL are a wrong probe assumption (an unwritten While keeps a derived card), the other cards drawn and the bar line held. Commits 4 not 5: gate went with the reducer.
**Prompt document name**: 2026-12-12 22:55

## 2026-12-13 — discovery: JjSem efficiency, execution and verification cost (P-2026-12-13-0115)
**Prompt**: `claude_2026-12-13_0115_prompt_jjsem_efficiency_discovery.md`: measure the cost of a language specified with JjSem, execution (OL nucleus vs the oracle's Tiny reference interpreter) and verification (nuXmv on `opsemToSmv` vs hand `.smv`), structural counts, causes, fixes
**Files touched**: `229c275ee` `docs/discovery/discovery_2026-12-13_jjsem_efficiency.md`; `4ec7df38c` `docs/discovery/bench_jjsem/` (build.mjs, bench.ts, nuxmv.mjs, hand/gen_hand.mjs, 8 hand `.smv`, 3 results files); this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 19 files, all in the docs/discovery scope the prompt declares; no src change. Production nucleus 15-21x the reference (JjEL + guard scan twice per step, olNucleus.ts:340,349); eval atomic, no micro-steps in form 1. nuXmv: BDD 0.6-1.9x, IC3 0.7-1.4x of hand, verdicts and reachable sets equal. Load 5-9 during benches: rerun idle owed. Entry in the inbox, not claude-code-log.md (skill rule P13).
**Prompt document name**: 2026-12-13 01:15

## 2026-12-13 — merge: jjsem-efficiency-discovery into alfonso-frontend-jjtl (P-2026-12-13-0147)

**Prompt**: `claude_2026-12-13_0147_prompt_merge_jjsem-efficiency-discovery.md`: direct merge of the JjSem efficiency discovery (docs only)
**Files touched**: merge `776a79f4a`; this inbox; Status line of the prompt
**Outcome**: ✅ completed (resolved by the chat, `lane-run resolve`)
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: direct merge blocked on vitest and check:docs. Five reds were red before the merge (cascade, ebnfDelta, lowerBound, dataManagerPicker, dcnToEsm); the new red ebnfDiagnostics.test.ts is a load timeout (load 136) and passes alone on the merged tree, 28/28 in 20.8 s. check:docs red on older entries of other lanes (B and E).
**Prompt document name**: 2026-12-13 01:47

## 2026-12-13 — perf: OL nucleus, pc-indexed guards and one scan per step (P-2026-12-13-0145)

**Prompt**: `claude_2026-12-13_0145_prompt_ol_nucleus_pc_index.md`: index the nucleus guards by program counter, reuse the `candidates` scan in `step`, semantics unchanged; rerun bench A and add a follow-up section to the efficiency report
**Files touched**: `66068e8f4` `frontend/src/model/objectLayer/olNucleus.ts`, `frontend/src/model/objectLayer/__tests__/olNucleus.pcIndex.test.ts`; `c1e572382` `docs/discovery/discovery_2026-12-13_jjsem_efficiency.md`; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Designated variable found generically (enum state, leftmost `==` conjunct, guard reads only state), not by the name `pc`; skipped guards recorded `false`, so `evaluated` is unchanged. 66/1673 green (65/1666 before), tsc 0, 7 mutants killed. µs/step pair 2: count1000 5.57->2.39, gcd_1000 9.90->2.96, nest_30x30 11.83->3.01, for4 23.5->2.17; load 18-14, idle rerun still owed.
**Prompt document name**: 2026-12-13 01:45

## 2026-12-13 — merge: ol-nucleus-pc-index into alfonso-frontend-jjtl (P-2026-12-13-0245)

**Prompt**: `claude_2026-12-13_0245_prompt_merge_ol-nucleus-pc-index.md`: direct merge of the OL nucleus pc index (P-2026-12-13-0145)
**Files touched**: merge `77ec5ce08`; this inbox; Status line of the prompt
**Outcome**: ✅ completed (resolved by the chat, `lane-run resolve`)
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: direct merge blocked on vitest and check:docs. The only red not red before the merge, textDebug.test.ts, passes alone on the merged tree (21/21 in 7.9 s); the run peaked at load 178. check:docs red only on older entries of other lanes (B and E).
**Prompt document name**: 2026-12-13 02:45

## 2026-12-13 — discovery: deterministic OL SMV emission, impact note (P-2026-12-13-0146)

**Prompt**: `claude_2026-12-13_0146_prompt_ol_smv_deterministic_discovery.md`: impact note and hand measures for a sel-free deterministic ASSIGN emission of OL programs
**Files touched**: `d45386128` `docs/discovery/bench_ol_det/` (generator, nuxmv runner, 15 `.smv`, results); `e3057e4cb` `docs/discovery/discovery_2026-12-13_ol_smv_deterministic.md`; this inbox; Status line of the prompt
**Outcome**: ✅ completed (commits finished by the chat after the lane hit its context ceiling)
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no (more than 5 files, all in the declared docs scope)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: det is 1.65-1.96x slower in BDD; detr has the hand models' BDD structure, no robust gain; detn refused by nuXmv (ASSIGN range); reachable sets equal by hash. Load 21 to 4.6. No `timeout` binary on the Mac: the 120 s limit is the script's spawnSync timeout. Recommendation adopted: keep today's emission.
**Prompt document name**: 2026-12-13 01:46

## 2026-12-13 — merge: ol-smv-deterministic-discovery into alfonso-frontend-jjtl (P-2026-12-13-0306)

**Prompt**: `claude_2026-12-13_0306_prompt_merge_ol-smv-deterministic-discovery.md`: direct merge of the deterministic OL SMV emission discovery (docs only)
**Files touched**: merge `c4627f373`; this inbox; Status line of the prompt
**Outcome**: ✅ completed (resolved by the chat, `lane-run resolve`)
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: direct merge blocked on vitest and check:docs. The only red not red before it, lowerBound.test.ts, is a known trunk load-timeout red; load 231 during the run. check:docs red only on older entries of other lanes (B and E).
**Prompt document name**: 2026-12-13 03:06

## 2026-12-13 — perf: OL nucleus, guards and effects compiled once to closures (P-2026-12-13-0310)

**Prompt**: `claude_2026-12-13_0310_prompt_ol_nucleus_compiled_guards.md`: compile each pre and effect right-hand side once per run to a closure, JjEL fallback outside the subset and as the oracle, semantics unchanged; rerun bench A and add a follow-up section to the efficiency report
**Files touched**: `24170b768` `frontend/src/model/objectLayer/olCompileExpr.ts` (new), `frontend/src/model/objectLayer/olNucleus.ts`, `frontend/src/model/objectLayer/__tests__/olNucleus.compiled.test.ts` (new); `aa41c6aa8` `docs/discovery/discovery_2026-12-13_jjsem_efficiency.md`; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Closures call the evaluator's private helpers by element access, no arithmetic rewritten. 0 fallbacks on every bench and fixture program. Suites 67/1699 green (66/1673 before), tsc 0; 5 of 6 mutants killed, the sixth equivalent. µs/step pair 2: count1000 2.75->1.61, gcd_1000 2.92->1.48, nest_30x30 2.97->1.54, for4 3.04->2.17; one guard 3.5x-6x, not 50x: the oracle and stateAccess remain. Load 46 to 22.
**Prompt document name**: 2026-12-13 03:10

## 2026-12-13 — merge: ol-nucleus-compiled-guards into alfonso-frontend-jjtl (P-2026-12-13-0416)

**Prompt**: `claude_2026-12-13_0416_prompt_merge_ol-nucleus-compiled-guards.md`: direct merge of the OL compiled expressions (P-2026-12-13-0310); supersedes P-2026-12-13-0407, stopped by the chat while another chat's merge held the trunk
**Files touched**: merge `3b2ee4cc9`; this inbox; Status lines of P-2026-12-13-0416 and P-2026-12-13-0407
**Outcome**: ✅ completed (resolved by the chat, `lane-run resolve`)
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: direct merge blocked on vitest and check:docs; no red after the merge that was not red before it (vitest-before and vitest-after compared by test name). check:docs red only on older entries of other lanes (B and E).
**Prompt document name**: 2026-12-13 04:16

## 2026-12-13 — discovery: JjSem benches, tuned hand interpreter and idle rerun (P-2026-12-13-0311)

**Prompt**: `claude_2026-12-13_0311_prompt_jjsem_bench_idle_rerun.md`: a tuned Tiny interpreter as second baseline of bench A, both benches rerun behind an idle wait (bench B with the `detr` side), an «Idle rerun» section in the efficiency report
**Files touched**: `1c47ec83d` `docs/discovery/bench_jjsem/` `tuned.ts`, `waitidle.mjs`, `run_idle.sh`, `tables.mjs` (new), `bench.ts`, `nuxmv.mjs`, `results/idle/` (5 files); `b9f27d6de` `docs/discovery/discovery_2026-12-13_jjsem_efficiency.md`; this inbox; Status line of the prompt
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Not idle: both waits hit the 15 min cap (another lane, a VM on ~2 cores); load at start 6.14 and 6.93. Prod/ref 2.1-4.1x, prod/tuned 78-111x from 763 steps, ref/tuned 29-40x; gen/hand BDD 0.71-1.70, IC3 0.73-1.50; detr IC3 finishes gcd_1000 (103 s). Out of scope: more than 5 files without the pause of rule 19, bench.ts and nuxmv.mjs edited (defaults unchanged), three helper scripts not named.
**Prompt document name**: 2026-12-13 03:11

## 2026-12-13 — merge: jjsem-bench-idle-rerun into alfonso-frontend-jjtl (P-2026-12-13-0531)

**Prompt**: `claude_2026-12-13_0531_prompt_merge_jjsem-bench-idle-rerun.md`: direct merge of the JjSem bench idle rerun (P-2026-12-13-0311, docs and bench scripts only)
**Files touched**: merge `368809c36`; this inbox; Status line of the prompt
**Outcome**: ✅ completed (resolved by the chat, `lane-run resolve`)
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: direct merge blocked on vitest and check:docs. The merge changes nothing under `frontend/src` (`git diff --stat pre-jjsem-bench-idle-rerun 368809c36 -- frontend/src` is empty), so it cannot cause a red: ebnfDelta is a known load-timeout red; requiredParts.test.ts came with the other chat's merge P-2026-12-13-0442 (itself exited 1) and was still running alone after two minutes at load 30. Flagged to that chat's owner. check:docs red only on older entries of other lanes (B and E).
**Prompt document name**: 2026-12-13 05:31

## 2026-12-13 — ticket: JjSem cards: final arcs cross the owner arcs, refusal text runs past the card
**Ticket**: Two layout faults on JjSem cards, seen on the crops of the fragment form and the card editor and kept by Alfonso on 2026-12-13 (he judged the other crops fine).

1. Card `Program`, list slot `p.body`: the dashed `final` arc from `last` to `done` crosses the solid «non-empty» arc from the initial dot to `first`, and its `final` label sits far to the right of the arc, near the border of the list box, so it reads as belonging to the box. Seen on `docs/discovery/crops/jjsem_fragment_form_card_program.png` and `jjsem_done_bullseye_frame.png`; the same pattern on `Block`. Expected: the `final` arcs of a list box routed so they do not cross the arcs of the owner, each label next to its own arc.

2. A refusal on a card (S8b-4 text boxes): the reason text is truncated with dots and runs past the border of the card. Seen on `docs/discovery/crops/jjsem_card_box_refusal.png`. Expected: the reason wraps inside the card (or the card bar), never past its border, and is readable whole.
**Priority**: low
**Found in**: P-2026-12-12-2255

## 2026-12-14 — merge: jjsem-fragment-trims into alfonso-frontend-jjtl (P-2026-12-14-1655)

**Prompt**: `claude_2026-12-14_1655_prompt_merge_jjsem-fragment-trims.md`: merge --no-ff of `821abca83` (P-2026-12-14-1330, JjSem Fragments view trims, R-OPS-48..51), crop of the card `IF i` on the merged tree
**Files touched**: merge `4b729662c` (16 files of the branch; `docs/decisions.md` resolved by hand); `docs/discovery/crops/jjsem_trims_if_merged.png`; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: one conflict, decisions.md: kept R-OPS-47's note (trunk) then R-OPS-48..51, no renumbering. opsemArrowId/opsemArcMarkerEnd unreferenced. Gates: typecheck 0, opsem 12 files 464/464, build 0; requiredRepeats 5/37, the ticketed 5 (65 vs 70). Crop on vite 3283, temp worktree at 4b729662c: If 280x378, final 20x20, test line arrowed, pill dashed 4 3, no rule lines, no caption. Tag pre-jjsem-fragment-trims on e941b6620.
**Prompt document name**: 2026-12-14 16:55

## 2026-12-14 — feat: JjSem Fragments view, no `final` label on any wiring arc (P-2026-12-14-1805)

**Prompt**: `claude_2026-12-14_1805_prompt_jjsem_no_final_labels.md`: drop the `final` label from every wiring arc of a fragment card (R-OPS-51 widened), fix R-OPS-50's size, new row R-OPS-52, crops of While and Program of tiny3
**Files touched**: `a1c1ff8c1` `opsemFragLayout.ts`, `opsemFragLayout.test.ts`; `f760a5ce0` `docs/decisions.md`, `docs/discovery/crops/jjsem_nofinal_while.png`, `jjsem_nofinal_program.png`; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: 2026-12-14 13:30
**Causa**: (f)
**Regressions**: no
**Out-of-scope changes**: no; seven files, every one named by the prompt (RC-11)
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: R-OPS-51's set of finals dropped, the condition is `!caught && attr === 'final'`. Size: the code holds (layout box 22x22, drawn ring 20x20 by getBBox), R-OPS-50 gets an erratum. Model view labels every link with its attr, `final` included (OpsemGraphView.tsx:114): left as is. Gates: typecheck 0, opsemFragLayout 131/131, opsem 12 files 464/464, build 0, requiredRepeats the known 5/37. Probe on vite 3284, no page errors. Extra commit 3158ec961 on the base, docs only.
**Prompt document name**: 2026-12-14 18:05

## 2026-12-14 — feat: JjSem Fragments view, solid wirings and effects as a pill (P-2026-12-14-1805)

**Prompt**: follow-up of `claude_2026-12-14_1805_prompt_jjsem_no_final_labels.md` in chat C-2026-12-14-1317 at 18:06: wiring arcs solid on fragment cards; effects of a step or test branch as a pill on the arc, like the test pill; rows R-OPS-53, R-OPS-54; crops Assign, If, While of tiny3
**Files touched**: `7e832952a` `OpsemGraphView.scss`, `opsemFragLayout.ts`; `770c93fbc` `opsemFragLayout.ts`, `OpsemGraphView.tsx`, `OpsemGraphView.scss`, `opsemFragLayout.test.ts`; `0a9a6f582` `docs/decisions.md`, `docs/discovery/crops/jjsem_effects_{assign,if,while}.png`; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: 2026-12-14 18:05
**Causa**: (f)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: R-OPS-54 amends R-OPS-36 (the ` / ` row) for the drawing only. rule:<i> stays the edited arc; pill and link:effect:<i> route hover, tooltip, click to it. Probe on vite 3284: card attr lines none, Model 5px 4px; pill dash = test pill, italic; hover lights rule:0 + link:effect:0; E and X boxes placed. Gates: typecheck 0, opsemFragLayout 134/134, opsem 12 files 467/467, requiredRepeats the known 5/37, build 0. Ran across a context ceiling.
**Prompt document name**: 2026-12-14 18:05

## 2026-12-14 — merge: jjsem-no-final-labels into alfonso-frontend-jjtl (P-2026-12-14-1855)
**Prompt**: `claude_2026-12-14_1855_prompt_merge_jjsem-no-final-labels.md`: merge --no-ff of `285ecede3` (P-2026-12-14-1805, no `final` label on wirings, solid wirings, effects pill, R-OPS-52..54), crops of Assign and While on the merged tree
**Files touched**: merge `41895ae67` (12 files of the branch; `docs/decisions.md` resolved by hand); `7d35b0d8a` `docs/discovery/crops/jjsem_effects_assign_merged.png`, `jjsem_nofinal_while_merged.png`; this inbox; Status line of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: decisions.md: branch text for R-OPS-48..54, file equal to the branch's; parseRows 1061 rows (trunk 1058). Mac stopped overnight mid-gates, rerun from start: typecheck 0, opsem 12 files 467/467, build 0; requiredRepeats 6/37 = ticketed 5 + a 15 s timeout of tiny4.ebnf (alone 3/3). Crops on vite 3286, temp worktree at 41895ae67, no page errors: Assign effect pill dashed, final uncaptioned; While wiring solid, unlabelled. Tag pre-jjsem-no-final-labels on 986185d2b.
**Prompt document name**: 2026-12-14 18:55

## 2026-12-16 — feat: JjSem, create the missing fragments in one step (P-2026-12-16-1112)
**Prompt**: `claude_2026-12-16_1112_prompt_jjsem_fragment_scaffold.md` Phase 2 after the GO of C-2026-12-16-1112: Create fragments from the metamodel, every slot drawn, fragment-no-step, leaves named in the idle bar
**Files touched**: `6bdc118f8` opsemFragments.ts, opsemPatch.ts, opsemDesugar.ts, opsemFragLayout.ts, OpsemGraphView.tsx, OpsemGraphView.scss and their 4 test files; docs commit: `docs/decisions.md` R-OPS-55..60, crops `jjsem_scaffold_empty.png`, `jjsem_scaffold_created.png`, `jjsem_scaffold_while_wired.png`, this inbox, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Ten code files, all named by the report §6 (above five, RC-11). Gates: typecheck 0, build 0; sweep opsem+textual red only in requiredRepeats (5, same on base) and two load timeouts, green alone 40/40. Four layout tests changed by design, marked. Three mutations caught. Probe port 3291: 7 cards, start Program p written, wire gives final(w.body) -> w, Undo once drops it, twice restores the empty state. Two sessions: context ceiling.
**Prompt document name**: 2026-12-16 11:12

## 2026-12-16 — merge: jjsem-fragment-scaffold into alfonso-frontend-jjtl (P-2026-12-16-1238)
**Prompt**: `claude_2026-12-16_1238_prompt_merge_jjsem-fragment-scaffold.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-fragment-scaffold` at `8af136220` into `alfonso-frontend-jjtl`, merge base `9e61140dc`, 5 commits on the branch side.
**Files touched**: merge `690eb52d6`: 18 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_scaffold_created.png`, `docs/discovery/crops/jjsem_scaffold_empty.png`, `docs/discovery/crops/jjsem_scaffold_while_wired.png`, `docs/discovery/discovery_2026-12-16_jjsem_fragment_scaffold.md`, `docs/discovery/index/discovery_2026-12-16_jjsem_fragment_scaffold.jsonl`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-16_1112_prompt_jjsem_fragment_scaffold.md`, and 10 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Gates on `690eb52d6` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 18942 tests in 756 files, scope full, 0 red at import, hooks 1139; 10 failed; inherited red: src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; new red: scripts/gates/__tests__/decisionsQuery.test.ts, scripts/gates/__tests__/docsDigest.test.ts; rerun at load 17.85 after 0 s waiting for the load, 18.68/33.91 during the after-suite, under the tree lock and the suite slot: scripts/gates/__tests__/decisionsQuery.test.ts, scripts/gates/__tests__/docsDigest.test.ts still red alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Chat read the three crops of P-2026-12-16-1112 from the branch, not from the merged tree: empty state with Stmt, Decl, Expr, Type; seven cards with their slots; While with w.body wired to w. Probe of the lane: two Undo return to the empty state.
**Notes**: Blocked (red: vitest), resolved: 2026-12-16 13:03 · chat-C-2026-12-16-1112 · the two new reds (decisionsQuery, docsDigest) were the headers of R-OPS-55..60: annotations and verified: test outside the register vocabulary; headers fixed in a docs commit on top of the merge, both files green alone (101 of 101); the other reds are inherited. Rollback tag `pre-jjsem-fragment-scaffold` on `bb283825e` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1238/result.json`.
**Prompt document name**: 2026-12-16 12:38

## 2026-12-16 — feat: JjSem, a fragment card lists everything that is left to complete (P-2026-12-16-1318)
**Prompt**: `claude_2026-12-16_1318_prompt_jjsem_card_todo.md`, unattended: `fragment-no-initial` on the frame a short start starts in; an editable card lists every missing line (initial, step, slots) under `To complete`
**Files touched**: `717fda848` opsemDesugar.ts, opsemTypes.ts, opsemFragLayout.ts, OpsemGraphView.tsx, OpsemGraphView.scss, opsemDesugar.test.ts, opsemFragLayout.test.ts, opsemFragments.test.ts; `7e3e10c3a` OpsemGraphView.scss (entry gap); docs commit: `docs/decisions.md` R-OPS-61, R-OPS-62, crops `jjsem_todo_created.png`, `jjsem_todo_while_partial.png`, this inbox, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Eight code files, above five (RC-11), all in DOVE; opsemFragments.test.ts only for its own copy of the tolerated set. Three existing tests changed by design, marked. Gates: typecheck 0, build 0; opsem+textual red only in requiredRepeats (5) and load timeouts (cascade, ebnfDelta, lowerBound) green alone; register tests 101/101. Both mutations red, reverted. Probe port 3318: 7 cards as acceptance 2, While one entry then none, 0 console errors. Frames only: a position needs no initial.
**Prompt document name**: 2026-12-16 13:18

**Ticket** (found in P-2026-12-16-1318, inherited, not fixed): `initial -> p.body` on Program with `p.body` not yet wired makes the card `unsupported` («the empty p.body passes through to a target that is itself a list or none: not read yet»), so it turns to error mode instead of listing `final(p.body) -> ...`. Applying the initial before the wiring passes through a read-only card; wiring first avoids it. Discovery 2026-12-16 F2/F6/F9 unchanged otherwise.

## 2026-12-16 — merge: jjsem-card-todo into alfonso-frontend-jjtl (P-2026-12-16-1359)
**Prompt**: `claude_2026-12-16_1359_prompt_merge_jjsem-card-todo.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-card-todo` at `20f1fe3a8` into `alfonso-frontend-jjtl`, merge base `ee6293245`, 4 commits on the branch side.
**Files touched**: merge `efc720afb`: 13 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_todo_created.png`, `docs/discovery/crops/jjsem_todo_while_partial.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-16_1318_prompt_jjsem_card_todo.md`, `frontend/src/codegen/textual/ui/OpsemGraphView.scss`, `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, and 5 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `efc720afb` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 18952 tests in 756 files, scope full, 0 red at import, hooks 1142; 8 failed; inherited red: src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Chat read the two crops of P-2026-12-16-1318 from the branch, not from the merged tree: after Create fragments every card lists what it misses under To complete; While with one entry left after its first arc.
**Notes**: Rollback tag `pre-jjsem-card-todo` on `20ebf98eb` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1359/result.json`.
**Prompt document name**: 2026-12-16 13:59

## 2026-12-16 — fix: JjSem, an arc into a list slot not wired yet keeps its card editable (P-2026-12-16-1437)
**Prompt**: `claude_2026-12-16_1437_prompt_jjsem_unwired_list_slot.md`, unattended: `initial -> p.body` and `b -> b.stmts` before the wiring left the card read-only; now the arc goes to `first` and the wiring stays in To complete
**Files touched**: `4d105f758` opsemFragments.ts, opsemFragments.test.ts, opsemFragLayout.test.ts; docs commit: `docs/decisions.md` R-OPS-63, crops `jjsem_unwired_program.png`, `jjsem_unwired_block.png`, this inbox, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: 2026-12-16 13:18
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: One cause only: opsemDesugar already gave the step of Block one rule. Code subject shortened to 72 characters (hook): «an unwired list slot». 8 fixtures byte-identical before/after (fragments, layouts, lint). Mutation red 7 of 9, reverted. Gates: typecheck 0, build 0; opsem+textual red only requiredRepeats (5), cascade timeout green alone; register 101/101. Probe port 3437 ALL GREEN, 0 console errors. Closes the ticket of P-2026-12-16-1318.
**Prompt document name**: 2026-12-16 14:37

## 2026-12-16 — merge: jjsem-unwired-list into alfonso-frontend-jjtl (P-2026-12-16-1453)
**Prompt**: `claude_2026-12-16_1453_prompt_merge_jjsem-unwired-list.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-unwired-list` at `42f06fdd5` into `alfonso-frontend-jjtl`, merge base `3334db0e1`, 3 commits on the branch side.
**Files touched**: merge `ede381d3c`: 8 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_unwired_block.png`, `docs/discovery/crops/jjsem_unwired_program.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-16_1437_prompt_jjsem_unwired_list_slot.md`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/model/opsem/__tests__/opsemFragments.test.ts`, `frontend/src/model/opsem/opsemFragments.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `ede381d3c` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 18961 tests in 756 files, scope full, 0 red at import, hooks 1142; 8 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; new red: src/codegen/textual/__tests__/cascade.test.ts; rerun at load 17.98 after 0 s waiting for the load, 46.62/36.08 during the after-suite, under the tree lock and the suite slot: src/codegen/textual/__tests__/cascade.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Chat read the two crops of P-2026-12-16-1437 from the branch, not from the merged tree: Program and Block stay editable after the first arc into the list, which goes to first; only the missing wiring is listed.
**Notes**: Rollback tag `pre-jjsem-unwired-list` on `51ffeb651` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1453/result.json`. rerun: `src/codegen/textual/__tests__/cascade.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-16 14:53

## 2026-12-16 — fix: JjSem, undo and redo keys act on the card editor in the Fragments view (P-2026-12-16-1444)
**Prompt**: `claude_2026-12-16_1444_prompt_jjsem_card_undo_key.md`: Cmd/Ctrl+Z and Cmd+Shift+Z or Ctrl+Y on the Fragments view run its bar's Undo and Redo, never the project's undo (slice S8b-5, Q2 (c) of R-OPS-41)
**Files touched**: `f966fc6ae` Navbar.tsx (early return for the two keys inside `data-own-undo`), keyboardShortcuts.ts (`OWN_UNDO_ATTR`, `matchesUndoRedo`, `isOwnUndoKey`), its new test, OpsemGraphView.tsx (mark on the root, keys in `onKeyDown`, focus back after a redraw, button titles); docs commit: `docs/decisions.md` R-OPS-64, this inbox, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Gates: typecheck 0, build 0, textual+utils+pages red only requiredRepeats (5) and cascade (green alone); register tests 101/101. Probe port 3344 all green: acceptance 1-4 measured, project undo/redo lengths equal. Mutant (Navbar return off) red: project undo disposed the model, focus to BODY; reverted. Focus was already on the root after each key, so the refocus effect is a guard not exercised. Commit subject shortened to 71 chars (72 limit).
**Prompt document name**: 2026-12-16 14:44

## 2026-12-16 — merge: jjsem-card-undo-key into alfonso-frontend-jjtl (P-2026-12-16-1512)
**Prompt**: `claude_2026-12-16_1512_prompt_merge_jjsem-card-undo-key.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-card-undo-key` at `e667c2c3e` into `alfonso-frontend-jjtl`, merge base `ae9c10f0c`, 4 commits on the branch side.
**Files touched**: merge `1fdeb26b8`: 7 files from the branch side (`docs/decisions.md`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-16_1444_prompt_jjsem_card_undo_key.md`, `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `frontend/src/pages/components/Navbar.tsx`, `frontend/src/utils/__tests__/keyboardShortcuts.test.ts`, `frontend/src/utils/keyboardShortcuts.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `1fdeb26b8` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 18967 tests in 757 files, scope full, 0 red at import, hooks 1142; 9 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; new red: src/codegen/textual/__tests__/ebnfDiagnostics.test.ts, src/codegen/textual/__tests__/lowerBound.test.ts; rerun at load 6.58 after 180 s waiting for the load, 14.29/50.55 during the after-suite, under the tree lock and the suite slot: src/codegen/textual/__tests__/ebnfDiagnostics.test.ts, src/codegen/textual/__tests__/lowerBound.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Probe of P-2026-12-16-1444 on port 3344, five acceptance checks green on the branch; no crop: keys only. The chat read the diff, not the merged tree on screen.
**Notes**: Rollback tag `pre-jjsem-card-undo-key` on `ae9c10f0c` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1512/result.json`. rerun: `src/codegen/textual/__tests__/ebnfDiagnostics.test.ts`, `src/codegen/textual/__tests__/lowerBound.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-16 15:12

## 2026-12-16 — fix: JjSem, a step to final is accepted before any slot is wired (P-2026-12-16-1457)
**Prompt**: `claude_2026-12-16_1457_prompt_jjsem_final_before_wiring.md`, unattended: `a -> final` as the first edit after Create fragments left Assign read-only with «no attribute 'final'»; now the card stays editable and the unwired slots say what is missing
**Files touched**: `f94068530` opsemDesugar.ts, opsemCheck.ts, opsemCompile.ts, opsemDesugar.test.ts, opsemFragLayout.test.ts; docs commit: `docs/decisions.md` R-OPS-65, crop `jjsem_final_first_assign.png`, this inbox, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: 2026-12-16 14:37
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Fix in the desugarer (it knows `final` is generated and whether a gap is reported) plus one optional parameter of checkOpsem, passed at its two calls in opsemCompile.ts. Enumerated 72 first edits: 68 editable, 4 exceptions `final(x.f) -> x.f` on list slots (R-OPS-63). Same trap fixed for Raise and test branches. Fixtures byte-identical. Mutations red 5/8 and 1/8, reverted. Gates: typecheck 0, build 0; reds only known. Probe port 3457 ALL GREEN.
**Prompt document name**: 2026-12-16 14:57

## 2026-12-16 — merge: jjsem-final-first into alfonso-frontend-jjtl (P-2026-12-16-1540)
**Prompt**: `claude_2026-12-16_1540_prompt_merge_jjsem-final-first.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-final-first` at `ade90206c` into `alfonso-frontend-jjtl`, merge base `cdc1a52dd`, 4 commits on the branch side.
**Files touched**: merge `3d0617dfd`: 9 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_final_first_assign.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-16_1457_prompt_jjsem_final_before_wiring.md`, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `frontend/src/model/opsem/__tests__/opsemDesugar.test.ts`, `frontend/src/model/opsem/opsemCheck.ts`, `frontend/src/model/opsem/opsemCompile.ts`, and 1 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `3d0617dfd` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 18975 tests in 757 files, scope full, 0 red at import, hooks 1142; 18 failed; inherited red: src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/lowerBound.test.ts, src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; new red: scripts/hooks/__tests__/laneRunCeilings.test.ts, scripts/hooks/__tests__/laneRunDirect.test.ts, scripts/hooks/__tests__/laneRunRouting.test.ts, src/codegen/textual/__tests__/ebnfDelta.test.ts; rerun at load 6.02 after 180 s waiting for the load, 12.64/266.71 during the after-suite, under the tree lock and the suite slot: scripts/hooks/__tests__/laneRunCeilings.test.ts, scripts/hooks/__tests__/laneRunDirect.test.ts, scripts/hooks/__tests__/laneRunRouting.test.ts, src/codegen/textual/__tests__/ebnfDelta.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: Probe of P-2026-12-16-1457 on port 3457 green on the branch: a -> final as the first edit leaves Assign editable. The chat read the diff and the report, not the crop nor the merged tree.
**Notes**: Rollback tag `pre-jjsem-final-first` on `cdc1a52dd` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1540/result.json`. rerun: `scripts/hooks/__tests__/laneRunCeilings.test.ts`, `scripts/hooks/__tests__/laneRunDirect.test.ts`, `scripts/hooks/__tests__/laneRunRouting.test.ts`, `src/codegen/textual/__tests__/ebnfDelta.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-16 15:40

## 2026-12-16 — feat: JjSem div and mod, a zero divisor halts, Pascal-0 fixture (P-2026-12-16-1709)
**Prompt**: `claude_2026-12-16_1709_prompt_jjsem_div_mod.md`, Phase 2 after the GO of chat C-2026-12-16-1112 on the discovery `ef6d90c0f`: `div` and `mod` truncating down to the .smv, a zero divisor as a halt on both sides, Pascal-0 a real fixture.
**Files touched**: `9303e186e` opsemTypes.ts, opsemParse.ts, opsemCompile.ts, opsemFragments.ts, objectLayer/olExprToSmv.ts, __tests__/pascal0.test.ts (new), __tests__/opsemDesugar.test.ts, fixtures/pascal0: pascal0.ebnf, pascal0.frag.opsem, goldbach.pas, divzero.pas (new), guarded.pas (new); docs commit: `docs/decisions.md` R-OPS-66, R-OPS-67, this inbox, the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. The fifteen tiny compilations hash identically (program, diagnostics, trace, dyn, .smv) under the old and the new code; two mutations red, reverted.
**Out-of-scope changes**: yes. Twelve files, above five, as listed in Files touched; the seventh code file `opsemDesugar.test.ts` (two counts 8 to 9) by the chat's answer.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Z groups by the M1 object of the rule instances; the two arms of a test share one Z. The masked 0 sits only in disabled rules' guard and writes and in the out-of-range check read under enabledness (R-OPS-67). opsemDesugar.test.ts counted the .opsem fixtures as 8; pascal0.frag.opsem, added by 343ff672b, made it 9, red on the tip ef6d90c0f (measured in a detached worktree); fixed in this lane on the chat's answer. Gates: typecheck 0, build ok; reds 5 requiredRepeats, load timeouts green alone.
**Fix after review**: `fe7a02efc` opsemCompile.ts, __tests__/opsemGraph.test.ts: `opsemDynInfix` printed `a * (b div c)` as `a * b div c`, another value (2 * (3 div 2) is 2, 2 * 3 div 2 is 3), found by chat C-2026-12-16-1112 reading the diff; the right operand of `*` is now wrapped when it is a `div` or `mod`. Test red then green; src/model/opsem 383 green (two tiny2.oracle load timeouts green alone), typecheck 0.
**Prompt document name**: 2026-12-16 17:09

## 2026-12-16 — ticket: the panel names a division by zero by its bare operation name
**Ticket**: A run of a JjSem semantics that divides by zero halts through the operation `z_<id>` (R-OPS-67). Today the user sees only the bare name: the choice list and «Last step» show `z_t35` (`simOlRuns.ts` `olCandidateLabel`, which falls back to the operation name when it is not in `trace.operations`), and the halt line says «Halted: ol:main.z_t35 halts.» (`simBridge`). It should say «division by zero» with the rule and the line, which `trace.divisionByZero` and the program's comment already carry.
**Priority**: medium
**Found in**: P-2026-12-16-1709
**Detail**: `docs/decisions.md` R-OPS-67; fixture `frontend/src/model/opsem/__tests__/fixtures/pascal0/divzero.pas`.

## 2026-12-16 — ticket: the comment of JjEL .mod() says always positive
**Ticket**: `numbers.ts:250` says `.mod()` is «always positive»; it takes the sign of the divisor: `7.mod(-3)` is -2 (measured). Fix the comment, or the function if a positive result is the intent.
**Priority**: low
**Found in**: P-2026-12-16-1709
**Detail**: `frontend/src/jjel/evaluator/builtins/numbers.ts:250-253`; discovery `docs/discovery/discovery_2026-12-16_jjsem_div_mod.md` §1.

## 2026-12-16 — merge: jjsem-div-mod into alfonso-frontend-jjtl (P-2026-12-16-1913)
**Prompt**: `claude_2026-12-16_1913_prompt_merge_jjsem-div-mod.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-div-mod` at `b93717ea8` into `alfonso-frontend-jjtl`, merge base `3c1917233`, 7 commits on the branch side.
**Files touched**: merge `0d9a382af`: 20 files from the branch side (`docs/decisions.md`, `docs/discovery/discovery_2026-12-16_jjsem_div_mod.md`, `docs/discovery/index/discovery_2026-12-16_jjsem_div_mod.jsonl`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-16_1709_prompt_jjsem_div_mod.md`, `frontend/src/model/objectLayer/olExprToSmv.ts`, `frontend/src/model/opsem/__tests__/fixtures/pascal0/divzero.pas`, `frontend/src/model/opsem/__tests__/fixtures/pascal0/edge.pas`, and 12 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `0d9a382af` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 18999 tests in 760 files, scope full, 0 red at import, hooks 1148; 7 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: passed, chat C-2026-12-16-1112, unattended: no visual surface (JjSem expressions, compiler, smv print); the chat read the diff, gates green, no new red; Goldbach 864 steps, divzero halts on nucleus and nuXmv
**Notes**: Rollback tag `pre-jjsem-div-mod` on `dccf501ec` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1913/result.json`.
**Prompt document name**: 2026-12-16 19:13

## 2026-12-16 — test: Pascal-0 with separators and else, run in the app (P-2026-12-16-2040)
**Prompt**: `claude_2026-12-16_2040_prompt_pascal0_app.md`: Pascal-0 fixtures with `;` as a separator and `if-then-else`, then the project built in the app by the user's path, Goldbach run to its end, the project exported as `Pascal-0.jjodel` and run again from the file in a second profile.
**Files touched**: `9f1925ca6`: `pascal0.test.ts`, `fixtures/pascal0/{goldbach,divzero,edge,guarded,overflow,nearest}.pas`, `pascal0.ebnf`, `pascal0.frag.opsem`. `4b9c3ffdc`: `frontend/scripts/probe/pascal0-app-probe.ts`, `docs/discovery/discovery_2026-12-16_pascal0_in_app.md`, five crops `docs/discovery/crops/pascal0_app_*.png`. This entry.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: —
**Regressions**: no. No product code changed; src/model/opsem 385/385, typecheck 0; src/codegen/textual red only on the 5 known requiredRepeats plus two load timeouts green alone.
**Out-of-scope changes**: yes: more than five files (16), all named by the prompt (fixtures, probe, report, crops); `Pascal-0.jjodel` not committed.
**Layer Impact Report**: not-required
**Smoke visivo**: fallito (Run on Goldbach stays at Not started in the app, F4; grammar, semantics, fragments and program crops passed)
**Notes**: Hard stop at the 90-minute limit. Item 1 done. Item 2 reached Run: EBNF import 63/63, semantics saved, goldbach 112 objects, compile ok, but Run does not start (F4, cause open). Item 3: download and reimport work (named «Pascal-0 copy», F2), the run stops the same way; the file is not committed. Report: `docs/discovery/discovery_2026-12-16_pascal0_in_app.md`.
**Prompt document name**: 2026-12-16 20:40

## 2026-12-16 — ticket: Run in Run mode leaves Not started on Pascal-0 Goldbach
**Ticket**: On a Pascal-0 model built in the app (112 objects) the semantics compiles on the model's objects with no diagnostic, yet the Simulation panel's Run leaves the status at «Not started» for 120 s with no reason and `getSimRun` null. Not yet ruled out: a free-initials modal (D3a), the Tip popover over the panel, a silent refusal in `startRun` (`SimulationPanel.tsx:792`).
**Priority**: high
**Found in**: P-2026-12-16-2040
**Detail**: `docs/discovery/discovery_2026-12-16_pascal0_in_app.md` F4; reproduce with `frontend/scripts/probe/pascal0-app-probe.ts`.

## 2026-12-16 — ticket: a fragment cannot target an optional 0..1 slot such as else
**Ticket**: `false -> i.else` on an unset slot fails at compile with `initial(null)`; `??` targets, `{ e }` targets and a fragment plus a rule on one class are all refused. Proposed: the desugarer compiles a 0..1 slot target to `case x.f of K s: initial(s) ; else: <target of final(x.f)>`.
**Priority**: medium
**Found in**: P-2026-12-16-2040
**Detail**: `opsemParse.ts:317`, `opsemDesugar.ts:505`, `opsemCompile.ts` ~408-414; report F1; workaround in `pascal0.frag.opsem`.

## 2026-12-16 — ticket: importing a .jjodel into an empty profile names it copy
**Ticket**: In a fresh profile with no project, the dashboard Import of `Pascal-0.jjodel` creates «Pascal-0 copy». The suffix should appear only on a name clash.
**Priority**: low
**Found in**: P-2026-12-16-2040
**Detail**: path `pages/AllProjects.tsx:72` → `importJjodelFiles` → `ProjectsApi.importFromText`; root cause line not located; report F2.

## 2026-12-16 — ticket: the EBNF import keeps the metamodel name metamodel_1
**Ticket**: After Tools › Import from EBNF the metamodel is still `metamodel_1` in the tabs, the language chip and the New-model title. Offer a name (the project's or the start rule's) in the import dialog.
**Priority**: low
**Found in**: P-2026-12-16-2040
**Detail**: report F3.

## 2026-12-16 — ticket: the Tip popover covers the Simulation pill
**Ticket**: At 1600x1000 the Tip popover («Before a script changes anything…») sits over the bottom-left canvas corner where the Simulation pill and panel are; a screenshot of the panel shows only the Tip.
**Priority**: low
**Found in**: P-2026-12-16-2040
**Detail**: report F5.

## 2026-12-16 — test: Pascal-0 in the app, Phase 2: Goldbach to the end, file committed (P-2026-12-16-2040)
**Prompt**: `claude_2026-12-16_2040_prompt_pascal0_app.md`, Phase 2 (GO from chat C-2026-12-16-1112): answer «Initial values», run Goldbach to the end in two runs, divzero halted, `Pascal-0.jjodel` with both models reloaded in a second profile and committed, the three missing crops, the report and the F4 ticket rewritten.
**Files touched**: `frontend/scripts/probe/pascal0-app-probe.ts`, `frontend/scripts/probe/fixtures/Pascal-0.jjodel` (new), `docs/discovery/discovery_2026-12-16_pascal0_in_app.md`, `docs/discovery/crops/pascal0_app_{initial_values,run_end,halt_zero}.png` (new), `docs/prompts/claude_2026-12-16_2040_prompt_pascal0_app.md` (Status), this inbox.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. No product code changed; src/model/opsem 13 files 385/385, typecheck 0 errors, check:scripts PASS.
**Out-of-scope changes**: yes: more than five files (8), all named by the Phase 2 message.
**Layer Impact Report**: not-required
**Smoke visivo**: passato — Goldbach Terminated at step 825 with the nine values in profile A (dialog filled, and Random) and in profile B from the file; divzero Halted at step 5; crops looked at
**Notes**: F4 cause: under Ask, Run waits on «Initial values». New F6 (high): a second model from text while the first is still applying loses lines of the first. F7: the halt line names an internal id. F8: no metamodel pill after the Simulation toggle; the profile was written internally. Run wall time under 1 s (673 ms). Report: `docs/discovery/discovery_2026-12-16_pascal0_in_app.md`.
**Prompt document name**: 2026-12-16 20:40

## 2026-12-16 — ticket: a second model from text while the first applies breaks the first
**Ticket**: «New model from text» applies its lines for tens of seconds after the model exists (38.7 s for Goldbach, 112 objects). Creating divzero 4 s after goldbach appeared left goldbach with 111 objects, «missing» targets and a toast «5 line(s) of the text did not run». Its Run then refused: «The semantics has 35 errors». Proposed: keep Create model disabled, or queue it, while another creation is applying, and say so in the tab.
**Priority**: high
**Found in**: P-2026-12-16-2040
**Detail**: creation through `applyAsOneStep` (`codegen/textual/ui/openTextualTab.tsx` ~372), interleaving line not located; report F6.

## 2026-12-16 — ticket: the opsem halt line names an internal transition id
**Ticket**: divzero's panel says «Halted: ol:main.z_Pointer1797456386810__USER__870 halts.» and «ε: z_Pointer…__USER__870 halted the run», nothing about division by zero. Proposed: name the position as the At chip does («assign #5»), and the cause when the rule carries one.
**Priority**: medium
**Found in**: P-2026-12-16-2040
**Detail**: `components/editor-v2/sim/simBridge.ts:1289` writes `reason.transition` raw for `ol-halt`; report F7.

## 2026-12-16 — ticket: no Simulation pill on the metamodel canvas after the Simulation toggle
**Ticket**: After Properties › Semantic type class › «Simulation» turned on, the metamodel canvas showed no Simulation pill within 8 s, so the «Operational semantics» profile could not be chosen by clicks. A stale canvas is not ruled out: the probe did not reopen the tab.
**Priority**: low
**Found in**: P-2026-12-16-2040
**Detail**: `simPillVisible` (`components/editor-v2/sim/simRoleStatus.ts:322`); report F8.

## 2026-12-16 — ticket: Initial values asks for variables the program writes first
**Ticket**: Supersedes «Run in Run mode leaves Not started on Pascal-0 Goldbach» above, whose cause is now found (add-only log, so that ticket stays as written). Under the default Choices «Ask», Run on a Pascal-0 model opens «Initial values» for every variable declared without `init`, ten rows for Goldbach, and waits on it. Every one is written before it is read, so the end state is the same whatever is given. One row is the For loop's hidden limit, shown as `v_limit_Pointer…__USER__…`. Proposed: skip the dialog, or offer «Random for all» in it, for variables written before they are read. Name an object-state variable after its object as the At chip does (`for #1 limit`).
**Priority**: medium
**Found in**: P-2026-12-16-2040
**Detail**: `components/editor-v2/sim/SimulationPanel.tsx:781-789` (`olFreeInitials` under Ask), `:1767-1772` (Run goes on after Reset); `pascal0.frag.opsem:6` declares `For f .[limit]` without `init`; report F4.

## 2026-12-17 — merge: jjsem-pascal0-app into alfonso-frontend-jjtl (P-2026-12-16-2325)
**Prompt**: `claude_2026-12-16_2325_prompt_merge_jjsem-pascal0-app.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-pascal0-app` at `34cba1da4` into `alfonso-frontend-jjtl`, merge base `43b80f57e`, 8 commits on the branch side.
**Files touched**: merge `6ad2dc0f4`: 22 files from the branch side (`docs/discovery/crops/pascal0_app_fragments.png`, `docs/discovery/crops/pascal0_app_grammar.png`, `docs/discovery/crops/pascal0_app_grammar_imported.png`, `docs/discovery/crops/pascal0_app_halt_zero.png`, `docs/discovery/crops/pascal0_app_initial_values.png`, `docs/discovery/crops/pascal0_app_program.png`, `docs/discovery/crops/pascal0_app_run_end.png`, `docs/discovery/crops/pascal0_app_semantics.png`, and 14 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `6ad2dc0f4` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19013 tests in 761 files, scope full, 0 red at import, hooks 1150; 11 failed; inherited red: src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/ebnfDiagnostics.test.ts, src/codegen/textual/__tests__/lowerBound.test.ts, src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; new red: src/codegen/textual/__tests__/ebnfHints.test.ts; rerun at load 5.79 after 180 s waiting for the load, 24.42/30.19 during the after-suite, under the tree lock and the suite slot: src/codegen/textual/__tests__/ebnfHints.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: passed, chat C-2026-12-16-1112, unattended: no product code; Goldbach run to the end in the app (step 825), crops read by the chat; ebnfHints timed out under load, green alone
**Notes**: Rollback tag `pre-jjsem-pascal0-app` on `4b6f48330` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-2325/result.json`. rerun: `src/codegen/textual/__tests__/ebnfHints.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-16 23:25

## 2026-12-17 — ticket: JjSem Fragments view: draw a chain x.f ?? y.g ?? T, which compiles and is not drawn yet
**Ticket**: A chain `x.f ?? y.g ?? T` (R-OPS-68) compiles: the desugarer nests the `case`, folded per object, and Pascal-0's test «a chain: i.else ?? i.then ?? final nests» is green. The Fragments view does not draw it: `targetEnds` in `opsemFragments.ts` (about line 640) refuses a fallback that is itself a choice or touches a list, and the card reads «Not drawn yet: the fallback of i.else is a chain or touches a list: not drawn yet», with no graph and no edit bar on that card. Expected: one choice node per link of the chain, each «absent» exit going into the next choice, the last into the ends of `T`; the Model view keeping, per object, the one exit taken (`altHolds` in compose already reads one choice per arc). Measure with a fixture that chains two optional slots, and check the bar's Fallback on an inner link.
**Priority**: low
**Found in**: P-2026-12-16-2202

## 2026-12-17 — feat: x.f ?? T, the explicit choice on an optional slot in JjSem fragments (P-2026-12-16-2202)
**Prompt**: `claude_2026-12-16_2202_prompt_jjsem_optional_slot.md`, Phase 2 after the GO of chat C-2026-12-16-1112 on the discovery: `x.f ?? T` as a fragment target, resolved at compile time; `fragment-optional` at a 0..1 slot target with the fallback as fix; the choice node and the bar's Fallback; Create fragments extended; Pascal-0 `If` back to a fragment.
**Files touched**: discovery `799a0f924`; `opsemTypes.ts`, `opsemParse.ts`, `opsemDesugar.ts`, `opsemFragments.ts`, `opsemRename.ts`, `opsemPatch.ts`, `pascal0.frag.opsem` and the tests of `src/model/opsem` (`63b16c30e`); `opsemFragLayout.ts`, `OpsemGraphView.tsx`, `OpsemGraphView.scss`, `opsemOptionalSlot.test.ts` (`03382b347`); `TextualTab.tsx`, `syntaxRecord.test.ts` (`32147ad3c`); probe `jjsem-optional-slot-probe.ts`, four crops (`6c6033b54`); `docs/decisions.md` R-OPS-68..72 (`0646ecda3`).
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. More than five files, the 13 items of discovery §8 listed above; beyond them `syntaxRecord.test.ts`, the new `opsemOptionalSlot.test.ts`, the crop `jjsem_optional_slot_error_problems.png`, and a 60 s timeout on that file's fixture scan.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Probe ALL GREEN, 21 checks, 0 page errors. Mutants red then reverted: fallback ignored, run-time choice. nuXmv same verdicts. 5 known reds in requiredRepeats; 13 timeouts at load ~30 green alone. Ticket: the chain in the view; its board card skipped (missing project scope). Hand-drawn metamodels: every single slot is 0..1, see R-OPS-69.
**Prompt document name**: 2026-12-16 22:02
Follow-up 2026-12-17 (Alfonso 13:49, «la sola etichetta `null` su `i.else ??`»): the choice labels only its exit to the fallback, `null`; the exit to `x.f` has none and still selects the arc (test and probe, 23 checks ALL GREEN); R-OPS-70 corrected in place. Code `4d83109bf`.

## 2026-12-17 — merge: jjsem-optional-slot into alfonso-frontend-jjtl (P-2026-12-17-1421)
**Prompt**: `claude_2026-12-17_1421_prompt_merge_jjsem-optional-slot.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-optional-slot` at `ccbdb086a` into `alfonso-frontend-jjtl`, merge base `5c6ee2dba`, 10 commits on the branch side.
**Files touched**: merge `bb18c0c1c`: 26 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_optional_slot_bar.png`, `docs/discovery/crops/jjsem_optional_slot_choice.png`, `docs/discovery/crops/jjsem_optional_slot_error.png`, `docs/discovery/crops/jjsem_optional_slot_error_problems.png`, `docs/discovery/discovery_2026-12-16_jjsem_optional_slot.md`, `docs/discovery/index/discovery_2026-12-16_jjsem_optional_slot.jsonl`, `docs/log-inbox/object-layer.md`, and 18 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `bb18c0c1c` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19049 tests in 763 files, scope full, 0 red at import, hooks 1150; 11 failed; inherited red: src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/ebnfDelta.test.ts, src/codegen/textual/__tests__/lowerBound.test.ts, src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: passed, chat C-2026-12-16-1112, unattended: the chat read the diff and the crop jjsem_optional_slot_choice.png (one label, null); probe 23 checks green; no new red
**Notes**: Rollback tag `pre-jjsem-optional-slot` on `e7d62ca87` (RC-31). Union: `docs/log-inbox/object-layer.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-17-1421/result.json`.
**Prompt document name**: 2026-12-17 14:21

## 2026-12-17 — discovery: JjSem fragments as extended state machines (P-2026-12-17-2347)
**Prompt**: P-2026-12-17-2347, read-only discovery of R-OPS-73..80: the position after a part (Q1..Q3, with prototype), `[else]`, the drawing old to new, edit bar and rows to amend, layout, band, run overlay, slices.
**Files touched**: `07f5c6616` `docs/discovery/discovery_2026-12-17_jjsem_fragments_esm.md` (new) and its findings sidecar `docs/discovery/index/discovery_2026-12-17_jjsem_fragments_esm.jsonl` (new); this inbox; the Status of the prompt file. No source file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Recommended option 1, a compiler-made pc literal per guarded part. Prototype in /tmp (removed; copy in ~/.jjodel-lanes/P-2026-12-17-2347/proto/): edge 23=23, goldbach 825=825, same nuXmv verdicts; with R-OPS-77 20=20, 710=710. Two sessions (context ceiling): 5d7fa655, 0f38f2b0. Six questions for Alfonso in report §12.
**Prompt document name**: 2026-12-17 23:47

## 2026-12-18 — merge: jjsem-fragments-esm into alfonso-frontend-jjtl (P-2026-12-18-0811)
**Prompt**: `claude_2026-12-18_0811_prompt_merge_jjsem-fragments-esm.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-fragments-esm` at `1b56b4bfe` into `alfonso-frontend-jjtl`, merge base `da1c80074`, 3 commits on the branch side.
**Files touched**: merge `79ce20e22`: 4 files from the branch side (`docs/discovery/discovery_2026-12-17_jjsem_fragments_esm.md`, `docs/discovery/index/discovery_2026-12-17_jjsem_fragments_esm.jsonl`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-17_2347_prompt_jjsem_fragments_esm_discovery.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `79ce20e22` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 1556 tests in 44 files, scope scripts, 0 red at import, hooks 1150; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: docs only: discovery report, findings, log entry; no code changed, nothing to see in the app
**Notes**: Rollback tag `pre-jjsem-fragments-esm` on `2537bf4c9` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-18-0811/result.json`.
**Prompt document name**: 2026-12-18 08:11

## 2026-12-18 — feat: the rules form draws the else of an optional slot (P-2026-12-18-0815)
**Prompt**: `claude_2026-12-18_0815_prompt_jjsem_else_drawn.md`, single phase on discovery P-2026-12-17-2347 F8: `case i.else of Stmt s: initial(s) ; else: final(i)` drew the arm only; on a 0..1 slot (R-OPS-69) the evaluator of `opsemFragments.ts` now gives present and null, drawn through the choice of R-OPS-70.
**Files touched**: `74f0b9e34`: `opsemFragments.ts`, `opsemOptionalSlot.test.ts`, new `scripts/probe/jjsem-else-drawn-probe.ts`, crops `jjsem_else_drawn_before.png`, `jjsem_else_drawn_after.png`; docs commit: `docs/decisions.md` R-OPS-82, the prompt's `Status:`, this inbox.
**Outcome**: ✅ completed
**Corregge**: 2026-12-16 22:02
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: yes. Eight files with the docs (RC-11), listed above. The probe file was not named. In `opsemFragments.ts`, beyond 364-365, the generated `initial` of a sub-position read as that position, needed by acceptance 1 (R-OPS-82).
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Cards: 63 of 64 byte-identical over the ten texts of tiny, tiny2..4 and Pascal-0; only the rules-form If changes (ghosts initial(i.then), initial(i.else) became then, else and final via the choice). Mutants red then reverted: null side dropped, optional on a required slot (3 red each). Probe ALL GREEN both runs. Gates: typecheck 0, build 0, check:scripts 0; 5 known reds of requiredRepeats; lowerBound timed out under load, 14/14 alone.
**Prompt document name**: 2026-12-18 08:15

## 2026-12-18 — ticket: For composes differently from the Model view on Pascal-0
**Ticket**: on `edge.pas` and `goldbach.pas` the fragment form `pascal0.frag.opsem` composes For's rule 10 as `s_t23 → done` (goldbach) where `opsemGraph` gives `null → done`; R-OPS-22 holds on the other four programs. Measured on the trunk file, before P-2026-12-18-0815; pinned in `opsemOptionalSlot.test.ts` (R-OPS-22 test, list of the agreeing programs).
**Priority**: medium
**Found in**: P-2026-12-18-0815

## 2026-12-18 — merge: jjsem-else-drawn into alfonso-frontend-jjtl (P-2026-12-18-0839)
**Prompt**: `claude_2026-12-18_0839_prompt_merge_jjsem-else-drawn.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-else-drawn` at `a7e8344bd` into `alfonso-frontend-jjtl`, merge base `2537bf4c9`, 5 commits on the branch side.
**Files touched**: merge `c126665d8`: 8 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_else_drawn_after.png`, `docs/discovery/crops/jjsem_else_drawn_before.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-18_0815_prompt_jjsem_else_drawn.md`, `frontend/scripts/probe/jjsem-else-drawn-probe.ts`, `frontend/src/codegen/textual/ui/__tests__/opsemOptionalSlot.test.ts`, `frontend/src/model/opsem/opsemFragments.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `c126665d8` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19069 tests in 764 files, scope full, 0 red at import, hooks 1150; 7 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: crop jjsem_else_drawn_after.png read by the chat: If in rules form, connected, the null way reaches the final
**Notes**: Rollback tag `pre-jjsem-else-drawn` on `fca5089f4` (RC-31). Union: `docs/log-inbox/object-layer.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-18-0839/result.json`.
**Prompt document name**: 2026-12-18 08:39

## 2026-12-18 — feat: JjSem, Compound of Pascal-0 is its list; no stuck warning on an unreached position (P-2026-12-17-2346)
**Prompt**: P-2026-12-17-2346: R-OPS-77 in the Pascal-0 fixture, `fragment Compound c { initial -> c.stmts ... }`, step counts measured, empty and nested compounds against the self form, probe, crops, project file regenerated; GO 08:10 (option A) for R-OPS-81 in `opsemCompile.ts`, GO option B for the Fragments view
**Files touched**: `d418cd34f` `pascal0.frag.opsem`, `pascal0.test.ts`, `opsemCompile.ts`, `opsemCompile.test.ts`; `17dd6d97d` `frontend/scripts/probe/fixtures/Pascal-0.jjodel`; `80abaaac4` `docs/decisions.md` (R-OPS-81); docs commit: crops `jjsem_compound_{card,fragments,run_end}.png`, Status line of the prompt; this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. `opsemCompile.ts` and `opsemCompile.test.ts` added by Alfonso's GO 2026-12-18 08:10 after the lane's question; above five files in all (RC-11): the four of `d418cd34f`, the project file, `decisions.md`, three crops, the prompt's Status line, this inbox.
**Layer Impact Report**: not-required
**Smoke visivo**: passato — probe on port 3746 run twice after the fix: Goldbach 710 steps with the nine values (A fill, A Random, B from the file), divzero halts at 5, no stuck hint, 0 page errors; the one FAIL of both is the known pascal0_app_run_end.png screenshot timeout (GO: go on)
**Notes**: goldbach 825 to 710, edge 23 to 20, begin end alone 1 to 0, as R-OPS-77; 15 programs end as with c -> c.stmts, closures and JjEL. R-OPS-81: program, trace, dyn, .smv hash as on da1c80074 (tiny, goldbach). Mutants red, reverted: no final(c.stmts), wrong steps, trunk compiler, never warn. opsem 404/404, consumers 255/255, typecheck 0, build 0, nuXmv same; Check B known red. R-OPS-77 table not on trunk: programs by the lane.
**Prompt document name**: 2026-12-17 23:46

**Ticket** (open point, handed to slice B1 of P-2026-12-17-2347, R-OPS-73; Alfonso's GO option B): the Fragments view still draws the Compound's self node `c`, isolated, no arc touching it (`opsemFragments.ts:605` adds `self` to every non-frame fragment). The entry into the list is drawn right; crop `docs/discovery/crops/jjsem_compound_card.png`. The node goes with the new drawing.

## 2026-12-18 — merge: jjsem-compound-list into alfonso-frontend-jjtl (P-2026-12-18-0902)
**Prompt**: `claude_2026-12-18_0902_prompt_merge_jjsem-compound-list.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-compound-list` at `9e682e25a` into `alfonso-frontend-jjtl`, merge base `da1c80074`, 5 commits on the branch side.
**Files touched**: merge `c4ff051d8`: 11 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_compound_card.png`, `docs/discovery/crops/jjsem_compound_fragments.png`, `docs/discovery/crops/jjsem_compound_run_end.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-17_2346_prompt_jjsem_compound_list.md`, `frontend/scripts/probe/fixtures/Pascal-0.jjodel`, `frontend/src/model/opsem/__tests__/fixtures/pascal0/pascal0.frag.opsem`, and 3 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Gates on `c4ff051d8` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19076 tests in 764 files, scope full, 0 red at import, hooks 1150; 11 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; new red: src/codegen/textual/ui/__tests__/opsemOptionalSlot.test.ts; rerun at load 7.1 after 481 s waiting for the load, 58.36/146.2 during the after-suite, under the tree lock and the suite slot: src/codegen/textual/ui/__tests__/opsemOptionalSlot.test.ts still red alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: crops jjsem_compound_card and run_end read by the chat: Goldbach ends at step 710, no warnings; the isolated node c is a known point for the new drawing
**Notes**: Blocked (red: vitest), resolved: 2026-12-18 09:29 · chat C-2026-12-16-1112 · the one new red, opsemOptionalSlot.test.ts (P-2026-12-18-0815), expected the rule numbers r3 and r4 of If; Compound has no rule after R-OPS-77, so they are r2 and r3. Test updated in the next commit, 42 of 42 green with pascal0.test.ts. Rollback tag `pre-jjsem-compound-list` on `d7c7dd41d` (RC-31). Union: `docs/decisions.md`, `docs/log-inbox/object-layer.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-18-0902/resul...
**Prompt document name**: 2026-12-18 09:02

## 2026-12-18 — feat: JjSem guards, effects and [else] on the arcs that leave a part (P-2026-12-18-0816)
**Prompt**: `claude_2026-12-18_0816_prompt_jjsem_guarded_part_exit.md`: the position after a part made by the compiler, several guarded arcs out of a part, `[else]`, the name `for #1 · after body`; Pascal-0's For without `f.[active]`. Five steps of the GO of 10:07, two sessions (context ceiling).
**Files touched**: `678341378` opsemTypes, opsemParse, opsemDesugar, opsemCompile, pascal0.frag.opsem, pascal0/opsemParse/opsemPartExit tests; `7e7b2bd7c` simOlRuns.ts, simOlPartExit.test.ts; `7db248413` opsemGraph.ts, opsemFragments.ts, opsemPartExitViews.test.ts; `6eccc79e9` Pascal-0.jjodel, jjsem-part-exit-probe.ts, crops jjsem_part_exit_{panel,full}.png; `1790f082e` decisions.md (R-OPS-83..85), the prompt's Status; this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes: 19 files, above five. Beyond the DOVE: opsemGraph.ts and opsemFragments.ts (GO 10:07: Model view node, Fragments label, and opsemCompose resolving the part's final to the position after it), the new tests opsemPartExit, simOlPartExit, opsemPartExitViews, the new probe jjsem-part-exit-probe.ts, one opsemParse test rewritten.
**Layer Impact Report**: not-required
**Smoke visivo**: passato — probe on 3748: pascal0-app regenerated the file (Goldbach 710, nine values, A and B; known run_end screenshot timeout), jjsem-part-exit ALL GREEN, rests at step 16 on `for #1 · after body`
**Notes**: Byte identity on 28 fingerprints vs 6f9f39384; nuXmv same verdicts. Mutants 1 and 2 emulated by a compiler fusion (no if-then-else on pc in the core). Open for Alfonso: at(id) unchanged, so a breakpoint on a For line stops at entry only. Gates: typecheck 0, build 0; suites red only on the 5 known requiredRepeats, timeouts under load green alone. fragment-no-else on no fixture (only the old For, inline).
**Prompt document name**: 2026-12-18 08:16

## 2026-12-18 — merge: jjsem-guarded-part-exit into alfonso-frontend-jjtl (P-2026-12-18-1106)
**Prompt**: `claude_2026-12-18_1106_prompt_merge_jjsem-guarded-part-exit.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-guarded-part-exit` at `68953f742` into `alfonso-frontend-jjtl`, merge base `c80034945`, 7 commits on the branch side.
**Files touched**: merge `db0d315d5`: 20 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_part_exit_full.png`, `docs/discovery/crops/jjsem_part_exit_panel.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-18_0816_prompt_jjsem_guarded_part_exit.md`, `frontend/scripts/probe/fixtures/Pascal-0.jjodel`, `frontend/scripts/probe/jjsem-part-exit-probe.ts`, `frontend/src/codegen/textual/ui/__tests__/opsemPartExitViews.test.ts`, and 12 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `db0d315d5` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19103 tests in 767 files, scope full, 0 red at import, hooks 1150; 8 failed; inherited red: src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: crop jjsem_part_exit_full.png read by the chat: the panel rests on for #1 after body, the For line marked, values shown
**Notes**: Rollback tag `pre-jjsem-guarded-part-exit` on `c80034945` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-18-1106/result.json`.
**Prompt document name**: 2026-12-18 11:06

## 2026-12-18 — feat: JjSem, a breakpoint on a For stops at every turn (P-2026-12-18-1350)
**Prompt**: `claude_2026-12-18_1350_prompt_jjsem_breakpoint_each_turn.md`: a breakpoint on a statement also holds at the positions after its parts, so on Pascal-0's For it stops at the entry and after every turn, as before R-OPS-85; Verify and reach keep at(id). Unattended, single phase.
**Files touched**: `9eace72b8` simOlRuns.ts (olBreakpointCondition), simBridge.ts (olReadWatches, OlWatchReader.trace), simOlBreakpointTurn.test.ts; `f1245cbca` scripts/probe/jjsem-breakpoint-turn-probe.ts; `9273702af` decisions.md (R-OPS-86, R-OPS-87), crop jjsem_breakpoint_turn.png, the prompt's Status; this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes: 7 files, above five: the three code files of the DOVE, the new probe jjsem-breakpoint-turn-probe.ts (acceptance), decisions.md, the crop, the prompt's Status, this inbox. textDebug.ts unchanged: its regex has a twin in simOlRuns.ts (R-GEN-2, no runtime import of codegen from the bridge).
**Layer Impact Report**: not-required
**Smoke visivo**: passato — probe on 3749, ALL GREEN: gutter click on the For line stores at("<For id>"), Debug Play stops at steps 1 (for #1), 16 and 45 (for #1 · after body), each a breakpoint hit
**Notes**: Goldbach: 15 stops at the same steps as the old For inline; While, Repeat, If byte-identical and same stops; mutant (connectors ignored) 3 red, reverted. Nested For: inner and outer rests one step apart, two stops. Gates: typecheck 0, build 0, sim+opsem+textual ui 1673/1673; objectLayer 6 red under load, 4 files green alone. Probe uses Debug Play: Run ignores breakpoints by design.
**Prompt document name**: 2026-12-18 13:50

## 2026-12-18 — merge: jjsem-breakpoint-turn into alfonso-frontend-jjtl (P-2026-12-18-1415)
**Prompt**: `claude_2026-12-18_1415_prompt_merge_jjsem-breakpoint-turn.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-breakpoint-turn` at `7e1a082d9` into `alfonso-frontend-jjtl`, merge base `d2221aefa`, 4 commits on the branch side.
**Files touched**: merge `d8d761d0e`: 8 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_breakpoint_turn.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-18_1350_prompt_jjsem_breakpoint_each_turn.md`, `frontend/scripts/probe/jjsem-breakpoint-turn-probe.ts`, `frontend/src/components/editor-v2/sim/__tests__/simOlBreakpointTurn.test.ts`, `frontend/src/components/editor-v2/sim/simBridge.ts`, `frontend/src/components/editor-v2/sim/simOlRuns.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `d8d761d0e` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19110 tests in 768 files, scope full, 0 red at import, hooks 1150; 7 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; not as expected: src/codegen/ui/__tests__/templatePreview.test.ts, src/components/editor-v2/__tests__/onlyRenderVisible.test.ts, src/components/editor-v2/viewpoint/ir/__tests__/irEdgeEnds.test.ts, src/jjscript/__tests__/parser.test.ts, src/jjtl/executor/__tests__/resolution-fallbacks.test.ts; rerun at load 14.38 after 0 s waiting for the load, 99.18/24.64 during the after-suite, under the tree lock and the suite slot: src/codegen/ui/__tests__/templatePreview.test.ts, src/components/editor-v2/__tests__/onlyRenderVisible.test.ts, src/components/editor-v2/viewpoint/ir/__tests__/irEdgeEnds.test.ts, src/jjscript/__tests__/parser.test.ts, src/jjtl/executor/__tests__/resolution-fallbacks.test.ts, src/pages/components/__tests__/recentImports.test.ts, src/services/__tests__/CanvasExportService.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: crop jjsem_breakpoint_turn.png read by the chat: stop at step 45 on for #1 after body, reported as a breakpoint hit
**Notes**: Rollback tag `pre-jjsem-breakpoint-turn` on `d2221aefa` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-18-1415/result.json`. rerun: `src/codegen/ui/__tests__/templatePreview.test.ts`, `src/components/editor-v2/__tests__/onlyRenderVisible.test.ts`, `src/components/editor-v2/viewpoint/ir/__tests__/irEdgeEnds.test.ts`, `src/jjscript/__tests__/parser.test.ts`, `src/jjtl/executor/__tests__/resolution-fallbacks.test.ts`, `src/pages/components/__tests__/recentImports.test.ts`, `s...
**Prompt document name**: 2026-12-18 14:15

## 2026-12-18 — feat: JjSem Fragments view, each card opens with the band of its EBNF rule (P-2026-12-18-1351)
**Prompt**: `claude_2026-12-18_1351_prompt_jjsem_fragment_band.md`, single phase on discovery P-2026-12-17-2347 §9 (slice B3, R-OPS-78): title, `extends X` or `frame` on the right, the rule of the class under them, read from the current grammar.
**Files touched**: `73d58f184` new `ui/opsemFragBand.ts` and its test (+1 case in `6039b1bc8`); `aa3b1662b` `OpsemGraphView.tsx`, `OpsemGraphView.scss`, `TextualTab.tsx`; `c1a7d45d3` new `scripts/probe/jjsem-fragment-band-probe.ts`; `3ad87803b` crops `jjsem_fragment_band_view.png`, `_wrapped.png`, `docs/decisions.md` R-OPS-88, R-OPS-89, the prompt's `Status:`; this inbox.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Eleven files with the docs (RC-11), listed above. The probe file was not named; it is the acceptance's probe. `opsemFragLayout.ts` and `opsemFragments.ts` not touched: `contain: inline-size` keeps the band out of the card width (R-OPS-89).
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Probe ALL GREEN: seven bands equal pascal0.ebnf up to the comment, marks, no widening, wraps only between items (If, While, For, Assign on 2 lines), click selects nothing, stored EBNF edited live. Mutants (feature ranges, white-space squeeze) red then reverted. Gates: typecheck 0, build 0, check:scripts 0; textual+opsem: 5 known reds of requiredRepeats, cascade timeout; 5 files timed out under load, 184/184 alone.
**Prompt document name**: 2026-12-18 13:51

## 2026-12-18 — merge: jjsem-fragment-band into alfonso-frontend-jjtl (P-2026-12-18-1548)
**Prompt**: `claude_2026-12-18_1548_prompt_merge_jjsem-fragment-band.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-fragment-band` at `c28ef28bf` into `alfonso-frontend-jjtl`, merge base `d2221aefa`, 7 commits on the branch side.
**Files touched**: merge `d528482fd`: 11 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_fragment_band_view.png`, `docs/discovery/crops/jjsem_fragment_band_wrapped.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-18_1351_prompt_jjsem_fragment_band.md`, `frontend/scripts/probe/jjsem-fragment-band-probe.ts`, `frontend/src/codegen/textual/ui/OpsemGraphView.scss`, `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, and 3 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `d528482fd` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19121 tests in 769 files, scope full, 0 red at import, hooks 1150; 18 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; new red: scripts/gates/__tests__/checkDocs.test.ts, scripts/gates/__tests__/findings-index.test.ts, scripts/hooks/__tests__/laneRunDirect.test.ts, scripts/hooks/__tests__/laneRunHandoffChecks.test.ts, scripts/hooks/__tests__/laneRunLock.test.ts, src/codegen/textual/__tests__/completion.test.ts, src/codegen/textual/__tests__/ebnfHints.test.ts, src/codegen/textual/__tests__/lowerBound.test.ts; rerun at load 5.07 after 300 s waiting for the load, 23.31/113.95 during the after-suite, under the tree lock and the suite slot: scripts/gates/__tests__/checkDocs.test.ts, scripts/gates/__tests__/findings-index.test.ts, scripts/hooks/__tests__/laneRunDirect.test.ts, scripts/hooks/__tests__/laneRunHandoffChecks.test.ts, scripts/hooks/__tests__/laneRunLock.test.ts, src/codegen/textual/__tests__/completion.test.ts, src/codegen/textual/__tests__/ebnfHints.test.ts, src/codegen/textual/__tests__/lowerBound.test.ts, src/codegen/textual/ui/__tests__/opsemOptionalSlot.test.ts, src/model/opsem/__tests__/opsemDesugar.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: crop jjsem_fragment_band_view.png read by the chat: seven bands as in main.html, long rules wrapped, cards not widened
**Notes**: Rollback tag `pre-jjsem-fragment-band` on `1541c54d8` (RC-31). Union: `docs/decisions.md`, `docs/log-inbox/object-layer.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-18-1548/result.json`. rerun: `scripts/gates/__tests__/checkDocs.test.ts`, `scripts/gates/__tests__/findings-index.test.ts`, `scripts/hooks/__tests__/laneRunDirect.test.ts`, `scripts/hooks/__tests__/laneRunHandoffChecks.test.ts`, `scripts/hooks/__tests__/laneRunLock.test.ts`, `src/codegen/textual/__tests__/completion.test.ts`,...
**Prompt document name**: 2026-12-18 15:48

## 2026-12-18 — feat: JjSem fragments, orthogonal layout as a pure module (P-2026-12-18-1352)
**Prompt**: `claude_2026-12-18_1352_prompt_jjsem_fragment_router.md`, slice B2 of P-2026-12-17-2347: the layout of the new fragment drawing as a pure module with tests, not wired to the view, a dev render script and crops beside `main.html`. Unattended, two sessions (context ceiling, handoff at `d2221aefa`).
**Files touched**: `f3d75ea84`: `frontend/src/codegen/textual/ui/opsemFragRoute.ts`, `frontend/src/codegen/textual/ui/__tests__/opsemFragRoute.fixtures.ts`, `frontend/src/codegen/textual/ui/__tests__/opsemFragRoute.test.ts`, `frontend/scripts/jjsem-fragment-router-render.ts`; docs commit: `docs/decisions.md` (R-OPS-90, R-OPS-91), `docs/discovery/crops/jjsem_fragment_router_{if,while,block,compound,assign,repeat,for,stress}.png`, the prompt's Status, this inbox.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. The view is untouched (no import of the module in `src`). Gates: `src/codegen/textual/ui` 5 files, 263 tests green (69 new); typecheck exit 0; build exit 0; check:scripts PASS 204 files.
**Out-of-scope changes**: yes: 13 files across two commits, all declared by the prompt (4 code, 8 crops, decisions; prompt Status and inbox apart).
**Layer Impact Report**: not-required
**Smoke visivo**: passato — crops read by the agent: the seven Pascal-0 cards clean beside main.html; For keeps top to bottom, its `true / ...` label left of a short segment; fan-out 8 turns left to right, its merges loop over the final
**Notes**: Mutations: label collision check dropped, 11 red; obstacle avoidance dropped, 2 red; both reverted. Survivors: `endsInside` dropped and CROSS = 0 stay green, as the side search and the merge of arcs into one node already avoid crossings on every input. While's back arc enters `w` from below: going round on the left would cross w to final (R-OPS-90). Measures in R-OPS-90/87.
**Prompt document name**: 2026-12-18 13:52

## 2026-12-18 — feat: JjSem fragment router, the look of main.html (P-2026-12-18-1352, second round)
**Prompt**: second round of `claude_2026-12-18_1352_prompt_jjsem_fragment_router.md`, asked by the chat after it read the crops: ports in the middle of a side or shared evenly, loop nodes on the axis with the exit beside, rank gaps no larger than the labels need, guards centred 8 px over their segment, the app's arrow heads in the script. Unattended, two sessions (context ceiling, handoff at `5fe299742`).
**Files touched**: `ef8289b17`: `frontend/src/codegen/textual/ui/opsemFragRoute.ts`, `frontend/src/codegen/textual/ui/__tests__/opsemFragRoute.test.ts`, `frontend/scripts/jjsem-fragment-router-render.ts`; `5c8723417`: `docs/decisions.md` (R-OPS-90, R-OPS-91 bodies), `docs/discovery/crops/jjsem_fragment_router_{if,while,block,compound,assign,repeat,for,stress}.png`, the prompt's Status; this inbox.
**Outcome**: ✅ completed
**Corregge**: 2026-12-18 13:52
**Causa**: —
**Regressions**: no. The view is untouched. Gates: `src/codegen/textual/ui` 5 files, 269 tests green; typecheck exit 0; build exit 0; check:scripts exit 0. One stress test rewritten to the stated rule: the ghost now continues the axis, its sibling final beside the test.
**Out-of-scope changes**: yes: 14 files across three commits, all declared by the prompt's scope (3 code, 8 crops, decisions, prompt Status, inbox).
**Layer Impact Report**: not-required
**Smoke visivo**: passato — crops read by the agent: If, While, Repeat in the shapes of main.html (final beside the test, way back W to W, guards centred over their line); For top to bottom with test, body, connector on the axis; stress clean, fan-out 8 with 4 crossings reported
**Notes**: Mutations: shareOffsets all at the middle, 2 red; guard 4 px higher, 12 red; both reverted. Times, min of 5 runs at load average 50 to 116: repo fragments at most 33 ms (tiny4 For), fan-out 8 570 ms. tiny4 For now top to bottom (290x510) through a side-pair search on fragments up to 12 arcs. Measures in R-OPS-90/91.
**Prompt document name**: 2026-12-18 13:52

## 2026-12-18 — merge: jjsem-fragment-router into alfonso-frontend-jjtl (P-2026-12-18-1623)
**Prompt**: `claude_2026-12-18_1623_prompt_merge_jjsem-fragment-router.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-fragment-router` at `c2ec8a5ce` into `alfonso-frontend-jjtl`, merge base `d2221aefa`, 7 commits on the branch side.
**Files touched**: merge `e71a64973`: 15 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_fragment_router_assign.png`, `docs/discovery/crops/jjsem_fragment_router_block.png`, `docs/discovery/crops/jjsem_fragment_router_compound.png`, `docs/discovery/crops/jjsem_fragment_router_for.png`, `docs/discovery/crops/jjsem_fragment_router_if.png`, `docs/discovery/crops/jjsem_fragment_router_repeat.png`, `docs/discovery/crops/jjsem_fragment_router_stress.png`, and 7 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `e71a64973` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19185 tests in 768 files, scope full, 0 red at import, hooks 1146; 60 failed; inherited red: scripts/gates/__tests__/awaitCounter.test.ts, scripts/hooks/__tests__/checkTriggers.test.ts, scripts/hooks/__tests__/laneRunHandoffChecks.test.ts, scripts/hooks/__tests__/laneUsage.test.ts, src/codegen/target/js/__tests__/printer.differential.test.ts, src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/completion.test.ts, src/codegen/textual/__tests__/containedSeparator.test.ts; new red: scripts/hooks/__tests__/laneRun.test.ts, scripts/hooks/__tests__/laneRunDirect.test.ts, scripts/hooks/__tests__/laneRunSuiteCache.test.ts, scripts/hooks/__tests__/laneRunVerifiedGates.test.ts, src/codegen/textual/__tests__/ebnfDelta.test.ts, src/codegen/textual/__tests__/ebnfDiagnostics.test.ts, src/codegen/textual/__tests__/ebnfInverse.test.ts, src/codegen/textual/__tests__/requiredParts.test.ts; not as expected: scripts/hooks/__tests__/laneObjective.test.ts, src/components/editor-v2/hooks/__tests__/createDraw.test.ts, src/components/editor-v2/hooks/__tests__/linkInstance.test.ts, src/components/editor-v2/utils/__tests__/edgeLanes.test.ts, src/components/editor-v2/viewpoint/authoring/__tests__/graphVertexCornerRadius.test.ts; rerun at load 7.31 after 300 s waiting for the load, 36.83/93.17 during the after-suite, under the tree lock and the suite slot: scripts/hooks/__tests__/laneObjective.test.ts, scripts/hooks/__tests__/laneRun.test.ts, scripts/hooks/__tests__/laneRunDirect.test.ts, scripts/hooks/__tests__/laneRunSuiteCache.test.ts, scripts/hooks/__tests__/laneRunVerifiedGates.test.ts, src/codegen/textual/__tests__/ebnfDelta.test.ts, src/codegen/textual/__tests__/ebnfDiagnostics.test.ts, src/codegen/textual/__tests__/ebnfInverse.test.ts, src/codegen/textual/__tests__/requiredParts.test.ts, src/components/editor-v2/hooks/__tests__/createDraw.test.ts, src/components/editor-v2/hooks/__tests__/linkInstance.test.ts, src/components/editor-v2/utils/__tests__/edgeLanes.test.ts, src/components/editor-v2/viewpoint/authoring/__tests__/graphVertexCornerRadius.test.ts, src/components/editor-v2/viewpoint/authoring/__tests__/irPanelS4a.test.ts, src/components/editor-v2/viewpoint/derive/__tests__/viewpointDerivation.test.ts, src/components/scripts/__tests__/projectScripts.test.ts, src/jjtl/__tests__/jjel-path-parity.test.ts, src/jjtl/executor/__tests__/failed-run-no-target.test.ts, src/model/objectLayer/__tests__/tlm2syncrtl.refinement.test.ts, src/model/opsem/__tests__/opsemRename.test.ts, src/model/opsem/__tests__/tiny2.oracle.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: crops for/if/while/repeat read by the chat, shapes as in main.html; the 18 red files labelled inherited rerun alone at low load: 17 green, only the 5 known of requiredRepeats red
**Notes**: Rollback tag `pre-jjsem-fragment-router` on `5bf382d4d` (RC-31). Union: `docs/decisions.md`, `docs/log-inbox/object-layer.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-18-1623/result.json`. rerun: `scripts/hooks/__tests__/laneObjective.test.ts`, `scripts/hooks/__tests__/laneRun.test.ts`, `scripts/hooks/__tests__/laneRunDirect.test.ts`, `scripts/hooks/__tests__/laneRunSuiteCache.test.ts`, `scripts/hooks/__tests__/laneRunVerifiedGates.test.ts`, `src/codegen/textual/__tests__/ebnfDelta.test....
**Prompt document name**: 2026-12-18 16:23

## 2026-12-18 — feat: JjSem Fragments view, the new drawing (P-2026-12-18-1555)
**Prompt**: `claude_2026-12-18_1555_prompt_jjsem_fragment_drawing.md`: the cards of the Fragments view drawn as `main.html` / `notation.html` on the router, editable as today; `opsemPatch.ts` extended for guards and effects out of a part. Unattended, four sessions (discovery, then context ceilings, handoffs at `b62cd478d` and `f8c97ba3c`).
**Files touched**: `b62cd478d`: `opsemFragDraw.ts` and its test; `7182c20af`: `OpsemGraphView.tsx`/`.scss`; `f482867f1`: `opsemFragLayout.ts` and its tests; `f8c97ba3c`: `src/model/opsem/opsemPatch.ts` and its test, `opsemFragLayout.ts`, `opsemPartExitViews.test.ts`; `cf2e5faad`: `opsemFragLayout.ts` (wire-guard box), `opsemFragDraw.test.ts`; `d79ed6741`: `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts`, crops `docs/discovery/crops/jjsem_fragment_drawing_{pascal0,if,for_connector,tiny4,rules}.png`; `1b0f0512d`: the view's dead imports; closing commit: `docs/decisions.md` (R-OPS-92..94), the prompt's Status, this inbox. All under `frontend/src/codegen/textual/ui/` unless named.
**Outcome**: ⚠️ partial
**Corregge**: 2026-12-18 15:55
**Causa**: —
**Regressions**: no. Gates: `src/codegen/textual` + `src/model/opsem` 81 files, 2468 passed, 5 failed (the known `requiredRepeats` reds); typecheck exit 0; build exit 0; check:scripts exit 0. `opsemCompose` untouched. Old-shape tests rewritten, none dropped (list in the closing report).
**Out-of-scope changes**: no. `opsemPatch.ts` is the one `src/model/opsem` file the prompt allows.
**Layer Impact Report**: not-required
**Smoke visivo**: passato — probe ALL GREEN on port 3745 (Pascal-0 by clicks: edit test, guarded arc out of the For connector, guard edit, Fallback of If, undo each; tiny4 fragments; rules form read-only); crops read by the agent
**Notes**: Partial: `fragmentLayout` is drawn by no view but stays, `// TODO: cleanup`, while 26 shape tests call it. Wire final from a connector now asks for the guard (an unguarded arc beside guarded ones is `fragment-unguarded`). The rules-form crop draws the same cards as the fragments crop: open. Mutations red then reverted: null arc of `??` (3), connector unselectable (1), guard on the wrong arc (10).
**Prompt document name**: 2026-12-18 15:55

## 2026-12-19 — feat: JjSem fragment drawing, routing budget and named exits (P-2026-12-18-2335)
**Prompt**: `claude_2026-12-18_2335_prompt_jjsem_fragment_drawing_refinements.md`: a deterministic work budget per card (no card above 300 ms, written cards unchanged), named exits on derived cards, the rules crop question, crops without the empty lower half. Unattended, one session.
**Files touched**: `ccd829cbe`: `opsemFragRoute.ts`, `__tests__/opsemFragDraw.test.ts`; `826cdfbdf`: `opsemFragDraw.ts`, `OpsemGraphView.tsx`, the test; `c97a852f8`: `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts`, crops `docs/discovery/crops/jjsem_fragment_drawing_{pascal0,if,for_connector,tiny4,rules,rules_if}.png`; `6b324c884`: the test (timeout); docs commit: `docs/decisions.md` (R-OPS-92), Status of P-2026-12-18-1555 and P-2026-12-18-2335; this inbox. Code under `frontend/src/codegen/textual/ui/`.
**Outcome**: ✅ completed
**Corregge**: 2026-12-18 15:55
**Causa**: —
**Regressions**: no. Gates: `src/codegen/textual` + `src/model/opsem` 81 files, 2478 passed, 5 failed (the known `requiredRepeats`) plus one 15 s timeout of the new test, fixed in `6b324c884`; a rerun at load 46 timed out 3 tests (one in `cascade.test.ts`), green alone; typecheck exit 0; build exit 0; check:scripts exit 0.
**Out-of-scope changes**: no. More than five files, all in the prompt's DOVE (listed above).
**Layer Impact Report**: not-required
**Smoke visivo**: passato — probe ALL GREEN on port 3745, 0 page errors; derived If of tiny4: one final, break and continue named; crops read by the agent
**Notes**: Budget FRAG_ROUTE_BUDGET 200k A* states per orientation; mutation budget 1 kills the 4 identical-route tests. Derived cards fastest of 3: tiny4 If 4503 to 205 ms, Program 1197 to 238, Block 1103 to 268, tiny3 Program 1348 to 258. Cost: tiny4 Program vertical 5285 px wide, 4 defects; If 4. Normal end = exit most rule steps reach (names free, R-OPS-30). Rules crop: it always drew derived cards; the open point compared the wrong files.
**Prompt document name**: 2026-12-18 23:35

## 2026-12-19 — merge: jjsem-fragment-drawing into alfonso-frontend-jjtl (P-2026-12-19-0011)
**Prompt**: `claude_2026-12-19_0011_prompt_merge_jjsem-fragment-drawing.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-fragment-drawing` at `664ae05e4` into `alfonso-frontend-jjtl`, merge base `e71a64973`, 18 commits on the branch side.
**Files touched**: merge `a3420b2a8`: 23 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_fragment_drawing_for_connector.png`, `docs/discovery/crops/jjsem_fragment_drawing_if.png`, `docs/discovery/crops/jjsem_fragment_drawing_pascal0.png`, `docs/discovery/crops/jjsem_fragment_drawing_rules.png`, `docs/discovery/crops/jjsem_fragment_drawing_rules_if.png`, `docs/discovery/crops/jjsem_fragment_drawing_tiny4.png`, `docs/log-inbox/object-layer.md`, and 15 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `a3420b2a8` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19231 tests in 771 files, scope full, 0 red at import, hooks 1150; 7 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: crops pascal0, tiny4 and rules read by the chat: nodes, arcs, labels and bands as main.html; arc tint per R-OPS-53
**Notes**: Rollback tag `pre-jjsem-fragment-drawing` on `c8e05b715` (RC-31). Union: `docs/log-inbox/object-layer.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-19-0011/result.json`.
**Prompt document name**: 2026-12-19 00:11

## 2026-12-19 — feat: JjSem fragment cards, one colour for every arc (P-2026-12-19-0705)
**Prompt**: `claude_2026-12-19_0705_prompt_jjsem_fragment_arc_colour.md`: on a fragment card the attr arcs (`i.then -> final`, `w.body -> eval(w.cond)`) drawn, line and head, in the stroke of every other arc; width, labels, nodes and the Model view unchanged; R-OPS-53 amended. Unattended, one session.
**Files touched**: `7b0d32e2a`: `frontend/src/codegen/textual/ui/OpsemGraphView.scss`, `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts` (one check); `c1bb9ed4b`: `docs/decisions.md` (R-OPS-53), crops `docs/discovery/crops/jjsem_fragment_drawing_{pascal0,if,for_connector,tiny4,rules,rules_if}.png`, Status of the prompt; this inbox.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates: `src/codegen/textual/ui` 7 files, 311 passed; typecheck exit 0; build exit 0; check:scripts exit 0.
**Out-of-scope changes**: no. More than five files (six crops), all in the prompt's DOVE (listed above).
**Layer Impact Report**: not-required
**Smoke visivo**: passato — probe ALL GREEN on port 3745, 44 checks, 0 page errors; crops read by the agent (If: the then/else arcs in the plain stroke)
**Notes**: Token `--color-text-tertiary`, the computed stroke of the plain arcs. Before: 40 rule/start arcs rgb(71, 85, 105), 12 attr arcs rgb(148, 163, 184), the new check red; after: 52 arcs one stroke rgb(71, 85, 105). Selected attr and plain arc both rgb(6, 182, 212) 3px. Model attr links rgb(148, 163, 184), dash 5px, 4px, measured on a node with the Model view's DOM, not in the view itself (it needs a program open).
**Prompt document name**: 2026-12-19 07:05

## 2026-12-19 — merge: jjsem-fragment-arc-colour into alfonso-frontend-jjtl (P-2026-12-19-0722)
**Prompt**: `claude_2026-12-19_0722_prompt_merge_jjsem-fragment-arc-colour.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-fragment-arc-colour` at `bd07954f8` into `alfonso-frontend-jjtl`, merge base `001c4ca63`, 4 commits on the branch side.
**Files touched**: merge `5ed04527f`: 11 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_fragment_drawing_for_connector.png`, `docs/discovery/crops/jjsem_fragment_drawing_if.png`, `docs/discovery/crops/jjsem_fragment_drawing_pascal0.png`, `docs/discovery/crops/jjsem_fragment_drawing_rules.png`, `docs/discovery/crops/jjsem_fragment_drawing_rules_if.png`, `docs/discovery/crops/jjsem_fragment_drawing_tiny4.png`, `docs/log-inbox/object-layer.md`, and 3 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `5ed04527f` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19231 tests in 771 files, scope full, 0 red at import, hooks 1150; 6 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts; new red: src/model/dcn/__tests__/dcnToEsm.test.ts; rerun at load 13.4 after 0 s waiting for the load, 15.44/20.05 during the after-suite, under the tree lock and the suite slot: src/model/dcn/__tests__/dcnToEsm.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: crop pascal0 read by the chat: every arc the same colour
**Notes**: Rollback tag `pre-jjsem-fragment-arc-colour` on `001c4ca63` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-19-0722/result.json`. rerun: `src/model/dcn/__tests__/dcnToEsm.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-19 07:22

## 2026-12-19 — feat: JjSem the run inside the fragments, wiring and close (P-2026-12-19-1415)
**Prompt**: `claude_2026-12-19_1415_prompt_jjsem_fragment_run_close.md`: the model text, spans and objects passed to the Fragments view of the model tab; a probe on Pascal-0 in the real app; four crops read against `run.html` and fixed; close of P-2026-12-19-1342.
**Files touched**: `19987b92e`: `frontend/src/codegen/textual/ui/TextualTab.tsx`; `f25f1c186`: `OpsemGraphView.tsx`, `OpsemGraphView.scss`; `71f4655fd`: `frontend/scripts/probe/jjsem-fragment-run-probe.ts` (new), crops `docs/discovery/crops/jjsem_fragment_run_{demo_step3,goldbach_for,deep,end}.png`; `dd4f89345`: `docs/decisions.md` (R-OPS-95..100), the Status of the prompts 1342 and 1415.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates: typecheck 0; build 0; check:scripts PASS; vitest textual, opsem, sim 3547 passed, red only the 5 known of requiredRepeats and 4 timeouts at 15 s under load (cascade, opsemFragDraw), 35/35 alone.
**Out-of-scope changes**: no. More than five files (four crops, two prompts), all in the prompt's DOVE or its close (listed above).
**Layer Impact Report**: not-required
**Smoke visivo**: passato — probe ALL GREEN on port 3761, 0 page errors; crops read by the agent beside run.html
**Notes**: Fixed from the crops: in a 715 px pane the row hid the innermost card (now scrolls to its end, R-OPS-100); `2 of 5` was in the text colour, `.opsem-graph__node text` outranked the run note. Left: no program and Variables column (R-OPS-98), no run controls in the view (the pill's). Step in the browser, click to frame: median about 140 ms, max 250.
**Prompt document name**: 2026-12-19 14:15

## 2026-12-19 — merge: jjsem-fragment-run into alfonso-frontend-jjtl (P-2026-12-19-1547)
**Prompt**: `claude_2026-12-19_1547_prompt_merge_jjsem-fragment-run.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-fragment-run` at `0c6786254` into `alfonso-frontend-jjtl`, merge base `6981b2fca`, 9 commits on the branch side.
**Files touched**: merge `b396fe056`: 14 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_fragment_run_deep.png`, `docs/discovery/crops/jjsem_fragment_run_demo_step3.png`, `docs/discovery/crops/jjsem_fragment_run_end.png`, `docs/discovery/crops/jjsem_fragment_run_goldbach_for.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-19_1342_prompt_jjsem_fragment_run.md`, `docs/prompts/claude_2026-12-19_1415_prompt_jjsem_fragment_run_close.md`, and 6 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `b396fe056` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19243 tests in 772 files, scope full, 0 red at import, hooks 1150; 13 failed; inherited red: src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/lowerBound.test.ts, src/codegen/textual/__tests__/requiredRepeats.test.ts, src/codegen/textual/ui/__tests__/opsemFragDraw.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: four run crops read by the chat against run.html; cascade, lowerBound, opsemFragDraw and dcnToEsm rerun alone at low load, 75 of 75 green
**Notes**: Rollback tag `pre-jjsem-fragment-run` on `6981b2fca` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-19-1547/result.json`.
**Prompt document name**: 2026-12-19 15:47

## 2026-12-20 — perf: JjSem Fragments view opens in seconds (P-2026-12-20-0055)
**Prompt**: `claude_2026-12-20_0055_prompt_jjsem_fragments_open_slow.md`: each label text measured once, one layout when the fonts are ready, the fragments and their routes kept while the text and the metamodel keep their content; a timing check in the drawing probe. Unattended, one session.
**Files touched**: `db3a6a1ed`, `2a3e51405`, `bf5475146`: `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`; `229d6b30d`, `152e5303e`, `9209b2176`: `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts`; docs commit: `docs/decisions.md` (R-OPS-101), the prompt's Status; this inbox.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates: `src/codegen/textual` + `src/model/opsem` 82 files, 2491 passed, 5 failed (the known `requiredRepeats`); typecheck exit 0; typecheck:scripts exit 0; build exit 0; check:scripts exit 0. Drawing probe and run probe ALL GREEN on port 3772, 0 page errors.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — drawing probe ALL GREEN (timing, a class renamed and back, edits and Undo); crops: if, rules, rules_if byte-identical, pascal0 and tiny4 the same drawing 2 px shorter at the view edge, for_connector antialiasing; read by the agent
**Notes**: Pascal-0 first 8.0 s to 0.58 s (long tasks 355 ms, longest 296), again 18.4 s to 66 ms, store change 8.5 s to none, tiny4 rules 54 s to 1.5 s. Content key: text + JSON of the metamodel. The Model view takes the same font generation (needed for the flush). Router and draw untouched. Click to cards of the first opening is noted, not checked: it holds the dev fetch of the lazy module.
**Prompt document name**: 2026-12-20 00:55

## 2026-12-20 — feat: JjSem fragment cards, rounded bends (P-2026-12-20-0140)
**Prompt**: `claude_2026-12-20_0140_prompt_jjsem_fragment_rounded_bends.md`: the bends of the arcs on the Fragments cards, definition and run, drawn as arcs of radius 6, at most half of the shorter segment; drawing only. Unattended, one session.
**Files touched**: `75cff50ed`: `frontend/src/codegen/textual/ui/opsemFragDraw.ts`, `__tests__/opsemFragDraw.test.ts`; `889459356`: crops `docs/discovery/crops/jjsem_fragment_drawing_{pascal0,if,for_connector,tiny4,rules,rules_if}.png`, `jjsem_fragment_run_{deep,demo_step3,goldbach_for}.png`; docs commit: `docs/decisions.md` (R-OPS-102), the prompt's Status; this inbox.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates: `src/codegen/textual/ui` 8 files, 330 passed; typecheck exit 0; build exit 0; check:scripts exit 0. Drawing probe (port 3781) and run probe (port 3782) ALL GREEN, 0 page errors, timing checks included.
**Out-of-scope changes**: no. More than five files, all in the prompt's DOVE (listed above); no probe reads a `d`, so neither probe changed.
**Layer Impact Report**: not-required
**Smoke visivo**: passato — crops read by the agent: every bend rounded; on tiny4 the nested arcs of While (continue, false) and For (break, false) stay apart; run states unchanged; `jjsem_fragment_run_end.png` byte-identical
**Notes**: Arc (A) when square, Q otherwise; on the last segment r <= length - 9 (the head), a last segment of 9 px or less stays sharp. Repeated, collinear and reversed points draw `L` as before (the router already removes them). Mutations: no head limit kills 1 test, no half rule kills 2. Timing: Pascal-0 first 580 ms (long 376, longest 318), again 68 ms, tiny4 rules 1.48 s. Alfonso's look not yet.
**Prompt document name**: 2026-12-20 01:40

## 2026-12-20 — merge: jjsem-fragments-open-slow into alfonso-frontend-jjtl (P-2026-12-20-0159)
**Prompt**: `claude_2026-12-20_0159_prompt_merge_jjsem-fragments-open-slow.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-fragments-open-slow` at `960ab0e26` into `alfonso-frontend-jjtl`, merge base `8b2ba17e7`, 14 commits on the branch side.
**Files touched**: merge `9850b104b`: 17 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_fragment_drawing_for_connector.png`, `docs/discovery/crops/jjsem_fragment_drawing_if.png`, `docs/discovery/crops/jjsem_fragment_drawing_pascal0.png`, `docs/discovery/crops/jjsem_fragment_drawing_rules.png`, `docs/discovery/crops/jjsem_fragment_drawing_rules_if.png`, `docs/discovery/crops/jjsem_fragment_drawing_tiny4.png`, `docs/discovery/crops/jjsem_fragment_run_deep.png`, and 9 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `9850b104b` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19250 tests in 772 files, scope full, 0 red at import, hooks 1150; 5 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: crops pascal0 and tiny4 read by the chat; browser timings in R-OPS-101
**Notes**: Rollback tag `pre-jjsem-fragments-open-slow` on `8b2ba17e7` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-20-0159/result.json`.
**Prompt document name**: 2026-12-20 01:59

## 2026-12-20 — fix: JjSem fragment cards, labels never over labels (P-2026-12-20-1058)
**Prompt**: `claude_2026-12-20_1058_prompt_jjsem_fragment_labels.md`: on a fragment card no label over a label, node or line, and no two arcs on one line, as conditions; the old For of Pascal-0 readable; 200 generated hard cards clean; clean repo cards keep their routes.
**Files touched**: `opsemFragRoute.ts`, its tests `opsemFragRoute.labels.test.ts`, `opsemFragRoute.labels.perf.test.ts`, `opsemFragRoute.fixtures.ts`, `opsemFragRoute.routes.json` (`7bbbbdffd`, `98a929d74`, `51a7a60da`, `85b9a4a99`); `jjsem-fragment-drawing-probe.ts`, crops `jjsem_fragment_drawing_old_for.png`, `_rules.png`, `_rules_if.png` (`9dd499e96`); `docs/decisions.md` (R-OPS-103), this entry. Status of the prompt not flipped: `/status-flip` is user-only.
**Outcome**: ✅ completed
**Corregge**: 2026-12-18 13:52 claude_2026-12-18_1352_prompt_jjsem_fragment_router.md
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no — 12 files, all named in the prompt's DOVE (listed above)
**Layer Impact Report**: not-required
**Smoke visivo**: passato — crop old For read: both f -> f.body labels on opposite sides, the two arcs into final arrive on different sides, every arc followed; rules If crop labels free; drawing probe 61 PASS, run probe 50 PASS, 0 page errors
**Notes**: The old checks counted label collisions as the third score key and accepted the least-bad card (same with no budget); shared runs into a final were exempt from `overlaps`. Now conditions via labelled routing and `rescueKey`. 54 of 57 repo cards identical; tiny4 rules If, Block, For trade a broken condition for one crossing. Hard cards p90 271 ms; old-For project first opening long task 531 ms and width > 900 px on hard cards accepted by the chat.
**Prompt document name**: 2026-12-20 10:58

## 2026-12-20 — merge: jjsem-fragment-labels into alfonso-frontend-jjtl (P-2026-12-20-1240)
**Prompt**: `claude_2026-12-20_1240_prompt_merge_jjsem-fragment-labels.md`, a direct merge by `lane-run merge --direct`, no session: `jjsem-fragment-labels` at `7458a0b10` into `alfonso-frontend-jjtl`, merge base `11fdefcf4`, 9 commits on the branch side.
**Files touched**: merge `747db42b3`: 12 files from the branch side (`docs/decisions.md`, `docs/discovery/crops/jjsem_fragment_drawing_old_for.png`, `docs/discovery/crops/jjsem_fragment_drawing_rules.png`, `docs/discovery/crops/jjsem_fragment_drawing_rules_if.png`, `docs/log-inbox/object-layer.md`, `docs/prompts/claude_2026-12-20_1058_prompt_jjsem_fragment_labels.md`, `frontend/scripts/probe/jjsem-fragment-drawing-probe.ts`, `frontend/src/codegen/textual/ui/__tests__/opsemFragRoute.fixtures.ts`, and 4 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `747db42b3` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19266 tests in 773 files, scope full, 0 red at import, hooks 1150; 7 failed; inherited red: src/codegen/textual/__tests__/requiredRepeats.test.ts; new red: src/model/dcn/__tests__/dcnToEsm.test.ts; rerun at load 6.78 after 300 s waiting for the load, 4.48/22.5 during the after-suite, under the tree lock and the suite slot: src/model/dcn/__tests__/dcnToEsm.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: old For crop read by the chat: labels apart, every arc followed by eye
**Notes**: Rollback tag `pre-jjsem-fragment-labels` on `11fdefcf4` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-20-1240/result.json`. rerun: `src/model/dcn/__tests__/dcnToEsm.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-20 12:40
