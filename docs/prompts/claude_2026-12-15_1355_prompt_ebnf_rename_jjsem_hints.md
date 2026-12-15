# EBNF dialect: JjSem rewrite on feature rename, source map of default names, inlay hints

Prompt-ID: P-2026-12-15-1355
Chat: C-2026-12-14-1317
Front: codegen
Lane: full (single phase in slices; hard stop only on a question or at the context ceiling)
Status: eseguito 2026-12-15 · lane full · 0431153eb 003c4cb02 48da75215 0f6f7cacb 4a7083bf0 0b8311721 b20308d5a · verifica visiva passata (probe 10/10, docs/discovery/crops/ebnf_inlay_hints.png) · log entry in docs/log-inbox/codegen.md
Request: none (chat C-2026-12-14-1317 runs in a cloud session whose claude.ai URL is not known to it)
Authorization: Alfonso, chat C-2026-12-14-1317, 2026-12-15 10:23 («ok alle raccomandazioni in /lane auto»), ratifying R-TXT-121..127, and 13:51 («procedi con /lane auto»).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-ebnf-rename`, branch `ebnf-rename-jjsem`, at `674084bb4` (trunk) plus the commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-15-1355 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`). No subagents. Long commands in the foreground through `node scripts/run-quiet.mjs`. No push, no merge. Time limit 120 minutes. Do not use port 3001; probes use their own port in a temporary worktree, as P-2026-12-14-1655 did. Commit with `git add <files>`, never `git add .`. If the context ceiling comes close, commit what is green, write the handoff with the six standard headings and stop with `Outcome: hard-stop`.

## COSA

Implement, one slice per commit (code and tests together), the ratified rows R-TXT-126 and R-TXT-127 of `docs/decisions.md`, plus two follow-ups left by P-2026-12-15-1235 (see its log entry in `docs/log-inbox/codegen.md`):

1. **Source map of default names (R-TXT-126, first half).** A feature named by default (R-TXT-123) is a source-map occurrence `via: 'default'` at its non-terminal, so renaming the rule is rename evidence for both the class and the feature (`ebnfAnchors.ts`, `ebnfInverse.ts`). Test: `Decl` → `Declaration` in a text with `{Decl}` gives two identity-preserving renames, `Decl` → `Declaration` and `decls` → `declarations`, with M1 values kept.
2. **JjSem rewrite on rename (R-TXT-126, second half).** When the Apply renames a feature (defaulted or explicit), it rewrites the references to it in the language's JjSem text through the opsem parser's spans (`frontend/src/model/opsem/`), in the same undo step, and the Apply preview lists the rewritten fragments. Only references that resolve to the renamed feature are touched (a same-named feature of another class is not). Tests on tiny2/tiny3: rename `cond` and a defaulted feature, check the JjSem text, the undo, and that the opsem tests still pass on the rewritten text.
3. **Inlay hints (R-TXT-127).** One `registerInlayHintsProvider` on `EBNF_LANGUAGE_ID` beside the Monarch tokenizer (`ui/textualMonaco.ts`), fed by a pure function of the text, showing `decls=` before `Decl` (and `decls+=` style as the row says), on by default in the EBNF language only; the Apply preview marks a derived rename `(derived)`. Test the pure function; a probe crop of the EBNF editor of tiny2 with the hints (`docs/discovery/crops/ebnf_inlay_hints.png`).
4. **Follow-up: the informational diff.** `ui/openTextualTab.tsx:478` compares the input with the short print, so an old text with every binding written out now shows a difference. Compare modulo dropped bindings (the same normalisation the acceptance used: bindings stripped), so only real differences show. Test with an explicit tiny2 text.
5. **Follow-up: seeds.** Add to the seed corpus a handful of texts whose feature names equal their defaults (lists, singles, `X {X}`, all-caps rule, `_` rule), so the short print is exercised there; the round trip must hold.

Not in this lane: the plural of `implies` (parked for Alfonso: it would amend the ratified irregulars of R-TXT-125).

## Acceptance

Round trip on the whole corpus as P-2026-12-15-1235 measured it (metamodel unchanged on every text); `requiredParts`, `ebnfDelta`, `ebnfDiagnostics`, record recognition and opsem tests green; the 5 known `requiredRepeats.test.ts` failures unchanged in value.

## COME

Tests first for each slice. Gates after each slice: typecheck, `src/codegen/textual` and `src/model/opsem` tests (rerun timeouts with `--maxWorkers=3`); build at the end. Then the log inbox entry (`docs/log-inbox/codegen.md`), the Status flip with the code shas. Files outside `frontend/src/codegen/textual/` and `frontend/src/model/opsem/` only if a slice needs them, and say so.

## RIFERIMENTI

R-TXT-72..96 (identity-preserving Apply), R-TXT-115, R-TXT-122..127; P-2026-12-15-1235 (default names) and its merge P-2026-12-15-1345; discovery P-2026-12-14-1850 §3.5-3.6 on branch `ebnf-default-names`.
