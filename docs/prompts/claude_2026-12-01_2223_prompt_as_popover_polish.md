# Syntax popover polish: no duplicate «Abstract syntax» heading, «Show members» readable, no long dashes in editor-v2 user strings

Prompt-ID: P-2026-12-01-2223
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-01 · lane as-polish · 8dc9dc9fd
Lane: full (labels, one layout rule, user strings; no critical zone)
Depends: P-2026-12-01-1225 (merged, 76696bfc4)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-01 22:12: «ok alle raccomandazioni» on questions 3 and 4 of the close-out)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-aspolish`, branch `as-polish`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-2223 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context

After R-MT-50 the syntax chip popover shows the section heading «Abstract syntax» directly above the option «Abstract syntax» (crop `~/.jjodel-lanes/P-2026-12-01-1225/crops/chip-popover.png`), and the «Show members» row is cut to «Sho…» (already so on 2026-11-29). The closure of P-2026-12-01-1225 counted about 30 long dashes (U+2014) in user-facing strings under `frontend/src/components/editor-v2/`, one being `ColorSchemeSelector.tsx:217`; the project's writing rules forbid them.

## COSA

1. In the syntax popover, a section with exactly one option shows no heading; sections with two or more keep theirs. Decide where the rule lives by reading the popover component; no new prop if a count of the options already exists at that point.
2. «Show members» reads in full in the popover at its current width: fix the layout of that row (label wrapping or the description column), not the popover width.
3. Replace the long dashes in user-visible strings (labels, titles, tooltips, empty states, toasts) under `components/editor-v2/` with a full stop, colon, comma or parentheses, as the sentence needs. Comments and code are out of scope. List every string changed in the log entry; update tests that compare those literals.

## COME

Grep first and save `docs/discovery/discovery_2026-12-01_as_popover_polish.md` (the popover component, the row with «Show members», the list of strings with path and line), committed on its own. Probes: `as-notation-probe.ts`, `as-pick-probe.ts`, `as-custom-probe.ts`, `as-clean-probe.ts` (free port in 3180-3189) must pass; adjust a probe only where it asserts a changed literal or the removed heading. Crops of the popover before and after, and of any tooltip changed that a probe can read from the DOM, into `~/.jjodel-lanes/P-2026-12-01-2223/crops/`. Gates: typecheck, `typecheck:scripts`, build, vitest of `components/editor-v2/`, `check:scripts`, `check:addonly`.

## Closure

Log entry in `docs/log-inbox/multi-tab.md`, the Status flip, one R-MT row with the next free number and the header shape of R-MT-50, extending R-MT-50: a single-option section of the syntax popover has no heading. `npm run check:docs`, `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if a changed string is persisted or matched by another front's product code, or more than twelve source files would change (tests and probes excluded).

## NON FARE

No change to ids, types, the opening maps, colors or node styles. No refactor next to an edit. No long dash in any new string.
