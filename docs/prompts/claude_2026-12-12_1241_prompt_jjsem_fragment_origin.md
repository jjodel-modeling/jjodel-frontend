# Prompt for Claude Code: JjSem fragment form, slice S5b, the Model view reads the origin map

Prompt-ID: P-2026-12-12-1241
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1205 (slice S5, named exits, merged)
Request: Alfonso, 2026-12-12 11:54 (his words kept locally by lane-run)

## COSA

A small slice that closes two open items of S4 and S5 in the Model view of a semantics written in fragments (`OpsemGraphView.tsx`, the view built on `opsemGraph`):

1. **Rule span and guard on the edges.** `opsemGraph` looks a rule up among the `rule` declarations of the parsed spec; a fragment text has none, so its edges carry no `span`, no `guardSpan` and no `guard`: the tooltip shows the instantiated residue only, hovering an edge highlights nothing in the editor, and the cursor in the editor highlights no edge. Pass the desugarer's origin map (`OpsemDesugarResult.origin`, slice S3) to `opsemGraph`: an edge whose rule comes from a fragment item gets the span of that item, the guard as written and its span.
2. **Generated exit attributes are not dashed edges.** Since S5 a named exit `E` is a generated attribute `E(K s)`. Like the generated `initial` (hidden in S4), it is wiring, not a link of the model: the Model view does not draw it. Use the `exits` field S5 added to the desugar result. Measure first whether `result.statics` holds the exit attributes on `tiny3` with `loop3.tiny`, and say what you found.

## DOVE

- `frontend/src/model/opsem/opsemGraph.ts`
- `frontend/src/model/opsem/__tests__/opsemGraph.test.ts`
- `frontend/src/codegen/textual/ui/OpsemGraphView.tsx` (the call of `opsemGraph`, and the focus rule if point 1 needs it)

Three files. `opsemCompile.ts` only if the smallest way to reach the origin from the view is an optional field on the compile result; say so. More than two files beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, `opsemGraph.ts` whole, the types `OpsemFragOrigin`, `OpsemDesugarOrigin`, `OpsemDesugarResult` in `opsemDesugar.ts`, the part of `OpsemGraphView.tsx` that builds the Model view (`built`, `tipOf`, `focusRule`, `enter`).

- **Signature.** Additive only: an optional last parameter of `opsemGraph` (or an optional field of the compile result) carrying `origin` and `exits`. Every caller that passes nothing gets today's graph. No exported type changes shape; new fields are optional.
- **What an edge gets**, for a rule that the origin map sends to item `i` of the fragment of class `C` (read the item from the fragment declaration of the parsed spec):
  - `span`: the span of the item. The two rules of a `test` item share it.
  - a step with a guard `[g]`: `guard` is the text of `g` as written, `guardSpan` its span.
  - a branch of a `test e { true -> ... ; false -> ... }`: `guard` is the text of `e` for the `true` branch and `!(` + the text of `e` + `)` for the `false` branch; `guardSpan` is the span of `e`. If the parser keeps a span per branch, use the branch span as `span` instead of the item span, and say so.
  - a step without guard: no `guard`, as a hand-written rule without one.
  - a hand-written rule in a mixed text keeps today's lookup.
- **The view.** The tooltip format does not change (`rule <n> on <label>: <guard>` and the writes on a second line). Hovering an edge of a fragment text highlights its item in the editor through the existing `onHoverSpan`. With the cursor inside a fragment item, the edges of that item are focused: both edges of a `test` item when they share the span. Do not add or rename CSS classes.
- **Exits.** A link whose attribute is in `exits` is not produced by `opsemGraph` when the spec has fragments, in the same place where `initial` is skipped. A hand-written attribute of a rule text is never hidden.

Tests, in `opsemGraph.test.ts`:

- On `tiny2.frag.opsem` with `gcd2.tiny`: every edge has a `span` that lies inside the fragment of the class of its object; the two edges of the `While` test have `guard` equal to the test text and to its negation; the `Assign` edges have no `guard`; rule numbers, `from`, `to`, `residue` and `writes` are the ones of today (compare with the graph of `tiny2.opsem`, where only `span`, `guard` and `guardSpan` may differ).
- On `tiny2.opsem`: the graph is deeply equal to the one produced before this slice (no origin passed, and with an empty origin passed).
- On `tiny3.frag.opsem` with `loop3.tiny`: no link has the attribute `break` or `continue`; the solid edge of the `break` instance goes to the position after the loop and the one of the `continue` instance to the `While`.
- A mixed text (one class hand-written, the others in fragments, as in the S3 tests): the hand-written rule keeps its own span and guard.

Three mutations, each applied, seen red on a named test, and reverted: ignore the origin; give the `false` branch the guard of the `true` branch; do not skip the exit attributes. Report the test that caught each.

Probe in the app, after the code is committed (so a context ceiling loses nothing), one width only, by DOM measures (see in the log how P-2026-12-12-1110 probed the same view): a project with the tiny2 metamodel whose semantics text is `tiny2.frag.opsem`, model gcd2, Model view. Expected: 7 positions; each solid edge has a `<title>` that starts with `rule ` and, for the two edges leaving the `while`, holds the test text as written. No crops. If the probe cannot be set up in two attempts, note it and go on: the unit tests are the acceptance of this slice.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. No decision rows unless you take a decision that R-OPS-21..36 and this prompt do not cover; then one provisional row with the next free R-OPS number (check with grep), header `(2026-12-12, provisional, unattended, evidence: measured, verified: agent, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`).

Commits, one per step, `git add` of the specific files only, never `git add .`: the graph change with its tests; the view; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short: the previous slice hit the context ceiling while writing it. Write the log entry and flip the Status before the mutations report if the context is past half.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1241 . session <id>]`. Then: what `result.statics` held for the exits, the signature chosen, the tooltip texts of the gcd2 edges on the fragment text, test counts (before, after), the three mutations with the test that caught each, the probe table (expected, found) or why it was skipped, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 3.1, 5, 9.2
- `docs/decisions.md` rows R-OPS-19 to R-OPS-36 (R-OPS-19 and R-OPS-21: the residue and the source guard of a Model view edge)
- `docs/prompts/claude_2026-12-12_1110_prompt_jjsem_fragment_draw.md` (slice S4) and `claude_2026-12-12_1205_prompt_jjsem_fragment_exits.md` (slice S5)
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/` and `tiny3/`
- Next slice, not in this lane: S6 owner equations
