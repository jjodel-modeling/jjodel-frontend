---
title: The EBNF as an editable artifact, created from the project dashboard
status: draft, direction ratified by Alfonso on 2026-12-08 22:19 («l'EBNF come primary artifact deve essere editato e non semplicemente importato, nella dashboard di progetto devo poter creare una nuova EBNF»), details R-TXT-90..96 written by the chat and approved with «vai» at 22:26
target: 3.3 beta (the version in development; the import of 2026-12-04 is already in 3.3)
amends: claude_spec_2026-12-04_ebnf_to_metamodel_import.md, claude_spec_2026-12-05_ebnf_text_as_master.md, claude_spec_2026-12-06_primary_artifact_per_language.md
---

# The EBNF as an editable artifact, created from the project dashboard

## 1. What changes

R-TXT-80 lets a language declare the EBNF as its primary artifact. Today the only way to get such a language is
«Import from EBNF»: the text comes from outside and the metamodel is derived once. A primary artifact that can only be
imported is a file kept elsewhere, so the designer edits it outside Jjodel and imports again. This amendment makes
the EBNF a first-class artifact of the project: created from the dashboard, edited in Jjodel, applied to the derived
metamodel as a delta.

## 2. Decisions

R-TXT-90. «New EBNF» in the project dashboard creates a language whose primary artifact is `ebnf` (R-TXT-80): the
EBNF text and its derived metamodel are created together. It never creates a loose EBNF file without a language.
The new language starts from one of three sources: empty, a template (at least an expression grammar and Tiny form 2,
`frontend/src/model/opsem/__tests__/fixtures/tiny2/tiny2.ebnf`), or a file. An empty text gives an empty metamodel.

R-TXT-91. «Import from EBNF» stops being a separate path: it is «New EBNF» with a file as source (or pasted text).
Whatever the entry point, the result is the same kind of language, with the text stored as the primary artifact and
its source map and syntax record (R-TXT-72..79) in place.

R-TXT-92. The EBNF of a language with primary `ebnf` opens in an editor tab (Monaco, the dialect Jjodel emits,
R-TXT-62 included) that is editable and saved with the project. The dashboard card of a language shows which artifact
is primary.

R-TXT-93. Edits to the text do not reach the metamodel on every keystroke or on every valid parse. The editor shows
diagnostics and, when the text parses, a preview of the delta (elements added, renamed with identity kept, changed,
deleted). The delta is applied on Apply (and on save, which applies first). Reason: a text being typed is often
transiently broken or incomplete, and applying it live would delete and recreate elements, losing identity, viewpoints,
M1 instances and JjSem rules that refer to them.

R-TXT-94. A delta that deletes an element referenced elsewhere (instances, viewpoints, JjSem rules, other languages)
asks for confirmation and lists what will be lost. Without confirmation nothing is applied.

R-TXT-95. While the text does not parse, or parses but has not been applied, the metamodel stays at the last applied
state and the tab shows that text and metamodel are out of step. Undo of an Apply is one step.

R-TXT-96. For a language with primary `metamodel` the same editor is used; its text is derived and an edit there
applies as a delta under R-TXT-81 (form only is master). Only the conflict rule differs, the editor does not.

## 3. Acceptance

A1. From the dashboard, «New EBNF» with each of the three sources gives a language with primary `ebnf`, an editable
text tab and a metamodel equal to what the current import gives on the same text.
A2. Typing a grammar from empty, with Apply only at the end, gives the same metamodel as importing the final text.
A3. Breaking a rule and applying asks for confirmation when the rule's class has instances or viewpoint references;
cancelling leaves the metamodel unchanged.
A4. A rename in the text, applied, keeps the element's identity (R-TXT-75 as amended on 2026-12-05 22:15).
A5. Save, reload: text, primary flag and metamodel come back as saved; text and metamodel in step.
A6. Tiny form 2 round trip and the existing textual tests still pass.
