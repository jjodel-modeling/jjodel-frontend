# Simulator: run an operational-semantics language in the panel (lane L2)

Prompt-ID: P-2026-12-05-0426
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane sim-opsem-panel · ece5bc5b0 · R-SIM-153
Lane: full (simulator bridge and panel, more than 5 files: list them first, no critical zone)
Depends: on the trunk: opsem core (`frontend/src/model/opsem/`, `compileOpsem`), R-OL-20/21, the OL nucleus (P-2026-12-05-0253, `olNucleus`), the profile «Operational semantics» (R-SIM-152, P-2026-12-05-0229), the OPS-9 removal (P-2026-12-05-0326). Report `docs/discovery/discovery_2026-12-05_opsem_simulator.md` §3.2, §3.3, §3.6 items 3-4, §4 L2, §5 R4-R5.
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: simulator

Note: Alfonso suspended the ownership rules for tonight (2026-12-05 02:07) and delegated the UI choices to this chat; every `Recommended:` of the report is adopted; the UI choices are provisional.

## COSA

With the profile «Operational semantics» stored on the metamodel, Reset on a model starts an OL run instead of refusing: read the metamodel's semantics text (OPS-10 key), `compileOpsem(text, metamodel, model objects)` (objects from the model as the textual path builds them, or the adapter the opsem core offers; find it in Phase 1), then the OL nucleus. Static errors refuse Reset with «The semantics has N errors: open the Semantics mode.»; warnings go to `runWarnings`.

The panel for an OL run: same floating panel; above the transport an «At» chip naming the current position (the statement `pc` points to, by kind and index such as `while #1`, `done` at the end) and the variables pinned in Watch with their values; no Events row when the language has none. Status Terminated when the nucleus says so (R-OL-21), Deadlock otherwise, Halted with its reason (`domain`, `ol-halt`). Step, Play, Choices (Ask | Random), step back and the slider work as for DCN through an `OlRunText` registry (`simOlRuns.ts`, twin of `simDcnRuns.ts`) keyed by the net. Reset with unconstrained variables (D3a): under Ask, the existing input dialog (`SimInputDialog.tsx`) titled «Initial values», one row per free variable with its domain; under Random, a seeded draw; the chosen values appear in the trace as step 0 inputs. Play, the Clock and scenario replay must not block on the dialog (Random or recorded values).

## DOVE

Expected files (confirm in Phase 1, list all before editing): `frontend/src/components/editor-v2/sim/simBridge.ts` (`startOlRun`, dispatch on the `opsem` profile), new `simOlRuns.ts`, `simRunState.ts` (an exported shown-configuration reader if needed), `SimulationPanel.tsx` and `simLabels.ts` (At chip, pinned variables), `SimInputDialog.tsx` reuse at Reset, tests under `frontend/src/components/editor-v2/sim/__tests__/`. Exported unions grow by addition only. No change to `netStep.ts` or the Petri/DCN paths: their tests must stay green unchanged.

## COME

- Phase 1: `docs/discovery/discovery_2026-12-05_opsem_panel.md` (files with lines, the exact Reset dispatch, how DCN wires its nucleus and readers, how M1 objects of a model reach `compileOpsem`, risks, questions with `Recommended:`). Commit, then Phase 2 in cascade.
- Tests: Reset on a Tiny `gcd` model reaches Terminated with a = b = 4 after the expected number of steps; with the semantics broken, Reset refuses with the count; with free initials under Random two seeds give different initial values and the trace records them; step back restores the previous position and values. Mutations killed on assertions.
- Visual check on a probe at a free port (not 3000, 3001, 3003): Tiny metamodel imported from EBNF, profile Operational semantics, the Tiny semantics text, the `gcd` program; crop the panel at Reset, mid-run and at Terminated to `docs/discovery/crops/opsem_panel_*.png`, commit them.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, `npm run test` on `src/components/editor-v2/sim`, `src/model/simulation`, `src/model/opsem`, `src/model/objectLayer`. Pre-existing reds on the tip (check:docs log debt; vitest dataManagerPicker NAV2 and two dcnToEsm): note them, do not fix.
- No subagents, no background tasks; `git add <files>`; commit `feat(sim): run an operational-semantics language in the panel (P-2026-12-05-0426)`; provisional R-SIM row (header form copied from R-SIM-152); log entry; flip Status. Seal a handoff before the context ceiling.
- Final line: `Outcome: done | hard-stop | question | blocked`.
