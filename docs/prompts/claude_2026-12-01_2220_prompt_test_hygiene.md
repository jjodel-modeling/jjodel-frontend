# Test hygiene from the flakes report: UDComparator, Chromium hook timeouts, a perf run outside the gate, the single-shot budget

Prompt-ID: P-2026-12-01-2220
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-01 · lane full · a2a10dc13
Lane: full (tests and test configuration; one product line in `PerformanceMetrics.ts`; no critical zone)
Depends: P-2026-12-01-1227 (report merged, eeda15bdc)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-01 22:12: «ok alle raccomandazioni» on question 5, the six recommendations of §6 of the flakes report)
Front: harness

Worktree: `/Users/alfonso/jjodel-w-testhyg`, branch `test-hygiene`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-2220 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. Run `uptime` before every test run; if the load is above 20, say so next to the result.

## Context (do not redo the analysis)

Read `docs/discovery/discovery_2026-12-01_test_flakes.md` first: §1.2 (UDComparator), §2 (contextCeiling), §3 (load-sensitive tests, the inventory in §3.1 and the proposal in §3.4), §6 (the questions). Alfonso accepted every recommendation of §6.

## COSA

1. **UDComparator** (§1.2, §6 Q1 and Q2): guard the top-level side effect in `src/utils/PerformanceMetrics.ts` (about line 220) so that the module loads where `window` is undefined, with the one-line fix the report measured; wrap the console runner of `src/utils/__tests__/UDComparator.test.ts` in one vitest `test`. The file must pass under the node bench.
2. **Chromium suites** (§3, §6 Q4): give `irSelectionRing.test.ts` and `irCollapsedRender.test.ts` (and any other suite the §3.1 inventory lists as launching Chromium in `beforeAll` without its own timeout) per-file `beforeAll`/`afterAll` timeouts of 60 s, as `irOmitSelfEdit.test.ts` already does. No global `hookTimeout`.
3. **Perf run outside the merge gate** (§3.4 option A, §6 Q5): the wall-clock assertions `languageService.test.ts:325`, `tolerant.test.ts:252` and `outline.test.ts:243/247` (re-grep the lines) move to a separate run. Choose the mechanism with the least change to existing files, for example a `*.perf.test.ts` naming or a vitest tag excluded from the default `vitest run` and included by a new `npm run test:perf` script; the default run used by `lane-run`'s gates must not execute them. Do not change `lane-run.mjs`. State in the log entry how to run them.
4. **Single-shot budget** (§6 Q6): remove the assertion `ms < 1000` at `tolerant.test.ts:270`, keeping the lookup count at `:267-268` that guards the same property.
5. **contextCeiling** (§2, §6 Q3): no code change; the closure records the 2026-11-21 ticket as closed, fixed by `69628b86f`, citing the report.

## COME

Edits, not rewrites. No test skipped. No new dependency. Measure before and after: run the files touched alone (load under 20), then the full `npm test` once; the expected total is the trunk's minus the perf tests moved out plus the new UDComparator test. Report the counts. `typecheck`, `typecheck:scripts`, build, `check:scripts`, `check:addonly`, `check:docs`.

## Closure

Log entry in `docs/log-inbox/harness.md` with the counts and the line on running `test:perf`, the Status flip, one RC row in `docs/decisions.md` with the next free number and the header shape of its neighbours: wall-clock assertions run in `test:perf`, outside the merge gate; Chromium suites own their hook timeouts. `npm run check:docs`, `Outcome: done`.

## HARD STOP

`Outcome: question` with one `Recommended:` line if: moving the perf tests needs a change to `lane-run.mjs` or to the gate itself; a file of the critical zone would be needed; more than ten files would change.

## NON FARE

No change to `ai-prompt-sanitization` or `context-binding` (separate lanes). No refactor next to an edit. No long dash in any new string.
