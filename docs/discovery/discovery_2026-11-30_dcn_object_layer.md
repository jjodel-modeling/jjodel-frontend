# Discovery: DCN to nuXmv through the object layer (slice 3 of OL)

- **Prompt-ID**: P-2026-11-30-2255 (chat C-2026-11-30-2155, front `dcn`, lane discovery, read-only)
- **Session**: 4eb04bdd-4232-4f9c-b0b0-84bfe18d1186
- **Tree**: `~/jjodel-w-dcnol`, branch `dcn-ol-disc`, HEAD `10894181d` (clean at start)
- **Executor model**: Opus 5.5 (`claude-opus-5-5`)
- **Date**: 2026-11-30

This report is a set of hypotheses with evidence, not a reference. Whoever uses it rereads the real files.
Tags: **[read]** = read from a file at HEAD `10894181d`; **[measured]** = a command run in this phase on that HEAD.
Nothing was executed against the simulator or nuXmv in this phase.

## 0. Goal and hypotheses under test

Goal: find what slice 3 (DCN through front end C of the object layer) needs, so that the chat can write the
implementation prompts and Alfonso can ratify §9.4 of the note.

| # | Hypothesis (from the prompt and the note) | Verdict |
|---|---|---|
| H1 | §9.4 maps DCN onto OL-Core as written | **partly**: four rows hold, the redefinition row is contradicted by the simulator, the classification row needs a construct OL-Core lacks, five concerns are omitted (§1) |
| H2 | `compileModelRun` gives a DCN run that `fromCompiledNet.ts` can read | **falsified**: DCN needs its own front end (§2) |
| H3 | The step mode can be declared by the model without touching the critical zone | **holds** for every option found (§3) |
| H4 | R-OL-5's absorbing `halted` covers the DCN halting role | **partly**: the variable covers it, the conditions that set it do not exist in OL-Core yet (§4) |
| H5 | The ranged drone of R-DCN-62 is on the trunk and is the right first model | **partly**: it is on the trunk as a probe fixture over an export outside the repo; right first model, not the only one (§5) |
| H6 | The DCN metamodel is shipped as a library metamodel, so the OL-Core metamodel can be shipped the same way | **falsified**: neither DCN nor GeneratedESM is shipped (§6.2) |

## 1. Q1 — §9.4 against the code

### 1.1 Rows

**Static class, attribute, operation → `OlClass`, `Attribute`, `OlOperation`.** Holds, with one shift: the compiler
does not work per class but per (instance, operation). `frontend/src/model/simulation/dcn/dcnCompile.ts:7-8`
«One transition per (instance, operation) invocation and one per (instance, viewpoint, monitor) tick contribution».
Each invocation is its own event: `dcnCompile.ts:330` `triggers: kind === 'tick' ? [DCN_TICK_EVENT] : [id],`. In OL
terms: one event per invocation id plus `dcn-tick` (R-OL-3), parameters as `params` (R-OL-8;
`dcnCompile.ts:317-323`). [read]

**Dynamic class folded into the static class (dormant slots, R-DCN-3).** Holds. `dcnCompile.ts:29-31` «one attribute
per feature of `featureClosure` (own, inherited, dormant through `featureSources`, R-DCN-3)», declared per instance
(`dcnCompile.ts:298`). Since σ is declared per instance and not per class, the front end can emit one `OlClass` per
static class or one per instance; the flattening gives the same `.smv` either way. [read]

**Classification `self.in(V::D)` as a `DEFINE`.** Does not hold as written: OL-Core has no named definition. The
`OlProgram` fields are `name, stepMode, classes, objects, inputs, events, properties` (`olTypes.ts:24-34`); search
`grep -n "haltWhen\|haltUnless\|defines" olTypes.ts` returns nothing (control: `grep -c halt olTypes.ts` = 2).
[measured] Front end C for Petri inlines derived attributes where they are read
(`fromCompiledNet.ts:11` «a derived one is inlined where it is read (boolean only)»), so the DCN front end can inline
the invariant of D in every guard and property that reads it, with the cycle guard `derivedStack`
(`fromCompiledNet.ts:109`). A `DEFINE` per (object, class) is readability, not semantics: optional OL-Core addition.
The invariants read slots as plain member access (`self.battery`), not as `x.[a]`, and the fold of OL-Core knows
only `x.[a]` as state (`olFold.ts:9` «`x.[a]` needs a folded element on its left»): the DCN front end must rewrite a
slot read into a `StateAccess` leaf before folding, and a `SlotTarget` action target (`jjel/types/ast.ts:420`) into
a `StateAccess` target. [read]

