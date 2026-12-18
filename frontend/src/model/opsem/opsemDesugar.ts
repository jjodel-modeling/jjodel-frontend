/**
 * opsemDesugar: the fragment form of a semantics rewritten into the core declarations (`attr`, `rule`) between the
 * parse and the check (docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md §3 and §4, P-2026-12-12-0200).
 *
 * Slice S2 covers what Tiny needs: the default initial of a position class, `initial -> T`, steps with guards and
 * effects, `test` items, the wiring `final(x.f) -> T` of single and list slots (a list flows sequentially, an empty
 * list passes through), the frame and `done`. Computed targets `{ e }` get one `fragment-unsupported` diagnostic each
 * and generate nothing. Pure: a spec without fragments comes back as is.
 *
 * Slice S5 (P-2026-12-12-1205, report §5) adds named exits: raising `x -> E` with `E` in the fragment's `raises`, the
 * catch `E(x.f) -> T`, and the implicit pass-through of a position class with a control slot that does not catch `E`.
 * They become one `attr E(K s) = case s.owner of ...` per exit name.
 *
 * Slice S6b (P-2026-12-12-1328, report §3.1 case 1) uses the owner equations of the core (R-OPS-37) where S2 and S5
 * reported `fragment-unsupported`: an owner whose slots are wired to different places gets one `attr final(C x . f)`
 * per wiring and no arm of `final(K s)`, a list slot among them `attr final(C x . f s)` for its elements beside its arm
 * of `final(block K b)`; a catch that the other slots do not share becomes `attr E(C x . f)`, and the slots that pass
 * keep the pass-through arm. A fragment whose slots agree keeps the arm it had: its generated core is unchanged.
 *
 * Slice S6c (P-2026-12-12-1907, report §3.1 case 2) checks a hand-written owner of fragment-style children: its owner
 * equations `attr final(C x . f)` and `attr E(C x . f)` are its wiring, with no generated arm and no implicit pass-through;
 * a control slot it leaves unwired is `owner-unwired`, a fragment class that also writes one is `fragment-style`.
 *
 * The origin map (P-2026-12-12-1050, slice S3) names the fragment item each generated declaration comes from, so a view
 * can show the rule numbers of the compiled program beside the item as written; it changes nothing that is generated.
 */

import { exprKey } from './opsemCheck';
import { opsemModel } from './opsemModel';
import type { OpsemModel } from './opsemModel';
import type { TextMetamodel, TextObject } from '../../codegen/textual/metamodel';
import { OPSEM_FRAGMENT_KEYWORDS, OPSEM_KEYWORDS, opsemIsElse } from './opsemTypes';
import type {
    OpsemArm, OpsemDecl, OpsemDiagnostic, OpsemEffect, OpsemExpr, OpsemFragItem, OpsemFragSlot, OpsemFragTarget, OpsemLoc,
    OpsemSpan, OpsemSpec,
} from './opsemTypes';

type Fragment = Extract<OpsemDecl, { k: 'fragment' }>;
type RuleDecl = Extract<OpsemDecl, { k: 'rule' }>;
type AttrDecl = Extract<OpsemDecl, { k: 'attr' }>;

/** A target and the fallbacks after it, `x.f ?? T ?? ...` in order (P-2026-12-16-2202). */
const targetChain = (t: OpsemFragTarget): OpsemFragTarget[] => (t.k === 'slot' && t.fallback ? [t, ...targetChain(t.fallback)] : [t]);
/** Every target an item writes, the fallbacks included. */
const itemTargets = (i: OpsemFragItem): OpsemFragTarget[] =>
    (i.k === 'test' ? [i.branches.true.target, i.branches.false.target] : [i.target]).flatMap(targetChain);

/**
 * The fragment item a generated declaration comes from: its fragment's class, its index among the items, its span. A
 * pass-through arm of a named exit is written by no item: its origin is the fragment head, `item` -1 (P-2026-12-12-1205).
 */
export interface OpsemFragOrigin {
    readonly cls: string;
    readonly item: number;
    readonly span: OpsemSpan;
}

/** Where the generated declarations come from (P-2026-12-12-1050). Shared equations (the default initial, the list initial) have none. */
export interface OpsemDesugarOrigin {
    /** By rule number of the core (1-based, text order); the two rules of a `test` item share one origin. */
    readonly rules: ReadonlyMap<number, OpsemFragOrigin>;
    /**
     * By `opsemArmKey`: the `initial(C x)` equation of an `initial` item, the arms `C x` of `final(K s)` and
     * `final(block K b)`, and the arms `C x` of `E(K s)` for a named exit `E`, catch or pass-through; by `opsemArmKey`
     * with a slot, each generated owner equation `final(C x . f)` and `E(C x . f)` (P-2026-12-12-1328).
     */
    readonly arms: ReadonlyMap<string, OpsemFragOrigin>;
}

export interface OpsemDesugarResult {
    /** The core spec: fragments replaced by the declarations they generate, everything else in place. */
    readonly spec: OpsemSpec;
    readonly diagnostics: readonly OpsemDiagnostic[];
    /** The origin of each generated rule and arm; empty maps for a spec without fragments. */
    readonly origin?: OpsemDesugarOrigin;
    /**
     * The named exits of the semantics, in the order of their first `raises` (P-2026-12-12-1205): each has a generated
     * attribute of its name, beside the fixed `OPSEM_GENERATED_ATTRS`. Absent or empty when no fragment raises one.
     */
    readonly exits?: readonly string[];
    /**
     * P-2026-12-16-1457: generated attributes that a fragment calls and that have no equation yet, while the slots that
     * would give them one are reported (`fragment-unwired`, `owner-unwired`); the check passes them to `checkOpsem`, so
     * the gap is said once, on the slots. Absent when there is none, or when no such diagnostic says the gap.
     */
    readonly pending?: readonly string[];
}

/**
 * The key of a generated arm in `OpsemDesugarOrigin.arms`: `final Block`, `final block Block`, `initial Program`. With
 * `slot`, the key of a generated owner equation `attr final(For f . body)`: `final For . body` (P-2026-12-12-1328).
 */
export const opsemArmKey = (attr: string, block: boolean, cls: string, slot?: string): string =>
    `${attr}${block ? ' block' : ''} ${cls}${slot !== undefined ? ` . ${slot}` : ''}`;

/** The attribute names the desugarer generates (report §3.1); a hand-written equation of one of them collides. */
export const OPSEM_GENERATED_ATTRS: readonly string[] = ['initial', 'final'];

