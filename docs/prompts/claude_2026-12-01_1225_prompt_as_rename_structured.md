# Rename the abstract syntax notation «Structured» to «Abstract syntax», and drop the long dashes from two disabled titles

Prompt-ID: P-2026-12-01-1225
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-01 · lane as-rename · 6357573d3
Lane: full (lane 3 of the abstract syntax look series; label and probe call sites only; no critical zone)
Depends: P-2026-11-30-2205 (merged, bb067f403)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-01 12:19: «ok alle raccomandazioni in /lane auto», recommendation 3: launch the rename lane)
Front: multi-tab

Worktree: `/Users/alfonso/jjodel-w-asrename`, branch `as-rename`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-1225 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

R-MT-43 kept one abstract syntax notation, id `uml`, still labelled «Structured» («Class diagram like») under the «Abstract syntax» heading of `NOTATION_OPTIONS` (`frontend/src/components/editor-v2/canvasViewChoices.ts`). The rename was deferred because four fronts' probes select the notation by that label (`docs/sessioni/sessione_2026-11-29_as_notation.md`, line 23). The chip of every editor group shows the label, so «Structured» is what the user reads next to `Diagram | Text`.

Files where the chat's grep found the string `Structured` (starting point, not complete): `frontend/scripts/probe/bpmn-lanes-fixture.ts` (`pickAbstractSyntax`), `partition-first-frame.ts`, `as-notation-probe.ts`, `as-clean-probe.ts`, the dcn fixtures (`dcn-drone-fixture.ts`, `dcn-crossing-fixture.ts`) and `onto-mlm.ts` as listed in R-MT-43, `components/editor-v2/Toolbar.tsx`, `canvasViewChoices.ts`, `EditorV2.scss`, `__tests__/canvasViewChoices.test.ts`, `hooks/__tests__/metamodelIndependence.test.ts`. `codegen/runner/protocol.ts` and `jjtl/executor/executor.ts` also contain the word: check whether they refer to this label; most likely they do not, and then they are not touched.

Two exported titles in `canvasViewChoices.ts` contain a long dash, which the project's writing rules forbid in any user string: `COLORS_DISABLED_TITLE` (line 137) and `SHOW_MEMBERS_DISABLED_TITLE` (line 245).

## COSA

1. The user-facing label of the `uml` notation becomes «Abstract syntax». The id `uml`, the stored values, the opening maps and every type stay as they are. The description line («Class diagram like») stays. If the selector popover then shows the heading «Abstract syntax» directly above an option with the same name, drop nothing: report it in the closure with a crop, the chat decides.
2. Every probe, fixture and test that selects or asserts the label «Structured» is updated to the new label, by edit. Prefer selecting by the id (`uml`, a `data-` attribute or `aria-` value that already exists) where the call site can do so without new markup; otherwise by the new label. Do not add attributes to product markup for this.
3. The two disabled titles lose the long dash: `'The active viewpoint defines the colors. Switch to Abstract syntax to change them.'` and `'The active viewpoint defines what a node shows. Switch to Abstract syntax to change it.'` Update the test that compares the title, if it compares the literal text.
4. Grep `frontend/src` and `frontend/scripts` once more for `—` inside string literals of `components/editor-v2/`; list any other occurrence in the log entry as a ticket, do not fix it here.

## COME

- Discovery first, short: list every occurrence of `Structured` in `frontend/src` and `frontend/scripts` with path, line and whether it is this label. Save it as `docs/discovery/discovery_2026-12-01_as_rename_structured.md` (hard rule: the discovery report is written to file and committed on its own before any code edit).
- Edits, not rewrites. No new identifier.
- Probe: rerun `as-notation-probe.ts`, `as-pick-probe.ts`, `as-custom-probe.ts` and `as-clean-probe.ts` (free port in 3180-3189), plus `partition-first-frame.ts` and `bpmn-lanes-fixture.ts` if they run standalone. All must pass. Crop the syntax chip and its open popover, and the two disabled tooltips on a viewpoint tab, into `~/.jjodel-lanes/P-2026-12-01-1225/crops/`.
- Gates: typecheck, `typecheck:scripts`, build, vitest of `components/editor-v2/` (if the load average is above 20, say so and rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`.

## Closure

Commit the code, then the closure: log entry in `docs/log-inbox/multi-tab.md` (tickets of COSA 4 included), the Status flip, one R-MT row in `docs/decisions.md` with the next free number and the header shape of R-MT-49 (`verified: probe`), extending R-MT-43 without rewriting it: the `uml` notation is labelled «Abstract syntax»; probes select it by id where they can. Register vocabulary: `verified` is agent, none or probe; no parenthesis inside the header parentheses. `npm run check:docs`, then `Outcome: done`.

## HARD STOP

`Outcome: question` with one `Recommended:` line if: a probe of another front cannot be updated without changing that front's product code; the label is persisted anywhere (stored in a project file, not only displayed); more than twelve source files would change (probes and tests excluded); a critical-zone file would be needed.

## NON FARE

- No change to the id `uml`, `NotationMode`, `CanvasViewState`, the opening maps, the color sets, the node styles.
- No refactor next to an edit. No new dependency. No long dash in any new string.
