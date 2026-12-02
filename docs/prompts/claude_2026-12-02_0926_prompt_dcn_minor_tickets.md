# Prompt: minor tickets of the dcn front (guard message, stale comment, inherited containments warning, probe paths, scripts typecheck)

Prompt-ID: P-2026-12-02-0926
Chat: C-2026-12-01-2232
Request: https://claude.ai/code/session_01DQt9R4MnKEBfh2e5hR1RMG (Alfonso, 2026-12-02 09:12: «affronta i ticket minori, tutto in /lane auto»)
Status: eseguito 2026-12-02 · lane dcn-minor-tickets · f2a0a5c8d · T1-T5 done, gates green (typecheck, typecheck:scripts, typecheck:probe-dcn 0 errors, 3134 tests, build, check:docs)
Lane: full (two-phase: a short discovery, then the fixes in the same lane, no hard stop between them unless a fix leaves the DOVE list)
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcntix`, branch `dcn-minor-tickets`, created from the trunk at `a02100adb`. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md` and the last entries of `docs/log-inbox/dcn.md`.

## COSA

Five small tickets left by the `dcn_to_esm` and oracle work. One commit per ticket.

- **T1, guard message.** An unknown identifier in a guard reports only the identifier (`frontend/src/model/simulation/guardEvaluator.ts` ~108: `'<x>' does not exist`). When the identifier is used as an enumeration literal (`SensorStatus.Fault`), the message must name the qualified form and the enumeration it was looked up in, so the f0 defect would have been diagnosable from the message alone. Add a unit test.
- **T2, stale comment.** `frontend/src/model/simulation/guardContext.ts` around line 87 describes the DCN binding as it was before f0 (enumeration literals). Rewrite the comment to match the code. Comment only.
- **T3, inherited containments.** In the JjTL executor (`frontend/src/jjtl/executor/executor.ts` ~995-1021), a target descriptor that lists only `references` and not `allReferences` makes a containment inherited from a superclass (`Initial.transitions`) invisible, and the created elements land at the model root with no warning. Emit an executor warning (the existing warning channel of the executor, no new mechanism) when a created element is bound under a feature that the descriptor does not know as a containment but a superclass declares as one, and when an element falls back to the root for lack of a container. Additive only: no change to where elements land. Add a test with a two-level target metamodel.
- **T4, probe paths.** `scripts/probe/dcn-drone-ranged-fixture.ts`, `dcn-drone-run.ts`, `dcn-snapshot.ts`, `dcn-to-esm-probe.ts` (and the e3 probe (c) among them) read `~/jjodel-demo-exports/dcn/...` by default (env `DCN_FILE`). Make every DCN probe fail early with one clear line naming the expected file and the env variable when the file is missing, instead of a stack trace. Do not move or copy the exports into the repo.
- **T5, scripts typecheck.** `frontend/scripts/tsconfig.json` includes only `smoke/**` and `gates/**`; `scripts/probe/` is uncovered and the last measure counted 382 errors when it was included. Measure the count today with a temporary tsconfig that adds `probe/**/*.ts` (excluding `_tmp_*`), group the errors by file and by kind, and fix only the DCN and oracle probes (`dcn-*.ts`, `dcn_to_esm*`, `dcn-oracle*`). Then add a separate `scripts/tsconfig.probe-dcn.json` covering just those files, and a `typecheck:probe-dcn` npm script, at zero errors. Do not add `probe/**` to the existing scripts tsconfig and do not touch the other probes; list their error counts in the report for a later lane.

## DOVE

`frontend/src/model/simulation/guardEvaluator.ts`, its test file; `frontend/src/model/simulation/guardContext.ts` (comment only); `frontend/src/jjtl/executor/executor.ts` and one new test under `frontend/src/jjtl/__tests__/`; the DCN probes listed in T4 and T5 under `frontend/scripts/probe/`; new `frontend/scripts/tsconfig.probe-dcn.json`; `frontend/package.json` (one script line); the discovery report; `docs/log-inbox/dcn.md`; this prompt's `Status:` line. Nothing else. If a fix needs another file, stop and say which and why.

## COME

1. Discovery first, read-only: read every file above, measure T5, and write `docs/discovery/discovery_2026-12-02_dcn_minor_tickets.md` (mandatory, path `docs/discovery/`, naming `discovery_<YYYY-MM-DD>_<description>.md`) with what each ticket needs. Commit it.
2. If every fix stays inside DOVE, continue without stopping; otherwise hard stop with the question and a recommendation.
3. Before introducing any new identifier (warning code, script name, test name), grep the codebase for it.
4. Gates after the last fix, one process at a time: `npm run typecheck`, `npm run typecheck:probe-dcn`, the tests of the files you touched, `npm run build`, `npm run check:docs`. A red that also shows on the trunk at `a02100adb`, or that passes when rerun alone, is recorded, not fixed.
5. Status flip, log entry, commit, exit. No merge in this lane.

Commit messages in English, conventional type, one line. `git add <specific files>`, never `git add .`. No em dashes in code, comments, messages or docs.

## RIFERIMENTI

- `docs/sessioni/sessione_2026-11-30_dcn_esm_e4.md` (tickets 2 and 3)
- `docs/sessioni/sessione_2026-12-01_dcn_oracle.md` (Next, item 2)
- `docs/decisions.md`: R-DCN-66 (the enumeration literal fix)
- `frontend/src/jjtl/SPEC.md` §5.3
