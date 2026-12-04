/**
 * The EBNF inverse, lane c2 (P-2026-12-04-0925; spec docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md §3):
 * A1 `spaces(forward(inverse(g))) === spaces(g)` on every metamodel fixture of this folder, with and without its record,
 * under the three catalog styles; A2 `normalize(inverse(forward(M, R))) === normalize(M, R)` with a normalizer that
 * applies exactly the declared losses L1..L15; both again over seeded random metamodels; one negative test per refusal.
 *
 * The fixtures are lifted to coherent bounds first (docs/discovery/discovery_2026-12-04_ebnf_inverse.md §1): where the
 * ids give a lower bound of 1 or more that the metamodel does not declare, the metamodel declares it, as in the app.
 */

import { readFileSync } from 'node:fs';
import lz from 'async-lz-string';
import { describe, expect, it } from 'vitest';
import type { ClassAnnotation, ElementIds, FeatureAnnotation, SyntaxAnnotations } from '../annotations';
import { forwardEbnf, inverseEbnf, spaces } from '../ebnfInverse';
import type { TextMetamodel } from '../metamodel';
import { classAncestors, classFeatures, isNameFeature } from '../metamodel';
import type { TextClass, TextFeature } from '../metamodel';
import { parseEbnf } from '../ebnfParse';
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

/** Copied from annotations.test.ts:29-135 (importing a test file runs its tests): the micron prototype's specs and records. */
const CORE_MM: TextMetamodel = {
    classes: [
        {
            name: 'Core',
            attributes: [{ name: 'name', type: 'EString' }, { name: 'xlen', type: 'EInt' }, { name: 'nregs', type: 'EInt' }, { name: 'microarch', type: 'Microarch' }],
            references: [
                { name: 'instructions', type: 'Instruction', containment: true, many: true },
                { name: 'requirements', type: 'Requirement', containment: true, many: true },
            ],
        },
        { name: 'Instruction', attributes: [{ name: 'mnemonic', type: 'Mnemonic' }] },
        { name: 'Requirement', attributes: [{ name: 'name', type: 'EString' }, { name: 'kind', type: 'RequirementKind' }] },
    ],
    enumerations: [
        { name: 'Microarch', literals: ['MULTICYCLE', 'PIPE3_STALL', 'PIPE3_FORWARD'] },
        {
            name: 'Mnemonic', literals: [
                'ADD', 'SUB', 'AND', 'OR', 'XOR', 'ADDI', 'LW', 'SW', 'BEQ', 'BNE', 'ANDI', 'ORI', 'XORI', 'SLTI', 'SLTIU', 'SLT',
                'SLTU', 'SLL', 'SRL', 'SRA', 'SLLI', 'SRLI', 'SRAI', 'LUI', 'AUIPC', 'JAL', 'JALR', 'BLT', 'BGE', 'BLTU', 'BGEU', 'FENCE',
            ],
        },
        { name: 'RequirementKind', literals: ['ISA_CONFORMANCE', 'NO_HAZARD', 'IN_ORDER_RETIRE'] },
    ],
};
const ARBITER_MM: TextMetamodel = {
    classes: [
        {
            name: 'Arbiter',
            attributes: [{ name: 'name', type: 'EString' }, { name: 'policy', type: 'Policy' }],
            references: [
                { name: 'requesters', type: 'Requester', containment: true, many: true },
                { name: 'requirements', type: 'Requirement', containment: true, many: true },
            ],
        },
        { name: 'Requester', attributes: [{ name: 'name', type: 'EString' }, { name: 'priority', type: 'EInt' }] },
        {
            name: 'Requirement',
            attributes: [{ name: 'name', type: 'EString' }, { name: 'kind', type: 'RequirementKind' }, { name: 'requester', type: 'EString' }, { name: 'bound', type: 'EInt' }],
        },
    ],
    enumerations: [
        { name: 'Policy', literals: ['FIXED', 'ROUND_ROBIN'] },
        { name: 'RequirementKind', literals: ['MUTEX', 'NO_SPURIOUS_GRANT', 'PRIORITY', 'BOUNDED_WAIT'] },
    ],
};
function idsOf(mm: TextMetamodel, mandatory: readonly string[] = []): ElementIds {
    const features: Record<string, { owner: string; name: string; lower?: number }> = {};
    for (const c of mm.classes) {
        for (const f of classFeatures(mm, c)) if (f.owner === c.name) features[`f:${f.owner}.${f.name}`] = { owner: f.owner, name: f.name, lower: mandatory.includes(`${f.owner}.${f.name}`) ? 1 : 0 };
    }
    return {
        classes: Object.fromEntries(mm.classes.map(c => [`c:${c.name}`, c.name])),
        features,
        enums: Object.fromEntries(mm.enumerations.map(e => [`e:${e.name}`, e.name])),
    };
}
const CORE_IDS = idsOf(CORE_MM, ['Instruction.mnemonic']);
const ARBITER_IDS = idsOf(ARBITER_MM, ['Requester.name']);
const CORE_ANNOTATIONS: SyntaxAnnotations = {
    v: 1,
    style: { classCase: 'lower', literalCase: 'lower', blankBeforeContainment: true },
    roots: 'uncontained',
    classes: {
        'c:Instruction': { keyword: '', layout: 'line' },
        'c:Requirement': { keyword: 'require', layout: 'line', name: { keyword: 'as', default: '{kind}' } },
    },
    features: {
        'f:Core.nregs': { keyword: 'registers' },
        'f:Core.instructions': { groupBy: 'f:Instruction.mnemonic' },
        'f:Core.requirements': { inline: true },
        'f:Instruction.mnemonic': { keyword: '' },
        'f:Requirement.kind': { keyword: '' },
    },
    enums: {
        'e:Mnemonic': {
            subsets: [
                { name: 'reg_reg', literals: ['ADD', 'SUB', 'AND', 'OR', 'XOR', 'SLT', 'SLTU', 'SLL', 'SRL', 'SRA'] },
                { name: 'reg_imm', literals: ['ADDI', 'ANDI', 'ORI', 'XORI', 'SLTI', 'SLTIU', 'SLLI', 'SRLI', 'SRAI', 'LUI', 'AUIPC'] },
                { name: 'control', literals: ['JAL', 'JALR', 'BEQ', 'BNE', 'BLT', 'BGE', 'BLTU', 'BGEU'] },
                { name: 'load_store', literals: ['LW', 'SW'] },
                { name: 'ordering', literals: ['FENCE'] },
            ],
        },
    },
};
const ARBITER_ANNOTATIONS: SyntaxAnnotations = {
    v: 1,
    style: { classCase: 'lower', literalCase: 'lower', blankBeforeContainment: true },
    roots: 'uncontained',
    classes: {
        'c:Requester': { layout: 'line' },
        'c:Requirement': { keyword: 'require', layout: 'line', name: { keyword: 'as', default: '{kind}(_{requester})?' } },
    },
    features: {
        'f:Arbiter.requesters': { inline: true },
        'f:Arbiter.requirements': { inline: true },
        'f:Requirement.kind': { keyword: '' },
        'f:Requirement.requester': { keyword: 'for', value: 'name' },
        'f:Requirement.bound': { keyword: 'within' },
    },
};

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
        { name: 'annotations CORE', mm: coherent(CORE_MM, CORE_IDS), records: [['CORE_ANNOTATIONS', byNames(CORE_ANNOTATIONS, CORE_IDS)]] },
        { name: 'annotations ARBITER', mm: coherent(ARBITER_MM, ARBITER_IDS), records: [['ARBITER_ANNOTATIONS', byNames(ARBITER_ANNOTATIONS, ARBITER_IDS)]] },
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

    it('round-trips every fixture with its records, each under the three catalog styles', { timeout: 120_000 }, async () => {
        const misses: string[] = [];
        let n = 0;
        for (const f of await fixtures()) {
            for (const [rn, r] of [['none', null] as const, ...f.records]) {
                for (const [sn, rec] of underStyles(r)) {
                    const g = forwardEbnf(f.mm, rec);
                    const inv = inverseEbnf(g);
                    n++;
                    const back = forwardEbnf(inv.metamodel, inv.record);
                    if (spaces(back) !== spaces(g)) misses.push(`${f.name} / ${rn} / ${sn}\n--- input\n${g}\n--- back\n${back}\n--- record ${JSON.stringify(inv.record)}`);
                }
            }
        }
        expect(misses.join('\n\n')).toBe('');
        expect(n).toBeGreaterThanOrEqual(80);
    });
});