/**
 * P-2026-12-18-0816 (R-OPS-75): the name the core calls, `after:f(x)`, for the position after the part `x.f` that an arc
 * with a guard or effects leaves. No equation gives it: the compiler makes one `pc` value per object and slot. The colon
 * keeps it out of reach of the author, as no name of the text has one.
 */
export const OPSEM_AFTER_PREFIX = 'after:';
export const opsemAfterName = (feature: string): string => `${OPSEM_AFTER_PREFIX}${feature}`;

/** Rewrite the fragments of `spec` into core declarations against the metamodel `mm`. */
export function desugarOpsem(spec: OpsemSpec, mm: TextMetamodel): OpsemDesugarResult {
    const fragments = spec.decls.filter((d): d is Fragment => d.k === 'fragment');
    if (fragments.length === 0) return { spec, diagnostics: [], origin: { rules: new Map(), arms: new Map() } };
    return new Desugarer(spec, fragments, opsemModel(mm, [])).run();
}

/** The program check of named exits (report §5.3, second check): its errors, and the generic diagnostics they replace. */
export interface OpsemUncaughtExits {
    /** One `exit-uncaught` error per instance of a raising class whose walk of the owners ends without a catch. */
    readonly diagnostics: readonly OpsemDiagnostic[];
    /**
     * Where the compiler reports the same instance with the generic `no-equation` of the generated equation: the place of
     * its `case`, and the owner the walk ended on (absent at a root). The caller drops those, so the instance has one error.
     */
    readonly generic: readonly { readonly line: number; readonly col: number; readonly object?: string }[];
}

/**
 * The check on a program (report §5.3, P-2026-12-12-1205): per instance of a class whose rule raises a named exit `E`
 * (`pc := E(x)`), walk the owners in the model through the arms of the generated `E(K s)`, as the compiler will; an
 * owner with no arm, or no owner at all, leaves `E` uncaught. The error sits on the raising item and names the exit and
 * the instance, with its line in the model when the object carries one. Pure; nothing when `sugar` has no exits.
 */
export function opsemUncaughtExits(sugar: OpsemDesugarResult, mm: TextMetamodel, objects: readonly TextObject[]): OpsemUncaughtExits {
    const exits = sugar.exits ?? [];
    if (exits.length === 0) return { diagnostics: [], generic: [] };
    const m = opsemModel(mm, objects);
    const diagnostics: OpsemDiagnostic[] = [];
    const generic: { line: number; col: number; object?: string }[] = [];
    const rules = sugar.spec.decls.filter((d): d is RuleDecl => d.k === 'rule');
    for (const e of exits) {
        const eq = sugar.spec.decls.find((d): d is AttrDecl => d.k === 'attr' && d.name === e && !d.block && d.slot === undefined);
        if (!eq || eq.body.k !== 'case') continue;
        const { arms, at: caseAt } = eq.body;
        // The owner equations of `E` (P-2026-12-12-1328): one matching the place wins over the arms, as in the compiler.
        const owners = sugar.spec.decls.filter((d): d is AttrDecl => d.k === 'attr' && d.name === e && d.slot !== undefined);
        const passes = (a: { readonly binder?: string; readonly body: OpsemExpr }): boolean =>
            a.body.k === 'call' && a.body.name === e && a.body.arg.k === 'name' && a.body.arg.name === a.binder;
        const seen = new Set<string>();
        for (const r of rules) {
            const raises = r.effects.some(f => f.k === 'pc' && f.value.k === 'call' && f.value.name === e && f.value.arg.k === 'name' && f.value.arg.name === r.binder);
            if (!raises) continue;
            for (const id of m.preorder) {
                if (seen.has(id) || !m.isA(m.objects.get(id)!.cls, r.cls)) continue;
                seen.add(id);
                let cur = id;
                let end: string | undefined;
                let caught = false;
                for (;;) {
                    const place = m.place.get(cur);
                    if (!place) { end = undefined; break; }
                    const ownerCls = m.objects.get(place.owner)!.cls;
                    const byOwner = owners.filter(d => d.slot === place.feature && m.isA(ownerCls, d.cls))
                        .reduce<AttrDecl | undefined>((best, d) => (!best || m.depth(d.cls) > m.depth(best.cls) ? d : best), undefined);
                    const arm = byOwner ?? arms.find(a => a.lit === undefined && m.isA(ownerCls, a.cls));
                    if (!arm) { end = place.owner; break; }
                    if (!passes(arm)) { caught = true; break; }
                    cur = place.owner;
                }
                if (caught) continue;
                const line = (m.objects.get(id) as { readonly line?: unknown }).line;
                const where = typeof line === 'number' ? ` (line ${line} of the model)` : '';
                diagnostics.push({
                    severity: 'error', code: 'exit-uncaught', message: `uncaught '${e}' from ${id}${where}: no enclosing fragment catches it`,
                    line: r.at.line, col: r.at.col, object: id, ...(r.span ? { span: r.span } : {}),
                });
                generic.push({ line: caseAt.line, col: caseAt.col, ...(end !== undefined ? { object: end } : {}) });
            }
        }
    }
    return { diagnostics, generic };
}

/** A wiring `final(x.f) -> T` of a fragment: its slot, whether a list, the target's core, the item and its origin. */
interface Wiring {
    readonly feature: string;
    readonly many: boolean;
    readonly body: OpsemExpr;
    readonly item: OpsemFragItem;
    readonly origin: OpsemFragOrigin;
}

/** One arm of a generated `case <subject>.owner of ...`, with the depth of its class for the sort. */
interface OwnerArm {
    readonly arm: OpsemArm;
    readonly depth: number;
}

class Desugarer {
    private readonly out: OpsemDiagnostic[] = [];
    private readonly control: string | undefined;
    /** The generated binders must not shadow a fragment's binder inside an arm (report §3.3, `s`, `b`, `t`). */
    private readonly s: string;
    private readonly b: string;
    private readonly t: string;
    /** Arms of `attr final(K s) = case s.owner of ...` and of `attr final(block K b) = case b.owner of ...`. */
    private readonly finalArms: OwnerArm[] = [];
    private readonly finalBlockArms: OwnerArm[] = [];
    private finalAt: OpsemLoc | undefined;
    private finalBlockAt: OpsemLoc | undefined;
    /** The named exits, in the order of their first `raises`; per exit, the arms of `attr E(K s) = case s.owner of ...`. */
    private readonly exits: string[] = [];
    private readonly exitArms = new Map<string, OwnerArm[]>();
    /** Per exit, the places that catch it through a generated owner equation `attr E(C x . f)`: class and slot. */
    private readonly exitOwners = new Map<string, { readonly cls: string; readonly feature: string }[]>();
    /** Per fragment, in text order: its `initial` equation and its rules. */
    private readonly generated = new Map<Fragment, OpsemDecl[]>();
    /** The origin of each generated rule, by the rule object before renumbering, and of each generated arm. */
    private readonly ruleOrigin = new Map<RuleDecl, OpsemFragOrigin>();
    private readonly armOrigin = new Map<string, OpsemFragOrigin>();
    /** Whether the metamodel states bounds on any feature, computed on first use. */
    private boundsStated: boolean | undefined;
    /** The names `opsemAfterName(f)` the generated rules call, in the order met (P-2026-12-18-0816). */
    private readonly after = new Set<string>();

