/**
 * olCompileExpr — a resolved OL-Core expression compiled once to a closure over its leaf values
 * (P-2026-12-13-0310; report docs/discovery/discovery_2026-12-13_jjsem_efficiency.md §5.1 cause 1, §8 question 1).
 *
 * The input is the expression the nucleus has already bound (`olNucleus.ts` `bind`): every OL leaf is an identifier
 * `ol__<i>`, the i-th read of the expression. The closure takes those values in that order and returns what
 * `JjelEvaluator.evaluate` returns on the same bindings, in a context holding only them and the bit-vector
 * constructors: the same value, the same thrown error and message, the same short-circuits.
 *
 * The subset is the one OL-Core uses (`olExprToSmv.ts`, `bvToSmv.ts`): leaves, literals, `not` and unary `-`, the
 * thirteen binary operators, `if then else`, `implies`, `bits(w, v)` and `sbits(w, v)`, method calls (the bit-vector
 * methods) and member reads (`x.width`). Any other node, or an identifier that is not a leaf, returns `null` and the
 * caller keeps the interpreter for that expression.
 *
 * Semantics are not reimplemented: every operator goes through the evaluator's own `applyBinaryOperator`,
 * `isTruthy`, `callMethod` and `getProperty` (TypeScript lets element access reach a private member and still
 * type-checks the name), the constructors through the registered builtins, unary `-` through `negateBitVector`, as
 * `evaluateUnary` does. The only inlined cases are both operands numbers (or both of one primitive type for `==` and
 * `!=`, or booleans for `and` and `or`), where those helpers reduce to the JavaScript operator: no bit-vector, string,
 * null or model-object branch can apply there. Pure.
 */

import { EvaluationContext, JjelEvaluationError, JjelEvaluator } from '../../jjel/evaluator';
import type { JjelValue } from '../../jjel/evaluator';
import { isBitVector } from '../../jjel/evaluator/context';
import { registerBitVectorConstructors } from '../../jjel/evaluator/evaluator';
import { negateBitVector } from '../../jjel/evaluator/builtins/bitvectors';
import type { BinaryOperator, JjelExpression } from '../../jjel/types/ast';

/** A compiled expression: the values of its reads, in the order of the bound expression's reads. */
export type OlCompiledExpr = (vals: readonly JjelValue[]) => JjelValue;

const EVALUATOR = new JjelEvaluator();
/** The context the helpers are handed: the bit-vector constructors and nothing else, as the nucleus's own. */
const CTX = new EvaluationContext({});
registerBitVectorConstructors(CTX);

const apply = (op: BinaryOperator, l: JjelValue, r: JjelValue): JjelValue => EVALUATOR['applyBinaryOperator'](op, l, r);
const truthy = (v: JjelValue): boolean => EVALUATOR['isTruthy'](v);

const BINARY = new Set<string>(['+', '-', '*', '/', '%', '==', '!=', '<', '>', '<=', '>=', 'and', 'or']);
const PRIMITIVE = new Set<string>(['number', 'string', 'boolean']);

