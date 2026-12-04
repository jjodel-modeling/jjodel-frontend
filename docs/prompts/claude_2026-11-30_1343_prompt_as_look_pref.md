# Node style and color set as per-tab view prefs: record, opening value, published view, no UI

Prompt-ID: P-2026-11-30-1343
Chat: C-2026-11-29-1405
Status: eseguito 2026-11-30 · lane as-look · bf3fdfa3a
Lane: full (Phase 2 of the discovery P-2026-11-29-1405, first half of lane 5 of its slicing; no visible change; no critical zone)
Depends: P-2026-11-30-1205 (merged, 1d4e5fd18)
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (Alfonso, 2026-11-30 13:23: «go e procedi in /lane auto»)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-aslook`, branch `as-look`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1343 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

Ratified: `docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md`, point 2 (two axes, each tab its own pair). On the trunk: R-MT-44 (types `NodeStyle` and `ColorSet`, `readNodeStyle`, `readColorSet`, `abstractSyntaxLookClasses` in `frontend/src/components/editor-v2/types.ts`; `EditorV2.tsx` reads the two global keys `editor-v2-node-style` and `editor-v2-color-set` once at mount, around line 1240, with no setter). The model to copy is R-MT-41 (P-2026-11-29-1740): how `showMembers` became a per-tab pref in `frontend/src/components/abstract/tabs/groupPersistence.ts`, how `EditorV2.tsx` opens on it and writes it, and how it is published in `CanvasViewState` and `CanvasViewActions` (`canvasViewChoices.ts`).

## COSA

Make the pair a per-tab view pref, exactly as `notation`, `colorScheme` and `showMembers` are. Nothing visible changes: no menu entry sets the values yet.

1. `groupPersistence.ts`: each artifact tab of the record carries two optional strings, `nodeStyle` and `colorSet`, beside the three it has, with the same key, write, flush and cleanup. `TabViewPref`, `TabViewPrefs`, `GLOBAL_VIEW_PREF_KEYS` (the two keys above), the fields spread into a saved tab and the record validation (a non-string refuses the record) are extended. The exported names that exist do not change meaning.
2. `EditorV2.tsx`: the two states get setters. A canvas opens on its tab's value, else on the global key, else on the default; every read goes through `readNodeStyle` and `readColorSet`, so an unknown value is the default. A change writes the tab's pref and the global key, as a change of notation or colors does today. Two tabs of the same model keep different pairs; a reload keeps each.
3. `canvasViewChoices.ts`: `CanvasViewState` gains `nodeStyle` and `colorSet`, `CanvasViewActions` gains `setNodeStyle` and `setColorSet`, published with the rest of the view. If the editor context carries `showMembers`, it carries the pair the same way; otherwise leave the context alone.
4. Tests first: `groupPersistence.test.ts` (round trip of the two fields, an older record without them, a non-string refused) and the test file that covers the opening value of `showMembers`, extended to the pair (tab wins over global, global over default, unknown value is the default).

Then the gates of the template (typecheck, build, vitest of the touched folders, `check:scripts`). No probe: the look does not change; say so in the log entry.

## Closure

One R-MT row in `docs/decisions.md` with the next free number, header shape of R-MT-41 (decided by chat `C-2026-11-29-1405` on Alfonso's «go e procedi in /lane auto» 2026-11-30 13:23, ratified by delegation; `evidence` measured, read or inferred; `verified` agent, none or probe; `reversible` branch, trunk or persisted; no parenthesis inside the header parentheses): node style and color set are per-tab view prefs, default Accent bar plus Blue, opened as tab, then global key, then default; no entry sets them yet. Log entry in `docs/log-inbox/multi-tab.md`, Status flip (RC-17), `npm run check:docs`. Commit the closure. End with `Outcome: done`.

## HARD STOP

Stop with `Outcome: question` and one `Recommended:` line if a file of the critical zone is needed, if more than five source files are needed, or if the record validation cannot accept the two fields without changing how an older record is read.

## NON FARE

No menu entry, no chip, no change to `colorChoices`, `ColorSchemeSelector.tsx`, `Navbar.tsx` or any SCSS. No mapping of the old schemes (Monochrome, High Contrast, Print) onto the pair: the next lane. Do not narrow `ColorScheme` or `NotationMode`. No new dependency.
