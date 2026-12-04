import { describe, test, expect } from 'vitest';
/**
 * The printer's precedence table against the parser's (P-2026-11-28-1630,
 * option C of the chat, 2026-11-28 17:08). The parser has no table: its
 * precedence is the call order of its methods. This test derives the
 * relation from the parser, by parsing `a op1 b op2 c` for every pair of
 * infix operators and the unary and postfix forms, and fails unless it equals
 * the one the printer's table predicts. A mutated copy of the table must
 * disagree, so the comparison has signal.
 *
 * Then COME 2: hand-built trees whose printing needs parentheses.
 */

import { parseExpressionStrict } from '../../parser';
import { JjelExpression } from '../../types';
import { printJjel, JJEL_PRINT_PRECEDENCE, JJEL_PRINT_LEVELS, JjelPrintedInfix, JjelPrintPrecedence, JjelPrintError } from '../print';
import { strip, expr, id, num, bin, member } from './helpers';

const INFIX = (Object.keys(JJEL_PRINT_PRECEDENCE) as JjelPrintedInfix[]).filter(op => op !== 'is');
type Table = Readonly<Record<JjelPrintedInfix, JjelPrintPrecedence>>;

/** The infix operator at the root of `e`, if any. */
function rootOp(e: JjelExpression | null): JjelPrintedInfix | null {
    if (!e) return null;
    if (e.type === 'Binary') return e.operator;
    if (e.type === 'NullCoalesce') return '??';
    if (e.type === 'Implies') return 'implies';
    if (e.type === 'IsType') return 'is';
    return null;
}

/** How the parser groups `a op1 b op2 c`: `left` is (a op1 b) op2 c, `right` is a op1 (b op2 c). */
function parsedGrouping(op1: JjelPrintedInfix, op2: JjelPrintedInfix): 'left' | 'right' | 'error' {
    const r = parseExpressionStrict(`a ${op1} b ${op2} c`);
    const e = r.errors.length === 0 ? r.expression : null;
    if (!e || !('left' in e) || !('right' in e)) return 'error';
    if (rootOp(e) === op2 && rootOp(e.left) === op1) return 'left';
    if (rootOp(e) === op1 && rootOp(e.right) === op2) return 'right';
    return 'error';
}

/** The grouping the table predicts. */
function predictedGrouping(t: Table, op1: JjelPrintedInfix, op2: JjelPrintedInfix): 'left' | 'right' {
    const a = t[op1], b = t[op2];
    if (a.level !== b.level) return a.level > b.level ? 'left' : 'right';
    return a.assoc === 'right' ? 'right' : 'left';
}

/** `a is T op b` and `a op b is T`: what the parser builds, and what the table predicts. */
function parsedIs(text: string): string {
    const r = parseExpressionStrict(text);
    if (r.errors.length > 0 || !r.expression) return 'error';
    const e = r.expression;
    if (e.type === 'IsType') return `is(${rootOp(e.expression) ?? 'atom'})`;
    const op = rootOp(e);
    if (op && 'left' in e && 'right' in e) return `${op}(${rootOp(e.left) ?? 'atom'},${rootOp(e.right) ?? 'atom'})`;
    return 'other';
}
function predictedIs(t: Table, op: JjelPrintedInfix, isFirst: boolean): string {
    const tighter = t.is.level > t[op].level;
    if (isFirst) return tighter ? `${op}(is,atom)` : 'error'; // `a is T op b`: the type name cannot take an operand
    return tighter ? `${op}(atom,is)` : `is(${op})`;
}

/** Every disagreement between the parser and table `t`. */
function disagreements(t: Table): string[] {
    const out: string[] = [];
    for (const op1 of INFIX) for (const op2 of INFIX) {
        const p = parsedGrouping(op1, op2), q = predictedGrouping(t, op1, op2);
        if (p !== q) out.push(`a ${op1} b ${op2} c: parser ${p}, table ${q}`);
    }
    for (const op of INFIX) {
        const first = `a is T ${op} b`, second = `a ${op} b is T`;
        if (parsedIs(first) !== predictedIs(t, op, true)) out.push(`${first}: parser ${parsedIs(first)}, table ${predictedIs(t, op, true)}`);
        if (parsedIs(second) !== predictedIs(t, op, false)) out.push(`${second}: parser ${parsedIs(second)}, table ${predictedIs(t, op, false)}`);
    }
    if (t.is.assoc === 'none' && parsedIs('a is T is U') !== 'error') out.push('a is T is U parses, table says none');
    return out;
}

