# Proposal memo: operational semantics rules, a small-step meta-language compiled to OL-Core

Date: 2026-12-05 02:40
Status: PROPOSED, every decision provisional (section 13), taken by the lane under Alfonso's suspension of the stops
of 2026-12-05 02:03. Rows R-OPS-1 to R-OPS-12 in `docs/decisions.md`.
Ratified by Alfonso 2026-12-05 14:58 «ok alle raccomandazioni» (P-2026-12-05-1500).
Origin: prompt P-2026-12-05-0215 (chat C-2026-12-05-0140); discovery
`docs/discovery/discovery_2026-12-05_operational_semantics_rules.md`.
Builds on: `docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` (D1 to D5, ratified 00:31) and
`docs/ratifiche/claude_2026-12-05_memo_olcore_textual_answers.md` (R-OL-20 to R-OL-24, ratified 01:52).

## 1. Goal

Give a textual language its dynamic semantics once, as rules attached to the metaclasses of its metamodel, and obtain
from those rules and any M1 model an `OlProgram` (OL-Core), hence a `.smv` and the object-layer nucleus, with no
hand-written transformation per language. Tiny (memo D5) is the first language and `gcd` the acceptance.

## 2. Three levels and one restriction

1. **Static control: attributes.** Equations `attr f(C x) = e` define attributes of M1 instances, in the sense of an
   attribute grammar on the fixed M1 tree: `entry` of a block is synthesized from its content, `next` of a statement is
   inherited from its context. They are evaluated once, on demand and memoised, on the fixed model. A cycle is a static
   error.
2. **Expression evaluation: a structural function.** Equations `eval C = e`, one per expression class, define the
   value of an expression object in terms of the values of its children. The M1 tree is fixed, so every `eval(x)` is
   unrolled at compile time into one OL expression over the state variables; `eval` never reaches the step.
3. **Dynamics: guarded rules.** `rule C x: g -> pc := p, y.[v] := e, ...` holds for each M1 instance `x` of `C`: when
   the guard holds, the control and the named state variables are assigned in parallel. Each (rule, instance) pair is
   one atomic step.

**Restriction: the continuation is a position.** The control `pc` ranges over the instances of the class declared
`control` plus `done`; a rule assigns `pc` only values of static expressions (attributes, binders), never a new term.
State variables are declared per M1 instance of a class, each with its own finite domain (boolean, or `lo .. hi` with
static bounds) and an optional initial value.

**Finiteness.** A configuration is `(pc, σ)`. `pc` takes at most `|instances(control)| + 1` values, because the M1
model is finite and fixed. `σ` gives each declared variable a value in its finite domain. So the configurations are at
most `(|instances(control)| + 1) · Π |dom(v)|`, a finite number fixed before any step. The rules are finitely many
guarded commands: a rule has one instance per M1 object of its class, each `eval` unrolls because the containment
tree is finite and acyclic, and each attribute value is computed from finitely many (equation, argument) pairs. An
attribute evaluation either terminates or revisits a pair in progress, which is the cycle error. Nothing grows at run
time: there is no stack, no continuation term, no allocation. Recursion, procedures and unbounded data stay out
(memo §8 of D1 to D5).

## 3. Abstract syntax

```
Spec      = Decl*
Decl      = Control(cls) | Start(cls, binder, Expr)
          | State(cls, binder, name, Domain, init: Expr?, where: DomainEq*)
          | Attr(name, Param, Expr) | Eval(cls, binder?, Expr) | Rule(cls, binder, guard: Expr, Effect+)
Param     = (block: bool, cls, binder)
DomainEq  = (name, cls, binder?, Domain)
Domain    = Bool | Range(Expr, Expr) | DomainCall(name, Expr)
Effect    = SetPc(Expr) | SetState(Expr, name, Expr)
Expr      = Int | Bool | Done | Pc | Self | Name(id) | Feature(Expr, id) | StateRead(Expr, id)
          | Call(id, Expr) | Unary(op, Expr) | Binary(op, Expr, Expr) | Case(Expr, Arm*, else: Expr?)
Arm       = (cls, binder?, Expr)
```

