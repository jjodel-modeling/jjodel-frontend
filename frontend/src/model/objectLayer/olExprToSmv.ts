/**
 * olExprToSmv — a resolved object-layer expression as nuXmv text (R-OL-7,
 * docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md §10.6).
 *
 * A wrapper over `model/simulation/bvToSmv.ts`, which stays untouched. The
 * wrapper prints what `bvToSmv` has no form for: the residual leaves of
 * `olFlatten.ts` (state, inputs, parameters), enumerations and string
 * literals, `if then else` as `(c ? a : b)`, and `implies` as `(a -> b)`.
 * Everything else is delegated to `bvToSmv`, whose leaves hook is asked first
 * at every node and returns the wrapper's translation of the node kinds above.
 * An enumeration never reaches `bvToSmv`: arithmetic or ordering on one is a
 * defect. Range attributes read as `integer`, as `bvToSmv` types integers.
 *
 * Also the naming rule of the flat variables (§4.2, R-OL-8). Pure; a defect is
 * a `SmvTranslationDefect`.
 */

import type { JjelExpression } from '../../jjel/types/ast';
import { bvToSmv, smvWordType, SmvTranslationDefect } from '../simulation/bvToSmv';
import type { SmvLeaves, SmvText, SmvType } from '../simulation/bvToSmv';
import { olLeafOf } from './olFlatten';
import type { OlLeaf } from './olFlatten';
import type { OlType } from './olTypes';

export type OlSmvType = SmvType | { readonly kind: 'enum'; readonly literals: readonly string[] };

export interface OlSmvText {
    readonly text: string;
    readonly type: OlSmvType;
}

/** `p1.[tokens]` is `p1_tokens`. */
export function smvStateName(object: string, attribute: string): string {
    return `${object}_${attribute}`;
}

/** `input.data` is `input_data`. */
export function smvInputName(name: string): string {
    return `input_${name}`;
}

/** Parameter `k` of `c.inc` is `c_inc_k`: one `IVAR` per instance, read only by it. */
export function smvParamName(object: string, operation: string, param: string): string {
    return `${object}_${operation}_${param}`;
}

/** The type of a value of `t` inside an expression. */
export function olSmvType(t: OlType): OlSmvType {
    switch (t.kind) {
        case 'boolean': return { kind: 'boolean' };
        case 'range': return { kind: 'integer' };
        case 'word': return { kind: 'word', width: t.width, signed: t.signed };
        case 'enum': return { kind: 'enum', literals: t.literals };
    }
}

/** The nuXmv declaration of a variable of type `t`. */
export function olTypeText(t: OlType): string {
    switch (t.kind) {
        case 'boolean': return 'boolean';
        case 'range': return `${t.lo}..${t.hi}`;
        case 'word': return smvWordType(t.width, t.signed);
        case 'enum': return `{${t.literals.join(', ')}}`;
    }
}

function typeText(t: OlSmvType): string {
    if (t.kind === 'word') return smvWordType(t.width, t.signed);
    if (t.kind === 'enum') return `{${t.literals.join(', ')}}`;
    return t.kind;
}

const subset = (a: readonly string[], b: readonly string[]): boolean => a.every(x => b.includes(x));

/** Whether a value of `value` may stand where `target` is expected. */
export function olAssignable(value: OlSmvType, target: OlSmvType): boolean {
    if (value.kind === 'enum' || target.kind === 'enum') {
        return value.kind === 'enum' && target.kind === 'enum' && subset(value.literals, target.literals);
    }
    if (value.kind === 'word' || target.kind === 'word') {
        return value.kind === 'word' && target.kind === 'word' && value.width === target.width && value.signed === target.signed;
    }
    return value.kind === target.kind;
}

/** The type of `c ? a : b`, or a defect. */
function join(a: OlSmvType, b: OlSmvType): OlSmvType {
    if (a.kind === 'enum' && b.kind === 'enum') return { kind: 'enum', literals: [...a.literals, ...b.literals.filter(x => !a.literals.includes(x))] };
    if (olAssignable(a, b)) return a;
    throw new SmvTranslationDefect(`'if then else' needs two branches of one type, got ${typeText(a)} and ${typeText(b)}`);
}

function leafText(l: OlLeaf): OlSmvText {
    switch (l.leaf) {
        case 'state': return { text: smvStateName(l.object, l.attribute), type: olSmvType(l.valueType) };
        case 'input': return { text: smvInputName(l.name), type: olSmvType(l.valueType) };
        case 'param': return { text: smvParamName(l.object, l.operation, l.name), type: olSmvType(l.valueType) };
        default: throw new SmvTranslationDefect('an object value has no nuXmv translation');
    }
}

function boolean(label: string, x: OlSmvText): OlSmvText {
    if (x.type.kind !== 'boolean') throw new SmvTranslationDefect(`${label} needs a boolean, got ${typeText(x.type)}`);
    return x;
}

