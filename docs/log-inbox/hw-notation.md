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
