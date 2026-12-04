# Discovery: EBNF extends comments, lane a2 (R-TXT-68, P3)

- Prompt-ID: P-2026-12-04-0905, prompt file `docs/prompts/claude_2026-12-04_0905_prompt_ebnf_extends_comments.md`
- Session: 697acd50-cc21-4992-8202-cab8c675cca4, chat C-2026-12-04-0035
- Tree: `/Users/alfonso/jjodel-w-ebnfext`, branch `ebnf-extends-comments`, HEAD `3c278b78f`
- Executor model: Claude Opus 5.5 (claude-opus-5-5)
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it rereads the files.

## Objective

Find where the printed EBNF can learn the direct supertypes of a class and the abstract classes the text drops, so
that `concreteGrammarEbnfSpans` prints the two comment forms of R-TXT-68 and `ebnfParse.ts` reads them back as data.

## Hypotheses under test

1. The concrete grammar already carries the supertypes of a class. **Falsified** (measured on `3c278b78f`):
   `command grep -c supers` gives 0 in `concreteGrammar.ts`, `baseGrammar.ts`, `ebnfParse.ts`; positive control 2 in
   `metamodel.ts` (`metamodel.ts:57` `readonly supers?: readonly string[];`). The base grammar drops them: an object
   rule is `{ t: 'object'; name; cls; named; features; nameBounds? }` (`baseGrammar.ts:36`).
2. Every abstract class reaches the concrete level as a base choice rule. **Holds** (read): `baseGrammar.ts:61`
   `return !!c && (!!c.isAbstract || concreteClassesOf(mm, cls).length > 1);` and `:74-75` push a choice for each such
   class, with `alts` possibly empty (abstract, no heirs) or of one (single heir).
3. Whether a choice is printed is known only after the derivation. **Holds** (read): `concreteGrammar.ts:406`
   `if (choice && choice.alts.length === 1) return { t: 'rule', name: clsOfObjectRule.get(choice.alts[0]) ?? choice.alts[0] };`
   collapses a single heir, and `:768` `for (const name of usedChoices) {` prints a choice only when some rule names it.
   So "an abstract class with no choice rule in the printed text" is computed after the `usedChoices` loop, against
   the `choice` rules actually pushed.
4. A comment after `;` is already accepted by the dialect parser. **Falsified** (read): `ebnfParse.ts:334-336`
   `if (this.tok.k === 'comment') { this.at.issue('syntax', this.tok.start, 'a comment outside a rule body');`; no
   test pins that message (`command grep -n "outside a rule body"` hits `ebnfParse.ts:335` only, the tests none; the same
   search finds the source line, its positive control).
5. The round-trip tests print back from `rules` alone. **Holds** (read): `__tests__/ebnfParse.test.ts:127`
   `expect(spaces(ebnfText(rules))).toBe(spaces(text));`. A comment-only line is not a rule, so the print back needs a
   list of top-level items.

## Files read

- `frontend/src/codegen/textual/baseGrammar.ts` (whole)
- `frontend/src/codegen/textual/metamodel.ts` (whole)
- `frontend/src/codegen/textual/concreteGrammar.ts` lines 60-199, 275-424, 566-623, 730-965
- `frontend/src/codegen/textual/ebnfParse.ts` (whole)
- `frontend/src/codegen/textual/__tests__/ebnfParse.test.ts` lines 20-279 (whole but the imports)
- `frontend/src/codegen/textual/__tests__/textual.test.ts` lines 22-36 (the §A.2 fixture)
- `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` §4-§7; `docs/discovery/discovery_2026-12-04_ebnf_import.md` Q4-Q7

## Plan (edits, no rewrite)

- `baseGrammar.ts`: optional `supers` on the object rule (direct supertypes, declaration order, set when non-empty);
  optional `abstract: { supers, own }` on the choice rule of an abstract class, `own` its own feature names in R-TXT-1
  order (attributes, then references, declaration order). `baseGrammarText` unchanged.
- `concreteGrammar.ts`: optional `supers` on `ObjectRule` (the class's own rule, not the groupBy subset rules of
  `:620`, which are views of the same class); optional `abstracts` on `ConcreteGrammar`, the abstract classes whose
  choice is not among the printed rules, in metamodel order. The printer appends ` (* extends S1, S2 *)` after ` ;` and
  inserts the comment-only lines after the last object rule, before the first choice or enumeration. Chunks of the
  comments are plain strings: no literal span moves inside a literal.
- `ebnfParse.ts`: two attachments, `extends` and `abstract`, recognized after the existing ones so no current payload
  changes meaning; an `EbnfRule.comments` for the comments on the line of its `;`; an `items` list in `EbnfParse` with
  the rules and the abstract comment lines in text order; `ebnfText` takes items. Any other top-level comment stays an
  issue, as today.

## Risks

- R1: an operator class whose object rule is removed (`concreteGrammar.ts:793` `rules.splice(i, 1)`) loses its
  `extends` comment with the rule; the expression comment names the class only. Residual, outside R-TXT-68's wording.
- R2: an abstract class with a printed choice gets no line, so its own supertypes stay implicit; the inverse recovers
  them from the choice containment of the import discovery's probe (Q4). As R-TXT-68 words it.
- R3: a feature name that is not an identifier makes the abstract payload fall back to `text`.

## Questions

None blocking; R1 and R2 are reported for lane c2.
