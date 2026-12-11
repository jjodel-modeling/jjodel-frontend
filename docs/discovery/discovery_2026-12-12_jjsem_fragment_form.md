# Discovery: the fragment form of JjSem and its editing

Prompt: P-2026-12-12-0036 (chat C-2026-12-10-2336). Lane: full, Phase 1, read-only. Front: object-layer.
Depends on P-2026-12-10-2351 (Fragments view, `d2f90c385`). Base: `5960d2283`.

Evidence tags: **read** (seen in the code or a document, cited `file:line`), **measured** (run, with the command),
**worked** (derived by hand on paper, not run).

## 0. Answer in brief

The fragment form is buildable as pure sugar over today's core, and on Tiny it costs nothing in the core: Tiny
written in five fragments (§2.3) desugars to `attr`/`rule` text that compiles to the same `OlProgram` as
`tiny2.opsem` (same 7 positions and 8 operations on gcd2, same names, guards and writes, on three models, measured
§3.3). The general case needs one additive core extension, owner equations, for owners that wire two slots differently
and for hand-written owners of fragment-style children (§3.1).

- **Q1 Syntax** (proposal, §2): `fragment C x [raises E] { items }`, items `source -> target [guard] / effects`,
  sources `initial`, the binder, `final(x.f)`, `E(x.f)`; targets the binder, a slot, `final`, `done`, an exit,
  `{ expr }`; the test node `x -> test e { true -> T ; false -> T }`. Five new keywords, three punctuation marks.
- **Q2 Desugaring** (§3, measured): steps become rules in text order, wirings become `case s.owner` arms of one
  generated `final` (and `E`) attribute on the control class, lists one `initial(block)`/`final(block)` pair.
- **Q3 Lists** (§4): sequential flow is implicit, an empty list passes through (measured); only `final(each x.f)`
  is written, for non-sequential lists. Writing it out needs three new words for no extra meaning.
- **Q4 Named exits** (§5): `raises`, catches, implicit pass-through, all static attributes (desugared text measured);
  a language warning on the containment graph, a program error per instance with its own message. `finally` needs a
  pending-exit state and writing catches: out of v1. The composition of `opsemFragments.ts` already resolves exits by
  owner (`:537-545`).
- **Q5 Evaluation node** (§6): B qualifies when the test does not read `pc` and is boolean, checks the code has; A
  needs several control classes and costs on gcd2 9 pc values instead of 7, 14 steps instead of 9, a configuration
  bound 18432 instead of 3584 (worked). The pill previews its value in a run; `pc` stays on the position.
- **Q6 Editing** (§7): eleven operations, each one replacement on spans the parser must add (fragment, item, source,
  target, guard, effects); applied with Monaco `executeEdits` for undo; comments survive. Layout automatic in v1.
- **Q7 Sharing** (§8): fragments on abstract classes, inherited item by item keyed by source; structural items stay
  on the abstract class (equations, most specific), steps are emitted on the concrete classes (rules apply to all).
- **Q8 Code** (§9): a new `opsemDesugar.ts` between parse and check; nine slices, S2 (the equality test) as the gate.
  Critical zone: none.
- **Q9** (§10): twelve questions, each with a recommendation.

Premises, against the code:

| Premise | Verdict |
|---|---|
| F1 sugar, one style per class | holds; a hand-written owner of fragment-style children cannot wire their final without owner equations (§3.1 case 2) |
| F2 anonymous initial and final | holds; the owner wires the final with `case s.owner`, which fails for two slots wired differently (§3.1 case 1) |
| F3 named exits, static | holds, measured on Tiny+Break+Continue; today's uncaught message is generic (§5.3) |
| F4 `initial`/`final` reserved | holds; the Model view draws `initial` as a self-loop on every position until it skips it (§3.3 finding 1) |
| F5 computed target | holds, `{ expr }` |
| F6 slots from the metamodel | holds, with two refinements: mixed lists (§4.4), shallow A (§6.2) |
| F7 B by default | holds; the code checks both conditions B needs (§6.1) |
| F8 UML notation | holds; the B pill must not be a diamond (§10 question 4) |
| F9 text is the source | holds; needs spans the parser lacks today and renumbers rules on insert (§7) |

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

### 4.1 Implicit sequencing (proposal; measured on the inline model)

Yes: a many-valued containment of control type (F6) is sequential by default, and the fragment writes only where the
list is entered and where its end goes. The three implicit wirings are the ones §3.1 already generates:

