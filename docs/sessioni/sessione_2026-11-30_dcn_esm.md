# Session 2026-11-30: dcn_to_esm, discovery of slice (e), planner and JjTL host builtins

Chat C-2026-11-28-1305, continuation of `docs/sessioni/sessione_2026-11-29_dcn_esm.md`. From 13:16 the chat worked
under `/lane auto` on Alfonso's «ok alle raccomandazioni procedi in /lane auto».

## State at end of session

On the trunk, nothing pushed: the discovery of slice (e) (`docs/discovery/discovery_2026-11-30_dcn_to_esm.md`),
R-DCN-55..62, the pure planner `frontend/src/model/dcn/dcnToEsm.ts` (slice e1), and the optional host builtins of the
JjTL executor (slice e2, `frontend/src/jjtl/SPEC.md` §7.2). The `.jjtl` transformation itself (e4) does not exist yet:
slices e3, e4 and e5 need R-SIM-148 (variables as M1 objects) on the trunk, which is the simulator lane
P-2026-11-29-0858 (commit `7a80de47d`), still waiting for its visual GO in chat C-2026-10-10-1620.

## Decisions taken

Alfonso, 2026-11-30 13:16, «ok alle raccomandazioni» on the eight open questions of the discovery, recorded as
R-DCN-55..62 (`0f410e95a`; R-DCN-54 was already taken):

1. Architecture A': a pure TS planner exposed to JjTL through optional host builtins; a `.jjtl` creates every target
   element, so it stays a JjTL transformation and the trace is the oracle's input.
2. Amending the report's §1: the planner returns guards and effects in the source vocabulary, with `pre and
   wp(body, inv)` composed and R-DCN-49 navigations folded; translation into the target vocabulary is done by the
   `.jjtl` with one `translate(term, map)` per binding (slice b), with a per-machine map supplied by the planner. The
   report had proposed finished target texts, which would have left slice b unused in the case it was built for.
3. One root `EsmModel` holding machines, events and variables.
4. `power` kept as a variable, domain `-1..15`.
5. One ESM model, machines interleaved, one transition per step, `tick` offered to every enabled monitor.
6. Enum values as string literals in effects.
7. `vmax` and the `speedLimit` verdict out of (e).
8. Ranged drone copy: distance 0..100, speed 0..15, wind 0..30, temperature -20..50, rain 0..10.

## Measured

Planner on the ranged drone: Mode 6 states, initial Charging, 11 transitions kept, 25 pruned; Alert 4 states, initial
Safe, no transitions; the four sensors one state and two self-loops each; 12 variables, 12 events; no defect. On the
plain drone: 6 slots without a range reported as defects. `classificationSpace` used for pruning enumerates about
163 000 valuations per call, near the 200 000 cap: wider ranges fail `too-large`.

## Notes and tickets

- The `Status` domain has 3 literals, not the 2 the report assumed.
- Redefinitions that are not split per class are reported as a defect by the planner.
- The planner test takes 45 s (36 pruning calls), over the 30 s the prompt allowed.
- Merges ran with load averages between 24 and 148 because of other chats' lanes; `irCollapsedRender` and
  `irSelectionRing` time out under load and pass alone.

## Prompts for Claude Code

| Prompt-ID | Content | Outcome |
|---|---|---|
| P-2026-11-30-1215 | discovery of (e) | ✅ `f2274c4d2`, log `f414c0b43`; one context-ceiling stop, fresh session |
| P-2026-11-30-1320 | e1 planner, R-DCN rows | ✅ `0f410e95a`, `5c4ad702b`, log `2ea59d592`; one context-ceiling stop, fresh session |
| P-2026-11-30-1321 | e2 host builtins | ✅ `8ca1e57d0`, SPEC `7ea26b834`, log `db044d810` |
| P-2026-11-30-1342 | merge `dcn-esm` | ✅ `5dfa3bb8a`, close `16d170039` |
| P-2026-11-30-1436 | merge `dcn-esm-host` | ✅ `13e7fc285`, close `91c500938` |

## Next steps

1. When R-SIM-148 lands: e3, the `GeneratedESM` metamodel fixture with role bindings and the ranged drone copy.
2. e4, `dcn_to_esm.jjtl` registering the planner as host builtins, with a probe that generates, conforms and simulates.
3. e5, classification-sequence preview against `dcn-drone-run`, then (f) the trace oracle.
4. ATL Zoo pilot: Cohen's kappa when the second rater returns the sheet.

## Lessons

- Lanes on this front hit the 200k context ceiling after 8 to 10 minutes; handoff + `resume --fresh` finished them.
- A discovery may read an unmerged branch through `git show <sha>:<path>` from its own worktree; the implementation
  that depends on it waits for the merge.
