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
    /**
     * A state of a product machine (R-DCN-72): its classification of each (object, viewpoint) the machine owns, in
     * the order of `EsmPlanMachine.pairs`; absent on the machine of one pair. `name` is then the parts' state names
     * joined by `+`, `classes` the union of theirs, sorted, and `halting` the reason of the first halting part.
     */
    readonly parts?: readonly EsmPlanStatePart[];
}

/** The classification of one (object, viewpoint) in a state of a product machine (R-DCN-72). */
export interface EsmPlanStatePart {
    readonly object: string;
    readonly viewpoint: string | null;
    /** The state of that pair's own machine: its class names joined by `_`, `none` for the empty set. */
    readonly state: string;
    /** Sorted. */
    readonly classes: readonly string[];
    readonly halting: 'unclassified' | 'ambiguous' | null;
}

/** One (object, viewpoint) a product machine owns (R-DCN-72); `viewpoint` `null` for an object with none (R-DCN-51). */
export interface EsmPlanPair {
    readonly object: string;
    readonly objectId: string;
    readonly viewpoint: string | null;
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
    /**
     * `<object>_<viewpoint>`, or `<object>` for a machine with no viewpoint; for a product machine (R-DCN-72) the
     * names of the machines it merges, joined by `+`.
     */
    readonly name: string;
    /** For a product machine, the first pair's. */
    readonly object: string;
    readonly objectId: string;
    /** `null` for a product machine, whose viewpoints are in `pairs`. */
    readonly viewpoint: string | null;
    /** A product machine's (object, viewpoint) pairs, in plan order (R-DCN-72); absent on the machine of one pair. */
    readonly pairs?: readonly EsmPlanPair[];
    /**
     * The viewpoint's classes in model order, each invariant folded and printed (source vocabulary); for a product
     * machine those of every pair, each named `<machine of the pair>::<class>`.
     */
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

/**
 * `self.<n>` as `self.<names(n)>` everywhere in `x`, reads and assignment targets alike: a part's terms in the names of
 * its product machine (R-DCN-72).
 */
function renameSelf<T>(x: T, names: ReadonlyMap<string, string>): T {
    const go = (v: any): any => {
        if (Array.isArray(v)) return v.map(go);
        if (v === null || typeof v !== 'object') return v;
        const onSelf = v.object?.type === 'Identifier' && v.object.name === 'self';
        if (onSelf && (v.type === 'MemberAccess' || v.type === 'NullSafeMemberAccess') && names.has(v.property)) return { ...v, property: names.get(v.property) };
        if (onSelf && v.type === 'SlotTarget' && names.has(v.attribute)) return { ...v, attribute: names.get(v.attribute) };
        const out: Record<string, unknown> = {};
        for (const [k, w] of Object.entries(v)) out[k] = go(w);
        return out;
    };
    return go(x);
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
    /** The machines each step moves, when more than one (R-DCN-72). */
    const movedSets: MachineDraft[][] = [];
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
        // R-DCN-72: a step that moves several machines is planned on the product of its component. The fold runs in
        // the home machine, or in the first reader of the object's own when no home is decided; the product renames.
        const h: MachineDraft | undefined = home ?? readers.find(m => m.objectId === entry.instance);
        if (h === undefined) {
            defects.push({ code: 'two-machines', entry: entry.id, object, detail: `${label} has no home machine among ${readers.map(m => m.name).join(' and ')}` });
            continue;
        }
        const moved = [...new Set([h, ...readers])];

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
        if (moved.length > 1) movedSets.push(moved);
    }

    const domainOf = (instance: string, feature: string): Domain | null =>
        compiled.net.declared.get(instance)?.get(feature)?.domain ?? null;

    // ── components (R-DCN-72) ─────────────────────────────────────────────────

    // Union-find over the moved sets: the machines some step moves together are one component, planned as one machine.
    const parent = new Map<MachineDraft, MachineDraft>(machines.map(m => [m, m]));
    const find = (m: MachineDraft): MachineDraft => {
        let r = m;
        while (parent.get(r) !== r) r = parent.get(r)!;
        return r;
    };
    for (const set of movedSets) {
        for (const x of set.slice(1)) {
            const ra = find(set[0]), rb = find(x);
            if (ra !== rb) parent.set(rb, ra);
        }
    }
    const componentOf = new Map<MachineDraft, MachineDraft[]>();
    for (const m of machines) {
        const r = find(m);
        const list = componentOf.get(r);
        if (list === undefined) componentOf.set(r, [m]);
        else list.push(m);
    }

