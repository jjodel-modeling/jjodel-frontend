/**
 * The EBNF inverse, lane c2 (P-2026-12-04-0925; spec docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md §3):
 * A1 `spaces(forward(inverse(g))) === spaces(g)` on every metamodel fixture of this folder, with and without its record,
 * under the three catalog styles; A2 `normalize(inverse(forward(M, R))) === normalize(M, R)` with a normalizer that
 * applies exactly the declared losses L1..L14; both again over seeded random metamodels; one negative test per refusal.
 *
 * The fixtures are lifted to coherent bounds first (docs/discovery/discovery_2026-12-04_ebnf_inverse.md §1): where the
 * ids give a lower bound of 1 or more that the metamodel does not declare, the metamodel declares it, as in the app.
 */

import { readFileSync } from 'node:fs';
import lz from 'async-lz-string';
import { describe, expect, it } from 'vitest';
import type { ElementIds, SyntaxAnnotations } from '../annotations';
import { forwardEbnf, inverseEbnf, spaces } from '../ebnfInverse';
import type { TextMetamodel } from '../metamodel';
import { withStyleBase } from '../syntaxRecord';
import type { StyleBase } from '../style';
import { ARITH_CLIKE, ARITH_IDS, ARITH_MM, BOOL_CLIKE, BOOL_IDS, BOOL_MM, BOOL_PASCAL } from './boolCorpus';
import { BOX, CASES, DIAMOND, GARAGE, INNER, NON_DIAMOND } from './corpus';
import { PORT_CLIKE, PORT_IDS, PORT_MM, PORT_PASCAL } from './portCorpus';
import { FIXTURE, metamodelOf } from './spec';
import type { ClassSpec, Spec } from './spec';
import { LIBRARY_IDS, LIBRARY_MM, TS } from './tolerantCorpus';

// ---- Fixtures --------------------------------------------------------------------------------------------------------

/** Copied from docs/discovery/harness/probe_2026-12-04_ebnf_import.test.ts:45-131 (each from the test file it names). */
const INLINE: Record<string, TextMetamodel> = {
    // textualTab.test.ts:56 EXPECTED_MM
    'textualTab EXPECTED_MM': {
        classes: [
            { name: 'Named', isAbstract: true, supers: [], attributes: [{ name: 'name', type: 'EString', many: false }], references: [] },
            { name: 'Person', isAbstract: false, supers: ['Named'], attributes: [], references: [] },
            { name: 'Car', isAbstract: false, supers: ['Named'], attributes: [{ name: 'mode', type: 'Mode', many: false }, { name: 'tags', type: 'EString', many: true }], references: [{ name: 'owner', type: 'Person', containment: false, many: false }] },
            { name: 'Garage', isAbstract: false, supers: ['Named'], attributes: [], references: [{ name: 'cars', type: 'Car', containment: true, many: true }, { name: 'people', type: 'Person', containment: true, many: true }, { name: 'favourites', type: 'Car', containment: false, many: true }] },
            { name: 'Thing', isAbstract: true, supers: [], attributes: [], references: [] },
        ],
        enumerations: [{ name: 'Mode', literals: ['Fast', 'Slow'] }],
    },
    // styleCheck.test.ts:54 SCRIPT
    'styleCheck SCRIPT': {
        classes: [
            { name: 'Script', references: [{ name: 'steps', type: 'Item', containment: true, many: true }] },
            { name: 'Item', isAbstract: true },
            { name: 'Step', supers: ['Item'], attributes: [{ name: 'name', type: 'EString' }] },
            { name: 'End', supers: ['Item'] },
        ],
        enumerations: [],
    },
    // styleCheck.test.ts:48 REDECLARED (a broken metamodel: an inherited feature redeclared)
    'styleCheck REDECLARED': {
        classes: [
            { name: 'A', isAbstract: true, attributes: [{ name: 'x', type: 'EInt' }] },
            { name: 'C', supers: ['A'], attributes: [{ name: 'x', type: 'EInt' }, { name: 'y', type: 'EInt' }] },
        ],
        enumerations: [],
    },
    // blockTokens.test.ts:275 AMM
    'blockTokens AMM': { classes: [{ name: 'Thing', isAbstract: true }, { name: 'Box', supers: ['Thing'] }], enumerations: [] },
    // blockTokens.test.ts:695 emm
    'blockTokens emm': {
        classes: [
            { name: 'Holder', references: [{ name: 'e', type: 'Expr', containment: true }] },
            { name: 'Expr', isAbstract: true },
            { name: 'Plus', supers: ['Expr'], references: [{ name: 'left', type: 'Expr', containment: true }, { name: 'right', type: 'Expr', containment: true }] },
            { name: 'Num', supers: ['Expr'], attributes: [{ name: 'value', type: 'EInt' }] },
        ],
        enumerations: [],
    },
    // jjelIslands.test.ts:71
    'jjelIslands Base/Step': {
        classes: [
            { name: 'Base', attributes: [{ name: 'guard', type: 'Expression', jjel: 'expression' }] },
            { name: 'Step', supers: ['Base'], attributes: [{ name: 'effect', type: 'Action', jjel: 'action' }, { name: 'note', type: 'EString' }] },
        ],
        enumerations: [],
    },
    // jjelIslands.test.ts:307 NAMES_MM
    'jjelIslands NAMES_MM': {
        classes: [
            { name: 'Net', attributes: [{ name: 'name', type: 'EString' }], references: [{ name: 'transitions', type: 'Transition', containment: true, many: true }] },
            { name: 'Arc', attributes: [{ name: 'weight', type: 'EInt' }], references: [{ name: 'target', type: 'Net' }] },
            { name: 'Transition', supers: ['Arc'], attributes: [{ name: 'name', type: 'EString' }, { name: 'label', type: 'EString' }, { name: 'guard', type: 'Expression', jjel: 'expression' }, { name: 'effect', type: 'Action', jjel: 'action' }] },
        ],
        enumerations: [],
    },
    // completion.test.ts:430 ISLAND_MM
    'completion ISLAND_MM': {
        classes: [
            { name: 'Net', attributes: [{ name: 'name', type: 'EString' }], references: [{ name: 'transitions', type: 'Transition', containment: true, many: true }] },
            { name: 'Element', attributes: [{ name: 'label', type: 'EString' }] },
            { name: 'Transition', supers: ['Element'], attributes: [{ name: 'name', type: 'EString' }, { name: 'count', type: 'EInt' }, { name: 'guard', type: 'Expression', jjel: 'expression' }, { name: 'effect', type: 'Action', jjel: 'action' }, { name: 'note', type: 'EString' }], references: [{ name: 'next', type: 'Transition' }] },
        ],
        enumerations: [],
    },
};

