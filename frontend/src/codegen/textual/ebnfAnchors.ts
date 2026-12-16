/**
 * Rename evidence for an EBNF Apply from the stored text (P-2026-12-11-0030, R-TXT-109; design in
 * docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md §3.3). The last applied text (`_state.textEbnf`) and the
 * edited one are compared token by token: a token of the applied text replaced by one token of the edited text, the
 * tokens on both sides of it unchanged, is a name typed over. When the replaced token is the defining occurrence of an
 * element in the applied text (ebnfInverse.ts `occurrences`) and the new one defines an element of the same kind, by the
 * same way, in the edited text, the first element is renamed to the second: a pre-pair `ebnfDelta` takes before its
 * match by name and structure. Two names swapped give two pre-pairs (R-TXT-110).
 *
 * Both texts are stored, so the evidence outlives the tab, a draft and a reload; Monaco decorations are not read. A rule
 * retyped as a whole, or cut and pasted under another name, leaves no token replaced in place: no evidence, and
 * `ebnfDelta` falls back to the structure as before.
 *
 * R-TXT-126 (P-2026-12-15-1355): a feature named by default stands at its bare non-terminal (`via: 'default'`). That
 * token names the rule as well as the feature, so it is evidence for the feature only when the same token pair also
 * renames the rule's class or enumeration: a use typed over with its rule unchanged changes the type, not a name.
 *
 * Pure: no store, no UI.
 */

import { ebnfTokens } from './ebnfParse';
import type { EbnfToken } from './ebnfParse';
import type { ElementOccurrence } from './ebnfInverse';

/** A text and the source map of its metamodel, as `inverseEbnf` returns it. */
export interface AnchoredText {
    readonly text: string;
    readonly occurrences?: readonly ElementOccurrence[];
}

/**
 * Renames with evidence, new name by old name, both as the record keys them: `C`, `E`; a feature `C.f` to `D.g` and a
 * literal `E.l` to `F.m`, the owner by its name before and after the edit.
 */
export interface RenameAnchors {
    readonly classes: ReadonlyMap<string, string>;
    readonly enumerations: ReadonlyMap<string, string>;
    readonly features: ReadonlyMap<string, string>;
    readonly literals: ReadonlyMap<string, string>;
}

/** Above this many cells the comparison is not run: no evidence, as for a text retyped whole. */
const MAX_CELLS = 4_000_000;

const WORD = /[A-Za-z_][A-Za-z0-9_]*|\d+|\S/g;

/**
 * The tokens of `text` as the parser reads them (ebnfParse.ts `ebnfTokens`), a comment split into its delimiters and
 * the words of its payload: a name typed over inside `(* extends Expr *)` leaves the comment's other tokens unchanged.
 */
export function anchorTokens(text: string): EbnfToken[] {
    const out: EbnfToken[] = [];
    for (const t of ebnfTokens(text)) {
        if (!t.text.startsWith('(*') || !t.text.endsWith('*)') || t.text.length < 4) { out.push(t); continue; }
        out.push({ text: '(*', start: t.start, end: t.start + 2 });
        const payload = t.text.slice(2, -2);
        for (const m of payload.matchAll(WORD)) {
            const start = t.start + 2 + (m.index ?? 0);
            out.push({ text: m[0], start, end: start + m[0].length });
        }
        out.push({ text: '*)', start: t.end - 2, end: t.end });
    }
    return out;
}

/** Above this many pairs of changed rules in one stretch, they are not compared: no evidence. */
const MAX_PAIRS = 40_000;

type Op = { readonly k: 'keep' | 'drop' | 'add'; readonly i: number; readonly j: number };

/** A longest common subsequence of `x` and `y` under `same`, as the walk of keeps, drops and adds; null when too large. */
function align<T>(x: readonly T[], y: readonly T[], same: (a: T, b: T) => boolean): Op[] | null {
    const n = x.length;
    const m = y.length;
    if ((n + 1) * (m + 1) > MAX_CELLS) return null;
    const w = m + 1;
    const L = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) L[i * w + j] = same(x[i], y[j]) ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
    }
    const ops: Op[] = [];
    let i = 0;
    let j = 0;
    while (i < n || j < m) {
        if (i < n && j < m && same(x[i], y[j])) { ops.push({ k: 'keep', i: i++, j: j++ }); continue; }
        if (j >= m || (i < n && L[(i + 1) * w + j] >= L[i * w + j + 1])) ops.push({ k: 'drop', i: i++, j });
        else ops.push({ k: 'add', i, j: j++ });
    }
    return ops;
}

const keptCount = (x: readonly EbnfToken[], y: readonly EbnfToken[]): number => {
    const ops = align(x, y, (a, b) => a.text === b.text);
    return ops ? ops.filter(o => o.k === 'keep').length : 0;
};

/** The tokens of a text cut at every rule head (a name before `::=`): what comes before the first head, then one part per rule. */
function ruleParts(tokens: readonly EbnfToken[]): EbnfToken[][] {
    const out: EbnfToken[][] = [[]];
    tokens.forEach((t, i) => {
        if (tokens[i + 1]?.text === '::=' && out[out.length - 1].length) out.push([]);
        out[out.length - 1].push(t);
    });
    return out.filter(p => p.length);
}

/**
 * The one-for-one replacements inside two parts that stand for one rule: a run of changes that drops one token and adds
 * one, with on each side two kept tokens, the end of the part, or another such replacement.
 */
