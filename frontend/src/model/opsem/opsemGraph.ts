/**
 * opsemGraph: the Model view of a semantics on one M1 model (R-OPS-13..15, R-OPS-19, P-2026-12-10-2045): the positions
 * `pc` walks, one node each plus `done`; a solid edge per rule instance, from the position its guard tests to the one
 * it writes into `pc`; a dashed edge per non-block attribute whose value on a position is a position, except the
 * `initial` generated from a fragment text (P-2026-12-12-1110). Read off a
 * compile result and the parsed spec; nothing is evaluated here. Pure.
 */

import { OPSEM_PC, opsemDynInfix } from './opsemCompile';
import type { OpsemCompileResult, OpsemDyn } from './opsemCompile';
import type { OpsemDecl, OpsemSpan, OpsemSpec } from './opsemTypes';

export interface OpsemGraphNode {
    /** The pc literal (`s_<id>`, or `done`). */
    readonly lit: string;
    /** The M1 id of the position; `null` for `done`. */
    readonly id: string | null;
}

/** A rule instance: one step `pc` can take. */
export interface OpsemGraphEdge {
    /** The OL operation (`r3_<id>`). */
    readonly operation: string;
    readonly rule: number;
    /** The M1 object the rule runs on. */
    readonly id: string;
    /** The pc literal the guard tests; `null` when the guard has not exactly one `pc = <literal>` conjunct (a ghost). */
    readonly from: string | null;
    /** The pc literal the rule writes; the source when the rule does not write `pc`; `null` when neither is known. */
    readonly to: string | null;
    /** The rest of the guard, instantiated (`!(a == b)`); `''` when nothing is left. */
    readonly residue: string;
    /** The writes other than `pc`, as `a := a - b`. */
    readonly writes: readonly string[];
    /** The rule's guard as written in the text, when the spans and the text are known. */
    readonly guard?: string;
    readonly span?: OpsemSpan;
    readonly guardSpan?: OpsemSpan;
}

/** A structural edge: the value of a non-block attribute on a position (R-OPS-14). */
export interface OpsemGraphLink {
    readonly attr: string;
    readonly from: string;
    readonly to: string;
    /** A solid edge goes the same way (R-OPS-15): the Model view does not draw it. */
    readonly hidden: boolean;
}

export interface OpsemGraph {
    /** In pc order: the positions in preorder, `done` last. */
    readonly nodes: readonly OpsemGraphNode[];
    /** The pc literal of the start. */
    readonly start: string | null;
    readonly edges: readonly OpsemGraphEdge[];
    readonly links: readonly OpsemGraphLink[];
}

/** The top-level conjuncts of `e`. */
function conjuncts(e: OpsemDyn, out: OpsemDyn[] = []): OpsemDyn[] {
    if (e.k === 'bin' && e.op === '&') { conjuncts(e.a, out); conjuncts(e.b, out); } else out.push(e);
    return out;
}

/** The literal of a `pc = <literal>` conjunct, either way round. */
function pcLiteral(e: OpsemDyn): string | null {
    if (e.k !== 'bin' || e.op !== '=') return null;
    if (e.a.k === 'pc' && e.b.k === 'pos') return e.b.lit;
    if (e.b.k === 'pc' && e.a.k === 'pos') return e.a.lit;
    return null;
}

/**
 * `e` without double negation, at every depth: `!!x` is `x`, `!!!x` is `!x` (R-OPS-21, P-2026-12-10-2350). Nothing
 * else changes: no De Morgan, `!(a == b)` stays as written, unary minus is left alone. For the residue a Model view
 * edge shows; `opsemDynInfix` stays the faithful printer.
 */
export function opsemDropDoubleNegation(e: OpsemDyn): OpsemDyn {
    if (e.k === 'un') {
        if (e.op === '!' && e.a.k === 'un' && e.a.op === '!') return opsemDropDoubleNegation(e.a.a);
        return { k: 'un', op: e.op, a: opsemDropDoubleNegation(e.a) };
    }
    if (e.k === 'bin') return { k: 'bin', op: e.op, a: opsemDropDoubleNegation(e.a), b: opsemDropDoubleNegation(e.b) };
    return e;
}

