# Discovery: SyncRTL read-back defects and forward guards of the textual notation

Prompt: P-2026-12-05-0018 (chat C-2026-12-04-0035). Decisions: R-HWF-8, R-TXT-64, R-TXT-60 §2.
Worktree `/Users/alfonso/jjodel-w-txtfix`, branch `textual-syncrtl-fixes`, base `56aee667e`.

## 0. Answer in brief

Both defects reproduce on the trunk example (`frontend/public/examples/syncrtl/`, models `arb3` and `battery-alu`)
with the best record of the q4 probe: a new test, `syncrtlRoundTrip.test.ts`, prints each model, reads the print
back and compares the two models as trees; both fail before the fix (measured).

| Defect | Root cause | Layer | Fix |
|---|---|---|---|
| 1, `else` read back as an arm | `concreteGrammar.ts:692` and `:710`: an inline containment in a block class drops the keyword the record gives, so `Case ::= "case" "{" {arms+=Arm} [otherwise=Expr_] "}"` puts a positional expression right after a repetition of `Arm`, whose first token is an expression too | derivation (grammar) | keep the record's keyword of an inline containment in a block class (`["else" otherwise=Expr_]`) and reserve it when it is a word, so the repetition stops at it |
| 2, trailing expression swallows what follows | `printer.ts:496-501`: `parens` treats every primary as atomic, but a primary whose rule ends in an unbracketed expression (`Slice ::= "slice" ["hi" hi=INT] ["lo" lo=INT] [op=Expr_]`, likewise `Ite`, `Extend`, `Update`) is read back by a climb from `-Infinity` (`parser.ts:1025`, `expression`), which takes every operator after it | printer | an open-ended primary prints in parentheses wherever an operator token can follow it (not at the right edge of the expression) |

Grammar check (item 3): defect 1 is already detected. `checkStyle` reports three errors on `Case.arms` («not LL(1): ID,
... can both start the repeated part and follow it», «the repeated part can be empty», and the optional part); the
discovery of 2026-12-04 read the issues of `textualNotation` only, which do not run `checkStyle` (measured with a probe
on the same record). Defect 2 is not detected: the LL(1) walk of an `expr` node (`styleCheck.ts:504-524`) checks the
starts of the primaries, never that a primary can end in an expression. Added: a notice located on the class of such a
primary, through a helper shared with the printer, so the two cannot disagree.

Forward guards (item 4): refuse, not escape. Details in §4.

## 1. Reproduction (measured)

Probe, a temporary vitest file not committed: the record `RECORD` of
`docs/discovery/harness/probe_2026-12-04_syncrtl_q4_textual.test.ts:81-154`, the metamodel read from
`frontend/public/examples/syncrtl/SyncRTL.ecore` by the probe's builder, the models read from the two `.xmi` files.

- Derived rules: `Case ::= "case" "{" {arms+=Arm} [otherwise=Expr_] "}"`, `Arm ::= [cond=Expr_] [":" value=Expr_]`,
  `Slice ::= "slice" ["hi" hi=INT] ["lo" lo=INT] [op=Expr_]`, `Extend ::= "ext" ["width" width=INT] ["sign" sign=BOOL] [op=Expr_]`.
- `textualNotation` issues: one notice (`Case.otherwise: inline: the keyword is not printed`), two errors on
  `Update.index`/`Update.value` (`,` is the list token). `checkStyle`: 18 LL(1) errors, three of them on `Case.arms`.
- battery-alu prints `wire cat ... = slice hi 1 lo 0 imm, slice hi 1 lo 0 a, 0 : word(1)` and
  `property concat_parts ... = slice hi 4 lo 3 cat == slice hi 1 lo 0 imm & ...`: the first slice reads `imm, slice ...`
  as its operand.
- The new test fails on both models at the tree comparison, with no parse error.

## 2. Defect 1, root cause

`concreteGrammar.ts:710`, `if (a.inline) return { t: 'opt', feat, item: { t: 'seq', items: [...blank, ...content] } }`:
the keyword `kw` computed at `:672` is not in the sequence; `:692` reports it as a notice. In a one-line class the same
annotation keeps the keyword (`:699-701`). With `otherwise` positional and `arms` a repetition of `Arm`, whose `cond` is
a positional expression, the parser (LL(1), no backtracking: `parser.ts:1313-1322`) reads `last` as a fourth `Arm`
with only `cond` set. No print of the case can read back: the text has no token that ends the repetition.

