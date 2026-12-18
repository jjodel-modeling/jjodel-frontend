/**
 * opsemFragments: the Fragments view of a semantics (R-OPS-13, R-OPS-14, R-OPS-15, R-OPS-19, R-OPS-22, R-OPS-23,
 * P-2026-12-10-2351), in the style of Montages: one control-flow fragment per concrete class conforming to the
 * `control` class, and a frame per other class that owns a containment typed by a control class. Computed from the
 * semantics and the metamodel alone, with no M1 model.
 *
 * A symbolic evaluator over classes: `x` stands for an unknown instance of the fragment's class C. It mirrors what
 * `opsemCompile` does on objects (`feature`, `call` with its most specific equation, `ev`, the first `case` arm whose
 * class the subject conforms to), reading only the class, the containment and the block position. What it cannot
 * decide from those becomes a ghost, never a guess (R-OPS-23). The compiler is not shared on purpose: `opsemCompose`
 * instantiates the fragments on a model, and the test compares that with `opsemGraph` on the same model, which is the
 * guard against drift (discovery §9.4). Pure.
 *
 * A class with a written fragment (the fragment form, P-2026-12-12-1050, slice S3) is read, not derived: its items are
 * its edges as written, with no symbolic evaluation and no ghost; rule numbers come from the desugarer's origin map, so
 * they are those of the compiled program. Classes without one are derived as before from the core the desugarer writes,
 * so a hand-written semantics reads as it did and a mixed one is read class by class (F1). A fragment the desugarer
 * reports an error on (computed targets, any error inside it) is marked `unsupported` and not read at all.
 *
 * Named exits (P-2026-12-12-1816, slice S5c, report §5.5): a raising step `x -> E` is a solid edge to the end
 * `{ k: 'exit', attr: E }`, whose node carries `named`; a catch `E(x.f) -> T` is a link of attribute `E` marked `caught`,
 * as the wiring `final(x.f) -> T` is a link of `final`; the implicit pass-through is no item and gives nothing. The
 * composition resolves an exit with no link in a written owner by the owner's own exit, up to a frame or a root.
 *
 * Owner equations (R-OPS-37, P-2026-12-12-1328): a written fragment whose slots are wired to different places is read
 * as written; a derived one reads the owner equations of its class as the wiring of its slots, and on a sub-position
 * of `x` an owner equation of its slot wins over the class equations, as in the compiler.
 */

import type { TextMetamodel, TextObject } from '../../codegen/textual/metamodel';
import { OPSEM_DONE, opsemAfterPositionName, opsemPositionName } from './opsemCompile';
import { desugarOpsem } from './opsemDesugar';
import { opsemModel } from './opsemModel';
import type { OpsemModel } from './opsemModel';
import type { OpsemDecl, OpsemEffect, OpsemExpr, OpsemFragTarget, OpsemSpan, OpsemSpec } from './opsemTypes';

// ── the fragments ────────────────────────────────────────────────────────────

/** A place of a block: its first element, any element that is not the last, the one after it, the last. */
export type OpsemFragPlace = 'first' | 'element' | 'following' | 'last';

/** An end of an edge of a fragment, symbolic: what it stands for on any instance of the class. */
export type OpsemFragEnd =
    /** I, the entry of the fragment (of a frame: where its start declaration begins). */
    | { readonly k: 'entry' }
    /** The position `x` itself. */
    | { readonly k: 'self' }
    /** `x.f`, a single-valued containment typed by a control class. */
    | { readonly k: 'sub'; readonly feature: string }
    /** A place of the block `x.f`. */
    | { readonly k: 'place'; readonly feature: string; readonly place: OpsemFragPlace }
    /** T: the value of attribute `attr` on `x`, abstract here, wired by the fragment of `x`'s owner (R-OPS-22). */
    | { readonly k: 'exit'; readonly attr: string }
    | { readonly k: 'done' }
    /** What the classes cannot decide, labelled with the expression (R-OPS-23). */
    | { readonly k: 'ghost'; readonly text: string };

/** The key of an end, unique within a fragment: the node it is drawn as. */
export function opsemFragKey(e: OpsemFragEnd): string {
    switch (e.k) {
        case 'entry': return 'I';
        case 'self': return 'self';
        case 'sub': return `sub:${e.feature}`;
        case 'place': return `place:${e.feature}:${e.place}`;
        case 'exit': return `exit:${e.attr}`;
        case 'done': return OPSEM_DONE;
        case 'ghost': return `ghost:${e.text}`;
    }
}

export interface OpsemFragNode {
    readonly key: string;
    /** `choice` (P-2026-12-16-2202): the choice of a target `x.f ?? T`, decided per object at compile time. */
    readonly kind: 'entry' | 'self' | 'sub' | 'block' | 'place' | 'exit' | 'done' | 'ghost' | 'choice';
    /** `w`, `w.body`, `k.stmts`, `first`, `next(w)`, the ghost's expression, `i.else ?` for a choice; `''` for I. */
    readonly label: string;
    /** A place's block node. */
    readonly parent?: string;
    /** Of an `exit` node of a written fragment: the named exit it stands for (P-2026-12-12-1816); absent on the final. */
    readonly named?: string;
}

/**
 * Which alternative of `b.first ?? e` an edge is: the block `x.feature` non-empty, or empty. With `choice`
 * (P-2026-12-16-2202), the alternative of a target `x.f ?? T` on a single slot, present or null (`empty`), and the key
 * of the choice node a view draws it through.
 */
export interface OpsemFragAlt {
    readonly feature: string;
    readonly empty: boolean;
    readonly choice?: string;
}

/** A solid edge: one rule, or the start declaration of a frame (`rule` null). */
export interface OpsemFragEdge {
    readonly rule: number | null;
    readonly from: OpsemFragEnd;
    readonly to: OpsemFragEnd;
    /** The guard as written minus its `pc = x` conjunct (R-OPS-19); `''` when nothing is left. */
    readonly guard: string;
    readonly alt?: OpsemFragAlt;
    /** The other effects, as written (`a.target.[value] := eval(a.value)`). */
    readonly effects: readonly string[];
    readonly span?: OpsemSpan;
    /** Of a written fragment: the `test` node (`OpsemFragTest.key`) this edge is a branch of, and which branch. */
    readonly test?: { readonly key: string; readonly branch: boolean };
}

/**
 * A `test` item of a written fragment: one node, with its two branches, each a rule of the compiled program. The edges
 * stay one per rule, from `self`, as for a hand-written pair of rules; a view may route them through this node.
 */
export interface OpsemFragTest {
    /** `test:<item index>`. */
    readonly key: string;
    /** The tested expression. */
    readonly test: string;
    readonly span: OpsemSpan;
    readonly testSpan: OpsemSpan;
    /** The numbers of the rules of the `true` and the `false` branch. */
    readonly rules: { readonly true: number; readonly false: number };
}

/** A dashed edge: the value of a non-block attribute on a sub-position (R-OPS-14), kept even beside a solid one (R-OPS-15). */
export interface OpsemFragLink {
    readonly attr: string;
    readonly from: OpsemFragEnd;
    readonly to: OpsemFragEnd;
    readonly alt?: OpsemFragAlt;
    /** The equations and the `case` arms the value comes from, for a tooltip. */
    readonly via: string;
    /** A catch `E(x.f) -> T` of a written fragment: `attr` is the named exit `E`, caught on the slot (P-2026-12-12-1816). */
    readonly caught?: boolean;
    /** Of a written fragment: the span of the wiring or catch item the link comes from (P-2026-12-12-2014); absent when derived. */
    readonly span?: OpsemSpan;
}

/** A line of the text a fragment comes from. */
export interface OpsemFragRule {
    /** The rule's number, 1-based in text order; `null` for the start declaration. */
    readonly rule: number | null;
    readonly text: string;
    readonly span?: OpsemSpan;
}

