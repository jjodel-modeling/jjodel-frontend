/**
 * opsemCompile: the operational semantics rules of a language and one M1 model of it, compiled to an `OlProgram`
 * (docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md §6, §7, P-2026-12-05-0215).
 *
 * A partial evaluator over the fixed M1 model: attributes and domains evaluate to static values (objects, blocks,
 * `done`, `null`, integers, booleans, strings); `eval` and rules evaluate to an OL expression where they read `pc` or a
 * state variable, and fold where they do not. The result is the flat case of memo D1: one class `Machine`, one object,
 * `pc` an enum over the positions plus `done`, one state attribute per (state declaration, M1 instance), one operation
 * per (rule, instance). Every OL name is a function of M1 ids, rule numbers and the `name` slots only, so it does not
 * move when another element is added. Pure.
 */

import { parseExpressionStrict } from '../../jjel/parser/parser';
import type { JjelExpression } from '../../jjel/types/ast';
import type { TextMetamodel, TextObject } from '../../codegen/textual/metamodel';
import type { OlAttribute, OlOperation, OlProgram, OlType, OlValue } from '../objectLayer/olTypes';
import { checkOpsem } from './opsemCheck';
import { desugarOpsem, OPSEM_AFTER_PREFIX, opsemUncaughtExits } from './opsemDesugar';
import { opsemModel } from './opsemModel';
import type { OpsemModel } from './opsemModel';
import { parseOpsem } from './opsemParse';
import type { OpsemBinaryOp, OpsemDecl, OpsemDiagnostic, OpsemDomain, OpsemDomainEq, OpsemExpr, OpsemLoc, OpsemSpec } from './opsemTypes';

// ── values ───────────────────────────────────────────────────────────────────

/** An OL expression over `pc` and the state variables, before printing. Constants are `int`, `bool`, `pos`. */
export type OpsemDyn =
    | { readonly k: 'int'; readonly v: number }
    | { readonly k: 'bool'; readonly v: boolean }
    /** A position literal, `done` included. */
    | { readonly k: 'pos'; readonly lit: string }
    | { readonly k: 'pc' }
    | { readonly k: 'var'; readonly attr: string }
    | { readonly k: 'un'; readonly op: '!' | '-'; readonly a: OpsemDyn }
    | { readonly k: 'bin'; readonly op: DynOp; readonly a: OpsemDyn; readonly b: OpsemDyn };

type DynOp = '|' | '&' | '=' | '!=' | '<' | '<=' | '>' | '>=' | '+' | '-' | '*' | 'div' | 'mod';

type Val =
    | { readonly k: 'obj'; readonly id: string }
    | { readonly k: 'block'; readonly owner: string; readonly feature: string; readonly cls: string }
    | { readonly k: 'done' }
    | { readonly k: 'null' }
    | { readonly k: 'int'; readonly v: number }
    | { readonly k: 'bool'; readonly v: boolean }
    | { readonly k: 'str'; readonly v: string }
    | { readonly k: 'dyn'; readonly e: OpsemDyn }
    /** P-2026-12-18-0816 (R-OPS-75): the position after the part `feature` of `owner`, made by the compiler. */
    | { readonly k: 'after'; readonly owner: string; readonly feature: string };

const NULL: Val = { k: 'null' };
const DONE: Val = { k: 'done' };

const valKey = (v: Val): string => {
    switch (v.k) {
        case 'obj': return `obj:${v.id}`;
        case 'block': return `block:${v.owner}/${v.feature}`;
        case 'int': case 'bool': case 'str': return `${v.k}:${String(v.v)}`;
        case 'dyn': return `dyn:${JSON.stringify(v.e)}`;
        case 'after': return `after:${v.owner}/${v.feature}`;
        default: return v.k;
    }
};

class CompileError extends Error {
    constructor(readonly code: string, message: string, readonly at: OpsemLoc, readonly object?: string) { super(message); }
}

// ── names ────────────────────────────────────────────────────────────────────

const IDENTIFIER = /^[A-Za-z][A-Za-z0-9_]*$/;

/**
 * An M1 id as the tail of an identifier, injectively: letters and digits stay, `_` is `__`, any other character is
 * `_x<hex>_`. Two ids never give one name, whatever else the model holds.
 */
export function opsemIdName(id: string): string {
    let out = '';
    for (const ch of id) {
        if (/[A-Za-z0-9]/.test(ch)) out += ch;
        else if (ch === '_') out += '__';
        else out += `_x${ch.codePointAt(0)!.toString(16)}_`;
    }
    return out;
}

/** The enum literal of the position of M1 object `id`. */
export const opsemPositionName = (id: string): string => `s_${opsemIdName(id)}`;
/**
 * P-2026-12-18-0816 (R-OPS-75): the enum literal of the position after the part `feature` of M1 object `id`. Never a
 * position's literal, nor another one's: in `opsemIdName` a `_` is followed by `_` or `x`, here by `a`.
 */
export const opsemAfterPositionName = (id: string, feature: string): string => `${opsemPositionName(id)}_after_${opsemIdName(feature)}`;
/** The operation of rule `rule` (1-based, text order) on M1 object `id`. */
export const opsemOperationName = (rule: number, id: string): string => `r${rule}_${opsemIdName(id)}`;
export const OPSEM_DONE = 'done';
export const OPSEM_PC = 'pc';
export const OPSEM_CLASS = 'Machine';

// ── result ───────────────────────────────────────────────────────────────────

/** Where an OL name comes from (chat C-2026-12-05-0140, 02:26; simulator report §8, A1 to A3). */
export interface OpsemTrace {
    /** The OL object, and the start instance it stands for. */
    readonly object: { readonly name: string; readonly id: string };
    /** pc literal to the M1 id of the position; `done` to `null`. In preorder, `done` last. */
    readonly positions: ReadonlyMap<string, string | null>;
    /** OL state attribute (not `pc`) to its M1 object and state name. */
    readonly vars: ReadonlyMap<string, { readonly id: string; readonly state: string }>;
    /** OL operation to the rule (1-based, text order, with its place in the text) and the M1 object it runs on. */
    readonly operations: ReadonlyMap<string, { readonly rule: number; readonly id: string; readonly line: number; readonly col: number }>;
    /**
     * P-2026-12-16-1709: the halting operation of each M1 object whose rule instances may divide by zero, to that object
     * and the first such rule (1-based, with its place in the text). Absent when no position divides. Not in
     * `operations`: it is no rule, and the Model view and the run's labels do not take it for one.
     */
    readonly divisionByZero?: ReadonlyMap<string, { readonly id: string; readonly rule: number; readonly line: number; readonly col: number }>;
    /**
     * P-2026-12-18-0816 (R-OPS-75): the pc literals of the positions after a part, made by the compiler where an arc
     * `final(x.f) -> T [g] / e` leaves the part, to the M1 object `x` and the slot `f`. Not in `positions`, which keeps
     * one literal per M1 object. Absent when the semantics leaves no part that way.
     */
    readonly connectors?: ReadonlyMap<string, { readonly id: string; readonly slot: string }>;
}

