# Prompt: the payload of a literal as a derived role of the instantiation STC, with its per-kind checks (Phase 2)

Prompt-ID: P-2026-11-28-2352
Chat: C-2026-11-27-1925
Request: https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7 (Alfonso, 2026-11-28 23:44: «Ok alle raccomandazioni», on the seven questions of the discovery P-2026-11-28-2340)
Lane: full (four source files, three test files, one decision block, one log entry)
Depends: P-2026-11-28-2340, and the merge of `onto-stc-graded` into `alfonso-frontend-jjtl`
Front: instance-of
Status: eseguito 2026-11-29 · lane full · b3db0b1f1 · verifica visiva passata 2026-11-29 (Alfonso on 3094, with P-2026-11-29-1146)

Worktree: `/Users/alfonso/jjodel-w-ostc`, branch `onto-literal-roles`, cut from `alfonso-frontend-jjtl` at
`91fe7c90d` (it contains the merge of `onto-stc-graded`, `31ae8e3fd`) and carrying the probe update of
P-2026-11-29-0038 (`34b7bd7ae`, `eb1a63a49`). Before anything else run `pwd` and `git branch --show-current`; if either differs, or
if `git merge-base --is-ancestor f2e7eb4b2 HEAD` fails (the branch does not contain the discovery), stop and say
so. Read `CLAUDE.md` and `docs/discovery/discovery_2026-11-28_onto_literal_roles.md` (sections 2 to 5 and 8).

No subagents, no background tasks. One test run per tool call. No merge, no push.

## COSA

Alfonso ratified Design 1 of the discovery and its recommendations 2 and 3. Make the code say what the paper on
semantic type classes says about the payload of a literal:

1. `literalValue` is a derived feature role of the catalog, resolved from the fields of the value kinds, beside
   the derived class role `literal`.
2. The checker receives the parameters of the services and judges the kinds wherever it runs, not only in the
   dialog.
3. Three checks are added, each **incompatible** when it fails: one `literalValue` field per literal class (two
   kinds with one `create` and different fields); one kind per `when` (a duplicate); the literal class concrete
   and a kind of the type of `valueHolder`.
4. The judgement of a field against the class of its own kind (`bindingCheck.ts:193`) stays as it is.

Nothing else changes: no rule of `bindingCompat.ts` (the reference-type rule waits for the simulator front, memo
request 5), no reader of the DCN front, no change to how a binding is stored.

## DOVE

Source, and only these unless a missing import forces one more line elsewhere:

- `frontend/src/model/ontological/ontoCatalog.ts`: the derived feature role, in the shape the discovery gives in
  section 4 (`literalValue: { from: 'valueKinds.field', context: 'literal', sorts: ['reference', 'attribute'],
  cardinality: 'multi' }`), beside `ONTO_CLASS_ROLES`. The `literal` row stays.
- `frontend/src/model/ontological/bindingCheck.ts`: `checkBindings(bindings, sketch, params?)`, an optional
  third argument; exported names unchanged. With `params`, the kinds are judged once from the parameters; without
  it, the function behaves as today.
- `frontend/src/components/editor-v2/.../OntoBindingModal.tsx` (line 129 in the discovery): pass the parameters.
- Every other caller of `checkBindings` that has the parameters at hand (the Problems path first): pass them.
  List the callers in the log entry, with what each passes.

Tests:

- `bindingCheck.test.ts`: a field of another class; two fields on one literal class; a duplicate `when`; an
  abstract `create`; a `create` outside the type of `valueHolder`; kinds given by the parameters only, with no
  kinds on the records.
- `metamodelIndependence.test.ts`: the kinds of the two fixtures are judged, and the verdicts are equal up to the
  renaming of the bindings. Do not change the existing tests.
- `ontoCatalog.test.ts`: the new derived role.

Probe (amended 2026-11-29, after P-2026-11-29-0038 brought it up to date, 10 PASS at `34b7bd7ae`):

