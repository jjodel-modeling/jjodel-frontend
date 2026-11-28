# Prompt: the instantiation STC as an instance of the STC mechanism (catalog as data, graded verdicts, independence)

Prompt-ID: P-2026-11-28-1200
Chat: C-2026-11-27-1925
Request: https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7 (Alfonso, 2026-11-28 11:52: «si sono d'accordo su tutto», on the recommendations to the ten questions of the discovery P-2026-11-28-1010)
Lane: full (implementation, several files, decision rows)
Depends: P-2026-11-28-1010
Front: instance-of
Status: eseguito 2026-11-28 · onto-stc-graded · 9073398c8

Worktree: `/Users/alfonso/jjodel-w-ostc`, branch `onto-stc-graded`, cut from `alfonso-frontend-jjtl` at the commit
that adds this file. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop and say
so. Read `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, and the whole discovery report
`docs/discovery/discovery_2026-11-28_instantiation_stc_against_paper.md` (it is the map of this lane: every file and
line below comes from it, measured on `efbf73ff8`).

No subagents, no background tasks. One test or probe run per tool call. Commit as soon as the gates of a step are
green; do not batch steps into one commit.

**Other chats.** The instance-of front has its own owner chat. This lane is commissioned by the chat that writes the
STC paper, with Alfonso's approval. Touch only the files named in DOVE. If another branch has moved any of them on
the trunk since this file was committed, stop and report before editing.

## Decisions (ratified by Alfonso, 2026-11-28 11:52)

Write them as rows `R-OI-32` onward in `docs/decisions.md`, in the instance-of section, in the register's header
format (look at the neighbouring R-OI rows; the parser accepts `verified: agent|none|probe` and
`reversible: branch|trunk|persisted`; no nested parentheses). Check the register with the docs gate before
committing.

1. The instantiation STC has its catalog declared as data, on the model of `roleCatalog.ts` `DESCRIPTORS`: one
   descriptor per role with sort, context, target, cardinality, dependencies, and the group (shape) it belongs to.
   Codec, checker, detector and dialog read their role lists, sorts and labels from it.
2. `object` and `link` are two contexts (records) of one catalog, not two catalogs.
3. The four clients are four shapes of one alternative group, described in the catalog: *types only* (slot roles
   off), *two-level* (UML: type reference, features, slots), *multilevel* (plus `potency`, `featurePotency`),
   *dynamic features* (plus `featureSources`). The slot group is all-or-none (the closure of the slot shapes);
   `featurePotency` and `featureSources` exclude each other. No profile object and no profile UI in this lane: the
   shapes are data in the catalog and used by the checker.
4. The checker gives graded verdicts (`ok`, `warn`, `incompatible`) per bound element, with the five rule schemes of
   the simulation STC where they apply, and a checkability over the whole binding (checkable, checkable with
   warnings, not checkable). The verdict logic of `frontend/src/model/simulation/bindingCompat.ts` is reused, not
   copied.
5. The UML defaults of `propertyDefaults` leave the service: `lower`, `upper` and `visibility` become optional roles of
   the catalog (attributes of the feature class), filled by Detect for UML, so UML behaviour is unchanged.
6. `valueKinds` leaves the binding: it becomes a parameter of the instantiation service, stored beside the binding
   and not inside a record, so that a binding maps only into the metamodel. The default feature type (today the M1
   object named `String` whose metaclass is `PrimitiveType`) moves to the same parameters.
7. The class rail is an authoring tool outside the STC (it reads the metamodel); no change to it.
8. The name lookups of dynamic classification (`FEATURE_NAMES`, `typeOf`) stay as they are; out of scope.
9. A metamodel shaped differently from UML is bound to the catalog, and a test checks that the services give the same
   results on both metamodels up to the renaming induced by the binding.

## COSA

Make the instantiation STC an instance of the mechanism the paper defines: catalog as data, graded verdicts and
checkability, a binding that maps only into the metamodel, services that read the metamodel only through the binding,
and a test of metamodel independence on two differently shaped metamodels.

## DOVE

Code (create or modify):

- `frontend/src/model/ontological/ontoCatalog.ts` (new; check the name is free with a global search first)
- `frontend/src/model/ontological/bindingCodec.ts`, `bindingCheck.ts`, `bindingDetect.ts`, `bindingReader.ts`
- `frontend/src/components/editor-v2/onto/OntoBindingModal.tsx` (role lists and labels from the catalog; the status
  pill shows the checkability; no layout change)
- `frontend/src/components/editor-v2/hooks/instantiate.ts` (`propertyDefaults`, `valueKindFor`, the default feature
  type: read roles and service parameters instead of names)
- `frontend/src/components/editor-v2/problems/instantiationToProblems.ts` (`valueFits` reads the service parameters)
- Tests beside each of them, in the existing `__tests__` folders, and one new test file for decision 9.

Docs: `docs/decisions.md` (R-OI rows), `docs/claude-code-log.md` (entry), this prompt's `Status:` line.

Out of scope, do not touch: `frontend/src/model/simulation/` except importing from `bindingCompat.ts` (if its logic
cannot be imported as is, stop and report: do not edit it); `classRail.ts`; everything under `dcn/`; the critical zone
of `CLAUDE.md`; VersionFixer; probes.

## COME

Step 1, catalog. Write `ontoCatalog.ts` with the descriptors of Q1 of the report (roles, sorts, contexts, targets,
cardinality), the derived class roles (instance, classifier, feature and slot classes as owners and types of bound
references), the dependencies and exclusion, the three new optional roles of decision 5, and the four shapes of
decision 3. Point codec, checker, detector and dialog to it without changing their exported names or behaviour.
Gates: typecheck, the ontological tests. Commit.

Step 2, verdicts. Give every defect of `checkBindings` a grade, keeping the existing fields and the meaning of `ok`
(additive change to the exported types only). Owner rule as in the paper: `ok` when the context class is a kind of
the owner, `warn` when they share a concrete descendant, `incompatible` otherwise; this replaces the two equality
checks (`slotContainer`, `definingFeature`) and covers the owners left unchecked today (`featureContainer`,
`abstractFlag`, `featureType`, `defaultValue`, `valueHolder`, the three new roles). Reference type for
`generalization.general` and `definingFeature`; data type for `abstractFlag` (boolean), `potency` and
`featurePotency` (integer), the three new roles; containment where a role expects a composition (`slotContainer`, if
the catalog says so). Add `checkability` over the graded defects and the shape closures. The UML `object` record is
expected to earn `warn` on `featureContainer` (report Q3, last paragraph): assert it in a test and say in the log
whether it happened. The dialog's pill shows the checkability. Gates: typecheck, ontological tests, the service tests
listed in report Q8. Commit.

Step 3, the binding maps only into the metamodel. Move `valueKinds` and the default feature type into service
parameters stored in the metamodel's bag under a new key (check the name is free); decoding an old bag that carries
`valueKinds` inside a record still works and is written back in the new place on the next confirm, with no
VersionFixer step. `propertyDefaults` reads the three new roles; when they are unbound it sets nothing. Detect fills
roles and parameters for UML so that a UML project behaves as before: prove it with the existing instantiation tests
unchanged. Gates as in step 2. Commit.

Step 4, independence. One new test: a metamodel whose names and structure differ from UML (for example types reached
through a different reference, features held by a different class, no `lower`/`upper`/`visibility`), bound to the
catalog, and a renaming of a UML model into it; assert that `creationOptions`, `synthesisPlan` and
`instantiationToProblems` give the same results up to the renaming. If a service still reads a name of the metamodel,
the test must fail first: report the failing case in the log, then fix it if it lies inside DOVE, otherwise leave a
ticket in the log entry. Gates as in step 2. Commit.

Step 5, decisions and close. Write the R-OI rows, run the docs gate, write the log entry, flip `Status:` to
`eseguito <date> · onto-stc-graded · <sha>`, commit.

Stop and ask (outcome `question`) only if: a change outside DOVE is needed; an exported interface must change in a way
that breaks callers outside DOVE; the instantiation tests cannot be kept green without changing UML behaviour.
Otherwise decide as recommended, record the decision in the log entry as `unattended`, and go on.

Do not merge and do not push.

## Closing

Final message: what each step did, test counts before and after, the warn on `featureContainer` (yes or no), the
places of report §6.3 that remain (DCN, by decision 8), and `Outcome: done` (or `hard-stop` / `question` /
`blocked`).
