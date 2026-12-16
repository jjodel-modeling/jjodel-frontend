/**
 * The EBNF as an editable artifact (P-2026-12-08-2230; R-TXT-90..96, R-TXT-77): the delta from the metamodel of the last
 * applied EBNF text to the metamodel of the edited one, and the JjScript M2 lines that apply it. State-based, as
 * docs/discovery/discovery_2026-12-08_ebnf_editable_artifact.md Q1 adopts: both texts go through the inverse
 * (ebnfInverse.ts), and their metamodels are compared. No anchors (P-2026-12-05-2330 §2 stays for its lane).
 *
 * Matching, per kind: same name first; the remainder paired by structure. One class left on each side is a rename (a
 * name typed over); more, a pair whose feature names overlap by at least half and is the best on both sides. Features of
 * a matched class: same name, else one left of the same kind on each side, else the unique one of the same kind and type.
 * Enumerations as classes, on their literals. A matched element keeps its identity: its rename runs before the lines.
 *
 * P-2026-12-11-0030 (R-TXT-109, R-TXT-110, R-TXT-114): the renames the stored text is evidence of (ebnfAnchors.ts) pair
 * first, before the same name, so two names swapped are two renames; a literal is renamed only on that evidence. A tie
 * the structure cannot break stays a deletion and an addition, and its row says so (`detail`).
 *
 * Pure: no store, no UI. The run is ui/openTextualTab.tsx `applyEbnf`.
 */

import { metamodelScript } from './ebnfImport';
import type { TextAttribute, TextClass, TextEnumeration, TextMetamodel, TextReference } from './metamodel';

import type { RenameAnchors } from './ebnfAnchors';

/** The key of a metamodel's EBNF text in its `_state`: the last applied text (Q2), absent until one is stored. */
export const TEXTUAL_EBNF_KEY = 'textEbnf';

/** The EBNF text stored on the metamodel `metamodelId`, null when none (R-TXT-73: the canonical print stands for it). */
export function storedEbnf(lookup: Readonly<Record<string, any>>, metamodelId: string): string | null {
    const raw = lookup[metamodelId]?._state?.[TEXTUAL_EBNF_KEY];
    return typeof raw === 'string' ? raw : null;
}

export type DeltaKind = 'added' | 'renamed' | 'changed' | 'deleted';
export type DeltaElement = 'class' | 'enumeration' | 'feature' | 'literal';

/** One row of the preview. `name` is the element after the edit (before it, for a deletion); `from`, its old name. */
export interface DeltaEntry {
    readonly kind: DeltaKind;
    readonly element: DeltaElement;
    readonly name: string;
    readonly from?: string;
    readonly detail?: string;
    /** A feature renamed to the name the text gives it by default (R-TXT-127): the preview marks it `(derived)`. */
    readonly derived?: boolean;
}

/** A rename that keeps identity: `from` is the element's name before the edit (`C`, `E`, `C.f`), `to` its new simple name. */
export interface DeltaRename {
    readonly element: 'class' | 'enumeration' | 'feature';
    readonly from: string;
    readonly to: string;
}

/**
 * A property change of a matched element, applied through the L proxy after the lines (the JjScript `set` of these
 * properties does not run on M2: probe of P-2026-12-08-2230). `owner` is the class after the edit; `feature` its feature;
 * `value` a classifier name for `type`, class names for `superTypes`.
 */
export type DeltaSet =
    | { readonly owner: string; readonly feature?: undefined; readonly prop: 'abstract'; readonly value: boolean }
    | { readonly owner: string; readonly feature?: undefined; readonly prop: 'superTypes'; readonly value: readonly string[] }
    | { readonly owner: string; readonly feature: string; readonly prop: 'type'; readonly value: string }
    | { readonly owner: string; readonly feature: string; readonly prop: 'lowerBound' | 'upperBound'; readonly value: number }
    | { readonly owner: string; readonly feature: string; readonly prop: 'containment'; readonly value: boolean };

/** A literal renamed on the evidence of the text (R-TXT-109): `from` is `E.l` before the edit, `to` its new simple name. */
export interface DeltaLiteralRename {
    readonly from: string;
    readonly to: string;
}

