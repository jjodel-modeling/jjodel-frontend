# Prompt: close the mutation bench of the `dcn_to_esm` oracle (slice f2, continuation)

Prompt-ID: P-2026-12-01-1450
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-01 09:14: «decidi tu in /lane auto»; continuation of P-2026-12-01-1040, which stopped at the context ceiling after 3.5 hours without a commit)
Status: eseguito 2026-12-01 · lane dcn-oracle-f2 · f725cfb62, 0aa3df2ea
Lane: full (implementation, continuation)
Depends: P-2026-12-01-1040
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnf2`, branch `dcn-oracle-f2` (the worktree of P-2026-12-01-1040). Before anything else
run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`, the last entries of
`docs/log-inbox/dcn.md`, then the handoff of the previous session:
`/Users/alfonso/.jjodel-lanes/P-2026-12-01-1040/handoff.md`. Its Evidence and Remaining checks are your starting point;
this prompt overrides them where they conflict. Do not read the discovery report.

No subagents, no background tasks, no parallel processes: one probe run per tool call, each under 470 s.

## COSA

Close slice f2 with what is measured. The untracked `frontend/scripts/probe/dcn-oracle-mutants.ts` and the JSONs under
`.agent-logs/` hold five of six operators done (effect, guard, target, halting, classes) and 30 of 209 event mutants,
all surviving. The event survival is a blind spot of the oracle itself: it pairs steps by `dcnEntry` only and never
compares the DCN input with the ESM event. A separate lane fixes that in `dcnOracle.ts`; do NOT run the remaining event
mutants here. Report the event operator as «blind spot of the oracle, 30 of 209 sampled, 30 survived, cause known».

## DOVE

`frontend/scripts/probe/dcn-oracle-mutants.ts` and `docs/log-inbox/dcn.md` only. No change to `dcnOracle.ts` or any
other file.

## COME

1. Delete the stale overlapping `.agent-logs/dcn-oracle-mutants-guard-15-33.json` (untracked log, not a repo file).
2. Make the summary mode accept the event operator as partial (sampled, with its reason) instead of failing coverage.
   Run the summary.
3. Gates: `npm run typecheck`, `npm run check:scripts`, and the file clean under the temporary scripts config the
   handoff names.
4. Commit the probe by path: `test(dcn): mutation bench for the dcn_to_esm oracle (P-2026-12-01-1040, P-2026-12-01-1450)`.
   Commit before anything optional.
5. Optional, only after the commit: for the 9 non-event survivors (all on the Flying to Empty step, first reachable at
   depth 120 to 121, missed by the 200 walks), run the oracle's reduced BFS on each mutant, one mutant per call, and
   record whether BFS kills what the walks miss. Update the summary and commit again.
6. Entry in `docs/log-inbox/dcn.md` (CLAUDE.md §21.2) by path.

## Hard stop

After the commits, stop. The final message gives the kill matrix (one row per operator, event marked as blind spot),
the 9 survivors with site and whether BFS kills them, the shas, and an `Outcome:` line. Do not merge, do not push.
