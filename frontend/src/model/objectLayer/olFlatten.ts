/**
 * olFlatten — an `OlProgram` resolved against its frozen structure, the first
 * half of the back end (docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md
 * §3, §4, §10).
 *
 * What it does, per object:
 * - dispatch at translation time (§3.6): the operations of the class and of its
 *   ancestors, by name, along a root-first linearization;
 * - extension as a guarded contribution and `replaces` (R-OL-2): the
 *   enabledness is the guard of the declaring class, or of the nearest class
 *   that replaces it; each extending class adds a contribution gated by its own
 *   guard; a contribution writing a target of an inherited one is a defect;
 * - frozen navigation folded, boolean quantifiers over frozen collections and
 *   `for` actions unrolled (§3.5), so that the residual expressions read only
 *   state, inputs and parameters, as `OlLeaf` nodes;
 * - the write targets of each flattened body: a double `:=` is a defect (front
 *   end A refuses it, §10.2), several `+=` sum, a `+=` beside a `:=` is a
 *   defect (R-OL-4);
 * - under Sync, W6 (R-OL-1): two writers of one target from different objects
 *   are a defect; from one object they give a proof obligation
 *   `INVARSPEC !(en_a & en_b)`, printed by `olToSmv.ts`.
 *
 * Pure. The residual expressions carry `OlLeaf` nodes, which are not in the
 * `JjelExpression` union: they are read only by `olExprToSmv.ts`.
 */

import type { JjelExpression, LambdaExpr } from '../../jjel/types/ast';
import type {
    OlAction, OlAttribute, OlClass, OlDefect, OlFeature, OlFormula, OlInput, OlObject,
    OlOperation, OlParameter, OlProgram, OlReference, OlSpecKind, OlStepMode, OlType,
} from './olTypes';

/** A residual leaf: what an expression still reads after the frozen structure is folded. */
export type OlLeaf =
    | { readonly type: 'OlLeaf'; readonly leaf: 'state'; readonly object: string; readonly attribute: string; readonly valueType: OlType }
    | { readonly type: 'OlLeaf'; readonly leaf: 'input'; readonly name: string; readonly valueType: OlType }
    | { readonly type: 'OlLeaf'; readonly leaf: 'param'; readonly object: string; readonly operation: string; readonly name: string; readonly valueType: OlType }
    /** A frozen object value; `null` is the empty reference. Never printed. */
    | { readonly type: 'OlLeaf'; readonly leaf: 'object'; readonly object: string | null }
    /** A frozen collection of objects. Never printed. */
    | { readonly type: 'OlLeaf'; readonly leaf: 'objects'; readonly objects: readonly string[] };

/** The residual leaf `e` is, or `null`. A type guard would narrow a `JjelExpression` to `never`. */
export function olLeafOf(e: JjelExpression): OlLeaf | null {
    return (e as { type: string }).type === 'OlLeaf' ? (e as unknown as OlLeaf) : null;
}

/** A state variable: one (object, state attribute) pair (§4.2, R-OL-8). */
export interface OlStateVar {
    readonly object: string;
    readonly attribute: string;
    readonly type: OlType;
    /** The resolved initial value; absent, the variable starts unconstrained (R-OL-20, D3a). */
    readonly initial?: JjelExpression;
}

/**
 * The writes of one target in one flattened operation. `values` holds the one
 * right-hand side of a `:=`, or the terms of the `+=` that sum. `guard` is the
 * own guard of the extending contribution, `null` for the base one.
 */
export interface OlWrite {
    readonly object: string;
    readonly attribute: string;
    readonly type: OlType;
    readonly op: ':=' | '+=';
    readonly values: readonly JjelExpression[];
    readonly guard: JjelExpression | null;
}

/** One operation instance (object, operation), flattened (§3.6). */
export interface OlFlatOperation {
    readonly object: string;
    readonly operation: string;
    /** The class whose guard and triggers the instance takes. */
    readonly declaredBy: string;
    /** The resolved guard of that class; `true` when absent. */
    readonly pre: JjelExpression;
    readonly triggers: readonly string[];
    readonly params: readonly OlParameter[];
    /** One entry per target, in the order of their first write. */
    readonly writes: readonly OlWrite[];
    /** A1: the resolved `haltWhen` of the class the instance takes its guard from. */
    readonly haltWhen?: JjelExpression;
}

