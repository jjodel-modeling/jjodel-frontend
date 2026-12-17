# Discovery 2026-12-17 — fsm: seven name labels with no free position (edge-labels L1 residual)

- Prompt-ID: P-2026-12-17-0821 (Phase 1, read-only), prompt `docs/prompts/claude_2026-12-17_0821_prompt_fsm_label_slots.md`
- Sessions: 94d398cb-6587-4199-91a7-8c2445696cbf (baseline, probe, prototypes; context ceiling), continuation session
  (fidelity on b1..b3, report)
- Tree: `~/jjodel-w-fsmlabels`, branch `fsm-labels`, HEAD 53d1d7e88 (= L1 of P-2026-12-17-0100 merged, `0c752fbc6`);
  executor model Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Page measures were taken on HEAD 53d1d7e88 (tags
  `b1`, `b2`, `b3`); prototypes were measured offline, by replaying a copy of the placement with knobs over the saved page
  snapshots of `b1..b3` and of P-2026-12-17-0100 (tags `t0`, `t0b`, `t0c` = trunk before L1; `L1c`, `L1d`, `L1e` = L1).
  No product file was edited. Scratch, untracked and not committed: `frontend/src/components/editor-v2/utils/__tests__/_tmp_elpProto.ts`
  (prototype), `.../__tests__/_tmp_fsmSlots.test.ts` (replay and metrics), `frontend/scripts/probe/_tmp_fsm_slots.ts` (page
  probe, gitignored); copies, snapshots, PNGs and the raw results (`el_base.json`, `el_replay.json`) in
  `~/.jjodel-lanes/P-2026-12-17-0821/`.

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | On fsm, L1 leaves name labels with no free candidate, and those are what keep labEdge 7 and mis 8 | **holds** (F1, F2) |
| H2 | More candidates along the same segments (beyond the segment ends) free them | **falsified**: labEdge 7 -> 4-5 but mis 8 -> 9, and tiny2ebnf amb 0 -> 1 (F4) |
| H3 | A leader line from a free spot far from the line frees them | **partly**: gated, fsm 3-5/4-6/5-7 (labEdge/mis/amb), below the trunk, other scenes unchanged; still 4+ misattributed (F4) |
| H4 | A shortened name frees them | **falsified**: the free widths cut names to 1-6 characters (`initialState` to 1, `incomingTransition` to 1) (F4) |
| H5 | Turning a name along a vertical segment (rotate -90deg) frees it: the fsm verticals are 23 px apart, a turned label needs 14 | **holds**, gated: fsm 1/3/4; with turned cards too 1/1/2; with a leader fallback 0/0/1; no label moves on any other scene (F4, F5) |
| H6 | The gate can be built so that no label of another scene moves | **holds** on every saved snapshot (68 old + 18 new) (F5) |
| H7 | Auto layout's ELK input stays the trunk's with a turned label | **holds by read**: the read swaps the whole `style.transform` back to the unplaced one, a `rotate()` included (F6) |

## 2. Goal

Bring misattributed (mis) and labEdge on fsm to the trunk's level or lower (trunk: mis 6, labEdge 17, three runs), with gcd2
and every other scene unchanged; pick among beyond-the-end positions, other segments, leader line, shortened name, by measure.

## 3. Method

- Page probe (rebuilt, the P-2026-12-17-0100 one was gone with its worktree): fresh project per scene, `.ecore` through the
  file input, `DockManager.open2`, `Auto layout` twice (cold, warm), one drag (fsm: Transition +96,+32 px; tiny2ebnf: Stmt),
  settle = path registry version, node positions and label transforms stable for 1.2 s. Snapshot = nodes, every drawn path
  from `getEdgePathRegistry` (tree paths marked), every label box with its owner edge, flow coordinates. Run with
  `EL_TAG=bN node scripts/lane-run.mjs probe ~/jjodel-w-fsmlabels scripts/probe/_tmp_fsm_slots.ts --port 3098 --id P-2026-12-17-0821`.
