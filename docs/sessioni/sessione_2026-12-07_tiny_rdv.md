# Chat C-2026-12-05-2352: Tiny form 2, primary artifact per language, Run/Debug/Verify (2026-12-05 23:52 to 2026-12-07 02:00)

Session https://claude.ai/code/session_01DQt9R4retp68DKsvfKHtDD. Fronts `codegen` (textual) and `simulator`. `/lane auto` from 2026-12-06 19:34 («vai con la forma 2») and 23:30 («procedi con tutto in /lane auto»). Repo copy: `docs/sessioni/sessione_2026-12-07_tiny_rdv.md`.

## State at the end

- Trunk `alfonso-frontend-jjtl` 35 commits ahead of origin (last pushed `228ed5379`); push waits for Alfonso. Typecheck exit 0 after the last merge `fab26dd34`; `check:addonly` clean; `check:docs` B and E red from older entries (`claude-code-log.md` 2026-12-04 fields; prompt P-2026-12-05-2330 front «codegen (textual)»).
- Landed and pushed earlier on 2026-12-06: specs `claude_spec_2026-12-06_primary_artifact_per_language.md` (R-TXT-80..89), memo §9 of `claude_2026-12-05_memo_textual_languages_olcore.md` (Run/Debug/Verify vocabulary); Tiny form 2 (P-2026-12-06-1940: precedence collapse R-TXT-83, `primary` R-TXT-80, form 2 grammar, literal `case` arms in JjSem, fixtures `fixtures/tiny2/`, gcd2 a = b = 4, 20 states); semantics save fixes 1-3 (P-2026-12-06-0002); ticket #1146 (cascade keyed by class name).
- Landed on the trunk tonight, not pushed: 2337 oracle trace parser; 2338 Run/Debug/Verify discovery; 2335 Semantics drafts flushed on project save, close and unload ask; 2350 L-A property core, per-property verdicts, local nuXmv bridge (`npm run nuxmv:bridge`, R-SIM-155); 2336 panel layout (inspector pc label, Code pill, panel over the palette when narrow); 0030 L-B panel Run | Debug | Verify (R-SIM-156); 0045 L-C Text tab breakpoints and reach queries, statement labels, run marks on agreed text only (R-SIM-157). Visual checks by the chat (RC-23) on every UI lane.

## Decisions taken unattended (Alfonso keeps a veto)

- Tiny: alternative A (R-TXT-84), grammar in the Jjodel dialect, Block as a position, literal case arms.
- 2335: lint count in the «Project Saved!» toast; close guard in `PinnableDock.dockMove`; Close Project / Cmd+W ticketed.
- 2336: panel moved over the palette and narrowed when it does not fit (option d), not drawn over the properties.
- Run/Debug/Verify: properties in `runWatches` (kinds `ltl`, `ctl`), local Node bridge on 127.0.0.1 with Export/paste fallback, Run asks free values then runs to the end, header switch under the opsem profile only, automatic re-check 1.5 s while the bridge answers.
- R-SIM-155 header repaired (`0c3b230e3`, Log-Repair): provisional rows take no annotations.

## Questions for Alfonso

1. Push of the 35 commits [yes].
2. A server-side nuXmv for the hosted Jjodel needs a licence check first [check the licence before any lane].

## Open

- Tickets: cascade keyed by class name (#1146); Close Project / Cmd+W with an unsaved Semantics draft; inspector under the panel with a wide properties panel; Text tab derives spans from an unapplied edit match (low).
- Not started: free EBNF notation (Q1 of the 2026-12-05 spec), text as master (R-TXT-72..79).
- Worktrees to remove: `~/jjodel-w-tiny2`, `semsave4`, `simlayout`, `oracletrace`, `rdv`, `rdvcore`, `rdvpanel`, `rdvtext`.

## Lessons

- UI lanes on `SimulationPanel.tsx` and `TextualTab.tsx` hit the context ceiling in 15-20 minutes; the handoff headings must be the six plain ones; tell lanes to read big files by sections.
- Parallel lanes appending to `docs/log-inbox/simulation.md` conflict on every merge; the union of both sides (HEAD block, shared lines, HEAD tail, blank, theirs block, shared lines, theirs tail) keeps `check:addonly` clean.
- Lanes sometimes write the closure commit before the GO; check the Status line before merging.
