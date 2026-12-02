# Discovery: the five minor tickets of the dcn front

- Prompt-ID: P-2026-12-02-0926, prompt `docs/prompts/claude_2026-12-02_0926_prompt_dcn_minor_tickets.md`
- Chat: C-2026-12-01-2232
- Tree: `/Users/alfonso/jjodel-w-dcntix`, branch `dcn-minor-tickets`, HEAD `e47b623d5` (trunk `a02100adb` plus the prompt)
- Executor: Opus 5.5 (claude-opus-5-5)
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it re-reads the real files.

## Hypotheses under test

1. T1 can be fixed in `guardEvaluator.ts` and its test file alone. **Falsified** (F1.3): an existing test outside DOVE pins the old guard message byte for byte.
2. T2 is a comment-only change. **Holds** (F2).
3. T3 can be fixed additively in `executor.ts` with the existing warning channel. **Holds** (F3).
4. T4 can be fixed inside the DCN probes. **Holds** (F4).
5. T5 can reach zero errors on the DCN and oracle probes touching only those probes. **Falsified** (F5.4): one error sits in a non-DCN probe that two DCN fixtures import.

## Files read

- `frontend/src/model/simulation/guardEvaluator.ts` (whole, 114 lines)
- `frontend/src/model/simulation/guardContext.ts` (whole, 229 lines)
- `frontend/src/model/jjelTriState.ts` (lines 25-100, by grep)
- `frontend/src/jjel/evaluator/context.ts` 185-210, 460-500; `frontend/src/jjel/evaluator/evaluator.ts` 720-771; `frontend/src/jjel/types/ast.ts` 68-147
- `frontend/src/model/simulation/dcn/dcnHandles.ts` 200-274 and the f0 diff (`69fe724bc`)
- `frontend/src/model/dcn/__tests__/dcnEnumLiterals.test.ts` 335-374
- `frontend/src/jjtl/executor/executor.ts` 600-640, 960-1050, 2030-2040, 4262-4273, 4360-4520
- `frontend/src/jjtl/executor/__tests__/containment-placement.test.ts` 1-80
- `frontend/scripts/tsconfig.json`, `frontend/tsconfig.json`
- `frontend/scripts/probe/dcn-*.ts` (by grep on the export paths and imports)
- `docs/sessioni/sessione_2026-11-30_dcn_esm_e4.md` 45-64, `docs/sessioni/sessione_2026-12-01_dcn_oracle.md` 55-96
- `docs/discovery/discovery_2026-12-01_dcn_enum_literals.md` (by grep, F7)

## F1. T1, the guard message

F1.1 (read). The guard path builds the message from the warning only, `guardEvaluator.ts:105-109`:
«`? `'${out.warning.identifier}' does not exist; maybe '${out.warning.suggestion}'``» and
«`: `'${out.warning.identifier}' does not exist`,`».

F1.2 (read). The warning carries no host: `jjel/evaluator/context.ts:197-203`, «`kind: 'property-not-found';`»,
«`identifier: string;`», «`suggestion: string | null;`». The evaluator pushes it at `evaluator.ts:759-763` with only
`identifier` and `suggestion`. So the qualified form cannot come from the warning: it has to come from the guard's
AST (`guard.expr`), by finding the `MemberAccess` (`ast.ts:123-127`, «`object: JjelExpression; property: string;`»)
whose `property` is the identifier and whose `object` is an `Identifier`, and from the context's binding of that
identifier (`context.ts:467`, `get(name)`). After f0 an enumeration is bound in the DCN context as a frozen record
literal name to literal name (`dcnHandles.ts:266-267`, «`named[name] = literals;`»); before f0 the same name was the
snapshot's M1 `Object` handle, which carries no literal (f0 commit message).

F1.3 (read, the blocker). `frontend/src/model/dcn/__tests__/dcnEnumLiterals.test.ts:362-363` pins the precondition
path of the very case the ticket is about:
«`expect(pre.label.evaluated.find(e => e.transition === fail)?.outcome)`»
«`.toEqual({ kind: 'defect', reason: 'absent-identifier', detail: "'Flickering' does not exist" });`»
Any message that names `Status.Flickering` and the enumeration `Status` breaks this `toEqual`. The file is outside
DOVE. Search: `command grep -rl "does not exist" src --include='*.test.ts'` (17 files, positive control by itself);
the other hits on guard paths (`dcnStep.test.ts:548`, `simBridge.test.ts:645-646`, `boardOutputs.test.ts:162`) use
`toContain`/`toMatch` on bare identifiers (`'rate'`, `'nope'`, `'nowhere'`) and survive a change that keeps the old
text as the head of the message for a bare identifier.

