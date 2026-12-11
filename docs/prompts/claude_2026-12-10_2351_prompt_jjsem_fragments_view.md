# Prompt for Claude Code: JjSem Fragments view, slice 2

Prompt-ID: P-2026-12-10-2351
Chat: C-2026-12-10-2336
Status: eseguito 2026-12-11 · lane jjsem-fragments-view · 755f2d62f, 02f7f2278 · fragments and cross-check (gcd2, gcd2_free, inline) green, view probed ALL GREEN, R-OPS-22..24 provisional unattended, ticket attr spans (low)
Lane: full (more than 3 files)
Front: object-layer
Depends: P-2026-12-10-2350 (Model view labels: must be merged, this lane builds on its `place`), P-2026-12-10-2045 (Model view, cc4d98b38), P-2026-12-10-1900 (discovery, 1ed8f7d4b)
Request: https://claude.ai/code/session_01DQt9R4txHz1kFkRdQpZBxQ (Alfonso's words kept locally by lane-run)

## COSA

Build the **Fragments view** of a JjSem semantics: one control-flow fragment per statement metaclass, in the style of Montages, computed from the semantics text and the metamodel alone, with no M1 model. Then tie it to the Model view with a test: instantiating the fragments on a model and composing them gives exactly the graph `opsemGraph` gives on that model (R-OPS-13).

Binding decisions (`docs/decisions.md`): R-OPS-13 (the cross-check), R-OPS-14 (dashed edges from every non-block attribute whose values are positions, labelled with the attribute name; `entry` and `next` are names of the Tiny semantics, not keywords), R-OPS-15 (in Fragments a dashed edge is kept even where a solid one goes the same way), R-OPS-16, R-OPS-17 (dedicated SVG with dagre, lazy), R-OPS-18 (selector on the head row of `SemanticsEditor`, both hosts), R-OPS-19 (Fragments show the source guard), R-OPS-20, R-OPS-21.

### The rule (discovery §4: re-read it, then the code; the report is a hypothesis)

`opsemFragments.ts` is a symbolic evaluator over classes. It mirrors what `Compiler.ev`, `feature`, `call`, `mostSpecific` and the `case` arm choice of `opsemCompile.ts` do on objects, with `x` standing for an unknown instance of a class C. Do not export or refactor the compiler: the cross-check test is the guard against drift (discovery §9.4).

A fragment exists for each concrete class that conforms to the `control` class, and a **frame** for each other class that owns a containment whose type conforms to it (Tiny: `Program`). In the fragment of C:

