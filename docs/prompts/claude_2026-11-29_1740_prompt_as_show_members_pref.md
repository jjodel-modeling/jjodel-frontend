# Per-tab view pref for the members of abstract syntax nodes (state, persistence, nodes; no UI)

Prompt-ID: P-2026-11-29-1740
Chat: C-2026-11-29-1405
Status: eseguito 2026-11-29 · lane as-notation · 2b16a75b3
Lane: full (Phase 2 of the discovery P-2026-11-29-1405; more than three files, exported types gain optional members; no critical zone)
Depends: P-2026-11-29-1405 (merged, c8d171d80)
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (Alfonso, 2026-11-29 17:33: «ok alle raccomandazioni in /lane auto»)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-asnotation`, branch `as-notation`, first lane of a chain started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1740 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

Ratified: `docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md`, points 1, 7 and 10. Measured: the discovery report, section 7 (file and line of every site named below) and section 4.1.

## COSA

Add a third per-tab view pref beside `notation` and `colorScheme`, following exactly the path of R-MT-40: `showMembers`, a boolean, default `true`. When it is `false` the abstract syntax nodes hide their whole body (attributes, operations, enum literals), as the `compact` notation does today. This lane adds no menu entry and changes nothing a user can see.

1. `groupPersistence.ts`: `TabViewPref` gains `'showMembers'`; `SavedGroupTab` and the prefs record gain an optional `showMembers?: boolean`; the record validator accepts only a boolean there; a global last-used key `editor-v2-show-members`; reading order tab value, then the global key, then `true`; a closed tab is cleared like the other two.
2. `DockManager.tsx`: seed it where notation and colors are seeded (around lines 401-402).
3. `EditorV2.tsx`: state seeded and noted as for notation (around lines 1186-1221), exposed on the editor context, and published in `CanvasViewState` (`showMembers`) and `CanvasViewActions` (`setShowMembers`), both added to `canvasViewChoices.ts` as new members. No list, no menu entry.
4. `ClassNode.tsx` (around line 446) and `EnumNode.tsx` (around line 150): `showBody` is true only when `showMembers` is true and the notation is not `compact`.

Tests first, in `groupPersistence.test.ts` and beside it: round trip of the third pref, a non-boolean rejected, the reading order, the clearing on close. Then the baseline gates of the template (typecheck, vitest on the touched folders, build).

## Closure

One R-MT row in `docs/decisions.md` with the next free number, in the exact header shape of R-MT-40 (no nested parentheses), citing the memo: members shown or hidden is a per-tab view pref, default shown, whole body. Log entry in `docs/log-inbox/multi-tab.md`, Status flip (RC-17), `npm run check:docs`. No visual check is due: nothing visible changes. End with `Outcome: done`.

## HARD STOP

Stop with `Outcome: question` and one `Recommended:` line if the change needs a file of the critical zone (CLAUDE.md section 3.1), or would change or remove an existing member of an exported type.

## NON FARE

No UI. No change to `NOTATION_OPTIONS`, to any scheme, to SCSS. Do not narrow `NotationMode`. Touch no file outside the six named and their tests.
