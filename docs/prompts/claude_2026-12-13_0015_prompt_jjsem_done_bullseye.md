# Prompt for Claude Code: JjSem views, done drawn as a bull's eye

Prompt-ID: P-2026-12-13-0015
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, no discovery: the change is local and the places are named below)
Front: object-layer
Depends: P-2026-12-12-2255 (slice S8b-4, merged)
Request: Alfonso, 2026-12-12 23:20 (his words kept locally by lane-run)

## COSA

A small drawing change, decided by Alfonso on 2026-12-12 at 23:20 while touring the Fragments view on tiny3 (his words: metti il bull eye a done).

Today `done`, the terminal value of the program counter, is drawn as a pill with the word `done` in it, in both views of the Semantics graph. The final of a fragment is drawn as a UML final node: a bull's eye (ring and dot) with its caption under it. Alfonso wants the terminal of the program to read as a terminal too.

1. **Fragments view, frame card.** On the card of a frame (for example `Program`), the node `done` is drawn as a bull's eye with the caption `done` under it, the same ring, dot and caption style the final of a fragment uses. This part is ratified by Alfonso.
2. **Model view.** The node `done` is drawn the same way: a bull's eye with the caption `done`. This part is the reading of the chat (Alfonso did not answer on the Model view): provisional, he keeps a veto.
3. **Unchanged.** `done` as a target inside a normal fragment (a card with a binder) stays the pill it is today. The final of a fragment, the exit points, the initial dot, every label and every rule line stay as they are. The word `done` in the text, in the edit bar and among the pick candidates stays as it is.

`done` is a real value of the program counter, unlike the final of a fragment: at the end of a run it is the current position. So the bull's eye of `done` must show the current state in both views, with the tokens a current node uses today, and on a frame card it must stay a pick target (dashed outline while a pick is on, a click chooses it) and keep its tooltip `done: the run terminates here`.

## DOVE

- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`
- `frontend/src/codegen/textual/ui/OpsemGraphView.scss`
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts`
- `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`
- `docs/decisions.md`

