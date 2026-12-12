# Discovery: editing a JjSem fragment on its card (slice S8b)

Prompt: P-2026-12-12-1949 (`docs/prompts/claude_2026-12-12_1949_prompt_jjsem_fragment_editing_discovery.md`).
Phase 1, read-only. Branch `jjsem-fragment-editing-discovery`, tip at start `8c468e249`.
Tags: **read** (from the code, with path and lines), **measured** (run here), **worked** (reasoned from read facts).

## 0. Answer in brief

(pending)

## 1. Mounting

**Who owns what (read).** `SemanticsEditor` (`frontend/src/codegen/textual/ui/TextualTab.tsx:3107-3338`) owns all of it:

| State | Where | Line |
|---|---|---|
| the view (`'text' \| 'fragments' \| 'model'`) | `useState`, mirrored in `viewRef` | 3110-3112 |
| the stored text | prop `stored`, mirrored in `storedRef` | 3082, 3124, 3171-3178 |
| the draft | `useState(stored)`, set by the editor's `onChange` | 3118, 3284 |
| the linted text (`settled`) | set 300 ms after the last draft change, with the problems | 3114, 3180-3196; delay `opsemMonaco.ts:25` |
| the undo stack | Monaco's model, nothing of React | 3282-3284 (`defaultValue`, not `value`) |
| the editor and the Monaco API | `editorRef`, `monacoRef`, set in `onMount` | 3122-3123, 3216-3218 |
| the span mark of a hover | a decorations collection on the editor | 3116, 3223, 3244-3253 |

Both hosts mount it: the language tab (`TextualTab.tsx:2515`) and the model's Text tab (`3063`). In the language tab `objects` is absent and Model is disabled (`3237`, `3257`).

**The editor stays alive under the views (read).** The `<Editor>` is rendered unconditionally inside `.opsem-view-split` (`TextualTab.tsx:3280-3285`); the view pane is a sibling (`3286-3300`). With Fragments or Model chosen, the split gets `opsem-view-split--fragments` / `--model` and the editor's column is `display: none` (`OpsemGraphView.scss:49-57`). So the Monaco editor, its model, its caret, its markers and its undo stack all live while the Fragments view is shown; the editor is only invisible and cannot have keyboard focus. Two titles of the selector still say "beside the text" (`TextualTab.tsx:3256-3257`): stale since the views took the editor's column; the cards replace the text, they are not beside it.

**Where the views get their text (read).** `graphText = runLives ? stored : settled` (`TextualTab.tsx:3234-3235`, R-OPS-16), and both `OpsemGraphView` and `OpsemFragmentsView` get it (`3289`, `3297`). `linked = graphText === draft` (`3236`) gates `focusOffset` and the span mark (`3249`, `3290`, `3297`). Consequences for editing (worked):

- The card draws the text **as last linted**, up to 300 ms behind the draft, and draws the **stored** text whenever a run of the tab's model lives, even in the Fragments view, which follows no run (`OpsemGraphView.tsx:640`).
- A patch built from the card's text and applied to the editor is right only when the two are the same string. The edit path must therefore read `editor.getValue()`, parse that, and resolve the address on it, or refuse while `!linked`. §4 takes the first: the card parses `editor.getValue()` at apply time (it is what `opsemPatch` needs anyway: text and spec together).
- While a run lives and the draft differs from the stored text, a card fed `stored` would show an edit only after Save. The Fragments view has no run; it should get the draft (`settled`) always. Q1 in §7.

**Report §7.3 of the form discovery, checked (read).** It says a patch goes through `executeEdits` on the editor of `SemanticsEditor` (`TextualTab.tsx:3216-3228`) and joins the undo stack and the `onChange`. Confirmed with two corrections: (1) `executeEdits` alone pushes no undo stop (Monaco 0.52.2, `editor.api.d.ts:5993-5999`), so one patch is one undo step only between two `pushUndoStop` calls, as the Text editor already does (`TextualTab.tsx:1851-1857`); (2) Cmd+Z reaches that undo stack only when the focus is in the editor's textarea, which it cannot be while the Fragments view is shown (§2).

## 2. One undo step

**The calls (read).** Monaco 0.52.2 (`frontend/node_modules/monaco-editor/package.json`), `@monaco-editor/react` 4.7.0:

- `editor.executeEdits(source, edits, endCursorState?)`: "The edits will land on the undo-redo stack, but no 'undo stop' will be pushed" (`editor.api.d.ts:5993-5999`). Returns `false` on a read-only editor. Works on an editor whose DOM is `display: none`: it acts on the model, not on the layout (worked; `editor.layout()` is called only when the view changes, `TextualTab.tsx:3240-3242`).
- `editor.pushUndoStop()`: "Create an undo stop in the undo-redo stack" (`5985-5987`). `model.pushStackElement()` is the model-level equivalent (`2294-2298`).
- `model.pushEditOperations(...)`: the model-level form; no cursor, same stack. Not needed: the editor form keeps the selection logic in one place.

