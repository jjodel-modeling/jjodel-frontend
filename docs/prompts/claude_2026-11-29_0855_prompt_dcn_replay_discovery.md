# Prompt: discovery of the DCN scenario replay that stops at step 1

Prompt-ID: P-2026-11-29-0855
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-29 08:43: «ok alle raccomandazioni»; ticket from P-2026-11-28-2025)
Front: dcn
Lane: discovery (read-only)
Status: eseguito 2026-11-29 · lane discovery · 5ea3a50bc

Worktree: `/Users/alfonso/jjodel-w-replay`, branch `dcn-replay`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-replay` on `dcn-replay`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-0855 · session <id>]` and ends with an `Outcome:` line (P16). No push. Change no tracked file except the report and its log entry; throwaway checks go under `/tmp`.

**Ownership.** The simulation engine and its panel belong to the simulation front (its chat holds R-SIM). This lane only measures and proposes; any fix is a separate lane agreed with that front.

## COSA

In the crossing example (`~/jjodel-demo-exports/dcn/dcn-crossing-objects.jjodel`, probe `frontend/scripts/probe/dcn-crossing-probe.ts`, check C-26), a saved DCN scenario is stored and offered after a reload, but its replay stops at step 1 with «the choice ns.switch() + Aspect::Red is not offered», before and after the reload. The suspicion (from reading, not measured) is `frontend/src/components/editor-v2/sim/simScenarios.ts:86`: the replay picks choices with the generic `netStep.candidates`, while a DCN run steps through its own nucleus (`simBridge.ts`, about lines 868-887).

Answer with measurements:

1. **Where the replay diverges.** The label the scenario stored for step 1, the labels the replay looks for, and the labels the DCN nucleus actually offers at that state; file and line for each.
2. **Why.** Is it the candidate source (generic net versus DCN nucleus), the label format (redefinition suffix `+ Aspect::Red`), the state the replay starts from, or more than one?
3. **Other nuclei.** Does replay work for Petri nets and statecharts with the same code path (run an existing scenario test or probe if there is one)? Is DCN the only broken case?
4. **Fix options.** At most three, with the files each touches, whether any falls in the critical zone (CLAUDE.md §3.1) or changes an exported interface, and how a test or probe would prove it. End with a single `Recommended:`.

## Discovery report (mandatory)

Save it as `docs/discovery/discovery_2026-11-29_dcn_scenario_replay.md` (goal, files read with full paths, findings 1-4 with file and line, dependencies and risks, questions for Alfonso and for the simulation front). Commit it alone, then this prompt's log entry in `docs/log-inbox/dcn.md` in a second commit. Then stop with `Outcome: hard-stop`.

## RIFERIMENTI

`docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md` §6-§7; the 2025 log entry and ticket in `docs/log-inbox/dcn.md`; `frontend/scripts/probe/dcn-crossing-probe.ts`.
