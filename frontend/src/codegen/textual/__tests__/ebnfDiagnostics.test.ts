/**
 * EBNF import diagnostics (P-2026-12-04-1755, docs/discovery/discovery_2026-12-04_ebnf_import_diagnostics.md): the
 * hints of the postfix repetitions, the layout-insensitive A1 and its anchor, the names no rule defines.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { firstDifference } from '../ebnfImport';
import { forwardEbnf, inverseEbnf } from '../ebnfInverse';
import { ebnfTokens, parseEbnf } from '../ebnfParse';
import type { TextMetamodel } from '../metamodel';
import { fixtures, underStyles } from './ebnfFixtures';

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

/** The Tiny grammar as Alfonso typed it (version A): postfix `*`. */
const TINY_A = `Program  ::= "program" ID "{" VarDecl* Block "}" ;
VarDecl  ::= "var" ID ":" Type [ "=" INT ] ";" ;
Type     ::= BoolType | RangeType ;
BoolType ::= "bool" ;
RangeType::= "range" INT ".." INT ;
Block    ::= "{" Stmt* "}" ;
Stmt     ::= Assign | If | While ;
Assign   ::= REF(VarDecl) ":=" EXPR ";" ;
If       ::= "if" "(" EXPR ")" Block [ "else" Block ] ;
While    ::= "while" "(" EXPR ")" Block ;
`;

/** Version B: the repetitions in the dialect's form. */
const TINY_B = TINY_A.replace('VarDecl* Block', '{ VarDecl } Block').replace('"{" Stmt* "}"', '"{" { Stmt } "}"');

const located = (text: string): string[] => parseEbnf(text).issues.map(i => `${i.code}@${i.line}:${i.column} ${i.message}`);

describe('EBNF import: postfix repetitions are refused with the dialect form', () => {
    it('Tiny version A: the two `*` refused at 1:38 and 6:22, each naming `{ X }`', () => {
        expect(located(TINY_A)).toEqual([
            'syntax@1:38 unexpected character `*`: the dialect has no postfix `*`, write `{ X }` for `X*`',
            'syntax@6:22 unexpected character `*`: the dialect has no postfix `*`, write `{ X }` for `X*`',
        ]);
    });
    it('`+` names `X { X }`, `?` names `[ X ]`, after a name, a literal and a bracket alike', () => {
        expect(located('X ::= a=Y+ ;')).toEqual(['syntax@1:10 unexpected character `+`: the dialect has no postfix `+`, write `X { X }` for `X+`']);
        expect(located('X ::= "y"? ;')).toEqual(['syntax@1:10 unexpected character `?`: the dialect has no postfix `?`, write `[ X ]` for `X?`']);
        expect(located('X ::= ( Y )* ;')).toEqual(['syntax@1:12 unexpected character `*`: the dialect has no postfix `*`, write `{ X }` for `X*`']);
    });
    it('the refusals that are not a postfix keep their message: `?=`, `*)`, a mark after `::=`', () => {
        expect(located('X ::= Y?= ;')).toEqual(['syntax@1:8 the assignment `?=` is not part of the dialect: the printer never writes it (R-TXT-65)']);
        expect(located('X ::= Y*) ;').map(m => m.split(' ')[0])).toEqual(['comment@1:8']);
        expect(located('X ::= * ;')).toEqual(['syntax@1:7 unexpected character `*`']);
    });
    it('`+=` stays an assignment and version B parses with no issue', () => {
        expect(located('X ::= a+=Y ;')).toEqual([]);
        expect(located(TINY_B)).toEqual([]);
    });
});

