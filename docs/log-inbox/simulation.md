# log-inbox — lane «simulation»

Entries written by the simulation lane on `simulation-engine` (slice 0), moved here verbatim from
the three log-entry commits that were not cherry-picked (`22a593315`, `960de31d8`, `baf7b2b8a`,
reachable from the tag `archive/simulation-engine-2026-09-14`). Whoever closes the batch moves them
into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this file
(P9, P-2026-09-19-1740 addendum item 2).

---


## 2026-12-05 — feat: the profile Operational semantics, shape opsem
**Prompt**: P-2026-12-05-0229: a fourth profile shape `opsem` with the system profile «Operational semantics», zero roles, a fourth card in «Simulation roles» with «Edit semantics…» dispatching `jjodel:open-semantics`, Reset refused until `startOlRun`, provisional R-SIM-152.
**Files touched**: `13df81760` docs/discovery/discovery_2026-12-05_opsem_profile.md; `28aa5136d` simProfiles.ts, profileCodec.ts, SimRolesModal.tsx/.scss, simBridge.ts, SimulationPanel.tsx, events/registry.ts, viewpointDerivation.ts, notations.ts, simProfiles.test.ts, simBridge.test.ts, simLabels.test.ts, three crops `docs/discovery/crops/opsem_profile_*.png`; `701c7c1ec` docs/decisions.md (R-SIM-152)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Outside DOVE, accepted by the chat: events/registry.ts, viewpointDerivation.ts, notations.ts, SimulationPanel.tsx (the panel showed the missing-roles line, so Reset was never reachable; it now shows the refusal reason). Probe port 3086 ALL GREEN. Gates: typecheck 0, build 0, vitest 72 files / 2363 tests. The modal badge reads «Checkable» for a zero-role profile. Owner rule suspended by Alfonso 02:07.
**Prompt document name**: 2026-12-05 02:29

## 2026-12-05 — feat: run an operational-semantics language in the panel
**Prompt**: P-2026-12-05-0426 (lane L2): with the profile «Operational semantics», Reset compiles the semantics and starts an OL nucleus run; At chip, Watch of the variables, OlRunText registry, «Initial values» under Ask and seeded draws under Random; tests, probe crops, provisional R-SIM row.
**Files touched**: `4e216ee55` docs/discovery/discovery_2026-12-05_opsem_panel.md; `ece5bc5b0` simBridge.ts, simOlRuns.ts (new), SimulationPanel.tsx, SimInputDialog.tsx, simOlRun.test.ts (new), simBridge.test.ts; `14715b436` docs/decisions.md (R-SIM-153), four crops `docs/discovery/crops/opsem_panel_*.png`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Six code files, listed in the Phase 1 report §7; simBridge.test.ts outside DOVE (refusal text pinned by R-SIM-152, change accepted in chat). Gates: typecheck 0, build 0, vitest 87 files / 2346 tests, check:codegen-lazy green. Mutation bench: 6 mutants, all killed. Probe port 3147 ALL GREEN, 0 page errors: gcd Terminated at step 7, a = b = 4, At «done».
**Prompt document name**: 2026-12-05 04:26

## 2026-12-05 — feat: nuXmv counterexamples as scenarios, pure part (D4)
**Prompt**: P-2026-12-05-0450: port `parseTrace`/`stepsOf` into a pure `counterexample.ts`, `exportOlSmv` with the OL-name header, optional `initial` and `loop` on `ScenarioRecord`, route `smvOracle.test.ts` and `smv-nuxmv.mjs` through the port; no UI (lane L2 owns it); provisional R-SIM row.
**Files touched**: `f7ca42c12` docs/discovery/discovery_2026-12-05_opsem_counterexample.md; `295401f65` counterexample.ts, olSmvExport.ts, counterexample.test.ts, fixtures/counterexample/gcd_free.cex.txt, scenarioCodec.ts, scenarioCodec.d4.test.ts, smvOracle.test.ts, scripts/oracle/smv-nuxmv.mjs, frontend/package.json; `d78f47109` docs/decisions.md (R-SIM-154)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Outside DOVE: frontend/package.json (`oracle:smv` gains `--experimental-strip-types`, needed on Node 23.3.0, measured ERR_UNKNOWN_FILE_EXTENSION without it); 9 code files, above Rule 19's five, listed in Phase 1. `oracle:smv` regenerates smv-oracle.json byte-identical. Gates: typecheck 0, build 0, vitest 88 files / 2354 tests, check:scripts 0. Mutation bench 14/14 killed. R-SIM-153 left to L2.
**Prompt document name**: 2026-12-05 04:50

