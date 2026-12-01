/**
 * The satisfiable classifications of one DCN viewpoint (R-DCN-47, P-2026-11-28-1800).
 *
 * Given the invariants of the dynamic classes of a viewpoint and a finite domain
 * for every place they read (R-DCN-48), `classificationSpace` returns every set
 * of classes whose invariants can hold together while the others fail, each
 * with a witness valuation. `dcn_to_esm` builds one state per such set.
 *
 * ── Exact by construction ────────────────────────────────────────────────────
 *
 * The atoms of the invariants are their maximal subexpressions without `and`,
 * `or`, `not`, `implies` or `if`. When every atom compares one place with a
 * literal, is a place, or is a literal, a range place is enumerated only on its
 * representatives: its bounds, and around every constant c it is compared with
 * the integers just below, at and just above c, clipped to the range. Two values
 * between consecutive thresholds satisfy the same atoms, so every region of the
 * range has a representative and the enumeration is exact. Booleans take both
 * values, enums every literal. Any other atom (two places, arithmetic over
 * places, a navigation, a call) falls back to the full product of the domains,
 * up to `CLASSIFICATION_SPACE_CAP` valuations; above it the result is a defect.
 * Nothing is sampled.
 *
 * ── Evaluation ───────────────────────────────────────────────────────────────
 *
 * Every invariant is evaluated by the guard evaluator (`evaluateGuard`, the
 * simulator's path) on a context whose root names are plain objects carrying
 * the valuation: `self.f` reads a property of `self`, `r.[a]` reads the
 * valuation through `stateAccess`. An invariant that throws, reads a name that
 * does not exist, or returns a non-boolean is a defect, never a false.
 *
 * Pure: no input is mutated. The witness maps are keyed by the caller's own
 * `JjelPlace` objects from `domains`, so `witness.get(key)` works with them.
 */

import { EvaluationContext } from '../../jjel/evaluator';
import type { JjelValue } from '../../jjel/evaluator';
import type { JjelExpression } from '../../jjel/types/ast';
import { printJjel, readsOf, samePlace, placeText } from '../../jjel/transform';
import type { JjelPlace } from '../../jjel/transform';
import { evaluateGuard } from '../simulation/guardEvaluator';
import type { CompiledGuard } from '../simulation/guardEvaluator';

/** The finite domain of one place. A range is the integers from `min` to `max`, both included. */
export type PlaceDomain =
    | { kind: 'boolean' }
    | { kind: 'enum'; literals: string[] }
    | { kind: 'range'; min: number; max: number };

export interface ClassificationSpaceInput {
    classes: Array<{ name: string; invariant: JjelExpression }>;
    domains: Map<JjelPlace, PlaceDomain>;
    overlapping: boolean;
    complete: boolean;
}

export type PlaceValue = boolean | string | number;

export interface Classification {
    /** The sorted names of the classes whose invariant holds. */
    classes: string[];
    /**
     * `unclassified`: the empty set in a complete viewpoint. `ambiguous`: more
     * than one class in a non-overlapping viewpoint. `classified` otherwise,
     * the empty set of an incomplete viewpoint included.
     */
    kind: 'classified' | 'unclassified' | 'ambiguous';
    /** A valuation of every place the invariants read on which exactly `classes` hold. */
    witness: Map<JjelPlace, PlaceValue>;
}

export interface ClassificationSpace {
    kind: 'space';
    /** By number of classes, then by names; the empty set last. */
    classifications: Classification[];
    /** `representatives`: the exact reduced enumeration; `product`: the full product of the domains. */
    method: 'representatives' | 'product';
    /** The valuations evaluated. */
    valuations: number;
}

export interface ClassificationSpaceDefect {
    kind: 'defect';
    reason: 'no-domain' | 'bad-domain' | 'too-large' | 'evaluation';
    detail: string;
    /** `no-domain`, `bad-domain`: the place. */
    place?: JjelPlace;
    /** `too-large`: the first atom outside the representative form, when that is why the product was needed. */
    atom?: JjelExpression;
    /** `too-large`: the number of valuations the enumeration would need. */
    size?: number;
    /** `evaluation`: the class whose invariant failed, and the valuation. */
    className?: string;
    valuation?: Map<JjelPlace, PlaceValue>;
}

/** The most valuations either enumeration evaluates. */
export const CLASSIFICATION_SPACE_CAP = 200_000;

const COMPARISONS: ReadonlySet<string> = new Set(['==', '!=', '<', '<=', '>', '>=']);

