# Chat C-2026-11-27-2037: DCN class-level concrete syntax, «DCN class diagram» (2026-11-27 20:37 to 2026-11-28 02:10)

Session https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf. Front `dcn` (owner chat C-2026-11-06-2159; Alfonso
let this chat launch). Same text as the last section of `sessione_CORRENTE.md` in the Project Knowledge, updated to
02:10.

## State

- Trunk `alfonso-frontend-jjtl`: `dcn-notation` merged (`02c931451`, gates green: typecheck, vitest 16736 passed with
  the 3 known import reds, build, check:docs, check:agents, check:scripts, check:addonly), Status and log `6b2fe62e7`.
  Not pushed. 3001 unchanged: no view uses the new keys yet.
- In force: `docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md`, R-DCN-38..43; provisional R-GV-19
  (`containment.layout.content: 'above'`) and R-GV-20 (`TextStyle.wrap: { maxWidth }`). Layer Impact Report after the
  fact: `docs/ratifiche/claude_2026-11-28_layer_impact_dcn_notation.md`.
- Running at 02:10: P-2026-11-28-0140 probes back to green (`~/jjodel-w-fixcheck`, card #1013); P-2026-11-28-0205
  partition first-frame fix (`~/jjodel-w-partfix`, critical zone with Alfonso's go-ahead, card #1014).

## Decisions

- Alfonso 20:48: a viewpoint for the class-level concrete syntax; «annidamento, si lo regge».
- Alfonso 23:26 «ok alle raccomandazioni»: R-DCN-38..43; engine keys before views.
- Alfonso 00:55 and 01:34 «ok alle raccomandazioni»: fixture check, row wrap, first-frame discovery; merge after a Layer
  Impact Report; probe-only lane; child-size fix with go-ahead and report; views lane.
- Chat error owned: `viewpoint/ir/` is in the CLAUDE.md §3.1 table and the prompts treated it as outside the zone.

## Lanes

| Lane | Prompt-ID | Result |
|---|---|---|
| Discovery class viewpoint | P-2026-11-27-2058 | done: 73 views validate, two-level nesting holds; partitions over rows; rows do not wrap |
| Partitions below content | P-2026-11-27-2340 | done in three sessions, `cac807bdd`; acceptance at rest, drag, real reload; BPMN 12/12 |
| Fixture check on trunk | P-2026-11-28-0100 | done: both fixture failures predate the branch (`d8fff434d`; suspect `36694dbfb`) |
| Row wrap | P-2026-11-28-0105 | done, `f68e8a572`; 11/11 mutations |
| First-frame discovery | P-2026-11-28-0110 | done: corrective render 335-600 ms, pre-existing |
| Merge `dcn-notation` | P-2026-11-28-0135 | done, `02c931451`, `6b2fe62e7` |
| Probes back to green | P-2026-11-28-0140 | running |
| First-frame fix | P-2026-11-28-0205 | running; never merged without Alfonso's visual check |

## Next

1. After 0140: merge `fixture-check` (probe scripts only), then the views lane (L1 and L2 of
   `docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` §7) with a layout that fits the wrapped boxes.
2. After 0205: Alfonso's visual check, then merge.
3. Tickets: Auto layout ignores `content`; the authoring form keeps `content` and `wrap` on mode or axis switch; double
   gap after `inv:`; `spec_attive.md` gets the DCN concrete syntax row when the views land.

## Lessons

- `lane-run merge ... --launch --chat <id> --chat-url <url>` launches the merge lane; without `--launch` it only renders
  the prompt in `~/.jjodel-lanes/pending/`.
- Read CLAUDE.md §3.1 literally: the folder rows are critical zone too.
- Lanes on `viewpoint/ir/` hit the 200k ceiling in 10 to 25 minutes; after a ceiling, `handoff` then `resume --fresh`.
