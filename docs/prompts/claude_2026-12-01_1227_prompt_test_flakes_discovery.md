# Discovery: the three vitest files red at import, `contextCeiling.test.ts`, and the load-sensitive tests

Prompt-ID: P-2026-12-01-1227
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-01 · lane discovery · 04d7d8846 · Phase 1 only, report committed, six questions for Alfonso (§6)
Lane: discovery (read-only on `frontend/src`; probes and scratch files under `/tmp` only)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-01 12:19: «ok alle raccomandazioni in /lane auto», recommendation 6: one discovery lane on the unstable tests)
Front: harness

Worktree: `/Users/alfonso/jjodel-w-flakes`, branch `test-flakes-disc`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-1227 · session <id>]` and ends with an `Outcome:` line (P16). No push, no merge. No subagents, no background tasks. Time limit 60 minutes. Run `uptime` before every test run and note the load next to the result.

## Context

Every merge gate since 2026-11-19 reports the same three things, each one waved through by hand:

1. **Three vitest files fail at import on the trunk** (counted as «3 red at import» in the gates of `as-clean`, `vp-switch`, `as-custom`). Nobody has named them in a report.
2. **`contextCeiling.test.ts`** fails intermittently (ticket in `bd50d9ffa`, chat C-2026-11-20-2310).
3. **Load-sensitive tests**: the time budget of `languageService.test.ts` failed in the `as-custom` merge at load 59 and passed alone (62/62); Chromium `afterAll` timeouts under load in suites outside the DCN front (ticket in the DCN spec); a merge worker blocked on such a test is then resolved by hand with `lane-run resolve`.

## COSA

Write `docs/discovery/discovery_2026-12-01_test_flakes.md` (hard rule: the report is saved to file and committed; the stop is not complete without it), opening with `## 0. Answer in brief`, then one section per item above:

- **Item 1**: the three file paths, the exact import error of each, the root cause (missing module, environment such as `joiner` not loading under vitest as noted for `IRNodeContent.tsx` and `VertexAuthoringPanel.tsx`, a top-level side effect, a stale path), since when (first commit where it fails, by `git log` on the imported file, no bisect over more than 10 steps), and the smallest fix with the files it touches.
- **Item 2**: where the test lives, what it asserts, the failure message, how often it fails in 10 runs alone (load under 20) and in 3 runs under the load of a parallel vitest if one is running anyway (do not start load on purpose), the cause (timing, shared state, order, wall clock), the smallest fix.
- **Item 3**: every test with a wall-clock budget or a timeout under 30 s in `frontend/src` (grep `performance.now`, `Date.now`, `toBeLessThan(` on durations, `timeout:`), with its budget; which ones failed in merge gates (read the `log.jsonl` of the merge lanes of the last 14 days under `~/.jjodel-lanes/`, read-only); a proposal: a load-aware budget, a separate `test:perf` run outside the merge gate, or a retry, with the trade-off of each.
- **Questions for Alfonso**, each with `Recommended:`.

Then commit the report and stop with `Outcome: hard-stop` (Phase 1 ends here).

## NON FARE

No edit under `frontend/src` or `frontend/scripts`. No change to the merge gate or to `lane-run`. No test skipped or retried in the code. No push.
