# Discovery — EBNF import diagnostics: A1 and postfix operators

- Prompt-ID: P-2026-12-04-1755
- Prompt file: `docs/prompts/claude_2026-12-04_1755_prompt_ebnf_import_diagnostics.md`
- Chat: C-2026-12-04-0035
- Tree: `/Users/alfonso/jjodel-w-ebnfdiag`, branch `ebnf-import-diagnostics`, HEAD `255fee3c6` (= `alfonso-frontend-jjtl` tip)
- Executor model: Claude Opus 5.5 (`claude-opus-5-5`)
- Phase 1, read-only. This report is a set of hypotheses with evidence, not a reference: whoever uses it re-reads the real files.

## 0. Coordination check

No worktree has uncommitted changes on EBNF or textual files (`git status --short | grep -i -E 'ebnf|textual'` on `jjodel`, `jjodel-release`, `jjodel-w-txtfix`, `jjodel-w-brief2tlm`: empty; positive control: the same loop printed the worktree headers, and this tree was clean). `textual-syncrtl-fixes` is an ancestor of HEAD (`git merge-base --is-ancestor` → `txtfix-merged`). The EBNF-import lanes of 2026-12-04 (c1, c2, d, entry points) are merged. The lane can proceed.

## 1. Goal

Locate the import parser, the A1 check and the forward generator; establish how A1 compares; list what the lexer does with postfix `*`, `+`, `?`; check whether typed REF and Expression attributes have a notation; run version B of the Tiny fixture and record every issue.

## 2. Hypotheses under test

| # | Hypothesis (from the prompt) | Verdict |
|---|------------------------------|---------|
| H1 | Postfix `*` is rejected with a bare `unexpected character '*'` at 1:38 and 6:22 of version A | **Holds** (measured, §4.1) |
| H2 | A1 fires at 1:1 on the Tiny grammar because of layout (alignment spaces, `RangeType::=`) | **Falsified for the fixture** (measured, §4.3): A1 at 1:1 is caused by the missing `Model` rule and the absence of assignments. **Partly holds in general**: A1 is layout-sensitive wherever white space is present on one side and absent on the other (measured, §4.4); alignment runs alone do not trigger it |
| H3 | A typed REF notation is missing | **Falsified**: the forward printer already writes `f=REF (* T *)` (R-TXT-61) and the inverse reads it (measured, §4.6). `REF(T)` is not the dialect, and the parser accepts it silently as two items |
| H4 | An attribute of type Expression has a token or notation in the forward text | **Falsified**: it prints as `STRING`, with no marker; the re-import types it `EString` (measured, §4.7) |

## 3. Files read (full paths)

- `/Users/alfonso/jjodel-w-ebnfdiag/frontend/src/codegen/textual/ebnfParse.ts` (whole, 546 lines) — the import parser (lane c1)
- `/Users/alfonso/jjodel-w-ebnfdiag/frontend/src/codegen/textual/ebnfInverse.ts` (lines 1-120, 130-299, 520-888 of 888) — the inverse and the A1 check (lane c2)
- `/Users/alfonso/jjodel-w-ebnfdiag/frontend/src/codegen/textual/concreteGrammar.ts` (lines 572-587, 905-979 of 1136, plus grep) — forward printer
- `/Users/alfonso/jjodel-w-ebnfdiag/frontend/src/codegen/textual/baseGrammar.ts` (lines 40-79 of 123) — terminal of an attribute type
- `/Users/alfonso/jjodel-w-ebnfdiag/frontend/src/codegen/textual/metamodel.ts` (lines 10-39) — `jjel` on attributes
- `/Users/alfonso/jjodel-w-ebnfdiag/frontend/src/codegen/textual/ebnfImport.ts` (lines 1-20, 140-173 of 173) — second, post-build comparison
- `/Users/alfonso/jjodel-w-ebnfdiag/frontend/src/codegen/textual/ui/EbnfImportDialog.tsx` (grep only) — issue rendering
- `/Users/alfonso/jjodel-w-ebnfdiag/frontend/src/codegen/textual/ui/openTextualTab.tsx` (lines 318-345) — post-build `difference`
- `/Users/alfonso/jjodel-w-ebnfdiag/frontend/src/codegen/textual/__tests__/ebnfInverse.test.ts` (lines 510-529) — the existing A1 test

Measurements: a temporary vitest probe (`__tests__/_tmp_probe_ebnfdiag.test.ts`, deleted after the run, tree clean again) on HEAD `255fee3c6`, output 343 lines, read whole.

