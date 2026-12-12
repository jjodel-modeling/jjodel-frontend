# Prompt for Claude Code: JjSem fragment form, slice S7, Monaco

Prompt-ID: P-2026-12-12-1410
Chat: C-2026-12-12-1200
Status: da eseguire
Lane: full (single phase, the discovery is done and merged)
Front: object-layer
Depends: P-2026-12-12-1328 (slice S6b, merged)
Request: Alfonso, 2026-12-12 11:54 (his words kept locally by lane-run)

## COSA

Seventh slice of the fragment form of JjSem (report `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md`, section 9.2 row `opsemMonaco.ts`, section 9.3 row S7). The editor of the Semantics mode knows the form:

1. **Tokens.** The keywords of the fragment form (`fragment`, `raises`, `test`, `initial`, `final`) are coloured as the other keywords. `{` and `}` are brackets: delimiters for the Monarch, a bracket pair and an auto-closing pair in the language configuration. `/` is an operator (the effect separator of R-OPS-36).
2. **Markers on fragment items.** A diagnostic that carries a `span` (the errors and warnings of the fragment form do, since slice S1) gives a problem whose range is that span, from its first to its last character, over several lines when the span has several. A diagnostic without a span keeps today's range (the identifier at its position, or the name its message quotes). A warning (`exit-escape`) is an amber marker, an error a red one, as today.

Out of this slice: completion, hover, code actions, the views. The program-level error `exit-uncaught` comes from the compile on a model, not from the lint: it is not a marker and stays where compile errors are shown today.

## DOVE

- `frontend/src/codegen/textual/ui/opsemMonaco.ts`
- `frontend/src/codegen/textual/__tests__/semanticsLint.test.ts`
- `frontend/src/model/opsem/opsemTypes.ts` only if the keyword list of the fragment form (kept apart from `OPSEM_KEYWORDS` until this slice, see the comment there) has to be exported or joined; the parser must keep reserving exactly the words it reserves today

Three files. More than two beyond this list: stop and ask. Critical zone: none. Check every path on the tree before using it.

## COME

Read first: `CLAUDE.md`, the last entries of `docs/claude-code-log.md`, `opsemMonaco.ts` whole, `semanticsLint.test.ts` whole, the keyword constants at the end of `opsemTypes.ts`, `OpsemDiagnostic` and `OpsemSpan` (0-based offsets, end exclusive), and where `TextualTab.tsx` calls `opsemProblems` and `opsemMarkers` (read only: do not change it).

- `OpsemProblem` keeps its fields (1-based lines and columns, end exclusive); a span becomes a range by counting lines in the text, with CRLF line ends handled as the existing code handles them. An empty or inverted span falls back to today's range.
- Do not rename exported names. If the Monarch has to be reachable from a test, export it under a new name; nothing else changes shape.
- `true` and `false` stay constants: in a `test` item they are the branch labels and read well as constants.
- A word that is a keyword only in the fragment form (`test`, `raises`) is coloured as a keyword everywhere; say in the report whether a hand-written text can still use it as an identifier (what the parser reserves is not changed here).

Tests, in `semanticsLint.test.ts`:

- `opsemProblems` on `tiny3.frag.opsem` (fixtures of `frontend/src/model/opsem/__tests__/fixtures/tiny3/`, metamodel from `tiny3.ebnf` as the opsem tests build it): the warnings `exit-escape`, each with the range of its `raises` head, and no error.
- A fragment text with an error on an item (a guard on a structural arc, as in the parser tests): the range is the item, not one identifier.
- An error whose span covers several lines (an unsupported or wrong `test` item written on four lines): `endLine` greater than `startLine`, the columns right at both ends.
- A text with CRLF line ends gives the same lines and columns as the same text with LF line ends.
- A text without fragments: every existing test of this file passes untouched.
- The Monarch as data: the five words are among its keywords; the delimiter rule matches `{` and `}`; the operator rule matches `/`; the language configuration lists the `{ }` pair. If Monaco's tokenizer can run under vitest in this repo (check how other tests of `codegen/textual` do, do not add a dependency), tokenize the line `fragment While w { w -> final / a.[x] := 1 }` and assert the token types; if it cannot, say so and rely on the probe.

Three mutations, each applied, seen red on a named test, and reverted: ignore the span of a diagnostic; compute the end column inclusive instead of exclusive; drop `final` from the keywords. Report the test that caught each.

Probe in the app, after the code is committed, by DOM measures, one width (see in the log how P-2026-12-12-1110 and P-2026-12-12-1241 opened the Semantics of the tiny2 project): with the text `tiny2.frag.opsem` in the Semantics editor, the token of `fragment` has the same colour class as the token of `control`, and a different one from the binder `w`; `{` has the class of `(`; the problems list shows no error. Then with one line broken on purpose (a guard on `final(w.body) -> w`), one error marker decoration exists and it starts on that line. No crops. If the probe cannot be set up in two attempts, note it and go on: the unit tests are the acceptance of this slice, and you say that the colours were not measured.

Gates: typecheck; `npx vitest run src/model/opsem src/codegen/textual/ui src/codegen/textual/__tests__/semanticsLint.test.ts`. Not the whole suite, not `ebnfDelta`.

Docs: log entry through the inbox of the log-entry skill. No decision rows unless you take a decision that the rows R-OPS-21 onward and this prompt do not cover; then one provisional row with the next free R-OPS number (check with grep), header `(2026-12-12, provisional, unattended, evidence: measured, verified: agent, reversible: trunk).` (`verified:` accepts only `agent`, `none`, `probe`). Do not amend ratified rows (R-OPS-30, R-OPS-36).

Commits, one per step, `git add` of the specific files only, never `git add .`: the ranges with their tests; the tokens with their tests; the log entry. Then flip the Status line of this prompt to `eseguito` by editing the line directly and committing that one file (the chat authorises it here). Keep the closing report short. If the context is past half when the code is committed, write the log entry and the Status flip before the probe.

If the context ceiling approaches, write the handoff with the exact headings the harness expects (`## Evidence`, `## Decisions taken`, no suffix on a heading) and stop.

## Report

Open with `[P-2026-12-12-1410 . session <id>]`. Then: the range rule in two lines, whether the tokenizer ran under vitest, the probe table (expected, found) or why it was skipped, test counts (before, after), the three mutations with the test that caught each, files outside the list and why, the commit shas. Questions with a `Recommended:` each.

## RIFERIMENTI

- `docs/discovery/discovery_2026-12-12_jjsem_fragment_form.md` sections 2.2, 9.2, 9.3
- `docs/decisions.md` rows R-OPS-30, R-OPS-36
- `frontend/src/model/opsem/__tests__/fixtures/tiny2/` and `tiny3/`
- Next slice, not in this lane: S8a, text patches
