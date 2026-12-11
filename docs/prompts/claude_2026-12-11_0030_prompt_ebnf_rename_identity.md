# Prompt for Claude Code: EBNF Apply, rename identity from the stored text (Phase 2, slice 1)

Prompt-ID: P-2026-12-11-0030
Chat: C-2026-12-10-2336
Status: eseguito 2026-12-11 · lane full · 54d6ccaa1, 7c7d816e0 · probe ALL GREEN (Tiny: rename, swap, head-only), checked by the session · log entry in docs/log-inbox/codegen.md
Lane: full (more than 3 files)
Front: codegen
Depends: P-2026-12-10-2352 (discovery `docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md`, on the trunk)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Make a name typed over in the EBNF text a rename of the element, with evidence, instead of a guess by structure. This is slice 1 of the Phase 2 the discovery proposes in its §7. Alfonso ratified the discovery's seven recommendations on 2026-12-11 00:17 («Ok alle raccomandazioni»); they are being registered as R-TXT-109..115 by P-2026-12-11-0041 in parallel. This slice implements two of them and prepares a third:

- R-TXT-109 (Q1). Rename evidence comes from a token comparison of the stored applied text (`_state.textEbnf`) with the edited text: a name token replaced in place, the tokens around it unchanged, is a rename of the element that token defines. Pure, so it survives drafts and closed tabs. Monaco decorations are out of this slice.
- R-TXT-110 (Q2). Two names swapped in the text are two renames (identity follows the position), applied through temporary names and shown in the preview as two renames.
- R-TXT-114 (Q6), in part. A pair the token comparison confirms is a rename. A pair only the structural match proposes stays as today in this slice; a tie that today becomes a silent deletion plus an addition surfaces as a row of the preview that says so. The toggle «treat as new» is a later slice.

The cases to turn green are the lost and misassigned ones the discovery measured (§2.2): T3, T4c, S1, T5, X4, H1, H2. Re-read the report, then the code: the report is a hypothesis.

## DOVE

List the touched files before editing (more than three). Expected, as the report's §7 lists them, minus the registry row:

1. `frontend/src/codegen/textual/ebnfInverse.ts`: return `occurrences`, element to the span of its defining occurrence (or its derivation source). Additive: an optional field on the result.
2. `frontend/src/codegen/textual/ebnfAnchors.ts` (new, pure): the token comparison of applied against edited text, giving rename pre-pairs for classes, features, enumerations and literals.
3. `frontend/src/codegen/textual/ebnfDelta.ts`: accept the pre-pairs before the match by name and structure; a tie surfaces in the preview instead of a silent deletion plus addition; literal renames.
4. `frontend/src/codegen/textual/ui/openTextualTab.tsx`: in `applyEbnf` only: renames through temporary names where a target name is taken (the swap), each rename verified to have taken before the next line runs, no string fallback for an unresolved reference type.
5. `frontend/src/codegen/textual/__tests__/ebnfAnchors.test.ts` (new).
6. `frontend/src/codegen/textual/__tests__/ebnfDelta.test.ts`: the cases above, written first and seen red, then green.

Docs: the log entry in the inbox the `log-entry` skill names, the Status of this prompt. No row in `docs/decisions.md` from this lane (P-2026-12-11-0041 writes them).

Out of scope: blocking an Apply on dangling uses (Q3), widening the R-TXT-94 confirmation (Q4), rewriting the JjSem text on a rename (Q5), the «treat as new» toggle, Monaco decorations; `TextualTab.tsx`; `frontend/src/model/opsem/`; every critical-zone file. `applyEbnf` writes on M2 through the L proxy as today (R-TXT-105): no new write path.

## COME

- Read first: `CLAUDE.md`, the log, the discovery report (§0, §2, §3, §7), R-TXT-97..108 in `docs/decisions.md`, the six files. Verify every new identifier with a global grep before introducing it.
- Order, so that a context ceiling loses nothing: (1) the red tests of file 6 and file 5, committed with the pure modules (files 1 to 3) once green: `feat(textual): rename identity on an EBNF Apply from the stored text (P-2026-12-11-0030)`; (2) `applyEbnf`, with a probe that applies a rename, a swap and a head-only rename on the Tiny language and reads the metamodel ids before and after (same ids, new names): `fix(textual): EBNF Apply renames through temporary names and verifies them (P-2026-12-11-0030)`; (3) one docs commit.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, `npm run test` on `src/codegen/textual` and `src/model/opsem`. Reds already on the trunk: `cascade`, `ebnfDelta` timeouts under whole-suite load (green alone), `lowerBound`, `dataManagerPicker`, `dcnToEsm`, `ebnfInverse` on seed 133; `check:codegen-lazy` on `ebnfDrafts.ts`; `check:docs` B and E. Note them, do not fix them. If `ebnfInverse` seed 133 turns out to be touched by file 1, say so and stop with a question.
- No subagents, no background tasks; one probe run per tool call; `git add <files>`; seal a handoff before the context ceiling, with the headings `## Decisions taken` and `## Evidence` exactly (no suffix).
- Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md`; `docs/discovery/discovery_2026-12-08_ebnf_editable_artifact.md`; `docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md` (R-TXT-77); `docs/decisions.md` R-TXT-97..108.
