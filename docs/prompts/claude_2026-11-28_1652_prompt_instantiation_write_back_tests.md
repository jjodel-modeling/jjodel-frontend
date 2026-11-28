# Prompt: tests of the write-back of the instantiation STC on two metamodels (law, link creation, identities, reduct)

Prompt-ID: P-2026-11-28-1652
Chat: C-2026-11-27-1925
Request: https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7 (Alfonso, 2026-11-28 16:18: «we should really make an important effort to make it become a minor at least», on the fourth review of the STC paper, which asks for one lawful edit shown on two metamodels)
Lane: light (tests only, one test file, one report, one log entry)
Depends: P-2026-11-28-1200
Front: instance-of
Status: eseguito 2026-11-28 · lane light · 1d296760e

Worktree: `/Users/alfonso/jjodel-w-ostc`, branch `onto-stc-graded`, head `0ac6a68b2` or later. Before anything
else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`. Do NOT read
the discovery report of P-2026-11-28-1010 or the prompt of P-2026-11-28-1200: this lane needs neither, and they
fill the context.

No subagents, no background tasks. One test run per tool call. No merge, no push.

## COSA

The paper on semantic type classes states a law for editing services: reading the model after an edit gives what
the edit asked for. The test `metamodelIndependence.test.ts` (commit `9073398c8`) compares the *plans* of the
services on two metamodels, and stops there: it does not apply a plan and does not read the result. Add the tests
that do, on the same two fixtures, and three smaller ones. Tests only: no change to any file outside `__tests__`.

## DOVE

- `frontend/src/components/editor-v2/hooks/__tests__/metamodelIndependence.test.ts`: extend it with new
  `describe` blocks, reusing its helpers (`both`, `library`, `renamer`, `induced`, `asPlan`, `sketchOf`). Do not
  change the existing tests.
- Read, do not edit: `frontend/src/components/editor-v2/hooks/instantiate.ts` (`synthesisPlan`, `linkPlan`,
  `syncSlotsPlan`, `instanceRows`, `instantiate`, `instantiateLink`, `materializePlan` and whatever turns a plan
  into writes), `frontend/src/components/editor-v2/problems/instantiationToProblems.ts`.
- New: `docs/discovery/discovery_2026-11-28_instantiation_write_back_tests.md` (the report, see below).
- `docs/log-inbox/instance-of.md`: one entry at the end.

## COME

**Step 0, find the application path (read-only).** Find the code that turns a `SynthesisPlan` into writes on the
model. If there is a pure function for it (plan in, list of records or writes out), the tests use it. If the
writes are produced only inside the async store path, look for the smallest function that computes them without
the store. If there is none, do NOT re-implement the application silently: write in the report which function
does it and why a pure test cannot call it, then apply the plan in the test with a helper that follows the plan
field by field (instance of `instanceMetaclass` with `instanceSeed`; one object of `slotMetaclass` per planned
slot, with its `seed`, held through `slotKey`; one object of `value.metaclass` with `value.seed`, held through
`valueKey`), and say in the test's comment that the helper is the test's and not the editor's. Write the report
before any test.

**Step 1, the tests.** All on both dialects (`u` UML, `a` the other), with the defaults the existing plan test
sets (`p_Publication_year` = 2026, `p_Book_genre` = fiction).

1. *Slot synthesis, read back.* Apply the plan of `Book` on each side. Then read the result with the services'
   own reading, not with the helper: `detectInstantiationProblems` returns no finding for the new instance;
   `syncSlotsPlan` for the new instance has nothing to add; `instanceRows` (or the function the panel uses to
   list the slots of an instance) shows the four features `isbn`, `genre`, `title`, `year` and the two values
   (`fiction`, 2026). The two post-states correspond under the renaming of the bindings and a bijection of the
   fresh ids.
2. *Link creation, read back.* The same for `linkPlan` on the association `Holdings` between two existing
   instances (`cityLib` and `dune`, or the pair the fixture allows): the two plans are equal up to the renaming,
   and after application the link is read as an instance of `Holdings` on both sides with no finding.
3. *A feature outside the reduct.* On one side at a time, change something no role of the binding reads (in UML:
   the `lower`, `upper` or `visibility` of a property, or an attribute the binding does not name; in the other
   metamodel: an attribute the binding does not name; add one to the fixture metamodel if none exists) and keep
   everything the roles read as it was. `creationOptions`, `synthesisPlan` and `detectInstantiationProblems`
   give the same outputs as before the change.
4. *Identities.* Rebuild the library on one side with the ids of its objects permuted by a bijection that does
   not follow the names (for example swap the ids of two classifiers and of two instances, features included).
   The outputs of the three services are the old outputs carried through the bijection, and nothing else
   changes.
5. *An edit the write-back refuses.* List in the report the `{ error }` cases of `synthesisPlan` and `linkPlan`.
   Pick one that both bindings can exhibit and assert that both sides refuse it with the same error.

**If a test fails because a service is wrong, do not fix the service.** Keep the test as `it.fails` or
`it.skip` with a one-line reason, and report it: the failure is a result for the paper. If a test cannot be
written for a reason of the fixture, say which and stop on that test only.

**Gates.** `npx tsc --noEmit -p frontend` (or the project's typecheck script) exits 0. The test file passes. The
five service test files and the ontological tests are as before (157 and 159 at the head of the branch). One
commit for the tests and the report: `test(onto): the write-back read back on two metamodels (P-2026-11-28-1652)`.
`git add` the two files by name, never `git add .`.

**Step 2, log.** One entry in `docs/log-inbox/instance-of.md` in the format of its neighbours, then the docs
gate, then one commit `docs(log): write-back tests of the instantiation STC (P-2026-11-28-1652)`. This prompt
file lives on the trunk: do not edit it from the worktree, and do not touch the trunk.

## The report

`docs/discovery/discovery_2026-11-28_instantiation_write_back_tests.md`, short: objective; files read, with
paths; how a plan becomes writes (function names and lines), and whether the tests call that code or a helper;
for each of the five tests, what it asserts and its outcome; the counts of the gates; open questions for
Alfonso. The paper quotes this report, so every number in it is one you measured.

## RIFERIMENTI

- `frontend/src/components/editor-v2/hooks/__tests__/metamodelIndependence.test.ts` at `9073398c8`: fixtures and
  the existing twelve tests.
- R-OI-32 to R-OI-42 in `docs/decisions.md` (the decisions of the previous lane); no new decision row is expected
  from this lane.
- Hard stops: wrong worktree or branch; a needed change outside `__tests__`; a gate that fails for a reason
  other than the new tests.

End your last message with the line `Outcome: done`, `Outcome: hard-stop` or `Outcome: question`, as the harness
expects.
