# Discovery 2026-11-27: object layer slice 4, the `oracle:smv` script (P-2026-11-27-1750)

Phase 1 of slice 4 of `discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md` §11. Read-only;
the probes ran in `frontend/.vite-cache/smv-probe/` (gitignored), on copies of the goldens.

## 1. Layout of `oracle:bv`

[read] `frontend/package.json:116`: `"oracle:bv": "node scripts/oracle/bv-cases.mjs && node scripts/oracle/bv-verilator.mjs"`.
Step 1 writes the inputs of `src/jjel/__tests__/fixtures/bv-cases.json` (fixed seed), step 2 fills `expected` with
Verilator, working in `frontend/.vite-cache/bv-oracle/` (gitignored); `bitvectorOracle.test.ts` replays the table
without Verilator. The `.mjs` files are ES modules with a header comment (what, how, `Run:` line), `node:` imports,
`HERE` from `import.meta.url`.

`oracle:smv` follows it with one step: the inputs are the goldens the suite already writes
(`fromCompiledNet.test.ts:61-69`, `olToSmv.test.ts`), plus one set of inputs the script cannot compute without
TypeScript, the two scenario replays (§5). Those are written into the fixture by the suite on demand
(`OL_WRITE_ORACLE=1`, the `OL_WRITE_GOLDENS` idiom of `fromCompiledNet.test.ts:65`), and `oracle:smv` runs that
test first, then `smv-nuxmv.mjs`.

## 2. nuXmv commands and verdict format

[measured] nuXmv 2.2.0 (`~/.local/bin/nuXmv`), `-source <file>` with `set default_trace_plugin 1; go; check_fsm;
check_invar; check_ltlspec; check_ctlspec; quit`:

- `check_fsm`: «`The transition relation is total: No deadlock state exists`» between `#` rulers.
- Verdicts: «`-- invariant !halted  is false`», «`-- specification  F ( G p1_tokens = 1)  is false`». nuXmv prints its
  own normal form, not the source text; each command checks its kind in file order, so the n-th verdict of a kind is
  the n-th `INVARSPEC` / `LTLSPEC` / `CTLSPEC` line of the file. The fixture keeps both texts.
- The banner (lines `*** This is nuXmv 2.2.0 ...`) carries the version; it is recorded, not compared.

## 3. Counterexamples and their parse

[measured] A false property is followed by «`-- as demonstrated by the following execution sequence`», `Trace
Description`, `Trace Type`, then blocks `-> State: 1.k <-` and `-> Input: 1.k <-`, one `name = value` per line.
The default plugin (0) prints only changed values; plugin 1 prints every variable and `DEFINE` of every state and
every input, so each block is self-contained. A lasso carries «`-- Loop starts here`» before the state the loop
returns to; several markers can appear, the last one before the final state is the loop of the trace (the final state
equals it). Parse: the `VAR` and `IVAR` names are read from the golden's declarations, `DEFINE`s are dropped; a trace
is `{ states, inputs, loop }` with `inputs[i]` the input from `states[i]` to `states[i + 1]` and `loop` the index of
the loop state, or `null` for a finite counterexample (`INVARSPEC`). Values stay nuXmv text (`3`, `TRUE`, `coin`,
`0ud8_5`).

## 4. Reachable states

[measured] `print_reachable_states -v`: «`reachable states: 10 (2^3.32193) out of 64 (2^6)`», then
`------- State    k ------` blocks over the `VAR`s only. The script records the count and every state as one
`name=value` line joined in declaration order, sorted, so the order does not depend on the BDD.

## 5. Scenario replay

The constrained trace of slice 2 §8.2: `LTLSPEC !(σ0 & in1 & X(σ1 & in2 & X(…σn)))`, with `σk` the conjunction of
every `VAR` and `ink` the `sel`/`ev` of step k; false means the scenario is a trace of the model. The control is the
same spec with the last `σn` one token off, expected true. Built by the suite from `simulate` (`codegen/oracle/oracle.ts:216`)
and the name table of `compiledNetToSmv`, stored in the fixture, checked by the script in a scratch copy of the golden
with the spec appended.

## 6. The checks of the test (D7, both directions)

1. The fixture is current: the sha256 of each golden equals the fixture's, and the back end regenerates the golden
   byte for byte; a back end change that moves a verdict changes the text and fails here first.
2. The verdicts are the ones the slice reports recorded (slice 1 §7.1, slice 2 §8.2), as a table in the test.
3. Each counterexample of a lecture example, mapped back through `names` and `SmvNameTable.elementOf`, replays in the
   simulator core (`simulate`): every step admissible, of the kind the trace implies, with the state the trace shows.
4. Each counterexample of a pilot (no simulator source) is an OL-Core execution: a small interpreter over
   `olFlatten(pilot)` (leaves substituted by bound identifiers, `JjelEvaluator`), interleave or sync, `+=` as the
   current value plus the terms, a range write out of its domain halts with σ unchanged.
5. The reachable sets equal a BFS of the simulator core over ε and the alphabet, halted states included.
6. The scenario replays are false and the controls true.

## 7. Determinism

The script reads only committed text, sorts the reachable states, writes the JSON with two-space indentation and a
final newline, and records no time or path. Whether nuXmv picks the same counterexample on two runs is measured in
Phase 2.

## 8. Risks

1. A counterexample is one of many; a nuXmv upgrade may pick another. The fixture records the version; the test
   checks validity of the recorded trace, not its identity with a fresh one.
2. Sync goldens have no `sel`; their counterexamples carry only inputs. None is false today (`shift_sync`).

## Decisions taken (unattended)

1. The scenario specs are written by the suite into the fixture under `OL_WRITE_ORACLE=1`; `oracle:smv` runs that
   test, then the script (§1).
2. Trace plugin 1, `DEFINE`s dropped, values kept as nuXmv text (§3).
3. Reachable states recorded for the two lecture examples only, as the prompt asks.
4. The pilot interpreter lives in the test file, not in `src/model/objectLayer/` (no file outside DOVE).

## Decisions awaiting Alfonso

None: no item of the RC-26 list is touched.

## 9. Phase 2 results

Code: `8f3cdd3ed`. Gates: `npm run typecheck` exit 0, `npm run build` exit 0, `vitest src/model/objectLayer`
105/105 (22 new), `npm run check:scripts` exit 0.

[measured] `npm run oracle:smv` with nuXmv 2.2.0: six goldens, every `check_fsm` total with no deadlock; verdicts as
§6.2 expects; three counterexamples (petri `F G p1_tokens = 1`, lasso of 5 states, loop at 2; shift_interleave LTL,
8 states, loop at 3; turnstile `!halted`, 5 states, the fourth `coin` halts); reachable 12 and 10; both scenario
replays false, both controls true. Two regenerations byte-identical (sha256 `34a9c09f…`). Missing binary:
`NUXMV=/nonexistent` and a `PATH` without nuXmv both exit 1 with a message.

Mutation bench, each alone, `vitest src/model/objectLayer`, restored: 5/5 killed. Back end idle guard dropped
(5 of 22 oracle tests fail, the interleave goldens); simulator range bound + 1 (counterexample replay and BFS of
turnstile); fixture verdict flipped; fixture counterexample input altered (OL-Core replay); fixture reachable state
dropped.

Deviation from §5: none. From §6: the sync interpreter path has no counterexample to replay today (`shift_sync`
holds), so it is unexercised, as §8.2 foresaw.
