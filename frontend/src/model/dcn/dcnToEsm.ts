/**
 * The planner of `dcn_to_esm` (slice e1, P-2026-11-30-1320; R-DCN-47..51, R-DCN-55..62;
 * docs/discovery/discovery_2026-11-30_dcn_to_esm.md §4-§6).
 *
 * From a DCN model with an object diagram, read as the nucleus reads it
 * (`compileDcn`, `readDcnModel`, `readDcnStep`, `bindDcn` at σ0), a plain-data
 * plan of the extended state machine model the `.jjtl` builds (R-DCN-55). No
 * store write, no throw: what blocks the construction is a defect of the plan.
 *
 * ── Machines ─────────────────────────────────────────────────────────────────
 *
 * One machine per (object, viewpoint), and one single-state machine per object
 * with no viewpoint whose operations are self-loops (R-DCN-51). The states of a
 * viewpoint's machine are its satisfiable classifications (`classificationSpace`,
 * R-DCN-47): the class names sorted, joined by `_`, the empty set `none`; an
 * `unclassified` or `ambiguous` classification is a halting state with that
 * reason and no outgoing transition. The initial state is the classification of
 * σ0, asked of the nucleus's own accessor (`isIn`).
 *
 * ── Transitions ──────────────────────────────────────────────────────────────
 *
 * For a classified state C, an action available in C (an operation or monitor
 * of a class of C; a static operation in every state of its home machine) and
 * every state C', a transition C -> C' with guard `pre and wp(body, inv_C')`,
 * where `inv_C'` is the conjunction, in the viewpoint's class order, of `inv_D`
 * for D in C' and `not inv_D` for D not in C'. A transition whose `inv_C and
 * guard` is unsatisfiable on the domains is pruned (one class `G`, neither
 * overlapping nor complete). The domain overflow is not in the guard: both
 * nuclei halt on the core domain check first (report §4).
 *
 * An invocation is folded with its redefinitions (D1, R-DCN-22; report
 * docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md §1): in C, A(C)
 * is the static operation and the redefinitions whose class is in C; every
 * non-empty E of A(C) gives the guard `pre(E) and not pre(A(C) \ E) and
 * wp(body_E, inv_C')`, body_E the parallel union of E's bodies, stamped with the
 * static entry and event. An E writing a slot twice is tested for
 * satisfiability before `wp` and is a `double-assignment` defect only when it
 * can be enabled. `self.in(V::D)` in a precondition is decided by C when V is
 * the home machine's viewpoint, else replaced by the invariant of D (D5).
 *
 * Guards and effects are in the SOURCE vocabulary (R-DCN-56): `self.battery`,
 * `self.speed := 1`. The `.jjtl` translates each with `translate(term, map)`,
 * `map` being the machine's `translate` record (`'self.battery'` to
 * `'model.[dji_battery]'`). Enumeration values are string literals (R-DCN-60).
 *
 * ── The fold (R-DCN-49) ──────────────────────────────────────────────────────
 *
 * In an invariant, a precondition or a body value, `X.f` with `X` other than
 * `self` is evaluated at σ0 through `bindDcn`, walking only the boolean and
 * arithmetic skeleton (a lambda body is never entered). When `X` is the handle
 * of an instance, `X.f` becomes the place `self.f` of that instance; when the
 * machine's object has a slot `f`, or another instance already gave `f` to the
 * machine, the place is keyed by the instance, `self.<X>_f`, translated to
 * `model.[<X>_f]` (S1, P-2026-12-02-1001). A list (not single-valued) or `null`
 * is a `navigation` defect; one name standing for two slots is `fold-collision`.
 *
 * ── Defects ──────────────────────────────────────────────────────────────────
 *
 * `no-range` (R-DCN-48: a slot read by an invariant, or read by a guard or
 * written, with no finite domain), `two-machines` (R-DCN-50: an action whose
 * writes another machine's invariants read), `navigation`, `fold-collision`,
 * `link-write`, `invariant`, `body`, `arguments`, `redefinition` (no longer
 * raised since S1: a redefinition is folded), `space` (the satisfiability oracle
 * refused, `too-large` included), `initial`, `domain`, `variable-name`,
 * `double-assignment`. Pure: no input is mutated.
 */

import { JjelEvaluator } from '../../jjel/evaluator';
import type { JjelValue } from '../../jjel/evaluator';
import { parseAction, parseExpressionStrict } from '../../jjel/parser';
import type { JjelAction, JjelExpression } from '../../jjel/types/ast';
import { printAction, printJjel, readsOf, renameFree, slotPlace, weakestPrecondition, writesOf } from '../../jjel/transform';
import type { JjelPlace } from '../../jjel/transform';
import { compileDcn } from '../simulation/dcn/dcnCompile';
import type { DcnCompileInput, DcnCompiled, DcnEntry } from '../simulation/dcn/dcnCompile';
import { bindDcn, readDcnModel } from '../simulation/dcn/dcnHandles';
import type { DcnBinding, DcnDynamicClass, DcnModel, DcnModelOptions } from '../simulation/dcn/dcnHandles';
import { readDcnStep } from '../simulation/dcn/dcnStep';
import type { SimSnapshot } from '../simulation/guardContext';
import type { Domain, SimValue } from '../simulation/netTypes';
import { classificationSpace } from './classificationSpace';
import type { PlaceDomain } from './classificationSpace';

