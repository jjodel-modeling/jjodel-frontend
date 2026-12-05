/**
 * EBNF import diagnostics (P-2026-12-04-1755, docs/discovery/discovery_2026-12-04_ebnf_import_diagnostics.md): the
 * hints of the postfix repetitions, the layout-insensitive A1 and its anchor, the names no rule defines.
 */

import { describe, expect, it } from 'vitest';
import { ebnfTokens, parseEbnf } from '../ebnfParse';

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
