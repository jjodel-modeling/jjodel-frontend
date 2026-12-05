# Chat C-2026-12-05-0140: Tiny from EBNF, operational semantics rules, Tiny running in the simulator (2026-12-05 01:40 to 07:00)

Session https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi. Fronts `object-layer`, `simulator`, `codegen` (textual). From 02:07 Alfonso suspended every rule for the night (ownership of R-SIM included) and delegated the UI choices; the chat ran `/lane auto` and adopted every `Recommended:`. Every decision taken tonight is provisional until ratified.

## State at the end

- Trunk `alfonso-frontend-jjtl` at `9f35ae5d0` (merge of `sim-opsem-d4`, P-2026-12-05-0652) plus this checkpoint commit. Not pushed.
- Known reds on the tip, none from this chat: vitest `dataManagerPicker` NAV2 and two `dcnToEsm` R-DCN-72 tests; `check:docs` B and D (active log 42 entries > 40, two 2026-12-04 entries without fields); `check:addonly` on trunk commit `441b28217` (another chat rewrote the 0044 entry of `docs/log-inbox/codegen.md` without a Log-Repair trailer).

## Done

- **Tiny grammar.** `tiny.ebnf` generated with the trunk's own printer, checked with `inverseEbnf` (A1), `metamodelScript`, `checkStyle` and `parseText`: one style warning left (`Assign.target`, real ambiguity with unreserved keywords). Types `bool` and `lo..hi` with optional initial; no boolean literals (they collide with `VarRef`).
- **Operational semantics rules (R-OPS-1..12, provisional).** Memo `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md`; module `frontend/src/model/opsem/` (parser, checker, `entry`/`next` attributes, structural `eval`, guarded rules, compiler to `OlProgram`); Tiny `gcd`: 16 states equal to the nucleus by hash, `F (pc = done & a = b)` true, without initials 1504 states and false with the counterexample replayed; memo §7 model found not to load in nuXmv as written (range check on `a - b`). Merge `a8d2eab04`; OPS-9 placeholder removed and trunk typecheck repaired in `222971379`.
- **R-OL-20, R-OL-21** (free initials, `terminatedWhen`) in the OL back end, `cb6787fc2`.
- **OL nucleus** (R-OL-22): a `SimNucleus` over `OlFlatProgram`, test helper `olStep` routed through it, `HaltReason` `ol-halt`. `17e212547`.
- **Profile «Operational semantics»** (R-SIM-152): shape `opsem`, zero roles, card in the roles modal, event `jjodel:open-semantics`. `74dad43e7`.
- **Semantics mode of the Text tab:** Monaco, markers from `lintOpsem`, problems list, key `textSemantics`, listener in `Navbar.tsx`. `ae79599ec`.
- **OL run in the panel** (R-SIM-153): Reset compiles the semantics on the model, «At» chip, pinned variables, «Initial values» dialog, Terminated; gcd ends at step 7 with a = b = 4. `cf06b7474`.
- **D4 pure part** (R-SIM-154): `counterexample.ts`, `olSmvExport.ts`, `ScenarioRecord.initial` and `.loop`. `bc5c90a0e`; header of R-SIM-154 made parseable by the chat in `8392cbdf6`.
- **Run on the text:** current statement lit, values inline, step back followed, Text tab opened beside the canvas. `f317fe461`.
- **D4 in the panel:** «Export to nuXmv…», «Load counterexample…», replay from `initial`, loop marker. `9f35ae5d0`.

## Questions for Alfonso (recommendations in brackets)

