# Discovery: Run, Debug, Verify for textual languages

- Prompt-ID: P-2026-12-06-2338, `docs/prompts/claude_2026-12-06_2338_prompt_run_debug_verify_discovery.md`
- Chat: C-2026-12-05-2352. Session: Claude Code, worktree `~/jjodel-w-rdv`, branch `run-debug-verify` (session id not exposed to the agent)
- Tree: HEAD `297badf5b` (cut from `alfonso-frontend-jjtl`), status clean at start
- Executor: Opus 5.5 (claude-opus-5-5)
- Phase 1, read-only. This report is a set of hypotheses with evidence, not a reference: whoever uses it re-reads the files.
  Every claim below is **read** (files at `297badf5b`) unless marked **measured**. No probe and no nuXmv run in this phase.

## 0. Answer in brief

1. **How the panel knows it shows a textual language.** It already does, from the stored profile: `modelOpsem`
   (`SimulationPanel.tsx:1865`) is true when the model's metamodel stores the shape `opsem` (R-SIM-152). The
   vocabulary Run / Debug / Verify should switch on that flag, never on the live run, so the panel says Run before
   the first Reset. DCN and the hardware notation also reach OL-Core, but through the `dcn` shape: they keep Simulate.
2. **Run and Debug reuse the OL run whole** (R-SIM-153): compile, nucleus, `OlRunText`, At chip, Watch, step back,
   slider, «Initial values», scenario replay, and the Text tab's current-line and value marks (lane L5). Two gaps:
   Run needs a loop to the end without Play's 500 ms pace and `k` limit; Debug needs breakpoints and invariants,
   which **never evaluate on an OL run today** (`watchResults` returns `[]` without `run.snapshot`, and
   `startOlRun` sets none).
3. **A reachability query compiles with no change to the back end.** `OlProgram.properties` (`olTypes.ts:33`) takes
   `OlSpec` with JjEL atoms over object names; `olToSmv` prints them after its own specs. "Can `b` become 0 at
   statement X?" is the invariant `!(pc = s_X & b = 0)`: false means reachable, and its counterexample is the
   witness; true means no run reaches it (finite domains, exhaustive). `F (pc = done & a = b)` is the LTL spec
   `F (gcd_pc = done & gcd_a = gcd_b)`. One defect on the way: `parseCounterexample` takes the **first** false
   verdict, and `olToSmv` always prints `INVARSPEC !halted` first, so on a program that can halt the wrong trace
   is loaded. Verdicts must be read per property.
4. **Where properties live.** In the model, under the existing bag key `runWatches` (R-SIM-137), whose decision
   already says «the same text becomes an `INVARSPEC` when the exporter exists». Add two kinds, `ltl` and `ctl`,
   additively. Not in the syntax record (it is per language, properties are per program), not in the program text
   (it would need a grammar change in every language).
5. **nuXmv from the browser: not invoked today.** The only paths are «Export to nuXmv…» (a download) and
   «Load counterexample…» (a paste). nuXmv is spawned only by tests and the oracle script. Proposed bridge: a local
   Node helper with no dependency, bound to 127.0.0.1, which receives a `.smv`, writes its own command file and
   returns nuXmv's output; the browser falls back to export and paste when the helper is not running.
6. **Phase 2 in three lanes, disjoint, in this order:** L-A the pure core and the bridge (no UI); L-B the panel
   (Run, Debug with breakpoints on the OL run, Verify, the symbolic query handler), after P-2026-12-06-2336 merges;
   L-C the Text tab (gutter breakpoints, «Can this be reached…?»), after P-2026-12-06-2335 merges. File lists in §5.

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The panel can tell a textual language from what is stored, without inference | **holds**, §3.1 |
| H2 | Run and Debug need no new engine | **partly**: the engine yes; Run has no to-the-end loop, watches are dead on OL runs, §3.2 |
| H3 | A reachability query compiles through the existing back end unchanged | **partly**: compiles yes; the verdict-to-trace selection is wrong when `halted` can fail, §3.3 |
| H4 | Properties already have a home with the program | **partly**: `runWatches` holds invariants and breakpoints; no LTL/CTL kind and no temporal text parser, §3.4 |
| H5 | nuXmv is invoked from the browser today | **falsified**, §3.5 |

## 2. Files read (full paths, at `297badf5b`)

