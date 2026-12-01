/**
 * JjEL printer (R-DCN-46, P-2026-11-28-1630): the text of an AST that parses
 * back to the same AST, source positions aside. `printJjel` is checked against
 * `parseExpressionStrict` (and `parseTemplate` for a tree that holds an
 * `InterpolatedString`), `printAction` against `parseAction(_, { dcn: true })`.
 *
 * Parentheses go only where precedence or associativity requires them, read
 * from `JJEL_PRINT_PRECEDENCE`. The parser encodes its precedence as the call
 * order of its private methods (parser.ts:189-668), so the table is a copy;
 * `__tests__/precedence.test.ts` derives the parser's relation by parsing
 * `a op1 b op2 c` for every pair, plus the unary and postfix forms, and fails
 * unless it equals this table (chat decision of 2026-11-28 17:08, option C).
 * One place keeps parentheses the parser would not need: a lambda as the right
 * operand of an infix operator (`a + (x => x)`), since the table puts the
 * lambda at the keyword level.
 *
 * Besides precedence, two constructs end in a greedy tail: an `if` without
 * `else` takes a following `else`, a `forall` without projection takes a
 * following `:`. A node in such a place is parenthesized (`Follow` below).
 *
 * A node that cannot be printed faithfully throws, naming its kind: a name the
 * lexer does not read back as one token of the right type, a number with no
 * plain decimal spelling, a lambda without parameters, a `forall` with neither
 * filter nor projection, an interpolated string without a hole. A negative
 * number literal, which only a hand-built AST holds, prints as unary minus and
 * parses back as `Unary('-', n)`.
 */

import { JjelExpression, JjelAction, JjelTokenType, JJEL_KEYWORDS, BinaryOperator, LiteralExpr } from '../types';
import { tokenize } from '../lexer';
import { STATE_RESERVED } from '../stateReserved';

/** The infix operators of the printer: the `Binary` ones plus the three infix nodes of their own. */
export type JjelPrintedInfix = BinaryOperator | '??' | 'implies' | 'is';

export interface JjelPrintPrecedence {
    /** Higher binds tighter. */
    readonly level: number;
    /** `none`: the operator cannot be chained (`a is T is U` does not parse). */
    readonly assoc: 'left' | 'right' | 'none';
}

/** The printer's precedence of the infix operators; kept equal to the parser's by `precedence.test.ts`. */
export const JJEL_PRINT_PRECEDENCE: Readonly<Record<JjelPrintedInfix, JjelPrintPrecedence>> = {
    '??': { level: 2, assoc: 'left' },
    implies: { level: 3, assoc: 'right' },
    or: { level: 4, assoc: 'left' },
    and: { level: 5, assoc: 'left' },
    '==': { level: 6, assoc: 'left' },
    '!=': { level: 6, assoc: 'left' },
    '<': { level: 7, assoc: 'left' },
    '>': { level: 7, assoc: 'left' },
    '<=': { level: 7, assoc: 'left' },
    '>=': { level: 7, assoc: 'left' },
    is: { level: 8, assoc: 'none' },
    '+': { level: 9, assoc: 'left' },
    '-': { level: 9, assoc: 'left' },
    '*': { level: 10, assoc: 'left' },
    '/': { level: 10, assoc: 'left' },
    '%': { level: 10, assoc: 'left' },
};

/**
 * The levels that are not infix. `keyword`: forall, exists, with...do and the
 * lambda, whose bodies run to the end; `ifThenElse` is the next one up (the
 * parser's `expression` and `ifThenElse`); `unary` binds tighter than every
 * infix operator, `postfix` tighter than unary; `primary` never needs
 * parentheses.
 */
export const JJEL_PRINT_LEVELS = { keyword: 0, ifThenElse: 1, unary: 11, postfix: 12, primary: 13 } as const;

/** The tokens that may follow a node in its place, which a greedy tail of the node would take. */
interface Follow {
    readonly else: boolean;
    readonly colon: boolean;
}
const NONE: Follow = { else: false, colon: false };

export class JjelPrintError extends Error {
    readonly kind: string;
    constructor(kind: string, why: string) {
        super(`printJjel: cannot print ${kind} faithfully: ${why}`);
        this.name = 'JjelPrintError';
        this.kind = kind;
    }
}

// ============================================
// NAMES, READ BACK BY THE LEXER
// ============================================

