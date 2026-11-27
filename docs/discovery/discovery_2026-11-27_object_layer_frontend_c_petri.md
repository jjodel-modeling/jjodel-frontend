# Discovery: object layer slice 2, front end C for the Petri nucleus

- **Prompt-ID**: P-2026-11-27-1705 (`docs/prompts/claude_2026-11-27_1705_prompt_object_layer_frontend_c_petri.md`)
- **Chat**: C-2026-11-27-1430. **Session**: https://claude.ai/code/session_01DQt9R6Nqck63bNfjwzaS2Q
- **Tree**: worktree `/Users/alfonso/jjodel-w-olfrontc`, branch `object-layer-frontend-c`, HEAD `93af3b616`
- **Executor**: Claude Opus 5.5 (`claude-opus-5-5`)
- **Phase**: 1 of an in-session two-phase lane (RC-21, RC-25); Phase 2 follows in cascade.

This report is a set of hypotheses with evidence, not a reference. Whoever uses it downstream rereads the real files.
Claims are tagged **[read]** or **[measured]** (a run in this phase, HEAD `93af3b616`). The measured dumps come from a
throwaway vitest probe that called `compileModelRun(lookup, 'M', recordOf(lookup, 'M'))` on both examples and wrote
the run to `/tmp/olfc/*.json`; the probe file was deleted.

## 0. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The fields of `ModelRun` that front end C needs are `net`, `snapshot`, `guards`, `actions`, `actionRoles`, `equations` | **holds** (§1); `stc` is not read |
| H2 | Front end C can be written against slice 1's back end without editing it | **holds**, with three encodings (§3) |
| H3 | The two examples exercise events, discard, `else`, weights, inhibitors, bound and terminal places | **partly**: no `else`, no inhibitor, no weight above 1 (§4); those rules are tested on variants of the compiled runs |
| H4 | The JS printer's fold can be mirrored over the same evaluator and compared on the examples | **holds** (§2) |

## 1. Fields read from `ModelRun`

[read] `codegen/target/js/access.ts:75-88`. Front end C takes a structural type with these fields, so that
`model/objectLayer/` never imports `codegen/` (discovery decision 2):

| Field | Use |
|---|---|
| `net: CompiledNet` | everything of §2 below |
| `snapshot: SimSnapshot` | the fold scope (`buildGuardContext`, `guardContext.ts:184`) and the element names (`handleById`, `model.name`) |
| `guards: Map<site, CompiledGuard[]>` | the ASTs of each guard site (`expr`, `defect`) |
| `actions: Map<actionSiteKey, CompiledAction[]>` | the ASTs of each action site (`action.target`, `action.value`, `defect`) |
| `actionRoles: boolean` | without an action role a step moves the marking only (R-SIM-69, `oracle.ts:218`) |
| `equations: CompiledDerived` | the derived attributes: `order[].expr`, `plan[].owner` (`derivedEvaluator.ts:55-74`) |

An optional `events` list (event instance ids) may be given; by default the alphabet is the union of the triggers in
compile order. [read] `ModelRun` carries no list of event instances, and an event that triggers nothing only ever
gives a discard, which the `.smv` covers with `idle` under any event.

## 2. Mapping of `CompiledNet` to OL-Core

[read] `netTypes.ts:224-289`, `netStep.ts:77-343`.

| `CompiledNet` / step | OL-Core |
|---|---|
| a place `p` | an object with the state attribute `tokens : 0..bound`, initial from `initial.marking` |
| `declared` stored semantic attribute of element `e` | a state attribute of the object of `e` (the model element for a global), initial from `initial.attrs`; domain `boolean`, `range`, `enum` (literals mangled), `word` (width from `widths`) |
| derived attribute (`equation`) | inlined: a read `e.[d]` folds to the equation folded with `self = e` (§3, D3) |
| input attribute (R-SIM-88) | an `OlInput` read as an input leaf |
| presentation attribute | nothing (R-SIM-18); a write to it still counts for the double assignment |
| a `NetTransition` `t` | an object with the operation `fire` |
| `accepts(t, event)` (`netStep.ts:135`) | `triggers` of `fire`, any-of; `[]` is ε (R-OL-3) |
| `presetEnabled` (`:139`) | conjunct `p.[tokens] >= w` per preset arc |
| inhibitors (`:201`) | conjunct `p.[tokens] < w` per inhibitor arc |
| `guardOf` (`:144`) | the conjunction of the folded guards of every guard site, `self` the site |
| `elseOutcome` (`:155`) | `not (g_1 or … or g_n)` over the siblings still in `transitions`, then the own guard sites (G7) |
| `terminated` (`:77`) | conjunct `not terminated`, inlined: `(∨_{p∈AF} p ≠ 0) or ((∨_{p∈F} p ≠ 0) and ∧_{p∉F} p = 0)` |
| `fireMarking` (`:169`) | `p.[tokens] += -w` per preset arc, `+= w` per postset arc: one target sums to the net effect (R-OL-4) |
| unsafe (`:179`, `:294`) | the back end's domain halt on `tokens : 0..bound` (`olToSmv.ts:165`), never a guard (R-OL-5) |
| actions (`:300-316`) | per action site in order, the folded target and value, `:=` |
| `domain` halt (`:312`) | the back end's domain halt on a range target |
| double assignment, undeclared, read-only, input target, action defect, locality (`:302-310`, `actionEvaluator.ts:231-232`) | a **static halt** (§3) |
| `defects` (a transition absent from `transitions`) and a guard with a defect | an operation `fire` with `pre` false and a comment (R-OL-6) |

