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
    /** An operation parameter bound by its guard (cores). */
    param?: (name: string) => Typed | null;
    /** `input.<name>`: an input of the TLM environment (cores). */
    input?: (name: string) => Typed | null;
    /** A monitor wire holding `e` (a word of width `w`), so that it can be sliced: SMV slices only names. */
    named?: (e: RtlExpr, w: number) => RtlExpr;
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
        case 'Identifier': {
            const p = s.param?.(n.name);
            if (!p) throw new ObserverDefect(`identifier ${n.name}`);
            return p;
        }
        case 'MemberAccess': {
            const i = n.object?.type === 'Identifier' && n.object.name === 'input' ? s.input?.(n.property) : null;
            if (!i) throw new ObserverDefect(`member ${n.property}`);
            return i;
        }
        case 'FunctionCall':
            if (n.name === 'bits' && n.args.length === 2) {
                const w = Number(n.args[0].value), v = Number(n.args[1].value);
                return { e: constW(v, w), t: w };
            }
            throw new ObserverDefect(`function ${n.name}`);
        case 'MethodCall': return method(n, s);
        case 'Unary':
            if (n.operator === 'not' || n.operator === '!') return { e: neg(asBool(translate(n.operand, s))), t: 'bool' };
            throw new ObserverDefect(`unary ${n.operator}`);
        case 'IfThenElse': {
            // An `if ... else if ...` chain is one flat Case: a nested Ite per register (31 on a 32-register file)
            // overflows the stack of the SMV generator.
            const conds: RtlExpr[] = [], values: Typed[] = [];
            let cur = n;
            for (;;) {
                if (!cur.elseBranch) throw new ObserverDefect('if without else');
                conds.push(asBool(translate(cur.condition, s)));
                values.push(translate(cur.thenBranch, s));
                const next = cur.elseBranch.type === 'IfThenElse' ? cur.elseBranch : cur.elseBranch.expression?.type === 'IfThenElse' ? cur.elseBranch.expression : null;
                if (!next) { values.push(translate(cur.elseBranch, s)); break; }
                cur = next;
            }
            const w = values.find(v => v.t !== 'int')?.t ?? 'int';
            const vs = values.map(v => unify(v, { e: v.e, t: w })[0]);
            if (conds.length === 1) return { e: ite(conds[0], vs[0].e, vs[1].e), t: w };
            return { e: { __type: 'Case', arms: conds.map((c, i) => ({ __type: 'Arm', cond: c, value: vs[i].e })), otherwise: vs[vs.length - 1].e }, t: w };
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
            if (op === '-') return { e: { __type: 'Sub', left: a.e, right: b.e }, t: w };
            if (op === '==') return { e: eq(a.e, b.e), t: 'bool' };
            if (op === '!=') return { e: neg(eq(a.e, b.e)), t: 'bool' };
            if (op === '<=') return { e: le(a.e, b.e), t: 'bool' };
            if (op === '>=') return { e: le(b.e, a.e), t: 'bool' };
            if (op === '<') return { e: neg(le(b.e, a.e)), t: 'bool' };
            if (op === '>') return { e: neg(le(a.e, b.e)), t: 'bool' };
            throw new ObserverDefect(`operator ${op}`);
        }
        default:
            if (n.expression && typeof n.expression === 'object') return translate(n.expression, s);
            throw new ObserverDefect(`${n.type} has no SyncRTL counterpart`);
    }
}

