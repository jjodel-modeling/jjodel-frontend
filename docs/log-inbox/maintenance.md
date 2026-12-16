# log-inbox — lane «maintenance»

Entries written by the maintenance lane on its own branch (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-13 — fix: inheritance trees as fixed lane occupants (P-2026-12-13-1345)
**Prompt**: `claude_2026-12-13_1345_prompt_tree_corridor_overlaps.md`, Phase 2 on the chat GO (C-2026-12-10-1316, 14:58): run8split, real tree geometry as fixed lane occupants, phantom grouped-inheritance polylines dropped, approach floor 8 beside a tree, rungs skipping fixed occupants
**Files touched**: `e5e645da2`: `frontend/src/components/editor-v2/utils/edgeLanes.ts`, `utils/edgeUtils.ts`, `EditorV2.tsx`, new `utils/__tests__/overlapAudit.ts`, `treeCorridorScenes.ts`, `treeCorridorOverlaps.test.ts`; Phase 1 report `596356000`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Every earlier scene of the audit not worse on any count, grids byte-identical; existing editor-v2 tests green except dataManagerPicker.test.ts, red on the untouched tip 596356000 too
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile in lane: on-screen check of the Tiny metamodel on the trunk after merge (RC-17)
**Notes**: Audit over all scenes: nearT 20 to 8, colT 4 (pre-existing branch pairs), col 325, anchor 0; tinyExpr nearT 0, tinyStmt 1 (then 2.3 px from the bar, band limit), tiny 0, tiny col 1 (expected 5 from the prototype: split gated on a tree segment in the corridor). tiny near 3 to 6, xT 23 to 27. Mutation bench: 4 of 4 killed. Hypothesis (b) still waits for a DOM read.
**Prompt document name**: 2026-12-13 13:45


## 2026-12-10 — fix: node-local side swap for edges crossing near a shared node (P-2026-12-10-2250)
**Prompt**: `claude_2026-12-10_2250_prompt_node_local_crossing_repair.md`, Phase 2 on the chat GO (C-2026-12-10-1316, 23:40): swap-only repair on pass-1 routes in `approachSideSwitch.ts` plus `nodeLocalSwap.test.ts`, limits as measured in Phase 1 (`234152610`).
**Files touched**: `706c85ad3`: `frontend/src/components/editor-v2/utils/approachSideSwitch.ts` (new `nodeLocalSideSwaps`, third distribution in `distributeWithApproachSwitch` only on a swap); `frontend/src/components/editor-v2/utils/__tests__/nodeLocalSwap.test.ts` (new, 11 tests). This entry and the Status of the prompt file, uncommitted (RC-17).
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Petri, ass2, ass3 0 crossings; img1, img2, Automaton, Statemachine, section 11 x-table: edgeHandles equal to the distribution without the swap; grid10 70 -> 63, grid40 1204. vitest `src/components/editor-v2`: 237 files, 5079 passed, 1 failed (`dataManagerPicker.test.ts`, red without the patch too, Phase 1). typecheck exit 0 (0 `error TS`), build exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile in lane: GO by Alfonso 2026-12-11 00:05 before the on-screen check; on-screen check on the trunk after merge (RC-17), Petri 1 px join included; rollback tag `pre-node-local-repair`.
**Notes**: Cost +0.15 ms warm on grid10 (0.33 vs 0.18 ms), none on grid40. Mutation bench: an empty `nodeLocalSideSwaps` kills Petri, ass2, ass3, grid10; dropping the near-node gate is killed by grid10 only. The FSM fixture with raw bottom/top sides (not chooseEdgeSides) swaps at Transition x=140; the section 11 table does not. Evidence: `docs/discovery/discovery_2026-12-10_node_local_repair.md`.
**Prompt document name**: 2026-12-10 22:50

## 2026-12-02 — fix: no long dash in InstanceManagerTab user strings, two timings to perf files (P-2026-12-02-1550)
**Prompt**: `claude_2026-12-02_1550_prompt_minor_leftovers.md`: the long dashes left in the user strings of `InstanceManagerTab.tsx`; the two wall-clock assertions left in the default run moved to their `*.perf.test.ts` siblings (RC-55), counts staying behind, default titles renamed.
**Files touched**: `d54950012`, five files: `frontend/src/components/abstract/tabs/InstanceManagerTab.tsx` :200 `${cell.text} — ${d.reason}` → `${cell.text} (${d.reason})`; :448 «declares no editable feature — «Create» makes …» → «declares no editable feature. «Create» makes …»; :741 «Delete anyway — ${n} reference…» → «Delete anyway: ${n} reference…»; :2442 «Model outline — the containment…» → «Model outline: the containment…»; :2457 «Neighborhood — the graph…» → «Neighborhood: the graph…»; :2769 «…on every instance — check to show it anyway» → «…on every instance. Check to show it anyway»; :2770 «Empty on every instance — check…» → «Empty on every instance. Check…»; :2893 « — derived» / « — read-only» → « (derived)» / « (read-only)»; :2906 «Incoming references — how many…» → «Incoming references: how many…». `frontend/src/codegen/textual/__tests__/tolerant.test.ts` (viii) renamed «…: the print has a tree», `best` helper and `< 50` moved to `tolerant.perf.test.ts`; `languageService.test.ts` describe «measured» → «at scale: objects and symbols», «6,000 objects: every object a symbol», figures and `analysis < 1000` moved to `languageService.perf.test.ts`. This commit: this entry, the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Touched default files alone: 2 files, 126 passed, load 11.32. `test:perf` once: 3 files, 5 passed (3 before), load 17.16. vitest `src/components/abstract/` + `src/codegen/textual/`: 58 files, 1951 passed, 3 skipped, load 34.95. typecheck exit 0 (0 `error TS`), typecheck:scripts exit 0, build exit 0, check:scripts, check:addonly, check:docs exit 0.
**Out-of-scope changes**: no. The JSX text at :448 was missing from the ticket's inventory; it is a user string of the named file, so item 1 covers it.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile, tooltips and labels; no layout change.
**Notes**: Final grep: in code lines of InstanceManagerTab.tsx only the four empty-value glyphs (:171, :387, :401, :2974) keep U+2014; the rest are comments. No `performance.now` left in the two default files; the remaining `toBeLessThan` compare spans and lookup counts. No changed string is persisted or matched elsewhere: `jjform/delete.ts` has its own «Delete anyway - …» label, not this one. Closes the tickets of the 0915 entry (multi-tab.md) and the 0916 entry (harness.md).
**Prompt document name**: 2026-12-02 15:50

## 2026-12-03 — merge: minor-leftovers into alfonso-frontend-jjtl (P-2026-12-02-1625)
**Prompt**: `claude_2026-12-02_1625_prompt_merge_minor-leftovers.md`, a merge by `lane-run merge` in session 4e7c8dbf-7be9-43ad-9220-029d2e489cc0: `minor-leftovers` at `330eaf3a8` into `alfonso-frontend-jjtl`, merge base `93361b9af`, 3 commits on the branch side.
**Files touched**: merge `7d528e3a6`: 7 files from the branch side (`docs/log-inbox/maintenance.md`, `docs/prompts/claude_2026-12-02_1550_prompt_minor_leftovers.md`, `frontend/src/codegen/textual/__tests__/languageService.perf.test.ts`, `languageService.test.ts`, `tolerant.perf.test.ts`, `tolerant.test.ts`, `frontend/src/components/abstract/tabs/InstanceManagerTab.tsx`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `7d528e3a6` at load 8: typecheck 0 errors; typecheck:scripts exit 0; vitest 17340 tests (17337 passed, 3 skipped) in 671 files, the tip's 17340 plus 0, 0 red at import; hooks 990/990; build exit 0; check:docs 5/5; check:agents, check:scripts, check:addonly PASS.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: strings and tests only, gates green at load 8
**Notes**: Zero conflicts, no union. Merge committed 2026-12-02; gates first ran at load 80-160 (trunk-tip vitest: `laneRun.test.ts` status null; `tolerant.test.ts` 120 s timeout; typecheck killed past 20 min), session stopped `blocked`. After a Mac restart, all gates green at load 8 on the same commit, no reset. The branch moves timings to `*.perf.test.ts`, so the default-run count is unchanged.
**Prompt document name**: 2026-12-02 16:25

## 2026-12-04 — merge: sync-3.2.0 into alfonso-frontend-jjtl (P-2026-12-04-1543)
**Prompt**: `claude_2026-12-04_1543_prompt_merge_sync-3.2.0.md`, a direct merge by `lane-run merge --direct`, no session: `sync-3.2.0` at `a96d37766` into `alfonso-frontend-jjtl`, merge base `47410ea2c`, 9 commits on the branch side.
**Files touched**: merge `a2ea7a8a9`: 9 files from the branch side (`docs/log-inbox/metamodel-layout-key.md`, `docs/log-inbox/reference-kind-toggle.md`, `docs/prompts/claude_2026-12-04_1524_prompt_sync-3.2.0_take_trunk.md`, `frontend/src/components/abstract/tabs/EditorSwitch.tsx`, `frontend/src/components/abstract/tabs/MetamodelTab.tsx`, `frontend/src/components/abstract/tabs/__tests__/editorSwitchSecondTab.test.ts`, `frontend/src/components/editor-v2/EditorV2.tsx`, `frontend/src/components/editor-v2/utils/__tests__/syncPatchIdentity.test.ts`, and 1 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `a2ea7a8a9` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17407 tests in 674 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat: sync with tag 3.2.0; typecheck and editor-v2 vitest green on the branch; 8 of 8 merge gates green (17407 tests)
**Notes**: Rollback tag `pre-sync-3.2.0` on `c35614870` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1543/result.json`.
**Prompt document name**: 2026-12-04 15:43

## 2026-12-10 — fix: port order by approach coordinate, target side after the spill (P-2026-12-10-1325)
**Prompt**: `claude_2026-12-10_1325_prompt_port_approach_order.md`, two-phase lane full: Phase 1 discovery (FSM.transition enters Transition's top side at the left end and crosses four edges), Phase 2 under the revised GO of 14:44 (C-2026-12-10-1316): order a side's slots by approach coordinate, switch the target side after the capacity spill, second distribution only when something switched.
**Files touched**: Phase 1 `4e9bfdb4e`, `2a7acddd0`: `docs/discovery/discovery_2026-12-10_port_approach_order.md` and its addendum. Phase 2 `a31ab7c14`: `frontend/src/components/editor-v2/utils/approachSideSwitch.ts` (new), `frontend/src/components/editor-v2/utils/__tests__/approachSideSwitch.test.ts` (new), `frontend/src/components/editor-v2/utils/handlePosition.ts`, `frontend/src/components/editor-v2/components/DynamicHandles.tsx`, `frontend/src/components/editor-v2/EditorV2.tsx` (call and import), `frontend/src/components/editor-v2/utils/edgeUtils.ts` (call and import). Uncommitted (RC-17): this entry, the Status of the prompt file.
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: unknown. Tests green: approachSideSwitch 13/13, the routing set (edgeUtils, edgeRouting, portDistribution, edgeLanes, handlePosition, nodeAvoidance, useAutoAnchor, useAutoAnchorSubscription) 143/143, unmodified; editor-v2 suite 5026/5027, the one red pre-existing (Ticket below). Typecheck 0 errors, build exit 0. Visual check still due.
**Out-of-scope changes**: no. Six code files, above five, all named by the GO of 14:44 (its Rule 19 confirmation); `portDistribution.ts`, `useAutoAnchor.ts`, `jjomTransformers.ts` untouched.
**Layer Impact Report**: produced
**Smoke visivo**: GO by Alfonso 2026-12-10 15:59 before the on-screen check, on-screen check on the trunk after merge (RC-17), rollback tag pre-port-approach-order
**Notes**: FSM, Transition at x=220: transition enters on the right side, 0 crossings. Grid crossings 78 -> 73 (10 nodes) and 1213 -> 1213 (40 nodes). Bench and budget verdict in the body of `a31ab7c14`: met for fsm and grid10 warm, fsm cold, grid40 per-node and cold; missed grid10 cold (+4.5 ms), grid40 shared (+12%, +0.22 ms). grid10 cold cost accepted by Alfonso, 15:59. Causa (c): Phase 1 put the switch before the spill (addendum).
**Prompt document name**: 2026-12-10 13:25

**Ticket** (pre-existing red on the tip): `frontend/src/components/editor-v2/__tests__/dataManagerPicker.test.ts`, «the selected state is drawn with the ratified tokens, not the mock hexes», fails on `2a7acddd0` with no change of this lane (measured in a clean HEAD worktree). Not touched here.

## 2026-12-10 — fix: tree branch at its handle, detours, partner-side tie (P-2026-12-10-1610)
**Prompt**: `claude_2026-12-10_1610_prompt_tree_branch_anchor.md`, two-phase lane full: (1) the inheritance tree branch of StateMachine starts at the side centre, not at its distributed handle, overlaps `transition` and runs through Transition; (2) on State.top two references with the same partner tie and cross. Phase 2 under the GO of 17:01 (C-2026-12-10-1316), resumed once after a context ceiling.
**Files touched**: Phase 1 `d07d04c04`: `docs/discovery/discovery_2026-12-10_tree_branch_anchor.md`. Phase 2 `a9017e7b3`: `frontend/src/components/editor-v2/utils/edgeUtils.ts`, `frontend/src/components/editor-v2/hooks/useTreeLayout.ts`, `frontend/src/components/editor-v2/utils/handlePosition.ts`, `frontend/src/components/editor-v2/utils/__tests__/treeBranchAnchorHandle.test.ts` (new), `frontend/src/components/editor-v2/utils/__tests__/partnerSideTieBreak.test.ts` (new), `frontend/src/components/editor-v2/utils/__tests__/approachSideSwitch.test.ts` (three pins, Q1). Uncommitted (RC-17): this entry, the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. Tests green: the two new files 23/23 (the tie-break one fails 3/7 on the parent's handlePosition.ts), the 17-file routing set 270/270 with treeConnector, edgeUtils, handlePosition unmodified; editor-v2 suite 1 red, the pre-existing dataManagerPicker (ticket of P-2026-12-10-1325), two timing reds under load green alone. Typecheck 0 errors, build exit 0. Visual check still due.
**Out-of-scope changes**: no. Six files, above five, all named by the GO of 17:01 (Q4); `portDistribution.ts`, `approachSideSwitch.ts`, `DynamicHandles.tsx`, `UnifiedEdge.tsx` untouched.
**Layer Impact Report**: not-required
**Smoke visivo**: GO by Alfonso 2026-12-10 18:27 before the on-screen check, on-screen check on the trunk after merge (RC-17), rollback tag pre-tree-branch-anchor
**Notes**: Q2, Alfonso 17:00: the branch starts at the distributed handle on every tree, centre only as fallback; this supersedes his request of 2026-08-27 (`a207f1bbe`). Bench in the body of `a9017e7b3`: 40 nodes +9.0 us warm (budget +20), cold single shots noisy (42 -> 120 us). The outward-sweep test got a left cut (CL) the handoff lacked: without it the left column is nearer and wins.
**Prompt document name**: 2026-12-10 16:10

## 2026-12-10 — fix: side ends nest by their run, direct routes keyed (P-2026-12-10-2010)
**Prompt**: `claude_2026-12-10_2010_prompt_side_switch_inside_extent.md`, two-phase lane full: img1, FSM.transition enters the leftmost slot of Transition.top and crosses four edges (goal of P-2026-12-10-1325); items 2-3, ends on one side approaching from one direction cross (Automaton, Statemachine); item 4, Petri net. GO 21:30: rule KN only, Petri deferred to a separate lane.
**Files touched**: Phase 1 `54bd842f7`: `docs/discovery/discovery_2026-12-10_side_switch_extent.md`. Phase 2 `b2af99646`: `frontend/src/components/editor-v2/utils/approachSideSwitch.ts`, `frontend/src/components/editor-v2/utils/handlePosition.ts`, `frontend/src/components/editor-v2/utils/__tests__/sideNestingOrder.test.ts` (new). Uncommitted (RC-17): this entry, the prompt Status line.
**Outcome**: ✅ completed
**Corregge**: 2026-12-10 13:25
**Causa**: (c)
**Regressions**: unknown. New test 6/6 (red on img1, Automaton, Statemachine before the change); vitest src/components/editor-v2 5066/5067, the red one `dataManagerPicker.test.ts` also red at the tip without the change; no existing test modified; typecheck exit 0; build exit 0. The order change on direct routes is visible only on screen.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: GO by Alfonso 2026-12-10 22:37 before the on-screen check, on-screen check on the trunk after merge (RC-17), rollback tag pre-side-switch-extent
**Notes**: The 1325 approach key fired only on detours; at img1 scale (canvas = screenshot / 2) the pass-1 route of `transition` is direct, so the partner centre sorted it leftmost (report §3.2). Real code equals the Phase 1 prototype KN row on 16 scenes; grid10 73 -> 70, grid40 1204 =. Bench, interleaved A/B x3, medians within noise (body of `b2af99646`). Petri net (item 4) not addressed: separate lane, opened by the chat.
**Prompt document name**: 2026-12-10 20:10

## 2026-12-11 — fix: parallel corridors 16 px apart and nested (P-2026-12-11-1050)
**Prompt**: `claude_2026-12-11_1050_prompt_lane_spacing_nesting.md`, two-phase lane full: in Alfonso's Petri net metamodel the corridors of `transition` and `arcTP` run 8 px apart, and `arcTP` takes the inner one and crosses `transition`. GO 12:10: gap 16, nesting in a shared corridor, KN tie-break on equal run end, cap stays 10 (separate lane), three test values.
**Files touched**: Phase 1 `344ca8967`: `docs/discovery/discovery_2026-12-11_lane_gap_nesting.md`. Phase 2 `274b51d4f`: `frontend/src/components/editor-v2/utils/edgeLanes.ts`, `frontend/src/components/editor-v2/utils/handlePosition.ts`, `frontend/src/components/editor-v2/utils/__tests__/laneGapNesting.test.ts` (new), values only in `edgeLanes.test.ts`, `approachSideSwitch.test.ts`, `nodeLocalSwap.test.ts`. Uncommitted (RC-17): this entry, the prompt Status line.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: unknown. New test 6/6 (4 red before); vitest src/components/editor-v2 5085/5086, the red one `dataManagerPicker.test.ts`, red on the clean tree too; three existing values changed as the GO listed; typecheck exit 0; build exit 0. Wider corridors and the new order are visible only on screen.
**Out-of-scope changes**: yes. Six files in the code commit, all named by the GO (RC-11); nothing outside that list.
**Layer Impact Report**: not-required
**Smoke visivo**: GO by Alfonso 2026-12-11 18:49 before the on-screen check, on-screen check on the trunk after merge (RC-17), rollback tag pre-lane-gap-nesting
**Notes**: Real code equals the Phase 1 prototype (nest16, shift <= 9) on 24 scenes. Crossings 1618 -> 1574, pairs < 8 px 420 -> 370 (non-grid 29 -> 6); grid10 63 -> 62, grid40 1204 -> 1170, grid20 305 -> 306 (+1, measured in Phase 1); x300 one more short end (3 -> 4) with crossings 4 -> 1. Bench grid10 warm 3.02..3.27 ms vs 3.10..3.39. The test names in the two grid tests still say 1204.
**Prompt document name**: 2026-12-11 10:50

## 2026-12-13 — fix: trunk reds, three fixed, requiredRepeats engine-dependent (P-2026-12-13-1210)
**Prompt**: `claude_2026-12-13_1210_prompt_trunk_reds_fix.md`: root cause and fix of the four trunk reds that are not load timeouts (requiredRepeats, dataManagerPicker, check:docs B and E); hard stop if a fix needs a design decision.
**Files touched**: `dataManagerPicker.test.ts` (`5ad8b52b4`), `docs/claude-code-log.md` (`7bb8018ed`), `claude_2026-12-05_2330_prompt_ebnf_text_delta_discovery.md` (`b77df1c19`), `docs/discovery/discovery_2026-12-13_trunk_reds.md` (`949b95459`), this entry
**Outcome**: ⚠️ partial
**Corregge**: 2026-12-13 06:08 (requiredRepeats pins), and 2026-12-04 19:27 (test left on the dropped bar)
**Causa**: (g)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: requiredRepeats: 27/27 on node 26.8.1, 4 red on 23.3.0, same tree; its generator sorts with a random comparator and slice 3 pinned on node 26, ebnfInverse pins on 22/23. Hard stop, options in the discovery. dataManagerPicker 39/39. check:docs A C D E pass, B red only on simulation.md:205 (pre-existing, out of scope). tsc exit 0. check:addonly exit 0.
**Prompt document name**: 2026-12-13 12:10

## 2026-12-13 — merge: trunk-reds-fix into alfonso-frontend-jjtl (P-2026-12-13-1333)

**Prompt**: `claude_2026-12-13_1333_prompt_merge_trunk-reds-fix.md`: direct merge of the trunk reds fixes (P-2026-12-13-1210), second attempt
**Files touched**: merge `e0d8b03e8`; this inbox; Status line of the prompt
**Outcome**: ✅ completed (resolved by the chat, `lane-run resolve`)
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: the first attempt (P-2026-12-13-1250) was rolled back by its worker at 13:27 on check:addonly, because the branch rewrote two entries of the add-only `docs/claude-code-log.md`; the chat reverted that commit on the branch (`5954af97f`) and relaunched. This merge: check:addonly green, no red after it that was not red before (dataManagerPicker fixed), check:docs red only on the two 2026-12-04 entries, left to P-2026-12-13-1300 with a Log-Repair trailer.
**Prompt document name**: 2026-12-13 13:33

## 2026-12-12 — fix: node avoidance above the 10-node cap (P-2026-12-11-1935)
**Prompt**: `claude_2026-12-11_1935_prompt_avoidance_above_cap.md`, Phase 2 on the chat GO (C-2026-12-10-1316, 01:05): design of report §4 (`c553784e8`), acceptance of §6, Q1-Q4 as recommended.
**Files touched**: `85ecb141d`: `frontend/src/components/editor-v2/utils/edgeUtils.ts` (A* + local set + memo above AVOID_MAX_RECTS); `utils/edgeLanes.ts` (optional `rects`, body bounds 0.5 px); `EditorV2.tsx` (same boxes to `computeLaneShifts`); `utils/approachSideSwitch.ts` (comment only); `utils/__tests__/avoidAboveCap.test.ts` and `avoidAboveCap.perf.test.ts` (new); three grid40 re-pins. This entry and the prompt Status, uncommitted (RC-17).
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes. Nine files in the code commit, all in the list the GO confirmed (RC-11); the bounds case planned for `edgeLanes.test.ts` went into the new test file, so that file is untouched.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile: no on-screen check in this lane; owed on the trunk after merge (RC-17)
**Notes**: 0 edges through a body on grid20/40, mm30/40, p12sw. grid40 crossings 1583 (app path), 1593 in the 3 re-pinned tests (lanes without boxes). A* = Dijkstra on 201/202 blocked edges, 1 equal-cost tie. grid40 cold 12.8-25.8, warm 3.6-6.3, drag 11.4-16.8 ms at load 14-50. Region-check mutant survives the grid40 move test, killed by the synthetic one. dataManagerPicker red on the clean tip too.
**Prompt document name**: 2026-12-11 19:35

## 2026-12-13 — fix: router draws every edge after Auto layout (P-2026-12-13-2021)
**Prompt**: `claude_2026-12-13_2021_prompt_elk_routes_discovery.md`, Phase 1 report `14bdb395b`; Phase 2 on the chat GO (C-2026-12-10-1316, 21:33): option A outside derived IR notations, geometric sides, decision row.
**Files touched**: `dfb2f03ef`: `frontend/src/components/editor-v2/utils/autoLayoutEdges.ts` (new), `utils/__tests__/autoLayoutEdges.test.ts` (new), `EditorV2.tsx` (call site); `c52821744`: `docs/decisions.md` (R-VP-61). This entry and the prompt Status by the chat (closure).
**Outcome**: ✅ completed
**Corregge**: R-VP-41, R-VP-43, R-VP-49, R-VP-60 for the toolbar Auto layout outside derived layout profiles (R-VP-61)
**Causa**: `handleAutoLayout({ full: true })` stored ELK sections; `UnifiedEdge` drew them and skipped avoidance, lanes and tree occupants
**Regressions**: no new red; 26 vitest timeouts at load ~715 and 4 `requiredRepeats` assertions red on HEAD `14bdb395b` too
**Out-of-scope changes**: no. Build, vitest and probe ran in the background against the prompt; no effect on the result.
**Layer Impact Report**: not-required
**Smoke visivo**: owed on the trunk after merge (Auto layout on Tiny after hard refresh)
**Notes**: real click, port 3092: tinyExpr and tinyStmt onTree/near16 0/0 (ELK 1/3, 2/3); tiny 2/0 (ELK 0/7), BinaryExpr→Expr on the Expr bar at the new ELK positions, router defect left to the stacked-edges lane; petri as plain metamodel x 1→5; labels on their lines. Derived Petri not measured.
**Prompt document name**: 2026-12-13 20:21

## 2026-12-14 — feat: route-aware slot swaps after routing (P-2026-12-13-2327)
**Prompt**: `claude_2026-12-13_2327_prompt_route_aware_slots.md`, Phase 1 report `e98890985`; Phase 2 on the chat GO of 2026-12-14 00:21 under Alfonso's mandate of 00:05 («porta a chiudere questo task»).
**Files touched**: `273764965`: `frontend/src/components/editor-v2/utils/routeSlotSwaps.ts` (new), `utils/handlePosition.ts` (swap registry), `components/DynamicHandles.tsx` (revision in the memo deps), `EditorV2.tsx` (call site), `utils/__tests__/routeSlotSwaps.test.ts` (new, 31 tests). This entry and the prompt Status by the chat (closure).
**Outcome**: ✅ completed
**Corregge**: same-side crossings next to the node after Auto layout (Decl init/var)
**Causa**: slot order follows the partner centre above the 10-node cap; the drawn path is decided later (avoidance, lanes); `nodeLocalSideSwaps` swaps sides, not slots
**Regressions**: petri body 0 -> 1 at the second Auto layout, fixed by P-2026-12-14-0952 (`80b37579f`)
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: owed on the trunk after merge
**Notes**: guard scene-wide (col and near must not rise, x + col strictly drops), one batch plus at most 4 single trials, only at rest (not while dragging). Cases Program and then/else of Alfonso's crops not reproduced on the fixtures.
**Prompt document name**: 2026-12-13 23:27

## 2026-12-14 — fix: distribute Auto layout edges on placed nodes (P-2026-12-14-0952)
**Prompt**: `claude_2026-12-14_0952_prompt_autolayout_slot_dependency.md`, report `a46b034a7`; fix A on Alfonso's GO (2026-12-14 13:11), petri reclassification accepted by Alfonso (2026-12-15 09:27).
**Files touched**: `80b37579f`: `frontend/src/components/editor-v2/EditorV2.tsx` (`applyDistribution(edgeList, nodeList?)`, `handleAutoLayout` passes the placed nodes in both branches). This entry and the prompt Status by the chat (closure).
**Outcome**: ✅ completed
**Corregge**: lane shifts computed on pre-layout positions and applied by segment index to the new route (petri PetriNet->Transition 3 px inside ArcTP)
**Causa**: `applyDistribution` read `getNodes()` before React Flow had the placed nodes
**Regressions**: no; petri x/xT redistributed with x + xT unchanged (7 per layout)
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: owed on the trunk after merge
**Notes**: petri body 0 on both clicks with the pass on and off, lane model equal to the drawn path 9/9 after each click; tiny2ebnf nearTree 1 -> 0; drag p50 16.7 ms. No unit test (applyDistribution is a hook callback). Fix B (labels by edge id for ELK) left to its own lane. Vitest reds all known: requiredRepeats red on 273764965 too, the rest pass alone.
**Prompt document name**: 2026-12-14 09:52