/** R-OL-1: two operations of one object writing one target under Sync. */
export interface OlObligation {
    readonly object: string;
    readonly first: string;
    readonly second: string;
    /** The shared target, `object.attribute`. */
    readonly target: string;
}

export interface OlFlatSpec {
    readonly kind: OlSpecKind;
    readonly formula: OlFormula;
}

export interface OlFlatProgram {
    readonly name: string;
    readonly stepMode: OlStepMode;
    readonly stateVars: readonly OlStateVar[];
    readonly inputs: readonly OlInput[];
    readonly events: readonly string[];
    readonly operations: readonly OlFlatOperation[];
    readonly obligations: readonly OlObligation[];
    /** Formulas whose atoms are resolved. */
    readonly properties: readonly OlFlatSpec[];
    /** A2: the resolved `haltUnless` predicates, absent when the program has none. */
    readonly haltUnless?: readonly JjelExpression[];
    /** R-OL-21: the resolved `terminatedWhen`, absent when the program has none. */
    readonly terminatedWhen?: JjelExpression;
}

export type OlFlattenResult =
    | { readonly ok: true; readonly program: OlFlatProgram }
    | { readonly ok: false; readonly defects: readonly OlDefect[] };

class FlattenDefect extends Error {
    constructor(readonly code: string, message: string) {
        super(message);
        this.name = 'FlattenDefect';
    }
}

const IDENTIFIER = /^[A-Za-z][A-Za-z0-9_]*$/;

const TRUE: JjelExpression = { type: 'Literal', value: true, dataType: 'EBoolean' };
const FALSE: JjelExpression = { type: 'Literal', value: false, dataType: 'EBoolean' };

const asExpr = (l: OlLeaf): JjelExpression => l as unknown as JjelExpression;
const bool = (v: boolean): JjelExpression => (v ? TRUE : FALSE);
const isBool = (e: JjelExpression, v: boolean): boolean => e.type === 'Literal' && e.value === v;

export function olAnd(items: readonly JjelExpression[]): JjelExpression {
    const kept = items.filter(x => !isBool(x, true));
    if (kept.some(x => isBool(x, false))) return FALSE;
    if (kept.length === 0) return TRUE;
    return kept.reduce((l, r) => ({ type: 'Binary', operator: 'and', left: l, right: r }));
}

export function olOr(items: readonly JjelExpression[]): JjelExpression {
    const kept = items.filter(x => !isBool(x, false));
    if (kept.some(x => isBool(x, true))) return TRUE;
    if (kept.length === 0) return FALSE;
    return kept.reduce((l, r) => ({ type: 'Binary', operator: 'or', left: l, right: r }));
}

function olNot(x: JjelExpression): JjelExpression {
    if (x.type === 'Literal' && typeof x.value === 'boolean') return bool(!x.value);
    return { type: 'Unary', operator: 'not', operand: x };
}

/** The world the resolver reads: the classes, the objects, their linearizations. */
interface World {
    readonly program: OlProgram;
    readonly classes: ReadonlyMap<string, OlClass>;
    readonly objects: ReadonlyMap<string, OlObject>;
    readonly lin: ReadonlyMap<string, readonly string[]>;
    readonly features: ReadonlyMap<string, ReadonlyMap<string, OlFeature>>;
    readonly inputs: ReadonlyMap<string, OlInput>;
}

/** What an expression may name. */
interface Env {
    readonly self: string | null;
    readonly vars: ReadonlyMap<string, string>;
    readonly params: ReadonlyMap<string, OlParameter>;
    readonly operation: string | null;
    /** Properties name objects directly. */
    readonly objectsByName: boolean;
}

function featureOf(w: World, object: string, name: string): OlFeature | undefined {
    const o = w.objects.get(object);
    return o ? w.features.get(o.class)?.get(name) : undefined;
}

function valueOf(w: World, object: string, feature: string) {
    return w.objects.get(object)?.values?.find(v => v.feature === feature);
}

/** The value of frozen reference `r` on `object`: one object or null, or a collection. */
function referenceValue(w: World, object: string, r: OlReference): OlLeaf {
    const objects = valueOf(w, object, r.name)?.objects ?? [];
    if (r.upper === 1) return { type: 'OlLeaf', leaf: 'object', object: objects[0] ?? null };
    return { type: 'OlLeaf', leaf: 'objects', objects };
}

