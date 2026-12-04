# Test leftovers: the perf tests out of the default count, a second single-shot budget, one Chromium afterAll, CLAUDE.md §17

Prompt-ID: P-2026-12-02-0916
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-02 · lane full · 5512d1e0f
Lane: full (tests, test configuration, one governance text update; no critical zone)
Depends: P-2026-12-01-2220 (merged, d67309174)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-02 09:13: «affronta i ticket minori in /lane auto»)
Front: harness

Worktree: `/Users/alfonso/jjodel-w-testleft`, branch `test-leftovers`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-02-0916 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. Run `uptime` before every test run and note the load.

## Context

The test-hygiene lane (P-2026-12-01-2220, RC-54) left four items in its entry of `docs/log-inbox/harness.md`; read that entry and `docs/discovery/discovery_2026-12-01_test_flakes.md` §3 first.

1. The three wall-clock tests (`languageService.test.ts`, `tolerant.test.ts`, `outline.test.ts`) are excluded from the default run by a vitest tag, so they still count as skipped, and their non-timing checks (object counts, no parse errors) no longer run in the merge gate.
2. `tolerant.test.ts:401` (grep) holds a second single-shot `ms < 1000`, not in the report's inventory.
3. `irOmitSelfEdit.test.ts:126` (grep) keeps its `afterAll` at the 10 s default.
4. Root `CLAUDE.md` §17 still lists three tests as red at import; since `d67309174` there are none.

## COSA

1. Split each of the three wall-clock tests: the timing assertion moves to a sibling file named `*.perf.test.ts`, run only by `npm run test:perf`; the non-timing checks stay in the original file and run in the default run. Replace the tag mechanism of RC-54 with the file naming (default run excludes `**/*.perf.test.ts`, `test:perf` includes only them), and remove the `@ts-expect-error` for `tagsFilter` if it is no longer needed. The default run must report no skipped test from these files.
2. `tolerant.test.ts:401`: if a lookup or object count beside it guards the same property, drop the `ms < 1000`; otherwise move it to the perf sibling.
3. `irOmitSelfEdit.test.ts`: the `afterAll` gets the same 60 s timeout as its `beforeAll`.
4. `CLAUDE.md` §17: state that no vitest file fails at import (cite `d67309174`) and the current typecheck figure if §17 gives one (measure it). If `AGENTS.md` is generated from `CLAUDE.md` by a script in the repo, regenerate it with that script; if not, say so and leave `AGENTS.md` alone.

## COME

Edits, not rewrites. Measure: the touched files alone, then the full `npm test` once and `npm run test:perf` once; report totals, skipped and the difference from the trunk (17323 tests, 6 skipped at `d67309174`). Gates: typecheck, `typecheck:scripts`, build, `check:scripts`, `check:addonly`, `check:agents` (if it exists), `check:docs`.

## Closure

Log entry in `docs/log-inbox/harness.md`, Status flip, one RC row with the next free number and the header shape of RC-54 (no parenthesis inside the header parentheses), amending RC-54 without rewriting it: perf tests live in `*.perf.test.ts` files outside the default run. `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if the `CLAUDE.md` change needs more than §17, if a protected path refuses the edit, or if more than ten files would change.

## NON FARE

No change to `lane-run.mjs` or the merge gate. No test deleted except the single-shot budget of item 2. No long dash in any new string.