export interface OpsemFragment {
    readonly cls: string;
    readonly binder: string;
    /** A frame: a class that is no position but owns control-typed containments; no self, no exit. */
    readonly frame: boolean;
    readonly nodes: readonly OpsemFragNode[];
    /** The solid edges; the entry's edge into `self` is implied and not listed. */
    readonly edges: readonly OpsemFragEdge[];
    readonly links: readonly OpsemFragLink[];
    readonly rules: readonly OpsemFragRule[];
    /** Read from a `fragment` of the text, not derived (P-2026-12-12-1050). Its links are the wirings, attribute `final`. */
    readonly written?: boolean;
    /** The `test` items of a written fragment. */
    readonly tests?: readonly OpsemFragTest[];
    /** A written fragment that is not read: why. It then has only its I and self, no edge, link or line. */
    readonly unsupported?: readonly string[];
}

export interface OpsemFragments {
    readonly control: string;
    readonly start: { readonly cls: string; readonly binder: string } | null;
    /** Frames first, then the fragments, each in the metamodel's class order. */
    readonly fragments: readonly OpsemFragment[];
    /** The named exits of a fragment text, in the order of their first `raises` (P-2026-12-12-1816); absent when none. */
    readonly exits?: readonly string[];
}

// ── the text of an expression ────────────────────────────────────────────────

const PREC: Record<string, number> = { '??': 0, '|': 1, '&': 2, '=': 3, '!=': 3, '<': 3, '<=': 3, '>': 3, '>=': 3, '+': 4, '-': 4, '*': 5, div: 5, mod: 5 };
const UNARY = 6;
const POSTFIX = 7;
const precOf = (e: OpsemExpr): number => (e.k === 'binary' ? PREC[e.op] : e.k === 'unary' ? UNARY : e.k === 'case' ? -1 : POSTFIX);

/** `e` as the parser reads it back, parentheses only where precedence needs them; `rename` maps a binder to its text. */
export function opsemExprText(e: OpsemExpr, rename: (name: string) => string = n => n): string {
    const t = (x: OpsemExpr): string => opsemExprText(x, rename);
    const wrap = (x: OpsemExpr, paren: boolean): string => (paren ? `(${t(x)})` : t(x));
    switch (e.k) {
        case 'int': return String(e.value);
        case 'bool': return String(e.value);
        case 'done': return 'done';
        case 'pc': return 'pc';
        case 'self': return 'self';
        case 'name': return rename(e.name);
        case 'feature': return `${wrap(e.target, precOf(e.target) < POSTFIX)}.${e.name}`;
        case 'state': return `${wrap(e.target, precOf(e.target) < POSTFIX)}.[${e.name}]`;
        case 'call': return `${e.name}(${t(e.arg)})`;
        case 'unary': return `${e.op}${wrap(e.arg, precOf(e.arg) < UNARY)}`;
        case 'binary': {
            if (e.op === '??') return `${wrap(e.left, precOf(e.left) <= 0)} ?? ${t(e.right)}`;
            const p = PREC[e.op];
            const left = wrap(e.left, p === 3 ? precOf(e.left) <= p : precOf(e.left) < p);
            return `${left} ${e.op} ${wrap(e.right, precOf(e.right) <= p)}`;
        }
        case 'case': {
            const arms = e.arms.map((a, i) => {
                const head = a.lit !== undefined ? JSON.stringify(a.lit) : `${a.cls}${a.binder ? ` ${a.binder}` : ''}`;
                const last = i === e.arms.length - 1 && !e.otherwise;
                return `${head}: ${wrap(a.body, a.body.k === 'case' && !last)}`;
            });
            return `case ${t(e.subject)} of ${arms.join(' ; ')}${e.otherwise ? ` ; else: ${t(e.otherwise)}` : ''}`;
        }
    }
}

/** The top-level conjuncts of `e`. */
function conjuncts(e: OpsemExpr, out: OpsemExpr[] = []): OpsemExpr[] {
    if (e.k === 'binary' && e.op === '&') { conjuncts(e.left, out); conjuncts(e.right, out); } else out.push(e);
    return out;
}

/** The other side of a `pc = e` conjunct, either way round. */
function pcSide(e: OpsemExpr): OpsemExpr | null {
    if (e.k !== 'binary' || e.op !== '=') return null;
    if (e.left.k === 'pc') return e.right;
    if (e.right.k === 'pc') return e.left;
    return null;
}

// ── the symbolic evaluator ───────────────────────────────────────────────────

type AttrDecl = Extract<OpsemDecl, { k: 'attr' }>;
type RuleDecl = Extract<OpsemDecl, { k: 'rule' }>;
type StartDecl = Extract<OpsemDecl, { k: 'start' }>;
type FragmentDecl = Extract<OpsemDecl, { k: 'fragment' }>;

type Obj = { readonly k: 'obj'; readonly cls: string; readonly exact: boolean; readonly end: OpsemFragEnd; readonly text: string };

/** What the evaluator knows of a value. */
type Sym =
    /** An object at a known end: `x` (its class exact), a sub-position or a block place (its class the feature's type). */
    | Obj
    /** The block `x.feature`, of the feature's type. */
    | { readonly k: 'block'; readonly feature: string; readonly cls: string; readonly text: string }
    | { readonly k: 'exit'; readonly attr: string }
    | { readonly k: 'done' }
    | { readonly k: 'null' }
    /**
     * The two sides of `b.first ?? e`; `single` (P-2026-12-18-0815), of a single slot the metamodel says is 0..1, present
     * or null, where a null side that names no position is no way: the compiler stops there (`no-equation`, `not-a-position`).
     */
    | { readonly k: 'alts'; readonly alts: readonly { readonly alt: OpsemFragAlt; readonly v: Sym }[]; readonly single?: true }
    /** Undecidable from the classes: it may be a position. */
    | { readonly k: 'ghost'; readonly text: string }
    /** Certainly no position: a number, a boolean, a string, an `eval`, a state read, an attribute with no equation. */
    | { readonly k: 'none' };

const NULL: Sym = { k: 'null' };
const DONE: Sym = { k: 'done' };
const NONE: Sym = { k: 'none' };
type Env = ReadonlyMap<string, Sym>;

const symKey = (s: Sym): string => (s.k === 'obj' ? opsemFragKey(s.end) : s.k === 'block' ? `block:${s.feature}` : s.k);
const textOf = (s: Sym | undefined): string | undefined => (s && (s.k === 'obj' || s.k === 'block' || s.k === 'ghost') ? s.text : undefined);

class Evaluator {
    /** The equations and arms the current value went through, for the dashed edges' tooltip. */
    steps: string[] = [];
    private readonly inProgress = new Set<string>();

    constructor(
        private readonly m: OpsemModel,
        private readonly control: string,
        private readonly attrs: readonly AttrDecl[],
        private readonly x: Obj,
        private readonly frame: boolean,
        private readonly isConcrete: (cls: string) => boolean,
        /** P-2026-12-18-0815: a single slot of `cls` the metamodel says is 0..1 (R-OPS-69); never on a metamodel with no bounds. */
        private readonly optional: (cls: string, feature: string) => boolean = () => false,
        /**
         * P-2026-12-18-0815: the desugarer wrote `initial` (a text with fragments): on a sub-position or a block place it is
         * where the run enters that position, drawn as the position itself, as a written fragment draws its target `x.f`
         * (`initial(x.f)` in the core) and as `opsemCompose` enters it through the `initial` edge of its fragment.
         */
        private readonly entered: boolean = false,
    ) {}

