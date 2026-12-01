# Discovery: the literal class and its payload as derived roles of the instantiation STC, and the checker against the paper

- Prompt-ID: P-2026-11-28-2340 (chat C-2026-11-27-1925), prompt file on the trunk:
  `docs/prompts/` entry of P-2026-11-28-2340 (commit `bc319d431` on `alfonso-frontend-jjtl`, not read from this tree)
- Session id: not shown to this agent
- Tree: `/Users/alfonso/jjodel-w-ostc`, branch `onto-stc-graded`, HEAD `6430defc3`
- Executor model: Claude Opus 5.5 (`claude-opus-5-5`)
- Lane: discovery, read-only. No code changed. A throwaway probe ran from `/private/tmp/p2340/` (outside the repo,
  not committed); two temporary detached worktrees were created for the counts of §6 and removed.

This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream rereads the
real files.

## 0. Objective and hypotheses

Measure the distance between the instantiation STC in the code and three claims of the STC paper (revision 9): the
payload of a literal as two derived roles (A), the verdict rules of Definition 6 (B), the state of the branch for the
merge (C); settle the open count of the earlier report (§6).

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | Each kind's `field` is judged against the class of its own kind (owner rule), not the union | holds (measured) |
| H2 | A kind whose `field` is not a feature of its `create` is reported to the user | partly: in the binding dialog only, through the `object` record; not in the Problems panel, not by any test of the services |
| H3 | A literal class carries exactly one payload field, the one a write sets | true in effect on both fixtures and on Detect's table; not named and not checked |
| H4 | The instantiation checker follows Definition 6 on owner, reference type, subclass | partly: owner yes (one corner reads two ways), reference type stricter on the mixin case, subclass not applied at all |
| H5 | The merge of `onto-stc-graded` into `alfonso-frontend-jjtl` is clean | holds (measured, `git merge-tree`) |

## 1. Files read

- `frontend/src/model/ontological/ontoCatalog.ts` (whole, 244 lines)
- `frontend/src/model/ontological/bindingCheck.ts` (whole, 289 lines)
- `frontend/src/model/ontological/bindingCodec.ts` (lines 20-292)
- `frontend/src/model/ontological/bindingDetect.ts` (lines 99-108, 150-170, 195-335)
- `frontend/src/model/simulation/bindingCompat.ts` (lines 121-320)
- `frontend/src/components/editor-v2/hooks/instantiate.ts` (lines 133-134, 595-719, 870-895)
- `frontend/src/components/editor-v2/hooks/createAdapter.ts` (lines 496-530)
- `frontend/src/components/editor-v2/problems/instantiationToProblems.ts` (lines 60-99, grep of 13-30, 185-187)
- `frontend/src/components/editor-v2/onto/OntoBindingModal.tsx` (lines 55-72, grep of 120-129)
- `frontend/src/components/editor-v2/sim/simSnapshot.ts` (lines 150-200)
- `frontend/src/model/simulation/dcn/dcnCompile.ts` (lines 220-232), `dcn/dcnHandles.ts` (lines 128-138)
- `frontend/src/components/editor-v2/hooks/__tests__/metamodelIndependence.test.ts` (lines 80-104, grep of kinds and
  `checkBindings`)
- `frontend/src/model/ontological/__tests__/bindingCheck.test.ts` (lines 370-469, list of `it(` names)
- `frontend/src/model/simulation/__tests__/bindingCompat.test.ts` (grep of the mixin cases)
- `docs/decisions.md` R-OI-32 to R-OI-41 (lines 6856-6935)
- `docs/discovery/discovery_2026-11-28_instantiation_write_back_tests.md` §5-§6
- `docs/ratifiche/claude_2026-11-27_memo_stc_paper_evaluation_requests.md` as on the trunk (`git show
  alfonso-frontend-jjtl:...`), the addendum «(night)», request 5. The copy in this tree has no request 5.

## 2. Point 1: the kinds today

**Declared.** `bindingCodec.ts:44-52`, verbatim: `export interface OntoValueKind { /** \`primitive:<TypeName>\`, or
\`instance\`. */ when: string; /** M2 class id of the literal (or value) metaclass. */ create: string; /** M2 feature id
(attribute or reference) of that metaclass that holds the value. */ field: string; ...}`. The catalog entry is
`ontoCatalog.ts:127-134`, group `parameters`, parts `create` (sorts `['class']`, target `literal`) and `field` (sorts
`['reference', 'attribute']`, context `literal`, target `value`).

