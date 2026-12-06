# Proposal memo: simulation and verification of textual languages through OL-Core

Date: 2026-12-05 00:30
Status: RATIFIED by Alfonso on 2026-12-05 00:31 (D1 to D5 as proposed). D2 and D4 still need the simulator owner chat to schedule them; D1 and D5 go to the object-layer front. Amended on 2026-12-06 (section 9, ratified).
Origin: Jjodel project chat (EBNF to metamodel discussion, 2026-12-04/05)
Owners to consult: simulator owner chat (R-SIM series) for D2 and D4; object-layer front (OL-Core) for D1 and D5

## 1. Goal

Give simulation and model checking to languages whose metamodel is derived from an EBNF grammar (import "EBNF to metamodel", version 3.3), including imperative languages, without adding language-specific roles to the simulation STC.

## 2. Problem

Languages with explicit control (state machines, Petri nets, automata) can bind their derived metamodel to the existing simulation catalog directly. Imperative languages cannot, for three reasons that a small example ("Tiny", section 7) makes concrete:

1. Control is implicit: sequence by position in an ordered list, `if` and `while` by nesting. There are no arcs to bind.
2. Assignment is a pair (typed reference to a variable, expression), while the Action role expects a single `<var> := <JjEL>` string.
3. State is declared by the model (variables are M1 instances, each with its own domain), while the simulator today declares state attributes in the metamodel (R-SIM-19).

Extending the catalog with roles for 1 and 2 would make the STC grow with every language shape. Item 3 cannot be avoided by any architecture.

## 3. Proposed decisions

### D1. OL-Core is the single semantic domain for textual languages
A textual language that does not bind directly to the simulation catalog gets a JjTL transformation to the OL-Core metamodel (guarded commands on classes, parallel assignment in JjEL). Language-specific control derivation and assignment shape live in the transformation, not in the STC. No separate "program graph" kernel: a program graph is the flat case of OL-Core (one class, a `pc` attribute enumerating locations, one operation per edge with guard `pc = l and g` and parallel assignment `pc := l', x := e`).
Consequence: DCN, the hardware notation and Tiny share one semantic domain and one path to nuXmv.

### D2. One new STC role: Variable (state declared at M1)
Each instance bound to Variable adds one component to the state, with a per-element finite domain (boolean, enum, range) read from the instance, and an optional initial value. It generalises the Petri marking (already a map from M1 elements to values) by adding the per-element domain. Needed by OL-Core itself (classes and attributes are M1 instances there), and by diagrammatic languages with declared variables. It is the only STC extension in this proposal.

### D3. Semantics of the shared kernel (decided once, valid for every translated language)
- D3a. A variable without an initial value starts unconstrained (nondeterministic). Simulator: resolved through the existing Choices policy (Ask | Random). nuXmv: no `init(...)`. Rationale: simulator and model checker must agree; a default value would hide counterexamples.
- D3b. An assignment whose value falls outside the variable's domain stops the run with a defect. Rationale: matches nuXmv's range check on reachable states and the rule that a guard error stops the run.
- D3c. Step granularity is a choice of each transformation, not of the kernel. For Tiny: guards of `if` and `while` consume a step (one location per statement), so the simulator shows which branch was taken.

### D4. A nuXmv counterexample loads as a simulator scenario
A counterexample and a simulator run are the same object: a sequence of OL-Core states. The counterexample is loaded as a replayable scenario, positioned at its first state, and navigated with the existing slider and step back. The JjTL trace maps each state back to the source text (current statement highlighted, variable values shown).

### D5. Tiny as the first textual front end of OL-Core, after DCN
Tiny (section 7) is the reference case: grammar imported through "Import from EBNF", program `gcd`, JjTL transformation to OL-Core, simulation, and the property `F (terminated and a = b)`, which fails when initial values are unconstrained (a > 0, b = 0 loops forever).

## 4. What the user sees

The user writes Tiny text. Jjodel parses it to a Tiny model and regenerates the OL-Core model on every change (a derived artefact, never edited by hand). Static errors, simulation steps and counterexamples are reported on the text through the trace (two hops: OL-Core to Tiny model, Tiny model to text).

## 5. Dependencies and order

1. P-2026-12-04-1755 (EBNF import diagnostics) and the forward-generator prerequisites of the EBNF-import spec (REF type and multiplicity in the EBNF text): Tiny's grammar must import.
2. Slice 3 of the object layer (DCN in OL-Core) and the OL-Core metamodel in Jjodel with its JjTL target.
3. Read-only discovery: can JjTL express the Tiny to OL-Core transformation (control derivation is recursive on containment, section 6)?
4. D2 implemented by the simulator owner chat, then OL-Core bound to the simulation STC.
5. D4 (counterexample replay) after the OL-Core to .smv bridge produces counterexamples.