// ---- A2 -------------------------------------------------------------------------------------------------------------------

/** The declared losses the normalizer applies, each one switchable (docs/discovery/discovery_2026-12-04_ebnf_inverse.md §4); L1 needs none. */
const DECLARED = ['L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9', 'L10', 'L12', 'L13', 'L14', 'L15'] as const;
const LOSSES = DECLARED;
type Loss = (typeof LOSSES)[number];

const FOLD: Record<string, string> = { EInt: 'EInt', EShort: 'EInt', ELong: 'EInt', EByte: 'EInt', EBigInteger: 'EInt', EFloat: 'EFloat', EDouble: 'EFloat', EBigDecimal: 'EFloat', EBoolean: 'EBoolean' };

/** JSON with sorted keys. */
const canon = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v));

/** The record's leaves whose removal leaves the forward text as it is, removed (L9). */
function pruneRecord(mm: TextMetamodel, record: SyntaxAnnotations): SyntaxAnnotations {
    const text = spaces(forwardEbnf(mm, record));
    let cur: any = JSON.parse(JSON.stringify(record));
    const paths = (x: unknown, at: string[] = []): string[][] =>
        !x || typeof x !== 'object' || Array.isArray(x) ? [at] : Object.entries(x).flatMap(([k, v]) => (at.length === 0 && k === 'v' ? [] : paths(v, [...at, k])));
    for (const p of paths(cur)) {
        const next = JSON.parse(JSON.stringify(cur));
        let o = next;
        for (const k of p.slice(0, -1)) o = o?.[k];
        if (!o || !(p[p.length - 1] in o)) continue;
        delete o[p[p.length - 1]];
        if (spaces(forwardEbnf(mm, next)) === text) cur = next;
    }
    return cur;
}

