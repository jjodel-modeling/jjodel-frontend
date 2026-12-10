# Prompt for Claude Code: discovery, read-only Fragments and Model views of a JjSem semantics

Prompt-ID: P-2026-12-10-1900
Chat: C-2026-12-05-2244
Status: eseguito 2026-12-10 · lane object-layer · Phase 1 report docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md, hard stop (Phase 2 needs a new prompt)
Lane: full (Phase 1 discovery, read-only)
Front: object-layer
Depends: none (P-2026-12-10-1730, language navigator UI, is merged as 31db68ff6: read it before proposing any placement; this lane only reads the language-navigator front)
Request: none (Alfonso's words kept locally by lane-run)

## COSA

Read-only discovery for a new projection of a JjSem semantics (the operational-semantics text of a metamodel, module `frontend/src/model/opsem/`, profile «Operational semantics»). Alfonso wants the control flow to be visible as a diagram, in the style of Montages: each statement metaclass has a fragment with an entry I, an exit T, its own position and the positions of its sub-statements, joined by edges labelled with guards. No code, no tests, no edits outside the discovery report.

The mockup is the canvas https://claude.ai/artifact/AXx37Ntzr4DQrLsvksSUUW (three artboards: While, then Assign/Block/If, then the Model view on `gcd2`). Its decisions, to be checked against the code, not taken for granted:

1. Two views, both read-only projections of the JjSem text, which stays the only source. **Fragments**: one fragment per metaclass that is a `control` position, computed symbolically from `entry`, `next` and the rules. **Model**: the graph `pc` walks on one M1 model, one node per position plus `done`, computed from the evaluated attributes and the compiled rules.
2. Solid edges come from `rule` lines (one step of execution), dashed edges from the `next` attribute (structure only). Edge labels are the rule guards. Each edge links back to the source line it comes from; hovering or selecting either side highlights the other.
3. The Model view follows the run: the node of the current `pc` and its source line in cyan, the store beside it.
4. A selector Text / Fragments / Model inside the Semantics mode of the Text tab, unless the language-navigator front has placed Semantics elsewhere by the time of this discovery.

## DOVE

Read only. Expected starting points (confirm, list every file read with path and line ranges): `frontend/src/model/opsem/` (`opsemParse.ts`, `opsemCheck.ts`, `opsemModel.ts`, `opsemCompile.ts`, `opsemTypes.ts`); the Semantics mode in `frontend/src/codegen/textual/ui/TextualTab.tsx` and `opsemMonaco.ts`; the simulator panel and the OL run registry (`frontend/src/components/editor-v2/sim/`, `simOlRuns.ts`) for the current `pc` and store; the language navigator files on the trunk and in the worktree of P-2026-12-10-1730 (`frontend/src/components/abstract/tabs/languageOfTab.ts`, `frontend/src/events/registry.ts`, and whatever the 1730 prompt names); the Tiny fixtures in `frontend/src/model/opsem/__tests__/fixtures/tiny2/` (`tiny2.ebnf`, `tiny2.opsem`, `gcd2.tiny`).

Write exactly one file: `docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md`.

## COME

Answer, with evidence from the code:

1. Data. After `compileOpsem`, are the evaluated `entry`/`next` values and the rule instances (guard, target, source span in the JjSem text) still available, or are they lost in `OlProgram`? What must be kept, and where, to draw the Model view and to link each edge to its source line?
2. Symbolic fragments. Can a fragment per metaclass be derived without an M1 model (from the attribute equations and the rule heads alone)? Where the `next` equation dispatches on the owner (`case s.owner of ...`), what does the fragment draw for T? Propose the rule, with Tiny `While`, `If`, `Block`, `Assign` worked out.
3. Rendering. What existing Jjodel machinery can draw these graphs read-only: a generated viewpoint on a derived model, the canvas of EditorV2, or a small dedicated SVG/React view? Weigh layout (no auto-layout dependency without discussion), selection sync with Monaco, and cost. `Recommended:` one.
4. Live run. How the Model view reads the current `pc` and store of an OL run (`OlRunText` registry), and how it stays in step with step back and the slider.
5. Placement. Where the selector lives given the language navigator (R-LN-1..7) and the run pill. Report what 1730 has changed; do not propose anything that conflicts with it.
6. Scope of a first slice: Model view only, on Tiny `gcd2`, or Fragments first? `Recommended:` one, with its file list.
7. Risks, and open questions for Alfonso, each with `Recommended:`.

Discipline: no subagents, no background tasks; read-only except the report; commit the report alone with `git add docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md`, subject `docs(discovery): read-only Fragments and Model views of JjSem (P-2026-12-10-1900)`; log entry as the harness requires; flip Status in this prompt in the same docs commit. Hard stop after the commit: Phase 2 needs a new prompt, because the placement touches another front. Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md` (R-OPS-1..12), `docs/prompts/claude_2026-12-10_1322_prompt_language_navigator_run_pill_discovery.md` and its discovery report, `docs/prompts/claude_2026-12-10_1730_prompt_language_navigator_ui.md`, the mockup canvas above. Background for the paper, not for the code: Kutter and Pierantonio, Montages (control-flow fragments with I/T and ASM actions).
