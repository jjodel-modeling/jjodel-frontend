/**
 * olFold — constant folding over the frozen model, for front end C (R-OL-7;
 * docs/discovery/discovery_2026-11-27_object_layer_frontend_c_petri.md §6).
 *
 * The fold of the JS printer (`codegen/target/js/printer.ts`, `print` and
 * `foldValue`), with OL-Core as its output: a subexpression that does not
 * depend on the step (no `x.[a]`, no `event` unless the event is known for the
 * transition) is evaluated once by `JjelEvaluator` in the site's scope and
 * becomes a literal; `x.[a]` needs a folded element on its left and becomes the
 * leaf the caller gives for it; `exists`, `.all`, `.any`, `.none` expand over a
 * folded collection; and/or decide on a constant left without reading the
 * right, as the printer's thunk.
 *
 * Two failures are kept apart. `run`: the evaluator would throw (or find an
 * absent name) on every σ, so the simulator gives a defect each time: a guard
 * is then false, an action a halt. `untranslatable`: the export is refused,
 * which is also the verdict for a throw that only a condition reaches. Pure
 * apart from the evaluator. Never imports `codegen/` (discovery decision 2).
 */

import { JjelEvaluator, isJjelObject } from '../../jjel/evaluator';
import { isBitVector } from '../../jjel/evaluator/context';
import type { EvaluationContext, JjelValue } from '../../jjel/evaluator';
import type { JjelExpression, LambdaExpr } from '../../jjel/types/ast';
import { describeType, firstAbsence } from '../jjelTriState';
import { olAnd, olOr } from './olFlatten';

export type OlFoldErrorKind = 'run' | 'untranslatable';

export class OlFoldError extends Error {
    constructor(readonly kind: OlFoldErrorKind, message: string) {
        super(message);
        this.name = 'OlFoldError';
    }
}

export interface OlFoldContext {
    /** The site's scope over M: `self`, `event` (null when unknown), `model`. */
    readonly scope: EvaluationContext;
    /** Whether `event` is fixed for the transition, so that it folds (≤ 1 trigger). */
    readonly eventKnown: boolean;
    /** The residual of `element.[attr]`: a leaf, or an inlined expression. Throws `OlFoldError`. */
    readonly state: (element: string, attr: string) => JjelExpression;
    /** The constant of an enumeration literal. */
    readonly literal: (value: string) => string;
}

const EVALUATOR = new JjelEvaluator();

const TRUE: JjelExpression = { type: 'Literal', value: true, dataType: 'EBoolean' };
const FALSE: JjelExpression = { type: 'Literal', value: false, dataType: 'EBoolean' };

const run = (m: string): OlFoldError => new OlFoldError('run', m);
const refuse = (m: string): OlFoldError => new OlFoldError('untranslatable', m);

/** Whether `node` is known only in the step: it reads σ, or `event` when the event is not fixed. */
export function olDependsOnStep(node: unknown, eventKnown: boolean): boolean {
    if (node === null || typeof node !== 'object') return false;
    if (Array.isArray(node)) return node.some(n => olDependsOnStep(n, eventKnown));
    const e = node as { type?: unknown; name?: unknown };
    if (e.type === 'StateAccess') return true;
    if (e.type === 'Identifier' && e.name === 'event' && !eventKnown) return true;
    return Object.entries(node).some(([key, child]) => key !== 'location' && olDependsOnStep(child, eventKnown));
}

/** A subexpression over M, as the printer's `foldValue`: its value, or the failure the simulator would meet. */
function evaluate(e: JjelExpression, scope: EvaluationContext, conditional: boolean): JjelValue {
    const fail = (m: string): OlFoldError => (conditional ? refuse(`a defect under a condition: ${m}`) : run(m));
    let out: ReturnType<JjelEvaluator['evaluateWithDiagnostics']>;
    try {
        out = EVALUATOR.evaluateWithDiagnostics(e, scope);
    } catch (error) {
        throw fail(error instanceof Error ? error.message : String(error));
    }
    const absent = firstAbsence(out.warnings);
    if (absent) throw fail(`'${absent.identifier}' does not exist`);
    return out.value;
}

/** A value of M as an OL-Core literal, strings through `literal`; `untranslatable` for any other value. */
export function olConstant(v: JjelValue, literal: (value: string) => string): JjelExpression {
    if (typeof v === 'boolean') return v ? TRUE : FALSE;
    if (typeof v === 'number') {
        if (!Number.isInteger(v)) throw refuse(`${v} is not an integer`);
        return { type: 'Literal', value: v, dataType: 'EInt' };
    }
    if (typeof v === 'string') return { type: 'Literal', value: literal(v), dataType: 'EString' };
    if (isBitVector(v)) {
        return {
            type: 'FunctionCall', name: v.signed ? 'sbits' : 'bits',
            args: [{ type: 'Literal', value: v.width, dataType: 'EInt' }, { type: 'Literal', value: `0x${v.bits.toString(16)}`, dataType: 'EString' }],
        };
    }
    throw refuse(`a value of the model that is ${describeType(v)} has no OL-Core form`);
}

const isBool = (e: JjelExpression): e is JjelExpression & { type: 'Literal'; value: boolean } => e.type === 'Literal' && typeof e.value === 'boolean';

function not(x: JjelExpression): JjelExpression {
    return isBool(x) ? (x.value ? FALSE : TRUE) : { type: 'Unary', operator: 'not', operand: x };
}

