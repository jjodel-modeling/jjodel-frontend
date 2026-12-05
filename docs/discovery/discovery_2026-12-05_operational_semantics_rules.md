# Discovery: operational semantics rules compiled to OL-Core, Tiny as first language

Prompt-ID: P-2026-12-05-0215 (`docs/prompts/claude_2026-12-05_0215_prompt_operational_semantics_rules.md`)
Chat: C-2026-12-05-0140. Tree: `/Users/alfonso/jjodel-w-olsem`, branch `ol-semantics-rules`, HEAD `615897f9b`.
Executor: Claude Opus 5.5 (`claude-opus-5-5`).
Phase 1 of a two-phase lane; the prompt authorises Phase 2 in cascade, with every `Recommended:` answer below adopted.

This report is a set of hypotheses with evidence, not a reference. Read the files again before relying on a line.

## 1. Objective

Find what the object layer and the textual front give a compiler from a small-step meta-language (attributes for
static control, a structural `eval`, guarded rules) to `OlProgram`, with Tiny's `gcd` as acceptance: where the M1
objects come from and in what shape, what `OlProgram` can express for a `pc` over statements plus per-instance range
variables, how the earlier slices reach parity with nuXmv, where the module goes, and what is missing.

## 2. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | Tiny's grammar imports with no issue and `gcd` parses with no error into `TextObject`s whose containment order is the text order. | Holds, measured (§4.1). |
| H2 | `OlProgram` expresses the flat case of memo D1: one class, one object, an enum `pc` and one range or boolean state attribute per declared variable, one operation per (rule, instance). | Holds, read (§4.2). |
| H3 | An out-of-domain assignment halts in the back end with no front-end help (memo D3b). | Holds, read (§4.3). |
| H4 | A state variable can start unconstrained (memo D3a) in `OlProgram`. | Falsified, read (§4.4). |
| H5 | An OL-Core interpreter usable as "the OL nucleus" exists as a module. | Falsified: it exists only as a test-local function (§4.5). |
| H6 | The name `opsem` is unused in the repo. | Holds, measured (§4.6). |

## 3. Files read

- `docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` (whole, 128 lines)
- `frontend/src/model/objectLayer/olTypes.ts` (whole), `fromTlm.ts` (whole), `olToSmv.ts:180-215` and `:380-478`,
  `olFlatten.ts:528-537` and its export list, `olExprToSmv.ts:25-75` and `:120-171`
- `frontend/src/model/objectLayer/__tests__/smvOracle.test.ts:1-121` and `:250-424`,
  `fromDcnRun.oracle.test.ts:34-163`, `fixtures/olFixture.ts:1-40`
- `frontend/src/codegen/textual/metamodel.ts` (whole), `ebnfInverse.ts:1-60`, `parser.ts:30-104` and `:195-226`,
  `__tests__/ebnfImport.test.ts:1-40`, `__tests__/annotations.test.ts:140`
- `docs/decisions.md:8639-8770` (R-OL section), `frontend/vitest.config.ts`

## 4. Findings

### 4.1 The Tiny pipeline up to the objects (measured)

Probe `frontend/scripts/probe/_tmp_tiny.test.ts` (not committed), on HEAD `615897f9b`: `inverseEbnf(grammar)` then
the concrete grammar as `forwardEbnf` builds it (`ebnfInverse.ts:53-54`: `resolveAnnotations(record, namedIds(mm), mm)`,
`deriveConcreteGrammar(deriveBaseGrammar(mm), withStyleOptions(styleOf(resolved.style.base), resolved), resolved)`),
then `parseText(gcd, g)`. Result: `issues []`, `errors []`, `recovered []`, 24 objects. The metamodel (selected):

