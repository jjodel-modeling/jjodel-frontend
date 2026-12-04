# Discovery 2026-11-28 — the drone and UML fixtures on the trunk (picker fix only)

- Prompt-ID: P-2026-11-28-0100 (chat C-2026-11-27-2037, front dcn)
- Prompt file: `docs/prompts/claude_2026-11-28_0100_prompt_fixture_check_on_trunk.md` (`d328efe43`)
- Session: `65ed337c-d03e-4f3b-a3e1-3234b6698346`
- Tree: `~/jjodel-w-fixcheck`, branch `fixture-check`, HEAD `d328efe43` = trunk `07b0d0640` + `f99a43139` + `a72ec05c6`
  (probe-only `pickViewpoint` fix) + the prompt commit
- Executor model: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it re-reads the real files.

## Hypotheses under test

1. **H1: the drone fixture fails on the trunk as it does on `dcn-notation`.** Holds (measured, run 1 below).
2. **H2: the UML fixture fails on the trunk as it does on `dcn-notation`.** Holds (measured, run 2 below).
3. **H3: both failures come from `dcn-notation` (R-GV-19, `content: 'above'`).** Falsified: both happen on the trunk
   without it, so both predate the branch.

## Runs (measured, this phase, on `d328efe43`)

One run each, through `lane-run probe`, ports 3186 and 3185, no `GV_SAVE`:

```
node frontend/scripts/lane-run.mjs probe ~/jjodel-w-fixcheck frontend/scripts/probe/dcn-drone-fixture.ts --port 3186 --id P-2026-11-28-0100
node frontend/scripts/lane-run.mjs probe ~/jjodel-w-fixcheck frontend/scripts/probe/uml-class-object-fixture.ts --port 3185 --id P-2026-11-28-0100
```

Logs: `~/.jjodel-lanes/P-2026-11-28-0100/probe-dcn-drone-fixture.log` (96 lines, EXIT=1) and
`probe-uml-class-object-fixture.log` (52 lines, EXIT=1). Counts were taken on the whole logs (`grep -c`).
The `dcn-notation` column is read from the prompt (lane P-2026-11-27-2340), not measured here.

### Run 1 — `dcn-drone-fixture.ts`

| Check | Here (trunk + picker fix) | On dcn-notation |
|---|---|---|
| M-1, L-1, M-2, M-3, CC-1, CC-2, CC-3, B-1, B-2, B-3, R-1, C-1, C-2, V-1, V-2, V-3, D-1, D-2, O-1 to O-7, the three «every …» checks, the checkBindings check | PASS (30 PASS in all, with O-8) | PASS (30 pass) |
| EX-1 exported before the seeded attributes | FAIL `{"file":null}` (no `GV_SAVE`, expected) | FAIL, expected |
| EX-2 exported with the object level | FAIL `{"file":null}` (no `GV_SAVE`, expected) | FAIL, expected |
| O-8 object diagram in the UML object viewpoint | PASS | PASS |
| after O-8 | `TimeoutError` at `dcn-drone-fixture.ts:1100`, waiting for `locator('.toolbar-viewpoint-menu__option').filter({ hasText: 'Abstract syntax' })` | same timeout at `:1100` |

### Run 2 — `uml-class-object-fixture.ts`

| Check | Here | On dcn-notation |
|---|---|---|
| plan created, attribute values written, every view holds its IR | PASS | PASS |
| EX-1 | FAIL `{"file":null}` (no `GV_SAVE`) | not listed in the prompt |
| CD-1 to CD-11 | PASS (11/11) | PASS |
| OD-1 five nodes, no Class | FAIL `{"keys":[],"classes":[]}` | FAIL |
| OD-2 five edges | FAIL `[]` | FAIL |
| OD-3 x >= 1400, no overlap | PASS, vacuously (no node) | not listed (passed) |
| OD-4 dune header | FAIL `[]` | FAIL |
| OD-5 | crash: `TypeError: Cannot read properties of undefined (reading 'slice')` at `check` (`:58`) from `objectDiagram` (`:806`) | same crash at `:806` |

