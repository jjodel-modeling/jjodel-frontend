# Discovery: EBNF to metamodel import, lane b (parser, inverse mapping, round trip)

- Prompt-ID: P-2026-12-04-0059 (`docs/prompts/claude_2026-12-04_0059_prompt_ebnf_import_discovery.md`)
- Sessions: 804f4dd0-a0e2-41bf-9641-4c27d93238f2 (reads, probe), bd229880-f372-4774-915e-69d8eeca87f0 (probe fixes, rerun, this report), after a context-ceiling handoff
- Tree: `/Users/alfonso/jjodel-w-ebnfimport`, branch `ebnf-import`, HEAD `9130f2d85`
- Executor model: Claude Opus 5.5
- Probe: `docs/discovery/harness/probe_2026-12-04_ebnf_import.test.ts`, output `.agent-logs/probe_ebnf_import.txt` (126 lines), run log `.agent-logs/ebnf-probe-20261204-010948.log` (exit 0, 4 tests passed)

This report is a set of hypotheses with evidence, not a reference. Whoever uses it downstream rereads the real files.

## Objective

Answer Q1 to Q7 of the prompt for the inverse of spec `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` (rows R-TXT-60 to R-TXT-63), assuming the comments P1 and P2 of the parallel lane P-2026-12-04-0058.

## Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The existing parser machinery of `codegen/textual/` can read the dialect | Falsified for parsing; holds for `firstSetsOf` as a checker (Q1) |
| H2 | The table of spec §6.3 covers every shape the forward direction prints, each with a unique inverse | Falsified: 14 shapes missing, 5 non-unique inverses, 2 rows wrong (Q2) |
| H3 | One grammar is explained by one style of the catalog | Falsified, measured twice (Q3) |
| H4 | Spec §4 lists every loss | Partly: L1, L4, L5 hold; L2 overstated; L3 measured; 9 losses missing (Q4) |
| H5 | The §6.4 pull-up recovers the hierarchy on the fixtures | Partly: exact on 9 of 20 fixtures; every failure is a missing choice rule, never a wrong pull-up (Q4) |
| H6 | Spec §2 "one rule per line" describes the printed text | Falsified (Q1, measured) |

## Files read

- `frontend/src/codegen/textual/concreteGrammar.ts`, `baseGrammar.ts`, `annotations.ts`, `style.ts`, `syntaxRecord.ts`, `parser.ts`, `metamodel.ts`
- `frontend/src/codegen/textual/ui/openTextualTab.tsx`
- `frontend/src/codegen/textual/__tests__/textual.test.ts`, `corpus.ts`, `boolCorpus.ts`, `portCorpus.ts`, `tolerantCorpus.ts`, `textReprint.test.ts`, and the inline metamodels of `textualTab`, `styleCheck`, `blockTokens`, `jjelIslands`, `completion` tests (copied into the probe)
- `frontend/src/codegen/target/js/__tests__/printer.differential.test.ts`
- `frontend/src/api/data.ts` (EcoreParser), `frontend/src/components/editor-v2/preview/PreviewBar.tsx`, `frontend/src/jjscript/SPEC.md`
- `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`, `docs/decisions.md` R-TXT-60..63

All line numbers below are on HEAD `9130f2d85`, files under `frontend/src/codegen/textual/` unless a path says otherwise.

## Q1. Parser

**Read.** `parser.ts` is a grammar interpreter for model text: `parseText(text, ConcreteGrammar)`, with a tokenizer driven by the style (string quote and escape, comment syntax). It cannot read EBNF as it stands. A meta-circular reuse (an EBNF metamodel with a syntax record, parsed by `parseText`) is possible in principle but outputs `TextObject`s rather than a `GrammarNode`, needs an expression rule for `|` against juxtaposition, and its string tokenizer escapes, while the dialect prints literals unescaped:

- `concreteGrammar.ts:918` `text += \`"${c.lit}"\`;`

So a literal holding `"` is printed ambiguously. `annotations.ts:166` `const isSymbol = (v: string): boolean => IDENTIFIER.test(v) || /^[^\w\s]+$/.test(v);` admits `"` in an operator symbol, and a derived-name pattern can hold `*)` inside `(* else name = <pattern> *)` (`concreteGrammar.ts:843`). Both are dialect ambiguities the forward printer does not guard (risk R1).

