# Stacked edges: near-parallel runs, end labels piled up, edges grazing node borders

Prompt-ID: P-2026-12-15-1032
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge routing; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: eseguito 2026-12-15, Phase 2 S1 13bc699b9 (then/else crossing deferred to item 5)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-15 10:32 («Edge accatastati»), after the screenshots of Tiny of 2026-12-13 20:19 and 23:26.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-stacked`, branch `stacked-edges`, cut from `alfonso-frontend-jjtl` at 154422bbf plus the commit that
adds this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead: if the fix needs `portDistribution.ts`
or any other file of CLAUDE.md §3.2, stop with `Outcome: question`. Before anything else: `pwd`, branch, `git log -1`
and `git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-15-1032 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents. Long commands in the foreground through `node scripts/run-quiet.mjs`; start a probe or a full vitest only
at 1-minute load below 20 (check `uptime`, wait in the foreground otherwise). No push, no merge. Time limit 90 minutes
of work, waiting for load excluded. Probes write to files and print summaries only. If the context ceiling comes close,
write the handoff with the six standard headings and stop.

## Context

Since 154422bbf the router draws every edge after the toolbar Auto layout (R-VP-61, outside derived IR notations), trees
are lane occupants, lanes keep 16 px (`LANE_MIN_GAP`), and a pass after routing swaps same-side slots that cross next to
the node (`routeSlotSwaps.ts`). On Tiny after Auto layout Alfonso's screenshots still show:

1. `BinaryExpr`→`Expr` running along the Expr inheritance bar (onTree; measured by P-2026-12-13-2021, about 100 px at
   y 1065 against the bar at 1066) and `While.body` collinear with a Stmt branch (44 px).
2. `then` and `else` (If → Stmt) climbing 6-8 px apart instead of 16, their labels on top of each other.
3. End labels piled up: multiplicities "1", "1", "0..*" under Stmt, and "1—1" at the right side of Expr where `value`,
   `left` and `right` arrive 13 px apart.
4. Edges grazing node borders: `oper` (UnaryExpr → Expr) about 15 px from VarRef's left border with its label over the
   box, `init` (Decl → Expr) running on VarRef's right border.
5. The If inheritance branch doglegs right into the corridor of `then`/`else` instead of rising straight to the bar.
6. On the audit scenes, 325 collinear edge-edge pairs, unchanged by the tree lane (P-2026-12-13-1345 report §5: clamp
   versus one-shot grouping).

7. Alfonso's own project, the one the screenshots come from: `~/.jjodel-lanes/fixtures/alfonso_tiny_gcd2.jjodel`
   ("JjSem demo gcd2 copy2", one metamodel, two models; exported 2026-12-15 10:34). Import it, open its metamodel tab,
   and measure it twice: as stored (Alfonso's own positions) and after the toolbar Auto layout. It is the primary scene
   of this lane: the cases above must be named on it. Also check there the crossings at the node of Program, Decl and
   If/then/else, which the hand-made fixtures of P-2026-12-13-2327 did not reproduce, and report them.

Out of scope here: label attribution for ELK (fix B of P-2026-12-14-0952), the label halo, derived IR notations.

## Phase 1: discovery (read-only)

1. Reproduce on the real page after the toolbar Auto layout: tiny, tinyExpr, tinyStmt, tiny2ebnf, fsm, petri, with the
   probe and the audit of P-2026-12-13-2327 (`frontend/scripts/probe/_tmp_route_slots.ts`, `overlapAudit.ts`). Add the
   measures this lane needs: pairs of parallel segments closer than 16 px (near), collinear pairs (col), end labels whose
   boxes overlap each other or a node box, label boxes over a foreign edge, segments within 8 px of a non-incident node
   border (graze). Name items 1-5 above in the counts where they appear.
2. For each item, find where the geometry is decided and why the current mechanism does not prevent it: lane assignment
   and its clamp (`edgeLanes.ts`), tree occupants, avoidance margin (`edgeUtils.ts` `avoidNodeRects`), A* above the cap,
   end-label placement (`UnifiedEdge.tsx` around the end labels), the tree branch geometry (`useTreeLayout.ts`). File and
   line for each.
3. Design the smallest set of fixes, one per mechanism, ordered by visible effect and risk; say which can ship alone.
   Candidates to evaluate, not to adopt blindly: lanes for segments that share a corridor but not an exact coordinate
   (near-parallel grouping), a clearance margin from non-incident node borders in avoidance and lanes, end labels placed
   on the free side of the end and nudged apart, treating the tree branch's corridor as reserved.
4. Prototype locally (uncommitted) the two fixes with the largest effect and measure them on the scenes of step 1 and on
   grid20/grid40/mm30/mm40 offline: near, col, crossings, onTree, nearTree, body, graze, label overlaps; plus Tiny cold,
   warm and drag frame. Grids must not regress.

Save the report as `docs/discovery/discovery_2026-12-15_stacked_edges.md` (goal, files read with full paths, findings,
before/after tables, costs, proposal with slices, risks, questions for Alfonso) and commit that file only, with the
trailers

```
Model: chat via lane-run
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01DQt9R3GEAraubdGddMBf8k
```

Then stop with `Outcome: hard-stop`.

## Phase 2: implementation (only on GO in this session)

The slice the GO names, tests first (red today, green after), the step 1 probe rerun after the change, gates
(typecheck, vitest against baseline with new reds rerun alone, build), commit with the trailers above. No push, no
merge. Closure only on a later message.
