# Discovery — `dcn_to_esm` on the drone (slice e)

- Prompt-ID: P-2026-11-30-1215 (`docs/prompts/claude_2026-11-30_1215_prompt_discovery_dcn_to_esm.md`, commit `d3738f5e1`)
- Chat: C-2026-11-28-1305; front `dcn`; lane full, read-only
- Sessions: `f744a624-ef06-40a8-aab8-aa454d3a675f` (reading), continued after a context ceiling (probe run, this report)
- Tree: `/Users/alfonso/jjodel-w-dcnesm`, branch `dcn-esm`, HEAD `d3738f5e1` (base `45952a49a` is an ancestor)
- Simulator variables (R-SIM-148) read on `sim-variables` at `cde98a416` (R-SIM-148 commit `7a80de47d` and 4 children), NOT on the trunk: `git merge-base --is-ancestor 7a80de47d alfonso-frontend-jjtl` fails, measured 2026-11-30 12:50 on trunk tip `722113ef6`.
- Executor: claude-opus-5-5

This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it rereads the real files.
Tags: **[read]** from a file, **[measured]** a run in this phase, **[inferred]** a design conclusion not executed.

## 0. Goal and hypotheses under test

Goal (R-DCN-45..53, foundations report `docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md` §9 row e): a JjTL
transformation `dcn_to_esm` that, for a DCN model with an object diagram, generates an extended state machine model
step-for-step bisimilar to the DCN nucleus in Interleave mode. This phase sizes the construction on the drone.

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The whole construction can be a `.jjtl` file with today's builtins | **falsified**: no host hook, and JjEL cannot enumerate classifications or compute wp (§1) |
| H2 | A dedicated ESM metamodel with `Variable` and `Halting` exists | **falsified**: only DemoESM rewritten in place by probes (§2) |
| H3 | The drone's machines are small and every term the construction prints parses in the target mode | **holds**, measured: 6 + 4 states, 11 + 0 transitions, every guard strict-parses, every effect plain-parses (§4, §5) |
| H4 | `classificationSpace` is fast enough as the satisfiability oracle for guard pruning | **partly**: correct, but every wp guard falls to the full product (163 216 valuations per call, ~1.5 s), close to the 200 000 cap (§4) |
| H5 | The design can be fixed now and wait only at the end for R-SIM-148 | **holds**: planner and executor hook need nothing from R-SIM-148; the metamodel, the `.jjtl` and the run do (§8, §9) |

## Files read (full paths)

- `/Users/alfonso/jjodel-w-dcnesm/CLAUDE.md`, `frontend/src/jjtl/CLAUDE.md`, `frontend/src/model/CLAUDE.md`, `frontend/src/jjel/CLAUDE.md`
- `/Users/alfonso/jjodel-w-dcnesm/docs/claude-code-log.md` (last entries), `docs/log-inbox/dcn.md` (tail), `docs/decisions.md` (R-DCN-45..53)
- `/Users/alfonso/jjodel-w-dcnesm/docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md`, `docs/discovery/discovery_2026-11-28_jjtl_expression_propagation.md`
- `/Users/alfonso/jjodel-w-dcnesm/frontend/src/jjtl/executor/executor.ts` (windows 437-450, 777-790, 1530-1600, 3475-3520, 5327-5336)
- `/Users/alfonso/jjodel-w-dcnesm/frontend/src/jjtl/SPEC.md` (§5.5 824-876, unique 758-764, §7.2 932-944)
- `/Users/alfonso/jjodel-w-dcnesm/frontend/src/jjel/transform/{index,print,substitute,wp}.ts`, `__tests__/droneTexts.ts`, `__tests__/helpers.ts`
- `/Users/alfonso/jjodel-w-dcnesm/frontend/src/model/dcn/classificationSpace.ts` (40-100), `__tests__/classificationSpace.test.ts`
- `/Users/alfonso/jjodel-w-dcnesm/frontend/src/model/simulation/dcn/{dcnCompile,dcnHandles,dcnStep}.ts` (windows cited below)
- `/Users/alfonso/jjodel-w-dcnesm/frontend/src/model/simulation/{netCompile,stcFromRoles,roleCatalog,stateAttributesCodec}.ts`, `frontend/src/jjel/stateReserved.ts`
- `/Users/alfonso/jjodel-w-dcnesm/frontend/src/components/editor-v2/sim/simRoleStatus.ts`, `frontend/src/model/ontological/bindingCodec.ts`
- `/Users/alfonso/jjodel-w-dcnesm/frontend/scripts/probe/{dcn-drone-fixture,dcn-drone-run,sim-dcn-esm-roles,sim-dcn-halting}.ts` (headers; fixture 245-310, 1227-1303)
- `/Users/alfonso/jjodel-w-dcnesm/frontend/src/codegen/oracle/oracle.ts` (exports, `simulate` 210-232)
- `git show cde98a416:frontend/src/model/simulation/variableDomain.ts` (copy read at `/tmp/dcnesm_vd.ts`, 40-75, 134-181); `git show 7a80de47d --stat`; `git show cde98a416:frontend/scripts/probe/sim-variables.ts` (header 1-23)

