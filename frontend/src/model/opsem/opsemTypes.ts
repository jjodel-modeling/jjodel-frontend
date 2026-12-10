/**
 * opsemTypes: the abstract syntax of the operational semantics rules and their diagnostics
 * (docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md §3, P-2026-12-05-0215).
 *
 * A specification attaches to the metaclasses of a metamodel: attribute equations (static control), `eval`
 * equations (expression evaluation, unrolled at compile time) and guarded rules (the steps). Pure types.
 */

/** A place in the semantics text: 1-based line and column, 0-based offset. */
export interface OpsemLoc {
    readonly line: number;
    readonly col: number;
    readonly offset: number;
}

/** A stretch of the semantics text: 0-based offsets, `end` exclusive (R-OPS-20, P-2026-12-10-2045). */
export interface OpsemSpan {
    readonly start: number;
    readonly end: number;
}

export type OpsemSeverity = 'error' | 'warning';

/** A located finding of the parser, the checker or the compiler; `object` names the M1 object of a model-level one. */
export interface OpsemDiagnostic {
    readonly severity: OpsemSeverity;
    readonly code: string;
    readonly message: string;
    readonly line: number;
    readonly col: number;
    readonly object?: string;
}

export type OpsemBinaryOp = '??' | '|' | '&' | '=' | '!=' | '<' | '<=' | '>' | '>=' | '+' | '-' | '*';
export type OpsemUnaryOp = '!' | '-';

export type OpsemExpr =
    | { readonly k: 'int'; readonly value: number; readonly at: OpsemLoc }
    | { readonly k: 'bool'; readonly value: boolean; readonly at: OpsemLoc }
    | { readonly k: 'done'; readonly at: OpsemLoc }
    | { readonly k: 'pc'; readonly at: OpsemLoc }
    | { readonly k: 'self'; readonly at: OpsemLoc }
    /** A binder, or inside `eval` a feature of `self`. */
    | { readonly k: 'name'; readonly name: string; readonly at: OpsemLoc }
    /** `x.f`: a feature or a navigation primitive. */
    | { readonly k: 'feature'; readonly target: OpsemExpr; readonly name: string; readonly at: OpsemLoc }
    /** `x.[v]`: the state variable `v` of the M1 object `x`. */
    | { readonly k: 'state'; readonly target: OpsemExpr; readonly name: string; readonly at: OpsemLoc }
    /** `f(x)`: `eval`, an attribute, or in a domain a domain function. */
    | { readonly k: 'call'; readonly name: string; readonly arg: OpsemExpr; readonly at: OpsemLoc }
    | { readonly k: 'unary'; readonly op: OpsemUnaryOp; readonly arg: OpsemExpr; readonly at: OpsemLoc }
    | { readonly k: 'binary'; readonly op: OpsemBinaryOp; readonly left: OpsemExpr; readonly right: OpsemExpr; readonly at: OpsemLoc }
    | { readonly k: 'case'; readonly subject: OpsemExpr; readonly arms: readonly OpsemArm[]; readonly otherwise?: OpsemExpr; readonly at: OpsemLoc };

export interface OpsemArm {
    /** The class of the arm; `''` for a literal arm. */
    readonly cls: string;
    /** A literal arm (`"+": ...`): matches a string subject equal to it (P-2026-12-06-1940). */
    readonly lit?: string;
    readonly binder?: string;
    readonly body: OpsemExpr;
    readonly at: OpsemLoc;
}

export type OpsemDomain =
    | { readonly k: 'bool'; readonly at: OpsemLoc }
    | { readonly k: 'range'; readonly lo: OpsemExpr; readonly hi: OpsemExpr; readonly at: OpsemLoc }
    /** `f(x)`, a function of the declaration's `where`. */
    | { readonly k: 'call'; readonly name: string; readonly arg: OpsemExpr; readonly at: OpsemLoc };

/** `f(C x) = domain`, one equation of a `where`. */
export interface OpsemDomainEq {
    readonly name: string;
    readonly cls: string;
    readonly binder?: string;
    readonly domain: OpsemDomain;
    readonly at: OpsemLoc;
}

export type OpsemEffect =
    | { readonly k: 'pc'; readonly value: OpsemExpr; readonly at: OpsemLoc }
    | { readonly k: 'state'; readonly target: OpsemExpr; readonly name: string; readonly value: OpsemExpr; readonly at: OpsemLoc };

export type OpsemDecl =
    | { readonly k: 'control'; readonly cls: string; readonly at: OpsemLoc }
    | { readonly k: 'start'; readonly cls: string; readonly binder: string; readonly value: OpsemExpr; readonly at: OpsemLoc }
    | {
        readonly k: 'state'; readonly cls: string; readonly binder: string; readonly name: string;
        readonly domain: OpsemDomain; readonly init?: OpsemExpr; readonly where: readonly OpsemDomainEq[]; readonly at: OpsemLoc;
    }
    | { readonly k: 'attr'; readonly name: string; readonly block: boolean; readonly cls: string; readonly binder: string; readonly body: OpsemExpr; readonly at: OpsemLoc }
    | { readonly k: 'eval'; readonly cls: string; readonly binder?: string; readonly body: OpsemExpr; readonly at: OpsemLoc }
    /**
     * `index`: 1-based, in text order among the rules. `span`: the declaration, from `rule` to its last effect;
     * `guardSpan`: the guard, from its first token to the one before `->` (R-OPS-20, for the views).
     */
    | {
        readonly k: 'rule'; readonly index: number; readonly cls: string; readonly binder: string; readonly guard: OpsemExpr;
        readonly effects: readonly OpsemEffect[]; readonly at: OpsemLoc; readonly span?: OpsemSpan; readonly guardSpan?: OpsemSpan;
    };

export interface OpsemSpec {
    readonly decls: readonly OpsemDecl[];
}

/** The navigation primitives over ordered containment (memo §4.1). */
export const OPSEM_PRIMITIVES: readonly string[] = ['first', 'following', 'owner', 'block'];

export const OPSEM_KEYWORDS: readonly string[] = [
    'control', 'start', 'state', 'init', 'where', 'attr', 'block', 'eval', 'rule', 'case', 'of', 'else', 'bool', 'true',
    'false', 'done', 'pc', 'self',
];