export interface OpsemCompileResult {
    readonly ok: boolean;
    /** Present when `ok`. */
    readonly program?: OlProgram;
    readonly trace?: OpsemTrace;
    /** The state attributes with no initial value (memo D3a): the program gives them no value (R-OL-20). */
    readonly free: readonly string[];
    /** Every diagnostic, the parser's, the checker's and the compiler's, sorted by place. */
    readonly diagnostics: readonly OpsemDiagnostic[];
    /** The guards and effects before printing, by operation: what the nondeterminism check and a simulator read. */
    readonly dyn?: ReadonlyMap<string, { readonly guard: OpsemDyn; readonly writes: ReadonlyMap<string, OpsemDyn> }>;
    /**
     * Present when `ok` (R-OPS-20, P-2026-12-10-2045): for every non-block attribute, the M1 id of each position whose
     * value of it is a position, to that position's pc literal (`done` included). A position whose value is no
     * position, or whose evaluation fails, is absent; those failures never reach `diagnostics`.
     */
    readonly statics?: ReadonlyMap<string, ReadonlyMap<string, string>>;
}

const errorsIn = (ds: readonly OpsemDiagnostic[]): boolean => ds.some(d => d.severity === 'error');
const sortDiagnostics = (ds: OpsemDiagnostic[]): OpsemDiagnostic[] => ds.sort((a, b) => a.line - b.line || a.col - b.col);

/** Parse and check only, no model (simulator report §8 A5: the editor lints while typing). */
export function lintOpsem(text: string, mm: TextMetamodel): { readonly spec: OpsemSpec; readonly diagnostics: readonly OpsemDiagnostic[] } {
    const parsed = parseOpsem(text);
    if (parsed.errors.length > 0) return { spec: parsed.spec, diagnostics: parsed.errors };
    // The fragment form becomes core before the check (P-2026-12-12-0200); a text without fragments passes as is.
    const sugar = desugarOpsem(parsed.spec, mm);
    if (sugar.diagnostics.length === 0) return { spec: parsed.spec, diagnostics: checkOpsem(sugar.spec, mm, sugar.pending) };
    return { spec: parsed.spec, diagnostics: sortDiagnostics([...sugar.diagnostics, ...checkOpsem(sugar.spec, mm, sugar.pending)]) };
}

// ── printing ─────────────────────────────────────────────────────────────────

const JJEL_OP: Record<DynOp, string> = {
    '|': 'or', '&': 'and', '=': '==', '!=': '!=', '<': '<', '<=': '<=', '>': '>', '>=': '>=', '+': '+', '-': '-', '*': '*',
    div: '/', mod: '%',
};

/**
 * `a div b` and `a mod b` in JjEL (P-2026-12-16-1709): `%` is the truncated remainder, as nuXmv `mod`, and
 * `(a - (a % b)) / b` the truncated quotient, exact, the shape `olExprToSmv` prints as nuXmv `/`. A divisor that is no
 * constant is masked, `if b == 0 then 0 else ...`: the 0 is never a value of a run, since the rule instance is disabled
 * wherever its divisor is zero (the `!Z` of its guard) and the halting operation fires instead; the mask is there so
 * that nuXmv encodes the model, which it refuses on any unmasked division whose divisor can be 0.
 */
function divisionText(op: 'div' | 'mod', x: OpsemDyn, y: OpsemDyn): string {
    const a = opsemDynText(x);
    const b = opsemDynText(y);
    const v = op === 'mod' ? `(${a} % ${b})` : `((${a} - (${a} % ${b})) / ${b})`;
    return y.k === 'int' ? v : `(if (${b} == 0) then 0 else ${v})`;
}

/** Fully parenthesised JjEL (memo §7, R-OPS-8). */
export function opsemDynText(e: OpsemDyn): string {
    switch (e.k) {
        case 'int': return e.v < 0 ? `(0 - ${-e.v})` : String(e.v);
        case 'bool': return String(e.v);
        case 'pos': return `'${e.lit}'`;
        case 'pc': return `self.[${OPSEM_PC}]`;
        case 'var': return `self.[${e.attr}]`;
        case 'un': return e.op === '!' ? `(not ${opsemDynText(e.a)})` : `(0 - ${opsemDynText(e.a)})`;
        case 'bin': return e.op === 'div' || e.op === 'mod' ? divisionText(e.op, e.a, e.b) : `(${opsemDynText(e.a)} ${JJEL_OP[e.op]} ${opsemDynText(e.b)})`;
    }
}

const INFIX_OP: Record<DynOp, string> = {
    '|': '|', '&': '&', '=': '==', '!=': '!=', '<': '<', '<=': '<=', '>': '>', '>=': '>=', '+': '+', '-': '-', '*': '*',
    div: 'div', mod: 'mod',
};
const INFIX_PREC: Record<DynOp, number> = { '|': 1, '&': 2, '=': 3, '!=': 3, '<': 3, '<=': 3, '>': 3, '>=': 3, '+': 4, '-': 4, '*': 5, div: 5, mod: 5 };
const UNARY_PREC = 6;

/**
 * A short infix text of `e` for a label (R-OPS-19, P-2026-12-10-2045): `!`, `&`, `|`, `==`, bare attribute names, a
 * position by its literal, parentheses only where precedence needs them. Not JjEL: `opsemDynText` is the OL's text.
 */
export function opsemDynInfix(e: OpsemDyn): string {
    const prec = (x: OpsemDyn): number => (x.k === 'bin' ? INFIX_PREC[x.op] : x.k === 'un' || (x.k === 'int' && x.v < 0) ? UNARY_PREC : UNARY_PREC + 1);
    const wrap = (x: OpsemDyn, paren: boolean): string => (paren ? `(${opsemDynInfix(x)})` : opsemDynInfix(x));
    switch (e.k) {
        case 'int': return String(e.v);
        case 'bool': return String(e.v);
        case 'pos': return e.lit;
        case 'pc': return OPSEM_PC;
        case 'var': return e.attr;
        case 'un': return `${e.op}${wrap(e.a, prec(e.a) < UNARY_PREC)}`;
        case 'bin': {
            const p = INFIX_PREC[e.op];
            const associative = e.op === '&' || e.op === '|' || e.op === '+' || e.op === '*';
            const left = wrap(e.a, p === 3 ? prec(e.a) <= p : prec(e.a) < p);
            // `div` and `mod` share the level of `*` but do not associate with it: `a * (b div c)` keeps its parentheses.
            const divisionOnRight = e.op === '*' && e.b.k === 'bin' && (e.b.op === 'div' || e.b.op === 'mod');
            const right = wrap(e.b, associative && !divisionOnRight ? prec(e.b) < p : prec(e.b) <= p);
            return `${left} ${INFIX_OP[e.op]} ${right}`;
        }
    }
}

