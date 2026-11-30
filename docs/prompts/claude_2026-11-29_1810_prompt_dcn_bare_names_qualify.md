# Prompt: bare slot names in DCN class expressions are qualified to `self.` at parse time (P)

Prompt-ID: P-2026-11-29-1810
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-29 18:07 «ok» to option P and to the nine recommendations on the open questions of `docs/discovery/discovery_2026-11-29_dcn_bare_names.md`)
Front: dcn
Lane: full (outside the critical zone: no file of CLAUDE.md §3.1 is touched; if you find you need one, stop and ask)
Status: eseguito 2026-11-29 · lane full · e6d03e5bd

Worktree: `/Users/alfonso/jjodel-w-barenames`, branch `dcn-bare-names`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-barenames` on `dcn-bare-names`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1810 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground. No push.

Read first: the discovery report `docs/discovery/discovery_2026-11-29_dcn_bare_names.md` (`c502ef60c`), all of it. It is the evidence base; this prompt does not repeat its file:line references.

## Decisions (Alfonso 18:07, to be written as R-DCN-54 in step 1)

1. Shape P: one pure AST walker qualifies bare feature names to `self.<name>`; evaluator, transform and exporters keep seeing the canonical form. Shape R (`with self do`) is rejected for the reasons measured in §5 of the report.
2. A bare name that is a feature of the class scope reads the slot, also when a unique M1 element has the same name (today's C1/C2 `false` becomes the right value).
3. OCL order: operation arguments, variables bound by `forall`/`exists`/lambdas, and the roots `self`, `event`, `model` (and the other reserved names of `stateReserved.ts`) win over a slot of the same name; builtins keep their current priority.
4. The stored text stays as the user typed it and is qualified at every parse. No canonicalization on commit (`canvasToJjom.ts` is not touched).
5. `omitSelf` stays on the `inv:` rows only (extension is a later lane).
6. A bare name that resolves to nothing in a DCN funnel is an error in Problems (W1) and a defect at run time, never a silent `null` or element.
7. Bare action targets (`battery := battery - 1`) are accepted in DCN mode through a new optional parser option.
8. `post` is out of scope (not in the metamodel).
9. The qualification must run before R-DCN-45 `translate` in the JjTL executor (`executor.ts:3737`, `:3740`). That file is the lane area of chat C-2026-11-28-1305: this lane does NOT edit it; it writes the memo of step 2 and exports the walker so they can call it.
10. Correcting SPEC §6.1 to the implemented lexical order is a separate docs lane, not this one.

## COSA

1. **Decision row.** Append **R-DCN-54** to `docs/decisions.md` after R-DCN-53, copying the header shape of its neighbours exactly (bold id, parenthesis with date, «ratified by Alfonso 18:07 «ok» on the recommendation of the project chat C-2026-11-27-2037 after docs/discovery/discovery_2026-11-29_dcn_bare_names.md», evidence: measured, verified: none, reversible: branch; then a bold one-line title and the body). No nested parentheses in the header: the register parser rejects them. Body: points 1-9 above in prose. Run the decisions-parser tests. Commit alone.
2. **Memo** `docs/ratifiche/claude_2026-11-29_memo_dcn_bare_names_translate.md` to chat C-2026-11-28-1305 (front dcn, `dcn_to_esm`): R-DCN-54 in short, the walker's exported name and signature, and the request to call it at the two JjTL parse sites before `translate`, with the measured reason (report §1.4: today a bare name is translated as a source element). Commit alone.
3. **The walker.** A new pure module (place it next to `frontend/src/jjel/transform/substitute.ts` or under `frontend/src/model/dcn/`; grep that the module and function names are free). Input: an expression or action AST and a scope `{ features: ReadonlySet<string>, bound: ReadonlySet<string> }`. Output: the rewritten AST and the list of unresolved bare names. Rules: only a head identifier is a candidate (never a member after `.`); a name bound by an enclosing binder, by `scope.bound`, a reserved root or a builtin is left alone; a name in `scope.features` becomes `self.<name>`; any other bare name is reported unresolved unless it is a unique M1 element name in the evaluation context, in which case it is left as today (so `SensorStatus.Fault` and the Alert singleton names keep working). Reuse the binder tracking of the existing walkers.
4. **Scope source.** The feature closure of the class the expression is attached to (own, inherited, the static class it classifies, dormant dynamic-class attributes as in `featureClosure`), from `compileDcn` for the run and from the read view for W1. If the two sources can disagree, make W1 and the run read the same helper and say so in the report.
5. **Funnels.** Call the walker at the DCN parse sites listed in report §5 (invariants, `pre` and bodies, φ/ψ, W1), opt-in by DCN mode only: no non-DCN path changes behaviour.
6. **Parser option.** In `{ dcn: true }` mode `parseAction` accepts a bare identifier target and produces a slot target on `self`. A new optional option or a reuse of the existing `dcn` flag; no existing type changes.
7. **Errors.** W1 reports an unresolved bare name in Problems with the expression's owner and the name; the run defect names the same. Wording consistent with the existing W1 messages.
8. **Tests.** Unit tests for the walker (qualification, binder shadowing per decision 3, builtin, root, unresolved, enum/singleton element names, navigation tails untouched, a mutation of each rule killed). Funnel tests: the report's C1/C2/C5/C6 rows rerun as committed tests, now giving `battery == 0` → `true` on `Empty`, `battery := battery - 1` accepted, `wp` on a qualified body equal to the `self.` form. The existing `E-WITH`, `absent-identifier` and substitute tests stay green unchanged.
9. **Probes.** Drone fixture 40/0 and probe 15/0, crossing fixture 34/0 and probe 32/32, unchanged (no stored expression has a bare head). Add one check per probe that writes an invariant with a bare name through the model, reloads, and sees the same run as the `self.` form; outputs in `/tmp` (`GV_SAVE`, `DCN_OUT`, `DCN_CROPS`).

Dev servers of your own on free 30xx ports other than 3000, 3001, 3003, 3005, one at a time; `uptime` before browser runs, wait above 40. If you approach the context ceiling, write the handoff (sections exactly `## Task`, `## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`) and stop before it.

## Gates

typecheck, typecheck:scripts, full vitest (the 3 known import reds; a browser-close timeout counts only if the file passes alone), hook tests, build, check:docs, check:agents, check:scripts, check:addonly.

## Hard stop

Commits, each with its own `git add <files>`: the R-DCN-54 row; the memo; the walker with its unit tests; parser option and funnels with their tests; probes; the log entry in `docs/log-inbox/dcn.md`. More than 3 code files: list them all before the first edit. Stop with `Outcome: hard-stop` and a report (shas, files per commit, test counts, the C1/C2/C5/C6 table before and after, probe tables, gates). Wait for the GO.

## RIFERIMENTI

`docs/discovery/discovery_2026-11-29_dcn_bare_names.md`; `frontend/src/jjel/SPEC.md` §5.2, §6.1, §6.4; R-DCN-22, R-DCN-45..53; `docs/discovery/discovery_2026-11-29_dcn_inv_without_self.md`.
