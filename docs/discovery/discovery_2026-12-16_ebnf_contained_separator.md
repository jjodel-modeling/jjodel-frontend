# Discovery — EBNF, a separator between contained objects

- Prompt-ID: P-2026-12-16-1708 (Phase 1, read-only), prompt `docs/prompts/claude_2026-12-16_1708_prompt_ebnf_contained_separator.md`
- Session: ebnfsep-p1 (the harness exposes no session id to the shell)
- Tree: `~/jjodel-w-ebnfsep`, branch `ebnf-contained-separator`, HEAD `449e2537d`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it rereads the real files.

## Goal

Say what Phase 2 must change so that a grammar can write `Compound ::= "begin" stmts+=Stmt_ {";" stmts+=Stmt_} "end"`
and `Repeat ::= "repeat" stmts+=Stmt_ {";" stmts+=Stmt_} "until" cond=Expr_`, with an optional Pascal `else`, and the
import accept it with no issue, the model parse and print with `;` between objects and not after the last.

## Hypotheses under test

- H1. A containment cannot carry a separator today; only lists of values and references can. **Holds** (F1, F2).
- H2. The separator is the only thing missing for the target grammar. **Falsified**: `Repeat` ending in `cond=Expr_`
  with no token after it is outside the image of the forward direction even without a separator (F5).
- H3. The import's metamodel side already reads `f+=X {"s" f+=X}` as one feature 1..*. **Holds** (F3); the zero-or-more
  form `[f+=X {"s" f+=X}]` is read as 0..* but without its separator in any record (F4).
- H4. The parser gives a dangling `else` to the nearest `if`. **Holds**, measured (F7).
- H5. A keyword wins over a name at a choice whatever the order. **Falsified**: the choice takes the first alternative
  whose FIRST set holds the token, and `ID` holds every unreserved word (F8).

## Files read (full paths, windows)

- `frontend/src/codegen/textual/concreteGrammar.ts` 54-133, 139-248, 505-565, 660-800
- `frontend/src/codegen/textual/parser.ts` 480-540, 661-700, 880-940, 1330-1465
- `frontend/src/codegen/textual/ebnfInverse.ts` 1-80, 150-240, 1290-1562
- `frontend/src/codegen/textual/styleCheck.ts` 225-254, 400-525
- `frontend/src/codegen/textual/annotations.ts` 59-99, 343-352 (and grep of FEATURE_KEYS 195)
- `frontend/src/codegen/textual/syntaxRecord.ts` 60-104
- `frontend/src/model/opsem/__tests__/tinyFixture.ts` 1-45, `.../fixtures/tiny4/tiny4.ebnf`
- `git show jjsem-pascal0:frontend/src/model/opsem/__tests__/fixtures/pascal0/pascal0.ebnf` (24 lines, whole)

Probe: `docs/discovery/harness/probe_2026-12-16_ebnf_contained_separator.test.ts`, output in
`.agent-logs/probe_ebnf_contained_separator.txt` (gitignored). Grammars: P0 the prototype; T the target (separator in
Compound and Repeat, `["else" else=Stmt_]`, no `;` in statements, Assign last, `body=Compound "."`); T0 as T with
Compound zero-or-more; N as T with no separator (`{stmts+=Stmt_}`); N1 as N one-or-more without separator; NA as N with
Assign first. All measured on `449e2537d`.

## Findings

**F1 (read).** A containment's objects print as a bare repetition, one per line, with no separator:
`concreteGrammar.ts:751` «`?? (v.many ? [{ t: 'star', feat: f.name, item: { t: 'seq', items: [...closed, { t: 'nl' }] } }] : [...closed, { t: 'nl' }]);`».
The separated form exists only for many-valued attributes and references, the `list` node:
`concreteGrammar.ts:762` «`? { t: 'list', feat: f.name, open: style.list.open, separator: style.list.separator, close: style.list.close, ...`»,
whose open and close are mandatory: `parser.ts:596` «`case 'list': r = { set: new Set([word(n.open)]), nullable: false }; break;`».
So `style.list.separator` cannot serve a containment: it is style-wide and carries the list's brackets with it.

