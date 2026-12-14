# JjSem Fragments view: arrow to the test, rule lines out of the card, no `final` captions

Prompt-ID: P-2026-12-14-1330
Chat: C-2026-12-14-1317
Front: object-layer
Lane: full (Phase 1 discovery read-only, hard stop; Phase 2 after the chat's GO)
Status: da eseguire
Request: none (chat C-2026-12-14-1317 runs in a cloud session whose claude.ai URL is not known to it)
Authorization: Alfonso, chat C-2026-12-14-1317, 2026-12-14 13:22 («procedi in /lane auto»), on three remarks about the card of `IF i` in the Fragments view: (1) the line from `i` to `eval(i.cond)` should be an arrow; (2) the rule lines ⑤ ⑥ under the card are not needed; (3) the `final` captions on the arcs into the bull's eye are not needed. His «procedi» covers amending the rows that fixed the current rendering (R-OPS-28 for the unarrowed line to the pill, R-OPS-24 for the rule lines, and the row that labels exit arcs with the exit's name): record each amendment as a new R-OPS row that cites this request, never by editing the old row.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsem-trims`, branch `jjsem-fragment-trims`, at `d7941c8a4` (the trunk's merge of `jjsem-open-heads`, P-2026-12-14-1311, whose lane exited at its hard stop) plus the commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-14-1330 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`). No subagents. Long commands in the foreground through `node scripts/run-quiet.mjs`. No push, no merge. Time limit 90 minutes. Probes write to files and print summaries only. Commit with `git add <files>`, never `git add .`. If the context ceiling comes close, write the handoff with the six standard headings and stop.

## COSA

Three changes to the card of a fragment (Fragments view) and, where it draws the same things, to the Model view.

1. **Arrow to the test.** The edge of kind `test` (from a position to the pill of its test) gets the card's arrowhead like every other solid arc. The pill keeps its shape and the two branches keep `true` and `false`. The pill must still read as a pseudo-node, not a position: propose in the report one of (a) the pill as now, (b) the pill with a dashed border, (c) a UML choice diamond with the expression beside it, with a crop of each on the `IF i` card, and a `Recommended:` line. Default in Phase 2 if the chat says nothing else: (b).
2. **No rule lines under the card.** The block of rule lines (⑤ `i -> test ...`, ⑥ ...) leaves the card. The numerals stay on the solid arcs. Hovering an arc with a numeral shows the rule's text (native SVG `<title>` is enough; no new dependency), and the existing highlighting by `hotOf` keeps working from the arc. If the textual editor is open beside the view, a click on the numeral reveals the rule's line in Monaco (reuse whatever link the rule lines have today; if none exists, report it and skip the click).
3. **No `final` captions.** Arcs into the fragment's final (the dashed exit arcs) carry no label, and the bull's eye of `final` has no caption under it. `done` keeps its own symbol and caption (R-OPS-42/43 unchanged). Named exit points (`exitPointClass('card')`) keep their names: only the unnamed `final` loses the text. Resize `eyeSize` accordingly so the layout does not leave the caption's room.

**Phase 1 also answers** (report only, no code): whether the grammar already lets one rule carry both branches, `i -> test eval(i.cond) { true -> i.then; false -> i.else }`; if it does, which fixtures (`tiny2..4.frag.opsem`) and examples still write the two-rule form, and what changes in rule numbering if they are merged. Alfonso's direction is that the text should show one rule with two branches, as the card already does; Phase 2 does not touch the grammar or the fixtures unless the chat's GO says so.

## DOVE

Start from `frontend/src/codegen/textual/ui/opsemFragLayout.ts` (edge kinds, `markerEnd` of a card, `eyeSize`, `fragNodeClass('exit')`, the rule-line block and `ruleNumeral`), its test `__tests__/opsemFragLayout.test.ts`, the view that renders the card and the Model view, and their SCSS (`opsem-graph__*`, `opsem-frag__*`). `frontend/src/model/opsem/` only for reading in Phase 1. Before adding any class, marker id or identifier, grep the codebase for it.

## COME

Phase 1: read, measure, crop the `IF i` card of Tiny as it is now, write the discovery report to `docs/discovery/discovery_2026-12-14_jjsem_fragment_trims.md` (objective, files read with full paths, findings, risks, open questions), commit only the report, then stop with `Outcome: hard-stop`.

Phase 2 (after GO): one commit per change (three), each with its test update; then the new R-OPS rows, the log entry in `docs/claude-code-log.md`, crops of the `IF i` and `WHILE` cards and of the Model view at the end, the Status flip. Gates: typecheck, the opsem tests, build, as the trunk runs them. Nothing outside the files above without asking.

## RIFERIMENTI

R-OPS-24, R-OPS-28, R-OPS-42, R-OPS-43; P-2026-12-13-2325 (arrowhead marker per card); P-2026-12-14-0015 (label anchoring); P-2026-12-14-1311 (open heads, merged before this lane).
