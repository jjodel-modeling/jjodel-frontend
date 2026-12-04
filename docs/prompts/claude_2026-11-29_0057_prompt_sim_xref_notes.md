# R-SIM cross-references after the dcn front's changes (A7 of P-2026-11-28-2245)

Prompt-ID: P-2026-11-29-0057
Chat: C-2026-10-10-1620
Request: https://claude.ai/code/session_01CjZSPxRbbXhjGTtAKkf96c
Front: simulator
Lane: fast (docs only)
Depends: none
Status: da eseguire

Protocollo: docs/PROTOCOL.md (clausole P1..P16 applicabili, tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-simxref`, branch `sim-xref-notes`, created from the trunk commit that adds this file, `frontend/node_modules`
symlinked (P14). Before anything else, check four things. `pwd` is the worktree. The branch is `sim-xref-notes`. `git status` is
clean. `git log -1 --format=%H` equals `git log -1 --format=%H -- <this prompt file>`. Otherwise stop with
`Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-11-29-0057 · session <id>]`. Every final message ends with
`Outcome: done | hard-stop | question | blocked`. Every question with a recommendation carries `Recommended: <one line>`.
Do not touch the `Status` line. Unattended: Alfonso said «decidi tu in /lane auto»; a question with a recommendation
inside the perimeter of this lane is answered by the owner chat as recommended. Keep the session lean: read only what
each step needs, so a context stop leaves a usable handoff.

## COSA

`docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md` §4 lists the R-SIM rows that read wrong or incomplete after the
shared simulator changed since 2026-10-10 (R-BV-7 word domains, the R-DCN shape, profile, nucleus and run, the coherence
fill-in). Read that table first. In `docs/decisions.md`, under each listed row (R-SIM-16, R-SIM-19, R-SIM-29, R-SIM-48,
R-SIM-54, R-SIM-67, R-SIM-68), append one dated line in the style of the series' existing amendment notes:
`**Cross-reference, 2026-11-29** (P-2026-11-29-0057): <what changed>, <the row or commit that changed it>; this row is
not amended.` One sentence each, the facts and `file:line` of the report, no rewording of the row itself. Add one
line for R-SIM-145 noting that the JjEL fixes `1daf90c86` (and/or short-circuit) and `a065ce9c0` (`is` kind-of) are to
be cited when it is written.

## DOVE

`docs/decisions.md` (only the appended lines) and one entry in `docs/log-inbox/simulation.md`. No other file.

## COME

One `docs(decisions):` commit for the notes, then the closure docs commit with the log entry. Explicit pathspec and the
`Model:` trailer on every commit. Run `check:docs`. No push, no merge.

## HARD STOP

After the closure commit: `Outcome: done`.

## RIFERIMENTI

`docs/PROTOCOL.md` P13, P16. The report above, §4.
