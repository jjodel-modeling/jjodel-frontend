# Prompt for Claude Code: JjSem, Cmd+Z on the Fragments view undoes the card edit (slice S8b-5)

Prompt-ID: P-2026-12-16-1444
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-16 · lane object-layer · f966fc6ae
Lane: full (short: the discovery is done, no hard stop before the code)
Front: object-layer
Depends: P-2026-12-12-1949 (discovery of the card editor, merged: its §2 and Q2 (c) are the discovery of this lane)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-16 14:35 («Si», to the chat's three points, the second being that Cmd+Z on a card undoes the project's last operation, waits for his decision because it touches `Navbar.tsx`, and is the next to fix). The shape below is the chat's, with his veto.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsemundo`, branch `jjsem-card-undo-key`, cut from `alfonso-frontend-jjtl` at `51ffeb651`; this prompt is the branch's first commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -1` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-16-1444 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Port 3001 is Alfonso's. Time limit 60 minutes. Commit the code as soon as the gates are green, before the probe. `Navbar.tsx`, `OpsemGraphView.tsx` and `TextualTab.tsx` are long: grep and read windows, never the whole file. In a handoff the headings are exact (`## Decisions taken`, nothing after it).

Lane P-2026-12-16-1437 runs beside this one and owns `opsemFragments.ts`, `opsemFragLayout.ts` and their tests: do not touch them. It takes R-OPS-63; this lane takes R-OPS-64.

## COSA

With the focus on the Fragments view of a JjSem semantics, Cmd/Ctrl+Z does what the Undo button of the edit bar does, and Cmd+Shift+Z or Ctrl+Y what Redo does. The project's undo is not run from there, also when the card editor has nothing left to undo: a key must not change target by itself. Everywhere else the project's undo works exactly as today.

## Evidence (from the discovery, §2, read on 2026-12-12; the lines have moved, confirm them)

- `frontend/src/pages/components/Navbar.tsx` listens to `keydown` in the capture phase on `window` and `document`. For the modified keys it handles, with a target that is not an input, a textarea or content-editable, it calls `preventDefault`, `stopPropagation` and `stopImmediatePropagation`, then commits `UndoAction.new(1, ...)` in a project (near line 1395 today; Redo near 1405). So no handler of the view ever sees the key.
- The view has its Undo and Redo buttons (`onUndo`, `onRedo` of `OpsemFragmentsView`, wired by `TextualTab.tsx` to `editor.trigger`), a root with `tabIndex={-1}` and an `onKeyDown`.

## COME

- `Navbar.tsx` gets the smallest change that does it: for the Undo and Redo shortcuts only, when the event target sits inside an element that declares its own undo, return before the `preventDefault` and the stops, and let the event go on. The mark is a data attribute, for example `data-own-undo`, grepped first. The other shortcuts (Save and the rest) stay swallowed and handled as today also from inside the view.
- The test of the target is a small pure function in its own place, beside `matchesShortcut` in `utils/keyboardShortcuts.ts`, so that it is tested without mounting the Navbar.
- The Fragments view puts the mark on its root and handles the keys in its `onKeyDown` with the same shortcut helpers, calling `onUndo` and `onRedo` and `preventDefault`. In a text box of the bar or over a label the native undo of the input stays.
- While a run lives the buttons decide: if they are disabled, the key does nothing, and the project's undo does not run either.
- After an undo the focus must stay in the view, so that a second Cmd+Z works: a card that is redrawn may drop the focused element, and then the next key goes to the body and to the project's undo. Measure it and keep the focus on the root if needed.
- The Model view and the Monaco editors are out of scope.

## DOVE

`frontend/src/pages/components/Navbar.tsx`, `frontend/src/utils/keyboardShortcuts.ts` and its test (new if there is none), `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `docs/decisions.md`, the log inbox, this prompt's Status. Anything else: `Outcome: question`. No critical-zone file.

## Acceptance (probe in the app, on a port of your own; each with the measure, not by eye)

1. Two edits on a card, then Cmd+Z twice from the keyboard, with no click in between: the text goes back byte for byte, step by step; Cmd+Shift+Z twice brings both back.
2. A further Cmd+Z with nothing left in the card editor changes neither the text nor the project: compare the project state before and after.
3. A metamodel edit on the canvas, then Cmd+Z with the focus on the canvas: undone as today.
4. Cmd+Z in a guard box undoes the typing in the box and nothing else. Cmd+S from the view saves as today.
5. One mutation, red then reverted: the mark ignored by the Navbar.

Gates: typecheck, the tests of the touched folders and of `src/codegen/textual` (known reds: 5 of `requiredRepeats`; `cascade`, `ebnfDelta` and `lowerBound` time out under load, rerun them alone), build.

Register R-OPS-64, which closes Q2 (c) left open by R-OPS-41. The header holds exactly `(2026-12-16, provisional, unattended, evidence: <measured|read|inferred>, verified: <agent|none|probe>, reversible: trunk).`; veto, request and Prompt-ID go in the text after it. Then run `scripts/gates/__tests__/decisionsQuery.test.ts` and `docsDigest.test.ts`.

Closure: log entry in `docs/log-inbox/object-layer.md` and Status flip in one docs commit. Code commit: `fix(jjsem): undo and redo keys act on the card editor inside the Fragments view`.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md` §2 and §7 Q2; R-OPS-39 and 41 in `docs/decisions.md`.