**F2 (read).** A feature annotation has no separator key: `annotations.ts:195`
«`const FEATURE_KEYS: readonly string[] = ['keyword', 'inline', 'itemKeyword', 'groupBy', 'value', ...BLOCK_SIDES];`».
The record writes a feature's entry verbatim (`syntaxRecord.ts:74` «`...(record.features !== undefined ? { features: record.features } : {}),`»),
so a new optional key, absent from every existing record, changes no byte of one.

**F3 (read + measured).** The metamodel side reads one or more with a separator: `ebnfInverse.ts:190`
«`` `f+=X {f+=X}`, or with a separator `f+=X {"s" f+=X}`, the same feature and the same value; else undefined. ``».
Measured: T gives `Compound{stmts:1..?}`, `Repeat{stmts:1..? cond:1..?}`, `If{... else:?..?}`. The miss is the record:
T reports `roundtrip@6:37 no record of the catalog styles prints this text; the forward text has \`stmts\` here instead (A1)`,
its nearest forward print `Compound ::= "begin" Stmt_ {Stmt_} ";" "end"` (the `;` taken as a block-close token).

**F4 (measured).** T0 (`"begin" [stmts+=Stmt_ {";" stmts+=Stmt_}] "end"`) reads `Compound{stmts:?..?}` and misses at 6:24
(`"stmts"` instead). Zero or more with a separator needs the same record field as F3, plus its own print form.

**F5 (measured + read). A second gap, independent of the separator.** N (no separator at all) still misses, at 9:58,
the end of `Repeat`: the nearest print is `Repeat ::= "repeat" {Stmt_} "until" cond=Expr_ "." ;`. In P0 `Repeat` is a
block class closed by `";"` (record `"Repeat":{"keyword":"","blockOpen":["repeat"],"blockClose":[";"]}`); with nothing
after `cond` no record exists: an empty close is refused, `concreteGrammar.ts:525`
«`else if (!ts.length) { refuse(where, `${side} is empty: a block needs a token on each side; not applied`); continue; }`»,
the search never tries it (`ebnfInverse.ts:1432` «`out.push(setC(cls, 'blockOpen', []));`», no `blockClose` twin), and a
one-line class cannot hold a many-valued containment (checkStyle on T: `class Repeat: Repeat has a containment: layout line not applied`).
Measured: N's record with `Repeat {blockOpen:["repeat"], blockClose:[]}` prints `"until" cond=Expr_ "."`: the refusal
falls back to the style's close `"."`. With the separator the list is self-delimiting, so a many containment with a
separator in a one-line class (the next keyword `until` ends it) is the way to express `Repeat`; see Q3.

**F6 (measured).** Under N's record a Pascal text without `;` between statements parses, prints and parses again to the
same model (`reparse errors 0; same model: true`), `else` after a compound (`if b then begin x := 5 end else x := 6`) and
after a simple statement included. The print puts `begin` and `end` of a compound on their own lines, one statement a
line. (Only the `repeat` of F5 needed the record edit for the text to read.)

**F7 (measured). Dangling else.** `if b then if x = 1 then x := 7 else x := 8` reads the `else` into the inner `if`
(`t24 then="t26" else=undefined | t26 then="t30" else="t32"`): the opt is greedy, `parser.ts:1402`
«`if (can(n.item) && lineOk()) within('item', { feature: n.feat }, () => run(n.item, o));`». The LL(1) check reports it as
an error: `If.else: not LL(1): "else" can both start the optional part and follow it` (`styleCheck.ts:475`). That check
runs in `checkStyle`, not in the import: the import's `issues` of T hold the roundtrip miss only, and P0, accepted with
no issue, already carries checkStyle errors (`Stmt_: the keyword "" starts 4 classes`, `"if" can start two alternatives`,
`"true" can start TrueLit and VarRef`). Consequence for the printer: a model whose outer `if` has an `else` and whose
`then` is an `if` without one prints a text that reads back with the `else` moved inward. Pascal has the same property;
only a `begin ... end` around the inner `if` (another model) avoids it.

