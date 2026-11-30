# Custom palettes as color sets: ramps from the seed, one store for every canvas

Prompt-ID: P-2026-11-30-1750
Chat: C-2026-11-30-1742
Status: eseguito 2026-11-30 · lane as-custom · 1275b00c5 · verifica visiva passata 2026-11-30
Lane: full (lane 1 of the remaining series of the abstract syntax look; the colors of custom palettes change and the palette editor changes; no critical zone)
Depends: P-2026-11-30-1438 (merged, 2741bb7de, closure 61555fe21)
Request: https://claude.ai/code/session_01DQt9R5d3rTWL5FhEJqxrVn (Alfonso, 2026-11-30 17:46: «ok alla raccomandazione», accent hue opposite to the seed)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-ascustom`, branch `as-custom`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1750 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

Ratified: `docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md`, points 2 and 3. On the trunk: R-MT-44 (a color set declares ramps `--as-primary-<step>`, `--as-accent-<step>`, `--as-neutral-<step>`, steps 50 to 900, on `.editor-v2.colorset-<id>`, in `styles/tokens/_as-ramps.scss`; a node style maps steps onto node variables in `components/editor-v2/_node-styles.scss`), R-MT-45 (the pair is a per-tab view pref, `openingAbstractSyntaxLook`), R-MT-47 (View › Colors and the palette editor list Blue, Slate, High contrast, then «Your palettes»; Style is disabled while a custom palette is active; `openingColorView` maps retired schemes at open).

What the chat found in the code, to fix here:

- A custom palette is a color scheme `custom-<uuid>`: `useCustomPaletteStyleSheet.ts` emits `.editor-v2.scheme-custom-<uuid>.theme-light` blocks from `derivePaletteVars` (`utils/derivePalette.ts`) that write the old node variables directly. With such a scheme `abstractSyntaxLookClasses` (`types.ts`) returns no `nodestyle-*` and no `colorset-*` class, so the three styles do not apply and Style is disabled.
- Every `EditorV2` holds its own `useState` of the list, read from `localStorage['jjodel.customPalettes']` at mount (`EditorV2.tsx` around line 1215). A palette made in one group is missing from another group until a reload (open ticket).
- Every canvas writes the same `<style id="jjodel-custom-palettes">`, and the unmount effect of any one canvas removes it for all of them.

## COSA

A custom palette becomes a color set: two ramps derived from its seed, usable with the three node styles. One shared store holds the list for every canvas.

1. Ramps from the seed, in `utils/derivePalette.ts` (new export beside the existing ones; `derivePaletteVars` stays, without callers, until the deletion lane).
   - The seed gives the hue and the saturation; its lightness is ignored.
   - Primary ramp: steps 50 to 900 on the seed's hue, with the lightness and saturation profile fitted to the `blue` primary ramp of `_as-ramps.scss`, so that a blue seed reproduces Blue closely.
   - Accent ramp: the same profile on the opposite hue, seed hue + 180 degrees (Alfonso 2026-11-30 17:46), the relation of blue and amber in the Blue set.
   - Neutral: the shared slate `$as-neutral`, as in every set.
   - Contrast floor: step 700 of each ramp is darkened, if needed, until it reaches at least 4.5:1 against #ffffff and against step 50 of the same ramp (the attribute type reads `--as-primary-700`; yellow and light green seeds are the cases that need it). Steps 800 and 900 stay at least as dark as 700.
   - The menu swatches of a custom palette are drawn from these ramps (same four-swatch shape as `derivePaletteSwatches` today: primary-600, primary-200, accent-600, neutral-500).

2. A shared store, new module `components/editor-v2/hooks/customPaletteStore.ts` with a hook `useCustomPalettes()` (the chat grepped both names: free; grep again before writing). Built on React 18 `useSyncExternalStore`, no new dependency. It reads and writes `localStorage['jjodel.customPalettes']` (same key and record shape `CustomColorScheme`), exposes create, rename and delete, listens to the `storage` event, and owns the one `<style id="jjodel-custom-palettes">`: created on first use, its text rewritten on every change, never removed when one canvas unmounts. The CSS it emits is one flat block per palette, `.editor-v2.colorset-<palette id> { --as-primary-*, --as-accent-*, --as-neutral-* }`, with the specificity of the SCSS set blocks. No `scheme-custom-*` block is emitted any more. `useCustomPaletteStyleSheet.ts` either becomes the store's writer or is left without callers; say which in the report.

3. Selection semantics.
   - Picking a custom palette (View › Colors under «Your palettes», or the palette editor) sets the color scheme to `default` and the tab's color set to the palette id. A custom entry is checked when the scheme is `default` and the tab's set is its id.
   - Creating a palette adds it to the store and picks it in the creating tab only.
   - The root carries `nodestyle-<style> colorset-<palette id>`. Add a type `ActiveColorSet = ColorSet | string` beside `ActiveColorScheme` in `types.ts`; do not change or narrow `ColorSet`, `ColorScheme` or `NotationMode`. `readColorSet` keeps its behaviour; a second reader accepts a custom id only while the palette exists, otherwise it reads as the default set.
   - Style is no longer disabled by a custom palette: only a viewpoint tab disables it. The constant of the old disabled title stays, unused, for the deletion lane.
   - Deleting a palette: every open canvas whose tab uses it falls back to `blue` at once; a stored tab value naming it reads as `blue` at open.
   - Renaming changes the label everywhere at once.