function frozenAttributeValue(w: World, object: string, a: OlAttribute): JjelExpression {
    const v = valueOf(w, object, a.name)?.expr ?? a.defaultValue;
    if (!v) throw new FlattenDefect('no-value', `${object}.${a.name} is frozen and has no value`);
    return v;
}

function objectsOf(x: JjelExpression, what: string): readonly string[] {
    const l = olLeafOf(x);
    if (l?.leaf === 'objects') return l.objects;
    if (l?.leaf === 'object') return l.object === null ? [] : [l.object];
    throw new FlattenDefect('not-frozen-collection', `${what} ranges over something that is not a frozen collection (§3.5)`);
}

function isObjectValue(x: JjelExpression): boolean {
    return olLeafOf(x)?.leaf === 'object' || (x.type === 'Literal' && x.value === null);
}

function objectName(x: JjelExpression): string | null {
    const l = olLeafOf(x);
    return l?.leaf === 'object' ? l.object : null;
}

/** `e` with `self`, bound variables, frozen references and frozen attributes folded away. */
function resolve(w: World, env: Env, e: JjelExpression): JjelExpression {
    if (olLeafOf(e)) return e;
    switch (e.type) {
        case 'Literal':
            return e;
        case 'Identifier': {
            if (e.name === 'self' && env.self !== null) return asExpr({ type: 'OlLeaf', leaf: 'object', object: env.self });
            const bound = env.vars.get(e.name);
            if (bound !== undefined) return asExpr({ type: 'OlLeaf', leaf: 'object', object: bound });
            const p = env.params.get(e.name);
            if (p && env.self !== null && env.operation !== null) {
                return asExpr({ type: 'OlLeaf', leaf: 'param', object: env.self, operation: env.operation, name: p.name, valueType: p.type });
            }
            if (env.objectsByName && w.objects.has(e.name)) return asExpr({ type: 'OlLeaf', leaf: 'object', object: e.name });
            throw new FlattenDefect('unknown-name', `'${e.name}' names nothing here`);
        }
        case 'MemberAccess': {
            if (e.object.type === 'Identifier' && e.object.name === 'input' && !env.vars.has('input') && !env.params.has('input')) {
                if (env.objectsByName) throw new FlattenDefect('input-in-property', `input.${e.property}: a property reads state only`);
                const i = w.inputs.get(e.property);
                if (!i) throw new FlattenDefect('unknown-input', `input.${e.property} is not an input of the program`);
                return asExpr({ type: 'OlLeaf', leaf: 'input', name: i.name, valueType: i.type });
            }
            const r = resolve(w, env, e.object);
            const rl = olLeafOf(r);
            if (rl?.leaf === 'object') {
                if (rl.object === null) throw new FlattenDefect('null-navigation', `.${e.property} on an empty reference`);
                const f = featureOf(w, rl.object, e.property);
                if (!f) throw new FlattenDefect('unknown-feature', `${rl.object} has no feature '${e.property}'`);
                if (f.kind === 'reference') return asExpr(referenceValue(w, rl.object, f));
                if (!f.isFrozen) throw new FlattenDefect('state-read', `${rl.object}.${e.property} is a state attribute: read it as .[${e.property}]`);
                return resolve(w, env, frozenAttributeValue(w, rl.object, f));
            }
            if (rl) throw new FlattenDefect('not-an-object', `.${e.property} on a collection`);
            return { ...e, object: r };
        }
        case 'StateAccess': {
            const r = resolve(w, env, e.object);
            const o = objectName(r);
            if (o === null) throw new FlattenDefect('null-navigation', `.[${e.attribute}] needs an object reached through frozen references`);
            const f = featureOf(w, o, e.attribute);
            if (!f || f.kind !== 'attribute' || f.isFrozen) {
                throw new FlattenDefect('not-state', `${o}.[${e.attribute}] is not a state attribute`);
            }
            return asExpr({ type: 'OlLeaf', leaf: 'state', object: o, attribute: f.name, valueType: f.type });
        }
        case 'Binary': {
            const l = resolve(w, env, e.left);
            const r = resolve(w, env, e.right);
            if ((e.operator === '==' || e.operator === '!=') && (isObjectValue(l) || isObjectValue(r))) {
                if (!isObjectValue(l) || !isObjectValue(r)) throw new FlattenDefect('identity', `'${e.operator}' compares an object with a value`);
                const same = (objectName(l) ?? null) === (objectName(r) ?? null);
                return bool(e.operator === '==' ? same : !same);
            }
            if (e.operator === 'and') return olAnd([l, r]);
            if (e.operator === 'or') return olOr([l, r]);
            return { ...e, left: l, right: r };
        }
        case 'Unary': {
            const x = resolve(w, env, e.operand);
            return e.operator === 'not' ? olNot(x) : { ...e, operand: x };
        }
        case 'IfThenElse': {
            if (!e.elseBranch) throw new FlattenDefect('if-without-else', '`if … then` needs an `else` here');
            const c = resolve(w, env, e.condition);
            // A frozen condition picks its branch before the other one is read: the other may navigate an empty reference.
            if (c.type === 'Literal' && typeof c.value === 'boolean') return resolve(w, env, c.value ? e.thenBranch : e.elseBranch);
            return { ...e, condition: c, thenBranch: resolve(w, env, e.thenBranch), elseBranch: resolve(w, env, e.elseBranch) };
        }
        case 'Implies': {
            const l = resolve(w, env, e.left);
            if (isBool(l, false)) return TRUE;
            const r = resolve(w, env, e.right);
            return isBool(l, true) ? r : { ...e, left: l, right: r };
        }
        case 'MethodCall': {
            if (e.method === 'all' || e.method === 'any' || e.method === 'none') {
                const lam = e.args[0];
                if (e.args.length !== 1 || lam.type !== 'Lambda' || lam.params.length !== 1) {
                    throw new FlattenDefect('quantifier', `.${e.method}(…) needs one lambda of one parameter`);
                }
                const items = objectsOf(resolve(w, env, e.object), `.${e.method}(…)`);
                const terms = items.map(o => resolve(w, bindVar(env, (lam as LambdaExpr).params[0], o), lam.body));
                if (e.method === 'all') return olAnd(terms);
                if (e.method === 'any') return olOr(terms);
                return olAnd(terms.map(olNot));
            }
            return { ...e, object: resolve(w, env, e.object), args: e.args.map(a => resolve(w, env, a)) };
        }
        case 'Exists': {
            const items = objectsOf(resolve(w, env, e.collection), 'exists');
            return olOr(items.map(o => resolve(w, bindVar(env, e.variable, o), e.predicate)));
        }
        case 'ForAll':
            throw new FlattenDefect('set-comprehension', 'JjEL `forall` is a set comprehension; quantify with `.all(x => …)`');
        case 'FunctionCall':
            if (e.name === 'bits' || e.name === 'sbits') return e;
            throw new FlattenDefect('unsupported', `${e.name}(…) is not in the kernel`);
        default:
            throw new FlattenDefect('unsupported', `${e.type} is not in the kernel`);
    }
}

