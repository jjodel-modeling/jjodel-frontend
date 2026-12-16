/**
 * opsemRename: a feature renamed in the metamodel, carried into a JjSem text (R-TXT-126, P-2026-12-15-1355). The text is
 * parsed (opsemParse.ts) and its feature references are resolved with the static types the checker gives them
 * (opsemCheck.ts `featureOf`): `x.f`, a bare `f` inside `eval` (a feature of `self`), the slot of an owner equation
 * `attr g(C x . f)` and the slots `x.f` of a fragment. A reference whose feature is the renamed one, by the class that
 * declares it, is rewritten at its token; a same-named feature of another class is not. A reference whose static class
 * reaches several declaring classes, some renamed and some not, is left and listed (`skipped`). Pure.
 */

import type { TextMetamodel } from '../../codegen/textual/metamodel';
import { opsemModel } from './opsemModel';
import { parseOpsem } from './opsemParse';
import type { OpsemDecl, OpsemDomain, OpsemExpr, OpsemFragBranch, OpsemFragEffect, OpsemFragTarget } from './opsemTypes';
import { OPSEM_PRIMITIVES } from './opsemTypes';

/** A feature renamed: `owner`, the class that declares it, and `from`, its name, both before the rename. */
export interface OpsemFeatureRename {
    readonly owner: string;
    readonly from: string;
    readonly to: string;
}

/** One reference rewritten: its stretch in the text before the rewrite, its 1-based line, that line before and after. */
export interface OpsemRewrite {
    readonly start: number;
    readonly end: number;
    readonly line: number;
    readonly owner: string;
    readonly from: string;
    readonly to: string;
    readonly before: string;
    readonly after: string;
}

/** A reference to a renamed name that cannot be told apart: its static class reaches several declaring classes. */
export interface OpsemRenameSkip {
    readonly start: number;
    readonly line: number;
    readonly name: string;
    readonly owners: readonly string[];
}

export interface OpsemRenameResult {
    readonly text: string;
    readonly rewrites: readonly OpsemRewrite[];
    readonly skipped: readonly OpsemRenameSkip[];
}

type StaticType = { readonly k: 'obj'; readonly cls: string } | { readonly k: 'block'; readonly cls: string } | { readonly k: 'any' };
const ANY: StaticType = { k: 'any' };
const obj = (cls: string): StaticType => ({ k: 'obj', cls });

/** The offset of the word `name` at or after `from`, past spaces, dots and comments; -1 when the next word is another. */
function wordAt(text: string, from: number, name: string): number {
    let i = from;
    for (;;) {
        while (i < text.length && /[\s.]/.test(text[i])) i++;
        if (text.startsWith('--', i)) { while (i < text.length && text[i] !== '\n') i++; continue; }
        break;
    }
    return text.startsWith(name, i) && !/[A-Za-z0-9_]/.test(text[i + name.length] ?? '') ? i : -1;
}

