# log-inbox — lane «harness»

Entries written by the harness lane while sessions share this tree (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---


## 2026-12-01 — fix(ai): ai-prompt-sanitization.test.ts loads, preference helpers in a UI-free module (P-2026-12-01-2221)
**Prompt**: `claude_2026-12-01_2221_prompt_ai_prompt_sanitization_import.md`: move `isProviderId`, `preferredProviderId`, `preferredModelId` out of `ProviderModelSelector.tsx` so `AIMatcher` stops dragging monaco and the test loads under node (report `discovery_2026-12-01_test_flakes.md` §1.3).
**Files touched**: `8faf526ab`: `docs/discovery/discovery_2026-12-01_ai_sanit_import.md`; `c20c555cf`: new `frontend/src/components/common/providerPreference.ts`, `ProviderModelSelector.tsx` (import lines, re-export, moved bodies), `frontend/src/jjtl/services/AIMatcher.ts:12`; this commit: this entry and the Status flip.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Typecheck 0 errors, typecheck:scripts exit 0, vitest `src/jjtl src/components/common src/services/ai` 61 files 1136 tests green, `ai-prompt-sanitization.test.ts` alone 12/12, build exit 0 (chunk-size warning only), check:scripts and check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Bodies moved verbatim. Eight importers outside scope (Jodie, ChatInput, jjodieProvider, AIDisclaimer, ExplainModal, DocumentationTab, SuggestedMappingsPanel, DocumentationService) keep importing from `ProviderModelSelector`, which re-exports the three names. `PROVIDER_IDS` and `modelDirectory` left its import list, used only by the moved bodies. The full-suite red-at-import count should drop from 3 to 2, not measured here.
**Prompt document name**: 2026-12-01 22:21
