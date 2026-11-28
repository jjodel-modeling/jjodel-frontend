# Session 2026-11-29: dcn_to_esm, slice (b) on the trunk

Chat C-2026-11-28-1305 (continuation after the checkpoint `docs/sessioni/sessione_2026-11-28_dcn_esm.md`). From 00:00
the chat worked under `/lane auto` while Alfonso was away.

## State at end of session

The foundations of `dcn_to_esm` are on the trunk: (a) JjEL printer, substitution and weakest precondition,
(c') classification space, and now (b) Expression and Action values translated along the JjTL trace (R-DCN-45). The
transformation itself does not exist yet. Next: (d') ESM target with model-level variables and a halting state,
which waits on the simulator front (its discovery P-2026-11-28-2245 is on the trunk); then (e) `dcn_to_esm` on a
ranged drone copy; then (f) the trace oracle. Nothing pushed.

## Decisions taken

- 2026-11-28 23:31, Alfonso «ok procedi» on the GO of P-2026-11-28-2325, answers to the six open questions of
  `docs/discovery/discovery_2026-11-28_jjtl_expression_propagation.md`: design A+B (implicit default for copies,
  explicit builtin `translate(term, map)`, no grammar change); translation always on for features typed
  `Expression`/`Action`, no verbatim opt-out; a name that denotes no source element is kept; `self` maps to `self`
  only when the text is a slot of the matched element, otherwise a defect unless `translate` binds it; Boolean-ness
  of guards out of (b); `substituteAction` and `renameFree` added to `jjel/transform/`; R-DCN-49 link folding stays
  in (e), (b) only rejects an untranslated navigation.
- The clause form (option C) was dropped: it says in new syntax what `translate` already says.

## Bugs fixed

None. Finding of the discovery: the executor recorded no type for attributes (`featureTypeOf` gave `undefined` for
every attribute), so it could not know a target feature is an `Expression`. Fixed in (b) with new private fields
`attributeType` and `attributeMany`, leaving `typeName` and lazy/matched selection unchanged. R1 measured: on the
live `allAttributes`, `nameOf(a.type)` is `Expression`/`Action`, inherited attributes included.

## New bugs / todo

- Low: `executor.ts` `lastBindingOf` reads the private `link` of `TraceLinkBuilder` by a cast to rewrite the
  `targetValue` of a translated binding; a public accessor in `traceModel.ts` would remove it.
- Not covered by tests: `translate` with an unquoted `self` key; terms bound inside a `forall` creation (covered only
  by reading).
- Visible change for users: a JjTL copy of a guard naming an element with no rule (an ESM `Event`, say) now fails
  with a defect instead of copying the text. Intended by R-DCN-45.

## Documents updated

`frontend/src/jjtl/SPEC.md` (§5.4 row, new §5.5, §7.2, §9.2, §10 rows); discovery report above; log entries in
`docs/log-inbox/dcn.md`.

## Prompts for Claude Code

| Prompt-ID | Content | Outcome |
|---|---|---|
| P-2026-11-28-2325 | slice (b), two-phase | ✅ discovery `9f5c4095d`; code `0a10476f1`, SPEC `3ad6509f0`, log `c808a6834`; one context-ceiling stop, handoff and fresh session |
| P-2026-11-29-0016 | merge `dcn-esm-trace` into the trunk | ✅ `e3d47c01d`, docs `91fe7c90d`; vitest 16917 passed, the known three files red at import; build 0 |

## Pending prompts

None from this chat. The simulator chat owns P-2026-11-28-2245 (roles for the generated machines, R-DCN-53).

## Next steps

1. Wait for the simulator chat's ratification or amendment of the memo `docs/ratifiche/claude_2026-11-28_memo_dcn_esm_simulator_roles.md`.
2. Then (d'), then (e) `dcn_to_esm` on a copy of the drone with ranges on distance, speed and the three sensor
   readings (R-DCN-48), using `translate` for every (object, viewpoint) and R-DCN-49 folding before it.
3. (f) trace oracle DCN versus ESM.
4. ATL Zoo pilot: compute Cohen's kappa when the second rater returns `rater2_sheet.csv`.

## Structural info

- Translation entry points: `resolveBinding` records a deferred term when the target feature is typed
  `Expression`/`Action`; post-pass `settleTerms()` runs after `settleContainment`, before `success` is computed.
- Tests: `frontend/src/jjtl/executor/__tests__/expression-translation.test.ts` (20),
  `frontend/src/jjel/transform/__tests__/substituteAction.test.ts` (16).
- Lane harness: `lane-run resume --fresh <id>` takes the flag before the ID; `handoff` refuses headings with extra
  text in parentheses.

## Chronology

At 23:18 Alfonso asked to proceed with the transformation. The chat wrote the two-phase prompt for (b), cut the
worktree `jjodel-w-esmtrace` and launched the lane; the discovery stopped after about ten minutes with six questions,
answered by the GO at 23:31. The first Phase 2 session ran out of context after measuring R1; the chat fixed two
handoff headings, sealed the handoff and resumed fresh. Under `/lane auto` the fresh session finished in 17 minutes
with green gates; the merge lane resolved one union conflict in `dcn.md`, passed the full suite, took the chat's
smoke (3001 answered 200) and flipped its Status. The worktree was removed; the branch is kept.
