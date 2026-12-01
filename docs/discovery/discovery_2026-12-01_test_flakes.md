# Discovery: the three vitest files red at import, `contextCeiling.test.ts`, and the load-sensitive tests

- Prompt-ID: P-2026-12-01-1227 (chat C-2026-12-01-1207)
- Prompt: `docs/prompts/claude_2026-12-01_1227_prompt_test_flakes_discovery.md`
- Session: `ae0d07bb-5585-4ce8-bd0f-f0f245c23dca`
- Tree: `/Users/alfonso/jjodel-w-flakes`, branch `test-flakes-disc`, HEAD `570b4485a`
- Executor: Opus 5.5 (`claude-opus-5-5`)
- Scratch: a temporary detached worktree `/tmp/flk-pre` (moved across commits, never committed, removed at the end); no edit under `frontend/src` or `frontend/scripts` of this tree.

This report is a set of hypotheses with evidence, not a reference. Whoever acts on it rereads the files.

Every run below carries the 1/5/15-minute load average taken by `uptime` just before it. "Measured" means a run in this phase on HEAD `570b4485a` unless another commit is named; "read" means a file or a log.

## 0. Answer in brief

1. **The three red files** are `src/jjscript/__tests__/context-binding.test.ts`, `src/jjtl/__tests__/ai-prompt-sanitization.test.ts`, `src/utils/__tests__/UDComparator.test.ts`. All three die on `ReferenceError: window is not defined` in the `environment: 'node'` bench, each by a different road:
   - `UDComparator`: a top-level side effect in `src/utils/PerformanceMetrics.ts:220`. Red since birth (`dae519413`, 2026-01-30). **And it is not a vitest suite**: with the import fixed it fails on `No test suite found` (measured). Fix: guard the side effect (1 line) and wrap the console runner in one vitest `test` (measured green, 1 test).
   - `ai-prompt-sanitization`: `AIMatcher` imports three pure helpers from `components/common/ProviderModelSelector.tsx`, which drags `SettingsModalContext` → `UnifiedSettingsModal` → monaco. Green at birth (`72d4e88a7`, 2026-03-22), red at `043f75cc4` (2026-04-21) and ever since; the exact first bad commit is not pinned (bisect stopped at the step limit, §1.3). Fix: move the three helpers to a UI-free module (measured: with the chain cut, 12/12 green).
   - `context-binding`: the in-file `window` stub cannot work, because ES `import`s are hoisted above it; and even a hoisted stub only moves the crash (`location.href`, then `HTMLElement` in `redux/reducer/reducer.ts:1533` through the `joiner` barrel). The executor does not load in the node bench. Fix: extract the context construction and the singleton-rebuild rule from `executor.ts` into a pure module and test that (the `nameLookup.ts` pattern of CLAUDE.md §5); not measured.
2. **`contextCeiling.test.ts`** is not a flake: it was deterministic, red whenever the session exported a non-zero `JJODEL_LANE_LOG_FROM` (lane continuations), and it is fixed on the trunk by `69628b86f` (2026-11-26). Measured: 10/10 green alone, 3/3 green under a parallel full vitest (load 43-48); the pre-fix test file is red with `JJODEL_LANE_LOG_FROM=4096` and green with `0` (positive control). No merge lane of the last 14 days failed on it. Nothing left to fix; the ticket can be closed.
3. **Load-sensitive tests**: the merge gates of the last 14 days (67 merge lanes, 39 with at least one red line) fail on two families. (a) Chromium suites: `irSelectionRing.test.ts` (18 lanes) and `irCollapsedRender.test.ts` (15 lanes), on `Hook timed out in 10000ms` in `beforeAll` (`chromium.launch()`) and `afterAll` (`browser.close()`), which run at vitest's default 10 s hook timeout: `vitest.config.ts` sets `testTimeout: 15000` and no `hookTimeout`. (b) Wall-clock assertions: `tolerant.test.ts:270` (`ms < 1000`, single shot, 6 lanes, up to 6415 ms) and `languageService.test.ts:325` (best of 7 under 50 ms, 4 lanes; measured red at load 50 in this phase, 62.2 ms). Proposal: a separate `test:perf` run for the wall-clock asserts plus an explicit `hookTimeout` for the Chromium suites (§3.4).

