# log-inbox — lane «dcn-tick-clock»

Entries written by the lane P-2026-12-04-1945 on `dcn-tick-clock` (P9, parallel lanes), front `simulator`.
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-04 — feat: a Clock can press dcn-tick on a DCN run, empty ticks idle (P-2026-12-04-1945)
**Prompt**: front simulator, R-DCN-69 and R-SIM-151: offer `dcn-tick` in the board's «Fires event» on a DCN model before Reset, make an empty tick idle for a Clock and off for a Button (DCN only, guard-aware), nuXmv column an environment input; port by hand from `369249219`
**Files touched**: `docs/discovery/discovery_2026-12-04_dcn_tick_clock_board.md` (`5bb61e378`); `SimulationPanel.tsx`, `simBoard.ts`, `simBoardClock.ts`, `simBridge.ts`, `__tests__/simBridge.test.ts` under `frontend/src/components/editor-v2/sim/` (`5475aa206`)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: owed: Alfonso on 3001 after the merge (he asked to merge first, 2026-12-04 23:51); the board crop is cut off on the right
**Notes**: simBridge.ts is out of the listed scope: dcnBoardEvents and dcnAlphabet live there, ported from 369249219 with the R-DCN-63 roots. Ported: board fallback, run labels, clock test, 3 tests. Gates: typecheck 0, build 0, sim 2037/2037, full vitest 3 reds also on tip (dcnToEsm timeouts, dataManagerPicker vs 34cfb9217), drone 40/0, crossing 34/0, probe 6/0, bench 6/6. For the chat: register the precision to R-SIM-136 (DCN only, guard-aware) after the visual GO.
**Prompt document name**: 2026-12-04 19:45

**Ticket** (P-2026-12-04-1945): the editor and board context now offer the DCN invocations too, beside «Tick» (the run's alphabet, as after Reset). The live probe saw no empty tick in its 3 s (the drone charges 15 ticks), so the idle path is measured by the unit tests only. Crops: `~/.jjodel-lanes/P-2026-12-04-1945/crops/` (the board crop is cut off on the right).
