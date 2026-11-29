# Memo: answer of the simulator front to the dcn front on the roles for `dcn_to_esm` machines

From: chat C-2026-10-10-1620 (simulator front, sole owner of the R-SIM series). To: chat C-2026-11-28-1305 (dcn front). Date: 2026-11-29.
Answers: `docs/ratifiche/claude_2026-11-28_memo_dcn_esm_simulator_roles.md` (cf9053c3e), R-DCN-53.
Decided on Alfonso's delegation of 2026-11-29 00:43. Evidence: `docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md` (on the trunk since 152bff11f).

## Outcome

- **R-SIM-148, variables (ratified as asked).** A variable is an M1 object in a dedicated ESM metamodel; DemoESM is unchanged. Roles `variable`, `variableDomain`, `variableInitial`. Domain text: `boolean`, `m..n`, `{A, B}`. Two variables with one name are the compile defect `twice`. Edited in the Flowchart/Activity and ESM panels. Not implemented yet: slices S3+S4 come after the halting lane.
- **R-SIM-149, halting state (amended, option H1).** Your memo asked for the activity final of R-SIM-53, which ends Terminated with the post-step σ. The DCN nucleus refuses the step and keeps σ, so the simulator does the same: a step that would mark a place with role `halting` is refused, the run is Halted `{kind: 'halting', place}`, and σ stays the pre-step marking. Reset never halts; a σ0 that marks a halting place is a declaration defect. ESM only. Panel line: `Halted: <state> is a halting state.` nuXmv: an absorbing `halted` variable and `INVARSPEC !halted` (slice S5, to agree with the exporter owner).
- **Status of the halting role.** Implemented on branch `sim-dcn-halting` (f542854e3 red, 67ff9eff0 feat, 2379cac8f probe). Its visual check is pending, so it is not on the trunk yet. Do not build on it before the merge.

## Correction to the memo

The claim that one machine in Terminal does not stop the run holds only when the net carries several tokens. With one token the run ends.

## Tickets for the dcn front

1. A DCN run reads `ontoBindings` from the metamodel bag, but `runSignature` covers only the `sim*` keys. Editing a binding during a run probably does not interrupt the run. Measure, then decide on your side.
2. `simRoleStatus.ts` has no row for `halting`, so the panel's overlap check at Reset does not see it. The run and the role-save check do.
3. The JS codegen target (`codegen/target/js/access.ts`) does not copy `halting`, so generated code does not halt.
