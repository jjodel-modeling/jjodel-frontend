# Discovery: the suffix `_` of an EBNF rule, measured before the check

- Prompt-ID: P-2026-12-11-1845 (`docs/prompts/claude_2026-12-11_1845_prompt_ebnf_choice_suffix.md`)
- Chat: C-2026-12-10-2336
- Tree: worktree `jjodel-w-ebnfsuffix`, branch `ebnf-choice-suffix`, HEAD `06b828f04`
- Executor: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference: whoever uses it downstream rereads the real files.

## 0. Answer in brief

- No grammar the forward printer emits violates U1 or U2: 132 forward texts of the fixtures (every record, every catalog style), 200 seeds, the 3 opsem fixture texts (which are also the two «New EBNF» templates). Zero hits. Measured.
- Today an object-shaped rule with the suffix (`Foo_ ::= "foo" x=INT ;`) silently becomes a concrete class named `Foo_`. The only issue is an A1 `roundtrip` warning, which does not block. Measured.
- Today an alternation of rule references without the suffix (`S ::= A | B ;`) becomes an empty concrete class `S`, unrelated to `A` and `B`. A member made only of literals becomes an enumeration. On Tiny version B, `Type` and `Stmt` become empty concrete classes and `BoolType` becomes an enumeration. Measured.
- The same alternation written over two lines (`S ::= A\n | B ;`) is read as an expression rule: it gives an abstract class named `""`, the empty string, and drops the feature that used it. Measured. U2 covers this case.
- A single-reference alias (`A ::= B ;`) gives an empty concrete class `A`, and `B` does not extend it. Measured. Left legal, see Q1.
- Seed 133 is not related: its forward text holds no violation. Measured.
- The checks belong in `ebnfInverse.ts`. Its issues are the ones that block the import, the Apply and a draft save, and the parser, by design, does not classify rules (§3).
- The EBNF Monaco language registers no code-action provider, so there is no quick fix. The fix goes in the message, and a ticket is opened.

## 1. Goal and hypotheses under test

Goal: measure what the inverse does today on the three shapes of the prompt, and check that the forward printer cannot emit a violation before the check is added.

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The forward printer never emits a rule that violates U1 or U2 | holds, measured (§2.2) |
| H2 | An object-shaped rule with `_` becomes a class named with the `_`, with no blocking issue | holds, measured (§2.1 a1, a2) |
| H3 | An alternation of rule references without `_` does not give an abstract class with its members as heirs | holds, measured (§2.1 b1..b3, b5) |
| H4 | The A1/A2 red on seed 133 is related to the suffix | falsified, measured (§2.2) |
| H5 | An inverse issue whose code is neither `shape` nor `roundtrip` blocks the import, the Apply and the save of a draft | holds, read (§3) |
| H6 | The EBNF tab's language registers a code-action provider | falsified, read (§3) |

## 2. Findings

### 2.1 What the inverse produces today (measured)

Probe: a temporary vitest file in `frontend/src/codegen/textual/__tests__/`, deleted after the run. Its output is `.agent-logs/suffix-probe.md` (gitignored). Measured on HEAD `06b828f04`. Columns: the input, the classes of the metamodel (name, abstract, supers, features), the enumerations, the issues.

