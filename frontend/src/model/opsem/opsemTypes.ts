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
    /** The stretch the finding is about; set by the errors of the fragment form (P-2026-12-12-0125). */
    readonly span?: OpsemSpan;
    /** The line still to write, short, for a finding of a fragment under construction (P-2026-12-16-1318): `initial -> ...`. */
    readonly todo?: string;
}

/** `div` and `mod` truncate, as nuXmv's `/` and `mod` (P-2026-12-16-1709): `-7 div 2` is -3, `-7 mod 2` is -1. */
export type OpsemBinaryOp = '??' | '|' | '&' | '=' | '!=' | '<' | '<=' | '>' | '>=' | '+' | '-' | '*' | 'div' | 'mod';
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
    /** `short`: written `start C p`, whose value is `initial(p)` (fragment form, P-2026-12-12-0125). */
    | { readonly k: 'start'; readonly cls: string; readonly binder: string; readonly value: OpsemExpr; readonly at: OpsemLoc; readonly short?: boolean }
    | {
        readonly k: 'state'; readonly cls: string; readonly binder: string; readonly name: string;
        readonly domain: OpsemDomain; readonly init?: OpsemExpr; readonly where: readonly OpsemDomainEq[]; readonly at: OpsemLoc;
    }
    /**
     * `slot`: an owner equation `attr f(C x . feature [child])` (P-2026-12-12-1305): the value for an object sitting in
     * the containment `feature` of an owner of class `C`, bound to `binder`; `child` binds that object. Never with `block`.
     */
    | {
        readonly k: 'attr'; readonly name: string; readonly block: boolean; readonly cls: string; readonly binder: string; readonly body: OpsemExpr; readonly at: OpsemLoc;
        readonly slot?: string; readonly child?: string;
    }
    | { readonly k: 'eval'; readonly cls: string; readonly binder?: string; readonly body: OpsemExpr; readonly at: OpsemLoc }
    /**
     * `index`: 1-based, in text order among the rules. `span`: the declaration, from `rule` to its last effect;
     * `guardSpan`: the guard, from its first token to the one before `->` (R-OPS-20, for the views).
     */
    | {
        readonly k: 'rule'; readonly index: number; readonly cls: string; readonly binder: string; readonly guard: OpsemExpr;
        readonly effects: readonly OpsemEffect[]; readonly at: OpsemLoc; readonly span?: OpsemSpan; readonly guardSpan?: OpsemSpan;
    }
    /**
     * `fragment C x [raises E, ...] { items }` (discovery_2026-12-12_jjsem_fragment_form.md §2.2, P-2026-12-12-0125).
     * Parsed only: nothing desugars, checks or compiles it yet. `span`: from `fragment` to `}`; `head`: from
     * `fragment` to the binder or the last raised exit; `close`: the `}`.
     */
    | {
        readonly k: 'fragment'; readonly cls: string; readonly binder: string; readonly raises: readonly string[];
        readonly items: readonly OpsemFragItem[]; readonly at: OpsemLoc; readonly span: OpsemSpan; readonly head: OpsemSpan;
        readonly close: OpsemSpan;
    };

/** `x.f` in a fragment: the binder and a feature (any word after the dot). */
export interface OpsemFragSlot {
    readonly binder: string;
    readonly feature: string;
    readonly span: OpsemSpan;
}

/** Where an arc of a fragment starts: `initial`, the binder (a step), `final(x.f)` or a named exit `E(x.f)` (a catch). */
export type OpsemFragSource =
    | { readonly k: 'initial'; readonly span: OpsemSpan }
    | { readonly k: 'binder'; readonly name: string; readonly span: OpsemSpan }
    | { readonly k: 'final'; readonly slot: OpsemFragSlot; readonly span: OpsemSpan }
    | { readonly k: 'exit'; readonly name: string; readonly slot: OpsemFragSlot; readonly span: OpsemSpan };

/**
 * Where an arc goes: the binder, a slot, `final`, `done`, a named exit, or a computed target `{ expr }`. A slot may carry
 * a fallback, `x.f ?? T` (P-2026-12-16-2202): `T` when the slot is absent, chosen per object at compile time; `span`
 * then covers `x.f ?? T` whole and `fallbackSpan` runs from `??` to the end of `T`.
 */
