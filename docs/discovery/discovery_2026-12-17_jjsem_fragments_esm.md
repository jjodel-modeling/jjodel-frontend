# Discovery 2026-12-17 — JjSem fragments as extended state machines (R-OPS-73..80)

- Prompt-ID: P-2026-12-17-2347 (read-only discovery), chat C-2026-12-16-1112
- Sessions: 5d7fa655-c2ad-4bc1-84c6-0211441fc8ad (reads, prototype, layout measures; context ceiling),
  0f38f2b0-0827-46e8-afe3-ae4d02ffe960 (decision rows, band sources, report)
- Tree: `~/jjodel-w-fragesm`, branch `jjsem-fragments-esm`, HEAD `da1c80074`; executor model Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. No source file was changed. Measures were taken on
  HEAD `da1c80074`. The throwaway prototype lived in `/tmp/fragproto` (removed at the end); a copy of its test, its
  outputs (`out.txt`, `out77.txt`, `layout.txt`), the `.smv` files and the PNG renders of the four design pages is kept in
  `~/.jjodel-lanes/P-2026-12-17-2347/proto/`, outside the repo.

## 0. Answer in brief

- **Q1.** Represent the position after a part as **a value of `pc` per guarded part** (option 1): one literal per object
  and guarded slot, made by the compiler, never written by the author, as R-OPS-75 already says. A throwaway prototype
  (Q3) shows it gives the same final values, the same step counts and the same nuXmv verdicts as today on edge, goldbach
  and the four other Pascal-0 programs, plus an empty body, a body that writes the loop variable and a nested For.
  Option 2 (a generated state flag) is exactly today's hand-written For, works, but costs a bool per object and doubles
  the For node in every name. Option 3 (fold the guard into the last step of the part) fails on an empty body, on a body
  whose last step writes the loop variable (`double-write`) and on lists, and changes step counts.
- **Q2.** `[else]` in place of `[g]`, at most one per source, expanded to the conjunction of the negations of the sibling
  guards; allowed on binder arcs too. A guarded source with no `[else]`: a warning (`fragment-no-else`), not an error;
  overlapping guards are already the compile warning `nondeterminism`.
- **Q3.** Proven, in about a minute of run time: edge 23 = 23 steps, goldbach 825 = 825, nuXmv verdicts identical; with
  R-OPS-77 on both sides 20 = 20 and 710 = 710.
- **Q4/Q5.** Nine node kinds today become four (action/evaluation, part, list, connector) plus entry and exits; rule
  numerals, effect pills, test pills, place nodes and the choice node disappear; rule number and source line move to the
  tooltip; the edit bar keeps its operations but re-keys them on the merged node and on arcs. Rows to amend, Alfonso's:
  R-OPS-24, R-OPS-28, R-OPS-54, R-OPS-70 (already overtaken by R-OPS-73), R-OPS-14 and R-OPS-52 in wording; R-OPS-55..62
  stand, R-OPS-57 and R-OPS-62 need a sentence on the new nodes.
- **Q6.** Today's layout is dagre top-to-bottom with splines: clean on most written fragments, bad on For (1629 px wide,
  three effect pills side by side) and on rules-form semantics (tiny4 If 7 crossings). The design needs orthogonal routes,
  back edges on the left and labels clear of lines: written by hand on dagre's ranks, no new dependency. The known defect
  (`else` of `case i.else of` not drawn) is confirmed at `opsemFragments.ts:365` and is a small, independent fix.
- **Q7.** The band reads the class's rule from the stored EBNF text when the language is EBNF-primary (`_state.textEbnf`,
  parsed by `parseEbnf`, cut by the rule's span), otherwise from the printer `concreteGrammarEbnf`. Longest Pascal-0 rule
  108 characters; a class with no rule shows its title (R-OPS-78).
- **Q8.** The view already reads the run's current M1 id (`OpsemGraphView.tsx:733-735`). Missing: open parts (ancestor
  chain), `2 of 2`, arcs taken (trace operation to rule to item). Run controls stay in the pill; the view adds none.
