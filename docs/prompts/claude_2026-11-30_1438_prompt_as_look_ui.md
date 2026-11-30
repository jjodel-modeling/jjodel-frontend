# Style and color set selectors: View › Style, the sets in View › Colors and in the colors chip, three old schemes mapped at open

Prompt-ID: P-2026-11-30-1438
Chat: C-2026-11-29-1405
Status: eseguito 2026-11-30 · lane as-pick · 540411faf · verifica visiva passata 2026-11-30
Lane: full (Phase 2 of the discovery P-2026-11-29-1405, second half of lane 5 of its slicing; menus and chip of the canvas change; no critical zone)
Depends: P-2026-11-30-1343 (merged, 4a6a6c2f5)
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (Alfonso, 2026-11-30 13:23: «go e procedi in /lane auto»)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-aspick`, branch `as-pick`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1438 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

Ratified: `docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md`, points 2, 5 and 6. On the trunk: R-MT-44 (three node styles, three color sets, root classes only when the color scheme is `default`), R-MT-45 (the pair is a per-tab view pref; `openingAbstractSyntaxLook`, `nodeStyle`, `colorSet`, `setNodeStyle`, `setColorSet` in the published canvas view). The models to copy: R-MT-42 (P-2026-11-29-1741: one definition in `canvasViewChoices.ts` rendered by the View menu and by a chip popover, a second section under a hairline, the disabled rule on a viewpoint tab) and R-MT-43 (P-2026-11-29-1742: retired ids mapped when a canvas opens, `openingNotationView`).

## COSA

Give the user the two choices, and fold three old schemes into them.

1. `canvasViewChoices.ts`, one definition per axis.
   - Styles: `bar` «Accent bar» («White node, colored top bar»), `ink` «Ink» («Outline only, no fills»), `solid` «Solid» («Filled header»). Sets: `blue` «Blue», `slate` «Slate», `high-contrast` «High contrast». Bootstrap Icons only, picked like the neighbours.
   - `styleChoices(view)`: the three styles; one is checked when the color scheme is `default` and it is the tab's style; picking one runs `setNodeStyle`. Disabled on a tab that shows a viewpoint, with a title built like `COLORS_DISABLED_TITLE`. Disabled while a palette is active (one of the five curated palettes or a custom one), with the title «This palette has its own node look. Choose Blue, Slate or High contrast to pick a style».
   - `colorChoices(view)`: the three sets first; a set is checked when the color scheme is `default` and it is the tab's set; picking one sets the color scheme to `default` and runs `setColorSet`. Then the five curated palettes and «Your palettes», as today. The entries Default, Monochrome, High Contrast and Print leave the list.
   - Mapping at open, in the shape of `openingNotationView`: a stored color scheme `monochrome` opens as `default` with the set `slate`; `high-contrast` opens as `default` with the set `high-contrast`; `print` opens as `default` with the style `ink` and the set `slate`. A tab that stores its own `nodeStyle` or `colorSet` keeps it for that axis. This holds for the tab's value and for the global key `editor-v2-color-scheme`: the tab record is rewritten to the mapped values at mount, the global key is mapped on every read and never rewritten.
2. `EditorV2.tsx`: seeds the color scheme and the pair from that one read.
3. View menu (`Navbar.tsx`): a «Style» submenu beside «Colors», acting on the active group, disabled with «No diagram is active» as its neighbours are.
4. The colors chip of the canvas bar: its popover shows a «Style» section with the three styles above the colors, separated by a hairline. Find the component with a search; `components/ColorSchemeSelector.tsx` exports `MAIN_OPTIONS` and `PALETTE_OPTIONS` and is in scope. The chip's label is the set's name when the scheme is `default`, the palette's name otherwise.
5. Probe `frontend/scripts/probe/as-pick-probe.ts` (new, Playwright, by mouse, a free port in 3170-3179), on a metamodel with a class, an abstract class and an enumeration. Assert: each style picked from View › Style and from the chip puts its `nodestyle-<id>` on the canvas root; each set puts its `colorset-<id>`; two groups keep different pairs and a reload keeps each; a stored `monochrome`, `high-contrast` and `print` open as mapped above; with Sapphire active the root carries neither class and the three styles are disabled with the title above; on a viewpoint tab styles and colors are disabled; the four retired entries are not listed; 0 page errors, 0 console errors. Save under `~/.jjodel-lanes/P-2026-11-30-1438/shots/` the JSON and three crops: `view-style-menu.png`, `view-colors-menu.png`, `chip-popover.png`.

Tests first in `canvasViewChoices.test.ts` (choices, checked and disabled states, the mapping). Then the gates of the template (typecheck, build, vitest of the touched folders, `check:scripts`), then the probe. If a full vitest run shows a failure in a file this lane does not touch, rerun that file alone once before treating it as a regression.

## Closure

Do not commit the closure: the menus and the chip change, so the visual check is Alfonso's. After the code and probe commits, write (uncommitted, RC-17) the log entry in `docs/log-inbox/multi-tab.md`, the Status flip, and one R-MT row in `docs/decisions.md` with the next free number, header shape of R-MT-45 with `verified: probe`: Style and Colors are chosen per tab from View and from the colors chip; Default, Monochrome, High Contrast and Print are no longer listed and open as a pair; a palette disables Style. No parenthesis inside the header parentheses. Run `npm run check:docs`. Stop with `Outcome: hard-stop`.

## HARD STOP

Stop with `Outcome: question` and one `Recommended:` line if: a file of the critical zone is needed; more than five source files are needed; the chip popover cannot show two sections without a new component; or the mapping cannot be done without narrowing `ColorScheme`.

## NON FARE

No deletion: the SCSS blocks of the old schemes in `_color-schemes.scss` and the code that serves them stay, unreachable for the four retired entries, until the deletion lane. No change to how custom palettes are derived or stored. No rename of «Structured». No SCSS beyond what the new entries need to look like their neighbours. No em dash in any new string. Do not narrow `ColorScheme` or `NotationMode`. No new dependency.
