# Discovery: object layer slice 3a, front end C for the DCN nucleus (ranged drone, Interleave)

Prompt: P-2026-12-04-1605 (Phase 1 of a two-phase lane, RC-21/RC-25). Chat C-2026-12-04-1527. Continued after a
context ceiling (handoff of session 2ec48faf); the chat decisions of 16:20 are folded in below (§8).

## 1. Objective

`fromDcnRun.ts`: a compiled DCN run (`DcnStepModel` + `SimSnapshot`, R-OL-8) to an `OlProgram`, printed by the
existing back end, such that the `.smv` allows exactly what `dcnNucleus` allows under Interleave on the ranged
drone. Scope 3a: Interleave, no redefinition (the drone declares none), no parameter (the drone declares none).

## 2. Files read

- `frontend/src/model/simulation/dcn/dcnStep.ts` (whole: `DcnStepModel` :96-107, `classifyState` :217-245,
  `dcnNucleus` :248-443), `dcnCompile.ts` (whole: `DcnEntry` :80-100, `DcnCompiled` :117-124), `dcnHandles.ts`
  (whole: `DcnInstance` :78-86, `bindDcn` :231-319), `dcnCoherence.ts` (whole: monitors :139-219, `coherenceHits`
  :220-258).
- `frontend/src/model/objectLayer/`: `olTypes.ts`, `olFold.ts`, `smvNames.ts`, `fromCompiledNet.ts` (whole),
  `olFlatten.ts:196-269,435-444`, `olToSmv.ts:200-484`, `olExprToSmv.ts:30-46,90-134`.
- `frontend/src/model/simulation/guardContext.ts:85-97,193-213`, `netStep.ts:270-354`,
  `components/editor-v2/sim/simRunState.ts:415-441`, `simBridge.ts:862-878,1885-1898`.
- `frontend/scripts/probe/dcn-drone-ranged-fixture.ts`, `dcn-drone-fixture.ts:255-309`.

## 3. What the run gives (measured on the ranged drone, scratch probe)

13 transitions: 11 invocations (`dji.takeOff` classified `Ready`, `dji.rampUp`/`rampDown` classified `Flying`,
`injectFailure`/`reset` on four sensors, static) and 2 tick monitors (`dji.charge` on `Charging`, `dji.drain` on
`Flying`), all with `precondition: null`, no inputs, no redefinition; every invocation has one trigger of its own
(`dcn-<hash>`), every monitor `dcn-tick`. Slots (`compiled.slots`, initial `net.initial.attrs`, domain
`net.declared`): `dji` distance 0..100, speed 0..15, power -1..15, battery 0..100 (initial 80), vmax (no domain,
unwritten, 15), WAU (link), chargeRate (dormant, 0..10, unwritten); sensors: readings (unwritten), `unit` (String,
unwritten), `status` enum {OK, Fault, Calibrating}; `rain.presence` boolean. Written set: dji.{battery, speed,
power, distance}, `<sensor>.status`. Viewpoints: `dji` Mode {Charging, Ready, Flying, Empty} overlapping=true,
complete=true; `wau1` Alert {Safe, Moderate, Adverse} overlapping=false, complete=true. Coherence: `speedLimit`
pointwise `self.speed <= self.vmax`; `lowBatteryPersistence` k=10 `self.battery < 20`; `lowBatteryResponse` k=15
`self.battery < 20` then `self.speed == 0`; all on Drone.

## 4. Mapping (rows of spec §9.4 as rewritten in discovery_2026-11-30 §1)

- **Object and class**: one `OlClass` `C_<obj>` and one `OlObject` per DCN instance; state attributes = the
  written slots of that instance (a dormant written slot is a variable like any other); unwritten slots are not
  declared and fold to constants of the initial σ (R-DCN-64; `vmax`, readings, `chargeRate`, `unit`). A written
  slot with no domain is untranslatable (R-DCN-6).
- **Operations**: one per entry, named from the operation or monitor (`smvIdentifier`, deduped per instance).
  Triggers: monitors `dcn_tick`; invocations `call_<obj>_<op>` through `SmvNamer.elementAs` (must not be
  `<obj>_<op>`, the `sel` constant, `olToSmv.ts:120`). `pre` = folded invariant of `guard.classifiedAs` ∧ folded
  precondition (`compileGuard(text, {dcn: true})`, `qualifyBareNames` with `bareNames`); a `run` failure in either
  gives `pre: FALSE` with a comment (R-OL-6: a guard defect is not a candidate). Static operations of the static
  class have no classification conjunct.
