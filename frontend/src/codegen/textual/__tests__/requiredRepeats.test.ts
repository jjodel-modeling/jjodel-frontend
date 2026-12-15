/**
 * R-TXT-118 slice 2 (P-2026-12-13-0458): in the EBNF dialect one or more is written `f+=X {f+=X}`, with a separator
 * `f+=X {"," f+=X}`, and the import reads it as one feature of bounds 1..*. A repetition whose value differs, or a repeat
 * that is not adjacent, stays two features. Reading only: the printer is unchanged in this slice.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ClassAnnotation, FeatureAnnotation, SyntaxAnnotations } from '../annotations';
import { resolveAnnotations, withStyleOptions } from '../annotations';
import { deriveBaseGrammar } from '../baseGrammar';
import { deriveConcreteGrammar } from '../concreteGrammar';
import { ebnfDelta, isEmptyDelta } from '../ebnfDelta';
import { forwardEbnf, inverseEbnf, legacyRequiredParts, namedIds, spaces } from '../ebnfInverse';
import type { TextMetamodel } from '../metamodel';
import { classFeatures, isNameFeature } from '../metamodel';
import { parseText } from '../parser';
import type { StyleBase } from '../style';
import { styleOf } from '../style';
import { fixtures, underStyles } from './ebnfFixtures';
import { generateSamples } from './oracle';

const featuresOf = (inv: ReturnType<typeof inverseEbnf>, cls: string) => {
    const c = inv.metamodel.classes.find(x => x.name === cls)!;
    return [...(c.attributes ?? []), ...(c.references ?? [])];
};

/** `name[lower..upper]` of each feature of `cls` named `feat`, the upper -1 as `*`. */
const boundsOf = (text: string, cls: string, feat: string): string[] =>
    featuresOf(inverseEbnf(text), cls).filter(f => f.name === feat).map(f => {
        const many = !!(f as { many?: boolean }).many;
        const upper = f.upper ?? (many ? -1 : 1);
        return `${f.type}[${f.lower ?? 0}..${upper === -1 ? '*' : upper}]`;
    });

describe('R-TXT-118 slice 2: what is not fused', () => {
    it('a repetition whose value differs, `f+=X {f+=Y}`, stays two features', () => {
        const text = 'Model ::= {A} ;\nA ::= "a" "{" ps+=P {ps+=Q} "}" ;\nP ::= "p" ;\nQ ::= "q" ;\n';
        expect(boundsOf(text, 'A', 'ps')).toEqual(['P[1..1]', 'Q[0..*]']);
    });

    it('a repeat that is not adjacent, `f+=X "k" {f+=X}`, stays two features', () => {
        const text = 'Model ::= {A} ;\nA ::= "a" "{" ps+=P "k" {ps+=P} "}" ;\nP ::= "p" ;\n';
        expect(boundsOf(text, 'A', 'ps')).toEqual(['P[1..1]', 'P[0..*]']);
    });

    it('a repetition of an attribute with another terminal stays two features', () => {
        const text = 'Model ::= {A} ;\nA ::= "a" "(" vs+=INT {"," vs+=FLOAT} ")" ;\n';
        expect(boundsOf(text, 'A', 'vs')).toEqual(['EInt[1..1]', 'EFloat[0..*]']);
    });
});

describe('R-TXT-118 slice 2: one or more reads as one feature of bounds 1..*', () => {
    it('a block, `"{" ps+=P {ps+=P} "}"`', () => {
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" "{" ps+=P {ps+=P} "}" ;\nP ::= "p" v=INT ;\n', 'A', 'ps')).toEqual(['P[1..*]']);
    });

    it('a list with a separator, `"(" vs+=INT {"," vs+=INT} ")"`', () => {
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" "(" vs+=INT {"," vs+=INT} ")" ;\n', 'A', 'vs')).toEqual(['EInt[1..*]']);
    });

    it('a list of references, the type on the first assignment', () => {
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" name=NAME "(" rs+=REF (* A *) {"," rs+=REF} ")" ;\n', 'A', 'rs')).toEqual(['A[1..*]']);
    });

    it('a list in a group, its literals around it', () => {
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" "items" ("[" vs+=INT {"," vs+=INT} "]") "end" ;\n', 'A', 'vs')).toEqual(['EInt[1..*]']);
    });

    it('inside an optional part the form says zero or more, and a bounds comment still wins', () => {
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" ["k" ps+=P {ps+=P}] ;\nP ::= "p" v=INT ;\n', 'A', 'ps')).toEqual(['P[0..*]']);
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" ["k" ps+=P {ps+=P} (* 2..* *)] ;\nP ::= "p" v=INT ;\n', 'A', 'ps')).toEqual(['P[2..*]']);
    });

    it('the old forms still read as they did: a repetition with its comment, a bracketed list', () => {
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" "{" {ps+=P (* 1..* *)} "}" ;\nP ::= "p" v=INT ;\n', 'A', 'ps')).toEqual(['P[1..*]']);
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" ["k" ("(" [vs+=INT {"," vs+=INT}] ")") (* 1..* *)] ;\n', 'A', 'vs')).toEqual(['EInt[1..*]']);
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" ["k" ("(" [vs+=INT {"," vs+=INT}] ")")] ;\n', 'A', 'vs')).toEqual(['EInt[0..*]']);
    });

    it('the delta of an Apply from the old form to the new form of one language is empty, and so is the metamodel change', () => {
        const old = 'Model ::= {A} ;\nA ::= "a" ["ps" "{" {ps+=P (* 1..* *)} "}"] ["vs" ("(" [vs+=INT {"," vs+=INT}] ")") (* 1..* *)] ;\nP ::= "p" v=INT ;\n';
        const now = 'Model ::= {A} ;\nA ::= "a" "ps" "{" ps+=P {ps+=P} "}" "vs" ("(" vs+=INT {"," vs+=INT} ")") ;\nP ::= "p" v=INT ;\n';
        const [a, b] = [old, now].map(t => inverseEbnf(t).metamodel);
        expect(JSON.stringify(b)).toBe(JSON.stringify(a));
        expect(isEmptyDelta(ebnfDelta(a, b))).toBe(true);
    });
});

