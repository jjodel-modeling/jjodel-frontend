# Prompt for Claude Code: JjSem Fragments view, the band with the EBNF rule

Prompt-ID: P-2026-12-18-1351
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-18 · lane object-layer · aa3b1662b · verifica visiva non applicabile (probe crops jjsem_fragment_band_view.png and _wrapped.png, read by the lane; Alfonso not yet)
Lane: full (single phase: discovery P-2026-12-17-2347, slice B3)
Front: object-layer
Depends: R-OPS-78, P-2026-12-17-2347 (section 9)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-18 13:48 («decidi tu», on the chat's proposal of 11:35, with merge and push when the checks are green). Unattended.
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-fragband`, branch `jjsem-fragment-band`, cut from the trunk commit that adds this prompt. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -2` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-18-1351 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Ports 3000, 3001, 3003 are Alfonso's. Time limit 90 minutes. Commit after each green step, so that a context ceiling loses nothing. Commit subjects at most 72 characters without the `(P-...)` suffix. The Status line is flipped by editing it in the prompt file. In a handoff the headings are bare and exact (`## Decisions taken`, nothing after), `Base:` is a full sha, `handoff.diff` is exactly `git diff --binary <Base>`.

## COSA

Each card of the Fragments view opens with a band: the title it has today (`If i`), `extends Stmt` or `frame` on the right, and under them the EBNF rule of its class. Design: `docs/design/jjsem-fragments-visual/main.html` (README beside it; render it with playwright to see it).

## COME

1. The rule comes from the stored EBNF text when the language is EBNF-primary, cut by the rule's span, otherwise from the printer `concreteGrammarEbnf`. A pure helper with its tests, no second parser. A text that does not parse: the printer's rule, or none; never an error in the band.
2. The `(* extends X *)` comment is dropped, since the mark on the right says it; nothing else of the text changes. Feature names (`cond=`, `stmts+=`) in the accent text colour, the rest in the secondary one, with existing tokens and the mono font.
3. The band wraps at the width of the card, breaking between top-level items; it never widens the card beyond what the graph and the title need, up to a readable minimum you measure. It is read-only, takes no selection and no focus; the text can be copied.
4. A class with no rule shows title and mark alone, no empty line. `extends` names the superclass in the metamodel; a class with several lists them; with none, nothing.
5. The band follows the current grammar when it changes, with no reload.

Files: `OpsemGraphView.tsx`, `.scss`, a helper beside them, tests; `TextualTab.tsx` only to pass what the view does not have. `opsemFragLayout.ts` and `opsemFragments.ts` are held by other lanes: if the size of the card must change there, the smallest change, named in the final message. The nodes and arcs stay those of today.

## Acceptance

Pascal-0: the seven bands equal the rules of `pascal0.ebnf` up to the comment; tiny family and a hand-drawn metamodel with no EBNF; a rule renamed in the EBNF editor reflected. Edit bar, selection, To complete and the read-only mark of the card work as before (their tests green). A probe with crops `docs/discovery/crops/jjsem_fragment_band_*.png` (at most 1600 px wide): the whole view of Pascal-0, one long rule wrapped. `src/codegen/textual` and `src/model/opsem` tests, typecheck, build, `check:docs`, no new dependency. Known reds: 5 of `requiredRepeats`, `dcnToEsm`, `cascade`, `check:docs` Check B; timeouts under load count as green when the file passes alone.

Decision rows from the first free R-OPS number, header `(2026-12-18, provisional, unattended, evidence: measured, verified: <agent|none|probe>, reversible: trunk).`; log entry in `docs/log-inbox/object-layer.md`, Status flip.