    /** The most specific of the declarations whose class `cls` conforms to; ties go to the first in the text (as the compiler). */
    private mostSpecific<D extends { readonly cls: string }>(ds: readonly D[], cls: string): D | undefined {
        let best: D | undefined;
        for (const d of ds) {
            if (!this.m.isA(cls, d.cls)) continue;
            if (!best || this.m.depth(d.cls) > this.m.depth(best.cls)) best = d;
        }
        return best;
    }

    /**
     * What the compiler would pick on an object: on `x` its class is exact; on a sub-position it is any concrete class
     * conforming to the feature's type, and the pick must be one for all of them, else `undefined`.
     */
    private uniform<T>(o: Obj, pick: (cls: string) => T | undefined): { readonly v: T | undefined } | undefined {
        if (o.exact) return { v: pick(o.cls) };
        const classes = this.m.descendants(o.cls).filter(this.isConcrete);
        if (classes.length === 0) return undefined;
        const first = pick(classes[0]);
        return classes.every(c => pick(c) === first) ? { v: first } : undefined;
    }

    /** Whether an owner equation of `name` may hold an object of class `cls`: its slot's type admits it. */
    private placed(name: string, cls: string): boolean {
        return this.attrs.some(a => a.name === name && a.slot !== undefined
            && this.m.features(a.cls).some(f => f.name === a.slot && f.kind === 'containment' && (this.m.isA(cls, f.type) || this.m.isA(f.type, cls))));
    }

    private text(e: OpsemExpr, env: Env): string {
        return opsemExprText(e, n => textOf(env.get(n)) ?? n);
    }

    private ghost(e: OpsemExpr, env: Env): Sym {
        return { k: 'ghost', text: this.text(e, env) };
    }

    ev(e: OpsemExpr, env: Env): Sym {
        switch (e.k) {
            case 'done': return DONE;
            case 'name': return env.get(e.name) ?? this.ghost(e, env);
            case 'feature': return this.feature(this.ev(e.target, env), e.name) ?? this.ghost(e, env);
            case 'call': return e.name === 'eval' ? NONE : this.call(e.name, this.ev(e.arg, env)) ?? this.ghost(e, env);
            case 'binary': {
                if (e.op !== '??') return NONE;
                const l = this.ev(e.left, env);
                if (l.k === 'null') return this.ev(e.right, env);
                if (l.k === 'ghost') return this.ghost(e, env);
                if (l.k !== 'alts') { this.steps.push(this.text(e.left, env)); return l; }
                const alts: { alt: OpsemFragAlt; v: Sym }[] = [];
                for (const a of l.alts) {
                    const v = a.v.k === 'null' ? this.ev(e.right, env) : a.v;
                    if (v.k === 'alts') return this.ghost(e, env);
                    alts.push({ alt: a.alt, v });
                }
                return { k: 'alts', alts, ...(l.single ? { single: true as const } : {}) };
            }
            case 'case': {
                const s = this.ev(e.subject, env);
                // P-2026-12-18-0815: an optional slot is present or null; null takes the `else`, and with none it names no
                // way (the compiler's `no-equation`). Each side is read as a subject of its own; a choice inside one is a ghost.
                if (s.k === 'alts' && s.single) {
                    const alts: { alt: OpsemFragAlt; v: Sym }[] = [];
                    for (const a of s.alts) {
                        const v = a.v.k !== 'null' ? this.caseOf(e, a.v, env) : e.otherwise ? this.otherwise(e, env) : NULL;
                        if (v.k === 'alts') return this.ghost(e, env);
                        alts.push({ alt: a.alt, v });
                    }
                    return { k: 'alts', alts, single: true };
                }
                return this.caseOf(e, s, env);
            }
            default: return NONE;
        }
    }

    /** `case` on the subject value `s`, an object; anything else is a ghost, as before. */
    private caseOf(e: Extract<OpsemExpr, { k: 'case' }>, s: Sym, env: Env): Sym {
        if (s.k !== 'obj') return this.ghost(e, env);
        // The first arm whose class the subject conforms to (opsemCompile `ev`, `case`), the same for every class it may have.
        const arm = this.uniform(s, cls => e.arms.find(a => a.lit === undefined && this.m.isA(cls, a.cls)));
        if (!arm) return this.ghost(e, env);
        if (arm.v) {
            this.steps.push(`case ${opsemExprText(e.subject)} of ${arm.v.cls}${arm.v.binder ? ` ${arm.v.binder}` : ''}: ${opsemExprText(arm.v.body)}`);
            return this.ev(arm.v.body, new Map([...env, ...(arm.v.binder ? [[arm.v.binder, s] as [string, Sym]] : [])]));
        }
        return this.otherwise(e, env);
    }

    /** The `else` of a `case`; a ghost when it has none. */
    private otherwise(e: Extract<OpsemExpr, { k: 'case' }>, env: Env): Sym {
        if (!e.otherwise) return this.ghost(e, env);
        this.steps.push(`case ${opsemExprText(e.subject)} of else: ${opsemExprText(e.otherwise)}`);
        return this.ev(e.otherwise, env);
    }

    /** `t.name`; `undefined` when the classes do not decide it. */
    private feature(t: Sym, name: string): Sym | undefined {
        if (t.k === 'null') return NULL;
        if (t.k === 'alts' && t.single) {
            const alts: { alt: OpsemFragAlt; v: Sym }[] = [];
            for (const a of t.alts) {
                const v = this.feature(a.v, name);
                if (!v || v.k === 'alts') return undefined;
                alts.push({ alt: a.alt, v });
            }
            return { k: 'alts', alts, single: true };
        }
        if (t.k === 'block') {
            if (name === 'first') {
                const first: Sym = { k: 'obj', cls: t.cls, exact: false, end: { k: 'place', feature: t.feature, place: 'first' }, text: `${t.text}.first` };
                return { k: 'alts', alts: [{ alt: { feature: t.feature, empty: false }, v: first }, { alt: { feature: t.feature, empty: true }, v: NULL }] };
            }
            return name === 'owner' ? this.x : undefined;
        }
        if (t.k !== 'obj') return undefined;
        const end = t.end;
        if (end.k === 'self') {
            // The owner and the place of `x` are unknown in its own fragment.
            if (['owner', 'following', 'block', 'first'].includes(name)) return undefined;
            const f = this.m.features(t.cls).find(x => x.name === name);
            if (!f || f.kind !== 'containment' || !this.m.isA(f.type, this.control)) return undefined;
            if (f.many) return { k: 'block', feature: name, cls: f.type, text: `${t.text}.${name}` };
            const sub: Sym = { k: 'obj', cls: f.type, exact: false, end: { k: 'sub', feature: name }, text: `${t.text}.${name}` };
            // P-2026-12-18-0815: a slot the metamodel says is 0..1 is present or null (R-OPS-69); a required one is present.
            if (!this.optional(t.cls, name)) return sub;
            return { k: 'alts', alts: [{ alt: { feature: name, empty: false }, v: sub }, { alt: { feature: name, empty: true }, v: NULL }], single: true };
        }
        if (name === 'owner') return this.x;
        // A single-valued feature is no block: no `following` (opsemCompile `feature`, `if (!place?.many) return NULL`).
        if (end.k === 'sub') return name === 'following' || name === 'block' ? NULL : undefined;
        if (end.k === 'place') {
            if (name === 'block') return { k: 'block', feature: end.feature, cls: t.cls, text: `${this.x.text}.${end.feature}` };
            if (name !== 'following') return undefined;
            if (end.place === 'last') return NULL;
            if (end.place === 'element') {
                return { k: 'obj', cls: t.cls, exact: false, end: { k: 'place', feature: end.feature, place: 'following' }, text: `${this.x.text}.${end.feature}.following` };
            }
        }
        return undefined;
    }

