# Node-local crossing repair: side swaps for edges that cross near a shared node

Prompt-ID: P-2026-12-10-2250
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge routing; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-10, lane node-local-repair, Phase 2 committed 706c85ad3
Depends: side-switch-extent merged on the trunk (148c8227a)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-10 20:11 (Petri net) and 21:53 (AssociationStateState)

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-nodelocal`, branch `node-local-repair`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: if the fix needs `portDistribution.ts` or any
other file of CLAUDE.md §3.2, stop with `Outcome: question`. Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-10-2250 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. No push, no merge. Time limit 90 minutes. Context is the binding limit (five
context-ceiling stops today): probes write to files and print summaries only, gates via `node scripts/run-quiet.mjs`,
tail outputs. If the ceiling approaches, write the report or the handoff first, with headings exactly Task, Scope,
Decisions taken, Evidence, Current diff, Remaining checks.

## Context (do not redo the analysis)
Rule KN (P-2026-12-10-2010, `approachRun` in `approachSideSwitch.ts`, bands in `computeSidePositions`) orders slots
within one side. Two scenes from Alfonso still cross because the fix needs a **different side** for one end:

1. Petri net. Place about (113..390, 580..700). `input` arrives from the far right along y about 523 and enters Place's
   top (x about 298). `output` leaves TPArc's left side (y about 138), corridor x about 613, enters Place's right side
   (y about 638). The horizontal of `input` crosses the vertical of `output`. Crossing-free by hand: both on Place's
   right side, `output` above `input`; or both on the top, `output` left of `input`.
2. AssociationStateState about (247..560, 1640..1705), Transition about (215..493, 362..427), a pair of opposite edges
   between them. `transition` (AssociationStateState to Transition) leaves AssociationStateState's top (x about 505),
   runs right along y about 1583 to the outer corridor x about 745 and enters Transition's right side (y about 394).
   `associationStateState` (Transition to AssociationStateState) leaves Transition's bottom (x about 425), right along
   y about 484 to the inner corridor x about 727, down, and enters AssociationStateState's right side (y about 1672).
   The horizontal of `transition` at y 1583 crosses the vertical at x 727. Alfonso: swap the two anchor points on
   AssociationStateState (transition leaves from the right, associationStateState enters from the top); checked by
   hand, no crossing remains on either node.

`docs/discovery/discovery_2026-12-10_side_switch_extent.md` measured a full general repair G at 0.4 to 1 s per run on
the grids (150-400x today) and an extended switch S1 that moved plain Z edges on other scenes. Neither is acceptable.

## WHAT

### Phase 1, read-only discovery (hard stop at the end)
1. Reproduce both scenes through the real pipeline (canvas scale as in the 2010 report), crossings per pair.
2. Prototype a node-local repair: only for pairs of reference edges that share an end node and whose pass-1 routes
   cross within a bounded distance of that node, try swapping the sides of their ends on that node (and, for scene 1,
   moving one end to the side of the other), re-route only those two edges, keep the change if total crossings drop.
   Bounded pairs per node, deterministic order, no change when no pair crosses. Where crossings are counted (reuse the
   hop detection or the pass-1 routes), with `file:line`.
3. Measure on both scenes, the five scenes of the 2010 report (img1, img2, Automaton, Statemachine), the §11 table,
   grid10 and grid40, the existing tests, and the cost (budget: +0.5 ms warm on grid10, no change above the 10-node cap).

Save the report as `docs/discovery/discovery_2026-12-10_node_local_repair.md` with `## 0. Answer in brief` first,
files read, findings with `file:line`, numbers, recommended design and file list, risks, acceptance tests, questions
each with one `Recommended:`. Commit the report only with the Status flip to `Phase 1 eseguita`. `Outcome: hard-stop`.

### Phase 2 (only after a GO resumed in this session)
Tests first (both scenes 0 crossings between the named pairs; the 2010 scenes and §11 table unchanged; grids not
worse; existing tests unmodified), implementation in the file list the GO confirms, bench, gates (typecheck vs
baseline, vitest on the touched and routing tests, build), code commit with explicit pathspec, log entry in
`docs/log-inbox/maintenance.md` and Status flip uncommitted (RC-17). `Outcome: hard-stop`.

## HARD STOP
After the Phase 1 report. After the Phase 2 code commit. On any need to touch a file of CLAUDE.md §3.2.

## NON FARE
No change to rule KN, the tree layout or the approach switch beyond what the GO accepts. No `VersionFixer` bump. No new
dependency. No refactoring of adjacent code.

## RIFERIMENTI
CLAUDE.md §3, §5, §17; `docs/discovery/discovery_2026-12-10_side_switch_extent.md`;
`docs/discovery/discovery_2026-12-10_port_approach_order.md`; RC-17, RC-23.
