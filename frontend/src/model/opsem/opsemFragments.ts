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
 */

import type { TextMetamodel, TextObject } from '../../codegen/textual/metamodel';
import { OPSEM_DONE, opsemPositionName } from './opsemCompile';
import { opsemModel } from './opsemModel';
import type { OpsemModel } from './opsemModel';
import type { OpsemDecl, OpsemExpr, OpsemSpan, OpsemSpec } from './opsemTypes';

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
    readonly kind: 'entry' | 'self' | 'sub' | 'block' | 'place' | 'exit' | 'done' | 'ghost';
    /** `w`, `w.body`, `k.stmts`, `first`, `next(w)`, the ghost's expression; `''` for I. */
    readonly label: string;
    /** A place's block node. */
    readonly parent?: string;
}

/** Which alternative of `b.first ?? e` an edge is: the block `x.feature` non-empty, or empty. */
export interface OpsemFragAlt {
    readonly feature: string;
    readonly empty: boolean;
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
}

/** A dashed edge: the value of a non-block attribute on a sub-position (R-OPS-14), kept even beside a solid one (R-OPS-15). */
export interface OpsemFragLink {
    readonly attr: string;
    readonly from: OpsemFragEnd;
    readonly to: OpsemFragEnd;
    readonly alt?: OpsemFragAlt;
    /** The equations and the `case` arms the value comes from, for a tooltip. */
    readonly via: string;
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
}

export interface OpsemFragments {
    readonly control: string;
    readonly start: { readonly cls: string; readonly binder: string } | null;
    /** Frames first, then the fragments, each in the metamodel's class order. */
    readonly fragments: readonly OpsemFragment[];
}

// ── the text of an expression ────────────────────────────────────────────────

const PREC: Record<string, number> = { '??': 0, '|': 1, '&': 2, '=': 3, '!=': 3, '<': 3, '<=': 3, '>': 3, '>=': 3, '+': 4, '-': 4, '*': 5 };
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
    /** The two sides of `b.first ?? e`. */
    | { readonly k: 'alts'; readonly alts: readonly { readonly alt: OpsemFragAlt; readonly v: Sym }[] }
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
                return { k: 'alts', alts };
            }
            case 'case': {
                const s = this.ev(e.subject, env);
                if (s.k !== 'obj') return this.ghost(e, env);
                // The first arm whose class the subject conforms to (opsemCompile `ev`, `case`), the same for every class it may have.
                const arm = this.uniform(s, cls => e.arms.find(a => a.lit === undefined && this.m.isA(cls, a.cls)));
                if (!arm) return this.ghost(e, env);
                if (arm.v) {
                    this.steps.push(`case ${opsemExprText(e.subject)} of ${arm.v.cls}${arm.v.binder ? ` ${arm.v.binder}` : ''}: ${opsemExprText(arm.v.body)}`);
                    return this.ev(arm.v.body, new Map([...env, ...(arm.v.binder ? [[arm.v.binder, s] as [string, Sym]] : [])]));
                }
                if (!e.otherwise) return this.ghost(e, env);
                this.steps.push(`case ${opsemExprText(e.subject)} of else: ${opsemExprText(e.otherwise)}`);
                return this.ev(e.otherwise, env);
            }
            default: return NONE;
        }
    }

    /** `t.name`; `undefined` when the classes do not decide it. */
    private feature(t: Sym, name: string): Sym | undefined {
        if (t.k === 'null') return NULL;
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
            return { k: 'obj', cls: f.type, exact: false, end: { k: 'sub', feature: name }, text: `${t.text}.${name}` };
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
                const v = this.call(name, a.v);
                if (!v || v.k === 'alts') return undefined;
                alts.push({ alt: a.alt, v });
            }
            return { k: 'alts', alts };
        }
        let d: AttrDecl | undefined;
        if (arg.k === 'block') {
            d = this.mostSpecific(this.attrs.filter(a => a.name === name && a.block), arg.cls);
        } else if (arg.k === 'obj') {
            const own = this.attrs.filter(a => a.name === name && !a.block);
            const picked = this.uniform(arg, cls => this.mostSpecific(own, cls));
            if (!picked) return undefined;
            d = picked.v;
            // T: the value on `x` depends on its owner, unknown here (R-OPS-22). A frame is no position: it has none.
            if (d && arg.end.k === 'self') return this.frame ? undefined : { k: 'exit', attr: name };
        } else return undefined;
        if (!d) return NONE;
        const key = `${name}|${symKey(arg)}`;
        if (this.inProgress.has(key)) return undefined;
        this.inProgress.add(key);
        try {
            this.steps.push(`${d.name}(${d.block ? 'block ' : ''}${d.cls} ${d.binder})`);
            return this.ev(d.body, new Map([[d.binder, arg]]));
        } finally {
            this.inProgress.delete(key);
        }
    }
}

