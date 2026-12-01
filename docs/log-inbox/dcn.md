# log-inbox — lane «dcn»

Entries written by the DCN lanes on `dcn` (P9, parallel lanes). Whoever closes the batch moves them
into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this file. The
active log is not touched by this lane.

---

## 2026-11-06 — feat: featureSources in the ontological binding, dormant slots in the feature closure
**Prompt**: DCN L2.1 (P-2026-11-06-2300): optional `featureSources` on `OntoBinding` (codec), applied by `featureClosure` from every classifier of the generalization closure with an additive `dormantOwner`, judged by `bindingCheck`; tests first, mutation bench, one code commit.
**Files touched**: d51def3e7 — `frontend/src/model/ontological/bindingCodec.ts`, `bindingReader.ts`, `bindingCheck.ts`, `__tests__/bindingCodec.test.ts`, `__tests__/bindingReader.test.ts`, `__tests__/bindingCheck.test.ts`; docs commit — `docs/log-inbox/dcn.md` (new), the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Six code files, the Rule 19 deroga of the prompt. Bench 24/24 killed; an equivalent frontier dedup was dropped, a no-aliasing codec test added. Gates: typecheck 0, ontological 69/69, full run 3 failed files (the known three) / 533 passed, build 0. `dormantOwner` is present (possibly empty) whenever `featureSources` is, absent otherwise. The first hop is not checked against the classifier metaclass: the prompt did not ask it.
**Prompt document name**: 2026-11-06 23:00

