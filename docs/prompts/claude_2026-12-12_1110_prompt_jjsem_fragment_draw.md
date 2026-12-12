# Prompt for Claude Code: JjSem fragment form, slice S4, the views draw the form

Prompt-ID: P-2026-12-12-1110
Chat: C-2026-12-10-2336
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1050 (slice S3, the Fragments model reads written fragments, merged)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Fourth slice of the fragment form of JjSem (report docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md, section 9.3, row S4). The views of a semantics draw the form:

1. A semantics written in fragments renders. Today `OpsemGraphView.tsx` runs `checkOpsem` on the parsed spec, which rejects a fragment text (no attribute `initial`), so the view shows its does-not-check message. Switch the view to the path that desugars first (`lintOpsem`, or the smallest equivalent), keeping the parsed spec with its fragments as the input of `opsemFragments`.
2. Model view: the generated `initial` attribute is not drawn as a dashed self-loop on every position. Nothing else changes in the Model view.
3. Fragments view, notation of UML state machines (premise F8, Alfonso 2026-12-11 18:08): the initial of a fragment is a filled dot, its final a bull's eye (a ring with a filled centre). They replace the letters I and T on every card, derived fragments included. No box for the outside of the fragment.
4. Fragments view, the test of a written fragment (premise F7 option B, R-OPS-28): a pill with the tested expression (`eval(w.cond)`), joined to its position by a thin line with no arrowhead, and the two arcs leaving the pill labelled `true` and `false` instead of carrying the guard and its negation. The pill must not read as a place the program counter can rest at: no diamond, no position styling, never marked as current during a run. Derived fragments (hand-written rules) keep their guarded edges as today.

## DOVE

- `frontend/src/model/opsem/opsemGraph.ts` and `frontend/src/model/opsem/__tests__/opsemGraph.test.ts` (point 2)
- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` and `OpsemGraphView.scss` (points 1, 3, 4)
- `frontend/src/model/opsem/opsemFragments.ts` and its test only if the view needs one more optional field; say which

Docs: log entry through the inbox of the log-entry skill; crops under `docs/discovery/crops/` named `jjsem_fragment_form_<what>.png`. No decision rows unless you take a decision R-OPS-22..36 do not cover; then one provisional row, header `(2026-12-12, provisional, unattended, evidence: measured, verified: probe, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`).

More than two files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md` (design tokens, SCSS rules), the last entries of `docs/claude-code-log.md` (how P-2026-12-10-2350 and P-2026-12-10-2351 probed these views in the app and took crops), `OpsemGraphView.tsx` and its `.scss` whole, the types S3 added in `opsemFragments.ts` (`written`, `tests`, `unsupported`, `test` on an edge, `OpsemFragTest`).

- **Layout.** The views lay out through `place` with dagre and measured labels (P-2026-12-10-2350). The pill is a node of the layout so that nothing overlaps; the thin line to its position is an edge without arrowhead. Labels `true` and `false` go through the same label path as today's residues (own layer, beside the edge).
- **SCSS.** New class names under the existing block (`opsem-graph__...`). Before adding a name, grep the whole `frontend/src` for it: no collisions. Do not rename or restyle existing classes. Colours from the tokens in use in the file (slate base, cyan accent); no new dependency; Bootstrap Icons only if an icon is needed (it should not be: dot and bull's eye are SVG circles).
- **An unsupported fragment** (named exits, computed targets) shows a card with its class name and one line saying the construct is not drawn yet. No crash.
- **A text that does not check** keeps today's message.

Tests:
- `opsemGraph.test.ts`: on `tiny2.frag.opsem` with gcd2 the graph has no self-loop from `initial`; with that, the cross-check difference S3 asserted (the dashed self-loops) is gone: update that S3 assertion to the stricter equality and say so. `tiny2.opsem` gives the graph of today.
- Unit tests of any pure helper you extract for the view (what nodes and edges a written fragment gives to `place`).
- Every existing opsem test passes.

Probe in the app, after the code is committed (so a context ceiling loses nothing): a project with the tiny2 metamodel whose semantics text is `tiny2.frag.opsem`, and one with `tiny2.opsem`. By DOM measures, at the two column widths the earlier lanes used:
- Fragments view on the fragment text: five cards; each has one initial dot and, where the fragment has a final, one bull's eye; no element with the text I or T as a marker; While and If each have one pill with the test text, one unarrowed line from pill to position, and two arcs labelled `true` and `false`; no label box intersects an edge path or leaves the card; the pill never has the current class while stepping a run of gcd2.
- Model view on the fragment text: 7 positions, the solid and dashed edges of the gcd2 table, no self-loop.
- Both views on `tiny2.opsem`: same counts as before this slice except the dot and bull's eye on the cards.
Crops: one per card on the fragment text, one of the Model view, one of the While card on `tiny2.opsem`. One attempt per crop; if a crop fails, note it and go on. Nobody in this loop can look at images: the measures are the acceptance, the crops are for Alfonso.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui`. Not the whole suite, not `ebnfDelta`.

Commits, one per step, `git add` of the specific files only, never `git add .`: the model change with tests; the view (it can be two commits: rendering path, then notation); crops and log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here).

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1110 . session <id>]`. Then: the measures of the probe as a table (expected, found), the new class names, what changed for derived fragments, test counts, files outside the list and why, the crops written, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 2, 6 (the evaluation node), 9
- `docs/decisions.md` rows R-OPS-21 to R-OPS-36
- `docs/discovery/discovery_2026-12-10_jjsem_model_labels.md` (label placement)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/`
- Next slice, not in this lane: S5, named exits
