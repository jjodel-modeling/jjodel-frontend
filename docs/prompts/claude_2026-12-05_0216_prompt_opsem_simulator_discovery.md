# Simulator: run a language whose semantics is given by operational rules (D2 Variable, Tiny on the text), discovery

Prompt-ID: P-2026-12-05-0216
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane discovery · 1baf47e22 · report docs/discovery/discovery_2026-12-05_opsem_simulator.md, questions 1-8 with Recommended
Lane: discovery (read-only, report only)
Depends: memo `docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` (D2, D4 ratified 2026-12-05 00:31); runs in parallel with P-2026-12-05-0215 (the operational semantics rules compiled to `OlProgram`)
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: simulator

Note on ownership: the simulator front (R-SIM) has an owner chat. Alfonso suspended that rule for tonight (2026-12-05 02:07) and assigned this work to chat C-2026-12-05-0140. Write it in the report header.

## COSA

Lane P-2026-12-05-0215 builds a pure meta-language in which a language's constructs get a small-step semantics (static `entry`/`next` attributes, structural `eval`, guarded rules), compiled to `OlProgram`, with Tiny (a small imperative language imported from EBNF) as the first case. This discovery decides how the Simulation panel runs such a language on a model the user writes as text, so that the next Phase 2 lanes can be written without guessing. Read the memo of 0215 if it is already on its branch (`ol-semantics-rules`, worktree `~/jjodel-w-olsem`), otherwise its prompt `docs/prompts/claude_2026-12-05_0215_prompt_operational_semantics_rules.md`.

Questions to answer, each with a `Recommended:` answer:

1. D2, the Variable role: what the simulation catalog, the run state (marking, `.[x]` state, R-SIM-19, R-SIM-108) and the nuXmv vocabulary need to hold state declared per M1 instance with a per-instance finite domain and optional initial value. Smallest change, files, risks for the existing profiles (Petri, ESM, Flowchart, DCN).
2. Two possible paths for the panel, compared on code size, parity risk and what the user sees: (a) the simulator's own step function runs the compiled `OlProgram` through the OL nucleus (the DCN front end C precedent: how does the panel run DCN today, and is there an adapter from an OL nucleus step to the panel's run state?); (b) the semantics rules are compiled into the existing STC roles (Guard, Action, Variable) so the existing engine runs them. Recommend one.
3. Where a profile «Operational semantics» (or how the metamodel declares that its semantics comes from rules rather than from a role binding) fits in the catalog and in the «Simulation roles» modal; what the panel shows when the rules have static errors.
4. Running on the text: the textual tab and the Simulation panel side by side; highlight of the current statement (the position `pc`) and values of the variables, through the object ids the textual parser keeps (`ObjectSpan`, `selectionSync.ts`); what exists, what is missing.
5. D4 (a nuXmv counterexample as a replayable scenario): what the scenario and step-back machinery (R-SIM-137..141) accepts today, and the shape a counterexample must be converted to.
6. UI choices Alfonso delegated tonight: propose them concretely (panel layout, where the semantics text is edited: a «Semantics» tab beside «Textual» on the metamodel with Monaco, problems list), with a `Recommended:` each.

## DOVE

Read-only. Write only `docs/discovery/discovery_2026-12-05_opsem_simulator.md` and the Status line of this file. Main places: `frontend/src/model/simulation/` (catalog, profiles, nucleus, DCN), `frontend/src/components/editor-v2/sim/`, `frontend/src/model/objectLayer/` (nucleus, `fromDcnRun.ts`), `frontend/src/codegen/textual/` (`selectionSync.ts`, `languageService.ts`, the textual tab UI), `docs/decisions.md` (R-SIM rows on state, scenarios, profiles; R-OL rows), `docs/spec/` files of the computational model and DCN simulation.

## COME

- Read large files with offset/limit; grep before opening. Report sections: objective, files read with paths, findings per question, the plan of Phase 2 lanes (order, perimeter, files, critical zone or not, estimated size), risks, open questions with `Recommended:`.
- Commit the report: `docs(sim): discovery of running operational-semantics languages in the simulator (P-2026-12-05-0216)`; `git add <file>` only.
- No subagents, no background tasks, no code change.
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