function bindVar(env: Env, name: string, object: string): Env {
    const vars = new Map(env.vars);
    vars.set(name, object);
    return { ...env, vars };
}

/** Root-first linearization: the superclasses' in order, each class once, then the class. */
function linearize(classes: ReadonlyMap<string, OlClass>, name: string, stack: readonly string[] = []): string[] {
    if (stack.includes(name)) throw new FlattenDefect('inheritance-cycle', `inheritance cycle through ${[...stack, name].join(' -> ')}`);
    const c = classes.get(name);
    if (!c) throw new FlattenDefect('unknown-class', `class '${name}' is not declared`);
    const out: string[] = [];
    for (const s of c.supers ?? []) {
        for (const x of linearize(classes, s, [...stack, name])) if (!out.includes(x)) out.push(x);
    }
    out.push(name);
    return out;
}

/** One contribution's targets: key `object.attribute`. */
interface Contribution {
    readonly className: string;
    readonly guard: JjelExpression | null;
    readonly writes: Map<string, { object: string; attribute: string; type: OlType; op: ':=' | '+='; values: JjelExpression[] }>;
}

function collectWrites(w: World, env: Env, actions: readonly OlAction[], into: Contribution['writes'], where: string): void {
    for (const a of actions) {
        if (a.kind === 'forEach') {
            const items = objectsOf(resolve(w, env, a.collection), `for ${a.variable}`);
            for (const o of items) collectWrites(w, bindVar(env, a.variable, o), a.body, into, where);
            continue;
        }
        if (a.target.type !== 'StateAccess') throw new FlattenDefect('bad-target', `${where}: a target is a state access x.[a]`);
        const t = olLeafOf(resolve(w, env, a.target));
        if (t?.leaf !== 'state') throw new FlattenDefect('bad-target', `${where}: the target is not a state attribute`);
        const key = `${t.object}.${t.attribute}`;
        const value = resolve(w, env, a.value);
        const prev = into.get(key);
        if (!prev) {
            into.set(key, { object: t.object, attribute: t.attribute, type: t.valueType, op: a.op, values: [value] });
        } else if (prev.op === '+=' && a.op === '+=') {
            prev.values.push(value);
        } else if (prev.op === ':=' && a.op === ':=') {
            throw new FlattenDefect('double-assign', `${where}: ${key} is assigned twice (§3.4, §10.2)`);
        } else {
            throw new FlattenDefect('mixed-assign', `${where}: ${key} has a += beside a := (R-OL-4)`);
        }
    }
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((x, i) => x === b[i]);
}

