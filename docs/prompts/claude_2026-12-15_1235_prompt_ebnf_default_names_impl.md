# EBNF dialect: group binding on input, default feature names, shorter print, plural table

Prompt-ID: P-2026-12-15-1235
Chat: C-2026-12-14-1317
Front: codegen
Lane: full (single phase in slices; hard stop only on a question or at the context ceiling)
Status: eseguito 2026-12-15 · lane full · 939c1cdee c06ab5336 12afcc9a4 59376a5a3 · verifica visiva non applicabile · log entry in docs/log-inbox/codegen.md
Request: none (chat C-2026-12-14-1317 runs in a cloud session whose claude.ai URL is not known to it)
Authorization: Alfonso, chat C-2026-12-14-1317, 2026-12-15 10:23 («ok alle raccomandazioni in /lane auto»), which ratified R-TXT-121..127 (numbers as renumbered at the merge P-2026-12-15-1122).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-ebnf-names`, branch `ebnf-default-names-impl`, at `b2e8d01f9` (trunk, pushed) plus the commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-15-1235 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`). No subagents. Long commands in the foreground through `node scripts/run-quiet.mjs`. No push, no merge. Time limit 120 minutes. Do not use port 3001. Commit with `git add <files>`, never `git add .`. If the context ceiling comes close, commit what is green, write the handoff with the six standard headings and stop with `Outcome: hard-stop` (the chat resumes it fresh).

## COSA

Implement, in this order, one slice per commit (code and its tests together), the ratified rows of `docs/decisions.md`:

1. **R-TXT-121, group binding on input.** `f={X}`, `f=[… X …]`, `f=(X {"s" X})` are read as `{f+=X}`, `[… f=X …]`, `f+=X {"s" f+=X}`, legal only when the group holds exactly one non-terminal (any number of literals). Any other group binding stays the blocking `group-binding` error added by `3bc72215d`. The printer is unchanged in this slice.
2. **R-TXT-125, plural table.** A pure, frozen, versioned function in its own module (no dependency), as the row says: last camelCase hump, an already-plural guard, the fixed irregulars (`index` → `indexes`, `person` → `persons`, `child` → `children`, `datum` → `data`, `vertex` → `vertices`, `matrix` → `matrices`), `o` → `os` by default. A table test covers every stem the discovery P-2026-12-14-1850 listed as wrong or debatable (§4 of its report, on branch `ebnf-default-names`), plus `stmts`, `decls`, `NODE`, `canvas`.
3. **R-TXT-123, default names.** A bare non-terminal in an object rule's sequence binds a feature named lowerCamel of the rule (leading run of capitals lowercased: `NODE` → `node`, `HTTPRequest` → `httpRequest`), trailing `_` dropped, plural (slice 2) inside `{}`, a list, or `X {X}` (which reads as one feature `[1..*]`, like `f+=X {f+=X}`); singular otherwise, `[X]` gives `[0..1]`. Tokens and `REF` never default. Two occurrences of one default in one rule (outside the `X {X}` shape) are a blocking error naming both. This replaces the `unbound-rule` error of R-TXT-122 for the cases the default covers; keep `unbound-rule` for any case it does not.
4. **R-TXT-124, shorter print.** The printer omits `f=`/`f+=` exactly where the read of slice 3 gives back `f`, and keeps it on collisions and operator operands. For every metamodel, Ecore imports included. Stored texts are not rewritten, and old explicit texts keep their record (as R-TXT-119 M3 says): both forms must be read and recognised.

Not in this lane: R-TXT-126 (JjSem rewrite on rename) and R-TXT-127 (inlay hints); a later lane does them.

## Acceptance

- Round trip: EBNF1 → MM → EBNF2 → MM2 gives MM2 equal to MM on every text of the corpus the lane P-2026-12-15-1025 used (the 5 opsem `.ebnf` fixtures, the `ebnfFixtures` under each record and style in old and new print, the 200 seeds in both prints); report counts. Any text whose metamodel changes is a stop with `Outcome: question`.
- The print of the corpus changes only by dropped bindings: report how many bindings were dropped and that no other token changed (diff with bindings stripped is empty).
- `requiredParts`, `ebnfDelta`, `ebnfDiagnostics`, record recognition (R-TXT-119) tests green; the 5 known `requiredRepeats.test.ts` failures unchanged in value.

## DOVE

`frontend/src/codegen/textual/`: `ebnfParse.ts`, `ebnfInverse.ts`, `concreteGrammar.ts` (printer, around the `X {X}` print of R-TXT-119), `syntaxRecord.ts`, a new module for the plural table (grep the name first), and their tests under `__tests__/`. Read the discovery report §3 for the code paths. Nothing outside `src/codegen/textual` without asking.

## COME

Tests first for each slice. Gates after each slice: typecheck, `src/codegen/textual` tests (rerun timeouts with `--maxWorkers=3`), opsem tests; build at the end. Then the log inbox entry (`docs/log-inbox/codegen.md`), the Status flip with the code shas.

## RIFERIMENTI

R-TXT-119..127; discovery P-2026-12-14-1850 (branch `ebnf-default-names`, `docs/discovery/discovery_2026-12-14_ebnf_default_feature_names.md`); P-2026-12-15-1025 and its merge P-2026-12-15-1122.
