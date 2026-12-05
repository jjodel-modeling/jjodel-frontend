# D4, pure part: nuXmv counterexample to scenario, scenario codec fields (lane L6a)

Prompt-ID: P-2026-12-05-0450
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane sim-opsem-cex · 295401f65
Lane: full (pure converter plus scenario codec, no UI, no critical zone)
Depends: on the trunk: the OL nucleus, `opsemToSmv`. The panel run (lane L2, P-2026-12-05-0426) runs in parallel; the menu items and replay wiring come in a later lane once L2 is merged. Memo D4 (ratified 2026-12-05 00:31). Report `docs/discovery/discovery_2026-12-05_opsem_simulator.md` §3.5, §3.6 item 5, §4 L6.
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: simulator

Note: Alfonso suspended the ownership rules for tonight (2026-12-05 02:07) and delegated the UI choices; every `Recommended:` of the report is adopted; the UI choices are provisional.

## COSA

Two actions in the overflow menu of the Simulation panel's M1 face, for an OL run: «Export to nuXmv…» downloads the `.smv` of the run's program (the browser cannot run nuXmv) with the OL-name table embedded as a comment header so a later load can map names back; «Load counterexample…» accepts nuXmv's text trace (paste or file), parses it and saves it as a scenario. Port `parseTrace` from `frontend/scripts/oracle/smv-nuxmv.mjs` and `stepsOf` from `frontend/src/model/objectLayer/__tests__/smvOracle.test.ts` into a pure `frontend/src/model/objectLayer/counterexample.ts` (check the name unused), and make the old test and script use it. `ScenarioRecord` gains two optional, additive fields: `initial` (values of the unconstrained variables in the trace's first state, D3a, given to the Reset chooser on replay instead of asking or drawing) and `loop` (the step where nuXmv's lasso starts; the timeline marks it, replay ignores it). Steps: per nuXmv input, the selector is the OL net transition id of the operation instance `sel` names (stable ids from the nucleus), `idle` a quiescence step, cut at the first halted state. Replay positions the run at the first state and lets the user step with the existing slider and step back.

## DOVE

New `counterexample.ts` and tests; `frontend/src/model/simulation/scenarioCodec.ts` (additive fields), `smvOracle.test.ts` and `scripts/oracle/smv-nuxmv.mjs` only to route through the port; also a pure `exportOlSmv(program)` helper returning the `.smv` text with the OL-name table as a comment header (beside `counterexample.ts`). Do NOT touch `simBridge.ts`, `SimulationPanel.tsx`, `simScenarios.ts` or any UI file: L2 is changing them now. No VersionFixer step (fields optional).

## COME

- Phase 1: `docs/discovery/discovery_2026-12-05_opsem_counterexample.md` (files and lines, scenario codec and replay today, the name table, risks, questions with `Recommended:`). Commit, then Phase 2 in cascade.
- Tests: with `~/.local/bin/nuxmv` produce the counterexample of `F (pc = done & a = b)` on `gcd` without initials (as the opsem oracle does), convert it, replay its scenario steps on the OL nucleus directly, reach the lasso; the codec round-trips `initial` and `loop` and decodes old records unchanged. Mutations killed on assertions.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, tests on `src/model/objectLayer`, `src/model/simulation`, `src/components/editor-v2/sim`, `src/model/opsem`. Pre-existing reds (check:docs; check:addonly from 441b28217; vitest dataManagerPicker NAV2 and two dcnToEsm): note, do not fix.
- No subagents, no background tasks; `git add <files>`; commit `feat(object-layer): nuXmv counterexamples as scenarios, pure part (D4, P-2026-12-05-0450)`; provisional R-SIM row; log entry; flip Status. Seal a handoff before the context ceiling.
- Final line: `Outcome: done | hard-stop | question | blocked`.