- **Q9.** Seven slices: B0 (the `else` defect) first and alone; A1 (connector position) beside B2 (layout) and B3 (band);
  A2 (`[else]`) after A1; B1 (new drawing model and edit bar) after A1; C1 (run overlay) last. No critical-zone file.

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The position between the end of a part and the choice can be a `pc` value per object and guarded slot, with no change to values, steps or verdicts | **holds**, measured (F5, F6) |
| H2 | Folding the guard into the last step of the part is equivalent | **falsified** by read: empty body, `double-write`, shared rule of the inner class (F7) |
| H3 | The parser is the only gate that refuses the new syntax | **partly**: the parser refuses (F1); the desugarer also refuses a second arc from one `final(x.f)` (F2) |
| H4 | `OpsemTrace.positions` can carry the connector without a breaking change | **holds** by read, with an optional field (F3) |
| H5 | The names the user reads would show raw literals for the connector | **holds** by read: `olPositionLabel` returns the literal when it has no class (F4) |
| H6 | The `else` alternative of `case i.else of` is not drawn | **holds**, read and seen in the crop (F8) |
| H7 | The current layout can draw the design without a new dependency | **partly**: dagre gives ranks; routes, back edges and label placement have to be written (F9) |
| H8 | The view already knows the run's position | **holds** (F10) |

## 2. Files read

`frontend/src/model/opsem/opsemParse.ts`, `opsemDesugar.ts`, `opsemFragments.ts`, `opsemCompile.ts`, `opsemSmv.ts` (by
use), `frontend/src/codegen/textual/ui/opsemFragLayout.ts`, `OpsemGraphView.tsx`, `TextualTab.tsx` (line 3034),
`frontend/src/components/editor-v2/sim/simOlRuns.ts`, `frontend/src/codegen/textual/concreteGrammar.ts`,
`annotations.ts`, `ebnfDelta.ts`, `ebnfParse.ts`, the fixtures `frontend/src/model/opsem/__tests__/fixtures/pascal0/`
(`pascal0.frag.opsem`, `pascal0.ebnf`, six `.pas`), tiny..tiny4 fixtures by layout measure, `docs/design/jjsem-fragments-visual/`
(README, `main.html`, `notation.html`, `for.html`, `run.html`, rendered to PNG with playwright), decision rows R-OPS-14,
24, 28, 36, 52, 54..62, 70, 73..80 (`npm run decisions`).

## 3. Q1 — the position after a part

### 3.1 Today

The For of Pascal-0 simulates the new position by hand with a state flag (read,
`pascal0.frag.opsem:8`, `:63-68`):

```
state For f .[active] : bool init false
fragment For f {
  f -> f.body [!f.[active] & eval(f.from) <= eval(f.to)] / f.var.[value] := eval(f.from), f.[limit] := eval(f.to), f.[active] := true
  f -> final  [!f.[active] & eval(f.from) > eval(f.to)]
  f -> f.body [f.[active] & f.var.[value] < f.[limit]] / f.var.[value] := f.var.[value] + 1
  f -> final  [f.[active] & f.var.[value] >= f.[limit]] / f.[active] := false
  final(f.body) -> f
```

The run already rests one step at `f` after the body (`final(f.body) -> f`); that is why option 1 keeps step counts.

