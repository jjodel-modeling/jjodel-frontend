# Slot order from the routed path: crossings at the node after auto-layout

Prompt-ID: P-2026-12-13-2327
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge routing; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-14 · lane full · Phase 1 e98890985 · Phase 2 273764965, fix 80b37579f (visual GO owed) · log entry in docs/log-inbox/maintenance.md
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-13 23:26, three crops of Tiny after auto-layout: «alcune cose che secondo me non vanno bene». Discovery approved at 23:27 («si procedi»).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-routeslot`, branch `route-aware-slots`, cut from `alfonso-frontend-jjtl` at 528b9c3cb plus the
commit that adds this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: if the fix needs
`portDistribution.ts` or any other file of CLAUDE.md §3.2, stop with `Outcome: question`. Before anything else: `pwd`,
branch, `git log -1` and `git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-2327 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents. Long commands (vitest, build, probes) in the foreground through `node scripts/run-quiet.mjs`; if the tool
moves one to the background, say so. No push, no merge. Time limit 90 minutes. Context is the binding limit: probes
write to files and print summaries only, tail outputs. If the ceiling comes close, write the handoff with the six
standard headings (Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks) and stop.

## Context

Since a51cfb32b (P-2026-12-13-2021, R-VP-61) the router draws every edge after the toolbar Auto layout, outside derived
IR notations. Alfonso's crops of Tiny after auto-layout show edges that cross each other right at the node where a
swap of the two slots on that side would remove the crossing:

1. Program, bottom side: two compositions (`vars`, `body`). The one leaving from the right slot goes down a few px,
   turns left and hops over the other just under the node.
2. Decl, top side: `var` (from VarRef) arrives and hops over the horizontal run of the composition leaving Decl's
   diamond, right above the node.
3. Stmt / If: `then` and `else` cross each other and the If inheritance branch on their way to Stmt (their spacing is
   the stacked-edges lane's business, not this one).

Hypothesis (the chat's, unverified): slot order on a side is decided from where the partner node is
(`handlePosition.computeSidePositions`, approach key in `approachSideSwitch.ts`), and so is the node-local swap of
P-2026-12-10-2250 (`nodeLocalSideSwaps`). After auto-layout many edges take a long way round other nodes, so the
first turn of the drawn path goes the opposite way from the partner's direction (`vars` runs down the far left even
though Decl is right of Stmt). The slot is chosen for one direction and the line leaves in the other.

## Phase 1: discovery (read-only)

1. Reproduce on the real page: Tiny full, Tiny Expr, Tiny Stmt, one FSM and one Petri scene (plain metamodel, as in
   the P-2026-12-13-2021 probe, `frontend/scripts/probe/_tmp_elk_routes_after_layout.ts`), toolbar Auto layout on a
   probe port (never 3000, 3001, 3003). Count crossings within 24 px of a node border between two edges that share
   that node and side ("node crossings"), and say for each whether swapping the two slots removes it. Include the
   three cases above by name.
2. Confirm or refute the hypothesis: for each node crossing, the approach key used for the slot versus the direction
   of the first turn of the drawn path. Find where the path is fixed (avoidance, A* above the cap, lane shifts) and
   whether the slot order can see it. Read why `nodeLocalSideSwaps` did not fire on these cases.
3. Design the smallest fix. The chat's sketch: a pass after routing that, per node and side, compares the first turns
   of the drawn paths, swaps the slots of pairs that cross near the node, and reroutes only those edges, bounded (one
   round, or until no swap). Compare with any cheaper alternative you find (for instance feeding the first-turn
   direction back into the approach key). Say whether it touches `portDistribution.ts` or other §3.2 files.
4. Prototype it locally (uncommitted) and measure on the scenes of step 1 and on the 40-node grid: node crossings,
   total crossings, edges on or under 16 px from a tree, collinear pairs, body crossings, and the cost (Tiny and grid40,
   cold and warm, drag frame). Grids must not regress.

Save the report as `docs/discovery/discovery_2026-12-13_route_aware_slots.md`. Minimum content: goal, files read with
full paths, findings, the before/after table, the costs, the proposal, risks, questions for Alfonso. The hard stop is
not complete until the report is written and committed (`git add` that file only). Then stop with `Outcome: hard-stop`.

## Phase 2: implementation (only on GO in this session)

Implement the change approved in the GO. Tests first: a vitest that fails today on a fixture reproducing case 1 or 2
(a node crossing removable by a swap), and passes after. Pin the Phase 1 counts where deterministic. Gates: typecheck,
vitest (compare against the baseline; report new reds by name and whether they pass isolated), build. Re-run the
step 1 probe after the change. Touch only the files the GO lists. Commit with a conventional message in English, the
Prompt-ID in the subject, and the trailers

```
Model: chat via lane-run
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01DQt9R3GEAraubdGddMBf8k
```

Closure only on a later message: log entry in `docs/log-inbox/maintenance.md` and this Status line set to
`eseguito <date> · lane full · Phase 2 <sha> (visual GO owed) · log entry in docs/log-inbox/maintenance.md`.
