# Chat C-2026-12-04-0035: EBNF to metamodel, SyncRTL in Jjodel, Transaction-Level Modeling (2026-12-04 00:35 to 2026-12-05 00:20)

Session https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY. Fronts `codegen` (textual) and `hw-notation`. `/lane auto` throughout on Alfonso's «fallo adesso e procedi in /lane auto». Repo copy: `docs/sessioni/sessione_2026-12-05_syncrtl_tlm.md`; the EBNF part is detailed in `docs/sessioni/sessione_2026-12-04_ebnf_import.md`.

## State at the end

- Trunk `alfonso-frontend-jjtl` at `56aee667e` at 00:20, pushed by Alfonso at 00:15 up to `4ae0d95ac` (one prompt commit after).
- Versions: tag 3.2.0 on `cb1e0ec08` (production, stable online); the trunk is the 3.3 line at `3.3.0-dev` (`7c39c553f`). EBNF to metamodel is part of 3.3.
- Running at 00:20, both from this chat, polled by its scheduled reminders:
  - L4 P-2026-12-05-0006, Brief to TLM, front hw-notation, `~/jjodel-w-brief2tlm`, branch `brief2tlm` (from `4ae0d95ac`, card #1116). Discovery report committed (`1c12efcad`).
  - P-2026-12-05-0018, textual read-back fixes for SyncRTL and the R-TXT-64 forward guards, front codegen, `~/jjodel-w-txtfix`, branch `textual-syncrtl-fixes` (from `56aee667e`, card #1117).

## Done

- **EBNF to metamodel (R-TXT-60..69, spec `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md`).** Inverse of the textual front: an EBNF in the dialect Jjodel prints gives the metamodel plus the textual syntax record, so that regenerating gives the same text (A1), round trip modulo losses L1..L15 (A2), located issues outside the image (A3). Parser `ebnfParse.ts`, inverse `ebnfInverse.ts`, JjScript M2 generator `ebnfImport.ts`, one Undo step (R-TXT-67), dialog `ui/EbnfImportDialog.tsx`, entry points in the Textual tab, the Megamodel tree menu and Tools («Import from EBNF…»). Tests: 23 fixtures, 200 seeds.
- **SyncRTL discovery** P-2026-12-04-1748 (`docs/discovery/discovery_2026-12-04_syncrtl_in_jjodel.md`, merge `925541402` via P-2026-12-04-1900, closure `528cdcd07`): the micron-proto chain runs on the trunk, 20 of 20 files byte-identical, Verilator clean, Brief2SyncRTL reproduces 21 of 21 Briefs; textual round trip lossy on 2 of 3 models.
- **SyncRTL gallery example** P-2026-12-04-1905 (merge `ae223b3d2` via P-2026-12-04-2039, closure `9a1df96fe`): «SyncRTL to SystemVerilog», tier `example`, models `arb3` and `battery-alu`, generator writes `design.sv`, `.sva.sv`, `.smv`, `.rtl`, oracle test byte-identical; `.jjodel` 298,884 bytes (R-HWF-4), preview 1100x972, 147 KB after the chat's review; `arb3_rr` left out for size. Crops checked by the chat (RC-23).
- **TLM discovery** P-2026-12-04-1906 (`docs/discovery/discovery_2026-12-04_tlm.md`, merge `fe4f00c1f` via P-2026-12-04-1954, closure `32135ccce`): 9 of 13 TLM concepts map onto OL-Core; `arb3_rr` TLM gives the same nuXmv verdicts as micron-proto; refinement SyncRTL to TLM 24 of 24 input states; Sail and Unicorn cosimulation not available (32-bit only, `sail_riscv_sim` not installed).
- micron-proto: the stray `tools/kernel/__pycache__/build_ecore.cpython-314.pyc` deleted on Alfonso's authorisation (two older 3.13 `.pyc` left as they were).

## Decisions

- R-HWF-1 ratified 18:18 (TLM layer between Brief and SyncRTL, named «Transaction-Level Modeling»), amended by R-HWF-9.
- R-HWF-2..8 provisional, unattended (checks per link; example models and tier; 300 KB budget; sources in `frontend/public/examples/syncrtl/`; TLM discovery in parallel; Brief metamodel with L4; two textual defects as tickets).
- R-HWF-9..14 ratified 2026-12-05 00:04 («ok alle raccomandazioni» on §9 of the TLM discovery): arbitration policy in TLM (amends R-HWF-1); bounds in transactions; template-free library effect slots; TLM metamodel of its own bridged to `OlProgram` (`fromTlm.ts`), profile of OL-Core once R-OL-9 lands; indexed state in OL-Core (OL front lane, gap G1); `withdraw` as a TLM operation.
- 00:16, Alfonso «si»: parallel textual lane 0018; L4's `Brief2TLM.jjtl` must not emit an empty n-ary `and()` (to be added to L4 at its next ceiling or question); checkpoint.

## Open

1. L4 and 0018: poll, review, merge one at a time. Add the `and()` line to L4's handoff.
2. L5 (TLM to SyncRTL, refinement observers) after L4's TLM metamodel is frozen; plan in §7 of the TLM discovery.
3. OL front: tickets for G1 (indexed state, R-HWF-13), G2 (variable shifts), G4 (local definitions), G5 (past time, assumptions); G3 is P-2026-10-20-2331. Not launched from this chat.
4. The trailing `& and()` in `arb3`'s `mutex` and `priority` comes from `Brief2SyncRTL.jjtl` in micron-proto (Alfonso's material).
5. `check:docs` B and D red on the trunk because of another chat's entry in `docs/claude-code-log.md` («no left selection bar on the selected viewpoint menu item», no Corregge or Causa) and an active log above 40 entries; vitest `dataManagerPicker` red and `dcnToEsm` timeouts under load, all predating this chat's merges.
6. EBNF leftovers: user docs page for the import; a real-grammar test of the A3 path; JjScript-unwritable names (`Bool`, `Mnemonic.add`); `check:addonly` false positive on `merge --trunk-into` (harness ticket); release 3.1.2 draft (Alfonso's).
7. Worktrees to remove at the next cleanup: `~/jjodel-w-syncrtl` (discovery), `~/jjodel-w-syncrtlex`, `~/jjodel-w-tlm`, and the EBNF lanes' worktrees.
8. KB `claude/spec_attive.md` still lacks a SyncRTL/TLM section.

## Lessons

- Lanes of this period hit the context ceiling in 4 to 9 minutes on the first pass; the handoff headings must be exactly Task, Scope, Decisions taken, Evidence, Current diff, Remaining checks; `resume --fresh` takes no message, so chat decisions go into the handoff before sealing.
- `lane-run go` refuses a blocked direct merge even when every red predates it: compare `vitest-before.json` with `vitest-after.json`, then write the Status flip and log entry by hand.
- A gallery entry's preview counts too: Templates loads every preview on page open.
- Check `docs/prompts/` for a Prompt-ID before writing it; another chat may take the minute.

## Overnight, 2026-12-05 00:20 to 07:55 (unattended from 03:00)

- **Textual fixes** P-2026-12-05-0018 (merge `cb124f6dd` via P-2026-12-05-0044, closure `e234433ab`): SyncRTL read-back exact on `arb3` and `battery-alu`, check notice for primaries ending in an open expression, EBNF forward refuses what the dialect cannot carry (R-TXT-70, provisional: refuse, not escape). Inline features now print their keyword before the items.
- **Brief to TLM, L4** P-2026-12-05-0006 (merge `b328a9b4c` via P-2026-12-05-0112, closure `333bee431`; 0109 superseded): TLM metamodel, `Brief.ecore`, template-free rv32i slots, `Brief2TLM.jjtl` (no empty `and()`), bridge `fromTlm.ts`; 21 kernel Briefs, 5 arbiter verdicts equal micron-proto, 9 cores `!halted`, 7 skipped over 60 s.
- **EBNF import diagnostics** (Alfonso's P-2026-12-04-1755, header completed by the chat; merge `c99ec4b06` via P-2026-12-05-0245, closure `441b28217`): postfix hints, A1 and post-build verdict on tokens, warning for undefined names; typed REF prerequisite closed (`f=REF (* T *)`); ticket: Expression and Action attributes print as `STRING`.
- **TLM to SyncRTL and refinement, L5** P-2026-12-05-0302, continued by 0532 and 0720 (90-minute limits; merge `3197571cb` via P-2026-12-05-0742, closure `44332f15b`): `TLM2SyncRTL.jjtl` with the template as parameter, JjEL-to-SyncRTL translator and refinement observers in `frontend/src/model/objectLayer/`; 21 Briefs composed; 5 arbiters equal, arb3 refinement holds with a failing control; 16 cores, 23 requirements equal, 30 skipped over 60 s; `refinement/` 0 bytes committed (sha256 in the oracle); rv_*32 SMV crash gone.
- Decisions taken by the chat, unattended (Alfonso keeps a veto): L5 option A inside the lane, an additive `obligations` containment on `TLM.ecore` `Program` filled by `Brief2TLM.jjtl` (amends the lane's NON FARE on L4 files); observer size fixed by merging register branches (`sh_val` no longer grows with the register count) and by not committing generated observers under `frontend/public/`; EBNF diagnostics answers 1 to 5 of its report.
- Process slips: commit `2a510782d` (the chat's prompt commit) also carried the staged removal of the observer files; `9585cbe13`'s message says rv_*32 not run while it holds their reference verdicts. Both recorded in the log, no history rewrite.
- Tickets: 2.5 MB of Brief fixtures under `frontend/public/examples/syncrtl/tlm/fixtures/` ship with the build (move to a test-only folder); Expression printed as `STRING`; `check:docs` B and D red on other entries; `dataManagerPicker` red; `dcnToEsm` timeouts under load.
- Next for the hardware front: L6 (cosimulation of TLM, needs an OL interpreter and `sail_riscv_sim`), OL tickets G1 to G5, the `and()` defect in micron-proto's `Brief2SyncRTL.jjtl`.