## 6. Reference semantics of Tiny (for the transformation)

Configuration: (pc, s) where pc is a statement or "done", s maps each declared variable to a value in its domain.

Auxiliary functions:
- next(st): the following sibling of st in its block if any; otherwise, by owner of the block: Program gives done; While w gives w; If i gives next(i).
- entry(b): the first statement of block b; if b is empty, the value next would give after its last statement.

Rules:
- Assign `x := e`: (st, s) to (next(st), s[x := eval(e, s)]), defect if the value is outside dom(x).
- If `if (c) T [else E]`: to entry(T) if c holds; otherwise to entry(E), or next(st) if E is absent.
- While `while (c) B`: to entry(B) if c holds; otherwise to next(st).
- done: no step; run Terminated.

## 7. Fixtures

Grammar (Jjodel dialect, `{ X }` for repetition; `REF(...)` and `EXPR` notation to be confirmed by P-2026-12-04-1755):

```ebnf
Program  ::= "program" ID "{" { VarDecl } Block "}" ;
VarDecl  ::= "var" ID ":" Type [ "=" INT ] ";" ;
Type     ::= BoolType | RangeType ;
BoolType ::= "bool" ;
RangeType::= "range" INT ".." INT ;
Block    ::= "{" { Stmt } "}" ;
Stmt     ::= Assign | If | While ;
Assign   ::= REF(VarDecl) ":=" EXPR ";" ;
If       ::= "if" "(" EXPR ")" Block [ "else" Block ] ;
While    ::= "while" "(" EXPR ")" Block ;
```

Program:

```
program gcd {
  var a : range 0..15 = 12;
  var b : range 0..15 = 8;
  {
    while (a != b) {
      if (a > b) { a := a - b; } else { b := b - a; }
    }
  }
}
```

Expected nuXmv model (statements s1 while, s2 if, s3 and s4 assignments), useful as an oracle for the bridge:

```smv
MODULE main
VAR
  pc : {s1, s2, s3, s4, done};
  a  : 0..15;
  b  : 0..15;
ASSIGN
  init(pc) := s1;
  init(a)  := 12;
  init(b)  := 8;
  next(pc) := case
    pc = s1 & a != b  : s2;
    pc = s1           : done;
    pc = s2 & a > b   : s3;
    pc = s2           : s4;
    pc = s3 | pc = s4 : s1;
    TRUE              : done;
  esac;
  next(a) := case pc = s3 : a - b; TRUE : a; esac;
  next(b) := case pc = s4 : b - a; TRUE : b; esac;
LTLSPEC F (pc = done & a = b)
```

The property holds with the initial values above and fails without the two `init` lines.

## 8. Out of scope

Recursion, procedures, unbounded data, dynamic object creation (consistent with the object layer), languages that bind directly to the simulation catalog (no OL-Core needed), optimisation of the generated OL-Core model.

## 9. Amendment 2026-12-06: what the user runs

Ratified by Alfonso on 2026-12-06 («OK»), with his addition that debugging and verification stay distinct. This section amends §4 and the wording of D4; D1 to D5 are otherwise unchanged.

For textual languages the word "simulation" is wrong: a program is executed, not simulated. The engine and the front keep their names (R-SIM); what changes is what the user sees. On models of systems the command stays Simulate. On textual languages there are three commands.

Run executes the program concretely from the given initial values and shows the final state.

Debug executes the same program step by step, with breakpoints and inspection on the text (back-mapping as in §7 of docs/spec/claude_spec_2026-12-06_primary_artifact_per_language.md). It has a symbolic mode: the user asks for a run that reaches a statement or a condition ("can `b` become 0 here?"), nuXmv answers with a witness, and the witness is loaded as a scenario and replayed in the concrete debugger. The question is existential and interactive; the answer is one run.

Verify checks properties over all runs: invariants and LTL or CTL formulas written against the program's variables and locations. The answer is a verdict, plus a counterexample when the property fails; the counterexample opens in Debug as in D4. The question is universal and declarative; properties are stored with the program and re-checked after every edit.

Symbolic debugging and verification share nuXmv (a reachability query is the negation of an invariant), so the split is about intent and result, not about the engine. A symbolic execution engine with path conditions and an SMT solver is out of scope: on the finite domains of Tiny nuXmv covers the same ground.
