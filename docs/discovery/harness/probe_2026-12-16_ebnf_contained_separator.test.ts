/**
 * Probe of P-2026-12-16-1708 (EBNF, a separator between contained objects, Phase 1). Read-only on the product code; runs
 * from this folder with vitest's globals (no import of 'vitest', which does not resolve from docs/):
 *
 *   cd frontend && node scripts/run-quiet.mjs sep-probe -- node node_modules/vitest/vitest.mjs run \
 *     --root ../docs/discovery/harness --globals --environment node probe_2026-12-16_ebnf_contained_separator
 *
 * Writes its findings to .agent-logs/probe_ebnf_contained_separator.txt at the repo root.
 *
 * (1) The prototype grammar of jjsem-pascal0 (P0): issues, the record, time of inverseEbnf.
 * (2) The target grammar (T): the two rules with a separator, `else`, no `;` in statements; issues, nearest record, time.
 * (3) Variants: T without the separator (N), N zero-or-more, N with Assign first; the LL(1) check (checkStyle) on each.
 * (4) Under N: a Pascal text with nested if and else, parsed and printed again; the dangling else.
 */
import { writeFileSync } from 'node:fs';
import { inverseEbnf, namedIds, forwardEbnf } from '../../../frontend/src/codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../frontend/src/codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../frontend/src/codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../frontend/src/codegen/textual/concreteGrammar';
import type { ConcreteGrammar } from '../../../frontend/src/codegen/textual/concreteGrammar';
import { classFeatures } from '../../../frontend/src/codegen/textual/metamodel';
import { styleOf } from '../../../frontend/src/codegen/textual/style';
import { parseText } from '../../../frontend/src/codegen/textual/parser';
import { printTextModel } from '../../../frontend/src/codegen/textual/printer';
import { checkStyle } from '../../../frontend/src/codegen/textual/styleCheck';

const out: string[] = [];
const log = (s: string): void => { out.push(s); };

const LITS = `IntLit    ::= value=INT ; (* extends Expr *)
TrueLit   ::= "true" ; (* extends Expr *)
FalseLit  ::= "false" ; (* extends Expr *)
VarRef    ::= var=REF (* VarDecl *) ; (* extends Expr *)
`;
const EXPR = `Type_     ::= BoolType | RangeType ;
Expr_     ::= Rel ;
Rel       ::= Simple {("=" | "<>" | "<" | "<=" | ">" | ">=") Simple} ;
Simple    ::= Term {("+" | "-" | "or") Term} ;
Term      ::= Factor {("*" | "and") Factor} ;
Factor    ::= {("not" | "-")} Atom ;
Atom      ::= IntLit | TrueLit | FalseLit | VarRef | "(" Expr_ ")" ;
`;

const P0 = `Model     ::= {Program} ;
Program   ::= "program" name=NAME ";" "var" {vars+=VarDecl} body=Block "." ;
Block     ::= "begin" {stmts+=Stmt_} "end" ;
VarDecl   ::= name=NAME ":" type=Type_ ";" ;
BoolType  ::= "boolean" ; (* extends Type *)
RangeType ::= lo=INT ".." hi=INT ; (* extends Type *)
Compound  ::= "begin" {stmts+=Stmt_} "end" ";" ; (* extends Stmt *)
If        ::= "if" cond=Expr_ "then" then=Stmt_ ; (* extends Stmt *)
While     ::= "while" cond=Expr_ "do" body=Stmt_ ; (* extends Stmt *)
Repeat    ::= "repeat" {stmts+=Stmt_} "until" cond=Expr_ ";" ; (* extends Stmt *)
For       ::= "for" var=REF (* VarDecl *) ":=" from=Expr_ "to" to=Expr_ "do" body=Stmt_ ; (* extends Stmt *)
Assign    ::= target=REF (* VarDecl *) ":=" value=Expr_ ";" ; (* extends Stmt *)
${LITS}Stmt_     ::= Compound | If | While | Repeat | For | Assign ;
` + EXPR;

const target = (compound: string, repeat: string, stmtOrder: string): string => `Model     ::= {Program} ;
Program   ::= "program" name=NAME ";" "var" {vars+=VarDecl} body=Compound "." ;
VarDecl   ::= name=NAME ":" type=Type_ ";" ;
BoolType  ::= "boolean" ; (* extends Type *)
RangeType ::= lo=INT ".." hi=INT ; (* extends Type *)
Compound  ::= ${compound} ; (* extends Stmt *)
If        ::= "if" cond=Expr_ "then" then=Stmt_ ["else" else=Stmt_] ; (* extends Stmt *)
While     ::= "while" cond=Expr_ "do" body=Stmt_ ; (* extends Stmt *)
Repeat    ::= ${repeat} ; (* extends Stmt *)
For       ::= "for" var=REF (* VarDecl *) ":=" from=Expr_ "to" to=Expr_ "do" body=Stmt_ ; (* extends Stmt *)
Assign    ::= target=REF (* VarDecl *) ":=" value=Expr_ ; (* extends Stmt *)
${LITS}Stmt_     ::= ${stmtOrder} ;
` + EXPR;

const LAST = 'Compound | If | While | Repeat | For | Assign';
const FIRST = 'Assign | Compound | If | While | Repeat | For';
const GRAMMARS: Record<string, string> = {
    P0,
    T: target('"begin" stmts+=Stmt_ {";" stmts+=Stmt_} "end"', '"repeat" stmts+=Stmt_ {";" stmts+=Stmt_} "until" cond=Expr_', LAST),
    T0: target('"begin" [stmts+=Stmt_ {";" stmts+=Stmt_}] "end"', '"repeat" stmts+=Stmt_ {";" stmts+=Stmt_} "until" cond=Expr_', LAST),
    N: target('"begin" {stmts+=Stmt_} "end"', '"repeat" {stmts+=Stmt_} "until" cond=Expr_', LAST),
    N1: target('"begin" stmts+=Stmt_ {stmts+=Stmt_} "end"', '"repeat" stmts+=Stmt_ {stmts+=Stmt_} "until" cond=Expr_', LAST),
    NA: target('"begin" {stmts+=Stmt_} "end"', '"repeat" {stmts+=Stmt_} "until" cond=Expr_', FIRST),
};

