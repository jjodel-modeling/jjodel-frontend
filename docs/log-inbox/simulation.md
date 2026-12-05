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
