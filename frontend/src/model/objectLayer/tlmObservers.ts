/**
 * Refinement observers (lane L5, P-2026-12-05-0302): the verification part of a SyncRTL module, generated from the
 * TLM model it realizes instead of the library's requirement patterns written over cycle-level signals.
 *
 * Shape (reference, shadow, chk): the TLM model is the reference; every state of every TLM object gets a shadow
 * register (`tlm_<object>_<state>`, a monitor) that the cycle-level design drives through the TLM operations'
 * bodies; the checks are the TLM properties over the shadow, plus the refinement obligations that make them transfer.
 *
 * Per cycle, two stages, in the order the template's latency fixes (an output driven by a register shows at cycle t
 * the choice made on the inputs of t - 1, so the design stage comes first):
 *   - design stage: an operation whose name is an output port of the design fires when that output is high; its
 *     guard over the shadow is an obligation `refines_<op>`, and at most one of them fires per cycle
 *     (`refines_one_<class>`): the cycle-level choice refines the TLM one;
 *   - environment stage: an operation of a requester `q` whose body sets a boolean state of `q` fires when the input
 *     port of `q` (origin `...:q`) asks for that value and the shadow does not hold it yet; its guard is an ASSUME
 *     (`env_<op>`), so an assumption written as a TLM guard (ONE_AT_A_TIME) constrains the inputs.
 * Bodies are parallel assignments (every right side reads the state before the operation), applied in order, with
 * one monitor wire per assigned state and operation.
 *
 * A bound stated in transactions (BOUNDED_WAIT) is checked on the shadow and also as a cycle property: a monitor
 * counting the cycles the requester's input is high and its output low, bounded by `bound + latency`.
 *
 * Never emits an empty n-ary Conj or Disj.
 */
import { parseExpressionStrict } from '../../jjel/parser/parser';

type Any = any;
export type RtlExpr = Record<string, Any>;
/** A typed expression: `bool`, a word of a width, or an integer literal whose width the context fixes. */
type Typed = { e: RtlExpr; t: 'bool' | 'int' | number };

const bool = (): RtlExpr => ({ __type: 'Bool' });
const word = (width: number): RtlExpr => ({ __type: 'Word', width });
export const ref = (name: string): RtlExpr => ({ __type: 'Ref', name });
export const constB = (v: boolean): RtlExpr => ({ __type: 'Const', type: bool(), value: v ? 1 : 0 });
export const constW = (v: number, width: number): RtlExpr => ({ __type: 'Const', type: word(width), value: v });
export const neg = (op: RtlExpr): RtlExpr => ({ __type: 'Neg', op });
export const conj = (ops: RtlExpr[]): RtlExpr => (ops.length === 0 ? constB(true) : ops.length === 1 ? ops[0] : { __type: 'Conj', ops });
export const disj = (ops: RtlExpr[]): RtlExpr => (ops.length === 0 ? constB(false) : ops.length === 1 ? ops[0] : { __type: 'Disj', ops });
export const eq = (left: RtlExpr, right: RtlExpr): RtlExpr => ({ __type: 'Eq', left, right });
export const le = (left: RtlExpr, right: RtlExpr): RtlExpr => ({ __type: 'Le', left, right });
export const add = (left: RtlExpr, right: RtlExpr): RtlExpr => ({ __type: 'Add', left, right });
export const implies = (left: RtlExpr, right: RtlExpr): RtlExpr => ({ __type: 'Implies', left, right });
export const ite = (cond: RtlExpr, ifTrue: RtlExpr, ifFalse: RtlExpr): RtlExpr => ({ __type: 'Ite', cond, ifTrue, ifFalse });

/** Bits for the values 0..n. */
export const bitsFor = (n: number): number => Math.max(1, Math.ceil(Math.log2(n + 1)));

export class ObserverDefect extends Error {}

// ---------------------------------------------------------------- JjEL to SyncRTL
/** Where a state access resolves: the object `self` stands for, and the current value of every shadow state. */
export interface Scope {
    self: string | null;
    /** `self.<feature>` to an object name (the object's reference values). */
    link: (self: string, feature: string) => string | null;
    /** The current value of `<object>.<state>` and its type. */
    state: (object: string, attribute: string) => Typed;
}

