# Edges overlapping the inheritance tree, shared anchors, and an overlap audit

Prompt-ID: P-2026-12-13-1345
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge routing; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-13 · lane full · Phase 2 e5e645da2 (visual GO owed) · log entry in docs/log-inbox/maintenance.md
Depends: avoid-above-cap (85ecb141d, not yet merged; this branch is cut from it because both touch edgeLanes.ts and edgeUtils.ts)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-13 13:39, three screenshots: «ancora dei problemi con gli edge che si accavallano e si sovrappongono ... ce ne potrebbero essere altri»

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-treecorr`, branch `tree-corridor-overlaps`, cut from `avoid-above-cap` at the commit that adds this
prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: if the fix needs `portDistribution.ts` or any
other file of CLAUDE.md §3.2, stop with `Outcome: question`. Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-13-1345 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. No push, no merge. Time limit 90 minutes. Context is the binding limit: probes
write to files and print summaries only, gates via `node scripts/run-quiet.mjs`, tail outputs. If the ceiling
approaches, write the report or the handoff first, headings exactly Task, Scope, Decisions taken, Evidence,
Current diff, Remaining checks.

## Context (do not redo the analysis)
Alfonso's Tiny metamodel (abstract Expr and Stmt, each the parent of an inheritance tree; screenshot px):
1. UnaryExpr, Expr tree. The containment `operand` (UnaryExpr to Expr) leaves UnaryExpr's top at the **same point** as
   UnaryExpr's inheritance branch (the blue dot, x about 174 in one view, 117/118 in another), then runs along the tree
   **bar** (y about 172..187) for most of its length into Expr's bottom: collinear with the bar.
2. BinaryExpr, Expr tree. Inheritance branch at x about 808, `left` at 863, `right` at 918. `right` rises to y about 187
   and runs left along the bar into Expr: collinear with the bar from x about 808 to 700. `left` crosses the bar with hops.
3. Stmt tree. `body` (from a class below, x about 397) rises to y about 240 and runs right into Stmt's bottom, 10 px
   below the bar at y about 230; `then` and `else` cross the bar.
Hypotheses: (a) the tree geometry (trunk, bar, branches from `computeTreeConnectorPath`, `useTreeLayout.ts`) is not
part of the lane separation (`edgeLanes.ts`) nor of the obstacles, so other edges run on or right next to the bar;
(b) a tree branch's handle and another end on the same side get the same slot (scene 1), perhaps because grouped
inheritance edges are counted differently by the distribution.

## WHAT

### Phase 1, read-only discovery (hard stop at the end)
1. Build a reproduction of the Tiny metamodel scene (Expr with IntLit, VarRef, UnaryExpr, BinaryExpr and the
   references among them; Stmt with its subclasses, `body`, `then`, `else`), at a node count that matches Alfonso's
   canvas, through the real pipeline including the tree geometry.
2. An **overlap audit** that counts, for any scene: collinear overlaps (two segments on the same line for more than a
   few px), near-parallel pairs closer than the lane gap (16), shared anchor points between different edges, and edges
   running on a tree bar or trunk. Run it on this scene, the scenes of the 2010, 2250, 1050 and 1935 reports and the
   grids, and list what it finds (this answers «ce ne potrebbero essere altri»).
3. Confirm or refute (a) and (b) with `file:line`; prototype: tree segments registered as fixed occupants in the lane
   separation (other edges keep at least the lane gap from bar, trunk and branches, and never run collinear with them),
   and distinct slots for a tree branch and other ends on the same side. Measure the audit counts, crossings and cost
   (grid40 warm, per drag frame) before and after.
Save the report as `docs/discovery/discovery_2026-12-13_tree_corridor_overlaps.md` with `## 0. Answer in brief` first,
files read, findings with `file:line`, numbers, recommended design and file list, risks, acceptance tests, questions
each with one `Recommended:`. Commit the report only with the Status flip to `Phase 1 eseguita`. `Outcome: hard-stop`.

### Phase 2 (only after a GO resumed in this session)
Tests first (the three scenes: no collinear overlap with a bar or trunk, no shared anchor, nothing closer than the lane
gap to a tree segment; the audit as a test helper with pinned counts; earlier scenes not worse; existing tests
unmodified unless the GO lists values), implementation in the file list the GO confirms, bench, gates (typecheck vs
baseline, vitest on touched and routing tests, build), code commit with explicit pathspec, log entry in
`docs/log-inbox/maintenance.md` and Status flip uncommitted (RC-17). `Outcome: hard-stop`.

## HARD STOP
After the Phase 1 report. After the Phase 2 code commit. On any need to touch a file of CLAUDE.md §3.2.

## NON FARE
No change to the tree's own shape beyond what the GO accepts (branch from the handle stays, P-2026-12-10-1610). No
`VersionFixer` bump. No new dependency. No refactoring of adjacent code.

## RIFERIMENTI
CLAUDE.md §3, §5, §17; `docs/discovery/discovery_2026-12-10_tree_branch_anchor.md`;
`docs/discovery/discovery_2026-12-11_lane_gap_nesting.md`; `docs/discovery/discovery_2026-12-11_avoid_above_cap.md`;
RC-17, RC-23.
