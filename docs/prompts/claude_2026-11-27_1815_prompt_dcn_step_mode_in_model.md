# DCN: the step mode as a property of the model, so that Sync runs in the app

Prompt-ID: P-2026-11-27-1815
Chat: C-2026-11-27-1430
Status: da eseguire
Lane: full (simulator bridge and DCN panel, additive persistence, no critical zone)
Depends: P-2026-11-27-1750
Request: https://claude.ai/code/session_01DQt9R6Nqck63bNfjwzaS2Q
Front: dcn

## COSA

The DCN nucleus implements both step modes of R-DCN-22, Interleave and Sync, but the mode is a run parameter defaulting to Interleave, and the bridge never passes Sync (`dcnStep.ts:227`, `simBridge.ts:868`, as measured by `docs/discovery/discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md` D6 and C7). R-OL-1 (`docs/decisions.md`) requires the mode to be declared with the semantics, so that the simulator and the `.smv` exported by the object layer run the same step. This lane closes the ticket «DCN step mode as a property of the model, for Sync parity of the object layer» in `docs/log-inbox/object-layer.md`.

Target behaviour:

1. The simulation STC of a metamodel bound to the «Dynamic classification» profile carries a step mode, `interleave` or `sync`, default `interleave`, stored additively in the same bag as the other simulation keys (for instance beside `simBound`); a missing key reads as `interleave`, so every existing project behaves as today. No migration.
2. The bridge reads the mode from the STC at Reset and passes it to the DCN step; the run no longer has its own default.
3. The M2 side of the Simulation panel shows the mode for the DCN profile as a two-option control next to the existing DCN settings; the M1 side shows it read-only in the run summary. Basic and Advanced alike. Bootstrap Icons only, design tokens only.
4. Under Sync, W6 (R-DCN-23) keeps the step defined; if W6 is violated, the run behaves as it does today for that violation (no new halting rule in this lane).

## DOVE

Phase 1 decides the exact file list. Expected area: `frontend/src/model/simulation/dcn/` (`dcnStep.ts`, `dcnRoles.ts` or wherever the DCN keys are read), `frontend/src/model/simulation/profileCodec.ts` or the codec that holds the simulation keys, the simulator bridge (`simBridge.ts`), the Simulation panel component of the DCN settings and its SCSS. Nothing in the critical zone (`useJjomSync.ts`, `canvasToJjom.ts`, `jjomTransformers.ts`, `portDistribution.ts`, `handlePosition.ts`, `DV.tsx`, `VersionFixer.tsx`). The object-layer module (`frontend/src/model/objectLayer/`) is not touched.

The DCN front belongs to the chat C-2026-11-06-2159; Alfonso asked this chat (C-2026-11-27-1430) to open this lane. Read the DCN rows R-DCN-1..R-DCN-24 and the DCN spec `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md` §6 and §8 before writing code.

## COME

- Phase 1, read-only: write `docs/discovery/discovery_2026-11-27_dcn_step_mode_in_model.md` (where the mode is created, defaulted and passed today with `file:line`; where the simulation keys live and how a key is added additively; the panel component and its layout; tests that cover DCN Interleave and Sync today, `dcnStep.test.ts:380-413` among them; the key name, grepped for collisions). Then Phase 2 in cascade (RC-21, RC-25); stop only for RC-26 items.
- Register the decision as the next free R-DCN row, provisional, unattended, in the register grammar of its neighbours (no free-text field in the parenthesis of a provisional row).
- Tests: the key round-trips through the codec; a missing key reads as `interleave`; the bridge passes the mode read from the STC; a DCN run on the drone fixture under Sync gives the same result as the existing Sync bench. Each test killed by a mutation, bench in the commit message.
- Visual check (RC-23) on a free port: a DCN project, M2 panel shows the control, switching to Sync and back persists across a reload, M1 run summary shows the mode. Measure from the DOM, crops in the lane folder.
- Gates through `node scripts/run-quiet.mjs`: `npm run typecheck` exit 0, `npm run build`, `npm run test` on the touched areas.
- Context: lanes of the object-layer front hit the 200k ceiling within 7 to 13 minutes. Read with offset/limit, keep output bounded, commit code as soon as gates are green; if you stop, write the handoff with the exact headings (Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks).

## Lane discipline

- No subagents, no background tasks. One probe run per tool call.
- `git add <specific files>` only, and `git commit -- <paths>`.
- Commit message: `feat(dcn): step mode as a property of the simulation STC (P-2026-11-27-1815)`
- Log entry in `docs/log-inbox/dcn.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only commit.
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
