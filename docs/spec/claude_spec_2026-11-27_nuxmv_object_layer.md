# Object layer over nuXmv: design note

**Status**: draft; Q6 and Q7 decided as R-OL-1 and R-OL-2, the findings of the discovery `docs/discovery/discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md` applied by R-OL-3..R-OL-8 in §10 (`docs/decisions.md`). Where §10 and an earlier section disagree, §10 wins. **Date**: 2026-11-27. **Target path**: `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md`.

## 1. Purpose and scope

The nuXmv input language is a good target for proofs and a poor language for writing systems: it has modules but no classes, no inheritance, and no notion of an object with an identity. This note defines an object layer (classes, objects, operations as guarded commands) and a translation scheme from that layer to the current nuXmv language.

The layer is meant as a bridge between the Jjodel meta-metamodel and nuXmv. A Jjodel model with a semantics attached through the STC becomes a program in the object layer; the program is translated to a `.smv` file. The note fixes the kernel and the translation rules. The object layer is a semantic domain, not a language anybody writes systems in: a processor is written in a hardware notation, a Petri net in its own, and each reaches the object layer through a front end (§9.3). It therefore has no concrete syntax. The notation used in the examples exists only to make the rules readable; a read-only textual print of a program (§9.1) serves the debugging of the translator.

Out of scope for this note: dynamic creation and deletion of objects, unbounded integers, reals, strings, time, true concurrency between objects, aggregates (`size()` and similar).

## 2. Relation to the simulator computational model

The simulator spec (`docs/spec/claude_spec_2026-09-13_computational_model.md`, R-SIM-7 onwards) already defines a step semantics: fixed model M, engine state, interleaving with one firing per step, a selector as input of the step, a progress constraint, parallel assignments read on the previous state, finite domains only.

This note adopts that semantics unchanged as the semantics of the object layer. The requirement is identity, not similarity: for every program, the transition system produced by the translation and the one executed by the simulator must coincide. If they diverge, Jjodel ends up with two semantics for the same model. The simulator becomes the interpreter of the object layer and the translator its compiler, and each is the parity oracle of the other.

### 2.1 Pieces that already exist

Three pieces in the trunk overlap with this note and are reused, not rewritten.

- **Bit-vectors in JjEL** (R-BV-1..10): `unsigned word[N]` and `signed word[N]` with N from 1 to 128, operator semantics checked against Verilator (R-BV-10), and the simulator's word domain read per element (R-BV-8).
- **`bvToSmv`** (`frontend/src/model/simulation/bvToSmv.ts`, R-BV-8 (4)): prints a bit-vector JjEL expression as nuXmv text, casting operands where nuXmv reads signedness differently. Its own header states that no `.smv` exporter exists yet and that it is meant for one. The translator of this note is that consumer: guards and right-hand sides go through `bvToSmv` (extended to the boolean and range fragment), not through a second expression printer.
- **The SyncRTL generator** (`frontend/src/codegen/engine/__tests__/fixtures/generator-smv.json`): a code generator that prints a synchronous RTL model as nuXmv and as Verilog from the same templates. It is a direct, synchronous translation for one metamodel. The object layer generalizes it; the RISC-V case (§7) has to reproduce what SyncRTL prints for the same design, which gives a second oracle besides the simulator.

Open point: synchronous composition (Q6 in §8). The Petri nucleus has no synchronous step; the DCN nucleus has one (Sync mode, R-DCN-22, with W6 in R-DCN-23 guaranteeing it is always defined). Whatever the object layer adopts must match one of these, or enter the simulator together with the translator.

## 3. Kernel

### 3.1 Types

Attribute types are `boolean`, enumerations, bounded integer ranges `a..b`, consistent with the decision of 2026-10-10 on simulator state attributes, and words `unsigned word[N]` / `signed word[N]` with literal N from 1 to 128 (R-BV-8). Words are required for the RISC-V case. A reference type is a class name; its values are the objects of that class (and of its subclasses) in the fixed universe.

### 3.2 Classes

A class has a name, an optional `abstract` flag, zero or more superclasses, and three kinds of members:

- **frozen features**: attributes and references whose value is fixed by the model and never changes during a run;
- **state attributes**: attributes whose value changes through operations;
- **operations**: guarded commands (§3.4).

### 3.3 Objects

The universe of objects is fixed by the model. Every object has a class, an identity, a value for each frozen feature, and an initial value for each state attribute. No object is created or deleted at run time.

