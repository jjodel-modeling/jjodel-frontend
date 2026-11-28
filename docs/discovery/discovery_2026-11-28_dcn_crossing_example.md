# Discovery — DCN traffic-light example (crossing), open points of spec §6

- Prompt-ID: P-2026-11-28-1510 (prompt "discovery for the DCN traffic-light example", Front dcn, lane discovery read-only)
- Sessions: a63f6cf8-0662-4e4e-b29e-c7a40b149c76 (measurements), ddaf3a48-e928-40b5-a636-18e1e83a9915 (continuation after the context ceiling: report and commit)
- Tree: `/Users/alfonso/jjodel-w-crossing`, branch `dcn-crossing`, HEAD `23f6291e3`, clean at start and end
- Executor model: Claude Opus 5.5
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream re-reads the real files.

## Goal

Answer the four open points of `docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md` §6 with measurements, and give the Phase 2 plan (fixture, exports, probe checks).

## Method

- Existing unit tests (measured): `npx vitest run src/model/simulation/dcn src/model/dcn` from `frontend/`: 8 files, 188 tests, all green.
- Throwaway bench (measured), outside the tree: `~/.jjodel-lanes/P-2026-11-28-1510/dcnx-throwaway/crossing.test.ts` with its `vitest.config.mts`, run as `npx vitest run --config /tmp/dcnx/vitest.config.mts` from `frontend/`, 10/10 green. Every result line is in `meas.txt` (63 `MEAS` lines) next to it; the tags `M0..M8` below quote it.
- The bench builds the crossing on the scaffold of `frontend/src/model/simulation/dcn/__tests__/dcnStep.test.ts`: enum Color {R,G,Y}; Intersection(night, ns[1], ew[1]); TrafficLight(color=R, timer 0..10, queue 0..9, fault, intersection[1], opposite[1]); viewpoints Aspect / Mode / Demand per spec §3; instances x1, ns, ew, all red.
- All measurements are on HEAD `23f6291e3`.

## Files read

- `/Users/alfonso/jjodel-w-crossing/docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md`
- `/Users/alfonso/jjodel-w-crossing/docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md` (§3, §5, §6, §9)
- `/Users/alfonso/jjodel-w-crossing/docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md`
- `/Users/alfonso/jjodel-w-crossing/docs/decisions.md` (R-DCN-1..R-DCN-44)
- `/Users/alfonso/jjodel-w-crossing/docs/discovery/discovery_2026-11-06_dcn_foundations.md` (lane L6.2, line 467)
- `/Users/alfonso/jjodel-w-crossing/frontend/src/model/simulation/dcn/dcnHandles.ts`
- `/Users/alfonso/jjodel-w-crossing/frontend/src/model/simulation/dcn/dcnCoherence.ts`
- `/Users/alfonso/jjodel-w-crossing/frontend/src/model/simulation/dcn/dcnStep.ts`
- `/Users/alfonso/jjodel-w-crossing/frontend/src/model/simulation/dcn/dcnCompile.ts`
- `/Users/alfonso/jjodel-w-crossing/frontend/src/model/simulation/dcn/__tests__/dcnStep.test.ts`
- `/Users/alfonso/jjodel-w-crossing/frontend/src/model/simulation/bvToSmv.ts`
- `/Users/alfonso/jjodel-w-crossing/frontend/src/model/simulation/scenarioCodec.ts`
- `/Users/alfonso/jjodel-w-crossing/frontend/src/components/editor-v2/sim/simScenarios.ts` (header)
- `/Users/alfonso/jjodel-w-crossing/frontend/src/model/dcn/dcnWellFormedness.ts`
- `/Users/alfonso/jjodel-w-crossing/frontend/scripts/probe/dcn-drone-fixture.ts`
- `/Users/alfonso/jjodel-w-crossing/frontend/scripts/probe/dcn-drone-run.ts`

## Hypotheses under test

| # | Hypothesis | Verdict |
|---|------------|---------|
| H1 | An expression navigates an association to another instance in the simulator | holds (class-owned ends only) |
| H2 | W1..W6 judge navigated expressions | partly: not typed past `self`, and W2 counts class tests on any receiver |
| H3 | The nuXmv export translates navigated expressions | falsified: no exporter exists |
| H4 | A monitor/operation body accepts a conditional expression | holds (`if … then … else`) |
| H5 | The drone fixture drives a scenario that fires a ψ | falsified: it has no scenario; ψ2 on the crossing fires in a bench scenario |
| H6 | The spec §2 behaviour model is W-clean and gives no empty steps as written | falsified: W6, W2, and empty fired steps (amendments in Q3) |