| Implicit wiring | Core it generates | Status |
|---|---|---|
| the list's initial is its first element's initial | `attr initial(block K b) = case b.first of K t: initial(t) ; else: final(b)` | measured, §3.3 |
| an element's final is the next element's initial | the arm `C x: (case s.following of K t: initial(t) ; else: final(x.f))` of `final(K s)` | measured, §3.3 |
| the last element's final is the list's final | the `else` of the same arm | measured, §3.3 |
| an empty list passes through: its initial is its final | the `else` of `initial(block K b)` | measured: the inline model has an empty block, 10 positions, equal programs |

`Block` and the `Program` frame then read (§2.3):

```
fragment Block k   { k -> k.stmts          final(k.stmts) -> final }
fragment Program p { initial -> p.body     final(p.body) -> done }
```

### 4.2 Writing it out instead (worked)

Written out, the flow inside a list is not one arc per element, because a fragment is per class and the elements are
per instance: there is no `k.stmts[1]` in the language, and `opsemFragments.ts` already treats a list as a single
place with `first` and `following` (`opsemFragments.ts:530-536`). So «writing it out» means a quantified item, which
would have to be invented and written the same way in every list-owning fragment:

```
fragment Block k {
  k -> k.stmts
  final(each k.stmts) -> following(k.stmts)   -- every element to the next, the last one to ...
  final(last k.stmts) -> final                -- ... the list's end
  empty(k.stmts) -> final                     -- and the empty list
}
```

Four items per list instead of two, three of them identical in every sequential language, and three new words (`each`,
`last`, `empty`) for no extra meaning. `Program` would need the same four. The implicit form is shorter and has no
case it cannot say that the explicit one can, except a non-sequential list.

### 4.3 Deviations (proposal)

The only deviation a v1 needs is a list whose elements do not flow into each other: the arms of a `switch` without
fall-through, the alternatives of a nondeterministic choice. It is written with one keyword on the wiring item:

```
fragment Switch s {
  s -> test ... { ... }                        -- the entry into an arm, computed
  final(each s.arms) -> final                  -- every arm leaves the switch; no element-to-element flow
}
```

Desugaring: `final(each x.f) -> T` emits the arm `C x: ⟦T⟧` of `final(K s)` instead of the `case s.following` arm,
and no `final(block ...)` arm. It is the only extra word, and Tiny does not use it (worked).

### 4.4 A caveat on mixed lists (worked)

`case s.following of K t: ... ; else: ...` takes `else` when the next element is not of the control class `K`. In a
list that mixes control and non-control elements (declarations and statements in one block, as in C), a statement
followed by a declaration would leave the list early. Tiny keeps them apart (`tiny2.ebnf:2`, read: `Program` has its
declarations and its body as two features), so it does not arise. The fix, when a language needs it, is a primitive
«next control element» or the rule F6 tightened: a list is a slot only when its feature is typed by the control class
or a subclass, which excludes mixed lists by construction. Recommended in §10.

## 5. Q4 Named exits

### 5.1 Tiny with `break` and `continue`, on paper (worked; the desugared core measured)

Grammar lines added to `tiny2.ebnf` (paper):

```ebnf
Break     ::= "break" ; (* extends Stmt *)
Continue  ::= "continue" ; (* extends Stmt *)
Stmt_     ::= While | If | Assign | Block | Break | Continue ;
```

Fragments added or changed against §2.3:

```
fragment Break b raises break {
  b -> break                       -- a step: pc leaves b through the exit 'break'
}

fragment Continue c raises continue {
  c -> continue
}

fragment While w {
  w -> test eval(w.cond) {
    true  -> w.body
    false -> final
  }
  final(w.body)    -> w
  break(w.body)    -> final        -- catch: a break inside the body leaves the loop
  continue(w.body) -> w            -- catch: a continue goes back to the test
}
```

`Program`, `Block`, `Assign`, `If` are unchanged: they do not catch, so they let both exits pass.

### 5.2 Declaration, catch, propagation (proposal)

- **Declaration.** `raises E` on the fragment that starts the exit; the step `x -> E` targets it. An exit name is
  declared once per semantics by being raised; a catch of a name nobody raises is an error (worked).
- **Catch.** `E(x.f) -> T`, a structural arc: no guard, no effect (§2.2).
- **Propagation.** A fragment that has a control slot and no catch of `E` on it passes `E` up: the owner's exit `E` is
  its own exit `E`. Nothing is written for it.

Desugaring of §5.1 (worked; the same text was compiled in the scratch run, §3.3 evidence):

