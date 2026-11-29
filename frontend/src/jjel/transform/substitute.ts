/**
 * Places, substitution and reads over JjEL ASTs (R-DCN-46, P-2026-11-28-1630).
 *
 * A place is what an action writes and a condition reads: a slot of `self`
 * (`self.f`) or a state access on a root name (`self.[x]`, `model.[i]`). It is
 * a typed key, never a string. `substitute` replaces places by expressions,
 * `readsOf` lists the places an expression reads. Both respect binders: inside
 * a lambda, forall or exists that rebinds a root name, that name is not the
 * outer one and nothing rooted at it is a place.
 *
 * `self?.f` is read as the place `self.f`: `self` is never null, so the two
 * read the same slot. A slot read through an implicit receiver (a bare `f`, or
 * a name of the context of `with ... do`) is not a place here, as in
 * `dcnWellFormedness.ts`; a substitution under `with ... do` is refused when
 * the replacement has a free name, since the context may bind it.
 *
 * Pure: no input is mutated, and every returned tree is new.
 */

import { JjelExpression, JjelAction, ASTLocation } from '../types';
import { printJjel } from './print';

/** `self.<feature>`, or `<root>.[<attribute>]` with `root` a name (`self`, `model`, ...). */
export type JjelPlace =
    | { readonly kind: 'slot'; readonly feature: string }
    | { readonly kind: 'state'; readonly root: string; readonly attribute: string };

export const slotPlace = (feature: string): JjelPlace => ({ kind: 'slot', feature });
export const statePlace = (root: string, attribute: string): JjelPlace => ({ kind: 'state', root, attribute });

/** The text of a place, as JjEL writes it. */
export function placeText(p: JjelPlace): string {
    return p.kind === 'slot' ? `self.${p.feature}` : `${p.root}.[${p.attribute}]`;
}

export const samePlace = (a: JjelPlace, b: JjelPlace): boolean =>
    a.kind === 'slot' ? b.kind === 'slot' && a.feature === b.feature
        : b.kind === 'state' && a.root === b.root && a.attribute === b.attribute;

/** A map from places to replacement expressions. The key type is `JjelPlace`; its encoding is internal. */
export class SubstitutionMap {
    private readonly entries = new Map<string, { place: JjelPlace; value: JjelExpression }>();

    constructor(pairs?: Iterable<readonly [JjelPlace, JjelExpression]>) {
        if (pairs) for (const [p, v] of pairs) this.set(p, v);
    }

    private static encode(p: JjelPlace): string {
        return p.kind === 'slot' ? `slot\u0000${p.feature}` : `state\u0000${p.root}\u0000${p.attribute}`;
    }

    set(place: JjelPlace, value: JjelExpression): this {
        this.entries.set(SubstitutionMap.encode(place), { place, value });
        return this;
    }

    get(place: JjelPlace): JjelExpression | undefined {
        return this.entries.get(SubstitutionMap.encode(place))?.value;
    }

    has(place: JjelPlace): boolean {
        return this.entries.has(SubstitutionMap.encode(place));
    }

    get size(): number {
        return this.entries.size;
    }

    places(): JjelPlace[] {
        return [...this.entries.values()].map(e => e.place);
    }
}

// ============================================
// THE ONE WALKER
// ============================================

/** A direct subexpression: the names its parent binds over it, and whether it is the body of `with ... do`. */
interface Child {
    readonly expr: JjelExpression;
    readonly binds: readonly string[];
    readonly withBody: boolean;
}

const plain = (expr: JjelExpression): Child => ({ expr, binds: [], withBody: false });

function assertNever(e: never): never {
    throw new Error(`jjel/transform: unknown node kind '${(e as { type?: string } | null)?.type ?? String(e)}'`);
}

const copyLocation = (l: ASTLocation | undefined): ASTLocation | undefined =>
    l === undefined ? undefined : { start: { ...l.start }, end: { ...l.end } };

/**
 * `e` with every direct subexpression `c` replaced by `f(c)`, as a new node;
 * `f` is called on the children in the order of `children(e)`. Locations are copied.
 */
