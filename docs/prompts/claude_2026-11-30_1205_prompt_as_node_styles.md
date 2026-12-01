# Node styles and color sets of the abstract syntax: ramps as tokens, three styles, default pair Accent bar plus Blue

Prompt-ID: P-2026-11-30-1205
Chat: C-2026-11-29-1405
Status: eseguito 2026-11-30 · lane as-style · 631ee93b8 · GO visivo di Alfonso 2026-11-30 13:23
Lane: full (Phase 2 of the discovery P-2026-11-29-1405, lane 4 of its slicing; SCSS of the canvas and the default look change; no critical zone)
Depends: P-2026-11-29-1742 (merged, d7a58fca4)
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (Alfonso, 2026-11-30 12:00: «si la mia scelta è B»)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-asstyle`, branch `as-style`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1205 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

Ratified: `docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md`, points 2, 3, 5 and 8. Alfonso chose the default pair on 2026-11-30: node style Accent bar, color set Blue. Measured: the discovery report `docs/discovery/discovery_2026-11-29_abstract_syntax_theme_axes.md`, sections 2 (mechanism, variables, who reads them, values of today's default), 6 (IR bleed) and 8 (Option A). The accent bar already exists as a structural pattern in `EditorV2.scss` around line 4596 (`header-variant-b`).

## COSA

Give the abstract syntax nodes (class, abstract class, enumeration; packages and objects where the abstract syntax draws them) a look made of two independent parts, each a class on the canvas root: `nodestyle-<id>` and `colorset-<id>`. A color set only declares ramps. A style only maps ramp steps onto the variables and rules the nodes already read, plus the structure it needs. No selector UI in this lane.

1. Ramps, in a new partial under `frontend/src/styles/tokens/` (Rule 28). Roles: primary, accent (enumerations), neutral (shared by every set, the slate scale already in the tokens). Steps 50 to 900. Variables `--as-primary-<step>`, `--as-accent-<step>` declared on `.editor-v2.colorset-<id>`.
   - `blue` (default). Primary: 50 #f2f6fb, 100 #e4edf7, 200 #cddcec, 300 #a9c1dc, 400 #7ba3cc, 500 #5588bb, 600 #3d6fa8, 700 #2f5887, 800 #264769, 900 #1c3550. Accent: 50 #fef8ec, 100 #fcefd9, 200 #f9dfb0, 300 #f5c97a, 400 #eba63a, 500 #e08a12, 600 #d97706, 700 #b45309, 800 #92400e, 900 #6f3210.
   - `slate`. Primary: the slate scale itself. Accent: 50 #f5f3fb, 100 #ebe7f7, 200 #d8d0ee, 300 #b9a9df, 400 #9684cb, 500 #7a67b8, 600 #6d5bb0, 700 #5b4b9a, 800 #473a7a, 900 #352b5b.
   - `high-contrast`. Primary: 50 #ffffff, 100 #f1f5f9, 200 #e2e8f0, 300 #94a3b8, 400 #64748b, 500 #334155, 600 #1e293b, 700 #0f172a, 800 #0b1120, 900 #000000. Accent: the same values.
2. Styles, in a new partial beside `_themes.scss` in `components/editor-v2/`. Scope every rule to the abstract syntax nodes, never to the canvas root variables that the viewpoint (IR) nodes read (`--node-bg`, `--border-default`, `--canvas-bg`, `--node-shadow`).
   - `bar` (default). Node: white body, 1px border neutral-300 at about 80% (#cfd8e3), radius 4px, shadow 0 1px 2px rgba(15,23,42,0.07). A 4px bar on top of the header. Concrete class: bar primary-600, header fill primary-100, name neutral-900 weight 600. Abstract class: bar primary-300, header fill white, name italic neutral-700 weight 500. Enumeration: bar accent-600, header fill accent-100, name neutral-900 weight 600, header icon accent-700. Hairline neutral-200 between header and body.
   - `ink`. Node: white, 1px border #b6c2d1, radius 4px, same light shadow, no header fill. Concrete: name neutral-900 weight 600. Abstract: border 1px dashed neutral-400, name italic neutral-600 weight 500. Enumeration: as concrete, header icon on a neutral-200 square. Hairline neutral-200 under the header.
   - `solid`. Concrete: header fill primary-700, name white weight 500, no border, white body. Abstract: white header and body, 1.5px outline primary-700, name italic primary-700. Enumeration: header fill accent-700, name white, icon white.
   - In all three: a node with no members shows its header only, without the empty body strip. Attribute name and type colors stay as today.
3. Wiring in `EditorV2.tsx` and `types.ts`: types `NodeStyle` (`bar`, `ink`, `solid`) and `ColorSet` (`blue`, `slate`, `high-contrast`), added beside the existing unions, which do not change. When the color scheme is `default`, the root carries `nodestyle-bar colorset-blue`. Two global keys, read at mount and validated, override the pair until the selector lane exists: `localStorage['editor-v2-node-style']` and `['editor-v2-color-set']`; an unknown value falls back to the default. When any other scheme is active (Monochrome, the five palettes, High Contrast, Print, a custom palette) the root carries neither class and the canvas renders exactly as today.
4. Probe `frontend/scripts/probe/as-style-probe.ts` (Playwright, a free port in 3160-3169), on a metamodel with a concrete class with attributes, one without, an abstract class and an enumeration. Before any change, record on this branch the baseline of: the header fill of one node under `scheme-monochrome`, and the computed fill and border of one viewpoint (IR) node. Then assert: the default pair resolves to the values above (bar color and height, header fill, name color and weight, border, radius); for each of the nine pairs, name on header contrast at least 4.5 to 1, and concrete, abstract and enumeration differ by shape or by at least 12 points of L* on bar or header; the Monochrome and IR baselines are unchanged; a member-less class has no body strip; an unknown stored style or set renders the default; 0 page errors, 0 console errors. Write the JSON and two images under `~/.jjodel-lanes/P-2026-11-30-1205/shots/`: `default.png` (the metamodel in bar plus blue, about 1200 px wide) and `pairs.png` (the nine pairs in a 3 by 3 grid, each cell labelled).

Tests first for the pure TypeScript (validation of the two keys). Then the gates of the template, then the probe.

## Closure

Do not commit the closure: the look of the default changes, so the visual check is Alfonso's. After the code and probe commits, write (uncommitted, RC-17) the log entry in `docs/log-inbox/multi-tab.md`, the Status flip, and one R-MT row in `docs/decisions.md` with the next free number: the default pair is Accent bar plus Blue, chosen by Alfonso on 2026-11-30; three styles, three sets; old schemes untouched until the selector lane. Register rules for the row header: copy the shape of R-MT-42; `evidence` is measured, read or inferred; `verified` is agent, none or probe; `reversible` is branch, trunk or persisted; no parenthesis inside the header parentheses. Run `npm run check:docs`. Stop with `Outcome: hard-stop`.

## HARD STOP

Stop with `Outcome: question` and one `Recommended:` line if: a file of the critical zone is needed; a style cannot be scoped without redefining a root variable the IR nodes read; more than six source files are needed; or the header-only rule for member-less nodes needs a change in node components rather than SCSS.

## NON FARE

No selector, no menu entry, no per-tab pref: the next lane. No change to `_color-schemes.scss`, to `ColorSchemeSelector.tsx`, to custom palettes. No change to edges, markers or edge labels: a separate lane. Do not narrow `ColorScheme` or `NotationMode`. No new dependency.