## Findings

### Point 1 — navigation over links

**Simulator: supported** (measured + read). A feature typed by a static class becomes a link, read from the model's slots, not from σ:

`frontend/src/model/simulation/dcn/dcnHandles.ts:179-182`
```
            if (!isStatic(type)) continue;
            const targets = linkTargets(view, binding, id, slot.feature).filter(t => compiled.slots.has(t));
            const upper = options.upper !== undefined ? asInt(view.attributeValue(slot.feature, options.upper)) : undefined;
            links.set(attr, { targets, many: upper !== 1 });
```
`frontend/src/model/simulation/dcn/dcnHandles.ts:206-207`
```
            const linked = link.targets.map(t => handles.get(t)!);
            h[attr] = link.many ? linked : linked[0] ?? null;
```
- M0: links resolved `"ns":{"intersection":{"targets":["x1"],"many":false},"opposite":{"targets":["ew"],"many":false}}`.
- M1: `compileGuard` with `{dcn:true}` returns no defect (`:: null`) for `self.opposite.color == 'R' and not self.in(Mode::Flashing)`, `self.opposite.in(Aspect::Red)`, `self.intersection.ns.in(Aspect::Green)`, `not (self.ns.in(Aspect::Green) and self.ew.in(Aspect::Green))`, and the derived `(if self.intersection.ns.id == self.id then …).color == 'R'`.
- M1c: a forged σ with both lights green gives `{"hits":[{"step":1,"instanceId":"x1","constraintId":"c_phi1","kind":"pointwise"}],…,"failures":[]}`: φ1 navigates on context Intersection.
- Precedent in the tree (read): `dcnStep.test.ts:92` `const WIND = 'self.ownedSensors.last.speed';`.
- Restriction (read, R-DCN-24): only class-owned ends become links. The link slot keeps the target's name in σ (M0 σ `"opposite":"ew"`), overwritten in the handle.
- Coherence (`dcnCoherence.ts`) and guards/actions (`dcnStep.ts`) share the same binding, so the result holds for all three site kinds.

**W1..W6: supported with restrictions** (measured + read).

`frontend/src/model/dcn/dcnWellFormedness.ts:131`
```
            if (isSelf(e.object, shadowed)) out.reads.push(e.property);
```
W1 records reads only on `self`: `.color` after `self.opposite` is not judged.

`frontend/src/model/dcn/dcnWellFormedness.ts:135`
```
            out.tests.push({ viewpoint: e.viewpoint, dynamicClass: e.dynamicClass, onSelf: isSelf(e.object, shadowed) });
```
`frontend/src/model/dcn/dcnWellFormedness.ts:323`
```
            for (const t of facts.tests) for (const v of viewpoints) if (v.name === t.viewpoint) from.add(v.id);
```
W2 adds the edge for a class test on any receiver (`onSelf` is not read at `:323`). M2: Red pre with `self.opposite.in(Aspect::Red)` gives `W2 Aspect: Viewpoint Aspect is on a cycle of class tests: Aspect -> Aspect.` The same intent as `self.opposite.color == 'R'` gives no diagnostic (M8 `W :: []`).

Sites (read, `dcnWellFormedness.ts:263-285`): static operation bodies, invariants, preconditions, bodies, monitors. Coherence constraints are not W sites.

Bare names (measured, M7): `fault`, `intersection.night` evaluate through implicit self (Mode classified `Flashing`), and M2 `W bare names (spec style) :: []`. They escape W1 since `isSelf` fails, so the fixture writes `self.`.

W6 (measured, spec defect): M2 `W6 op_T_arrive: The static operation arrive writes queue, which viewpoint Aspect writes (drive): a static operation writes only properties no viewpoint writes.` Clean form (M2 `W arrive redefined in Aspect :: []`): static `arrive()` with empty body, redefined in Red, Green, Yellow with body `self.queue := self.queue + 1`, each with `pre: self.queue < 9`. The static pre does not gate the redefinitions: without their own pre, M6 `ew.arrive at queue 9 … {"kind":"halted","reason":{"kind":"domain",…,"value":10}}`; with it, M7 `{"kind":"discard"}`.

