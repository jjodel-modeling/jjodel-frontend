/**
 * Probe of P-2026-12-04-0059 (EBNF to metamodel import, lane b discovery). Read-only on the product code; runs from this
 * folder with vitest's globals (no import of 'vitest', which does not resolve from docs/):
 *
 *   cd frontend && node scripts/run-quiet.mjs ebnf-probe -- node node_modules/vitest/vitest.mjs run \
 *     --root ../docs/discovery/harness --globals --environment node probe_2026-12-04_ebnf_import
 *
 * Writes its findings to .agent-logs/probe_ebnf_import.txt at the repo root.
 *
 * (1) L3: on every metamodel fixture of codegen/textual/__tests__/ with inheritance, the pull-up rule of spec §6.4 applied
 *     to the grammar the trunk derives (C-like, no record; and with the fixture's record where one is exported), the
 *     rebuilt hierarchy compared with the original.
 * (2) §6.2: two styles that print the same EBNF.
 * (3) Rule-name collisions the forward direction does not guard.
 * (4) Shapes: `?=` never printed; an expression rule spans several lines.
 *
 * The rebuild reads the grammar data (ConcreteGrammar), which the EBNF text mirrors one to one under P1 (a reference's
 * declared type) and P2 (its bounds); bounds are not compared here (every fixture's lower bounds are absent or 0..1).
 */
import { writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { deriveBaseGrammar } from '../../../frontend/src/codegen/textual/baseGrammar';
import { concreteGrammarEbnf, deriveConcreteGrammar } from '../../../frontend/src/codegen/textual/concreteGrammar';
import type { ConcreteGrammar, GrammarNode } from '../../../frontend/src/codegen/textual/concreteGrammar';
import type { TextMetamodel } from '../../../frontend/src/codegen/textual/metamodel';
import { classFeatures, isNameFeature } from '../../../frontend/src/codegen/textual/metamodel';
import { CLIKE_STYLE, INDENT_STYLE, PASCAL_STYLE } from '../../../frontend/src/codegen/textual/style';
import { resolveAnnotations, withStyleOptions } from '../../../frontend/src/codegen/textual/annotations';
import type { ElementIds, SyntaxAnnotations } from '../../../frontend/src/codegen/textual/annotations';
import { textualNotation } from '../../../frontend/src/codegen/textual/syntaxRecord';
import { DIAMOND, GARAGE, NON_DIAMOND, BOX, CASES, INNER } from '../../../frontend/src/codegen/textual/__tests__/corpus';
import { FIXTURE, metamodelOf } from '../../../frontend/src/codegen/textual/__tests__/spec';
import type { ClassSpec, Spec } from '../../../frontend/src/codegen/textual/__tests__/spec';
import { ARITH_CLIKE, ARITH_IDS, ARITH_MM, BOOL_CLIKE, BOOL_IDS, BOOL_MM } from '../../../frontend/src/codegen/textual/__tests__/boolCorpus';
import { PORT_CLIKE, PORT_IDS, PORT_MM } from '../../../frontend/src/codegen/textual/__tests__/portCorpus';
import { LIBRARY_MM, TS } from '../../../frontend/src/codegen/textual/__tests__/tolerantCorpus';

const OUT = new URL('../../../.agent-logs/probe_ebnf_import.txt', import.meta.url);
const lines: string[] = [];
const log = (s = ''): void => { lines.push(s); };

// ---- fixtures -------------------------------------------------------------------------------------------------------

/** Inline fixtures of the test files, copied verbatim (source cited); a test file is not imported, its tests would run. */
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

/** DemoESM, as textReprint.test.ts `demoEsm` reads it (copied: importing the test file would run its tests). */
async function demoEsm(): Promise<TextMetamodel> {
    const req = createRequire(new URL('../../../frontend/package.json', import.meta.url));
    const lz = req('async-lz-string');
    const json = JSON.parse(readFileSync(new URL('../../../frontend/scripts/probe/fixtures/scene_3_DemoESM.jjodel', import.meta.url), 'utf8'));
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

const annotated = (mm: TextMetamodel, record: SyntaxAnnotations, ids: ElementIds): ConcreteGrammar => textualNotation(mm, { record, issues: [] }, ids).grammar;
const plain = (mm: TextMetamodel): ConcreteGrammar => deriveConcreteGrammar(deriveBaseGrammar(mm), CLIKE_STYLE);

// ---- (1) the rebuild of spec §6.3 and §6.4 ------------------------------------------------------------------------------

/** A feature as the text shows it: name, kind, the type as printed (a terminal, an enumeration, a class), many. */
type Sig = string;
const INT = ['EInt', 'EShort', 'ELong', 'EByte', 'EBigInteger'];
const FLOAT = ['EFloat', 'EDouble', 'EBigDecimal'];
const terminalOf = (t: string): string => (INT.includes(t) ? 'INT' : FLOAT.includes(t) ? 'FLOAT' : t === 'EBoolean' ? 'BOOL' : 'STRING');

/** The original's own features, in the signature space of the text (primitive types folded to their terminal). */
function originalOwn(mm: TextMetamodel, cls: string): Sig[] {
    const c = mm.classes.find(k => k.name === cls)!;
    const enums = new Set(mm.enumerations.map(e => e.name));
    return [
        ...(c.attributes ?? []).map(a => `${a.name}:attr:${enums.has(a.type) ? a.type : a.name === 'name' && !a.many ? 'NAME' : terminalOf(a.type)}${a.many ? '*' : ''}`),
        ...(c.references ?? []).map(r => `${r.name}:${r.containment ? 'cont' : 'ref'}:${r.type}${r.many ? '*' : ''}`),
    ];
}

interface Rebuilt {
    readonly classes: Map<string, { abstract: boolean; supers: Set<string>; own: Sig[] }>;
    readonly notes: string[];
}

/** The rebuild from the grammar: object rules are concrete classes, choices are superclasses, then the pull-up of §6.4. */
function rebuild(g: ConcreteGrammar): Rebuilt {
    const notes: string[] = [];
    const choiceNames = new Set(g.rules.filter(r => r.t === 'choice').map(r => r.name));
    const typeOfRule = (name: string): string => (choiceNames.has(name) ? name.replace(/_$/, '') : name);
    const featsOf = (body: GrammarNode): Sig[] => {
        const out: Sig[] = [];
        const seen = new Set<string>();
        const visit = (n: GrammarNode): void => {
            switch (n.t) {
                case 'assign': {
                    // The name of the head is the class's `name`: kept outside `own`, as compare() reads the original.
                    if (n.feat === 'name' && n.item.t === 'tok' && n.item.terminal === 'NAME') { seen.add(n.feat); return; }
                    if (!seen.has(n.feat)) {
                        seen.add(n.feat);
                        const many = n.op === '+=';
                        const it = n.item;
                        const sig = it.t === 'rule' ? `${n.feat}:cont:${typeOfRule(it.name)}`
                            : it.t === 'xref' ? `${n.feat}:ref:${it.type}`
                                : it.t === 'lit' ? `${n.feat}:attr:${it.rule}`
                                    : it.t === 'tok' ? `${n.feat}:attr:${it.terminal}` : `${n.feat}:?`;
                        out.push(`${sig}${many ? '*' : ''}`);
                    }
                    return;
                }
                case 'seq': case 'block': n.items.forEach(visit); return;
                case 'opt': case 'star': case 'list': visit(n.item); return;
                case 'alt': n.alts.forEach(visit); return;
                default: return;
            }
        };
        visit(body);
        // The name is in the head: as the class's first feature (R-TXT-1 puts a root's name first).
        return out;
    };
    const classes: Rebuilt['classes'] = new Map();
    const full = new Map<string, Sig[]>();
    for (const r of g.rules) {
        if (r.t !== 'object' || r.name !== r.cls) continue;
        classes.set(r.cls, { abstract: false, supers: new Set(), own: [] });
        full.set(r.cls, featsOf(r.body));
    }
    // Operator classes whose rule went: their operands from the expression's alternative.
    const choices: { cls: string; alts: string[] }[] = [];
    for (const r of g.rules) {
        if (r.t !== 'choice') continue;
        const cls = r.name.replace(/_$/, '');
        if (r.body.t === 'alt') choices.push({ cls, alts: r.body.alts.flatMap(a => (a.t === 'rule' ? [a.name] : [])) });
        else if (r.body.t === 'expr') {
            const e = r.body;
            for (const o of e.operators) {
                if (!classes.has(o.cls)) {
                    classes.set(o.cls, { abstract: false, supers: new Set(), own: [] });
                    full.set(o.cls, o.operands.map(x => `${x}:cont:${cls}${o.fixity === 'nary' ? '*' : ''}`));
                }
            }
            choices.push({ cls, alts: [...e.operators.map(o => o.cls), ...e.primaries.flatMap(p => (p.t === 'rule' ? [p.name] : []))] });
        }
    }
    for (const ch of choices) {
        if (!classes.has(ch.cls)) classes.set(ch.cls, { abstract: true, supers: new Set(), own: [] });
    }
    // Nesting (not in §6.4; the probe's reading): a choice's parent is the smallest other choice whose alternatives
    // strictly contain its own; a class's supers are the minimal choices that hold it, itself excluded.
    const setOf = new Map(choices.map(c => [c.cls, new Set(c.alts)]));
    const contains = (a: Set<string>, b: Set<string>): boolean => [...b].every(x => a.has(x));
    for (const x of choices) {
        for (const y of choices) {
            if (x !== y && x.alts.length === y.alts.length && contains(setOf.get(x.cls)!, setOf.get(y.cls)!)) notes.push(`choices ${x.cls}_ and ${y.cls}_ have the same alternatives: their order is undecidable`);
        }
    }
    const holders = (member: string): string[] => choices.filter(c => c.cls !== member && setOf.get(c.cls)!.has(member)).map(c => c.cls);
    const minimal = (hs: string[]): string[] => hs.filter(h => !hs.some(k => k !== h && setOf.get(k)!.size < setOf.get(h)!.size && contains(setOf.get(h)!, setOf.get(k)!)));
    for (const c of choices) {
        const parents = minimal(choices.filter(p => p !== c && setOf.get(p.cls)!.size > setOf.get(c.cls)!.size && contains(setOf.get(p.cls)!, setOf.get(c.cls)!)).map(p => p.cls));
        for (const p of parents) classes.get(c.cls)!.supers.add(p);
    }
    for (const name of classes.keys()) {
        if (classes.get(name)!.abstract) continue;
        for (const h of minimal(holders(name))) classes.get(name)!.supers.add(h);
    }
    // The pull-up, largest choice first: the common prefix of the remaining features of its concrete members.
    const remaining = new Map([...full].map(([k, v]) => [k, [...v]]));
    for (const c of [...choices].sort((a, b) => b.alts.length - a.alts.length)) {
        const members = c.alts.filter(a => remaining.has(a));
        if (!members.length) continue;
        let k = 0;
        while (members.every(m => k < remaining.get(m)!.length && remaining.get(m)![k] === remaining.get(members[0])![k])) k++;
        const prefix = remaining.get(members[0])!.slice(0, k);
        const common = remaining.get(members[0])!.filter(f => members.every(m => remaining.get(m)!.includes(f)));
        if (common.length > prefix.length) notes.push(`${c.cls}_: ${common.length - prefix.length} common feature(s) outside the prefix, reported (${common.filter(f => !prefix.includes(f)).join(', ')})`);
        const target = classes.get(c.cls)!;
        target.own.push(...prefix);
        for (const m of members) remaining.set(m, remaining.get(m)!.slice(k));
    }
    for (const [k, v] of remaining) classes.get(k)!.own.push(...v);
    return { classes, notes };
}

/** The grammar's choices name the abstract classes; NAME counts as the attribute `name`. */
function compare(mm: TextMetamodel, r: Rebuilt): { exact: boolean; diffs: string[]; supersOk: number; supersAll: number } {
    const diffs: string[] = [];
    const named = new Set(mm.classes.filter(c => (c.attributes ?? []).some(a => a.name === 'name')).map(c => c.name));
    const orig = new Map(mm.classes.map(c => [c.name, { abstract: !!c.isAbstract, supers: new Set(c.supers ?? []), own: originalOwn(mm, c.name) }]));
    // The rebuilt classes keep the name in the head, outside `own`; the probe puts it back where R-TXT-1 would read it:
    // as a feature of the most general rebuilt class whose every concrete member is named.
    for (const [name, o] of orig) {
        const b = r.classes.get(name);
        if (!b) { diffs.push(`${name}: lost (${o.abstract ? 'abstract' : 'concrete'}, ${[...o.supers].length ? `supers ${[...o.supers].join(',')}` : 'no supers'}, own ${o.own.length ? o.own.join(' ') : 'none'})`); continue; }
        if (b.abstract !== o.abstract) diffs.push(`${name}: abstract ${o.abstract} rebuilt ${b.abstract}`);
        const os = [...o.supers].sort().join(','); const bs = [...b.supers].sort().join(',');
        if (os !== bs) diffs.push(`${name}: supers {${os}} rebuilt {${bs}}`);
        const oOwn = o.own.filter(f => !f.startsWith('name:attr:NAME')).join(' ');
        const bOwn = b.own.join(' ');
        if (oOwn !== bOwn) diffs.push(`${name}: own [${oOwn}] rebuilt [${bOwn}]`);
    }
    for (const name of r.classes.keys()) if (!orig.has(name)) diffs.push(`${name}: invented`);
    void named;
    const withSupers = mm.classes.filter(c => (c.supers ?? []).length);
    const supersOk = withSupers.filter(c => {
        const b = r.classes.get(c.name);
        return b && [...(c.supers ?? [])].sort().join(',') === [...b.supers].sort().join(',');
    }).length;
    return { exact: diffs.length === 0, diffs, supersOk, supersAll: withSupers.length };
}

/** The original's superclasses (a class some class extends), and whether the rebuild has each with its own features. */
function superclassCensus(mm: TextMetamodel, r: Rebuilt): { total: number; recovered: number; reasons: string[] } {
    const supers = [...new Set(mm.classes.flatMap(c => c.supers ?? []))];
    const reasons: string[] = [];
    let recovered = 0;
    const concreteHeirs = (s: string): string[] => mm.classes.filter(c => !c.isAbstract && (c.name === s || classFeatures(mm, c).length >= 0 && ancestors(mm, c.name).includes(s))).map(c => c.name);
    for (const s of supers) {
        const b = r.classes.get(s);
        const oOwn = originalOwn(mm, s).filter(f => !f.startsWith('name:attr:NAME')).join(' ');
        if (b && b.own.join(' ') === oOwn) { recovered++; continue; }
        const heirs = concreteHeirs(s);
        if (!b) reasons.push(`${s}: no choice rule (${heirs.length} concrete heir(s)${heirs.length === 1 ? ', the choice collapses to the class' : ', no feature is typed by it'})`);
        else reasons.push(`${s}: own [${oOwn}] rebuilt [${b.own.join(' ')}]`);
    }
    return { total: supers.length, recovered, reasons };
}

function ancestors(mm: TextMetamodel, cls: string): string[] {
    const out: string[] = [];
    const visit = (n: string): void => { for (const s of mm.classes.find(c => c.name === n)?.supers ?? []) if (!out.includes(s)) { out.push(s); visit(s); } };
    visit(cls);
    return out;
}

describe('EBNF import probe (P-2026-12-04-0059)', () => {
    it('(1) L3: the pull-up of §6.4 on the fixtures with inheritance', async () => {
        const cases: [string, TextMetamodel, ConcreteGrammar][] = [];
        const add = (name: string, mm: TextMetamodel, g?: ConcreteGrammar): void => { cases.push([name, mm, g ?? plain(mm)]); };
        add('spec FIXTURE', metamodelOf(FIXTURE));
        add('corpus DIAMOND', metamodelOf(DIAMOND));
        add('corpus NON_DIAMOND', metamodelOf(NON_DIAMOND));
        add('corpus GARAGE', metamodelOf(GARAGE));
        for (const [n, s] of [['corpus BOX', BOX], ['corpus CASES', CASES], ['corpus INNER', INNER]] as const) {
            if (metamodelOf(s).classes.some(c => (c.supers ?? []).length)) add(n, metamodelOf(s));
        }
        add('boolCorpus BOOL_MM', BOOL_MM);
        add('boolCorpus BOOL_MM + BOOL_CLIKE', BOOL_MM, annotated(BOOL_MM, BOOL_CLIKE, BOOL_IDS));
        add('boolCorpus ARITH_MM', ARITH_MM);
        add('boolCorpus ARITH_MM + ARITH_CLIKE', ARITH_MM, annotated(ARITH_MM, ARITH_CLIKE, ARITH_IDS));
        add('portCorpus PORT_MM', PORT_MM);
        add('portCorpus PORT_MM + PORT_CLIKE', PORT_MM, annotated(PORT_MM, PORT_CLIKE, PORT_IDS));
        if (LIBRARY_MM.classes.some(c => (c.supers ?? []).length)) add('tolerantCorpus LIBRARY_MM', LIBRARY_MM);
        if (TS.mm.classes.some(c => (c.supers ?? []).length)) add('tolerantCorpus TS (turnstile)', TS.mm);
        const esm = await demoEsm();
        if (esm.classes.some(c => (c.supers ?? []).length)) add('textReprint DemoESM', esm);
        for (const [n, mm] of Object.entries(INLINE)) add(n, mm);

        log('== (1) L3, the pull-up of spec §6.4 ==');
        let exact = 0; let supersOk = 0; let supersAll = 0; let scTotal = 0; let scRec = 0;
        for (const [name, mm, g] of cases) {
            const r = rebuild(g);
            const c = compare(mm, r);
            const sc = superclassCensus(mm, r);
            if (c.exact) exact++;
            supersOk += c.supersOk; supersAll += c.supersAll; scTotal += sc.total; scRec += sc.recovered;
            log(`-- ${name}: ${c.exact ? 'EXACT' : 'differs'}; classes with supers rebuilt with the same supers ${c.supersOk}/${c.supersAll}; superclasses recovered with their own features ${sc.recovered}/${sc.total}`);
            for (const d of c.diffs) log(`   diff ${d}`);
            for (const d of sc.reasons) log(`   superclass ${d}`);
            for (const n of r.notes) log(`   note ${n}`);
        }
        log(`TOTAL fixtures ${cases.length}, exact ${exact}; classes with supers rebuilt right ${supersOk}/${supersAll}; superclasses recovered ${scRec}/${scTotal}`);
        log();
    });

    it('(2) §6.2: two styles that print the same EBNF', () => {
        log('== (2) style recognition ==');
        // (a) No block in the grammar: C-like and Indentation differ only in block tokens, which a line class has none of.
        const PT: TextMetamodel = { classes: [{ name: 'Pt', attributes: [{ name: 'x', type: 'EInt' }, { name: 'y', type: 'EInt' }] }], enumerations: [] };
        const ids: ElementIds = { classes: { C_Pt: 'Pt' }, features: { F_x: { owner: 'Pt', name: 'x' }, F_y: { owner: 'Pt', name: 'y' } }, enums: {} };
        const lineRec = (base?: 'indent' | 'pascal'): SyntaxAnnotations => ({ v: 1, ...(base ? { style: { base } } : {}), classes: { C_Pt: { layout: 'line' } } });
        const ebnfOf = (rec: SyntaxAnnotations): string => concreteGrammarEbnf(annotated(PT, rec, ids));
        const clikeLine = ebnfOf(lineRec());
        const indentLine = ebnfOf(lineRec('indent'));
        const pascalLine = ebnfOf(lineRec('pascal'));
        log(`(a) one line class, C-like:      ${clikeLine.replace(/\n/g, ' / ')}`);
        log(`    one line class, Indentation: ${indentLine.replace(/\n/g, ' / ')}`);
        log(`    one line class, Pascal:      ${pascalLine.replace(/\n/g, ' / ')}`);
        log(`    C-like == Indentation: ${clikeLine === indentLine}; C-like == Pascal: ${clikeLine === pascalLine}`);
        // (b) C-like with every printed token overridden to Pascal's (R-TXT-48) against Pascal itself, on the 1709 fixture.
        const mm = metamodelOf(FIXTURE);
        const fids: ElementIds = { classes: {}, features: {}, enums: {} };
        const over: SyntaxAnnotations = { v: 1, style: { blockOpen: ['begin'], blockClose: ['end', ';'], assign: [':='], terminator: [';'], list: { open: '(', separator: ',', close: ')' } } };
        const rOver = resolveAnnotations(over, fids, mm);
        const sOver = withStyleOptions(CLIKE_STYLE, rOver);
        const gOver = deriveConcreteGrammar(deriveBaseGrammar(mm), sOver, rOver);
        const rPas = resolveAnnotations({ v: 1, style: { base: 'pascal' } }, fids, mm);
        const gPas = deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(PASCAL_STYLE, rPas), rPas);
        const same = concreteGrammarEbnf(gOver) === concreteGrammarEbnf(gPas);
        log(`(b) FIXTURE, C-like + Pascal's tokens as overrides vs Pascal: same EBNF ${same}`);
        log(`    what differs and the EBNF does not print: string ${JSON.stringify(sOver.string)} vs ${JSON.stringify(gPas.style.string)}; comments ${JSON.stringify(sOver.comments)} vs ${JSON.stringify(gPas.style.comments)}; emptyBlock ${JSON.stringify(sOver.emptyBlock)} vs ${JSON.stringify(gPas.style.emptyBlock)}; reserved ${JSON.stringify(gOver.style.reservedNames)} vs ${JSON.stringify(gPas.style.reservedNames)}`);
        // (c) The indentation style is recognisable: its marks are printed as literals.
        const gInd = deriveConcreteGrammar(deriveBaseGrammar(mm), INDENT_STYLE);
        log(`(c) FIXTURE under Indentation, first object rule: ${concreteGrammarEbnf(gInd).split('\n')[1].slice(0, 120)}...`);
        log();
    });

    it('(3) rule-name collisions the forward direction does not guard', () => {
        log('== (3) rule names ==');
        const MODEL: TextMetamodel = { classes: [{ name: 'Model', attributes: [{ name: 'n', type: 'EInt' }] }], enumerations: [] };
        const g1 = plain(MODEL);
        log(`(a) a class named Model: rules ${JSON.stringify(g1.rules.map(r => r.name))}`);
        log(`    ${concreteGrammarEbnf(g1).replace(/\n/g, ' / ')}`);
        const UNDERSCORE: TextMetamodel = {
            classes: [
                { name: 'X', isAbstract: true }, { name: 'A', supers: ['X'] }, { name: 'B', supers: ['X'] }, { name: 'X_', attributes: [{ name: 'k', type: 'EInt' }] },
                { name: 'H', references: [{ name: 'xs', type: 'X', containment: true, many: true }] },
            ],
            enumerations: [],
        };
        const g2 = plain(UNDERSCORE);
        log(`(b) an abstract X used as a type and a class X_: rules ${JSON.stringify(g2.rules.map(r => r.name))}`);
        const ENUMCLS: TextMetamodel = { classes: [{ name: 'Mode', attributes: [{ name: 'm', type: 'Mode' }] }], enumerations: [{ name: 'Mode', literals: ['a', 'b'] }] };
        const g3 = plain(ENUMCLS);
        log(`(c) a class and an enumeration both named Mode: rules ${JSON.stringify(g3.rules.map(r => r.name))}`);
        log();
    });

    it('(4) shapes: `?=` and multi-line rules', () => {
        log('== (4) shapes ==');
        const all: [string, ConcreteGrammar][] = [
            ['FIXTURE', plain(metamodelOf(FIXTURE))], ['GARAGE', plain(metamodelOf(GARAGE))],
            ['BOOL_CLIKE', annotated(BOOL_MM, BOOL_CLIKE, BOOL_IDS)], ['ARITH_CLIKE', annotated(ARITH_MM, ARITH_CLIKE, ARITH_IDS)], ['PORT_CLIKE', annotated(PORT_MM, PORT_CLIKE, PORT_IDS)],
        ];
        for (const [n, g] of all) {
            const t = concreteGrammarEbnf(g);
            log(`${n}: ${g.rules.length} rules, ${t.split('\n').length} lines, '?=' ${t.includes('?=')}`);
        }
        log('BOOL_CLIKE EBNF:');
        for (const l of concreteGrammarEbnf(annotated(BOOL_MM, BOOL_CLIKE, BOOL_IDS)).split('\n')) log(`  ${l}`);
        log('PORT_CLIKE EBNF:');
        for (const l of concreteGrammarEbnf(annotated(PORT_MM, PORT_CLIKE, PORT_IDS)).split('\n')) log(`  ${l}`);
        writeFileSync(OUT, `${lines.join('\n')}\n`);
    });
});

void isNameFeature;
