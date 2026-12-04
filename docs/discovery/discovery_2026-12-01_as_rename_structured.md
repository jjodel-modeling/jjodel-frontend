# Discovery: every «Structured» in frontend/src and frontend/scripts (P-2026-12-01-1225)

- Prompt-ID: P-2026-12-01-1225, prompt file `docs/prompts/claude_2026-12-01_1225_prompt_as_rename_structured.md`
- Session: aa2ffa6c-2a7b-48d4-b776-1081c5d83287
- Tree: `/Users/alfonso/jjodel-w-asrename`, branch `as-rename`, HEAD `f8ac36ea7`
- Executor model: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it rereads the real files.

## Hypotheses under test

1. **The label «Structured» is display only, never persisted.** Holds (read). The stored value is the id: `openingNotationView` reads and returns `'uml'` (`canvasViewChoices.ts:48`, `return { notation: 'uml', ...}` at :51). The name is read only by `syntaxChoices` (`label: o.name`, :220), `syntaxChipLabel` (:281), `syntaxChipLabels` (:286) and `Toolbar.tsx:331` (`const currentNotation = NOTATION_OPTIONS.find(n => n.id === notation) ?? NOTATION_OPTIONS[0];`). Search: `command grep -rn "NOTATION_OPTIONS\|syntaxChipLabel" src scripts`, 13 hits outside tests (positive control: the definition itself at `canvasViewChoices.ts:25` is among them).
2. **The probes can select the notation by the id `uml` through markup that already exists.** Falsified (read). The popover option (`Toolbar.tsx:1364-1377`) carries `id={syntaxOptionId(i)}` (an index, `toolbar-syntax-option-${i}`, :170), `role`, `aria-selected`, `aria-checked`, `aria-disabled`, `title`, and the label span `toolbar-viewpoint-menu__label`; no attribute holds `uml` or `notation:uml`. The prompt forbids adding one, so the probes select by the new label.
3. **`codegen/runner/protocol.ts` and `jjtl/executor/executor.ts` do not refer to this label.** Holds (read): `protocol.ts:45` `/** Structured-cloneable arguments. */`, `executor.ts:573` `/** Structured trace model for visualization and bidi support */`.
4. **`metamodelIndependence.test.ts` does not refer to this label.** Holds (read): `Structured` there is a metaclass of the test's own metamodel (`:125` `cls('Structured', ['Concept'], true);`).
5. **Fewer than twelve source files change.** Holds: one source file changes (`canvasViewChoices.ts`), plus comments in `Toolbar.tsx`; probes and tests aside.

## Every occurrence (measured: `command grep -rn "Structured" src scripts` from `frontend/`, exit 0, 38 lines)

| File:line | This label? | Note |
|---|---|---|
| `src/components/editor-v2/canvasViewChoices.ts:26` | yes | `{ id: 'uml', name: 'Structured', desc: 'Class diagram like', icon: 'bi-diagram-3' }` |
| `src/components/editor-v2/canvasViewChoices.ts:22` | yes, comment | «the label stays «Structured» until the lane» |
| `src/components/editor-v2/Toolbar.tsx:139` | yes, comment | «selector uses for «Structured»» |
| `src/components/editor-v2/Toolbar.tsx:189` | yes, comment | ASCII layout `VIEW [Structured ▾]`, historical |
| `src/components/editor-v2/EditorV2.scss:386, 571` | yes, comments | `"Structured" ↔ "ER"` layout-shift notes, historical (ER retired) |
| `src/components/editor-v2/__tests__/canvasViewChoices.test.ts:76, 77, 90, 108, 126, 165, 170, 173, 174, 176, 182, 183, 341` | yes | asserts the label |
| `src/components/editor-v2/hooks/__tests__/metamodelIndependence.test.ts:16, 125, 126, 142` | no | a metaclass name |
| `src/codegen/runner/protocol.ts:45` | no | structured clone |
| `src/jjtl/executor/executor.ts:573` | no | prose |
| `scripts/probe/bpmn-lanes-fixture.ts:344` | yes | `pickAbstractSyntax(page, notation = 'Structured')`, matched by `^${notation}$` on `.toolbar-viewpoint-menu__label` |
| `scripts/probe/partition-first-frame.ts:124` | yes | `const START_NOTATION = 'Structured';` |
| `scripts/probe/partition-first-frame.ts:13, 431, 432` | yes | comment and scene names |
| `scripts/probe/as-clean-probe.ts:322` | yes | check on the chip popover |
| `scripts/probe/as-notation-probe.ts:239, 240, 324, 325, 335, 336` | yes | checks on chip and View › Syntax |

The callers of `pickAbstractSyntax` with the default (`dcn-drone-fixture.ts:1211, 1368`, `dcn-crossing-fixture.ts:1113`, `onto-mlm.ts:324`) contain no literal: they follow the default and need no edit. `as-pick-probe.ts` and `as-custom-probe.ts`: no hit.

## The two disabled titles (read)

- `canvasViewChoices.ts:137` `'The active viewpoint defines the colors — switch to Abstract syntax to change them'`
- `canvasViewChoices.ts:245` `'The active viewpoint defines what a node shows — switch to Abstract syntax to change it'`
- Consumers: `canvasViewChoices.test.ts:235, 315-317` compare by constant, and `:317` matches `/switch to Abstract syntax/` (lowercase s): it must follow the capital. Probes match `/viewpoint defines the colors/` (`as-pick-probe.ts:55`) and `/viewpoint defines what a node shows/` (`as-notation-probe.ts:364, 369`): unaffected.
- `components/ColorSchemeSelector.tsx:217` holds its own copy of the colors title with the long dash: outside the scope, a ticket (COSA 4).

## Risks

- The popover will show the heading «Abstract syntax» directly above an option «Abstract syntax» (`syntaxChoices`, `section: i === 0 ? ABSTRACT_SYNTAX_SECTION`, :224). COSA 1 says to keep both and report it with a crop.
- `pickAbstractSyntax` anchors its regex on the label span, not on the section div, so the heading cannot be clicked by mistake.

## Questions

1. None blocking; the heading-over-option duplication is reported at closure for the chat.
