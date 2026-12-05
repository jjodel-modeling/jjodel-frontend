# opsem after R-OL-20: remove the OPS-9 placeholder and fix the trunk typecheck

Prompt-ID: P-2026-12-05-0326
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane opsem-free-initials · a7d7e7853 · typecheck exit 0 · OPS-9 placeholder removed
Lane: fast (module `model/opsem/` only)
Depends: merges P-2026-12-05-0305 (R-OL-20/21, `cb6787fc2`) and P-2026-12-05-0315 (opsem, `a8d2eab04`)
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: object-layer

## COSA

The two merges together leave the trunk typecheck red: `src/model/opsem/__tests__/tiny.oracle.test.ts(148,98): error TS2345: Argument of type 'JjelExpression | undefined' is not assignable to parameter of type 'JjelExpression'` (R-OL-20 made the OL initial optional). Now that R-OL-20 is on the trunk, also remove the OPS-9 workaround of P-2026-12-05-0215: the compiler leaves a free variable without `initial` instead of a placeholder, and `dropFreeInitials` in `opsemSmv.ts` goes away (or becomes a no-op removed with its callers). Use `terminatedWhen` (R-OL-21) for `pc = done` if the compiler does not already. Every oracle stays green: `gcd` 16 states and `F (pc = done & a = b)` true with initials; without initials 1504 states, property false, counterexample replayed; out-of-domain halt. Amend the memo `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md` OPS-9 with one line saying the workaround was removed in this lane.

## DOVE

`frontend/src/model/opsem/` and its tests; the memo line; log entry. Nothing else.

## COME

- No Phase 1 report needed beyond a short note in the commit body (fast lane).
- Gates through `node scripts/run-quiet.mjs`: `npm run typecheck` exit 0 (the whole project, this is the point), build, `npm run test` on `src/model/opsem` and `src/model/objectLayer`. `check:docs` and three unrelated vitest failures (dataManagerPicker NAV2, two dcnToEsm R-DCN-72) are pre-existing on the tip: note them, do not fix them.
- `git add <files>`; commit `fix(opsem): free initials through R-OL-20, OPS-9 placeholder removed (P-2026-12-05-0326)`; log entry in `docs/log-inbox/object-layer.md`; flip Status.
- Final line: `Outcome: done | hard-stop | question | blocked`.