/** The event every monitor fires on in the generated model (R-DCN-59). */
export const ESM_TICK_EVENT = 'tick';

export interface DcnToEsmInput {
    readonly compile: DcnCompileInput;
    /** The snapshot `bindDcn` evaluates navigations and classifications in. */
    readonly snapshot: SimSnapshot;
    readonly options?: DcnModelOptions;
}

export interface EsmPlanState {
    /** The class names joined by `_`; `none` for the empty set. */
    readonly name: string;
    /** Sorted. */
    readonly classes: readonly string[];
    /** `null` for a classified state. */
    readonly halting: 'unclassified' | 'ambiguous' | null;
}

export interface EsmPlanTransition {
    readonly from: string;
    readonly to: string;
    /** `tick` for a monitor, `<object>_<operation>` for an operation. */
    readonly event: string;
    /** The DCN entry id (`dcn-...`). */
    readonly entry: string;
    readonly kind: DcnEntry['kind'];
    /** The operation's or monitor's name. */
    readonly element: string;
    /** Source vocabulary, printed by `printJjel`. */
    readonly guard: string;
    /** Source vocabulary, printed by `printAction`, one per action. */
    readonly effect: readonly string[];
}

export interface EsmPlanMachine {
    /** `<object>_<viewpoint>`, or `<object>` for a machine with no viewpoint. */
    readonly name: string;
    readonly object: string;
    readonly objectId: string;
    readonly viewpoint: string | null;
    /** The viewpoint's classes in model order, each invariant folded and printed (source vocabulary). */
    readonly classes: ReadonlyArray<{ readonly name: string; readonly invariant: string }>;
    readonly states: readonly EsmPlanState[];
    /** The state name of σ0's classification; `null` when it could not be computed. */
    readonly initial: string | null;
    readonly transitions: readonly EsmPlanTransition[];
    /** Transitions dropped because `inv_C and guard` is unsatisfiable. */
    readonly pruned: number;
    /** `self.<feature>` to `model.[<object>_<feature>]`, for `translate` (R-DCN-56). */
    readonly translate: Readonly<Record<string, string>>;
}

export interface EsmPlanVariable {
    /** `<object>_<feature>`. */
    readonly name: string;
    readonly object: string;
    readonly feature: string;
    /** `boolean`, `m..n` or `{A, B}`. */
    readonly domain: string;
    /** A JjEL literal: a number, `true`/`false`, or a string literal for an enumeration value. */
    readonly initial: string;
}

export interface EsmPlanEvent {
    readonly name: string;
    readonly kind: 'operation' | 'tick';
}

export type EsmPlanDefectCode =
    | 'no-range' | 'two-machines' | 'navigation' | 'fold-collision' | 'link-write' | 'invariant' | 'body'
    | 'arguments' | 'redefinition' | 'space' | 'initial' | 'domain' | 'variable-name' | 'double-assignment';

export interface EsmPlanDefect {
    readonly code: EsmPlanDefectCode;
    readonly detail: string;
    readonly machine?: string;
    readonly object?: string;
    readonly feature?: string;
    readonly entry?: string;
}

export interface EsmPlan {
    readonly machines: readonly EsmPlanMachine[];
    readonly events: readonly EsmPlanEvent[];
    readonly variables: readonly EsmPlanVariable[];
    readonly defects: readonly EsmPlanDefect[];
}

const EVALUATOR = new JjelEvaluator();

const SELF: JjelExpression = { type: 'Identifier', name: 'self' };
const TRUE: JjelExpression = { type: 'Literal', value: true, dataType: 'EBoolean' };
const and = (left: JjelExpression, right: JjelExpression): JjelExpression => ({ type: 'Binary', operator: 'and', left, right });
const not = (operand: JjelExpression): JjelExpression => ({ type: 'Unary', operator: 'not', operand });
const conj = (xs: readonly JjelExpression[]): JjelExpression => (xs.length === 0 ? TRUE : xs.reduce(and));

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

function domainText(d: Domain): string | null {
    if (d.kind === 'boolean') return 'boolean';
    if (d.kind === 'range') return `${d.min}..${d.max}`;
    if (d.kind === 'enum') return `{${d.literals.join(', ')}}`;
    return null;
}

function placeDomain(d: Domain): PlaceDomain | null {
    if (d.kind === 'boolean') return { kind: 'boolean' };
    if (d.kind === 'range') return { kind: 'range', min: d.min, max: d.max };
    if (d.kind === 'enum') return { kind: 'enum', literals: [...d.literals] };
    return null;
}

function literalText(v: SimValue): string {
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    return JSON.stringify(String(v));
}

