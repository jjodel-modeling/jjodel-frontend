# Discovery 2026-12-04: typed references and multiplicities as EBNF comments (P-2026-12-04-0058)

Lane a of the EBNF import (R-TXT-60), prerequisites P1 and P2 of
`docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` §5, ratified as R-TXT-61 and R-TXT-62.

## 1. Where the bounds live

- The D-layer holds both bounds on every feature element: `lowerBound` and `upperBound`, defaults 0 and 1
  (`model/logicWrapper/LModelElement.tsx:1246-1247`, and the same pair at 2166, 2214, 2361), `-1` for unbounded.
- `ui/TextualTab.tsx:161-164` `textInputOf` already reads both off the lookup (`boundsOf`) into `TextAttribute.lower/upper`
  and `TextReference.lower/upper` (`metamodel.ts:17-19, 48-49`), for the hover (step B1). The Text tab passes the
  lookup (`TextualTab.tsx:267`), so the EBNF it shows has the bounds. Without a lookup (`textualView`,
  `metamodelGrammar`) no feature carries bounds, and no bounds comment is printed.
- `metamodel.ts:138-151` `classFeatures` drops them: `TextFeature` has `many` but no bounds.
- `annotations.ts:105` `ElementIds.features[].lower` (`syntaxRecord.ts:184-185`) carries the lower bound only, and only
  reaches the grammar as the set `mandatory` (lower at least 1). It has no upper bound, so it cannot close L2 alone.
- `languageService.ts:157-161` `bounds` already resolves the pair the same way: lower defaults to 0, upper to `-1` when
  many and 1 otherwise.

Path chosen: the one the hover already uses. `TextFeature` gains optional `lower` and `upper`, copied by `classFeatures`
when the declaration has them. Everything stays inside `frontend/src/codegen/textual/`.

The `name` feature is filtered out of the base rule's features (`baseGrammar.ts:79-80`); its bounds reach the grammar
through a new optional `nameBounds` on the base object rule, only when declared.

## 2. Which nodes carry a REF

`single` in `concreteGrammar.ts:551-563` turns a base `ref` value into `{ t: 'xref', type, targets }`, `type` the
reference's declared type (`baseGrammar.ts:65`, `f.type`). It sits under an `assign` (`feature`, `:691-693`; call
arguments, `:717-720`), and for a many-valued reference under the `assign` of a `list` (`:692`). `nodeText`
(`:849`) prints `REF` only.

## 3. The form a feature prints in

The implied bounds depend on where the assignment is printed, so `nodeText` threads a context: `one` at the top of a
rule body (a required value: `required`, a mandatory primary, a call argument, a required name, the grouping
attribute of a derived rule), `opt` under `[ ]` and under the name alternative of C1d (`:712`), `many` under `{ }` and
for a list. A list prints its item twice, so its comment goes once after its closing token and the inner assignments
print none.

Not covered: the operator alternatives of an expression (`exprAlternatives`) print their operands as text, not as
assignment nodes, and already carry their own comment; their operands' bounds are fixed by the shape checks.

## 4. Tests that compare printed EBNF text

- `__tests__/textual.test.ts:29-33` the §A.2 fixture: three `REF` lines change (P1). Its metamodel has no bounds, so
  P2 adds nothing there.
- `__tests__/annotations.test.ts:549, 571`: `Use ::= atom=REF ;` changes (P1).
- `__tests__/ebnfLiterals.test.ts`: spans of quoted literals; the comments are plain chunks, so every span is
  recomputed by `concreteGrammarEbnfSpans` and no literal moves inside itself.
- `__tests__/oracle.ts` builds its nearley grammar from the nodes (`:133`), not from the text: unaffected.
- No code parses the EBNF text (`ui/textualMonaco.ts:91` highlights `(* *)` as a comment already).

The parser and the model printer read the nodes, never `nodeText`, and the new node fields are optional and unread by
them: the accepted grammar and every model text are unchanged.
