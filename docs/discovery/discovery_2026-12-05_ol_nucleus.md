# Discovery: the OL nucleus, a `SimNucleus` over `OlFlatProgram` (R-OL-22, lane L1)

- Prompt-ID: P-2026-12-05-0253, `docs/prompts/claude_2026-12-05_0253_prompt_ol_nucleus.md`
- Chat: C-2026-12-05-0140
- Tree: `/Users/alfonso/jjodel-w-olnuc`, branch `ol-nucleus`, HEAD `3b37213ad`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Downstream readers reread the files.

## 0. Objective

Fix the shape of `olNucleus` before writing it: what contract it implements, which step it must reproduce
(the one `olToSmv.ts` prints), how a caller feeds it inputs, where it lives, and what the test helper
`olStep` becomes.

## 1. Hypotheses under test

1. H1. The test helper `olStep` implements the step `olToSmv` prints. **Partly falsified** (§3.3): it has no
   events, no `halt`, no `haltWhen`, no `haltUnless`, and under Sync it keeps the **last** writer where the
   back end keeps the **first**.
2. H2. The nucleus can be built on `netStep.step` as DCN is. **Falsified** (§3.4): `netStep` halts
   `double-assignment` on a double write, the back end keeps the first writer under Sync; the OL halts are
   not net halts. The OL nucleus steps on its own, through the caller's oracles.
3. H3. A new `HaltReason` member is additive and touches only `netTypes.ts`. **Falsified** (§3.5):
   `haltMessage` in `simBridge.ts` is an exhaustive `switch` returning `string`; a new member without a
   `case` is a type error there.
4. H4. The DCN oracle fixtures can test the OL nucleus too. **Holds** (§3.6): `fromDcnRun` returns the
   `OlProgram`, and the fixtures carry nuXmv's reachable sets by hash.
5. H5. The name `olNucleus` is unused. **Holds** (§3.7).

## 2. Files read

- `frontend/src/components/editor-v2/sim/simNucleus.ts` (whole)
- `frontend/src/components/editor-v2/sim/simBridge.ts` (1074-1094, 1580-1625)
- `frontend/src/components/editor-v2/sim/simRunState.ts` (339-385)
- `frontend/src/model/simulation/netTypes.ts` (1-150, 205-402)
- `frontend/src/model/simulation/netStep.ts` (125-390)
- `frontend/src/model/simulation/dcn/dcnStep.ts` (1-137, 283-478)
- `frontend/src/model/simulation/dcn/dcnCompile.ts` (1-40)
- `frontend/src/model/simulation/guardEvaluator.ts` (36-51)
- `frontend/src/model/objectLayer/olTypes.ts` (whole), `olFlatten.ts` (1-130), `olToSmv.ts` (whole)
- `frontend/src/model/objectLayer/fromDcnRun.ts` (86-98, 725-748)
- `frontend/src/model/objectLayer/__tests__/smvOracle.test.ts` (whole)
- `frontend/src/model/objectLayer/__tests__/fromDcnRun.pipe.oracle.test.ts` (1-447)
- `frontend/src/model/objectLayer/__tests__/fixtures/dcn/droneDcn.ts` (1-40, 141-184), `fixtures/pilots.ts` (1-60)
- `docs/discovery/discovery_2026-12-05_opsem_simulator.md` (§3.2-§8, read from trunk commit `072e5a7e5`: the
  file is not on this branch)
- `docs/log-inbox/object-layer.md` (100-112)

## 3. Findings

### 3.1 How a nucleus is consumed (read)

The contract, `simNucleus.ts:19-28`: `readonly initial: SimState; step(cfg, selector, guards, actions, derived?): StepOutcome; structuralInputs(state); terminated(state): boolean;`.
The run calls it with its own oracles: `simBridge.ts:2020` `const outcome = nucleusOf(run).step(cfg, chosen, live.guards, live.actions, run.derived);`
and the replay `simRunState.ts:379-381` `const given = t.inputs ? withInputs(run, t.inputs) : run;` /
`nucleus.step({ state: cfg.state, event: t.event }, t.selector, given.guards, given.actions, run.derived);`.

Inputs reach a step only through the oracles: `withInputs` (`simRunState.ts:339-357`) overlays the given
values on `SimStateAccess.read` for every `(element, attr)` that `run.net.declared` marks `input === true`
(`:342` `if (run.net.declared.get(v.element)?.get(v.attr)?.input === true) {`). So the OL nucleus must evaluate
every expression through the `guards` and `actions` it is passed, reading σ, inputs and parameters with
`access.read`, or a future bridge cannot give it an input.