/** The atoms of `e`: its maximal subexpressions without `and`, `or`, `not`, `implies`, `if`. */
function atomsOf(e: JjelExpression, out: JjelExpression[] = []): JjelExpression[] {
    if (e.type === 'Binary' && (e.operator === 'and' || e.operator === 'or')) { atomsOf(e.left, out); atomsOf(e.right, out); }
    else if (e.type === 'Unary' && e.operator === 'not') atomsOf(e.operand, out);
    else if (e.type === 'Implies') { atomsOf(e.left, out); atomsOf(e.right, out); }
    else if (e.type === 'IfThenElse') {
        atomsOf(e.condition, out); atomsOf(e.thenBranch, out);
        if (e.elseBranch !== null) atomsOf(e.elseBranch, out);
    } else out.push(e);
    return out;
}

/** The place `e` is at top level (outside any binder), as `readsOf` reads it. */
function asPlace(e: JjelExpression): JjelPlace | null {
    const isShape = ((e.type === 'MemberAccess' || e.type === 'NullSafeMemberAccess') && e.object.type === 'Identifier' && e.object.name === 'self')
        || (e.type === 'StateAccess' && e.object.type === 'Identifier');
    if (!isShape) return null;
    const r = readsOf(e);
    return r.length === 1 ? r[0] : null;
}

/** The literal value of `e`: a literal, or `-` before a numeric literal. */
function asConstant(e: JjelExpression): { value: unknown } | null {
    if (e.type === 'Literal') return { value: e.value };
    if (e.type === 'Unary' && e.operator === '-' && e.operand.type === 'Literal' && typeof e.operand.value === 'number') {
        return { value: -e.operand.value };
    }
    return null;
}

/** Index of `p` among `keys`, by place equality. */
const indexOfPlace = (keys: readonly JjelPlace[], p: JjelPlace): number => keys.findIndex(k => samePlace(k, p));

function domainSize(d: PlaceDomain): number {
    return d.kind === 'boolean' ? 2 : d.kind === 'enum' ? d.literals.length : d.max - d.min + 1;
}

function fullValues(d: PlaceDomain): PlaceValue[] {
    if (d.kind === 'boolean') return [false, true];
    if (d.kind === 'enum') return [...d.literals];
    const out: number[] = [];
    for (let v = d.min; v <= d.max; v++) out.push(v);
    return out;
}

function badDomain(d: PlaceDomain): string | null {
    if (d.kind === 'enum') return d.literals.length === 0 ? 'an enum domain with no literal' : null;
    if (d.kind === 'range') {
        if (!Number.isInteger(d.min) || !Number.isInteger(d.max)) return `a range with a bound that is not an integer (${d.min}..${d.max})`;
        if (d.min > d.max) return `an empty range (${d.min}..${d.max})`;
    }
    return null;
}

/** Sorted names, compared element by element; shorter first on a common prefix. */
function compareNames(a: readonly string[], b: readonly string[]): number {
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
        if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
    }
    return a.length - b.length;
}

