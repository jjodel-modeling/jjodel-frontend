/**
 * opsemProps: the properties of an opsem program, written over its own variables, as OL-Core specs, and a watch
 * evaluated on an OL state (P-2026-12-06-2350, lane L-A of docs/discovery/discovery_2026-12-06_run_debug_verify.md
 * §5; the syntax of §7 question 1, adopted as recommended).
 *
 * The text is a temporal skeleton over JjEL atoms:
 * - unary `not`, the LTL operators `G F X`, the CTL operators `AG AF AX EG EF EX`; binary `U`, `and`, `or`,
 *   `implies` (right-associative, weakest), in that order of binding; parentheses group. `->` is refused: it
 *   belongs to JjTL (CLAUDE.md §12.6). The operators are words of their own case: a variable named `G` or `U`
 *   cannot be read in a property.
 * - an atom is a JjEL expression over the program's variable names (`b == 0`, `(a + b) == 20`), `pc`, `done`
 *   (pc is done), and `at("<M1 id>")` (pc is at that statement, by the id that survives text edits, R-OPS-7);
 *   `halted` alone is the back end's defect flag. A name a variable of the program does not hold is refused.
 *
 * An atom is printed as the object-layer expression `<object>.[<variable>]`, which `olToSmv` prints as
 * `<object>_<variable>`. A reach query «can the program be at X with C?» is the invariant `not (at(X) and C)`:
 * false means reachable, and its counterexample is the witness (memo §9). Pure: JjEL only.
 */

import { EvaluationContext, JjelEvaluator } from '../../jjel/evaluator';
import type { JjelValue } from '../../jjel/evaluator';
import { parseExpressionStrict } from '../../jjel/parser/parser';
import type { JjelExpression } from '../../jjel/types/ast';
import type { OlFormula, OlSpec, OlSpecKind } from '../objectLayer/olTypes';
import { OPSEM_DONE, OPSEM_PC } from './opsemCompile';
import type { OpsemTrace } from './opsemCompile';

/** What a property reads of a compiled program: its object, its variables, its positions by M1 id. */
export interface OpsemPropContext {
    readonly object: string;
    readonly vars: readonly string[];
    /** M1 id of a statement to its pc literal. */
    readonly positions: ReadonlyMap<string, string>;
}

/** The context of a compiled program, from its trace. */
export function opsemPropContext(trace: OpsemTrace): OpsemPropContext {
    const positions = new Map<string, string>();
    for (const [lit, id] of trace.positions) if (id !== null) positions.set(id, lit);
    return { object: trace.object.name, vars: [...trace.vars.keys()], positions };
}

export type OpsemPropResult = { readonly ok: true; readonly spec: OlSpec } | { readonly ok: false; readonly message: string };

/** The kinds a property is written as: an invariant (also a watch), LTL, CTL. */
export type OpsemPropKind = 'invariant' | 'ltl' | 'ctl';

class PropError extends Error {}

// ── the skeleton ───────────────────────────────────────────────────────────────────────────────

type Tok = { readonly t: 'lp' | 'rp' | 'word' | 'str' | 'other'; readonly text: string; readonly start: number; readonly end: number };

const LTL_UNARY = new Set(['G', 'F', 'X']);
const CTL_UNARY = new Set(['AG', 'AF', 'AX', 'EG', 'EF', 'EX']);
const CONNECTIVES = new Set(['and', 'or', 'implies']);

function tokenize(src: string): Tok[] {
    const out: Tok[] = [];
    let i = 0;
    while (i < src.length) {
        const c = src[i];
        if (/\s/.test(c)) { i++; continue; }
        if (c === '(' || c === ')') { out.push({ t: c === '(' ? 'lp' : 'rp', text: c, start: i, end: i + 1 }); i++; continue; }
        if (c === '"' || c === "'") {
            let j = i + 1;
            while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1;
            if (j >= src.length) throw new PropError(`a string opened at column ${i + 1} is not closed`);
            out.push({ t: 'str', text: src.slice(i, j + 1), start: i, end: j + 1 });
            i = j + 1;
            continue;
        }
        if (c === '-' && src[i + 1] === '>') throw new PropError('write implies, not -> (-> belongs to JjTL)');
        const w = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
        if (w) { out.push({ t: 'word', text: w[0], start: i, end: i + w[0].length }); i += w[0].length; continue; }
        out.push({ t: 'other', text: c, start: i, end: i + 1 });
        i++;
    }
    return out;
}

