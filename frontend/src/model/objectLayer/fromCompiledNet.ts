/**
 * fromCompiledNet — front end C: a compiled run of the Petri nucleus as an
 * `OlProgram`, so that the back end (`olToSmv.ts`) prints it as nuXmv
 * (docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md §9.3, §10;
 * docs/discovery/discovery_2026-11-27_object_layer_frontend_c_petri.md §2-§6).
 *
 * The requirement is identity of transition systems with `netStep.ts`:
 * - a place is an object with `tokens : 0..k`, initial from the marking; a
 *   stored semantic attribute is a state attribute of its element's object
 *   (the model element for a global); an input attribute is an `OlInput`; a
 *   derived one is inlined where it is read (boolean only); presentation is not
 *   exported (R-SIM-18);
 * - a transition is an object with the operation `fire`: triggered by its
 *   events (R-OL-3), enabled by preset, inhibitors, the conjunction of its guard
 *   sites (an `else` first takes the complement of its siblings, R-SIM-25) and
 *   `not terminated`; its body moves the marking as additive effects (R-OL-4),
 *   so the bound halts through the back end's domain halt (R-OL-5), then writes
 *   its actions in order;
 * - a firing the simulator halts every time (an action defect, an undeclared,
 *   derived or input target, a locality breach, a double target) is the
 *   explicit `halt` of OL-Core (R-OL-5); a firing whose post-marking marks a
 *   halting place (R-SIM-149, S5) halts through `haltWhen` (A1, R-OL-11), the
 *   disjunction over the halting places of tokens + δ > 0, δ the net effect of
 *   the transition; a defective transition or guard is
 *   `fire` with a false enabledness (R-OL-6); both carry a comment.
 *
 * Reads `model/simulation/`, `jjel/` and `model/objectLayer/` only, never
 * `codegen/` (discovery decision 2). Pure apart from the evaluator.
 */

import type { JjelExpression } from '../../jjel/types/ast';
import { STATE_RESERVED } from '../../jjel/stateReserved';
import { actionSiteKey, judgeActionTarget } from '../simulation/actionEvaluator';
import type { CompiledAction } from '../simulation/actionEvaluator';
import type { CompiledDerived } from '../simulation/derivedEvaluator';
import { buildGuardContext } from '../simulation/guardContext';
import type { SimSnapshot } from '../simulation/guardContext';
import type { CompiledGuard } from '../simulation/guardEvaluator';
import type { CompiledNet, NetTransition, StateAttributeDecl } from '../simulation/netTypes';
import { olAnd, olOr } from './olFlatten';
import type { OlLeaf } from './olFlatten';
import { OlFoldError, olConstant, olFold } from './olFold';
import type { OlFoldContext } from './olFold';
import { olToSmv } from './olToSmv';
import type { OlSmvName } from './olToSmv';
import type { OlAction, OlAttribute, OlClass, OlDefect, OlInput, OlObject, OlProgram, OlSpec, OlType, OlValue } from './olTypes';
import { SmvNamer, elementBaseName, smvIdentifier } from './smvNames';
import type { SmvNameTable } from './smvNames';

/** The fields of `ModelRun` (codegen/target/js/access.ts) that front end C reads; `events` is its own. */
export interface CompiledRun {
    readonly net: CompiledNet;
    readonly snapshot: SimSnapshot;
    readonly guards: ReadonlyMap<string, readonly CompiledGuard[]>;
    readonly actions: ReadonlyMap<string, readonly CompiledAction[]>;
    readonly actionRoles: boolean;
    readonly equations?: CompiledDerived;
    /** The event instance ids of the alphabet; by default the union of the triggers, in compile order. */
    readonly events?: readonly string[];
}

export interface FromCompiledNetOptions {
    /** Properties over the flat object names (`<place>.[tokens]`, `<element>.[attr]`). */
    readonly properties?: readonly OlSpec[];
}

export type FromCompiledNetResult =
    | { readonly ok: true; readonly program: OlProgram; readonly table: SmvNameTable; readonly notes: readonly string[] }
    | { readonly ok: false; readonly defects: readonly OlDefect[] };

export type CompiledNetSmvResult =
    | {
        readonly ok: true; readonly smv: string; readonly names: ReadonlyMap<string, OlSmvName>;
        readonly table: SmvNameTable; readonly notes: readonly string[];
    }
    | { readonly ok: false; readonly defects: readonly OlDefect[] };

