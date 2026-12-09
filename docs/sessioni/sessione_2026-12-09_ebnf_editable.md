# Chat C-2026-12-05-2352 (second part): the EBNF as an editable artifact, «New EBNF» without a modal (2026-12-08 22:19 to 2026-12-09 07:35)

Session https://claude.ai/code/session_01DQt9R3XgM199XqBPB7P5nF. Front `codegen` (textual). `/lane auto` (standing rule of 2026-12-01). Version in development: 3.3 beta (`3.3.0-dev`).

## State at the end

- Trunk `alfonso-frontend-jjtl` at `dabb733d3` at 07:31; origin at `d0dff2715` (pushed by Alfonso during the night), 2 commits ahead (`ac18363fe` prompt 0655, `dabb733d3` prompt of merge 0729).
- Merge P-2026-12-09-0729 done at 07:40: `0d8e82e73`, blocked only by pre-existing reds (same 3 vitest failures before and after, check:docs B and E), resolved by the chat.
- Worktrees to remove at the next cleanup: `~/jjodel-w-ll1min`, `~/jjodel-w-ebnfedit`, `~/jjodel-w-ebnfnomodal` (after merge 0729).

## Done

- **LL(1) lower bound** P-2026-12-08-2216: the LL(1) check and the parser treat a bracketed part of lower bound 1 as required (no false warnings on Tiny form 2; a text missing a required part is now a parse error naming the feature). Closure by the chat `a26e3aac6` (session hit its ceiling), R-TXT-97 provisional, direct merge `0004edc50` (P-2026-12-08-2307), resolved: 3 reds all pre-existing (it fixed `cascade.test.ts`).
- **EBNF as an editable artifact** P-2026-12-08-2230, spec `docs/spec/claude_spec_2026-12-08_ebnf_editable_artifact.md` (R-TXT-90..96, target 3.3 beta): «New EBNF» in the dashboard creates a language with primary `ebnf`; EBNF tab (Monaco) with diagnostics, delta preview (added, renamed with identity kept, changed, deleted), Apply, out-of-step indicator, confirmation on deletions of referenced elements, one-step undo; project save applies a parsed draft first and stores an unparsed one (`ebnfDrafts.ts`, `saveProject.tsx`); property changes through the L proxy (JjScript `set` lines did not run). Three sessions (two `resume --fresh`), closure `8d30f0bfe`, Status flip by the chat `3f7d132fc`, direct merge `03e4659b4` (P-2026-12-08-2357). Merge blocked by the register gates: the R-TXT-98 header had `verified: test`; fixed `d0dff2715` (`verified: agent`). Decisions R-TXT-98..107 provisional. Crops `docs/discovery/crops/2026-12-08_ebnf_*.png`.
- **«New EBNF» opens the editor directly** P-2026-12-09-0655 (Alfonso 06:53, on a screenshot of the dialog): no modal; `newEbnfLanguage` creates `language_N` and opens its tab focused; sources in the tab's empty state («Start typing, or insert a template · load from file»), inserted as a draft; one undo removes the language and closes the tab. Probe 24/24. Session hit its ceiling; closure by the chat `96a349563` (R-TXT-108 amends R-TXT-102). Crops `docs/discovery/crops/2026-12-09_ebnf_*.png`.

## Decisions

- Alfonso 2026-12-08 22:19: the EBNF as primary artifact is edited in Jjodel, not only imported; «New EBNF» in the project dashboard. «vai» 22:26 on the chat's proposal (language created with text and metamodel together; import as a source of the same command; Apply with delta preview instead of live application; confirmation on referenced deletions).
- Alfonso 22:41: the version in development is the 3.3 beta (spec header `target: 3.3 beta`, `8f88c067b`).
- Alfonso 2026-12-09 06:53: «New EBNF» opens the EBNF editor directly instead of a modal.
- Chat, unattended (RC-21): a failed line in Apply keeps the text as an unapplied draft; GO on 2216 keeping three adapted tests; four adoptions of lane 0655 (Import from EBNF unchanged since its three callers import into an existing metamodel; rename where metamodels rename, tab title follows; dialog `new` mode kept with `TODO: cleanup`; no toast for an empty language).

## Open

1. Push of the trunk (Alfonso's yes per push).
2. Ticket (medium): after a failed EBNF Apply the syntax record can be newer than the stored text.
3. R-TXT-62 now enforced by the parser (R-TXT-97): a model with an unset lower-bound-1 feature shows errors in its Text tab; Alfonso informed, not ratified.
4. Provisional rows R-TXT-97..108 await Alfonso's veto or ratification.
5. Pre-existing reds on the trunk: `dataManagerPicker` NAV2, two `dcnToEsm` cases, `cascade.test.ts` timeout under load, `check:docs` B and E.
6. Crops were not viewed by the chat directly: folder access was denied and base64 too heavy; the GO for 2230 rests on the lane's descriptions, for 0655 on the probe. Alfonso may want to look at them.

## Lessons

- Every lane of this chat hit the context ceiling at least once; the closure was written by the chat three times. For closures, writing them in the chat is faster than a fresh session.
- `verified:` in an R- row header accepts only `agent`, `none`, `probe`; any other value turns `decisionsQuery` and `docsDigest` red. Now stated in the prompts.
- `lane-run start` refuses a prompt commit without the `Claude-Session:` trailer (or a chat URL in `Request:`).
- `lane-run resolve` only works on a lane that exited `blocked`.
