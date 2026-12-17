# Discovery: an explicit choice on an optional slot in JjSem fragments (P-2026-12-16-2202)

- Prompt-ID: P-2026-12-16-2202, prompt `docs/prompts/claude_2026-12-16_2202_prompt_jjsem_optional_slot.md` (Phase 1)
- Session: optslot-1; tree `~/jjodel-w-optslot`, branch `jjsem-optional-slot`, HEAD `a4c94a8dc`
- Executor model: Claude Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a definitive reference. Read-only phase: no product file changed;
  two untracked probes (`_tmp_bounds.test.ts`, `_tmp_static.test.ts` under `frontend/src/model/opsem/__tests__/`)
  were run through vitest and deleted.

## 0. Answer in brief

- **Feasible with one point of change in the meaning.** `⟦x.f ?? T⟧ = case x.f of K s: initial(s) ; else: ⟦T⟧`,
  placed in `target()` of `opsemDesugar.ts`, which every target position already goes through (initial, step, test
  branch, wiring, catch). The compiler already folds `case` on a slot per object (measured: no extra position, one
  constant `pc :=` per instance, no `case` in the program). Nothing new reaches the `.smv`.
- **Syntax:** `x.f ?? T`, left side only a single control slot of the binder, `T` any target but `{ e }`,
  right-associative so `i.else ?? i.then ?? final` chains. Guard and effects follow the whole target and belong to the
  arc: they apply in both cases.
- **Static error:** `fragment-optional` at the target `x.f` when the slot is single, of control type and 0..1 by the
  metamodel; tolerated under construction (card stays editable), with To complete `i.else ?? ...`.
- **Blocker to settle before Phase 2 (Q-3 below):** the metamodel-level Semantics editor reads the metamodel with no
  bounds (`TextualTab.tsx:2769`), so it cannot see 0..1 there. Phase 2 must pass the bounds, a view-layer change (rule 20).
- **Meaning question (Q-2):** a hand-drawn reference defaults to `lowerBound 0, upperBound 1`
  (`LModelElement.tsx:2361-2362`), so on a hand-drawn metamodel every single slot is 0..1 and every `x.f` target would get
  the new error. No fixture, template or probe project is hand-drawn with fragments, so no ratified seed breaks; the
  question is the user-facing rule.
- **Item 5 needs an interpretation (Q-1):** Create fragments writes empty fragments (R-OPS-55); nothing it writes names
  `If.else`. Recommended reading below.
- **Zero firings on the existing fixtures** under the rule of §3: Pascal-0 `If.else` is the only 0..1 control slot in
  all five grammars, and Pascal-0 writes `If` in rules today.

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | Every fragment target goes through one parser function and one desugarer function | holds (§2) |
| H2 | The choice can be resolved at compile time with no step, no position, nothing in the `.smv` | holds (§3, measured on the rules form) |
| H3 | The metamodel says 0..1 the same way on both paths, EBNF import and hand-drawn | falsified (§4) |
| H4 | The new error fires on no existing fixture | holds for the `.opsem` fixtures and EBNF grammars (§4.3) |
| H5 | The fragment diagram's test is a diamond | falsified: it is a dashed pill (§7) |
| H6 | Create fragments writes arcs that could carry the choice | falsified: it writes empty fragments (§6) |

## 2. Q1, the syntax

Read on HEAD `a4c94a8dc`.

- `opsemParse.ts:301-320`, one function parses every target:
  > `/** The binder, \`x.f\`, \`final\`, \`done\`, a named exit, or \`{ e }\`. */`
  > `private fragTarget(binder: string): OpsemFragTarget {`
  It is called for arcs of every source (`opsemParse.ts:254`, `const target = this.fragTarget(binder);`) and for both
  branches of a test (`opsemParse.ts:374`). So `??` added there covers edges, test branches, `initial ->`, `final(x.f) ->`
  and catches `E(x.f) ->` at once.
- `??` is a token already: `opsemParse.ts:22` `const PUNCT = ['..', '??', ...`, and an expression operator,
  `opsemParse.ts:415-417` `if (this.is('??')) { ... return { k: 'binary', op: '??', left, right: this.expr(), at };`
  (lowest precedence, right side recursive). The target form mirrors it: right-associative.