function rebuild(e: JjelExpression, f: (c: Child) => JjelExpression): JjelExpression {
    const loc = copyLocation(e.location);
    const at = <T extends JjelExpression>(n: T): T => (loc === undefined ? n : { ...n, location: loc });
    const g = (expr: JjelExpression) => f(plain(expr));
    switch (e.type) {
        case 'Literal': return at({ type: 'Literal', value: e.value, dataType: e.dataType });
        case 'Identifier': return at({ type: 'Identifier', name: e.name });
        case 'Binary': return at({ type: 'Binary', operator: e.operator, left: g(e.left), right: g(e.right) });
        case 'Unary': return at({ type: 'Unary', operator: e.operator, operand: g(e.operand) });
        case 'MemberAccess': return at({ type: 'MemberAccess', object: g(e.object), property: e.property });
        case 'NullSafeMemberAccess': return at({ type: 'NullSafeMemberAccess', object: g(e.object), property: e.property });
        case 'MethodCall': {
            const object = g(e.object);
            return at({ type: 'MethodCall', object, method: e.method, args: e.args.map(g) });
        }
        case 'NullSafeMethodCall': {
            const object = g(e.object);
            return at({ type: 'NullSafeMethodCall', object, method: e.method, args: e.args.map(g) });
        }
        case 'FunctionCall': return at({ type: 'FunctionCall', name: e.name, args: e.args.map(g) });
        case 'IfThenElse': {
            const condition = g(e.condition);
            const thenBranch = g(e.thenBranch);
            return at({ type: 'IfThenElse', condition, thenBranch, elseBranch: e.elseBranch === null ? null : g(e.elseBranch) });
        }
        case 'NullCoalesce': return at({ type: 'NullCoalesce', left: g(e.left), right: g(e.right) });
        case 'IsType': return at({ type: 'IsType', expression: g(e.expression), targetType: e.targetType });
        case 'Implies': return at({ type: 'Implies', left: g(e.left), right: g(e.right) });
        case 'Lambda': return at({ type: 'Lambda', params: [...e.params], body: f({ expr: e.body, binds: e.params, withBody: false }) });
        case 'ArrayLiteral': return at({ type: 'ArrayLiteral', elements: e.elements.map(g) });
        case 'InterpolatedString':
            return at({
                type: 'InterpolatedString',
                parts: e.parts.map(p => (p.kind === 'text' ? { kind: 'text' as const, value: p.value } : { kind: 'expression' as const, expr: g(p.expr) })),
            });
        case 'ForAll': {
            const collection = g(e.collection);
            const bound = (x: JjelExpression | undefined) => (x === undefined ? undefined : f({ expr: x, binds: [e.variable], withBody: false }));
            const filter = bound(e.filter);
            const projection = bound(e.projection);
            return at({
                type: 'ForAll', variable: e.variable, collection,
                ...(filter !== undefined ? { filter } : {}), ...(projection !== undefined ? { projection } : {}),
            });
        }
        case 'Exists': {
            const collection = g(e.collection);
            return at({ type: 'Exists', variable: e.variable, collection, predicate: f({ expr: e.predicate, binds: [e.variable], withBody: false }) });
        }
        case 'WithDo': {
            const context = g(e.context);
            return at({ type: 'WithDo', context, body: f({ expr: e.body, binds: [], withBody: true }) });
        }
        case 'IndexAccess': {
            const object = g(e.object);
            return at({ type: 'IndexAccess', object, index: g(e.index) });
        }
        case 'ObjectLiteral': return at({ type: 'ObjectLiteral', entries: e.entries.map(en => ({ key: en.key, value: g(en.value) })) });
        case 'StateAccess': return at({ type: 'StateAccess', object: g(e.object), attribute: e.attribute });
        case 'ClassificationTest': return at({ type: 'ClassificationTest', object: g(e.object), viewpoint: e.viewpoint, dynamicClass: e.dynamicClass });
        default: return assertNever(e);
    }
}

/**
 * `e` with every direct subexpression mapped by `f`, as a new node: `binds` are
 * the names `e` binds over that child (a lambda's parameters, the variable of a
 * forall or exists), `withBody` marks the body of `with ... do`. The walk of
 * `qualify.ts` (R-DCN-54) rides on it, so the binders are tracked in one place.
 */