1. Nodes. `self` (x, the position). One `sub` node per single-valued containment `f` of C typed by a control class (`x.f`). One `block` node per many-valued such containment, with the places `first`, `element`, `following`, `last`. One `exit` node per non-block attribute that a rule or a link of C reaches on `x` itself (Tiny: `next(x)`, drawn as T): its value depends on x's owner, unknown here, so it stays abstract. `done` when reached. A frame has no `self` position and no exit.
2. Solid edges, from rules: every rule whose class C conforms to (rules apply to every conforming instance, discovery §3.4). The source is `self`. The target is the `pc :=` value evaluated symbolically: a feature of x gives its `sub` or `block` node; an attribute of x gives its `exit`; a block attribute (`entry(x.f)`) is unfolded through its most specific equation, and `b.first ?? e` gives two alternatives, «non-empty» to `first` of the block and «empty» to the value of `e`; `b.owner` and `s.owner` are x, so a `case ... of` on them takes the first arm whose class C conforms to (confirm the compiler's choice in the code) with its binder bound to x. The label is the guard as written minus its `pc = x` conjunct, plus the alternative; the other effects of the rule are kept as written. In a frame the one solid edge comes from the `start` declaration.
3. Dashed edges, from attributes (R-OPS-14): for each sub-position `s` of C (a `sub` node, or the `element` and `last` places of a block) and each non-block position-valued attribute, the value of the attribute on `s` given what C knows of it: its owner is x, its feature, its place. `s.following` is the `following` place inside a block, null at `last` and on a single-valued feature.
4. Residue. A value that depends on anything but class, containment and block position (a slot, a reference, a string arm), or a call whose equation could differ by subclass of the feature's type, goes to a ghost node labelled with the expression. Tiny has none.

Expected on `tiny2.opsem` over the metamodel of `tiny2.ebnf` (rule numbers in text order; settle every cell from the code and report any difference):

| Fragment | Solid edges | Dashed `next` edges |
|---|---|---|
| While w | r3 `self → body` [`eval(w.cond)`]; r4 `self → exit` [`!eval(w.cond)`] | `body → self` |
| If i | r5 `self → then` [`eval(i.cond)`]; r6 `self → else` [`!eval(i.cond)`] | `then → exit`; `else → exit` |
| Block k | r1 `self → stmts.first` [«non-empty»]; r1 `self → exit` [«empty»] | `stmts.element → stmts.following`; `stmts.last → exit` |
| Assign a | r2 `self → exit`, effect `a.target.[value] := eval(a.value)` | none |
| Program p (frame) | start `→ body.first` [«non-empty»]; start `→ done` [«empty»] | `body.element → body.following`; `body.last → done` |

### Composition and the cross-check

`opsemFragments.ts` also exports the composition: given the fragments and the objects of a model, one solid edge per rule and conforming object, and one dashed edge per attribute and position, with every symbolic end resolved on the model. A `sub` or block place resolves in the object's slots; an alternative resolves by whether the block is empty; an `exit` of object o resolves in the fragment (or frame) of o's owner, through the dashed edge that leaves o's place there, and recursively while the target is again an exit. A missing fragment or link is a composition failure, never a guess.

The test compares, as sets, the start, the solid edges (rule, object, from, to) and the dashed edges (attribute, from, to) of the composition with those of `opsemGraph` on the same model.

## DOVE

List the touched files before editing (more than three). Expected:

1. `frontend/src/model/opsem/opsemFragments.ts` (new, pure): the fragments of a parsed and checked spec on a `TextMetamodel`, and the composition. No store, no UI, no React.
2. `frontend/src/model/opsem/__tests__/opsemFragments.test.ts` (new): (a) the table above exactly; (b) the cross-check on `gcd2.tiny`, on `gcd2_free.tiny` and on one inline program that has an empty block, a block of two or more statements and a `while` inside an `if`; (c) one ghost node, on a semantics text of your choice that parses and passes `checkOpsem`. Mutations to kill, named in the commit body: the last matching owner arm instead of the first; `following` not null on a single-valued sub-position; the «empty» alternative dropped; the exit chase stopped after one owner.
3. `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`: the Fragments branch. Give `place` a neutral input instead of copying the dagre code.
4. `frontend/src/codegen/textual/ui/OpsemGraphView.scss`: tokens only.
5. `frontend/src/codegen/textual/ui/TextualTab.tsx`: in `SemanticsEditor` only: the Fragments entry of the selector enabled in both hosts (it reads «Coming in the next slice» today), the lazy import extended to it, the render branch. Fragments get the text the Model view gets (R-OPS-16) and need no model.

Docs: `docs/decisions.md` (R-OPS-22..24 below, `provisional, unattended`; check that the numbers are free), `docs/claude-code-log.md`, the Status of this prompt, crops `docs/discovery/crops/jjsem_fragments_view_*.png`, one ticket (below).

Decisions by the chat, to register as provisional and unattended (Alfonso keeps a veto):

- R-OPS-22. A fragment per concrete class conforming to the control class, and a frame per other class owning a control-typed containment. The exit of a class is abstract in its own fragment and wired by the fragment of its owner (the Montages convention, discovery §4.4).
- R-OPS-23. What the symbolic evaluator cannot decide from class, containment and block position is drawn as a ghost node, never guessed.
- R-OPS-24. A fragment card shows the rule lines it comes from, numbered, with the numeral on the solid edge. Links from dashed edges to attribute equations wait for spans on `attr` declarations (ticket).

### The view

- A scrolling column of cards (a grid that wraps when the width allows, cards at least 280 px wide), frames first, then the metamodel's class order. No pan or zoom: the graphs are small and drawn at natural size. No run is followed here.
- Card: a head `While w` (class and binder, the 11 px uppercase label style); the graph, dagre top to bottom; under it the rule lines of the fragment, sliced from the text by `span`, in the editor's mono font, each with a numeral (①, ②, ...) that also opens the label of its solid edge.
- Drawing: I, a small open circle with an edge into the position; the position in the canvas accent, labelled with the binder (`w`); a sub-position as a plain box labelled `w.body`; a block as a dashed box labelled `k.stmts` with «list»; the exit as a filled circle T, with `next(w)` as caption and tooltip; `done` as in the Model view; a ghost as the Model view draws its ghosts.
- Labels: a solid edge shows its numeral, the guard minus the `pc = x` conjunct (`eval(w.cond)`), the alternative in guillemets, and the other effects on a second line. A dashed edge shows the attribute name; its tooltip names the equation arm it comes from.
- Hovering a solid edge or its rule line highlights both. Keep toward Monaco whatever the Model view does today with `onHoverSpan` and `focusOffset` if it is free; otherwise leave it out and say so.
- Error states as in the Model view (syntax or check errors: «see Problems»). Bootstrap Icons only. No layout shift when the selector switches.

Ticket to open with `lane-run ticket` (front `object-layer`, priority low): spans on `attr` declarations, so that a dashed edge can point to its equation as the mockup does.

Out of scope: `opsemCompile.ts`, `opsemParse.ts`, `opsemTypes.ts`, `opsemGraph.ts` (if a new optional field there looks necessary, stop with a question and a `Recommended:`); `TextualTab.tsx` outside `SemanticsEditor`; `languageNavigate.ts`, `LanguageChip.tsx`, the run pill; the simulator front; every critical-zone file.

## COME

- Read first: `CLAUDE.md`, `docs/claude-code-log.md`, the discovery report (§3.3, §3.4, §4, §5, §9), R-OPS-13..21, `opsemGraph.ts`, and in `opsemCompile.ts` the evaluator (`mostSpecific`, `feature`, `call`, `ev`, the `case` arms). Verify every new identifier with a global grep before introducing it.
- Work in this order, so that a context ceiling loses nothing: (1) `opsemFragments.ts` and its test, gates on `src/model/opsem`, commit `feat(opsem): symbolic fragments of a JjSem semantics, cross-checked (P-2026-12-10-2351)`; (2) the view, all gates, crops, commit `feat(opsem): Fragments view of a JjSem semantics, slice 2 (P-2026-12-10-2351)`; (3) one docs commit (R-OPS-22..24, log entry, Status flip, crops).
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build (dagre stays out of the main chunk), `npm run test` on `src/model/opsem` and `src/codegen/textual`. Reds already on the trunk (11 tests in `cascade`, `ebnfDelta`, `lowerBound`, `dataManagerPicker`, `dcnToEsm`; `check:codegen-lazy` on `ebnfDrafts.ts`; `check:docs` B and E): note them, do not fix them.
- Visual check on a probe at a free port (not 3000, 3001, 3003): the Tiny language from `tiny2.ebnf` with its semantics. Crops: the Fragments view in the language tab (no model) and in the Text tab of `gcd2`, one crop per card at natural size, and the selector with its three entries. One probe run per tool call.
- No subagents, no background tasks; `git add <files>`; seal a handoff before the context ceiling, with the headings `## Decisions taken` and `## Evidence` exactly.
- Final line: `Outcome: done | hard-stop | question | blocked`.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-10_jjsem_fragments_view.md`; `docs/decisions.md` R-OPS-13..21; `docs/prompts/claude_2026-12-10_2045_prompt_jjsem_model_view.md` and `claude_2026-12-10_2350_prompt_jjsem_model_labels.md`; `frontend/src/model/opsem/__tests__/opsemGraph.test.ts` (the fixture loading to reuse). The mockup canvas https://claude.ai/artifact/AXx37Ntzr4DQrLsvksSUUW (artboards «While: control-flow fragment and JjSem text» and «Fragments of Assign, Block and If») is not reachable from a lane: the section «The view» carries what matters of it.

## Notes after P-2026-12-10-2350 (added by the chat on 2026-12-11, before the launch)

- The labels lane is merged (28d03fb48). In `OpsemGraphView.tsx` labels are drawn in their own layer above all paths, with class `opsem-graph__tag` and a `data-edge` key; they are no longer children of their edge's group. `place(graph, label)` kept its signature and runs dagre twice (the gap of a label from its edge grows with the slant of the edge). Label boxes are measured in the label's font. Fit is capped by the canvas width and may go below scale 1.
- Log entries go to `docs/log-inbox/object-layer.md`, as the `log-entry` skill requires, not to `docs/claude-code-log.md`.
- Decision rows: the header parentheses hold only the standard fields, in this order: `(2026-12-11, provisional, unattended, evidence: <class>, verified: <how>, reversible: trunk)`. Anything else goes after the closing parenthesis. A free-text header breaks `docs-digest` (it did for R-OPS-21, fixed in 20a70b064). Run `scripts/gates/__tests__/docsDigest.test.ts` and `decisionsQuery.test.ts` after writing R-OPS-22..24.
- Known reds on the trunk now also include `ebnfInverse.test.ts` on seed 133 (A1, A2): ticket logged by P-2026-12-10-2350.
