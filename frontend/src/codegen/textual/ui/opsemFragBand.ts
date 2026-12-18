/**
 * The band of a fragment card (R-OPS-78, P-2026-12-18-1351): the EBNF rule of the card's class, cut from the current
 * grammar, in the runs the view draws (a feature name set apart), split into the top-level items the band wraps between.
 * Pure: the view passes the texts, this file only reads them with `parseEbnf`.
 */

import { isEbnfRule, parseEbnf } from '../ebnfParse';
import type { EbnfNode, EbnfRule } from '../ebnfParse';
import type { TextMetamodel } from '../metamodel';
import type { OpsemSpec } from '../../../model/opsem/opsemTypes';

/** A piece of the rule's text; `feat` when it is the name of a feature (`cond` of `cond=Expr_`). */
export interface OpsemBandRun {
    readonly text: string;
    readonly feat?: boolean;
}

/** The rule as the band draws it: its items in order, each a run list that never breaks; the band breaks between them. */
export interface OpsemBandRule {
    readonly name: string;
    readonly items: readonly (readonly OpsemBandRun[])[];
}

/** The rule's text in one line, as the band shows it unwrapped (the tests compare against it). */
export const opsemBandText = (r: OpsemBandRule): string => r.items.map(i => i.map(x => x.text).join('')).join(' ');

type Range = { readonly start: number; readonly end: number };

/** A text read once: the rules by name, or `null` when it does not parse. */
function rulesOf(text: string): ReadonlyMap<string, EbnfRule> | null {
    let parsed;
    try {
        parsed = parseEbnf(text);
    } catch {
        return null;
    }
    if (parsed.issues.some(i => i.code === 'syntax')) return null;
    return new Map(parsed.rules.filter(isEbnfRule).map(r => [r.name, r]));
}

/** The feature-name ranges inside `n`, in text order. */
function featRanges(n: EbnfNode, out: Range[]): void {
    switch (n.t) {
        case 'seq': n.items.forEach(x => featRanges(x, out)); return;
        case 'alt': n.alts.forEach(x => featRanges(x, out)); return;
        case 'opt': case 'star': case 'group': featRanges(n.item, out); return;
        case 'assign':
            out.push({ start: n.span.start, end: n.span.start + n.feat.length });
            featRanges(n.item, out);
            return;
        case 'list': featRanges(n.item, out); featRanges(n.again, out); return;
        default: return;
    }
}

/** A run of white space of the source (the names' alignment, a rule over several lines) as one space; a literal kept. */
function squeeze(s: string, quotedIn: boolean): { text: string; quoted: boolean } {
    let text = '';
    let quoted = quotedIn;
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (c === '"') quoted = !quoted;
        if (!quoted && /\s/.test(c)) {
            if (!/\s/.test(s[i + 1] ?? '')) text += ' ';
            continue;
        }
        text += c;
    }
    return { text, quoted };
}

/** The runs of `text[start, end)`, the feature names of `feats` set apart. */
function runsOf(text: string, start: number, end: number, feats: readonly Range[]): OpsemBandRun[] {
    const runs: OpsemBandRun[] = [];
    let at = start;
    let quoted = false;
    const plain = (to: number): void => {
        const s = squeeze(text.slice(at, to), quoted);
        quoted = s.quoted;
        if (s.text) runs.push({ text: s.text });
    };
    for (const f of feats) {
        if (f.start < start || f.end > end) continue;
        if (f.start > at) plain(f.start);
        runs.push({ text: text.slice(f.start, f.end), feat: true });
        at = f.end;
    }
    if (end > at) plain(end);
    return runs;
}

function trimRuns(runs: readonly OpsemBandRun[]): OpsemBandRun[] {
    const out = [...runs];
    if (out.length) out[0] = { ...out[0], text: out[0].text.replace(/^\s+/, '') };
    if (out.length) out[out.length - 1] = { ...out[out.length - 1], text: out[out.length - 1].text.replace(/\s+$/, '') };
    return out.filter(r => r.text !== '');
}

/** Adjacent plain runs as one. */
function mergeRuns(runs: readonly OpsemBandRun[]): OpsemBandRun[] {
    const out: OpsemBandRun[] = [];
    for (const r of runs) {
        const last = out[out.length - 1];
        if (last && !last.feat && !r.feat) out[out.length - 1] = { text: last.text + r.text };
        else out.push(r);
    }
    return out;
}

