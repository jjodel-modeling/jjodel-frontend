# Discovery: OL-Core halts `haltWhen` (A1), `haltUnless` (A2), and S5 in Petri front end C

Prompt: P-2026-12-04-1535 (Phase 1 of a two-phase lane, RC-21/RC-25). Chat C-2026-12-04-1527.

## 1. Objective

Add A1 `OlOperation.haltWhen` and A2 `OlProgram.haltUnless` to OL-Core and its `.smv` back end (R-OL-11), and
map the halting places of R-SIM-149 into front end C with A1 (slice S5). `halted` stays one absorbing boolean
(R-OL-5, R-OL-12). Goldens of programs without A1/A2 stay byte-identical.

## 2. Files read

- `frontend/src/model/objectLayer/olTypes.ts` (whole), `olToSmv.ts` (whole), `fromCompiledNet.ts` (whole),
  `olFlatten.ts:56-110`, `:365-587`, `olExprToSmv.ts:86-171`.
- `frontend/src/model/simulation/netStep.ts:276-354`, `netTypes.ts:86-87`, `:277-278`, `:388-389` (grep).
- `frontend/src/model/simulation/__tests__/halting.test.ts:1-60` and its test names.
- `frontend/src/model/objectLayer/__tests__/fromCompiledNet.test.ts:20-119`; test outlines of the other suites.
- `docs/discovery/discovery_2026-11-30_dcn_object_layer.md` §4 (lines 190-221); the R- rows injected in the prompt.

## 3. Where `halt: true` is handled today

- Flatten: not carried. `OlFlatOperation` has `pre`, `writes`, no halt (`olFlatten.ts:72-83`).
- Back end: `instanceExtras` (`olToSmv.ts:224-245`) reads the flag from the declaring class of the instance and
  refuses it on an extending contribution (`halt-extension`). In `print`, the per-instance halt list `hs` holds the
  domain halts; the flag replaces it with `TRUE` (`:297`).
- Interleave: `halt_<inst> := disj(hs)` (`:365`), the branch sets `next(halted) = halt_<inst>` and keeps every
  written variable under it (`:375-383`). Idle never halts (`:387`).
- Sync: `syncHalts` = `(en_<inst> & h)` for every `h` of every instance (`:302`), `halting := disj(...)`, the stop
  branch `halted | halting` first in every `case` and as `next(halted)` (`:390-405`).
- Print: `olPrint.ts:77` prints `when <pre>`; the flag is printed elsewhere in the operation line (to check in
  Phase 2).

## 4. Design

**A1.** Flatten resolves `haltWhen` of the head of the chain (the operation the instance takes its guard from)
with the same environment as `pre`, into an optional `OlFlatOperation.haltWhen`. The back end pushes its text into
`hs` after the domain halts; `halt: true` still dominates (`hs = ['TRUE']`). Both step modes then go through the
existing paths: Interleave `halt_<inst>`, Sync `(en & h)` in `halting`. `haltWhen` on an extending contribution is
the same `halt-extension` defect as the flag.

**A2.** Flatten resolves each `haltUnless` predicate as a property atom (object names, no `self`), into an
optional `OlFlatProgram.haltUnless`. The back end translates a predicate to text with `olExprToSmv`, then substitutes
each state variable by its post value in one simultaneous token pass (identifiers are unique in the `Namespace`,
constants never equal a variable, so a token-boundary replacement is sound):
- Interleave, per operation branch: the post value of a written variable is its guarded value (the same text the
  branch assigns when not halting), an unwritten one keeps its name. `!(P')` joins `hs` of that instance.
- Sync: the post value of a variable written by some operation is the `case` of its `ASSIGN` without the stop
  branch (`case en_a & g : v_a; …; TRUE : x; esac`); the halt is `(any_enabled & !(P'))` where `any_enabled` is
  inlined as the disjunction of the `en_` names, so a stutter never halts. It joins `halting`.
`olExprToSmv.ts` is outside the DOVE list, so the substitution is on text, not on the AST.

**S5.** In `fromCompiledNet.transition`, with `net.halting` non-empty, for each halting place `p` with net effect
`δ = post(p) - pre(p)` of `t`: `δ > 0` gives `true`; otherwise `p.[tokens] > -δ` (the post-marking is
`tokens + δ`, and the preset already guarantees `tokens ≥ -δ`, so `> -δ` is `tokens + δ > 0`). `haltWhen` is their
disjunction, set when not `false`, with a comment naming the places. A place untouched by `t` gives
`tokens > 0`, which covers the halting place marked in σ0 (netStep checks the whole post-marking, `:346-347`).

## 5. Test net with a halting place

No example carries the role; `compileModelRun` on `petri-producer-consumer` or `turnstile` and an override
`net: { ...run.net, halting: new Set([placeId(run, …)]) }` builds one, as the existing tests override nets
(`fromCompiledNet.test.ts:41-57`). The simulator replay uses `step` of `netStep.ts` with the run's own oracles.

## 6. Risks

- Golden drift: every new text is behind `haltWhen`/`haltUnless`/`net.halting`; the two examples have no role.
- Text substitution capturing a non-variable token: excluded by the namespace checks; an input or parameter name
  is never in the substitution map.
- Under Sync, A2 duplicates the `case` text inside `halting`: size only.

## 7. Questions

1. Does `haltUnless` apply to idle steps (discard, quiescence, Sync stutter)? Recommended: no, only fired steps,
   as R-SIM-149 («a discard or a quiescence fires nothing and never halts») and R-OL-12 («only fired steps»).
2. Initial state violating a `haltUnless` predicate: defect, note, or nothing? Recommended: nothing in this slice
   (no static check; the first fired step halts), as Reset never halts in R-SIM-149.
3. S5 form: `tokens + δ > 0` literally, or the folded `tokens > -δ` / `true`? Recommended: the folded form, fewer
   integer terms and the same truth on every enabled pre-state.
4. A new `.smv` golden for the halting net? Recommended: no new file in `fixtures/` (the oracle script would pick it
   up and `smvOracle.test.ts` would need verdict rows outside this scope); assert on text and record the nuXmv
   verdicts in the commit body.

## 8. Phase 2 outcome

Adopted unattended (RC-21, RC-25), all inside the perimeter: Q1 (A2 on fired steps only), Q2 (no static check of
σ0 against `haltUnless`), Q3 (the folded S5 form), Q4 (no new `.smv` golden). Marker: `ratified as recommended,
unattended`. Not written to `docs/decisions.md`: outside the DOVE list of the prompt; owed by the chat.

Code: `cc9fcf1b9`. One deviation from §4: under Sync the substituted `case` is parenthesized, `(case … esac)`.
Measured with nuXmv 2.2.0: turnstile with halting = {unlocked}, `INVARSPEC !halted` false, counterexample
tc, tc, tp, replayed on `netStep` through `simulate()`, halting at step 3, control fires; A1 and A2 counters false
under both modes (halt after inc ×3, inc ×2). Mutation bench 12/12. Gates: typecheck 0, build 0, objectLayer
118/118, existing goldens byte-identical, `oracle:smv` left the fixtures unchanged.
