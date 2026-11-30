# Prompt: discovery of the abstract syntax notations and color schemes, before reducing them to one notation with node style and color set

Prompt-ID: P-2026-11-29-1405
Chat: C-2026-11-29-1405
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (Alfonso, 2026-11-29 13:40 to 14:00: two dimensions for the theme, «ER puoi eliminarla», «sono d'accordo» on Compact as a toggle and on this discovery)
Front: multi-tab
Depends: none
Lane: discovery (read-only)
Status: eseguito 2026-11-29 · lane discovery · report docs/discovery/discovery_2026-11-29_abstract_syntax_theme_axes.md, a26aa49ed (section 0 in ae43e0560), measured on 78b9cafeb · log entry 5a52c7f6e in docs/log-inbox/multi-tab.md · hard-stop, seven questions for Alfonso in §0

Worktree: `/Users/alfonso/jjodel-w-astheme`, branch `as-theme`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-astheme` on `as-theme`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1405 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Change no tracked file except the report and its log entry; throwaway checks go under `/tmp`.

## Context (do not redo this analysis)

Alfonso reviewed the default look of the abstract syntax on a metamodel canvas and does not like any of the present color schemes. Direction agreed in chat, not yet written as decisions:

1. The abstract syntax keeps one notation, Structured (`uml`). `er` and `simplified` go away. `wireframe` is a look, not a notation, and is absorbed by the node style below. `compact` stops being a notation and becomes a View toggle (attributes shown or hidden).
2. The look has two independent axes: a node style (three candidates: neutral outlined nodes, a thin accent bar over a light tint, a solid dark header) and a color set. The default is one pair. The kind of a node (concrete, abstract, enumeration) is encoded by the style through shape and lightness, never by hue alone, so every pair also reads in grayscale. A color set is a tonal ramp per role, and each style picks fixed steps of it.
3. Alfonso believes no saved project uses a notation other than Structured. This is a belief, to be checked below.

Mockups of the three styles on one metamodel: https://claude.ai/artifact/VupHCeKmSbdK3DqPGWiNT9 (private to Alfonso; the report does not need it).

Known entry points, read on the trunk at `5b6027483`: `frontend/src/components/editor-v2/canvasViewChoices.ts` (`NOTATION_OPTIONS`, `syntaxChoices`, `colorChoices`), `frontend/src/components/editor-v2/types.ts` (`NotationMode`, `ColorScheme`, `CustomColorScheme`, `ActiveColorScheme`), `frontend/src/components/editor-v2/_color-schemes.scss` (701 lines: `scheme-monochrome`, `-sapphire`, `-amethyst`, `-jade`, `-terracotta`, `-crimson`, `-high-contrast`, `-print`), `frontend/src/components/editor-v2/components/ColorSchemeSelector.tsx` (`MAIN_OPTIONS`, `PALETTE_OPTIONS`, the palette editor), `frontend/src/components/editor-v2/EditorV2.tsx`, and the per-tab pair of R-MT-40 (`frontend/src/components/abstract/tabs/`).

## COSA

Answer with measurements, file and line for each claim. Every statement that something is absent carries a positive control in the same command.

1. **What each notation changes.** For each of the five `NotationMode` values: every place that branches on it (components, SCSS selectors, layout code), and what the user sees differently. State exactly how `simplified` and `compact` differ. Say whether `er` has node or edge code of its own, and how many lines exist only for `er`, `simplified` and `wireframe`.
2. **How a color scheme is applied.** The mechanism (class on `.editor-v2`, custom properties, anything else), the full list of variables a scheme sets, and which parts of nodes, edges, edge labels and the canvas background read them. List colors of the abstract syntax that are hard-coded and bypass the schemes. Give the values the default scheme resolves to for: concrete, abstract and enumeration headers, node body, attribute name and type text, edge stroke and width, generalization triangle, composition diamond, reference arrowhead, role label and multiplicity text.
3. **Custom palettes.** The shape of `CustomColorScheme`, where user palettes are stored, what the palette editor lets a user set, and how many variables a custom palette controls compared with a built-in scheme.
4. **Persistence and fallback.** Every place a notation id or a scheme id is stored: global localStorage keys, the per-tab pair, the project file, exports, anything server-side. For each, what happens when the stored id is unknown. Measure it once in a running dev build: store an unknown notation id and an unknown scheme id, reload, and report what renders and whether anything throws. Say whether a saved project file can carry either id.
5. **Who else names the ids.** Tests, probes, docs and scripts in this repo that name a notation id or a scheme id, with counts per id.
6. **Persisted views.** Whether the abstract syntax nodes are drawn from templates persisted in the project state, so that restyling a node needs the view version migration described in CLAUDE.md, or from code and SCSS only. Say which files of the critical zone (CLAUDE.md §3.1), if any, a restyle of node headers and edge strokes would touch.
7. **`compact` as a toggle.** Whether a per-canvas or per-node way to hide attribute compartments already exists apart from the `compact` notation, and where a View toggle would read and write its state so that it follows the per-tab rule of R-MT-40.
8. **Options.** At most three ways to introduce the two axes (node style, color set as tonal ramps) and to retire `er`, `simplified` and `wireframe`, with the files each touches, exported interfaces that change, what happens to user custom palettes and to `high-contrast` and `print`, and how a test or probe would prove each. Propose a slicing into lanes of at most three or four files each. End with a single `Recommended:`.

Out of scope: where role labels and multiplicities are placed along an edge. That is a separate lane.

## Discovery report (mandatory)

Save it as `docs/discovery/discovery_2026-11-29_abstract_syntax_theme_axes.md`: goal, files read with full paths, findings 1 to 8 with file and line, dependencies and risks, questions for Alfonso. Commit it alone, then this prompt's log entry in `docs/log-inbox/multi-tab.md` in a second commit. Then stop with `Outcome: hard-stop`.

## NON FARE

No code change, no SCSS change, no edit to any notation or scheme. No new dependency. Do not open or edit files of the critical zone. Do not write decisions in `docs/decisions.md`: the chat does that after Alfonso ratifies.

## RIFERIMENTI

`docs/decisions.md` rows R-MT-39 and R-MT-40 (notation folded into the per-tab syntax selector, per-tab notation and colors) and D-UI-15 (one light theme); `docs/prompts/claude_2026-11-20_2310_prompt_canvas_toolbar_rationalization.md` and its discovery report for the canvas bar; CLAUDE.md §3.1 and the section on persisted default views.