function flattenOperation(w: World, object: string, name: string, declarers: readonly { cls: string; op: OlOperation }[]): OlFlatOperation {
    let base = 0;
    declarers.forEach((d, i) => { if (d.op.replaces) base = i; });
    const chain = declarers.slice(base);
    const head = chain[0];
    const triggers = head.op.triggers ?? [];
    const params = head.op.params ?? [];
    const env: Env = {
        self: object,
        vars: new Map(),
        params: new Map(params.map(p => [p.name, p])),
        operation: name,
        objectsByName: false,
    };
    const pre = head.op.pre ? resolve(w, env, head.op.pre) : TRUE;
    const contributions: Contribution[] = [];
    for (const [i, d] of chain.entries()) {
        const where = `${object}.${name} (contribution of ${d.cls})`;
        if (i > 0) {
            if ((d.op.triggers?.length ?? 0) > 0 && !sameList(d.op.triggers ?? [], triggers)) {
                throw new FlattenDefect('extension-triggers', `${where}: an extension cannot change the triggers; write replaces`);
            }
            if ((d.op.params?.length ?? 0) > 0) throw new FlattenDefect('extension-params', `${where}: an extension cannot declare parameters`);
        }
        const c: Contribution = { className: d.cls, guard: i > 0 && d.op.pre ? resolve(w, env, d.op.pre) : null, writes: new Map() };
        collectWrites(w, env, d.op.body, c.writes, where);
        for (const key of c.writes.keys()) {
            const owner = contributions.find(p => p.writes.has(key));
            if (owner) throw new FlattenDefect('inherited-target', `${where}: ${key} is written by the inherited contribution of ${owner.className}; write replaces (R-OL-2)`);
        }
        contributions.push(c);
    }
    const writes: OlWrite[] = [];
    for (const c of contributions) {
        for (const x of c.writes.values()) writes.push({ ...x, guard: c.guard });
    }
    const haltWhen = head.op.haltWhen ? { haltWhen: resolve(w, env, head.op.haltWhen) } : {};
    return { object, operation: name, declaredBy: head.cls, pre, triggers, params, writes, ...haltWhen };
}

function checkName(kind: string, name: string, defects: OlDefect[]): void {
    if (!IDENTIFIER.test(name)) defects.push({ code: 'bad-name', message: `${kind} '${name}' is not an identifier [A-Za-z][A-Za-z0-9_]*` });
}

function checkDistinct(kind: string, names: readonly string[], defects: OlDefect[]): void {
    const seen = new Set<string>();
    for (const n of names) {
        if (seen.has(n)) defects.push({ code: 'duplicate', message: `${kind} '${n}' is declared twice` });
        seen.add(n);
    }
}

function guard<T>(defects: OlDefect[], f: () => T): T | undefined {
    try {
        return f();
    } catch (err) {
        if (err instanceof FlattenDefect) {
            defects.push({ code: err.code, message: err.message });
            return undefined;
        }
        throw err;
    }
}