    constructor(private readonly spec: OpsemSpec, private readonly fragments: readonly Fragment[], private readonly m: OpsemModel) {
        this.control = spec.decls.find(d => d.k === 'control')?.cls;
        const binders = new Set(fragments.map(f => f.binder));
        const fresh = (base: string): string => {
            if (!binders.has(base)) return base;
            let i = 1;
            while (binders.has(`${base}${i}`)) i++;
            return `${base}${i}`;
        };
        this.s = fresh('s');
        this.b = fresh('b');
        this.t = fresh('t');
        for (const f of fragments) for (const e of f.raises) if (!this.exits.includes(e)) this.exits.push(e);
    }

    private report(code: string, at: OpsemLoc, span: OpsemSpan | undefined, message: string, severity: 'error' | 'warning' = 'error', todo?: string): void {
        this.out.push({ severity, code, message, line: at.line, col: at.col, ...(span ? { span } : {}), ...(todo !== undefined ? { todo } : {}) });
    }

    run(): OpsemDesugarResult {
        if (!this.control) {
            const f = this.fragments[0];
            this.report('fragment-control', f.at, f.head, "the fragment form needs a 'control' declaration: it names the class whose instances are positions");
        }
        this.checkNames();
        const seen = new Map<string, Fragment>();
        for (const f of this.fragments) {
            const earlier = seen.get(f.cls);
            if (earlier) {
                this.report('fragment-duplicate', f.at, f.head, `a second fragment of ${f.cls}: the first is at line ${earlier.at.line}`);
                continue;
            }
            seen.set(f.cls, f);
            if (!this.m.hasClass(f.cls)) {
                this.report('unknown-class', f.at, f.head, `no class '${f.cls}' in the metamodel`);
                continue;
            }
            if (!this.control) continue;
            this.generated.set(f, this.fragment(f));
        }
        if (this.control) this.escapes();
        const rules = new Map<number, OpsemFragOrigin>();
        const decls = this.assemble(rules);
        // P-2026-12-16-1457: `x -> final` before any wiring calls a `final` that nobody declares yet. The missing
        // equation is the unwired slots' to say; with no such diagnostic the check keeps its `unknown-name`.
        const gap = this.out.some(d => d.code === 'fragment-unwired' || d.code === 'owner-unwired');
        // P-2026-12-18-0816: the positions after a part are made by the compiler, so their names have no equation either.
        const pending = [...(gap && !decls.some(d => d.k === 'attr' && d.name === 'final') ? ['final'] : []), ...this.after];
        return {
            spec: { decls }, diagnostics: this.out, origin: { rules, arms: this.armOrigin }, exits: this.exits,
            ...(pending.length > 0 ? { pending } : {}),
        };
    }

    /** F1 (one style per class) and the generated attribute names against the hand-written ones. */
    private checkNames(): void {
        const fragmentOf = new Map(this.fragments.map(f => [f.cls, f]));
        for (const d of this.spec.decls) {
            if (d.k === 'rule' && fragmentOf.has(d.cls)) {
                const f = fragmentOf.get(d.cls)!;
                this.report('fragment-style', d.at, d.span,
                    `${d.cls} has a fragment (line ${f.at.line}) and the hand-written rule ${d.index}: a class is written in one style, fragments or rules`);
            }
            // A hand-written owner wires the final of its slots with `attr final(C x . f)` (P-2026-12-12-1907).
            const ownerWiring = d.k === 'attr' && d.slot !== undefined && (d.name === 'final' || this.exits.includes(d.name));
            if (d.k === 'attr' && OPSEM_GENERATED_ATTRS.includes(d.name) && !(ownerWiring && d.name === 'final')) {
                this.report('fragment-name', d.at, undefined,
                    `the attribute '${d.name}' is generated from the fragments of this semantics: it is not written by hand beside them`);
            }
            if (d.k === 'attr' && ownerWiring && fragmentOf.has(d.cls)) {
                const f = fragmentOf.get(d.cls)!;
                this.report('fragment-style', d.at, undefined,
                    `${d.cls} has a fragment (line ${f.at.line}) and the hand-written owner equation ${d.name}(${d.cls} ${d.binder} . ${d.slot}): a class is written in one style, fragments or rules`);
            }
        }
        this.checkExitNames();
        this.checkHandWired(fragmentOf);
    }

    /**
     * Every control slot of a hand-written class is wired (R-OPS-27, P-2026-12-12-1907): a concrete class that no
     * fragment covers, itself or an ancestor, writes `attr final(C x . f)` for each containment typed by the control
     * class, or an owner equation of an ancestor does. The error sits on the class's first rule or equation, or on the
     * `control` declaration when it has none, and shows the line to write.
     */
    private checkHandWired(fragmentOf: ReadonlyMap<string, Fragment>): void {
        const K = this.control;
        if (!K) return;
        const owners = this.spec.decls.filter((d): d is AttrDecl => d.k === 'attr' && d.name === 'final' && d.slot !== undefined);
        const control = this.spec.decls.find(d => d.k === 'control')!;
        for (const c of this.m.mm.classes) {
            if (c.isAbstract || [...fragmentOf.keys()].some(f => this.m.isA(c.name, f))) continue;
            const first = this.spec.decls.find((d): d is Extract<OpsemDecl, { k: 'rule' | 'attr' | 'eval' }> =>
                (d.k === 'rule' || d.k === 'attr' || d.k === 'eval') && d.cls === c.name);
            const x = first?.binder ?? c.name.charAt(0).toLowerCase();
            for (const feat of this.m.features(c.name)) {
                if (feat.kind !== 'containment' || !this.m.isA(feat.type, K)) continue;
                if (owners.some(d => d.slot === feat.name && this.m.isA(c.name, d.cls))) continue;
                const at = first?.at ?? control.at;
                const span = first?.k === 'rule' ? first.span : undefined;
                const line = `attr final(${c.name} ${x} . ${feat.name}${feat.many ? ' s' : ''}) = ...`;
                this.report('owner-unwired', at, span, `the slot ${x}.${feat.name} of ${c.name} has no wiring: write '${line}'`);
            }
        }
    }

