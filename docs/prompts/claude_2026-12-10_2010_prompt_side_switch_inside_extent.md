# Side switch when the corridor runs inside the target's extent (FSM, real geometry)

Prompt-ID: P-2026-12-10-2010
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (visual bug on edge routing, regression of the goal of P-2026-12-10-1325; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-10, lane side-switch-extent, Phase 2 committed b2af99646
Depends: none (P-2026-12-10-1325 and P-2026-12-10-1610 are merged on the trunk, ccd6909c4 and 5316f9eb3)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-10 20:08, two screenshots: «img1 è come è ora, img2 è come dovrebbe essere»

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-sideswitch2`, branch `side-switch-extent`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: if the fix needs `portDistribution.ts`
or any other file of CLAUDE.md §3.2, stop with `Outcome: question`. Before anything else: `pwd`, branch, `git log -1`
and `git status` are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-10-2010 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. No push, no merge. Time limit 90 minutes. Context is the binding limit (four
context-ceiling stops today): probes write to files and print only summaries, gates via `node scripts/run-quiet.mjs`,
tail outputs, no full-file dumps. If the ceiling approaches, write the report or the handoff first.

## Context (do not redo the analysis)
Alfonso's FSM metamodel on the trunk after both merges (img1), measured from the screenshot in CSS px:
FSM about (66..343, 78..236), State (102..380, 563..733), Transition (138..415, 1043..1253). The containment
`FSM.transition` leaves FSM's right side at y about 183, runs down a corridor at x about 410, turns left at y about
985 and enters the **leftmost** slot of Transition's top side (x about 185), crossing `outgoingTransition`,
`incomingTransition`, `source` and `target` (four hops). This is exactly the bug P-2026-12-10-1325 was meant to fix.

Desired (img2, same model after Alfonso moved nodes): Transition about (102..380, 1010..1220), corridor at x about 437,
`transition` enters Transition's **right side** at y about 1110 and crosses nothing.

Read in the code (chat, 20:10): `approachSideSwitches` (`frontend/src/components/editor-v2/utils/approachSideSwitch.ts`,
around :205-250) switches only when the corridor coordinate lies outside the target's extent:
`k > tb.x + tb.width ? 'right' : k < tb.x ? 'left' : undefined`. In img1 k is about 410 and Transition's right edge is
about 415, so the corridor is 5 px inside the extent and no switch happens. In img2 k (437) is outside (380) and the
switch happens. Second, unexplained: in img1 the approach sort did not move `transition` to the right end of the top
side either; it stayed leftmost.

## WHAT

### Phase 1, read-only discovery (hard stop at the end)
1. Reproduce img1 with a unit-level fixture through the real pipeline (`distributeWithApproachSwitch`, the spill,
   `computeSidePositions`, the lane shifts), using the geometry above and the edges of the FSM metamodel (as listed in
   `docs/prompts/claude_2026-12-10_1325_prompt_port_approach_order.md`). Record: whether `detourOf` finds a detour for
   `transition`, its corridor k, the switch decision and why, the approach key and the slot order on Transition.top,
   crossings of `transition`. Do the same for img2.
2. Explain why the approach sort left `transition` leftmost in img1 (no detour found? corridor of the reconstructed
   route different from the drawn one? pinned or persisted handles from the saved project? a tie?). Quote `file:line`.
   Check whether saved projects carry `targetPinned` or persisted handle ids for these edges.
3. Propose the smallest rule change that makes img1 look like img2 or at least crossing-free, for example: switch to
   the facing side when k lies beyond the outermost slot the other endpoints occupy on the current side (not beyond
   the node's edge), or when entering the current side would cross another endpoint's run; or fix the approach sort
   so the edge takes the slot nearest its corridor. Prototype the candidates, measure crossings on img1, img2, the
   §11 x-table of `docs/discovery/discovery_2026-12-10_port_approach_order.md`, the 10- and 40-node grids, and the
   existing tests (which ones would change).
4. Cost: same method as the previous bench.

Save the report as `docs/discovery/discovery_2026-12-10_side_switch_extent.md` with `## 0. Answer in brief` first,
hypotheses, files read with full paths, findings with `file:line` and verbatim quotes, the candidate rules with their
numbers, the recommended design (file list), risks, acceptance tests, questions each with one `Recommended:`. Commit
the report only (explicit pathspec) with the Status flip to `Phase 1 eseguita`. End with `Outcome: hard-stop`.

### Phase 2 (only after a GO resumed in this session)
Tests first: the img1 fixture (0 crossings for `transition`), the img2 fixture unchanged, the §11 table never worse
than today, grids not worse, existing tests unmodified unless the GO lists values to update. Then the implementation in
the file list the GO confirms, bench, gates (typecheck vs baseline, vitest on the touched and routing tests, build).
Code commit with explicit pathspec; log entry in `docs/log-inbox/maintenance.md` and Status flip uncommitted (RC-17).
End with `Outcome: hard-stop`.

## HARD STOP
After the Phase 1 report. After the Phase 2 code commit. On any need to touch a file of CLAUDE.md §3.2.

## NON FARE
No change to the tree layout of P-2026-12-10-1610. No `VersionFixer` bump. No new dependency. No refactoring of
adjacent code.

## RIFERIMENTI
CLAUDE.md §3, §5, §17; `docs/discovery/discovery_2026-12-10_port_approach_order.md` (§3, §6, §11);
`docs/discovery/discovery_2026-12-10_tree_branch_anchor.md`; RC-17, RC-23.

## Second item (added 2026-12-10 20:12, same lane, same two phases)
Alfonso's third screenshot (Automaton metamodel): AlphabetSymbol below and to the right. Two edges enter AlphabetSymbol's
top side, both arriving from the left. The containment `Automaton.alphabet` leaves Automaton's bottom, runs right along
a **high** horizontal (y about 275) to x about 385 and drops to the **left** slot (x about 385). The reference
`Transition.symbol` leaves Transition's bottom (x about 90), runs right along a **low** horizontal (y about 812) and
drops to the **right** slot (x about 478). The low horizontal crosses the long vertical of `alphabet` (one hop).
Alfonso: the two should swap anchor points; then nothing crosses.

General rule to test: when two ends on the same side approach from the same direction, the one whose last
perpendicular run (here the horizontal) lies nearer the node takes the slot nearer the direction it comes from, so the
runs nest instead of crossing. Phase 1: find where today's order comes from (partner centre of Automaton vs
Transition, or a tie; quote `file:line`), whether the drawn route's bend coordinates are available where the slots are
ordered, and prototype the nesting rule together with item 1, with the same measures (crossings on this scene, img1,
img2, the §11 table, the grids, the existing tests that would change) and cost. Phase 2 adds the acceptance test
(0 crossings between `alphabet` and `symbol`, slots swapped).

