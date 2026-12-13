# Node avoidance above the 10-node cap, cost-bounded

Prompt-ID: P-2026-12-11-1935
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge routing; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-12 · lane full · Phase 1 c553784e8 · Phase 2 85ecb141d (visual GO owed) · log entry in docs/log-inbox/maintenance.md
Depends: lane-gap-nesting merged (c333a3e13)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-11 12:09 (separate lane for the cap)

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-avoidcap`, branch `avoid-above-cap`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: if the fix needs `portDistribution.ts` or any
other file of CLAUDE.md §3.2, stop with `Outcome: question`. Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-11-1935 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. No push, no merge. Time limit 90 minutes. Context is the binding limit: probes
write to files and print summaries only, gates via `node scripts/run-quiet.mjs`, tail outputs. If the ceiling
approaches, write the report or the handoff first, headings exactly Task, Scope, Decisions taken, Evidence,
Current diff, Remaining checks.

## Context (do not redo the analysis)
`docs/discovery/discovery_2026-12-11_lane_gap_nesting.md` measured that above 10 sized nodes no detour is computed
(`AVOID_MAX_RECTS` / `MAX_OBSTACLES = 10`), so on grid40 97 edges run through node bodies; with the cap raised to 40
that drops to 2, but the distribution plus lanes pass costs 4.7 -> 95..244 ms and crossings rise 1204 -> 1885. Real
metamodels in Jjodel commonly have 15 to 40 classes. Alfonso chose a separate, cost-bounded lane.

## WHAT

### Phase 1, read-only discovery (hard stop at the end)
1. Where the cap applies (`avoidNodeRects`, `approachSideSwitch.ts`, lanes), `file:line`, and what the cost is spent on
   above the cap (profile the 95-244 ms).
2. Prototype cost-bounded variants, for example: spatial index of node rects (grid buckets) so each edge tests only
   the rects near its bounding box; avoidance only for edges whose straight route hits a rect; a time budget per pass
   with a deterministic fallback; rule KN and the swaps limited to nodes touched by a detour.
3. Measure on grid10, grid20, grid40, a 30-class and a 40-class metamodel-like scene, and all scenes of the 2010, 2250
   and 1050 reports: edges through node bodies, crossings, near-parallel pairs, cost per pass (warm and cold).
   Target: no edge through a body when a detour exists, crossings not above today on any scene, cost at most 10 ms warm
   on grid40.
Save the report as `docs/discovery/discovery_2026-12-11_avoid_above_cap.md` with `## 0. Answer in brief` first, files
read, findings with `file:line`, numbers, recommended design and file list, risks, acceptance tests, questions each
with one `Recommended:`. Commit the report only with the Status flip to `Phase 1 eseguita`. `Outcome: hard-stop`.

### Phase 2 (only after a GO resumed in this session)
Tests first, implementation in the file list the GO confirms, bench, gates (typecheck vs baseline, vitest on touched and
routing tests, build), code commit with explicit pathspec, log entry in `docs/log-inbox/maintenance.md` and Status flip
uncommitted (RC-17). `Outcome: hard-stop`.

## HARD STOP
After the Phase 1 report. After the Phase 2 code commit. On any need to touch a file of CLAUDE.md §3.2.

## NON FARE
No change to the tree layout. No `VersionFixer` bump. No new dependency. No refactoring of adjacent code.

## RIFERIMENTI
CLAUDE.md §3, §5, §17; `docs/discovery/discovery_2026-12-11_lane_gap_nesting.md`;
`docs/discovery/discovery_2026-12-10_node_local_repair.md`; RC-17, RC-23.