## 1. Where the computation lives

**What JjTL can call today [read].**
- The executor takes only the AST: `constructor(ast: TransformationAST) { this.ast = ast; }` (`executor.ts:777-779`);
  `async execute(sourceModel: any, targetMetamodel?: any)` (`executor.ts:788`). There is no option through which a
  host can add a builtin.
- Builtins are registered on the evaluation context, `registerBuiltin(name: string, fn: JjelFunction): void {`
  (`executor.ts:437`), which wraps errors in `JjtlBuiltinError`; the executor registers helpers, `resolve`,
  `translate`, `resolveAll`, `range` (1536-1598) and the environment builtins (3499-3520).
- Called rules become builtins: `if (rule.ruleKind !== 'called' || !rule.ruleName) continue;` (`executor.ts:3478`).
- `translate(term, map)` returns a marker, not a text: `this.translateRequests.set(id, { text: fromJjelValue(args[0] ?? null), map: args[1] ?? null });`
  (`executor.ts:1582`). Only a binding into an `Expression`/`Action` feature accepts the marker, so two `translate`
  results do not compose into one guard [read, SPEC §5.5 824-876].
- `unique rule`: «applies once per (rule, arguments, environment): a second call with the same arguments under an
  equal environment returns the same target» (`SPEC.md:760-762`). This is the JjTL way for a `Transition.nextState`
  to reach a `State` created by another rule: `unique rule state(o, vp, key)`.
- JjEL has no evaluation of a string and no symbolic substitution [inferred from SPEC §7.2 and the JjEL builtin list]:
  enumerating classifications, computing `wp` and folding link navigations cannot be written in JjEL.

**What the nucleus already computes [read].** `compileDcn` (`dcnCompile.ts:249`, `export function compileDcn(input: DcnCompileInput): DcnCompiled {`)
gives the entries (kind invocation or tick, instance, element, viewpoint, dynamic class, guard, body) with stable ids
`dcn-<cyrb53>` (18-22); `readDcnModel` (`dcnHandles.ts:153`) gives per instance its viewpoints, the invariant ASTs and
the links; `bindDcn` (`dcnHandles.ts:193`) evaluates navigations on σ0, the right tool for the R-DCN-49 fold.
`DCN_TICK_EVENT = 'dcn-tick'` (`dcnCompile.ts:51`).

**Architectures.**