**Stored.** In `ontoParameters.valueKinds` beside the binding (R-OI-36, `bindingCodec.ts:237-243`), or, on a bag written
before, in a record (`bindingCodec.ts:77`). Decoding checks only the shape: `decodeValueKinds`, `bindingCodec.ts:137`,
`if (!isId(k.when) || !isId(k.create) || !isId(k.field)) return void errors.push(...)`. No reference to the metamodel.

**Proposed.** `bindingDetect.ts:99-104`, the fixed table `['primitive:Boolean', 'LiteralBoolean', 'value']`,
`['primitive:String', 'LiteralString', 'value']`, `['primitive:Integer', 'LiteralInteger', 'value']`, `['instance',
'InstanceValue', 'instance']`, found by name in `detectOntoBindings` (`:212-218`) and copied to the parameters (`:230`).

**Edited.** In `OntoBindingModal`, one row pair per stored kind, `rolePaths` (`bindingDetect.ts:167`):
`(b.valueKinds ?? []).forEach((_, i) => paths.push(\`valueKinds.${i}.create\`, \`valueKinds.${i}.field\`))`. The `when` is
the row label only (`OntoBindingModal.tsx:69-71`); the dialog edits a kind's `create` and `field`, but does not add or remove a kind, nor edit its `when`. The `object`
record carries the parameters' kinds in the dialog (`editorRecords`, `bindingDetect.ts:306`: `if (params?.valueKinds)
out.valueKinds = params.valueKinds;`); Confirm writes them back to the parameters (`writeAfterConfirm`, `:320-330`).

**Readers.** `valueKindsOf` (`instantiate.ts:133-134`): `params?.valueKinds ?? record.valueKinds ?? fallback?.valueKinds
?? []`. Then:

| Reader | How it picks a kind | Field not a feature of `create` | Two kinds, same `when` | No kind applies |
|---|---|---|---|---|
| `valueKindFor`, `instantiate.ts:603-613` (plans of a default and of a ghost row) | `kinds.find(k => k.when === \`primitive:${typeName}\`)`, else the `instance` kind | the write is by **name**: `valueOfText` `:631-632` `get(kind.create)?.name`, `get(kind.field)?.name`, seed `{ [field]: value }`; `createAdapter.ts:513` routes it as `json['$' + key]`. A field of another class lands on the feature of `create` with that name, if any (read, not measured on the store) | the first wins (`find`) | `null`: no value object (`valueOfText` `:630`) |
| `valueOfTypedText`, `instantiate.ts:879` | the `primitive:String` kind | as above | first wins | `null`; `materializePlan` gives the error «no value kind holds the text» (`:888`) |
| `linkPlan`, `instantiate.ts:708` | the `instance` kind of the parameters, else the link record's, else the object record's | as above | first wins | `{ error: 'the record has no instance value kind' }` (`:711`) |
| `valueFits`, `instantiationToProblems.ts:75-87` (the value-type problem) | `kinds.some(k => k.create === meta)`, then the `primitive:` kind of the type name, else `instance` | reads `view.referenceTargets(valueId, instanceKind.field)` by id | first wins | `return true`: not judged (`:77`, `:81`) |
| `newHolder` and the overwrite, `simSnapshot.ts:157-199` | write by `when` (`:157`, `:160`); read back by `roles.valueKinds.find(k => k.create === held.classId)` (`:192`) | written by id `primitive.field` | first wins on write; on read the first kind of that **class** | `if (holder === null) continue;` (`:183`), silent; `reason: 'holder-kind'` unwritten when a held value has no kind (`:193`) |
| DCN `dcnCompile.ts:226`, `dcnHandles.ts:133` | `(binding.valueKinds ?? []).find(k => view.conformsTo(meta, k.create))` on the **record** (ticket «three DCN readers still take valueKinds from the binding record») | read by id | first by conformance: a kind whose class is a superclass of another's captures its values | `undefined` / skipped |

**Reported to the user today.** Only by `checkBindings`, whose one caller outside tests is the dialog
(`OntoBindingModal.tsx:129`: `const verdict = checkBindings([...records, ...foreign], sketch);`, grep over `src` for
`checkBindings(`, positive control: the definition at `bindingCheck.ts:279` came back in the same search). The kinds are
judged there through the `object` record that carries the parameters' kinds. Two kinds with the same `when`, and a value
for which no kind applies, are reported nowhere. `detectInstantiationProblems` does not run the binding check.

## 3. Point 2: the derived class roles today

`ONTO_CLASS_ROLES`, `ontoCatalog.ts:178-185`: `instance` (owner of `typeReference`), `classifier` (type of
`typeReference`), `feature` (type of `featureContainer`), `slot` (type of `slotContainer`), `generalizationLink` (type
of `generalization.via`), `literal: { from: 'valueKinds.create', end: 'class', label: 'literal class' }`.

Resolved by `classRolesOf`, `bindingCheck.ts:108-119`, which skips `literal`: `if (end === 'class') continue;` (`:111`).
The literal class is resolved per kind in `judge`: `const owner = rule.context === 'literal' ? literal : ...` (`:150`),
with `literal` the kind's own `create` (`:193`). So `literal` resolves to **several** classes, one per kind, never to a
single class or a union.

**No verdict of their own.** A derived class role is used only as the context or target of a feature rule. A bound class
(only `valueKinds.create` binds one) gets the sort check and nothing else: `if (sort === 'class') return;` (`:147`). Not
judged: that `create` is concrete, that it is a kind of the value holder's type. The abstract instance class is refused
by the service, not by the checker (`synthesisPlan`, `instantiate.ts:652`).

Measured with the probe (sketch: `Slot.vals : VS`, `VS` abstract, `LitS`, `LitI` subclasses of it):

| Kinds | `gradeBinding` findings |
|---|---|
| `{String, LitS, LitS.value}` | none |
| `{String, LitS, LitI.value}` (field of another literal class) | `valueKinds:incompatible` |
| `{String, VS, LitS.value}` (abstract `create`) | `valueKinds:warn` (owner rule: `LitS` is a subclass of `VS`); nothing on the abstractness |
| `{String, Prop, LitS.value}` (`create` outside the value holder's type) | `valueKinds:incompatible`, from the owner rule on the field, not from `Prop` |
| `{String, LitS.value, LitS.value}` (`create` an attribute) | `valueKinds:incompatible` (sort) |
| two kinds `primitive:String`, to `LitS` and to `LitI` | none |
| no kinds on the record | 0 findings |

## 4. Point 3: the distance on A

| Consequence of the paper | State in the code |
|---|---|
| 1. A creation names its kind, the table gives the class, that class carries exactly one `literalValue` field, the one a write sets | **True in effect, not named.** The kind gives class and field (`valueOfText`, `instantiate.ts:631-640`). Nothing forbids two kinds with one `create` and two fields, nor two kinds with one `when` (probe: none). The read-back by class (`simSnapshot.ts:192`) and by conformance (`dcnCompile.ts:226`) is unambiguous only when each class has one kind. The write is by the field's **name**, so the field written is «the feature of `create` named like `field`». |
| 2. Each field is judged against the class of its own kind | **True** (`bindingCheck.ts:193`, probe row 2), named in a comment (`:107`, «the literal class is per value kind»). Only where a record carries the kinds: in the dialog. `metamodelIndependence.test.ts:353` checks records without kinds (`:98-101`), so the kinds of both fixtures are never judged by a test. No test in `bindingCheck.test.ts` covers a field of another class (the one kind test, `:107-110`, swaps `create` and `field`). |
| 3. A kind whose field is not a feature of its class is a defect of the parameter that the checker reports | **True in the dialog, false elsewhere.** Reported as a row finding on `valueKinds.<i>.field`, graded, making the binding `notCheckable`. Not reported in Problems, nor by `checkBindings` called on the stored bag, because the parameters are not an argument of the checker. |

**Design 1 (recommended): `literalValue` as a derived feature role of the catalog, per-kind checks in the checker.**
- `ontoCatalog.ts`: beside `ONTO_CLASS_ROLES`, a derived feature role `literalValue: { from: 'valueKinds.field', context:
  'literal', sorts: ['reference', 'attribute'], cardinality: 'multi' }`; the `literal` row stays.
- `bindingCheck.ts`: `checkBindings(bindings, sketch, params?)` (an optional third argument, exported names unchanged)
  judges the parameters' kinds once, as now per kind; adds (a) one `literalValue` per literal class: two kinds with one
  `create` and different fields incompatible; (b) one kind per `when`: a duplicate incompatible; (c) the literal class
  concrete, and a kind of the type of `valueHolder` (the subclass rule of §5 with that type as parent).
- `OntoBindingModal.tsx:129`: pass the parameters (or keep injecting them through `editorRecords`; then only (a)-(c)).
- Tests: `bindingCheck.test.ts` (field of another class, two fields one class, duplicate `when`, abstract `create`,
  `create` outside the holder's type, kinds from the parameters only); `metamodelIndependence.test.ts` (the two fixtures'
  kinds judged equal up to renaming); `ontoCatalog.test.ts` (the new derived role).
- Four files plus three test files: over the five-file threshold (Rule 19), so the Phase 2 prompt lists them.
- Leaves the paper able to claim all three consequences as implemented, and `literalValue` as a role of the catalog.
  It cannot claim the read-back readers obey the table: the DCN readers still read the record (open ticket).

**Design 2: a check of the parameter outside the catalog, the paper reworded.**
- `bindingCheck.ts`: `checkParameters(params, sketch)`, the same per-kind checks (a)-(c), no catalog change; the dialog
  calls it beside `checkBindings`. Two files plus a test file.
- The paper rewords `literalValue` as a typed column of the parameter, not a role: it can no longer claim that the payload
  is resolved and judged by the same machinery as the other derived roles, nor count it in the reduct of the catalog.

## 5. Point 4: the distance on B

Rules of the instantiation checker. «Mixin» is two unrelated classes with a common concrete subclass. Probe rows marked
(m) measured at HEAD; the others read.

| Rule | ok | warn | incompatible | Mixin case | Agrees with Def. 6 | Test of the mixin case |
|---|---|---|---|---|---|---|
| owner, `ownerRule` (`bindingCompat.ts:271-281`), used at `bindingCheck.ts:150-158` | owner on the lineage (m) | declared on a proper subclass (m); mixin (m) | otherwise (m) | warn (m) | yes, with one corner: a proper subclass that is abstract with no concrete descendant warns (m), where «share no concrete descendant» would make it incompatible | yes, `bindingCheck.test.ts:420-427` |
| reference type, `referenceTypeRule` (`bindingCompat.ts:291-295`), used at `bindingCheck.ts:165-167` on `generalization.general`, `generalization.direct`, `definingFeature` | type a kind of the target (m) | type wider than the target (m) | otherwise (m) | **incompatible** (m) | no: the paper warns on the mixin | no (`:429-436` covers wider and unrelated only) |
| subclass | — | — | — | — | **not applied**: no role binds a class but `valueKinds.create`, which gets the sort check only (`bindingCheck.ts:147`) | n/a |
| containment, `containmentRule` (`bindingCompat.ts:284-288`), `slotContainer` only | composition | not a composition | never | n/a | not in Def. 6 | n/a |
| data type: abstract flag boolean (`bindingCheck.ts:170`), integers via `attributeTypeRule` (`:171`, `bindingCompat.ts:302-307`) | the type | decimal for an integer | otherwise | n/a | not in Def. 6 | n/a |
| feature-source hops (`bindingCheck.ts:213-218`), owner-like | `ix.isKind(hop.type, nextHop.owner)` | **never** | otherwise, a proper subclass and a mixin included | incompatible (read) | no, binary where the owner rule is graded | no |
| last hop vs defining feature type (`:219-222`), reference-type-like | `isKind` | never | otherwise | incompatible (read) | no, binary | no |
| feature potency needs the feature container's owner to conform to the instance class (`:225-228`) | `isKind` | never | otherwise | incompatible (read) | not in Def. 6 (a structural requirement) | no |
| slot roles all or none (`:196-200`), name once (`:283-287`), `featurePotency` with `featureSources` (`:229-231`) | — | — | structural defects | n/a | not in Def. 6 | n/a |

The simulation checker (memo request 5, trunk): owner the same; reference type the same function; subclass
(`bindingCompat.ts:224-228`) incompatible on the mixin. The instantiation checker **imports** `referenceTypeRule` and
`ownerRule` (`bindingCheck.ts:49`), so answer 1 of request 5 applied to `referenceTypeRule` changes the instantiation
verdicts with it, and no copy diverges. The trunk has not touched `bindingCompat.ts` since the merge base (§6, file
lists).

## 6. Point 5: the branch (measured at 23:35)

- Merge base `7c8e62fe9` (2026-11-28 11:54, the prompt of P-2026-11-28-1200).
- `onto-stc-graded` is **9 ahead**: `1d1caab6f`, `f6c2cdd54`, `bd21803d4`, `e83691b6d`, `9073398c8`, `d488c76aa`,
  `0ac6a68b2`, `1d296760e`, `6430defc3`. **76 behind** `alfonso-frontend-jjtl` (tip `bc319d431`, 23:31).
- Files changed since the base: 20 on the branch (16 under `frontend/`), 65 on the trunk (29 under `frontend/`: IR,
  edge glyphs, JjEL transform, DCN classification space, three probes; none under `model/ontological`, `onto/`,
  `hooks/instantiate.ts` or `simulation/bindingCompat.ts`).
- Files changed on both sides: **one**, `docs/decisions.md` (+86 on the branch, +79 on the trunk).
- `git merge-tree --write-tree --name-only HEAD alfonso-frontend-jjtl`: exit 0, tree `5b3a5d388`, no conflicted file.
  The merge is clean textually; the gates on the merged tree were not run.

## 7. Point 6: the counts (measured)

The five files that import the services (grep over `src` test files for imports of `instantiate` and
`instantiationToProblems`; the five came back, which is its own control): `instantiate`, `classElement`,
`linkInstance`, `metamodelIndependence`, `instantiationToProblems`. Per-file counts, vitest JSON reporter, each commit
in a temporary detached worktree:

| Commit | instantiate | classElement | linkInstance | metamodelIndependence | instantiationToProblems | Total |
|---|---|---|---|---|---|---|
| `7c8e62fe9` (base, before P-1200) | 66 | 24 | 21 | absent | 17 | 128 |
| `0ac6a68b2` (end of P-1200) | 68 | 31 | 21 | 12 | 18 | 150 |
| `6430defc3` (HEAD, after P-1652) | 68 | 31 | 21 | 19 | 18 | 157 |

The P-1200 entry says «the five service files 135 -> 157» (`docs/log-inbox/instance-of.md:514`), and P-1010 measured
«the five service test files 135/135» at `efbf73ff8` (`:501`). Both numbers are 7 above what the importers give at the
same commits (128, 150). `src/components/editor-v2/problems/__tests__/dcnToProblems.test.ts` has 7 tests (measured at
HEAD; the branch has not touched it since the base, file list of §6). So the «five service files» of P-1010 were the four
importers of the base plus `dcnToProblems` (128 + 7 = 135), and P-1200 kept that set and added the new
`metamodelIndependence` (150 + 7 = 157: six files). The 157 of P-1200 and the 157 at HEAD are two different file sets;
the 150 of the P-1652 report is right for the five importers. Inference from the arithmetic, not from a record of the
file list; `dcnToProblems` at the base was not run.

Ontological folder: 122 at the base (5 files), 159 at `0ac6a68b2` and at HEAD (6 files, `ontoCatalog.test.ts` new).

Tests at HEAD, run once: `src/model/ontological` 6 files, **159 passed**; the five service files **157 passed**
(`metamodelIndependence.test.ts` 19). No failure.

## 8. Dependencies and risks

- Request 5 of the memo and this lane meet in `referenceTypeRule`: whichever answer the simulation front gives fixes
  the instantiation verdict on the mixin case too. The subclass rule has no instantiation use until Design 1 (c).
- The DCN readers read kinds from the record (open ticket of P-1200); Design 1 does not fix them, and a stored bag with
  kinds only in the parameters gives them none.
- The write by name (`instantiate.ts:631-640`) means a bad `field` can still write, on a same-named feature of `create`;
  the checker's incompatible finding is the only guard and blocks nothing (R-VAL-4).
- Design 1 is over five files: Rule 19 applies to its Phase 2 prompt.
- The owner corner (abstract proper subclass, no concrete descendant) changes a verdict in both STCs if aligned; it is
  in `ownerRule`, shared code.

## 9. Open questions for Alfonso

1. A: Design 1 (`literalValue` a derived role of the catalog, per-kind checks, parameters passed to the checker) or
   Design 2 (a parameter check, the paper reworded)? Recommended: Design 1.
2. Should two kinds on one `when`, and two fields on one literal class, be incompatible (not warn)? Recommended:
   incompatible, since every reader takes the first silently.
3. Should the literal class be judged as concrete and a kind of the value holder's type (the subclass rule with that
   parent)? Recommended: yes, as Definition 6 grades it.
4. B, reference type: align with Definition 6 (the mixin warns) together with request 5 answer 1, in `bindingCompat.ts`
   once for both STCs? Recommended: yes, one change, the simulation owner's call.
5. B, owner corner: does «share no concrete descendant» override «declared on a proper subclass» (an abstract subclass
   with no concrete descendant becomes incompatible)? Recommended: fix the paper's wording to the code (warn), not the
   code.
6. B, feature-source hops and the last hop: grade them like owner and reference type, or state them in the paper as
   structural rules outside Definition 6? Recommended: state them as structural; they are not catalog roles.
7. C: merge `onto-stc-graded` now (clean, 9 commits, one shared docs file) or after Phase 2 of A? Recommended: merge
   now, so Phase 2 and request 5 start from one trunk.