### 3.4 Operations as guarded commands

An operation has a name, a guard, and a parallel assignment:

```
op <name>
  when <guard>
  do   <target> := <expr>, ..., <target> := <expr>
```

The guard is a boolean JjEL expression in the guard core (negation, conjunction, disjunction, comparisons, arithmetic on ranges, navigation). A missing guard is `true`. A target is a state attribute of `self` or of an object reached from `self` through frozen references. Every right-hand side is evaluated on the state before the step. Assigning the same target twice in one step is a defect, as in R-SIM-17 (amended by §10.4: additive effects combine, and front end C halts at run time).

### 3.5 Static quantification

Quantifiers are allowed only over collections reached through frozen references (`forall p in self.pre : ...`, `for p in self.post : ...`). Since the structure is fixed, the translator unrolls them; they never reach nuXmv. Quantification over state is not part of the kernel.

### 3.6 Inheritance of operations

A subclass operation with the same name as an inherited one **extends** it by default, as a guarded contribution (R-OL-2). The enabledness of the operation is the guard of the class that declares it, or of the nearest class that replaces it. The contribution of each extending class applies only when its own guard holds; otherwise its targets keep their value. A contribution that writes a target already written by an inherited contribution is a defect at translation time. A subclass that must restrict when the operation fires writes `replaces`.

**Replacement** is an explicit choice, marked in the subclass (`op <name> replaces`): the subclass body is the whole operation.

Since classes and objects are fixed, dispatch is resolved at translation time: for each object the translator computes the flattened body of each operation. No dispatch survives in the generated `.smv`.

### 3.7 Step semantics

A configuration is the value of all state attributes. An operation instance is a pair (object, operation). The program declares one of two step modes (R-OL-1), Interleave by default.

**Interleave.** A step chooses one enabled operation instance and applies its assignment. If no instance is enabled, the step is idle and the configuration does not change. Idle is allowed only when nothing is enabled (progress constraint).

**Sync.** A step fires every enabled operation instance together, all right-hand sides read on the previous configuration. A target that no fired instance writes keeps its value. With nothing enabled the step stutters. Sync requires W6: two distinct operation instances never write the same target, deduced from the flattened, unrolled bodies. Two operations of the same object may share a target only if their guards are proved mutually exclusive (§4.5).

## 4. Translation to nuXmv

### 4.1 Structure

Frozen structure is compiled away. References are used during unrolling and disappear; frozen attributes become `DEFINE` constants only if a property or a guard needs them.

### 4.2 State

Each (object, state attribute) pair becomes a flat `VAR` named `<object>_<attribute>`. Flat variables are preferred over arrays because they keep counterexamples readable and leave the solver nothing to abstract (alternative in Q2).

### 4.3 Selector and enabledness

The choice of the operation instance is an `IVAR sel` whose values are `<object>_<operation>` for every instance plus `idle`. Each instance gets `DEFINE en_<object>_<operation> := <unrolled guard>`, and `any_enabled` is their disjunction.

### 4.4 Transition relation

`TRANS` is a `case` over `sel`. The branch of an instance requires its enabledness, sets `next(v)` for every target, and states the frame condition `next(v) = v` for every other state variable. The `idle` branch requires `!any_enabled` and keeps every variable unchanged.

### 4.5 Sync translation

Under Sync there is no selector. Each state variable `v` with writers `w1..wk` (k is 1 under W6, more only within one object) gets `ASSIGN next(v) := case en_w1 : e1; ... en_wk : ek; TRUE : v; esac;`, and for every pair of writers of the same object the translator emits `INVARSPEC !(en_wi & en_wj)` as a proof obligation; a failed obligation is a defect. Environment inputs stay `IVAR`s. The extension of §3.6 translates in both modes as `next(t) = (G_sub ? e : t)` for each target of a contribution.

### 4.6 Properties

Properties (`INVARSPEC`, `LTLSPEC`, `CTLSPEC`) are written over object-layer names (`p1.tokens`) and translated with the same naming rule (`p1_tokens`). Counterexample traces are mapped back to object-layer names for display in Jjodel.

## 5. Example: a two-place Petri net

Object layer, provisional notation:

```
class Place {
  state tokens : 0..3;
}

class Transition {
  frozen pre  : Place[*];
  frozen post : Place[*];

  op fire
    when (forall p in pre : p.tokens > 0) and (forall q in post : q.tokens < 3)
    do   for p in pre  : p.tokens := p.tokens - 1,
         for q in post : q.tokens := q.tokens + 1;
}
```

Model: `p1, p2 : Place`; `t1 : Transition { pre = {p1}, post = {p2} }`; `t2 : Transition { pre = {p2}, post = {p1} }`; initially `p1.tokens = 1`, `p2.tokens = 0`.

*Superseded by §10.3: for parity the capacity check is not a guard but a halting branch.* The second conjunct of the guard is a capacity check. Without it, `tokens + 1` can leave the range `0..3`, and nuXmv rejects out-of-range assignments. Whether the bound belongs in the guard written by the user or is added by the translator is Q8.

Generated `.smv`:

```
MODULE main
IVAR
  sel : {t1_fire, t2_fire, idle};
VAR
  p1_tokens : 0..3;
  p2_tokens : 0..3;
DEFINE
  en_t1_fire  := p1_tokens > 0 & p2_tokens < 3;
  en_t2_fire  := p2_tokens > 0 & p1_tokens < 3;
  any_enabled := en_t1_fire | en_t2_fire;
INIT
  p1_tokens = 1 & p2_tokens = 0;
TRANS
  case
    sel = t1_fire : en_t1_fire & next(p1_tokens) = p1_tokens - 1 & next(p2_tokens) = p2_tokens + 1;
    sel = t2_fire : en_t2_fire & next(p2_tokens) = p2_tokens - 1 & next(p1_tokens) = p1_tokens + 1;
    sel = idle    : !any_enabled & next(p1_tokens) = p1_tokens & next(p2_tokens) = p2_tokens;
  esac;
INVARSPEC p1_tokens + p2_tokens = 1;
```

The classes, the references and the quantifiers are gone: only the marking is state. This is the property that keeps the state space proportional to the dynamic part of the model.

## 6. Example: extension

```
class Counter {
  state n : 0..9;
  op inc when n < 9 do n := n + 1;
}

class LoggedCounter extends Counter {
  state last : {none, up};
  op inc do last := up;
}
```

For an object `c : LoggedCounter`, the flattened `inc` has guard `c_n < 9` and assigns both `c_n` and `c_last`. If `LoggedCounter.inc` also assigned `n`, translation would stop with a double-assignment defect; the user would have to write `op inc replaces`.

## 7. Validation plan

1. Hand translation of two cases the simulator already runs (the Petri demo and the microwave), checked in nuXmv, with traces compared to the simulator. First round done on 2026-11-27 in `docs/pilots/nuxmv-object-layer/` (Petri net, word counter with extension, shift register under both steps); the microwave and the trace comparison are still open.
2. The back end on test fixtures written as `OlProgram` values, then front end C on the cases of step 1.
3. The DCN expressed in the object layer, as a test of expressiveness and of the layer as a way to give semantics.
4. A RISC-V subset (RV32I, no external memory) as a real case, written in the hardware notation and reaching the object layer through its own front end, with the SyncRTL generator as second oracle.

## 8. Open questions

**Q1.** Identity with the simulator semantics (§2): confirmed as a requirement?

**Q2.** *Answered by R-OL-8 (§10).* Flat variables or arrays indexed by object? Flat is the proposal; arrays shorten the file and may help if the universe grows.

**Q3.** *Answered by R-OL-8 (§10).* Operation parameters over finite domains, translated as extra `IVAR`s (as for event attributes, R-SIM-144)?

**Q4.** Is static quantification (§3.5) enough, or is quantification over state needed for some case?

**Q5.** *Answered by R-OL-3 (§10).* External events: a separate concept (an `IVAR` for the environment, with discard as in R-SIM-16) or operations that the environment selects?

**Q6.** *Decided by R-OL-1.* Synchronous steps. Interleaving with one firing per step fits Petri nets and state machines, not hardware: a RISC-V pipeline advances all its stages at the same clock edge. The RISC-V case needs a synchronous step where every object fires its enabled operation together, with double assignment across objects as a defect. The DCN nucleus already has this step (Sync, R-DCN-22) together with a well-formedness rule that keeps it defined (W6, R-DCN-23: no two contributors write the same property). The proposal is to reuse Sync and W6 as they are rather than define a third semantics.