// ---- The seeds, rewritten to the one-or-more form ----------------------------------------------------------------------

// The generator of `ebnfInverse.test.ts` (seeds 1..200), copied verbatim as the discovery probe did.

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

const LIT = '"[^"]*"';
const TYPE = (t: string | undefined): string => (t ? ` (* ${t} *)` : '');
/**
 * The discovery probe's `canon`: each part of a seed's forward print holding a repetition or a list of bounds 1..*,
 * `["kw" "{" {f+=X (* 1..* *)} "}"]`, `["kw" ("[" [f+=X {"," f+=X}] "]") (* 1..* *)]`, `["[" [f+=X {"," f+=X}] "]" (* 1..* *)]`,
 * and a repetition with an item keyword, `{"each0" f+=X (* 1..* *)}`, written in the one-or-more form with the part bare, as slice 3 is to print it; a reference keeps its type.
 */
const canon = (text: string): string => text
    .replace(new RegExp(`\\[((?:${LIT} )*)\\{(\\w+)\\+=(\\w+) \\(\\* (?:(\\w+) )?1\\.\\.\\* \\*\\)\\}((?: ${LIT})*)\\]`, 'g'),
        (_m, pre: string, f: string, x: string, t: string | undefined, post: string) => `${pre}${f}+=${x}${TYPE(t)} {${f}+=${x}}${post}`)
    .replace(new RegExp(`\\[((?:${LIT} )*)\\((${LIT}) \\[(\\w+)\\+=(\\w+) \\{(${LIT}) \\3\\+=\\4\\}\\] (${LIT})\\) \\(\\* (?:(\\w+) )?1\\.\\.\\* \\*\\)((?: ${LIT})*)\\]`, 'g'),
        (_m, pre: string, o: string, f: string, x: string, s: string, c: string, t: string | undefined, post: string) => `${pre}(${o} ${f}+=${x} {${s} ${f}+=${x}} ${c})${TYPE(t)}${post}`)
    .replace(new RegExp(`\\[((?:${LIT} )*)(${LIT}) \\[(\\w+)\\+=(\\w+) \\{(${LIT}) \\3\\+=\\4\\}\\] (${LIT}) \\(\\* (?:(\\w+) )?1\\.\\.\\* \\*\\)((?: ${LIT})*)\\]`, 'g'),
        (_m, pre: string, o: string, f: string, x: string, s: string, c: string, t: string | undefined, post: string) => `${pre}${o} ${f}+=${x}${TYPE(t)} {${s} ${f}+=${x}} ${c}${post}`)
    .replace(new RegExp(`\\{(${LIT}) (\\w+)\\+=(\\w+) \\(\\* (?:(\\w+) )?1\\.\\.\\* \\*\\)\\}`, 'g'),
        (_m, k: string, f: string, x: string, t: string | undefined) => `${k} ${f}+=${x}${TYPE(t)} {${k} ${f}+=${x}}`);

describe('R-TXT-118 slice 2: the seeds in the one-or-more form', () => {
    it('every seed text holding a repetition or list of bounds 1..* gives the metamodel of its old form', { timeout: 300_000 }, () => {
        const differ: string[] = [];
        let texts = 0;
        let rewritten = 0;
        for (const seed of SEEDS) {
            const { mm, record } = generated(seed);
            // The print before slice 3: since slice 3 the printer writes one or more itself.
            const old = midForm(forwardEbnf(mm, record, { bracketed: true }));
            const now = canon(old);
            if (now === old) continue;
            texts++;
            rewritten += (old.match(/1\.\.\* \*\)/g) ?? []).length - (now.match(/1\.\.\* \*\)/g) ?? []).length;
            const a = JSON.stringify(inverseEbnf(old).metamodel);
            const b = JSON.stringify(inverseEbnf(now).metamodel);
            if (a !== b) differ.push(`seed ${seed}\n--- old\n${old}\n--- new\n${now}`);
        }
        // Measured on this tree: 81 parts rewritten (27 repetitions, 54 lists). The two repetitions with a terminator,
        // `{ops+=Term_ (* 1..* *) ";"}`, are left as written, as the probe left them: `f+=X ";" {f+=X ";"}` is not this slice's form.
        expect({ rewritten, texts: texts > 0 }).toEqual({ rewritten: 81, texts: true });
        expect(differ.slice(0, 2).join('\n\n'), `${differ.length} of ${texts} texts differ`).toBe('');
    });
});