const memo = new Map<string, { pruned: SyntaxAnnotations | null; text: string }>();
/** The pruned record and the forward text of a case, computed once. */
function forwardOf(mm: TextMetamodel, record: SyntaxAnnotations | null): { pruned: SyntaxAnnotations | null; text: string } {
    const key = canon([mm, record]);
    let hit = memo.get(key);
    if (!hit) {
        hit = { pruned: record ? pruneRecord(mm, record) : null, text: forwardEbnf(mm, record) };
        if (memo.size > 500) memo.clear();
        memo.set(key, hit);
    }
    return hit;
}

/** `normalize(M, R)` of A2 under the given losses. */
function normalize(mm: TextMetamodel, record: SyntaxAnnotations | null, losses: ReadonlySet<Loss>): string {
    const on = (l: Loss): boolean => losses.has(l);
    const { pruned, text } = forwardOf(mm, record);
    const rec: any = record ? JSON.parse(JSON.stringify(on('L9') ? pruned : record)) : { v: 1 };
    const parsed = parseEbnf(text);
    const lineClasses = new Set((parsed.items ?? []).flatMap(i => ('attachment' in i && i.attachment.k === 'abstract' ? [i.attachment.cls] : [])));
    const byName = new Map(mm.classes.map(c => [c.name, c]));
    const enums = new Set(mm.enumerations.map(e => e.name));
    const concrete = mm.classes.filter(c => !c.isAbstract);
    const concreteUnder = (t: string): string[] => concrete.filter(c => c.name === t || classAncestors(mm, c).some(a => a.name === t)).map(c => c.name).sort();
    const feature = (f: TextFeature): Record<string, unknown> => {
        let type = f.type;
        if (f.kind === 'attribute' && !enums.has(type)) {
            if (on('L7') && f.jjel) type = 'EString';
            if (on('L6')) type = FOLD[type] ?? 'EString';
        }
        if (f.kind === 'containment' && on('L3')) type = concreteUnder(f.type).join('|');
        const def = f.many ? -1 : 1;
        const bounds = on('L2')
            ? { ...((f.lower ?? 0) !== 0 ? { lower: f.lower } : {}), ...((f.upper ?? def) !== def ? { upper: f.upper } : {}) }
            : { ...(f.lower !== undefined ? { lower: f.lower } : {}), ...(f.upper !== undefined ? { upper: f.upper } : {}) };
        return { name: f.name, kind: f.kind, type, many: f.many, ...bounds, ...(!on('L5') && f.ordered !== undefined ? { ordered: f.ordered } : {}), ...(!on('L7') && f.jjel ? { jjel: f.jjel } : {}) };
    };
    const classOut = (c: TextClass): Record<string, unknown> => {
        const all = classFeatures(mm, c);
        const nameF = all.find(isNameFeature);
        const visible = on('L12') ? all.filter(f => !isNameFeature(f)) : all;
        const supers = [...(c.supers ?? [])].sort();
        if (on('L3')) {
            if (c.isAbstract) return { name: c.name, abstract: true, ...(lineClasses.has(c.name) ? { supers } : {}) };
            return { name: c.name, supers, features: visible.map(feature), ...(on('L12') && nameF ? { named: feature(nameF) } : {}) };
        }
        const own = visible.filter(f => f.owner === c.name);
        return { name: c.name, ...(c.isAbstract ? { abstract: true } : {}), supers, features: own.map(feature), ...(on('L5') ? {} : { doc: c.doc }) };
    };
    const operatorClasses = new Set(Object.entries<any>(rec.classes ?? {}).flatMap(([c, a]) => (a?.operator ? [c] : [])));
    // L15: the operator classes after the others (the expression rule prints them by precedence), by name.
    const ordered = on('L15') ? [...concrete.filter(c => !operatorClasses.has(c.name)), ...concrete.filter(c => operatorClasses.has(c.name)).sort((a, b) => a.name.localeCompare(b.name))] : concrete;
    const classes = on('L14')
        ? [...ordered.map(classOut), ...mm.classes.filter(c => c.isAbstract).map(classOut).sort((a, b) => canon(a).localeCompare(canon(b)))]
        : mm.classes.map(classOut);
    // L4: the literals as printed when literalCase lower applies (no fallback, R-TXT-21 (10)).
    const lowerLits = on('L4') && rec.style?.literalCase === 'lower'
        && mm.enumerations.every(e => new Set(e.literals.map(l => l.toLowerCase())).size === e.literals.length);
    const enumerations = mm.enumerations.map(e => ({ name: e.name, literals: e.literals.map(l => (lowerLits ? l.toLowerCase() : l)), ...(on('L5') ? {} : { doc: e.doc, literalDocs: e.literalDocs }) }));

    // The record.
    if (lowerLits) for (const e of Object.values<any>(rec.enums ?? {})) for (const x of e.subsets ?? []) x.literals = x.literals.map((l: string) => l.toLowerCase());
    if (on('L4') && rec.style) delete rec.style.literalCase;
    if (on('L10')) {
        const lower = rec.style?.classCase === 'lower';
        if (rec.style) delete rec.style.classCase;
        for (const c of concrete) {
            const a = rec.classes?.[c.name];
            const kw = a?.keyword ?? (lower ? c.name.toLowerCase() : c.name);
            if (kw !== c.name) { rec.classes ??= {}; rec.classes[c.name] = { ...(a ?? {}), keyword: kw }; } else if (a) delete a.keyword;
        }
    }
    if (on('L8')) {
        delete rec.language;
        for (const k of ['base', 'blankBeforeContainment', 'assign', 'terminator', 'blockOpen', 'blockClose', 'list']) if (rec.style) delete rec.style[k];
    }
    if (rec.style && !Object.keys(rec.style).length) delete rec.style;
    if (on('L13')) {
        const model = parsed.rules.find(r => r.name === 'Model');
        const alts = model ? [...new Set(model.body.t === 'star' && model.body.item.t === 'alt' ? model.body.item.alts.flatMap(a => (a.t === 'rule' ? [a.name] : [])) : model.body.t === 'star' && model.body.item.t === 'rule' ? [model.body.item.name] : [])].sort() : [];
        rec.roots = alts;
    }
    if (on('L3') && rec.features) {
        const out: Record<string, unknown> = {};
        for (const [key, a] of Object.entries<any>(rec.features)) {
            const [owner, f] = key.split('.');
            const copy = { ...a, ...(a.groupBy ? { groupBy: String(a.groupBy).split('.')[1] } : {}) };
            for (const c of concrete) if (classFeatures(mm, c).some(x => x.owner === owner && x.name === f)) out[`${c.name}.${f}`] = copy;
        }
        rec.features = out;
    }
    // An annotation left empty by L9 or L10 states nothing.
    const dropEmpty = (o: any): void => {
        for (const [k, v] of Object.entries<any>(o)) {
            if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
            dropEmpty(v);
            if (!Object.keys(v).length) delete o[k];
        }
    };
    dropEmpty(rec);
    return canon({ classes, enumerations, record: rec });
}

