# Prompt: S3, certify `dcn_to_esm` on the traffic-light crossing with the trace oracle

Prompt-ID: P-2026-12-04-1820
Chat: C-2026-12-01-2232
Request: https://claude.ai/code/session_01DQt9R4MnKEBfh2e5hR1RMG (Alfonso, 2026-12-04 17:40: «D2 decidi tu»; 2026-12-02 09:12: «tutto in /lane auto»)
Status: eseguito 2026-12-04 · lane dcn-crossing-cert · cabfc343c · S3 done: crossing full product exhausted, 24800 states, 208240 edges, 0 divergences, certified; 100 crossing walks 0 divergences; drone digests equal trunk; gates green (typecheck, typecheck:probe-dcn, dcn tests 123 with 2 load timeouts rerun green, build, check:docs)
Lane: full (probe code and long probe runs; no product code)
Depends: S2 P-2026-12-04-1745 on the trunk (R-DCN-72, product machine per component); discovery `docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md` §5 (cost) and D6 (exhaustive, no reduction).
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcns3`, branch `dcn-crossing-cert`, created from the trunk at the commit of this prompt. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`, the last entries of `docs/log-inbox/dcn.md` (in particular the S2 entry and its ticket paragraph), and §5 of the discovery report.

## COSA

The crossing is the paper's second case. With S2 the plan has 0 defects (3 machines, 16 states, 65 transitions) and 100 walks in a throwaway probe gave 0 divergences. Make that reproducible from committed probes and certify the crossing exhaustively, as was done for the drone.

1. **Probe support** (the S2 ticket): `materialize` in `frontend/scripts/probe/dcn-to-esm-probe.ts` must write `MachinePair` objects (`Machine.pairs`, `State.parts`) for product machines; `frontend/scripts/probe/dcn-oracle-probe.ts` must accept the crossing as input (an env such as `MODEL=crossing`, default the ranged drone so every existing recipe keeps working), using the loader of `dcn-crossing-fixture.ts`.
2. **Reproducible digests.** S2 could not reproduce the drone walk digests logged by S1 (`d51de60d`); it measured `71617e9f307026a3` on both trunk and branch. Write the exact command line that produces each digest into the log entry (env, seeds, step bound), so a reader of the paper can rerun it. If the difference with S1 has a cause you can find in a few minutes (seed list, step bound, plan cache), say which; do not spend longer.
3. **Crossing walks**: 100 seeded walks with the committed probe; record steps, divergences, halts, entries taken, digest.
4. **Crossing full product**: exhaustive BFS of the product, no reduction and no symmetry quotient (D6). The discovery estimates about 24,800 states, 208,000 paired edges, about 65 s. Use the resumable full mode of the oracle probe (as for the drone: slices, checkpoint, `"stop":"exhausted"` in JSON). Record states, edges, halting edges by kind, deadlocks, depth, divergences, time, memory, and save the report as `.agent-logs/dcn-oracle-report-crossing-full.json`, then copy its summary into the log entry.
5. **Drone unchanged**: one rerun of the 200 drone walks with the committed probe after your changes; digest equal to the trunk's.

If `classificationSpace` gives up (the S2 ticket: wide ranges, leftover literals like `0 >= 0`) and that blocks the crossing, stop and report it with the smallest failing case and a recommendation; do not fix the planner in this lane.

## DOVE

`frontend/scripts/probe/dcn-to-esm-probe.ts`, `frontend/scripts/probe/dcn-oracle-probe.ts`, `docs/log-inbox/dcn.md`, this prompt's `Status:` line. Results under the worktree's `.agent-logs/` (not committed) plus the summary in the log entry. Nothing under `frontend/src`. Throwaway probes in `frontend/scripts/probe/_tmp_*.ts`, deleted at the end (now gitignored by `4dd075fdb`).

## COME

1. Change the two probes, one commit each; `npm run typecheck:probe-dcn` at 0 errors after each.
2. Runs: one probe at a time, in the foreground, never two at once, never in the background. If the load average is above 40, wait before starting a run. A run that the shell moves to the background after 600 s: use the resumable slices instead. Check with `ps` that no `tsx` of yours is left when you stop.
3. Commit after each step that changes files; the lane can hit the context ceiling in about 13 minutes.
4. Gates, one at a time: `npm run typecheck`, `npm run typecheck:probe-dcn`, the tests of `src/model/dcn`, `npm run build`, `npm run check:docs`.
5. Status flip, log entry with all figures and command lines, commit, exit. No merge.

`git add <specific files>`, never `git add .`. Commit messages in English, conventional type, one line. No em dashes anywhere.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md` §5, D6
- `docs/sessioni/sessione_2026-12-01_dcn_oracle.md` (drone full product: method and figures)
- `docs/decisions.md`: R-DCN-66..68, R-DCN-72
