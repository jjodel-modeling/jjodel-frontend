# Discovery — a DCN scenario replay that stops at step 1

- Prompt-ID: P-2026-11-29-0855 (`docs/prompts/claude_2026-11-29_0855_prompt_dcn_replay_discovery.md`)
- Chat: C-2026-11-27-2037; session `9ffc1bf0-3afa-4997-976b-fd330dc8bb03` (lane-run, unattended)
- Tree: `/Users/alfonso/jjodel-w-replay`, branch `dcn-replay`, HEAD `f0477b893`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- Lane: discovery, read-only. No tracked file changed except this report and its log entry.

This report is a set of hypotheses with evidence, not a reference. Whoever uses it rereads the real files.

## Goal

The ticket of P-2026-11-28-2025 (`docs/log-inbox/dcn.md`, «a DCN scenario does not replay, it diverges at step 1»): the crossing's ψ2 trace, saved as a scenario, replays to «Diverged at step 1: the choice ns.switch() + Aspect::Red is not offered», before and after a reload. Find where and why, check the other nuclei, and propose fixes.

## Hypotheses under test

- **H1** — the replay takes its choices from the generic net (`netStep.candidates`), while a DCN run steps through its nucleus. **Holds, but it is not enough on its own** (see H1b). Measured, F1 to F3.
- **H1b** — any DCN step with an active redefinition diverges. **Falsified.** On the drone fixture a step with the `Flying` redefinition active replays and passes. It diverges only when the **static** operation is not a raw candidate itself. In the crossing it is not, because `TrafficLight.switch()` has precondition `false` (spec §7.2). Measured, F2.
- **H2** — the cause is the label format (the redefinition suffix `+ Aspect::Red`). **Falsified.** The label is only how the message reads the stored selector. The comparison is by transition id, and the stored id is the right one. Measured, F1.
- **H3** — the replay starts from the wrong state. **Falsified.** The check runs at Reset (trace 0), the state the recording started from, and the same check passes there once it reads the nucleus. Measured, F1 and F4.
- **H4** — the reload is involved. **Falsified.** The divergence is the same before and after the reload (probe log of P-2026-11-28-2025, lines 669 and 671). The persistence check C-27 passes. Read from that log.
- **H5** — Petri nets and state machines replay through the same path without trouble. **Holds.** Measured on the state-machine shape. The Petri shape is covered by reading only (F5).

## Files read

- `/Users/alfonso/jjodel-w-replay/frontend/src/components/editor-v2/sim/simScenarios.ts` (whole file, 161 lines)
- `/Users/alfonso/jjodel-w-replay/frontend/src/components/editor-v2/sim/simBridge.ts`: lines 780-919 (`startDcnRun`, `runCandidates`), 1470-1490 (`explain`), 1666-1745 (`pressInput`, `playTick`), 1959-2004 (`press`)
- `/Users/alfonso/jjodel-w-replay/frontend/src/components/editor-v2/sim/simNucleus.ts` (whole file, 55 lines)
- `/Users/alfonso/jjodel-w-replay/frontend/src/model/simulation/dcn/dcnStep.ts`: lines 1-45 (module comment, via grep) and 325-398 (`groups`, `candidates`, `fusedStep`)
- `/Users/alfonso/jjodel-w-replay/frontend/src/components/editor-v2/sim/simCanvasState.ts`: lines 88-104 (`enabledElements`)
- `/Users/alfonso/jjodel-w-replay/frontend/src/components/editor-v2/sim/__tests__/simScenarios.test.ts`: lines 1-80, plus the `describe`/`it` index
- `/Users/alfonso/jjodel-w-replay/frontend/src/components/editor-v2/sim/__tests__/simBridge.test.ts`: lines 40-100 and 3160-3340 (the DCN drone fixture)
- `/Users/alfonso/jjodel-w-replay/frontend/scripts/probe/dcn-crossing-probe.ts`: lines 1-60 and 610-660
- `/Users/alfonso/jjodel-w-replay/frontend/scripts/probe/dcn-crossing-fixture.ts`: grep for `switch` (lines 14, 201-221)
- `/Users/alfonso/jjodel-w-replay/frontend/scripts/lane-run.mjs`: lines 1963-2050 (`probe`)
- `/Users/alfonso/.jjodel-lanes/P-2026-11-28-2025/probe-dcn-crossing-probe.log`: lines 573, 668-672 (grep)
- `/Users/alfonso/jjodel-w-replay/docs/log-inbox/dcn.md`: lines 1040-1110