// ---- Slice 3: the old forms keep their record (P-2026-12-13-0608) -----------------------------------------------------

/** The metamodel and record of a text, as one digest (requiredParts.test.ts). */
const digest = (text: string): string => {
    const inv = inverseEbnf(text);
    return createHash('sha256').update(JSON.stringify({ metamodel: inv.metamodel, record: inv.record })).digest('hex').slice(0, 16);
};

type CorpusText = { readonly label: string; readonly mm: TextMetamodel; readonly record: SyntaxAnnotations | null };

/** The corpus of the discovery: every fixture of `ebnfFixtures.ts` with each record under the three styles, and the 200 seeds. */
async function corpus(): Promise<CorpusText[]> {
    const out: CorpusText[] = [];
    for (const f of await fixtures()) {
        for (const [rn, r] of [['none', null] as const, ...f.records]) {
            for (const [sn, rec] of underStyles(r)) out.push({ label: `${f.name} / ${rn} / ${sn}`, mm: f.mm, record: rec });
        }
    }
    for (const seed of SEEDS) out.push({ label: `seed ${seed}`, ...generated(seed) });
    return out;
}

/** A bounds comment of a repetition or a list of lower bound 1 or more, `(* 1..* *)`, `(* Alpha 2..3 *)`. */
const REPEAT_BOUND = /\(\* (?:\w+ )?[1-9]\d*\.\.(?:\*|\d+) \*\)/;

/**
 * The form printed between slices 1 and 3, from the bracketed print: each single required part bare (slice 1), a
 * repetition or list of lower bound 1 or more still in its bracketed part with its bounds comment.
 */
const midForm = (bracketed: string): string => bracketed.replace(
    new RegExp(`\\[((?:${LIT} )*)(\\w+)=(\\w+) \\(\\* (?:(\\w+) )?1 \\*\\)((?: ${LIT})*)\\]`, 'g'),
    (_m, pre: string, f: string, x: string, t: string | undefined, post: string) => `${pre}${f}=${x}${TYPE(t)}${post}`);

/** A language with a 1..* containment and a 1..* list, in the old form, as the printer wrote it before slice 1. */
const HAND_OLD = `Model ::= {Sys | Part} ;
Sys   ::= "Sys" [name=NAME (* 1 *)] "{" ["parts" "{" {parts+=Part (* 1..* *)} "}"] "}" ;
Part  ::= "Part" [name=NAME (* 1 *)] "{" ["vals" ("[" [vals+=INT {"," vals+=INT}] "]") (* 1..* *)] ["tags" ("[" [tags+=STRING {"," tags+=STRING}] "]")] "}" ;
`;

/**
 * The digest of the metamodel and record of each corpus text whose bracketed print holds a repetition or list of lower
 * bound 1 or more: [old form, the form printed between slices 1 and 3]. Taken on 9c270bf22, before the first edit of
 * slice 3.
 */
