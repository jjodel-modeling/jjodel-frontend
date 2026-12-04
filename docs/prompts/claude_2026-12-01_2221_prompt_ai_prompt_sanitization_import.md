# Make `ai-prompt-sanitization.test.ts` load: move the three pure helpers out of `ProviderModelSelector.tsx`

Prompt-ID: P-2026-12-01-2221
Chat: C-2026-12-01-1207
Status: eseguito 2026-12-01 · lane ai-sanit-import · c20c555cf
Lane: full (one new pure module, three import sites; no critical zone)
Depends: P-2026-12-01-1227 (report merged, eeda15bdc)
Request: https://claude.ai/code/session_01DQt9R6xWR6yvXJNkNJDUyd (Alfonso, 2026-12-01 22:12: «ok alle raccomandazioni», §6 Q1 of the flakes report: three lanes, this is the second)
Front: harness

Worktree: `/Users/alfonso/jjodel-w-aisanit`, branch `ai-sanit-import`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-01-2221 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green.

## Context (do not redo the analysis)

`docs/discovery/discovery_2026-12-01_test_flakes.md` §1.3: `src/jjtl/__tests__/ai-prompt-sanitization.test.ts` dies at import with `window is not defined` because `AIMatcher` imports three pure helpers from `components/common/ProviderModelSelector.tsx`, which drags `SettingsModalContext`, `UnifiedSettingsModal` and monaco. The report measured 12/12 green once the chain is cut.

## COSA

Move the three helpers to a new UI-free module (the report suggests `providerPreference.ts`; grep the name first, choose the folder next to their current consumers), export them from there, import them from there in `AIMatcher.ts` and in `ProviderModelSelector.tsx`. `ProviderModelSelector.tsx` may re-export them only if another importer outside these files exists (grep); otherwise no re-export. Behaviour unchanged. The test file must load and pass under the node bench without edits of its own, unless the report says otherwise.

## COME

Discovery note first, short, in `docs/discovery/discovery_2026-12-01_ai_sanit_import.md` (committed on its own): the three helpers, every importer (grep), the new path. Then the edit. Gates: typecheck, `typecheck:scripts`, build, vitest of `src/jjtl`, `src/components/common` and the AI client folder, `check:scripts`, `check:addonly`.

## Closure

Log entry in `docs/log-inbox/harness.md`, the Status flip. No decision row. `npm run check:docs`, `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if a helper turns out to read React state or context, or if more than six files would change.

## NON FARE

No change to the helpers' bodies, no rename, no refactor of `ProviderModelSelector.tsx` beyond the import lines.
