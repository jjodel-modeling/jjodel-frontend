# Discovery: the instantiation STC measured against the definitions of the STC paper

- Prompt-ID: P-2026-11-28-1010 (chat C-2026-11-27-1925), front `instance-of`
- Prompt file: `docs/prompts/claude_2026-11-28_1010_prompt_discovery_instantiation_stc.md`
- Session: 4323e71f-29fe-4d2a-b083-afa2396972db, continued after its context ceiling from a verified handoff
- Tree: `/Users/alfonso/jjodel-release`, branch `alfonso-frontend-jjtl`, HEAD `efbf73ff815f3701955f76c0a4ff648aed3dc9dc`
- Executor model: Claude Opus 5.5 (claude-opus-5-5)
- Phase 1, read-only. Nothing in code, tests, fixtures, `docs/decisions.md` or specs was changed.

This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream rereads the
real files. Every `file:line` is on `efbf73ff8`. **read** = read in a file in this phase; **measured** = a run in this
phase.

## 0. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The instantiation STC has a role catalog in the paper's sense (Def. `catalog`) | **Partly.** The roles exist and have sorts, cardinalities and dependencies, but the catalog is not declared anywhere as data: it is spread over a type, a checker, a detector and a modal (§1). Two value shapes (paths, a keyed table) are outside the paper's sorts. |
| H2 | Its binding is a binding in the paper's sense (Def. `binding`) | **Partly.** It is stored outside the metamodel's structure, as the simulation's. It is a *list of named records*, each a partial map, not one partial map; and some values are paths and a table keyed by M1 type names (§2). |
| H3 | Its checker produces the paper's verdicts (Def. `verdict`) and checkability (Def. `checkability`) | **Falsified as the code stands.** One tier only (a defect list), no ok/warn/incompatible grade, no graded outcome for the whole binding outside the modal's pill; of the five rule schemes, two are present in a strict form, three are absent (§3). |
| H4 | Its services see only the structure read through the binding (Prop. `independence`) | **Partly.** The menu, the «Instances of» rail, the level surfaces and the S3a problems read through the binding; six places inspect metamodel or model names (§6.3). Several services *write* the model, which Def. `semantics` does not cover (§6.2). |
| H5 | The two STCs share machinery beyond the name | **Holds for the metamodel view** (`MetamodelSketch`, `sketchOfMetamodel`), **falsified for the logic**: conformance and generalisation walks are duplicated in nine places (§7). |

## 1. Objective

Answer, with evidence, whether the instantiation STC of the instance-of front (R-OI, `frontend/src/model/ontological/`)
is an instance of the definitions of Section 3 of the STC paper (a) as they stand, (b) only after the definitions are
widened, or (c) only after the code is brought closer; compare it point by point with the simulation STC.

## Files read (full paths)

Paper, outside the repository, read whole (209 lines):
`/Users/alfonso/jjodel-research/stc-papers/stc-ecmfa/sections/03-stc.tex`.

Instantiation STC:
`/Users/alfonso/jjodel-release/frontend/src/model/ontological/bindingCodec.ts`, `bindingCheck.ts`, `bindingDetect.ts`,
`bindingReader.ts`, `classRail.ts`, and their tests under `__tests__/` (five files);
`/Users/alfonso/jjodel-release/frontend/src/components/editor-v2/onto/OntoBindingModal.tsx`;
`/Users/alfonso/jjodel-release/frontend/src/components/editors/Info.tsx` (the «Ontological binding…» row, :357-372).

Readers of `ONTO_BINDINGS_KEY` / `model/ontological` (global search, §6.1):
`/Users/alfonso/jjodel-release/frontend/src/components/editor-v2/hooks/instantiate.ts`,
`.../editor-v2/problems/instantiationToProblems.ts`, `.../editor-v2/problems/InstantiationProblemSync.tsx`,
`.../editor-v2/problems/dcnToProblems.ts`, `.../editor-v2/EditorV2.tsx`, `.../editor-v2/panels/PalettePanel.tsx`,
`.../editor-v2/viewpoint/ir/IRNodeContent.tsx`, `.../editors/viewpoint/properties/ViewpointProperties.tsx`,
`.../editor-v2/sim/simBridge.ts`, `.../editor-v2/sim/simSnapshotWrite.ts`,
`/Users/alfonso/jjodel-release/frontend/src/model/simulation/dcn/dcnCompile.ts`, `dcnHandles.ts`, `dcnCoherence.ts`,
`/Users/alfonso/jjodel-release/frontend/src/model/dcn/dcnWellFormedness.ts`.