DCN precedent: `DcnNucleus extends SimNucleus` adds `net`, `guards`, `actions`, `candidates`, `classify`
(`dcnStep.ts:126-134`); Sync exposes one candidate, `DCN_SYNC_SELECTOR` (`dcnStep.ts:94`
`export const DCN_SYNC_SELECTOR = 'dcn-sync';`). Ids: `dcnCompile.ts:18-20` «They depend on those M1 ids only,
so they are the same on every compilation and do not move when another element is added».

Status: `simBridge.ts:1622` `const status = netRunStatus(run.net, run.config, run.alphabet, run.guards, run.halt);`
reads `terminated(net, …)` of `netStep.ts:79`, which is false on a placeless net (`final` null, `:84`). So an
OL run reports Terminated only once L2 reads `nucleusOf(run).terminated`; noted for L2, not changed here.

### 3.2 The step `olToSmv` prints (read)

- Interleave: a branch per instance requires `!halted` and `en_<i>` (`olToSmv.ts:454`); `idle` requires
  `(halted | !any_enabled)` and keeps everything (`:464`). So `idle` is admissible only when nothing is enabled.
- Enabledness: the event conjunct (`ev = eps` when untriggered, any-of otherwise) and the guard (`:381-387`).
- Values: `:=` the right-hand side, `+=` the target plus each term (`:185-193`), all on the pre-state;
  an extending contribution is `(G ? e : v)` (`:204-207`).
- Halts of an instance, as a disjunction (`:325-343`): a range write out of its domain under its own guard
  (`:328-329`), `haltWhen` on the pre-state (`:333`), under Interleave each `haltUnless` on the branch's
  post values (`:335-341`); `halt: true` replaces them all with `TRUE` (`:343`). A halt keeps every variable
  (`:460` `(${h} ? ${name} : ${value})`).
- Sync: `next(v)` is a `case` whose stop branch is `halted | halting` (`:467`), then one branch per writing
  instance **in operation order**, then `TRUE : v` (`:350-361`): the **first** enabled writer wins. `halting`
  is the disjunction of `(en_op & h)` over every instance (`:348`), so a domain halt of a losing writer still
  halts; `haltUnless` reads the `case` without its stop branch, gated by `any enabled` (`:363-372`).
- R-OL-20: no `INIT` conjunct for a variable without `initial` (`:394`). R-OL-21: `terminated` is a plain
  `DEFINE` of the predicate (`:443`); nothing in the step reads it.
- The explicit `halt` is not in `OlFlatProgram`: `instanceExtras` reads it from the `OlProgram`
  (`:257` `classes.get(cls)?.operations?.find(x => x.name === operation)?.halt === true`), not exported.

### 3.3 The test helper `olStep` (read)

`smvOracle.test.ts:305-329`. JjEL path: `bindLeaves` rewrites each `OlLeaf` to an identifier `ol__<smv name>`
bound to the value (`:255-271`), `olEval` evaluates with `new JjelEvaluator().evaluate(bound, new EvaluationContext(bindings))` (`:273-277`).
Differences from §3.2: no `ev` (the pilot test asserts `expect(flat.program.events).toEqual([])`, `:415`);
no `halt`, `haltWhen`, `haltUnless`; Sync merges `writes = { ...writes, ...w }` (`:325`), the last writer.
None of the two pilot counterexamples exercises these (measured on `fixtures/smv-oracle.json`: counterexamples
only on `petri` and `shift_interleave`; `reachable` only on the two lecture examples). No copy of `olStep`
elsewhere: `command grep -n "olStep|olEval|bindLeaves"` over `objectLayer/__tests__/*.ts` hits only
`smvOracle.test.ts` (the same search found the helper, the positive control).

### 3.4 Why not `netStep.step` (read)

`netStep.ts:316-317` `if (written.has(key)) return halted({ kind: 'double-assignment', … })` contradicts the
first-writer rule of §3.2 (the known gap, ticket «Back end under Sync keeps the first writer on a double
write», `docs/log-inbox/object-layer.md:106`; front end C guards it with `haltWhen`). The nucleus mirrors the
back end, gap included: identity first; the fix belongs to the back end and then to both.

