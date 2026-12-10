# Prompt for Claude Code: JjSem Model view, slice 1

Prompt-ID: P-2026-12-10-2045
Chat: C-2026-12-05-2244
Status: eseguito 2026-12-10 · lane object-layer · commit 3e230db05, crops docs/discovery/crops/jjsem_model_view_*.png
Lane: full (implementation, slice 1 of the Fragments and Model views)
Front: object-layer
Depends: P-2026-12-10-1900 (discovery merged as 1ed8f7d4b, decisions R-OPS-13..20 in 249d9c0e4)
Request: none (Alfonso's words kept locally by lane-run)

## COSA

Build the **Model view** of a JjSem semantics: a read-only graph of the positions `pc` walks on one M1 model, one node per position plus `done`, solid edges from rule instances, dashed edges from position-valued attributes, following the live OL run. First case: Tiny `gcd2`. Fragments are slice 2 and are out of scope here.

Ratified decisions that bind this lane (`docs/decisions.md`): R-OPS-13 (Model first), R-OPS-14 (dashed edges from every non-block attribute whose values are positions, labelled with the attribute name; no name normative), R-OPS-15 (a dashed edge that coincides with a solid one is hidden), R-OPS-16 (draft while no run lives, stored text while one lives, notice when they differ), R-OPS-17 (dedicated SVG view with `@dagrejs/dagre`, lazy behind the codegen flag), R-OPS-18 (Text / Fragments / Model selector on the head row of `SemanticsEditor`, both hosts; Model disabled with its reason in the language tab; Fragments shown disabled with «Coming in the next slice»), R-OPS-19 (Model labels: instantiated residue, source guard in the tooltip), R-OPS-20 (optional spans and `statics`, additive only).

Expected result on `gcd2` (discovery §3.5): nodes `w`, `i`, `b1`, `a1`, `b2`, `a2`, `done`, start on `w`. Solid edges: `w→i [!(a == b)]`, `w→done [!!(a == b)]` (print the residue as the printer gives it; do not simplify), `i→b1 [b < a]`, `i→b2 [!(b < a)]`, `b1→a1`, `a1→w` (writes `a := a - b`), `b2→a2`, `a2→w` (writes `b := b - a`). Dashed `next` edges: `w→done`, `i→w`, `b1→w`, `a1→w`, `b2→w`, `a2→w`; by R-OPS-15 the three that coincide with a solid edge (`w→done`, `a1→w`, `a2→w`) are hidden, so the view shows `i→w`, `b1→w`, `b2→w` dashed. The discovery says «four of the six coincide»: by this chat's count it is three; settle it from the code and report which. Check every edge against the table in a test.

## DOVE

List all touched files before editing (more than three). Expected, confirm in your first read:

1. `frontend/src/model/opsem/opsemTypes.ts`: optional `span?: { start: number; end: number }` on the `rule` declaration and `guardSpan?` likewise (offsets).
2. `frontend/src/model/opsem/opsemParse.ts`: record them from the head token and the token before `->` (discovery §3.1).
3. `frontend/src/model/opsem/opsemCompile.ts`: optional `statics?` on the result (for every position and every non-block `attr` applicable to its class, the value when it is a position or `done`; errors on a throwaway list, never in `diagnostics`, discovery §3.2); a short infix printer of `OpsemDyn` beside `opsemDynText` (`!`, `&`, `|`, minimal parentheses, bare attribute names).
4. `frontend/src/model/opsem/opsemGraph.ts` (new, pure): compile result plus spec to nodes and edges. The source of a solid edge is the `pc = <literal>` conjunct of its guard; a guard without exactly one such conjunct gives an edge with a ghost source, never a guess.
5. `frontend/src/model/opsem/__tests__/opsemGraph.test.ts` (new): the table above exactly; mutations killed on assertions (drop the conjunct extractor; invert the null of `following` on single-valued features; stop hiding coinciding dashed edges).
6. `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` and `OpsemGraphView.scss` (new): SVG plus dagre (`rankdir: TB`), styles from tokens; current `pc` node in the canvas accent (cyan) with the store beside the graph, read from `getSimOlText(modelId)` on `useSimVersion()`; hover on an edge highlights its rule span in Monaco and vice versa; residue as label, source guard as tooltip.
7. `frontend/src/codegen/textual/ui/TextualTab.tsx`: the selector on the head row of `SemanticsEditor`, the lazy import of the view, the Monaco decoration for the hovered span, the R-OPS-16 notice.

Out of scope: Fragments; `languageNavigate.ts`, `LanguageChip.tsx`, the run pill (P-2026-12-10-1731 is pending: if it has landed when you start, read its report and keep the selector clear of the pill's place); the simulator front (`simOlRuns.ts`, `simRunState.ts`, `simBridge.ts` are read, not edited); every critical-zone file.

## COME

- Read `CLAUDE.md`, `docs/claude-code-log.md`, the discovery report `docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md` and R-OPS-13..20 first. Verify every new identifier with a global grep before introducing it.
- Exported types grow by optional fields only. dagre is loaded only through the lazy view, never from the main chunk; check the build output for it.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, `npm run test` on `src/model/opsem` and `src/codegen/textual`. Pre-existing reds on the tip: note them, do not fix.
- Visual check on a probe at a free port (not 3000, 3001, 3003): Tiny metamodel from `tiny2.ebnf`, the Tiny semantics, the `gcd2` model; crops of the Model view at Reset, mid-run and at Terminated, and of the language tab with Model disabled, to `docs/discovery/crops/jjsem_model_view_*.png`, committed.
- No subagents, no background tasks; commit as soon as the gates are green; `git add <files>`; commit `feat(opsem): Model view of a JjSem semantics, slice 1 (P-2026-12-10-2045)`; log entry; flip Status. Seal a handoff before the context ceiling.
- Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md` (§3.1, §3.2, §3.5, §5, §6, §7, §8), `docs/decisions.md` R-OPS-13..20 and R-LN-1..7, `frontend/src/components/megamodel/megamodelLayout.ts` (dagre precedent), the mockup canvas https://claude.ai/artifact/AXx37Ntzr4DQrLsvksSUUW (artboard «Model view on gcd2»).
