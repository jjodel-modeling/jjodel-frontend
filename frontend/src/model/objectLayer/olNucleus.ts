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
    const evaluate = (e: JjelExpression, access: SimStateAccess): JjelValue => {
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

    /** The enabled instances of `cfg`, in program order, with every guard asked. */
    const enabled = (cfg: NetConfiguration, g: GuardOracle): { ids: string[]; evaluated: CandidateSet['evaluated'] } => {
        const access = stateAccess(cfg.state);
        const ids: string[] = [];
        const evaluated: Array<CandidateSet['evaluated'][number]> = [];
        for (const op of p.operations) {
            if (!accepts(op, cfg.event)) continue;
            const outcome = g(idOf(op), cfg.event, access);
            evaluated.push({ transition: idOf(op), outcome });
            if (outcome.kind === 'true') ids.push(idOf(op));
        }
        return { ids, evaluated };
    };

    const candidates = (cfg: NetConfiguration, g: GuardOracle): CandidateSet => {
        if (terminated(cfg.state)) return { event: cfg.event, terminated: true, candidates: [], evaluated: [] };
        const { ids, evaluated } = enabled(cfg, g);
        const list: Candidate[] = sync
            ? (ids.length > 0 ? [{ transition: OL_SYNC_SELECTOR, unsafe: null }] : [])
            : ids.map(transition => ({ transition, unsafe: null }));
        return { event: cfg.event, terminated: false, candidates: list, evaluated };
    };

    const step = (cfg: NetConfiguration, selector: string | null, g: GuardOracle, a: ActionOracle): StepOutcome => {
        const terminal = terminated(cfg.state);
        const { ids, evaluated } = terminal ? { ids: [], evaluated: [] } : enabled(cfg, g);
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
    };
    return { ok: true, nucleus };
}
