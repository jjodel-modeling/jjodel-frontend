# Object layer, slice A: OL-Core halts `haltWhen` and `haltUnless`, and the halting places of Petri front end C (S5)

Prompt-ID: P-2026-12-04-1535
Chat: C-2026-12-04-1527
Status: eseguito 2026-12-04 · lane ol-halts · cc9fcf1b9
Lane: full (existing files of the object-layer module only, no critical zone, no file outside `frontend/src/model/objectLayer/` modified)
Depends: P-2026-11-27-1750 (merged as `9373d58b9`), ratification P-2026-12-01-0650
Request: https://claude.ai/code/session_01DQt9R4ye5mgEuo3QAonver
Front: object-layer

## COSA

Add the two halt forms ratified on 2026-12-01 to OL-Core and its `.smv` back end, and use the first one to close S5 (the halting role of R-SIM-149) in Petri front end C. This is the prerequisite of DCN slice 3 (front end C for the DCN nucleus), which follows in its own lane.

- **A1**, `OlOperation.haltWhen?: JjelExpression` (optional property): a condition on the pre-state; when the operation fires and the condition holds, the step halts (`halted` becomes TRUE, absorbing, R-OL-5). It generalises the existing `halt: true` flag (`halt: true` is `haltWhen: true`; keep the flag working, do not remove it). Under Sync the per-operation halt is already conjoined with `en` (`olToSmv.ts`, around line 302): extend that path, do not add a second one.
- **A2**, `OlProgram.haltUnless?: JjelExpression[]` (optional property): predicates over the post-state; the step halts when one of them is false after the step. The back end substitutes each variable's next value: per branch under Interleave, through the `case` under Sync.
- **S5**: `netStep.ts` (around lines 276-279) halts a step whose post-marking marks a halting place (R-SIM-149); `fromCompiledNet.ts` has no such case today (`grep -c halting` = 0, measured on 2026-11-30). Map it with A1: the post-marking is the pre-marking plus the net effect of the transition, so `haltWhen` is the disjunction over halting places `p` of `p + δ(p) > 0` (or the equivalent for the place encoding in use). Then the `.smv` of a net with a halting place makes `halted` reachable exactly when the simulator halts.

Normative sources, in this order: `docs/decisions.md` rows R-OL-11 and R-OL-12 (read them whole), R-OL-5, R-OL-1, R-SIM-149; `docs/ratifiche/claude_2026-12-01_memo_dcn_to_object_layer.md`; `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §4 (the halts table, A1, A2, «S5 and R-SIM-149», halt order); `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §10. If R-OL-11 or R-OL-12 says something different from this prompt, the R- row wins: write it in the discovery report and follow the row.

## DOVE

May modify: `frontend/src/model/objectLayer/olTypes.ts`, `olToSmv.ts`, `olFlatten.ts`, `olPrint.ts`, `olFold.ts`, `fromCompiledNet.ts`, and their tests under `frontend/src/model/objectLayer/__tests__/`, plus new goldens under `__tests__/fixtures/`. May create new test files in the same folder.

Must not modify anything outside `frontend/src/model/objectLayer/` (in particular nothing in `model/simulation/`, `jjel/`, `codegen/`). The existing goldens must stay byte-identical for programs that use neither A1 nor A2; if one changes, stop and ask. No new dependency, no `package.json` change.

## COME

- Two-phase inside the session (RC-21/RC-25): a short Phase 1 that writes `docs/discovery/discovery_2026-12-04_object_layer_halts.md` (objective; files read with paths; where `halt: true` is handled today in flatten, print and back end, under both step modes; how A2's substitution of next values fits the Interleave branches and the Sync `case`; which test net has a halting place, or how to build one in a test through `compileModelRun`; risks; open questions with a `Recommended:` answer each). Then Phase 2 in cascade. Stop only on a question whose answer is outside this perimeter.
- Halt order: the simulator reports the first of range, unclassified, ambiguous; `halted` stays one boolean (R-OL-5), do not add a reason variable.
- Parity, in the session: on one net with a halting place, check with `~/.local/bin/nuXmv` that `INVARSPEC !halted` fails and that its counterexample replays on the simulator core (`netStep.ts`) with the simulator halting at the same step; record the commands and the verdict in the commit body. For A2, one fixture program per step mode where a post-state predicate fails after a step, with its nuXmv verdict.
- Tests: each new rule (A1 print under Interleave, A1 under Sync, A2 substitution under Interleave, A2 under Sync, S5 mapping) has a test that a mutation of it kills; record the mutation count in the commit message as previous slices did. If `npm run oracle:smv` regenerates goldens, run it and keep the old goldens byte-identical.
- Gates through `node scripts/run-quiet.mjs` (CLAUDE.md §0.1): `npm run typecheck` exit 0, `npm run build`, `npm run test` on `src/model/objectLayer`. Load from other sessions may be high: if a Chromium suite times out, rerun it alone before calling it red; with load above 40, wait.
- Context: lanes of this front hit the 200k ceiling in 7 to 13 minutes. Read files with offset/limit, keep tool output bounded, commit code as soon as gates are green, and seal a handoff before the ceiling.

## Lane discipline

- No subagents, no background tasks. One probe run per tool call.
- `git add <specific files>` only, and `git commit -- <paths>`.
- Commit message: `feat(object-layer): haltWhen, haltUnless and the halting places of front end C (P-2026-12-04-1535)`
- Log entry in `docs/log-inbox/object-layer.md` with the `log-entry` skill; flip `Status` in this file in the same docs-only commit, after the chat's GO.
- Final line of the last message: `Outcome: done | hard-stop | question | blocked`.
