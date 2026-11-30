/**
 * omitSelf — the text a value piece of an IR row paints when it declares `omitSelf: true` (P-2026-11-29-0850).
 *
 * The rule is textual, not a JjEL rewrite: every `self.` that is followed by an identifier character is removed,
 * outside '...' and "..." string literals (a backslash escapes the next character inside one). A `self.` preceded by
 * an identifier character or a dot is not a prefix (`myself.x`, `a.self.x`) and stays; so do `self` with no dot and
 * `self .x`. An unterminated literal runs to the end of the text. Nothing else in the text changes.
 *
 * The flag never rewrites the stored value by itself: `valuePieceText` gives the painted text and, apart, the text an
 * inline edit opens on. P-2026-11-30-1350: that text is the short one when `omitSelfKeepsMeaning` holds (the short
 * text means what the stored one means), the stored one otherwise; a commit writes what the user typed, and an input
 * left as it opened writes the stored text back (`rowEditCommitText`).
 *
 * Pure: it imports the JjEL parser and transform and the DCN builtins, none of which reaches the joiner barrel, so the
 * row bench still imports it without that barrel.
 */

import { parseExpressionStrict } from '../../../../jjel/parser/parser';
import { qualifyBareNames, type BareNameScope } from '../../../../jjel/transform/qualify';
import { DCN_BUILTINS } from '../../../../model/dcn/dcnBareNames';

const IDENT_CHAR = /[A-Za-z0-9_]/;
const PREFIX = 'self.';

/** The text with every `self.` prefix removed outside string literals, and the names those prefixes stood before. */
function scanSelf(text: string): { out: string; dropped: Set<string> } {
    const n = text.length;
    const dropped = new Set<string>();
    let out = '';
    let i = 0;
    while (i < n) {
        const c = text[i];
        if (c === "'" || c === '"') {
            let j = i + 1;
            while (j < n && text[j] !== c) j += text[j] === '\\' ? 2 : 1;
            j = Math.min(j + 1, n);
            out += text.slice(i, j);
            i = j;
            continue;
        }
        if (text.startsWith(PREFIX, i)
            && (i === 0 || !(IDENT_CHAR.test(text[i - 1]) || text[i - 1] === '.'))
            && i + PREFIX.length < n && IDENT_CHAR.test(text[i + PREFIX.length])) {
            i += PREFIX.length;
            let j = i;
            while (j < n && IDENT_CHAR.test(text[j])) j++;
            dropped.add(text.slice(i, j));
            continue;
        }
        out += c;
        i++;
    }
    return { out, dropped };
}

/** The text with every `self.` prefix removed outside string literals. */
export function omitSelfText(text: string): string {
    return scanSelf(text).out;
}

/** `x` and `y` equal as trees, source locations and keys holding `undefined` aside. */
function sameTree(x: unknown, y: unknown): boolean {
    if (x === y) return true;
    if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') return false;
    if (Array.isArray(x) !== Array.isArray(y)) return false;
    const keys = (o: object) => Object.keys(o).filter((k) => k !== 'location' && (o as Record<string, unknown>)[k] !== undefined).sort();
    const kx = keys(x), ky = keys(y);
    return kx.length === ky.length && kx.every((k, i) => k === ky[i]
        && sameTree((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k]));
}

/**
 * Whether `omitSelfText(stored)` means what `stored` means, read the way R-DCN-54 reads a DCN expression: true when
 * nothing is dropped; otherwise both texts parse strictly and qualify (`qualifyBareNames`, its binder tracking) to the
 * same tree, in the scope whose features are the names whose `self.` was dropped, no bound names and the DCN builtins.
 * So a dropped name that an enclosing lambda, `forall` or `exists` binds, a reserved root, a builtin, a name under a
 * binder of `self`, a keyword (`self.in(x)`), or a text that does not parse keeps the stored text. No class scope: a
 * dropped name is taken as a feature, since `self.<name>` names one.
 */
export function omitSelfKeepsMeaning(stored: string): boolean {
    const { out, dropped } = scanSelf(stored);
    if (out === stored) return true;
    const a = parseExpressionStrict(stored);
    const b = parseExpressionStrict(out);
    if (!a.expression || a.errors.length > 0 || !b.expression || b.errors.length > 0) return false;
    const scope: BareNameScope = { features: dropped, bound: new Set(), builtins: DCN_BUILTINS };
    return sameTree(qualifyBareNames(a.expression, scope).ast, qualifyBareNames(b.expression, scope).ast);
}

/** The two texts of a value piece: `shown` is painted, `edit` seeds the inline edit. */
export interface ValuePieceText {
    shown: string;
    edit: string;
}

/**
 * The painted and the edit text of a value piece over its stored text; only `omitSelf === true` shortens `shown`.
 * P-2026-11-30-1350: the edit opens on `shown` too when `omitSelfKeepsMeaning(stored)` holds, on the stored text
 * otherwise, so the row and its editor agree whenever dropping `self.` is meaning-preserving.
 */
export function valuePieceText(segment: { omitSelf?: unknown } | undefined, stored: string): ValuePieceText {
    if (segment?.omitSelf !== true) return { shown: stored, edit: stored };
    const shown = omitSelfText(stored);
    return { shown, edit: shown !== stored && omitSelfKeepsMeaning(stored) ? shown : stored };
}

/**
 * What a row edit commits (P-2026-11-30-1350): what the user typed, never with `self.` put back (R-DCN-54); but an
 * input committed with the text it opened on (`seed`) writes `stored`, so opening a row and leaving it changes no
 * byte even when the seed was the short text. `stored` or `seed` undefined (the row is gone, no seed recorded): what
 * was typed, since a string `typed` never equals an undefined `seed`.
 */
export function rowEditCommitText(stored: string | undefined, seed: string | undefined, typed: string): string {
    return stored !== undefined && typed === seed ? stored : typed;
}
