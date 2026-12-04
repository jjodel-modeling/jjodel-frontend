# Prompt: the oracle compares the DCN input with the ESM event (slice f1b)

Prompt-ID: P-2026-12-01-1451
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-01 09:14: «decidi tu in /lane auto»; the mutation bench P-2026-12-01-1040 found that every event-rewiring mutant survives)
Status: eseguito 2026-12-01 · lane dcn-oracle-f1b · f8f0c9a50
Lane: full (implementation)
Depends: P-2026-12-01-0926
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnf1b`, branch `dcn-oracle-f1b`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt or later. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and
say so. Read `CLAUDE.md`, the last entries of `docs/log-inbox/dcn.md`, R-DCN-67 in `docs/decisions.md`, and
`frontend/src/model/dcn/dcnOracle.ts` with its test. Do not read the discovery report.

No subagents, no background tasks, no parallel processes: one probe or test run per tool call. Commit as soon as the
gates are green.

## COSA

The mutation bench (P-2026-12-01-1040) found a blind spot: the oracle pairs a DCN step with an ESM transition by
`Transition.dcnEntry` only, and never checks that the ESM transition is triggered by the event that corresponds to the
DCN input (the operation pressed, or `dcn-tick`). A transition rewired to another event therefore keeps the same
pairing, and 30 of 30 sampled event mutants survived, with a difference visible right at Reset.

Fix: the bridge maps each DCN input to its ESM event (an operation to the event of the transitions whose `dcnEntry`
belongs to it, `dcn-tick` to `tick`; refuse to certify when an input maps to zero or several events). At each
configuration, for each DCN input, the enabled DCN candidates must map one to one onto the enabled ESM transitions
triggered by the mapped event, and the step taken must use that event. A mismatch is a divergence of a new kind
(`event`), reported with the step, the input and both events.

## DOVE

`frontend/src/model/dcn/dcnOracle.ts` and `frontend/src/model/dcn/__tests__/dcnOracle.test.ts`, plus
`docs/log-inbox/dcn.md`. No other file; in particular not the probes (another lane owns
`frontend/scripts/probe/dcn-oracle-mutants.ts`).

## COME

1. The change in the bridge and in the per-configuration comparison, exported types extended only with optional fields.
2. Tests on the synthetic pair of the existing suite: the bisimilar pair still gives 0 divergences; a new mutant with
   one transition rewired to another event is reported as an `event` divergence at the right step; an input with no
   event, and one with two, make the oracle refuse.
3. Gates: the DCN vitest folder, `npm run typecheck`, then `frontend/scripts/probe/dcn-oracle-probe.ts` once with the
   default parts: the drone numbers must not change (walks 53,601 steps, 0 divergences; reduced BFS 142,974 states,
   exhausted, 0 divergences).

Commit: `fix(dcn): oracle compares the DCN input with the ESM event (P-2026-12-01-1451)`.

## Hard stop

After the commit and green gates, stop. The final message gives the shas, the gate results, the drone numbers, and an
`Outcome:` line. Do not merge, do not push.

## Closing

Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2, committed by name.
