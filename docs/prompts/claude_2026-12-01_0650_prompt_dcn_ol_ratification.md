# DCN to the object layer: register Alfonso's ratification of the discovery (rows, note §9.4, memo)

Prompt-ID: P-2026-12-01-0650
Chat: C-2026-11-30-2155
Front: dcn
Lane: fast (docs only: `docs/decisions.md`, the object layer note, one memo; one read-only grammar check)
Status: eseguito 2026-12-01 · lane fast · 59a0b6c9e · docs-only, += not in the Action grammar
Request: Alfonso, chat C-2026-11-30-2155, 2026-12-01 06:48: «ok alle raccomandazioni» on the ten questions of `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §9
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-dcnolrat`, branch `dcn-ol-ratify`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-01-0650 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 30 minutes. Grep and read the parts you need, never
cat whole large files. If the session nears its context ceiling, write the handoff with the six headings `## Task`,
`## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`. No push, no merge.

## WHAT

Alfonso accepted every recommendation of report §9 at 06:48. Record them where the project looks for decisions, and
amend the object layer note so that §9.4 is the ratified table. No source file changes.

## WHERE and HOW

1. **Grammar check first (read-only, for question 10).** Find whether the JjEL `Action` grammar accepts `<target> +=
   <Expression>` (R-OL-4 introduced `+=` in OL-Core; the question is whether a feature typed `Action` in a Jjodel model
   can hold it). Read `frontend/src/jjel/parser/` and the action evaluator (`frontend/src/model/simulation/actionEvaluator.ts`),
   and run one parse in a scratch vitest or node call if that is the quickest proof (do not commit it). Report the
   answer with file:line. It does not block the lane: it decides the `verified:` field and one sentence of R-OL-9.

2. **`docs/decisions.md`, section `## R-OL`** (after R-OL-8, before `## Superate`). Append, copying the header shape of
   R-OL-8 exactly (the register parser rejects nested parentheses; run `npm run check:addonly` and the decisions-parser
   tests before committing). Header of each: `(2026-12-01, ratified by Alfonso 06:48 «ok alle raccomandazioni» on the
   recommendation of docs/discovery/discovery_2026-11-30_dcn_object_layer.md, evidence: read, verified: none,
   reversible: trunk)`.
   - **R-OL-9**: the text of report §6.5 (OL-Core gets a Jjodel metamodel as JjTL target, bridge
     `model/objectLayer/fromOlModel.ts`, TypeScript IR normative, amends note §9.2 and answer Q10 of §8; parity by
     `olPrint` text), plus question 10's choices: types as domain text (R-SIM-148 syntax), formulas as a tree of
     metaclasses. Its own date line: decided by Alfonso 2026-11-30 23:00, ratified 2026-12-01 06:48. Add one sentence
     with the result of step 1 (accepted, or «`+=` is not accepted by the `Action` grammar today; the metamodel lane
     adds it first»).
   - **R-OL-10** (report Q1): for the DCN, front end C follows the simulator: an active redefinition enables its
     invocation also when the static guard is false (front end C writes the disjunction); R-OL-2 stays as written for
     front ends A and B. The §9.4 redefinition row reads «a guarded contribution whose guard also enables the
     invocation».
   - **R-OL-11** (report Q4): OL-Core gains A1 `haltWhen` (pre-state condition) and A2 `haltUnless` (post-state
     condition), as optional properties (rule 11). A1 first, as slice S5 of the simulator's halting role (R-SIM-149)
     in the object-layer front; A2 with DCN slice 3b.
   - **R-OL-12** (report Q5 and Q9): the DCN halts `unclassified` and `ambiguous` go into the `.smv` as halts, reported
     by `INVARSPEC !halted`, not as separate properties. ψ patterns in nuXmv: guarded by `!halted`, only fired steps
     count toward k, a pending response at the end of a finite run is not reported; the step count rule waits for the
     measurement of whether a discard is a committed step in `dcnCoherence.ts` (the slice that exports ψ does it first).

3. **`docs/decisions.md`, section `## R-DCN`** (after R-DCN-62; if a later R-DCN row exists by then, continue from the
   highest and say so). Same header shape.
   - **R-DCN-63** (report Q3, ticket C7): the DCN step mode is declared by the model through a dcn role naming an
     attribute of the root metaclass (option S1 of report §3), read on the M1 root object by the simulator and by the
     exporter through the same `DcnStc`; absent means Interleave (R-OL-1). Owner: the DCN front.
   - **R-DCN-64** (report Q6): amends R-DCN-6 without rewriting it: only unbounded `Integer` attributes that some
     operation or monitor writes are excluded from the export; an unwritten one is exported as a folded constant.
   - **R-DCN-65** (report Q7, Q8): slice 3 keeps the drone's sensor readings as model values, not environment inputs;
     slice 3a commits the ranged drone export as a repo fixture, so the parity oracle runs in vitest. Slice order: 3a
     ranged drone under Interleave, 3b redefinitions (the test-only `land` model), 3c Sync after R-DCN-63.

4. **`docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md`.** Replace the table of §9.4 with the table as amended in
   report §1 (rows of §1.1 with their corrections, plus the omitted rows of §1.2), and add under it one line: «Ratified
   2026-12-01 (R-OL-10, R-OL-11, R-OL-12, R-DCN-63, R-DCN-64); replaces DCN spec §9.» In §9.2, after the sentence that
   says there is no user-facing metamodel of OL-Core, add one sentence pointing to R-OL-9. Do not edit other sections.

5. **Memo to the object-layer front**: `docs/ratifiche/claude_2026-12-01_memo_dcn_to_object_layer.md`. Short: what
   the DCN front will add under `model/objectLayer/` (`fromDcnRun.ts` for front end C of DCN, later `fromOlModel.ts`
   and the metamodel), what it asks of that front (A1 with S5 first; A2 later), the rows to read (R-OL-9..12), and
   that the DCN front writes no file of `objectLayer/` before that front answers or Alfonso says otherwise. Same for
   the simulator front: one paragraph on S5 (A1) and R-DCN-63 (the simulator reads the step mode from the model).

## Writing rules

English. No em dashes. No filler. Copy the register's header shape exactly.

## Gates

`npm run check:addonly`, the decisions-parser tests (grep `frontend/src` and `frontend/scripts` for the test that
parses `docs/decisions.md` and run it), `npm run check:docs`. No typecheck or build needed: no source file changes.

## Closure

One commit per file group: `docs: R-OL-9..12 and R-DCN-63..65, DCN to the object layer ratified` (decisions.md),
`docs: object layer note, §9.4 ratified, R-OL-9 in §9.2` (the note), `docs: memo to the object-layer and simulator
fronts on DCN slice 3` (the memo). `git add` the named files only. Log entry per P16, front `dcn`. The Status flip
belongs to the closure commit after the chat's GO. Final message: the result of step 1 with evidence, the row numbers
used, the diff in words.

## REFERENCES

- `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §1, §3, §4, §6.5, §9
- `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §8, §9.2, §9.4, §10
- R-OL-1..8, R-DCN-6, R-DCN-22, R-SIM-149 in `docs/decisions.md`
- `docs/log-inbox/object-layer.md` (ticket C7)
