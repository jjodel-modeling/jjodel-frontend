# Discovery: JjSem, create all the fragments of a language from its metamodel (Phase 1)

- Prompt-ID: P-2026-12-16-1112 (`docs/prompts/claude_2026-12-16_1112_prompt_jjsem_fragment_scaffold.md`)
- Session: e978ca73-5d35-4c0c-9026-3ecc3c246b02
- Tree: `~/jjodel-w-jjsemscaffold`, branch `jjsem-fragment-scaffold`, HEAD `cfb1706d5`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference. Read the files again before acting on it.

## 1. Goal

Say how one command can write `control K` (when absent) and an empty fragment for every control class and frame of `K`,
how a written card can draw every control slot, how an empty position is reported, and how a leaf class without a
fragment reaches the idle bar. Answer Q1..Q7 of the prompt and give the Phase 2 file list.

## 2. Hypotheses under test

| # | Hypothesis (from the prompt's Evidence) | Verdict |
|---|---|---|
| H1 | `opsemFragments.ts` already derives control classes and frames; reuse it | holds (read) |
| H2 | `opsemFragmentsGated` blanks the view without `control`, and on any view error but `owner-unwired` | holds (read + measured) |
| H3 | `read` draws a slot only on first mention | holds (read + measured) |
| H4 | `checkHandWired` names only classes with a control slot; a leaf is in Add fragment, not in the bar | holds (read) |
| H5 | `opsemPatchAddFragment` adds one empty fragment, also on an empty text | holds (read + measured) |
| H6 | A missing `start` blanks the view right after the command | holds (measured) |
| H7 (chat) | Candidate order "contains, not the reverse" puts `Stmt` first on tiny3 | partly: `Decl` ties with `Stmt` (measured) |
| H8 (prompt, Acceptance 3) | The scaffold text, completed, compiles to the same program as the fixture | falsified as written: fragment order changes rule numbers (measured) |

## 3. Files read

