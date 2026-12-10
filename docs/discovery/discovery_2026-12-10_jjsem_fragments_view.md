# Discovery: read-only Fragments and Model views of a JjSem semantics

- Prompt-ID: P-2026-12-10-1900 (`docs/prompts/claude_2026-12-10_1900_prompt_jjsem_fragments_view_discovery.md`), chat C-2026-12-05-2244
- Session: this Claude Code session, lane `jjsem-fragments-discovery`
- Tree: `~/jjodel-w-jjsemfrag`, branch `jjsem-fragments-discovery`, HEAD `39a9c3352` (contains the S3 merge `31db68ff6`)
- Executor: Claude Opus 5.5
- Phase 1, read-only. This report is a set of hypotheses with evidence, not a reference: whoever uses it downstream re-reads the real files.

Every claim is tagged **read** (a file read in this phase, at `39a9c3352`) or **worked** (computed by hand from read code on the Tiny fixtures). Nothing was executed: no test, no probe, no app run.

## 0. Goal and answer in brief

Alfonso wants the control flow of a JjSem semantics drawn in the style of Montages: one fragment per statement metaclass (entry I, exit T, sub-statement positions, guarded edges) and, on one M1 model, the graph `pc` walks, following a live run. Both are read-only projections of the JjSem text.

Answers in one line each:

1. **Data.** Rule instances survive `compileOpsem` (guard and writes as `OpsemDyn`, rule number, M1 id, start of the `rule` keyword); evaluated `entry`/`next` do not (private memo, and only where a rule reached them); no source span has an end, and a binary guard's `at` is its operator, so the guard text cannot be sliced. Two optional additions fix it (§3.1, §3.2).
2. **Symbolic fragments.** Derivable from the metamodel and the equations alone, for Tiny without residue: T of C is drawn abstract in C's fragment; each `case s.owner of D d: e` arm is drawn in D's fragment as the dashed edge from the child's T (§4).
3. **Rendering.** `Recommended:` a small dedicated SVG/React view with `@dagrejs/dagre` layout (already a dependency, precedent `megamodelLayout.ts`), not the EditorV2 canvas (§5).
4. **Live run.** `getSimOlText(modelId)` already gives the current M1 statement and the store on the step the slider shows; OL names are a function of M1 ids, so the view can compile on its own and match the run by name (§6).
5. **Placement.** The navigator routes Semantics to the metamodel-level `LanguageTextTab` (no model); the model Text tab keeps its own Semantics mode. Selector inside the Semantics layer, not in the EditorBar; Model only where there is a model (§7).
6. **First slice.** `Recommended:` the Model view on Tiny `gcd2` first, Fragments second, with a cross-check test between them (§8).

## 1. Hypotheses under test

| # | Hypothesis (from the prompt and the mockup) | Verdict |
|---|---|---|
| H1 | Rule instances with guard, target and source place survive in the compile result | **partly**: guard/target yes, source place only as a start point (§3.1) |
| H2 | Evaluated `entry`/`next` per position survive in the compile result | **falsified** (§3.2) |
| H3 | `entry` and `next` are fixed names of the meta-language | **falsified**: user-chosen attribute names, Tiny's convention (§3.3) |
| H4 | A fragment per metaclass is derivable without an M1 model | **holds for Tiny** (worked, §4); open for specs whose `next` reads slots or references |
| H5 | Existing machinery can draw the graphs read-only without a new dependency | **holds**: dagre and elkjs are in `package.json`; the EditorV2 canvas is the wrong host (§5) |
| H6 | The live `pc` and store on the shown step are readable from the OL run registry | **holds** (§6) |
| H7 | Semantics lives in the Semantics mode of the Text tab | **partly**: two hosts since 1730, and the navigator opens the model-less one (§7) |

## 2. Files read (full paths, at `39a9c3352`)

