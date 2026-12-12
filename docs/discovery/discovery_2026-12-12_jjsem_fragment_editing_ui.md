# Discovery: editing a JjSem fragment on its card (slice S8b)

Prompt: P-2026-12-12-1949 (`docs/prompts/claude_2026-12-12_1949_prompt_jjsem_fragment_editing_discovery.md`).
Phase 1, read-only. Branch `jjsem-fragment-editing-discovery`, tip at start `8c468e249`.
Tags: **read** (from the code, with path and lines), **measured** (run here), **worked** (reasoned from read facts).

## 0. Answer in brief

1. **Mounting (read).** `SemanticsEditor` (`TextualTab.tsx:3107-3338`) owns the view, the draft, the linted text and, through Monaco's model, the undo stack. The editor stays mounted under the Fragments view, hidden by `display: none` (`OpsemGraphView.scss:49-57`): alive, but unable to take focus or show a mark. The cards draw `settled` (the draft 300 ms after the last change) or, while a run lives, the stored text (`TextualTab.tsx:3234-3235`). Report §7.3 of the form discovery holds, with two corrections: `executeEdits` needs a `pushUndoStop` on each side to be one step, and Cmd+Z cannot reach that step from the view.
2. **One undo step (read; spike not run).** `pushUndoStop(); executeEdits('opsem-card', edits); pushUndoStop()` on the hidden editor, the recipe the Text editor already uses (`TextualTab.tsx:1849-1860`). The wrapper's `onChange` fires as for typing, because `SemanticsEditor` passes `defaultValue`. With the focus on the view, Cmd+Z is swallowed at window capture by `Navbar.tsx:1156-1180` and runs the **app's** undo (`1394-1403`), not the editor's. The card needs its own Undo and Redo buttons (`editor.trigger(..., 'undo')`).
3. **Where gestures attach (read).** The Fragments view has no pan, zoom, drag or click handler, only hovers, so clicks collide with nothing. Arcs and labels carry `data-edge` (`rule:<i>`, `attr:<i>`); nodes carry only React keys. A solid arc gives its item through its `span`, a pill through `test:<n>`. A dashed arc (wiring, catch) has **no span**: `OpsemFragLink` needs an optional one.
4. **Gestures (proposal, §4.3 table).** Click to select, Escape to clear. Actions sit in a reserved **edit bar** above the cards, not beside the selection. Targets are picked on highlighted nodes or from buttons in the bar. Text parts are edited in a box over the label. Delete/Backspace deletes. Undo/Redo are buttons. Six changes from the chat's draft, each with its reason in §4.1. Two gaps: to-test needs a composed patch (`opsemPatchCompose`), and a new frame needs an `initial` arc (a twelfth operation).
5. **Open after a patch (read, then proposal).** Lint at once after a card patch, not after the 300 ms debounce. Only the edited card is laid out differently; scroll the selection into view. The view has no pan or zoom to keep. A lint error today **blanks the whole view** (`opsemFragLayout.ts:181-183`); proposal: a per-card error, with the edit bar and its Undo kept in every state.
6. **Slices.** S8b-1 addresses, pure (6 files). S8b-2 apply, select, delete, undo (5). S8b-3 picks and menus (2-4). S8b-4 text boxes (2). Optional S8b-5 Cmd+Z through `Navbar.tsx` (2). S8b-2 to S8b-5 need Alfonso's eyes. None touches the critical zone.
7. **Seven questions**, each with a recommendation (§7.2).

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

**The view (read).** `OpsemFragmentsView` (`OpsemGraphView.tsx:642-675`) renders `div.opsem-frags`, a wrapping flex column of cards that scrolls (`overflow: auto`, `OpsemGraphView.scss:289-301`). It has **no pan, no zoom, no drag, no double click**: its comment says so (`OpsemGraphView.tsx:640`) and the only pointer handlers are hovers. Pan (pointer capture on drag), wheel zoom and double-click-to-fit belong to the Model view's canvas (`OpsemGraphView.tsx:269-303`, `328-329`). The chat's draft reason for "no drag" ("the canvas already uses drag for pan") is therefore wrong for this view; drag stays out for another reason (§4).

**A card (read).** `FragmentCard` (`OpsemGraphView.tsx:441-636`): `article.opsem-frag` (`overflow: hidden`, `min-width: 280px`, `OpsemGraphView.scss:303-311`) holding:

| Part | DOM | Identity it carries today | Handlers | Lines |
|---|---|---|---|---|
| head | `header.opsem-frag__head`: class, binder, `frame` tag | the class name as text; `aria-label` on the article | none | 478-484 |
| card not read | `p.opsem-graph__unsupported` "Not drawn yet: ..." | none | none | 487-496 |
| block of a list slot | `g.opsem-frag__block` (dashed rect, under everything) | React key only (`block:<feature>`) | none | 512-518 |
| solid or dashed arc | `g.opsem-graph__edge--<kind>[data-edge]` with a transparent 10 px `path.opsem-graph__hit` and the visible `path.opsem-graph__line` | `data-edge` = `rule:<i>` (index into `fragment.edges`), `attr:<i>` (into `fragment.links`), `probe:test:<n>` (the line to a pill), `entry` (the implied I to self) | `mouseenter` / `mouseleave` | 519-530; keys `opsemFragLayout.ts:139-166`; hit stroke `OpsemGraphView.scss:179-183` |
| label of an arc | `g.opsem-graph__tag[data-edge]`, `text` with one `tspan` per line | the same `data-edge` | the same hover | 531-547 |
| initial | `g.opsem-frag__entry` circle | key `I` (React key only) | none | 550-557 |
| pill of a test | `g.opsem-graph__test`, rect + text | key `test:<item index>` (React key only) | none | 559-568 |
| exit point of the card | `g.opsem-graph__exit-point[data-exit]` | the exit name | none | 570-583 |
| final | `g.opsem-frag__exit` bull's eye + caption | key `exit:final` (React key only) | none | 584-594 |
| position, slot, place, done, ghost | `g.opsem-graph__node...` rect + text | key `self`, `sub:<f>`, `place:<f>:<place>`, `done`, `ghost:<text>` (React key only) | none | 595-607; keys `opsemFragments.ts:59-69` |
| exit point of a catch | `g.opsem-graph__exit-point--slot[data-exit][data-slot]` | exit name, slot node key | none | 609-620 |
| rule lines (R-OPS-24) | `ol.opsem-frag__rules > li.opsem-frag__rule` | `hotOf(cls, rule)`; `rule.span` | `mouseenter` / `mouseleave` | 622-633 |

Hover today (read): an arc or a rule line sets the card's `hot` key, which lights every arc of that rule and its line (`--on`, `OpsemGraphView.tsx:473-475`, `626`), and passes the item's span to `markSpan`, which decorates the editor (`TextualTab.tsx:3244-3253`). In the Fragments view the editor is `display: none` (§1), so that decoration is **invisible**: what the user sees is the lit arc and the lit rule line, nothing else. The caret and pointer of the editor feed `focusOffset` back (`3224-3229`), which cannot change while the editor is hidden.

**What a click or a double click would collide with (read, then worked).** Nothing on the cards: no click, double-click, pointer-down or key handler exists under `.opsem-frags`; the scroll of `.opsem-frags` is by wheel and scrollbar, not by drag. Three things to respect: (1) the `<title>` tooltips stay; (2) the code of the rule lines is selectable text (no `user-select: none` on `.opsem-frags`), so a click on a line selecting the item must not prevent a drag-select of its text; (3) the keyboard: `Navbar.tsx` swallows Cmd+Z, Cmd+Shift+Z, Cmd+Y, Cmd+S and others at window capture outside inputs (§2), but not Delete, Backspace, Escape, Enter, arrows or plain letters (`Navbar.tsx:1164-1180`: only with the modifier).

**From the DOM to an `OpsemPatchAddress` (read, then worked).** An address is `{ fragment: cls, item: index in the fragment's items, branch? }` (`opsemPatch.ts:28-33`).