    /** `name(arg)` of an attribute; `undefined` when the classes do not decide it. */
    call(name: string, arg: Sym): Sym | undefined {
        if (arg.k === 'alts') {
            const alts: { alt: OpsemFragAlt; v: Sym }[] = [];
            for (const a of arg.alts) {
                // P-2026-12-18-0815: an attribute of the null side of an optional slot has no equation: no way.
                const v = arg.single && a.v.k === 'null' ? NULL : this.call(name, a.v);
                if (!v || v.k === 'alts') return undefined;
                alts.push({ alt: a.alt, v });
            }
            return { k: 'alts', alts, ...(arg.single ? { single: true as const } : {}) };
        }
        if (this.entered && name === 'initial' && arg.k === 'obj' && arg.end.k !== 'self') return arg;
        let d: AttrDecl | undefined;
        let env: Env;
        if (arg.k === 'block') {
            d = this.mostSpecific(this.attrs.filter(a => a.name === name && a.block), arg.cls);
            env = new Map(d ? [[d.binder, arg]] : []);
        } else if (arg.k === 'obj') {
            // A sub-position or a block place of `x` sits in a known slot of `x`: an owner equation of that slot, by the
            // class of `x`, wins over the class equations (R-OPS-37, opsemCompile `attrEquation`). Its class is exact.
            const feature = arg.end.k === 'sub' || arg.end.k === 'place' ? arg.end.feature : undefined;
            const byOwner = feature === undefined ? undefined : this.mostSpecific(this.attrs.filter(a => a.name === name && a.slot === feature), this.x.cls);
            if (byOwner) {
                d = byOwner;
                env = new Map<string, Sym>([[d.binder, this.x], ...(d.child !== undefined ? [[d.child, arg] as [string, Sym]] : [])]);
            } else {
                const own = this.attrs.filter(a => a.name === name && !a.block && a.slot === undefined);
                const picked = this.uniform(arg, cls => this.mostSpecific(own, cls));
                if (!picked) return undefined;
                d = picked.v;
                // T: the value on `x` depends on its owner, unknown here (R-OPS-22), and so does the owner equation
                // that may apply to it. A frame is no position: it has none.
                if (arg.end.k === 'self' && (d || this.placed(name, arg.cls))) return this.frame ? undefined : { k: 'exit', attr: name };
                env = new Map(d ? [[d.binder, arg]] : []);
            }
        } else return undefined;
        if (!d) return NONE;
        const key = `${name}|${symKey(arg)}`;
        if (this.inProgress.has(key)) return undefined;
        this.inProgress.add(key);
        try {
            const slot = d.slot !== undefined ? ` . ${d.slot}${d.child !== undefined ? ` ${d.child}` : ''}` : '';
            this.steps.push(`${d.name}(${d.block ? 'block ' : ''}${d.cls} ${d.binder}${slot})`);
            return this.ev(d.body, env);
        } finally {
            this.inProgress.delete(key);
        }
    }
}

/**
 * The ends a value stands for, one per alternative; `null` when it is certainly no position. P-2026-12-18-0815: the sides
 * of an optional slot carry the choice `choice`, when its null side names a way; when it names none, the present side
 * alone is the value, with no alternative, as on a required slot.
 */
function endsOf(v: Sym, frame: boolean, choice?: string): { readonly end: OpsemFragEnd; readonly alt?: OpsemFragAlt }[] | null {
    switch (v.k) {
        case 'obj': return [{ end: v.end.k === 'self' && frame ? { k: 'ghost', text: v.text } : v.end }];
        case 'exit': return [{ end: { k: 'exit', attr: v.attr } }];
        case 'done': return [{ end: { k: 'done' } }];
        case 'block': case 'ghost': return [{ end: { k: 'ghost', text: v.text } }];
        case 'alts': {
            const out: { end: OpsemFragEnd; alt?: OpsemFragAlt }[] = [];
            const single = v.single === true && choice !== undefined && v.alts.some(a => a.alt.empty && endsOf(a.v, frame));
            for (const a of v.alts) {
                const alt = !v.single ? a.alt : single ? { ...a.alt, choice } : undefined;
                for (const i of endsOf(a.v, frame) ?? []) out.push({ end: i.end, ...(alt ? { alt } : {}) });
            }
            return out.length ? out : null;
        }
        default: return null;
    }
}

/**
 * The classes that get a fragment under the control class `control` (P-2026-12-16-1112, R-OPS-55), each list in the order
 * of the metamodel: `positions`, the concrete classes conforming to `control`; `frames`, the other concrete classes that
 * own a containment typed by `control`. The one copy of the rule: `opsemFragments` draws these, Create fragments writes them.
 */
export function opsemFragClasses(mm: TextMetamodel, control: string): { readonly frames: readonly string[]; readonly positions: readonly string[] } {
    const m = opsemModel(mm, []);
    const frames: string[] = [];
    const positions: string[] = [];
    for (const c of mm.classes) {
        if (c.isAbstract || !m.hasClass(c.name)) continue;
        if (m.isA(c.name, control)) positions.push(c.name);
        else if (m.features(c.name).some(f => f.kind === 'containment' && m.isA(f.type, control))) frames.push(c.name);
    }
    return { frames, positions };
}

/**
 * The classes that can be the control class of `mm` (P-2026-12-16-1112, R-OPS-56): each types at least one containment
 * and has at least one concrete class conforming to it. Ranked: a candidate no other one contains comes first (A contains
 * B when a concrete class of A owns a containment, not typed inside A's own hierarchy, whose type conforms to B or B to
 * it, and B does not contain A); then a recursive one (a class of it owns a slot typed by it); then the one with more
 * concrete classes; then the order of the metamodel. A guess: the engineer confirms it.
 */
export function opsemControlCandidates(mm: TextMetamodel): string[] {
    const m = opsemModel(mm, []);
    const concrete = mm.classes.filter(c => !c.isAbstract && m.hasClass(c.name)).map(c => c.name);
    const typed = new Set<string>();
    for (const c of mm.classes) for (const f of m.features(c.name)) if (f.kind === 'containment') typed.add(f.type);
    const below = (k: string): string[] => concrete.filter(c => m.isA(c, k));
    const cands = mm.classes.map(c => c.name).filter(k => typed.has(k) && below(k).length > 0);
    const slots = (k: string) => below(k).flatMap(c => m.features(c).filter(f => f.kind === 'containment'));
    const contains = (a: string, b: string): boolean => slots(a).some(f =>
        !m.isA(f.type, a) && !m.isA(a, f.type) && (m.isA(f.type, b) || m.isA(b, f.type)));
    const dominated = (b: string): boolean => cands.some(a => a !== b && contains(a, b) && !contains(b, a));
    const recursive = (k: string): boolean => slots(k).some(f => m.isA(f.type, k));
    const key = (k: string): number[] => [dominated(k) ? 1 : 0, recursive(k) ? 0 : 1, -below(k).length];
    const order = new Map(cands.map((k, i) => [k, [...key(k), i]]));
    return [...cands].sort((a, b) => {
        const x = order.get(a)!, y = order.get(b)!;
        for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
        return 0;
    });
}

/**
 * The fragments of a parsed and checked `spec` on `mm`; `text`, its source, gives the rule lines. `null` without `control`.
 * `spec` is the parsed one: with `fragment` declarations, it is desugared here, and the core is what the classes without
 * a written fragment are derived from. `tolerate` (P-2026-12-12-2052): codes of the desugarer's errors that do not stop a
 * written fragment from being read; the card editor passes `fragment-unwired`, so a fragment under construction draws.
 */