/** The closure of a binary node, both operands compiled. */
function binary(op: BinaryOperator, l: OlCompiledExpr, r: OlCompiledExpr): OlCompiledExpr {
    switch (op) {
        // `and`/`or`: the evaluator's short-circuit (`evaluateBinary`), then its operator on both values.
        case 'and': return v => {
            const a = l(v);
            if (a === false || (!isBitVector(a) && !truthy(a))) return false;
            const b = r(v);
            return a === true && typeof b === 'boolean' ? b : apply('and', a, b);
        };
        case 'or': return v => {
            const a = l(v);
            if (a === true || (!isBitVector(a) && truthy(a))) return true;
            const b = r(v);
            return a === false && typeof b === 'boolean' ? b : apply('or', a, b);
        };
        case '==': return v => {
            const a = l(v); const b = r(v);
            return typeof a === typeof b && PRIMITIVE.has(typeof a) ? a === b : apply('==', a, b);
        };
        case '!=': return v => {
            const a = l(v); const b = r(v);
            return typeof a === typeof b && PRIMITIVE.has(typeof a) ? a !== b : apply('!=', a, b);
        };
        case '<': return v => { const a = l(v); const b = r(v); return typeof a === 'number' && typeof b === 'number' ? a < b : apply('<', a, b); };
        case '>': return v => { const a = l(v); const b = r(v); return typeof a === 'number' && typeof b === 'number' ? a > b : apply('>', a, b); };
        case '<=': return v => { const a = l(v); const b = r(v); return typeof a === 'number' && typeof b === 'number' ? a <= b : apply('<=', a, b); };
        case '>=': return v => { const a = l(v); const b = r(v); return typeof a === 'number' && typeof b === 'number' ? a >= b : apply('>=', a, b); };
        case '+': return v => { const a = l(v); const b = r(v); return typeof a === 'number' && typeof b === 'number' ? a + b : apply('+', a, b); };
        case '-': return v => { const a = l(v); const b = r(v); return typeof a === 'number' && typeof b === 'number' ? a - b : apply('-', a, b); };
        case '*': return v => { const a = l(v); const b = r(v); return typeof a === 'number' && typeof b === 'number' ? a * b : apply('*', a, b); };
        default: return v => { const a = l(v); const b = r(v); return apply(op, a, b); };
    }
}

/**
 * The closure of `e`, or `null` when a node is outside the subset. `slot` maps a leaf identifier to the index of its
 * value; an identifier it does not know is outside the subset (the interpreter resolves it, to a builtin or null).
 */
export function olCompileExpr(e: JjelExpression, slot: ReadonlyMap<string, number>): OlCompiledExpr | null {
    const go = (x: JjelExpression): OlCompiledExpr | null => {
        switch (x.type) {
            case 'Identifier': {
                const i = slot.get(x.name);
                if (i === undefined || CTX.hasBuiltin(x.name)) return null;
                return v => v[i];
            }
            case 'Literal': {
                const c = x.value as JjelValue;
                return () => c;
            }
            case 'Unary': {
                const a = go(x.operand);
                if (!a) return null;
                if (x.operator === 'not') return v => !truthy(a(v));
                if (x.operator === '-') return v => {
                    const o = a(v);
                    if (typeof o === 'number') return -o;
                    if (isBitVector(o)) return negateBitVector(o);
                    return null;
                };
                return null;
            }
            case 'Binary': {
                if (!BINARY.has(x.operator)) return null;
                const l = go(x.left);
                const r = go(x.right);
                return l && r ? binary(x.operator, l, r) : null;
            }
            case 'IfThenElse': {
                const c = go(x.condition);
                const t = go(x.thenBranch);
                const f: OlCompiledExpr | null = x.elseBranch ? go(x.elseBranch) : () => null;
                if (!c || !t || !f) return null;
                return v => (truthy(c(v)) ? t(v) : f(v));
            }
            case 'Implies': {
                const a = go(x.left);
                const b = go(x.right);
                if (!a || !b) return null;
                return v => (!truthy(a(v)) ? true : truthy(b(v)));
            }
            case 'FunctionCall': {
                if (x.name !== 'bits' && x.name !== 'sbits') return null;
                const fn = CTX.getBuiltin(x.name);
                const args = x.args.map(go);
                if (!fn || args.some(a => a === null)) return null;
                const as = args as OlCompiledExpr[];
                return v => fn.call(as.map(a => a(v)), CTX);
            }
            case 'MethodCall': {
                const o = go(x.object);
                const args = x.args.map(go);
                if (!o || args.some(a => a === null)) return null;
                const as = args as OlCompiledExpr[];
                const method = x.method;
                return v => {
                    const obj = o(v);
                    if (obj === null) throw new JjelEvaluationError(`Cannot call method '${method}' on null`, x);
                    return EVALUATOR['callMethod'](obj, method, as.map(a => a(v)), CTX, x);
                };
            }
            case 'MemberAccess': {
                const o = go(x.object);
                if (!o) return null;
                const property = x.property;
                return v => {
                    const obj = o(v);
                    if (obj === null) throw new JjelEvaluationError(`Cannot access property '${property}' of null`, x);
                    return EVALUATOR['getProperty'](obj, property, CTX);
                };
            }
            default:
                return null;
        }
    };
    return go(e);
}
