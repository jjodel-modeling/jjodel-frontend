# Delete the dead splitter CSS found by the vertical splitters inventory

Prompt-ID: P-2026-12-01-1226
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-01 · lane full · 7aa496c05
Lane: full (deletion only, nothing visible may change; no critical zone)
Depends: P-2026-11-19-2200 series (`ui-vsplit` merged, c7e40d3b9)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-01 12:19: «ok alle raccomandazioni in /lane auto», recommendation 2: yes to deleting the dead splitter CSS; this answers Q5 of the splitter discovery)
Front: maintenance

Worktree: `/Users/alfonso/jjodel-w-vsdead`, branch `vsplit-dead`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-1226 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green. One probe or test run per tool call.

## Context (do not redo the analysis)

`docs/discovery/discovery_2026-11-19_vertical_splitters_inventory.md` (§1 item 2, the site table, §9 Q5, and the evidence around lines 138-148) found five pieces of splitter CSS that nothing renders: 0 instances in the final DOM of every run.

- site 5, `.editor-split-divider`: the JSX at `EditorV2.tsx` (about line 5611) is reachable only with `classicSlot`, dropped in Fase 5a;
- site 6, `.editor-split__divider`: no TSX renders `editor-split__*`;
- site 11, MTM `.separator`: no handler, the Languages tab is orphaned;
- `.tree-view-panel-resize-handle`: no TSX uses it (control: `properties-panel-resize-handle` is found in `PropertiesWithTreeView.tsx`);
- `frontend/src/components/abstract/style_ap.scss`: no importer.

Alfonso said yes to the deletion on 2026-12-01. Line numbers have moved since 2026-11-19: grep again.

## COSA

Delete the CSS/SCSS rules of the five items, and the file `style_ap.scss` if it still has no importer. Nothing visible may change.

1. Discovery, saved and committed on its own before any deletion (hard rule): `docs/discovery/discovery_2026-12-01_vsplit_dead_css.md`, opening with `## 0. Answer in brief`. For each item: path and line range of every rule, and the grep evidence that nothing reaches it today, over the whole of `frontend/src` and `frontend/scripts`, class names built by concatenation included (search the stems `editor-split`, `separator`, `resize-handle` as substrings). `.separator` is a generic name: delete only the rules scoped under the MTM selector, never a bare `.separator` rule used elsewhere.
2. Baseline shots before deleting: rerun `frontend/scripts/probe/vsplit-uniform.ts` (free port in 3190-3199) and save its shots under `~/.jjodel-lanes/P-2026-12-01-1226/shots/baseline/`; add, if the probe does not cover them, a shot of the Properties panel with its tree view and of the JjTL editor.
3. Delete with edits, not rewrites. Do not touch the dead JSX branch in `EditorV2.tsx`: name it in the log entry as a ticket.
4. After shots into `shots/after/`, pixel diff at tolerance 0 against the baseline; on noise rerun once and report any shot that still differs, with its diff image.
5. Gates: typecheck, build, vitest of any folder whose tests import a touched stylesheet (if the load average is above 20, say so and rerun a timeout alone), `check:scripts`, `check:addonly`. Report `git diff --stat`.

## Closure

If every after shot is identical to its baseline, commit the closure: log entry in `docs/log-inbox/maintenance.md` (create it in the shape of a sibling inbox if missing) with the ticket of step 3, the Status flip. No decision row: Q5 is answered by the log entry and this prompt. `npm run check:docs`, `Outcome: done`. If any shot differs, write the closure uncommitted (RC-17) and stop with `Outcome: hard-stop`, naming the shots.

## HARD STOP

`Outcome: question` with one `Recommended:` line if any item turns out to be reached by something (a component, a probe, a book screenshot script), or if a file of the critical zone would be needed.

## NON FARE

- No change to `_vsplit.scss` or any live splitter. No rename. No refactor next to a deletion. No new dependency.
