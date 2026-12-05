# log-inbox — lane «hw-notation»

Entries written by the hw-notation lane on its own branch (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---


## 2026-12-04 — discovery: Transaction-Level Modeling between Brief and SyncRTL, lane L3
**Prompt**: P-2026-12-04-1906, discovery read-only: TLM vocabulary as an OL-Core profile, arb3_rr and rv_pf4 measured as TLM models, split of Brief2SyncRTL.jjtl, checks of R-HWF-2 per link, plan for L4 and L5
**Files touched**: docs/discovery/discovery_2026-12-04_tlm.md (f3427473c, 2c69566ca, 75818f408); docs/discovery/harness/probe_2026-12-04_tlm_q2_cases.test.ts and .out.txt, probe_2026-12-04_tlm_q4_refinement.test.ts and .out.txt (f3427473c); docs/log-inbox/hw-notation.md
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: TLM = OL-Core interleave plus profile plus arrays and origin; nuXmv verdicts on TLM equal SyncRTL for arb3_rr and arb3_fixed; policy is functional, not microarchitecture; arb3_rr refinement 24 of 24, control 18 of 24. Resumed after a context ceiling: five questions in three commits. Untracked docs/discovery/harness/node_modules/ (vitest cache) not committed.
**Prompt document name**: 2026-12-04 19:06

## 2026-12-04 — discovery: SyncRTL in Jjodel, prototype chain measured on the trunk
**Prompt**: P-2026-12-04-1748, discovery read-only: does the micron-proto SyncRTL chain (Ecore, generator, XMI, Brief2SyncRTL.jjtl) run on the trunk, SV lint, packaging as an example, textual notation, Phase 2 plan
**Files touched**: docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md (680aac822, 666e11bd8, faf358422, 3861707de); docs/discovery/harness/probe_2026-12-04_syncrtl_q1_import_generate.test.ts and .out.txt (680aac822); ..._q3_save_reload.test.ts and .out.txt (666e11bd8); ..._q4_textual.test.ts and .out.txt (faf358422); ..._q5_jjtl.test.ts and .out.txt (3861707de); docs/log-inbox/hw-notation.md
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: All six questions answered: 20 of 20 files byte-identical, Verilator clean bar SYNCASYNCNET, generator survives save and clone, textual round trip lossy, Brief2SyncRTL 21 of 21 Briefs. Partial because broken Homebrew python3 (pyexpat) made one kxmi.py run write micron-proto/tools/kernel/__pycache__/build_ecore.cpython-314.pyc, a write the prompt forbade (report section 9); one q5 run at load 105. 10 files, all in declared scope.
**Prompt document name**: 2026-12-04 17:48

## 2026-12-04 — docs: merge syncrtl-in-jjodel into alfonso-frontend-jjtl
**Prompt**: P-2026-12-04-1900, direct merge of the SyncRTL discovery branch (report and probes)
**Files touched**: docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md, docs/discovery/harness/probe_2026-12-04_syncrtl_* (merge 925541402)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Gate vitest red on two dcnToEsm.test.ts timeouts at high load (one already red before the merge); the file passes 26/26 alone. Closed by the chat since lane-run go refuses a blocked merge. P-2026-12-04-1850 superseded by this merge.
**Prompt document name**: 2026-12-04 19:00

## 2026-12-04 — docs: merge tlm-discovery into alfonso-frontend-jjtl
**Prompt**: P-2026-12-04-1954, direct merge of the TLM discovery branch (report and probes, P-2026-12-04-1906)
**Files touched**: docs/discovery/discovery_2026-12-04_tlm.md, docs/discovery/harness/probe_2026-12-04_tlm_* (merge fe4f00c1f)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Merge blocked by gates red before it too: vitest (dataManagerPicker, two dcnToEsm timeouts), check:docs B and D on another chat's entry in docs/claude-code-log.md. Closed by the chat. Questions A to F of the report wait for Alfonso.
**Prompt document name**: 2026-12-04 19:54

## 2026-12-04 — feat: SyncRTL to SystemVerilog gallery example
**Prompt**: P-2026-12-04-1905, lane L1: SyncRTL sources, build script, hand-written viewpoint, oracle test, size against R-HWF-4, probe with crops
**Files touched**: frontend/public/examples/syncrtl/* and frontend/scripts/examples/build-syncrtl-example.ts (a18c4f218); discovery_2026-12-04_syncrtl_example.md (f58fcfcb1); build-gallery.ts, snap-gallery.ts, syncrtl.test.ts, gallery.test.ts, gallery/syncrtl-sv/1.jjodel and 1.preview.png, public catalog.json (dea65c183); docs/library/catalog.json (2858fc905); scripts/probe/syncrtl-example.ts (b5b772d08)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Size: syncrtl-sv@1 298884 bytes (budget 300000, noise about 600 between runs); preview PNG 322505, after review 1100x972 and 147547 (825256809). Two Port views gave 301731 and 301159: merged into one (an empty expression label draws nothing). arb3_rr not added. Oracle 8 of 8 files byte-identical; probe 12 PASS, 0 errors. Over five files; gallery.test.ts accepted by the chat. typecheck:scripts does not reach scripts/probe or library. One build ran at load 54, above 40.
**Prompt document name**: 2026-12-04 19:05

**Ticket** (P-2026-12-04-1905): on the canvas an empty Conj prints `and()` (mutex, priority of arb3) and a single-operand Conj prints its operand alone, where the generator's .rtl prints `and(req_cpu)`. The expression binding's choice, canvas only; the four generated files are byte-identical to the expected ones.

## 2026-12-04 — feat: merge syncrtl-example into alfonso-frontend-jjtl
**Prompt**: P-2026-12-04-2039, direct merge of the SyncRTL gallery example (P-2026-12-04-1905)
**Files touched**: frontend/public/examples/syncrtl/, frontend/public/library/gallery/syncrtl-sv/, catalog row, build and snapshot scripts, gallery test, oracle test, probe (merge ae223b3d2)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (chat C-2026-12-04-0035: gallery card, arb3 canvas, preview)
**Notes**: Merge blocked only by gates red before it: vitest dataManagerPicker plus a dcnToEsm timeout under load, check:docs B and D on another chat's entry. Closed by the chat. Entry 298884 bytes within R-HWF-4; arb3_rr left out for size.
**Prompt document name**: 2026-12-04 20:39

## 2026-12-05 — feat: Brief to TLM, lane L4
**Prompt**: P-2026-12-05-0006, lane L4: TLM.ecore, Brief.ecore copy, template-free library slots, Brief2TLM.jjtl, bridge fromTlm.ts and its test, gates on the 21 kernel Briefs
**Files touched**: discovery_2026-12-05_brief2tlm.md (1c12efcad); tlm/TLM.ecore, tlm/Brief.ecore, tlm/fixtures/ 21 Brief XMI and expected verdicts (a8620fdc0); tlm/library-tlm.xmi (00eff142e); tlm/Brief2TLM.jjtl, TLM.ecore edit, fixtures/nuxmv-oracle.json, objectLayer/fromTlm.ts, __tests__/fromTlm.test.ts (9417a3896)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Over five files, all named by the prompt. TLM.ecore: Input renamed EnvInput, Decode.input renamed inputName, since input and to are JjTL keywords. Arbiter verdicts equal micron-proto on 5 of 5. Cores: decode on every pick, !halted holds on 9 (20 to 49 s); 7 over 60 s recorded as skipped: core_mc, rv_mc8, rv_mc32, rv_mc32_p1, rv_pf8, rv_pf32, rv_pf32_p1. Library slots as XMI. One build ran at load 65.
**Prompt document name**: 2026-12-05 00:06

## 2026-12-05 — feat: merge brief2tlm into alfonso-frontend-jjtl
**Prompt**: P-2026-12-05-0112, merge of brief2tlm at eb6ef6606 (Brief to TLM, lane L4, P-2026-12-05-0006) into the trunk, --no-ff of the explicit sha
**Files touched**: merge b328a9b4c (35 files of the branch: tlm/ metamodels, fixtures and library, Brief2TLM.jjtl, objectLayer/fromTlm.ts and its test, discovery, log entry, prompt Status); no union resolution
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (chat: 21 kernel Briefs, 5 arbiter verdicts equal micron-proto, fromTlm 6/6)
**Notes**: Zero conflicts, probes once each. Gates on b328a9b4c: typecheck, check:addonly, agents, scripts PASS; check:docs 2/5 red on the trunk before it (B, D, E). The led-dynamic-class merge (c7a9b2ce4) landed during the vitest run: vitest, hooks, build measured on c7a9b2ce4: 3 reds of the trunk (dataManagerPicker, 2 dcnToEsm timeouts), hooks 990, build exit 0.
**Prompt document name**: 2026-12-05 01:12

## 2026-12-05 — feat: TLM to SyncRTL with refinement observers, lane L5
**Prompt**: P-2026-12-05-0302 and its continuation P-2026-12-05-0532: TLM2SyncRTL.jjtl (design part), TLM obligations, refinement observers (tlmObservers.ts) whose nuXmv verdicts must equal Brief2SyncRTL's patterns on the 21 kernel Briefs; chat answers 03:15 (option A) and 05:47 (A: sh_val independent of the register count; B: no generated observers under public/)
**Files touched**: TLM.ecore, Brief2TLM.jjtl (65d2fe63b); tlm/TLM2SyncRTL.jjtl, tlm/fixtures/*, objectLayer/tlmObservers.ts, objectLayer/__tests__/tlm2syncrtl.{harness.ts,design.test.ts,refinement.test.ts} (403e82bb1, 114ddf54a, d41bd4753, 9585cbe13, 7452761d9); tlm/refinement/ removed (2a510782d); docs/discovery/discovery_2026-12-05_tlm2syncrtl.md (6ad2a54b2 and this commit); docs/log-inbox/hw-notation.md
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Design 21/21. Arbiters 5/5 equal, rr-over-fixed control fails refines_grant_*. Cores 16/16 recorded: 23 reqs equal, 30 skipped over 60 s. Gates green (check:docs: see discovery §6). 9585cbe13 says rv_*32 not run but holds their reference verdicts. An orphan run of 0302 overlapped a check run at 05:32; 2a510782d took this lane's staged deletions; the 0720 session started while this one was alive and waited.
**Prompt document name**: 2026-12-05 03:02

## 2026-12-05 — chore: L5 second continuation, verification of the 0532 closure
**Prompt**: P-2026-12-05-0720: commit the uncommitted A+B diff of 0532, record the remaining cores (rv_*32), gates, closure covering the three sessions
**Files touched**: docs/log-inbox/hw-notation.md; docs/prompts/claude_2026-12-05_0720_prompt_tlm2syncrtl_continued2.md (Status)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: The 0532 session was still alive past its limit and did COSA 1-4 itself (7452761d9, f501a19d3); this session waited for it (P13), then verified on f501a19d3: refinement test 22/22 check-only, vitest objectLayer 239/239, typecheck, build, check:scripts, check:addonly exit 0; check:docs B, D red on the trunk log and dcn inbox only. The lane-run starter's bare git commit (2a510782d) took 0532's staged refinement/ removal.
**Prompt document name**: 2026-12-05 07:20

## 2026-12-05 — feat: merge tlm2syncrtl into alfonso-frontend-jjtl
**Prompt**: P-2026-12-05-0742, direct merge of lane L5, TLM to SyncRTL and refinement (P-2026-12-05-0302, 0532, 0720)
**Files touched**: frontend/public/examples/syncrtl/tlm/ (TLM2SyncRTL.jjtl, TLM.ecore obligations, Brief2TLM.jjtl, oracle), frontend/src/model/objectLayer/ (translator, observers, tests), docs (merge 3197571cb)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Blocked only by reds predating the merge: vitest dataManagerPicker and the intermittent dcnToEsm timeout, check:docs B and D. Closed by the chat. 21 Briefs composed, 5 arbiters equal, 16 cores 23 equal 30 skipped, refinement/ 0 bytes.
**Prompt document name**: 2026-12-05 07:42
