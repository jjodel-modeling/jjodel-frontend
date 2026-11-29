/**
 * omitSelf — the text a value piece of an IR row paints when it declares `omitSelf: true` (P-2026-11-29-0850).
 *
 * The rule is textual, not a JjEL rewrite: every `self.` that is followed by an identifier character is removed,
 * outside '...' and "..." string literals (a backslash escapes the next character inside one). A `self.` preceded by
 * an identifier character or a dot is not a prefix (`myself.x`, `a.self.x`) and stays; so do `self` with no dot and
 * `self .x`. An unterminated literal runs to the end of the text. Nothing else in the text changes.
 *
 * The stored value is never rewritten: `valuePieceText` gives the painted text and, apart, the text an inline edit
 * opens on, which is the stored one whatever the flag says, so a commit never writes the short form back.
 *
 * Pure, with no import: the row bench imports it without the joiner barrel.
 */

const IDENT_CHAR = /[A-Za-z0-9_]/;
const PREFIX = 'self.';

/** The text with every `self.` prefix removed outside string literals. */
export function omitSelfText(text: string): string {
    const n = text.length;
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
            continue;
        }
        out += c;
        i++;
    }
    return out;
}

/** The two texts of a value piece: `shown` is painted, `edit` seeds the inline edit (always the stored text). */
export interface ValuePieceText {
    shown: string;
    edit: string;
}

/** The painted and the edit text of a value piece over its stored text; only `omitSelf === true` shortens `shown`. */
export function valuePieceText(segment: { omitSelf?: unknown } | undefined, stored: string): ValuePieceText {
    return { shown: segment?.omitSelf === true ? omitSelfText(stored) : stored, edit: stored };
}