The gates (read):
- F1 `opsemParse.ts:265-266`: «// Structural arcs are static, as attributes are (report §2.2): no guard, no effect.» /
  «if (source.k !== 'binder' && (guardSpan || effectsSpan)) {».
- F2 `opsemDesugar.ts:449`: «if (wired.has(slot.feature)) { this.report('fragment-duplicate', item.at, item.span,
  \`a second wiring of final(${slot.binder}.${slot.feature})\`); break; }».
- F3 `opsemCompile.ts:98-99`: «/** pc literal to the M1 id of the position; \`done\` to \`null\`. In preorder, \`done\`
  last. */ readonly positions: ReadonlyMap<string, string | null>;».
- F4 `simOlRuns.ts:82-83`: «export function olPositionLabel(...)» / «if (!text.trace.positions.has(literal)) return
  literal;»; the label is `${cls.toLowerCase()} #${index}` (line 93).

### 3.2 The three options compared

| Layer | 1. `pc` value per guarded part (recommended) | 2. generated state attribute | 3. guard folded into the last step |
|---|---|---|---|
| Parser | accept guard/effects on a `final(x.f)` source (F1); `[else]` | same | same |
| Desugarer | guarded `final(x.f)` → equation `final(C x . f) = conn(x,f)` plus one rule per arc `pc = conn(x,f) & g -> pc := ⟦T⟧, e`; several arcs per source allowed (F2) | → `final(x.f) -> x` plus a generated bool `x.[after_f]` set on entry and tested by the binder's rules (today's For, generated) | rewrite every last step of the inner class with the outer guard, per owner |
| Compiler | positions map gains one literal per (object, guarded slot); rules compiled per owner; `OpsemTrace` gains an optional `connectors` field (rule 11: optional only) | one state var per object; no pc change | per-object guards on a shared rule (Assign) |
| OL program | one op per guarded arc, at the connector | the binder's ops doubled (flag on/off) | substitution of the post-state into the guard (weakest precondition) |
| `.smv` | +1 enum literal per For; −1 bool per For (edge 518 → 434 lines, goldbach 753 → 712, measured) | same as today | fewer literals, more complex guards |
| Steps | equal (measured, §5) | equal (today) | one step fewer per iteration: goldbach 825 would drop |
| Names | `for #1 · after body` needs a label rule; Text tab maps it to the For's line | `for #1` for two different situations | the inner statement's name carries the outer decision |
| Empty body | true branch goes straight to the connector (`initial(f.body) = final(f.body) = conn`): fine, emptybody 7 = 7 | fine | **no last step**: with R-OPS-77 Compound has no position, unbounded unfolding |
| List slot | connector after the last element and on an empty list | fine | last element unknown statically |
| Nested guarded parts | each For its own connector; inner For's final is the outer connector: nested 20 = 20 | fine | inner For's last step is a connector of its own: recursion |
| Body writes loop var | guard reads post-body state: loopvar 14 = 14 | fine | `double-write` (F7) |

F7 (read, `opsemCompile.ts:844`): «if (writes.has(target.attr)) throw new CompileError('double-write', \`rule ${r.index}
assigns ${target.attr} twice on ${id}\`, f.at, id);» — a last step `i := i + 1` joined to the increment
`f.var.[value] := f.var.[value] + 1` writes `i` twice.

### 3.3 Names in the simulation panel, timeline and counterexamples

`olPositionLabel` (F4) would print the raw connector literal (`s_<id>__body`) in the At chip, the timeline and the
counterexample dialog. The new label: `for #1 · after body`, from the optional `connectors` field of the trace.
`olTextMarks` (`simOlRuns.ts:170-181`) sets the Text tab's current line from `trace.positions`; the connector maps to the
For's id there (the line of the For), and carries the slot for the Fragments view (the connector node).

Recommended: option 1, a compiler-made `pc` literal per object and guarded slot, named `<construct> #n · after <slot>`.

## 4. Q2 — `[else]`

- Grammar: `[else]` in the guard place; `else` is already a keyword (of `case`), so `[` `else` `]` cannot be an expression.
- Where: on arcs leaving a part (R-OPS-75) and on binder arcs, whose several guarded steps are the same machine shape;
  not on `initial` or a named exit (they stay unguarded, F1).
- One per source; a second is an error. `[else]` with no guarded sibling: an error (it reads as a fork, R-OPS-75).
- Expansion: `!(g1) & !(g2) & ...` of the sibling guards of the same source, effects untouched.
- A guarded source with no `[else]` and no true guard: today the run gets stuck there (no candidate op, `pc != done`,
  the nucleus reports deadlock). Exhaustiveness cannot be decided statically in general.
- Overlap: already covered, `opsemCompile.ts:869` «Two rule instances on one M1 object whose guards hold together in
  some valuation (memo §5, warning).» (bounded enumeration).

Recommended: allow `[else]` on binder arcs too; a guarded source with no `[else]` gets the warning `fragment-no-else`,
tolerated, never an error.

## 5. Q3 — prototype

Way: inside today's core, per For object a synthetic control object `ForNext` (class `ForNext extends Stmt`, containment
`For.next_` 1..1), fragment For with `final(f.body) -> f.next_` and `final(f.next_) -> final`, and two hand rules on
`ForNext n` (`pc = n & n.owner.var.[value] < n.owner.[limit] -> pc := initial(n.owner.body), increment` and its
negation `-> pc := final(n.owner)`); `state For f .[active]` removed. This is option 1 with the connector spelled as an
object. Run on the nucleus (`olNucleus`) after `compileOpsem`, `.smv` from `opsemToSmv`, nuXmv on the specs of
`pascal0.test.ts:314` for goldbach and `F (pc=done & ...)`, `!halted` for edge. Measured, F5 (`out.txt`):

| Program | steps today = new | pc literals | state vars | nuXmv today / new |
|---|---|---|---|---|
| edge | 23 = 23 | 16 → 19 | 12 → 9 | true,true / true,true |
| goldbach | 825 = 825 | 30 → 31 | 12 → 11 | true,true,false,true / same |
| nearest, guarded | 11 = 11, 12 = 12 | equal | equal | — |
| overflow, divzero | halted = halted | equal | equal | — |
| loopvar `for i := 1 to 5 do begin s := s + i; i := i + 1 end` | 14 = 14 | 6 → 7 | 5 → 4 | — |
| emptybody `for i := 1 to 3 do begin end` | 7 = 7 | 3 → 4 | 4 → 3 | — |
| nested `for i := 1 to 3 do for j := 1 to i do s := s + 1` | 20 = 20 | 5 → 7 | 8 → 6 | — |

Final values equal on every program (goldbach: k15 n30 p8 q23 d5 r3, prime, found, ok all true). No new diagnostic.
F6 (`out77.txt`), R-OPS-77 applied on both sides (Compound `initial -> c.stmts`): edge 20 = 20, goldbach 710 = 710
(R-OPS-77's own numbers), same verdicts, loopvar 11 = 11, emptybody 4 = 4, nested 20 = 20; only `stuck` warnings, the same
on both sides (Compound keeps its literal with no rule). Cost: well under the 25 minutes.

## 6. Q4 — old node to new node

Today's node kinds (read, `opsemFragments.ts:74`): «readonly kind: 'entry' | 'self' | 'sub' | 'block' | 'place' | 'exit'
| 'done' | 'ghost' | 'choice';»; the layout adds the test pill (`test:<i>`), the effect pill (`effect:<i>`) and edges
`rule:<i>`, `attr:<i>`, `link:effect:<i>`, `probe:test:<i>`, `link:choice:...` (`opsemFragLayout.ts`).

| Today | New (R-OPS-73..78) | Where the information goes |
|---|---|---|
| `entry` | initial pseudostate (filled dot) | — |
| `self` + test pill + `probe:` line | one white action/evaluation node: `eval(w.cond)`, or the effect for Assign (R-OPS-76) | test text in the node |
| `sub` | grey part node with submachine mark | — |
| `block` + `place` first/element/following/last | one grey list node with multiplicity `0..*` / `1..*` | place names in the tooltip |
| effect pill on an arc | `/ e` on the transition label (R-OPS-76) | — |
| `choice` (`x.f ?? T`) | two labelled transitions `false & i.else != null` / `false & i.else = null` | — |
| — | connector, small empty circle (R-OPS-75) | drawing only |
| `exit`, `done` | final pseudostate; `done` on a frame | — |
| `ghost` | stays for a target outside the card | — |
| rule numerals (R-OPS-24) | none | tooltip: rule number and source line |
| `attr:` dashed arcs | solid transitions out of the part (structural) | attribute name in the tooltip |
| — | band with the EBNF rule (R-OPS-78) | §9 |

## 7. Q5 — edit bar, rows and tests to amend

Edit operations today (read, `opsemFragLayout.ts:1321-1376`): self → add-step; I → start; slot → wire, catch; test pill
→ edit-test; rule/attr arc → retarget, fallback, guard, effects, to-test, raise; accelerators `opsemFragLayout.ts:1160-1163`.

- Merged node (position and test): one selection offers add-step and edit-test both; the bar shows the union, keyed on
  the node, edit-test opening the box over the node text.
- Connector: selecting it selects the wiring source `final(x.f)`: add guarded arc, `[else]`; selecting one transition
  out of it gives retarget, guard, effects, as a rule arc today.
- To complete (R-OPS-62): its entries are lines of text and stay; a missing arc out of a connector becomes an entry
  `final(f.body) -> ...`.
- Rename and Cmd+Z: unchanged, they act on the text; the connector has no name to rename.
- Create fragments (R-OPS-55): unchanged (it writes text).

Rows to amend, Alfonso's, one by one:
1. R-OPS-24 (rule numerals on edges): retired by R-OPS-73; numerals to the tooltip.
2. R-OPS-28 (evaluation pill joined to its position): retired; the node is the evaluation (R-OPS-74).
3. R-OPS-54 (effects as pills on arcs): retired by R-OPS-76.
4. R-OPS-70 (choice node for `??`): already overtaken by R-OPS-73; to mark superseded.
5. R-OPS-14 (dashed edges from position-valued attributes): wording, the structural arcs become solid transitions.
6. R-OPS-52 (no label on `final` wiring): holds, except that a guarded wiring now carries `[g] / e`.
7. R-OPS-57 (every control slot drawn): holds; a sentence on list nodes.
8. R-OPS-62 (To complete): holds; a sentence on the connector entry.
9. R-OPS-55, 56, 58, 59, 60, 61: unchanged (text and diagnostics, not drawing).

Tests that would change by design: `opsemFragments.test.ts` (node kinds, places, choice), `opsemFragLayout.test.ts`
(pills, numerals, edit-bar keys), `opsemOptionalSlot.test.ts` (choice node).

## 8. Q6 — layout

Today (read, `opsemFragLayout.ts:17` «import dagre from '@dagrejs/dagre';»): dagre ranks top to bottom, spline curves.
Measured (F9, `layout.txt`; crossings and overlaps counted by the prototype on the laid-out geometry):

| Fragment | size | crossings | label on a line | line through a node |
|---|---|---|---|---|
| Pascal-0 Block | 473x286 | 0 | 0 | 0 |
| Compound | 506x260 | 1 | 0 | 0 |
| If | 299x418 | 0 | 0 | 0 |
| While | 207x282 | 0 | 0 | 0 |
| Repeat | 663x390 | 2 | 0 | 1 |
| For | 1629x282 | 0 | 1 | 0 |
| Assign | 283x274 | 0 | 0 | 0 |
| tiny4 (rules) If | — | 7 | 6 | — |
| tiny4 (rules) For | — | 7 | — | 2 |
| tiny4 (rules) Program | 4677 wide, 9 ghosts | — | — | — |
| tiny3 (rules) Block | — | 4 | 4 | — |
| tiny (rules) If | 1474x260 | 3 | 2 | 0 |

Semantics in the repo (`git grep` of `^control` / `^fragment`): only test fixtures, `pascal0.frag.opsem`, tiny (rules),
tiny2 (`.frag`, rules, `.owner`), tiny3 (`.frag`, rules), tiny4 (`.frag`, rules); `expr` has an EBNF only; nothing in
`public/` or `docs/`. Written fragments draw cleanly but for one crossing on Block/Compound and three on tiny4 For;
rules-form semantics draw badly (places and ghosts multiply).

To write, no new dependency: keep dagre for ranks and order; route edges orthogonally between ranks; back edges (loop
to `f.body`, While's return) on the left margin; labels placed on the free side of their segment, with a collision pass
against nodes and lines; the main flow on one vertical axis as in `main.html`.

Known defect (F8, read `opsemFragments.ts:364-365`): «if (f.many) return { k: 'block', ... }» / «return { k: 'obj',
cls: f.type, exact: false, end: { k: 'sub', feature: name }, ... };» — a single-valued slot is always present to the
symbolic evaluator, never `alts` with null as `first` is (`:351-353`), so `case i.else of Stmt s: initial(s) ; else:
final(i)` draws the arm only (crop `docs/discovery/crops/pascal0_app_fragments.png`). Fix: on an optional slot (lower 0)
return `alts` [present, null].

## 9. Q7 — the band

Two sources (read): the stored text, `ebnfDelta.ts:25-30` «export const TEXTUAL_EBNF_KEY = 'textEbnf';» and
`storedEbnf(lookup, metamodelId)`, used when the record says `primary: 'ebnf'` (`annotations.ts:118`, read at
`TextualTab.tsx:3034`); otherwise the printer `concreteGrammarEbnf` (`concreteGrammar.ts:1321`, one rule per line). The
stored text is kept whole; one rule is cut from it by `parseEbnf` (`ebnfParse.ts:498`), whose `EbnfRule` has `name` and
`span` (`:83-89`). Pascal-0: 24 rules, the longest For at 108 characters with its `(* extends Stmt *)` comment; the band
wraps at the card width, breaking between top-level items, and replaces the comment by the `extends` mark. A class with
no rule (abstract `Stmt` has only the alternation `Stmt_ ::= Compound | If | ...`): the title alone (R-OPS-78).

## 10. Q8 — the run

F10 (read, `OpsemGraphView.tsx:733-735`): «// P-2026-12-13-0015: the run's position, as the Model view reads it; only
done on a frame card draws it.» / «const simRun = modelId ? getSimOlText(modelId) : null;». `OlTextMarks` is
`{ current, values }` (`simOlRuns.ts:180`).

- Current node: available (the M1 id; the connector needs A1's field).
- Open parts: the ancestor chain of the current id through the containment of the model (owner and place): computable,
  not computed.
- `2 of 2`: the index of the current element in its list, from the same chain.
- Arcs taken: the run's trace has the operation of each step; operation → rule (`OpsemTrace.operations`) → fragment item
  (desugar origin): the link item → drawn arc has to be written.
- Program text position: the Text tab already highlights the current statement; the band shows its text (R-OPS-79).
- Controls: the run pill and drawer (R-LN-7, R-LN-8: continue, step back, step, stop; Variables, Breakpoints, Trace).
  `run.html` draws Back/Step/Run/Reset in the view: that would double them.

Recommended: no run controls in the Fragments view; it reads the run and the pill drives it.

## 11. Q9 — slices

| # | Slice | Files | Estimate | Acceptance | Risks |
|---|---|---|---|---|---|
| B0 | `else` of an optional slot drawn | `opsemFragments.ts`, its test | small | If in rules form draws `else:` to final | other derived cards gain an arc |
| A1 | connector position: guard/effects on `final(x.f)`, several arcs per source, compiler literal, `OpsemTrace.connectors?`, label `· after slot`, For of Pascal-0 rewritten | `opsemParse.ts`, `opsemDesugar.ts`, `opsemCompile.ts`, `opsemTypes.ts`, `simOlRuns.ts`, `pascal0.frag.opsem`, tests | one lane | §5 numbers reproduced in `pascal0.test.ts` | the `.smv` naming of a new literal; nondeterminism check per owner |
| A2 | `[else]`, `fragment-no-else` | parser, desugarer, tests | small | expansion and the two errors | interaction with `UNDER_CONSTRUCTION` |
| B2 | orthogonal layout on dagre ranks | `opsemFragLayout.ts`, tests | one lane | Pascal-0 cards against `main.html`: 0 crossings, 0 labels on lines | width of For; rules-form cards |
| B3 | band | `OpsemGraphView.tsx`, a pure helper, test | small | Pascal-0 band equals the stored rule | wrapping long rules |
| B1 | new drawing model (four node kinds, labels `[g] / e`, connector) and edit bar re-keyed | `opsemFragments.ts`, `opsemFragLayout.ts`, `OpsemGraphView.tsx`, tests | one to two lanes | every R-OPS-55..62 probe green on the new nodes | the test rewrites (§7); edit-bar regressions |
| C1 | run overlay (current, open parts, arcs taken, path, `2 of 2`) | `OpsemGraphView.tsx`, `simOlRuns.ts`, a helper | one lane | edge stepped to the end, overlay matches the Text tab | item → arc mapping |

Order: B0; then A1 beside B2 and B3; A2 after A1; B1 after A1 (it draws the connector) and after B2; C1 last. No file of
the §3.1 critical zone: `opsem/`, `codegen/textual/ui/` are outside it, and `sim/simOlRuns.ts`, though under
`components/editor-v2`, is not in the list.

## 12. Questions for Alfonso

1. Representation of the position after a part. Recommended: option 1, a compiler-made `pc` literal per object and guarded slot.
2. `[else]` on binder arcs. Recommended: allow it, same expansion.
3. Guarded source with no `[else]`. Recommended: warning `fragment-no-else`, never an error.
4. Run controls in the Fragments view. Recommended: none, reuse the pill.
5. The rows of §7 (R-OPS-24, 28, 54, 70 retired; 14, 52, 57, 62 reworded). Recommended: amend them when B1 lands, not before.
6. First slice. Recommended: B0, alone and small, then A1.

## 13. Findings

```findings
{"id":"P-2026-12-17-2347#F1","hypothesis":"The parser refuses a guard or an effect on an arc leaving a part","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemParse.ts","blob":"49d20c0b8022910cdbf18a2f0133a9a3b897dbae","lines":"265-266"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemParse.ts","blob":"49d20c0b8022910cdbf18a2f0133a9a3b897dbae"}],"quote":"if (source.k !== 'binder' && (guardSpan || effectsSpan)) {"}
{"id":"P-2026-12-17-2347#F2","hypothesis":"The desugarer refuses a second arc from one final(x.f)","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"80a77fa9b3b58e33416a3a46f44cba25eaf3339e","lines":"449"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"80a77fa9b3b58e33416a3a46f44cba25eaf3339e"}],"quote":"if (wired.has(slot.feature)) { this.report('fragment-duplicate'"}
{"id":"P-2026-12-17-2347#F3","hypothesis":"OpsemTrace.positions maps a pc literal to one M1 id, so a connector needs an optional field","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemCompile.ts","blob":"7313d13c93b04665788ee423d831c5f0df94ad3b","lines":"98-99"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemCompile.ts","blob":"7313d13c93b04665788ee423d831c5f0df94ad3b"}],"quote":"readonly positions: ReadonlyMap<string, string | null>;"}
{"id":"P-2026-12-17-2347#F4","hypothesis":"The simulation labels would show a raw literal for a connector","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/components/editor-v2/sim/simOlRuns.ts","blob":"0b799ed3df0956d0172cb35af03f9cb6c6db50b7","lines":"82-83"}],"depends_on":[{"path":"frontend/src/components/editor-v2/sim/simOlRuns.ts","blob":"0b799ed3df0956d0172cb35af03f9cb6c6db50b7"}],"quote":"if (!text.trace.positions.has(literal)) return literal;"}
{"id":"P-2026-12-17-2347#F5","hypothesis":"A pc value per guarded part gives the same steps, values and nuXmv verdicts as today's For","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/pascal0/pascal0.frag.opsem","blob":"7d4099e3e76d6622113dcbe578dfdcbb604eb133","lines":"63-68"}],"depends_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/pascal0/pascal0.frag.opsem","blob":"7d4099e3e76d6622113dcbe578dfdcbb604eb133"},{"path":"frontend/src/model/opsem/opsemCompile.ts","blob":"7313d13c93b04665788ee423d831c5f0df94ad3b"},{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"80a77fa9b3b58e33416a3a46f44cba25eaf3339e"}],"quote":"final(f.body) -> f"}
{"id":"P-2026-12-17-2347#F7","hypothesis":"Folding the increment into the last step of a body that writes the loop variable is refused","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemCompile.ts","blob":"7313d13c93b04665788ee423d831c5f0df94ad3b","lines":"844"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemCompile.ts","blob":"7313d13c93b04665788ee423d831c5f0df94ad3b"}],"quote":"if (writes.has(target.attr)) throw new CompileError('double-write'"}
{"id":"P-2026-12-17-2347#F8","hypothesis":"A single-valued slot is never null to the symbolic evaluator, so the else alternative is not drawn","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"f1e2dd34cb8b2c063b1db825f52ec1708f9271e0","lines":"364-365"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"f1e2dd34cb8b2c063b1db825f52ec1708f9271e0"}],"quote":"return { k: 'obj', cls: f.type, exact: false, end: { k: 'sub', feature: name }, text: `${t.text}.${name}` };"}
{"id":"P-2026-12-17-2347#F9","hypothesis":"The Fragments layout is dagre with no orthogonal routing","outcome":"partly","kind":"measured","rests_on":[{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"d3eaf56344de3838fe646aecf2a9c27c5a7669f6","lines":"17"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"d3eaf56344de3838fe646aecf2a9c27c5a7669f6"},{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"f1e2dd34cb8b2c063b1db825f52ec1708f9271e0"}],"quote":"import dagre from '@dagrejs/dagre';"}
{"id":"P-2026-12-17-2347#F10","hypothesis":"The Fragments view already reads the run's position","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"c7395b80666c286c8c2aa5f164e700f13b68ff04","lines":"734"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"c7395b80666c286c8c2aa5f164e700f13b68ff04"},{"path":"frontend/src/components/editor-v2/sim/simOlRuns.ts","blob":"0b799ed3df0956d0172cb35af03f9cb6c6db50b7"}],"quote":"const simRun = modelId ? getSimOlText(modelId) : null;"}
{"id":"P-2026-12-17-2347#F11","hypothesis":"The band can read a class's rule from the stored EBNF text","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ebnfDelta.ts","blob":"867ac8eac631eda07428c81a762c6c25d9f823cb","lines":"25"}],"depends_on":[{"path":"frontend/src/codegen/textual/ebnfDelta.ts","blob":"867ac8eac631eda07428c81a762c6c25d9f823cb"},{"path":"frontend/src/codegen/textual/ebnfParse.ts","blob":"5b027bd42188aa12fd01fd9db4d01e470f1e343d"}],"quote":"export const TEXTUAL_EBNF_KEY = 'textEbnf';"}
```