const tokenOf = new Map<string, { type: JjelTokenType; value: string } | null>();
/** The one token the lexer reads from `text`, or null if it reads errors, none or several. */
function singleToken(text: string): { type: JjelTokenType; value: string } | null {
    const cached = tokenOf.get(text);
    if (cached !== undefined) return cached;
    const { tokens, errors } = tokenize(text);
    const t = errors.length === 0 && tokens.length === 2 && tokens[1].type === JjelTokenType.EOF ? tokens[0] : null;
    const out = t ? { type: t.type, value: t.value } : null;
    tokenOf.set(text, out);
    return out;
}

const KEYWORD_TYPES: ReadonlySet<JjelTokenType> = new Set(Object.values(JJEL_KEYWORDS));

function identifierName(kind: string, name: string, allowDollar = false): string {
    const t = singleToken(name);
    const ok = t !== null && t.value === name
        && (t.type === JjelTokenType.IDENTIFIER || (allowDollar && t.type === JjelTokenType.DOLLAR_IDENT));
    if (!ok) throw new JjelPrintError(kind, `'${name}' is not read back as an identifier`);
    return name;
}

/** A member name after `.` or `?.`: an identifier or a keyword, never `true`, `false`, `null` (parser.ts:63-72). */
function memberName(kind: string, name: string): string {
    const t = singleToken(name);
    const ok = t !== null && t.value === name
        && (t.type === JjelTokenType.IDENTIFIER || (KEYWORD_TYPES.has(t.type) && t.type !== JjelTokenType.NULL));
    if (!ok) throw new JjelPrintError(kind, `'${name}' is not read back as a member name`);
    return name;
}

// ============================================
// LITERALS
// ============================================

/** The escapes both string lexers read back (lexer.ts:295-301, 396-402); `$` is escaped only before `{`. */
function escapeText(s: string): string {
    let out = '';
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (c === '\\') out += '\\\\';
        else if (c === '"') out += '\\"';
        else if (c === '\n') out += '\\n';
        else if (c === '\t') out += '\\t';
        else if (c === '\r') out += '\\r';
        else if (c === '$' && s[i + 1] === '{') out += '\\$';
        else out += c;
    }
    return out;
}

const PLAIN_NUMBER = /^\d+(\.\d+)?$/;

function printNumber(value: number, dataType: string): string {
    if (!Number.isFinite(value)) throw new JjelPrintError('Literal', `${value} has no JjEL spelling`);
    const isInt = Number.isInteger(value);
    if ((dataType !== 'EInt' && dataType !== 'EDouble') || (dataType === 'EInt') !== isInt) {
        throw new JjelPrintError('Literal', `${value} is read back as ${isInt ? 'EInt' : 'EDouble'}, not ${dataType}`);
    }
    const text = decimal(Math.abs(value));
    if (text === null) throw new JjelPrintError('Literal', `${value} has no plain decimal spelling`);
    return value < 0 || Object.is(value, -0) ? `-${text}` : text;
}

/**
 * The digits the lexer reads (`\d+(\.\d+)?`, lexer.ts:592-607) of a non-negative
 * number, which `parseFloat` maps back to it: the shortest spelling `String`
 * gives, with its exponent, if any, written out as digits.
 */
function decimal(v: number): string | null {
    let t = String(v);
    const m = /^(\d+)(?:\.(\d+))?e([+-]\d+)$/.exec(t);
    if (m) {
        const digits = m[1] + (m[2] ?? '');
        const point = m[1].length + Number(m[3]); // position of the decimal point in `digits`
        t = point >= digits.length ? digits + '0'.repeat(point - digits.length)
            : point <= 0 ? `0.${'0'.repeat(-point)}${digits}` : `${digits.slice(0, point)}.${digits.slice(point)}`;
    }
    return PLAIN_NUMBER.test(t) && parseFloat(t) === v ? t : null;
}

function printLiteral(e: LiteralExpr): string {
    const v = e.value;
    if (v === null) {
        if (e.dataType !== 'null') throw new JjelPrintError('Literal', `null with dataType ${e.dataType}`);
        return 'null';
    }
    if (typeof v === 'boolean') {
        if (e.dataType !== 'EBoolean') throw new JjelPrintError('Literal', `a boolean with dataType ${e.dataType}`);
        return v ? 'true' : 'false';
    }
    if (typeof v === 'string') {
        if (e.dataType !== 'EString') throw new JjelPrintError('Literal', `a string with dataType ${e.dataType}`);
        return `"${escapeText(v)}"`;
    }
    return printNumber(v, e.dataType);
}

const isNegativeNumber = (e: JjelExpression): boolean =>
    e.type === 'Literal' && typeof e.value === 'number' && (e.value < 0 || Object.is(e.value, -0));

// ============================================
// LEVELS
// ============================================

function assertNever(e: never): never {
    throw new JjelPrintError((e as { type?: string } | null)?.type ?? String(e), 'unknown node kind');
}

