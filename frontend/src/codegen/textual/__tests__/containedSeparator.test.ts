/**
 * P-2026-12-16-1708: a many-valued containment with a separator between its objects, as `;` between Pascal statements,
 * `stmts+=Stmt_ {";" stmts+=Stmt_}`. The import accepts it with its round trip, the parser reads the separator between two
 * objects and not after the last, the printer writes it there, and an optional `else` goes to the nearest `if`.
 */

import { describe, expect, it } from 'vitest';
import type { SyntaxAnnotations } from '../annotations';
import { resolveAnnotations, withStyleOptions } from '../annotations';
import { deriveBaseGrammar } from '../baseGrammar';
import type { ConcreteGrammar } from '../concreteGrammar';
import { deriveConcreteGrammar } from '../concreteGrammar';
import { forwardEbnf, inverseEbnf, namedIds } from '../ebnfInverse';
import type { TextObject } from '../metamodel';
import { parseText } from '../parser';
import { printTextModel } from '../printer';
import { styleOf } from '../style';
import { checkStyle } from '../styleCheck';

const LITS = `IntLit    ::= value=INT ; (* extends Expr *)
TrueLit   ::= "true" ; (* extends Expr *)
FalseLit  ::= "false" ; (* extends Expr *)
VarRef    ::= var=REF (* VarDecl *) ; (* extends Expr *)
`;
const EXPR = `Expr_     ::= Rel ;
Rel       ::= Simple {("=" | "<>" | "<" | "<=" | ">" | ">=") Simple} ;
Simple    ::= Term {("+" | "-" | "or") Term} ;
Term      ::= Factor {("*" | "and") Factor} ;
Factor    ::= {("not" | "-")} Atom ;
Atom      ::= IntLit | TrueLit | FalseLit | VarRef | "(" Expr_ ")" ;
`;
const pascal = (compound: string): string => `Model     ::= {Program} ;
Program   ::= "program" name=NAME ";" "var" {vars+=VarDecl} body=Compound "." ;
VarDecl   ::= name=NAME ":" type=Type_ ";" ;
BoolType  ::= "boolean" ; (* extends Type *)
RangeType ::= lo=INT ".." hi=INT ; (* extends Type *)
Compound  ::= ${compound} ; (* extends Stmt *)
If        ::= "if" cond=Expr_ "then" then=Stmt_ ["else" else=Stmt_] ; (* extends Stmt *)
While     ::= "while" cond=Expr_ "do" body=Stmt_ ; (* extends Stmt *)
Repeat    ::= "repeat" stmts+=Stmt_ {";" stmts+=Stmt_} "until" cond=Expr_ ; (* extends Stmt *)
For       ::= "for" var=REF (* VarDecl *) ":=" from=Expr_ "to" to=Expr_ "do" body=Stmt_ ; (* extends Stmt *)
Assign    ::= target=REF (* VarDecl *) ":=" value=Expr_ ; (* extends Stmt *)
${LITS}Type_     ::= BoolType | RangeType ;
Stmt_     ::= Compound | If | While | Repeat | For | Assign ;
` + EXPR;
/** One or more statements in a compound, and zero or more. The choice rules stand in the order of their first use. */
const T = pascal('"begin" stmts+=Stmt_ {";" stmts+=Stmt_} "end"');
const T0 = pascal('"begin" [stmts+=Stmt_ {";" stmts+=Stmt_}] "end"');

const grammarOf = (record: SyntaxAnnotations, inv: ReturnType<typeof inverseEbnf>): ConcreteGrammar => {
    const resolved = resolveAnnotations(record, namedIds(inv.metamodel), inv.metamodel);
    return deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
};
const imported = new Map<string, { inv: ReturnType<typeof inverseEbnf>; g: ConcreteGrammar }>();
const load = (text: string): { inv: ReturnType<typeof inverseEbnf>; g: ConcreteGrammar } => {
    let x = imported.get(text);
    if (!x) {
        const inv = inverseEbnf(text);
        x = { inv, g: grammarOf(inv.record, inv) };
        imported.set(text, x);
    }
    return x;
};

/** The model with its ids replaced by the order of the objects: equal for two parses of texts that mean the same. */
const shape = (os: readonly TextObject[]): string => {
    const index = new Map(os.map((o, i) => [o.id, `#${i}`]));
    const swap = (v: unknown): unknown => (typeof v === 'string' && index.has(v) ? index.get(v) : Array.isArray(v) ? v.map(swap) : v);
    return JSON.stringify(os.map(o => [o.cls, Object.fromEntries(Object.entries(o.slots).map(([k, v]) => [k, swap(v)]))]));
};

const PROGRAM = `program p;
var x : 0..10;
  b : boolean;
begin
  x := 1;
  if x < 2 then x := 3 else x := 4;
  if b then begin x := 5; x := 6 end else x := 7;
  if b then if x = 1 then x := 8 else x := 9;
  while x < 9 do begin x := x + 1 end;
  for x := 1 to 3 do if b then x := 2;
  repeat x := x - 1; b := not b until x = 0
end.
`;

