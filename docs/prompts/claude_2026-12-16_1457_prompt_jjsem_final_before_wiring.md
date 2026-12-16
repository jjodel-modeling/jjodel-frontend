# Prompt for Claude Code: JjSem, `-> final` is accepted before any slot is wired

Prompt-ID: P-2026-12-16-1457
Chat: C-2026-12-16-1112
Status: eseguito 2026-12-16 · lane object-layer · f94068530
Lane: full (short: one cause known and measured, discovery folded in, no hard stop before the code)
Front: object-layer
Depends: P-2026-12-16-1437 (an arc into a list slot not wired yet, R-OPS-63; this branch is cut from its tip)
Request: Alfonso, chat C-2026-12-16-1112, 2026-12-16 14:54 («si», to the chat's proposal: the card stays editable and without an error while no slot is wired, the semantics still does not compile; unattended, merge and push when the checks are green).
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-jjsemfinal`, branch `jjsem-final-first`, cut from `42f06fdd5` (the tip of `jjsem-unwired-list`, on its way to the trunk); this prompt is the branch's first commit after it. `frontend/node_modules` is a symlink to the main checkout (P14); leave it alone. Model and tier as pinned (RC-16). Before anything else check `pwd`, the branch, `git log -1` and a clean `git status`. Otherwise stop with `Outcome: blocked`.

## Lane discipline

Every reply opens with `[P-2026-12-16-1457 · session <id>]`; every final message ends with `Outcome: done | hard-stop | question | blocked`; one `Recommended:` line per question. No subagents, no background tasks, no push, no merge. Long commands in the foreground through `node scripts/run-quiet.mjs`. Stage with `git add <files>`, never `git add .`. Port 3001 is Alfonso's. Time limit 45 minutes. Commit the code as soon as the gates are green, before the probe. Commit subjects: at most 72 characters without the `(P-...)` suffix. Grep and read windows of the long files. In a handoff the headings are exact (`## Decisions taken`, nothing after it).

Lane P-2026-12-16-1444 owns `Navbar.tsx`, `keyboardShortcuts.ts` and `OpsemGraphView.tsx`: do not touch them. It takes R-OPS-64; this lane takes R-OPS-65.

## COSA

Right after Create fragments, a step to the end of the construct must be accepted: `a -> final` on `Assign`, as the first edit, leaves the card editable with nothing left to complete. Today the card turns read-only with «no attribute 'final'» until some slot of another card is wired. The arc is right; what is missing is elsewhere, and is reported there already.

## Evidence (measured by the chat on `42f06fdd5` with `opsemFragmentsGated` and `opsemFragCardMode`, tiny3 after Create fragments)

- `a -> final` alone: `Assign` is `{ kind: 'error', error: "no attribute 'final'" }`.
- The same with `final(w.body) -> w` on `While`: `Assign` is `{ kind: 'editable' }`.
- Cause, read: the desugarer writes the attribute `final` only when some wiring gives it an arm (`finalAt`, `finalBlockAt`, near `opsemDesugar.ts:692`), and `opsemCheck.ts`, case `'call'`, reports `unknown-name` on a call to an attribute that nobody declares.

## COME

- The generated name `final` is known as soon as the text has a fragment. That it has no equation yet is said by `fragment-unwired` and `owner-unwired`, on the slots where the equation is missing. Choose the smallest place for it, in the checker or in the desugarer, and say why. Do not write a false equation to silence the check.
- Prove that the gap never goes silent: with no `final` equation, at least one `fragment-unwired` or `owner-unwired` is there, for any metamodel with a position that can be reached. If a case escapes, keep `unknown-name` for that case.
- A semantics written wholly in rules, where `final` is not declared, keeps `unknown-name`.
- Look for the same trap on the other first edits: `b -> break` on `Break` and `c -> continue` on `Continue` through Raise, a test with a branch to `final`, `final(i.then) -> final` on `If`. Fix those with the same cause; report the others.

## DOVE

`frontend/src/model/opsem/opsemCheck.ts` or `opsemDesugar.ts` (or `opsemCompile.ts` if the same check is repeated there), their tests, `frontend/src/codegen/textual/ui/__tests__/opsemFragLayout.test.ts`, `docs/decisions.md`, the log inbox, this prompt's Status. Anything else: `Outcome: question`. No critical-zone file.

## Acceptance

1. After Create fragments on tiny3 with `Stmt`, each of the single operations the edit bar offers on each card, applied alone to the fresh text, leaves no card in mode `error` or `unsupported`. Enumerate them in a test, do not pick them; list the exceptions with their reason, if any is right.
2. Such a text does not compile, and the diagnostics say which slots are missing.
3. Every `.opsem` fixture: same diagnostics, same program.
4. Completing tiny3 in three different orders of the cards (as listed, reversed, leaves first) never passes through a read-only card and ends in the same program.
5. One mutation, red then reverted.

Gates: typecheck, the tests under `src/model/opsem` and `src/codegen/textual` (known reds: 5 of `requiredRepeats`; `cascade`, `ebnfDelta` and `lowerBound` time out under load, rerun them alone), build. Probe on a port of your own: `a -> final` as the first edit; crop `docs/discovery/crops/jjsem_final_first_assign.png`.

Register R-OPS-65. The header holds exactly `(2026-12-16, provisional, unattended, evidence: <measured|read|inferred>, verified: <agent|none|probe>, reversible: trunk).`; veto, request and Prompt-ID go in the text after it. Then run `scripts/gates/__tests__/decisionsQuery.test.ts` and `docsDigest.test.ts`.

Closure: log entry in `docs/log-inbox/object-layer.md` and Status flip in one docs commit. Code commit: `fix(jjsem): accept a step to final before any slot is wired`.

## RIFERIMENTI

R-OPS-27, 40, 58, 59, 62, 63 in `docs/decisions.md`; the report of P-2026-12-16-1437, point 2 of its acceptance.