**nuXmv: not supported, no exporter** (measured + read).
- `ls frontend/src/model/simulation/dcn/dcnToSmv.ts` exit 1; positive control `ls …/dcn/dcnCoherence.ts` found in the same directory.
- `frontend/src/model/simulation/bvToSmv.ts:13` ` * There is no `.smv` exporter: this is what its lane consumes.`
- Lane L6.2 of `docs/discovery/discovery_2026-11-06_dcn_foundations.md:467` was never run.
- M5 on `bvToSmv`: `self.timer > 0` → `"(self.timer > 0)"`; `if … then … else` → `DEFECT IfThenElse has no nuXmv translation here`; `self.ns.timer > 0` → `DEFECT MemberAccess …`; `self.in(Aspect::Green)` → `DEFECT ClassificationTest …`; `self.color == 'R'` → `DEFECT Literal …`.
- `frontend/src/model/simulation/dcn/dcnCompile.ts:286-288` lists slots without domain as unexportable; M0 lists six link slots `"reason":"no-domain"`.
- What a lane would change: a new `dcnToSmv.ts` per the spec §9 table; a leaves callback resolving a path over fixed links statically to `<instance>.<attr>`; link slots left out of VAR; enumeration types and string literals; `case` for IfThenElse; DEFINE for `in(V::D)`; φ → INVARSPEC, ψ → bounded LTLSPEC; an export menu entry (file still to discover).
- Critical zone: no. CLAUDE.md §3.1 lists no file under `model/simulation/`. Needs Alfonso's go-ahead (spec §6.1).

### Point 2 — the other light

Measured: (a) a self-association `opposite` works (M1, M8); (b) the derived form over `self.intersection` works, and so does handle `== self` (M1b). Both discard `ew.switch` while ns is green once the static pre is fixed (M8).

Recommended: self-association `opposite : TrafficLight [1]`, class-owned (R-DCN-24), other end association-owned, plus `intersection : Intersection [1]` owned by TrafficLight (Mode needs `self.intersection.night` anyway). Red.switch pre `self.timer == 0 and self.opposite.color == 'R' and not self.in(Mode::Flashing)`, reading the attribute, not `.in(Aspect::Red)` (W2). UML forces four associations: NS (ns / assoc-owned), EW (ew / assoc-owned), Control (intersection / assoc-owned `lights`), Opposite (opposite / assoc-owned). The fixture writes the links consistently and the probe checks it.

### Point 3 — conditional assignment