/** The element a folded value names, as the printer's `stateRead` requires. */
function elementId(v: JjelValue, what: string): string {
    const id = isJjelObject(v) ? (v as { id?: unknown }).id : undefined;
    if (typeof id !== 'string' || id === '') throw run(`${what} needs a model element, got ${describeType(v)}`);
    return id;
}

function bindLambda(scope: EvaluationContext, lambda: LambdaExpr, item: JjelValue): EvaluationContext {
    return scope.child(Object.fromEntries(lambda.params.map((p, i) => [p, i === 0 ? item ?? null : null])));
}

function fold(e: JjelExpression, scope: EvaluationContext, ctx: OlFoldContext, conditional: boolean): JjelExpression {
    if (!olDependsOnStep(e, ctx.eventKnown)) return olConstant(evaluate(e, scope, conditional), ctx.literal);
    const f = (x: JjelExpression, c = conditional): JjelExpression => fold(x, scope, ctx, c);

    switch (e.type) {
        case 'Identifier':
            throw refuse('`event` is read in a transition with several triggers');
        case 'Binary': {
            const l = f(e.left);
            if (e.operator === 'and' || e.operator === 'or') {
                if (isBool(l)) return l.value === (e.operator === 'or') ? l : f(e.right);
                const r = f(e.right, true);
                return e.operator === 'and' ? olAnd([l, r]) : olOr([l, r]);
            }
            return { ...e, left: l, right: f(e.right) };
        }
        case 'Unary': {
            const x = f(e.operand);
            return e.operator === 'not' ? not(x) : { ...e, operand: x };
        }
        case 'IfThenElse': {
            const c = f(e.condition);
            if (isBool(c)) {
                const branch = c.value ? e.thenBranch : e.elseBranch;
                if (branch === null) throw refuse("'if then' without 'else' yields null");
                return f(branch);
            }
            if (e.elseBranch === null) throw refuse("'if then' needs an 'else'");
            return { ...e, condition: c, thenBranch: f(e.thenBranch, true), elseBranch: f(e.elseBranch, true) };
        }
        case 'Implies': {
            const l = f(e.left);
            if (isBool(l)) return l.value ? f(e.right) : TRUE;
            return { ...e, left: l, right: f(e.right, true) };
        }
        case 'StateAccess': {
            if (olDependsOnStep(e.object, ctx.eventKnown)) throw refuse(`the element of '.[${e.attribute}]' depends on the step`);
            const id = elementId(evaluate(e.object, scope, conditional), `'.[${e.attribute}]'`);
            try {
                return ctx.state(id, e.attribute);
            } catch (err) {
                if (conditional && err instanceof OlFoldError && err.kind === 'run') throw refuse(`a defect under a condition: ${err.message}`);
                throw err;
            }
        }
        case 'Exists': {
            if (olDependsOnStep(e.collection, ctx.eventKnown)) throw refuse('the collection of `exists` depends on the step');
            const items = evaluate(e.collection, scope, conditional);
            if (!Array.isArray(items) || items.length === 0) return FALSE;
            return olOr(items.map((item, i) => fold(e.predicate, scope.child({ [e.variable]: item ?? null }), ctx, conditional || i > 0)));
        }
        case 'MethodCall':
        case 'NullSafeMethodCall': {
            const lambda = e.args.length === 1 && e.args[0].type === 'Lambda' ? e.args[0] : null;
            if (lambda === null || !['all', 'any', 'none'].includes(e.method)) {
                // A method on a value of the step, a bit-vector operation: left to olExprToSmv.
                return { ...e, object: f(e.object), args: e.args.map(a => f(a)) };
            }
            if (olDependsOnStep(e.object, ctx.eventKnown)) throw refuse(`'${e.method}' is called on a value known only in the step`);
            const items = evaluate(e.object, scope, conditional);
            if (items === null) {
                if (e.type === 'NullSafeMethodCall') throw refuse(`'?.${e.method}' on null yields null`);
                throw run(`Cannot call method '${e.method}' on null`);
            }
            if (!Array.isArray(items)) throw refuse(`'${e.method}' is called on ${describeType(items)}, not on a collection`);
            const bodies = items.map((item, i) => fold(lambda.body, bindLambda(scope, lambda, item), ctx, conditional || i > 0));
            if (e.method === 'all') return olAnd(bodies);
            if (e.method === 'any') return olOr(bodies);
            return not(olOr(bodies));
        }
        case 'MemberAccess':
        case 'NullSafeMemberAccess':
            return { ...e, object: f(e.object) };
        default:
            throw refuse(`${e.type} over a value known only in the step has no OL-Core form`);
    }
}

/** `e` folded in `ctx`: an OL-Core expression whose residual reads only the leaves `ctx.state` gives. */
export function olFold(e: JjelExpression, ctx: OlFoldContext): JjelExpression {
    if (!olDependsOnStep(e, ctx.eventKnown)) {
        // A whole guard or value that is no simulator value is the simulator's defect, every time.
        const v = evaluate(e, ctx.scope, false);
        if (typeof v !== 'boolean' && typeof v !== 'number' && typeof v !== 'string' && !isBitVector(v)) {
            throw run(`the value is ${describeType(v)}, not a boolean, a number or a string`);
        }
        return olConstant(v, ctx.literal);
    }
    return fold(e, ctx.scope, ctx, false);
}
