# Textual: «New EBNF» opens the EBNF editor directly, no modal

Prompt-ID: P-2026-12-09-0655
Chat: C-2026-12-05-2352
Front: codegen
Lane: full (short read, tests first, fix; hard-stop for the visual GO)
Status: eseguito 2026-12-09 · lane ebnf-new-opens-editor · e8f6d1f32 · verifica visiva passata 2026-12-09 (chat, RC-23)
Depends: P-2026-12-08-2230 (merged, trunk d0dff2715)
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-09 06:53 («invece di aprire un modale come questo, aprire direttamente l'editor EBNF», on a screenshot of the «New EBNF» dialog)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-ebnfnomodal`, branch `ebnf-new-opens-editor`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status`
are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-09-0655 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`):
a question with a single recommendation inside this lane's perimeter is adopted (RC-21). No subagents, no background
tasks. One probe run per tool call. Commit as soon as the gates are green. Probe port 3021. No push, no merge. Time
limit 75 minutes. Decision rows in `docs/decisions.md` use only `verified: agent|none|probe`. Do not write the closure
commit before the chat's visual GO.

## WHAT

Amends R-TXT-102 (provisional). Today «New EBNF» in the dashboard opens a modal (`EbnfImportDialog`, mode new) with a
Language field, four source buttons (Empty, Template, From file, Paste), a Monaco box and Create. Alfonso wants no
modal: «New EBNF» creates the language at once and opens its EBNF tab.

1. «New EBNF» (dashboard «+ New» row and any other entry that today opens the dialog in mode new) creates a language
   with primary `ebnf`, an empty text and an empty metamodel, named with the existing next-free-name rule
   (`language_N`), and opens its EBNF tab focused in the editor. No dialog.
2. The sources move into the tab. While the text is empty, the editor shows an empty-state line inside the editor
   area: «Start typing, or insert a template · load from file» (Template opens a small menu with the template files of
   R-TXT-104; From file opens the file picker). Paste needs no control: the user pastes into the editor. The line
   disappears as soon as the text is not empty. Inserting a template or loading a file puts the text in the editor as a
   draft: it reaches the metamodel on Apply like any edit (R-TXT-93).
3. The language name is editable where the other artifacts are renamed (dashboard row, and the tab title if tabs of
   other artifacts allow it today; follow what exists, do not invent a new rename UI).
4. «Import from EBNF» (file or paste) keeps working: with a file it creates the language and opens the tab with the
   file text already applied (as today's import); with paste it opens the new tab empty and focused, and the user
   pastes. If after this the dialog has no remaining caller, remove it only if nothing else imports it; otherwise
   leave it unused and say so.
5. Undo: one undo after «New EBNF» removes the just-created empty language and closes its tab, if the existing undo of
   artifact creation does that for metamodels; otherwise match whatever «New metamodel» does.

## WHERE

`frontend/src/codegen/textual/ui/EbnfImportDialog.tsx`, `ui/openTextualTab.tsx`, `ui/EbnfTab.tsx`, the dashboard
component that holds «New EBNF» (`LeftBar.tsx` and the project page «+ New» of Metamodels; grep), template files of
R-TXT-104, and their tests. Read `docs/discovery/discovery_2026-12-08_ebnf_editable_artifact.md` first: it maps all of
these. Other files: list them in the closure before touching them.

## HOW

Short read (no separate discovery report needed beyond a short note appended to the 2026-12-08 discovery report under
a heading `## 2026-12-09 addendum`). Tests first: «New EBNF» creates a language with primary `ebnf` and empty text and
returns its id without any dialog; template insert and file load produce a draft, not an applied text; import from file
still applies. Then the change, design system tokens and Bootstrap Icons only, empty-state text 11px secondary colour,
no layout shift when the line disappears. Probe on port 3021, crops: dashboard right after a click on «New EBNF» with the
tab open and the empty state visible; the template menu open; the tab after inserting Tiny form 2 (out of step, delta
list). Report paths. Write the provisional row R-TXT-108 (amends R-TXT-102) in the closure material.

## REFERENCES

`docs/spec/claude_spec_2026-12-08_ebnf_editable_artifact.md` (R-TXT-90..96), `docs/decisions.md` R-TXT-98..107,
`CLAUDE.md`, `docs/PROTOCOL.md`.