Simulation STC, for comparison:
`/Users/alfonso/jjodel-release/frontend/src/model/simulation/roleCatalog.ts`, `simProfiles.ts`, `profileBinder.ts`,
`stcChecks.ts`, `profileCodec.ts`, `isKindOf.ts`, and **`bindingCompat.ts`** (not in the prompt's list: the simulation's
five rule schemes live there, not in `stcChecks.ts`, which holds the guard/action rules R1..R7, P3, P4, R-SIM-147);
`/Users/alfonso/jjodel-release/frontend/src/components/editor-v2/sim/metamodelSketch.ts`.

Decisions and fixtures: `/Users/alfonso/jjodel-release/docs/decisions.md` (R-OI-1..31 at :6617-6850, R-DCN-1..22 at
:7894-7985); probes `/Users/alfonso/jjodel-release/frontend/scripts/probe/{uml-class-object-fixture, mlm-clabject-fixture,
dcn-drone-fixture, onto-s2-instantiate, onto-binding-editor}.ts` (grep windows only); `docs/log-inbox/dcn.md:184` (the
ticket). No instance-of spec exists in `docs/spec/`: `ls docs/spec | grep -i -E 'onto|instan'` returned nothing, while the
same directory lists the DCN spec `claude_spec_2026-11-06_dcn_metamodel_simulation.md` cited by R-DCN (positive control
through `ls`).

---

## 2. Answers

### Q1. Catalog

**Where it is declared.** Nowhere as data (read). The role set is the TypeScript interface `OntoBinding`
(`bindingCodec.ts:50-74`) plus the codec's id-role lists (`ID_ROLES`/`LEVEL_ROLES`, `bindingCodec.ts:87-89`); the sorts are
in the checker's `expect` calls (`bindingCheck.ts:75-94`); the editable subset, its paths and sorts are in the detector
(`bindingDetect.ts:58-85` tables, `roleSorts` :130-136, `rolePaths` :139-147); the labels and help in the modal
(`OntoBindingModal.tsx:47-66`). `potency`, `featurePotency` and `featureSources` are not editable in the modal and are
carried as `keptKeys` (`bindingDetect.ts:208-214`). By contrast the simulation catalog is one data table,
`roleCatalog.ts` `DESCRIPTORS` (:79-275), with group, sort, context and cardinality per role.

**Roles** (read; sort as checked by `bindingCheck.ts:75-94`; context and target as implied by the owner checks and by the
UML table `bindingDetect.ts:58-85`):

| Role | Sort | Context (whose instances carry it) | Target / type | Card | Notes |
|---|---|---|---|---|---|
| `name` | record name | — | — | single, required | selects the record; `object`, `link`, DCN records; unique across records (`bindingCheck.ts:191-193`) |
| `typeReference` | reference | instance class = `own(typeReference)` | classifier class = `typ(typeReference)` | single, **required** (`bindingCodec.ts:144`) | UML `InstanceSpecification.classifier` |
| `featureContainer` | reference | classifier, narrowed per record | feature class = `typ(featureContainer)` | single | UML `Class.ownedAttributes` (object), `Association.memberEnds` (link) |
| `generalization` | `{via, general}` (2-hop path of references) or `{direct}` (reference) | classifier | classifier | single (alternative of two shapes) | UML `Classifier.generalizations` → `Generalization.general` |
| `slotContainer` | reference | instance class (owner must **equal** `own(typeReference)`, :104-106) | slot class | single | slot group |
| `definingFeature` | reference | slot class (owner must **equal** `typ(slotContainer)`, :108-110) | feature class (not checked) | single | slot group |
| `valueHolder` | reference or attribute | slot class (not checked) | value | single | slot group |
| `valueKinds` | table of `{when, create, field}`: `when` a string `primitive:<M1 type name>` or `instance`, `create` a class, `field` a reference or attribute | slot value | literal metaclass | multi (list) | slot group; R-OI-7 |
| `abstractFlag` | attribute | classifier (not checked) | boolean (not checked) | single | optional |
| `featureType` | reference | feature class (not checked) | type | single | optional |
| `defaultValue` | attribute | feature class (not checked) | — | single | optional |
| `featureSources` | list of paths, each a list of reference ids | classifier | feature-holding class | multi | R-DCN-10/17; hops type-checked (:124-142) |
| `potency` | attribute | `own(typeReference)` or a super (:144-147) | integer (not checked) | single | R-OI-25 |
| `featurePotency` | attribute | `typ(featureContainer)` or a super (:148-152) | integer (not checked) | single | R-OI-25; needs `featureContainer` |

