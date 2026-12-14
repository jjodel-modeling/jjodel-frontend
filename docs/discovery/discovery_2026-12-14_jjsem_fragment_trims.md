# Discovery — JjSem Fragments view trims: arrow to the test, rule lines out of the card, no `final` captions

- Prompt-ID: P-2026-12-14-1330 (`docs/prompts/claude_2026-12-14_1330_prompt_jjsem_fragment_trims.md`), chat C-2026-12-14-1317
- Session: 6656ee06-adc5-4337-94ca-12c35e9af4c6, unattended (`/lane auto`)
- Tree: `~/jjodel-w-jjsem-trims`, branch `jjsem-fragment-trims`, HEAD `994b06a3b` (trunk merge `d7941c8a4` plus the prompt)
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- Phase 1, read-only on code. This report is a set of hypotheses with evidence, not a definitive reference: whoever uses it downstream rereads the real files.

## 1. Objective

Find what each of Alfonso's three remarks on the card `IF i` touches (layout helper, view, SCSS, tests, the Model view), crop the card as it is now and three mocks of the test pill, and answer whether the grammar already lets one rule carry both branches of a test.

## 2. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | The line to the test pill has no head because of one switch, `opsemArcHasHead`, and making it `true` for `test` draws the head in the edge's own style with no SCSS change. | holds (§4.1) |
| H2 | The rule lines are one `<ol>` in the view, and the arcs already carry the hover link (`hotOf` and the span to Monaco), so removing the block loses only the rule's text, which can go into the arc's `<title>`. | holds (§4.2) |
| H3 | The rule lines have a click link to the editor that a numeral could reuse. | falsified (§4.2) |
| H4 | The `final` texts on the card are two things: the caption under the bull's eye and the label `final` on the dashed wiring arcs, both in this module and its view. | holds (§4.3) |
| H5 | The Model view draws none of the three things changed (test pill, rule lines, `final`), so it needs no change. | holds (§4.4) |
| H6 | The grammar already lets one item carry both branches, and the fixtures still write the two-rule form. | partly: first half holds, second falsified for the fragment fixtures (§5) |

## 3. Files read (full paths)

- `/Users/alfonso/jjodel-w-jjsem-trims/frontend/src/codegen/textual/ui/opsemFragLayout.ts` (lines 55-259, 427-450, 493-494, by grep elsewhere)
- `/Users/alfonso/jjodel-w-jjsem-trims/frontend/src/codegen/textual/ui/OpsemGraphView.tsx` (lines 96-195, 262-341, 384-683, 1041 by grep)
- `/Users/alfonso/jjodel-w-jjsem-trims/frontend/src/codegen/textual/ui/OpsemGraphView.scss` (lines 205-216, 318-332, 396-440, 490-520)
- `/Users/alfonso/jjodel-w-jjsem-trims/frontend/src/codegen/textual/ui/TextualTab.tsx` (lines 3262-3322)
- `/Users/alfonso/jjodel-w-jjsem-trims/frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts` (by grep only)
- `/Users/alfonso/jjodel-w-jjsem-trims/frontend/src/model/opsem/opsemFragments.ts` (lines 1-175, 590-687)
- `/Users/alfonso/jjodel-w-jjsem-trims/frontend/src/model/opsem/opsemParse.ts` (lines 251, 344-364 by grep)
- `/Users/alfonso/jjodel-w-jjsem-trims/frontend/src/model/opsem/opsemDesugar.ts` (lines 52-56)
- `/Users/alfonso/jjodel-w-jjsem-trims/frontend/src/model/opsem/__tests__/fixtures/tiny{,2,3,4}/*.opsem` (by grep; tiny2 If fragment 34-41, tiny3 34-43, tiny.opsem whole)
- `/Users/alfonso/jjodel-w-jjsem-trims/docs/decisions.md` (R-OPS rows 8890-8990)
- Probe, gitignored: `frontend/scripts/probe/_tmp_jjsem-trims.ts` (setup copied from `_tmp_jjsem-heads`, P-2026-12-14-0950); output `/tmp/_tmp_jjsem_trims.json`.

## 4. Findings

### 4.1 Arrow to the test (remark 1)