/** The value of `e` on a valuation of `pc` and the state attributes: the reference semantics of the printed text. */
export function opsemDynEval(e: OpsemDyn, s: { readonly pc: string; readonly vars: Readonly<Record<string, number | boolean>> }): number | boolean | string {
    switch (e.k) {
        case 'int': case 'bool': return e.v;
        case 'pos': return e.lit;
        case 'pc': return s.pc;
        case 'var': return s.vars[e.attr];
        case 'un': { const a = opsemDynEval(e.a, s); return e.op === '!' ? !a : -(a as number); }
        case 'bin': {
            const a = opsemDynEval(e.a, s);
            const b = opsemDynEval(e.b, s);
            switch (e.op) {
                case '|': return (a as boolean) || (b as boolean);
                case '&': return (a as boolean) && (b as boolean);
                case '=': return a === b;
                case '!=': return a !== b;
                case '<': return (a as number) < (b as number);
                case '<=': return (a as number) <= (b as number);
                case '>': return (a as number) > (b as number);
                case '>=': return (a as number) >= (b as number);
                case '+': return (a as number) + (b as number);
                case '-': return (a as number) - (b as number);
                case '*': return (a as number) * (b as number);
                // The printed text's value: truncation, and the mask's 0 at a zero divisor; never -0.
                case 'div': return truncDiv(a as number, b as number);
                case 'mod': return truncMod(a as number, b as number);
            }
        }
    }
}

/** Truncated quotient, as nuXmv `/` and the printed `(a - (a % b)) / b`; 0 at `b = 0` (the mask); never -0. */
export const truncDiv = (a: number, b: number): number => (b === 0 ? 0 : (a - (a % b)) / b || 0);
/** Truncated remainder, as nuXmv `mod` and JjEL `%`; 0 at `b = 0` (the mask); never -0. */
export const truncMod = (a: number, b: number): number => (b === 0 ? 0 : a % b || 0);

const FALSE_DYN: OpsemDyn = { k: 'bool', v: false };
const orDyn = (a: OpsemDyn, b: OpsemDyn): OpsemDyn =>
    a.k === 'bool' ? (a.v ? a : b) : b.k === 'bool' ? (b.v ? b : a) : { k: 'bin', op: '|', a, b };
const andDyn = (a: OpsemDyn, b: OpsemDyn): OpsemDyn =>
    a.k === 'bool' ? (a.v ? b : a) : b.k === 'bool' ? (b.v ? a : b) : { k: 'bin', op: '&', a, b };
const notDyn = (a: OpsemDyn): OpsemDyn => (a.k === 'bool' ? { k: 'bool', v: !a.v } : { k: 'un', op: '!', a });

/**
 * Z(e), the states where evaluating `e` divides by zero (P-2026-12-16-1709, discovery §2.3), left to right: `&` and `|`
 * short-circuit, so `d != 0 & n mod d = 0` never divides. `nonZero(attr)` says that a state variable's domain excludes
 * 0; a constant divisor is never 0 (the compiler refuses one). Folded: `false` when nothing can divide.
 */
export function opsemDivZero(e: OpsemDyn, nonZero: (attr: string) => boolean = () => false): OpsemDyn {
    const z = (x: OpsemDyn): OpsemDyn => opsemDivZero(x, nonZero);
    switch (e.k) {
        case 'int': case 'bool': case 'pos': case 'pc': case 'var': return FALSE_DYN;
        case 'un': return z(e.a);
        case 'bin': {
            if (e.op === '&') return orDyn(z(e.a), andDyn(e.a, z(e.b)));
            if (e.op === '|') return orDyn(z(e.a), andDyn(notDyn(e.a), z(e.b)));
            const operands = orDyn(z(e.a), z(e.b));
            if (e.op !== 'div' && e.op !== 'mod') return operands;
            const zero: OpsemDyn = e.b.k === 'int' || (e.b.k === 'var' && nonZero(e.b.attr)) ? FALSE_DYN : { k: 'bin', op: '=', a: e.b, b: { k: 'int', v: 0 } };
            return orDyn(operands, zero);
        }
    }
}

/** The halting operation of position `id` when its rule instances may divide by zero (P-2026-12-16-1709). */
export const opsemDivZeroOperationName = (id: string): string => `z_${opsemIdName(id)}`;

function readsOf(e: OpsemDyn, out: Set<string>): Set<string> {
    if (e.k === 'pc') out.add(OPSEM_PC);
    else if (e.k === 'var') out.add(e.attr);
    else if (e.k === 'un') readsOf(e.a, out);
    else if (e.k === 'bin') { readsOf(e.a, out); readsOf(e.b, out); }
    return out;
}

function jjel(text: string): JjelExpression {
    const r = parseExpressionStrict(text);
    if (!r.expression || r.errors.length > 0) throw new Error(`opsem: cannot parse the printed JjEL '${text}': ${r.errors.map(e => e.message).join('; ')}`);
    return r.expression;
}

// ── the compiler ─────────────────────────────────────────────────────────────

type StateDecl = Extract<OpsemDecl, { k: 'state' }>;
type RuleDecl = Extract<OpsemDecl, { k: 'rule' }>;
type AttrDecl = Extract<OpsemDecl, { k: 'attr' }>;
type EvalDecl = Extract<OpsemDecl, { k: 'eval' }>;

interface Env {
    readonly dynamic: boolean;
    readonly binders: ReadonlyMap<string, Val>;
    readonly self?: string;
}

/** The bound beyond which the nondeterminism check gives up (memo §5, R-OPS-6). */
export const OPSEM_ENUMERATION_BOUND = 65536;

/** Compile the semantics `source` against metamodel `mm` and the M1 `objects` of one model. */
export function compileOpsem(source: string | OpsemSpec, mm: TextMetamodel, objects: readonly TextObject[]): OpsemCompileResult {
    let spec: OpsemSpec;
    if (typeof source === 'string') {
        const parsed = parseOpsem(source);
        if (parsed.errors.length > 0) return { ok: false, free: [], diagnostics: parsed.errors };
        spec = parsed.spec;
    } else spec = source;
    // The fragment form becomes core before the check (P-2026-12-12-0200); a spec without fragments passes as is.
    const sugar = desugarOpsem(spec, mm);
    spec = sugar.spec;
    // `pending` also names the positions after a part (P-2026-12-18-0816), which no equation gives.
    const checked = sugar.diagnostics.length === 0 ? checkOpsem(spec, mm, sugar.pending) : sortDiagnostics([...sugar.diagnostics, ...checkOpsem(spec, mm, sugar.pending)]);
    if (errorsIn(checked)) return { ok: false, free: [], diagnostics: checked };
    // Named exits left uncaught by this model (P-2026-12-12-1205): one error per instance, in place of the generic one.
    const uncaught = opsemUncaughtExits(sugar, mm, objects);
    const compiled = new Compiler(spec, opsemModel(mm, objects), [...checked]).run();
    if (uncaught.diagnostics.length === 0) return compiled;
    const generic = (d: OpsemDiagnostic): boolean => d.code === 'no-equation' && uncaught.generic.some(g => g.line === d.line && g.col === d.col && g.object === d.object);
    return { ok: false, free: compiled.free, diagnostics: sortDiagnostics([...compiled.diagnostics.filter(d => !generic(d)), ...uncaught.diagnostics]) };
}

