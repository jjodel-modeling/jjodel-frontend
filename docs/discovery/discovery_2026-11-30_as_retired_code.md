# Discovery: the retired notations, schemes and palettes of the abstract syntax (P-2026-11-30-2205)

Chat C-2026-11-30-1742, worktree `as-clean`, base `aa2917edd`. Read-only phase of the deletion lane of memo
`docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md` point 9. Paths are relative to
`frontend/src/components/editor-v2/` unless they start with `frontend/`. Line ranges are on `aa2917edd`.

## 0. Answer in brief

At runtime a canvas always holds `notation === 'uml'` and `colorScheme === 'default'`, so every branch, class and
SCSS block keyed on another notation or scheme is unreachable. Nine source files lose code, one source file and one
test file go whole; no candidate is reached from outside `editor-v2/` (no concrete syntax, viewpoint, IR or instance
canvas, book script). Two probes of this front name retired values: `as-style-probe.ts` (already stale since
R-MT-47) and `as-pick-probe.ts` (a local copy of a string); neither imports deleted code. The opening maps, the unions
`NotationMode` and `ColorScheme`, `VALID_SCHEMES` and the `scheme-` class branch on the root stay.

## 1. Why the two values are fixed

- **Notation.** The only provider of `EditorContext` is `EditorV2.tsx:5280` (`grep EditorContext.Provider` under
  `frontend/src`: `contexts/EditorContext.tsx`, `EditorV2.tsx`, a test, and `useIRContainment.ts:91`, a comment). Its
  `notation` is seeded by `openingNotationView` (`canvasViewChoices.ts:47-52`), which returns `notation: 'uml'`
  whatever is stored, and written only by `chooseNotation` (`EditorV2.tsx:1197`), called through `setNotation` from
  `syntaxChoices` with the ids of `NOTATION_OPTIONS` (`canvasViewChoices.ts:25-27`: `uml` only) and from
  `Toolbar.tsx:553`, which forwards the same action. `setNotation` in `sim/DeriveViewpointDialog.tsx:211,273` and
  `viewpoint/authoring/SymbolCatalogPicker.tsx:146,215` is local state of another notation concept (derived
  viewpoints, symbol catalog). The readers of `editorContext.notation` are `nodes/ClassNode.tsx:442`,
  `nodes/EnumNode.tsx:148` and `edges/UnifiedEdge.tsx:201`; each defaults to `'uml'` without a provider.
- **Color scheme.** `openingColorView` (`canvasViewChoices.ts:94-114`) returns `default` for a custom or retired
  stored id and the stored id otherwise; `VALID_SCHEMES` (`EditorV2.tsx:1221`) minus the retired keys is `default`
  alone. The writers (`grep chooseColorScheme\(|setColorScheme\(|onColorSchemeChange`): `EditorV2.tsx:1253` (the
  setter itself), `:1260` with `'default'`, `colorChoices` (`canvasViewChoices.ts:326,333`) with `'default'`,
  `ColorSchemeSelector.tsx:228` with `'default'`, and `ColorSchemeSelector.tsx:222`, inside `handleSelect`, which has
  no caller (below). So the root class `scheme-<id>` (`EditorV2.tsx:5570`) is never emitted.

## 2. Deletion candidates