- **Slot reads**: a syntactic rewrite before `olFold`: `X.f` with `f` in the written names → `X.[f]`;
  `state(id, f)` returns the leaf when (id, f) is written, else `olConstant` of the initial value; so
  `wind.speed` (unwritten) folds while `dji.speed` stays a leaf. `X.in(V::D)` → `X.[\0in\0V\0D]`, answered by
  the folded invariant of D on that instance (cycle guard = W2, `run`). The fold scope binds handles whose written
  slots are getters that record a leak: a leak after a fold refuses the program (no silent initial constant).
- **Body**: `compileActions(body, {dcn: true, bareTarget: true})` qualified; a compile defect, a target that is not
  an instance, a `StateAccess` target on a slot or a `SlotTarget` on a non-slot (`undeclared`, `dcnStep.ts:365`),
  a value with a `run` failure, or the same target twice (`double-assignment`) → `halt: true` with a comment. A
  target that depends on the step is refused. In 3a every target folds, so a double write is static: `halt` is
  `haltWhen: true` (A1), no run-time `haltWhen` is needed.
- **Domain halts**: from the back end on the range and enum types (R-OL-5).
- **Classification halts (A2)**: per instance and viewpoint with ≥ 1 class: complete → `haltUnless` the OR of the
  invariants; not overlapping → `haltUnless` ¬(a ∧ b) per pair; flags `m.flags.get(firstClass.id) ?? {false,
  true}`; an invariant whose fold fails with `run` unconditionally → that instance's predicate is `FALSE` (the
  simulator's `detail` makes `unclassified` whatever the flags). Checked on the post-state of fired steps only
  (R-OL-13), as `classifyState` after `out.kind === 'fired'`.
- **Enum literals**: `SensorStatus.Fault` evaluates to the string `'Fault'` (R-DCN-66, `named` binds the
  enumeration), so it folds to `namer.literal('Fault')`.

## 5. The discard question (R-OL-12)

Measured by reading: a discard **is** a committed step. `simCommit` (`simRunState.ts:415-441`) appends `discard`,
`quiescence` and `halted` outcomes to the trace with their configuration (σ kept); `coherenceAt`
(`simBridge.ts:1885-1898`) folds `coherenceHits` over one configuration per trace entry. So ψ counts every committed
step, the halting one included, none after. In the `.smv` every step is one committed step (idle with ev ≠ eps = a
discard, ev = eps = a quiescence) until `halted`; after it, none. Encodings (k ≥ 1; the window σi..σi+k exists iff
σi+k−1 is not halted):
- persistence: `LTLSPEC G !(c & X c & … & X^k c & X^(k−1) !halted)`;
- response: `LTLSPEC G !(t & !r & X !r & … & X^k !r & X^(k−1) !halted)`;
- k = 0: `G !(c & !halted)`, `G !(t & !r & !halted)`; φ: `INVARSPEC φ` (a halted state repeats a reachable σ).
This departs from R-OL-12's «only fired steps count», which the row itself made conditional on this measurement:
R-OL-17 (provisional) records it.

## 6. Expected state space

Reduced copy (distance 0..10, battery 0..20 starting at 15, Charging `< 20`, Ready `== 20`; built in memory by the
test): BFS of `dcnNucleus` over 12 events, 26 992 states, 22 736 with a halting step, 296 688 steps, 30 s. Full
drone: larger by the battery and distance ranges; checked in a probe only if vitest is too slow.

## 7. Risks

- `halted` cannot be named in an OL property atom: settled by the chat (§8.2), a `halted` formula atom.
- Load-dependent BFS time (30 s idle): the reduced-set test gets its own timeout.
- The fold evaluates invariants with a scope whose written slots leak-record; an access path the rewrite misses
  (computed member, `self['f']`) refuses the program rather than freezing σ0.

## 8. Questions

1. ψ step count. Recommended: every committed step (§5), as R-OL-17 provisional. **Chat: adopted.**
2. `halted` in properties. Recommended: a placeholder leaf. **Chat: no placeholder; a `halted` atom in OL-Core**
   (`olTypes`, `olFlatten`, `olToSmv`, `olPrint`, additive, goldens byte-identical), R-OL-18 provisional.
3. Event names. Recommended: `SmvNamer.elementAs`. **Chat: adopted.**
4. Goldens. Recommended: `__tests__/fixtures/dcn/` (outside `oracle:smv`'s non-recursive glob). **Chat: adopted.**
5. Parameters (R-OL-8 params) are absent from the drone. Recommended: refuse an entry with inputs as untranslatable
   in 3a and map them with redefinitions in 3b, where a drone variant with arguments exists to test them.
