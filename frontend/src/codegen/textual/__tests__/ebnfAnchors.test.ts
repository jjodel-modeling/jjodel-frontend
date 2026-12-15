/**
 * Rename evidence from the stored text (P-2026-12-11-0030, R-TXT-109): a defining name token replaced one for one in
 * place, the tokens around it unchanged, is a rename of the element it defines (ebnfAnchors.ts), read against the
 * occurrences the inverse returns (ebnfInverse.ts). docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md §3.3.
 */

import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../ebnfInverse';
import { anchorTokens, renameAnchors, replacedTokens } from '../ebnfAnchors';
import type { RenameAnchors } from '../ebnfAnchors';

const FIXTURES = join(__dirname, '../../../model/opsem/__tests__/fixtures');
const EXPR = readFileSync(join(FIXTURES, 'expr', 'expr.ebnf'), 'utf8');
const SHAPES = 'Model ::= {Shape} ;\nShape ::= "shape" name=NAME color=Color ;\nColor ::= "red" | "green" ;\n';

const anchors = (base: string, edited: string): RenameAnchors =>
    renameAnchors({ text: base, occurrences: inverseEbnf(base).occurrences }, { text: edited, occurrences: inverseEbnf(edited).occurrences });
const entries = (m: ReadonlyMap<string, string>): [string, string][] => [...m.entries()].sort();
const pairs = (a: string, b: string): [string, string][] => replacedTokens(a, b).map(p => [p.before.text, p.after.text]);

describe('replacedTokens', () => {
    it('a token replaced between unchanged ones is one pair, with the spans of both texts', () => {
        const r = replacedTokens('A ::= "a" x=INT ;', 'Bee ::= "a" x=INT ;');
        expect(r).toEqual([{ before: { text: 'A', start: 0, end: 1 }, after: { text: 'Bee', start: 0, end: 3 } }]);
    });

    it('two adjacent tokens replaced are no pair (kills: positional pairing of a longer hunk)', () => {
        expect(pairs('A ::= x=INT ;', 'A ::= y+=INT ;')).toEqual([]);
    });

    it('an insertion or a deletion is no pair', () => {
        expect(pairs('A ::= x=INT ;', 'A ::= "k" x=INT ;')).toEqual([]);
        expect(pairs('A ::= "k" x=INT ;', 'A ::= x=INT ;')).toEqual([]);
    });

    it('a comment is read word by word: a name typed over in it leaves its neighbours unchanged', () => {
        expect(anchorTokens('(* extends Expr *)').map(t => t.text)).toEqual(['(*', 'extends', 'Expr', '*)']);
        expect(pairs('A ::= x=INT ; (* extends Expr *)\nExpr_ ::= A ;', 'A ::= x=INT ; (* extends Ex *)\nEx_ ::= A ;')).toEqual([['Expr', 'Ex'], ['Expr_', 'Ex_']]);
    });

    it('two names swapped are two pairs', () => {
        expect(pairs('A ::= "a" x=INT ;\nB ::= "b" y=INT ;', 'B ::= "a" x=INT ;\nA ::= "b" y=INT ;')).toEqual([['A', 'B'], ['B', 'A']]);
    });

    it('a rule inserted before a renamed one does not take its name (kills: flat token LCS, T3b)', () => {
        const before = 'M ::= {W} ;\nW ::= "w" c=INT b=INT ;\n';
        const after = 'M ::= {W} ;\nU ::= "u" c=INT b=INT ;\nL ::= "w" c=INT b=INT ;\n';
        expect(pairs(before, after)).toEqual([['W', 'L']]);
    });
});

describe('renameAnchors', () => {
    it('a rule head typed over is a rename of its class', () => {
        const a = anchors(EXPR, EXPR.replace(/\bLine\b/g, 'Let'));
        expect(entries(a.classes)).toEqual([['Line', 'Let']]);
        expect(entries(a.features)).toEqual([]);
    });

    it('a feature name typed over is a rename of that feature', () => {
        const a = anchors(EXPR, EXPR.replace('["=" value=Expr_', '["=" val=Expr_'));
        expect(entries(a.classes)).toEqual([]);
        expect(entries(a.features)).toEqual([['Line.value', 'Line.val']]);
    });

    it('a cascade head typed over renames the classes derived from it (T7/X6 identity)', () => {
        const a = anchors(EXPR, EXPR.replace(/\bExpr_/g, 'Ex_').replace(/extends Expr\b/g, 'extends Ex'));
        expect(entries(a.classes)).toEqual([['BinaryExpr', 'BinaryEx'], ['Expr', 'Ex'], ['UnaryExpr', 'UnaryEx']]);
    });

    it('two rule heads swapped are two renames (R-TXT-110)', () => {
        const swapped = EXPR.replace(/^IntLit /m, '@@ ').replace(/^VarRef /m, 'IntLit ').replace(/^@@ /m, 'VarRef ');
        expect(entries(anchors(EXPR, swapped).classes)).toEqual([['IntLit', 'VarRef'], ['VarRef', 'IntLit']]);
    });

    it('an enumeration and a literal typed over are renames', () => {
        const a = anchors(SHAPES, SHAPES.replace('"green"', '"blue"').replace('Color ::=', 'Hue ::=').replace('color=Color', 'color=Hue'));
        expect(entries(a.enumerations)).toEqual([['Color', 'Hue']]);
        expect(entries(a.literals)).toEqual([['Color.green', 'Hue.blue']]);
    });

    it('a use typed over is no rename: only a defining occurrence is', () => {
        const a = anchors(EXPR, EXPR.replace('{lines+=Line}', '{lines+=VarRef}'));
        expect(entries(a.classes)).toEqual([]);
    });

    // R-TXT-126 (P-2026-12-15-1355): a defaulted feature stands at its bare non-terminal, `via: 'default'`.
    const BARE = 'Model ::= {Program} ;\nProgram ::= "program" name=NAME "{" {Decl} [Init] "}" ;\nDecl ::= "var" name=NAME ;\nInit ::= "init" value=INT ;\n';

    it('a defaulted feature is an occurrence at its non-terminal, by default (kills: no default occurrence)', () => {
        const occ = inverseEbnf(BARE).occurrences ?? [];
        const at = (name: string) => occ.filter(o => o.name === name).map(o => [o.via, BARE.slice(o.span.start, o.span.end)]);
        expect(at('Program.decls')).toEqual([['default', 'Decl']]);
        expect(at('Program.init')).toEqual([['default', 'Init']]);
    });

    it('a rule renamed, its uses with it, is evidence for the class and for the feature it names by default', () => {
        const a = anchors(BARE, BARE.replace(/\bDecl\b/g, 'Declaration'));
        expect(entries(a.classes)).toEqual([['Decl', 'Declaration']]);
        expect(entries(a.features)).toEqual([['Program.decls', 'Program.declarations']]);
    });

    it('bare uses typed over, their rules kept, are no rename of a feature: the type changed, not a name (kills: no head guard)', () => {
        const a = anchors(BARE, BARE.replace('{Decl}', '{Init}').replace('[Init]', '[Decl]'));
        expect(entries(a.classes)).toEqual([]);
        expect(entries(a.features)).toEqual([]);
    });

    it('the same text gives no anchor', () => {
        const a = anchors(EXPR, EXPR);
        expect([a.classes.size, a.enumerations.size, a.features.size, a.literals.size]).toEqual([0, 0, 0, 0]);
    });
});