**Redefinition of F in D → extension gated by `invariant_D and pre` (R-OL-2).** **Contradicted by the simulator.**
R-OL-2: «The enabledness of an extended operation is the guard of the class that declares it». The DCN step instead
makes the invocation a candidate when the static operation **or** any redefinition is enabled:
- a redefinition is re-triggered by the static operation's event, `dcnStep.ts:254`
  `triggers: redefined !== undefined ? [redefined] : t.triggers`;
- its guard is the class test then its own precondition, `dcnStep.ts:326-342`;
- the candidates are grouped under the static id even when the static one is not among them, `dcnStep.ts:382`
  `const key = policy === 'sync' ? DCN_SYNC_SELECTOR : m.redefines.get(c.transition) ?? c.transition;` and
  `dcnStep.ts:393` `own.get(id) ?? { transition: id, unsafe: null }`;
- the fused step runs the members that were enabled, `dcnStep.ts:406` `const chosen = members.map(id => byId.get(id)!);`.

So in the simulator: enabled(F) = pre_F ∨ ⋁_D (inv_D ∧ pre_D,F), and each contribution applies under its own
guard. R-OL-2 gives enabled(F) = pre_F. They differ exactly when pre_F is false and an active redefinition is
enabled: the simulator fires the redefinition alone, R-OL-2 refuses. [read; not measured: no test of
`dcnStep.test.ts` puts a false static guard beside a true redefinition (the redefinition tests are at
`dcnStep.test.ts:293, 409, 419, 437, 563`), so the reading of `:382-406` is the only evidence.]
Consequence: by the identity requirement of note §2 front end C cannot map a redefinition to an OL extension. It
emits one operation per invocation, with `pre` the disjunction above and each write gated in its right-hand side
(`t := if g then e else t`, which `olExprToSmv.ts` already prints: `olToSmv.test.ts:218` «prints enumerations,
conditionals and implication»). §9.4's sentence «a dynamic class adds effects while it is active and never blocks the
static operation» holds in both; «the static operation never fires without its own guard» holds only in R-OL-2.
Either the row changes or the simulator does (question 1).

**Monitor of D → operation triggered by the tick input, gated by `invariant_D`.** Holds, with «input» read as
«event»: `dcn-tick` is an event (`dcnCompile.ts:51`), so R-OL-3 applies. A monitor has no precondition
(`dcnCompile.ts:314` reads the precondition only `kind === 'invocation'`). [read]

**Interleave, Sync → `stepMode` (R-OL-1).** Holds on the back end. Under Sync the back end's enabledness includes
the event (`olToSmv.ts:310-314`), so «every enabled instance accepting `ev` fires», which is what the DCN Sync does
(`dcnStep.ts:46-48` «Sync fires every candidate of the input in one parallel assignment read on σ»). The mode is not
read from the model today (§3). [read]

**W6 of R-DCN-23 → W6 of §3.7.** Holds in practice, the two are not the same rule. R-DCN-23: «two viewpoints never
write the same property, and a static operation writes only properties no viewpoint writes», in every mode. OL W6
(`olFlatten.ts:19-21`): under Sync only, per target and object, two writers of different objects are refused, two of
one object become `INVARSPEC !(en_a & en_b)`. Two contributions of the same viewpoint writing one slot are legal in
R-DCN-23 and become an obligation in OL. On the drone, `charge` (Charging) and `drain` (Flying) both write `battery`
(`frontend/scripts/probe/dcn-drone-fixture.ts:269, 273`); their invariants exclude each other through `speed`
(`:268` `self.speed == 0`, `:271` `self.speed > 0`), so the obligation is provable. Where an obligation fails the
simulator halts `double-assignment` (`dcnStep.ts:36-38`) and the `.smv` picks the first `case` branch: front end C
needs a conditional halt there, not an obligation (§4). [read]

**`Integer` not exported (R-DCN-6).** Holds: `dcnCompile.ts:286-288` lists every unbounded `Integer` as
`unexportable`. Finding beyond the row: an attribute no body writes is frozen in OL terms (§3.2 of the note), and
`olFold.ts:7-8` folds a subexpression «that does not depend on the step» to a literal; an unbounded `Integer` that no
body writes needs no domain. On the drone that is `vmax` and every sensor reading (§5). R-DCN-6 could be narrowed to
written attributes (question 6). [read]

### 1.2 Rows the table omits

