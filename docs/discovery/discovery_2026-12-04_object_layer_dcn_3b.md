# Discovery: object layer slice 3b, redefinitions in the DCN front end C (bench model with `land`)

Prompt: P-2026-12-04-1737 (`docs/prompts/` file of commit `ce9d75173`), chat C-2026-12-04-1527. Phase 1 of a
two-phase lane run in cascade (RC-21/RC-25). Tree `ol-dcn-3b` (worktree `jjodel-w-oldcn3b`), HEAD `ce9d75173`.
Executor: Claude Opus 5.5. This report is a set of hypotheses with evidence, not a reference: read the files again
downstream.

## 1. Objective

Extend `frontend/src/model/objectLayer/fromDcnRun.ts` (3a) to redefinitions under R-OL-10: one operation per
invocation, `pre` = static guard ∨ each redefinition's (class invariant ∧ precondition), each write gated by its own
contribution's guard, a double write of two active contributions halting through `haltWhen` (A1, R-OL-11). Prove
nuXmv parity with `dcnNucleus` under Interleave on the bench model of `dcnStep.test.ts`, as 3a did on the drone.

## 2. Hypotheses under test

1. The simulator enables an invocation when the static guard is false and a redefinition is enabled, firing the
   redefinition alone. **Holds, measured** (§4, row "pre"; first time measured: discovery_2026-11-30 §1.1 had it
   [read] only).
2. Two active contributions writing one slot halt `double-assignment` under Interleave, σ kept. **Holds, measured**
   (§4, row "double"), and already pinned by `dcnStep.test.ts:437-444`.
3. The bench model needs neither arguments nor non-`self` write targets. **Holds, read**: every body target is
   `self.<slot>` (`dcnStep.test.ts:132-174`); `Operation.ownedParameters` appears only at `:83` (the feature name),
   `:508` and `:566` (the `withCharge` variant of the argument tests), so the bench as such has no parameter
   (`command grep -n ownedParameters`, three hits, the search ran). Both 3a refusals stay.
4. The bench model is small enough for a full search of the nucleus. **Holds, measured** (§4): under 4 000 states,
   0.5 s per variant, with the ranges of §3.