    /**
     * An exit name is the name of a generated attribute (report §5.2): it is no keyword, not `done`, no hand-written
     * attribute or `where` function of the same semantics, and not the binder of a fragment that raises or catches it.
     */
    private checkExitNames(): void {
        const reserved = new Set([...OPSEM_KEYWORDS, ...OPSEM_FRAGMENT_KEYWORDS]);
        const hand = new Map<string, string>();
        for (const d of this.spec.decls) {
            // An owner equation named by an exit is the wiring of that exit (P-2026-12-12-1907), not a clash.
            if (d.k === 'attr' && d.slot === undefined && !hand.has(d.name)) hand.set(d.name, `the hand-written attribute '${d.name}' at line ${d.at.line}`);
            if (d.k === 'state') for (const w of d.where) if (!hand.has(w.name)) hand.set(w.name, `the function '${w.name}' of the where at line ${w.at.line}`);
        }
        const reported = new Set<string>();
        for (const f of this.fragments) {
            for (const e of f.raises) {
                const clash = reserved.has(e) ? `the keyword '${e}'` : hand.get(e) ?? (e === f.binder ? `the binder '${f.binder}' of the fragment` : undefined);
                if (clash && !reported.has(`${f.cls}|${e}`)) {
                    reported.add(`${f.cls}|${e}`);
                    this.report('exit-name', f.at, f.head, `the exit '${e}' of ${f.cls} has the name of ${clash}: an exit is a generated attribute, give it a name of its own`);
                }
            }
            for (const item of f.items) {
                if (item.source.k !== 'exit' || item.source.name !== f.binder || reported.has(`${f.cls}|${f.binder}`)) continue;
                reported.add(`${f.cls}|${f.binder}`);
                this.report('exit-name', item.at, item.span, `the exit '${f.binder}' caught in ${f.cls} has the name of the binder of the fragment: rename one of the two`);
            }
        }
    }

    /**
     * The check on the language (report §5.3), a warning: over the containment graph of the metamodel's concrete classes,
     * from each raising class upward through the owners that pass the exit, breadth first. Reaching a class that gives no
     * arm (the frame, a class with no fragment) or one that nobody contains means a program can leave the exit uncaught;
     * the warning names one shortest such path.
     */
    private escapes(): void {
        const concrete = this.m.mm.classes.filter(c => !c.isAbstract).map(c => c.name);
        // The places that hold a `d`: a concrete class and one of its containments; a catch is per slot (P-2026-12-12-1328).
        const containers = (d: string): { cls: string; feature: string }[] => concrete.flatMap(c => this.m.features(c)
            .filter(x => x.kind === 'containment' && this.m.isA(d, x.type)).map(x => ({ cls: c, feature: x.name })));
        for (const f of this.generated.keys()) {
            // Only what an item raises: an unused `raises` has its own error.
            const raised = new Set(f.items.flatMap(itemTargets).flatMap(t => (t.k === 'exit' ? [t.name] : [])));
            for (const e of f.raises.filter(x => raised.has(x))) {
                const arms = (this.exitArms.get(e) ?? []).map((a, i) => ({ ...a, i })).sort((p, q) => q.depth - p.depth || p.i - q.i);
                const owners = this.exitOwners.get(e) ?? [];
                // The hand-written owner equations of `e` (P-2026-12-12-1907): the most specific one on the slot wins
                // over the arms, as in the compiler; `attr E(C x . f) = E(x)` passes the exit on, any other body catches it.
                const hand = this.spec.decls.filter((d): d is AttrDecl => d.k === 'attr' && d.name === e && d.slot !== undefined);
                const passes = (body: OpsemExpr, binder: string | undefined): boolean =>
                    body.k === 'call' && body.name === e && body.arg.k === 'name' && body.arg.name === binder;
                const kind = (c: string, feature: string): 'pass' | 'catch' | undefined => {
                    if (owners.some(o => o.feature === feature && this.m.isA(c, o.cls))) return 'catch';
                    const byOwner = hand.filter(d => d.slot === feature && this.m.isA(c, d.cls))
                        .reduce<AttrDecl | undefined>((best, d) => (!best || this.m.depth(d.cls) > this.m.depth(best.cls) ? d : best), undefined);
                    if (byOwner) return passes(byOwner.body, byOwner.binder) ? 'pass' : 'catch';
                    const a = arms.find(x => this.m.isA(c, x.arm.cls));
                    if (!a) return undefined;
                    return passes(a.arm.body, a.arm.binder) ? 'pass' : 'catch';
                };
                // One warning per class the exit escapes at, each with a shortest path to it, in the order the walk
                // meets them: an escape through a hand-written owner is not hidden behind the frame (P-2026-12-12-1907).
                const seen = new Set<string>([f.cls]);
                const queue: { cls: string; path: string[] }[] = [{ cls: f.cls, path: [] }];
                const escapes = new Map<string, string[]>();
                while (queue.length > 0) {
                    const { cls, path } = queue.shift()!;
                    const up = containers(cls);
                    if (up.length === 0) { if (!escapes.has(`^${cls}`)) escapes.set(`^${cls}`, path); continue; }
                    for (const { cls: c, feature } of up) {
                        const k = kind(c, feature);
                        if (k === 'catch') continue;
                        if (k === undefined) { if (!escapes.has(c)) escapes.set(c, [...path, c]); continue; }
                        if (!seen.has(c)) { seen.add(c); queue.push({ cls: c, path: [...path, c] }); }
                    }
                }
                for (const escape of escapes.values()) {
                    const through = escape.length > 0 ? ` through ${escape.join(', ')}` : ': no class contains it';
                    this.report('exit-escape', f.at, f.head, `'${e}' can escape from ${f.cls}${through}`, 'warning');
                }
            }
        }
    }

    // ── one fragment ─────────────────────────────────────────────────────────

