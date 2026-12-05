---
title: EBNF as a definition notation, text as master
status: draft, principle ratified by Alfonso on 2026-12-05 14:17 («si mi torna»); details R-TXT-72..79 to be confirmed
amends: docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md
front: codegen (textual)
version: 3.3
---

# EBNF as a definition notation, text as master

## 1. What changes

The spec of 2026-12-04 treats EBNF as an import: Jjodel reads a grammar in exactly the dialect it prints, builds a metamodel and a syntax record, and from then on the metamodel is the source of truth and the grammar is derived and read-only (R-TXT-16, R-TXT-17). This amendment replaces that framing.

EBNF is a notation for defining a metamodel, on the same footing as the class diagram. The EBNF text the user writes is the master. The metamodel is derived from it and stays editable from every other editor; edits made there are written back into the text without reprinting it, wherever the edit has a unique image in the text.

Two cases drove the change. For a language defined natively in Jjodel the user wants EBNF1 → MM → EBNF2 with EBNF1 = EBNF2. For a language with a published grammar (Verilog, IEEE 1364/1800 Annex A) the user wants the definition to stay identical to the standard, even though the canonical print of the derived metamodel differs: the standard has alias nonterminals that the metamodel fuses, operator precedence given in prose, and constructs that differ only by context. One mechanism covers both cases.

Reading of "master" (Alfonso, 2026-12-05 23:26). The metamodel is the semantic source of truth: element identity, conformance of M1 models, viewpoint references, the semantics profile and JjSem texts all point at it. The EBNF text is master of its own form only (layout, comments, rule order, alias nonterminals). An edit to the text is an operation on the metamodel, computed as a delta and applied as operations (R-TXT-77).

## 2. Decisions

R-TXT-72. The EBNF text is the master of a metamodel defined through EBNF. R-TXT-16 and R-TXT-17 are superseded for such metamodels.

R-TXT-73. A metamodel built without text has the canonical print as its implicit text. The text is materialised and stored only when the user edits it. Until then nothing changes for existing projects, and persistence stays additive.

R-TXT-74. The parser is lossless: it keeps comments, layout, rule order and alias nonterminals, and it maintains a source map from every metamodel element and feature to the text spans it comes from.

R-TXT-75. An edit made on the metamodel from another editor is applied to the text as a local patch when its image in the text is unique (§4). The rest of the text is never reprinted.

R-TXT-76. When the image is not unique, the edit has one of three outcomes (§5): one question to the user, a pending edit pointing at the text, or an explicit local normalisation of the affected rule. Silent normalisation is forbidden.

R-TXT-77. An edit to the text re-derives the metamodel incrementally and preserves the identity of the elements it maps to, renames included, so models, viewpoints and diagrams that reference them do not break (§6).

R-TXT-78. Every divergence between the text and the canonical print of the derived metamodel is listed in a normalisation report, with its cause (alias fused, precedence reconstructed, rule inlined, locally normalised rule).

R-TXT-79. Each propagation, in either direction, is one undo step, as in R-TXT-67.

## 3. Lossless parse and source map

The parser produces a concrete syntax tree that keeps trivia (whitespace, comments) attached to tokens, so printing the tree without changes returns the input byte for byte. The source map records, for each metamodel element and feature, the production or the occurrence that defines it. One element may map to several spans (a class fused from several alias rules, an attribute that occurs in several alternatives). The number of spans is what decides whether an edit has a unique image.

The annotations already in the dialect (P1 reference type R-TXT-61, P2 bounds R-TXT-62, P3 inheritance R-TXT-68, operand bounds R-TXT-69) stay comments. They are part of the text and follow the same rule: patched locally, never reprinted.

## 4. Metamodel edits with a unique image

