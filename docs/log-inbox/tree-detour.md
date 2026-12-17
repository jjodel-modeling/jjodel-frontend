# log-inbox — lane «tree-detour»

Entries written by the tree-detour lane on `tree-detour` (P9, parallel lanes). Whoever closes the
batch moves them into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this
file. The active log is not touched by this lane.

---

## 2026-12-17 — fix: then/else of If stop crossing on gcd2 (tree detour side, turn-level swap)
**Prompt**: P-2026-12-17-0820 Phase 2, GO for slice P1+P2+P2N: the tree detour takes the column whose jog crosses fewer of the child's other edge ends; a same-ends pair crossing twice trades its horizontals' levels, near counted edge-to-edge only.
**Files touched**: frontend/src/components/editor-v2/utils/edgeUtils.ts, frontend/src/components/editor-v2/hooks/useTreeLayout.ts, frontend/src/components/editor-v2/utils/routeSlotSwaps.ts, frontend/src/components/editor-v2/utils/__tests__/treeDetourLevels.test.ts (79225980e)
**Outcome**: ✅ completed
**Corregge**: 2026-12-15 10:32 (P-2026-12-15-1032 S1 left then/else crossing twice, item 5)
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato (probe screenshot gcd2 warm at 50% and measured te 0; no manual check)
**Notes**: gcd2 te 2 -> 0 cold and warm, x 5 -> 3; x, xT, col, near not higher anywhere. tiny2ebnf stored labTree 0 -> 1 in 1 of 3 runs: BinaryExpr's top order follows edge ids with an import-time ms prefix (handlePosition.ts:265-267), trunk code reproduces it on that run's ids. useTreeLayout.ts and routeSlotSwaps.ts were outside the prompt's likely files, named by the GO slice. Detail: discovery_2026-12-17_tree_detour.md.
**Prompt document name**: 2026-12-17 08:20

**Ticket** (full vitest on 79225980e, 763 files: 4 red under load 60-325 from other lanes). Rerun alone at load < 20: cascade.test.ts and ebnfDelta.test.ts green; dcnToEsm.test.ts 15 s timeouts, 26/26 green with --testTimeout=60000; requiredRepeats.test.ts 5 reds (corpus counts, e.g. rewritten 76 vs 81) identical with the trunk product files a445e5045, so they belong to the tip, not this lane. None of the four files references editor-v2.
