/**
 * R-TXT-125 (P-2026-12-15-1235): the frozen plural table of default feature names. Every stem the discovery P-2026-12-14-1850
 * listed as wrong or debatable (docs/discovery/discovery_2026-12-14_ebnf_default_feature_names.md §6, branch
 * `ebnf-default-names`), under one or both of `pluralize` 8.0.0 and the draft table, with the plural this table gives.
 * A change of any row is a change of the table: a new version and a migration, not an edit of the expectation.
 */
import { describe, expect, it } from 'vitest';
import { PLURAL_TABLE_VERSION, pluralOf } from '../pluralTable';

const TABLE: readonly (readonly [string, string])[] = [
    // The irregulars the row fixes, the programmer's forms.
    ['index', 'indexes'], ['person', 'persons'], ['child', 'children'], ['datum', 'data'], ['vertex', 'vertices'], ['matrix', 'matrices'],
    // Already plural: a final `s` after a consonant other than `s` stays.
    ['stmts', 'stmts'], ['decls', 'decls'], ['args', 'args'], ['params', 'params'], ['elements', 'elements'], ['regs', 'regs'], ['sys', 'sys'],
    // A final `s` after a vowel or another `s` is a singular: `canvas` is no plural.
    ['canvas', 'canvases'], ['cactus', 'cactuses'], ['genus', 'genuses'], ['axis', 'axises'], ['class', 'classes'], ['s', 'ses'],
    // Outside the guard as ratified: `implies` ends in `s` after a vowel, so it takes `es` (a debatable stem, pinned as read).
    ['implies', 'implieses'],
    // `o` gives `os` by default; `f` and `fe` take `s`.
    ['macro', 'macros'], ['fifo', 'fifos'], ['leaf', 'leafs'], ['safe', 'safes'],
    // The rest of the debatable stems.
    ['schema', 'schemas'], ['info', 'infos'], ['feedback', 'feedbacks'], ['data', 'datas'], ['cpu', 'cpus'], ['quiz', 'quizes'], ['state', 'states'],
    // Regular endings.
    ['box', 'boxes'], ['branch', 'branches'], ['entry', 'entries'], ['key', 'keys'], ['decl', 'decls'], ['stmt', 'stmts'], ['expr', 'exprs'],
    // The last camelCase hump only.
    ['typeParameter', 'typeParameters'], ['ifStmt', 'ifStmts'], ['opParam', 'opParams'], ['dataItem', 'dataItems'], ['httpRequest', 'httpRequests'],
    ['HTTPRequest', 'HTTPRequests'], ['libraryItem', 'libraryItems'], ['typeIndex', 'typeIndexes'], ['subChild', 'subChildren'],
    // All capitals: the run is the hump, its plural in capitals. Default names lowercase it first (R-TXT-123).
    ['NODE', 'NODES'], ['RTL', 'RTLS'], ['IO', 'IOS'], ['node', 'nodes'], ['rtl', 'rtls'], ['io', 'ios'],
];

describe('R-TXT-125: the plural table', () => {
    it('version 1', () => {
        expect(PLURAL_TABLE_VERSION).toBe(1);
    });
    it('every listed stem gives its pinned plural', () => {
        const wrong = TABLE.filter(([s, p]) => pluralOf(s) !== p).map(([s, p]) => `${s}: ${pluralOf(s)} (expected ${p})`);
        expect(wrong).toEqual([]);
    });
    it('the guard makes a plural ending in a consonant and `s` its own plural: `{Decls}` and `{Decl}` both give `decls`', () => {
        const plurals = TABLE.map(([, p]) => p).filter(p => /[^aeious]s$/.test(p));
        expect(plurals.length).toBeGreaterThan(20);
        expect(plurals.filter(p => pluralOf(p) !== p)).toEqual([]);
    });
});
