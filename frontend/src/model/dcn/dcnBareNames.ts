/**
 * dcnBareNames — the scope a bare name of a DCN expression resolves in (R-DCN-54, P-2026-11-29-1810).
 *
 * One helper for W1 (`dcnWellFormedness.ts`) and for the run (`dcnHandles.ts`, `dcnStep.ts`,
 * `dcnCoherence.ts`), so the two never disagree on what a bare name means. The scope of an expression is that of
 * the static class C it is attached to: the static class itself for its operations and for a coherence constraint
 * of context C, the static class that owns the viewpoint for an invariant, a precondition, a body or a monitor of
 * one of its dynamic classes. An instance whose classifier specializes C runs the expression with C's scope, not
 * its own, so W1 and every instance read the same names.
 *
 * - `features`: the names of `featureClosure(view, binding, C)` with feature sources: own, inherited, and the
 *   dormant attributes of the dynamic classes (R-DCN-3), the closure σ is declared over (`dcnCompile.ts`).
 *   Visibility (which of them an expression may read without a guard) stays W1's: a qualified `self.f` is
 *   judged as if written so.
 * - `bound`: the operation's arguments, when the caller gives them.
 * - `builtins`: `bits`, `sbits`, the only builtins of the simulator's base context (`guardContext.ts`).
 * - `elements`: the names of the model's objects that no other object shares, the names `buildEvalContext`
 *   binds (`eval.ts`); a name shared by two objects binds none and so resolves to nothing.
 *
 * Pure: no React, no store.
 */

import type { BareNameScope } from '../../jjel/transform/qualify';
import type { OntoBinding } from '../ontological/bindingCodec';
import { featureClosure } from '../ontological/bindingReader';
import type { DcnReadView } from '../simulation/dcn/dcnCompile';
import type { DcnStc } from '../simulation/dcn/dcnRoles';

/** The builtins of the simulator's base context (`registerBitVectorConstructors`, R-BV-8). */
export const DCN_BUILTINS: ReadonlySet<string> = new Set(['bits', 'sbits']);

export interface DcnBareNameScopes {
    /** The static class a viewpoint, dynamic class, operation or monitor is attached to; a static class is its own. Needs `stc`. */
    ownerOf(element: string): string | undefined;
    /** The scope of an expression attached to the static class `owner`, `bound` its arguments. */
    scope(owner: string, bound?: Iterable<string>): BareNameScope;
}

/** The names of the objects of `view` that no other object shares. */
export function dcnElementNames(view: DcnReadView): Set<string> {
    const seen = new Set<string>();
    const shared = new Set<string>();
    for (const id of view.objects()) {
        const n = view.nameOf(id);
        if (n === undefined) continue;
        if (seen.has(n)) shared.add(n);
        seen.add(n);
    }
    for (const n of shared) seen.delete(n);
    return seen;
}

/** Element to the static class it is attached to, for every static class of `view`. */
function readOwners(view: DcnReadView, stc: DcnStc, owners: Map<string, string>): void {
    const own = (element: string, owner: string) => { if (!owners.has(element)) owners.set(element, owner); };
    const operationsOf = (id: string) => (stc.operation ?? []).flatMap(r => view.referenceTargets(id, r));
    for (const k of view.objects()) {
        const meta = view.metaclassOf(k);
        if (meta === undefined || !view.conformsTo(meta, stc.staticClass)) continue;
        own(k, k);
        for (const op of operationsOf(k)) own(op, k);
        for (const vp of view.referenceTargets(k, stc.viewpoints)) {
            own(vp, k);
            for (const dc of view.referenceTargets(vp, stc.dynamicClasses)) {
                own(dc, k);
                for (const op of operationsOf(dc)) own(op, k);
                for (const mon of stc.monitor !== undefined ? view.referenceTargets(dc, stc.monitor) : []) own(mon, k);
            }
        }
    }
}

/** The scopes of the expressions of a DCN model: see the module comment. Without `stc`, `ownerOf` knows nothing. */
export function dcnBareNameScopes(view: DcnReadView, binding: OntoBinding, stc?: DcnStc): DcnBareNameScopes {
    const owners = new Map<string, string>();
    if (stc !== undefined) readOwners(view, stc, owners);
    let elements: Set<string> | undefined;
    const features = new Map<string, ReadonlySet<string>>();
    const featuresOf = (owner: string): ReadonlySet<string> => {
        let f = features.get(owner);
        if (f === undefined) {
            f = new Set(featureClosure(view, binding, owner).features.map(x => view.nameOf(x)).filter((n): n is string => n !== undefined));
            features.set(owner, f);
        }
        return f;
    };
    return {
        ownerOf: element => owners.get(element),
        scope(owner, bound = []) {
            elements ??= dcnElementNames(view);
            return { features: featuresOf(owner), bound: new Set(bound), builtins: DCN_BUILTINS, elements };
        },
    };
}

/** The message of a bare name that resolves to nothing, after «The invariant of Flying reads» or a label. */
export function dcnBareNameMessage(name: string, ownerName: string): string {
    return `the bare name ${name}, which is no feature of ${ownerName}, no argument and no element of the model`;
}
