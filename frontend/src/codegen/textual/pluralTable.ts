/**
 * The plural of a default feature name, R-TXT-125 (P-2026-12-15-1235; discovery
 * docs/discovery/discovery_2026-12-14_ebnf_default_feature_names.md §6, on branch `ebnf-default-names`): an in-house
 * table, not `pluralize`. Pure, no dependency.
 *
 * Frozen. Once a feature name is derived from it (R-TXT-123), this function is part of the identity of a metamodel: a
 * stored text that relies on a default reads back the same name only while the table gives the same plural. A change is
 * a new `PLURAL_TABLE_VERSION` and a migration of the texts that rely on the old one, never an edit in place.
 */

/** The version of the table below; bumped only with a migration (R-TXT-125). */
export const PLURAL_TABLE_VERSION = 1;

/** Irregulars chosen for identifiers, the programmer's forms (R-TXT-125, answer 4). */
const IRREGULAR: Readonly<Record<string, string>> = Object.freeze({
    index: 'indexes',
    person: 'persons',
    child: 'children',
    datum: 'data',
    vertex: 'vertices',
    matrix: 'matrices',
});

const VOWEL = /[aeiou]/;

/** The plural of one lower-case word, by the table. */
function pluralWord(w: string): string {
    if (IRREGULAR[w]) return IRREGULAR[w];
    const last = w[w.length - 1];
    const before = w[w.length - 2] ?? '';
    // Already plural: a final `s` after a consonant other than `s` (`stmts`, `decls`, `args`) stays as written.
    if (last === 's' && before && !VOWEL.test(before) && before !== 's') return w;
    if (/(s|x|z|ch|sh)$/.test(w)) return `${w}es`;
    if (last === 'y' && before && !VOWEL.test(before)) return `${w.slice(0, -1)}ies`;
    // `o` takes `s` by default (`macros`, `fifos`), and `f`/`fe` too (`leafs`, `safes`): no exceptions are listed.
    return `${w}s`;
}

/**
 * The plural of an identifier: its last camelCase hump pluralized, the rest kept (`typeParameter` → `typeParameters`,
 * `httpRequest` → `httpRequests`). An identifier with no letters is returned unchanged.
 */
export function pluralOf(name: string): string {
    // The last hump: a run of capitals that ends the name (`NODE`), else a capital and the lower case after it.
    const caps = /^(.*?[a-z0-9_]|)([A-Z]{2,})$/.exec(name);
    if (caps) return caps[1] + pluralWord(caps[2].toLowerCase()).toUpperCase();
    const m = /^(.*?)([A-Z]?[a-z0-9]*)$/.exec(name);
    const head = m ? m[1] : '';
    const hump = m ? m[2] : name;
    if (!/[A-Za-z]/.test(hump)) return name;
    const upper = hump[0] !== hump[0].toLowerCase();
    const p = pluralWord(hump.toLowerCase());
    return head + (upper ? p[0].toUpperCase() + p.slice(1) : p);
}

/**
 * R-TXT-123 (P-2026-12-15-1235): the name of the feature a bare non-terminal binds. The rule's name with a trailing `_`
 * dropped and its leading run of capitals lowercased (`NODE` → `node`, `RTL` → `rtl`, `HTTPRequest` → `httpRequest`,
 * `Stmt_` → `stmt`), pluralized by the table when the position implies many values.
 */
export function defaultFeatureName(rule: string, plural: boolean): string {
    const stem = rule.endsWith('_') ? rule.slice(0, -1) : rule;
    const run = /^[A-Z]+/.exec(stem)?.[0] ?? '';
    // A run of capitals followed by lower case keeps its last capital for the next word: `HTTPRequest` → `http` `Request`.
    const cut = run.length > 1 && run.length < stem.length && /[a-z]/.test(stem[run.length]) ? run.length - 1 : run.length;
    const lower = stem.slice(0, cut).toLowerCase() + stem.slice(cut);
    return plural ? pluralOf(lower) : lower;
}