export interface EbnfDelta {
    readonly entries: readonly DeltaEntry[];
    /** Run first, each element resolved by its name before the edit, then renamed in place. */
    readonly renames: readonly DeltaRename[];
    /** Run with `renames`, the literal resolved by its enumeration's and its own name before the edit (P-2026-12-11-0030). */
    readonly literalRenames?: readonly DeltaLiteralRename[];
    /** The JjScript M2 lines run after the renames: deletions, creations, then the new features. */
    readonly lines: readonly string[];
    /** The property changes, set after the lines, when every type they name exists. */
    readonly sets: readonly DeltaSet[];
    /** The elements deleted, by their name before the edit: `C`, `E`, `C.f`. What R-TXT-94 counts references to. */
    readonly deleted: { readonly classes: readonly string[]; readonly enumerations: readonly string[]; readonly features: readonly string[] };
    /** Names of new elements the script cannot spell (ebnfImport.ts `metamodelScript`): with one, nothing is applied. */
    readonly issues: readonly string[];
}

type Feature = (TextAttribute | TextReference) & { readonly kind: 'attribute' | 'reference' };

const featuresOf = (c: TextClass): Feature[] => [
    ...(c.attributes ?? []).map(a => ({ ...a, kind: 'attribute' as const })),
    ...(c.references ?? []).map(r => ({ ...r, kind: 'reference' as const })),
];

/** The share of `a` and `b` in common, over their union; 1 when both are empty. */
function overlap(a: readonly string[], b: readonly string[]): number {
    const x = new Set(a);
    const y = new Set(b);
    const union = new Set([...x, ...y]);
    if (union.size === 0) return 1;
    let common = 0;
    for (const v of x) if (y.has(v)) common++;
    return common / union.size;
}

/**
 * Pairs `before` with `after`: first the pairs of `pre` (the text's evidence) whose two ends exist and are free, then by
 * name, then the rest by `similarity`: one left on each side pair (unless `lone` is false); more pair when the score is
 * at least `threshold` and the best on both sides, strictly. Returns new name by old name. In `ties`, an element of
 * `before` left unpaired with the names of `after` it scored best on, at `threshold` or more: a tie, not a deletion.
 */
function pairNames<T extends { readonly name: string }>(before: readonly T[], after: readonly T[], similarity: (a: T, b: T) => number, threshold = 0.5,
                                                         pre?: ReadonlyMap<string, string>, ties?: Map<string, string[]>, lone = true): Map<string, string> {
    const out = new Map<string, string>();
    const beforeNames = new Set(before.map(x => x.name));
    const afterNames = new Set(after.map(x => x.name));
    const taken = new Set<string>();
    for (const [b, a] of pre ?? []) if (beforeNames.has(b) && afterNames.has(a) && !out.has(b) && !taken.has(a)) { out.set(b, a); taken.add(a); }
    for (const b of before) if (!out.has(b.name) && afterNames.has(b.name) && !taken.has(b.name)) { out.set(b.name, b.name); taken.add(b.name); }
    const lostB = before.filter(b => !out.has(b.name));
    const lostA = after.filter(a => !taken.has(a.name));
    if (lone && lostB.length === 1 && lostA.length === 1) {
        out.set(lostB[0].name, lostA[0].name);
        return out;
    }
    const best = (pool: readonly T[], score: (p: T) => number): T | null => {
        let top: T | null = null;
        let topScore = -1;
        let tie = false;
        for (const p of pool) {
            const s = score(p);
            if (s > topScore) { top = p; topScore = s; tie = false; } else if (s === topScore) tie = true;
        }
        return top && !tie && topScore >= threshold ? top : null;
    };
    for (const b of lostB) {
        const a = best(lostA, p => similarity(b, p));
        if (a && best(lostB, p => similarity(p, a)) === b) out.set(b.name, a.name);
    }
    if (ties) {
        const paired = new Set(out.values());
        const free = lostA.filter(a => !paired.has(a.name));
        for (const b of lostB) {
            if (out.has(b.name) || !free.length) continue;
            const top = Math.max(...free.map(a => similarity(b, a)));
            if (top >= threshold) ties.set(b.name, free.filter(a => similarity(b, a) === top).map(a => a.name));
        }
    }
    return out;
}

