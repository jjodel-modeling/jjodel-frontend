# EBNF to metamodel, lane c2: the inverse, from the parsed EBNF to a metamodel and its syntax record

Prompt-ID: P-2026-12-04-0925
Chat: C-2026-12-04-0035
Status: eseguito 2026-12-04 · lane full · 5dc48ec4e · Outcome question answered by R-TXT-69, completed by P-2026-12-04-1125
Lane: full (one new module and its tests in codegen/textual; no critical zone, no UI)
Depends: P-2026-12-04-0147 (parser merged, 70aa49703), P-2026-12-04-0916 (extends comments merged, c0d5f0cbe)
Request: https://claude.ai/code/session_01DQt9R6bNgxESrt5CABFbLY (Alfonso, 2026-12-04 09:00: «ok alle raccomandazioni»)
Front: codegen

Worktree: `/Users/alfonso/jjodel-w-ebnfinv`, branch `ebnf-inverse`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: otherwise stop with `Outcome: blocked`. Every reply opens with `[P-2026-12-04-0925 · session <id>]` and ends with an `Outcome:` line (P16). No push. No subagents, no background tasks. Commit as soon as the gates are green, and commit in steps (discovery, then each slice of COSA) so that a context stop loses little. Run `uptime` before every test run and note the load; above 40, wait and retry rather than run.

## Context

Read first: spec `docs/spec/claude_spec_2026-12-04_ebnf_to_metamodel_import.md` (all; §3 acceptance, §4 losses L1..L14, §5 P1..P3, §6), rows R-TXT-60 to R-TXT-68 of `docs/decisions.md`, `docs/discovery/discovery_2026-12-04_ebnf_import.md` (Q2 missing shapes, Q3 styles, Q4 losses and the L3 probe, Q5 round trip), and the log entries of lanes a, c1 and a2 in `docs/log-inbox/codegen.md`. Input: the AST and attachments of `frontend/src/codegen/textual/ebnfParse.ts`. The forward direction: `deriveBaseGrammar`, `deriveConcreteGrammar`, `concreteGrammarEbnfSpans`, `style.ts` (catalog), `annotations.ts` (`SyntaxAnnotations`).

Two gaps left by lane a2, to handle here: an operator class whose rule the expression rule replaces carries no `extends` comment (recover its supertypes from the expression's choice); an abstract class with a printed choice rule does not name its own supertypes (recover them from the nesting of choices, as the discovery probe did: the smallest other choice whose alternatives strictly contain its own).

## COSA

1. New module `frontend/src/codegen/textual/ebnfInverse.ts`, pure, no UI: `inverseEbnf(text) -> { metamodel, record, issues }`. `metamodel` is the textual front's own `TextMetamodel` shape (classes with abstract flag and supertypes, attributes and references with type, many, bounds, containment, enumerations); `record` is a `SyntaxAnnotations` keyed by element names (resolution to ids is lane d's job); `issues` are located, never throws.
2. Mapping per spec §6.3 and every shape the discovery lists as missing from it. Hierarchy from the P3 comments, then §6.4 only for what they leave open. Types and bounds from the P1 and P2 comments. Style by minimum description over the catalog (R-TXT-66), ties by catalog order. Refusals per A3, R-TXT-64, R-TXT-65.
3. Tests `frontend/src/codegen/textual/__tests__/ebnfInverse.test.ts`:
   - **A1** on every metamodel fixture of `codegen/textual/__tests__/` (the 20 with inheritance of the discovery and the others), with and without their records: `spaces(ebnf(forward(inverse(g)))) === spaces(g)`.
   - **A2** with a normalizer that applies exactly the declared losses (fold primitive subtypes, drop `ordered`, docs, unprinted style parameters, treat record-level and element-level equivalents as equal): `normalize(inverse(forward(M, R))) === normalize(M, R)`.
   - A seeded generator of metamodels (copy the mulberry32 pattern of `codegen/target/js/__tests__/printer.differential.test.ts`, no new dependency), at least 200 seeds for A1 and A2, with the failing seed printed on failure.
   - One negative test per refusal.
   A fixture or seed that fails only because of a declared loss is listed in the test with the loss's number, never silently skipped.

## COME

Short discovery report first in `docs/discovery/discovery_2026-12-04_ebnf_inverse.md` (the IR, the order of the slices, how A2's normalizer maps to L1..L14), then implement without stopping. New files only; an existing product file in `codegen/textual/` may change only to export a helper already there. Gates: typecheck, `typecheck:scripts`, build, vitest of `codegen/textual/` (rerun a timeout alone before calling it a regression), `check:scripts`, `check:addonly`, `check:docs`. Report in the log entry: A1 and A2 counts on fixtures and seeds, and every listed loss case.

## Closure

Log entry in `docs/log-inbox/codegen.md`. No decision row unless the spec is found wrong, in which case stop as below. `Outcome: done`.

## HARD STOP

`Outcome: question` with `Recommended:` if A1 cannot hold on a fixture for a reason that is not a declared loss, if the spec's mapping is wrong, or if a product file outside `frontend/src/codegen/textual/` would change.

## NON FARE

No UI, no JjScript emission, no change to the forward printer or the parser's language, to `package.json`, the vitest configuration, `lane-run.mjs` or the merge gate. No long dash anywhere except where the log format requires it.
