# Halting role for generated machines, with the codec fill-in for late roles (R-SIM-149)

Prompt-ID: P-2026-11-29-0056
Chat: C-2026-10-10-1620
Request: https://claude.ai/code/session_01CjZSPxRbbXhjGTtAKkf96c
Front: simulator
Lane: full (Phase 2 of P-2026-11-28-2245; touches netStep.ts, rule 5, by Alfonso's delegation in R-SIM-149)
Depends: none
Status: da eseguire

Protocollo: docs/PROTOCOL.md (clausole P1..P16 applicabili, tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-dcnhalting`, branch `sim-dcn-halting`, created from the trunk commit that adds this file, `frontend/node_modules`
symlinked (P14). Before anything else, check four things. `pwd` is the worktree. The branch is `sim-dcn-halting`. `git status` is
clean. `git log -1 --format=%H` equals `git log -1 --format=%H -- <this prompt file>`. Otherwise stop with
`Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-11-29-0056 · session <id>]`. Every final message ends with
`Outcome: done | hard-stop | question | blocked`. Every question with a recommendation carries `Recommended: <one line>`.
Do not touch the `Status` line. Unattended: Alfonso said «decidi tu in /lane auto»; a question with a recommendation
inside the perimeter of this lane is answered by the owner chat as recommended. Keep the session lean: read only what
each step needs, so a context stop leaves a usable handoff.

## COSA

Slices S1 and S2 of `docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md` §6, as R-SIM-149 fixes them (read the row
in `docs/decisions.md` and §2, §3, §5 of the report first; the row wins where the report's draft differs).

1. **S1, codec fill-in.** In `profileCodec.ts`, a declared list of late roles that a stored user profile may lack: a
   missing late role decodes `off` and re-encodes without it, generalising the existing `DCN_OFF`. Old JSON round-trips
   byte-identical.
2. **S2, the halting role (option H1).** Role `halting` (`simHalting`, node sort) in `roleCatalog.ts`, read by
   `stcFromRoles.ts` and `netCompile.ts` (the halting places of the compiled net, by kind-of, `null` without the role);
   in `netStep.ts`, after every other halt of the step, a step whose post-marking marks a halting place returns `halted`
   with `{ kind: 'halting', place }` and the configuration as it was (σ and marking pre-step); `HaltReason` gains the
   literal (rule 11). A halting place marked in σ0 is a declaration defect at Reset; Reset never halts. Profiles: `edit` in
   Extended state machine, `off` elsewhere (`simProfiles.ts`). Panel line through `haltMessage` in `simBridge.ts`:
   `Halted: <state> is a halting state.`. Coverage counts the halted step's selector as reaching the halting state.
   Overlap: the role shares the node sort with Terminal, Accepting, Activity final with no defect.
3. The `.smv` side (S5) is not in this lane.

## Tests and gates

Tests first, red at the base: the Tank of the report's probe as a fixture (step 5 `halted`, level kept at 2, status
`Halted`); a halting place in σ0 (defect, Reset not halted); a firing that marks a halting place and another place (the
whole step refused); a stored user profile without the role (decodes `off`, re-encodes byte-identical); mutants: σ′
kept, the check placed before the domain halt, the role read in a profile where it is `off`. Parity: the four demo scenes
byte-identical (`frontend/scripts/probe/sim-verif-bench.ts` paths) and the simulation suites unchanged apart from the new
tests. Then typecheck (baseline), vitest, build, `check:docs`, `check:addonly`.

## Visual contract

- Now: a generated machine that reaches its unclassified state ends `Terminated` or keeps running.
- Then: the run reads `Halted: <state> is a halting state.` on the halt line, σ as before the step, nothing moves
  (R-SIM-63, R-SIM-65).
- Probe on a port 3080-3099 (never 3000, 3001, 3003; check `lane-run ports`), lean, at most two retries: the Tank in the
  app, Reset, the inputs of the report up to the halt; the halt line and Step's top unchanged. Crops at 600 px in
  `~/.jjodel-lanes/P-2026-11-29-0056/crops/`: `halt_line_600.png`, `roles_dialog_600.png` (the ESM roles dialog with the new
  row).

## DOVE

`profileCodec.ts`, `roleCatalog.ts`, `stcFromRoles.ts`, `netCompile.ts`, `netTypes.ts`, `netStep.ts`, `simProfiles.ts`
(all under `frontend/src/model/simulation/`), `simBridge.ts` and the coverage reader under
`frontend/src/components/editor-v2/sim/`, `bindingCompat.ts` only to add the new role's context entries, their tests, a
probe under `frontend/scripts/probe/`, one entry in `docs/log-inbox/simulation.md`. List the files before editing (P6).

## COME

Commits: `test(sim):`, `feat(sim):` (S1 and S2 may be two), `chore(probe):`, then, after the owner chat's GO, the closure
docs commit with the log entry. Explicit pathspec and the `Model:` trailer on every commit. No push, no merge.

## HARD STOP

If a step needs a file of CLAUDE.md §3.2 or `editor-v2/problems/`: stop before editing, `Outcome: question`. After the
code commits and the probe: `Outcome: hard-stop` (visual check due).

## RIFERIMENTI

`CLAUDE.md` §3 and §21. `docs/PROTOCOL.md` P6, P13, P16. In `docs/decisions.md`: R-SIM-16, R-SIM-29, R-SIM-53, R-SIM-63,
R-SIM-68, R-SIM-140, R-SIM-149, R-DCN-2. The spec §3.4 and §8.