const [MARKED, TOKENS] = STATE_RESERVED.readOnlyAttributes;
const NODE = STATE_RESERVED.presentationRoot;
const FIRE = 'fire';

const TRUE: JjelExpression = { type: 'Literal', value: true, dataType: 'EBoolean' };
const FALSE: JjelExpression = { type: 'Literal', value: false, dataType: 'EBoolean' };
const int = (n: number): JjelExpression => ({ type: 'Literal', value: n, dataType: 'EInt' });
const leaf = (l: OlLeaf): JjelExpression => l as unknown as JjelExpression;
const bin = (operator: '>=' | '>' | '<' | '!=' | '==', left: JjelExpression, right: JjelExpression): JjelExpression => ({ type: 'Binary', operator, left, right });
const not = (x: JjelExpression): JjelExpression =>
    x.type === 'Literal' && typeof x.value === 'boolean' ? (x.value ? FALSE : TRUE) : { type: 'Unary', operator: 'not', operand: x };

/** A guard of the simulator over the step: an expression, or the defect that makes it false on every σ. */
type GuardResult = { readonly kind: 'expr'; readonly expr: JjelExpression } | { readonly kind: 'defect'; readonly reason: string };

/** Why a firing halts every time; `null` when it does not. */
type Body = { readonly actions: OlAction[]; readonly halt: string | null };

interface Entity {
    readonly name: string;
    readonly className: string;
    readonly features: OlAttribute[];
    readonly values: OlValue[];
    readonly operations: NonNullable<OlClass['operations']>[number][];
    readonly comments: Record<string, string>;
}

class Translation {
    readonly namer: SmvNamer;
    readonly defects: OlDefect[] = [];
    readonly notes: string[] = [];
    readonly inputs: OlInput[] = [];
    private readonly entities = new Map<string, Entity>();
    private readonly derivedCache = new Map<string, JjelExpression>();
    private readonly derivedStack = new Set<string>();
    private readonly transitionIds: ReadonlySet<string>;

    constructor(readonly run: CompiledRun) {
        this.namer = new SmvNamer(run.snapshot);
        this.transitionIds = new Set([
            ...run.net.transitions.map(t => t.id),
            ...run.net.defects.map(d => d.element).filter(e => !run.net.places.has(e)),
        ]);
    }

    get net(): CompiledNet {
        return this.run.net;
    }

    entity(id: string): Entity {
        let e = this.entities.get(id);
        if (!e) {
            const name = this.namer.element(id);
            const prefix = this.net.places.has(id) ? 'P_' : this.transitionIds.has(id) ? 'T_' : 'E_';
            e = { name, className: `${prefix}${name}`, features: [], values: [], operations: [], comments: {} };
            this.entities.set(id, e);
        }
        return e;
    }

    all(): readonly Entity[] {
        return [...this.entities.values()];
    }

    untranslatable(where: string, message: string): void {
        this.defects.push({ code: 'untranslatable', message: `${where}: ${message}` });
    }

    // ── the domains ─────────────────────────────────────────────────────────

    typeOf(element: string, decl: StateAttributeDecl): OlType | null {
        const d = decl.domain;
        if (d === null) return null;
        switch (d.kind) {
            case 'boolean': return { kind: 'boolean' };
            case 'range': return { kind: 'range', lo: d.min, hi: d.max };
            case 'enum': return { kind: 'enum', literals: d.literals.map(l => this.namer.literal(l)) };
            case 'word': {
                const width = this.net.widths?.get(element)?.get(decl.name);
                return width === undefined ? null : { kind: 'word', width, signed: d.signed };
            }
        }
    }

    // ── the leaves: what `element.[attr]` reads ─────────────────────────────

    tokensLeaf(place: string): JjelExpression {
        return leaf({ type: 'OlLeaf', leaf: 'state', object: this.entity(place).name, attribute: TOKENS, valueType: { kind: 'range', lo: 0, hi: this.net.bound } });
    }

