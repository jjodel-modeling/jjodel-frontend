# DCN tick on a Clock, classification LEDs, dynamic class names as predicates: register the ratified rows and the memo to the simulator front

Prompt-ID: P-2026-12-04-1545
Chat: C-2026-11-30-2155
Front: dcn
Lane: fast (docs only: `docs/decisions.md` and one memo)
Status: eseguito 2026-12-04 · lane fast · de6391247 · docs-only
Request: Alfonso, chat C-2026-11-30-2155, 2026-12-04 15:39: «Rispondo sì a Q1, Q2 e Q3 come raccomandate. Registra le righe R-DCN e R-SIM, coordina la parte board e Clock con la chat del simulatore» on `docs/ratifiche/claude_2026-12-04_memo_proposta_dcn_tick_clock_class_predicates.md`
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-dcntickrows`, branch `dcn-tick-rows`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-04-1545 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 30 minutes. Grep and read the parts you need. No
push, no merge.

## WHAT

Read the proposal memo in full. Alfonso ratified it at 15:39 with the recommended answers: Q1 a single global tick, Q2
the collision policy of C3, Q3 `self.in(V::D)` kept as the long form. Register four rows and write one memo. No source
change.

## WHERE and HOW

1. `docs/decisions.md`, section `## R-DCN`, after the highest R-DCN row (R-DCN-68 on 2026-12-01; if a later one exists,
   continue from it and say so). Header of each, copying the shape of R-DCN-68 exactly (no nested parentheses; run
   `npm run check:addonly` and the decisions-parser tests): `(2026-12-04, ratified by Alfonso 15:39 «sì a Q1, Q2 e Q3
   come raccomandate» on docs/ratifiche/claude_2026-12-04_memo_proposta_dcn_tick_clock_class_predicates.md, evidence:
   read, verified: none, reversible: trunk)`.
   - Row A (memo part A, A1 to A4, Q1): `dcn-tick` is an ordinary board event a Clock can press, with R-SIM-122
     semantics; one global tick, rates modelled inside monitors with ranged counters; an empty tick (no enabled monitor
     contribution in any active dynamic class) is not a step, the manual Tick is enabled only when a contribution is
     enabled, and no enabled invocation plus no enabled monitor is a deadlock; `dcn_to_esm` emits no self-loop for an
     empty tick and the oracle compares under the same rule; in the export the tick stays an environment input and the
     Clock is not exported. Add one sentence: «The memo cites R-DCN-53 for the self-loops of objects without
     viewpoints; R-DCN-53 is about generated variables and the halting state; the discovery P-2026-12-04-1550 names the
     row that actually rules those self-loops.»
   - Row B (memo part B): a third LED source, an object plus a dynamic class (`o.D` or `o.V::D`), offered by the board
     editor as a picker; in an `ambiguous` configuration two LEDs of the same viewpoint are on together, by design.
     Implementation of the board side belongs to the simulator front (row R-SIM below).
   - Row C (memo part C, C1 to C5, Q2, Q3): amends R-DCN-7 without rewriting it. Text of C1 to C4; the two new defect
     codes are named by the implementation lane (say so); `self.in(V::D)` stays as the long form (Q3).
   Then, on R-DCN-7, do not edit its text: the register query shows the amendment through the new row, as with R-DCN-64.

2. `docs/decisions.md`, section `## R-SIM`, after R-SIM-150 (or the highest). Same header. The row: `dcn-tick` among
   the events a Clock device can press, and the classification source of LED bindings with the object-then-class
   picker; registered by the dcn front on Alfonso's ratification, the simulator front owns its implementation and may
   amend the details of the board UI. If the R-SIM section header or its rules say rows are written only by the
   simulator chat, stop with `Outcome: question` instead of writing it.

3. Memo `docs/ratifiche/claude_2026-12-04_memo_dcn_to_simulator_tick_clock_led.md`, to chat C-2026-10-10-1620:
   the rows just registered (numbers), what the simulator front is asked to build (Clock event list including
   `dcn-tick`; LED classification source and picker; the empty-tick rule already matches R-SIM-122 as amended on
   2026-10-04), what the dcn front builds (empty tick in the DCN step and the manual Tick, oracle and `dcn_to_esm`,
   the predicate names), the order (the dcn discovery P-2026-12-04-1550 first; the LED picker after the predicate lane,
   because `o.D` is its expression), and a request to answer in a memo of its own. English, short.

## Gates

`npm run check:addonly`, the decisions-parser tests, `npm run check:docs`.

## Closure

Commits: `docs: R-DCN-69..71 and R-SIM-151, dcn-tick on a Clock and class predicates ratified` (decisions.md; use the
real numbers), `docs: memo to the simulator front on dcn-tick, Clock and classification LEDs`. `git add` by name. Log
entry per P16, front `dcn`. Status flip after the chat's GO. Final message: the row numbers, the diff in words.

## REFERENCES

- `docs/ratifiche/claude_2026-12-04_memo_proposta_dcn_tick_clock_class_predicates.md`
- R-DCN-2, R-DCN-7, R-DCN-22, R-DCN-23, R-DCN-45, R-DCN-53, R-DCN-54, R-DCN-64, R-SIM-122 in `docs/decisions.md`