Fix: in a block class an inline containment with a keyword prints it before the child, as the one-line class does. A
word keyword joins the reserved names (the mechanism of the per-block words, D2, `concreteGrammar.ts:827-829`) so that
`canAt` (`parser.ts:641`) does not take it for the `ID` an `Arm` starts with; a name equal to it is quoted by the
printer (`printer.ts:298`). A record with `inline` and no keyword, or `keyword: ''`, prints as before.

## 3. Defect 2, root cause

The printer's contract (`printer.ts:482-485`): a child prints without parentheses only where the climb reads it whole
and stops where the slot ends. `parens` (`:496-501`) returns false for any object that is not an operator. A keyword
primary whose last part is an expression is not whole: its expression is read by `expression` from `-Infinity`
(`parser.ts:1025-1029`), so it behaves as a prefix operator of the loosest precedence. The parser's longest reading is
the usual convention for such constructs (as for a dangling `else`); the printer is what departs from it.

Fix: a helper `endsInExpression(g, rule)` in `concreteGrammar.ts` says whether a print of a rule can end in an
expression with no token after it (walking the body from its end through optional parts; a block, a list or a keyword
closes it). The printer passes down whether a slot is at the right edge of the expression (`tail`): the last operand of
an n-ary chain, the right operand of a binary, the operand of a prefix inherit it; a left operand, a non-last operand and
a call-form argument followed by a separator do not. An open-ended primary off the right edge prints in parentheses,
which the parser reads (`parser.ts:1011-1017`). Prints of grammars with no open-ended primary are unchanged.

## 4. Forward guards (item 4)

Rule names (`baseGrammar.ts:58-59`, renamed by `concreteGrammar.ts:785`): `Model`, one rule per concrete class named
after it, `X_` for an abstract class or one with concrete heirs, one per enumeration. Grouping rules already avoid
taken names (`concreteGrammar.ts:595-597`, `:631-633`); the others are not checked. The parser keys rules by name, so a
duplicate also breaks the text notation, not only the EBNF.

Literals: R-TXT-60 §2 prints quoted literals unescaped; the import refuses a literal holding `"`, an empty one, one with
no closing quote on its line, and a comment payload holding `*)` (`ebnfParse.ts:240-271`). Style tokens and feature
keywords already refuse `"` (`annotations.ts:163`, `:177-183`); operator symbols do not (`annotations.ts:166`), and the
metamodel's own names (enumeration literals, a class or feature name used as its default keyword) are not checked; a
derived-name pattern lands in a comment unchecked.

Choice: **refuse**. `concreteGrammarEbnfSpans` checks its own output at one choke point (every quoted literal passes
through `quoted` with its origin) and, on a refusal, prints nothing and returns the located refusals; `textualNotation`
adds them to its issues as errors, so the Text tab and the EBNF view show them. Why refuse keeps A1: a refused grammar
is not in the image of `forward`, so `forward(inverse(G)) = G` is untouched for every `G` still printed, and the import's
own refusals (R-TXT-64, R-TXT-65) mirror the guard. Escaping would add a construct to a dialect §2 defines without one:
A1 would hold only if `ebnfParse` learned to unescape, a change of the spec and of the import, and a `\` would then need
escaping too. Located: a duplicate on `class C`, `enumeration E` or `rule X`; a literal by its origin (`class C`,
`C.f`, `enumeration E`, `style.<param>`).

## 5. Plan and files

All under `frontend/src/codegen/textual/`:

1. `concreteGrammar.ts`: defect 1 (`:692`, `:710`, reserved words at `:827-829`); `endsInExpression`; `ebnfRefusals` and
   the refusal in `concreteGrammarEbnfSpans` (optional `refused` in its return type).
2. `printer.ts`: the `tail` flag and the parentheses of an open-ended primary.
3. `styleCheck.ts`: the notice on an open-ended primary.
4. `syntaxRecord.ts`: the refusals in the issues of `textualNotation`.
5. `__tests__/syncrtlRoundTrip.test.ts` (new): the q4 measure on `arb3` and `battery-alu`, one test per guard.

The gallery and the codegen examples carry no syntax record (measured: 0 records in the 11 `.jjodel` files under
`frontend/public/`, with `exprBinding` found in the two SyncRTL files as a positive control), so they print with the
unannotated grammar, which has no expression and no inline containment: their printed text cannot change. Gates:
typecheck, build, vitest of `src/codegen/`, `check:scripts`, `check:addonly`, `check:docs`.