| File | Lines |
|---|---|
| `frontend/src/model/opsem/opsemTypes.ts` | 1-100 (whole) |
| `frontend/src/model/opsem/opsemCompile.ts` | 1-739 (whole) |
| `frontend/src/model/opsem/opsemParse.ts` | 14-20, 118-240 (window; outline grep over the file) |
| `frontend/src/model/opsem/opsemModel.ts` | grep outline only (lines 3-88 hits) |
| `frontend/src/model/opsem/opsemCheck.ts` | grep outline only |
| `frontend/src/model/opsem/__tests__/fixtures/tiny2/tiny2.opsem`, `tiny2.ebnf`, `gcd2.tiny`, `gcd2_free.tiny` | whole |
| `frontend/src/components/editor-v2/sim/simOlRuns.ts` | 1-190 |
| `frontend/src/components/editor-v2/sim/simRunState.ts` | 70-110, 290-350 (window) |
| `frontend/src/components/editor-v2/sim/simBridge.ts` | 940-999 (window) |
| `frontend/src/codegen/textual/ui/TextualTab.tsx` | 1524-1563, 2976-3232 (window; grep outline over the file) |
| `frontend/src/components/abstract/tabs/languageNavigate.ts` | grep outline (lines 25-75 hits) |
| `frontend/src/components/megamodel/megamodelLayout.ts`, `MegamodelView.tsx` | import lines and grep hits only |
| `frontend/src/model/simulation/netTypes.ts` | 125-136 |
| `frontend/src/model/objectLayer/olNucleus.ts` | grep hits only (line 75) |
| `docs/decisions.md` | 8867-8880 (R-LN-1..7) |
| `docs/discovery/discovery_2026-12-10_language_navigator_ui.md` | section outline only |
| `docs/prompts/claude_2026-12-10_1731_prompt_run_pill_everywhere.md` | 1-20 |

`opsemMonaco.ts` was not opened: its exports appear in the `TextualTab.tsx:89` import and nothing in this discovery depends on its body. The memo of R-OPS-1..12 was not reread; R-OPS-1 is quoted from the prompt.

## 3. Findings

### 3.1 What survives `compileOpsem` (read)

The result keeps, per operation (= rule × M1 instance), the rule, the object and the start of the rule:

> `opsemCompile.ts:102` `readonly operations: ReadonlyMap<string, { readonly rule: number; readonly id: string; readonly line: number; readonly col: number }>;`

> `opsemCompile.ts:115` `readonly dyn?: ReadonlyMap<string, { readonly guard: OpsemDyn; readonly writes: ReadonlyMap<string, OpsemDyn> }>;`

The target of an edge is in `writes`: `pc` is always written as a position literal (`opsemCompile.ts:648` `writes.set(OPSEM_PC, { k: 'pos', lit: this.position(v, f.value.at) });`). Positions map literal → M1 id (`opsemCompile.ts:98`, built at 622). So the solid edges of the Model view are computable from the result today, with one gap: the **source** of an edge is not a field. It sits inside the guard as a conjunct `pc = 's_<id>'` (rule `pc = a` compiles to `bin '=' pc pos`, `opsemCompile.ts:404-406`, 475). A pure extractor finds it; a guard without such a conjunct (the checker flags only a guard that never reads `pc`, `opsemCheck.ts:4`; one like `pc != done & ...` reads it and passes) has no single source.

Source place: `line`/`col` are those of the `rule` keyword: `opsemParse.ts:126-127` `const head = this.next(); const at = head.at;`. There is **no end** anywhere: `OpsemLoc` is `line, col, offset` (`opsemTypes.ts:10-14`). And the guard's own `at` is not its start: for a binary expression it is the operator, `opsemParse.ts:238` `left = { k: 'binary', op: op.text as OpsemBinaryOp, left, right, at: op.at };`. So `pc = w & eval(w.cond)` carries the place of `&`. A rule is not one line either: `tiny2.opsem:14` holds two `eval` declarations on one line, so line-based linking is unsafe in general.

Tokens do carry text and start (`opsemParse.ts:14-18`), so the parser can record ends at no cost.

**What must be kept, and where** (proposal):
- `opsemTypes.ts`: optional `span?: { start: number; end: number }` on the `rule` declaration and `guardSpan?` likewise (offsets). Optional properties only (rule 11).
- `opsemParse.ts`: set them from the head token and the token before `->` (`opsemParse.ts:178-179`).
- `opsemCompile.ts`: optional `statics?` on `OpsemCompileResult` (§3.2). The trace keeps `line/col`; the graph reads the spans from the parsed spec, which the view has anyway.

### 3.2 `entry` and `next` values are lost (read)

The values live in a private memo of the compiler: `opsemCompile.ts:229` `private readonly attrMemo = new Map<string, Val>();`, filled in `call` (`opsemCompile.ts:379-389`) only for the arguments a rule or the start reached. `run()` returns `program, free, trace, diagnostics, dyn` (`opsemCompile.ts:623-628`) and nothing of the memo. Worked on gcd2: `next(i)` is reached only through `next(a1) → next(b1) → next(i)`; a position whose `next` no rule mentions never gets one.

