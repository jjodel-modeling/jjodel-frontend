# fsm: seven name labels with no free position (edge-labels L1 residual)

Prompt-ID: P-2026-12-17-0821
Chat: C-2026-12-10-1316
Front: maintenance
Lane: full (edge labels; two-phase, Phase 1 hard stop, Phase 2 on GO in the same session). Low priority.
Status: eseguito 2026-12-17 · lane fsm-labels · e1e820d30 · verifica visiva passata 2026-12-17 (page probe s1..s3, screenshots read by the lane; Alfonso not yet)
Request: Alfonso, chat C-2026-12-10-1316, 2026-12-17 08:16 («ok alle raccomandazioni», questions 2 and 5 of the 03:48 summary).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-fsmlabels`, branch `fsm-labels`, cut from `alfonso-frontend-jjtl` at `e7d62ca87` plus the commit that adds
this prompt. Model and tier as pinned (RC-16). No critical-zone go-ahead.

## COSA

1. Slice L1 of P-2026-12-17-0100 (merge `0c752fbc6`) places edge labels with a collision check. On fsm (3 nodes, 10 edges)
   labels on other edges fell from 17 to 7, but labels nearer another edge than their own rose from 6 to 8: seven name labels
   find no free candidate (initialState, currentState, finalState, incomingTransition, owningFSM, source, target). Goal: misattributed
   and labEdge on fsm not higher than the trunk (6 and 17 are the trunk's, over three runs), better if lower; gcd2 and every other
   scene unchanged (0/0/0/0 on gcd2 after Auto layout). Candidate ideas to measure: positions beyond the far end of the segment,
   along the other segments of the path, a leader line, a shortened name with the full name in the tooltip. Pick by measure.
2. Docs-only, same branch, separate commit: `npm run check:docs` is red on the inherited entry at `docs/claude-code-log.md:18`
   (2026-12-04, missing the Corregge and Causa fields). Fill them from that entry's own commit and report; do not touch other entries
   unless check:docs names them.

## DOVE

`frontend/src/components/editor-v2/utils/edgeLabelPlacement.ts` and its test, `edges/UnifiedEdge.tsx` only if needed; probe and scenes
of `docs/discovery/discovery_2026-12-17_edge_labels.md`; `docs/claude-code-log.md`.

## COME

Phase 1: baseline (three runs on fsm and tiny2ebnf), prototypes, report `docs/discovery/discovery_2026-12-17_fsm_label_slots.md` with
questions each with a Recommended answer, committed alone with the trailers; hard stop. Phase 2 on GO: slice, tests red on trunk and
green after, routing identical to the trunk, drag p50 within 10%, typecheck, build, full vitest (reds against trunk), the docs fix,
inbox entry `docs/log-inbox/fsm-labels.md`, Status `eseguito ...`; final line `Outcome: hard-stop`. Probes and suite only at load < 20
in the foreground; no background task left at a hard stop. Out of scope: routing, fix B, IR labels.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-17_edge_labels.md`, commit `6bc6a71dd`.