## Hypotheses under test

| # | Hypothesis | Verdict |
|---|-----------|---------|
| H1 | The three red-at-import files fail because `joiner` does not load under vitest. | **Partly.** Two of three: `context-binding` through the `joiner` barrel (and monaco), `ai-prompt-sanitization` through a UI component and monaco. `UDComparator` is a one-line top-level side effect unrelated to `joiner`. |
| H2 | They share one root cause and one fix. | **Falsified.** Three causes, three fixes; one of the three (`UDComparator`) is also not a test suite at all. |
| H3 | `contextCeiling.test.ts` fails intermittently by timing or load. | **Falsified.** Deterministic on an inherited env var; fixed by `69628b86f`. |
| H4 | The load-sensitive failures in merge gates are wall-clock budgets. | **Partly.** The largest group (33 lane-failures) is Chromium hook timeouts at the 10 s default, not an assertion on a measured duration. Wall-clock asserts account for 10. |

## 1. Item 1: the three files red at import

### 1.1 The error, measured

Load 36.77 / 21.58 / 24.55, a parallel full vitest of lane P-2026-12-01-1538 running. `npx vitest run` on the three files, log `.agent-logs/imp3-20261201-154107.log`:

```
 FAIL  src/jjscript/__tests__/context-binding.test.ts [ src/jjscript/__tests__/context-binding.test.ts ]
 FAIL  src/jjtl/__tests__/ai-prompt-sanitization.test.ts [ src/jjtl/__tests__/ai-prompt-sanitization.test.ts ]
ReferenceError: window is not defined
 ❯ ../../jjodel/frontend/node_modules/monaco-editor/esm/vs/base/browser/window.js:14:27
 FAIL  src/utils/__tests__/UDComparator.test.ts [ src/utils/__tests__/UDComparator.test.ts ]
ReferenceError: window is not defined
 ❯ src/utils/PerformanceMetrics.ts:220:2
 Test Files  3 failed (3)
      Tests  no tests
```

These are the same three named by CLAUDE.md §17 («three files fail at import with `ReferenceError: window is not defined`»). The bench is `frontend/vitest.config.ts:14` `environment: 'node',`; no `jsdom` or `happy-dom` in `node_modules` (`ls` of both: «No such file or directory»).

The merge lanes read in §3.2 confirm them as the constant: `UDComparator` in 39 lane-lines, the other two in 38 each (read, `/tmp/flk_fails.txt` built from the `log.jsonl` of the merge lanes).

### 1.2 `UDComparator.test.ts`

- Cause, read: `src/utils/PerformanceMetrics.ts:219-220`
  ```
  // Expose globally for debugging
  (window as any).PerformanceMetrics = PerformanceMetrics;
  ```
  imported by `src/utils/UDComparator.ts:11` `import { PerformanceMetrics } from './PerformanceMetrics';`.
- Second cause, read and measured: the file is a browser-console script, not a vitest suite. `src/utils/__tests__/UDComparator.test.ts:4-6` «Run these tests in the browser console or with Jest if configured. To run in console: window.runUDComparatorTests()»; `:51` `export function runTests(): { passed: number; failed: number } {`. A search for `describe(`/`it(`/`test(` at line start counts 0 (positive control: the same `grep -c` pattern style finds the `it(` lines of `context-binding.test.ts`). With the `PerformanceMetrics` line guarded in scratch, vitest reports `Error: No test suite found in file .../UDComparator.test.ts` (load 26.38).
- Since when, measured: red at its birth commit `dae519413` (2026-01-30, the commit that creates both the test and `PerformanceMetrics.ts`): `Failed to load custom "defines": window is not defined` (load 45.14).
- Smallest fix, measured in scratch (load 21.63, `Tests 1 passed (1)`): 2 files.
  - `src/utils/PerformanceMetrics.ts:220`: `if (typeof window !== 'undefined') (window as any).PerformanceMetrics = PerformanceMetrics;`
  - `src/utils/__tests__/UDComparator.test.ts`: append one vitest `test` that asserts `runTests().failed === 0`.
  The wrapped test pins only "no console assertion fails"; the console runner's `assertTrue` returns booleans and logs, so a failing case would be named only in stdout. Converting the cases to individual `it`s is the larger alternative.

