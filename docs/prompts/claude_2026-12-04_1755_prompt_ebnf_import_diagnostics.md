# EBNF import diagnostics: layout-insensitive A1 and hints for postfix operators

Prompt-ID: P-2026-12-04-1755
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-05 · lane discovery then full · 2d6dc7b1a, 361cd5300 · merged by P-2026-12-05-0245 (c99ec4b06)
Lane: discovery then full (hard stop after Phase 1)
Request: Alfonso, written 2026-12-04, launch approved 2026-12-05 01:10 («si»)
Front: codegen

## Title
EBNF import: layout-insensitive round-trip check (A1) and hints for postfix repetition operators

## Context
The "Import from EBNF" modal (EBNF to metamodel, version 3.3) accepts only the EBNF dialect that Jjodel emits in the forward direction (metamodel to EBNF). The agreed acceptance criterion is that the import produces a metamodel plus a textual-syntax record such that regenerating the grammar yields the same text; warning A1 reports when no catalog style reproduces the input.

A manual test with a hand-written grammar for a small imperative language ("Tiny", fixture below) showed two problems:

1. Postfix `*` is rejected with a bare `unexpected character '*'` (1:38 and 6:22). The rejection is correct (the dialect uses `{ X }` for repetition), but the message gives no hint, and users coming from Xtext or ANTLR will hit it every time.
2. Warning A1 fires at 1:1 for the whole text. The only differences from the forward output in that input are layout: alignment spaces before `::=` and `RangeType::=` without a space. A character-level comparison makes A1 fire on almost every hand-written grammar, so it stops carrying information.

## WHAT
Phase 1 (read-only discovery, then HARD STOP):
- Locate the EBNF import parser, the A1 round-trip check, and the forward generator (metamodel to EBNF).
- Determine exactly how A1 compares the input with the regenerated text (characters, lines, tokens, normalised text?).
- Determine the repetition, option and grouping syntax the dialect accepts, and list every postfix operator a user might try (`*`, `+`, `?`) and what the lexer does today with each.
- Determine, without changing anything, whether the current parser accepts: (a) a typed reference notation for REF features (the forward-generator prerequisite of the EBNF-import spec: REF type rendered in the EBNF text); (b) any token or notation the forward generator emits for an attribute of type Expression. For each, report the exact notation if supported, or "not supported" with the file and function where it would go. Run the import parser on the corrected Tiny fixture (version B below) and record every issue it reports, verbatim, with line:col.
- Save the discovery report to `docs/discovery/discovery_2026-12-04_ebnf_import_diagnostics.md` (create `docs/discovery/` if missing). Minimum content: goal, files read with full paths, findings, dependencies and risks, open questions for Alfonso. The hard stop is not complete until this file is written.
- STOP. Do not proceed to Phase 2 without an explicit GO tagged [P-2026-12-04-1755].

Phase 2 (only after GO):
- A1: compare input and regenerated text on the token sequence, ignoring whitespace and layout (comments: follow whatever the discovery shows the forward generator emits; if comments carry structure, as with the inheritance comments of R-TXT-68, they must still count). When the sequences differ, anchor the warning at the first divergent token of the input (line:col) and say what the forward text has there instead.
- Postfix operators: when the lexer meets `*`, `+` or `?` after a symbol, keep the error but add a hint naming the dialect form (`{ X }` for `X*`, `X { X }` for `X+`, `[ X ]` for `X?`). Error severity unchanged: the dialect stays strict.
- Do NOT implement typed REF or Expression support in this lane, even if missing: those belong to the prerequisite lane of the EBNF-import spec. Report only.

## WHERE
To be confirmed by the discovery. Expected: the EBNF import parser module, the A1 check, and the import modal only if the message rendering needs it. List every file before editing if more than 3.

## HOW
- Two-phase as above. Minimal diffs, no opportunistic refactoring, no renaming of existing identifiers or CSS classes. Grep globally before introducing any new identifier.
- Add tests for: (1) Tiny version A produces the three postfix hints at 1:38 and 6:22; (2) a grammar that differs from the forward output only in layout produces no A1; (3) a grammar with one alternative reordered produces A1 anchored at the reordered token.
- `npm run build` and the relevant test suite must pass.
- Commit with `git add <specific files>` only, never `git add .`. Conventional commit message in English, one line. Do not push.
- Write the log entry in `docs/log-inbox/codegen.md` at the end of the task (P9; the active log is not touched by a lane).

## Coordination
This lane touches the same code as the EBNF-import lane started on 2026-12-04 in /lane auto. Launch it only after that lane is closed and committed, or tell Alfonso if the discovery finds uncommitted work on those files.

## Fixtures
Version A (as typed by Alfonso, must fail with hints):

```ebnf
Program  ::= "program" ID "{" VarDecl* Block "}" ;
VarDecl  ::= "var" ID ":" Type [ "=" INT ] ";" ;
Type     ::= BoolType | RangeType ;
BoolType ::= "bool" ;
RangeType::= "range" INT ".." INT ;
Block    ::= "{" Stmt* "}" ;
Stmt     ::= Assign | If | While ;
Assign   ::= REF(VarDecl) ":=" EXPR ";" ;
If       ::= "if" "(" EXPR ")" Block [ "else" Block ] ;
While    ::= "while" "(" EXPR ")" Block ;
```

Version B (repetition corrected; use it in the discovery to see what the parser says about `REF(...)` and `EXPR`):

```ebnf
Program  ::= "program" ID "{" { VarDecl } Block "}" ;
VarDecl  ::= "var" ID ":" Type [ "=" INT ] ";" ;
Type     ::= BoolType | RangeType ;
BoolType ::= "bool" ;
RangeType::= "range" INT ".." INT ;
Block    ::= "{" { Stmt } "}" ;
Stmt     ::= Assign | If | While ;
Assign   ::= REF(VarDecl) ":=" EXPR ";" ;
If       ::= "if" "(" EXPR ")" Block [ "else" Block ] ;
While    ::= "while" "(" EXPR ")" Block ;
```

## REFERENCES
- EBNF-import spec draft (2026-12-04) and its two forward-generator prerequisites (REF type and multiplicity in the EBNF text).
- R-TXT-68 (inheritance rendered as comments in the generated EBNF).
- CLAUDE.md (normative), docs/claude-code-log.md.