function resolveFormula(w: World, f: OlFormula): OlFormula {
    const env: Env = { self: null, vars: new Map(), params: new Map(), operation: null, objectsByName: true };
    switch (f.kind) {
        case 'atom': return { kind: 'atom', expr: resolve(w, env, f.expr) };
        case 'halted': return f;
        case 'and': case 'or': case 'implies': case 'U':
            return { kind: f.kind, left: resolveFormula(w, f.left), right: resolveFormula(w, f.right) };
        default:
            return { kind: f.kind, arg: resolveFormula(w, f.arg) };
    }
}

/** The program flattened, or every defect found. */
export function olFlatten(program: OlProgram): OlFlattenResult {
    const defects: OlDefect[] = [];
    const stepMode: OlStepMode = program.stepMode ?? 'interleave';
    const events = (program.events ?? []).map(e => e.name);
    const inputsList = program.inputs ?? [];

    checkName('program', program.name, defects);
    checkDistinct('class', program.classes.map(c => c.name), defects);
    checkDistinct('object', program.objects.map(o => o.name), defects);
    checkDistinct('event', events, defects);
    checkDistinct('input', inputsList.map(i => i.name), defects);
    for (const c of program.classes) checkName('class', c.name, defects);
    for (const o of program.objects) checkName('object', o.name, defects);
    for (const e of events) checkName('event', e, defects);
    for (const i of inputsList) checkName('input', i.name, defects);

    const classes = new Map(program.classes.map(c => [c.name, c]));
    const lin = new Map<string, readonly string[]>();
    const features = new Map<string, Map<string, OlFeature>>();
    for (const c of program.classes) {
        const l = guard(defects, () => linearize(classes, c.name));
        if (!l) continue;
        lin.set(c.name, l);
        const fs = new Map<string, OlFeature>();
        for (const k of l) {
            for (const f of classes.get(k)?.features ?? []) {
                if (fs.has(f.name)) defects.push({ code: 'duplicate', message: `class ${c.name}: feature '${f.name}' is declared twice along its ancestors` });
                fs.set(f.name, f);
            }
        }
        features.set(c.name, fs);
    }
    for (const c of program.classes) {
        for (const f of c.features ?? []) {
            checkName('feature', f.name, defects);
            if (f.kind === 'reference' && !classes.has(f.target)) defects.push({ code: 'unknown-class', message: `${c.name}.${f.name}: target class '${f.target}' is not declared` });
            if (f.kind === 'attribute' && f.type.kind === 'enum') for (const lit of f.type.literals) checkName('literal', lit, defects);
        }
        for (const op of c.operations ?? []) {
            checkName('operation', op.name, defects);
            for (const t of op.triggers ?? []) if (!events.includes(t)) defects.push({ code: 'unknown-event', message: `${c.name}.${op.name}: trigger '${t}' is not an event of the program` });
            for (const p of op.params ?? []) checkName('parameter', p.name, defects);
        }
    }

    const w: World = {
        program,
        classes,
        objects: new Map(program.objects.map(o => [o.name, o])),
        lin,
        features,
        inputs: new Map(inputsList.map(i => [i.name, i])),
    };

    // Objects: class, values, multiplicities, initial state.
    const stateVars: OlStateVar[] = [];
    const conforms = (object: string, cls: string): boolean => {
        const o = w.objects.get(object);
        return !!o && (lin.get(o.class)?.includes(cls) ?? false);
    };
    for (const o of program.objects) {
        const c = classes.get(o.class);
        if (!c) { defects.push({ code: 'unknown-class', message: `object ${o.name}: class '${o.class}' is not declared` }); continue; }
        if (c.isAbstract) defects.push({ code: 'abstract-object', message: `object ${o.name}: class ${c.name} is abstract` });
        const fs = features.get(o.class);
        if (!fs) continue;
        for (const v of o.values ?? []) {
            const f = fs.get(v.feature);
            if (!f) { defects.push({ code: 'unknown-feature', message: `object ${o.name}: no feature '${v.feature}'` }); continue; }
            if (f.kind === 'reference') {
                for (const t of v.objects ?? []) {
                    if (!conforms(t, f.target)) defects.push({ code: 'bad-reference-value', message: `${o.name}.${f.name}: '${t}' is not an object of ${f.target}` });
                }
            } else if (v.objects) {
                defects.push({ code: 'bad-value', message: `${o.name}.${f.name} is an attribute, not a reference` });
            }
        }
        for (const f of fs.values()) {
            if (f.kind === 'reference') {
                const n = valueOf(w, o.name, f.name)?.objects?.length ?? 0;
                if (n < f.lower || (f.upper >= 0 && n > f.upper)) {
                    defects.push({ code: 'multiplicity', message: `${o.name}.${f.name}: ${n} values outside ${f.lower}..${f.upper < 0 ? '*' : f.upper}` });
                }
            } else if (!f.isFrozen) {
                const init = valueOf(w, o.name, f.name)?.expr ?? f.defaultValue;
                // R-OL-20: no initial value, an unconstrained variable.
                if (!init) { stateVars.push({ object: o.name, attribute: f.name, type: f.type }); continue; }
                const env: Env = { self: o.name, vars: new Map(), params: new Map(), operation: null, objectsByName: false };
                const r = guard(defects, () => resolve(w, env, init));
                if (r) stateVars.push({ object: o.name, attribute: f.name, type: f.type, initial: r });
            }
        }
    }

    // Dispatch, per object, per operation name.
    const operations: OlFlatOperation[] = [];
    for (const o of program.objects) {
        const l = lin.get(o.class);
        if (!l) continue;
        const names: string[] = [];
        const declarers = new Map<string, { cls: string; op: OlOperation }[]>();
        for (const k of l) {
            for (const op of classes.get(k)?.operations ?? []) {
                if (!declarers.has(op.name)) { declarers.set(op.name, []); names.push(op.name); }
                declarers.get(op.name)!.push({ cls: k, op });
            }
        }
        for (const n of names) {
            const flat = guard(defects, () => flattenOperation(w, o.name, n, declarers.get(n)!));
            if (flat) operations.push(flat);
        }
    }

    // W6 under Sync (R-OL-1).
    const obligations: OlObligation[] = [];
    if (stepMode === 'sync') {
        const writers = new Map<string, OlFlatOperation[]>();
        for (const op of operations) {
            for (const x of op.writes) {
                const key = `${x.object}.${x.attribute}`;
                if (!writers.has(key)) writers.set(key, []);
                writers.get(key)!.push(op);
            }
        }
        for (const [key, ws] of writers) {
            for (let i = 0; i < ws.length; i++) {
                for (let j = i + 1; j < ws.length; j++) {
                    if (ws[i].object !== ws[j].object) {
                        defects.push({ code: 'w6', message: `${key} is written by ${ws[i].object}.${ws[i].operation} and ${ws[j].object}.${ws[j].operation} (W6, R-OL-1)` });
                    } else if (!obligations.some(b => b.object === ws[i].object && b.first === ws[i].operation && b.second === ws[j].operation)) {
                        // One obligation per pair of operations, whatever the number of targets they share.
                        obligations.push({ object: ws[i].object, first: ws[i].operation, second: ws[j].operation, target: key });
                    }
                }
            }
        }
    }

    const properties: OlFlatSpec[] = [];
    for (const s of program.properties ?? []) {
        const f = guard(defects, () => resolveFormula(w, s.formula));
        if (f) properties.push({ kind: s.kind, formula: f });
    }

    const haltUnless: JjelExpression[] = [];
    for (const e of program.haltUnless ?? []) {
        const env: Env = { self: null, vars: new Map(), params: new Map(), operation: null, objectsByName: true };
        const r = guard(defects, () => resolve(w, env, e));
        if (r) haltUnless.push(r);
    }

    // R-OL-21: the termination predicate, over object names like A2.
    let terminatedWhen: JjelExpression | undefined;
    if (program.terminatedWhen) {
        const env: Env = { self: null, vars: new Map(), params: new Map(), operation: null, objectsByName: true };
        terminatedWhen = guard(defects, () => resolve(w, env, program.terminatedWhen!));
    }

    if (defects.length > 0) return { ok: false, defects };
    const a2 = program.haltUnless && program.haltUnless.length > 0 ? { haltUnless } : {};
    const term = terminatedWhen ? { terminatedWhen } : {};
    return { ok: true, program: { name: program.name, stepMode, stateVars, inputs: inputsList, events, operations, obligations, properties, ...a2, ...term } };
}
