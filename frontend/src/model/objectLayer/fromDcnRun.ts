/**
 * fromDcnRun — front end C for the DCN nucleus (slice 3a, P-2026-12-04-1605;
 * docs/discovery/discovery_2026-12-04_object_layer_dcn_3a.md §4).
 *
 * A compiled DCN run (`DcnStepModel` and the caller's `SimSnapshot`, R-OL-8) as
 * an `OlProgram` in the step mode of the run, so that the `.smv` allows exactly what
 * `dcnNucleus` allows (note §2):
 * - one object and one class per DCN instance; its state attributes are the
 *   slots some body writes, with the domain of the compile; every other slot
 *   folds to its initial value (R-DCN-64);
 * - one operation per transition: a monitor triggered by `dcn_tick`, an
 *   invocation by an event of its own (`call_<obj>_<op>`); `pre` is the folded
 *   invariant of the classifying dynamic class and the folded precondition, a
 *   `run` failure in either makes it false (R-OL-6);
 * - slot reads `X.f` become `X.[f]` before the fold when some body writes `f`,
 *   and `X.in(V::D)` the folded invariant of D;
 * - a body that fails every time (compile defect, undeclared slot, a value that
 *   never evaluates, a slot written twice) is `halt: true`; domain halts come
 *   from the back end (R-OL-5); `unclassified` and `ambiguous` are `haltUnless`
 *   predicates (A2, R-OL-11);
 * - coherence (R-OL-12, R-OL-17): φ as `INVARSPEC`, persistence and response as
 *   bounded `LTLSPEC` over committed steps, each window guarded by `halted`;
 * - redefinitions (slice 3b, P-2026-12-04-1737, R-OL-10): a static invocation
 *   and its redefinitions are one operation, as one step of the nucleus
 *   (R-DCN-22); `pre` is the disjunction of their guards, each write is gated
 *   by the guard of the contribution that makes it, and a firing where two
 *   active contributions write one slot, or an active one halts every time,
 *   halts through `haltWhen` (A1, R-OL-11);
 * - the step mode (slice 3c, P-2026-12-04-1858) is the one the model declares
 *   and the nucleus runs, `m.policy` (R-DCN-63), Interleave when absent. Under
 *   Sync the operations of one object enabled by one event fire together, so
 *   two of them writing one slot halt (`double-assignment`, R-SIM-17): the
 *   first of the pair carries `haltWhen` = both write guards, which with the
 *   shared event is «both enabled» (A1, R-OL-11).
 * Refused: arguments. Pure apart from the
 * evaluator. Imports `model/simulation/` and `model/objectLayer/` only.
 */

import { qualifyBareNames } from '../../jjel/transform/qualify';
import type { JjelValue } from '../../jjel/evaluator';
import type { JjelExpression } from '../../jjel/types/ast';
import { compileActions } from '../simulation/actionEvaluator';
import type { CompiledAction } from '../simulation/actionEvaluator';
import { DCN_TICK_EVENT } from '../simulation/dcn/dcnCompile';
import type { DcnEntry } from '../simulation/dcn/dcnCompile';
import type { DcnCompiledCoherence } from '../simulation/dcn/dcnCoherence';
import type { DcnDynamicClass } from '../simulation/dcn/dcnHandles';
import type { DcnStepModel } from '../simulation/dcn/dcnStep';
import { buildGuardContext } from '../simulation/guardContext';
import type { SimDcnBinding, SimSnapshot } from '../simulation/guardContext';
import { compileGuard } from '../simulation/guardEvaluator';
import type { CompiledGuard } from '../simulation/guardEvaluator';
import type { SimValue } from '../simulation/netTypes';
import { olAnd, olOr } from './olFlatten';
import type { OlLeaf } from './olFlatten';
import { OlFoldError, olConstant, olDependsOnStep, olFold } from './olFold';
import type { OlFoldContext } from './olFold';
import { olToSmv } from './olToSmv';
import type { OlSmvName } from './olToSmv';
import type { OlAction, OlAttribute, OlClass, OlDefect, OlFormula, OlObject, OlOperation, OlProgram, OlSpec, OlType, OlValue } from './olTypes';
import { SmvNamer, elementBaseName, smvIdentifier } from './smvNames';
import type { SmvNameTable } from './smvNames';

export interface FromDcnRunOptions {
    /** The compiled coherence of the run: its monitors become properties. */
    readonly coherence?: DcnCompiledCoherence;
}

/** One property of the program, in order: the coherence constraint, the instance, the kind. */
export interface DcnProperty {
    readonly constraint: string;
    readonly instance: string;
    readonly kind: 'pointwise' | 'persistence' | 'response';
}

/**
 * The way back from the program to the run: `<object>.<feature>` to its slot,
 * `<object>.<operation>` to its transition, an event name to its trigger.
 */
