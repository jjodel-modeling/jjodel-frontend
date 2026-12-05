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
