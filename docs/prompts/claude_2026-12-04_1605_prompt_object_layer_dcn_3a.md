# Object layer, slice 3a: front end C for the DCN nucleus, ranged drone under Interleave, with nuXmv parity

Prompt-ID: P-2026-12-04-1605
Chat: C-2026-12-04-1527
Status: eseguito 2026-12-04 · lane ol-dcn-3a · ecbf24e1a, 0f4fe4f8a · jjel import (qualifyBareNames) accepted after the fact
Lane: full (new files in the object-layer module, reads the DCN nucleus, no critical zone, no existing file outside the module modified)
Depends: P-2026-12-04-1535 (haltWhen, haltUnless, branch ol-halts at 2588802c7, merged into this branch at its start, and into the trunk separately), ratification P-2026-12-01-0650
Request: https://claude.ai/code/session_01DQt9R4ye5mgEuo3QAonver
Front: object-layer

## COSA

Implement slice 3a of the object layer: front end C for the DCN nucleus, which turns a compiled DCN run into an `OlProgram`, so that the existing back end prints it as `.smv` and nuXmv checks it. The requirement is identity of transition systems (note §2): what the `.smv` allows is exactly what `dcnStep.ts` allows under Interleave on the ranged drone.

Scope of 3a, as recommended in `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §5 and ratified on 2026-12-01: the ranged drone, Interleave only, no redefinition (the drone declares none). Redefinitions are slice 3b, Sync is slice 3c (after C7 reaches the trunk); do neither here.

What the front end must cover, per R-OL-10..12, R-DCN-63..65 and the rewritten §9.4 table of discovery §1:
- One operation per invocation; operations of dynamic classes enabled by the inlined classification of their class (`self.in(V::D)` replaced by the folded invariant), static operations through generalization, monitors on the tick event (`dcn-tick`).
- Slot reads and writes rewritten to `StateAccess`; dormant slots exist as variables; enumerations mapped to `.smv` enums (with the naming rules of `smvNames.ts`).
- Halts: `domain` (range) through R-OL-5; `unclassified` and `ambiguous` as `haltUnless` predicates on the post-state (A2, merged in the previous slice); a run-time double write as `haltWhen` (A1); halt order only matters for mapping a counterexample back to a reason. `halted` stays one boolean.
- Unwritten attributes (`vmax`, the sensor readings, `chargeRate`) fold to constants (R-DCN-6 narrowed, discovery question 6); sensor readings are not environment inputs (question 7).
- Coherence: φ and the two ψ patterns as properties, per R-OL-12 (bounded properties count fired steps only, guarded by `!halted`); check first in `dcnCoherence.ts` whether a discard is a committed step and write the answer in the discovery report.

Normative sources, in this order: `docs/decisions.md` rows R-OL-1..R-OL-16 and R-DCN-63..R-DCN-65 (read them whole); `docs/ratifiche/claude_2026-12-01_memo_dcn_to_object_layer.md`; `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §1 to §5 and §9; `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §9.4 and §10; `docs/discovery/discovery_2026-12-04_object_layer_halts.md`. Where an R- row and this prompt disagree, the row wins: write it in the report and follow the row.

## DOVE

Creates only:
- `frontend/src/model/objectLayer/fromDcnRun.ts`: pure, input a `DcnStepModel` and a `SimSnapshot` built by the caller (R-OL-8); imports `model/simulation/` and `model/objectLayer/` only, never `codegen/`.
- Tests under `frontend/src/model/objectLayer/__tests__/` (for instance `fromDcnRun.test.ts` and an oracle test in the shape of `smvOracle.test.ts`), goldens under `__tests__/fixtures/`.
- The ranged drone export committed as a fixture (discovery question 8): copy `~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel` to `frontend/scripts/probe/fixtures/` next to `scene_3_DemoESM.jjodel`, and a reduced copy (distance 0..10, battery 0..20) for the reachable-set test, built in the test or committed as a second fixture.

May modify only, if strictly needed: `smvNames.ts`, `olFold.ts` (adding, not changing behaviour for existing programs: existing goldens stay byte-identical), and `frontend/scripts/probe/dcn-drone-ranged-fixture.ts` to read the committed fixture by default (keep `DCN_FILE` working). Nothing in `model/simulation/`, `jjel/`, `codegen/`; if one must change, stop and ask. No new dependency, no `package.json` change.

## COME

- Two-phase inside the session (RC-21/RC-25): a short Phase 1 that writes `docs/discovery/discovery_2026-12-04_object_layer_dcn_3a.md` (objective; files read with paths; the fields of `DcnStepModel` and the snapshot read; the mapping of each DCN concept to OL-Core with the rows of §9.4; how unclassified and ambiguous become `haltUnless`; the discard question of `dcnCoherence.ts`; the expected state space; risks; open questions with a `Recommended:` answer each). Then Phase 2 in cascade. Stop only on a question whose answer is outside this perimeter.
- Parity, in the session, with `~/.local/bin/nuXmv`: on the full ranged drone, nuXmv verdicts for `INVARSPEC !halted` (expected false: `unclassified` is reachable through `rampDown`, per discovery §5) and for φ and ψ, each counterexample replayed on `dcnNucleus` under Interleave with the same halt or the same violation at the same step; on the reduced copy, the reachable set of the `.smv` equal to a breadth-first search of `dcnNucleus` over all events and argument values. Record commands, verdicts and state counts in the commit body. If the full drone is too slow for vitest, keep it as a probe and the reduced copy in vitest, and say so.
- Tests: each mapping rule has a test that a mutation of it kills; record the bench in the commit message.
- Gates through `node scripts/run-quiet.mjs` (CLAUDE.md §0.1): `npm run typecheck` exit 0, `npm run build`, `npm run test` on `src/model/objectLayer` and `src/model/simulation/dcn`. Load from other sessions may be high: rerun a timed-out suite alone before calling it red; with load above 40, wait.
- Context: lanes of this front hit the 200k ceiling in 7 to 13 minutes. Read files with offset/limit, keep tool output bounded, commit code as soon as the gates are green, seal a handoff before the ceiling.

## Lane discipline

- No subagents, no background tasks. One probe run per tool call; check for orphan tsx after a probe.
- `git add <specific files>` only, and `git commit -- <paths>`.
- Commit message: `feat(object-layer): front end C for the DCN nucleus, ranged drone under Interleave (P-2026-12-04-1605)`
- Log entry in `docs/log-inbox/object-layer.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only commit, after the chat's GO.
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
