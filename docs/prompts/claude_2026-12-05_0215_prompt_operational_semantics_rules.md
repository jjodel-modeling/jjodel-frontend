# Operational semantics rules: a small-step meta-language compiled to OL-Core, with Tiny as first language

Prompt-ID: P-2026-12-05-0215
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane ol-semantics-rules · 334268772 · report 648a53386 · memo db17ea893 · R-OPS-1..12 · mutation bench 47/47 killed
Lane: full (new pure module beside the object layer, no critical zone)
Depends: object layer on the trunk (`frontend/src/model/objectLayer/`, slices 1..3c merged); EBNF import on the trunk (`frontend/src/codegen/textual/ebnfImport.ts`, R-TXT-60..69)
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: object-layer

## COSA

Alfonso ratified on 2026-12-05 00:31 the memo `docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` (D1..D5): OL-Core is the single semantic domain for textual languages, Tiny the first textual front end. At 02:03 he asked, instead of a hand-written JjTL transformation per language, for a small-step meta-language in which the constructs of a language are given their semantics. This lane writes the proposal memo for that meta-language and implements its pure core, with Tiny as the first language and the oracle of the memo §7 as acceptance. Alfonso suspended for tonight the rules that would stop on his decisions: take every design choice yourself, mark it provisional, and list it for ratification.

The meta-language has three levels, all attached to metaclasses, and one restriction that keeps it finite:

1. Static control as attributes of an attribute grammar on the M1 model: `entry` (synthesized) and `next` (inherited), computed once on the fixed model; cycles are a static error.
2. Expression evaluation as a structural function `eval`, one equation per operator class, in a JjEL-like expression syntax; the tree is fixed at M1, so `eval` unrolls at compile time into an OL expression and never reaches the step.
3. Dynamics as guarded rules, one or more per statement class: guard over control and store, parallel assignment of the control and of state variables.

Restriction: the continuation is always a pointer to an M1 element (a position), never a new term. `pc` ranges over the instances of the class declared as `control` plus `done`. State variables are declared per M1 instance of a class with a per-instance finite domain (boolean, range), optional initial value (absent means unconstrained, memo D3a), out-of-domain assignment halts (D3b). This is the D2 Variable concept at the level of the semantics; the simulator side of D2 is another lane (P-2026-12-05-0216).

Sketch of Tiny's semantics in the intended concrete syntax (the concrete syntax is yours to fix in the memo; keep it close to this):

```
control Stmt
state Var v : domain(v.type) init v.type.init
  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi

attr entry(Block-of-Stmt b) = b.first ?? next(b)
attr next(Stmt s)           = s.following ?? case s.owner of
                                Program: done ; While w: w ; If i: next(i)

eval Add = eval(left) + eval(right)     eval Sub = eval(left) - eval(right)
eval Mul = eval(left) * eval(right)     eval Neg = - eval(operand)
eval Lt  = eval(left) < eval(right)     eval Eq  = eval(left) = eval(right)
eval And = eval(left) & eval(right)     eval Or  = eval(left) | eval(right)
eval Not = ! eval(operand)
eval VarRef = var.[value]               eval IntLit = value

rule Assign a: pc = a                  -> pc := next(a), a.target.[value] := eval(a.value)
rule While w:  pc = w &  eval(w.cond)  -> pc := entry(w.body)
rule While w:  pc = w & !eval(w.cond)  -> pc := next(w)
rule If i:     pc = i &  eval(i.cond)  -> pc := entry(i.then)
rule If i:     pc = i & !eval(i.cond)  -> pc := entry(i.else)
rule Skip k:   pc = k                  -> pc := next(k)
```

`entry` of an empty block and `next` of the last statement follow memo §6 exactly. `b.first`, `s.following` and `s.owner` are navigation primitives over ordered containment: define them in the memo.

Tiny's grammar, imported with «Import from EBNF» (A1 holds, `metamodelScript` reports no issue; one style warning remains on `Assign.target`, known and accepted):

```
Model     ::= {Program} ;
Program   ::= "program" [name=NAME (* 1 *)] "{" {vars+=Var} {body+=Stmt_} "}" ;
Var       ::= "var" name=NAME [":" type=VType_ (* 1 *)] ;
BoolType  ::= "bool" ["=" init=BOOL] ; (* extends VType *)
RangeType ::= [lo=INT (* 1 *)] [".." hi=INT (* 1 *)] ["=" init=INT] ; (* extends VType *)
If        ::= "if" "{" ["{" cond=Expr_ (* 1 *) "}"] ["then" "{" {then+=Stmt_} "}"] ["else" "{" {else+=Stmt_} "}"] "}" ; (* extends Stmt *)
While     ::= "while" "{" ["{" cond=Expr_ (* 1 *) "}"] ["do" "{" {body+=Stmt_} "}"] "}" ; (* extends Stmt *)
Skip      ::= "skip" ; (* extends Stmt *)
Assign    ::= "set" [target=REF (* Var 1 *)] [":=" value=Expr_ (* 1 *)] ; (* extends Stmt *)
IntLit    ::= value=INT ; (* extends Expr *)
VarRef    ::= var=REF (* Var *) ; (* extends Expr *)
Stmt_     ::= If | While | Skip | Assign ;
VType_    ::= BoolType | RangeType ;
Expr_     ::= left=Expr_ "||" right=Expr_ (* Or, binary, left, precedence 1 *)
            | left=Expr_ "&&" right=Expr_ (* And, binary, left, precedence 2 *)
            | left=Expr_ "==" right=Expr_ (* Eq, binary, left, precedence 3 *)
            | left=Expr_ "<" right=Expr_ (* Lt, binary, left, precedence 3 *)
            | left=Expr_ "+" right=Expr_ (* Add, binary, left, precedence 4 *)
            | left=Expr_ "-" right=Expr_ (* Sub, binary, left, precedence 4 *)
            | left=Expr_ "*" right=Expr_ (* Mul, binary, left, precedence 5 *)
            | "!" operand=Expr_ (* Not, prefix, precedence 6 *)
            | "-" operand=Expr_ (* Neg, prefix, precedence 6 *)
            | IntLit
            | VarRef
            | "(" Expr_ ")" ;
```

