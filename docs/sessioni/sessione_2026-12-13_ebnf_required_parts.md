# Chat C-2026-12-12-1200, night of 2026-12-13: required parts of the EBNF dialect without brackets (00:45 to 07:30)

Session https://claude.ai/code/session_01DQt9R4X9sXU87UQx9RLX7M. Front `codegen` (textual layer). `/lane auto` while Alfonso slept. Earlier sections of the same chat: `docs/sessioni/sessione_2026-12-12_jjsem_fragment_form_2.md`.

## Request

Alfonso read the EBNF of Tiny in the app and found it complicated and not standard. His words, in order: «trovo che l'eBNF e un po' complicata e soprattutto poco standard»; «per me 1 statement e Stmt, almeno uno e Stmt {Stmt} e cosi via»; «ma allora perche non si tolgono le quadre ?»; «prepara la discovery e poi procedi all'implementazione con /lane auto, portala a termine .. io vado a dormire»; at 01:08 «fai anche i push, ti autorizzo».

## State at the end

- Trunk and origin carry the discovery and slices 1, 2 and 3 (slice 3 merge `a72777686`; every merge compared with the whole suite: no new red, only load timeouts that pass alone). Slice 4 (optional: `tiny4.ebnf` to the new form, spec prose) was not run.
- The dialect now writes multiplicity by the form, as in standard EBNF: exactly one `f=X`; zero or one `[f=X]`; zero or more `{f+=X}`; one or more `f+=X {f+=X}` (with a separator `f+=X {kw f+=X}`, with a terminator `S {S}`). A bounds comment stays only where the form cannot say the bounds (other bounds such as 2..5, expression operands).
- Every stored text in the old bracketed form keeps the syntax record it had, byte for byte (measured on the corpus of 332 texts). No migration; a stored text changes only when the user applies an edit.
- `tiny3.ebnf` is in the new form. `tiny.ebnf`, `tiny2.ebnf`, `expr.ebnf`, `tiny4.ebnf` stay in the old form, as proof that old texts read.
- Rows: R-TXT-118 (the principle, ratified by Alfonso 2026-12-13 01:00 with his words), R-TXT-119 (the mechanisms, provisional, decided by the chat on his delegation; one line per slice).

## Lanes

| Lane | Prompt | Branch | Merge | Notes |
|---|---|---|---|---|
| Discovery | P-2026-12-13-0106 | ebnf-required-parts-discovery | carried by slice 1 | 393 lines; risks R1 (syntax record drift), R2 (two records printing the same grammar) |
| Bull's eye on done | P-2026-12-13-0015 | jjsem-done-bullseye | 7295d9591 (P-2026-12-13-0131) | rows R-OPS-42 (ratified), R-OPS-43 (provisional); crops looked at |
| Slice 1, exactly one | P-2026-12-13-0150 | ebnf-required-parts-1 | 62d81d660 (P-2026-12-13-0352) | two stops on questions, two context ceilings |
| Slice 1 tests | P-2026-12-13-0415 | ebnf-required-parts-1-tests | 2c96de63f (P-2026-12-13-0442) | two tests pinned to the old print, missed by slice 1 |
| Slice 2, the import reads one or more | P-2026-12-13-0458 | ebnf-required-parts-2 | 830a19424 (P-2026-12-13-0549) | mixed old and new texts get the exact record |
| Slice 3, the printer prints one or more | P-2026-12-13-0608 | ebnf-required-parts-3 | a72777686 (P-2026-12-13-0707) | one context ceiling; old form 70/70 records byte-equal |