/** The node kinds the wrapper prints itself. */
function handled(n: JjelExpression): boolean {
    if (olLeafOf(n)) return true;
    switch (n.type) {
        case 'Literal': return typeof n.value === 'string' || n.value === null;
        case 'IfThenElse': case 'Implies': return true;
        case 'Binary': return n.operator === '==' || n.operator === '!=' || n.operator === '%' || quotientOf(n) !== null;
        default: return false;
    }
}

/** `e` without its places in the text, for a structural comparison. */
const shape = (e: JjelExpression): string => JSON.stringify(e, (k, v) => (k === 'location' ? undefined : v));

/**
 * P-2026-12-16-1709: the operands of `(x - (x % y)) / y`, structurally equal `x` and `y`, the truncated quotient as
 * opsem prints its `div`; `null` for any other `/`, which stays a defect (JjEL `/` is real division).
 */
function quotientOf(e: JjelExpression): { readonly x: JjelExpression; readonly y: JjelExpression } | null {
    if (e.type !== 'Binary' || e.operator !== '/') return null;
    const d = e.left;
    if (d.type !== 'Binary' || d.operator !== '-' || d.right.type !== 'Binary' || d.right.operator !== '%') return null;
    const r = d.right;
    return shape(r.left) === shape(d.left) && shape(r.right) === shape(e.right) ? { x: d.left, y: e.right } : null;
}

/** nuXmv `mod` and `/` on two integers: both truncate, as JjEL `%` and the quotient shape (discovery P-2026-12-16-1709 §1). */
function integerDivision(op: 'mod' | '/', x: JjelExpression, y: JjelExpression): OlSmvText {
    const a = olExprToSmv(x);
    const b = olExprToSmv(y);
    if (a.type.kind !== 'integer' || b.type.kind !== 'integer') {
        throw new SmvTranslationDefect(`'${op}' needs two integers, got ${typeText(a.type)} and ${typeText(b.type)}`);
    }
    return { text: `(${a.text} ${op} ${b.text})`, type: { kind: 'integer' } };
}

/** `e` through `bvToSmv`, with `pre` the already translated children. */
function delegate(e: JjelExpression, pre?: ReadonlyMap<JjelExpression, SmvText>): OlSmvText {
    const hook: SmvLeaves = n => {
        if (n === e) return null;
        const p = pre?.get(n);
        if (p) return p;
        if (!handled(n)) return null;
        const r = olExprToSmv(n);
        if (r.type.kind === 'enum') throw new SmvTranslationDefect(`an enumeration ${typeText(r.type)} has no meaning here`);
        return r as SmvText;
    };
    return bvToSmv(e, hook);
}

/** The nuXmv text of a resolved expression, with its type. */
export function olExprToSmv(e: JjelExpression): OlSmvText {
    const leaf = olLeafOf(e);
    if (leaf) return leafText(leaf);
    switch (e.type) {
        case 'Literal':
            if (typeof e.value === 'string') {
                if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(e.value)) throw new SmvTranslationDefect(`'${e.value}' is not an enumeration literal`);
                return { text: e.value, type: { kind: 'enum', literals: [e.value] } };
            }
            if (e.value === null) throw new SmvTranslationDefect('null has no nuXmv translation');
            return delegate(e);
        case 'IfThenElse': {
            if (!e.elseBranch) throw new SmvTranslationDefect("'if then' needs an 'else'");
            const c = boolean("'if'", olExprToSmv(e.condition));
            const a = olExprToSmv(e.thenBranch);
            const b = olExprToSmv(e.elseBranch);
            return { text: `(${c.text} ? ${a.text} : ${b.text})`, type: join(a.type, b.type) };
        }
        case 'Implies': {
            const a = boolean("'implies'", olExprToSmv(e.left));
            const b = boolean("'implies'", olExprToSmv(e.right));
            return { text: `(${a.text} -> ${b.text})`, type: { kind: 'boolean' } };
        }
        case 'Binary': {
            if (e.operator === '%') return integerDivision('mod', e.left, e.right);
            const q = quotientOf(e);
            if (q) return integerDivision('/', q.x, q.y);
            if (e.operator !== '==' && e.operator !== '!=') return delegate(e);
            const a = olExprToSmv(e.left);
            const b = olExprToSmv(e.right);
            if (a.type.kind === 'enum' || b.type.kind === 'enum') {
                if (!olAssignable(a.type, b.type) && !olAssignable(b.type, a.type)) {
                    throw new SmvTranslationDefect(`'${e.operator}' compares ${typeText(a.type)} with ${typeText(b.type)}`);
                }
                return { text: `(${a.text} ${e.operator === '==' ? '=' : '!='} ${b.text})`, type: { kind: 'boolean' } };
            }
            return delegate(e, new Map([[e.left, a as SmvText], [e.right, b as SmvText]]));
        }
        default:
            return delegate(e);
    }
}