To draw the dashed edges, the compiler needs one extra pass after the positions: for every position `id` and every non-block `attr` declaration applicable to its class, evaluate `call(name, obj id)` inside `guarded`, keep the result when it is a position (`obj` in `positions`, or `done`), drop it otherwise. Exposed as `statics?: ReadonlyMap<string /* attr */, ReadonlyMap<string /* M1 id */, string /* pc literal */>>`. Its errors must not join `diagnostics` (an attribute no rule uses may be ill-defined on some position without the semantics being wrong): run it on a throwaway diagnostic list.

### 3.3 `entry`/`next` are names, not keywords (read)

> `opsemTypes.ts:97-100` `OPSEM_KEYWORDS = ['control', 'start', 'state', 'init', 'where', 'attr', 'block', 'eval', 'rule', 'case', 'of', 'else', 'bool', 'true', 'false', 'done', 'pc', 'self']`

`attr` declarations carry any `name` (`opsemTypes.ts:85`). The views cannot look for `next` by name without making a convention normative. Proposal: dashed edges for **every** non-block attribute whose values are positions, labelled with the attribute name (Tiny: `next`); block attributes (`entry`) are not per position and appear only through the rules that call them. See Q2.

### 3.4 The rule instance set (read)

Rules apply to every instance whose class conforms, not to the most specific only: `opsemCompile.ts:574-577` loops `this.rules` × `m.preorder` with `m.isA(this.cls(id), r.cls)`. Attribute equations, instead, take the most specific (`opsemCompile.ts:262-269`, 373-374). A fragment of C therefore collects every rule whose class C conforms to, and the most specific `next`/`entry` equation.

### 3.5 The Model view of gcd2, worked

Positions in preorder (`opsemCompile.ts:512`; preorder visits features in metamodel order, `opsemModel.ts:82`): `w` (While), `i` (If), `b1` (then Block), `a1` (Assign `a := a - b`), `b2` (else Block), `a2` (Assign `b := b - a`), then `done`. Start: `entry(p.body) = p.body.first = w`.

| Op | From | To | Guard residue | Source |
|---|---|---|---|---|
| r3 on w | w | i | `!(a == b)` | `tiny2.opsem:18` |
| r4 on w | w | done | `!!(a == b)` | `tiny2.opsem:19` |
| r5 on i | i | b1 | `b < a` | `tiny2.opsem:20` |
| r6 on i | i | b2 | `!(b < a)` | `tiny2.opsem:21` |
| r1 on b1 | b1 | a1 | — | `tiny2.opsem:16` |
| r2 on a1 | a1 | w | — (writes `a := a - b`) | `tiny2.opsem:17` |
| r1 on b2 | b2 | a2 | — | `tiny2.opsem:16` |
| r2 on a2 | a2 | w | — (writes `b := b - a`) | `tiny2.opsem:17` |

r4's target: `next(w) = w.following ?? case w.owner of Program: done` → `w.following` is null (w alone in `p.body`, `opsemCompile.ts:319-323`) → `done`. r2's: `next(a1)` → following null → owner Block `b1` → `next(b1)` → `b1` sits in the single-valued `then`, so `following` is null (`opsemCompile.ts:320` `if (!place?.many) return NULL;`) → owner If → `next(i)` → owner While → `w`.

Dashed `next` edges: `w→done, i→w, b1→w, a1→w, b2→w, a2→w`. Four of the six coincide with a solid edge; Q3 asks whether a coinciding dashed edge is drawn.

The residue printer does not exist: `opsemDynText` prints fully parenthesised JjEL over `self.[a]` (`opsemCompile.ts:135-145`), right for the OL, heavy for a label. A short infix printer (`!`, `&`, `|`, minimal parentheses, bare attribute names) is new, about 20 lines, beside it.

## 4. Symbolic fragments (Q2 of the prompt), worked

**Rule.** For each concrete class C that conforms to the `control` class, with `x` standing for the instance:

