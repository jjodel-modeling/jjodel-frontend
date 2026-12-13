# EBNF to metamodel: importing a textual notation

**Status**: in force, ratified by Alfonso 2026-12-04 00:52 («decidi tu») as R-TXT-60 (the import and its acceptance
criterion), R-TXT-61 (P1), R-TXT-62 (P2) and R-TXT-63 (the questions of §7, as recommended); P1 and P2 merged
(`ba1c9ce23`). Amended 2026-12-04 by R-TXT-64 to R-TXT-67 after the discovery
`docs/discovery/discovery_2026-12-04_ebnf_import.md` (provisional, unattended), and by R-TXT-68 (P3, ratified
2026-12-04 09:00). Dialect parser merged (`70aa49703`). Import not implemented.

Amended by docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md (R-TXT-72..79, draft): EBNF text as master; R-TXT-16 and R-TXT-17 superseded for metamodels defined through EBNF; the metamodel stays the semantic source of truth.

**Front**: textual (R-TXT). **Reads**: `frontend/src/codegen/textual/concreteGrammar.ts` (the printer of the EBNF,
`concreteGrammarEbnfSpans`), `baseGrammar.ts`, `annotations.ts`, `syntaxRecord.ts`, `style.ts`; the fixture of the
addendum §A.2 in `__tests__/textual.test.ts`; R-TXT-1, R-TXT-4, R-TXT-5, R-TXT-16, R-TXT-17, R-TXT-21 (10).

## 1. Purpose

Today the textual front goes one way: from a metamodel, its syntax annotations and a style, Jjodel derives a concrete
grammar, prints it as EBNF (read-only, R-TXT-16) and derives printer and parser from it. This spec adds the inverse:
given an EBNF text in the same dialect, Jjodel builds a metamodel **and** its syntax record (style plus annotations),
such that deriving the grammar again prints the same text.

The inverse is an **import**, not a grammar editor. After the import the metamodel is the single source of truth
(R-TXT-17) and the grammar is again derived and read-only (R-TXT-16): a later change to the metamodel changes the grammar,
never the other way round. Editing the grammar live, with the metamodel following the text, would amend R-TXT-16 and is
out of scope.

## 2. Input dialect

Exactly the dialect `concreteGrammarEbnfSpans` prints, no other:

- one rule per line, `Name ::= body ;`, except an expression rule, which spans several lines with one alternative per
  line and the bars under the `=` of `::=`; rule names as identifiers, a trailing `_` marking a choice rule;
- Wirth notation: `[ x ]` optional, `{ x }` repetition, `( x )` grouping, `|` alternatives, juxtaposition for sequence;
- quoted literals between double quotes, printed without escaping: the import refuses a literal containing `"` and a
  comment payload containing `*)` (R-TXT-65);
- two rules with the same name are refused (R-TXT-64);
- Xtext assignments: `f=X` one value, `f+=X` one more value of a many-valued feature (`f?=` is defined in the grammar
  model but never printed);
- the closed set of terminals `NAME`, `INT`, `FLOAT`, `BOOL`, `STRING`, `REF`;
- comments `(* ... *)`, which carry semantic information in a fixed vocabulary (§5 and the operator and derived-name
  comments the printer already writes: `(* Cls, binary, left, precedence 3 *)`, `(* Cls, call form *)`,
  `(* else name = <pattern> *)`).

A text that uses a construct outside this list is refused with a located error. Accepting other EBNF dialects (ISO 14977,
W3C) is a later front end producing the same intermediate representation, not part of this spec.

## 3. Acceptance criterion

Let `forward(M, R)` be the EBNF text the trunk prints for metamodel `M` with syntax record `R`, and
`inverse(G) = (M', R')`. The import is correct when:

- **(A1) Round trip on grammars.** For every `G` in the image of `forward`, `forward(inverse(G)) = G` up to runs of
  spaces (the same equality the §A.2 fixture test uses).
- **(A2) Round trip on metamodels, up to declared losses.** For every `(M, R)`, `inverse(forward(M, R)) ≅ (M, R)`
  where `≅` is identity up to the losses listed in §4, each of which is either closed by a prerequisite of §5 or
  declared as accepted. A loss not in §4 is a defect.
- **(A3) Outside the image.** A text in the dialect that `forward` would never print (a layout the closed vocabulary of
  annotations cannot express) still yields a metamodel; the parts of the syntax it cannot express are reported as
  issues, never approximated silently. In that case (A1) does not hold and the report says why.

(A1) and (A2) are property tests over the existing fixtures (§A.2, GARAGE, the expression fixtures of step C) and over
generated metamodels.

## 4. What the EBNF text loses today

Measured on the trunk (`concreteGrammar.ts`, `baseGrammar.ts`), 2026-12-04.

