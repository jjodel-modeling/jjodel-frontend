/**
 * R-TXT-118 slice 1 (P-2026-12-13-0150): in the EBNF dialect a required part (lower bound 1, R-TXT-97) prints bare,
 * `":" type=Type_`, not `[":" type=Type_ (* 1 *)]`. The inverse reads both forms forever (R-TXT-119): a text holding
 * the old form is matched first against the bracketed print, so it gets the record it got before the slice; a text in
 * the new form gets a record that prints every model, and every model with one required part unset, as the old one.
 * `legacyRequiredParts`, the length-preserving rewrite of the old form, detects the old form and rewrites nothing.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { SyntaxAnnotations } from '../annotations';
import { resolveAnnotations, withStyleOptions } from '../annotations';
import { deriveBaseGrammar } from '../baseGrammar';
import { deriveConcreteGrammar } from '../concreteGrammar';
import { forwardEbnf, inverseEbnf, legacyRequiredParts, namedIds, spaces } from '../ebnfInverse';
import type { TextMetamodel, TextObject } from '../metamodel';
import { classFeatures } from '../metamodel';
import { parseText } from '../parser';
import { printTextModel } from '../printer';
import { styleOf } from '../style';

/**
 * The inverse of a text, computed once per file and copied on each call (P-2026-12-14-1858): its record search is the
 * slow part of these tests, and they read the same texts many times over.
 */
const inverses = new Map<string, ReturnType<typeof inverseEbnf>>();
const inverseOf = (text: string): ReturnType<typeof inverseEbnf> => {
    let r = inverses.get(text);
    if (!r) inverses.set(text, (r = inverseEbnf(text)));
    return structuredClone(r);
};

const OPSEM = join(__dirname, '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures');
const fixture = (dir: string, file: string): string => readFileSync(join(OPSEM, dir, file), 'utf8');