| | A' (recommended) | B | C |
|---|---|---|---|
| Shape | pure TS planner `model/dcn/dcnToEsm.ts` over `compileDcn`/`readDcnModel` + `classificationSpace` + `wp` + fold; exposed to JjTL as host builtins through a new optional executor option; a `.jjtl` creates every target element | TS generator writes the ESM model directly | TS pre-pass materialises an intermediate "plan" M1 model; a thin `.jjtl` maps plan → ESM |
| Is it a JjTL transformation | yes: every target element is created by a JjTL rule and recorded in the trace; the planner is a library the rules call | **no**, plainly: no JjTL at all | yes, but its source is the plan model, not the DCN model |
| Files | new `dcnToEsm.ts` + test; `executor.ts` (an optional `hostBuiltins` constructor/`execute` option, ~20 lines); `SPEC.md` §7.2; new `.jjtl` fixture; target metamodel fixture | new generator + test; metamodel fixture | planner; plan metamodel + materialiser (L-proxy writes, §9.1-9.3 traps); `.jjtl`; ESM metamodel |
| Trace for the oracle (f) | DCN elements → Machine/State/Transition/Variable; transition ↔ DCN entry id also stored as a provenance attribute | none; provenance attributes only | trace links plan elements, not DCN elements: one more hop for (f) |
| Cost | medium | lowest | highest (two metamodels, M1 materialisation) |

Recommendation: **A'**. It keeps the JjTL boundary Alfonso asked for, the planner is pure and unit-testable without the
store, and the host-builtin option is a general, small executor feature. Terms are handed to the `.jjtl` as finished
texts in the target vocabulary (bound into `EString`, or into `Expression` with an identity map) rather than through
`translate`, because the planner already did the substitution and `translate` results do not compose [inferred].

## 2. Target metamodel

**What exists [read].** No dedicated ESM metamodel. `sim-dcn-esm-roles.ts` (header 1-25) and `sim-dcn-halting.ts`
(1-12) rewrite the committed DemoESM scene in place (locked = Low, unlocked = High, off = unclassified, `level` a model
global). On `sim-variables`, `sim-variables.ts@cde98a416` (header 1-23) adds a `Variable` metaclass with `domain`,
`initial` (EString) to DemoESM through the L proxy and binds `simVariable`, `simVariableDomain`, `simVariableInitial`.

**How roles are stored [read].** Flat keys in the metamodel's `_state` bag: «Roles — flat keys in the M2 bag (R-SIM-2).
No nested `sim: {...}` object» (`simRoleStatus.ts:27`), `export const PROFILE_KEY = 'simProfile';` (`simRoleStatus.ts:240`).
`simHalting` is a node-sort key: `keys: ['simNode', 'simInitial', 'simTerminal', 'simAccepting', 'simActivityFinal', 'simHalting', ...]`
(`stcFromRoles.ts:26`), and a halting place marked at Reset is a defect: `code: 'halting-initial', message: 'a halting state marked at Reset'`
(`netCompile.ts:607`). `ontoBindings` is a different thing: «The key is not a `sim*` key on purpose»
(`bindingCodec.ts:8`); it binds the SOURCE DCN metamodel's ontological roles, never the ESM's sim roles.

**Proposed `GeneratedESM` [inferred].** DemoESM's classes kept (State, Initial, Terminal, Transition{guard: Expression,
effect: Action[*], nextState, event}, Event{name}), plus:
- `Machine{name, object: EString, viewpoint: EString, states: State[*] (composition)}`, bound to no role;
- `Halting extends State`, role `simHalting`, attribute `reason: EString` (`unclassified` | `ambiguous`);
- `Variable{name, domain: EString, initial: EString}`, roles `simVariable`, `simVariableDomain`, `simVariableInitial` (**R-SIM-148, provisional**);
- provenance for (f): `State.classes: EString` (sorted class names), `Transition.dcnEntry: EString` (the DCN entry id),
  `Variable.object`, `Variable.feature: EString`.
Root container (one `EsmModel` holding machines, events, variables) is open question Q3.

## 3. Source side (drone)

**Statics [read]**, `dcn-drone-fixture.ts:264-284`:
- `Drone` attrs `distance`, `speed`, `power` (=0), `battery [0, 100]`, `vmax`: «`['battery', 'Integer', [0, 100]], ['vmax', 'Integer']`» (265).
  Viewpoint `Mode`, «`overlapping: true, complete: true`» (266):
  - `Charging` inv `self.distance == 0 && self.speed == 0 && self.battery < 100`, attr `chargeRate [0,10] = 1`, **monitor** `charge [battery := battery + 1]` (268-269);
  - `Ready` inv `... self.battery == 100`, **op** `takeOff [speed := 1]` (270);
  - `Flying` inv `self.battery > 0 && self.speed > 0`, **ops** `rampUp [speed+1, power+1]`, `rampDown [speed-1, power-1]`, **monitor** `drain [battery-1, distance+speed]` (271-273);
  - `Empty` inv `self.battery == 0` (274).
