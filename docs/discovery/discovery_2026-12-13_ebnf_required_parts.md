# Discovery: required parts of the EBNF dialect without brackets

Prompt: P-2026-12-13-0106 (chat C-2026-12-12-1200). Phase 1, read-only. Branch `ebnf-required-parts-discovery`.
Tags: **[read]** read in code, **[measured]** run on this tree, **[worked]** reasoned from read facts.

## 0. Answer in brief

- **The change is a printer change plus one reading change, not a semantics change.** The model text is parsed and
  printed by a grammar derived from the metamodel and the syntax record, never from the EBNF text (§3) [read]. The
  inverse already reads a bare `f=X` as 1..1: Tiny3 in both forms, and 581 parts over 198 corpus texts, give the same
  metamodel and an empty delta [measured].
- **The one trap is the record.** The import and every Apply recover the syntax record by searching for a record whose
  forward print equals the text; today the new form finds none and the closest guess is wrong (Tiny3: `RangeType` as a
  call, `":="` as terminator), so the model syntax would change silently. Only 73/198 records survive [measured]. Slice
  1 therefore ships the printer with a length-preserving rewrite of the old form at the top of `inverseEbnf`, so both
  forms give the same metamodel and the same record, forever, with no migration [worked].
- **One-or-more is not read yet:** `f+=X {f+=X}` gives the feature twice [measured]; slice 2 teaches the inverse, slice 3
  prints it.
- **R-TXT-5 holds unchanged:** the model printer omits an unset required part with its literals and the text reads back
  with the R-TXT-97 error, whatever the EBNF form [measured].
- Old form in numbers: `[... (* 1 *)]` 228 times in 132 fixture texts and 353 in 200 seeds; 1..\* repetitions and
  lists 83 (seeds only); other bounds 67 (keep their comment); operand comments 187 (unchanged) [measured].
- Slices: 1 (single required parts, 9 files with docs), 2 (inverse reads one-or-more, 2), 3 (printer prints
  one-or-more, about 6), 4 optional (fixtures, spec prose). New row R-TXT-118, text in §9.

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

**A1 and A2 hold with the new form for the four bounds of the table only when two reading changes land with the
printer.** [worked from §2]

- **1..1 (single value, reference, head name).** The inverse already reads a bare `f=X` as 1..1 and gives the same
  metamodel as the old form, 198/198 texts, 581 parts [measured, §2.1]. A2 (`inverse(forward(M,R))` normalised equals
  `(M,R)`) therefore holds for the metamodel. The record half of A1/A2 holds only if the record search compares texts
  blind to the two forms; with the printer switched and nothing else, every old-form input is read with the closest
  guess (73/198 records survive today in the opposite direction, §2.1). [measured, worked]
- **1..\* (repetition, list).** Fails today: `f+=X {f+=X}` and `f+=X {"," f+=X}` give a duplicate feature (§2.1); with
  the 27 seed repetitions rewritten, 20 of 201 texts change metamodel. A2 needs the inverse to fuse the two
  occurrences first (slice 2). [measured]
- **0..1, 0..\*.** Unchanged forms, unchanged reading. [read]

**Where the form cannot say the bounds, a comment stays** [worked; the counts are §1's]:

| Case | Exact text |
|---|---|
| repetition with bounds other than 0..\* and 1..\* (2..\*, 2..5, 0..3, 1..3, 1..4: 24 in the seeds) | `{f+=X (* 2..5 *)}`, unchanged, inside its bracketed part |
| list with bounds other than 0..\* and 1..\* (0..3, 1..3: 43 in the seeds) | `"[" [f+=X {"," f+=X}] "]" (* 0..3 *)`, unchanged |
| expression operand (R-TXT-69) | `(* And, binary, left, precedence 2, lhs 0..1 *)`, unchanged |
| a feature in several alternatives or places (hand-written only; the forward printer never prints it) | the old comment on the assignment, `("a" f=X \| "b" f=X) ...` read as today |
| a part holding several features of mixed bounds (hand-written only) | `["x" a=INT (* 1 *) b=INT]`, unchanged |
| a reference | the type stays: `target=REF (* Decl *)` (R-TXT-61); only the bound leaves the comment |

The known red of seed 133 (A1/A2) is not this lane's and is untouched by any slice below. [read, log entry of
P-2026-12-12-0035]

