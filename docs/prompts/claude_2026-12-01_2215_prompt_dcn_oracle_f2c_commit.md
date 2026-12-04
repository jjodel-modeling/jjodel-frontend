# Prompt: commit and close the mutation bench of the `dcn_to_esm` oracle (slice f2, closure)

Prompt-ID: P-2026-12-01-2215
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-01 22:12: «riprendi»; P-2026-12-01-1450 died after committing the bench, with the BFS mode uncommitted)
Status: eseguito 2026-12-01 · lane dcn-oracle-f2 · 0aa3df2ea · event sample is 49 of 209, not 30 as the prompt stated
Lane: fast (closure of P-2026-12-01-1040 and P-2026-12-01-1450)
Depends: P-2026-12-01-1450
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnf2`, branch `dcn-oracle-f2`. Before anything else run `pwd` and
`git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md` and the last entries of
`docs/log-inbox/dcn.md`. Do not read the discovery report or the handoffs.

No subagents, no background tasks, no probe runs: every number below is already measured. Commit by path.

## COSA

The branch has `f725cfb62` (the bench). The working tree holds an uncommitted change to
`frontend/scripts/probe/dcn-oracle-mutants.ts`: the `MUTANTS=bfs ID=<id>` mode (reduced BFS on one survivor, folded into
`.agent-logs/dcn-oracle-mutants-bfs.json`) and the summary reading it. Commit it as it is, after the gates.

Then run the summary mode once (`MUTANTS=summary`, it only reads the JSONs) and make sure it reports:

- effect 21 (20 killed, 1 equivalent, 0 survived), guard 149 (37, 110, 2), target 55 (40, 10, 5), halting 2 (1, 1, 0),
  classes 21 (15, 4, 2);
- event: «blind spot of the oracle before P-2026-12-01-1451, 30 of 209 sampled, 30 survived, rerun pending»;
- the 9 walk survivors with their BFS verdict from `dcn-oracle-mutants-bfs.json` (8 killed at step 120 or 121; the ninth,
  `classes:dji_Mode_Empty<->dji_Mode_Charging_Empty`, as recorded there at the time you run: killed, survived or cut).

If the summary mode needs a small change to show the event row and the BFS column as above, make it in the same file.

## DOVE

`frontend/scripts/probe/dcn-oracle-mutants.ts`, `docs/log-inbox/dcn.md`, and the `Status:` lines of
`docs/prompts/claude_2026-12-01_1040_prompt_dcn_oracle_f2_mutants.md` and
`docs/prompts/claude_2026-12-01_1450_prompt_dcn_oracle_f2b_close.md` on this branch. Nothing else.

## COME

1. Gates: `npm run typecheck`, `npm run check:scripts`.
2. Commit: `test(dcn): reduced BFS on the walk survivors of the mutation bench (P-2026-12-01-1450, P-2026-12-01-2215)`.
3. Status lines: 1040 «eseguito 2026-12-01 · lane dcn-oracle-f2 · continued by P-2026-12-01-1450 and P-2026-12-01-2215»;
   1450 «eseguito 2026-12-01 · lane dcn-oracle-f2 · f725cfb62, <sha of step 2>»; this prompt's own Status as usual.
4. Entry in `docs/log-inbox/dcn.md` (CLAUDE.md §21.2) with the kill matrix and the BFS verdicts. Commit docs by path.

## Hard stop

After the commits, stop. The final message gives the summary table, the shas and an `Outcome:` line. Do not merge, do
not push.