1. **Nodes.** I = `x`. One node per single-valued containment `f` of C whose type conforms to `control` (`x.f`). One block box per many-valued such containment, with `first` and `last` handles (the primitives `first`, `following`, `owner`, `block` of `opsemTypes.ts:95`). T = `next(x)`, drawn **abstract**.
2. **Solid edges** (rules): each rule whose class C conforms to, its guard minus the `pc = x` conjunct as label, its `pc :=` value evaluated symbolically: a feature of `x` → that node; `next(x)` → T; a block attribute such as `entry(x.f)` → unfold its equation (`b.first ?? next(b)`): two alternatives, `x.f.first` labelled «non-empty» and the block's `next` labelled «empty»; the block's `next` dispatches on its owner, which is C, so it resolves in C's fragment.
3. **Dashed edges** (structure): for each sub-position `s` of C, evaluate `next(s)` with what C knows of `s`: its owner is `x` (class C), its feature, and its place in a block. `s.following` is the next element of the box, `null` at `last` and on single-valued features. The `case s.owner of` arm chosen is the first whose class C conforms to (the compiler's choice, `opsemCompile.ts:437`). The edge goes from `s.T` to the symbolic value.
4. **What T of C draws** when `next` dispatches on the owner: nothing more than T. The owner is unknown in C's own fragment; each arm `D d: e` is drawn **in D's fragment**, as the dashed edge from the child's T to the value of `e` with `d = x`. This is the Montages convention: the parent wires the child's exit.
5. **Residue.** A value that depends on anything but class, containment and block position (an attribute slot, a reference, a string arm) is not a sub-position: the edge goes to a ghost node labelled with the expression text (e.g. a `goto`'s `g.target`). Tiny has none.

**Tiny, worked** (guards abbreviated `c = eval(x.cond)`):

```
While w          I ──[c]──▶ body ;  I ──[!c]──▶ T            (r3, r4)
                 body.T ┄┄▶ I                                (next(Stmt): owner arm While w: w)

If i             I ──[c]──▶ then ;  I ──[!c]──▶ else         (r5, r6)
                 then.T ┄┄▶ T ;  else.T ┄┄▶ T                (owner arm If i: next(i))

Block k          I ──[non-empty]──▶ stmts.first              (r1, entry = b.first)
                 I ──[empty]──▶ T                            (r1, entry = next(b) → owner arm Block k: next(k))
                 stmts[j].T ┄┄▶ stmts[j+1].I                 (s.following)
                 stmts.last.T ┄┄▶ T                          (owner arm Block k: next(k))

Assign a         I ──[ ; a.target.[value] := eval(a.value)]──▶ T   (r2)

Program p        start ──▶ body.first | done ;  body.last.T ┄┄▶ done   (start, next(block) arm Program: done)
                 (not a position: shown as the frame, not a fragment)
```

Two remarks. In Block, the empty-block edge is solid (it comes from r1) though its target comes from `next`; the label says which alternative. In If, both arms of the solid split come from two rules; in While, the back edge is dashed, because it is structure, not a step: a step from `body`'s last statement lands on I through the child's rule.

**Cross-check.** Instantiating every fragment over gcd2 and composing them (replace each `x.f` by the instance, chase `T` through the dashed edges until a node) gives exactly the table of §3.5. That is the property test that ties the two views (§8).

## 5. Rendering (Q3), weighed

| Option | Layout | Selection sync with Monaco | Cost / risk |
|---|---|---|---|
| A. Generated viewpoint on a derived model | the canvas's own | through the canvas selection, far from the editor | **High**: needs D-layer objects in the store (`DObject.new`, temporary ids, `model/CLAUDE.md` §9.1), the sync layer of `useJjomSync` and a writer, which contradicts «read-only projection» |
| B. EditorV2 canvas (ReactFlow under the Jjodel store) | ELK (`components/editor-v2/utils/elkLayout.ts`) | same as A | **High**: same store dependency; critical zone (§3.1) |
| C. Standalone `@xyflow/react` (no store) | dagre or ELK computed outside | node/edge click and hover handlers | **Medium**: free pan/zoom; a second ReactFlow instance and its CSS inside the Text tab |
| D. Dedicated SVG/React view | `@dagrejs/dagre` (deterministic, sync) | plain handlers, one hovered id in state | **Low**: precedent `components/megamodel/megamodelLayout.ts:12` `import dagre from '@dagrejs/dagre';` and the SVG of `MegamodelView.tsx:1137`; 7 to 40 nodes |

No new dependency in any option: `frontend/package.json:13` `"@dagrejs/dagre": "^2.0.4"`, `:29` `"@xyflow/react"`, `:36` `"elkjs"` (read).

`Recommended:` D. Layout `rankdir: TB`, loops by dagre's acyclic pass (the While back edge), edge labels as dagre label nodes. Fragments drawn one per card in a column, each laid out on its own. Selection sync: the view gets `onHoverSpan(span | null)` and `highlightSpans`; `SemanticsEditor` owns `editorRef` (`TextualTab.tsx:3088`) and applies a decoration collection for the hovered span; Monaco's cursor change maps an offset to the edges whose span contains it. Spans are offsets, so the link survives text edits only until the next lint; recomputing on the existing lint pause (`TextualTab.tsx:3146-3161`) keeps them aligned.

## 6. Live run (Q4)

The Text tab already reads the shown step:

> `simRunState.ts:329` `export function getSimOlText(modelId: string): OlTextMarks | null {` (record through `shown(modelId, run)`, `:332`, the slider's viewed step or the live run, `:201-202`)

`OlTextMarks.current` is the M1 id of the statement `pc` names, `null` at `done`; `values` the store with `changed` (`simOlRuns.ts:163-181`). `TextualTab` repaints on `useSimVersion()` (`TextualTab.tsx:1151`; the L5 painter `:1533-1545`). The Model view reads the same pair on the same version: cyan node for `current` (and `done` when `current` is null and the run lives), store beside it. Step back and the slider come for free, because `shown` is what both read.

The run does not keep `dyn` (`OlRunText`, `simOlRuns.ts:25-33`; `registerOlRun(net, { nucleus, trace: c.result.trace!, classOf: c.classOf, initial })`, `simBridge.ts:990`). It does not need to: OL names are a function of M1 ids and rule numbers only (`opsemCompile.ts:9-10` «Every OL name is a function of M1 ids, rule numbers and the `name` slots only»), so a view that compiles the same stored text on the same model gets the same literals and operation names, as `olRunProgram` already does for Export and Verify (`simBridge.ts:942-953`). The view therefore needs no change to the simulator front for slice 1.

Last taken edge (optional in slice 1): the trace step's `selector` (`simRunState.ts:77-85`) → `nucleus.instances.get(id).operation` (`olNucleus.ts:75`) → the edge. No accessor yet returns the step that led to the shown record; the fallback is the edge from `pc` of `before` (`getSimShown`, `simRunState.ts:317-320`) to `current`, ambiguous only under nondeterminism.

Draft vs stored: the run compiles the stored text (R-OPS-10, `TEXTUAL_SEMANTICS_KEY`, `simOlRuns.ts:19`); the editor holds a draft (`TextualTab.tsx:3084`). See Q4.

## 7. Placement (Q5), and what 1730 changed

What 1730 changed (read):
- The navigator's Semantics entry opens the **metamodel-level** text tab: `languageNavigate.ts:50` `case 'semantics': return { kind: 'language-text', metamodelId: entry.definedOn, mode: 'semantics', beside };` (R-LN-2: «Syntax and Semantics open in a metamodel-level textual tab»).
- That tab is `LanguageTextTab` (`TextualTab.tsx:2976`), with no model: `SemanticsEditor` without `modelId` (`:3046-3047`), language chip on the left (`:3010`), mode buttons on the right of the EditorBar (`:3013-3021`).
- The model Text tab keeps its Semantics mode (`TextualTab.tsx:1085`, layer `:2499-2502`), with `modelId`.
- R-LN-7: the run pill appears in every tab showing the model, the M1 Text tab included, «with a placement rule of its own there». P-2026-12-10-1731 (run pill everywhere) is `Status: da eseguire` (its line 7): the pill's place in the Text tab is not fixed yet.

Proposal, compatible with all of it:
- The selector Text / Fragments / Model is a small segmented control **inside `SemanticsEditor`**, on the head row of its body (beside the problems head, `TextualTab.tsx:3197-3216`, or above the editor), not in the EditorBar: the left zone belongs to the chip (R-LN-3), the right to the mode buttons and, soon, to the pill (R-LN-7).
- Being inside `SemanticsEditor`, it appears in both hosts with one implementation.
- In `LanguageTextTab` (no model) **Model** is shown disabled with its reason («Open a model of this language to see its run graph»), as R-LN-7 shows a disabled verb with its reason. Fragments works in both.
- The Model view picks the model of its host; in the model Text tab that is `modelId`, and the run it follows is that model's.

Nothing here touches `languageNavigate.ts`, `LanguageChip.tsx` or the pill.

## 8. First slice (Q6)

`Recommended:` **Model view first, on Tiny gcd2.** Its data exist almost entirely (§3.1), the live run is already wired (§6), and it gives the target the Fragments must later reproduce (the cross-check of §4). Fragments need a second, symbolic evaluator over classes, a new module whose semantics must not drift from the compiler's: better built against a Model view that can check it.

Slice 1 files (8, above five: rule 19 pause in Phase 2):

| File | Change |
|---|---|
| `frontend/src/model/opsem/opsemTypes.ts` | optional `span`, `guardSpan` on the `rule` decl |
| `frontend/src/model/opsem/opsemParse.ts` | record them (`:175-182`) |
| `frontend/src/model/opsem/opsemCompile.ts` | optional `statics` on the result (§3.2); short infix printer of `OpsemDyn` |
| `frontend/src/model/opsem/opsemGraph.ts` (new) | pure: compile result + spec → nodes (literal, M1 id, class, label as `olPositionLabel`), solid edges (op, rule, from via the `pc` conjunct, to, residue, writes, span), dashed edges from `statics` |
| `frontend/src/model/opsem/__tests__/opsemGraph.test.ts` (new) | gcd2: the table of §3.5 exactly; mutation bench (drop the conjunct extractor, invert the `following` null) |
| `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` (new) | SVG + dagre, hover/selection callbacks, `current` and store from `getSimOlText` |
| `frontend/src/codegen/textual/ui/OpsemGraphView.scss` (new) | styles from tokens (rule 28) |
| `frontend/src/codegen/textual/ui/TextualTab.tsx` | the selector in `SemanticsEditor`, the decoration for the hovered span |

Fragments, slice 2: `opsemFragments.ts` (new, symbolic), its test with the §4 cross-check on gcd2, and the Fragments branch of `OpsemGraphView`.

No file of the critical zone (§3.1 of `CLAUDE.md`) is in either slice; no D-layer, L-layer, JjOM, canvas or sync change. Layer Impact Report: not required.

## 9. Dependencies and risks

1. **Draft against run.** A draft that differs from the stored text gives a graph whose literals may not exist in the run; highlighting by M1 id (`current`) is robust, by edge name is not. Mitigation: Q4.
2. **Source without a `pc` conjunct.** A guard such as `pc != done & ...` has no single source: the extractor must refuse such an edge (ghost source) rather than guess.
3. **`statics` cost and noise.** Evaluating every attribute on every position can throw on positions no rule reaches; errors go to a throwaway list (§3.2), never to the problems pane.
4. **Fragments vs compiler drift.** A symbolic evaluator duplicates `ev`/`feature`; the cross-check test is the guard, and it is why Fragments come second.
5. **Layout stability.** dagre is deterministic on equal input, but one added rule moves every node. Acceptable for a projection; no persistence of positions proposed.
6. **Build flag.** opsem and the Text tab's codegen parts load behind the codegen build flag (R-GEN-2, `simOlRuns.ts:7-8`); the view must load lazily, as `textualMonaco` does (`TextualTab.tsx:2992`), so dagre does not enter the main chunk through it.
7. **1731 not run.** The pill's place in the Text tab may land on the Semantics layer's head row; the selector must then move. Read 1731's report before Phase 2.

## 10. Questions for Alfonso

1. Slice order. `Recommended:` Model view on gcd2 first, Fragments second with the cross-check test.
2. Which attributes give dashed edges. `Recommended:` every non-block attribute whose values are positions, labelled with its name; no name made normative.
3. A dashed edge that coincides with a solid one. `Recommended:` hide it in the Model view, keep it in Fragments (there they never coincide by construction except Assign's I→T).
4. Draft or stored text. `Recommended:` the draft while no run lives, the stored text while one lives, with a notice when the draft differs.
5. Renderer. `Recommended:` dedicated SVG with dagre (option D), not ReactFlow.
6. Selector place. `Recommended:` inside `SemanticsEditor`'s head row, both hosts; Model disabled with its reason in the language tab.
7. Guard labels in the Model view. `Recommended:` the instantiated residue (`!(a == b)`), with the source guard (`eval(w.cond)`) in the tooltip; Fragments show the source guard.
8. Parser spans. `Recommended:` add optional offsets on rule declarations and guards in `opsemTypes.ts`/`opsemParse.ts` (opsem core, not the critical zone): approval needed under rule 5 if you count opsem as core.