describe('EBNF import: the tokens of a text', () => {
    it('drop the layout and keep literals and comments verbatim', () => {
        const a = ebnfTokens('A ::= "a b" x=REF (* T 0..1 *) ;').map(t => t.text);
        const b = ebnfTokens('A::="a b"\n   x = REF(* T 0..1 *);').map(t => t.text);
        expect(a).toEqual(['A', '::=', '"a b"', 'x', '=', 'REF', '(* T 0..1 *)', ';']);
        expect(b).toEqual(a);
        expect(ebnfTokens('A ::= (*T*) ;').map(t => t.text)).not.toEqual(ebnfTokens('A ::= (* T *) ;').map(t => t.text));
    });
    it('carry the offsets of the source', () => {
        const text = 'Ab ::= "x" ;';
        expect(ebnfTokens(text).map(t => text.slice(t.start, t.end))).toEqual(['Ab', '::=', '"x"', ';']);
    });
});

/**
 * The same grammar in another layout, line breaks kept (an expression rule is one alternative per line): one space
 * between every two tokens, none around `::=`. Under the white-space-run comparison A1 had before, `name = NAME`,
 * `[ x ]` and `A::=` all differed from the forward text.
 */
const relaid = (text: string): string => text.split('\n').map(line => ebnfTokens(line).map(t => t.text).join(' ').replace(' ::= ', '::=')).join('\n');

const SHAPES: TextMetamodel = { classes: [
    { name: 'Scene', attributes: [{ name: 'name', type: 'EString' }], references: [{ name: 'shapes', type: 'Shape', containment: true, many: true }] },
    { name: 'Circle', supers: ['Shape'], attributes: [{ name: 'r', type: 'EInt' }] },
    { name: 'Square', supers: ['Shape'], attributes: [{ name: 'side', type: 'EInt' }] },
    { name: 'Shape', isAbstract: true, attributes: [{ name: 'name', type: 'EString' }] },
], enumerations: [] };

const roundtrips = (text: string): string[] => inverseOf(text).issues.filter(i => i.code === 'roundtrip').map(i => `${i.line}:${i.column} ${i.message}`);

describe('EBNF import: A1 compares token sequences, blind to layout', () => {
    it('a forward text in another layout raises no A1', () => {
        const text = forwardEbnf(SHAPES, null);
        expect(relaid(text)).not.toBe(text);
        expect(relaid(text)).toContain('[ name = NAME ]');
        expect(inverseOf(relaid(text)).issues).toEqual([]);
    });
    it('every fixture, under every record and style, relaid: no A1 and the record of the forward text', { timeout: 300_000 }, async () => {
        const misses: string[] = [];
        for (const f of await fixtures()) {
            for (const [rn, r] of [['none', null] as const, ...f.records]) {
                for (const [sn, rec] of underStyles(r)) {
                    const text = forwardEbnf(f.mm, rec);
                    const plain = inverseOf(text);
                    if (plain.issues.some(i => i.code === 'roundtrip')) continue;
                    const other = inverseOf(relaid(text));
                    const rt = other.issues.filter(i => i.code === 'roundtrip');
                    if (rt.length || JSON.stringify(other.record) !== JSON.stringify(plain.record)) misses.push(`${f.name} / ${rn} / ${sn}: ${JSON.stringify(rt)}`);
                }
            }
        }
        expect(misses).toEqual([]);
    });
    it('one alternative reordered: A1 at the reordered token, naming what the forward text has there', () => {
        const text = forwardEbnf(SHAPES, null).replace('{Scene | Circle | Square}', '{Scene | Square | Circle}');
        expect(text.split('\n')[0]).toBe('Model  ::= {Scene | Square | Circle} ;');
        expect(roundtrips(text)).toEqual(['1:21 no record of the catalog styles prints this text; the forward text has `Circle` here instead (A1)']);
    });
    it('Tiny version B: ID and EXPR named once each where they first stand, Type and Stmt unsuffixed, A1 at the missing Model rule', () => {
        expect(inverseOf(TINY_B).issues.map(i => `${i.code}@${i.line}:${i.column} ${i.message}`)).toEqual([
            'shape@1:24 ID is defined by no rule of the text and is not a terminal of the dialect (NAME, INT, FLOAT, BOOL, STRING, REF)',
            'shape@8:32 EXPR is defined by no rule of the text and is not a terminal of the dialect (NAME, INT, FLOAT, BOOL, STRING, REF)',
            'choice-unsuffixed@3:1 `Type` chooses among rules (BoolType, RangeType), so its name ends in `_`: rename the rule to `Type_` and use `Type_` where one of them can appear (R-TXT-116)',
            'choice-unsuffixed@7:1 `Stmt` chooses among rules (Assign, If, While), so its name ends in `_`: rename the rule to `Stmt_` and use `Stmt_` where one of them can appear (R-TXT-116)',
            'roundtrip@1:1 no record of the catalog styles prints this text; the forward text has `Model` here instead (A1)',
        ]);
    });
    it('Tiny version A: a rule the parser refused still defines its name', () => {
        const shapes = inverseOf(TINY_A).issues.filter(i => i.code === 'shape').map(i => i.message.split(' ')[0]);
        expect(shapes).toEqual(['ID', 'EXPR']);
    });
    it('an assigned name no rule defines is reported once, as the feature\'s', () => {
        const shapes = inverseOf('Model ::= {A} ;\nA ::= "A" [name=NAME] "{" ["x" x=Nowhere] "}" ;\n').issues.filter(i => i.code === 'shape');
        expect(shapes.map(i => i.message)).toEqual(['x: the rule Nowhere is not defined']);
    });
});

