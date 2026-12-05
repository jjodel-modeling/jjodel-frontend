# Text tab: the «Semantics» mode, editing the operational semantics of a language (lane L4)

Prompt-ID: P-2026-12-05-0343
Chat: C-2026-12-05-0140
Status: eseguito 2026-12-05 · lane full · 6e451d242 (discovery), 088f69d9d (code), 4e9022ae6 (crops) · gates green but the tiny.oracle TS2345 fixed on the trunk (222971379) · probe ALL GREEN at 3147 · log entry in docs/log-inbox/codegen.md
Lane: full (textual tab UI and a write helper, no critical zone)
Depends: opsem core on the trunk (`a8d2eab04`, `frontend/src/model/opsem/`, `lintOpsem` in `opsemCompile.ts`, memo `docs/ratifiche/claude_2026-12-05_memo_operational_semantics_rules.md` OPS-10 on storage); profile «Operational semantics» (P-2026-12-05-0229, event `jjodel:open-semantics`); report `docs/discovery/discovery_2026-12-05_opsem_simulator.md` §3.6 items 1-2, §4 L4, §5 R6
Request: https://claude.ai/code/session_01DQt9R3jRnrempbW1p2wKVi
Front: codegen

Note: Alfonso suspended the ownership rules for tonight (2026-12-05 02:07) and delegated the UI choices to this chat; the choices below are provisional, to be corrected by him.

## COSA

Add a fourth mode «Semantics» to the Text tab, beside Text, EBNF and Syntax (`TextualTab.tsx`, `type TextualMode`), shown where the record can be written (same gate as Syntax). It edits the operational semantics text of the metamodel in Monaco: tokens of the opsem language (keywords from the memo §3: `control start state init where attr block eval rule case of else bool true false done pc` and the rest the parser accepts), markers from `lintOpsem(text, metamodel)` at their located ranges (errors red, warnings such as nondeterminism amber), and under the editor a compact list «N errors, M warnings», each line clickable to its range. Linting runs while typing, debounced. Saving writes the semantics text to the metamodel's storage key decided by OPS-10 (beside the syntax record, keyed like it), with one `set_state` (one undo step), as `writeTextualSyntax` does; read the memo §8 for the exact key and create the read/write helpers beside `writeTextualSyntax` if they do not exist. The «Edit semantics…» button of the roles modal dispatches `jjodel:open-semantics` with the metamodel id: the Text tab of that metamodel's models opens (or focuses) in Semantics mode.

Visual rules: tokens from `styles/tokens/`, Bootstrap Icons only (`bi-code-square` for the mode), 11px secondary text, no layout shift when the problems list changes length (fixed height with scroll).

## DOVE

May modify: `frontend/src/codegen/textual/ui/TextualTab.tsx` and its `.scss`, the write helper file beside `writeTextualSyntax`, a new small Monaco language registration file under `frontend/src/codegen/textual/ui/` if needed (check names unused), tests under `frontend/src/codegen/textual/__tests__/`. Read-only use of `model/opsem/`. `TextualTab.tsx` is large and hot: read with offset/limit, keep the diff minimal, no refactoring.

## COME

- Short Phase 1: `docs/discovery/discovery_2026-12-05_semantics_mode.md` (how modes, Monaco instances, markers and `writeTextualSyntax` work today with file:line; OPS-10 key; the listener for `jjodel:open-semantics`; risks; questions with `Recommended:`). Commit, then Phase 2 in cascade.
- Tests: the write helper round-trips the text in one `set_state`; linting a text with an unknown class yields a marker at the right range; the mode is hidden where Syntax is hidden. Mutations killed on assertions.
- Visual check on a probe at a free port (not 3000, 3001, 3003): import Tiny from EBNF, open Semantics, paste the Tiny semantics of the opsem fixtures, introduce one error, crop the editor with the marker and the problems list to `docs/discovery/crops/semantics_mode_*.png`, commit the crops.
- Gates through `node scripts/run-quiet.mjs`: typecheck exit 0, build, `npm run test` on `src/codegen/textual` and `src/model/opsem`. Pre-existing reds on the tip (check:docs log debt; vitest dataManagerPicker NAV2 and two dcnToEsm): note them, do not fix.
- No subagents, no background tasks; `git add <files>`; commit `feat(textual): the Semantics mode of the Text tab (P-2026-12-05-0343)`; log entry in `docs/log-inbox/codegen.md`; flip Status. Seal a handoff before the context ceiling.
- Final line: `Outcome: done | hard-stop | question | blocked`.