describe('P-2026-12-16-1708: the import of a separator between contained objects', () => {
    it('the Pascal grammar, one or more statements, is accepted with no issue and its record prints it back', () => {
        const { inv } = load(T);
        expect(inv.issues).toEqual([]);
        expect(inv.record.features?.['Compound.stmts']?.separator).toBe(';');
        expect(inv.record.features?.['Repeat.stmts']?.separator).toBe(';');
        const fw = forwardEbnf(inv.metamodel, inv.record);
        expect(fw).toContain('Compound  ::= "begin" Stmt_ {";" Stmt_} "end" ;');
        expect(fw).toContain('Repeat    ::= "repeat" Stmt_ {";" Stmt_} "until" cond=Expr_ ;');
    }, 120000);

    it('zero or more statements, `[f+=X {";" f+=X}]`, is accepted too', () => {
        const { inv } = load(T0);
        expect(inv.issues).toEqual([]);
        expect(forwardEbnf(inv.metamodel, inv.record)).toContain('Compound  ::= "begin" [Stmt_ {";" Stmt_}] "end" ;');
    }, 120000);

    it('the dangling else is a notice, not an error, and the separated lists raise nothing', () => {
        const { g } = load(T);
        const findings = checkStyle(g).filter(f => f.level !== 'ok');
        // The others (`Stmt_`, `Expr_`: a keyword that a name can also start) are the grammar's without a separator too.
        expect(findings.filter(f => f.level === 'error' && /^(Compound\.stmts|Repeat\.stmts|If\.else)$/.test(f.where))).toEqual([]);
        expect(findings.some(f => f.level === 'notice' && /dangling else/.test(f.message))).toBe(true);
    }, 120000);
});

describe('P-2026-12-16-1708: parse and print with the separator', () => {
    it('an ordinary Pascal text parses, prints with `;` between statements, and parses again to the same model', () => {
        const { g } = load(T);
        const r = parseText(PROGRAM, g);
        expect(r.errors).toEqual([]);
        const printed = printTextModel(g, r.objects).text;
        // One object per line, the separator at the end of its line, none after the last.
        expect(printed).toContain('    if b then begin\n      x := 5;\n      x := 6\n    end else x := 7;\n');
        expect(printed).toContain('    repeat x := x - 1; b := not b until x = 0\n  end\n');
        expect(printed).not.toMatch(/;\s*end/);
        expect(printed).not.toMatch(/;\s*until/);
        const again = parseText(printed, g);
        expect(again.errors).toEqual([]);
        expect(shape(again.objects)).toBe(shape(r.objects));
    }, 120000);

    it('under zero or more, the same text gives the same model, and an empty compound reads and prints', () => {
        const one = parseText(PROGRAM, load(T).g);
        const { g } = load(T0);
        const r = parseText(PROGRAM, g);
        expect(r.errors).toEqual([]);
        expect(shape(r.objects)).toBe(shape(one.objects));
        const empty = parseText('program p;\nvar x : 0..10;\nbegin\nend.\n', g);
        expect(empty.errors).toEqual([]);
        expect(printTextModel(g, empty.objects).text).toContain('begin end');
    }, 120000);

    it('else goes to the nearest if', () => {
        const { g } = load(T);
        const r = parseText(PROGRAM, g);
        const ifs = r.objects.filter(o => o.cls === 'If');
        const outer = ifs.find(o => ifs.some(i => i.id === o.slots.then))!;
        const inner = r.objects.find(o => o.id === outer.slots.then)!;
        expect(outer.slots.else).toBeUndefined();
        expect(inner.slots.else).toBeDefined();
    }, 120000);

    it('a missing separator is one error at its place, and the statements after it are read', () => {
        const { g } = load(T);
        const text = 'program p;\nvar x : 0..10;\nbegin\n  x := 1\n  x := 2;\n  x := 3\nend.\n';
        const r = parseText(text, g);
        expect(r.errors.map(e => `${e.line}:${e.col} ${e.message}`)).toEqual(['5:3 expected ";"; found name "x"']);
        expect(r.objects.filter(o => o.cls === 'Assign')).toHaveLength(3);
    }, 120000);

    it('a separator before `end` is one ordinary syntax error', () => {
        const { g } = load(T);
        const r = parseText('program p;\nvar x : 0..10;\nbegin\n  x := 1;\nend.\n', g);
        expect(r.errors).toHaveLength(1);
        expect(r.errors[0].line).toBe(5);
        expect(r.objects.filter(o => o.cls === 'Assign')).toHaveLength(1);
    }, 120000);

    it('a doubled separator is one error at the second, and the statement after it is read', () => {
        const { g } = load(T);
        const r = parseText('program p;\nvar x : 0..10;\nbegin\n  x := 1;;\n  x := 2\nend.\n', g);
        expect(r.errors.map(e => `${e.line}:${e.col}`)).toEqual(['4:10']);
        expect(r.objects.filter(o => o.cls === 'Assign')).toHaveLength(2);
    }, 120000);
});

describe('P-2026-12-16-1708: where a separator does not apply', () => {
    it('on a single-valued containment it is refused with a reason', () => {
        const { inv } = load(T);
        const record: SyntaxAnnotations = { ...inv.record, features: { ...inv.record.features, 'If.then': { ...(inv.record.features?.['If.then'] ?? {}), separator: ';' } } };
        const resolved = resolveAnnotations(record, namedIds(inv.metamodel), inv.metamodel);
        const g = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
        expect(JSON.stringify(g)).toMatch(/separator applies to a many-valued containment, and If\.then is single-valued/);
    }, 120000);
});