export interface DcnRunTrace {
    readonly slots: ReadonlyMap<string, { readonly instance: string; readonly attr: string }>;
    readonly transitions: ReadonlyMap<string, string>;
    readonly events: ReadonlyMap<string, string>;
}

export type FromDcnRunResult =
    | {
        readonly ok: true; readonly program: OlProgram; readonly table: SmvNameTable; readonly notes: readonly string[];
        readonly properties: readonly DcnProperty[]; readonly trace: DcnRunTrace;
    }
    | { readonly ok: false; readonly defects: readonly OlDefect[] };

export type DcnRunSmvResult =
    | {
        readonly ok: true; readonly smv: string; readonly names: ReadonlyMap<string, OlSmvName>; readonly table: SmvNameTable;
        readonly notes: readonly string[]; readonly properties: readonly DcnProperty[]; readonly trace: DcnRunTrace;
    }
    | { readonly ok: false; readonly defects: readonly OlDefect[] };

const TRUE: JjelExpression = { type: 'Literal', value: true, dataType: 'EBoolean' };
const FALSE: JjelExpression = { type: 'Literal', value: false, dataType: 'EBoolean' };
const leaf = (l: OlLeaf): JjelExpression => l as unknown as JjelExpression;
const not = (x: JjelExpression): JjelExpression =>
    x.type === 'Literal' && typeof x.value === 'boolean' ? (x.value ? FALSE : TRUE) : { type: 'Unary', operator: 'not', operand: x };

/** The attribute `X.in(V::D)` is rewritten to; no slot name holds a NUL. */
const IN = '\u0000in\u0000';
const classAttr = (viewpoint: string, dc: string): string => `${IN}${viewpoint}\u0000${dc}`;

/** `e` with `X.f` read as `X.[f]` for every `f` in `written`, and `X.in(V::D)` as `X.[\0in\0V\0D]`. */
export function rewriteDcnReads(e: unknown, written: ReadonlySet<string>): any {
    if (e === null || typeof e !== 'object') return e;
    if (Array.isArray(e)) return e.map(x => rewriteDcnReads(x, written));
    const n = e as Record<string, any>;
    if (n.type === 'MemberAccess' && written.has(n.property)) return { type: 'StateAccess', object: rewriteDcnReads(n.object, written), attribute: n.property };
    if (n.type === 'ClassificationTest') return { type: 'StateAccess', object: rewriteDcnReads(n.object, written), attribute: classAttr(n.viewpoint, n.dynamicClass) };
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(n)) out[k] = k === 'location' ? v : rewriteDcnReads(v, written);
    return out;
}

/** An operation as Sync sees it: its index among its object's operations, its event, and slot to write guard. */
interface SyncWriter {
    readonly index: number;
    readonly name: string;
    readonly event: string;
    readonly writers: ReadonlyMap<string, JjelExpression>;
}

const isSimValue = (v: unknown): v is SimValue => typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string';

/** Why a body halts every time, or its assignments. */
type Body = { readonly actions: OlAction[]; readonly halt: string | null };

class Translation {
    readonly namer: SmvNamer;
    readonly defects: OlDefect[] = [];
    readonly notes: string[] = [];
    /** Instance id to the slots some body writes. */
    readonly written = new Map<string, Set<string>>();
    /** Every written slot name, on any instance: what the read rewrite turns into `.[f]`. */
    readonly writtenNames = new Set<string>();
    private readonly binding: SimDcnBinding;
    private readonly leaks: string[] = [];
    private readonly invariantCache = new Map<string, JjelExpression>();
    private readonly invariantStack = new Set<string>();
    private readonly opNames = new Map<string, Set<string>>();
    readonly slots = new Map<string, { readonly instance: string; readonly attr: string }>();
    readonly transitions = new Map<string, string>();
    readonly events = new Map<string, string>();

    constructor(readonly m: DcnStepModel, readonly snapshot: SimSnapshot) {
        this.namer = new SmvNamer(snapshot);
        this.collectWritten();
        this.binding = this.foldBinding();
    }

    get compiled() {
        return this.m.model.compiled;
    }

    untranslatable(where: string, message: string): void {
        this.defects.push({ code: 'untranslatable', message: `${where}: ${message}` });
    }

    label(id: string): string {
        return elementBaseName(this.snapshot, id);
    }

    objectName(instance: string): string {
        return this.namer.element(instance);
    }

    // ── the handles of the fold ─────────────────────────────────────────────