const PINNED: Readonly<Record<string, readonly [string, string]>> = {
    'seed 1': ['3ec6eca12b2dd037', '3ec6eca12b2dd037'],
    'seed 3': ['7d4cb8e68bf76b17', '7d4cb8e68bf76b17'],
    'seed 4': ['d8a8423080b540c1', 'd8a8423080b540c1'],
    'seed 16': ['1635e2566c178f4a', '1635e2566c178f4a'],
    'seed 18': ['fd48e6bb40005f05', 'fd48e6bb40005f05'],
    'seed 19': ['ada403d3b974363c', 'ada403d3b974363c'],
    'seed 23': ['a51c9686914b46f0', 'a51c9686914b46f0'],
    'seed 26': ['2b31e3757ac895e3', '2b31e3757ac895e3'],
    'seed 28': ['2de6facc3e5ce6ca', '2de6facc3e5ce6ca'],
    'seed 30': ['a511cb1e9e922d98', 'a511cb1e9e922d98'],
    'seed 33': ['97763f654a525a50', '97763f654a525a50'],
    'seed 34': ['f5ee584112313584', 'f5ee584112313584'],
    'seed 35': ['2bdf8b6dd9909b85', '2bdf8b6dd9909b85'],
    'seed 37': ['42962010a0d520ba', '42962010a0d520ba'],
    'seed 38': ['c4b703a050dbc640', 'c4b703a050dbc640'],
    'seed 43': ['26b0e1566ec713c5', '26b0e1566ec713c5'],
    'seed 45': ['ee40e1bd2b6f4cc2', 'ee40e1bd2b6f4cc2'],
    'seed 53': ['b31c9d0759d5c885', 'b31c9d0759d5c885'],
    'seed 56': ['b0f140c92f598fa5', 'b0f140c92f598fa5'],
    'seed 58': ['d2cccc7be5cc51e6', 'd2cccc7be5cc51e6'],
    'seed 67': ['f5ccebfc3f13c4c9', 'f5ccebfc3f13c4c9'],
    'seed 68': ['da11b3b040d2a945', 'da11b3b040d2a945'],
    'seed 70': ['b17f424318ddd41e', 'b17f424318ddd41e'],
    'seed 71': ['55d214c9341da240', '55d214c9341da240'],
    'seed 74': ['b7fb9f463c6b2ca6', 'b7fb9f463c6b2ca6'],
    'seed 76': ['205b9a4a491f950e', '205b9a4a491f950e'],
    'seed 77': ['9edf50beb48be3a8', '9edf50beb48be3a8'],
    'seed 83': ['978a8350754e9946', 'eed38ca7a6a7d2b1'],
    'seed 85': ['9278ac17e337dfe2', '9278ac17e337dfe2'],
    'seed 86': ['ed7a204f1fe29608', 'ed7a204f1fe29608'],
    'seed 92': ['aeb3c7a7377b96a2', 'aeb3c7a7377b96a2'],
    'seed 93': ['ced056da1af86623', 'ced056da1af86623'],
    'seed 95': ['fa8ddac151783c81', 'fa8ddac151783c81'],
    'seed 102': ['7ab1fa9d2088807d', '7ab1fa9d2088807d'],
    'seed 103': ['a4e7a026079d3411', 'a4e7a026079d3411'],
    'seed 104': ['e72d10ce4594e629', 'e72d10ce4594e629'],
    'seed 105': ['2b11b644d81042ac', '2b11b644d81042ac'],
    'seed 109': ['f2d413330aeb8f3b', 'f2d413330aeb8f3b'],
    'seed 111': ['2deee99c79f4ee0d', '2deee99c79f4ee0d'],
    'seed 121': ['83cc0491543e563a', '83cc0491543e563a'],
    'seed 124': ['e135a6ba41e1b501', 'e135a6ba41e1b501'],
    'seed 126': ['760ad53d771c4827', '760ad53d771c4827'],
    'seed 127': ['6f12782d8f2b28e1', '6f12782d8f2b28e1'],
    'seed 129': ['3beeb74704fa98fa', '3beeb74704fa98fa'],
    'seed 131': ['cc1c9c098d71a2c0', 'cc1c9c098d71a2c0'],
    'seed 134': ['f14aca3707ea9d89', 'f14aca3707ea9d89'],
    'seed 136': ['afa24944df584aef', 'afa24944df584aef'],
    'seed 147': ['2084104e8e334d33', '2084104e8e334d33'],
    'seed 149': ['ab007244ae67cae5', 'ab007244ae67cae5'],
    'seed 150': ['030a0bb1e7a89779', '030a0bb1e7a89779'],
    'seed 151': ['59bda91d9e42101c', '59bda91d9e42101c'],
    'seed 152': ['ca802f6cb7163651', 'ca802f6cb7163651'],
    'seed 153': ['9a30c264485f6b1f', '9a30c264485f6b1f'],
    'seed 156': ['048214b086805e7e', '048214b086805e7e'],
    'seed 160': ['8ad1b3c92acf8148', '8ad1b3c92acf8148'],
    'seed 162': ['5bde7d9e3fe639cf', '5bde7d9e3fe639cf'],
    'seed 166': ['4cf8405d8dc06242', '4cf8405d8dc06242'],
    'seed 167': ['5b3c6cc0a92c154a', '5b3c6cc0a92c154a'],
    'seed 168': ['e4a61d9e55949176', 'e4a61d9e55949176'],
    'seed 170': ['a7058b6d524a7801', 'a7058b6d524a7801'],
    'seed 173': ['cf62709e318bb288', 'cf62709e318bb288'],
    'seed 176': ['16d1ff1ed0e13e3b', '16d1ff1ed0e13e3b'],
    'seed 177': ['9528b81dc61cadff', '9528b81dc61cadff'],
    'seed 178': ['20163f0cca56ac88', '20163f0cca56ac88'],
    'seed 179': ['b4f6a26a2e88a3ad', 'b4f6a26a2e88a3ad'],
    'seed 187': ['3157908311477f6f', '3157908311477f6f'],
    'seed 188': ['b9e9339efe8a4029', 'b9e9339efe8a4029'],
    'seed 192': ['13ec909985e18995', '13ec909985e18995'],
    'seed 194': ['929ca18cb82f0c20', '929ca18cb82f0c20'],
    'seed 198': ['09e59b15a0758ee1', '09e59b15a0758ee1'],
};

