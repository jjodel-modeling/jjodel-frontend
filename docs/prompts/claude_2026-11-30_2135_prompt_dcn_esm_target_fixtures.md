# Prompt: GeneratedESM target metamodel and the ranged drone copy (slice e3)

Prompt-ID: P-2026-11-30-2135
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-30 21:33: «riprova» after R-SIM-148 landed on the trunk; slices e3-e4 of dcn_to_esm were waiting for it)
Lane: full
Depends: P-2026-11-30-2114
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnesm3`, branch `dcn-esm-e3`, cut from `alfonso-frontend-jjtl` at `fe964f0d5` or
later. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Check that
`frontend/src/model/dcn/dcnToEsm.ts` exists and that `modelGlobals` is on the trunk (`grep -rl modelGlobals
frontend/src`); if not, stop. Read `CLAUDE.md`, the last entries of `docs/log-inbox/dcn.md`, R-DCN-55..62 and
R-SIM-148/149 in `docs/decisions.md`, and `docs/discovery/discovery_2026-11-30_dcn_to_esm.md` §2, §3, §6, §7, §9.

No subagents, no background tasks. One probe or test run per tool call. Commit as soon as the gates are green.

## Context

Slice e3 of the report's plan: the target side the `.jjtl` of e4 will write into, and the source model it will read.
R-DCN-57: one root `EsmModel` holding machines, events and variables. R-SIM-148 (now on the trunk): variables are M1
objects of a class bound to the `variable` role with `variableDomain` and `variableInitial`, domain text `boolean`,
`m..n` or `{A, B}`. R-SIM-149: role `halting` (`simHalting`) refuses the step and keeps the pre-step σ; a halting place
marked at Reset is a defect. R-DCN-62: ranged drone copy with distance 0..100, speed 0..15, wind 0..30, temperature
-20..50, rain 0..10; `power` stays a variable with domain `-1..15` (R-DCN-58). The report's §2 proposes the classes;
the planner's output (`dcnToEsm.ts`) fixes what the `.jjtl` will need to write: read it and align the metamodel to it.

## COSA

1. **GeneratedESM fixture.** A fixture script under `frontend/scripts/probe/` (follow the shape and helpers of the
   existing ESM and DCN fixtures; name it after a global search for collisions) that builds a metamodel
   `GeneratedESM`: DemoESM's classes kept (State, Initial, Terminal, Transition with `guard: Expression`,
   `effect: Action[0..*]`, `nextState`, `event`; Event), plus `EsmModel` (root, contains machines, events, variables),
   `Machine{name, object, viewpoint, states: State[*] composition}`, `Halting extends State{reason}` bound to
   `simHalting`, `Variable{name, domain, initial}` bound to `variable`, `variableDomain`, `variableInitial`, and the
   provenance attributes of §2 (`State.classes`, `Transition.dcnEntry`, `Variable.object`, `Variable.feature`). Bind
   every sim role the ESM profile needs, the same way DemoESM does; DemoESM itself is not changed.
2. **Ranged drone copy.** A fixture (or a function in the drone fixture module that returns a ranged copy, whichever
   is the smaller diff; never edit the plain drone) declaring the R-DCN-62 ranges the way R-DCN-48 reads them (find
   how the planner reads a range and declare it that way).
3. **Probe** `frontend/scripts/probe/dcn-esm-target-probe.ts`: (a) the empty GeneratedESM loads and `simRoleStatus`
   reports every needed role bound, no overlap defect; (b) a hand-built two-machine model in GeneratedESM with two
   variables and one halting state compiles, simulates three steps in Interleave, reads the variables through
   `modelGlobals`, and halts with `{ kind: 'halting' }` keeping σ when a step reaches the halting state; (c) the
   planner (`dcnToEsm`) on the ranged copy returns no defect and the counts of the e1 log entry (Mode 6 states, 11
   transitions; Alert 4 states, 0 transitions; four sensor machines with two self-loops; 12 variables). Print MEAS
   lines.

Files: the fixture(s), the probe, `docs/log-inbox/dcn.md`. If a role binding needs a change outside these files, stop
and say so. Not critical zone.

## Gates

`npm run typecheck`; the probe once; the tests of `frontend/src/model/dcn/` once; `npm run check:docs`.

## Closing

Entry in `docs/log-inbox/dcn.md` (format of `CLAUDE.md` §21.2) with the MEAS lines and the exact class and feature
names of GeneratedESM (e4 will be written against them). Commits by name: `test(dcn): GeneratedESM target and ranged
drone fixtures (P-2026-11-30-2135)`, then the log entry. Do not merge, do not push. Final message: the class and
feature list of GeneratedESM, the role bindings, the MEAS lines.