- `frontend/scripts/probe/onto-binding-editor.ts`: new checks after B-9, numbered on from it, each read from the
  DOM: a kind whose field belongs to another class shows as incompatible on its row in the dialog; two kinds
  with the same `when` show as incompatible; the table of the console setup shows no finding; the same two
  defects appear in the Problems panel and disappear when the table is corrected. Never remove or weaken an
  existing check.

Docs: `docs/decisions.md`, one decision block with the next free R-OI numbers (Design 1; a failed check is
incompatible; the literal class is concrete and a kind of the holder's type), dated 2026-11-28, ratified by
Alfonso at 23:44, evidence the discovery report. `docs/log-inbox/instance-of.md`: one entry.

## COME

**Step 0, before any edit.** `git grep -n "literalValue"` over `frontend/src`: the name must not be in use. List
the callers of `checkBindings` (`git grep -n "checkBindings("`). If more than the four source files above have to
change, list them all with one line each on what changes, then proceed only if the extra files are callers that
pass the new argument; anything else is a hard stop.

**Step 1, tests first.** Write the new tests; run them; they fail for the right reason. Then the code.

**Step 2, the write by name (guarded).** The discovery found that the payload is written to the feature of
`create` that has the same *name* as `field` (`instantiate.ts:631-640`), not to `field` itself. The paper says a
write sets the field the kind names. Say in the log entry why the write goes by name (for instance a redefinition
on a subclass). Change it to resolve `field` by identity **only if** all of these hold: the kind's `field` is
always a feature declared on `create` or on a superclass of it; the change is confined to that function; the
existing tests of `instantiate` and of `metamodelIndependence` stay green without edits. If any fails, change
nothing there, add a test that pins today's behaviour, and end with `Outcome: question` and your recommendation.

**Gates.** The project's typecheck exits 0 with no new error. The three test files pass. The ontological folder
and the five files that import the services are at their counts of the discovery (159 and 157) plus the new
tests; state the expected totals before the run. Problems: with a kind whose field is not a feature of its
class, the Problems path reports it (a test, not a screenshot).

**Commits**, `git add` by file name, never `git add .`:

1. `feat(onto): literalValue as a derived role, kinds judged from the parameters (P-2026-11-28-2352)`: source and
   tests.
2. `docs(onto): R-OI rows for the literal roles (P-2026-11-28-2352)`: the decision block.
3. `docs(log): literal roles of the instantiation STC (P-2026-11-28-2352)`: the log entry, after the docs gate.

**Probe run, before the commits.** One run per tool call, never in the trunk tree:
`node frontend/scripts/lane-run.mjs probe /Users/alfonso/jjodel-w-ostc frontend/scripts/probe/onto-binding-editor.ts --port 3094 --id P-2026-11-28-2352`,
all checks PASS, `EXIT=0`; then `.../onto-s2-instantiate.ts` with the same port and id, 57 PASS. The second
probe writes into `docs/discovery/assets/onto-s2/`: put the tracked files back and delete the new ones, as
P-2026-11-29-0038 did, so that the tree is clean before each commit. The probe goes in commit 1 with the tests.

**Visual check, for Alfonso, after the commits.** The probe is the chat's smoke; his own check is the same
three things by eye on the lane's dev server: a kind whose field belongs to another class shows as incompatible;
two kinds with the same `when` show as incompatible; a correct table shows no finding, in the dialog and in the
Problems panel. Stop after the commits with `Outcome: hard-stop` and wait for the GO.

## RIFERIMENTI

- `docs/discovery/discovery_2026-11-28_onto_literal_roles.md`: sections 2 (the kinds today), 4 (Design 1) and 5
  (the rules of the checker).
- R-OI-32 and later in `docs/decisions.md`.
- Hard stops: wrong worktree or branch; a change needed in `bindingCompat.ts`, in the DCN readers or in how a
  binding is stored; a gate that fails for a reason other than the new tests; more source files than Step 0
  allows.

End your last message with the line `Outcome: done`, `Outcome: hard-stop` or `Outcome: question`, as the harness
expects.