function levelOf(e: JjelExpression): number {
    switch (e.type) {
        case 'ForAll': case 'Exists': case 'WithDo': case 'Lambda':
            return JJEL_PRINT_LEVELS.keyword;
        case 'IfThenElse':
            return JJEL_PRINT_LEVELS.ifThenElse;
        case 'NullCoalesce':
            return JJEL_PRINT_PRECEDENCE['??'].level;
        case 'Implies':
            return JJEL_PRINT_PRECEDENCE.implies.level;
        case 'Binary': {
            const p = JJEL_PRINT_PRECEDENCE[e.operator];
            if (p === undefined) throw new JjelPrintError('Binary', `unknown operator '${e.operator}'`);
            return p.level;
        }
        case 'IsType':
            return JJEL_PRINT_PRECEDENCE.is.level;
        case 'Unary':
            return JJEL_PRINT_LEVELS.unary;
        case 'MemberAccess': case 'NullSafeMemberAccess': case 'MethodCall': case 'NullSafeMethodCall':
        case 'IndexAccess': case 'StateAccess': case 'ClassificationTest':
            return JJEL_PRINT_LEVELS.postfix;
        case 'Literal':
            return isNegativeNumber(e) ? JJEL_PRINT_LEVELS.unary : JJEL_PRINT_LEVELS.primary;
        case 'Identifier': case 'FunctionCall': case 'ArrayLiteral': case 'ObjectLiteral': case 'InterpolatedString':
            return JJEL_PRINT_LEVELS.primary;
        default:
            return assertNever(e);
    }
}

/** `e` printed bare would take the token that follows it: an `else` or a `:`. */
function takesFollower(e: JjelExpression, follow: Follow): boolean {
    if (e.type === 'IfThenElse' && e.elseBranch === null) return follow.else;
    if (e.type === 'ForAll' && e.projection === undefined) return follow.colon;
    return false;
}

// ============================================
// PRINTER
// ============================================

/** Infix operands: the left one at the operator's level (left-associative) or above, the right one the other way. */
function infix(op: JjelPrintedInfix, left: JjelExpression, right: JjelExpression, follow: Follow): string {
    const { level, assoc } = JJEL_PRINT_PRECEDENCE[op];
    const l = print(left, assoc === 'left' ? level : level + 1, NONE);
    const r = print(right, assoc === 'right' ? level : level + 1, follow);
    return `${l} ${op} ${r}`;
}

function list(items: readonly JjelExpression[]): string {
    return items.map(a => print(a, 0, NONE)).join(', ');
}

/** `e` printed in a place that needs level `min` and is followed by `follow`. */
function print(e: JjelExpression, min: number, follow: Follow): string {
    if (levelOf(e) < min || takesFollower(e, follow)) return `(${bare(e, NONE)})`;
    return bare(e, follow);
}

