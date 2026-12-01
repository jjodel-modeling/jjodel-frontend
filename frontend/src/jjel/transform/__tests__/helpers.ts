/** Shared by the transform tests (P-2026-11-28-1630): parsing, position-free comparison, AST builders. */

import { expect } from 'vitest';
import { parseExpressionStrict, parseAction } from '../../parser';
import { parseTemplate } from '../../parser/parser';
import { JjelAction, JjelExpression } from '../../types';

/** `x` without `location` and without keys whose value is `undefined`: the AST the round trip compares. */
export function strip(x: unknown): unknown {
    if (Array.isArray(x)) return x.map(strip);
    if (x === null || typeof x !== 'object') return x;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x)) {
        if (k === 'location' || v === undefined) continue;
        out[k] = strip(v);
    }
    return out;
}

/** The expression of `text`, failing the test if it does not parse strictly. */
export function expr(text: string): JjelExpression {
    const r = parseExpressionStrict(text);
    expect(r.errors, text).toEqual([]);
    expect(r.expression, text).not.toBeNull();
    return r.expression!;
}

export function template(text: string): JjelExpression {
    const r = parseTemplate(text);
    expect(r.errors, text).toEqual([]);
    return r.expression!;
}

/** The action of `text` in the DCN action mode. */
export function action(text: string): JjelAction {
    const r = parseAction(text, { dcn: true });
    expect(r.errors, text).toEqual([]);
    expect(r.action, text).not.toBeNull();
    return r.action!;
}

/** Null if `text` does not parse: strictly as an expression, as a template, as a DCN action, in this order. */
export function tryParse(text: string): { kind: 'expression' | 'template'; ast: JjelExpression } | { kind: 'action'; ast: JjelAction } | null {
    const e = parseExpressionStrict(text);
    if (e.expression && e.errors.length === 0) return { kind: 'expression', ast: e.expression };
    if (text.includes('${')) {
        const t = parseTemplate(text);
        if (t.expression && t.errors.length === 0) return { kind: 'template', ast: t.expression };
    }
    const a = parseAction(text, { dcn: true });
    if (a.action && a.errors.length === 0) return { kind: 'action', ast: a.action };
    return null;
}

/** A deep snapshot, to check that a call left its input as it was. */
export const snapshot = (x: unknown): unknown => JSON.parse(JSON.stringify(x, (_k, v) => (v === undefined ? '__undefined__' : v)));

// AST builders for hand-made trees.
export const id = (name: string): JjelExpression => ({ type: 'Identifier', name });
export const num = (value: number): JjelExpression => ({ type: 'Literal', value, dataType: Number.isInteger(value) ? 'EInt' : 'EDouble' });
export const bin = (operator: Extract<JjelExpression, { type: 'Binary' }>['operator'], left: JjelExpression, right: JjelExpression): JjelExpression =>
    ({ type: 'Binary', operator, left, right });
export const member = (object: JjelExpression, property: string): JjelExpression => ({ type: 'MemberAccess', object, property });