- `WeatherAssessmentUnit`, viewpoint `Alert` «`overlapping: false, complete: true`» (277): Safe, Moderate, Adverse, invariants in `firstSingle` form `self.ownedSensors.first(s => s.classifier.name == 'K').f` (`droneTexts.ts:7`).
- Sensors (281-284), singletons: `value`/`speed`/`intensity`/`relative` (only `relative [0, 100]` ranged), `unit: String`, `status: SensorStatus = OK`, rain `presence: Boolean`; ops `injectFailure`/`reset` (`self.status := SensorStatus.Fault|OK`, `droneTexts.ts:42-43`).
- No preconditions and no `redefines` anywhere in the drone. Coherence constraints (fixture 305-309, e.g. `self.speed <= self.vmax`) are verdicts, not steps.

**Objects [read]** (fixture 1227-1303): `dji` (distance 0, speed 0, battery 80, vmax 15, power 0, chargeRate 1), `wau1`,
`temp` 20, `wind` 3, `rain` 0, `humidity` 45, all statuses OK; links `dji.WAU = wau1`, `wau1.ownedSensors = [temp, wind, rain, humidity]`.

**(object, viewpoint) pairs:** (dji, Mode), (wau1, Alert); four sensor objects with no viewpoint (R-DCN-51).

**Slots read by invariants:** Mode → `battery`, `distance`, `speed`; Alert (after fold) → `wind.speed`, `temp.value`,
`humidity.relative`, `rain.intensity`. Slots written: `battery`, `distance`, `speed`, `power`, the four `status`.

**Proposed ranges for the ranged copy (R-DCN-48):** `Drone.distance 0..100`, `Drone.speed 0..15` (= vmax),
`WindSensor.speed 0..30`, `TempSensor.value -20..50`, `RainSensor.intensity 0..10` (battery, humidity, chargeRate already
ranged). Measured with these ranges [measured, throwaway probe, §5]: Mode gives `Charging, Empty, Flying, Ready,
Charging+Empty, {} (unclassified)`, method representatives, 36 valuations; Alert gives `Adverse, Moderate, Safe, {}
(unclassified)`, representatives, 3520 valuations. `power` is written but read by no invariant: open question Q4.

## 4. Machines

**Construction [inferred, measured on the drone].** One state per satisfiable classification; `unclassified` and
`ambiguous` become `Halting` states (no outgoing transition). Initial = the classification at σ0 (classificationSpace on
singleton domains). For a classified state C and an action a owned by a class of C (static operations: every state),
and for each target classification C', a transition with guard `pre and wp(body, inv_C')`, where `inv_C'` is the
conjunction of `inv_D` for D ∈ C' and `not inv_D` for D ∉ C'; transitions whose `inv_C and guard` is unsatisfiable are
pruned (classificationSpace with one class `G`, non-overlapping, incomplete).

**Measured on the drone** (`MEAS` lines kept at `/Users/alfonso/.jjodel-lanes/P-2026-11-30-1215/meas.txt`, not in the repo):

| machine | states | initial | transitions kept | pruned |
|---|---|---|---|---|
| dji/Mode | Charging, Empty, Flying, Ready, Charging_Empty, {} (halting) | `[["Charging"]]` | 11 | 25 |
| wau1/Alert | Adverse, Moderate, Safe, {} (halting) | `[["Safe"]]` | 0 | 0 |

The 11 Mode transitions:
`Charging --charge--> Charging | Ready`; `Charging_Empty --charge--> Charging`; `Ready --takeOff--> Flying`;
`Flying --rampUp--> Flying`; `Flying --rampDown--> Charging | Flying | Ready | {}`; `Flying --drain--> Empty | Flying`.
Empty has no owned action: a deadlock in both nuclei (only ticks exist, and no monitor is active).

