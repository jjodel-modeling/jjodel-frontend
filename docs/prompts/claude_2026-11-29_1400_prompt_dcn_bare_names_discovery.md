# Prompt: bare slot names in expressions attached to a DCN class (discovery)

Prompt-ID: P-2026-11-29-1400
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 2026-11-29 13:56: discovery on resolving bare names in `inv`, `pre`, `post` and monitor bodies through the class scope)
Front: dcn
Lane: discovery (read-only)
Status: eseguito 2026-11-29 · lane discovery · c502ef60c

Worktree: `/Users/alfonso/jjodel-w-barenames`, branch `dcn-bare-names`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-barenames` on `dcn-bare-names`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-29-1400 · session <id>]` and ends with an `Outcome:` line (P16). No push.

## Context

Since `b4918115c` the `inv:` rows of the «DCN class diagram» show the invariant without `self.` (IR flag `omitSelf`), while the model stores `self.battery == 0` and the inline editor opens on the stored text. Alfonso wants the text a user writes in an expression attached to a dynamic class (`inv`, `pre`, `post`, monitor bodies) to be able to omit `self.`, resolved through the class scope, as OCL does inside a `context`.

JjEL today (`frontend/src/jjel/SPEC.md` §6.1, §6.4) resolves a bare identifier as: builtins, then `with` properties, then the JjTL implicit source, then scope variables, then `null` silently. So `battery == 0` evaluated without a binding gives `null == 0`, false, with no error.

Two shapes are on the table; this discovery measures, it does not choose:

- **R (runtime):** evaluate those bodies as `with self do <body>`. Known costs: `with` properties win over variables bound by `forall`/`exists`/lambdas (step 2 before step 4), the opposite of OCL; builtins (`range`, `bits`, `sbits`, `now`, ...) still hide a slot of the same name; the transform layer (`frontend/src/jjel/transform/`: printer, substitution, wp, `translate`) works on `self.x` terms.
- **P (parse-time):** when the expression is attached to a class, rewrite in the AST every bare identifier that is not a builtin, not a bound variable and names a feature of the class (own, inherited, or of the static class it classifies) into `self.<name>`; an identifier that resolves to nothing becomes a validation error, not a silent `null`. Evaluator, transform and exporters keep seeing the canonical form.

## COSA (read-only, nothing changes in `frontend/src`)

1. **Where these bodies are evaluated.** Find every path that parses or evaluates the text of a DCN `inv`, `pre`, `post`, monitor body, coherence constraint (φ/ψ) and redefinition: simulator (DCN nucleus, guards, the invariant and monitor checks), validation and Problems, Jjodie, the JjTL `dcn_to_esm` foundations (`translate`, substitution, wp), the JS code generator, any exporter. For each: file and line, which context or bindings it builds, whether `self` is bound, and what a bare `battery` resolves to there today. Run a throwaway check (never committed) that evaluates `battery == 0` and `self.battery == 0` on the drone's `Empty` in each context you can reach from a unit-test harness, and report the results.
2. **Who stores and reads the text.** The metamodel features that hold these strings (class, feature, type `Expression`/`Action`), the viewpoint and IR paths that display them (including `omitSelf`), and the inline editor that writes them back.
3. **Collisions in the two examples.** For the drone (`frontend/scripts/probe/dcn-drone-fixture.ts`) and the crossing (`dcn-crossing-fixture.ts`): every slot name in scope of every such expression; which collide with a JjEL builtin or reserved name (`stateReserved.ts`, the builtin table) and which collide with a variable bound inside the same expression. Also list expressions that navigate other objects (`self.opposite.color`, `self.ns.color`) and say what P would do with each.
4. **Precedent.** Whether JjTL's implicit source (§6.1 step 3) or the codegen templates already implement a scoped bare-name resolution that P or R could reuse; file and line.
5. **Cost sketch for P and for R.** Files each would touch, whether any is in the critical zone (CLAUDE.md §3.1), interfaces that would change, tests that pin today's behaviour, and the impact on the other dcn chat's `dcn_to_esm` slices (C-2026-11-28-1305). No recommendation is required, but if the measurements make one option clearly wrong, say why.

## Discovery report (mandatory)

Write `docs/discovery/discovery_2026-11-29_dcn_bare_names.md` with: objective, files read (full paths), findings per point above with file:line, the throwaway check's table, risks, open questions for Alfonso. Commit it alone (`git add` that file only). Then add a Phase 1 entry to `docs/log-inbox/dcn.md` and commit it separately.

## Hard stop

Stop with `Outcome: hard-stop` and a short report (shas, the evaluation table, the collision counts). Do not start any implementation.

## RIFERIMENTI

`frontend/src/jjel/SPEC.md` §5.2 (`with`), §5.10, §6.1, §6.4; `docs/discovery/discovery_2026-11-29_dcn_inv_without_self.md`; `docs/ratifiche/claude_2026-11-29_layer_impact_row_omit_self.md`; R-DCN-22, R-DCN-45..53; `docs/sessioni/sessione_2026-11-29_dcn_esm.md`.
