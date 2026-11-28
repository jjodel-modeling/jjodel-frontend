# Discovery: rows that wrap at a maximum width (R-DCN-40)

- Prompt-ID: P-2026-11-28-0105 (`claude_2026-11-28_0105_prompt_ir_row_wrap.md`), chat C-2026-11-27-2037
- Session: 928d45fe-632a-4620-8c9a-23751a3bf650
- Tree: `~/jjodel-w-dcn-notation`, branch `dcn-notation`, HEAD `5f6421a9c`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Whoever uses it rereads the files.

## 0. Goal

An optional key on a row's `TextStyle` that wraps the row at a maximum width, so the `inv:` row of a dynamic class
(R-DCN-40) stops growing the node sideways (discovery 2026-11-27 §3e: `Safe` 3220, `Moderate` 3844, `Adverse` 3204 px
wide). Absent, every row renders as today.

## 1. Hypotheses under test

1. **H1. The `inv:` row is a dispatched row (`IRRow.tsx`).** Falsified (read). The throwaway viewpoint draws it as a
   slot row of an `attributes` compartment, `frontend/scripts/smoke/_tmp_dcn_classvp.ts:46`:
   `{ id: 'inv', title: 'Invariant', separator: true, rowFormat: { segments: [{ kind: 'literal', text: 'inv: ' }, { kind: 'value' }], style: MONO },`.
   Slot rows are drawn inline in `IRNodeContent.tsx:898-901` (`<div key={row.key} className="ir-row"`), not by
   `IRRow`. The key must reach both row renderers: the slot rows (compartment `rowFormat.style`) and the dispatched rows
   (a row view's `style`, `IRRow.tsx:32`).
2. **H2. The row does not wrap because of the row's `white-space`.** Partly. The row inherits `normal`, as §3e
   measured, but every span of a row is pinned `nowrap` by the base CSS, `irStyle.ts:56`:
   `.ir-node-content .ir-compartment .ir-row > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`.
   An inherited `white-space` on the compartment or the row cannot beat a rule on the span, so the key needs a class
   hook, not only an inline style (read).
3. **H3. `TextStyle` becomes CSS in one function.** Holds (read). `resolveTextStyle`, `irCompile.ts:379-396`, returns a
   `CSSProperties` for every surface; `compileTextStyle`, `irCompile.ts:340-354`. It returns only an inline style, so
   a class hook has to be computed beside it (a helper), not inside it.
4. **H4. The intrinsic measures need the cap passed in.** Falsified on reading, to be confirmed by probe. Both
   measure the DOM at `max-content` on `.ir-node-content` itself: `useContentSize.ts:64-69`
   (`s.width = 'max-content'; ... const w = el.offsetWidth;`) and `irContainerContent.ts:66-70`, the same lines. The
   max-content contribution of a box is clamped by its `max-width` (CSS Sizing 3), so a row carrying `max-width`
   contributes at most that width, and at that width it wraps and reports the taller height. Neither file needs the
   cap; both stay untouched if the probe confirms it.
5. **H5. A row is a flex box, and wrapping inside it is a matter of `white-space`.** Partly (read). `irStyle.ts:55`:
   `.ir-row { ... display: flex; gap: 4px; min-width: 0; }`. In a flex row the spans shrink by `flex-shrink` times
   their basis: the 5-character `inv: ` literal against a 400-character value would be squeezed to a few pixels and
   break itself. A wrapped row is therefore drawn as inline flow (`display: block`, spans inline), with the 4 px gap
   kept as a left margin on every span after the first.
6. **H6. The key name is free.** Holds (measured with the shell's `grep` wrapper on explicitly named files,
   `grep -rn "wrap?:\|maxWidth?:\|\bwrap:"` over `viewpoint/ir/*.ts` and `*.tsx`): one hit, `irStyle.ts:291` `overflow-wrap: anywhere`, which is the positive control (the
   pattern `\bwrap:` matches it); no `wrap` key, no `maxWidth` key. `ir-row--wrap` and `ir-compartment--wrap`: zero
   files under `src/components` (`grep -rc`).

## 2. Findings

### 2.1 Where the row style lands

- Slot rows: the compartment carries the style, the rows inherit it, `IRNodeContent.tsx:896`:
  `style={{ ...overText(resolveTextStyle(fc.rowStyle, readCtx, objectId)), ...(fc.separator ? separatorColorStyle : undefined) }}`.
- Dispatched rows: same on the compartment, `IRNodeContent.tsx:845`, plus the row view's own style on the row,
  `IRRow.tsx:32`: `style={resolveTextStyle(compiled.style, readCtx, objectId)}`.
- The compiled row style is `CompiledFieldCompartment.rowStyle`, `irTypes.ts:1118`, compiled at `irCompile.ts:614`;
  a row view's at `irCompile.ts:926`.

### 2.2 Where the cap must sit

- On the compartment it would also shorten the compartment's separator (its `border-top`, `irStyle.ts:53`) whenever
  another compartment of the node is wider. On the row it does not: the row's contribution is capped, the
  compartment still stretches to the node. So the cap goes on each row (`max-width` inline on `.ir-row`).
- Every box is `border-box` (`frontend/src/styles/tokens/index.scss:67-68`, `* { box-sizing: border-box; }`); `.ir-row`
  has no padding (`irStyle.ts:55`), so the row's `max-width` is its text width.
- A wrap declared on a children compartment's `rowFormat.style` reaches each `IRRow` as an optional prop; the row
  view's own `wrap`, when declared, wins (the cascade of `IRNodeContent.tsx:841-844`: the row view over the
  compartment).

