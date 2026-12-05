# Discovery — OL-Core: unconstrained initial values (R-OL-20) and `terminatedWhen` (R-OL-21)

- Prompt-ID: P-2026-12-05-0228
- Prompt file: `docs/prompts/claude_2026-12-05_0228_prompt_olcore_initial_terminated.md`
- Chat: C-2026-12-05-0140
- Tree: worktree `/Users/alfonso/jjodel-w-olinit`, branch `ol-initial-terminated`, HEAD `32adea23f`
- Executor model: claude-opus-5-5
- This report is a set of hypotheses with evidence, not a definitive reference. Whoever uses it downstream rereads the real files.

Scheduling note: R-OL-23 orders ticket #1111 before this work; Alfonso suspended the ordering rules for
tonight (2026-12-05 02:07) and chat C-2026-12-05-0140 scheduled this lane now.

## Goal

Find the exact shapes to change so that (R-OL-20) a state attribute with no initial value flattens without
defect and the back end prints no initial constraint for it, and (R-OL-21) an optional
`OlProgram.terminatedWhen` prints as `DEFINE terminated := <expr>;`, with every existing golden and oracle
byte-identical.

## Files read

- `frontend/src/model/objectLayer/olTypes.ts` (whole, 170 lines)
- `frontend/src/model/objectLayer/olFlatten.ts` lines 40-129 and 440-601 (window; the resolver 130-440 not read)
- `frontend/src/model/objectLayer/olToSmv.ts` lines 1-60 and 195-486 (window)
- `frontend/src/model/objectLayer/olPrint.ts` lines 60-116 (window)
- `frontend/src/model/objectLayer/__tests__/olHalts.test.ts` lines 1-110 (window)
- `frontend/src/model/objectLayer/__tests__/smvOracle.test.ts` lines 1-40 (window)

## Hypotheses under test

1. **The initial value lives on `OlStateVar.initial`, required, read only by `olToSmv.ts`.** Holds (read).
   `olFlatten.ts:53-54`: `/** The resolved initial value. */ readonly initial: JjelExpression;`.
   Search: `command grep -rn '\.initial\b\|no-initial\|haltUnless' --include='*.ts' --include='*.tsx'` over
   `frontend/src`; the only `objectLayer` reader of a state variable's `.initial` is `olToSmv.ts:206`
   `const x = tr(v.initial, where);`. Positive control in the same command: `haltUnless` hits in
   `olPrint.ts:113`, `fromDcnRun.ts:504`. The other `.initial` hits are `net.initial` of compiled nets, a
   different object.
2. **`no-initial` is raised in one place and no test asserts it.** Holds (read). `olFlatten.ts:532-533`:
   `const init = valueOf(w, o.name, f.name)?.expr ?? f.defaultValue;` /
   `if (!init) { defects.push({ code: 'no-initial', ... }); continue; }`. Same search, no other file
   contains `no-initial`.
3. **The back end prints initial values as one `INIT` conjunction, not `init(...)`.** Holds (read).
   `olToSmv.ts:387` `for (const v of p.stateVars) attempt(() => inits.push(initialText(v)));` and
   `olToSmv.ts:434` `lines.push('INIT', \`  ${conj([...inits, \`!${HALTED}\`])};\`);`. So R-OL-20 is
   "no conjunct for that variable", not "no `init(...)`". `VAR` declares the type (`olToSmv.ts:420`), so an
   unconstrained variable ranges over its whole domain in the initial states.
4. **`olPrint.ts` already prints a state attribute without a value.** Holds (read). `olPrint.ts:67`:
   `const init = f.defaultValue ? \` = ${olPrintExpression(f.defaultValue)}\` : '';`, and `objectText`
   (`:93`) prints only the values present. Only `terminatedWhen` needs a line there.
5. **A program-level predicate over object names already has a resolution path to copy.** Holds (read).
   `olFlatten.ts:591-596`, `haltUnless` resolved with
   `{ self: null, vars: new Map(), params: new Map(), operation: null, objectsByName: true }`, and carried only
   when present (`:599` `const a2 = program.haltUnless && program.haltUnless.length > 0 ? { haltUnless } : {};`).
   The back end turns it into text with `boolText(e, ...)` (`olToSmv.ts:309`).
6. **`terminated` can be reserved in the name table without breaking a consumer.** Holds (read).
   `OlSmvName` `fixed` names are a closed union (`olToSmv.ts:56`
   `name: 'sel' | 'ev' | 'eps' | 'idle' | 'halted' | 'any_enabled'`). Search for `OlSmvName`,
   `OlStateVar`, `olFlatten`, `OlFlatProgram` with `command grep -rln` over `frontend/src` and
   `frontend/scripts`: hits only under `src/model/objectLayer/` (positive control: the hit list contains
   `olToSmv.ts`, the defining file). No switch over `fixed` names outside it.

## Shapes to change

- `olTypes.ts` `OlProgram`: add `readonly terminatedWhen?: JjelExpression;` (additive).
- `olFlatten.ts` `OlStateVar.initial` becomes `initial?: JjelExpression` (required to optional, explicitly
  asked by the prompt; NON-NEGOTIABLE 11 allows only additions, the prompt overrides it for this field and
  the only reader is in the same module). `OlFlatProgram` gains `terminatedWhen?: JjelExpression`.
  The `no-initial` branch becomes: no `init` means a state variable without `initial`.
- `olToSmv.ts`: `initialText` called only for variables with `initial`; `terminated` reserved as a `fixed`
  identifier when `terminatedWhen` is present; `terminated := <boolText>;` appended at the end of the
  `DEFINE` block; header comment gains two bullets.
- `olPrint.ts`: `terminated when <expr>` after the `halt unless` lines.

## Risks

- Goldens: every existing program supplies every initial value and no `terminatedWhen`, so the emitted text
  is unchanged by construction; verified by the existing golden and oracle tests (`smvOracle.test.ts`
  hashes each golden).
- An unconstrained variable widens the initial-state set; a front end that forgets a value now gets a
  silently free variable instead of a defect. R-OL-20 accepts this (D3a).
- A user identifier called `terminated` would now collide when `terminatedWhen` is set; the `Namespace`
  reports it as a defect, it is not silent.

## Open questions

1. Should `OlFormula` gain a `{ kind: 'terminated' }` atom, like R-OL-18's `halted`? Recommended: no, not
   in this lane; a property can state the predicate itself, and the simulator reads the `DEFINE`.
2. Where in `DEFINE` does `terminated` go? Recommended: last, after `any_enabled`, the `halt_*` and
   `halting`, so existing lines keep their positions.
3. Is `terminated` reserved even when `terminatedWhen` is absent? Recommended: no, only when present, so a
   program without it keeps its name table identical.
4. Does `terminatedWhen` resolve over object names (like `haltUnless`) or over `self`? Recommended: object
   names, `objectsByName: true`, the `haltUnless` environment.
5. nuXmv evidence as a test that runs nuXmv, or measured in the lane and quoted? Recommended: measured in the
   lane and quoted in the test file, the `olHalts.test.ts` convention; `scripts/oracle/` is outside DOVE.