    /**
     * `bindDcn` over the initial σ, with every written slot a getter that
     * records a leak and every classification read one too: a fold that reads
     * σ without a leaf must not freeze σ0 into the program.
     */
    foldBinding(): SimDcnBinding {
        const { model } = this.m;
        const initial = this.compiled.net.initial.attrs;
        const handles = new Map<string, Record<string, JjelValue>>();
        for (const info of model.instances.values()) {
            const h: Record<string, JjelValue> = { __type: 'Object', id: info.id, name: info.name, classifier: this.snapshot.handleById.get(info.classifier) ?? null };
            const written = this.written.get(info.id);
            for (const attr of this.compiled.slots.get(info.id)?.keys() ?? []) {
                const v = initial.get(info.id)?.get(attr) ?? null;
                if (written?.has(attr)) {
                    Object.defineProperty(h, attr, { enumerable: true, get: () => { this.leaks.push(`${info.name}.${attr}`); return v; } });
                } else h[attr] = v;
            }
            handles.set(info.id, h);
        }
        for (const info of model.instances.values()) {
            const h = handles.get(info.id)!;
            for (const [attr, link] of info.links) {
                const linked = link.targets.map(t => handles.get(t)!);
                Object.defineProperty(h, attr, { enumerable: true, value: link.many ? Object.freeze(linked) : linked[0] ?? null });
            }
            Object.freeze(h);
        }
        const named: Record<string, JjelValue> = {};
        const shared = new Set<string>();
        for (const info of model.instances.values()) {
            if (shared.has(info.name)) continue;
            if (info.name in named) {
                delete named[info.name];
                shared.add(info.name);
                continue;
            }
            named[info.name] = handles.get(info.id)!;
        }
        for (const [name, literals] of model.enumerations ?? []) if (!(name in named) && !shared.has(name)) named[name] = literals;
        return {
            named: Object.freeze(named),
            classification: {
                isIn: (_object, viewpoint, dc) => {
                    this.leaks.push(`in(${viewpoint}::${dc})`);
                    throw new Error(`${viewpoint}::${dc} read outside the rewrite`);
                },
            },
            selfOf: site => handles.get(this.compiled.entries.get(site)?.instance ?? site),
        };
    }

    /** `e` rewritten and folded in `ctx`; a leak refuses it. Throws `OlFoldError`. */
    fold(e: JjelExpression, ctx: OlFoldContext): JjelExpression {
        const before = this.leaks.length;
        const out = olFold(rewriteDcnReads(e, this.writtenNames), ctx);
        if (this.leaks.length > before) throw new OlFoldError('untranslatable', `σ is read outside a slot access: ${this.leaks[before]}`);
        return out;
    }

    context(site: string, event: string | null): OlFoldContext | null {
        const scope = buildGuardContext(this.snapshot, { transitionId: site }, { event }, undefined, undefined, this.binding);
        return scope === null ? null : { scope, eventKnown: true, state: (id, attr) => this.state(id, attr), literal: v => this.namer.literal(v) };
    }

    // ── the domains and the leaves ──────────────────────────────────────────

    typeOf(instance: string, attr: string): OlType | null {
        const d = this.compiled.net.declared.get(instance)?.get(attr)?.domain ?? null;
        if (d === null) return null;
        switch (d.kind) {
            case 'boolean': return { kind: 'boolean' };
            case 'range': return { kind: 'range', lo: d.min, hi: d.max };
            case 'enum': return { kind: 'enum', literals: d.literals.map(l => this.namer.literal(l)) };
            case 'word': {
                const width = this.compiled.net.widths?.get(instance)?.get(attr);
                return width === undefined ? null : { kind: 'word', width, signed: d.signed };
            }
        }
    }

    /** `id.[attr]`: a leaf for a written slot, the initial value for any other, an invariant for `\0in\0`. */
    state(id: string, attr: string): JjelExpression {
        const info = this.m.model.instances.get(id);
        if (attr.startsWith(IN)) {
            const [viewpoint, dc] = attr.slice(IN.length).split('\u0000');
            if (info === undefined) throw new OlFoldError('run', `${viewpoint}::${dc}: the receiver is not a DCN instance`);
            const cls = info.viewpoints.get(viewpoint)?.get(dc);
            if (cls === undefined) throw new OlFoldError('run', `${info.name} has no dynamic class ${viewpoint}::${dc}`);
            return this.invariant(id, cls);
        }
        if (info === undefined) throw new OlFoldError('untranslatable', `.${attr} on ${this.label(id)}, which is not a DCN instance`);
        if (info.links.has(attr)) throw new OlFoldError('untranslatable', `${info.name}.${attr} is a link read as a slot`);
        if (!this.compiled.slots.get(id)?.has(attr)) throw new OlFoldError('run', `'${attr}' is not a slot of ${info.name}`);
        if (this.written.get(id)?.has(attr)) {
            const type = this.typeOf(id, attr);
            if (type === null) throw new OlFoldError('untranslatable', `${info.name}.${attr} is written and has no finite domain`);
            return leaf({ type: 'OlLeaf', leaf: 'state', object: this.objectName(id), attribute: smvIdentifier(attr), valueType: type });
        }
        const v = this.compiled.net.initial.attrs.get(id)?.get(attr);
        if (!isSimValue(v)) throw new OlFoldError('run', `${info.name}.${attr} has no value`);
        return olConstant(v, x => this.namer.literal(x));
    }