/** The leaves where two JSON values differ, as `path: a | b`. */
function pathDiff(a: unknown, b: unknown, at = ''): string[] {
    if (a && b && typeof a === 'object' && typeof b === 'object') {
        const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
        return keys.flatMap(k => pathDiff((a as any)[k], (b as any)[k], `${at}.${k}`));
    }
    return JSON.stringify(a) === JSON.stringify(b) ? [] : [`${at}: ${JSON.stringify(a)} | ${JSON.stringify(b)}`];
}

/** The losses a case needs: those whose removal alone breaks the equality (undefined: it fails with all of them). */
function neededLosses(mm: TextMetamodel, record: SyntaxAnnotations | null): { ok: boolean; needed: Loss[]; diff?: string } {
    const g = forwardEbnf(mm, record);
    const inv = inverseEbnf(g);
    const all = new Set<Loss>(LOSSES);
    const a = normalize(mm, record, all);
    const b = normalize(inv.metamodel, inv.record, all);
    if (a !== b) return { ok: false, needed: [], diff: `--- normalize(M, R) vs normalize(inverse)\n${pathDiff(JSON.parse(a), JSON.parse(b)).slice(0, 12).join('\n')}\n--- text\n${g}` };
    const needed = LOSSES.filter(l => {
        const less = new Set(LOSSES.filter(x => x !== l));
        return normalize(mm, record, less) !== normalize(inv.metamodel, inv.record, less);
    });
    return { ok: true, needed };
}

/**
 * The declared losses each fixture case needs, by leave-one-out (every other loss applied): listed, never skipped. A
 * case needing a loss not listed here, or listed and no longer needed, fails the test.
 */
const FIXTURE_LOSSES: Record<string, readonly Loss[]> = {
    'annotations ARBITER / ARBITER_ANNOTATIONS': ['L4'],
    'annotations CORE / CORE_ANNOTATIONS': ['L4'],
    'blockTokens AMM / none': ['L14'],
    'blockTokens emm / none': ['L14'],
    'boolCorpus ARITH / ARITH_CLIKE': ['L5', 'L14', 'L15'],
    'boolCorpus ARITH / none': ['L5', 'L14'],
    'boolCorpus BOOL / BOOL_CLIKE': ['L5', 'L14', 'L15'],
    'boolCorpus BOOL / BOOL_PASCAL': ['L5', 'L14', 'L15'],
    'boolCorpus BOOL / none': ['L5', 'L14'],
    'completion ISLAND_MM / none': ['L7'],
    'corpus DIAMOND / none': ['L14'],
    'corpus GARAGE / none': ['L6', 'L14'],
    'corpus NON_DIAMOND / none': ['L14'],
    'jjelIslands Base/Step / none': ['L7'],
    'jjelIslands NAMES_MM / none': ['L7'],
    'portCorpus PORT / PORT_CLIKE': ['L5', 'L14', 'L15'],
    'portCorpus PORT / PORT_PASCAL': ['L5', 'L14', 'L15'],
    'portCorpus PORT / none': ['L5', 'L14'],
    'spec FIXTURE / none': ['L14'],
    'styleCheck REDECLARED / none': ['L14'],
    'styleCheck SCRIPT / none': ['L14'],
    'textualTab EXPECTED_MM / none': ['L14'],
};