    private fragment(f: Fragment): OpsemDecl[] {
        const decls: OpsemDecl[] = [];
        const wired = new Set<string>();
        // P-2026-12-18-0816 (R-OPS-75): the slots left by an arc with a guard or effects get the position after the part,
        // made by the compiler; `[else]` is expanded against the other guards of its source.
        const exitsPart = (i: OpsemFragItem): i is Extract<OpsemFragItem, { k: 'arc' }> & { source: { k: 'final' } } => i.k === 'arc' && i.source.k === 'final';
        const afterSlots = new Set(f.items.filter(exitsPart).filter(i => i.guard || i.effects.length > 0).map(i => i.source.slot.feature));
        const guards = this.elseGuards(f);
        /** Per exit name, the catches of this fragment: the slot, the target's core, the item. */
        const catches = new Map<string, { feature: string; body: OpsemExpr; item: OpsemFragItem; origin: OpsemFragOrigin }[]>();
        /** The wirings `final(x.f) -> T` of this fragment, in text order: generated once all are known (P-2026-12-12-1328). */
        const wirings: Wiring[] = [];
        let initialSeen = false;
        for (const [index, item] of f.items.entries()) {
            const origin: OpsemFragOrigin = { cls: f.cls, item: index, span: item.span };
            const unsupported = this.unsupported(item);
            if (unsupported) {
                this.report('fragment-unsupported', item.at, item.span, `${unsupported} not supported yet`);
                continue;
            }
            if (item.source.k === 'binder' && item.source.name !== f.binder) {
                this.report('fragment-binder', item.at, item.source.span, `'${item.source.name}' is not the binder '${f.binder}' of the fragment ${f.cls}`);
                continue;
            }
            if (item.k === 'test') {
                const rs = this.test(f, item);
                for (const r of rs) this.ruleOrigin.set(r, origin);
                decls.push(...rs);
                continue;
            }
            switch (item.source.k) {
                case 'initial': {
                    if (initialSeen) { this.report('fragment-duplicate', item.at, item.span, `a second 'initial' item in the fragment ${f.cls}`); break; }
                    initialSeen = true;
                    const body = this.target(f, item.target, item.at);
                    if (body) {
                        decls.push({ k: 'attr', name: 'initial', block: false, cls: f.cls, binder: f.binder, body, at: item.at });
                        this.armOrigin.set(opsemArmKey('initial', false, f.cls), origin);
                    }
                    break;
                }
                case 'binder': {
                    if (guards.dropped.has(item)) break;
                    const r = this.step(f, item, item.target, guards.of(item), item.effects, item.guardSpan ?? item.source.span);
                    if (r) { this.ruleOrigin.set(r, origin); decls.push(r); }
                    break;
                }
                case 'final': {
                    const slot = item.source.slot;
                    if (afterSlots.has(slot.feature)) {
                        // P-2026-12-18-0816: the slot's final is the position after it; each arc a rule out of that position.
                        if (guards.dropped.has(item)) break;
                        const many = this.slot(f, slot, item.at);
                        if (many === undefined) break;
                        // An arc dropped after an `[else]` error is no sibling: its error is the one to read.
                        const sources = f.items.filter(exitsPart).filter(i => i.source.slot.feature === slot.feature && !guards.dropped.has(i));
                        if (!item.guard && sources.length > 1) {
                            this.report('fragment-unguarded', item.at, item.span,
                                `final(${slot.binder}.${slot.feature}) has ${sources.length} arcs: each carries a guard, or '[else]'`);
                            break;
                        }
                        const at = item.at;
                        const after: OpsemExpr = { k: 'call', name: opsemAfterName(slot.feature), arg: { k: 'name', name: f.binder, at }, at };
                        if (!wired.has(slot.feature)) {
                            wired.add(slot.feature);
                            this.after.add(opsemAfterName(slot.feature));
                            wirings.push({ feature: slot.feature, many, body: after, item, origin });
                        }
                        const r = this.step(f, item, item.target, guards.of(item), item.effects, item.guardSpan ?? item.source.span, after);
                        if (r) { this.ruleOrigin.set(r, origin); decls.push(r); }
                        break;
                    }
                    const many = this.slot(f, slot, item.at);
                    if (many === undefined) break;
                    if (wired.has(slot.feature)) { this.report('fragment-duplicate', item.at, item.span, `a second wiring of final(${slot.binder}.${slot.feature})`); break; }
                    wired.add(slot.feature);
                    const body = this.target(f, item.target, item.at);
                    if (body) wirings.push({ feature: slot.feature, many, body, item, origin });
                    break;
                }
                case 'exit': {
                    const { name, slot } = item.source;
                    if (!this.exits.includes(name)) {
                        this.report('exit-unknown', item.at, item.span, `no fragment raises '${name}': a catch needs a fragment with 'raises ${name}'`);
                        break;
                    }
                    if (this.slot(f, slot, item.at) === undefined) break;
                    const list = catches.get(name) ?? [];
                    if (list.some(c => c.feature === slot.feature)) { this.report('fragment-duplicate', item.at, item.span, `a second catch of ${name}(${slot.binder}.${slot.feature})`); break; }
                    const body = this.target(f, item.target, item.at);
                    if (!body) break;
                    list.push({ feature: slot.feature, body, item, origin });
                    catches.set(name, list);
                    break;
                }
                default: break;
            }
        }
        // A declared exit that no item of its fragment raises is a slip of the pen (report §5.2).
        const raised = new Set(f.items.flatMap(itemTargets).flatMap(t => (t.k === 'exit' ? [t.name] : [])));
        for (const e of f.raises) {
            if (!raised.has(e)) this.report('exit-unused', f.at, f.head, `the fragment ${f.cls} declares 'raises ${e}' and no item of it raises '${e}': write '${f.binder} -> ${e}'`);
        }
        this.wire(f, wirings, decls);
        this.exitArmsOf(f, catches, decls);
        // Every slot of control type is wired (report §10.2 Q3): an unwired one would leave its final undefined.
        for (const feat of this.m.features(f.cls)) {
            if (feat.kind !== 'containment' || !this.m.isA(feat.type, this.control!) || wired.has(feat.name)) continue;
            this.report('fragment-unwired', f.at, f.head, `the slot ${f.binder}.${feat.name} of ${f.cls} has no wiring: write 'final(${f.binder}.${feat.name}) -> ...'`,
                'error', `final(${f.binder}.${feat.name}) -> ...`);
        }
        // P-2026-12-16-1112 (R-OPS-59): a position the run can enter, by default or through an arc to the binder, has a
        // step out of it; with none the run stops there, so an empty fragment does not pass for a finished one.
        if (this.control && this.m.isA(f.cls, this.control)) {
            const step = f.items.some(i => i.k === 'test' || i.source.k === 'binder');
            const targets = f.items.flatMap(itemTargets);
            const entered = !f.items.some(i => i.k === 'arc' && i.source.k === 'initial') || targets.some(t => t.k === 'binder');
            if (!step && entered) {
                this.report('fragment-no-step', f.at, f.head, `the position ${f.binder} of ${f.cls} has no step out of it: write '${f.binder} -> final' or a test`,
                    'error', `${f.binder} -> ...`);
            }
        }
        // P-2026-12-16-1318: the frame a short `start F f` starts in has an initial arc; a long `start F f = e` gives
        // the start itself, and with no `start` the idle bar names what is missing (R-OPS-58).
        const start = this.spec.decls.find((d): d is Extract<OpsemDecl, { k: 'start' }> => d.k === 'start');
        if (start?.short && start.cls === f.cls && this.control && !this.m.isA(f.cls, this.control) && !f.items.some(i => i.k === 'arc' && i.source.k === 'initial')) {
            this.report('fragment-no-initial', f.at, f.head, `the frame ${f.binder} of ${f.cls} has no initial arc: write 'initial -> ...'`,
                'error', 'initial -> ...');
        }
        return decls;
    }