const POSTFIX: Array<[string, string]> = [
    ['.f', 'MemberAccess'], ['?.f', 'NullSafeMemberAccess'], ['.m()', 'MethodCall'], ['?.m()', 'NullSafeMethodCall'],
    ['[0]', 'IndexAccess'], ['.[x]', 'StateAccess'], ['.in(V::D)', 'ClassificationTest'],
];

describe('the printer table equals the precedence the parser implements', () => {
    test('every pair of infix operators, and `is` against each of them', () => {
        expect(disagreements(JJEL_PRINT_PRECEDENCE)).toEqual([]);
    });

    test('positive control: a table with and/or swapped, or implies made left-associative, disagrees', () => {
        const swapped = { ...JJEL_PRINT_PRECEDENCE, and: JJEL_PRINT_PRECEDENCE.or, or: JJEL_PRINT_PRECEDENCE.and };
        expect(disagreements(swapped).length).toBeGreaterThan(0);
        const leftImplies = { ...JJEL_PRINT_PRECEDENCE, implies: { level: 3, assoc: 'left' as const } };
        expect(disagreements(leftImplies)).toContain('a implies b implies c: parser right, table left');
    });

    test('unary binds tighter than every infix operator, postfix tighter than unary', () => {
        expect(JJEL_PRINT_LEVELS.unary).toBeGreaterThan(Math.max(...Object.values(JJEL_PRINT_PRECEDENCE).map(p => p.level)));
        expect(JJEL_PRINT_LEVELS.postfix).toBeGreaterThan(JJEL_PRINT_LEVELS.unary);
        for (const u of ['not ', '-']) {
            for (const op of INFIX) {
                const e = expr(`${u}a ${op} b`);
                expect(rootOp(e), `${u}a ${op} b`).toBe(op);
                expect((e as { left: JjelExpression }).left.type).toBe('Unary');
            }
            expect(expr(`${u}a is T`).type).toBe('IsType');
            for (const [p, kind] of POSTFIX) {
                const e = expr(`${u}a${p}`);
                expect(e.type, `${u}a${p}`).toBe('Unary');
                expect((e as { operand: JjelExpression }).operand.type).toBe(kind);
            }
            expect(expr(`${u} ${u}a`).type).toBe('Unary'); // right-associative: `- -a`, `not not a` (`--` opens a comment)
        }
        for (const [p, kind] of POSTFIX) {
            for (const op of INFIX) {
                const e = expr(`a ${op} b${p}`);
                expect((e as { right: JjelExpression }).right.type, `a ${op} b${p}`).toBe(kind);
            }
            for (const [q, inner] of POSTFIX) {
                const e = expr(`a${q}${p}`); // left-associative chain
                expect(e.type).toBe(kind);
                expect((e as { object: JjelExpression }).object.type).toBe(inner);
            }
        }
    });

    test('the keyword constructs sit below every operand position; an if condition and a collection are nullCoalesce', () => {
        for (const k of ['forall x in s : x', 'exists x in s such that x', 'with s do x', 'if a then b else c']) {
            for (const op of INFIX) {
                expect(parseExpressionStrict(`a ${op} ${k}`).errors.length, `a ${op} ${k}`).toBeGreaterThan(0);
            }
            expect(parseExpressionStrict(`not ${k}`).errors.length, `not ${k}`).toBeGreaterThan(0);
        }
        expect(expr('if a ?? b then c').type).toBe('IfThenElse');
        expect(parseExpressionStrict('if if a then b then c').errors.length).toBeGreaterThan(0);
        // The one asymmetry: the parser takes a lambda as a right operand, the printer parenthesizes it anyway.
        expect(expr('a + x => x').type).toBe('Binary');
        expect(printJjel(expr('a + x => x'))).toBe('a + (x => x)');
    });
});

/** Print a hand-built tree, check the text, and check that it parses back to the tree. */
function printsAs(tree: JjelExpression, text: string): void {
    expect(printJjel(tree)).toBe(text);
    expect(strip(expr(text))).toEqual(strip(tree));
}