- Measured: `false -> i.else ?? final` today gives `syntax@41:21 expected a branch 'true ->' or 'false ->', found '??'`
  (probe `_tmp_static`), F1 of P-2026-12-16-2040 confirmed on this HEAD.

Proposal:
- `T ::= x.f [?? T] | x | final | done | E | { e }`. The left of `??` is a slot `x.f` only; `final ?? T`, `done ?? T`,
  `x ?? T`, `E ?? T` are syntax errors ("the left of '??' is a slot x.f"), since they are never absent.
- `T` after `??`: `final`, `done`, the binder, a named exit (checked as today against `raises`), another slot (itself
  optionally `?? T`). `{ e }` stays `fragment-unsupported` (`opsemDesugar.ts:502-506`), unchanged.
- Guard `[g]` and effects `/ a := b` come after the whole target, as today (`opsemParse.ts:258-264`). They belong to the
  arc, so to the one rule it desugars to, and apply whichever branch the object takes. Effects on a structural arc stay
  refused (`opsemParse.ts:266-272`).
- AST: `OpsemFragTarget` is exported (`opsemTypes.ts:140-146`). Rule 11 allows only adding optional properties, so the
  recommended shape is an optional `fallback?: OpsemFragTarget` (plus `fallbackSpan?`) on the existing `slot` variant,
  with `span` covering `x.f ?? T` whole, not a new union member. Consumers that read `t.slot.span` (rename) keep working;
  Retarget, which replaces `target.span` (`opsemPatch.ts:234`), replaces the whole choice.

## 3. Q2, the desugaring and the static resolution

Read: `opsemDesugar.ts:577-597`, the single translation of a target:
> `case 'slot': {`
> `    if (this.slot(f, t.slot, at) === undefined) return undefined;`
> `    return { k: 'call', name: 'initial', arg: { k: 'feature', target: x, name: t.slot.feature, at }, at };`

It is used by the initial item (`:426`), steps and test branches (`:605` via `step`), wirings (`:444`) and catches
(`:457`). Proposed: when `t.fallback` is set,

```
⟦x.f ?? T⟧ = case x.f of K s: initial(s) ; else: ⟦T⟧
```

with `K` the control class, exactly the rules form the fixture uses today (`pascal0.frag.opsem:39`
`pc := case i.else of Stmt s: initial(s) ; else: final(i)`). The arm binder shadows only inside `initial(s)`; the `else`
body is evaluated in the outer environment (`opsemCompile.ts:570` `if (e.otherwise) return this.ev(e.otherwise, env);`),
so a fragment binder named `s` does not clash. A chain nests: `i.else ?? i.then ?? final` gives
`case i.else of K s: initial(s) ; else: case i.then of K s: initial(s) ; else: final(i)`.

Why it is static (read): `opsemCompile.ts:443` `if (raw === undefined || raw === null) return NULL;` makes an absent
single slot `NULL` at compile time, and `case` picks its arm on a static subject (`opsemCompile.ts:558-570`). The
expression operator `??` is folded the same way (`opsemCompile.ts:554`
`if (e.op === '??') return l.k === 'null' ? this.ev(e.right, env) : l;`).

