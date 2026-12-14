# Prompt for Claude Code: textual tests that time out under load, measured and made light

Prompt-ID: P-2026-12-14-1858
Chat: C-2026-12-13-2245
Status: da eseguire
Lane: full (measure, then fix; test files only, unless the measure points at a real hot spot in the code)
Front: codegen
Depends: none
Request: Alfonso, 2026-12-14 18:48 (his words: decidi tu in /lane auto, on the choice between raising the timeout of the slow textual tests and making them lighter)

## COSA

Four test files of the textual front time out under load and block direct merges on the trunk (P-2026-12-13-2324, P-2026-12-14-1403): `ebnfDelta.test.ts`, `ebnfDiagnostics.test.ts`, `lowerBound.test.ts`, `requiredParts.test.ts`, all in `frontend/src/codegen/textual/__tests__/`. At load 75 to 380 single tests took 17 to 224 s against the 15 s of `testTimeout` in `frontend/vitest.config.ts`; at load about 10 the same 12 tests still time out, none fails an assertion. The chat decided: make them light first, raise a timeout only where the measure shows it is the honest answer. A blanket raise would hide the cost and slow every merge.

## DOVE

- the four test files above
- `frontend/vitest.config.ts` only if a per-file timeout cannot be set in the file itself (prefer `vi.setConfig` or the `timeout` argument of `describe`/`it` in the file); the global 15 s stays
- production code under `frontend/src/codegen/textual/` only if step 1 shows that a single function takes most of the time and a fix there is local and keeps behaviour (say which function and why; stop and ask if the change would touch an exported signature)

The lane-run script tests that also timed out (`scripts/hooks/__tests__/laneRun*.test.ts`) belong to the harness front: list their timings in the report, do not change them. Critical zone: none.

## COME

Read first: `CLAUDE.md`; the four files whole (they are 106 to 274 lines).

1. **Measure, at idle.** Check `uptime` first and wait for a load under 6. Run each file alone with a JSON reporter and record, per test, the duration; then find where the time goes (repeated parse of the same grammar or fixture, repeated EBNF import, metamodel build, a seeded corpus loop). Write a short discovery report `docs/discovery/discovery_2026-12-14_textual_slow_tests.md`: per file the five slowest tests with their durations, the shared work each repeats, and the plan.
2. **Make them light.** Compute what is shared once per file (`beforeAll`, a module-level lazy cache), keep every assertion and every test name, keep each test's inputs equal. Do not delete or merge tests, do not lower corpus sizes or seed counts unless you list each one with the reason and the coverage kept.
3. **Timeout only where earned.** After step 2, a test whose idle duration is still over 5 s gets an explicit per-test (or per-describe) timeout of 4 times its idle duration, rounded up to 10 s, with a one-line comment giving the measured idle time. No change to the global value.
4. **Measure again**, at idle, each file alone and then the four files together in one run, and report before and after.

Acceptance: at idle, every test of the four files under 5 s or carrying its earned timeout; the four files together under half their old total; test counts and names unchanged (print both lists' lengths and a diff of names, empty).

Gates: typecheck; `npx vitest run src/codegen/textual src/model/opsem`. Not the whole suite. No probe (no visible change). No subagents, no background tasks; one long vitest run per tool call.

Docs: no decision row unless step 1 changes production code (then one row in `docs/decisions.md`, provisional, unattended). Log entry through the inbox of the log-entry skill.

Commits, `git add` of the specific files only: the discovery report; one commit per test file made light; the timeouts if any; the log entry. Then flip the Status line of this prompt to `eseguito` and commit it alone.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-14-1858 . session <id>]`. Then: the table per file (tests, total idle before, after, slowest before, after), what was shared, any timeout added with its measure, the laneRun timings, the shas. Close with `Decisions taken (unattended)` and `Decisions awaiting Alfonso`, then the line `Outcome: done | hard-stop | question | blocked`.
