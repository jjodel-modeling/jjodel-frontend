# Prompt: the satisfiable classifications of a DCN viewpoint, as a pure module

Prompt-ID: P-2026-11-28-1800
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-28 17:48: «si» to merging slice (a)+(c) and moving to the classification enumeration)
Lane: full (new pure module)
Depends: P-2026-11-28-1749
Front: dcn
Status: eseguito 2026-11-28 · full · a1211a369

Worktree: `/Users/alfonso/jjodel-w-esmclass`, branch `dcn-esm-class`, cut from `alfonso-frontend-jjtl` after the
merge of `dcn-esm-subst`. Before anything else run `pwd` and `git branch --show-current`; if either differs, stop
and say so. Check that `frontend/src/jjel/transform/` exists; if not, stop. Read `CLAUDE.md` and the last entries
of `docs/claude-code-log.md` and `docs/log-inbox/dcn.md` first.

No subagents, no background tasks. One probe or test run per tool call. Commit as soon as the gates are green.

## Context

R-DCN-47 (`docs/decisions.md`): the machine that `dcn_to_esm` generates for a pair (object, viewpoint) has one
state per satisfiable classification of the viewpoint, so an overlapping viewpoint stays a single-token machine.
The discovery `docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md` §8.5 derived by hand six for the
drone's `Mode`: {Charging}, {Ready}, {Flying}, {Empty}, {Charging, Empty} and the empty set. This lane computes
them. It is slice (c') of the discovery's plan. Nothing calls it yet.

The invariants of `Mode` (fixture `frontend/scripts/probe/dcn-drone-fixture.ts`, JjEL spelling):
Charging `self.distance == 0 and self.speed == 0 and self.battery < 100`; Ready `self.distance == 0 and
self.speed == 0 and self.battery == 100`; Flying `self.battery > 0 and self.speed > 0`; Empty `self.battery == 0`.

## COSA

A pure module that, given the invariants of the dynamic classes of one viewpoint and a finite domain for every
place they read, returns every satisfiable classification with a witness.

```ts
type Domain = { kind: 'boolean' } | { kind: 'enum'; literals: string[] } | { kind: 'range'; min: number; max: number };
interface ClassificationSpaceInput {
  classes: Array<{ name: string; invariant: JjelExpression }>;
  domains: Map<PlaceKey, Domain>;       // PlaceKey: the typed key of jjel/transform (slot of self, state access)
  overlapping: boolean;
  complete: boolean;
}
interface Classification {
  classes: string[];                    // sorted names of the classes whose invariant holds
  kind: 'classified' | 'unclassified' | 'ambiguous'; // unclassified: empty set in a complete viewpoint;
                                        // ambiguous: more than one class in a non-overlapping viewpoint
  witness: Map<PlaceKey, boolean | string | number>;
}
function classificationSpace(input: ClassificationSpaceInput): Classification[] | ClassificationSpaceDefect;
```

Use the existing `PlaceKey` (or whatever the typed key of `frontend/src/jjel/transform/` is called) and `readsOf`
from that module; do not define a second key type. Keep the names above unless a global search shows a collision;
then pick another and say so.

**Method, exact by construction.**

1. Parse nothing: the invariants arrive as ASTs. Collect the atoms: the maximal subexpressions without `and`, `or`,
   `not`, `implies`, `if`.
2. If every atom compares one place with a literal (`p op c` or `c op p`, op among `==`, `!=`, `<`, `<=`, `>`, `>=`),
   or is a boolean place, or a literal: for each range place build the representative values {min, max} plus, for
   every constant c it is compared with, c-1, c and c+1, clipped to the domain; booleans take both values, enums all
   literals. Every valuation of the representatives is evaluated with the JjEL evaluator. This is exact: two values
   between consecutive thresholds satisfy the same atoms.
3. Otherwise (an atom with two places, arithmetic over places, a navigation, `self.in`, a call), fall back to the
   full product of the domains when it has at most 200 000 valuations; above that, return a
   `ClassificationSpaceDefect` naming the atom and the product size. Never sample.
4. A place read by an invariant with no domain in the map is a defect naming the place (R-DCN-48).
5. Evaluation uses the existing JjEL evaluator on a context where `self` exposes the witness values; find how the
   DCN nucleus or the simulator builds such a context and reuse it. An invariant that throws on a valuation is a
   defect, not a false.

Return the classifications sorted by number of classes, then by names; the empty set last. Report the number of
valuations evaluated in the result (a field or a second return value) so tests can assert the method used.

## DOVE

- New file under `frontend/src/model/dcn/` (for example `classificationSpace.ts`) and its test in the existing
  `__tests__` folder of that directory if there is one. Global search before naming anything (`CLAUDE.md`).
- Read only: `frontend/src/jjel/transform/` (keys, `readsOf`, `printJjel` for messages), the JjEL evaluator and how
  `frontend/src/model/simulation/dcn/` or the guard evaluator build an evaluation context, the drone fixture for the
  invariants and the Alert texts.
- Log entry in `docs/log-inbox/dcn.md`.

Out of scope: JjTL, the simulator nucleus, any UI, `docs/decisions.md`, any spec, the fixture itself.

## COME

Tests:

1. **Mode.** With domains battery 0..100, distance 0..50, speed 0..10, `overlapping: true`, `complete: true`: exactly
   six classifications, {Charging}, {Empty}, {Flying}, {Ready}, {Charging, Empty} and the empty set (kind
   `unclassified`), each witness satisfying exactly its classes. Assert the representative method was used and the
   number of valuations (it must be small, two orders of magnitude below the full product of 51 x 11 x 101).
2. **Alert.** The three Alert invariants after folding the sensor reads to places (write the folded ASTs in the
   test by hand: one place per sensor reading, e.g. a state access or a slot named after the sensor; the folding
   itself is a later slice), with ranges wind 0..30, temperature -20..50, humidity 0..100, rain 0..10,
   `overlapping: false`, `complete: true`. Report the classifications found, in the log entry and the final message;
   assert only what you can justify by hand, and assert that every `ambiguous` or `unclassified` result carries a
   witness that really has that property.
3. **Fallback.** An invariant `self.a + self.b > 5` with small domains goes to the full product and agrees with a
   brute-force oracle written in the test; the same with domains whose product exceeds the cap returns the defect.
4. **Defects.** A place without a domain; an invariant that throws.
5. **Purity.** Inputs unchanged after the call.

Gates: `npm run typecheck`, the new tests, the existing tests of `frontend/src/model/dcn/` and
`frontend/src/jjel/transform/` once, `npm run check:docs`, `npm run build` once before the final commit.

## Hard stop

Stop if the JjEL evaluator cannot evaluate an invariant on a plain valuation without a loaded model (report what it
needs), or if the transform module's key type cannot express the places the drone invariants read.

## Closing

1. Entry in `docs/log-inbox/dcn.md` in the format of `CLAUDE.md` §21.2, with the Alert classifications found.
2. Flip `Status:` of this prompt to `eseguito <date> · <lane> · <sha>`.
3. Commits by name, never `git add .`. Code: `feat(dcn): satisfiable classifications of a viewpoint
   (P-2026-11-28-1800)`. Docs: `docs(dcn): close P-2026-11-28-1800`. Do not push and do not merge.
4. End your last message with `Outcome: done`.