/** `X.L` with `X` an enumeration and `L` one of its literals, as the string literal `"L"`, everywhere in `x` (R-DCN-60). */
function enumsToStrings<T>(x: T, enums: ReadonlyMap<string, readonly string[]>): T {
    const go = (v: any): any => {
        if (Array.isArray(v)) return v.map(go);
        if (v === null || typeof v !== 'object') return v;
        if (v.type === 'MemberAccess' && v.object?.type === 'Identifier' && enums.get(v.object.name)?.includes(v.property)) {
            return { type: 'Literal', value: v.property, dataType: 'EString' };
        }
        const out: Record<string, unknown> = {};
        for (const [k, w] of Object.entries(v)) out[k] = go(w);
        return out;
    };
    return go(x);
}

const isBool = (e: JjelExpression): e is JjelExpression & { type: 'Literal'; value: boolean } =>
    e.type === 'Literal' && typeof e.value === 'boolean';
const bool = (value: boolean): JjelExpression => ({ type: 'Literal', value, dataType: 'EBoolean' });

/** `e` with the boolean literals of its `and`/`or`/`not` skeleton folded away; `e` itself when there is none. */
function simplifyBool(e: JjelExpression): JjelExpression {
    if (e.type === 'Unary' && e.operator === 'not') {
        const o = simplifyBool(e.operand);
        if (isBool(o)) return bool(!o.value);
        return o === e.operand ? e : { ...e, operand: o };
    }
    if (e.type === 'Binary' && (e.operator === 'and' || e.operator === 'or')) {
        const l = simplifyBool(e.left), r = simplifyBool(e.right);
        const absorbing = e.operator === 'or';
        for (const [x, y] of [[l, r], [r, l]] as const) {
            if (isBool(x)) return x.value === absorbing ? bool(absorbing) : y;
        }
        return l === e.left && r === e.right ? e : { ...e, left: l, right: r };
    }
    return e;
}

/**
 * `self.in(V::D)` with V the home machine's viewpoint, decided by the from-state's classes (D5); `e` itself when
 * there is none, else the result with its boolean literals folded.
 */
function decideClassification(e: JjelExpression, viewpoint: string | null, classes: readonly string[]): JjelExpression {
    let changed = false;
    const go = (v: any): any => {
        if (Array.isArray(v)) return v.map(go);
        if (v === null || typeof v !== 'object') return v;
        if (v.type === 'ClassificationTest' && v.object?.type === 'Identifier' && v.object.name === 'self' && v.viewpoint === viewpoint) {
            changed = true;
            return bool(classes.includes(v.dynamicClass));
        }
        const out: Record<string, unknown> = {};
        for (const [k, w] of Object.entries(v)) out[k] = go(w);
        return out;
    };
    const out = go(e);
    return changed ? simplifyBool(out) : e;
}

/** The enumerations of the model: name to literal names. */
function enumerationsOf(input: DcnCompileInput): Map<string, string[]> {
    const out = new Map<string, string[]>();
    const literals = input.features?.literals;
    if (literals === undefined) return out;
    for (const id of input.view.objects()) {
        const ls = input.view.referenceTargets(id, literals);
        const name = input.view.nameOf(id);
        if (ls.length === 0 || name === undefined) continue;
        out.set(name, ls.map(l => input.view.nameOf(l)).filter((n): n is string => n !== undefined));
    }
    return out;
}

interface ClassDraft {
    readonly name: string;
    readonly dc: DcnDynamicClass;
    folded: JjelExpression | null;
}

/** What one machine is built from, before its states. */
interface MachineDraft {
    readonly name: string;
    readonly objectId: string;
    readonly object: string;
    readonly viewpoint: string | null;
    /** In viewpoint order. */
    readonly classes: readonly ClassDraft[];
    readonly overlapping: boolean;
    readonly complete: boolean;
    /**
     * The name `n` of `self.<n>`, in this machine's terms, to the slot it stands for: a slot of the machine's
     * object under its feature name, a foreign one under its feature name too unless that name is taken (by a slot
     * of the object, or of another instance), then `<instance>_<feature>`.
     */
    readonly owners: Map<string, SlotRef>;
    /** `<instance>\0<feature>` read by the invariants, after the fold. */
    readonly invReads: Set<string>;
    broken: boolean;
}

/** A slot of σ: an instance id and a feature. */
interface SlotRef {
    readonly instance: string;
    readonly feature: string;
}

/** One contribution to an invocation: the operation itself, or one of its redefinitions (R-DCN-22). */
interface ContributionDraft {
    readonly entry: DcnEntry;
    /** `static`, or the redefining class's name; for a defect's text. */
    readonly label: string;
    /** The home viewpoint's class the from-state must hold; `null` when the contribution is present in every state. */
    readonly className: string | null;
    readonly pre: JjelExpression | null;
    readonly body: JjelAction[];
    /** The features the body writes. */
    readonly writes: readonly string[];
}

/**
 * An action assigned to its home machine, with its folded parts: an operation and its redefinitions, folded as
 * one invocation (D1); a monitor, or an operation with no redefinition, has one contribution.
 */
interface ActionDraft {
    /** The entry of the operation or monitor; a redefinition's transitions carry it too (the oracle's pairing). */
    readonly entry: DcnEntry;
    readonly element: string;
    readonly contributions: readonly ContributionDraft[];
    readonly event: string;
}