/**
 * Seeds 43 and 58: the record asks `layout: 'line'` for Delta and for Charlie, which the grammar refused before slice 3
 * (every part after the optional name was optional, `headConflicts`) and applies since (the part holding the 1..* list
 * is required, `requiredPart`). The text stored before the slice was printed without the line: its record is the one
 * without that layout, whose bracketed print is the stored text byte for byte (measured against b38c9a478).
 */
const REFUSED_LINE: Readonly<Record<string, string>> = { 'seed 43': 'Delta', 'seed 58': 'Charlie' };

const stored = (c: CorpusText): SyntaxAnnotations | null => {
    const cls = REFUSED_LINE[c.label];
    const own = cls ? c.record?.classes?.[cls] : undefined;
    if (!c.record || !own) return c.record;
    const { layout: _line, ...rest } = own;
    return { ...c.record, classes: { ...c.record.classes, [cls]: rest } };
};

/**
 * '' when `text` reads back to the metamodel of `ref` and to a record that prints the same grammar, hence every model
 * the same way (canonically equal, R2 of the discovery); else where they differ.
 */
const canonicallyEqual = (text: string, ref: string): string => {
    const a = inverseEbnf(text);
    const b = inverseEbnf(ref);
    if (JSON.stringify(a.metamodel) !== JSON.stringify(b.metamodel)) return 'the metamodel differs';
    return forwardEbnf(b.metamodel, a.record) === forwardEbnf(b.metamodel, b.record) ? '' : 'the records print different grammars';
};

describe('R-TXT-118 slice 3: the old forms keep the record they had before the slice', () => {
    it('a hand language in the old form, and in the form of slices 1 and 2', () => {
        expect(digest(HAND_OLD)).toBe('369d90f91ae087f1');
        // The form of slices 1 and 2 keeps its metamodel and a record that prints every model the same way (chat C-2026-12-12-1200, 06:37).
        expect(canonicallyEqual(midForm(HAND_OLD), HAND_OLD)).toBe('');
    });

    it('every corpus text holding a repetition or list of lower bound 1 or more, in both old forms', { timeout: 600_000 }, async () => {
        const seen: string[] = [];
        const lost: string[] = [];
        const canonical: string[] = [];
        for (const c of await corpus()) {
            const old = forwardEbnf(c.mm, stored(c), { bracketed: true });
            if (!REPEAT_BOUND.test(old)) continue;
            seen.push(c.label);
            const pin = PINNED[c.label];
            if (!pin) continue;
            // The old bracketed form, the form of every stored text: the record byte for byte.
            if (digest(old) !== pin[0]) lost.push(`${c.label}: ${digest(old)} instead of ${pin[0]}`);
            // The form of slices 1 and 2: byte for byte, or the same metamodel and a record printing every model the same way.
            const mid = midForm(old);
            if (digest(mid) === pin[1]) continue;
            const why = canonicallyEqual(mid, old);
            if (why) lost.push(`${c.label} (slices 1-2 form): ${why}`);
            else canonical.push(c.label);
        }
        expect(seen).toEqual(Object.keys(PINNED));
        expect(lost).toEqual([]);
        // Measured on this tree: two records print the same text (R2 of the discovery), the search picks the other one.
        expect(canonical).toEqual(['seed 18', 'seed 92', 'seed 104', 'seed 147', 'seed 149', 'seed 162']);
    });
});

/** A text with its white space collapsed and none before a closing bracket: the blanks of the legacy rewrite aside. */
const tight = (t: string): string => spaces(t).replace(/ ([\]}])/g, '$1');

describe('R-TXT-118 slice 3: the legacy rewrite of an old repetition part, length-preserving', () => {
    it('a part holding a 1..* repetition or list loses its brackets and its bound; a list its inner brackets', () => {
        const now = legacyRequiredParts(HAND_OLD);
        expect(now.length).toBe(HAND_OLD.length);
        expect(tight(now)).toBe(tight(`Model ::= {Sys | Part} ;
Sys   ::= "Sys" name=NAME "{" "parts" "{" {parts+=Part} "}" "}" ;
Part  ::= "Part" name=NAME "{" "vals" ("[" vals+=INT {"," vals+=INT} "]") ["tags" ("[" [tags+=STRING {"," tags+=STRING}] "]")] "}" ;
`));
    });

    it('a repetition printed bare, with its literals, loses its bound 1..*; a reference keeps its type', () => {
        expect(tight(legacyRequiredParts('A ::= "a" {"each0" ps+=P (* 1..* *)} {ops+=T_ (* 1..* *) ";"} ;'))).toBe('A ::= "a" {"each0" ps+=P} {ops+=T_ ";"} ;');
        expect(tight(legacyRequiredParts('A ::= "a" ["rs" ("[" [rs+=REF {"," rs+=REF}] "]") (* B 1..* *)] ;'))).toBe('A ::= "a" "rs" ("[" rs+=REF {"," rs+=REF} "]") (* B *) ;');
    });

    it('other bounds keep their comment, the part its brackets only if it is a groupBy subset or optional', () => {
        expect(tight(legacyRequiredParts('A ::= "a" ["ps" "{" {ps+=P (* 2..5 *)} "}"] ;'))).toBe('A ::= "a" "ps" "{" {ps+=P (* 2..5 *)} "}" ;');
        for (const text of ['A ::= "a" ["low" {items+=Item_low (* 1..* *)}] ;', 'A ::= "a" ["ps" "{" {ps+=P} "}"] ;', 'A ::= "a" ["vs" ("[" [vs+=INT {"," vs+=INT}] "]")] ;']) {
            expect(legacyRequiredParts(text)).toBe(text);
        }
    });
});

