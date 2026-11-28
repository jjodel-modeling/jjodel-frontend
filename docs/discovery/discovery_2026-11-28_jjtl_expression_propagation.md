# Discovery: Expression and Action values translated along the JjTL trace (slice b)

- Prompt-ID: P-2026-11-28-2325 (`docs/prompts/claude_2026-11-28_2325_prompt_jjtl_expression_propagation.md`), chat C-2026-11-28-1305
- Session: not exposed to the executor in this session
- Tree: `/Users/alfonso/jjodel-w-esmtrace`, branch `dcn-esm-trace`, HEAD `57a47fa09` (clean at start)
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- Phase 1, read-only. This report is a set of hypotheses with evidence, not a reference: whoever uses it re-reads the
  real files.

Tags: **measured** = run in this phase on HEAD `57a47fa09`; **read** = from a file at that HEAD; **inferred** = derived
from reads, not run. The only run is a throwaway vitest probe,
`frontend/src/jjel/transform/__tests__/_tmp_esmtrace_probe.test.ts`, run once (exit 0), output to
`/tmp/probe2325.txt`, deleted afterwards and never staged. To run it, `frontend/node_modules` was symlinked to
`/Users/alfonso/jjodel-release/frontend/node_modules` (gitignored, `.gitignore:54`; left in place for Phase 2).

## 0. Goal

Locate and size R-DCN-45 in the JjTL executor: an attribute of type `Expression` or `Action` is parsed at bind time,
recorded as a term typed by the target feature, and translated after pass 2 along the map the trace induces, with a
missing or ambiguous image reported as a defect. It has to be general JjTL, not the DCN construction of slice (e).

## Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The executor knows when a target feature has type `Expression`/`Action` (`featureTypeOf`, foundations §2) | **Falsified**: it records a type for references only; attributes are indexed with no type (§3.1) |
| H2 | Every name of a source term is something the trace can map | **Falsified**: only instance names and state-access roots are elements; `self.f` and `V::D` are not (§1) |
| H3 | The image of a source name is always a target element | **Falsified for DCN**: `self.battery` maps to a term (`model.[dji_battery]`); the trace cannot carry it (§5) |
| H4 | `substitute` over `JjelPlace` is enough to translate a term | **Partly**: enough for `self.f` and `x.[a]`. It does not rename a free identifier, rewrite an action target, or fold a navigation (§7, measured) |
| H5 | Printed terms parse back in the target | **Holds** for expressions (7/7) and DCN actions (10/10). Fails 0/10 in the non-DCN action mode until the slot target is rewritten; 2/2 after (§7, measured) |
| H6 | Nothing today relies on Expression values being copied verbatim | **Holds in this repo**, cannot be checked outside it (§9) |

## Files read (full paths)

- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/jjtl/CLAUDE.md`, `/Users/alfonso/jjodel-w-esmtrace/frontend/src/jjtl/SPEC.md` (§9 at 983-1105, §10 at 1107-1116)
- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/jjtl/executor/executor.ts` (windows 612-625, 735-892, 895-987, 2095-2194, 3500-3549, 4020-4080, 4140-4324, 4337-4354; grep for the binding sites)
- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/jjtl/types/ast.ts` (10-50, grep of `extends ASTNode`)
- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/jjtl/parser/parser.ts` (820-911)
- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/jjtl/executor/__tests__/bind-resolved-target.test.ts` (1-60)
- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/jjel/CLAUDE.md`, `.../jjel/transform/substitute.ts` (whole), `.../jjel/transform/index.ts`, `.../jjel/transform/__tests__/helpers.ts` (1-56), `.../__tests__/droneTexts.ts` (whole), grep of `print.ts`, `wp.ts`, `roundtrip.test.ts`
- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/jjel/parser/parser.ts` (grep `dcn`: 145-164, 1256)
- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/model/simulation/guardContext.ts` (1-60, 150-229), `.../netTypes.ts` (48-66, 131-145, 294-307), `.../dcn/dcnCompile.ts` (1-50)
- `/Users/alfonso/jjodel-w-esmtrace/frontend/scripts/probe/sim-verif-bench.ts` (120-194), `.../dcn-drone-fixture.ts` (1-60)
- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/components/project/jjtlSourceValues.ts` (whole), `.../ProjectEditor.tsx` (1483-1494, 2197-2236)
- `/Users/alfonso/jjodel-w-esmtrace/frontend/src/api/data.ts` (680-720), `.../common/U.tsx` (grep `ShortAttribETypes`: 3329-3346)
- `/Users/alfonso/jjodel-w-esmtrace/docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md` (whole), `.../discovery_2026-11-08_jjtl_kernel_gaps.md` (grep only), `/Users/alfonso/jjodel-w-esmtrace/docs/decisions.md` (7655-7659)
- `/Users/alfonso/jjodel-w-esmtrace/docs/log-inbox/dcn.md` (936-1017)

Not read (named so that the gap shows): `frontend/src/jjtl/views/*.tsx` (listing only), `docs/jjtl/JJTL-DEVELOPMENT-PLAN.md`,
the DemoESM export (the foundations report decoded it), and `Brief2SyncRTL.jjtl`, which is not in this repo.

## 1. Where a source term's names point

**measured** `readsOf` over the drone invariants (`droneTexts.ts`), probe output:

```
INV Charging reads=[self.distance, self.speed, self.battery]
INV Empty reads=[self.battery]
INV Safe reads=[self.ownedSensors]
CLASSTEST reads=[self.battery] print=self.in(Mode::Charging) and self.battery > 0
ESM reads=[locked.[marked], model.[coins]]
```

What each kind of name denotes, and whether the trace can map it:

| Name in the term | Denotes in the source | Trace-mappable? | Evidence |
|---|---|---|---|
| `self` | the context element: for an object-owned Expression (an ESM `Transition.guard`), its owner; for a DCN invariant owned by a `DynamicClass`, **each object being classified**, bound by the nucleus (`dcn.selfOf(site)`) | the element yes, but in a class-owned invariant it is not the element that owns the text | read `guardContext.ts:194` «`const self = dcn ? dcn.selfOf(site.transitionId) : snapshot.handleById.get(site.transitionId);`» |
| `self.f` | a slot of `self`, a feature, not an element: σ per instance keyed by the feature name in DCN | **no** (a place; the image is a term) | read `dcnCompile.ts:29-31` «one attribute per feature of `featureClosure` ... keyed by the feature's name, declared per instance»; `substitute.ts:25` `{ kind: 'slot'; feature }` |
| `self.a.b`, `self.a.first(x => ...).b` | navigation through a link (Alert) | **no**: `readsOf` sees only `self.ownedSensors` | measured above (`Safe reads=[self.ownedSensors]`) |
| `x.[a]` (`locked.[marked]`) | the STC state attribute `a` of the instance named `x` | `x` **yes** (an instance by name); `a` is a declaration in the bag, not a model element | measured above; read `sim-verif-bench.ts:168` «`locked.[marked] or unlocked.[marked] or off.[marked]`» |
| `model.[a]` | a global state attribute | no element, kept | read `sim-verif-bench.ts:150` «`metaclass: null`», `:151` «`model.[coins] >= 2`» |
| `self.in(V::D)` | the classification test (R-DCN-7); `V`, `D` are names of M1 objects of the DCN model | `V`, `D` name elements, but the test is not a place, and its target meaning is a marked state | measured: `readsOf` does not list it (CLASSTEST line) |
| free identifier (`coin`, `SensorStatus`) | an instance by name in the pool, or a type/enumeration name | yes when it names a source element | read `guardContext.ts:202` binds `dcn.named` instances by name; `BODIES.injectFailure` «`self.status := SensorStatus.Fault`» |
| lambda/forall/exists variable (`s`) | bound locally | not translated | read `substitute.ts:126, 135, 145` (binders) |
| `event` | the current event (ESM), `null` in DCN | root, kept | read `guardContext.ts:196-201` |

Non-DCN case: an ESM to ESM copy (rename states). The guard `locked.[marked] and model.[coins] >= 2 and event == coin`
names two source elements, `locked` (a state access root) and `coin` (a free identifier), and nothing else that the
trace maps (measured, ESM line).

## 2. How a target term names target elements

**read** The simulator evaluates a guard in a child scope of a frozen snapshot with three roots and the instances by
name: `guardContext.ts:165-168` «The roots sit above the globals ... Features are not flattened into bare names: a
guard reaches them through `self.f` only.» `self` is the **transition's** handle (`:194`), not a machine or an
object. Variables are state attributes: global `model.[v]` (`sim-verif-bench.ts:150-151`), per metaclass or per
instance `x.[a]` (`netTypes.ts:50-65`, «`instance?: string` ... when the declaration is per instance»). Elements are
named by `name` (the snapshot's names; `buildEvalContext` keeps an ambiguity map, `guardContext.ts:31-33`).

So the vocabulary of a translated term is: target element **names** (bare identifiers and roots of `.[a]`), `self`
meaning the owner of the translated slot, `model.[v]`/`x.[a]` for variables, and `event`. An image element with no
name, or whose name is shared in the target model, cannot be written in that vocabulary (inferred).

## 3. What the trace offers

### 3.1 The target feature type (blocking finding)

**read** `executor.ts:938-941`:

```
const attrs: any[] = el.allAttributes || el.attributes || [];
for (const a of attrs) {
    const n = nameOf(a);
    if (n) features.set(n, { name: n, isReference: false });
```

`TargetFeatureInfo.typeName` is documented «Name of the referenced class; references only.» (`executor.ts:615-616`).
So `featureTypeOf` (`:3522-3536`) returns `undefined` for every attribute, `Expression` and `Action` included. The
fix is one field: `typeName: nameOf(a.type)` (and `many` from `upperBound`) for attributes. `TargetFeatureInfo` is a
module-private interface (`:612`, no `export`), so Rule 11 does not apply. The type name on the L proxy is
`'Expression'`/`'Action'`: read `U.tsx:3341-3342` «`Expression = 'Expression', Action = 'Action',`», and
`ProjectEditor.tsx:2205-2207` reads `attrMeta?.type` the same way for enums; that `a.type.name` gives that string on
`allAttributes` is **inferred**, to be measured in Phase 2.

### 3.2 Resolution functions

**read** `resolveRefById` (`executor.ts:4263-4319`): entries `traceEntries(id, EMPTY_ENVIRONMENT)?.filter(e =>
!e.rule.ruleKind)`; zero gives `null` and `reportFallback` (`:4280-4283`); one rule with several targets gives the
first and a fallback report (`:4302-4309`); several rules throw (`:4314-4318`). `traceEntries` (`:4249-4253`) keys by
source name **and** id (registered in pass 1).

What the translation reuses: `traceEntries(name, EMPTY_ENVIRONMENT)` and the same `!e.rule.ruleKind` filter (a called
or lazy target is not what a name means). What it changes, for terms only, in a new function next to these two
(not by editing them): zero entries → error; several entries, same rule or not → error naming the targets; one
entry whose target has no `name`, or a name another target shares → error. `resolveRefById` and `resolveValue` stay as
they are, so reference bindings keep their fail-open behaviour.

A source name that names **no** source element (a metaclass, an enumeration, a builtin) has zero entries too. To tell
it from an element with no image, the post-pass needs the set of source element names; `extractSourceInstances`
(`executor.ts:813`) has them (inferred). A name shared by two source elements is ambiguous before the trace is asked.

### 3.3 Where to hook

**read** All five binding sites go through `resolveBinding` (`executor.ts:2149, 2376, 2718, 2867, 2948`), which
computes `Reach.typeName` from `featureTypeOf` (`:3517`). The post-pass goes after `pass2BindAttributes`, where the
target names are set by `name := ...` bindings, and before `success` is computed, so that a defect fails the run
and returns no target model (`:870-873`, R-FA-14). Recommended position: right after `settleContainment`
(`:852`). Errors go to `this.errors` with the mapping's location: `AttributeMappingAST extends ASTNode` and has
`location.start.line/column` (`types/ast.ts:14-19, 86`).

## 4. Context of the map: how a rule states it

One source invariant gives one term per object (R-DCN-47): `self` and `self.f` map to something different each time.

| | Option | Grammar | SPEC | Cost | Dangling name reported as |
|---|---|---|---|---|---|
| A | **Implicit default**: a binding into a typed feature translates; `self` ↦ `self` when the value is a slot of the matched element (`guard := guard`, `guard := a.guard`), `self.f` ↦ `self.f` when the owner's target class has `f`, element names through the trace | none | §5 (new §5.5), §9.2, §10 rows | small: the bind-time hook and the post-pass | `Rule 'Machine -> Unit' (line L:C), binding 'guard' of m2: 'q9' has no image` |
| B | **Explicit builtin** `translate(expr, { self: o, 'self.battery': 'model.[dji_battery]' })` on top of A: keys are places or names (string or identifier), values a target element (printed by name) or a JjEL text (a term) | none: the RHS is parsed by JjEL (`jjtl/parser.ts:889`), which has object literals (`jjel/parser/parser.ts:751`), and the collector counts braces (`jjtl/parser.ts:822-830`) | as A, plus the builtin in §7 | A + a builtin registered as `resolve` is (`executor.ts:1511`), returning a deferred-term marker like `__jjtlDemand` (`:3502-3505`) | as A, plus the key: `'self.distance' is read and has no entry in the translate map` |
| C | **Rule clause** `translating self -> o, self.battery -> ...` | yes: the six-file checklist (`jjtl/CLAUDE.md:22-31`), `GRAMMAR_RULES`, railroad | §3, §4, §5 | largest | at the clause's location |

**Recommendation: A + B.** A covers every copy where the owner maps to the owner (any pair of metamodels, no syntax);
B is the one way to state a different `self` or a term image, needed by (e) for every (object, viewpoint), with no
grammar change. C adds syntax for what B already says.

Default `self` rule in detail: when the value is not a property of the matched element (a computed text, or another
element's slot), `self` in it is a defect unless `translate` binds it. A copy from another owner would otherwise
translate `self` wrongly and silently (inferred from §1: the executor receives only the string, so it does not know
where the text came from).

## 5. Images that are terms, not elements

- **Today the trace cannot carry them.** `TargetEntry.target` is an object (foundations §1); a term image has no
  object. A rule `Slot -> Variable` would need a `Variable` metaclass in the target, and DemoESM has none:
  variables are bag records (foundations §4, M1; `netTypes.ts:48-66`). And `self.battery` is a feature of `self`, not
  a name of the slot object, so even with such a rule the place-to-slot link would be a fold over the object diagram.
- **So the map needs a second source**: the explicit substitution of option B. Measured that `substitute` already
  does the expression half: `TRANS Charging -> model.[dji_distance] == 0 and model.[dji_speed] == 0 and
  model.[dji_battery] < 100 :: reparse true`.
- **R-DCN-49 folding belongs in (e)**, not (b). Measured: substituting the slot `ownedSensors` leaves the navigation in
  place, `model.[x].first(s => s.classifier.name == "WindSensor").speed <= 8 ...`, so the fold is not a substitution:
  it is a rewrite over the object diagram (the `olFlatten.resolve` precedent, foundations §3) that runs before
  `translate`. (b) only has to refuse what it cannot translate: a term that still holds `self.a.<more>` after the
  map, with `a` unmapped, is a defect "navigation not translated".

## 6. Type checks

What JjTL has: the target feature's type name and upper bound (after §3.1), the parse mode, the source element's
class. It has no JjEL type of a place: the variables are bag records it does not read. Minimal check, in order:

1. **Kind**: `Expression` → `parseExpressionStrict`; `Action` → `parseAction` per element of a list. A text that does
   not parse is a defect (today it is copied).
2. **Multiplicity**: a list into a single-valued `Expression` is a defect; an `Action [0..*]` (DemoESM `effect`) is
   translated element by element, in order.
3. **Totality**: every free element name and every `self`-place has an image (§3.2, §4).
4. **Re-parse of the printed image** in the target mode: expression strict; action in non-DCN mode when the image
   target is a state access, DCN mode only if a `SlotTarget` survives (see §7). Not checked: that a guard is
   Boolean (needs types JjTL does not have; open question 4).

## 7. Write-back

**measured** probe:

```
INV roundtrip 7/7
ACT roundtrip dcn 10/10, plain 0/10
PLAIN-FAIL charge: self.battery := self.battery + 1 :: The target of an action must end in '.[attribute]'
TRANS-ACT model.[dji_battery] := model.[dji_battery] - 1 :: plain reparse true
TRANS-ACT model.[dji_distance] := model.[dji_distance] + model.[dji_speed] :: plain reparse true
ESM subst -> closed.[marked] and model.[coins] >= 2 and event == coin
SLOTTARGET keys=type,object,attribute,location
```

- `printJjel` output parses back strictly (7/7 drone invariants; the 1630 lane measured 2990 expressions, log entry
  `dcn.md:946`). A DCN action's printed form parses in DCN mode only. **read** `jjel/parser/parser.ts:161-164`:
  `options?.dcn === true && path.type === 'MemberAccess'`. A translated action must rewrite its `SlotTarget` into a
  `StateAccess` target to be valid in an ESM. `transform/` has no function for that: `substitute` takes and returns
  expressions, and the action target is not one of its inputs (read `substitute.ts:224`; `index.ts` exports no action
  substitution). Phase 2 needs a small `substituteAction(a, map)` in `jjel/transform/substitute.ts` that rewrites the
  value with `substitute` and the target place by a place-to-place map. Measured above that the hand-built result
  prints and re-parses.
- A free identifier that is not a place is not renamed: `event == coin` stays (`ESM subst` line). Phase 2 needs a
  rename of free identifiers that respects binders, built on the same walker (`substitute.ts:98-167`, private
  today). It is one more export of `transform/`, not a second printer or substitution.
- The value written back is a string, which `writeAttribute` writes as is (`ProjectEditor.tsx:2219-2220`); no write-back
  change. The printer prints string literals with double quotes (measured above, `"WindSensor"`); both parse.

## 8. Fixture

Tests live in `frontend/src/jjtl/executor/__tests__/` (vitest, `vitest.config.ts:16` includes
`src/**/__tests__/**/*.test.ts`), with the `joiner` mock of `bind-resolved-target.test.ts:14-24` and the plain
metamodel shape of `:31-38`, where attributes gain a `type: { name: 'Expression' }`. Suite: `npx vitest run src/jjtl`
(50 test files under `src/jjtl`, counted with `find`).

Proposed fixture (new file `expression-translation.test.ts`):

- Source classes `Machine { name, guard: Expression, effect: Action[0..*] }`, `Part { name }`, `Spare { name }`;
  target `Unit { name, guard: Expression, effect: Action[0..*] }`, `Piece { name }`.
- Rules `Machine m -> Unit { name := name + '_u'  guard := guard  effect := effect }`, `Part -> Piece { name := name + '_p' }`.
- Positive: `m1.guard = 'p1.[level] > 0 and self.[on]'` gives `'p1_p.[level] > 0 and self.[on]'`; `effect =
  ['p1.[level] := p1.[level] - 1']` gives `['p1_p.[level] := p1_p.[level] - 1']`.
- Dangling: `m2.guard = 'q9.[level] > 0'`, `q9` a `Spare` (no rule): run fails, error names `q9`, `m2`, the rule
  and the line of `guard := guard`.
- Ambiguous: a second rule `Part -> Unit`: `p1` has two images, error names both.
- Non-element names kept: `model.[coins]`, `event`, a lambda variable.
- `translate`: one source invariant `'self.battery == 0'` bound for two owners with `{ 'self.battery':
  'model.[d1_battery]' }` and `'model.[d2_battery]'`; an unmapped `self.distance` is a defect.
- Parse defect: `guard = 'a +'` is an error, not a copy.

## 9. Blast radius

- **measured (search)** `command grep -rnE "'Expression'|\"Expression\"|'Action'|\"Action\""` over `src/jjtl`,
  `components/project/ProjectEditor.tsx` and `components/project/*.ts`: one hit, `jjtl/components/GrammarDiagram/types.ts:129`
  (a grammar rule name), which is also the positive control. No `.jjtl` file in the repo (`find . -name "*.jjtl" -not
  -path "*/node_modules/*"`: 0). Together with §3.1 (attributes carry no type), **no JjTL test or code path in this
  repo can observe a change keyed on the `Expression`/`Action` type**: the plain test metamodels give attributes as
  `{ name }` (read in one file, `bind-resolved-target.test.ts:32`). Not every test file was read.
- **inferred** `jjtl/views` (`MappingTraceView.tsx` among them, listing only) shows `BindingTrace.targetValue`: the
  post-pass must update the recorded `targetValue` too, or the trace view shows the source text. A translated binding
  is no longer the identity: `isBindingInvertible` (`executor.ts:2189`) must return false for it.
- **Not measurable here**: user projects whose target metamodel has `Expression`/`Action` attributes (DemoESM `guard`,
  `effect`, `entry`). A copied guard that names an `Event` with no rule becomes an error where it was a silent copy.
  The hardware kernel `Brief2SyncRTL.jjtl` is «read only and not in this repo»
  (`discovery_2026-11-08_jjtl_kernel_gaps.md:9`). R-JTG-8 recommends modelled expressions there, not texts
  (`decisions.md:7655-7657`).
- **Opt-in?** The type is the gate: an `EString` feature keeps today's copy, and only a feature declared
  `Expression`/`Action` translates. R-DCN-45 says «never a silent copy», so no flag is recommended; whether an
  explicit opt-out is wanted is open question 1.

## Recommended design and the slice it implies

1. `executor.ts` `buildTargetClassIndex`: attributes get `typeName` and `many` (private interface, additive).
2. `resolveBinding`: when `reach.typeName` is `Expression`/`Action` and the value is a string (or a list of strings,
   or a `translate` marker), parse it, and on failure record an error at the mapping's location. Otherwise record a
   deferred term `{ owner, feature, index, ast, kind, context (self rule of §4 or the translate map), sourceElement,
   mapping location, traceBinding }`. The source string stays in the slot until the post-pass.
3. Builtin `translate(expr, map)` registered beside `resolve`; it returns a marker that only step 2 accepts. Used
   anywhere else, it is an error, as a demand used as a value is.
4. Post-pass `settleTerms()` after `settleContainment`: for each term, apply the explicit map
   (`substitute`/`substituteAction`), then the default `self` rule, then element names through a new
   `imageOfSourceName` (errors on 0, >1, unnamed or non-unique target name). Refuse a remaining unmapped
   `self`-navigation, print, re-parse in the target mode, write the string into the owner and the trace binding.
5. `jjel/transform/substitute.ts`: export `substituteAction` and `renameFree` (identifier rename respecting binders),
   both on the existing walker; tests beside `substitute.test.ts`.
6. `SPEC.md`: new §5.5 «Expression and Action values», §7 builtin `translate`, §9.2 (the string written is the
   translated print), §10 rows (parse defect, no image, ambiguous image, untranslated navigation).
7. Tests: §8 fixture, plus the transform unit tests. Gates as the prompt says.

Files: `jjtl/executor/executor.ts`, `jjtl/SPEC.md`, `jjel/transform/substitute.ts`, `jjel/transform/index.ts`, two new
test files, plus `docs/log-inbox/dcn.md`: above five, so Rule 19 asks for confirmation in the GO.
`jjel/transform/` is outside the "JjTL only" wording of the plan row (b), so it is named here for the GO.

## Risks

- R1: `a.type.name` on the live `allAttributes` proxies is inferred, not measured; if the type arrives as a pointer,
  `nameOf` needs a fallback (Phase 2 measures it on DemoESM).
- R2: names are the target vocabulary. Images with duplicate names (two `Piece` named `p`) become errors, and models
  whose rules set no `name` cannot carry translated terms.
- R3: an ESM/PEST copy that used to succeed now fails when a guard names an element no rule maps (§9).
- R4: deferred terms of called/lazy rules realized during pass 2 must be registered too; the post-pass runs after all
  of pass 2, so this holds as long as every term goes through `resolveBinding` (five sites, §3.3).
- R5: a free identifier that names both a source element and a builtin or metaclass is read as the element.

## Open questions for Alfonso

1. Default on for every `Expression`/`Action` feature with no opt-out (R-DCN-45 as written), or an explicit
   verbatim escape for legacy copies?
2. A name that denotes no source element (metaclass, enumeration, builtin): keep it as is (recommended), or warn?
3. Default `self` rule: `self` ↦ `self` only when the text is a slot of the matched element, otherwise a defect
   without `translate` (recommended), or always `self` ↦ `self`?
4. Boolean-ness of a translated guard: out of (b) (recommended), or a type check once the variable types are known in (e)?
5. Is `jjel/transform/substitute.ts` (two new exports) in scope of the GO, beside `executor.ts` and `SPEC.md`?
6. `translate` map syntax: keys as place texts (`'self.battery'`) and values as JjEL texts or target elements, as
   proposed?