describe('EBNF inverse: A2 on the fixtures', () => {
    it('normalize(inverse(forward(M, R))) equals normalize(M, R) on every fixture and record', { timeout: 300_000 }, async () => {
        const misses: string[] = [];
        const seen: Record<string, Loss[]> = {};
        for (const f of await fixtures()) {
            for (const [rn, r] of [['none', null] as const, ...f.records]) {
                const res = neededLosses(f.mm, r);
                const key = `${f.name} / ${rn}`;
                if (!res.ok) misses.push(`${key}\n${res.diff}`);
                else if (res.needed.length) seen[key] = res.needed;
            }
        }
        expect(misses.join('\n\n')).toBe('');
        expect(seen).toEqual(FIXTURE_LOSSES);
    });
});

// ---- Operand bounds (R-TXT-69) ------------------------------------------------------------------------------------------

describe('EBNF operator comment: operand bounds (R-TXT-69)', () => {
    /** The coherent BOOL metamodel with the bounds of one operand replaced. */
    const withBounds = (cls: string, feat: string, b: { lower: number; upper?: number }): TextMetamodel => {
        const mm = coherent(BOOL_MM, BOOL_IDS);
        return { ...mm, classes: mm.classes.map(c => (c.name !== cls ? c : { ...c, references: c.references!.map(f => (f.name === feat ? { ...f, ...b } : f)) })) };
    };
    const record = byNames(BOOL_CLIKE, BOOL_IDS);
    const operatorLine = (text: string, cls: string): string => text.split('\n').find(l => l.includes(`(* ${cls},`) && !l.includes('call form')) ?? '';
    const inverseOperand = (text: string, cls: string, feat: string) => {
        const f = inverseEbnf(text).metamodel.classes.find(c => c.name === cls)?.references?.find(x => x.name === feat);
        return { lower: f?.lower, upper: f?.upper };
    };

    it('binary: an optional operand is named with its bounds, read back by the parser and the inverse', () => {
        const text = forwardEbnf(withBounds('Imp', 'left', { lower: 0 }), record);
        expect(operatorLine(text, 'Imp')).toContain('(* Imp, binary, right, precedence 1, left 0..1 *)');
        const att = parseEbnf(text).rules.flatMap(r => [r.body, ...(r.body.t === 'alt' ? r.body.alts : [])]).flatMap(n => (n.comments ?? []).map(c => c.attachment)).find(a => a.k === 'operator' && a.cls === 'Imp');
        expect(att).toEqual({ k: 'operator', cls: 'Imp', fixity: 'binary', assoc: 'right', precedence: 1, operands: [{ name: 'left', bounds: { lower: 0, upper: 1 } }] });
        expect(inverseOperand(text, 'Imp', 'left')).toEqual({ lower: 0, upper: undefined });
        expect(inverseOperand(text, 'Imp', 'right')).toEqual({ lower: 1, upper: undefined });
    });

    it('prefix: an optional operand is named with its bounds', () => {
        const text = forwardEbnf(withBounds('Not', 'op', { lower: 0 }), record);
        expect(operatorLine(text, 'Not')).toContain('(* Not, prefix, precedence 4, op 0..1 *)');
        expect(inverseOperand(text, 'Not', 'op')).toEqual({ lower: 0, upper: undefined });
    });

    it('n-ary: a required operand is named with its bounds, the default repetition is not', () => {
        const text = forwardEbnf(withBounds('And', 'ops', { lower: 2, upper: 5 }), record);
        expect(operatorLine(text, 'And')).toContain('(* And, n-ary, precedence 3, ops 2..5 *)');
        expect(operatorLine(text, 'Or')).toContain('(* Or, n-ary, precedence 2 *)');
        expect(inverseOperand(text, 'And', 'ops')).toEqual({ lower: 2, upper: 5 });
    });

    it('the bounds the form implies print no entry, and a metamodel with no bounds prints none', () => {
        expect(operatorLine(forwardEbnf(coherent(BOOL_MM, BOOL_IDS), record), 'Imp')).toContain('(* Imp, binary, right, precedence 1 *)');
        expect(forwardEbnf(BOOL_MM, record)).not.toMatch(/precedence \d+, /);
    });
});

// ---- Seeded metamodels -------------------------------------------------------------------------------------------------

