/**
 * olNucleus — the OL nucleus: a `SimNucleus` that interprets an OL-Core program (R-OL-22, lane L1,
 * P-2026-12-05-0253; discovery docs/discovery/discovery_2026-12-05_ol_nucleus.md).
 *
 * It runs exactly the step the back end prints (`olToSmv.ts`), on the program `olFlatten.ts` resolves:
 * - a program `olToSmv` refuses is refused here, with the same defects, so the panel never runs what nuXmv
 *   would not check;
 * - enabledness: the event (ε for an untriggered instance, any of its triggers otherwise) and the resolved
 *   `pre`; Interleave fires the selected instance, and the empty selector is admissible only when nothing is
 *   enabled (the `.smv`'s `idle`); Sync fires every enabled instance through the one candidate
 *   `OL_SYNC_SELECTOR`, and on a double write keeps the first writer in program order, as the `case` of
 *   `next(v)` does (the open ticket of 2026-12-04);
 * - one parallel write: every right-hand side on σ, `+=` the target plus its terms, an extending
 *   contribution only where its own guard holds;
 * - a halt keeps σ, checked in this order: an explicit `halt` (`ol-halt`), a value outside its domain
 *   (`domain`, D3b, from every fired instance, losing writers too), a `haltWhen` on σ (`ol-halt`), a
 *   `haltUnless` on σ′ (`ol-halt`, the predicate's index);
 * - σ0 from `initial`; a variable without one (R-OL-20) takes the value `choose` returns;
 * - `terminated`: `terminatedWhen` (R-OL-21) holds and nothing is enabled under ε or any event, so a run that
 *   stops there is Terminated, not Deadlock, and the nucleus never refuses a step the `.smv` allows.
 *
 * For the panel's readers it synthesizes a placeless `CompiledNet`: one transition per operation instance,
 * id `ol:<object>.<operation>` (OL names are identifiers, so the id is injective and moves only with those
 * two names), `origin` the object; σ keyed by object and attribute. Inputs are declared `input: true` on
 * the element `net.modelId` and parameters on the transition id, so the bridge's `withInputs` overlays
 * them unchanged. Every expression is evaluated through the oracles a step is given: the instance id is the
 * site of its `pre` and of its writes, `<id>#haltWhen`, `#haltUnless/<i>` and `#terminatedWhen` the sites
 * of the other predicates. Pure: JjEL, no React, no store.
 */

import { EvaluationContext, JjelEvaluator } from '../../jjel/evaluator';
import { registerBitVectorConstructors } from '../../jjel/evaluator/evaluator';
import type { JjelValue } from '../../jjel/evaluator';
import type { BinaryExpr, JjelExpression } from '../../jjel/types/ast';
import type { SimNucleus } from '../../components/editor-v2/sim/simNucleus';
import type { GuardOutcome } from '../simulation/guardEvaluator';
import { inDomain, stateAccess } from '../simulation/netStep';
import type {
    ActionOracle, Candidate, CandidateSet, CompiledNet, Domain, GuardOracle, HaltReason, InputRead, NetConfiguration,
    NetLabel, NetTransition, SimAssignment, SimState, SimStateAccess, SimValue, StateAttributeDecl, StepOutcome,
} from '../simulation/netTypes';
import { olFlatten, olLeafOf } from './olFlatten';
import type { OlFlatOperation, OlFlatProgram, OlStateVar, OlWrite } from './olFlatten';
import { olCompileExpr } from './olCompileExpr';
import type { OlCompiledExpr } from './olCompileExpr';
import { olToSmv } from './olToSmv';
import type { OlDefect, OlProgram, OlType } from './olTypes';

/** The one candidate of a Sync step. */
export const OL_SYNC_SELECTOR = 'ol-sync';

/** The transition id of an operation instance: a function of the two OL names only. */
export const olTransitionId = (object: string, operation: string): string => `ol:${object}.${operation}`;

