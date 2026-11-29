# View › Show members, and its entry in the syntax chip

Prompt-ID: P-2026-11-29-1741
Chat: C-2026-11-29-1405
Status: eseguito 2026-11-29 · lane as-notation · 4c9e649bc · verifica visiva passata 2026-11-29
Lane: full (Phase 2 of the discovery P-2026-11-29-1405; menu and chip of the canvas, no critical zone)
Depends: P-2026-11-29-1740
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (Alfonso, 2026-11-29 17:33: «ok alle raccomandazioni in /lane auto»)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-asnotation`, branch `as-notation`, second lane of a chain started by `lane-run`; the first lane's commits are on the branch. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1741 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

Ratified: `docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md`, point 7. The previous lane (P-2026-11-29-1740) added the per-tab pref `showMembers` and published it in `CanvasViewState` and `CanvasViewActions`. The discovery report, section 7, names the View menu site (`Navbar.tsx`, around lines 1650-1661) and the chip.

## COSA

Give the user the toggle. One definition in `canvasViewChoices.ts`, rendered by the two places that already render `syntaxChoices` and `colorChoices`.

1. `canvasViewChoices.ts`: a function returning the one entry «Show members» (desc «Attributes, operations and literals»), checked when members are shown, running `setShowMembers(!showMembers)`. On a tab that shows a viewpoint it is disabled, with a title built like `COLORS_DISABLED_TITLE`.
2. View menu (`Navbar.tsx`): the entry sits with Syntax and Colors, acts on the active group, and is disabled with «No diagram is active» as they are.
3. Syntax chip popover: the same entry below the abstract syntax notations, separated by a hairline. Find the component that renders the popover with a search; if it is not one of the files above, it is the fourth file of this lane.
4. Probe `frontend/scripts/probe/as-notation-probe.ts` (new, Playwright, modelled on the fallback probe described in the discovery report section 4.2; a free port in 3150-3159): a metamodel with at least one class with attributes and one enumeration; assert that with the toggle off no class or enum node shows body rows and with it on they return; that two groups keep different values; that a reload keeps each; that the entry is disabled on a viewpoint tab. Write its JSON result and two crops (toggle on, toggle off) under `~/.jjodel-lanes/P-2026-11-29-1741/shots/`.

Tests first in `canvasViewChoices.test.ts`. Then the gates, then the probe.

## Closure

One R-MT row in `docs/decisions.md` with the next free number, header shape of R-MT-40: the toggle is «Show members» in View and in the chip, per tab, disabled on viewpoints. Log entry in `docs/log-inbox/multi-tab.md` with the probe counts, Status flip (RC-17), `npm run check:docs`. The visual check is the chat's, at the end of the chain (RC-23), from the probe result and the crops: do not wait for it. End with `Outcome: done`.

## HARD STOP

Stop with `Outcome: question` and one `Recommended:` line if a file of the critical zone is needed, or more than five source files.

## NON FARE

No change to `NOTATION_OPTIONS` or to what Compact does: both belong to the next lane. No SCSS beyond what the entry needs to look like its neighbours. No new dependency.