    /** The invariant of `dc` on `instance`, folded with `self` the instance; W2 cycles are `run`. */
    invariant(instance: string, dc: DcnDynamicClass): JjelExpression {
        const key = `${instance}\u0000${dc.id}`;
        const known = this.invariantCache.get(key);
        if (known) return known;
        if (dc.invariant === null) throw new OlFoldError('run', `${dc.viewpoint}::${dc.name}: ${dc.problem}`);
        if (this.invariantStack.has(key)) throw new OlFoldError('run', `a cycle of classification reads (W2) through ${dc.viewpoint}::${dc.name}`);
        const ctx = this.context(instance, null);
        if (ctx === null) throw new OlFoldError('run', `${this.label(instance)} has no handle`);
        this.invariantStack.add(key);
        try {
            const out = this.fold(dc.invariant, ctx);
            if (out.type === 'Literal' && typeof out.value !== 'boolean') throw new OlFoldError('run', `the invariant of ${dc.name} is not a boolean`);
            this.invariantCache.set(key, out);
            return out;
        } finally {
            this.invariantStack.delete(key);
        }
    }

    classOf(instance: string, id: string): DcnDynamicClass | undefined {
        for (const dcs of this.m.model.instances.get(instance)?.viewpoints.values() ?? []) {
            for (const dc of dcs.values()) if (dc.id === id) return dc;
        }
        return undefined;
    }

    // ── the bodies ──────────────────────────────────────────────────────────

    actionsOf(e: DcnEntry): CompiledAction[] {
        const list = compileActions(e.body, { dcn: true, bareTarget: true });
        const bare = this.m.bareNames?.get(e.id);
        if (bare === undefined) return list;
        return list.map(c => {
            if (c.action === null || c.defect !== null) return c;
            const q = qualifyBareNames(c.action, bare.scope);
            return q.unresolved.length > 0 ? { ...c, defect: `the action reads '${q.unresolved[0]}', which ${bare.owner} does not have` } : { ...c, action: q.ast };
        });
    }

    /** Pass 1: the slots the bodies write, by target name on `self` (3a: every DCN target is bare, `self.f`). */
    collectWritten(): void {
        for (const e of this.compiled.entries.values()) {
            for (const c of this.actionsOf(e)) {
                if (c.action === null || c.defect !== null || c.action.target.type !== 'SlotTarget') continue;
                const t = c.action.target;
                if (t.object.type !== 'Identifier' || t.object.name !== 'self') continue;
                if (!this.compiled.slots.get(e.instance)?.has(t.attribute)) continue;
                let set = this.written.get(e.instance);
                if (!set) this.written.set(e.instance, set = new Set());
                set.add(t.attribute);
                this.writtenNames.add(t.attribute);
            }
        }
    }

    /** The body of `e`, as the action oracle of `dcnNucleus` and `netStep` judge it. */
    body(e: DcnEntry, where: string): Body | null {
        const halt = (reason: string): Body => ({ actions: [], halt: reason });
        const ctx = this.context(e.id, null);
        const list = this.actionsOf(e);
        if (list.length === 0) return { actions: [], halt: null };
        if (ctx === null) return halt(`the site has no DCN instance`);
        const out: OlAction[] = [];
        const seen = new Set<string>();
        for (const c of list) {
            if (c.action === null || c.defect !== null) return halt(`action '${c.source}': ${c.defect ?? 'no action produced'}`);
            const t = c.action.target;
            if (t.type !== 'SlotTarget' || t.object.type !== 'Identifier' || t.object.name !== 'self') {
                this.untranslatable(where, `action '${c.source}': a target other than a slot of self is outside slice 3a`);
                return null;
            }
            if (!this.compiled.slots.get(e.instance)?.has(t.attribute)) {
                return halt(`action '${c.source}': ${t.attribute} is no slot of ${this.label(e.instance)} (undeclared)`);
            }
            let value: JjelExpression;
            try {
                value = this.fold(c.action.value, ctx);
            } catch (err) {
                if (!(err instanceof OlFoldError)) throw err;
                if (err.kind === 'run') return halt(`action '${c.source}': ${err.message}`);
                this.untranslatable(where, `action '${c.source}': ${err.message}`);
                return null;
            }
            if (seen.has(t.attribute)) return halt(`action '${c.source}': ${this.label(e.instance)}.${t.attribute} is assigned twice (double-assignment)`);
            seen.add(t.attribute);
            const target: JjelExpression = {
                type: 'StateAccess', object: leaf({ type: 'OlLeaf', leaf: 'object', object: this.objectName(e.instance) }), attribute: smvIdentifier(t.attribute),
            };
            out.push({ kind: 'assign', op: ':=', target, value });
        }
        return { actions: out, halt: null };
    }