**Measured (probe (4)).** Spec §2 says "one rule per line". Expression rules span several lines, bars under `::=`:

- `concreteGrammar.ts:910` `// An expression over several lines, one alternative per line, the bars under the \`=\` of \`::=\`.`
- BOOL_CLIKE: 7 rules on 15 lines; ARITH_CLIKE 7 on 18; PORT_CLIKE 8 on 11. The rule terminator is ` ;`, not the newline.

**Reusable.** `parser.ts:523` `export function firstSetsOf(g: ConcreteGrammar): (n: GrammarNode) => First {` works on a rebuilt `ConcreteGrammar` and serves the checks of §6.5 and A3 (head conflicts, ambiguous alternatives).

**Recommendation.** A small recursive-descent parser over the dialect, new file `codegen/textual/ebnfParse.ts` (with `__tests__/ebnfParse.test.ts`). Grammar of the dialect, in its own terms:

```
grammar  ::= rule { rule } ;
rule     ::= IDENT "::=" alts ";" ;
alts     ::= seq { "|" seq } ;
seq      ::= { item [ comment ] } ;
item     ::= LIT | IDENT | TERMINAL | assign | "[" alts "]" | "{" alts "}" | "(" alts ")" ;
assign   ::= IDENT ( "=" | "+=" | "?=" ) ( TERMINAL | IDENT | "(" alts ")" ) ;
comment  ::= "(*" text "*)" ;
```

AST: the `GrammarNode` union (`lit`, `tok`, `rule`, `xref`, `assign`, `seq`, `opt`, `star`, `list`, `alt`, `block`, `expr`) plus, per node, a source span and the attached fixed-vocabulary comment (P1 type, P2 bounds, operator, call form, else-name). `block`, `list` and `expr` are not syntax of their own in the text: the parser produces the plain Wirth tree and a second pass (lane c) recognizes them, since recognizing them needs the style (Q3).

## Q2. Mapping, spec §6.3 row by row

| §6.3 row | Forward producer (read) | Inverse unique? |
|---|---|---|
| `Model ::= {A \| B}` | model rule, `baseGrammar.ts:71` | **Row wrong.** No `roots` means every concrete class; `uncontained` is an explicit value and a `roots` list equal to it prints the same text. Inverse: no `roots` when the list equals every concrete class in metamodel order, else the list. |
| object rule | `concreteGrammar.ts:757` | No: `classCase: lower` and per-class keywords print the same; a keyword equal to the class name (no-op annotation) and none print the same |
| `[name=NAME]` head | `concreteGrammar.ts:714` `if (r.named && sh.nameKeyword === undefined) head.push(sh.nameRequired ? nameAssign : { t: 'opt', ...` | Yes, once the unbracketed `name=NAME` (nameRequired) and `["kw" name=NAME]` after features (`:725-728`) are added |
| `f=NAME` | value `name` | Yes |
| `f=INT\|FLOAT\|BOOL\|STRING` | `baseGrammar.ts:42-50` | No: the primitive subtype is lost (L6 below) |
| `f=E` | enum value | Yes, but see rule-name collisions (Q4) |
| `f?=` | never printed: `concreteGrammar.ts:18` "`f?=` a flag set by its keyword (no derivation emits it ..." | **Row wrong** for A1: BOOL prints `f=BOOL`; probe (4) `'?=' false` on all 5 grammars. The row is A3 only. |
| containment in a block | `:678`, `:687-689` | No: block tokens per element vs a style token override on every element; inline plus keyword drops the keyword (`:664` `if (a.inline && a.keyword !== undefined && !line) remark(key, 'inline: the keyword is not printed');`) |
| `f=REF (* T *)` | `:849` `case 'xref': return ['REF'];` plus P1 | Yes with P1 |
| choice rule | `:763-767`, only used choices | Partly: a choice of a **concrete** class with heirs keeps the class concrete (`baseGrammar.ts:60`); single-alternative choice collapses (`:404`) |
| enumeration rule | | Yes; L4 |
| expression alternatives | `:882`, `:887` | Yes for operators; operator object rules are dropped (`:785-789`) so their operand features come from the operator comment |

Shapes the forward direction prints that §6.3 misses:

