# Discovery: required parts of the EBNF dialect without brackets

Prompt: P-2026-12-13-0106 (chat C-2026-12-12-1200). Phase 1, read-only. Branch `ebnf-required-parts-discovery`.
Tags: **[read]** read in code, **[measured]** run on this tree, **[worked]** reasoned from read facts.

## 0. Answer in brief

(pending)

## 1. Where the brackets come from

**The decision is taken once, in the concrete grammar, and the EBNF printer only copies it.** [read]

- `concreteGrammar.ts:702-767` `feature()` builds each feature's part. A single value ends at `:765-766`: it is a bare
  `item` only when the class is a positional primary (`primary`, C1a) or a one-line head with an optional name
  (`strict`, D3) **and** the feature is mandatory; every other part is `{ t: 'opt', feat, item }`. A containment is
  always `opt` (`:742`, `:747`, `:751`, `:752`), except the same `required` one-line case at `:742`.
- `concreteGrammar.ts:783` the head name: bare `nameAssign` only when `sh.nameRequired` (one-line, call or positional
  class with a mandatory name, R-TXT-27/41), else `opt` (R-TXT-3). `:796` a name keyword always `opt`.
- `concreteGrammar.ts:786-790` the call layout prints its arguments bare (every one mandatory, refused otherwise `:374`).
- `concreteGrammar.ts:670-694` groupBy: each subset is an `opt` with a `where` filter.
- `concreteGrammar.ts:975-1016` `nodeText`: an `opt` prints `[ ... ]` (`:988`), an `opt` around a lone star prints as the
  star (`:987`), a `star` prints `{ ... }`. `featureComment` (`:965-972`) appends `(* bounds *)` when the declared
  bounds differ from `IMPLIED[ctx]` (`:954`: `one` 1..1, `opt` 0..1, `many` 0..*); `ctx` becomes `opt` inside `[ ]` and
  inside an alternative (`:984`, `:991`). Expression operands are printed bare by `exprAlternatives` (`:1050-1070`) and
  their bounds go into the operator comment (`operandBoundsText`, `:1024-1030`, R-TXT-69).

So the positions where a lower bound of one or more is already visible in the form (spec L2 as narrowed by R-TXT-65)
are exactly the bare ones above: call arguments, `strict` one-line heads, positional primaries, required head names,
groupBy attributes (`:756-758`, the override prints bare) and expression operands. Everywhere else a mandatory feature
is an `opt`, and its bounds ride in a comment. [read]

**Count** [measured, scratch `frontend/src/codegen/textual/__tests__/_tmp_req_probe3.test.ts` and `_tmp_req_probe5.test.ts`, not committed]:
the forward print of every fixture of `ebnfFixtures.ts` `fixtures()`, each record under the three catalog styles (132
texts, the loop of `ebnfInverse.test.ts` A1), and the 200 seeds of `generated()` (copied verbatim from
`ebnfInverse.test.ts:305-433`). Assignments carrying a bounds comment, by the form around them:

| Case | Fixtures (132 texts, 56 with any) | Seeds (200 texts, 153 with any) |
|---|---|---|
| `[... f=X (* 1 *)]`, single value | 100 | 236 |
| `[... f=REF (* T 1 *)]`, single reference | 8 | 43 |
| `[name=NAME (* 1 *)]`, head name | 120 | 74 |
| `{f+=X (* 1..* *)}`, repetition | 0 | 29 |
| `{f+=X (* b *)}`, other bounds | 0 | 0..3: 13, 2..*: 7, 2..4: 2, 1..3: 1, 1..4: 1 |
| list `"o" [f+=X {"s" f+=X}] "c" (* b *)` | 0 | 1..*: 54, 0..3: 37, 1..3: 6 |
| operator comment with operand bounds (R-TXT-69) | 68 | 119 |

The single-value case `[... (* 1 *)]` dominates: 228 in the fixtures, 353 in the seeds. The opsem fixtures: `tiny.ebnf`
6 lines, `tiny2.ebnf` 5, `tiny3.ebnf` 5, `tiny4.ebnf` 6, `expr.ebnf` 1 (§8).

## 2. What reads the brackets

Scratch probes `_tmp_req_probe.test.ts`, `_tmp_req_probe2.test.ts`, `_tmp_req_probe4.test.ts` in
`frontend/src/codegen/textual/__tests__/`, not committed. "Tiny3 new" is `tiny3.ebnf` with its five lines rewritten by
hand to the new form (`Decl ::= "var" name=NAME ":" type=Type_ ["=" init=Expr_]`, `RangeType ::= lo=INT ".." hi=INT`,
`While ::= "while" "(" cond=Expr_ ")" "do" body=Stmt_`, `If ::= "if" "(" cond=Expr_ ")" "then" then=Stmt_ "else"
else=Stmt_`, `Assign ::= "set" target=REF (* Decl *) ":=" value=Expr_`).

### 2.1 The inverse (`ebnfInverse.ts`)

- `occurrences` (`:361-402`) walks a rule with `ctx` `one` at the top, `opt` under `[ ]` or in an alternative, `many`
  under `{ }` or in a list; `seen` (`:409-429`) takes `comment.bounds ?? IMPLIED[ctx]` (`:87`, the same table as the
  printer). So a bare `f=X` already reads 1..1, and `[f=X (* 1 *)]` reads 1..1 too. [read]
