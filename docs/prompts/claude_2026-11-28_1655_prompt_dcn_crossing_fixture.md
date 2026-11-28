# Prompt: the DCN traffic-light example, fixture, exports and probe

Prompt-ID: P-2026-11-28-1655
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 16:52: «ok alle raccomandazioni», example before the nuXmv exporter, five spec amendments)
Front: dcn
Lane: full (Phase 2 of P-2026-11-28-1510)
Status: eseguito 2026-11-28 · lane full · 9ff329a9f · verifica visiva passata 2026-11-28

Worktree: `/Users/alfonso/jjodel-w-crossing`, branch `dcn-crossing`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-crossing` on `dcn-crossing`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-1655 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task. No push.

**Perimeter.** Probe scripts and exports only. No file under `frontend/src/` changes; if the example needs an engine or IR change, stop and report what and where. `frontend/scripts/probe/dcn-drone-fixture.ts` and `dcn-class-viewpoint-probe.ts` stay byte for byte as they are: the drone keeps its 40/0 and 14/0. Before you introduce a new exported identifier, grep that it is not taken.

## COSA

Build the second DCN example as specified in `docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md`, §2 to §5 as amended by §7. Read §7 first: it overrides the earlier sections where they differ. Read the discovery `docs/discovery/discovery_2026-11-28_dcn_crossing_example.md` and the throwaway test it ran (`~/.jjodel-lanes/P-2026-11-28-1510/dcnx-throwaway/`), which already showed φ1 and ψ2 firing in the simulator.

1. **Fixture** `frontend/scripts/probe/dcn-crossing-fixture.ts`. Copy the generic parts of the drone fixture (metamodel construction, the DCN metaclasses, the «DCN class diagram» viewpoint wiring through `CLASS_VIEWS`, export saving) into the new file or into a small shared helper under `frontend/scripts/probe/`; if you extract a helper, the drone fixture does not import it in this lane. Model: `Intersection` with `night` and the associations `ns`, `ew`; `TrafficLight` with `color`, `timer`, `queue`, `fault` and the self-association `opposite`; viewpoints Aspect, Mode, Demand with their dynamic classes, monitors, the redefinitions of `arrive()` and `switch()`; the coherence constraints φ1, ψ1, ψ2, ψ3.
2. **Exports**: `~/jjodel-demo-exports/dcn/dcn-crossing.jjodel` (metamodel and class viewpoint) and `~/jjodel-demo-exports/dcn/dcn-crossing-objects.jjodel` (one intersection, `ns` and `ew` linked as `opposite`, both red, queues 0, timers 0, `night` false, `fault` false).
3. **Probe** `frontend/scripts/probe/dcn-crossing-probe.ts`, numbered checks C-1.., each printed pass/fail with a final `n/m`:
   - **Well-formedness**: W1..W6 report no problem on the metamodel.
   - **Class diagram**: the same acceptance as K-1..K-11 of the drone probe, applied to the crossing (viewpoints outside the static class, one hollowTriangleBar edge per viewpoint, no edge crossing a box, no text clipped).
   - **Normal run**: a scenario of `switch` presses and ticks that cycles both lights through R, G, Y at least twice; φ1, ψ1, ψ3 never hit; Demand reports unclassified while queues are short and the run does not halt.
   - **ψ2 hit**: the scenario of the discovery (one `switch`, 6 `ew.arrive`, 20 ticks, or an equivalent you measure) gives a ψ2 watch hit; report the step.
   - **ψ3**: setting `fault` on a green light ends its green within 2 ticks with a `switch`; no ψ3 hit.
   - **φ1 demo**: with the opposite-red guard removed from `Red.switch()` in a copy of the model held only in memory (never exported), φ1 hits. This proves the constraint is live.
   - **Scenario round trip**: save the ψ2 scenario, reload it, replay it, and get the same hit at the same step. If saving or replaying a DCN scenario does not work, report it as a finding with file and line, mark the check as known-failing, and do not fix the engine.
4. **Crops** for Alfonso, light theme, under `~/.jjodel-lanes/P-2026-11-28-1655/crops/`: the whole class diagram; the object diagram during the normal run with one light green; the moment of the ψ2 hit with the watch visible.

## Gates

typecheck, typecheck:scripts, vitest (the same 3 files red at import as on the trunk are known), build, check:docs, check:agents, check:scripts, check:addonly. Probes, with dev servers of your own on free 30xx ports other than 3000, 3001, 3003, 3005: the new crossing probe, plus the drone fixture (40/0) and `dcn-class-viewpoint-probe.ts` (14/0) to show they are untouched. The machine was overloaded this afternoon (load average 400): run one dev server at a time and stop it when done.

## Hard stop

Commit in this order, each with its own `git add <files>`: the fixture and probe; the exports are outside the repo and are not committed. Append this prompt's log entry to `docs/log-inbox/dcn.md`. Then stop with `Outcome: hard-stop` and a report: shas, the probe table, the ψ2 step, the scenario round-trip result, the crop paths, the gate table. Wait for the GO: the Status flip comes after Alfonso has seen the crops.

## RIFERIMENTI

`docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md` (§7 first); `docs/discovery/discovery_2026-11-28_dcn_crossing_example.md`; `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md` §5, §6, §7; `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md`; `frontend/scripts/probe/dcn-drone-fixture.ts`; `frontend/scripts/probe/dcn-class-viewpoint-probe.ts`; R-DCN-1..R-DCN-44, R-GV-19..R-GV-23.