## Measurements run in this phase (all on HEAD `f0477b893`)

- **M1, drone bench**: `/tmp/dcnreplay/replay.test.ts`, run with `npx vitest run --config /tmp/dcnreplay/vitest.config.ts` through `run-quiet`. Exit 0, 3 tests. The drone fixture of `simBridge.test.ts:3174-3248` is copied, and a third case gives the static `takeOff` the precondition `false`. Output is in `/tmp/dcnreplay/measure.jsonl`. The case also replays through a patched copy of `simScenarios.ts` (`/tmp/dcnreplay/simScenariosPatched.ts`, line 86 changed as in option A).
- **M2, crossing in the real app**: `/tmp/dcnreplay/crossing-replay-probe.ts`, a copy of `dcn-crossing-probe.ts` with one in-page measurement added after «replayed before the reload», then an early exit. It ran with `node frontend/scripts/lane-run.mjs probe /Users/alfonso/jjodel-w-replay /tmp/dcnreplay/crossing-replay-probe.ts --port 3188 --id P-2026-11-29-0855` and crops to `/tmp/dcnreplay/crops`: exit 0. The log is `~/.jjodel-lanes/P-2026-11-29-0855/probe-crossing-replay-probe.log`, line 87 (`REPLAY-DISCOVERY`). A first attempt exited 1 with `ERR_REQUIRE_ASYNC_MODULE` (the `/tmp` copy had no `"type":"module"`). It is fixed by `/tmp/dcnreplay/package.json` and has nothing to do with the subject. C-25 (ψ2) passed on the way, with the hit at step 27.
- **M3**: the existing `simScenarios.test.ts` through `run-quiet`: 1 file, 24 passed.

## Findings

### F1 — Where the replay diverges (measured, M2)

The stored step 1 of the crossing scenario, read from `idlookup[model]._state.runScenarios` and checked at Reset (trace 0):

| what | id | label (`candidateLabel`, live classification) |
|---|---|---|
| stored `event` = `selector` | `dcn-19z8vl6rsg8` (the static `TrafficLight.switch()` of `ns`, in the alphabet) | `ns.switch() + Aspect::Red` |
| what the replay looks for | `offered.includes('dcn-19z8vl6rsg8')` | — |
| offered by the generic net (`netStep.candidates`) | `dcn-67rdfd4vsg` only | `ns.switch() in Aspect::Red` |
| offered by the DCN nucleus (`d.nucleus.candidates`) | `dcn-19z8vl6rsg8` only | `ns.switch() + Aspect::Red` |

The static transition `dcn-19z8vl6rsg8` carries `guardSites: ["dcn-19z8vl6rsg8"]`, which is its precondition. Its three redefinitions `dcn-67rdfd4vsg` (Red), `dcn-ysf3xfhgr0` (Green) and `dcn-1i635yqwnn9` (Yellow) each carry `triggers: ["dcn-19z8vl6rsg8"]`. `checkScenarioStep` returns `the choice ns.switch() + Aspect::Red is not offered`, the C-26 text.

Sites:
- The comparison, `frontend/src/components/editor-v2/sim/simScenarios.ts:86-88`:
  > `const offered = candidates(run.net, { state: run.config.state, event: step.event }, reads.guards).candidates.map(c => c.transition);`
  > `return offered.includes(step.selector) ? null : \`the choice ${candidateLabel(run.net, step.selector, lookup)} is not offered\`;`
- The press, `frontend/src/components/editor-v2/sim/simBridge.ts:906-908`, the source the recorded selector came from:
  > `/** The candidates of a press on \`run\`: the DCN nucleus folds a redefinition into its invocation (R-DCN-22, report F3). */`
  > `return d ? d.nucleus.candidates(cfg, guards) : candidates(run.net, cfg, guards);`