const isWord = (k: Tok | undefined, w: string): boolean => k?.t === 'word' && k.text === w;
const isConnective = (k: Tok | undefined): boolean => k?.t === 'word' && CONNECTIVES.has(k.text.toLowerCase());
const isTemporalUnary = (k: Tok | undefined): boolean => k?.t === 'word' && (LTL_UNARY.has(k.text) || CTL_UNARY.has(k.text));
/** Where an operand ends: the text's end, a `)`, a connective or `U`. */
const isBoundary = (k: Tok | undefined): boolean => k === undefined || k.t === 'rp' || isConnective(k) || isWord(k, 'U');

/** The formula of `src`; each atom's text goes through `atom`. */
function parseFormula(src: string, atom: (text: string) => JjelExpression): OlFormula {
    const toks = tokenize(src);
    if (toks.length === 0) throw new PropError('the property is empty');
    let i = 0;
    const where = (): string => (toks[i] ? `at column ${toks[i].start + 1}` : 'at the end');

    const matching = (open: number): number => {
        let depth = 0;
        for (let j = open; j < toks.length; j++) {
            if (toks[j].t === 'lp') depth++;
            else if (toks[j].t === 'rp' && --depth === 0) return j;
        }
        throw new PropError(`the parenthesis at column ${toks[open].start + 1} is not closed`);
    };

    const atomRun = (): OlFormula => {
        const first = i;
        let depth = 0;
        for (; i < toks.length; i++) {
            const k = toks[i];
            if (depth === 0 && isBoundary(k)) break;
            if (isTemporalUnary(k)) throw new PropError(`the temporal operator ${k.text} at column ${k.start + 1} is inside an expression: put the expression in parentheses`);
            if (k.t === 'lp') depth++;
            if (k.t === 'rp') depth--;
        }
        if (depth > 0) throw new PropError(`the parenthesis at column ${toks[first].start + 1} is not closed`);
        return { kind: 'atom', expr: atom(src.slice(toks[first].start, toks[i - 1].end)) };
    };

    const primary = (): OlFormula => {
        const k = toks[i];
        if (isBoundary(k)) throw new PropError(`an operand is missing ${where()}`);
        if (isWord(k, 'halted') && isBoundary(toks[i + 1])) { i++; return { kind: 'halted' }; }
        if (k.t === 'lp') {
            const close = matching(i);
            if (isBoundary(toks[close + 1])) {
                i++;
                const f = implies();
                if (toks[i]?.t !== 'rp') throw new PropError(`a ) is expected ${where()}`);
                i++;
                return f;
            }
        }
        return atomRun();
    };

    const unary = (): OlFormula => {
        const k = toks[i];
        if (k?.t === 'word' && k.text.toLowerCase() === 'not') { i++; return { kind: 'not', arg: unary() }; }
        if (isTemporalUnary(k)) { i++; return { kind: k.text as 'G', arg: unary() }; }
        return primary();
    };
    const until = (): OlFormula => {
        const left = unary();
        if (isWord(toks[i], 'U')) { i++; return { kind: 'U', left, right: until() }; }
        return left;
    };
    const binary = (word: 'and' | 'or', next: () => OlFormula) => (): OlFormula => {
        let left = next();
        while (toks[i]?.t === 'word' && toks[i].text.toLowerCase() === word) { i++; left = { kind: word, left, right: next() }; }
        return left;
    };
    const and = binary('and', until);
    const or = binary('or', and);
    function implies(): OlFormula {
        const left = or();
        if (toks[i]?.t === 'word' && toks[i].text.toLowerCase() === 'implies') { i++; return { kind: 'implies', left, right: implies() }; }
        return left;
    }

    const f = implies();
    if (i < toks.length) throw new PropError(`unexpected '${toks[i].text}' ${where()}`);
    return f;
}

