# Prompt for Claude Code: JjSem, create all the fragments of a language from its metamodel

Prompt-ID: P-2026-12-16-1112
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-16 · lane object-layer · 6bdc118f8
Lane: full (two-phase: a new operation of the card editor, a change to what a card draws)
Front: object-layer
Depends: P-2026-12-12-1949 (editing discovery, merged), P-2026-12-12-2255 (S8b-4, merged), P-2026-12-14-1805 (R-OPS-52..54, merged)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-16 09:58 («il sistema puo determinare la lista dei frammenti a partire dall'EBNF?») and 09:59 («si», to preparing this prompt). He approved the prompt; the design choices marked "chat" below are the chat's, with his veto.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsemscaffold`, branch `jjsem-fragment-scaffold`, cut from `alfonso-frontend-jjtl` at `9e61140dc`; this prompt is the branch's first commit. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -1` (this prompt's commit) and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-16-1112 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands run in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Do not use port 3001 (Alfonso's dev server). Time limit 45 minutes for Phase 1 and 90 for Phase 2. Commit as soon as the gates are green.

`OpsemGraphView.tsx`, `TextualTab.tsx` and `opsemFragLayout.ts` are long: grep and read windows, never the whole file. Lanes on this front have hit the context ceiling by reading them whole.

## COSA

A language engineer writes the EBNF, applies it, and opens an empty semantics. Today the Fragments view answers «The semantics declares no control class», and the engineer adds the fragments one at a time. After this lane, one command creates all of them.

1. **Create fragments.** When the semantics has no `control` declaration, the Fragments view offers the candidate control classes and one confirm. The confirm writes, as one text patch and one undo step: `control K`, and an empty `fragment C x {` / `}` for every concrete class conforming to `K` and for every frame (a class not conforming to `K` that owns a containment typed by `K`). When `control` is there already, the same command, next to Add fragment, creates every missing fragment at once and does not ask for the class.
2. **Slots visible from the start.** The card of a written fragment draws every control slot of its class (`w.body`, `i.then`, `k.stmts`), also the ones no item mentions yet, so that they can be selected and wired.
3. **What is missing stays visible.** No arc is invented. An unwired slot is reported as today (`fragment-unwired`). A position whose fragment has no step out of its binder is reported too, so that an empty `Assign` does not pass for a finished one.
4. **A construct added to the EBNF later.** Once a new class conforming to `K` reaches the metamodel, the idle bar names it as having no fragment, also when it has no slot. Today only classes with a slot are named (Evidence, 4).

Out of scope: guessing behaviour (a loop arc, a default `-> final`), `eval`, `state` and `where` declarations, a palette with drag, any change to the EBNF side or to its Apply, inheritance of fragments (R-OPS-32), Cmd+Z through `Navbar.tsx`, the Model view.

## Evidence (read by the chat on `9e61140dc`; confirm, do not trust)

1. `opsemFragments.ts` already derives the list: control classes and frames, `controlTyped(cls)` for the slots. Reuse that logic; a second copy of the rule is a defect.
2. `opsemFragmentsGated` (`opsemFragLayout.ts:873`) returns an error, not cards, when `control` is missing (line 884) and when any error other than `owner-unwired` sits outside the fragments (line 882).
3. In `read` (`opsemFragments.ts`, about line 550) a slot is drawn «on first mention», through `mention(feature)`. So an empty written fragment shows only its entry and its binder.
4. `checkHandWired` (`opsemDesugar.ts`, about line 276) reports `owner-unwired` only for classes with a containment typed by `K`. `opsemFragUnwiredClasses` reads the class name out of that message, and the idle bar prints it through `opsemEditUnwiredText`. A leaf such as `Break` without a fragment appears in the Add fragment menu (`opsemFragAddable`, line 1136) and is not named in the bar.
5. `opsemPatchAddFragment` (`opsemPatch.ts:410`) adds one empty fragment, also on an empty text. The default binder is the lower-case initial of the class (`opsemFragBinderOf`).
6. `opsemCheck.ts`, about line 234, reports a missing `start` as an error at the origin of the text, outside every fragment. So `control` plus fragments alone would blank the view right after the command (Q2).

## Phase 1: discovery, read-only

Write the report to `docs/discovery/discovery_2026-12-16_jjsem_fragment_scaffold.md` (goal, files read with full paths, findings, dependencies and risks, open questions). Commit it. Answer:

- **Q1, the candidates.** Define the candidates from the metamodel, not from the EBNF text: the semantics reads the metamodel, and a language may have been drawn rather than written as a grammar. Starting point (chat): a class that types at least one containment and has at least one concrete class under it, itself excluded when abstract. Order (chat): a candidate whose concrete classes contain another candidate, and not the reverse, comes first. On tiny3 this should give `Stmt` before `Expr` and `Type`. Measure it on tiny, tiny3, tiny4 and on every other EBNF fixture with at least two choice rules; list where the first candidate is wrong or tied. The engineer always confirms; nothing is written on the guess alone.
- **Q2, `start`.** The command must not leave a blank view (Evidence, 6). Compare: writing `start P p` when exactly one frame exists, or tolerating the missing `start` as `owner-unwired` is tolerated. Say which forms of `start` exist (`d.short`) and what each needs.
- **Q3, the drawing of unmentioned slots.** Which tests pin cards that would change, and whether the composition (`opsemCompose`) or the Model view reads the nodes. The compiled program must not change.
- **Q4, the missing step.** Where to report a position with no step out of its binder; whether it is an error tolerated by `UNDER_CONSTRUCTION` or a warning; whether any fixture or legal semantics has such a fragment on purpose. Run it on every `.opsem` fixture: zero new findings on the complete ones.
- **Q5, the leaves.** How the idle bar learns of a class without a slot and without a fragment, without flagging a class written in rules, covered by the fragment of an ancestor, or any class of a semantics written wholly in rules.
- **Q6, binders.** The default binder clashes with nothing across fragments (the scope is the fragment), but check a class whose initial is refused by the parser or equals a raised exit, and give the fallback.
- **Q7, the place in the UI.** Exact insertion points for the empty state and for the bar operation, with keyboard access as the other menus have. Propose the labels, in English. With one candidate the empty state names it and still asks for the confirm.

Close the report with the file list of Phase 2 (at most ten; otherwise propose slices) and one `Recommended:` per open question. **Hard stop**: `Outcome: hard-stop`. Phase 2 runs in a new session after the chat's GO.

## Phase 2: implementation, after the GO

### DOVE (expected; the report confirms it)

- `frontend/src/model/opsem/opsemFragments.ts`: the list of control classes and frames as a pure exported function; every slot drawn in `read`.
- `frontend/src/model/opsem/opsemPatch.ts`: one pure operation that composes `control` (when absent) and the missing fragments into one patch.
- `frontend/src/model/opsem/opsemDesugar.ts`: the report of Q4.
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts`: candidates, the bar operation, the idle line.
- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` and its `.scss`: the empty state.
- The test files beside them, and `docs/decisions.md`.

No critical-zone file is involved. If one turns out to be needed, stop with `Outcome: question`.

### COME

- The text stays the source (R-OPS-30): the command goes through the same path as the other card operations (`opsemPatchApply`, one `executeEdits`), and it is refused while a run lives, as they are.
- Fragments come in the order of the metamodel classes, frames first, after the existing text. A comment or a declaration already in the text is kept as it is.
- The command is idempotent: run twice, the second time it is disabled, with the reason as its title.
- Before adding an exported name or a CSS class, grep the codebase for it. Add, do not rename; existing interfaces take only optional members.
- Colours and spacing from the tokens the file uses already. Light theme only.
- Register the decisions in `docs/decisions.md` from the first free R-OPS number (the chat read R-OPS-54 as the last one: check). Mark them provisional, unattended, veto of Alfonso. Copy the header shape of the neighbouring rows; no nested parentheses.

### Acceptance

1. Equality gate: every existing fixture compiles to the same `OlProgram` as before. The tests of the suite that compare programs are green and unchanged.
2. On the metamodel of `tiny3.ebnf` with an empty semantics, the command with `Stmt` gives exactly `Program`, `Block`, `Assign`, `While`, `If`, `Break`, `Continue`, each once, and the view draws seven cards with the slots of `tiny3.frag.opsem`.
3. From that text, adding the items of `tiny3.frag.opsem` with the card operations, and the `start`, `state` and `eval` declarations as text, gives a semantics that compiles to the same program as the fixture.
4. Adding a class `Skip` with no slot under `Stmt` names it in the idle bar; a semantics written wholly in rules (`tiny2.opsem`) names nothing.
5. One Undo of the editor removes the whole effect of the command.
6. Three mutations, each seen red and reverted: the frame dropped from the list, the slot drawn only on first mention, the leaf not named.

Gates: typecheck, the tests under `src/model/opsem` and `src/codegen/textual` (sweep the folders, do not list files), build. Compare the reds with the trunk before calling any of them yours.

In-app probe, on a port of your own: empty semantics, command, wire `While` from its card, Undo. Crops in `docs/discovery/crops/`: `jjsem_scaffold_empty.png`, `jjsem_scaffold_created.png`, `jjsem_scaffold_while_wired.png`.

### Closure

Log entry in `docs/log-inbox/object-layer.md`, Status flip of this prompt in the same docs commit. Commit messages in English, conventional, one line of subject: `feat(jjsem): create the missing fragments of a language in one step`.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` (the form), `docs/discovery/discovery_2026-12-12_jjsem_fragment_editing_ui.md` §4 (the bar, row 11 Add fragment)
- `docs/decisions.md`: R-OPS-22, 23, 27, 30, 37, 39, 40, 41, 52 to 54
- Fixtures: `frontend/src/model/opsem/__tests__/fixtures/tiny2`, `tiny3`, `tiny4`
