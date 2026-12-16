# EBNF dialect: register R-TXT-120..126 and close the silent drop of unbound non-terminals

Prompt-ID: P-2026-12-15-1025
Chat: C-2026-12-14-1317
Front: codegen
Lane: full (single phase; hard stop only on a question)
Status: eseguito 2026-12-15 · lane full · 3bc72215d · verifica visiva non applicabile · log entry in docs/log-inbox/codegen.md
Renumbered at merge by P-2026-12-15-1122: the rows this prompt calls R-TXT-120..126 are R-TXT-121..127 on the trunk (each moved by one; R-TXT-120 there is the record search of P-2026-12-14-1858).
Request: none (chat C-2026-12-14-1317 runs in a cloud session whose claude.ai URL is not known to it)
Authorization: Alfonso, chat C-2026-12-14-1317, 2026-12-15 10:23 («ok alle raccomandazioni in /lane auto»), ratifying the recommendations of the discovery P-2026-12-14-1850 on its seven open questions.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-ebnf-drop`, branch `ebnf-silent-drop`, at `154422bbf` (trunk, pushed) plus the commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as stated here. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-15-1025 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. Unattended lane (`/lane auto`). No subagents. Long commands in the foreground through `node scripts/run-quiet.mjs`. No push, no merge. Time limit 75 minutes. Do not use port 3001. Commit with `git add <files>`, never `git add .`. If the context ceiling comes close, write the handoff with the six standard headings and stop.

## Ratified answers (Alfonso, 2026-12-15 10:23)

Read `docs/discovery/discovery_2026-12-14_ebnf_default_feature_names.md` on branch `ebnf-default-names` (`git show ebnf-default-names:docs/discovery/discovery_2026-12-14_ebnf_default_feature_names.md`), §8 and §10. The seven questions are closed with the report's recommendations:

1. The group form `f={X}` (and `f=[… X …]`, `f=(X {"s" X})`) is accepted on input only; the printer keeps `{f+=X}` until default names and shorter printing land, then prints the shortest form.
2. The silent drop of a bare non-terminal is closed now, in this lane, ahead of everything else.
3. Default name of an all-caps rule: lowercase the leading run of capitals (`NODE` → `node`, `RTL` → `rtl`, `HTTPRequest` → `httpRequest`).
4. Irregular plurals use the programmer's forms: `indexes`, `persons`. Plurals come from an in-house, versioned, frozen table, not from `pluralize`.
5. The shorter print (C) applies to every metamodel, Ecore imports included: it changes the printed form only, stored texts are not rewritten.
6. When the Apply renames a feature, it rewrites the JjSem references and lists the rewritten fragments in the preview, in the same undo step.
7. `X {X}` with two bare occurrences reads as one feature `[1..*]`, like `f+=X {f+=X}`.

## COSA

1. **Register the rows.** Add R-TXT-120..126 to `docs/decisions.md` as ratified by Alfonso 2026-12-15 10:23, from the drafts of §8 with the answers above folded in (answer 7 goes into R-TXT-122). Follow the header shape of R-TXT-119 exactly, with no parenthesis nested inside the header parenthesis (the register parser `parseRows` of `scripts/gates/docs-digest.ts` rejects it; this broke lane-run on 2026-12-14). Check with `parseRows` that the register parses after the edit.
2. **Close the silent drop (R-TXT-121).** In the EBNF import (`frontend/src/codegen/textual/ebnfInverse.ts`, around the lines the discovery cites, 517-522 and 578), a bare non-terminal in an object rule's sequence, and a group binding that cannot be read as R-TXT-120 says, become blocking errors located at the occurrence, with a message that names the fix (`write f+=X or f=X`). The Apply must refuse a text that carries one, so no feature is deleted through it. Alternative-only rules (`Feature_ ::= Field | Method`) keep their meaning: an unbound call there is a subtype, not an error. Tokens are not affected. The R-TXT-122 defaults are not implemented here: until they land, the bare form is an error.
3. **Search the corpus.** Before changing behaviour, run the new check over every stored EBNF text the repo has (fixtures, examples, the corpus of 198 texts the discovery mentions) and list every text that becomes an error. If any shipped example or fixture becomes an error, stop with `Outcome: question` and the list, with a `Recommended:` line, instead of editing those texts.

## COME

Tests first for the new errors (bare non-terminal in a sequence, `{X}` bare, unreadable group binding, alternative-only rule still fine, Apply refused). Gates: typecheck, the textual tests (`src/codegen/textual`), the opsem tests, build; the 5 known failures of `requiredRepeats.test.ts` are pre-existing. One commit for the rows, one for the code and its tests. Then the log inbox entry (`docs/log-inbox/codegen.md` or the inbox the front uses), the Status flip.

## RIFERIMENTI

Discovery P-2026-12-14-1850 (§3.2, §8, §9, §10); R-TXT-72..96, R-TXT-94 (loss dialog), R-TXT-116, R-TXT-119.