```
rule Break b:    pc = b -> pc := break(b)
rule Continue c: pc = c -> pc := continue(c)
attr break(Stmt s)    = case s.owner of While w: final(w) ; Block k: break(k) ; If i: break(i)
attr continue(Stmt s) = case s.owner of While w: w        ; Block k: continue(k) ; If i: continue(i)
```

The resolution is static and per instance: `break(b)` is an attribute, evaluated at compile time on `b`, walking the
owners one arm at a time until a `While` catches it. Measured in the scratch run on a Tiny+Break+Continue model: the
break inside an `if` inside the block of a while resolves, through `If` and `Block`, to `done` by `final(w)` (the while is the last statement of the program);
the continue, placed the same way, resolves to the `While` position.

### 5.3 The two checks (proposal; the program case measured)

- **On the language, a warning.** Over the containment graph of classes (a class `D` may sit in `C.f` when `f` is typed
  by a superclass of `D`), for each raised exit `E`, walk upward from the raising class through classes that pass `E`;
  if the walk reaches the frame class (the `start` class) or a class nobody contains, warn: «`break` can escape from
  `Break` through `Block`, `If`, `Program`». Tiny with §5.1 gets this warning, rightly: `program { break }` is a
  well-formed Tiny program.
- **On a program, an error.** Per instance of a raising class whose walk of the owners ends without a catch. Today it
  shows up only as the generic diagnostic of the generated equation: measured, `no-equation` «'case' has no arm for
  Program and no else», at the generated line. The desugarer must report it on the `raises` item and the instance:
  «uncaught `break` from b3 (line 4 of the model): no enclosing fragment catches it». Two ways: map the diagnostic of
  the generated equation by its `at` (it already carries the fragment item, §3.1), or run the owner walk itself in the
  desugarer's model pass before compiling. Recommended: the second, because the message names the exit and the
  instance, not the `case`.

### 5.4 `finally` (worked; out of v1)

`try S finally F` changes a catch from a place into a piece of state. Whatever leaves `S` (normally, by `break`, by
`continue`, by a `return` with a value) must run `F` first and then carry on to where it was going, and that
destination is no longer a function of the instance alone: the same `F` ends in different places depending on why it
was entered. So it needs:

1. a state variable per `Try` instance holding the pending exit (`state Try t .[pending] : ...` over a domain of exit
   names, which JjSem has no literal type for today, so an integer encoding);
2. catches that write: `break(t.body) -> t.fin / t.[pending] := 1`, which breaks the rule that structural arcs carry no
   effect (§2.2), so each such catch becomes a step through an extra position;
3. a dispatch after `F`: `final(t.fin)` goes to a position on the `Try` whose guarded rules read `pending` and go on
   to `final(t)`, `break(t)` or `continue(t)`;
4. one more boolean or small-range variable per `Try` instance in the configuration space.

Each of these is a change to the split between static wiring and dynamic steps that the rest of the form rests on;
none is needed by Tiny or by any fixture. Out of a first version.

### 5.5 Where it meets `opsemFragments.ts` (read)

The composition walks owners already: an `exit` end of a fragment is resolved by finding the owner's place for the
object and following the owner's link of the same `attr` from that key (`opsemFragments.ts:537-545`). A named exit is
one more such attribute: `break(b)` is resolved by the owner's link `break` from `b`'s place, recursively, and a
pass-through is a link whose target is the owner's own `exit` end of the same name. The chase is unchanged; the
fragments read from the text (§9 slice S3) carry `break` links next to `final` links. The uncaught case is already a
`ComposeError` there («no break link from ... in the fragment of Program», `opsemFragments.ts:543`), which is the per
program check of §5.3 in the view.

## 6. Q5 The evaluation node

### 6.1 What qualifies for B (read, then proposal)

Every core expression is effect-free: the expression language has no assignment, and writes exist only as the effects
of a rule (`opsemParse.ts:214-225`, read). So «pure» does not need a new analysis; it means three things the code
already checks or can check:

1. **Legal in a guard.** The test becomes the conjunct `& e` and `& !e` of two rule guards (§3.1), so it may read what
   a guard reads: features, attributes, `eval`, state. Nothing else is needed.
2. **Does not read `pc`.** The generated guard already says `pc = x`; a test that reads `pc` is either redundant or
   contradicts it. The checker has the predicate: `readsPc` (`opsemCheck.ts:31-40`, read), used today the other way
   round, to warn on a guard that never reads `pc` (`opsemCheck.ts:202`). The desugarer reports a test with
   `readsPc(e)` as an error on the `test` item.
