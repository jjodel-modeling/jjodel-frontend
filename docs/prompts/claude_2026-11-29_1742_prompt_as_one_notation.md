# One notation for the abstract syntax; retired notation ids mapped when a canvas opens

Prompt-ID: P-2026-11-29-1742
Chat: C-2026-11-29-1405
Status: eseguito 2026-11-29 · lane as-notation · e1445d755
Lane: full (Phase 2 of the discovery P-2026-11-29-1405; the syntax choices of the canvas, no critical zone)
Depends: P-2026-11-29-1741
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (Alfonso, 2026-11-29 13:58: «ER puoi eliminarla»; 17:33: «ok alle raccomandazioni in /lane auto»)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-asnotation`, branch `as-notation`, third lane of a chain started by `lane-run`; the two previous lanes' commits are on the branch. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1742 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

Ratified: `docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md`, points 1, 9 and 10. Measured by the discovery report: no project file carries a notation id (section 4.3); an unknown stored id already opens on Structured with no error (section 4.2); the sites are in sections 1, 4.1 and 8 (lane 1 of its slicing).

## COSA

1. `canvasViewChoices.ts`: `NOTATION_OPTIONS` keeps one entry, id `uml`, shown as «Abstract syntax» (desc «Class diagram»). With one entry there is no section heading above it; the chip reads «Abstract syntax» when no viewpoint is shown; `syntaxChipLabels` follows. The entry still brings a viewpoint tab back to the abstract syntax.
2. `EditorV2.tsx`, where a stored notation is validated at open (around lines 1186-1188, and the global key through `openingViewPref`): `er`, `simplified` and `wireframe` open as `uml`; `compact` opens as `uml` with `showMembers` false. The tab record is rewritten to the mapped values at mount, as it already is for an unknown id. A stored `showMembers` on the tab wins over the mapping from `compact`.
3. Tests first: `canvasViewChoices.test.ts` (one entry, labels, the chip), `groupPersistence.test.ts` or the test beside the validation (the four mappings, tab value and global key).
4. Extend `frontend/scripts/probe/as-notation-probe.ts`: a tab stored with `compact` opens with members hidden and class `notation-uml` on the root; a tab stored with `er` opens with `notation-uml` and composition diamonds drawn; the chip popover and View › Syntax list no retired notation; 0 page errors and 0 console errors. JSON result and one crop of the chip popover under `~/.jjodel-lanes/P-2026-11-29-1742/shots/`.

## Closure

One R-MT row in `docs/decisions.md` with the next free number, header shape of R-MT-40: the abstract syntax has one notation; the four retired ids map at open as above; the code of the retired notations stays, unreachable, until the deletion lane. In the log entry (`docs/log-inbox/multi-tab.md`) list the now unreachable code with file and line (the `er` branches of `ClassNode`, `EnumNode`, `UnifiedEdge`, the retired blocks of `_notations.scss`) as the debt of that later lane. Status flip (RC-17), `npm run check:docs`. The visual check is the chat's, after this lane (RC-23): do not wait for it. End with `Outcome: done`.

## HARD STOP

Stop with `Outcome: question` and one `Recommended:` line if a test or a probe of another front names a retired notation and would turn red, or if a file of the critical zone is needed.

## NON FARE

Do not delete or edit the code of the retired notations. Do not narrow `NotationMode` (Rule 11). No change to color schemes. No SCSS change.
