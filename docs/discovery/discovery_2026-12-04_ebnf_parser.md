# Discovery: EBNF import lane c1, a parser for the printed dialect

**Prompt-ID**: P-2026-12-04-0125, `docs/prompts/claude_2026-12-04_0125_prompt_ebnf_parser.md`.
**Session**: db3ce5c8-3f46-4ca9-8f00-1c0b3b9c53d1. **Tree**: `/Users/alfonso/jjodel-w-ebnfparse`, branch `ebnf-parser`, HEAD `e03ae06fa`.
**Executor model**: Opus 5.5 (`claude-opus-5-5`).
**Nature**: a set of hypotheses with evidence, not a reference. Whoever uses it downstream rereads the real files.
**Phase**: short report before the implementation; the prompt (COME) asks to implement without stopping, so no hard stop follows it.

## Objective

Fix the printed shapes the parser of `frontend/src/codegen/textual/ebnfParse.ts` must read, measured by printing the fixtures on this HEAD, and the AST it returns.

## Hypotheses under test

1. Every printed shape is readable by a recursive-descent parser over the tokens alone, with no change to the forward printer. **Holds** (measured, below), with the ambiguity of R1 that no parser can resolve in every case (Risks).
2. The `GrammarNode` shapes are recoverable from the text one to one. **Partly**: `kw` and `p` print alike, `lit` (enumeration reference) and `rule` print alike, `block` prints as a plain sequence of literals, `expr` as an alternative; only `list` has a shape of its own (`concreteGrammar.ts:891`). The AST keeps what the text says and leaves the rest to lane c, as the discovery of lane b recommended (Q1).
3. Parentheses can be derived from the tree. **Falsified**: a sequence inside a sequence prints without them (`concreteGrammar.ts:868` `// A sequence inside a sequence needs no parentheses`), so the AST keeps an explicit `group` node.
4. `?=` is printed. **Falsified** (measured): 0 occurrences of `?=` in the 15 printed fixtures, against 30 of `+=` in the same file (positive control, same `grep -c`).

## Files read

- `frontend/src/codegen/textual/concreteGrammar.ts` lines 17 to 141 and 814 to 965 (types, the EBNF printer).
- `frontend/src/codegen/textual/__tests__/textual.test.ts` lines 1 to 210 (§A.2 fixture, bounds fixture).
- `frontend/src/codegen/textual/__tests__/annotations.test.ts` lines 1 to 145 and 290 to 341 (Core and Arbiter fixtures, name patterns).
- `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` §1 to §3; `docs/discovery/discovery_2026-12-04_ebnf_import.md` Q1 and Risks; `docs/discovery/harness/probe_2026-12-04_ebnf_import.test.ts` lines 309 to 420.

## Measured: the printed shapes

A throwaway probe (`__tests__/_tmp_ebnfShapes.test.ts`, not committed) printed FIXTURE (C-like, Indentation, Pascal), GARAGE, BOX, CASES, INNER, DIAMOND, NON_DIAMOND, BOOL_CLIKE, BOOL_PASCAL, ARITH, PORT, PORT_PASCAL into `.agent-logs/ebnf_shapes.txt` (132 lines). Shapes found, each with the printer line that makes it:

- Rule `Name ::= body ;`, name padded to the longest (`concreteGrammar.ts:946` `` const head = `${r.name.padEnd(width)} ::= `; ``), terminator ` ;`.
- Expression rule on several lines (`concreteGrammar.ts:949` `` joined(exprAlternatives(r.body), `\n${' '.repeat(width + 3)}| `) ``): 9 lines for BOOL_CLIKE, 12 for ARITH, 4 for PORT.
- Top-level alternatives without parentheses: `Item_  ::= Car | Wheel ;`, `Ref ::= name=NAME | "{" "}" ;` (a sequence as one alternative, no group).
- `[x]`, `{x}`, `(x)` with no inner spaces (`concreteGrammar.ts:876`, `:878`, `:834`).
- Assignment glued to its item: `` [`${n.feat}${n.op}`, ...nodeText(n.item, false, ctx, quiet)] `` (`:887`); items seen: terminal, `REF`, rule name.
- List: `("[" [tags+=STRING {"," tags+=STRING}] "]")`, item printed twice, comment once after the group (`:891` to `:894`); Pascal prints `("(" ... ")")`.
- Comments: after an assignment `main=REF (* Part *)`, `(* Part 1 *)`, `(* 1..* *)` (`:859`); after a list group `(* Part 0..3 *)`; after `]` the else-name `(* else name = {kind}(_{requester})? *)` (`:876`); at the end of an expression alternative `(* Imp, binary, right, precedence 1 *)`, `(* Or, n-ary, precedence 2 *)`, `(* Not, prefix, precedence 4 *)`, `(* Or, call form *)` (`:920`, `:925`).
- Literals unescaped (`:956` `` text += `"${c.lit}"`; ``), including `"⇥"`, `"⇤"`, `"->"`, `"|"`, `"("`, `":="`. No empty literal `""` in the 15 fixtures (`grep -c '""'` 0, control `grep -c '"'` 74).

## The AST

`EbnfNode`, every node with `span` (offsets into the text) and optional `comments`:

- `seq` (items), `alt` (alts), `opt`, `star`, `group` (an explicit `( x )` that is not a list);
- `quoted` (text; a `kw` or `p`), `tok` (one of `NAME INT FLOAT BOOL STRING`), `xref` (`REF`), `rule` (a name: an object, choice or enumeration rule, resolved by lane c);
- `assign` (feat, op `=` or `+=`, item); `list` (open, separator, close, item) for a parenthesised group of the list shape whose two items print alike.

`EbnfRule`: name, name span, body, `multiline`, span. A comment attaches to the node it follows; an operator or call-form comment that closes an alternative attaches to that alternative's sequence. Attachments: `feature` (type, bounds), `operator` (class, fixity, assoc, precedence), `call` (class), `elseName` (pattern source), `text` (anything else, ignored).

Issues are values `{ line, column, message, code }`. Refused: a duplicate rule name (R-TXT-64, at the second name), a literal that cannot be delimited (no closing quote on its line, empty, or a quote or word character right after the closing quote), a stray `*)` (a comment payload holding `*)`, R-TXT-65), `?=`, a rule named like a terminal or `REF` (its references would read as the terminal), any other character or token out of place.

## Risks

- R1 stands in part: a literal `a" "b` prints `"a" "b"`, which reads as two literals; no parser over this text can tell them apart. The forward guard of R-TXT-64's ticket is the only full fix.
- A list printed at the top of a rule body would print without parentheses (`paren(s, top)`, `:894`); not seen in the fixtures and not recognised as `list` by the parser: it stays a sequence for lane c.

## Questions

None blocking. 1. Should the forward guard (R-TXT-64 ticket) also escape `"` in literals, closing R1 entirely? Recommended: yes, in that ticket.