/** A state variable without an initial value, as the chooser is asked about it. */
export interface OlFreeVariable {
    readonly object: string;
    readonly attribute: string;
    readonly type: OlType;
    readonly domain: Domain;
}

export interface OlNucleusOptions {
    /** The value of a variable without an initial value (R-OL-20): the panel asks or draws, a test fixes it. */
    readonly choose?: (v: OlFreeVariable) => SimValue;
    /** The net's `modelId`, the element of the inputs; the program's name by default. */
    readonly modelId?: string;
    /** The position index of the guard scan (P-2026-12-13-0145); on by default, `false` only to compare. */
    readonly positionIndex?: boolean;
    /**
     * Guards, write guards and right-hand sides compiled once to closures (P-2026-12-13-0310, `olCompileExpr.ts`), the
     * interpreter kept for an expression outside the compiled subset; on by default, `false` runs JjEL alone, the oracle.
     */
    readonly compiledExpressions?: boolean;
}

export interface OlNucleus extends SimNucleus {
    readonly program: OlFlatProgram;
    /** Placeless, one transition per operation instance. */
    readonly net: CompiledNet;
    readonly guards: GuardOracle;
    readonly actions: ActionOracle;
    /** Transition id to the operation instance it stands for. */
    readonly instances: ReadonlyMap<string, { readonly object: string; readonly operation: string }>;
    /** Transition id to the inputs and parameters its guard, writes and `haltWhen` read. */
    readonly inputs: ReadonlyMap<string, readonly InputRead[]>;
    /** Under Interleave the enabled instances; under Sync `OL_SYNC_SELECTOR` alone when any is. */
    candidates(cfg: NetConfiguration, guards: GuardOracle): CandidateSet;
    /** With `compiledExpressions` on: the distinct expressions of the program and how many fell back to JjEL. */
    readonly compiled?: { readonly expressions: number; readonly fallbacks: number };
}

export type OlNucleusResult =
    | { readonly ok: true; readonly nucleus: OlNucleus }
    | { readonly ok: false; readonly defects: readonly OlDefect[] };

// ── evaluation: the leaves of a resolved expression read through the oracle's accessor ──────────

/** A read the step was not given (an unanswered input): the guard is undecided, not false. */
class OlAbsent extends Error {}

interface LeafRead { readonly name: string; readonly element: string; readonly attr: string; readonly type: OlType }
interface Bound { readonly ast: JjelExpression; readonly reads: readonly LeafRead[] }

const EVALUATOR = new JjelEvaluator();

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

function domainOf(t: OlType): Domain {
    switch (t.kind) {
        case 'boolean': return { kind: 'boolean' };
        case 'range': return { kind: 'range', min: t.lo, max: t.hi };
        case 'enum': return { kind: 'enum', literals: t.literals };
        case 'word': return { kind: 'word', widthFeature: '', signed: t.signed };
    }
}

const width = (t: OlType): number | undefined => (t.kind === 'word' ? t.width : undefined);

// ── the nucleus ────────────────────────────────────────────────────────────────────────────────

