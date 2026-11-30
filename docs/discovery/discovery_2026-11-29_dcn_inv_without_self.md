# Discovery 2026-11-29 — the `inv:` row of the DCN class diagram without `self.`

- Prompt-ID: P-2026-11-29-0850 (Chat C-2026-11-27-2037), prompt file `docs/prompts/claude_2026-11-29_0850_prompt_dcn_inv_without_self.md`
- Session: e7800ceb-a11a-4758-8796-2df251327cc9
- Tree: `/Users/alfonso/jjodel-w-invself`, branch `inv-self`, HEAD `76d45033f`
- Executor model: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream re-reads the real files.

## Goal

The `inv:` row of a dynamic class in the viewpoint «DCN class diagram» should show the stored invariant with every
`self.` followed by an identifier character removed, outside string literals (`self.battery == 0` → `battery == 0`),
while the model keeps `self.`. Question: can the row show that transformed text with what the IR already offers, with
no change under `frontend/src/`?

## Hypotheses under test

1. **H1** — a row segment of a field compartment can transform the slot text. **Falsified.**
2. **H2** — a `TextSource` (path expression) can call a JjEL string function. **Falsified.**
3. **H3** — the `expression` text source (R-EXP-2) can print the invariant with a shorter form. **Falsified.**
4. **H4** — a style axis can rewrite text. **Falsified** (case only).
5. **H5** — a fixture-only route exists that keeps the row reading the model. **Falsified**; the only fixture-only route copies the text into the viewpoint.

Conclusion: the only way that keeps the row reading the stored value needs a change under
`frontend/src/components/editor-v2/viewpoint/ir/` (critical zone, CLAUDE.md §3.1). Phase 2 is not entered.

## Files read

- `frontend/scripts/probe/dcn-drone-fixture.ts` (lines 160-180, 222, 265-280, 640-700)
- `frontend/scripts/probe/dcn-crossing-fixture.ts` (grep hits 194-228, 605-637)
- `frontend/scripts/probe/dcn-class-viewpoint-probe.ts`, `frontend/scripts/probe/dcn-crossing-probe.ts` (grep hits on `inv:`)
- `frontend/src/components/editor-v2/viewpoint/ir/irTypes.ts` (lines 90-204)
- `frontend/src/components/editor-v2/viewpoint/ir/pathExpr.ts` (lines 20-28)
- `frontend/src/components/editor-v2/viewpoint/ir/irCompile.ts` (lines 715-760)
- `frontend/src/components/editor-v2/viewpoint/ir/IRNodeContent.tsx` (lines 915-954)
- `frontend/src/components/editor-v2/viewpoint/ir/irReadCtxLproxy.ts` (grep hits 11-28)
- `frontend/src/model/expression/exprBatch.ts` (lines 139-158, 270-280)
- `frontend/src/components/editor-v2/viewpoint/ir/irValidate.ts` (grep hits 271-275)

## Findings

**F1 (read) — how the row is built.** Both fixtures declare the row as a slot-mode field compartment over the
dynamic class's own attributes, a literal then the raw value:
`dcn-drone-fixture.ts:664` and `dcn-crossing-fixture.ts:613`, verbatim:
`{ id: 'inv', title: 'Invariant', separator: true, rowFormat: { segments: [{ kind: 'literal', text: 'inv:' }, { kind: 'value' }], style: { ...MONO, wrap: { maxWidth: DCN_INV_MAX_W } } },`
with `source: { from: 'attributes', exclude: ['name', 'isCreation'] }` (`dcn-drone-fixture.ts:665`). The invariant is a
primitive slot: `['DynamicClass', 'invariant', 'Expression', 1, 1, null]` (`dcn-drone-fixture.ts:166`), the type mapped
to `Expression: 'Pointer_EXPRESSION'` (`:177`), the value the stored string (`{ key: 'Empty', inv: 'self.battery == 0' }`, `:274`).
The crossing fixture has its own copy of `dynamicClassView` (`dcn-crossing-fixture.ts:606`), not an import.

**F2 (read) — H1.** The segment vocabulary is closed and has no transform. `irTypes.ts:162-168`, read whole:
`| { kind: 'name' }` / `| { kind: 'type' }` / `| { kind: 'value'; editable?: boolean | { widget: ... } }` /
`| { kind: 'literal'; text: string; style?: TextStyle };`. The renderer prints the slot text as is:
`IRNodeContent.tsx:930` `case 'value': {` … `:947` `{row.value}`.