// ── atoms ──────────────────────────────────────────────────────────────────────────────────────

function jjel(text: string): JjelExpression {
    const r = parseExpressionStrict(text);
    if (!r.expression || r.errors.length > 0) throw new PropError(`'${text}' is no JjEL expression: ${r.errors.map(e => e.message).join('; ') || 'no expression'}`);
    return r.expression;
}

/** `pc` is the position literal `lit`, over a leaf for `pc`. */
const pcIs = (pc: JjelExpression, lit: string): JjelExpression =>
    ({ type: 'Binary', operator: '==', left: pc, right: { type: 'Literal', value: lit, dataType: 'EString' } }) as JjelExpression;

/** The atom `text` with every variable, `pc`, `done` and `at(...)` replaced through `leaf`. */
function compileAtom(text: string, ctx: OpsemPropContext, leaf: (attr: string) => JjelExpression): JjelExpression {
    const vars = new Set(ctx.vars);
    const rewrite = (x: unknown): unknown => {
        if (Array.isArray(x)) return x.map(rewrite);
        if (x === null || typeof x !== 'object') return x;
        const node = x as { type?: string; name?: string; args?: unknown[] };
        if (node.type === 'Identifier' && typeof node.name === 'string') {
            if (node.name === OPSEM_PC || vars.has(node.name)) return leaf(node.name);
            if (node.name === OPSEM_DONE) return pcIs(leaf(OPSEM_PC), OPSEM_DONE);
            throw new PropError(`${node.name} is no variable of the program (its variables: ${[...vars].join(', ') || 'none'})`);
        }
        if (node.type === 'FunctionCall' && node.name === 'at') {
            const arg = node.args?.length === 1 ? node.args[0] as { type?: string; value?: unknown } : undefined;
            if (arg?.type !== 'Literal' || typeof arg.value !== 'string') throw new PropError('at takes one statement id, as a string');
            const lit = ctx.positions.get(arg.value);
            if (lit === undefined) throw new PropError(`${arg.value} is no statement of the program`);
            return pcIs(leaf(OPSEM_PC), lit);
        }
        return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, rewrite(v)]));
    };
    return rewrite(jjel(text)) as JjelExpression;
}

const stateLeaf = (ctx: OpsemPropContext) => (attr: string): JjelExpression =>
    ({ type: 'StateAccess', object: { type: 'Identifier', name: ctx.object }, attribute: attr }) as JjelExpression;

function temporalOf(f: OlFormula): string[] {
    switch (f.kind) {
        case 'atom': case 'halted': return [];
        case 'and': case 'or': case 'implies': case 'U': return [...(f.kind === 'U' ? ['U'] : []), ...temporalOf(f.left), ...temporalOf(f.right)];
        default: return [...(f.kind === 'not' ? [] : [f.kind]), ...temporalOf(f.arg)];
    }
}

function checkKind(f: OlFormula, kind: OpsemPropKind): void {
    const ops = temporalOf(f);
    if (kind === 'invariant' && ops.length > 0) throw new PropError(`an invariant has no temporal operator (${ops[0]})`);
    if (kind === 'ltl') {
        const ctl = ops.find(o => CTL_UNARY.has(o));
        if (ctl) throw new PropError(`the CTL operator ${ctl} in an LTL property`);
    }
    if (kind === 'ctl') {
        const ltl = ops.find(o => LTL_UNARY.has(o));
        if (ltl) throw new PropError(`the LTL operator ${ltl} in a CTL property`);
        if (ops.includes('U')) throw new PropError('U in a CTL property needs A or E, which the property syntax does not have');
    }
}