const grammarOf = (text: string): { g: ConcreteGrammar; inv: ReturnType<typeof inverseEbnf>; ms: number } => {
    const t0 = performance.now();
    const inv = inverseEbnf(text);
    const ms = performance.now() - t0;
    const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
    const g = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
    return { g, inv, ms };
};

const N_TEXT = `program p ;
var x : 0..10 ;
  b : boolean ;
begin
  x := 1
  if x < 2 then x := 3 else x := 4
  if b then begin x := 5 end else x := 6
  if b then if x = 1 then x := 7 else x := 8
  while x < 9 do begin x := x + 1 end
  for x := 1 to 3 do if b then x := 2
  repeat x := x - 1 until x = 0
end .
`;

describe('P-2026-12-16-1708 probe', () => {
    afterAll(() => { writeFileSync(`${__dirname}/../../../.agent-logs/probe_ebnf_contained_separator.txt`, out.join('\n') + '\n'); });

    for (const [name, text] of Object.entries(GRAMMARS)) {
        it(`grammar ${name}`, () => {
            const runs: number[] = [];
            let last: ReturnType<typeof grammarOf> | undefined;
            for (let i = 0; i < 2; i++) { last = grammarOf(text); runs.push(Math.round(last.ms)); }
            const { g, inv } = last!;
            log(`== ${name}: inverseEbnf ms ${runs.join(', ')}`);
            log(`issues: ${JSON.stringify(inv.issues.map(i => `${i.code}@${i.line}:${i.column} ${i.message}`))}`);
            log(`record: ${JSON.stringify(inv.record)}`);
            const fw = forwardEbnf(inv.metamodel, inv.record);
            for (const l of fw.split('\n')) if (/^(Program|Compound|Repeat|If|Assign|Stmt_|Block) /.test(l)) log(`  fwd ${l}`);
            const ll1 = checkStyle(g).filter(f => f.level !== 'ok');
            log(`checkStyle: ${JSON.stringify(ll1.map(f => `${f.level} ${f.where}: ${f.message}`))}`);
            const fields = inv.metamodel.classes.filter(c => ['Compound', 'Repeat', 'If'].includes(c.name))
                .map(c => `${c.name}{${classFeatures(inv.metamodel, c).map((f: any) => `${f.name}:${f.lower ?? '?'}..${f.upper ?? '?'}`).join(' ')}}`);
            log(`classes: ${fields.join(' ')}`);
            expect(true).toBe(true);
        }, 600000);
    }

    for (const name of ['N', 'NA']) {
        it(`text under ${name}`, () => {
            const { g } = grammarOf(GRAMMARS[name]);
            const r = parseText(N_TEXT, g);
            log(`== text under ${name}: errors ${JSON.stringify(r.errors.map(e => `${e.line}:${e.col} ${e.message}`))}, objects ${r.objects.length}`);
            const pr = printTextModel(g, r.objects);
            log(`print:\n${(pr as any).text}`);
            const again = parseText((pr as any).text, g);
            log(`reparse errors ${again.errors.length}, objects ${again.objects.length}`);
            // The dangling else: which If holds it.
            const ifs = r.objects.filter(o => o.cls === 'If').map(o => `${o.id} then=${JSON.stringify((o as any).slots?.then ?? (o as any).values?.then)} else=${JSON.stringify((o as any).slots?.else ?? (o as any).values?.else)}`);
            log(`ifs: ${ifs.join(' | ')}`);
            log(`sample object: ${JSON.stringify(r.objects.find(o => o.cls === 'If'))}`);
            expect(true).toBe(true);
        }, 600000);
    }
    it('N with Repeat as a block closed by nothing', () => {
        const inv = inverseEbnf(GRAMMARS.N);
        const rec = JSON.parse(JSON.stringify(inv.record));
        rec.classes.Repeat = { keyword: '', blockOpen: ['repeat'], blockClose: [] };
        const fw = forwardEbnf(inv.metamodel, rec);
        for (const l of fw.split('\n')) if (/^(Repeat|Program) /.test(l)) log(`  N' fwd ${l}`);
        const norm = (x: string): string => x.replace(/\s+/g, ' ').trim();
        const a = norm(fw), b = norm(GRAMMARS.N);
        let i = 0; while (i < a.length && a[i] === b[i]) i++;
        log(`N' equal: ${a === b}; first difference at ${i}: fwd \`${a.slice(i, i + 60)}\` text \`${b.slice(i, i + 60)}\``);
        const resolved = resolveAnnotations(rec, namedIds(inv.metamodel), inv.metamodel);
        const g = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);
        const r = parseText(N_TEXT, g);
        log(`N' text errors ${JSON.stringify(r.errors.map(e => `${e.line}:${e.col} ${e.message}`))}`);
        const pr = (printTextModel(g, r.objects) as any).text as string;
        log(`N' print:\n${pr}`);
        const again = parseText(pr, g);
        const shape = (os: readonly any[]): string => JSON.stringify(os.map(o => [o.cls, o.slots ?? o.values]));
        log(`N' reparse errors ${again.errors.length}; same model: ${shape(again.objects) === shape(r.objects)}`);
        // Dangling else: an outer else over an inner if without one, printed and read again.
        expect(true).toBe(true);
    }, 600000);
});
