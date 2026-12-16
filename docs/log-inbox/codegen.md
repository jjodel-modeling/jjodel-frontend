# log-inbox — lane «codegen»

Entries written by the code generation pilot lane on `codegen-pilot` (P9, parallel lanes). Whoever
closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order** (RC-12) and
empties this file. The active log is not touched by this lane.

---



## 2026-12-04 — feat(codegen): EBNF comments for reference types and bounds (P-2026-12-04-0058)
**Prompt**: `claude_2026-12-04_0058_prompt_ebnf_forward_comments.md`, lane a of the EBNF import (R-TXT-60): print the declared type after every `REF` (R-TXT-61, P1) and the bounds of a feature whose bounds differ from its printed form (R-TXT-62, P2) as `(* *)` comments of the EBNF text; amend the §A.2 fixture; parser, model printer and model texts unchanged.
**Files touched**: 7d76d2be4: `docs/discovery/discovery_2026-12-04_ebnf_forward_comments.md`; 77abfa893: `frontend/src/codegen/textual/metamodel.ts`, `baseGrammar.ts`, `concreteGrammar.ts`, `__tests__/textual.test.ts`, `__tests__/annotations.test.ts`, `__tests__/blockTokens.test.ts`; closure: this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Load 5-9. typecheck exit 0, typecheck:scripts exit 0, build exit 0; vitest codegen/textual 1392 passed, 3 skipped, 36 files; vitest jjtl 982/982, 53 files; check:scripts, check:addonly exit 0. Existing parser and printer suites unchanged and green.
**Out-of-scope changes**: yes. `baseGrammar.ts` not named by the prompt: an optional `nameBounds` on the base object rule, since `name` is filtered out of the features. Eight files in all, listed above (RC-11).
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Bounds come from `TextAttribute`/`TextReference` `lower`/`upper`, which `textInputOf` already reads off the D-layer for the hover; `ElementIds` holds the lower bound only. Without a lookup no bounds print. Expression operands (`exprAlternatives`) carry no bounds comment. Mutation bench: bounds printed whenever declared is killed by one named test. Status flip left to `/status-flip`, not invocable by the model.
**Prompt document name**: 2026-12-04 00:58

**Ticket** (the new §A.2 fixture and the comment forms, per the prompt): the fixture's three changed lines, `Sys ::= ... ["main" main=REF (* Part *)] "}" ;`, `Part ::= ... ["peers" ("[" [peers+=REF {"," peers+=REF}] "]") (* Part *)] "}" ;`, `Link ::= "Link" "{" ["weight" weight=INT] ["from" from=REF (* Part *)] ["to" to=REF (* Link *)] "}" ;`, the other lines as before. Forms: type `from=REF (* Part *)`; list `("[" [peers+=REF {"," peers+=REF}] "]") (* Part 0..3 *)`; bounds `["doc" doc=STRING (* 1 *)]`, `{parts+=Part (* 1..* *)}`; both `["main" main=REF (* Part 1 *)]`; name `[name=NAME (* 1 *)]`.