function bare(e: JjelExpression, follow: Follow): string {
    const P = JJEL_PRINT_LEVELS.postfix;
    const COLLECTION = JJEL_PRINT_PRECEDENCE['??'].level; // the parser reads collections, conditions, contexts with nullCoalesce
    switch (e.type) {
        case 'Literal':
            return printLiteral(e);
        case 'Identifier':
            return identifierName('Identifier', e.name, true);
        case 'Binary':
            return infix(e.operator, e.left, e.right, follow);
        case 'NullCoalesce':
            return infix('??', e.left, e.right, follow);
        case 'Implies':
            return infix('implies', e.left, e.right, follow);
        case 'IsType':
            return `${print(e.expression, JJEL_PRINT_PRECEDENCE.is.level + 1, NONE)} is ${identifierName('IsType', e.targetType)}`;
        case 'Unary': {
            const operand = print(e.operand, JJEL_PRINT_LEVELS.unary, follow);
            if (e.operator === 'not') return `not ${operand}`;
            if (e.operator === '-') return operand.startsWith('-') ? `- ${operand}` : `-${operand}`; // `--` opens a comment
            throw new JjelPrintError('Unary', `unknown operator '${(e as { operator: string }).operator}'`);
        }
        case 'MemberAccess':
            return `${print(e.object, P, NONE)}.${memberName('MemberAccess', e.property)}`;
        case 'NullSafeMemberAccess':
            return `${print(e.object, P, NONE)}?.${memberName('NullSafeMemberAccess', e.property)}`;
        case 'MethodCall':
            return `${print(e.object, P, NONE)}.${memberName('MethodCall', e.method)}(${list(e.args)})`;
        case 'NullSafeMethodCall':
            return `${print(e.object, P, NONE)}?.${memberName('NullSafeMethodCall', e.method)}(${list(e.args)})`;
        case 'IndexAccess':
            return `${print(e.object, P, NONE)}[${print(e.index, 0, NONE)}]`;
        case 'StateAccess':
            return `${print(e.object, P, NONE)}.[${identifierName('StateAccess', e.attribute)}]`;
        case 'ClassificationTest':
            return `${print(e.object, P, NONE)}.in(${identifierName('ClassificationTest', e.viewpoint)}::${identifierName('ClassificationTest', e.dynamicClass)})`;
        case 'FunctionCall':
            return `${identifierName('FunctionCall', e.name)}(${list(e.args)})`;
        case 'IfThenElse': {
            const cond = print(e.condition, COLLECTION, NONE);
            if (e.elseBranch === null) return `if ${cond} then ${print(e.thenBranch, 0, follow)}`;
            return `if ${cond} then ${print(e.thenBranch, 0, { else: true, colon: false })} else ${print(e.elseBranch, 0, follow)}`;
        }
        case 'Lambda': {
            if (e.params.length === 0) throw new JjelPrintError('Lambda', 'a lambda without parameters does not parse');
            const params = e.params.map(p => identifierName('Lambda', p));
            const head = params.length === 1 ? params[0] : `(${params.join(', ')})`;
            return `${head} => ${print(e.body, 0, follow)}`;
        }
        case 'ForAll': {
            if (e.filter === undefined && e.projection === undefined) {
                throw new JjelPrintError('ForAll', "a forall needs 'such that', ':' or both");
            }
            let out = `forall ${identifierName('ForAll', e.variable)} in ${print(e.collection, COLLECTION, NONE)}`;
            if (e.filter !== undefined) {
                const f: Follow = e.projection !== undefined ? { else: false, colon: true } : follow;
                out += ` such that ${print(e.filter, 0, f)}`;
            }
            if (e.projection !== undefined) out += ` : ${print(e.projection, 0, follow)}`;
            return out;
        }
        case 'Exists':
            return `exists ${identifierName('Exists', e.variable)} in ${print(e.collection, COLLECTION, NONE)} such that ${print(e.predicate, 0, follow)}`;
        case 'WithDo':
            return `with ${print(e.context, COLLECTION, NONE)} do ${print(e.body, 0, follow)}`;
        case 'ArrayLiteral':
            return `[${list(e.elements)}]`;
        case 'ObjectLiteral':
            return `{${e.entries.map(en => `${objectKey(en.key)}: ${print(en.value, 0, NONE)}`).join(', ')}}`;
        case 'InterpolatedString': {
            if (!e.parts.some(p => p.kind === 'expression')) {
                throw new JjelPrintError('InterpolatedString', 'without a hole it is read back as a string Literal');
            }
            let out = '"';
            let lastText = false;
            for (const p of e.parts) {
                if (p.kind === 'text') {
                    if (p.value === '' || lastText) throw new JjelPrintError('InterpolatedString', 'an empty text part, or two in a row, is not read back');
                    out += escapeText(p.value);
                    lastText = true;
                } else {
                    out += `\${${print(p.expr, 0, NONE)}}`;
                    lastText = false;
                }
            }
            return out + '"';
        }
        default:
            return assertNever(e);
    }
}

/** An object key: bare when the lexer reads it as one identifier, else a string (parser.ts:757-765). */
function objectKey(key: string): string {
    const t = singleToken(key);
    return t !== null && t.type === JjelTokenType.IDENTIFIER && t.value === key ? key : `"${escapeText(key)}"`;
}

/** The text of `e`; `parseExpressionStrict` (or `parseTemplate`) reads back the same AST, positions aside. */
export function printJjel(e: JjelExpression): string {
    return print(e, 0, NONE);
}

/** The text of an action; `parseAction(text, { dcn: true })` reads back the same action, positions aside. */
export function printAction(a: JjelAction): string {
    const t = a.target;
    let target: string;
    if (t.type === 'StateAccess') {
        if (STATE_RESERVED.readOnlyAttributes.includes(t.attribute)) {
            throw new JjelPrintError('StateAccess', `'${t.attribute}' is read-only: an action cannot assign it`);
        }
        target = bare(t, NONE);
    } else if (t.type === 'SlotTarget') {
        target = `${print(t.object, JJEL_PRINT_LEVELS.postfix, NONE)}.${memberName('SlotTarget', t.attribute)}`;
    } else {
        throw new JjelPrintError((t as { type?: string }).type ?? 'target', 'not an action target');
    }
    return `${target} := ${print(a.value, 0, NONE)}`;
}