- Tiny3 old and Tiny3 new give **the same metamodel** (JSON-equal, every feature's bounds identical, 23 features).
  [measured]
- **The record differs, and the new form gets a wrong one.** The record is found by search (`recognizeRecord`,
  `:901-1104`): annotations are tried until `forwardEbnf(mm, record)` reproduces the input token for token (`ruled`,
  `:838-849`, `same` `:912`). The forward printer prints brackets, so no record reproduces the new form: the search
  returns its closest guess and a `roundtrip` warning (A1), not an error. For Tiny3 new that guess is wrong: `RangeType`
  layout `call`, `While.cond` with `blockOpen ["while","("]`, style `terminator [":="]`, `list.separator ".."`; its
  forward print reads `RangeType ::= "RangeType" "(" lo=INT ".." hi=INT ")"`. A model text of Tiny3 would change syntax.
  [measured]
- Over the whole corpus, with every old-form single part rewritten mechanically to the new form (581 parts in 198 of
  the 332 texts): same metamodel 198/198, empty `ebnfDelta` 198/198, no blocking issue, **same record only 73/198**.
  [measured, `_tmp_req_probe4`]
- `f+=X {f+=X}`: **not 1..*.** It gives two features of the same name, `A.ps[1..1]*` and `A.ps[0..*]*`; the same with a
  separator, `"(" vs+=INT {"," vs+=INT} ")"` gives `vs[1..1]*` and `vs[0..*]*`. Cause: `occurrences` keeps the first
  occurrence of a feature per printed item only (`:396-399`), and the class loop (`:446`) skips a repeat only within
  the same item. [measured, read]
- One feature assigned in two places: **neither sums nor merges, it duplicates.** `[v=INT] ["y" v=INT]` gives `v[0..1]`
  twice. Within one item (an alternative `("x" v=INT | "y" v=INT)`) it is kept once, 0..1. A pre-existing defect, not
  caused by this change; it matters here because the new `f+=X {f+=X}` is exactly two places. [measured]
- With 1..* repetitions also rewritten (27 more edits): 20 of 201 texts change metamodel (the duplicate), yet
  `ebnfDelta` is still empty for all 201: the delta matches by name and does not see the duplicate. So the delta is
  not a sufficient gate here; the metamodel comparison is. [measured]

### 2.2 The parser of a model text (`parser.ts`)

`requiredPart` (`:529-534`) is true for an `opt` with no `where` and no `derive` whose own assignment, through `seq` and
`block` only, declares lower ≥ 1. The FIRST set takes it as non-nullable (`:558`); `run` (`:1344-1355`) reads it when
it starts, else records `missingPart` and reads on; the block loop (`:1274-1279`, `:1199-1207`, `:1314-1317`) does the
same. [read] The node is built from the metamodel and the record, not from the EBNF text (§3), so **both forms give the
same parser, with the same record**. Measured on Tiny3's grammar: `set := 3` gives `expected a name or "@" for the
required "target" of Assign; found ":="` then the same for `value`; `var a` then `}` gives `expected ":" for the
required "type" of Decl; found "}"`. [measured]

### 2.3 The printer of a model (`printer.ts`)

Same reason: same grammar, same behaviour. An unset required feature: the part is omitted with its literals, no
throw. Measured: the model parsed from `set := 3` prints `set`; from `var a` prints `var a`; a `While` with no body
prints `while ( < 1` (cond partly read, `do` part dropped). [measured]

### 2.4 The LL(1) check

`checkStyle` runs on the concrete grammar (`lowerBound.test.ts:24-29`), so it sees what the parser sees. Tiny3 old: no
LL(1) warning; Tiny3 new: none; Tiny2: none. [measured] The new form cannot change it, as long as the record is the same.

### 2.5 The delta of an Apply (`ebnfDelta.ts`)

`ebnfDelta(before, after)` compares two metamodels (`:159`), nothing else. [read] A stored old-form text re-applied
unchanged: same metamodel, empty delta. Tiny3 rewritten to the new form: same metamodel, empty delta (and 198/198 over
the corpus). [measured] **What else changes:** the Apply rewrites the syntax record from `inverseEbnf(text).record` on
every Apply (`ui/openTextualTab.tsx:666`, `:694`) and the import does the same (`:461`). So with today's code, applying
the new form keeps the metamodel and **replaces the record with the wrong guess of §2.1**, which changes the grammar of
the model text (`RangeType(0 .. 15)`). After the forward printer switches, the same happens to every stored old-form
text, unless the A1 comparison is made blind to the two forms (§7, slice 1). [measured, worked]

## 3. Which grammar the model text uses

**Derived again from the metamodel and the syntax record, never from the EBNF text as written.** [read]
`syntaxRecord.ts:208-216` `textualNotation(mm, decoded, ids)` builds `deriveConcreteGrammar(deriveBaseGrammar(mm),
style, resolveAnnotations(record, ...))`; the EBNF text reaches it only through the metamodel and the record the inverse
writes on import and Apply (`openTextualTab.tsx:461`, `:694`). The tests build it the same way (`lowerBound.test.ts:24`).

Consequence: dropping the brackets changes **only the printed EBNF**, provided the record the inverse recognises stays
the same for both forms. That proviso is not met today (§2.1, 73/198), and is the one piece of reading code slice 1 must
change. [worked]

## 4. The round trip

(pending)

## 5. Stored texts

(pending)

## 6. The incomplete model (R-TXT-5)

(pending)

## 7. The design

(pending)

## 8. Blast radius

(pending)

## 9. Slices for Phase 2

(pending)

## 10. Adjacent

(pending)

## 11. Risks and questions for Alfonso

(pending)

## Files read

(pending)
