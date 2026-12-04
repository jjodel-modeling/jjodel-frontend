# log-inbox — lane «dcn»

Entries written by the DCN lanes on `dcn` (P9, parallel lanes). Whoever closes the batch moves them
into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and empties this file. The
active log is not touched by this lane.

---


## 2026-12-01 — feat: DCN step mode declared by the model, the simDcnStep role (C7)
**Prompt**: P-2026-12-01-0700 (R-DCN-63, option S1): a dcn role `simDcnStep` names an attribute of the root metaclass; the simulator reads it on the M1 root, Sync for `sync`/true, else Interleave; the bridge passes it to `dcnNucleus`; reuse the unmerged `dcn-step-mode` work (565a1523c) by hand, without its bag key and M2 select.
**Files touched**: b87399b59 `docs/discovery/discovery_2026-12-01_dcn_step_mode_role.md`; 9e124abf2 `frontend/src/model/simulation/roleCatalog.ts`, `profileCodec.ts`, `dcn/dcnRoles.ts`, `dcn/dcnStep.ts`, `__tests__/roleCatalog.test.ts`, `__tests__/simProfiles.test.ts`, `dcn/__tests__/dcnStep.test.ts`; `frontend/src/components/editor-v2/sim/simBridge.ts`, `SimulationPanel.tsx`, `simulation-panel.scss`, `__tests__/simBridge.test.ts`, `__tests__/simRolesDraft.test.ts`; `frontend/scripts/probe/dcn-drone-fixture.ts`
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (g)
**Regressions**: unknown
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: fallito (dcn-drone-run 0/1: a tips card intercepts the Simulation chip click; same 0/1 on a control at 7bccaf220; the Step mode row is not seen in the app)
**Notes**: Out of scope: SimulationPanel.tsx and its scss (read-only Step mode row; dcnPanelText prints no policy), accepted as in scope by Alfonso on 2026-12-04; three catalog-pinning tests; 13 files. Ported by hand from 565a1523c: the bridge line passing the mode, the M1 Step mode row and its scss rule, four bridge tests. Bench 12/12. Gates green; fixtures drone 40/0, crossing 34/0. Closes ticket C7 by reference (archive, 2026-11-27). Status flipped 2026-12-04; ⚠️ until the row is seen on 3001.
**Prompt document name**: 2026-12-01 07:00

## 2026-12-01 — ticket: dcn-drone-run aborts, a tips card covers the Simulation chip
**Ticket**: `frontend/scripts/probe/dcn-drone-run.ts` fails 0/1 at its first click: `.sim-panel--closed .sim-panel__chip` is covered by `div.tips-card` (`Turn off tips`), Playwright times out after 30 s. Reproduced on `dcn-step-model` and on a detached control at 7bccaf220, same export. The probe needs to dismiss the tips card (or seed tips off) before opening the panel; until then it takes no panel crop.
**Priority**: medium
**Found in**: P-2026-12-01-0700
