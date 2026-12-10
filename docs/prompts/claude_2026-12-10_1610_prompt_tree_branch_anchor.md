# Inheritance tree branches: start at the distributed handle, avoid nodes

Prompt-ID: P-2026-12-10-1610
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (visual bug on edge routing; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: Phase 1 eseguita 2026-12-10 · lane full · report docs/discovery/discovery_2026-12-10_tree_branch_anchor.md · Phase 2 waits for the GO
Depends: port-approach-order (this branch is cut from its tip b16034080, so handle positions already include the approach sort)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-10 16:03 and 16:06 («vai»)

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-treeanchor`, branch `tree-branch-anchor`, cut from `port-approach-order` at the commit that adds
this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: if the change needs `portDistribution.ts` or
any other file of CLAUDE.md §3.2, stop with `Outcome: question`. Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-10-1610 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. No push, no merge. Time limit 90 minutes. Keep context lean: quiet gates
(`node scripts/run-quiet.mjs`), tail outputs, no full-file dumps; the previous lane hit its context ceiling three times.

## Context (do not redo the analysis)
Metamodel: MgaObject on top; Transition and StateMachine below, both extending MgaObject (grouped inheritance, tree
mode: trunk to MgaObject, bar at y around 375, one branch per child). StateMachine also has a containment `transition`
to Transition that leaves StateMachine's top side at its centre. Observed on the trunk:

1. The inheritance branch of StateMachine leaves StateMachine's top side at its **centre** (x around 275) and runs
   vertically up to the bar. It overlaps the composition `transition` over its whole vertical run.
2. The distributed handle of that inheritance edge (the blue dot) sits further right on StateMachine's top side
   (x around 345): the drawn attachment and the anchor point disagree.
3. The same branch passes straight through the Transition node.

Read in the code (chat, 2026-12-10 16:05): `useTreeLayout.ts:120-160` builds each branch from
`treeBranchAnchor(box, sourceSide)` (`utils/edgeUtils.ts:1421-1426`), which returns `box.x + box.width / 2`, the centre
of the side, never the handle the port distribution assigned. `computeTreeConnectorPath(targetX, targetY, branches,
[], treeExcludeIds)` (`useTreeLayout.ts:160`) receives an empty obstacle list, although `computeTreeConnectorPath`
(`edgeUtils.ts:1501`) accepts `obstacleRects`.

Proposed fix (to confirm or replace with evidence): (a) the branch anchor of each child is the position of the
distributed handle of that edge on the child's side (the same position that draws the dot), centre only as fallback
when no handle is known; (b) pass the rects of the other nodes as `obstacleRects`, with the parent and the children of
the group excluded as `treeExcludeIds` already does, so a branch goes around a node instead of through it.

## WHAT

### Phase 1, read-only discovery (hard stop at the end)
1. Confirm that the blue dot is the handle of the inheritance edge (handle id, side, fraction) and where its screen
   position is computed (`handlePosition.ts`, `DynamicHandles.tsx`), and how `useTreeLayout` could read it at the
   cost of a map lookup. Quote `file:line`.
2. Read `computeTreeConnectorPath` and its obstacle handling; say what happens to the bar, the trunk and the junction
   when branches start off-centre and when a branch must detour (does the detour keep the tree's orthogonal look; do
   line hops and the path registry still register it).
3. Reproduce with a unit-level fixture of the scene above (positions from the screenshot: MgaObject around
   (323..600, 50..208), Transition around (83..360, 531..597), StateMachine around (137..414, 1011..1077)), record
   today's branch start, the overlap length with `transition`, and the intersection with Transition's rect.
4. Prototype (a) and (b) in a probe, report the same three numbers, and the effect on the existing tree tests
   (search `useTreeLayout`, `computeTreeConnectorPath`, `treeBranchAnchor` in `__tests__`).
5. Cost: median of 21 runs of the tree geometry for the fixture and for a 10-children and a 40-node scene, today vs
   prototype.

Save the report as `docs/discovery/discovery_2026-12-10_tree_branch_anchor.md` with `## 0. Answer in brief` first,
the hypothesis, files read with full paths, findings with `file:line` and verbatim quotes, the design (file list,
what stays untouched), risks, acceptance tests, questions each with one `Recommended:`. Commit the report only
(explicit pathspec), Status flip to `Phase 1 eseguita` in the same commit. End with `Outcome: hard-stop`.

### Phase 2 (only after a GO resumed in this session)
Tests first: the fixture asserting (1) StateMachine's branch starts at its distributed handle, (2) zero overlap with
`transition`, (3) no intersection with Transition's rect, (4) existing tree tests pass unmodified (if one must change,
stop with `Outcome: question`), (5) determinism. Then the implementation in the file list the GO confirms, bench as in
step 5, gates (typecheck against the CLAUDE.md §17 baseline, vitest on the touched test files and the edge routing
tests, build). Code commit with explicit pathspec; log entry in `docs/log-inbox/maintenance.md` and Status flip left
uncommitted while the visual check is due (RC-17). End with `Outcome: hard-stop`.

## HARD STOP
After the Phase 1 report. After the Phase 2 code commit. On any need to touch a file of CLAUDE.md §3.2.

## NON FARE
No change to port distribution, side choice or the approach side switch of P-2026-12-10-1325. No `VersionFixer` bump.
No new dependency. No refactoring of adjacent code.

## RIFERIMENTI
CLAUDE.md §3, §5, §17; `docs/HARNESS-DOCS.md` §4.1, §4.2, §7; RC-17, RC-23;
`docs/discovery/discovery_2026-12-10_port_approach_order.md` (§3, §11) for the pipeline of handles and spill.

## Second item (added 2026-12-10 16:20, same lane, same two phases)
Scene from Alfonso's second screenshot: StateMachine above-left, State below. Two direct (non-detoured) references
between the same pair: the containment `state` leaves StateMachine's bottom side at its left (x around 22), goes down,
right, and enters State's top side at the **right** slot; the reference `stateMachine` leaves State's top side at the
**left** slot, goes up, right to a corridor at x around 150 and enters StateMachine's right side. Their runs cross
above State. Swapping the two slots on State's top removes the crossing.

Hypothesis to falsify: on State's top both groups have the same partner (StateMachine), so the key of
`computeSidePositions` (`handlePosition.ts`, partner centre, `oppositeCoord`) ties, and the tie-break leaves them in
an order unrelated to geometry. The approach key of P-2026-12-10-1325 does not apply, because it is defined only for
detoured edges (`approachSideSwitch.ts:143-145`, `detourOf`). Proposed fix: on a tie of the partner centre, break by
the position of the edge's end on the partner, projected on the side's axis (the partner handle when known, else the
midpoint of the partner side it uses: a right-side end counts as the partner's right edge, a bottom-side end as its
centre), then by today's tie-break. Phase 1 adds this scene to the reproduction (crossings today, slot order) and the
prototype; Phase 2 adds the acceptance test (0 crossings between `state` and `stateMachine`, existing tests
unmodified, determinism). `handlePosition.ts` is not in CLAUDE.md §3.2 and stays in scope; `portDistribution.ts` and
`approachSideSwitch.ts` stay untouched unless the report proves otherwise and the GO accepts it.