- The fold, `frontend/src/model/simulation/dcn/dcnStep.ts:338` and `:349`:
  > `const key = policy === 'sync' ? DCN_SYNC_SELECTOR : m.redefines.get(c.transition) ?? c.transition;`
  > `return { ...cs, candidates: [...groups(cs).keys()].map(id => own.get(id) ?? { transition: id, unsafe: null }) };`

The nucleus offers the key of the group, the static operation's id. When the static operation is not a raw candidate itself, that id is made up (`own.get(id) ?? { transition: id, ... }`). The generic net then never lists it.

### F2 — Why (measured, M1 and M2)

The cause is the candidate source **combined with** a static operation that is never a raw candidate:

- Drone, `Flying` active, static `takeOff` unguarded: generic `[takeOff, Flying.takeOff]`, nucleus `[takeOff]`, recorded `takeOff`. Generic contains it, so the replay reads **Passed · 1 step**.
- Drone, `Ready` (no redefinition enabled): generic = nucleus = `[takeOff]`, so **Passed**.
- Drone, `Flying` active, static `takeOff` with precondition `false`: generic `[Flying.takeOff]`, nucleus `[takeOff]`. The result is **Diverged at step 1: the choice dji.takeOff() + Mode::Flying is not offered**, the crossing's message in the drone's words.
- Crossing: the static `switch()` is `{ name: 'switch', pre: 'false', body: [] }` (`frontend/scripts/probe/dcn-crossing-fixture.ts:211`, «§7.2: the static switch is never enabled on its own», line 209). This is the third case.

The label format is not the cause (H2). The suffix `+ Aspect::Red` comes from `dcnCandidateLabel` over the live classification (`simBridge.ts:1079-1080`). The comparison is by id, and the stored id is exactly the one the nucleus offers.

The start state is not the cause (H3): the check runs at Reset, trace 0.

The reload is not the cause (H4): the same message appears before and after it.

Two other checks of `checkScenarioStep` read `run.net` and are **not** affected:
- `structuralInputs(run.net, ...)` (`simScenarios.ts:80`): the DCN nucleus's `structuralInputs` is the same function on the same net (`dcnStep.ts:383`: `structuralInputs: state => structuralInputs(net, state)`).
- `inputAsks`: step 1 passed both checks, since the reason given was the choice's.

### F3 — With the nucleus as the source the whole scenario replays (measured, M1 and M2)

In M2 the 27 stored steps were replayed by hand from Reset in the page. These are the checks of `checkScenarioStep`, with the offered choices taken from `dcnRunOf(run.net).nucleus.candidates` and each step pressed through `pressInput`. The result: no divergence, trace 27, hits `["servedQueue@ew"]`, the ψ2 hit at step 27 that C-25 measured on the same run. Of the 27 steps, only step 1 is missing from the generic list (`genericMisses: 1`). It is the only `switch` press; the `arrive` and `Tick` steps have a raw static candidate.

In M1 the patched copy of `simScenarios.ts` replays the precondition-`false` case: **Passed · 1 step**, with `speed 1, alt 5`, which means only the `Flying` body ran.

### F4 — Other nuclei (measured on the state-machine shape, read for the Petri shape)

There are two nuclei: `petriNucleus` and `dcnNucleus`.

- Search: `command grep -rln "petriNucleus\|dcnNucleus" src | grep -v __tests__`. It returns `simNucleus.ts`, `simBridge.ts` and `dcnStep.ts`, the files where they are defined and used, which is the positive control. `dcnNucleus(` has one call site in the app, `simBridge.ts:872`, with no policy argument, so `'interleave'`, the default at `dcnStep.ts:227`.
- Every non-DCN run is started with `nucleus: petriNucleus(net)` (`simBridge.ts:791`). That covers the Petri, flowchart, state-machine, DFA/NFA and Moore/Mealy profiles (`simProfiles.ts:181-210`). For these runs `runCandidates` is `candidates(run.net, ...)`, the exact call `simScenarios.ts:86` makes, so the press and the replay agree by construction.
- Measured, M3: `simScenarios.test.ts` 24/24. It runs only the turnstile and cycle state machines (`TURNSTILE` 2 matches, positive control). It has 0 matches for `simPlace|simArc|petri` and 0 for `D_Static|simRedefines|dcn`. So no scenario test covers a Petri-shape net or a DCN run; the Petri shape is green by reading, not by a run.
- DCN is the only broken case, and only when a redefined static operation is not a raw candidate. The drone's unguarded `takeOff` replays (F2).