| # | Loss | Where | Closed by |
|---|---|---|---|
| L1 | The target type of a cross reference: `main=REF` does not say what `main` points to. The `xref` node holds `type` and `targets`; `nodeText` prints `REF` only. | `concreteGrammar.ts`, `nodeText`, case `xref` | P1 |
| L2 | Lower bounds and upper bounds other than 1 and `*` in the positions printed optional (`[ ]` or `{ }`, R-TXT-5). A lower bound of one or more is already visible in call, strict, primary, required-name and groupBy positions. Since R-TXT-118 (slice 1, P-2026-12-13-0150) a required part is written bare, `":" type=Type_`, its form saying exactly one; one or more is written `parts+=Part {parts+=Part}` since slices 2 and 3 (P-2026-12-13-0458, P-2026-12-13-0608). | `baseGrammar.ts` | P2 |
| L3 | Inheritance (measured by the discovery: 11 of 20 fixtures lose part of the hierarchy, always a superclass with no choice rule in the text, never a wrong pull-up). The features of the supertypes are copied into each concrete class's rule (R-TXT-1), and an abstract class appears only as a choice rule, and only when some feature uses it ("choices in order of first use"). An abstract class no feature types disappears; a concrete class with concrete heirs becomes a choice. | `baseGrammar.ts`, `concreteGrammar.ts` | P3 (R-TXT-68), with §6.4 as the rule for choices |
| L4 | The declared case of enumeration literals when `literalCase` is `lower` and no fallback applied (R-TXT-21 (10)). Class names survive, since rule names keep the declared case. | `applyCase` | accepted, open question Q2 |
| L5 | Everything that is not syntax: operations, default values, packages beyond the flat list, viewpoints, STC roles, `ordered`, documentation, the interface flag. | by design | accepted |
| L6 | The primitive subtype: INT stands for EInt, EShort, ELong, EByte, EBigInteger; FLOAT for three types; STRING for EString, EChar, EDate and the rest. | `baseGrammar.ts` | accepted |
| L7 | The JjEL mode of Expression and Action attributes, printed as STRING. | `concreteGrammar.ts` | accepted |
| L8 | Style parameters never printed: string quote and escape, comments, indentation, `blankBeforeContainment`, `printIds`, reserved names, language name. | style | accepted, R-TXT-66 |
| L9 | Annotations with no visible effect (no-ops, refused ones, remarks). | annotations | accepted |
| L10 | Record-level against element-level choices that print the same text. | annotations | accepted, A2 normalizer |
| L11 | The case fallback: the record says `lower`, the grammar shows the declared case. | R-TXT-21 (10) | accepted |
| L12 | Owner and position of `name`, always printed in the head. | `baseGrammar.ts` | accepted |
| L13 | Order of `roots`, and `uncontained` against an equal explicit list. | annotations | accepted, A2 normalizer |
| L14 | Order of abstract classes in the metamodel (choices print in order of first use). | `concreteGrammar.ts` | accepted |
| L15 | Position of operator classes among the classes of the metamodel: the expression rule prints them by precedence. | `concreteGrammar.ts` | accepted, R-TXT-69 |

## 5. Prerequisites: two changes to the forward EBNF text

Both are comments. They change the EBNF **text** only: the grammar the parser accepts, the printer's output for models
and every existing model file stay as they are. This matters for P2 in particular: making a required feature
syntactically mandatory would stop the printer from printing an incomplete model, which R-TXT-5 requires it to do.

- **P1, typed references.** Every `REF` is followed by a comment naming the reference's declared type:
  `main=REF (* Sys *)`. A list prints its item twice (`"[" [peers+=REF {"," peers+=REF}] "]"`), so for a list the
  comment comes once, after the list's closing token: `("[" [peers+=REF {"," peers+=REF}] "]") (* Part *)`. The type is
  the reference's declared type, not the `targets` list (which the inverse recomputes from the metamodel it builds).
- **P2, multiplicities.** An assignment whose bounds differ from those its form implies (`[f=X]` implies 0..1,
  `{f+=X}` implies 0..*) is followed by a comment with the bounds: `["doc" doc=STRING (* 1 *)]`,
  `{parts+=Part (* 1..* *)}`, and for a list after its closing token as in P1. With P1 on the same assignment, one
  comment: `(* Sys 1 *)`. Amended by R-TXT-118 and R-TXT-119 (P-2026-12-13-0150): where the parser takes a part as
  required (R-TXT-97) the part prints bare, `"doc" doc=STRING`, a reference keeping its type, `main=REF (* Sys *)`;
  one or more prints `parts+=Part {parts+=Part}` (slices 2 and 3); the comment stays where the form cannot say the
  bounds. The old forms `["doc" doc=STRING (* 1 *)]` and `{parts+=Part (* 1..* *)}` are read forever.

Consequences: the §A.2 fixture text changes (ratified as R-TXT-61 and R-TXT-62); the literal spans of R-TXT-49 D1 are unaffected because comments hold no literals; the Monaco
highlighting of the EBNF view already treats `(* *)` as comments.

- **P3, inheritance (R-TXT-68).** An object rule whose class has direct supertypes ends with `(* extends S1, S2 *)`
  after its `;`. An abstract class with no choice rule in the text gets a comment-only line
  `(* abstract C extends S : f1 f2 *)` with its supertypes and its own features. With P3 the inverse rebuilds the
  hierarchy from the comments, and §6.4 only places features that the comments leave undecided.