| # | Path, lines | What | Evidence nothing reachable uses it |
|---|---|---|---|
| 1 | `_color-schemes.scss:10-270` | `.editor-v2.scheme-monochrome`, the five curated palettes, `scheme-high-contrast`, `scheme-print` | the class `scheme-<id>` is never on the root (§1); `grep scheme-` over `frontend/src` and `frontend/scripts` outside this file finds the root template, the `.scheme-selector` widget, comments, `customPaletteStore.test.ts` asserting its absence, and `as-style-probe.ts` (§4) |
| 2 | `_notations.scss:10-106` | `.editor-v2.notation-simplified`, `-compact`, `-wireframe`, `-er` (with `.mm-node__body--er`, `.mm-node__er-attrs`, `.edge-label__isa`) | the root carries `notation-uml` only (§1); `grep -E "notation-(er\|simplified\|wireframe\|compact)"` finds only this file and `UnifiedEdge.tsx` comments |
| 3 | `EditorV2.scss:4776-4781` | `--hl-*` overrides under `.editor-v2.scheme-high-contrast` and `.scheme-print` | as 1 |
| 4 | `nodes/ClassNode.tsx:442, 447 (the clause && notation !== 'compact'), 740-747, 748 (the clause && notation !== 'er')` | the ER body and the compact clause | `notation` is `uml` (§1) |
| 5 | `nodes/EnumNode.tsx:148, 151 (the compact clause), 190-197, 199 (the er clause)` | the same in the enum node | as 4 |
| 6 | `edges/UnifiedEdge.tsx:204` and every `isERNotation` branch (`:865` defs guard, `:914` marker, `:952-965` trunk ISA label, `:1023`, `:1057` comment clause, `:1066`, `:1069` term, `:1119` guard, `:1431-1443` ISA label), `:763-771` (`midPoint`, read only by the ISA label at `:1437`), `:813` (the clause `\|\| notation === 'wireframe'`) | the ER and wireframe edge variants | as 4; `grep midPoint` finds `:764` and `:1437` only |
| 7 | `components/ColorSchemeSelector.tsx:29-40` (`SchemeOption`, `PaletteOption`), `:42-48` `MAIN_OPTIONS`, `:50-58` `PALETTE_OPTIONS`, `:60-64` `ALL_OPTIONS`, the `PALETTE_OPTIONS` clause of `isPaletteActive` `:104`, `:220-225` `handleSelect`, `:254-257` `topOptions`/`bottomOptions` | the old scheme and palette lists of the editor | `grep -E "MAIN_OPTIONS\|PALETTE_OPTIONS\|ALL_OPTIONS\|topOptions\|bottomOptions"` over `frontend/src` and `frontend/scripts`: this file and comments only; `handleSelect` has no reader in the file (its own TODO, P-2026-11-30-1750) |
| 8 | `utils/derivePalette.ts:4-11` (header lines on the derivation of the scheme vars), `:45` `hsl`, `:61-122` `derivePaletteVars`, `derivePaletteSwatches` | the seed to scheme-vars derivation | `grep derivePaletteVars\|derivePaletteSwatches\|DerivedPaletteVars`: `useCustomPaletteStyleSheet.ts` (row 9), `derivePaletteLight.test.ts` (row 10), comments; `hsl` is called only by the two functions |
| 9 | `hooks/useCustomPaletteStyleSheet.ts`, whole file (63 lines) | the old writer of `.editor-v2.scheme-custom-<id>` | `grep useCustomPaletteStyleSheet`: the file itself and the comment in `derivePaletteLight.test.ts`; no import |
| 10 | `utils/__tests__/derivePaletteLight.test.ts`, whole file (52 lines) | test whose only subject is `derivePaletteVars` | imports only `derivePaletteVars` |
| 11 | `canvasViewChoices.ts:291-295` `STYLE_PALETTE_TITLE`; the sentence on `PALETTE_OPTIONS` in the comment `:316-317` | the title of a disabled state that no longer exists | `grep STYLE_PALETTE_TITLE`: this file, `__tests__/canvasViewChoices.test.ts:34,278-279`, and a local string constant in `frontend/scripts/probe/as-pick-probe.ts:50` (no import) |

Searched the whole of `frontend/src` and `frontend/scripts` with `command grep -rn` (BSD grep, not the ugrep wrapper);
positive control: the same search for `editor-v2-color-scheme|Monochrome` over `frontend/scripts` returns
`as-style-probe.ts` and `as-pick-probe.ts`, exit 0. Labels searched as substrings too: `Simplified`, `Wireframe`,
`Monochrome`, `Sapphire`, `'ER'`, `High Contrast`: no hit outside `editor-v2/` that names these retired entries
(`Simplified` in `Navbar.tsx`, `BottomBar.tsx`, `DocumentationSection.tsx`, `defaultViewTemplate.ts`, `validate.ts`
is other prose); `crimson` in `nodes/valueRenderer.ts:49` and `common/libraries/jscss.js` is a CSS color name;
`compact` elsewhere is the form theme, the rail density, the provider selector and the catalog view.

## 3. Kept, and why

- **Opening maps**: `RETIRED_NOTATIONS`, `isRetiredNotation`, `openingNotationView`, `RETIRED_COLOR_SCHEMES`,
  `openingColorView` (`canvasViewChoices.ts:29-114`), with the ids they accept: stored values must still map.
- **`VALID_SCHEMES`** (`EditorV2.tsx:1221`): the input filter of `openingColorView`; dropping a retired id from it
  would make a stored one count as unknown, a different path.