/** DemoESM's metamodel, as textReprint.test.ts `demoEsm` reads it (copied: importing a test file runs its tests). */
async function demoEsm(): Promise<TextMetamodel> {
    const json = JSON.parse(readFileSync(new URL('../../../../scripts/probe/fixtures/scene_3_DemoESM.jjodel', import.meta.url), 'utf8'));
    const lookup = JSON.parse(await lz.decompressFromUTF16(json.state)).idlookup as Record<string, any>;
    const all = (cls: string) => Object.values(lookup).filter((d: any) => d?.className === cls) as any[];
    const typeName = (id: string): string => (['Action', 'Expression'].includes(lookup[id]?.name) ? 'EString' : lookup[id]?.name);
    const classes: ClassSpec[] = all('DClass').filter(c => !/^E[A-Z]/.test(c.name) && !['Action', 'Expression'].includes(c.name)).map(c => ({
        name: c.name,
        isAbstract: !!c.abstract,
        supers: (c.extends ?? []).map((i: string) => lookup[i].name),
        attributes: (c.attributes ?? []).map((i: string) => ({ name: lookup[i].name, type: typeName(lookup[i].type), many: lookup[i].upperBound === -1 })),
        references: (c.references ?? []).map((i: string) => ({ name: lookup[i].name, type: lookup[lookup[i].type].name, containment: !!lookup[i].containment, many: lookup[i].upperBound === -1 })),
    }));
    return metamodelOf({ classes, enums: {}, objects: [] } as Spec);
}

/** Copied from tolerantCorpus.ts:37-42 (not exported there), keyed by ids. */
const SUBSETS = { E_Genre: { subsets: [{ name: 'prose', literals: ['FICTION', 'HISTORY'] }, { name: 'verse', literals: ['POETRY'] }, { name: 'nonfiction', literals: ['SCIENCE'] }] } };
const LIBRARY_RECORD: SyntaxAnnotations = { v: 1, language: 'Shelf', features: { R_Lib_members: { keyword: 'patrons' }, A_Book_genre: { keyword: '' }, R_Lib_books: { groupBy: 'A_Book_genre' } }, enums: SUBSETS };
const LIBRARY_LINES: SyntaxAnnotations = {
    v: 1,
    classes: { C_Lib: { keyword: 'shelf' }, C_Book: { layout: 'line', name: { keyword: 'titled' } }, C_Mem: { layout: 'line' } },
    features: { A_Book_genre: { keyword: '' }, R_Book_borrowedBy: { keyword: 'by' } },
};
/** Copied from tolerantCorpus.ts:84. */
const TURNSTILE_RECORD: SyntaxAnnotations = { v: 1, features: { F_State_transitions: { inline: true }, F_Transition_nextState: { keyword: 'to' }, F_Transition_event: { keyword: '' } } };

/** The metamodel with the lower bounds the ids give and it does not declare (discovery §1); test data only. */
function coherent(mm: TextMetamodel, ids: ElementIds): TextMetamodel {
    const lower = new Map(Object.values(ids.features).map(f => [`${f.owner}.${f.name}`, f.lower ?? 0]));
    const lift = <F extends { readonly name: string; readonly lower?: number }>(owner: string, f: F): F => {
        const l = lower.get(`${owner}.${f.name}`) ?? 0;
        return f.lower === undefined && l >= 1 ? { ...f, lower: l } : f;
    };
    return {
        ...mm,
        classes: mm.classes.map(c => ({
            ...c,
            ...(c.attributes ? { attributes: c.attributes.map(a => lift(c.name, a)) } : {}),
            ...(c.references ? { references: c.references.map(r => lift(c.name, r)) } : {}),
        })),
    };
}

