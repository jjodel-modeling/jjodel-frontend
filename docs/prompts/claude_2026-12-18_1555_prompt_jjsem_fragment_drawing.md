# Prompt for Claude Code: JjSem Fragments view, the new drawing

Prompt-ID: P-2026-12-18-1555
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-18 · lane object-layer · 1b0f0512d · verifica visiva non applicabile (probe ALL GREEN, crops jjsem_fragment_drawing_*.png read by the lane; Alfonso not yet) · open: fragmentLayout kept, TODO: cleanup (26 shape tests still call it); the rules-form crop: settled by P-2026-12-18-2335 (it drew the derived cards; the open point came from comparing the wrong files)
Lane: full (single phase: discovery P-2026-12-17-2347, slice B1)
Front: object-layer
Depends: R-OPS-73..78, P-2026-12-17-2347 (sections 6 to 8), P-2026-12-18-1351 (band), P-2026-12-18-1352 (router)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-18 13:48 («decidi tu», on the chat's proposal of 11:35: this lane runs, and the chat stops before its merge for his decisions on the rows) and 15:48 («prosegui»). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragdraw`, branch `jjsem-fragment-drawing`, cut from the merge of the router into the trunk, the band included; this prompt is its next commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-18-1555 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Ports 3000, 3001, 3003 are Alfonso's. Time limit 150 minutes over all the sessions. Commit after each green step below: a context ceiling is expected, and it must lose nothing. Commit subjects at most 72 characters without the `(P-...)` suffix. The Status line is flipped by editing it in the prompt file. In a handoff the headings are bare and exact (`## Decisions taken`, nothing after), `Base:` is a full sha, `handoff.diff` is exactly `git diff --binary <Base>`.

## COSA

The cards of the Fragments view are drawn as `docs/design/jjsem-fragments-visual/main.html` and `notation.html` (render them with playwright first), and stay editable as today. The language, the compiler, the Model view and the text do not change.

1. **White node**: what it does. `C c -> test e {...}`: one node with the text of `e`. A step with no test and no guard whose effects always happen (Assign): one node with the effects. A position with guarded steps (no test): one node with the binder name, guards on the arcs (no fixture is left in this case but the old semantics are: they must read well).
2. **Grey node** with the submachine mark: a slot of the control class. A list slot: one node with its multiplicity beside it, from the metamodel bounds; first, element, following and last are gone. When a fragment traverses its list in an unusual way (an arc that one node cannot say), the card falls back to today's drawing of the list for that slot, and the final message lists where this happens in the repo.
3. **Connector**: a small empty circle where two or more arcs leave the same part.
4. **Arcs**: outcomes `true` and `false` with no brackets; guards `[g]`; effects `/ e`; `[else]`. On `x.f ?? T` two arcs: `... & x.f != null` and `... & x.f = null` (R-OPS-74). An arc out of a part with no guard has no label. All solid. No rule number: number and line of the text in the tooltip.
5. **No self node** when no arc touches it (Compound). Final, `done`, entry and ghosts as today.
6. Positions and routes from `opsemFragRoute.ts`. The old layout code that nothing uses any more goes away in the last commit, with the list of what went.
7. **Rules form** (derived, read-only cards): the same shapes where they can be told; nothing lost: an arc that the new syntax cannot say is drawn with today's label.

## The edit bar (R-OPS-55..62 stand)

- The white node answers for the position and for its test or effects: the bar offers the union, accelerators unchanged.
- The connector selects `final(x.f)`: add an arc, and `[else]`. An arc out of a part: Retarget, Guard, Effects. `opsemPatch.ts` refuses the last two today on those arcs: extend it, as a text patch like the others, with its tests. This is the only file of `src/model/opsem` that may change besides `opsemFragments.ts`.
- The two arcs of `??` select the one item of the text they come from; Fallback edits it.
- To complete, rename, Cmd+Z, hover to the text line, selection kept after an edit, Create fragments, the read-only mark: each has its test green on the new drawing. A test that asserted an old shape is rewritten, never dropped: list them, old to new.

## Steps, one commit each

1. The model of the drawing (pure: fragment in, nodes and arcs out) with its tests on Pascal-0 and the tiny family. 2. The view on the router, styles with existing tokens. 3. Selection and edit bar. 4. `opsemPatch.ts` for guards and effects out of a part. 5. Probe, crops. 6. Clean-up, gates, rows, log, Status.

## Acceptance

1. Pascal-0: the seven cards have the nodes and arcs of `main.html`, with zero defects by the router's quality function.
2. Every fragment and derived card of the repo drawn: a table with nodes, arcs, defects, size, and the cases that fell back.
3. `opsemCompose` and the composition tests (R-OPS-22) untouched and green.
4. In the real app, by clicks: select `eval(w.cond)` and edit the test; select the connector of For and add a guarded arc; edit the guard `f.var.[value] < f.[limit]`; change Fallback of If; undo each; the text and the drawing agree every time.
5. Crops `docs/discovery/crops/jjsem_fragment_drawing_*.png` (at most 1600 px wide): the whole view of Pascal-0, If, For with the connector selected and the bar open, tiny4 (fragments), one rules-form view.
6. `src/codegen/textual` and `src/model/opsem` tests, typecheck, build, `check:docs`, `check:scripts`. Known reds: 5 of `requiredRepeats`, `dcnToEsm`, `cascade`, `check:docs` Check B; timeouts under load count as green when the file passes alone.
7. Three mutations red then reverted: the null arc of `??` dropped; the connector selecting nothing; a guard edited on the wrong arc.

No new dependency. If a file of the critical zone has to change, stop with a question. The rows R-OPS-14, 24, 28, 52, 54, 57, 62 and 70 are Alfonso's: do not edit them. Write in the final message, for each, the sentence that stops being true and the one you propose. New rows from the first free R-OPS number on the trunk, header `(2026-12-18, provisional, unattended, evidence: measured, verified: <agent|none|probe>, reversible: trunk).`; log entry in `docs/log-inbox/object-layer.md`, Status flip.