There is **no `level` role**: the level is derived from the type chain (R-OI-25, R-OI-27, `decisions.md:6787`, :6804).
There are no class roles proper: the instance, classifier, feature and slot classes are the owners and types of bound
references. In the paper's terms they are *derived* roles ("their value is computed from other roles", `03-stc.tex:72-74`),
the same device the simulation uses for its event class.

**Dependencies** (read; all implicit, none declared): the four slot roles are all-or-none (`bindingCheck.ts:57`, :96-100;
R-OI-7, `decisions.md:6656`), a *mutual* dependency, not an acyclic `dep`; `featurePotency` needs `featureContainer`
(:150, :153); `featurePotency` and `featureSources` exclude each other (:156-158, R-OI-25).

**Combination** (read): no `comb` is declared. `featureSources` combines by union into the feature closure
(`bindingReader.ts:186-233`, R-DCN-17); `valueKinds` is a keyed lookup by `when`, and the checker does not judge two
entries with the same `when` (`bindingCheck.ts:91-94` only checks sorts). Multiple records sharing a `typeReference` are
combined by *selection*, not union: `recordFor` picks the most specific by the owner of `featureContainer`
(`bindingReader.ts:94-121`).

### Q2. Binding

Read. Key `ONTO_BINDINGS_KEY = 'ontoBindings'` (`bindingCodec.ts:25`) on the **metamodel's** `_state` bag, value a JSON
string `{"v":1,"bindings":[...]}` (`bindingCodec.ts:5-6`; R-OI-6, `decisions.md:6650-6653`). It is deliberately not a
`sim*` key, because `runSignature` folds `sim*` keys (`bindingCodec.ts:8-9`). Every id is an M2 id, except `valueKinds.when`,
which names an M1 type (`bindingDetect.ts:80-85`: `'primitive:Boolean'`, `'primitive:String'`, `'primitive:Integer'`,
`'instance'`).

- Single values: a bare id string; lists only for `valueKinds`, `featureSources` and each `path`. No list form for a
  single-valued role, and no `comb`.
- Unknown keys are kept at root, record and sub-record level and re-encoded (`bindingCodec.ts:11-19`, :96-100, :164,
  :191). An unknown `v` is refused (:182). Any shape defect makes the whole key unreadable (:169-190): decode judges
  shape only, the checker judges meaning. No VersionFixer migration exists for this key.
- The simulation binding, by contrast, is one flat `sim*` key per role (`roleCatalog.ts:79-275`), a multi role stored as
  a plain id or a JSON array string (`roleValues`/`encodeRoleValues`, :307-333, R-SIM-90), plus `simProfile`, a system
  profile id or a JSON user profile (`profileCodec.ts:1-56`). Both live in the same `_state` bag of the metamodel, so the
  paper's "stored outside the metamodel, never adds stereotypes, annotations or superclasses" (`03-stc.tex:70-72`) holds
  for both in the same sense.

### Q3. Verdicts

Read. `checkBinding` / `checkBindings` (`bindingCheck.ts:60-160`, :188-196) return `{ ok, defects[] }`, a defect being
`{ binding, role, message }` (:35-46). The grain is the **role of a record**, not the bound element. There is no grade:
`'warn'` occurs in the file only in `checkLevels` (:24, :53, :181), which judges M1 objects, not the binding
(`command grep -c warn` = 3, all three in that function; positive control: 28 occurrences of `warn|incompatible` in
`bindingCompat.ts`). Defects block nothing (R-VAL-4, :26); the modal gates Confirm on decode errors only
(`OntoBindingModal.tsx:348`). Every defect is a sort error, a missing element, an owner equality or a conformance
failure: each is "no service can read the role through `e`", i.e. the paper's **incompatible** (`03-stc.tex:85-87`).
No defect corresponds to **warn**.

The checker is called by no service: `grep -rn 'checkBindings?\('` outside tests finds the modal (`OntoBindingModal.tsx:130`)
and two probes (`dcn-drone-fixture.ts:824`, :875; `mlm-clabject-fixture.ts:115`), measured on `efbf73ff8`.

