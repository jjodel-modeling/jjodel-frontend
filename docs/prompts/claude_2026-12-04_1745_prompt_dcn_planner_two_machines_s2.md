# Prompt: S2, `dcn_to_esm` covers two-machine steps with a product machine per component (D2 = b)

Prompt-ID: P-2026-12-04-1745
Chat: C-2026-12-01-2232
Request: https://claude.ai/code/session_01DQt9R4MnKEBfh2e5hR1RMG (Alfonso, 2026-12-04 17:40: «D2 decidi tu»; earlier 2026-12-02 09:12: «tutto in /lane auto»)
Status: eseguito 2026-12-04 · lane dcn-planner-s2 · be7ad40aa · S2 done: crossing 0 defects, 3 machines, 16 states, 65 transitions; drone plans byte-identical, walks digest as trunk; crossing 100 walks 0 divergences; gates green (typecheck, typecheck:probe-dcn, dcn tests 123, build, check:docs)
Lane: full (product code: planner, target metamodel, oracle bridge)
Depends: discovery P-2026-12-02-0925 (`docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md`, §2 and slice S2); S0 (`2d9548ce1`) and S1 (`eb8e0baeb`) on the trunk. D2 delegated by Alfonso and decided by the chat as option (b); D3 (additive optional attributes) adopted on 2026-12-02.
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcns2`, branch `dcn-planner-s2`, created from the trunk at the commit of this prompt. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`, `frontend/src/jjtl/SPEC.md` §5.3, the last entries of `docs/log-inbox/dcn.md`, and §2 plus the S2 row of the discovery report.

## COSA

The crossing plan still carries 5 `two-machines` defects (`x1.toggleNight`, `arrive` and `drive` on each light): one DCN step moves several machines, and an ESM step moves one. Under option (b) the planner merges the machines that some step moves together into one product machine per component.

0. **Register the decision first**, one commit, in `docs/decisions.md` after R-DCN-71, copying the header form of R-DCN-69 exactly (no parentheses nested inside the header's parentheses): **R-DCN-72** (2026-12-04, delegated by Alfonso 17:40 «D2 decidi tu», on the recommendation of `docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md` D2, decided by the project chat C-2026-12-01-2232, evidence: measured, verified: none, reversible: trunk). Bold first sentence: **A step that moves several machines is planned on one product machine per component.** Body: union-find over the sets of machines each step moves; a component of size one stays as today; a component of size above one becomes one machine whose states are the jointly satisfiable tuples of classifications and whose invariants are conjunctions. Amends R-DCN-47 for merged components only (one state per satisfiable classification tuple of the component); R-DCN-50 stays deferred; the ESM nucleus is unchanged. Run `npm run check:docs` after the commit.
1. **Planner** (`frontend/src/model/dcn/dcnToEsm.ts`): union-find of moved sets; product per component of size > 1, states = jointly satisfiable tuples (use the planner's own satisfiability tool), invariants as conjunctions, every step of the component over tuples. Singleton components must produce exactly today's output.
2. **Target metamodel and `.jjtl`** (`frontend/scripts/probe/generated-esm-fixture.ts`, `frontend/scripts/probe/dcn_to_esm.jjtl`): `Machine.viewpoint` and `State.classes` are single strings today; add optional attributes (D3) for a machine owning several (object, viewpoint) pairs and for the classes per pair of a product state. Additive only: existing attributes keep their meaning for singletons.
3. **Oracle bridge** (`frontend/src/model/dcn/dcnOracle.ts`): the bridge and `observe` project a product state onto each (object, viewpoint) pair, so the step-by-step comparison of classifications is unchanged for the user of the oracle.

## DOVE

`frontend/src/model/dcn/dcnToEsm.ts`, `frontend/src/model/dcn/dcnOracle.ts`, their tests, `frontend/scripts/probe/generated-esm-fixture.ts`, `frontend/scripts/probe/dcn_to_esm.jjtl`, `docs/decisions.md` (one row), `docs/log-inbox/dcn.md`, this prompt's `Status:` line. Throwaway probes in `frontend/scripts/probe/_tmp_*.ts`, deleted at the end (they are not gitignored). Nothing else; if another file must change (for instance the ESM nucleus), stop and say why: that would contradict R-DCN-72.

## COME

1. Tests first: a fragment where one step moves two machines (product of two, tuples pruned by satisfiability); a fragment where no step does (output identical to today); the oracle projection of a product state.
2. Implement in the order 0, 1, 2, 3, one commit per step. Commit after each step: lanes hit the context ceiling in about 13 minutes.
3. Measure, one probe at a time in the foreground; load above 40 means wait:
   - crossing plan: 0 defects; expected 3 machines, 16 states (4 + 6 + 6), about 65 transitions (discovery §2 table); record the real figures;
   - drone plan byte-identical to the trunk's (sha256 of the serialised plan);
   - drone oracle walks (200 seeded walks): 0 divergences, digest equal to the trunk's;
   - crossing oracle walks (100 seeds, no `FORCE`): record divergences. Do not run the full-product BFS on the crossing: that is slice S3.
4. Gates, one at a time: `npm run typecheck`, `npm run typecheck:probe-dcn`, the tests of `src/model/dcn`, `npm run build`, `npm run check:docs`. A red that also shows on the trunk, or passes alone, is recorded, not fixed.
5. Status flip, log entry with the measures, commit, exit. No merge. Check with `ps` that no `tsx` of yours is left.

`git add <specific files>`, never `git add .`. Commit messages in English, conventional type, one line. No em dashes anywhere. Grep before introducing any new identifier.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md` §2 (options table, option b), slice plan, D2, D3, risks
- `docs/decisions.md`: R-DCN-22, R-DCN-45..53 (R-DCN-47 at about line 8275, R-DCN-50), R-DCN-66..71
- `docs/sessioni/sessione_2026-12-01_dcn_oracle.md` (drone digests)

## Amendment (2026-12-04 17:56, chat C-2026-12-01-2232, RC-21)

Approved as the lane recommended: `frontend/src/model/dcn/dcnToEsmBuiltins.ts` joins DOVE for the additive `pairs` (per machine) and `parts` (per state) fields, emitted only for product machines; single-machine records stay byte-identical. This does not touch the ESM nucleus and is within R-DCN-72. For the crossing plan use the loader of `dcn-crossing-fixture.ts`, not the drone loader.