class Compiler {
    private readonly control: string;
    private readonly controlAt: OpsemLoc;
    private readonly startDecl: Extract<OpsemDecl, { k: 'start' }>;
    private readonly attrs: readonly AttrDecl[];
    private readonly evals: readonly EvalDecl[];
    private readonly states: readonly StateDecl[];
    private readonly rules: readonly RuleDecl[];
    private readonly positions = new Map<string, string>();
    /** P-2026-12-18-0816: the positions after a part, by literal, as the rules name them. */
    private readonly afters = new Map<string, { readonly id: string; readonly slot: string }>();
    /** (M1 id, state name) to the OL attribute. */
    private readonly varOf = new Map<string, { attr: string; type: OlType }>();
    private readonly attrMemo = new Map<string, Val>();
    private readonly evalMemo = new Map<string, Val>();
    private readonly inProgress = new Set<string>();

    constructor(spec: OpsemSpec, private readonly m: OpsemModel, private readonly out: OpsemDiagnostic[]) {
        const of = <K extends OpsemDecl['k']>(k: K): Extract<OpsemDecl, { k: K }>[] => spec.decls.filter((d): d is Extract<OpsemDecl, { k: K }> => d.k === k);
        this.control = of('control')[0].cls;
        this.controlAt = of('control')[0].at;
        this.startDecl = of('start')[0];
        this.attrs = of('attr');
        this.evals = of('eval');
        this.states = of('state');
        this.rules = of('rule');
    }

    private report(code: string, at: OpsemLoc, message: string, object?: string, severity: 'error' | 'warning' = 'error'): void {
        this.out.push({ severity, code, message, line: at.line, col: at.col, ...(object !== undefined ? { object } : {}) });
    }

    /** Run `f`; a compile error becomes a diagnostic and the result `undefined`. */
    private guarded<T>(f: () => T): T | undefined {
        try {
            return f();
        } catch (e) {
            if (!(e instanceof CompileError)) throw e;
            this.report(e.code, e.at, e.message, e.object);
            return undefined;
        }
    }

    private cls(id: string): string { return this.m.objects.get(id)!.cls; }

    /** The most specific of the declarations whose class `cls` conforms to; ties go to the first in the text. */
    private mostSpecific<D extends { readonly cls: string }>(ds: readonly D[], cls: string): D | undefined {
        let best: D | undefined;
        for (const d of ds) {
            if (!this.m.isA(cls, d.cls)) continue;
            if (!best || this.m.depth(d.cls) > this.m.depth(best.cls)) best = d;
        }
        return best;
    }

    // ── static and dynamic evaluation ────────────────────────────────────────

    private position(v: Val, at: OpsemLoc): string {
        if (v.k === 'done') return OPSEM_DONE;
        if (v.k === 'after') {
            const lit = opsemAfterPositionName(v.owner, v.feature);
            if (!this.afters.has(lit)) this.afters.set(lit, { id: v.owner, slot: v.feature });
            return lit;
        }
        if (v.k === 'obj') {
            const lit = this.positions.get(v.id);
            if (lit) return lit;
            throw new CompileError('not-a-position', `${v.id} (${this.cls(v.id)}) is no instance of the control class ${this.control}`, at, v.id);
        }
        throw new CompileError('not-a-position', `a ${v.k === 'null' ? 'null' : v.k} value is no position`, at);
    }

    private toDyn(v: Val, at: OpsemLoc): OpsemDyn {
        switch (v.k) {
            case 'int': return { k: 'int', v: v.v };
            case 'bool': return { k: 'bool', v: v.v };
            case 'dyn': return v.e;
            case 'obj': case 'done': case 'after': return { k: 'pos', lit: this.position(v, at) };
            default: throw new CompileError('type', `a ${v.k} value has no place in a step`, at);
        }
    }

    private int(v: Val, at: OpsemLoc, what: string): number {
        if (v.k === 'int') return v.v;
        throw new CompileError('type', `${what} needs an integer, found ${v.k}`, at);
    }

    private bool(v: Val, at: OpsemLoc, what: string): boolean {
        if (v.k === 'bool') return v.v;
        throw new CompileError('type', `${what} needs a boolean, found ${v.k}`, at);
    }

    private feature(t: Val, name: string, at: OpsemLoc): Val {
        if (t.k === 'null') return NULL;
        if (t.k === 'block') {
            if (name === 'first') {
                const ids = this.blockIds(t);
                return ids.length > 0 ? { k: 'obj', id: ids[0] } : NULL;
            }
            if (name === 'owner') return { k: 'obj', id: t.owner };
            throw new CompileError('navigation', `a block has no '.${name}' (only first and owner)`, at, t.owner);
        }
        if (t.k !== 'obj') throw new CompileError('type', `'.${name}' on a ${t.k} value`, at);
        const place = this.m.place.get(t.id);
        switch (name) {
            case 'first': throw new CompileError('navigation', "'.first' applies to a block, not to an object", at, t.id);
            case 'owner': return place ? { k: 'obj', id: place.owner } : NULL;
            case 'block': return place?.many ? { k: 'block', owner: place.owner, feature: place.feature, cls: this.blockCls(place.owner, place.feature) } : NULL;
            case 'following': {
                if (!place?.many) return NULL;
                const ids = this.blockIds({ owner: place.owner, feature: place.feature });
                const i = ids.indexOf(t.id);
                return i >= 0 && i + 1 < ids.length ? { k: 'obj', id: ids[i + 1] } : NULL;
            }
            default: break;
        }
        const o = this.m.objects.get(t.id)!;
        const f = this.m.features(o.cls).find(x => x.name === name);
        if (!f) throw new CompileError('unknown-feature', `${t.id} (${o.cls}) has no feature '${name}'`, at, t.id);
        if (f.kind === 'containment' && f.many) return { k: 'block', owner: t.id, feature: name, cls: f.type };
        const raw = o.slots[name];
        if (raw === undefined || raw === null) return NULL;
        if (f.kind === 'attribute') {
            if (f.many) throw new CompileError('type', `the many-valued attribute ${o.cls}.${name} has no place here`, at, t.id);
            if (typeof raw === 'number') return { k: 'int', v: raw };
            if (typeof raw === 'boolean') return { k: 'bool', v: raw };
            if (typeof raw === 'string') return { k: 'str', v: raw };
            throw new CompileError('type', `the value of ${o.cls}.${name} is not a number, a boolean or a string`, at, t.id);
        }
        if (typeof raw === 'string' && this.m.objects.has(raw)) return { k: 'obj', id: raw };
        return NULL;
    }

    private blockIds(b: { owner: string; feature: string }): string[] {
        const v = this.m.objects.get(b.owner)!.slots[b.feature];
        return (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && this.m.objects.has(x));
    }

    private blockCls(owner: string, feature: string): string {
        return this.m.features(this.cls(owner)).find(f => f.name === feature)?.type ?? '';
    }