/** The OL nucleus of `program`, or the defects `olToSmv` refuses it with. */
export function olNucleus(program: OlProgram, options: OlNucleusOptions = {}): OlNucleusResult {
    const smv = olToSmv(program);
    if (!smv.ok) return smv;
    const flat = olFlatten(program);
    if (!flat.ok) return flat;
    const p = flat.program;
    const modelId = options.modelId ?? p.name;
    const sync = p.stepMode === 'sync';
    const idOf = (op: OlFlatOperation): string => olTransitionId(op.object, op.operation);
    const byId = new Map(p.operations.map(op => [idOf(op), op]));
    const classes = new Map(program.classes.map(c => [c.name, c]));
    const classOf = new Map(program.objects.map(o => [o.name, o.class]));
    const explicitHalt = (op: OlFlatOperation): boolean =>
        classes.get(op.declaredBy)?.operations?.find(x => x.name === op.operation)?.halt === true;

    // Expressions: each leaf becomes an identifier bound to `access.read(element, attr)`.
    const bound = new WeakMap<object, Bound>();
    const bind = (e: JjelExpression): Bound => {
        let b = bound.get(e);
        if (b) return b;
        const reads: LeafRead[] = [];
        const names = new Map<string, string>();
        const rewrite = (x: unknown): unknown => {
            if (Array.isArray(x)) return x.map(rewrite);
            if (x === null || typeof x !== 'object') return x;
            const leaf = olLeafOf(x as JjelExpression);
            if (!leaf) return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, rewrite(v)]));
            let element: string;
            let attr: string;
            if (leaf.leaf === 'state') { element = leaf.object; attr = leaf.attribute; }
            else if (leaf.leaf === 'input') { element = modelId; attr = leaf.name; }
            else if (leaf.leaf === 'param') { element = olTransitionId(leaf.object, leaf.operation); attr = leaf.name; }
            else throw new Error('an object leaf is never evaluated');
            const key = `${element}\u0000${attr}`;
            let name = names.get(key);
            if (name === undefined) {
                name = `ol__${names.size}`;
                names.set(key, name);
                reads.push({ name, element, attr, type: leaf.valueType });
            }
            return { type: 'Identifier', name };
        };
        b = { ast: rewrite(e) as JjelExpression, reads };
        bound.set(e, b);
        return b;
    };
    // Compiled expressions (P-2026-12-13-0310): filled below, once the write values exist. The leaves are read as the
    // interpreter reads them, all of them and in order before any operator, so an absent input is the same defect.
    const closures = new Map<JjelExpression, { readonly fn: OlCompiledExpr; readonly reads: readonly LeafRead[] }>();
    const evaluate = (e: JjelExpression, access: SimStateAccess): JjelValue => {
        const c = closures.get(e);
        if (c) {
            const vals: JjelValue[] = new Array(c.reads.length);
            for (let i = 0; i < c.reads.length; i++) {
                const r = c.reads[i];
                const v = access.read(r.element, r.attr);
                if (v === undefined) throw new OlAbsent(`no value for ${r.element}.${r.attr}`);
                vals[i] = v;
            }
            return c.fn(vals);
        }
        const b = bind(e);
        const ctx: Record<string, JjelValue> = {};
        for (const r of b.reads) {
            const v = access.read(r.element, r.attr);
            if (v === undefined) throw new OlAbsent(`no value for ${r.element}.${r.attr}`);
            ctx[r.name] = v;
        }
        const context = new EvaluationContext(ctx);
        registerBitVectorConstructors(context); // `bits(w, v)` and `sbits(w, v)`, the word literals (R-BV-8)
        return EVALUATOR.evaluate(b.ast, context);
    };
    const predicate = (e: JjelExpression, access: SimStateAccess): GuardOutcome => {
        try {
            const v = evaluate(e, access);
            if (typeof v !== 'boolean') return { kind: 'defect', reason: 'non-boolean', detail: `${String(v)} is not a boolean` };
            return { kind: v ? 'true' : 'false' };
        } catch (err) {
            return { kind: 'defect', reason: err instanceof OlAbsent ? 'absent-identifier' : 'exception', detail: message(err) };
        }
    };

    // The value of a write: `:=` its right-hand side, `+=` the target plus each term (`x += -k` subtracts).
    const valueExpr = new Map<OlWrite, JjelExpression>();
    for (const op of p.operations) {
        for (const w of op.writes) {
            if (w.op === ':=') { valueExpr.set(w, w.values[0]); continue; }
            const target = { type: 'OlLeaf', leaf: 'state', object: w.object, attribute: w.attribute, valueType: w.type } as unknown as JjelExpression;
            valueExpr.set(w, w.values.reduce<JjelExpression>((acc, v) => (v.type === 'Unary' && v.operator === '-'
                ? { type: 'Binary', operator: '-', left: acc, right: v.operand } as BinaryExpr
                : { type: 'Binary', operator: '+', left: acc, right: v } as BinaryExpr), target));
        }
    }

    const sites = new Map<string, JjelExpression>();
    for (const op of p.operations) {
        sites.set(idOf(op), op.pre);
        if (op.haltWhen) sites.set(`${idOf(op)}#haltWhen`, op.haltWhen);
    }
    (p.haltUnless ?? []).forEach((e, i) => sites.set(`#haltUnless/${i}`, e));
    if (p.terminatedWhen) sites.set('#terminatedWhen', p.terminatedWhen);

    let compiled: OlNucleus['compiled'];
    if (options.compiledExpressions !== false) {
        const all = new Set<JjelExpression>([...sites.values(), ...valueExpr.values()]);
        for (const op of p.operations) for (const w of op.writes) if (w.guard) all.add(w.guard);
        let fallbacks = 0;
        for (const e of all) {
            const b = bind(e);
            const fn = olCompileExpr(b.ast, new Map(b.reads.map((r, i) => [r.name, i])));
            if (fn) closures.set(e, { fn, reads: b.reads });
            else fallbacks++;
        }
        compiled = { expressions: all.size, fallbacks };
    }

    const guards: GuardOracle = (site, _event, access) => {
        const e = sites.get(site);
        if (e === undefined) return { kind: 'defect', reason: 'no-handle', detail: `${site} is no site of the OL net` };
        return predicate(e, access);
    };

    const actions: ActionOracle = (site, _event, access) => {
        const op = byId.get(site.element);
        if (op === undefined) return { kind: 'defect', detail: `${site.element} is no transition of the OL net` };
        const assignments: SimAssignment[] = [];
        try {
            for (const w of op.writes) {
                if (w.guard) {
                    const g = evaluate(w.guard, access);
                    if (g !== true) continue;
                }
                assignments.push({ element: w.object, attr: w.attribute, value: evaluate(valueExpr.get(w)!, access) as SimValue });
            }
        } catch (err) {
            return { kind: 'defect', detail: `${op.object}.${op.operation}: ${message(err)}` };
        }
        return { kind: 'ok', assignments };
    };

    // Declarations, σ0 and the net.
    const declared = new Map<string, Map<string, StateAttributeDecl>>();
    const widths = new Map<string, Map<string, number>>();
    const attributes: StateAttributeDecl[] = [];
    const declare = (element: string, d: StateAttributeDecl, type: OlType): void => {
        let m = declared.get(element);
        if (!m) declared.set(element, m = new Map());
        if (m.has(d.name)) return;
        m.set(d.name, d);
        attributes.push(d);
        const w = width(type);
        if (w !== undefined) {
            let ws = widths.get(element);
            if (!ws) widths.set(element, ws = new Map());
            ws.set(d.name, w);
        }
    };
    const empty = stateAccess({ marking: new Map(), attrs: new Map(), presentation: new Map() });
    const defects: OlDefect[] = [];
    const attrs = new Map<string, Map<string, SimValue>>();
    const initialOf = (v: OlStateVar): SimValue | null => {
        const domain = domainOf(v.type);
        let value: SimValue;
        if (v.initial) {
            try {
                value = evaluate(v.initial, empty) as SimValue;
            } catch (err) {
                defects.push({ code: 'initial', message: `initial value of ${v.object}.${v.attribute}: ${message(err)}` });
                return null;
            }
        } else if (options.choose) {
            value = options.choose({ object: v.object, attribute: v.attribute, type: v.type, domain });
        } else {
            defects.push({ code: 'no-choice', message: `${v.object}.${v.attribute} has no initial value and no chooser` });
            return null;
        }
        if (!inDomain(value, domain, width(v.type))) {
            defects.push({ code: 'initial', message: `initial value ${String(value)} of ${v.object}.${v.attribute} outside its domain` });
            return null;
        }
        return value;
    };
    for (const v of p.stateVars) {
        const value = initialOf(v);
        if (value === null) continue;
        let m = attrs.get(v.object);
        if (!m) attrs.set(v.object, m = new Map());
        m.set(v.attribute, value);
        declare(v.object, { name: v.attribute, metaclass: classOf.get(v.object) ?? null, space: 'semantic', domain: domainOf(v.type), initial: value, instance: v.object }, v.type);
    }
    if (defects.length > 0) return { ok: false, defects };
    for (const i of p.inputs) declare(modelId, { name: i.name, metaclass: null, space: 'semantic', domain: domainOf(i.type), input: true }, i.type);
    for (const op of p.operations) {
        for (const x of op.params) declare(idOf(op), { name: x.name, metaclass: null, space: 'semantic', domain: domainOf(x.type), input: true }, x.type);
    }

    const inputs = new Map<string, InputRead[]>();
    for (const op of p.operations) {
        const reads: InputRead[] = [];
        const seen = new Set<string>();
        const exprs = [op.pre, ...op.writes.flatMap(w => [...(w.guard ? [w.guard] : []), valueExpr.get(w)!]), ...(op.haltWhen ? [op.haltWhen] : [])];
        for (const r of exprs.flatMap(e => bind(e).reads)) {
            if (r.element !== modelId && r.element !== idOf(op)) continue;
            if (declared.get(r.element)?.get(r.attr)?.input !== true) continue;
            const key = `${r.element}\u0000${r.attr}`;
            if (seen.has(key)) continue;
            seen.add(key);
            reads.push({ element: r.element, attr: r.attr, domain: domainOf(r.type) });
        }
        if (reads.length > 0) inputs.set(idOf(op), reads);
    }

    const initial: SimState = { marking: new Map(), attrs, presentation: new Map() };
    const transitions: NetTransition[] = p.operations.map(op => ({
        id: idOf(op), origin: [op.object], preset: [], postset: [], inhibitors: [], triggers: op.triggers,
        guardSites: [idOf(op)], elseOf: null, actionSites: [{ element: idOf(op), role: 'transition' }],
    }));
    const net: CompiledNet = {
        modelId, places: new Set(), transitions, bound: 1, final: null, hasEventRole: p.events.length > 0,
        attributes, declared, widths, initial, defects: [],
    };

    const accepts = (op: OlFlatOperation, event: string | null): boolean =>
        (event === null ? op.triggers.length === 0 : op.triggers.includes(event));

    /** R-OL-21: the predicate holds and no instance is or may be enabled under any input. */
    const terminated = (state: SimState): boolean => {
        if (!p.terminatedWhen) return false;
        const access = stateAccess(state);
        if (guards('#terminatedWhen', null, access).kind !== 'true') return false;
        for (const event of [null, ...p.events]) {
            for (const op of p.operations) {
                if (!accepts(op, event)) continue;
                const g = guards(idOf(op), event, access);
                if (g.kind === 'true' || (g.kind === 'defect' && g.reason === 'absent-identifier')) return false;
            }
        }
        return true;
    };

    // The position index (P-2026-12-13-0145, report discovery_2026-12-13_jjsem_efficiency.md §5.1 cause 2). A guard
    // whose leftmost conjunct is `v == 'lit'`, `v` an enum state variable, and that reads only state, is false on any
    // σ where `v` holds another string: `and` short-circuits on its left operand (JjEL SPEC §Operators), and every
    // state leaf is present, so nothing before that conjunct can throw. The designated `v` is the one most guards
    // test that way (the `pc` of a JjSem program, `opsemCompile.ts` OPSEM_PC); an instance without such a conjunct
    // is residual and always asked. A skipped guard is recorded `false`, the outcome it would have had, so
    // `evaluated`, the candidates and every label are the ones the full scan gives. No such conjunct anywhere (Petri,
    // DCN front ends): the index is empty and every instance is residual.
    const opIds = p.operations.map(idOf);
    const readsOnlyState = (x: unknown): boolean => {
        if (Array.isArray(x)) return x.every(readsOnlyState);
        if (x === null || typeof x !== 'object') return true;
        const leaf = olLeafOf(x as JjelExpression);
        if (leaf) return leaf.leaf === 'state';
        return Object.values(x).every(readsOnlyState);
    };
    const positionTest = (pre: JjelExpression): { key: string; object: string; attribute: string; literal: string } | null => {
        let e = pre;
        while (e.type === 'Binary' && e.operator === 'and') e = e.left;
        if (e.type !== 'Binary' || e.operator !== '==') return null;
        for (const [l, r] of [[e.left, e.right], [e.right, e.left]]) {
            const leaf = olLeafOf(l);
            if (leaf?.leaf !== 'state' || leaf.valueType.kind !== 'enum') continue;
            if (r.type !== 'Literal' || typeof r.value !== 'string') continue;
            return { key: `${leaf.object}\u0000${leaf.attribute}`, object: leaf.object, attribute: leaf.attribute, literal: r.value };
        }
        return null;
    };
    const tests = p.operations.map(op => (options.positionIndex !== false && readsOnlyState(op.pre) ? positionTest(op.pre) : null));
    const counts = new Map<string, number>();
    for (const t of tests) if (t) counts.set(t.key, (counts.get(t.key) ?? 0) + 1);
    let designated: { object: string; attribute: string; key: string } | null = null;
    for (const t of tests) {
        if (t && (designated === null || counts.get(t.key)! > counts.get(designated.key)!)) designated = t;
    }
    /** Per instance, in program order: the literal its guard requires of the designated variable, or none. */
    const requires: ReadonlyArray<string | undefined> = tests.map(t => (t && designated && t.key === designated.key ? t.literal : undefined));

    /** The enabled instances of `cfg`, in program order, with every guard asked or known false by the index. */
    const enabled = (cfg: NetConfiguration, g: GuardOracle): { ids: string[]; evaluated: CandidateSet['evaluated'] } => {
        const access = stateAccess(cfg.state);
        const position = designated ? access.read(designated.object, designated.attribute) : undefined;
        const on: string[] = [];
        const evaluated: Array<CandidateSet['evaluated'][number]> = [];
        for (let i = 0; i < p.operations.length; i++) {
            if (!accepts(p.operations[i], cfg.event)) continue;
            const literal = requires[i];
            if (literal !== undefined && typeof position === 'string' && position !== literal) {
                evaluated.push({ transition: opIds[i], outcome: { kind: 'false' } });
                continue;
            }
            const outcome = g(opIds[i], cfg.event, access);
            evaluated.push({ transition: opIds[i], outcome });
            if (outcome.kind === 'true') on.push(opIds[i]);
        }
        return { ids: on, evaluated };
    };

    // One scan per step: `step` on the configuration `candidates` was just asked about reuses its scan. The scan is
    // a function of σ, the event and the guard oracle (not of the selector), so those three are the key; any other
    // configuration or oracle (an input overlay is a fresh one) scans again.
    let last: { state: SimState; event: string | null; g: GuardOracle; terminal: boolean; ids: string[]; evaluated: CandidateSet['evaluated'] } | null = null;
    const scan = (cfg: NetConfiguration, g: GuardOracle): NonNullable<typeof last> => {
        if (last && last.state === cfg.state && last.event === cfg.event && last.g === g) return last;
        const terminal = terminated(cfg.state);
        const { ids: on, evaluated } = terminal ? { ids: [], evaluated: [] } : enabled(cfg, g);
        last = { state: cfg.state, event: cfg.event, g, terminal, ids: on, evaluated };
        return last;
    };

    const candidates = (cfg: NetConfiguration, g: GuardOracle): CandidateSet => {
        const s = scan(cfg, g);
        if (s.terminal) return { event: cfg.event, terminated: true, candidates: [], evaluated: [] };
        const list: Candidate[] = sync
            ? (s.ids.length > 0 ? [{ transition: OL_SYNC_SELECTOR, unsafe: null }] : [])
            : s.ids.map(transition => ({ transition, unsafe: null }));
        return { event: cfg.event, terminated: false, candidates: list, evaluated: s.evaluated.slice() };
    };

    const step = (cfg: NetConfiguration, selector: string | null, g: GuardOracle, a: ActionOracle): StepOutcome => {
        const s = scan(cfg, g);
        const ids = s.ids.slice();
        const evaluated = s.evaluated.slice();
        const label: NetLabel = { event: cfg.event, selector, candidates: ids, evaluated, consumed: [], produced: [], assignments: [] };
        const admissible = selector === null
            ? ids.length === 0
            : sync ? selector === OL_SYNC_SELECTOR && ids.length > 0 : ids.includes(selector);
        if (!admissible) return { kind: 'inadmissible', label };
        if (selector === null) {
            return cfg.event === null
                ? { kind: 'quiescence', next: cfg, label }
                : { kind: 'discard', next: { state: cfg.state, event: null }, label };
        }
        const halted = (reason: HaltReason): StepOutcome => ({ kind: 'halted', reason, next: { state: cfg.state, event: null }, label });
        const fired = (sync ? ids : [selector]).map(id => byId.get(id)!);

        const stopping = fired.find(explicitHalt);
        if (stopping) return halted({ kind: 'ol-halt', cause: 'halt', transition: idOf(stopping) });

        const access = stateAccess(cfg.state);
        const writes: SimAssignment[] = [];
        const written = new Set<string>();
        for (const op of fired) {
            const site = { element: idOf(op), role: 'transition' as const };
            const out = a(site, cfg.event, access);
            if (out.kind === 'defect') return halted({ kind: 'action-defect', site, detail: out.detail });
            for (const w of out.assignments) {
                const decl = declared.get(w.element)?.get(w.attr);
                if (!decl || decl.input === true) return halted({ kind: 'undeclared', site, element: w.element, attr: w.attr });
                if (!inDomain(w.value, decl.domain, widths.get(w.element)?.get(w.attr))) {
                    return halted({ kind: 'domain', element: w.element, attr: w.attr, value: w.value });
                }
                // Sync: the first writer in program order, as the `case` of `next(v)`.
                const key = `${w.element}\u0000${w.attr}`;
                if (written.has(key)) continue;
                written.add(key);
                writes.push(w);
            }
        }
        for (const op of fired) {
            if (!op.haltWhen) continue;
            const h = g(`${idOf(op)}#haltWhen`, cfg.event, access);
            if (h.kind === 'true') return halted({ kind: 'ol-halt', cause: 'haltWhen', transition: idOf(op) });
            if (h.kind === 'defect') return halted({ kind: 'action-defect', site: { element: idOf(op), role: 'transition' }, detail: h.detail });
        }

        const next = new Map<string, Map<string, SimValue>>(cfg.state.attrs as Map<string, Map<string, SimValue>>);
        for (const w of writes) {
            const m = new Map(next.get(w.element) ?? []);
            m.set(w.attr, w.value);
            next.set(w.element, m);
        }
        const post: SimState = { marking: cfg.state.marking, attrs: next, presentation: cfg.state.presentation };
        const postAccess = stateAccess(post);
        for (let i = 0; i < (p.haltUnless ?? []).length; i++) {
            if (g(`#haltUnless/${i}`, cfg.event, postAccess).kind !== 'true') return halted({ kind: 'ol-halt', cause: 'haltUnless', transition: null, index: i });
        }
        return { kind: 'fired', next: { state: post, event: null }, label: { ...label, assignments: writes } };
    };

    const nucleus: OlNucleus = {
        program: p,
        net,
        guards,
        actions,
        instances: new Map(p.operations.map(op => [idOf(op), { object: op.object, operation: op.operation }])),
        inputs,
        initial,
        candidates,
        step: (cfg, selector, g, a) => step(cfg, selector, g, a),
        structuralInputs: state => {
            const events = new Set<string>();
            let epsilon = false;
            if (terminated(state)) return { epsilon, events };
            for (const op of p.operations) {
                if (op.triggers.length === 0) epsilon = true;
                for (const e of op.triggers) events.add(e);
            }
            return { epsilon, events };
        },
        terminated,
        ...(compiled ? { compiled } : {}),
    };
    return { ok: true, nucleus };
}