const widthOf = (x: Typed, what: string): number => {
    if (typeof x.t !== 'number') throw new ObserverDefect(`${what} of a ${x.t}`);
    return x.t;
};
/** The word methods of the TLM bodies of a core: slice, trunc, sext, concat, shl, shr, ashr, asSigned. */
function method(n: Any, s: Scope): Typed {
    const x = translate(n.object, s);
    const k = (i: number) => Number(n.args[i]?.value);
    const sliced = (hi: number, lo: number): Typed => {
        const w = widthOf(x, n.method);
        const op = x.e.__type === 'Ref' ? x.e : s.named ? s.named(x.e, w) : null;
        if (!op) throw new ObserverDefect(`slice of an unnamed expression`);
        return { e: { __type: 'Slice', op, hi, lo }, t: hi - lo + 1 };
    };
    switch (n.method) {
        case 'slice': return sliced(k(0), k(1));
        case 'trunc':
        case 'sext': {
            const w = widthOf(x, n.method), to = k(0);
            if (w === to) return x;
            if (w > to) return sliced(to - 1, 0);
            return { e: { __type: 'Extend', op: x.e, width: to, sign: n.method === 'sext' }, t: to };
        }
        case 'concat': {
            const ops = [x, ...n.args.map((a: Any) => translate(a, s))];
            return { e: { __type: 'Concat', ops: ops.map(o => o.e) }, t: ops.reduce((t, o) => t + widthOf(o, 'concat'), 0) };
        }
        case 'shl': case 'shr': case 'ashr': {
            const w = widthOf(x, n.method);
            return { e: { __type: n.method === 'shl' ? 'Shl' : n.method === 'shr' ? 'Shr' : 'Sra', left: x.e, right: constW(k(0), w) }, t: w };
        }
        // Signed order as unsigned order with the sign bit flipped; asSigned only ever feeds a comparison.
        case 'asSigned': {
            const w = widthOf(x, n.method);
            return { e: { __type: 'BitXor', left: x.e, right: constW(2 ** (w - 1), w) }, t: w };
        }
        default: throw new ObserverDefect(`method ${n.method}`);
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
export function tlmObservers(tlm: Any, design: Any, exposes: Any[] = []): Observers {
    if ((tlm.classes ?? []).some((c: Any) => (c.operations ?? []).some((op: Any) => op.decode))) return coreObservers(tlm, design, exposes);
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

// ---------------------------------------------------------------- cores
/**
 * The observers of a core: TLM operations with a decode are instructions. The decoded input (`Decode.inputName`) is
 * latched when the template's `accept` expose is high, and the instruction executes, one TLM operation, when its
 * `ex` expose is high and the latched word matches the operation's decode; `tlm_latch` checks that `ex` is `accept`
 * one cycle late, which is what makes one latch enough. Guards bind the parameters (`p == expr`, in order), bodies
 * update the shadow of every word state; DataPort states are not shadowed: their assignment is the memory access of
 * that cycle, checked against the design's `<p>_we`, `<p>_addr`, `<p>_wdata` outputs. The template's exposes read
 * the observers by the names `sh_pc` (the shadow program counter) and `chk` (a free register index).
 *
 * The register file has the reference, shadow, chk shape: only the register at the free index `chk` is shadowed
 * (`sh_val`); a TLM read of register k is `sh_val` when k is `chk`, otherwise the design's architectural value of k
 * (the `arch` expose with `chk` replaced by k). `tlm_arch` checks `arch == sh_val` for every `chk`, which is what
 * makes the reads of the other registers exact; a shadow of the whole file is out of reach of nuXmv in 60 s
 * (measured on core_mc: over 150 s, BDD and IC3 alike).
 */
export function coreObservers(tlm: Any, design: Any, exposes: Any[]): Observers {
    // The template is parametric: integers are IntLit or IntParam, the parameters derived as TLM2SyncRTL derives
    // them (xlen the width of pc, nregs the Reg objects plus x0).
    const nregs = (tlm.objects ?? []).filter((o: Any) => o.type === 'Reg').length + 1;
    const xlen = (tlm.classes ?? []).flatMap((c: Any) => c.states ?? []).find((st: Any) => st.name === 'pc')?.width;
    const ints: Record<string, number> = { xlen, nregs };
    const resolve = (e: Any): Any => (Array.isArray(e) ? e.map(resolve) : !e || typeof e !== 'object' ? e
        : e.__type === 'IntLit' ? e.value
        : e.__type === 'IntParam' ? (e.name in ints ? ints[e.name] : (() => { throw new ObserverDefect(`template parameter ${e.name}`); })())
        : Object.fromEntries(Object.entries(e).map(([f, v]) => [f, resolve(v)])));
    const x = new Map<string, RtlExpr>(exposes.map((e: Any) => [e.name, resolve(e.expr)]));
    const need = (k: string): RtlExpr => {
        const e = x.get(k);
        if (!e) throw new ObserverDefect(`the realization does not expose ${k}`);
        return e;
    };
    const accept = need('accept'), ex = need('ex'), pcx = need('pcx'), fetch = need('fetch'), arch = need('arch'), retire = need('retire');
    const classes = new Map<string, Any>((tlm.classes ?? []).map((c: Any) => [c.name, c]));
    const objects: Any[] = tlm.objects ?? [];
    const links = new Map<string, string>();
    for (const o of objects) for (const v of o.values ?? []) if (v.objects) links.set(`${o.name}.${v.feature}`, String(v.objects).split(/\s+/)[0]);
    const hart = objects.find(o => (classes.get(o.type)?.operations ?? []).some((op: Any) => op.decode));
    const ops: Any[] = classes.get(hart.type).operations;
    const inputs: Any[] = design.inputs ?? [], outputs: Any[] = design.outputs ?? [];
    const regs: RtlExpr[] = [], wires: RtlExpr[] = [], properties: RtlExpr[] = [];
    const wire = (name: string, type: RtlExpr, expr: RtlExpr, origin: string): RtlExpr => {
        wires.push({ __type: 'Wire', name, origin, monitor: true, type, expr });
        return ref(name);
    };
    const prop = (name: string, origin: string, expr: RtlExpr, kind = 'INVAR') => properties.push({ __type: 'Property', name, origin, kind, expr });

    // The environment: the decoded input latched at accept, every other one read in the cycle the operation fires.
    const decoded = ops[0].decode.inputName as string;
    const envInputs: Any[] = tlm.inputs ?? [];
    const portOf = (name: string): Any => {
        const same = inputs.find(p => p.name === name);
        if (same) return same;
        const free = inputs.filter(p => !envInputs.some(e => e.name === p.name));
        if (free.length !== 1) throw new ObserverDefect(`no design input for input.${name}`);
        return free[0];
    };
    const envType = new Map<string, number>(envInputs.map(e => [e.name, e.width]));
    const latch = `tlm_${decoded}`, dw = envType.get(decoded)!;
    regs.push({ __type: 'Register', name: latch, origin: `EnvInput:${decoded}`, monitor: true, type: word(dw), reset: constW(0, dw),
        next: ite(accept, ref(portOf(decoded).name), ref(latch)) });
    regs.push({ __type: 'Register', name: 'tlm_accepted', origin: 'Expose:accept', monitor: true, type: bool(), reset: constB(false), next: accept });
    const input = (name: string): Typed | null => (!envType.has(name) ? null
        : { e: name === decoded ? ref(latch) : ref(portOf(name).name), t: envType.get(name)! });

    // Shadow states (words and booleans), and the register file index `chk`.
    const types = new Map<string, Typed['t']>(), shadowKeys: string[] = [];
    // A DataPort (a class with an enum state) is not shadowed: its assignments are the memory access of the cycle.
    const isPort = (o: Any) => (classes.get(o.type)?.states ?? []).some((st: Any) => st.type === 'enum');
    for (const o of objects.filter(ob => !isPort(ob))) for (const st of classes.get(o.type)?.states ?? []) {
        const key = `${o.name}.${st.name}`;
        types.set(key, st.type === 'bool' ? 'bool' : st.width);
        shadowKeys.push(key);
    }
    const shadow = (k: string) => ref(`tlm_${k.replace('.', '_')}`);
    const file = shadowKeys.filter(k => /^x\d+\.val$/.test(k)).map(k => ({ k, i: Number(k.slice(1, k.indexOf('.'))) }));
    const cw = bitsFor(Math.max(...file.map(f => f.i)));
    const indexOf = new Map(file.map(f => [f.k, f.i]));
    const subst = (e: Any, k: number): Any => (Array.isArray(e) ? e.map(y => subst(y, k)) : !e || typeof e !== 'object' ? e
        : e.__type === 'Ref' && e.name === 'chk' ? constW(k, cw) : Object.fromEntries(Object.entries(e).map(([f, v]) => [f, subst(v, k)])));
    const reads = new Map<number, RtlExpr>();
    const read = (key: string): RtlExpr => {
        const k = indexOf.get(key);
        if (k === undefined) return shadow(key);
        if (!reads.has(k)) reads.set(k, wire(`tlm_read_x${k}`, word(types.get(key) as number), ite(eq(ref('chk'), constW(k, cw)), ref('sh_val'), subst(arch, k)), `State:${key}`));
        return reads.get(k)!;
    };
    /**
     * The value of sh_val after an operation that assigns registers 1..max, one expression whatever the register
     * count: the arm of register k with the read of k replaced by sh_val and the constant k (width of chk) by chk.
     * Taken only when it gives back every arm exactly once chk is k again and sh_val the read of k (sh_val is that
     * read when chk is k); otherwise, and for chk outside 1..max, the Case over chk the arms are.
     */
    const fileValue = (arms: { k: number; e: RtlExpr }[]): RtlExpr => {
        const map = (e: Any, f: (n: Any) => Any | undefined): Any => (Array.isArray(e) ? e.map(y => map(y, f)) : !e || typeof e !== 'object' ? e
            : f(e) ?? Object.fromEntries(Object.entries(e).map(([p, v]) => [p, map(v, f)])));
        const isK = (n: Any, k: number) => n.__type === 'Const' && n.type?.__type === 'Word' && n.type.width === cw && n.value === k;
        const caseOf = (): RtlExpr => ({ __type: 'Case', arms: arms.map(a => ({ __type: 'Arm', cond: eq(ref('chk'), constW(a.k, cw)), value: a.e })), otherwise: ref('sh_val') });
        const ks = arms.map(a => a.k).sort((p, q) => p - q), max = ks[ks.length - 1];
        if (ks.some((k, i) => k !== i + 1)) return caseOf();
        const g = map(arms[0].e, n => (n.__type === 'Ref' && n.name === `tlm_read_x${arms[0].k}` ? ref('sh_val') : isK(n, arms[0].k) ? ref('chk') : undefined));
        const back = (k: number) => map(g, n => (n.__type === 'Ref' && n.name === 'sh_val' ? ref(`tlm_read_x${k}`) : n.__type === 'Ref' && n.name === 'chk' ? constW(k, cw) : undefined));
        if (!arms.every(a => JSON.stringify(back(a.k)) === JSON.stringify(a.e))) return caseOf();
        const inRange = conj([neg(eq(ref('chk'), constW(0, cw))), ...(max < 2 ** cw - 1 ? [le(ref('chk'), constW(max, cw))] : [])]);
        return ite(inRange, g, ref('sh_val'));
    };
    let named = 0;
    /** A wire for `expr`, shared by every equal expression (the same register read decoded by many operations). */
    const shared = new Map<string, RtlExpr>();
    const share = (name: () => string, type: RtlExpr, expr: RtlExpr, origin: string): RtlExpr => {
        const k = JSON.stringify([type, expr]);
        if (!shared.has(k)) shared.set(k, wire(name(), type, expr, origin));
        return shared.get(k)!;
    };
    const scopeOf = (params: Map<string, Typed>): Scope => ({
        self: hart.name,
        link: (o, f) => links.get(`${o}.${f}`) ?? null,
        state: (o, a) => {
            const key = `${o}.${a}`;
            if (!types.has(key)) throw new ObserverDefect(`no shadow for ${key}`);
            return { e: read(key), t: types.get(key)! };
        },
        param: name => params.get(name) ?? null,
        input,
        named: (e, w) => share(() => `tlm_n${named++}`, word(w), e, 'Slice'),
    });

    const nexts = new Map<string, Any[]>(shadowKeys.map(k => [k, []]));
    const decs: RtlExpr[] = [];
    const memOut = (suffix: string) => outputs.find(p => p.name.endsWith(`_${suffix}`));
    const we = memOut('we'), addr = memOut('addr'), wdata = memOut('wdata');
    const isaChecks: string[] = [];
    const valArms: Any[] = [];
    for (const op of ops) {
        const origin = `Operation:${op.name}`;
        const dec = wire(`tlm_dec_${op.name}`, bool(), eq({ __type: 'BitAnd', left: ref(latch), right: constW(op.decode.mask, dw) }, constW(op.decode.match, dw)), origin);
        decs.push(dec);
        const fire = wire(`tlm_fire_${op.name}`, bool(), conj([ex, dec]), origin);
        // Parameters, in the order the guard binds them.
        const params = new Map<string, Typed>();
        const flat = (g: Any): Any[] => (g.type === 'Binary' && (g.operator === 'and' || g.operator === '&&') ? [...flat(g.left), ...flat(g.right)] : [g]);
        for (const c of flat(parse(op.guard ?? 'true'))) {
            const g = c.type === 'Binary' || c.type === 'Literal' ? c : c.expression ?? c;
            if (g.type === 'Literal' && g.value === true) continue;
            if (g.type !== 'Binary' || g.operator !== '==' || g.left.type !== 'Identifier') throw new ObserverDefect(`${op.name}: a guard conjunct that binds no parameter`);
            const pw = (op.params ?? []).find((p: Any) => p.name === g.left.name)?.width;
            const [v] = unify(translate(g.right, scopeOf(params)), { e: constW(0, pw), t: pw });
            params.set(g.left.name, { e: share(() => `tlm_${op.name}_${g.left.name}`, word(pw), v.e, origin), t: pw });
        }
        const sc = scopeOf(params);
        const mem: Record<string, Any> = {};
        // One arm per operation for sh_val, its value a monitor wire: one expression over operations times registers
        // (744 arms on rv_mc32) overflows the stack of the SMV generator.
        const fileArms: { k: number; e: RtlExpr }[] = [];
        for (const a of op.body ?? []) {
            const target = parse(a.target);
            const obj = objectOf(target.object, sc);
            const key = `${obj}.${target.attribute}`;
            if (!types.has(key)) { mem[target.attribute] = parse(a.value); continue; }
            const [v] = unify(translate(parse(a.value), sc), { e: shadow(key), t: types.get(key)! });
            const k = indexOf.get(key);
            if (k === undefined) nexts.get(key)!.push({ __type: 'Arm', cond: fire, value: v.e });
            else fileArms.push({ k, e: v.e });
        }
        if (fileArms.length > 0) valArms.push({ __type: 'Arm', cond: fire,
            value: wire(`tlm_${op.name}_sh_val`, word(types.get(file[0].k) as number), fileValue(fileArms), origin) });
        // The memory access of the cycle the instruction executes.
        if (we) {
            const kind = mem.kind?.value ?? 'none';
            const at = (k: string, port: Any): RtlExpr[] => (mem[k] && port ? [eq(ref(port.name), translate(mem[k], sc).e)] : []);
            const effect = kind === 'store' ? conj([ref(we.name), ...at('addr', addr), ...at('data', wdata)])
                : kind === 'load' ? conj([neg(ref(we.name)), ...at('addr', addr)]) : neg(ref(we.name));
            prop(`tlm_mem_${op.name}`, origin, implies(fire, effect));
            isaChecks.push(`tlm_mem_${op.name}`);
        }
    }
    for (const k of shadowKeys.filter(key => !indexOf.has(key))) {
        const o = objects.find(ob => k.startsWith(`${ob.name}.`));
        const st = classes.get(o.type).states.find((s: Any) => `${o.name}.${s.name}` === k);
        const t = types.get(k)!;
        const arms = nexts.get(k)!;
        regs.push({ __type: 'Register', name: `tlm_${k.replace('.', '_')}`, origin: `State:${k}`, monitor: true,
            type: t === 'bool' ? bool() : word(t as number), reset: t === 'bool' ? constB(st.init === 'true') : constW(0, t as number),
            next: arms.length === 0 ? shadow(k) : { __type: 'Case', arms, otherwise: shadow(k) } });
    }
    const pcKey = `${hart.name}.pc`;
    wire('sh_pc', word(types.get(pcKey) as number), shadow(pcKey), `State:${pcKey}`);
    const vw = types.get(file[0].k) as number;
    regs.push({ __type: 'Register', name: 'chk', origin: 'Observer:chk', monitor: true, type: word(cw), reset: null, next: ref('chk') });
    regs.push({ __type: 'Register', name: 'sh_val', origin: 'Observer:shadow', monitor: true, type: word(vw), reset: constW(0, vw),
        next: valArms.length === 0 ? ref('sh_val') : { __type: 'Case', arms: valArms, otherwise: ref('sh_val') } });
    // Register 0 reads 0 and is never written: the TLM model has no state for it.
    const archOf = ite(eq(ref('chk'), constW(0, cw)), constW(0, vw), ref('sh_val'));

    // An instruction that decodes as none of the operations has no TLM step (the model halts): outside the check.
    prop('env_decoded', 'Convention:no_halt', implies(ex, disj(decs)), 'ASSUME');
    prop('tlm_latch', 'Expose:ex', eq(ex, ref('tlm_accepted')));
    prop('tlm_arch', 'Expose:arch', eq(arch, archOf));
    prop('tlm_pc', 'Expose:fetch', conj([implies(ex, eq(pcx, ref('sh_pc'))), fetch, ...(we ? [implies(ref(we.name), ex)] : [])]));
    prop('tlm_retire', 'Expose:retire', eq(retire, ex));
    const checks: Record<string, string[]> = {};
    for (const ob of tlm.obligations ?? []) {
        if (ob.kind === 'ISA_CONFORMANCE') checks[ob.name] = ['tlm_arch', 'tlm_pc', ...isaChecks];
        else if (ob.kind === 'NO_HAZARD') checks[ob.name] = ['tlm_arch'];
        else if (ob.kind === 'IN_ORDER_RETIRE') checks[ob.name] = ['tlm_retire'];
        else if (ob.kind === 'PROGRESS' && typeof ob.bound === 'number') {
            // A bound on the gap between transactions, in cycles: at most `bound` cycles without one. `ex` is `accept`
            // one cycle late (tlm_latch), a shift that leaves every gap as it is, so no latency is added here (it is,
            // to a response time: BOUNDED_WAIT).
            const max = ob.bound, w = bitsFor(max + 1), r = 'tlm_idle';
            regs.push({ __type: 'Register', name: r, origin: `Obligation:${ob.name}`, monitor: true, type: word(w), reset: constW(0, w),
                next: ite(ex, constW(0, w), ite(le(constW(max + 1, w), ref(r)), ref(r), add(ref(r), constW(1, w)))) });
            prop(ob.name, `Obligation:${ob.name}`, le(ref(r), constW(max, w)));
            checks[ob.name] = [ob.name];
        } else checks[ob.name] = [];
    }
    return { regs, wires, properties, checks, refinement: ['tlm_latch'], latency: 1 };
}

/** The module with its observers: the design's registers and wires first, then the observers'. */
export function withObservers(design: Any, obs: Observers): Any {
    return { ...design, regs: [...(design.regs ?? []), ...obs.regs], wires: [...(design.wires ?? []), ...obs.wires], properties: [...obs.properties] };
}
