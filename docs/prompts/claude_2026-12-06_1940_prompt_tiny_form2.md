# Tiny form 2: grammar as primary artifact, precedence collapse, JjSem on the derived metamodel, gcd2 running

Prompt-ID: P-2026-12-06-1940
Chat: C-2026-12-05-2352
Front: codegen
Lane: full (two-phase in cascade: Phase 1 discovery, Phase 2 after the chat's GO in the same session)
Status: eseguito 2026-12-06 · lane tiny-form2 · e3d4103fa · verifica visiva passata 2026-12-06 (chat, RC-23)
Depends: none
Request: Alfonso, chat C-2026-12-05-2352, 2026-12-06 19:34 (kept locally in request.md)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-tiny2`, branch `tiny-form2`, cut from `alfonso-frontend-jjtl` at the commit that adds this prompt.
Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here.
Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-06-1940 · session <id>]`; every final message ends with
`Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`):
the chat adopts single recommendations inside the perimeter (RC-21, RC-25). No subagents, no background tasks. One probe
run per tool call. Commit as soon as the gates are green. Probe port 3014. No push, no merge. Time limit 120 minutes
across both phases.

## WHAT

Alfonso decided on 2026-12-06 that Tiny is written in the usual form ("form 2") instead of the brace-wrapped form
generated from its metamodel ("form 1"), and that the grammar is the primary artifact of the language. Read first:
`docs/spec/claude_spec_2026-12-06_primary_artifact_per_language.md` (R-TXT-80..89, §3 is the target grammar, §6 is the
decision for Tiny), `docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md` (R-TXT-72..79, context only),
`docs/ratifiche/claude_2026-12-05_memo_textual_languages_olcore.md` (§6 reference semantics of Tiny, §9 vocabulary).

The program that must run at the end:

```
program gcd2 {
  var a : 0..15 = 12
  var b : 0..15 = 8
  var even : bool
  while (!(a == b))
    do
      if (b < a)
        then { set a := a - b }
        else { set b := b - a }
}
```

Target of the lane, in this order:

1. **R-TXT-83, precedence cascades collapse on import.** In the EBNF to metamodel path, a chain of productions where each
   level has the shape `L ::= N ( op N )*` (or the prefix shape `L ::= op* N`) with literal operators, ending in a primary
   that contains `'(' E ')'`, derives one abstract class for the cascade, one binary class (`op`, `left`, `right`), one
   unary class (`op`, `operand`) and no class for grouping parentheses. Levels and operators go into the syntax record so
   the printer and the parser reconstruct the cascade. A chain that only partly matches is not collapsed. If a
   normalisation report exists, add the entry "precedence reconstructed"; if it does not exist, do not build it here.
2. **R-TXT-80, the `primary` declaration**, additive: `primary: 'metamodel' | 'ebnf'` on the language record, default
   `metamodel`, persisted additively. Set to `ebnf` when a metamodel is created from EBNF text. No UI beyond what is needed
   to see it (a read-only line next to the Textual tab is enough; ask before more).
3. **Whatever the import and the text parser need to accept form 2**, limited to what the Tiny form 2 grammar uses:
   parenthesised conditions as literals, keyword-separated single-statement bodies (`do Stmt`, `then Stmt`, `else Stmt`),
   `Stmt ::= While | If | Assign | Block` as alternatives mapped to subclasses, `Block ::= '{' Stmt* '}'`. Mandatory
   `else`. The existing form 1 grammar and its fixtures must keep working unchanged.
4. **Fixtures** in `frontend/src/model/opsem/__tests__/fixtures/tiny2/`: `tiny2.ebnf` (the grammar of spec §3 plus the
   expression levels, written by hand, not printed), `gcd2.tiny` (the program above), `gcd2_free.tiny` (same without the
   initial values of `a` and `b`), `tiny2.opsem` (JjSem rules on the derived metamodel: a rule for `Block`, bodies as
   `Stmt[1]`, one `eval` for the binary class and one for the unary class, the operator taken from `op`). Extend JjSem
   only if `eval` by operator value is not expressible today; any extension is additive and the form 1 `tiny.opsem`
   must still parse and run unchanged.
5. **Oracle test** `tiny2.oracle.test.ts`: gcd2 terminates with `a = b = 4`; `F (pc = done & a = b)` holds with the
   initial values and fails without them, as for form 1 in `tiny.oracle.test.ts`. State counts may differ from form 1;
   record them in the test and in the log entry.
6. **Probe** on port 3014, the path Alfonso will follow by hand: import `tiny2.ebnf` from the EBNF import dialog, paste
   `tiny2.opsem` in the Semantics mode and save, create a model, paste `gcd2.tiny` in its Text tab, Reset in the simulation
   panel, step to the end. Crops for Alfonso in the lane folder: the derived metamodel on the canvas (expression classes
   collapsed), the Semantics mode with no problems, the run at an intermediate step with the statement lit in the text,
   the terminated run with `a = b = 4`.

## Phase 1 (discovery, read-only)

Map the import path (`ebnfParse.ts`, `ebnfInverse.ts`, `ebnfImport.ts`, `ui/EbnfImportDialog.tsx`), the text parser used
by the Text tab (`parseText` and what it reads from the syntax record), the forward printer, the JjSem module
(`frontend/src/model/opsem/`: parser, checker, `entry`/`next`, `eval`, compiler to `OlProgram`) and the form 1 fixtures.
For each of the six targets: what exists, what is missing, the files to touch, the risks, and whether any file is in the
critical zone (expected: none). Answer explicitly: can JjSem express `eval` by operator value today; does the importer
accept a hand-written grammar outside the printed dialect; where `Block` breaks `entry`/`next`.

Save the report as `docs/discovery/discovery_2026-12-06_tiny_form2.md` (mandatory; the hard stop is not complete until
it is written and committed). Contents: goal, files read with full paths, findings per target, dependencies and risks,
the list of files Phase 2 will touch, questions with one `Recommended:` each. Then stop with `Outcome: hard-stop`.

## Phase 2 (after the chat's GO, same session)

Tests first, red before the code. Then the code, target by target, a commit per target. Files: those listed in the
discovery report and accepted in the GO. Any other file: ask first. No renames of existing identifiers, no refactoring
outside the targets, no edits to the form 1 fixtures.

Gates: typecheck, build, vitest (pre-existing reds NAV2 mock and the dcnToEsm tests are expected and not yours; name any
other red), `check:codegen-lazy`, `check:addonly`, `check:docs`. Log entry in `docs/log-inbox/codegen.md`. Status flip in
this prompt's header. `git add <file>` only. Hard stop before merge with the crops ready.

## REFERENCES

R-TXT-61, 62, 68, 69 (annotations of the dialect), R-TXT-72..89, R-OPS-1..12
(`docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md`), R-SIM-153, R-OL-22,
`frontend/src/model/opsem/__tests__/tiny.oracle.test.ts`.
