# Session 2026-12-04: object layer, DCN slice 3 (halts, 3a, 3b, C7, 3c)

Chat C-2026-12-04-1527, front `object-layer`. `/lane auto` from 15:27 on Alfonso's «procediamo con la slice 3 in /lane auto». Session https://claude.ai/code/session_01DQt9R4ye5mgEuo3QAonver.

## State at the end

Merged on the trunk `alfonso-frontend-jjtl` and pushed (Alfonso's «ok alle raccomandazioni», 18:17):

- Slice A, halts (P-2026-12-04-1535, branch `ol-halts`): `OlOperation.haltWhen` (A1, pre-state), `OlProgram.haltUnless` (A2, post-state, next-value substitution on whole identifiers), and S5 (halting places of Petri front end C through A1). Code `cc9fcf1b9`, rows R-OL-13..16 `2588802c7` (headers fixed by the chat in `b0e38c0ab`). Merge `4f7c0e2ad`, closure `668a1c8f5`. Bench 12/12; nuXmv parity on the turnstile (S5) and on counters (A1, A2, both step modes).
- Slice 3a, DCN front end C (P-2026-12-04-1605, branch `ol-dcn-3a`): `frontend/src/model/objectLayer/fromDcnRun.ts` on the ranged drone under Interleave, a `halted` atom for properties (R-OL-18), `SmvNamer.elementAs` (`call_<obj>_<op>` events), the drone export committed under `frontend/scripts/probe/fixtures/`, goldens `drone.smv` and `drone_reduced.smv`, `dcn-oracle.json`. Commits `ecbf24e1a`, `0f4fe4f8a`, rows R-OL-17 and R-OL-18 `26f840c92`. Trunk taken into the branch by P-2026-12-04-1658 (`c5f936833`, RC-14), merge P-2026-12-04-1729 `eff0b5f66`, closure `24850c096`. Three sessions (two context ceilings).
- Slice 3b, redefinitions (P-2026-12-04-1737, branch `ol-dcn-3b`): R-OL-10 in `fromDcnRun.ts` (one operation per invocation, `pre` as the OR of the guards, writes gated by their own contribution, double write and always-halting contributions to `haltWhen`, guard-defect redefinitions dropped as R-OL-6). Report `26b9037aa`, code `643242847`, tests and oracle `595167628`, closure `3e9e96a74`. Merge P-2026-12-04-1802 `7fd13e61a`, closure `0f090196d`. Two sessions.

- C7 (P-2026-12-01-0700, branch `dcn-step-model`, owned by the dcn chat): GO by this chat on Alfonso's request, trunk taken by P-2026-12-04-1821 (`326200186`), merge P-2026-12-04-1849 `18fef8100`, hand closure `4f9169652` after resolving two pre-existing `dcnToEsm.test.ts` timeouts. Outcome partial: the read-only Step mode row in the simulation panel is not yet seen on 3001.
- Slice 3c, Sync (P-2026-12-04-1858, branch `ol-dcn-3c`): `fromDcnRun.ts` takes the step mode the model declares; under Sync, two monitors of one object writing one slot on one event halt through `haltWhen`. Report `8a5ad269b`, code `0c2b68374`, tests and the first Sync oracle `a464f289d` (pipe fixture: nuXmv 64 = nucleus 60 + 4 halting, equal by hash; every replay matched; the Sync witness false under Sync, true under Interleave; 7/7 mutants on assertions), R-OL-19. Merge P-2026-12-04-1926 `3374a01fe`, hand closure `fb51a0aaa` (same pre-existing timeouts). Two sessions.

## Evidence

- Reduced drone: nuXmv 49,728 reachable states, equal by hash to a full search of `dcnNucleus` (26,992 states plus 22,736 halting successors). Full drone: 2.89e6 states in 9.2 s, every counterexample replayed step by step on the nucleus.
- Drone verdicts: `INVARSPEC !halted` false (halts `unclassified`, same step as the nucleus); φ `dji_speed <= 15` true; ψ persistence (k=10) false; ψ response (k=15) false. The first ψ violation in nuXmv falls on the step where `coherenceHits` reports it: a property of the drone model, not of the translation.
- Bench (3b), three variants equal by hash to the nucleus: as written 6,392, `pre` (land with `speed < 2`, the redefinition fires alone) 2,208, `double` (the redefinition also writes `speed`, the nucleus halts `double-assignment`) 6,508.
- Mutation benches: halts 12/12; 3a 17 killed on assertions, 2 caught only at load, 1 equivalent; 3b 9/9 on assertions.

## Decisions

- Alfonso 15:27: slice 3 in `/lane auto`, owned by this chat (the memo of 2026-12-01 had the dcn front writing `fromDcnRun.ts`).
- Chat, unattended: A1 and A2 in one back-end lane before 3a (A2 was planned with 3b, but the drone reaches `unclassified` in 3a); 3a branched from the trunk plus `ol-halts` to avoid waiting on the trunk; R-OL-17 (ψ counts every committed step, discard and quiescence included, as measured in `simRunState.ts` and deferred to the measurement by R-OL-12); R-OL-18 (a real `halted` atom instead of a placeholder rewritten after printing); the four unattended choices of the 3b report §8 (three bench variants, battery 0..10 from 8 and `vmax` 3, gating through `IfThenElse` in the value, a separate `dcn-bench-oracle.json`); the `jjel/` import of `fromDcnRun.ts` (`qualifyBareNames`) accepted after the fact.

## Open

Closed after Alfonso's «ok alle raccomandazioni» (18:17): push; C7 merged; dcn chat informed and ψ question raised (ticket #1106); `spec_attive.md` updated; 3a mutants ticket #1107; worktrees and branches of halts, 3a, 3b, 3c retired; `frontend/scripts/probe/_tmp_*` ignored (`04dd075fd`).

1. Visual check on 3001 of the read-only Step mode row (C7), which turns its log outcome from partial to completed.
2. Both ψ false on the drone: model or constraints, with the dcn front (#1106).
3. Back end under Sync keeps the first writer on a double write (#1111); the DCN front end guards it, the other front ends do not. Recommended as the next lane of the front.
4. The two `dcnToEsm.test.ts` tests run close to their 15 s timeout and fail the full suite under load (dcn front).

## Lessons

- Every lane of the front hit the 200k ceiling in 7 to 13 minutes, as on 2026-11-27. The handoff needs the six exact headings (Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks); chat decisions go under «Decisions taken» before `lane-run handoff` and `resume --fresh`.
- A provisional R- row header takes no free-text field: a provenance field in the header breaks `docs-digest` and blocks the next lane's injection.
- The dcn chat merges every few minutes: check `lane-run status --all` for a lane on `~/jjodel-release` before each merge; a pending prompt file holds its Prompt-ID minute.

## Polling

25 polls for 7 lanes (median 3 per lane, about 2 h 50 min of auto, 15:27 to 18:16); the cost was the trunk held by the dcn chat (five polls waiting on `~/jjodel-release`) and the context ceilings of 3a.