| Case | Input (rules after `Model`) | Metamodel | Issues |
|---|---|---|---|
| a1 | `Foo_ ::= "foo" x=INT ;` | class `Foo_` concrete, `x:EInt` | `roundtrip@2:17` only (warning) |
| a2 | a1 beside `Foo ::= "bar" y=INT ;` | classes `Foo_` and `Foo`, unrelated | `roundtrip@2:17` only |
| a3 | `S_ ::= (A \| B) ;` | concrete class `S_` with no features, `A` unrelated, `B` an enumeration | `roundtrip@2:8` only |
| a4 | `Foo_ ::= "a" x=INT` / `\| "b" ;` (two lines) | abstract class `Foo` with no features: `x` and both alternatives are lost | `roundtrip@1:12` only |
| b1 | Tiny version B (TINY_A with its postfix stars fixed) | `Type` and `Stmt` concrete, no features, no heirs; `BoolType` an enumeration `["bool"]` | `shape` ID, `shape` EXPR, `roundtrip@1:1` |
| b2 | `S ::= A \| B ;` `A ::= "a" x=INT ;` `B ::= "b" ;` | `S` concrete and empty, `A` unrelated, `B` an enumeration | `roundtrip@2:7` only |
| b3 | b2 with `P ::= "p" {s+=S} ;` | `P.s : S`, the empty concrete class: nothing can be put in `s` but an `S` | `roundtrip@2:11` only |
| b4 | b3 in the legal form (`S_`, members `(* extends S *)`) | `S` abstract, `A` and `B` extend it, `P.s : S` | `roundtrip@2:11` only (the style's braces) |
| b5 | b3 with `S ::= A` / `\| B ;` over two lines | abstract class named `""` (empty string); `P` loses `s` | `shape@2:1 s: the rule S is not defined`, `roundtrip` |
| c1 | `A ::= B ;` `B ::= "b" x=INT ;` | `A` concrete and empty, `B` does not extend `A` | `roundtrip@2:7` only |
| c2 | c1 with `P ::= "p" {a+=A} ;` | `P.a : A`, the empty class | `roundtrip@2:11` only |
| d1 | `X ::= "x" [name=NAME] ;` `Y ::= "y" ; (* extends X *)` `X_ ::= X \| Y ;` | `X` concrete, `Y extends X`: the concrete-with-heirs form reads back | `roundtrip@1:12` only |

Every case outside d1 and b4 produces a metamodel the author did not mean, and none of them blocks: `roundtrip` and `shape` are warnings in the import dialog and do not block the Apply (§3).

### 2.2 The forward printer cannot emit a violation (measured)

The probe parsed each text with `parseEbnf` and flagged, outside `Model`:
- a rule ending in `_` that is not multiline and whose body is not the empty sequence, one rule, or an alternation of rules (U1);
- a rule not ending in `_` whose body is an alternation of rule references only, on one line or several (U2);
- a multiline rule not ending in `_`.

Corpus:
- `fixtures()` of `__tests__/ebnfFixtures.ts`, each with no record and with each of its records, under `underStyles`: 132 texts, 0 hits.
- `generated(seed)` for seeds 1..200, copied verbatim from `__tests__/ebnfInverse.test.ts:306-431`: 0 hits.
- `frontend/src/model/opsem/__tests__/fixtures/{expr/expr.ebnf, tiny/tiny.ebnf, tiny2/tiny2.ebnf}`: 0 hits. `ui/ebnfTemplates.ts:6-7` imports two of these files as the «New EBNF» templates.

Positive control: the same predicate flags `Type` and `Stmt` on TINY_B (b1), and `S` on b2 and b5.

Seed 133's forward text has `Alpha_ ::= Alpha | Bravo ;` and no violation, so its known A1/A2 red is not caused by anything this lane touches.

Read: why the printer cannot emit a violation.
- `baseGrammar.ts:59` `export const choiceRuleName = (cls: string): string => \`${cls}_\`;` and `:83` `rules.push({ t: 'choice', name: choiceRuleName(c.name), cls: c.name, alts: concreteClassesOf(mm, c.name).map(k => objectRuleName(k.name)), ...abstract });`: every choice rule carries the suffix.
- `concreteGrammar.ts:837` `if (!ops.length) { rules.push({ t: 'choice', name, body: { t: 'alt', alts: c.alts.map(a => ruleRef(a)) } }); continue; }`: a choice rule with no operators is an alternation of rule references.
- `concreteGrammar.ts:1068` `out.push(...n.primaries.map(p => nodeText(p)), [open, \` ${R} \`, close]);`: an expression rule always ends with the grouping alternative `"(" R ")"`. The concrete grammar types it as `t: 'choice'` (`:840`), so an expression rule is the choice rule of a class that has operators.

### 2.3 The classification today (read)

- `ebnfInverse.ts:211` `if (r.multiline) kinds.set(r.name, 'expr');`: every multiline rule is an expression rule, whatever its name.
- `ebnfInverse.ts:212` `else if (r.name.endsWith('_') && ((r.body.t === 'seq' && r.body.items.length === 0) || r.body.t === 'rule' || (r.body.t === 'alt' && r.body.alts.every(a => a.t === 'rule')))) kinds.set(r.name, 'choice');`
- `ebnfInverse.ts:213` `else kinds.set(r.name, 'object');`: an object-shaped `Foo_` falls here (a1).
- `ebnfInverse.ts:327` `if (k === 'choice' || k === 'expr') return name.slice(0, -1);`: the class of an expression rule drops the last character whether or not it is `_`. This is why b5 gives the class `""`.
- `ebnfParse.ts:407` `const multiline = body.t === 'alt' && this.text.slice(body.span.start, endOf(body)).includes('\n');`: "multiline" is layout only. Breaking a line is enough to turn a choice rule into an expression rule (a4, b5).

## 3. Where the checks go (read)

- `ui/openTextualTab.tsx:439` (import) `if (inv.issues.some(i => i.code !== 'shape' && i.code !== 'roundtrip')) return refused('The EBNF has errors.');`
- `ui/openTextualTab.tsx:547` (`planEbnf`, Apply and the EBNF tab's markers) `const errors = after.issues.filter(i => i.code !== 'shape' && i.code !== 'roundtrip');`
- `ebnfDrafts.ts:52` (draft save) `if (plan.errors.length || !plan.delta || plan.delta.issues.length) return 'keep';`
- `ui/EbnfImportDialog.tsx:61` `level: i.code === 'shape' || i.code === 'roundtrip' ? 'warning' : 'error',`
- `ebnfParse.ts:3-6`: "a name is an object, choice or enumeration rule alike … recognizing them needs the rule table and the style, and is lane c's".

So an `inverseEbnf` issue with a new code blocks all three paths with no change in the UI. The parser does not classify rules by design. Choice: the two checks go in `ebnfInverse.ts`, next to the classification at `:209-214`, with two new codes in the `InverseIssue.code` union (`ebnfInverse.ts:24`). Neither code exists in the tree yet: global grep for `choice-suffix` and `choice-unsuffixed` returns nothing; positive control `'roundtrip'` found in 3 files.

Code actions: `ui/textualMonaco.ts:230-231` registers `EBNF_LANGUAGE_ID` with a Monarch tokenizer only. The one `registerCodeActionProvider` is at `:348`, for `TEXTUAL_LANGUAGE_ID`. Global grep for `registerCodeActionProvider` in `frontend/src` finds only `textualMonaco.ts` and a test. So there is no quick fix in this lane, and a ticket is opened.

User docs: no page documents the dialect. `grep -rli ebnf` over `docs/` outside discovery, prompts, spec, sessions, log and decisions finds only memos, inventories and audits. `docs/USER_GUIDE.md` has no match. `frontend/src` has no `.md`/`.mdx` page on it; the `.md` files that mention EBNF are the JjTL spec and its CLAUDE/AGENTS.

## 4. Design for phase 2 (from the measures)

- U1 holds for every rule whose name ends in `_` except an expression rule. An expression rule is narrowed to a multiline rule that has the grouping alternative `"(" Name ")"` naming itself, which is what `concreteGrammar.ts:1068` always prints. Without that alternative, a4 would keep losing its content silently.
- U2 holds for a rule, `Model` excepted, whose body is an alternation of two or more rule references and nothing else, on one line or several (b5).
- The classification of `ebnfInverse.ts:211-213` is not changed beyond the check: a rule U1 refuses still reads as before, but the error now blocks the import, the Apply and the draft save, so the class `Foo_` can no longer reach a metamodel.

## 5. Dependencies and risks

- Widening the `InverseIssue.code` union is a change to an exported interface (rule 11). Every consumer compares against `'shape'`/`'roundtrip'` (§3), and none switches exhaustively on the code.
- A stored EBNF text that violates the rule shows the error when its tab opens, and its Apply stays blocked until it is fixed. There is no migration (prompt).

## 6. Questions

1. The alias `A ::= B ;` (c1, c2) gives an empty concrete class with no tie to `B`. Recommended: a later lane makes an unsuffixed single reference an error too, with the message «rename to `A_`», since by U1 it is a one-member choice.
2. A multiline expression rule without `_` (`E ::= left=E "+" right=E (* … *) | … | "(" E ")"`) gets the class name `E` minus its last letter (`ebnfInverse.ts:327`; read, not run). Recommended: a check «an expression rule ends in `_`», in its own lane.
3. U1 exempts only an expression rule with its `"(" Self ")"` alternative (§4). Recommended: keep it; it is what the printer emits and it catches a4.
4. The `InverseIssue.code` union widens by two codes (§5). Recommended: accept it as the minimal form of the «distinct codes» the prompt asks for.

## 7. 2026-12-12: the alias and the expression rule, measured (P-2026-12-12-0035)

Tree: worktree `jjodel-w-ebnfalias`, branch `ebnf-alias-suffix`, HEAD `d62366b7c` before the check. Probe: a temporary vitest file in `frontend/src/codegen/textual/__tests__/`, deleted after the run; output `.agent-logs/alias-probe.md` (gitignored).

| Case | Input | Metamodel | Issues |
|---|---|---|---|
| e1 | `tiny/tiny.ebnf` with every `Expr_` renamed `Expr` | abstract class `Exp`; `Or`..`Neg` extend `Exp` with no features (`left`, `right`, `operand` lost); `IntLit` and `VarRef` extend `Expr`, which is not a class; `If.cond : Exp` | `roundtrip@6:34` only (warning) |
| e2 | `E ::= left=E "+" right=E (* Add, … *)` / `\| v=INT` / `\| "(" E ")" ;` used by `P ::= "p" e=E ;` | abstract class `""`; `Add` with `left`, `right` of no type; `P` loses `e` | `shape@2:1 e: the rule E is not defined`, `roundtrip` |
| e3 | `tiny/tiny.ebnf` as is (control) | abstract `Expr`, operator classes with their features | none |
| c2 | §2.1 c2 again | `A` concrete and empty, `B` does not extend it | `roundtrip@2:11` only |

So Q2 of §6 holds as read: the class of an unsuffixed expression rule is its name less the last letter, with no blocking issue.

After the check (e117a7afe): V1 reports `choice-unsuffixed` on c1/c2, V2 reports `expr-unsuffixed@14:1` on e1 and at the head of e2. Corpus, the same predicate the code uses: the forward-printed fixtures under every record and style (test `ebnfDiagnostics.test.ts`), the three opsem texts, and `generated(seed)` for seeds 1..200 copied verbatim from `ebnfInverse.test.ts` into a deleted probe: 0 hits on all three; positive control e1: 1 hit. Output `.agent-logs/seed-probe.md`.

Mutation bench on the checks, against `ebnfDiagnostics.test.ts`: dropping V1, dropping the guard that keeps a U2 alternation from being reported twice, testing `multiline` instead of the kind `expr` (which would flag a cascade's primary), and dropping the suffix test of V2 each fail at least one test. A `Model` guard in V2 survived: `Model` never gets a kind, so it was removed.
