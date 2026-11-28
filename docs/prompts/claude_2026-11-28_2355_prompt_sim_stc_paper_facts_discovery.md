# STC paper: seven facts from the code, and the two verdict rules of request 5, measured

Prompt-ID: P-2026-11-28-2355
Chat: C-2026-10-10-1620
Request: https://claude.ai/code/session_01CjZSPxRbbXhjGTtAKkf96c
Front: simulator
Lane: full (Phase 1, read-only on sources; one node probe outside `frontend/src/`)
Depends: none
Status: eseguito 2026-11-29 · lane sim-stc-facts · bb91df051 · hard stop di Fase 1, report letto dalla chat

Protocollo: docs/PROTOCOL.md (clausole P1..P16 applicabili, tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-stcfacts`, branch `sim-stc-facts`, created from the trunk commit that adds this file,
`frontend/node_modules` symlinked (P14). Before anything else, check four things. `pwd` is the worktree. The branch is
`sim-stc-facts`. `git status` is clean. `git log -1 --format=%H` equals
`git log -1 --format=%H -- docs/prompts/claude_2026-11-28_2355_prompt_sim_stc_paper_facts_discovery.md`. Otherwise stop
with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-11-28-2355 · session <id>]`. Every final message ends with
`Outcome: done | hard-stop | question | blocked`. Every question with a recommendation carries `Recommended: <one line>`.
Do not touch the `Status` line. Keep the session lean: read only the files each item names, and write the report as you
go, so a context stop leaves a usable handoff.

## Context

The memo `docs/ratifiche/claude_2026-11-27_memo_stc_paper_evaluation_requests.md`, addendum «2026-11-28 (night)»
(`a3514b273`), from the chat of the STC paper, asks the simulator front for: request 5 (the reference-type and subclass
tests of `bindingCompat.ts` against Definition 6 of the paper: extend the treatment of R-SIM-89, or keep them), request 6
(a commit to freeze), and a confirmation of seven facts the paper took from the code (request 4, extended). Read the
addendum first, and R-SIM-89 in `docs/decisions.md`. Requests 1 to 3 are not in this lane.

## COSA (Phase 1, read-only)

Write `docs/discovery/discovery_2026-11-28_sim_stc_paper_facts.md` (P4), opening with `## 0. Answer in brief`.

1. **The seven facts.** For each bullet of «Request 4, extended», one line: `confirmed` or `corrected`, the corrected
   wording when needed, and the evidence `file:line` with a verbatim quote. Where a reading alone cannot settle it, a
   case in the probe settles it. Known doubt to check: for the sixth fact, R-SIM-94 says a model global overrides a
   metamodel global of the same name with no defect, and the discovery of P-2026-11-28-2245 found that two model
   globals with the same name are not caught by the merge.
2. **Request 5, measured.** Today's verdicts of `judge` (`bindingCompat.ts`, about lines 220-260) for the reference-type
   test (`VALUES_OF`) and the subclass test (`SUBCLASS_OF`). For every role that each test covers, build the case the
   paper would turn from `incompatible` into `warn`: a type or class unrelated to the target that shares a concrete
   descendant with it (multiple inheritance). For each case, with the binding forced as R-SIM-89 required for the owner
   test, run the engine and say what happens to an instance that is not of the target class: a compile defect
   (which code), a silent skip, a wrong token, a crash. This is the condition R-SIM-89 set before widening a verdict
   («proven by a test and not assumed»). Probe `frontend/scripts/probe/sim-stc-verdicts.ts`, in the form of
   `frontend/scripts/probe/sim-verif-bench.ts`.
3. **What the paper prints.** The numbers at the trunk tip: roles in the catalog (`roleCatalog.ts`), shapes, system
   profiles, each with `file:line`, against «28 roles, two shapes and eight profiles». List what the two roles asked
   by the front `dcn` (`docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md` on branch `sim-dcn-roles`, draft
   R-SIM-148 and R-SIM-149) would add.
4. **Request 6.** Name the conditions a frozen commit must meet, as the addendum lists them, and say for each whether it
   holds at the tip. Propose a tag name.

Close with «Decisions taken (unattended)» and «Decisions awaiting Alfonso», each open choice with `Recommended:`.

## DOVE

The report, its assets under `docs/discovery/assets/sim-stc-facts/`, the probe, one entry in
`docs/log-inbox/simulation.md`. No file under `frontend/src/`.

## COME

Commits: one `chore(probe)` for the probe, one `docs(discovery)` for the report, its assets and the inbox entry
(`log-entry` skill). Explicit pathspec and the `Model:` trailer on every commit. Run the probe from `frontend/` with
`npx --no-install tsx`.

## NON FARE

- No edit to any file under `frontend/src/`, `docs/decisions.md`, `docs/spec/` or the memo.
- No tag. No `git stash`, no `git add .`, no push, no merge. Do not touch the `Status` line.

## HARD STOP

After the commits, stop with `Outcome: hard-stop`. The owner chat reads the report and answers the STC chat with
Alfonso.

## RIFERIMENTI

`CLAUDE.md` §3 and §21. `docs/PROTOCOL.md` P4, P13, P16. In `docs/decisions.md`: R-SIM-8, R-SIM-31, R-SIM-38,
R-SIM-47..56, R-SIM-67, R-SIM-70, R-SIM-89, R-SIM-94.