### 1.3 `ai-prompt-sanitization.test.ts`

- Chain, measured with a probe that imports each candidate module alone in the node bench (scratch, HEAD):
  ```
  PROBE OK  jjtl/types/suggestions
  PROBE OK  services/PromptService
  PROBE OK  services/ai
  PROBE OK  events/registry
  PROBE ERR contexts/SettingsModalContext :: window is not defined
  PROBE ERR components/common/ProviderModelSelector :: window is not defined
  PROBE OK  jjtl/views/MetamodelTreeView
  ```
  `src/jjtl/services/AIMatcher.ts:12` `import { isProviderId, preferredModelId, preferredProviderId } from '../../components/common/ProviderModelSelector';` → `src/components/common/ProviderModelSelector.tsx:2` `import { useSettingsModalSafe } from '../../contexts/SettingsModalContext';` → `src/contexts/SettingsModalContext.tsx:8` `import { UnifiedSettingsModal, SettingsSection } from '../components/settings/UnifiedSettingsModal';` → … → monaco `window.js:14`. The path from `UnifiedSettingsModal` to monaco was not traced file by file.
- The three helpers are pure over `services/ai`, read at `ProviderModelSelector.tsx:32-57`, e.g. `:41-45`
  ```
  export function preferredProviderId(feature: AIFeature): ProviderId {
      const stored = FeaturePreferenceStore.get(feature)?.providerId;
      if (isProviderId(stored)) return stored;
      return registry.enabled()[0]?.name ?? PROVIDER_IDS[0];
  }
  ```