- **P2 on operands (R-TXT-69).** The operator comment of an expression alternative names every operand whose declared
  bounds differ from those its form implies: `(* And, binary, left, precedence 2, lhs 0..1 *)`.

## 6. The inverse, step by step

### 6.1 Parse

A parser for the dialect of §2 builds a grammar AST that mirrors `GrammarNode`. Comments in the fixed vocabulary are
attached to the node they follow; any other comment is kept and ignored.

### 6.2 Recognize the style

Try each style of the catalog (`style.ts`: C-like, Pascal, indentation, ...) and keep the one whose tokens (block open
and close, assignment, terminator, list tokens, empty block) explain the most literals of the grammar, ties broken by
catalog order. The literals the chosen style does not explain become annotations in §6.3. If no style explains the block
structure, the import reports it (A3).

### 6.3 Build the metamodel and the record

| Grammar | Metamodel | Syntax record |
|---|---|---|
| `Model ::= {A \| B \| ...}` | nothing | `roots`; a record without `roots` admits every concrete class at the top level |
| object rule `C ::= ...` | concrete class `C` | class keyword when it differs from `C` in the case in effect; `''` when absent (positional) |
| `[name=NAME]` in the head | a `name` attribute (string) | `name.keyword` or `name.default` from the comment `(* else name = ... *)` |
| `f=NAME` for another feature | string attribute `f` | `value: 'name'` |
| `f=INT \| FLOAT \| BOOL \| STRING` | attribute of the matching primitive type | feature keyword if it differs from `f` |
| `f=E`, `E` an enumeration rule | attribute typed `E` | |
| `[f=C]` / `f=C` / `{f+=C}` / `f+=C {f+=C}` inside a block | containment, 0..1 / 1 / 0..* / 1..* (other bounds from P2) | block tokens when they differ from the style's; `inline`, `itemKeyword` from the shape |
| `f=REF (* T *)` / list of `REF` | non-containment reference to `T` | |
| choice rule `X_ ::= A \| B` | abstract class `X` with `A`, `B` as subclasses | |
| enumeration rule | enumeration with its literals | `literalCase`, subsets from grouped containments (`groupBy`) |
| expression alternatives with operator comments | operator classes with their operand references | `operator` annotation (symbol, precedence, associativity, fixity, call word) |

The form of a part says its multiplicity (R-TXT-118): a required part is written bare, one or more `f+=C {f+=C}`; the
old bracketed form with its bounds comment, `[f=C (* 1 *)]` or `{f+=C (* 1..* *)}`, reads to the same bounds.

Feature order follows the text, which is R-TXT-1 order, so it is preserved without further work.

The discovery (Q2) lists about fifteen shapes the forward direction prints that this table does not cover: line and call
layouts, required names, `itemKeyword`, groupBy subset rules, a choice over a concrete class, among others. They are
part of the import's scope; the discovery report is the authoritative list until the inverse's tests enumerate them.

### 6.4 Pull up inherited features (L3)

For each choice rule, a feature present with the same name, type and bounds in every alternative is moved to the
abstract superclass; the subclasses keep only their own. R-TXT-1 puts supertype features first, so the moved features
must form a common prefix of every alternative; a common feature that is not part of that prefix stays where it is and
is reported. Abstract classes no feature types cannot be recovered (Q1).

### 6.5 Check

Run `forward` on the result and compare with the input (A1). A difference is reported with the first differing span,
mapped back to the element that caused it. The import is committed as one undo step whether or not (A1) held, so the
user sees what came out.

## 7. Questions, decided by R-TXT-63 as recommended

- **Q1.** Close L3 with a third comment (a rule-level `(* C extends S *)`, plus a comment-only line for an abstract class
  no rule mentions), or accept the loss and rely on §6.4. Recommendation: accept for the first slice, measure on the
  fixtures how often §6.4 is wrong, decide after. Measured on 2026-12-04 (L3 row): §6.4 never pulls up
  wrongly, and every failure is a superclass with no choice rule in the text, which the comment would close. Opening it
  now, as lane a2 on the forward printer before the inverse lane, is recommended and waits for Alfonso, since it
  reopens R-TXT-63.
- **Q2.** L4: accept, or have the printer write the declared literal in a comment when `lower` changed it.
  Recommendation: accept; a lower-cased literal is a legal declared literal.
- **Q3.** Where the import lives in the UI: a command on an empty metamodel ("Import from EBNF") or a new-project
  template. Recommendation: the command, which also serves the didactic use (paste a grammar, see its metamodel).

## 8. Plan

1. **Lane a, prerequisites P1 and P2** on the forward printer, with the §A.2 fixture updated after ratification.
2. **Lane b, discovery and parser** for the dialect of §2 (read-only discovery report first, as every lane).
3. **Lane c, the inverse** of §6.2 to §6.5, with (A1) and (A2) as property tests.
4. **Lane d, the command** in the textual tab (Q3).

Lanes b and a touch disjoint files and can run in parallel; c needs both.
