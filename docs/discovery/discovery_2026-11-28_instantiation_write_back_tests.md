# Discovery 2026-11-28 — the write-back of the instantiation STC, read back on two metamodels

- Prompt-ID: P-2026-11-28-1652 (chat C-2026-11-27-1925), prompt file on the trunk, not edited from here
- Tree: `/Users/alfonso/jjodel-w-ostc`, branch `onto-stc-graded`, HEAD `0ac6a68b2` at start
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference: who uses it downstream rereads the files.

## 1. Objective

The paper's law for editing services: reading the model after an edit gives what the edit asked for. The test
`metamodelIndependence.test.ts` (commit `9073398c8`) compares the *plans* of the services on the two metamodels and
does not apply them. This lane applies the plans of `synthesisPlan` and `linkPlan` on both fixtures and reads the
result back through the services, and adds three smaller tests (a feature outside the reduct, a permutation of the
ids, an edit both sides refuse). Tests only.

Hypotheses under test:

- H1. A plan applied field by field reads back, through the services, as an instance with no finding, no slot to
  add and no ghost, on both metamodels, and the two post-states correspond under the bindings' renaming. (§4.1)
- H2. The same for a link of `Holdings`. (§4.2)
- H3. The services' outputs do not move when something no role reads changes. (§4.3)
- H4. The services' outputs commute with a bijection of the M1 ids that does not follow the names. (§4.4)
- H5. Both bindings refuse the same edit with the same error. (§4.5)

## 2. Files read

- `frontend/src/components/editor-v2/hooks/__tests__/metamodelIndependence.test.ts` (whole, 407 lines at `0ac6a68b2`)
- `frontend/src/components/editor-v2/hooks/instantiate.ts`, lines 64-183, 540-911, 1193-1494 (windows, read)
- `frontend/src/components/editor-v2/hooks/createAdapter.ts`, lines 480-574 (window, read)
- `frontend/src/components/editor-v2/problems/instantiationToProblems.ts` (whole, 195 lines)
- `frontend/src/model/ontological/bindingReader.ts`, lines 44-187 and 300-321 (windows, read)
- `frontend/src/components/editor-v2/hooks/__tests__/linkInstance.test.ts`, lines 40-187 (the link fixture, read)
- `frontend/src/components/editor-v2/viewpoint/ir/IRNodeContent.tsx`, the `instanceRows` call sites only (grep)

## 3. How a plan becomes writes (read)

There is no pure function from a `SynthesisPlan` to a list of writes. The chain is async and goes through the store:

- `instantiate` / `instantiateLink` (`instantiate.ts:1226`, `:1236`) queue `instantiateNow` (`:1243`), which loads
  the joiner by dynamic `import()` in `writeModules` (`:1193-1207`: «`import('../../../joiner')`»), plans with
  `synthesisPlan` or `linkPlan` (`:1248`), and calls `synthesize` (`:1458`).
- `synthesize` creates the instance with `createInstance(plan.modelId, plan.instanceMetaclass, container?.ownerId ??
  null, container?.childKey ?? null, plan.instanceSeed)` (`:1470`), waits for the slot container's DValue to appear
  (`:1485`), then `createSlots` (`:1415`): per planned slot «`createInstance(plan.modelId, plan.slotMetaclass,
  instance, plan.slotKey, slotPlan.seed)`» (`:1423`), waits for it to be listed (`:1434`), then «`createInstance(
  plan.modelId, slotPlan.value.metaclass, slotId, plan.valueKey, slotPlan.value.seed)`» (`:1441`).
- `createInstance` (`createAdapter.ts:491`) resolves the metaclass, routes the seed («`if (key === 'name') json.name =
  value; else json['$' + key] = value;`», `:512-513`), and writes through the L proxy: «`created = slot.addObject(json,
  classId, true);`» (`:532`) or «`lModel.addObject(json, classId, true)`» (`:536`). It imports `LPointerTargetable,
  store, U` from `../../../joiner` (`createAdapter.ts:76`).
- A link is placed in the container `linkContainer` gives (`instantiate.ts:1451-1455`, `classElementPlan` of R-OI-22),
  the model root when there is none.

Why a pure test cannot call it: `createInstance` writes through `addObject` on the L proxies of the live store, and
the joiner barrel does not import under vitest (`instantiate.ts` module comment, line 8: «imports nothing from the
joiner, whose barrel reaches monaco and fails at import under vitest»). `linkInstance.test.ts` mocks those modules
(`vi.hoisted`, line 189) and so tests the calls, not the records they produce.

So the tests apply the plan with a helper of their own, `applyPlan` in the test file, which follows the plan field by
field: one object of `instanceMetaclass` seeded with `instanceSeed` (the `name` key written as `DObject.name` and the
identity slot, as `createInstance` does), one object of `slotMetaclass` per planned slot, held through `slotKey` and
seeded with its `seed`, one object of `value.metaclass` with `value.seed`, held through `valueKey`. Only the seeded
keys are written. The link goes to the model root. The helper is the test's, not the editor's; what it checks is the
plan plus the services' reading, not `addObject`.

## 4. The five tests

All in `metamodelIndependence.test.ts`, describe block «the write-back read back on two metamodels» (line 536), on
both dialects (`u` UML, `a` the concept metamodel), with the defaults of the plan test (`p_Publication_year` = 2026,
`p_Book_genre` = fiction). The existing twelve tests and helpers are unchanged; the import lines gained names. New
helpers: `writer` (:419), `applyPlan` (:448), `readBack` (:478), `renameOf` (:497), `madeRecords` (:504), `ends` (:523).
Seven new tests, all green on their first run (measured). No `it.fails`, no `it.skip`: no service was found wrong.

