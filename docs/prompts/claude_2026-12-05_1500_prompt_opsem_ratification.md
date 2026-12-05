# Opsem night: register Alfonso's ratification, exempt 441b28217, rotate the log, open four tickets

Prompt-ID: P-2026-12-05-1500
Chat: C-2026-12-04-0035
Front: object-layer
Lane: fast (docs and one gate list: `docs/decisions.md`, the opsem memo, the session file, `docs/claude-code-log.md` and its archive, `frontend/scripts/gates/check-addonly.ts`)
Status: eseguito 2026-12-05 · lane fast · b9e884d84
Request: Alfonso, chat C-2026-12-04-0035, 2026-12-05 14:58: «ok alle raccomandazioni» on the questions of `docs/sessioni/sessione_2026-12-05_opsem.md`, section «Questions for Alfonso»
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).
Worktree: `~/jjodel-w-opsemrat`, branch `opsem-ratify`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-05-1500 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 40 minutes. Grep and read the parts you need, never
cat whole large files. If the session nears its context ceiling, write the handoff with the six headings `## Task`,
`## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`. No push, no merge.

## WHAT

At 14:58 Alfonso accepted the recommendation of every question in the session file except 12 (push, which stays his)
and 9 (a check he does by hand). Record the ratifications where the project looks for decisions, apply the two
mechanical repairs, and open the four tickets. No source file changes outside `check-addonly.ts`.

## WHERE and HOW

1. **Ratification of R-OPS-1..12 (question 1) and R-SIM-152, R-SIM-153, R-SIM-154 (question 2).** Find the rows in
   `docs/decisions.md` (grep `R-OPS-` and `R-SIM-15[234]`). R-OPS-9 was already removed: keep it removed, do not
   renumber. Rows are add-only: do not edit a header in place unless `check:addonly` and the register's own convention
   allow it; follow the precedent of P-2026-12-01-0650 (`docs/prompts/claude_2026-12-01_0650_prompt_dcn_ol_ratification.md`)
   and of how earlier provisional rows were ratified (grep `ratified by Alfonso` in `docs/decisions.md`). Ratification
   text: `ratified by Alfonso 2026-12-05 14:58 «ok alle raccomandazioni» (P-2026-12-05-1500)`. If neither precedent fits
   without breaking add-only, stop with a question and a `Recommended:`.
2. **The memo** `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md`: under the `Status:` line add the
   line `Ratified by Alfonso 2026-12-05 14:58 «ok alle raccomandazioni» (P-2026-12-05-1500).`, as in
   `docs/ratifiche/claude_2026-12-01_memo_dcn_to_object_layer.md`. Do not change the old Status line if add-only forbids it.
3. **Questions 3, 4, 5, 7** (key `textSemantics`, the `jjodel:open-semantics` listener in `Navbar.tsx`, files outside
   DOVE in L2/L5/L6b, merge 0315 acknowledged): one bullet each, «accepted 2026-12-05 14:58», appended under the
   questions section of `docs/sessioni/sessione_2026-12-05_opsem.md` (add-only: a new subsection `### Answers` after
   the list; do not touch the list). Questions 6, 8, 10, 11 get their bullet there too, pointing to the commit or
   ticket of steps 4 to 6.
4. **Question 6: exempt `441b28217`.** Resolve the full sha (`git rev-parse 441b28217`), read its message and diff stat,
   and find the commit it repairs (the one whose add-only violation `check:addonly` reports for it). Append one entry to
   `KNOWN_REPAIRS` in `frontend/scripts/gates/check-addonly.ts`, same shape as the existing one, reason in one line
   stating it is another chat's commit and what it repairs. Run `npm run check:addonly` and the gate's tests
   (`frontend/scripts/gates/__tests__/check-addonly.test.ts`): both green, and the report names 441b28217 as a known
   repair. If you cannot tell what it repairs, stop with a question.
5. **Question 11: log rotation.** `docs/claude-code-log.md` has about 42 entries and `check:docs` fails above its limit.
   Move the oldest entries to `docs/claude-code-log-archive.md` the way the project already does it (grep the rule in
   `CLAUDE.md` and the check's source; follow the check's number, not a guess), entries copied verbatim, newest archive
   entries placed where the archive's own order requires. `npm run check:docs` green afterwards. Add this lane's own
   log entry after the rotation.
6. **Questions 8 and 10: tickets.** With `node scripts/lane-run.mjs ticket --front <slug> --priority <p> --found
   P-2026-12-05-1500 --title "<t>" --body-file <f>` (body files in a scratch folder outside the worktree, not
   committed), open four tickets; priority as the project uses it for non-blocking bugs (read `lane-run.mjs ticket`
   for the allowed values):
   - front `codegen`: «Inverse EBNF: inline containment with a word keyword inside a block class reads back as
     `layout: line`». Body: the printer prints it, the reader parses it as `layout: line`, A1 round trip fails; repro
     is the Tiny grammar variant with an inline keyword (see the session file, question 8).
   - front `simulator`: «Inspector shows the raw `s_…` pc name instead of the statement label».
   - front `simulator`: «The Code button covers Scenarios in the simulation panel».
   - front `simulator`: «Simulation panel header clipped at 1600 px when the Text tab is beside it».
   Report the four ticket numbers.
7. **Gates and commits.** `npm run check:addonly`, `npm run check:docs`, the decisions-parser tests, and `npm run
   typecheck` (for the `.ts` change). Commits: one `docs:` for steps 1 to 3, one `chore:` for step 4, one `docs:` for
   step 5 and the log entry, with `git add <file>` only. Flip this prompt's `Status:` to `eseguito 2026-12-05 · lane fast
   · <sha>` in a last docs commit.

## REFERENCES

`docs/sessioni/sessione_2026-12-05_opsem.md` (questions and recommendations), `docs/prompts/claude_2026-12-01_0650_prompt_dcn_ol_ratification.md`
(ratification precedent), `frontend/scripts/gates/check-addonly.ts` (KNOWN_REPAIRS), `CLAUDE.md` (log rotation rule).
