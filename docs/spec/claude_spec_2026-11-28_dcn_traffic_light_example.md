# DCN example: a traffic-light intersection

Status: model approved by Alfonso 2026-11-28 15:02 (chat C-2026-11-27-2037). Open points in §6 are decided by the discovery of P-2026-11-28-1510 before any fixture is written.

## 1. Purpose

A second DCN example next to the drone, for demos and the book. One intersection, two traffic lights, no pedestrians. It adds two things the drone lacks: a coherence constraint that spans two instances (the two lights are never green together), and a liveness constraint whose violation nuXmv shows as a counterexample. Pedestrians can be added later as a third light.

## 2. Static classes

`Intersection` owns two lights through the associations `ns` and `ew`, multiplicity 1 each. It has one attribute, `night : Boolean`.

`TrafficLight` has four attributes. Every type is finite, so the whole model exports to nuXmv (R-DCN-6 excludes `Integer`):

| Attribute | Type | Default |
|---|---|---|
| `color` | Enumeration `{R, G, Y}` | `R` |
| `timer` | Range `0..10` | `0` |
| `queue` | Range `0..9` | `0` |
| `fault` | Boolean | `false` |

Static operations of `TrafficLight`: `arrive()`, with `pre: queue < 9` and body `queue := queue + 1` (a car joins the queue), and `switch()`, with `pre: timer == 0` and an empty body. The dynamic classes of `Aspect` redefine `switch()`.

## 3. Viewpoints of TrafficLight

**Aspect** (complete, disjoint). `Red` (`color == R`, creation class), `Green` (`color == G`), `Yellow` (`color == Y`).

- `Green` has a monitor that runs at every tick: `timer := timer - 1` when `timer > 0`, and `queue := queue - 1` when `queue > 0` (cars leave on green).
- `Yellow` has a monitor: `timer := timer - 1` when `timer > 0`.
- `Red.switch()` redefines `switch()`: `color := G, timer := 10`. Its precondition adds that the other light of the intersection is `Red` and that the light is not `Flashing`.
- `Green.switch()` redefines `switch()`: `color := Y, timer := 3`. Its precondition is `timer == 0 or self.in(Mode::Flashing)`, so a light that starts flashing can leave green at once.
- `Yellow.switch()` redefines `switch()`: `color := R`.

**Mode** (complete, disjoint). `Normal` (`not fault and not intersection.night`), `Flashing` (`fault or intersection.night`). Mode writes no property: W6 forbids two viewpoints writing `color`, which Aspect already owns. Flashing therefore acts through the guards of Aspect (the dependency Aspect → Mode, acyclic under W2) and is checked by ψ3.

**Demand** (incomplete, disjoint). `Congested` (`queue > 5`). A light with a short queue is in no class of Demand; this is the incomplete case, and the simulator reports it as unclassified without halting.

## 4. Coherence constraints

| Key | Context | Form | Content |
|---|---|---|---|
| φ1 `exclusiveGreen` | `Intersection` | pointwise | `not (self.ns.in(Aspect::Green) and self.ew.in(Aspect::Green))` |
| ψ1 `shortYellow` | `TrafficLight` | BoundedPersistence | condition `self.in(Aspect::Yellow)`, k = 4 |
| ψ2 `servedQueue` | `TrafficLight` | BoundedResponse | trigger `self.in(Demand::Congested)`, response `self.in(Aspect::Green)`, k = 20 |
| ψ3 `flashingEndsGreen` | `TrafficLight` | BoundedResponse | trigger `self.in(Mode::Flashing)`, response `not self.in(Aspect::Green)`, k = 2 |

φ1 holds by construction, through the precondition of `Red.switch()`. Removing that guard is the demo of a φ violation. ψ2 is the demo of a ψ violation: with `Green` at `timer := 10` and arrivals faster than departures, a congested light can wait more than 20 ticks. The watch fires in simulation, and nuXmv gives the trace that produces it.

## 5. Exports

`~/jjodel-demo-exports/dcn/dcn-crossing.jjodel` holds the metamodel and the «DCN class diagram» viewpoint, as for the drone. `dcn-crossing-objects.jjodel` holds an object diagram with one intersection, `ns` red and `ew` red, queues at 0, and a scenario that makes ψ2 fire.

## 6. Open points for the discovery

1. **Navigation over links.** φ1 and the precondition of `Red.switch()` read another instance through a link (`self.ns`, the other light). The spec of 2026-11-06 fixes links during a run but never says that an expression navigates them. The discovery measures whether JjEL, the simulator (`dcnCoherence.ts`, invariant and precondition evaluation) and the nuXmv export accept that navigation. If one of them does not, the discovery says what is missing and where; the gap is a separate lane, in the simulation engine, and needs Alfonso's go-ahead.
2. **The other light.** `Red.switch()` needs "the other light of my intersection". Candidate forms: an opposite association `intersection` from TrafficLight plus a derived expression, or a self-association `opposite` between the two lights. The discovery proposes one, with a recommendation.
3. **Conditional assignment in monitors.** The monitors above decrement only when the value is above 0. The discovery checks whether a monitor body accepts a conditional expression, or whether the range has to absorb it (a decrement at 0 halts the run as out of range).
4. **Clock and invocations.** `arrive()` and `switch()` are external invocations; ticks come from the I/O board Clock. The discovery checks that a scenario can drive arrivals faster than departures, which is what ψ2 needs.

## 7. Amendments after the discovery (approved by Alfonso 2026-11-28 16:52)

The discovery `docs/discovery/discovery_2026-11-28_dcn_crossing_example.md` (P-2026-11-28-1510) answered §6. These amendments override §2 to §4 where they differ.

1. **`arrive()` is redefined in `Red`, `Green` and `Yellow`**, each with `pre: self.queue < 9` and body `self.queue := self.queue + 1`. The static `arrive()` keeps an empty body. Otherwise the static operation and the `Green` monitor both write `queue`, which W6 forbids.
2. **The static precondition of `switch()` is `false`.** The conditions live in the redefinitions only. With `timer == 0` as static precondition, a press on a red light while the other is green fires an empty step that counts toward k.
3. **The other light is reached through a self-association `opposite`** (multiplicity 1, both lights linked to each other), and read by attribute, not by class test: `self.opposite.color == 'R'`, never `self.opposite.in(Aspect::Red)`. W2 counts a class test on any instance as a dependency of the viewpoint, so the second form is a cycle Aspect → Aspect. φ1 reads `not (self.ns.color == 'G' and self.ew.color == 'G')` for the same reason.
4. **Every feature is written with `self.`** in expressions and bodies.
5. **Enumeration values are string literals**: `'R'`, `'G'`, `'Y'`.

6. **Fault and night are events** (decided 2026-11-28 20:17, Alfonso delegated the choice). `TrafficLight` gains two static operations, `breakDown()` with body `self.fault := true` and `repair()` with body `self.fault := false`, both with no precondition; `Intersection` gains `toggleNight()` with body `self.night := not self.night`. No viewpoint writes `fault` or `night`, so W6 holds. ψ3 is then driven by a real invocation in a run (a `breakDown()` on a green light), not by a hand-set state.

Conditional assignment is written `if self.timer > 0 then self.timer - 1 else 0`; an unguarded decrement halts the run as out of range.

**Order of work.** The example (fixture, exports, probe with a ψ2 hit in simulation) comes first. The DCN exporter to nuXmv (`dcnToSmv.ts`, never built; the current translator rejects `if…then…else`, navigation, `in(V::D)` and string literals) is a separate lane, opened only on Alfonso's word. Until then §4's nuXmv counterexample is planned, not delivered.