function replacedIn(x: readonly EbnfToken[], y: readonly EbnfToken[]): { before: EbnfToken; after: EbnfToken }[] {
    const ops = align(x, y, (a, b) => a.text === b.text);
    if (!ops) return [];
    type Run = { readonly keep: number } | { readonly drop: EbnfToken[]; readonly add: EbnfToken[] };
    const runs: Run[] = [];
    for (const o of ops) {
        const last = runs[runs.length - 1];
        if (o.k === 'keep') {
            if (last && 'keep' in last) runs[runs.length - 1] = { keep: last.keep + 1 };
            else runs.push({ keep: 1 });
            continue;
        }
        const hunk = last && 'drop' in last ? last : (runs.push({ drop: [], add: [] }), runs[runs.length - 1] as { drop: EbnfToken[]; add: EbnfToken[] });
        if (o.k === 'drop') hunk.drop.push(x[o.i]);
        else hunk.add.push(y[o.j]);
    }
    const oneForOne = (r: Run | undefined): boolean => !!r && 'drop' in r && r.drop.length === 1 && r.add.length === 1;
    const sideOk = (at: number, step: number): boolean => {
        const r = runs[at];
        if (!r) return true;
        if (!('keep' in r)) return oneForOne(r);
        return r.keep >= 2 || !runs[at + step] || oneForOne(runs[at + step]);
    };
    const out: { before: EbnfToken; after: EbnfToken }[] = [];
    runs.forEach((r, k) => {
        if (oneForOne(r) && sideOk(k - 1, -1) && sideOk(k + 1, 1)) out.push({ before: (r as { drop: EbnfToken[] }).drop[0], after: (r as { add: EbnfToken[] }).add[0] });
    });
    return out;
}

/**
 * The tokens of `a` replaced one for one in `b`. The rules are aligned first, a rule kept when its tokens are the same;
 * in each stretch of changed rules between two kept ones, a rule of `a` stands for the rule of `b` it shares the most
 * tokens with, when each is the other's strict best and they share at least half of the longer. Inside two such rules,
 * a token replaced one for one, with two kept tokens on each side (or the end of the rule, or another replacement), is
 * a replacement. Aligning the rules first keeps a head with its body: a rule inserted next to a renamed one does not
 * take its name.
 */
export function replacedTokens(a: string, b: string): { before: EbnfToken; after: EbnfToken }[] {
    const xs = ruleParts(anchorTokens(a));
    const ys = ruleParts(anchorTokens(b));
    const key = (p: readonly EbnfToken[]): string => p.map(t => t.text).join(' ');
    const ops = align(xs.map(key), ys.map(key), (p, q) => p === q);
    if (!ops) return [];
    const out: { before: EbnfToken; after: EbnfToken }[] = [];
    let gx: number[] = [];
    let gy: number[] = [];
    const flush = (): void => {
        if (gx.length && gy.length && gx.length * gy.length <= MAX_PAIRS) {
            const sim = gx.map(i => gy.map(j => keptCount(xs[i], ys[j])));
            const bestOf = (row: readonly number[]): number => {
                const top = Math.max(...row);
                return row.filter(v => v === top).length === 1 ? row.indexOf(top) : -1;
            };
            gx.forEach((i, r) => {
                const c = bestOf(sim[r]);
                if (c < 0 || bestOf(sim.map(row => row[c])) !== r) return;
                if (sim[r][c] * 2 < Math.max(xs[i].length, ys[gy[c]].length)) return;
                out.push(...replacedIn(xs[i], ys[gy[c]]));
            });
        }
        gx = [];
        gy = [];
    };
    for (const o of ops) {
        if (o.k === 'keep') { flush(); continue; }
        if (o.k === 'drop') gx.push(o.i);
        else gy.push(o.j);
    }
    flush();
    return out.sort((p, q) => p.before.start - q.before.start);
}

/** The renames the replaced tokens of `applied` in `edited` are evidence of; an element claimed twice, either way, has none. */
export function renameAnchors(applied: AnchoredText, edited: AnchoredText): RenameAnchors {
    const at = (occ: readonly ElementOccurrence[] | undefined): Map<string, ElementOccurrence[]> => {
        const m = new Map<string, ElementOccurrence[]>();
        for (const o of occ ?? []) {
            const k = `${o.span.start}:${o.span.end}`;
            m.set(k, [...(m.get(k) ?? []), o]);
        }
        return m;
    };
    const before = at(applied.occurrences);
    const after = at(edited.occurrences);
    const found: Record<ElementOccurrence['element'], [string, string][]> = { class: [], enumeration: [], feature: [], literal: [] };
    if (before.size && after.size) {
        const classifierPairs = new Set<string>();
        const defaults: { pair: [string, string]; tokens: string }[] = [];
        for (const { before: t, after: u } of replacedTokens(applied.text, edited.text)) {
            const bs = before.get(`${t.start}:${t.end}`) ?? [];
            const as = after.get(`${u.start}:${u.end}`) ?? [];
            const tokens = `${t.text}\u0000${u.text}`;
            for (const o of bs) {
                const p = as.filter(q => q.element === o.element && q.via === o.via);
                if (p.length !== 1 || p[0].name === o.name) continue;
                if (o.via === 'default') { defaults.push({ pair: [o.name, p[0].name], tokens }); continue; }
                if (o.element === 'class' || o.element === 'enumeration') classifierPairs.add(tokens);
                found[o.element].push([o.name, p[0].name]);
            }
        }
        for (const d of defaults) if (classifierPairs.has(d.tokens)) found.feature.push(d.pair);
    }
    const unique = (ps: readonly [string, string][]): Map<string, string> => {
        const from = new Map<string, number>();
        const to = new Map<string, number>();
        for (const [f, t] of ps) { from.set(f, (from.get(f) ?? 0) + 1); to.set(t, (to.get(t) ?? 0) + 1); }
        return new Map(ps.filter(([f, t]) => from.get(f) === 1 && to.get(t) === 1));
    };
    return { classes: unique(found.class), enumerations: unique(found.enumeration), features: unique(found.feature), literals: unique(found.literal) };
}