## 3. Encodings forced by the back end (no existing file edited)

1. **Residual leaves.** `olFlatten.ts:210` passes an `OlLeaf` through `resolve` unchanged, and `StateAccess` targets
   accept an object leaf (`:246-247`). The fold produces state and input leaves directly and targets
   `StateAccess(objectLeaf, attr)`, so no frozen reference is needed to reach another object. This widens slice 1's
   confinement of the leaf cast (its report §6 risk 2) to `fromCompiledNet.ts`.
2. **Static halt.** The back end halts only on a range write outside its domain (`olToSmv.ts:164-169`) and refuses a
   double `:=` (`olFlatten.ts:355-356`). A transition that the simulator halts every time it fires (a double target,
   an undeclared, derived or input target, an action defect, a locality breach: all decided at translation, since
   targets fold over the frozen M) becomes `fire` with the body `p.[tokens] := bound + 1` on the first place, which
   the back end prints as `halt_t := !(k+1 in 0..k)`, a constant true: the branch sets `halted` and keeps every
   variable. A comment names the reason.
3. **Comments.** The back end prints none. `fromCompiledNetToSmv` inserts `-- <reason>` before the `en_<t>_fire`
   line of each defective or statically halting transition.

## 4. Naming rule (`smvNames.ts`)

- An element's base name is its handle name (`snapshot.handleById.get(id).name`; the model's `snapshot.model.name`),
  else its id. A fused transition `node#edge` (`netTypes.ts:225`) is `<node name>_<edge name>`.
- Sanitized to `[A-Za-z][A-Za-z0-9_]*`: every other character becomes `_`, a leading non-letter gets `e_`, a nuXmv
  keyword or a back end fixed name (`sel`, `ev`, `eps`, `idle`, `halted`, `any_enabled`, `halting`, `input`) gets a
  trailing `_`. Made unique in order of first use with `_2`, `_3`, ….
- Enumeration literals: the same sanitization, in one table over all the domains, so that one literal maps to one
  constant everywhere; distinct literals that collide are made unique.
- The inverse (`flat name → element id`, `constant → literal`) is total over what was named. Collisions the back end
  still finds through `<object>_<attribute>` are its defect `name-collision` (slice 1 report §5).

## 5. The cases of the two examples

[measured] from the dumps.

- **petri-producer-consumer**: places `ready produced buffer idle busy`, bound **4**, no event role, no inhibitor, every
  weight 1, `final` null, no action role. One guard: `deliver`, `buffer.[tokens] < 2`. Initial marking `ready 1, idle 1`.
  Scenario: eight ε steps `produce deliver produce deliver produce take deliver consume`. Exercises: ε, guard,
  bound (never reached: `buffer ≤ 2`, `ready + produced = 1`, `idle + busy = 1`).
- **turnstile**: places `locked unlocked off`, bound 1, `final = {off}`, events `coin push stop`, global `coins : 0..3`
  (initial 0) and derived `paid := model.[coins] >= 2`. Transitions `tc` (coin, locked → locked,
  `model.[coins] := model.[coins] + 1`), `tp` (push, guard `model.[paid]`, `model.[coins] := 0`), `tu` (push),
  `ts` (stop). Scenario: `push` (discard), `coin`, `coin`, `push` (tp), `push` (tu), `coin`, `stop` (ts). Exercises:
  events, discard, triggers, a derived read, actions, a place in pre and post (`tc`, net effect 0), terminal place,
  and a reachable domain halt (a fourth coin while locked: `coins` would be 4).
- Not exercised by either: `else`, inhibitors, weights above 1, an unsafe halt, defects, static halts. Each gets a
  test on a variant of a compiled run (the input is structural, so a test edits `net`).

## 6. Fold (`olFold.ts`, R-OL-7)

[read] `printer.ts:607-767`: a subexpression that does not depend on the step is evaluated once by `JjelEvaluator`
over `buildGuardContext(snapshot, {transitionId: site}, {event: null})`; an absence warning is a refusal; `x.[a]`
needs a folded element on its left; `exists`, `all`, `any`, `none` expand over a folded collection. `olFold.ts` does
the same and hands the leaves to a callback. One difference: when the transition has at most one trigger, the event
is known per transition and `event` folds (the JS printer keeps it in the step); with several triggers a read of
`event` is untranslatable in this slice. Two outcomes are kept apart: **run defect** (the evaluator would throw on
every σ: the guard is `false`, the action a static halt) and **untranslatable** (the export is refused).

