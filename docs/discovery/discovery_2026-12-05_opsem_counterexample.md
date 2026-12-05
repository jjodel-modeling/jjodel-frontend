# Discovery: nuXmv counterexamples as scenarios, the pure part (D4, lane L6a)

- Prompt-ID: P-2026-12-05-0450, `docs/prompts/claude_2026-12-05_0450_prompt_opsem_counterexample.md`
- Chat: C-2026-12-05-0140; session https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
- Tree: `jjodel-w-opsemcex`, branch `sim-opsem-cex`, HEAD `11ef4381e`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Downstream readers re-read the files.

## 0. Objective

A pure converter from nuXmv's text trace to a `ScenarioRecord` of an OL run, the two additive codec fields
`initial` and `loop`, a pure `.smv` export with the OL-name table as a comment header, and the old test and
script routed through the port. No UI (lane L2 owns `simBridge.ts`, `SimulationPanel.tsx`, `simScenarios.ts`).

## 1. Hypotheses under test

1. H1. The trace parser can be one function for the oracle script and for a user's paste. **Partly**: the
   script reads trace plugin 1 (every variable printed, `smv-nuxmv.mjs:35` `'set default_trace_plugin 1'`); a
   user pasting nuXmv's default output gets plugin 0, which prints only the variables that change. The Tiny
   oracle already carries values forward (`tiny.oracle.test.ts:291` `// nuXmv prints only the variables that
   change: carry the others forward.`). Carrying forward is a no-op on plugin 1, so one parser with carry-forward
   serves both; to be measured in Phase 2 by regenerating `smv-oracle.json` byte-identical.
2. H2. `stepsOf` ports as is. **Partly**: `smvOracle.test.ts:208-220` maps `sel` and `ev` through the lecture
   examples' tables (`selectorOf`, `eventOf`, `:152-165`), not the OL nucleus. The shape (cut at the first halted
   state, `kind` from `sel`, `ev` and the next `halted`) is generic; the name resolution is not. Port the shape
   with two resolvers as parameters; the OL converter supplies the nucleus' ids.
3. H3. The OL transition ids are stable and reachable without the nucleus' runtime. **Holds** (read):
   `olNucleus.ts:51` `export const olTransitionId = (object: string, operation: string): string =>
   \`ol:${object}.${operation}\`;` and `:412` `instances: new Map(p.operations.map(op => [idOf(op), { object:
   op.object, operation: op.operation }]))`. The converter can take `nucleus.instances` and invert it.
4. H4. The `.mjs` script can import a `.ts` module. **Partly** (read): Node is v23.3.0 (measured
   `node --version`), where type stripping is behind `--experimental-strip-types`; the gates already run that way
   (`frontend/package.json:106` `"check:docs": "node --disable-warning=ExperimentalWarning
   --experimental-strip-types scripts/gates/check-docs.ts"`), but `oracle:smv` does not (`package.json:119`
   `... && node scripts/oracle/smv-nuxmv.mjs`). So `counterexample.ts` must have no runtime import (type-only
   imports are erased), and `package.json:119` needs the flag: one line outside the declared scope.
5. H5. The name `counterexample.ts` is unused. **Holds** (measured): `command grep -rl
   "counterexample\.ts\|from './counterexample'\|exportOlSmv" src scripts` exit 1; positive control
   `command grep -rl "function parseTrace" src scripts` exit 0, five files.

## 2. Files read

- `frontend/scripts/oracle/smv-nuxmv.mjs` (whole)
- `frontend/src/model/objectLayer/__tests__/smvOracle.test.ts` (whole)
- `frontend/src/model/opsem/__tests__/tiny.oracle.test.ts` (whole)
- `frontend/src/model/simulation/scenarioCodec.ts` (whole)
- `frontend/src/model/objectLayer/olNucleus.ts` (1-135, 395-430)
- `frontend/src/model/objectLayer/olToSmv.ts` (1-80, 380-498)
- `frontend/src/model/opsem/opsemSmv.ts` (whole, 14 lines)
- `frontend/src/components/editor-v2/sim/simNucleus.ts` (12-31)
- `frontend/src/model/simulation/netTypes.ts` (400-405)
- `frontend/src/model/opsem/__tests__/fixtures/tiny/opsem-oracle.json` (1-80)
- `docs/discovery/discovery_2026-12-05_opsem_simulator.md` (144-233)

## 3. Findings