1. Ratify R-OPS-1..12 of the opsem memo [ratify; OPS-9 already removed].
2. Ratify R-SIM-152, R-SIM-153, R-SIM-154 [ratify; the simulator owner chat to be informed].
3. Key `textSemantics` for the semantics text [keep].
4. Listener of `jjodel:open-semantics` in `Navbar.tsx` because the textual code is lazy [keep].
5. Files outside DOVE in L2, L5, L6b (`SimulationPanel.tsx`, `SimInspector.tsx`, `simulation-panel.scss`, `Navbar.tsx`) [accept, recorded in the log entries].
6. `441b28217`: exempt in `KNOWN_REPAIRS` or revert [exempt with its reason; it is another chat's commit].
7. Merge 0315 was resolved by the chat although its typecheck error was new [acknowledged; fixed by 0326/0341 within 30 minutes].
8. Inverse EBNF bug: an inline containment with a word keyword inside a block class prints but is read back as `layout: line` (A1 fails) [open a ticket on the codegen front].
9. Canvas ring on the current statement: unit-tested only, `gcd`'s canvas has no statement nodes [check by hand on a viewpoint with statement nodes].
10. Layout tickets noted by L6b: raw `s_…` pc name in the inspector, «Code» button covering Scenarios, panel header clipped at 1600 px with the Text tab beside [three tickets on the simulator front].
11. Log rotation (`docs/claude-code-log.md` at 42 entries) [an exclusive docs lane].
12. Push of the trunk [after your visual check on 3001].

### Answers

Alfonso 2026-12-05 14:58 «ok alle raccomandazioni» (chat C-2026-12-04-0035), registered by P-2026-12-05-1500; questions 9 and 12 stay with him.

- 1. Ratified 2026-12-05 14:58: R-OPS-1..8 and R-OPS-10..12 carry the ratified header in `docs/decisions.md`; R-OPS-9 is left as written, not ratified and not renumbered, its placeholder already removed by P-2026-12-05-0326.
- 2. Ratified 2026-12-05 14:58: R-SIM-152, R-SIM-153, R-SIM-154; the simulator owner chat is to be informed.
- 3. Key `textSemantics`: accepted 2026-12-05 14:58.
- 4. Listener of `jjodel:open-semantics` in `Navbar.tsx`: accepted 2026-12-05 14:58.
- 5. Files outside DOVE in L2, L5, L6b: accepted 2026-12-05 14:58.
- 6. `441b28217` exempted in `KNOWN_REPAIRS` of `frontend/scripts/gates/check-addonly.ts`, as a known repair of `e234433ab`: see the `chore:` commit of P-2026-12-05-1500.
- 7. Merge 0315: accepted 2026-12-05 14:58 (acknowledged).
- 8. Ticket on the codegen front: issue #1136, `docs/log-inbox/codegen.md`.
- 10. Three tickets on the simulator front: issues #1137 (raw `s_…` pc name), #1138 (Code button over Scenarios), #1139 (header clipped at 1600 px), `docs/log-inbox/simulation.md`.
- 11. Log rotated by P-2026-12-05-1500: three oldest entries moved to `docs/claude-code-log-archive.md`.

## Prompts generated

P-2026-12-05-0215 (opsem rules, done), 0216 (simulator discovery, done), 0228 (R-OL-20/21, done), 0229 (profile, done), 0253 (OL nucleus, done), 0326 (OPS-9 removal, done), 0343 (Semantics mode, done), 0426 (panel, done), 0450 (D4 pure, done), 0522 (text run, done), 0615 (D4 panel, done); merges 0227, 0305, 0315, 0324, 0341, 0357 (take trunk), 0417, 0425, 0521, 0531, 0552 (take trunk), 0614, 0652.

## Chronology

01:40 Tiny grammar requested; generated and verified on the trunk. 01:49-01:55 style warnings removed (Assign keyword `set`, conditions in braces), program fixed. 02:00-02:05 discussion: extend the STC or map to OL-Core; Alfonso proposed a small-step meta-language or a lambda core; the chat argued for small-step restricted to positions. 02:07 rules suspended. 02:15 to 06:53 eleven lanes and thirteen merges in `/lane auto`, with frequent context ceilings handled by sealed handoffs and fresh sessions.