Totals here: 15 PASS, 4 FAIL, then the crash. `MEAS object nodes []`, `MEAS object edges []`.

## Verdict per failure

| Failure | Verdict | First trunk commit |
|---|---|---|
| Drone EX-1, EX-2 | expected without `GV_SAVE`, not a defect | — |
| Drone timeout `:1100` | predates the branch | `d8fff434d` (2026-11-21, P-2026-11-20-2310, R-MT-39), read |
| UML OD-1, OD-2, OD-4 | predates the branch | predates, cause not found (candidate `36694dbfb`, not proven) |
| UML crash `:806` | predates the branch; a consequence of OD-4's null `dune`, a probe defect | — |
| UML EX-1 | expected without `GV_SAVE` | — |

## Findings

**F1 (read): «Abstract syntax» is no longer an option of the syntax listbox; it is a section header.** Since
`d8fff434d` the listbox renders `syntaxChoices`, where it is the `section` of the first notation:

- `frontend/src/components/editor-v2/canvasViewChoices.ts:105`: `section: i === 0 ? ABSTRACT_SYNTAX_SECTION : undefined,`
- `frontend/src/components/editor-v2/Toolbar.tsx:1331-1336`: the section is a
  `<div className="toolbar-viewpoint-menu__section" role="presentation">{entry.section}</div>`, and only the entry
  below it carries `className={'toolbar-viewpoint-menu__option'`.
- `frontend/src/components/editor-v2/Toolbar.tsx:506-507`: «the five notations take the place of «Abstract syntax» itself.»
- `Toolbar.tsx:510`: `const concreteSyntaxes ... = syntaxEntries.slice(1)`, so `ABSTRACT_SYNTAX_ENTRY` (`:137`) is dropped.
- Before `d8fff434d` (`git show d8fff434d^:…/Toolbar.tsx`, line 456): `const syntaxEntries: SyntaxEntry[] = [ABSTRACT_SYNTAX_ENTRY];`
  rendered as an option; the `__section` div did not exist (grep on that file: no hit, while the same grep found
  `ABSTRACT_SYNTAX_ENTRY` at lines 128, 456, 485).

So `pickViewpoint(page, 'Abstract syntax')` (`frontend/scripts/probe/bpmn-lanes-fixture.ts:336`,
`page.locator('.toolbar-viewpoint-menu__option', { hasText: name }).first().click();`) can never match. Per R-MT-39,
the way back to abstract syntax from a viewpoint is to choose a notation (`canvasViewChoices.ts:107`:
`run: () => { if (!abstract) actions.pickSyntax(''); actions.setNotation(o.id); }`). `d8fff434d` is an ancestor of
`07b0d0640` (`git merge-base --is-ancestor`, exit 0).

**F2 (measured + read): under «UML object diagram» the active pane holds no `.react-flow__node`.**
`readNodes` counts `document.querySelectorAll('.dock-tabpane-active .react-flow .react-flow__node')`
(`bpmn-lanes-fixture.ts:344`, `:349`), and returned `[]` (measured). The last committed run, 2026-10-20
(`git show HEAD:docs/discovery/assets/uml-class-object/uml-class-object.json`, commit `a74520920`), had five:
`["cityLib 1800,80 300x84","dune 1460,420 …","history 1800,420 …","nature 2140,420 …","alice 1460,80 …"]`.
The `pickViewpoint(page, VP_OBJECT)` click at `uml-class-object-fixture.ts:965` did not time out, so an option
reading «UML object diagram» was found and clicked.

**F3 (read, candidate cause of F2, not proven): `onlyRenderVisibleElements` culls the objects, which lie out of view.**
`36694dbfb` (2026-11-02, P-2026-11-02-0020, ancestor of `07b0d0640`) gives React Flow the prop when no candidate
view needs its node mounted:

