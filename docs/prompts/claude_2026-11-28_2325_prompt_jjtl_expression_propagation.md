# Prompt: discovery, Expression and Action values translated along the JjTL trace (slice b)

Prompt-ID: P-2026-11-28-2325
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-28 23:18: «procediamo allora» on starting slice (b) of the dcn_to_esm plan)
Lane: full (two-phase: discovery read-only, then implementation after a GO)
Depends: P-2026-11-28-1833
Front: dcn
Status: eseguito 2026-11-29 · full · 0a10476f1 (code), 3ad6509f0 (SPEC), c808a6834 (log); merged e3d47c01d (P-2026-11-29-0016)

Worktree: `/Users/alfonso/jjodel-w-esmtrace`, branch `dcn-esm-trace`, cut from `alfonso-frontend-jjtl` at
`c575cb43f` or later. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop
and say so. Check that `frontend/src/jjel/transform/` and `frontend/src/model/dcn/classificationSpace.ts` exist;
if not, stop. Read `CLAUDE.md`, `frontend/src/jjtl/CLAUDE.md`, `frontend/src/jjtl/AGENTS.md`, the last entries of
`docs/claude-code-log.md` and `docs/log-inbox/dcn.md` first.

No subagents, no background tasks. One probe or test run per tool call.

## Context

R-DCN-45 (`docs/decisions.md`): in JjTL an attribute of type `Expression` or `Action` is a first-class value,
translated along the trace. A binding that copies one parses it and records a term typed by the target feature; a
post-pass after pass 2 translates the term along the map that the trace of this execution induces, from source
model elements to terms over the target model, and checks totality and type compatibility. A name with no image,
or with more than one, is a defect, never a silent copy.

Today the value is copied as text: `frontend/src/jjtl/executor/executor.ts:4160` «`if (t === 'string') return
value;`». The foundations discovery (`docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md` §2, §9 row (b))
located the hook: `resolveBinding` (about 3516) records the deferred term where the target feature type is known
(`resolveTargetFeature` about 970, `featureTypeOf` about 3522); a post-pass with the shape of `settleContainment`
(about 852, 4025) resolves it over the complete trace. Line numbers are from that report; re-read before citing.

The pure pieces exist on trunk: `frontend/src/jjel/transform/` exports `printJjel`, `printAction`, `substitute`,
`SubstitutionMap`, the `JjelPlace` keys, `samePlace`, `readsOf`, `writesOf`, `weakestPrecondition`. Use them; do
not write a second printer or substitution.

The consumer is the later slice (e), `dcn_to_esm`: one machine per (object, viewpoint) (R-DCN-47), with guards
`pre and wp(body, inv_D')`, link navigation folded against the object diagram (R-DCN-49), Interleave only
(R-DCN-52). Slice (b) is the general JjTL mechanism, not the DCN construction: it must work for any pair of
metamodels whose features have type `Expression` or `Action`.

## Phase 1: discovery (read-only)

Answer with evidence (file:line, a quoted line, or a measured run). Mark each finding read, measured, or
inferred.

1. **Where a source term's names point.** Given an `Expression` slot of a source element, what does each name
   denote in the source model: `self`, `self.f`, `self.a.b`, a state access, a classifier test, a lambda
   variable. What is `self` bound to for an Expression owned by a class (an invariant) versus one owned by an
   object. Use the DCN drone fixture (`frontend/scripts/probe/dcn-drone-fixture.ts`) and one non-DCN case.
   State which of these places are model elements the trace can map and which are not.
2. **How a target term names target elements.** In the target the simulator evaluates the Expression: how does
   it resolve names (by name, by id, by path, over the STC state attributes). Read the ESM evaluation path
   (`frontend/src/model/simulation/`, DemoESM). The translated term must be written in that vocabulary.
3. **What the trace offers.** `traceEntries`, `resolveRefById` (about 4249, 4263-4319): zero images give `null`
   plus a warning (fail open), several of one rule the first plus a warning, several rules a throw. Say what the
   translation reuses and what it must change to make a missing or ambiguous image a defect for terms only,
   leaving reference bindings as they are.
4. **Context of the map.** One source invariant produces many target terms (one per object, R-DCN-47): `self`
   maps to a different image each time. Propose two or three ways a JjTL rule states this, for example an
   implicit default (`self` is the rule's matched source element), an explicit helper
   `translate(expr, { self: o })`, a rule-level clause. For each: grammar change or none, SPEC sections touched,
   cost, and how a dangling name is reported (location in the `.jjtl`, the name, the source element). Recommend
   one.
5. **Images that are terms, not elements.** In `dcn_to_esm` the image of `self.battery` for object `d1` is a
   target variable, not a copy of the attribute `battery`. Say whether the trace can carry such an image today
   (a rule from slot to Variable), or whether the map needs a second source (an explicit substitution handed to
   `translate`). Say where R-DCN-49 link folding fits: in (b) or in (e).
6. **Type checks.** What "type compatible" can mean with the information JjTL has (feature types, `Expression`
   versus `Action`, the JjEL type of a navigated place). Propose the minimal check.
7. **Write-back.** `SPEC.md` §9.2: the printed term goes back as a string. Confirm `printJjel` output parses back
   in the target (`parseExpressionStrict`, `parseAction(…, {dcn})` and the non-DCN mode).
8. **Fixture.** Two minimal metamodels, two rules, one Expression attribute: a positive case, a dangling name, an
   ambiguous name. Say where the JjTL tests live and which suite runs them.
9. **Blast radius.** Every place that today relies on Expression values being copied verbatim (tests, examples,
   the hw kernel transformations, `frontend/src/jjtl/views`). A change of default would break them: say which,
   and whether the new behaviour must be opt-in.

Write the report to `docs/discovery/discovery_2026-11-28_jjtl_expression_propagation.md` (create
`docs/discovery/` if missing; if the name is taken add `_2`). Contents: goal, files read with full paths,
findings 1-9, the recommended design with the slice of code and tests it implies, risks, open questions for
Alfonso. Commit only the report: `docs(discovery): Expression values along the JjTL trace (P-2026-11-28-2325)`.

## Hard stop

After the report commit, stop. Do not touch code. The final message gives the report path, the recommendation
of point 4 in two lines, and the open questions. Phase 2 starts only on a `[P-2026-11-28-2325] GO` from the
project chat.

## Phase 2 (after GO, scope fixed by the GO)

Expected shape, to be confirmed by the GO: deferred typed term at bind time, post-pass after pass 2, defects for
missing and ambiguous images, the chosen way of stating the context, tests on the fixture of point 8, `SPEC.md`
§5/§9 updated. Gates: `npm run typecheck`, the new tests, the JjTL suite once, `npm run check:docs`,
`npm run build` once before the final commit. Not critical zone; no change to `useJjomSync.ts` or
`portDistribution.ts`.

## Closing

1. Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2.
2. Commits by name, never `git add .`. Conventional type, English, one line, Prompt-ID in parentheses.
3. Do not merge, do not push.