/** `tiny3.ebnf` as it stood before slice 1, in the old form. */
const TINY3_OLD = `Model     ::= {Program} ;
Program   ::= "program" name=NAME "{" {vars+=Decl} {body+=Stmt_} "}" ;
Decl      ::= "var" name=NAME [":" type=Type_ (* 1 *)] ["=" init=Expr_] ;
BoolType  ::= "bool" ; (* extends Type *)
RangeType ::= [lo=INT (* 1 *)] [".." hi=INT (* 1 *)] ; (* extends Type *)
While     ::= "while" ["(" cond=Expr_ (* 1 *) ")"] ["do" body=Stmt_ (* 1 *)] ; (* extends Stmt *)
If        ::= "if" ["(" cond=Expr_ (* 1 *) ")"] ["then" then=Stmt_ (* 1 *)] ["else" else=Stmt_ (* 1 *)] ; (* extends Stmt *)
Assign    ::= "set" [target=REF (* Decl 1 *)] [":=" value=Expr_ (* 1 *)] ; (* extends Stmt *)
Block     ::= "{" {stmts+=Stmt_} "}" ; (* extends Stmt *)
Break     ::= "break" ; (* extends Stmt *)
Continue  ::= "continue" ; (* extends Stmt *)
IntLit    ::= value=INT ; (* extends Expr *)
VarRef    ::= var=REF (* Decl *) ; (* extends Expr *)
Stmt_     ::= While | If | Assign | Block | Break | Continue ;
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

/** `tiny4.ebnf` as it stood before slice 4 (P-2026-12-13-1942): Tiny3 in the old form with For. */
const TINY4_OLD = TINY3_OLD
    .replace('Break     ::=', 'For       ::= "for" ["(" init=Stmt_ (* 1 *)] [";" cond=Expr_ (* 1 *)] [";" step=Stmt_ (* 1 *) ")"] ["do" body=Stmt_ (* 1 *)] ; (* extends Stmt *)\nBreak     ::=')
    .replace('Continue ;', 'Continue | For ;');

/** The metamodel and record of a text, as one digest. */
const digest = (text: string): string => {
    const inv = inverseOf(text);
    return createHash('sha256').update(JSON.stringify({ metamodel: inv.metamodel, record: inv.record })).digest('hex').slice(0, 16);
};

describe('R-TXT-118: the old-form fixtures read as before slice 1', () => {
    // Taken on 1b94c8b95, before the first edit of the slice.
    const BEFORE: Readonly<Record<string, string>> = {
        'tiny/tiny.ebnf': '97dbb19627b37535',
        'tiny2/tiny2.ebnf': '2655d00a550f170b',
        'expr/expr.ebnf': '8fb742f04e3e3e41',
        'tiny4/tiny4.ebnf': '142cf7c520b7c54d',
    };
    for (const [path, expected] of Object.entries(BEFORE)) {
        it(`${path}: same metamodel and record (f)`, () => {
            const [dir, file] = path.split('/');
            expect(digest(dir === 'tiny4' ? TINY4_OLD : fixture(dir, file))).toBe(expected);
        }, 180_000);
    }
});

describe('R-TXT-118: Tiny3 in the old form', () => {
    it('reads as before slice 1 (f)', () => {
        expect(digest(TINY3_OLD)).toBe('924431743c507a7a');
    });
});

describe('R-TXT-118: the legacy rewrite of the old form, length-preserving', () => {
    it('blanks the brackets and the bound 1 of a required part, a reference keeping its type', () => {
        const old = 'Assign ::= "set" [target=REF (* Decl 1 *)] [":=" value=Expr_ (* 1 *)] ;';
        const now = legacyRequiredParts(old);
        expect(now).toBe('Assign ::= "set"  target=REF (* Decl *)     ":=" value=Expr_          ;');
        expect(now.length).toBe(old.length);
    });

    it('leaves an optional part, a derived name and a part with no bound comment as written', () => {
        const text = 'Decl ::= [name=NAME] (* else name = d{n} *) ["=" init=INT] ["x" lo=INT (* 0..1 *)] ;';
        expect(legacyRequiredParts(text)).toBe(text);
    });

    it('rewrites Tiny3 in the old form to a text of the same length', () => {
        const now = legacyRequiredParts(TINY3_OLD);
        expect(now.length).toBe(TINY3_OLD.length);
        expect(now).not.toContain('(* 1 *)');
        expect(now).toContain('(* Decl *)');
    });

    it('(c) a part holding a required and an optional feature is left as written', () => {
        const text = 'X ::= "x" ["k" a=INT (* 1 *) b=INT] ;';
        expect(legacyRequiredParts(text)).toBe(text);
    });

    it('(d) a required part inside an alternative is left as written', () => {
        const text = 'X ::= "x" ("a" | ["k" v=INT (* 1 *)]) ;';
        expect(legacyRequiredParts(text)).toBe(text);
    });
});

const grammarOf = (mm: TextMetamodel, record: SyntaxAnnotations) => {
    const resolved = resolveAnnotations(record, namedIds(mm), mm);
    return deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
};

/** The features an old-form text holds in a required part, `Cls.f` for each `f=X (* 1 *)` of the rule of `Cls`. */
const requiredPartsOf = (oldText: string): Set<string> => {
    const out = new Set<string>();
    for (const line of oldText.split('\n')) {
        const cls = /^(\w+)\s*::=/.exec(line)?.[1];
        if (cls) for (const m of line.matchAll(/(\w+)=\w+ \(\* (?:\w+ )?1 \*\)/g)) out.add(`${cls}.${m[1]}`);
    }
    return out;
};

/** The first place two texts differ, white space aside, with some context. */
const firstDiff = (a: string, b: string): string => {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return `${a.slice(Math.max(0, i - 30), i + 30)} | ${b.slice(Math.max(0, i - 30), i + 30)}`;
};

/**
 * Where two records of a metamodel print a model text differently: the model `program` reads under `before`, then the
 * complete model and each model with one of the `required` parts unset print under both records.
 */
function modelTextDifferences(mm: TextMetamodel, before: SyntaxAnnotations, after: SyntaxAnnotations, program: string, required: Set<string>): string[] {
    const gb = grammarOf(mm, before);
    const ga = grammarOf(mm, after);
    const read = parseText(program, gb);
    expect(read.errors).toEqual([]);
    const out: string[] = [];
    const compare = (label: string, objects: readonly TextObject[]): void => {
        const b = spaces(printTextModel(gb, objects).text);
        const a = spaces(printTextModel(ga, objects).text);
        if (a !== b) out.push(`${label}: ${firstDiff(b, a)}`);
    };
    compare('complete', read.objects);
    const done = new Set<string>();
    for (const o of read.objects) {
        const c = mm.classes.find(x => x.name === o.cls)!;
        for (const f of classFeatures(mm, c)) {
            if (!required.has(`${f.owner}.${f.name}`) && !required.has(`${o.cls}.${f.name}`)) continue;
            if (o.slots[f.name] === undefined || done.has(`${o.cls}.${f.name}`)) continue;
            done.add(`${o.cls}.${f.name}`);
            const { [f.name]: unset, ...slots } = o.slots;
            // The objects the part contained go with it.
            const gone = new Set<string>(f.kind === 'containment' ? [unset].flat().filter((x): x is string => typeof x === 'string') : []);
            for (let grew = true; grew;) {
                grew = false;
                for (const x of read.objects) {
                    if (!gone.has(x.id)) continue;
                    const xc = mm.classes.find(y => y.name === x.cls)!;
                    for (const g of classFeatures(mm, xc)) {
                        if (g.kind !== 'containment') continue;
                        for (const id of [x.slots[g.name]].flat()) if (typeof id === 'string' && !gone.has(id)) { gone.add(id); grew = true; }
                    }
                }
            }
            compare(`no ${o.cls}.${f.name}`, read.objects.filter(x => !gone.has(x.id)).map(x => (x === o ? { ...x, slots } : x)));
        }
    }
    return out;
}

const attrs = (inv: ReturnType<typeof inverseEbnf>, cls: string) => {
    const c = inv.metamodel.classes.find(x => x.name === cls)!;
    return [...(c.attributes ?? []), ...(c.references ?? [])];
};

describe('R-TXT-118: the forward printer on Tiny3', () => {
    const tiny3 = fixture('tiny3', 'tiny3.ebnf');
    const old = inverseOf(TINY3_OLD);

    it('(a) the forward print of the metamodel and record of Tiny3 is the new tiny3.ebnf, token for token', () => {
        expect(spaces(forwardEbnf(old.metamodel, old.record, { explicit: true }))).toBe(spaces(tiny3));
        expect(tiny3).not.toContain('(* 1 *)');
        expect(tiny3).toContain('"if" "(" cond=Expr_ ")" "then" then=Stmt_ "else" else=Stmt_ ;');
    });

    it('the bracketed print of the same record is Tiny3 in the old form (R-TXT-119)', () => {
        expect(spaces(forwardEbnf(old.metamodel, old.record, { bracketed: true, explicit: true }))).toBe(spaces(TINY3_OLD));
    });
});

describe('R-TXT-119: a text in the new form reads to the same metamodel and prints models as before', () => {
    const CASES: readonly (readonly [string, readonly string[]])[] = [
        ['tiny3/tiny3.ebnf', ['tiny3/loop3.tiny', 'tiny3/uncaught3.tiny']],
        ['tiny2/tiny2.ebnf', ['tiny2/gcd2.tiny']],
        ['tiny4/tiny4.ebnf', ['tiny4/for4.tiny']],
        ['tiny/tiny.ebnf', ['tiny/gcd.tiny']],
    ];
    for (const [ebnf, programs] of CASES) {
        it(`${ebnf} printed in the new form (b)`, () => {
            const [dir, file] = ebnf.split('/');
            const oldText = dir === 'tiny3' ? TINY3_OLD : dir === 'tiny4' ? TINY4_OLD : fixture(dir, file);
            const old = inverseOf(oldText);
            const text = forwardEbnf(old.metamodel, old.record);
            const now = inverseOf(text);
            // tiny4 has no exact record before the slice (A1 at its `For` rule), its closest one; its new form has one.
            expect(old.issues.map(i => i.code)).toEqual(dir === 'tiny4' ? ['roundtrip'] : []);
            expect(now.issues).toEqual([]);
            expect(JSON.stringify(now.metamodel)).toBe(JSON.stringify(old.metamodel));
            const required = requiredPartsOf(oldText);
            expect(required.size).toBeGreaterThan(0);
            for (const program of programs) {
                const [pd, pf] = program.split('/');
                expect(modelTextDifferences(old.metamodel, old.record, now.record, fixture(pd, pf), required)).toEqual([]);
            }
        }, 180_000);
    }

    it('a While with no cond prints `while do` under the record the new Tiny3 gets', () => {
        const now = inverseOf(fixture('tiny3', 'tiny3.ebnf'));
        const g = grammarOf(now.metamodel, now.record);
        const read = parseText('program p { while (1) do break }', g);
        expect(read.errors).toEqual([]);
        const objects = read.objects.map(o => (o.cls === 'While' ? { ...o, slots: { ...o.slots, cond: undefined } } : o));
        expect(spaces(printTextModel(g, objects).text)).toContain('while do break');
    });
});

describe('R-TXT-118: bounds the form cannot say', () => {
    it('(c) a part holding a required and an optional feature keeps the optional one at 0..1', () => {
        const inv = inverseOf('Model ::= {X} ;\nX ::= "x" ["k" a=INT (* 1 *) b=INT] ;\n');
        const [a, b] = ['a', 'b'].map(n => attrs(inv, 'X').find(f => f.name === n)!);
        expect(a.lower).toBe(1);
        expect(b.lower ?? 0).toBe(0);
    });

    it('(d) a required part inside an alternative keeps its bound', () => {
        const inv = inverseOf('Model ::= {X} ;\nX ::= "x" ("a" | ["k" v=INT (* 1 *)]) ;\n');
        expect(attrs(inv, 'X').find(f => f.name === 'v')!.lower).toBe(1);
    });

    it('(e) an issue on an old-form text points at the offset it has in that text', () => {
        const broken = TINY3_OLD.replace('["=" init=Expr_] ;', '["=" init=Expr_] Zork ;');
        expect(broken).not.toBe(TINY3_OLD);
        const issue = inverseOf(broken).issues.find(i => i.message.startsWith('Zork '));
        expect(issue?.offset).toBe(broken.indexOf('Zork'));
        const line = broken.split('\n').findIndex(l => l.includes('Zork'));
        expect(issue?.line).toBe(line + 1);
        expect(issue?.column).toBe(broken.split('\n')[line].indexOf('Zork') + 1);
    }, 180_000);

    it('a text mixing old and new rules reads to the same metamodel, the exact record of the new print, models as before', () => {
        const mixed = TINY3_OLD.replace('"while" ["(" cond=Expr_ (* 1 *) ")"] ["do" body=Stmt_ (* 1 *)]', '"while" "(" cond=Expr_ ")" "do" body=Stmt_');
        expect(mixed).not.toBe(TINY3_OLD);
        const inv = inverseOf(mixed);
        const old = inverseOf(TINY3_OLD);
        expect(JSON.stringify(inv.metamodel)).toBe(JSON.stringify(old.metamodel));
        // R-TXT-119 slice 2: the bracketed print misses it, the new print of its rewrite does: no A1 issue, the record
        // of Tiny3 in the new form, and a model prints under it as under the record of the old text.
        expect(inv.issues).toEqual([]);
        expect(JSON.stringify(inv.record)).toBe(JSON.stringify(inverseOf(fixture('tiny3', 'tiny3.ebnf')).record));
        expect(modelTextDifferences(old.metamodel, old.record, inv.record, fixture('tiny3', 'loop3.tiny'), requiredPartsOf(TINY3_OLD))).toEqual([]);
    }, 180_000);
});
