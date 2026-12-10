# Prompt for Claude Code: JjSem Model view, edge labels and double negation

Prompt-ID: P-2026-12-10-2350
Chat: C-2026-12-10-2336
Status: eseguito 2026-12-11 · lane object-layer · 3b645b8f4
Lane: full (more than 3 files)
Front: object-layer
Depends: P-2026-12-10-2045 (Model view, merged as cc4d98b38)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Fix three defects Alfonso saw in the Model view of the Tiny semantics on `gcd2`, and apply one decision on how a guard residue is printed.

Defects, all on edge labels (`OpsemGraphView.tsx`):

1. `a := a - b` (edge `a1→w`) is cut at the left edge of the graph.
2. `b := b - a` (edge `a2→w`) is drawn over the return edge.
3. `!!(a == b)` (edge `w→done`) is drawn over its own edge.

Decision R-OPS-21 (by the chat, provisional, unattended; Alfonso asked for it on 2026-12-10 23:36 and keeps a veto): **the residue shown on a Model view edge drops double negation, and nothing else.** `!!e` becomes `e` at every depth. No De Morgan, no `!(a == b)` to `a != b`, no constant folding: the label stays close to what the program says, and `!(a == b)` is what `gcd2.tiny` says. `opsemDynInfix` does not change: it is the faithful printer, the one whose text `opsemDynEval` gives the meaning of. The normalisation is a pure function on `OpsemDyn` in `opsemGraph.ts`, applied to the residue before printing. It refines R-OPS-19: the residue is still the instantiated one, and the source guard stays in the tooltip. Expected on `gcd2`: `w→i [!(a == b)]`, `w→done [a == b]`.

Label placement: measure before changing anything. Hypotheses from reading the code at cc4d98b38, to confirm or refute with numbers from the DOM of a probe:

- H1. `place` sizes a label box as `length * CHAR_W` with `CHAR_W = 7`. If the rendered glyphs are wider, a centred label overflows the box dagre reserved, and the leftmost one crosses the left bound of the graph (defect 1). Measure `getComputedTextLength()` of every label against its box width.
- H2. `labelpos: 'c'` centres every label on its own edge, so the line runs through the text (defect 3), and nothing separates a label from a line under it.
- H3. `pathOf` smooths dagre's polyline with quadratic segments. The curve may leave the corridor dagre routed and pass under a neighbour's label (defect 2); or defect 2 is H1 again.

`Recommended:` fix, to adapt to what the measures say: size label boxes from the measured text width in the label's computed font, not from a constant; put each label beside its edge (`labelpos` `l` or `r` with a `labeloffset`) instead of on it; give label text a halo in the canvas background token (`paint-order: stroke`), so that a residual overlap stays readable; make sure the fitted bounds include every label. Keep dagre and the dedicated SVG (R-OPS-17). Keep Fit, wheel zoom and drag pan as they are.

Acceptance, measured in the probe on `gcd2`, at the fitted scale and with the editor column at about 600 px: every label bbox lies inside the visible area of the SVG after Fit; no label bbox intersects another label bbox or a node rect; no edge path, sampled with `getPointAtLength` every 2 px, passes through a label bbox (its own edge included). Report the table of measures before and after.

## DOVE

List the touched files before editing (more than three). Expected:

1. `frontend/src/model/opsem/opsemGraph.ts`: the double negation normaliser, applied to the residue in `opsemGuardSource` (both branches). Exported, so the test reaches it.
2. `frontend/src/model/opsem/__tests__/opsemGraph.test.ts`: the `gcd2` table with `a == b` on `w→done`; unit cases of the normaliser (`!!x`, `!!!x`, a double negation nested under `&` and under `!`, unary minus left alone). Mutation to kill: the normaliser returning its argument.
3. `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`: label sizing and placement, in `place` and in the render.
4. `frontend/src/codegen/textual/ui/OpsemGraphView.scss`: the halo, tokens only.

Docs: `docs/discovery/discovery_2026-12-10_jjsem_model_labels.md` (the measuring step is a short discovery: goal, files read, the before and after tables, which hypothesis held; it opens with `## 0. Answer in brief`); `docs/decisions.md` (R-OPS-21 after R-OPS-20, `provisional, unattended, evidence: measured, verified: probe`; check that the number is free); `docs/claude-code-log.md`; the Status of this prompt; crops `docs/discovery/crops/jjsem_model_labels_*.png` (Reset, mid-run, Terminated, and the 600 px column).

Out of scope: Fragments (P-2026-12-10-2351 follows this lane and builds on `place`: keep its signature stable, or say what changed); `TextualTab.tsx`; `opsemCompile.ts` (the printer stays as it is); the simulator front; every critical-zone file.

## COME

- Read `CLAUDE.md`, `docs/claude-code-log.md`, R-OPS-13..20 and the two files of the view first. Verify every new identifier with a global grep before introducing it.
- Probe on a free port (not 3000, 3001, 3003): Tiny metamodel from `tiny2.ebnf`, the Tiny semantics, the `gcd2` model, as the probe of P-2026-12-10-2045 did (reuse its script if the repo or `~/.jjodel-lanes/P-2026-12-10-2045/` has it). One probe run per tool call.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, `npm run test` on `src/model/opsem` and `src/codegen/textual`. Reds already on the trunk (11 tests in `cascade`, `ebnfDelta`, `lowerBound`, `dataManagerPicker`, `dcnToEsm`; `check:codegen-lazy` on `ebnfDrafts.ts`; `check:docs` B and E): note them, do not fix them.
- No subagents, no background tasks. Commit as soon as the gates are green: `git add <files>`, subject `fix(opsem): Model view edge labels, double negation dropped (P-2026-12-10-2350)`. Then one docs commit (report, R-OPS-21, log entry, Status flip, crops). Seal a handoff before the context ceiling, with the headings `## Decisions taken` and `## Evidence` exactly.
- Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/prompts/claude_2026-12-10_2045_prompt_jjsem_model_view.md`; `docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md` (§3.5, §5); `docs/decisions.md` R-OPS-13..20; crops `docs/discovery/crops/jjsem_model_view_*.png` (the state Alfonso saw).