**F8 (read). Keywords against names.** The choice takes the first alternative that can start:
`parser.ts:911` «`const a = alts.find(can);`» and `parser.ts:1416` «`const a = n.alts.find(can);`», with
`parser.ts:678` «`const canAt = (n: GrammarNode, t: Token): boolean => [...first(n).set].some(m => hit(t, m) && !(m === 'ID' && isReserved(t)));`»
and the reserved set `parser.ts:676` «`const reserved = new Set([...g.style.reservedNames, ...expressionWords(g), ...(g.headWords ?? [])]);`».
Class keywords (`if`, `while`, `for`) are not reserved, so `Assign` (FIRST `ID`) listed before `If` takes `if`. Block words
and inline feature keywords are reserved (`concreteGrammar.ts:542` «`// D2: the words of the blocks built with tokens of their own, reserved in the grammar's style.`»,
`:544` «`// R-HWF-8: the word keywords of inline containments in a block class, reserved as the block words are.`»),
which is why `until` and `end` never read as names. The LL(1) check sees the overlap (`styleCheck.ts:407`, `ID` against
an unreserved `ID:x`) and reports `"if" can start two alternatives` on P0, T and N alike.
Measured: N and NA parse the test text to the same 57 objects and the same errors, because that text starts no statement
with a variable named as a keyword; the Assign-first failure needs such a token at a choice, as the chat measured.

**F9 (measured). Cost.** `inverseEbnf`, two runs each, load average 52 to 91 on this machine during the probe:
P0 12.2 and 10.8 s; T 11.9 and 6.4 s (a failed search); T0 5.5 and 5.5 s; N 4.2 and 3.2 s; N1 3.0 and 3.2 s; NA 4.1 and
3.8 s. A first run under heavier load gave P0 11.7, 10.3, 11.1 s and N 11.9 to 18.7 s: the numbers are load-bound; the
chat's 2 to 4 s matches N here. A failed search runs to 80 steps (`ebnfInverse.ts:1450`), the costliest path; T fails today.

## Answers