### F5 — Adjacent readers of the generic list (read)

`explain` (`simBridge.ts:1484`) and `enabledElements` (`simCanvasState.ts:100`) also call `candidates(run.net, ...)` on DCN runs. They read only whether the list is empty and the origins of the raw transitions. The fold changes neither: a group exists if and only if a raw candidate does, and the origins belong to the real transitions. They are not part of this bug. This is a hypothesis and was not measured.

## Fix options

**A — the replay reads the press's own candidates.** Recommended.
- Export `runCandidates` from `simBridge.ts:906` (today it is a local function; this is a new export, and no exported interface changes). Use it at `simScenarios.ts:86` in place of `candidates(run.net, ...)`, and drop the `candidates` import if it becomes unused.
- Files: `frontend/src/components/editor-v2/sim/simBridge.ts`, `frontend/src/components/editor-v2/sim/simScenarios.ts`, `frontend/src/components/editor-v2/sim/__tests__/simScenarios.test.ts`.
- Critical zone: none. `sim/` is not in the CLAUDE.md §3.1 table, and no sync, D-layer or persistence file is involved.
- Proof:
  - (1) A unit test in `simScenarios.test.ts` with the drone DCN fixture and a static `takeOff` whose precondition is `false`: record, replay, `Passed`. Mutation: restore `candidates(run.net, ...)` at line 86 and the test dies with «not offered». M1 already ran this pair.
  - (2) `dcn-crossing-probe.ts` C-26 loses its `knownFailing` flag and passes.
  - (3) The 24 existing scenario tests stay green.

**B — candidates move into the nucleus interface.**
- Add an optional `candidates?(cfg, guards)` to `SimNucleus` (`simNucleus.ts:19`, an exported interface; adding an optional member is allowed by rule 11). `petriNucleus` implements it with `netStep.candidates`. `runCandidates` and `simScenarios.ts:86` both read `nucleusOf(run).candidates`.
- Files: `simNucleus.ts`, `simBridge.ts`, `simScenarios.ts`, tests.
- No critical zone. It changes an exported interface, and it is wider than this bug asks for. It would also let `explain` and `enabledElements` (F5) follow later.
- Proof: as in A, plus a `simNucleus.test.ts` case.

**C — record the raw transition, not the folded selector.**
- Store `dcn-67rdfd4vsg` in the trace. This is rejected by reading: `fusedStep` looks up `groups(cs).get(selector)` (`dcnStep.ts:356-359`), and a redefinition id is no group key, so the press would be `inadmissible`. It also changes what a stored scenario means, so every saved DCN scenario would need a migration.
- Files: `simRunState.ts`, `simBridge.ts`, `dcnStep.ts`, `scenarioCodec.ts`.
- Listed only to close it.

Recommended: A — export `runCandidates` and use it at `simScenarios.ts:86`, proven by a DCN unit test (static precondition `false`) and C-26 passing.

## Dependencies and risks

- Under a future `'sync'` DCN policy, the recorded selector would be `DCN_SYNC_SELECTOR`. Only the nucleus offers it, so A covers that case too, while the current code would diverge on every step. The sync policy is unreachable today (F4).
- A saved scenario is replayed against today's code. No stored data changes under A or B, so no migration is needed.
- M2 measured fix A as the same checks hand-written in the page, not as the patched module; M1 measured the patched module on the drone. The fix lane re-measures C-26 on the real change.
- `lane-run probe` wrote the gitignored `frontend/scripts/smoke/_tmp_lane_vite_3188.config.ts` (`.gitignore:68`). It is not tracked.

## Questions

For Alfonso:
1. Should the fix lane be opened on the simulation front (it owns R-SIM, and `simScenarios.ts` implements R-SIM-139), or does it stay on the dcn front with the sim front's agreement?

For the simulation front:
2. Option A (a new export, `runCandidates`) or option B (an optional `candidates` on `SimNucleus`)?
3. Should the fix lane also add a Petri-shape scenario test, since today the Petri shape is covered only by reading (F4)?
