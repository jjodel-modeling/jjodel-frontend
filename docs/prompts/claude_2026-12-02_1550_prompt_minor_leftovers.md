# Minor leftovers: the long dashes of `InstanceManagerTab.tsx` user strings, two timing checks into the perf files

Prompt-ID: P-2026-12-02-1550
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-02 · lane full · d54950012
Lane: full (user strings and tests; no critical zone)
Depends: P-2026-12-02-0915 (merged, ef3ab8b11), P-2026-12-02-0916 (merged, 5ef0f08ad)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-02 15:46: «chiudiamo i ticket ?»)
Front: maintenance

Worktree: `/Users/alfonso/jjodel-w-minorleft`, branch `minor-leftovers`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-02-1550 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

The lanes 0915 and 0916 left two tickets in their entries of `docs/log-inbox/multi-tab.md` and `docs/log-inbox/harness.md`.

1. `frontend/src/components/abstract/tabs/InstanceManagerTab.tsx` still has long dashes (U+2014) in user-visible strings: the `title` at about :200, the confirm label at :741 («Delete anyway — …»), the titles at :2442 and :2457, the two column tooltips at :2769 and :2770, the suffixes « — derived» and « — read-only» at :2893, the `title` at :2906. Grep again; line numbers drift. The bare «—» that stands for «no value» (about :171, :387, :401, :2974) stays as it is, like the six kept by 0915.
2. Two timing checks still run in the default run, against RC-55: `frontend/src/codegen/textual/__tests__/tolerant.test.ts` «1,001 objects, … print within the 50 ms budget per keystroke (measured)» (about :375) and `languageService.test.ts` «6,000 objects: figures, and every object a symbol (measured)» (about :326, `analysis < 1000`).

## COSA

1. Replace the long dashes of item 1 with a full stop, colon, comma or parentheses, as each sentence needs. Comments and code are out of scope. Update any test that compares a changed literal (grep the old strings in `frontend/src` and `frontend/scripts`).
2. Move the two timing assertions to the existing siblings `tolerant.perf.test.ts` and `languageService.perf.test.ts`, the same way 0916 moved the others; the non-timing checks of those two tests (the printed tree, the 6,000 symbols) stay in the default files. Rename the default tests so their titles no longer promise a budget or a measure.

## COME

Grep first; list every changed string with path, line, old and new text in the log entry. Edits, not rewrites. Measure: the touched test files alone, then `npm run test:perf` once; report the counts. Gates: typecheck, `typecheck:scripts`, build, vitest of `components/abstract/` and `codegen/textual/` (rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`, `check:docs`. A final grep must show no U+2014 inside string literals of `InstanceManagerTab.tsx` except the «no value» ones, and no `toBeLessThan` on a measured time in the two default test files.

## Closure

Log entry in `docs/log-inbox/maintenance.md` closing both tickets (name the entries of 0915 and 0916), Status flip. No decision row. `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if a changed string is persisted in project files or matched by product code elsewhere, or if more than eight files would change.

## NON FARE

No other edits. No change to `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No long dash in any new string.