1. layout line, no block (`"Pt" ["x" x=INT] ["y" y=INT]`, probe (2a));
2. layout call `"W" "(" a=INT "," b=INT ")"` (`:715-721`; PORT_CLIKE `Word ::= "Word" "(" width=INT ")"`);
3. name after the features `["kw" name=NAME]` (`:725-728`);
4. required name unbracketed `name=NAME` (`:714`);
5. required single values unbracketed in strict or primary position (`:696` `if (((primary && v.t !== 'list') || required) && A?.mandatory?.has(key)) return item;`), which reveal `lower >= 1`;
6. `itemKeyword`: `{"item" f+=C}` (`:678`; PORT_CLIKE `{"input" inputs+=Port}`);
7. inline containment `{f+=C}` / `[f=C]` without a block;
8. `groupBy` subsets: `"sub" "{" {f+=T_sub} "}"`, the derived rules `T_sub` and `E_sub`, `attr=E_sub` (`:609-631`, `:687-689`);
9. per-element block tokens and head prefix (their origin is not printed, `:858-862`);
10. style assign and terminator tokens around a value (Pascal `["x" ":=" x=INT ";"]`, probe (2a));
11. list of terminals or enums `("[" [f+=X {"," f+=X}] "]")` (`:855`);
12. indentation marks `"⇥"` / `"⇤"` as literals (`:488`);
13. the empty alternative `(name=NAME | "{" "}")` (`:711-712`; PORT_CLIKE `Ref ::= name=NAME | "{" "}"`);
14. the expression rule as a whole: operators, call forms, primaries, `"(" R ")"`.

## Q3. Style recognition

**Measured, falsified.** Two styles explain the same grammar:

- (a) No block in the grammar: one class with `layout: line` prints the same EBNF under C-like and Indentation (`C-like == Indentation: true`); the two differ only in block tokens, and string or comment syntax is not printed. Pascal differs (`C-like == Pascal: false`) because of `":="` and `";"`.
- (b) The spec FIXTURE under C-like with Pascal's printed tokens as R-TXT-48 overrides and under Pascal itself: `same EBNF true`. What differs and is not printed: `string {"quote":"\"","escape":"backslash"} vs {"quote":"'","escape":"double"}; comments {"line":"//","block":["/*","*/"]} vs {"line":"--","block":["(*","*)"]}`. So the recovered model text can differ from the original even when A1 holds.

Recommendation: score each catalog style by the record it needs (fewest overrides plus annotations, a minimum-description rule), ties by catalog order, and declare the unprinted style parameters as a loss (L8).

## Q4. Losses, spec §4 against the code

- **L1** holds (`:849`). Closed by P1.
- **L2** overstated: `baseGrammar.ts` ignores `lower`, but the concrete grammar reads `A.mandatory` (`:345`, `:647`, `:696`, `:714`), so `lower >= 1` is visible in call, strict, primary, required-name and groupBy positions. Upper bounds other than 1 and `*` are invisible. P2 closes the rest.
- **L3** measured below.
- **L4** holds (`applyCase`, `:137`, `:791`).
- **L5** holds; add to it `ordered`, documentation and the interface flag.

Losses missing from §4 (read):

| # | Loss | Where |
|---|---|---|
| L6 | Primitive subtype: INT from EInt, EShort, ELong, EByte, EBigInteger; FLOAT from three; STRING from EString, EChar, EDate and any other | `baseGrammar.ts:42` `const INT_TYPES = ['EInt', 'EShort', 'ELong', 'EByte', 'EBigInteger'];` |
| L7 | JjEL mode of Expression and Action attributes (printed STRING) | concreteGrammar never reads `jjel` (measured: `command grep -c jjel concreteGrammar.ts` 0; positive control `mandatory` 19) |
| L8 | Style parameters never printed: string quote and escape, comments, indent, `blankBeforeContainment`, `printIds`, `reservedNames`, language name | probe (2b); `:863` |
| L9 | Annotations with no visible effect: no-ops, refused ones, remarks | `:664` |
| L10 | Record-level against element-level choices that print the same text | Q2 non-unique rows |
| L11 | Case fallback (record says `lower`, grammar shows declared) | `:287-313` |
| L12 | Owner and position of `name` (always in the head, filtered from features) | `baseGrammar.ts:80` `features: fs.filter(f => !isNameFeature(f)).map(...` |
| L13 | `roots` order, and `uncontained` against an equal list | Q2 row 1 |
| L14 | Order of abstract classes in the metamodel (choices print in order of first use) | `:763` |