export function mapJjelChildren(
    e: JjelExpression,
    f: (child: JjelExpression, binds: readonly string[], withBody: boolean) => JjelExpression,
): JjelExpression {
    return rebuild(e, c => f(c.expr, c.binds, c.withBody));
}

/** The direct subexpressions of `e`, left to right. */
function children(e: JjelExpression): Child[] {
    const out: Child[] = [];
    rebuild(e, c => { out.push(c); return c.expr; });
    return out;
}

/** A deep copy of `e`. */
export function cloneJjel(e: JjelExpression): JjelExpression {
    return rebuild(e, c => cloneJjel(c.expr));
}

// ============================================
// PLACES, FREE NAMES
// ============================================

/** The place `e` is, if its root name is free here (`bound` holds the names bound above `e`). */
function placeOf(e: JjelExpression, bound: ReadonlySet<string>): JjelPlace | null {
    if ((e.type === 'MemberAccess' || e.type === 'NullSafeMemberAccess')
        && e.object.type === 'Identifier' && e.object.name === 'self' && !bound.has('self')) {
        return slotPlace(e.property);
    }
    if (e.type === 'StateAccess' && e.object.type === 'Identifier' && !bound.has(e.object.name)) {
        return statePlace(e.object.name, e.attribute);
    }
    return null;
}

/** The names `e` reads free: identifiers and the callees of function calls, which may be bound lambdas. */
function freeNames(e: JjelExpression, bound: ReadonlySet<string> = new Set(), out: Set<string> = new Set()): Set<string> {
    if (e.type === 'Identifier' && !bound.has(e.name)) out.add(e.name);
    if (e.type === 'FunctionCall' && !bound.has(e.name)) out.add(e.name);
    for (const c of children(e)) freeNames(c.expr, c.binds.length ? new Set([...bound, ...c.binds]) : bound, out);
    return out;
}

/** The places `e` reads, in order of first occurrence, each once. */
export function readsOf(e: JjelExpression): JjelPlace[] {
    const out: JjelPlace[] = [];
    const go = (x: JjelExpression, bound: ReadonlySet<string>): void => {
        const p = placeOf(x, bound);
        if (p !== null) {
            if (!out.some(q => samePlace(p, q))) out.push(p);
            return;
        }
        for (const c of children(x)) go(c.expr, c.binds.length ? new Set([...bound, ...c.binds]) : bound);
    };
    go(e, new Set());
    return out;
}

// ============================================
// SUBSTITUTION
// ============================================

/**
 * `e` with every free occurrence of a place of `map` replaced by a copy of its
 * expression, simultaneously: a replacement is never substituted again. Throws
 * when a replacement would be captured: a binder above the occurrence binds a
 * name the replacement reads free, or the occurrence is in the body of
 * `with ... do` and the replacement reads any name free.
 */
export function substitute(e: JjelExpression, map: SubstitutionMap): JjelExpression {
    const free = new Map<JjelExpression, Set<string>>();
    const freeOf = (v: JjelExpression) => {
        let s = free.get(v);
        if (s === undefined) { s = freeNames(v); free.set(v, s); }
        return s;
    };
    const go = (x: JjelExpression, bound: ReadonlySet<string>, inWith: boolean): JjelExpression => {
        const p = map.size > 0 ? placeOf(x, bound) : null;
        const value = p !== null ? map.get(p) : undefined;
        if (p !== null && value !== undefined) {
            const names = freeOf(value);
            for (const n of names) {
                if (bound.has(n)) {
                    throw new Error(`substitute: replacing ${placeText(p)} by ${printJjel(value)} would capture '${n}', bound by an enclosing lambda, forall or exists`);
                }
            }
            if (inWith && names.size > 0) {
                throw new Error(`substitute: replacing ${placeText(p)} by ${printJjel(value)} inside 'with ... do' would let its context capture '${[...names][0]}'`);
            }
            return cloneJjel(value);
        }
        return rebuild(x, c => go(c.expr, c.binds.length ? new Set([...bound, ...c.binds]) : bound, inWith || c.withBody));
    };
    return go(e, new Set(), false);
}