3. **Boolean.** The compiler decides it on the instantiated residue with `isBooleanDyn` (`opsemCompile.ts:730-738`,
   read): a literal, a boolean variable, `!`, or a comparison or connective. A test that instantiates to an integer is
   an error on the `test` item, with the instance.

A test is complementary by construction (`e` and `!e`), so a B node never adds a nondeterminism warning of its own
(`opsemCompile.ts:741`, the pairwise check) and never deadlocks at its position (worked).

### 6.2 How a language opts into A (read, then proposal)

Today a semantics has exactly one control class: the compiler takes `of('control')[0].cls` (`opsemCompile.ts:270`,
read). A needs the condition to be a position, so the language must make its class a control class too. Proposal:
`control Stmt, Expr` (a list), or a common superclass in the metamodel named once. Two consequences, both worked:

- **Depth.** With `Expr` a control class, F6 makes `BinaryExpr.left` and `.right` slots, and every subexpression a
  position (deep A, an interpreter of expressions as steps). The shallow A of the mockup (only `w.cond` is a position)
  needs a fragment on `Expr` that wires none of its slots and a rule that an unwired control-typed containment of a
  fragment is data, not a slot. That is a refinement of F6, recommended in §10 only if A is ever wanted.
- **The value.** A writes the condition's value into state that `w` then reads: `state Expr e .[val] : bool` and
  `fragment Expr e { e -> final / e.[val] := eval(e) }`, `fragment While w { initial -> w.cond ; final(w.cond) -> w ;
  w -> test w.cond.[val] { true -> w.body ; false -> final } ; final(w.body) -> w.cond }`. A `state` declaration
  allocates its variable on every instance of its class, as `state Decl v` does on every `Decl` (read, `tiny2.opsem`),
  so `state Expr` would put a variable on all 15 `Expr` instances of gcd2 (worked, counted on `gcd2.tiny:2-9`: two initial literals, four in the test of the while, three in each of the other three expressions), not on
  the two conditions, unless the compiler drops variables that no rule writes or the state is declared on a subclass
  `Cond`. Whether it does is not measured here; the table below counts only the two condition variables.

### 6.3 What A costs on gcd2 (worked)

`gcd2.tiny` (read, 10 lines): `a = 12`, `b = 8`, `while (!(a == b)) do if (b < a) then { set a := a - b } else
{ set b := b - a }`. Positions in B: `w`, `i`, `b1`, `a1`, `b2`, `a2`, plus `done` (7 pc values, as measured in §3.3).

| | B (today, and the default) | A shallow |
|---|---|---|
| pc values | 7 | 9 (`w.cond`, `i.cond` added) |
| state variables | `a` 0..15, `b` 0..15, `even` bool | the same, plus two bools for the conditions |
| steps per iteration | 4: `w`, `i`, `b1`, `a1` (or `b2`, `a2`) | 6: `w.cond`, `w`, `i.cond`, `i`, `b1`, `a1` |
| steps to `done` from (12, 8) | 4 + 4 + 1 = 9 | 6 + 6 + 2 = 14 |
| configuration bound | 7 × 16 × 16 × 2 = 3584 | 9 × 16 × 16 × 2 × 2 × 2 = 18432 |

The run is two iterations: (12, 8) to (4, 8) by the `then` branch, to (4, 4) by the `else` branch, then the test is
false. A multiplies the bound by about 5 on gcd2 (the two booleans and two positions) and the trace by 14/9; with deep
A it is worse by one position per subexpression. Tiny stays in B (F7).

### 6.4 How the views show a B node (proposal)

- **Fragments view.** A pill attached to the position by a thin line (F7), holding the source text of the test,
  `eval(w.cond)`, with two outgoing arcs labelled `true` and `false`. It has no initial or final of its own and no
  incoming arc, so it cannot be read as a position.
- **Model view.** The same pill on the instance position, holding the instantiated residue (`!(a = b)` over the M1
  variables, as the guards of today's edges are shown), with the two edges leaving from it. Today each rule instance
  is one edge; to group the two edges of a test under one pill the view needs to know they come from the same item.
  The desugarer keeps a map from generated rule number to its origin (fragment, item, branch); the op trace already
  maps each OL operation to its rule number (`opsemCompile.ts:607`, `opTrace`, read), so no change to `OlProgram` is
  needed.
- **Run.** `pc` never rests on the pill: it is on `w`. The pill previews the value of the test on the current state
  with `opsemDynEval` (`opsemCompile.ts:184`, read) and highlights the arm that the next step takes; after the step, `pc`
  is on that arm's target. No new state, no new step.

## 7. Q6 Editing as text patches

### 7.1 What the parser keeps today (read)

Offsets exist: `OpsemSpan` is `{ start, end }`, 0-based, `end` exclusive (`opsemTypes.ts:16-20`, R-OPS-20). Only rules
carry it: `span` from `rule` to the last effect and `guardSpan` (`opsemTypes.ts:94-99`, `opsemParse.ts:187-188`).
Expressions carry a start `at` only, and a binary expression's `at` is its operator (log inbox, object-layer, entry of
P-2026-12-10-2045 notes, line 199). `attr` declarations carry no span: open ticket «Spans on attr declarations»
(`docs/log-inbox/object-layer.md:246-247`, read).

