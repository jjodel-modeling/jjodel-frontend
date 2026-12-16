/**
 * R-TXT-123 (P-2026-12-15-1235; discovery docs/discovery/discovery_2026-12-14_ebnf_default_feature_names.md §3, §5, on
 * branch `ebnf-default-names`): a bare non-terminal in an object rule binds a feature named after its rule, plural where
 * its position implies many values. Each short form reads as the explicit form it stands for: same metamodel, same record.
 */
import { describe, expect, it } from 'vitest';
import { forwardEbnf, inverseEbnf } from '../ebnfInverse';
import { defaultFeatureName } from '../pluralTable';
import { DEFAULT_NAME_SEEDS } from './defaultNameSeeds';

const inverses = new Map<string, ReturnType<typeof inverseEbnf>>();
const inverseOf = (text: string): ReturnType<typeof inverseEbnf> => {
    let r = inverses.get(text);
    if (!r) inverses.set(text, (r = inverseEbnf(text)));
    return structuredClone(r);
};
const errors = (text: string): string[] => inverseOf(text).issues
    .filter(i => i.code !== 'shape' && i.code !== 'roundtrip')
    .map(i => `${i.code}@${i.line}:${i.column} ${i.message}`);
const classOf = (text: string, name: string) => inverseOf(text).metamodel.classes.find(c => c.name === name);

const PROGRAM = (body: string): string => `Model ::= {Program} ;\nProgram ::= "program" name=NAME "{" ${body} "}" ;\nDecl ::= "var" name=NAME ;\n`;

describe('R-TXT-123: the default name of a rule', () => {
    it('lowerCamel of the rule, `_` dropped, the leading run of capitals lowercased', () => {
        const cases: [string, boolean, string][] = [
            ['Decl', false, 'decl'], ['Decl', true, 'decls'], ['Stmt_', true, 'stmts'], ['Expr_', false, 'expr'],
            ['NODE', false, 'node'], ['NODE', true, 'nodes'], ['RTL', false, 'rtl'], ['HTTPRequest', false, 'httpRequest'],
            ['HTTPRequest', true, 'httpRequests'], ['IO', true, 'ios'], ['TypeParameter', true, 'typeParameters'],
            ['Index', true, 'indexes'], ['Child', true, 'children'], ['Canvas', true, 'canvases'], ['Stmts', true, 'stmts'], ['X', false, 'x'],
        ];
        expect(cases.map(([r, p]) => defaultFeatureName(r, p))).toEqual(cases.map(c => c[2]));
    });
});