## 2026-11-07 — merge: dcn-l21 into alfonso-frontend-jjtl (P-2026-11-06-2351)
**Prompt**: merge `dcn-l21` at `37fc696f7` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `895669463`, in the shape of `59b532f43`; probes, gates, hard stop for the chat's GO.
**Files touched**: a743c3f37 — the 12 files of the branch (`docs/decisions.md`, the DCN foundations discovery, `docs/log-inbox/dcn.md`, three prompts, `frontend/src/model/ontological/binding{Check,Codec,Reader}.ts` and their tests); docs commit — `docs/log-inbox/dcn.md`, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Zero conflicts, no union. The tip moved to `65852b291` (another chat's docs commit) during the pre-merge gates; accepted as trunk, first parent of the merge. Probes 27/27, control R-MT-5 absent. Gates: typecheck 0, vitest 14491 (14489 + 2 skipped, the known 3 red at import; a first run in parallel with the build timed out two Chromium afterAll hooks, rerun alone clean), hooks 967/967, build 0, check:docs 5/5, agents, scripts, addonly PASS.
**Prompt document name**: 2026-11-06 23:51

## 2026-11-06 — chore: DCN drone fixture, the DCN metamodel and the drone class level on the UML fixture
**Prompt**: DCN L2.2 (P-2026-11-06-2335): new browser probe `dcn-drone-fixture.ts` (R-DCN-19): DCN metamodel of spec §3 on the UML tables, object record with `featureSources`, drone class level of Fig. 6, measures of Expression/Action types, JjEL forms, bindingCheck, instantiableClassifiers, featureClosure, conformance; export as dcn-drone.jjodel.
**Files touched**: 0e2867ed8 — `frontend/scripts/probe/dcn-drone-fixture.ts` (new), `docs/discovery/assets/dcn-drone/dcn-drone.json`, `dcn-drone-class-level-light.png`; docs commit — `docs/log-inbox/dcn.md`, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 17/17 PASS, port 3084, page errors []. JjEL refuses && and ||: invariants stored with and/or; Alert reads self.ownedSensors.first(s => s.classifier.name == 'WindSensor').speed (all five forms parse). All 16 placeholder bodies fail the .[x] rule: the 16 conformance warnings. The given dynamic classes own no attribute: dormantOwner measured on seeded ones after export. Welcome key 3.1.1 set in the probe (seed gap already ticketed, hw-notation inbox). Detail: commit body 0e2867ed8.
**Prompt document name**: 2026-11-06 23:35

## 2026-11-07 — feat: parse `::` and `self.in(V::D)` into a ClassificationTest node
**Prompt**: DCN L3.2 (P-2026-11-07-0700): a `DOUBLE_COLON` token, a `ClassificationTest { object, viewpoint, dynamicClass }` node for a member call `in` whose only argument is `IDENT :: IDENT`, `::` refused anywhere else, the evaluator throwing «classification is not bound here»; tests first, mutation bench, one code commit.
**Files touched**: 0125bae93 — `frontend/src/jjel/lexer/lexer.ts`, `types/tokens.ts`, `types/ast.ts`, `parser/parser.ts`, `evaluator/evaluator.ts`, `__tests__/classificationTest.test.ts` (new), `frontend/src/codegen/target/js/printer.ts`, `frontend/src/model/simulation/subsetChecker.ts`; docs commit — `docs/log-inbox/dcn.md`, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Eight files, Rule 19 deroga from the chat: printer.ts and subsetChecker.ts only close exhaustive switches (HARD STOP raised, answered). Bench 11/11 killed. Typecheck 0, JjEL 581/581, build 0; full run 6 failed files: the known three, plus irSelectionRing, tolerant and languageService under load, all green alone (languageService also on the tip). Interface named ClassificationTestExpr like its neighbours. `?.in(V::D)` is refused.
**Prompt document name**: 2026-11-07 07:00

## 2026-11-07 — refactor: a nucleus field on the simulator run, Petri as its default
**Prompt**: DCN L4.1 (P-2026-11-07-0701): `SimNucleus` beside `simRunState.ts`, `petriNucleus(net)` over `netStep.ts`, `SimRun.nucleus` set by `startRun`; replay, step back, slider, single step, Play and the Clock's enabling test on the field; tests first, parity, mutation bench, browser probe against the base; one code commit.
**Files touched**: 8de3f6ae8 — `frontend/src/components/editor-v2/sim/simNucleus.ts` (new), `simRunState.ts`, `simBridge.ts`, `simBoardClock.ts`, `__tests__/simNucleus.test.ts` (new); docs commit — `docs/log-inbox/dcn.md`, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (chat, 2026-11-07: browser parity with base on scene_3_DemoESM, 17 gestures identical, P-2026-11-07-0750)
**Notes**: `nucleus` is optional: the existing suites build SimRun literals without it, so `nucleusOf` falls back to the Petri nucleus of `run.net`, cached per net. Switched also `inputAsks`'s `terminated`, on the path of Play and single step. Bench 12/12 killed. Gates: typecheck 0; sim 1560/1560; full run the known three plus an irSelectionRing Chromium hook timeout under load (5/5 alone); build 0. Probe sim-event-attrs-browser 3091 vs base 3092: same 4 PASS lines; no probe covers step back or the Clock.
**Prompt document name**: 2026-11-07 07:01

## 2026-11-07 — feat: the classification accessor on the JjEL evaluation context
**Prompt**: DCN L3.3 (P-2026-11-07-0940): `JjelClassificationAccess { isIn }` beside `JjelStateAccess`, optional `classification` on `EvaluationContext` inherited by child scopes; `ClassificationTest` evaluates its receiver and asks the accessor, throws without one, a non-boolean answer an error; optional accessor on `buildGuardContext`; tests first, mutation bench, one code commit.
**Files touched**: 969aa0b3d — `frontend/src/jjel/evaluator/context.ts`, `evaluator.ts`, `frontend/src/model/simulation/guardContext.ts`, `frontend/src/jjel/__tests__/classificationAccess.test.ts` (new); docs commit — `docs/log-inbox/dcn.md`, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Without an accessor the throw comes before the receiver is evaluated, as `.[a]` does. The receiver goes to `isIn` as evaluated, not by id. Bench 8/9 killed; survivor `return !!answer` after the typeof guard is equivalent. Gates: typecheck 0; jjel + simulation 1350/1350; full run the known three plus a languageService 50 ms budget and an irSelectionRing hook timeout under load (38/38 alone); build 0.
**Prompt document name**: 2026-11-07 09:40

## 2026-11-07 — feat: the dcn role group and the system profile Dynamic classification
**Prompt**: DCN L2.3 (P-2026-11-07-0941, stopped at the context ceiling; continued by P-2026-11-07-1012): role group `dcn` (11 roles), shape `dcn` with its closure, hidden groups per shape, profile «Dynamic classification», `dcnStcFromRoles`; fix the `roleSections` regression, gates, mutation bench, browser crops of the roles dialog.
**Files touched**: f6b918db1 — `frontend/src/model/simulation/roleCatalog.ts`, `simProfiles.ts`, `profileCodec.ts`, `dcn/dcnRoles.ts` (new), `dcn/__tests__/dcnRoles.test.ts` (new), `__tests__/roleCatalog.test.ts`, `__tests__/simProfiles.test.ts`; `frontend/src/components/editor-v2/sim/SimRolesModal.tsx`, `simRolesDraft.ts`, `__tests__/simLabels.test.ts`; `frontend/src/components/editor-v2/viewpoint/derive/notations.ts`, `viewpointDerivation.ts`; docs commit — `docs/log-inbox/dcn.md`, the Status of both prompts
**Outcome**: ✅ completed
**Corregge**: 2026-11-07 09:41
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato (probe: Petri dialog byte-identical to b02f337d7; crops read by the chat 2026-11-07)
**Notes**: Rule 19 deroga, 12 files: answer A, then simLabels.test.ts by the chat. Operation and Body are multi (R-SIM-90). Bench 18/19: M16 (net groups shown under dcn by roleSections) survives; its killing test belongs in simRolesDraft.test.ts, out of scope, and the crop covers it. Gates: typecheck 0, build 0, check:docs 5/5, full run at baseline (3 known files); 5 load-timing files rerun alone 207/207. Crops: ~/.jjodel-lanes/P-2026-11-07-1012/crops.
**Prompt document name**: 2026-11-07 10:12

**Ticket** (for the chat, none blocking): events are off in «Dynamic classification» because trigger depends on transition, which `dcn` lacks; nothing checks at binding time that `overlapping`/`complete` are Boolean; the panel's select (`PANEL_PROFILE_IDS`, `simRoleStatus.ts`) does not list the new profile; `bindProfile` runs the Petri branch on a dcn profile (harmless, dcn roles come out none); under `dcn` the dialog offers «+ on» for the general, events, data and output roles (crop `dynamic_branch_full.png`).

## 2026-11-07 — merge: dcn into alfonso-frontend-jjtl (P-2026-11-07-1123)
**Prompt**: merge `dcn` at `177378f9d` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `37fc696f7`, in the shape of `319be0670`; probes, gates, hard stop for the chat's GO.
**Files touched**: 376a2273e — the 40 files of the branch (DCN drone fixture probe, `jjel` lexer/parser/evaluator and AST for `self.in(V::D)`, `sim` nucleus and roles, `model/simulation` role catalog, profiles and `dcn/dcnRoles.ts`, their tests, seven prompts, `docs/log-inbox/dcn.md`); docs commit — `docs/log-inbox/dcn.md`, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (chat, L4.1 browser parity P-2026-11-07-0750, L2.3 roles dialog crops P-2026-11-07-1012; the rest has no UI path)
**Notes**: One conflict, docs/log-inbox/dcn.md, by union (trunk whole, then the five branch entries). Tip moved by two docs commits of another chat (9053a07b8, 896362e52), accepted as first parent. Probes 77/77, control R-MT-24 absent. Gates: typecheck 0, vitest 14709 (14621 trunk + 88 branch, counted here: the dcn tree has no node_modules; known 3 red at import; a Chromium afterAll timed out under load, alone 18/18), hooks 967, build 0, check:docs 5/5, agents, scripts, addonly PASS.
**Prompt document name**: 2026-11-07 11:23

## 2026-11-07 — feat: the DCN compiler, resolved roles and model to a placeless net
**Prompt**: DCN L4.2 (P-2026-11-07-1216): pure module `dcnCompile.ts` from the resolved dcn roles, a model read view and the R-OI binding to a CompiledNet with no places, one transition per invocation and per monitor contribution with opaque ids and a side table; σ seeded from the closure, dormant slots included; domains from range bounds; optional instance key on StateAttributeDecl; plus the L2.3 ticket (dialog under `dcn` shows the dcn group only).
**Files touched**: a5bef0684 — `frontend/src/model/simulation/dcn/dcnCompile.ts` (new), `dcn/__tests__/dcnCompile.test.ts` (new), `netTypes.ts`; 839affc1a — `frontend/src/components/editor-v2/sim/simRolesDraft.ts`, `sim/__tests__/simRolesDraft.test.ts`; docs commit — `docs/log-inbox/dcn.md`, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Bench 25/26 (survivor: precondition read on a monitor, which has none) and 3/3 with M16. Dialog hide rule changed locally in simRolesDraft.ts, not the shared list (validator and codec read it). All ticks on one event `dcn-tick` (R-SIM-122). Parameters, range bounds, literals passed as an extra `features` input. Generalization walk copied from bindingReader. String flagged without domain. Closure written by the chat from the handoff.
**Prompt document name**: 2026-11-07 12:16

## 2026-11-07 — feat: slot writes `self.battery := e` in a DCN action mode
**Prompt**: DCN L3.4 (P-2026-11-07-1215): `parseAction(source, { dcn: true })` admits a member target as a new `SlotTarget` node, `JjelAction.target` widened to the union; `actionEvaluator.ts` returns a slot write as an assignment marked `slot: true`; the core unchanged (an `undeclared` halt until L4.4); tests first, mutation bench, one code commit.
**Files touched**: 5d86470c9 — `frontend/src/jjel/types/ast.ts`, `frontend/src/jjel/parser/parser.ts`, `frontend/src/model/simulation/actionEvaluator.ts`, `frontend/src/model/simulation/__tests__/slotAction.test.ts` (new); docs commit — `docs/log-inbox/dcn.md`, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown — every suite green but `irCollapsedRender.test.ts`, whose Chromium `afterAll` timed out in 2 of 6 runs on the branch (all 13 tests passing) and in 0 of 5 on the tip; nothing it imports changed
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: New node, not MemberAccess: `SlotTarget` carries `object` and `attribute`, the field names of `StateAccessExpr`, so the six readers outside jjel/ (printer, stcChecks, simBridge, simStateUsage) compile unchanged; none selects the mode. The marker type `ActionAssignment` lives in actionEvaluator.ts, since netTypes.ts was off limits. Bench 14/14 killed. Gates: typecheck 0, jjel+simulation 1394/1394, full run 546/550 (the known 3 + the flake above), build 0.
**Prompt document name**: 2026-11-07 12:15

**Ticket** (for L4.4, not blocking): the core keys an assignment by `element` and `attr` only, so a slot named like a declared state attribute of the same element would be applied to σ as that attribute, not halted `undeclared`. L4.4 has to read `slot` before the declaration lookup in `netStep.ts`.

## 2026-11-07 — merge: dcn-l42 into alfonso-frontend-jjtl (P-2026-11-07-1308)
**Prompt**: `claude_2026-11-07_1308_prompt_merge_dcn-l42.md`, lane full (merge): `dcn-l42` at `178c1c837` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, zero conflicts measured.
**Files touched**: merge `75f973840`: the 12 files of the branch (this inbox, the L3.4 and L4.2 prompts, `ast.ts`, `parser.ts`, `actionEvaluator.ts`, `netTypes.ts`, `dcnCompile.ts`, `simRolesDraft.ts` and three test files); this commit: this entry and the Status of the merge prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `75f973840`: typecheck (0 `error TS`) and typecheck:scripts exit 0, build exit 0, check:docs 5/5, check:agents, check:scripts, check:addonly PASS, hooks 967/967; vitest 552 files, 14797 passed and 2 skipped as expected (tip 14762 + 35), 0 failed, 3 files red: the known `window` imports.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (no UI path; the L4.2 dialog ticket is checked by simRolesDraft.test.ts; chat GO)
**Notes**: Merge tree `b1469f16d` equal to the merge-tree measure; probes 5/5 once; no union resolution. Branch vitest count not run in `/Users/alfonso/jjodel-w-dcn-l42` (no node_modules there; writing forbidden): the 35 new tests counted at `178c1c837` (+1, +17, +17), matched on the merge. First hooks run killed (exit 144) beside the full suite, 967/967 alone. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-11-07 13:08

## 2026-11-07 — feat: σ-backed handles for DCN instances, the classification accessor bound
**Prompt**: DCN L4.3 (P-2026-11-07-1410): a pure module building per σ a handle per instance (own, inherited, dormant slots from σ; links to the linked handles; name and classifier), `isIn` over the invariants memoized per (instance, class), unknown names and W2 cycles throwing; an optional DCN binding on `buildGuardContext` and `evaluateOutput`; tests first, mutation bench, one code commit.
**Files touched**: dfcd795c3 — `frontend/src/model/simulation/dcn/dcnHandles.ts` (new), `dcn/__tests__/dcnHandles.test.ts` (new), `guardContext.ts`, `boardOutputs.ts`; docs commit — `docs/log-inbox/dcn.md`, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Bench 23/24 killed; M11 (memo removed) survives, unobservable through any output. Gates: typecheck 0, sim+JjEL+sim-UI 68 files/2236 green, full run 5 red files: the known three plus two Chromium afterAll timeouts under load, 18/18 green alone; build 0. Links read from the model (spec §6, fixed), upper bound via `options.upper`. `generalizationClosure` duplicated (not exported by dcnCompile.ts).
**Prompt document name**: 2026-11-07 14:10

**Ticket** (for L4.4, not blocking): the Petri guard checker rejects `.in(V::D)` with E-CALL (`subsetChecker.ts`), so `compileGuard` and `compileOutput` refuse every DCN guard or watch that tests a class; the DCN guard compiler must parse without that check (the test's `dcnGuard`) or the checker must gain a DCN mode.

## 2026-11-07 — feat: the DCN step, a SimNucleus over the placeless net
**Prompt**: DCN L4.4 (P-2026-11-07-1432, stopped at the context ceiling; continued by P-2026-11-07-1455 from its handoff): `dcnNucleus` on the shared step with class-test guards, redefinition expansion, Interleave (SoSyM Definition 3) and Sync, slot marker before lookup, then domain, unclassified, ambiguous halts; subset checker DCN mode for guards and outputs; tests first, bench.
**Files touched**: f5b80a816 — `dcn/dcnStep.ts` (new), `dcn/__tests__/dcnStep.test.ts` (new), `netTypes.ts`, `subsetChecker.ts`, `guardEvaluator.ts`, `boardOutputs.ts`, `components/editor-v2/sim/simBridge.ts`; docs commit — `docs/log-inbox/dcn.md`, Status of both prompts
**Outcome**: ✅ completed
**Corregge**: 2026-11-07 14:32
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Deroga: 7 code files, not 6; the seventh is simBridge.ts, two `case` lines in `haltMessage` only (Alfonso, second turn of 1432). netStep.ts, netCompile.ts, simRunState.ts untouched. Bench 16/16 killed. Gates: typecheck 0, sim+JjEL+sim-UI 69 files/2253 green, full run 551/554 files with only the known three red, build 0.
**Prompt document name**: 2026-11-07 14:55

**Ticket** (for a cleanup lane, not blocking): `generalizationClosure` now has copies in `dcnCompile.ts` and `dcnHandles.ts`; export it once from `bindingReader.ts`.

**Ticket** (stale comment, not blocking): `actionEvaluator.ts` still says a slot write reaching `netStep.ts` "halts `undeclared` (lane L4.4)"; under the DCN nucleus slot writes are applied (dcnStep.ts), and the comment should say so. Not touched here (out of scope).

## 2026-11-07 — merge: dcn-l44 into alfonso-frontend-jjtl (P-2026-11-07-1545)
**Prompt**: `claude_2026-11-07_1545_prompt_merge_dcn-l44.md`, lane full (merge): `dcn-l44` at `eaac8a39c` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, zero conflicts measured.
**Files touched**: merge `601b46ceb`: the 14 files of the branch (this inbox, the L4.3 and L4.4 prompts, `dcnHandles.ts`, `dcnStep.ts`, `netTypes.ts`, `subsetChecker.ts`, `guardEvaluator.ts`, `guardContext.ts`, `boardOutputs.ts`, `simBridge.ts` and two test files); this commit: this entry and the Status of the merge prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `601b46ceb`: typecheck (0 `error TS`) and typecheck:scripts exit 0, build exit 0, check:docs 5/5, check:agents, check:scripts, check:addonly PASS, hooks 967/967; vitest 560 files, 14905 as expected (tip 14871 + 34), 3 files red at import (the known `window` three), plus load reds (tolerant, laneBoard, irCollapsedRender) green alone.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (no UI path; the two halt lines are covered by tests; chat GO)
**Notes**: Merge tree `85656ba5a` equal to the merge-tree measure; probes 12/12 once, control R-MT-25 absent; no union resolution. Load average ~150 during the full runs; the tip itself showed the same kind of load reds (outline, tolerant, two Chromium launches). Branch count not run in `/Users/alfonso/jjodel-w-dcn-l44` (no node_modules; writing forbidden): 34 new tests counted at `eaac8a39c` (18 + 16), matched on the merge. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-11-07 15:45

## 2026-11-07 — feat: an invocation is one step under Interleave too (R-DCN-22)
**Prompt**: `claude_2026-11-07_1650_prompt_dcn_l44b_atomic_invocation.md`, lane full: under Interleave an invocation offers one candidate, the static operation and every redefinition of an active dynamic class fused into one parallel assignment on the previous σ; two writes of one slot halt double-assignment (R-SIM-17).
**Files touched**: `2b28fc242`: `dcnStep.ts`, `__tests__/dcnStep.test.ts`; this commit: this entry and the Status of the prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0 (0 `error TS`); dcn 60/60; simulation suites 55 files, 1658 passed; full vitest 557 passed, 3 red at import (the known `window` three), 14934 passed, 2 skipped; build exit 0 (chunk-size warning only).
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (nucleus not wired into the run; prompt: no visual check owed)
**Notes**: The W5-gap test is replaced by «land() under Interleave runs with its redefinition in one step», the Sync case kept as its own test, a double-assignment test added. Bench in the commit: 4 of 5 mutants killed; the survivor (singleton shortcut to netStep removed) is equivalent, kept so the non-invocation path stays as in L4.4. A redefinition selected alone is inadmissible.
**Prompt document name**: 2026-11-07 16:50

## 2026-11-07 — merge: dcn-l44b into alfonso-frontend-jjtl (P-2026-11-07-1756)
**Prompt**: `claude_2026-11-07_1756_prompt_merge_dcn-l44b.md`, lane full (merge): `dcn-l44b` at `2cb5cca14` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, zero conflicts measured.
**Files touched**: merge `ced5a3d13`: the 6 files of the branch (`docs/decisions.md`, this inbox, the L4.4b prompt, the DCN spec, `dcnStep.ts`, `__tests__/dcnStep.test.ts`); this commit: this entry and the Status of the merge prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `ced5a3d13`: typecheck (0 `error TS`) and typecheck:scripts exit 0, build exit 0, check:docs 5/5, check:agents, check:scripts, check:addonly PASS, hooks 967/967; vitest 561 files, 14955 as expected (tip 14953 + 2), 0 failed, 3 files red at import (the known `window` three).
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (no UI path; nucleus only, covered by tests; chat GO)
**Notes**: Trunk tip moved to `44ecca1f1` (docs only, another chat) after the prompt; accepted as first parent. Probes 6/6 once, control R-DCN-24 absent; no union resolution. Branch count not run in `/Users/alfonso/jjodel-w-dcn-l44b` (no node_modules; writing forbidden): 2 new tests counted at `2cb5cca14` (16 to 18), matched on the merge. Tip run had one laneRun.test.ts timeout under load, green alone. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-11-07 17:56

## 2026-11-07 — feat: DCN well-formedness W1..W4, W6 as node problems of kind dcn
**Prompt**: DCN L2.4 (P-2026-11-07-1825, stopped at the context ceiling; continued by P-2026-11-07-1900): pure module of W1..W4, W6, R-DCN-13, R-DCN-16 on the drone, the `dcn` problems producer and its sync, tests, mutation bench, gates, browser probe with Drone crops.
**Files touched**: eb96cbb10 — `frontend/src/model/dcn/dcnWellFormedness.ts` (new), `dcn/__tests__/dcnWellFormedness.test.ts` (new); `frontend/src/components/editor-v2/problems/registry.ts`, `dcnToProblems.ts` (new), `DcnProblemSync.tsx` (new), `__tests__/dcnToProblems.test.ts` (new); `frontend/src/components/editor-v2/EditorV2.tsx`; LIR 12019b986; docs commit — this entry and the Status of both prompts
**Outcome**: ✅ completed
**Corregge**: 2026-11-07 18:25
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: produced
**Smoke visivo**: passato (crops ~/.jjodel-lanes/P-2026-11-07-1900/crops read by the chat 2026-11-07: W6 of the probe-made `reset` in its overlay, Drone clean)
**Notes**: Module written before its test (prompt: tests first). One test fixed: a guard on a same-viewpoint class is also the W2 self-loop, the test reads W1 alone. The bag needs `simProfile` «Dynamic classification», else `runBag` turns the dcn roles off. Bench 33/33 killed. Gates: typecheck 0, targeted 1796/1796, full run at baseline (3 known files), build 0, check:docs. Probe 9/9 PASS; the export gives only the 3 Alert W1 below. Second ceiling stop, at the probe.
**Prompt document name**: 2026-11-07 19:00

## 2026-11-07 — ticket: the conformance validator parses DCN bodies outside the DCN action mode
**Ticket**: The conformance validator parses `Operation.body` and `Monitor.body` without the DCN action mode, so every DCN body such as `self.power := 0` gets a `type_mismatch` warning. When the metamodel binds the dcn roles it must parse them in DCN mode (`parseAction(text, { dcn: true })`, as `dcnWellFormedness.ts` does).
**Priority**: medium
**Found in**: P-2026-11-07-1900

## 2026-11-07 — ticket: a W1 guard on a class of the same viewpoint always raises a W2 self-loop
**Ticket**: Under the self-loop rule of W2 (spec §5, P-2026-11-07-1825), `self.in(V::D')` in an expression of a class of V is an edge V -> V, so the W1 guard on a same-viewpoint class (Flying reading `plugged` of Charging) always gives W2; the guard only works across viewpoints. W2 edges also come from bodies and monitors, not only invariants. Spec §5 to settle.
**Priority**: medium
**Found in**: P-2026-11-07-1900

## 2026-11-07 — ticket: W1 on the Alert invariants of the drone export, association ends not reachable from self
**Ticket**: On `dcn-drone.jjodel` the invariants of Safe, Moderate and Adverse read `self.ownedSensors`, an association end owned by the association, not a feature of WeatherAssessmentUnit: three W1 errors (measured by the L2.4 probe). For L2.5/L4.5: make association ends reachable from `self`, or change the export.
**Priority**: medium
**Found in**: P-2026-11-07-1825

## 2026-11-07 — merge: alfonso-frontend-jjtl into dcn-l24 (P-2026-11-07-1945)
**Prompt**: `claude_2026-11-07_1945_prompt_dcn_l24_take_trunk.md`, lane full (merge, RC-14): the trunk into `dcn-l24` before the branch merges into it; `registry.ts` resolved by union, both sides of `EditorV2.tsx` kept, gates, merge commit, this entry.
**Files touched**: merge `ea08a0f8b` (trunk `03bc50239`): the conflict resolution in `frontend/src/components/editor-v2/problems/registry.ts`; this commit: this entry and the Status of the prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on the merge: typecheck exit 0 (0 `error TS`), targeted 72 files 1883/1883, full vitest 15030 passed and 2 skipped, build exit 0, check:docs 4/5 (B below).
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (resolution adds no behaviour; the crops of P-2026-11-07-1900 stand)
**Notes**: One conflict, registry.ts, by union: 'instantiation' then 'dcn', the dcn paragraph renumbered the eighth. EditorV2.tsx and the inboxes merged clean. Gates ran through a temporary node_modules symlink to ~/jjodel, removed after. Full run: the 3 known import reds plus 32 in bashGuard.test.ts, caused by MERGE_HEAD during the merge; 160/160 after the commit. check:docs B red on multi-tab.md:201 (P-2026-11-07-1536, prose in Corregge, Causa), identical to the trunk's.
**Prompt document name**: 2026-11-07 19:45

## 2026-11-07 — merge: dcn-l24 into alfonso-frontend-jjtl (P-2026-11-07-1953)
**Prompt**: `claude_2026-11-07_1953_prompt_merge_dcn-l24.md`, lane full (merge, RC-14): `dcn-l24` at `fa3559653` into the trunk, one `--no-ff` merge commit of the explicit sha, gates, then this entry and the Status flip after the GO.
**Files touched**: merge `6a2c07153` (base `03bc50239`, trunk tip `6e92c6ebf`): the 12 files of the branch, no resolution; this commit: this entry and the Status of the prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on the merge: check:addonly PASS, typecheck exit 0 (0 `error TS`), typecheck:scripts exit 0, vitest 3 failed | 564 passed files, 15062 passed and 2 skipped (expected 15032 + 30), hooks 21 files 967/967, build exit 0, check:agents green, check:scripts PASS, check:docs 4/5 (B below).
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (chat C-2026-11-06-2159, crops of P-2026-11-07-1900; unattended, Alfonso in the morning digest)
**Notes**: Zero conflicts, staged tree equal to merge-tree 966386ac6; five inbox probes once each. The branch tree has no node_modules, so its vitest could not run there without writing in it: the 30 new tests were counted on the two new test files (7 + 23, no .each), and the merged run matched. check:docs B red on multi-tab.md:201 (P-2026-11-07-1536), already red on the base, untouched here, accepted by the chat.
**Prompt document name**: 2026-11-07 19:53

## 2026-11-08 — fix: conformance parses DCN bodies in DCN mode; W1 names association-owned ends
**Prompt**: `claude_2026-11-08_0010_prompt_dcn_conformance_body_mode.md`, lane full: (1) conformance parses the Action attributes bound to the dcn `body` role in the DCN action mode when the metamodel binds the dcn roles; (2) the W1 message for an end owned by an association (R-DCN-24); tests first, mutation bench, gates.
**Files touched**: 9e5452556 — `frontend/src/model/conformance/ConformanceValidator.ts`, `conformance/__tests__/ConformanceValidator.test.ts`, `frontend/src/model/dcn/dcnWellFormedness.ts`, `dcn/__tests__/dcnWellFormedness.test.ts`, `frontend/src/components/editor-v2/problems/dcnToProblems.ts` (one line); docs commit — this entry and the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Deroga to the four-file HARD STOP, granted by Alfonso in the lane: dcnToProblems.ts fifth file, the one line in dcnInputOf passing `Association.ownedEnds` (the checker has no other way to reach it). Bench 10 mutants, 9 killed; the dropped producer line survives (no dcnToProblems test in scope). Gates: typecheck 0, targeted 1935/1935, build 0. Full run: the 3 known import reds plus the 1000 ms wall-clock guard of tolerant.test.ts under load (1134 ms), 64/64 alone.
**Prompt document name**: 2026-11-08 00:10

## 2026-11-08 — merge: dcn-conf into alfonso-frontend-jjtl (P-2026-11-08-0040)
**Prompt**: `claude_2026-11-08_0040_prompt_merge_dcn-conf.md`, lane full (merge): bring `dcn-conf` at 577368897 into the trunk with one `--no-ff` merge commit of the explicit sha, merge base 631076c5a; re-measure, probes, gates, hard stop for the chat's GO.
**Files touched**: 23b47e83c (merge) — `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-11-08_0010_prompt_dcn_conformance_body_mode.md`, `frontend/src/components/editor-v2/problems/dcnToProblems.ts`, `frontend/src/model/conformance/ConformanceValidator.ts`, `conformance/__tests__/ConformanceValidator.test.ts`, `frontend/src/model/dcn/dcnWellFormedness.ts`, `dcn/__tests__/dcnWellFormedness.test.ts`; docs commit — this entry and the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Zero conflicts, index tree equal to merge-tree 13fc4ed9f; three probes once each. The branch tree has no node_modules: its 12 new tests were counted on the two test files (6 + 6), and the merged run matched, 15084, 0 failed, 3 import reds. Trunk-tip baseline: two hook tests timed out under load, 967/967 alone and on the merge. check:docs 5/5. Tip moved after the merge (multi-tab-l5, 46554f772, 28e16543b), these files untouched.
**Prompt document name**: 2026-11-08 00:40

## 2026-11-08 — test: DCN drone object diagram on R-OI instantiation (P-2026-11-08-0011, P-2026-11-08-0057)
**Prompt**: `claude_2026-11-08_0011_prompt_dcn_l25_object_diagram.md` (L2.5: class-owned ends per R-DCN-24, dormant `Charging.chargeRate`, dcn roles bag; object level through S2 `instantiate`, measures, export, light screenshot), stopped at the context ceiling, and its continuation `claude_2026-11-08_0057_prompt_dcn_l25_objects_cont.md` (rerun, screenshot, exports, commits).
**Files touched**: `f097a2847` `frontend/scripts/probe/dcn-drone-fixture.ts` (0011's rewrite plus 0057's object-level grid: values past the slot's chips, sensors in a band under wau1 clear of its values); `a6c855081` `docs/discovery/assets/dcn-drone/` `dcn-drone.json`, `dcn-drone-class-level-light.png`, `dcn-drone-objects-light.png` (new); this commit: this entry and the Status of the two prompts. Split in two commits, not one as the prompt asked: the P13 guard rejects docs and code in one commit.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. No `frontend/src` change; probe runs 4 to 7 DONE pass=25 fail=0, page errors none; tsc on the probe file exit 0; check:scripts PASS.
**Out-of-scope changes**: no (7 files over three commits, all in the prompt's DOVE)
**Layer Impact Report**: not-required
**Smoke visivo**: screenshot read by the lane, chat to read it (`docs/discovery/assets/dcn-drone/dcn-drone-objects-light.png`: six instances, 36 nodes, no overlap)
**Notes**: MEAS: dji 7 slots, chargeRate=1 dormant under Charging; wau1.ownedSensors holds the 4 sensors; 0 instantiation and 0 dcn problems. 16 type_mismatch warnings on Action bodies expected (charge, takeOff, rampUp 2, rampDown 2, drain 2, injectFailure 4, reset 4), fixed on trunk by P-2026-11-08-0010. Run 3 was a load flake: 4 green runs after, no fix. Four sensors, not two: the Alert invariants read all four. Both exports from run 7, roles bound, simProfile dynamicClassification.
**Prompt document name**: 2026-11-08 00:57

## 2026-11-08 — merge: dcn-l25 into alfonso-frontend-jjtl (P-2026-11-08-0154)
**Prompt**: `claude_2026-11-08_0154_prompt_merge_dcn-l25.md`, lane full (merge; 1 conflict, `docs/log-inbox/dcn.md`): bring `dcn-l25` at a42645aa5 into the trunk with one `--no-ff` merge commit of the explicit sha, merge base 631076c5a; re-measure, probes, union, gates, hard stop for the chat's GO.
**Files touched**: 21e7da758 (merge) — `docs/discovery/assets/dcn-drone/` (`dcn-drone.json`, `dcn-drone-class-level-light.png`, `dcn-drone-objects-light.png`), `docs/log-inbox/dcn.md` (union), the two prompts 0011 and 0057, `frontend/scripts/probe/dcn-drone-fixture.ts`; docs commit — this entry and the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on the merge: check:addonly PASS, typecheck exit 0 (0 `error TS`), typecheck:scripts exit 0, vitest 3 failed | 566 passed files, 15122 passed and 2 skipped (expected 15122 + 0), hooks 21 files 967/967, build exit 0, check:docs 5/5, check:agents green, check:scripts PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (docs and probe only; gates verified by the chat C-2026-11-06-2159)
**Notes**: Stopped once: the textual-t8a-ids merge (94a55a92d, code) landed on this prompt's commit; the chat accepted c8153d84a as pre-merge tip, reset target and step-7 base. Union byte-identical to trunk file plus the branch's added lines; 11 probes once each. The branch adds no vitest test (its probe is outside the include; counted from the diff, no node_modules in its tree). Lane board not restarted (no change).
**Prompt document name**: 2026-11-08 01:54

## 2026-11-08 — feat: DCN L4.5 run wiring, startRun to panel (P-2026-11-08-0248, P-2026-11-08-0303, P-2026-11-08-0315)
**Prompt**: `claude_2026-11-08_0248_prompt_dcn_l45_run_wiring.md` (discovery), `claude_2026-11-08_0303_prompt_dcn_l45a_code.md` (stopped at the context ceiling after items 0-2), `claude_2026-11-08_0315_prompt_dcn_l45c_panel.md` (continuation, items 3-5): startRun starts a DCN run, its texts dispatch by net, the panel gates on either role set and shows the DCN inputs row.
**Files touched**: bdd94bfc7 `docs/discovery/discovery_2026-11-08_dcn_l45_run_wiring.md`; 70c5174c8 `model/simulation/dcn/dcnPanelText.ts` + test; b7bffda4c `sim/simBridge.ts`, `sim/__tests__/simBridge.test.ts`; b4bb4c04c `sim/simRoleStatus.ts`, `sim/__tests__/simRoleStatus.test.ts`, `sim/SimulationPanel.tsx`; this entry; Status of the three prompts
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Gates at b4bb4c04c: typecheck exit 0, typecheck:scripts exit 0, vitest 3 failed (the 3 known import reds) | 567 passed files, 15144 passed tests, build exit 0, check:docs exit 0; the panel render is not covered by a test
**Out-of-scope changes**: no (eight files over three prompts, each in its DOVE: the report, dcnPanelText.ts and test, simBridge.ts and test, simRoleStatus.ts and test, SimulationPanel.tsx)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (separate lane, chat to read the crops)
**Notes**: Benches 13/13, 12/12, 6/6 killed (lists in the commit messages). runEngine is startRun's rule, Petri first, dcn roles read through runBag. The DCN row reuses the sim-panel__event classes, is on while Running, and labels by candidateLabel, which dispatches to dcnCandidateLabel. The heading is DCN_PANEL_HEADING in the panel; simLabels.ts and the inspector's markingHeading are untouched. The unattended decisions are in the handoff of 0303 and the closing report.
**Prompt document name**: 2026-11-08 03:15

**Ticket** (medium): `withInputs` (simRunState.ts:303) overlays only the values the net declares `input: true`; the arguments of a DCN invocation (entries[].inputs, element = the transition id) are not declared, so a value given for `dji.charge(rate)` is asked but may not reach the action. Not measured; the drone visual check uses `takeOff()`, which has no arguments.

## 2026-11-08 — fix: a DCN run freezes its model, class shell flags read the stored field (P-2026-11-08-0345)
**Prompt**: `claude_2026-11-08_0345_prompt_dcn_l45e_freeze.md`: Reset of the drone refused the run («The model cannot be frozen: an L proxy at ...superTypes.0.isAbstract»); root cause first, then the fix, probe acceptance, gates. The cause sat in `eval.ts`, outside DOVE: hard stop with a question, the chat (C-2026-11-06-2159) widened DOVE to the flag reads.
**Files touched**: 53606f71c `frontend/scripts/probe/dcn-drone-run.ts`; 969670d5b `docs/discovery/discovery_2026-11-08_dcn_freeze_proxy.md`; db9d66ddf `frontend/src/jjscript/executor/commands/eval.ts`, `frontend/src/jjscript/executor/__tests__/classShellFlags.test.ts` (new); this entry; Status of the prompt
**Outcome**: ✅ completed
**Corregge**: 2026-11-08 03:40 (P-2026-11-08-0329, the drone run report)
**Causa**: (c)
**Regressions**: no. Gates at db9d66ddf: typecheck exit 0, typecheck:scripts exit 0, vitest 3 failed (the 3 known import reds) | 568 passed files, 15148 passed tests, build exit 0, check:docs exit 0
**Out-of-scope changes**: yes (`eval.ts` and its new test were outside the prompt's DOVE; widened by the chat before the change)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (probe acceptance, crops by the re-run of P-2026-11-08-0329)
**Notes**: The chat widened DOVE to eval.ts (flag reads only). The fix is shared: the same builder serves Petri, DCN, JjScript eval and validation. Red test first (4/4 red, path Association.superTypes.0.isPartial); bench 8/8 killed. Probe: L45d-1 and L45d-2 pass, Reset Running, σ0 classified Mode=Charging, Alert=Safe; then it aborts on its own locator (/^tick/ vs the label dcn-tick). Detail: discovery_2026-11-08_dcn_freeze_proxy.md.
**Prompt document name**: 2026-11-08 03:45

**Ticket** (medium): `dcn-drone-run.ts` presses the tick with `/^tick/i`, but the DCN inputs row labels it `dcn-tick` (MEAS `inputs row`), so the probe aborts after L45d-2 with a 30 s click timeout. Causa line: a latent bug in the shared builder (`isAbstract`/`isInterface`/`isPartial` have no getter and resolve to a same-named child); `cls.partial` falls back to the child again when the D field is unset (read, not measured).

## 2026-11-08 — test: DCN drone run in the Simulation panel, crops (P-2026-11-08-0329)
**Prompt**: `claude_2026-11-08_0329_prompt_dcn_l45d_visual.md`: probe `dcn-drone-run.ts` imports dcn-drone-objects.jjodel, opens the object diagram and the Simulation panel, Choices Random on a fixed seed, Reset, Ticks to Ready, takeOff, three Ticks; four crops and one MEAS per step. The first run stopped on the freeze (fixed by P-2026-11-08-0345); resumed from the chat after the tick selector fix.
**Files touched**: 53606f71c `frontend/scripts/probe/dcn-drone-run.ts` (committed by 0345); 32a3e617e the same probe, the tick matched by its label `dcn-tick`; this entry; Status of this prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no (probe only, no frontend/src change)
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (crops read by the chat 2026-11-08 04:24: 1-reset, 3-takeoff viewed; 2, 4 per MEAS; Charging to Ready to Flying, takeOff one trace step)
**Notes**: Probe 5/5 PASS, page errors none, seed 4242, Choices Random. dji reaches Mode=Ready on Tick 20 (battery 100), the limit exactly; takeOff is trace 20 to 21, Mode=Flying, speed 1; three Ticks fire Mode::Flying drain (distance 3, battery 97). Crops 1-reset 2-ready 3-takeoff 4-flying in ~/.jjodel-lanes/P-2026-11-08-0329/crops/. The panel shows «15 defects: dji.power (no slot and no default); ...» over the heading. Selector fix 32a3e617e.
**Prompt document name**: 2026-11-08 03:29

**Ticket** (low): the inputs row labels the Tick button with its raw id `dcn-tick` (MEAS `tick button label`), where every invocation has a readable label. Also seen, not fixed: the last-step line repeats the label (`dji.takeOff() in Mode::Ready: dji.takeOff() in Mode::Ready fired`); the chips title lists `wau1: ownedSensors = temp`, one of four sensors; every input is on while Running, takeOff in Charging included.

## 2026-11-08 — merge: dcn-l45 into alfonso-frontend-jjtl (P-2026-11-08-0430)
**Prompt**: `claude_2026-11-08_0430_prompt_merge_dcn-l45.md`, lane full (merge; zero conflicts measured): bring `dcn-l45` at 1d2691776 into the trunk with one `--no-ff` merge commit of the explicit sha, merge base 089b39fc9; re-measure, probes, gates, hard stop for the chat's GO.
**Files touched**: 617ad7579 (merge) — `frontend/src/components/editor-v2/sim/` (`SimulationPanel.tsx`, `simBridge.ts`, `simRoleStatus.ts`, two tests), `frontend/src/jjscript/executor/commands/eval.ts` and `classShellFlags.test.ts`, `frontend/src/model/simulation/dcn/dcnPanelText.ts` and its test, `frontend/scripts/probe/dcn-drone-run.ts`, two discovery reports, five prompts, `docs/log-inbox/dcn.md`; docs commit — this entry and the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on the merge: typecheck exit 0 (0 `error TS`), typecheck:scripts exit 0, vitest 3 failed | 569 passed files, 15165 passed and 2 skipped (expected 15139 + 26), 0 failed, the known 3 red at import; hooks 21 files 967/967 (expected 967 + 0), build exit 0, check:docs 5/5, check:agents green, check:scripts PASS, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (merge; app check by P-2026-11-08-0329, crops read by the chat C-2026-11-06-2159 at 04:24)
**Notes**: Zero conflicts, no union; merge tree c43096b29 equal to the merge-tree measure; 6 probes once each. Branch vitest not run in /Users/alfonso/jjodel-w-dcn-l45 (no node_modules; writing forbidden): 26 new tests counted at 1d2691776 (+6, +3, +4, +13), matched on the merge. check:docs reports 5/5, not the 4/4 of the prompt. Lane board not restarted (no change). App check by P-2026-11-08-0329, crops read by the chat 04:24.
**Prompt document name**: 2026-11-08 04:30

## 2026-11-08 — fix: DCN Simulation panel polish, findings of the L4.5 visual check (P-2026-11-08-1606)
**Prompt**: `claude_2026-11-08_1606_prompt_dcn_l46_panel_polish.md`, lane full: the Tick reads `Tick`; the last step says the input label once; a DCN input is on only when admissible, the title says why; the chips title lists a multi-valued slot; invocation arguments through `withInputs`; gates, mutants, one probe run.
**Files touched**: 1af6fc775, fe041980c, 040f431ee `frontend/src/model/simulation/dcn/dcnPanelText.ts` and its test; 69d4a4da7 the same, `frontend/src/components/editor-v2/sim/simBridge.ts`, `SimulationPanel.tsx`, `__tests__/simBridge.test.ts`; 4a7b147c6 `sim/simRunState.ts`, `__tests__/simBridge.test.ts`; 4bf647cf4 `frontend/scripts/probe/dcn-drone-run.ts`; docs commits: this entry, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: 2026-11-08 03:29 (the findings in its log entry)
**Causa**: (d)
**Regressions**: no
**Out-of-scope changes**: no (nine files, all in the DOVE of the prompt: dcnPanelText.ts and test, simBridge.ts and test, SimulationPanel.tsx, simRunState.ts, the probe, this inbox, the prompt)
**Layer Impact Report**: not-required
**Smoke visivo**: passato (crops read by the chat 2026-11-08 16:23: Tick label, takeOff greyed in Charging and in Flying, rampUp/rampDown on in Flying)
**Notes**: Gates: typecheck, typecheck:scripts, build, check:scripts exit 0; vitest 3 known import reds, 15441 passed. Bench 19/20 killed; survivor: the panel `on` line, held by probe L46-1/2. Probe 7/7, seed 4242, 20 Ticks to Ready. Item 5 measured failing; fixed for `self.[rate]`, the R-SIM-88 read form. Item 4 uses the DCN links, since σ holds the first target. `dcnClassificationLine` of the prompt is `dcnMarkingLine`. Causa: findings seen only in the L4.5 visual check.
**Prompt document name**: 2026-11-08 16:06

**Ticket** (medium): a bare argument name in a DCN body (`self.chargeRate := rate`) still halts with `'rate' does not exist`: the evaluation context is built in `dcnStep.ts` (`actions`), outside this lane's scope; `self.[rate]` works. A multi-valued attribute slot (not a link) still shows its first value: σ holds one and `dcnCompile.ts` was out of scope. A DCN argument named as a slot of its instance is not readable through `self.[...]` (σ is kept).

## 2026-11-08 — test: DCN drone fixture fills the empty slots, exports regenerated (P-2026-11-08-1652)
**Prompt**: `claude_2026-11-08_1652_prompt_dcn_l47_drone_data.md`, lane full: a value for `dji.power`, `dji.vmax` and every sensor slot, initial state still Charging and Safe; both exports, screenshots and `dcn-drone.json` regenerated; run probe once on the new export, no defects line, Ready within 20 Ticks.
**Files touched**: de1ff2fb8 `frontend/scripts/probe/dcn-drone-fixture.ts`, `docs/discovery/assets/dcn-drone/` (class-level and object-level png, `dcn-drone.json`); 11f6f1c0b `frontend/scripts/probe/dcn-drone-run.ts`; outside the repo `~/jjodel-demo-exports/dcn/dcn-drone.jjodel`, `dcn-drone-objects.jjodel`; docs commit: this entry, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: 2026-11-08 03:29 (the empty-slot finding in its log entry, «15 defects»)
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no (seven repo files, all in the DOVE of the prompt: the fixture, the run probe, three assets, this inbox, the prompt)
**Layer Impact Report**: not-required
**Smoke visivo**: passato (crop 1-reset read by the chat 2026-11-08 17:10: no defects line, Charging/Safe, Tick on, takeOff greyed)
**Notes**: Fixture 26/26 (O-6 new), dcn and instantiation problems zero, conformant. Defaults: power 0, unit, status OK, presence false. Slots: vmax 15, temp 20, wind 3, humidity 45, rain 0. Run probe 9/9, seed 4242: L47-1 no defects line (control: panel text, not a defective run), L47-2 Charging and Safe, Ready on Tick 20. Status committed per the prompt, ahead of the chat's check (P13). Object screenshot copied from DCN_CROPS. Crops in ~/.jjodel-lanes/P-2026-11-08-1652/crops/.
**Prompt document name**: 2026-11-08 16:52

## 2026-11-08 — merge: dcn-l47 into alfonso-frontend-jjtl (P-2026-11-08-1757)
**Prompt**: `claude_2026-11-08_1757_prompt_merge_dcn-l47.md`, lane full (merge; zero conflicts measured): bring `dcn-l47` at 04d739dd4 into the trunk with one `--no-ff` merge commit of the explicit sha, merge base 4c51808e8; re-measure, probes, gates, hard stop for the chat's GO.
**Files touched**: 4a75388f7 (merge) — `frontend/src/components/editor-v2/sim/` (`SimulationPanel.tsx`, `simBridge.ts`, `simRunState.ts`, `__tests__/simBridge.test.ts`), `frontend/src/model/simulation/dcn/dcnPanelText.ts` and its test, `frontend/scripts/probe/dcn-drone-fixture.ts`, `dcn-drone-run.ts`, three assets in `docs/discovery/assets/dcn-drone/`, two prompts, `docs/log-inbox/dcn.md`; docs commit — this entry and the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on the merge: typecheck exit 0 (0 `error TS`), typecheck:scripts exit 0, vitest 5 failed | 580 passed files, 15439 passed, 2 failed and 3 skipped (15444, expected 15431 + 13): the known 3 red at import and two load flakes accepted in the GO; hooks 21 files 967/967 (expected 967 + 0), build exit 0, check:docs 5/5, check:agents green, check:scripts PASS, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (merge; app checks by P-2026-11-08-1606 and P-2026-11-08-1652, crops read by the chat)
**Notes**: Zero conflicts, no union; merge tree f9a9dc478 equal to the measure; 10 probes as expected. Full vitest: 2 load flakes (languageService budget, laneRun monitor; load about 100), each green alone twice, files untouched by the branch, accepted in the GO. Branch vitest not run (no node_modules; writing forbidden): 13 new tests counted, total matched. check:docs 5/5, not the prompt's 4/4. Lane board not restarted (no change).
**Prompt document name**: 2026-11-08 17:57

## 2026-11-08 — feat: DCN run card state, pure per instance (P-2026-11-08-1829)
**Prompt**: `claude_2026-11-08_1829_prompt_dcn_s5_1_canvas_state.md`, lane full, slice 5 lane 1: `dcnCanvasState.ts`, plain data for one instance (viewpoints with active classes, dormant slots, tick monitors, static slots changed since Reset; null for a non-instance), test red first, gates, bench of at least 6 mutants. No UI.
**Files touched**: d614f6dde `frontend/src/model/simulation/dcn/dcnCanvasState.ts` (new), `frontend/src/model/simulation/dcn/__tests__/dcnCanvasState.test.ts` (new); docs commit: this entry, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: New module with test: dcnNodeStateOf adds nameOf (DcnEntry holds only the monitor id). classify covers all instances: WeakMap per state. Bench 19/20; survivor is the unreachable guard on an absent slot (R-DCN-3). Typecheck 0; vitest 15456 passed, 3 known import reds, irSelectionRing load red (hook timeout), alone 5/5; build 0. Gates through a temporary node_modules symlink to ~/jjodel (P14), removed after. A viewpoint with no class keeps its empty row.
**Prompt document name**: 2026-11-08 18:29

## 2026-11-08 — feat: DCN run card data reachable from the canvas (P-2026-11-08-1905)
**Prompt**: `claude_2026-11-08_1905_prompt_dcn_s5_2_registry.md`, lane full, slice 5 lane 2: the DCN run registry moves to a module simRunState can read, `getSimDcnNode(objectId)` on the shown step cached per record, tests red first, gates, bench of at least 5 mutants. No UI.
**Files touched**: b109e1479 `frontend/src/components/editor-v2/sim/simDcnRuns.ts` (new), `sim/simBridge.ts`, `sim/simRunState.ts`, `sim/__tests__/simBridge.test.ts`; docs commit: this entry, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Registry in simDcnRuns.ts; it gains nameOf (the lookup at Reset), since simRunState has no lookup. Tests in simBridge.test.ts on real startRun and presses. Bench 12/12. Typecheck 0; vitest 15464 passed, 3 known import reds, tolerant.test.ts load red (timing, 91 vs 50 ms), alone 64/64; build 0. Gates through a temporary node_modules symlink to ~/jjodel (P14), removed after.
**Prompt document name**: 2026-11-08 19:05

## 2026-11-08 — test: DCN drone object level in the UML object viewpoint (P-2026-11-08-1939)
**Prompt**: `claude_2026-11-08_1939_prompt_dcn_s5_0_object_view.md`, lane full, slice 5 lane 0 (R-DCN-29): the UML object views copied into the drone fixture, both exports, screenshots and `dcn-drone.json` regenerated, a check on the export's viewpoint, run probe once, screenshot read. Answer of the chat after the stop on the lost links: re-apply them after `buildLinks`, one MEAS per loss, a non-failing count.
**Files touched**: 13ff7af42 `frontend/scripts/probe/dcn-drone-fixture.ts`, `docs/discovery/assets/dcn-drone/` (class-level and object-level png, `dcn-drone.json`); outside the repo `~/jjodel-demo-exports/dcn/dcn-drone.jjodel`, `dcn-drone-objects.jjodel` (previous ones in `~/.jjodel-lanes/P-2026-11-08-1939/prev/`); docs commit: this entry, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no (six repo files, all in the DOVE of the prompt: the fixture, three assets, this inbox, the prompt)
**Layer Impact Report**: not-required
**Smoke visivo**: passato (screenshot read by the chat 2026-11-08 20:35: six instances with slot rows, readable, no overlap)
**Notes**: Fixture 30/30 (O-7, O-8, RT-1, L-1 new), dcn and instantiation problems zero, conformant. Run probe 9/9, no selector changed, Ready on Tick 20. Exports from the green run; earlier runs: 4 edited and 1 on HEAD each lost one link. The green run, with a settle added after buildLinks, lost none: the re-apply branch is unexercised. Own 3x2 grid in the viewpoint. check:scripts 0, tsc on the fixture 0; repo typecheck, vitest, build not run (no frontend/src change).
**Prompt document name**: 2026-11-08 19:39

**Ticket** (high, for a diagnosis lane): a containment write from `syncCreateCompositionLink` is lost about once per fixture build: 5 of 5 runs, load 3-13, also on unmodified HEAD, a different link each time (`WindSensor.ownedAttributes->p_WindSensor_speed`, `pkg.packagedElements->Boolean`, `TempSensor.ownedOperations->op_TempSensor_injectFailure` twice, `TempSensor.ownedAttributes->p_TempSensor_value`). Cause not diagnosed. A sixth run, with a settle added after `buildLinks`, lost none (L-1 counts 0): one observation, not a cause. The fixture now re-applies a lost link and L-1 reports it without failing.

**Ticket** (low): the copied row template shows `values[0]` only, so `wau1` reads `ownedSensors = temp` while the slot holds the four sensors. Kept as copied, by the chat's answer.

## 2026-11-08 — feat: DCN run card under the instance node (P-2026-11-08-2042)
**Prompt**: `claude_2026-11-08_2042_prompt_dcn_s5_3_run_card.md`, lane full, slice 5 lane 3 (R-DCN-29): the run card in `SimNodeRunState` below the node, viewpoint compartments, dormant slots, monitors, changed static slots, one column with the tags, no dashed ring; styles; the drone probe with DOM assertions and three crops; gates. After the stop on the test mock, the chat's answer: one line in that mock, a ticket on the panel chips.
**Files touched**: da677a25f `frontend/src/components/editor-v2/sim/SimNodeRunState.tsx`, `sim/simNodeRunState.scss`; 3a3563cc4 `frontend/scripts/probe/dcn-drone-run.ts`; 2b6effb56 `frontend/src/components/editor-v2/viewpoint/ir/__tests__/irActivityRender.test.ts`; docs commit: this entry, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: yes (4 tests of irActivityRender.test.ts, red because its mock lacked getSimDcnNode; fixed in the lane, no production behaviour affected)
**Out-of-scope changes**: yes (test mock only, granted by the chat: one line in irActivityRender.test.ts; six repo files in all, the five of the DOVE and this mock)
**Layer Impact Report**: not-required
**Smoke visivo**: passato (GO given; 1-charging and 2-flying read by the chat 2026-11-08 20:58: the card is right; 3-stepback read by the lane only)
**Notes**: Probe 17/17, port 3142. Run twice: in the first the open panel hid the card in the crops, so it is hidden for the crop only. Ring absent on dji with enabled true. Typecheck, scripts, build 0; vitest 15465 passed, 3 known import reds. Stopped once: the card broke the mock in irActivityRender.test.ts (4 reds, under viewpoint/ir/); the chat granted one line. Column only around a card, Petri DOM unchanged. At this zoom the open panel covers dji's card.
**Prompt document name**: 2026-11-08 20:42

**Ticket** (medium): the panel Classification chips do not follow the viewed step at step back (R-SIM-106): with the timeline at step 0 the card reads Charging while the chips read `dji.Mode = Flying` (probe MEAS `card step back`, `panelChips`).

## 2026-11-08 — merge: dcn-s5 into alfonso-frontend-jjtl (P-2026-11-08-2122)
**Prompt**: `claude_2026-11-08_2122_prompt_merge_dcn-s5.md`, lane full (merge; 1 conflict measured): bring `dcn-s5` at bf8fc1454 into the trunk with one `--no-ff` merge commit of the explicit sha, merge base 4a75388f7; re-measure, probes, union of `docs/log-inbox/dcn.md`, gates, hard stop for the chat's GO.
**Files touched**: 0a8e21f10 (merge), 22 files — `frontend/src/components/editor-v2/sim/` (`SimNodeRunState.tsx`, `simNodeRunState.scss`, `simBridge.ts`, `simDcnRuns.ts`, `simRunState.ts`, `__tests__/simBridge.test.ts`), `viewpoint/ir/__tests__/irActivityRender.test.ts`, `frontend/src/model/simulation/dcn/dcnCanvasState.ts` and its test, `frontend/scripts/probe/dcn-drone-fixture.ts`, `dcn-drone-run.ts`, three assets in `docs/discovery/assets/dcn-drone/`, `docs/discovery/discovery_2026-11-08_dcn_slice5_rendering.md`, five prompts, `docs/decisions.md`, `docs/log-inbox/dcn.md`; docs commit — this entry and the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on the merge: typecheck exit 0 (0 `error TS`), typecheck:scripts exit 0, vitest 4 failed | 584 passed files, 15543 passed, 0 failed and 3 skipped (15546, expected 15522 + 24): the known 3 red at import and one load flake accepted in the GO; hooks 21 files 967/967 (expected 967 + 0), build exit 0, check:docs 5/5, check:agents green, check:scripts PASS, check:addonly PASS.
**Out-of-scope changes**: no (above five files: the merge brings the branch's 22, listed in Files touched)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (merge; app check by P-2026-11-08-2042, crops read by the chat 20:58)
**Notes**: One conflict, `docs/log-inbox/dcn.md`, by union (trunk 12 lines, a blank, branch 57); all probes as expected. Full vitest: 1 load flake (`irCollapsedRender` afterAll timeout, load about 65), green alone twice, untouched by the branch, red on the trunk tip too, accepted in the GO. Branch vitest not run (no node_modules; writing forbidden): 24 new tests counted, total matched. check:docs 5/5, not the prompt's 4/4. Lane board not restarted (no change).
**Prompt document name**: 2026-11-08 21:22

## 2026-11-08 — feat: DCN snapshot copy, the pure plan (P-2026-11-08-2124)
**Prompt**: `claude_2026-11-08_2124_prompt_dcn_s5_4_snapshot_plan.md`, lane full, slice 5 lane 4 (R-DCN-27, R-DCN-30): `planSnapshot`, the ordered list of operations that copy an M1 model and write σ over it, executing nothing, with its test red first; gates; bench.
**Files touched**: 73476ef3f `frontend/src/components/editor-v2/sim/simSnapshot.ts` (new), `frontend/src/components/editor-v2/sim/__tests__/simSnapshot.test.ts` (new); docs commit: this entry, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: σ goes on the first holder of the first Slot (slots are objects, as in slotsOf); enum slots point to the literal. Outside-model targets and LiteralNull holders are listed in `unwritten`, for lane 5 to show. Bench 31/31, one survivor first. Typecheck, build 0; vitest 15500 passed, 3 known import reds. Temporary node_modules link (P14), removed. Red first at the import.
**Prompt document name**: 2026-11-08 21:24

## 2026-11-08 — feat: DCN snapshot written as a new model, layout, exact match (P-2026-11-08-2355)
**Prompt**: `claude_2026-11-08_2157_prompt_dcn_s5_5_snapshot_write.md`, `claude_2026-11-08_2216_prompt_dcn_s5_5b_snapshot_write_cont.md`, `claude_2026-11-08_2320_prompt_dcn_s5_5c_snapshot_layout.md`, `claude_2026-11-08_2355_prompt_dcn_s5_5d_snapshot_close.md`, lanes full and critical, slice 5 lane 5 (R-DCN-30): write a run snapshot as a new model in one undo, keep the source layout, match source vertices by id, probe with edges on open; gates; closure
**Files touched**: 3cc93959d, f26b6faa6, 31db26323, 220791eb5 `frontend/src/components/editor-v2/sim/simSnapshotWrite.ts` (new), `frontend/src/components/editor-v2/sim/__tests__/simSnapshotWrite.test.ts` (new); 220791eb5 `frontend/src/components/editor-v2/sim/simSnapshot.ts`, `frontend/src/components/editor-v2/sim/__tests__/simSnapshot.test.ts`; aa2c628f8, 50fe1ccbc `frontend/scripts/probe/dcn-snapshot.ts` (new); 795940ae1, 765f6068d `docs/discovery/lir_2026-11-08_dcn_snapshot_write.md` (new); docs commits: this entry, Status of the four prompts
**Outcome**: ✅ completed
**Corregge**: 2026-11-08 23:50 (P-2026-11-08-2320 stopped at the context ceiling, closure owed)
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: no (11 files, all in the prompts' DOVE: the writer, the plan and their two tests, the probe, the LIR, this inbox, the four prompts)
**Layer Impact Report**: produced: docs/discovery/lir_2026-11-08_dcn_snapshot_write.md, with its addendum
**Smoke visivo**: passato (crop of P-2026-11-08-2320 read by the chat 23:53, dji's seven rows visible)
**Notes**: Objects the plan adds still get the Step 2bis grid, which supersedes the 2216 ticket for the rest. SN-24: source and snapshot draw 0 edges of 188 stored, same endpoints; the control on the 0 is the node count. Second cause (d): the overlap of 2320 seen only at the visual check. Bench 5/5 on sourceId, 19/19 on the layout. Vitest 15542 passed, 3 known import reds. Probe 24/24, ~/.jjodel-lanes/P-2026-11-08-2355.
**Prompt document name**: 2026-11-08 23:55

**Ticket** (low): the row template shows values[0] of a multi-valued slot.

## 2026-11-09 — feat: DCN Save snapshot button in the Simulation panel (P-2026-11-09-0017)
**Prompt**: `claude_2026-11-09_0017_prompt_dcn_s5_6_snapshot_button.md`, the button after Stop for a DCN run, its line, the probe by the button, crops.
**Files touched**: 0e71ec074 `frontend/src/components/editor-v2/sim/SimulationPanel.tsx`, `frontend/src/components/editor-v2/sim/simSnapshotButton.ts` (new), `frontend/src/components/editor-v2/sim/__tests__/simSnapshotButton.test.ts` (new); 55fe8cbb8 `frontend/scripts/probe/dcn-snapshot.ts`; this inbox; the Status of the prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown
**Out-of-scope changes**: no (6 files, all in the DOVE of the prompt: panel, helper, its test, probe, this inbox, the prompt; the stylesheet needed no change)
**Layer Impact Report**: not-required
**Smoke visivo**: passato (GO given; 1-button and 2-saved read by the chat 2026-11-09 00:47: camera button last in the transport row, Saved as drone (snapshot step 24))
**Notes**: Probe 29 PASS, 0 FAIL, SN-25..29 new. SN-30, a Petri run has no button, was skipped by MEAS: no Simulation panel on demoNet after two open2, so that absence rests on the dcnEngine guard, not on a browser read; hence Regressions unknown. SN-29: Play on DCN ends in its first beat, the off state read by a MutationObserver. Vitest: the 3 known import reds, 15551 pass. The load wait used Monitor, the wait the harness allows; no lane work ran in it.
**Prompt document name**: 2026-11-09 00:17

## 2026-11-09 — merge: dcn-s5 into alfonso-frontend-jjtl (P-2026-11-09-0053)
**Prompt**: `claude_2026-11-09_0053_prompt_merge_dcn-s5.md`, lane full (merge; 1 conflict measured): bring `dcn-s5` at 013f2f912 into the trunk with one `--no-ff` merge commit of the explicit sha, merge base bf8fc1454; re-measure, probes, union of `docs/log-inbox/dcn.md`, gates, hard stop for the chat's GO.
**Files touched**: dfac90f9e (merge), 16 files — `frontend/src/components/editor-v2/sim/` (`SimulationPanel.tsx`, `simSnapshot.ts`, `simSnapshotButton.ts`, `simSnapshotWrite.ts`, their three tests in `__tests__/`), `frontend/scripts/probe/dcn-snapshot.ts`, `docs/discovery/lir_2026-11-08_dcn_snapshot_write.md`, six prompts, `docs/log-inbox/dcn.md`; docs commit — this entry and the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on the merge: typecheck exit 0 (0 `error TS`), typecheck:scripts exit 0, vitest 3 failed | 593 passed files, 15732 passed, 0 failed and 3 skipped (15735, expected 15649 + 86): the known 3 red at import; hooks 21 files 967/967 (expected 967 + 0), build exit 0, check:docs 5/5, check:agents green, check:scripts PASS, check:addonly PASS.
**Out-of-scope changes**: no (above five files: the merge brings the branch's 16, listed in Files touched)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (merge; app checks by P-2026-11-09-0017 and P-2026-11-08-2320, crops read by the chat)
**Notes**: One conflict, `docs/log-inbox/dcn.md`, by union (trunk 12 lines, a blank, branch 40); probes as expected. Tip precondition waived by the chat: dcn-s5 moved to 57a7fc6da in session (P-2026-11-09-0055, not merged). 86 new tests run on the merge, total matched. First full vitest: irSelectionRing afterAll timeout, load about 30, green alone twice and in the rerun, accepted in the GO. check:docs 5/5, not 4/4. Lane board not restarted (no change).
**Prompt document name**: 2026-11-09 00:53

## 2026-11-09 — fix: DCN bare invocation arguments, chips at step back (P-2026-11-09-0055)
**Prompt**: `claude_2026-11-09_0055_prompt_dcn_s5_t_tickets.md`, lane full: an argument read by its bare name in a DCN body and precondition; the panel's Classification chips follow the shown step (R-SIM-106); one probe run with the step-back check and a crop; gates, mutants.
**Files touched**: 57a7fc6da `frontend/src/model/simulation/dcn/dcnStep.ts` and its test, `frontend/src/components/editor-v2/sim/__tests__/simBridge.test.ts`; 10b207546 `frontend/src/components/editor-v2/sim/simBridge.ts`, `sim/SimulationPanel.tsx`, the same test; 93619a11a `frontend/scripts/probe/dcn-drone-run.ts`; docs commits: this entry, Status of the prompt
**Outcome**: ✅ completed
**Corregge**: 2026-11-08 16:06 and 2026-11-08 20:42 (their tickets)
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no (eight files, all in the DOVE of the prompt: dcnStep.ts and test, simBridge.ts and test, SimulationPanel.tsx, the probe, this inbox, the prompt)
**Layer Impact Report**: not-required
**Smoke visivo**: passato (GO given; 1-stepback-chips read by the chat 2026-11-09 01:13: slider at step 0, chips dji.Mode = Charging)
**Notes**: Probe 18/18, port 3155. Typecheck, scripts, build 0; vitest 15562 passed, 3 known import reds. Bench 12/13, survivor equivalent. Causa per ticket: 1606 (c), bare names outside the context; 2042 (c), the panel's view off the version. Slot keeps σ as self.[name]; roots win over an argument, an argument over an instance. Petri chips stay live: the panel's Petri line is live too. dji.charge(rate) not probed: in the drone charge is a monitor, no parameter.
**Prompt document name**: 2026-11-09 00:55

**Ticket** (low): `SimInspector.tsx:415` calls `markingChips(state, lookup)` without the net, so on a DCN run it lists places, of which a DCN net has none (read, not run). The panel's status line stays on the live step while a past step is shown (crop: `step 24` at step 0).

## 2026-11-09 — feat: DCN coherence roles and their reader (P-2026-11-09-0124)
**Prompt**: `claude_2026-11-09_0124_prompt_dcn_s5_7_coherence_roles.md`, lane full: nine optional roles of the dcn group binding coherence constraints, and a reader returning the constraints as plain data, with a defect for a bad k.
**Files touched**: d6e051d6c `frontend/src/model/simulation/roleCatalog.ts`, `frontend/src/model/simulation/dcn/dcnRoles.ts`, `frontend/src/model/simulation/profileCodec.ts`, `frontend/src/model/simulation/__tests__/roleCatalog.test.ts`, `frontend/src/model/simulation/__tests__/simProfiles.test.ts`, `frontend/src/model/simulation/dcn/__tests__/dcnRoles.test.ts`, `frontend/src/components/editor-v2/sim/__tests__/simRolesDraft.test.ts`; this inbox and the prompt's Status line.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: yes (minor, accepted by the chat: a dcn user copy stored before these roles now reads as modified, see the ticket below)
**Out-of-scope changes**: yes (granted by the chat, nine files in all: `profileCodec.ts` for the off-and-omit fill of the nine roles, three lines of `simRolesDraft.test.ts`; `simProfiles.ts` needed no change, its dcn role list derives from the group)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (no UI path; GO given by the chat 2026-11-09)
**Notes**: Two stops, both granted by the chat: DOVE cited a wrong directory; the new roles made stored dcn profiles undecodable. Reader: dcnCoherenceFromRoles(stc, view), a bad k is a DeclarationDefect `bounds` and drops the pattern only. Typecheck, build 0; vitest 15586 passed, 3 known import reds; check:docs 0. Bench 22/22. Gates ran through a temporary node_modules symlink to ~/jjodel, removed after.
**Prompt document name**: 2026-11-09 01:24

**Ticket** (low): `isModified` (`simRolesDraft.ts:402`) compares a user copy with its system profile, where the nine coherence roles are in edit: a dcn copy stored before them holds them off, so it reads as modified. The copy stays readable and re-encodes to the same string. Left as is by the chat.

## 2026-11-09 — test: DCN coherence constraints in the drone fixture (P-2026-11-09-0237)
**Prompt**: `claude_2026-11-09_0237_prompt_dcn_s5_8_coherence_fixture.md`, lane full: three coherence constraints on Drone in the fixture, the nine coherence roles bound, checks through `dcnCoherenceFromRoles`, exports and measures regenerated.
**Files touched**: b139d21b6 `frontend/scripts/probe/dcn-drone-fixture.ts`; 48f296d16 `docs/discovery/assets/dcn-drone/dcn-drone.json`, `docs/discovery/assets/dcn-drone/dcn-drone-class-level-light.png`; this inbox and the prompt's Status line. Outside the repo: both exports in `~/jjodel-demo-exports/dcn/`, previous ones in `~/.jjodel-lanes/P-2026-11-09-0237/prev/`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (fixture and exports)
**Notes**: Constraints are root objects of the M1 model: the metamodel gives them no container. Fixture probe 36/36, six new (CC-1..3, V-2, V-3, D-2); dcn-drone-run 18/18 on the new export. The export state is LZ-compressed, so a plain grep finds nothing; decompressed, both exports hold the nine roles and the constraints. Typecheck, build, check:scripts 0. Temporary node_modules symlink to ~/jjodel, removed after.
**Prompt document name**: 2026-11-09 02:37

## 2026-11-09 — feat: DCN coherence constraints over a trajectory (P-2026-11-09-0259)
**Prompt**: `claude_2026-11-09_0259_prompt_dcn_s5_9_coherence_eval.md`, lane full: a pure module compiling the coherence constraints and folding φ, BoundedPersistence and BoundedResponse over σ0..σn, per instance by context, with hits and pending responses; no wiring, no UI.
**Files touched**: ae14c5fa9 `frontend/src/model/simulation/dcn/dcnCoherence.ts`, `frontend/src/model/simulation/dcn/__tests__/dcnCoherence.test.ts`; this inbox and the prompt's Status line.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (no UI path)
**Notes**: Semantics from SoSyM 2026 §3.1 (Examples 1, 2) and §4.2 (Def. 5). Test 42, bench 36/36. Unattended: φ and ψ at one step are one hit, φ first; an expression failing on a σ goes in `failures` and holds nothing; a blank pattern expression or no context is a `record` defect. Answers cached per configuration, the fold reruns. Typecheck, build 0; vitest 15628 passed, 3 known import reds. Temporary node_modules symlink to ~/jjodel, removed after.
**Prompt document name**: 2026-11-09 02:59

## 2026-11-09 — feat: DCN coherence constraints in a run, as watch hits (P-2026-11-09-0320)
**Prompt**: `claude_2026-11-09_0320_prompt_dcn_s5_10_coherence_wiring.md`, lane full: compile the coherence constraints at Reset, report their hits as invariants `<constraint>@<instance>` of `watchResults`, tests, the drone probe.
**Files touched**: 31744a717 `frontend/src/components/editor-v2/sim/simBridge.ts`, `frontend/src/components/editor-v2/sim/simDcnRuns.ts`, `frontend/src/components/editor-v2/sim/__tests__/simBridge.test.ts`; 25532aae7 `frontend/scripts/probe/dcn-drone-run.ts`; this inbox and the prompt's Status line.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passed (crop 1-hit read by the chat 2026-11-09 03:50: hit line speedLimit@dji at step 39)
**Notes**: Fold over σ(n−reach)..σn, replayed below the kept cut; a step's report kept per configuration. φ and ψ at one step stay one pointwise hit (lane 9). Hit at step 39, speed 16. Play has no ε on DCN: the stop is the press and clock path. The hit line stays live under the slider, inspector rows follow it. Test +11, bench 13/13, probe 22/22. Typecheck, build 0; vitest 15639, 3 known reds. Temporary node_modules link removed.
**Prompt document name**: 2026-11-09 03:20

**Ticket** (medium): Play never presses on a DCN run: every DCN transition has a trigger, so `playTick` finds no ε candidate and stops with `event` (test and probe, «Play waits for an event»). R-SIM-137's stop on a hit is reachable only by a pressed step or a clock (`SimulationPanel.tsx:803`).

**Ticket** (low): the panel's hit line reads the live step, also while the timeline shows a past one (probe: step 38 shown, line at step 39); the inspector's rows follow the step shown. Same for Petri watches.

## 2026-11-09 — merge: dcn-s5 into alfonso-frontend-jjtl (P-2026-11-09-0350)
**Prompt**: `claude_2026-11-09_0350_prompt_merge_dcn-s5.md`, lane full (merge; 1 conflict measured): bring `dcn-s5` at faa7b952c into the trunk with one `--no-ff` merge commit of the explicit sha, merge base 013f2f912; re-measure, probes, union of `docs/log-inbox/dcn.md`, gates, hard stop for the chat's GO.
**Files touched**: 42a62568a (merge), 25 files — `frontend/src/components/editor-v2/sim/` (`SimulationPanel.tsx`, `simBridge.ts`, `simDcnRuns.ts`, tests `simBridge`, `simRolesDraft`), `frontend/src/model/simulation/` (`profileCodec.ts`, `roleCatalog.ts`, tests `roleCatalog`, `simProfiles`; `dcn/dcnCoherence.ts`, `dcn/dcnRoles.ts`, `dcn/dcnStep.ts`, tests `dcnCoherence`, `dcnRoles`, `dcnStep`), `frontend/scripts/probe/` (`dcn-drone-fixture.ts`, `dcn-drone-run.ts`), `docs/discovery/assets/dcn-drone/` (2 files), five prompts, `docs/log-inbox/dcn.md`; docs commit — this entry and the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on the merge: typecheck exit 0 (0 `error TS`), typecheck:scripts exit 0, vitest 3 failed | 594 passed files, 15820 passed, 0 failed and 3 skipped (15823, expected 15735 + 88): the known 3 red at import; hooks 21 files 967/967 (expected 967 + 0), build exit 0, check:docs 5/5, check:agents green, check:scripts PASS, check:addonly PASS.
**Out-of-scope changes**: no (above five files: the merge brings the branch's 25, listed in Files touched)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (merge; app checks by P-2026-11-09-0055 and P-2026-11-09-0320, crops read by the chat)
**Notes**: One conflict, `docs/log-inbox/dcn.md`, by union (trunk 12 lines, a blank, branch 72); probes as expected. Vitest could not run on faa7b952c: its worktree has no node_modules; the 88 new tests were counted on the staged merge (353 on the trunk tip, 441 merged), total matched. check:docs 5/5, not 4/4. Lane board not restarted (no change). Exit codes of typecheck, build and the checks read in a second run: the first run's tail cut them.
**Prompt document name**: 2026-11-09 03:50

## 2026-11-09 — fix: queued slot appends keep every write of a burst (P-2026-11-09-1227, P-2026-11-09-1323)
**Prompt**: `claude_2026-11-09_1227_prompt_lost_link_fix.md`, lane full, critical, stopped at the context ceiling after the mutation bench, and `claude_2026-11-09_1323_prompt_lost_link_fix_close.md`, final gates, LIR addendum and docs: the queued appends overlay, option A of `discovery_2026-11-09_lost_containment_write.md`, on the five append sites.
**Files touched**: 6b66f67ad `docs/discovery/lir_2026-11-09_queued_appends.md`; f9b8f2e2a `frontend/src/components/editor-v2/sync/slotAppendQueue.ts`, `frontend/src/components/editor-v2/sync/__tests__/slotAppendQueue.test.ts`; 3d567c77a `frontend/src/components/editor-v2/sync/canvasToJjom.ts`, `frontend/src/components/editor-v2/EditorV2.tsx`, `frontend/src/components/contextMenu/ContextMenu.tsx`; c3eabab15 `frontend/scripts/probe/lost-containment-write.ts`; 0971567bb `slotAppendQueue.test.ts`; 3b7e06289 the LIR's Measures; closure commit: this entry, Status of the two prompts
**Outcome**: ✅ completed
**Corregge**: 2026-11-08 19:39 ticket of P-2026-11-08-1939, a containment write from `syncCreateCompositionLink` lost about once per fixture build
**Causa**: (c)
**Regressions**: unknown. Gates on the final tree: typecheck exit 0, typecheck:scripts exit 0, build exit 0, check:docs exit 0. Vitest, first run: 3 failed | 597 passed files, 15881 passed, 3 skipped (15884), the known 3 red at import. Second run, exit 1, also `laneRun.test.ts` (timeout at 15000 ms) and `languageService.test.ts` (52.4 ms against a 50 ms budget), load reds with a build alongside: each passes alone, exit 0, 145/145 and 62/62. The probes reach two quick drops and scripted bursts; Families.ecore import, open an existing project and save and reopen are not reached.
**Out-of-scope changes**: yes: `frontend/src/components/contextMenu/ContextMenu.tsx` in place of the `editor-v2` path of the DOVE, which has no append site, accepted by Alfonso. Above five files: ten, listed in Files touched; the others are in the DOVE of the two prompts. Two fixture assets overwritten by a run were restored, no net change.
**Layer Impact Report**: docs/discovery/lir_2026-11-09_queued_appends.md (6b66f67ad before the sites; Measures 3b7e06289)
**Smoke visivo**: probe MEAS, no crop (`lost-containment-write.ts`, DONE 14 passed, 0 failed; LIR, Measures)
**Notes**: Cause: two appends plan one index from a store that does not hold the first yet, the second overwrites it (discovery §6). Probe: kept 1 to 2 at same tick and 60 ms, undo grouping unchanged (LIR, Measures). 10 burst runs, 0 lost. Fixture L-1 0 losses, 33 pass, 2 fail (EX-1, EX-2, below). Mutation 15/17, M10 and M17 equivalent (bench in 0971567bb). `applyMembershipOps` is at `:1794` since the fix, `:1793` in the prompts.
**Prompt document name**: 2026-11-09 12:27

**Ticket** (medium, for a lane of its own): two writes have the read-modify-write shape of the routed sites and do not go through `planSlotAppend`: `LModelElement.tsx:7425` (`this.set_values([...(c as Context).data.values, dobj.id], c as Context)`) and `applyMembershipOps` (`EditorV2.tsx:1794`; `nextValues(slot.__raw?.values ?? [], op)` at `:1799`, then `slot.values = next`). Whether a burst reaches them was not measured.

**Ticket** (low): the drone fixture's EX-1 and EX-2 need `GV_SAVE`: `dcn-drone-fixture.ts:943` and `:1096` compute `process.env.GV_SAVE ? ... : null`, so without it both fail with `{"file":null}` whatever the code does. That is the run of P-2026-11-09-1227 (`DONE pass=33 fail=2`, these two); not rerun.

## 2026-11-09 — merge: lost-link-fix into alfonso-frontend-jjtl (P-2026-11-09-1420)
**Prompt**: `claude_2026-11-09_1420_prompt_merge_lost-link-fix.md`, lane full, merge rendered by `lane-run merge`: `lost-link-fix` at `1070a45a1` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `7571f8a53`, 18 commits on the branch side, on the trunk side only this prompt's `96e49ca1a`.
**Files touched**: merge `cbd3d6115`, 14 files from the branch side: `docs/discovery/discovery_2026-11-09_lost_containment_write.md`, `docs/discovery/lir_2026-11-09_queued_appends.md`, `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-11-09_1020_prompt_lost_containment_discovery.md`, `docs/prompts/claude_2026-11-09_1227_prompt_lost_link_fix.md`, `docs/prompts/claude_2026-11-09_1323_prompt_lost_link_fix_close.md`, `docs/prompts/claude_2026-11-09_1347_prompt_lost-link-fix_take_trunk.md`, `docs/prompts/claude_2026-11-09_1358_prompt_lost_link_fix_merge_gates.md`, `frontend/scripts/probe/lost-containment-write.ts`, `frontend/src/components/contextMenu/ContextMenu.tsx`, `frontend/src/components/editor-v2/EditorV2.tsx`, `frontend/src/components/editor-v2/sync/__tests__/slotAppendQueue.test.ts`, `frontend/src/components/editor-v2/sync/canvasToJjom.ts`, `frontend/src/components/editor-v2/sync/slotAppendQueue.ts`. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Gates on `cbd3d6115`: typecheck exit 0; typecheck:scripts exit 0; vitest 3 failed | 601 passed files (604), 15964 passed, 3 skipped (15967), equal to the expected total (trunk tip 600/603 and 15945, plus the branch's 1 file and 19 tests), the same 3 red at import; hooks 21 files, 967 tests, equal to the trunk; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS. The merged app was not opened in a browser by this session.
**Out-of-scope changes**: no. Above five files (RC-11): the 14 of the merge, listed in Files touched, all from the branch side, none edited by hand.
**Layer Impact Report**: not-required (no sync or D-L file edited by hand; the branch's `canvasToJjom.ts` change carries `docs/discovery/lir_2026-11-09_queued_appends.md`)
**Smoke visivo**: non eseguito su 3001 — GO della chat, unattended, per probe sul branch fuso (P-2026-11-09-1358): forced arms true/true 5/5, burst lost [0,0,0,0,0], two drops same tick/60 ms/700 ms kept 2 of 2. Families.ecore import, open, save and reopen on 3001 left to Alfonso.
**Notes**: No union resolution. Probe on the merge-tree `9569c8642`: the fix heading once in `dcn.md`. Prompt expected check:docs 4/4: the gate has 5 checks now (A to E), all pass. A first hook-test run failed with MODULE_NOT_FOUND from a working-directory race between parallel calls; the solo rerun was green. The Status line carries the template's wording, the acceptance actually given is the one in Smoke visivo. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-11-09 14:20

## 2026-11-27 — discovery: the class-level DCN viewpoint «DCN class diagram» (P-2026-11-27-2058)
**Prompt**: `claude_2026-11-27_2058_prompt_dcn_class_viewpoint_discovery.md`, read-only discovery: what the drone class level draws today, the draft `claude_spec_2026-11-27_dcn_concrete_syntax.md` §3 mapped onto the IR, reuse of `CLASS_VIEWS`, other surfaces, critical zone, lane plan.
**Files touched**: `docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` (`e8b8c40d0`); this commit: this entry and the Status of the prompt file. Throwaway probe `frontend/scripts/smoke/_tmp_dcn_classvp.ts`, gitignored, not committed.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no (no code changed)
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Measured on port 3147, three probe runs: 73 views validate clean, the 20 DCN elements are drawn once each, and the two-level nesting holds at rest and after a reload. Partitions overlap the static class's rows. Not measured: the drag (the node was off-screen), the crops (the viewport was off the nodes), the full Q1 census (`onlyRenderVisible`) and the creation dot. Causa (g): probe viewport; run 2 also had a probe `eq` bug. The 60-minute limit was reached. Details are in the report §0 and §2.
**Prompt document name**: 2026-11-27 20:58

**Ticket** (high, for the first implementation lane): `pickViewpoint` (`bpmn-lanes-fixture.ts:331-336`) clicks `.toolbar-viewpoint-trigger`, removed by R-MT-39; the picker is `button.syntax-chip` (`Toolbar.tsx:1285`). Measured: a 30 s timeout. `dcn-drone-fixture.ts:1084` (O-7, O-8, RT-1) and `uml-class-object-fixture.ts` fail at their viewpoint step on the current trunk.

## 2026-11-28 — feat: partitions below the container's own content, `content: 'above'` (P-2026-11-27-2340)
**Prompt**: `claude_2026-11-27_2340_prompt_ir_partitions_below_content.md`, lane full: an additive `ContainmentLayout` key that starts the partitions of a vertical `partitions` container under its measured content (R-DCN-39), plus `pickViewpoint` of `bpmn-lanes-fixture.ts` on the syntax chip. Two continuations after the context ceiling.
**Files touched**: `b30dfd607` discovery `docs/discovery/discovery_2026-11-27_ir_partitions_below_content.md`; `e8268764f` and `348c6a61f` `frontend/scripts/probe/bpmn-lanes-fixture.ts`; `cac807bdd` under `frontend/src/components/editor-v2/viewpoint/ir/`: `irTypes.ts`, `irCompile.ts`, `irValidate.ts`, `irPartitions.ts`, `irContainment.ts`, `useIRContainment.ts`, `IRNodeContent.tsx`, `irContainerContent.ts` (new), `__tests__/ir.test.ts`, `__tests__/irContainerLayout.test.ts`, `__tests__/irPartitions.test.ts`, `__tests__/irValidate.test.ts`; `a90c93adc` `docs/spec/claude_spec_2026-10-10_ir_graphvertex_containment_addendum.md` §13, `docs/decisions.md` R-GV-19; this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown: vitest `viewpoint/ir` 60 files, 1334 passed, and `bpmn-lanes-fixture.ts` 12 of 12 with its pools unchanged; the two other fixtures now pass their viewpoint step and fail later, not diagnosed (tickets below).
**Out-of-scope changes**: no. Above five files (RC-11): the 12 of `cac807bdd`, the exact list of discovery §4, listed in Files touched.
**Layer Impact Report**: produced (in chat, first session: Canvas v2-flow only; no §3.1 sync file touched, `viewpoint/ir/` is in the §3.1 table)
**Smoke visivo**: passato (probe on port 3147, light theme, three crops in `~/.jjodel-lanes/P-2026-11-27-2340/crops/`, measured from the DOM; not checked by Alfonso)
**Notes**: Decisions in R-GV-19, provisional, unattended. Mutation bench M1..M8 killed, in the body of `cac807bdd`. Probe `_tmp_dcn_content_above.ts`, gitignored: Mode of Drone from y 187 under the last row at 182.8, at rest, after a drag of (196, 116) and after a reload; WAU label to 459.9, Alert from 460. Gates: typecheck, typecheck:scripts, build exit 0; check:docs on this commit.
**Prompt document name**: 2026-11-27 23:40

**Ticket** (medium): `dcn-drone-fixture.ts` on `348c6a61f`: 30 PASS, 2 FAIL (EX-1, EX-2, no `GV_SAVE`), O-8 passes through the fixed `pickViewpoint`; then `pickViewpoint(page, 'Abstract syntax')` at `:1100` times out waiting for the option: the chip click returned, the listbox showed no such option. Log `~/.jjodel-lanes/P-2026-11-27-2340/probe-dcn-drone-fixture.log`. Hypothesis, not measured: `.dock-tabpane-active` matches one pane per dock box, so `.first()` may pick another box's chip, or toggle a listbox that was already open.

**Ticket** (medium): `uml-class-object-fixture.ts` on `348c6a61f`: CD checks pass, then the object diagram draws no node (OD-1, OD-2, OD-4 FAIL, `object nodes []`) and the run crashes at `:806`: `check` receives `dune?.rows` undefined and `JSON.stringify(undefined).slice` throws (`:58`). Log `~/.jjodel-lanes/P-2026-11-27-2340/probe-uml-class-object-fixture.log`.

**Ticket** (low): `.toolbar-viewpoint-trigger`, removed by R-MT-39, is still read by 13 files under `frontend/scripts/probe/` (grep on `348c6a61f`): `bpmn-lanes-fixture.ts:728,733` (other scenes), `gv-right-margin.ts`, `library-gallery-clone.ts`, `lost-containment-write.ts`, `new-model-instantiate.ts`, `onto-binding-editor.ts`, `onto-mlm.ts`, `onto-s2-instantiate.ts`, `onto-s3a-slot-problems.ts`, `onto-s3b-ghost-rows.ts`, `onto-s4-links.ts`, `onto-split-rail.ts`, `uml-class-object-fixture.ts:931` (the round trip's open guard).

**Ticket** (low): R-GV-19 limits. The toolbar Auto layout (`utils/elkContainers.ts`, its `layoutPartitions` call near `:267`) does not pass the content, so it lays a `content: 'above'` stack out as without the key; the authoring form keeps `content` across a switch of mode or axis, which `validateIR` then refuses; an `n` band overlaps the content (spec addendum §13.6).

## 2026-11-28 — feat: rows that wrap at a maximum width, `TextStyle.wrap` (P-2026-11-28-0105)
**Prompt**: `claude_2026-11-28_0105_prompt_ir_row_wrap.md`, lane full: an additive `TextStyle.wrap: { maxWidth }` so the DCN `inv:` row is shown in full and wrapped (R-DCN-40). One continuation after the context ceiling.
**Files touched**: `0f046464b` discovery `docs/discovery/discovery_2026-11-28_ir_row_wrap.md`; `f68e8a572` under `frontend/src/components/editor-v2/viewpoint/ir/`: `irTypes.ts`, `irCompile.ts`, `irValidate.ts`, `irStyle.ts`, `IRRow.tsx`, `IRNodeContent.tsx`, `__tests__/irRowWrap.test.ts` (new); `8368d260e` `docs/spec/claude_spec_2026-07-27_ir_textstyle_addendum.md` §13, `docs/decisions.md` R-GV-20; this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no. Above five files (RC-11): the 7 of `f68e8a572`, all in discovery §3, listed in Files touched; `useContentSize.ts` and `irContainerContent.ts` not touched.
**Layer Impact Report**: skipped (no §3.1 sync file touched, but `viewpoint/ir/` is in the §3.1 table and no report was written in chat in either session)
**Smoke visivo**: passato (probe on port 3147, light theme, rest, Alert fitted, Mode fitted, page errors none; two crops in `~/.jjodel-lanes/P-2026-11-28-0105/crops/`, measured from the DOM; not checked by Alfonso)
**Notes**: Decisions in R-GV-20, provisional, unattended. Mutation bench 11/11 killed, in the body of `f68e8a572`; the CSS is not covered by it. Absent key: four markup digests from `0f046464b` pinned unchanged. Probe `_tmp_dcn_rowwrap.ts`, gitignored, maxWidth 480: Alert 1716 px wide (was 4760), Safe/Moderate/Adverse 500 wide on 8/10/8 lines at 18.2 px. Gates: typecheck, typecheck:scripts, build exit 0; vitest viewpoint/ir 1348 passed.
**Prompt document name**: 2026-11-28 01:05

**Ticket** (medium): with the invariant wrapped, the dynamic classes of `Alert` overlap: the export stores x 2160, 2460, 2760, 300 apart, under the 500 px width; `Adverse` and `Ready` of `Mode` sit partly under the right properties panel in the crops. A fixture position or Auto layout question, not this lane's.

**Ticket** (low): a wrapped row reads `inv:  self` with a double gap, the literal's trailing space plus the 4 px `span + span` margin (discovery §4). Fix either in the fixture literal or by dropping the margin after a literal that ends in a space. The empty editable cell keeps `inline-block` inside a wrapped row.

## 2026-11-28 — merge: dcn-notation into alfonso-frontend-jjtl (P-2026-11-28-0135)
**Prompt**: `claude_2026-11-28_0135_prompt_merge_dcn-notation.md`, lane full, merge rendered by `lane-run merge`: `dcn-notation` at `cf37906a4` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `8dbba62ff`, 15 commits on the branch side, on the trunk side 4 docs(sim) commits and this prompt's `816b053a5`.
**Files touched**: merge `02c931451`, 28 files from the branch side: `docs/decisions.md`, `docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md`, `docs/discovery/discovery_2026-11-27_ir_partitions_below_content.md`, `docs/discovery/discovery_2026-11-28_ir_row_wrap.md`, `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-11-27_2058_prompt_dcn_class_viewpoint_discovery.md`, `docs/prompts/claude_2026-11-27_2340_prompt_ir_partitions_below_content.md`, `docs/prompts/claude_2026-11-28_0105_prompt_ir_row_wrap.md`, `docs/ratifiche/claude_2026-11-28_layer_impact_dcn_notation.md`, `docs/spec/claude_spec_2026-07-27_ir_textstyle_addendum.md`, `docs/spec/claude_spec_2026-10-10_ir_graphvertex_containment_addendum.md`, `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md`, `frontend/scripts/probe/bpmn-lanes-fixture.ts`; under `frontend/src/components/editor-v2/viewpoint/ir/`: `IRNodeContent.tsx`, `IRRow.tsx`, `irCompile.ts`, `irContainerContent.ts`, `irContainment.ts`, `irPartitions.ts`, `irStyle.ts`, `irTypes.ts`, `irValidate.ts`, `useIRContainment.ts`, `__tests__/ir.test.ts`, `__tests__/irContainerLayout.test.ts`, `__tests__/irPartitions.test.ts`, `__tests__/irRowWrap.test.ts`, `__tests__/irValidate.test.ts`. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Gates on `02c931451`: typecheck exit 0, no `error TS`; typecheck:scripts exit 0; vitest 3 failed | 639 passed files (642), 16736 passed, 3 skipped (16739), equal to the expected total (trunk tip 641 files and 16712 tests, plus the branch's 1 file and 27 tests), the same 3 red at import; hooks 22 files, 990 tests, equal to both sides; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS. The merged app was not opened in a browser by this session.
**Out-of-scope changes**: no. Above five files (RC-11): the 28 of the merge, listed in Files touched, all from the branch side, none edited by hand.
**Layer Impact Report**: not-required (no sync or D-L file edited by hand; the branch carries `docs/ratifiche/claude_2026-11-28_layer_impact_dcn_notation.md` for R-GV-19 and R-GV-20)
**Smoke visivo**: non eseguito su 3001 — GO della chat 2026-11-28 02:00, unattended (RC-23): merge gates green, no view uses the new IR keys, so 3001 is unchanged by this merge. Alfonso in the morning digest.
**Notes**: No union resolution; merge-tree `64f7979f2` equal to the merge index. Probes on it: R-GV-19, R-GV-20, R-DCN-38..43 once each in `docs/decisions.md`, R-DCN-44 none; the three branch headings once each in `dcn.md`. Prompt expected check:docs 4/4: the gate has 5 checks (A to E), all pass. The precedent `9373d58b9` has no body; the merge body follows `731d88276`. Lane board not restarted: no file under `frontend/scripts/lane-board/`. 3001 up, PID 88292, not restarted.
**Prompt document name**: 2026-11-28 01:35

## 2026-11-28 — discovery: drone and UML fixtures on the trunk with the picker fix (P-2026-11-28-0100)
**Prompt**: `claude_2026-11-28_0100_prompt_fixture_check_on_trunk.md`, lane discovery on `fixture-check` (trunk `07b0d0640` + picker fix `f99a43139`, `a72ec05c6`): run `dcn-drone-fixture.ts` and `uml-class-object-fixture.ts` once each, compare with the `dcn-notation` run of P-2026-11-27-2340, date each failure, list the 13 probes on `.toolbar-viewpoint-trigger`.
**Files touched**: `docs/discovery/discovery_2026-11-28_fixture_check_on_trunk.md` (`d8fbacd51`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no (read-only; nothing in code changed)
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Same failures on the trunk, so both predate dcn-notation. Drone 30 PASS, EX-1/EX-2 FAIL (no GV_SAVE), timeout at :1100: since `d8fff434d` (R-MT-39) «Abstract syntax» is a listbox section, not an option. UML 15 PASS, OD-1/2/4 FAIL (no node in the active pane), crash at :806; cause not found, candidate `36694dbfb` (onlyRenderVisibleElements), not proven. The runs overwrote four tracked assets, restored.
**Prompt document name**: 2026-11-28 01:00

## 2026-11-28 — fix: probes back to green on the syntax chip (P-2026-11-28-0140)
**Prompt**: `claude_2026-11-28_0140_prompt_probes_syntax_chip_and_fixtures.md`, lane full on `fixture-check`, probe scripts only: confirm the UML count cause by framing, drone back to abstract syntax through «Structured», `check` survives an `undefined` detail, the 13 probes on `.toolbar-viewpoint-trigger` moved to the syntax chip.
**Files touched**: `21bdd75fa` `uml-class-object-fixture.ts`; `d24f5cc03` `bpmn-lanes-fixture.ts`, `dcn-drone-fixture.ts`; `701be43a0` the 13 probes of report F5 and `frontend/scripts/benchmarks/bench_baseline.mjs`; this commit: this entry.
**Outcome**: ⚠️ partial
**Corregge**: 2026-11-20 23:10
**Causa**: (c)
**Regressions**: unknown
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Cause proven: 0 object nodes before a zoom-out, 5 after. Drone 33 PASS, fails only EX-1/EX-2 (no GV_SAVE); UML final 30 PASS, fails only EX-1/RT-1 (GV_SAVE). bpmn 12/12, onto-binding-editor 10/10, onto-mlm 10/10, s3a 8/8, s3b 6/6; typecheck:scripts 0, no trigger left under frontend/scripts. Not run (over 3 min): gv-right-margin, library-gallery-clone, lost-containment-write, onto-s2, onto-s4, onto-split-rail. Out of scope: bench_baseline.mjs, 15 files. Status not flipped.
**Prompt document name**: 2026-11-28 01:40

**Ticket** (medium): UML R-O1 is flaky, 2 FAIL in 5 runs: the O1 seed's write of `nature.$slots.values` without `issue` does not land (four writes in 1.6 s, slot still holds it), so O2 fires too. Hidden since 2026-10-20 by the `:806` crash. `new-model-instantiate.ts` (247 s) fails before the picker: `model: null` at setup, empty palette, a `dialog-overlay` blocks Save at `:177`. `onto-mlm` and `bench_baseline.mjs` pick a «first non-level option», now a notation (onto-mlm fixed, bench fallback `o.v !== '0'` not).

## 2026-11-28 — merge: fixture-check takes alfonso-frontend-jjtl (P-2026-11-28-0239)
**Prompt**: `claude_2026-11-28_0239_prompt_fixture-check_take_trunk.md`, lane full, rendered by `lane-run merge --trunk-into`: the trunk `alfonso-frontend-jjtl` at `44c53a877` into `fixture-check`, one `--no-ff` merge commit of the explicit sha (RC-14), merge base `07b0d0640`, 20 commits on the trunk side, 11 on the branch side, 1 conflict measured: `docs/log-inbox/dcn.md`.
**Files touched**: merge `cfcde713d`, 30 files from the trunk side (`docs/decisions.md`, three discoveries, three prompts, the layer impact ratification, the session checkpoint, two spec addenda, the DCN concrete syntax spec, a docs(sim) memo, `docs/log-inbox/dcn.md` by union, 15 files under `frontend/src/components/editor-v2/viewpoint/ir/`); `frontend/scripts/probe/bpmn-lanes-fixture.ts` auto-merged equal to the branch tip. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Gates on `cfcde713d`: typecheck exit 0, no `error TS`; typecheck:scripts exit 0; vitest 3 failed | 639 passed files (642), 16736 passed, 3 skipped (16739), equal to the expected trunk tip count measured on `44c53a877` (the branch adds no test), the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk; build exit 0; check:docs 5/5; check:scripts, check:addonly PASS. The merged app was not opened in a browser by this session.
**Out-of-scope changes**: no. Above five files (RC-11): the 30 of the merge, all from the trunk side, none edited by hand apart from the union of `dcn.md`.
**Layer Impact Report**: not-required (no sync or D-L file edited by hand; the trunk carries `docs/ratifiche/claude_2026-11-28_layer_impact_dcn_notation.md` for R-GV-19 and R-GV-20)
**Smoke visivo**: non eseguito su 3001 — GO della chat 2026-11-28 02:58, unattended (RC-23): probe-only branch, merged `bpmn-lanes-fixture.ts` byte-identical to the branch tip (12/12, drone 33, UML 30 under P-2026-11-28-0140), no UI change. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 4 entries, then branch 2, verbatim; the file is the trunk's plus the branch's 28 lines, 56 headings. Probes: R-GV-19, R-GV-20, R-DCN-38..43 once each, R-DCN-44 none; the six headings once each. Step 5: `dcn.md` read over the merged region and diffed against both sides, the probe file by identity with the branch tip, not read in full. Prompt expected check:docs 4/4: the gate has 5 checks. `9373d58b9` has no body; the body follows `731d88276`.
**Prompt document name**: 2026-11-28 02:39

## 2026-11-28 — merge: fixture-check into alfonso-frontend-jjtl (P-2026-11-28-0303)
**Prompt**: `claude_2026-11-28_0303_prompt_merge_fixture-check.md`, lane full, merge rendered by `lane-run merge`: `fixture-check` at `5c132cbcf` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `44c53a877`, 14 commits on the branch side, on the trunk side this prompt's `eb3885b95`.
**Files touched**: merge `c89cd6881`, 20 files from the branch side: `docs/discovery/discovery_2026-11-28_fixture_check_on_trunk.md`, `docs/log-inbox/dcn.md`, three prompts (`claude_2026-11-28_0100_prompt_fixture_check_on_trunk.md`, `claude_2026-11-28_0140_prompt_probes_syntax_chip_and_fixtures.md`, `claude_2026-11-28_0239_prompt_fixture-check_take_trunk.md`), `frontend/scripts/benchmarks/bench_baseline.mjs`, 14 files under `frontend/scripts/probe/`. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Gates on `c89cd6881`: typecheck exit 0, no `error TS`; typecheck:scripts exit 0; vitest 3 failed | 639 passed files (642), 16736 passed, 3 skipped (16739), equal to the expected total (trunk tip `eb3885b95` and branch `5c132cbcf` measured equal, the branch adds no test), the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS. The merged app was not opened in a browser by this session.
**Out-of-scope changes**: no. Above five files (RC-11): the 20 of the merge, listed in Files touched, all from the branch side, none edited by hand.
**Layer Impact Report**: not-required (no sync or D-L file touched; probe scripts and docs only)
**Smoke visivo**: non eseguito su 3001 — GO della chat 2026-11-28 03:28, unattended (RC-23): probe-only merge, no UI change, gates green on `c89cd6881`. Alfonso in the morning digest.
**Notes**: No union resolution; merge-tree `cc5b327e1` equal to the merge index. Probes: the three branch headings (P-2026-11-28-0100, -0140, -0239) once each in `dcn.md`. Prompt expected check:docs 4/4: the gate has 5 checks (A to E), all pass. The body follows `02c931451`. Lane board not restarted: no file under `frontend/scripts/lane-board/`. 3001 up, PID 88292, not restarted. Session id not exposed (`CLAUDE_SESSION_ID` unset).
**Prompt document name**: 2026-11-28 03:03

## 2026-11-28 — feat: DCN class diagram viewpoint in the drone fixture, acceptance probe
**Prompt**: `claude_2026-11-28_0310_prompt_dcn_class_views.md`, lane full: L1 the viewpoint `DCN class diagram` (R-DCN-38..43) in `dcn-drone-fixture.ts` with a class-level layout and both exports regenerated; L2 the acceptance probe of spec §6 on the export. Continued once after the context ceiling (handoff of session 0a48c43b).
**Files touched**: bb248f5c1, 4783852c4 — `frontend/scripts/probe/dcn-drone-fixture.ts`; 273709816, 25b202ebf — `frontend/scripts/probe/dcn-class-viewpoint-probe.ts` (new); docs commit — `docs/log-inbox/dcn.md`, the prompt's Status; exports `~/jjodel-demo-exports/dcn/dcn-drone.jjodel`, `dcn-drone-objects.jjodel` (outside the tree)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Drone fixture 40/40 with GV_SAVE, probe 10/10, BPMN 12/12, typecheck:scripts exit 0, check:scripts PASS; UML 29/32: EX-1 and RT-1 need GV_SAVE, R-O1 is the flaky ticket of P-2026-11-28-0140 (no lane change to frontend/src or the UML fixture).
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — crops 1-4 in `~/.jjodel-lanes/P-2026-11-28-0310/crops/`, light theme, looked at by eye; not run on 3001 (probe-only lane).
**Notes**: Sensor boxes clipped their rows: the UML Class view's defaultSize 240x60 wins over content while the record is not manual (nodeSizing.ts sizeSourceOf); the layout now writes a manual size from the measured extent of own labels and rows, and K-7 asserts no box clips its text. fitFlow fits the pane part the properties panel leaves uncovered. First painted frame: MEAS only, partition-fix not on the trunk. K-7 not benched on the pre-fix export (overwritten).
**Prompt document name**: 2026-11-28 03:10

## 2026-11-28 — feat: DCN viewpoints outside their static class, hollowTriangleBar end, K-8
**Prompt**: `claude_2026-11-28_0810_prompt_dcn_viewpoints_outside.md`, lane full (R-DCN-44): the `hollowTriangleBar` end glyph; StaticClass back to the UML Class view, Viewpoint a `frame: 'self'` container joined to its class by that end; class-level layout with no edge across a box; probe per spec §8 plus K-8. Continued once after the context ceiling
**Files touched**: 6576fe4c4 — discovery note; 4fadee387 — `edgeEndGlyphs.ts`, `edgeEndGlyphs.test.ts`, `irTypes.ts`, `irValidate.ts`, `irValidate.test.ts`; 897486a48 — `dcn-drone-fixture.ts`, `dcn-class-viewpoint-probe.ts`; docs commit — `docs/decisions.md` (R-GV-22), this inbox, the prompt's Status; exports in `~/jjodel-demo-exports/dcn/`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Drone fixture 40/0 with GV_SAVE, probe 13/0 (K-8 included), BPMN 12/12; typecheck and typecheck:scripts exit 0, vitest edges + viewpoint/ir 64 files / 1395 tests, build, check:scripts exit 0.
**Out-of-scope changes**: no. Eleven files, all named by the prompt (RC-11): the five of 4fadee387, the fixture and the probe, the discovery note, decisions.md, the inbox, the prompt.
**Layer Impact Report**: produced
**Smoke visivo**: passato — crops 1-4 in `~/.jjodel-lanes/P-2026-11-28-0810/crops/`, light theme, looked at by eye; not run on 3001 (no UI change beyond the additive glyph).
**Notes**: Load-time anchors come from vertex records (jjomTransformers computeOptimalHandles); a `frame: 'self'` viewpoint's own record was stale, so its edge left the class on the far side. The fixture now writes the drawn box to it. Sensor's first and last subclass stand beside it so no generalization runs through a sibling. ψ spacing (`persistence( … , 10 )`) is a 4 px flex gap between template spans (irStyle.ts), not fixable in the fixture: Q1 to Alfonso.
**Prompt document name**: 2026-11-28 08:10

## 2026-11-28 — merge: dcn-views into alfonso-frontend-jjtl (P-2026-11-28-1222)
**Prompt**: `claude_2026-11-28_1222_prompt_merge_dcn-views.md`, lane full, merge rendered by `lane-run merge`: `dcn-views` at `6decc2be4` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `c89cd6881`, 12 commits on the branch side, 10 on the trunk side (this prompt's `df9ce185a` on top).
**Files touched**: merge `93951f7fb`, 13 files from the branch side: `docs/decisions.md` (R-GV-22, R-DCN-44), `docs/log-inbox/dcn.md`, one discovery note, two prompts, one spec, `frontend/scripts/probe/dcn-class-viewpoint-probe.ts` (new) and `dcn-drone-fixture.ts`, `edgeEndGlyphs.ts`, `irTypes.ts`, `irValidate.ts` and two tests. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `93951f7fb`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 639 passed files (642), 16742 passed, 3 skipped (16745), equal to the expected trunk tip 16739 plus the branch's 6 new tests, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no. Above five files (RC-11): the 13 of the merge, all from the branch side, none edited by hand apart from the union of `dcn.md`.
**Layer Impact Report**: not-required (no sync or D-L file edited by hand; the branch's lane produced its own for P-2026-11-28-0810)
**Smoke visivo**: passato — GO della chat 2026-11-28 12:49, unattended (RC-23): crops of P-2026-11-28-0810 viewed by Alfonso 11:23-12:22, probe 13/13, drone 40/40, BPMN 12/12. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 1 entry, then branch 2, verbatim; trunk file plus 26 lines, 60 headings. `decisions.md` auto-merged; probes R-GV-22, R-DCN-44, R-TACK-8 once, R-TACK-9 none. First start blocked on untracked `frontend/src/generated_images/` (4 PNGs written by the app on 3001); the chat moved them to `~/jjodel-untracked-2026-11-28/`. Prompt expected check:docs 4/4: the gate has 5. Lane board not restarted; 3001 up, PID 88292.
**Prompt document name**: 2026-11-28 12:22

## 2026-11-28 — feat: IR row gap, the DCN ψ and range rows run together (P-2026-11-28-1250)
**Prompt**: `claude_2026-11-28_1250_prompt_ir_row_gap.md`, lane full, critical zone (go-ahead by Alfonso 10:31): an optional row `gap` in px on the row format and on a row view, absent = 4 px; `gap: 0` on the drone's ψ and range rows, the probe asserting the four strings
**Files touched**: f9f96b135 — discovery note; d4a603cf4 — `irTypes.ts`, `irCompile.ts`, `irValidate.ts`, `irStyle.ts`, `IRRow.tsx`, `IRNodeContent.tsx`, `irRowGap.test.ts`; 08188dc54 — `dcn-drone-fixture.ts`, `dcn-class-viewpoint-probe.ts`; 8985824f1 — `docs/decisions.md` (R-GV-23), discovery addendum; this inbox; exports in `~/jjodel-demo-exports/dcn/`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Fingerprints of drone, UML and BPMN exports equal before/after except the ψ and range rows; drone fixture 40/0 with GV_SAVE, probe 14/0 (K-11 new), BPMN 12/12; typecheck, typecheck:scripts, vitest viewpoint/ir 62 files / 1361 tests, build, check:scripts exit 0.
**Out-of-scope changes**: no. Twelve files, all named by the prompt (RC-11): the seven of d4a603cf4 under `viewpoint/ir/`, the fixture and the probe, the discovery note, decisions.md, this inbox. The prompt's Status is not flipped (status-flip is user-invoked).
**Layer Impact Report**: produced
**Smoke visivo**: passato — crop `~/.jjodel-lanes/P-2026-11-28-1250/crops/1-coherence-and-ranges.png`, light theme, looked at by eye; not run on 3001 (no UI surface beyond the IR row).
**Notes**: A gap of 0 alone was not enough: a flex item drops the spaces at the ends of its text, so `' : '` painted `:`; the gap row's spans get `white-space: pre`. Also changed: `HumiditySensor.relative` (same range row view), and the two ψ coherence nodes 8 px narrower. Bench of 11 mutations, all killed, in d4a603cf4. Open: name; a wrapping row keeps its 4 px. Detail: discovery note addendum.
**Prompt document name**: 2026-11-28 12:50

## 2026-11-28 — ticket: the app writes exec-*.png into frontend/src/generated_images/, untracked and not gitignored
**Ticket**: the app served on 3001 writes `exec-*.png` into `frontend/src/generated_images/`; no `.gitignore` rule covers the path (`git check-ignore` exit 1 on `frontend/src/generated_images/exec-test.png`, control `frontend/scripts/smoke/_tmp_x` matched), so the files show as untracked on the trunk and risk a stray commit. Moved out of the trunk at 12:33 to `~/jjodel-untracked-2026-11-28/`.
**Priority**: low
**Found in**: P-2026-11-28-1250

## 2026-11-28 — merge: row-gap into alfonso-frontend-jjtl (P-2026-11-28-1420)
**Prompt**: `claude_2026-11-28_1420_prompt_merge_row-gap.md`, lane full, merge rendered by `lane-run merge`: `row-gap` at `190cf52eb` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `93951f7fb`, 7 commits on the branch side, 3 on the trunk side (this prompt's `ecb9a00e9` on top).
**Files touched**: merge `8945f48fb`, 13 files from the branch side: `docs/decisions.md` (R-GV-23), `docs/log-inbox/dcn.md`, one discovery note, one prompt, `frontend/scripts/probe/dcn-class-viewpoint-probe.ts` and `dcn-drone-fixture.ts`, `irTypes.ts`, `irCompile.ts`, `irValidate.ts`, `irStyle.ts`, `IRRow.tsx`, `IRNodeContent.tsx`, `irRowGap.test.ts` (new). This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `8945f48fb`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 640 passed files (643), 16754 passed, 3 skipped (16757), equal to the expected trunk tip 16745 plus the branch's 12 new tests, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no. Above five files (RC-11): the 13 of the merge, all from the branch side, none edited by hand apart from the union of `dcn.md`.
**Layer Impact Report**: not-required (no sync or D-L file edited by hand; the branch's lane produced its own for P-2026-11-28-1250)
**Smoke visivo**: passato — GO della chat 2026-11-28, unattended (RC-23): crop of P-2026-11-28-1250 viewed by Alfonso 14:20, probe 14/0, drone 40/0, BPMN 12/12, render fingerprints unchanged without the key. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 1 entry, then branch 2 (task and ticket), verbatim; trunk file plus 18 lines, 63 headings, none duplicated. `decisions.md` auto-merged; probe R-GV-23 once, R-GV-24 none. Prompt expected check:docs 4/4: the gate has 5. Lane board not restarted (no file under `lane-board/` changed); 3001 up, PID 88292.
**Prompt document name**: 2026-11-28 14:20

## 2026-11-28 — docs: discovery for the DCN to ESM transformation (P-2026-11-28-1545)
**Prompt**: `claude_2026-11-28_1545_prompt_discovery_dcn_esm.md`, lane full, read-only discovery: JjTL trace and Expression attributes, JjEL AST, the DemoESM target, Petri and DCN nuclei, a static measurement on the drone fixture, oracle, hard cases, slice plan, decisions for a JjTL `dcn_to_esm`.
**Files touched**: `docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md` (new); this entry; the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no (docs only, no code touched)
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Entry written to the front inbox, not to `docs/claude-code-log.md` as the prompt says (P13). Measured on the drone export: 25 transitions class-state (local = product), 34/56 bool-per-class; unranged invariant-read slots are distance, speed and three sensor slots, not power and vmax. Mode overlapping gives 6 states, not 5. Decision 3 «compile only» holds for the product encoding only. Five decisions for Alfonso in the report. Session continued past a context ceiling.
**Prompt document name**: 2026-11-28 15:45

## 2026-11-28 — discovery: partition first-frame size (P-2026-11-28-0110)
**Prompt**: `claude_2026-11-28_0110_prompt_partition_first_frame_size_discovery.md`, lane discovery: why `Drone` and its partition `Mode` change size 200 to 600 ms after the first frame, whether a BPMN pool does, the smallest fix and its tests.
**Files touched**: `55d22df4d` `docs/discovery/discovery_2026-11-28_partition_first_frame_size.md`; this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Read-only, no source changed. Probes gitignored on port 3148: reload sizes children by the 160x60 fallback of `sizeOf` (exact match, children hidden), switch by the previous viewpoint's `measured` (Ready 528 wide, exact width match); BPMN pools do not jump (stored sizes). Recommended fix: a child-size reading in a layout effect, preferred over `measured` (report §5.1), all under `viewpoint/ir/`.
**Prompt document name**: 2026-11-28 01:10

## 2026-11-28 — fix: a partitions container is painted at its settled size from the first frame (P-2026-11-28-0205)
**Prompt**: `claude_2026-11-28_0205_prompt_ir_partition_first_frame_fix.md`, lane full (critical zone `viewpoint/ir/`): the children of a layout container read their box before paint and the layout uses it in place of `measured`; tests, gate probe, decision row.
**Files touched**: `b2ae71c37` `docs/discovery/discovery_2026-11-28_ir_partition_first_frame_fix.md`; `196c782f5` `irContainerContent.ts`, `IRNodeContent.tsx`, `irContainment.ts`, `useIRContainment.ts`, `__tests__/irContainerLayout.test.ts`; `23f6a58b0` `frontend/scripts/probe/partition-first-frame.ts`; `c7401612c` `docs/decisions.md`, the containment addendum; this commit: this entry, the prompt's Status.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no. Above five files (RC-11): eleven, all named in the prompt's DOVE, listed in Files touched.
**Layer Impact Report**: produced
**Smoke visivo**: passato (gate `partition-first-frame.ts` on port 3149, light theme, both scenes pass, page errors none; crops `1-switch-first-frame`, `2-reload-first-frame` in `~/.jjodel-lanes/P-2026-11-28-0205/crops/`, canvas pane; not checked by Alfonso)
**Notes**: R-GV-21 provisional, unattended. Step-1 probe: child box read at commit fc N, container first painted fc N+1. Gate pass: Drone 2992x576 from the first frame (was 2960x664 switch, 2616x516 reload); control on pre-fix sources exit 1. Bench 10/10 in `196c782f5`. BPMN 12/12, boxes unchanged. Gates: typecheck, typecheck:scripts, check:scripts, build exit 0; vitest ir+hooks 1708 passed. Discovery note §1.
**Prompt document name**: 2026-11-28 02:05

**Ticket** (low): at the first switch of a session IBM Plex Mono arrives after the first frame and every class row moves by 1 px (child 102 → 101); the gate preloads the font, `PFF_NO_FONT_PRELOAD=1` shows it. A font-loading question, not the layout.

**Ticket** (low): at reload the children still appear 200 to 300 ms after their container (React Flow hides an unmeasured node); the container is right but empty meanwhile. Report §5.1 risks, recommended as a ticket only.

## 2026-11-28 — merge: partition-fix takes alfonso-frontend-jjtl, R-GV-21 ratified (P-2026-11-28-1505)
**Prompt**: `claude_2026-11-28_1505_prompt_partition-fix_trunk-into.md`, lane full: the trunk at `b6c74fc47` into `partition-fix` at `ee7a8d098`, one `--no-ff` merge (RC-14), merge base `02c931451`, 53 commits on the trunk side, 10 on the branch side; then R-GV-21 ratified and its Layer Impact Report at ratification.
**Files touched**: merge `415919087` (172 files from the trunk side, two docs conflicts resolved by union: `docs/log-inbox/dcn.md`, `docs/decisions.md`); `98c9bff6f` `docs/decisions.md` (R-GV-21 header), new `docs/ratifiche/claude_2026-11-28_layer_impact_partition_first_frame.md`; this commit: this entry and the Status of the prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `415919087`: typecheck and typecheck:scripts exit 0; vitest 3 failed | 640 passed files, 16760 passed, trunk tip 16754 plus the branch's 6, the same 3 red at import; hooks 22 files, 990 tests; build exit 0; check:docs 5/5 (red on the branch before); check:agents, check:scripts PASS; check:addonly PASS (merge exempt, `Log-Repair: 69f37ce14`). Settled drone after a reload, with and without R-GV-21: 0 of 23 node boxes, 0 of 47 row boxes differ, pane screenshot byte-identical.
**Out-of-scope changes**: no. Above five files (RC-11): the 172 of the merge, none edited by hand apart from the two unions; the merge message amended once, unpushed, to carry the `Log-Repair` trailer (tree unchanged, `dd85ca23d` to `415919087`).
**Layer Impact Report**: produced (`docs/ratifiche/claude_2026-11-28_layer_impact_partition_first_frame.md`; no sync or D-L file edited by hand)
**Smoke visivo**: passato — Alfonso on localhost:3005 at 14:59, «mi sembra ok», GO of the chat after the node-by-node comparison; drone 40/0, class viewpoint probe 14/0, BPMN 12/12; `partition-first-frame.ts` exit 1 on the merge and identically on `ee7a8d098` (ticket below), its reload scene green.
**Notes**: `dcn.md`: the trunk file byte for byte, then branch lines 712-749 (0110, 0205) verbatim; against the trunk +39 -0. `decisions.md`: R-GV-21 then R-GV-22, R-GV-23. The fingerprints of the first report keyed by node id, regenerated at each import: noise, not cited. Probes on ports 3061 to 3064, servers stopped; temporary worktrees removed.
**Prompt document name**: 2026-11-28 15:05

**Ticket** (medium): `frontend/scripts/probe/partition-first-frame.ts` fails its switch scene and its idle precondition on any commit since `~/jjodel-demo-exports/dcn/dcn-drone.jjodel` was regenerated at 13:10 by a trunk lane: the export now opens with layout containers on the canvas (23 nodes, 7 read, was 52 and none), so the sampler's first frame is the one before the switch. Measured identical on `ee7a8d098` and `415919087`. The probe needs a fixed starting viewpoint or its own export.

**Ticket** (low): the branch's 0110 entry, carried verbatim into this inbox, still holds the tail of the 0105 entry (its last fields and two tickets) that the splice of `69f37ce14` left inside it; those lines now appear twice, in the 0105 entry and inside 0110. A repair would be a `Log-Repair` lane of its own.

## 2026-11-28 — merge: partition-fix into alfonso-frontend-jjtl (P-2026-11-28-1613)
**Prompt**: `claude_2026-11-28_1613_prompt_merge_partition-fix.md`, lane full, merge rendered by `lane-run merge`: `partition-fix` at `2908b9566` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `b6c74fc47`, 14 commits on the branch side, 5 on the trunk side (this prompt's `a38af06f3` on top).
**Files touched**: merge `e90b69b41`, 15 files from the branch side: `docs/decisions.md` (R-GV-21), `docs/log-inbox/dcn.md`, two discovery notes, three prompts, one layer impact memo, the containment addendum spec, `frontend/scripts/probe/partition-first-frame.ts`, `IRNodeContent.tsx`, `irContainerContent.ts`, `irContainment.ts`, `useIRContainment.ts`, `irContainerLayout.test.ts`. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `e90b69b41`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 640 passed files (643), 16760 passed, 3 skipped (16763), equal to the expected trunk tip 16757 plus the branch's 6 new tests, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no. Above five files (RC-11): the 15 of the merge, all from the branch side, none edited by hand apart from the union of `dcn.md`.
**Layer Impact Report**: not-required (no sync or D-L file edited by hand; the branch's lane produced its own for P-2026-11-28-0205)
**Smoke visivo**: passato — GO della chat 2026-11-28, unattended (RC-23): Alfonso's check on 3005 at 14:59, node-by-node compare 0/23 nodes 0/47 rows (P-2026-11-28-1505), dcn 14/0, drone 40/0, BPMN 12/12; partition-first-frame switch scene red on the stale export (pre-existing ticket), reload scene green. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 1 entry, then branch 3 entries and 2 tickets, verbatim; trunk file +56, branch file +13, 68 headings, none duplicated. First hook run 34 red (26 timeouts) from running beside the full suite; rerun alone 990/990. Prompt expected check:docs 4/4: the gate has 5. Lane board not restarted (no `lane-board/` file changed); 3001 up, PID 88292. Tip moved by 3 docs-only commits (cf9053c3e..a8a2c4514), accepted.
**Prompt document name**: 2026-11-28 16:13

## 2026-11-28 — feat: JjEL printer, substitution and weakest precondition (P-2026-11-28-1630)
**Prompt**: `claude_2026-11-28_1630_prompt_jjel_print_subst_wp.md`, lane full: slices (a) and (c) of the dcn-esm discovery as a pure module, `printJjel`/`printAction` with the round-trip property, `substitute` over typed places respecting binders, `weakestPrecondition` as one parallel substitution, `readsOf`/`writesOf`. Three sessions (option C asked in chat, then a context-ceiling handoff).
**Files touched**: `39d5ac5ff`: new `frontend/src/jjel/transform/` (`print.ts`, `substitute.ts`, `wp.ts`, `index.ts`, `__tests__/` `helpers.ts`, `droneTexts.ts`, `roundtrip.test.ts`, `precedence.test.ts`, `substitute.test.ts`), one re-export line in `frontend/src/jjel/index.ts`; this commit: this entry and the Status of the prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Nothing imports the module. typecheck exit 0; `src/jjel` 21 files, 696 tests green (the 3 new files: 3, 16, 23 tests); build exit 0. `parser.ts` and `dcnWellFormedness.ts` untouched.
**Out-of-scope changes**: no. Above five files (RC-11, Rule 19): the ten listed above, all named by the prompt (module, tests, the index re-export it allows).
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Option C (C-2026-11-28-1305, 17:08): the printer's table `JJEL_PRINT_PRECEDENCE` lives in `print.ts`, checked against the parser by `precedence.test.ts`. Round trip collected at run time: 54 files, 6526 distinct literals, 2990 expressions, 35 templates, 87 actions; BY_KIND 24/24 kinds. The `&&` Alert spelling does not parse today (asserted). One non-minimal case: `a + (x => x)`. Same-named test helpers elsewhere are file-local.
**Prompt document name**: 2026-11-28 16:30

## 2026-11-28 — merge: dcn-esm-subst into alfonso-frontend-jjtl (P-2026-11-28-1749)
**Prompt**: `claude_2026-11-28_1749_prompt_merge_dcn-esm-subst.md`, lane full, merge rendered by `lane-run merge`: `dcn-esm-subst` at `9fd16df73` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `cf9053c3e`, 2 commits on the branch side, 4 on the trunk side (this prompt's `ab54ff915` on top).
**Files touched**: merge `d374d99a9`, 12 files from the branch side: `docs/log-inbox/dcn.md`, the 1630 prompt, the new `frontend/src/jjel/transform/` (`print.ts`, `substitute.ts`, `wp.ts`, `index.ts`, five files under `__tests__/`) and one re-export line in `frontend/src/jjel/index.ts`. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `d374d99a9`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 643 passed files (646), 16802 passed, 3 skipped (16805), equal to the expected trunk tip 16763 plus the branch's 42 new tests in 3 files, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no. Above five files (RC-11): the 12 of the merge, all from the branch side, none edited by hand apart from the union of `dcn.md`.
**Layer Impact Report**: not-required (no sync or D-L file touched; the module is pure and imported by nothing in the app)
**Smoke visivo**: non applicabile — GO della chat 2026-11-28, unattended (RC-23): 3001 answers HTTP 200; `frontend/src/jjel/transform` is imported by nothing in the app, so no screen to check. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 1 entry (partition-fix merge), then branch 1 entry (1630), verbatim; trunk file +13, branch file +13, 70 headings, none duplicated. First trunk vitest run 2 timeouts from running beside the branch count; rerun alone 16760/16763. Prompt expected check:docs 4/4: the gate has 5. Lane board not restarted (no `lane-board/` file changed); 3001 up, PID 88292.
**Prompt document name**: 2026-11-28 17:49

## 2026-11-28 — feat: satisfiable classifications of a DCN viewpoint (P-2026-11-28-1800)
**Prompt**: `claude_2026-11-28_1800_prompt_dcn_classification_space.md`, lane full: slice (c') of the dcn-esm discovery, a pure `classificationSpace` that returns every satisfiable classification of one viewpoint with a witness (R-DCN-47), over finite domains keyed by `JjelPlace` (R-DCN-48). Nothing calls it yet.
**Files touched**: `a1211a369`: new `frontend/src/model/dcn/classificationSpace.ts`, new `frontend/src/model/dcn/__tests__/classificationSpace.test.ts`; this commit: this entry and the Status of the prompt.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0, no `error TS`; the new file 13 tests green; `src/model/dcn` + `src/jjel/transform` 5 files, 84 tests green; build exit 0 (chunk-size and dynamic-import warnings only).
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (pure module, imported by nothing in the app)
**Smoke visivo**: non applicabile
**Notes**: Mode: the six of discovery §8.5 in 36 valuations (product 56661). Alert, folded by hand to `self.wind`, `self.temperature`, `self.humidity`, `self.[rain]`: {Adverse}, {Moderate}, {Safe} and the empty set (unclassified), none ambiguous (the wind thresholds split the three), 3520 valuations. Renames: `Domain` collides with `netTypes.ts:28`, so `PlaceDomain`; the result is `{ kind: 'space', classifications, method, valuations }`, not a bare array. The cap applies to the representatives too.
**Prompt document name**: 2026-11-28 18:00

## 2026-11-28 — merge: dcn-esm-class into alfonso-frontend-jjtl (P-2026-11-28-1833)
**Prompt**: `claude_2026-11-28_1833_prompt_merge_dcn-esm-class.md`, lane full, merge rendered by `lane-run merge`: `dcn-esm-class` at `f57bc9d40` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `b50e5cb44`, 2 commits on the branch side, 1 on the trunk side (this prompt's `610a0be1b`).
**Files touched**: merge `7d1324847`, 4 files from the branch side: `docs/log-inbox/dcn.md`, the 1800 prompt, new `frontend/src/model/dcn/classificationSpace.ts` and its test. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `7d1324847`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 644 passed files (647), 16815 passed, 3 skipped (16818), equal to the expected trunk tip 16805 plus the branch's 13 new tests in 1 file, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (no sync or D-L file touched; the module is pure and imported by nothing in the app)
**Smoke visivo**: non applicabile — GO della chat 2026-11-28, unattended (RC-23): 3001 answers HTTP 200; `classificationSpace.ts` is imported by nothing in the app, so no screen to check. Alfonso in the morning digest.
**Notes**: Clean merge, no union; index tree equal to merge-tree `9040db158`. Two full vitest runs (trunk, branch) killed at the time limit under memory pressure (swap ~12 GB, load ~175); trunk re-measured with `--maxWorkers=2`, branch by its one new file only. Prompt expected check:docs 4/4: the gate has 5. Lane board not restarted (no `lane-board/` file changed); 3001 up, PID 88292. Tip moved after the merge by docs-only `23851650a` (another chat).
**Prompt document name**: 2026-11-28 18:33

## 2026-11-28 — test: partition first-frame probe from a named start, 0110 entry repaired (P-2026-11-28-1726)
**Prompt**: `claude_2026-11-28_1726_prompt_first_frame_followups.md`, lane fast: `partition-first-frame.ts` starts its switch from a canvas it names and settles, counts read on the page; the 0105 tail removed from the 0110 entry of this inbox (`Log-Repair: 69f37ce14`).
**Files touched**: `b33f3029c` `frontend/scripts/probe/partition-first-frame.ts`; `03cedc312` `docs/log-inbox/dcn.md` (repair); this commit: this entry and its ticket.
**Outcome**: ✅ completed
**Corregge**: 2026-11-28 02:05 (the gate probe of P-2026-11-28-0205, red on the export regenerated at 13:10)
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (probe on port 3149, both scenes, Drone 2992x576 from the first frame, page errors none; R-GV-21 reverted with `git apply -R` of `196c782f5`, exit 1 at 2960x664 and 2616x516; not checked by Alfonso)
**Notes**: Start is the abstract syntax Structured, not the export's `DCN class diagram` the prompt named: from it the switch shows a real stale frame on the trunk (ticket below), so it cannot gate R-GV-21. Repair option A of the chat: 9 lines removed, Outcome to Regressions kept as inherited from 0105. Gates: typecheck:scripts exit 0; check:scripts, check:docs 5/5, check:agents, check:addonly PASS.
**Prompt document name**: 2026-11-28 17:26

## 2026-11-28 — ticket: a switch from DCN class diagram paints Drone around children left where that viewpoint put them
**Ticket**: on `~/jjodel-demo-exports/dcn/dcn-drone.jjodel`, switching from its `DCN class diagram` to the probe's `DCN class diagram (probe)` paints at t 985.7 a frame with Drone 1265x977 and Mode 1265x850 around children still at the start viewpoint's positions (Charging 76,182.5, Ready 76,326.5); about 230 ms later (t 1216) all settle, Drone 2992x576. Measured the same with and without R-GV-21, so not the child-size reading: the children's positions, not their sizes. From the abstract syntax there is no such frame.
**Priority**: medium
**Found in**: P-2026-11-28-1726

## 2026-11-28 — merge: ff-tickets into alfonso-frontend-jjtl (P-2026-11-28-2020)
**Prompt**: `claude_2026-11-28_2020_prompt_merge_ff-tickets.md`, lane full, merge rendered by `lane-run merge`: `ff-tickets` at `2d0444c81` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `da2355756`, 5 commits on the branch side, 13 on the trunk side (this prompt's `23851650a`, then docs-only `daed9d2d4` and `98805dfef` of another chat).
**Files touched**: merge `30746573b`, 3 files from the branch side: `docs/log-inbox/dcn.md`, the 1726 prompt, `frontend/scripts/probe/partition-first-frame.ts`. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `30746573b`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 644 passed files (647), 16815 passed, 3 skipped (16818), equal to the expected trunk tip 16818 plus the branch's 0 new tests, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts PASS; check:addonly EXEMPT (Log-Repair: 69f37ce14), 0 rewriting.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (no sync or D-L file touched; scripts and docs only)
**Smoke visivo**: non applicabile — GO della chat 2026-11-28, unattended (RC-23): scripts and docs only, no visual change; partition-first-frame probe passes on the trunk. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 4 entries, then branch 1 entry and 1 ticket, verbatim; against trunk -9 +18 (the branch's diff), 75 headings, none duplicated. First merge `ab5e6ee23` red on check:addonly (the branch's 0110 Log-Repair, no trailer on the merge); reset refused by the deny list; the chat amended the unpushed message with `Log-Repair: 69f37ce14`, same tree, `30746573b`. Lane board not restarted; 3001 up, PID 88292.
**Prompt document name**: 2026-11-28 20:20

## 2026-11-28 — discovery: DCN crossing example, the four open points of spec §6 (P-2026-11-28-1510)
**Prompt**: P-2026-11-28-1510, lane discovery read-only: answer the four open points of `claude_spec_2026-11-28_dcn_traffic_light_example.md` §6 (navigation over links, the other light, conditional assignment, ψ2 scenario) with measurements, and plan Phase 2
**Files touched**: `docs/discovery/discovery_2026-11-28_dcn_crossing_example.md` (new), this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Tree read-only, nothing under `frontend/` changed; DCN unit tests 8 files, 188/188 green; throwaway bench outside the tree 10/10.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Navigation works in the simulator; W1 judges reads only on self and W2 counts class tests on any receiver; no nuXmv exporter exists (L6.2 never run, not critical zone). Spec §2 as written fails W6 and fires empty switch steps: five amendments proposed. ψ2 fires at step 27. Four questions for Alfonso, each with a recommendation. Continued after a context ceiling (sessions a63f6cf8, ddaf3a48). Detail: the discovery report.
**Prompt document name**: 2026-11-28 15:10

## 2026-11-28 — chore: DCN crossing fixture and probe, spec amendments 1..5 (P-2026-11-28-1655)
**Prompt**: `claude_2026-11-28_1655_prompt_dcn_crossing_fixture.md`, lane full: the crossing example of the traffic-light spec as a fixture (class level, object level, both exports) and a probe (W1..W6, K-1..K-11, normal run, ψ2 hit, ψ3, φ1 demo, scenario round trip), crops in light theme
**Files touched**: none committed by this lane: its two new scripts were committed by P-2026-11-28-2025 in 9ff329a9f
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no. Drone fixture 40/0 and `dcn-class-viewpoint-probe.ts` 14/0, measured by P-2026-11-28-2025 on the same scripts.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile (the crops were taken by P-2026-11-28-2025)
**Notes**: Three sessions, each stopped by the context ceiling; the last passed the 90-minute limit, so lane-run could not open a fourth and P-2026-11-28-2025 took over the work and its closure. Done here: fixture 34/0 with amendments 1..5, probe 17/19 on its only complete run, two causes fixed after it. Amendment 6, ψ3 in a real run, crops and gates went to 2025. Detail: ~/.jjodel-lanes/P-2026-11-28-1655/handoff.md.
**Prompt document name**: 2026-11-28 16:55

## 2026-11-28 — chore: DCN crossing fixture and probe closed, class diagram layout (P-2026-11-28-2025)
**Prompt**: `claude_2026-11-28_2025_prompt_dcn_crossing_continue.md`, continuation of P-2026-11-28-1655: spec amendment 6 (`breakDown`, `repair`, `toggleNight`), ψ3 in a real run, the probe finished, three crops, drone non-regression; then Alfonso in chat: overlapping end labels Intersection↔TrafficLight, a stray dot left of Red, the Simulation panel covering ns in crop 2
**Files touched**: 9ff329a9f — `frontend/scripts/probe/dcn-crossing-fixture.ts`, `frontend/scripts/probe/dcn-crossing-probe.ts` (new); this inbox; exports `~/jjodel-demo-exports/dcn/dcn-crossing.jjodel`, `dcn-crossing-objects.jjodel`; crops `~/.jjodel-lanes/P-2026-11-28-2025/crops/`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Fixture 34/0, probe 30/31 (C-26 known-failing, ticket below); drone fixture 40/0 (exports to /tmp), `dcn-class-viewpoint-probe.ts` 14/0; typecheck:scripts, check:scripts, check:agents exit 0. No file under `frontend/src/`.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — the three crops looked at by eye, light theme; the Status flips wait for Alfonso's GO on them
**Notes**: Viewpoint padding 52: the R-DCN-41 entry mark is 40 px outside its box and the frame boxes the children only. TrafficLight resized, Intersection 4 ports tall level with its ports 2..4: three straight associations, K-12 12 labels, no overlap. K-7b and K-12 went in after their fixes, never run on the bad layout (mutation-bench gap). ψ1 (k = 4) did not fire: trace 72, maxQueue 3. Crop 2 refits with room for the run cards (C-21). Small empty box under x1 in crop 2, not examined.
**Prompt document name**: 2026-11-28 20:25

## 2026-11-28 — ticket: a DCN scenario does not replay, it diverges at step 1
**Ticket**: the crossing's ψ2 trace saved as a scenario replays to «Diverged at step 1: the choice ns.switch() + Aspect::Red is not offered», before and after a reload, while the panel offers that input. Likely site, by reading and not executed: `simScenarios.ts:86` (`checkScenarioStep` takes the offered choices from `netStep.candidates` over `run.net`; a DCN run steps through its nucleus, `simBridge.ts:868-887`). Probe check C-26 marked known-failing.
**Priority**: medium
**Found in**: P-2026-11-28-2025

## 2026-11-28 — ticket: a self-association's end labels sit at its handles, away from its loop
**Ticket**: `UnifiedEdge.tsx:729-743` `endLabelTransforms` anchors the end labels at the source and target handles and ignores `selfLoopGeom`: TrafficLight's `Opposite` loop is drawn at the top-right corner while `opposite` sits on the left side and `oppositeOf` on the right. In the crossing it overlapped `ns` until the fixture spread the ports; the labels still read detached from their loop.
**Priority**: low
**Found in**: P-2026-11-28-2025

## 2026-11-28 — merge: dcn-crossing into alfonso-frontend-jjtl (P-2026-11-28-2327)
**Prompt**: `claude_2026-11-28_2327_prompt_merge_dcn-crossing.md`, lane full, merge rendered by `lane-run merge`: `dcn-crossing` at `59e7c7f45` into `alfonso-frontend-jjtl`, one `--no-ff` merge commit of the explicit sha, merge base `b6c74fc47`, 10 commits on the branch side, 50 on the trunk side (this prompt's `c62fc57d9`, then docs-only `a3514b273` and `bc319d431` of another chat).
**Files touched**: merge `0affd1895`, 8 files from the branch side: `docs/log-inbox/dcn.md`, the crossing discovery and spec, the 1510, 1655 and 2025 prompts, `frontend/scripts/probe/dcn-crossing-fixture.ts`, `frontend/scripts/probe/dcn-crossing-probe.ts`. This commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `0affd1895`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 644 passed files (647), 16815 passed, 3 skipped (16818), equal to the expected trunk tip 16818 plus the branch's 0 new tests, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts PASS; check:addonly PASS, 1 commit clean.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (no sync or D-L file touched; scripts and docs only)
**Smoke visivo**: passato — GO della chat 2026-11-28, unattended (RC-23): no frontend/src change; crossing probe 30/31 with the known scenario-replay failure, drone 40/0 on the branch; Alfonso visual check of the crossing crops at 23:12. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 11 entries and 1 ticket, then branch 3 entries and 2 tickets, verbatim; against trunk +49 -0 (the branch's diff), 81 headings, none duplicated. The merge body miscounts the trunk side as 12 entries and 1 ticket (11 and 1, 12 headings); the amend was refused by bash-guard, the commit stands. Docs-only `9b9773ef8` of another chat landed after the merge. Lane board not restarted (no file changed); 3001 up, PID 88292.
**Prompt document name**: 2026-11-28 23:27

## 2026-11-29 — feat: Expression and Action values translated along the JjTL trace (P-2026-11-28-2325)
**Prompt**: `claude_2026-11-28_2325_prompt_jjtl_expression_propagation.md`, Phase 2 after `[P-2026-11-28-2325] GO`: design A+B of `docs/discovery/discovery_2026-11-28_jjtl_expression_propagation.md` §4 (bind-time parse, post-pass after pass 2, defects for missing and ambiguous images, builtin `translate(term, map)`), continued after a context ceiling.
**Files touched**: `0a10476f1` `frontend/src/jjtl/executor/executor.ts`, `frontend/src/jjel/transform/substitute.ts`, `frontend/src/jjel/transform/index.ts`, `frontend/src/jjtl/executor/__tests__/expression-translation.test.ts` (new, 20 tests), `frontend/src/jjel/transform/__tests__/substituteAction.test.ts` (new, 16 tests); this commit: `frontend/src/jjtl/SPEC.md` (§5.4 row, new §5.5, §7.2, §9.2, §10 rows), this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates: typecheck exit 0, no `error TS`; transform 4 files 58 tests pass; `npx vitest run src/jjtl` 50 passed files of 51, 940 tests pass, the red file `ai-prompt-sanitization.test.ts` at import (`window is not defined`, known); build exit 0, only the chunk-size warning. Full vitest not run.
**Out-of-scope changes**: no (7 files, above five, all named by the GO: the five code files above, `SPEC.md`, this inbox)
**Layer Impact Report**: not-required (JjTL executor and JjEL transform only; no sync or D-L file)
**Smoke visivo**: non applicabile — no UI change; translation measured by unit tests only
**Notes**: R1 measured: probe `_tmp_r1_attrtypes.ts` on port 3093, exit 0, `nameOf(a.type)` gives `Expression`/`Action` on `allAttributes`, inherited included. GO decisions 1-7 applied. Attribute types go to new fields `attributeType`/`attributeMany`, not `typeName`, so `Reach` and lazy/matched selection are unchanged. Bench: no `settleTerms` fails 15/20; no holes fails the inserted-term test. Trace binding reached through the private `link` of `TraceLinkBuilder` (ticket below).
**Prompt document name**: 2026-11-28 23:25

**Ticket** (low): `executor.ts` `lastBindingOf` reads the private `link` of `TraceLinkBuilder` by a cast, to rewrite the `targetValue` of a translated binding; a public accessor in `traceModel.ts`, outside this GO, would remove the cast. Not covered: `translate` with an unquoted `self` key, and terms bound inside a `forall` creation (site `selfIsOwner: false`, covered only by reading).

## 2026-11-29 — merge: dcn-esm-trace into alfonso-frontend-jjtl (P-2026-11-29-0016)
**Prompt**: P-2026-11-29-0016, lane merge: bring `dcn-esm-trace` at `c808a6834` into the trunk with one `--no-ff` merge commit, union of the `dcn.md` conflict, gates, smoke on 3001 by the chat
**Files touched**: merge `e3d47c01d` (the branch's 8 files: `executor.ts`, `substitute.ts`, `jjel/transform/index.ts`, two new test files, `jjtl/SPEC.md`, the discovery report, `docs/log-inbox/dcn.md`); this commit: the prompt's Status, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `e3d47c01d`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 648 passed files (651), 16917 passed, 3 skipped (16920), equal to the expected trunk tip 16884 plus the branch's 36 new tests, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts PASS; check:addonly PASS, 1 commit clean.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (JjTL executor and JjEL transform only; no sync or D-L file)
**Smoke visivo**: passato — GO della chat 2026-11-29, unattended (RC-23): 3001 answers 200 after the merge, no UI change. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 4 entries and 2 tickets, then branch 1 entry and its ticket paragraph, verbatim; against trunk +15 -0 (the branch's diff), 83 headings, none duplicated. The 2325 prompt carries no Status line on either side; its log entry reads completed. Lane board not restarted (no file changed); 3001 up, PID 88292.
**Prompt document name**: 2026-11-29 00:16

## 2026-11-29 — refactor: public accessor for the last binding of a trace link (P-2026-11-29-0845)
**Prompt**: P-2026-11-29-0845, lane fast: `TraceLinkBuilder.lastBinding()` replaces the cast in `executor.ts` `lastBindingOf`; two tests for the cases P-2026-11-28-2325 left covered only by reading. Closes the low ticket of that entry.
**Files touched**: `3e7db5f78` `frontend/src/jjtl/executor/traceModel.ts`, `frontend/src/jjtl/executor/executor.ts`; `f1e3ac9d0` `frontend/src/jjtl/executor/__tests__/expression-translation.test.ts` (+2 tests); this commit: this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates: typecheck exit 0, no `error TS`; `npx vitest run src/jjtl` 50 passed files of 51, 942 tests pass (940 + 2), the red file `ai-prompt-sanitization.test.ts` at import (`window is not defined`, known). Build not run: no file outside the four.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (JjTL executor and trace model only; no sync or D-L file)
**Smoke visivo**: non applicabile — no UI change
**Notes**: Ticket closed. The helper went: its one call site calls `traceLink.lastBinding()`, and the `TraceLink` import it alone used went with it. (a) The bare `{ self: m }` key is accepted and equals `'self'`. (b) A forall-created object records no trace binding of its own: the `guard` term is translated in the object, and the trace carries it only inside the enclosing `steps` binding's `targetValue`; the test asserts that form.
**Prompt document name**: 2026-11-29 08:45

## 2026-11-29 — merge: trace-last-binding into alfonso-frontend-jjtl (P-2026-11-29-0853)
**Prompt**: P-2026-11-29-0853, lane merge: bring `trace-last-binding` at `c2fd9c9dd` into the trunk with one `--no-ff` merge commit, gates, smoke on 3001 by the chat
**Files touched**: merge `73a88156e` (the branch's 4 files: `traceModel.ts`, `executor.ts`, `expression-translation.test.ts`, `docs/log-inbox/dcn.md`); this commit: the prompt's Status, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `73a88156e`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 650 passed files (653), 16954 passed, 3 skipped (16957), equal to the expected trunk tip 16952 plus the branch's 2 new tests, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts PASS; check:addonly PASS, 1 commit clean.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (JjTL executor and trace model only; no sync or D-L file)
**Smoke visivo**: passato — GO della chat 2026-11-29, unattended (RC-23): 3001 answers 200 after the merge, no UI change. Alfonso in the morning digest.
**Notes**: Zero conflicts, no union. The tip moved to `461940ff7` (another chat's docs-only prompt, P-2026-11-29-0854), accepted as trunk. The 0845 prompt is on the trunk and carries no Status line. Branch measure under concurrent load showed timeouts outside its files (Chromium hooks, `tolerant.test.ts`); green on the merge. Lane board not restarted (no file changed); 3001 up, PID 88292.
**Prompt document name**: 2026-11-29 08:53

## 2026-11-28 — discovery: stale-children frame at a viewpoint switch (P-2026-11-28-2100)
**Prompt**: `claude_2026-11-28_2100_prompt_viewpoint_switch_jump_discovery.md`, read-only discovery, critical zone: what is stale in the first frame after a viewpoint switch, why, who else is affected, at most three fix options; continued once after the context ceiling.
**Files touched**: `docs/discovery/discovery_2026-11-28_viewpoint_switch_stale_children.md` (`554785830`); this entry. No code file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Stale are the children's RF positions, not sizes: useJjomSync queues the rekey patch in a rAF that runs after the first paint; the reload path calls setNodes directly. Seen on DCN (both ways), BPMN and Statechart whenever a container child has different records under the two keys. Recommended option A (rekey before paint in useJjomSync.ts), unattended, to ratify. Throwaway probe files deleted; port 3149 free.
**Prompt document name**: 2026-11-28 21:00

## 2026-11-29 — fix: viewpoint-switch positions before paint (P-2026-11-28-2310)
**Prompt**: `claude_2026-11-28_2310_prompt_viewpoint_switch_fix.md`, critical zone with Alfonso's go-ahead (23:07, «Ok A»): Layer Impact Report, option A of the 2100 discovery, switch cases in partition-first-frame.ts, non-regression, crops; continued once after the context ceiling.
**Files touched**: LIR `docs/ratifiche/claude_2026-11-28_layer_impact_viewpoint_switch_positions.md` (`7c11c11e4`); `useJjomSync.ts` + 3 test harnesses `useJjomSyncTabKey/OpenSettle/PopulateOwner.test.ts` (`a31aafe67`); `frontend/scripts/probe/partition-first-frame.ts` (`f26b18aae`); this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes — 7 files (above five, RC-11), the 3 test harnesses beyond the prompt's list: their React stub had no useLayoutEffect; approved in chat, turn 3.
**Layer Impact Report**: produced
**Smoke visivo**: non applicabile — automated first-frame probe passes with the fix and fails without; crops in `~/.jjodel-lanes/P-2026-11-28-2310/crops/`, Alfonso's visual check pending.
**Notes**: Layout-key change runs the incremental pass in a useLayoutEffect and flushes at once (flushNow); rAF flush kept for model edits. Probe switch scenes bad 0 with fix; without: DCN 18/71 and 23/23, BPMN 5/12, SC 8/15. New TabKey test dies on the revert (1 of 32). Drone 40/0 (GV_SAVE /tmp), dcn-class 14/0, BPMN 12/12, reload scene unchanged. Gates green; vitest only the 3 known import reds.
**Prompt document name**: 2026-11-28 23:10

## 2026-11-29 — merge: vp-switch into alfonso-frontend-jjtl (P-2026-11-29-0933)
**Prompt**: P-2026-11-29-0933, lane merge: bring `vp-switch` at `0e2800fd2` into the trunk with one `--no-ff` merge commit, union of the log inbox conflict, gates, smoke on 3001 by the chat
**Files touched**: merge `f955ecbb4` (the branch's 10 files: `useJjomSync.ts`, its 3 test files, `partition-first-frame.ts`, the discovery, the Layer Impact Report, 2 prompts, `docs/log-inbox/dcn.md`); this commit: the prompt's Status, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `f955ecbb4`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 650 passed files (653), 16955 passed, 3 skipped (16958), equal to the expected trunk tip 16954 plus the branch's 1 new test, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts PASS; check:addonly PASS, 1 commit clean.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (merge lane; the branch's sync change carries its own report, `claude_2026-11-28_layer_impact_viewpoint_switch_positions.md`)
**Smoke visivo**: passato — GO della chat 2026-11-29, unattended (RC-23): Alfonso ok 08:43 on the fix/nofix crops; probe 0 bad on 4 scenes with the fix; drone 40/0, 14/0, BPMN 12/12. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 10 entries, then branch 2, verbatim; +26 against the trunk, +116 against the branch, 88 headings, none duplicated. The tip moved to `015c5957a` (another chat's docs-only sessioni commit), accepted as trunk. Trunk baseline run showed an `irSelectionRing` afterAll timeout under concurrent load, 5/5 alone, green on the merge. Lane board not restarted (no file changed); 3001 up, PID 88292.
**Prompt document name**: 2026-11-29 09:33

## 2026-11-29 — discovery: DCN scenario replay diverges at step 1 (P-2026-11-29-0855)
**Prompt**: `claude_2026-11-29_0855_prompt_dcn_replay_discovery.md`, read-only lane on the ticket of P-2026-11-28-2025: where and why a saved DCN scenario diverges at step 1, other nuclei, at most three fix options
**Files touched**: `5ea3a50bc` `docs/discovery/discovery_2026-11-29_dcn_scenario_replay.md` (new); this entry. Throwaway checks under `/tmp/dcnreplay/`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. No file under `frontend/`; `simScenarios.test.ts` 24/24 on HEAD `f0477b893`
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (read-only; sim panel files only, none in §3.1)
**Smoke visivo**: non applicabile — the crossing measured in the real app on 3188 by a /tmp probe copy, no UI change
**Notes**: Cause: `simScenarios.ts:86` reads `netStep.candidates`; the DCN nucleus folds a redefinition into its static operation, a made-up candidate when the static precondition is false (crossing `switch()`, spec §7.2). Crossing: generic offers `dcn-67rdfd4vsg`, nucleus the stored `dcn-19z8vl6rsg8`; with the nucleus all 27 steps replay to the servedQueue@ew hit. Drone with unguarded `takeOff` replays. Recommended: export `runCandidates` (option A). Report §F1-F5.
**Prompt document name**: 2026-11-29 08:55

## 2026-11-29 — fix: DCN scenario replay reads the press's own candidates (P-2026-11-29-0920)
**Prompt**: `claude_2026-11-29_0920_prompt_dcn_replay_fix.md`, fix A of `docs/discovery/discovery_2026-11-29_dcn_scenario_replay.md`: memo to the simulation front, `runCandidates` exported and read at `simScenarios.ts:86`, a DCN and a Petri scenario test, C-26 of the crossing probe without `knownFailing`
**Files touched**: `f3a8f3ce1` `docs/ratifiche/claude_2026-11-29_memo_scenario_replay_candidates.md` (new); `b5a71b0d7` `frontend/src/components/editor-v2/sim/simBridge.ts`, `simScenarios.ts`, `__tests__/simScenarios.test.ts`; `380f2f593` `frontend/scripts/probe/dcn-crossing-probe.ts`; this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. simScenarios 26/26 (24 + 2); line 86 restored kills the DCN case («not offered»), the press without its selector kills the Petri case; crossing probe 31/31, known 0, C-26 «Passed · 27 steps» with the hit at 27 before and after the reload; drone fixture 40/0 (GV_SAVE, DCN_OUT, DCN_CROPS in /tmp); typecheck, typecheck:scripts exit 0; vitest 16954 passed, the 3 known import reds plus 2 Chromium `afterAll` timeouts under load 51-68, both 18/18 alone; hooks 22/990; build exit 0
**Out-of-scope changes**: no (6 files, above five, all named by the prompt: the memo, three `sim/` files, the probe, this inbox)
**Layer Impact Report**: not-required (`sim/` only, not in §3.1; no sync, D-layer or persistence file)
**Smoke visivo**: non applicabile — no UI change; the replay measured in the real app by the crossing probe on 3189, its crops not looked at by eye
**Notes**: The crossing probe ran without DCN_CROPS and overwrote the three crops of P-2026-11-28-2025 in place (same fixture, 09:40-09:42); exports are only read. The drone run started at load 51, above the 40 the prompt sets. B, `explain` and `enabledElements` left to the simulation front in the memo.
**Prompt document name**: 2026-11-29 09:20

**Ticket** (low, simulation front): a press on a run in Deadlock commits a `quiescence` step and `recordScenario` records it, but its replay diverges at that step with «the run is Deadlock» (check 1 of `checkScenarioStep`). Met while writing the Petri case (p1 emptied, then ε); the committed case stops before it. Not fixed: R-SIM-139 semantics.

## 2026-11-29 — merge: dcn-replay into alfonso-frontend-jjtl (P-2026-11-29-1019)
**Prompt**: P-2026-11-29-1019, lane merge: bring `dcn-replay` at `d3a25dc60` into the trunk with one `--no-ff` merge commit, union of the log inbox conflict, gates, smoke on 3001 by the chat
**Files touched**: merge `91fc983e6` (the branch's 9 files: `simBridge.ts`, `simScenarios.ts`, `simScenarios.test.ts`, `dcn-crossing-probe.ts`, the discovery, the memo, 2 prompts, `docs/log-inbox/dcn.md`); this commit: the prompt's Status, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `91fc983e6`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 650 passed files (653), 16957 passed, 3 skipped (16960), equal to the expected trunk tip 16955 plus the branch's 2 new tests, the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts PASS; check:addonly PASS, 1 commit clean.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (merge lane; the branch touches `sim/` only, not in §3.1)
**Smoke visivo**: passato — GO della chat 2026-11-29, unattended (RC-23): sim only, no visual change; DCN replay test fails without the fix; crossing probe 31/0; drone 40/0. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: trunk 5 entries, then branch 2 and its ticket paragraph, verbatim; +28 against the trunk, +65 against the branch, 91 headings, none duplicated. Tip did not move after the prompt commit. First trunk baseline ran concurrently with the branch count and showed 2 Chromium afterAll timeouts; 3 red alone, the known three. Lane board not restarted (no file changed); 3001 up, PID 88292.
**Prompt document name**: 2026-11-29 10:19

## 2026-11-29 — discovery: DCN inv row without self. needs an IR change (P-2026-11-29-0850)
**Prompt**: P-2026-11-29-0850, Phase 1 read-only: can the `inv:` row of the «DCN class diagram» show the invariant without `self.` (outside string literals) with what the IR already offers, no change under `frontend/src/`; else hard stop with the options
**Files touched**: `docs/discovery/discovery_2026-11-29_dcn_inv_without_self.md` (a18a45683), `docs/log-inbox/dcn.md`
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (a)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Phase 2 not entered. The row is a slot-mode field compartment (segments name, type, value, literal, no transform); PathExpr forbids calls; the `expression` source reads the metamodel binding, empty on a string slot. Only an IR change keeps the row reading the model. Recommended: an optional flag on the `value` segment (report option A). Causa (a): the prompt presumed an IR-only route might exist.
**Prompt document name**: 2026-11-29 08:50

## 2026-11-29 — feat: DCN inv rows without self. through omitSelf on the IR value piece
**Prompt**: P-2026-11-29-0850, Phase 2 after the go-ahead of 08:54 (option A, critical zone) and the fix-1 decision of 09:48: the `inv:` row of the «DCN class diagram» paints the invariant without `self.`, the model keeps it; both fixtures re-run, probes extended (K-12 drone, K-13 crossing), crops, gates
**Files touched**: 8bec617ea — `frontend/src/components/editor-v2/viewpoint/ir/irTypes.ts`, `omitSelf.ts` (new), `IRNodeContent.tsx`, `irValidate.ts`, `__tests__/irOmitSelf.test.ts` (new), `frontend/scripts/probe/dcn-drone-fixture.ts`, `dcn-crossing-fixture.ts`, `dcn-class-viewpoint-probe.ts`, `dcn-crossing-probe.ts`; docs commit — `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: produced
**Smoke visivo**: passato
**Notes**: Nine files (Rule 19): the five under ir/ came from the go-ahead on option A, not the prompt's list; LIR in 643db9f9a. With omitSelf the piece skips renderRowValue: the inv rows lose the ladder's mm-object__scalar span (weight 500, title tooltip), measured before the fix. Drone fixture 40/0, probe 15/0; crossing 34/0, probe 31/32 (C-27 known). Unit 14/14, bench 9/9 killed. Vitest 3 known failures, build 0, typecheck 0. Exports kept: the fixture change is part of the diff.
**Prompt document name**: 2026-11-29 08:50

## 2026-11-29 — merge: inv-self takes alfonso-frontend-jjtl (P-2026-11-29-1048)
**Prompt**: P-2026-11-29-1048, lane full: bring the trunk `alfonso-frontend-jjtl` at `314698afa` into `inv-self` with one `--no-ff` merge commit (RC-14), union of the `dcn.md` conflict, gates, then the branch's probes on the merge
**Files touched**: merge `3ed2061af` (the trunk's 27 files since `aa8f12c22`, `docs/log-inbox/dcn.md` resolved by union); this commit: the prompt's Status, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `3ed2061af`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 651 passed files (654), 16971 passed, 3 skipped (16974), equal to the trunk tip 16957 plus the branch's 14 (`irOmitSelf.test.ts`), the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:scripts PASS; check:addonly PASS, 1 commit clean.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (merge lane; the branch's IR change carries its own report, `claude_2026-11-29_layer_impact_row_omit_self.md`)
**Smoke visivo**: passato — GO della chat 2026-11-29, unattended (RC-23): on 3190, exports in /tmp, drone fixture 40/0, probe 15/0 (K-12); crossing fixture 34/0, probe 32/32, known 0 (K-13 C-21, ψ2 at step 27, replay C-27); RC-23 ok 10:35 on the Mode and Aspect crops. Alfonso in the morning digest.
**Notes**: Union of `dcn.md`: base prefix, trunk 10 entries with the 0920 ticket, then branch 2, verbatim; +26 against the trunk, +106 against the branch, 94 headings, none duplicated. `dcn-crossing-probe.ts` auto-merged, hunks disjoint, read top to bottom. Trunk tip did not move. The crossing table numbers the ψ2 hit C-26 and the round trip C-27: K-13 shifted them by one. No server left running; 3190 free.
**Prompt document name**: 2026-11-29 10:48

## 2026-11-29 — merge: inv-self into alfonso-frontend-jjtl (P-2026-11-29-1136)
**Prompt**: P-2026-11-29-1136, lane merge: bring `inv-self` at `53e6cd3a1` into the trunk with one `--no-ff` merge commit (RC-14), zero conflicts measured, gates, smoke on 3001 by the chat
**Files touched**: merge `b4918115c` (the branch's 14 files: `irTypes.ts`, `omitSelf.ts`, `IRNodeContent.tsx`, `irValidate.ts`, `irOmitSelf.test.ts`, 4 DCN probe and fixture scripts, the discovery, the ratification, 2 prompts, `docs/log-inbox/dcn.md`); this commit: the prompt's Status, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `b4918115c`: typecheck and typecheck:scripts exit 0, no `error TS`; vitest 3 failed | 651 passed files (654), 16971 passed, 3 skipped (16974), equal to the trunk tip 16960 plus the branch's 14 (`irOmitSelf.test.ts`), the same 3 red at import; hooks 22 files, 990 tests, equal to the trunk tip; build exit 0; check:docs 5/5; check:agents, check:scripts PASS; check:addonly PASS, 1 commit clean.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required (merge lane; the branch's IR change carries its own report, `claude_2026-11-29_layer_impact_row_omit_self.md`)
**Smoke visivo**: passato — GO della chat 2026-11-29, unattended (RC-23): take-trunk `3ed2061af` drone 40/0 15/0, crossing 34/0 32/32; RC-23 ok 10:35 on the Mode and Aspect crops; merge gates green, no conflicts. Alfonso in the morning digest.
**Notes**: No conflict, no union: merge-tree 10ad63681 equal to the merge's index tree; no file changed on both sides; governance files untouched. Probes: the 3 branch headings of `dcn.md` once each. Tip did not move after the prompt commit. The prompt expected check:docs 4/4; the gate now runs 5 checks (E added), all PASS. Lane board not restarted (no file changed); 3001 up, PID 88292, not restarted.
**Prompt document name**: 2026-11-29 11:36

## 2026-11-29 — discovery: DCN bare slot names, R vs P measured (P-2026-11-29-1400)
**Prompt**: P-2026-11-29-1400, Phase 1 read-only: where the DCN inv, pre, post, monitor, φ/ψ and redefinition texts are parsed and evaluated, who stores and shows them, collisions in the drone and crossing fixtures, precedent, cost of R (`with self do`) and P (parse-time `self.` rewrite); throwaway check; hard stop
**Files touched**: `docs/discovery/discovery_2026-11-29_dcn_bare_names.md` (c502ef60c), `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Throwaway bench on the dcnHandles builders, deleted, tree clean. Prompt premises partly falsified: a bare slot reads the M1 Property of that name (silent false), and quantifier variables beat `with` (lexical scopes). R fails at E-WITH, readsOf (classificationSpace), wp (silent) and action targets. Collisions with builtins, reserved names, keywords or binders: 0 in both fixtures. No `post` exists. 9 questions in the report.
**Prompt document name**: 2026-11-29 14:00

**Ticket** (medium, dcn front): today a bare slot name in a DCN guard, `pre`, φ/ψ or invariant (`battery == 0`) evaluates against the M1 element of that name (`buildEvalContext` binds unique element names, `eval.ts:377-378`): a silent `false`, no absence defect. Measured C1/C2 in the report. Holds whatever R or P decides.

## 2026-11-29 — feat: DCN bare slot names qualified to self. at parse time (P-2026-11-29-1810)
**Prompt**: P-2026-11-29-1810, shape P of the bare-names report: R-DCN-54 row, memo to C-2026-11-28-1305 for the JjTL translate sites, pure walker `qualifyBareNames`, `bareTarget` parser option, DCN funnels (inv, pre, bodies, φ/ψ, W1), unresolved names as W1 problems and run defects, tests, probes; hard stop
**Files touched**: `docs/decisions.md` (3b3c41afe); `docs/ratifiche/claude_2026-11-29_memo_dcn_bare_names_translate.md` (c649b1243); `jjel/transform/{qualify.ts,substitute.ts,index.ts}`, `qualify.test.ts` (d121bd6bf); `jjel/types/ast.ts`, `jjel/parser/parser.ts`, `model/dcn/{dcnBareNames.ts,dcnWellFormedness.ts}`, `model/simulation/dcn/{dcnCoherence,dcnHandles,dcnStep}.ts`, three test files (e6d03e5bd); `scripts/probe/{dcn-class-viewpoint-probe,dcn-crossing-probe}.ts` (99150a05b); `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: More than 5 files (RC-11): 18 across 6 commits, listed above, all inside the prompt's steps; no §3.1 file, executor.ts untouched (memo). Scope is the owning static class's featureClosure, one helper (dcnBareNameScopes) for W1 and run. An unresolved name in a pre is a discard carrying the absent-identifier defect. Probes: drone fixture 40/0, probe 16/0; crossing fixture 34/0, probe 33/33. Vitest 17027 passed, 3 known import reds, 2 browser-close timeouts green alone.
**Prompt document name**: 2026-11-29 18:10

## 2026-11-30 — merge: dcn-bare-names into alfonso-frontend-jjtl (P-2026-11-30-1206)
**Prompt**: P-2026-11-30-1206, merge of dcn-bare-names at a3ca8f3b5 into alfonso-frontend-jjtl, one --no-ff merge commit in the shape of d7a58fca4, probes, gates, hard stop for the smoke on 3001, then the closing docs commit
**Files touched**: merge commit 722113ef6 (22 files of the branch: R-DCN-54, bare-names discovery and memo, qualifyBareNames, DCN funnels, tests, probes); `docs/prompts/claude_2026-11-30_1206_prompt_merge_dcn-bare-names.md`, `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Zero conflicts; docs/decisions.md on both sides merged automatically, no union. Trunk tip moved during the session to d3738f5e1 (docs-only prompt of P-2026-11-30-1215), accepted as trunk, probes rerun. Vitest 17053 as expected (17012 + 41), 0 failed tests, 3 known import reds, 2 browser-close timeouts green alone; hooks 990; typecheck, build, check:docs 5/5, agents, scripts, addonly green. Smoke by chat: no canvas change, drone 40/0 16/0, crossing 34/0 33/33.
**Prompt document name**: 2026-11-30 12:06

## 2026-11-30 — discovery: dcn_to_esm on the drone, slice e (P-2026-11-30-1215)
**Prompt**: P-2026-11-30-1215, lane full read-only: discovery of the JjTL transformation `dcn_to_esm` on the drone, findings 1-9, report, hard stop
**Files touched**: `docs/discovery/discovery_2026-11-30_dcn_to_esm.md` (`f2274c4d2`); this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Recommends A': pure TS planner exposed to JjTL by an optional executor host-builtin hook (rule 5 approval, Q1). Measured by a throwaway vitest, deleted, never staged: Mode 6 states, 11 transitions, 25 pruned; Alert 4 states, 0; every guard strict-parses, every effect plain-parses; wp pruning falls to the full product, 163216 valuations per call. R-SIM-148 not on the trunk: slices e3-e5 wait. Continued after a context ceiling.
**Prompt document name**: 2026-11-30 12:15

## 2026-11-30 — feat: dcn_to_esm planner, slice e1 (P-2026-11-30-1320)
**Prompt**: P-2026-11-30-1320, lane full: R-DCN rows for the eight decisions, the pure dcn_to_esm planner of report §4 with its tests, log entry
**Files touched**: `docs/decisions.md` (`0f410e95a`, R-DCN-55..62); `frontend/src/model/dcn/dcnToEsm.ts`, `frontend/src/model/dcn/__tests__/dcnToEsm.test.ts` (`5c4ad702b`); this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0; dcnToEsm.test 17/17 in 45 s, over the 30 s of the prompt (the ranged plan in `beforeAll`, 36 pruning calls); src/model/dcn + src/jjel/transform 7 files 117/117; build exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Ranged drone: Mode 6 states (none halting unclassified), initial Charging, 11 kept, 25 pruned; Alert 4 states (none halting), initial Safe, 0 transitions; temp, wind, rain, humidity 1 state, 2 self-loops each; 12 variables, 12 events; no defect. Plain drone: 6 no-range (dji distance, speed, power; temp value, wind speed, rain intensity). Bench: no prune 36/0, halting dropped 3 red. Redefinitions not split: a defect. Status domain has 3 literals, not the report's 2.
**Prompt document name**: 2026-11-30 13:20

## 2026-11-30 — merge: dcn-esm into alfonso-frontend-jjtl (P-2026-11-30-1342)
**Prompt**: P-2026-11-30-1342, merge of dcn-esm at 2ea59d592 into alfonso-frontend-jjtl, one --no-ff merge commit in the shape of 1d4e5fd18, union of the two docs conflicts, probes, gates, hard stop for the smoke on 3001, then the closing docs commit
**Files touched**: merge commit 5dfa3bb8a (5 files of the branch: R-DCN-55..62, dcn_to_esm discovery, `dcnToEsm.ts` and its test, `docs/log-inbox/dcn.md`); `docs/prompts/claude_2026-11-30_1342_prompt_merge_dcn-esm.md`, `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Two conflicts as measured, `decisions.md` and `dcn.md`, resolved by union, trunk first, 0 deletions against either side. 18 probes once, R-MT-45 absent. Vitest 17077 as expected (17060 + 17), 0 failed tests, 3 known import reds; hooks 990; typecheck, scripts, build, check:docs 5/5, agents, scripts, addonly green. Branch-only timing reds green on the merge. Prompts 1215/1320 carry no Status line. Tip moved to 4a6a6c2f5 (as-look) before this commit, accepted.
**Prompt document name**: 2026-11-30 13:42

## 2026-11-30 — feat: optional host builtins for the JjTL executor, slice e2 (P-2026-11-30-1321)
**Prompt**: P-2026-11-30-1321, lane full: an optional `hostBuiltins` executor option, SPEC §7.2 "Host builtins", tests; no DCN builtin registered
**Files touched**: `frontend/src/jjtl/executor/executor.ts`, `frontend/src/jjtl/executor/__tests__/host-builtins.test.ts` (`8ca1e57d0`); `frontend/src/jjtl/SPEC.md` (`7ea26b834`); this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Constructor option `new JjtlExecutor(ast, { hostBuiltins })`: one optional parameter, `execute` keeps two positional args. Name `hostBuiltins` absent from src and scripts before. Clash with builtin, helper or called rule is a run error. Gates: typecheck 0; new file 14/14, guard mutation kills 6; vitest src/jjtl 956 passed, 1 file red at import (`ai-prompt-sanitization`, known §17); build exit 0.
**Prompt document name**: 2026-11-30 13:21

## 2026-11-30 — merge: dcn-esm-host into alfonso-frontend-jjtl (P-2026-11-30-1436)
**Prompt**: P-2026-11-30-1436, merge of dcn-esm-host at db044d810 into alfonso-frontend-jjtl, one --no-ff merge commit in the shape of a2c9177c7, union of the one docs conflict, probes, gates, hard stop for the smoke on 3001, then the closing docs commit
**Files touched**: merge commit 13e7fc285 (4 files of the branch: `frontend/src/jjtl/executor/executor.ts`, its test `host-builtins.test.ts`, `frontend/src/jjtl/SPEC.md`, `docs/log-inbox/dcn.md`); `docs/prompts/claude_2026-11-30_1436_prompt_merge_dcn-esm-host.md`, `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: One conflict as measured, `dcn.md`, both sides appended: union, trunk first, 0 deletions against either side. 24 probes once, R-MT-47 absent. Vitest 17104 as expected (17090 + 14), 0 failed tests, 3 known import reds, 2 browser-close timeouts green alone; hooks 990; typecheck, typecheck:scripts, build, check:docs 5/5, agents, scripts, addonly green. Prompt 1321 carries no Status line. Tip moved to 80793404c (1438 prompt) before the merge, accepted.
**Prompt document name**: 2026-11-30 14:36

## 2026-11-30 — feat: DCN omitSelf row editor opens without self., φ rows bare
**Prompt**: P-2026-11-30-1350, critical zone after the go-ahead of 13:24 (option A): the inline editor of an `omitSelf` IR row opens on the shown text when dropping `self.` keeps the meaning, save writes what was typed, Escape nothing; φ rows of both fixtures get `omitSelf`; tests, mutation benches, probes K-12/K-13, crops, gates, hard stop
**Files touched**: 5ec816f4f — `docs/ratifiche/claude_2026-11-30_layer_impact_omit_self_edit.md`; a7685313a — `viewpoint/ir/omitSelf.ts`, `__tests__/omitSelfMeaning.test.ts` (new); 8decb9ba9 — `omitSelf.ts`, `IRNodeContent.tsx`, `irTypes.ts`, `__tests__/irOmitSelf.test.ts`, `__tests__/irOmitSelfEdit.test.ts` (new); 939d140b7 — `scripts/probe/dcn-drone-fixture.ts`, `dcn-crossing-fixture.ts`, `dcn-class-viewpoint-probe.ts`, `dcn-crossing-probe.ts`; docs commit — `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: produced
**Smoke visivo**: passato
**Notes**: 12 files (RC-11), listed above; irTypes.ts (a comment) was not in the prompt. Edit opens on the shown text when omitSelfKeepsMeaning holds; an input left as it opened writes the stored text. ψ rows keep self. (row views). Benches in a7685313a, 8decb9ba9. Fixtures 40/0, 34/0; probes 17/0, 34/34. Crossing fixture 29/5 twice at load 26-163, same at a7685313a, 34/0 at load 10. Vitest at load 370-550: 3 known reds and 17 timeouts, 492/492 alone; hooks 990.
**Prompt document name**: 2026-11-30 13:50

**Ticket** (low): `chip()` in `dcn-class-viewpoint-probe.ts` and `dcn-crossing-probe.ts` reads the syntax chip's textContent, which stacks every label the chip can show, so A-1 and the other checks that test it match whatever is shown. K-12b and K-13b read the aria-label instead (`syntaxNow`); the older checks are left as they were.

## 2026-11-30 — merge: dcn-inv-edit into alfonso-frontend-jjtl (P-2026-11-30-1725)
**Prompt**: P-2026-11-30-1725, merge of dcn-inv-edit at c2e3e1055 into alfonso-frontend-jjtl, one --no-ff merge commit in the shape of 2741bb7de, union of the one docs conflict, probes, gates, hard stop for the smoke on 3001, then the closing docs commit
**Files touched**: merge commit e20f87169 (13 files of the branch: omitSelf.ts, IRNodeContent.tsx, irTypes.ts, three IR tests, four DCN probe and fixture scripts, layer impact report, prompt 1350, `docs/log-inbox/dcn.md`); `docs/prompts/claude_2026-11-30_1725_prompt_merge_dcn-inv-edit.md`, `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: One conflict as measured, `dcn.md`, both sides appended: union, trunk first, 0 deletions against either. 26 probes once, R-MT-48 absent. Vitest 17143 as expected (17118 + 25), 3 known import reds, tolerant timing guard red at load 58, green alone; hooks 990 at load 19 after timeouts at load 56-130; typecheck, typecheck:scripts, build, check:docs 5/5, agents, scripts, addonly green. Tip did not move.
**Prompt document name**: 2026-11-30 17:25

## 2026-11-30 — test: GeneratedESM target and ranged drone fixtures, slice e3 (P-2026-11-30-2135)
**Prompt**: P-2026-11-30-2135, lane full: the GeneratedESM metamodel fixture with its role bindings, the ranged drone copy (R-DCN-62, R-DCN-58), the probe dcn-esm-target-probe.ts (a) roles, (b) two machines with variables and a halting state, (c) the planner on the ranged copy
**Files touched**: `frontend/scripts/probe/generated-esm-fixture.ts`, `frontend/scripts/probe/dcn-drone-ranged-fixture.ts`, `frontend/scripts/probe/dcn-esm-target-probe.ts` (`7cb5ec632`); this entry. GeneratedESM, owned features in stored order: State{entry: Action[0..*], classes: EString, transitions: Transition[0..*] comp}; Initial, Terminal extends State; Halting extends State{reason: EString}; Transition{guard: Expression, effect: Action[0..*], dcnEntry: EString, nextState: State, event: Event}; Event{name}; EsmModel{machines: Machine[0..*], events: Event[0..*], variables: Variable[0..*], all comp}; Machine{name, object, viewpoint: EString, states: State[0..*] comp}; Variable{name, domain, initial, object, feature: EString}. Roles: simNode State, simInitial Initial, simTerminal Terminal, simTransition Transition, simOwnedTransitions State.transitions, simNextState Transition.nextState, simTrigger Transition.event, simGuard Transition.guard, simAction Transition.effect, simEntry State.entry (the panel's Apply of the system ESM profile), then simHalting Halting, simVariable Variable, simVariableDomain Variable.domain, simVariableInitial Variable.initial
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0; vitest src/model/dcn 3 files 64/64; check:scripts PASS (173 files); probe exit 0, 21 PASS, 0 FAIL.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: MEAS (a) Apply: overlap null, Checkable, 0 missing, 0 choices, final patch simProfile only. (b) Reset a_idle,b_off x=0 flag=false, no defect; go, flip, flip fire one machine each; step 4 go halts {halting, a_stop}, keeps a_busy,b_off x=1, Halted; enum initial OK on {OK, Fault, Calibrating} reads OK, no defect. (c) no defect; Mode 6 states 11 transitions; Alert 4/0; 4 sensors 1 state 2 self-loops; 12 variables, 12 events.
**Prompt document name**: 2026-11-30 21:35

**Ticket** (P-2026-11-30-2135): probe (c) reads the drone from the out-of-repo export `~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel` (env `DCN_FILE`, as dcn-drone-run.ts), not from a committed fixture; and no typecheck project covers `scripts/probe/` (scripts/tsconfig.json includes smoke and gates only), so the three files are checked only by running them.

## 2026-11-30 — merge: dcn-esm-e3 into alfonso-frontend-jjtl (P-2026-11-30-2156)
**Prompt**: `claude_2026-11-30_2156_prompt_merge_dcn-esm-e3.md`, lane merge: `dcn-esm-e3` at `72591d626` into `alfonso-frontend-jjtl`, `--no-ff`, merge base `6d9bdfdd7`, 2 commits on the branch side, 1 on the trunk side plus the prompt's commit.
**Files touched**: merge `d832247e5`: 4 files from the branch side (`docs/log-inbox/dcn.md`, `frontend/scripts/probe/dcn-drone-ranged-fixture.ts`, `frontend/scripts/probe/dcn-esm-target-probe.ts`, `frontend/scripts/probe/generated-esm-fixture.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `d832247e5`: typecheck exit 0, no error TS; typecheck:scripts exit 0; vitest 17235 tests in 666 files, 0 failed, 3 red at import plus 3 Chromium files red at afterAll teardown (as on the tip, 26/26 isolated); hooks 990/990; build exit 0; check:docs 5/5; check:agents PASS; check:scripts PASS; check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-11-28-1305, unattended: 3001 answers 200; the merge adds only probe fixtures and a log entry, no UI change
**Notes**: merge-tree zero conflicts, tree `1c093c0b4`; both sides: none; governance files: none. Union: none. Probe: the P-2026-11-30-2135 heading once. The full-suite teardown timeouts (`browser.close()` over 10 s hookTimeout under load) also hit the trunk tip `f6576cb07`, with 3 more files that pass in isolation: environmental, not this merge. Lane board not restarted: no change under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-11-30 21:56

## 2026-11-30 — fix: unique JjTL rules register their target before bindings (P-2026-11-30-2225)
**Prompt**: P-2026-11-30-2225, lane full: create-then-bind for `unique` called and `unique lazy` rules, so cycles through them (dcn_to_esm states and transitions) terminate; SPEC §5.3; tests for self-loop, two-state cycle, unique lazy, non-unique depth limit
**Files touched**: `frontend/src/jjtl/executor/executor.ts`, `frontend/src/jjtl/executor/__tests__/called-lazy-rules.test.ts` (`fb5358144`); `frontend/src/jjtl/SPEC.md` (`dd19dfd5b`); this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0; called-lazy-rules 76/76 (10 new); vitest src/jjtl 966/966, 51/52 files, the one red the known window-is-not-defined import of ai-prompt-sanitization.test.ts; build exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: applyRule takes optional onCreated, called after the target is created and traced, before bindings; realizeCall and realizeSource store the realized key there. Mutation bench: commenting out app.onCreated?.(target) fails the 8 cycle tests (8 failed, 68 passed). The existing non-unique loop test and a new non-unique self-loop still stop at depth 256. dcn_to_esm on the ranged drone not rerun here: that is the e4 lane.
**Prompt document name**: 2026-11-30 22:25

## 2026-11-30 — merge: jjtl-unique-cycle into alfonso-frontend-jjtl (P-2026-11-30-2242)
**Prompt**: `claude_2026-11-30_2242_prompt_merge_jjtl-unique-cycle.md`, lane merge: `jjtl-unique-cycle` at `8b1511053` into `alfonso-frontend-jjtl`, `--no-ff`, merge base `d832247e5`, 5 commits on the branch side, 1 on the trunk side plus the prompt's commit.
**Files touched**: merge `99d2c95d4`: 5 files from the branch side (`docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-11-30_2225_prompt_jjtl_unique_cycle.md`, `frontend/src/jjtl/SPEC.md`, `frontend/src/jjtl/executor/__tests__/called-lazy-rules.test.ts`, `frontend/src/jjtl/executor/executor.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `99d2c95d4`: typecheck exit 0, no error TS; typecheck:scripts exit 0; vitest 17245 tests in 666 files (17242 passed, 3 skipped), 0 failed, 3 red at import plus 3 Chromium files red at afterAll teardown (as on the tip, 26/26 isolated); hooks 990/990; build exit 0; check:docs 5/5; check:agents PASS; check:scripts PASS; check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-11-28-1305, unattended: 3001 answers 200; the merge touches executor.ts, SPEC and tests only, no UI change
**Notes**: merge-tree 1 conflict, docs/log-inbox/dcn.md, tree `ca5ab6ca5`; both sides: that file only; governance files: none. Union: trunk entry (P-2026-11-30-2156) then branch entry (P-2026-11-30-2225), verbatim. Probes: both headings once. Expected vitest = tip 17235 + 10 new. Lane board not restarted: no change under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-11-30 22:42

## 2026-11-30 — feat: dcn_to_esm JjTL transformation on the drone, slice e4 (P-2026-11-30-2200)
**Prompt**: P-2026-11-30-2200, lane full: host-builtin adapter of the planner, `dcn_to_esm.jjtl` creating every GeneratedESM element with one `translate` per guard/effect binding (R-DCN-56), probe on the ranged drone, adapter tests
**Files touched**: `frontend/src/model/dcn/dcnToEsmBuiltins.ts`, `frontend/src/model/dcn/__tests__/dcnToEsmBuiltins.test.ts`, `frontend/scripts/probe/dcn_to_esm.jjtl` (`5c4233502`); `frontend/scripts/probe/dcn-to-esm-probe.ts` (`724d05565`); this entry. Fast-forward merge of `jjtl-unique-cycle` (`54b853a6d`) before them, as asked
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0; adapter test 10/10; vitest src/jjtl + src/model/dcn 1040/1040, 55/56 files, the one red the known window-is-not-defined import of ai-prompt-sanitization.test.ts; check:scripts PASS; build exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: MEAS (probe ALL GREEN, live plan 18 s): 6 machines; Mode 6 states/11 transitions, Alert 4/0, 4 sensors 1/2; 12 variables, 12 events, all equal the plan; 19 guards strict-parse, effects parse plain, no self; trace 64 links = 64 elements, each from a DCN element; conforms (structural check, raw idlookup); ESM compile no defect; Reset Mode Charging, Alert Safe; one Tick: DCN and ESM both Charging/Safe, battery 81. Hard stop mid-lane on unique-rule cycles, fixed by P-2026-11-30-2225.
**Prompt document name**: 2026-11-30 22:00

**MEAS** (P-2026-11-30-2200), two generated guards in full. Mode, Charging --tick (monitor charge, `dcn-21pgsbr4i8e`)--> Charging: `model.[dji_distance] == 0 and model.[dji_speed] == 0 and model.[dji_battery] + 1 < 100 and not (model.[dji_distance] == 0 and model.[dji_speed] == 0 and model.[dji_battery] + 1 == 100) and not (model.[dji_battery] + 1 > 0 and model.[dji_speed] > 0) and not (model.[dji_battery] + 1 == 0)`, effect `model.[dji_battery] := model.[dji_battery] + 1`. Sensor self-loop, temp none --temp_injectFailure (`dcn-tcoe9x4mx`)--> none: `true`, effect `model.[temp_status] := "Fault"`.

**Ticket** (P-2026-11-30-2200): conformance is a probe-local structural check on the raw idlookup (class, features, multiplicities, reference types, single container, Expression/Action parse), not the app's `validateConformance`, which reads L proxies and needs the store. The executor reads inherited features only through `allAttributes`/`allReferences`: a plain descriptor giving own features plus `extends` leaves `Initial.transitions` a non-containment and its transitions in `roots`, silently.

## 2026-11-30 — merge: dcn-esm-e4 into alfonso-frontend-jjtl (P-2026-11-30-2318)
**Prompt**: `claude_2026-11-30_2318_prompt_merge_dcn-esm-e4.md`, lane merge: `dcn-esm-e4` at `9ad75b1cf` into `alfonso-frontend-jjtl`, `--no-ff`, merge base `54b853a6d`, 3 commits on the branch side, 6 on the trunk side plus the prompt's commit.
**Files touched**: merge `b549221c3`: 5 files from the branch side (`docs/log-inbox/dcn.md`, `frontend/scripts/probe/dcn-to-esm-probe.ts`, `frontend/scripts/probe/dcn_to_esm.jjtl`, `frontend/src/model/dcn/__tests__/dcnToEsmBuiltins.test.ts`, `frontend/src/model/dcn/dcnToEsmBuiltins.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `b549221c3`: typecheck exit 0, no error TS; typecheck:scripts exit 0; vitest 17255 tests in 667 files (17252 passed, 3 skipped), 0 failed, 3 red at import plus 2 Chromium files red at afterAll teardown (13/13 isolated); hooks 990/990; build exit 0; check:docs 5/5; check:agents PASS; check:scripts PASS; check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat C-2026-11-28-1305, unattended: 3001 answers 200; the merge adds the dcn_to_esm adapter, .jjtl and probe, no UI change
**Notes**: merge-tree 1 conflict, docs/log-inbox/dcn.md, tree `b8b4cb27a`; both sides: that file only; governance files: none. Union: trunk entry (P-2026-11-30-2242) then branch entry (P-2026-11-30-2200), verbatim. Probes: three headings once. Expected vitest = tip 17245 + 10 new. Tip full run also had 3 load flakes (timing budget, 2 teardowns), 80/80 isolated. Message amended once (count), tree same. Lane board not restarted.
**Prompt document name**: 2026-11-30 23:18

## 2026-11-30 — docs: JjEL SPEC states identifier resolution as the evaluator applies it (P-2026-11-30-2215)
**Prompt**: P-2026-11-30-2215, lane fast: rewrite JjEL SPEC §6.1 and §5.4 to the order evaluateIdentifier applies (shadowing helper parameter, builtins, lexical scopes innermost first, null), add the DCN bare-name paragraph of R-DCN-54; no behaviour change
**Files touched**: `frontend/src/jjel/SPEC.md` (`a940dd619`); this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Wording only, no source or test file in the diff (git diff --stat: SPEC.md alone).
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Order verified on evaluator.ts:380-439, context.ts:467-542, with/forall/exists/lambda at evaluator.ts:1117-1224. JjTL source properties: one child scope of the root context (executor.ts createInstanceContext, :3103-3148), not a step of their own. Commit subject shortened from the prompt's 75 characters to 72 (CLAUDE.md 6.2 hook). No other normative text repeats the old order.
**Prompt document name**: 2026-11-30 22:15

## 2026-11-30 — merge: spec-names into alfonso-frontend-jjtl (P-2026-11-30-2344)
**Prompt**: `claude_2026-11-30_2344_prompt_merge_spec-names.md`, a direct merge by `lane-run merge --direct`, no session: `spec-names` at `0cdaafc00` into `alfonso-frontend-jjtl`, merge base `10894181d`, 3 commits on the branch side.
**Files touched**: merge `08e1aefca`: 3 files from the branch side (`docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-11-30_2215_prompt_jjel_spec_name_resolution.md`, `frontend/src/jjel/SPEC.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `08e1aefca` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17255 tests in 667 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat, unattended: docs-only merge, all gates green, 3 known import reds
**Notes**: Rollback tag `pre-spec-names` on `57a90a54a` (RC-31). Union: `docs/log-inbox/dcn.md`. Worker and gates: `~/.jjodel-lanes/P-2026-11-30-2344/result.json`.
**Prompt document name**: 2026-11-30 23:44

## 2026-11-30 — discovery: DCN to nuXmv through the object layer (P-2026-11-30-2255)
**Prompt**: P-2026-11-30-2255, lane discovery read-only: §9.4 of the object-layer note against dcnCompile/dcnStep, a DCN front end C, step mode as a model property (C7), halting and S5, first case and oracle, scope of the JjTL form (OL-Core metamodel plus bridge)
**Files touched**: `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` (`0ab0c02a6`); this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Main finding: dcnStep fires an active redefinition when the static guard is false (dcnStep.ts:382-406), against R-OL-2; read, not measured. compileModelRun refuses DCN, so a fromDcnRun.ts front end is needed. OL-Core lacks a conditional and a post-state halt (A1, A2) for S5, double writes, unclassified/ambiguous. Step mode: S1 recommended. Draft R-OL-9 in report §6.5; ten questions in §9.
**Prompt document name**: 2026-11-30 22:55

## 2026-12-01 — merge: dcn-ol-disc into alfonso-frontend-jjtl (P-2026-12-01-0006)
**Prompt**: `claude_2026-12-01_0006_prompt_merge_dcn-ol-disc.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-ol-disc` at `9c0d08c2a` into `alfonso-frontend-jjtl`, merge base `10894181d`, 3 commits on the branch side.
**Files touched**: merge `0bae56672`: 3 files from the branch side (`docs/discovery/discovery_2026-11-30_dcn_object_layer.md`, `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-11-30_2255_prompt_dcn_object_layer_discovery.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `0bae56672` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17252 tests in 666 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat, unattended: docs-only merge, all gates green, 3 known import reds
**Notes**: Rollback tag `pre-dcn-ol-disc` on `743fa4e9f` (RC-31). Union: `docs/log-inbox/dcn.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-01-0006/result.json`.
**Prompt document name**: 2026-12-01 00:06

## 2026-12-01 — docs: DCN to the object layer ratified, rows, note §9.4, memo (P-2026-12-01-0650)
**Prompt**: `claude_2026-12-01_0650_prompt_dcn_ol_ratification.md`: register Alfonso's «ok alle raccomandazioni» (06:48) on the ten questions of the DCN to object layer discovery: R-OL-9..12, R-DCN-63..65, note §9.4 and §9.2, a memo; a read-only check of `+=` in the JjEL `Action` grammar.
**Files touched**: `docs/decisions.md` (`59a0b6c9e`), `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` (`38d3055fa`), `docs/ratifiche/claude_2026-12-01_memo_dcn_to_object_layer.md` (`1fe4c0c84`), this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. check:addonly exit 0, decisionsQuery.test.ts 25 passed, the query resolves the new rows and the edge R-DCN-64 amends R-DCN-6; check:docs below.
**Out-of-scope changes**: yes. In §9.4 the paragraph under the old table, which called the redefinition row the test of R-OL-2, is replaced by the ratification line, since R-OL-10 contradicts it.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Step 1: `+=` is rejected, `parseAction` consumes only `ASSIGN` (`jjel/parser/parser.ts:176`); a scratch tsx parse of `self.[count] += 1` failed «Unexpected '='», control `self.[count] := 1` parsed. Not committed. The «no user-facing metamodel» sentence is in note §9.1, not §9.2: §9.1 untouched, the R-OL-9 pointer opens §9.2. `verified: none` kept on R-OL-9: the check refutes a precondition, it does not verify the decision.
**Prompt document name**: 2026-12-01 06:50

## 2026-12-01 — merge: dcn-ol-ratify into alfonso-frontend-jjtl (P-2026-12-01-0655)
**Prompt**: `claude_2026-12-01_0655_prompt_merge_dcn-ol-ratify.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-ol-ratify` at `7caaaf052` into `alfonso-frontend-jjtl`, merge base `e4abc9881`, 5 commits on the branch side.
**Files touched**: merge `61b2caa46`: 5 files from the branch side (`docs/decisions.md`, `docs/log-inbox/dcn.md`, `docs/prompts/claude_2026-12-01_0650_prompt_dcn_ol_ratification.md`, `docs/ratifiche/claude_2026-12-01_memo_dcn_to_object_layer.md`, `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `61b2caa46` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17252 tests in 666 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat: docs-only merge, all gates green, 3 known import reds
**Notes**: Rollback tag `pre-dcn-ol-ratify` on `c865dbe59` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-01-0655/result.json`.
**Prompt document name**: 2026-12-01 06:55

## 2026-12-01 — discovery: trace oracle for dcn_to_esm (P-2026-12-01-0710)
**Prompt**: `claude_2026-12-01_0710_prompt_discovery_dcn_trace_oracle.md`, slice (f): read-only discovery of an oracle running the DCN nucleus and the generated ESM side by side; findings 1-12, design, slice plan. Continued once after a context ceiling (verified handoff).
**Files touched**: `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` (`af43d17c1`); this entry. Throwaway probes deleted, never committed.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Lockstep prototype on the ranged drone, enum bound in the harness: 200 walks, 51,467 steps, 0 divergences; BFS of the sensor-free product exhausted (142,974 states, 84 s), statuses write-only (static check). Mutations killed 50/50. Crossing blocked: 19 planner defects. Replay already fixed (60/60). validateConformance runs on a lookup shim. Planner 8.8 s live. Details and 7 questions in the report.
**Prompt document name**: 2026-12-01 07:10

**Ticket** (P-2026-12-01-0710): `traceModel.ts:11` claims «Fully serializable to JSON (no circular refs)», but binding `targetValue`s hold live target objects and `JSON.stringify` of the drone's TraceModel throws «Converting circular structure» (measured). Low priority: the oracle does not use the TraceModel.

## 2026-12-01 — ticket: DCN sensor operations halt in the app, SensorStatus.Fault unresolved
**Ticket**: On the drone export in the app (`startRun(..., buildEvalContext, ...)`, as `SimulationPanel.tsx:652`), all 8 sensor operations halt with `action-defect` «'self.status := SensorStatus.Fault': 'Fault' does not exist» (and `'OK'` for `reset`). `SensorStatus` is bound as an M1 instance handle whose properties are its slots, not its literals. The generated ESM fires (`"Fault"`, R-DCN-60), so DCN and ESM are not bisimilar on the drone as it stands. Fix: string literals in the model, or `E.L` resolution in the DCN binding (core).
**Priority**: high
**Found in**: P-2026-12-01-0710
**Detail**: docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md

## 2026-12-01 — merge: dcn-oracle-disc into alfonso-frontend-jjtl (P-2026-12-01-0915)
**Prompt**: `claude_2026-12-01_0915_prompt_merge_dcn-oracle-disc.md`, a direct merge by `lane-run merge --direct`, no session: `dcn-oracle-disc` at `537835927` into `alfonso-frontend-jjtl`, merge base `c865dbe59`, 2 commits on the branch side.
**Files touched**: merge `6ff3fc945`: 2 files from the branch side (`docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md`, `docs/log-inbox/dcn.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `6ff3fc945` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17252 tests in 666 files, 3 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: docs-only merge: 2 files (discovery report, dcn inbox entry), no code; report present on the trunk
**Notes**: Rollback tag `pre-dcn-oracle-disc` on `219233d9c` (RC-31). Union: `docs/log-inbox/dcn.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-01-0915/result.json`.
**Prompt document name**: 2026-12-01 09:15

## 2026-12-01 — fix: the DCN binding resolves enumeration literals (P-2026-12-01-0925)
**Prompt**: `claude_2026-12-01_0925_prompt_dcn_enum_literals.md`, slice f0 of the trace oracle (R-DCN-66, finding 6b): `E.L` with `E` a UML Enumeration of the model evaluates to the literal's name in the DCN binding; two-phase, Phase 2 in cascade, resumed after a context ceiling.
**Files touched**: `docs/discovery/discovery_2026-12-01_dcn_enum_literals.md` (`7d1771ede`); `frontend/src/model/simulation/dcn/dcnHandles.ts`, `frontend/src/model/dcn/__tests__/dcnEnumLiterals.test.ts` (`69fe724bc`); this entry.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (a)
**Regressions**: no. Red before: 10 of 13. After: dcn, simulation, jjel 65 files / 1884 tests green; editor-v2/sim 30 / 947 green; typecheck 0; build exit 0; dcn-to-esm-probe ALL GREEN.
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Drone: the 8 sensor operations halted, now fire, status 'Fault' then 'OK', same states as the string form. Out of scope: `dcnHandles.ts` lives in `src/model/simulation/dcn/`, not the `src/model/dcn/` the prompt names (report F0). Partial: an unknown literal is a defect naming the enumeration only in a body; a precondition or an invariant names the literal alone (report F7). Mutation bench M1-M6 in `69fe724bc`.
**Prompt document name**: 2026-12-01 09:25

## 2026-12-01 — merge: dcn-enum-literal into alfonso-frontend-jjtl (P-2026-12-01-0955)
**Prompt**: `claude_2026-12-01_0955_prompt_merge_dcn-enum-literal.md`, a merge session from `lane-run merge`: `dcn-enum-literal` at `3f2325cae` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `f9853bdfb`, 3 commits on the branch side, 0 on the trunk side besides this prompt.
**Files touched**: merge `e44aef05d`: 4 files from the branch side (`docs/discovery/discovery_2026-12-01_dcn_enum_literals.md`, `docs/log-inbox/dcn.md`, `frontend/src/model/dcn/__tests__/dcnEnumLiterals.test.ts`, `frontend/src/model/simulation/dcn/dcnHandles.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `e44aef05d`: typecheck 0 errors; typecheck:scripts exit 0; vitest 17265 tests in 667 files (17262 passed, 3 skipped), as expected from trunk 17252/666 plus the branch's 13/1, 0 failed tests, the same 3 red at import; hooks 990 in 22; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended, on 3001: merge diff of 4 files checked, GO given
**Notes**: Zero conflicts, no union; merge-tree `dc738febc` equals the merge tree. Two files red at suite level on the full run (`irSelectionRing`, `irOmitSelfEdit`: Chromium hook timeout under load) pass alone with `irCollapsedRender`, 26/26. The 0925 prompt reads `da eseguire` at the branch tip, as 0710 did at `6ff3fc945`: its flip is the chat's. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-12-01 09:55

## 2026-12-01 — feat: trace oracle for dcn_to_esm, slice f1 step 1 (P-2026-12-01-0926)
**Prompt**: `claude_2026-12-01_0926_prompt_dcn_oracle_f1.md`: the R-DCN-67 oracle as a pure module with its vitest (step 1), then the drone probe (step 2, needs f0 on the trunk) and the rework of `dcn-to-esm-probe.ts` (step 3). Continued after a context ceiling.
**Files touched**: `5a5a9a870` — `frontend/src/model/dcn/dcnOracle.ts` (new), `frontend/src/model/dcn/__tests__/dcnOracle.test.ts` (new); this commit — `docs/log-inbox/dcn.md`
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Step 1 done: vitest src/model/dcn + src/model/simulation/dcn 263/263, typecheck exit 0. Oracle test: bisimilar Counter pair 0 divergences (replay, 40 walks, BFS 6 states / 2 halting edges, flag reduction 3 states held, n reduction refused); three broken ESMs caught at steps 1, 2, 3 (slot, enabled, kind). Steps 2-3 not started: f0 (P-2026-12-01-0925) not on alfonso-frontend-jjtl at 09:45. Causa (g): an upstream lane, not this one.
**Prompt document name**: 2026-12-01 09:26

## 2026-12-01 — test: drone trace oracle probe and dcn-to-esm-probe rework, slice f1 steps 2-3 (P-2026-12-01-0926)
**Prompt**: `claude_2026-12-01_0926_prompt_dcn_oracle_f1.md`, continued after f0 reached the trunk (merged as `79585b83d`): the drone oracle probe (step 2) and `dcn-to-esm-probe.ts` with the report §7 conformance shim and a short oracle walks run (step 3).
**Files touched**: `ccc5ef5ad` — `frontend/src/model/dcn/dcnOracle.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`; `8c0cc1782` — `frontend/scripts/probe/dcn-oracle-probe.ts` (new), `frontend/scripts/probe/dcn-to-esm-probe.ts`; this commit — `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Walks 200 (seeds 1000..1199, <=500): 53601 steps, halts unclassified 103 / domain 94, 3 maxed, 0 divergences, 12.3 s. Reduced BFS: 142974 states, 1572664 edges, depth 136, exhausted, 255 s, 0 divergences, reduction held. dcn-to-esm-probe ALL GREEN, validateConformance conformant. `ccc5ef5ad`: the bridge wanted a Variable for every DCN slot; 9 no body writes are now constants checked against the start at every step (mutant killed). vitest 277/277, typecheck 0.
**Prompt document name**: 2026-12-01 09:26

## 2026-12-01 — merge: dcn-oracle-f1 into alfonso-frontend-jjtl (P-2026-12-01-1034)
**Prompt**: `claude_2026-12-01_1034_prompt_merge_dcn-oracle-f1.md`, a merge session from `lane-run merge`: `dcn-oracle-f1` at `20b750d4d` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `e44aef05d`, 6 commits on the branch side, 1 on the trunk side besides this prompt (`82e642edd`).
**Files touched**: merge `682726dea`: 5 files from the branch side (`docs/log-inbox/dcn.md`, `frontend/scripts/probe/dcn-oracle-probe.ts`, `frontend/scripts/probe/dcn-to-esm-probe.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`, `frontend/src/model/dcn/dcnOracle.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `682726dea`: typecheck 0 errors; typecheck:scripts exit 0; vitest 17278 tests in 668 files (17275 passed, 3 skipped), as expected from trunk 17262/667 plus the branch's 13/1, 0 failed tests, the same 3 red at import; hooks 990 in 22; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended, on 3001: merge diff of 5 files checked, 3001 answers 200, no UI change, GO given
**Notes**: One conflict, `docs/log-inbox/dcn.md`, resolved by union: trunk's 0955 entry, then the branch's two 0926 entries, verbatim (+26/+13 lines, 0 deletions). `irSelectionRing` red at file level on the full run (Chromium afterAll hook timeout under load), 5/5 alone. The 0926 prompt reads `da eseguire` at the branch tip: its flip is the chat's. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-12-01 10:34

## 2026-12-01 — test: dcn oracle f3, context equivalence and resumable full product (P-2026-12-01-1041)
**Prompt**: `claude_2026-12-01_1041_prompt_dcn_oracle_f3_full.md`: compare the stand-in `recordOf` with the app's `buildEvalContext` on the ranged drone (Reset and 20 seeded steps), and add an opt-in resumable full-product BFS to the oracle probe, proven with two slices against a direct run.
**Files touched**: `4111e6dfb`: `frontend/scripts/probe/dcn-oracle-context.ts` (new), `frontend/scripts/probe/dcn-oracle-context-browser.ts` (new); `a36eb1536`: `frontend/scripts/probe/dcn-oracle-probe.ts` (`ORACLE_PARTS=full` only); this commit: `docs/log-inbox/dcn.md`.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Context: 53 (site,name) pairs, 15 sites, 11 names, 0 differences at Reset and after 20 steps, same walk and sigma; control (empty pool) 39. ESM texts read only `model`, listed. Default probe unchanged: walks 53601 steps, BFS 142974, 0 div. Resume: 40000+40000 vs direct 80000: states 104294, frontier 24294, edges 879296, both digests equal, 0 div. Full run: `NODE_OPTIONS=--max-old-space-size=8192 ORACLE_PARTS=full npx --no-install tsx scripts/probe/dcn-oracle-probe.ts`.
**Prompt document name**: 2026-12-01 10:41

## 2026-12-01 — merge: dcn-oracle-f3 into alfonso-frontend-jjtl (P-2026-12-01-1149)
**Prompt**: `claude_2026-12-01_1149_prompt_merge_dcn-oracle-f3.md`, a merge session from `lane-run merge`: `dcn-oracle-f3` at `09626dd00` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `c9e939e04`, 3 commits on the branch side, none on the trunk side besides this prompt (`8b306dd56`).
**Files touched**: merge `78c329e28`: 4 files from the branch side (`docs/log-inbox/dcn.md`, `frontend/scripts/probe/dcn-oracle-context.ts`, `frontend/scripts/probe/dcn-oracle-context-browser.ts`, `frontend/scripts/probe/dcn-oracle-probe.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `78c329e28`: typecheck 0 errors; typecheck:scripts exit 0; vitest 17278 tests in 668 files (17275 passed, 3 skipped), as expected from trunk 17278/668 plus the branch's 0 new, 0 failed tests, the same 3 red at import; hooks 990 in 22; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended, on 3001: merge diff of 4 files checked (context probes, probe full mode, inbox), scripts only, no UI change, 3001 up, GO given
**Notes**: Zero conflicts, no union resolution; merge tree `12c371d6c` equals the committed tree. The baseline runs (trunk and branch in parallel) each had one Chromium afterAll hook timeout (`irCollapsedRender`, `irSelectionRing`), 18/18 alone; the merge run had none. The 1041 prompt reads `da eseguire` at the branch tip: its flip is the chat's. Lane board not restarted: no file under `frontend/scripts/lane-board/`.
**Prompt document name**: 2026-12-01 11:49

## 2026-12-01 — fix: dcn oracle compares the DCN input with the ESM event, slice f1b (P-2026-12-01-1451)
**Prompt**: `claude_2026-12-01_1451_prompt_dcn_oracle_f1b.md`: the mutation bench (P-2026-12-01-1040) found every event-rewiring mutant survives; the bridge maps each DCN input to its ESM event, per configuration and per input the candidates map one to one, a mismatch is an `event` divergence.
**Files touched**: `f8f0c9a50` — `frontend/src/model/dcn/dcnOracle.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`; this commit — `docs/log-inbox/dcn.md`
**Outcome**: ✅ completed
**Corregge**: 2026-12-01 09:26
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Mapping read off the ESM net triggers of the transitions whose dcnEntry the input presses; no event, ε or two are bridge defects. vitest dcn 282/282 (+5), typecheck 0. Bench: per-input check commented out, rewire test dies (1/18). Drone probe unchanged: walks 53601 steps 0 div; reduced BFS 142974 states exhausted 0 div, held, certified, bridge 0 defects. BFS 340 s vs 255 s before. Causa (c): f1 paired steps by dcnEntry only.
**Prompt document name**: 2026-12-01 14:51

## 2026-12-01 — merge: dcn-oracle-f1b into alfonso-frontend-jjtl (P-2026-12-01-1538)
**Prompt**: `claude_2026-12-01_1538_prompt_merge_dcn-oracle-f1b.md`: `dcn-oracle-f1b` at `975441b70` into `alfonso-frontend-jjtl`, `--no-ff` of the explicit sha, merge base `5c2d03f06`, branch commits of P-2026-12-01-1451 (fix `f8f0c9a50`, log `3dbf5a92b`, Status flip `975441b70`).
**Files touched**: merge `3fb11c8b5`: `frontend/src/model/dcn/dcnOracle.ts`, `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`, `docs/log-inbox/dcn.md` (branch entry), the Status flip of the 1451 prompt; this commit: this entry and the Status flip of the 1538 prompt.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no. Gates on `3fb11c8b5`: typecheck 0 errors, typecheck:scripts exit 0, vitest 17298 passed + 3 skipped (trunk 17293 + 5 new) with the 3 known files red at import, hook tests 990/990, build exit 0, check:agents, check:scripts and check:addonly green; zero conflicts, no union, 5 probes once each.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat on 3001 (200, no UI change), unattended; Alfonso in the morning digest.
**Notes**: Partial: check:docs 3/5, B (42 entries) and D (47/40) red, identical line for line to the gate of 7f1c43b41, none from this branch. Vitest: 3 Chromium files (irCollapsedRender, irSelectionRing, irOmitSelfEdit) red on an afterAll browser.close timeout at load avg 95; alone with dcnOracle, 4 files 44 tests pass. P-2026-12-01-1518, an earlier prompt of this merge, stays da eseguire.
**Prompt document name**: 2026-12-01 15:38