## 2026-12-05 — ticket: three more nuXmv trace parsers not routed through counterexample.ts
**Ticket**: `tiny.oracle.test.ts:270` and the `fromDcnRun{,.pipe,.bench}.oracle.test.ts` copies keep their own `parseTrace`; P-2026-12-05-0450 routed only `smvOracle.test.ts` and `smv-nuxmv.mjs` through `parseSmvTrace`. Route them in a lane of their own, with a byte-identical oracle regeneration as the bench.
**Priority**: low
**Found in**: P-2026-12-05-0450
**Detail**: docs/discovery/discovery_2026-12-05_opsem_counterexample.md

## 2026-12-05 — feat: an OL run on the text and the canvas
**Prompt**: P-2026-12-05-0522 (lane L5): while a model has an OL run, its Text tab shows it read-only (current statement line and arrow, `= value` after each declaration, emphasized when the shown step wrote it), following slider and step back; the canvas node of the current statement gets a ring; the Text tab opens beside the canvas for `jjodel:open-semantics` and for a run.
**Files touched**: `44280a24c` docs/discovery/discovery_2026-12-05_opsem_text_run.md; `fbe730a7d` merge of trunk ae79599ec (P-2026-12-05-0343); `f84869ac3` TextualTab.tsx, TextualTab.scss, openTextualTab.tsx, simRunState.ts, simOlRuns.ts, SimNodeRunState.tsx, simNodeRunState.scss, SimulationPanel.tsx, simOlRun.test.ts, simRunText.test.ts (new), openTextualTab.test.ts; `7d1d3a5e3` docs/discovery/crops/opsem_text_run_{reset,mid,terminated}.png
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: 11 code files (above five, listed in the Phase 1 report §7); SimulationPanel.tsx outside DOVE (5 lines, accepted in chat); the trunk merge of the 0343 Depends. Bench 12/12 mutants killed. Gates: typecheck 0, build 0, vitest 77 files / 2491 passed, check:codegen-lazy green. Probe port 3149, Tiny gcd, all green; gcd's canvas has no statement nodes, so the ring is not seen there (report R5).
**Prompt document name**: 2026-12-05 05:22

## 2026-12-05 — merge: sim-opsem-text takes alfonso-frontend-jjtl
**Prompt**: P-2026-12-05-0552: merge the trunk at 8392cbdf6 into sim-opsem-text, one --no-ff merge commit (RC-14), union of the conflicting log inbox, gates on the merge commit; resumed in chat with a test-only fix in the same lane and no visual hard-stop.
**Files touched**: `970756a49` merge (docs/log-inbox/simulation.md resolved by union, trunk first); `8db5ec9b7` frontend/src/components/editor-v2/viewpoint/ir/__tests__/irActivityRender.test.ts; this commit: the prompt's Status, this entry
**Outcome**: ✅ completed
**Corregge**: 2026-12-05 05:22
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: f84869ac3 made SimNodeRunState call isSimOlCurrent; the simRunState mock in irActivityRender.test.ts lacked it (4 red, found by the full vitest of the merge; L5 ran 77 files). Fix in the test, asked in chat. Gates: typecheck 0, typecheck:scripts 0, vitest 700 files / 17741, 3 red as the trunk tip (dataManagerPicker, dcnToEsm x2 timeouts), hooks 990, build 0, check:scripts and check:addonly PASS. check:docs 3/5: B and D inherited from the trunk (claude-code-log.md unchanged since the base).
**Prompt document name**: 2026-12-05 05:52

