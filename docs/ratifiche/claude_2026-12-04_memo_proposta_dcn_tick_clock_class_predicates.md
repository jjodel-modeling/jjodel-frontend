# Proposal memo: `dcn-tick` on a Clock, classification LEDs, dynamic class names as predicates

Date: 2026-12-04 15:35 · Author: project chat (not the owner of the `dcn` front) · Requested by Alfonso («si», 2026-12-04 15:34)
Status: proposal, to be ratified by the owner chat of the `dcn` front; part A also concerns the owner chat of the simulator (C-2026-10-10-1620) for the board and Clock side.
Row numbers are left to the owner chat (last known: R-DCN-68, R-SIM-150 on 2026-12-01).

## Context

All DCN monitors fire on the single internal event `dcn-tick` (spec `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md`, step semantics after R-DCN-22/23). Today the tick is pressed by hand. The I/O board already has a Clock device that presses an event at a period, starts with the run and is an environment source, not model time (R-SIM-122, amended on 2026-10-04: a Clock tick that enables nothing is not counted as a step). LEDs on the board are driven by a state (a marked node) or by an expression. Classification is always derived from the invariants and exported as `DEFINE` (R-DCN-2); JjEL reads it only through `self.in(V::D)` (R-DCN-7).

Alfonso asked for three things: the tick must be bindable to a Clock; an LED must be drivable by a classification; dynamic class names should be usable as synonyms of the property their invariant expresses.

## A. `dcn-tick` bound to a Clock

A1. `dcn-tick` is an ordinary event for the board: it appears among the events a Clock device can press. Same semantics as R-SIM-122: environment source, auto-start with the run, no model time.

A2. One global tick, no per-viewpoint ticks. Different rates are modelled inside the monitors with a ranged counter. Reason: several tick events would make Interleave order ticks among themselves and would turn rates into a fairness problem in nuXmv.

A3. An empty tick (no monitor contribution enabled in any active dynamic class) is not a step, exactly as for the Clock. Without a Clock the manual Tick button is enabled only when at least one contribution is enabled. Consequence: a configuration with no enabled invocation and no enabled monitor is a deadlock again, not an endless chain of self-loops.

A4. The rule of A3 holds on both sides of the trace oracle: `dcn_to_esm` emits no self-loop for an empty tick and the oracle compares steps under the same rule; R-DCN-53 (self-loops for objects without viewpoints) must be rechecked against it. In the export the tick stays an input of the environment; the Clock is not exported.

To verify in discovery: how `dcnCompile.ts` and the DCN step treat an empty tick today, and whether the oracle digests of the drone and of the crossing change.

## B. LED driven by a classification

B1. A third source for LED bindings, next to state and expression: an object plus a dynamic class, written `o.D` or `o.V::D`. With C below this is an expression binding; the board editor offers it as a picker (object, then dynamic class) so the user does not type it.

B2. In an `ambiguous` configuration two LEDs bound to two classes of the same viewpoint are on together. This is intended: the LED shows the property, not a unique classification that does not exist in that state.

## C. Dynamic class names as predicates (amends R-DCN-7)

C1. The name of a dynamic class `D` is a boolean, read-only, derived property of the instances of its static class, equal to the invariant of `D`: `o.D` ≡ `o.in(V::D)`. `self.in(V::D)` stays as the long form. Since classification is derived from the invariants (R-DCN-2), this adds no state and matches the export, where `D` is already a named `DEFINE`.

C2. Receiver and scope. Inside the static class and its dynamic classes the bare name `D` resolves as `self.D`, with the OCL order of R-DCN-54 (qualified at parse, text saved as written). Outside, the receiver is explicit: `d1.Flying`. The board has no `self`, so B1 always names the object.

C3. Names. A dynamic class whose name equals an attribute, operation or association end of its static class is a well-formedness error (new defect code). Two dynamic classes with the same name in two viewpoints of the same static class are allowed; the bare name is then an error (`ambiguous-name`) and `V::D` is required. Names in different static classes do not clash, the receiver decides.

C4. Not assignable: `self.D := e` is a parse error, classification is changed only through the slots the invariant reads.

C5. Impact: JjEL parse of `self.in` (L3.2) and the DCN handles (`dcnHandles.ts`); the language service of the textual front; `dcn_to_esm`, where `D` propagates along the trace like any guard (R-DCN-45); the OL-Core renaming of §9.4 of the object layer spec, where `D` keeps its `DEFINE` name.

## Questions for Alfonso

Q1. Single global tick (A2)? Recommended: yes.
Q2. Collision policy of C3 (error on a clash with a feature, qualification required only on a clash between viewpoints)? Recommended: yes.
Q3. Keep `self.in(V::D)` as the long form rather than deprecating it? Recommended: keep it, it is the form used by the existing fixtures and by the article.

## Rows to register after ratification

One R-DCN row for A (A1 to A4), one for B, one for C (amending R-DCN-7); one R-SIM row for the board: `dcn-tick` among the Clock's events and the classification source of LEDs.
