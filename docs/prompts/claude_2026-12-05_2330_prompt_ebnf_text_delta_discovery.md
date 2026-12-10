# Prompt for Claude Code: discovery, incremental delta from an edited EBNF text to its metamodel

Prompt-ID: P-2026-12-05-2330
Chat: C-2026-12-05-2244
Status: superseded 2026-12-10 by P-2026-12-10-2352 (the state-based delta landed with P-2026-12-08-2230; anchors and co-evolution moved there)
Lane: full (Phase 1 discovery, read-only)
Front: codegen (textual)
Depends: P-2026-12-05-1420 (the text-as-master amendment spec must be on the trunk; if `docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md` is missing, stop with `Outcome: blocked`)
Request: none (Alfonso's words kept locally by lane-run)

## COSA

Read-only discovery for R-TXT-77 of the text-as-master amendment: an edit to the EBNF text re-derives the metamodel incrementally and preserves the identity of the elements it maps to. No code, no tests, no edits outside the discovery report.

Alfonso clarified on 2026-12-05 (23:26) how the amendment must be read, and the discovery works under this reading. The metamodel is the semantic source of truth: element identity, conformance of M1 models, viewpoint references, the semantics profile and JjSem text (module `model/opsem`) all point at it. The EBNF text is master of its own form only: layout, comments, rule order, alias nonterminals, so that a standard grammar can stay identical to its original. An edit to the text is therefore an operation on the metamodel, computed as a delta and applied as operations.

The design to evaluate, not to take for granted:

1. State-based computation. Parse the edited text, run the inverse to get a candidate metamodel, compare it with the current one. Text edits carry no semantic operations, so no operation log is reconstructed from keystrokes.
2. Identity from span anchors. Before an edit, the spans the forward printer already knows (`concreteGrammarEbnfSpans`) are anchored as Monaco decorations, which follow the edits; after the edit each surviving span says which element its text came from. Typing over a name inside an anchored span is a rename of that element. Matching by name and structure is only the fallback for text without anchors (new or pasted).
3. Delta as a difference model, in the metamodel-independent representation of Cicchetti, Di Ruscio and Pierantonio (JOT 2007): Added, Deleted and Changed variants derived from JjOM.
4. Operation-based application. The delta becomes a sequence of LModel/JjScript operations, shown as a preview, applied as one undo step (as `ebnfImport.ts` already does for the import).
5. Co-evolution classification (Cicchetti et al., EDOC 2008): non-breaking, breaking and resolvable, breaking and unresolvable, deciding what happens to conforming M1 models and to JjSem texts that name metaclasses or features.

## DOVE

Read only. Expected starting points (confirm, list every file read with path and line ranges):
`frontend/src/codegen/textual/concreteGrammar.ts`, `syntaxForm.ts`, `ebnfParse.ts`, `ebnfInverse.ts`, `ebnfImport.ts`, `ui/EbnfImportDialog.tsx`; the Monaco text tab and its decorations; LModel and the operations the import uses; how undo groups a batch; `frontend/src/model/opsem/` for references from JjSem text to metaclasses and features; the Tiny fixture and the `gcd` model.

Write exactly one file: `docs/discovery/discovery_2026-12-05_ebnf_text_delta.md`.

## COME

Answer, with evidence from the code:

1. Source map. Does the forward printer give a span for every element and feature, including features that occur in several alternatives and classes fused from alias rules? What is missing for a full source map as R-TXT-72 requires?
2. Lossless parse. Is `ebnfParse.ts` lossless today (trivia, comments, order, aliases)? If not, how far is it, and can anchors work before it is?
3. Anchors. Can Monaco decorations carry element ids across arbitrary edits (typing, cut and paste, undo in the editor)? Which edits destroy an anchor, and how is that detected?
4. Matching. Specify the fallback for unanchored text (name, then body structure): one candidate is a rename, several lead to the question of the amendment's §5, none is delete plus add. Estimate on Tiny how often the fallback is reached for realistic edits.
5. Difference model. Does JjOM already offer anything to represent differences? Sketch the derived Added/Deleted/Changed metaclasses for JjOM and where they would live.
6. Application. Which LModel operations cover each difference kind (add/remove class, feature, literal, supertype; rename; change type, bounds, multiplicity)? Can all of them go in one undo step? Which are missing?
7. Co-evolution. Classify every difference kind for M1 models and for JjSem texts. Walk five concrete edits on the Tiny grammar against the `gcd` model and the Tiny semantics text (rename a production, add an alternative, remove a feature, change a bound, move a rule) and report the outcome of each.
8. Risks, and open questions for Alfonso, each with `Recommended:`.

Discipline: no subagents, no background tasks; read-only except the report; commit the report alone with `git add docs/discovery/discovery_2026-12-05_ebnf_text_delta.md`, subject `docs(discovery): incremental delta from EBNF text to metamodel (P-2026-12-05-2330)`; log entry as the harness requires; flip Status in this prompt in the same docs commit. Hard stop after the commit: Phase 2 needs a new prompt. Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md` (R-TXT-72..79, R-TXT-77 above all), `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` (A1..A3, losses L1..L14), `docs/discovery/discovery_2026-12-04_ebnf_import.md`, `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md`.
