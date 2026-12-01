# Edge ink of the abstract syntax: generalizations lighter than references, set by the node style

Prompt-ID: P-2026-11-30-1338
Chat: C-2026-11-29-1405
Status: eseguito 2026-11-30 · lane as-edge · ea128e753 · GO visivo di Alfonso 2026-11-30 14:04
Lane: full (Phase 2 of the discovery P-2026-11-29-1405; SCSS of the canvas edges, the default look changes; no critical zone)
Depends: P-2026-11-30-1205 (merged, 1d4e5fd18)
Request: https://claude.ai/code/session_01DQt9R3GH9beKi53TrsUqtX (Alfonso, 2026-11-30 13:23: «go e procedi in /lane auto»)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-asedge`, branch `as-edge`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1338 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

Ratified: `docs/ratifiche/claude_2026-11-29_memo_abstract_syntax_theme_ratification.md`, point 4: the edge ink is neutral and owned by the style, lighter for generalizations, and it does not follow the color set. Measured: the discovery report `docs/discovery/discovery_2026-11-29_abstract_syntax_theme_axes.md`, sections 2.3 and 2.4 (today a reference and a generalization are both `#0f172a`, 1px, through `--edge-color`, which is `--color-inode-name`). The node styles and color sets are on the trunk (R-MT-44): `frontend/src/components/editor-v2/_node-styles.scss`, `frontend/src/styles/tokens/_as-ramps.scss`, probe `frontend/scripts/probe/as-style-probe.ts`.

## COSA

In the three node styles a generalization is drawn in a lighter neutral than a reference, so that the two kinds of edge read apart at a glance. References do not change.

1. `frontend/src/components/editor-v2/EditorV2.scss`, the edge rules (about lines 3015 to 3150, read them first). Every rule that paints a generalization in its resting state (the line, the shared trunk, the junction dot if it has its own rule, the outline of the hollow triangle) reads a new variable with today's variable as fallback: `var(--edge-inheritance-color, var(--edge-color))` for strokes and dot fills, `var(--edge-inheritance-marker-stroke, var(--edge-marker-stroke))` for the triangle outline. The selected and hover states keep `--edge-selected`. The triangle fill does not change. Before introducing the two names, grep the repo to confirm they are free. List in the report every rule you changed, with its line.
2. `frontend/src/components/editor-v2/_node-styles.scss`: each of the three blocks (`nodestyle-bar`, `nodestyle-ink`, `nodestyle-solid`) sets `--edge-inheritance-color: var(--as-neutral-500);` and `--edge-inheritance-marker-stroke: var(--as-neutral-500);` (`#64748b`). `--edge-color` and `--edge-marker-stroke` are not redefined: IR and instance edges read them.
3. Probe: extend `frontend/scripts/probe/as-style-probe.ts` (same port range 3160-3169). The metamodel of the probe gains, if it lacks them, two classes that specialize the same parent and one reference between two classes. Before any change to the SCSS, record on this branch the baseline: the computed stroke of a reference line and of a generalization line under the default pair and under `scheme-monochrome`, and save `~/.jjodel-lanes/P-2026-11-30-1338/shots/edges-before.png` (the metamodel in bar plus blue, about 1200 px wide). After the change assert: under each of the three styles the generalization line, its trunk and the triangle outline compute to `rgb(100, 116, 139)`; the reference line and its markers compute to the baseline value; the triangle fill is the baseline value; a selected generalization still computes to `--edge-selected`; under `scheme-monochrome` both baselines are unchanged; the generalization ink has a contrast of at least 3 to 1 against the canvas background; 0 page errors, 0 console errors; the checks of R-MT-44 still pass. Save `edges-default.png` (same framing as `edges-before.png`) and the JSON in the same folder.

Then the gates of the template (typecheck, build, vitest of `src/components/editor-v2`, `check:scripts`), then the probe.

## Closure

Do not commit the closure: the default look changes, so the visual check is Alfonso's. After the code and probe commits, write (uncommitted, RC-17) the log entry in `docs/log-inbox/multi-tab.md`, the Status flip, and one R-MT row in `docs/decisions.md` with the next free number: in the three node styles a generalization is drawn in neutral-500, a reference keeps today's ink; the edge ink does not follow the color set (memo point 4, ratified by Alfonso on 2026-11-29 17:33 with «ok alle raccomandazioni»). Row header: copy the shape of R-MT-44; `evidence` is measured, read or inferred; `verified` is agent, none or probe; `reversible` is branch, trunk or persisted; no parenthesis inside the header parentheses. Run `npm run check:docs`. Stop with `Outcome: hard-stop`.

## HARD STOP

Stop with `Outcome: question` and one `Recommended:` line if: the resting paint of a generalization comes from an inline style or an attribute in `UnifiedEdge.tsx` rather than from SCSS; a rule that paints generalizations also paints IR, instance or reference edges and cannot be split without changing a component; a file of the critical zone is needed; or more than four source files are needed.

## NON FARE

No change to the width of any edge, to references, to diamonds and arrowheads of references, to edge labels and multiplicities or to where they sit. No change to `_themes.scss`, `_color-schemes.scss`, `UnifiedEdge.tsx`. No selector, no menu entry, no per-tab pref. Do not narrow `ColorScheme` or `NotationMode`. No new dependency.
