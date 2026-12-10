# log-inbox — lane «sim-run-ownership»

Entries written by the sim-run-ownership lane while sessions share this tree (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-10 — fix: a model's run ends with its last pill (R-LN-5)
**Prompt**: P-2026-12-10-1501, slice S2: per-model mount count, the run cleared only when the last Simulation pill of its model unmounts; Run/Debug/Verify mode and open state per model; unit tests; smoke on Split Right and the IR viewpoint. Two-phase, GO with Q1 lead pill runs the clocks, Q2 ticket, Q3 ui cleared with the run; then the re-read on mount/unmount (chat C-2026-12-10-1315, 15:36).
**Files touched**: d178322e3 docs/discovery/discovery_2026-12-10_sim_run_ownership.md; 9701d2430 frontend/src/components/editor-v2/sim/simRunState.ts, SimulationPanel.tsx, __tests__/simRunState.test.ts, simRoleStatus.ts (comment); this commit docs/log-inbox/sim-run-ownership.md, docs/prompts/claude_2026-12-10_1501_prompt_sim_run_ownership.md (Status line)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Unit 66/66, mutation bench 10/10 killed (in the commit body). Typecheck 0, build 0, vitest editor-v2/sim 35 files green. Smoke 17/18 on DCN drone: the surviving pill shows the run Running and Tick makes step 1; both tabs on the IR viewpoint keep run cards. The one red, S-5b, is the ticket below. Probe scripts/probe/_tmp_runown.ts gitignored; log and crops in ~/.jjodel-lanes/P-2026-12-10-1501/. Status flip of the prompt asked by the chat.
**Prompt document name**: 2026-12-10 15:01

## 2026-12-10 — ticket: a pill stays stale while another pill of its model drives the run
**Ticket**: With two pills of one model mounted (Split Right), Reset or a step in pill A leaves pill B on «Not started» with its inputs off; B re-reads the run only on its own action or when a pill of the model mounts or unmounts (getSimPanelMountKey, 9701d2430). The view memo of SimulationPanel.tsx keys on tick, not on the run version. Must be closed before the pill is mounted in more places (S4). Smoke S-5b: a Running, b Not started.
**Priority**: medium
**Found in**: P-2026-12-10-1501
**Detail**: docs/discovery/discovery_2026-12-10_sim_run_ownership.md

## 2026-12-10 — ticket: dataManagerPicker.test.ts red on the tip
**Ticket**: `vitest run src/components/editor-v2` fails one file, dataManagerPicker.test.ts (an SCSS token assertion), on the untouched tip d178322e3, reproduced in a temporary worktree (1 failed, 38 passed in that run). Not caused by sim-run-ownership; owner unknown.
**Priority**: low
**Found in**: P-2026-12-10-1501