| Paper rule scheme (`03-stc.tex:90-106`) | Instantiation STC | Where | Simulation STC |
|---|---|---|---|
| **Owner** (ok if C ⊑ O; warn if conc(C) ∩ conc(O) ≠ ∅; else incomp) | **Present, strict form, one tier.** Equality, not conformance, for `slotContainer` vs `own(typeReference)` and `definingFeature` vs `typ(slotContainer)`; conformance (ok tier only, no warn tier) for `potency`, `featurePotency`; **unchecked** for `featureContainer` vs `typ(typeReference)`, `abstractFlag`, `featureType`, `defaultValue`, `valueHolder`, `valueKinds.field` | `bindingCheck.ts:102-110`, :144-155 | graded, with the mixin warn (R-SIM-89), `bindingCompat.ts:1-47` |
| **Reference type** | **Present in another form**, for `featureSources` hop to hop and last hop vs `typ(definingFeature)`; **absent** for `generalization.general` vs the classifier class and for `definingFeature` vs the feature class | `bindingCheck.ts:124-142` | present, `bindingCompat.ts` |
| **Containment** | **Absent.** The sketch carries `composition` (`profileBinder.ts:50`) but the checker never reads it: `grep -c composition bindingCheck.ts` = 0, positive control `classRail.ts` = 3 (placement only, `classRail.ts:99-107`) | — | present |
| **Subclass** | **Absent** (no role denotes a specialisation of another role's class) | — | present |
| **Data type** | **Absent.** `abstractFlag`, `defaultValue`, `potency`, `featurePotency` are checked to be attributes only; `SketchAttribute.type` (`profileBinder.ts:42`) is never read by `checkBinding` | `bindingCheck.ts:86-90` | present |
| Sort (implicit in Def. `binding`) | present | `bindingCheck.ts:67-73` | present |
| Disjoint class roles (Def. `checkability`) | **absent**; `object` and `link` records are separated by selection (`recordFor`), not checked disjoint | `bindingReader.ts:94-121` | `overlapVerdict` (R-SIM-16) |

**Graded outcome for the whole binding.** Only in the modal's status pill: unreadable / no binding / *N problems* (kind
`'warn'`) / ok (`OntoBindingModal.tsx:236-239`). That is a UI summary over the defect list, not the paper's checkable /
checkable with warnings / not checkable; the simulation has the latter as `checkability` (`simProfiles.ts:342-353`).

One remark worth the paper's attention (read, not measured on a run). Under the paper's owner rule, the UML `object`
record would earn **warn** for `featureContainer`: its context class is `typ(InstanceSpecification.classifier)` =
`Classifier`, its owner `Class`; `Classifier ⋢ Class`, but `Class` is a concrete kind of both. The instantiation STC
resolves the same partial coverage by a **case split**: a second record (`link`, `Association.memberEnds`,
`bindingDetect.ts:71-77`) and selection by the most specific owner (R-OI-8, `decisions.md:6659-6661`). The records are
the instantiation STC's answer to what the simulation answers with a warn verdict.

### Q4. Profiles, shapes and closure

Measured: none. There is no profile object, no shape, no mode, no parameters, no added requirements in
`frontend/src/model/ontological/`. `grep -n -i -E 'profile|shape'` over the five source files finds only the import path
`../simulation/profileBinder` (`bindingCheck.ts:31`, `bindingDetect.ts:23`, `classRail.ts:17`) and "Decoding judges the
SHAPE only" (`bindingCodec.ts:11`); the same count with `closure` added is 91 on `simProfiles.ts` (positive control).
`closure` in `bindingReader.ts` (17 lines) is the feature and generalisation closure, not a requiredness closure. The only
closure-like facts are:

- `typeReference` is required by the codec (`bindingCodec.ts:144`): a closure item `{typeReference}`;
- the slot roles are all-or-none (`bindingCheck.ts:96-100`): a *conditional* requirement, which a closure item (an
  unconditional "at least one of", `03-stc.tex:141-143`) cannot express;
- `featurePotency` ⟂ `featureSources` (:156-158): an exclusion.

The simulation has `SimProfile` (`simProfiles.ts:42-53`), the closures per shape `CLOSURE` (:68-72: controlFlow, petri,
dcn), system profiles (:35-38) and `validateProfile` (:261).

**Do the definitions still apply with one trivial profile?** Yes as written: one shape, every role `edit`, empty
`params`, `cons`, `added`; `cl(shape) = {{typeReference}}`. But that leaves the slot group and the exclusion outside the
mechanism. They fit the paper's feature-model reading (`03-stc.tex:149-153`) exactly if the three clients are read as
three shapes of one alternative group: *two-level* (UML: type reference, features, slots), *multilevel* (MLM: plus
`potency`, `featurePotency`), *dynamic features* (DCN: plus `featureSources`), with a fourth, *types only*, where the slot
roles are `off`. Then all-or-none is the closure of the slot shapes, and the exclusion is the alternative. This is a
description the paper can give; the code holds no such object.

