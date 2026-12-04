# Discovery 2026-12-01 — `ai-prompt-sanitization.test.ts` import chain (P-2026-12-01-2221)

Source of the cut: `docs/discovery/discovery_2026-12-01_test_flakes.md` §1.3 (not redone here).

## The three helpers

`frontend/src/components/common/ProviderModelSelector.tsx` on `9b202bbce`:

| Helper | Lines | Reads |
|--------|-------|-------|
| `isProviderId` | 32-34 | `PROVIDER_IDS` |
| `preferredProviderId` | 41-45 | `FeaturePreferenceStore`, `isProviderId`, `registry`, `PROVIDER_IDS` |
| `preferredModelId` | 51-57 | `FeaturePreferenceStore`, `modelDirectory` |

All three read `services/ai` only. None reads React state, a hook or a context: the hard stop does not fire.

## Importers (grep of `ProviderModelSelector'` under `frontend/src`, BSD grep, 11 import lines)

Importing at least one of the three helpers:

- `src/jjtl/services/AIMatcher.ts:12` (all three; the chain of the red test)
- `src/components/abstract/tabs/DocumentationTab.tsx:28` (`preferredProviderId`)
- `src/components/Jodie/Jodie.tsx:20` (all three)
- `src/components/Jodie/ChatInput.tsx:17` (`preferredProviderId`)
- `src/components/Jodie/console/providers/jjodieProvider.ts:21` (`isProviderId`, `preferredModelId`)
- `src/components/common/AIDisclaimer.tsx:15` (`preferredProviderId`)
- `src/components/ExplainModal.tsx:4` (`preferredModelId`, `preferredProviderId`)
- `src/jjtl/views/SuggestedMappingsPanel.tsx:24` (`preferredModelId`, `preferredProviderId`)
- `src/services/DocumentationService.ts:15` (`preferredModelId`, `preferredProviderId`)

Not importing them: `src/components/settings/AISettingsContent.tsx:11` (`hasCatalog`, `refreshLiveCatalog`), `src/pages/settings/ProviderConfigModal.tsx:10` (`isDeprecatedModel`).

Eight importers outside the scope exist, so `ProviderModelSelector.tsx` re-exports the three names (Rule 2), and those eight files stay untouched.

## The new path

`frontend/src/components/common/providerPreference.ts`, next to `ProviderModelSelector.tsx` and `providerVisuals.ts`. The name is free (grep of `providerPreference` under `frontend/src`: no hit). It imports `services/ai` only, so the boundary of CLAUDE.md §16 holds. Files changed: the new module, `ProviderModelSelector.tsx` (import lines plus the re-export), `AIMatcher.ts:12`. The test file is not edited.

In `ProviderModelSelector.tsx`, `PROVIDER_IDS` and `modelDirectory` are used only by the moved bodies, so they leave its `services/ai` import list.