## 5. Stored texts

- A project shows its stored text verbatim: `baseEbnf` = `storedEbnf ?? metamodelEbnf` (`ui/openTextualTab.tsx:531-534`);
  the canonical print is shown only when nothing is stored (R-TXT-73). [read] So **opening a project changes nothing on
  screen**: the old form stays until the user edits and applies.
- Read forever, no migration: the inverse reads both forms into the same metamodel (198/198 measured, and Tiny3 by
  hand). [measured] The delta of an old text re-applied unchanged is empty. [measured]
- What breaks without care: the Apply rewrites the record from the inverse (`openTextualTab.tsx:666`, `:694`). After the
  printer switches, an old-form stored text re-applied would get the closest-guess record (§2.1), changing the model
  syntax silently. Slice 1 makes the inverse rewrite the old single-value form to the new one **before** anything else,
  replacing each removed character by a space (`[`, `]`, and the bound inside the comment: `(* 1 *)` to seven spaces,
  `(* Decl 1 *)` to `(* Decl *)` plus two spaces). Same length, so every offset the inverse reports (issues, the
  R-TXT-109 occurrences, A1's `firstDifference`) still points into the user's text. [worked]
- With that rewrite, the first time an old text is printed again (a new Apply, or the canonical print of a metamodel
  with no stored text) **only the printed text changes**: same metamodel, same record, same model grammar. [worked;
  closed by the slice-1 test that inverts Tiny3 in both forms and compares metamodel and record]

## 6. The incomplete model (R-TXT-5)

- Today, with any EBNF form: the model printer omits an unset required part with its literals (`set`, `var a`), does not
  throw, and the text reads back with R-TXT-97's error naming the feature. [measured, §2.3] The EBNF form cannot change
  this: the printer and the parser run on the grammar from the metamodel and the record (§3), where the part stays an
  `opt` node that `requiredPart` marks required.
- **Recommended behaviour: exactly today's.** Omit the part with its literals; the text reads back with the R-TXT-97
  error at that place. No placeholder, no throw.
- R-TXT-5 still holds as written (it defines "unset", D2). What changes is the reason R-TXT-62 gave for the comment, "a
  comment and not a mandatory construct, because R-TXT-5 requires the printer to print an incomplete model": the
  printer prints an incomplete model whatever the EBNF says, so the EBNF may say "required" with its own form. The
  printed EBNF describes the well-formed texts; the model printer may still produce a text outside it, which the parser
  then reports. [worked]

## 7. The design

**Printer rule (slice 1):** in `nodeText`, an `opt` for which `requiredPart(n)` holds, met where the form implies one
value (`ctx === 'one'`), prints its item with no brackets and `ctx` stays `one`, so `featureComment` drops a 1..1 bound
and keeps a reference's type. `requiredPart` moves from `parser.ts` to `concreteGrammar.ts` (exported, `parser.ts`
imports and re-exports it under the same name), so the EBNF says "required" exactly where the parser takes no decision.
**Reading rule (slice 1):** the length-preserving rewrite of §5, applied to an `opt` met with `ctx` `one` whose direct
assignments (through sequences and groups, not inside a repetition, an alternative or another option) all declare a
lower bound of at least 1 and upper 1, and that carries no `(* else name = ... *)`. **Slice 2/3** add 1..\*.

