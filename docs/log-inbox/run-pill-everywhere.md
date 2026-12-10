# log-inbox — lane «run-pill-everywhere»

Entries written by the run-pill-everywhere lane while sessions share this tree (P9, parallel lanes).
Whoever closes the batch moves them into `docs/claude-code-log.md` **verbatim and in this order**
(RC-12) and empties this file. The active log is not touched by this lane.

---

## 2026-12-10 — feat: run pill in every tab, derivations to the navigator (S4)
**Prompt**: P-2026-12-10-1731, slice S4: Simulation pill in the M1 Text tab; pill execution only (roles card to the Semantics layer, no pill on metamodel canvases, verbs disabled with reason); Export to nuXmv and generators to the navigator, Code pill removed; S2 ticket on stale status lines closed. Two-phase, GO «all ten answers as recommended» (chat C-2026-12-10-1315).
**Files touched**: a756ceba2 docs/discovery/discovery_2026-12-10_run_pill_everywhere.md; 81fff9605 TextualTab.tsx, openTextualTab.tsx, languageNavigate.ts, __tests__/languageNavigate.test.ts, EditorV2.tsx, LanguageChip.tsx, LanguageChip.scss, sim/SimulationPanel.tsx, sim/SimVerifyList.tsx, sim/nuxmvClient.ts, sim/simRunState.ts, sim/__tests__/simRunState.test.ts, sim/simulation-panel.scss, sim/simSmvExport.ts (new), events/registry.ts, Navbar.tsx; this commit docs/log-inbox/run-pill-everywhere.md, prompt Status line
**Outcome**: ✅ completed
**Corregge**: —
**Causa**: —
**Regressions**: no
**Out-of-scope changes**: no (16 code files, above five: the list of report §5 approved in Phase 1, Q10, listed in Files touched)
**Layer Impact Report**: not-required
**Smoke visivo**: passato
**Notes**: typecheck 0, build 0. Full test: 11 failures in 5 files, the same set as base a756ceba2 (diffed), +9 new passing. Probe ALL GREEN 25, 0 page errors; crops in ~/.jjodel-lanes/P-2026-12-10-1731/shots. useSimRun subscription not exercised in the node bench (renderToString), covered by the smoke. Q9 inspector/board cards in the Text host not exercised: gcd has no board. R-SIM-36 not amended.
**Prompt document name**: 2026-12-10 17:31

## 2026-12-10 — ticket: «Edit semantics…» request outlives its click
**Ticket**: «Edit semantics…» of the roles card is unchanged by S4 (Q8) and still opens a model Text tab in Semantics mode. When no Text tab of the model is mounted, openSemantics (openTextualTab.tsx) keeps the request pending and the tab picks it up whenever it later mounts: a model Text tab opened minutes after the click comes up in Semantics, its text and pill hidden. Measured in the S4 probe (T4, mode «Semantics» before any run). Decide whether the pending request should expire, and whether «Edit semantics…» should open the language tab now that the roles card lives there.
**Priority**: medium
**Found in**: P-2026-12-10-1731
**Detail**: docs/discovery/discovery_2026-12-10_run_pill_everywhere.md

## 2026-12-10 — ticket: tip gates red at a756ceba2 (tests and codegen-lazy)
**Ticket**: Measured on the base a756ceba2 in a temporary worktree, identical on the S4 tree: npm run test fails 11 tests in 5 files (cascade, ebnfDelta, lowerBound, dataManagerPicker, dcnToEsm; ebnfDelta and lowerBound are 15 s timeouts under full-suite load that pass in isolation), and check:codegen-lazy exits 1, off and on clauses failing on src/codegen/textual/ebnfDrafts.ts in the eager closure. Not introduced by S4; the trunk owes a lane.
**Priority**: high
**Found in**: P-2026-12-10-1731