    // ── the guards ──────────────────────────────────────────────────────────

    /** The enabledness of `e` without its trigger; a `run` failure is `FALSE` with its reason. */
    guard(e: DcnEntry, event: string): { readonly pre: JjelExpression; readonly defect: string | null } | null {
        const where = `${this.label(e.instance)}.${this.label(e.element)}`;
        const parts: JjelExpression[] = [];
        try {
            if (e.guard.classifiedAs !== null) {
                const dc = this.classOf(e.instance, e.guard.classifiedAs);
                if (dc === undefined) return { pre: FALSE, defect: `the dynamic class ${e.guard.classifiedAs} is no class of ${this.label(e.instance)}` };
                parts.push(this.invariant(e.instance, dc));
            }
            let g: CompiledGuard = compileGuard(e.guard.precondition, { dcn: true });
            if (g.defect) return { pre: FALSE, defect: `precondition '${g.source}': ${g.defect.reason} ${g.defect.detail}` };
            const bare = this.m.bareNames?.get(e.id);
            if (bare !== undefined && g.expr !== null) {
                const q = qualifyBareNames(g.expr, bare.scope);
                if (q.unresolved.length > 0) return { pre: FALSE, defect: `precondition '${g.source}' reads '${q.unresolved[0]}', which ${bare.owner} does not have` };
                g = { ...g, expr: q.ast };
            }
            if (g.expr !== null) {
                const ctx = this.context(e.id, this.snapshot.handleById.has(event) ? event : null);
                if (ctx === null) return { pre: FALSE, defect: 'the site has no DCN instance' };
                const p = this.fold(g.expr, ctx);
                if (p.type === 'Literal' && typeof p.value !== 'boolean') return { pre: FALSE, defect: `precondition '${g.source}' is not a boolean` };
                parts.push(p);
            }
        } catch (err) {
            if (!(err instanceof OlFoldError)) throw err;
            if (err.kind === 'run') return { pre: FALSE, defect: err.message };
            this.untranslatable(where, err.message);
            return null;
        }
        return { pre: olAnd(parts), defect: null };
    }

    // ── R-OL-10: an invocation and its redefinitions ────────────────────────

    /**
     * The operation of a static invocation, `parts[0]`, and its redefinitions,
     * as the fused step of `dcnNucleus` (R-DCN-22): enabled when some
     * contribution is; each write under the guard of the contribution that
     * makes it, the value kept otherwise; a firing halts when an active
     * contribution halts every time or two active ones write one slot
     * (`double-assignment`, R-SIM-17), so `haltWhen` (A1). `null` when a
     * contribution is untranslatable.
     */
    fused(parts: readonly DcnEntry[], event: string): { readonly op: Pick<OlOperation, 'pre' | 'body' | 'halt' | 'haltWhen'>; readonly comment: string | null } | null {
        const guards: JjelExpression[] = [];
        const halts: JjelExpression[] = [];
        const comments: string[] = [];
        const writes = new Map<string, { readonly target: JjelExpression; readonly by: { readonly guard: JjelExpression; readonly value: JjelExpression }[] }>();
        for (const p of parts) {
            const where = `${this.label(p.instance)}.${this.label(p.element)}`;
            const who = p.guard.classifiedAs === null ? 'the static operation' : `the redefinition in ${this.label(p.guard.classifiedAs)}`;
            const g = this.guard(p, event);
            if (g === null) return null;
            if (g.defect !== null) {
                comments.push(`${who} never enabled, guard defect (R-OL-6): ${g.defect}`);
                continue;
            }
            const b = this.body(p, where);
            if (b === null) return null;
            guards.push(g.pre);
            if (b.halt !== null) {
                halts.push(g.pre);
                comments.push(`halts when ${who} is enabled: ${b.halt}`);
                continue;
            }
            for (const a of b.actions) {
                if (a.kind !== 'assign') continue;
                const key = (a.target as { attribute: string }).attribute;
                let w = writes.get(key);
                if (!w) writes.set(key, w = { target: a.target, by: [] });
                for (const other of w.by) halts.push(olAnd([other.guard, g.pre]));
                w.by.push({ guard: g.pre, value: a.value });
            }
        }
        const pre = olOr(guards);
        const haltWhen = olOr(halts);
        const body: OlAction[] = [];
        for (const { target, by } of writes.values()) {
            let value: JjelExpression = target;
            for (const { guard, value: v } of [...by].reverse()) {
                value = guard.type === 'Literal' && guard.value === true ? v : { type: 'IfThenElse', condition: guard, thenBranch: v, elseBranch: value };
            }
            body.push({ kind: 'assign', op: ':=', target, value });
        }
        const comment = comments.length > 0 ? comments.join('; ') : null;
        if (haltWhen.type === 'Literal' && haltWhen.value === true) return { op: { pre, body: [], halt: true }, comment };
        if (haltWhen.type === 'Literal' && haltWhen.value === false) return { op: { pre, body }, comment };
        return { op: { pre, body, haltWhen }, comment };
    }

