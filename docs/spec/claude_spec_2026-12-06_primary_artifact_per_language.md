---
title: Primary artifact per language
status: draft, principle ratified by Alfonso on 2026-12-06 («Ogni linguaggio dichiara il proprio artefatto primario, sono d'accordo»); details R-TXT-80..83 provisional, unattended; R-TXT-84..89 ratified by Alfonso on 2026-12-06
amends: docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md
front: codegen (textual)
version: 3.3
---

# Primary artifact per language

## 1. What changes

The amendment of 2026-12-05 fixed one reading for every language: the metamodel is the semantic source of truth and the EBNF text is master of its own form only (layout, comments, rule order, aliases). That reading fits a language designed as a metamodel. It does not fit a language designed as text.

The case that showed it is Tiny. The form generated from its metamodel wraps every containment in braces (`while { { cond } do { ... } }`). The form a person wants to write is the usual one (`while (cond) do stmt`, with `{ ... }` only for sequences). Accepting the second form either changes the metamodel (a `Block` statement, single-statement bodies) or needs an idiom the importer recognises. Both are acceptable once it is clear which artifact the designer is shaping. If the metamodel is the object of design, the grammar is derived from it. If the textual language is the object of design, the grammar is, and the metamodel follows its structure.

## 2. Decisions

R-TXT-80. Every language (a metamodel together with its EBNF text, if any) declares its primary artifact: `metamodel` or `ebnf`. The declaration belongs to the language, not to the project, so one project can hold languages of both kinds.

R-TXT-81. With `metamodel` as primary, the reading of 2026-12-05 23:26 holds unchanged: the metamodel is the source of truth for structure and semantics, the text is master of its form only, and round trip EBNF1 → MM → EBNF2 with EBNF1 = EBNF2 is a requirement (A1). This is the default, and every existing metamodel has it.

R-TXT-82. With `ebnf` as primary, the text is master of structure as well as form. The metamodel is derived from it, keeps element identity across text edits (R-TXT-77), and stays editable from the other editors through the local patches of R-TXT-75 and R-TXT-76. JjSem texts, viewpoints and M1 models are written against the derived metamodel. Round trip to the canonical print is not required; divergences go to the normalisation report (R-TXT-78).

R-TXT-83. Precedence cascades collapse on import. A chain of productions in which each level has the shape `L ::= N ( op N )*` (or the prefix shape `L ::= op* N`) with literal operators, ending in a primary that contains `'(' E ')'`, derives one abstract class for the cascade, one binary class with `op`, `left`, `right`, one unary class with `op`, `operand`, and no class for the grouping parentheses. The levels and their operators are recorded in the syntax record, so the print reconstructs the cascade. Each collapse is listed in the normalisation report with cause "precedence reconstructed". A chain that only partly matches the shape is not collapsed, and the report says which level broke it. The rule applies under both primaries.

## 3. Example: Tiny

Tiny is declared with `ebnf` as primary. Its grammar is the one the designer writes:

```
Program ::= 'program' ID '{' Decl* Stmt* '}'
Decl    ::= 'var' ID ':' Type ( '=' Expr )?
Type    ::= 'bool' | INT '..' INT
Stmt    ::= While | If | Assign | Block
While   ::= 'while' '(' Expr ')' 'do' Stmt
If      ::= 'if' '(' Expr ')' 'then' Stmt 'else' Stmt
Assign  ::= 'set' ID ':=' Expr
Block   ::= '{' Stmt* '}'
```

The derived metamodel contains `Block` as a subclass of `Stmt`, and the bodies of `While` and `If` become `Stmt[1]`. The expression levels collapse under R-TXT-83 into `Expr`, `BinaryExpr` and `UnaryExpr`. The JjSem rule for `Block` is a sequence. The brace-wrapped form generated earlier is not a second syntax of this language; if it is still wanted, it belongs to a separate language with `metamodel` as primary, linked by a JjTL transformation.

## 4. What stays open

Q1. Changing the primary of an existing language. From `metamodel` to `ebnf` is safe: the canonical print becomes the stored text (R-TXT-73). From `ebnf` to `metamodel` drops the authority of the text over structure and keeps it as form only; this needs a confirmation in the UI, since later metamodel edits may then reshape the text through normalisation.

Q2. Where the declaration is shown and edited: in the language properties next to the Textual tab is the proposal.

Q3. One language with two concrete syntaxes over the same metamodel (the "single statement or block" idiom, `'do' ( Stmt | '{' Stmt* '}' )` mapped to one feature `Stmt[*]`). Not needed for Tiny; to be decided when a language asks for it.

## 5. Effect on what is on the trunk

The language record gains a `primary: 'metamodel' | 'ebnf'` field, additive, defaulting to `metamodel`. `ebnfInverse.ts` gains the cascade recognition of R-TXT-83 and writes the levels into the syntax record; the forward generator reads them back when printing. No other module changes for this amendment.

## 6. Decision for Tiny

R-TXT-84. Tiny follows alternative A: the grammar of §3 is the primary artifact, JjSem rules are written directly on the derived metamodel (MM1), and there is no intermediate metamodel. Ratified by Alfonso on 2026-12-06 («OK»).

## 7. Layering through an intermediate metamodel

A language with `ebnf` as primary may add an intermediate metamodel MM2 between the derived metamodel MM1 and JjSem, reached by a JjTL transformation that removes syntactic sugar (alternative B). The semantics of an MM1 model is the JjSem semantics of its image in MM2, so JjSem is never written twice. MM2 is optional: the language designer introduces it when the sugar would otherwise make the JjSem on MM1 repetitive. This section was ratified by Alfonso on 2026-12-06 («OK») and stays dormant until a language chooses alternative B.

R-TXT-85. The MM1 to MM2 transformation is written by the language designer, because desugaring decides meaning. Jjodel generates a skeleton: a copy rule, with trace, for every MM1 class that has a structurally compatible class of the same name in MM2. Generated rules are ordinary JjTL and can be overridden. Jjodie may draft the missing rules; drafts are reviewed, never applied silently.

R-TXT-86. The transformation is deterministic and always records traces. A trace link is keyed by rule and source identity, never by position, so that after a text edit (R-TXT-77) breakpoints, scenarios and markings stay attached to the same elements.

R-TXT-87. Every element the transformation creates without a source of its own (the expansion of a `for` into initialisation, loop and increment, a temporary) declares the source element it is anchored to. An execution step on such an element is shown at its anchor.

R-TXT-88. MM2 models are derived and read-only. Editors write MM1 or the text; MM2 is recomputed.

R-TXT-89. Coverage check at M2: every concrete class of MM1 must be the source of at least one JjTL rule. Uncovered classes are reported when the language is defined, not when a program runs.

Back-mapping composes the source map of R-TXT-74 (text to MM1) with the JjTL trace (MM1 to MM2) and the JjSem compilation trace (MM2 to OL-Core). Execution state, static errors and counterexamples reach the text through that composition. Alternative A uses the same composition without the middle hop.