/** The ends a value stands for, one per alternative; `null` when it is certainly no position. */
function endsOf(v: Sym, frame: boolean): { readonly end: OpsemFragEnd; readonly alt?: OpsemFragAlt }[] | null {
    switch (v.k) {
        case 'obj': return [{ end: v.end.k === 'self' && frame ? { k: 'ghost', text: v.text } : v.end }];
        case 'exit': return [{ end: { k: 'exit', attr: v.attr } }];
        case 'done': return [{ end: { k: 'done' } }];
        case 'block': case 'ghost': return [{ end: { k: 'ghost', text: v.text } }];
        case 'alts': {
            const out: { end: OpsemFragEnd; alt?: OpsemFragAlt }[] = [];
            for (const a of v.alts) for (const i of endsOf(a.v, frame) ?? []) out.push({ end: i.end, alt: a.alt });
            return out.length ? out : null;
        }
        default: return null;
    }
}

/** The fragments of a parsed and checked `spec` on `mm`; `text`, its source, gives the rule lines. `null` without `control`. */
export function opsemFragments(spec: OpsemSpec, mm: TextMetamodel, text?: string): OpsemFragments | null {
    const control = spec.decls.find((d): d is Extract<OpsemDecl, { k: 'control' }> => d.k === 'control')?.cls;
    if (!control) return null;
    const startDecl = spec.decls.find((d): d is StartDecl => d.k === 'start');
    const attrs = spec.decls.filter((d): d is AttrDecl => d.k === 'attr');
    const rules = spec.decls.filter((d): d is RuleDecl => d.k === 'rule');
    const m = opsemModel(mm, []);
    const abstract = new Set(mm.classes.filter(c => c.isAbstract).map(c => c.name));
    const isConcrete = (cls: string): boolean => m.hasClass(cls) && !abstract.has(cls);
    const controlTyped = (cls: string) => m.features(cls).filter(f => f.kind === 'containment' && m.isA(f.type, control));
    const linkAttrs = [...new Set(attrs.filter(a => !a.block).map(a => a.name))];

    const build = (cls: string, frame: boolean): OpsemFragment => {
        const own = frame ? [] : rules.filter(r => m.isA(cls, r.cls));
        const starts = frame && startDecl !== undefined && m.isA(cls, startDecl.cls);
        const binder = starts ? startDecl!.binder : (rules.find(r => r.cls === cls) ?? own[0])?.binder ?? cls.charAt(0).toLowerCase();
        const x: Obj = { k: 'obj', cls, exact: true, end: { k: 'self' }, text: binder };
        const ev = new Evaluator(m, control, attrs, x, frame, isConcrete);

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
            if (end.k === 'exit') add({ key: opsemFragKey(end), kind: 'exit', label: `${end.attr}(${binder})` });
            else if (end.k === 'done') add({ key: OPSEM_DONE, kind: 'done', label: OPSEM_DONE });
            else if (end.k === 'ghost') add({ key: opsemFragKey(end), kind: 'ghost', label: end.text });
            return end;
        };

        const edges: OpsemFragEdge[] = [];
        const lines: OpsemFragRule[] = [];
        if (starts) {
            const s = startDecl!;
            lines.push({ rule: null, text: `start ${s.cls} ${s.binder} = ${opsemExprText(s.value)}` });
            const targets = endsOf(ev.ev(s.value, new Map([[s.binder, x]])), true) ?? [{ end: { k: 'ghost', text: opsemExprText(s.value) } as OpsemFragEnd }];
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
                ? endsOf(ev.ev(pc.value, env), false) ?? [{ end: { k: 'ghost', text: opsemExprText(pc.value) } as OpsemFragEnd }]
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
                for (const t of endsOf(v, frame) ?? []) links.push({ attr, from: s.end, to: noted(t.end), ...(t.alt ? { alt: t.alt } : {}), via });
            }
        }
        return { cls, binder, frame, nodes: [...nodes.values()], edges, links, rules: lines };
    };

    const frames: OpsemFragment[] = [];
    const fragments: OpsemFragment[] = [];
    for (const c of mm.classes) {
        if (!isConcrete(c.name)) continue;
        if (m.isA(c.name, control)) fragments.push(build(c.name, false));
        else if (controlTyped(c.name).length > 0) frames.push(build(c.name, true));
    }
    return { control, start: startDecl ? { cls: startDecl.cls, binder: startDecl.binder } : null, fragments: [...frames, ...fragments] };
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
 * fragment, link or slot is a failure, never a guess.
 */