    private call(name: string, arg: Val, at: OpsemLoc): Val {
        // P-2026-12-18-0816: `after:f(x)`, the position after the part x.f; no equation, a value of pc of its own.
        if (name.startsWith(OPSEM_AFTER_PREFIX)) {
            if (arg.k !== 'obj') throw new CompileError('no-equation', `the position after a part of a ${arg.k} value`, at);
            return { k: 'after', owner: arg.id, feature: name.slice(OPSEM_AFTER_PREFIX.length) };
        }
        if (name === 'eval') {
            if (arg.k !== 'obj') throw new CompileError('no-equation', `eval of a ${arg.k} value`, at);
            const cls = this.cls(arg.id);
            const d = this.mostSpecific(this.evals, cls);
            if (!d) throw new CompileError('no-equation', `no eval equation for ${cls}`, at, arg.id);
            const key = `eval|${arg.id}`;
            const memo = this.evalMemo.get(key);
            if (memo) return memo;
            if (this.inProgress.has(key)) throw new CompileError('attr-cycle', `eval of ${arg.id} reaches itself`, at, arg.id);
            this.inProgress.add(key);
            try {
                const v = this.ev(d.body, { dynamic: true, binders: new Map(d.binder ? [[d.binder, arg]] : []), self: arg.id });
                this.evalMemo.set(key, v);
                return v;
            } finally {
                this.inProgress.delete(key);
            }
        }
        const d = this.attrEquation(name, arg);
        if (!d) {
            const what = arg.k === 'block' ? `a block of ${arg.cls}` : arg.k === 'obj' ? `${this.cls(arg.id)}` : `a ${arg.k} value`;
            throw new CompileError('no-equation', `no equation of '${name}' for ${what}`, at, arg.k === 'obj' ? arg.id : arg.k === 'block' ? arg.owner : undefined);
        }
        const key = `${name}|${valKey(arg)}`;
        const memo = this.attrMemo.get(key);
        if (memo) return memo;
        if (this.inProgress.has(key)) {
            throw new CompileError('attr-cycle', `'${name}' of ${valKey(arg)} depends on itself`, at, arg.k === 'obj' ? arg.id : arg.k === 'block' ? arg.owner : undefined);
        }
        this.inProgress.add(key);
        try {
            const place = d.slot !== undefined && arg.k === 'obj' ? this.m.place.get(arg.id) : undefined;
            const binders = new Map<string, Val>(place ? [[d.binder, { k: 'obj', id: place.owner }]] : [[d.binder, arg]]);
            if (place && d.child !== undefined) binders.set(d.child, arg);
            const v = this.ev(d.body, { dynamic: false, binders });
            this.attrMemo.set(key, v);
            return v;
        } finally {
            this.inProgress.delete(key);
        }
    }

    /**
     * The equation of `name` for `arg` (P-2026-12-12-1305): on an object with a place, first the owner equations of
     * its containment feature by the class of its owner, the most specific, ties to the first in the text; then, and on
     * a root, the equations by its own class. On a block, the block equations.
     */
    private attrEquation(name: string, arg: Val): AttrDecl | undefined {
        if (arg.k === 'block') return this.mostSpecific(this.attrs.filter(x => x.name === name && x.block), arg.cls);
        if (arg.k !== 'obj') return undefined;
        const place = this.m.place.get(arg.id);
        const byOwner = place ? this.mostSpecific(this.attrs.filter(x => x.name === name && x.slot === place.feature), this.cls(place.owner)) : undefined;
        return byOwner ?? this.mostSpecific(this.attrs.filter(x => x.name === name && !x.block && x.slot === undefined), this.cls(arg.id));
    }

    private equal(a: Val, b: Val): boolean {
        return valKey(a) === valKey(b);
    }

    private ev(e: OpsemExpr, env: Env): Val {
        switch (e.k) {
            case 'int': return { k: 'int', v: e.value };
            case 'bool': return { k: 'bool', v: e.value };
            case 'done': return DONE;
            case 'pc':
                if (!env.dynamic) throw new CompileError('misplaced', "'pc' is read only in rules and eval", e.at);
                return { k: 'dyn', e: { k: 'pc' } };
            case 'self':
                if (!env.self) throw new CompileError('misplaced', "'self' is bound only inside eval", e.at);
                return { k: 'obj', id: env.self };
            case 'name': {
                const b = env.binders.get(e.name);
                if (b) return b;
                if (env.self) return this.feature({ k: 'obj', id: env.self }, e.name, e.at);
                throw new CompileError('unknown-name', `'${e.name}' is no binder`, e.at);
            }
            case 'feature': return this.feature(this.ev(e.target, env), e.name, e.at);
            case 'state': {
                if (!env.dynamic) throw new CompileError('misplaced', `'.[${e.name}]' is read only in rules and eval`, e.at);
                return { k: 'dyn', e: { k: 'var', attr: this.stateVar(this.ev(e.target, env), e.name, e.at).attr } };
            }
            case 'call': return this.call(e.name, this.ev(e.arg, env), e.at);
            case 'unary': {
                const a = this.ev(e.arg, env);
                if (a.k === 'dyn') return { k: 'dyn', e: { k: 'un', op: e.op, a: a.e } };
                return e.op === '!' ? { k: 'bool', v: !this.bool(a, e.at, "'!'") } : { k: 'int', v: -this.int(a, e.at, "unary '-'") };
            }
            case 'binary': {
                const l = this.ev(e.left, env);
                if (e.op === '??') return l.k === 'null' ? this.ev(e.right, env) : l;
                const r = this.ev(e.right, env);
                return this.binary(e.op, l, r, e.at);
            }
            case 'case': {
                const s = this.ev(e.subject, env);
                if (s.k === 'obj') {
                    const cls = this.cls(s.id);
                    const arm = e.arms.find(a => a.lit === undefined && this.m.isA(cls, a.cls));
                    if (arm) return this.ev(arm.body, { ...env, binders: new Map([...env.binders, ...(arm.binder ? [[arm.binder, s] as [string, Val]] : [])]) });
                }
                // P-2026-12-06-1940: a string subject (an operator attribute) by its literal arm.
                if (s.k === 'str') {
                    const arm = e.arms.find(a => a.lit === s.v);
                    if (arm) return this.ev(arm.body, env);
                }
                if (e.otherwise) return this.ev(e.otherwise, env);
                throw new CompileError('no-equation', `'case' has no arm for ${s.k === 'obj' ? this.cls(s.id) : `a ${s.k} value`} and no else`, e.at, s.k === 'obj' ? s.id : undefined);
            }
        }
    }

