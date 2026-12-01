# Prompt: the inline editor of DCN expression rows opens on the text without `self.`

Prompt-ID: P-2026-11-30-1350
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-30 13:24: «procedi con A», critical-zone go-ahead for `viewpoint/ir/`)
Front: dcn
Lane: full, critical zone (`frontend/src/components/editor-v2/viewpoint/ir/`, CLAUDE.md §3.1; go-ahead in `goahead.txt`, Layer Impact Report first)
Status: eseguito 2026-11-30 · lane full · 939d140b7 · verifica visiva passata 2026-11-30 (RC-23 della chat on crops 5-mode-viewpoint and 1c-coherence: inv and φ rows without self., no clipping, ψ rows keep self.in; drone 40/0 17/0, crossing 34/0 34/34)

Worktree: `/Users/alfonso/jjodel-w-invedit`, branch `dcn-inv-edit`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-invedit` on `dcn-inv-edit`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-30-1350 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground. No push.

## Context

`inv-self` (`b4918115c`) shows `inv:` rows of the «DCN class diagram» without `self.` through the IR flag `omitSelf` (`viewpoint/ir/omitSelf.ts`, `IRNodeContent.tsx`), but a double-click opens the editor on the stored text, with `self.`. R-DCN-54 (`722113ef6`) made bare slot names valid in DCN expressions: they are qualified to `self.` at every parse by `qualifyBareNames` (`frontend/src/jjel/transform/qualify.ts`), and the stored text stays as typed. Alfonso wants the row and its editor to agree. Read `docs/discovery/discovery_2026-11-29_dcn_bare_names.md` §2 and the R-DCN-54 row first.

## COSA

1. **Layer Impact Report first**, `docs/ratifiche/claude_2026-11-30_layer_impact_omit_self_edit.md`: files, interfaces, who else reads `omitSelf` and `valuePieceText`, risks. Commit it alone before any code.
2. **Editor text.** When a value piece has `omitSelf: true`, the inline editor opens on the shown text (without `self.`) only if dropping `self.` is meaning-preserving for that text; otherwise it opens on the stored text as today. Meaning-preserving means: the stripped text parses, and no name whose `self.` was dropped is bound by a binder inside the expression (lambda parameter, `forall`/`exists` variable) nor is a reserved root or a builtin. Implement the check as a pure function next to `omitSelfText` in `omitSelf.ts` (grep that the name is free), reusing the JjEL parser and the binder tracking of the transform walkers; no class scope is needed for this check.
3. **Save.** The editor writes exactly what the user typed (no re-insertion of `self.`), as R-DCN-54 decision 4 says. Escape writes nothing. Do not touch `canvasToJjom.ts`.
4. **φ/ψ rows.** Add `omitSelf: true` to the coherence rows of the «DCN class diagram» in both fixtures (`dcn-drone-fixture.ts`, `dcn-crossing-fixture.ts`): φ pointwise and ψ condition, trigger, response. If any of them prints through a path that is not a value piece, say so and leave it.
5. **Tests.** Unit tests for the safety check (plain slot, navigation `self.opposite.color`, a lambda that binds a name also stripped, a builtin, a string literal containing `self.`), and an `IRNodeContent` test: double-click opens the stripped text when safe, the stored text when not; save writes the typed text; Escape writes nothing. Mutation bench on the check.
6. **Probes.** Drone class-viewpoint probe and crossing probe: extend K-12/K-13 so that a double-click on an `inv:` row shows the text without `self.`, an edit saved without `self.` reloads with the same run, and the φ/ψ rows show no `self.`. Drone fixture 40/0, crossing fixture 34/0; probes all green. Crops of the drone «Mode» viewpoint and the crossing coherence rows in `~/.jjodel-lanes/P-2026-11-30-1350/crops/`. Outputs and exports in `/tmp` (`GV_SAVE`, `DCN_OUT`, `DCN_CROPS`).

Dev servers of your own on free 30xx ports other than 3000, 3001, 3003, 3005, one at a time; `uptime` before browser runs, wait above 40. If you approach the context ceiling, write the handoff (sections exactly `## Task`, `## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`) and stop before it.

## Gates

typecheck, typecheck:scripts, full vitest (the 3 known import reds; a browser-close timeout counts only if the file passes alone), hook tests, build, check:docs, check:agents, check:scripts, check:addonly.

## Hard stop

Commits, each with its own `git add <files>`: the LIR; the check with its tests; the editor change with its test; fixtures and probes; the log entry in `docs/log-inbox/dcn.md`. More than 3 code files: list them before the first edit. Stop with `Outcome: hard-stop` and a report (shas, tests, mutation bench, probe tables, crops paths, gates). Wait for the GO.

## RIFERIMENTI

R-DCN-54; `docs/discovery/discovery_2026-11-29_dcn_bare_names.md`; `docs/ratifiche/claude_2026-11-29_layer_impact_row_omit_self.md`; `frontend/src/jjel/SPEC.md` §6.1.