/**
 * The band of `rule` in `text`: `Name ::=` glued to the first item, `;` to the last. The `(* extends X *)` follows the
 * `;`, outside the rule, so it is not read; any other comment stays where it is, in the item it follows.
 */
function bandOf(text: string, rule: EbnfRule): OpsemBandRule {
    const feats: Range[] = [];
    featRanges(rule.body, feats);
    const body = rule.body;
    const parts = body.t === 'seq' ? body.items : body.t === 'alt' ? body.alts : [body];
    const close = text.lastIndexOf(';', rule.span.end);
    const bodyEnd = close >= body.span.end ? close : rule.span.end;
    // Each item runs from its start to the next one's: the comment it carries and, in an alternation, the bar after it.
    const items: OpsemBandRun[][] = parts.map((p, i) => {
        const end = i + 1 < parts.length ? parts[i + 1].span.start : bodyEnd;
        let runs = trimRuns(runsOf(text, p.span.start, end, feats));
        if (body.t === 'alt') {
            if (i + 1 < parts.length && runs.length) {
                const last = runs[runs.length - 1];
                runs = trimRuns([...runs.slice(0, -1), { ...last, text: last.text.replace(/\|$/, '') }]);
            }
            if (i > 0) runs = [{ text: '| ' }, ...runs];
        }
        return runs;
    });
    items[0] = [{ text: `${rule.name} ::= ` }, ...items[0]];
    items[items.length - 1] = [...items[items.length - 1], { text: ' ;' }];
    return { name: rule.name, items: items.map(mergeRuns) };
}

/** The two texts the band reads: the stored EBNF of an EBNF-primary language (else `null`) and the printer's. */
export interface OpsemBandSource {
    readonly stored?: string | null;
    readonly printed?: string | null;
}

/**
 * The rules of the current grammar, each text read once: the stored text when it is there and parses, else the
 * printer's. A text that does not parse gives no rule, never an error; a class with no rule (abstract) gives `null`.
 */
export function opsemBandRules(source: OpsemBandSource | null | undefined): (cls: string) => OpsemBandRule | null {
    const read = (t: string | null | undefined): { text: string; rules: ReadonlyMap<string, EbnfRule> } | null => {
        if (!t) return null;
        const rules = rulesOf(t);
        return rules ? { text: t, rules } : null;
    };
    const grammar = read(source?.stored) ?? read(source?.printed);
    const cache = new Map<string, OpsemBandRule | null>();
    return cls => {
        if (!grammar) return null;
        if (!cache.has(cls)) {
            const rule = grammar.rules.get(cls);
            cache.set(cls, rule ? bandOf(grammar.text, rule) : null);
        }
        return cache.get(cls) ?? null;
    };
}

/** The direct superclasses of `cls` in the metamodel, in declaration order; none for an unknown class. */
export function opsemBandSupers(mm: TextMetamodel, cls: string): readonly string[] {
    return mm.classes.find(c => c.name === cls)?.supers ?? [];
}

/** P-2026-12-18-1555: the semantic variables on the right of the band: `variable f.[limit]`, `variables a, b`. */
export interface OpsemBandVariables {
    readonly word: 'variable' | 'variables';
    readonly names: readonly string[];
}

/**
 * The `state` declarations of the semantics on `cls` or on one of its superclasses, written on the card's binder
 * (`f.[limit]`), in declaration order; `null` when there is none. Read from the declarations, never from a list of names.
 */
export function opsemBandVariables(spec: OpsemSpec | null, mm: TextMetamodel, cls: string, binder: string): OpsemBandVariables | null {
    if (!spec) return null;
    const classes = new Set<string>();
    const visit = (c: string): void => {
        if (classes.has(c)) return;
        classes.add(c);
        for (const s of opsemBandSupers(mm, c)) visit(s);
    };
    visit(cls);
    const names = [...new Set(spec.decls.flatMap(d => (d.k === 'state' && classes.has(d.cls) ? [`${binder}.[${d.name}]`] : [])))];
    return names.length === 0 ? null : { word: names.length === 1 ? 'variable' : 'variables', names };
}
