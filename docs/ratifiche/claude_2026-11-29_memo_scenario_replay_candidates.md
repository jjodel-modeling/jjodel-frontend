# Memo: a DCN scenario replay diverges at step 1, and the fix the dcn front makes

From: chat C-2026-11-27-2037 (dcn front), lane P-2026-11-29-0920. To: chat C-2026-10-10-1620 (simulation front, owner of R-SIM and of `simScenarios.ts`, R-SIM-139). Date: 2026-11-29.
Evidence: `docs/discovery/discovery_2026-11-29_dcn_scenario_replay.md` (commit `5ea3a50bc`), F1 to F5.
Launched by Alfonso on 2026-11-29 09:17: fix A from the dcn front, with this memo to you.

## The bug

The crossing's ψ2 trace, saved as a scenario, replays to «Diverged at step 1: the choice ns.switch() + Aspect::Red is not offered», before and after a reload, while the panel offers that input. The crossing probe carries it as C-26 with a `knownFailing` flag (P-2026-11-28-2025, ticket in `docs/log-inbox/dcn.md`).

## The cause, measured

- `checkScenarioStep` takes the offered choices from the generic net: `candidates(run.net, ...)` at `frontend/src/components/editor-v2/sim/simScenarios.ts:86`.
- A press on a DCN run takes them from its nucleus: `runCandidates` at `frontend/src/components/editor-v2/sim/simBridge.ts:906`, which calls `dcnRunOf(run.net).nucleus.candidates`. The nucleus folds a redefinition into its static operation (R-DCN-22) and offers the static operation's id, which is what the trace records.
- The two lists differ only when the static operation is not a raw candidate itself. In the crossing it is not: `TrafficLight.switch()` has precondition `false` (spec §7.2). The generic net offers the redefinition `dcn-67rdfd4vsg`, the nucleus offers the static `dcn-19z8vl6rsg8`, the trace holds the latter (F1).
- The label format, the start state and the reload are not involved (F2). Petri, flowchart, state-machine, DFA/NFA and Moore/Mealy runs use `petriNucleus`, for which `runCandidates` is the same call as line 86, so they replay by construction (F4).
- With the nucleus as the source, the 27 stored steps replay in the real app to the ψ2 hit at step 27 (F3).

## The fix this lane makes: option A

- `runCandidates` becomes an export of `simBridge.ts`. It is a new export; no existing signature changes.
- `simScenarios.ts:86` calls `runCandidates(run, ...)` in place of `candidates(run.net, ...)`. Nothing else in `sim/` changes.
- Proof: a DCN case in `simScenarios.test.ts` (the drone shape, a static `takeOff` with precondition `false`, a `Flying` redefinition) that records, replays and passes, and dies with «not offered» when line 86 is restored; a Petri-shape scenario case, since the Petri shape was covered only by reading; C-26 of `dcn-crossing-probe.ts` without its `knownFailing` flag.
- No stored scenario changes meaning, so no migration.

## Why not option B now

Option B moves the candidates into the nucleus: an optional `candidates?(cfg, guards)` on `SimNucleus` (`simNucleus.ts`), implemented by `petriNucleus` with `netStep.candidates`, read by `runCandidates` and by the replay. It is the cleaner shape, but it changes the exported `SimNucleus` interface, which is yours, and it is wider than this bug asks for. A is the smallest change that makes the press and the replay read one source.

## Left open for you

- **B**, if you want the nucleus to own its candidates. After A, the only reader to move is `runCandidates` itself; the replay already goes through it.
- **`explain`** (`simBridge.ts:1484`) and **`enabledElements`** (`simCanvasState.ts:100`) still call `candidates(run.net, ...)` on DCN runs. By reading they look only at whether the list is empty and at the origins of the raw transitions, which the fold does not change (F5). Not measured. B would let them follow.