- `/Users/alfonso/jjodel-w-rdv/docs/prompts/claude_2026-12-06_2338_prompt_run_debug_verify_discovery.md`
- `/Users/alfonso/jjodel-w-rdv/docs/prompts/claude_2026-12-06_2336_prompt_sim_panel_layout_tickets.md`
- `/Users/alfonso/jjodel-w-rdv/docs/prompts/claude_2026-12-06_2335_prompt_semantics_draft_project_save.md` (lines 20-39)
- `/Users/alfonso/jjodel-w-rdv/docs/prompts/claude_2026-12-06_2337_prompt_oracle_trace_parser.md` (lines 20-39)
- `/Users/alfonso/jjodel-w-rdv/docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` (whole)
- `/Users/alfonso/jjodel-w-rdv/docs/ratifiche/claude_2026-12-05_memo_olcore_textual_answers.md` (whole)
- `/Users/alfonso/jjodel-w-rdv/docs/spec/claude_spec_2026-12-06_primary_artifact_per_language.md` (whole)
- `/Users/alfonso/jjodel-w-rdv/docs/log-inbox/simulation.md` (whole); `/Users/alfonso/jjodel-w-rdv/docs/claude-code-log.md` (lines 1-17)
- `/Users/alfonso/jjodel-w-rdv/docs/decisions.md` (lines 8800-8848, R-OPS-1..12; line 2700, R-SIM-137)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/components/editor-v2/sim/SimulationPanel.tsx` (lines 160-194, 850-920, 1140-1239, 1570-1629; grep for `opsem`, `olRunOf`, labels)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/components/editor-v2/sim/simBridge.ts` (lines 740-982, 1915-2087; grep for exports)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/components/editor-v2/sim/simOlRuns.ts` (whole)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/components/editor-v2/sim/simRunState.ts` (lines 310-359)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/components/editor-v2/sim/SimCounterexampleDialog.tsx` (grep only)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/components/editor-v2/sim/simScenarios.ts` (grep of exports only)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/codegen/textual/ui/TextualTab.tsx` (lines 1415-1474; grep for decorations)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/model/objectLayer/olTypes.ts` (lines 20-175)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/model/objectLayer/olToSmv.ts` (lines 380-497)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/model/objectLayer/olSmvExport.ts` (whole)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/model/objectLayer/counterexample.ts` (whole)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/model/opsem/opsemSmv.ts` (whole)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/model/opsem/opsemCompile.ts` (lines 60-129, 520-640)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/model/opsem/__tests__/tiny2.oracle.test.ts` (lines 1-200)
- `/Users/alfonso/jjodel-w-rdv/frontend/src/model/simulation/watchCodec.ts` (whole); `watchEvaluator.ts` (grep)
- `/Users/alfonso/jjodel-w-rdv/frontend/scripts/oracle/smv-nuxmv.mjs` (grep)
- `/Users/alfonso/jjodel-w-rdv/frontend/vite.config.ts` (lines 30-79); `/Users/alfonso/jjodel-w-rdv/cloudflare-worker/src/index.ts` (lines 1-30)
- `/Users/alfonso/jjodel-w-rdv/Dockerfile.microservices`, `/Users/alfonso/jjodel-w-rdv/nginx-microservices.conf` (grep)

Not read: `olNucleus.ts` beyond its exports, `SimInspector.tsx`, `SimWatchesModal.tsx`, `SimTimeline.tsx`, the Tiny
form 1 fixtures' text. The lanes re-read them.

## 3. Findings

### 3.1 The panel's textual-language signal (H1: holds)

- `SimulationPanel.tsx:1865`: `modelOpsem: ownProps.isModelMode && storedProfile(rawState).profile.shape === 'opsem',`
- `simBridge.ts:759`: `if (raw && storedProfile(raw).profile.shape === 'opsem') {` (the run branches on the same stored shape).
- The live-run signal is separate: `SimulationPanel.tsx:1164` `const olRun = run ? olRunOf(run.net) : undefined;`, which
  gates the D4 menu (`:1195` `{isModelMode && rolesComplete && olRun && (`).
- The words the user sees are fixed: `:1151` `<span>Simulation</span>` (closed chip), `:1181`
  `<span className="sim-panel__title">Simulation</span>`.

Both Tiny forms are opsem languages (form 1 `fixtures/tiny/tiny.opsem`, form 2 `fixtures/tiny2/tiny2.opsem`), so
one flag covers both. R-SIM-152 says the choice is «explicit, by the stored profile, never inferred»: the
vocabulary should follow `modelOpsem`, not `olRun`, so it is right before Reset and after Stop.

