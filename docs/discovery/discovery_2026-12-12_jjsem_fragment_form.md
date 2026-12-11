# Discovery: the fragment form of JjSem and its editing

Prompt: P-2026-12-12-0036 (chat C-2026-12-10-2336). Lane: full, Phase 1, read-only. Front: object-layer.
Depends on P-2026-12-10-2351 (Fragments view, `d2f90c385`). Base: `5960d2283`.

Evidence tags: **read** (seen in the code or a document, cited `file:line`), **measured** (run, with the command),
**worked** (derived by hand on paper, not run).

## 0. Answer in brief

(to be filled at the end)

## 1. Files read

| File | Lines |
|---|---|
| `CLAUDE.md` | all (system context) |
| `docs/log-inbox/object-layer.md` | 189-262 |
| `docs/decisions.md` | 8866-8918 (R-OPS-1..24) |
| `docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md` | headings; 60-152 (§3, §4) |
| `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md` | headings; 18-147 (§2-§4.1) |
| `frontend/src/model/opsem/opsemTypes.ts` | 1-112 (all) |
| `frontend/src/model/opsem/opsemParse.ts` | 1-351 (all) |
| `frontend/src/model/opsem/opsemCompile.ts` | 1-802 (all) |
| `frontend/src/model/opsem/opsemCheck.ts` | 1-235 (all) |
| `frontend/src/model/opsem/opsemModel.ts` | 1-95 (all) |
| `frontend/src/model/opsem/opsemFragments.ts` | 1-583 (all) |
| `frontend/src/model/opsem/opsemGraph.ts` | 1-145 (all) |
| `frontend/src/model/opsem/__tests__/opsemFragments.test.ts` | 1-184 (all) |
| `frontend/src/model/opsem/__tests__/fixtures/tiny2/` | `tiny2.opsem` 1-21, `tiny2.ebnf` 1-21, `gcd2.tiny` 1-10 |
| `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` | outline grep; 440-519 |
| `frontend/src/codegen/textual/ui/TextualTab.tsx` | grep window; 3076-3315 (`SemanticsEditor`) |
| `frontend/src/codegen/textual/ui/opsemMonaco.ts` | outline grep |

## 2. Q1 Syntax

### 2.1 What the grammar has today (read)

The parser reads six declaration heads, `control start state attr eval rule` (`opsemParse.ts:24`), recovers at the
next head after an error (`opsemParse.ts:113-124`), and has no braces, no `/`, no `?` among its punctuation
(`opsemParse.ts:21`). `member` takes any word after a dot (`opsemParse.ts:99-102`), so `i.else` parses although `else`
is a keyword. A call is allowed on a non-keyword or on `eval` (`opsemParse.ts:293`). Effects are `pc := e` or
`x.[v] := e` (`opsemParse.ts:214-225`). Rules are numbered in text order (`opsemParse.ts:188`) and the number is in the
OL operation name `r<k>_<id>` (`opsemCompile.ts:86`), so the order of the generated rules is part of the result.

### 2.2 The fragment form (proposal)

Additions to memo §4, in the same EBNF:

```ebnf
decl     ::= ... (* the six heads of today, unchanged *)
           | "start" CLASS ID                                   (* short form: = initial(ID) *)
           | "fragment" CLASS ID [ "raises" ID { "," ID } ] "{" { item } "}" ;
item     ::= source "->" target [ "[" expr "]" ] [ "/" effect { "," effect } ] [ ";" ]
           | ID "->" "test" expr "{" branch { [ ";" ] branch } "}" [ ";" ] ;
branch   ::= ( "true" | "false" ) "->" target [ "/" effect { "," effect } ] ;
source   ::= "initial"                    (* the anonymous initial of this fragment *)
           | ID                           (* the binder: the position, so the arc is a step *)
           | "final" "(" slot ")"         (* the anonymous final of a slot: its wiring *)
           | ID "(" slot ")" ;            (* a named exit of a slot: a catch (§5) *)
target   ::= ID                           (* the binder, or a named exit this fragment raises *)
           | slot                         (* the initial of a slot or of a list slot *)
           | "final" | "done"
           | "{" expr "}" ;               (* a computed target, F5: a core expression *)
slot     ::= ID "." ID ;                  (* binder.feature, any word after the dot *)
expr     ::= ... (* memo §4; "initial" and "final" join "eval" as callable keywords *)
```

New keywords: `fragment`, `raises`, `test`, `initial`, `final` (F4). New punctuation: `{`, `}`, `/`. `entry`, `next`,
`exit` stay free identifiers. `do` is not used: the project reserves it to JjEL's `with ... do` (`CLAUDE.md` §12.6);
the effect separator is UML's `/`, as in a state machine transition label `[guard] / effect` (F8).