## 4. Findings

### 4.1 Where the postfix operators fail (measured + read)

The lexer has no case for `*`, `+`, `?` alone. `ebnfParse.ts:183`:
> `const PUNCTS: readonly Punct[] = ['::=', '+=', ';', '|', '[', ']', '{', '}', '(', ')', '='];`

Anything else falls to `ebnfParse.ts:289`:
> ``at.issue('syntax', i, text.startsWith('?=', i) ? 'the assignment `?=` is not part of the dialect: the printer never writes it (R-TXT-65)' : `unexpected character \`${c}\``);``

and the rest of the line is skipped (`skipLine`, `ebnfParse.ts:226-235`): one issue per line. Measured on version A, `parseEbnf` and `inverseEbnf`:

```
syntax    1:38  unexpected character `*`
syntax    6:22  unexpected character `*`
roundtrip 1:1   no record of the catalog styles prints this text; the forward text differs from the input here (A1)   (inverseEbnf only)
```

Each candidate operator, measured:

| Input | Issue |
|-------|-------|
| `X ::= a=Y+ ;` | `syntax 1:10 unexpected character \`+\`` |
| `X ::= a=Y? ;` | `syntax 1:10 unexpected character \`?\`` |
| `X ::= Y+ ;` | `syntax 1:8 unexpected character \`+\`` |
| `X ::= Y? ;` | `syntax 1:8 unexpected character \`?\`` |
| `X ::= ( Y )* ;` | `syntax 1:12 unexpected character \`*\`` |
| `X ::= Y*) ;` | `comment 1:8 a comment payload containing \`*)\` cannot be delimited ...` (the `*)` branch, `ebnfParse.ts:252`, wins) |
| `X ::= Y?= ;` | `syntax 1:8 the assignment \`?=\` is not part of the dialect ...` |

Two lexer interactions the hint must respect: `+=` is a token (so `Y+=` is an assignment, never a postfix), and `*)` is a stray comment close (so `Y*)` never reaches the `*` branch).

The dialect's own forms (`ebnfParse.ts:472-481`): `[ x ]` → `opt`, `{ x }` → `star`, `( x )` → `group` or `list`. No `+` form exists: one-or-more is `x { x }`.

The dialog prints `message` as it is (`ui/EbnfImportDialog.tsx:133`, `<span>{r.message}</span>`), level `error` for any code other than `shape`/`roundtrip` (`ui/EbnfImportDialog.tsx:44`). A hint appended to the message needs no dialog change.

### 4.2 How A1 compares (read)

The decision is `same` in `recognizeRecord`, `ebnfInverse.ts:676`:
> `const same = (o: Ruled | undefined): boolean => !!o && o.whole === target.whole;`

with `whole = spaces(text)` (`ebnfInverse.ts:609-613`) and `ebnfInverse.ts:57-58`:
> `/** Runs of white space as one space, none at the ends: the equality of A1. */`
> `export const spaces = (s: string): string => s.replace(/\s+/g, ' ').trim();`

So A1 is **string equality after collapsing white-space runs to one space**: not token-based. Where one side has a space and the other has none, they differ (`A::=` vs `A ::=`, `[ x ]` vs `[x]`, `{ X }` vs `{X}`).

The same squeezed strings drive the search itself, not only the final verdict: per-rule equality in `score` (`ebnfInverse.ts:681`, `o.rules.get(n) === target.rules.get(n)`) and the choice of the rule to work on (`ebnfInverse.ts:785`). A layout difference therefore also misguides the search, and `prune` (`ebnfInverse.ts:820`) keeps a deletion only if `same` holds. A token-based A1 has to replace the comparison in all three, or a layout-only input will still find no match.

The anchor: `ebnfInverse.ts:859`, `firstDifference(forwardEbnf(mm, record), ctx.text)`, character-level over the squeezed texts (`ebnfInverse.ts:864-884`), offset mapped back into the input. The message (`ebnfInverse.ts:860`) does not say what the forward text has at that point.

A token function already exists, used only for the search's distance, `ebnfInverse.ts:642`:
> ``const tokensOf = (t: string): string[] => t.match(/"[^"]*"|\(\*.*?\*\)|::=|\+=|[A-Za-z_]\w*|\S/g) ?? [];``