### 3.2 What Run and Debug reuse (H2: partly)

Reused as is:
- `simBridge.ts:944-982` `startOlRun`: compile, free initials, nucleus, `registerOlRun`, the run record.
- `simOlRuns.ts:82` `olPositionLabel` (`while #1`, `done`), `:113` At chip, `:163` Watch rows, `:145` `olTextMarks`.
- `simRunState.ts:329` `getSimOlText` and `TextualTab.tsx:1421` `paintSimRun`: current line and `= value` marks on
  the step shown, slider and step back included; `:1428` `editor.updateOptions({ readOnly: run !== null });`.
- Scenario replay with `initial` and `loop` (R-SIM-154, lane L6b).

Gap 1, Run. Play is the only multi-step command: `simBridge.ts:1943` `playTick` stops at
`if (steps >= policy.k) return { kind: 'stop', reason: 'limit' };` and the panel paces it at
`SimulationPanel.tsx:162` `const PLAY_INTERVAL_MS = 500;`. «Run to the end, show the final state» is a synchronous
loop of `pressStep` (`simBridge.ts:1920`) until Terminated, Deadlock or Halted, with its own cap, keeping the trace
so the result can be inspected in Debug.

Gap 2, Debug breakpoints. Watches exist (R-SIM-137, `watchCodec.ts:35` `export const RUN_WATCHES_KEY = 'runWatches';`,
kinds `invariant | breakpoint` at `:38`), and Play stops on a hit (`simBridge.ts:1984`). But:
- `simBridge.ts:2040`: `if (!run.snapshot) return [];`
- the run record built at `simBridge.ts:965-979` has no `snapshot` field (the Petri one sets it at `:820`).
So on an OL run every watch is silent. Their evaluator reads σ through the board-output evaluator over the frozen M
(`watchEvaluator.ts:57-62`, `evaluateOutput(watch.output, snapshot, net, state)`), whose names (`self.[x]`) are not
the program's variables. An OL branch is needed: compile the watch text as JjEL with the program's variable names
bound to the OL state, as `tiny2.oracle.test.ts:55-72` does for the nucleus (`bindLeaves`, `olEval`).

Positions for line breakpoints: the pc literal is `s_<opsemIdName(id)>` (`opsemCompile.ts:84`), injective on the M1 id
and stable when elements are added (R-OPS-7). A breakpoint keyed by the M1 id survives text edits under R-TXT-77
and R-TXT-86; a label such as `while #1` does not (it is an index in preorder, `simOlRuns.ts:88-93`).

### 3.3 Reachability and properties to nuXmv (H3: partly)

- `olTypes.ts:33` `readonly properties?: readonly OlSpec[];`; `:152-169` `OlSpecKind = 'invar' | 'ltl' | 'ctl'` and the
  `OlFormula` tree (`atom`, `halted`, `not`, `G F X`, `AG AF AX EG EF EX`, `and or implies U`); `:160-162` «its atoms are
  JjEL expressions in which an object name denotes that object».
- `olToSmv.ts:401-417` prints them as `INVARSPEC`, `LTLSPEC`, `CTLSPEC` and refuses a mixed formula.
- The opsem compiler emits none today: `opsemCompile.ts:604-621` builds the program with `terminatedWhen` only
  (`:620` `terminatedWhen: jjel(`${objectName}.[${OPSEM_PC}] == '${OPSEM_DONE}'`),`). Adding user specs is a copy of
  the program with `properties` set, then `exportOlSmv` (`olSmvExport.ts:14-18`) as «Export to nuXmv…» already does.
- Variable names: a variable with a unique identifier name keeps it (`opsemCompile.ts:540-541`
  `const attr = plain ? n! : ...`), so in a property `a` is the atom `gcd.[a]` and nuXmv sees `gcd_a`
  (`tiny2.oracle.test.ts:191` `` `F (${gcd2.o}_pc = done & ${gcd2.o}_a = ${gcd2.o}_b)` ``).

The query «can `b` become 0 at statement X?» is `OlSpec { kind: 'invar', formula: not(and(atom pc == 's_X', atom b == 0)) }`.
nuXmv's `check_invar` answers false with a trace that reaches the state (the witness), or true (no run reaches it).
This is memo §9's «a reachability query is the negation of an invariant».