How each thing is written (proposal):

| Thing | Written | Kind of arc |
|---|---|---|
| The initial | `initial -> w` ; omitted on a position class, where it defaults to the position | structural |
| A step | `a -> final / a.target.[value] := eval(a.value)` | step (a rule) |
| A guard | `x -> x.body [x.[n] < 3]`, after the target | step |
| An evaluation node (F7 B) | `w -> test eval(w.cond) { true -> w.body ; false -> final }` | two steps |
| Effects | `/ e1, e2` after the target or the guard; `pc :=` is not an effect here, the target is | step |
| A slot's wiring | `final(w.body) -> w` | structural |
| A list slot | `k -> k.stmts` enters it; `final(k.stmts) -> final` wires its end; the flow inside is implicit (§4) | |
| A catch | `break(w.body) -> final`, with `break` raised somewhere (`raises break`) | structural |
| Raising | `b -> break` in `fragment Break b raises break` | step |
| A computed target | `g -> { initial(g.target) }` (F5, the ghost of R-OPS-23 edited as text) | step |

Structural arcs (from `initial`, `final(slot)`, `E(slot)`) carry no guard and no effect: they are static, as
attributes are (memo §2 level 1). The checker rejects `[...]` or `/` on them. Steps are the only arcs that read `pc`
or the state.

Items need no separator: an item starts with `initial`, `final`, the binder, an exit name or `}`, and none of these can
continue an expression or an effect (the expression parser stops at a word that is not an operator, `opsemParse.ts:241`,
`260`). `;` is accepted and ignored, for one-line fragments.

### 2.3 Tiny in fragments, in full (worked; its desugaring measured in §3.3)

```
-- Tiny form 2 in fragments (P-2026-12-12-0036, proposal). Same metamodel: tiny2.ebnf.
control Stmt
start Program p

state Decl v .[value] : domain(v.type) init v.init.value
  where domain(BoolType) = bool ; domain(RangeType r) = r.lo .. r.hi

eval BinaryExpr = case op of "+": eval(left) + eval(right) ; "-": eval(left) - eval(right) ; "*": eval(left) * eval(right) ; "<": eval(left) < eval(right) ; "==": eval(left) = eval(right) ; "&&": eval(left) & eval(right) ; "||": eval(left) | eval(right)
eval UnaryExpr  = case op of "!": ! eval(operand) ; "-": - eval(operand)
eval VarRef = var.[value]               eval IntLit = value

fragment Program p {          -- a frame: Program is no position (R-OPS-22)
  initial -> p.body
  final(p.body) -> done
}

fragment Block k {
  k -> k.stmts
  final(k.stmts) -> final
}

fragment Assign a {
  a -> final / a.target.[value] := eval(a.value)
}

fragment While w {
  w -> test eval(w.cond) {
    true  -> w.body
    false -> final
  }
  final(w.body) -> w
}

fragment If i {
  i -> test eval(i.cond) {
    true  -> i.then
    false -> i.else
  }
  final(i.then) -> final
  final(i.else) -> final
}
```

Against `tiny2.opsem` (read, 21 lines): the three `attr` lines (`tiny2.opsem:8-10`) and the six rules
(`tiny2.opsem:16-21`) become five fragments; `state` and `eval` are unchanged; `entry` and `next` are gone (F2). The
fragments are written Block, Assign, While, If so that the generated rules get the numbers of today (§3.2).

## 3. Q2 Desugaring

### 3.1 The rules (proposal; ⟦T⟧ is the core expression of a target)

| Target `T` in fragment `C x` | ⟦T⟧ |
|---|---|
| `x` | `x` |
| `x.f`, single or list | `initial(x.f)` |
| `final` | `final(x)` |
| `done` | `done` |
| `E`, a raised exit | `E(x)` |
| `{ e }` | `e` |