/**
 * R-TXT-116 (P-2026-12-11-1845, docs/discovery/discovery_2026-12-11_ebnf_choice_suffix.md): the suffix `_` names a
 * choice rule and only that (U1, `choice-suffix`); an alternation of rules is named with it (U2, `choice-unsuffixed`).
 * R-TXT-117 (P-2026-12-12-0035): so is an alias, a choice of one rule (V1, `choice-unsuffixed`), and an expression
 * rule (V2, `expr-unsuffixed`).
 */
const suffixIssues = (text: string): string[] => inverseOf(text).issues
    .filter(i => i.code === 'choice-suffix' || i.code === 'choice-unsuffixed' || i.code === 'expr-unsuffixed')
    .map(i => `${i.code}@${i.line}:${i.column} ${i.message}`);

const OPSEM_EBNF = ['expr/expr.ebnf', 'tiny/tiny.ebnf', 'tiny2/tiny2.ebnf'];

describe('EBNF import: the suffix `_` means a choice rule (R-TXT-116)', () => {
    it('U1: an object-shaped rule with the suffix is an error at its head', () => {
        expect(suffixIssues('Model ::= {Foo_} ;\nFoo_  ::= "foo" x=INT ;\n')).toEqual([
            'choice-suffix@2:1 `Foo_` ends in `_`, the mark of a choice rule, but its body is not only references to rules: a choice rule is `Foo_ ::= A | B ;`, a rule of its own drops the `_` (R-TXT-116)',
        ]);
    });
    it('U1: an alternation in parentheses, and an object shape over several lines, are not choice rules', () => {
        expect(suffixIssues('Model ::= {S_} ;\nS_ ::= (A | B) ;\nA ::= "a" x=INT ;\nB ::= "b" y=INT ;\n').map(m => m.split(' ')[0])).toEqual(['choice-suffix@2:1']);
        expect(suffixIssues('Model ::= {Foo_} ;\nFoo_ ::= "a" x=INT\n     | "b" ;\n').map(m => m.split(' ')[0])).toEqual(['choice-suffix@2:1']);
    });
    it('U1 is a blocking error, as the parser\'s are: the import refuses on any code but shape and roundtrip', () => {
        const codes = inverseOf('Model ::= {Foo_} ;\nFoo_  ::= "foo" x=INT ;\n').issues.map(i => i.code);
        expect(codes.some(c => c !== 'shape' && c !== 'roundtrip')).toBe(true);
    });
    it('the legal forms: a choice of rules, of one rule, of none, and a concrete class with concrete heirs', () => {
        expect(suffixIssues('Model ::= {P} ;\nP ::= "p" {s+=S_} ;\nS_ ::= A | B ;\nA ::= "a" x=INT ; (* extends S *)\nB ::= "b" ; (* extends S *)\n')).toEqual([]);
        expect(suffixIssues('Model ::= {X_} ;\nX ::= "x" [name=NAME] ;\nY ::= "y" ; (* extends X *)\nX_ ::= X | Y ;\n')).toEqual([]);
        expect(suffixIssues('Model ::= {P} ;\nP ::= "p" [s=S_] [t=T_] ;\nS_ ::= A ;\nA ::= "a" ;\nT_ ::= ;\n')).toEqual([]);
    });
    it('U2: Tiny versions A and B report `Type` and `Stmt`, naming the rename', () => {
        const expected = [
            'choice-unsuffixed@3:1 `Type` chooses among rules (BoolType, RangeType), so its name ends in `_`: rename the rule to `Type_` and use `Type_` where one of them can appear (R-TXT-116)',
            'choice-unsuffixed@7:1 `Stmt` chooses among rules (Assign, If, While), so its name ends in `_`: rename the rule to `Stmt_` and use `Stmt_` where one of them can appear (R-TXT-116)',
        ];
        expect(suffixIssues(TINY_A)).toEqual(expected);
        expect(suffixIssues(TINY_B)).toEqual(expected);
    });
    it('U2: a two-rule alternation, on one line or several', () => {
        expect(suffixIssues('Model ::= {S} ;\nS ::= A | B ;\nA ::= "a" x=INT ;\nB ::= "b" ;\n').map(m => m.split(' ')[0])).toEqual(['choice-unsuffixed@2:1']);
        expect(suffixIssues('Model ::= {P} ;\nP ::= "p" {s+=S} ;\nS ::= A\n    | B ;\nA ::= "a" x=INT ;\nB ::= "b" ;\n').map(m => m.split(' ')[0])).toEqual(['choice-unsuffixed@3:1']);
    });
    it('out of U2: the Model rule, a mixed alternation, an enumeration', () => {
        expect(suffixIssues('Model ::= A | B ;\nA ::= "a" x=INT ;\nB ::= "b" y=INT ;\n')).toEqual([]);
        expect(suffixIssues('Model ::= {S} ;\nS ::= A | "b" ;\nA ::= "a" x=INT ;\n')).toEqual([]);
        expect(suffixIssues('Model ::= {S} ;\nS ::= A | v=INT ;\nA ::= "a" x=INT ;\n')).toEqual([]);
        expect(suffixIssues('Model ::= {P} ;\nP ::= "p" c=Color ;\nColor ::= "red" | "green" ;\n')).toEqual([]);
    });
    it('V1 (R-TXT-117): an unsuffixed alias is a choice of one rule, an error at its head naming the rename', () => {
        expect(suffixIssues('Model ::= {P} ;\nP ::= "p" {a+=A} ;\nA ::= B ;\nB ::= "b" x=INT ;\n')).toEqual([
            'choice-unsuffixed@3:1 `A` is a choice of one rule (B), so its name ends in `_`: rename the rule to `A_` and use `A_` where `A` is referenced (R-TXT-117)',
        ]);
        expect(suffixIssues('Model ::= {Expr} ;\nExpr ::= Sum ;\nSum ::= Atom {"+" Atom} ;\nAtom ::= IntLit | "(" Expr ")" ;\nIntLit ::= value=INT ;\n').map(m => m.split(' ')[0])).toEqual(['choice-unsuffixed@2:1']);
    });
    it('out of V1: the Model rule, the suffixed alias, a terminal, a sequence of one assignment', () => {
        expect(suffixIssues('Model ::= A ;\nA ::= "a" x=INT ;\n')).toEqual([]);
        expect(suffixIssues('Model ::= {P} ;\nP ::= "p" {a+=A_} ;\nA_ ::= B ;\nB ::= "b" x=INT ;\n')).toEqual([]);
        expect(suffixIssues('Model ::= {P} ;\nP ::= "p" n=N ;\nN ::= INT ;\n')).toEqual([]);
        expect(suffixIssues('Model ::= {P} ;\nP ::= "p" {a+=A} ;\nA ::= b=B ;\nB ::= "b" x=INT ;\n')).toEqual([]);
    });
    it('V2 (R-TXT-117): an unsuffixed expression rule is an error at its head (Tiny with `Expr`, measured to give the class `Exp`)', () => {
        const tiny = readFileSync('src/model/opsem/__tests__/fixtures/tiny/tiny.ebnf', 'utf8').replace(/Expr_/g, 'Expr');
        expect(suffixIssues(tiny)).toEqual([
            'expr-unsuffixed@14:1 `Expr` spans several lines, so it reads as an expression rule, and an expression rule is named with the suffix `_`: rename the rule to `Expr_` and use `Expr_` where an expression can appear; a rule that is not an expression rule is written on one line (R-TXT-117)',
        ]);
    });
    it('V2: any other unsuffixed rule over several lines, and V2 is a blocking error', () => {
        const text = 'Model ::= {P} ;\nP ::= "p" f=Foo ;\nFoo ::= "a" x=INT\n    | "b" ;\n';
        expect(suffixIssues(text).map(m => m.split(' ')[0])).toEqual(['expr-unsuffixed@3:1']);
        expect(inverseOf(text).issues.map(i => i.code).some(c => c !== 'shape' && c !== 'roundtrip')).toBe(true);
    });
    it('out of V2: the Model rule over several lines, a cascade primary over several lines, a single-line rule', () => {
        expect(suffixIssues('Model ::= {A}\n        | {B} ;\nA ::= "a" x=INT ;\nB ::= "b" y=INT ;\n')).toEqual([]);
        const expr = readFileSync('src/model/opsem/__tests__/fixtures/expr/expr.ebnf', 'utf8').replace('Atom    ::= IntLit | VarRef | "(" Expr_ ")" ;', 'Atom    ::= IntLit\n          | VarRef\n          | "(" Expr_ ")" ;');
        expect(expr).toContain('          | VarRef');
        expect(suffixIssues(expr)).toEqual([]);
        expect(suffixIssues('Model ::= {P} ;\nP ::= "p" f=Foo ;\nFoo ::= "a" x=INT | "b" ;\n')).toEqual([]);
    });
    it('out of both: expression rules and the levels of a precedence cascade (the opsem fixtures)', { timeout: 120_000 }, () => {
        for (const p of OPSEM_EBNF) expect(suffixIssues(readFileSync(`src/model/opsem/__tests__/fixtures/${p}`, 'utf8')), p).toEqual([]);
    });
    it('every fixture, under every record and style, printed forward: no check of R-TXT-116 or R-TXT-117 fires', { timeout: 300_000 }, async () => {
        const hits: string[] = [];
        for (const f of await fixtures()) {
            for (const [rn, r] of [['none', null] as const, ...f.records]) {
                for (const [sn, rec] of underStyles(r)) {
                    const found = suffixIssues(forwardEbnf(f.mm, rec));
                    if (found.length) hits.push(`${f.name} / ${rn} / ${sn}: ${found.join('; ')}`);
                }
            }
        }
        expect(hits).toEqual([]);
    });
});

describe('Import from EBNF: the post-build verdict compares tokens as A1 does', () => {
    it('is null on a layout-only difference', () => {
        expect(firstDifference('A ::= "a" [name=NAME] ;', 'A::="a"\n  [ name = NAME ] ;')).toBeNull();
    });
    it('locates the first divergent token of the metamodel\'s EBNF, or its end when it ends first', () => {
        expect(firstDifference('A ::= B | C ;', 'A::= C|B ;')).toEqual({ line: 1, column: 7 });
        expect(firstDifference('A ::= B ;', 'A ::= B ;\nB ::= "b" ;')).toEqual({ line: 1, column: 10 });
    });
});