| Position kind | Old text | New text | Bounds the inverse reads from the new text |
|---|---|---|---|
| single required feature | `[":" type=Type_ (* 1 *)]` | `":" type=Type_` | 1..1 [measured] |
| required, led and closed by literals (If.cond) | `["(" cond=Expr_ (* 1 *) ")"]` | `"(" cond=Expr_ ")"` | 1..1 [measured] |
| required, led by a keyword (If.then) | `["then" then=Stmt_ (* 1 *)]` | `"then" then=Stmt_` | 1..1 [measured] |
| required reference | `[target=REF (* Decl 1 *)]` | `target=REF (* Decl *)` | 1..1, type Decl [measured] |
| required head name (block class) | `[name=NAME (* 1 *)]` | `name=NAME` | name 1..1 [measured, corpus] |
| optional single | `["=" init=Expr_]` | unchanged | 0..1 [measured] |
| group with several features of mixed bounds (hand-written; the printer prints one feature per part) | `["x" a=INT (* 1 *) b=INT]` | unchanged | a 1..1, b 0..1 [worked] |
| repetition 1..\*, no separator | `["parts" "{" {parts+=Part (* 1..* *)} "}"]` | `"parts" "{" parts+=Part {parts+=Part} "}"` | today two features [measured]; 1..\* after slice 2 |
| repetition 1..\*, separator (list) | `["v" "[" [vs+=INT {"," vs+=INT}] "]" (* 1..* *)]` | `"v" "[" vs+=INT {"," vs+=INT} "]"` | today two features [measured]; 1..\* after slice 2 |
| repetition 0..\* | `{ps+=P}` | unchanged | 0..\* [read] |
| repetition other bounds | `{ps+=P (* 2..5 *)}` | unchanged | 2..5 [read] |
| derived name | `[name=NAME] (* else name = x{n} *)` | unchanged (`requiredPart` excludes `derive`) | as today [read] |
| groupBy subset | `["low" {items+=Item_low}]` | unchanged (`where`); the grouping attribute in a derived rule is already bare | as today [read] |
| operand | `left=Expr_ "+" right=Expr_ (* Add, binary, left, precedence 1 *)` | unchanged | 1..1, or the comment's bound (R-TXT-69) [read] |
| call layout, strict line head, positional primary | already bare | unchanged | 1..1 [read] |

