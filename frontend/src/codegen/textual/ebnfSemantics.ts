/**
 * ebnfSemantics: what an EBNF Apply does to the language's JjSem text (R-TXT-126, P-2026-12-15-1355). The feature renames
 * of the delta, defaulted or explicit, carried into the text through the opsem parser's spans (model/opsem/opsemRename.ts).
 * Pure: the Apply (ui/openTextualTab.tsx) plans with it and writes the text in its undo step.
 */

import { renameOpsemFeatures } from '../../model/opsem/opsemRename';
import type { OpsemFeatureRename, OpsemRenameResult } from '../../model/opsem/opsemRename';
import type { EbnfDelta } from './ebnfDelta';
import type { TextMetamodel } from './metamodel';

/** The feature renames of `delta`, by their declaring class before the edit. */
export function opsemRenamesOf(delta: EbnfDelta): OpsemFeatureRename[] {
    return delta.renames.filter(r => r.element === 'feature').map(r => {
        const dot = r.from.indexOf('.');
        return { owner: r.from.slice(0, dot), from: r.from.slice(dot + 1), to: r.to };
    });
}

/**
 * The JjSem text `semantics` (over `before`, the metamodel the applied text describes) with the feature renames of `delta`
 * carried into it; null when nothing in it is rewritten or skipped, so the Apply leaves the text alone.
 */
export function semanticsPlan(semantics: string, before: TextMetamodel, delta: EbnfDelta): OpsemRenameResult | null {
    const renames = opsemRenamesOf(delta);
    if (!renames.length || !semantics.trim()) return null;
    const r = renameOpsemFeatures(semantics, before, renames);
    return r.rewrites.length || r.skipped.length ? r : null;
}
