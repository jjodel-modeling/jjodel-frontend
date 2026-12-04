# DCN step mode declared by the model: the `simDcnStep` role (R-DCN-63, ticket C7)

Prompt-ID: P-2026-12-01-0700
Chat: C-2026-11-30-2155
Front: dcn
Lane: full (simulation model and role catalog; no critical zone)
Status: eseguito 2026-12-04 · lane dcn-step-model · 9e124abf2
Request: Alfonso, chat C-2026-11-30-2155, 2026-12-01 06:48: «ok alle raccomandazioni» (question 3 of `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §9, option S1), recorded as R-DCN-63; 22:44 «1»: S1 reusing the unmerged branch `dcn-step-mode` (P-2026-11-27-1815)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-dcnstepmodel`, branch `dcn-step-model`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-01-0700 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. Grep and read the parts you need, never
cat whole large files. If the session nears its context ceiling, write the handoff with the six headings `## Task`,
`## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`. No push, no merge.

## WHAT

Today the DCN step mode is a run parameter that defaults to Interleave and the bridge never passes Sync:
`dcnStep.ts:248` (`dcnNucleus(..., policy: DcnPolicy = 'interleave')`) and `simBridge.ts:873`
(`const nucleus = dcnNucleus(stepModel, snapshot);`). R-OL-1 needs the mode declared by the model, so that the
simulator and the `.smv` exporter run the same step. R-DCN-63 (option S1 of report §3): a dcn role, `simDcnStep`,
names an attribute of the root metaclass; the simulator reads its value on the M1 root object; absent or unreadable
means Interleave. Make Sync reachable in the app this way, with no change for models that do not bind the role.

## Prior work to reuse

An unmerged branch, `dcn-step-mode` (P-2026-11-27-1815, chat C-2026-11-27-1430), already implements the step mode
with option S3: commits `a9adccf1d` (discovery), `565a1523c` (feat), `8fc9fe0c3` (close, R-DCN-33 provisional). It
stores the mode as `simStepMode` in the metamodel's simulation bag, has the bridge pass it to the nucleus (whose
policy lost its default), adds an M2 select under the profile summary and a read-only M1 row under Choices, with a
mutation bench of 7/7 in `dcnRoles.test.ts` and `simBridge.test.ts`. Alfonso chose (2026-12-01 22:44) to keep R-DCN-63
(S1, the value lives in the model) and to reuse that work. Read `git show 565a1523c` and its discovery report before
Phase 1. Reuse: the bridge passing the mode, the read-only M1 row, the tests and the mutation bench, adapted to the
new source. Do not reuse: the `simStepMode` bag key and the M2 select (the mode is set in the model, not in the
profile). Do not merge or cherry-pick that branch as a whole: port the pieces by hand onto this branch, and name in the
log which hunks came from `565a1523c`. R-DCN-33 stays on that branch only; R-DCN-63 is the rule.

## Phase 1: verify (read-only, short)

Read report §3 and the files it names. Confirm, with file:line: how `overlapping` and `complete` are declared as dcn
roles and read (`dcnRoles.ts:35-36`, `dcnStep.ts:130-143`); how a dcn role reaches `DcnStc` from `roleCatalog.ts`,
`simProfiles.ts` and `profileCodec.ts` (the `DCN_OFF` group); where the root object of an M1 model is found by the
DCN compiler or view (`DcnReadView`); and the call path from `simBridge.ts:873` to `dcnNucleus`. Save the discovery
report at `docs/discovery/discovery_2026-12-01_dcn_step_mode_role.md` (goal, files read with full paths, findings,
risks, questions). If any finding contradicts the plan below (for example the root has no metaclass to bind, or a
role must name a feature of a viewpoint and cannot name one of the root), stop with `Outcome: question`. Otherwise go
on to Phase 2 without waiting: Alfonso ratified the option.

## Phase 2: implement

1. **Role.** Add `simDcnStep` to the dcn group of `roleCatalog.ts`, following the `overlapping` / `complete` rows
   (same kind of binding: an attribute of a metaclass; here the root metaclass). Add the optional field to `DcnStc`
   (`dcnRoles.ts`) and its codec line (`profileCodec.ts`, `simProfiles.ts`). Optional everywhere (rule 11). Before
   naming the role, grep the codebase for `simDcnStep` and `stepMode` to avoid a collision.
2. **Read.** In `dcnStep.ts` (`readDcnStep` or a sibling), read the attribute on the M1 root object once per run:
   `'sync'` (case-insensitive) or `true` for a boolean attribute named for Sync gives Sync; anything else, absent or
   unreadable gives Interleave. Put the mode in `DcnStepModel`. Document the accepted values in the module comment.
3. **Pass.** `simBridge.ts:873` passes the mode read from the step model to `dcnNucleus`. The default parameter stays
   `'interleave'`, so other callers keep their behaviour.
4. **Roles dialog.** The role appears in the dcn group of the roles dialog like its neighbours; no new UI component.
   The panel shows the mode in force where the run policy is shown (`dcnPanelText.ts` if it already prints the
   policy; otherwise one short line, English, no new component). Grep `dcnPanelText.ts` first.
5. **Fixture.** `dcn-drone-fixture.ts`: bind the role to a new attribute `stepMode : EString` on the root `Package`,
   value unset on the drone model (Interleave). Add one test model (or a variant in the existing DCN tests) with the
   attribute set to `sync`, and assert that the bridge runs the Sync nucleus (a step fires every enabled invocation at
   once, `DCN_SYNC_SELECTOR` as the only candidate when any is enabled, per `dcnStep.ts:120`).
6. **Tests.** Unit tests for the read (absent, `sync`, `Sync`, `interleave`, garbage, a boolean) and one bridge-level
   test. Existing DCN tests must stay green unchanged: they bind no step role.

## Scope limits

Do not touch `model/objectLayer/` (memo `docs/ratifiche/claude_2026-12-01_memo_dcn_to_object_layer.md`: the object
layer front reads the mode later), `useJjomSync.ts`, `portDistribution.ts`, `viewpoint/ir/`, or the JjTL executor.
No new dependency. Do not rename existing identifiers.

## Gates

`npm run typecheck`, the DCN and simulation tests (`vitest run src/model/simulation` and the bridge tests under
`components/editor-v2/sim/__tests__`), the full vitest (expect the 3 known import reds), `npm run build`. Probes: the
drone fixture (40/0) and the drone probe, unchanged counts expected; the crossing fixture (34/0).

## Closure

Commits: discovery report alone; then `feat(dcn): step mode declared by the model through the simDcnStep role
(P-2026-12-01-0700)` with only the files touched (`git add` by name); tests may go in the same commit. Log entry per
P16, front `dcn`, closing ticket C7 in `docs/log-inbox/object-layer.md` by reference (do not edit that inbox). The
Status flip belongs to the closure commit after the chat's GO. Final message: files and lines changed, test counts,
probe counts, and whether the roles dialog shows the new row (a crop under
`~/.jjodel-lanes/P-2026-12-01-0700/crops/` if a probe can take it; otherwise say so).

## REFERENCES

- R-DCN-63, R-OL-1, R-DCN-22, R-DCN-52 in `docs/decisions.md`
- `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §3
- `frontend/src/model/simulation/dcn/dcnStep.ts`, `dcnRoles.ts`, `dcnPanelText.ts`; `frontend/src/model/simulation/roleCatalog.ts`, `simProfiles.ts`, `profileCodec.ts`; `frontend/src/components/editor-v2/sim/simBridge.ts`; `frontend/scripts/probe/dcn-drone-fixture.ts`
