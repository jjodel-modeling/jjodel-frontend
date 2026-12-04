# Prompt: S1, `dcn_to_esm` planner covers redefinitions (subset fold)

Prompt-ID: P-2026-12-02-1001
Chat: C-2026-12-01-2232
Request: https://claude.ai/code/session_01DQt9R4MnKEBfh2e5hR1RMG (Alfonso, 2026-12-02 09:12: «procedi con la discovery ... tutto in /lane auto»)
Status: eseguito 2026-12-02 · lane dcn-planner-s1 · 58eefa6c7 · S1 changes 1-3 done; crossing: only two-machines defects (5); drone plan byte-identical, walks digest unchanged; gates green
Lane: full (product code)
Depends: discovery P-2026-12-02-0925 (`docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md`, §1 and slice S1); decisions D1 (subset fold) and D5 (`self.in(V::C)` substituted by the folded invariant) adopted as recommended, unattended (RC-21). Independent of S0 (P-2026-12-02-1000), which runs in parallel on `dcnOracle.ts`: do not touch that file.
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcns1`, branch `dcn-planner-s1`, created from the trunk at the commit of this prompt. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`, `frontend/src/jjtl/SPEC.md` §5.3, the last entries of `docs/log-inbox/dcn.md`, and §0, §1 and the S1 row of the discovery report.

## COSA

The planner reports 16 `redefinition` defects on the crossing. Implement the three changes of slice S1 in `frontend/src/model/dcn/dcnToEsm.ts`:

1. **Classification tests in preconditions (D5).** Before reads and spaces are computed, rewrite `self.in(V::C)`: when V is the home machine's own viewpoint it is decided by the from-state; otherwise substitute the folded invariant of C. `readsOf` must then see the slots the invariant reads, and `classificationSpace` must no longer throw «classification is not bound here».
2. **Foreign slots keyed by instance.** A navigation to another object's slot (`self.opposite.color`) becomes a pseudo-feature keyed by (instance, feature), `self.<obj>_<f>`, translated to `model.[<obj>_<f>]`, the name the variable already has. This removes the two `fold-collision` defects.
3. **Subset fold of an invocation with its redefinitions (D1, R-DCN-22).** For a static operation S with contributions A(C) enabled by class in from-state C, every non-empty E ⊆ A(C) gives a candidate with guard `∧ pre(E) ∧ ∧ ¬pre(A(C)\E)` and the parallel union of the bodies of E as effect; one ESM transition per target C' with guard `en(E) ∧ wp(body_E, inv_C')`, pruned when unsatisfiable with `inv_C`. Test satisfiability before calling `wp` (which throws «assigned twice»); report a `double-assignment` defect only for a satisfiable subset. `dcnEntry` is the static entry id and the event is `<object>_<operation>` of the static operation, so the oracle pairing is unchanged. Do NOT use «static pre ∧ redefinition pres» as one guard: §1 shows it disables `switch` entirely.

Out of scope: two-machine steps (S2, waits for Alfonso's decision D2); the oracle (S0).

## DOVE

`frontend/src/model/dcn/dcnToEsm.ts` and its tests. `dcnToEsmBuiltins.ts` and `frontend/scripts/probe/dcn_to_esm.jjtl` are expected untouched: verify, and if either must change, stop and say why. Throwaway probes in `frontend/scripts/probe/_tmp_*.ts`, deleted at the end (they are not gitignored). `docs/log-inbox/dcn.md`, this prompt's `Status:` line. Nothing else.

## COME

1. Tests first, on small hand-made DCN fragments: a self.in rewrite (own viewpoint and other viewpoint), a foreign slot, a fold with a static pre `false` and one redefinition, a fold whose double assignment is unsatisfiable (no defect) and one where it is satisfiable (defect).
2. Implement, one commit per change (1, 2, 3).
3. Measure, one probe at a time in the foreground; load above 40 means wait:
   - crossing plan: 0 `redefinition`, 0 `space`, 0 `fold-collision` defects; only the `two-machines` defects left (the report expects 5); record states and transitions per machine and compare with §1 (15 states, 57 transitions per machine on the prototype);
   - drone plan byte-identical to the trunk's (diff of the serialised plan);
   - drone oracle walks (the 200 seeded walks of `dcn-oracle-probe.ts`): 0 divergences, same digests as the trunk.
4. Gates, one at a time: `npm run typecheck`, `npm run typecheck:probe-dcn`, the tests of `src/model/dcn`, `npm run build`, `npm run check:docs`. A red that also shows on the trunk, or passes alone, is recorded, not fixed.
5. Status flip, log entry with the measures, commit, exit. No merge. Check with `ps` that no `tsx` of yours is left.

`git add <specific files>`, never `git add .`. Commit messages in English, conventional type, one line. No em dashes anywhere. Before any new identifier, grep for it.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md` §0, §1, slice plan, D1, D5, risks
- `docs/decisions.md`: R-DCN-22, R-DCN-45..53, R-DCN-66..68
- `frontend/src/model/simulation/dcn/dcnStep.ts` 254, 378-418