    /** `element.[attr]` on σ, as `toJjelStateAccess` answers it; a read the simulator cannot answer is a run defect. */
    state(element: string, attr: string): JjelExpression {
        const label = elementBaseName(this.run.snapshot, element);
        if (attr === TOKENS || attr === MARKED) {
            if (!this.net.places.has(element)) throw new OlFoldError('run', `'${attr}' is not a state attribute of ${label}`);
            return attr === TOKENS ? this.tokensLeaf(element) : bin('!=', this.tokensLeaf(element), int(0));
        }
        const decl = this.net.declared.get(element)?.get(attr);
        if (!decl || decl.space !== 'semantic') throw new OlFoldError('run', `${label}.[${attr}] is not a declared semantic attribute`);
        if (decl.equation !== undefined) return this.derived(element, decl);
        const type = this.typeOf(element, decl);
        if (type === null) throw new OlFoldError('untranslatable', `${label}.[${attr}] has no finite domain`);
        if (decl.input === true) return leaf({ type: 'OlLeaf', leaf: 'input', name: this.inputName(element, attr), valueType: type });
        return leaf({ type: 'OlLeaf', leaf: 'state', object: this.entity(element).name, attribute: smvIdentifier(attr), valueType: type });
    }

    inputName(element: string, attr: string): string {
        return `${this.entity(element).name}_${smvIdentifier(attr)}`;
    }

    /** A derived attribute inlined: its equation folded with `self` the owner (R-SIM-73); boolean only. */
    derived(owner: string, decl: StateAttributeDecl): JjelExpression {
        const key = `${owner}\u0000${decl.name}`;
        const known = this.derivedCache.get(key);
        if (known) return known;
        const label = `${elementBaseName(this.run.snapshot, owner)}.[${decl.name}]`;
        if (decl.domain?.kind !== 'boolean') throw new OlFoldError('untranslatable', `${label} is derived over a non-boolean domain, which is not checked once inlined`);
        const planned = this.run.equations?.plan?.find(p => p.owner === owner && p.eq.decl.name === decl.name);
        if (!planned) throw new OlFoldError('run', `${label} has no value: its equation does not run`);
        if (this.derivedStack.has(key)) throw new OlFoldError('untranslatable', `${label} reads itself`);
        const snapshot = this.run.snapshot;
        const self = owner === this.net.modelId ? snapshot.model : snapshot.handleById.get(owner);
        if (self === undefined) throw new OlFoldError('run', `${label}: the owner has no handle`);
        this.derivedStack.add(key);
        try {
            const out = olFold(planned.eq.expr, this.foldContext(snapshot.base.child({ self, event: null, model: snapshot.model }), true));
            this.derivedCache.set(key, out);
            return out;
        } finally {
            this.derivedStack.delete(key);
        }
    }

    foldContext(scope: OlFoldContext['scope'], eventKnown: boolean): OlFoldContext {
        return { scope, eventKnown, state: (e, a) => this.state(e, a), literal: v => this.namer.literal(v) };
    }

    /** The site's scope with the event fixed when the transition has at most one trigger. */
    siteContext(site: string, t: NetTransition): OlFoldContext | null {
        const event = t.triggers.length === 1 ? t.triggers[0] : null;
        const scope = buildGuardContext(this.run.snapshot, { transitionId: site }, { event });
        return scope === null ? null : this.foldContext(scope, t.triggers.length <= 1);
    }

    // ── guards ──────────────────────────────────────────────────────────────

    /** `guardOf` (netStep.ts): the conjunction of the guard sites of `owner`, in the event context of `t`. */
    guardOf(owner: NetTransition, t: NetTransition): GuardResult {
        const parts: JjelExpression[] = [];
        for (const site of owner.guardSites) {
            const list = this.run.guards.get(site) ?? [];
            if (list.length === 0) continue;
            const ctx = this.siteContext(site, t);
            if (ctx === null) return { kind: 'defect', reason: `the guard site ${elementBaseName(this.run.snapshot, site)} or the event has no handle` };
            for (const g of list) {
                if (g.defect) return { kind: 'defect', reason: `guard '${g.source}': ${g.defect.reason} ${g.defect.detail}` };
                if (g.expr === null) continue;
                let e: JjelExpression;
                try {
                    e = olFold(g.expr, ctx);
                } catch (err) {
                    if (err instanceof OlFoldError && err.kind === 'run') return { kind: 'defect', reason: `guard '${g.source}': ${err.message}` };
                    throw err;
                }
                if (e.type === 'Literal' && typeof e.value !== 'boolean') return { kind: 'defect', reason: `guard '${g.source}' is not a boolean` };
                parts.push(e);
            }
        }
        return { kind: 'expr', expr: olAnd(parts) };
    }

