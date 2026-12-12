# Chat C-2026-12-12-1200: the fragment form of JjSem, slices S5 to S8a (2026-12-12 12:00 to 15:10)

Session https://claude.ai/code/session_01DQt9R4X9sXU87UQx9RLX7M. Front `object-layer` (JjSem). Opened by a scheduled task on Alfonso's request of 2026-12-12 11:54 in chat C-2026-12-10-2336 (his words: Puoi aprirla tu la chat nuova e procedere in lane auto?). `/lane auto` for the whole chat, nobody watching. Previous checkpoint: `docs/sessioni/sessione_2026-12-12_jjsem_fragment_form.md`.

## State at the end

- Trunk `alfonso-frontend-jjtl` at `77c43d63c` plus this checkpoint. Origin at `ddd75ec30`. Nothing pushed: everything after `ddd75ec30` waits for Alfonso's yes.
- On the trunk since the previous checkpoint: slices S5 (named exits), S5b (the Model view reads the origin map), S6a (owner equations in the core), S6b (the form uses owner equations), S7 (Monaco), S8a (edits as text patches, pure). Row R-OPS-37, provisional.
- The plan stops here: S8b, the editing UI on the card, waits for Alfonso's decisions on the gestures.
- No lane is running. Every merge lane was resolved.
- Worktrees to add to the cleanup list, on his request: `~/jjodel-w-jjsemexits`, `-jjsemorigin`, `-jjsemowner`, `-jjsemfor`, `-jjsemmonaco`, `-jjsempatch`.
- Local rollback tags, not pushed: `pre-jjsem-fragment-exits` (`ddd75ec30`), `pre-jjsem-fragment-origin` (`81156b318`), `pre-jjsem-owner-equations` (`735dccff3`), `pre-jjsem-fragment-owner` (`58deea6e9`), `pre-jjsem-fragment-monaco` (`abeb13280`), `pre-jjsem-fragment-patch` (`341c1743f`).

## Decisions

All by the chat on Alfonso's delegation, provisional, he keeps a veto. None amends a row he ratified.