export function opsemCompose(frags: OpsemFragments, mm: TextMetamodel, objects: readonly TextObject[]): { readonly composition: OpsemComposition } | { readonly error: string } {
    const m = opsemModel(mm, objects);
    const byCls = new Map(frags.fragments.map(f => [f.cls, f]));
    const cls = (id: string): string => m.objects.get(id)!.cls;
    const fragOf = (id: string): OpsemFragment => {
        const f = byCls.get(cls(id));
        if (!f) throw new ComposeError(`no fragment or frame for ${cls(id)} (${id})`);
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
    const altHolds = (owner: string, alt: OpsemFragAlt | undefined): boolean => !alt || (blockIds(owner, alt.feature).length === 0) === alt.empty;
    /** The end `id` sits at in its owner's fragment: a sub-position, or a block's last place or another element. */
    const placeKey = (id: string): string => {
        const p = m.place.get(id)!;
        if (!p.many) return opsemFragKey({ k: 'sub', feature: p.feature });
        const ids = blockIds(p.owner, p.feature);
        return opsemFragKey({ k: 'place', feature: p.feature, place: ids.indexOf(id) === ids.length - 1 ? 'last' : 'element' });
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
                return lit(id);
            }
            case 'place': {
                const ids = blockIds(obj, end.feature);
                if (end.place === 'first' && ids.length > 0) return lit(ids[0]);
                const i = elem === null ? -1 : ids.indexOf(elem);
                if (end.place === 'following' && i >= 0 && i + 1 < ids.length) return lit(ids[i + 1]);
                throw new ComposeError(`the place ${end.place} of ${obj}.${end.feature} names no element`);
            }
            case 'exit': {
                // The owner's fragment wires the exit: the link of `attr` that leaves obj's place there.
                const p = m.place.get(obj);
                if (!p) throw new ComposeError(`${obj} has no owner to wire its ${end.attr}`);
                const key = placeKey(obj);
                const link = fragOf(p.owner).links.find(l => l.attr === end.attr && opsemFragKey(l.from) === key && altHolds(p.owner, l.alt));
                if (!link) throw new ComposeError(`no ${end.attr} link from ${key} in the fragment of ${cls(p.owner)}`);
                return resolve(link.to, p.owner, obj, depth + 1);
            }
            default: throw new ComposeError(`the ${end.k === 'ghost' ? `ghost ${end.text}` : 'entry'} of ${cls(obj)} cannot be resolved on ${obj}`);
        }
    };

    try {
        const positions = m.preorder.filter(id => m.isA(cls(id), frags.control));
        const edges: { rule: number; id: string; from: string; to: string }[] = [];
        for (const id of positions) {
            for (const e of fragOf(id).edges) {
                if (e.rule === null || !altHolds(id, e.alt)) continue;
                edges.push({ rule: e.rule, id, from: resolve(e.from, id, null), to: resolve(e.to, id, null) });
            }
        }
        const links: { attr: string; from: string; to: string }[] = [];
        for (const id of positions) {
            const p = m.place.get(id);
            if (!p) continue;
            const key = placeKey(id);
            for (const l of fragOf(p.owner).links) {
                if (opsemFragKey(l.from) !== key || !altHolds(p.owner, l.alt)) continue;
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
