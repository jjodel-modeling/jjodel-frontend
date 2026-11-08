# Discovery 2026-11-08 — L6f, the split inside the tab: verification and metamodel run

Prompt-ID: P-2026-11-08-2350 (`docs/prompts/claude_2026-11-08_2350_prompt_multi_tab_l6f_verify.md`), continuing P-2026-11-08-2235
Session: 100e4dff-0553-481e-8aba-805f5366a20c
Tree: `~/jjodel-w-mtl6f`, branch `multi-tab-l6f`, code tip `d2bd7a930`
Model: Anthropic Claude Opus 5.5

This report is a set of measurements, not a reference. Whoever uses it rereads the real files. Probe, JSON results and crops: `~/.jjodel-lanes/P-2026-11-08-2350/`.

## Gates

| Gate | Tree | Result |
|---|---|---|
| typecheck | `82dad09e3` | exit 0 (only SCSS changed after it) |
| vitest: `abstract/tabs/__tests__/`, the three dock second-tab files, `canvasSplit`, `textualPicker`, `dataManagerPicker` | `82dad09e3` | exit 0, 24 files, 580 passed (only SCSS changed after it) |
| build | `82dad09e3` and `d2bd7a930` | exit 0, both |
| check:docs | `82dad09e3`, and on the closure | exit 0 |

## App check, demo project, `d2bd7a930`

| Scene | Width | Result |
|---|---|---|
| `l6f` run 1, run 2 | 1600 | 33/33, 33/33, no page error |
| `l6f` run 1, run 2 | 1280 | 33/33, 33/33, no page error |
| `single` | 1600 | 5/5 |
| `single` | 1280 | 4/5, the red is older than this lane (below) |
| `l6fmeta` | 1600 | 10/10 |
| `refactor` | 1600 | 7/7: divider 1 px, `0 0 1px`, `ew-resize`, no split class |

`l6f` covers: one pane against the L6d numbers, the icon first in the toolbar, two panes with the right one active and on another viewpoint, one palette, the left canvas the same DOM node, the toggle keeping the active pane, the cross on the left pane, the divider drag, a tab switch restoring panes, viewpoints, ratio, active pane and viewports, the rail filter following the active pane, F3 on the inactive pane.

Split geometry on opening:

| Width | Divider x, w | Left pane | Right pane | Left flow | Right flow |
|---|---|---|---|---|---|
| 1600 | 597, 6 | 1..597 | 603..1199 | 201..597 | 603..1599 |
| 1280 | 457, 6 | 1..457 | 463..919 | 201..457 | 463..1279 |

Divider look: grip 4 x 32 px, `col-resize`. The right flow runs under the rail by design (handoff of P-2026-11-08-2235).

Single tab at 1600: pane 1..1599, flow 201..1599, toolbar x 201, rail cell x 1200, all equal to L6d. The controls move right by the icon, as requested: Undo x 221 -> 237.

## The defect found and fixed

`d2bd7a930`, `EditorV2.scss`. The bar was already full at 1600 and the icon cost 44 px, so the groups shrank under their buttons: Split over Undo by 3 px, Delete over Validate by 4 px, against no overlap at L6d. The icon now pays for its place: a 28 px button and the bar's first 12 px (padding-left 20 -> 8 on a bar holding the icon). After it: no overlap at 1600.

A first attempt, `flex-shrink: 0` on the groups without a label, was measured and dropped: the overlap moved to the dropdowns (7 px and 6 px), because the Theme dropdown stays 110 px wide and cannot give way.

## Metamodel: two canvases on one metamodel, first run

SmartBuilding, abstract syntax in both panes, 8 nodes each. D-layer counts identical before, on opening, after a drag, after closing: 55 vertices, 81 edges, 47 objects, 6 graphs. The left canvas keeps its DOM node. A drag in the right pane moves the node there (x 685.5 -> 708) and the left pane follows at its own zoom (234,409 -> 249,419). Closing returns to one pane with its nodes.

## Findings outside this lane

1. **A click on a squeezed app-bar tab closes it.** At 1280 with two tabs each tab is 60 px wide and its name 2 px (x 758..760). `elementFromPoint` at the centre of the name returns `.appbar-tab__close`, whose rect is x 764..778; why the hit reaches the name was not established. Measured on both tabs. `Navbar.tsx` is outside DOVE and untouched by this branch. A probe click there closed Office. Filed as a ticket in the inbox.
2. **The single-tab toolbar overlaps at 1280, without the icon too.** With `.editor-v2-toolbar__split` hidden (before `d2bd7a930`): four overlaps, 10, 28, 27, 29 px. On `d2bd7a930` with the icon: four overlaps, the same pairs, 12, 26, 29, 29 px. The icon is in none of them and is squeezed to 16 px wide there. The bar needs its own narrow-window rule; L6f did not add one.

## Probe errors, for whoever reuses it

The `l6f` scene had never run. Four of its first reds and fatals were the probe: a duplicate `shot` declaration; `.editor-v2-palette` counted across the document, so the other open tab's palette counted; the «blank» click at the bottom-left of the left pane landing on the Jodie avatar, which docks Jodie and shrinks the stage by 460 px; the app-bar click of finding 1. The probe now scopes the palette count to the tab, looks for a real `.react-flow__pane` point, and clicks the tab's icon when the name's centre hits the close button.

## Limits

- All numbers come from the demo project in a headless browser at device scale 1, light theme.
- The Refactoring and metamodel scenes ran once, at 1600 only. Single tab ran once at each width.
- Left to later lanes, per the discovery: the `Navbar.tsx` tab label and `CanvasExportService` read the first pane; `canvasSelection.ts` merges both panes' selection.
- The visual check is Alfonso's. Crops: `crop_l6f_split_1600.png`, `crop_l6f_split_1280.png`, `crop_l6f_single_1600.png`.