**Q7.** *Decided by R-OL-2: guarded contribution, not conjunction.* Extension as guard conjunction (§3.6) is a refinement reading. Is it the intended one, or should the subclass guard only constrain its own assignments?

**Q8.** *Answered by R-OL-5 (§10).* Range overflow: guard written by the user (as in §5), guard added by the translator, or saturation?

**Q9.** *Answered by R-OL-4 (§10).* A place that is both in `pre` and `post` of the same transition is a double assignment under §3.4. Accept it as a defect, or define the net effect for this case?

**Q10.** *Settled on 2026-11-27 with Alfonso (14:15): nobody writes systems in the object layer.* OL-Core is normative as a TypeScript IR and has no user-facing metamodel; an `ObjectLayer` metamodel comes back only if a real case needs one.

**Q11.** *Answered by R-OL-8 (§10).* Front end C (§9.3) reads the compiled net plus the guard and action expressions of its sites. The alternative is a front end that rereads the model and the STC directly; it would duplicate the compiler and lose the parity by construction.

**Q12.** *Answered by R-OL-8 (§10).* State references (a reference whose target changes during a run) are out of the kernel, as dynamic structure is out of the simulator. Needed later for pointer-like hardware state (a register selecting another), where an enumeration of object ids would encode them.

**Q13.** *Answered by R-OL-5 (§10).* Halting states of the simulator (unsafe over the bound, R-SIM-23; Halted, R-SIM-29) map to an absorbing boolean `halted` in the `.smv`, set by the step that would leave a domain, so the two transition systems stay identical. The alternative, a proof obligation that no step leaves a domain, is stronger but no longer identical to the simulator.

**Q14.** Compositional verification (raised by Alfonso on 2026-11-27, open, not decided). nuXmv verifies the flat model; contract-based reasoning in the OCRA style needs a component boundary (which objects are inside), its interface (what it reads from outside and what it writes) and a contract on that interface (assumption over inputs, guarantee over outputs, both temporal formulas over interface variables only). The candidate design: reads and writes derived from the flattened bodies, as W6 derives writes; the grouping declared through a separate verification STC with roles such as component, port, assumption and guarantee, bound to whatever the DSL offers as a boundary (a containing metaclass), so that no metamodel changes; components printed as nuXmv `MODULE`s with their interface as parameters. To be reopened when the flat RISC-V model does not scale.

## 9. Abstract syntax and front ends

### 9.1 Placement

One kernel, OL-Core, defined as a TypeScript IR `OlProgram` in a pure module (proposed path `frontend/src/model/objectLayer/`, to be checked against the tree when the lane opens). One back end, a pure function from `OlProgram` to `.smv` text, which prints expressions through `bvToSmv`. Front ends produce an `OlProgram`, one per kind of source. There is no user-facing metamodel of OL-Core and no concrete syntax (§1): the only textual form is a read-only print of an `OlProgram`, for debugging the translator and reading test failures. No front end writes to a model.

### 9.2 OL-Core

Names follow the DCN metamodel where the concept is the same (`pre`, `body`, `defaultValue`), so that the DCN mapping of §9.4 is a renaming. R-OL-9 amends the «no user-facing metamodel» of §9.1: the classes below also become a Jjodel metamodel, the target of JjTL front ends, read into an `OlProgram` by the bridge `model/objectLayer/fromOlModel.ts`, with types as domain text and formulas as a tree of metaclasses; the TypeScript IR stays normative.

```
class Program extends NamedElement {
  stepMode   : StepMode = interleave    // R-OL-1
  classes    : OlClass[*]      (containment)
  objects    : OlObject[*]     (containment)
  inputs     : Input[*]        (containment)   // environment, IVARs
  properties : Spec[*]         (containment)
}
enum StepMode { interleave, sync }

class OlClass extends NamedElement {
  isAbstract : Boolean
  supers     : OlClass[*]
  features   : Feature[*]      (containment)
  operations : OlOperation[*]  (containment)
}

abstract class Feature extends NamedElement { lower, upper : Integer }
class Attribute extends Feature {
  type         : OlType
  isFrozen     : Boolean        // frozen feature or state attribute (§3.2)
  defaultValue : Expression[0..1]
}
class Reference extends Feature {
  target : OlClass              // always frozen (§3.3, Q12)
}

class OlOperation extends NamedElement {
  pre      : Expression[0..1]   // absent = true
  body     : Action[*]          // `<target> := <Expression>`, parallel assignment
  replaces : Boolean = false    // R-OL-2: false = extension
}

class OlObject extends NamedElement {
  class  : OlClass
  values : Value[*]             (containment)   // frozen values and initial state
}
class Value { feature : Feature;  expr : Expression[0..1];  objects : OlObject[*] }

class Input extends NamedElement { type : OlType }
class Spec  { kind : SpecKind;  formula : Expression }   // over OL names, §4.6
enum SpecKind { invar, ltl, ctl }

abstract class OlType
class BooleanType extends OlType
class EnumType    extends OlType { literals : String[1..*] }
class RangeType   extends OlType { lo, hi : Integer }
class WordType    extends OlType { width : Integer; isSigned : Boolean }   // R-BV-8, 1..128
```