/** The detail of a deletion the structure could not tell from a rename (R-TXT-114). */
const tieDetail = (names: readonly string[] | undefined): { detail?: string } =>
    (names?.length ? { detail: `tie: as close to ${names.join(', ')}; no evidence in the text, so deleted and added` } : {});

const upperOf = (f: Feature): number => f.upper ?? (f.many ? -1 : 1);
const lowerOf = (f: Feature): number => f.lower ?? 0;
const bound = (n: number): string => (n < 0 ? '*' : String(n));

/** The delta from `before` to `after` (both as the inverse reads them). */
export function ebnfDelta(before: TextMetamodel, after: TextMetamodel, anchors?: RenameAnchors): EbnfDelta {
    const entries: DeltaEntry[] = [];
    const renames: DeltaRename[] = [];
    const literalRenames: DeltaLiteralRename[] = [];
    const deletions: string[] = [];
    const creations: string[] = [];
    const sets: DeltaSet[] = [];
    const deleted = { classes: [] as string[], enumerations: [] as string[], features: [] as string[] };
    const issues: string[] = [];

    // Enumerations.
    const enumTies = new Map<string, string[]>();
    const enumPairs = pairNames(before.enumerations, after.enumerations, (a, b) => overlap(a.literals, b.literals), 0.5, anchors?.enumerations, enumTies);
    const enumAfter = new Map(after.enumerations.map(e => [e.name, e]));
    const matchedEnums = new Set(enumPairs.values());
    for (const e of before.enumerations) {
        const to = enumPairs.get(e.name);
        if (to === undefined) {
            entries.push({ kind: 'deleted', element: 'enumeration', name: e.name, ...tieDetail(enumTies.get(e.name)) });
            deletions.push(`delete ${e.name}`);
            deleted.enumerations.push(e.name);
            continue;
        }
        if (to !== e.name) {
            entries.push({ kind: 'renamed', element: 'enumeration', name: to, from: e.name });
            renames.push({ element: 'enumeration', from: e.name, to });
        }
        const n = enumAfter.get(to)!;
        // Literals by name, or renamed on the evidence of the text only: a literal has no structure to match on.
        const litPre = new Map<string, string>();
        for (const [f, t] of anchors?.literals ?? []) {
            if (f.startsWith(`${e.name}.`) && t.startsWith(`${to}.`)) litPre.set(f.slice(e.name.length + 1), t.slice(to.length + 1));
        }
        const asNamed = (ls: readonly string[]) => ls.map(name => ({ name }));
        const litPairs = pairNames(asNamed(e.literals), asNamed(n.literals), () => 0, Infinity, litPre, undefined, false);
        const keptLits = new Set(litPairs.values());
        for (const l of e.literals) {
            const m = litPairs.get(l);
            if (m === undefined) {
                entries.push({ kind: 'deleted', element: 'literal', name: `${to}.${l}` });
                deletions.push(`delete ${to}.${l}`);
            } else if (m !== l) {
                entries.push({ kind: 'renamed', element: 'literal', name: `${to}.${m}`, from: `${e.name}.${l}` });
                literalRenames.push({ from: `${e.name}.${l}`, to: m });
            }
        }
        for (const l of n.literals) if (!keptLits.has(l)) {
            entries.push({ kind: 'added', element: 'literal', name: `${to}.${l}` });
            creations.push(`create literal ${l} in ${to}`);
        }
    }
    const newEnums: TextEnumeration[] = after.enumerations.filter(e => !matchedEnums.has(e.name));

    // Classes.
    const classTies = new Map<string, string[]>();
    const classPairs = pairNames(before.classes, after.classes, (a, b) => overlap(featuresOf(a).map(f => f.name), featuresOf(b).map(f => f.name)), 0.5, anchors?.classes, classTies);
    const classRename = new Map(classPairs);
    for (const [from, to] of enumPairs) classRename.set(from, to);
    const renamedType = (t: string): string => classRename.get(t) ?? t;
    const classAfter = new Map(after.classes.map(c => [c.name, c]));
    const matchedClasses = new Set(classPairs.values());
    const newClasses: TextClass[] = after.classes.filter(c => !matchedClasses.has(c.name));
    const featureLines: string[] = [];

    for (const c of before.classes) {
        const to = classPairs.get(c.name);
        if (to === undefined) {
            entries.push({ kind: 'deleted', element: 'class', name: c.name, ...tieDetail(classTies.get(c.name)) });
            deletions.push(`delete class ${c.name}`);
            deleted.classes.push(c.name);
            continue;
        }
        if (to !== c.name) {
            entries.push({ kind: 'renamed', element: 'class', name: to, from: c.name });
            renames.push({ element: 'class', from: c.name, to });
        }
        const n = classAfter.get(to)!;
        const why: string[] = [];
        if (!!c.isAbstract !== !!n.isAbstract) {
            why.push(n.isAbstract ? 'abstract' : 'concrete');
            sets.push({ owner: to, prop: 'abstract', value: !!n.isAbstract });
        }
        const supersBefore = (c.supers ?? []).map(renamedType);
        const supersAfter = n.supers ?? [];
        if (supersBefore.join(',') !== supersAfter.join(',')) {
            why.push(`supertypes ${supersAfter.length ? supersAfter.join(', ') : 'none'}`);
            sets.push({ owner: to, prop: 'superTypes', value: supersAfter });
        }
        if (why.length) entries.push({ kind: 'changed', element: 'class', name: to, detail: why.join('; ') });

        // Features of a matched class.
        const fb = featuresOf(c);
        const fa = featuresOf(n);
        const featurePre = new Map<string, string>();
        for (const [f, t] of anchors?.features ?? []) {
            if (f.startsWith(`${c.name}.`) && t.startsWith(`${to}.`)) featurePre.set(f.slice(c.name.length + 1), t.slice(to.length + 1));
        }
        const featureTies = new Map<string, string[]>();
        const featurePairs = pairNames(fb, fa, (x, y) => (x.kind === y.kind ? (renamedType(x.type) === y.type ? 1 : 0.5) : 0), 1, featurePre, featureTies);
        const fAfter = new Map(fa.map(f => [f.name, f]));
        const matchedF = new Set<string>();
        for (const f of fb) {
            const fto = featurePairs.get(f.name);
            const g = fto === undefined ? undefined : fAfter.get(fto);
            if (!g || g.kind !== f.kind) {
                entries.push({ kind: 'deleted', element: 'feature', name: `${c.name}.${f.name}`, ...tieDetail(featureTies.get(f.name)) });
                deletions.push(`delete ${f.kind} ${to}.${f.name}`);
                deleted.features.push(`${c.name}.${f.name}`);
                continue;
            }
            matchedF.add(g.name);
            if (g.name !== f.name) {
                entries.push({ kind: 'renamed', element: 'feature', name: `${to}.${g.name}`, from: `${c.name}.${f.name}` });
                renames.push({ element: 'feature', from: `${c.name}.${f.name}`, to: g.name });
            }
            const fwhy: string[] = [];
            const at = `${to}.${g.name}`;
            if (renamedType(f.type) !== g.type) { fwhy.push(`type ${g.type}`); sets.push({ owner: to, feature: g.name, prop: 'type', value: g.type }); }
            if (lowerOf(f) !== lowerOf(g)) { fwhy.push(`lower ${lowerOf(g)}`); sets.push({ owner: to, feature: g.name, prop: 'lowerBound', value: lowerOf(g) }); }
            if (upperOf(f) !== upperOf(g)) { fwhy.push(`upper ${bound(upperOf(g))}`); sets.push({ owner: to, feature: g.name, prop: 'upperBound', value: upperOf(g) }); }
            const cb = f.kind === 'reference' && !!(f as TextReference).containment;
            const ca = g.kind === 'reference' && !!(g as TextReference).containment;
            if (cb !== ca) { fwhy.push(ca ? 'containment' : 'reference'); sets.push({ owner: to, feature: g.name, prop: 'containment', value: ca }); }
            if (fwhy.length) entries.push({ kind: 'changed', element: 'feature', name: at, detail: fwhy.join('; ') });
        }
        for (const g of fa) if (!matchedF.has(g.name)) {
            entries.push({ kind: 'added', element: 'feature', name: `${to}.${g.name}` });
            featureLines.push(g.kind === 'attribute'
                ? `create attribute ${g.name} in ${to} type ${g.type} [${lowerOf(g)}..${bound(upperOf(g))}]`
                : `create ${(g as TextReference).containment ? 'containment' : 'reference'} ${g.name} in ${to} type ${g.type} [${lowerOf(g)}..${bound(upperOf(g))}]`);
        }
    }

    // New enumerations and classes: the import's own lines, their features last so every type is made.
    if (newEnums.length || newClasses.length) {
        const script = metamodelScript({ enumerations: newEnums, classes: newClasses });
        for (const e of newEnums) entries.push({ kind: 'added', element: 'enumeration', name: e.name });
        for (const c of newClasses) {
            entries.push({ kind: 'added', element: 'class', name: c.name });
            for (const f of featuresOf(c)) entries.push({ kind: 'added', element: 'feature', name: `${c.name}.${f.name}` });
        }
        issues.push(...script.issues.map(i => `${i.element}: ${i.message}`));
        // `metamodelScript` defers a supertype it has not made (a matched class among them) to a `C extends S` line.
        creations.push(...script.lines.filter(l => !l.startsWith('create attribute') && !/^create (containment|reference) /.test(l)));
        featureLines.push(...script.lines.filter(l => l.startsWith('create attribute') || /^create (containment|reference) /.test(l)));
    }

    return { entries, renames, literalRenames, lines: [...deletions, ...creations, ...featureLines], sets, deleted, issues };
}