```
Program  A: name:EString  R: vars:Var<>*, body:Stmt<>*
Var      A: name:EString  R: type:VType<>
RangeType ["VType"] A: lo:EInt, hi:EInt, init:EInt     BoolType ["VType"] A: init:EBoolean
If ["Stmt"] R: cond:Expr<>, then:Stmt<>*, else:Stmt<>*  While ["Stmt"] R: cond:Expr<>, body:Stmt<>*
Assign ["Stmt"] R: target:Var, value:Expr<>              VarRef ["Expr"] R: var:Var   IntLit ["Expr"] A: value:EInt
Stmt, VType, Expr abstract; no Model class (the root rule `Model ::= {Program}` makes no class)
```

The objects (`metamodel.ts:77-82`, «`readonly id: string; readonly cls: string; readonly slots: ...`»):

```
t1 Program {"name":"gcd","vars":["t2","t4","t6"],"body":["t8"]}
t2 Var {"name":"a","type":"t3"}   t3 RangeType {"lo":0,"hi":15,"init":12}
t6 Var {"name":"even","type":"t7"} t7 BoolType {}
t8 While {"cond":"t9","body":["t13"]}  t9 Not {"operand":"t11"}  t11 Eq {"left":"t10","right":"t12"}
t13 If {"cond":"t15","then":["t17"],"else":["t21"]}
t17 Assign {"target":"t2","value":"t19"}  t19 Sub {"left":"t18","right":"t20"}
```

So: a containment slot holds an id or an ordered id array (block order = array order); a reference holds the target's
id; an unset optional attribute is absent from `slots` (`t7 BoolType {}`); parentheses leave no object. There is no
`owner` slot: the owner of an object and its index in the block are derived by one scan of the containment slots.
`parser.ts:53` says the objects are «In text order (an object before the objects it contains)», but the measured order
is not a strict preorder (`t11` before `t10`): the compiler computes its own preorder from the roots.

### 4.2 `OlProgram` and the flat case (read)

