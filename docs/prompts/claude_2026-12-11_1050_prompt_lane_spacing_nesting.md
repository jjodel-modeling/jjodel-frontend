# Parallel corridors: wider spacing, nested order, and the 10-node cap

Prompt-ID: P-2026-12-11-1050
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge routing; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-11, lane lane-gap-nesting, Phase 2 committed 274b51d4f
Depends: none (node-local-repair merged, 6a0842f9f)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-11 10:45: «evitiamo situazioni tipo quella degli archi rossi dove le linee sono quasi sovrapposte»

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-lanegap`, branch `lane-gap-nesting`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: if the fix needs `portDistribution.ts` or any
other file of CLAUDE.md §3.2, stop with `Outcome: question`. Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-11-1050 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. No push, no merge. Time limit 90 minutes. Context is the binding limit: probes
write to files and print summaries only, gates via `node scripts/run-quiet.mjs`, tail outputs. If the ceiling
approaches, write the report or the handoff first, headings exactly Task, Scope, Decisions taken, Evidence,
Current diff, Remaining checks.

## Context (do not redo the analysis)
Alfonso's Petri net metamodel (screenshot 2026-12-11 10:45, screenshot px): PetriNet (about 140..330, 68..185) on top;
ArcPT (about 188.., 1028..1150), Transition (about 188.., 1460..1575), ArcTP (about 188.., 1925..2040) stacked below.
Two containments leave PetriNet's bottom side: `transition` at x about 194, `arcTP` at x about 250.
- `transition`: down to y about 855, left to a corridor at x about 122, down, enters Transition's left side (y 1515).
- `arcTP`: down to y about 240, left to a corridor at x about 130, down, enters ArcTP's left side (y 1950).
Defects: (1) the two corridors run 8 px apart from y 855 to y 1515, which reads as one line; (2) the horizontal of
`arcTP` at y 240 crosses the vertical of `transition` at x 194; (3) `arcTP` takes the inner corridor (130) although it
goes further, so its vertical passes through the entry run of `transition` at y 1515.

Read in the code (chat, 10:50): `frontend/src/components/editor-v2/utils/edgeLanes.ts:37` `LANE_MIN_GAP = 8`, `:47`
`LANE_STEP = LANE_MIN_GAP + 1`, lanes ordered by position then edge id (`:263-265`, per
`docs/discovery/discovery_2026-12-10_node_local_repair.md`). `approachSideSwitch.ts:38` `MAX_OBSTACLES = 10`: above 10
sized nodes rule KN, the approach switch and the node-local swap are all off. This canvas very likely has more than 10
classes, which would explain why (2) is not fixed by rule KN.

## WHAT

### Phase 1, read-only discovery (hard stop at the end)
1. Reproduce the scene through the real pipeline (with the other classes of a typical Petri net metamodel so that the
   node count matches; say how many sized nodes the scene has and whether the 10-node cap is hit).
2. Spacing: what gap separates parallel corridors and why 8 px; prototype a larger minimum gap (for example 16 or 20,
   or a gap that grows with the number of lanes in a corridor while space allows) and measure the effect on the other
   scenes of the 2010 and 2250 reports, the grids, and the existing tests.
3. Order: prototype nesting of lanes in a shared corridor so that runs do not cross: the lane whose edge turns away
   first takes the inner position, the one that continues further takes the outer one (here `arcTP` outer at the
   left, `transition` inner). Quote `file:line` of today's ordering.
4. Cap: measure the cost of rule KN, the approach switch and the node-local swap with the cap raised (20, 40, or a
   cost-bounded variant such as only the edges of nodes with a detour), on grid40 and on a 30-class metamodel; say
   whether (2) disappears once the cap does not apply.
Save the report as `docs/discovery/discovery_2026-12-11_lane_gap_nesting.md` with `## 0. Answer in brief` first,
files read, findings with `file:line`, numbers, recommended design and file list, risks, acceptance tests, questions
each with one `Recommended:`. Commit the report only with the Status flip to `Phase 1 eseguita`. `Outcome: hard-stop`.

### Phase 2 (only after a GO resumed in this session)
Tests first (this scene: corridors at least the chosen gap apart, 0 crossings between `transition` and `arcTP`, `arcTP`
outer; the scenes of the 2010 and 2250 reports not worse; grids not worse; existing tests unmodified unless the GO
lists values), implementation in the file list the GO confirms, bench, gates (typecheck vs baseline, vitest on the
touched and routing tests, build), code commit with explicit pathspec, log entry in `docs/log-inbox/maintenance.md`
and Status flip uncommitted (RC-17). `Outcome: hard-stop`.

## HARD STOP
After the Phase 1 report. After the Phase 2 code commit. On any need to touch a file of CLAUDE.md §3.2.

## NON FARE
No change to the tree layout. No `VersionFixer` bump. No new dependency. No refactoring of adjacent code.

## RIFERIMENTI
CLAUDE.md §3, §5, §17; `docs/discovery/discovery_2026-12-10_node_local_repair.md`;
`docs/discovery/discovery_2026-12-10_side_switch_extent.md`; RC-17, RC-23.