- A card knows its fragment: `fragment.cls`. Only a **written** fragment (`fragment.written`, `opsemFragments.ts:148-149`) has items; a derived card (a class written as rules, built by `build`) has none to patch, and stays read-only.
- A solid arc (`rule:<i>`) maps to `fragment.edges[i]`, which carries `span` = the span of its **item** (`opsemFragments.ts:632`, `641`, `651`) and, for a branch, `test: { key: 'test:<n>', branch }` (`632`). The item index is the `n` of a test key, or the index of the item of the parsed fragment whose `span.start` equals the edge's `span.start`. The parsed spec is at hand: `opsemFragmentsOf` parses and lints the same text (`opsemFragLayout.ts:178-187`). One item can give two edges (a list slot target: the non-empty and the empty alternative, `596-599`); both map to the same item, which is right.
- The line to a pill (`probe:test:<n>`) and the pill itself map to item `n`.
- A dashed arc (`attr:<i>`, a wiring or a catch) maps to `fragment.links[i]`, which has **no span and no item index** (`opsemFragments.ts:119-128`): only `via`, the item's text (`659`, `671`). A wiring on a list slot gives two links (element to following, and last to the target, `661-662`); a catch on a list slot gives two links (from element and from last, `672-676`). Matching `via` against the text is ambiguous when two items read the same. The fix is additive: an optional `span` on `OpsemFragLink`, set to `item.span` where the link is pushed (rule 11 allows an optional property). Slice S8b-2.
- The implied `entry` edge (I to self, `opsemFragLayout.ts:139`) is no item: it cannot be retargeted or deleted; a written `initial -> ...` item replaces it (`138`) and is addressed like a step.
- A node maps to a target text, not to an item: `self` to the binder, `sub:<f>` and the block `block:<f>` (and its `first` place) to the slot `x.f`, `exit:final` to `final`, `done` to `done`, `exit:<E>` to `E`. The other places (`element`, `following`, `last`) and ghosts name no target. This is what a target pick needs, and what an "add a step / wire / catch" needs to know its slot.
- Rule lines carry `span` (`opsemFragments.ts:634`, `643`, `652`) and so map to their item; a wiring and a catch have **no rule line** (no `lines.push` at `655-678`), so they are reachable only by their dashed arc.

What the DOM must gain for this (worked): `data-node={key}` on every node group, a `tabIndex` and a `role` on the selectable groups, and the address resolved by a pure helper in `opsemFragLayout.ts` (testable without the DOM, as `fragNodeClass` is). No element needs the address in an attribute: the view resolves it from `data-edge` / the node key at click time, on the spec of the text it draws.

## 4. The gestures

