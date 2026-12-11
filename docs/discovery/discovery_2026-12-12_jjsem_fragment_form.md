# Discovery: the fragment form of JjSem and its editing

Prompt: P-2026-12-12-0036 (chat C-2026-12-10-2336). Lane: full, Phase 1, read-only. Front: object-layer.
Depends on P-2026-12-10-2351 (Fragments view, `d2f90c385`). Base: `5960d2283`.

Evidence tags: **read** (seen in the code or a document, cited `file:line`), **measured** (run, with the command),
**worked** (derived by hand on paper, not run).

## 0. Answer in brief

(to be filled at the end)

## 1. Files read

| File | Lines |
|---|---|
| `CLAUDE.md` | all (system context) |
| `docs/log-inbox/object-layer.md` | 189-262 |
| `docs/decisions.md` | 8866-8918 (R-OPS-1..24) |
| `docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md` | headings; 60-152 (§3, §4) |
| `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md` | headings; 18-147 (§2-§4.1) |
| `frontend/src/model/opsem/opsemTypes.ts` | 1-112 (all) |
| `frontend/src/model/opsem/opsemParse.ts` | 1-351 (all) |
| `frontend/src/model/opsem/opsemCompile.ts` | 1-802 (all) |
| `frontend/src/model/opsem/opsemCheck.ts` | 1-235 (all) |
| `frontend/src/model/opsem/opsemModel.ts` | 1-95 (all) |
| `frontend/src/model/opsem/opsemFragments.ts` | 1-583 (all) |
| `frontend/src/model/opsem/opsemGraph.ts` | 1-145 (all) |
| `frontend/src/model/opsem/__tests__/opsemFragments.test.ts` | 1-184 (all) |
| `frontend/src/model/opsem/__tests__/fixtures/tiny2/` | `tiny2.opsem` 1-21, `tiny2.ebnf` 1-21, `gcd2.tiny` 1-10 |
| `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` | outline grep; 440-519 |
| `frontend/src/codegen/textual/ui/TextualTab.tsx` | grep window; 3076-3315 (`SemanticsEditor`) |
| `frontend/src/codegen/textual/ui/opsemMonaco.ts` | outline grep |

## 2. Q1 Syntax

(pending)

## 3. Q2 Desugaring

(pending)

## 4. Q3 Lists

(pending)

## 5. Q4 Named exits

(pending)

## 6. Q5 The evaluation node

(pending)

## 7. Q6 Editing as text patches

(pending)

## 8. Q7 Sharing

(pending)

## 9. Q8 Code

(pending)

## 10. Q9 Risks and questions for Alfonso

(pending)