The defect: `counterexample.ts:96-99` takes the first false verdict of the text
(`if (m && m[3] === 'false') { start = i + 1; property = m[2].trim(); break; }`), and `olToSmv.ts:477`
`lines.push(`INVARSPEC !${HALTED};`);` comes before the user specs (`:485` `lines.push(...specs);`), with the W6
obligations between them (`:478-484`). On `overflow.tiny` (which halts) a query's witness would be replaced by the
`!halted` trace. `smv-nuxmv.mjs` already does it right, counting verdicts per kind in file order (lines 119-130,
«nuXmv runs check_invar, then check_ltlspec, then check_ctlspec, each in file order»). The browser path needs the
same, in `src/`.

### 3.4 Where properties are stored (H4: partly)

- `docs/decisions.md:2700` (R-SIM-137): watches «are stored per model next to the state declarations (R-SIM-94), as an
  additive key that round-trips byte for byte when absent. Reason: the same text becomes an `INVARSPEC` when the
  exporter exists, so the property is written once, seen violated in simulation, then proved or refuted by nuXmv.»
- `watchCodec.ts:86-97` decodes watch by watch; an unknown kind is a defect of that watch only
  (`:93` `` return defect(`${name}: the kind '${String(r.kind)}' is neither invariant nor breakpoint.`); ``), so adding
  `ltl` and `ctl` is additive: an older build shows those two as defects and keeps the rest.
- No textual parser for temporal formulas exists in `src/`: the only producers of `OlFormula` build it in code
  (`fromDcnRun.ts:543-587`, `fromTlm.ts`); search `parseOlFormula|parseLtl|parseTemporal|OlFormula` outside
  `__tests__` returned 6 files, all producers or printers.
- The syntax record is per language (spec R-TXT-80); properties are per program. The program text would need a
  property production in every grammar, against R-TXT-84 (the grammar is the designer's).

The meaning of a watch text then depends on the shape of the model's metamodel: σ names for Petri and DCN (as
today), the program's variable names and `at(...)` for `opsem`. One model has one profile, so there is no ambiguity.

### 3.5 nuXmv invocation (H5: falsified)

- Browser paths only: `SimulationPanel.tsx:870-877` «Export to nuXmv…» (`downloadText`) and `:880-910`
  «Load counterexample…» (a pasted text through `scenarioFromCounterexample`).
- nuXmv is spawned in tests (`tiny2.oracle.test.ts:146-158`, `spawnSync(bin, ['-source', cmd], ...)`, binary
  `process.env.NUXMV ?? join(homedir(), '.local/bin/nuXmv')`) and in `frontend/scripts/oracle/smv-nuxmv.mjs`
  (`:39` `const CHECK_COMMANDS = ['set default_trace_plugin 1', 'go', 'check_fsm', 'check_invar', 'check_ltlspec', 'check_ctlspec', 'quit'];`).
- No server path: `vite.config.ts:52-58` has no middleware; `cloudflare-worker/src/index.ts:1-12` is an AI proxy
  (Anthropic, Gemini); `nginx-microservices.conf:14-47` routes `persistance`, `collaborative`, `memorec`, no checker.
- Absence search, **measured**: the non-test `.ts`/`.tsx` files of `frontend/src` naming nuXmv, piped into
  `command grep -ln "fetch(\|child_process\|XMLHttpRequest\|WebSocket"`: 0 files. Positive control through the same
  chain with `import`: 24 files. `command grep -c "fetch(\|spawn"` on `simBridge.ts`, `SimulationPanel.tsx`,
  `olSmvExport.ts`: 0 each; control `command grep -c import simBridge.ts`: 56.

### 3.6 Proposed bridge

A local helper, Node built-ins only (`node:http`, `node:child_process`; no new dependency, Rule 4):
- listens on `127.0.0.1` only, one port, CORS for `http://localhost:*` and `http://127.0.0.1:*`, as the worker does;
- `POST /check` takes `{ smv, checks: ['invar','ltl','ctl'] }`, caps the body (say 2 MB), writes the `.smv` and **its
  own** command file (`set default_trace_plugin 1`, `go`, the `check_*` asked, `quit`), so the browser never sends
  nuXmv commands; runs with a timeout and kills the process on it; returns `{ exit, stdout, stderr, ms, version }`;
- `GET /health` returns the nuXmv version or why it is missing; binary from `$NUXMV`, else `~/.local/bin/nuXmv`, else
  the PATH, as the oracle script and the tests resolve it;