### Q5. State declarations

Read. The instantiation STC declares no state. The simulation does (`stateAttributes`, sort `declarations`,
`roleCatalog.ts:180-183`). Section 3.6 is optional as written: "STCs admit a table of state declarations"
(`03-stc.tex:164`). The only other place in Section 3 that mentions it is the sort `declarations` in Def. `catalog`
(:40) and its exclusion from bindings in Def. `binding` (:67); neither assumes a catalog has such a role. No change needed.

### Q6. Reading and services

**6.1 The reading** (read). `bindingReader.ts` works over an `OntoReadView` (:48-59: `metaclassOf`, `referenceTargets`,
`attributeValue`, `ownerOf`, `conformsTo`), and produces, on demand: `recordsFor`/`recordFor` (:94-121),
`instantiableClassifiers` (:126-137), `classifierConforms` (:149-160), `linkEnds` (:168-183), `featureClosure`
(:186-233), `typeChain`/`ontoLevel` (:236-249), `clabjectPotency` (:259-267), `featurePotencyOf` (:270-273),
`dueFeatures` (:276-302), `slotDiff` (:305-320). Together these are a structure over a signature with sorts
*classifier, instance, feature, slot, value* and relations *typing, generalisation, features, slots, defining feature,
value, potency, level*: Def. `semantics`'s `read_b`, computed lazily per query rather than materialised. Two store
adapters build the view: `ontoReadView` (`instantiate.ts:76-102`) and `dcnReadView` (`dcnToProblems.ts:81-96`; its comment
:10-11 says no store adapter of `OntoReadView` was exported for it).

**6.2 The services** (read; importers of `model/ontological` found by global search, positive control `bindingCodec.test.ts`
in the same result):

| Service | Entry | Kind |
|---|---|---|
| «New instance of ▸» menu, node «New instance», drop | `instantiate.ts` `creationOptions` :151, drops :288/:341 | read → menu |
| «Instances of» rail | `ontoRailSections` :178 | read → rail |
| class rail, clabject property group | `classRail` :305, :322; `classRail.ts` | **reads the metamodel sketch** → menu |
| slot synthesis, ghost/orphan rows, «Sync slots», materialisation | `synthesisPlan` :582, `syncSlotsPlan` :693, `instanceRows` :773, `materializePlan` :828; writes :1164, :1254, :1281 | read → **edit plan → write** |
| property creation, generalisation slot | `propertyPlan` :399, `generalizationSlot` :435, `createClassElement` :1213 | read → **edit → write** |
| link menu, link creation | `linkOptions` :624, `linkPlan` :641, `instantiateLink` :1174 | read → menu / **write** |
| S3a problems (missing, orphan, duplicate, value kind, type-cycle, potency) | `instantiationToProblems.ts:88-192`, `InstantiationProblemSync.tsx` | read → problems |
| level select, level filter | `ViewpointProperties.tsx:16`, `EditorV2.tsx:82-85`, `PalettePanel.tsx:4-6` | read → UI |
| IR node rendering | `IRNodeContent.tsx:113` | read → view |
| DCN compile, well-formedness, problems, sim bridge, snapshot | `dcnCompile.ts:43` (`featureClosure`, `recordsFor`), `dcnWellFormedness.ts:36`, `dcnToProblems.ts:123-144`, `simBridge.ts:854-857`, `simSnapshotWrite.ts:319-323` | another STC consuming this reading |

Two facts matter for the paper. First, **most services edit the model**: they compute a plan in the catalog's terms and
write it back by resolving bound ids (metaclass by name for `createInstance`, seed keys by feature name: `slotRoles`
`instantiate.ts:662-670`, `synthesisPlan` :586-593). Def. `semantics` (`03-stc.tex:187-194`) has only `S : Str(Σ_K) → D_S`,
a read; it has no write-back through the binding. Second, **the DCN STC consumes the instantiation reading**: R-DCN-8
(`decisions.md:7931-7935`) maps "Instance-of" in the DCN profile onto a metamodel, and the simulation catalog declares no
instance-of role (`roleCatalog.ts:26-28`); `dcnToProblems.ts:130-134` picks the record structurally (owner of
`featureContainer` at or above the static class, preferring one with `featureSources`).

**6.3 Places that inspect the metamodel's or the model's own names** (read; the independence proposition,
`03-stc.tex:197-206`, holds only where none applies):

