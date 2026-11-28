# Binding verdicts: the mixin rule for the reference-type and subclass tests (R-SIM-150)

Prompt-ID: P-2026-11-29-0055
Chat: C-2026-10-10-1620
Request: https://claude.ai/code/session_01CjZSPxRbbXhjGTtAKkf96c
Front: simulator
Lane: fast (Phase 2 only; the design is fixed by R-SIM-150, measured by P-2026-11-28-2355)
Depends: none
Status: da eseguire

Protocollo: docs/PROTOCOL.md (clausole P1..P16 applicabili, tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-verdictmixin`, branch `sim-verdict-mixin`, created from the trunk commit that adds this file, `frontend/node_modules`
symlinked (P14). Before anything else, check four things. `pwd` is the worktree. The branch is `sim-verdict-mixin`. `git status` is
clean. `git log -1 --format=%H` equals `git log -1 --format=%H -- <this prompt file>`. Otherwise stop with
`Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-11-29-0055 · session <id>]`. Every final message ends with
`Outcome: done | hard-stop | question | blocked`. Every question with a recommendation carries `Recommended: <one line>`.
Do not touch the `Status` line. Unattended: Alfonso said «decidi tu in /lane auto»; a question with a recommendation
inside the perimeter of this lane is answered by the owner chat as recommended. Keep the session lean: read only what
each step needs, so a context stop leaves a usable handoff.

## COSA

Implement R-SIM-150 (read it in `docs/decisions.md`). In `frontend/src/model/simulation/bindingCompat.ts`, `judge`:

1. Subclass test (`SUBCLASS_OF`, about lines 222-226): when the class is neither a kind of the context nor the context a
   kind of it, give `warn` instead of `incompatible` if `ix.hasCommonConcreteSubclass(ctx, id)`; keep `incompatible`
   otherwise. Text: `only <Class> instances that are also <Context> are <label>; the others are not read`.
2. Reference-type test (`VALUES_OF`, about lines 249-253): when the type is neither a kind of the target nor wider than
   it, give `warn` if `ix.hasCommonConcreteSubclass(values, r.type)`; keep `incompatible` otherwise. Text, naming what
   the outsiders become (the measurement of `docs/discovery/discovery_2026-11-28_sim_stc_paper_facts.md` §2, per role):
   `<Type> is not a <Target>: values that are not <Target> are left out with a compile defect`.
3. The owner test and every other rule of `judge` stay as they are.

## Tests and gates

Tests first, red at the base, in the existing `bindingCompat` test file: for each test one multiple-inheritance case
that moves from `incompatible` to `warn`, one unrelated case with no common concrete descendant that stays
`incompatible`, one abstract-only common descendant that stays `incompatible` (as R-SIM-89). Parity: the verdicts of
every candidate of every role on the four demo metamodels identical before and after (the probe of P-2026-11-28-2355,
`frontend/scripts/probe/sim-stc-verdicts.ts` on branch `sim-stc-facts`, reports 0 of 94 moving; reproduce that count
with a test or the probe copied here). A small mutation bench (drop the common-descendant guard, swap warn and
incompatible). Then typecheck (baseline), vitest, build, `check:docs`, `check:addonly`.

## DOVE

`frontend/src/model/simulation/bindingCompat.ts`, its test file under `frontend/src/model/simulation/__tests__/`, a probe
under `frontend/scripts/probe/` if used, one entry in `docs/log-inbox/simulation.md`. No other file.

## COME

Commits: `test(sim):`, `feat(sim):`, then the closure docs commit with the log entry (`log-entry` skill). Explicit
pathspec and the `Model:` trailer on every commit. No push, no merge, no `git stash`, no `git add .`.

## HARD STOP

If a step needs a file outside the DOVE: stop before editing, `Outcome: question`. After the closure commit:
`Outcome: done`.

## RIFERIMENTI

`CLAUDE.md` §3 and §21. `docs/PROTOCOL.md` P13, P16. R-SIM-89 and R-SIM-150 in `docs/decisions.md`.