**Domain overflow [measured].** `inv_C and not wp(body, inDomain)` is satisfiable for `Flying rampUp` (speed 15 → 16) and
`Flying drain` (distance + speed > 100), unsatisfiable for the others. Both nuclei halt on the core domain check before
the halting check (`dcnStep.ts:46-51`, netStep), so the guard need not carry the domain [read + inferred]; the
bisimulation holds only if the ESM variables carry the same domains as the DCN slots (§6).

**Cost [measured].** Every wp guard has a non-representative atom (`self.distance + self.speed == 0`, `1 == 0`), so each
pruning call falls to the full product 101 × 101 × 16 = 163 216 valuations; the 36 calls plus the overflow checks took
53.8 s of test time. The cap is 200 000 (`classificationSpace.ts:97`): a 0..120 distance would already be refused
`too-large`. Risk R2.

**`redefines` [read].** «the static operation and every enabled redefinition, that is of an active dynamic class, are
fused into one transition ... The candidate is the static operation's id; a redefinition is never selectable alone»
(`dcnStep.ts:31-35`). For a state C the effect of op o is the parallel union of the static body and the bodies of the
redefinitions owned by classes of C whose preconditions hold: the planner splits the guard by the subsets of enabled
members (2^k cases for k redefinitions, pruned by satisfiability). Not exercised on the drone (none).

**Monitors [read].** Entries of kind `tick` fire on `DCN_TICK_EVENT = 'dcn-tick'` (`dcnCompile.ts:51`); they become ESM
transitions on one `Event{name: 'tick'}` shared by every machine. Operations become one Event per (object, operation),
`dji_takeOff`. In Interleave one contribution fires per step (`dcnStep.ts` selector), which matches one ESM transition
per step if the ESM runs its machines interleaved (Q5).

**Self-loop machines (R-DCN-51) [inferred].** Each sensor object: one state, two self-loops (`injectFailure`, `reset`),
guard `true`, effect `model.[<o>_status] := "Fault" | "OK"`: 4 machines, 8 self-loops.

**Precondition the planner must check [inferred].** An action's writes must not be read by another machine's
invariants (otherwise label synchronisation, deferred by R-DCN-50); on the drone `status` and `power` are read by none
and the sensor readings are written by none, so it holds. Bodies must write only `self` places:
`weakestPrecondition: the target of ... is not 'self.f' or 'self.[x]'` (`wp.ts:23`).

## 5. Terms [measured]

Throwaway test `frontend/src/model/dcn/__tests__/zz_dcnesm_probe.test.ts`, run 2026-11-30 12:47 with
`node scripts/run-quiet.mjs dcnesm -- npx vitest run ...` (exit 0, 2 passed, 55.3 s), then deleted; `git status` clean
after. The fold is a **regex stand-in** for R-DCN-49 (sensor navigation → `self.<object>_<feature>`); the real fold
evaluates the receiver through `bindDcn` at σ0. Target vocabulary: model globals `model.[<object>_<feature>]`.

- **Operation** `Ready --takeOff--> Flying`. Source `inv_{Flying}`:
  `not (self.distance == 0 and self.speed == 0 and self.battery < 100) and not (... == 100) and (self.battery > 0 and self.speed > 0) and not (self.battery == 0)`.
  wp: `... (self.battery > 0 and 1 > 0) and not (self.battery == 0)`. Guard:
  `not (model.[dji_distance] == 0 and 1 == 0 and model.[dji_battery] < 100) and not (model.[dji_distance] == 0 and 1 == 0 and model.[dji_battery] == 100) and (model.[dji_battery] > 0 and 1 > 0) and not (model.[dji_battery] == 0)` — strict parse **true**.
  Effect `model.[dji_speed] := 1` — plain-mode parse **true**.