export function classificationSpace(input: ClassificationSpaceInput): ClassificationSpace | ClassificationSpaceDefect {
    const domainKeys = [...input.domains.keys()];

    // The places read, in order of first occurrence across the classes, each resolved to the caller's key.
    const places: JjelPlace[] = [];
    const domains: PlaceDomain[] = [];
    for (const c of input.classes) {
        for (const p of readsOf(c.invariant)) {
            if (indexOfPlace(places, p) >= 0) continue;
            const k = indexOfPlace(domainKeys, p);
            if (k < 0) {
                return { kind: 'defect', reason: 'no-domain', place: p, detail: `${placeText(p)}, read by the invariant of ${c.name}, has no domain` };
            }
            const d = input.domains.get(domainKeys[k])!;
            const bad = badDomain(d);
            if (bad !== null) return { kind: 'defect', reason: 'bad-domain', place: p, detail: `${placeText(p)} has ${bad}` };
            places.push(domainKeys[k]);
            domains.push(d);
        }
    }
    if (places.some(p => p.kind === 'slot' && p.feature === 'id') && places.some(p => p.kind === 'state' && p.root === 'self')) {
        return { kind: 'defect', reason: 'bad-domain', detail: 'a slot named id beside a state access on self: the state access reads self.id' };
    }

    // The atoms, and for each range place the constants it is compared with.
    const constants: Array<Set<number>> = places.map(() => new Set());
    let offender: JjelExpression | null = null;
    for (const c of input.classes) {
        for (const a of atomsOf(c.invariant)) {
            if (offender !== null) break;
            if (asConstant(a) !== null || asPlace(a) !== null) continue;
            if (a.type === 'Binary' && COMPARISONS.has(a.operator)) {
                const lp = asPlace(a.left), rp = asPlace(a.right);
                const lc = asConstant(a.left), rc = asConstant(a.right);
                const place = lp !== null && rc !== null ? lp : rp !== null && lc !== null ? rp : null;
                const constant = lp !== null && rc !== null ? rc : rp !== null && lc !== null ? lc : null;
                if (place !== null && constant !== null) {
                    const i = indexOfPlace(places, place);
                    const d = domains[i];
                    if (d.kind !== 'range') continue;
                    if (typeof constant.value === 'number' && Number.isFinite(constant.value)) {
                        constants[i].add(constant.value);
                        continue;
                    }
                }
            }
            offender = a;
        }
    }

    let method: ClassificationSpace['method'];
    let values: PlaceValue[][];
    if (offender === null) {
        method = 'representatives';
        values = domains.map((d, i) => {
            if (d.kind !== 'range') return fullValues(d);
            const reps = new Set<number>([d.min, d.max]);
            for (const c of constants[i]) {
                for (const v of [Math.floor(c) - 1, Math.floor(c), Math.ceil(c), Math.ceil(c) + 1]) {
                    if (v >= d.min && v <= d.max) reps.add(v);
                }
            }
            return [...reps].sort((x, y) => x - y);
        });
    } else {
        method = 'product';
        values = [];
    }

    const size = (method === 'product' ? domains.map(domainSize) : values.map(v => v.length)).reduce((x, y) => x * y, 1);
    if (size > CLASSIFICATION_SPACE_CAP) {
        return {
            kind: 'defect', reason: 'too-large', size,
            ...(offender !== null ? { atom: offender } : {}),
            detail: offender !== null
                ? `the atom ${printJjel(offender)} is not a comparison of one place with a literal, and the full product of the domains has ${size} valuations (cap ${CLASSIFICATION_SPACE_CAP})`
                : `the representatives have ${size} valuations (cap ${CLASSIFICATION_SPACE_CAP})`,
        };
    }
    if (method === 'product') values = domains.map(fullValues);

    const guards: CompiledGuard[] = input.classes.map(c => ({ source: printJjel(c.invariant), expr: c.invariant, diagnostics: [], defect: null }));
    const roots = new Set<string>(places.map(p => (p.kind === 'slot' ? 'self' : p.root)));
    roots.add('self');

    const found = new Map<string, Classification>();
    const index = places.map(() => 0);
    let valuations = 0;
    for (;;) {
        const current = places.map((_, i) => values[i][index[i]]);
        valuations++;

        // The roots: plain objects, `self` with its slots; state accesses read `current` by root and attribute.
        const objects: Record<string, Record<string, JjelValue>> = {};
        for (const r of roots) objects[r] = { id: `\u0000${r}`, name: r };
        places.forEach((p, i) => { if (p.kind === 'slot') objects.self[p.feature] = current[i] as JjelValue; });
        const ctx = new EvaluationContext(objects as Record<string, JjelValue>);
        ctx.stateAccess = {
            read: (elementId, attr) => {
                const i = places.findIndex(p => p.kind === 'state' && `\u0000${p.root}` === elementId && p.attribute === attr);
                return i < 0 ? undefined : (current[i] as JjelValue);
            },
            readPresentation: () => undefined,
        };

        const holding: string[] = [];
        for (let k = 0; k < guards.length; k++) {
            const out = evaluateGuard(guards[k], ctx);
            if (out.kind === 'defect') {
                const valuation = new Map(places.map((p, i) => [p, current[i]] as [JjelPlace, PlaceValue]));
                const shown = places.map((p, i) => `${placeText(p)} = ${JSON.stringify(current[i])}`).join(', ');
                return {
                    kind: 'defect', reason: 'evaluation', className: input.classes[k].name, valuation,
                    detail: `the invariant of ${input.classes[k].name} is not a boolean on ${shown || 'the empty valuation'}: ${out.reason}: ${out.detail}`,
                };
            }
            if (out.kind === 'true') holding.push(input.classes[k].name);
        }
        holding.sort();
        const key = JSON.stringify(holding);
        if (!found.has(key)) {
            const kind: Classification['kind'] = holding.length === 0 && input.complete ? 'unclassified'
                : holding.length > 1 && !input.overlapping ? 'ambiguous' : 'classified';
            found.set(key, { classes: holding, kind, witness: new Map(places.map((p, i) => [p, current[i]] as [JjelPlace, PlaceValue])) });
        }

        // Next valuation: the last place varies fastest.
        let i = places.length - 1;
        while (i >= 0 && ++index[i] === values[i].length) { index[i] = 0; i--; }
        if (i < 0) break;
    }

    const classifications = [...found.values()].sort((a, b) => {
        if ((a.classes.length === 0) !== (b.classes.length === 0)) return a.classes.length === 0 ? 1 : -1;
        return a.classes.length - b.classes.length || compareNames(a.classes, b.classes);
    });
    return { kind: 'space', classifications, method, valuations };
}
