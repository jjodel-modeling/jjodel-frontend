# Memo: abstract syntax theme, ratified direction (2026-11-29)

Chat C-2026-11-29-1405. Discovery: `docs/discovery/discovery_2026-11-29_abstract_syntax_theme_axes.md` (P-2026-11-29-1405, merged `c8d171d80`). Alfonso, 2026-11-29 17:33: «ok alle raccomandazioni in /lane auto», on the seven questions of the report's section 0 and on the two points the chat added. Earlier the same day, in chat: the two axes (13:40), ER removed (13:58), one notation with Compact as a toggle (14:00).

## Ratified

1. The abstract syntax has one notation, Structured (`uml`). `er` and `simplified` are retired; `wireframe` is retired as a notation and its look returns as a node style; `compact` becomes a per-tab View toggle.
2. The look has two independent axes, a node style and a color set; the default is one pair. The kind of a node (concrete, abstract, enumeration) is encoded by the style through shape and lightness, never by hue alone.
3. Ramp roles: three (primary, neutral, enum accent). No fourth role: packages take neutral, objects primary.
4. Edge ink is neutral and owned by the style, lighter for generalizations. It does not follow the color set.
5. Print becomes the pair outlined style plus neutral set. High Contrast stays, as a color set.
6. The five curated palettes (Sapphire to Crimson) go in the last lane of the series; stored ids fall back to Default.
7. The toggle hides the whole body of a node (attributes, operations, literals), as Compact does today. Label: «Show members».
8. Ramps live in `styles/tokens/` (Rule 28); the style-to-variable maps live beside `_themes.scss` in `components/editor-v2/`.
9. Retired code stays unreachable for now and is deleted in the last lane, after Alfonso's visual GO on the new default. The exported unions `NotationMode` and `ColorScheme` are not narrowed before that lane.
10. Order: the toggle lands before Compact leaves the menu.

## Still open (Alfonso)

- The default pair (node style, color set). The chat leans to the solid style; a 3x3 mockup is offered.
- A dedicated front. Until then the lanes run under `multi-tab` and their rows are R-MT.
- Where role labels and multiplicities sit along an edge: a separate lane.

## First series (this memo)

Chain on branch `as-notation`: P-2026-11-29-1740 (the pref and the nodes, no UI), P-2026-11-29-1741 (View › Show members and the chip), P-2026-11-29-1742 (one notation, retired ids mapped at open). Each lane writes its own R-MT rows at closure. The chat checks the chain's probe and crops (RC-23) before the merge.