    /** The guard of `t`, `elseOutcome` first: not (g1 or … or gn) over the siblings still in the net (R-SIM-31, G7). */
    guard(t: NetTransition): GuardResult {
        if (t.elseOf === null) return this.guardOf(t, t);
        const siblings: JjelExpression[] = [];
        for (const id of t.elseOf) {
            const s = this.net.transitions.find(x => x.id === id);
            if (!s) continue;
            const g = this.guardOf(s, t);
            if (g.kind === 'defect') return { kind: 'defect', reason: `else over ${elementBaseName(this.run.snapshot, id)}: ${g.reason}` };
            siblings.push(g.expr);
        }
        const own = this.guardOf(t, t);
        if (own.kind === 'defect') return own;
        return { kind: 'expr', expr: olAnd([not(olOr(siblings)), own.expr]) };
    }

    /** `terminated` (netStep.ts:77) over the marking leaves; `false` without the roles. */
    terminated(): JjelExpression {
        const marked = (p: string): JjelExpression => bin('!=', this.tokensLeaf(p), int(0));
        const places = [...this.net.places];
        const af = places.filter(p => this.net.activityFinal?.has(p)).map(marked);
        const final = this.net.final;
        const f = final === null
            ? FALSE
            : olAnd([olOr(places.filter(p => final.has(p)).map(marked)), olAnd(places.filter(p => !final.has(p)).map(p => bin('==', this.tokensLeaf(p), int(0))))]);
        return olOr([...af, f]);
    }

    // ── the body ────────────────────────────────────────────────────────────

    tokensTarget(place: string): JjelExpression {
        return { type: 'StateAccess', object: leaf({ type: 'OlLeaf', leaf: 'object', object: this.entity(place).name }), attribute: TOKENS };
    }

    /** The actions of the step's sites, in order, as `makeActionOracle` and `step` (netStep.ts:300-316) judge them. */
    actions(t: NetTransition, where: string): Body {
        const out: OlAction[] = [];
        if (!this.run.actionRoles) return { actions: out, halt: null };
        const written = new Set<string>();
        const halt = (reason: string): Body => ({ actions: [], halt: reason });
        for (const site of t.actionSites) {
            const list = this.run.actions.get(actionSiteKey(site)) ?? [];
            if (list.length === 0) continue;
            const ctx = this.siteContext(site.element, t);
            if (ctx === null) return halt(`the action site ${elementBaseName(this.run.snapshot, site.element)} or the event has no handle`);
            for (const c of list) {
                if (c.action === null || c.defect !== null) return halt(`action '${c.source}': ${c.defect ?? 'no action produced'}`);
                if (c.action.target.type === 'SlotTarget') {
                    this.untranslatable(where, `action '${c.source}' writes a slot, outside the Petri nucleus`);
                    return { actions: out, halt: null };
                }
                const judged = judgeActionTarget(c, site, this.run.snapshot);
                if (judged.kind === 'run') {
                    this.untranslatable(where, `the target of '${c.source}' depends on the step`);
                    return { actions: out, halt: null };
                }
                if (judged.kind === 'unresolved') return halt(`action '${c.source}': ${judged.detail}`);
                const { element, attr, onNode } = judged.target;
                const decl = this.net.declared.get(element)?.get(attr);
                if (decl?.space === 'semantic' && onNode) return halt(`action '${c.source}': '${attr}' is semantic, ${NODE}.[${attr}] assigns presentation only`);
                if (decl?.space === 'presentation' && !onNode) return halt(`action '${c.source}': '${attr}' is presentation, only ${NODE}.[${attr}] assigns it`);
                let value: JjelExpression | null;
                try {
                    value = olFold(c.action.value, ctx);
                } catch (err) {
                    if (!(err instanceof OlFoldError)) throw err;
                    if (err.kind === 'run') return halt(`action '${c.source}': ${err.message}`);
                    if (decl?.space !== 'presentation') {
                        this.untranslatable(where, `action '${c.source}': ${err.message}`);
                        return { actions: out, halt: null };
                    }
                    value = null;
                }
                if (!decl) return halt(`action '${c.source}': ${elementBaseName(this.run.snapshot, element)}.[${attr}] is not declared`);
                if (decl.equation !== undefined) return halt(`action '${c.source}': ${attr} is derived, read-only`);
                if (decl.input === true) return halt(`action '${c.source}': ${attr} is an input, read-only`);
                const key = `${element}\u0000${attr}`;
                if (written.has(key)) return halt(`action '${c.source}': ${elementBaseName(this.run.snapshot, element)}.[${attr}] is assigned twice`);
                written.add(key);
                if (decl.space === 'presentation' || value === null) continue;
                const target: JjelExpression = {
                    type: 'StateAccess', object: leaf({ type: 'OlLeaf', leaf: 'object', object: this.entity(element).name }), attribute: smvIdentifier(attr),
                };
                out.push({ kind: 'assign', op: ':=', target, value });
            }
        }
        return { actions: out, halt: null };
    }

