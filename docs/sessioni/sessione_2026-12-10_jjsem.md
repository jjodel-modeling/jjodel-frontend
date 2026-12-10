# Chat C-2026-12-05-2244: JjSem, EBNF text as master, the Model view (2026-12-05 22:44 to 2026-12-10 23:35)

Session https://claude.ai/code/session_01DQt9R4wYKdtEUaEdmgoss1. Fronts `object-layer` (opsem) and `codegen` (textual). Lanes in `/lane auto`.

## State at the end

- Trunk `alfonso-frontend-jjtl` and origin at `cc4d98b38` (pushed by the chat at 23:08 on Alfonso's yes), plus this checkpoint commit, not pushed.
- The Model view of a JjSem semantics is on the trunk: merge `cc4d98b38` of branch `jjsem-model-view` (slice 1, P-2026-12-10-2045), rollback tag `pre-merge-jjsem-model-view-2026-12-10`. Typecheck green after the merge.
- Worktrees to remove at the next cleanup: `~/jjodel-w-jjsemfrag`, `~/jjodel-w-jjsemmodel`.
- Demo project «JjSem demo gcd2» on `localhost:3001`, in the profile of the desktop app's built-in browser only (not in Chrome).
- Mockup canvas «JjSem visual control flow» (https://claude.ai/artifact/AXx37Ntzr4DQrLsvksSUUW): While fragment with numbered links to the text; Assign, Block, If fragments; Model view on gcd2.

## Decisions

- Alfonso 2026-12-05 22:50: the meta-language of the operational semantics is named **JjSem** in public; `opsem` stays the module and profile identifier (`model/opsem`, `lintOpsem`, `textSemantics`).
- Alfonso 2026-12-05 23:26: reading of «master» in the EBNF amendment. The metamodel is the semantic source of truth (identity, conformance of M1 models, viewpoints, profile, JjSem texts); the EBNF text is master of its own form only (layout, comments, rule order, aliases). An edit to the text is an operation on the metamodel, computed as a delta and applied as operations (R-TXT-77). Written as a paragraph at the end of §1 of the amendment spec.
- Alfonso 2026-12-10 20:38 «ok alle raccomandazioni»: R-OPS-13..20 (`249d9c0e4`). Model view first, Fragments second with a cross-check test; dashed edges from every non-block attribute whose values are positions, no name normative; coinciding dashed edges hidden in Model; draft while no run lives, stored text while one lives; dedicated SVG view with dagre, lazy; selector Text / Fragments / Model on the head row of `SemanticsEditor`; residue labels in Model, source guard in Fragments; optional spans and `statics` in the opsem core.
- Alfonso 2026-12-10 22:43: fix the unreadable graph before merging (graph takes the editor column, fit, wheel zoom, drag pan).

## Done

- **Amendment spec** `docs/spec/claude_spec_2026-12-05_ebnf_text_as_master.md` (R-TXT-72..79, draft), committed by this chat from the file of chat «EBNF e metamodello MM» with the 23:26 reading added; link line in the 2026-12-04 import spec (`eb8f09171`, pushed).
- **Discovery** P-2026-12-05-2330 (delta from an edited EBNF text to the metamodel, R-TXT-77): prompt committed `e40313c0f`, cites R-TXT-77 after the renumbering. Not launched.
- **Discovery** P-2026-12-10-1900 (Fragments and Model views of JjSem): done in 5 minutes, merged `1ed8f7d4b`. Findings: rule instances survive `compileOpsem`, evaluated `entry`/`next` do not (private memo); no source spans with an end, a binary guard's `at` is its operator; `entry` and `next` are names chosen by the semantics, not keywords; fragments are derivable without an M1 model for Tiny (Montages convention: the parent wires the child's exit).
- **Slice 1** P-2026-12-10-2045 (Model view): `opsemGraph.ts` (pure), `OpsemGraphView.tsx`/`.scss` (SVG plus dagre, own 7.8 kB chunk), optional spans in `opsemTypes.ts`/`opsemParse.ts`, `statics` and an infix printer in `opsemCompile.ts`, selector in `TextualTab.tsx`. The test checks the full gcd2 table (7 nodes, 8 solid edges, 6 dashed of which 3 hidden: `w→done`, `a1→w`, `a2→w`); the discovery's «four of six coincide» was wrong. Fix `79b906573`: graph in the editor column, Fit button, zoom, pan. Two runs (context ceiling once, sealed handoff, `resume --fresh`), then the fix.

## Prompts

| Prompt-ID | What | Outcome |
|---|---|---|
| P-2026-12-05-2330 | discovery, delta from EBNF text to metamodel | to run |
| P-2026-12-10-1900 | discovery, Fragments and Model views | done, merged |
| P-2026-12-10-2045 | Model view, slice 1, plus graph fix | done, merged `cc4d98b38` |

## Open

1. **Slice 2**: Fragments (`opsemFragments.ts`, symbolic evaluator over classes; the cross-check test that composing the fragments over gcd2 gives the Model table exactly). Discovery §4 has the rule and Tiny worked out.
2. **Ticket**, Model view labels: `a := a - b` clipped at the left edge, `b := b - a` over the return edge, `!!(a == b)` over the edge to `done`; decide whether the infix printer simplifies `!!`.
3. **P-2026-12-05-2330** still to run; it depends on the amendment spec, now on the trunk.
4. Discovery report of 1900 lacks the `## 0. Answer in brief` heading P16 asks for (warning only).
5. JjSem open questions for the paper: the meta-language has no formal semantics of its own; only one language (Tiny) passes the oracle; the scope is languages with a positional control structure. Declarative finite-state languages need a pc-less form of rules (equations per metaclass compiled in Sync mode), which OL-Core already supports; languages with unbounded configurations stay out by construction.

## Structural notes

- JjSem pipeline: metamodel (EBNF or diagram) plus profile «Operational semantics» (shape `opsem`, zero roles) plus JjSem text plus M1 model, compiled by `model/opsem` to `OlProgram`, run by the OL nucleus and exported to `.smv` for nuXmv; counterexamples come back as scenarios.
- Closest precedent of JjSem is Montages (Kutter, Pierantonio): per-construct control-flow fragments with I/T and ASM actions. What is new is the restriction to positions with finite domains (compilable to a model checker) and the tie to the STC and to EBNF-defined metamodels.
- Lean was discussed: not as a replacement for JjSem, but for its metatheory (formal semantics of JjSem, lockstep simulation proof of the compiler to OL-Core), kept outside the product with differential tests on the fixtures; statements frozen in a `Spec.lean` under a deny rule, proofs delegable to lanes with `sorry` and axiom gates. Not started.
- The Model view reads the run through `getSimOlText(modelId)` on `useSimVersion()`; OL names are a function of M1 ids, so the view compiles on its own.

## Chronology

2026-12-05 evening: what opsem is, the architecture diagram, the name JjSem, profiles, EBNF as an alternative definition of the metamodel, the delta (state-based computation, span anchors for identity, operation-based application, co-evolution), the clash with the text-as-master draft of another chat resolved by the 23:26 reading, amendment and discovery prompt committed and pushed. 2026-12-10 morning: Lean for JjSem, transformations and generators, cost of the correctness proof, Claude in the proof loop. Afternoon: Tiny form 2 explained step by step, `done`, Xtext-style assignments, Montages as precedent, procedural versus declarative scope. Evening: mockups, discovery 1900, R-OPS-13..20, slice 1 with one context ceiling and one visual fix, merge and push, demo in the built-in browser.