It keeps a comment as one token, verbatim (payload spaces included), which is what R-TXT-68 needs: comments carry structure (`(* extends S *)`, `(* T 0..1 *)`, operator comments) and `ebnfAttachment` (`ebnfParse.ts:151-153`) reads a payload only in the exact form ` X `. It differs from the parser's lexer on identifiers: `[A-Za-z_]\w*` vs `\p{L}` / `\p{N}` (`ebnfParse.ts:116-117`); a non-ASCII identifier would split into single characters, so `èa` and `è a` would compare equal. It returns no offsets.

### 4.3 Why A1 fires at 1:1 on the Tiny grammar (measured)

Version B, `inverseEbnf`, the full issue list:

```
roundtrip 1:1  no record of the catalog styles prints this text; the forward text differs from the input here (A1)
```

The parser reports nothing (`parseEbnf(B).issues` = `[]`). The forward text of the inverse's own result:

```
Model     ::= {Program | VarDecl | Type | RangeType | Block | Stmt | Assign | If | While} ;
Program   ::= "program" "var" ":" "}" ;
VarDecl   ::= "vardecl" "var" ":" "}" ;
...
BoolType  ::= "bool" ;
```

The forward text always opens with the `Model` rule (`baseGrammar.ts:77`, `concreteGrammar.ts:788`); Tiny has none, so the first difference is offset 0. Under it, the Tiny grammar is outside the dialect structurally, not only in layout: it has no assignment (`f=`, `f+=`) anywhere, so the inverse reads nine featureless classes and one enumeration (`BoolType`, literal `bool`), and the best record found (`{style: {classCase: lower, blockOpen: ["var", ":"]}}`) is far from the input. A token-based A1 would still fire at 1:1 on this fixture, correctly.

### 4.4 A1 on a layout-only difference (measured)

A forward text re-imported as it is: no issue. The same text with ` ::= ` → `::=` and every space run doubled: one issue, `roundtrip 1:11` (offset 10), at the `{` after `Model  ::=`. So H2 holds for this kind of difference: alignment runs alone are absorbed, a removed space is not.

### 4.5 Silent acceptance of what the dialect does not print (measured + read)

Version B parses with no issue and inverts with no A3 (`shape`) issue, although `ID`, `EXPR`, `REF`, `(VarDecl)` and every bare rule name stand unassigned. The A3 checks fire only inside an assignment (`ebnfInverse.ts:273-293`: `seen` reports an undefined rule as `${o.feat}: the rule ${it.name} is not defined` only for an `Occurrence`, which `walk` creates only at `case 'assign'`, `ebnfInverse.ts:248-251`). `ID` and `EXPR` are not terminals (`ebnfParse.ts:115`, `TERMINALS = ['NAME', 'INT', 'FLOAT', 'BOOL', 'STRING']`) and become rule references with no rule. Out of scope for this lane; reported because it is the next thing a Tiny-style user meets once `*` is fixed.

### 4.6 Typed REF (measured + read)

Supported, as a comment: the forward printer writes the declared type after the assignment, `concreteGrammar.ts:928-930`:
> `function featureComment(item: GrammarNode, bounds: FeatureBounds | undefined, implied: Implied): string {`
> `    const parts: string[] = [];`
> `    if (item.t === 'xref') parts.push(item.type);`

Measured forward text of a class with `target: VarDecl`: `["target" target=REF (* VarDecl *)]`; its re-import gives `references: [{ name: 'target', type: 'VarDecl' }]`, no issue. The inverse refuses a REF without it (`ebnfInverse.ts:280`, `a cross-reference with no target type comment (P1)`).

`REF(VarDecl)` is not the notation. Measured parse of `Assign ::= REF(VarDecl) ":=" EXPR ";" ;`: a `seq` of `xref`, `group(rule VarDecl)`, `quoted ":="`, `rule EXPR`, `quoted ";"`, and no issue. The parser reads `REF` (`ebnfParse.ts:468`) then a parenthesised group. So the forward-generator prerequisite «REF type rendered in the EBNF text» is met in the comment form, read whole on HEAD.

### 4.7 Attribute of type Expression (measured + read)

Not supported. A JjEL attribute carries `jjel` (`metamodel.ts:22-23`), but its type maps to a terminal by name, `baseGrammar.ts:51-56`, with `STRING` as the fallback; `featureComment` adds a type only for `xref` (`concreteGrammar.ts:930`). Measured forward text of `value: Expression (jjel expression)`, `act: Action (jjel action)`, `s: EString`:

```
Assign  ::= "Assign" "{" ["value" value=STRING] ["act" act=STRING] ["s" s=STRING] ["target" target=REF (* VarDecl *)] "}" ;
```

Re-import: all three `type: 'EString'`, no issue. The inverse ignores a comment type on a terminal (`ebnfInverse.ts:277`, `if (it.t === 'tok') return { name: o.feat, kind: 'attribute', type: PRIMITIVE[it.terminal], ...`). Where it would go: forward, `concreteGrammar.ts` `featureComment` (or a terminal of its own from `baseGrammar.ts` `terminalOf`); inverse, `ebnfInverse.ts` `seen`; parser, `ebnfParse.ts` `TERMINALS` if a new token. `EXPR` in Tiny is read as an undefined rule name (§4.5).

### 4.8 A second, post-build comparison (read)

After the script runs, `ui/openTextualTab.tsx:330` compares the built metamodel's EBNF with the input:
> `const difference = ebnf === null ? null : firstDifference(ebnf, text);`

using another `firstDifference`, `ebnfImport.ts:151`, also white-space-run based, located in the metamodel's EBNF (`a`), not in the input. The dialog shows it as «The metamodel's EBNF differs from the input at L:C» (`ui/EbnfImportDialog.tsx:151`). A token-based A1 left alone would leave this verdict layout-sensitive: the dialog could say «no A1» before the run and «differs» after it on the same layout-only input.

## 5. Phase 2 plan (proposal, not executed)

Files: `ebnfParse.ts` (hint at `ebnfParse.ts:289`; optionally an exported token helper), `ebnfInverse.ts` (token equality in `same`, `score`, `wrong`; token anchor and message), `__tests__/ebnfInverse.test.ts` or a new `__tests__/ebnfDiagnostics.test.ts`; `ebnfImport.ts` only if Q2 says yes. Three or four files.

- Hint: when `c` is `*`, `+` or `?` and the previous token is the end of an element (identifier, quoted, `]`, `}`, `)`), append to the message: ``postfix `*` is not part of the dialect: write `{ X }` for `X*` ``, ``... `X { X }` for `X+` ``, ``... `[ X ]` for `X?` ``. Severity stays `error`, the line-skip unchanged.
- A1: compare token sequences (literals verbatim, comments verbatim as one token, identifiers, `::=`, `+=`, single marks), white space ignored; anchor at the input token where the sequences first differ, message stating what the forward text has there («... the forward text has `X` here (A1)», or «ends here»).
- Tests per the prompt: version A gives the hints at 1:38 and 6:22; a layout-only variant of a forward text gives no A1; one alternative reordered gives A1 at the reordered token. The existing test `ebnfInverse.test.ts:523-528` (A1 at `2:31`) must stay green or be re-measured.

## 6. Dependencies and risks

- Making `same` token-based changes which record the search finds: a layout variant now matches. The fixture round-trip suites (`ebnfInverse.test.ts`, `ebnfImport.test.ts:140`) use forward texts, where squeezed and token equality coincide; risk low, to be measured by the suites.
- Tokenizer choice: `tokensOf` is ASCII-only on identifiers (§4.2). Reusing the parser lexer (`tokenize`, not exported) is exact but adds an export to `ebnfParse.ts`.
- `"[^"]*"` in `tokensOf` and the parser's literal rule agree for every literal the parser accepts (the parser refuses a literal holding `"`, `ebnfParse.ts:267`).
- The postfix hint must not fire on `+=` (a token) or `*)` (the comment-close branch runs first).

## 7. Open questions for Alfonso

1. The Tiny grammar triggers A1 at 1:1 because it has no `Model` rule and no assignments (§4.3), not because of layout: proceed with the token-based A1 anyway, as the prompt asks (it is right for layout-only inputs, §4.4)?
2. Align the post-build verdict (`ebnfImport.ts` `firstDifference`, §4.8) to tokens in the same lane, one file more, or leave it?
3. Token helper: reuse the parser's lexer through a new export in `ebnfParse.ts` (exact, Unicode-correct), or extend `tokensOf` in `ebnfInverse.ts` to `\p{L}` (no new export)?
4. Unassigned and undefined names (`ID`, `EXPR`, bare `REF`, §4.5) pass with no A3 warning: a ticket for the prerequisite lane, or a hint in this one?
5. The typed-REF prerequisite is met in the comment form `f=REF (* T *)` (§4.6): does the EBNF-import spec need anything beyond it, or can that prerequisite be closed?