1. **Coherence verdicts (R-DCN-28, R-DCN-31).** They are reports, not halts (`dcnCoherence.ts:5-7` «A trajectory
   σ0, σ1, … is admissible under C = (φ, ψ) iff φ holds at every σi and ψ holds on the trajectory»). They map to
   `OlSpec`: φ per instance of the context as `INVARSPEC`; `BoundedPersistence(c, k)` as `G !(c ∧ X c ∧ … ∧ X^k c)`;
   `BoundedResponse(t, r, k)` as `G (t → (r ∨ X r ∨ … ∨ X^k r))`, both expressible with the `OlFormula` skeleton
   (`olTypes.ts:147-150`). Three parity traps, unmeasured: the stutter after `halted` continues the trace in nuXmv
   while the simulator stops (`c` persisting through the stutter is a hit in nuXmv only), so every pattern needs a
   `!halted` conjunct; whether a discard (the `idle` branch) is a «committed step» of R-DCN-31 decides whether it
   counts toward k; a response «still open at the end is pending» (`dcnCoherence.ts:14-15`), which has no analogue on
   infinite traces.
2. **ψ properties.** As item 1; they are the only temporal properties a DCN model declares.
3. **`halted` and the DCN halts.** `dcnStep.ts:50-55`: ranges, then `unclassified`, then `ambiguous`, checked on
   σ′, keeping σ. Ranges are the back end's domain halt; the other two need a post-state halt (§4).