const SPEC_KIND: Record<OpsemPropKind, OlSpecKind> = { invariant: 'invar', ltl: 'ltl', ctl: 'ctl' };

const fail = (e: unknown): { ok: false; message: string } => {
    if (e instanceof PropError) return { ok: false, message: `${e.message}.` };
    return { ok: false, message: `The property does not read: ${e instanceof Error ? e.message : String(e)}.` };
};

/** The spec of the property `text`, of kind `kind`, over the program of `ctx`; or why it is refused. */
export function opsemProperty(text: string, kind: OpsemPropKind, ctx: OpsemPropContext): OpsemPropResult {
    try {
        const formula = parseFormula(text, a => compileAtom(a, ctx, stateLeaf(ctx)));
        checkKind(formula, kind);
        return { ok: true, spec: { kind: SPEC_KIND[kind], formula } };
    } catch (e) {
        return fail(e);
    }
}

/**
 * «Can the program be at statement `at` (an M1 id) with `condition`?» as the invariant `not (at and condition)`,
 * or `not at` when the condition is `null` or blank: false means reachable, the counterexample the witness.
 */
export function reachQuery(at: string, condition: string | null, ctx: OpsemPropContext): OpsemPropResult {
    try {
        const lit = ctx.positions.get(at);
        if (lit === undefined) throw new PropError(`${at} is no statement of the program`);
        const here: OlFormula = { kind: 'atom', expr: pcIs(stateLeaf(ctx)(OPSEM_PC), lit) };
        if (condition === null || condition.trim() === '') return { ok: true, spec: { kind: 'invar', formula: { kind: 'not', arg: here } } };
        const cond = parseFormula(condition, a => compileAtom(a, ctx, stateLeaf(ctx)));
        checkKind(cond, 'invariant');
        return { ok: true, spec: { kind: 'invar', formula: { kind: 'not', arg: { kind: 'and', left: here, right: cond } } } };
    } catch (e) {
        return fail(e);
    }
}

// ── a watch on an OL state ─────────────────────────────────────────────────────────────────────

/** An OL state as a watch reads it: a value per variable and `pc`, and the halt flag. */
export interface OpsemWatchState {
    readonly read: (attr: string) => JjelValue | undefined;
    readonly halted?: boolean;
}

export type OpsemWatchValue = { readonly ok: true; readonly value: boolean } | { readonly ok: false; readonly message: string };

const EVALUATOR = new JjelEvaluator();

/** The value of the watch `text` (an invariant or a breakpoint, no temporal operator) on `state`; or its defect. */
export function evalOpsemWatch(text: string, ctx: OpsemPropContext, state: OpsemWatchState): OpsemWatchValue {
    try {
        const bindings: Record<string, JjelValue> = {};
        const leaf = (attr: string): JjelExpression => {
            const value = state.read(attr);
            if (value === undefined) throw new PropError(`the state has no value for ${attr}`);
            bindings[`ol__${attr}`] = value;
            return { type: 'Identifier', name: `ol__${attr}` } as JjelExpression;
        };
        const formula = parseFormula(text, a => compileAtom(a, ctx, leaf));
        checkKind(formula, 'invariant');
        const context = new EvaluationContext(bindings);
        const value = (f: OlFormula): boolean => {
            switch (f.kind) {
                case 'atom': {
                    const v = EVALUATOR.evaluate(f.expr, context);
                    if (typeof v !== 'boolean') throw new PropError(`the value ${String(v)} is not a boolean`);
                    return v;
                }
                case 'halted': return state.halted === true;
                case 'not': return !value(f.arg);
                case 'and': return value(f.left) && value(f.right);
                case 'or': return value(f.left) || value(f.right);
                case 'implies': return !value(f.left) || value(f.right);
                default: throw new PropError(`the temporal operator ${f.kind} has no value on one state`);
            }
        };
        return { ok: true, value: value(formula) };
    } catch (e) {
        return fail(e);
    }
}