- read, `opsemFragLayout.ts:493-494`: `export function opsemArcHasHead(kind: FragEdgeData['kind'] | undefined): boolean {` / `return kind !== 'test';`. The view asks it: `OpsemGraphView.tsx:525` `const arrow = opsemArcHasHead(e.data?.kind) ? opsemArcHead(e.points, on) : null;`. One switch.
- read, `OpsemGraphView.scss:209-211`: `// ... a path of its own carrying \`opsem-graph__line\`, so it takes the stroke colour and width of its edge in every state (attr, on, selected, pending, test).` The test line is `stroke: var(--color-border-hover); stroke-width: 1;` (`OpsemGraphView.scss:505-507`): the head will be the same thin grey, accent when on (`:510-511`). No SCSS change for the head.
- read, comments that state the old rule and become false: `opsemFragLayout.ts:66` `/** \`test\`: the unarrowed line from a position to the pill of its test. */`; `OpsemGraphView.tsx:532` `{/* The line to the pill of a test has no arrowhead: the run does not go there, it is evaluated there. */}`.
- read, tests that pin no head: `opsemFragLayout.test.ts:1597` `expect(opsemArcHasHead('test')).toBe(false);`. `opsemArcMarkerEnd` (`opsemFragLayout.ts:177-178`, `return kind === 'test' ? undefined : ...`) has no caller in the views since P-2026-12-14-0950 (`:168-169`, `TODO: cleanup`), pinned by `opsemFragLayout.test.ts:1475-1476`. Rule 9: I leave it as it is and say so.
- measured, probe on tiny3, HEAD `994b06a3b`: on `If` the edges are `entry:start^ probe:test:0:test rule:0:rule^ rule:1:rule^ attr:0:attr^ attr:1:attr^` (`^` = has a head): every arc but the test line has one. The test line is 46 px long and ends on the pill's top border (the dagre box is the pill's box, 100 x 22; the line enters through the flat top, so the tip lands on the drawn border, measured cut at 45.8 of 46).
- Pill variants, mocked in the DOM by the probe (head drawn as `opsemArcHead` draws it, h 9, half 4.5):
  - (a) pill as now: `docs/discovery/crops/jjsem_trims_if_pill_a.png`.
  - (b) pill with a dashed border (`stroke-dasharray: 4 3`): `docs/discovery/crops/jjsem_trims_if_pill_b.png`. One SCSS line on `&__test rect`. Caveat: dashed already means a wiring arc on the card (`attr`), so dashed now means "not a step" on two kinds of mark; consistent, but the pill's border and the dashed arcs share a grammar.
  - (c) UML choice diamond, 26 x 26, expression to its right: `docs/discovery/crops/jjsem_trims_if_pill_c.png`. The mock shows the cost: the branches still leave from the pill's box, not from the diamond's corners, so a real (c) needs the layout node to be the diamond plus the text, the branches to start on the diamond's border (an `endOnRing`-like helper for a rhombus), and the text box to move. It also reverses R-OPS-28, whose reason is that `A diamond is a pseudostate in UML and reads as a place \`pc\` could be at, which F7 forbids` (`docs/decisions.md`, R-OPS-28).

### 4.2 Rule lines out of the card (remark 2)

