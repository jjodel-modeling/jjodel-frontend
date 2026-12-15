# Discovery 2026-12-14 — the slow textual tests, measured

- Prompt-ID: P-2026-12-14-1858 (`docs/prompts/` file of the same ID), chat C-2026-12-13-2245
- Session: 6f0173f0-4821-4c56-a6fa-280a141b1cf6, resumed 2026-12-15 on Alfonso's amendment (measure at any load, back to back)
- Tree: `/Users/alfonso/jjodel-w-textslow`, branch `textual-slow-tests`, HEAD `07d3f728a`
- Executor: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference.

## Objective

`ebnfDelta.test.ts`, `ebnfDiagnostics.test.ts`, `lowerBound.test.ts`, `requiredParts.test.ts`
(`frontend/src/codegen/textual/__tests__/`) time out under load. Find where their time goes and make
them light without changing a test name, an input or an assertion.

## Method

Each file run alone with `--reporter=json` and `--testTimeout=1000000` (the real duration, not the 15 s
cut-off), through `scripts/run-quiet.mjs`, with `vm.loadavg` before and after. 8 cores. The load never
went under 6 on 2026-12-14 (Spotlight indexing, 7.9 to 9.1); Alfonso dropped the idle condition: before
and after are compared back to back in the same load window, the old version of each test file (a copy
from HEAD under a temporary name, `zzold_*.test.ts`, deleted after) on the HEAD `ebnfInverse.ts`, then the
new one. Idle-equivalent duration = measured / (1 + L/8), L the mean of the 1-minute load before and
after the run.

## Hypotheses

1. **The time is in one shared computation the tests repeat.** Holds. Measured: a probe timing
   `parseEbnf`, `inverseEbnf`, `forwardEbnf` on the opsem fixtures (load ~40): parse 0-5 ms, forward
   0-1 ms, `inverseEbnf` tiny2 4080 ms, tiny3 8046 ms, expr 284 ms. Every slow test calls `inverseEbnf`.
2. **The files call `inverseEbnf` many times on the same text.** Holds (read). `ebnfDelta` reads the
   Tiny template about 12 times (`mm(TINY2)` in each `it`), the edited texts T3, T4c and the literal pair
   twice each; `lowerBound` builds `grammarOf(tiny2)` in 6 tests; `requiredParts` inverses `TINY3_OLD` in
   4 tests (`requiredParts.test.ts:93`, `:200`, `:223`, `:277`), `TINY4_OLD`, tiny2 and tiny in 2 each;
   in `ebnfDiagnostics` the forward-printed fixture texts of the R-TXT-116 loop
   (`ebnfDiagnostics.test.ts:230`) are exactly the `plain` texts of the A1 loop (`:109`).
3. **Within one `inverseEbnf`, a single function takes most of the time.** Holds. Measured with an
   in-process CPU profile (`node:inspector`, tiny2 + tiny3, 9.3 s): inclusive 96.5% `recognizeIn`, 92.0%
   its closure `fwd` (53.1% `forwardEbnf`, 35.5% `ruled`). `fwd` is called once per candidate edit of the
   greedy record search; many candidates leave the draft as it was (an edit setting a field to the value
   it holds, the reset edits), so the same draft is printed and re-parsed many times.

## Before (step 1, each file alone, load 15 to 102, timeout lifted)

| File | Tests | Total | Five slowest |
|---|---|---|---|
| ebnfDelta | 31 | 137.7 s | same text empty delta (tiny2) 13.6; T3b 12.4; literal typed over 11.3; A4 class rename 8.7; T5 8.4 |
| ebnfDiagnostics | 28 | 67.9 s | every fixture relaid 19.4; out of both (opsem fixtures) 12.1; every fixture printed forward 10.8; V2 10.2; U2 6.6 |
| lowerBound | 14 | 52.9 s | lower bound 0 still warned 16.2; missing required part 8.5; tiny2 no LL(1) 8.3; gcd2 6.3; lower-bound-0 absent 6.0 |
| requiredParts | 21 | 261.1 s | mixed old and new 70.4; tiny4 new form (b) 57.3; tiny4 digest 36.8; tiny3 new form (b) 23.3; tiny2 new form (b) 20.5 |

## Plan, as executed

1. Test files: a module-level memo `inverseOf(text)`, one `inverseEbnf` per distinct text per file,
   `structuredClone` of the cached result on each call, so no test sees another's object (the result is
   plain data: `EbnfInverse` at `ebnfInverse.ts:53-60`). Every name, input and assertion unchanged; no
   corpus or seed count lowered.
2. Production, `ebnfInverse.ts:1101-1113`, local to `recognizeIn`: `fwd` memoized per search on a key that
   keeps an `undefined` field apart from an absent one (`tidy` keeps `undefined` style keys), so a hit is a
   draft equal field for field. No exported signature changes. Probe (load 3.4): tiny3 6039 → 1581 ms,
   tiny2 2888 → 2793 ms cold, 2400 → 1691 ms warm.
3. Timeouts only where earned (idle-equivalent over 5 s after 1 and 2).

## After (back to back, old on HEAD code then new, 1-minute load 3.2 to 6.3)