- **The root class branch** `colorScheme !== 'default' ? ' scheme-' + colorScheme : ''` (`EditorV2.tsx:5570`): dead
  once §1 holds, but removing it means narrowing what `colorScheme` may be; it goes with the union narrowing (ticket).
  With rows 1 and 3 gone the class, were it ever emitted, would style nothing.
- **Unions** `NotationMode` and `ColorScheme` (`types.ts`) and `CanvasViewState`: not narrowed (Rule 11, prompt).
- **The `default` scheme path**, the three color sets, the three node styles, the `uml` notation and «Show members»,
  `customPaletteStore.ts`, the ramp half of `derivePalette.ts` (`hexToHsl`, `clamp`, `wrap`, `hslToHex`,
  `relativeLuminance`, `contrastRatio`, `deriveColorSetRamps`, `deriveColorSetSwatches`).
- **`DerivedPaletteVars`** (`derivePalette.ts:49-59`): an exported interface, so its removal is a hard stop of the
  prompt; left in place with a TODO, no importer, deleted with the union narrowing (ticket).
- **`hsla`** (`derivePalette.ts:47`): dead since D-UI-15, its own TODO, not a retired-scheme item.
- **The `.scheme-selector` and `.notation-selector` widget SCSS** (`_color-schemes.scss:271-701`,
  `_notations.scss:107-199`): live, the palette editor and the views menu of `Toolbar.tsx:1129-1160`.
- **Reserved names of the rename check**: `BUILTIN_NAMES` (`ColorSchemeSelector.tsx:67`) is built from the names of
  `MAIN_OPTIONS` and `PALETTE_OPTIONS`, and `isRenameValid` refuses them. Deleting the arrays must not change that, so
  the same nine lower-cased names are kept as a literal list. Whether a custom palette may now be called «Sapphire»
  is a behaviour question for a later lane.
- **`Toolbar.tsx` notation dropdown leftovers** (`notationOpen`, `handleSelect`, `:324-326`, `:930-949`): dead since
  P-2026-11-20-2310, not tied to a retired notation; another cleanup.
- **The `ALL_OPTIONS` fallback**: `current` keeps `{ name: 'Default', icon: 'bi-palette' }`, which is what
  `ALL_OPTIONS.get('default')` returned, the only scheme a canvas holds.

## 4. Probes and tests that name retired values

- `frontend/scripts/probe/as-style-probe.ts:326-364`: reloads with `monochrome` and asserts the root carries
  `scheme-monochrome`. Already false on the trunk since R-MT-47 maps `monochrome` at open; it is the probe of the
  closed lane P-2026-11-30-1205, not rerun by this lane, not edited.
- `frontend/scripts/probe/as-pick-probe.ts:50,309`: its own copy of the old title; rerun as the prompt asks, the result
  compared with the trunk.
- `__tests__/canvasViewChoices.test.ts:34,278-279`: two expectations on `STYLE_PALETTE_TITLE`, removed with it; the
  rest of that test (style live with a custom set) stays.
- `__tests__/canvasViewChoices.test.ts`, `__tests__/abstractSyntaxLook.test.ts`, `abstract/tabs/__tests__/groupPersistence.test.ts`:
  name retired ids as stored input of the opening maps; kept.

## 5. Count

Source files changed: 9 (`_color-schemes.scss`, `_notations.scss`, `EditorV2.scss`, `canvasViewChoices.ts`,
`components/ColorSchemeSelector.tsx`, `utils/derivePalette.ts`, `nodes/ClassNode.tsx`, `nodes/EnumNode.tsx`,
`edges/UnifiedEdge.tsx`), under the cap of twelve. Deleted: `hooks/useCustomPaletteStyleSheet.ts`,
`utils/__tests__/derivePaletteLight.test.ts`. Test edited: `__tests__/canvasViewChoices.test.ts`. No critical-zone
file; no exported interface changes besides the deleted arrays (`MAIN_OPTIONS`, `PALETTE_OPTIONS`) and the deleted
exports `derivePaletteVars`, `derivePaletteSwatches`, `useCustomPaletteStyleSheet`,
`STYLE_PALETTE_TITLE`, none of which has an importer outside the deleted files and the edited test. The one exported interface
in the set, `DerivedPaletteVars`, stays (§3).