    private binary(op: OpsemBinaryOp, l: Val, r: Val, at: OpsemLoc): Val {
        const o = op as DynOp;
        if (l.k !== 'dyn' && r.k !== 'dyn') {
            switch (o) {
                case '=': return { k: 'bool', v: this.equal(l, r) };
                case '!=': return { k: 'bool', v: !this.equal(l, r) };
                case '&': return { k: 'bool', v: this.bool(l, at, "'&'") && this.bool(r, at, "'&'") };
                case '|': return { k: 'bool', v: this.bool(l, at, "'|'") || this.bool(r, at, "'|'") };
                case '<': return { k: 'bool', v: this.int(l, at, "'<'") < this.int(r, at, "'<'") };
                case '<=': return { k: 'bool', v: this.int(l, at, "'<='") <= this.int(r, at, "'<='") };
                case '>': return { k: 'bool', v: this.int(l, at, "'>'") > this.int(r, at, "'>'") };
                case '>=': return { k: 'bool', v: this.int(l, at, "'>='") >= this.int(r, at, "'>='") };
                case '+': return { k: 'int', v: this.int(l, at, "'+'") + this.int(r, at, "'+'") };
                case '-': return { k: 'int', v: this.int(l, at, "'-'") - this.int(r, at, "'-'") };
                case '*': return { k: 'int', v: this.int(l, at, "'*'") * this.int(r, at, "'*'") };
                case 'div': case 'mod': {
                    const a = this.int(l, at, `'${o}'`);
                    const b = this.int(r, at, `'${o}'`);
                    if (b === 0) throw new CompileError('division-by-zero', `'${o}' by the constant 0`, at);
                    return { k: 'int', v: o === 'div' ? truncDiv(a, b) : truncMod(a, b) };
                }
            }
        }
        // P-2026-12-16-1709: a constant zero divisor is a defect of the text, wherever it stands.
        if ((o === 'div' || o === 'mod') && r.k === 'int' && r.v === 0) throw new CompileError('division-by-zero', `'${o}' by the constant 0`, at);
        // One side reads the state: a boolean constant on the other side of '&' or '|' folds away.
        if (o === '&' || o === '|') {
            const unit = o === '&';
            for (const [c, other] of [[l, r], [r, l]] as const) {
                if (c.k === 'bool') return c.v === unit ? other : c;
            }
        }
        return { k: 'dyn', e: { k: 'bin', op: o, a: this.toDyn(l, at), b: this.toDyn(r, at) } };
    }

    private stateVar(t: Val, name: string, at: OpsemLoc): { attr: string; type: OlType } {
        if (t.k !== 'obj') throw new CompileError('unknown-state', `'.[${name}]' of a ${t.k} value`, at);
        const v = this.varOf.get(`${t.id}|${name}`);
        if (!v) throw new CompileError('unknown-state', `${t.id} (${this.cls(t.id)}) has no state '${name}'`, at, t.id);
        return v;
    }

    // ── domains ──────────────────────────────────────────────────────────────

    private domain(d: OpsemDomain, binders: ReadonlyMap<string, Val>, where: readonly OpsemDomainEq[], id: string, depth = 0): OlType {
        if (d.k === 'bool') return { kind: 'boolean' };
        const env: Env = { dynamic: false, binders };
        if (d.k === 'range') {
            const lo = this.ev(d.lo, env);
            const hi = this.ev(d.hi, env);
            if (lo.k !== 'int' || hi.k !== 'int') throw new CompileError('domain', `the bounds of the range of ${id} are not integers (${lo.k} .. ${hi.k})`, d.at, id);
            if (lo.v > hi.v) throw new CompileError('domain', `the range ${lo.v} .. ${hi.v} of ${id} is empty`, d.at, id);
            return { kind: 'range', lo: lo.v, hi: hi.v };
        }
        if (depth > 64) throw new CompileError('attr-cycle', `the domain function '${d.name}' does not terminate on ${id}`, d.at, id);
        const arg = this.ev(d.arg, env);
        if (arg.k !== 'obj') throw new CompileError('domain', `'${d.name}' of a ${arg.k} value: ${id} has no domain`, d.at, id);
        const eq = this.mostSpecific(where.filter(w => w.name === d.name), this.cls(arg.id));
        if (!eq) throw new CompileError('no-equation', `no equation of '${d.name}' for ${this.cls(arg.id)}`, d.at, arg.id);
        return this.domain(eq.domain, new Map(eq.binder ? [[eq.binder, arg]] : []), where, id, depth + 1);
    }

    // ── the program ──────────────────────────────────────────────────────────