**Rule-name collisions (measured, probe (3)).** The forward direction prints two rules of one name, and nothing guards it:

- a class named `Model`: `rules ["Model","Model"]`, text `Model ::= {Model} ; / Model ::= "Model" "{" ["n" n=INT] "}" ;`
- an abstract `X` used as a type and a class `X_`: `rules ["Model","A","B","X_","H","X_"]`
- a class and an enumeration both named `Mode`: `rules ["Model","Mode","Mode"]`

The inverse cannot decide these; see question 1.

**L3, measured (probe (1)).** The rebuild reads object rules as concrete classes, choices as superclasses (an existing concrete class stays concrete), then applies §6.4 largest choice first. One extension of the probe, not in §6.4: a choice's parent is the smallest other choice whose alternatives strictly contain its own. Signatures fold primitive types to their terminal (L6) and keep `name` out of `own` (L12).

Fixtures: every metamodel with inheritance in `codegen/textual/__tests__/`: spec FIXTURE; corpus DIAMOND, NON_DIAMOND, GARAGE (BOX, CASES, INNER have no inheritance); BOOL and ARITH, plain and with their C-like records; PORT plain and with its record; tolerantCorpus TS (LIBRARY has no inheritance); DemoESM; and 8 inline metamodels. 20 in all.

`TOTAL fixtures 20, exact 9; classes with supers rebuilt right 44/65; superclasses recovered 16/29`

Exact: GARAGE, BOOL (x2), ARITH (x2), PORT (x2), styleCheck SCRIPT, blockTokens emm. No probe note fired: no common feature outside the prefix, no two choices with the same alternatives. **Every one of the 11 failures is a superclass with no choice rule in the text, never a wrong pull-up**:

1. an abstract superclass with one concrete heir: the choice collapses to the class (`:404` `if (choice && choice.alts.length === 1) return { t: 'rule', name: ... };`). DIAMOND (A, B1, B2), NON_DIAMOND (6 of 6), REDECLARED (A), blockTokens AMM (Thing). Their features land in the heir.
2. a superclass no feature types: its choice is never printed (`:763` `for (const name of usedChoices) {`). Abstract: FIXTURE `Named` (2 heirs), textualTab `Named` (3 heirs). Concrete: TS and DemoESM `State` (heirs Initial, Terminal), jjelIslands `Base`, NAMES_MM `Arc`, completion `Element`. The superclass survives (concrete) or is lost (abstract); the heirs lose the link and carry copies.
3. an abstract class with no heirs: nothing is printed at all (textualTab `Thing`).

So §6.4 is sound where it applies, and the 11 failures are exactly the cases the `(* C extends S *)` comment of spec Q1 would close. See question 2.

## Q5. Round trip

- A1 as a property: for each fixture `(M, R)`, `g = ebnf(forward(M, R))`, assert `spaces(ebnf(forward(inverse(g)))) === spaces(g)`, with `spaces` from `__tests__/textual.test.ts:34` `const spaces = (s: string): string => s.replace(/ +/g, ' ');`.
- A2 as a property: `inverse(g)` against `(M, R)` modulo a normalizer that applies the declared losses (fold primitives, drop `ordered` and docs, collapse L3 cases until a P3 exists). The probe's `originalOwn` and `compare` are a first draft of that normalizer.
- Fixtures: the 20 of Q4 plus the non-inheritance ones (BOX, CASES, INNER, LIBRARY, DemoESM).
- Generator: none exists in the textual tests (measured: `command grep -rlE "fast-check|arbitrary|mulberry|function rng" __tests__` no file; positive control `GARAGE` 3 files listed). The seeded mulberry32 of `codegen/target/js/__tests__/printer.differential.test.ts:28` (`/** mulberry32. */`) is the pattern to copy. No new dependency is needed.
- A1 fails by construction on the rule-name collisions of Q4 (the text cannot be read back). The non-unique inverses of Q2 do not break A1, which compares text: the inverse picks one of several records that print the same. They show in A2, which compares records, so the A2 normalizer must treat them as equal.

## Q6. Building the metamodel