### 2.3 How a long token behaves

`overflow-wrap: anywhere` breaks inside a token only when no word break fits, which is condition 1 of the prompt; the
expression label already uses it, `irStyle.ts:291`. A wrapped row also drops the span's `overflow: hidden` and
ellipsis, since the text is shown in full.

### 2.4 Validator

`validateIR` checks the R-VP-20 axes on every TextStyle surface through `textStyleAxesError`, `irValidate.ts:179-190`,
called for `shape.text` (:226), labels (:231), `rowFormat.style` (:248), literal segments (:254), a row view's `style`
(:262), the edge label style (:272). A `wrap` is honoured on two of them only (`rowFormat.style`, a row view's
`style`), so the validator accepts it there, when it is an object with a finite positive `maxWidth`, and refuses it on
the others.

### 2.5 Tests that pin rows today

`__tests__/irC2Render.test.ts:106-113` pins the markup digest of a box with slot rows (`9f12c7a3feb02830`) and the row
texts; `irEmptyRows.test.ts` reads `ir-row` once. A key absent must leave both green unchanged. The render bench
(`renderToStaticMarkup`, joiner and write-back mocked, `irC2Render.test.ts:1-46`) is the one to reuse: it sees markup,
not layout, so the widths and heights are the probe's.

## 3. Proposal (Phase 2)

- `irTypes.ts`: `TextStyle.wrap?: { maxWidth: number }` (px), `CompiledTextStyle.wrap?: { maxWidth: number }`,
  `IRRowProps.wrapMaxWidth?` (in `IRRow.tsx`). All optional (Rule 11), no `irVersion` bump, no migration.
- `irCompile.ts`: `compileTextStyle` copies a valid `wrap` (finite, above 0), drops any other; a helper
  `wrapMaxWidth(cs)` the renderers read.
- `irValidate.ts`: shape check on the two row surfaces, refusal on the four others.
- `IRNodeContent.tsx`: the slot row gets `ir-row--wrap` and `max-width` when the compartment's style wraps; a children
  compartment passes the width to `IRRow`.
- `IRRow.tsx`: own `wrap` over the passed one.
- `irStyle.ts`: three rules on `.ir-row--wrap` (block flow, spans `white-space: normal; overflow-wrap: anywhere;
  overflow: visible`, `span + span { margin-left: 4px }`).
- Tests: a new `__tests__/irRowWrap.test.ts` (render, compile, validate), each case killed by a mutation.
- Not touched: `useContentSize.ts`, `irContainerContent.ts` (H4), unless the probe disproves H4.

## 4. Risks

- In a wrapped row the literal's trailing space (`inv: `) is kept between two inline spans, so the visual gap is one
  space plus 4 px, against 4 px in the flex row. Only with the key present.
- The hover inspect glyph (`.ir-row__inspect`, `irStyle.ts:199`, `margin-left: auto`) sits at the end of the text in a
  wrapped row instead of the right edge.
- Ghost rows (S3b) in a compartment that wraps are not given the class: they are short, fixed-format rows.

## 5. Decisions taken (unattended)

1. The key is `TextStyle.wrap: { maxWidth: number }`, px, as proposed by the prompt.
2. Honoured on `rowFormat.style` and a row view's `style`; refused by `validateIR` on labels, `shape.text`, literal
   segments and edge labels.
3. The cap on each row, not on the compartment (§2.2).
4. A wrapped row is inline flow, not flex (H5).
5. The intrinsic measures stay untouched (H4), conditional on the probe.
6. Decision row R-GV-20, provisional, unattended.

## 6. Decisions awaiting Alfonso

None (no RC-26 item: no critical-zone file, no exported interface broken, no ratified row amended, no deletion).

## 7. Open questions

1. Should a label (the expression label already wraps, R-EXP-2) accept the same key later? Recommended: not in this
   lane; refused now, so widening is additive.