describe('R-TXT-118 slice 3: one or more as `S {S}`, S one assignment and literals', () => {
    it('a repetition with a terminator, `ops+=T_ ";" {ops+=T_ ";"}`, reads as one feature 1..*', () => {
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" "{" ps+=P ";" {ps+=P ";"} "}" ;\nP ::= "p" v=INT ;\n', 'A', 'ps')).toEqual(['P[1..*]']);
    });

    it('a repetition with an item keyword, `"each" ps+=P {"each" ps+=P}`, reads as one feature 1..*', () => {
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" "{" "each" ps+=P {"each" ps+=P} "}" ;\nP ::= "p" v=INT ;\n', 'A', 'ps')).toEqual(['P[1..*]']);
    });

    it('a run whose literals differ from the repetition stays two features', () => {
        expect(boundsOf('Model ::= {A} ;\nA ::= "a" "{" ps+=P ";" {ps+=P ","} "}" ;\nP ::= "p" v=INT ;\n', 'A', 'ps')).toEqual(['P[1..1]', 'P[0..*]']);
    });
});

describe('R-TXT-118 slice 3: the new print of one or more', () => {
    it('the hand language prints its 1..* block and list bare, as one or more', () => {
        const inv = inverseEbnf(HAND_OLD);
        const text = forwardEbnf(inv.metamodel, inv.record, { explicit: true });
        expect(text).toContain('"parts" "{" parts+=Part {parts+=Part} "}"');
        expect(text).toContain('"vals" ("[" vals+=INT {"," vals+=INT} "]")');
        expect(text).toContain('["tags" ("[" [tags+=STRING {"," tags+=STRING}] "]")]');
        expect(canonicallyEqual(text, HAND_OLD)).toBe('');
    });

    it('other bounds keep their comment: a 2..* repetition is not printed as one or more', () => {
        const text = 'Model ::= {A} ;\nA ::= "a" "{" ["ps" "{" {ps+=P (* 2..* *)} "}"] "}" ;\nP ::= "p" v=INT ;\n';
        const inv = inverseEbnf(text);
        const now = forwardEbnf(inv.metamodel, inv.record, { explicit: true });
        // The repetition alone between the block's braces: `ps+=P (* 2..* *) {ps+=P (* 2..* *)}` is the 2..* mutant.
        expect(now).toContain('"ps" "{" {ps+=P (* 2..* *)} "}"');
    });

    it('every corpus text holding a repetition or list of lower bound 1 or more, printed in the new form', { timeout: 600_000 }, async () => {
        let changed = 0;
        const differ: string[] = [];
        for (const c of await corpus()) {
            const old = forwardEbnf(c.mm, stored(c), { bracketed: true });
            if (!REPEAT_BOUND.test(old)) continue;
            const now = forwardEbnf(c.mm, stored(c));
            if (now === midForm(old)) continue;
            changed++;
            const why = canonicallyEqual(now, old);
            if (why) differ.push(`${c.label}: ${why}`);
        }
        // Measured on this tree: every one of the 70 texts changes its print (a part holding a 1..3 repetition prints bare too).
        expect(changed).toBe(70);
        expect(differ).toEqual([]);
    });

    it('the two Pascal repetitions with a terminator of the seeds read back as one feature 1..*', () => {
        const found: string[] = [];
        for (const seed of SEEDS) {
            const { mm, record } = generated(seed);
            if (!forwardEbnf(mm, record, { bracketed: true }).includes('{ops+=Term_ (* 1..* *) ";"}')) continue;
            const now = forwardEbnf(mm, record);
            expect(now).toContain('ops+=Term_ ";" {ops+=Term_ ";"}');
            expect(boundsOf(now, 'Nar', 'ops')).toEqual(['Term[1..*]']);
            found.push(`seed ${seed}`);
        }
        expect(found.length).toBe(2);
    });
});

const grammarOf = (mm: TextMetamodel, record: SyntaxAnnotations) => {
    const resolved = resolveAnnotations(record, namedIds(mm), mm);
    return deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
};

