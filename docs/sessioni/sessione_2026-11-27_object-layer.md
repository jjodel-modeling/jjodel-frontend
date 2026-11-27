# Chat C-2026-11-27-1430: object layer over nuXmv (2026-11-26 23:59 to 2026-11-27 18:05)

Session https://claude.ai/code/session_01DQt9R6Nqck63bNfjwzaS2Q. Opened the front `object-layer` (owner this chat). `/lane auto` from 16:19 on Alfonso's «procedi in /lane auto».

## State at the end

- Trunk `alfonso-frontend-jjtl` at the commit of this checkpoint, after merge `9373d58b9`. Nothing pushed by the chat.
- Merged: slice 1 back end (`d4bc36d95`), slice 2 front end C for the Petri nucleus (`d21be3e68`), slice 4 `oracle:smv` (`9373d58b9`). Rollback tags `pre-merge-object-layer-backend-2026-11-27`, `pre-merge-object-layer-frontend-c-2026-11-27`, `pre-merge-object-layer-oracle-smv-2026-11-27`, and `pre-object-layer-2026-11-27` on the base `969aa105e`.
- Module `frontend/src/model/objectLayer/`: OL-Core IR, flattening, `.smv` printer, expression wrapper over `bvToSmv.ts` (untouched), front end C, fold, names, oracle fixture. Nothing in the app calls it yet.
- Worktrees `~/jjodel-w-oldisc`, `~/jjodel-w-olbackend`, `~/jjodel-w-olfrontc`, `~/jjodel-w-oloracle` can be retired; their branches are merged.

## Decisions

- Note `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md`: the object layer is a semantic domain reached by DSLs through front ends, with no concrete syntax (Alfonso 14:15).
- R-OL-1 (Interleave and Sync from the DCN nucleus, mode declared by the program) and R-OL-2 (extension as a guarded contribution), decided by the chat on Alfonso's «decidi tu».
- R-OL-3..R-OL-8, provisional, unattended, from the discovery P-2026-11-27-1430: events in OL-Core, additive effects `+=`, absorbing `halted` (the bound is a halting branch, not a guard), defective runs exported as `en := FALSE`, `bvToSmv.ts` wrapped and not edited, flat variables, parameters as `IVAR`s.
- Unattended in the lanes: name clashes are defects; Sync obligations print as `LTLSPEC G` when guards read input-only variables; `+=` across contributions is a defect; the halt is a flag on the operation; fold parity compared on values, not text.
- Q14 (compositional verification, OCRA style: component boundary, derived interfaces, a separate verification STC, components as `MODULE`s) recorded as open.

## Lanes

| Lane | Prompt-ID | Result |
|---|---|---|
| Discovery | P-2026-11-27-1430 | report `9c3ae99bb`, seven contradictions C1..C7; closure by the chat (ceiling) |
| Slice 1, back end | P-2026-11-27-1630 | `b0f76a11d`; nuXmv verdicts identical to the pilot; 23/23 mutations; two sessions |
| Slice 2, front end C Petri | P-2026-11-27-1705 | `dc1c9f93b`; reachable states simulator vs nuXmv 12/12 and 10/10, scenario replay, 18/18 mutations; three sessions |
| Slice 4, oracle:smv | P-2026-11-27-1750 | `8f3cdd3ed`; regeneration byte-identical; mutation bench 5/5; one session |

## Next

1. Slice 3, front end C for the DCN nucleus: waits for the ticket «DCN step mode as a property of the model» (inbox `object-layer`, owner the DCN front).
2. Front end B (R-OI metamodels): waits for R-OI on the trunk.
3. The microwave: needs a JSON export (lift `simBoardClock.test.ts`'s builder).
4. The Sync path of the oracle never ran (no false Sync property today).
5. GitHub milestone for the front `object-layer` (milestone `null`): Alfonso's call.
6. `frontend/.vite-cache/smv-probe/` left by slice 4 (gitignored), to delete.

## Lessons

- Every lane of this front hit the 200k ceiling within 7 to 13 minutes; the cost is reading note, discoveries and simulator, not the work. `handoff` needs the six exact headings; `resume --fresh` takes no text, so decisions go into `handoff.md` before sealing.
- A provisional R- row takes no free-text field in its parenthesis; provenance goes in the text.
