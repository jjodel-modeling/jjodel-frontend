# Prompt for Claude Code: registry rows for R-TXT-72..96 and the answers to the EBNF identity discovery

Prompt-ID: P-2026-12-11-0041
Chat: C-2026-12-10-2336
Status: da eseguire
Lane: fast
Front: codegen
Depends: P-2026-12-10-2352 (discovery `docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md`, on the trunk)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Docs only. Two additions to `docs/decisions.md`.

1. The registry gap the discovery measured in its §5: none of R-TXT-72..96 has a row; they live in specs and prompts. Register each as a row, text and status taken from where it lives (`docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md` and its amendments, the specs and prompts of 2026-12-06 and 2026-12-08; find every source with a grep, and name it in the row). Do not invent a rule: an R-TXT number that no file defines gets no row, and the closing report lists it. Where Alfonso's ratification is written in the source (date and words), carry it; where it is not, the row says `provisional, unattended` and the report lists it for him.
2. Alfonso's answers to the seven questions of the discovery (§6), ratified on 2026-12-11 00:17 with «Ok alle raccomandazioni». One row each, R-TXT-109..115 in the order Q1..Q7 (check that the numbers are free; if not, take the next free block and say so in the report, because P-2026-12-11-0030 cites 109, 110 and 114). The text of each row is the `Recommended:` of its question, stated as a rule, with the section of the report as evidence.

Row header format, exactly (a free-text header breaks `docs-digest`): `- **R-TXT-109** (2026-12-11, ratified by Alfonso 2026-12-11 00:17 «Ok alle raccomandazioni», registered by P-2026-12-11-0041, evidence: measured, verified: none, reversible: trunk).` Anything else goes after the closing parenthesis. Copy the field order of the neighbouring rows for the provisional ones.

## DOVE

`docs/decisions.md` only, plus the log entry in the inbox the `log-entry` skill names and the Status of this prompt. No code.

## COME

- Read `CLAUDE.md` and the log first. Keep the registry's order and section conventions; add, never rewrite an existing row.
- Gates: `check:docs`, and `npx vitest run scripts/gates/__tests__/docsDigest.test.ts scripts/gates/__tests__/decisionsQuery.test.ts` (both must pass; they count rows, so update a count only if the test asks for the new total and say so).
- No subagents, no background tasks. One commit: `docs(decisions): R-TXT-72..96 and R-TXT-109..115 registered (P-2026-12-11-0041)`.
- Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md` (§5, §6); `docs/decisions.md` R-TXT-97..108 (format).
