# Textual: the EBNF as an editable artifact, «New EBNF» in the project dashboard

Prompt-ID: P-2026-12-08-2230
Chat: C-2026-12-05-2352
Front: codegen
Lane: full (Phase 1 discovery, hard stop only if a question has no single recommendation; Phase 2 in cascade)
Status: eseguito 2026-12-08 · lane ebnf-editable-artifact · 3a45f835a · verifica visiva passata 2026-12-08 (chat, RC-23)
Depends: none (P-2026-12-08-2216 runs in parallel on the LL(1) check, see Scope)
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-08 22:19 and «vai» at 22:26
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-ebnfedit`, branch `ebnf-editable-artifact`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-08-2230 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`):
a question with a single recommendation inside this lane's perimeter is adopted (RC-21) and recorded in the closure.
No subagents, no background tasks. One probe run per tool call. Commit as soon as the gates are green. Probe port 3020.
No push, no merge. Time limit 120 minutes. Read large files by sections (grep first). If the context ceiling
approaches, write the handoff with exactly the six plain headings (`## Task`, `## Scope`, `## Decisions taken`,
`## Evidence`, `## Current diff`, `## Remaining checks`). Do not write the closure commit before the chat's visual GO.

## WHAT

Implement the amendment `docs/spec/claude_spec_2026-12-08_ebnf_editable_artifact.md` (R-TXT-90..96, acceptance
A1..A6). In short: «New EBNF» in the project dashboard creates a language with primary artifact `ebnf` (R-TXT-80)
from an empty text, a template (expression grammar, Tiny form 2) or a file; «Import from EBNF» becomes that same
command with a file or pasted text as source; the EBNF opens in an editable Monaco tab saved with the project; text
edits reach the metamodel only on Apply (or save) after a delta preview; deletions of referenced elements ask for
confirmation; out-of-step state is shown; one-step undo of an Apply.

## WHERE

Start from `frontend/src/codegen/textual/` (`ebnfImport.ts`, `ebnfInverse.ts`, `syntaxRecord.ts`,
`ui/EbnfImportDialog.tsx`, `ui/openTextualTab.tsx`, `ui/TextualTab.tsx`, `ui/textualMonaco.ts`, `ui/useSyntaxDraft.ts`)
and the project dashboard component that lists the project's artifacts and its «New» menu (find it with grep).
The text-as-master machinery of `claude_spec_2026-12-05_ebnf_text_as_master.md` (source map, delta on text edits,
rename keeps identity) is the base: reuse it, do not write a second delta engine.

## Scope

P-2026-12-08-2216 (worktree `~/jjodel-w-ll1min`) is changing the LL(1) check and the parser's handling of optional
parts. Do not edit the LL(1) check or the parser core; if a change there is needed, record it as a question with a
recommendation and work around it. Files outside the textual UI, the textual import/inverse modules, the dashboard
and their tests: list them in the discovery report before touching them. Critical zone (`useJjomSync.ts`,
`canvasToJjom.ts`, `portDistribution.ts`): not expected; if needed, Layer Impact Report first (RC-30 standing go-ahead
applies).

## HOW

Phase 1 (read-only). Map: how import creates the language and stores text, source map, syntax record and `primary`;
where the dashboard «New» menu lives and how a new artifact is registered and saved; what the Text tab already does
on edit (live delta or not); how undo works for metamodel edits; what references a class (instances, viewpoints,
JjSem rules) and how to count them for R-TXT-94. Save the discovery report as
`docs/discovery/discovery_2026-12-08_ebnf_editable_artifact.md` (obiettivo, file letti con path completi, findings,
dipendenze e rischi, domande aperte con `Recommended:`). The hard stop of Phase 1 is not complete until the report is
written. Continue into Phase 2 when every question has a single recommendation.

Phase 2. Tests first for A1..A5 (unit and integration where the codebase has them; A6 is the existing suite). Then
the implementation in small commits (`feat:`/`fix:`/`test:`, English, one line), each green on `npm run build` and
the textual tests. Template texts live as files next to the existing fixtures, not inline strings. UI: dashboard entry
labelled «New EBNF», source chooser (Empty, Template, From file, Paste) in one small dialog; Apply button and the
out-of-step indicator in the text tab toolbar; delta preview as a compact list (added / renamed / changed / deleted);
design system tokens only, Bootstrap Icons only, no layout shift. Before the closure, probe on port 3020 and save
crops of: dashboard «New» menu, the source dialog, the text tab with a pending delta, the deletion confirmation.

Closure: update `docs/claude-code-log.md`, flip Status, report the shas, the decisions adopted as recommended, the
crops' paths and any question left for Alfonso.

## REFERENCES

`docs/spec/claude_spec_2026-12-08_ebnf_editable_artifact.md`, `docs/spec/claude_spec_2026-12-06_primary_artifact_per_language.md`,
`docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md`, `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`,
`CLAUDE.md`, `docs/PROTOCOL.md`.