/** The residue as a Model view edge prints it (R-OPS-19, R-OPS-21). */
const residueText = (e: OpsemDyn): string => opsemDynInfix(opsemDropDoubleNegation(e));

/**
 * The source of a guard and what is left of it. Exactly one `pc = <literal>` conjunct gives the source; none or more
 * than one give `null` and the whole guard as residue, never a guess (discovery §9.2). The residue is printed without
 * double negation (R-OPS-21).
 */
export function opsemGuardSource(guard: OpsemDyn): { readonly from: string | null; readonly residue: string } {
    const all = conjuncts(guard);
    const sources = all.map(pcLiteral);
    const found = sources.filter((s): s is string => s !== null);
    if (found.length !== 1) return { from: null, residue: guard.k === 'bool' && guard.v ? '' : residueText(guard) };
    const rest = all.filter((_, i) => sources[i] === null).filter(c => !(c.k === 'bool' && c.v));
    const residue = rest.length === 0 ? '' : residueText(rest.reduce((a, b) => ({ k: 'bin', op: '&', a, b })));
    return { from: found[0], residue };
}

/** The Model view of `result` (an `ok` compile of `spec`, `text` its source); `null` when the result has no trace. */
export function opsemGraph(result: OpsemCompileResult, spec: OpsemSpec, text?: string): OpsemGraph | null {
    const trace = result.trace;
    if (!result.ok || !trace || !result.dyn) return null;
    const nodes: OpsemGraphNode[] = [...trace.positions].map(([lit, id]) => ({ lit, id }));
    const rules = new Map<number, Extract<OpsemDecl, { k: 'rule' }>>();
    for (const d of spec.decls) if (d.k === 'rule') rules.set(d.index, d);

    const edges: OpsemGraphEdge[] = [];
    for (const [operation, op] of trace.operations) {
        const d = result.dyn.get(operation);
        if (!d) continue;
        const { from, residue } = opsemGuardSource(d.guard);
        const pc = d.writes.get(OPSEM_PC);
        const to = pc?.k === 'pos' ? pc.lit : from;
        const writes = [...d.writes].filter(([attr]) => attr !== OPSEM_PC).map(([attr, v]) => `${attr} := ${opsemDynInfix(v)}`);
        const decl = rules.get(op.rule);
        const guard = text !== undefined && decl?.guardSpan ? text.slice(decl.guardSpan.start, decl.guardSpan.end) : undefined;
        edges.push({
            operation, rule: op.rule, id: op.id, from, to, residue, writes,
            ...(guard !== undefined ? { guard } : {}),
            ...(decl?.span ? { span: decl.span } : {}),
            ...(decl?.guardSpan ? { guardSpan: decl.guardSpan } : {}),
        });
    }

    const solid = new Set(edges.map(e => `${e.from}→${e.to}`));
    const links: OpsemGraphLink[] = [];
    // The `initial` the desugarer generates for a fragment text is where a position is entered, not an exit: on Tiny it
    // is a self-loop on every position, so it is no dashed edge (P-2026-12-12-1110, as in opsemFragments).
    const generated = spec.decls.some(d => d.k === 'fragment');
    for (const [attr, byId] of result.statics ?? []) {
        if (generated && attr === 'initial') continue;
        for (const [lit, id] of trace.positions) {
            if (id === null) continue;
            const to = byId.get(id);
            if (to === undefined) continue;
            links.push({ attr, from: lit, to, hidden: solid.has(`${lit}→${to}`) });
        }
    }

    // The object's initial pc is the string literal of the start position (opsemCompile `run`).
    const init = result.program?.objects[0]?.values?.find(v => v.feature === OPSEM_PC)?.expr as { readonly value?: unknown } | undefined;
    const start = typeof init?.value === 'string' && trace.positions.has(init.value) ? init.value : null;
    return { nodes, start, edges, links };
}
