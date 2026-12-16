/**
 * ebnfHints: the inlay hints of the EBNF editor (R-TXT-127, P-2026-12-15-1355). Before each bare non-terminal the reading
 * names by default (R-TXT-123) the binding it supplies, `decls+=` before `{Decl}`, `init=` before `[Init]`. A pure function
 * of the text: the inverse up to the record search, which the hints do not need (ebnfInverse.ts `InverseOptions`).
 */

import type { DeltaEntry } from './ebnfDelta';
import { inverseEbnf } from './ebnfInverse';
import { ebnfTokens } from './ebnfParse';
import type { ElementOccurrence } from './ebnfInverse';

/** One hint: 1-based line and column of the non-terminal it stands before, and the binding it shows. */
export interface EbnfInlayHint {
    readonly line: number;
    readonly column: number;
    readonly label: string;
}

let last: { text: string; hints: readonly EbnfInlayHint[] } | null = null;

/** The hints of `text`; the last text's are kept, so a repeated request on the same text costs nothing. */
export function ebnfInlayHints(text: string): readonly EbnfInlayHint[] {
    if (last?.text === text) return last.hints;
    const starts = [0];
    for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
    const lineOf = (at: number): number => {
        let lo = 0, hi = starts.length - 1;
        while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= at) lo = mid; else hi = mid - 1; }
        return lo;
    };
    let hints: EbnfInlayHint[] = [];
    try {
        hints = (inverseEbnf(text, { record: false }).defaults ?? []).map(d => {
            const l = lineOf(d.at);
            return { line: l + 1, column: d.at - starts[l] + 1, label: d.label };
        });
    } catch {
        // A text the inverse cannot read has no hints; its errors are the tab's.
    }
    last = { text, hints };
    return hints;
}

/** `entries` with each feature rename whose new name the edited text gives by default (its occurrence `via: 'default'`) marked `derived`. */
export function markDerived(entries: readonly DeltaEntry[], after: readonly ElementOccurrence[] | undefined): DeltaEntry[] {
    const byDefault = new Set((after ?? []).filter(o => o.element === 'feature' && o.via === 'default').map(o => o.name));
    return entries.map(e => (e.kind === 'renamed' && e.element === 'feature' && byDefault.has(e.name) ? { ...e, derived: true } : e));
}

/** The bindings `text` supplies by default, by offset; none when the inverse cannot read it. */
function defaultsOf(text: string): readonly { readonly at: number; readonly label: string }[] {
    try {
        return inverseEbnf(text, { record: false }).defaults ?? [];
    } catch {
        return [];
    }
}

/**
 * Where the EBNF `a` (the metamodel's print) first differs from `b` (the input), as ebnfImport.ts `firstDifference`, modulo
 * the bindings either leaves to their default (R-TXT-123, R-TXT-124): each is compared as if written out, so an input with
 * every binding written matches its short print and only real differences show. The place is in `a`; null when none.
 */
export function firstDifferenceModuloDefaults(a: string, b: string): { line: number; column: number } | null {
    const expanded = (text: string): { text: string; start: number }[] => {
        const at = new Map(defaultsOf(text).map(d => [d.at, d.label]));
        return ebnfTokens(text).flatMap(t => {
            const label = at.get(t.start);
            const own = { text: t.text, start: t.start };
            return label === undefined ? [own] : [...ebnfTokens(label).map(l => ({ text: l.text, start: t.start })), own];
        });
    };
    const x = expanded(a);
    const y = expanded(b);
    let i = 0;
    while (i < x.length && i < y.length && x[i].text === y[i].text) i++;
    if (i === x.length && i === y.length) return null;
    const offset = i < x.length ? x[i].start : a.length;
    const before = a.slice(0, offset);
    return { line: before.split('\n').length, column: offset - before.lastIndexOf('\n') };
}