### 7.2 The edit operations and their patches (proposal)

Every edit of the card is one replacement `{ start, end, text }` on the semantics text, computed from spans of the
fragment form. The form is the source (F9); the generated core is never edited, never shown as text, and has no spans
of its own beyond the `at` of the item it came from.

| Edit on the card | Text patch | Spans it needs |
|---|---|---|
| add an arc from a step source | insert `\n  x -> T` before the fragment's `}`, indented as the previous item | fragment `close` (the `}`), previous item's start column |
| add a wiring arc (`final(x.f) -> T`) | the same insertion | the same |
| retarget an arc | replace the target's text with the new target's text | item `target` |
| delete an arc | delete the item's span through the end of its line when the line holds nothing else, else the item's span only | item `span`, line bounds from the text |
| edit a guard | replace `[ ... ]`'s inside; add `[g]` after the target when there is none; delete `[ ... ]` with its leading space | item `guard` (the brackets), item `target` end |
| edit an effect list | replace `/ ...` to the item's end; add ` / e` after the guard or target; delete it | item `effects` |
| turn a step into a test | replace the item's target-guard tail with `test e { true -> T1 ; false -> T2 }` | item `target` start, item `span` end |
| edit a test or a branch | the same as guard and target, on the `test` expression and the branch spans | `test`, each branch's `target`, `effects` |
| add a catch | insert `E(x.f) -> T` as an item; add `raises E` to the raising fragment's head if absent | fragment `close`; fragment `head` end (after the binder or the last `raises` name) |
| add a computed target | replace a target with `{ expr }`, the expression typed in an inline box | item `target` |
| add a fragment for a class | append `fragment C x {\n}` after the last fragment | last fragment `span` |

Spans the parser must keep, all optional and additive like R-OPS-20 (rule 11): on a fragment, `span`, `head` and
`close`; on an item, `span`, `source`, `target`, `guard`, `effects`; on a test, `test` and each branch's `span`,
`target`, `effects`. Expression ends are not needed: every patch replaces a whole delimited part (a target up to `[`,
`/` or the line end, a guard between brackets, effects to the item end), and the item `span` ends at the last token,
as the rule `span` does with `tokenEnd` (`opsemParse.ts:187`). The `attr` span ticket is independent of the form: the
core `attr` declarations a hand-written semantics keeps still need it for the hover of R-OPS-24, and a fragment-style
semantics does not, because the card points to its items, not to generated equations.

### 7.3 What survives (worked)

- **Comments and layout.** A patch replaces only the span of the part it edits; everything outside it, comments
  included, is untouched. The lexer skips `--` comments (`opsemParse.ts:43`, read), so the parser cannot attach them, but no patch needs to: a comment
  on the line of a deleted arc is lost with the line only when the delete rule above removes the whole line, and the
  rule removes the whole line only when the item fills it, comment excluded. The safe form: delete the line only when,
  after the item, the rest of the line is whitespace.
- **Order.** Insertions go at the end of the fragment, never sorted. One consequence: rule numbers are text order
  (`opsemParse.ts:188`) and appear in OL operation names (`r<k>_<id>`, `opsemCompile.ts:86`), so inserting a step in
  an earlier fragment renumbers every later rule. Nothing persists op names today (the trace is recomputed each run),
  but a saved run or a property naming an operation would break. Question in §10.
- **Undo.** The patch is applied through Monaco's `executeEdits` on the editor of `SemanticsEditor`
  (`TextualTab.tsx:3216-3228`, `onMount`, read), so it joins the editor's undo stack and the `onChange` that keeps the
  draft (`TextualTab.tsx:3118`, `3284`, read) runs as for typing. No second source of truth.
- **Invalid intermediate states.** A patch is built from the last parse that succeeded; when the text does not parse,
  the card is read-only and says why (worked).

### 7.4 Where node positions live (proposal)