describe('hand-built trees whose printing needs parentheses (COME 2)', () => {
    const [a, b, c, d, x, y] = ['a', 'b', 'c', 'd', 'x', 'y'].map(id);

    test('(a or b) and c', () => printsAs(bin('and', bin('or', a, b), c), '(a or b) and c'));
    test('a or b and c needs none', () => printsAs(bin('or', a, bin('and', b, c)), 'a or b and c'));
    test('-(x + y)', () => printsAs({ type: 'Unary', operator: '-', operand: bin('+', x, y) }, '-(x + y)'));
    test('a - (b - c), and (a - b) - c needs none', () => {
        printsAs(bin('-', a, bin('-', b, c)), 'a - (b - c)');
        printsAs(bin('-', bin('-', a, b), c), 'a - b - c');
    });
    test('not (a and b)', () => printsAs({ type: 'Unary', operator: 'not', operand: bin('and', a, b) }, 'not (a and b)'));
    test('an Implies nested on both sides', () => {
        const imp = (l: JjelExpression, r: JjelExpression): JjelExpression => ({ type: 'Implies', left: l, right: r });
        printsAs(imp(imp(a, b), imp(c, d)), '(a implies b) implies c implies d');
    });
    test('a member access on a parenthesised expression', () => {
        printsAs(member(bin('+', a, b), 'size'), '(a + b).size');
        printsAs(member({ type: 'Unary', operator: 'not', operand: a }, 'p'), '(not a).p');
    });
    test('an if without else before an else, a forall without projection before a colon', () => {
        printsAs({ type: 'IfThenElse', condition: a, thenBranch: { type: 'IfThenElse', condition: b, thenBranch: c, elseBranch: null }, elseBranch: d },
            'if a then (if b then c) else d');
        printsAs({ type: 'ForAll', variable: 'x', collection: a, filter: { type: 'ForAll', variable: 'y', collection: b, filter: y }, projection: x },
            'forall x in a such that (forall y in b such that y) : x');
        printsAs({ type: 'IfThenElse', condition: a, thenBranch: { type: 'Lambda', params: ['x'], body: { type: 'IfThenElse', condition: b, thenBranch: c, elseBranch: null } }, elseBranch: d },
            'if a then x => (if b then c) else d');
    });
    test('a keyword construct as an operand, a receiver, a condition', () => {
        const fa: JjelExpression = { type: 'ForAll', variable: 'x', collection: a, projection: x };
        printsAs(bin('and', fa, b), '(forall x in a : x) and b');
        printsAs(member(fa, 'size'), '(forall x in a : x).size');
        printsAs({ type: 'IfThenElse', condition: { type: 'Exists', variable: 'x', collection: a, predicate: x }, thenBranch: b, elseBranch: c },
            'if (exists x in a such that x) then b else c');
        printsAs({ type: 'NullCoalesce', left: a, right: { type: 'NullCoalesce', left: b, right: c } }, 'a ?? (b ?? c)');
    });
    test('a negative literal, which only a hand-built tree holds, prints as unary minus and parses back as Unary', () => {
        expect(printJjel(num(-1))).toBe('-1');
        expect(strip(expr('-1'))).toEqual({ type: 'Unary', operator: '-', operand: { type: 'Literal', value: 1, dataType: 'EInt' } });
        expect(printJjel(member(num(-1), 'abs'))).toBe('(-1).abs');
        expect(printJjel({ type: 'Unary', operator: '-', operand: num(-1) })).toBe('- -1');
        expect(printJjel(bin('-', a, num(-2.5)))).toBe('a - -2.5');
    });
    test('a node that cannot be printed faithfully throws with its kind', () => {
        const kindOf = (t: JjelExpression) => { try { printJjel(t); return 'printed'; } catch (e) { return e instanceof JjelPrintError ? e.kind : 'other'; } };
        expect(kindOf(id('and'))).toBe('Identifier');
        expect(kindOf(member(a, 'true'))).toBe('MemberAccess');
        expect(kindOf({ type: 'Lambda', params: [], body: a })).toBe('Lambda');
        expect(kindOf({ type: 'ForAll', variable: 'x', collection: a })).toBe('ForAll');
        expect(kindOf({ type: 'Literal', value: 1, dataType: 'EDouble' })).toBe('Literal');
        expect(kindOf({ type: 'Literal', value: Infinity, dataType: 'EDouble' })).toBe('Literal');
        expect(kindOf({ type: 'InterpolatedString', parts: [{ kind: 'text', value: 'plain' }] })).toBe('InterpolatedString');
        expect(kindOf({ type: 'StateAccess', object: a, attribute: 'if' })).toBe('StateAccess');
    });
    test('numbers with no short decimal spelling still print plain digits that read back', () => {
        printsAs(num(8e31), '80000000000000000000000000000000');
        printsAs(num(1e-7), '0.0000001');
    });
});