### 3.5 `HaltReason` (read)

`netTypes.ts:370-389` has no member for an explicit halt, `haltWhen` or `haltUnless`. Exhaustive consumer:
`simBridge.ts:1074-1093` `export function haltMessage(reason: HaltReason, …): string { switch (reason.kind) {`
… `case 'halting': return …; } }`. A member without a case there fails the typecheck (missing return).
Search: `command grep -rln "case 'halting'"` over `frontend/src` lists only `simBridge.ts`.

### 3.6 DCN fixtures as parity for the OL nucleus (measured on HEAD)

`fromDcnRun` returns `program` (`fromDcnRun.ts:86-91`). Read with node from the committed JSONs: pipe Sync
64 states (`dcn-pipe-oracle.json` `sync.states`), bench 6392, pre 2208, double 6508 (`dcn-bench-oracle.json`),
reduced drone 49728 (`dcn-oracle.json`), each as a sha256 of the sorted `var=value` lines over the `.smv`
VARs, `halted` included. A breadth-first search of the OL nucleus over the `OlProgram` of each run can be
hashed the same way. The DCN programs have no inputs and no parameters (`command grep -n "inputs|params"`
over `fixtures/dcn/*.ts`: no hit; the same tool found `reachable` there).

### 3.7 Name and place (read)

`command grep -rn "olNucleus|OlNucleus"` over `frontend/src`: no hit; control `dcnNucleus` hits three files.
`model/simulation/ol/` does not exist. The nucleus imports `olFlatten` and `olExprToSmv` (names), and the types
of `model/simulation/`; `model/simulation/` imports nothing from `objectLayer/`.

## 4. Design adopted for Phase 2

- `frontend/src/model/objectLayer/olNucleus.ts`, beside what it interprets; `olNucleus(program, options)`
  takes the `OlProgram` (for the explicit `halt`), refuses what `olToSmv` refuses (defects returned), and
  interprets `olFlatten`'s program.
- Net: placeless, one transition per instance, id `ol:<object>.<operation>` (OL names are identifiers,
  so the id is injective and depends on those two names only), `origin [object]`, `guardSites [id]`,
  `actionSites [{ element: id, role: 'transition' }]`, triggers the instance's events. σ: element = object
  name, attribute = attribute name. Inputs declared `input: true` on the element `net.modelId`, parameters on
  the transition id, so `withInputs` works unchanged.
- Oracles: `guards(id)` is the resolved `pre`; `guards('id#haltWhen')`, `guards('#haltUnless/i')`,
  `guards('#terminatedWhen')` the other predicates; `actions(id)` the writes whose guard holds, `+=` summed,
  all on the pre-state.
- Step: Interleave as §3.2; Sync with the one candidate `OL_SYNC_SELECTOR`, first writer, every enabled
  instance's halts. Halt order reported: explicit halt, domain, `haltWhen`, `haltUnless`.
- `terminated(state)`: `terminatedWhen` holds **and** no instance is enabled for ε or any event (a guard that
  reads an unanswered input counts as possibly enabled), so the nucleus never refuses a step the `.smv` allows.
- σ0: `initial` evaluated; absent, `options.choose(variable)`; a value outside the domain throws.

## 5. Risks

- R1. Two interpreters until the helper is rerouted: done in the same commit (report R2).
- R2. The first-writer gap is reproduced on purpose (§3.4).
- R3. The reduced drone search (49728 states, JjEL per guard) may be slow in vitest; measured in Phase 2,
  dropped to the smaller fixtures if it does not fit a test run.

## 6. Questions (adopted as recommended, chat delegation of 2026-12-05 02:07)

1. Place? Recommended: `model/objectLayer/olNucleus.ts`.
2. Ids? Recommended: `ol:<object>.<operation>`, readable, stable on the OL names only.
3. `HaltReason`? Recommended: one additive member `ol-halt` (`cause` `halt | haltWhen | haltUnless`) in
   `netTypes.ts`, plus the one `case` line in `simBridge.ts` `haltMessage` the typecheck requires: a
   one-line scope expansion, reported.
4. Sync double write? Recommended: first writer, as the back end prints; the ticket stays open.
5. `terminated`? Recommended: predicate and nothing enabled.
6. DCN parity? Recommended: reachable-set hashes of pipe and bench (and the reduced drone if it fits) on the
   OL nucleus, in a new test file.