- `api/data.ts:172` `static parse(ecorejson: GObject | string | null, isMetamodel: boolean, filename: string | undefined, persist: boolean = true): DModelElement[]{` builds a **new** metamodel (callers `ProjectEditor.tsx:993`, `ImportDropZone.tsx:80`), not into an existing empty one, and writes no syntax record. Not the fitting path.
- Fitting path: emit a JjScript M2 script (create class, abstract class, attribute, reference, containment, enum, literal, extends, `[1..*]` multiplicities, `jjscript/SPEC.md:86`, `:146-155`) and run it with `components/editor-v2/preview/PreviewBar.tsx:60` `export async function applyAsOneStep(...)`, which supports M2 (`:82` `const m2 = preview.world.level === 'M2';`). Then read the ids with `syntaxRecord.ts:163` `export function elementIdsOf(lookup: Lookup, metamodelId: string): ElementIds {` and write the record with `ui/openTextualTab.tsx:63` `export function writeTextualSyntax(metamodelId: string, record: SyntaxAnnotations): boolean {`.
- One undo step: wrap both in `beginUndoGroup` / `endUndoGroup` as `createModelFromText` does (`ui/openTextualTab.tsx:207`, `:238`).
- What the command needs: the target metamodel id, the generated script, the record keyed by names (resolved to ids after the script ran), and the issue list of A3 to show.
- Cost: `PreviewBar.tsx:36` `const LINE_DELAY_MS = 20;` per script line; a 100-class metamodel with 500 features is about 12 s of pacing (risk R4).

## Q7. Plan for Phase 2

| Lane | Files (disjoint) | Gates |
|---|---|---|
| c1, parser | new `codegen/textual/ebnfParse.ts`, `__tests__/ebnfParse.test.ts` | typecheck, build, vitest textual, check:docs |
| c2, inverse | new `codegen/textual/ebnfInverse.ts` (shape recognition, style scoring, metamodel and record IR, pull-up), `__tests__/ebnfInverse.test.ts` with A1 and A2 properties over the fixtures and a seeded generator. Needs lane a merged and c1 | same, plus A1/A2 green on every fixture or the declared loss named |
| d, command | `codegen/textual/ui/` (an "Import from EBNF" command in the textual tab, JjScript emission, undo group), one smoke | same, plus a browser smoke: paste the spec FIXTURE grammar into an empty metamodel, one undo removes it |
| (optional) a2, P3 | `concreteGrammar.ts` `(* C extends S *)` comment and fixture text, if question 2 says yes; before c2 | same, plus a decision row (R-TXT) for the new comment |

Order: c1 can start now (parallel to lane a); a2 if wanted; c2 after a, c1 (and a2); d last.

## Risks

- R1: unescaped literals and comment payloads (`"` in an operator symbol, `*)` in a name pattern) make the dialect ambiguous; the parser must refuse them, or the forward printer must escape them.
- R2: rule-name collisions (Q4) print texts no inverse can read.
- R3: style recognition is not unique (Q3); the result is a choice, not a recovery.
- R4: script pacing for large metamodels (Q6).
- R5: the probe's rebuild is a model of the inverse, not the inverse: it skips layout, record and enumeration recovery. Its L3 numbers hold for the hierarchy only.
- Housekeeping: the probe run created `docs/discovery/harness/node_modules/.vite/` (vitest cache, untracked). It is not committed; its removal was denied by the permission layer.

## Questions for Alfonso

1. Rule-name collisions (class `Model`, class `X_` beside abstract `X`, class and enum of one name): import refuses with a located error, or the forward printer renames? Recommended: the import refuses (A3), and a ticket opens a forward guard.
2. L3: 11 of 20 fixtures lose the hierarchy, all for a missing choice. Open P3 `(* C extends S *)` now, before lane c2? Recommended: yes, as lane a2 on the forward printer, with its decision row.
3. Spec §2 "one rule per line" and the `f?=` row of §6.3 are wrong against the printer: amend the spec in the Phase 2 prompt? Recommended: yes, docs-only, alongside the new losses L6 to L14.
4. Style recognition: minimum-description scoring with catalog-order ties, the unprinted style parameters declared as loss L8? Recommended: yes.
5. Build path: JjScript M2 script through `applyAsOneStep` plus `writeTextualSyntax` in one undo group? Recommended: yes, with the pacing measured in lane d and a direct path only if it exceeds a few seconds on the fixtures.
6. The vitest cache under `docs/discovery/harness/node_modules/`: delete it or gitignore it? Recommended: delete it by hand; the probe recreates it only when rerun.