- `frontend/src/model/opsem/opsemFragments.ts` (440-702)
- `frontend/src/model/opsem/opsemPatch.ts` (20-79, 325-494)
- `frontend/src/model/opsem/opsemDesugar.ts` (255-304, 420-476)
- `frontend/src/model/opsem/opsemCheck.ts` (205-248)
- `frontend/src/model/opsem/opsemTypes.ts` (178-191), `opsemParse.ts` (145-148)
- `frontend/src/codegen/textual/ui/opsemFragLayout.ts` (610-659, 836-905, 950-1564)
- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` (690-809, 886-1090)
- `frontend/src/codegen/textual/ui/TextualTab.tsx` (3225-3259)
- `frontend/src/codegen/textual/ui/ebnfTemplates.ts` (grep: lines 6-17)
- `frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.frag.opsem` (whole, 51 lines), `tiny3.ebnf` (1-8)
- Tests (windows): `opsemFragments.test.ts` 330-361, `opsemFragLayout.test.ts` 390-407, 570-599, 876-899, 922-933, `opsemDesugar.test.ts` 66-84, 339-357
- Measurements: a temporary vitest probe `frontend/src/model/opsem/__tests__/_tmp_scaffold_probe.test.ts`, run on HEAD `cfb1706d5` through `run-quiet`, deleted after; never committed.

## 4. Findings

### F1. The list of classes is computed inline, once (H1, read)

`opsemFragments.ts:459` `const controlTyped = (cls: string) => m.features(cls).filter(f => f.kind === 'containment' && m.isA(f.type, control));`
and `opsemFragments.ts:691-696`:
`if (m.isA(c.name, control)) fragments.push(fd ? read(fd, false) : build(c.name, false));`
`else if (fd || controlTyped(c.name).length > 0) frames.push(fd ? read(fd, true) : build(c.name, true));`
The rule (concrete classes conforming to K, frames = other concrete classes owning a K-typed containment, frames first,
metamodel order) lives only here. Phase 2 extracts it as one exported pure function of `(mm, K)` and makes this loop
call it; the candidates (Q1), the command and the leaves (Q5) call the same function. No second copy.

### F2. The gate (H2, read + measured)

`opsemFragLayout.ts:882` `if (n > 0 && unwired.length === 0) return { error: ... }` and `:884`
`if (!frags) return { error: 'The semantics declares no control class: see Problems.' };`.
In the error branch the view has no spec, so `opsOf` returns nothing (`opsemFragLayout.ts:1192`
`if (ctx.locked !== null || !ctx.spec) return [];`), and the view renders only the message
(`OpsemGraphView.tsx:1042-1053`). The empty state therefore needs its own data on the error variant.

### F3. Slots drawn on first mention (H3, read + measured)

`opsemFragments.ts:559` `/** A slot of the fragment, drawn on first mention: a sub-position, or a block with its places. Its `many`. */`.
Measured on the scaffold text of tiny3 (with `start Program p`): cards `Program[I] While[I,self] If[I,self] Assign[I,self] Block[I,self] Break[I,self] Continue[I,self]`: no slot drawn.

### F4. Leaves are not named (H4, read)

`opsemDesugar.ts:286-287`: `for (const feat of this.m.features(c.name)) {` / `if (feat.kind !== 'containment' || !this.m.isA(feat.type, K)) continue;`:
`owner-unwired` exists only per control slot. `opsemFragUnwiredClasses` (`opsemFragLayout.ts:893`) reads `/ of (\S+) has no wiring/`
from it. A leaf reaches only `opsemFragAddable` (`opsemFragLayout.ts:1136-1142`).

### F5. The patch primitives exist (H5, read + measured)

`opsemPatch.ts:410` `export function opsemPatchAddFragment(text: string, spec: OpsemSpec, cls: string, binder: string)`, and
`opsemPatch.ts:456` `export function opsemPatchCompose(text: string, steps: readonly OpsemPatchStep[])`, which returns
one replacement between the common prefix and suffix (`:473`). Measured: composing seven `opsemPatchAddFragment` on
`control Stmt\n` gives one replacement; a leading comment line (`-- c\ncontrol Stmt\n`) stays in place. There is no
operation that writes `control` or `start`: Phase 2 adds one insertion before the first declaration (after leading
comments), then the fragments.

The card patch path is ready for one undo step (`TextualTab.tsx:3249-3251`):
`editor.pushUndoStop();` / `const applied = editor.executeEdits('opsem-card', opsemEditOperations(model, r.replacements));` / `editor.pushUndoStop();`.
`TextualTab.tsx` needs no change: the command is an `OpsemPatchStep` like the others.

### F6. Q2, `start` (H6, measured)

`opsemCheck.ts:234-236`: `for (const k of ['control', 'start'] as const) {` ... `if (ds.length === 0) report('control', origin, \`no '${k}' declaration\`);`.
The error sits at the origin, outside every fragment, so it goes to the view. Measured on tiny3:

| text written | lint errors | gated result |
|---|---|---|
| `control Stmt` + 7 empty fragments | `control@1:1 no 'start' declaration`, 5 x `fragment-unwired` | error: "does not check against the metamodel (1 error)" |
| `control Stmt` + `start Program p` + 7 empty fragments | 5 x `fragment-unwired` only | 7 cards, no view error |

Forms of `start` (`opsemTypes.ts:88-89`, `opsemParse.ts:145-148`): the long form `start C p = e` (a hand-written start; it
makes `C` taken for Add fragment, `opsemFragLayout.ts:1139` `(d.k === 'start' && !d.short)`), and the short form
`start C p` (`short: true`), whose value is `initial(p)`: what a frame fragment's `initial -> T` defines. The short form
needs a frame of class `C` (the fixtures write `fragment Program p { initial -> p.body ... }`). Measured: the short form
with an empty `Program` fragment raises no error of its own.

Comparison: writing `start F f` (short, the frame's binder) keeps every code path as it is, and works when exactly one
frame exists (tiny/tiny2/tiny3/tiny4 with `Stmt`: `Program`; expr with `Line`: `Calc`). Tolerating the missing start
needs a gate change keyed on the message (the code `control` is shared with "no 'control'" and the duplicates), the
same kind of message match as `opsemFragUnwiredClasses`. It is also the only way to keep the view when `control` is
written by hand and `start` is not, or when the frames are zero or more than one.

### F7. Q1, the candidates (H7, measured)

Definition measured: a class that is the type of at least one containment and has at least one concrete class
conforming to it (itself when concrete). "A contains B": some concrete class of A owns a containment whose type
conforms to B (or B to it), not typed inside A's own hierarchy. Results (`*` abstract; `self` = a concrete class of K
owns a K-typed containment):

| fixture | candidates: dominated by | first by the chat's rule | first with the tie-breaks below |
|---|---|---|---|
| expr | `Line` (none), `Expr*` (Line) | `Line` | `Line` |
| tiny | `Var`, `Stmt*` (none); `VType*` (Var); `Expr*` (Stmt) | tie `Var` / `Stmt` | `Stmt` |
| tiny2 | `Decl`, `Stmt*` (none); `Type*` (Decl); `Expr*` (Decl, Stmt) | tie `Decl` / `Stmt` | `Stmt` |
| tiny3 | same as tiny2 | tie `Decl` / `Stmt` | `Stmt` |
| tiny4 | same as tiny2 | tie `Decl` / `Stmt` | `Stmt` |

`Stmt` comes before `Expr` and `Type` on tiny3, as the chat expected, but `Decl` (concrete, owns `type` and `init`)
is undominated too. Tie-breaks proposed, in order: (1) undominated first; (2) recursive (`self`) first: `Stmt` true,
`Decl`/`Var` false; (3) more concrete classes; (4) metamodel order. On expr `Line` comes first by (1); whether `Line` or
`Expr` is the right control of a calculator is a language choice, and the engineer confirms anyway.

EBNF fixtures with at least two choice rules: the five above (`git ls-files '*.ebnf'`: `expr`, `tiny`, `tiny2`,
`tiny3`, `tiny4`; positive control: the same command lists `tiny3.ebnf`). The app templates are two of them
(`ebnfTemplates.ts:6-7` import `expr.ebnf` and `tiny2.ebnf`).

### F8. Q3, drawing unmentioned slots (read + measured)

- Complete fixtures mention every slot (each is wired, or `fragment-unwired` would fire), so if the unmentioned slots are
  appended after the items are read, the node list of every complete card is unchanged, byte for byte, and so is its
  layout input. Prepending them in metamodel order would reorder nodes and could move cards: rejected.
- `opsemCompose` does not read `nodes`: `grep -n "\.nodes" opsemFragments.ts` gives only the builders' own
  `nodes.values()/has/set` lines (positive control: those lines are found). The Model view draws `opsemGraph`, not the
  fragments. The compiled program does not depend on the drawing.
- A card not read (`notRead`, `opsemFragments.ts:555-556`) keeps only entry and self, so tests on unsupported cards
  (`opsemFragments.test.ts:358`, `opsemFragLayout.test.ts:395-405`) do not change.
- Tests that change: `opsemFragLayout.test.ts:926-932`, "a card under construction: the slots it does not draw are the
  other slots of the pick": `{ targets: ['i', 'final', 'done'], other: ['i.then', 'i.else'] }` becomes targets with
  `i.then`, `i.else` and `other: []`. The Other slot row of the pick (`opsemFragCandidates`, `opsemFragLayout.ts:733`
  `const other = m.features(f.cls)`) then becomes empty on every editable card: kept, marked `// TODO: cleanup` (rule 9).
  `opsemFragLayout.test.ts:896-898` pins the idle ops to Add fragment alone and changes with the new operation (F11).

### F9. Q4, the missing step (measured)

Place: the desugarer, next to `fragment-unwired` (`opsemDesugar.ts:461-465`), on `f.head`, so it lands inside the
fragment and goes to its card (`opsemFragErrorGate`, `opsemFragLayout.ts:848`). Condition: a fragment of a class
conforming to K with no step out of its binder (no `x -> ...` item, no test), whose position can be entered (no
`initial` item, or an item that targets the binder). A fragment whose `initial` skips its position (`initial -> x.body`)
needs no step. Severity: error, added to `UNDER_CONSTRUCTION` (`opsemFragLayout.ts:864`), so the card stays editable
and the compile refuses an empty `Assign` instead of running into a stuck pc. A warning would let it compile.

Run on every `.opsem` fixture (8 files): zero fragments without a step (`noStep=[]` for `tiny2.frag`, `tiny3.frag`,
`tiny4.frag`; the five rule files have no fragment). Positive control: the same probe counted the fragments
(`frags=[Program,Block,Assign,While,If,Break,Continue]` on tiny3.frag). Tests that write empty fragments and lint:
only `opsemPatch.test.ts`, which filters `code === 'syntax'` (lines 113, 562): unaffected.

### F10. Q5, the leaves (read + measured)

Proposal: in `opsemFragmentsGated`, beside `owner-unwired`, name every card that is a position (not a frame), not
written, and has no rule at all: `!f.written && !f.frame && f.rules.length === 0`, only when the spec has at least one
`fragment`. `build` takes every rule of the core whose class is an ancestor (`opsemFragments.ts:464`
`rules.filter(r => m.isA(cls, r.cls))`), core including the rules generated from an ancestor's fragment (R-OPS-32), so
a class written in rules or covered by an ancestor's fragment has rules and is not named. Merged into `unwired` without
duplicates; the line stays `opsemEditUnwiredText`. No new diagnostic.
Measured on the 8 fixtures: concrete K classes covered by neither a fragment nor a rule, self or ancestor: none
(`uncovered=[]` everywhere, including `tiny2.opsem`), so nothing is named on them.

### F11. Q6, binders (measured)

No keyword is one letter (`opsemTypes.ts:181-190`). `opsemPatchAddFragment` accepts `_`, `x`, `A` as binders
(measured). A new empty fragment neither raises nor catches, so `checkExitNames` cannot clash at creation; a later
Raise refuses an exit named as the binder (`opsemPatch.ts:398`). Fallback when the initial is refused by the head probe
of `opsemPatchAddFragment` or equals an exit some fragment raises: `x`, then `x1`, `x2`, ...

### F12. Q7, UI insertion points (read)

- Empty state: `OpsemGraphView.tsx:1042-1053` (`if ('error' in built) { ... {built.error} ...`). The error variant of
  `OpsemFragGated` (`opsemFragLayout.ts:855-856`) gets an optional `scaffold?: { candidates: readonly string[] }`,
  set when the text parses and has no `control`. The state shows the candidates as a listbox with the menu's keys
  (arrows, Enter, `onMenuKey`, `OpsemGraphView.tsx:988-994`) and a `Create fragments` button; it honours `locked`.
- Bar: `opsOf`, no-selection branch (`opsemFragLayout.ts:1199-1202`), a second op after Add fragment. New
  `OpsemEditOp` member `create-fragments`, entries in `OP_LABEL` (`:1178`) and `OP_ICON` (`OpsemGraphView.tsx:685`);
  patch `{ op: 'create-fragments', ... }` in `OpsemEditPatch` (`:1025`) and `opsemEditPatchStep` (`:1039`). No
  accelerator, as Add fragment has none; reached with Tab in the toolbar.
- Labels: empty state, several candidates: "The semantics declares no control class. Pick the class whose objects are
  the positions of a run:" then button "Create fragments". One candidate: "Stmt is the only candidate control class:
  Create fragments writes control Stmt and an empty fragment for each of its classes." Bar button "Create fragments",
  title "Create an empty fragment for every control class and frame that has none, in one step"; disabled title, as
  Add fragment: "Every control class and frame has a fragment or rules already".

### F13. Order of fragments against Acceptance 3 (H8, measured)

`tiny3.frag.opsem` orders its fragments Program, Block, Assign, While, If, Break, Continue; the metamodel orders the
classes While, If, Assign, Block, Break, Continue (`tiny3.ebnf`). Measured on `loop3.tiny`: the fixture and the same
fragments in metamodel order both compile (`ok=true`), the fixture equals `tiny3.opsem`, the reordered text does not:
operations `r1_t12,r2_t18,...` against `r1_t8,r2_t8,...`. Rule numbers follow the text order. So "compiles to the same
program as the fixture" (Acceptance 3) holds only up to rule numbering, or against the fixture with its fragments in
the scaffold's order.

## 5. Dependencies and risks

- Not in the critical zone (§3.1): none of the files below is listed there.
- Two pinned tests change by design (F8): `opsemFragLayout.test.ts:926-932` and `:896-898`. The program-equality tests
  (`comparable`, `opsemDesugar.test.ts:68-84`) are untouched.
- New error `fragment-no-step` (F9) blocks the compile of a user semantics with an empty position that compiled before;
  that is its purpose.
- Missing-start tolerance (if chosen) matches a message text, as `opsemFragUnwiredClasses` does.
- Rule 19: Phase 2 touches more than five files; the list is below for the GO.

## 6. Phase 2 file list (10 code files, then docs)

1. `frontend/src/model/opsem/opsemFragments.ts`: exported class list of `(mm, K)` used by `opsemFragments`; ranked candidates; every slot drawn in `read`, appended.
2. `frontend/src/model/opsem/opsemPatch.ts`: `control`/`start` insertion and the composed create operation.
3. `frontend/src/model/opsem/opsemDesugar.ts`: `fragment-no-step`.
4. `frontend/src/codegen/textual/ui/opsemFragLayout.ts`: `scaffold` on the gate error, leaves in `unwired`, `UNDER_CONSTRUCTION`, the bar op and patch.
5. `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`: the empty state, `OP_ICON`.
6. `frontend/src/codegen/textual/ui/OpsemGraphView.scss`: the empty state.
7-10. `opsemFragments.test.ts`, `opsemPatch.test.ts`, `opsemDesugar.test.ts`, `opsemFragLayout.test.ts`.
Docs: `docs/decisions.md` (from R-OPS-55; R-OPS-54 is the last, `docs/decisions.md:9018`), `docs/log-inbox/object-layer.md`, the prompt's Status line, three crops.

## 7. Open questions

1. Candidate order: add the tie-breaks of F7 (undominated, recursive, more concrete classes, metamodel order)? Recommended: yes; it puts `Stmt` first on tiny..tiny4 and `Line` on expr.
2. `start`: write `start F f` (short) when exactly one frame exists, and also tolerate a missing `start` in the gate (idle line) for the other cases and for `control` written by hand? Recommended: both.
3. With `control` present and `start` missing, the view is blank today: should the command (and its button) be reachable there through the tolerance of question 2? Recommended: yes, through question 2.
4. Acceptance 3 conflicts with metamodel order (F13): compare against the fixture with its fragments in the scaffold's order, or keep the fixture's order? Recommended: compare against the reordered fixture; keep metamodel order as the prompt says.
5. Q4 severity: an error tolerated by `UNDER_CONSTRUCTION`, code `fragment-no-step`? Recommended: yes.
6. Q5: name leaves from the drawn cards (`!written && !frame && rules.length === 0`, only with at least one fragment), no new diagnostic? Recommended: yes.
7. The Other slot row of the pick becomes always empty on editable cards: keep it with `// TODO: cleanup`? Recommended: yes.
8. Labels of F12, as proposed? Recommended: yes.

```findings
{"id":"P-2026-12-16-1112#F1","hypothesis":"opsemFragments derives control classes and frames inline, once","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"84cee610d59daf0f590eaa7cdd17387030f6f307","lines":"691-696"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"84cee610d59daf0f590eaa7cdd17387030f6f307"}],"quote":"else if (fd || controlTyped(c.name).length > 0) frames.push(fd ? read(fd, true) : build(c.name, true));"}
{"id":"P-2026-12-16-1112#F2","hypothesis":"the gate blanks the view without control","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"b928bec31dc16949cf97310e8bb1e849904e309d","lines":"882-884"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"b928bec31dc16949cf97310e8bb1e849904e309d"}],"quote":"if (!frags) return { error: 'The semantics declares no control class: see Problems.' };"}
{"id":"P-2026-12-16-1112#F3","hypothesis":"read draws a slot only on first mention","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"84cee610d59daf0f590eaa7cdd17387030f6f307","lines":"559-569"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"84cee610d59daf0f590eaa7cdd17387030f6f307"},{"path":"frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf","blob":"8fb3dc15704718e21d6f9ae570d837b601b19d19"}],"quote":"A slot of the fragment, drawn on first mention"}
{"id":"P-2026-12-16-1112#F4","hypothesis":"owner-unwired names only classes with a control slot","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"c66320e40067011041764e3ccc90ec50266c3ca7","lines":"286-292"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"c66320e40067011041764e3ccc90ec50266c3ca7"},{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"b928bec31dc16949cf97310e8bb1e849904e309d"}],"quote":"if (feat.kind !== 'containment' || !this.m.isA(feat.type, K)) continue;"}
{"id":"P-2026-12-16-1112#F5","hypothesis":"opsemPatchAddFragment and opsemPatchCompose give one replacement for the whole scaffold","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/opsemPatch.ts","blob":"8544d8d53dee49edf5a782849bd6220553972f2c","lines":"410-474"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemPatch.ts","blob":"8544d8d53dee49edf5a782849bd6220553972f2c"},{"path":"frontend/src/codegen/textual/ui/TextualTab.tsx","blob":"975123c94ffb631dfd97bbedc8be6f0eb601cad8"}],"quote":"export function opsemPatchCompose(text: string, steps: readonly OpsemPatchStep[]): OpsemPatchResult {"}
{"id":"P-2026-12-16-1112#F6","hypothesis":"a missing start blanks the view; start Program p keeps the seven cards","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/opsemCheck.ts","blob":"6778892dc868cd9e374e0687f0118e4a0d26174f","lines":"234-237"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemCheck.ts","blob":"6778892dc868cd9e374e0687f0118e4a0d26174f"},{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"b928bec31dc16949cf97310e8bb1e849904e309d"},{"path":"frontend/src/model/opsem/opsemParse.ts","blob":"cf354ba36771595a07b64a7d4da48b5a02f2a977"}],"quote":"if (ds.length === 0) report('control', origin, `no '${k}' declaration`);"}
{"id":"P-2026-12-16-1112#F7","hypothesis":"the chat's candidate order puts Stmt first on tiny3","outcome":"partly","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf","blob":"8fb3dc15704718e21d6f9ae570d837b601b19d19","lines":"1-8"}],"depends_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf","blob":"8fb3dc15704718e21d6f9ae570d837b601b19d19"}],"quote":"Decl      ::= \"var\" name=NAME \":\" type=Type_ [\"=\" init=Expr_] ;"}
{"id":"P-2026-12-16-1112#F8","hypothesis":"drawing unmentioned slots changes only the cards under construction","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts","blob":"37e1550ab5065323dbbce1e23c33632a7d21d4c7","lines":"926-932"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"84cee610d59daf0f590eaa7cdd17387030f6f307"},{"path":"frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts","blob":"37e1550ab5065323dbbce1e23c33632a7d21d4c7"},{"path":"frontend/src/model/opsem/__tests__/opsemFragments.test.ts","blob":"8d2e4f2001dfc46a3a17d40e47ca4f61811b517f"}],"quote":"expect(opsemEditBarView(s, c).pick).toEqual({ targets: ['i', 'final', 'done'], other: ['i.then', 'i.else'] });"}
{"id":"P-2026-12-16-1112#F9","hypothesis":"no complete fixture has a position fragment without a step out of its binder","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.frag.opsem","blob":"3717fd505598f20fe87bef1ad07c6ae3dc62bacf","lines":"22-24"}],"depends_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.frag.opsem","blob":"3717fd505598f20fe87bef1ad07c6ae3dc62bacf"},{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"c66320e40067011041764e3ccc90ec50266c3ca7"}],"quote":"a -> final / a.target.[value] := eval(a.value)"}
{"id":"P-2026-12-16-1112#F10","hypothesis":"build takes every core rule of an ancestor class, so rules-covered classes have rules","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"84cee610d59daf0f590eaa7cdd17387030f6f307","lines":"464"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"84cee610d59daf0f590eaa7cdd17387030f6f307"}],"quote":"const own = frame ? [] : rules.filter(r => m.isA(cls, r.cls));"}
{"id":"P-2026-12-16-1112#F11","hypothesis":"no keyword is one letter, so the default binder is never a keyword","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemTypes.ts","blob":"a2a90b8967994ed219d690aa3d4bd9919baf3ea5","lines":"181-190"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemTypes.ts","blob":"a2a90b8967994ed219d690aa3d4bd9919baf3ea5"}],"quote":"export const OPSEM_FRAGMENT_KEYWORDS: readonly string[] = ['fragment', 'raises', 'test', 'initial', 'final'];"}
{"id":"P-2026-12-16-1112#F12","hypothesis":"the empty state renders in the error branch of the Fragments view","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"e92de481855cb9a42887778c4bb3d19fc7c8089b","lines":"1042-1053"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"e92de481855cb9a42887778c4bb3d19fc7c8089b"}],"quote":"if ('error' in built) {"}
{"id":"P-2026-12-16-1112#F13","hypothesis":"fragments in metamodel order compile to the same program as the fixture","outcome":"falsified","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.frag.opsem","blob":"3717fd505598f20fe87bef1ad07c6ae3dc62bacf","lines":"12-51"}],"depends_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.frag.opsem","blob":"3717fd505598f20fe87bef1ad07c6ae3dc62bacf"},{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"c66320e40067011041764e3ccc90ec50266c3ca7"},{"path":"frontend/src/model/opsem/__tests__/fixtures/tiny3/tiny3.ebnf","blob":"8fb3dc15704718e21d6f9ae570d837b601b19d19"}],"quote":"fragment Program p {          -- a frame: Program is no position (R-OPS-22)"}
```