    /**
     * S5 (R-SIM-149): the pre-state condition under which the post-marking of
     * `t` marks a halting place; `null` without the role. Per halting place p,
     * tokens + δ > 0 with δ = post(p) - pre(p): `true` when δ > 0, otherwise
     * tokens > -δ (the preset already makes tokens + δ non-negative).
     */
    haltingPlaces(t: NetTransition): { readonly expr: JjelExpression; readonly places: string } | null {
        const halting = this.net.halting;
        if (!halting || halting.size === 0) return null;
        const parts: JjelExpression[] = [];
        const names: string[] = [];
        for (const p of this.net.places) {
            if (!halting.has(p)) continue;
            const weight = (arcs: NetTransition['preset']): number => arcs.filter(a => a.place === p).reduce((n, a) => n + a.weight, 0);
            const delta = weight(t.postset) - weight(t.preset);
            parts.push(delta > 0 ? TRUE : bin('>', this.tokensLeaf(p), int(-delta)));
            names.push(elementBaseName(this.run.snapshot, p));
        }
        if (parts.length === 0) return null;
        return { expr: olOr(parts), places: names.join(', ') };
    }

    // ── the program ─────────────────────────────────────────────────────────

    declarations(): void {
        for (const p of this.net.places) {
            const e = this.entity(p);
            e.features.push({ kind: 'attribute', name: TOKENS, type: { kind: 'range', lo: 0, hi: this.net.bound }, isFrozen: false });
            e.values.push({ feature: TOKENS, expr: int(this.net.initial.marking.get(p) ?? 0) });
        }
        for (const [element, attrs] of this.net.declared) {
            for (const [attr, decl] of attrs) {
                if (decl.space !== 'semantic' || decl.equation !== undefined) continue;
                const where = `${elementBaseName(this.run.snapshot, element)}.[${attr}]`;
                const type = this.typeOf(element, decl);
                if (type === null) { this.untranslatable(where, 'no finite domain'); continue; }
                if (decl.input === true) { this.inputs.push({ name: this.inputName(element, attr), type }); continue; }
                const initial = this.net.initial.attrs.get(element)?.get(attr);
                if (initial === undefined) { this.untranslatable(where, 'no initial value'); continue; }
                let expr: JjelExpression;
                try {
                    expr = olConstant(initial, v => this.namer.literal(v));
                } catch (err) {
                    if (!(err instanceof OlFoldError)) throw err;
                    this.untranslatable(where, err.message);
                    continue;
                }
                const e = this.entity(element);
                e.features.push({ kind: 'attribute', name: smvIdentifier(attr), type, isFrozen: false });
                e.values.push({ feature: smvIdentifier(attr), expr });
            }
        }
        for (const d of this.net.declarationDefects ?? []) this.notes.push(`declaration defect ${d.code}${d.name ? ` (${d.name})` : ''}: ${d.message}`);
    }