`Expression` and `Action` are the core types of R-SIM-17. A guard or a right-hand side reads `self`, frozen references, inputs as `input.x`, and nothing else.

### 9.3 Front ends

**C, the simulator (first).** From a run's `CompiledNet` (`frontend/src/model/simulation/netTypes.ts`) plus the guard and action expressions of its sites, read from the model. The Petri nucleus maps to one class per role (place, transition) with the operation `fire` on transitions; the DCN nucleus maps as in §9.4. This front end is the `.smv` exporter of the simulator plan (computational model spec §9, steps 4 to 6), and it gives the parity oracle on models that already run: the Petri demo, the microwave. It has to cover what the simulator does beyond the kernel: event instances and the discard step (R-SIM-16), `else` guards (R-SIM-25), inhibitors, weights, the bound and the halting states (Q13).

**A, fixtures.** `OlProgram` values written in TypeScript or JSON, for the tests of the back end. Not a user-facing front end.

**B, ontological.** Any metamodel that declares the R-OI instantiation relation (`_state.ontoBindings`, R-OI-2, R-OI-6) plus operation roles still to be named: operation container, `pre`, `body`, `replaces`, and the frozen flag of a feature (UML `isReadOnly` is the natural binding). The UML metamodel of the instance-of front is the first client. It needs R-OI in the trunk.

### 9.4 DCN in OL-Core

| DCN | OL-Core |
|---|---|
| static class, attribute, operation | `OlClass`, `Attribute`, `OlOperation`; one operation per (instance, operation) invocation, each its own event (R-OL-3), parameters as `params` (R-OL-8) |
| dynamic class D of viewpoint V | no class of its own: its attributes join the static class (dormant slots, R-DCN-3), declared per instance |
| classification `self.in(V::D)` | the invariant of D inlined in every guard and property that reads it, with a cycle guard; a `DEFINE` per (object, class) is optional readability. A slot read `self.a` becomes a `StateAccess` leaf and a `SlotTarget` a `StateAccess` target, before folding |
| redefinition of F in D | a guarded contribution whose guard also enables the invocation (R-OL-10): `pre` is the static guard or, for each D, `invariant_D and pre` of the redefinition; each write is gated by its own guard. R-OL-2 stays for front ends A and B |
| monitor of D | an operation triggered by the `dcn-tick` event (R-OL-3), gated by `invariant_D`, with no precondition |
| Interleave, Sync of R-DCN-22 | `stepMode` (R-OL-1), declared by the model through a dcn role on an attribute of the root metaclass, absent meaning Interleave (R-DCN-63) |
| W6 of R-DCN-23 | the W6 of §3.7: two writers of one target on one object are the obligation `INVARSPEC !(en_a & en_b)`, on two objects a defect. A double write of two active contributions, which the simulator halts as `double-assignment`, is a halt on the pre-state condition `haltWhen` (A1, R-OL-11) |
| `Integer` attribute | written by some operation or monitor: not exported (R-DCN-6); written by none: frozen, exported as a folded constant (R-DCN-64) |
| coherence φ (R-DCN-28) | an `invar` property per instance of the context |
| coherence ψ (R-DCN-31): `BoundedPersistence(c, k)`, `BoundedResponse(t, r, k)` | `ltl` properties `G !(c & X c & ... & X^k c)` and `G (t -> (r \| X r \| ... \| X^k r))`, guarded by `!halted`, counting fired steps only; a response pending at the end of a finite run is not reported (R-OL-12) |
| halts: range, `undeclared` action | the back end domain halt (R-OL-5); an explicit `halt` for a firing that halts every time |
| halts: `unclassified`, `ambiguous` on σ′ | the post-state condition `haltUnless` (A2, R-OL-11), reported by `INVARSPEC !halted`, not as separate properties (R-OL-12) |
| enumeration literal `E.L` in an effect | the OL literal of the domain `compileDcn` declares; how the DCN action mode evaluates it is measured first in slice 3a |
| bare names (R-DCN-54) | qualified through `DcnStepModel.bareNames` and the same `qualifyBareNames` call as the step |