    /**
     * Under Sync (R-OL-1): every pair of operations of one object on one event
     * that write a common slot halts when both write it, through the
     * `haltWhen` of the first of the pair, as the fused step of the nucleus
     * halts `double-assignment` (R-SIM-17). `ops` in program order. Only
     * monitors pair: an invocation has a trigger of its own (`dcnCompile`), so
     * a fused operation is never in a pair, and a monitor has no `haltWhen`.
     */
    syncDoubleWrites(x: { operations: OlOperation[]; comments: Record<string, string> }, ops: readonly SyncWriter[]): void {
        for (let i = 0; i < ops.length; i++) {
            const a = ops[i];
            const halts: JjelExpression[] = [];
            const pairs: string[] = [];
            for (let j = i + 1; j < ops.length; j++) {
                const b = ops[j];
                if (b.event !== a.event) continue;
                for (const [slot, wa] of a.writers) {
                    const wb = b.writers.get(slot);
                    if (wb === undefined) continue;
                    halts.push(olAnd([wa, wb]));
                    pairs.push(`${slot} with ${b.name}`);
                }
            }
            if (halts.length === 0) continue;
            const op = x.operations[a.index];
            const haltWhen = olOr(halts);
            x.operations[a.index] = haltWhen.type === 'Literal' && haltWhen.value === true
                ? { name: op.name, pre: op.pre, body: [], triggers: op.triggers, halt: true }
                : { ...op, haltWhen };
            const note = `under Sync halts when it writes ${pairs.join(', ')} in one step: double-assignment (R-SIM-17)`;
            x.comments[op.name] = x.comments[op.name] ? `${x.comments[op.name]}; ${note}` : note;
        }
    }

    // ── A2: unclassified and ambiguous ──────────────────────────────────────

    haltUnless(): JjelExpression[] {
        const out: JjelExpression[] = [];
        for (const info of this.m.model.instances.values()) {
            for (const [viewpoint, dcs] of info.viewpoints) {
                if (dcs.size === 0) continue;
                const classes = [...dcs.values()];
                const f = this.m.flags.get(classes[0].id) ?? { overlapping: false, complete: true };
                const invariants: JjelExpression[] = [];
                let failed: string | null = null;
                for (const dc of classes) {
                    try {
                        invariants.push(this.invariant(info.id, dc));
                    } catch (err) {
                        if (!(err instanceof OlFoldError)) throw err;
                        if (err.kind !== 'run') {
                            this.untranslatable(`${info.name} in ${viewpoint}`, err.message);
                            return out;
                        }
                        failed ??= err.message;
                    }
                }
                if (failed !== null) {
                    out.push(FALSE);
                    this.notes.push(`${info.name} in ${viewpoint}: every fired step halts unclassified, ${failed}`);
                    continue;
                }
                if (f.complete) out.push(olOr(invariants));
                if (!f.overlapping) {
                    for (let i = 0; i < invariants.length; i++) {
                        for (let j = i + 1; j < invariants.length; j++) out.push(not(olAnd([invariants[i], invariants[j]])));
                    }
                }
            }
        }
        return out.filter(x => !(x.type === 'Literal' && x.value === true));
    }

    // ── coherence ───────────────────────────────────────────────────────────

    coherence(c: DcnCompiledCoherence): { readonly specs: OlSpec[]; readonly properties: DcnProperty[] } {
        const specs: OlSpec[] = [];
        const properties: DcnProperty[] = [];
        for (const mon of c.monitors) {
            const where = `coherence ${mon.constraint} on ${this.label(mon.instance)}`;
            const atom = (g: CompiledGuard): OlFormula | null => {
                if (g.defect || g.expr === null) {
                    this.notes.push(`${where}: '${g.source}' gives no verdict, not exported`);
                    return null;
                }
                const ctx = this.context(mon.instance, null);
                try {
                    if (ctx === null) throw new OlFoldError('run', 'the instance has no handle');
                    return { kind: 'atom', expr: this.fold(g.expr, ctx) };
                } catch (err) {
                    if (!(err instanceof OlFoldError)) throw err;
                    this.notes.push(`${where}: '${g.source}': ${err.message}, not exported`);
                    return null;
                }
            };
            if (mon.pointwise !== null) {
                const phi = atom(mon.pointwise);
                if (phi) {
                    specs.push({ kind: 'invar', formula: phi });
                    properties.push({ constraint: mon.constraint, instance: mon.instance, kind: 'pointwise' });
                }
            }
            const p = mon.pattern;
            if (p === null) continue;
            if (p.kind === 'persistence') {
                const cnd = atom(p.condition);
                if (cnd) {
                    specs.push({ kind: 'ltl', formula: dcnPersistence(cnd, p.k) });
                    properties.push({ constraint: mon.constraint, instance: mon.instance, kind: 'persistence' });
                }
            } else {
                const t = atom(p.trigger);
                const r = atom(p.response);
                if (t && r) {
                    specs.push({ kind: 'ltl', formula: dcnResponse(t, r, p.k) });
                    properties.push({ constraint: mon.constraint, instance: mon.instance, kind: 'response' });
                }
            }
        }
        return { specs, properties };
    }