Parity test: on every guard and action site of both examples, the fold rendered in the printer's runtime syntax equals
`printGuard` / `printActions` text.

## 7. Risks

1. Derived attributes are inlined, so a derived value outside its domain (`netStep.ts:333`) is not checked; front end C
   refuses a derived attribute whose domain is not boolean.
2. A value assigned to an enumeration is checked statically by the back end (`olAssignable`); the simulator halts
   `domain` only when the step fires. A conditional that may yield a foreign literal is refused, not halted.
3. Name collisions through `_` remain possible and are refusals, not silent.

## Decisions taken (unattended)

1. Optional `events` in the input; default, the union of the triggers (§1).
2. One class per object, `P_`, `T_`, `E_` by role; the classes are nominal (discovery D1).
3. The fold emits back-end leaves through a callback; targets are `StateAccess(objectLeaf, attr)` (§3.1).
4. Static halts as an out-of-domain `:=` on the first place (§3.2), with a comment (§3.3).
5. Derived attributes inlined, boolean only; `terminated` inlined into every enabledness.
6. `event` folds per transition with at most one trigger; otherwise untranslatable.
7. `fromCompiledNet.ts` imports `jjel/` and `model/jjelTriState.ts` besides `model/simulation/` and `model/objectLayer/`,
   as `model/simulation/` itself does; never `codegen/`.

## Decisions awaiting Alfonso

None: no item of the RC-26 list is touched.

## 8. Phase 2 results

Code: `dc1c9f93b`. Gates: `npm run typecheck` exit 0, `npm run build` exit 0, `vitest src/model/objectLayer` 83/83.

### 8.1 Deviations from §3 and §6

1. **Scope widened by the chat (C-2026-11-27-1430).** `olTypes.ts` and `olToSmv.ts` were changed, additively: §3.2
   and §3.3 did not hold. The out-of-domain `:=` of §3.2 is refused before printing by the back end's own checks,
   and the comment of §3.3 cannot be placed by text insertion when the line order depends on the flattening.
2. **Halt is a flag on the operation**, `OlOperation.halt?: boolean`, not an `OlAction` member: a new union member
   breaks `olFlatten.ts` (`collectWrites` reads `a.target`), outside the widened scope. `olToSmv.ts` reads it through
   `instanceExtras` from the declaring class's operation; the halting condition becomes `TRUE` and the branch keeps
   every variable. A halt on an extending contribution is the defect `halt-extension`. Acknowledged in the chat.
3. **Comments per instance**: `OlObject.comments?: Record<operation, string>`, printed as `-- <text>` before
   `en_<inst> :=`. File-level notes are inserted by `compiledNetToSmv` after line 1.
4. **Fold parity by value, not by text** (§6 last paragraph). The printer does not simplify `false and …`, keeps
   `event` in the step, and reads a derived attribute as `$read`; `olFold` simplifies, folds a known event, and the
   front end inlines derived reads. `olFold.test.ts` therefore renders the fold's residual in the printer's runtime
   (state reads as marker leaves, not inlined) and runs both on the scenario states and their ±1 perturbations: same
   value, or both throw. Inlining of derived reads is covered by the goldens.

### 8.2 nuXmv parity (`~/.local/bin/nuXmv`, on the goldens)

[measured] Replay: each scenario, run in the simulator core through `simulate` (`codegen/oracle/oracle.ts`, D7), was
written as `LTLSPEC !(σ0 & in0 & X(σ1 & in1 & X(…)))`. petri: **false** (counterexample = the scenario, so the
scenario is a trace); turnstile: **false**, same. Control: the same spec with the last state one token off is
**true** on both.

| Example | Property | Verdict |
|---|---|---|
| petri | `INVARSPEC !halted` | true (bound 4 never reached) |
| petri | `ready.tokens + produced.tokens = 1` | true |
| petri | `buffer.tokens <= 2` | true |
| petri | `idle_.tokens + busy.tokens = 1` | true |
| turnstile | `INVARSPEC !halted` | **false**: counterexample `coin` ×4 while locked, `coins` 3 → 4, the domain halt (§5) |
| turnstile | `locked + unlocked + off = 1` | true |

Reachable sets: simulator BFS over every `(event, selector, kind)` against `print_reachable_states -v`: petri 12 = 12,
turnstile 10 = 10 (one halted), equal state by state. `check_fsm`: total, no deadlock. **No mismatch found.**

### 8.3 Mutation bench

Each rule sedded out, `vitest src/model/objectLayer`, restored: 18/18 killed. fromCompiledNet: preset weight, postset
weight, inhibitor, `else` negation, `terminated`, halt flag, double target, `actionRoles`, guard-defect `pre`,
derived inlining. olFold: and/or short-circuit, conditional right operand, `exists` over empty, `not` of a folded
operand, `implies` on a constant left. olToSmv: halt `TRUE` splice, comment line, `halt-extension`. The first run
left `not` of a folded operand alive; `olFold.test.ts` gained `not (false and self.[a])`.