| Construct | Core declarations generated |
|---|---|
| `fragment C x` on a position class, no `initial` item | nothing of its own; once per semantics `attr initial(K s) = s`, `K` the control class |
| `initial -> T` | `attr initial(C x) = ⟦T⟧` (overrides the default by the most specific class, `opsemCompile.ts:298-305`) |
| `x -> T [g] / E1, E2` | `rule C x: pc = x & g -> pc := ⟦T⟧, E1, E2`; no `& g` without a guard; no `pc :=` when `T` is `x` (a step that stays, as a hand-written rule without `pc :=`) |
| `x -> test e { true -> T1 / E1 ; false -> T2 / E2 }` | `rule C x: pc = x & e -> pc := ⟦T1⟧, E1` then `rule C x: pc = x & !e -> pc := ⟦T2⟧, E2` |
| `final(x.f) -> T`, `f` single | the arm `C x: ⟦T⟧` of `attr final(K s) = case s.owner of ...` |
| `final(x.f) -> T`, `f` a list | the arm `C x: ⟦T⟧` of `attr final(block K b) = case b.owner of ...`, and the arm `C x: (case s.following of K t: initial(t) ; else: final(x.f))` of `final(K s)` (§4) |
| any list slot | once: `attr initial(block K b) = case b.first of K t: initial(t) ; else: final(b)` |
| `E(x.f) -> T`, a catch | the arm `C x: ⟦T⟧` of `attr E(K s) = case s.owner of ...` (§5) |
| no catch of `E` on a slot of `C` | the pass-through arm `C x: E(x)` of the same equation (§5) |
| `start C p` | `start C p = initial(p)`; the frame's `initial -> T` gives `attr initial(C p) = ⟦T⟧` |

Order and places. Rules are emitted in text order, fragment by fragment, item by item, `true` before `false`; a
hand-written rule keeps its place among them, so the numbering stays «text order» (`opsemParse.ts:188`). The arms of a
generated `case s.owner` are sorted most specific owner first, then text order, because `case` takes the first arm the
subject conforms to (`opsemCompile.ts:473`, memo §4). Every generated declaration carries the `at` of the item it comes
from, so the checker's and the compiler's diagnostics land on the fragment text, not on text that does not exist.

`final(child)` in the core is therefore what the prompt guessed: **one generated attribute `final` on the control class,
with one `case s.owner` arm per owning fragment** (and one `final(block K b)` for lists). It needs no core change on
Tiny (measured, §3.3). It is not enough in general, in two cases:

1. **An owner that wires two single slots of control type differently** (a `for (init; cond; step) body`: the final of
   `step` goes to the test, the final of `body` to `step`). `case s.owner` dispatches on the owner's class, not on the
   slot the child sits in, and the expression language has no conditional (`OpsemExpr`, `opsemTypes.ts:37-53`: `case`
   on a class or a string literal, and `??`). Tiny's `If` wires `then` and `else` the same way, so it escapes.
2. **A hand-written owner of fragment-style children** (below): it must add an arm to an equation it does not write;
   two `attr final(Stmt s)` equations are a `duplicate-equation` error (`opsemCheck.ts:188`).

Two cures, both additive to the core:

- **(a) Owner equations.** An attribute equation keyed by the owner and the slot, as an inherited attribute of an
  attribute grammar is defined by the parent: `attr final(For f . step) = f` (the final of whatever sits in `f.step`).
  `call` on an object looks first for an owner equation matching its place (`opsemModel.ts:10-15` already gives owner
  and feature), most specific owner class, then for the usual equations by the object's class. The fragment wiring
  desugars to one owner equation per item, with no generated `case`; a hand-written owner writes the same form by hand.
  Cost (worked): `opsemTypes.ts` one optional `slot?` on the `attr` declaration (rule 11: an optional property),
  `opsemParse.ts` the parameter form, `opsemCheck.ts` the feature exists and is a control-typed containment, one style
  per name, `opsemCompile.ts` about 20 lines in `call`, `opsemFragments.ts` the same lookup on a sub end, which it
  already resolves by owner and feature (`opsemFragments.ts:298-319`).
- **(b) A navigation primitive `.slot`**, the name of the containment feature an object sits in, as a string, so the
  owner arm reads `For f: case s.slot of "step": f ; "body": initial(f.step)`. String arms exist
  (`opsemCompile.ts:477-480`). Cost: one name in `OPSEM_PRIMITIVES` (`opsemTypes.ts:107`, the shadowing warning comes
  free, `opsemCheck.ts:227-233`), three lines in `feature` (`opsemCompile.ts:350-361`). It does not solve case 2.

Recommended: (a), owner equations, because it solves both cases and is what a fragment's wiring means. Tiny does not
need it, so the first slices can go without (§9).

### 3.2 Mixed styles (proposal)

- **A hand-written class inside a fragment-style owner.** It writes its rules with `pc := final(x)` for «I am done» and
  `pc := E(x)` for a named exit; `final` and `E` are wired by the owner's fragment. Its initial is the default
  `initial(K s) = s`, or it writes `attr initial(C x) = ...`. It writes no `next`.
- **A fragment-style class inside a hand-written owner.** The owner enters the child with `initial(d.f)` and wires its
  final: with (a), `attr final(D d . f) = ...`; without (a), it cannot (case 2 above), and the checker must say so.
