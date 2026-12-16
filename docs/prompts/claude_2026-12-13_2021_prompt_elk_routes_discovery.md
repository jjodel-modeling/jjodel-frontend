# After auto-layout, edges keep ELK's own routes and skip the edge router

Prompt-ID: P-2026-12-13-2021
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge routing; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-13 · lane full · Phase 1 14bdb395b · Phase 2 dfb2f03ef (visual GO owed) · log entry in docs/log-inbox/maintenance.md
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-13 20:20, screenshot of Tiny after auto-layout: «ho fatto autolayout e la situazione è tornata come prima». Option A chosen at 20:21 («si»).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-elkroutes`, branch `elk-routes-drop`, cut from `alfonso-frontend-jjtl` at 96e7d29b7 plus the commit
that adds this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: if the fix needs `useJjomSync.ts`,
`portDistribution.ts` or any other file of CLAUDE.md §3.2, stop with `Outcome: question`. Before anything else: `pwd`,
branch, `git log -1` and `git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-2021 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. No push, no merge. Time limit 90 minutes. Context is the binding limit: probes
write to files and print summaries only, gates via `node scripts/run-quiet.mjs`, tail outputs. If the ceiling comes
close, write the handoff with the six standard headings (Task, Scope, Decisions taken, Evidence, Current diff,
Remaining checks) and stop.

## Context

Today's routing work (merged on the trunk up to 96e7d29b7: approach order, tree branch anchor, rule KN, node-local
swaps, lane gap 16 with nesting, avoidance above the 10-node cap, inheritance trees as lane occupants) lives in the
router path: `approachSideSwitch.ts`, `handlePosition.ts`, `edgeLanes.ts`, `edgeUtils.ts`, `useTreeLayout.ts`, called
from `EditorV2.tsx` (around line 1540 and 1598).

After auto-layout none of it shows. `utils/elkLayout.ts` keeps ELK's edge sections in `elkRouteStore` (around line 845),
and `edges/UnifiedEdge.tsx` (around lines 310-381) draws `getElkRoute(id)` as is while `isElkRouteValid` holds, labels
included (`elkRoute.centerLabel`). On Tiny after auto-layout, `operand` runs on the Expr bar, `body` runs 10 px from the
Stmt bar, labels sit away from their lines. Dragging a node should invalidate its routes and bring the router back
(unverified).

Alfonso chose option A: auto-layout keeps ELK's node positions only; every edge is drawn by the router, so the canvas
looks the same after auto-layout and after a drag. Option B (post-processing ELK routes through lanes and trees) is out
of scope.

## Phase 1: discovery (read-only)

1. Map every producer and consumer of ELK routes: `elkRouteStore`, `getElkRoute`, `isElkRouteValid`,
   `fitRouteToEnds`, `elkRoutesRevision`, `centerLabel`, and the callers in `EditorV2.tsx`, `autoLayoutOnOpen.ts`,
   `reLayoutWatcher.ts`, `elkContainers.ts`, `elkWorker.ts`, `Toolbar.tsx`, `InstanceManagerTab.tsx`, `formAutoLayout.ts`
   and any other hit of `grep -rn "getElkRoute\|elkRouteStore\|setElkRoutes\|isElkRouteValid" src`.
2. Find why ELK routes were kept: `git log -S getElkRoute`, `git log -S isElkRouteValid`, the commits, the prompts in
   `docs/prompts/` and the discovery reports that introduced them. Say what each consumer relies on them for: grouped
   edges (`isGrouped`), containers, inheritance bars (`BarOrientation`), IR arcs (`isArcIR`, `arcOnElkRoute`), diamond fit,
   self-loops, the onto rail, model mode. List what would break or change if the router drew every edge.
3. Confirm the cause on the real page, not only in code: on Tiny (Expr, Stmt, full) and on one FSM and one Petri scene,
   run auto-layout through the dev server on a probe port (never 3000, 3001, 3003), then count per scene, with the
   overlap audit helper of P-2026-12-13-1345 (`overlapAudit.ts`) where it applies: edges on a bar or trunk, edges under
   16 px from a tree, collinear stacked pairs, edges through node bodies, crossings, labels farther than 12 px from
   their path. Count once with ELK routes (today) and once with the router (ELK routes ignored by a local, uncommitted
   probe switch). Then drag one node and check that its edges switch to the router; report whether they do.
4. Measure the cost of the router right after an auto-layout, when every edge is recomputed at once: Tiny full and the
   40-node grid, cold and warm, against today's ELK path. Report the drag frame too.
5. Propose the smallest change for option A: where to stop storing or reading ELK edge routes, what to keep (node
   positions, possibly container geometry), how labels are placed afterwards, and whether any consumer from step 2
   needs ELK routes to stay (then say which, and why, and propose how to keep it narrow).

Save the report as `docs/discovery/discovery_2026-12-13_elk_routes_after_autolayout.md`. Minimum content: goal, files
read with full paths, findings, the before/after table of step 3, the costs of step 4, the proposal, risks, questions
for Alfonso. The hard stop is not complete until the report is written and committed (`git add` that file only). Then
stop with `Outcome: hard-stop`.

## Phase 2: implementation (only on GO in this session)

Implement the change approved in the GO. Tests first: a vitest that fails today, showing that after auto-layout an edge
is drawn by the router (for instance, its points avoid a tree segment or follow the lane shift), and passes after.
Keep the Phase 1 counts as pinned values in the test where they are deterministic. Gates: typecheck, vitest (compare
against the baseline; report new reds by name and whether they pass isolated), build. Touch only the files the GO lists.
Commit with a conventional message in English, the Prompt-ID in the subject, and the trailers

```
Model: chat via lane-run
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01DQt9R3GEAraubdGddMBf8k
```

Closure only on a later message: log entry in `docs/log-inbox/maintenance.md` and this Status line set to
`eseguito <date> · lane full · Phase 2 <sha> (visual GO owed) · log entry in docs/log-inbox/maintenance.md`.