describe('R-TXT-118 slice 3: a part holding a repetition of lower bound 1 or more is required for the parser', () => {
    const inv = inverseEbnf(forwardEbnf(inverseEbnf(HAND_OLD).metamodel, inverseEbnf(HAND_OLD).record));
    const g = grammarOf(inv.metamodel, inv.record!);

    it('a complete model reads clean', () => {
        expect(parseText('Sys s { parts { Part p { vals [1, 2] } } }', g).errors).toEqual([]);
    });

    it('a model whose 1..* block part is missing reads back with an error naming the feature', () => {
        const errors = parseText('Sys s { }', g).errors.map(e => e.message);
        expect(errors.length).toBeGreaterThan(0);
        expect(errors.join('\n')).toContain('parts');
    });

    it('a model whose 1..* list part is missing reads back with an error naming the feature', () => {
        const errors = parseText('Part p { tags ["x"] }', g).errors.map(e => e.message);
        expect(errors.join('\n')).toContain('vals');
    });

    it('a 0..* part missing reads clean, as today', () => {
        expect(parseText('Part p { vals [1] }', g).errors).toEqual([]);
    });
});

/** A language whose Sys holds `part` in its block, its grammar under the record of its text. */
const sysWith = (part: string) => {
    const inv = inverseEbnf(`Model ::= {Sys | Part} ;\nSys   ::= "Sys" name=NAME "{" ${part} "}" ;\nPart  ::= "Part" name=NAME ;\n`);
    expect(inv.issues).toEqual([]);
    return grammarOf(inv.metamodel, inv.record!);
};
const errorsOf = (part: string, text: string): string[] => parseText(text, sysWith(part)).errors.map(e => e.message);

describe('R-TXT-119 slice 4: a required part given fewer values than its lower bound reads with an error (R-TXT-97)', () => {
    const MISSING = 'expected "Part" for the required "ps" of Sys; found "}"';

    it('a 1..* repetition of inline items: none is an error naming the feature and its class, one reads clean', () => {
        expect(errorsOf('ps+=Part {ps+=Part}', 'Sys s { }')).toEqual([MISSING]);
        expect(errorsOf('ps+=Part {ps+=Part}', 'Sys s { Part p }')).toEqual([]);
        expect(errorsOf('ps+=Part {ps+=Part}', 'Sys s { Part p Part q }')).toEqual([]);
        // The empty form of the block, one token.
        expect(errorsOf('ps+=Part {ps+=Part}', 'Sys s {}')).toEqual(['expected "Part" for the required "ps" of Sys; found "{}"']);
    });

    it('a 1..* repetition with an item keyword: none is an error, one reads clean', () => {
        expect(errorsOf('"each" ps+=Part {"each" ps+=Part}', 'Sys s { }')).toEqual(['expected "each" for the required "ps" of Sys; found "}"']);
        expect(errorsOf('"each" ps+=Part {"each" ps+=Part}', 'Sys s { each Part p }')).toEqual([]);
    });

    it('a 0..* repetition with no item reads clean, as today', () => {
        expect(errorsOf('{ps+=Part}', 'Sys s { }')).toEqual([]);
        expect(errorsOf('{"each" ps+=Part}', 'Sys s { }')).toEqual([]);
    });

    it('a 2..* repetition: one item is an error, two read clean', () => {
        expect(errorsOf('{ps+=Part (* 2..* *)}', 'Sys s { Part p }')).toEqual([MISSING]);
        expect(errorsOf('{ps+=Part (* 2..* *)}', 'Sys s { Part p Part q }')).toEqual([]);
    });

    it('the model is still read, the object with its other features', () => {
        const read = parseText('Sys s { }', sysWith('ps+=Part {ps+=Part}'));
        expect(read.objects.map(o => [o.cls, o.slots.name])).toEqual([['Sys', 's']]);
    });

    it('not closed here: an empty 1..* list, `vals []`, still reads clean (question 1 of the slice report)', () => {
        const inv = inverseEbnf(forwardEbnf(inverseEbnf(HAND_OLD).metamodel, inverseEbnf(HAND_OLD).record));
        expect(parseText('Part p { vals [] }', grammarOf(inv.metamodel, inv.record!)).errors).toEqual([]);
    });

    it('fires on no fixture program and no seed model that reads clean today', { timeout: 600_000 }, async () => {
        const OPSEM = join(__dirname, '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures');
        const PROGRAMS: readonly (readonly [string, string])[] = [
            ['tiny/tiny.ebnf', 'tiny/gcd.tiny'], ['tiny/tiny.ebnf', 'tiny/gcd_free.tiny'], ['tiny/tiny.ebnf', 'tiny/overflow.tiny'],
            ['tiny2/tiny2.ebnf', 'tiny2/gcd2.tiny'], ['tiny2/tiny2.ebnf', 'tiny2/gcd2_free.tiny'],
            ['tiny3/tiny3.ebnf', 'tiny3/loop3.tiny'], ['tiny3/tiny3.ebnf', 'tiny3/uncaught3.tiny'], ['tiny4/tiny4.ebnf', 'tiny4/for4.tiny'],
        ];
        let models = 0;
        let clean = 0;
        const fixtureDirty: string[] = [];
        for (const [ebnf, program] of PROGRAMS) {
            const inv = inverseEbnf(readFileSync(join(OPSEM, ebnf), 'utf8'));
            const errors = parseText(readFileSync(join(OPSEM, program), 'utf8'), grammarOf(inv.metamodel, inv.record!)).errors;
            models++;
            if (errors.length) fixtureDirty.push(program);
            else clean++;
        }
        // The sentences of `oracle.ts` for every grammar of the corpus; a grammar the generator cannot walk gives none.
        for (const c of await corpus()) {
            const g = grammarOf(c.mm, c.record ?? { v: 1 });
            let texts: string[] = [];
            try { texts = generateSamples(g).map(s => s.text); } catch { texts = []; }
            for (const text of texts) {
                models++;
                if (!parseText(text, g).errors.length) clean++;
            }
        }
        expect(fixtureDirty).toEqual([]);
        // Taken before the check on node 26.8.1 (the seeds' generator sorts with a random comparator, an engine's own
        // order, P-2026-12-13-1210): 11086 models, 3732 clean. Every one of them still reads clean, and no error changed.
        expect({ models, clean }).toEqual({ models: 11086, clean: 3732 });
    });
});

