# Prompt: the dcn_to_esm JjTL transformation on the drone (slice e4)

Prompt-ID: P-2026-11-30-2200
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-30 21:55: «ok» to merging slice e3 and launching e4, the `.jjtl` itself)
Lane: full
Depends: P-2026-11-30-2135
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnesm4`, branch `dcn-esm-e4`, cut from `dcn-esm-e3` at `72591d626` (it carries the
GeneratedESM and ranged drone fixtures; its merge to the trunk runs in parallel). Before anything else run `pwd` and
`git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`, `frontend/src/jjtl/CLAUDE.md`, the
last entries of `docs/log-inbox/dcn.md` (the e1, e2 and e3 entries fix the names and counts used below), R-DCN-45,
R-DCN-55..62 in `docs/decisions.md`, `frontend/src/jjtl/SPEC.md` §5.5 (Expression translation), §7.2 (`translate`,
host builtins), and `docs/discovery/discovery_2026-11-30_dcn_to_esm.md` §4-§7.

No subagents, no background tasks. One probe or test run per tool call. Commit as soon as the gates are green.

## Context

Architecture A' (R-DCN-55): the planner `frontend/src/model/dcn/dcnToEsm.ts` computes machines, states, transitions,
variables and events; it is handed to the executor as host builtins (slice e2); a `.jjtl` creates every target element
in GeneratedESM (fixture `frontend/scripts/probe/generated-esm-fixture.ts`, names in the e3 log entry), so the trace
links DCN elements to the generated ones. R-DCN-56: the planner returns guards and effects in the source vocabulary;
the `.jjtl` translates each with ONE `translate(term, map)` per `Expression`/`Action` binding, using the per-machine
map the planner returns (slice b). This is the point of the exercise for the paper: do not pre-translate in TS.

## COSA

1. **Host builtins adapter.** A small module next to the planner (for example `frontend/src/model/dcn/dcnToEsmBuiltins.ts`;
   search the name first) that turns a planner result into the host-builtin map the executor accepts: functions the
   rules call to enumerate machines of an object, states of a machine, transitions of a state, variables, events, and
   the translate map of a machine. JjEL values only (no store handles leak into the target).
2. **The transformation** `dcn_to_esm.jjtl` (put it where the repo keeps sample `.jjtl` files; if there is no such
   place, under `frontend/scripts/probe/`). Rules: the DCN model root to one `EsmModel`; one `Machine` per (object,
   viewpoint) and per object without viewpoint (R-DCN-51); `State`/`Initial`/`Halting` per planned state with
   `classes`; `Transition` per planned transition with `nextState` resolved through `unique` rules, `event`, `dcnEntry`,
   `guard := translate(<source guard>, <machine map>)`, `effect := translate(<source effect>, <machine map>)`;
   `Event` per event; `Variable` per variable with `domain`, `initial`, `object`, `feature`. Initial state per machine
   is the planner's.
3. **Probe** `frontend/scripts/probe/dcn-to-esm-probe.ts`: run the `.jjtl` on the ranged drone with the host builtins;
   MEAS: element counts equal the planner's (machines, states per machine, 11 Mode transitions, 12 variables, 12
   events); every guard strict-parses and every effect parses in the target mode; no untranslated `self.` left; the
   trace has one link per generated element back to a DCN element; the generated model conforms to GeneratedESM and
   compiles in the ESM profile with no defect; Reset gives Mode in Charging and Alert in Safe; one scenario step
   (the first step of `dcn-drone-run.ts`) gives the same classification on both nuclei.
4. Tests for the adapter in `frontend/src/model/dcn/__tests__/`.

Files: the adapter and its test, the `.jjtl`, the probe, `docs/log-inbox/dcn.md`. No change to `executor.ts`,
`dcnToEsm.ts` or the fixtures; if one is needed, stop and say why. Not critical zone.

## Gates

`npm run typecheck`; the new tests; `npx vitest run src/jjtl` and `src/model/dcn` once; the probe once;
`npm run check:docs`; `npm run build` once before the last commit.

## Closing

Entry in `docs/log-inbox/dcn.md` (format of `CLAUDE.md` §21.2) with the MEAS lines and two generated guards printed in
full (one Mode transition, one sensor self-loop). Commits by name: `feat(dcn): dcn_to_esm JjTL transformation
(P-2026-11-30-2200)`, `test(dcn): dcn_to_esm probe (P-2026-11-30-2200)`, then the log entry. Do not merge, do not push.