**Q1, where the separator lives.** In the feature's annotation, `features["Compound.stmts"].separator: string`, one token,
next to `blockOpen`/`blockClose` (D10's own tokens), not in `style.list`: a containment's separator is the language's
(`;` between statements, `,` between parameters may coexist), and `style.list.separator` brings brackets with it (F1).
Absent means today's grammar, node for node, so every existing record keeps its bytes and its print (F2). Catalog styles:
style-independent; under indentation the separator still prints at the end of the line; under a style with a
terminator, an item with a separator prints no `closed` terminator (`concreteGrammar.ts:736-737`), as the terminator and
the separator would otherwise stack. A separator equal to a block token of the style is refused like the block sides
(`concreteGrammar.ts:526-527`). In the grammar node: an optional `separator?: string` on `star` (exported union member,
optional property only, rule 11).
Recommended: `FeatureAnnotation.separator`, a single token, legal on a many-valued containment only, refused elsewhere.

**Q2, the forms.** One or more `f+=X {"s" f+=X}` (bound 1..*, R-TXT-118), zero or more `[f+=X {"s" f+=X}]`; the list as
the last part before a closing token (`"end"`, `"until"`) is the normal case and needs nothing more. `; end` as Pascal's
empty statement: not accepted. After a separator the parser expects an object; `end` is a reserved block word (F8), so
the error is ordinary and on its place (`expected ...; found name "end"`), with a quick fix removing the `;`. Accepting it
would cost little in the parser but adds a text the printer never prints and a second reading for the check.
Recommended: not accepted, an ordinary syntax error at the token after the `;`, as the prompt proposes.

**Q3, parser and printer.** Parser, `star` with a separator: read an item; then while the token is the separator, take
it and read an item (required). LL(1): the separator must not start an item and must not be in the FOLLOW of the list,
checked in `ll1Conflicts` as the `list` case is (`styleCheck.ts:515`); the loop decides on one token, the separator.
Recovery: a missing separator where the next token can start an item on a new line gives one error at that token
(`expected ";"`, an insertion fix) and the loop goes on reading items; a doubled one gives one error at the second and
skips it. Printer: one object a line, the separator glued to the end of the line before the `nl` of each item but the
last (printer.ts already glues `style.list.separator` and terminators, `printer.ts:379`). F5 adds: a many-valued
containment with a separator is allowed in a one-line class (`Repeat`: `"repeat" stmts+=Stmt_ {";" stmts+=Stmt_} "until" cond=Expr_`),
printed on the line, each object after the previous one's separator, a block object breaking lines as it does today;
and the inverse search learns the edit `separator` on the feature near the departure.
Recommended: the separated `star` in `run` and the printer, the one-line-class extension for `Repeat`, the LL(1) case,
and the `separator` edit in `recognizeIn`, in one lane.

**Q4, dangling else.** The parser already gives the `else` to the nearest `if` (F7); the LL(1) check calls it an error,
but only in checkStyle, which P0 already fails; the import does not run it. The printer cannot write an outer `else`
over an inner `if` without one.
Recommended: keep the greedy reading (Pascal's); in checkStyle demote this one conflict (an optional part of a rule whose
FOLLOW gets the token only through its own last part) to a notice naming the nearest-`if` rule; document the printer
loss in the decision row, with no printer change in this lane.

**Q5, keywords against names.** Small in code: at the two choice sites (F8) prefer the alternative whose FIRST holds the
exact word `ID:x` over one that holds `ID`, and make the LL(1) `overlap` agree; three lines and their tests. Its effect
on existing texts: a name equal to a class keyword standing where a choice starts an object now reads as that class.
Today such a text reads as a name only when the ID alternative comes first, and the printer prints such a name bare
(it is not reserved), so a model with a variable `for` at a statement start reprints to a text that reads otherwise
whichever way the rule is. The corpus count of such names was not measured. The acceptance of this lane does not need it:
the target grammar lists `Assign` last.
Recommended: a lane of its own after this one, with the corpus measured first; this lane keeps `Assign` last.

**Q6, cost.** Before: F9 (N 3.2 to 4.2 s, T 6.4 to 11.9 s failing, under load 50 to 90). After: the separator adds, per
feature near the departure, one edit per quoted literal after it (at most 3, or 6 when wide, `ebnfInverse.ts:1394`), a
few forward prints per step against the 30-odd already tried; and T stops failing, which removes the 80-step path.
Estimate: T close to N, 3 to 5 s at this load, not above P0.
Recommended: measure T before and after in Phase 2 in one process, same load, and record both.

## Dependencies and risks

- `GrammarNode` is exported: adding `separator?` to `star` is an optional property (rule 11). Consumers that walk
  `star` (FIRST, LL(1), EBNF print, printer, parser, `itemsOf`, `breaksAfter`) must each learn it; one forgotten gives a
  text that prints without the separator and parses with it.
- R-TXT-118/119: the inverse already has the bracketed and the new print; the separator prints in both identically.
- The record search is a hill climb: a new edit can change which record wins on an existing grammar only if it scores
  better before the old match is found. Acceptance 3 (byte-equal records over every grammar of the tests) guards it.
- The block parser reads its items with order tolerance (`parser.ts:1320-1350`); a separated star inside a block must
  keep the separator decision local to the star.
- Known reds named by the prompt (requiredRepeats, load timeouts) stay to be told apart from regressions.

## Phase 2 file list (9, one slice)

1. `frontend/src/codegen/textual/annotations.ts` — `FeatureAnnotation.separator`, FEATURE_KEYS, resolution and refusals.
2. `frontend/src/codegen/textual/concreteGrammar.ts` — `star.separator`; the containment content; a separated many
   containment in a one-line class; the EBNF print of both forms; refusals.
3. `frontend/src/codegen/textual/parser.ts` — the separated star, FIRST unchanged, recovery.
4. `frontend/src/codegen/textual/printer.ts` — the separator between objects, glued at the end of the line.
5. `frontend/src/codegen/textual/styleCheck.ts` — the LL(1) case of the separator; the dangling-else notice (Q4).
6. `frontend/src/codegen/textual/ebnfInverse.ts` — the zero-or-more reading with a separator, the `separator` edit.
7. `frontend/src/codegen/textual/__tests__/containedSeparator.test.ts` — new: grammar, Pascal text, errors, mutations.
8. `docs/decisions.md` — the provisional rows from R-TXT-128.
9. `docs/log-inbox/codegen.md` and the prompt's Status — the closing docs commit.

`syntaxForm.ts` (a form field for the new key) is out: the record carries it, the form can follow.

## Open questions

1. Separator on the feature (Q1) rather than a style key: GO?
2. Repeat as a one-line class holding a separated containment (F5, Q3) rather than an empty block close: GO?
3. Dangling else: a checkStyle notice and a documented printer loss, no printer change (Q4): GO?
4. Keywords against names (Q5) as a separate lane after this one: GO?

```findings
{"id":"P-2026-12-16-1708#F1","hypothesis":"A containment cannot carry a separator; only lists of values and references can","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/concreteGrammar.ts","blob":"074783b07425fd0bc17e17965269cebc3d8cac76","lines":"750-762"}],"depends_on":[{"path":"frontend/src/codegen/textual/concreteGrammar.ts","blob":"074783b07425fd0bc17e17965269cebc3d8cac76"},{"path":"frontend/src/codegen/textual/parser.ts","blob":"ea62f69dc8ed877674aab1bce498f6ab6962ac70"}],"quote":"?? (v.many ? [{ t: 'star', feat: f.name, item: { t: 'seq', items: [...closed, { t: 'nl' }] } }] : [...closed, { t: 'nl' }]);"}
{"id":"P-2026-12-16-1708#F2","hypothesis":"A feature annotation has no separator key and the record writes features verbatim","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/annotations.ts","blob":"84a86e9a154795f1f35d438f164f90c20919a36f","lines":"195"}],"depends_on":[{"path":"frontend/src/codegen/textual/annotations.ts","blob":"84a86e9a154795f1f35d438f164f90c20919a36f"},{"path":"frontend/src/codegen/textual/syntaxRecord.ts","blob":"601c9e66fca6c82eb71d4dff93658bf3dc7f9266"}],"quote":"const FEATURE_KEYS: readonly string[] = ['keyword', 'inline', 'itemKeyword', 'groupBy', 'value', ...BLOCK_SIDES];"}
{"id":"P-2026-12-16-1708#F3","hypothesis":"The import reads f+=X {\"s\" f+=X} as one feature 1..* but finds no record for it","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/codegen/textual/ebnfInverse.ts","blob":"0030f3f1fbd67db9c20c0f96e03a47552d6a3e97","lines":"189-200"}],"depends_on":[{"path":"frontend/src/codegen/textual/ebnfInverse.ts","blob":"0030f3f1fbd67db9c20c0f96e03a47552d6a3e97"},{"path":"frontend/src/codegen/textual/concreteGrammar.ts","blob":"074783b07425fd0bc17e17965269cebc3d8cac76"}],"quote":"`f+=X {f+=X}`, or with a separator `f+=X {\"s\" f+=X}`, the same feature and the same value; else undefined."}
{"id":"P-2026-12-16-1708#F5","hypothesis":"The separator is the only thing missing for the target grammar","outcome":"falsified","kind":"measured","rests_on":[{"path":"frontend/src/codegen/textual/concreteGrammar.ts","blob":"074783b07425fd0bc17e17965269cebc3d8cac76","lines":"525"}],"depends_on":[{"path":"frontend/src/codegen/textual/concreteGrammar.ts","blob":"074783b07425fd0bc17e17965269cebc3d8cac76"},{"path":"frontend/src/codegen/textual/ebnfInverse.ts","blob":"0030f3f1fbd67db9c20c0f96e03a47552d6a3e97"}],"quote":"else if (!ts.length) { refuse(where, `${side} is empty: a block needs a token on each side; not applied`); continue; }"}
{"id":"P-2026-12-16-1708#F7","hypothesis":"The parser gives a dangling else to the nearest if","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/codegen/textual/parser.ts","blob":"ea62f69dc8ed877674aab1bce498f6ab6962ac70","lines":"1402"}],"depends_on":[{"path":"frontend/src/codegen/textual/parser.ts","blob":"ea62f69dc8ed877674aab1bce498f6ab6962ac70"},{"path":"frontend/src/codegen/textual/styleCheck.ts","blob":"6ad75ca1a522594432867a14df7aa2812e04f82b"}],"quote":"if (can(n.item) && lineOk()) within('item', { feature: n.feat }, () => run(n.item, o));"}
{"id":"P-2026-12-16-1708#F8","hypothesis":"A keyword wins over a name at a choice whatever the order","outcome":"falsified","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/parser.ts","blob":"ea62f69dc8ed877674aab1bce498f6ab6962ac70","lines":"676-678"}],"depends_on":[{"path":"frontend/src/codegen/textual/parser.ts","blob":"ea62f69dc8ed877674aab1bce498f6ab6962ac70"},{"path":"frontend/src/codegen/textual/styleCheck.ts","blob":"6ad75ca1a522594432867a14df7aa2812e04f82b"}],"quote":"const canAt = (n: GrammarNode, t: Token): boolean => [...first(n).set].some(m => hit(t, m) && !(m === 'ID' && isReserved(t)));"}
```