- **R-OPS-37** (registered by P-2026-12-12-1305, refines R-OPS-25): owner equations are written `attr NAME(CLASS x . feature [child])`; an owner equation that matches the place of an object wins over the equations by its class, and the two styles coexist under one name; among owner equations the most specific owner class wins; any containment feature qualifies, not only control-typed ones; `block` with a slot is a syntax error.
- S6 split in two slices, S6a (core, 8 files) and S6b (the form and the Fragments model, 8 files), because the whole needed about fifteen files.
- The desugarer uses an owner equation only where the slots of one owner disagree; a fragment whose slots agree keeps the arm of the generated `case s.owner`. The generated core of `tiny2.frag.opsem` and `tiny3.frag.opsem` did not change by one character, so the gates of S2 and S5 are untouched.
- Named exits: several fragments may raise the same exit; a frame gets no pass-through arm, so an exit that reaches it is uncaught; an exit from inside a list leaves the list.
- Lane recommendations adopted (each inside its lane's perimeter): the `exit-escape` warning names the shortest path (`'break' can escape from Break through Program`); generated exit attributes are not drawn in the Model view; the cursor on the head of a `test` item, outside the expression, focuses no edge; the ghosts for `entry` in the fragments derived from `tiny4.opsem` stay (R-OPS-23); bracket-pair colouring stays on for `{ }`.
- Parked, not decided (it touches R-OPS-30, ratified): the parser keeps refusing `final` as an attribute name, so a hand-written class cannot write `attr final(D d . f) = ...`. See Open 1.

## Done

- **P-2026-12-12-1205, slice S5, named exits** (`0e0bf7bba`, `9c9047f4d`, `0d9bd7821`, `9ddbabf29`, `5f21a0058`, `54aa57f93`; merge `81156b318`; one context ceiling). `raises`, catches `E(x.f) -> T`, implicit pass-through, all static. New fixture folder `__tests__/fixtures/tiny3/` (grammar with Break and Continue, the semantics in fragments and hand-written, `loop3.tiny`, `uncaught3.tiny`). Gate: `tiny3.frag.opsem` and `tiny3.opsem` compile to deeply equal OlPrograms. Diagnostic codes `exit-not-raised`, `exit-unknown`, `exit-unused`, `exit-name` (errors), `exit-escape` (language warning), `exit-uncaught` (program error per instance, in place of the generic `no-equation`). `TextObject` has no line, so the message names the instance id only. opsem 167 to 187 tests.
- **P-2026-12-12-1241, slice S5b, the Model view reads the origin map** (`96ff934b7`, `be2ee703f`, `382b02dc5`, `6ef05debf`; merge `735dccff3`). `opsemGraph(result, spec, text?, sugar?)`: on a fragment text an edge carries the span of its item (of its branch for a test), the guard as written (`!(e)` on the false branch) and its span, so tooltips, hover and cursor focus work. Measured before the change on tiny3 with `loop3.tiny`: 18 links of `break` and `continue`, 15 drawn dashed; none now. Found and fixed: in a mixed text a hand-written rule got no span, because the core renumbers rules. Probe in the app green at width 1700. opsem and ui 216 to 227.
- **P-2026-12-12-1305, slice S6a, owner equations in the core** (`f1d461e7f`, `059ff205d`, `dff1678f9`, `15e56b141`, `459f3003d`, `49c2c8bf4`; merge `58deea6e9`). Optional fields `slot` and `child` on the `attr` declaration; `attrEquation` in `opsemCompile.ts` does the lookup, `statics` uses it; new code `not-containment`. New fixture `tiny2/tiny2.owner.opsem`, equal to `tiny2.opsem` on three models. One mutation (feature ignored when matching) survived the first suite and got its own test. opsem 197 to 214.
- **P-2026-12-12-1328, slice S6b, the form uses owner equations** (`ba2eac304`, `791857634`, `8fdcc1830`, `358ac2c90`, `cbda0b1f7`, `aa7736fae`; merge `abeb13280`; one context ceiling). New fixture folder `tiny4/` with a `For` (init, cond, step, body). The fragment of `For` desugars to five owner equations (`final` of init, body, step; `break` and `continue` of body) and keeps the pass-through arms for init and step. A list slot beside a single slot wired differently works. `opsemArmKey(attr, block, cls, slot?)`. `opsemFragments.ts` reads owner equations as slot wiring and resolves through them before class equations. opsem and ui 244 to 272.
- **P-2026-12-12-1410, slice S7, Monaco** (`1b5244a97`, `0b3381716`, `0c588c65d`, `816022941`; merge `341c1743f`). `fragment`, `raises`, `test`, `initial`, `final` are keywords, `{ }` a bracket pair, `/` an operator. A diagnostic with a span gives a marker over that span, on several lines when needed (`opsemSpanRange`). Monaco's tokenizer does not run under vitest: the test drives the Monarch with a small runner. Probe in the app at width 1700: `fragment` has the class of `control` and not the one of a binder; one error marker on the broken line. 281 to 290.
- **P-2026-12-12-1438, slice S8a, edits as text patches** (`fe1f4f892`, `d353912e4`, `d19c5af74`, `2b6e785f1`, `13ee449d9`; merge `77c43d63c`). New `frontend/src/model/opsem/opsemPatch.ts`: types `OpsemPatchReplacement`, `OpsemPatchResult`, `OpsemPatchAddress`, `OpsemPatchApplied`; `opsemPatchApply`; eleven operations (`opsemPatchAddStep`, `AddWiring`, `Retarget`, `Delete`, `SetGuard`, `SetEffects`, `ToTest`, `SetTest`, `AddCatch`, `Raise`, `AddFragment`). Computed from spans only; no span had to be added to the parser. Round trips give back the original text. opsem 242 to 285.

## Prompts

| Prompt-ID | What | Outcome |
|---|---|---|
| P-2026-12-12-1205 | fragment form S5, named exits | done after one context ceiling, merged `81156b318` |
| P-2026-12-12-1241 | fragment form S5b, origin map in the Model view | done, merged `735dccff3` |
| P-2026-12-12-1305 | S6a, owner equations in the core | done, merged `58deea6e9` |
| P-2026-12-12-1328 | fragment form S6b, the form uses owner equations | done after one context ceiling, merged `abeb13280` |
| P-2026-12-12-1410 | fragment form S7, Monaco | done, merged `341c1743f` |
| P-2026-12-12-1438 | fragment form S8a, text patches | done, merged `77c43d63c` |
| P-2026-12-12-1225, -1252, -1316, -1357, -1425, -1449 | direct merges | all exited blocked on the known reds and load timeouts, resolved by the chat |

## Open

1. Alfonso: a hand-written owner of fragment-style children (report 3.1 case 2) cannot be written, because `final` is reserved in the text (R-OPS-30). Recommended: let the parser accept `final` and a raised exit name in the head of an owner equation only (`attr final(D d . f) = ...`), keeping the class equation `attr final(K s)` forbidden; it defines the wiring of the normative attribute and does not reuse the name. It needs his word because it changes what a ratified row forbids.
2. Alfonso: S8b, the editing UI on the card. Choices met while writing the operations, each with the lane's recommendation: a step with a guard or effects turned into a test (refuse while it has a guard, copy the effects into both branches); effects travel as one string (the card rebuilds the list); raising from a test branch is allowed (keep); a catch is refused when no fragment raises the exit (the catch menu shows only raised exits); items are addressed by position (the card re-parses after every patch and never keeps addresses).
3. Alfonso: how the Fragments view draws a named exit. A fragment with `raises` or a catch is still a `not drawn yet` card, and the Fragments model does not read exits. Recommended: the UML exit point (a circle with a cross on the border of the card, labelled with the exit name) and a catch as an arc from that point.
4. Alfonso: push of the commits after `ddd75ec30`.
5. Veto open on R-OPS-37, besides R-OPS-21..29, 31..35 and R-TXT-117.
6. Nobody has looked at the crops of S4 (`docs/discovery/crops/jjsem_fragment_form_*.png`). This chat took no crops; its GO on S5b and S7 rests on the DOM measures of the probes and on the tests. The chat cannot view images.
7. The log entry of S7 records its probe as `fallito`: one check compared whole class names, and `{` and `(` share the token class `mtk11` but differ by Monaco's bracket depth class. The feature is as asked; the check was too strict.
8. Ticket: after a dot, `x.final` and `x.test` are coloured as keywords in the Semantics editor, though they are legitimate feature names (R-OPS-30).
9. Still unsupported in the form: two list slots of one owner wired differently (a block has no owner equation); computed targets `{ expr }` (the desugarer still answers not supported yet, read in the code); inheritance of fragments (R-OPS-32), built in no slice and not measured by this chat; `finally` (R-OPS-35, out by decision).
10. `npm run check:docs` is red on entries of other lanes (two 2026-12-04 entries of `docs/claude-code-log.md`, `docs/log-inbox/simulation.md:205`, the front `codegen (textual)` of prompt P-2026-12-05-2330). Every lane of this chat reported it; none touched it. A docs-hygiene lane on another front would close it.
11. On the tooltip of an unguarded edge the text ends with a colon and nothing after it (`rule 1 on block #1: `). Cosmetic, older than this chat.
12. The demo project still holds the rule text; a fragment text must be pasted into its Semantics to see the form in the app.

## Lessons

- A prompt reaches the Mac whole through one `do shell script` with a quoted heredoc, when its text has no double quote and no backslash; `md5` on both sides proves it. Shell calls end with `; true`, or a last test that fails makes the whole call look failed.
- After a context ceiling, `lane-run resume <id>` refuses: `lane-run handoff <id>` first, then `lane-run resume --fresh <id>`. Both ceilings of this chat cost one resume and about four minutes.
- The first slice hit the ceiling while writing its closing report. Asking for a short report, and for the log entry and the Status flip before the mutations when the context is past half, kept four of the next five slices under the ceiling.
- Slices of three to eight files closed in 8 to 14 minutes; the two that hit the ceiling were the two that also built a new fixture folder (eight files each).
- A direct merge takes about ten minutes and drives the load average to 30 to 55; a lane launched during it would time out its tests. Waiting for the load to fall under 20 cost three to four minutes per slice.
- Load timeouts seen in the whole-suite run of the merges today: `cascade` (in all six), `ebnfDelta` (three), `lowerBound` (one). Rerun alone, all green.
- A probe check on Monaco must compare the token class (`mtkN`), not the whole class attribute: bracket pairs add a depth class.