F1.4 (read). The action path (`dcnStep.ts:358`) already quotes the source and the invariant path
(`dcnHandles.ts:271`) does not; both are outside the ticket (`discovery_2026-12-01_dcn_enum_literals.md` F7).

Fix proposed: on `absent` with a `property-not-found` warning, look in `guard.expr` for `X.L` with `L` the identifier;
if found and `X` is bound in `ctx`, the detail becomes «`'X.L' does not exist: no literal 'L' in the enumeration 'X'`»
when the binding is an enumeration record (frozen, no `__type`, every value equal to its key), and
«`'X.L' does not exist: 'L' was looked up in 'X', a <kind> with no such member`» otherwise (the pre-f0 case, an
`Object` handle). The suggestion stays appended. Otherwise the message is unchanged. Needs line 363 of
`dcnEnumLiterals.test.ts` updated to the new detail.

## F2. T2, the stale comment

F2.1 (read). `guardContext.ts:79-83`: «`The DCN nucleus's binding over one σ (dcn/dcnHandles.ts `bindDcn`): the`»,
«`σ-backed handle `self` stands for at a site, the instances by name, and the`», «`classification accessor over the
same handles (R-DCN-12, R-DCN-7).`»; and `:87`: «`/** Instance name to its handle: bound below `self`, `event` and
`model`. */`». Since f0 `named` also holds the enumerations, each as a frozen record literal name to literal name,
unless an instance or a shared name holds that name (`dcnHandles.ts:266-268`). Comment-only fix on lines 79-87.

## F3. T3, inherited containments in the target descriptor

F3.1 (read). `executor.ts:1021`: «`const refs: any[] = el.allReferences || el.references || [];`»; without
`allReferences` only the class's own references enter its feature map. Superclasses are recorded by name at
`:1033-1034` («`const supers: any[] = el.allSuperClasses || el.superclasses || el.extends || [];`»).

F3.2 (read). Placement asks only the owner's own map: `executor.ts:4374-4378`, `isContainmentFeature` returns
«`!!info?.isReference && !!info.composition`» on `resolveTargetFeature(ownerClassName, featureName)`. With the
feature missing, `applyCrossTypeResolution` (`:4365-4371`) takes `wrapIfTargetReference` and the target stays in
`roots` (pushed at `:2037` and `:4271`, removed only in `settleContainment` at `:4511-4513`), silently.

F3.3 (read). The warning channel is `this.warnings: string[]` (`:726`), deduplicated with
`if (!this.warnings.includes(msg))` at several sites (`:1224`, `:4460`).

Fix proposed: a helper that walks `superNames` transitively over `this.targetClasses` and returns the superclass that
declares the feature as a containment; in `applyCrossTypeResolution`, when the owner's own map does not know the
feature as a containment and a superclass does, warn once naming class, feature and superclass and record the
targets; in `settleContainment`, warn for each of those targets still in `roots` (no container claimed it). No change
to where elements land. Test: a two-level target metamodel (`State` with containment `transitions`, `Initial
extends State` listing only `references`), new file under `frontend/src/jjtl/__tests__/`.

## F4. T4, probe export paths

F4.1 (read). Default export paths under `~/jjodel-demo-exports/dcn/`:
`dcn-drone-ranged-fixture.ts:30` «`export const DRONE_FILE = process.env.DCN_FILE || `${homedir()}/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel`;`»
(read by `loadDrone` `:44-45` and `loadRangedDrone` `:112`, which `dcn-esm-target-probe.ts` (e3 probe (c)),
`dcn-to-esm-probe.ts`, `dcn-oracle-probe.ts`, `dcn-oracle-mutants.ts`, `dcn-oracle-context.ts` import; the last one
also reads `DRONE_FILE` directly at `:296`); `dcn-drone-run.ts:31` and `dcn-snapshot.ts:27` (`DCN_FILE`);
`dcn-class-viewpoint-probe.ts:53-54` and `dcn-crossing-probe.ts:48-49` (`DCN_EXPORT`, `DCN_OBJECTS_EXPORT`).
`dcn-oracle-context-browser.ts:56` reads `RANGED_EXPORT`, a file the node phase writes into the logs
(`dcn-oracle-context.ts:48`), not an export: no env variable, left out.