| Option | Cost | Survives text edits |
|---|---|---|
| automatic layout only (dagre, already used by `OpsemGraphView.tsx`, read by grep) | none | yes, trivially; the drawing moves when the text changes |
| in the text as annotations (`@at(120, 40)` on an item) | grammar for annotations, a patch on every drag, noise in a text people write by hand | yes |
| beside the text: a map node key to position, in the same metamodel annotation that holds the semantics text (R-OPS-10) | one more JSON field, keyed by the node keys the fragments view already computes (`opsemFragKey`, `opsemFragments.ts:43`) | a key that disappears drops its position; a renamed binder drops all positions of its fragment |

Recommended: automatic layout only in v1. A fragment has a handful of nodes; positions are worth storing when cards
grow, and then beside the text, never in it, because F9 makes the text the source and a drag is not an edit of the
semantics.

## 8. Q7 Sharing

### 8.1 The two lookups of the core (read)

- **Equations go to the most specific class**: `call` picks the equation whose parameter class is the most specific
  superclass of the argument's class (`opsemCompile.ts:298-305`).
- **Rules go to every conforming instance**: the compiler instantiates each rule on every object whose class conforms
  to the rule's class (`opsemCompile.ts:610-612`, `m.isA(this.cls(id), r.cls)`). A rule on an abstract class and a
  rule on its subclass both fire on an instance of the subclass.

### 8.2 Fragments on abstract classes, inherited by source (proposal)

A fragment may sit on an abstract class, over the features the class declares. A subclass inherits its superclass's
fragment **item by item, keyed by the item's source**: `initial`, the binder (all the steps from it, the test included,
as one group), each `final(x.f)`, each `E(x.f)`. A subclass fragment that writes a source replaces the inherited items
with that source; the others it inherits, with the binder renamed. A subclass with no fragment of its own inherits all
of it. A class that is neither has hand-written rules (F1).

Worked, on a language with `while` and `do ... while`, both under an abstract `Loop` that owns `body`:

```
fragment Loop l {                         -- the wiring every loop shares
  final(l.body)    -> l
  break(l.body)    -> final
  continue(l.body) -> l
}

fragment While w {                        -- inherits the three items of Loop
  w -> test eval(w.cond) { true -> w.body ; false -> final }
}

fragment DoWhile d {                      -- inherits them too; enters by the body
  initial -> d.body
  d -> test eval(d.cond) { true -> d.body ; false -> final }
}
```

### 8.3 Desugaring against the two lookups (worked)

- **Structural items** (`initial`, `final(x.f)`, `E(x.f)`) desugar to equations or `case s.owner` arms, so they can
  stay on the abstract class: one arm `Loop l: l` in `final(Stmt s)`, one `Loop l: final(l)` in `break(Stmt s)`, and
  an override arm of a subclass is sorted before it (most specific owner first, §3.1), which is exactly the
  equations' lookup. Nothing is copied.
- **Steps** must not stay on the abstract class: a `rule Loop l` would fire on every loop, next to the subclass's own
  rules, and the two would be a nondeterminism warning at best and a wrong program at worst. The desugarer emits the
  steps on each **concrete** class that inherits them, with the binder of that class, as if written there; a concrete
  class that writes its own binder group gets only its own. Order: the generated rules of an inherited group go in
  the place of the concrete class's fragment, or after the abstract fragment for a class with none (text order of
  §3.1).
- **Checks.** A concrete control class with no step group, inherited or written, is a class whose instances `pc`
  reaches and leaves never: an error «`DoWhile` has no step» (worked). An abstract fragment that names a feature
  only some subclasses have cannot happen, since features are inherited downward.

Tiny is unaffected: `Stmt` owns no slot, and every fragment is on a concrete class (`tiny2.ebnf:6-9`, read).

The alternative, whole replacement (a subclass fragment replaces the superclass fragment entirely), is simpler and
cannot share a loop's catches between `While` and `DoWhile` without writing them twice. The stricter alternative, an
error when a class with a fragment has a subclass with another, forbids the `Loop` example above. Recommended:
inheritance by source; question in §10.

## 9. Q8 Code

### 9.1 Where the form enters (read)

The text is parsed in four places: `lintOpsem` (`opsemCompile.ts:128-132`), `compileOpsem` on a string
(`opsemCompile.ts:244-248`), and twice in `OpsemGraphView.tsx` (`:241` for the Model view, `:635` for the Fragments
view); `textDebug.ts:27` reads only the `control` declaration. Every consumer downstream of the parse takes an
`OpsemSpec` (`opsemFragments(spec, mm, text)`, `opsemFragments.ts:373`; `opsemGraph(result, spec, text)`,
`opsemGraph.ts:105`). So the desugarer is one function `desugarOpsem(spec, mm) -> { spec, origin, diagnostics }`
called right after the parse; the checker and the compiler see only the core, as F1 asks.