    /**
     * The names of a product's slots: a slot keeps the name a part gave it when no other slot of the product is
     * given that name by any part, else it is keyed by its instance, `<instance>_<feature>`, the name of its variable.
     * `null` after a `fold-collision` defect.
     */
    const productNames = (name: string, parts: readonly MachineDraft[]): { owners: Map<string, SlotRef>; renames: Map<MachineDraft, Map<string, string>> } | null => {
        const slots = new Map<string, { slot: SlotRef; proposed: string[] }>();
        const claims = new Map<string, Set<string>>();
        for (const part of parts) {
            for (const [n, slot] of part.owners) {
                const k = key(slot.instance, slot.feature);
                const s = slots.get(k);
                if (s === undefined) slots.set(k, { slot, proposed: [n] });
                else if (!s.proposed.includes(n)) s.proposed.push(n);
                const c = claims.get(n);
                if (c === undefined) claims.set(n, new Set([k]));
                else c.add(k);
            }
        }
        const finalOf = new Map<string, string>();
        const owners = new Map<string, SlotRef>();
        for (const [k, { slot, proposed }] of slots) {
            const kept = proposed.find(n => claims.get(n)!.size === 1);
            const n = kept ?? `${nameOf(slot.instance)}_${slot.feature}`;
            const was = owners.get(n);
            if (was !== undefined || (kept === undefined && [...(claims.get(n) ?? [])].some(x => x !== k))) {
                defects.push({ code: 'fold-collision', machine: name, feature: n,
                    detail: `self.${n} would stand for ${nameOf(slot.instance)}.${slot.feature} and for another slot of the product` });
                return null;
            }
            finalOf.set(k, n);
            owners.set(n, slot);
        }
        const renames = new Map<MachineDraft, Map<string, string>>();
        for (const part of parts) {
            renames.set(part, new Map([...part.owners].map(([n, slot]) => [n, finalOf.get(key(slot.instance, slot.feature))!] as const)));
        }
        return { owners, renames };
    };

    // ── domains, states, transitions ──────────────────────────────────────────

    /** A state of the machine being planned: the plan's, its invariant, the classes of each part (the machine itself when single). */
    interface UnitState {
        readonly plan: EsmPlanState;
        readonly inv: JjelExpression;
        readonly classesOf: ReadonlyMap<MachineDraft, readonly string[]>;
    }

