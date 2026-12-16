# Where each section of the root `CLAUDE.md` went (RC-69)

The split of P-2026-12-15-2345 Phase 2 (report `docs/discovery/discovery_2026-12-15_fixed_prefix.md` §4).
Before: blob `41d85847`, 44 942 B. Bytes are those of the section in that blob. Moved text is verbatim;
"stays" means the text is in the root file, verbatim unless the row says otherwise. Section numbers are
kept as headings in the root wherever a script, a test or a hook cites them (3.2, 5, 6.1-6.3, 21.2, 21.3).

| § | Bytes | Where it is now |
|---|---|---|
| preamble, NON-NEGOTIABLE 1-28 | 5 053 | stays, word for word, except rule 17 shortened to a pointer (the deny list of `.claude/settings.json` refuses `git add .`, `-A`, `--all`, `-u`) |
| 0 Runtime | 1 022 | stays |
| 0.1 Output discipline | 1 460 | stays, except the bullet listing the forms the hook denies (510 B) (deleted: `output-budget.mjs` names the form and its bound in every denial) |
| 1 Protocol | 972 | first and third paragraph stay; the second (what stays in the root) is replaced by the table "Where the rest lives" |
| 2 Preservation | 598 | stays |
| 2.5 Aree attive | 655 | `docs/CODEBASE-MAP.md`, end |
| 3 intro, 3.1 table, cross-reference | 1 777 | `docs/lir/README.md`; the root keeps every path of the 3.1 table as one list |
| 3.2 Layer Impact Report | 1 091 | heading and trigger sentence stay (read by `criticalZone.test.ts`); template in `docs/lir/README.md` §3.2 |
| 3.3-3.13 "Moved to" stubs | 2 077 | deleted: the nested files hold the rules since 2026-09-18, `rule-trigger.mjs` names them on the first write, the root §1 table lists them |
| 5 Visual bugs and evidence | 9 094 | `docs/harness/evidence-rules.md`, whole; the root keeps the heading and a summary; `docs/PROTOCOL.md` P12 cites the file |
| 6.1 Staging, heading and first bullet | 292 | stays |
| 6.1 Staging, log staging recipe | 443 | deleted: superseded by P9 RC-13-bis (no `/tmp` backup of a tracked file) and by the lane inboxes `docs/log-inbox/` (P9) |
| 6.2, 6.3 | 462 | stay |
| 6.4-6.6 stubs | 965 | deleted: one line in the root names P13, P14, P15 |
| 7, 9, 11, 13, 14, 18, 19 stubs | 1 406 | deleted: the root §1 table names each nested file and `docs/CODEBASE-MAP.md` |
| 8 Conventions | 1 806 | `frontend/src/CLAUDE.md` §8 |
| 10 Removed Editor V3 | 487 | `frontend/src/CLAUDE.md` §10; the root keeps a one-line §10 (rule 24 cites it) |
| 12.6 Language boundaries | 2 230 | `frontend/src/jjtl/CLAUDE.md` §12.6, whole; the root keeps the `forAll` paragraph and the symbol-ownership list; `frontend/src/jjel/CLAUDE.md` points to it |
| 15 Known gotchas | 1 076 | `frontend/src/CLAUDE.md` §15 |
| 16 AI provider system | 2 210 | `frontend/src/services/ai/CLAUDE.md` |
| 17 Development commands | 2 958 | stays, except one clause of the `check:docs` bullet: "the §21.2 block is byte-identical to P9" became "the block lives in P9 alone" (second commit) |
| 20 intro, 20.1 | 417 | stay |
| 20.2 Best practices | 287 | `frontend/src/CLAUDE.md` §20 |
| "Last calibration" line | 75 | deleted: dated 2026-08-05, the git history of the file holds every later calibration |
| 21 intro | 206 | stays |
| 21.2 format block | 628 | `docs/PROTOCOL.md` P9 alone (its byte-identical twin was already there); `check:docs` check A now requires it there, and a copy in the root only if byte-identical; the `log-entry` skill reads it from P9 |
| 21.2 "This block is the canonical format, mirrored verbatim in P9" | 80 | deleted: no longer true, check A states the new rule |
| 21.2 `Outcome:` closing-line paragraph | 379 | stays |
| 21.2 ticket paragraph and block | 1 165 | deleted: `docs/PROTOCOL.md` P9 holds the same text, byte for byte |
| 21.2 cap on `Notes` paragraph | 404 | `docs/PROTOCOL.md` P9 |
| 21.3 Self-assessment | 3 182 | `docs/PROTOCOL.md` P9, as `### 21.3`; the root keeps the heading as a pointer (`log-tools.ts` cites `CLAUDE.md §21.3`) |

## Script strings that cite a root section

These cite `CLAUDE.md` by section number; the root keeps each heading so they stay true (line numbers at `cb500d180`):

| Section | Citing lines |
|---|---|
| 3.2 | `frontend/scripts/lane-run.mjs:48,74,1033,1097,1185,1211`; `frontend/scripts/hooks/critical-zone.mjs:4,25,36,107,114`; `frontend/scripts/hooks/__tests__/criticalZone.test.ts:8,41,214,270,289` |
| 6.1-6.3 | `frontend/scripts/hooks/lib.mjs:55`; `frontend/scripts/hooks/__tests__/bashGuard.test.ts:9,89,148,300` |
| 21.2, 21.3 | `frontend/scripts/gates/log-tools.ts:22,29,353,415`; `frontend/scripts/lane-run.mjs:659,5467` |
| 5 | test comments "CLAUDE.md 5": the root keeps a summary, the full text is `docs/harness/evidence-rules.md` |
