import { FeaturePreferenceStore, PROVIDER_IDS, modelDirectory, registry } from '../../services/ai';
import type { AIFeature, ProviderId } from '../../services/ai';

// ── Shared reads of the AI settings (#196 L2) ────────────────────────────────
// The settings, Jodie and feature surfaces read the preferences through these helpers. They live in
// a UI-free module so that non-UI code (AIMatcher) can import them without React, the settings
// modal and monaco; ProviderModelSelector re-exports them under the same names.

export function isProviderId(id: string | undefined | null): id is ProviderId {
    return !!id && (PROVIDER_IDS as readonly string[]).includes(id);
}

/**
 * The provider of `feature`: the stored preference, else the first enabled provider, else the
 * first of the registry (was AIConfig.getPreferred). A stored name the registry does not serve
 * (the parked Llama, Copilot) falls back the same way.
 */
export function preferredProviderId(feature: AIFeature): ProviderId {
    const stored = FeaturePreferenceStore.get(feature)?.providerId;
    if (isProviderId(stored)) return stored;
    return registry.enabled()[0]?.name ?? PROVIDER_IDS[0];
}

/**
 * The model of `feature`, through the legacy map and the retired-model rule, or undefined when none
 * is stored or the stored one belongs to another provider (was AIConfig.getPreferredModel).
 */
export function preferredModelId(feature: AIFeature): string | undefined {
    const pref = FeaturePreferenceStore.get(feature);
    if (!pref?.modelId) return undefined;
    const resolved = modelDirectory.current(pref.providerId, pref.modelId);
    if (resolved && modelDirectory.isForeign(pref.providerId, resolved)) return undefined;
    return resolved;
}