    run(): OpsemCompileResult {
        const m = this.m;
        const at0 = this.startDecl.at;

        // Positions, in preorder.
        for (const id of m.preorder) if (m.isA(this.cls(id), this.control)) this.positions.set(id, opsemPositionName(id));

        // The start instance and the object's name.
        const starts = m.preorder.filter(id => m.isA(this.cls(id), this.startDecl.cls));
        if (starts.length !== 1) {
            this.report('start-instances', at0, `the start class ${this.startDecl.cls} has ${starts.length} instances, not one`);
            return this.fail();
        }
        const startId = starts[0];
        const startName = m.objects.get(startId)!.slots.name;
        const objectName = typeof startName === 'string' && IDENTIFIER.test(startName) && startName !== OPSEM_CLASS ? startName : 'main';

        // State variables: names first (they depend on how many share a name), then domains and initial values.
        const instances: { d: StateDecl; id: string }[] = [];
        for (const d of this.states) for (const id of m.preorder) if (m.isA(this.cls(id), d.cls)) instances.push({ d, id });
        const nameOf = (id: string): string | undefined => {
            const n = m.objects.get(id)!.slots.name;
            return typeof n === 'string' && IDENTIFIER.test(n) ? n : undefined;
        };
        const plainCount = new Map<string, number>();
        for (const { id } of instances) { const n = nameOf(id); if (n) plainCount.set(n, (plainCount.get(n) ?? 0) + 1); }
        const declsPerClassOfId = (id: string): number => this.states.filter(d => m.isA(this.cls(id), d.cls)).length;
        const features: OlAttribute[] = [];
        const values: OlValue[] = [];
        const free: string[] = [];
        const vars = new Map<string, { id: string; state: string }>();
        for (const { d, id } of instances) {
            const n = nameOf(id);
            const plain = n !== undefined && n !== OPSEM_PC && plainCount.get(n) === 1 && declsPerClassOfId(id) === 1;
            const attr = plain ? n! : `${n ?? 'v'}_${d.name}_${opsemIdName(id)}`;
            const binders = new Map<string, Val>([[d.binder, { k: 'obj', id }]]);
            const type = this.guarded(() => this.domain(d.domain, binders, d.where, id));
            if (!type) continue;
            const init = d.init ? this.guarded(() => this.ev(d.init!, { dynamic: false, binders })) : NULL;
            if (init === undefined) continue;
            let initText: string | undefined;
            if (init.k === 'null') {
                free.push(attr); // R-OL-20: no value, the variable starts unconstrained
            } else if (type.kind === 'boolean' && init.k === 'bool') {
                initText = String(init.v);
            } else if (type.kind === 'range' && init.k === 'int' && init.v >= type.lo && init.v <= type.hi) {
                initText = String(init.v);
            } else {
                const shown = init.k === 'int' || init.k === 'bool' || init.k === 'str' ? `${init.k} ${String(init.v)}` : init.k;
                this.report('domain', d.init!.at, `the initial value (${shown}) of ${id} is not in its domain`, id);
                continue;
            }
            this.varOf.set(`${id}|${d.name}`, { attr, type });
            vars.set(attr, { id, state: d.name });
            features.push({ kind: 'attribute', name: attr, type, isFrozen: false });
            if (initText !== undefined) values.push({ feature: attr, expr: jjel(initText) });
        }

        // The start position.
        const startPc = this.guarded(() => this.position(this.ev(this.startDecl.value, { dynamic: false, binders: new Map([[this.startDecl.binder, { k: 'obj', id: startId }]]) }), this.startDecl.value.at));

        // Rule instances.
        const operations: OlOperation[] = [];
        const comments: Record<string, string> = {};
        const opTrace = new Map<string, { rule: number; id: string; line: number; col: number }>();
        const dyn = new Map<string, { guard: OpsemDyn; writes: Map<string, OpsemDyn> }>();
        const byObject = new Map<string, string[]>();
        for (const r of this.rules) {
            for (const id of m.preorder) {
                if (!m.isA(this.cls(id), r.cls)) continue;
                const built = this.guarded(() => this.instance(r, id));
                if (!built) continue;
                const name = opsemOperationName(r.index, id);
                operations.push({
                    name,
                    pre: jjel(opsemDynText(built.guard)),
                    body: [...built.writes].map(([attr, v]) => ({ kind: 'assign' as const, op: ':=' as const, target: jjel(`self.[${attr}]`), value: jjel(opsemDynText(v)) })),
                });
                comments[name] = `rule ${r.index} (${r.cls} ${r.binder}, line ${r.at.line}) on ${id}`;
                opTrace.set(name, { rule: r.index, id, line: r.at.line, col: r.at.col });
                dyn.set(name, built);
                byObject.set(id, [...(byObject.get(id) ?? []), name]);
            }
        }

        // P-2026-12-16-1709, discovery §2.3: where some rule instance of an object would divide by zero, in its guard or,
        // the guard holding, in its writes, every instance of the object is disabled (`!Z & guard`) and one operation
        // halts in its place. `dyn` keeps the rules' own guards. No division, no change: the program is the same.
        const typeOfAttr = new Map(features.map(f => [f.name, f.type]));
        const nonZero = (attr: string): boolean => { const t = typeOfAttr.get(attr); return t?.kind === 'range' && (t.lo > 0 || t.hi < 0); };
        const isFalse = (e: OpsemDyn): boolean => e.k === 'bool' && !e.v;
        const divisionByZero = new Map<string, { id: string; rule: number; line: number; col: number }>();
        for (const [id, names] of byObject) {
            let zp: OpsemDyn = FALSE_DYN;
            let first: { rule: number; line: number; col: number } | undefined;
            const seen = new Set<string>(); // the two arms of a test share the Z of their condition
            for (const name of names) {
                const d = dyn.get(name)!;
                let zw: OpsemDyn = FALSE_DYN;
                for (const w of d.writes.values()) zw = orDyn(zw, opsemDivZero(w, nonZero));
                const zr = orDyn(opsemDivZero(d.guard, nonZero), andDyn(d.guard, zw));
                if (isFalse(zr) || seen.has(JSON.stringify(zr))) continue;
                seen.add(JSON.stringify(zr));
                zp = orDyn(zp, zr);
                first ??= opTrace.get(name);
            }
            if (isFalse(zp) || !first) continue;
            for (const name of names) {
                const i = operations.findIndex(o => o.name === name);
                operations[i] = { ...operations[i], pre: jjel(opsemDynText(andDyn(notDyn(zp), dyn.get(name)!.guard))) };
            }
            const zname = opsemDivZeroOperationName(id);
            operations.push({ name: zname, pre: jjel(opsemDynText(zp)), body: [], halt: true });
            comments[zname] = `division by zero at ${id}: rule ${first.rule}, line ${first.line}`;
            divisionByZero.set(zname, { id, rule: first.rule, line: first.line, col: first.col });
        }

        // Stuck positions: a control instance that no rule applies to and that a run can reach, the start or the target
        // of a write of pc (R-OPS-81). A position nothing reaches cannot stop a run: a Compound written as its list,
        // `initial -> c.stmts` (R-OPS-77). Its literal stays in pc's enum, so positions, .smv and trace do not change.
        const reached = new Set<string>(startPc !== undefined ? [startPc] : []);
        for (const d of dyn.values()) { const pc = d.writes.get(OPSEM_PC); if (pc?.k === 'pos') reached.add(pc.lit); }
        for (const [id, lit] of this.positions) {
            if (reached.has(lit) && !this.rules.some(r => m.isA(this.cls(id), r.cls))) {
                this.report('stuck', this.controlAt, `${id} (${this.cls(id)}) is a position that no rule applies to: a run stops there`, id, 'warning');
            }
        }

        // P-2026-12-18-0816: each position after a part right after its object's own literal, or where the object would
        // stand in preorder when it is no position; none, and the literals are as before.
        const afterOf = new Map<string, string[]>();
        for (const [lit, a] of this.afters) afterOf.set(a.id, [...(afterOf.get(a.id) ?? []), lit]);
        const ordered: string[] = [];
        for (const id of m.preorder) {
            const own = this.positions.get(id);
            if (own) ordered.push(own);
            ordered.push(...(afterOf.get(id) ?? []).sort((p, q) => this.slotIndex(this.afters.get(p)!) - this.slotIndex(this.afters.get(q)!)));
        }
        const literals = [...ordered, OPSEM_DONE];
        if (!errorsIn(this.out)) this.nondeterminism(byObject, dyn, literals, features, opTrace);

        if (errorsIn(this.out) || startPc === undefined) return this.fail(free);

        const pcType: OlType = { kind: 'enum', literals };
        const program: OlProgram = {
            name: objectName,
            stepMode: 'interleave',
            classes: [{
                name: OPSEM_CLASS,
                features: [{ kind: 'attribute', name: OPSEM_PC, type: pcType, isFrozen: false }, ...features],
                operations,
            }],
            objects: [{
                name: objectName,
                class: OPSEM_CLASS,
                values: [{ feature: OPSEM_PC, expr: jjel(`'${startPc}'`) }, ...values],
                comments,
            }],
            // R-OL-21: reaching done is termination, not deadlock.
            terminatedWhen: jjel(`${objectName}.[${OPSEM_PC}] == '${OPSEM_DONE}'`),
        };
        const positions = new Map<string, string | null>([...[...this.positions].map(([id, lit]) => [lit, id] as [string, string | null]), [OPSEM_DONE, null]]);
        return {
            ok: true, program, free,
            trace: {
                object: { name: objectName, id: startId }, positions, vars, operations: opTrace, ...(divisionByZero.size > 0 ? { divisionByZero } : {}),
                ...(this.afters.size > 0 ? { connectors: new Map(literals.filter(l => this.afters.has(l)).map(l => [l, this.afters.get(l)!] as const)) } : {}),
            },
            diagnostics: sortDiagnostics(this.out),
            dyn,
            statics: this.statics(),
        };
    }