## 2026-12-04 — merge: ebnf-forward-comments into alfonso-frontend-jjtl (P-2026-12-04-0108)
**Prompt**: `claude_2026-12-04_0108_prompt_merge_ebnf-forward-comments.md`, a direct merge by `lane-run merge --direct`, no session: `ebnf-forward-comments` at `1824ec727` into `alfonso-frontend-jjtl`, merge base `9130f2d85`, 4 commits on the branch side.
**Files touched**: merge `ba1c9ce23`: 9 files from the branch side (`docs/discovery/discovery_2026-12-04_ebnf_forward_comments.md`, `docs/log-inbox/codegen.md`, `docs/prompts/claude_2026-12-04_0058_prompt_ebnf_forward_comments.md`, `frontend/src/codegen/textual/__tests__/annotations.test.ts`, `frontend/src/codegen/textual/__tests__/blockTokens.test.ts`, `frontend/src/codegen/textual/__tests__/textual.test.ts`, `frontend/src/codegen/textual/baseGrammar.ts`, `frontend/src/codegen/textual/concreteGrammar.ts`, and 1 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `ba1c9ce23` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17343 tests in 671 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat, unattended: 8 of 8 gates green (17343 tests), code confined to codegen/textual, only the read-only EBNF text changes; Alfonso in the digest
**Notes**: Rollback tag `pre-ebnf-forward-comments` on `9130f2d85` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-0108/result.json`.
**Prompt document name**: 2026-12-04 01:08

## 2026-12-04 — discovery: EBNF import lane b, parser, inverse mapping, round trip
**Prompt**: P-2026-12-04-0059, read-only discovery for the EBNF to metamodel import (spec 2026-12-04, R-TXT-60..63): dialect parser, inverse of spec 6.3, style recognition, losses with an L3 probe, round-trip tests, build path, Phase 2 plan.
**Files touched**: docs/discovery/discovery_2026-12-04_ebnf_import.md, docs/discovery/harness/probe_2026-12-04_ebnf_import.test.ts (8d63d6b51); docs/log-inbox/codegen.md, docs/prompts/claude_2026-12-04_0059_prompt_ebnf_import_discovery.md (closure)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Context-ceiling continuation of session 804f4dd0. Probe green (4 tests). L3: 9 of 20 fixtures exact, every failure a missing choice rule. Spec 2 "one rule per line" and the f?= row are wrong; 3 rule-name collisions unguarded. Two commits, not one: the flip carries the report sha (P13). Untracked vitest cache docs/discovery/harness/node_modules/ left in place, removal denied. Six questions in the report.
**Prompt document name**: 2026-12-04 00:59

## 2026-12-04 — merge: ebnf-import into alfonso-frontend-jjtl (P-2026-12-04-0119)
**Prompt**: `claude_2026-12-04_0119_prompt_merge_ebnf-import.md`, a direct merge by `lane-run merge --direct`, no session: `ebnf-import` at `ed91f20b1` into `alfonso-frontend-jjtl`, merge base `9130f2d85`, 2 commits on the branch side.
**Files touched**: merge `bfc204eb6`: 4 files from the branch side (`docs/discovery/discovery_2026-12-04_ebnf_import.md`, `docs/discovery/harness/probe_2026-12-04_ebnf_import.test.ts`, `docs/log-inbox/codegen.md`, `docs/prompts/claude_2026-12-04_0059_prompt_ebnf_import_discovery.md`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `bfc204eb6` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17343 tests in 671 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat, unattended: docs-only merge (discovery report, probe, log), all gates green
**Notes**: Rollback tag `pre-ebnf-import` on `274e2bcb9` (RC-31). Union: `docs/log-inbox/codegen.md`. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-0119/result.json`.
**Prompt document name**: 2026-12-04 01:19

## 2026-12-04 — feat(codegen): a parser for the printed EBNF dialect, lane c1 (P-2026-12-04-0125)
**Prompt**: P-2026-12-04-0125, lane c1 of the EBNF import: a recursive-descent parser from the dialect `concreteGrammarEbnfSpans` prints to an AST with spans, fixed-vocabulary comments as attachments, refusals of R-TXT-64 and R-TXT-65 as located issues; tests on the printed fixtures with a print back.
**Files touched**: `docs/discovery/discovery_2026-12-04_ebnf_parser.md` (2ba02675e); `frontend/src/codegen/textual/ebnfParse.ts`, `frontend/src/codegen/textual/__tests__/ebnfParse.test.ts` (8672d4aa8); this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck exit 0, no error TS; typecheck:scripts exit 0; build exit 0; vitest `codegen/textual/` 37 files, 1423 passed, 3 skipped; check:scripts, check:addonly, check:docs exit 0. Load under 3 at every run.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 16 printed grammars parse with no issue and print back byte for byte. The AST keeps an explicit `group` (a seq in a seq prints without parentheses); only `list` is recognized, the rest is lane c's. Also refused: `?=`, a rule named like a terminal or `REF`. Mutation bench of six mutants in the commit message. R1 stays in part: a literal `a" "b` reads as two literals (discovery, Risks). The em dash of the heading is the format's.
**Prompt document name**: 2026-12-04 01:25

## 2026-12-04 — merge: ebnf-parser into alfonso-frontend-jjtl (P-2026-12-04-0147)
**Prompt**: `claude_2026-12-04_0147_prompt_merge_ebnf-parser.md`, a direct merge by `lane-run merge --direct`, no session: `ebnf-parser` at `d6949c629` into `alfonso-frontend-jjtl`, merge base `e03ae06fa`, 4 commits on the branch side.
**Files touched**: merge `70aa49703`: 5 files from the branch side (`docs/discovery/discovery_2026-12-04_ebnf_parser.md`, `docs/log-inbox/codegen.md`, `docs/prompts/claude_2026-12-04_0125_prompt_ebnf_parser.md`, `frontend/src/codegen/textual/__tests__/ebnfParse.test.ts`, `frontend/src/codegen/textual/ebnfParse.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `70aa49703` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17374 tests in 672 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat, unattended: 8 of 8 gates green (17374 tests), new parser module and tests only, no UI surface
**Notes**: Rollback tag `pre-ebnf-parser` on `e03ae06fa` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-0147/result.json`.
**Prompt document name**: 2026-12-04 01:47

## 2026-12-04 — feat(codegen): EBNF comments for inheritance, lane a2 (P-2026-12-04-0905)
**Prompt**: `claude_2026-12-04_0905_prompt_ebnf_extends_comments.md`, lane a2 of the EBNF import (R-TXT-68, P3): an object rule whose class has direct supertypes ends with `(* extends S1, S2 *)` after its `;`; an abstract class with no choice rule in the text gets a comment-only line `(* abstract C extends S : f1 f2 *)`; the dialect parser reads both as attachments; one test per L3 failure kind.
**Files touched**: 9343c306a: `docs/discovery/discovery_2026-12-04_ebnf_extends_comments.md`; 62c78ecf7: `frontend/src/codegen/textual/baseGrammar.ts`, `concreteGrammar.ts`, `ebnfParse.ts`, `__tests__/annotations.test.ts`, `__tests__/ebnfParse.test.ts`, `__tests__/portLine.test.ts`, `__tests__/textual.test.ts`; closure: this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Load 3-8. typecheck exit 0, typecheck:scripts exit 0, build exit 0; vitest codegen/textual 1432 passed, 3 skipped, 37 files; vitest jjtl 982/982, 53 files; check:scripts, check:addonly exit 0. `parser.ts` and `printer.ts` untouched, model texts unchanged.
**Out-of-scope changes**: yes. `baseGrammar.ts` not named by the prompt: the supertypes reach the printer only through optional fields of the base rules. Nine files in all with the two docs, seven of code, listed above (RC-11).
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Supertypes and abstract classes travel as optional fields (`supers` on object rules, `abstract` on base choices, `abstracts` on ConcreteGrammar). `EbnfParse.items` holds rules and abstract lines in text order; `ebnfText` takes items. Residuals for c2 (discovery R1, R2): an operator class whose rule is dropped loses its `extends`; an abstract class with a printed choice names no supertypes. Mutation bench in the commit message.
**Prompt document name**: 2026-12-04 09:05

**Ticket** (the new §A.2 fixture, per the prompt): `Model ::= {Sys | Part | Link} ;` / `Sys ::= "Sys" [name=NAME] "{" ... ["main" main=REF (* Part *)] "}" ; (* extends Named *)` / `Part ::= "Part" [name=NAME] "{" ["doc" doc=STRING] ["size" size=INT] ["kind" kind=Mode] ["peers" ("[" [peers+=REF {"," peers+=REF}] "]") (* Part *)] "}" ; (* extends Named *)` / `Link ::= "Link" "{" ["weight" weight=INT] ["from" from=REF (* Part *)] ["to" to=REF (* Link *)] "}" ;` / `(* abstract Named : name doc *)` / `Mode ::= "FAST" | "Fast" | "slow" ;`. The `Sys` body between `"{"` and `["main"` is unchanged.

## 2026-12-04 — merge: ebnf-extends-comments into alfonso-frontend-jjtl (P-2026-12-04-0916)
**Prompt**: `claude_2026-12-04_0916_prompt_merge_ebnf-extends-comments.md`, a direct merge by `lane-run merge --direct`, no session: `ebnf-extends-comments` at `7f0ed350a` into `alfonso-frontend-jjtl`, merge base `3c278b78f`, 5 commits on the branch side.
**Files touched**: merge `c0d5f0cbe`: 10 files from the branch side (`docs/discovery/discovery_2026-12-04_ebnf_extends_comments.md`, `docs/log-inbox/codegen.md`, `docs/prompts/claude_2026-12-04_0905_prompt_ebnf_extends_comments.md`, `frontend/src/codegen/textual/__tests__/annotations.test.ts`, `frontend/src/codegen/textual/__tests__/ebnfParse.test.ts`, `frontend/src/codegen/textual/__tests__/portLine.test.ts`, `frontend/src/codegen/textual/__tests__/textual.test.ts`, `frontend/src/codegen/textual/baseGrammar.ts`, and 2 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `c0d5f0cbe` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17383 tests in 672 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat, unattended: 8 of 8 gates green (17383 tests), codegen/textual only, only the read-only EBNF text changes
**Notes**: Rollback tag `pre-ebnf-extends-comments` on `3c278b78f` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-0916/result.json`.
**Prompt document name**: 2026-12-04 09:16

## 2026-12-04 — feat: EBNF inverse, the metamodel and its record from the text (P-2026-12-04-0925)
**Prompt**: `claude_2026-12-04_0925_prompt_ebnf_inverse.md`, lane c2: pure `inverseEbnf(text) -> { metamodel, record, issues }` in `codegen/textual`, tests A1 (fixtures, records, 200 seeds), A2 (loss normalizer, 200 seeds), one negative test per refusal
**Files touched**: `docs/discovery/discovery_2026-12-04_ebnf_inverse.md` (`73e7f157e`); `frontend/src/codegen/textual/ebnfInverse.ts` (new; `b9e8a0446`, `fba1f83c6`, `5dc48ec4e`); `frontend/src/codegen/textual/__tests__/ebnfInverse.test.ts` (new; same commits); `docs/log-inbox/codegen.md` (this entry)
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (a)
**Regressions**: no. Gates on `5dc48ec4e`: typecheck exit 0, typecheck:scripts exit 0, build exit 0, vitest `src/codegen/textual/` 38 files 1444 passed 3 skipped, check:scripts, check:addonly, check:docs exit 0
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: A1: 23 fixtures green with no record and with each record under as-is, clike, pascal, indent; 200/200 seeds. A2: every fixture case and 200/200 seeds green under the losses; the cases each loss needs (leave-one-out) are listed in `ebnfInverse.test.ts` `FIXTURE_LOSSES` (22 cases) and `SEED_LOSSES` (L3 78, L9 89, L10 2, L12 55, L14 66 seeds). U1, U2 undeclared: ticket below. 7 refusal tests.
**Prompt document name**: 2026-12-04 09:25

**Ticket** (A2, outside spec §4, discovery §5 watched): U1, the declared lower bound of an expression operand is lost (an operator alternative prints no P2 comment); U2, the order of operator classes among the others is lost (printed by precedence in the expression rule). Needed by BOOL / BOOL_CLIKE, BOOL / BOOL_PASCAL, ARITH / ARITH_CLIKE (U1, U2), PORT / PORT_CLIKE, PORT / PORT_PASCAL (U2). The normalizer applies them so the rest is checked. Hence ⚠️: the spec owes L15/L16 or a forward change.

## 2026-12-04 — feat: operand bounds in the operator comment, lane a3 (P-2026-12-04-1125)
**Prompt**: `claude_2026-12-04_1125_prompt_ebnf_operand_bounds.md`, lane a3 (R-TXT-69): the operator comment names the operands whose declared bounds differ from those the form implies; dialect parser and inverse read them; U1 out of the normalizer, U2 renamed L15, seeds draw operators
**Files touched**: `docs/discovery/discovery_2026-12-04_ebnf_operand_bounds.md` (`b7f9c25d1`); `frontend/src/codegen/textual/concreteGrammar.ts`, `ebnfParse.ts`, `ebnfInverse.ts`, `__tests__/ebnfInverse.test.ts` (`36f561cd4`); `docs/log-inbox/codegen.md` (this entry)
**Outcome**: ✅ completed
**Corregge**: 2026-12-04 09:25
**Causa**: (a)
**Regressions**: no. Load 4-16. Gates on `36f561cd4`: typecheck, typecheck:scripts, build exit 0; vitest `src/codegen/textual/` 38 files 1448 passed 3 skipped; vitest `src/jjtl/` 53 files 982 passed; check:scripts, check:addonly, check:docs exit 0
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: A1: 23 fixtures, each record under 4 styles, 200/200 seeds green. A2: every fixture case and 200/200 seeds green under L1..L15, U1 gone. 54/200 seeds draw operators (Bin 33, Pre 32, Nar 37). Example: `(* Imp, binary, right, precedence 1, left 0..1 *)`. No fixture text changed. An undeclared binary or prefix operand (no lookup) comes back 1..1: discovery §2. Seeds 76, 185 no longer need L10.
**Prompt document name**: 2026-12-04 11:25

## 2026-12-04 — merge: ebnf-operand-bounds into alfonso-frontend-jjtl (P-2026-12-04-1134)
**Prompt**: `claude_2026-12-04_1134_prompt_merge_ebnf-operand-bounds.md`, a direct merge by `lane-run merge --direct`, no session: `ebnf-operand-bounds` at `174d88bbe` into `alfonso-frontend-jjtl`, merge base `898ce88d0`, 11 commits on the branch side.
**Files touched**: merge `ff71a2203`: 9 files from the branch side (`docs/discovery/discovery_2026-12-04_ebnf_inverse.md`, `docs/discovery/discovery_2026-12-04_ebnf_operand_bounds.md`, `docs/log-inbox/codegen.md`, `docs/prompts/claude_2026-12-04_0925_prompt_ebnf_inverse.md`, `docs/prompts/claude_2026-12-04_1125_prompt_ebnf_operand_bounds.md`, `frontend/src/codegen/textual/__tests__/ebnfInverse.test.ts`, `frontend/src/codegen/textual/concreteGrammar.ts`, `frontend/src/codegen/textual/ebnfInverse.ts`, and 1 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `ff71a2203` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17399 tests in 673 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat, unattended: 8 of 8 gates green (17399 tests), codegen/textual only, inverse and operand bounds, no UI
**Notes**: Rollback tag `pre-ebnf-operand-bounds` on `898ce88d0` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1134/result.json`.
**Prompt document name**: 2026-12-04 11:34

## 2026-12-04 — feat(codegen): Import from EBNF command (P-2026-12-04-1145)
**Prompt**: `claude_2026-12-04_1145_prompt_ebnf_import_command.md`, lane d of the EBNF import (R-TXT-67): «Import from EBNF» on a metamodel with no classes and no enumerations; dialog with Monaco and issues; JjScript M2 script run by `applyAsOneStep`, record keyed by ids, `writeTextualSyntax`, one undo step; unit tests of the script generator; probe.
**Files touched**: `8640a8a9d` `docs/discovery/discovery_2026-12-04_ebnf_import_command.md`; `ee40ae28e` `ebnfImport.ts`, `__tests__/ebnfFixtures.ts`, `__tests__/ebnfInverse.test.ts`; `a3b94f227` `__tests__/ebnfImport.test.ts`; `2a9b2caf6` `ebnfImport.ts`, `ui/EbnfImportDialog.tsx`, `ui/EbnfImportDialog.scss`, `ui/TextualTab.tsx`, `ui/openTextualTab.tsx`; `28776b07d` `frontend/scripts/probe/ebnf-import-probe.ts`; `146ce31dc` two header comments of the dialog without the long dash; this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Load 3-17. Gates on the final tree: typecheck 0, typecheck:scripts 0, build 0, check:scripts 0, check:addonly 0, check:docs 0; vitest `src/codegen/textual/` 39 files 1454 passed 3 skipped; `src/components/editor-v2/` 226 files 4911 passed. Probe ALL GREEN, 0 page errors, 0 console errors, with one stub (ticket below).
**Out-of-scope changes**: no. Eleven files over six commits, all under `codegen/textual/`, the probe and the discovery named by the prompt (RC-11); `ebnfInverse.test.ts` only lost its fixtures to `ebnfFixtures.ts`, verbatim.
**Layer Impact Report**: not-required
**Smoke visivo**: passato: probe and crops `dialog_empty.png`, `dialog_issue.png`, `dialog_imported.png` under `~/.jjodel-lanes/P-2026-12-04-1145/shots/`, accepted by the chat (RC-23)
**Notes**: Timings: §A.2 fixture 32 lines 2.8 s, largest (annotations CORE) 53 lines 3.6 s, 64-84 ms a line against 20 ms pacing. EBNF read back equal to the input up to spaces; one Cmd+Z empties the metamodel. Refused before running: `Bool` (primitive alias) and `Mnemonic.add` (command word as name), pinned in the test. Left bar showed 0 rows on the project page: the probe opens the tab through `openNewModelTab`. Detail: the discovery.
**Prompt document name**: 2026-12-04 11:45

## 2026-12-04 — ticket: dev app boots blank, index.tsx pulls a vitest file
**Ticket**: since `a2a10dc13` (2026-12-02) `src/index.tsx:109` imports `UDComparatorDiagnostics`, which pulls `src/utils/__tests__/UDComparator.test.ts`; its module-level vitest `test()` throws in the browser and the dev app renders a blank page. Found by the lane d probe, which stubs the file with `ctx.route` to run (recorded as `stubbed` in its JSON). Not fixed in the lane, out of scope.
**Priority**: high
**Found in**: P-2026-12-04-1145
**Detail**: `~/.jjodel-lanes/P-2026-12-04-1145/shots/failure.png`

## 2026-12-04 — merge: ebnf-import-command into alfonso-frontend-jjtl (P-2026-12-04-1256)
**Prompt**: `claude_2026-12-04_1256_prompt_merge_ebnf-import-command.md`, a direct merge by `lane-run merge --direct`, no session: `ebnf-import-command` at `fa83ee550` into `alfonso-frontend-jjtl`, merge base `3e16f4c9d`, 8 commits on the branch side.
**Files touched**: merge `3e521abcf`: 12 files from the branch side (`docs/discovery/discovery_2026-12-04_ebnf_import_command.md`, `docs/log-inbox/codegen.md`, `docs/prompts/claude_2026-12-04_1145_prompt_ebnf_import_command.md`, `frontend/scripts/probe/ebnf-import-probe.ts`, `frontend/src/codegen/textual/__tests__/ebnfFixtures.ts`, `frontend/src/codegen/textual/__tests__/ebnfImport.test.ts`, `frontend/src/codegen/textual/__tests__/ebnfInverse.test.ts`, `frontend/src/codegen/textual/ebnfImport.ts`, and 4 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `3e521abcf` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17405 tests in 674 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat: probe 0 errors on the lane port, A.2 round trip and one-Undo verified, crops accepted RC-23; new command only; 8 of 8 gates green (17405 tests)
**Notes**: Rollback tag `pre-ebnf-import-command` on `e6f56e5bd` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1256/result.json`.
**Prompt document name**: 2026-12-04 12:56

## 2026-12-04 — feat(codegen): Import from EBNF from the tree and Tools (P-2026-12-04-1640)
**Prompt**: `claude_2026-12-04_1640_prompt_ebnf_import_entry_points.md`, lane e of the EBNF import: «Import from EBNF» reachable from the Megamodel tree's metamodel row menu and from Tools of the top menu bar, reusing `EbnfImportDialog` and `importEbnf` unchanged, same enabling rule and code generation gate; probe on the lane port.
**Files touched**: `6557d3a7d` `docs/discovery/discovery_2026-12-04_ebnf_import_entry_points.md`; `6ff1846cd` `codegen/setting.ts` (`ebnfImportEntryBlocker`), `codegen/textual/ui/openTextualTab.tsx` (`openEbnfImportDialog`), `components/TreeViewSidebar/TreeViewContent.tsx`, `pages/components/Navbar.tsx`, `codegen/textual/__tests__/ebnfImportEntry.test.ts`; `0f2d30c50` `Navbar.tsx`; `e8a943a8c` `frontend/scripts/probe/ebnf-import-entry-probe.ts`; this entry.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Load 3-14. Gates on the final tree: typecheck 0, typecheck:scripts 0, build 0, check:scripts 0, check:codegen-lazy ALL GREEN (off, on); vitest `src/codegen/textual/` with `setting.test.ts` 41 files 1486 passed 3 skipped; `src/components/editor-v2/` with `TreeViewSidebar/` 227 files 4942 passed; the Navbar importers 4 files 60 passed. Probe ALL GREEN, 23 PASS, 0 page and console errors.
**Out-of-scope changes**: yes. `codegen/setting.ts` was not named by the prompt: the eager blocker lives there because it is the one codegen module the eager menus may import (R-GEN-2). Eight files over four commits, above five, without the Rule 19 pause: the prompt asked to implement without stopping.
**Layer Impact Report**: not-required
**Smoke visivo**: passato: probe on port 3640, crops `entry_tools_menu.png`, `entry_tree_item.png`, `entry_dialog_tools.png`, `entry_dialog_tree.png`, `entry_tools_disabled.png`, `entry_tree_disabled.png` under `~/.jjodel-lanes/P-2026-12-04-1640/shots/`, to be checked by the chat
**Notes**: §A.2 from the tree entry: 32 of 32 lines, 2.8 s, status line 4 classes, one undo entry, one Cmd+Z back to 0 classes. First probe run caught the Tools entry staying enabled after the import (Navbar does not re-render on the metamodel): fixed in `0f2d30c50` by `useSelector`. Mutation bench of the blocker 7 of 7 in the commit body. The probe's UDComparator stub was never requested: the lane d boot ticket no longer reproduces on this tree.
**Prompt document name**: 2026-12-04 16:40

## 2026-12-04 — merge: ebnf-import-entry-points into alfonso-frontend-jjtl (P-2026-12-04-1710)
**Prompt**: `claude_2026-12-04_1710_prompt_merge_ebnf-import-entry-points.md`, a direct merge by `lane-run merge --direct`, no session: `ebnf-import-entry-points` at `f501e43d0` into `alfonso-frontend-jjtl`, merge base `e9eb18b76`, 7 commits on the branch side.
**Files touched**: merge `6c2f65ba9`: 9 files from the branch side (`docs/discovery/discovery_2026-12-04_ebnf_import_entry_points.md`, `docs/log-inbox/codegen.md`, `docs/prompts/claude_2026-12-04_1640_prompt_ebnf_import_entry_points.md`, `frontend/scripts/probe/ebnf-import-entry-probe.ts`, `frontend/src/codegen/setting.ts`, `frontend/src/codegen/textual/__tests__/ebnfImportEntry.test.ts`, `frontend/src/codegen/textual/ui/openTextualTab.tsx`, `frontend/src/components/TreeViewSidebar/TreeViewContent.tsx`, and 1 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `6c2f65ba9` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 17428 tests in 676 files, 0 red at import, hooks 990; build exit 0; check:docs exit 0; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: chat: probe 0 errors, A.2 import and one Undo from the tree entry; crops of tree item, Tools item, disabled state accepted RC-23; 8 of 8 gates green (17428 tests)
**Notes**: Rollback tag `pre-ebnf-import-entry-points` on `e9eb18b76` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-04-1710/result.json`.
**Prompt document name**: 2026-12-04 17:10

## 2026-12-05 — fix: SyncRTL read-back defects and EBNF forward guards
**Prompt**: P-2026-12-05-0018: fix the two SyncRTL read-back defects of R-HWF-8 at their root, detect them in the grammar check, add the forward guards of R-TXT-64 / R-TXT-60 §2, q4 regression tests.
**Files touched**: `f29f4f816` concreteGrammar.ts, printer.ts, tests syncrtlRoundTrip (new), syntaxRecord, ebnfInverse; `65cbeff00` styleCheck.ts, syncrtlRoundTrip test; `28f5b5668` concreteGrammar.ts, syntaxRecord.ts, ebnfRefusals test (new); docs/decisions.md R-TXT-70; this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Over five files, all under codegen/textual plus decisions.md, as the report's file list. Two committed tests changed expectation: R-TXT-29 inline keyword now printed; ebnfInverse A2 seeds 13, 44 leave L9; A1 holds. Gates green except check:docs B, D on docs/claude-code-log.md entries this lane did not touch. Refuse vs escape: R-TXT-70. Report: docs/discovery/discovery_2026-12-05_textual_syncrtl_fixes.md.
**Prompt document name**: 2026-12-05 00:18

## 2026-12-05 — fix: merge textual-syncrtl-fixes into alfonso-frontend-jjtl
**Prompt**: P-2026-12-05-0044, direct merge of the SyncRTL read-back fixes and EBNF forward guards (P-2026-12-05-0018)
**Files touched**: frontend/src/codegen/textual/ (concreteGrammar, printer, styleCheck, syntaxRecord, four tests), docs (merge cb124f6dd)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Blocked only by reds predating the merge: vitest dataManagerPicker and two dcnToEsm timeouts, check:docs B and D (another chat's log entry) and E (prompt P-2026-12-04-1755 without a Front line, commit 529c4e4f7). Closed by the chat. R-TXT-70 provisional. Fixes the defects of R-HWF-8 and the guard of R-TXT-64 (no earlier lane commit to correct).
**Prompt document name**: 2026-12-05 00:44

## 2026-12-05 — feat(codegen): EBNF import diagnostics, layout-blind A1 and postfix hints
**Prompt**: P-2026-12-04-1755: discovery, then GO: A1 on token sequences anchored at the first divergent input token, hints for postfix `*` `+` `?`, the post-build verdict on tokens, a located A3 warning for names no rule defines.
**Files touched**: `8ea08570b` docs/discovery/discovery_2026-12-04_ebnf_import_diagnostics.md; `7518d579e` ebnfParse.ts, ebnfDiagnostics.test.ts (new); `2d6dc7b1a` ebnfInverse.ts, ebnfDiagnostics.test.ts; `361cd5300` ebnfImport.ts, ebnfDiagnostics.test.ts; this inbox
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Six files with the docs, all in the plan the GO approved (RC-11). Tiny's A1 at 1:1 is the missing Model rule, now said. The search reads input rules in forward layout, else 15 relaid fixtures missed; 132 fixtures relaid: no A1, same record. Typed-REF prerequisite met by f=REF (* T *) (R-TXT-61), no code. Gates: typecheck, build, textual 1483 passed.
**Prompt document name**: 2026-12-04 17:55

## 2026-12-05 — ticket: an Expression or Action attribute prints as STRING in the EBNF text
**Ticket**: The forward EBNF prints a JjEL attribute (Expression, Action) as `STRING` with no marker (baseGrammar.ts `terminalOf`, concreteGrammar.ts `featureComment` types only REF); the import reads it back as EString. Belongs to the prerequisite lane of the EBNF-import spec.
**Priority**: medium
**Found in**: P-2026-12-04-1755
**Detail**: docs/discovery/discovery_2026-12-04_ebnf_import_diagnostics.md

## 2026-12-05 — feat: merge ebnf-import-diagnostics into alfonso-frontend-jjtl
**Prompt**: P-2026-12-05-0245, direct merge of the EBNF import diagnostics (P-2026-12-04-1755)
**Files touched**: frontend/src/codegen/textual/ebnfParse.ts, ebnfInverse.ts, ebnfImport.ts, __tests__/ebnfDiagnostics.test.ts, docs (merge c99ec4b06)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Blocked only by reds predating the merge: vitest dataManagerPicker and a dcnToEsm timeout (same before and after), check:docs B and D on other entries. Closed by the chat.
**Prompt document name**: 2026-12-05 02:45

## 2026-12-05 — feat: the Semantics mode of the Text tab (lane L4)
**Prompt**: P-2026-12-05-0343, a fourth Text tab mode «Semantics»: Monaco with opsem tokens, lintOpsem markers and a problems list, Save as one set_state to the metamodel's semantics key, jjodel:open-semantics opens it
**Files touched**: frontend/src/codegen/textual/ui/TextualTab.tsx, TextualTab.scss, openTextualTab.tsx, opsemMonaco.ts (new), __tests__/semanticsLint.test.ts, __tests__/semanticsWrite.test.ts, frontend/src/pages/components/Navbar.tsx (088f69d9d); docs/discovery/discovery_2026-12-05_semantics_mode.md (6e451d242); docs/discovery/crops/semantics_mode_clean.png, semantics_mode_error.png (4e9022ae6)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Navbar.tsx is outside DOVE: the eager listener of jjodel:open-semantics (the textual chunk is lazy, R-GEN-2), accepted by the chat. Provisional decision: key textSemantics in the metamodel's _state (OPS-10 names none), accepted by the chat. Typecheck 1 error in tiny.oracle.test.ts:148, fixed on the trunk by 222971379. Crops first showed the canvas: probe timing, the event fired before createModelFromText opened the canvas; no code change.
**Prompt document name**: 2026-12-05 03:43

## 2026-12-05 — ticket: Inverse EBNF: inline containment with a word keyword inside a block class reads back as `layout: line`
**Ticket**: Inverse EBNF: an inline containment introduced by a word keyword, inside a class laid out as a block, round-trips wrong. The printer prints it inline, but the reader parses it back as `layout: line`, so the A1 round trip (print, read, compare the syntax record) fails. Repro: the Tiny grammar variant with an inline keyword containment inside a block class (docs/sessioni/sessione_2026-12-05_opsem.md, question 8). Non-blocking: the Tiny grammar in use does not have that shape.
**Priority**: medium
**Found in**: P-2026-12-05-1500

## 2026-12-05 — docs: EBNF text-as-master amendment spec (R-TXT-72..79, draft)
**Prompt**: P-2026-12-05-1420, add the amendment spec and link it from the 2026-12-04 EBNF import spec; executed by the project chat C-2026-12-05-2244 with Alfonso's clarification of 23:26 on the reading of «master»
**Files touched**: docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md (new), docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md, docs/prompts/claude_2026-12-05_2330_prompt_ebnf_text_delta_discovery.md
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: R-TXT-72..79 checked free before writing. One paragraph added at the end of §1: the metamodel is the semantic source of truth, the text is master of its own form only. The 2330 discovery prompt now points at R-TXT-77 (text edits back into the metamodel) instead of R-TXT-75 (old numbering).
**Prompt document name**: 2026-12-05 14:20

## 2026-12-06 — feat(codegen): Tiny form 2, precedence collapse, gcd2 runs (P-2026-12-06-1940)
**Prompt**: `claude_2026-12-06_1940_prompt_tiny_form2.md`: Tiny in form 2 with the grammar as primary artifact. R-TXT-83 precedence cascades collapse on EBNF import (Expr, BinaryExpr, UnaryExpr), R-TXT-80 `primary` on the language record, form 2 bodies, tiny2 fixtures and JjSem rules on the derived metamodel, oracle test, probe on 3014 with crops.
**Files touched**: discovery aeba5393d, b5467190b (`docs/discovery/discovery_2026-12-06_tiny_form2.md`); 85e53b603 `codegen/textual/{annotations,concreteGrammar,ebnfInverse,parser,printer,syntaxRecord}.ts`, `ui/TextualTab.tsx`, `ui/openTextualTab.tsx`, `__tests__/cascade.test.ts`, fixtures `tiny2/tiny2.ebnf`, `tiny2/gcd2.tiny`; 96f7e5a66 `model/opsem/{opsemTypes,opsemParse,opsemCheck,opsemCompile}.ts`, `__tests__/opsemLiteralArms.test.ts`; e3d4103fa `tiny2/tiny2.opsem`, `tiny2/gcd2_free.tiny`, `__tests__/tiny2.oracle.test.ts`
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: 19 code files, all in the discovery §5 list accepted at GO. Deviations: code before tests (not red first); targets 1-3 in one commit, cascade.test.ts spans them. States: gcd2 20 (form 1: 16), gcd2_free 1984 (1504); nuXmv agrees. Probe 3014 ALL GREEN: 9 steps, a = b = 4, statement lit; crops in ~/.jjodel-lanes/P-2026-12-06-1940/. 120-minute limit exceeded (two context ceilings).
**Prompt document name**: 2026-12-06 19:40

**Ticket** (findings of this lane, not fixed): (1) the textual tab of the derived metamodel shows two LL(1) warnings, «the keyword of If.else: not LL(1)» and «the positional Assign.target: not LL(1)»; gcd2 parses and runs regardless. (2) `cascade.binary/unary` name classes by name: renaming BinaryExpr or UnaryExpr after import leaves the cascade naming the old one. (3) The canonical print of gcd2 differs from the hand layout (`( !(a == b) )`, `0 .. 15`, `if` on the `while` line); print is idempotent, the test checks structure, not bytes.

## 2026-12-06 — ticket: Precedence cascade keyed by class name: renaming BinaryExpr or UnaryExpr breaks the syntax record
**Ticket**: The precedence cascade recorded on import (R-TXT-83, P-2026-12-06-1940) refers to the derived classes by name: `classes.<E>.cascade` holds `binary: 'BinaryExpr'`, `unary: 'UnaryExpr'`. Renaming either class after import (class diagram, Properties panel) leaves the syntax record pointing at the old name, so the Text tab parser and printer lose the operators.

Expected: the cascade follows the class identity, as R-TXT-77 requires for every other element (rename keeps identity). Either key the cascade by class id, or rewrite the names in the record on rename.

Found by the lane P-2026-12-06-1940 (Tiny form 2), reported in its final result; not fixed there because ebnfImport.ts and the rename path were outside its file list.
**Priority**: medium
**Found in**: P-2026-12-06-1940

## 2026-12-08 — fix(codegen): LL(1) check and parser honour lower bound 1 (P-2026-12-08-2216)
**Prompt**: a bracketed part of lower bound 1 (R-TXT-62) is required in the LL(1) check and the parser: no warning on tiny2.ebnf, form 1 loses Assign.target, a missing required part is an error naming the feature
**Files touched**: 681b2ba2a: frontend/src/codegen/textual/parser.ts, styleCheck.ts, __tests__/lowerBound.test.ts (new), __tests__/textual.test.ts, frontend/src/model/opsem/__tests__/opsemCompile.test.ts; closure: docs/log-inbox/codegen.md, docs/decisions.md (R-TXT-97), the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Tests red first (4 of 7). Out of scope, kept at GO: textual.test.ts (bounded parse now errs on doc) and two opsemCompile tests now build incomplete models from complete texts. Gates: typecheck 0, build 0, vitest only NAV2 mock and 2 dcnToEsm timeouts, codegen-lazy 0, addonly 0. Probe 3019 ALL GREEN: header no issues, `set := 3` one error at `:=`. R-TXT-97 not 71: 71 is the absence control of merge prompts, trunk reserves up to 96.
**Prompt document name**: 2026-12-08 22:16

**Ticket** (closes the ticket paragraph (1) of the P-2026-12-06-1940 entry): both LL(1) warnings of Tiny form 2 are gone.

## 2026-12-08 — feat(codegen): EBNF as an editable artifact, «New EBNF» in the dashboard (P-2026-12-08-2230)
**Prompt**: `claude_2026-12-08_2230_prompt_ebnf_editable_artifact.md`: spec R-TXT-90..96, A1..A6. «New EBNF» in the project dashboard (Empty, Template, From file, Paste), the EBNF in an editable tab saved with the project, Apply with delta preview, deletion confirmation, out-of-step indicator, one-step undo.
**Files touched**: c23e41aac discovery; fccea5b18 `ebnfDelta.ts` + test; 8c94ab9f7 `ui/{EbnfTab,EbnfImportDialog}.{tsx,scss}`, `ui/{ebnfTemplates.ts,ebnfRaw.d.ts,openTextualTab.tsx}`, `model/opsem/__tests__/fixtures/expr/expr.ebnf`; a4f57bd86 `pages/components/LeftBar.tsx`, `pages/dashboard.scss`; f6eb6b887 `ebnfDrafts.ts` + test; 3a45f835a `ebnfDelta.ts`, `ui/{EbnfTab,openTextualTab}.tsx`, `common/libraries/saveProject.tsx`; closure: crops, decisions, inbox.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: 16 code files (RC-11, list above); out of the declared dirs: `saveProject.tsx`, accepted in chat 23:35. Decisions R-TXT-98..107 provisional. Gates: typecheck 0, build 0, textual + libraries 52 files 1611 passed; cascade.test.ts flaked once under load, 7/7 alone. Probes on 3020: 29/29 and crops 6/6, 0 page errors. Crops in docs/discovery/crops/2026-12-08_ebnf_*.png, overlays hidden. Status flip left to /status-flip.
**Prompt document name**: 2026-12-08 22:30

## 2026-12-08 — ticket: After a failed EBNF Apply the syntax record can be newer than the stored text
**Ticket**: When a line of an Apply does not run, or a property is not set, `applyEbnf` (`codegen/textual/ui/openTextualTab.tsx`) now keeps the text as the unapplied draft (`_state.textEbnfDraft`, R-TXT-106), but still writes the syntax record built from that text (`writeTextualSyntax`). The stored applied text and the record then describe different grammars until the next complete Apply. Either keep the previous record on an incomplete Apply, or write the record from the elements that exist and say so.
**Priority**: medium
**Found in**: P-2026-12-08-2230

## 2026-12-09 — feat(codegen): New EBNF opens the EBNF editor directly, no modal (P-2026-12-09-0655)

**Prompt**: `claude_2026-12-09_0655_prompt_new_ebnf_opens_editor.md`: «New EBNF» creates the language and opens its EBNF tab, sources move to the tab's empty state (R-TXT-108, amends R-TXT-102).
**Files touched**: bc5ae8d9c, e8f6d1f32: `frontend/src/pages/components/LeftBar.tsx` (one line), `frontend/src/codegen/textual/ui/openTextualTab.tsx`, `ui/EbnfTab.tsx`, `ui/EbnfTab.scss`, tests; ae9a3effa: discovery addendum; closure: this entry, R-TXT-108, three crops, Status flip
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. typecheck 0 errors, build exit 0; vitest textual+pages+libraries 1687 passed, 1 failed = known `cascade.test.ts` timeout under load, 7/7 alone. Mutation bench 7/7 killed. Probe 3021: 24/24, 0 page errors.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, RC-23 on the probe (24/24) and the crop list, 2026-12-09
**Notes**: Closure written by the chat after the session hit the context ceiling (handoff in the lane folder). Adopted as recommended, unattended: Import from EBNF unchanged (three callers keep the dialog); rename where metamodels rename, tab title follows; dialog `new` mode kept with TODO cleanup; no toast for an empty language.
**Prompt document name**: 2026-12-09 06:55

## 2026-12-10 — discovery(codegen): identity and co-evolution on an EBNF Apply (P-2026-12-10-2352)
**Prompt**: `claude_2026-12-10_2352_prompt_ebnf_delta_identity_discovery.md`, Phase 1 read-only: where the state-based `ebnfDelta` loses identity, whether anchors would decide it, what an Apply does to M1 models, JjSem texts, the syntax record and viewpoints; side table of R-TXT-72..96 in the registry.
**Files touched**: `docs/discovery/discovery_2026-12-10_ebnf_delta_identity.md`, this entry, the Status of the prompt file
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. No code touched; scratch vitest files run on HEAD 724767020 and deleted before the commit. `ebnfDelta.test.ts` alone 20/20 green (46.99 s): its trunk reds are load timeouts and do not bear on the findings.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 34 edit scripts measured on tiny2 and expr: renames held when one candidate; lost on ties (rename + overlapping new class, two features renamed in one class, featureless classes, head-only rename), misassigned on swaps. R-TXT-94 sees no renames and no JjSem use of deleted features. Seven questions, first Phase 2 slice of 7 files. Written after a context-ceiling continuation from the lane handoff.
**Prompt document name**: 2026-12-10 23:52

## 2026-12-11 — docs(decisions): R-TXT-72..96 and R-TXT-109..115 registered (P-2026-12-11-0041)
**Prompt**: `claude_2026-12-11_0041_prompt_rtxt_registry_rows.md`: register R-TXT-72..96 as rows from the specs of 2026-12-05, 12-06 and 12-08, and Alfonso's answers Q1..Q7 of the EBNF identity discovery (ratified 2026-12-11 00:17) as R-TXT-109..115.
**Files touched**: `docs/decisions.md` (+32 rows), `docs/log-inbox/codegen.md`, the Status of the prompt file
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Docs only; `docsDigest.test.ts` and `decisionsQuery.test.ts` 85/85 green, no count to update. `check:docs` B and E were red before this lane (older entries, front «codegen (textual)»), none on these files.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 72..79 and 80..83 provisional (spec headers: details to be confirmed), principle ratifications quoted in the body; 84..89 ratified 2026-12-06 «OK» (no time in source); 90..96 ratified 2026-12-08 22:26 «vai». R-TXT-71 is defined in no file, no row. 109..115 were free.
**Prompt document name**: 2026-12-11 00:41

## 2026-12-11 — feat(codegen): EBNF Apply rename identity from the stored text, slice 1 (P-2026-12-11-0030)
**Prompt**: `claude_2026-12-11_0030_prompt_ebnf_rename_identity.md`: rename evidence from a token comparison of the stored applied text with the edited one (R-TXT-109), swaps as two renames through temporary names (R-TXT-110), ties surfaced in the preview (R-TXT-114, part). Continued after a context ceiling from the lane handoff.
**Files touched**: `54d6ccaa1`: `codegen/textual/ebnfInverse.ts` (occurrences), `ebnfAnchors.ts` (new), `ebnfDelta.ts`, `__tests__/ebnfAnchors.test.ts` (new), `__tests__/ebnfDelta.test.ts`; `7c7d816e0`: `ui/openTextualTab.tsx`; this entry, the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Typecheck 0, build exit 0; vitest `src/codegen/textual` + `src/model/opsem` 1706 passed, 3 failed: `cascade` (15 s timeout under load, 7/7 alone) and `ebnfInverse` seed 133 A1/A2 (output byte-identical with the base inverse, so not touched by the occurrences field). Probe on Tiny in the real app: ALL GREEN, 0 page or console errors.
**Out-of-scope changes**: yes. Six code files, all declared by the prompt (above five, RC-11). In `openTextualTab.tsx` the prompt said `applyEbnf` only: `planEbnf` (its one call site of `ebnfDelta`, now passing the anchors) and `applyDeltaSets` (the H2 string fallback) were touched too.
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Probe (gitignored `_tmp_ebnf_rename_probe.ts`, port 3146): rename While->Loop, swap IntLit<->VarRef, head-only Assign->Put keep class and feature ids, no temporary name left. A name read right after COMMIT was still the old one: the read-back polls the store. Head-only also adds a phantom Assign from its dangling use (Q3, out of scope). Commit 2 subject shortened ("through" -> "via"): 74 > 72 chars.
**Prompt document name**: 2026-12-11 00:30

## 2026-12-11 — feat(codegen): the suffix _ of an EBNF rule means a choice rule (P-2026-12-11-1845)
**Prompt**: `claude_2026-12-11_1845_prompt_ebnf_choice_suffix.md`: measure what the inverse does with a suffixed object rule, an unsuffixed alternation and an alias, check that no printed grammar violates the rule, then add U1 and U2 as blocking errors and register R-TXT-116.
**Files touched**: `85788406f`: `docs/discovery/discovery_2026-12-11_ebnf_choice_suffix.md` (new); `47312ad63`: `codegen/textual/ebnfInverse.ts`, `__tests__/ebnfDiagnostics.test.ts`; `60bc930d8`: `docs/decisions.md`, the Status of the prompt; this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Typecheck 0, build exit 0. vitest `src/model/opsem` 110/110; `src/codegen/textual` non-ebnf files 1397 passed, 3 skipped; ebnf files 214 passed, 9 failed: `ebnfInverse` seed 133 A1/A2 (known; its text has no violation) and 7 timeouts in `ebnfDelta` at load average 42-77, 31/31 alone with `--testTimeout=300000`.
**Out-of-scope changes**: yes. Six files over three commits plus this inbox, all declared by the prompt (above five, RC-11). The `InverseIssue.code` union gained two codes (rule 11, discovery §5).
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: The checks are in `ebnfInverse.ts`, not `ebnfParse.ts`: inverse codes other than shape/roundtrip already block the import, the Apply and the draft save, and the parser does not classify rules by design. U1 exempts an expression rule only when it has its `"(" X_ ")"` alternative (discovery a4). Mutation bench: 4 of 4 killed. No user docs page of the dialect exists. Docs went in two commits: the inbox is committed alone (log-entry skill).
**Prompt document name**: 2026-12-11 18:45

## 2026-12-11 — ticket: No quick fix for an unsuffixed EBNF choice rule (R-TXT-116 U2)
**Ticket**: The EBNF tab's Monaco language (`EBNF_LANGUAGE_ID`, `ui/textualMonaco.ts:230-231`) registers only a Monarch tokenizer, no code-action provider, so `choice-unsuffixed` has no quick fix. The fix the message names (rename the head to `X_` and every use of `X` as a reference) has to be typed by hand. A provider would need the rule spans that `parseEbnf` already returns.
**Priority**: low
**Found in**: P-2026-12-11-1845
**Detail**: docs/discovery/discovery_2026-12-11_ebnf_choice_suffix.md

## 2026-12-12 — feat(codegen): aliases and expression rules of an EBNF take the suffix _ (P-2026-12-12-0035)
**Prompt**: `claude_2026-12-12_0035_prompt_ebnf_alias_suffix.md`: close Q1 and Q2 of the 1845 discovery. V1, an unsuffixed alias `A ::= B ;` is an error; V2, measure then refuse an unsuffixed expression rule; register R-TXT-117 provisional and unattended.
**Files touched**: `e117a7afe`: `codegen/textual/ebnfInverse.ts`, `__tests__/ebnfDiagnostics.test.ts`; `12832ed9e`: `docs/decisions.md`, `docs/discovery/discovery_2026-12-11_ebnf_choice_suffix.md` (§7 appended), the Status of the prompt; this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Typecheck 0, build exit 0. vitest `src/codegen/textual` + `src/model/opsem` without `ebnfDelta`: 1702 passed, 3 skipped, 2 failed (`ebnfInverse` seed 133 A1/A2, known); `ebnfDelta` alone 31/31. Gate tests docsDigest + decisionsQuery 85/85.
**Out-of-scope changes**: yes. Six files over three commits, all declared by the prompt (above five, RC-11). The `InverseIssue.code` union gained `expr-unsuffixed` (rule 11, as in 1845).
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: V1 reuses `choice-unsuffixed` with its own message. V2 measured: Tiny with `Expr` gives class `Exp`, operator classes lose their features. 200 seeds, fixtures, opsem texts: 0 hits, control 1. Mutation bench 4 of 5 killed; the survivor, a redundant `Model` guard, was removed. R-TXT-117 narrows the published-grammar goal of R-TXT-74/78: see the closing report and discovery §7.
**Prompt document name**: 2026-12-12 00:35

## 2026-12-13 — discovery(codegen): required parts of the EBNF dialect without brackets (P-2026-12-13-0106)
**Prompt**: `claude_2026-12-13_0106_prompt_ebnf_required_parts_discovery.md`: measure what printing a required part as `f=X` (no brackets, no bounds comment) and one-or-more as `f+=X {f+=X}` touches, plan the slices for Phase 2.
**Files touched**: `docs/discovery/discovery_2026-12-13_ebnf_required_parts.md` (`80ff069a8`, `0e5459f95`, `7e2912c98`, `12745db24`); this entry; the Status of the prompt
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Same metamodel in both forms (Tiny3, 198/198 corpus texts); the record search breaks (73/198), so slice 1 needs a length-preserving legacy rewrite in inverseEbnf. f+=X {f+=X} gives a duplicate feature today. The nodeText ctx guard is declared intent, no mutation kills it. Scratch probes deleted. Context soft ceiling hit, handoff sealed.
**Prompt document name**: 2026-12-13 01:06

## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 1, hard stop (P-2026-12-13-0150)
**Prompt**: `claude_2026-12-13_0150_prompt_ebnf_required_parts_slice1.md`: print a required part bare, read the old form forever through a length-preserving rewrite in inverseEbnf, Tiny3 in the new form.
**Files touched**: `requiredParts.test.ts` (`40cb2470d`, `3c0e926f5`), `ebnfInverse.ts` (`3c0e926f5`, rewrite exported, not wired); this entry
**Outcome**: ⚠️ partial
**Corregge**: —
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Old and new Tiny3 give one metamodel and one record, but not the record of before the slice: While.body.blockOpen [")","do"] replaces While.cond.blockClose, classCase lower replaces keywords (tiny, tiny2, expr, tiny4 too). Model with no While.cond prints `while ) do`, before `while do`. Printer not committed; patch in .agent-logs/P-2026-12-13-0150-printer-wip.patch. A1/A2 seeds red 133 only, before and after.
**Prompt document name**: 2026-12-13 01:50

## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 1 (P-2026-12-13-0150)
**Prompt**: `claude_2026-12-13_0150_prompt_ebnf_required_parts_1.md`, continued after the hard stop on the answer of C-2026-12-12-1200: bracketed print mode, old-form texts matched against it, blockClose tie-break, keyword tie-break dropped, Tiny3 in the new form.
**Files touched**: `concreteGrammar.ts`, `ebnfInverse.ts`, `requiredParts.test.ts`, `textual.test.ts`, `cascade.test.ts` (`f551a6716`); `tiny3.ebnf`, `opsemDesugar.test.ts` (`2565cb169`); `docs/decisions.md`, spec (`a1537eca5`); this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Old form: 198/198 corpus records and five fixtures byte-equal to pre-slice. New form: 198/198 canonically equal; tiny, tiny2, tiny4, Tiny3 models print alike, unset parts included. A1/A2 seeds {133} before and after. Out of scope: opsemDesugar.test.ts S6b spliced old-form rules into the new tiny3.ebnf (a mixed text gets the closest record). Mutations: M1 kills (f), M2 (c), M3 the length tests, not (e), M4 the unset-part test. Rows R-TXT-118, R-TXT-119.
**Prompt document name**: 2026-12-13 01:50

## 2026-12-13 — test(codegen): EBNF required parts slice 1, two tests off the bracketed print (P-2026-12-13-0415)
**Prompt**: `claude_2026-12-13_0415_prompt_ebnf_required_parts_1_tests.md`: update the two tests still pinned to the bracketed print (blockTokens P5, ebnfParse bounds attachment), then sweep codegen/textual tests for others.
**Files touched**: `blockTokens.test.ts` (`711cbff27`), `ebnfParse.test.ts` (`eaa30c4a0`); this entry
**Outcome**: ✅ completed
**Corregge**: 2026-12-13 01:50
**Causa**: (c)
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Values measured by probe. ebnfParse: attachment test on `{ bracketed: true }`, new test on the default print. Mutation (default print in place of bracketed) kills the attachment test. Sweep, 56 files plus ebnfDelta in 4 -t groups: no other test pins the old print. Reds at load 60-90 (ebnfDiagnostics V2, ebnfDelta x2) pass alone; ebnfInverse A1/A2 red at seed 133 alone, a round-trip miss logged by slice 1 as red before and after, reported not fixed. Typecheck 0.
**Prompt document name**: 2026-12-13 04:15

## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 2, the import reads one or more (P-2026-12-13-0458)
**Prompt**: `claude_2026-12-13_0458_prompt_ebnf_required_parts_2.md`: the import reads `f+=X {f+=X}` and `f+=X {"s" f+=X}` as one feature 1..*; a mixed old/new text searched once more against the new print of its legacy rewrite.
**Files touched**: `requiredRepeats.test.ts` (`f4106e8e8`, `28f3ffe42`), `ebnfInverse.ts` (`28f3ffe42`, `313ecc178`), `requiredParts.test.ts` (`313ecc178`), `docs/decisions.md` (`f088e383e`); this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Seeds in the one-or-more form, 81 parts in 56 texts: 56 differ in metamodel before, 0 after. A1/A2 failing seeds {133} before and after. Second search skipped when the import already has an issue (it tripled V2 and cascade tests, 4.5 s to 15.7 s). Mutations: value differs, separator, non-adjacent, no second search all killed. Sweep 48 files 1630 passed; ebnfDelta 4 -t groups green; typecheck 0.
**Prompt document name**: 2026-12-13 04:58

## 2026-12-13 — feat(codegen): EBNF required parts without brackets, slice 3, the printer prints one or more (P-2026-12-13-0608)
**Prompt**: `claude_2026-12-13_0608_prompt_ebnf_required_parts_3.md`: the printer prints 1..* as `item {item}`, its part bare; a part holding a repetition of lower bound >= 1 is required for the parser; old texts keep their record; the import reads `S {S}` as one feature 1..*.
**Files touched**: `concreteGrammar.ts` (`47083e225`), `parser.ts`, `lowerBound.test.ts` (`205931c56`), `ebnfInverse.ts`, `requiredRepeats.test.ts` (`b38c9a478`, `38aaa8380`, `db3f1591e`), `ebnfParse.test.ts`, `textual.test.ts` (`95df0ddc2`), `docs/decisions.md` (`ef813c2da`); this entry
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Out of list: ebnfParse.test.ts (sweep, pinned old print). Seeds 43/58 lost their pin because the test regenerated the old text from a record whose layout line the old grammar refused (headConflicts) and requiredPart now accepts; their stored texts keep the pinned digests. Old form 70/70 byte-equal; slices 1-2 form 6 seeds canonical; new print 70 changed, 70 canonical. A1 seeds {133} before and after. 4 mutations killed. Sweep 60 files green but seed 133.
**Prompt document name**: 2026-12-13 06:08

## 2026-12-13 — feat(codegen): EBNF required parts slice 4, tiny4 and empty repetitions (P-2026-12-13-1942)
**Prompt**: `claude_2026-12-13_1942_prompt_ebnf_required_parts_4.md`, slice 4 of R-TXT-118/119: `tiny4.ebnf` rewritten by the printer in the new form; spec 6.3 rows in the new form; a required part holding a repetition given fewer values than its feature's lower bound reads with the error of R-TXT-97.
**Files touched**: `frontend/src/codegen/textual/parser.ts`, `frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts` (`f00a8204b`); `frontend/src/model/opsem/__tests__/fixtures/tiny4/tiny4.ebnf`, `frontend/src/codegen/textual/__tests__/requiredParts.test.ts` (`2f76fe31d`); `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` (`8460d8e64`); `docs/decisions.md` (`637e697ab`)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Out of list: requiredParts.test.ts (pinned tiny4's old text via the fixture). Check limited to repetitions: on lists it fired on 21 generated models below bound (stop rule); empty 1..* list left open in R-TXT-119. 11086 models, 3732 clean, 0 fire. Measured on node 26.8.1: requiredRepeats.test.ts has 4 reds on node 22.23.3 before and after (engine-dependent generator, P-2026-12-13-1210). Sweep green but ebnfInverse seed 133, red on the base too.
**Prompt document name**: 2026-12-13 19:42

## 2026-12-15 — perf(codegen): the slow textual tests made light (P-2026-12-14-1858)
**Prompt**: `P-2026-12-14-1858`, four textual test files that time out under load (`ebnfDelta`, `ebnfDiagnostics`, `lowerBound`, `requiredParts`): measure, make them light, timeouts only where earned. Amended 2026-12-15: measure at any load, old and new back to back.
**Files touched**: `docs/discovery/discovery_2026-12-14_textual_slow_tests.md` and its index sidecar (`9aa234356`); `frontend/src/codegen/textual/ebnfInverse.ts` (`a5e1c9ff8`); `ebnfDelta.test.ts` (`b6676499d`), `ebnfDiagnostics.test.ts` (`487a80142`), `lowerBound.test.ts` (`4740272c5`), `requiredParts.test.ts` (`73d83f01b`); `docs/decisions.md` R-TXT-120 (`7315cd66f`)
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no (eight files, all named by the prompt's DOVE and commit list; `ebnfInverse.ts` under its production-code clause)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Back to back, load 3 to 6: the four files together 142 s -> 46 s wall (334 -> 94 s summed), 94/94 tests, names diff empty. Per-file memo of inverseEbnf plus a memo of fwd in recognizeIn (92% of inverseEbnf, R-TXT-120 provisional). No timeout added: slowest new test 3.5 s idle-equivalent (measured / (1 + load/8)). Gate: typecheck 0; textual+opsem red only on requiredRepeats, red on the tip too (ticket below).
**Prompt document name**: 2026-12-14 18:58

## 2026-12-15 — ticket: requiredRepeats.test.ts red on the tip, corpus counts moved
**Ticket**: Five tests of `frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts` fail on `07d3f728a` with the HEAD `ebnfInverse.ts`, same numbers after R-TXT-120: rewritten 76 vs 81, seeds 65 vs 70 (`:515`), Pascal terminator repetitions 0 vs 2 (`:529`), models 10546/3566 vs 11086/3732. The counts pinned by slices 2 to 4 no longer match the corpus.
**Priority**: high
**Found in**: P-2026-12-14-1858
**Detail**: docs/discovery/discovery_2026-12-14_textual_slow_tests.md
**Owner**: the chat of the EBNF front (ebnf-to-metamodel), on the ok of Alfonso of 2026-12-15 10:29.

## 2026-12-15 — fix(codegen): EBNF import refuses a bare non-terminal, R-TXT-121..127 registered (P-2026-12-15-1025)
**Prompt**: `claude_2026-12-15_1025_prompt_ebnf_silent_drop_and_rows.md`: register R-TXT-121..127 from the discovery P-2026-12-14-1850 with the seven ratified answers; close the silent drop of R-TXT-122 in the EBNF import; search the corpus first.
**Files touched**: `docs/decisions.md` (`e855a12a3`); `frontend/src/codegen/textual/ebnfInverse.ts`, `frontend/src/codegen/textual/__tests__/ebnfDiagnostics.test.ts` (`3bc72215d`); this inbox; the prompt's Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Out of list by name: ebnfDiagnostics.test.ts (the tests the prompt asks for). Corpus 669 texts, 0 new errors, control fired. Code written before its tests, after the probe. Choice-shaped bodies excluded (Tiny B's Type and Stmt alternatives). Every group binding blocks until R-TXT-121 lands. requiredRepeats 5 reds equal on HEAD's ebnfInverse.ts; 19 timeouts under load green on rerun.
**Prompt document name**: 2026-12-15 10:25

## 2026-12-15 — merge: ebnf-silent-drop into alfonso-frontend-jjtl, rows renumbered R-TXT-121..127 (P-2026-12-15-1122)
**Prompt**: `claude_2026-12-15_1122_prompt_merge_ebnf-silent-drop.md`: merge d8dcdb31f with --no-ff, renumber the branch's R-TXT-120..126 to 121..127 keeping the trunk's R-TXT-120, keep both sides of the ebnfDiagnostics test and the inbox, close P-2026-12-15-1025's Status, gates.
**Files touched**: merge `ee111a4b4`: `docs/decisions.md`, `docs/log-inbox/codegen.md`, `frontend/src/codegen/textual/__tests__/ebnfDiagnostics.test.ts`, `frontend/src/codegen/textual/ebnfInverse.ts` (renumbered comments and messages), `docs/prompts/claude_2026-12-15_1025_prompt_ebnf_silent_drop_and_rows.md` (Status, renumber line); this inbox and this prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Three conflicts as measured, none else. parseRows: 1070 rows (trunk 1063 + 7), R-TXT-120..127 once each, R-TXT-128 absent. Branch test cases moved to the trunk's inverseOf. Gates: typecheck 0; textual+opsem 2180 passed, the 5 requiredRepeats failures of the ticket with its numbers, no timeout; build 0. check:docs B red on entries of claude-code-log.md, maintenance.md, simulation.md, not touched here. Tip had moved by docs-only ded7b1e36, accepted. Rollback tag pre-ebnf-silent-drop.
**Prompt document name**: 2026-12-15 11:22

## 2026-12-15 — feat(codegen): EBNF group binding, plural table, default names, shorter print (P-2026-12-15-1235)
**Prompt**: `claude_2026-12-15_1235_prompt_ebnf_default_names_impl.md`: implement R-TXT-121 (group binding of one value on input), R-TXT-125 (frozen plural table), R-TXT-123 (a bare non-terminal binds its default feature name), R-TXT-124 (the print omits a binding its read gives back), one slice per commit, in `src/codegen/textual`.
**Files touched**: `939c1cdee` ebnfInverse.ts, ebnfDiagnostics.test.ts; `c06ab5336` pluralTable.ts (new), pluralTable.test.ts (new); `12afcc9a4` ebnfInverse.ts, pluralTable.ts, defaultNames.test.ts (new), ebnfDiagnostics.test.ts; `59376a5a3` concreteGrammar.ts, ebnfInverse.ts, and the tests annotations, blockTokens, cascade, defaultNames, ebnfParse, portLine, requiredParts, requiredRepeats, textual; this inbox and the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no (15 files, above five, all inside `frontend/src/codegen/textual/` as the prompt's DOVE names; listed in Files touched)
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Acceptance on 1353 texts: metamodel equal 1353/1353, no change; 674 print pairs, 437 bindings dropped (opsem 16, fixtures 421, seeds 0), bindings-stripped diff empty 674/674. Record equal 1347/1353: expr and tiny2 unbracketed print read the root prefix back as classCase lower, identical at 12afcc9a4, pre-existing. Gates: typecheck 0; textual+opsem 2197 passed, only the 5 known requiredRepeats reds, same values; build 0. Session cut twice at the context ceiling.
**Prompt document name**: 2026-12-15 12:35

**Ticket** (residues, outside scope): `ui/openTextualTab.tsx:478` compares the input with the metamodel's EBNF, now short, so an old explicit text shows an informational difference there. Defaulted features have no source-map occurrence until R-TXT-126. The seeds' feature pool never equals a default name, so the seeds exercise no dropped binding. `implies` pluralises to `implieses` (pinned in the table test, debatable). The unbracketed print of expr.ebnf and tiny2.ebnf loses the root's `calc`/`program` prefix keyword to `style.classCase: lower` on re-read (pre-existing at 12afcc9a4). A bare non-terminal no rule defines stays `unbound-rule`, not defaulted (no type to give it).

## 2026-12-15 — merge: ebnf-default-names-impl into alfonso-frontend-jjtl (P-2026-12-15-1345)
**Prompt**: `claude_2026-12-15_1345_prompt_merge_ebnf-default-names-impl.md`: merge `ebnf-default-names-impl` at `9282af9b4` into the trunk, `--no-ff`, in the shape of `ee111a4b4`; gates on the merged tree; check the register with `parseRows`.
**Files touched**: merge `0e58f6d94` (16 files of the branch, no conflict); this inbox and the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: No conflict, as merge-tree measured; merged tree equal to 9282af9b4 but for this prompt. parseRows: 1070 rows, R-TXT-121..127 once each, R-TXT-128 absent. Gates: typecheck 0; textual+opsem 69 files, 2196 passed, 3 skipped, only the 5 known requiredRepeats reds with the ticket's values, no timeout; build built. The branch's entry says 2197 passed on the same code: one test off, a count of its report. Rollback tag pre-ebnf-default-names.
**Prompt document name**: 2026-12-15 13:45

## 2026-12-15 — feat: EBNF default names in the source map, JjSem rewrite on rename, inlay hints
**Prompt**: `claude_2026-12-15_1355_prompt_ebnf_rename_jjsem_hints.md`: R-TXT-126 (defaulted features as `via: 'default'` occurrences; the Apply rewrites JjSem references to renamed features in the same undo step), R-TXT-127 (inlay hints, `(derived)` in the preview), the import diff modulo dropped bindings, default-name seeds.
**Files touched**: `0431153eb` ebnfInverse.ts, ebnfAnchors.ts; `003c4cb02` model/opsem/opsemRename.ts; `48da75215` ebnfSemantics.ts, ui/openTextualTab.tsx, ui/EbnfTab.tsx; `0f6f7cacb` ebnfHints.ts, ebnfDelta.ts, ui/textualMonaco.ts; `4a7083bf0` ebnfHints.ts, ui/openTextualTab.tsx; `0b8311721` concreteGrammar.ts, __tests__/defaultNameSeeds.ts; tests beside each; `b20308d5a` scripts/probe/ebnf-hints-jjsem-probe.ts; crops ebnf_inlay_hints.png, ebnf_jjsem_preview.png
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: Over five files (17 code files, 1 probe, 2 crops); outside textual/ and opsem/: the probe and the crops. concreteGrammar.ts fixed in slice 5 (two defaults of one rule kept bound). Gates on 0b8311721: typecheck 0, build 0, textual+opsem only the 5 known requiredRepeats reds (same values) plus timeouts green on rerun. Probe on port 3146, 10/10 PASS, 0 errors. Seeds kept apart from requiredRepeats' corpus; slice 2 written before its tests.
**Prompt document name**: 2026-12-15 13:55

**Ticket** (choices and residues to report): a default occurrence is rename evidence only with its rule's own rename. Class renames are not carried into JjSem (R-TXT-126 names features): `rule Decl ...` stays as written after a rule rename. Ambiguous JjSem references are skipped and listed in the preview. The `opsemRenamesOf` feature filter survives every test (no class rename in the plan test). The 1353-text round-trip script of P-2026-12-15-1235 was not rerun; the suite's corpus tests stand for it. Importing tiny2 reports a real difference at 3:31: `[":" type=Type_ (* 1 *)]` prints as `":" Type_`, also on base 06e30c8da (record behaviour, not this lane's).

## 2026-12-15 — merge: ebnf-rename-jjsem into alfonso-frontend-jjtl (P-2026-12-15-1525)
**Prompt**: `claude_2026-12-15_1525_prompt_merge_ebnf-rename-jjsem.md`: merge `ebnf-rename-jjsem` at `ab11c15c5` into the trunk, `--no-ff`, in the shape of `0e58f6d94`; gates on the merged tree; check the register with `parseRows`.
**Files touched**: merge `1f4586a8a` (22 files of the branch, no conflict); this inbox and the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: No conflict, as merge-tree measured. parseRows: 1071 rows, R-TXT-121..127 once each, R-TXT-128 absent. Gates: typecheck 0; textual+opsem 72 files, 2227 passed, 3 skipped, only the 5 known requiredRepeats reds with the ticket's values, no timeout; build built. The prompt put the 1345 merge on the trunk side: it is below the base 674084bb4; the trunk side took stacked-edges, harness-cost-reanalysis and harness-trunk-lock. Rollback tag pre-ebnf-rename-jjsem.
**Prompt document name**: 2026-12-15 15:25

## 2026-12-13 — fix(codegen): a call class with a name keyword keeps its name (P-2026-12-13-1650)
**Prompt**: `claude_2026-12-13_1650_prompt_forward_ebnf_call_name.md`: `layout: 'call'` with a name keyword printed `"A" "(" ")"`, the name lost; reproduce, find the cause, fix it; hard stop on the print if no rule decides it.
**Files touched**: `callNameKeyword.test.ts` (`4122b8931`), `concreteGrammar.ts` (`beeb249a8`), `docs/discovery/discovery_2026-12-13_forward_ebnf_call_name.md` (`d4611a68d`); this entry; the prompt's Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Cause in concreteGrammar.ts, not ebnfInverse.ts: the call branch returned before the name part. Hard stop, option A chosen (name part in the head), DOVE widened to concreteGrammar.ts by the ACK before the edit. Model text changes: A(3) becomes A called foo(3). 17 files alone before/after, same counts; requiredParts one load timeout, 21/21 alone; requiredRepeats 4 red on node 22 both sides, 27/27 on node 26. Seeds 115/135 not run here.
**Prompt document name**: 2026-12-13 16:50

## 2026-12-16 — merge: forward-ebnf-call-name takes alfonso-frontend-jjtl (P-2026-12-16-1621)
**Prompt**: `claude_2026-12-16_1621_prompt_forward-ebnf-call-name_take_trunk.md`: bring the trunk at `3c1917233` into `forward-ebnf-call-name`, one merge commit `--no-ff` (RC-14), union on the log inboxes, gates, hard stop for the GO.
**Files touched**: merge commit `d39688ecf` (parents `a8d960b7c`, `3c1917233`), union resolution of `docs/log-inbox/codegen.md`; this entry; the prompt's Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: 1 conflict, codegen.md, both sides append-only: trunk file then branch entry. Probes: 49 rows, 78 headings once; R-OPS-66 0. Gates: addonly, typecheck, typecheck:scripts, check:scripts PASS; hooks 1142/1142 = trunk; build built. Vitest 758 files, 18981 tests, 9 red: the trunk tip's 7 (requiredRepeats 5, dcnToEsm 2) plus 2 timeouts under load (cascade, lowerBound), green alone. check:docs 4/5, Check B red only on files equal to the trunk tip. GO by the chat.
**Prompt document name**: 2026-12-16 16:21

## 2026-12-16 — merge: forward-ebnf-call-name into alfonso-frontend-jjtl (P-2026-12-16-1659)
**Prompt**: `claude_2026-12-16_1659_prompt_merge_forward-ebnf-call-name.md`, a direct merge by `lane-run merge --direct`, no session: `forward-ebnf-call-name` at `abfe766c4` into `alfonso-frontend-jjtl`, merge base `3c1917233`, 7 commits on the branch side.
**Files touched**: merge `c1e38763c`: 5 files from the branch side (`docs/discovery/discovery_2026-12-13_forward_ebnf_call_name.md`, `docs/log-inbox/codegen.md`, `docs/prompts/claude_2026-12-16_1621_prompt_forward-ebnf-call-name_take_trunk.md`, `frontend/src/codegen/textual/__tests__/callNameKeyword.test.ts`, `frontend/src/codegen/textual/concreteGrammar.ts`); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `c1e38763c` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 18981 tests in 758 files, scope full, 0 red at import, hooks 1142; 10 failed; inherited red: src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/lowerBound.test.ts, src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: codegen text only, no visual surface; the chat read the gate logs: vitest after equals before plus the branch tests, push done
**Notes**: Rollback tag `pre-forward-ebnf-call-name` on `3c1917233` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1659/result.json`.
**Prompt document name**: 2026-12-16 16:59

## 2026-12-16 — feat: a separator between contained objects (P-2026-12-16-1708)
**Prompt**: `claude_2026-12-16_1708_prompt_ebnf_contained_separator.md` Phase 2 after the chat's GO: `stmts+=Stmt_ {";" stmts+=Stmt_}` for contained objects, import with no issue, parser and printer with the separator between objects, Pascal else to the nearest if. Continued after a context ceiling (handoff a46995fc).
**Files touched**: `69d1f8e94`: textual/annotations.ts, concreteGrammar.ts, ebnfInverse.ts, parser.ts, printer.ts, styleCheck.ts, __tests__/containedSeparator.test.ts (new), __tests__/lowerBound.test.ts; docs/decisions.md (R-TXT-128..130), this inbox, the prompt's Status
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: yes
**Layer Impact Report**: not-required
**Smoke visivo**: non applicabile
**Notes**: Over five files (8 code). lowerBound.test.ts is outside the nine: it pinned the dangling else as an LL(1) error, now a notice (R-TXT-130); one assertion changed. Gates: typecheck 0, build 0, textual 61 files with only the 5 known requiredRepeats reds (same values on the base), cascade alone green, opsem 371/371, 2 mutants red then reverted. T 1.7-3.6 s vs N 2.2-3.5 s, one process. Test grammar puts Type_ before Stmt_ (first-use order).
**Prompt document name**: 2026-12-16 17:08

**Ticket** (dangling else, print loss): the printer does not guard an outer `else` over an inner `if` without one. Smallest model: outer If with `else` set and `then` an If without `else`, i.e. `if b then (if c then x := 1) else x := 2`; it prints `if b then if c then x := 1 else x := 2`, which reads the else into the inner if. No channel reports it (printTextModel's `unprinted` is grouping-only). **Ticket** (keywords against names, Q5): outside separated lists a keyword of the grammar can be read as a name: with `Assign` listed first in `Stmt_`, `if`, `while`, `for` read as variable names (`parser.ts` `alts.find(can)`); the grammars keep `Assign` last. A lane of its own.

## 2026-12-16 — merge: ebnf-contained-separator takes alfonso-frontend-jjtl (P-2026-12-16-1834)
**Prompt**: `claude_2026-12-16_1834_prompt_ebnf-contained-separator_take_trunk.md`: bring the trunk at `d8278ddfc` into `ebnf-contained-separator`, one merge commit `--no-ff` (RC-14), union on the log inboxes, gates, hard stop for the GO.
**Files touched**: merge commit `9e52faf03` (parents `94a2060eb`, `d8278ddfc`), union resolution of `docs/log-inbox/codegen.md`; this entry; the prompt's Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: no visual surface (grammar, parser, printer, check); the chat read the diff of 1708 and the gates
**Notes**: 1 conflict, codegen.md, both sides append-only: trunk entries then branch entry. Probes: R-TXT-128..130 once, R-TXT-131 0, 4 headings once. Gates: addonly, typecheck, typecheck:scripts, check:scripts PASS; hooks 1142 = trunk; build 0. Vitest 759 files, 18991 = 18981 + 10 branch; red cascade, requiredRepeats, dcnToEsm, a subset of the tip's 6 (load ~40). check:docs B only, as tip. Trunk moved to dccf501ec mid-session; d8278ddfc merged. Untracked vitest cache left.
**Prompt document name**: 2026-12-16 18:34

## 2026-12-16 — merge: ebnf-contained-separator into alfonso-frontend-jjtl (P-2026-12-16-1941)
**Prompt**: `claude_2026-12-16_1941_prompt_merge_ebnf-contained-separator.md`, a direct merge by `lane-run merge --direct`, no session: `ebnf-contained-separator` at `c90199a30` into `alfonso-frontend-jjtl`, merge base `d8278ddfc`, 8 commits on the branch side.
**Files touched**: merge `8388054b9`: 15 files from the branch side (`docs/decisions.md`, `docs/discovery/discovery_2026-12-16_ebnf_contained_separator.md`, `docs/discovery/harness/probe_2026-12-16_ebnf_contained_separator.test.ts`, `docs/discovery/index/discovery_2026-12-16_ebnf_contained_separator.jsonl`, `docs/log-inbox/codegen.md`, `docs/prompts/claude_2026-12-16_1708_prompt_ebnf_contained_separator.md`, `docs/prompts/claude_2026-12-16_1834_prompt_ebnf-contained-separator_take_trunk.md`, `frontend/src/codegen/textual/__tests__/containedSeparator.test.ts`, and 7 more); this commit: this entry and the Status of the prompt file.
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no. Gates on `8388054b9` in the worker: typecheck 0 errors, the receiving tip's set; typecheck:scripts exit 0; vitest 19009 tests in 761 files, scope full, 0 red at import, hooks 1148; 9 failed; inherited red: src/codegen/textual/__tests__/cascade.test.ts, src/codegen/textual/__tests__/requiredRepeats.test.ts, src/model/dcn/__tests__/dcnToEsm.test.ts; new red: src/codegen/textual/__tests__/ebnfDelta.test.ts; not as expected: src/api/__tests__/projectsEmptyState.test.ts, src/jjtl/__tests__/let-prompt-bug.test.ts, src/jjtl/__tests__/parser-fixes.test.ts; rerun at load 8.16 after 180 s waiting for the load, 99.33/41.84 during the after-suite, under the tree lock and the suite slot: src/api/__tests__/projectsEmptyState.test.ts, src/codegen/textual/__tests__/ebnfDelta.test.ts, src/jjtl/__tests__/let-prompt-bug.test.ts, src/jjtl/__tests__/parser-fixes.test.ts green alone; build exit 0; check:docs exit 1; inherited: B; check:agents exit 0; check:scripts exit 0; check:addonly exit 0.
**Out-of-scope changes**: no
**Layer Impact Report**: not-required
**Smoke visivo**: passato — chat, unattended: passed, chat C-2026-12-16-1112, unattended: no visual surface (grammar, parser, printer, check); the chat read the diff; gates green, ebnfDelta timed out under load and is green alone; Pascal-0 in the app is the next lane
**Notes**: Rollback tag `pre-ebnf-contained-separator` on `88e0103c7` (RC-31). Union: none. Worker and gates: `~/.jjodel-lanes/P-2026-12-16-1941/result.json`. rerun: `src/api/__tests__/projectsEmptyState.test.ts`, `src/codegen/textual/__tests__/ebnfDelta.test.ts`, `src/jjtl/__tests__/let-prompt-bug.test.ts`, `src/jjtl/__tests__/parser-fixes.test.ts` (green alone, RC-57).
**Prompt document name**: 2026-12-16 19:41