    const out: EsmPlanMachine[] = [];
    const used = new Map<string, { object: string; feature: string }>();
    const events = new Map<string, EsmPlanEvent>();
    for (const m of machines) {
        const parts = componentOf.get(find(m))!;
        if (parts[0] !== m) continue;
        const single = parts.length === 1;
        const name = single ? m.name : parts.map(x => x.name).join('+');

        // A product renames each part's `self.<n>` into its own names; a single machine keeps them.
        let owners: Map<string, SlotRef> = m.owners;
        let renameOf = (_part: MachineDraft, x: any): any => x;
        let broken = parts.some(x => x.broken);
        if (!single) {
            const names = productNames(name, parts);
            if (names === null) {
                broken = true;
                owners = new Map();
            } else {
                owners = names.owners;
                renameOf = (part, x) => renameSelf(x, names.renames.get(part)!);
            }
        }
        const invReads = new Set(parts.flatMap(x => [...x.invReads]));
        const actions = parts.flatMap(part => actionsOf.get(part)!.map(a => ({
            home: part,
            a: single ? a : {
                ...a, contributions: a.contributions.map(c => ({
                    ...c, pre: c.pre === null ? null : renameOf(part, c.pre) as JjelExpression,
                    body: renameOf(part, c.body) as JjelAction[],
                    writes: c.writes.map(f => (renameOf(part, { type: 'SlotTarget', object: SELF, attribute: f }) as { attribute: string }).attribute),
                })),
            },
        })));
        const writtenHere = new Set<string>();
        for (const { a } of actions) for (const c of a.contributions) for (const f of c.writes) writtenHere.add(f);

        // R-DCN-48, and a finite domain for every variable.
        const domains = new Map<JjelPlace, PlaceDomain>();
        let ranged = true;
        for (const [n, { instance, feature }] of owners) {
            const d = domainOf(instance, feature);
            const pd = d !== null ? placeDomain(d) : null;
            if (pd === null) {
                const role = invReads.has(key(instance, feature)) ? 'read by an invariant'
                    : writtenHere.has(n) ? 'written' : 'read by a guard or a body';
                defects.push({ code: d === null ? 'no-range' : 'domain', machine: name, object: nameOf(instance), feature,
                    detail: `${nameOf(instance)}.${feature}, ${role}, has no finite domain${d === null ? ' (R-DCN-48)' : ''}` });
                if (role !== 'written') ranged = false;
                continue;
            }
            domains.set(slotPlace(n), pd);
            used.set(key(instance, feature), { object: instance, feature });
        }

        const translate: Record<string, string> = {};
        for (const [n, { instance, feature }] of [...owners].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
            translate[`self.${n}`] = `model.[${nameOf(instance)}_${feature}]`;
        }

        const states: UnitState[] = [];
        const transitions: EsmPlanTransition[] = [];
        let initial: string | null = null;
        let pruned = 0;
        const classes = parts.flatMap(part => part.classes.filter(c => c.folded !== null).map(c => ({
            name: single ? c.name : `${part.name}::${c.name}`, invariant: printJjel(renameOf(part, c.folded!)),
        })));
        const done = () => out.push({
            name, object: m.object, objectId: m.objectId, viewpoint: single ? m.viewpoint : null,
            ...(single ? {} : { pairs: parts.map(x => ({ object: x.object, objectId: x.objectId, viewpoint: x.viewpoint })) }),
            classes, states: states.map(x => x.plan), initial, transitions, pruned, translate,
        });
        if (broken || !ranged) { done(); continue; }

        // Each part's classifications (R-DCN-47) and the one of σ0, by the nucleus's accessor.
        const partStates = new Map<MachineDraft, Array<{ plan: EsmPlanState; inv: JjelExpression }>>();
        const partInitial = new Map<MachineDraft, string | null>();
        for (const part of parts) {
            const folded = part.classes.map(c => ({ name: c.name, invariant: renameOf(part, c.folded!) as JjelExpression }));
            const space = classificationSpace({ classes: folded, domains, overlapping: part.overlapping, complete: part.complete });
            if (space.kind === 'defect') {
                defects.push({ code: 'space', machine: name, detail: `the classifications${single ? '' : ` of ${part.name}`}: ${space.reason}: ${space.detail}` });
                broken = true;
                break;
            }
            const invOf = (cs: readonly string[]): JjelExpression => conj(folded.map(c => (cs.includes(c.name) ? c.invariant : not(c.invariant))));
            const list = space.classifications.map(c => ({
                plan: { name: c.classes.length > 0 ? c.classes.join('_') : 'none', classes: [...c.classes], halting: c.kind === 'classified' ? null : c.kind } as EsmPlanState,
                inv: invOf(c.classes),
            }));
            partStates.set(part, list);
            try {
                const handle = binding.handles.get(part.objectId)!;
                const vp = part.viewpoint;
                const holding = vp === null ? [] : part.classes.filter(c => binding.classification.isIn(handle, vp, c.name)).map(c => c.name).sort();
                const s = list.find(x => x.plan.classes.length === holding.length && x.plan.classes.every((n, i) => n === holding[i]));
                if (s === undefined) defects.push({ code: 'initial', machine: name, detail: `σ0 is classified {${holding.join(', ')}}${single ? '' : ` in ${part.name}`}, which is no state` });
                partInitial.set(part, s?.plan.name ?? null);
            } catch (e) {
                defects.push({ code: 'initial', machine: name, detail: `σ0 cannot be classified: ${message(e)}` });
                partInitial.set(part, null);
            }
        }
        if (broken) { done(); continue; }

        if (single) {
            for (const s of partStates.get(m)!) states.push({ ...s, classesOf: new Map([[m, s.plan.classes]]) });
            initial = partInitial.get(m) ?? null;
        } else {
            // The jointly satisfiable tuples of the parts' classifications, in part order (R-DCN-72).
            let tuples: Array<Array<{ plan: EsmPlanState; inv: JjelExpression }>> = [[]];
            for (const part of parts) tuples = tuples.flatMap(t => partStates.get(part)!.map(s => [...t, s]));
            for (const t of tuples) {
                const inv = conj(t.map(s => s.inv));
                const sat = classificationSpace({ classes: [{ name: 'G', invariant: inv }], domains, overlapping: false, complete: false });
                if (sat.kind === 'defect') {
                    defects.push({ code: 'space', machine: name, detail: `the tuple ${t.map(s => s.plan.name).join('+')}: ${sat.reason}: ${sat.detail}` });
                    continue;
                }
                if (!sat.classifications.some(c => c.classes.length === 1)) continue;
                const halting = t.find(s => s.plan.halting !== null)?.plan.halting ?? null;
                states.push({
                    plan: {
                        name: t.map(s => s.plan.name).join('+'), classes: [...new Set(t.flatMap(s => s.plan.classes))].sort(), halting,
                        parts: t.map((s, i) => ({ object: parts[i].object, viewpoint: parts[i].viewpoint, state: s.plan.name, classes: s.plan.classes, halting: s.plan.halting })),
                    },
                    inv,
                    classesOf: new Map(t.map((s, i) => [parts[i], s.plan.classes] as const)),
                });
            }
            const want = parts.map(x => partInitial.get(x));
            if (want.every(x => x !== null && x !== undefined)) {
                const n = want.join('+');
                if (states.some(x => x.plan.name === n)) initial = n;
                else defects.push({ code: 'initial', machine: name, detail: `σ0 is the tuple ${n}, which is no satisfiable state` });
            }
        }

        for (const from of states) {
            if (from.plan.halting !== null) continue;
            const invFrom = from.inv;
            for (const { home, a } of actions) {
                const fromClasses = from.classesOf.get(home)!;
                // A(C): the contributions present in the from-state; every non-empty subset E of them is a candidate
                // with guard `pre(E) and not pre(A(C) \ E)` and the parallel union of E's bodies (D1, report §1).
                const active = a.contributions.filter(c => c.className === null || fromClasses.includes(c.className));
                if (active.length === 0) continue;
                const pres = active.map(c => (c.pre !== null ? decideClassification(c.pre, home.viewpoint, fromClasses) : null));
                for (let mask = 1; mask < 1 << active.length; mask++) {
                    const inE = (i: number) => (mask & (1 << i)) !== 0;
                    // A contribution with no precondition is enabled whenever present: no E leaves it out.
                    if (pres.some((p, i) => p === null && !inE(i))) continue;
                    const conjuncts: JjelExpression[] = [];
                    pres.forEach((p, i) => { if (p !== null && inE(i)) conjuncts.push(p); });
                    pres.forEach((p, i) => { if (p !== null && !inE(i)) conjuncts.push(not(p)); });
                    let en: JjelExpression | null = conjuncts.length === 0 ? null : conj(conjuncts);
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
                            defects.push({ code: 'space', machine: name, entry: a.entry.id, detail: `${from.plan.name} --${a.element}-->: ${sat.reason}: ${sat.detail}` });
                        } else if (sat.classifications.some(c => c.classes.length === 1)) {
                            defects.push({ code: 'double-assignment', machine: name, entry: a.entry.id,
                                detail: `${home.object}.${a.element} in ${from.plan.name}: ${members.map(c => c.label).join(' and ')} run together and write ${twice.map(f => `self.${f}`).join(', ')} twice (R-DCN-22)` });
                        }
                        continue;
                    }
                    for (const to of states) {
                        let guard: JjelExpression;
                        try {
                            const wp = weakestPrecondition(body, to.inv);
                            guard = en !== null ? and(en, wp) : wp;
                        } catch (e) {
                            defects.push({ code: 'body', machine: name, entry: a.entry.id, detail: `${home.object}.${a.element}: ${message(e)}` });
                            continue;
                        }
                        const sat = classificationSpace({ classes: [{ name: 'G', invariant: and(invFrom, guard) }], domains, overlapping: false, complete: false });
                        if (sat.kind === 'defect') {
                            defects.push({ code: 'space', machine: name, entry: a.entry.id, detail: `${from.plan.name} --${a.element}--> ${to.plan.name}: ${sat.reason}: ${sat.detail}` });
                            continue;
                        }
                        if (!sat.classifications.some(c => c.classes.length === 1)) { pruned++; continue; }
                        transitions.push({
                            from: from.plan.name, to: to.plan.name, event: a.event, entry: a.entry.id, kind: a.entry.kind, element: a.element,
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