- the browser parses the output with the pure modules of L-A, so the parsing is tested without nuXmv.
When `/health` fails the panel says so and offers the existing Export and Load path. A deployed Jjodel keeps that
fallback until a server-side checker is decided (question 4).

## 4. The three commands for Tiny, as proposed

- **Run** (modelOpsem only): Reset as today (Ask opens «Initial values», Random draws), then steps until Terminated,
  Deadlock or Halted, or a cap (10 000 steps), breakpoints ignored, a choice list under Ask stops it (Tiny is
  deterministic). Shows the final state in Watch and on the text, and «Terminated at step 7». The trace is kept: the
  slider and step back inspect it, which is Debug.
- **Debug**: today's Reset, Step, Step back, Play, slider, plus watches evaluated on the OL state: line breakpoints
  (`at("<M1 id>")`, toggled in the Text tab's gutter), conditional breakpoints (`at(...) and b == 0`), invariants.
  Symbolic mode: «Can this be reached when …?» on a statement builds the negated invariant, sends it through the
  bridge, and on «reachable» saves the witness as a scenario and replays it (R-SIM-154 path); on «unreachable» says
  «No run reaches it».
- **Verify**: the model's `invariant`, `ltl` and `ctl` watches as one list with verdicts. Check sends one `.smv` with
  all of them; a false one carries «Open in Debug» (the counterexample saved as a scenario and replayed). After every
  edit of the program or the semantics (the parts `runSignature` folds), the list is marked stale and checked again
  after a debounce when the bridge is up. Acceptance on both forms: `F (pc = done & a = b)` true on `gcd`/`gcd2`,
  false on `gcd_free`/`gcd2_free` with a lasso counterexample that replays in Debug.

## 5. Phase 2 lanes (disjoint file sets, in order)

**L-A, the pure core and the bridge** (no UI; can start once P-2026-12-06-2337 has merged, since it may touch the
shared parser module that `olVerify.ts` imports):
- `frontend/src/model/opsem/opsemProps.ts` (new): property text to `OlSpec` over the program's variables, `at("<id>")`,
  `done`, `halted`; temporal skeleton `G F X U AG AF AX EG EF EX`, `implies` (not `->`, which JjTL owns, CLAUDE.md
  §12.6); `reachQuery(at, cond)` as the negated invariant; the evaluation of an opsem watch on an OL state.
- `frontend/src/model/objectLayer/olVerify.ts` (new): program plus specs to the exported `.smv`; the check list;
  nuXmv output to one verdict per user property, by kind in file order after `!halted` and the W6 obligations, with
  its trace through `parseSmvTrace`.
- `frontend/src/model/simulation/watchCodec.ts`: kinds `ltl`, `ctl`.
- `tools/nuxmv-bridge/bridge.mjs` (new), `tools/nuxmv-bridge/test/bridge.test.mjs` (new, a fake binary).
- `frontend/package.json`: script `nuxmv:bridge` only.
- Tests: `frontend/src/model/opsem/__tests__/opsemProps.test.ts`, `frontend/src/model/objectLayer/__tests__/olVerify.test.ts`
  (new, on recorded nuXmv output fixtures), `frontend/src/model/simulation/__tests__/watchCodec.test.ts`.

**L-B, the panel** (after P-2026-12-06-2336 merges; same files):
- `frontend/src/components/editor-v2/sim/SimulationPanel.tsx`: the Run / Debug / Verify vocabulary under `modelOpsem`,
  Run, the Verify list, the handler of the reach-query event.
- `frontend/src/components/editor-v2/sim/simBridge.ts`: `runToEnd`; the OL branch of `watchResults`; the
  orchestration of a check and of a query (program, specs, bridge result, scenario).
- `frontend/src/components/editor-v2/sim/nuxmvClient.ts` (new): `/health`, `/check`, timeout, fallback message.
- `frontend/src/components/editor-v2/sim/SimVerifyList.tsx` and `.scss` (new).
- `frontend/src/components/editor-v2/sim/SimWatchesModal.tsx`: the two new kinds, the opsem wording.
- `frontend/src/components/editor-v2/sim/simulation-panel.scss`.
- `frontend/src/events/registry.ts`: one event, the Text tab's reach query.
- `frontend/src/components/editor-v2/sim/__tests__/simRunDebugVerify.test.ts` (new).

**L-C, the Text tab** (after P-2026-12-06-2335 merges; it owns `TextualTab.tsx` now):
- `frontend/src/codegen/textual/ui/TextualTab.tsx`: gutter breakpoints (write `runWatches` through `watchesPatch`),
  the «Can this be reached when…?» action dispatching L-B's event, the breakpoint glyphs.
- `frontend/src/codegen/textual/ui/TextualTab.scss`.
- `frontend/src/codegen/textual/ui/textDebug.ts` (new, pure): line to statement id through the carried spans, the
  breakpoint list edits; `frontend/src/codegen/textual/ui/__tests__/textDebug.test.ts` (new).

Each lane is above Rule 19's five files; the lists above are for the GO to accept in advance. No lane touches the
critical zone of CLAUDE.md §3.1 (`problems/`, sync, VersionFixer, DV): no VersionFixer step, the bag key is additive.

## 6. Dependencies and risks

- R1. The first-false-verdict selection (§3.3) loads the wrong trace whenever `!halted` or a W6 obligation fails
  before a user property. L-A reads verdicts per property; `parseCounterexample` stays for the paste dialog.
- R2. Watches are silent on OL runs (§3.2). Until L-B, a breakpoint saved on an opsem model does nothing, silently.
- R3. Not measured: whether the M1 model's bag (`runWatches`, `simScenarios`) survives a text apply under R-TXT-77
  (the model element is kept, its objects are patched). L-A's first probe should check it; if the bag were rebuilt,
  properties would be lost on every edit.
- R4. Labels like `while #1` shift on edits; stored breakpoints and queries use the M1 id, the label is display only.
- R5. The bridge runs a binary on browser input: 127.0.0.1 only, origin allow-list, command file written by the
  bridge, body cap, timeout and kill. nuXmv's model language has no shell escape that the bridge's commands reach.
- R6. Cost per edit: Tiny form 2 has 1984 reachable states with free `a`, `b` (`tiny2.oracle.test.ts:199`,
  `GCD2_FREE_STATES = 1984`, measured by that test, not here); wider ranges grow fast. Timeout plus «no verdict in N s».
- R7. CTL: nuXmv gives a counterexample only for some CTL formulas; a false CTL property may come with a verdict and
  no trace.
- R8. `check:codegen-lazy`: `model/opsem/` loads behind the code generation flag (`SimulationPanel.tsx:164-183`);
  `opsemProps.ts` must be reached by dynamic import from the panel, like `loadOlDeps`.
- R9. Lane overlap: P-2026-12-06-2335 (`TextualTab.tsx`, `semanticsDrafts.ts`), P-2026-12-06-2336 (`SimulationPanel.tsx`,
  `SimInspector.tsx`, scss), P-2026-12-06-2337 (oracle tests and the shared parser module). Hence the order above.
- R10. Licence: nuXmv is distributed as a binary for non-commercial use; a deployed checker needs its own decision.

## 7. Questions

1. Property syntax: JjEL atoms over the program's variable names (`b == 0`), `at("<id>")` stored and shown as its label, temporal operators `G F X U` and `AG … EX`, `implies` instead of `->`?
   Recommended: yes, as listed; it keeps JjEL as the atom language and leaves `->` to JjTL.
2. Store properties in `runWatches` with two new kinds, or in a new key `runProperties`?
   Recommended: `runWatches`, as R-SIM-137 intended: an invariant written once is a Debug stop and a Verify obligation.
3. The bridge: a local Node helper on 127.0.0.1, a Vite dev-server middleware, or a server microservice?
   Recommended: the local helper (`tools/nuxmv-bridge/`), which serves the dev server and the 3001 release alike; export and paste stay as the fallback.
4. A deployed Jjodel: offer Verify through a server-side nuXmv?
   Recommended: not in Phase 2; hosted Jjodel keeps export and paste until the licence is checked.
5. Run with free variables under Ask: ask first, then run to the end, breakpoints ignored?
   Recommended: yes; Debug is the command that stops.
6. The panel's wording under `opsem`: a segmented Run | Debug | Verify in the header, the closed chip reading «Run»?
   Recommended: yes; the Petri and DCN faces keep «Simulation».
7. Re-check after every edit: automatic with a debounce, or on demand with a stale mark?
   Recommended: automatic, 1.5 s debounce, only while the bridge answers; otherwise the verdicts are marked stale.
8. Register the Phase 2 decisions as provisional R-SIM rows (one per lane), or one row now for the vocabulary?
   Recommended: one provisional row per lane, as R-SIM-152..154 were.