export function opsemFragments(spec: OpsemSpec, mm: TextMetamodel, text?: string, tolerate?: ReadonlySet<string>): OpsemFragments | null {
    const control = spec.decls.find((d): d is Extract<OpsemDecl, { k: 'control' }> => d.k === 'control')?.cls;
    if (!control) return null;
    const writtenOf = new Map<string, FragmentDecl>();
    for (const d of spec.decls) if (d.k === 'fragment' && !writtenOf.has(d.cls)) writtenOf.set(d.cls, d);
    const sugar = writtenOf.size > 0 ? desugarOpsem(spec, mm) : null;
    const core = sugar ? sugar.spec : spec;
    const startDecl = core.decls.find((d): d is StartDecl => d.k === 'start');
    const attrs = core.decls.filter((d): d is AttrDecl => d.k === 'attr');
    const rules = core.decls.filter((d): d is RuleDecl => d.k === 'rule');
    const m = opsemModel(mm, []);
    const abstract = new Set(mm.classes.filter(c => c.isAbstract).map(c => c.name));
    const isConcrete = (cls: string): boolean => m.hasClass(cls) && !abstract.has(cls);
    const controlTyped = (cls: string) => m.features(cls).filter(f => f.kind === 'containment' && m.isA(f.type, control));
    // P-2026-12-18-0815: optional as R-OPS-69 reads it, the desugarer's `boundsOf`: on a metamodel that states bounds (some
    // feature has a `lower` or an `upper`), a single slot whose `lower` is missing or 0; on one that states none, no slot.
    const boundsStated = mm.classes.some(c => m.features(c.name).some(f => f.lower !== undefined || f.upper !== undefined));
    const optional = (cls: string, feature: string): boolean => {
        const f = boundsStated ? m.features(cls).find(x => x.name === feature) : undefined;
        return f !== undefined && !f.many && (f.lower ?? 0) === 0;
    };
    // The generated `initial` is where a position is entered, no exit: with fragments it is no dashed edge of a derived class.
    const linkAttrs = [...new Set(attrs.filter(a => !a.block && !(sugar && a.name === 'initial')).map(a => a.name))];

    const build = (cls: string, frame: boolean): OpsemFragment => {
        const own = frame ? [] : rules.filter(r => m.isA(cls, r.cls));
        const starts = frame && startDecl !== undefined && m.isA(cls, startDecl.cls);
        const binder = starts ? startDecl!.binder : (rules.find(r => r.cls === cls) ?? own[0])?.binder ?? cls.charAt(0).toLowerCase();
        const x: Obj = { k: 'obj', cls, exact: true, end: { k: 'self' }, text: binder };
        const ev = new Evaluator(m, control, attrs, x, frame, isConcrete, optional, sugar !== null);

        const nodes = new Map<string, OpsemFragNode>();
        const add = (n: OpsemFragNode): void => { if (!nodes.has(n.key)) nodes.set(n.key, n); };
        add({ key: 'I', kind: 'entry', label: '' });
        if (!frame) add({ key: 'self', kind: 'self', label: binder });
        const subs: Obj[] = [];
        for (const f of controlTyped(cls)) {
            if (!f.many) {
                const end: OpsemFragEnd = { k: 'sub', feature: f.name };
                add({ key: opsemFragKey(end), kind: 'sub', label: `${binder}.${f.name}` });
                subs.push({ k: 'obj', cls: f.type, exact: false, end, text: `${binder}.${f.name}` });
                continue;
            }
            const block = `block:${f.name}`;
            add({ key: block, kind: 'block', label: `${binder}.${f.name}` });
            for (const place of ['first', 'element', 'following', 'last'] as const) {
                const end: OpsemFragEnd = { k: 'place', feature: f.name, place };
                add({ key: opsemFragKey(end), kind: 'place', label: place, parent: block });
                if (place === 'element' || place === 'last') subs.push({ k: 'obj', cls: f.type, exact: false, end, text: `${binder}.${f.name}.${place}` });
            }
        }
        const noted = (end: OpsemFragEnd): OpsemFragEnd => {
            // P-2026-12-13-2245: the self exit is captioned bare, as in the text; the binder is implicit inside the fragment.
            if (end.k === 'exit') add({ key: opsemFragKey(end), kind: 'exit', label: end.attr });
            else if (end.k === 'done') add({ key: OPSEM_DONE, kind: 'done', label: OPSEM_DONE });
            else if (end.k === 'ghost') add({ key: opsemFragKey(end), kind: 'ghost', label: end.text });
            return end;
        };
        /** P-2026-12-18-0815: the choice node of an optional slot an arc goes through, keyed by the arc as in a written fragment. */
        const chosen = <T extends { readonly alt?: OpsemFragAlt }>(ends: T[]): T[] => {
            for (const e of ends) {
                if (e.alt?.choice) add({ key: e.alt.choice, kind: 'choice', label: `${binder}.${e.alt.feature} ?` });
            }
            return ends;
        };

        const edges: OpsemFragEdge[] = [];
        const lines: OpsemFragRule[] = [];
        if (starts) {
            const s = startDecl!;
            lines.push({ rule: null, text: `start ${s.cls} ${s.binder} = ${opsemExprText(s.value)}` });
            const targets = chosen(endsOf(ev.ev(s.value, new Map([[s.binder, x]])), true, `choice:rule:${edges.length}`) ?? [{ end: { k: 'ghost', text: opsemExprText(s.value) } as OpsemFragEnd }]);
            for (const t of targets) edges.push({ rule: null, from: { k: 'entry' }, to: noted(t.end), guard: '', ...(t.alt ? { alt: t.alt } : {}), effects: [] });
        }
        for (const r of own) {
            const env = new Map<string, Sym>([[r.binder, x]]);
            const all = conjuncts(r.guard);
            const sides = all.map(pcSide);
            const pcs = sides.filter((s): s is OpsemExpr => s !== null);
            // The source: the value of the one `pc = e` conjunct; none or more than one is a ghost, as in the Model view.
            let from: OpsemFragEnd = { k: 'ghost', text: '?' };
            if (pcs.length === 1) {
                const src = endsOf(ev.ev(pcs[0], env), false);
                if (src && src.length === 1 && !src[0].alt) from = src[0].end;
            }
            const guard = all.filter((_, i) => sides[i] === null)
                .map(c => (precOf(c) < PREC['&'] ? `(${opsemExprText(c)})` : opsemExprText(c))).join(' & ');
            const effects: string[] = [];
            for (const f of r.effects) if (f.k === 'state') effects.push(`${opsemExprText({ k: 'state', target: f.target, name: f.name, at: f.at })} := ${opsemExprText(f.value)}`);
            const pc = r.effects.find(f => f.k === 'pc');
            const targets = pc
                ? chosen(endsOf(ev.ev(pc.value, env), false, `choice:rule:${edges.length}`) ?? [{ end: { k: 'ghost', text: opsemExprText(pc.value) } as OpsemFragEnd }])
                : [{ end: from }];
            noted(from);
            for (const t of targets) {
                edges.push({ rule: r.index, from, to: noted(t.end), guard, ...(t.alt ? { alt: t.alt } : {}), effects, ...(r.span ? { span: r.span } : {}) });
            }
            lines.push({ rule: r.index, text: text !== undefined && r.span ? text.slice(r.span.start, r.span.end) : '', ...(r.span ? { span: r.span } : {}) });
        }

        const links: OpsemFragLink[] = [];
        for (const s of subs) {
            for (const attr of linkAttrs) {
                ev.steps = [];
                const v = ev.call(attr, s) ?? { k: 'ghost', text: `${attr}(${s.text})` };
                const via = ev.steps.join(' · ');
                for (const t of chosen(endsOf(v, frame, `choice:attr:${links.length}`) ?? [])) links.push({ attr, from: s.end, to: noted(t.end), ...(t.alt ? { alt: t.alt } : {}), via });
            }
        }
        return { cls, binder, frame, nodes: [...nodes.values()], edges, links, rules: lines };
    };

    /** A written fragment, read item by item (report §2.2, §3.1, §4.1). */
    const read = (fd: FragmentDecl, frame: boolean): OpsemFragment => {
        const { cls, binder } = fd;
        const slice = (sp: OpsemSpan): string => (text !== undefined ? text.slice(sp.start, sp.end) : '');
        const inside = (sp: OpsemSpan | undefined): boolean => sp !== undefined && fd.span.start <= sp.start && sp.end <= fd.span.end;
        // Errors only: the one warning, `exit-escape`, is about the programs a raise may escape from, not the fragment.
        const problems = sugar!.diagnostics.filter(d => d.severity === 'error' && inside(d.span) && !tolerate?.has(d.code)).map(d => d.message);
        const nodes = new Map<string, OpsemFragNode>();
        const add = (n: OpsemFragNode): void => { if (!nodes.has(n.key)) nodes.set(n.key, n); };
        add({ key: 'I', kind: 'entry', label: '' });
        if (!frame) add({ key: 'self', kind: 'self', label: binder });
        const notRead = (why: readonly string[]): OpsemFragment =>
            ({ cls, binder, frame, nodes: [...nodes.values()].filter(n => n.kind === 'entry' || n.kind === 'self'), edges: [], links: [], rules: [], written: true, unsupported: why });
        if (problems.length > 0) return notRead(problems);

        /** A slot of the fragment, drawn on first mention: a sub-position, or a block with its places. Its `many`. */
        const mention = (feature: string): boolean => {
            const many = m.features(cls).find(f => f.name === feature)?.many ?? false;
            if (!many) { add({ key: opsemFragKey({ k: 'sub', feature }), kind: 'sub', label: `${binder}.${feature}` }); return false; }
            const block = `block:${feature}`;
            add({ key: block, kind: 'block', label: `${binder}.${feature}` });
            for (const place of ['first', 'element', 'following', 'last'] as const) {
                add({ key: opsemFragKey({ k: 'place', feature, place }), kind: 'place', label: place, parent: block });
            }
            return true;
        };
        const noted = (end: OpsemFragEnd): OpsemFragEnd => {
            if (end.k === 'exit' && end.attr !== 'final') add({ key: opsemFragKey(end), kind: 'exit', label: end.attr, named: end.attr });
            else if (end.k === 'exit') add({ key: opsemFragKey(end), kind: 'exit', label: end.attr });
            else if (end.k === 'done') add({ key: OPSEM_DONE, kind: 'done', label: OPSEM_DONE });
            return end;
        };
        const wiring = new Map<string, OpsemFragTarget>();
        for (const item of fd.items) if (item.k === 'arc' && item.source.k === 'final' && !wiring.has(item.source.slot.feature)) wiring.set(item.source.slot.feature, item.target);
        // P-2026-12-18-0816 (R-OPS-75): the slots left by an arc with a guard or effects. The run rests after the part, then
        // takes a step; each such arc is drawn as a step from the slot, with today's shapes. An empty list goes to its last place.
        const leftByStep = new Set(fd.items.flatMap(i => (i.k === 'arc' && i.source.k === 'final' && (i.guard || i.effects.length > 0) ? [i.source.slot.feature] : [])));

        type Ends = { readonly end: OpsemFragEnd; readonly alt?: OpsemFragAlt }[];
        /**
         * Where a target sends the run: ⟦T⟧ of report §3.1, a list slot entered at its first element or, empty, passed through.
         * P-2026-12-16-2202: `x.f ?? T` on a single slot is a choice node `choice`, the key of the edge or link it is drawn on,
         * with the slot present and the ends of `T` when it is null.
         */
        const targetEnds = (t: OpsemFragTarget, seen: ReadonlySet<string> = new Set(), choice?: string): Ends => {
            if (t.k === 'slot' && t.fallback) {
                const feature = t.slot.feature;
                const absent = targetEnds(t.fallback, seen);
                if (mention(feature) || absent.some(e => e.alt)) {
                    problems.push(`the fallback of ${binder}.${feature} is a chain or touches a list: not drawn yet`);
                    return [];
                }
                const key = `choice:${choice ?? feature}`;
                add({ key, kind: 'choice', label: `${binder}.${feature} ?` });
                return [
                    { end: { k: 'sub', feature }, alt: { feature, empty: false, choice: key } },
                    ...absent.map(e => ({ end: e.end, alt: { feature, empty: true, choice: key } })),
                ];
            }
            switch (t.k) {
                case 'done': return [{ end: { k: 'done' } }];
                case 'binder': case 'final':
                    if (frame) { problems.push(`${cls} is a frame, no position: the target '${t.k === 'final' ? 'final' : t.name}' names none`); return []; }
                    return [{ end: t.k === 'final' ? { k: 'exit', attr: 'final' } : { k: 'self' } }];
                case 'exit':
                    // A raise: the run leaves `x` through its named exit, wired by the owner's catch or passed on (report §5).
                    if (frame) { problems.push(`${cls} is a frame, no position: it cannot raise '${t.name}'`); return []; }
                    return [{ end: { k: 'exit', attr: t.name } }];
                case 'slot': {
                    const feature = t.slot.feature;
                    if (!mention(feature)) return [{ end: { k: 'sub', feature } }];
                    const w = wiring.get(feature);
                    // P-2026-12-16-1437: a list not wired yet is entered at its first element alone; where the empty list
                    // goes is what the missing wiring will say (`fragment-unwired`, tolerated only under construction).
                    if (!w) return [{ end: { k: 'place', feature, place: 'first' }, alt: { feature, empty: false } }];
                    const empty: Ends = leftByStep.has(feature) ? [{ end: { k: 'place', feature, place: 'last' } }]
                        : !seen.has(feature) ? targetEnds(w, new Set([...seen, feature])) : [];
                    if (empty.length === 0 || empty.some(e => e.alt)) {
                        problems.push(`the empty ${binder}.${feature} passes through to a target that is itself a list or none: not read yet`);
                        return [];
                    }
                    return [
                        { end: { k: 'place', feature, place: 'first' }, alt: { feature, empty: false } },
                        ...empty.map(e => ({ end: e.end, alt: { feature, empty: true } })),
                    ];
                }
                default: problems.push(`the target '${slice(t.span)}' is not read yet`); return [];
            }
        };
        const guardText = (g: OpsemExpr): string => conjuncts(g).map(c => (precOf(c) < PREC['&'] ? `(${opsemExprText(c)})` : opsemExprText(c))).join(' & ');
        const effectsText = (es: readonly OpsemEffect[]): string[] =>
            es.flatMap(f => (f.k === 'state' ? [`${opsemExprText({ k: 'state', target: f.target, name: f.name, at: f.at })} := ${opsemExprText(f.value)}`] : []));

        // The rule numbers of each item, from the origin map: the numbers of the compiled program.
        const numbers = new Map<number, number[]>();
        for (const [n, o] of sugar!.origin?.rules ?? []) {
            if (o.cls !== cls || !inside(o.span)) continue;
            numbers.set(o.item, [...(numbers.get(o.item) ?? []), n].sort((a, b) => a - b));
        }

        const edges: OpsemFragEdge[] = [];
        const links: OpsemFragLink[] = [];
        const lines: OpsemFragRule[] = [];
        const tests: OpsemFragTest[] = [];
        fd.items.forEach((item, index) => {
            const rs = numbers.get(index) ?? [];
            if (item.k === 'test') {
                const key = `test:${index}`;
                if (rs.length !== 2) { problems.push(`the test at line ${item.at.line} has ${rs.length} rules, not two`); return; }
                tests.push({ key, test: opsemExprText(item.test), span: item.span, testSpan: item.testSpan, rules: { true: rs[0], false: rs[1] } });
                const head = text !== undefined ? text.slice(item.span.start, item.testSpan.end) : '';
                for (const [i, branch] of [item.branches.true, item.branches.false].entries()) {
                    const yes = i === 0;
                    const guard = guardText(yes ? item.test : { k: 'unary', op: '!', arg: item.test, at: item.test.at });
                    const effects = effectsText(branch.effects);
                    const to = branch.target.k === 'binder' ? [{ end: { k: 'self' } as OpsemFragEnd }] : targetEnds(branch.target, undefined, `rule:${edges.length}`);
                    for (const t of to) {
                        edges.push({ rule: rs[i], from: { k: 'self' }, to: noted(t.end), guard, ...(t.alt ? { alt: t.alt } : {}), effects, span: item.span, test: { key, branch: yes } });
                    }
                    lines.push({ rule: rs[i], text: head ? `${head} { ${slice(branch.span)} }` : '', span: item.span });
                }
                return;
            }
            switch (item.source.k) {
                case 'initial': {
                    for (const t of targetEnds(item.target, undefined, `rule:${edges.length}`)) {
                        edges.push({ rule: null, from: { k: 'entry' }, to: noted(t.end), guard: '', ...(t.alt ? { alt: t.alt } : {}), effects: [], span: item.span });
                    }
                    lines.push({ rule: null, text: slice(item.span), span: item.span });
                    return;
                }
                case 'binder': {
                    if (rs.length !== 1) { problems.push(`the step at line ${item.at.line} has ${rs.length} rules, not one`); return; }
                    const guard = item.guard ? guardText(item.guard) : '';
                    const effects = effectsText(item.effects);
                    const to = item.target.k === 'binder' ? [{ end: { k: 'self' } as OpsemFragEnd }] : targetEnds(item.target, undefined, `rule:${edges.length}`);
                    for (const t of to) edges.push({ rule: rs[0], from: { k: 'self' }, to: noted(t.end), guard, ...(t.alt ? { alt: t.alt } : {}), effects, span: item.span });
                    lines.push({ rule: rs[0], text: slice(item.span), span: item.span });
                    return;
                }
                case 'final': {
                    // A wiring is structural: a dashed edge of `final`, never a step (report §2.2). A list flows element to element.
                    const feature = item.source.slot.feature;
                    const many = mention(feature);
                    const via = slice(item.span);
                    const from: OpsemFragEnd = many ? { k: 'place', feature, place: 'last' } : { k: 'sub', feature };
                    // The element-to-element flow is drawn once per list, by its first arc.
                    const firstOfSlot = fd.items.findIndex(i => i.k === 'arc' && i.source.k === 'final' && i.source.slot.feature === feature) === index;
                    if (many && firstOfSlot) links.push({ attr: 'final', from: { k: 'place', feature, place: 'element' }, to: { k: 'place', feature, place: 'following' }, via, span: item.span });
                    if (leftByStep.has(feature)) {
                        // P-2026-12-18-0816: a step out of the position after the part, `[g] / e`, one rule.
                        if (rs.length !== 1) { problems.push(`the arc at line ${item.at.line} has ${rs.length} rules, not one`); return; }
                        const guard = item.guard ? guardText(item.guard) : '';
                        const effects = effectsText(item.effects);
                        for (const t of targetEnds(item.target, undefined, `rule:${edges.length}`)) {
                            edges.push({ rule: rs[0], from, to: noted(t.end), guard, ...(t.alt ? { alt: t.alt } : {}), effects, span: item.span });
                        }
                        lines.push({ rule: rs[0], text: slice(item.span), span: item.span });
                        return;
                    }
                    for (const t of targetEnds(item.target, undefined, `attr:${links.length}`)) links.push({ attr: 'final', from, to: noted(t.end), ...(t.alt ? { alt: t.alt } : {}), via, span: item.span });
                    return;
                }
                case 'exit': {
                    // A catch is structural too: a link of the exit's name from the slot (report §5.5). On a list slot
                    // every element catches it, so it leaves the element and the last place alike.
                    const name = item.source.name;
                    const feature = item.source.slot.feature;
                    const many = mention(feature);
                    const via = slice(item.span);
                    const froms: OpsemFragEnd[] = many
                        ? [{ k: 'place', feature, place: 'element' }, { k: 'place', feature, place: 'last' }]
                        : [{ k: 'sub', feature }];
                    const to = targetEnds(item.target, undefined, `attr:${links.length}`);
                    for (const from of froms) for (const t of to) links.push({ attr: name, from, to: noted(t.end), ...(t.alt ? { alt: t.alt } : {}), via, caught: true, span: item.span });
                    return;
                }
            }
        });
        if (problems.length > 0) return notRead(problems);
        // P-2026-12-16-1112 (R-OPS-57): every control slot is drawn, also one no item mentions yet, so that it can be
        // selected and wired. Appended after the items: a complete card mentions them all and keeps its node order.
        for (const f of controlTyped(cls)) mention(f.name);
        return { cls, binder, frame, nodes: [...nodes.values()], edges, links, rules: lines, written: true, tests };
    };

    const frames: OpsemFragment[] = [];
    const fragments: OpsemFragment[] = [];
    const listed = opsemFragClasses(mm, control);
    const positions = new Set(listed.positions), framed = new Set(listed.frames);
    for (const c of mm.classes) {
        if (!isConcrete(c.name)) continue;
        const fd = writtenOf.get(c.name);
        if (positions.has(c.name)) fragments.push(fd ? read(fd, false) : build(c.name, false));
        else if (fd || framed.has(c.name)) frames.push(fd ? read(fd, true) : build(c.name, true));
    }
    const exits = sugar?.exits ?? [];
    return {
        control, start: startDecl ? { cls: startDecl.cls, binder: startDecl.binder } : null, fragments: [...frames, ...fragments],
        ...(exits.length > 0 ? { exits } : {}),
    };
}

