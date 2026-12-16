/**
 * opsemCheck: the static checks of a specification against a metamodel, before any M1 model (memo §5): unknown
 * classes, features, state variables and names; `pc`, `eval` and state reads where the level forbids them; navigation
 * misuse known from the static class; one control and one start; a guard that never reads `pc`; a double write in one
 * rule; duplicate equations; features that a navigation primitive shadows. The checks that need the model (cycles,
 * missing equations, positions, domains, nondeterminism, stuck positions) are the compiler's. Pure.
 */

import type { TextMetamodel } from '../../codegen/textual/metamodel';
import { opsemModel } from './opsemModel';
import type { OpsemModel } from './opsemModel';
import type { OpsemDecl, OpsemDiagnostic, OpsemDomain, OpsemExpr, OpsemLoc, OpsemSpec } from './opsemTypes';
import { OPSEM_PRIMITIVES } from './opsemTypes';

/** What the checker knows of a value: an object of a class, a block of a class, or nothing. */
type StaticType = { readonly k: 'obj'; readonly cls: string } | { readonly k: 'block'; readonly cls: string } | { readonly k: 'any' };
const ANY: StaticType = { k: 'any' };

type Level = 'static' | 'eval' | 'rule';

interface Scope {
    readonly level: Level;
    readonly binders: ReadonlyMap<string, StaticType>;
    /** The class of `self`, inside an `eval`. */
    readonly selfCls?: string;
    /** The domain functions of the enclosing `where`, inside a domain. */
    readonly domainFns?: ReadonlySet<string>;
}

/** Does the expression read `pc` anywhere? */
export function readsPc(e: OpsemExpr): boolean {
    switch (e.k) {
        case 'pc': return true;
        case 'feature': case 'state': return readsPc(e.target);
        case 'call': return readsPc(e.arg);
        case 'unary': return readsPc(e.arg);
        case 'binary': return readsPc(e.left) || readsPc(e.right);
        case 'case': return readsPc(e.subject) || e.arms.some(a => readsPc(a.body)) || (e.otherwise ? readsPc(e.otherwise) : false);
        default: return false;
    }
}

/** The expression without its locations, as a key. */
export function exprKey(e: OpsemExpr): string {
    return JSON.stringify(e, (k, v) => (k === 'at' ? undefined : v));
}

/**
 * `pending` (P-2026-12-16-1457): the generated attributes that `desugarOpsem` gives as pending, called and with no
 * equation while the slots that would give them one are reported unwired; a call to one is no `unknown-name`.
 */