    /** The reason an item is outside this slice, or `undefined`. */
    private unsupported(item: OpsemFragItem): string | undefined {
        for (const t of itemTargets(item)) {
            if (t.k === 'expr') return 'a computed target { e } is';
        }
        return undefined;
    }

    /**
     * The arms of `attr E(K s) = case s.owner of ...` this fragment gives (report §3.1, §5.2): for each exit, its catch,
     * shared by the slots that catch it alike; or, on a position class with a control slot that catches nothing of it,
     * the pass-through `C x: E(x)`. A frame catches or gives no arm. One exit treated two ways across the slots of one
     * owner (P-2026-12-12-1328, report §3.1 (a)): each catch becomes an owner equation `attr E(C x . f) = ⟦T⟧`, pushed
     * on `decls`, and the slots that pass keep the pass-through arm of a position class.
     */
    private exitArmsOf(
        f: Fragment, catches: ReadonlyMap<string, readonly { feature: string; body: OpsemExpr; item: OpsemFragItem; origin: OpsemFragOrigin }[]>,
        decls: OpsemDecl[],
    ): void {
        const slots = this.m.features(f.cls).filter(x => x.kind === 'containment' && this.m.isA(x.type, this.control!));
        const position = this.m.isA(f.cls, this.control!);
        const depth = this.m.depth(f.cls);
        for (const e of this.exits) {
            const cs = catches.get(e) ?? [];
            if (cs.length === 0) {
                if (!position || slots.length === 0) continue;
                const at = f.at;
                const body: OpsemExpr = { k: 'call', name: e, arg: { k: 'name', name: f.binder, at }, at };
                this.pushExitArm(e, { arm: { cls: f.cls, binder: f.binder, body, at }, depth });
                this.armOrigin.set(opsemArmKey(e, false, f.cls), { cls: f.cls, item: -1, span: f.head });
                continue;
            }
            const passing = slots.filter(x => !cs.some(c => c.feature === x.name));
            const other = cs.find(c => exprKey(c.body) !== exprKey(cs[0].body));
            if (passing.length > 0 || other) {
                for (const c of cs) {
                    decls.push({ k: 'attr', name: e, block: false, cls: f.cls, binder: f.binder, slot: c.feature, body: c.body, at: c.item.at });
                    this.armOrigin.set(opsemArmKey(e, false, f.cls, c.feature), c.origin);
                    this.exitOwners.set(e, [...(this.exitOwners.get(e) ?? []), { cls: f.cls, feature: c.feature }]);
                }
                if (passing.length === 0 || !position) continue;
                const at = f.at;
                const body: OpsemExpr = { k: 'call', name: e, arg: { k: 'name', name: f.binder, at }, at };
                this.pushExitArm(e, { arm: { cls: f.cls, binder: f.binder, body, at }, depth });
                this.armOrigin.set(opsemArmKey(e, false, f.cls), { cls: f.cls, item: -1, span: f.head });
                continue;
            }
            const c = cs[0];
            this.pushExitArm(e, { arm: { cls: f.cls, binder: f.binder, body: c.body, at: c.item.at }, depth });
            this.armOrigin.set(opsemArmKey(e, false, f.cls), c.origin);
        }
    }

    private pushExitArm(e: string, arm: OwnerArm): void {
        this.exitArms.set(e, [...(this.exitArms.get(e) ?? []), arm]);
    }

    /** `x.f` of the fragment `C x`: whether the slot is a list, or `undefined` with a diagnostic. */
    private slot(f: Fragment, slot: OpsemFragSlot, at: OpsemLoc): boolean | undefined {
        if (slot.binder !== f.binder) {
            this.report('fragment-binder', at, slot.span, `'${slot.binder}' is not the binder '${f.binder}' of the fragment ${f.cls}`);
            return undefined;
        }
        const feat = this.m.features(f.cls).find(x => x.name === slot.feature);
        if (!feat) {
            this.report('unknown-feature', at, slot.span, `no feature '${slot.feature}' in ${f.cls}`);
            return undefined;
        }
        if (feat.kind !== 'containment' || !this.m.isA(feat.type, this.control!)) {
            this.report('fragment-slot', at, slot.span, `${f.cls}.${slot.feature} is no slot: a slot is a containment typed by the control class ${this.control}`);
            return undefined;
        }
        return feat.many;
    }

    /**
     * The bounds of a slot when the metamodel states bounds (P-2026-12-16-2202): some feature of it has a `lower` or an
     * `upper`, so a missing `lower` reads 0 (the EBNF import writes 1 on a required slot). `undefined` on a metamodel
     * that states none, where no slot is taken for optional.
     */
    private boundsOf(cls: string, feature: string): { lower: number } | undefined {
        if (this.boundsStated === undefined) {
            this.boundsStated = this.m.mm.classes.some(c => this.m.features(c.name).some(x => x.lower !== undefined || x.upper !== undefined));
        }
        if (!this.boundsStated) return undefined;
        const feat = this.m.features(cls).find(x => x.name === feature);
        return feat ? { lower: feat.lower ?? 0 } : undefined;
    }