1. `instantiate.ts:415-428` `propertyDefaults`: UML feature names `'lower'`, `'upper'` (:417), `'visibility'` (:418) and
   value `public`; the M1 object named `'String'` whose metaclass is named `'PrimitiveType'` (:424).
2. `hasFeatureNamed(..., 'name')` seeding instance names (`instantiate.ts:391`, :407, :593). This is Jjodel's identity
   convention (`frontend/src/model/CLAUDE.md` §3.12), a platform name rather than a UML one.
3. `valueKindFor` (`instantiate.ts:540-551`) and `valueFits` (`instantiationToProblems.ts:76`) match a value's M1 type
   **name** against `primitive:<name>`: the key is in the binding, but it names model content, not metamodel elements.
4. `typedDefault` (`instantiate.ts:484-496`) reads Ecore data type names (`EBoolean`, `EInt`, ...): M3 vocabulary, the
   same for every metamodel, so not a violation of independence across metamodels.
5. `classRail.ts:99-107` `containerFor` scans every composition of the sketch, not a bound role; `classRailGroups`
   (:82-96) reads the sketch itself. An M2-side authoring service: the paper's `read_b` is over `Mod(MM)` only.
6. DCN, reading through the instantiation binding: `dcnCompile.ts:178-194` `typeOf` matches M1 type names
   `Boolean`/`Integer`; `dcnToProblems.ts:55-60` `FEATURE_NAMES` (`Property.rangeMin`, `Property.rangeMax`,
   `Enumeration.ownedLiterals`, `Operation.ownedParameters`) and `Association.ownedEnds` (:143), looked up by metamodel
   name (`featuresByName`, :99-120).

Not counted as violations: the record names `object`/`link` hard-coded (`instantiate.ts:62`, :160;
`bindingDetect.ts:27`) are vocabulary of the binding, not of the metamodel; `bindingDetect.ts` is a UML name table by
design, a binding proposer and not a service; the Info row's tooltip mentions UML (`Info.tsx:372`). The name-based writes
of 6.2 go through the binding and break independence only if two bound elements share a name (a risk, §Q10).

### Q7. Shared machinery

Read; the helper list measured by `grep -rn -E 'function (generalizationClosure|generalsOf|specializes|conformsIn|classIsKindOf)\b' src`.

Shared today: the metamodel view `MetamodelSketch`, `SketchClass`, `SketchAttribute`, `SketchReference`
(`profileBinder.ts:28-58`), imported by `bindingCheck.ts:31`, `bindingDetect.ts:23`, `classRail.ts:17` and the modal
(:34); and its builder `sketchOfMetamodel` (`metamodelSketch.ts:22-59`), used by the modal (:111) and `instantiate.ts`
(:312, :390). The sketch is, field for field, the paper's Def. `metamodel` (`03-stc.tex:12-22`): classes with `abstract`
and `supers`, attributes with `owner` and `type`, references with `owner`, `type`, `composition`. Both STCs bind against
the same formal object.

Duplicated: conformance walks in five places (`bindingCheck.ts:112-123` local `conforms`; `classRail.ts:54` `conformsIn`;
`instantiate.ts:89-100` `ontoReadView.conformsTo`; `profileBinder.ts:129-130` `SketchIndex.isKind`; `isKindOf.ts:37`
`classIsKindOf`, used by `dcnReadView`); generalisation closures in seven: `bindingReader.ts:140` `generalsOf` (private)
with `classifierConforms` :149-160, copied as `instantiationToProblems.ts:49` `generalsOf` and :58 `specializes`, and
`generalizationClosure` in **four** files: `dcnCompile.ts:141`, `dcnHandles.ts:107`, `dcnCoherence.ts:118`,
`frontend/src/model/dcn/dcnWellFormedness.ts:106`. The ticket (`docs/log-inbox/dcn.md:184`) names two; the count on
`efbf73ff8` is four. Also `featureNamed` (`instantiate.ts:460-472`) beside `featureOf` (`bindingDetect.ts:150-164`).
Not shared: the verdict logic (`bindingCompat.ts` vs `bindingCheck.ts`), the codecs, any catalog descriptor type.

### Q8. Evidence