| Edit on the metamodel | Unique when | Patch on the text |
|---|---|---|
| Rename a class | the class maps to one production | rename the left-hand side and every reference |
| Delete a class | always | remove the production and its references; if a reference sits in a sequence, the sequence loses that element |
| Add a class | always | append a new production at the end of the rule group |
| Add a subclass | the superclass maps to one production | add an alternative to it, plus the P3 comment |
| Rename a feature | the feature maps to one occurrence | rename at that occurrence |
| Change multiplicity | the feature maps to one occurrence | change the EBNF operator and the P2 comment at that occurrence |
| Change reference type | the reference maps to one occurrence | change the P1 comment |
| Delete a feature | always | remove every occurrence |

Adding a feature is never unique: the metamodel does not record where in the sequence the new element goes. It always takes the question outcome of §5. This holds for natively defined languages too; today the forward generator makes this choice implicitly when it prints.

## 5. Edits without a unique image

The edit is ambiguous when the element maps to several spans (rename of a class fused from aliases, multiplicity change of a feature that occurs in several alternatives), when the position is missing (new feature), or when the span belongs to a reconstructed structure (an expression rule whose precedence came from the operator annotations).

Outcome 1, question. When one choice settles it (which alias to rename, after which element to insert, which occurrences to change), Jjodel asks it in the editor where the edit was made and applies the patch.

Outcome 2, pending. The metamodel edit is kept as pending and marked on the text at the spans involved. The user resolves it by editing the text. Until then the metamodel shows the edit as not yet reflected in the definition.

Outcome 3, local normalisation. On explicit request, the affected production alone is replaced by its canonical print and the edit is applied there. The normalisation report records it.

## 6. Text edits back into the metamodel

After each text edit the metamodel is re-derived from the changed productions only. Elements are matched to their previous identity through the source map, and identity follows the span, not the name. Typing over a name in place (the left-hand side of a production, or a feature label inside one) is a rename: the element keeps its identity and takes the new name. References to the old name elsewhere in the text are not changed silently; they show as unresolved, and the editor offers one action that updates all of them. When a production is removed and another added in the same edit (cut and paste, a block replaced at once), the new production is matched to the removed one by its body; a unique match is a rename, several candidates take the question outcome of §5, and no candidate is a delete plus an add. Parse errors leave the last valid metamodel in place and show the errors in the text editor, as for JjTL.

## 7. Acceptance

A1 (restated). For a text in canonical form, forward(inverse(G)) = G byte for byte. It now follows from R-TXT-74 and R-TXT-75 and is kept as a regression test.

A2 and A3 stand as in the spec of 2026-12-04.

A4. For any text G and any sequence of metamodel edits with a unique image, the text after propagation differs from G only inside the spans of the edited elements.

A5. For any sequence of text edits, including in-place renames of productions and features, metamodel element identities are unchanged, checked on the 23 fixtures and the 200 seeds.

A6. On a real grammar outside the canonical form (Verilog Annex A in the accepted notation), the normalisation report is complete: every difference between the text and the canonical print is listed with its cause.

## 8. Effect on what is on the trunk

`ebnfParse.ts` must become lossless and expose spans; today it is a parser for the printed dialect. `ebnfInverse.ts` keeps its role and adds the source map. `ebnfImport.ts` and `ui/EbnfImportDialog.tsx` stay as the way to create a metamodel from text, but the text is now stored with the metamodel instead of being discarded. The Textual tab, read-only today for the grammar, gains an editable EBNF editor (Monaco) for metamodels that have a text. The forward generator is unchanged; it becomes the canonical print used for R-TXT-73, A1 and local normalisation.

## 9. Open questions

Q1. Accepted notation. The spec of 2026-12-04 accepts only the printed dialect. Writing the Verilog definition as in the standard needs Annex A notation (braces and brackets as in the IEEE text, bold terminals rendered as quoted literals). Either the definition language admits that notation, or a front end converts it once and the converted text becomes the master. The second loses identity with the standard.

Q2. The preprocessor of Verilog sits outside the grammar. It is out of scope here; it needs its own decision if Verilog sources are to be parsed by the derived syntax.

Q3. Where a pending edit (outcome 2) is shown outside the text editor: in the class diagram only as a marker, or also in the Properties panel.
