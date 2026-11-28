# Prompt: discovery for the DCN traffic-light example

Prompt-ID: P-2026-11-28-1510
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso approved the traffic-light model at 15:02)
Front: dcn
Lane: discovery (read-only)
Status: eseguito 2026-11-28 · lane discovery · 9b7868b0e

Worktree: `/Users/alfonso/jjodel-w-crossing`, branch `dcn-crossing`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-crossing` on `dcn-crossing`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-1510 · session <id>]` and ends with an `Outcome:` line (P16). Run tests in the foreground, never as a background task. No push.

## COSA

Read-only discovery for the second DCN example, specified in `docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md`. Answer the four open points of its §6 with measurements, not opinions: run the existing unit tests, and write throwaway checks under `/tmp` if you need them (never in the tree). Change no file under `frontend/`.

1. **Navigation over links.** Does an expression of a coherence constraint, an invariant or a precondition navigate an association to another instance (`self.ns.color`, `self.ns.in(Aspect::Green)`)? Measure it in three places: JjEL evaluation in the simulator (`frontend/src/model/simulation/dcn/`, among them `dcnCoherence.ts`), the well-formedness checks W1..W6, and the nuXmv export. For each place: supported, not supported, or supported with a restriction, with the file and line that decide it. If something is missing, say what a lane would have to change and whether that change falls in the critical zone (CLAUDE.md §3.1).
2. **The other light.** Propose how `Red.switch()` reaches the other light of its intersection (an opposite association, a self-association `opposite`, or another form that what you measured in point 1 allows), with a single `Recommended:` answer.
3. **Conditional assignment in monitors.** Does a monitor or operation body accept a conditional expression (decrement only when above 0)? If not, what is the cheapest correct form within the current language?
4. **Scenarios.** Can a scenario drive `arrive()` faster than departures so that ψ2 fires? Point to how the drone fixture does it (`frontend/scripts/probe/dcn-drone-fixture.ts`, around the coherence keys `lowBatteryPersistence` and `lowBatteryResponse`).

Then give the plan for Phase 2: the files of a fixture `frontend/scripts/probe/dcn-crossing-fixture.ts` built on the drone fixture, the exports `~/jjodel-demo-exports/dcn/dcn-crossing.jjodel` and `dcn-crossing-objects.jjodel`, and the checks its probe runs. If point 1 shows an engine gap, the plan has two lanes: the engine change first, the example after.

## Discovery report (mandatory)

Save the report as `docs/discovery/discovery_2026-11-28_dcn_crossing_example.md` (create `docs/discovery/` if missing). Minimum content: goal, files read with full paths, findings per open point, dependencies and risks, questions for Alfonso. The hard stop is not complete until the report is written and committed (`git add` of that file only), together with this prompt's log entry in `docs/log-inbox/dcn.md`. Then stop with `Outcome: hard-stop` and wait.

## RIFERIMENTI

`docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md`; `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md` §3, §5, §6, §9; `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md`; `docs/decisions.md` R-DCN-1..R-DCN-44; `frontend/scripts/probe/dcn-drone-fixture.ts`.