- `frontend/src/components/editor-v2/onlyRenderVisible.ts:4`: «The prop unmounts every node out of view.»
- `onlyRenderVisible.ts:47`: `if (authoredDefaultSize(ir?.defaultSize) !== undefined) return true;`
- the class views carry `defaultSize` (`uml-class-object-fixture.ts:419`, `:425`); the object view does not
  (`uml-class-object-fixture.ts:448-453`, `['InstanceSpecification', { kind: 'vertex', … predicate: not(IS_LINK), shape: { ...BOX, …`).
- the fixture itself says the objects sit out of view after a fit: `uml-class-object-fixture.ts:963`,
  «the fit alone left the object diagram, at x >= 1400, out of view».
- the drone fixture's O-8, which passes, counts inside the framing callback of `shootObjects`
  (`dcn-drone-fixture.ts:1091`, `async () => { drawn = await objectCensus(page); }`), the UML fixture counts before
  its `shoot` (`:968` then `:969`).

Not measured: whether `BOX` has a size supplement (which would keep the prop off), and the prop's value on the
page. One run per fixture was allowed, so no second run framed the objects first. Hence «cause not found».

**F4 (read): the `:806` crash is a probe defect that only shows when `dune` is null.** `check` prints
`JSON.stringify(detail).slice(0, 1500)` (`uml-class-object-fixture.ts:58`); OD-5 passes `dune?.rows` (`:806`), and
`JSON.stringify(undefined)` is `undefined`. It hides OD-5 onwards and RT-*.

**F5 (read): 13 probe files still use `.toolbar-viewpoint-trigger`** (`command grep -rl` over `frontend/scripts/`:
14 files, the 14th is `frontend/scripts/benchmarks/bench_baseline.mjs:205`, not a probe; positive control: the same
grep for `syntax-chip` finds `bpmn-lanes-fixture.ts` and `vsplit-uniform.ts`):

1. `frontend/scripts/probe/bpmn-lanes-fixture.ts:728`, `:733`
2. `frontend/scripts/probe/gv-right-margin.ts:137`, `:142`
3. `frontend/scripts/probe/library-gallery-clone.ts:380`
4. `frontend/scripts/probe/lost-containment-write.ts:147`
5. `frontend/scripts/probe/new-model-instantiate.ts:238`, `:289`
6. `frontend/scripts/probe/onto-binding-editor.ts:143`
7. `frontend/scripts/probe/onto-mlm.ts:277`, `:312`
8. `frontend/scripts/probe/onto-s2-instantiate.ts:248`
9. `frontend/scripts/probe/onto-s3a-slot-problems.ts:162`
10. `frontend/scripts/probe/onto-s3b-ghost-rows.ts:157`
11. `frontend/scripts/probe/onto-s4-links.ts:215`
12. `frontend/scripts/probe/onto-split-rail.ts:198`
13. `frontend/scripts/probe/uml-class-object-fixture.ts:931`

**F6 (measured): the runs rewrite tracked assets.** Both fixtures wrote over
`docs/discovery/assets/dcn-drone/{dcn-drone-class-level-light.png,dcn-drone.json}` and
`docs/discovery/assets/uml-class-object/{uml-class-diagram-light.png,uml-class-object.json}`; restored with
`git checkout --` before the commit, nothing of them is committed.

## Dependencies and risks

- Any fixture that returns to abstract syntax through `pickViewpoint(page, 'Abstract syntax')` hits F1, on every branch.
- A probe that counts DOM nodes before framing them can read zero under a viewpoint whose views carry no
  `defaultSize`, if F3 holds; OD-3 then passes vacuously.

## Open questions

1. How should the drone fixture go back to abstract syntax at `:1100`? Recommended: pick the Structured notation option (R-MT-39), in a probe-only lane on the trunk.
2. Is F3 the cause of OD-1/OD-2/OD-4? Recommended: one run that frames the objects (or logs the prop) before `objectDiagram`, before any fix.
3. Should `check` survive an `undefined` detail (F4)? Recommended: yes, `JSON.stringify(detail) ?? 'undefined'`, in the same probe lane.
4. Should the 13 files of F5 move to the chip? Recommended: yes, one probe-only lane, after 1 settles the abstract-syntax path.
