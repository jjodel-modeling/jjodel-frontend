# Prompt: discovery, `dcn_to_esm` on the crossing (redefinitions and two-machine steps)

Prompt-ID: P-2026-12-02-0925
Chat: C-2026-12-01-2232
Request: https://claude.ai/code/session_01DQt9R4MnKEBfh2e5hR1RMG (Alfonso, 2026-12-02 09:12: «procedi con la discovery e affronta i ticket minori, tutto in /lane auto»)
Status: eseguito 2026-12-02 · lane dcn-crossing-planner-disc · 4e6038c8d · discovery only, report docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md
Lane: discovery (read-only on product code; measurements with throwaway probes)
Depends: R-DCN-68 (the crossing waits for this discovery, R-DCN-50 stays), slice f merged (oracle `src/model/dcn/dcnOracle.ts`, full product certified on the drone, `a02100adb`)
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcncross`, branch `dcn-crossing-planner-disc`, created from the trunk at `a02100adb`. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`, `frontend/src/jjtl/SPEC.md` §5.3 and the last entries of `docs/log-inbox/dcn.md`.

## COSA

The trace oracle certifies `dcn_to_esm` on the ranged drone only. The crossing (`dcn-crossing-objects.jjodel`, fixture `frontend/scripts/probe/dcn-crossing-fixture.ts`) is the second case the paper needs, and today the planner refuses it: 19 defects, 16 `redefinition` («a redefinition is not planned yet») and 3 `two-machines` (`x1.toggleNight` moves x1, ns_Mode, ew_Mode; `ns.drive` and `ew.drive` move Aspect and Demand). With those defects, 100 of 100 oracle walks diverge at step 1 (`docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` §9, H6).

Find out what the planner (`dcnToEsm.ts`), the adapter (`dcnToEsmBuiltins.ts`), `frontend/scripts/probe/dcn_to_esm.jjtl` and the ESM nucleus need so that the crossing produces a plan with no defects and the oracle can run on it. Answer, with evidence:

1. **Redefinitions.** How does the DCN step fold an invocation with its active redefinitions into one step (R-DCN-22, `dcnStep.ts`)? What is the ESM image of that folded step: one transition per combination of active classes, a guard that is the conjunction of the static precondition and the redefinitions' preconditions, effects as parallel assignment? Measure how many ESM transitions the crossing would need under each option.
2. **Two-machine steps.** Where one DCN step moves several machines, the options are (a) label synchronisation in the ESM nucleus (the question R-DCN-50 deferred), (b) a product machine per object, (c) a single machine per object whose states are tuples of classifications, (d) something else you find. For each: changes to the nucleus, to the planner, to the oracle's step pairing (`dcnEntry`), state counts on the crossing, and whether the drone's certified result stays valid. R-DCN-50 is a ratified decision: say explicitly which options would amend it.
3. **Strings and colours.** The crossing uses string colours (`color := 'G'`). Does the planner, the weakest-precondition operator or the oracle's context equivalence (f3) handle them? Measure.
4. **Oracle refusal.** The oracle should refuse to claim bisimilarity when `plan.defects` is non-empty and report the defects instead. Check whether it does today.
5. **Cost.** A first estimate of the reduced and full product state space for the crossing (a bounded BFS with a time cap of 300 s is enough), and the load it causes.

Then propose slices (planner, nucleus, oracle, fixture), in order, each with its file set, gates and risk, and a list of decisions for Alfonso with one recommendation each.

## DOVE

Read freely under `frontend/src/model/dcn/`, `frontend/src/model/simulation/`, `frontend/src/jjtl/`, `frontend/scripts/probe/`. Throwaway probes go in `frontend/scripts/probe/_tmp_*.ts` (gitignored) and are deleted at the end. Files you may commit: the report `docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md` (mandatory, path `docs/discovery/`, naming `discovery_<YYYY-MM-DD>_<description>.md`), `docs/log-inbox/dcn.md`, and this prompt's `Status:` line. Nothing under `frontend/src`.

## COME

1. Read before measuring: the planner, the adapter, the `.jjtl`, the DCN step, the oracle module and its probe, the crossing fixture and probe.
2. Measure with probes, one at a time, in the foreground. Never two probes at once, never in the background. If the load average is above 40, wait before the next probe. When you stop, check with `ps` that no `tsx` of yours is left.
3. Write the report as you go and commit it after each finding section (`git add` the report only), so a context ceiling loses nothing. Report sections: goal, hypotheses with verdict, files read with paths, findings 1-5, slice plan, decisions for Alfonso (recommendation in brackets), risks.
4. Hard stop after the report: no implementation. Status flip, log entry, commit, exit.

Commit messages in English, conventional type, one line. `git add <specific files>`, never `git add .`. No em dashes in anything you write.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md` §6, §9, §12
- `docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md`, `docs/discovery/discovery_2026-11-28_dcn_crossing_example.md`
- `docs/decisions.md`: R-DCN-22, R-DCN-45..53, R-DCN-66..68
- `docs/sessioni/sessione_2026-12-01_dcn_oracle.md`
