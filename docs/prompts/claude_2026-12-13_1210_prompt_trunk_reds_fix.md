# Prompt for Claude Code: trunk reds that are not load timeouts (requiredRepeats, dataManagerPicker, check:docs B and E)

Prompt-ID: P-2026-12-13-1210
Chat: C-2026-12-13-0108
Status: da eseguire
Lane: full (diagnosis first, then the fix; hard stop if a fix needs a design decision)
Front: maintenance
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 12:05 («SI», to the chat's offer to prepare from here the correction lane for the trunk reds)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-trunkreds`, branch `trunk-reds-fix`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-1210 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 60 minutes. Grep, never read a file over 600 lines
whole. No push, no merge, no browser. Run the red test files one at a time, never the whole suite (the machine is
shared).

## COSA

The merge lane P-2026-12-13-1055 measured on the trunk (`f844c9be3`) reds that come back identically on every run, so
they are not load timeouts. Every merge on the trunk now stops on them and needs a manual resolve. Fix them, each with
its root cause stated.

1. **`frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts`**, four assertions: `{ rewritten: 76 }` where 81
   is expected, 62 seeds where 67 are expected, `65` where 70 is expected, `+0` where 2 is expected. The file was last
   touched by P-2026-12-13-0608 (EBNF required parts, slice 3: `b38c9a478`, `38aaa8380`, `db3f1591e`), merged in
   `a72777686` (P-2026-12-13-0707, itself exited blocked). Decide with evidence whether the test expectations are stale
   (the counts changed on purpose with slice 3 or a later merge) or the code regressed (a later commit on the trunk
   changed the behaviour slice 3 pinned). Bisect between the slice 3 commits and the trunk tip if needed (`git bisect run`
   on the single test file). If the expectations are stale, update them and say which commit changed the behaviour and
   why that change is intended (cite its prompt). If the code regressed and the fix is local and obvious, fix it; if it
   touches a decision of the EBNF front (R-TXT rows), hard stop with the diagnosis and a `Recommended:` line.
2. **`frontend/src/components/editor-v2/__tests__/dataManagerPicker.test.ts`**, the selected-state test expects
   `box-shadow: inset 3px 0 0 var(--color…` and it is not there. `34cfb9217` (2026-12-04, «fix: remove left accent bar
   from selected viewpoint menu item») removed the accent bar on purpose. Confirm that this is the cause and update the
   test to assert the current selected state (whatever now marks it), not the removed bar.
3. **`check:docs` B**: `**Corregge**` is missing from the 2026-12-04 entries at `docs/claude-code-log.md:18` and `:28`.
   Read what the check wants (`frontend/scripts/` or wherever `check:docs` lives) and add the field to those two old
   entries with the value the entries support (`—` when they fix nothing), without touching any other field.
4. **`check:docs` E**: `docs/prompts/claude_2026-12-05_2330_prompt_ebnf_text_delta_discovery.md` names the unknown
   front `codegen (textual)`. Set it to the registered front that matches (`codegen`, check the fronts file) and nothing
   else in that file.

Out of scope: the 15 s timeouts that depend on load (`dcnToEsm`, `ebnfDelta`, `cascade`, `lowerBound`, `requiredParts`,
`ebnfDiagnostics`). List them in the report with their timeout and a one-line note, nothing more.

## DOVE

The two test files above; the code under `frontend/src/codegen/textual/` only if point 1 proves a local regression;
`docs/claude-code-log.md` (two fields); the one prompt file of point 4. Nothing else.

## COME

For each point: the failing output before, the root cause with the commit that introduced it, the change, the passing
output after. Then `npm run check:docs` green on B and E (other checks as they are), `npx tsc --noEmit` clean, and the two
test files green alone. Write the diagnosis in `docs/discovery/discovery_2026-12-13_trunk_reds.md` (short). Commits with
`git add <file>`: one `test:` or `fix:` commit per point, the report, the log entry in `docs/log-inbox/` (the maintenance
inbox; grep for it), the Status flip. Hard stop after it.

## RIFERIMENTI

The final message of merge lane P-2026-12-13-1055 (`~/.jjodel-lanes/P-2026-12-13-1055/log.jsonl`, the «Trunk reds for a
separate lane» list) and its logs in `.agent-logs/` of `~/jjodel-release`; prompts P-2026-12-13-0608 and -0707; RC-54,
RC-55 (perf tests).