/** Whether `delta` changes nothing. */
export const isEmptyDelta = (delta: EbnfDelta): boolean => delta.entries.length === 0;

/** What a deletion loses, for R-TXT-94: one row per kind of referrer, with how many there are. */
export interface LostReference {
    /** The deleted element, by its name before the edit. */
    readonly element: string;
    readonly what: 'instances' | 'values' | 'viewpoint rules' | 'semantics' | 'other languages';
    readonly count: number;
}

const word = (name: string): RegExp => new RegExp(`(^|[^A-Za-z0-9_])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z0-9_])`);

/**
 * The references the deletions of `deleted` would lose (R-TXT-94), read off the lookup: instances of a deleted class (M1
 * objects whose `instanceof` is its id), view elements whose `oclCondition` names it, semantics texts (`textSemantics` of
 * any metamodel) that name it, features of other metamodels typed by it; for a deleted feature, the values instances
 * hold in it. `ids` are the metamodel's element ids before the edit (syntaxRecord.ts `elementIdsOf`).
 */
export function deletionReferences(lookup: Readonly<Record<string, any>>, deleted: EbnfDelta['deleted'],
                                   ids: { readonly classes: Readonly<Record<string, string>>; readonly enums: Readonly<Record<string, string>>;
                                          readonly features: Readonly<Record<string, { readonly owner: string; readonly name: string }>> }): LostReference[] {
    const out: LostReference[] = [];
    const idOf = (m: Readonly<Record<string, string>>, name: string): string | undefined => Object.keys(m).find(k => m[k] === name);
    const own = new Set(Object.keys(ids.features));
    const all = Object.values(lookup);
    const push = (element: string, what: LostReference['what'], count: number): void => { if (count > 0) out.push({ element, what, count }); };
    const classifier = (name: string, id: string | undefined, instances: boolean): void => {
        const re = word(name);
        if (id && instances) push(name, 'instances', all.filter(o => o?.className === 'DObject' && o.instanceof === id).length);
        push(name, 'viewpoint rules', all.filter(o => o?.className === 'DViewElement' && typeof o.oclCondition === 'string' && re.test(o.oclCondition)).length);
        push(name, 'semantics', all.filter(o => o?.className === 'DModel' && typeof o._state?.textSemantics === 'string' && re.test(o._state.textSemantics)).length);
        if (id) push(name, 'other languages', all.filter(o => (o?.className === 'DReference' || o?.className === 'DAttribute') && o.type === id && !own.has(o.id)).length);
    };
    for (const c of deleted.classes) classifier(c, idOf(ids.classes, c), true);
    for (const e of deleted.enumerations) classifier(e, idOf(ids.enums, e), false);
    for (const f of deleted.features) {
        const [owner, name] = f.split('.');
        const fid = Object.keys(ids.features).find(k => ids.features[k].owner === owner && ids.features[k].name === name);
        if (fid) push(f, 'values', all.filter(o => o?.className === 'DValue' && o.instanceof === fid && Array.isArray(o.values) && o.values.some((v: unknown) => v !== null && v !== undefined && v !== '')).length);
    }
    return out;
}