- read, the block: `OpsemGraphView.tsx:652-663`, `<ol className="opsem-frag__rules" aria-label={\`The rules of ${f.cls}\`}>` with one `<li>` per `f.rules`, `onMouseEnter={() => onHot(h, r.span ?? null)} onMouseLeave={() => onHot(null, null)}`. Styles `OpsemGraphView.scss:400-439` (`&__rules`, `&__rule`, `&__rule--on`, `&__numeral`, `&__text`); `command grep -rn "opsem-frag__rule\|opsem-frag__numeral" frontend/src` finds no other user (positive control: the same search finds the three `opsem-frag__caption` sites).
- measured: on `If` the block is 314.4 x 51 px of a 463 px card (11 %); lines `⑤i -> test eval(i.cond) { true  -> i.then }` and `⑥i -> test eval(i.cond) { false -> i.else }`. On `While` 51 px, on `Program` 27 px (`initial -> p.body`, no numeral).
- read, the arc already does what the line does on hover: `OpsemGraphView.tsx:480` `const enter = (e) => { setHoveredEdge(e.key); onHot(e.data?.hot ?? null, e.data?.span ?? null); };` and `:479` `isOn` lights every arc whose `hot` equals the hovered one. `onHot` (`:1041`) sets the view's `hovered` and calls `onHoverSpan(span)`, which is `markSpan` in `TextualTab.tsx:3307-3316`: a decoration on the span in Monaco when the cards draw the editor's text. So `hotOf` highlighting and the Monaco mark keep working from the arc with the block gone.
- read, what is lost: the rule's text. The arc's `<title>` is `e.data.tip` (`OpsemGraphView.tsx:530`), built at `opsemFragLayout.ts:234-236`: `rule ${e.rule} on ${f.binder}: <guard> ...`, which does not carry the line text. Phase 2 adds the line's text (`f.rules` by rule number, already in `OpsemFragment.rules`) to the tip of the solid arcs, so the native `<title>` shows it. The labels (`:549`) share that tip.
- H3 falsified, read: the `<li>` at `OpsemGraphView.tsx:656-657` carries only `onMouseEnter`/`onMouseLeave`, no `onClick` (read of lines 652-663, whole block). There is no reveal link to reuse: `selectSpan` (`TextualTab.tsx:3268-3275`) sets the editor's selection when a card selection changes (`OpsemGraphView.tsx:767-774`) but does not reveal the line. Per the prompt, the click on a numeral is skipped in Phase 2.
- read, R-OPS-24: `A fragment card shows the rule lines it comes from, numbered, with the numeral on the solid edge.` Phase 2 amends it with a new row (numerals stay, lines go, text in the arc's tooltip).

### 4.3 No `final` captions (remark 3)

- read, the caption under the bull's eye: `OpsemGraphView.tsx:602-611`, the unnamed exit draws `<text className="opsem-frag__caption" ...>{n.label}</text>` (`:609`). The named exit point keeps its caption (`:598`), `done` keeps its own (`:621`, and `:318` in the Model view).
- read, the size: `opsemFragLayout.ts:117-120` `export function eyeSize(label: string) { return { width: Math.max(2 * EXIT_R + 4, label.length * CHAR_W + 8), height: 2 * EXIT_R + LINE_H + 4 }; }`, used for the final and the named exit (`:205`), `done` on a frame (`:206`) and `done` in the Model view (`OpsemGraphView.tsx:103`). The ring is drawn at the top of the box: `ringY = n.y - n.h / 2 + EXIT_R + 1` (`OpsemGraphView.tsx:119`, inlined at `:603`). Measured: the drawn `exit:final` group is 33 x 38 on `If` and `While` (ring plus caption); its layout box is `eyeSize('final')` = 43 x 38 (read: 5 x `CHAR_W` + 8). Without a caption the box can be `2 * EXIT_R + 2` square (22 x 22, the ring centred, `ringY` unchanged in formula), so `eyeSize` takes the caption as optional; `done` and the named exit keep 38 px. Test `opsemFragLayout.test.ts:1171` pins `eyeSize('done')` = 36 x 38 and stays.
- read, the arc labels: `opsemFragLayout.ts:244` every link gets `lines: [{ text: \`${l.attr}${alt}\`, write: false }]`; a wiring has `attr: 'final'` (`opsemFragments.ts:665-666`), a catch the exit's name (`:680`).
- measured, which dashed arcs reach the bull's eye on tiny3: on `If` `attr:0=final`, `attr:1=final` (both into `exit:final`); on `While` only `attr:1=break` (a catch) goes into the bull's eye, while `attr:0=final` goes into `w` (`final(w.body) -> w`) and `attr:2=continue` into `w`; on `Program` both `final` arcs go into places and `done`, none into a bull's eye (a frame has no final).
- So "arcs into the fragment's final carry no label" read literally also strips `break` from the catch on `While`, whose exit point mark on the slot (`MARK_R` 5, `OpsemGraphView.tsx:640-649`) has no caption, only a `<title>`: the catch would lose its visible name. Q3.
- read, R-OPS-44 (the row that captions the self final `final`): `the Fragments view captions the self final \`final\`, with no binder`. Phase 2 amends it with a new row; R-OPS-14 (`Dashed edges ... labelled with the attribute name`) is amended for the arcs into the final only.

### 4.4 The Model view (H5)

- read, `OpsemGraphView.tsx:99-115` (`modelLayout`) and `:272-334`: nodes are positions, `done` and ghosts; edges are rules (`opsem-graph__edge--rule`) and links (`attr`), every one with a head (`:277`); no test pill, no rule list, no `final` node (the Model view instantiates, so the final of a construct is already the position it leads to). `done` keeps its caption (R-OPS-45). Nothing of the three changes applies; Phase 2 takes the Model view crop only to show it unchanged.

## 5. One rule with two branches (report only)

- read, the grammar already has it: `opsemParse.ts:344` `/** \`x -> test e { true -> T [/ effects] [;] false -> T [/ effects] }\`, the branches in either order. */`, built at `:364` `return { k: 'test', source, test, testSpan, branches: { true: seen.true!, false: seen.false! }, at, span };`.
- read, the fragment fixtures already write it, every test: `tiny2.frag.opsem:27-29` (While), `:35-37` (If); `tiny3.frag.opsem:27-29`, `:37-39`; `tiny4.frag.opsem:27-29`, `:37-39`, `:56-58` (For). The two-rule form survives only in the core texts, which are rules, not fragments: `git grep -c "rule If i"` gives 2 in each of `tiny/tiny.opsem`, `tiny2/tiny2.opsem`, `tiny2/tiny2.owner.opsem`, `tiny3/tiny3.opsem`, `tiny4/tiny4.opsem` and nowhere else in the tree outside `docs/` (positive control on the same command: `-> test eval` matched the three frag fixtures and five test files). No example outside the test fixtures.
- So the two lines ⑤ ⑥ do not come from the text: one `test` item desugars to two core rules, and the card lists one line per core rule. `opsemFragments.ts:627` refuses anything else (`has ${rs.length} rules, not two`), and `:638` writes each line as `${head} { ${slice(branch.span)} }`, the head repeated. The origin map says it outright: `opsemDesugar.ts:54` `/** By rule number of the core (1-based, text order); the two rules of a \`test\` item share one origin. */`.
- What merging the numbering would change: numerals are the numbers of the compiled program (R-OPS-24, `opsemFragments.ts:612` `// The rule numbers of each item, from the origin map: the numbers of the compiled program.`). The Model view's tooltip says `rule ${e.data.edge.rule}` (`OpsemGraphView.tsx:256`) and `hotOf` lights by `rule:N` (`opsemFragLayout.ts:63`), across both views. One numeral per item would make the card's numbers differ from the compiled ones (every rule after the first test shifts down by one per test before it), or need a second numbering (⑤a, ⑤b) mapped to the compiled one. With the rule lines gone (remark 2) the duplicated head disappears from the card anyway; the two numerals stay on the two branch arcs, and their tooltips show the item's text once with the branch. Q4.

## 6. Plan for Phase 2 (after GO)

1. `opsemArcHasHead` returns `true` for every kind; comments at `opsemFragLayout.ts:66`, `OpsemGraphView.tsx:532` corrected; test `:1597` inverted; pill variant per the GO, default (b): one SCSS rule `stroke-dasharray` on `&__test rect`, plus the pill's `<title>`. Crop.
2. The `<ol>` block and its SCSS (`&__rules` .. `&__text`) leave the card: Rule 9 says not to remove apparently unused code, but this is a requested removal of a rendered block, so the JSX goes and the SCSS rules are removed with it (else they are dead CSS); I will flag it in the diff. The tip of a solid arc carries the rule line's text; new test on `fragmentLayout`'s tip. No click (H3).
3. `eyeSize(label, caption = true)`; the unnamed final sized without a caption, its `<text>` dropped; the dashed arcs into the unnamed final get `lines: []` when their attribute is `final` (Q3 default); tests for both.
4. New R-OPS rows amending R-OPS-28 (line to the pill arrowed, pill dashed), R-OPS-24 (rule lines out, numerals stay, text in the tooltip), R-OPS-44 and R-OPS-14 (no `final` caption, no `final` label into the final). Log entry, crops of `If`, `While`, Model view, Status flip.

Files of Phase 2: `opsemFragLayout.ts`, `__tests__/opsemFragLayout.test.ts`, `OpsemGraphView.tsx`, `OpsemGraphView.scss`; docs: `docs/decisions.md`, the log entry, the crops, the prompt's Status. Four code files, within DOVE.

## 7. Risks

- Removing the rule block shortens every card by 27-51 px; the edit bar's text boxes are placed from client rects of labels and pills (`OpsemGraphView.tsx:823-833`), not from the block, so they are unaffected (read).
- The label `final` on dashed arcs is read by tests (`opsemFragLayout.test.ts:163` pins `'sub:body → exit:final [break] attr'`); dropping `final` labels changes other pinned strings, to be updated in the same commit.
- Rule 14 (default view migration) does not apply: no `DV.tsx` or `defaultViewTemplate.ts` involved; persisted state unchanged.

## 8. Open questions

1. Pill: (a) as now, (b) dashed border, (c) UML choice diamond? Recommended: (b), the default; (c) costs a layout change and reverses R-OPS-28's reason.
2. Click on a numeral to reveal the rule in Monaco: no link exists to reuse (H3); open a ticket for it, or drop it? Recommended: a ticket.
3. Which dashed arcs into the unnamed final lose their label: only those of attribute `final`, or every one (catches such as `break` included)? Recommended: only `final`; a catch keeps its exit's name, its slot mark has no caption.
4. `final` labels on wirings into other positions (`final(w.body) -> w` on While, the Program frame): keep, as the remark names only the bull's eye, or drop everywhere since dashed already reads as "when the slot ends"? Recommended: keep in this lane, ask Alfonso on the crops.
5. Numbering of a test item's two branches (§5): keep the two compiled numbers on the two branch arcs? Recommended: keep; any merge waits for its own lane, since it touches the compiled numbering both views share.

## 9. Crops (Phase 1)

- `docs/discovery/crops/jjsem_trims_if_now.png`: the card `If i` of tiny3 as it is at `994b06a3b`.
- `docs/discovery/crops/jjsem_trims_if_pill_a.png`, `_b.png`, `_c.png`: the SVG of that card with an open head on the line to the test and the pill drawn as (a), (b), (c), mocked in the DOM by the probe; nothing of it is in the code.

```findings
{"id":"P-2026-12-14-1330#F1","hypothesis":"The line to the test pill has no head because of one switch, opsemArcHasHead","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"072cdecac4cce045f746c0f7959a0d295d520b8d","lines":"493-494"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"2f80ac9f3614de434e139dfd3cd397825a1e279c"},{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.scss","blob":"34d0cd47f748fb59c9d5b635cfdebab424ddf1b8"}],"quote":"return kind !== 'test';"}
{"id":"P-2026-12-14-1330#F2","hypothesis":"The arrowhead path carries opsem-graph__line and takes the stroke of its edge, test included","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.scss","blob":"34d0cd47f748fb59c9d5b635cfdebab424ddf1b8","lines":"209-211"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"072cdecac4cce045f746c0f7959a0d295d520b8d"}],"quote":"so it takes the stroke colour and width of its edge in every state (attr, on, selected, pending, test)"}
{"id":"P-2026-12-14-1330#F3","hypothesis":"The rule lines have a click link to the editor that a numeral could reuse","outcome":"falsified","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"2f80ac9f3614de434e139dfd3cd397825a1e279c","lines":"652-663"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/TextualTab.tsx","blob":"975123c94ffb631dfd97bbedc8be6f0eb601cad8"}],"quote":"onMouseEnter={() => onHot(h, r.span ?? null)} onMouseLeave={() => onHot(null, null)}>"}
{"id":"P-2026-12-14-1330#F4","hypothesis":"Hovering a solid arc already lights its rule by hotOf and marks its span in Monaco","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"2f80ac9f3614de434e139dfd3cd397825a1e279c","lines":"479-480"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/TextualTab.tsx","blob":"975123c94ffb631dfd97bbedc8be6f0eb601cad8"},{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"072cdecac4cce045f746c0f7959a0d295d520b8d"}],"quote":"const enter = (e: PlacedEdge<FragEdgeData>): void => { setHoveredEdge(e.key); onHot(e.data?.hot ?? null, e.data?.span ?? null); };"}
{"id":"P-2026-12-14-1330#F5","hypothesis":"eyeSize reserves the caption's room for every bull's eye, the unnamed final included","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"072cdecac4cce045f746c0f7959a0d295d520b8d","lines":"117-120"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"2f80ac9f3614de434e139dfd3cd397825a1e279c"}],"quote":"return { width: Math.max(2 * EXIT_R + 4, label.length * CHAR_W + 8), height: 2 * EXIT_R + LINE_H + 4 };"}
{"id":"P-2026-12-14-1330#F6","hypothesis":"Every dashed link is labelled with its attribute, final for a wiring","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"072cdecac4cce045f746c0f7959a0d295d520b8d","lines":"244"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"84cee610d59daf0f590eaa7cdd17387030f6f307"}],"quote":"edges.push({ key: `attr:${i}`, from, to: opsemFragKey(l.to), lines: [{ text: `${l.attr}${alt}`, write: false }],"}
{"id":"P-2026-12-14-1330#F7","hypothesis":"The grammar already lets one test item carry both branches","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemParse.ts","blob":"cf354ba36771595a07b64a7d4da48b5a02f2a977","lines":"344"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"c66320e40067011041764e3ccc90ec50266c3ca7"}],"quote":"/** `x -> test e { true -> T [/ effects] [;] false -> T [/ effects] }`, the branches in either order. */"}
{"id":"P-2026-12-14-1330#F8","hypothesis":"The fragment fixtures still write the If as two rules","outcome":"falsified","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.frag.opsem","blob":"3717fd505598f20fe87bef1ad07c6ae3dc62bacf","lines":"37-39"}],"depends_on":[],"quote":"i -> test eval(i.cond) {"}
{"id":"P-2026-12-14-1330#F9","hypothesis":"The two rule lines of a test come from the card listing one line per compiled rule, the head repeated","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"84cee610d59daf0f590eaa7cdd17387030f6f307","lines":"638"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"c66320e40067011041764e3ccc90ec50266c3ca7"}],"quote":"lines.push({ rule: rs[i], text: head ? `${head} { ${slice(branch.span)} }` : '', span: item.span });"}
```