const unify = (a: Typed, b: Typed): [Typed, Typed] => {
    const fix = (x: Typed, w: Typed['t']): Typed => (x.t === 'int' && typeof w === 'number' ? { e: constW(x.e.value, w), t: w } : x);
    return [fix(a, b.t), fix(b, a.t)];
};
const asBool = (x: Typed): RtlExpr => {
    if (x.t !== 'bool') throw new ObserverDefect(`a ${x.t} where a boolean is expected`);
    return x.e;
};

function objectOf(n: Any, s: Scope): string {
    if (n.type === 'Identifier') return n.name === 'self' ? (s.self ?? '') : n.name;
    if (n.type === 'MemberAccess') {
        const via = objectOf(n.object, s);
        const to = s.link(via, n.property);
        if (to === null) throw new ObserverDefect(`${via}.${n.property} is not a reference of the TLM model`);
        return to;
    }
    throw new ObserverDefect(`${n.type} does not name an object`);
}

/** A JjEL expression of the TLM model (an atom of a guard, a body or a property) as a SyncRTL expression. */
export function translate(n: Any, s: Scope): Typed {
    switch (n.type) {
        case 'Literal':
            if (typeof n.value === 'boolean') return { e: constB(n.value), t: 'bool' };
            if (typeof n.value === 'number') return { e: constW(n.value, 0), t: 'int' };
            throw new ObserverDefect(`literal ${JSON.stringify(n.value)}`);
        case 'StateAccess': return s.state(objectOf(n.object, s), n.attribute);
        case 'Unary':
            if (n.operator === 'not' || n.operator === '!') return { e: neg(asBool(translate(n.operand, s))), t: 'bool' };
            throw new ObserverDefect(`unary ${n.operator}`);
        case 'IfThenElse': {
            const c = asBool(translate(n.condition, s));
            if (!n.elseBranch) throw new ObserverDefect('if without else');
            const [a, b] = unify(translate(n.thenBranch, s), translate(n.elseBranch, s));
            return { e: ite(c, a.e, b.e), t: a.t === 'int' ? b.t : a.t };
        }
        case 'Implies': return { e: implies(asBool(translate(n.left, s)), asBool(translate(n.right, s))), t: 'bool' };
        case 'Binary': {
            const op = n.operator as string;
            if (op === 'and' || op === 'or' || op === '&&' || op === '||') {
                const flat = (x: Any): Any[] => (x.type === 'Binary' && x.operator === op ? [...flat(x.left), ...flat(x.right)] : [x]);
                const ops = flat(n).map(x => asBool(translate(x, s)));
                return { e: op === 'and' || op === '&&' ? conj(ops) : disj(ops), t: 'bool' };
            }
            const [a, b] = unify(translate(n.left, s), translate(n.right, s));
            const w = typeof a.t === 'number' ? a.t : b.t;
            if (op === '+') return { e: add(a.e, b.e), t: w };
            if (op === '==') return { e: eq(a.e, b.e), t: 'bool' };
            if (op === '!=') return { e: neg(eq(a.e, b.e)), t: 'bool' };
            if (op === '<=') return { e: le(a.e, b.e), t: 'bool' };
            if (op === '>=') return { e: le(b.e, a.e), t: 'bool' };
            if (op === '<') return { e: neg(le(b.e, a.e)), t: 'bool' };
            if (op === '>') return { e: neg(le(a.e, b.e)), t: 'bool' };
            throw new ObserverDefect(`operator ${op}`);
        }
        default: throw new ObserverDefect(`${n.type} has no SyncRTL counterpart`);
    }
}
export const parse = (text: string): Any => {
    const r = parseExpressionStrict(text);
    if (!r.expression || r.errors.length > 0) throw new ObserverDefect(`cannot parse '${text.slice(0, 160)}': ${r.errors.map(e => e.message).join('; ')}`);
    return r.expression;
};

// ---------------------------------------------------------------- the observers
export interface Observers {
    regs: RtlExpr[];
    wires: RtlExpr[];
    properties: RtlExpr[];
    /** For each obligation: the generated properties whose verdicts stand for it. */
    checks: Record<string, string[]>;
    /** The refinement obligations, every one of which must hold for a TLM verdict to transfer. */
    refinement: string[];
    latency: number;
}

const literalsIn = (n: Any): number[] => !n || typeof n !== 'object' ? []
    : n.type === 'Literal' && typeof n.value === 'number' ? [n.value]
    : Object.values(n).flatMap(literalsIn);