    // ── the program ─────────────────────────────────────────────────────────

    program(options: FromDcnRunOptions): { program: OlProgram; properties: DcnProperty[] } {
        const classes = new Map<string, { features: OlAttribute[]; operations: OlOperation[]; values: OlValue[]; comments: Record<string, string> }>();
        const entity = (instance: string) => {
            let x = classes.get(instance);
            if (!x) classes.set(instance, x = { features: [], operations: [], values: [], comments: {} });
            return x;
        };
        for (const info of this.m.model.instances.values()) {
            const x = entity(info.id);
            for (const attr of this.written.get(info.id) ?? []) {
                const where = `${info.name}.${attr}`;
                const type = this.typeOf(info.id, attr);
                if (type === null) { this.untranslatable(where, 'written, with no finite domain (R-DCN-6)'); continue; }
                const initial = this.compiled.net.initial.attrs.get(info.id)?.get(attr);
                if (!isSimValue(initial)) { this.untranslatable(where, 'no initial value'); continue; }
                const name = smvIdentifier(attr);
                x.features.push({ kind: 'attribute', name, type, isFrozen: false });
                this.slots.set(`${this.objectName(info.id)}.${name}`, { instance: info.id, attr });
                x.values.push({ feature: name, expr: olConstant(initial, v => this.namer.literal(v)) });
            }
        }
        const events: string[] = [];
        // R-OL-10: the redefinitions of each static invocation, in net order; they are no operation of their own.
        const redefinitions = new Map<string, DcnEntry[]>();
        // Under Sync, the monitors and plain invocations of each object with the slots they write (`syncDoubleWrites`).
        const writers = new Map<string, SyncWriter[]>();
        const sync = (instance: string): SyncWriter[] => {
            let list = writers.get(instance);
            if (!list) writers.set(instance, list = []);
            return list;
        };
        for (const t of this.compiled.net.transitions) {
            const s = this.m.redefines.get(t.id);
            const e = this.compiled.entries.get(t.id);
            if (s === undefined || e === undefined) continue;
            const where = `${this.label(e.instance)}.${this.label(e.element)}`;
            if (!this.compiled.entries.has(s)) { this.untranslatable(where, `redefines ${s}, which is no transition of the run`); continue; }
            if (e.inputs.length > 0) { this.untranslatable(where, 'an operation with arguments is outside slice 3b'); continue; }
            let list = redefinitions.get(s);
            if (!list) redefinitions.set(s, list = []);
            list.push(e);
        }
        for (const t of this.compiled.net.transitions) {
            const e = this.compiled.entries.get(t.id);
            if (e === undefined || this.m.redefines.has(t.id)) continue;
            const where = `${this.label(e.instance)}.${this.label(e.element)}`;
            if (e.inputs.length > 0) { this.untranslatable(where, 'an operation with arguments is outside slice 3a'); continue; }
            if (t.triggers.length !== 1) { this.untranslatable(where, `${t.triggers.length} triggers`); continue; }
            const obj = this.objectName(e.instance);
            const used = this.opNames.get(e.instance) ?? new Set<string>();
            this.opNames.set(e.instance, used);
            const base = smvIdentifier(this.label(e.element));
            let name = base;
            for (let i = 2; used.has(name); i++) name = `${base}_${i}`;
            used.add(name);
            this.transitions.set(`${obj}.${name}`, t.id);
            const trigger = t.triggers[0];
            const event = trigger === DCN_TICK_EVENT ? this.namer.elementAs(trigger, 'dcn_tick') : this.namer.elementAs(trigger, `call_${obj}_${name}`);
            if (!events.includes(event)) events.push(event);
            this.events.set(event, trigger);
            const x = entity(e.instance);
            const extra = redefinitions.get(t.id);
            if (extra !== undefined) {
                const fused = this.fused([e, ...extra], trigger);
                if (fused === null) continue;
                x.operations.push({ name, ...fused.op, triggers: [event] });
                if (fused.comment !== null) x.comments[name] = fused.comment;
                continue;
            }
            const g = this.guard(e, trigger);
            if (g === null) continue;
            if (g.defect !== null) {
                x.operations.push({ name, pre: FALSE, body: [], triggers: [event] });
                x.comments[name] = `never enabled, guard defect (R-OL-6): ${g.defect}`;
                continue;
            }
            const b = this.body(e, where);
            if (b === null) continue;
            if (b.halt !== null) {
                x.operations.push({ name, pre: g.pre, body: [], triggers: [event], halt: true });
                x.comments[name] = `halts on every firing: ${b.halt}`;
                continue;
            }
            const slots = new Map<string, JjelExpression>();
            for (const a of b.actions) if (a.kind === 'assign') slots.set((a.target as { attribute: string }).attribute, g.pre);
            if (slots.size > 0) sync(e.instance).push({ index: x.operations.length, name, event, writers: slots });
            x.operations.push({ name, pre: g.pre, body: b.actions, triggers: [event] });
        }
        const policy = this.m.policy ?? 'interleave';
        if (policy === 'sync') for (const [instance, ops] of writers) this.syncDoubleWrites(entity(instance), ops);
        const haltUnless = this.haltUnless();
        const coh = options.coherence ? this.coherence(options.coherence) : { specs: [], properties: [] };
        const olClasses: OlClass[] = [];
        const objects: OlObject[] = [];
        for (const [instance, x] of classes) {
            const name = this.objectName(instance);
            olClasses.push({ name: `C_${name}`, features: x.features, operations: x.operations });
            objects.push({ name, class: `C_${name}`, values: x.values, ...(Object.keys(x.comments).length > 0 ? { comments: x.comments } : {}) });
        }
        const modelId = this.snapshot.modelId;
        return {
            program: {
                name: smvIdentifier(elementBaseName(this.snapshot, modelId)),
                stepMode: policy,
                classes: olClasses,
                objects,
                events: events.map(name => ({ name })),
                properties: coh.specs,
                ...(haltUnless.length > 0 ? { haltUnless } : {}),
            },
            properties: coh.properties,
        };
    }
}