export type OpsemFragTarget =
    | { readonly k: 'binder'; readonly name: string; readonly span: OpsemSpan }
    | {
        readonly k: 'slot'; readonly slot: OpsemFragSlot; readonly span: OpsemSpan; readonly fallback?: OpsemFragTarget;
        readonly fallbackSpan?: OpsemSpan;
    }
    | { readonly k: 'final'; readonly span: OpsemSpan }
    | { readonly k: 'done'; readonly span: OpsemSpan }
    | { readonly k: 'exit'; readonly name: string; readonly span: OpsemSpan }
    | { readonly k: 'expr'; readonly expr: OpsemExpr; readonly span: OpsemSpan };

/** An effect after `/`: a state variable only, since the target is the new `pc`. */
export type OpsemFragEffect = Extract<OpsemEffect, { k: 'state' }> & { readonly span: OpsemSpan };

/** `true -> T / effects` or `false -> ...` of a `test`. `effectsSpan` runs from `/` to the last effect. */
export interface OpsemFragBranch {
    readonly value: boolean;
    readonly target: OpsemFragTarget;
    readonly effects: readonly OpsemFragEffect[];
    readonly effectsSpan?: OpsemSpan;
    readonly span: OpsemSpan;
}

/**
 * An item of a fragment. An arc: `guardSpan` covers the brackets, `effectsSpan` runs from `/` to the last effect, `span`
 * from the source to the last token before an optional `;`. A test: `x -> test e { true -> ... false -> ... }`, `span`
 * to its `}`. An arc from `final(x.f)` may carry a guard and effects (P-2026-12-18-0816, R-OPS-75); the guard `[else]`
 * is the name `OPSEM_ELSE` (`opsemIsElse`), on an arc from the binder or from `final(x.f)`.
 */
export type OpsemFragItem =
    | {
        readonly k: 'arc'; readonly source: OpsemFragSource; readonly target: OpsemFragTarget; readonly guard?: OpsemExpr;
        readonly guardSpan?: OpsemSpan; readonly effects: readonly OpsemFragEffect[]; readonly effectsSpan?: OpsemSpan;
        readonly at: OpsemLoc; readonly span: OpsemSpan;
    }
    | {
        readonly k: 'test'; readonly source: Extract<OpsemFragSource, { k: 'binder' }>; readonly test: OpsemExpr;
        readonly testSpan: OpsemSpan; readonly branches: { readonly true: OpsemFragBranch; readonly false: OpsemFragBranch };
        readonly at: OpsemLoc; readonly span: OpsemSpan;
    };

export interface OpsemSpec {
    readonly decls: readonly OpsemDecl[];
}

/** The navigation primitives over ordered containment (memo §4.1). */
export const OPSEM_PRIMITIVES: readonly string[] = ['first', 'following', 'owner', 'block'];

export const OPSEM_KEYWORDS: readonly string[] = [
    'control', 'start', 'state', 'init', 'where', 'attr', 'block', 'eval', 'rule', 'case', 'of', 'else', 'bool', 'true',
    'false', 'done', 'pc', 'self', 'div', 'mod',
];

/**
 * The keywords of the fragment form (P-2026-12-12-0125). A list of its own beside `OPSEM_KEYWORDS`; the parser reserves
 * both, and since the Monaco slice S7 (P-2026-12-12-1410) the editor colours both (`opsemMonaco.ts` reads the two lists).
 */
export const OPSEM_FRAGMENT_KEYWORDS: readonly string[] = ['fragment', 'raises', 'test', 'initial', 'final'];

/**
 * The guard `[else]` of a fragment arc (P-2026-12-18-0816, R-OPS-75): the parser reads it as a name that no expression
 * can be, since `else` is a keyword; the desugarer expands it to the negation of the other guards of the same source.
 */
export const OPSEM_ELSE = 'else';

/** Whether `e` is the guard `[else]` of a fragment arc. */
export const opsemIsElse = (e: OpsemExpr): boolean => e.k === 'name' && e.name === OPSEM_ELSE;
