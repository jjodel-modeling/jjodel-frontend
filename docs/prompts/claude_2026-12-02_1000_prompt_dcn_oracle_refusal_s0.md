# Prompt: S0, the trace oracle refuses a defective plan

Prompt-ID: P-2026-12-02-1000
Chat: C-2026-12-01-2232
Request: https://claude.ai/code/session_01DQt9R4MnKEBfh2e5hR1RMG (Alfonso, 2026-12-02 09:12: «procedi con la discovery ... tutto in /lane auto»)
Status: eseguito 2026-12-02 · lane dcn-oracle-s0 · e3aefeba9 · S0 done, drone digests equal to the trunk, crossing 3 skipped and 19 defects, gates green (typecheck, typecheck:probe-dcn, oracle tests 22, build, check:docs)
Lane: full (product code, small)
Depends: discovery P-2026-12-02-0925 (`docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md`, §4 and slice S0); decision D4 adopted as recommended, unattended (RC-21)
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcns0`, branch `dcn-oracle-s0`, created from the trunk at the commit of this prompt. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`, the last entries of `docs/log-inbox/dcn.md`, and §4 plus the S0 row of the discovery report. Do not read the rest of the report.

## COSA

Today the oracle runs walks, BFS and replay even when `plan.defects` is non-empty, and reports divergences that are really planner gaps (on the crossing, 100 of 100 walks diverge at step 1). Under D4: carry the plan defects verbatim in `report.bridge` (new additive field, `planDefects`), and make `walks`, `bfs` and `replay` return a `skipped: plan defects` result unless an explicit `force` option is set. A report with skipped modes must never claim `certified = true`.

## DOVE

`frontend/src/model/dcn/dcnOracle.ts`, its test file, `frontend/scripts/probe/dcn-oracle-probe.ts` (accept a `FORCE=1` env that sets the option), `docs/log-inbox/dcn.md`, this prompt's `Status:` line. Nothing else. Exported types: additive optional fields only.

## COME

1. Write the tests first: a defective plan gives three skipped results, the defects listed, `certified` false; with `force` the modes run as today; a plan with no defects behaves exactly as today.
2. Implement. Grep for `planDefects` and any new identifier before introducing it.
3. Drone rerun, one probe at a time in the foreground, load above 40 means wait: the oracle probe on the ranged drone must give the same certified report as on the trunk (walks and reduced BFS; the full product is not needed). Record the digests.
4. Crossing run without `FORCE`: three skipped results and the 19 defects listed. One run is enough.
5. Gates, one at a time: `npm run typecheck`, `npm run typecheck:probe-dcn`, the oracle tests, `npm run build`, `npm run check:docs`. A red that also shows on the trunk, or passes alone, is recorded, not fixed.
6. Status flip, log entry, commit, exit. No merge. Check with `ps` that no `tsx` of yours is left.

One commit per step that changes files. `git add <specific files>`, never `git add .`. Commit messages in English, conventional type, one line. No em dashes anywhere.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md` §4, slice plan, D4
- `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` §9
- `docs/decisions.md`: R-DCN-66..68
