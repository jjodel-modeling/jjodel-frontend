# Prompt: rerun the event operator of the `dcn_to_esm` mutation bench with the fixed oracle

Prompt-ID: P-2026-12-01-2318
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-01 09:14: «decidi tu in /lane auto»; 22:12: «riprendi»)
Status: eseguito 2026-12-01 · lane dcn-oracle-event · 45c51c495 · event 209 of 209 killed, no survivor, no BFS needed
Lane: full (probe runs, no product code)
Depends: P-2026-12-01-1451 (event mapping in the oracle, merged 3fb11c8b5), P-2026-12-01-2246 (bench on the trunk, f808f36a2)
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnevent`, branch `dcn-oracle-event`, created from the trunk at the commit of this
prompt. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read
`CLAUDE.md` and the last entries of `docs/log-inbox/dcn.md`. Do not read the discovery report, the handoffs or the
oracle module beyond what a failing run asks for.

## COSA

The mutation bench `frontend/scripts/probe/dcn-oracle-mutants.ts` was run on the event operator before the oracle
compared events (P-2026-12-01-1451). That run sampled 49 of 209 mutants and every one survived: the oracle could not see
them. Rerun the event operator on all 209 sites with the oracle now on the trunk, and fold the result into the summary.

For every walk survivor, run the reduced BFS mode of the same script (`MUTANTS=bfs ID=<id>`, `BFS_SECONDS=600`) and
record the verdict, as was done for the nine survivors of the other operators.

## DOVE

Probe runs only. Files you may change: `frontend/scripts/probe/dcn-oracle-mutants.ts` (only if the summary needs to read
the new event JSON or to drop the old «blind spot» row; nothing else in the logic), `docs/log-inbox/dcn.md`, and this
prompt's `Status:` line. Nothing under `frontend/src`.

## COME

1. Plan cache: copy `dcn-oracle-plan-*.json` from `~/.jjodel-lanes/agent-logs-archive/dcnoracle-f1/` into this worktree's
   `.agent-logs/` if the script's cache is empty. Do not copy any `dcn-oracle-mutants-event*.json`: the old event results
   are invalid and must not be resumed.
2. Run in slices of 30 sites, one probe at a time, in the foreground of your own shell:
   `NODE_OPTIONS=--max-old-space-size=8192 MUTANTS=event SLICE=<from>:<to> npx --no-install tsx scripts/probe/dcn-oracle-mutants.ts`
   (from `frontend/`). A slice cut short resumes by running the same command again. Never start a second probe while
   one runs, never put a probe in the background, and check with `ps` that no `dcn-oracle-mutants` process is left when
   you stop. If the load average is above 40, wait for it before the next slice.
3. After each slice, commit the slice's JSON only if the script writes it outside `.agent-logs` (it does not: then no
   commit per slice is needed). Record per slice in your notes: killed, equivalent, survived, seconds.
4. Survivors: BFS each one as in COSA, one at a time.
5. Summary: `MUTANTS=summary`. The event row must read all 209 sites with killed / equivalent / survived, plus the BFS
   verdicts of the walk survivors. If the summary needs a change to read the sliced event JSONs, make it in the same
   file, keep the other rows untouched, then `npm run typecheck` and `npm run check:scripts`.
6. Commits by path: the script change if any (`test(dcn): event operator over all sites with the event-aware oracle
   (P-2026-12-01-2318)`), then the inbox entry (CLAUDE.md §21.2) with the event row and the BFS verdicts, and this
   prompt's Status, in a `docs:` commit.

Budget: if the 209 sites are not done within 120 minutes, commit what you have (inbox entry with the slices done and
the exact command to resume), flip the Status to «partial», and stop.

## Hard stop

After the commits, stop. The final message gives the event row, the BFS verdicts, the shas and an `Outcome:` line. Do
not merge, do not push.