describe('R-TXT-123: a bare non-terminal in an object rule binds its default', () => {
    it('each short form reads as its explicit form: metamodel and record alike, no error', () => {
        const pairs: [string, string][] = [
            ['{Decl}', '{decls+=Decl}'],
            ['Decl {Decl}', 'decls+=Decl {decls+=Decl}'],
            ['[Decl]', '[decl=Decl]'],
            ['Decl', 'decl=Decl'],
            ['{"var" Decl ";"}', '{"var" decls+=Decl ";"}'],
            ['"each" Decl {"each" Decl}', '"each" decls+=Decl {"each" decls+=Decl}'],
        ];
        for (const [short, long] of pairs) {
            expect(errors(PROGRAM(short)), short).toEqual([]);
            const a = inverseOf(PROGRAM(short));
            const b = inverseOf(PROGRAM(long));
            expect(a.metamodel, short).toEqual(b.metamodel);
            expect(a.record, short).toEqual(b.record);
            expect(a.issues.map(i => i.code), short).toEqual(b.issues.map(i => i.code));
        }
    });
    it('the bounds: `{X}` 0..*, `X {X}` 1..*, `[X]` 0..1, `X` 1', () => {
        expect(classOf(PROGRAM('{Decl}'), 'Program')?.references).toEqual([{ name: 'decls', type: 'Decl', containment: true, many: true }]);
        expect(classOf(PROGRAM('Decl {Decl}'), 'Program')?.references).toEqual([{ name: 'decls', type: 'Decl', containment: true, many: true, lower: 1 }]);
        expect(classOf(PROGRAM('[Decl]'), 'Program')?.references).toEqual([{ name: 'decl', type: 'Decl', containment: true }]);
        expect(classOf(PROGRAM('Decl'), 'Program')?.references).toEqual([{ name: 'decl', type: 'Decl', containment: true, lower: 1 }]);
    });
    it('a choice rule, an enumeration and an all-caps rule', () => {
        const text = 'Model ::= {P} ;\nP ::= "p" Mode {Stmt_} [NODE] ;\nMode ::= "a" | "b" ;\nStmt_ ::= S | T ;\nS ::= "s" ;\nT ::= "t" ;\nNODE ::= "n" v=INT ;\n';
        expect(errors(text)).toEqual([]);
        const p = classOf(text, 'P');
        expect(p?.attributes).toEqual([{ name: 'mode', type: 'Mode', lower: 1 }]);
        expect(p?.references?.map(r => r.name)).toEqual(['stmts', 'node']);
    });
    it('tokens and REF never default', () => {
        const text = 'Model ::= {A} ;\nA ::= "a" NAME INT REF (* A *) ;\n';
        expect(errors(text)).toEqual([]);
        expect(classOf(text, 'A')?.attributes ?? []).toEqual([]);
        expect(classOf(text, 'A')?.references ?? []).toEqual([]);
    });
    it('two occurrences of one default in one rule are an error naming both, at the second', () => {
        const ifRule = 'Model ::= {If} ;\nIf ::= "if" cond=INT Block ["else" Block] ;\nBlock ::= "{" "}" ;\n';
        expect(errors(ifRule)).toEqual([
            'unbound-rule@2:36 `Block` stands bare in the rule `If`, and its default name `block` names the feature at 2:22 too: two features cannot share a name, so bind them, write `f=Block`, `f` the name of each feature (R-TXT-123)',
        ]);
        // An explicit binding with the default's name collides too; another name does not.
        expect(errors(PROGRAM('decls+=Decl {Decl}')).map(m => m.split(' ')[0])).toEqual([]);
        expect(errors(PROGRAM('{decls+=Decl} {Decl}')).map(m => m.split(' ')[0])).toEqual(['unbound-rule@2:52']);
        expect(errors(PROGRAM('{vars+=Decl} {Decl}'))).toEqual([]);
        // Two alternatives of one option: two occurrences.
        expect(errors(PROGRAM('[Decl | "x" Decl]')).map(m => m.split(' ')[0])).toEqual(['unbound-rule@2:49']);
    });
    it('in one alternative of an expression rule: an operator\'s operand defaults, two of one name are an error', () => {
        const head = 'Model ::= {Line} ;\nLine ::= "line" value=Expr_ ;\n';
        const neg = `${head}Expr_ ::= "-" Expr_ (* Neg, prefix, precedence 1 *)\n      | Lit\n      | "(" Expr_ ")" ;\nLit ::= v=INT ;\n`;
        expect(errors(neg)).toEqual([]);
        expect(inverseOf(neg).metamodel).toEqual(inverseOf(neg.replace('"-" Expr_', '"-" expr=Expr_')).metamodel);
        const add = `${head}Expr_ ::= Expr_ "+" Expr_ (* Add, binary, left, precedence 1 *)\n      | Lit\n      | "(" Expr_ ")" ;\nLit ::= v=INT ;\n`;
        expect(errors(add).map(m => m.split(' ')[0])).toEqual(['unbound-rule@3:21']);
    });
});

