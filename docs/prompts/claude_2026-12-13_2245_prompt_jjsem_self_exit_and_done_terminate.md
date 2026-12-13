# Prompt for Claude Code: JjSem fragments, the self final drops its binder and `done` becomes the BPMN terminate end event

Prompt-ID: P-2026-12-13-2245
Chat: C-2026-12-13-2245
Status: da eseguire
Lane: fast (two views and their layout, no change to parser, desugaring or semantics)
Front: object-layer
Depends: none
Request: Alfonso, 2026-12-13 22:21 and 22:28 (his words: dentro un montage, qui frammento i riferimenti al while per esempio possono essere impliciti e «final(w)» si può omettere; la differenza tra done e final, è che done è la fine del programma; va bene la tua distinzione)

## COSA

Two notation changes in the JjSem views, both ratified by Alfonso.

1. **The self final has no binder in its caption.** Inside a fragment the construct is the only one in scope, as in a Montages montage where I and T need no name. The text already writes the self exit bare (`final`, `initial`); only the Fragments view adds the binder, producing captions like `final(w)`. The caption of the final of the fragment itself becomes `final`. Exits of children stay qualified everywhere (`final(x.body)` in the text and in wiring labels), because there the slot is a real choice. Named exits already show their bare name (`opsemFragments.ts` line 570); this makes the plain final consistent with them.
2. **`done` is drawn as the BPMN terminate end event, not as a bull's eye.** `final` ends one construct and is wired by the owner; `done` ends the whole run. Today both are the same UML bull's eye (R-OPS-42 on the frame card, R-OPS-43 in the Model view), distinguished only by the caption. From now on: `final` stays the UML final node (thin ring, dot, gap between them); `done` is a circle with a thick border and a filled disc inside (BPMN terminate end event), caption `done` kept, on the frame card of the Fragments view and in the Model view. Where `done` is a pill today (inside a fragment with a binder, `fragNodeClass('done')`), it stays a pill.

## DOVE