**F3 (read) — H2.** A path expression cannot call anything: `pathExpr.ts:25`
`export const FORBIDDEN_PATH = /\?\.|\?\?|[?:()]/;` and a step is `$feature | value | values | values[N]` (`:27`).
`TextSource` (`irTypes.ts:96-102`) is `path | literal | intrinsic | expression`; no JjEL source. A field-compartment row
does not take a `TextSource` at all (F2), only a row view (`kind: 'row'`, `template: TextSource[]`, `irTypes.ts:892`),
which serves the `children` dispatch, not an attribute slot.

**F4 (read) — H3.** `{ from: 'expression', slot }` compiles to `ctx.getExpressionText?.(id, slot) ?? ''`
(`irCompile.ts:727-729`), which reads `exprTextOf` (`irReadCtxLproxy.ts:19`). That text comes from the expression
binding stored on the metamodel, over object trees: `exprBatch.ts:153-154`
`const raw = metamodel?._state?.[EXPR_BINDING_KEY];` and with no binding `exprTextOf` returns `''`
(`exprBatch.ts:275` `if (!batch) return '';`). The DCN invariant is a string slot with no binding, so this source
reads empty; and it is a vertex-label source, not a row segment.

**F5 (read) — H4.** The only text-rewriting style axis is the case transform:
`irTypes.ts:114` `export type TextTransformToken = 'uppercase' | 'lowercase' | 'none';`.

**F6 (measured, absence with control) — no hidden hook.** `command grep -n -i -E "jjel|derived|computed|transform|regex|replace"`
over `irTypes.ts irCompile.ts irReadCtxLproxy.ts slotValues.ts` (BSD grep, run this phase on HEAD `76d45033f`): every hit
is the case transform, the form's type-derived defaults or comments; no text-rewrite or JjEL evaluation in the row
path. Positive control in the same run: the search returned the known `textTransform` lines (`irTypes.ts:132`,
`irCompile.ts:352`), so it ran over those files.

**F7 (read) — H5.** The one fixture-only route is a per-class literal: one row per dynamic class name, with the text
written without `self.` into the viewpoint. It duplicates model data in the view, goes stale at the first edit of an
invariant, and breaks the K-4 check that the row shows the stored text in full. Rejected.

## Options (each one needs a change under `frontend/src/`)

- **A — an optional display flag on the `value` segment** (critical zone `viewpoint/ir/`): `{ kind: 'value', omitSelf?: boolean }`
  (name to ratify). A pure function in a module of its own (removes `self.` before an identifier character, outside
  `'…'` and `"…"` literals), applied at render to the value text only; `validateIR` refuses a non-boolean, the compile
  drops it when absent. Additive, no migration, no irVersion bump; the edit widget keeps the stored text (the flag
  affects the read-only text, an inline edit opens on the full value). Unit tests plus a mutation bench on the
  string-literal guard. Then the two fixtures set it on the `inv` compartment, and Phase 2 as prompted.
- **B — a JjEL text source for rows** (`from: 'jjel'` plus a string function such as `replace`): larger, puts the
  evaluator in the row render path, touches `irTypes`, `irCompile`, `irValidate`, the renderer and `jjel/`; overkill for
  one display rule.
- **C — change the stored text** (invariants without `self.`, implicit self in JjEL): contradicts the prompt («the model
  keeps `self.`») and moves simulator, W1..W6 and the exports.

Recommended: A.

## Dependencies and risks

- A touches the critical zone (§3.1, `viewpoint/ir/`): it needs a Layer Impact Report (view layer only), the full
  vitest and the build, not only the scripts gates.
- An inline edit of the `inv:` row must keep opening on the stored text, or a save writes the short form back into
  the model (the risk A has to rule out by test).
- A `self` that is not a prefix (`self` alone, `myself.x`, `'self.x'` in a string) must stay; the word boundary and
  the literal scan are where the function can be wrong.

## Open questions

1. Is a change under `frontend/src/components/editor-v2/viewpoint/ir/` approved for this lane, or a lane of its own?
2. The name of the flag: `omitSelf`, or a closed vocabulary such as `display: 'omitSelf'` that leaves room for other forms?
3. Should the flag be limited to the `value` segment of a field compartment, or also reach row-view `path` segments?
