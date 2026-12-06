# Discovery: Tiny form 2 (grammar primary, precedence collapse, gcd2)

- Prompt-ID: P-2026-12-06-1940 (`docs/prompts/` entry of commit 9402bbc5c), chat C-2026-12-05-2352
- Session: 3ed66a28-da8d-4003-95ce-f5e457059259
- Tree: `~/jjodel-w-tiny2`, branch `tiny-form2`, HEAD `97ce4eda4`
- Executor: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Downstream readers re-read the real files.

## 0. Answer in brief

- The importer reads only the Jjodel dialect; spec §3's notation is refused. `tiny2.ebnf` is hand-written in the dialect.
- Form 2 statements need no new parser feature: written in the canonical dialect shape they import with an exact record
  (A1), and the Text tab parser reads gcd2's `while (…) do`, `if (…) then … else …`, `Block` (measured on a draft).
- The precedence collapse (R-TXT-83) does not exist: inverse recognition, a `cascade` record field, operators keyed by
  `op` value in the concrete grammar, parser and printer, and the EBNF print of the levels are all new.
- JjSem cannot `eval` by operator value today; quoted-literal `case` arms close the gap additively.
- `Block` breaks form 1's `next(s.block)` for statements in single-valued slots; `tiny2.opsem` handles it with
  `case s.owner of …`, no compiler change.
- `primary` must be added to `encodeSyntax`, which drops unknown fields. No normalisation report exists; none is built.
- No critical-zone file.

Recommendation: proceed with §5's file list, headless targets first, then the probe.

Answers (GO of 2026-12-06, all ratified as recommended, unattended, RC-21/RC-25):
1. `tiny2.ebnf` in the Jjodel dialect. Recommended: yes — adopted.
2. Levels `Disj`, `Conj`, `Rel`, `Sum`, `Term`, `Factor`, primary `Atom`, top `Expr_`; classes `Expr`, `BinaryExpr`,
   `UnaryExpr`. Recommended: yes — adopted.
3. Quoted-literal `case` arms, compile-time only. Recommended: yes — adopted.
4. `Block` is a position; state counts recorded. Recommended: yes — adopted.
5. `classes.<E>.cascade`, optional field. Recommended: yes — adopted.
6. File list of §5 accepted. Recommended: yes — adopted.
7. Headless targets 1-5 first, then the probe; slips reported. Recommended: yes — adopted.

## 1. Goal

Map what exists and what is missing for the six targets of the prompt: R-TXT-83 precedence collapse on import,
R-TXT-80 `primary`, form 2 acceptance by import and text parser, fixtures `tiny2/`, oracle `tiny2.oracle.test.ts`,
the probe on port 3014. No file of the repository was modified in this phase; one scratch test
(`frontend/src/model/opsem/__tests__/_tmp_probe.test.ts`, untracked, deleted before the commit) and `/tmp/tiny2probe/`
held the measurement of §3.3.

## 2. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The importer accepts a grammar written in the notation of spec §3 (`'..'`, `*`, `?`, no `;`, no labels) | Falsified (read) |
| H2 | The importer accepts form 2 statements written by hand in the Jjodel dialect | Holds, with a condition (measured) |
| H3 | The text parser of the Text tab already reads `while (c) do S`, `if (c) then S else S`, `Block` | Holds once the record is right (measured) |
| H4 | JjSem can express `eval` by operator value today | Falsified (read) |
| H5 | Form 1 `entry`/`next` equations work unchanged on a `Block` metamodel | Falsified (read) |
| H6 | A normalisation report exists | Falsified (search + positive control) |
| H7 | The syntax record carries an unknown top-level field through save | Falsified (read) |
| H8 | No file of the lane is in the critical zone (§3.1) | Holds (read) |

## 3. Files read

- `frontend/src/codegen/textual/ebnfParse.ts` (whole)
- `frontend/src/codegen/textual/ebnfInverse.ts` (whole)
- `frontend/src/codegen/textual/ebnfImport.ts` (whole)
- `frontend/src/codegen/textual/ui/openTextualTab.tsx` lines 60-100, 400-470
- `frontend/src/codegen/textual/ui/EbnfImportDialog.tsx` (grep window, lines 5-50)
- `frontend/src/codegen/textual/syntaxRecord.ts` lines 1-141
- `frontend/src/codegen/textual/annotations.ts` (type declarations, lines 16-154)
- `frontend/src/codegen/textual/concreteGrammar.ts` lines 425-470, 785-815, 990-1016
- `frontend/src/codegen/textual/parser.ts` lines 888-1007
- `frontend/src/codegen/textual/printer.ts` (grep window 483-530)
- `frontend/src/model/opsem/opsemTypes.ts` (whole), `opsemParse.ts` lines 22-70 and 290-325,
  `opsemCompile.ts` lines 28-67 and 280-509
