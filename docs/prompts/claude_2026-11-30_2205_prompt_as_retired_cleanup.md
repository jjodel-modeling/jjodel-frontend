# Delete the retired color schemes, the five curated palettes and the retired notations

Prompt-ID: P-2026-11-30-2205
Chat: C-2026-11-30-1742
Status: eseguito 2026-11-30 · lane as-clean · 1fd74636d · verifica visiva passata 2026-11-30 (chat C-2026-11-30-1742 on the per-pixel evidence: 24 of 25 shots identical in run 1, every pixel of the two differing shots, viewpoint-tab and pair-bar-slate, matches the baseline in one of the two runs; the differences are the animated Jodie avatar, the timed toast and 3 px of an M1 arrowhead; UnifiedEdge.tsx diff read by the chat: ER branches removed, the defs block re-indented)
Lane: full (lane 2 of the remaining series of the abstract syntax look; deletion only, nothing visible may change; no critical zone)
Depends: P-2026-11-30-1750 (merged, 5b9825256, closure 406686168)
Request: https://claude.ai/code/session_01DQt9R5d3rTWL5FhEJqxrVn (Alfonso, 2026-11-30 21:55: «si» to the deletion lane)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-asclean`, branch `as-clean`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-2205 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

Ratified: `docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md`, point 9: retired code stays unreachable until the last lane, after Alfonso's visual GO on the new default; this is that lane, and Alfonso said yes on 2026-11-30 21:55. On the trunk:

- R-MT-43: one notation, `uml`; the stored ids `er`, `simplified`, `wireframe`, `compact` are mapped when a canvas opens (`openingNotationView` in `canvasViewChoices.ts`).
- R-MT-47: View › Colors and the palette editor list only Blue, Slate, High contrast and the custom palettes; the stored schemes `monochrome`, `high-contrast`, `print`, `sapphire`, `amethyst`, `jade`, `terracotta`, `crimson` are mapped at open (`openingColorView`). `PALETTE_OPTIONS` and the SCSS of those schemes stay, unreachable, until this lane.
- R-MT-48: a custom palette is a color set (`colorset-custom-<uuid>`), emitted by `hooks/customPaletteStore.ts`; `useCustomPaletteStyleSheet.ts` and `derivePaletteVars` (`utils/derivePalette.ts`) have no callers.

Where the chat's grep found the retired code (all under `frontend/src/components/editor-v2/`; the list is a starting point, not complete): `_color-schemes.scss` (701 lines), `_notations.scss`, `EditorV2.scss`, `canvasViewChoices.ts`, `components/ColorSchemeSelector.tsx` (`MAIN_OPTIONS`, `PALETTE_OPTIONS`), `utils/derivePalette.ts`, `hooks/useCustomPaletteStyleSheet.ts`, `utils/__tests__/derivePaletteLight.test.ts`, and branches on the retired notations in `nodes/ClassNode.tsx`, `nodes/EnumNode.tsx`, `edges/UnifiedEdge.tsx`.

## COSA

Delete the code and the SCSS that no menu, no stored value and no opening rule can reach any more. Nothing visible may change.

### Step 1: inventory, saved as a discovery report (hard rule)

Before deleting anything, write `docs/discovery/discovery_2026-11-30_as_retired_code.md`, opening with `## 0. Answer in brief`. List every deletion candidate with its path and line range. For each one, give the grep evidence that nothing reachable uses it: no menu, no opening rule, no other component, no concrete syntax or viewpoint, no IR or instance canvas, no probe or test outside the ones deleted with it. Search the whole of `frontend/src` and `frontend/scripts`, not only `editor-v2/`. Class names built by string concatenation count: search for `scheme-`, `notation-` and the palette ids as substrings. Commit the report on its own.

Keep, and say so in the report:
- the opening maps `openingNotationView` and `openingColorView`, and the ids they accept as input (stored values must still map);
- the `default` scheme path;
- the three color sets, the three node styles, the `uml` notation and «Show members»;
- the custom palette store.

Do not narrow the exported unions `NotationMode` and `ColorScheme`, and do not change `CanvasViewState`. A union member that only the opening maps still name stays. Write the narrowing, with its call sites, as a ticket in the log entry.

### Step 2: baseline shots, before any deletion

Write the probe `frontend/scripts/probe/as-clean-probe.ts` (Playwright, by mouse, a free port in 3174-3179; copy the setup of `as-custom-probe.ts`). Use a metamodel with a class, an abstract class, an enumeration, a generalization and a reference.

Take these shots of the canvas at a fixed zoom and viewport, on the code as it is now:
- the nine pairs: three styles by three sets;
- one custom palette with each of the three styles;
- a tab stored with each retired notation (`er`, `simplified`, `wireframe`, `compact`) and with each retired scheme (`monochrome`, `high-contrast`, `print`, `sapphire`), set through the tab record before the reload;
- a viewpoint tab;
- View › Style, View › Colors, the palette editor, and the syntax chip popover.

Save them under `~/.jjodel-lanes/P-2026-11-30-2205/shots/baseline/`.

### Step 3: delete

Remove what the report lists, with edits, not rewrites. If a file is left with no content, delete the file. Delete tests whose only subject is deleted code, and name each of them in the log entry. When a deletion would need a behaviour change to compile, do not make it: leave that item in place and list it in the report as kept, with the reason.

### Step 4: after shots and checks

Run the probe again into `shots/after/`. Assert the following:
- every shot in `after` is pixel-identical to its baseline (compare with a pixel diff, tolerance 0; if antialiasing noise appears, rerun once, and report any shot that still differs, with the diff image saved);
- the retired ids still open as their mapping says;
- 0 page errors, 0 console errors.

Then rerun `as-pick-probe.ts` and `as-custom-probe.ts`; both must pass as on the trunk.

Gates: typecheck, build, vitest of the touched folders (if the load average is above 20, say so and rerun a timeout alone before treating it as a regression), `check:scripts`, `check:addonly`. Then report the lines removed per file (`git diff --stat`).

## Closure

If every after-shot is identical to its baseline, nothing visible changed, and the chat may merge on its own check. Commit the closure in that case:
- the log entry in `docs/log-inbox/multi-tab.md`, with the deleted tests named and the ticket for narrowing `NotationMode` and `ColorScheme`;
- the Status flip;
- one R-MT row in `docs/decisions.md`, with the next free number, the header shape of R-MT-48 and `verified: probe`. It extends R-MT-43, R-MT-47 and R-MT-48 without rewriting them: the retired notations, schemes and palettes are deleted, the opening maps stay, the unions are not narrowed.

Register vocabulary: `verified` is agent, none or probe; no parenthesis inside the header parentheses. Run `npm run check:docs`, then stop with `Outcome: done`.

If any after-shot differs, do not commit the closure. Write it uncommitted (RC-17) and stop with `Outcome: hard-stop`, naming the shots that differ.

## HARD STOP

Stop with `Outcome: question` and one `Recommended:` line in any of these cases:
- a deletion candidate is reached by something outside the list in Context (another front's code, a concrete syntax, a viewpoint, the IR or instance canvas, a book screenshot script);
- a file of the critical zone is needed;
- more than twelve source files would change (deleted files, tests and the probe excluded);
- an exported interface other than the deleted option arrays would change.

## NON FARE

- No rename of «Structured»: that is the next lane.
- No change to the three sets, the three styles, the custom palette store, the opening maps, «Show members», the edge ink or the tickets of other fronts.
- No refactor of code adjacent to a deletion.
- No new dependency.
- No em dash in any new string.