const key = (instance: string, feature: string) => `${instance}\u0000${feature}`;

export function planDcnToEsm(input: DcnToEsmInput): EsmPlan {
    const { compile, snapshot } = input;
    const { view } = compile;
    const defects: EsmPlanDefect[] = [];
    const compiled: DcnCompiled = compileDcn(compile);
    const model: DcnModel = readDcnModel(compile, compiled, input.options ?? {});
    const step = readDcnStep(compile, model);
    const sigma0 = compiled.net.initial;
    const binding: DcnBinding = bindDcn(model, sigma0, snapshot);
    const enums = enumerationsOf(compile);
    const idOfHandle = new Map<unknown, string>([...binding.handles].map(([id, h]) => [h, id]));
    const instanceNames = new Set([...model.instances.values()].map(i => i.name));
    const nameOf = (id: string) => model.instances.get(id)?.name ?? id;

    const isSlot = (instance: string, feature: string) =>
        compiled.slots.get(instance)?.has(feature) === true && model.instances.get(instance)?.links.has(feature) !== true;

    // ── the fold ──────────────────────────────────────────────────────────────

    /** The instance `x` denotes at σ0; `null` when it is no navigation to an instance; `undefined` after a defect. */
    const resolve = (x: JjelExpression, self: string, m: MachineDraft): string | null | undefined => {
        const free = new Set<string>();
        renameFree(x, n => { free.add(n); return undefined; });
        if ([...free].some(n => n !== 'self' && n !== 'model' && !instanceNames.has(n))) return null;
        let value: JjelValue;
        try {
            const ctx = snapshot.base.child({ ...binding.named, self: binding.handles.get(self)!, event: null, model: snapshot.model });
            ctx.classification = binding.classification;
            value = EVALUATOR.evaluateWithDiagnostics(x, ctx).value;
        } catch (e) {
            defects.push({ code: 'navigation', machine: m.name, object: nameOf(self), detail: `${printJjel(x)} does not evaluate at σ0: ${message(e)}` });
            return undefined;
        }
        const id = idOfHandle.get(value);
        if (id !== undefined) return id;
        if (Array.isArray(value)) {
            defects.push({ code: 'navigation', machine: m.name, object: nameOf(self), detail: `${printJjel(x)} is not single-valued at σ0 (${value.length} values)` });
            return undefined;
        }
        if (value === null || value === undefined) {
            defects.push({ code: 'navigation', machine: m.name, object: nameOf(self), detail: `${printJjel(x)} is null at σ0` });
            return undefined;
        }
        return null;
    };

    /** Record that `self.<name>` stands for `slot` in `m`; a collision is a defect. */
    const own = (m: MachineDraft, name: string, slot: SlotRef): void => {
        const was = m.owners.get(name);
        if (was !== undefined && (was.instance !== slot.instance || was.feature !== slot.feature)) {
            defects.push({ code: 'fold-collision', machine: m.name, feature: name,
                detail: `self.${name} would stand for ${nameOf(was.instance)}.${was.feature} and for ${nameOf(slot.instance)}.${slot.feature}` });
            m.broken = true;
            return;
        }
        m.owners.set(name, slot);
    };

    /**
     * The name the slot `feature` of `target` takes in `m`, folded from an expression of `self`: the feature itself,
     * unless `self` has a slot of that name or another slot already took it; then `<target>_<feature>`, the name of
     * its variable, so `translate` stays a plain record (`self.ew_color` to `model.[ew_color]`).
     */
    const foldedName = (m: MachineDraft, self: string, target: string, feature: string): string => {
        if (target === self) return feature;
        const was = m.owners.get(feature);
        const taken = isSlot(self, feature) || (was !== undefined && (was.instance !== target || was.feature !== feature));
        return taken ? `${nameOf(target)}_${feature}` : feature;
    };

    const fold = (e: JjelExpression, self: string, m: MachineDraft): JjelExpression => {
        switch (e.type) {
            case 'Binary': return { ...e, left: fold(e.left, self, m), right: fold(e.right, self, m) };
            case 'Unary': return { ...e, operand: fold(e.operand, self, m) };
            case 'Implies': return { ...e, left: fold(e.left, self, m), right: fold(e.right, self, m) };
            case 'IfThenElse': return {
                ...e, condition: fold(e.condition, self, m), thenBranch: fold(e.thenBranch, self, m),
                elseBranch: e.elseBranch === null ? null : fold(e.elseBranch, self, m),
            };
            case 'MemberAccess':
            case 'NullSafeMemberAccess': {
                if (e.object.type === 'Identifier' && e.object.name === 'self') return e;
                const target = resolve(e.object, self, m);
                if (target === undefined) { m.broken = true; return e; }
                if (target === null) return { ...e, object: fold(e.object, self, m) };
                if (!isSlot(target, e.property)) return e;
                const name = foldedName(m, self, target, e.property);
                own(m, name, { instance: target, feature: e.property });
                return { type: 'MemberAccess', object: SELF, property: name };
            }
            default: return e;
        }
    };

    /**
     * The reads of `e` after the fold, each checked: a slot not folded is the
     * machine object's own; a link or an absent feature is a `navigation` defect.
     */
    const checkReads = (e: JjelExpression, self: string, m: MachineDraft, what: string): JjelPlace[] => {
        const places = readsOf(e);
        for (const p of places) {
            if (p.kind !== 'slot') {
                defects.push({ code: 'navigation', machine: m.name, detail: `${what} reads ${p.root}.[${p.attribute}], a state place, not a slot` });
                m.broken = true;
                continue;
            }
            const owner = m.owners.get(p.feature) ?? { instance: self, feature: p.feature };
            if (!isSlot(owner.instance, owner.feature)) {
                defects.push({ code: 'navigation', machine: m.name, object: nameOf(owner.instance), feature: p.feature,
                    detail: `${what} reads self.${p.feature} of ${nameOf(owner.instance)}, which is no slot of σ (a link not folded, or an absent feature)` });
                m.broken = true;
                continue;
            }
            own(m, p.feature, owner);
        }
        return places;
    };

    /** The fold, then the read check; a navigation the fold already reported is not reported again by the check. */
    const foldChecked = (e: JjelExpression, self: string, m: MachineDraft, what: string): { folded: JjelExpression; places: JjelPlace[] } => {
        const before = defects.length;
        const folded = fold(e, self, m);
        return { folded, places: defects.length > before ? [] : checkReads(folded, self, m, what) };
    };

    /**
     * D5: `self.in(V::D)` in `e` (an expression of `instance`), V not `homeViewpoint`, as the invariant of D, before
     * the fold (a classification is a function of σ, R-DCN-47); a test of `homeViewpoint` is kept, the from-state
     * decides it (`decideClassification`). `null` after an `invariant` defect.
     */
    const rewriteClassification = (e: JjelExpression, instance: string, homeViewpoint: string | null, m: MachineDraft, what: string): JjelExpression | null => {
        let bad = false;
        const go = (v: any, seen: ReadonlySet<string>): any => {
            if (Array.isArray(v)) return v.map(x => go(x, seen));
            if (v === null || typeof v !== 'object') return v;
            if (v.type === 'ClassificationTest' && v.object?.type === 'Identifier' && v.object.name === 'self' && v.viewpoint !== homeViewpoint) {
                const k = `${v.viewpoint}::${v.dynamicClass}`;
                const dc = model.instances.get(instance)?.viewpoints.get(v.viewpoint)?.get(v.dynamicClass);
                if (dc === undefined || dc.invariant === null || seen.has(k)) {
                    defects.push({ code: 'invariant', machine: m.name, object: nameOf(instance),
                        detail: `${what} tests self.in(${k}): ${dc === undefined ? 'no such class of the object' : dc.invariant === null ? dc.problem : 'the invariant tests itself'}` });
                    bad = true;
                    return v;
                }
                return go(enumsToStrings(dc.invariant, enums), new Set([...seen, k]));
            }
            const out: Record<string, unknown> = {};
            for (const [k, w] of Object.entries(v)) out[k] = go(w, seen);
            return out;
        };
        const out = go(e, new Set());
        return bad ? null : out;
    };

    // ── the machines and their invariants ─────────────────────────────────────

    const machines: MachineDraft[] = [];
    const machinesOf = new Map<string, MachineDraft[]>();
    for (const info of model.instances.values()) {
        const list: MachineDraft[] = [];
        const vps: Array<readonly [string | null, ReadonlyMap<string, DcnDynamicClass>]> = [...info.viewpoints];
        if (vps.length === 0) vps.push([null, new Map()]);
        for (const [vp, classes] of vps) {
            const first = [...classes.values()][0];
            const flags = first !== undefined ? step.flags.get(first.id) : undefined;
            const m: MachineDraft = {
                name: vp === null ? info.name : `${info.name}_${vp}`, objectId: info.id, object: info.name, viewpoint: vp,
                classes: [...classes.values()].map(dc => ({ name: dc.name, dc, folded: null })),
                // No viewpoint: no class, so the one state `none` is classified (R-DCN-51), not `unclassified`.
                overlapping: flags?.overlapping ?? false, complete: vp === null ? false : flags?.complete ?? true,
                owners: new Map(), invReads: new Set(), broken: false,
            };
            for (const c of m.classes) {
                if (c.dc.invariant === null) {
                    defects.push({ code: 'invariant', machine: m.name, detail: `${vp}::${c.name}: ${c.dc.problem}` });
                    m.broken = true;
                    continue;
                }
                const r = foldChecked(enumsToStrings(c.dc.invariant, enums), info.id, m, `the invariant of ${c.name}`);
                c.folded = r.folded;
                for (const p of r.places) {
                    const owner = p.kind === 'slot' ? m.owners.get(p.feature) : undefined;
                    if (owner !== undefined) m.invReads.add(key(owner.instance, owner.feature));
                }
            }
            list.push(m);
            machines.push(m);
        }
        machinesOf.set(info.id, list);
    }

    // ── the actions, each in its home machine ─────────────────────────────────

    const actionsOf = new Map<MachineDraft, ActionDraft[]>();
    for (const m of machines) actionsOf.set(m, []);
    /** A static operation's entry id to the entries of its redefinitions, in entry order. */
    const redefinitionsOf = new Map<string, DcnEntry[]>();
    for (const [r, s] of step.redefines) {
        const e = compiled.entries.get(r);
        if (e === undefined) continue;
        const list = redefinitionsOf.get(s);
        if (list === undefined) redefinitionsOf.set(s, [e]);
        else list.push(e);
    }
    const vpNameOf = (e: DcnEntry): string | null => (e.viewpoint !== null ? view.nameOf(e.viewpoint) ?? null : null);
    const classNameOf = (e: DcnEntry): string | null => (e.dynamicClass !== null ? view.nameOf(e.dynamicClass) ?? null : null);
    for (const entry of compiled.entries.values()) {
        // A redefinition is folded into the invocation of the operation it redefines (R-DCN-22).
        if (step.redefines.has(entry.id)) continue;
        const object = nameOf(entry.instance);
        const element = view.nameOf(entry.element) ?? entry.element;
        const ownMachines = machinesOf.get(entry.instance) ?? [];
        const label = `${object}.${element}`;
        const members = [entry, ...(redefinitionsOf.get(entry.id) ?? [])];
        const labelOf = (e: DcnEntry) => (e === entry ? label : `${label} of ${classNameOf(e) ?? e.dynamicClass}`);
        const withInputs = members.find(e => e.inputs.length > 0);
        if (withInputs !== undefined) {
            defects.push({ code: 'arguments', entry: withInputs.id, object, detail: `${labelOf(withInputs)} takes arguments, which the planner does not expand` });
            continue;
        }

        // The bodies, parsed, enumeration values as strings; the writes.
        const parsed: Array<{ readonly e: DcnEntry; readonly body: JjelAction[]; readonly writes: JjelPlace[] }> = [];
        const written = new Set<string>();
        let bad = false;
        for (const e of members) {
            const body: JjelAction[] = [];
            for (const text of e.body) {
                const r = parseAction(text, { dcn: true });
                if (!r.action || r.errors.length > 0) {
                    defects.push({ code: 'body', entry: e.id, object, detail: `${labelOf(e)}: '${text}' does not parse: ${r.errors[0]?.message ?? 'no result'}` });
                    bad = true;
                    continue;
                }
                body.push(enumsToStrings(r.action, enums));
            }
            if (bad) break;
            let writes: JjelPlace[];
            try {
                writes = writesOf(body);
            } catch (x) {
                defects.push({ code: 'body', entry: e.id, object, detail: `${labelOf(e)}: ${message(x)}` });
                bad = true;
                break;
            }
            for (const p of writes) {
                if (p.kind !== 'slot') {
                    defects.push({ code: 'body', entry: e.id, object, detail: `${labelOf(e)} writes self.[${p.attribute}], a state place` });
                    bad = true;
                } else if (model.instances.get(entry.instance)?.links.has(p.feature)) {
                    defects.push({ code: 'link-write', entry: e.id, object, feature: p.feature, detail: `${labelOf(e)} writes the link ${p.feature} (R-DCN-49)` });
                    bad = true;
                } else written.add(key(entry.instance, p.feature));
            }
            if (bad) break;
            parsed.push({ e, body, writes });
        }
        if (bad) continue;

        // R-DCN-50: the machines whose invariants read what the invocation writes, any contribution.
        // The home: the viewpoint of a dynamic class's operation, or the one viewpoint of the redefinitions.
        const readers = machines.filter(m => [...m.invReads].some(k => written.has(k)));
        const redefinitionVps = new Set(members.slice(1).map(vpNameOf));
        const homeVp = entry.viewpoint !== null ? vpNameOf(entry) : redefinitionVps.size === 1 ? [...redefinitionVps][0] : null;
        let home: MachineDraft | undefined;
        if (homeVp !== null) home = ownMachines.find(m => m.viewpoint === homeVp);
        else {
            const mine = readers.filter(m => m.objectId === entry.instance);
            home = mine.length === 1 ? mine[0] : mine.length === 0 ? ownMachines[0] : undefined;
        }
        const others = readers.filter(m => m !== home);
        if (home === undefined || others.length > 0) {
            const moved = [...new Set([...(home !== undefined ? [home] : []), ...readers])].map(m => m.name);
            defects.push({ code: 'two-machines', entry: entry.id, object, detail: `${label} moves ${moved.join(' and ')} in one step (R-DCN-50)` });
            continue;
        }
        const h: MachineDraft = home;

        // Each contribution: its class test (kept when the home machine's state decides it, else `self.in`, D5),
        // its precondition and its body values, folded in the home machine.
        const contributions: ContributionDraft[] = [];
        for (const { e, body, writes } of parsed) {
            const vp = vpNameOf(e);
            const cls = classNameOf(e);
            let test: JjelExpression | null = null;
            let className: string | null = null;
            if (cls !== null && vp !== null) {
                if (vp === h.viewpoint) className = cls;
                else test = { type: 'ClassificationTest', object: SELF, viewpoint: vp, dynamicClass: cls } as JjelExpression;
            }
            let source: JjelExpression | null = test;
            if (e.guard.precondition !== null) {
                const r = parseExpressionStrict(e.guard.precondition);
                if (!r.expression || r.errors.length > 0) {
                    defects.push({ code: 'body', entry: e.id, object, detail: `${labelOf(e)}: the precondition does not parse: ${r.errors[0]?.message ?? 'no result'}` });
                    bad = true;
                    break;
                }
                const own = enumsToStrings(r.expression, enums);
                source = test !== null ? and(test, own) : own;
            }
            let pre: JjelExpression | null = null;
            if (source !== null) {
                const rewritten = rewriteClassification(source, entry.instance, h.viewpoint, h, `the precondition of ${labelOf(e)}`);
                if (rewritten === null) { bad = true; break; }
                pre = foldChecked(rewritten, entry.instance, h, `the precondition of ${labelOf(e)}`).folded;
            }
            const folded = body.map(a => ({ ...a, value: foldChecked(a.value, entry.instance, h, `the body of ${labelOf(e)}`).folded }));
            contributions.push({
                entry: e, label: e === entry ? 'static' : cls ?? e.id, className, pre, body: folded,
                writes: writes.flatMap(p => (p.kind === 'slot' ? [p.feature] : [])),
            });
        }
        if (bad) continue;
        for (const { e, writes } of parsed) for (const p of writes) if (p.kind === 'slot') own(h, p.feature, { instance: e.instance, feature: p.feature });
        const event = entry.kind === 'tick' ? ESM_TICK_EVENT : `${object}_${element}`;
        actionsOf.get(h)!.push({ entry, element, contributions, event });
    }

    // ── domains, states, transitions ──────────────────────────────────────────

    const domainOf = (instance: string, feature: string): Domain | null =>
        compiled.net.declared.get(instance)?.get(feature)?.domain ?? null;

    const out: EsmPlanMachine[] = [];
    const used = new Map<string, { object: string; feature: string }>();
    const events = new Map<string, EsmPlanEvent>();
    for (const m of machines) {
        const actions = actionsOf.get(m)!;
        const writtenHere = new Set<string>();
        for (const a of actions) for (const c of a.contributions) for (const f of c.writes) writtenHere.add(f);

        // R-DCN-48, and a finite domain for every variable.
        const domains = new Map<JjelPlace, PlaceDomain>();
        let ranged = true;
        for (const [name, { instance, feature }] of m.owners) {
            const d = domainOf(instance, feature);
            const pd = d !== null ? placeDomain(d) : null;
            if (pd === null) {
                const role = m.invReads.has(key(instance, feature)) ? 'read by an invariant'
                    : writtenHere.has(name) ? 'written' : 'read by a guard or a body';
                defects.push({ code: d === null ? 'no-range' : 'domain', machine: m.name, object: nameOf(instance), feature,
                    detail: `${nameOf(instance)}.${feature}, ${role}, has no finite domain${d === null ? ' (R-DCN-48)' : ''}` });
                if (role !== 'written') ranged = false;
                continue;
            }
            domains.set(slotPlace(name), pd);
            used.set(key(instance, feature), { object: instance, feature });
        }

        const translate: Record<string, string> = {};
        for (const [name, { instance, feature }] of [...m.owners].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
            translate[`self.${name}`] = `model.[${nameOf(instance)}_${feature}]`;
        }

        const states: EsmPlanState[] = [];
        const transitions: EsmPlanTransition[] = [];
        let initial: string | null = null;
        let pruned = 0;
        const classes = m.classes.filter(c => c.folded !== null).map(c => ({ name: c.name, invariant: printJjel(c.folded!) }));
        const done = () => out.push({
            name: m.name, object: m.object, objectId: m.objectId, viewpoint: m.viewpoint, classes, states, initial, transitions, pruned, translate,
        });
        if (m.broken || !ranged) { done(); continue; }

        const invs = m.classes.map(c => ({ name: c.name, invariant: c.folded! }));
        const space = classificationSpace({ classes: invs, domains, overlapping: m.overlapping, complete: m.complete });
        if (space.kind === 'defect') {
            defects.push({ code: 'space', machine: m.name, detail: `the classifications: ${space.reason}: ${space.detail}` });
            done();
            continue;
        }
        for (const c of space.classifications) {
            states.push({ name: c.classes.length > 0 ? c.classes.join('_') : 'none', classes: [...c.classes], halting: c.kind === 'classified' ? null : c.kind });
        }

        // σ0's classification, by the nucleus's accessor.
        try {
            const handle = binding.handles.get(m.objectId)!;
            const vp = m.viewpoint;
            const holding = vp === null ? [] : m.classes.filter(c => binding.classification.isIn(handle, vp, c.name)).map(c => c.name).sort();
            const s = states.find(x => x.classes.length === holding.length && x.classes.every((n, i) => n === holding[i]));
            if (s === undefined) defects.push({ code: 'initial', machine: m.name, detail: `σ0 is classified {${holding.join(', ')}}, which is no state` });
            else initial = s.name;
        } catch (e) {
            defects.push({ code: 'initial', machine: m.name, detail: `σ0 cannot be classified: ${message(e)}` });
        }

        const invOf = (s: EsmPlanState): JjelExpression =>
            conj(m.classes.map(c => (s.classes.includes(c.name) ? c.folded! : not(c.folded!))));
        for (const from of states) {
            if (from.halting !== null) continue;
            const invFrom = invOf(from);
            for (const a of actions) {
                // A(C): the contributions present in the from-state; every non-empty subset E of them is a candidate
                // with guard `pre(E) and not pre(A(C) \ E)` and the parallel union of E's bodies (D1, report §1).
                const active = a.contributions.filter(c => c.className === null || from.classes.includes(c.className));
                if (active.length === 0) continue;
                const pres = active.map(c => (c.pre !== null ? decideClassification(c.pre, m.viewpoint, from.classes) : null));
                for (let mask = 1; mask < 1 << active.length; mask++) {
                    const inE = (i: number) => (mask & (1 << i)) !== 0;
                    // A contribution with no precondition is enabled whenever present: no E leaves it out.
                    if (pres.some((p, i) => p === null && !inE(i))) continue;
                    const parts: JjelExpression[] = [];
                    pres.forEach((p, i) => { if (p !== null && inE(i)) parts.push(p); });
                    pres.forEach((p, i) => { if (p !== null && !inE(i)) parts.push(not(p)); });
                    let en: JjelExpression | null = parts.length === 0 ? null : conj(parts);
                    if (active.length > 1 && en !== null) {
                        en = simplifyBool(en);
                        if (isBool(en)) {
                            if (!en.value) continue;
                            en = null;
                        }
                    }
                    const members = active.filter((_, i) => inE(i));
                    const body = members.flatMap(c => c.body);
                    const seen = new Set<string>();
                    const twice = [...new Set(members.flatMap(c => c.writes).filter(f => seen.has(f) || !seen.add(f)))];
                    if (twice.length > 0) {
                        // `wp` throws on a slot assigned twice: test E first, a defect only when it can be enabled.
                        const sat = classificationSpace({ classes: [{ name: 'G', invariant: en !== null ? and(invFrom, en) : invFrom }], domains, overlapping: false, complete: false });
                        if (sat.kind === 'defect') {
                            defects.push({ code: 'space', machine: m.name, entry: a.entry.id, detail: `${from.name} --${a.element}-->: ${sat.reason}: ${sat.detail}` });
                        } else if (sat.classifications.some(c => c.classes.length === 1)) {
                            defects.push({ code: 'double-assignment', machine: m.name, entry: a.entry.id,
                                detail: `${m.object}.${a.element} in ${from.name}: ${members.map(c => c.label).join(' and ')} run together and write ${twice.map(f => `self.${f}`).join(', ')} twice (R-DCN-22)` });
                        }
                        continue;
                    }
                    for (const to of states) {
                        let guard: JjelExpression;
                        try {
                            const wp = weakestPrecondition(body, invOf(to));
                            guard = en !== null ? and(en, wp) : wp;
                        } catch (e) {
                            defects.push({ code: 'body', machine: m.name, entry: a.entry.id, detail: `${m.object}.${a.element}: ${message(e)}` });
                            continue;
                        }
                        const sat = classificationSpace({ classes: [{ name: 'G', invariant: and(invFrom, guard) }], domains, overlapping: false, complete: false });
                        if (sat.kind === 'defect') {
                            defects.push({ code: 'space', machine: m.name, entry: a.entry.id, detail: `${from.name} --${a.element}--> ${to.name}: ${sat.reason}: ${sat.detail}` });
                            continue;
                        }
                        if (!sat.classifications.some(c => c.classes.length === 1)) { pruned++; continue; }
                        transitions.push({
                            from: from.name, to: to.name, event: a.event, entry: a.entry.id, kind: a.entry.kind, element: a.element,
                            guard: printJjel(guard), effect: body.map(printAction),
                        });
                        if (!events.has(a.event)) events.set(a.event, { name: a.event, kind: a.entry.kind === 'tick' ? 'tick' : 'operation' });
                    }
                }
            }
        }
        done();
    }

    // ── the variables ─────────────────────────────────────────────────────────

    const variables: EsmPlanVariable[] = [];
    const taken = new Map<string, string>();
    for (const [k, { object, feature }] of used) {
        const name = `${nameOf(object)}_${feature}`;
        const was = taken.get(name);
        if (was !== undefined) {
            defects.push({ code: 'variable-name', object: nameOf(object), feature, detail: `${name} names two slots` });
            continue;
        }
        taken.set(name, k);
        const v = sigma0.attrs.get(object)?.get(feature);
        variables.push({ name, object: nameOf(object), feature, domain: domainText(domainOf(object, feature)!)!, initial: v === undefined ? '' : literalText(v) });
    }

    return { machines: out, events: [...events.values()], variables, defects };
}