const X = (f: OlFormula, j: number): OlFormula => (j === 0 ? f : { kind: 'X', arg: X(f, j - 1) });
const and = (fs: readonly OlFormula[]): OlFormula => fs.reduce((l, r) => ({ kind: 'and', left: l, right: r }));
const notF = (f: OlFormula): OlFormula => ({ kind: 'not', arg: f });
const LIVE: OlFormula = notF({ kind: 'halted' });

/**
 * R-OL-17: «c holds on k+1 consecutive committed configurations». The window
 * σi..σi+k is committed iff σi+k−1 is not halted (the halting step repeats σ,
 * every later state is not a step).
 */
export function dcnPersistence(c: OlFormula, k: number): OlFormula {
    const window = Array.from({ length: k + 1 }, (_, j) => X(c, j));
    return { kind: 'G', arg: notF(and([...window, X(LIVE, Math.max(k - 1, 0))])) };
}

/** R-OL-17: «t at σi and no r on σi..σi+k», over committed configurations as `dcnPersistence`. */
export function dcnResponse(t: OlFormula, r: OlFormula, k: number): OlFormula {
    const nr = notF(r);
    const window = Array.from({ length: k + 1 }, (_, j) => X(nr, j));
    return { kind: 'G', arg: notF(and([t, ...window, X(LIVE, Math.max(k - 1, 0))])) };
}

/** The `OlProgram` of a DCN run in the step mode it declares, with the name table, the notes and the properties in order. */
export function fromDcnRun(m: DcnStepModel, snapshot: SimSnapshot, options: FromDcnRunOptions = {}): FromDcnRunResult {
    const tr = new Translation(m, snapshot);
    const { program, properties } = tr.program(options);
    if (tr.defects.length > 0) return { ok: false, defects: tr.defects };
    return { ok: true, program, table: tr.namer.table(), notes: tr.notes, properties, trace: { slots: tr.slots, transitions: tr.transitions, events: tr.events } };
}

/** The `.smv` of a DCN run: `olToSmv` of its program, the notes after the header. */
export function dcnRunToSmv(m: DcnStepModel, snapshot: SimSnapshot, options: FromDcnRunOptions = {}): DcnRunSmvResult {
    const r = fromDcnRun(m, snapshot, options);
    if (!r.ok) return r;
    const out = olToSmv(r.program);
    if (!out.ok) return out;
    const [header, ...rest] = out.smv.split('\n');
    const notes = r.notes.map(n => `-- ${n.replace(/\s+/g, ' ').trim()}`);
    return {
        ok: true, smv: [header, ...notes, ...rest].join('\n'), names: out.names, table: r.table, notes: r.notes, properties: r.properties, trace: r.trace,
    };
}