| File | Tests | Old total | New total | Old slowest | New slowest |
|---|---|---|---|---|---|
| ebnfDelta | 31 | 112.7 s | 42.7 s | 11.15 s (T3b) | 4.28 s (literal typed over) |
| ebnfDiagnostics | 28 | 23.6 s | 11.4 s | 6.94 s (every fixture relaid) | 5.18 s (same) |
| lowerBound | 14 | 18.6 s | 6.6 s | 4.97 s (lower bound 0 warned) | 3.48 s (same) |
| requiredParts | 21 | 91.9 s | 23.5 s | 23.25 s (mixed old and new) | 6.02 s (tiny4 digest) |
| four together | 94 | 142 s wall, 334.3 s summed | 46 s wall, 94.3 s summed | 24.39 s | 7.21 s |

Together the new files take 32% of the old wall time (28% summed). The slowest new test,
`tiny4/tiny4.ebnf: same metamodel and record (f)`, 6.02 s at mean load 5.83, is 3.48 s idle-equivalent;
in the four-file run the slowest, 7.21 s at mean load 4.20, is 4.73 s. No test is over 5 s
idle-equivalent: no timeout added. Names and counts: 94 and 94, the sorted lists of `file :: full name ::
status` diff empty.

## Side findings

- `requiredRepeats.test.ts` fails 5 tests on the tip (measured, 2026-12-15, with the HEAD
  `ebnfInverse.ts` and the same numbers with the new one): `expected { rewritten: 76, texts: true } to
  deeply equal { rewritten: 81, ... }`, `expected 65 to be 70` (`requiredRepeats.test.ts:515`),
  `expected +0 to be 2` (`:529`), seeds 65 vs 70, models 10546/3566 vs 11086/3732. Not in scope; a ticket.
- laneRun timings (harness front, not changed), one run, timeout lifted, load 8 to 74: `laneRun` 157 tests
  222.7 s max 6.9 s; `laneRunDirect` 38 tests 200.3 s max 19.0 s (one over 15 s, «a precondition
  dropped»); `laneRunVerifiedGates` 18 tests 86.7 s max 14.2 s; `laneRunMergeGates` 11 tests 42.5 s max
  9.0 s; `laneRunCeilings` 11 tests 30.8 s max 7.0 s; `laneRunLock` 7 tests 20.6 s max 5.8 s;
  `laneRunRouting` 13 tests 17.8 s max 4.7 s; `laneRunEngine` 7 tests 9.8 s max 3.7 s. All passed.

## Risks

- The `fwd` memo trusts `forwardEbnf` and `ruled` to be pure and their results to be read only by
  `recognizeIn`; read for `score`, `same`, `edits`, `search` (`ebnfInverse.ts:1114-1246`). The digests of
  `requiredParts` (metamodel and record of five texts) and the textual and opsem suites are the guard.
- The test memo holds every inverse of a file in memory for the file's run (hundreds of small objects in
  `ebnfDiagnostics`).

## Questions

1. `requiredRepeats.test.ts` red on the tip: which commit moved the corpus counts (81 → 76, 70 → 65)?

```findings
{"id":"P-2026-12-14-1858#F1","hypothesis":"Nearly all of inverseEbnf is the fwd closure of recognizeIn, called once per candidate draft of the record search","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/codegen/textual/ebnfInverse.ts","blob":"686a905c66b7ca1d41cc1429545809b65b913531","lines":"1101-1113"}],"depends_on":[{"path":"frontend/src/codegen/textual/ebnfInverse.ts","blob":"686a905c66b7ca1d41cc1429545809b65b913531"}],"quote":"try { o = ruled(forwardEbnf(mm, tidy(d) as SyntaxAnnotations, print)); } catch { o = undefined; }"}
{"id":"P-2026-12-14-1858#F2","hypothesis":"requiredParts reads TINY3_OLD in several tests, each a full record search before the memo","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/__tests__/requiredParts.test.ts","blob":"dc65e362a6179fee6bed912f3fc15b6c75311b69","lines":"200"}],"depends_on":[{"path":"frontend/src/codegen/textual/__tests__/requiredParts.test.ts","blob":"dc65e362a6179fee6bed912f3fc15b6c75311b69"}],"quote":"const old = inverseOf(TINY3_OLD);"}
{"id":"P-2026-12-14-1858#F3","hypothesis":"The forward-printed fixture texts of the R-TXT-116 loop are the plain texts of the A1 loop","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/__tests__/ebnfDiagnostics.test.ts","blob":"19edf4ac700d21904fd82f265313705da66a5f79","lines":"230"}],"depends_on":[{"path":"frontend/src/codegen/textual/__tests__/ebnfDiagnostics.test.ts","blob":"19edf4ac700d21904fd82f265313705da66a5f79"}],"quote":"const found = suffixIssues(forwardEbnf(f.mm, rec));"}
{"id":"P-2026-12-14-1858#F4","hypothesis":"requiredRepeats.test.ts is red on the tip, independent of this lane","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts","blob":"cce1afb1020676947dc56b505b72ef2e33b1af89","lines":"515"}],"depends_on":[{"path":"frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts","blob":"cce1afb1020676947dc56b505b72ef2e33b1af89"},{"path":"frontend/src/codegen/textual/ebnfInverse.ts","blob":"686a905c66b7ca1d41cc1429545809b65b913531"}],"quote":"expect(changed).toBe(70);"}
```