const OPSEM = join(__dirname, '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures');

/** `tiny4.ebnf` as it stood before slice 4 (P-2026-12-13-1942), in the old form. */
const TINY4_OLD = `Model     ::= {Program} ;
Program   ::= "program" name=NAME "{" {vars+=Decl} {body+=Stmt_} "}" ;
Decl      ::= "var" name=NAME [":" type=Type_ (* 1 *)] ["=" init=Expr_] ;
BoolType  ::= "bool" ; (* extends Type *)
RangeType ::= [lo=INT (* 1 *)] [".." hi=INT (* 1 *)] ; (* extends Type *)
While     ::= "while" ["(" cond=Expr_ (* 1 *) ")"] ["do" body=Stmt_ (* 1 *)] ; (* extends Stmt *)
If        ::= "if" ["(" cond=Expr_ (* 1 *) ")"] ["then" then=Stmt_ (* 1 *)] ["else" else=Stmt_ (* 1 *)] ; (* extends Stmt *)
Assign    ::= "set" [target=REF (* Decl 1 *)] [":=" value=Expr_ (* 1 *)] ; (* extends Stmt *)
Block     ::= "{" {stmts+=Stmt_} "}" ; (* extends Stmt *)
For       ::= "for" ["(" init=Stmt_ (* 1 *)] [";" cond=Expr_ (* 1 *)] [";" step=Stmt_ (* 1 *) ")"] ["do" body=Stmt_ (* 1 *)] ; (* extends Stmt *)
Break     ::= "break" ; (* extends Stmt *)
Continue  ::= "continue" ; (* extends Stmt *)
IntLit    ::= value=INT ; (* extends Expr *)
VarRef    ::= var=REF (* Decl *) ; (* extends Expr *)
Stmt_     ::= While | If | Assign | Block | Break | Continue | For ;
Type_     ::= BoolType | RangeType ;
Expr_     ::= Disj ;
Disj      ::= Conj {"||" Conj} ;
Conj      ::= Rel {"&&" Rel} ;
Rel       ::= Sum {("==" | "<") Sum} ;
Sum       ::= Term {("+" | "-") Term} ;
Term      ::= Factor {"*" Factor} ;
Factor    ::= {("!" | "-")} Atom ;
Atom      ::= IntLit | VarRef | "(" Expr_ ")" ;
`;

describe('R-TXT-119 slice 4: tiny4.ebnf in the new form', () => {
    const tiny4 = readFileSync(join(OPSEM, 'tiny4', 'tiny4.ebnf'), 'utf8');

    it('is the forward print of its own metamodel and record, token for token, with no bounds comment of a required part', () => {
        const now = inverseEbnf(tiny4);
        expect(now.issues).toEqual([]);
        expect(spaces(forwardEbnf(now.metamodel, now.record, { explicit: true }))).toBe(spaces(tiny4));
        expect(tiny4).not.toContain('(* 1 *)');
        expect(spaces(tiny4)).toContain(spaces('For ::= "for" "(" init=Stmt_ ";" cond=Expr_ ";" step=Stmt_ ")" "do" body=Stmt_ ; (* extends Stmt *)'));
    });

    it('is the forward print of the metamodel and record its old form reads to', { timeout: 180_000 }, () => {
        const old = inverseEbnf(TINY4_OLD);
        expect(spaces(forwardEbnf(old.metamodel, old.record, { explicit: true }))).toBe(spaces(tiny4));
    });

    it('its old form gives the same metamodel, and the record it had before the slice byte for byte', { timeout: 180_000 }, () => {
        // The digest of requiredParts.test.ts, taken on 1b94c8b95 when tiny4.ebnf was this text.
        expect(digest(TINY4_OLD)).toBe('142cf7c520b7c54d');
        expect(JSON.stringify(inverseEbnf(TINY4_OLD).metamodel)).toBe(JSON.stringify(inverseEbnf(tiny4).metamodel));
    });
});