// ── the composition ──────────────────────────────────────────────────────────

/** The fragments instantiated on a model: what `opsemGraph` gives on the same model (R-OPS-13). Pc literals as there. */
export interface OpsemComposition {
    readonly start: string | null;
    readonly edges: readonly { readonly rule: number; readonly id: string; readonly from: string; readonly to: string }[];
    readonly links: readonly { readonly attr: string; readonly from: string; readonly to: string }[];
}

class ComposeError extends Error {}

/**
 * Instantiate `frags` on the M1 `objects` and compose them: one solid edge per rule and conforming position, one dashed
 * edge per attribute and position, every symbolic end resolved on the model. An exit of `o` resolves in the fragment of
 * `o`'s owner, through the dashed edge that leaves `o`'s place there, again while the target is an exit. A missing
 * fragment, link or slot is a failure, never a guess. A named exit (P-2026-12-12-1816) with no link in a written owner
 * passes: it is the owner's own exit of that name, up to a frame or a root, where it is an uncaught exit. A catch is
 * wiring, as in the Model view: no dashed edge of the composition.
 */
export function opsemCompose(frags: OpsemFragments, mm: TextMetamodel, objects: readonly TextObject[]): { readonly composition: OpsemComposition } | { readonly error: string } {
    const m = opsemModel(mm, objects);
    const byCls = new Map(frags.fragments.map(f => [f.cls, f]));
    const cls = (id: string): string => m.objects.get(id)!.cls;
    const fragOf = (id: string): OpsemFragment => {
        const f = byCls.get(cls(id));
        if (!f) throw new ComposeError(`no fragment or frame for ${cls(id)} (${id})`);
        if (f.unsupported?.length) throw new ComposeError(`the fragment of ${cls(id)} is not read: ${f.unsupported[0]}`);
        return f;
    };
    const lit = (id: string): string => {
        if (!m.isA(cls(id), frags.control)) throw new ComposeError(`${id} (${cls(id)}) is no position`);
        return opsemPositionName(id);
    };
    const blockIds = (owner: string, feature: string): string[] => {
        const v = m.objects.get(owner)!.slots[feature];
        return (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && m.objects.has(x));
    };
    /** P-2026-12-16-2202: a single slot holds one id or none, where a list holds an array. */
    const filled = (owner: string, feature: string): number => {
        const v = m.objects.get(owner)!.slots[feature];
        return Array.isArray(v) ? blockIds(owner, feature).length : typeof v === 'string' && m.objects.has(v) ? 1 : 0;
    };
    const altHolds = (owner: string, alt: OpsemFragAlt | undefined): boolean => !alt || (filled(owner, alt.feature) === 0) === alt.empty;
    /** The end `id` sits at in its owner's fragment: a sub-position, or a block's last place or another element. */
    const placeKey = (id: string): string => {
        const p = m.place.get(id)!;
        if (!p.many) return opsemFragKey({ k: 'sub', feature: p.feature });
        const ids = blockIds(p.owner, p.feature);
        return opsemFragKey({ k: 'place', feature: p.feature, place: ids.indexOf(id) === ids.length - 1 ? 'last' : 'element' });
    };

    /**
     * The position the run enters `id` at: `id` itself, unless its fragment has an `initial` edge (a written fragment's
     * `initial -> T` on a position class, report §3.1). Derived fragments of positions have none.
     */
    const enter = (id: string, depth: number): string => {
        const f = byCls.get(cls(id));
        const init = f && !f.frame ? f.edges.filter(e => e.rule === null && e.from.k === 'entry' && altHolds(id, e.alt)) : [];
        if (init.length === 0) return lit(id);
        if (init.length > 1) throw new ComposeError(`the fragment of ${cls(id)} has ${init.length} initial edges on ${id}`);
        return resolve(init[0].to, id, null, depth + 1);
    };

    /**
     * P-2026-12-18-0816 (R-OPS-75): a step of a written fragment that leaves a slot, `sub:f` or the list's last place,
     * starts at the position after the part, which the compiler names `opsemAfterPositionName`; the final of the part,
     * and an empty list of it, end there.
     */
    const stepFrom = (e: OpsemFragEdge): string | null =>
        e.rule !== null && (e.from.k === 'sub' || (e.from.k === 'place' && e.from.place === 'last')) ? e.from.feature : null;
    const leftByStep = (owner: string, feature: string): boolean => {
        const f = byCls.get(cls(owner));
        return !!f?.written && f.edges.some(e => stepFrom(e) === feature);
    };

    const named = new Set(frags.exits ?? []);
    /**
     * The exit `attr` of `obj`, raised by `raiser`: the link of `attr` that leaves obj's place in its owner's fragment.
     * A named exit with no such link passes a written owner that is a position, as the owner's own exit (report §5.5).
     */
    const exitOf = (attr: string, obj: string, raiser: string, depth: number): string => {
        if (depth > 256) throw new ComposeError(`the exit chase from ${obj} does not end`);
        const p = m.place.get(obj);
        if (!p) {
            if (named.has(attr)) throw new ComposeError(`uncaught '${attr}' from ${raiser}: it reaches the root ${obj} (${cls(obj)}) and no fragment catches it`);
            throw new ComposeError(`${obj} has no owner to wire its ${attr}`);
        }
        const key = placeKey(obj);
        const owner = fragOf(p.owner);
        const link = owner.links.find(l => l.attr === attr && opsemFragKey(l.from) === key && altHolds(p.owner, l.alt));
        if (link) return resolve(link.to, p.owner, obj, depth + 1);
        if (attr === 'final' && (!p.many || key === opsemFragKey({ k: 'place', feature: p.feature, place: 'last' })) && leftByStep(p.owner, p.feature)) {
            return opsemAfterPositionName(p.owner, p.feature);
        }
        if (named.has(attr) && owner.frame) {
            throw new ComposeError(`uncaught '${attr}' from ${raiser}: it reaches the frame of ${cls(p.owner)} (${p.owner}) and no fragment catches it`);
        }
        if (named.has(attr) && owner.written) return exitOf(attr, p.owner, raiser, depth + 1);
        throw new ComposeError(`no ${attr} link from ${key} in the fragment of ${cls(p.owner)}`);
    };

    /** `end` on the object `obj` of its fragment; `elem`, the element a link leaves from, gives `following`. */
    const resolve = (end: OpsemFragEnd, obj: string, elem: string | null, depth = 0): string => {
        if (depth > 256) throw new ComposeError(`the exit chase from ${obj} does not end`);
        switch (end.k) {
            case 'self': return lit(obj);
            case 'done': return OPSEM_DONE;
            case 'sub': {
                const v = m.objects.get(obj)!.slots[end.feature];
                const id = Array.isArray(v) ? v[0] : v;
                if (typeof id !== 'string' || !m.objects.has(id)) throw new ComposeError(`${obj}.${end.feature} is empty`);
                return enter(id, depth);
            }
            case 'place': {
                const ids = blockIds(obj, end.feature);
                if (end.place === 'first' && ids.length > 0) return enter(ids[0], depth);
                if (end.place === 'last' && ids.length === 0 && leftByStep(obj, end.feature)) return opsemAfterPositionName(obj, end.feature);
                const i = elem === null ? -1 : ids.indexOf(elem);
                if (end.place === 'following' && i >= 0 && i + 1 < ids.length) return enter(ids[i + 1], depth);
                throw new ComposeError(`the place ${end.place} of ${obj}.${end.feature} names no element`);
            }
            case 'exit': return exitOf(end.attr, obj, obj, depth);
            default: throw new ComposeError(`the ${end.k === 'ghost' ? `ghost ${end.text}` : 'entry'} of ${cls(obj)} cannot be resolved on ${obj}`);
        }
    };

    try {
        const positions = m.preorder.filter(id => m.isA(cls(id), frags.control));
        const edges: { rule: number; id: string; from: string; to: string }[] = [];
        for (const id of positions) {
            for (const e of fragOf(id).edges) {
                if (e.rule === null || !altHolds(id, e.alt)) continue;
                const after = stepFrom(e);
                const from = after !== null && fragOf(id).written ? opsemAfterPositionName(id, after) : resolve(e.from, id, null);
                edges.push({ rule: e.rule, id, from, to: resolve(e.to, id, null) });
            }
        }
        const links: { attr: string; from: string; to: string }[] = [];
        for (const id of positions) {
            const p = m.place.get(id);
            if (!p) continue;
            const key = placeKey(id);
            for (const l of fragOf(p.owner).links) {
                // A named exit is wiring, as in the Model view: a catch, and the link of a derived owner that wires it by
                // hand with `attr E(C x . f)`, which carries no `caught` (P-2026-12-12-1907).
                if (l.caught || named.has(l.attr) || opsemFragKey(l.from) !== key || !altHolds(p.owner, l.alt)) continue;
                links.push({ attr: l.attr, from: lit(id), to: resolve(l.to, p.owner, id) });
            }
        }
        let start: string | null = null;
        if (frags.start) {
            const sc = frags.start.cls;
            const starts = m.preorder.filter(id => m.isA(cls(id), sc));
            if (starts.length !== 1) throw new ComposeError(`the start class ${sc} has ${starts.length} instances, not one`);
            const s = fragOf(starts[0]).edges.filter(e => e.rule === null && altHolds(starts[0], e.alt));
            if (s.length !== 1) throw new ComposeError(`the frame of ${cls(starts[0])} has ${s.length} start edges on ${starts[0]}`);
            start = resolve(s[0].to, starts[0], null);
        }
        return { composition: { start, edges, links } };
    } catch (e) {
        if (e instanceof ComposeError) return { error: e.message };
        throw e;
    }
}
