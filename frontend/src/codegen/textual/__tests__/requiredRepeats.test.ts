/**
 * R-TXT-118 slice 2 (P-2026-12-13-0458): in the EBNF dialect one or more is written `f+=X {f+=X}`, with a separator
 * `f+=X {"," f+=X}`, and the import reads it as one feature of bounds 1..*. A repetition whose value differs, or a repeat
 * that is not adjacent, stays two features. Reading only: the printer is unchanged in this slice.
 */

import { describe, expect, it } from 'vitest';
import type { ClassAnnotation, FeatureAnnotation, SyntaxAnnotations } from '../annotations';
import { ebnfDelta, isEmptyDelta } from '../ebnfDelta';
import { forwardEbnf, inverseEbnf } from '../ebnfInverse';
import type { TextMetamodel } from '../metamodel';
import { classFeatures, isNameFeature } from '../metamodel';
import type { StyleBase } from '../style';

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
            const old = forwardEbnf(mm, record);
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
