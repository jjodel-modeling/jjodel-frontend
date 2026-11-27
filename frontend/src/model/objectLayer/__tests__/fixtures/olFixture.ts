/**
 * Helpers of the object-layer fixtures (front end A): JjEL text parsed with the
 * entry points of the simulator, `parseExpressionStrict` and `parseAction`
 * (discovery D1). `+=` has no parser form (R-OL-4), so its two sides are parsed
 * as expressions.
 */

import { parseAction, parseExpressionStrict } from '../../../../jjel/parser/parser';
import type { JjelExpression } from '../../../../jjel/types/ast';
import type { OlAction, OlAttribute, OlFormula, OlReference, OlType } from '../../olTypes';

export function expr(source: string): JjelExpression {
    const r = parseExpressionStrict(source);
    if (!r.expression || r.errors.length > 0) throw new Error(`fixture: cannot parse '${source}': ${r.errors.map(e => e.message).join('; ')}`);
    return r.expression;
}

/** `x.[a] := e` or `x.[a] += e`. */
export function act(source: string): OlAction {
    const i = source.indexOf('+=');
    if (i >= 0) return { kind: 'assign', op: '+=', target: expr(source.slice(0, i)), value: expr(source.slice(i + 2)) };
    const r = parseAction(source);
    if (!r.action || r.errors.length > 0) throw new Error(`fixture: cannot parse '${source}': ${r.errors.map(e => e.message).join('; ')}`);
    return { kind: 'assign', op: ':=', target: r.action.target as unknown as JjelExpression, value: r.action.value };
}

export function forEach(variable: string, collection: string, body: OlAction[]): OlAction {
    return { kind: 'forEach', variable, collection: expr(collection), body };
}

export function state(name: string, type: OlType, defaultValue?: string): OlAttribute {
    return { kind: 'attribute', name, type, isFrozen: false, ...(defaultValue ? { defaultValue: expr(defaultValue) } : {}) };
}

export function ref(name: string, target: string, lower = 0, upper = -1): OlReference {
    return { kind: 'reference', name, target, lower, upper };
}

export const word8: OlType = { kind: 'word', width: 8, signed: false };
export const range = (lo: number, hi: number): OlType => ({ kind: 'range', lo, hi });

export const atom = (source: string): OlFormula => ({ kind: 'atom', expr: expr(source) });
export const G = (arg: OlFormula): OlFormula => ({ kind: 'G', arg });
export const F = (arg: OlFormula): OlFormula => ({ kind: 'F', arg });
export const X = (arg: OlFormula): OlFormula => ({ kind: 'X', arg });
export const implies = (left: OlFormula, right: OlFormula): OlFormula => ({ kind: 'implies', left, right });