One proposal (worked from §1-§3, on the chat's draft). Everything below is a proposal unless tagged.

### 4.1 What changed from the chat's draft, and why

| Draft | Proposal | Why (from the code) |
|---|---|---|
| "a small action bar beside the selection" | **an edit bar**: a row of fixed height (30 px, as `.opsem-view-head`, `OpsemGraphView.scss:5-14`) between the head row and the cards, present whenever the Fragments view is shown, idle text "Select an arc, a node or a slot to edit it" | A card clips what it holds (`.opsem-frag { overflow: hidden; min-width: 280px }`, `OpsemGraphView.scss:303-311`): a bar of six labelled buttons is wider than a small card. A floating bar outside the card would have to follow the scroll of `.opsem-frags`. A reserved row never shifts the layout when a control appears, and it survives a text that no longer draws (below). |
| (none) | **Undo and Redo buttons** on the right of the edit bar, calling `editor.trigger('opsem-card', 'undo' / 'redo', null)` on the hidden editor | Cmd+Z on the view is the app's undo, swallowed at window capture by `Navbar.tsx` (§2). Without buttons a card edit could be undone only from the Text view. `canUndo` is not in Monaco's public API (`editor.api.d.ts`, 9338 lines, no match; `trigger` at `2795` as positive control): the buttons stay enabled. |
| "the item is marked in the text as hover does today" | the item is marked **on the card**: the selected arc and its label in the selection style, its rule line lit (`--on`, as hover), its text quoted in the edit bar; the editor's selection is set on the item's span, so switching to Text shows it selected | The editor is `display: none` under the Fragments view (§1): today's hover mark is invisible there. |
| "Delete or Backspace deletes the selected arc. No drag ... the canvas already uses drag for pan" | Delete and Backspace as drafted; **no drag** because the layout is automatic (R-OPS-31) and a drag-to-connect needs a drop target on a node that moves after every patch; not because of pan | The Fragments view has no pan, zoom or drag (§3); the pan is the Model view's. |
| picking a target: highlighted nodes, one click | the same, **and** the candidates listed as buttons in the edit bar ("Target: `w` `w.body` `final` `done` ... `Other slot` `Computed`") | The bar is the keyboard path, and it reaches targets the card does not draw: a control-typed slot of the class that no item mentions yet is no node (`mention`, `opsemFragments.ts:556-565`). |
| "to test" | the box asks only the test expression; both branches start at the step's current target, its effects copied into both (R-OPS-39); the user then retargets one branch | `opsemPatchToTest` needs two targets (`opsemPatch.ts:349-359`); asking three things at once on a label is a form, not a gesture. One patch, composed (§4.4). |
| "when the text does not parse ... the card is read-only and says why" | as drafted, **per card**: an error located inside a written fragment makes that card read-only with the error; only a syntax error, or an error outside every fragment, blanks the view; the edit bar (with Undo) stays in every state | Today any lint error blanks the whole view (`opsemFragLayout.ts:181-183`), so a valid patch with a bad slot (`w.bdy`, lint `unknown-feature`, `opsemDesugar.ts:535`) would make every card, and any bar inside them, disappear. `opsemFragments` already marks a fragment with an error inside its span as not read (`opsemFragments.ts:546`, `553`). |

### 4.2 Selection

- **Click** on an arc (its hit path or its label), a node, the pill of a test or an exit point selects it. A second click on the selected thing, or a click on the empty area of a card or of `.opsem-frags`, clears. **Escape** clears (and cancels a pending pick or box first). No double-click gesture.
- Selectable: in a written fragment, every arc that is an item (steps, `initial` arcs, branches, wirings, catches) and the line to a pill; the nodes `self`, `sub:<f>`, `block:<f>` and its `first` place (as the slot `x.f`), the pill. Not selectable: the implied entry edge, ghosts, the other places, `done`, the final, exit points (they are targets, not things to edit). Derived cards (classes written as rules) and cards not read: nothing selectable, the edit bar says "Written as rules: edit them in Text" or the card's reason.
- **Selection style**: the arc in the accent at 2 px as `--on` plus a dashed outline on its label box; a node with an accent outline. Classes only, colours from the tokens already used (`--color-canvas-accent`, `--color-canvas-accent-subtle`).
- **Keyboard**: the selectable groups get `tabIndex={0}`, a `role="button"` and an `aria-label` (the item's text). Tab walks a card in item order, Enter or Space selects, the edit bar's buttons follow in the tab order. Accelerators on a selection, shown in the buttons' titles: `A` add step, `W` wire, `C` catch, `T` retarget, `G` guard, `E` effects, `R` raise, `X` to test, Enter edit test, Delete/Backspace delete. Plain keys reach the view: `Navbar.tsx` stops only modified keys (§3). Every accelerator is ignored while the focus is in a text box.

### 4.3 The table

"Pick" is the target pick: the nodes that can be a target get a candidate class (accent outline), the others are dimmed; the edit bar reads "Pick the target of `<what>`" and lists the candidates as buttons, then `Other slot` (a list of the control-typed containments of the class the card does not draw), then `Computed` (a text box for `{ e }`). A click on a candidate or its button confirms; Escape, or a click outside the candidates, cancels. "Box" is the text box: an `<input>` placed over the label (or the pill) it edits, the label hidden under it (`visibility: hidden`, so no reflow), its width the label's or 160 px; Enter applies, Escape cancels, a refusal shows its reason beside the box in `--color-error` and changes nothing; the box stays open for a fix. "Menu" is a list under its edit-bar button, arrow keys and Enter, Escape closes.

| # | Operation | Gesture (on) | Pending state | Confirm | Cancel | Keyboard | `opsemPatch` function |
|---|---|---|---|---|---|---|---|
| 1 | add a step | select `self` (the position) → **Add step** | pick | click a candidate (or its button); the step is `x -> T`, no guard, no effects | Escape | select `self`, `A`, then Tab to a candidate button, Enter | `opsemPatchAddStep(text, spec, cls, target)` |
| 2 | wire a slot's final | select a slot (`sub:<f>`, block or its `first`) → **Wire final** | pick | click a candidate | Escape | `W`, then the candidate buttons | `opsemPatchAddWiring(text, spec, cls, 'x.f', target)` |
| 3 | retarget | select an arc (step, `initial`, branch, wiring, catch) → **Retarget** | pick; the arc dashed while pending | click a candidate | Escape | `T`, then the candidate buttons | `opsemPatchRetarget(text, spec, at, target)` |
| 4 | delete | select an arc, or the pill (deletes the whole test) → **Delete**; Delete or Backspace | none: immediate, undoable | (immediate) | Undo button | Delete / Backspace | `opsemPatchDelete(text, spec, at)` (a branch: refused, reason shown) |
| 5 | guard | select a step → **Guard** | box over the label, holding the guard's text or empty | Enter; an empty box removes the guard (`undefined`) | Escape | `G`, type, Enter | `opsemPatchSetGuard(text, spec, at, guard \| undefined)` |
| 6 | effects | select a step or a branch → **Effects** | box over the label's effects line (or under the head line when none), one string (R-OPS-39) | Enter; empty removes | Escape | `E`, type, Enter | `opsemPatchSetEffects(text, spec, at, effects \| undefined)` |
| 7 | to test | select a step without a guard → **To test** (disabled with the title "Remove the guard first: a test takes none" while the step has one, R-OPS-39) | box over the step's label for the expression | Enter: both branches to the step's target, its effects on both | Escape | `X`, type, Enter | `opsemPatchToTest(text, spec, at, e, T, T)`, then `opsemPatchSetEffects` on each branch, composed into one replacement (§4.4) |
| 8 | edit a test | select the pill → **Edit test**; or Enter on a selected pill | box over the pill | Enter | Escape | Enter, type, Enter | `opsemPatchSetTest(text, spec, at, e)` |
| 9 | add a catch | select a slot → **Catch** | menu of the exits some fragment raises (`spec` raises, R-OPS-39; disabled with the reason when none), then pick | the exit, then a candidate | Escape (at either step) | `C`, arrows + Enter, then candidate buttons | `opsemPatchAddCatch(text, spec, cls, E, 'x.f', target)` |
| 10 | raise | select a step or a branch → **Raise** | menu of the exits already raised, then `New exit` (a box in the menu) | Enter on an exit, or a name in the box | Escape | `R`, arrows + Enter, or type + Enter | `opsemPatchRaise(text, spec, at, E)` |
| 11 | add a fragment | edit bar, no selection needed → **Add fragment** | menu of the concrete control classes and frames with neither a fragment nor hand-written rules (a class written in rules would fail `fragment-style`, `opsemDesugar.ts:244-252`, R-OPS-40); the binder in a box beside it, prefilled with the class's lowercase initial | Enter | Escape | the button, arrows, Tab to the binder box, Enter | `opsemPatchAddFragment(text, spec, cls, binder)` |

After a confirm: the operation runs on `editor.getValue()` and its fresh parse (§2), `opsemPatchApply` checks the replacements, one `executeEdits` between two `pushUndoStop` applies them, the card parses again and rebuilds its addresses (R-OPS-39). The selection is carried as an **offset**, not an address: the offset of the edited item's start (or, for an insertion, of the inserted text's first non-blank character) mapped through the replacements; after the re-parse the item of the same fragment whose span contains it is selected, or nothing (a delete clears). A pure helper, `opsemFragSelectionAfter`, in `opsemFragLayout.ts`, tested on the patches of `opsemPatch.test.ts`.

The card accepts a gesture only while it draws the editor's text (`linked`, `TextualTab.tsx:3236`); otherwise the edit bar reads "Updating..." and the buttons are disabled. With the lint flush of §5 this lasts one render.

### 4.4 Two gaps the table needs closed (worked)

- **To test, in one undo step.** Operation 7 drops the step's effects (`opsemPatch.ts:344-348`, by design: "the caller moves them first"). R-OPS-39 wants them on both branches. Three patches in a row would be three undo steps and need two re-parses between them. Proposal: a pure `opsemPatchCompose(text, steps)` in `opsemPatch.ts` that applies a sequence of operations through `opsemPatchApply`, parsing between them, and returns **one** replacement: the text between the common prefix and the common suffix of the old and the new text. Also usable for any future multi-step gesture.
- **The start of an empty frame.** Operation 11 adds `fragment Program p {` / `}`; a frame needs `initial -> p.body` to start, and none of the eleven operations adds an `initial` arc (`opsemPatchAddStep` writes `x -> T` from the binder, `opsemPatch.ts:205-215`; a frame has no position, `opsemFragments.ts:581`). Proposal: on a frame's initial (the dot `I`), **Start at** with a pick, calling a twelfth operation `opsemPatchAddInitial(text, spec, cls, target)` that inserts `initial -> T` (same `insertItem`). Question Q4 in §7.

## 5. What the text patch leaves open

**Where a new arc appears before the layout runs (read, then worked).** There is no "before": the card draws only what the text gives. Today the path is patch → `onChange` → `setDraft` → 300 ms debounce → `setSettled` + lint (`TextualTab.tsx:3180-3196`) → `graphText` → `opsemFragmentsOf` → every card laid out again. For 300 ms the card shows the old drawing and `linked` is false. Proposal: after a card patch `SemanticsEditor` runs the lint at once on the patched text (the user is not typing; the debounce exists for typing), so the new arc is drawn on the next render; the edit bar locks the gestures while `!linked` anyway (§4.3).

**How the view avoids jumping (read, then worked).** Each card is laid out alone by dagre (`OpsemGraphView.tsx:443-470`, `useMemo` on the fragment and the fonts), so an edit moves only the edited card's drawing; the other cards get an equal input and dagre is deterministic, so they redraw identically (worked; not measured; they are recomputed, since every parse gives new fragment objects). The edited card can change its whole geometry (dagre ranks the graph again): accepted in v1, R-OPS-31 (automatic layout, no stored positions). Its size change reflows the cards after it (`flex-wrap`, `OpsemGraphView.scss:291-301`). Proposal: after a patch, the selection (or the edited card) is brought into view with `scrollIntoView({ block: 'nearest', inline: 'nearest' })`, which does nothing when it is already visible.

**Pan and zoom after an edit (read).** The Fragments view has none (§3); its scroll is the scroll of `div.opsem-frags`, which the browser keeps as long as that element stays mounted. Today it does not when a text draws an error: `OpsemFragmentsView` returns the error `div` instead (`OpsemGraphView.tsx:655-662`) and the scroll is lost when the cards come back. The per-card gate below keeps `.opsem-frags` mounted for every error located in a fragment.

**A lint error after a valid patch (read, then proposal).** `opsemPatch` checks only that a part parses (`opsemPatch.ts:7-10`); meaning is the lint's. A retarget to `w.bdy` parses, then the desugarer reports `unknown-feature` (`opsemDesugar.ts:535`). Today `opsemFragmentsOf` turns **any** lint error other than `fragment-unsupported` into one message for the whole view (`opsemFragLayout.ts:181-183`): every card vanishes. Proposal, slice S8b-1:

- Errors whose span lies inside a written fragment's span go to that card, which shows its head, the drawing it can make or none, and the error in one line in `--color-error`, read-only. `opsemFragments` already gives such a fragment as not read (`opsemFragments.ts:546`, `553`), with its messages in `unsupported`; the card must tell an error from a construct not drawn yet ("Not drawn yet" is today's only wording, `OpsemGraphView.tsx:491-493`). Which lint errors carry a span inside a fragment (the desugarer's do; the core check's on generated rules are to be measured) is the first measure of S8b-1.
- A syntax error, or an error outside every fragment, keeps today's message for the view.
- The edit bar, with Undo, is drawn in every one of these states, so the edit that caused the error is one click away from undone.
- The Problems list under the view stays visible in the Fragments view (`TextualTab.tsx:3302-3335`, outside the split) and already lists the error. Its click calls `reveal`, which selects and focuses the hidden editor (`3208-3215`) and so shows nothing; proposal: `reveal` switches the view to Text first.