Note: the metamodel has no `Block` class; a block is an ordered many-valued containment (`Program.body`, `While.body`, `If.then`, `If.else`). The meta-language must address a containment slot as a block (e.g. `entry(w.body)`); fix how in the memo.

Program `gcd` (save it as a fixture):

```
program gcd {
  var a : 0..15 = 12
  var b : 0..15 = 8
  var even : bool
  while {
    { !(a == b) }
    do {
      if {
        { b < a }
        then { set a := a - b }
        else { set b := b - a }
      }
    }
  }
}
```

## Deliverables

1. Memo `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md`: goal; the three levels and the position restriction with the finiteness argument; abstract and concrete syntax of the meta-language; static checks (unknown class or feature, attribute cycles, a rule whose guard reads no `pc`, overlapping guards on one class reported as nondeterminism, not an error); compilation scheme to `OlProgram` (one OL class or the flat case of memo D1, your choice, argued); how `eval` unrolls; where the semantics text is stored in a project (decide: an annotation of the metamodel beside the syntax record, keyed like it; argue it); relation to D1 (JjTL as a second output, deferred), D2, D3, D4; prior art in one paragraph (DynSem, K, JastAdd control-flow attributes, GEMOC/ALE) without claims you cannot check; the list of provisional decisions numbered for ratification. Provisional R- rows in `docs/decisions.md` under a new series R-OPS, header form copied exactly from R-OL-13.
2. Pure module (location decided in Phase 1, a new folder beside `model/objectLayer/`, name checked unused with a global grep): lexer and parser of the meta-language with located errors; static checker; attribute evaluator on a `TextMetamodel` plus M1 objects (the same object shape the textual parser returns, `TextObject`); compiler to `OlProgram`. No React, no store, no DOM.
3. Tiny fixture: grammar text above, semantics text, `gcd.tiny`. The test path goes text → `inverseEbnf` → metamodel and record → `parseText` → objects → semantics compile → `OlProgram` → `.smv` through the existing back end, and the OL nucleus.
4. Oracles: the `.smv` of `gcd` must be equivalent to the memo §7 model (reachable set equal by hash against a full search of the OL nucleus, as slices 3a..3c do; state names may differ, map them); with `~/.local/bin/nuxmv`: `F (pc = done & a = b)` true with the initial values, false with both `init` removed, counterexample replayed step by step on the nucleus. One out-of-domain case (a fixture that writes past a range bound) halts. Every new rule of the checker and compiler has a test that a mutation kills on an assertion.

## DOVE

May create: the new module folder and its `__tests__/` and fixtures; the memo; R-OPS rows appended to `docs/decisions.md`; `docs/discovery/discovery_2026-12-05_operational_semantics_rules.md`; log entry in `docs/log-inbox/object-layer.md`. Read-only imports from `model/objectLayer/` (types, `olToSmv`, the nucleus), `codegen/textual/` (`inverseEbnf`, `parseText`, `namedIds`, grammar derivation) and `jjel/` are fine. Must not modify any existing file outside `docs/` except that, if the OL back end lacks something the compiler needs, stop and ask (write the question with a `Recommended:` answer; the chat will answer). No new dependency.

## COME

- Two-phase inside the session: Phase 1 writes the discovery report `docs/discovery/discovery_2026-12-05_operational_semantics_rules.md` (objective; files read with paths; the `OlProgram` shape and what it can express for a `pc` over statements plus range variables; how the slices 3a..3c reach parity with nuXmv and which helpers to reuse; the object shape `parseText` returns and how containment order and owner are available; module location and name check; risks; open questions each with a `Recommended:` answer). Commit it, then the memo, then Phase 2 in cascade without stopping: the chat has standing authority from Alfonso tonight to adopt every `Recommended:` answer.
- Gates through `node scripts/run-quiet.mjs` (CLAUDE.md §0.1): `npm run typecheck` exit 0, `npm run build`, `npm run test` on the new module, `src/model/objectLayer` and `src/codegen/textual`. Rerun a timed-out suite alone before calling it red; with load above 40, wait.
- Context: read large files with offset/limit; commit the report, then the memo, then the code as soon as gates are green; seal the handoff (Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks) before the ceiling.

## Lane discipline

- No subagents, no background tasks. Scratch probes under `frontend/scripts/probe/_tmp_*`, never committed.
- `git add <specific files>` only, and `git commit -- <paths>`.
- Commit messages: `docs(opsem): ...` for report and memo, `feat(opsem): operational semantics rules compiled to OL-Core, Tiny gcd (P-2026-12-05-0215)` for the code. English everywhere in the repo, no em dashes.
- Log entry in `docs/log-inbox/object-layer.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only commit.
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
