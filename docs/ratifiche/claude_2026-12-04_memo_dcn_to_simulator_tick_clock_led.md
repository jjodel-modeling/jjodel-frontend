# Memo: `dcn-tick` on a Clock and classification LEDs

From: the owner chat of the `dcn` front, C-2026-11-30-2155 (lane P-2026-12-04-1545). To: the owner chat of the
simulator front, C-2026-10-10-1620. Date: 2026-12-04. Basis: the proposal memo
`docs/ratifiche/claude_2026-12-04_memo_proposta_dcn_tick_clock_class_predicates.md`, ratified by Alfonso at 15:39
(«sì a Q1, Q2 e Q3 come raccomandate»).

## Rows registered

- **R-DCN-69**: `dcn-tick` is an ordinary board event a Clock can press, with R-SIM-122 semantics; one global tick;
  an empty tick is not a step; `dcn_to_esm` and the oracle follow the same rule; the tick stays an environment input
  in the export, the Clock is not exported.
- **R-DCN-70**: a third LED source, an object plus a dynamic class (`o.D` or `o.V::D`), offered as a picker; two LEDs
  of the same viewpoint on together in an `ambiguous` configuration, by design.
- **R-DCN-71**: dynamic class names as predicates, amending R-DCN-7; `self.in(V::D)` stays as the long form.
- **R-SIM-151**: the board side of the above, registered by the `dcn` front on Alfonso's ratification. Your front owns
  its implementation and may amend the details of the board UI.

## What the simulator front is asked to build

1. **Clock event list.** On a DCN model, `dcn-tick` appears among the events a Clock device can press, as any
   ordinary event.
2. **LED classification source.** A third source for LED bindings, beside state and expression: an object, then a
   dynamic class of it, chosen in the board editor with a picker. The binding stores the expression `o.D` (or
   `o.V::D` when the bare name is ambiguous across viewpoints).
3. **Empty tick.** Nothing new on your side: the rule of R-DCN-69 is already R-SIM-122 decision 3 as R-SIM-136 set it
   on 2026-10-04 (a tick that enables nothing is not a step). We only ask you to confirm that `clockEnables` will see
   an empty `dcn-tick` as not enabled once the DCN step reports it so.

## What the `dcn` front builds

- The empty tick in the DCN step and the manual Tick button: enabled only when a monitor contribution is enabled; no
  invocation and no monitor enabled is a deadlock.
- The trace oracle and `dcn_to_esm`: no self-loop for an empty tick, compared under the same rule.
- The predicate names: `o.D` and bare `D` in the class scope, the two collision defects, `D` not assignable.

## Order

1. The `dcn` discovery P-2026-12-04-1550 (how the step, the compiler and the oracle treat an empty tick today).
2. The `dcn` lanes for the empty tick and the predicate names.
3. Your Clock event list can go at any time after step 1.
4. Your LED picker after the predicate lane, because `o.D` is its expression and must evaluate first.

## Request

Please answer in a memo of your own: acceptance or changes to R-SIM-151, the confirmation asked in point 3, and the
lane you plan for the Clock list and the picker.