- `frontend/src/model/opsem/__tests__/tinyFixture.ts` (whole), `tiny.oracle.test.ts` lines 1-80,
  `fixtures/tiny/{tiny.ebnf,gcd.tiny,gcd_free.tiny,tiny.opsem}`
- Specs: `docs/spec/claude_spec_2026-12-06_primary_artifact_per_language.md`,
  `docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md`,
  `docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md`

## 4. Findings

### 4.1 The importer reads only the printed dialect (H1, H2)

- `ebnfParse.ts:2` (read): "a recursive-descent parser for exactly the dialect `concreteGrammarEbnfSpans` prints".
- `ebnfParse.ts:194` (read): `const POSTFIX_HINT ... { '*': '`{ X }` for `X*`', '+': ..., '?': '`[ X ]` for `X?`' }` —
  postfix repetition is refused with a hint; `'` is not a token (`tokenize` falls to `unexpected character`,
  `ebnfParse.ts:296`); every rule needs `;` (`ebnfParse.ts:405`).
- Feature names come only from assignments (`ebnfInverse.ts:262-265`, `case 'assign'`). The spec §3 grammar has none,
  so `While ::= 'while' '(' Expr ')' 'do' Stmt` gives no name for `cond`/`body`, and `If` two unnamed `Stmt`s. JjSem
  needs the names (`w.cond`, `i.then`, `i.else`).
- Conclusion: `tiny2.ebnf` is written by hand in the Jjodel dialect (double quotes, `{}`/`[]`, `feat=`, `;`,
  `(* extends X *)`). Accepting the notation of spec §3 is Q1 of the 2026-12-05 spec, still open; not in this lane.

### 4.2 Form 2 statements import and parse today, if the text round-trips (H2, H3) — measured

Measured on HEAD 97ce4eda4 with the scratch test: a draft form 2 grammar (statements as in spec §3, expressions in the
form 1 operator-comment form) through `inverseEbnf`, `deriveConcreteGrammar` and `parseText` on the gcd2 program.

- The metamodel came out as wanted: `Block` with `stmts: Stmt[*]`, `While.body: Stmt[1]`, `If.then/else: Stmt[1]`,
  `Decl.init: Expr[0..1]`.
- `parseText` read `while (!(a == b)) do if (b < a) then { ... } else { ... }` into `While`, `If`, two `Block`s, two
  `Assign`s with no error on those lines; the parentheses of the condition were read as expression grouping.
- The only issue was `roundtrip` (A1) at line 3: "no record of the catalog styles prints this text; the forward text
  has `[` here instead". The draft wrote features without the dialect's `[...]`/`(* 1 *)` and one comment `(* 0..1 *)`
  the printer never writes. On an A1 miss the record is the *closest* the search found (`ebnfInverse.ts:892-899`), and it
  was wrong in places: `RangeType` got `layout: call` (`..` taken as list separator), `If` keyword `''`. Effect:
  `var a : 0..15` failed to parse ("expected \"bool\" or \"RangeType\"; found number 0").
- The import does not block on A1 misses (`openTextualTab.tsx:428`: `if (inv.issues.some(i => i.code !== 'shape' &&
  i.code !== 'roundtrip')) return refused(...)`) but the record it stores drives the Text tab parser, so a miss means a
  wrong parser.
