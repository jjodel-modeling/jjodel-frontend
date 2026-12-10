# Prompt for Claude Code: discovery, identity and co-evolution on an EBNF Apply (what R-TXT-77 still lacks)

Prompt-ID: P-2026-12-10-2352
Chat: C-2026-12-10-2336
Status: eseguito 2026-12-10 · lane full Phase 1 · report docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md · log entry in docs/log-inbox/codegen.md
Lane: full (Phase 1 discovery, read-only)
Front: codegen
Depends: P-2026-12-08-2230 (`ebnfDelta.ts` and the EBNF Apply, on the trunk)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Read-only discovery. It supersedes P-2026-12-05-2330, which was written before the delta existed and was never run.

What changed since that prompt: P-2026-12-08-2230 built the delta from the last applied EBNF text to the edited one (`frontend/src/codegen/textual/ebnfDelta.ts`): state-based, matching by name and then by structure (R-TXT-98, provisional), applied on Apply with a preview, the R-TXT-94 confirmation and property changes through the L proxy (R-TXT-105). Its header says: no anchors, that part «stays for its lane». So questions 4, 5 and 6 of P-2026-12-05-2330 (matching fallback, difference model, application) are answered by code on the trunk. Do not answer them again: read the code and build on it.

The reading that still binds (Alfonso, 2026-12-05 22:15 and 23:26; 2026-12-06 for the primary artifact): the metamodel carries identity, conformance of M1 models, viewpoints and the JjSem text; an edit to the EBNF text is an operation on the metamodel; **a rename typed in the text keeps the identity of the element**.

Three things are open, and this discovery answers them with evidence:

1. **Where the state-based match loses or misassigns identity.** List the edit scripts for which `ebnfDelta` gives a deletion plus an addition where the user renamed, or pairs the wrong elements. At least: a class renamed and one of its features changed in the same Apply; two classes renamed in one Apply; a class renamed while a new class with overlapping features is added; a feature renamed and retyped; two names swapped. On `tiny2.ebnf` and on `expr.ebnf` (the fixtures under `frontend/src/model/opsem/__tests__/fixtures/`). Measure, do not only read: a scratch test file is allowed while you work, provided it is deleted before the commit and `git status --short` shows the report alone.
2. **Whether anchors would decide those cases, and what they cost.** With the EBNF primary, the text is written by the user and stored (`_state.textEbnf`), so spans must come from parsing the applied text, not from the forward printer. Does `ebnfParse.ts` or `ebnfInverse.ts` keep, per class, feature, enumeration and literal, the span of its defining occurrence? What is missing? Can Monaco decorations carry element ids across typing, cut and paste of a rule, replace-all and editor undo, and which of these destroy an anchor, detectably? Drafts outlive a closed tab (`ebnfDrafts.ts`) and decorations do not: how would anchors survive? State the smallest design that makes a typed-over name a rename with certainty, and say for which cases of point 1 it is not enough.
3. **Co-evolution on Apply.** What happens today, after an Apply, to the M1 models that conform to the metamodel, to the JjSem text stored on it (it names classes and features; module `frontend/src/model/opsem`), to the syntax record and to viewpoints. What does the R-TXT-94 confirmation count as «referenced»: does it see a JjSem text that names a deleted or renamed class? Classify each delta kind (added, renamed, changed, deleted) per element kind as non-breaking, breaking and resolvable (say by which mechanical rewrite), or breaking and unresolvable, for M1 models and for JjSem texts. Walk five edits of `tiny2.ebnf` against `gcd2.tiny` and `tiny2.opsem` and report the outcome of each as the code stands: rename a production (`While` to `Loop`), add an alternative, remove a feature (`else` of `If`), change a bound, move a rule.

Side finding to report in a short table: which of R-TXT-72..96 have a row in `docs/decisions.md` and which live only in a spec or a prompt (R-TXT-80 and R-TXT-90 are cited by lanes and missing from the registry).

## DOVE

Read only. Starting points (confirm; list every file read with path and line ranges): `frontend/src/codegen/textual/ebnfDelta.ts`, `ebnfDrafts.ts`, `ebnfInverse.ts`, `ebnfParse.ts`, `ebnfImport.ts`, `ui/openTextualTab.tsx` (`applyEbnf`), the EBNF tab and its Monaco setup in `ui/TextualTab.tsx` (grep windows, not the whole file), `frontend/src/model/opsem/opsemCheck.ts` and `opsemCompile.ts` for how a JjSem text resolves class and feature names, the tests of `ebnfDelta`, `docs/discovery/discovery_2026-12-08_ebnf_editable_artifact.md`, `docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md` (R-TXT-72..79), `docs/decisions.md` R-TXT-80..108.

Write exactly one file: `docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md`. It opens with `## 0. Answer in brief`, tags every claim as read, measured or worked, and closes with the questions for Alfonso, each with a `Recommended:`, and with a proposal for the first Phase 2 slice (fewer than ten files).

## COME

- Read `CLAUDE.md` and `docs/claude-code-log.md` first. Every assertion of absence carries a positive control in the same command.
- The 11 red tests on the trunk include `ebnfDelta` ones: say which, and whether they bear on point 1 (they fail under machine load when run with the whole suite; run them alone before concluding).
- No subagents, no background tasks. No edits outside the report, the log entry and the Status lines. Commit with `git add` of those files only, subject `docs(discovery): identity and co-evolution on an EBNF Apply (P-2026-12-10-2352)`. Hard stop after the commit: Phase 2 needs a new prompt.
- Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/prompts/claude_2026-12-05_2330_prompt_ebnf_text_delta_discovery.md` (superseded; its points 2 and 5 of the design, anchors and co-evolution, are what is carried here); Cicchetti, Di Ruscio, Pierantonio, difference models (JOT 2007) and co-evolution classification (EDOC 2008), as that prompt cites them; `docs/discovery/discovery_2026-12-04_ebnf_import.md`.
