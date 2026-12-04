# Discovery: the EBNF inverse, lane c2 (P-2026-12-04-0925)

Date: 2026-12-04. Chat: C-2026-12-04-0035. Read-only phase of lane c2, written before any product file.
Inputs: spec `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` (§3, §4, §6), discovery
`discovery_2026-12-04_ebnf_import.md` (Q2..Q5), discovery of the extends comments (lane a2), the forward code
(`baseGrammar.ts`, `concreteGrammar.ts`, `annotations.ts`, `syntaxRecord.ts`, `style.ts`) and the parser `ebnfParse.ts`.

## 1. The forward the tests run

`forward(M, R) = concreteGrammarEbnf(textualNotation(M, { record: R, issues: [] }, namedIds(M)).grammar)`, with
`namedIds(M)` the element ids keyed by name (class `C`, feature `Owner.f` with `lower: f.lower ?? 0`, enumeration `E`).
The record the inverse returns is keyed the same way, so it resolves with no id table (lane d maps names to ids).

The fixtures carry ids whose lower bounds their metamodels do not declare (`BOOL_IDS`, `PORT_IDS`, `LIBRARY_IDS`,
`TS.ids`). In the app both come from the same D-layer `lowerBound` (`syntaxRecord.ts:184` for the ids, the metamodel
read in `TextualTab.tsx`), so a text printed from such a pair is not in the image of `forward` over coherent inputs: the
annotated library prints `[genre=Genre]` where a coherent metamodel prints `[genre=Genre (* 1 *)]`. The tests lift each
fixture to coherent bounds first (`lower := ids.lower` where the metamodel has none and the id says 1 or more), as test
data only, and rekey its record from ids to names.

## 2. The IR

One pass over the parse, no second AST:

- **Rule table**: every rule classified as `object` (a class rule), `choice` (`X_` whose alternatives are rule names),
  `expr` (a multi-line rule with operator comments), `enum` (alternatives of literals only, never the target of a
  containment or a Model alternative), `derivedObject` / `derivedEnum` (the `T_s` / `E_s` rules of a groupBy, recognized
  from the group shape `["s" ... {f+=T_s} ...]`).
- **Feature scan** of each object rule, style independent: each `assign` with its implied bounds (`one`, `opt`,
  `many`, as `nodeText` computes them), its item (`tok`, `xref` with the P1 type, a rule) and its P2 bounds. Declared
  bounds are the comment's, else the implied ones, kept only where they differ from the default.
- **Hierarchy**: concrete classes from the object rules (supers from the P3 `extends`), abstract classes from the
  abstract lines (supers and own names) and from the choices with no object rule. Gaps of lane a2: the supers of a
  choice-only class and of an operator class whose rule the expression replaced are the minimal other choices or
  abstract lines whose concrete sets strictly contain theirs (the probe's rule).
- **Owners**: each class takes, from its members' feature lists, the slice at its offset in R-TXT-1 order; a line class
  from its comment; a choice-only class by the common prefix of §6.4; concrete classes the rest.
- **Record**: per catalog style, the shape of each object rule recognized against the forward's `objectBody` (head
  prefix, keyword, name position, call, line, block, own block tokens, feature keyword, inline, itemKeyword, groupBy,
  value name, name keyword and default), style token overrides from the observed tokens, case options, roots. The
  candidate records are run through `forward`; the smallest whose text equals the input wins, ties by catalog order
  (R-TXT-66). None equal: the smallest, and an issue at the first differing span (spec §6.5, A3).

## 3. Slices

1. Metamodel: rule table, features, types and bounds, enumerations, hierarchy and owners; A1 on the fixtures printed
   with no record.
2. Record and style choice; A1 on the annotated fixtures under the three bases; one negative test per refusal
   (duplicate rule R-TXT-64, a literal with `"` and a comment payload with `*)` R-TXT-65, `?=`, a shape outside the
   image A3).
3. A2 normalizer and the seeded generator (mulberry32, as `printer.differential.test.ts`), 200 seeds or more.

## 4. The A2 normalizer, one canonicalization per declared loss

| Loss | Canonicalization |
|---|---|
| L1 | none: the P1 comment carries the type |
| L2 | none for features (P2 carries the bounds); declared bounds equal to the default dropped (they print nothing) |
| L3 | the visible hierarchy: each concrete class by its full feature list; exact supers only for concrete classes and abstract-line classes; a containment's type as the set of its concrete classes |
| L4 | literals lowercased when `literalCase` lower is in effect |
| L5 | `ordered`, `doc`, `literalDocs` dropped |
| L6 | primitive types folded to EInt, EFloat, EBoolean, EString |
| L7 | `jjel` dropped |
| L8 | style base and tokens, `blankBeforeContainment`, `language` dropped from the record comparison |
| L9 | record fields whose removal leaves the forward text unchanged dropped |
| L10, L11 | the effective keyword of each class instead of `classCase` |
| L12 | the named flag and the name bounds of each concrete class instead of the owner of `name` |
| L13 | the effective list of top-level classes |
| L14 | abstract classes compared as a set |

Each case is checked with every loss applied, then by leave-one-out for the losses it needs; the needed ones are listed
in the test as constants by fixture or seed, never skipped. A difference that needs no declared loss is a defect.

## 5. Watched

Two differences may fall outside §4: the feature types of an abstract class with no concrete heir (the P3 line prints
names only), and the declared bounds of expression operands (the operator alternatives print no P2 comment). Either one
seen in A2 is a stop with `Outcome: question`.