- Metrics (offline, `_tmp_fsmSlots.test.ts`): labTree = label crosses a tree path; labLab, labNode = overlaps; labEdge =
  (label, foreign non-tree path) pairs crossing, box inset 1 px; mis = a foreign non-tree path nearer than the own one by
  > 1 px; amb = a foreign one within own + 1 px.
- Positive control of the metrics: on the 68 saved snapshots of P-2026-12-17-0100 the offline labTree/labNode/labEdge/mis/amb
  equal the old probe's counts on every one; labLab differs by one on 13 pre-L1 snapshots only.
- Replay fidelity (the replay of the merged L1 against the page's own boxes, max corner difference): see F3.

## 4. Findings

**F1 (measured, HEAD 53d1d7e88, b1/b2/b3).** Baseline, labTree/labLab/labNode/labEdge/mis/amb, no page error, no ownerless label:

| scene | cold | warm | drag |
|---|---|---|---|
| fsm (b1, b2, b3) | 0/0/0/7/8/9 | 0/0/0/7/8/9 | 0/0/0/6/7/8 |
| tiny2ebnf b1, b2 | 1/0/0/0/0/0 | 1/0/0/0/0/0 | 1/0/0/0/0/1 |
| tiny2ebnf b3 | 0/0/0/0/0/1 | 0/0/0/0/0/1 | 0/0/0/0/0/2 |

Trunk before L1 (old tags, page): fsm warm labEdge 17/17/19, mis 6/6/6 (the prompt's 17 and 6). Settle: cold fsm 1429 ms
on the first scene of a fresh vite (b1), 482-485 ms otherwise; tiny2ebnf ~490 ms. Drag p50 16.7-16.9 ms.

**F2 (read + measured).** When no candidate is free L1 takes the least weighted one:
`frontend/src/components/editor-v2/utils/edgeLabelPlacement.ts:7` "When no candidate is free, the one with the lowest weighted
conflict count wins", and the candidates of a name are side slots along each segment, then the label centred on its own
line (`:165` "Last resort (never free: it covers its own line)"). On fsm the seven names with no free candidate, every run:
initialState, currentState, finalState, incomingTransition, owningFSM, source, target. Geometry: five verticals FSM->State
at x 271/295/318/341 and owningFSM 365->381, 23 px apart; the labels are 48-111 px wide, so no horizontal slot fits between
two verticals. Two cardinalities are misattributed in every run: `0..1` of initialState and of currentState.

**F3 (measured).** Replay fidelity on b1..b3: fsm cold/warm/drag 0.24 px max on every label. tiny2ebnf: cards 3-4 px
(`0..1` at 520.5,302 page vs 523.5,302 replay; on b3 two more at y 710); on b1 and b2 the name `left` differs by 169 px
(page 511.9,734.0, replay 536.4,903.0), which is the page's labTree 1 that the replay does not reproduce (replay 0/0/0/0/0/0).
Cause not found: a page-vs-replay gap on tiny2ebnf, named and not closed. On the old tags drag snapshots differed up to 55 px
on 3 labels (fsm drag here: 0.24 px).

**F4 (measured, offline, fsm cold/warm on b1..b3 and on the 6 old tags unless noted).** labEdge/mis/amb; c = labels moved vs L1:

| variant | fsm cold/warm | fsm drag | other scenes |
|---|---|---|---|
| L1 (HEAD) | 7/8/9 | 6/7/8 (b), 5/6/7-8 (L1 tags) | - |
| beyond the segment ends, ungated | 4-5/9/10 | | tiny2ebnf amb 0 -> 1 |
| attribution weight 10, ungated | 5-6/6-7/7-8, labLab 1, labNode 0-1 | | labels move |
| shortened name, widest free | 3-4/4-5/5-6 | | names cut to 1-6 chars: rejected |
| leader only, gated | 3-5/4-6/5-7 | 4-5/5-6 | unchanged |
| turned names (vertical segments, thickness 14), gated | 1/3/4, c6 | 1/3/4 | unchanged |
| turned names + turned cards, gated | 1/1/2, c8 | 0/0/1 | unchanged |
| turned names + cards + leader fallback, gated | 0/0/1, c9, leader crossings 0 | 0/0/1 | unchanged |

labTree/labLab/labNode stay 0 on fsm in every gated variant. Moved with turned names + cards (b1 cold): two cards `0..1`
(turned), initialState, currentState, finalState, owningFSM, source (turned), target (moved by the knock-on, not turned);
the leader fallback adds incomingTransition (111 px, its vertical is 98 px: too short to turn). Turned-name candidates
(prototype): along each vertical segment at least as long as the label, 13 slides 12 px apart around the middle, both sides,
3 px off the line, box thickness 14 = the text span (10 px font, `frontend/src/components/editor-v2/EditorV2.scss:3155`
"font-size: 10px;", `:3158` "padding: 1px 4px;"). Thickness 12/14/16 give the same counts; 18 (the measured div height, its
2 px padding included, `frontend/src/styles/diagram.scss:565` "padding: 2px 6px;") raises amb by 1 on t0c.

**F5 (measured).** The gate: extra candidates (turned, leader) are tried only when (a) L1 finds no free candidate, (b) L1's
own pick is flagged by the probe's criteria (overlaps a node, a label or a foreign line, or a foreign non-tree line is nearer
by > 1 px), and (c) an extra candidate is free. With it no label moves on any non-fsm scene of the 68 old snapshots (gcd2
stored/cold/warm/drag, tiny, tinyExpr, tinyStmt, tiny2ebnf, petri) nor on tiny2ebnf b1..b3. Weaker gates moved gcd2
`left`/`right`, tiny2ebnf `then`, tiny cards, petri `arcTP` with equal metrics. Caveat from F3: the replay does not reproduce
the page position of tiny2ebnf `left` on b1/b2 (on a tree line there); whether the gate fires on it on the page is measured
only in Phase 2.

**F6 (read).** Auto layout reads each placed label where it stood unplaced, by swapping the whole transform:
`frontend/src/components/editor-v2/EditorV2.tsx:4554-4558`
"const unplaced = el.dataset.unplacedTransform; ... if (unplaced) el.style.transform = unplaced; const r = el.getBoundingClientRect();
if (unplaced) el.style.transform = placedTransform;". The name div sets it whenever the label is placed
(F7, `frontend/src/components/editor-v2/edges/UnifiedEdge.tsx:1409` "data-unplaced-transform={placedRole ? unplacedRoleTransform : undefined}"),
and the placed transform is `:882` "const roleTransform = placedRole ? `translate(-50%, -50%) translate(${placedRole.x}px, ${placedRole.y}px)` : unplacedRoleTransform;".
A `rotate(-90deg)` appended to `roleTransform` (and to the card's placed transform, `:1441`) is swapped out with it: ELK's
input stays the trunk's, no change in `EditorV2.tsx` needed. Inferred from the read, to be measured in Phase 2 (routing
identical to the trunk).

## 5. Dependencies and risks

- Phase 2 touches `edgeLabelPlacement.ts` (gated extra candidates; `PlacedEdgeLabels` gains an optional `rot` flag, rule 11
  allows optional properties), its test, and `UnifiedEdge.tsx` (append `rotate(-90deg)` to the placed transforms when `rot`).
  No sync or critical-zone file. 2-3 product files plus the log and the inbox.
- A turned label reads bottom-to-top: a visible change on fsm only (6 names, 2 cards). No other scene moves (F5).
- tiny2ebnf page-vs-replay gap (F3): measured on the page in Phase 2; any move there is a stop.
- Drag: the extra candidates are evaluated only for labels with no free L1 slot; cost to be measured (p50 within 10%).

## 6. Questions

1. GO for the slice = gated turned name labels along vertical segments (pure helper + `rotate(-90deg)` in `UnifiedEdge`, box thickness 14)? Recommended: yes (fsm mis 8 -> 3, labEdge 7 -> 1, no other scene moves).
2. Turned cardinalities too (only when flagged)? Recommended: yes (fsm mis 3 -> 1, drag 0; no other scene moves).
3. Leader-line fallback for the last residual (incomingTransition; a new SVG element in `UnifiedEdge`)? Recommended: no for now (residual 1/1 is already below the trunk's 17/6; it adds a drawn element).
4. Beyond-the-end positions and shortened names: dropped? Recommended: yes, rejected by measure (F4).
5. Keep the rebuilt page probe uncommitted (gitignored `_tmp_`), its method recorded here? Recommended: yes.

```findings
{"id":"P-2026-12-17-0821#F1","hypothesis":"on fsm L1 leaves seven name labels with no free candidate, labEdge 7 mis 8 cold/warm","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLabelPlacement.ts","blob":"ba4ab02132d4fe208d3354bbbbe697d81fef0e99","lines":"215-223"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLabelPlacement.ts","blob":"ba4ab02132d4fe208d3354bbbbe697d81fef0e99"},{"path":"frontend/src/components/editor-v2/edges/UnifiedEdge.tsx","blob":"2b3c7c7600f0fc09816bb7b20071f3daef151680"}],"quote":"When no candidate is free, the one with the lowest weighted conflict count wins."}
{"id":"P-2026-12-17-0821#F2","hypothesis":"the last-resort name candidate is centred on its own line and never free","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLabelPlacement.ts","blob":"ba4ab02132d4fe208d3354bbbbe697d81fef0e99","lines":"165-175"}],"depends_on":[{"path":"frontend/src/components/editor-v2/utils/edgeLabelPlacement.ts","blob":"ba4ab02132d4fe208d3354bbbbe697d81fef0e99"}],"quote":"// Last resort (never free: it covers its own line): centred on the line, as the unplaced label"}
{"id":"P-2026-12-17-0821#F4","hypothesis":"the name text span is 14 px tall (10 px font, 1 px vertical padding), the box thickness of a turned label","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/EditorV2.scss","blob":"0da31f961015105cc46152ec3a1a6f878a25cc69","lines":"3153-3163"}],"depends_on":[{"path":"frontend/src/components/editor-v2/EditorV2.scss","blob":"0da31f961015105cc46152ec3a1a6f878a25cc69"},{"path":"frontend/src/styles/diagram.scss","blob":"1e8383e3a96e105f33daa91e9b9ea7a3a83261c7"}],"quote":"font-size: 10px;"}
{"id":"P-2026-12-17-0821#F6","hypothesis":"Auto layout reads a placed label at its unplaced transform, so a rotate() in the placed transform does not reach ELK","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"e7dfa0a030772c8e18524ee059cde49136f10425","lines":"4554-4558"}],"depends_on":[{"path":"frontend/src/components/editor-v2/EditorV2.tsx","blob":"e7dfa0a030772c8e18524ee059cde49136f10425"},{"path":"frontend/src/components/editor-v2/edges/UnifiedEdge.tsx","blob":"2b3c7c7600f0fc09816bb7b20071f3daef151680"}],"quote":"if (unplaced) el.style.transform = unplaced;"}
{"id":"P-2026-12-17-0821#F7","hypothesis":"the name div carries the unplaced transform whenever it is placed","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/edges/UnifiedEdge.tsx","blob":"2b3c7c7600f0fc09816bb7b20071f3daef151680","lines":"1409"}],"depends_on":[{"path":"frontend/src/components/editor-v2/edges/UnifiedEdge.tsx","blob":"2b3c7c7600f0fc09816bb7b20071f3daef151680"}],"quote":"data-unplaced-transform={placedRole ? unplacedRoleTransform : undefined}"}
```
