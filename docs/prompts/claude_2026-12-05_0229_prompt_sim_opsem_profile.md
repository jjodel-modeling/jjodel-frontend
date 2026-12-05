# Simulator: the profile «Operational semantics» (shape opsem, zero roles)

Prompt-ID: P-2026-12-05-0229
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane sim-opsem-profile · 28aa5136d
Lane: full (simulation catalog and roles modal, no critical zone)
Depends: report `docs/discovery/discovery_2026-12-05_opsem_simulator.md` (branch `opsem-sim-discovery`, commit `1baf47e22`) §3.3, §3.6 item 1, §4 lane L3
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: simulator

Note on ownership: the simulator front (R-SIM) has an owner chat; Alfonso suspended that rule for tonight (2026-12-05 02:07), delegated the UI choices, and this chat adopted every `Recommended:` of the report. Write it in the commit body and in the R-SIM row.

## COSA

Add a fourth profile shape `opsem` with one system profile «Operational semantics» that binds no role: every role of the other shapes is `off` with the reason «Defined by the operational semantics», as `DCN_OFF` does. In the «Simulation roles» modal add a fourth card «Operational semantics» (icon `bi-code-square`, description «Rules over the language's constructs, written as text.», preset `operationalSemantics`); selected, the modal shows no role table, one line «This profile binds no roles: the semantics is the text of the Semantics mode.» and a button «Edit semantics…» that, for now, dispatches a custom DOM event `jjodel:open-semantics` with the metamodel id (the Semantics mode arrives in a later lane; check the event name is unused with a global grep). Codec and catalog accept the new shape; existing profiles and their stored records decode unchanged. The run dispatch (`startOlRun`) is NOT part of this lane: with the `opsem` profile stored and no OL run yet, Reset refuses with the reason «Operational semantics runs are not available yet.» through the existing refused path.

Write a provisional R-SIM row (next free number, header form copied exactly from the latest R-SIM row) recording: shape `opsem`, zero roles, explicit choice by stored profile, outside the STC paper count as the `dcn` group.

## DOVE

May modify: `frontend/src/model/simulation/simProfiles.ts`, `profileCodec.ts`, `roleCatalog.ts` only if a group is required, `frontend/src/components/editor-v2/sim/SimRolesModal.tsx` (and its `.scss` if one exists, tokens only), `simBridge.ts` only for the refused reason, tests that pin profile counts and shapes, `docs/decisions.md` (one row). Nothing else. `ProfileShape` grows by addition only.

## COME

- Short Phase 1 in `docs/discovery/discovery_2026-12-05_opsem_profile.md` (files and lines, where counts are pinned in tests, risks, questions with `Recommended:`), commit, Phase 2 in cascade.
- Tests: the codec round-trips the new shape; the profile has an empty closure and every other role `off` with the reason; Reset refuses with the reason; existing profile tests unchanged except the counts that must grow, named in the commit body.
- Visual check: start a probe on a free port (not 3000, 3001, 3003), open «Simulation roles» on any metamodel, crop the modal with the new card selected to `docs/discovery/crops/opsem_profile_*.png` and commit the crops with the report.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, `npm run test` on `src/model/simulation` and `src/components/editor-v2/sim`.
- No subagents, no background tasks; `git add <files>`; commit `feat(sim): the profile Operational semantics, shape opsem (P-2026-12-05-0229)`; log entry with the `log-entry` skill in the simulator's log inbox; flip Status.
- Final line: `Outcome: done | hard-stop | question | blocked`.