Metamodels bound (read): **UML** class/object (`uml-class-object-fixture.ts` builds the metamodel and writes no binding,
`grep -i -E 'onto|binding'` exit 1; the binding is written in-page by `onto-s2-instantiate.ts:332` with the `object` and
`link` records, and proposed through the modal in `onto-binding-editor.ts`); **MLM clabject** (`mlm-clabject-fixture.ts:105-116`:
`Clabject.type`, `Clabject.fields`, with `potency`/`featurePotency`, checked by `checkBindings` at :115; R-OI-31);
**DCN drone** (`dcn-drone-fixture.ts:803-824`: UML `InstanceSpecification.*` plus `featureSources`, checked at :824). All
three are UML-shaped; MLM is the only one whose metaclass names differ. In the unit tests the metaclass names used are
UML ones (`Class`, `Slot`, `Property`, `Classifier`, `InstanceSpecification`, `Association`), `Clabject`/`Field`
(bindingCheck, bindingReader, instantiate, instantiationToProblems tests) and `DynamicClass` (bindingCheck, bindingReader,
dcnToProblems tests). No test binds the same catalog to two metamodels and compares the services' outputs under
renaming.

Runs (measured on `efbf73ff8`, 2026-11-28, vitest 4.1.4):

| Run | Files | Tests | Exit | Log |
|---|---|---|---|---|
| `npx vitest run src/model/ontological` | 5 passed | 122 passed | 0 | `.agent-logs/onto-20261128-105833.log` |
| service tests: `instantiate`, `classElement`, `linkInstance`, `instantiationToProblems`, `dcnToProblems` | 5 passed | 135 passed | 0 | `.agent-logs/onto-services-20261128-105841.log` |

Probes were not run (read-only discovery, no dev server).

### Q9. Fit, definition by definition

| Paper (`03-stc.tex`) | Fit | How / what |
|---|---|---|
| Def. `metamodel` :12-22 | **as written** | `MetamodelSketch` is the tuple; models hold both ontological levels as M1 objects |
| Def. `catalog` :34-52 | **widened** | admit role sorts *path* (a sequence of references: `generalization.via/general`, each `featureSources` entry) and *table* (`valueKinds`, keyed); and let `dep` express a group "all or none" or move it to shapes (Q4) |
| — the catalog as declared data | code | a descriptor table on the model of `roleCatalog.ts DESCRIPTORS`, about 80-120 lines in `model/ontological/`, read by codec, checker, detector and modal; optional for the paper, needed if the paper claims "the catalog is an artefact" |
| Def. `binding` :62-74 | **widened** | a binding is a finite family of partial maps indexed by record names, one per context (or roles qualified by record); the codomain admits paths and a keyed table; `valueKinds.when` names model content, which the definition's codomain `C ∪ A ∪ R ∪ N` excludes |
| Stored outside `MM` :70-72 | **as written** | same `_state` bag as the simulation |
| Def. `verdict` :82-88 | **code** | `bindingCheck.ts`: attach a grade to each defect (all `incomp` today), add the owner rule with the `conc` intersection for the unchecked roles, relax two equalities to conformance; about 80-150 lines plus tests; `bindingCompat.ts` holds the logic to reuse |
| Owner scheme :94-97 | **code** | as above; or **widened**: "the case split into records replaces the warn tier", stated as such |
| Reference type :100-101 | **code** (partial today) | add `generalization.general`, `definingFeature` vs feature class |
| Containment :101-102 | **as written, vacuous**, or code | no role of this catalog expects a composition; `slotContainer` could, one check |
| Subclass :102-104 | **as written, vacuous** | no role denotes a specialisation of another's class |
| Data type :104-106 | **code** | `abstractFlag` boolean, `potency`/`featurePotency` integer, read `SketchAttribute.type`; a few lines |
| Def. `profile` :131-138 | **as written** with one trivial profile; better with the shapes of Q4 described in the paper only | no code needed for the paper; a profile object would be code |
| Def. `required` :140-147 | **as written** with `cl = {{typeReference}}`; the slot group needs shapes | — |
| Feature-model reading :149-159 | **as written** | the exclusion `featurePotency` ⟂ `featureSources` and the slot group read as the alternative and the closures |
| §3.6 state declarations :161-170 | **as written** (optional, absent) | — |
| Def. `checkability` :174-180 | **code** | a `checkability` over the graded defects, the `object`/`link` disjointness as the catalog's disjoint class roles; about 20-40 lines once verdicts are graded |
| Def. `semantics` :187-195 | **widened** | the reading fits (lazy `read_b`); the services do not: add *editing services*, `S : Str(Σ_K) → Edits(Σ_K)`, with a write-back `put_b : Edits(Σ_K) → Edits(M)` determined by the binding; and the class rail reads `MM` |
| Prop. `independence` :197-209 | **widened + code** | the proposition must cover `put_b` (it commutes with renaming if `put_b` resolves by id, not by name); and the six places of §6.3 must leave the services (UML defaults, primitive-by-name, DCN feature names) or become roles |

