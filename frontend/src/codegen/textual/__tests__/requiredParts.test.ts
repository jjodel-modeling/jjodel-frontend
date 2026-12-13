/**
 * R-TXT-118 slice 1 (P-2026-12-13-0150): in the EBNF dialect a required part (lower bound 1, R-TXT-97) prints bare,
 * `":" type=Type_`, not `[":" type=Type_ (* 1 *)]`. The inverse reads both forms forever: a length-preserving rewrite
 * of the old form, at the top of `inverseEbnf`, keeps every reported offset and gives the same metamodel and record.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../ebnfInverse';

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

/** The metamodel and record of a text, as one digest. */
const digest = (text: string): string => {
    const inv = inverseEbnf(text);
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
            expect(digest(fixture(dir, file))).toBe(expected);
        });
    }
});

describe('R-TXT-118: Tiny3 in the old form', () => {
    it('reads as before slice 1 (f)', () => {
        expect(digest(TINY3_OLD)).toBe('TBD');
    });
});