Five files. If the size of a node of the Model view is computed in another file, that file may be added, with its test: say which and why. More than two files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md` (design tokens, SCSS rules, no layout shift) and the last two entries of `docs/claude-code-log.md`.

`OpsemGraphView.tsx` is over 1100 lines: do not read it whole. Find the three places by grep and read 40 lines around each:

- `OPSEM_DONE` in the node loop of the Model view (the `rect` with `rx={done ? n.h / 2 : 6}`);
- `opsem-graph__final-ring` in the node loop of a card (how the final is drawn: the ring, the dot, the caption, the constant of its radius, how its height counts the caption);
- `const done = kind === 'done'` a few lines below it (the pill of `done` on a card).

In `opsemFragLayout.ts`: `fragNodeClass`, and where the size of a node of kind `exit` and of kind `done` is decided. In `frontend/src/model/opsem/opsemFragments.ts` (read only): `frame` on a fragment.

- **One pure helper decides.** Whether a `done` node is drawn as a bull's eye is decided in `opsemFragLayout.ts`, from the kind and from the fragment being a frame, not in the JSX. The class string of the bull's eye of `done` (with and without the current state) comes from a pure helper too, so the tests below need no DOM. Keep `fragNodeClass('done')` returning what it returns today for the pill.
- **Size.** The bull's eye of `done` takes the size the final of a fragment takes (ring plus caption), so arcs end on the ring as they do on a final. On a frame card and in the Model view the node gets smaller than the pill: the card of a frame and the Model view may change their size once, with this commit. No other card changes.
- **Pin the other cards first.** If the layout of a card can be computed without a DOM (check how `opsemFragLayout.test.ts` already does it), the first commit is a test that pins the width and height of every card of `tiny2.frag.opsem` and `tiny3.frag.opsem` as literal numbers. After the change only the numbers of the frame card may differ in the diff of that test. If the layout needs a DOM, say so and take the sizes in the probe before the first edit instead.
- **SCSS.** Reuse the classes of the final ring, dot and caption. One new modifier at most for the bull's eye of `done` and its current state: grep `frontend/src` for the name before adding it. Do not rename or restyle existing classes. Colours from the tokens in use in the file.
- The edit reducer, the patches and the Text view are not touched.

Tests, in `opsemFragLayout.test.ts`:

- the helper: `done` on a frame is a bull's eye; `done` on a card with a binder is the pill (use the step of `Assign` of `tiny2.frag.opsem` retargeted to `done` by `opsemPatchRetarget`, as an existing test does); a final is not affected;
- the class of the bull's eye of `done`: with the current state when `done` is the current position, without it otherwise; never the class of an exit point;
- `opsemFragCandidates` on the frame `Program` of tiny3 still gives `done[done]`;
- the pinned sizes (see above);
- every existing test of opsem and ui passes.

Three mutations, each applied, seen red on a named test, and reverted: `done` of a card with a binder drawn as a bull's eye; the bull's eye of `done` never taking the current state; the bull's eye of `done` on a frame no longer a pick candidate. Report the test that caught each.

Probe in the app, after the code is committed, by DOM measures, on the tiny2 project with `tiny2.frag.opsem`, at the two column widths the earlier probes used:

- Fragments view: the card `Program` has a ring, a dot and a caption `done` and no pill; its tooltip; the arcs into `done` end on the ring (the end point of each arc is within 2 px of the ring);
- the bounding boxes of the cards other than `Program` are equal to the pinned sizes;
- a pick on `Program` (Start at, or Retarget of its start): `done` is offered, shows the candidate outline, a click writes it, one Undo restores the text byte for byte;
- Model view: `done` is a ring, a dot and a caption; no label overlaps it;
- a run of `gcd2.tiny` to its end: `done` has the current state in the Model view and on the frame card; no final of a fragment and no exit point has it.

Crops under `docs/discovery/crops/`: `jjsem_done_bullseye_frame.png` (the card `Program`), `jjsem_done_bullseye_model.png` (the end of the Model view with `done`), `jjsem_done_bullseye_current.png` (the frame card at the end of the run). One attempt per crop. The chat looks at the crops after the merge; the measures are still the acceptance of this lane. If the probe cannot be set up in two attempts, note it, say exactly what was not measured, and go on.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui src/codegen/textual/__tests__/semanticsLint.test.ts`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. Two decision rows in `docs/decisions.md`, with the next two free R-OPS numbers (check with grep; R-OPS-41 is the last one the chat knows):

- the first, for the frame card: header `(<today>, ratified by Alfonso 2026-12-12 23:20, registered by P-2026-12-13-0015, evidence: read, verified: probe, reversible: trunk).` The row quotes his words (metti il bull eye a done) and says: on the card of a frame `done` is drawn as a UML final node with the caption `done`; `done` as a target inside a fragment with a binder stays a pill.
- the second, for the Model view: header `(<today>, provisional, unattended, evidence: read, verified: probe, reversible: trunk).` It says: decided by the chat C-2026-12-12-1200 for uniformity with the row above, Alfonso did not answer on the Model view and keeps a veto; registered by P-2026-12-13-0015.

`verified:` accepts only `agent`, `none`, `probe`. Do not amend ratified rows (R-OPS-16, R-OPS-30, R-OPS-36, R-OPS-38, R-OPS-39, R-OPS-40).

Commits, one per step, `git add` of the specific files only, never `git add .`: the test that pins the sizes; the helper and its tests; the view and the SCSS; the two decision rows; crops and log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. Commit the code before the probe; if the context is past half then, write the log entry and the Status flip before the mutations and the crops.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-13-0015 . session <id>]`. Then: the helper and the new class name if any, the old and the new size of the card `Program` and of the Model view, the probe table (expected, found), the crops written, test counts (before, after), the three mutations with the test that caught each, the numbers of the two decision rows, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/decisions.md` rows R-OPS-38 (exit points in UML notation), R-OPS-41
- `docs/prompts/claude_2026-12-12_1816_prompt_jjsem_fragment_exit_points.md` (how the final and the exit points are drawn)
- `docs/prompts/claude_2026-12-12_2255_prompt_jjsem_fragment_edit_4.md` (slice S8b-4, the last change to these files)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/` and `tiny3/`
- After this slice, not in this lane: nothing is queued; the chat reports to Alfonso