Ratified 2026-12-01 (R-OL-10, R-OL-11, R-OL-12, R-DCN-63, R-DCN-64); replaces DCN spec §9.

### 9.5 Order

The back end on the fixtures of A, then C, measured by parity on the Petri demo and the microwave; then B after R-OI reaches the trunk; then the DCN through C. RISC-V comes through the front end of the hardware notation (B if that notation declares the R-OI relation, otherwise one of its own), with the SyncRTL generator as second oracle.

## 10. Amendments after the discovery of 2026-11-27

The discovery (P-2026-11-27-1430) measured seven contradictions between this note and the simulator (its §12, C1 to C7). The rules below resolve them. Their decision rows are R-OL-3..R-OL-8.

### 10.1 Events (C1, C2, C5; R-OL-3)

OL-Core gains `Program.events : Event[*]` and `OlOperation.triggers : Event[*]`, an empty list meaning ε. Under Interleave the step has two inputs, as in R-SIM-16: an `IVAR ev` over the events plus `eps`, and the selector. Enabledness is per event: `en_<inst>` holds for `ev = e` when `e` is among the triggers of the operation (any-of) and its `pre` holds, and for `ev = eps` when the triggers are empty. `idle` covers both the discard of an event that enables nothing and quiescence. No stability is required before an event (R-SIM-20): the `.smv` does not constrain `ev`. Operations that the environment selects are event-triggered operations; there is no second concept.

### 10.2 Halting (C3, C6, Q13; R-OL-5)

The `.smv` carries a boolean `halted`, initially false and absorbing: once true, every variable keeps its value. A step sets it, and leaves the other variables unchanged, when it would assign a value outside a declared domain (the bound of a marking, R-SIM-23, or the domain of an attribute) or, in front end C, when it would assign one target twice. The translator emits the domain check itself; a user guard that excludes the case stays legal and makes the halt unreachable. `INVARSPEC !halted` is emitted in addition, as a property, without changing the transition system. Front ends A and B still refuse a static double assignment at translation time.

### 10.3 The bound is not a guard (C3; R-OL-5)

A transition whose firing would exceed the bound stays enabled, as in the simulator, and its branch sets `halted`. The example of §5 is amended accordingly: `en_t1_fire := p1_tokens > 0` alone, and the branch `sel = t1_fire` sets `next(halted) = TRUE` and keeps the marking when `p2_tokens + 1 > 3`, and applies the effect otherwise.

### 10.4 Additive effects (C4, Q9; R-OL-4)

`Action` gains a second form, `<target> += <Expression>`, for effects that commute. Several `+=` on one target in one step combine by summing; a `+=` and a `:=` on one target are a double assignment. The marking of front end C is written only with `+=` (`-w` on the preset, `+w` on the postset), so a place in both gives the net effect `M - pre + post`, as `netStep.ts` computes.

### 10.5 Defective runs (decision 3 of the discovery; R-OL-6)

A run with compile or declaration defects is exported, with each defective transition as `en := FALSE` and a comment naming the defect, so that the `.smv` reproduces the run the simulator would perform.

### 10.6 Expressions and folding (decisions 1 and 2; R-OL-7)

`bvToSmv.ts` stays untouched: it belongs to the simulator front. The object layer wraps it in `olExprToSmv.ts`, which handles enumerations, string literals, `if then else` and implication and delegates everything else to `bvToSmv` through its leaves hook. Constant folding over the frozen model is reimplemented in the object layer, with a parity test against the JS printer's fold on the example fixtures.

### 10.7 Other answers (R-OL-8)

Q2: flat variables. Q3: operation parameters are `IVAR`s read only by their operation. Q11: front end C reads the compiled run through `compileModelRun`, called by the caller, so `model/objectLayer/` imports `model/simulation/` only. Q12: state references stay out. C7, the DCN step mode as a property of the model, belongs to the DCN front and is filed there as a ticket; until it lands, Sync parity is measured on the bench only (`dcnStep.test.ts`).
