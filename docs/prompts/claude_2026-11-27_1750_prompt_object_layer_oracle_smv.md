# Object layer, slice 4: the oracle:smv script, nuXmv verdicts and traces kept as fixtures

Prompt-ID: P-2026-11-27-1750
Chat: C-2026-11-27-1430
Status: eseguito 2026-11-27 · lane full · 8f3cdd3ed · gates green, mutation bench 5/5 · log entry in docs/log-inbox/object-layer.md
Lane: full (one script, fixtures and a test; one script line in frontend/package.json, no dependency)
Depends: P-2026-11-27-1705
Request: https://claude.ai/code/session_01DQt9R6Nqck63bNfjwzaS2Q
Front: object-layer

## COSA

Implement slice 4 of `docs/discovery/discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md` §11: an `oracle:smv` script that runs nuXmv on the goldens of the object layer and records its verdicts and traces, so that the normal suite checks them without nuXmv. It turns the parity runs done by hand in slices 1 and 2 (`docs/discovery/discovery_2026-11-27_object_layer_backend_slice1.md` §7, `docs/discovery/discovery_2026-11-27_object_layer_frontend_c_petri.md` §8) into a reproducible gate.

The pattern is `npm run oracle:bv` (R-BV-10, discovery D8): the suite generates the inputs, the `.mjs` script runs the external tool on them and writes the expected results to a JSON fixture, and the suite replays the fixture. The script cannot import TypeScript, so it works only on the `.smv` texts the suite already writes as goldens.

What the oracle records, for each golden under `frontend/src/model/objectLayer/__tests__/fixtures/`: the `check_fsm` verdict (total, deadlock states), the verdict of each `INVARSPEC`, `LTLSPEC` and `CTLSPEC`, and for each false property its counterexample as a list of states and inputs. Then, for the two lecture examples, the set of reachable states (as slice 2 measured: 12 and 10) and the result of replaying the example's scenario as a constrained trace.

What the test checks (`smvOracle.test.ts`), both directions of D7: the fixture verdicts are the ones the slice reports recorded, so a change in the back end that changes a verdict fails; and every recorded counterexample, translated back through the inverse name map of `smvNames.ts` and the back end, is a valid sequence for the simulator core (`netStep.ts`) or a valid object-layer execution for the fixtures with no simulator source.

## DOVE

Creates:

- `frontend/scripts/oracle/smv-nuxmv.mjs` (check whether `frontend/scripts/oracle/` exists and how the `oracle:bv` script is laid out; follow it)
- `frontend/src/model/objectLayer/__tests__/fixtures/smv-oracle.json`
- `frontend/src/model/objectLayer/__tests__/smvOracle.test.ts`

Touches: `frontend/package.json`, one line `"oracle:smv": ...` next to `oracle:bv`, no dependency. Nothing else. nuXmv is at `~/.local/bin/nuXmv` (2.2.0); the script takes the binary from `NUXMV` or the `PATH` and fails with a clear message when it is missing. Script messages in English. `npm run check:scripts` must pass (CLAUDE.md §17).

## COME

- Two-phase inside the session: a short Phase 1 that writes `docs/discovery/discovery_2026-11-27_object_layer_oracle_smv.md` (layout of `oracle:bv`, nuXmv commands and output format for verdicts, traces and reachable states, the counterexample format and its parse, regeneration determinism), then Phase 2 in cascade (RC-21/RC-25). Stop only for RC-26 items.
- Determinism: two regenerations must be byte-identical, as for `oracle:bv`. Record it.
- Mutation bench: break one verdict path of the back end (for instance drop the `idle` guard) and show the suite fails on the fixture; record it in the commit message.
- Gates through `node scripts/run-quiet.mjs`: `npm run typecheck`, `npm run build`, `npm run test` on `src/model/objectLayer`, `npm run check:scripts`.
- Context: every earlier lane of this front hit its ceiling near 200k within 9 to 13 minutes. Read files with offset/limit, keep output bounded, commit code as soon as the gates are green, and write the handoff with the exact headings (Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks) if you stop.

## Lane discipline

- No subagents, no background tasks. One probe run per tool call.
- `git add <specific files>` only, and `git commit -- <paths>`.
- Commit message: `feat(object-layer): oracle:smv, nuXmv verdicts and traces as fixtures (P-2026-11-27-1750)`
- Log entry in `docs/log-inbox/object-layer.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only commit.
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
