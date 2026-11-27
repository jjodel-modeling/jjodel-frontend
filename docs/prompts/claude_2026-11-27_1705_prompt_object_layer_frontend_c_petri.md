# Object layer, slice 2: front end C for the Petri nucleus, with nuXmv parity on the lecture examples

Prompt-ID: P-2026-11-27-1705
Chat: C-2026-11-27-1430
Status: eseguito 2026-11-27 · lane object-layer · dc1c9f93b
Lane: full (new files in the object-layer module, reads the simulator, no critical zone, no existing file modified)
Depends: P-2026-11-27-1630
Request: https://claude.ai/code/session_01DQt9R6Nqck63bNfjwzaS2Q
Front: object-layer

## COSA

Implement slice 2 of `docs/discovery/discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md` §11: front end C, which turns a compiled run of the Petri nucleus into an `OlProgram`, so that the back end of slice 1 (`frontend/src/model/objectLayer/`, merged as `d4bc36d95`) prints it as `.smv`.

Normative sources, in this order: `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §10 (R-OL-3..R-OL-8) and §9.3 (front end C); the two discovery reports `docs/discovery/discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md` (D1 to D4, D7, C1 to C6) and `docs/discovery/discovery_2026-11-27_object_layer_backend_slice1.md`; the rows R-OL-1..R-OL-8 of `docs/decisions.md`; the simulator spec `docs/spec/claude_spec_2026-09-13_computational_model.md` for what the step does. Read them before writing code.

The requirement is identity of transition systems (note §2): what the `.smv` allows is exactly what `netStep.ts` allows, including events and discard (R-SIM-16), `else` guards (R-SIM-25), inhibitors and weights, the marking as additive effects (R-OL-4), the bound and the unsafe halt routed to `halted` (R-OL-5), a run-time double assignment as a halt (R-OL-5), terminal places, and defective transitions exported as `en := FALSE` with a comment (R-OL-6).

## DOVE

Creates only:

- `frontend/src/model/objectLayer/fromCompiledNet.ts`: input is a structural type with the fields of `ModelRun` that it needs (`net`, `stc`, `snapshot`, guards, actions); it imports `model/simulation/` and `model/objectLayer/` only, never `codegen/` (discovery decision 2).
- `frontend/src/model/objectLayer/smvNames.ts`: element id to flat identifier and back, from element names, made unique, with fused transitions (`#`) and enum literals with spaces handled (discovery R3). If slice 1's naming in `olToSmv.ts` already covers it, extend through a new file rather than editing `olToSmv.ts`; if that is impossible, stop and ask.
- `frontend/src/model/objectLayer/olFold.ts`: constant folding over the frozen model (R-OL-7).
- `frontend/src/model/objectLayer/__tests__/fromCompiledNet.test.ts` and `__tests__/olFold.test.ts`: on `frontend/src/codegen/examples/petri-producer-consumer` and `turnstile`, loaded and compiled through `compileModelRun` (`frontend/src/codegen/target/js/access.ts`) in the test; tests may import `codegen/`, the module may not. The fold parity test compares `olFold.ts` with the JS printer's fold on both examples.
- Goldens of the two generated `.smv` files under `__tests__/fixtures/`.

No existing file is modified; if one must be, stop and ask. No new dependency, no `package.json` change (the `oracle:smv` script is slice 4).

## COME

- Two-phase inside the session: a short Phase 1 that writes `docs/discovery/discovery_2026-11-27_object_layer_frontend_c_petri.md` (the fields read from `ModelRun`, the mapping of each `CompiledNet` field to OL-Core, the naming rule, the cases of the two examples that exercise events, discard, `else`, weights, inhibitors, bound and terminal places), then Phase 2 in cascade (RC-21/RC-25). Stop only for RC-26 items.
- Parity, by hand in the session: for each example, replay its scenario in the simulator core (`netStep.ts` through the bench the discovery names in D7) and check that the same sequence of inputs is a trace of the generated `.smv` in `~/.local/bin/nuXmv` (for instance with `simulate` constrained by the inputs, or an `LTLSPEC` whose counterexample is the scenario). Then one property per example checked in nuXmv (an invariant on the marking, and `!halted` or its violation as the bound requires). Record verdicts and the replay in the Phase 1 report's closing section. A mismatch is a finding: report it, do not adjust the back end to hide it.
- Tests: each mapping rule has a test that a mutation of it kills; record the bench in the commit message.
- Gates through `node scripts/run-quiet.mjs` (CLAUDE.md §0.1): `npm run typecheck` exit 0, `npm run build`, `npm run test` on `src/model/objectLayer`.
- Context: the previous lane of this front hit its ceiling at about 200k. Keep tool output bounded, read files with offset/limit, and commit the code as soon as the gates are green.

## Lane discipline

- No subagents, no background tasks. One probe run per tool call.
- `git add <specific files>` only, and `git commit -- <paths>`.
- Commit message: `feat(object-layer): front end C for the Petri nucleus (P-2026-11-27-1705)`
- Log entry in `docs/log-inbox/object-layer.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only commit.
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