**The recipe (read, then worked).** The only programmatic multi-edit of this codebase does exactly this: `pushUndoStop(); executeEdits('textual-paths', edits, cursor); pushUndoStop()` (`TextualTab.tsx:1849-1860`). `EbnfTab.tsx:60-73` and `ScriptEditorView.tsx:113` use `executeEdits` for one whole-text replacement. For a patch:

1. `text = editor.getValue()`, `spec = parseOpsem(text).spec`; call the operation; on `{ ok: false, reason }` show the reason and stop (nothing touched).
2. Map each `OpsemPatchReplacement { start, end, text }` to a Monaco range through `model.getPositionAt(start/end)`. The replacements are disjoint and sorted (`opsemPatch.ts:43-45`); Monaco applies a list of edits against the pre-edit model, so no offset shifting is needed (as at `TextualTab.tsx:1852`, where the edits come from one `pathRewrites` on one text).
3. `editor.pushUndoStop(); editor.executeEdits('opsem-card', edits); editor.pushUndoStop()`.

`opsemPatchApply` (`opsemPatch.ts:51-71`) is then the pure twin, for tests and for a check before applying: same refusals (outside the text, overlap, two insertions at one offset). The UI should call it on the same list first and apply to Monaco only if it accepts, so the editor never sees a list the pure function refuses.

**The `onChange` (read).** The wrapper subscribes `onChange` to `onDidChangeModelContent` for every change of the model, guarded only by a flag it raises while it writes a `value` prop (`node_modules/@monaco-editor/react/dist/index.mjs`, the `onDidChangeModelContent(p=>{B.current||O(...)})` handler). `SemanticsEditor` passes `defaultValue` (`TextualTab.tsx:3282`), never `value`, so the flag is never raised: `executeEdits` runs `setDraft` exactly as typing does, the lint runs 300 ms later, `settled` follows, the card redraws. The draft turns dirty, the unsaved-draft guards arm (`3144-3169`), Save stores it as one app undo step (`3198-3201`).

**Cmd+Z with the focus on the view (read).** This is the finding that changes the draft of the chat:

- The Semantics editor adds no Cmd+Z command (`TextualTab.tsx:3216-3230`, unlike the Text editor at `2268-2270` and the EBNF editor at `2717`), so inside its textarea Cmd+Z is Monaco's own undo.
- Outside a textarea, `Navbar.tsx` listens to `keydown` on `window` and on `document` in the **capture** phase (`pages/components/Navbar.tsx:1485-1486`). For Cmd+Z whose target is not an `INPUT`, a `TEXTAREA` or content-editable, it calls `preventDefault`, `stopPropagation` and `stopImmediatePropagation` (`1156-1180`), then, in a project (`detectCurrentContext`, `utils/keyboardShortcuts.ts:31-60`: `METAMODEL_EDITOR` or `PROJECT_EDITOR`), commits `UndoAction.new(1, ...)` (`Navbar.tsx:1394-1403`).
- So today, with the focus on a card, Cmd+Z undoes **the last store action of the project** (a Save of the semantics, a metamodel edit, anything), not the card's patch, and no handler of the card can see the key: capture on `window` runs first and stops it.

Consequences (worked): a card edit that becomes the editor's undo step is reachable by Cmd+Z only if (a) the focus is moved into the hidden editor, which is impossible under `display: none`; (b) the card offers its own Undo and Redo buttons that call `editor.trigger('opsem-card', 'undo', null)` / `'redo'`, which act on the hidden editor's stack (worked from Monaco's command ids; to measure in slice S8b-1); or (c) `Navbar.tsx` learns to skip a target inside the Semantics views and the view handles Cmd+Z itself, which touches a global file outside this front. §4 proposes (b) for v1 and asks (c) as Q2 in §7. Cmd+Shift+Z and Cmd+Y are swallowed the same way (`Navbar.tsx:1171-1172`, `1405-1411`).

**Spike: not run (read only).** Monaco does not run under vitest here (log inbox `object-layer.md`, S7 entry: "Monaco tokenizer does not run under vitest"), and no Text-tab test mounts the editor; a browser measure needs the dev server, which a read-only lane does not start. The three claims to measure in slice S8b-1, by a DOM probe: one card patch then one `trigger('undo')` restores `editor.getValue()` byte for byte; the draft state reads "Unsaved changes" after the patch and "Saved" after the undo when the draft was clean before; Cmd+Z with the focus on the card does not change `editor.getValue()` (today's swallow, so the buttons are needed).

## 3. Where gestures attach

(pending)

## 4. The gestures

(pending)

## 5. What the text patch leaves open

(pending)

## 6. Slices

(pending)

## 7. Risks and questions for Alfonso

(pending)

## 8. Files read

(pending)
