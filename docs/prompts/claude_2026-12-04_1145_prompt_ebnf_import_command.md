# EBNF to metamodel, lane d: the «Import from EBNF» command

Prompt-ID: P-2026-12-04-1145
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-04 · lane full · 2a9b2caf6 · crops accepted by the chat (RC-23)
Lane: full (codegen/textual UI, one new command; no critical zone)
Depends: P-2026-12-04-1134 (merge of the inverse, lanes c2 and a3, ff71a2203)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 00:54 «fallo adesso e procedi in /lane auto», 11:20 «ok alle raccomandazioni»)
Front: codegen

Worktree: `/Users/alfonso/jjodel-w-ebnfcmd`, branch `ebnf-import-command`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-1145 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green, in steps. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

Read R-TXT-60, R-TXT-63 (Q3), R-TXT-67 in `docs/decisions.md`, spec `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` §1 and §6.5, and `docs/discovery/discovery_2026-12-04_ebnf_import.md` Q6 only. The engine is done: `inverseEbnf(text) -> { metamodel, record, issues }` in `frontend/src/codegen/textual/ebnfInverse.ts`, record keyed by element names. Build path (R-TXT-67): a JjScript M2 script run with `applyAsOneStep` (`components/editor-v2/preview/PreviewBar.tsx`), then `elementIdsOf` (`syntaxRecord.ts`) to key the record by ids, then `writeTextualSyntax` (`ui/openTextualTab.tsx`), all inside one `beginUndoGroup`/`endUndoGroup` as `createModelFromText` does there.

## COSA

1. A command «Import from EBNF» available on a metamodel with no classes and no enumerations (disabled otherwise, with the reason in its tooltip). Place it where the textual tab's other model-level commands live; the discovery decides the exact spot and names it.
2. A dialog with a Monaco text area for the EBNF, an Import button, and the list of `issues` from `inverseEbnf` (line, column, message; clicking one moves the cursor). Import is disabled while there is an error-level issue. Warnings (A3 reports) are shown and do not block.
3. On Import: generate the JjScript M2 script from the inverse's metamodel (classes, abstract, supertypes, attributes, references, containments, enumerations, literals, bounds), run it with `applyAsOneStep`, resolve the record's names to ids with `elementIdsOf`, write it with `writeTextualSyntax`, all as one undo step. Measure the time on the §A.2 fixture and the largest fixture and report it (pacing is 20 ms per script line).
4. Tests: unit tests of the script generator (every fixture's metamodel produces a script whose result, read back through the textual front, prints the same EBNF as the input; reuse the fixtures and helpers of `__tests__/ebnfInverse.test.ts`); a probe `frontend/scripts/probe/ebnf-import-probe.ts` on the lane's own port that opens an empty metamodel, pastes the §A.2 fixture EBNF, imports, checks that the Text tab's EBNF equals the input up to runs of spaces, presses Undo once and checks the metamodel is empty again, with 0 page errors and 0 console errors. JSON result and crops of the dialog (empty, with an issue, after import) under `~/.jjodel-lanes/P-2026-12-04-1145/shots/`.

## COME

Short discovery report first in `docs/discovery/discovery_2026-12-04_ebnf_import_command.md` (where the command goes, how JjScript M2 expresses each element, the undo group), then implement without stopping. Edits, not rewrites; follow the SCSS and component conventions of `codegen/textual/ui/`; Bootstrap Icons only. Gates: typecheck, `typecheck:scripts`, build, vitest of `codegen/textual/` and `components/editor-v2/` (rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`, `check:docs`, the probe.

## Closure

Log entry in `docs/log-inbox/codegen.md` with the timings and the probe result. No decision row. `Outcome: hard-stop` (the chat checks the crops before the merge).

## HARD STOP

`Outcome: question` with `Recommended:` if the command needs a change in the critical zone, in `applyAsOneStep` or in the JjScript language, or if one undo step cannot cover the import.

## NON FARE

No change to `ebnfInverse.ts`, `ebnfParse.ts`, the forward printer, `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No new dependency. No long dash anywhere except where the log format requires it.