// ============================================
// ACTIONS, FREE NAMES (P-2026-11-28-2325)
// ============================================

/** The place an action target is, when its receiver is a name: `self.f`, `self.[x]`, `x.[a]`. */
function targetPlace(t: JjelAction['target']): JjelPlace | null {
    if (t.object.type !== 'Identifier') return null;
    if (t.type === 'SlotTarget') return t.object.name === 'self' ? slotPlace(t.attribute) : null;
    return statePlace(t.object.name, t.attribute);
}

/**
 * `a` with its value substituted by `map`, as `substitute` does, and its target
 * rewritten. When the target is a place of `targets` (by default `map`), it
 * becomes the place its replacement is: `x.[a]` gives a state-access target,
 * `<expr>.f` a slot target; any other replacement is an error, since nothing
 * else can be written. Otherwise the receiver of the target is substituted by
 * `map`. Throws as `substitute` does.
 */
export function substituteAction(a: JjelAction, map: SubstitutionMap, targets: SubstitutionMap = map): JjelAction {
    const value = substitute(a.value, map);
    const t = a.target;
    const loc = copyLocation(t.location);
    const p = targetPlace(t);
    const r = p !== null ? targets.get(p) : undefined;
    let target: JjelAction['target'];
    if (p !== null && r !== undefined) {
        if (r.type === 'StateAccess') {
            target = { type: 'StateAccess', object: cloneJjel(r.object), attribute: r.attribute };
        } else if (r.type === 'MemberAccess') {
            target = { type: 'SlotTarget', object: cloneJjel(r.object), attribute: r.property };
        } else {
            throw new Error(`substituteAction: ${placeText(p)} is written and its replacement ${printJjel(r)} is not a place`);
        }
    } else {
        const object = substitute(t.object, map);
        target = t.type === 'SlotTarget'
            ? { type: 'SlotTarget', object, attribute: t.attribute }
            : { type: 'StateAccess', object, attribute: t.attribute };
    }
    if (loc !== undefined) target.location = loc;
    const actionLoc = copyLocation(a.location);
    return actionLoc === undefined ? { target, value } : { target, value, location: actionLoc };
}

/** What `renameFree` puts for a free name: a new name, an expression, or `undefined` to keep the name. */
export type JjelRenaming =
    | ReadonlyMap<string, string | JjelExpression>
    | ((name: string) => string | JjelExpression | undefined);

/**
 * `e` with every free identifier that `renames` maps replaced, simultaneously:
 * by the identifier of the new name, or by a copy of the expression. This covers
 * bare names and the roots of state accesses, member accesses and calls; not the
 * callee of a function call, nor a type, viewpoint or dynamic-class name, which
 * are not identifiers. A function is called once per free occurrence, in the
 * order of the walk. Throws when a binder above the occurrence binds a name the
 * replacement reads free, and on any replacement inside the body of
 * `with ... do`, whose context may bind the name itself.
 */
export function renameFree(e: JjelExpression, renames: JjelRenaming): JjelExpression {
    const look = typeof renames === 'function' ? renames : (n: string) => renames.get(n);
    const go = (x: JjelExpression, bound: ReadonlySet<string>, inWith: boolean): JjelExpression => {
        if (x.type === 'Identifier' && !bound.has(x.name)) {
            const r = look(x.name);
            if (r !== undefined && r !== x.name) {
                const value: JjelExpression = typeof r === 'string' ? { type: 'Identifier', name: r } : r;
                for (const n of freeNames(value)) {
                    if (bound.has(n)) {
                        throw new Error(`renameFree: replacing '${x.name}' by ${printJjel(value)} would capture '${n}', bound by an enclosing lambda, forall or exists`);
                    }
                }
                if (inWith) throw new Error(`renameFree: replacing '${x.name}' inside 'with ... do', whose context may bind it`);
                const out = cloneJjel(value);
                const loc = copyLocation(x.location);
                return loc === undefined ? out : { ...out, location: loc };
            }
        }
        return rebuild(x, c => go(c.expr, c.binds.length ? new Set([...bound, ...c.binds]) : bound, inWith || c.withBody));
    };
    return go(e, new Set(), false);
}