    /** ⟦T⟧ of report §3.1, or `undefined` with a diagnostic. */
    private target(f: Fragment, t: OpsemFragTarget, at: OpsemLoc): OpsemExpr | undefined {
        const x: OpsemExpr = { k: 'name', name: f.binder, at };
        switch (t.k) {
            case 'binder': return x;
            case 'slot': {
                const many = this.slot(f, t.slot, at);
                if (many === undefined) return undefined;
                const enter: OpsemExpr = { k: 'call', name: 'initial', arg: { k: 'feature', target: x, name: t.slot.feature, at }, at };
                const bounds = this.boundsOf(f.cls, t.slot.feature);
                const name = `${t.slot.binder}.${t.slot.feature}`;
                if (!t.fallback) {
                    // P-2026-12-16-2202: a slot the metamodel says can be absent needs a place to go when it is.
                    if (!many && bounds?.lower === 0) {
                        this.report('fragment-optional', at, t.span,
                            `${name} can be absent: say where to go, '${name} ?? final', or make the slot required (lower bound 1)`,
                            'error', `${name} ?? ...`);
                    }
                    // The rule stays, so a card under construction keeps its numbers; the error stops the compile.
                    return enter;
                }
                if (many) {
                    this.report('fragment-fallback-list', at, t.fallbackSpan,
                        `an empty list goes where final(${name}) goes: drop '?? ...' after ${name}`);
                    return undefined;
                }
                if (bounds && bounds.lower >= 1) {
                    this.report('fragment-fallback-required', at, t.fallbackSpan,
                        `${t.slot.feature} is required (${bounds.lower}..1): the fallback never applies`, 'warning');
                }
                const otherwise = this.target(f, t.fallback, at);
                if (!otherwise) return undefined;
                // ⟦x.f ?? T⟧ = case x.f of K s: initial(s) ; else: ⟦T⟧, folded per object at compile time.
                const s: OpsemExpr = { k: 'name', name: this.s, at };
                return {
                    k: 'case', subject: { k: 'feature', target: x, name: t.slot.feature, at },
                    arms: [{ cls: this.control!, binder: this.s, body: { k: 'call', name: 'initial', arg: s, at }, at }], otherwise, at,
                };
            }
            case 'final': return { k: 'call', name: 'final', arg: x, at };
            case 'done': return { k: 'done', at };
            case 'exit': {
                if (!f.raises.includes(t.name)) {
                    this.report('exit-not-raised', at, t.span, `'${t.name}' is neither the binder '${f.binder}' nor an exit the fragment ${f.cls} raises: write 'fragment ${f.cls} ${f.binder} raises ${t.name}'`);
                    return undefined;
                }
                return { k: 'call', name: t.name, arg: x, at };
            }
            default: return undefined;
        }
    }

    /**
     * `x -> T [g] / E`: `rule C x: pc = x & g -> pc := ⟦T⟧, E`, no `pc :=` when `T` is the binder. With `from`
     * (P-2026-12-18-0816), an arc `final(x.f) -> T [g] / E` out of the position after the part: `pc = from & g`, and
     * `pc := ⟦T⟧` always, the binder included.
     */
    private step(
        f: Fragment, item: OpsemFragItem, t: OpsemFragTarget, g: OpsemExpr | undefined,
        effects: readonly OpsemEffect[], guardSpan: OpsemSpan, from?: OpsemExpr,
    ): RuleDecl | undefined {
        const at = item.at;
        const value = this.target(f, t, at);
        if (!value) return undefined;
        const atPc: OpsemExpr = { k: 'binary', op: '=', left: { k: 'pc', at }, right: from ?? { k: 'name', name: f.binder, at }, at };
        const guard: OpsemExpr = g ? { k: 'binary', op: '&', left: atPc, right: g, at } : atPc;
        const core: OpsemEffect[] = effects.map(e => (e.k === 'state' ? { k: 'state', target: e.target, name: e.name, value: e.value, at: e.at } : e));
        const all: OpsemEffect[] = t.k === 'binder' && !from ? core : [{ k: 'pc', value, at }, ...core];
        return { k: 'rule', index: 0, cls: f.cls, binder: f.binder, guard, effects: all, at, span: item.span, guardSpan };
    }

    /**
     * `[else]` of a fragment (P-2026-12-18-0816, R-OPS-75): per source, the binder or a `final(x.f)`, at most one, and
     * only beside a guarded arc; it becomes `!(g1) & !(g2) & ...` of the other guards of its source. A source whose
     * arcs are all guarded and that has no `[else]` gets the warning `fragment-no-else`: where no guard holds, the run
     * stops there. `of` gives the guard of an arc, `[else]` expanded; `dropped` the arcs left out after an error.
     */
    private elseGuards(f: Fragment): { of: (i: OpsemFragItem) => OpsemExpr | undefined; dropped: ReadonlySet<OpsemFragItem> } {
        type Arc = Extract<OpsemFragItem, { k: 'arc' }>;
        const expanded = new Map<OpsemFragItem, OpsemExpr>();
        const dropped = new Set<OpsemFragItem>();
        const groups = new Map<string, Arc[]>();
        for (const i of f.items) {
            if (i.k !== 'arc') continue;
            const key = i.source.k === 'binder' && i.source.name === f.binder ? f.binder
                : i.source.k === 'final' && i.source.slot.binder === f.binder ? `final(${f.binder}.${i.source.slot.feature})` : undefined;
            if (key !== undefined) groups.set(key, [...(groups.get(key) ?? []), i]);
        }
        const tested = f.items.some(i => i.k === 'test');
        for (const [src, arcs] of groups) {
            const elses = arcs.filter(a => a.guard && opsemIsElse(a.guard));
            const guarded = arcs.filter(a => a.guard && !opsemIsElse(a.guard));
            for (const a of elses.slice(1)) {
                this.report('fragment-else-duplicate', a.at, a.guardSpan, `a second '[else]' from ${src}: at most one per source`);
                dropped.add(a);
            }
            const e = elses[0];
            if (e && guarded.length === 0) {
                this.report('fragment-else-alone', e.at, e.guardSpan,
                    `'[else]' from ${src} has no guarded arc beside it: it holds where no other guard of ${src} does, and there is none`);
                dropped.add(e);
            } else if (e) {
                const at = e.guard!.at;
                const not = (g: OpsemExpr): OpsemExpr => ({ k: 'unary', op: '!', arg: g, at });
                expanded.set(e, guarded.map(a => not(a.guard!)).reduce((l, r) => ({ k: 'binary', op: '&', left: l, right: r, at })));
            } else if (guarded.length > 0 && guarded.length === arcs.length && !(src === f.binder && tested)) {
                const a = guarded[0];
                this.report('fragment-no-else', a.at, a.span, `${src} has guarded arcs and no '[else]': where no guard holds, the run stops there`,
                    'warning', `${src} -> ... [else]`);
            }
        }
        return { of: i => (i.k === 'arc' ? expanded.get(i) ?? i.guard : undefined), dropped };
    }

    /** `x -> test e { true -> T1 / E1 ; false -> T2 / E2 }`: the `true` rule, then the `false` one on `!e`. */
    private test(f: Fragment, item: Extract<OpsemFragItem, { k: 'test' }>): RuleDecl[] {
        const { true: yes, false: no } = item.branches;
        const neg: OpsemExpr = { k: 'unary', op: '!', arg: item.test, at: item.test.at };
        const r1 = this.step(f, item, yes.target, item.test, yes.effects, item.testSpan);
        const r2 = this.step(f, item, no.target, neg, no.effects, item.testSpan);
        return [r1, r2].filter((r): r is RuleDecl => r !== undefined);
    }