- **Monitor** `Flying --drain--> Flying`. Guard:
  `not (model.[dji_distance] + model.[dji_speed] == 0 and model.[dji_speed] == 0 and model.[dji_battery] - 1 < 100) and not (... == 100) and (model.[dji_battery] - 1 > 0 and model.[dji_speed] > 0) and not (model.[dji_battery] - 1 == 0)` — parse **true**.
  Effect `["model.[dji_battery] := model.[dji_battery] - 1", "model.[dji_distance] := model.[dji_distance] + model.[dji_speed]"]` — parse **true**.
- **Folded invariant** Safe: `model.[wind_speed] <= 8 and model.[temp_value] >= 0 and model.[temp_value] <= 35 and model.[humidity_relative] <= 60 and model.[rain_intensity] == 0` — parse **true**.
- **Self-loop** `temp.injectFailure`: `model.[temp_status] := SensorStatus.Fault` and `model.[temp_status] := "Fault"` — both parse **true**.
  The first keeps the free identifier `SensorStatus`, which §5.5 translation would demand an image for; the second
  matches how R-SIM-148 reads an enum initial (a free identifier read as its name) [inferred: how the ESM evaluator
  compares `"Fault"` with a `{OK, Fault}` domain value is not measured — Q6].
- All 11 Mode guards printed 225-329 characters, every one strict-parses. No simplification is applied (`1 == 0` stays);
  a constant folder would shorten them but is not needed for correctness.

## 6. Variables (R-SIM-148 format, provisional)

Name `<object>_<feature>` [inferred]; domain text in the grammar `boolean | m..n | {A, B}`: `const RANGE = /^(-?\d+)\s*\.\.\s*(-?\d+)$/;`
(variableDomain.ts@cde98a416:43, so negative bounds are accepted); initial through `parseInitialLiteral`.

| variable | domain | initial | role in (e) |
|---|---|---|---|
| `dji_battery` | `0..100` | `80` | read + written |
| `dji_distance` | `0..100` | `0` | read + written |
| `dji_speed` | `0..15` | `0` | read + written |
| `dji_power` | `-1..15` (inferred: takeOff sets speed without power, so power = speed − 1 in flight) | `0` | written only (Q4) |
| `wind_speed`, `temp_value`, `humidity_relative`, `rain_intensity` | `0..30`, `-20..50`, `0..100`, `0..10` | `3`, `20`, `45`, `0` | read only |
| `temp_status`, `wind_status`, `rain_status`, `humidity_status` | `{OK, Fault}` | `OK` | written only |

Not generated: `vmax` (read only by the coherence constraint `speedLimit`, Q7), `chargeRate` (dormant), `unit`,
`presence` (neither read nor written). Reserved names `marked`, `tokens` («`readOnlyAttributes: Object.freeze(['marked', 'tokens'])`», `stateReserved.ts:22`)
cannot clash with `<object>_<feature>` (always an underscore) [inferred]. The image of a slot is fixed by the planner's
own map, not by `translate` keys: a forall-created element records no trace binding (log `dcn.md`, slice b), and the
names are already in the target vocabulary [inferred].

## 7. Run (preview of f)

The generated model is run like the R-SIM-148 probe runs DemoESM: profile `ESM` (`simProfile`), `Variable` bound to
`simVariable*`, `Halting` to `simHalting`, State/Initial/Transition/guard/effect to the DemoESM roles; globals via
`modelGlobals(lookup, modelId, configRaw)` (variableDomain.ts@cde98a416:162, **provisional**). A probe in the shape of
`sim-variables.ts` would check: (1) conformance of the generated model; (2) Reset gives `Charging`/`Safe` and no
`halting-initial` defect (`netCompile.ts:607`); (3) the scenario of `dcn-drone-run.ts` (Tick until Ready, `takeOff`, three
Ticks; header 1-22) gives the classification sequence Charging ×n → Ready → Flying → Flying on both nuclei. A headless
path exists: `simulate(run: ModelRun, scenario: ScenarioRecord)` (`oracle.ts:216`) replays a scenario on the core and
`compareTraces` (154) compares two traces under a text map, so (f) can map ESM transitions to DCN entries through
`Transition.dcnEntry`. Not measured here.