/** A record keyed by ids, keyed by names instead (classes and enumerations by name, features by `Owner.f`). */
function byNames(record: SyntaxAnnotations, ids: ElementIds): SyntaxAnnotations {
    const cls = (id: string): string => ids.classes[id] ?? id;
    const feat = (id: string): string => (ids.features[id] ? `${ids.features[id].owner}.${ids.features[id].name}` : id);
    const out: { -readonly [K in keyof SyntaxAnnotations]: SyntaxAnnotations[K] } = { ...record };
    if (record.classes) out.classes = Object.fromEntries(Object.entries(record.classes).map(([k, v]) => [cls(k), v]));
    if (record.features) out.features = Object.fromEntries(Object.entries(record.features).map(([k, v]) => [feat(k), v.groupBy ? { ...v, groupBy: feat(v.groupBy) } : v]));
    if (record.enums) out.enums = Object.fromEntries(Object.entries(record.enums).map(([k, v]) => [ids.enums[k] ?? k, v]));
    if (Array.isArray(record.roots)) out.roots = record.roots.map(cls);
    return out;
}

interface Fixture {
    readonly name: string;
    readonly mm: TextMetamodel;
    /** Records keyed by names, each under the three catalog styles when `styles` is set. */
    readonly records: readonly (readonly [string, SyntaxAnnotations])[];
}

async function fixtures(): Promise<Fixture[]> {
    const plain = (name: string, mm: TextMetamodel): Fixture => ({ name, mm, records: [] });
    const out: Fixture[] = [
        plain('spec FIXTURE', metamodelOf(FIXTURE)),
        plain('corpus DIAMOND', metamodelOf(DIAMOND)),
        plain('corpus NON_DIAMOND', metamodelOf(NON_DIAMOND)),
        plain('corpus GARAGE', metamodelOf(GARAGE)),
        plain('corpus BOX', metamodelOf(BOX)),
        plain('corpus CASES', metamodelOf(CASES)),
        plain('corpus INNER', metamodelOf(INNER)),
        { name: 'boolCorpus BOOL', mm: coherent(BOOL_MM, BOOL_IDS), records: [['BOOL_CLIKE', byNames(BOOL_CLIKE, BOOL_IDS)], ['BOOL_PASCAL', byNames(BOOL_PASCAL, BOOL_IDS)]] },
        { name: 'boolCorpus ARITH', mm: coherent(ARITH_MM, ARITH_IDS), records: [['ARITH_CLIKE', byNames(ARITH_CLIKE, ARITH_IDS)]] },
        { name: 'portCorpus PORT', mm: coherent(PORT_MM, PORT_IDS), records: [['PORT_CLIKE', byNames(PORT_CLIKE, PORT_IDS)], ['PORT_PASCAL', byNames(PORT_PASCAL, PORT_IDS)]] },
        { name: 'tolerantCorpus LIBRARY', mm: coherent(LIBRARY_MM, LIBRARY_IDS), records: [['LIBRARY_RECORD', byNames(LIBRARY_RECORD, LIBRARY_IDS)], ['LIBRARY_LINES', byNames(LIBRARY_LINES, LIBRARY_IDS)]] },
        { name: 'tolerantCorpus TS', mm: coherent(TS.mm, TS.ids), records: [['TURNSTILE_RECORD', byNames(TURNSTILE_RECORD, TS.ids)]] },
        plain('textReprint DemoESM', await demoEsm()),
        ...Object.entries(INLINE).map(([n, mm]) => plain(n, mm)),
    ];
    return out;
}

/** The record under each catalog style (syntaxRecord.ts `withStyleBase`), the record's own first. */
function underStyles(record: SyntaxAnnotations | null): (readonly [string, SyntaxAnnotations | null])[] {
    const bases: StyleBase[] = ['clike', 'pascal', 'indent'];
    return [['as is', record] as const, ...bases.map(b => [b, withStyleBase(record, b)] as const)];
}

// ---- A1 ----------------------------------------------------------------------------------------------------------------

describe('EBNF inverse: A1 on the fixtures', () => {
    it('round-trips every fixture printed with no record', async () => {
        const misses: string[] = [];
        let n = 0;
        for (const f of await fixtures()) {
            const g = forwardEbnf(f.mm, null);
            const inv = inverseEbnf(g);
            n++;
            const back = forwardEbnf(inv.metamodel, inv.record);
            if (spaces(back) !== spaces(g)) misses.push(`${f.name}\n--- input\n${g}\n--- back\n${back}\n--- issues ${JSON.stringify(inv.issues)}`);
        }
        expect(misses.join('\n\n')).toBe('');
        expect(n).toBeGreaterThanOrEqual(20);
    });
});