Supported (measured). M3 `compileActions dcn: self.timer := if self.timer > 0 then self.timer - 1 else 0 :: [null]`; run: Green 10 → 0, then 0 with fired steps. Unguarded `self.timer := self.timer - 1` halts on the 11th tick: `["halted",{"kind":"domain","element":"ns","attr":"timer","value":-1},0]`.
- `if` without `else` compiles in an action (M3 `[null]`) but yields null at run time: avoid it.
- `max(0, …)` compiles in actions (M3), not needed.
- Enumeration write: `self.color := 'G'` works (M1 `"value":"G"`). `Color.G` halts `"detail":"'self.color := Color.G': 'G' does not exist"` in the bench snapshot (the app's snapshot may bind it, unmeasured). `Color::G` is a parse defect: `'::' is allowed only in a classification test`. Use string literals, as the drone invariants do.

### Static switch semantics (new finding)

Read: `frontend/src/model/simulation/dcn/dcnStep.ts:231`
```
        const guarded = e !== undefined && (e.guard.precondition !== null || e.guard.classifiedAs !== null);
```
The static op and its redefinitions are guarded separately and fused (`dcnStep.ts:229-233`). Measured: with static `switch()` pre `timer == 0` and empty body, M1 `ew.switch while ns green (expect discard) :: {"kind":"fired","assignments":[]}`, an empty committed step that counts toward k. M6: a flashing green at timer 7 switches through its redefinition (`"value":"Y"`) although the static pre is false.

Clean alternative (M8): static `switch()` `pre: false`; Red pre as in point 2; Green pre `self.timer == 0 or self.in(Mode::Flashing)`; Yellow pre `self.timer == 0`. Measured: `ew.switch while ns green :: {"kind":"discard"}`, `ns.switch green timer 10 :: {"kind":"discard"}`, `switch inputs offered :: [true,true]`, `W :: []`. This amends spec §2.

### Point 4 — scenarios

The drone fixture holds no scenario (measured): `command grep -c -i scenario` → `dcn-drone-fixture.ts:0`, `dcn-drone-run.ts:0`; positive control `command grep -c lowBatteryResponse dcn-drone-fixture.ts` → 1, `speedLimit` in `dcn-drone-run.ts` → 7. The ψ keys are only declared:

`frontend/scripts/probe/dcn-drone-fixture.ts:307-308`
```
    { key: 'lowBatteryPersistence', pattern: { cls: 'BoundedPersistence', condition: spell('self.battery < 20', c), k: 10 } },
    { key: 'lowBatteryResponse', pattern: { cls: 'BoundedResponse', trigger: spell('self.battery < 20', c), response: spell('self.speed == 0', c), k: 15 } },
```
The run probe drives presses (read: `dcn-drone-run.ts:156` press, `:233-263` Tick loop, `:298` rampUp loop) and asserts only φ `speedLimit`. No probe has asserted a ψ hit, and no DCN scenario has been saved or replayed (read: inbox grep `scenario` 0 hits; `simScenarios.test.ts` has no dcn case).

Scenarios are nucleus-generic (read): `frontend/src/model/simulation/scenarioCodec.ts:15` ` * The scenarios of a model live in one key of its M1 bag, `runScenarios`, whose`; `:46` `export const SCENARIO_MAX_STEPS = 1000;`; replay goes through `pressInput` (`simScenarios.ts` header). Events are the DCN opaque ids (`dcn-<hash>` of M1 ids, stable, R-DCN-14) and `dcn-tick`.

ψ2 fires (measured): minimal M6 `psi2 minimal: steps, hits :: [27,[{"step":27,"instanceId":"ew","constraintId":"c_psi2","kind":"response"}]]` (ns.switch, 6 × ew.arrive, 20 ticks; k counts committed steps, R-DCN-31). Full cycle with 2 ns.arrive per tick: hits from step 27 to 40, while ew still turns green at step 41. That bench ran without the redefinition pres, and its log shows `33:ns.arrive:halted`: in the app a halt stops the run, so the saved scenario stays below queue 9, and the redefinition pres `queue < 9` make the overflow a discard (M7). Under Interleave a tick fires one contribution, but at most one light is non-red (φ1 by construction), so at most one monitor per tick: Interleave = Sync here (read, inferred from M3/M6).

## Phase 2 plan

**Lane A — example** (no engine gap for the simulator and the exports):
1. `frontend/scripts/probe/dcn-crossing-fixture.ts` (new). The drone fixture exports nothing (`command grep -c '^export' dcn-drone-fixture.ts` → 0), so either copy its generic parts (precedent in its header) or extract a shared `dcn-fixture-core.ts`, which touches the drone fixture (Q2).
2. A probe `frontend/scripts/probe/dcn-crossing-probe.ts` (or a run section in the fixture).
3. Exports via GV_SAVE: `~/jjodel-demo-exports/dcn/dcn-crossing.jjodel`, `~/jjodel-demo-exports/dcn/dcn-crossing-objects.jjodel`.

Probe checks: B/R roles resolve; 0 dcn problems (W1..W6) and conformance clean at class and object level; the 4 coherence constraints read back; links consistent (x1.ns = ns, x1.ew = ew, *.intersection = x1, ns.opposite = ew, ew.opposite = ns); the DCN class diagram viewpoint (CV-1..4, the class-viewpoint probe pointed at the crossing export); a run: all red, ns.switch → G/10, ew.switch discard, 10 ticks → timer 0, switch → Y/3, 3 ticks, switch → R, ew.switch → G; φ1 no hit; the ψ2 scenario saved in `runScenarios` and replayed with a hit `servedQueue@ew`; Demand unclassified shown without a halt; a light-theme screenshot.

**Lane B — engine** (go-ahead needed): L6.2 `dcnToSmv.ts` per point 1. The prompt orders engine first; measured that Lane A depends on B only for the nuXmv counterexample (Q1).

## Dependencies and risks

- Lane A depends on Q3: the spec §2 model as written fails W6, fails W2 if `.in(Aspect::Red)` is used on `opposite`, and produces empty fired steps.
- W1 does not see reads past `self` and W2 over-counts tests on other receivers: a fixture that passes W today could be judged differently when W is refined (ticket candidate, not opened here).
- `Color.G` behaviour in the real app snapshot is unmeasured; string literals avoid the question.
- A shared fixture core would touch the drone fixture, whose 40/0 is committed behaviour.
- The nuXmv lane has no menu entry located yet.

## Questions for Alfonso

1. Lane order — Recommended: example first, exporter L6.2 after, with the crossing as its acceptance fixture.
2. Fixture code — Recommended: copy the generic parts into `dcn-crossing-fixture.ts`, drone untouched; extraction as a later cleanup ticket.
3. Spec amendments — Recommended: accept all five: (a) arrive redefined in the three Aspect classes, pre `queue < 9`, static body empty; (b) static switch pre `false`, `timer == 0` into the Red and Yellow pres; (c) Red pre reads `self.opposite.color == 'R'`; (d) `self.`-prefixed texts; (e) `'G'` string literals.
4. The other light — Recommended: the `opposite` self-association.