### 4.1 Slot synthesis, read back (:537) — H1 holds

Applies `synthesisPlan(Book)` on each side, then asserts, through the services: `detectInstantiationProblems` gives
`[]` before and after; `syncSlotsPlan` for the new instance has `slots: []`; `instanceRows(get, id, null)` gives
`{ ghosts: [], orphans: {}, hidden: [] }`; the instance reads (through `ontoReadView`, the reader `instanceRows` and the
detector use) as classifier `Book`, name `book1`, slots `isbn []`, `genre [fiction]`, `title []`, `year [2026]`, in
that order. The panel draws the slot rows from the slot container's children plus `instanceRows`' marks
(`IRNodeContent.tsx:402`, `:848`, `:852`), so the two together are its listing. The post-states: 7 new objects on each
side (instance, 4 slots, 2 values), equal record by record after the UML M2 ids go through the bindings' renaming
(`induced` plus the identity attribute) and the fresh ids through `u#n ↦ a#n`. Measured: pass.

### 4.2 Link creation, read back (:556) — H2 holds

The fixture's `Holdings` has no ends; the test adds two (`library : Library`, `holdings : Publication`) through the
link record's feature container on each side, inside the test only. `linkOptions(dune, cityLib)` gives `Holdings` with
ends `[cityLib, dune]` (the memberEnds order, the drag reversed). The two `linkPlan`s are equal up to the renaming
(`rn.plan`). After application: `recordFor` picks `link`; `slotDiff` is empty; `syncSlotsPlan` adds nothing; the link
reads as classifier `Holdings`, name `holdings1`, slots `library [cityLib]`, `holdings [dune]`; 5 new objects per side,
equal under renaming and bijection. `detectInstantiationProblems` gives `[]` and `instanceRows` gives `null`, but both
vacuously: a link is judged by no object-record rule (D4, `instantiationToProblems.ts:141`) and draws no rows
(`instantiate.ts:842`). Measured: pass.

### 4.3 A feature outside the reduct (:638, two scenarios) — H3 holds

On one side at a time (each side in turn): M2 attributes no role names (UML `lower`, `upper` on MultiplicityElement,
`visibility` on NamedElement, `note` on InstanceSpecification; the other metamodel the same names on `Attribute`,
`Named`, `Individual`), their values on every M1 object they apply to, and a metaclass `Comment` with one root object.
Step 0 writes them, step 1 changes every value. `creationOptions`, `synthesisPlan` of the five classifiers and
`detectInstantiationProblems` are equal to before after each step, on a clean library and on one with four findings
(`missing`, `orphan`, `duplicate`, `value-type`, asserted). Measured: pass.

### 4.4 Identities (:697, two scenarios) — H4 holds

The library is rebuilt with the M1 ids of `Book`↔`Magazine`, `dune`↔`mag1`, `p_Book_isbn`↔`p_Magazine_issue`,
`dune_title`↔`mag1_issue` swapped (ids, fathers, the model's roots and reference values; names and attribute values
stay, so the record `Magazine` is named Book). The three services' outputs equal the old ones with every id carried
through the swap (option ids, plan classifier, seeds except `name`, slot features, finding keys, instances, anchors,
related), and differ from the old ones unmapped. M2 ids are not permuted: the renaming of §4.1-4.3 covers M2. Measured:
pass, on each side.

### 4.5 An edit the write-back refuses (:717) — H5 holds

The `{ error }` cases (read): `synthesisPlan` «the classifier is in no model» (`instantiate.ts:647`), «the type
reference does not resolve» (`:651`), «`${instanceMetaclass}` is abstract» (`:652`, its text carries the metaclass name,
so the two sides differ by the renaming), «the slot roles do not resolve» (`:663`); `linkPlan` propagates those
(`:705`) and adds «a link needs two ends and a value holder» (`:706`) and «the record has no instance value kind»
(`:711`). The editor writes nothing on any of them (`instantiateNow`, `:1249-1252`). Asserted on both sides, identical:
`linkPlan(Holdings)` with no end and with one end gives «a link needs two ends and a value holder»;
`synthesisPlan('nowhere')` gives «the classifier is in no model». Measured: pass.

### 4.6 Positive controls (measured, test file edited and restored)

- `applyPlan` writing no value object: 4.1 and 4.2 fail (2 failed, 17 passed).
- 4.3 with `outsideReduct(d, 0)` replaced by a default on `p_Book_isbn`, a field the `defaultValue` role reads: both
  4.3 tests fail (2 failed, 17 passed).

No service mutation was benched: the scope is `__tests__` only.

## 5. Gates (measured at `0ac6a68b2` plus this diff)

- `npm run typecheck`: exit 0, 0 `error TS`.
- `metamodelIndependence.test.ts`: 19 passed (12 before, 7 new).
- The five files that import the services (`instantiate`, `classElement`, `linkInstance`, `metamodelIndependence`,
  `instantiationToProblems`): 157 passed now (68 + 31 + 21 + 19 + 18); 150 with the HEAD version of
  `metamodelIndependence.test.ts` put back in place (measured). The four others unchanged.
- `src/model/ontological`: 6 files, 159 passed, as before.

## 6. Open questions

1. The prompt gives 157 for the five service files at the head; the five files that import the services give 150 at
   the head and 157 with this lane. Which five files did the 157 of P-2026-11-28-1200 count?
2. `instanceName` (`instantiate.ts:538-544`) reads the names of every model object, so the name seed of a plan depends
   on an object no role reaches (a root object named `book1` would turn the seed into `book2`; read, not tested): should
   the paper count the identity name as part of the reduct, as the platform convention of §3.12?
3. A link's read-back has no detector of its own (D4): should a link finding (an end of the wrong type) exist before the
   paper claims «no finding» for links?
