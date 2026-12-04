# Discovery: operand bounds in the operator comment, lane a3 (P-2026-12-04-1125)

Date: 2026-12-04. Chat: C-2026-12-04-0035. Read-only phase of lane a3, written before any product file.
Inputs: R-TXT-69, R-TXT-62 (`docs/decisions.md`), the lane c2 entry (`docs/log-inbox/codegen.md`), the code of
`concreteGrammar.ts`, `ebnfParse.ts`, `ebnfInverse.ts`, `metamodel.ts` and the fixtures of `__tests__/`.

## 1. Where operand bounds live

- Source: the operand's `TextReference` `lower`/`upper`, read by `boundsOf` (`metamodel.ts:117`), which is undefined
  when the feature declares neither: the source lane a uses for assignments (`concreteGrammar.ts:635..737`). In the
  app every feature declares both when the D-layer has them (`ui/TextualTab.tsx:163`); undefined is the no-lookup case.
- The operator is built at `concreteGrammar.ts:450` (`ExprOperator`, operands by name only) from `r.features`, whose
  `feature` carries the bounds; the comment is printed by `exprAlternatives` (`concreteGrammar.ts:937`).
- The dialect parser reads the comment with `BINARY` / `UNARY_NARY` (`ebnfParse.ts:118-143`) into the `operator`
  attachment; the inverse builds the operand features at `ebnfInverse.ts:344-346`, with no bounds.

## 2. The bounds the form implies

R-TXT-62's own terms: `a=R` in a binary or prefix alternative is a required single value, 1..1 (the R-TXT-69 example
prints `lhs 0..1`); the n-ary form `a+=R s a+=R {s a+=R}` is a repetition, 0..*, which is also what the inverse
gives an n-ary operand today. The inverse reads a missing operand entry as those bounds.

Consequence, stated not hidden: an operand that declares no bounds (no lookup) prints no entry, and the inverse reads
a binary or prefix one back as 1..1. Every fixture of the inverse is lifted to coherent bounds (c2 discovery §1), so
none has such an operand; the seeded operators declare their operand bounds, as the app does. A metamodel with no
lookup and an undeclared binary operand is outside the image the tests measure, the same boundary as c2's lift.

## 3. Which fixtures change

None of the printed texts. The coherent BOOL / ARITH fixtures declare `lower: 1` on every binary and prefix operand
(1..1, the implied bounds) and nothing on the n-ary ones (no declared bounds); the uncoherent `BOOL_MM`, `ARITH_MM`,
`PORT_MM` of the other suites declare nothing. So no comparison of printed EBNF changes and no model text or accepted
grammar can (the comment is text only). What changes: U1 leaves the normalizer and `FIXTURE_LOSSES` (BOOL_CLIKE,
BOOL_PASCAL, ARITH_CLIKE), U2 becomes L15 (the same five cases), the seeded generator gains operator classes, and
one printer test per fixity pins a non-default operand bound.