A value of the attribute level is an M1 object, a block, `done`, `null`, an integer or a boolean. A value of the
dynamic level (inside `eval` and rules) is an OL expression; static parts fold to constants.

## 4. Concrete syntax

```ebnf
spec     ::= { decl } ;
decl     ::= "control" CLASS
           | "start" CLASS ID "=" expr
           | "state" CLASS ID ".[" ID "]" ":" domain [ "init" expr ] [ "where" deq { ";" deq } ]
           | "attr" ID "(" [ "block" ] CLASS ID ")" "=" expr
           | "eval" CLASS [ ID ] "=" expr
           | "rule" CLASS ID ":" expr "->" effect { "," effect } ;
deq      ::= ID "(" CLASS [ ID ] ")" "=" domain ;
domain   ::= "bool" | ID "(" expr ")" | expr ".." expr ;
effect   ::= "pc" ":=" expr | postfix ".[" ID "]" ":=" expr ;
expr     ::= orExpr [ "??" expr ] ;                       (* right associative, lowest *)
orExpr   ::= andExpr { "|" andExpr } ;
andExpr  ::= cmpExpr { "&" cmpExpr } ;
cmpExpr  ::= addExpr [ ( "=" | "!=" | "<" | "<=" | ">" | ">=" ) addExpr ] ;
addExpr  ::= mulExpr { ( "+" | "-" ) mulExpr } ;
mulExpr  ::= unary { "*" unary } ;
unary    ::= ( "!" | "-" ) unary | postfix ;
postfix  ::= primary { "." ID | ".[" ID "]" } ;
primary  ::= INT | "true" | "false" | "done" | "pc" | "self" | ID [ "(" expr ")" ]
           | "(" expr ")" | "case" expr "of" arm { ";" arm } [ ";" "else" ":" expr ] ;
arm      ::= CLASS [ ID ] ":" expr ;
```

`CLASS` and `ID` are both identifiers; a class is an identifier that names a metaclass. Comments run from `--` to the
end of the line. Keywords: `control start state init where attr block eval rule case of else bool true false done pc
self`. A `case` arm list ends at the first token that is not `;`, so a `case` is last in its equation or
parenthesised. A `case` picks the first arm, in text order, whose class the subject conforms to (amended in Phase 2:
not the most specific arm), then `else`.

The sketch's `Block-of-Stmt b` is written `block Stmt b`. The sketch applies `next` to a block inside `entry`; here an
attribute may have several equations, one per parameter kind, dispatched on the argument (a block, or an object by its
most specific class), so `next` of a block and `next` of a statement are two equations. Tiny's semantics, as the
fixture `frontend/src/model/opsem/__tests__/fixtures/tiny/tiny.opsem` holds it:

```
control Stmt
start Program p = entry(p.body)

state Var v .[value] : domain(v.type) init v.type.init
  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi

attr entry(block Stmt b) = b.first ?? next(b)
attr next(block Stmt b)  = case b.owner of Program: done ; While w: w ; If i: next(i)
attr next(Stmt s)        = s.following ?? next(s.block)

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

`entry` of an empty block is `next` of that block, and `next` of the last statement is `next` of its block, decided
by the owner: memo §6 exactly. An empty `then` or `else` goes to `next(i)`; an empty `while` body loops on the `while`.

### 4.1 Navigation over ordered containment

A **block** is a many-valued containment slot of one object, `(owner, feature)`, ordered as the model stores it.
`x.f`, with `f` a many-valued containment of `x`, is the block `(x, f)`; with `f` a single containment or a reference,
the object it holds or `null`; with `f` an attribute, its value or `null` when unset. Four primitives:

| Primitive | On an object `s` | On a block `b` |
|---|---|---|
| `.first` | error | the first element of `b`, or `null` |
| `.following` | the element after `s` in its block, or `null`; `null` for a single containment and for a root | error |
| `.owner` | the object whose slot contains `s`, or `null` for a root | the owner of `b` |
| `.block` | the block that contains `s`, or `null` when `s` is a root or in a single containment | error |

A primitive name wins over a feature of the same name; the checker warns when a metaclass declares a feature named
`first`, `following`, `owner` or `block`. `.f` on `null` is `null`; `a ?? b` is `a` unless `a` is `null`.

## 5. Static checks

Errors stop the compilation; warnings go with the result. Every check has a code and a location (line and column of the
semantics text; a model-level check also names the M1 object).

| Code | Level | Check |
|---|---|---|
| `syntax` | error | the lexer and the parser, located. |
| `unknown-class` | error | a class name that the metamodel does not declare (control, start, state, attr parameter, eval, rule, `case` arm, `where`). |
| `unknown-feature` | error | `.f` on an expression whose class is known statically, where neither the class nor a subclass declares `f`. |
| `unknown-state` | error | `.[v]` where no `state` declaration names `v` for that class. |
| `unknown-name` | error | an identifier that is no binder, no feature of `self` in an `eval`, no attribute, no domain function. |
| `navigation` | error | a navigation primitive applied to the wrong kind (`.first` on an object, `.following` or `.block` on a block), or a feature read on a block. Added in Phase 2. |
| `type` | error | a boolean where an integer is expected or the reverse, in an operator or an assignment, or a position assigned to a state variable. Added in Phase 2. |
| `misplaced` | error | `pc` or `eval` in an attribute, a start or a state declaration; `.[v]` outside `eval` and rules. |
| `control` | error | no `control` declaration, or more than one; no `start`, or more than one. |
| `guard-without-pc` | error | a rule whose guard never reads `pc`: it would fire at every position. |
| `double-write` | error | one rule assigns `pc` twice, or the same state variable twice. |
| `attr-cycle` | error | an attribute evaluation reaches the (equation, argument) pair it is computing. |
| `no-equation` | error | `eval(x)` or `f(x)` with no equation for the class of `x` (or for a block); `case` with no arm for the class and no `else`. |
| `start-instances` | error | the start class has not exactly one instance. |
| `not-a-position` | error | `pc :=`, `pc =` or `start` with a value that is no instance of the control class nor `done`. |
| `domain` | error | a range whose bounds are not integers, or `lo > hi`; an initial value outside its domain or of the wrong kind. |
| `nondeterminism` | warning | two rule instances on the same M1 object whose guards hold together in some state (decided by enumeration over `pc` and the variables both guards read, up to 65536 valuations; above, `nondeterminism-undecided`). Not an error: OL-Core under Interleave chooses. |
| `stuck` | warning | a position whose class has no rule: the run stops there without `done`. |
| `shadowed-primitive` | warning | a metaclass declares a feature named like a navigation primitive. |

## 6. Compilation to `OlProgram`

**Flat case of memo D1, one OL class and one object.** The class `Machine` has the state attributes `pc : enum`
(the positions, one per control instance listed in preorder of the M1 containment tree from its roots, then `done`) and one state attribute
per (state declaration, M1 instance), typed by that instance's domain. The object is named after the start instance's
`name` slot when it is an identifier, `main` otherwise; its values give the initial state: `pc` is the start
expression's position, a variable its initial value. Each (rule, instance) is one operation named `r<k>_<i>` (rule
number in text order, `<i>` the M1 id name below), with `pre` the unrolled guard and `body` the parallel assignment,
and a comment that names the rule and the instance. Step mode Interleave.

Why flat: OL-Core types a state attribute per class (`OlAttribute.type`), so two `Var` instances with two domains
cannot be two objects of one OL class; one OL class per M1 variable would buy nothing. And there is no global
variable in OL-Core, so `pc` must live on one object anyway. The flat case is the program graph of memo D1 and gives
memo §7's model up to names: for `gcd`, `gcd_pc` an enum of the four statements plus `done` (memo §7's `s1 .. s4` in
the same order), `gcd_a : 0..15`, `gcd_b : 0..15`,
`gcd_even : boolean`.

A state variable is named after its instance's `name` slot when that is an identifier, unique and not `pc`, and the
class has one state declaration; otherwise `<name|v>_<state>_<i>`, with `<i>` the M1 id name.

**Names are a function of M1 ids (amended in Phase 2).** The memo first numbered positions `s1 .. sN` by preorder;
the simulator report (§8 A3) needs names that do not move when an element is added elsewhere, so a name depends only
on the M1 id and the rule number: a position is `s_<i>`, an operation `r<k>_<i>`, where `<i> = opsemIdName(id)` keeps
letters and digits, writes `_` as `__` and any other character as `_x<hex>_`. The map is injective, so two ids never
share a name. The listing order of the enum stays preorder, `done` last. The result carries the trace: position
name to M1 id, state attribute to (M1 id, state name), operation to (rule, M1 id), the trace D4 needs to show a step on
the text.

**Unconstrained initial values (D3a, R-OL-20).** R-OL-20 is ratified but not built: `olFlatten.ts:532-533` still
refuses a state attribute without an initial value (`no-initial`). Until the object-layer lane of R-OL-20 lands, the
compiler gives a free variable a placeholder initial value (the lower bound, or `false`), returns the free set beside
the program, and the module's `opsemToSmv` removes the placeholder's conjunct from the one `INIT` line `olToSmv`
prints. When R-OL-20 lands, the compiler omits the initial value and the post-pass is deleted (R-OPS-9).

**Out of domain (D3b).** Nothing to do: the back end halts a step whose range write leaves the domain
(`olToSmv.ts:191-196`, R-OL-5) and prints `INVARSPEC !halted`.

**Termination.** `pc = done` enables no rule, so the run stutters in `idle`. R-OL-21 (`terminatedWhen`) is not built;
when it lands, the compiler sets it to `pc = 'done'`.

## 7. How `eval` unrolls

`eval(x)` with `x` a static object selects the equation of the most specific class of `x` that has one and evaluates
its body with `self = x`; a bare identifier there is first the binder, then a feature of `self`. Each sub-call
`eval(left)` recurses on the child object. Feature reads of the M1 model (`value` of an `IntLit`) are constants;
`y.[v]` with `y` static is the state attribute of (y, v), printed `self.[<attribute>]`. Operators on two constants
fold; otherwise they build the OL expression, printed fully parenthesised as JjEL (`=` as `==`, `&` as `and`, `|` as
`or`, `!` as `not`) and parsed with `parseExpressionStrict`. A position is the string literal of its enum name. An
`eval` that reaches the pair it is unrolling is `attr-cycle`. For `gcd`, `eval` of the `while` condition gives
`not (self.[a] == self.[b])`, and the guard of rule 2 at the `while` (memo §7's `s1`) is
`(self.[pc] == 's_<i>') and (not (self.[a] == self.[b]))`. A unary minus, and a negative integer constant, print as
`(0 - x)`, since the JjEL expression parser has no unary minus (amended in Phase 2: memo §7 writes `(-x)`). `&` and `|`
with one boolean constant side fold to the other side or to the constant.

## 8. Where the semantics text lives in a project

Proposed, not built in this lane: the text is an annotation of the metamodel beside the syntax record
(`syntaxRecord.ts`), stored as one string and keyed like it, its class and feature names resolved to element ids by
the same `namedIds` resolution, so a rename of a metaclass in the metamodel is a rename in the record of the semantics
and the text is reprinted from it. Arguments: the semantics belongs to the metamodel as the concrete syntax does, one
per language and shared by every model of it; the syntax record already solves storage, versioning in the project and
the name-to-id resolution; and a separate artefact would have to be found and kept consistent by hand. The M1 model
supplies only the objects; the `OlProgram` is derived on every change and never stored (memo D1 §4).

## 9. Relation to the memo of D1 to D5

- **D1.** Kept: OL-Core is the semantic domain, and the flat case is used. What changes is the route: a language's
  semantics is these rules, compiled by one generic compiler, instead of one JjTL transformation per language. A JjTL
  transformation can still be a second output of the compiler (rules to a JjTL module targeting the OL-Core metamodel
  of R-OL-9), deferred until that metamodel exists (R-OPS-11). R-OL-23's discovery on JjTL and Tiny becomes optional.
- **D2.** The `state` declaration is the Variable role at the level of the semantics: state declared per M1 instance
  with a per-instance finite domain and optional initial value. The simulator side (P-2026-12-05-0216) is untouched.
- **D3.** D3a through R-OL-20 (section 6); D3b by the back end; D3c is a choice of the rules: in Tiny's rules a guard of
  `if` and `while` consumes one step, as memo D3c fixes.
- **D4.** The trace of section 6 maps every OL state back to M1 ids (position, variables), the first hop of D4.
- **D5.** Tiny is the first language, with the semantics of section 4.

## 10. Prior art

DynSem (Vergu, Neron and Visser, 2015) specifies dynamic semantics of languages defined in Spoofax as reduction
rules over terms, with implicit propagation of semantic components; it interprets, and its continuations are terms.
The K framework (Rosu and Serbanuta) gives rewriting-logic semantics with configurations and computation cells, and
derives interpreters and model checkers from them; its continuations are also terms. JastAdd (Hedin, Ekman) has
reference attribute grammars, and its control-flow module defines `succ` and `pred` of statements as attributes of
the AST, the model for `entry` and `next` here. GEMOC Studio with ALE (Action Language for EMF) attaches operational
semantics to metaclasses as methods that mutate a model at run time. The proposal takes JastAdd's attributes for
static control, DynSem's per-construct rules for dynamics, and differs from all four by the position restriction,
which makes every specification compile to a finite guarded-command program for a model checker.

## 11. Out of scope

Storage in a project (section 8), an editor for the semantics text, JjTL as a second output, the simulator nucleus of
R-OL-22, languages whose control is not a position (procedures, recursion, closures), several start instances.

## 12. Acceptance (P-2026-12-05-0215)

The `.smv` of `gcd` from text through `inverseEbnf`, `parseText`, the compiler and `olToSmv`, against memo §7: the
reachable set equal by hash to a full search of the OL nucleus and to §7's reachable set under the name map, with
`gcd_even` free; with nuXmv, `F (pc = done & a = b)` true with the initial values, false with both removed, the
counterexample replayed step by step on the nucleus; a program that writes past a range bound halts. Every check and
every compiler rule of section 5 and 6 has a test that a mutation kills.

**Finding (Phase 2).** Memo §7's model, in the memo of D1 to D5, is refused verbatim by nuXmv 2.2.0: "cannot assign
value -8 to variable a". nuXmv checks the range of `a - b` over every state, not only the reachable ones where the
branch condition holds. The fixture `memo7.smv` keeps the model verbatim and the oracle records the refusal; the oracle
runs a copy whose two assignment cases carry their branch condition (`pc = s3 & a > b`, `pc = s4 & a <= b`), which
changes no reachable transition. The compiled `.smv` of `gcd` is accepted by nuXmv as printed.
## 13. Provisional decisions for ratification

1. **OPS-1** Three levels (attributes, `eval`, rules) and the position restriction (section 2).
2. **OPS-2** Concrete syntax of section 4, `block C b` for the sketch's `Block-of-Stmt b`, `state C x .[v]` naming the
   state variable, `--` comments.
3. **OPS-3** Overloaded attribute equations dispatched on the argument (a block, or the most specific class).
4. **OPS-4** Navigation primitives `first`, `following`, `owner`, `block` over ordered containment; a primitive wins
   over a homonymous feature, with a warning; `.f` on `null` is `null`.
5. **OPS-5** A `start` declaration with exactly one instance of its class.
6. **OPS-6** The static checks of section 5, with overlapping guards a warning decided by enumeration up to 65536
   valuations.
7. **OPS-7** The flat case: one OL class `Machine`, one object, `pc` an enum of positions `s_<i>` listed in preorder
   plus `done`, one state attribute per (declaration, instance), operations `r<k>_<i>`, `<i>` the injective M1 id name
   (amended in Phase 2 after the simulator report §8 A3; first written as `s1 .. sN` by preorder), Interleave.
8. **OPS-8** `eval` unrolls at compile time into fully parenthesised JjEL parsed by `parseExpressionStrict`.
9. **OPS-9** Until R-OL-20 is built: placeholder initial values and an `INIT` post-pass in `opsemToSmv`, deleted when
   it lands.
   Removed in P-2026-12-05-0326 (`a7d7e7853`): a free variable has no value in the program, `dropFreeInitials` is gone.
10. **OPS-10** The semantics text is stored as an annotation of the metamodel beside the syntax record, keyed like it.
11. **OPS-11** JjTL as a second output of the compiler, deferred to the OL-Core metamodel of R-OL-9.
12. **OPS-12** The module is `frontend/src/model/opsem/`, pure, beside the object layer.