4. **Enumerations (R-DCN-60).** R-DCN-60 is about the effects that `dcn_to_esm` writes. The DCN source writes the
   qualified form: `dcn-drone-fixture.ts:261` `['injectFailure', ['self.status := SensorStatus.Fault']]`. The front end
   must map an enumeration literal element to the OL literal name of the domain `compileDcn` declares
   (`dcnCompile.ts:24-25` «the enumeration's literals»). What `SensorStatus.Fault` evaluates to in the DCN action mode
   (a string or an element) is unmeasured; if an element, `dcnStep.ts:212` would halt the action («not a boolean, a
   number or a string»), which the front end has to reproduce. Measure first in slice 3a.
5. **Bare names (R-DCN-54).** The step qualifies precondition and body in the scope `readDcnStep` records
   (`dcnStep.ts:157-165`, `:300-319`). The front end must read the same `DcnStepModel.bareNames` and call the same
   `qualifyBareNames`, or parity is lost by construction.

## 2. Q2 — Front end C for DCN

`compileModelRun` refuses a DCN model: `codegen/target/js/access.ts:199-200`
`const stc = netStcFromRoles(bag); if (!stc || !bag) return { kind: 'refused', ...`; `grep -c -i dcn access.ts` = 0
(control: the same file matches `netStcFromRoles` at `:199`). [measured] The DCN run is assembled only in the UI
bridge, `components/editor-v2/sim/simBridge.ts:856-873` (`dcnInputOf` → `compileDcn` → `readDcnModel` →
`readDcnStep` → `dcnNucleus`). `fromCompiledNet.ts` cannot read it either: its `CompiledRun` carries
`guards: ReadonlyMap<string, readonly CompiledGuard[]>` (`fromCompiledNet.ts:51`), while DCN guards are text in
`DcnEntry.guard` plus a class test (`dcnCompile.ts:90-95`), compiled in the DCN subset mode at step time
(`dcnStep.ts:337`).

**Recommendation**: a new pure front end `model/objectLayer/fromDcnRun.ts` reading `DcnStepModel` and a
`SimSnapshot`, both built by the caller (R-OL-8 «`model/objectLayer/` imports `model/simulation/` only»). A pure
`dcnInputOf` lives in `components/editor-v2/problems/dcnToProblems.ts:123`: the caller (a probe, later the exporter)
imports it; the front end does not.

| Shared with the Petri path | New for DCN |
|---|---|
| `SmvNamer`, `smvIdentifier` (`smvNames.ts`) | slot read → `StateAccess` leaf, `SlotTarget` → `StateAccess` target |
| `olFold` and its two failure kinds (`olFold.ts:14-17`) | classification inlined from the invariants, with cycle guard |
| `olAnd`, `olOr` (`olFlatten.ts`) | one operation per invocation: pre = static ∨ redefinitions, writes gated by `if then else` (§1.1) |
| R-OL-6 defective transition as `en := FALSE` with comment | the post-state halt for `unclassified` / `ambiguous` (§4) |
| explicit `halt` for a firing that halts every time | conditional halt for a double write of two active contributions (§4) |
| `compileActions` (with `{ dcn: true, bareTarget: true }`, `dcnStep.ts:349`) | bare-name qualification from `DcnStepModel.bareNames` |
| `OlSpec` for user properties | φ / ψ as properties, with the `!halted` guard (§1.2) |

**OL-Core features DCN exercises first, and their back-end tests today** [measured by `grep -c` on the three test files]:
- *Sync*: `olToSmv.test.ts:174` `describe('olToSmv: Sync (§4.5, R-OL-1)'`, three tests (`:190, :197, :201`);
  `olFlatten.test.ts:181-202` four tests; the shift pilot is a nuXmv golden in `smvOracle.test.ts`. **No test
  combines Sync with events** (the `ev` tests `olToSmv.test.ts:138-150` are Interleave), and DCN Sync is always
  event-driven. **No Sync parity against the simulator**: `smvOracle.test.ts:6-7` checks the pilots against «a small
  interpreter over `olFlatten`», not `dcnStep`.
- *`replaces` and inheritance of operations*: `olFlatten.test.ts:46-77` (dispatch, enabledness from the declarer,
  gated extension write, nearest replacing class, inherited-target refusal, counter pilot), `olToSmv.test.ts:107`.
  Tested. DCN does **not** exercise them if §1.1 holds (redefinitions are not extensions); it exercises them only
  through UML generalization between static classes (`Sensor` → `WindSensor`, `dcn-drone-fixture.ts:280-284`), where
  the ops come from the general and none is redefined.
- *Operation parameters*: `olToSmv.test.ts:157`, one test. *Extension params*: refused, `olFlatten.ts:389`.

## 3. Q3 — Step mode as a property of the model (C7)

State today [read]: the policy argument defaults to Interleave, `dcnStep.ts:248`
`export function dcnNucleus(m: DcnStepModel, snapshot: SimSnapshot, policy: DcnPolicy = 'interleave')`, and the bridge
never passes it, `simBridge.ts:873` `const nucleus = dcnNucleus(stepModel, snapshot);`. The run policy of the panel
holds only `choices` and `k`, in memory per model (`simRunState.ts:133-138`, `:146`, `:529-531`). No role names a
step mode: `grep -c -i "stepMode\|dcnStep\|simDcnPolicy" roleCatalog.ts` = 0, control `grep -c simRedefines
roleCatalog.ts` = 1. [measured] So Sync is unreachable in the app today. R-DCN-22 and R-DCN-52 do not constrain where
the mode lives; R-DCN-52 keeps `dcn_to_esm` Interleave-only, which is a reason the `.jjtl` route of §6 and the ESM
route will differ under Sync.

| Option | Where the value lives | Granularity | Files | Cost |
|---|---|---|---|---|
| **S1** a dcn role `simDcnStep` naming an M2 attribute of the root metaclass (`Package` in the DCN metamodel, `uml-class-object-fixture.ts:85` `['Package', 'packagedElements', ...]`), read on the M1 root object | the model (M1) | per model | `roleCatalog.ts` (row), `dcnRoles.ts` (`DcnStc` field), `simProfiles.ts` / `profileCodec.ts` (dcn group, `DCN_OFF`), `dcnStep.ts` or `simBridge.ts` (read and pass), roles dialog row, `dcn-drone-fixture.ts` (attribute) | medium; follows the convention of `overlapping` / `complete` (`dcnStep.ts:130-134`, `:143`) |
| **S2** an M2 attribute found by name, as `rangeMin` is (`dcnToProblems.ts:55-60` `FEATURE_NAMES`) | the model (M1) | per model | `dcnToProblems.ts` (`FEATURE_NAMES`, `DcnFeatures`), `dcnCompile.ts` (`DcnFeatures` field, optional property: rule 11 ok), `simBridge.ts:873`, `dcn-drone-fixture.ts` | low; a name hardcoded where R-DCN-8 prefers roles |
| **S3** a constant key in the metamodel's bag (`_state.simDcnStep`), as `simProfile` is (`simRoleStatus.ts:249`) | the metamodel | per metamodel | `simBridge.ts`, the panel, the run signature picks it up through the `sim*` keys (`dcnToProblems.ts:148`) | lowest; every model of the metamodel shares one mode, and JjTL cannot set it |
| **S4** a key in the M1 model's `_state` | the model, outside its content | per model | `simBridge.ts`, panel, persistence of `_state` | low; invisible in the model and to JjTL |

None touches `useJjomSync.ts`, `portDistribution.ts` or `viewpoint/ir/`. S1 and S2 add an attribute to the DCN
metamodel, which lives only in a probe fixture (§6.2), so no VersionFixer is involved; absent means Interleave
(R-OL-1), so old models keep their behaviour. **Recommended: S1** (per model, read by the simulator and the exporter
through the same `DcnStc`, settable by a `.jjtl`). Owner: DCN front, as the C7 ticket says
(`docs/log-inbox/object-layer.md:23`).

## 4. Q4 — Halting and S5

R-OL-5's `halted` is absorbing and keeps σ (`olToSmv.ts:377-388`), which is what every DCN halt does
(`dcnStep.ts:55` «A halt keeps σ, as the core's do»; `:437-440`). What OL-Core can set it with today: a domain halt per
write (`olToSmv.ts:289-294`) and the constant explicit halt (`olTypes.ts:83-88` «every firing of an instance sets
`halted`»). Per DCN halt:

| DCN halt | Covered today? |
|---|---|
| range (`domain`) | yes, back end domain halt |
| action defect, `undeclared` (`dcnStep.ts:365-376`) | yes when it halts on every firing (explicit `halt`, as `fromCompiledNet.ts:19-21`) |
| `double-assignment` of two active contributions (Interleave fusion, or Sync) | **no**: needs a halt on a pre-state condition (g_a ∧ g_b) |
| `unclassified`, `ambiguous` on σ′ | **no**: needs a halt on a post-state condition |

Two OL-Core additions would cover all of it (owed to the `object-layer` front, a note for it, not written here):
**A1** `OlOperation.haltWhen?: JjelExpression`, a pre-state condition generalizing `halt: true` (the Sync print
already conjoins per-operation halts with `en`, `olToSmv.ts:302`); **A2** `OlProgram.haltUnless?: JjelExpression[]`,
predicates checked on the post-state, for which the back end substitutes each variable's next value (per branch
under Interleave, the `case` under Sync). Under Interleave the front end could compute A2 itself through A1 by
substituting its own writes; under Sync only the back end knows the combined post-state.

**S5 and R-SIM-149.** The halting role belongs to the ESM path (memo
`docs/ratifiche/claude_2026-11-29_memo_simulator_answer_dcn_roles.md:10` «ESM only»); the OL route maps the DCN
halts directly and never generates a halting state. S5 itself is a gap in Petri front end C: `grep -c halting
fromCompiledNet.ts` = 0, control `olToSmv.ts` = 8 [measured], while `netStep.ts:276-279` halts a step whose
post-marking marks a halting place. Since a post-marking is the pre-marking plus the net effect, A1 is enough for S5
(`haltWhen: p.tokens + δ > 0`). Recommendation: A1 lands first, in the object-layer front, as the S5 slice agreed
with the simulator front; A2 with DCN slice 3b.

Halt order: the simulator reports the first of range, unclassified, ambiguous (`dcnStep.ts:50-54`); `halted` is one
boolean, so the order matters only when a counterexample is mapped back to a reason.

## 5. Q5 — First case and oracle

**On the trunk?** Yes, as a probe: `frontend/scripts/probe/dcn-drone-ranged-fixture.ts:1-2` «the ranged copy of the
drone (R-DCN-48, R-DCN-62, R-DCN-58), node only, no browser». It reads an export **outside the repo**:
`:29` `export const DRONE_FILE = process.env.DCN_FILE || \`${homedir()}/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel\`;`
(the file exists on this Mac, `ls ~/jjodel-demo-exports/dcn/` [measured]). A vitest oracle needs that export
committed as a fixture, as `frontend/scripts/probe/fixtures/scene_3_DemoESM.jjodel` is (question 8).

**What the drone exercises** [read, `dcn-drone-fixture.ts:265-308`]: monitors on the tick (`charge`, `drain`), a
dynamic-class operation (`takeOff` in Ready, `rampUp`/`rampDown` in Flying), static operations through
generalization (`injectFailure`, `reset` on `Sensor` subclasses), enumerations, a dormant slot (`chargeRate`),
φ (`speedLimit`) and both ψ patterns, completeness (Mode `complete: true`; distance > 0 with speed 0 is in no class
of Mode, so `unclassified` is reachable through `rampDown`). It does **not** exercise redefinitions:
the drone declares none (the only `redefines` hits in the fixture are the metamodel feature and views,
`:144, :691, :1072`), and `land` with its redefinition exists only in the bench, `dcnStep.test.ts:124, :144`. Nor
`ambiguous` reachably (Mode is `overlapping: true`; Alert is constant, below), nor Sync.

**State space** [read; arithmetic, not measured]: the bodies write only `battery`, `speed`, `power`, `distance` and
the four `status` slots. Nothing writes the sensor readings, `vmax` or `chargeRate`, so they are frozen and fold to
constants, and the Alert class of the WAU is fixed for a given model. Nominal written space:
101 (distance) × 16 (speed) × 17 (power) × 101 (battery) × 3⁴ (status) ≈ 2.2·10⁸ (~28 bits), plus `halted` and the
IVARs. Trivial for nuXmv's BDD engine. The ranges of R-DCN-62 on the readings matter for `dcn_to_esm` (R-DCN-48), not
here. Whether the readings should be environment inputs, so that Alert moves, is a modelling question (question 7).

**Oracle**: the shape of `smvOracle.test.ts` (`:1-8`): goldens printed by the front end, `npm run oracle:smv`
(`frontend/package.json:117`) runs nuXmv and records verdicts and counterexamples; the test replays every
counterexample on the simulator core and compares the reachable set with a search of the simulator core
(`smvOracle.test.ts:380, :403`). For DCN the core is `dcnNucleus` under Interleave over all events and argument
values. A BFS through the JjEL evaluator over the full ranged drone is likely too slow for a unit test (unmeasured);
recommended: the full ranged drone for nuXmv verdicts and counterexample replay, a reduced copy (distance 0..10,
battery 0..20) for the reachable-set equality.

**Recommended order**: 3a ranged drone, Interleave, no redefinition (needs the slot rewrite, the enum mapping, A2);
3b the bench model with `land` and its redefinition (needs question 1 settled and A1); 3c Sync, after C7 (S1), on a
model where two viewpoints tick together.

## 6. Q6 — The JjTL form

### 6.1 The metamodel

One metaclass per `olTypes.ts` interface, names as in note §9.2, which already names them as metaclasses:
`Program` (`name`, `stepMode : StepMode = interleave`, compositions `classes`, `objects`, `inputs`, `events`,
`properties`); `OlClass` (`isAbstract`, `supers : OlClass[*]`, compositions `features`, `operations`); `Attribute`
(`type`, `isFrozen`, `defaultValue : Expression[0..1]`); `Reference` (`target : OlClass`, `lower`, `upper`);
`OlOperation` (`pre : Expression[0..1]`, `body : Action[*]`, `replaces`, `halt`, `triggers : Event[*]`, composition
`params : Parameter[*]`, and A1 `haltWhen : Expression[0..1]` if adopted); `OlObject` (`class`, composition `values`,
`comments` as text); `Value` (`feature`, `expr : Expression[0..1]`, `objects : OlObject[*]`); `Input`, `Event`,
`Parameter`; `Spec` (`kind : SpecKind`, composition `formula`).

- **Types**: either the class tree of §9.2 (`BooleanType`, `EnumType`, `RangeType`, `WordType`) or one text
  attribute in the domain syntax R-SIM-148 already uses for ESM variables («`boolean`, `m..n`, `{A, B}`», memo
  `:9`), extended with `word[N]`. Recommended: the text form, one parser for two metamodels.
- **Guards and effects**: features typed `Expression` and `Action`, so that R-DCN-45 `translate` applies along the
  trace, as GeneratedESM does (`generated-esm-fixture.ts:14` «Transition guard: Expression[0..1], effect: Action[0..*]»).
  `+=` needs the `Action` grammar to accept it; whether it does is unmeasured (question 10).
- **State reads**: OL-Core reads state as `x.[a]` (`olTypes.ts:8-9`); a `.jjtl` would copy DCN text `self.battery`.
  The rewrite to `x.[a]` belongs in the bridge, the same function the TypeScript front end calls (§2), so the two
  routes cannot diverge on it.
- **Formulas**: JjEL has no temporal operator (`olTypes.ts:142-146`). A tree of metaclasses `Atom(expr :
  Expression)`, `Unary(kind)`, `Binary(kind)` mirrors `OlFormula` with no new parser. Recommended.

### 6.2 Where it lives, and the bridge

Neither precedent is a shipped library metamodel. DCN: the catalog lists it as deferred,
`frontend/public/library/catalog.json` `{"id": "dcn", "kind": "sealedNotation", "label": "DCN (Dynamic
Classification Notation)", ..., "status": "deferred", ..., "notes": "Decided for a later round."}` [measured]; the
metamodel is built by `frontend/scripts/probe/dcn-drone-fixture.ts:8-9` in a dev server and exported outside the repo
(§5). GeneratedESM: built in memory by `frontend/scripts/probe/generated-esm-fixture.ts:5-6` «Built on the committed
DemoESM scene (`fixtures/scene_3_DemoESM.jjodel`, read, never written)». Recommended: the OL-Core metamodel as a node
fixture in the GeneratedESM form (`frontend/scripts/probe/ol-core-fixture.ts`, name only), shipping in the catalog
decided later with DCN. Bridge: `frontend/src/model/objectLayer/fromOlModel.ts` (name only), pure, from an idlookup
read view to `OlProgram`; owner the `object-layer` front.

### 6.3 A print from `OlProgram` back to a model

Not needed for the oracle. `olPrint.ts` already dumps an `OlProgram` as text (`olToSmv.test.ts:236` «dumps a program
in the notation of the note»), so the oracle is: on the same DCN model, `olPrint(fromDcnRun(...))` equals
`olPrint(fromOlModel(run of dcn_to_ol.jjtl))`, and the two `.smv` texts are equal. Both are canonical only if the two
routes order classes, objects and operations the same way; the bridge should sort by the order of the source model,
as `compileDcn` does (`dcnCompile.ts:337`). A model print is worth it only to inspect an `OlProgram` in Jjodel's
editor; not in this slice.

### 6.4 Reuse from `dcn_to_esm`

No `.jjtl` is on the trunk yet: `git ls-files | grep -c "\.jjtl$"` = 0, control `\.jjodel$` = 16 [measured]; e4 is
open.
- Reusable: the host-builtin option of `JjtlExecutor` (R-DCN-55, slice e2) to call TypeScript where JjTL cannot; the
  R-DCN-54 qualification before `translate` (the walker is exported for that, R-DCN-54); R-DCN-45 `translate` of
  `Expression` / `Action` features; R-DCN-49 folding of link navigation (Alert's `self.ownedSensors.first(...)`,
  `jjel/transform/__tests__/droneTexts.ts:7`), which `olFold` already does on the TypeScript side (`olFold.ts:165-179`).
- Not reusable: the planner `dcnToEsm.ts` (it enumerates classification combinations as states; the OL mapping keeps
  slots as state and has no state enumeration), the GeneratedESM target, the halting states of R-SIM-149, and the
  Interleave-only restriction of R-DCN-52.
- Risk: if the `.jjtl` calls the TypeScript front end through a host builtin for the mapping itself, the parity
  oracle of §6.3 compares a function with itself. The `.jjtl` should map classes, attributes, objects, operations
  and monitors declaratively and reserve host builtins for qualification, folding and the redefinition disjunction.

### 6.5 Draft decision row

> **R-OL-9** (2026-11-30, decided by Alfonso in chat C-2026-11-30-2155 at 23:00, evidence: read, verified: none,
> reversible: trunk). **OL-Core gets a Jjodel metamodel as the target of JjTL front ends, with a bridge to
> `OlProgram`; the TypeScript IR stays normative.** The metamodel mirrors `olTypes.ts` one metaclass per interface,
> guards and effects as `Expression` / `Action` features translated along the trace (R-DCN-45), formulas as a tree of
> metaclasses. The pure bridge `model/objectLayer/fromOlModel.ts` turns a conforming model into an `OlProgram` and
> is the only reader of the metamodel; the back end is unchanged. Amends note §9.2 («no user-facing metamodel») and
> answer Q10 of §8: the metamodel exists as a transformation target, and still has no concrete syntax beyond what
> Jjodel gives any metamodel; no front end writes it from the TypeScript side. Parity: on the same source,
> `dcn_to_ol.jjtl` plus the bridge and the TypeScript front end give the same `olPrint` text. Discovery
> `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §6.

## 7. Dependencies and risks

- **Owners.** `model/objectLayer/` belongs to the `object-layer` front: A1, A2, `fromDcnRun.ts`, `fromOlModel.ts`
  are notes for it. C7 (S1) belongs to the DCN front. `dcnToEsm.ts` (chat C-2026-11-28-1305) is not touched by any
  recommendation here.
- **Rule 5.** A1 and A2 are optional properties on exported interfaces (rule 11 ok); whether OL-Core counts as core
  for rule 5 is the chat's call.
- **R-OL-2 vs the simulator (§1.1)** is the blocking item for redefinitions; 3a does not need it.
- **Enum literal evaluation in DCN effects** (§1.2 item 4) is unmeasured; it can turn every sensor operation into a
  halting one in the simulator, which the front end must then reproduce.
- **ψ on infinite traces** (§1.2 item 1): three semantic choices to fix before the patterns are exported.
- **Fixture outside the repo** (§5): the oracle cannot run in CI until the export is committed.

## 8. Files read

- `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` (whole)
- `docs/log-inbox/object-layer.md` (lines 19-23, by grep)
- `docs/ratifiche/claude_2026-11-29_memo_simulator_answer_dcn_roles.md` (lines 9-21, by grep)
- `docs/decisions.md` (R-DCN-23 `:8161-8166`, R-DCN-45 `:8246-8250`, R-DCN-48 `:8261-8264`; the rows injected in the prompt)
- `frontend/src/model/objectLayer/olTypes.ts` (whole), `fromCompiledNet.ts:1-120`, `olToSmv.ts:1-30, 246-315, 370-409`,
  `olFlatten.ts:355-404` and grep, `olFold.ts:1-30` and grep
- `frontend/src/model/objectLayer/__tests__/olToSmv.test.ts`, `olFlatten.test.ts`, `smvOracle.test.ts` (test names by grep; `smvOracle.test.ts:1-40`)
- `frontend/src/model/simulation/dcn/dcnCompile.ts:1-130, 249-372`, `dcnStep.ts` (whole), `dcnRoles.ts:1-100`, `dcnCoherence.ts:1-40`
- `frontend/src/model/simulation/netStep.ts` (grep, `:194-221`, `:276-279`), `simProfiles.ts` (grep)
- `frontend/src/components/editor-v2/sim/simBridge.ts:830-899`, `simRunState.ts:133-146, 529-545`, `simRoleStatus.ts` (grep)
- `frontend/src/components/editor-v2/problems/dcnToProblems.ts:55-60, 118-147`
- `frontend/src/codegen/target/js/access.ts:195-207`
- `frontend/src/jjel/types/ast.ts` (grep), `frontend/src/jjel/transform/__tests__/droneTexts.ts:1-15`
- `frontend/scripts/probe/dcn-drone-fixture.ts:1-25, 262-309` and grep, `dcn-drone-ranged-fixture.ts:1-40`,
  `dcn-esm-target-probe.ts:1-30`, `generated-esm-fixture.ts:1-20`, `uml-class-object-fixture.ts` (grep)
- `frontend/public/library/catalog.json` (the `dcn` entry), `frontend/package.json:117`

## 9. Questions for Alfonso

1. Redefinition enabledness: the simulator fires an active redefinition when the static guard is false, R-OL-2 does not (§1.1). Which wins for DCN? Recommended: keep the simulator (a redefinition that adds behaviour where the static operation refuses is what `dcnStep` and its tests encode); front end C writes the disjunction, R-OL-2 stays for front ends A and B, and §9.4's row reads «a guarded contribution whose guard also enables the invocation».
2. Ratify §9.4 with the amendments of §1 (classification inlined, monitor on the tick event, W6 as obligation, the five omitted rows)? Recommended: yes, the table as rewritten in §1 replaces DCN spec §9.
3. Step mode (C7): S1, S2, S3 or S4 of §3? Recommended: S1, a dcn role naming an attribute of the root `Package`, absent meaning Interleave.
4. OL-Core halts: add A1 (`haltWhen`) for S5 and DCN double writes, and A2 (`haltUnless`, post-state) for `unclassified`/`ambiguous`? Recommended: yes, A1 first as the S5 slice in the object-layer front, A2 with DCN slice 3b.
5. Do the DCN halts `unclassified` and `ambiguous` go into the `.smv` as halts (identity) rather than as properties? Recommended: as halts, with `INVARSPEC !halted` reporting them, per note §2.
6. Narrow R-DCN-6 to written attributes, exporting an unwritten unbounded `Integer` as a folded constant? Recommended: yes; the drone's `vmax` and readings then need no range on the OL route.
7. Should the sensor readings of the drone be environment inputs, so that Alert changes during a run? Recommended: not in slice 3; the simulator has no such input today and parity comes first.
8. Commit the ranged drone export as a repo fixture, as `scene_3_DemoESM.jjodel` is, so the oracle runs in vitest? Recommended: yes, in slice 3a.
9. ψ in nuXmv: guard patterns with `!halted`, count only fired steps toward k, and leave a pending response unreported? Recommended: yes to all three, after measuring whether a discard is a committed step in `dcnCoherence.ts`.
10. JjTL form: types as domain text (R-SIM-148 syntax) and formulas as metaclasses, and register R-OL-9 as drafted in §6.5? Recommended: yes; and check that the `Action` grammar accepts `+=` before the metamodel lane.