- **Check, on the language** (worked): every control-typed containment of a class that has a fragment, or that owns a
  fragment-style child, has a wiring of its final; a class has a fragment or rules, never both (F1); `initial` and
  `final` are not written by hand for a class that has a fragment.

### 3.3 Tiny in fragments compiles to the same `OlProgram` (measured)

A scratch test (`frontend/src/model/opsem/__tests__/_tmp_fragform.test.ts`, deleted before this commit; a copy of its
text is not kept in the repo) built by hand the core text that §3.1 generates from §2.3, in two variants, and compiled
it beside `tiny2.opsem` on three models. The core text, variant D2:

```
control Stmt
start Program p = initial(p.body)
state ... ; eval ... (as tiny2.opsem:5-6, 12-14)
attr initial(Stmt s) = s
attr initial(block Stmt b) = case b.first of Stmt t: initial(t) ; else: final(b)
attr final(block Stmt b)   = case b.owner of Program: done ; Block k: final(k)
attr final(Stmt s) = case s.owner of Program p: (case s.following of Stmt t: initial(t) ; else: final(p.body)) ; Block k: (case s.following of Stmt t: initial(t) ; else: final(k.stmts)) ; While w: w ; If i: final(i)
rule Block k:  pc = k                  -> pc := initial(k.stmts)
rule Assign a: pc = a                  -> pc := final(a), a.target.[value] := eval(a.value)
rule While w:  pc = w &  eval(w.cond)  -> pc := initial(w.body)
rule While w:  pc = w & !eval(w.cond)  -> pc := final(w)
rule If i:     pc = i &  eval(i.cond)  -> pc := initial(i.then)
rule If i:     pc = i & !eval(i.cond)  -> pc := initial(i.else)
```

Variant D1 replaces `attr initial(Stmt s) = s` with one equation per fragment (`initial(Block k) = k`, ... four lines).
The test compared `JSON.stringify` of the two `OlProgram`s with the objects' `comments` removed (they carry the line
of the rule, `opsemCompile.ts:621`), the trace's positions, and the operation names in order.

Command: `node scripts/run-quiet.mjs fragform4 -- npx vitest run src/model/opsem/__tests__/_tmp_fragform.test.ts`
from `frontend/`, exit 0, 9 tests passed (log `.agent-logs/fragform4-20261212-003923.log`).

| Model | Positions | Operations | Program equal (D1, D2) | Diagnostics tiny2 / desugared |
|---|---|---|---|---|
| `gcd2.tiny` | 7 | 8 | yes, yes | 0 / 0 |
| `gcd2_free.tiny` | 7 | 8 | yes, yes | 0 / 0 |
| inline (empty block, block of three, while in an if) | 10 | 11 | yes, yes | 0 / 0 |

So positions, operation names, guards and writes are identical. Three side findings, measured in the same run:

1. **The Model view would draw `initial` as a dashed self-loop on every position** (`initial s_t10->s_t10`, ...),
   because `statics` keeps every non-block attribute whose value is a position (`opsemCompile.ts:672-692`, R-OPS-14).
   `final` gives exactly today's `next` edges (gcd2: `w→done`, `i→w`, `b1→w`, `a1→w`, `b2→w`, `a2→w`). With F4 the
   views must skip `initial`, or draw it as the dot of F8.
2. **The derived Fragments view of the desugared text has ghosts** where today's has none. In D1, `initial(w.body)`
   is a ghost because each statement class has its own `initial` equation and the evaluator demands one pick for every
   concrete class (`opsemFragments.ts:233-238`); D2 removes those. In both, the list arms written as
   `case b.first of Stmt t: ...` are ghosts, since the evaluator follows `b.first ?? e` (`opsemFragments.ts:255-267`)
   and not a `case` on a place. This does not matter once the view reads the fragments from the text (§9), but it is
   why the desugarer emits the default initial once (D2) and why the cross-check of R-OPS-13 must run on the
   composition of the fragments as written, not on a re-derivation of the generated core.
3. **`initial(null)` is an error, not `null`** (`opsemCompile.ts:408-414`: no equation for a `null` argument), so the
   list wiring cannot be the shorter `initial(s.following) ?? final(k)`. The `case ... of K t: ... ; else: ...` form
   is what works today: `case` on `null` falls to `else` (`opsemCompile.ts:470-481`).

## 4. Q3 Lists

(pending)

## 5. Q4 Named exits

(pending)

## 6. Q5 The evaluation node

(pending)

## 7. Q6 Editing as text patches

(pending)

## 8. Q7 Sharing

(pending)

## 9. Q8 Code

(pending)

## 10. Q9 Risks and questions for Alfonso

(pending)
