/**
 * Bare feature names qualified to `self.<name>` (R-DCN-54, P-2026-11-29-1810).
 *
 * An expression attached to a class may name a feature of that class bare:
 * `battery == 0` for `self.battery == 0`. `qualifyBareNames` rewrites the AST
 * so that every consumer (evaluator, `substitute`, `wp`, `readsOf`, printers,
 * exporters) keeps seeing the canonical `self.` form. The stored text is never
 * touched: the caller qualifies at every parse.
 *
 * Only a head identifier is a candidate, never a member after `.` (in
 * `opposite.color` only `opposite` is), nor a callee, an object key, a type, a
 * viewpoint or a dynamic-class name, which are not identifiers. For a free
 * identifier `n`, in this order (OCL: bound names beat a slot):
 *
 * 1. `n` bound by an enclosing lambda, forall or exists: left alone.
 * 2. `n` in `scope.bound` (the operation's arguments): left alone.
 * 3. `n` a reserved name of `stateReserved.ts` (`self`, `event`, `model`,
 *    `node`, `marked`, `tokens`): left alone.
 * 4. `n` in `scope.builtins`: left alone (builtins keep their priority).
 * 5. `n` in `scope.features`: `self.<n>`, also when an element has that name.
 *    When an enclosing binder rebinds `self`, the rewrite would be captured:
 *    `n` is left alone and reported unresolved.
 * 6. `n` in `scope.elements` (the unique M1 element names the evaluation
 *    context binds, so `SensorStatus.Fault` and singleton instance names
 *    keep working): left alone.
 * 7. Anything else: left alone and reported unresolved.
 *
 * The body of `with ... do` is not walked: its bare names belong to the
 * context, which only the evaluator knows; its context expression is walked.
 * In an action, the value and the receiver of the target are qualified.
 *
 * Pure: no input is mutated, and every returned tree is new.
 */

import type { ASTLocation, JjelAction, JjelExpression } from '../types/ast';
import { STATE_RESERVED } from '../stateReserved';
import { cloneJjel, mapJjelChildren } from './substitute';

/** What a bare name may resolve to, besides the binders of the expression itself. */
export interface BareNameScope {
    /** The feature names of the class the expression is attached to. */
    readonly features: ReadonlySet<string>;
    /** Names bound around the expression: the operation's arguments. */
    readonly bound: ReadonlySet<string>;
    /** Builtins of the evaluation context; none when absent. */
    readonly builtins?: ReadonlySet<string>;
    /** The unique M1 element names of the evaluation context; none when absent. */
    readonly elements?: ReadonlySet<string>;
}

/** The rewritten AST and the bare names that resolve to nothing, each once, in order of first occurrence. */
export interface QualifiedBareNames<T> {
    readonly ast: T;
    readonly unresolved: readonly string[];
}

/** The names a bare identifier never qualifies: the roots and the read-only attributes. */
const RESERVED: ReadonlySet<string> = new Set([...STATE_RESERVED.roots, ...STATE_RESERVED.readOnlyAttributes]);

const copyLocation = (l: ASTLocation | undefined): ASTLocation | undefined =>
    l === undefined ? undefined : { start: { ...l.start }, end: { ...l.end } };

function qualifyExpression(e: JjelExpression, scope: BareNameScope, unresolved: string[]): JjelExpression {
    const report = (n: string) => { if (!unresolved.includes(n)) unresolved.push(n); };
    const go = (x: JjelExpression, bound: ReadonlySet<string>): JjelExpression => {
        if (x.type === 'Identifier') {
            const n = x.name;
            if (bound.has(n) || scope.bound.has(n) || RESERVED.has(n) || scope.builtins?.has(n)) return cloneJjel(x);
            if (scope.features.has(n)) {
                if (bound.has('self')) {
                    report(n);
                    return cloneJjel(x);
                }
                const loc = copyLocation(x.location);
                const self: JjelExpression = loc === undefined ? { type: 'Identifier', name: 'self' } : { type: 'Identifier', name: 'self', location: loc };
                const out: JjelExpression = { type: 'MemberAccess', object: self, property: n };
                const at = copyLocation(x.location);
                return at === undefined ? out : { ...out, location: at };
            }
            if (!scope.elements?.has(n)) report(n);
            return cloneJjel(x);
        }
        if (x.type === 'WithDo') {
            return mapJjelChildren(x, (c, _binds, withBody) => (withBody ? cloneJjel(c) : go(c, bound)));
        }
        return mapJjelChildren(x, (c, binds) => go(c, binds.length ? new Set([...bound, ...binds]) : bound));
    };
    return go(e, new Set());
}

function isAction(ast: JjelExpression | JjelAction): ast is JjelAction {
    return !('type' in ast) && 'target' in ast && 'value' in ast;
}

/**
 * `ast` with its bare feature names qualified to `self.<name>`, and the bare
 * names that resolve to nothing: see the module comment.
 */
export function qualifyBareNames(ast: JjelExpression, scope: BareNameScope): QualifiedBareNames<JjelExpression>;
export function qualifyBareNames(ast: JjelAction, scope: BareNameScope): QualifiedBareNames<JjelAction>;
export function qualifyBareNames(ast: JjelExpression | JjelAction, scope: BareNameScope): QualifiedBareNames<JjelExpression | JjelAction> {
    const unresolved: string[] = [];
    if (!isAction(ast)) return { ast: qualifyExpression(ast, scope, unresolved), unresolved };
    const t = ast.target;
    const object = qualifyExpression(t.object, scope, unresolved);
    const value = qualifyExpression(ast.value, scope, unresolved);
    const target: JjelAction['target'] = t.type === 'SlotTarget'
        ? { type: 'SlotTarget', object, attribute: t.attribute }
        : { type: 'StateAccess', object, attribute: t.attribute };
    const tLoc = copyLocation(t.location);
    if (tLoc !== undefined) target.location = tLoc;
    const loc = copyLocation(ast.location);
    return { ast: loc === undefined ? { target, value } : { target, value, location: loc }, unresolved };
}