`olTypes.ts:24-40` (program), `:42-49` (class with `features`, `operations`), `:53-60` (attribute with
`type`, `isFrozen`, `defaultValue`), `:121-129` (object with per-feature `values` and per-operation `comments`).
`OlType` has `enum` with `literals` (`:20`) and `range` with `lo`, `hi` (`:21`). A program graph is one class whose
attributes are `pc : enum` plus one state attribute per declared variable; each attribute has its own type, so a
per-instance domain is expressible exactly when each M1 variable becomes its own attribute. The alternative, one OL
class per metaclass with an object per M1 instance, cannot give two `Var` instances two domains: the type belongs to
the class feature (`OlAttribute.type`), and there is no global `pc` (every state variable is `object_attribute`,
`olExprToSmv.ts:33-35`). Enum literals are written as JjEL string literals: `olExprToSmv.ts:137-139` «if (typeof e.value === 'string') ... return { text: e.value, type: { kind: 'enum' ...`»;
the pilot `pilots.ts:59-61` writes `self.[last] := 'up'`.

### 4.3 Out-of-domain halts (read)

`olToSmv.ts:191-196` «function outOfDomain(w: OlWrite, value: string): string | null { if (w.type.kind !== 'range') return null; ...
return `!(${value} in ${w.type.lo}..${w.type.hi})`;» feeds the halt of every interleaved operation (R-OL-5), and
`INVARSPEC !halted` is always printed (`olToSmv.ts:465`). D3b needs nothing from the front end for ranges; a boolean
target receiving an integer is a type defect of the back end, reported as a compile defect.

### 4.4 No unconstrained initial value (read)

`olFlatten.ts:532-533`: «const init = valueOf(w, o.name, f.name)?.expr ?? f.defaultValue;
if (!init) { defects.push({ code: 'no-initial', message: `${o.name}.${f.name} has no initial value` }); continue; }».
The back end prints the initial state as one conjunction, `olToSmv.ts:434` «lines.push('INIT', `  ${conj([...inits, `!${HALTED}`])};`)»,
each conjunct `name = value` (`olToSmv.ts:204-212`, a range initial «must be a literal»). D3a (a variable without an
initial value starts unconstrained) is therefore not expressible in `OlProgram` today; `gcd` itself declares
`var even : bool` with no initial value, and the second nuXmv oracle removes both initial values. See Q1.

### 4.5 The nucleus and the parity harness of slices 3a..3c (read)

Slices 3a..3c compare against the DCN simulator (`fromDcnRun.oracle.test.ts:26-27` imports `dcnNucleus`); for the
pilots, `smvOracle.test.ts:252-329` holds «an OL-Core interpreter over the flat program» (`olEval` binds the
`olLeafOf` leaves and runs `JjelEvaluator`; `olStep` fires `sel` or every enabled instance, halts on an out-of-type
write). It is not exported. The harness pattern to reuse (`fromDcnRun.oracle.test.ts:102-123`, `:125-157`): under
`OL_WRITE_ORACLE=1` run nuXmv (`~/.local/bin/nuXmv`, `-source` a command file), store per model the sha256 of the
`.smv`, the verdicts with counterexample traces, and the reachable states from `print_reachable_states -v` as sorted
`var=value` lines hashed; in the normal run check the sha256 (the oracle is current), the verdicts, the hash against a
search of the nucleus, and replay each counterexample step by step. Measured: `~/.local/bin/nuXmv` exists (67-byte
wrapper).

### 4.6 Module location and name (measured)

`command grep -rli "opsem" frontend/src frontend/scripts docs` returns only the prompt file of this lane
(exit 0); positive control on the same command: `command grep -rli "objectLayer" frontend/src/model` lists
`fromDcnRun.ts`, `fromCompiledNet.ts`. The module goes in `frontend/src/model/opsem/`, beside `model/objectLayer/`.
Vitest includes `src/**/__tests__/**/*.test.ts` (`vitest.config.ts:6`), so `model/opsem/__tests__/` runs in the gate.

## 5. Dependencies and risks

- R1. D3a needs a back-end capability that is missing (§4.4); Q1.
- R2. The test-local interpreter must be rewritten for this module (H5); its semantics must stay the back end's
  (interleave, `idle` only when nothing is enabled, halt on an out-of-domain write). Q2.
- R3. JjEL is the expression language of `OlProgram`: the unrolled `eval` must print to JjEL that `olExprToSmv`
  accepts (`not`, `and`, `or`, `==`, `<`, `+`, `-`, `*`, unary `-`). Fully parenthesised printing avoids precedence drift.
- R4. Statement numbering: memo §7 numbers `s1` while, `s2` if, `s3`, `s4` the assignments, which is the preorder
  of the statements; the text order of `parseText` is not a preorder (§4.1), so the compiler numbers by its own walk.
- R5. `gcd` declares `even`, which memo §7 does not have: the §7 oracle compares the projection, and `even` must
  range over both values in every reachable state (it is never written).

## 6. Open questions

1. Q1. D3a: the back end refuses a state attribute without an initial value. Recommended: no edit of the object layer
   in this lane; the compiler returns the free variables beside the program with a placeholder initial (the lower bound,
   `false`), and the module's `opsemToSmv` drops their conjunct from the single `INIT` line the back end prints; a
   later object-layer lane adds an optional `free` to `OlAttribute` (rule 11) and the post-pass is deleted. Listed for
   ratification in the memo.
2. Q2. The nucleus. Recommended: a test-side OL-Core interpreter over `olFlatten` in `model/opsem/__tests__/`, as
   `smvOracle.test.ts` does, plus an independent reference interpreter of Tiny written from memo §6 directly over the
   `TextObject`s, so that the compiler is checked against a semantics it did not produce.
3. Q3. One OL class or one per metaclass. Recommended: the flat case of memo D1 (one class, one object named after the
   start instance), argued in §4.2.
4. Q4. Statement names. Recommended: `s1..sN` in preorder from the roots, plus `done`, so that `gcd` gives §7's names.
5. Q5. Where the program starts. Recommended: a `start` declaration (`start Program p = entry(p.body)`) and exactly
   one instance of its class, a static error otherwise.
6. Q6. The sketch applies `next` to a block (`entry(b) = b.first ?? next(b)`). Recommended: overloaded attribute
   equations, one on `Stmt`, one on `block Stmt`, dispatched on the argument.
