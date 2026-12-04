# Discovery: how the DCN step treats an empty tick today (part A of the dcn-tick ratification)

Prompt-ID: P-2026-12-04-1550
Chat: C-2026-11-30-2155
Front: dcn
Lane: discovery (read-only; one report; no source change)
Status: eseguito 2026-12-04 · discovery · 6e3b07ad9 · questions 1-5 open for Alfonso (flip by the chat, session at its context ceiling)
Request: Alfonso, chat C-2026-11-30-2155, 2026-12-04 15:39: «pianifica le lane, partendo da una discovery su come il passo DCN tratta oggi il tick a vuoto»
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-dcnemptytick`, branch `dcn-empty-tick-disc`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status`
are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-04-1550 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 45 minutes. Read-only apart from the report and
the closure files. Grep and read the parts you need. If the session nears its context ceiling, write the handoff with
the six headings. No push, no merge.

## Discovery report (mandatory)

Save it at `docs/discovery/discovery_2026-12-04_dcn_empty_tick.md`: goal, files read with full paths, findings with
file:line and, where measured, the command and its output, risks, questions for Alfonso each with `Recommended:`.

## WHAT

Alfonso ratified (2026-12-04 15:39) part A of
`docs/ratifiche/claude_2026-12-04_memo_proposta_dcn_tick_clock_class_predicates.md`: one global `dcn-tick`, bindable
to a board Clock; an empty tick (no enabled monitor contribution in any active dynamic class) is not a step; the manual
Tick is enabled only when some contribution is enabled; no enabled invocation and no enabled monitor is a deadlock;
`dcn_to_esm` emits no self-loop for an empty tick and the trace oracle compares under the same rule. Find what the code
does today and what each piece would take.

## Questions

Q1. **The DCN step.** In `frontend/src/model/simulation/dcn/dcnCompile.ts` (tick contributions, `DCN_TICK_EVENT`) and
`dcnStep.ts` (candidates, Interleave and Sync after R-DCN-63): when `dcn-tick` is pressed and no tick contribution is
enabled, what happens? A step with no change, a refused press, a discard (R-SIM-16)? Measure it on the drone and the
crossing in a scratch test (not committed) and quote the result. Same question in Sync.

Q2. **Deadlock and the manual Tick.** How is `Deadlock` decided for a DCN run today (`simBridge.ts`, `simRunState.ts`,
the panel)? Is `dcn-tick` always counted as enabled, so that a DCN run never deadlocks? Where is the manual Tick button
enabled or disabled (`SimulationPanel.tsx`, `dcnPanelText.ts`)? Which change makes it follow the rule.

Q3. **The Clock.** Can a board Clock already press `dcn-tick` (the comment at `dcnCompile.ts:50` says «the Clock's
press, R-SIM-122»)? Where does the board list the events a Clock may press, and does it list `dcn-tick` for a DCN
model? What R-SIM-122 does with a Clock tick that enables nothing, and whether the DCN path honours it. This part is
for the simulator front: name files and lines, propose no edit.

Q4. **The oracle and `dcn_to_esm`.** In `frontend/src/model/dcn/dcnOracle.ts` and `dcnToEsm.ts`: does the generated
machine have self-loops for an empty tick (for objects with no viewpoint or no enabled monitor)? Which row rules them
today? The memo cites R-DCN-53, which is about generated variables and halting: find the real one (grep
`docs/decisions.md` for self-loop rules in R-DCN-45..68 and in the dcn_to_esm discovery reports). Would the oracle
digests of the drone change under the new rule (run the oracle test and say what it compares).

Q5. **Export.** In the object layer route (R-OL-1, R-DCN-63, the §9.4 table) and in the ESM route, how is the tick
represented; does the rule «empty tick is not a step» need anything in the export beyond the tick staying an input.
Read only; no file under `model/objectLayer/` is changed by the dcn front without the object-layer front.

Q6. **Plan.** Propose the implementation lanes in order with files and a size, separating what the dcn front does from
what the simulator front does (board Clock event list, LED source). Expected shape: (1) empty tick in the DCN step,
deadlock and manual Tick; (2) oracle and `dcn_to_esm` alignment; (3) predicate names (memo part C, a separate
discovery may be needed for the parser and `dcnHandles.ts`); (4) board side, simulator front. Correct this shape if the
code says otherwise.

## Scope limits

Read-only. Do not touch `useJjomSync.ts`, `portDistribution.ts`, `viewpoint/ir/`, `model/objectLayer/`. Scratch tests
are deleted before closure.

## Closure

Commit the report alone: `docs: discovery, how the DCN step treats an empty tick (P-2026-12-04-1550)`. Log entry per
P16, front `dcn`. Status flip after the chat's GO. Final message: one paragraph per question with the recommendation,
then the questions for Alfonso.

## REFERENCES

- The proposal memo above; R-DCN-2, R-DCN-22, R-DCN-23, R-DCN-45..68, R-SIM-16, R-SIM-122 in `docs/decisions.md`
- `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md` (step semantics)
- `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md`, `docs/discovery/discovery_2026-12-01_dcn_step_mode_role.md`