## Third item (added 2026-12-10 20:12, same rule as item 2, on source ends)
Alfonso's fourth screenshot: two containments leave Statemachine's **right** side. `states` takes the **upper** slot
(y about 108), runs right and turns down **early** at x about 400 towards State. `signals` takes the **lower** slot
(y about 125), runs right past it and turns down **late** at x about 597. The lower horizontal of `signals` crosses the
vertical of `states` (one hop). Alfonso: the two should swap anchor points on the source Statemachine; then nothing
crosses. This is the nesting rule of item 2 applied to ends that leave a side in the same direction: the end whose
turn lies nearer the node takes the slot on the side it turns towards (here down, so the lower slot). Phase 1 includes
this scene in the reproduction and the prototype (source and target ends alike); Phase 2 adds the acceptance test
(0 crossings between `states` and `signals`, slots swapped).

## Fourth item (added 2026-12-10 20:14) and the general question
Alfonso's fifth screenshot (Petri net metamodel): Place (about 113..390, 580..700). `input` arrives from the far right
along a horizontal at y about 523 and drops into Place's **top** (x about 298). `output` leaves TPArc's left side
(y about 138), runs left to a corridor at x about 613, down to y about 638 and enters Place's **right** side. The
horizontal of `input` crosses the vertical of `output` at x about 613. Crossing-free alternatives, by hand: both ends on
Place's right side with `output` above and `input` below (the horizontal of `input` then passes under the end of the
`output` vertical), or both on the top with `output` left and `input` right.

The four items are four faces of one problem: two edges that end on the same node cross each other near it, and a
different slot order or a different side for one end removes the crossing. Phase 1 must evaluate, next to the specific
rules of items 1-3, one general local repair: for each pair of edges sharing an end node whose drawn routes cross
(the crossings are already detected for the line hops; say where and whether that data is available to the
distribution step), try (a) swapping their slots on the same side and (b) moving one end to an adjacent free side,
re-route only those two edges, keep the change if total crossings drop, bounded iterations, deterministic order.
Compare it with the specific rules on all five scenes (img1, img2, Automaton, Statemachine, Petri net), the §11 table,
the grids, the existing tests and the cost, and recommend one design. Phase 2 implements the recommendation the GO
confirms, with an acceptance test per scene (0 crossings between the named pairs).