5. The OL back end can express gated writes and a pre-state halt without OL-Core changes. **Holds, read**:
   `IfThenElse` folds (`olFold.ts:134` `case 'IfThenElse': {`) and prints (`olExprToSmv.ts:149`
   `` return { text: `(${c.text} ? ${a.text} : ${b.text})` ``); `OlOperation.haltWhen` exists (`olTypes.ts:100`
   `readonly haltWhen?: JjelExpression;`) and is printed after the domain halts (`olToSmv.ts:327`). No
   `olTypes`/`olFlatten`/`olToSmv`/`olPrint` change needed.

## 3. Files read

- `frontend/src/model/simulation/dcn/__tests__/dcnStep.test.ts` whole (573 lines, two reads :1-273, :274-573).
- `frontend/src/model/simulation/dcn/dcnStep.ts:144-159, 244-443`.
- `frontend/src/model/simulation/netStep.ts:140-219, 270-349`.
- `frontend/src/model/objectLayer/fromDcnRun.ts:1-140, 290-606`; `olTypes.ts:76-105`; `olToSmv.ts:14-35, 188-206,
  300-369`; `olFlatten.ts:135-147`; `olExprToSmv.ts:140-155`; `olFold.ts:130-145`.
- `frontend/src/model/objectLayer/__tests__/fromDcnRun.test.ts:120-184` and the outline; `fromDcnRun.oracle.test.ts`
  whole; `fixtures/dcn/droneDcn.ts` whole.
- `docs/discovery/discovery_2026-12-04_object_layer_dcn_3a.md` whole; `discovery_2026-11-30_dcn_object_layer.md`
  :27-126, :222-257; the R- rows injected in the prompt (R-OL-2, -10, -11, -12, -13, -17, -18, R-DCN-22, R-DCN-4).

## 4. The bench model and what the simulator does with `land`

Bench (`dcnStep.test.ts:94-203`): instances `dji` (Drone), `wau1` (WeatherAssessmentUnit), `temp1`, `wind1`
(sensors). Operations: static `Drone.land` `self.speed := 0`, no precondition (`:132`); `Ready.takeOff`; `Flying.rampUp`
(pre `self.speed < self.vmax`); `Flying.land` `self.distance := 0` redefining `Drone.land` (`:143-144`
`push('op_Flying_land', 'Operation.redefines', 'op_Drone_land');`); `Sensor.selfTest`, `WindSensor.gust`; monitors
`charge` (Charging), `drain` (Flying). No coherence constraint (`command grep -ci coherence` = 0 on the file; control
`Monitor` = 8). Viewpoints Mode (overlapping, complete), Alert (gap at 20), Health.

`readDcnStep` maps a redefinition only onto a **static** invocation of the **same instance**
(`dcnStep.ts:152-153` `s.kind === 'invocation' && s.viewpoint === null && s.instance === e.instance`). The nucleus
re-triggers the redefinition with the static id (`:254`), groups candidates under the static id (`:382`), and fires
the members that are enabled as one fused transition with `guardSites: []` (`:406-415`). A guard defect is not a
candidate (`netStep.ts:218` `if (g.kind !== 'true') continue;`). In the fused step every member's action runs on σ;
an action defect (`:309`), an undeclared target (`:312`), a second write of one slot (`:317`) or a value off its
domain (`:319-320`) halts with σ kept; then the A2 classification halts (`dcnStep.ts:435-440`).

Fixture `__tests__/fixtures/dcn/benchDcn.ts` (new, Phase 1 scratch, committed in Phase 2): the bench copied
verbatim plus R-DCN-6 ranges (distance 0..10, speed 0..3, power 0..5, wind speed 0..30), battery 0..10 starting at 8
with the two invariants that read 100 reading 10, `vmax` 3. Options `landPre` (static precondition) and
`flyingLandBody`. Measured on HEAD `ce9d75173`, scratch probe `_tmp_bench_probe.test.ts` (untracked), 7 events each:

| variant | redefinitions | states | halting | steps | ms | `land` from Flying, speed 1 | `land` from Flying, speed 3 |
|---|---|---|---|---|---|---|---|
| bench | 1 | 3 832 | 2 560 | 20 944 | 533 | fired [static, redef]: speed 0, distance 0 | same |
| pre `self.speed < 2` | 1 | 1 392 | 816 | 7 312 | 188 | fired [static, redef] | **fired [redef] alone: speed 3, distance 0** |
| double (pre + redef `speed := 0; distance := 0`) | 1 | 3 776 | 2 732 | 20 664 | 515 | **halted double-assignment dji.speed** | fired [redef] alone: speed 0, distance 0 |

(«fired [..]» is `label.candidates`, the enabled members.) The bench as written never shows hypothesis 1: its static
guard is `TRUE`, so `pre` folds to `TRUE` whatever the redefinition. The variant "pre" is the witness the prompt asks
for; "double" is the A1 case.

## 5. R-OL-10 onto `OlOperation`

For a static invocation S (transition t) with redefinitions R1..Rn (transitions whose `m.redefines` value is t, in
net order), with gᵢ the 3a guard of each contribution (`guard()`: invariant of `classifiedAs` ∧ folded precondition;
a defect gives `FALSE`, R-OL-6):

- `pre` = `olOr([g_S, g_R1, …])`; triggers: S's event only (`call_<obj>_<op>`); name: S's element. A redefinition's
  transition is not an operation of its own.
- Writes: for each slot written by the contributions, in first-write order, `t := v` when one contribution writes it
  and its guard is `TRUE` or it is the only contribution; else `t := if g₁ then v₁ else if g₂ then v₂ … else t`.
- `haltWhen` = `olOr` of: gᵢ for each contribution whose body halts on every firing (3a's `halt`), and gᵢ ∧ gⱼ for
  each pair writing one slot (R-DCN-22, R-SIM-17). `halt: true` when it folds to `TRUE` (3a's form); absent when
  `FALSE`. An operation with no redefinition takes exactly the 3a path, so the drone goldens stay byte-identical.
- A static operation with arguments is still refused (its redefinitions with it); a redefinition whose static
  transition is absent from the entries is untranslatable.

The front end gates in the value, not with `OlWrite.guard` (an extension contribution of OL, R-OL-2 semantics, which
binds front ends A and B); R-OL-2 and the back end are untouched.

## 6. Oracle plan

New `fromDcnRun.bench.test.ts` with its own oracle `fixtures/dcn/dcn-bench-oracle.json` (written with
`OL_WRITE_BENCH_ORACLE=1`; `dcn-oracle.json` untouched) and goldens `bench*.smv`, for the three variants: reachable
set equal by hash to the full search; `INVARSPEC !halted` false with its counterexample replayed on the nucleus; a
witness `LTLSPEC` passed to nuXmv as a command (`check_ltlspec -p`, not in the golden) whose counterexample is a step
of `land` from speed ≥ 2 with distance > 0 to distance 0 and speed unchanged, replayed, where the nucleus reports the
static guard false and only the redefinition among the candidates (variant "pre"); in "double", a reachable halting
state from a `land` with speed 1 in Flying, replayed to `double-assignment`.

## 7. Risks

- The witness property may be satisfied by a path other than `land`: distance decreases only through a `land`
  contribution, and speed stays only when the static one did not fire, so a counterexample can only be the
  redefinition alone; the replay checks it anyway.
- Mutants caught only at load (3a, two in `beforeAll`): the rule tests of 3b read programs built inside each `it`.
- Load: the probe ran at load 6-7; vitest timings scale with it.

## 8. Questions

1. Variants of the bench. Recommended: three (as written, `landPre: 'self.speed < 2'`, and the double write), since
   the bench as written cannot show a redefinition firing alone.
2. Battery range. Recommended: 0..10 from 8 (full search 0.5 s); 0..100 stays possible but adds nothing to land.
3. Gating form. Recommended: `IfThenElse` in the value, chained per slot in contribution order, no `OlWrite.guard`.
4. Witness property. Recommended: a `check_ltlspec -p` command recorded in the bench oracle, not a program property.
