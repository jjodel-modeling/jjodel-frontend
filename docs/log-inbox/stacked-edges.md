# log-inbox — lane «stacked-edges»

Entries written by the stacked-edges lane on `stacked-edges` (P9, parallel lanes). Whoever closes the
batch moves them into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this
file. The active log is not touched by this lane.

---

## 2026-12-15 — fix: stacked edges S1, tree ladder clears whole terminals
**Prompt**: P-2026-12-15-1032 Phase 2, GO for slice S1: lanes see whole terminals; the tree-avoiding ladder checks every fixed segment, tries both sides of the branch, keeps the side with no new pair under LANE_MIN_GAP and fewer crossings.
**Files touched**: frontend/src/components/editor-v2/utils/edgeLanes.ts, frontend/src/components/editor-v2/utils/__tests__/edgeLanes.test.ts (13bc699b9)
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Deviation: whole terminals live in optional LaneSegment.reach, read only by the ladder clash and ladderCost; used in grouping too they took tiny x 11 -> 13. gcd2: else riser 16.5 px from then (was 4.5), near 1 -> 0, x unchanged; petri xT 2 -> 0. then/else crossings stay 2: forced by the If tree branch, no lane route exists (item 5). Phase 1 did not establish that. Smoke waits for Alfonso's visual GO.
**Prompt document name**: 2026-12-15 10:32

**Ticket** (P-2026-12-15-1032): full vitest on this tree, 19 reds in 7 files (codegen/textual cascade, ebnfDelta, ebnfDiagnostics, lowerBound, requiredParts, requiredRepeats; model/dcn/dcnToEsm); rerun alone 14 reds, identical with HEAD's edgeLanes.ts restored (9 timeouts at 15 s, corpus counts such as 65 vs 70 seeds). Not from S1; red on the tip in this environment. Logs in `.agent-logs/vitest-reds-*` and `vitest-reds-head-*`.