## 8. Blast radius and risks

Files an A' implementation touches [inferred]: new `frontend/src/model/dcn/dcnToEsm.ts` + test; `frontend/src/jjtl/executor/executor.ts`
(optional host builtins) + `frontend/src/jjtl/SPEC.md` §7.2 + test; a GeneratedESM metamodel fixture and a `.jjtl` (probe
or fixture under `frontend/scripts/probe/`); a run probe. Critical zone: none of `useJjomSync.ts`, `portDistribution.ts`,
`netStep.ts`, `syncState.ts`, `canvasToJjom.ts` (rule 5 not triggered). The executor change is a core-adjacent API
addition: approval needed (rule 5) — Q1.

Risks:
- R1. **R-SIM-148 not on the trunk**: `Variable` roles, `modelGlobals`, the domain grammar and the `simVariable*` keys are provisional. Every place depending on them: §2 `Variable` class, §6 table, §7 run, slices e3-e5.
- R2. **Product enumeration near the cap** (§4): any range widening fails `too-large`. Mitigation: extend the representative form to linear atoms, or prune with a cheaper check, or accept unpruned (unsatisfiable guards are harmless but clutter).
- R3. **Fold stand-in**: the regex fold was a measurement aid; the real fold through `bindDcn` is not yet written, and a navigation that is not single-valued at σ0 (`first` over an empty set) has no fold.
- R4. **Enum literals as strings** (Q6) unmeasured on the ESM evaluator.
- R5. **Interleaving of machines in the ESM**: one ESM model with several machines must step one transition per step, with the `tick` event offered to every machine's enabled monitors as separate candidates, like the DCN selector (Q5).
- R6. **Guard size** grows as 2^|classes| conjuncts per target; Mode is 4 classes, fine; a 10-class viewpoint is not.

## 9. Slice plan

| slice | content | files | tests / gate | waits for R-SIM-148 |
|---|---|---|---|---|
| e1 | pure planner: machines, states, initial, transitions, guards, effects, variables; real fold via `bindDcn`; R-DCN-48 and R-DCN-50 preconditions as defects | `model/dcn/dcnToEsm.ts`, `__tests__/dcnToEsm.test.ts` | the §4 table and §5 terms as assertions; mutation bench on prune and halting; typecheck, vitest | no |
| e2 | executor host builtins (`hostBuiltins` option), SPEC §7.2 | `jjtl/executor/executor.ts`, `jjtl/SPEC.md`, test | executor tests; needs approval (rule 5) | no |
| e3 | GeneratedESM metamodel fixture + role bindings; ranged drone copy (R-DCN-48) | probe fixture scripts | conformance of an empty model; roles complete | **yes** |
| e4 | `dcn_to_esm.jjtl` + probe: generate, conform, simulate | `.jjtl`, probe | probe MEAS lines; Reset gives Charging/Safe | **yes** |
| e5 | classification-sequence preview vs `dcn-drone-run` scenario, headless through `oracle.simulate` | probe | same sequence on both nuclei | **yes**; feeds (f) |

## Open questions for Alfonso

1. Approve the optional host-builtin hook on `JjtlExecutor` (e2), which is what keeps A' a JjTL transformation?
2. Terms bound as finished target-vocabulary texts (planner substitutes) rather than through `translate`: acceptable?
3. Root container of the generated model: one `EsmModel` holding machines, events and variables, or DemoESM's own root?
4. `power` (written, never read by an invariant): slice it away (cone of influence) or keep it as a variable with domain `-1..15`?
5. ESM execution of several machines: one model with interleaved machines (one transition per step) as assumed, or one ESM model per machine?
6. Enum values as string literals (`"Fault"`) in effects: confirm, or should R-SIM-148 offer an enum literal syntax?
7. Generate `vmax` as a constant variable so the coherence verdict `speedLimit` can be checked in (f), or leave verdicts out of (e)?
8. Proposed ranges distance 0..100, speed 0..15, wind 0..30, temp −20..50, rain 0..10: confirm for the ranged copy?