## 2026-12-05 — feat: D4 in the panel, export to nuXmv and load counterexamples
**Prompt**: P-2026-12-05-0615 (lane L6b): M1 face menu of an OL run, «Export to nuXmv…» (`<model>.smv` from olSmvExport) and «Load counterexample…» (dialog, counterexample.ts against the live run, saved as a scenario); replay hands `initial` to the Reset chooser; `loop` marked on the timeline. Resumed after a context ceiling.
**Files touched**: `e57fa90cf` docs/discovery/discovery_2026-12-05_opsem_d4_panel.md; `5d7bf57ac` sim/ SimCounterexampleDialog.tsx, SimCounterexampleDialog.scss, SimulationPanel.tsx, SimTimeline.tsx, SimInspector.tsx, simBridge.ts, simScenarios.ts, simulation-panel.scss, __tests__/simCounterexample.test.ts; this commit: docs/discovery/crops/opsem_d4_panel_{menu,load,loop}.png, the prompt's Status, this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: 9 code files, above five (listed in the Phase 1 report §5); SimInspector.tsx and simulation-panel.scss outside DOVE, accepted in chat. Bench 7/7 killed. Gates: typecheck 0, build 0, vitest 86 files / 2309. Probe port 3157 ALL GREEN; fixture names renamed through the exported .smv (test ids vs Pointer ids). Commit subject reads `, D4 (P-…)`: the hook refused the prompt's 88-char form.
**Prompt document name**: 2026-12-05 06:15