- `frontend/src/model/opsem/opsemFragments.ts` (the two sites whose label is built as `${end.attr}(${binder})`, lines 491 and 571 on the trunk at `504892201`)
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts` (`fragDoneAsEye`, `doneEyeClass`, `eyeSize`, the sizes of the done node)
- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` (the `done` bull's eye of the frame card, about line 713, and of the Model view, about line 405)
- `frontend/src/codegen/textual/ui/OpsemGraphView.scss` (the `&__final` block, about line 442)
- tests under `frontend/src/model/opsem/__tests__/` and `frontend/src/codegen/textual/ui/__tests__/` that pin the old captions or the done classes (say which and why)
- `docs/decisions.md` (two new rows, see Docs)

`OpsemGraphView.tsx` is over 1100 lines: do not read it whole. Grep for `fragDoneAsEye`, `doneEyeClass`, `OPSEM_DONE`, `final-ring` and read windows of 30 to 50 lines. Same for `opsemFragLayout.ts`. More than three files beyond this list: stop and ask. Critical zone: none. Check every path and line on the tree before using it.

## COME

Read first: `CLAUDE.md`; rows R-OPS-30, R-OPS-38, R-OPS-40, R-OPS-42, R-OPS-43 in `docs/decisions.md`.

- **Captions.** The caption of the plain final of a fragment is the literal `final`. The tooltip keeps saying who wires it (today: `final: <label>, wired by the fragment of the owner of <binder>`), so the binder stays reachable on hover. No other label changes: a wiring label `final(x.f)` stays as it is. The card width is computed from the caption (`eyeSize(n.label)`), so cards can get narrower: that is expected, and the pinned sizes in `opsemFragLayout.test.ts` are updated with the new literal numbers, each change listed in the report.
- **Terminate.** A pure helper in `opsemFragLayout.ts` returns the class string of the terminate (with and without the current state), replacing or wrapping `doneEyeClass`; the JSX only renders it. The terminate has one circle with a stroke at least twice the stroke of the bull's eye ring and a filled disc inside it, no visible gap ring of the bull's eye kind; same outer radius as the bull's eye (`EXIT_R`), so arcs ending on `done` keep their end points. The current state of `done` at the end of a run stays visible on the terminate. Before introducing a class name, grep the whole `frontend/src` to check it is free; do not rename existing classes (`opsem-graph__final-ring`, `opsem-graph__final-dot` and the `--done` modifiers keep their meaning for the final).
- **Text.** No change to the JjSem text, the parser, the desugaring or `opsemPatch.ts`.

Tests:
- the plain final of every fragment of `tiny2.frag.opsem`, `tiny3` and `tiny4` has caption `final`; a named exit keeps its name; no caption contains `(`;
- `done` on a frame card and in the Model view gets the terminate class; inside a fragment with a binder it is still the pill;
- the final of a card never gets the terminate class;
- the updated pinned sizes.

Three mutations, each applied, seen red on a named test, and reverted: the caption of the final keeps the binder; the final drawn as the terminate; `done` on a frame drawn as the bull's eye again.

Probe in the app, after the code is committed, by DOM measures, on the tiny2 project with `tiny2.frag.opsem`, at the two column widths the earlier probes used:
- Fragments view: the final of the `While` card has caption `final` and a ring plus a dot; its tooltip names the owner of the binder; the card `Program` has `done` as one thick-stroked circle with a filled disc and the caption `done`; the arcs into `done` end within 2 px of its outer circle;
- Model view: `done` is the terminate with its caption; no label overlaps it;
- a run of `gcd2.tiny` to its end: `done` has the current state in the Model view and on the frame card; no final of a fragment has it.

Crops under `docs/discovery/crops/`: `jjsem_self_final_caption.png` (the `While` card), `jjsem_done_terminate_frame.png` (the card `Program`), `jjsem_done_terminate_model.png` (the end of the Model view at the end of the run). One attempt per crop. The chat looks at them after the lane.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui src/codegen/textual/__tests__/semanticsLint.test.ts`. Not the whole suite, not `ebnfDelta`. No subagents, no background tasks; commit as soon as the gates are green; one probe run per tool call.

Docs, two rows appended to `docs/decisions.md` after the last R-OPS row (check the next free numbers, expected R-OPS-44 and R-OPS-45):
- the first, header `(<today>, ratified by Alfonso 2026-12-13 22:28, registered by P-2026-12-13-2245, evidence: read, verified: probe, reversible: trunk).` It quotes his words (dentro un frammento i riferimenti al while possono essere impliciti e «final(w)» si può omettere) and says: inside a fragment, references to the construct itself are implicit, as in Montages; the text already writes them bare (`initial`, `final`, raised exit names); the Fragments view captions the self final `final`; references to children stay qualified (`final(x.f)`); views where several instances appear together keep the qualifier.
- the second, header `(<today>, ratified by Alfonso 2026-12-13 22:28, registered by P-2026-12-13-2245, evidence: read, verified: probe, reversible: trunk).` It quotes his words (la differenza tra done e final, è che done è la fine del programma) and says: `final` ends a construct and is wired by its owner, drawn as the UML final node; `done` ends the run, drawn as the BPMN terminate end event (thick circle, filled disc, caption `done`) on the frame card and in the Model view; it supersedes the drawing of `done` in R-OPS-42 and R-OPS-43, which Alfonso amended himself; the pill of `done` inside a fragment with a binder is unchanged.

Append to R-OPS-42 and R-OPS-43 one line each: `Drawing of done superseded by R-OPS-45 (P-2026-12-13-2245).` (use the real number). Do not amend any other ratified row.

Log entry through the inbox of the log-entry skill.

Commits, one per step, `git add` of the specific files only, never `git add .`: captions with their tests; the terminate helper, view and SCSS with their tests; the decision rows; crops and log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and commit it alone.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-13-2245 . session <id>]`. Then: the class names added, the cards whose size changed (old, new), the probe table (expected, found), the crops written, test counts (before, after), the three mutations with the test that caught each, the shas. Close with `Decisions taken (unattended)` and `Decisions awaiting Alfonso`, then the line `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

- `docs/decisions.md` rows R-OPS-30, R-OPS-38, R-OPS-40, R-OPS-42, R-OPS-43
- `docs/prompts/claude_2026-12-13_0015_prompt_jjsem_done_bullseye.md` (the bull's eye of `done`, its probe and crops)
- BPMN 2.0, terminate end event; UML 2.5, final state
