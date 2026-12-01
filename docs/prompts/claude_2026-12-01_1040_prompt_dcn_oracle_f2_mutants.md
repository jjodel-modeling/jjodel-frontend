# Prompt: mutation bench for the `dcn_to_esm` oracle on the drone (slice f2)

Prompt-ID: P-2026-12-01-1040
Chat: C-2026-12-01-0710
Request: https://claude.ai/code/session_01DQt9R6MuZcZm6UjWyMm9oA (Alfonso, 2026-12-01 09:14: «decidi tu in /lane auto»; slice f2 of the plan in docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md §12)
Status: eseguito 2026-12-01 · lane dcn-oracle-f2 · continued by P-2026-12-01-1450 and P-2026-12-01-2215
Lane: full (implementation)
Depends: P-2026-12-01-0926
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnf2`, branch `dcn-oracle-f2`, cut from `alfonso-frontend-jjtl` at the commit that
adds this prompt or later. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and
say so. Read `CLAUDE.md`, the last entries of `docs/log-inbox/dcn.md`, R-DCN-66..68 in `docs/decisions.md`,
`frontend/src/model/dcn/dcnOracle.ts` and `frontend/scripts/probe/dcn-oracle-probe.ts`. Read the discovery report only
in §6, §8 and §12; do not read it whole.

No subagents, no background tasks. One probe or test run per tool call. Commit as soon as each gate is green.

## COSA

The oracle's sensitivity, measured on the ranged drone: a kill matrix. Each mutant is one systematic change to the
generated ESM (never to the DCN source), applied to the materialized generated lookup after `dcn_to_esm`, and the
oracle runs on it with the same seeds as f1 (walks, seeds 1000..1199, at most 500 steps). A mutant is killed when the
oracle reports a divergence or refuses to certify; record which, at which step, with which cause.

Mutation operators, each applied at every site where it applies (not one sample per operator):
1. effect: an integer constant in an effect `+ k` becomes `+ (k+1)`; an assignment to a string becomes another literal
   of the same enumeration;
2. guard: a comparison operator flipped (`<` to `<=`, `==` to `!=`), a conjunct dropped;
3. target: a transition's `nextState` retargeted to another state of the same machine;
4. halting: a Halting state removed and its incoming transitions retargeted to their source;
5. event: a transition's event rewired to another event of the alphabet;
6. classes: a state's `classes` value swapped with another state's of the same machine.

Equivalent mutants (a change that cannot alter behaviour, e.g. a dropped conjunct implied by the others) must be
argued case by case in the report, not assumed; a surviving mutant without an argument is reported as surviving.

## DOVE

New: `frontend/scripts/probe/dcn-oracle-mutants.ts`. Changed: nothing else, except `docs/log-inbox/dcn.md`. If a
mutant cannot be expressed without changing `dcnOracle.ts`, stop with a question naming the change.

## COME

Plan the drone once from the plan cache of `dcn-oracle-probe.ts` (same signature key). Per mutant, rebuild only the
ESM run. Keep each probe invocation under 8 minutes: split by operator with an env variable (`MUTANTS=effect` and so
on), one invocation per tool call. Write one JSON per operator under `.agent-logs/` and a summary JSON (operator,
sites, killed by divergence, killed by refusal, survived, equivalent with argument, median step of the kill).

Gates: `npm run typecheck`, `node scripts/check-scripts.mjs` or the repo's `check:scripts`, and every operator run.

Commit: `test(dcn): mutation bench for the dcn_to_esm oracle (P-2026-12-01-1040)`.

## Hard stop

After the commit, stop. The final message gives the kill matrix (one row per operator), each survivor with its site
and argument, the shas, and an `Outcome:` line.

## Closing

Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2, committed by name. Do not merge, do not push.
