# EBNF to metamodel, lane e: «Import from EBNF» where the metamodel is edited

Prompt-ID: P-2026-12-04-1640
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-04 · lane full · 6ff1846cd · crops accepted by the chat (RC-23)
Lane: full (UI entry points for an existing command; no critical zone)
Depends: P-2026-12-04-1256 (the command, merged 3e521abcf)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 16:39: «si», after finding the command only in the project page's New model from text tab)
Front: codegen

Worktree: `/Users/alfonso/jjodel-w-ebnfentry`, branch `ebnf-import-entry-points`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1640 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit in steps as soon as the gates are green. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

Read only: the lane d entry in `docs/log-inbox/codegen.md` (P-2026-12-04-1145) and the files it names. Today the command lives in one place: the button «Import from EBNF» in `frontend/src/codegen/textual/ui/TextualTab.tsx` (about :2609), in the tab opened by the project page's left bar «New model from text» (`pages/components/LeftBar.tsx` about :577), shown only when code generation is on. A user editing a metamodel in editor v2 cannot reach it without leaving the editor.

## COSA

1. Make the dialog reachable from where the metamodel is edited, reusing `EbnfImportDialog` and the existing import runner unchanged, with the same enabling rule (empty metamodel; otherwise disabled with the reason as tooltip) and the same code-generation gate:
   - the context menu (or row actions) of a metamodel node in the Megamodel tree of editor v2's right panel;
   - one item in the editor's top menu bar where metamodel-level actions already live (the discovery picks the menu by reading the existing items; Tools is the likely one), acting on the active metamodel.
2. If the dialog is currently mounted only inside `TextualTab`, lift it to a host both entries can open (an event or a small opener function, following how `openNewModelTab` is exposed), without changing what the dialog does.
3. Probe `frontend/scripts/probe/ebnf-import-entry-probe.ts` on the lane's port: open an empty metamodel in editor v2, open the dialog from each new entry, import the §A.2 fixture grammar from one of them, check the class count on the canvas status line and that one Undo empties it; check that both entries are disabled on a non-empty metamodel; 0 page and console errors. Crops of the menu item, the tree item and the open dialog under `~/.jjodel-lanes/P-2026-12-04-1640/shots/`.

## COME

Short discovery report first in `docs/discovery/discovery_2026-12-04_ebnf_import_entry_points.md` (the menu and tree components, how actions are registered there, the chosen menu), then implement without stopping. Edits, not rewrites; Bootstrap Icons only (`bi-box-arrow-in-down`, as the existing button). Gates: typecheck, `typecheck:scripts`, build, vitest of `codegen/textual/` and `components/editor-v2/` (rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`, `check:docs`, the probe.

## Closure

Log entry in `docs/log-inbox/codegen.md`. No decision row. `Outcome: hard-stop` (the chat checks the crops before the merge).

## HARD STOP

`Outcome: question` with `Recommended:` if an entry needs a change in the critical zone, or if the menu or tree has no extension point and one would have to be invented.

## NON FARE

No change to `ebnfInverse.ts`, `ebnfParse.ts`, `ebnfImport.ts`, the forward printer, `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No long dash anywhere except where the log format requires it.