**Ticket** (seen in the loop crop, not D4's): the inspector shows the OL pc as the raw literal `s_Pointer…__USER__191`; the floating «Code» button covers the inspector's Scenarios rows; at 1600 px the Text tab beside the canvas clips the sim panel header (expand, collapse and `⋮` hidden).

## 2026-12-05 — ticket: Inspector shows the raw `s_…` pc name instead of the statement label
**Ticket**: Simulation inspector, operational-semantics run: the program counter shows the raw OL position name (`s_<id>`) instead of the statement label the «At» chip uses (kind and index, e.g. `while #1`, or `done`). Noted by lane L6b (P-2026-12-05-0615), docs/sessioni/sessione_2026-12-05_opsem.md question 10.
**Priority**: medium
**Found in**: P-2026-12-05-1500

## 2026-12-05 — ticket: The Code button covers Scenarios in the simulation panel
**Ticket**: Simulation panel: the floating «Code» button covers the inspector's Scenarios rows, so they are partly hidden and hard to click. Noted by lane L6b (P-2026-12-05-0615) in the loop crop, docs/sessioni/sessione_2026-12-05_opsem.md question 10.
**Priority**: medium
**Found in**: P-2026-12-05-1500

## 2026-12-05 — ticket: Simulation panel header clipped at 1600 px when the Text tab is beside it
**Ticket**: Simulation panel: at a 1600 px wide window, with the Text tab opened beside the canvas, the panel header is clipped. Noted by lane L6b (P-2026-12-05-0615), docs/sessioni/sessione_2026-12-05_opsem.md question 10.
**Priority**: medium
**Found in**: P-2026-12-05-1500

## 2026-12-06 — fix: name the unsaved semantics draft at Reset, no stale refusal, Edit semantics closes
**Prompt**: P-2026-12-06-0002: fixes 1-3 of discovery_2026-12-05_opsem_semantics_save.md §7: a registry of dirty Semantics drafts read by the Reset refusal, the Ask path clears the run error, «Edit semantics…» applies then closes the modal.
**Files touched**: `614e713c4` semanticsDrafts.test.ts (new), simOlRun.test.ts; `2744e1efe` semanticsDrafts.ts (new), simBridge.ts, SimulationPanel.tsx, SimRolesModal.tsx, codegen/textual/ui/TextualTab.tsx
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Seven files, all in the prompt's DOVE; above five, rule 19's pause not taken. Registry in sim/, not codegen/, so the panel loads no generator module (check:codegen-lazy green). Fix 2 untested in node: SimulationPanel does not import (monaco, window). Bench 6/6 killed. Gates: typecheck 0, build 0, vitest 2 expected reds, addonly green. Probe 3012 ALL GREEN, 0 page errors; crops in ~/.jjodel-lanes/P-2026-12-06-0002/, Alfonso's visual check pending.
**Prompt document name**: 2026-12-06 00:02

## 2026-12-06 — test: route the remaining oracle tests through parseSmvTrace
**Prompt**: P-2026-12-06-2337: the ticket of P-2026-12-05-0450. `tiny.oracle.test.ts` and the three `fromDcnRun*.oracle.test.ts` kept a private `parseTrace`; route them through the shared `parseSmvTrace`, delete the copies that become unused, byte-identical oracle regeneration as the bench.
**Files touched**: `503401110` tiny.oracle.test.ts, fromDcnRun.oracle.test.ts, fromDcnRun.pipe.oracle.test.ts, fromDcnRun.bench.oracle.test.ts (8 insertions, 118 deletions)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Closes the ticket of P-2026-12-05-0450. `tiny2.oracle.test.ts` had no copy. Bench: nuXmv regenerated the four oracle JSONs before and after; identical but for `seconds`; fixtures restored to committed. Gates: typecheck 0; touched tests 42 passed; full suite 2 reds: NAV2 mock (dataManagerPicker) and a 15s timeout in dcnToEsm under load, green alone (26/26).
**Prompt document name**: 2026-12-06 23:37

## 2026-12-06 — feat: project save stores Semantics drafts, closing the Text tab or the page asks
**Prompt**: P-2026-12-06-2335: fix 4 of discovery_2026-12-05_opsem_semantics_save.md §7: Cmd+S and File > Save store an unsaved Semantics draft first, lint errors named in the save toast; closing a Text tab with a draft asks Save, Discard, Cancel; the page unload asks.
**Files touched**: `ce2f8e8cd` discovery report; `76e1a188b` semanticsDrafts.test.ts, tabCloseGuards.test.ts (new), saveProject.test.ts; `359df95d3` semanticsDrafts.ts, tabCloseGuards.ts (new), MyRcDock.tsx, saveProject.tsx, projects.ts, codegen/textual/ui/TextualTab.tsx
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Six code files, above five, all in report §4 and accepted at the GO; MyRcDock.tsx and projects.ts outside the front. Red first (12 tests), bench 2/2 killed. TextualTab and MyRcDock wiring untested in node (window), covered by the probe: 3015 ALL GREEN, 0 page errors, crops in ~/.jjodel-lanes/P-2026-12-06-2335/. Gates: typecheck 0, build 0, codegen-lazy and addonly green, vitest NAV2 mock plus 2 dcnToEsm timeouts under load, green alone on base and tree.
**Prompt document name**: 2026-12-06 23:35

## 2026-12-06 — ticket: Close Project and Cmd+W drop an unsaved Semantics draft without asking
**Ticket**: With only a Semantics draft unsaved (U.isProjectModified false), Close Project and Cmd+W close the project at once and the draft is lost: `isProjectModified()` in Navbar.tsx does not read `hasAnySemanticsDraft()` (semanticsDrafts.ts). Save & Exit already stores it (P-2026-12-06-2335). Left out of scope by the chat's GO, answer 3.
**Priority**: medium
**Found in**: P-2026-12-06-2335
**Detail**: docs/discovery/discovery_2026-12-06_semantics_project_save.md

## 2026-12-07 — feat: property core, per-property verdicts, local nuXmv bridge
**Prompt**: P-2026-12-06-2350, lane L-A of discovery_2026-12-06_run_debug_verify.md §5: LTL/CTL property syntax (`opsemProps.ts`), per-property verdict reading (`olVerify.ts`, fixes report §0.3), kinds ltl/ctl in `runWatches` (`watchCodec.ts`), a local Node bridge to nuXmv on 127.0.0.1 with fake-binary test, script `nuxmv:bridge`.
**Files touched**: `2e460e0cf` opsemProps.ts + test, olVerify.ts + test + 3 fixtures (gcd2, gcd2_free, overflow .out), watchCodec.ts + test, tools/nuxmv-bridge/bridge.mjs + test/bridge.test.mjs, frontend/package.json (12 files, 1565+/11-)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 12 files, all listed (Rule 19 accepted). Live via bridge, nuXmv 2.2.0, exit 0: gcd, gcd2 `F (pc=done & a=b)` true, reach b=0 in loop unreachable; free variants F false, reach reachable; overflow !halted false, each property keeps its own trace (§0.3). WatchKind not widened: ltl/ctl as PropertyKind. Port 7471. Bench 7/7 killed (commit msg). Gates: typecheck 0, build 0, vitest 1 red (NAV2 mock), bridge 11/11, codegen-lazy, addonly green.
**Prompt document name**: 2026-12-06 23:50

## 2026-12-07 — fix: inspector pc as the At label, Code pill clear of cards, panel over the palette when narrow
**Prompt**: P-2026-12-06-2336: the three L6b tickets of this inbox (2026-12-05, «Noted by lane L6b»): the inspector's pc as the «At» chip label, the «Code» button off the Scenarios rows, the panel header fitting down to 1280 px.
**Files touched**: `7fab40881` sim/simOlRuns.ts, sim/SimInspector.tsx, sim/__tests__/simOlRun.test.ts, EditorV2.tsx; `2dee92da7` EditorV2.tsx; `59fe5024f` sim/SimulationPanel.tsx, sim/simulation-panel.scss, sim/simPanelPlace.ts (new), sim/__tests__/simPanelPlace.test.ts (new), EditorV2.tsx
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Closes the three L6b tickets of 2026-12-05 above. Findings: the panel sits in the dock's stacking context and cannot rise over the rail, hence option (d), over the palette. Eight files with EditorV2.tsx, accepted by the chat. Benches 3/3 and 5/5 killed. Gates: typecheck 0, build 0, vitest NAV2 mock + dcnToEsm timeout (26/26 alone), addonly green, check:docs B/E red, others' entries. Probe 3016 ALL GREEN; visual check passed (chat, RC-23).
**Prompt document name**: 2026-12-06 23:36

## 2026-12-07 — ticket: Simulation cards under the rail on a narrow canvas
**Ticket**: With the run inspector or the I/O board open at a 1600 or 1280 px window (Text tab beside the canvas), the card at `left: 584px` and the «Code» pill beside it fall under the Properties+Tree rail, unseen and unreachable; the panel itself moves over the palette (P-2026-12-06-2336, item 3), the cards do not. Second limit of the same fit: a rail widened by hand keeps its persisted width at any window (560 px at 1280 leaves 71 px of canvas), and there no layout fits the panel's header buttons.
**Priority**: medium
**Found in**: P-2026-12-06-2336
**Detail**: ~/.jjodel-lanes/P-2026-12-06-2336/full-1280.png

## 2026-12-07 — feat: Run, Debug, Verify in the simulation panel
**Prompt**: P-2026-12-07-0030, lane L-B of the run/debug/verify report §5: Run | Debug | Verify for opsem models, Q5-Q7 as recommended, live probe on 3017 with the nuXmv bridge.
**Files touched**: `a89fa641d` sim/SimulationPanel.tsx, sim/simBridge.ts, sim/nuxmvClient.ts (new), sim/SimVerifyList.tsx (new), sim/SimVerifyList.scss (new), sim/SimWatchesModal.tsx, sim/simulation-panel.scss, sim/__tests__/simRunDebugVerify.test.ts (new), events/registry.ts; `75861f38a` sim/SimulationPanel.tsx, sim/simulation-panel.scss; docs/decisions.md (R-SIM-156)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Nine code files, the prompt's list accepted in advance (Rule 19). Bench 14/14 killed. Probe ALL GREEN: gcd2 Run to a = b = 4 at step 9; breakpoint on the If stops Play at step 1; F (done and a == b) holds on gcd2, fails on gcd2_free and opens in Debug; reach b == 0 at the If unreachable. The probe found the switch truncated at 2400 with a live run and at 1280 (clamped 238 px): fixed in 75861f38a. Vitest red: NAV2 dataManagerPicker only. Two sessions (ceiling).
**Prompt document name**: 2026-12-07 00:30

**Ticket** (P-2026-12-07-0030, low): the Verify reach list labels statements by raw M1 id («If Pointer1796…») and the «Unreachable» line quotes `at("Pointer…")`; the At chip's `if #1` wording would read better. Crop `~/.jjodel-lanes/P-2026-12-07-0030/crop-reach-unreachable.png`.

## 2026-12-07 — feat: breakpoints and reach queries in the Text tab, statements labelled as the At chip
**Prompt**: P-2026-12-07-0045: lane L-C of discovery_2026-12-06_run_debug_verify.md §5 (gutter breakpoints through `watchesPatch`, «Can this be reached when…?» dispatching `SIM_REACH_QUERY`, pure `textDebug.ts`) plus the label ticket of P-2026-12-07-0030; two fixes after the chat's visual check (run marks off by one declaration after a refused edit, reach select too narrow).
**Files touched**: `3deaac15c` codegen/textual/ui/TextualTab.tsx, TextualTab.scss, textDebug.ts (new), __tests__/textDebug.test.ts (new), sim/SimulationPanel.tsx, sim/simOlRuns.ts, sim/__tests__/simRunDebugVerify.test.ts; `bb20b62ff` TextualTab.tsx, textDebug.ts, textDebug.test.ts, sim/SimVerifyList.scss
**Outcome**: ✅ completed
**Corregge**: the ticket of P-2026-12-07-0030 (Verify reach list and «Unreachable» line showed raw ids); they now read `if #1`, `while #1`
**Causa**: the off-by-one value hints came from spans re-derived from an edit match the model never took (a refused reorder), not from the form 2 spans
**Regressions**: no
**Out-of-scope changes**: yes (SimulationPanel.tsx, simOlRuns.ts, simRunDebugVerify.test.ts, SimVerifyList.scss; nine code files, Rule 19, accepted by the chat)
**Layer Impact Report**: not-required
**Smoke visivo**: passato (chat, RC-23)
**Notes**: Bench 9/9 and 2/2 mutations killed; the agree() repaint and run spans in the painters are covered by the probe only (TextualTab does not mount in the bench). Probe on 3018 ALL GREEN: breakpoint dot on the if line, Debug stops at if #1 with the line lit, reach `b == 0` at if #1 unreachable, hints b = 8, even = false, a = 12 on their own declarations, reach select shows while #1 whole. Vitest: one red, the expected NAV2 mock. Closure commit written by the chat after the lane's context ceiling.
**Prompt document name**: 2026-12-07 00:45

## 2026-12-07 — ticket: the Text tab derives spans from an edit match it has not applied
**Ticket**: The matcher pairs a reordered declaration by similarity (a rename to confirm) and re-derives spans from that unconfirmed match before the decision (`TextualTab.tsx`, readEdit about line 1922). Run marks now read only the agreed spans, so runs are safe; other span readers on a pending text can still point one declaration off.
**Priority**: low
**Found in**: P-2026-12-07-0045