**Verdict on the three options.**

- **(a) As is: no.** The verdicts, checkability and independence do not hold as stated; a reviewer reading
  `bindingCheck.ts` against Def. `verdict` would find a single tier.
- **(b) Widen the definitions: necessary but not sufficient.** Records, paths, tables and editing services are genuine
  generalisations, each one sentence in the paper; editing services are precisely the "services of a different nature"
  the paper needs from its second catalog.
- **(c) Align the code: necessary for the verdicts and independence only.**

**Recommendation: (b) for the structure, plus a bounded (c) for the judgement.** Widen Def. `catalog`/`binding` for
records, paths and tables and Def. `semantics` for editing services with `put_b`; align `bindingCheck.ts` to graded
verdicts and a checkability (about 150-200 lines plus tests, in one file, reusing `bindingCompat.ts`) and move the UML
defaults of `propertyDefaults` out of the service or behind a role. Reason: what (b) widens is what makes the
instantiation STC a *different kind* of client, which is the paper's point; what (c) fixes is where the instantiation STC
would otherwise visibly fail definitions the paper presents as the mechanism's guarantees.

**Decisions that would be Alfonso's** (also §Open questions): widen or align, per row of the table; whether editing
services enter Def. `semantics`; whether M2-side services (class rail) count as services of the catalog or as authoring
tools outside it; whether `object` and `link` are one catalog with two contexts or two catalogs; whether the
instantiation checker gains graded verdicts and checkability; whether the DCN's name lookups become roles of the DCN
profile; whether the catalog is to be declared as data.

### Q10. Risks

1. **"Two mechanisms sharing a name."** Today the two STCs share the metamodel view and nothing of the judgement: no
   common catalog type, no common verdict function, two codecs of different shape (flat keys vs record list). A reviewer
   who reads both checkers sees two designs. The strongest counter-evidence is structural: both bind against the
   same `MetamodelSketch` = Def. `metamodel`, both store outside the metamodel's structure, and the DCN STC already
   consumes the instantiation reading (R-DCN-8), i.e. one STC's service composes with another's reading.
2. **Single-tier verdicts.** The paper argues the graded owner rule is "where a naive checker goes wrong in both
   directions" (`03-stc.tex:120-124`); the instantiation checker is that naive checker in one direction (equality for
   `slotContainer`/`definingFeature`) and silent in the other (unchecked owners).
3. **Independence breaches in shipped services**: the UML defaults in `propertyDefaults`, the primitive-by-name value
   kinds, the DCN feature names (§6.3). A counter-example is easy to build: bind a metamodel whose properties have no
   `lower`/`upper` and whose primitive type is not named `String`.
4. **Write-back by name.** Writes resolve bound ids to names (`instantiate.ts:586-593`, :662-670); two bound elements
   with one name would make the service's output depend on the metamodel beyond the binding.
5. **Thin cross-metamodel evidence.** The three bound metamodels are UML-shaped; no test runs the same services on two
   metamodels and compares outputs under renaming, which is what Prop. `independence` claims.
6. **The binding names model content** (`valueKinds.when = primitive:<M1 name>`): a definition-level objection, since
   a binding is a map into `MM`.
7. **Duplicated closures** (nine helpers, §Q7): a reviewer looking at the artefact finds the "shared generalisation
   closure" written seven times.

## 3. Open questions for Alfonso

1. Widen the definitions (b), align the code (c), or both as recommended?
2. Do editing services (instantiate, synthesise, sync, materialise) enter Def. `semantics`, with a write-back `put_b`?
3. Is the class rail a service of the catalog (it reads `MM`) or an authoring tool outside the STC?
4. Are `object` and `link` two contexts of one catalog (records) or two catalogs?
5. Should `bindingCheck.ts` gain graded verdicts and a checkability, reusing `bindingCompat.ts`?
6. Do the UML defaults of `propertyDefaults` leave the service, or become roles of the catalog?
7. Does `valueKinds.when` stay keyed by M1 type names, or become a reference to a bound type?
8. Do the DCN's name lookups (`FEATURE_NAMES`, `typeOf`) become roles of the DCN profile?
9. Is the catalog to be declared as data, like `roleCatalog.ts`, before the paper claims it as an artefact?
10. Should the paper present the three clients (UML, MLM, DCN) as three shapes of one catalog?