### 9.2 Module by module (proposal)

| Module | Reused | Changes |
|---|---|---|
| `opsemTypes.ts` | every type of the core | additive (rule 11): an `OpsemDecl` kind `fragment` with items, the `start C p` short form, optional spans of §7.2; `OPSEM_KEYWORDS` (`:109`) gains `fragment raises test initial final` |
| `opsemParse.ts` | lexer, expression parser, recovery at a head | `{ } /` in the punctuation (`:21`), the `fragment` head in the heads (`:24`), the item parser, spans; `initial` and `final` callable like `eval` (`:293`) |
| new `opsemDesugar.ts` | none | §3.1, §4, §5, §8 as one pass: slots from the metamodel (F6), rules in text order, arms most specific first, the default initial once, the exit walk and its checks, the origin map |
| `opsemCheck.ts` | all of it, on the core | the checks of the form live in the desugarer (they need the metamodel's containment); the checker gets one: `initial` and `final` not written by hand for a class that has a fragment (F1) |
| `opsemCompile.ts` | all of it | `lintOpsem` and `compileOpsem` call the desugarer; with owner equations (§3.1 (a)), about 20 lines in `call` |
| `opsemFragments.ts` | the composition and the chase (`resolve`, `:519-548`) | reads the fragments from the form instead of deriving them from equations, when the text has a `fragment`; keeps derivation for a hand-written semantics; the cross-check of R-OPS-13 compares the composition of the written fragments with the compiled program |
| `opsemGraph.ts` | all | skips the attribute `initial` among the statics (§3.3 finding 1); groups the two rules of a `test` by the origin map |
| `OpsemGraphView.tsx` | both views, dagre | the initial dot and the final bull's eye (F8), the pill of B (§6.4), then the editing affordances |
| `TextualTab.tsx` (`SemanticsEditor`) | the editor, its undo and draft | applies a patch with `executeEdits` (§7.3) |
| `opsemMonaco.ts` | the Monarch | none of its own: it takes `OPSEM_KEYWORDS` (`opsemMonaco.ts:13`), so the new keywords color themselves; `{ } /` in its brackets and operators |

`opsemModel.ts`, `opsemProps.ts`, `opsemSmv.ts` and the OL back end do not change: they see the core.

### 9.3 Slices, in order (proposal)

| Slice | Files (fewer than ten) | Closes with |
|---|---|---|
| S1 parse the form | `opsemTypes.ts`, `opsemParse.ts`, `opsemParse.test.ts` | tests: §2.3 parses to the expected declarations with spans; errors on a guard on a structural arc; the old fixtures parse unchanged |
| S2 desugar Tiny | new `opsemDesugar.ts`, `opsemCompile.ts`, new fixture `tiny2/tiny2.frag.opsem`, new `opsemDesugar.test.ts` | the scratch test of §3.3 made permanent: same `OlProgram` as `tiny2.opsem` on gcd2, gcd2_free and the inline model; the `tiny2.oracle.test.ts` run on the fragment text too |
| S3 the Fragments view reads the form | `opsemFragments.ts`, `opsemFragments.test.ts` | the fragments of §2.3 read as written, no ghost; the cross-check against the compiled program passes on Tiny |
| S4 the views draw the form | `opsemGraph.ts`, `opsemGraph.test.ts`, `OpsemGraphView.tsx`, its `.scss` | `initial` is not a static edge; the two rules of a test share an origin; visual smoke on gcd2 (dot, bull's eye, pill) |
| S5 named exits | `opsemDesugar.ts`, `opsemDesugar.test.ts`, new fixture `tiny3/` (ebnf with Break and Continue, the opsem, a loop model, an uncaught model) | break and continue resolve as in §5.2; the language warning and the program error of §5.3 with their messages |
| S6 owner equations | `opsemTypes.ts`, `opsemParse.ts`, `opsemCheck.ts`, `opsemCompile.ts`, `opsemFragments.ts`, their tests | a `For` with `step` and `body` wired differently; a hand-written owner of fragment-style children |
| S7 Monaco | `opsemMonaco.ts` | the keywords and `{ } /` are tokens; lint markers land on fragment items |
| S8a patches, pure | new `opsemPatch.ts`, new `opsemPatch.test.ts` | each operation of §7.2 on the Tiny text: the patched text parses, the edit is the only difference, comments and blank lines survive |
| S8b editing UI | `OpsemGraphView.tsx`, `TextualTab.tsx` | manual: an edit on the card is one undo step in the editor; an unparsable text makes the card read-only |

S1 to S3 deliver the form without any change to what a user sees, and S2 is the gate: if the equality does not hold,
nothing after it starts. S6 is independent of S3 to S5 and can move earlier if a language needs two-slot owners.
Inheritance of §8 rides in S2 or a slice after S5, once a fixture has an abstract control class with slots; Tiny has
none.

### 9.4 Critical zone (read)

None. No slice touches a file of `CLAUDE.md` §3.1: the opsem modules are under `frontend/src/model/opsem/`, the views
under `frontend/src/codegen/textual/ui/`; neither is the sync layer, the D-L proxy, `VersionFixer.tsx`, `DV.tsx` or
`defaultViewTemplate.ts`, and no slice changes persisted project state beyond the semantics text it already stores
(stored layout, if ever chosen, is a new optional field and needs no migration).

## 10. Q9 Risks and questions for Alfonso

### 10.1 Risks (worked)

| Risk | Where | Mitigation |
|---|---|---|
| The order of generated `case` arms decides the semantics (first arm that conforms wins) | §3.1, §8.3 | sort most specific owner first, then text order; test an override arm in S2 or the inheritance slice |
| Diagnostics of generated declarations land on text that does not exist | §3.1, §5.3 | every generated declaration carries the `at` of its item; the desugarer's own messages for uncaught exits and missing wiring |
| Inserting a step renumbers every later rule, and with it OL operation names | §7.3 | harmless while nothing persists op names; question 5 |
| The Fragments view and the compiled program drift (the view reads the form, the program the core) | §9.2 | the cross-check of R-OPS-13 kept, on the composition of the written fragments |
| `case s.owner` cannot wire two single slots of one owner differently, nor a hand-written owner | §3.1 | owner equations (question 1); the checker says so until then |
| Mixed lists leave early | §4.4 | question 9 |
| A multiplies the configuration space | §6.3 | B stays the default; question 10 |

### 10.2 Questions

1. **Owner equations** (`attr final(For f . step) = f`) as a core extension, or the `.slot` primitive, or neither for
   now?
   Recommended: owner equations, in slice S6, after Tiny works without them.
2. **The default initial.** On a position class, may a fragment omit `initial -> x` (the initial is the position)?
   Recommended: yes; the frame (`Program`) and classes entered elsewhere (`DoWhile`) write it.
3. **Single-slot wiring.** Must `final(i.then) -> final` be written, or does an unwired single slot default to the
   owner's final?
   Recommended: written, in v1; an unwired slot is an error of the language check, which catches a forgotten loop-back.
4. **Notation of B.** A pill joined to the position, or the UML choice diamond?
   Recommended: the pill; a diamond is a pseudostate in UML and reads as a place `pc` could be at, which F7 forbids.
5. **Rule numbering.** Accept that editing renumbers rules and OL operation names?
   Recommended: accept in v1; when runs or properties start naming operations, name generated rules by origin
   (`While_test_true`) instead of by number.
6. **R-OPS-14 and R-OPS-17.** Amend R-OPS-14 to «`initial` and `final` are reserved and normative; `entry`, `exit`,
   `next` are free», and R-OPS-17 to «fragments are editable; the text is the source; an edit is a text patch».
   Recommended: ratify both in this wording, with this report as the evidence.
7. **Layout.** Automatic only, or stored positions?
   Recommended: automatic only in v1; stored later beside the text in the metamodel annotation, never in it.
8. **Sharing.** Inheritance by source (§8.2), whole replacement, or an error on two fragments in one hierarchy?
   Recommended: inheritance by source, steps emitted on the concrete classes.
9. **Mixed lists.** Tighten F6: a many-valued feature is a list slot only when typed by the control class or a
   subclass of it?
   Recommended: yes; it excludes mixed lists by construction, and no fixture has one.
10. **Option A.** Keep it designed but unbuilt?
    Recommended: yes; build it only when a language asks, in the shallow form, with the F6 refinement of §6.2 and the
    state on a `Cond` subclass.
11. **`finally`.** Out of the first version?
    Recommended: yes (§5.4); named exits without `finally` first.
12. **Effect separator.** `/` as in UML transition labels?
    Recommended: yes; `do` is JjEL's, and `/` cannot start an expression, so items need no separator.