**Two more effects of a patch (worked).** A **computed target** (`{ e }`, the `Computed` button of the pick) is valid text, but the view does not draw it yet (`opsemFragments.ts:601`, `fragment-unsupported`): the card turns "Not drawn yet" and read-only; the `Computed` button says so in its title. Inserting a step **renumbers** the rules of every later fragment and so the numerals on their arcs and lines (R-OPS-29, accepted in v1); the hover key `rule:<n>` of the view is cleared on every patch so it does not light another rule.

## 6. Slices

Phase 2, in order, each under ten files (proposal). Paths under `frontend/src/`. "Probe" is a DOM probe on localhost on the `tiny2` and `tiny3` fixtures already used by S5c (log inbox `object-layer.md`, S5c entry); "Eyes" marks what measures cannot accept.

| Slice | Files | Closes with (test) | Probe by DOM measures | Eyes |
|---|---|---|---|---|
| **S8b-1 addresses, pure** | `model/opsem/opsemFragments.ts` (optional `span` on `OpsemFragLink`), `model/opsem/__tests__/opsemFragments.test.ts`, `codegen/textual/ui/opsemFragLayout.ts` (address of an arc or a pill, target of a node, candidate targets of a card, selection after a patch, per-card error gate), `codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `model/opsem/opsemPatch.ts` (`opsemPatchCompose`; `opsemPatchAddInitial` if Q4), `model/opsem/__tests__/opsemPatch.test.ts`: **6** | vitest: every arc and pill of the Tiny, tiny3 and inline cards resolves to the address whose item span it carries; a link carries its item's span; to-test composed is one replacement with the effects on both branches; a `w.bdy` retarget leaves the other cards drawn and the While card in error; mutation bench per the §5 sub-rules of `CLAUDE.md` | none (no UI) | no |
| **S8b-2 apply, select, delete, undo** | `codegen/textual/ui/TextualTab.tsx` (`SemanticsEditor`: the apply path of §2, lint at once after a card patch, Undo/Redo through `trigger`, the Fragments view fed the draft if Q1, `reveal` to Text), `codegen/textual/ui/opsemMonaco.ts` (pure: replacements to Monaco ranges through `getPositionAt`), `codegen/textual/__tests__/semanticsLint.test.ts` (that mapping on a fake model), `codegen/textual/ui/OpsemGraphView.tsx` (edit bar, selection, `data-node`, `tabIndex`, Delete/Backspace, Escape), `codegen/textual/ui/OpsemGraphView.scss` (edit bar, selection style): **5** | vitest: the mapping; typecheck 0 | select an arc of While on tiny2, Delete: the card's `[data-edge^="rule:"]` count drops by the item's edges, the draft label reads "Unsaved changes"; Undo: count and the Text view's lines back byte for byte; one Undo undoes the whole patch; Cmd+Z with the focus on the card leaves the text unchanged (documents §2); the edit bar's height is equal with and without a selection | yes: the selection style, the edit bar |
| **S8b-3 picks and menus** | `codegen/textual/ui/OpsemGraphView.tsx` (retarget, add step, wire, catch, raise, add fragment, start at), `codegen/textual/ui/OpsemGraphView.scss` (candidate and dimmed), `codegen/textual/ui/opsemFragLayout.ts` and its test if the candidate list needs more: **2 to 4** | vitest for any helper touched; typecheck 0 | per operation on tiny3: the Text view holds the expected item after the gesture; the number of `--candidate` nodes equals the helper's list for that card; Escape leaves the text and the selection unchanged | yes: highlighting, menus |
| **S8b-4 text boxes** | `codegen/textual/ui/OpsemGraphView.tsx` (guard, effects, edit test, to test, new exit name; refusal beside the box), `codegen/textual/ui/OpsemGraphView.scss`: **2** | typecheck 0; the refusals are `opsemPatch`'s, already tested | the bounding boxes of every card are equal before and after a box opens (no layout shift); a refused guard (`[`) shows the reason and leaves the text unchanged; Enter applies, Escape restores the label | yes: the box over the label |
| *S8b-5 Cmd+Z on the card (only if Q2 says (c))* | `pages/components/Navbar.tsx`, `codegen/textual/ui/OpsemGraphView.tsx`: **2** | typecheck 0 | Cmd+Z with the focus on a card undoes the card's patch and not the project | yes |

Each of S8b-2 to S8b-4 registers its rule in `docs/decisions.md` if the chat wants one (edit bar; Undo buttons; per-card errors). Rule 19 of `CLAUDE.md`: S8b-1 touches six files, above five, and its prompt lists them.

**Critical zone (read).** None. No slice touches a file of `CLAUDE.md` §3.1: the views are under `codegen/textual/ui/`, the model under `model/opsem/`, neither is the sync layer, the D-L proxy, `VersionFixer.tsx`, `DV.tsx` or `defaultViewTemplate.ts`. No slice changes persisted state beyond the semantics text, which the user stores with Save as today. S8b-5 touches `Navbar.tsx`, a global file outside this front and outside §3.1.

## 7. Risks and questions for Alfonso

### 7.1 Risks (worked)

- **Cmd+Z on the card undoes the project.** Today, and after S8b-2 unless S8b-5 lands: with the focus on the Fragments view, Cmd+Z commits the app's `UndoAction` (§2), which may revert an unrelated model edit or the last Save of the semantics. The draft survives (a dirty draft is never replaced, `TextualTab.tsx:3171-3178`), but the user expects the card's edit undone. The Undo button is the mitigation; its title says "Undo the last edit of the semantics (Cmd+Z here undoes the project)".
- **A patch on a stale text.** The card draws `settled` or `stored`, the editor holds the draft (§1). Mitigated twice: the operation runs on `editor.getValue()` and its parse, and the card takes gestures only while `linked`.
- **A whole view lost to one error.** Today's gate (§5); the per-card gate fixes it, but which errors of the core check fall inside a fragment is not measured.
- **Computed targets** make their card read-only until the view draws them.
- **Renumbering** of later rules on an insertion (R-OPS-29, accepted).
- **Cost.** Every patch re-lays out every card with dagre and measures every label in the DOM (`measureLines`, `OpsemGraphView.tsx:71-94`). Not measured; seven cards on tiny3 (S5c probe) are small.

### 7.2 Questions

**Q1. Should the Fragments view draw the draft even while a run of the tab's model lives?** R-OPS-16 makes both views draw the stored text during a run (`TextualTab.tsx:3234-3235`); the Fragments view follows no run, and a card edit made during a run would show only after Save.
Recommended: yes; R-OPS-16 stays for the Model view, the Fragments view always gets the draft.

**Q2. How does Cmd+Z reach a card edit?** (b) Undo and Redo buttons on the edit bar only; (c) also teach `Navbar.tsx` to leave Cmd+Z to the Semantics views, which map it to the editor's undo.
Recommended: (b) in S8b-2, (c) as its own small lane S8b-5 afterwards, since `Navbar.tsx` holds every global shortcut.

**Q3. The actions in a reserved edit bar above the cards, not a bar floating beside the selection?**
Recommended: the reserved bar; a card clips its content and a floating bar would cover the drawing and follow the scroll.

**Q4. A twelfth operation, `initial -> T`, so a new frame can be given its start on the card?**
Recommended: yes, `opsemPatchAddInitial` in S8b-1, invoked by "Start at" on a frame's initial dot.

**Q5. An error inside a fragment makes only that card read-only, instead of blanking the view?**
Recommended: yes, in S8b-1; a syntax error, or one outside every fragment, still blanks the view, with the edit bar and its Undo kept.

**Q6. "To test" asks only the expression and sends both branches to the step's current target?**
Recommended: yes; the user retargets one branch next, and the whole conversion is one composed patch and one undo step.

**Q7. Lint at once after a card patch, skipping the 300 ms typing debounce?**
Recommended: yes; the debounce is for typing, and without it the card shows the old drawing for 300 ms after each edit.

## 8. Files read

Paths under `frontend/src/` unless stated. All read, none edited.

| File | Lines |
|---|---|
| `codegen/textual/ui/TextualTab.tsx` | 1100-1129, 1204-1225, 1838-1861, 2262-2275, 3060-3338; grep windows for `SemanticsEditor`, `OpsemGraphView`, `onMount`, `undo`, decorations |
| `codegen/textual/ui/OpsemGraphView.tsx` | 1-340, 400-675 |
| `codegen/textual/ui/OpsemGraphView.scss` | 1-229, 288-437; selector outline of the rest |
| `codegen/textual/ui/opsemFragLayout.ts` | 1-188 (whole) |
| `codegen/textual/ui/opsemMonaco.ts` | 25 (grep) |
| `model/opsem/opsemPatch.ts` | 1-427 (whole) |
| `model/opsem/__tests__/opsemPatch.test.ts` | grep windows on operation 10, 428-437 |
| `model/opsem/opsemFragments.ts` | 40-169, 538-702; grep of exports |
| `model/opsem/opsemTypes.ts` | 130-175 |
| `model/opsem/opsemDesugar.ts` | 244-256; grep of `report(` codes |
| `components/editor-v2/EditorV2.tsx` | 3340-3399 (its own Cmd+Z, scoped to its element) |
| `pages/components/Navbar.tsx` | 1150-1194, 1375-1419; grep of listeners (1485-1486) |
| `utils/keyboardShortcuts.ts` | 25-60; grep of `UNDO` |
| `codegen/textual/ui/EbnfTab.tsx`, `components/Jodie/ScriptEditorView.tsx` | grep of `executeEdits` (60, 73; 113) |
| `frontend/node_modules/monaco-editor/esm/vs/editor/editor.api.d.ts` (0.52.2) | 2294-2298, 2795, 5983-5999; grep of `canUndo` (none, 9338 lines) |
| `frontend/node_modules/@monaco-editor/react/dist/index.mjs` (4.7.0) | grep of `onDidChangeModelContent` |
| `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` | headings; 533-614 (§6.4, §7); 703-728 (§9.3, §9.4) |
| `docs/decisions.md` | R-OPS-16 to R-OPS-18, R-OPS-23, R-OPS-29, R-OPS-37, R-OPS-40 (8902-8956); the rows of the prompt as injected |
| `docs/log-inbox/object-layer.md` | 381-431 |
| `docs/PROTOCOL.md` | 59 (P6 trailer) |