4. Mapping at open, in `openingColorView` (`canvasViewChoices.ts`), in the shape of the existing rules: a stored color scheme `custom-<uuid>` whose palette exists opens as `default` with the set `custom-<uuid>` and the tab's own style (or the default style); one whose palette is gone opens as `default` with the tab's pair or the default pair. Same rule for the global key `editor-v2-color-scheme`: the tab record is rewritten to the mapped values at mount, the global key is mapped on every read and never rewritten.

5. `EditorV2.tsx`: drop the per-canvas `useState` and the per-canvas stylesheet call in favour of `useCustomPalettes()`; the create, rename and delete handlers call the store. `ColorSchemeSelector.tsx` and `canvasViewChoices.ts`: the semantics of point 3. Touch `Toolbar.tsx` only if the published canvas view needs it.

Tests first, red before the code:
- ramp derivation: for the seed `#3d6fa8` (Blue primary-600) every primary step is within 6 degrees of hue and 4 points of lightness of the Blue ramp; accent hue is the seed hue + 180 at step 600; for twelve seeds at 30-degree hue steps (saturation 70, lightness 50) primary-700 and accent-700 reach 4.5:1 against #ffffff and against their own step 50; steps darken monotonically from 50 to 900.
- store: create, rename, delete seen by two subscribers without a remount; the `storage` event updates the list; the style element survives the unmount of one of two consumers and its text holds `colorset-<id>` and no `scheme-custom-`.
- `canvasViewChoices.test.ts`: custom entries checked and picked as sets; Style enabled with a custom set; the opening map of point 4.

Then the gates of the template (typecheck, build, vitest of the touched folders, `check:scripts`), then the probe. If a full vitest run shows a failure in a file this lane does not touch, rerun that file alone once before treating it as a regression; if the load average is above 20, say so in the report and do not treat a timeout as a regression.

Probe `frontend/scripts/probe/as-custom-probe.ts` (new, Playwright, by mouse, a free port in 3172-3179, copy the setup of `as-pick-probe.ts`), on a metamodel with a class, an abstract class and an enumeration. Assert:
- a palette created from the palette editor in group A (Split Right first) is picked in A and is listed in group B's View › Colors and palette editor without a reload;
- with the custom set, each of the three styles puts `nodestyle-<id> colorset-custom-<uuid>` on the root, and the class header, the enumeration header and the attribute type read colors from the derived ramps; the attribute type reaches 4.5:1 against the node body;
- the enumeration header hue differs from the class header hue by more than 120 degrees in the bar and solid styles;
- a reload keeps the custom set in A and the other pair in B;
- a stored `colorScheme` `custom-<uuid>` on a tab opens as `default` plus that set; deleting the palette sends A back to `colorset-blue` at once;
- unmounting one group (close it) leaves the style element in place for the other;
- 0 page errors, 0 console errors.

Save under `~/.jjodel-lanes/P-2026-11-30-1750/shots/` the JSON and the crops `custom-bar.png`, `custom-ink.png`, `custom-solid.png` (same seed, three styles), `view-colors-custom.png`, `palette-editor-custom.png`.

## Closure

Do not commit the closure: the colors change, so the visual check is Alfonso's. After the code and probe commits, write (uncommitted, RC-17) the log entry in `docs/log-inbox/multi-tab.md`, the Status flip, and one R-MT row in `docs/decisions.md` with the next free number, header shape of R-MT-47 with `verified: probe`, extending R-MT-44, R-MT-45 and R-MT-47 without rewriting them: a custom palette is a color set derived from its seed (primary on the seed's hue, accent on the opposite hue, shared neutral, contrast floor on step 700); one store serves every canvas; a custom palette no longer disables Style; stored custom schemes open as `default` plus the set. Register vocabulary: `verified` is agent, none or probe; no parenthesis inside the header parentheses. In the log entry, close the ticket «custom palettes are held per canvas» and record the stylesheet-removal defect as fixed. Run `npm run check:docs`. Stop with `Outcome: hard-stop`.

## HARD STOP

Stop with `Outcome: question` and one `Recommended:` line if: a file of the critical zone is needed; more than eight source files are needed (tests and the probe excluded); `_node-styles.scss` or `_as-ramps.scss` must change for a custom set to render; the change cannot be done without narrowing `ColorSet`, `ColorScheme` or `NotationMode`; or the store cannot keep the existing localStorage key and record shape.

## NON FARE

No deletion: `derivePaletteVars`, `PALETTE_OPTIONS`, the SCSS of the old schemes and the code of the retired notations stay until the deletion lane. No rename of «Structured». No change to the three built-in sets or to the node styles. No colors chip in the canvas bar. No em dash in any new string. No new dependency.
