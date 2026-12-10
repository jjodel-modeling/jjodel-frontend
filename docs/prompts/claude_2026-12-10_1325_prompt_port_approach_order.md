# Port order by approach coordinate: discovery, then Phase 2

Prompt-ID: P-2026-12-10-1325
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (critical zone: `portDistribution.ts`; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session)
Status: Phase 1 eseguita 2026-12-10 · lane full · report docs/discovery/discovery_2026-12-10_port_approach_order.md · Phase 2 waits for the GO
Depends: none
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-10 13:19, «prepara il prompt di discovery (read-only) e procedi all'implementazione in /lane auto»

Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-portorder`, branch `port-approach-order`, cut from `alfonso-frontend-jjtl` at the commit that adds
this prompt. Model and tier as pinned (RC-16). Critical-zone go-ahead for this lane only (RC-30), given by Alfonso in
chat at 13:19; it covers `portDistribution.ts` and, if the discovery proves it necessary, `handlePosition.ts` and
`DynamicHandles.tsx`. Nothing else in CLAUDE.md §3.2. Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline
Every reply opens with `[P-2026-12-10-1325 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents, no background tasks. No push, no merge. Time limit 90 minutes.

## Context (do not redo the analysis)
On a metamodel with three classes stacked vertically (FSM on top, State in the middle, Transition at the bottom), the
containment edge `FSM.transition` leaves FSM on its right side, runs down a corridor to the right of State
(x around 415 in the screenshot), then turns left along a horizontal line just above Transition and enters the
**leftmost** slot of Transition's top side. On that horizontal run it crosses `outgoingTransition`,
`incomingTransition`, `source` and `target` (four line hops drawn). The right side of Transition is free.

Hypothesis to falsify: `sortSideGroups` (`frontend/src/components/editor-v2/utils/portDistribution.ts:126-157`) orders
the groups of a side by `averagePosition(otherNodeIds)`, the centre of the node at the other end. FSM's centre
(x around 213) is the leftmost of all partners, so its edge gets slot 0 on Transition's top side, while the route
actually approaches from the right corridor. The sort key reflects where the partner node sits, not where the edge
arrives from.

Proposed fix (to confirm or replace with evidence): sort the slots of a side by the **approach coordinate**: for
top/bottom sides the x of the last vertical segment before entry, for left/right sides the y of the last horizontal
segment. For a direct edge it equals the partner centre (no change); for a detour it is the corridor coordinate.
Break the circularity (slot depends on route, route depends on slot) in two passes: side and corridor first (they do
not depend on the slot), then sort, then re-route only the edges of a side whose slot changed. Same O(k log k) per
side; no global crossing optimiser.

## WHAT

### Phase 1, read-only discovery (hard stop at the end)
1. Read CLAUDE.md §3 (including §3.10 role-aware bucket keys and the cross-reference to `handlePosition.ts` and
   `DynamicHandles.tsx`), §5 «Visual bugs: specify before diagnosing», and `docs/decisions.md` rows on edge routing
   (search `Eroute`, `Manhattan`, `portDistribution`, `hop`, `crossing` in `docs/decisions.md`, `docs/ratifiche/`,
   `docs/discovery/`; report each search with a positive control, R-RAIL-28/31, quoted globs).
2. Find where the route of an edge is computed (Manhattan path, corridor or obstacle avoidance, line hops), whether it
   runs before or after `portDistribution`, and whether the corridor coordinate is available, or cheaply computable,
   before the slots are fixed. Quote `file:line`.
3. Confirm or refute the hypothesis with a reproduction: a unit-level fixture with the three nodes and the edges of
   the screenshot (FSM: ops `run()`, `reset()`; references `ownedState` 0..*, `initialState` 1, `currentState` 0..1,
   `finalState` 1..*, containment `transition`; State: `outgoingTransition`, `incomingTransition` 0..*, `owningFSM` 1;
   Transition: `source` 1, `target` 1). Record the slot order the current code produces on Transition's top side and
   the number of crossings of `transition`.
4. Measure the cost: time of the port distribution plus routing on the largest metamodel fixture available in the
   tests or `docs/benchmarks/`, current code, median of at least 20 runs.
5. Layer Impact Report (CLAUDE.md §3) for the proposed change.

Save the report as `docs/discovery/discovery_2026-12-10_port_approach_order.md` with `## 0. Answer in brief` first,
the hypothesis, files read with full paths, findings with `file:line` and verbatim quotes, the design of the change
(file list, the two passes, what stays untouched), the Layer Impact Report, risks, the acceptance tests you will
write, questions each with one `Recommended:`. Commit the report only (`git add` the report path), Status flip to
`Phase 1 eseguita` in the same commit. End with `Outcome: hard-stop`.

### Phase 2 (only after a GO resumed in this session)
Tests first: the fixture of step 3 asserting (a) zero crossings for `transition` and the slot of `transition` at the
right end of Transition's top side, or on its right side if the GO says so; (b) on every existing
`portDistribution.test.ts` and `handlePosition.test.ts` case, total crossings not higher than before and slot orders
unchanged for edges whose route is direct; (c) determinism (same input, same order, ties broken as today). Then the
implementation, in the file list the GO confirms. Then the bench of step 4 on the new code: median within 5% of the
baseline, numbers in the log entry. Gates: `npm run typecheck` against the CLAUDE.md §17 baseline, `npx vitest run`
on the two test files and the edge routing tests, `npm run build`. Code commit, then the log entry in
`docs/log-inbox/maintenance.md` and the Status flip, left uncommitted while the visual check is due (RC-17).
End with `Outcome: hard-stop` (visual check due).

## HARD STOP
After the Phase 1 report. After the Phase 2 code commit. On any need to touch a file outside the go-ahead above.

## NON FARE
No change to bucket keys, side selection or routing outside the sort key and the re-route of the side's edges, unless
the report shows it is required and the GO accepts it. No `VersionFixer` bump (no persisted view changes). No new
dependency. No refactoring of adjacent code.

## RIFERIMENTI
CLAUDE.md §3, §3.10, §5, §17; `docs/HARNESS-DOCS.md` §4.1, §4.2, §7; RC-17, RC-23, RC-30; Eroute rows in
`docs/decisions.md`.
