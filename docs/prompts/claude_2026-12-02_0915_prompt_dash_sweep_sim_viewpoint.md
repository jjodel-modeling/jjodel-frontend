# Long dashes out of the user strings of editor-v2 `sim/` and `viewpoint/`

Prompt-ID: P-2026-12-02-0915
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-02 · lane dash-sim-vp · 60667aee5
Lane: full (user strings only; no critical zone)
Depends: P-2026-12-01-2223 (merged, 00bfdc490)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-02 09:13: «affronta i ticket minori in /lane auto»)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-dashsim`, branch `dash-sim-vp`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-02-0915 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green.

## Context

Lane P-2026-12-01-2223 replaced the long dashes (U+2014) of nine editor-v2 files and left, as a ticket in its entry of `docs/log-inbox/multi-tab.md`, the user strings of `frontend/src/components/editor-v2/sim/` and `.../viewpoint/` (11 files), with the list in `docs/discovery/discovery_2026-12-01_as_popover_polish.md`. Six strings in `simBoard.ts` (about lines 530-555) and `DeriveViewpointDialog.tsx` (about line 84) begin with a dash that stands for «no value» followed by a bracketed note: those six stay as they are (Alfonso's decision, recorded in that entry). `InstanceManagerTab.tsx:184` holds a copy of «Required by cardinality — no value» outside editor-v2: replace it too, so the two copies stay equal.

## COSA

Replace every other long dash in user-visible strings (labels, titles, tooltips, empty states, toasts, dialog text) of those 11 files and of `InstanceManagerTab.tsx:184` with a full stop, colon, comma or parentheses, as each sentence needs. Comments and code are out of scope. Update the tests that compare the changed literals (the report names `DeriveViewpointDialog.test.ts`, `simBoard.test.ts`, `irValidate.test.ts`, `irMarked.test.ts`, `formAuthoring.test.ts`; grep again).

## COME

Grep first; list every string with path, line, old and new text in the log entry. Edits, not rewrites. Gates: typecheck, `typecheck:scripts`, build, vitest of `components/editor-v2/` and of the folder of `InstanceManagerTab.tsx` (if the load is above 20, rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`, `check:docs`. A final grep must show no U+2014 inside string literals of the 11 files except the six kept.

## Closure

Log entry in `docs/log-inbox/multi-tab.md` (closing the ticket of P-2026-12-01-2223), Status flip. No decision row. `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if a changed string is persisted in project files or matched by product code of another front.

## NON FARE

No other edits. No long dash in any new string.
