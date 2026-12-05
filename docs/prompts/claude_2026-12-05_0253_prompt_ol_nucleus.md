# OL nucleus: a third simulation nucleus that interprets OlProgram (R-OL-22, lane L1)

Prompt-ID: P-2026-12-05-0253
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane full · 0ef3fb7cc (discovery), e8eff90e1 (code) · gates green, bench 15/15 in the commit · log entry in docs/log-inbox/object-layer.md
Lane: full (new pure module, no critical zone)
Depends: R-OL-22 (ratified 2026-12-05 01:52); P-2026-12-05-0228 (R-OL-20 optional initial, R-OL-21 terminatedWhen; this worktree is cut from its branch `ol-initial-terminated`); report `docs/discovery/discovery_2026-12-05_opsem_simulator.md` §3.2, §4 L1, §5 R2-R3, §8 (on the trunk since 072e5a7e5)
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: object-layer

Note: Alfonso suspended the ownership and ordering rules for tonight (2026-12-05 02:07) and delegated design choices; this chat adopts every `Recommended:`.

## COSA

Build `olNucleus`, a pure `SimNucleus` (contract in `frontend/src/components/editor-v2/sim/simNucleus.ts`) over `OlFlatProgram`, so that the Simulation panel can run any OL-Core program (first client: the operational-semantics compiler of P-2026-12-05-0215, Tiny `gcd`). The nucleus implements exactly the step the back end prints (`olToSmv.ts`): Interleave and Sync, enabledness from `pre`, parallel writes read on the previous state, domain check halting with reason `domain` (D3b), `haltWhen`/`haltUnless`, `idle` only when nothing is enabled, `terminatedWhen` (R-OL-21) giving Terminated instead of Deadlock, σ0 from `initial` and, where `initial` is absent (R-OL-20), from a chooser callback passed by the caller (the panel will ask or draw; tests pass a fixed chooser). For the panel's readers it synthesizes a placeless `CompiledNet` with one transition per operation instance, ids stable as a function of the OL names only (the DCN precedent, `dcnCompile.ts` header), and keeps a side map transition id -> OL operation instance.

Replace the body of the test helper `olStep` in `frontend/src/model/objectLayer/__tests__/smvOracle.test.ts` (and any copy) with calls to the nucleus, so there is one OL interpreter (report R2), and keep every oracle of that suite green: reachable sets by hash against nuXmv and counterexamples replayed, now on the production nucleus.

## DOVE

Create `frontend/src/model/objectLayer/olNucleus.ts` (or `model/simulation/ol/`, decide in Phase 1 by where imports point; check the name is unused) and its tests. May modify `smvOracle.test.ts` and other tests under `model/objectLayer/__tests__/` only to route them through the nucleus. Read-only imports from `model/simulation/` types (`netTypes.ts`, `HaltReason`) and `simNucleus.ts`. If a new `HaltReason` member is needed for OL halts, add it by addition only in `netTypes.ts` and say so in the commit body (report R4, accepted). Nothing else.

## COME

- Short Phase 1: `docs/discovery/discovery_2026-12-05_ol_nucleus.md` (files and lines; how `SimNucleus` is consumed by `simBridge.ts` for DCN; the exact semantics `olToSmv` prints for idle, halt, Sync collisions; the JjEL evaluation path `olEval` in the test; questions with `Recommended:`). Commit, then Phase 2 in cascade.
- Tests: parity with the existing pilots and DCN fixtures through the oracle suite; a program with a variable without initial run with two choosers giving different traces; `terminatedWhen` reported as Terminated; a domain overflow halting with reason `domain`; transition ids unchanged when an unrelated object is added. Mutations killed on assertions; bench in the commit body.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, `npm run test` on `src/model/objectLayer`, `src/model/simulation`, `src/components/editor-v2/sim`. `check:docs` is red on the tip from pre-existing log debt: note it, do not fix it.
- No subagents, no background tasks; `git add <files>`; commit `feat(object-layer): the OL nucleus, a SimNucleus over OlFlatProgram (P-2026-12-05-0253)`; log entry in `docs/log-inbox/object-layer.md`; flip Status. Seal a handoff before the context ceiling.
- Final line: `Outcome: done | hard-stop | question | blocked`.