describe('R-TXT-124: the print omits a binding the read gives back', () => {
    const printed = (text: string, explicit = false): string => {
        const inv = inverseOf(text);
        return forwardEbnf(inv.metamodel, inv.record, { explicit });
    };
    const line = (text: string, rule: string): string => text.split('\n').find(l => l.startsWith(`${rule} `))?.replace(/ +::=/, ' ::=') ?? '';
    it('a default name prints bare, the explicit print keeps it, and both read to one metamodel and record', () => {
        const text = 'Model ::= {P} ;\nP ::= "p" name=NAME "{" [mode=Mode] {decls+=Decl} opt=Decl "}" ;\nDecl ::= "var" name=NAME ;\nMode ::= "a" | "b" ;\n';
        expect(inverseOf(text).issues).toEqual([]);
        expect(printed(text, true).replace(/ +::=/g, ' ::=')).toBe(text.trimEnd());
        const short = printed(text);
        expect(line(short, 'P')).toBe('P ::= "p" name=NAME "{" [Mode] {Decl} opt=Decl "}" ;');
        expect(inverseOf(short).issues).toEqual([]);
        expect(inverseOf(short).metamodel).toEqual(inverseOf(text).metamodel);
        expect(inverseOf(short).record).toEqual(inverseOf(text).record);
    });
    it('one or more prints bare twice, the read pairs them', () => {
        const text = 'Model ::= {P} ;\nP ::= "p" "{" decls+=Decl {decls+=Decl} {items+=Item} "}" ;\nDecl ::= "var" name=NAME ;\nItem ::= "i" v=INT ;\n';
        expect(inverseOf(text).issues).toEqual([]);
        const short = printed(text);
        expect(line(short, 'P')).toBe('P ::= "p" "{" Decl {Decl} {Item} "}" ;');
        expect(inverseOf(short).issues).toEqual([]);
        expect(inverseOf(short).metamodel).toEqual(inverseOf(text).metamodel);
        expect(inverseOf(short).record).toEqual(inverseOf(text).record);
    });
    it('a name that is not the default, a single value named as a plural, and a lone body keep their binding', () => {
        const text = 'Model ::= {P | Q} ;\nP ::= "p" vars+=Decl {vars+=Decl} decls=Decl ;\nQ ::= decl=Decl ;\nDecl ::= "var" name=NAME ;\n';
        const short = printed(text);
        expect(line(short, 'P')).toContain('vars+=Decl {vars+=Decl} decls=Decl');
        expect(line(short, 'Q')).toBe('Q ::= decl=Decl ;');
    });
    it('the operands of an operator keep their binding', () => {
        const text = 'Model ::= {Line} ;\nLine ::= "line" value=Expr_ ;\nExpr_ ::= expr=Expr_ "!" (* Fact, binary, left, precedence 1 *)\n      | Lit\n      | "(" Expr_ ")" ;\nLit ::= v=INT ;\n';
        const inv = inverseOf(text);
        expect(inv.metamodel.classes.length).toBeGreaterThan(0);
        expect(printed(text)).not.toMatch(/^\s*\| Expr_ "!"/m);
    });
});

describe('the seeds whose names are their defaults (P-2026-12-15-1355): the short print round-trips', () => {
    const bindings = (t: string): number => (t.match(/\w\+?=\w/g) ?? []).length;
    it.each(DEFAULT_NAME_SEEDS.map(s => [s.label, s] as const))('%s: no error, the short print drops its defaults and reads back the metamodel and the explicit print\'s record', (_l, seed) => {
        expect(errors(seed.text)).toEqual([]);
        const inv = inverseOf(seed.text);
        const short = forwardEbnf(inv.metamodel, inv.record);
        const explicit = forwardEbnf(inv.metamodel, inv.record, { explicit: true });
        expect(bindings(explicit) - bindings(short)).toBe(seed.dropped);
        // The short print reads back as the explicit print does: metamodel and record (a hand text's own record need
        // not survive a print, explicit or short: not this check).
        const back = inverseOf(short);
        const full = inverseOf(explicit);
        expect(errors(short)).toEqual([]);
        expect(back.metamodel).toEqual(inv.metamodel);
        expect(full.metamodel).toEqual(inv.metamodel);
        expect(back.record).toEqual(full.record);
    }, 60_000);
});
