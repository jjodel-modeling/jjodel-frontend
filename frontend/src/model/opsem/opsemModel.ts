/**
 * opsemModel: the M1 model as the semantics reads it (memo §4.1): the objects `parseText` returns, their owner and
 * place in an ordered containment slot, the roots, the preorder, and class conformance on the metamodel. Pure.
 */

import { classAncestors, classFeatures } from '../../codegen/textual/metamodel';
import type { TextClass, TextFeature, TextMetamodel, TextObject } from '../../codegen/textual/metamodel';

/** Where an object sits: the owner, the containment feature, the index in it, and whether that slot is a block. */
export interface OpsemPlace {
    readonly owner: string;
    readonly feature: string;
    readonly index: number;
    readonly many: boolean;
}

export interface OpsemModel {
    readonly mm: TextMetamodel;
    readonly objects: ReadonlyMap<string, TextObject>;
    readonly place: ReadonlyMap<string, OpsemPlace>;
    /** Containment roots, in the order of the objects. */
    readonly roots: readonly string[];
    /** Every object reachable from the roots, an owner before its content, slots in feature order then index. */
    readonly preorder: readonly string[];
    readonly hasClass: (name: string) => boolean;
    /** `sub` is `sup` or inherits from it. */
    readonly isA: (sub: string, sup: string) => boolean;
    /** The features of a class, own and inherited (R-TXT-1 order). */
    readonly features: (cls: string) => readonly TextFeature[];
    /** The class itself and every class that inherits from it. */
    readonly descendants: (cls: string) => readonly string[];
    /** The number of ancestors of a class: a more specific class has more. */
    readonly depth: (cls: string) => number;
}

const idsOf = (v: unknown): string[] => (Array.isArray(v) ? v : v == null ? [] : [v]).filter((x): x is string => typeof x === 'string');

export function opsemModel(mm: TextMetamodel, objects: readonly TextObject[]): OpsemModel {
    const byName = new Map<string, TextClass>(mm.classes.map(c => [c.name, c]));
    const ancestors = new Map<string, Set<string>>();
    const featureCache = new Map<string, readonly TextFeature[]>();
    const ancestorsOf = (cls: string): Set<string> => {
        let s = ancestors.get(cls);
        if (!s) {
            const c = byName.get(cls);
            s = new Set(c ? classAncestors(mm, c).map(a => a.name) : []);
            ancestors.set(cls, s);
        }
        return s;
    };
    const isA = (sub: string, sup: string): boolean => sub === sup || ancestorsOf(sub).has(sup);
    const features = (cls: string): readonly TextFeature[] => {
        let f = featureCache.get(cls);
        if (!f) {
            const c = byName.get(cls);
            f = c ? classFeatures(mm, c) : [];
            featureCache.set(cls, f);
        }
        return f;
    };

    const byId = new Map(objects.map(o => [o.id, o]));
    const place = new Map<string, OpsemPlace>();
    for (const o of objects) {
        for (const f of features(o.cls)) {
            if (f.kind !== 'containment') continue;
            idsOf(o.slots[f.name]).forEach((id, index) => {
                if (byId.has(id) && !place.has(id)) place.set(id, { owner: o.id, feature: f.name, index, many: f.many });
            });
        }
    }
    const roots = objects.filter(o => !place.has(o.id)).map(o => o.id);
    const preorder: string[] = [];
    const seen = new Set<string>();
    const visit = (id: string): void => {
        if (seen.has(id)) return;
        seen.add(id);
        preorder.push(id);
        const o = byId.get(id)!;
        for (const f of features(o.cls)) {
            if (f.kind !== 'containment') continue;
            for (const c of idsOf(o.slots[f.name])) if (place.get(c)?.owner === id) visit(c);
        }
    };
    roots.forEach(visit);

    return {
        mm, objects: byId, place, roots, preorder,
        hasClass: name => byName.has(name),
        isA,
        features,
        descendants: cls => mm.classes.filter(c => isA(c.name, cls)).map(c => c.name),
        depth: cls => ancestorsOf(cls).size,
    };
}