Fix proposed: one `existsSync` check per probe that prints one line naming the file and the env variable and exits
with code 2; in the fixture inside `loadDrone`, not at module scope, so that importing it stays side-effect free.

## F5. T5, scripts typecheck over the probes

F5.1 (measured on HEAD `e47b623d5`). The existing `scripts/tsconfig.json` (nodenext) with `probe/**/*.ts` added,
`_tmp_*` excluded: **683 errors** (382 at the last measure), exit 2, log
`.agent-logs/t5-probe-all-20261202-091828.log`. By kind: TS7006 301, TS2835 260, TS2339 42, TS2834 38, other 42.

F5.2 (measured). **570 of the 683 are in `src/`**, not in the probes: `simBridge.ts` 107, `executor.ts` 53,
`dcnStep.ts` 43, `dcnCompile.ts` 38, and 50 more files. They are the nodenext cascade: `src/` imports without
extensions (TS2835 259, TS2834 38 in `src/`), the imports do not resolve, and parameters fall to implicit any
(TS7006 211 in `src/`). The probes run under strip-types and import `src/` with `.ts`; `src/` itself is typed under
`moduleResolution: bundler` (`frontend/tsconfig.json`).

F5.3 (measured). A config that extends `scripts/tsconfig.json` with `module: esnext`, `moduleResolution: bundler`,
`types: ["node", "jqueryui"]` and the two ambient declaration files of `src/` (`vite-env.d.ts`,
`react-app-env.d.ts`, without which CSS modules and the jQuery UI `resizable` fail) over `probe/dcn-*.ts` and
`probe/dcn_to_esm*.ts` gives **5 errors** (log `t5-dcn-bundler2-20261202-092008.log`):
- `dcn-to-esm-probe.ts:398` (2) and `:400` (1), TS7006 `l` implicitly any
- `dcn-drone-run.ts:139`, TS2339 `remove` on `Node`
- `uml-class-object-fixture.ts:219`, TS2322 «`Type '[number, number] | null' is not assignable to type 'null'.`»

F5.4 (read, the blocker). `uml-class-object-fixture.ts` is not a DCN probe; `dcn-drone-fixture.ts:79` and
`dcn-crossing-fixture.ts:49` load it with «`const { CLASS_VIEWS } = await import('./uml-class-object-fixture.ts');`»,
so tsc checks it whenever those two are in the program, and every other DCN probe is unaffected. The error is a type
declared too narrow: `:194` «`objects: Array<[string, string, string, number, number, null]>;`» while `:218-219`
push a `size: [number, number] | null`. Zero errors on the DCN probes needs either that one-line widening (outside
DOVE, and the prompt says not to touch other probes) or hiding the import from tsc (a non-literal specifier), which
types `CLASS_VIEWS` as `any`.

F5.5 (measured). The same bundler config over all of `probe/**/*.ts`: **28 errors**, of which 4 in DCN probes (F5.3)
and 24 in others: `petri-drag-loop.ts` 5, `elk-handles-loop.ts` 5, `console-errors-demo.ts` 3, `jjodie-dock.ts` 2,
`derived-notations-edges.ts` 2, and 1 each in `uml-class-object-fixture.ts`, `sim-dcn-esm-roles.ts`,
`sim-coverage-polish.ts`, `onto-s2-instantiate.ts`, `labelbox.ts`, `labelbox-sweep.ts`, `hug-supplement.ts`
(log `t5-all-bundler-20261202-092152.log`). Under nodenext the same probes counted 113 errors in `scripts/` (F5.1),
the gap being cascade.

## Dependencies and risks

- T1 changes a user-visible defect label in the simulator panel for qualified absent names only; bare identifiers
  keep the old text.
- T3 adds warnings only; tests asserting `warnings` equal to `[]` (`jjel-path-interactive.test.ts`,
  `nested-feature-creation.test.ts`) must stay green, to be measured on the jjtl suite.
- T5's new config uses `bundler` resolution, unlike the existing scripts config (nodenext); it models how `src/` is
  typed, not how node resolves at run time.

## Open questions

1. T1: may `src/model/dcn/__tests__/dcnEnumLiterals.test.ts:363` be updated to the new detail (one expected string)?
2. T5: may `scripts/probe/uml-class-object-fixture.ts:194` be widened to `[number, number] | null` (one type, no
   behaviour change), or should the new config reach zero another way?
