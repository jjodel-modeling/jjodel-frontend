# Why a second Auto layout depends on the slots of the first

Prompt-ID: P-2026-12-14-0952
Chat: C-2026-12-10-1316
Front: maintenance
Lane: discovery (read-only, hard stop)
Status: eseguito 2026-12-15 · lane discovery + fix A · report a46b034a7 · fix 80b37579f (visual GO owed) · log entry in docs/log-inbox/maintenance.md
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-14 09:50 («si»): discovery before merging `route-aware-slots`.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-routeslot`, branch `route-aware-slots`, at 273764965 (Phase 2 of P-2026-12-13-2327) plus the commit
that adds this prompt. Model and tier as pinned (RC-16). Read-only: the only file to commit is the report. Before
anything else: `pwd`, branch, `git log -1` and `git status` are as stated here (two untracked `_tmp_` test files are
expected; leave them alone). Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-14-0952 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`).
No subagents. Long commands in the foreground through `node scripts/run-quiet.mjs`. No push, no merge. Time limit 60
minutes. Probes write to files and print summaries only. If the context ceiling comes close, write the handoff with
the six standard headings and stop.

## Context

P-2026-12-13-2327 added a pass after routing (`utils/routeSlotSwaps.ts`, registry in `handlePosition.ts`) that swaps
same-side slots when two drawn paths cross next to their shared node. On the page, petri (plain metamodel) after the
first toolbar Auto layout gives the same node positions with the pass on or off; after the second Auto layout the
positions differ by about 16 px with the pass on, and one edge (PetriNet→Transition, x 505) runs 3 px inside ArcTP
(right border 508): body 0 → 1, twice. Offline, the same layout gives body 0 with and without the pass. Probe:
`frontend/scripts/probe/_tmp_route_slots.ts`; snapshots in `~/.jjodel-lanes/P-2026-12-13-2327/`.

An Auto layout should depend on the model, not on the slots left by the previous layout. Something feeds slot state
into ELK's input.

## Discovery

1. Find what the toolbar Auto layout reads that a slot swap can change: handle ids or positions passed to ELK as ports,
   `sourceHandle`/`targetHandle` of the edges, node sizes measured from the DOM, pinned ends, the swap registry itself
   (is it cleared before the layout?), `applyDistribution` running between the two clicks. Name each with file and line.
2. Confirm on the page with the probe: petri, two Auto layouts, pass on and off, compare ELK's input (dump it) and the
   resulting positions. Then the same with the registry forced empty before the second layout. Load first: if the
   1-minute load average is above 20, wait.
3. Explain the body 0 → 1: is it the new positions alone (then the router's avoidance margin is the defect, measure
   the gap), or something the pass does at those positions?
4. Propose the smallest fix (for instance clearing the swap registry and the handle state at the start of
   `handleAutoLayout`, or not passing slot-derived ports to ELK), with the files it touches, and say whether it belongs
   in this branch before the merge.

Save the report as `docs/discovery/discovery_2026-12-14_autolayout_slot_dependency.md` (goal, files read with full
paths, findings, measurements, proposal, risks, questions for Alfonso) and commit that file only, with the trailers

```
Model: chat via lane-run
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01DQt9R3GEAraubdGddMBf8k
```

Then stop with `Outcome: hard-stop`.
