# Discovery: the «Import from EBNF» command, lane d

**Prompt**: P-2026-12-04-1145. **Reads**: R-TXT-60, R-TXT-63 Q3, R-TXT-67; spec
`docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` §1, §6.5; `docs/discovery/discovery_2026-12-04_ebnf_import.md` Q6.

## 1. Where the command goes

The textual front has one metamodel-level surface: the Text tab of a new model, `NewTextualTab`
(`frontend/src/codegen/textual/ui/TextualTab.tsx:2485`), opened by «New model from text», the hover action of a
metamodel's row in the project's left bar (`pages/components/LeftBar.tsx:573-579`, `openNewModelTab`,
`ui/openTextualTab.tsx:136`). The model's own Text tab (`TextualTab`, `:1228`) needs a model, which an empty
metamodel does not yet give any meaning to; the left bar's row has room for one action only (`renderSection`
`itemAction`, `LeftBar.tsx:412`), and the left bar sits in the eager bundle (R-GEN-2).

**Decision**: «Import from EBNF» is a button of the `NewTextualTab` bar, on the right before «Create model»
(`TextualTab.tsx:2569-2580`). It is enabled when the metamodel read by `metamodelGrammar` (`:2455`) has no class and no
enumeration; otherwise disabled with the reason as its `title`. No change outside `codegen/textual/`.

The dialog (new `ui/EbnfImportDialog.tsx` and `.scss`): a Monaco editor for the text, the issues of `inverseEbnf`
(line, column, message; a click moves the cursor), Import disabled while an error-level issue stands. The inverse
reports parser refusals (`EbnfIssueCode`) as errors, `shape` (A3) and `roundtrip` (A1 miss) as warnings, which do not
block. After the import the dialog shows the EBNF the stored metamodel now derives, read by the model Text tab's path
(`textInputOf` with the lookup, `textualNotation`), and whether it equals the input up to runs of spaces (spec §6.5).

## 2. How JjScript M2 expresses each element

`jjscript/SPEC.md` §3.1, parser `jjscript/parser/parser.ts:271-470`, executor `executor/commands/create.ts`.

| Element | Line |
|---|---|
| enumeration | `create enum E` |
| literal | `create literal L in E` |
| class | `create class C`, `create abstract class C` |
| supertypes | `extends S1 extends S2` on the class line when every supertype precedes it; else one `C extends S` line per supertype after every class (`parser.ts:173`), declaration order kept |
| attribute | `create attribute f in C type T [l..u]`, T a primitive (`EString`, `EInt`, `EFloat`, `EBoolean`) or an enumeration |
| reference | `create reference f in C type T [l..u]` |
| containment | `create containment f in C type T [l..u]` |

Bounds are always written: the inverse omits a lower of 0 and the upper its form implies (`ebnfInverse.ts:268`), so the
generator writes `lower ?? 0` and `upper ?? (many ? * : 1)`. Order: enumerations, classes in the inverse's order,
deferred `extends`, then features class by class (attributes, then references, as the store lists them separately).

Names the script cannot spell are refused before anything runs, as error issues of the dialog:
- a name that does not lex as one `IDENTIFIER` (`jjscript/parser/lexer.ts` `tokenize`) for classes and enumerations,
  which later lines address; a feature or a literal may also be a `KEYWORD` (`parser.ts:1521`), never a command word
  or a boolean;
- a class or an enumeration named after a JjScript primitive alias (`JJSCRIPT_PRIMITIVE_TYPE_NAMES`, `jjscript/types.ts`),
  which a `type` clause would read as the primitive.

## 3. The undo group

`beginUndoGroup` nests by depth (`redux/reducer/reducer.ts:1151-1158`), so one outer group covers `applyAsOneStep`
(which opens its own, `PreviewBar.tsx:60`) and the `state` write of `writeTextualSyntax`. The runner sits next to
`createModelFromText` in `ui/openTextualTab.tsx`: `beginUndoGroup`, `U.userHasInteracted = true`, the script through
`applyAsOneStep` with `buildPlanWorld(lookup, metamodelId)` (level M2, `planWorld.ts:141`), the ids by `elementIdsOf`,
the record keyed by ids written by `writeTextualSyntax`, the canvas's writes left to settle (four batch intervals, as
`createModelFromText`), then `endUndoGroup`. No change to `applyAsOneStep`, the critical zone or JjScript.

## 4. Tests and probe

The fixtures and their helpers move from `__tests__/ebnfInverse.test.ts` to a non-test module
`__tests__/ebnfFixtures.ts` (importing a test file runs its tests); the inverse test imports them, unchanged. The
generator's test runs no store (the executor does not import in vitest): each line is parsed by the JjScript parser and
read into a `TextMetamodel` with the executor's rules (bounds, `many` as `textInputOf` derives it), the record is keyed
by ids by the command's own function, and the EBNF printed by `textualNotation` must equal the input. The probe
`frontend/scripts/probe/ebnf-import-probe.ts` covers the store path on the §A.2 fixture and the largest fixture.

Files: 2 new UI files, 1 new pure module, 2 edited UI files, 2 new and 1 edited test files, 1 probe, docs. More than
five; the prompt names every one of them as a deliverable, so the lane proceeds (Rule 19 noted, not paused: unattended).