    /**
     * R-OPS-20: every non-block attribute on every position it has an equation for, kept when the value is a position.
     * Runs last, on what the program no longer reads; a compile error here is thrown away, never reported.
     */
    private statics(): Map<string, Map<string, string>> {
        const out = new Map<string, Map<string, string>>();
        const names = [...new Set(this.attrs.filter(d => !d.block).map(d => d.name))];
        for (const name of names) {
            const byId = new Map<string, string>();
            for (const id of this.positions.keys()) {
                if (!this.attrEquation(name, { k: 'obj', id })) continue;
                let v: Val;
                try {
                    v = this.call(name, { k: 'obj', id }, this.controlAt);
                } catch (e) {
                    if (e instanceof CompileError) continue;
                    throw e;
                }
                if (v.k === 'done') byId.set(id, OPSEM_DONE);
                else if (v.k === 'after' && this.afters.has(opsemAfterPositionName(v.owner, v.feature))) byId.set(id, opsemAfterPositionName(v.owner, v.feature));
                else if (v.k === 'obj' && this.positions.has(v.id)) byId.set(id, this.positions.get(v.id)!);
            }
            if (byId.size > 0) out.set(name, byId);
        }
        return out;
    }

    /** The place of a slot among the features of its object's class, to order the positions after its parts. */
    private slotIndex(a: { readonly id: string; readonly slot: string }): number {
        return this.m.features(this.cls(a.id)).findIndex(f => f.name === a.slot);
    }

    private fail(free: string[] = []): OpsemCompileResult {
        return { ok: false, free, diagnostics: sortDiagnostics(this.out) };
    }

    /** One (rule, instance): the guard and the parallel assignment, unrolled. */
    private instance(r: RuleDecl, id: string): { guard: OpsemDyn; writes: Map<string, OpsemDyn> } {
        const env: Env = { dynamic: true, binders: new Map([[r.binder, { k: 'obj', id }]]) };
        const g = this.ev(r.guard, env);
        let guard: OpsemDyn;
        if (g.k === 'dyn') guard = g.e;
        else guard = { k: 'bool', v: this.bool(g, r.guard.at, `the guard of rule ${r.index}`) };
        if (g.k === 'dyn' && !this.isBooleanDyn(g.e)) throw new CompileError('type', `the guard of rule ${r.index} is not a boolean`, r.guard.at, id);
        const writes = new Map<string, OpsemDyn>();
        for (const f of r.effects) {
            if (f.k === 'pc') {
                const v = this.ev(f.value, env);
                if (v.k === 'dyn') throw new CompileError('not-a-position', `rule ${r.index} assigns pc a value that reads the state; pc takes positions only`, f.value.at, id);
                writes.set(OPSEM_PC, { k: 'pos', lit: this.position(v, f.value.at) });
                continue;
            }
            const target = this.stateVar(this.ev(f.target, env), f.name, f.at);
            if (writes.has(target.attr)) throw new CompileError('double-write', `rule ${r.index} assigns ${target.attr} twice on ${id}`, f.at, id);
            const v = this.ev(f.value, env);
            const d = this.toDyn(v, f.value.at);
            if (d.k === 'pos') throw new CompileError('type', `rule ${r.index} assigns a position to ${target.attr}`, f.value.at, id);
            const isBool = d.k === 'bool' || (d.k !== 'int' && this.isBooleanDyn(d));
            if ((target.type.kind === 'boolean') !== isBool) {
                throw new CompileError('type', `rule ${r.index} assigns ${isBool ? 'a boolean' : 'an integer'} to ${target.attr}, of type ${target.type.kind}`, f.value.at, id);
            }
            writes.set(target.attr, d);
        }
        return { guard, writes };
    }

    private boolAttrs = (): Set<string> => new Set([...this.varOf.values()].filter(v => v.type.kind === 'boolean').map(v => v.attr));

    private isBooleanDyn(e: OpsemDyn): boolean {
        switch (e.k) {
            case 'bool': return true;
            case 'int': case 'pos': case 'pc': return false;
            case 'var': return this.boolAttrs().has(e.attr);
            case 'un': return e.op === '!';
            case 'bin': return !['+', '-', '*', 'div', 'mod'].includes(e.op);
        }
    }

    /** Two rule instances on one M1 object whose guards hold together in some valuation (memo §5, warning). */
    private nondeterminism(
        byObject: ReadonlyMap<string, readonly string[]>,
        dyn: ReadonlyMap<string, { guard: OpsemDyn }>,
        literals: readonly string[],
        features: readonly OlAttribute[],
        opTrace: ReadonlyMap<string, { rule: number; line: number; col: number }>,
    ): void {
        const typeOf = new Map(features.map(f => [f.name, f.type]));
        const domainOf = (name: string): readonly (string | number | boolean)[] => {
            if (name === OPSEM_PC) return literals;
            const t = typeOf.get(name)!;
            if (t.kind === 'boolean') return [false, true];
            if (t.kind === 'range') return Array.from({ length: t.hi - t.lo + 1 }, (_, i) => t.lo + i);
            return [];
        };
        for (const [id, ops] of byObject) {
            for (let i = 0; i < ops.length; i++) {
                for (let j = i + 1; j < ops.length; j++) {
                    const a = dyn.get(ops[i])!.guard;
                    const b = dyn.get(ops[j])!.guard;
                    const reads = [...readsOf(b, readsOf(a, new Set()))];
                    const size = reads.reduce((n, x) => n * domainOf(x).length, 1);
                    const at = opTrace.get(ops[j])!;
                    const loc: OpsemLoc = { line: at.line, col: at.col, offset: 0 };
                    const ri = opTrace.get(ops[i])!.rule;
                    const rj = at.rule;
                    if (size > OPSEM_ENUMERATION_BOUND) {
                        this.report('nondeterminism-undecided', loc, `rules ${ri} and ${rj} on ${id}: ${size} valuations, above ${OPSEM_ENUMERATION_BOUND}`, id, 'warning');
                        continue;
                    }
                    if (this.overlap(a, b, reads, domainOf)) {
                        this.report('nondeterminism', loc, `rules ${ri} and ${rj} are both enabled on ${id} in some state: the step chooses`, id, 'warning');
                    }
                }
            }
        }
    }

    private overlap(a: OpsemDyn, b: OpsemDyn, reads: readonly string[], domainOf: (n: string) => readonly (string | number | boolean)[]): boolean {
        const vals: Record<string, number | boolean> = {};
        let pc = OPSEM_DONE;
        const go = (k: number): boolean => {
            if (k === reads.length) {
                const s = { pc, vars: vals };
                return opsemDynEval(a, s) === true && opsemDynEval(b, s) === true;
            }
            for (const v of domainOf(reads[k])) {
                if (reads[k] === OPSEM_PC) pc = v as string;
                else vals[reads[k]] = v as number | boolean;
                if (go(k + 1)) return true;
            }
            return false;
        };
        return go(0);
    }
}

/** The JjEL guard of a rule instance, as printed, for a reader that wants the text (tests, the simulator). */
export const opsemGuardText = (r: OpsemCompileResult, operation: string): string | undefined => {
    const d = r.dyn?.get(operation);
    return d ? opsemDynText(d.guard) : undefined;
};