    transition(t: NetTransition, terminated: JjelExpression): void {
        const e = this.entity(t.id);
        const where = elementBaseName(this.run.snapshot, t.id);
        const triggers = t.triggers.map(ev => this.namer.element(ev));
        let g: GuardResult;
        try {
            g = this.guard(t);
        } catch (err) {
            if (!(err instanceof OlFoldError)) throw err;
            this.untranslatable(where, err.message);
            return;
        }
        if (g.kind === 'defect') {
            e.operations.push({ name: FIRE, pre: FALSE, body: [], triggers });
            e.comments[FIRE] = `never enabled, guard defect (R-OL-6): ${g.reason}`;
            return;
        }
        const pre = olAnd([
            ...t.preset.map(a => bin('>=', this.tokensLeaf(a.place), int(a.weight))),
            ...t.inhibitors.map(a => bin('<', this.tokensLeaf(a.place), int(a.weight))),
            g.expr,
            not(terminated),
        ]);
        const body: OlAction[] = [
            ...t.preset.map((a): OlAction => ({ kind: 'assign', op: '+=', target: this.tokensTarget(a.place), value: { type: 'Unary', operator: '-', operand: int(a.weight) } })),
            ...t.postset.map((a): OlAction => ({ kind: 'assign', op: '+=', target: this.tokensTarget(a.place), value: int(a.weight) })),
        ];
        const acts = this.actions(t, where);
        if (acts.halt !== null) {
            e.operations.push({ name: FIRE, pre, body, triggers, halt: true });
            e.comments[FIRE] = `halts on every firing (R-OL-5): ${acts.halt}`;
            return;
        }
        const halting = this.haltingPlaces(t);
        if (halting === null) {
            e.operations.push({ name: FIRE, pre, body: [...body, ...acts.actions], triggers });
            return;
        }
        e.operations.push({ name: FIRE, pre, body: [...body, ...acts.actions], triggers, haltWhen: halting.expr });
        e.comments[FIRE] = `halts when the post-marking marks a halting place (R-SIM-149): ${halting.places}`;
    }

    program(options: FromCompiledNetOptions): OlProgram {
        this.declarations();
        const terminated = this.terminated();
        for (const t of this.net.transitions) this.transition(t, terminated);
        for (const d of this.net.defects) {
            if (this.net.places.has(d.element)) {
                this.notes.push(`place ${elementBaseName(this.run.snapshot, d.element)}: defect ${d.code}: ${d.message}`);
                continue;
            }
            const e = this.entity(d.element);
            if (!e.operations.some(o => o.name === FIRE)) e.operations.push({ name: FIRE, pre: FALSE, body: [] });
            const prev = e.comments[FIRE];
            e.comments[FIRE] = `${prev ? `${prev}; ` : 'never enabled, compile defect (R-OL-6): '}${d.code}: ${d.message}`;
        }
        const alphabet = this.run.events ?? [...new Set(this.net.transitions.flatMap(t => t.triggers))];
        const classes: OlClass[] = [];
        const objects: OlObject[] = [];
        for (const e of this.all()) {
            classes.push({ name: e.className, features: e.features, operations: e.operations });
            const comments = Object.keys(e.comments).length > 0 ? { comments: e.comments } : {};
            objects.push({ name: e.name, class: e.className, values: e.values, ...comments });
        }
        return {
            name: smvIdentifier(elementBaseName(this.run.snapshot, this.net.modelId)),
            stepMode: 'interleave',
            classes,
            objects,
            inputs: this.inputs,
            events: alphabet.map(ev => ({ name: this.namer.element(ev) })),
            properties: options.properties ?? [],
        };
    }
}

/** The `OlProgram` of a compiled run, with the name table and the file-level notes; or why it is refused. */
export function fromCompiledNet(run: CompiledRun, options: FromCompiledNetOptions = {}): FromCompiledNetResult {
    const tr = new Translation(run);
    const program = tr.program(options);
    if (tr.defects.length > 0) return { ok: false, defects: tr.defects };
    return { ok: true, program, table: tr.namer.table(), notes: tr.notes };
}

/** The `.smv` of a compiled run: `olToSmv` of its program, the file-level notes after the header. */
export function compiledNetToSmv(run: CompiledRun, options: FromCompiledNetOptions = {}): CompiledNetSmvResult {
    const r = fromCompiledNet(run, options);
    if (!r.ok) return r;
    const out = olToSmv(r.program);
    if (!out.ok) return out;
    const [header, ...rest] = out.smv.split('\n');
    const notes = r.notes.map(n => `-- ${n.replace(/\s+/g, ' ').trim()}`);
    return { ok: true, smv: [header, ...notes, ...rest].join('\n'), names: out.names, table: r.table, notes: r.notes };
}