/** mulberry32, as codegen/target/js/__tests__/printer.differential.test.ts. */
function rng(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const CLASS_POOL = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel'];
const FEATURE_POOL = ['size', 'label', 'count', 'flag', 'ratio', 'target', 'items', 'parts', 'owner', 'next', 'kind', 'level', 'child', 'links', 'tag', 'peer', 'weight', 'note'];
const LITERAL_POOL = ['RED', 'GREEN', 'BLUE', 'ON', 'OFF', 'LOW', 'HIGH'];
const ENUM_POOL = ['Color', 'Mode'];
const BASES: readonly StyleBase[] = ['clike', 'pascal', 'indent'];

/**
 * A metamodel and a record keyed by names (or none) from a seed: inheritance, enumerations, the three feature kinds,
 * bounds; with a record, sometimes an expression (`operators`).
 */
function generated(seed: number): { mm: TextMetamodel; record: SyntaxAnnotations | null } {
    const r = rng(seed);
    const int = (n: number): number => Math.floor(r() * n);
    const chance = (p: number): boolean => r() < p;
    const pick = <T,>(xs: readonly T[]): T => xs[int(xs.length)];
    const enums = ENUM_POOL.slice(0, int(3)).map(name => {
        const lits = [...LITERAL_POOL].sort(() => r() - 0.5).slice(0, 1 + int(3));
        return { name, literals: lits };
    });
    const names = CLASS_POOL.slice(0, 2 + int(5));
    const features = [...FEATURE_POOL].sort(() => r() - 0.5);
    const classes: { name: string; isAbstract?: boolean; supers?: string[]; attributes: any[]; references: any[] }[] = [];
    names.forEach((name, i) => {
        const supers: string[] = [];
        if (i > 0 && chance(0.4)) supers.push(names[int(i)]);
        if (i > 1 && chance(0.1)) { const s2 = names[int(i)]; if (!supers.includes(s2)) supers.push(s2); }
        const c = { name, ...(i > 0 && chance(0.25) ? { isAbstract: true } : {}), ...(supers.length ? { supers } : {}), attributes: [] as any[], references: [] as any[] };
        const inheritedName = (n: string): boolean => {
            const k = classes.find(x => x.name === n);
            return !!k && (k.attributes.some(a => a.name === 'name') || (k.supers ?? []).some(inheritedName));
        };
        if (!supers.some(inheritedName) && chance(0.4)) c.attributes.push({ name: 'name', type: 'EString', ...(chance(0.3) ? { lower: 1 } : {}) });
        for (let k = int(4); k > 0 && features.length; k--) {
            const fname = features.pop()!;
            const roll = r();
            const many = chance(0.4);
            const bounds = { ...(chance(0.2) ? { lower: 1 } : {}), ...(many && chance(0.1) ? { upper: 3 } : {}) };
            if (roll < 0.5) c.attributes.push({ name: fname, type: pick(['EInt', 'EString', 'EBoolean', 'EFloat', ...enums.map(e => e.name)]), ...(many ? { many } : {}), ...bounds });
            else c.references.push({ name: fname, type: pick(names), ...(roll < 0.75 ? { containment: true } : {}), ...(many ? { many } : {}), ...bounds });
        }
        classes.push(c);
    });
    const mm: TextMetamodel = {
        classes: classes.map(c => ({ name: c.name, ...(c.isAbstract ? { isAbstract: true } : {}), ...(c.supers ? { supers: c.supers } : {}), ...(c.attributes.length ? { attributes: c.attributes } : {}), ...(c.references.length ? { references: c.references } : {}) })),
        enumerations: enums,
    };
    if (chance(0.3)) return { mm, record: null };
    const base = pick(BASES);
    const style = { ...(base !== 'clike' ? { base } : {}), ...(chance(0.15) ? { classCase: 'lower' as const } : {}) };
    const recClasses: Record<string, ClassAnnotation> = {};
    const recFeatures: Record<string, FeatureAnnotation> = {};
    mm.classes.filter(c => !c.isAbstract).forEach((c, i) => {
        const a: { keyword?: string; layout?: 'line' | 'call'; name?: { keyword: string } } = {};
        if (chance(0.2)) a.keyword = pick(['', `make${i}`]);
        if (chance(0.2)) a.layout = 'line'; else if (chance(0.1)) a.layout = 'call';
        if (chance(0.15)) a.name = { keyword: 'called' };
        if (Object.keys(a).length) recClasses[c.name] = a;
    });
    mm.classes.forEach((c, i) => {
        for (const f of classFeatures(mm, c)) {
            if (f.owner !== c.name || isNameFeature(f)) continue;
            const a: { keyword?: string; inline?: boolean; itemKeyword?: string; value?: 'name' } = {};
            if (chance(0.2)) a.keyword = pick(['', `with${i}`, ':']);
            if (f.kind === 'containment' && !f.many && chance(0.15)) a.inline = true;
            if (f.kind === 'containment' && f.many && chance(0.15)) a.itemKeyword = `each${i}`;
            if (f.kind === 'attribute' && f.type === 'EString' && chance(0.15)) a.value = 'name';
            if (Object.keys(a).length) recFeatures[`${f.owner}.${f.name}`] = a;
        }
    });
    const roots = chance(0.3);
    const expr = chance(0.4) ? operators(r) : undefined;
    Object.assign(recClasses, expr?.classes);
    const record: SyntaxAnnotations = {
        v: 1,
        ...(Object.keys(style).length ? { style } : {}),
        ...(roots ? { roots: 'uncontained' as const } : {}),
        ...(Object.keys(recClasses).length ? { classes: recClasses } : {}),
        ...(Object.keys(recFeatures).length ? { features: recFeatures } : {}),
    };
    return { mm: expr ? { ...mm, classes: [...mm.classes, ...expr.mm] } : mm, record };
}

/**
 * An expression over `Term`, held by `Holder.expr`: the primary `Atom` and one to three operator classes, binary,
 * prefix and n-ary, each operand required or optional. The operands declare their bounds, as the app's metamodel
 * does (`ui/TextualTab.tsx` reads both off the D-layer); an undeclared one is the no-lookup case (discovery
 * docs/discovery/discovery_2026-12-04_ebnf_operand_bounds.md §2), which the inverse reads as its form's bounds.
 */
function operators(r: () => number): { mm: TextMetamodel['classes']; classes: Record<string, ClassAnnotation> } {
    const chance = (p: number): boolean => r() < p;
    const term = (name: string, lower: number, many = false, upper?: number) => ({ name, type: 'Term', containment: true, lower, ...(many ? { many } : {}), ...(upper !== undefined ? { upper } : {}) });
    const mm: TextMetamodel['classes'][number][] = [
        { name: 'Holder', references: [{ name: 'expr', type: 'Term', containment: true }] },
        { name: 'Term', isAbstract: true },
        { name: 'Atom', supers: ['Term'], attributes: [{ name: 'value', type: 'EInt', ...(chance(0.5) ? { lower: 1 } : {}) }] },
    ];
    const classes: Record<string, ClassAnnotation> = {};
    const prec = (): number => 1 + Math.floor(r() * 4);
    const lower = (): number => (chance(0.5) ? 1 : 0);
    const kinds = [chance(0.6), chance(0.6), chance(0.6)];
    if (!kinds.some(Boolean)) kinds[Math.floor(r() * 3)] = true;
    if (kinds[0]) {
        mm.push({ name: 'Bin', supers: ['Term'], references: [term('left', lower()), term('right', lower())] });
        classes.Bin = { operator: { symbol: '+', precedence: prec(), ...(chance(0.3) ? { assoc: 'right' as const } : {}) } };
    }
    if (kinds[1]) {
        mm.push({ name: 'Pre', supers: ['Term'], references: [term('arg', lower())] });
        classes.Pre = { operator: { symbol: '!', precedence: prec() } };
    }
    if (kinds[2]) {
        mm.push({ name: 'Nar', supers: ['Term'], references: [term('ops', Math.floor(r() * 3), true, chance(0.2) ? 4 : undefined)] });
        classes.Nar = { operator: { symbol: '&', precedence: prec(), ...(chance(0.5) ? { call: 'all' } : {}) } };
    }
    return { mm, classes };
}

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

describe('EBNF inverse: seeded metamodels', () => {
    it('A1 on 200 seeds', { timeout: 300_000 }, () => {
        const misses: string[] = [];
        for (const seed of SEEDS) {
            const { mm, record } = generated(seed);
            const g = forwardEbnf(mm, record);
            const inv = inverseEbnf(g);
            const back = forwardEbnf(inv.metamodel, inv.record);
            if (spaces(back) !== spaces(g)) misses.push(`seed ${seed}\n--- record ${JSON.stringify(record)}\n--- input\n${g}\n--- back\n${back}\n--- found ${JSON.stringify(inv.record)}`);
        }
        expect(misses.slice(0, 3).join('\n\n'), `${misses.length} seeds fail`).toBe('');
    });

    it('A2 on 200 seeds, the seeds each loss is needed by listed', { timeout: 600_000 }, () => {
        const misses: string[] = [];
        const bySeed: Partial<Record<Loss, number[]>> = {};
        for (const seed of SEEDS) {
            const { mm, record } = generated(seed);
            const res = neededLosses(mm, record);
            if (!res.ok) { misses.push(`seed ${seed}\n--- record ${JSON.stringify(record)}\n${res.diff}`); continue; }
            for (const l of res.needed) (bySeed[l] ??= []).push(seed);
        }
        expect(misses.slice(0, 8).join('\n\n'), `${misses.length} seeds fail: ${misses.map(m => m.split('\n')[0].slice(5)).join(' ')}`).toBe('');
        const lines = (x: Partial<Record<Loss, number[]>>): string => LOSSES.filter(l => x[l]?.length).map(l => `${l}: ${x[l]!.join(' ')}`).join('\n');
        expect(lines(bySeed)).toBe(lines(SEED_LOSSES));
    });
});

/**
 * The seeds that need each loss, by leave-one-out (every other loss applied): measured, listed, never skipped.
 */
const SEED_LOSSES: Partial<Record<Loss, number[]>> = {
    L2: [
        26, 33, 37, 51, 77, 101, 106, 108, 110, 121, 144, 164, 172
    ],
    L3: [
        4, 8, 9, 11, 12, 14, 18, 19, 20, 25, 26, 27, 28, 29, 32, 35, 36, 39, 40, 43, 44, 45, 46, 47, 50, 54, 56, 59,
        62, 64, 69, 72, 74, 76, 80, 82, 86, 87, 88, 89, 92, 96, 97, 98, 106, 107, 108, 109, 110, 113, 115, 117, 118,
        119, 120, 123, 126, 127, 130, 131, 132, 133, 135, 137, 142, 144, 149, 157, 161, 164, 182, 186, 187, 188,
        193, 197, 199, 200
    ],
    L9: [
        3, 5, 8, 9, 13, 14, 15, 23, 28, 30, 31, 32, 33, 34, 35, 36, 38, 39, 44, 45, 49, 50, 51, 52, 54, 55, 56, 57,
        58, 62, 65, 67, 68, 70, 71, 76, 78, 79, 86, 87, 89, 90, 93, 95, 99, 100, 103, 106, 108, 110, 111, 112, 116,
        117, 121, 123, 124, 127, 129, 131, 132, 134, 137, 141, 144, 145, 148, 149, 152, 153, 155, 157, 159, 161,
        162, 165, 168, 172, 174, 175, 179, 180, 181, 184, 185, 186, 189, 190, 200
    ],
    L12: [
        1, 5, 13, 16, 17, 18, 21, 24, 25, 31, 32, 33, 34, 37, 42, 46, 47, 48, 53, 55, 57, 67, 73, 78, 85, 87, 92,
        95, 99, 102, 103, 105, 107, 117, 123, 124, 125, 130, 135, 136, 150, 153, 154, 157, 160, 163, 164, 167, 171,
        173, 175, 177, 179, 182, 192
    ],
    L14: [
        1, 4, 5, 8, 9, 11, 13, 14, 17, 18, 25, 26, 27, 28, 29, 31, 32, 33, 34, 35, 37, 38, 39, 43, 45, 46, 50, 51, 53,
        54, 56, 57, 59, 62, 69, 70, 74, 76, 77, 79, 80, 82, 85, 86, 88, 89, 90, 93, 97, 99, 101, 103, 106, 107, 108,
        109, 110, 115, 117, 121, 122, 124, 126, 127, 130, 131, 132, 133, 135, 138, 142, 143, 144, 145, 147, 151, 152,
        154, 155, 157, 161, 163, 164, 168, 170, 172, 173, 174, 181, 184, 185, 187, 191, 193, 197, 199
    ],
    L15: [
        1, 9, 29, 31, 37, 51, 56, 57, 69, 77, 85, 99, 106, 109, 135, 155, 161, 185, 199
    ],
};

// ---- Refusals ------------------------------------------------------------------------------------------------------------

describe('EBNF inverse: refusals, located, never thrown', () => {
    const codes = (text: string) => inverseEbnf(text).issues.map(i => `${i.code}@${i.line}:${i.column}`);

    it('refuses two rules of one name (R-TXT-64)', () => {
        expect(codes('Model ::= {A} ;\nA ::= "A" ;\nA ::= "B" ;\n')).toContain('duplicate-rule@3:1');
    });
    it('refuses a literal holding a quote (R-TXT-65)', () => {
        expect(codes('Model ::= {A} ;\nA ::= "A" "say "hi"" ;\n').some(c => c.startsWith('literal@2:'))).toBe(true);
    });
    it('refuses a comment payload holding the comment close (R-TXT-65)', () => {
        expect(codes('Model ::= {A} ;\nA ::= "A" [x=INT (* a *) b *)] ;\n').some(c => c.startsWith('comment@2:') || c.startsWith('syntax@2:'))).toBe(true);
    });
    it('refuses the assignment ?=, which the printer never writes', () => {
        expect(codes('Model ::= {A} ;\nA ::= "A" [on?=BOOL] ;\n').some(c => c.startsWith('syntax@2:'))).toBe(true);
    });
    it('refuses a rule named as a terminal', () => {
        expect(codes('Model ::= {A} ;\nA ::= "A" ;\nINT ::= "x" ;\n')).toContain('terminal-rule@3:1');
    });
    it('reports a cross-reference with no target type comment (P1) and still builds the metamodel', () => {
        const inv = inverseEbnf('Model ::= {A} ;\nA ::= "A" [name=NAME] "{" ["other" other=REF] "}" ;\n');
        expect(inv.issues.map(i => `${i.code}@${i.line}`)).toContain('shape@2');
        expect(inv.metamodel.classes.map(c => c.name)).toEqual(['A']);
    });
    it('reports a text outside the image of the forward direction (A3) at the first difference, the metamodel built', () => {
        const inv = inverseEbnf('Model ::= {A} ;\nA ::= "A" [name=NAME] "{" "}" "again" ;\n');
        const rt = inv.issues.filter(i => i.code === 'roundtrip');
        expect(rt.map(i => `${i.line}:${i.column}`)).toEqual(['2:31']);
        expect(inv.metamodel.classes.map(c => c.name)).toEqual(['A']);
    });
});