### 3.1 The trace parsers today (read; control above)

Five `function parseTrace` copies: `scripts/oracle/smv-nuxmv.mjs:93`, `src/model/opsem/__tests__/tiny.oracle.test.ts:270`,
and three in `src/model/objectLayer/__tests__/fromDcnRun{,.pipe,.bench}.oracle.test.ts`. The prompt routes only the
script and `smvOracle.test.ts` (which holds `stepsOf`, not a parser). The script's stops: `/^-- (invariant|specification)\b/`
or `/^#{5,}/` (`:102`); Tiny's: the same first one or `/^nuXmv >/` (`:279`). Both mark the lasso with
`-- Loop starts here` before the state it applies to (`:103`, `:107` `if (pendingLoop) { loop = states.length; ...}`).
The script drops an input after the last state (`:116-117` `// An input after the last state leads nowhere`).

### 3.2 Scenario codec and replay today (read)

`scenarioCodec.ts:69-73` `export interface ScenarioRecord { readonly name: string; readonly steps: readonly
ScenarioStep[]; readonly expect?: string; }`; encoding writes `name`, `steps`, then `expect` when present
(`:100`); decoding ignores unknown fields (`:36` «Unknown fields are ignored») and rejects a scenario per defect
(`:143-155`). Two optional fields appended after `expect` leave every old string byte-identical. Replay lives in
`simScenarios.ts` (not read: L2 is changing it; out of scope).

### 3.3 The name table (read)

`olToSmv.ts:51-60` `export type OlSmvName = ... | { readonly kind: 'instance'; readonly object: string; readonly
operation: string } | ... | { readonly kind: 'literal'; readonly name: string } | { readonly kind: 'fixed'; ... }`,
returned as `names: ReadonlyMap<string, OlSmvName>` (`:63`). The instance name is `${op.object}_${op.operation}`
(`:125`), `sel` exists only under Interleave (`:425` `if (interleave) ivars.push(\`sel : {...}\`)`). The first line
of the text is a comment (`:422` `-- OL-Core program ${p.name}, step mode ${p.stepMode}. ...`), so a header of
`--` lines before it is legal nuXmv.

### 3.4 The target counterexample (read, oracle of P-2026-12-05-0215)

`opsem-oracle.json:34-79`: `F (gcd_pc = done & gcd_a = gcd_b)` is false on `gcd_free.tiny`, `"loop": 0`, four
states from `gcd_a = 1, gcd_b = 0, gcd_even = FALSE`, inputs `gcd_r2_t8`, `gcd_r4_t13`, `gcd_r1_t17`. All of
`a`, `b`, `even` are free there, so `initial` must carry three values.

### 3.5 The nucleus a replay steps (read)

`simNucleus.ts:21` `readonly initial: SimState;`, `:23` `step(cfg, selector, guards, actions, derived?)`; the
OL nucleus exposes its own `guards` and `actions` (`olNucleus.ts:410-411`) and takes the free values through
`choose` (`:254-255`). Outcomes `fired | discard | quiescence | halted | inadmissible` (`netTypes.ts:400-404`).

## 4. Risks

- R1. Sync programs have no `sel`: a step and a stutter look alike in the trace when the writes repeat the
  values. The converter cannot tell them apart without evaluating guards.
- R2. Word variables: `ScenarioInput.value` is `boolean | number | string` (`scenarioCodec.ts:57`); a free word
  value `0ud8_5` has no faithful slot. Gcd has none.
- R3. Five parser copies: routing two leaves three (Tiny and the three DCN oracles) to drift.
- R4. `package.json` outside the declared files (H4).

## 5. Questions

1. Sync counterexamples? Recommended: refuse with a defect for now; Tiny is Interleave.
2. A free word value in `initial`? Recommended: refuse with a defect; no Tiny type is a word.
3. Route the Tiny and DCN oracle parsers too? Recommended: not in this lane (files not listed); a ticket.
4. Add `--experimental-strip-types` to `oracle:smv` in `package.json`? Recommended: yes, the one way the script
   can import the port; reported as a scope expansion.
5. Header format of the export? Recommended: `-- jjodel-ol-names v1` then one `-- ` line holding the JSON of the
   table entries, before the back end's own first line, with a pure reader that returns the table.
6. `loop` beyond the cut (a halt before the lasso)? Recommended: kept only when it indexes a kept configuration
   (`0 <= loop <= steps.length`), dropped otherwise.