/** The rewrites of `renames` in `text`, a JjSem text over `mm` (the metamodel before the renames). */
export function renameOpsemFeatures(text: string, mm: TextMetamodel, renames: readonly OpsemFeatureRename[]): OpsemRenameResult {
    const byKey = new Map(renames.filter(r => r.from !== r.to).map(r => [`${r.owner}.${r.from}`, r]));
    if (!byKey.size || !text.trim()) return { text, rewrites: [], skipped: [] };
    const renamedNames = new Set([...byKey.values()].map(r => r.from));
    const model = opsemModel(mm, []);
    const { spec } = parseOpsem(text);
    const hits = new Map<number, { end: number; r: OpsemFeatureRename }>();
    const skipped: OpsemRenameSkip[] = [];
    const lineOf = (offset: number): number => text.slice(0, offset).split('\n').length;

    /** The classes that declare a feature `name` of a value of `cls`, and the type the checker gives it; null when none. */
    const resolve = (cls: string, name: string): { owners: string[]; type: StaticType } | null => {
        const owners: string[] = [];
        let type: StaticType | null = null;
        for (const c of model.descendants(cls)) {
            const f = model.features(c).find(x => x.name === name);
            if (!f) continue;
            if (!owners.includes(f.owner)) owners.push(f.owner);
            type ??= f.kind === 'attribute' ? ANY : f.many && f.kind === 'containment' ? { k: 'block', cls: f.type } : obj(f.type);
        }
        return type ? { owners, type } : null;
    };
    /** Records the token at `start` when the feature `name` of a value of `cls` is a renamed one; its static type. */
    const hit = (cls: string, name: string, start: number): StaticType => {
        const found = resolve(cls, name);
        if (!found) return ANY;
        if (start >= 0 && renamedNames.has(name)) {
            const rs = found.owners.map(o => byKey.get(`${o}.${name}`));
            const r = rs[0];
            if (r && rs.every(x => x && x.to === r.to)) hits.set(start, { end: start + name.length, r });
            else if (rs.some(x => x)) skipped.push({ start, line: lineOf(start), name, owners: found.owners });
        }
        return found.type;
    };

    type Scope = { readonly binders: ReadonlyMap<string, StaticType>; readonly selfCls?: string };
    const withBinder = (s: Scope, name: string | undefined, t: StaticType): Scope =>
        (name ? { ...s, binders: new Map([...s.binders, [name, t]]) } : s);
    const known = (cls: string): StaticType => (model.hasClass(cls) ? obj(cls) : ANY);

    const expr = (e: OpsemExpr, s: Scope): StaticType => {
        switch (e.k) {
            case 'self': return s.selfCls ? obj(s.selfCls) : ANY;
            case 'name': {
                const b = s.binders.get(e.name);
                if (b) return b;
                return s.selfCls ? hit(s.selfCls, e.name, e.at.offset) : ANY;
            }
            case 'feature': {
                const t = expr(e.target, s);
                if (OPSEM_PRIMITIVES.includes(e.name)) return e.name === 'first' && t.k === 'block' ? obj(t.cls) : ANY;
                return t.k === 'obj' ? hit(t.cls, e.name, wordAt(text, e.at.offset, e.name)) : ANY;
            }
            case 'state': expr(e.target, s); return ANY;
            case 'call': expr(e.arg, s); return ANY;
            case 'unary': expr(e.arg, s); return ANY;
            case 'binary': expr(e.left, s); expr(e.right, s); return ANY;
            case 'case':
                expr(e.subject, s);
                for (const a of e.arms) expr(a.body, a.lit !== undefined ? s : withBinder(s, a.binder, known(a.cls)));
                if (e.otherwise) expr(e.otherwise, s);
                return ANY;
            default: return ANY;
        }
    };
    const domain = (d: OpsemDomain, s: Scope): void => {
        if (d.k === 'range') { expr(d.lo, s); expr(d.hi, s); } else if (d.k === 'call') expr(d.arg, s);
    };
    const slot = (cls: string, feature: string, end: number): void => { hit(cls, feature, end - feature.length); };
    const effects = (fs: readonly OpsemFragEffect[], s: Scope): void => { for (const f of fs) { expr(f.target, s); expr(f.value, s); } };
    const target = (t: OpsemFragTarget, cls: string, s: Scope): void => {
        if (t.k === 'slot') { slot(cls, t.slot.feature, t.slot.span.end); if (t.fallback) target(t.fallback, cls, s); }
        else if (t.k === 'expr') expr(t.expr, s);
    };
    const branch = (b: OpsemFragBranch, cls: string, s: Scope): void => { target(b.target, cls, s); effects(b.effects, s); };
    const scope = (binders: [string, StaticType][], selfCls?: string): Scope => ({ binders: new Map(binders), ...(selfCls ? { selfCls } : {}) });

    const decl = (d: OpsemDecl): void => {
        switch (d.k) {
            case 'start': expr(d.value, scope([[d.binder, known(d.cls)]])); return;
            case 'state': {
                const s = scope([[d.binder, known(d.cls)]]);
                domain(d.domain, s);
                if (d.init) expr(d.init, s);
                for (const w of d.where) domain(w.domain, scope(w.binder ? [[w.binder, known(w.cls)]] : []));
                return;
            }
            case 'attr': {
                if (d.slot !== undefined) {
                    // `attr g(C x . f [s])`: the slot is the word after the binder's dot (the parser keeps no offset for it).
                    const rest = text.slice(d.at.offset);
                    const head = new RegExp(`^attr\\s+\\w+\\s*\\(\\s*${d.cls}\\s+${d.binder}\\s*\\.\\s*`).exec(rest);
                    const f = model.hasClass(d.cls) ? resolve(d.cls, d.slot) : null;
                    if (head && rest.startsWith(d.slot, head[0].length)) hit(d.cls, d.slot, d.at.offset + head[0].length);
                    const binders: [string, StaticType][] = [[d.binder, known(d.cls)]];
                    if (d.child !== undefined) binders.push([d.child, f?.type.k === 'block' ? obj(f.type.cls) : f?.type ?? ANY]);
                    expr(d.body, scope(binders));
                    return;
                }
                expr(d.body, scope([[d.binder, model.hasClass(d.cls) ? (d.block ? { k: 'block', cls: d.cls } : obj(d.cls)) : ANY]]));
                return;
            }
            case 'eval': expr(d.body, scope(d.binder ? [[d.binder, known(d.cls)]] : [], model.hasClass(d.cls) ? d.cls : undefined)); return;
            case 'rule': {
                const s = scope([[d.binder, known(d.cls)]]);
                expr(d.guard, s);
                for (const f of d.effects) { expr(f.value, s); if (f.k === 'state') expr(f.target, s); }
                return;
            }
            case 'fragment': {
                const s = scope([[d.binder, known(d.cls)]]);
                for (const it of d.items) {
                    if (it.source.k === 'final' || it.source.k === 'exit') slot(d.cls, it.source.slot.feature, it.source.slot.span.end);
                    if (it.k === 'test') {
                        expr(it.test, s);
                        branch(it.branches.true, d.cls, s);
                        branch(it.branches.false, d.cls, s);
                        continue;
                    }
                    target(it.target, d.cls, s);
                    if (it.guard) expr(it.guard, s);
                    effects(it.effects, s);
                }
                return;
            }
            default: return;
        }
    };
    for (const d of spec.decls) decl(d);

    const sorted = [...hits.entries()].sort((a, b) => a[0] - b[0]);
    let out = '';
    let last = 0;
    for (const [start, { end, r }] of sorted) { out += text.slice(last, start) + r.to; last = end; }
    out += text.slice(last);
    const lineText = (t: string, offset: number): string => {
        const a = t.lastIndexOf('\n', offset - 1) + 1;
        const b = t.indexOf('\n', offset);
        return t.slice(a, b < 0 ? t.length : b).trim();
    };
    // An offset of the text moves in `out` by what the rewrites before it added.
    let shift = 0;
    const rewrites: OpsemRewrite[] = sorted.map(([start, { end, r }]) => {
        const w: OpsemRewrite = { start, end, line: lineOf(start), owner: r.owner, from: r.from, to: r.to, before: lineText(text, start), after: lineText(out, start + shift) };
        shift += r.to.length - (end - start);
        return w;
    });
    return { text: out, rewrites, skipped };
}
