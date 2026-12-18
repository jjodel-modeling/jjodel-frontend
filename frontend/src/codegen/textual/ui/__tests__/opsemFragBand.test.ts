/**
 * P-2026-12-18-1351 (R-OPS-78): the band of a fragment card, the EBNF rule of its class read from the current grammar.
 * Pascal-0 stored and printed, the tiny family, a hand-drawn metamodel with no EBNF, a rename, a text that does not parse.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf, namedIds } from '../../ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../annotations';
import { deriveBaseGrammar } from '../../baseGrammar';
import { concreteGrammarEbnf, deriveConcreteGrammar } from '../../concreteGrammar';
import { CLIKE_STYLE, styleOf } from '../../style';
import type { TextMetamodel } from '../../metamodel';
import { opsemBandRules, opsemBandSupers, opsemBandText, opsemBandVariables } from '../opsemFragBand';
import { parseOpsem } from '../../../../model/opsem/opsemParse';
import type { OpsemSpec } from '../../../../model/opsem/opsemTypes';

const FIX = join(__dirname, '..', '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures');
const file = (dir: string, name: string): string => readFileSync(join(FIX, dir, name), 'utf8');
const PASCAL0 = file('pascal0', 'pascal0.ebnf');
const printedOf = (ebnf: string): { mm: TextMetamodel; printed: string } => {
    const inv = inverseEbnf(ebnf);
    const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
    const g = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
    return { mm: inv.metamodel, printed: concreteGrammarEbnf(g) };
};
/** The line of `cls` in an EBNF text as the band shows it: the `(* extends *)` after the `;` dropped, the names' alignment one space. */
const lineOf = (ebnf: string, cls: string): string => {
    const line = ebnf.split('\n').find(l => new RegExp(`^${cls}\\s+::=`).test(l))!;
    return line.replace(/\s*\(\*\s*extends[^*]*\*\)\s*$/, '').replace(/^(\S+)\s+::=/, '$1 ::=');
};