    /**
     * The wirings `final(x.f) -> T` of one fragment (report §3.1, §4.1). Slots that agree share one arm `C x` of
     * `final(K s)`, from the first wiring, and a list slot also gives its arm of `final(block K b)`: the core of S2.
     * Slots wired to different places (P-2026-12-12-1328, report §3.1 case 1) get no arm of `final(K s)`: each single
     * slot an owner equation `attr final(C x . f) = ⟦T⟧`, a list slot `attr final(C x . f s) = case s.following of
     * K t: initial(t) ; else: final(x.f)` for its elements beside its block arm. Two list slots to different places
     * would need two block arms for one owner: a block has no owner equation yet.
     */
    private wire(f: Fragment, wirings: readonly Wiring[], decls: OpsemDecl[]): void {
        if (wirings.length === 0) return;
        const own = (w: Wiring): OpsemExpr => {
            const at = w.item.at;
            const x: OpsemExpr = { k: 'name', name: f.binder, at };
            // An element's final is the next element's initial; the last one's is the list's final.
            return !w.many ? w.body : {
                k: 'case', subject: { k: 'feature', target: { k: 'name', name: this.s, at }, name: 'following', at },
                arms: [{ cls: this.control!, binder: this.t, body: { k: 'call', name: 'initial', arg: { k: 'name', name: this.t, at }, at }, at }],
                otherwise: { k: 'call', name: 'final', arg: { k: 'feature', target: x, name: w.feature, at }, at },
                at,
            };
        };
        const depth = this.m.depth(f.cls);
        const lists = wirings.filter(w => w.many);
        const block = (w: Wiring): void => {
            this.finalBlockArms.push({ arm: { cls: f.cls, binder: f.binder, body: w.body, at: w.item.at }, depth });
            this.armOrigin.set(opsemArmKey('final', true, f.cls), w.origin);
            this.finalBlockAt ??= w.item.at;
        };
        const first = own(wirings[0]);
        if (wirings.every(w => exprKey(own(w)) === exprKey(first))) {
            const w = wirings[0];
            this.finalAt ??= w.item.at;
            this.finalArms.push({ arm: { cls: f.cls, binder: f.binder, body: first, at: w.item.at }, depth });
            this.armOrigin.set(opsemArmKey('final', false, f.cls), w.origin);
            if (w.many) block(w);
            return;
        }
        const apart = lists.find(w => exprKey(w.body) !== exprKey(lists[0].body));
        if (apart) {
            this.report('fragment-unsupported', apart.item.at, apart.item.span,
                `${f.cls} wires its list slots ${f.binder}.${lists[0].feature} and ${f.binder}.${apart.feature} to different places: `
                + 'that needs an owner equation of a block, and a block has none yet');
            return;
        }
        for (const w of wirings) {
            decls.push({
                k: 'attr', name: 'final', block: false, cls: f.cls, binder: f.binder, slot: w.feature,
                ...(w.many ? { child: this.s } : {}), body: own(w), at: w.item.at,
            });
            this.armOrigin.set(opsemArmKey('final', false, f.cls, w.feature), w.origin);
        }
        if (lists.length > 0) block(lists[0]);
    }

    // ── the result ───────────────────────────────────────────────────────────

    /** The shared equations: the default initial, the list initial, `final(block K b)`, `final(K s)`. */
    private shared(): AttrDecl[] {
        const K = this.control!;
        const first = this.fragments[0];
        const out: AttrDecl[] = [];
        // The default initial of a position class is the position, unless a fragment of K writes its own.
        const ownOfK = this.fragments.some(f => f.cls === K && f.items.some(i => i.source.k === 'initial'));
        if (!ownOfK) out.push({ k: 'attr', name: 'initial', block: false, cls: K, binder: this.s, body: { k: 'name', name: this.s, at: first.at }, at: first.at });
        if (this.finalBlockAt) {
            // A list's initial is its first element's; an empty list passes through, its initial is its final.
            const at = this.finalBlockAt;
            const b: OpsemExpr = { k: 'name', name: this.b, at };
            out.push({
                k: 'attr', name: 'initial', block: true, cls: K, binder: this.b, at,
                body: {
                    k: 'case', subject: { k: 'feature', target: b, name: 'first', at },
                    arms: [{ cls: K, binder: this.t, body: { k: 'call', name: 'initial', arg: { k: 'name', name: this.t, at }, at }, at }],
                    otherwise: { k: 'call', name: 'final', arg: b, at }, at,
                },
            });
        }
        const owner = (name: string, arms: readonly OwnerArm[], at: OpsemLoc): OpsemExpr => ({
            k: 'case', subject: { k: 'feature', target: { k: 'name', name, at }, name: 'owner', at },
            // `case` takes the first arm the owner conforms to: most specific owner first, then text order.
            arms: arms.map((a, i) => ({ ...a, i })).sort((p, q) => q.depth - p.depth || p.i - q.i).map(a => a.arm), at,
        });
        if (this.finalBlockAt) out.push({ k: 'attr', name: 'final', block: true, cls: K, binder: this.b, body: owner(this.b, this.finalBlockArms, this.finalBlockAt), at: this.finalBlockAt });
        if (this.finalAt) out.push({ k: 'attr', name: 'final', block: false, cls: K, binder: this.s, body: owner(this.s, this.finalArms, this.finalAt), at: this.finalAt });
        // One equation per named exit, at its first arm (text order); with no arm at all, at the first fragment raising it.
        for (const e of this.exits) {
            const arms = this.exitArms.get(e) ?? [];
            const at = arms[0]?.arm.at ?? this.fragments.find(f => f.raises.includes(e))!.at;
            out.push({ k: 'attr', name: e, block: false, cls: K, binder: this.s, body: owner(this.s, arms, at), at });
        }
        return out;
    }

    /**
     * Fragments out, core in, in place; the shared equations where the first fragment was; rules renumbered in text
     * order, and the origin of each generated one written into `rules` under its new number.
     */
    private assemble(rules: Map<number, OpsemFragOrigin>): OpsemDecl[] {
        const decls: OpsemDecl[] = [];
        let sharedDone = false;
        for (const d of this.spec.decls) {
            if (d.k !== 'fragment') { decls.push(d); continue; }
            if (!sharedDone && this.control) { decls.push(...this.shared()); sharedDone = true; }
            decls.push(...(this.generated.get(d) ?? []));
        }
        let index = 0;
        return decls.map(d => {
            if (d.k !== 'rule') return d;
            const renumbered = { ...d, index: ++index };
            const origin = this.ruleOrigin.get(d);
            if (origin) rules.set(renumbered.index, origin);
            return renumbered;
        });
    }
}
