# Discovery 2026-12-13: a call class with a name keyword loses its name

- Prompt-ID: P-2026-12-13-1650, `docs/prompts/claude_2026-12-13_1650_prompt_forward_ebnf_call_name.md`
- Session: lane session of P-2026-12-13-1650 (id not exposed to the agent)
- Tree: `~/jjodel-w-ebnfcallname`, branch `forward-ebnf-call-name`, HEAD at start `93b20ab0a`
- Executor: Anthropic Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Re-read the real files.

## 1. Hypotheses

1. H1: the defect is in the EBNF printer itself (`forwardEbnf`, `ebnfInverse.ts`). **Falsified.** `forwardEbnf` passes through to the concrete grammar (read, `frontend/src/codegen/textual/ebnfInverse.ts:78`: `return concreteGrammarEbnf(deriveConcreteGrammar(base, withStyleOptions(styleOf(resolved.style.base), resolved), resolved), options);`).
2. H2: the defect is in the derivation of the concrete grammar, so the parser and the model printer lose the name too. **Holds** (measured, below).
3. H3: the defect is limited to a class whose only feature is its name. **Falsified.** It hits every call class with a name keyword (measured with an extra feature `x`).

## 2. Findings

Cause (read on `93b20ab0a`), `frontend/src/codegen/textual/concreteGrammar.ts`:

- `:783` `if (r.named && sh.nameKeyword === undefined) head.push(...)`: with a name keyword the head gets no name.
- `:784-791` `if (sh.call) { ... return { t: 'seq', items: [...head, { t: 'p', text: '(', ... }, ...args, { t: 'p', text: ')', ... }] }; }`: the call branch returns here.
- `:794-797` `if (r.named && sh.nameKeyword !== undefined) { ... items.push({ t: 'opt', feat: 'name', ... }) }`: the block and line layouts add the name part here, after the return of the call branch.
- `:382` `let nameKeyword = a.name?.keyword;`: the shapes accept a name keyword with `layout: 'call'`. Nothing refuses the combination.

Measured on `93b20ab0a` (probe, then `__tests__/callNameKeyword.test.ts`: 4 of 6 red), class `A { name; x: EInt [1] }` with record `{ A: { layout: 'call', name: { keyword: 'called' } } }`:

| | before | after (`beeb249a8`) |
|---|---|---|
| EBNF, name only | `A ::= "A" "(" ")" ;` | `A ::= "A" ["called" name=NAME] "(" ")" ;` |
| EBNF, with `x` | `A ::= "A" "(" x=INT ")" ;` | `A ::= "A" ["called" name=NAME] "(" x=INT ")" ;` |
| inverse record of `A` | `{ layout: 'call' }` | `{ layout: 'call', name: { keyword: 'called' } }` |
| model text of `{ name: foo, x: 3 }` | `A(3)`, read back `{ x: 3 }` | `A called foo(3)`, read back `{ name: foo, x: 3 }` |

Before the fix A1 passed by losing the name on both sides; A2 lost the name keyword, which is not one of the losses L1..L15.

**The model text of these classes changes**: an object of a call class with a name keyword printed `A(3)` and now prints `A called foo(3)`; without a name set it still prints `A(3)` (guard test). A stored text `A(3)` still reads, as an object without a name. No other layout changes: the fix runs only under `sh.call && r.named && sh.nameKeyword !== undefined`.

Placement: option A of the hard stop (name part in the head, as the head name of a call without a keyword, `"A" [name=NAME] "("`; the token after the part is always `"("`, so it cannot make an LL(1) conflict), chosen by Alfonso in chat C-2026-12-13-0108 at 19:16. Option B (`"A" "(" ... ")" ["called" name=NAME]`) also round-tripped in a probe and was not taken. No row of `docs/decisions.md` decides the placement: `command grep -n "layout call\|layout: 'call'\|call layout"` returns nothing; positive control on the same file and tool, `command grep -n "name keyword"`, returns 2 lines (7688, 7699), neither about a call.

## 3. Tests, each file alone, before (`93b20ab0a`/`4122b8931`) and after (`beeb249a8`), node v22.23.3

Identical counts on: `ebnfInverse` 16, `annotations` 36, `blockTokens` 72, `ebnfImport` 6, `ebnfIslands` 6, `ebnfLiterals` 55, `ebnfParse` 41, `ebnfRefusals` 5, `portLine` 23, `styleTokens` 61, `syntaxRecord` 45, `textual` 21, `textualTab` 14, `styleCheck` 70 + 2 skipped, `syncrtlRoundTrip` 4 (all green). `requiredParts` 21 green before; after, one test timed out at 15 s in the sequential run (load average 222 at the time), and 21/21 green alone. `requiredRepeats` 4 red before and after on node 22, the same 4 test names (the engine-dependent seeds of `docs/discovery/discovery_2026-12-13_trunk_reds.md`); 27/27 on node v26.8.1 after the fix. `npx tsc --noEmit` exit 0. Logs in `.agent-logs/` (`before-*`, `before2-*`, `after-*`, `after2-requiredParts-*`, `after-req-node26-*`).

Not run: the seeded corpus of P-2026-12-13-1300 (seeds 115, 135), which lives uncommitted in `~/jjodel-w-seededcorpus` and was out of bounds for this lane.

## 4. Open questions

1. When P-2026-12-13-1300 resumes, do seeds 115 and 135 pass A1 and A2 on this fix once merged?