describe('the band of a fragment card (P-2026-12-18-1351)', () => {
    const SEVEN = ['Block', 'Compound', 'If', 'While', 'Repeat', 'For', 'Assign'];

    it('Pascal-0: the seven bands equal the stored rules up to the extends comment', () => {
        const band = opsemBandRules({ stored: PASCAL0, printed: null });
        for (const cls of SEVEN) expect(opsemBandText(band(cls)!), cls).toBe(lineOf(PASCAL0, cls));
        expect(opsemBandText(band('If')!)).toBe('If ::= "if" cond=Expr_ "then" then=Stmt_ ["else" else=Stmt_] ;');
        // A comment other than extends stays where it is.
        expect(opsemBandText(band('For')!)).toBe('For ::= "for" var=REF (* VarDecl *) ":=" from=Expr_ "to" to=Expr_ "do" body=Stmt_ ;');
    });

    it('sets the feature names apart, and nothing else', () => {
        const band = opsemBandRules({ stored: PASCAL0 });
        const feats = (cls: string) => band(cls)!.items.flatMap(i => i.filter(r => r.feat).map(r => r.text));
        expect(feats('If')).toEqual(['cond', 'then', 'else']);
        expect(feats('Block')).toEqual(['stmts', 'stmts']);
        expect(feats('For')).toEqual(['var', 'from', 'to', 'body']);
        expect(feats('Assign')).toEqual(['target', 'value']);
    });

    it('cuts the rule into its top-level items, the head on the first and the ; on the last', () => {
        const items = opsemBandRules({ stored: PASCAL0 })('Compound')!.items.map(i => i.map(r => r.text).join(''));
        expect(items).toEqual(['Compound ::= "begin"', '[stmts+=Stmt_ {";" stmts+=Stmt_}]', '"end" ;']);
        const block = opsemBandRules({ stored: PASCAL0 })('Block')!.items.map(i => i.map(r => r.text).join(''));
        expect(block).toEqual(['Block ::= "begin"', 'stmts+=Stmt_', '{";" stmts+=Stmt_}', '"end" ;']);
    });

    it('an alternation breaks before its bars', () => {
        const items = opsemBandRules({ stored: PASCAL0 })('Stmt_')!.items.map(i => i.map(r => r.text).join(''));
        expect(items).toEqual(['Stmt_ ::= Compound', '| If', '| While', '| Repeat', '| For', '| Assign ;']);
    });

    it('a rule over several lines, or with runs of spaces, reads as one line with single spaces', () => {
        const text = 'Pair  ::=  "("   left=INT\n      [","  \n   right=INT]   ")" ; (* extends T *)\nT ::= Pair ;\n';
        const band = opsemBandRules({ stored: text })('Pair')!;
        expect(opsemBandText(band)).toBe('Pair ::= "(" left=INT ["," right=INT] ")" ;');
        expect(band.items.map(i => i.map(r => r.text).join(''))).toEqual(['Pair ::= "("', 'left=INT', '["," right=INT]', '")" ;']);
    });

    it('a class with no rule, an unknown class: none', () => {
        const band = opsemBandRules({ stored: PASCAL0 });
        expect(band('Stmt')).toBeNull();
        expect(band('Nope')).toBeNull();
    });

    it('Pascal-0 printed: the printer\'s rule when the language is not EBNF-primary', () => {
        const { printed } = printedOf(PASCAL0);
        const band = opsemBandRules({ stored: null, printed });
        for (const cls of SEVEN) expect(opsemBandText(band(cls)!), cls).toBe(lineOf(printed, cls));
    });

    it('a stored text that does not parse: the printer\'s rule; none parses: no rule, no throw', () => {
        const { printed } = printedOf(PASCAL0);
        const broken = PASCAL0.replace('If        ::= "if"', 'If        ::= "if" ((');
        expect(opsemBandText(opsemBandRules({ stored: broken, printed })('If')!)).toBe(lineOf(printed, 'If'));
        expect(opsemBandRules({ stored: broken, printed: 'x ::= ((' })('If')).toBeNull();
        expect(opsemBandRules(null)('If')).toBeNull();
    });

    it('a rule renamed in the EBNF editor is the band of the new name', () => {
        const renamed = PASCAL0.replace(/\bWhile\b/g, 'Loop');
        const band = opsemBandRules({ stored: renamed });
        expect(band('While')).toBeNull();
        expect(opsemBandText(band('Loop')!)).toBe('Loop ::= "while" cond=Expr_ "do" body=Stmt_ ;');
    });

    it('the tiny family: every rule of a class with an extends comment is its line', () => {
        for (const [dir, name] of [['tiny', 'tiny.ebnf'], ['tiny2', 'tiny2.ebnf'], ['tiny3', 'tiny3.ebnf'], ['tiny4', 'tiny4.ebnf']]) {
            const ebnf = file(dir, name);
            const band = opsemBandRules({ stored: ebnf });
            const named = ebnf.split('\n').filter(l => /^\w+\s+::=.*;\s*(\(\*.*\*\))?\s*$/.test(l)).map(l => l.split(/\s/)[0]);
            expect(named.length, name).toBeGreaterThan(0);
            for (const cls of named) expect(opsemBandText(band(cls)!), `${name} ${cls}`).toBe(lineOf(ebnf, cls));
        }
    });

    it('a hand-drawn metamodel with no EBNF: the printer\'s rules, the supers of the metamodel', () => {
        const mm: TextMetamodel = {
            classes: [
                { name: 'Stmt', isAbstract: true },
                { name: 'Expr', isAbstract: true },
                { name: 'Skip', supers: ['Stmt'] },
                { name: 'Loop', supers: ['Stmt', 'Expr'], references: [{ name: 'body', type: 'Stmt', containment: true, lower: 1, upper: 1 } as never] },
            ],
            enumerations: [],
        };
        const printed = concreteGrammarEbnf(deriveConcreteGrammar(deriveBaseGrammar(mm), CLIKE_STYLE));
        const band = opsemBandRules({ stored: null, printed });
        expect(band('Loop')).not.toBeNull();
        expect(band('Loop')!.items.flat().filter(r => r.feat).map(r => r.text)).toEqual(['body']);
        expect(opsemBandText(band('Loop')!)).toBe(lineOf(printed, 'Loop'));
        expect(opsemBandSupers(mm, 'Loop')).toEqual(['Stmt', 'Expr']);
        expect(opsemBandSupers(mm, 'Skip')).toEqual(['Stmt']);
        expect(opsemBandSupers(mm, 'Stmt')).toEqual([]);
    });
});

describe('opsemBandVariables (P-2026-12-18-1555): the semantic variables on the right of the band', () => {
    const mm = inverseEbnf(PASCAL0).metamodel;
    const sem = file('pascal0', 'pascal0.frag.opsem');
    const spec = parseOpsem(sem).spec!;

    it('Pascal-0: For has variable f.[limit], VarDecl v.[value], While none', () => {
        expect(opsemBandVariables(spec, mm, 'For', 'f')).toEqual({ word: 'variable', names: ['f.[limit]'] });
        expect(opsemBandVariables(spec, mm, 'VarDecl', 'v')).toEqual({ word: 'variable', names: ['v.[value]'] });
        expect(opsemBandVariables(spec, mm, 'While', 'w')).toBeNull();
        expect(opsemBandVariables(null, mm, 'For', 'f')).toBeNull();
    });

    it('two declarations: variables a, b, in declaration order, written on the card binder', () => {
        const two = sem.replace('state For f .[limit]', 'state For f .[count] : domain(f.var.type)\n  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi\nstate For f .[limit]');
        const s2 = parseOpsem(two).spec!;
        expect(opsemBandVariables(s2, mm, 'For', 'x')).toEqual({ word: 'variables', names: ['x.[count]', 'x.[limit]'] });
    });

    it('a declaration on a superclass reaches the card of a subclass; the text comes from the declarations only', () => {
        const onStmt = { decls: [{ k: 'state', cls: 'Stmt', binder: 's', name: 'visits' }] } as unknown as OpsemSpec;
        expect(opsemBandVariables(onStmt, mm, 'For', 'f')).toEqual({ word: 'variable', names: ['f.[visits]'] });
        expect(opsemBandVariables(onStmt, mm, 'IntLit', 'i')).toBeNull();
    });
});