Tiny3 in the new form (what Alfonso would read; the inverse of it measured equal to today's metamodel):

```
Decl      ::= "var" name=NAME ":" type=Type_ ["=" init=Expr_] ;
RangeType ::= lo=INT ".." hi=INT ; (* extends Type *)
While     ::= "while" "(" cond=Expr_ ")" "do" body=Stmt_ ; (* extends Stmt *)
If        ::= "if" "(" cond=Expr_ ")" "then" then=Stmt_ "else" else=Stmt_ ; (* extends Stmt *)
Assign    ::= "set" target=REF (* Decl *) ":=" value=Expr_ ; (* extends Stmt *)
```

Note: `If.else` is declared 1..1 in Tiny3, so the new form shows a mandatory `else`; that is the metamodel speaking, not
the printer.

## 8. Blast radius

Files holding a bounds comment of the form `(* [T ]n[..m] *)` (BSD `command grep -rlE`, `frontend/src` and `docs`,
positive control: `tiny3.ebnf` found with its 5 lines): **22 files**. [measured]

| File | Lines | How it changes |
|---|---|---|
| `frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf` | 5 | by hand, slice 1 (the text Alfonso reads) |
| `.../fixtures/tiny4/tiny4.ebnf` | 6 | by hand, optional (slice 4); only its metamodel is read (`opsemFragLayout.test.ts:206`) |
| `.../fixtures/tiny2/tiny2.ebnf`, `tiny/tiny.ebnf`, `expr/expr.ebnf` | 5, 6, 1 | **keep the old form**: legacy witnesses, and tests replace literal old-form strings in them (`lowerBound.test.ts:41,45`, `ebnfDelta.test.ts:80,92,165`) |
| `codegen/textual/__tests__/textual.test.ts` | 4 (`:183-186`) | by hand: `:183,184,186` slice 1, `:185` slice 3 |
| `codegen/textual/__tests__/cascade.test.ts` | 1 (`:55`, tokens of `forward(inverse(tiny2))` vs `tiny2`) | slice 1: compare with tiny2 after the legacy rewrite |
| `codegen/textual/__tests__/lowerBound.test.ts` | 3 | inputs, stay; slice 3 adds cases |
| `codegen/textual/__tests__/ebnfDelta.test.ts` | 4 | inputs, stay (they also witness old-form reading) |
| `codegen/textual/__tests__/ebnfDiagnostics.test.ts` | 3 | inputs (`(* T 0..1 *)` token tests), stay |
| `model/opsem/__tests__/opsemDesugar.test.ts` | 2 (`:824,826`) | inputs spliced into tiny3: after slice 1 a **mixed-form** text, kept as is (a witness) |
| `codegen/textual/parser.ts` | 1 (doc comment `:523`) | slice 1, the comment moves with `requiredPart` |
| `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` | 3 (`:71` L2, `:96-98` P2) | by hand, slice 1 (docs commit) |
| `docs/decisions.md` | 2 rows (R-TXT-62, R-TXT-97) | not edited (add-only rows); the new row amends them |
| `docs/prompts/*`, `docs/discovery/*`, `docs/log-inbox/codegen.md` (10 files) | 1-6 each | history, never edited |

No script regenerates any of them: the forward fixtures are computed at test time from metamodels
(`ebnfFixtures.ts`, `generated()`), so the 132 + 200 corpus texts change with the printer and need no edit. No user doc
in this repo prints the dialect (the grep found none outside `docs/spec`, `docs/prompts`, `docs/discovery`). [measured]

## 9. Slices for Phase 2

Next free row: **R-TXT-118** (no `- **R-TXT-118**` in `docs/decisions.md` on this tree; recheck on the trunk). Rows
amended: R-TXT-62 (P2: the comment gives way to the form for 1..1 and 1..\*), R-TXT-97 (its "the printer is
unchanged" sentence: the EBNF printer changes, the model printer does not), R-TXT-65 (L2 narrowed again), and R-TXT-5
only in its use by R-TXT-62 (the row itself stands). Spec §4 L2 and §5 P2 amended in the same docs commit.

Text of the new row, for slice 1 (slices 2 and 3 append their part when they land):

> **R-TXT-118** (2026-12-13, provisional, unattended, decided by Alfonso 2026-12-13 about 01:00 «per me 1 statement e
> Stmt, almeno uno e Stmt {Stmt}», registered by P-2026-12-13-xxxx, evidence: measured, verified: agent, reversible:
> trunk). **In the EBNF dialect the form of a part says its multiplicity, as in standard EBNF; amends R-TXT-62 and
> R-TXT-97.** Exactly one: `f=X`, with its literals, no brackets and no bound in the comment (a reference keeps its
> type, `f=REF (* T *)`); zero or one `[f=X]`; zero or more `{f+=X}`; one or more `f+=X {f+=X}`, with a separator
> `f+=X {"," f+=X}`. The forward printer prints a part bare exactly where the parser and the LL(1) check take it as
> required (`requiredPart`, R-TXT-97), so a derived name and a groupBy subset keep their brackets. A bounds comment
> stays only where the form cannot say the bounds: a repetition or list with other bounds (`{f+=X (* 2..5 *)}`), an
> expression operand (R-TXT-69), and hand-written texts the printer never prints. Both forms are read forever with no
> migration: the inverse rewrites the old form `[... f=X (* 1 *)]` to the new one in place, length-preserving, before
> reading, so an old stored text gives the same metamodel and the same syntax record. The model printer is unchanged
> and still prints an incomplete model (R-TXT-5): an unset required part is omitted with its literals and reads back
> with the R-TXT-97 error. Code `concreteGrammar.ts` `nodeText`, `ebnfInverse.ts`; evidence
> `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md`.

**Slice 1: single required parts (1..1), what Alfonso sees.** 9 files: `concreteGrammar.ts` (`nodeText`, `requiredPart`
moved in), `parser.ts` (import and re-export), `ebnfInverse.ts` (the length-preserving legacy rewrite at the top of
`inverseEbnf`, exported for tests), `tiny3.ebnf` (new form), `textual.test.ts` (`:183,184,186`), `cascade.test.ts`
(`:55`), a new `__tests__/requiredParts.test.ts`; docs commit: `docs/decisions.md` (R-TXT-118), the spec (§4 L2, §5 P2).
Test that closes it, in `requiredParts.test.ts`: (a) `forwardEbnf` of Tiny3's metamodel and record equals the new
`tiny3.ebnf` token for token; (b) `inverseEbnf` of Tiny3 old (a string in the test) and new give JSON-equal metamodel
**and record**; (c) a hand case `["x" a=INT (* 1 *) b=INT]` keeps `b` 0..1; (d) a required part inside an alternative
keeps its bound; (e) an issue on an old-form text points at the same offset as before the rewrite; plus A1 on fixtures
and 200 seeds (`ebnfInverse.test.ts`, by `-t`, seed 133 known red). Mutations: drop the `ctx` `one` guard of the legacy
rewrite (kills d: `("a" | ["x" v=INT (* 1 *)])` would read `v` 0..1); the same guard in `nodeText` is declared intent, no
forward grammar puts a required `opt` under an alternative or a repetition (say so in the log); make the legacy rewrite a no-op (kills b, record differs as measured today); let the rewrite
unwrap a part holding a lower-0 feature (kills c); delete instead of blanking (kills e).

**Slice 2: the inverse reads one-or-more.** 2 files: `ebnfInverse.ts` (`occurrences`: an assignment `f+=X` followed in
the same sequence by `{f+=X}` or `{"s" f+=X}`, same feature and value, is one occurrence of bounds 1..\*; the list
recogniser accepts `"o" f+=X {"s" f+=X} "c"` beside `bareListItem`), a test file. Reading only: no printed text
changes. Test: the probe's small languages (`"{" ps+=P {ps+=P} "}"`, `"(" vs+=INT {"," vs+=INT} ")"`) give one feature
1..\*, and the 27 seed repetitions plus 54 seed lists rewritten by the probe's `canon` give the same metamodel in all
texts (today 20 differ). Mutations: fuse also when the star's value differs (`f+=X {f+=Y}`); drop the separator case;
fuse a non-adjacent repeat (`f+=X "k" {f+=X}`).

**Slice 3: the printer prints one-or-more.** About 6 files: `concreteGrammar.ts` (a `star` or list with declared 1..\*
prints `item {item}`, and the enclosing part bare), `parser.ts` (`requiredPart` sees through a repetition of lower ≥ 1,
see Q2), `ebnfInverse.ts` (legacy: the old list form is blanked like slice 1; the old repetition
`{f+=X (* 1..* *)}` cannot be blanked to `f+=X {f+=X}`, so `ruled` maps the new repetition back to one canonical token
form on both sides of the A1 comparison), `textual.test.ts:185`, `lowerBound.test.ts`, the test file of slice 2; docs
commit: R-TXT-118 completion line. Test: A1 and A2 on fixtures and seeds; an old stored text with
`{parts+=Part (* 1..* *)}` gives the same metamodel and record as its new form; a model missing a 1..\* block part reads
back with an error naming the feature. Mutations: print `item {item}` for 2..\* too; skip the `ruled` canonical form
(old repetitions lose their record); leave `requiredPart` unchanged (the model text without the part reads clean).

**Slice 4 (optional): fixtures and spec prose.** `tiny4.ebnf` to the new form, spec §6.3 table rows that show
bracketed required parts. 2-3 files, closed by the opsem tests that read tiny4 (`opsemFragLayout.test.ts`).

## 10. Adjacent

**`(* extends S *)` when a choice rule already lists the class.** Recommendation: keep it, no slice. A choice rule
lists every *concrete descendant* of its class (`baseGrammar.ts:83`, `concreteClassesOf`), not its direct subclasses,
so `S_ ::= A | B` does not say whether `A` extends `S` or a class between; it also does not give the order of several
supertypes (R-TXT-68 prints them in declaration order). Dropping it "when a choice rule says it" would need the inverse
to guess the direct edge, which is the loss L3 that R-TXT-68 closed. If the redundancy is to go, the safe rule is narrow:
omit it only when the class has exactly one supertype `S`, `S_` exists, and no other class of `S_` lies between; worth a
measure on the corpus before a decision. [read, worked]

**`f=REF (* T *)`.** Recommendation: keep it, no slice. No standard EBNF has cross-references; the closest familiar
form is Xtext's `f=[T]`. The dialect parser would take it without ambiguity at the parse level (an assignment's value is
one primary, `ebnfParse.ts:456-466`, and an option as a value is never printed: the inverse reports it as a shape,
`ebnfInverse.ts:427`), but it gives square brackets a second meaning, which is the confusion this lane removes. A form
like `f=T@REF` or `f=&T` is unambiguous too but is nobody's standard. [read, worked]

## 11. Risks and questions for Alfonso

Risks:
- **R1, the record.** Without the legacy rewrite, switching the printer silently changes the model syntax of every
  project whose stored text is applied again (§2.1, §5). Slice 1 bundles the two; a reviewer must not split them.
- **R2, two records, one text.** A part printed bare because the record makes it `strict` (one-line head) and a part
  printed bare because it is required now look the same; the record search keeps the smallest record that reprints the
  text. The model parser treats both as required; the model printer differs only on an unset value. Accepted, to be
  watched by A1 on the seeds. [worked]
- **R3, duplicate features.** `[v=INT] ["y" v=INT]` already gives a feature twice (§2.1), unrelated to this change but in
  the same code; slice 2 fuses only the adjacent `f+=X {f+=X}`. [measured]
- **R4, delta blind to duplicates.** `ebnfDelta` reported empty deltas for the 20 texts whose metamodel the duplicate
  changed (§2.1); slice tests must compare metamodels, not deltas. [measured]

Questions (each adopted provisionally by the chat, Alfonso keeps a veto):

1. Should a part that holds a repetition of lower bound 1 or more be required for the parser and the LL(1) check (a
   model missing it reads back with an error), so that the EBNF `"parts" "{" parts+=Part {parts+=Part} "}"` and the
   parser agree? R-TXT-97 left it out.
   Recommended: yes, in slice 3; such a model already violates its metamodel, and the text should say what the parser does.
2. Repetitions with other bounds (2..5, 1..3, 2..\*): keep `{f+=X (* 2..5 *)}` rather than writing `f+=X f+=X {...}`?
   Recommended: keep the comment; the form only covers the four bounds of the table.
3. The opsem fixtures `tiny.ebnf`, `tiny2.ebnf`, `expr.ebnf`: rewrite them to the new form, or keep them old?
   Recommended: keep them old as legacy witnesses (tests splice old-form strings into them); rewrite `tiny3.ebnf` in slice 1 and `tiny4.ebnf` in slice 4.
4. Should an old stored text be rewritten to the new form on screen when the tab opens?
   Recommended: no; the stored text is the user's, it changes only when the user applies an edit (R-TXT-93).

## Files read

- `CLAUDE.md`; `docs/claude-code-log.md` lines 1-60; the injected rows and log entries of the prompt.
- `frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf` 1-24 (whole).
- `frontend/src/codegen/textual/baseGrammar.ts` 1-123 (whole).
- `frontend/src/codegen/textual/concreteGrammar.ts` 630-828, 940-1074 (and grep hits).
- `frontend/src/codegen/textual/parser.ts` 505-564, 1190-1364.
- `frontend/src/codegen/textual/ebnfInverse.ts` 55-174, 340-488, 818-879, 895-1104.
- `frontend/src/codegen/textual/ebnfParse.ts` 456-466 (and grep hits 43-488).
- `frontend/src/codegen/textual/ebnfDelta.ts` 1-40 (and grep hits).
- `frontend/src/codegen/textual/ui/openTextualTab.tsx` 525-540, 655-699 (and grep hits 439, 461, 547).
- `frontend/src/codegen/textual/syntaxRecord.ts` grep hits 208-230.
- `frontend/src/codegen/textual/__tests__/lowerBound.test.ts` 1-82 (whole); `ebnfInverse.test.ts` 1-45, 296-455;
  `ebnfFixtures.ts` 250-287; grep hits in `textual.test.ts`, `ebnfDelta.test.ts`, `ebnfDiagnostics.test.ts`,
  `cascade.test.ts`; `frontend/src/model/opsem/__tests__/opsemDesugar.test.ts` 815-835.
- `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` grep hits (lines 4, 71-72, 89-109, 136, 148-176).
- `docs/decisions.md` grep hits (R-TXT-3, 41, 61, 62, 68, 69, 97, 113-117; no R-TXT-118).

Scratch probes, all in `frontend/src/codegen/textual/__tests__/`, never committed and deleted at the end of the lane:
`_tmp_req_probe.test.ts` (Tiny3 both forms, small languages, parser and printer), `_tmp_req_probe2.test.ts` (records),
`_tmp_req_probe3.test.ts` (counts), `_tmp_req_probe4.test.ts` (mechanical rewrite of the corpus, 253 s),
`_tmp_req_probe5.test.ts` (list counts). Each run alone with `npx vitest run <file>` through `scripts/run-quiet.mjs`.