/** The observers of `tlm` (a TLM Program) for `design` (the SyncRTL module TLM2SyncRTL made of it). */
export function tlmObservers(tlm: Any, design: Any): Observers {
    const classes = new Map<string, Any>((tlm.classes ?? []).map((c: Any) => [c.name, c]));
    const objects: Any[] = tlm.objects ?? [];
    const links = new Map<string, string>();
    for (const o of objects) for (const v of o.values ?? []) if (v.objects) links.set(`${o.name}.${v.feature}`, String(v.objects).split(/\s+/)[0]);
    const inputs: Any[] = design.inputs ?? [], outputs: Any[] = design.outputs ?? [];
    const regNames = new Set((design.regs ?? []).map((r: Any) => r.name));
    const latency = outputs.some(p => p.driver?.__type === 'Ref' && regNames.has(p.driver.name)) ? 1 : 0;

    // Shadow states: one register per state of every object, typed by its init and the literals it is assigned.
    const ops: { op: Any; self: string }[] = objects.flatMap(o => (classes.get(o.type)?.operations ?? []).map((op: Any) => ({ op, self: o.name })));
    const types = new Map<string, Typed['t']>();
    const shadowName = (key: string) => `tlm_${key.replace('.', '_')}`;
    const keys: string[] = [];
    for (const o of objects) for (const st of classes.get(o.type)?.states ?? []) {
        const key = `${o.name}.${st.name}`;
        keys.push(key);
        if (st.init === 'true' || st.init === 'false') { types.set(key, 'bool'); continue; }
        if (typeof st.width === 'number' && st.width > 0) { types.set(key, st.width); continue; }
        const lits = [Number(st.init) || 0];
        for (const { op } of ops) for (const a of op.body ?? []) if (String(a.target).endsWith(`.[${st.name}]`)) lits.push(...literalsIn(parse(a.value)));
        types.set(key, bitsFor(Math.max(...lits) + 1));
    }
    const env0 = new Map<string, RtlExpr>(keys.map(k => [k, ref(shadowName(k))]));
    const scope = (self: string | null, env: Map<string, RtlExpr>): Scope => ({
        self,
        link: (o, f) => links.get(`${o}.${f}`) ?? null,
        state: (o, a) => {
            const key = `${o}.${a}`;
            const e = env.get(key);
            if (!e) throw new ObserverDefect(`no state ${key}`);
            return { e, t: types.get(key)! };
        },
    });
    const typeOf = (k: string): RtlExpr => (types.get(k) === 'bool' ? bool() : word(types.get(k) as number));

    const regs: RtlExpr[] = [], wires: RtlExpr[] = [], properties: RtlExpr[] = [];
    const refinement: string[] = [];
    const wire = (name: string, k: string | null, expr: RtlExpr, origin: string): RtlExpr => {
        wires.push({ __type: 'Wire', name, origin, monitor: true, type: k ? typeOf(k) : bool(), expr });
        return ref(name);
    };
    /** One operation, fired by `fire`: every assigned state becomes `fire ? value : current`, a wire each. */
    const apply = (op: Any, self: string, fire: RtlExpr, env: Map<string, RtlExpr>): Map<string, RtlExpr> => {
        const sc = scope(self, env);
        const next = new Map(env);
        for (const a of op.body ?? []) {
            const target = parse(a.target);
            const key = `${objectOf(target.object, sc)}.${target.attribute}`;
            const [v] = unify(translate(parse(a.value), sc), { e: env.get(key)!, t: types.get(key)! });
            next.set(key, wire(`tlm_${op.name}_${key.replace('.', '_')}`, key, ite(fire, v.e, env.get(key)!), `Operation:${op.name}`));
        }
        return next;
    };

    // Design stage.
    const designOps = ops.filter(({ op }) => outputs.some(p => p.name === op.name));
    const designStage = (env: Map<string, RtlExpr>) => {
        let cur = env;
        for (const { op, self } of designOps) {
            const fire = ref(op.name);
            const name = `refines_${op.name}`;
            properties.push({ __type: 'Property', name, origin: `Operation:${op.name}`, kind: 'INVAR', expr: implies(fire, asBool(translate(parse(op.guard ?? 'true'), scope(self, env)))) });
            refinement.push(name);
            cur = apply(op, self, fire, cur);
        }
        const byClass = new Map<string, string[]>();
        for (const { op, self } of designOps) byClass.set(objects.find(o => o.name === self).type, [...(byClass.get(objects.find(o => o.name === self).type) ?? []), op.name]);
        for (const [cls, names] of byClass) {
            if (names.length < 2) continue;
            const pairs = names.flatMap((a, i) => names.slice(i + 1).map(b => neg(conj([ref(a), ref(b)]))));
            properties.push({ __type: 'Property', name: `refines_one_${cls}`, origin: `Class:${cls}`, kind: 'INVAR', expr: conj(pairs) });
            refinement.push(`refines_one_${cls}`);
        }
        return cur;
    };
    // Environment stage.
    const requesterOf = (op: Any): string | null => (typeof op.origin === 'string' && op.origin.startsWith('Item:') ? op.origin.slice(5) : null);
    const envStage = (env: Map<string, RtlExpr>) => {
        let cur = env;
        for (const { op, self } of ops) {
            if (designOps.some(d => d.op === op)) continue;
            const q = requesterOf(op);
            const first = (op.body ?? [])[0];
            const port = q ? inputs.find(p => typeof p.origin === 'string' && p.origin.endsWith(`:${q}`)) : null;
            if (!q || !first || !port) continue;
            const sc = scope(self, cur);
            const target = parse(first.target);
            const key = `${objectOf(target.object, sc)}.${target.attribute}`;
            const lit = parse(first.value);
            if (types.get(key) !== 'bool' || lit.type !== 'Literal' || typeof lit.value !== 'boolean') continue;
            const want = lit.value ? ref(port.name) : neg(ref(port.name));
            const fire = wire(`tlm_fire_${op.name}`, null, conj([want, lit.value ? neg(cur.get(key)!) : cur.get(key)!]), `Operation:${op.name}`);
            properties.push({ __type: 'Property', name: `env_${op.name}`, origin: `Operation:${op.name}`, kind: 'ASSUME', expr: implies(fire, asBool(translate(parse(op.guard ?? 'true'), sc))) });
            cur = apply(op, self, fire, cur);
        }
        return cur;
    };
    const last = latency === 1 ? envStage(designStage(env0)) : designStage(envStage(env0));
    for (const o of objects) for (const st of classes.get(o.type)?.states ?? []) {
        const k = `${o.name}.${st.name}`;
        const t = types.get(k)!;
        regs.push({ __type: 'Register', name: shadowName(k), origin: `State:${k}`, monitor: true, type: typeOf(k),
            reset: t === 'bool' ? constB(st.init === 'true') : constW(Number(st.init) || 0, t as number), next: last.get(k) });
    }

    // Checks: every obligation's TLM properties over the shadow; a bound in transactions also in cycles.
    const checks: Record<string, string[]> = {};
    for (const ob of tlm.obligations ?? []) {
        const props = (tlm.properties ?? []).filter((p: Any) => p.origin === ob.origin);
        checks[ob.name] = [];
        for (const p of props) {
            const f = translate(parse(p.formula), scope(null, env0));
            properties.push({ __type: 'Property', name: p.name, origin: `Obligation:${ob.name}`, kind: 'INVAR', expr: asBool(f) });
            checks[ob.name].push(p.name);
        }
        if (ob.kind === 'BOUNDED_WAIT' && typeof ob.bound === 'number' && ob.subject) {
            const inp = inputs.find(p => String(p.origin).endsWith(`:${ob.subject}`));
            const out = outputs.find(p => String(p.origin).endsWith(`:${ob.subject}`));
            if (inp && out) {
                const max = ob.bound + latency;
                const w = bitsFor(max + 1);
                const r = `tlm_cycles_${ob.subject}`;
                regs.push({ __type: 'Register', name: r, origin: `Obligation:${ob.name}`, monitor: true, type: word(w), reset: constW(0, w),
                    next: ite(conj([ref(inp.name), neg(ref(out.name))]), ite(le(constW(max + 1, w), ref(r)), ref(r), add(ref(r), constW(1, w))), constW(0, w)) });
                properties.push({ __type: 'Property', name: `${ob.name}_cycles`, origin: `Obligation:${ob.name}`, kind: 'INVAR', expr: le(ref(r), constW(max, w)) });
                checks[ob.name].push(`${ob.name}_cycles`);
            }
        }
    }
    return { regs, wires, properties, checks, refinement, latency };
}

/** The module with its observers: the design's registers and wires first, then the observers'. */
export function withObservers(design: Any, obs: Observers): Any {
    return { ...design, regs: [...(design.regs ?? []), ...obs.regs], wires: [...(design.wires ?? []), ...obs.wires], properties: [...obs.properties] };
}