export function checkOpsem(spec: OpsemSpec, mm: TextMetamodel, pending: readonly string[] = []): OpsemDiagnostic[] {
    const model = opsemModel(mm, []);
    const out: OpsemDiagnostic[] = [];
    const report = (code: string, at: OpsemLoc, message: string, severity: 'error' | 'warning' = 'error'): void => {
        out.push({ severity, code, message, line: at.line, col: at.col });
    };
    const attrNames = new Set(spec.decls.flatMap(d => (d.k === 'attr' ? [d.name] : [])));
    const states = spec.decls.filter((d): d is Extract<OpsemDecl, { k: 'state' }> => d.k === 'state');

    const knownClass = (cls: string, at: OpsemLoc): boolean => {
        if (model.hasClass(cls)) return true;
        report('unknown-class', at, `no class '${cls}' in the metamodel`);
        return false;
    };

    /** A feature of `cls` or of one of its subclasses (a value of `cls` may be of a subclass). */
    const featureOf = (m: OpsemModel, cls: string, name: string): StaticType | null => {
        for (const c of m.descendants(cls)) {
            const f = m.features(c).find(x => x.name === name);
            if (!f) continue;
            if (f.kind === 'attribute') return ANY;
            return f.many && f.kind === 'containment' ? { k: 'block', cls: f.type } : { k: 'obj', cls: f.type };
        }
        return null;
    };

    const expr = (e: OpsemExpr, s: Scope): StaticType => {
        switch (e.k) {
            case 'int': case 'bool': case 'done': return ANY;
            case 'pc':
                if (s.level === 'static') report('misplaced', e.at, "'pc' is read only in rules and eval");
                return ANY;
            case 'self':
                if (!s.selfCls) { report('misplaced', e.at, "'self' is bound only inside eval"); return ANY; }
                return { k: 'obj', cls: s.selfCls };
            case 'name': {
                const b = s.binders.get(e.name);
                if (b) return b;
                if (s.selfCls) {
                    const f = featureOf(model, s.selfCls, e.name);
                    if (f) return f;
                }
                report('unknown-name', e.at, `'${e.name}' is no binder${s.selfCls ? ` and no feature of ${s.selfCls}` : ''}`);
                return ANY;
            }
            case 'feature': {
                const t = expr(e.target, s);
                if (OPSEM_PRIMITIVES.includes(e.name)) {
                    const onBlock = e.name === 'first' || e.name === 'owner';
                    const onObject = e.name !== 'first';
                    if (t.k === 'block' && !onBlock) report('navigation', e.at, `'.${e.name}' applies to an object, not to a block`);
                    if (t.k === 'obj' && !onObject) report('navigation', e.at, `'.${e.name}' applies to a block, not to an object`);
                    if (e.name === 'first' && t.k === 'block') return { k: 'obj', cls: t.cls };
                    return ANY;
                }
                if (t.k === 'block') { report('navigation', e.at, `a block has no feature '${e.name}' (only first and owner)`); return ANY; }
                if (t.k === 'obj') {
                    const f = featureOf(model, t.cls, e.name);
                    if (!f) { report('unknown-feature', e.at, `no feature '${e.name}' in ${t.cls} or its subclasses`); return ANY; }
                    return f;
                }
                return ANY;
            }
            case 'state': {
                if (s.level === 'static') report('misplaced', e.at, `'.[${e.name}]' is read only in rules and eval`);
                const t = expr(e.target, s);
                const declared = states.filter(d => d.name === e.name);
                const fits = t.k === 'obj' ? declared.some(d => model.isA(t.cls, d.cls) || model.isA(d.cls, t.cls)) : declared.length > 0;
                if (!fits) report('unknown-state', e.at, `no state '${e.name}' declared${t.k === 'obj' ? ` for ${t.cls}` : ''}`);
                return ANY;
            }
            case 'call': {
                expr(e.arg, s);
                if (e.name === 'eval') {
                    if (s.level === 'static') report('misplaced', e.at, "'eval' is called only in rules and eval");
                } else if (!attrNames.has(e.name) && !s.domainFns?.has(e.name) && !pending.includes(e.name)) {
                    report('unknown-name', e.at, `no attribute '${e.name}'`);
                }
                return ANY;
            }
            case 'unary': expr(e.arg, s); return ANY;
            case 'binary': expr(e.left, s); expr(e.right, s); return ANY;
            case 'case': {
                expr(e.subject, s);
                for (const a of e.arms) {
                    if (a.lit !== undefined) { expr(a.body, s); continue; }
                    const known = knownClass(a.cls, a.at);
                    const binders = new Map(s.binders);
                    if (a.binder) binders.set(a.binder, known ? { k: 'obj', cls: a.cls } : ANY);
                    expr(a.body, { ...s, binders });
                }
                if (e.otherwise) expr(e.otherwise, s);
                return ANY;
            }
        }
    };

    const domain = (d: OpsemDomain, s: Scope): void => {
        if (d.k === 'bool') return;
        if (d.k === 'range') { expr(d.lo, s); expr(d.hi, s); return; }
        if (!s.domainFns?.has(d.name)) report('unknown-name', d.at, `no domain function '${d.name}' in the where of this state`);
        expr(d.arg, s);
    };

    const scope = (level: Level, binders: [string, StaticType][], extra: Partial<Scope> = {}): Scope => ({ level, binders: new Map(binders), ...extra });
    const objType = (cls: string, known: boolean): StaticType => (known ? { k: 'obj', cls } : ANY);

    const seenEquations = new Map<string, OpsemLoc>();
    const duplicate = (key: string, at: OpsemLoc, what: string): void => {
        if (seenEquations.has(key)) report('duplicate-equation', at, `${what} is already defined at line ${seenEquations.get(key)!.line}`);
        else seenEquations.set(key, at);
    };

    for (const d of spec.decls) {
        switch (d.k) {
            case 'control': knownClass(d.cls, d.at); break;
            case 'start': {
                const known = knownClass(d.cls, d.at);
                expr(d.value, scope('static', [[d.binder, objType(d.cls, known)]]));
                break;
            }
            case 'state': {
                const known = knownClass(d.cls, d.at);
                const fns = new Set(d.where.map(w => w.name));
                const s = scope('static', [[d.binder, objType(d.cls, known)]], { domainFns: fns });
                domain(d.domain, s);
                if (d.init) expr(d.init, scope('static', [[d.binder, objType(d.cls, known)]]));
                for (const w of d.where) {
                    duplicate(`domain ${d.name} ${w.name}(${w.cls})`, w.at, `domain function ${w.name}(${w.cls})`);
                    const wk = knownClass(w.cls, w.at);
                    domain(w.domain, scope('static', w.binder ? [[w.binder, objType(w.cls, wk)]] : [], { domainFns: fns }));
                }
                // An earlier declaration of the same state on a class that overlaps this one (the same class, an
                // ancestor or a descendant) would give one M1 instance two variables with one name.
                const earlier = states.slice(0, states.indexOf(d)).find(x => x.name === d.name && (model.isA(x.cls, d.cls) || model.isA(d.cls, x.cls)));
                if (earlier) report('duplicate-equation', d.at, `state '${d.name}' of ${d.cls} overlaps the one of ${earlier.cls} at line ${earlier.at.line}`);
                break;
            }
            case 'attr': {
                const known = knownClass(d.cls, d.at);
                if (d.slot !== undefined) {
                    // An owner equation (P-2026-12-12-1305): the slot is a containment of the class, own or inherited;
                    // the owner binds as the class, the child as the type of the slot, an object even in a list slot.
                    duplicate(`attr ${d.name}(${d.cls} . ${d.slot})`, d.at, `attribute ${d.name}(${d.cls} . ${d.slot})`);
                    const f = known ? model.features(d.cls).find(x => x.name === d.slot) : undefined;
                    if (known && !f) report('unknown-feature', d.at, `no feature '${d.slot}' in ${d.cls}`);
                    if (f && f.kind !== 'containment') report('not-containment', d.at, `${d.cls}.${d.slot} is ${f.kind === 'attribute' ? 'an attribute' : 'a reference'}, not a containment`);
                    const childType: StaticType = f?.kind === 'containment' ? { k: 'obj', cls: f.type } : ANY;
                    const binders: [string, StaticType][] = [[d.binder, objType(d.cls, known)]];
                    if (d.child !== undefined) binders.push([d.child, childType]);
                    expr(d.body, scope('static', binders));
                    break;
                }
                duplicate(`attr ${d.name}(${d.block ? 'block ' : ''}${d.cls})`, d.at, `attribute ${d.name}(${d.block ? 'block ' : ''}${d.cls})`);
                expr(d.body, scope('static', [[d.binder, known ? (d.block ? { k: 'block', cls: d.cls } : { k: 'obj', cls: d.cls }) : ANY]]));
                break;
            }
            case 'eval': {
                const known = knownClass(d.cls, d.at);
                duplicate(`eval ${d.cls}`, d.at, `eval of ${d.cls}`);
                expr(d.body, scope('eval', d.binder ? [[d.binder, objType(d.cls, known)]] : [], known ? { selfCls: d.cls } : {}));
                break;
            }
            case 'rule': {
                const known = knownClass(d.cls, d.at);
                const s = scope('rule', [[d.binder, objType(d.cls, known)]]);
                expr(d.guard, s);
                if (!readsPc(d.guard)) report('guard-without-pc', d.guard.at, `the guard of rule ${d.index} never reads pc: it would fire at every position`);
                const written = new Set<string>();
                for (const f of d.effects) {
                    expr(f.value, s);
                    let key = 'pc';
                    if (f.k === 'state') {
                        expr({ k: 'state', target: f.target, name: f.name, at: f.at }, s);
                        key = `${exprKey(f.target)}.[${f.name}]`;
                    }
                    if (written.has(key)) report('double-write', f.at, `rule ${d.index} assigns ${f.k === 'pc' ? 'pc' : `.[${f.name}]`} twice`);
                    written.add(key);
                }
                break;
            }
        }
    }

    const count = (k: OpsemDecl['k']): OpsemDecl[] => spec.decls.filter(d => d.k === k);
    const origin: OpsemLoc = { line: 1, col: 1, offset: 0 };
    for (const k of ['control', 'start'] as const) {
        const ds = count(k);
        if (ds.length === 0) report('control', origin, `no '${k}' declaration`);
        for (const d of ds.slice(1)) report('control', d.at, `a second '${k}' declaration`);
    }

    for (const c of mm.classes) {
        for (const f of [...(c.attributes ?? []), ...(c.references ?? [])]) {
            if (OPSEM_PRIMITIVES.includes(f.name)) {
                report('shadowed-primitive', origin, `${c.name}.${f.name} is shadowed by the navigation primitive '.${f.name}'`, 'warning');
            }
        }
    }
    return out.sort((a, b) => a.line - b.line || a.col - b.col);
}