- Conclusion: target 3 needs no new parser feature for statements. The grammar must be written in the canonical shape
  of the dialect (`"while" ["(" cond=Expr_ (* 1 *) ")"] ["do" body=Stmt_ (* 1 *)]`, form 1's `RangeType` line), so the
  record search hits A1 and the record is exact. The parentheses of conditions then become `blockOpen`/`blockClose`
  tokens of `While.cond`/`If.cond` in the record (to be confirmed by the first red test of Phase 2).

### 4.3 Precedence cascades: nothing exists (target 1)

- Expressions today: one class per operator, declared by a comment on each alternative of a multiline rule
  (`fixtures/tiny/tiny.ebnf`: `left=Expr_ "+" right=Expr_ (* Add, binary, left, precedence 4 *)`), read at
  `ebnfInverse.ts:334-380`.
- A cascade `Disj ::= Conj {"||" Conj} ;` is read today as an object rule with no features (no assignments), i.e. a
  class `Disj` with nothing in it. Nothing recognises the chain.
- `concreteGrammar.ts:441` refuses an operator on a class whose features are not exactly the operands: "has not the
  shape of an operator". A `BinaryExpr` with `op`, `left`, `right` fails that check, so the collapse needs its own path.
- Operators are keyed by class: `concreteGrammar.ts:432` `const operators = new Map<string, ExprOperator>()`;
  `printer.ts:488` `e.operators.find(x => x.cls === c.cls)`; `parser.ts:949` `operatorObject(op.cls)`. With one class
  for many symbols the parser must also set `op` (one slot write) and the printer must match by `cls` and `op`.
- Plan: (a) `ebnfInverse.ts` recognises the chain (top rule `Expr_` aliasing level 1, each level
  `L ::= N {"op" N}` / `{("a" | "b") N}` or prefix `{("!" | "-")} N`, last level's `N` a primary rule whose
  alternatives contain `"(" Expr_ ")"`), drops the level and primary rules as classes, derives `Expr` (abstract),
  `BinaryExpr {op: EString, left, right: Expr}`, `UnaryExpr {op, operand: Expr}`, the primary alternatives as
  subclasses of `Expr`; a partial match is not collapsed and gets one `shape` warning naming the level that broke it.
  (b) The record gets the levels on the abstract class: `classes.Expr.cascade = { binary, unary, attr: 'op',
  levels: [{ rule, ops, prefix? }], primary }` — an optional field of `ClassAnnotation` (Rule 11 allows it).
  (c) `concreteGrammar.ts` turns it into the existing `expr` node with one operator per symbol carrying the `op`
  value, and prints the levels back as rules so A1 holds. (d) `parser.ts`/`printer.ts` one-line changes above.

### 4.4 JjSem cannot express `eval` by operator value (H4) — read

- `opsemTypes.ts:47-52`: `OpsemArm { cls: string; binder?; body; at }` — arms are classes only.
- `opsemCompile.ts:433-441`: `case 'case'` matches only `s.k === 'obj'` by `isA`; a string subject goes to `else` or
  throws "'case' has no arm for a str value".
- `opsemParse.ts:30-57`: the lexer has words, integers, punctuation; no string literal.
- An attribute read in `eval` already yields a string: `opsemCompile.ts:337` `if (typeof raw === 'string') return
  { k: 'str', v: raw }`.
- Minimal additive extension: a quoted literal as a `case` arm head, `case op of "+": eval(left) + eval(right) ; ...`,
  resolved at compile time (the `op` of an M1 object is static). `OpsemArm` gains an optional `lit?: string`
  (`cls` kept, empty for a literal arm); lexer gains `"..."`; checker skips the class check for literal arms;
  compiler matches `s.k === 'str' && s.v === arm.lit`. `tiny.opsem` contains no `"`, so form 1 parses unchanged.

### 4.5 Where `Block` breaks `entry`/`next` (H5) — read

- Form 1: `attr next(Stmt s) = s.following ?? next(s.block)` (`fixtures/tiny/tiny.opsem:9`).
- `opsemCompile.ts:318`: `case 'block': return place?.many ? { k: 'block', ... } : NULL;` — a statement in a
  single-valued slot (`While.body`, `If.then`, `If.else` in form 2) has no block, so `next(s.block)` is `next(null)`
  and throws `no-equation` ("no equation of 'next' for a null value", `opsemCompile.ts:376-377`).
- `Block` is a `Stmt`, so with `control Stmt` it is a position of its own (`opsemCompile.ts:507`): one step to enter it.
- No compiler change is needed: `tiny2.opsem` writes `next(Stmt s) = s.following ?? case s.owner of Program: done ;
  Block k: next(k) ; While w: w ; If i: next(i)`, `next(block Stmt b)` over `Program`/`Block` owners, and
  `rule Block k: pc = k -> pc := entry(k.stmts)`. `While`/`If` jump to `w.body` directly (a statement is a position).
  State counts will differ from form 1 by the `Block` steps.
- `Decl.init` is an `Expr` in form 2: `state Decl v .[value] : domain(v.type) init v.init.value` reads an `IntLit`
  value statically (`opsemCompile.ts:540`, static env) and is null when absent (`opsemCompile.ts:304`). Limitation:
  only integer-literal initialisers; enough for gcd2.

### 4.6 `primary` and the record (target 2, H7) — read

- The language record is the syntax record, `SyntaxAnnotations` (`annotations.ts:89-99`), stored as JSON in `_state.textSyntax`.
- `syntaxRecord.ts:67-76` `encodeSyntax` writes a fixed list of fields; an unknown top-level field is dropped on
  save. `primary?: 'metamodel' | 'ebnf'` must be added to the interface and to `encodeSyntax`; decode keeps it
  (`syntaxRecord.ts:128`, `...parsed`). Absent reads as `metamodel`; no VersionFixer step (same reason as `syntaxRecord.ts:11`).
- `importEbnf` writes the record at `openTextualTab.tsx:448`; `primary: 'ebnf'` is added there (or in `inverseEbnf`'s record).
- Read-only display: `ui/TextualTab.tsx:2182` `<span className="textual-tab__language">{shownLabel}</span>` is the place.
- Class entries are passed through verbatim by `encodeSyntax` (`classes: record.classes`), so `cascade` survives save.
  Risk: the Syntax mode Save (`SyntaxForm.tsx`) writes a whole draft; not read whether it keeps unknown class fields.

### 4.7 Normalisation report (H6)

- `grep -rl -i -E "normali[sz]ation report"` over `frontend/src` `*.ts`/`*.tsx`: 0 files; positive control, same
  command for `textSyntax`: 5 files. The phrase exists only in the two specs. Per the prompt, not built here.

### 4.8 Critical zone (H8)

None of the files to touch is in the §3.1 table or among the §3.2 triggers: `codegen/textual/*`, `model/opsem/*`,
fixtures, tests. No Layer Impact Report needed.

## 5. Files Phase 2 will touch

1. `frontend/src/codegen/textual/ebnfInverse.ts` — cascade recognition, `cascade` in the seed record.
2. `frontend/src/codegen/textual/annotations.ts` — optional `cascade` on `ClassAnnotation`/`ResolvedClass`, optional
   `primary` on `SyntaxAnnotations`; resolve passes `cascade` through.
3. `frontend/src/codegen/textual/concreteGrammar.ts` — operators from `cascade` (optional `opValue` on `ExprOperator`),
   EBNF print of the levels.
4. `frontend/src/codegen/textual/parser.ts` — set the `op` slot of a cascade operator object.
5. `frontend/src/codegen/textual/printer.ts` — match the operator by class and `op`.
6. `frontend/src/codegen/textual/syntaxRecord.ts` — `primary` in `encodeSyntax`.
7. `frontend/src/codegen/textual/ui/openTextualTab.tsx` — `primary: 'ebnf'` on import.
8. `frontend/src/codegen/textual/ui/TextualTab.tsx` — one read-only line.
9. `frontend/src/model/opsem/{opsemTypes,opsemParse,opsemCheck,opsemCompile}.ts` — literal `case` arms.
10. New: `frontend/src/model/opsem/__tests__/fixtures/tiny2/{tiny2.ebnf,gcd2.tiny,gcd2_free.tiny,tiny2.opsem}`,
    `frontend/src/model/opsem/__tests__/tiny2.oracle.test.ts`, `frontend/src/codegen/textual/__tests__/cascade.test.ts`,
    `frontend/src/model/opsem/__tests__/opsemLiteralArms.test.ts`.
11. Docs: `docs/log-inbox/codegen.md`, the prompt's Status line.

More than five files (Rule 19): the list above is the confirmation request.

## 6. Risks

- R1. The record search (`ebnfInverse.ts:813-840`) is heuristic; the cascade rules must print byte-identically or
  every other rule's search is scored against a text it can never match. Mitigation: the cascade printer is tested
  for A1 on `tiny2.ebnf` first.
- R2. Statement records rely on the search finding `blockOpen ["("]` on `While.cond`; the open ticket "inline
  containment with a word keyword inside a block class reads back as `layout: line`" (`docs/log-inbox/codegen.md:289`)
  is in the same area.
- R3. `-` is both binary and prefix; the parser already separates them by position (form 1 `Sub`/`Neg`), and the
  printer must pick the operator by `op` and fixity.
- R4. Time: the lane budget is 120 minutes for both phases; the probe with four crops on port 3014 is the first item
  to slip. Headless targets 1-5 come first.
- R5. nuXmv is at `~/.local/bin/nuXmv` (present, `which` measured); the oracle verdicts for gcd2/gcd2_free can be
  measured by the nucleus and by nuXmv as in form 1.

## 7. Questions

1. Is `tiny2.ebnf` written in the Jjodel dialect (labels, `{}`/`[]`, `;`, canonical `[... (* 1 *)]`) rather than in
   spec §3's notation? Recommended: yes, the dialect; spec §3 notation stays with Q1 of the 2026-12-05 spec.
2. Level rule names of the cascade, given that `UnaryExpr` is taken by the derived class? Recommended: `Disj`, `Conj`,
   `Rel`, `Sum`, `Term`, `Factor`, primary `Atom`, top `Expr_`; derived names `Binary<E>`/`Unary<E>` from the top's class.
3. `eval` by operator: `case op of "+": ... ; "-": ...` with quoted literal arms? Recommended: yes, additive,
   compile-time only.
4. `Block` as a position (one step to enter) rather than transparent? Recommended: a position; record the state counts.
5. Cascade in the record as `classes.<E>.cascade` (optional field)? Recommended: yes.
6. Accept the file list of §5 (more than five files, Rule 19)? Recommended: yes.
7. Probe and crops may slip past the time limit; deliver headless targets first? Recommended: yes, report the slip.