- Chain confirmed as the only blocker, measured: in scratch, a `vi.mock('../../components/common/ProviderModelSelector', …)` with the three helpers stubbed turns the file to `Tests 12 passed (12)` (load 9.34).
- Since when, measured:
  - `72d4e88a7` (2026-03-22, birth): green, `Tests 12 passed (12)` (load 40.02).
  - `043f75cc4` (2026-04-21), `82d4bf683`, `966909058`: red, `window is not defined` (load 46.7-46.9).
  - `cc78e8e3f^` = `4ff4a2544` (2026-11-03): red. So `cc78e8e3f` (#196 L3, which introduced today's `ProviderModelSelector` import) did not break it: it replaced an older chain (at `4ff4a2544`, `AIMatcher.ts:9` `import { AIProviderService } from '../../services/AIProviderService';`) with a new one.
  - A `git bisect --first-parent 043f75cc4 72d4e88a7` ran 12 steps, 11 of them `skip` (the test file is absent on that first-parent line), and was stopped and reset: it exceeds the 10-step limit of the prompt and did not converge. The first bad commit lies in `72d4e88a7..043f75cc4` (5467 commits, 83 first-parent) and is **not pinned**. It does not affect the fix, which targets today's chain.
- Smallest fix, 3 files: move `isProviderId`, `preferredProviderId`, `preferredModelId` into a UI-free module (proposal: `src/components/common/providerPreference.ts`, which keeps the `services/ai` boundary of CLAUDE.md §16 intact), re-export them from `ProviderModelSelector.tsx` under the same names (Rule 2), and point `AIMatcher.ts:12` at the new module. Not measured as written; the mock above measures the equivalent cut.

### 1.4 `context-binding.test.ts`

- Cause 1, read: `src/jjscript/__tests__/context-binding.test.ts:15-20`
  ```
  if (typeof (globalThis as any).window === 'undefined') {
      (globalThis as any).window = globalThis;
  }

  import { describe, it, expect } from 'vitest';
  import { JjScriptExecutor, getExecutor } from '../executor/executor';
  ```
  The comment at `:12` says «MUST run BEFORE the executor import below», but ES `import` declarations are hoisted and evaluated before any statement of the module, so the stub always runs after `executor` has loaded. The stub never worked.
- Cause 2, measured in scratch, each attempt on HEAD:
  | Attempt | Result |
  |---|---|
  | stub moved to a side-effect module imported first | `TypeError: Cannot read properties of undefined (reading 'href')` in `monaco-editor/esm/vs/base/browser/dom.js:1056` (load 26.38) |
  | `vi.mock('../../joiner', …)` | `No "BasicReactOwnProps" export is defined on the "../../joiner" mock`, from `src/components/forEndUser/ContextMenu.tsx:11` (load 19.08) |
  | `vi.mock('monaco-editor/esm/vs/editor/editor.main')` + `@monaco-editor/react` | `window is not defined` at `src/joiner/types.ts:192` (load 13.32) |
  | the same + `vi.hoisted` window stub | `ReferenceError: HTMLElement is not defined` at `src/redux/reducer/reducer.ts:1533`, through `src/joiner/index.ts:216` and `src/jjscript/executor/utils.ts:7` (load 12.37) |

  The executor imports the barrel directly: `src/jjscript/executor/executor.ts:48` `import { store } from '../../joiner';`, and `src/jjscript/executor/utils.ts:7` `import { DUser, L, LUser, LProject, LModel, store, LPointerTargetable, LModelElement, DState, GObject } from '../../joiner';`; the barrel loads monaco at `src/joiner/index.ts:29` `import * as monaco_ from 'monaco-editor/esm/vs/editor/editor.main';`. The other tests that touch the JjScript executor mock it away instead, e.g. `src/components/Jodie/__tests__/jjscriptConsoleMultiline.test.ts:5` «The jjscript barrel does not import in the bench (`window is not defined`), so it is mocked».
- Since when, measured: red at its birth commit `966909058` (2026-04-22), `window is not defined` (load 40.02).
- Smallest fix, 3 files, not measured: extract from `src/jjscript/executor/executor.ts` the construction of the `ExecutionContext` (`:61` constructor) and the singleton-rebuild predicate of `getExecutor` (`:437-453`, «The singleton is invalidated when ANY of `projectId`, `targetMetamodelId`, …» at `:429`) into a pure module, e.g. `src/jjscript/executor/executorContext.ts`, that the executor uses; rewrite `context-binding.test.ts` against that module. Alternatives: a DOM environment (`happy-dom`/`jsdom`) is a new dependency (Rule 4) and the stack above suggests the barrel would need more than a DOM shim; a source-text test is ruled out by CLAUDE.md §5.

## 2. Item 2: `contextCeiling.test.ts`

- Where: `frontend/scripts/hooks/__tests__/contextCeiling.test.ts` (357 lines), the subprocess test of `frontend/scripts/hooks/context-ceiling.mjs`. The failing case is `:229` `test('kills "transcript_path wins over JJODEL_LANE_LOG": the lane log above soft fires over a transcript below', …)`, asserting `:233` `expect(r.decision).toBe('deny');`.
- Failure message, measured on the pre-fix file (`69628b86f^`, scratch, load 34.02) with `JJODEL_LANE_LOG_FROM=4096`:
  ```
  AssertionError: expected null to be 'deny' // Object.is equality
        Tests  1 failed | 31 passed (32)
  ```
  The same pre-fix file is green with `JJODEL_LANE_LOG_FROM=0` (this lane's value) and with the variable unset (load 27.97, 32/32 each).
- Cause, read: the ticket of 2026-11-21 (`docs/log-inbox/multi-tab.md:741-744`) «`run()` resets `JJODEL_LANE_LOG` but not `JJODEL_LANE_LOG_FROM` … `context-ceiling.mjs:265` then scopes the lane log to the session and offset». `context-ceiling.mjs:265` `const scoped = source === env.JJODEL_LANE_LOG && env.JJODEL_LANE_LOG_FROM !== undefined;`. Category: shared state (inherited environment), not timing, order or wall clock.
- Already fixed, read: `69628b86f` (2026-11-26) «fix(hooks): isolate fixture continuation offsets (P-2026-11-26-2310)»; today's `run()` at `contextCeiling.test.ts:66-73` saves, deletes and restores `process.env.JJODEL_LANE_LOG_FROM` around `runScript`, and `:236-244` adds the case with an inherited `4096`.
- Runs on HEAD, measured:
  | Run | Load (1/5/15) | Result |
  |---|---|---|
  | alone 1-10 | 4.90 → 21.76 (1-min) | 33/33 each, 4.96-9.81 s |
  | under a parallel full vitest (lane P-2026-12-01-1538, 4 vitest processes), 1-3 | 43.39, 48.41, 47.64 | 33/33 each, 8.50-9.80 s |
  | alone with `JJODEL_LANE_LOG_FROM=4096` | 34.02 | 33/33 |

  The prompt's «load under 20» held for runs 1-9; run 10 started at 21.76 because another lane's suite began. Failures: 0 of 13.
- Merge gates, read: a `grep -E 'FAIL +scripts/hooks/__tests__/contextCeiling'` over the `log.jsonl` of the 67 merge lanes since 2026-11-17 finds none. Positive control, the same grep over `P-2026-11-2*/log.jsonl` finds `P-2026-11-20-1610`, `P-2026-11-20-1632`, `P-2026-11-20-2310` (the non-merge lanes of the ticket), and over `P-2026-11-3*`/`P-2026-12-*` only this lane (its own pre-fix control run).
- Smallest fix: none left. Close the ticket.

## 3. Item 3: load-sensitive tests

### 3.1 Inventory: wall-clock budgets and timeouts under 30 s in `frontend/src`

Search: `grep -rlE "performance\.now|Date\.now"` over `src` test files (19 files), then the duration assertions in each; `grep` for `}, N);` and `timeout:` forms. Global: `frontend/vitest.config.ts:17` `testTimeout: 15000,`, no `hookTimeout` (whole file read, 20 lines), so hooks run at vitest's default 10 000 ms.

| File:line | Budget | Shape | Red in merge gates (14 d) |
|---|---|---|---|
| `src/codegen/textual/__tests__/tolerant.test.ts:270` | `expect(ms).toBeLessThan(1000)` | single shot, 12 001 objects; comment «A guard against a blow-up, not a budget.» | **6 lanes** (1109-6415 ms) |
| `src/codegen/textual/__tests__/languageService.test.ts:325` | parse + analysis `< 50` ms | best of 7, 1 000 objects | **4 lanes** (51.9-57.8 ms); measured red here at load 50.42: «parse 43.2 ms, analysis 19.0 ms: expected 62.19… to be less than 50» |
| `src/codegen/textual/__tests__/languageService.test.ts:336` | analysis `< 1000` ms | best of 7, 6 000 objects, test timeout 60 s | 0 |
| `src/codegen/textual/__tests__/tolerant.test.ts:252` | parse `< 50` ms | best of 7, 1 001 objects | 0 |
| `src/codegen/textual/__tests__/outline.test.ts:243`, `:247` | outline `< 10` ms, rows `< 4` ms | `least` (best of N) | 0 |
| `src/components/editor-v2/viewpoint/ir/__tests__/omitSelfMeaning.test.ts:92` | per call `< 1` ms | read, shape not checked | 0 |
| `src/jjtl/__tests__/circular-refs.test.ts:92` | `elapsed < 5000` | single shot | 0 (1 lane-line on the file, not on this assertion) |
| `src/components/Jodie/__tests__/conversationDeadline.test.ts:52` | `Date.now() - t0 < 1000` | single shot | 0 |
| `src/jjscript/executor/__tests__/settleInFlight.test.ts:102`, `:115` | `< 500` ms; test timeout 5000 | single shot | 0 |
| `src/components/editor-v2/hooks/__tests__/instantiate.test.ts:1001` | `≤ 8050` | read, fake or real clock not checked | 0 |
| `src/codegen/runner/__tests__/runner.test.ts:211` | `≥ 35` ms (lower bound) | not load-sensitive in this direction | 0 |
| Chromium: `src/components/editor-v2/nodes/__tests__/irSelectionRing.test.ts:126-130` | `beforeAll` `chromium.launch()`, `afterAll` `browser.close()` at the 10 s default | | **18 lanes** |
| Chromium: `src/components/editor-v2/nodes/__tests__/irCollapsedRender.test.ts:250-251` | the same | | **15 lanes** |
| Chromium: `src/components/editor-v2/viewpoint/ir/__tests__/irOmitSelfEdit.test.ts:108-126` | `beforeAll` 60 000; `afterAll` at the 10 s default | | 5 lanes on the file (none matched by test name) |

`src/jjel/__tests__/deadline.test.ts` uses a busy-wait helper and `Date.now() + 60_000` deadlines (`:21-22`, `:62`): budgets are internal to the code under test, not asserted against the wall clock of the test; not classified as load-sensitive.

### 3.2 Merge gates of the last 14 days, read

Source: the `log.jsonl` of every lane under `~/.jjodel-lanes/` since `P-2026-11-17` whose `prompt.txt` names a `prompt_merge_*` file: 67 lanes; 39 have at least one `FAIL <file>` line. Counts are per lane, not per run: one lane log can hold several vitest runs (a gate and a rerun of the file alone), and a `FAIL` line quoted back in prose counts too.

| Test | Lanes | Message |
|---|---|---|
| the three files of §1 | 38-39 | `window is not defined` |
| `irSelectionRing.test.ts` | 18 | `Hook timed out in 10000ms` (`beforeAll`/`afterAll`) |
| `irCollapsedRender.test.ts` | 15 | the same |
| `tolerant.test.ts` «six times the objects…» | 6 (11-29-0853, 11-29-0854, 11-30-1206, 11-30-1725, 11-30-2156, 12-01-1221) | `expected 1116.27 / 1276.69 / 1665.26 / 6415.71 / 1109.10 to be less than 1000` |
| `languageService.test.ts` «1,000 objects…» | 4 (11-30-1206, 11-30-1342, 11-30-1725, 11-30-2318) | `expected 56.73 / 57.84 / 51.86 to be less than 50` |
| `scripts/hooks/__tests__/laneRun.test.ts`, `laneTracking.test.ts`, … | 1-2 each | `Test timed out in 15000ms` (subprocess spawns; e.g. P-2026-11-28-1613: «22 Error: Test timed out in 15000ms») |
| `scripts/gates/__tests__/docsDigest.test.ts`, `decisionsQuery.test.ts` | 2 each (11-19-1821, 11-28-1603) | live-register thresholds («at least 439 rows»), data-dependent, not load |

The loads of those gate runs are not in the logs I read; the `as-custom` figure (load 59) comes from the prompt. `scripts/hooks` and `scripts/gates` are outside `frontend/src` and listed only to complete the picture.

### 3.3 Reading

- The Chromium family is the largest and is not a duration assertion: the 10 s hook default is what times out, on `chromium.launch()` and `browser.close()` under load. `irOmitSelfEdit.test.ts` already raised its `beforeAll` to 60 000 and is the quietest of the three.
- `tolerant.test.ts:270` is the noisiest assertion and the one its own comment calls «not a budget»: it is single-shot, unlike `:252` and `languageService.test.ts:325`, which take the best of 7. Its real guard is the lookup count at `:267-268`, which load cannot move.
- `languageService.test.ts:325` already takes the best of 7 and still fails above load ~50: at that load no single run gets a quiet window.

### 3.4 Proposal, with trade-offs

| Option | What | For | Against |
|---|---|---|---|
| A. Separate `test:perf` | Wall-clock assertions in their own files (or tagged), excluded from `npm run test` and the merge gate; run by hand or by a nightly lane at low load. | The gate measures behaviour only; perf numbers are taken when they mean something. | A perf regression is no longer caught at merge; someone must run it. Touches `vitest.config.ts`/`package.json` and the gate. |
| B. Load-aware budget | Scale the budget by `os.loadavg()[0] / os.cpus().length`, or skip-with-note above a threshold. | Stays in the gate; catches gross regressions. | Load is a proxy for contention, sampled once; the scaled budget weakens the test exactly when it runs; a skip counts as a pass. |
| C. Retry | `retry: N` on the affected files. | Smallest change. | Hides real flakes, multiplies time under load, and the prompt's NON FARE rules it out for this phase; a perf test that passes on the 3rd try measures the luck of the try. |
| D. (Chromium) explicit hook timeout | `hookTimeout` on the Chromium suites (as `irOmitSelfEdit` does for `beforeAll`), or globally in `vitest.config.ts`. | Addresses the largest family directly; no behaviour change. | A global value lengthens the wait of every hung hook. |

Recommended: D for the three Chromium files (per file, 60 s on `beforeAll` and `afterAll`); turn `tolerant.test.ts:270` into a best-of-N or drop it in favour of the lookup count it backs up; move `languageService.test.ts:325`, `tolerant.test.ts:252` and the `outline.test.ts` budgets to A. B and C are not recommended.

## 4. Files read

`frontend/vitest.config.ts`; `frontend/package.json` (scripts, vitest); `frontend/src/jjscript/__tests__/context-binding.test.ts:1-50`; `frontend/src/jjscript/executor/executor.ts` (imports, `:61`, `:305`, `:429-453`, grep); `frontend/src/jjscript/executor/utils.ts:1-10`; `frontend/src/jjtl/services/AIMatcher.ts` (imports, on HEAD and on `4ff4a2544`); `frontend/src/components/common/ProviderModelSelector.tsx:1-60`; `frontend/src/contexts/SettingsModalContext.tsx` (imports); `frontend/src/joiner/index.ts:27-33`; `frontend/src/utils/__tests__/UDComparator.test.ts:1-12, 48-63, 260-275`; `frontend/src/utils/UDComparator.ts:11`; `frontend/src/components/Jodie/__tests__/jjscriptConsoleMultiline.test.ts` (grep); `frontend/scripts/hooks/__tests__/contextCeiling.test.ts:1-80` and grep; `frontend/scripts/hooks/context-ceiling.mjs:248, 265-266`; `frontend/src/codegen/textual/__tests__/tolerant.test.ts:236-283`; `frontend/src/codegen/textual/__tests__/languageService.test.ts:305-338`; the timing lines of the files in §3.1 (grep); `docs/log-inbox/multi-tab.md:741-744`; `~/.jjodel-lanes/P-*/{prompt.txt,log.jsonl}` of the merge lanes since 2026-11-17 (read-only grep).

## 5. Risks

- The §1 fixes touch `src/jjscript/executor/executor.ts`, `src/components/common/ProviderModelSelector.tsx`, `src/utils/PerformanceMetrics.ts`: none is in the §3.1 critical zone. `executor.ts` is imported widely; the extraction must keep `getExecutor` behaviour identical (the three `getExecutor` cases of `context-binding.test.ts:36-55` are the spec).
- Once the three files go green, CLAUDE.md §17's known-failure sentence becomes stale and must be updated in the same lane (regenerating `AGENTS.md`, Rule 1c).
- The scratch measurements of §1 used `vi.mock` stand-ins for two of the three fixes; the real refactors are not measured.

## 6. Questions for Alfonso

1. Item 1, fix the three files in one code lane (6-7 files: `PerformanceMetrics.ts`, `UDComparator.test.ts`, a new `providerPreference.ts`, `ProviderModelSelector.tsx`, `AIMatcher.ts`, a new `executorContext.ts`, `executor.ts`, `context-binding.test.ts`) or in three? Recommended: three lanes, `UDComparator` first (2 files, measured), then `ai-prompt-sanitization`, then `context-binding`.
2. `UDComparator.test.ts`: wrap the console runner in one vitest `test`, or convert its cases to individual `it`s? Recommended: wrap now (measured green), convert later only if it starts failing.
3. `contextCeiling.test.ts`: close the 2026-11-21 ticket as fixed by `69628b86f`? Recommended: yes, with a closing entry citing this report.
4. Chromium suites: per-file `beforeAll`/`afterAll` timeouts of 60 s, or a global `hookTimeout` in `vitest.config.ts`? Recommended: per file, as `irOmitSelfEdit.test.ts` already does.
5. Wall-clock asserts: a separate `test:perf` run outside the merge gate (option A) for `languageService.test.ts:325`, `tolerant.test.ts:252` and `outline.test.ts:243/247`? Recommended: yes.
6. `tolerant.test.ts:270` (`ms < 1000`, single shot, 6 gate failures): drop it in favour of the lookup count at `:267-268`, or make it best-of-N? Recommended: drop it; the count is the guard its comment describes.
