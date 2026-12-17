# log-inbox — lane «fsm-labels»

Entries written by the fsm label slots lane on `fsm-labels` (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-17 — feat: turned edge labels along vertical lines on fsm (P-2026-12-17-0821)
**Prompt**: `claude_2026-12-17_0821_prompt_fsm_label_slots.md`, Phase 2 on GO (Alfonso 13:33): seven fsm name labels with no free L1 position turn -90deg along a vertical segment of their own path, cardinalities too; plus the check:docs fix of the two 2026-12-04 log entries.
**Files touched**: `edgeLabelPlacement.ts`, its test, `UnifiedEdge.tsx` (`e1e820d30`); `docs/claude-code-log.md` (`4aaa99180`, Log-Repair); this entry; the prompt Status.
**Outcome**: ✅ completed
**Corregge**: 2026-12-17 01:00 (slice L1, merge `0c752fbc6`)
**Causa**: (a)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato (page probe s1..s3, screenshots read by the lane; Alfonso not yet)
**Notes**: fsm page, three runs: labEdge/mis/amb 7/8/9 -> 1/1/2 cold/warm, drag 6/7/8 -> 0/0/1; tiny2ebnf, gcd2 and 59/59 saved non-fsm snapshots 0 labels moved; drag p50 16.7 ms both sides. Gate deviates from report F5: a tree crossing alone does not turn. Gates: typecheck 0, build ok, vitest reds all trunk or timeout-flaky (requiredRepeats 5, dcnToEsm 2 red on HEAD; cascade 15 s timeout). check:docs B still red on four inbox entries (maintenance 169/182/195, simulation 205), not touched.
**Prompt document name**: 2026-12-17 08:21

## 2026-12-17 — ticket: L1 counts no line crossing on a single straight segment path
**Ticket**: `weight` in `edgeLabelPlacement.ts` pre-checks `boxesOverlap(p.bounds, box)` with strict `> 0`; a path of one straight segment has zero-width or zero-height bounds, so no box ever overlaps them and its line never counts as crossed (W_FOREIGN, W_OWN). The centred last resort on such a path then scores as free while it covers its own line. Seen on tiny2ebnf `left` (prototype vs page gap 169 px, gone with the shipped weight).
**Priority**: low
**Found in**: P-2026-12-17-0821
**Detail**: fix by inflating bounds by the label half-thickness before the pre-check; measure fsm, tiny2ebnf, gcd2 for moved labels first.