Pushes of the night: `a5e799633..7295d9591` (bull's eye), `7aa8862de..2c96de63f` (slice 1 and its tests), `397d79541..a72777686` (slice 3), and the one that carries this checkpoint. Slice 2 reached origin with a push of the other chat. The other chat working on the trunk tonight (C-2026-12-13-0108) pushed too, and its push of about 04:40 carried the slice 1 merge before the test fix: two tests of `src/codegen/textual` were red on origin for about 20 minutes. The product behaved as intended; only the two tests pinned the old print.

## Decisions taken by the chat on Alfonso's delegation (provisional, his veto)

- Old stored texts are recognised by `legacyRequiredParts` (which rewrites nothing) and matched against the bracketed print first, so they keep their record by construction. The length-preserving rewrite of slice 1 is kept exported and unused.
- Tie-break for texts in the new form: a literal between two required parts closes the part before it (`blockClose`), so a model with an unset part prints as before (`while do {`, not `while ) do {`). The keyword tie-break was measured worse and dropped.
- Byte-equality of the record is required only for the old bracketed form. Texts printed between slices 1 and 3 may get a different record that prints the same grammar (risk R2, 6 seeds and one hand language).
- A text mixing old and new rules runs the new search once more; not when the import has already reported an issue on it (otherwise two tests time out).
- Inside an optional part, `["k" f+=X {f+=X}]` reads 0..*.
- A part holding a repetition of lower bound 1 or more is required for the parser of a model text (a model missing it reads back with the error of R-TXT-97).
- A record asking for `layout: 'line'` on a class, which the grammar used to refuse, is now honoured where the part after the optional name holds a 1..* repetition (seeds 43 and 58). No stored text changes its record.
- The discovery's four answers: required repetitions in slice 3; other bounds keep their comment; `tiny`, `tiny2`, `expr` stay in the old form; a stored text is not rewritten when its tab opens.

## Open, for Alfonso

1. Veto or ratify R-TXT-119 and the decisions above (and R-OPS-43, the Model view bull's eye).
2. A required part whose item can be empty (only the repetition, with an inline or item-keyword containment) can still be empty for the LL(1) check: a model missing it at the end of a block reads back without an error. No fixture hits it. Slice 4 could look at it.
3. Slice 4 (optional): `tiny4.ebnf` to the new form, the table of spec section 6.3.
4. Residue of slice 1: the new forms of `tiny` and `tiny2` print the same line, so under the new record an orphaned root or an object printed in generic form shows its class word in lower case.
5. Adjacent, not done: print `(* extends S *)` only when no choice rule says it; a form for references closer to the standard than `f=REF (* T *)` (discovery section 10).
6. Your project tiny3 still holds the old text; it reads exactly as before. It changes to the new form only if you print the EBNF again or apply an edit.
7. In the crop of the end of a run (bull's eye), the arcs of the card `Program` showed no arrowheads, while the idle crop has them: to look at in the app.
8. The night's conversation also covered: Kratos2/K2, nuXmv alternatives (Z3 in WebAssembly, MoXI, VMT), OCRA, Kind 2, SymbiYosys (ISC license), GEMOC, an Arduino-like language with verification, which board to buy. Nothing was decided.

## Lessons

- A prompt that lists the test files to run lets a lane miss tests it was not told about. Since the slice 1 fix, every prompt of this front sweeps the whole `src/codegen/textual` test folders file by file.
- A merge lane is the first whole-suite run: it found two real reds that a scoped lane could not see.
- Two chats merging and pushing the same trunk in the same night: check `lane-run status --all` before each merge, fetch and compare both ways before each push, and expect the other chat's push to carry your unverified merge.
- Three context ceilings tonight, each recovered with `handoff` and `resume --fresh`; the answer to a lane's question can be written into the handoff under `## Decisions taken` before sealing, and the fresh session reads it.
- The mutation that survives is the useful one: slice 3 tightened a test after the 2..* mutant passed its first assertion.
- The machine load came from outside the lanes most of the night (system VM, the Claude desktop renderer at 300 percent, an iOS simulator): wait for it, do not launch through it.

## Tiny3 as it reads now

```
Program   ::= "program" name=NAME "{" {vars+=Decl} {body+=Stmt_} "}" ;
Decl      ::= "var" name=NAME ":" type=Type_ ["=" init=Expr_] ;
RangeType ::= lo=INT ".." hi=INT ; (* extends Type *)
While     ::= "while" "(" cond=Expr_ ")" "do" body=Stmt_ ; (* extends Stmt *)
If        ::= "if" "(" cond=Expr_ ")" "then" then=Stmt_ "else" else=Stmt_ ; (* extends Stmt *)
Assign    ::= "set" target=REF (* Decl *) ":=" value=Expr_ ; (* extends Stmt *)
Block     ::= "{" {stmts+=Stmt_} "}" ; (* extends Stmt *)
```