Measured (probe `_tmp_static`, HEAD `a4c94a8dc`, the rules form of `pascal0.frag.opsem`, which is the proposed
desugaring written by hand):
- `nearest.pas` (with `else`): 23 operations. The false rule of each If writes one constant:
  `r4_t21: guard ((self.[pc] == 's_t21') and (not self.[b])) | pc := 's_t25'` (else present, to its statement) and
  `r4_t19: guard ((self.[pc] == 's_t19') and (not self.[a])) | pc := 's_t27'` (no else, to the If's final).
- `guarded.pas` (no `else`): 10 operations, `r4_t31: ... | pc := 's_t39'`.
- No operation of its own for the choice, no position for it, `.smv` 8909 and 6146 characters with nothing new to carry.
- The fragment form today: `false -> i.else` gives `no-equation: no equation of 'initial' for a null value` on both
  programs (F1 reproduced).

So acceptance 1 (same values, same steps) should hold by construction: the If fragment gives the same two step rules per
If (test true and false) and the same `final` value for `then` and `else`; only rule numbers and names may move with
the text order, which the Pascal-0 test reads by values and steps, not names (to verify in Phase 2).

Places that list or inspect targets and must see through the fallback (read):
- `opsemDesugar.ts:467-468` (exits raised, for `exit-unused`) and `:483-485` (`fragment-no-step`: whether the binder is
  a target): both flatten `[i.target]`; with a fallback they must also visit it (`x -> x.f ?? x` enters `x`).

## 4. Q3, how the metamodel says 0..1, and where the error would fire

### 4.1 The EBNF import (measured, probe `_tmp_bounds`, `inverseEbnf` on the five fixture grammars)

- A required single slot carries `lower=1`; an optional one carries no `lower` at all:
  `If.then:Stmt many=undefined lower=1` and `If.else:Stmt many=undefined lower=undefined` (Pascal-0, from
  `pascal0.ebnf:8` `["else" else=Stmt_]`).
- tiny2 marks its bracketed slots `(* 1 *)` and they read `lower=1` (`tiny2.ebnf:7`
  `["else" else=Stmt_ (* 1 *)]`); tiny3 and tiny4 single control slots are all `lower=1`; tiny has lists only.
- Lists carry `many=true`, `lower=1` when written `x {";" x}` (Pascal-0 `Block.stmts`), none when optional.

### 4.2 In the app, and drawn by hand (read)

- `TextualTab.tsx:188-191`: bounds reach the `TextMetamodel` only with the lookup, and only when both are numbers:
  > `return typeof d?.lowerBound === 'number' && typeof d?.upperBound === 'number' ? { lower: d.lowerBound, upper: d.upperBound } : {};`
- The model Text tab passes the lookup (`TextualTab.tsx:266` `input = textInputOf(globals, lookup);`); the metamodel-level
  tab, where the Semantics editor lives (`TextualTab.tsx:3067`, `mm={mm}` with `mm = input.metamodel` from
  `metamodelGrammar`), does not: `TextualTab.tsx:2769` `const metamodel = textInputOf(globals).metamodel;`. There every
  feature has no `lower`. **H3 falsified**: the editor where the error must appear cannot see 0..1 today.
- A hand-drawn reference: `LModelElement.tsx:2361-2362` `lowerBound: number = 0;` `upperBound: number = 1;`. So with
  the lookup, every hand-drawn single slot reads 0..1 unless the engineer set its lower bound to 1.
- `metamodel.ts:105-107`: `TextFeature` carries `lower?`/`upper?` "set only where the declaration has them (R-TXT-62)".

### 4.3 The rule proposed, and where it fires

Rule: a slot `x.f` is optional when it is a single containment of control type and the metamodel states bounds and
`(lower ?? 0) === 0`, where "the metamodel states bounds" means at least one of its features has `lower` or `upper`.
This reads the EBNF import right (absence means 0 there, since required slots carry 1), reads the app right once bounds
are passed, and says nothing on a metamodel with no bounds at all (hand-built test metamodels, today's metamodel tab),
which keeps today's behaviour there.

Where it fires (measured by grep, positive control: the same pattern finds `pascal0.ebnf:8` and `tiny2.ebnf:6-7`):
- `.opsem` fixtures: none. The only 0..1 control slot of the five grammars is Pascal-0 `If.else`, and
  `pascal0.frag.opsem:37-41` writes `If` in rules (`-- If is written as rules: a fragment has no target for an else
  that may be absent.`). tiny2's bracketed slots are `(* 1 *)`.
- Inline grammars in the fragment tests (`opsemDesugar`, `opsemFragments`, `opsemPatch`, `opsemParse`,
  `opsemFragLayout`, `semanticsLint` tests): no optional single slot found by the pattern
  `\[[^]]*"[a-z]*" *[a-z]*=[A-Z]`. No hand-built metamodel with `containment: true` in any test file that holds a
  fragment (count 0 in each). The full suite in Phase 2 is the real check.
- Templates and probe projects: grep `fragment [A-Z][A-Za-z]* [a-z]` over `frontend/src` and `frontend/scripts`
  (`.opsem .jjodel .ts .tsx .json`) finds only test files and the three fixture `.frag.opsem` plus Pascal-0; no in-app
  template and no probe `.jjodel` holds fragments. So no ratified seed changes meaning.

## 5. Q4, a fallback where it cannot apply

Proposal:
- **Mandatory single slot** (`lower >= 1`): a warning `fragment-fallback-required`, "then is required (1..1): the
  fallback never applies", at the `?? T`. Not an error: the semantics stays correct, and a model that breaks the bound
  still runs the fallback.
- **List slot**: an error `fragment-fallback-list`, "an empty list goes where final(x.stmts) goes: drop '?? T'". The
  empty alternative is already said by the wiring (`opsemDesugar.ts:688` "an empty list passes through, its initial is
  its final"); two places saying it would disagree.
- **No bounds stated**: nothing.

## 6. Q5, every consumer of a target

| Consumer | Where (read) | Change |
|---|---|---|
| Parser | `opsemParse.ts:301-320` | `?? T` after a slot, recursive |
| Types | `opsemTypes.ts:140-146` | optional `fallback`, `fallbackSpan` on `slot` |
| Desugarer | `opsemDesugar.ts:577-597`, `:467-468`, `:483-485`, `:474-479` | the `case`; flatten for raised exits and no-step; the new diagnostics |
| Compiler | `opsemCompile.ts:554-571` | none |
| Fragments view model | `opsemFragments.ts:626-655` (`targetEnds`), `:82-86` (`OpsemFragAlt`) | a choice: the slot end «present» and the fallback ends «absent» |
| Layout | `opsemFragLayout.ts:230` (`«empty»`/`«non-empty»` labels), `:877` (`UNDER_CONSTRUCTION`) | choice node, labels, tolerate `fragment-optional`, selectable |
| View | `OpsemGraphView.tsx:616-621` (test pill) and its SCSS | draw the choice; the bar's Fallback field |
| Patch (edit bar) | `opsemPatch.ts:145-151` `checkTarget` probes the parser, `:228-236` Retarget | Retarget accepts `x.f ?? T` for free; a new operation Set fallback writes, replaces or removes `?? T` on an arc or branch, one patch, so one undo step |
| Rename | `opsemRename.ts:135-139` `if (t.k === 'slot') slot(cls, t.slot.feature, t.slot.span.end);` | recurse into `fallback` |
| To complete | `opsemDesugar.ts:477-478` (the `todo` argument), R-OPS-62 | `todo: 'i.else ?? ...'` on `fragment-optional` |
| Create fragments | `opsemPatch.ts:548-560` | see Q-1 |
| Monaco | `opsemMonaco.ts:94` `opsemProblems`, markers only, no code actions | none: the marker sits at the target's span; `??` is already a token |
| Printer | none: grep `export function printOpsem\|export function opsemPrint` finds nothing (positive control: the same grep finds `opsemPatchApply` in `opsemPatch.ts`); text is written only by patches | none |
| Coverage, breakpoints | by rule number and origin span (`opsemGraph.ts:130-160`) | none: the choice is part of its arc's one rule |

Create fragments (read): `opsemPatch.ts:498` "an empty fragment per class"; `:559`
`steps.push((t, s) => opsemPatchAddFragment(t, s, f.cls, f.binder));`. It writes `fragment If i { }` and names no slot;
To complete then lists `i -> ...`, `final(i.then) -> ...`, `final(i.else) -> ...`. **H6 falsified.**

## 7. Q6, the drawing

Read: the test is not a diamond. `OpsemGraphView.tsx:616-621` draws it as
`<rect x={n.x - n.w / 2} y={n.y - PILL_H / 2} width={n.w} height={PILL_H} rx={PILL_H / 2} />` with class
`opsem-graph__test` (`opsemFragLayout.ts:115`), dashed border, the tested expression as label; its branches carry the
rule numeral and `true`/`false`. A list's two alternatives have no node: edges labelled `«non-empty»`/`«empty»`
(`opsemFragLayout.ts:230` ``const alt = e.alt ? `«${e.alt.empty ? 'empty' : 'non-empty'}»` : '';``).

Proposal: the choice is a node of its own, the pill geometry with a **solid** border (the position stroke token, not the
test's dashed one), labelled with the slot and a question mark, `i.else ?`; two unnumbered exits `«present»` and
`«absent»`, the words of the list alternatives' family. The edge into it is the arc's (numbered, it is the rule); the
exits are not steps.

```
            ┌───┐
            │ i │
            └─┬─┘
              │
      ╭╌╌╌╌╌╌╌┴╌╌╌╌╌╌╌╮        test: dashed pill, decided at run time
      ┆  eval(i.cond) ┆
      ╰╌╌╌┬╌╌╌╌╌╌╌╌┬╌╌╯
   1 true │        │ 2 false
          ▼        ▼
    ┌────────┐  ╭──────────╮   choice: solid pill, decided per object at compile time
    │ i.then │  │ i.else ? │
    └────────┘  ╰──┬─────┬─╯
          «present»│     │«absent»
                   ▼     ▼
             ┌────────┐  ◎  final
             │ i.else │
             └────────┘
```

Shape and label differ (solid vs dashed, `x.f ?` vs an expression), and so do the exits (words vs numbered booleans). No
new dependency; one SCSS class `opsem-graph__choice` from existing tokens in `OpsemGraphView.scss`. The node kind
`choice` extends the exported union `OpsemFragNode['kind']` (`opsemFragments.ts:73`) and `FragDrawKind`
(`opsemFragLayout.ts:84`): a union member, not an optional property (rule 11, Q-4).

## 8. Files for Phase 2

1. `frontend/src/model/opsem/opsemTypes.ts`: `fallback?`, `fallbackSpan?` on the slot target.
2. `frontend/src/model/opsem/opsemParse.ts`: `?? T` in `fragTarget`.
3. `frontend/src/model/opsem/opsemDesugar.ts`: the `case`; `fragment-optional` (error, `todo`), `fragment-fallback-list`
   (error), `fragment-fallback-required` (warning); flattening.
4. `frontend/src/model/opsem/opsemFragments.ts`: choice ends and node.
5. `frontend/src/model/opsem/opsemRename.ts`: recurse.
6. `frontend/src/model/opsem/opsemPatch.ts`: Set fallback; Create fragments per Q-1.
7. `frontend/src/codegen/textual/ui/opsemFragLayout.ts`: choice node, labels, `UNDER_CONSTRUCTION`, selection.
8. `frontend/src/codegen/textual/ui/OpsemGraphView.tsx`, `OpsemGraphView.scss`: draw it; Fallback in the bar.
9. `frontend/src/codegen/textual/ui/TextualTab.tsx:2769`: bounds into the metamodel-level Semantics editor (Q-3).
10. `fixtures/pascal0/pascal0.frag.opsem` (If as the fragment of the prompt), `pascal0.test.ts`.
11. Tests: `opsemParse`, `opsemDesugar`, `opsemFragments`, `opsemPatch`, `opsemRename`, `opsemFragLayout`.
12. `frontend/scripts/probe/` probe and crops `docs/discovery/crops/jjsem_optional_slot_*.png`.
13. Docs: `docs/decisions.md`, `docs/log-inbox/object-layer.md`, the prompt's Status.

More than five files (rule 19): listed here for the GO.

## 9. Acceptance and its tests (Phase 2)

1. Pascal-0 with `If` as the fragment: the six programs, same final values and steps on the nucleus, `nearest.pas`
   green, nuXmv same verdicts (`pascal0.test.ts` as it stands, semantics swapped).
2. `false -> i.else` alone: `fragment-optional` at the target span, message naming `i.else ?? final`; Set fallback
   `final` gives the prompt's text byte for byte; zero findings on the eight `.opsem` fixtures.
3. Create fragments on Pascal-0 then the bar (per Q-1) reaches the prompt's text, which compiles.
4. tiny family: desugaring, compiled programs, traces and `.smv` byte-identical (existing oracles).
5. Mutations: fallback ignored (`⟦x.f ?? T⟧ = initial(x.f)`) and branch chosen at run time (emit the `case` as a
   dynamic choice) must each turn a test red; reverted.
6. Probe crops: choice beside a test, the error with its fix, the bar on the fallback.
7. Gates: `src/model/opsem`, `src/codegen/textual`, typecheck, build.

## 10. Risks

- **Bounds in the metamodel tab** (Q-3): passing the lookup at `TextualTab.tsx:2769` also turns on `ordered` and the
  documentation (`TextualTab.tsx:187`, `:192-199`) for the Syntax form and grammar on that tab (`:3060`). A bounds-only
  read avoids that; either way it is a view-layer change outside the opsem module (rule 20).
- **Hand-drawn metamodels** (Q-2): every single slot defaults to 0..1, so a semantics written over one gets the error
  on each `x.f` until the bound is set or a fallback is written.
- **Exported unions**: node kind `choice` extends `OpsemFragNode['kind']` and `FragDrawKind` (rule 11).
- **Rule numbering in Pascal-0** moves with `If` as a fragment; the Pascal-0 test must compare values and steps, not
  operation names.
- `{ e }` stays unsupported; a chain whose every member is absent ends at its last `T`, which may itself be a slot
  without fallback: that inner slot gets the same error.

## 11. Questions

1. Create fragments writes empty fragments; nothing names `If.else`. Recommended: it keeps doing so (R-OPS-55 as it
   is), and the extension is that any bar operation writing a target on an optional slot writes `x.f` and the card shows
   `i.else ?? ...` under To complete (tolerated `fragment-optional`), completed by Set fallback. Acceptance 3 read as:
   Create fragments, then the bar's test and wirings, then Set fallback, compiles.
2. On a hand-drawn metamodel with default bounds 0..1, the error fires on every single slot target. Recommended: yes,
   the metamodel says 0..1; the message also names the other fix, "or make the slot required (lower bound 1)".
3. Pass the bounds to the metamodel-level Semantics editor (`TextualTab.tsx:2769`) by a bounds-only read, so `ordered`
   and the docs do not change on that tab. Recommended: yes.
4. Extend the exported unions `OpsemFragNode['kind']` and `FragDrawKind` with `choice`. Recommended: yes.
5. Fallback on a mandatory slot a warning, on a list an error, with no bounds nothing (§5). Recommended: as proposed.

```findings
{"id":"P-2026-12-16-2202#F1","hypothesis":"Every fragment target is parsed by one function, fragTarget, which rejects ??","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/opsemParse.ts","blob":"6fc469482e7d0d1406f3387edc87d5336478e86f","lines":"301-320"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemParse.ts","blob":"6fc469482e7d0d1406f3387edc87d5336478e86f"}],"quote":"/** The binder, `x.f`, `final`, `done`, a named exit, or `{ e }`. */"}
{"id":"P-2026-12-16-2202#F2","hypothesis":"Every fragment target is translated by one desugarer function, target(), as initial(x.f) for a slot","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"3f97b17367358e4f69594cc956827e34d5e33f16","lines":"577-597"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemDesugar.ts","blob":"3f97b17367358e4f69594cc956827e34d5e33f16"}],"quote":"return { k: 'call', name: 'initial', arg: { k: 'feature', target: x, name: t.slot.feature, at }, at };"}
{"id":"P-2026-12-16-2202#F3","hypothesis":"case on a single slot is resolved per object at compile time: an absent slot is NULL and the else body is taken","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/opsemCompile.ts","blob":"7313d13c93b04665788ee423d831c5f0df94ad3b","lines":"554-571"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemCompile.ts","blob":"7313d13c93b04665788ee423d831c5f0df94ad3b"},{"path":"frontend/src/model/opsem/__tests__/fixtures/pascal0/pascal0.frag.opsem","blob":"393aec2f07b89f3ec6be31d1643484bff697b4b3"}],"quote":"if (e.otherwise) return this.ev(e.otherwise, env);"}
{"id":"P-2026-12-16-2202#F4","hypothesis":"The EBNF import marks an optional single slot by the absence of lower and a required one by lower 1","outcome":"holds","kind":"measured","rests_on":[{"path":"frontend/src/model/opsem/__tests__/fixtures/pascal0/pascal0.ebnf","blob":"78414411fe6e17cd1eb28ba1e77c6fbc115d9924","lines":"8"}],"depends_on":[{"path":"frontend/src/codegen/textual/metamodel.ts","blob":"e0562269508e10272050c133638bbb9b94d40f05"}],"quote":"If        ::= \"if\" cond=Expr_ \"then\" then=Stmt_ [\"else\" else=Stmt_] ; (* extends Stmt *)"}
{"id":"P-2026-12-16-2202#F5","hypothesis":"The metamodel-level Semantics editor sees the bounds of the metamodel","outcome":"falsified","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/TextualTab.tsx","blob":"975123c94ffb631dfd97bbedc8be6f0eb601cad8","lines":"2769"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/TextualTab.tsx","blob":"975123c94ffb631dfd97bbedc8be6f0eb601cad8"}],"quote":"const metamodel = textInputOf(globals).metamodel;"}
{"id":"P-2026-12-16-2202#F6","hypothesis":"A hand-drawn reference defaults to bounds 0..1","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/logicWrapper/LModelElement.tsx","blob":"a16a9d2b24af8b694cb913031255871106837d79","lines":"2361-2362"}],"depends_on":[{"path":"frontend/src/model/logicWrapper/LModelElement.tsx","blob":"a16a9d2b24af8b694cb913031255871106837d79"}],"quote":"lowerBound: number = 0;"}
{"id":"P-2026-12-16-2202#F7","hypothesis":"The test of a fragment card is drawn as a diamond","outcome":"falsified","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"a2ca24ba484b6dfc9a82ffdaf296850f52fe5e1f","lines":"616-621"}],"depends_on":[{"path":"frontend/src/codegen/textual/ui/OpsemGraphView.tsx","blob":"a2ca24ba484b6dfc9a82ffdaf296850f52fe5e1f"},{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"be7031936253e99a240f6c6197c8a03c196ba442"}],"quote":"<rect x={n.x - n.w / 2} y={n.y - PILL_H / 2} width={n.w} height={PILL_H} rx={PILL_H / 2} />"}
{"id":"P-2026-12-16-2202#F8","hypothesis":"Create fragments writes arcs that could carry the choice","outcome":"falsified","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemPatch.ts","blob":"23dbd7fffc7c86342b488a04b6aa4a4ddcf9ff8a","lines":"548-560"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemPatch.ts","blob":"23dbd7fffc7c86342b488a04b6aa4a4ddcf9ff8a"}],"quote":"for (const f of plan.fragments) steps.push((t, s) => opsemPatchAddFragment(t, s, f.cls, f.binder));"}
{"id":"P-2026-12-16-2202#F9","hypothesis":"Rename reaches a slot target through one place, which a fallback must recurse into","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/model/opsem/opsemRename.ts","blob":"bd502979230f7e021299cd4654a410a4c5a2ad36","lines":"135-139"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemRename.ts","blob":"bd502979230f7e021299cd4654a410a4c5a2ad36"},{"path":"frontend/src/model/opsem/opsemTypes.ts","blob":"7b82044a77db570de9c8c98eb29e3027fdd3c1b0"}],"quote":"if (t.k === 'slot') slot(cls, t.slot.feature, t.slot.span.end);"}
{"id":"P-2026-12-16-2202#F10","hypothesis":"The view model draws list alternatives as labelled edges, «non-empty» and «empty», with no node","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"be7031936253e99a240f6c6197c8a03c196ba442","lines":"230"}],"depends_on":[{"path":"frontend/src/model/opsem/opsemFragments.ts","blob":"af709cc7a0353b33ab3b5f7c8a2a12b24b28f8fb"},{"path":"frontend/src/codegen/textual/ui/opsemFragLayout.ts","blob":"be7031936253e99a240f6c6197c8a03c196ba442"}],"quote":"const alt = e.alt ? `«${e.alt.empty ? 'empty' : 'non-empty'}»` : '';"}
```
