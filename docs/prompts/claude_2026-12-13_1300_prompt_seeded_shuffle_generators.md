# Prompt for Claude Code: engine-independent seeded corpus for requiredRepeats and ebnfInverse

Prompt-ID: P-2026-12-13-1300
Chat: C-2026-12-13-0108
Status: da eseguire
Lane: full (single phase; the diagnosis is in docs/discovery/discovery_2026-12-13_trunk_reds.md)
Front: codegen
Depends: P-2026-12-13-1210 (trunk reds, merged)
Request: Alfonso, chat C-2026-12-13-0108, 2026-12-13 12:49 («si» to option (a) of the trunk reds report and to aligning the node version)
Protocollo: docs/PROTOCOL.md: clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-seededcorpus`, branch `seeded-corpus-generators`, cut from `alfonso-frontend-jjtl` at the commit
that adds this prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and
`git status` are as stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-12-13-1300 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 75 minutes. Grep, never read a file over 600 lines
whole. No push, no merge, no browser. Run the two test files alone, never the whole suite.

## COSA

Option (a) of `docs/discovery/discovery_2026-12-13_trunk_reds.md` §1, chosen by Alfonso. The seeded corpora of
`frontend/src/codegen/textual/__tests__/requiredRepeats.test.ts` (around lines 121 and 125) and of
`ebnfInverse.test.ts` (the generator it was copied from) shuffle with `[...pool].sort(() => r() - 0.5)`. A random
comparator gives an order that depends on the V8 sort: identical on node 18, 22 and 23, different on node 26 (measured,
report §1). So `requiredRepeats` is red on node 23 and `ebnfInverse` is red on seed 133 on node 26.

1. **One shared generator.** Move the corpus generator (the seeded PRNG, the pools, the shuffle) to one module under
   `frontend/src/codegen/textual/__tests__/` (for example `seededCorpus.ts`; check the name is free), used by both test
   files. Replace every `sort(() => r() - 0.5)` with a seeded Fisher-Yates shuffle driven by the same PRNG. Grep the
   whole `frontend/src` tree for other `sort(() => ` random comparators in tests and list them in the report; change
   only these two files' generators.
2. **Re-pin.** Re-measure the pinned values of both files on the new corpus: in `requiredRepeats` the counts, the seed
   lists, `PINNED`, `REFUSED_LINE` and the canonical list (the pre-slice digests come from a temporary worktree at
   `9c270bf22` with the new generator applied, as the report §1 option (a) describes); in `ebnfInverse` the A1 and A2
   pins. Each re-pinned value gets a one-line comment naming this prompt.
3. **Engine independence proven.** Run both files on node v23.3.0 (`/opt/homebrew/bin/node`) and on node v26.8.1
   (`~/.local/bin/node`, or `/Users/alfonso/.hermes/node/bin/node`): both green on both, with the same corpus digest
   printed by a small probe (sha256 of the orders for seeds 1..200, as in the report).
4. **The evidence of R-TXT-118 slice 3.** If a re-pinned seed that slice 3 named by analysis (seeds 43 and 58 in
   `REFUSED_LINE`) changes, find the seeds that play the same role in the new corpus and say so in the report; if no
   seed of the new corpus exercises a case slice 3 relied on, hard stop with a `Recommended:` line instead of weakening
   the test.
5. **Also, one docs fix.** `docs/log-inbox/simulation.md:205` (2026-12-07, P-2026-12-07-0045) carries prose in
   `**Corregge**` and `**Causa**`, which `check:docs` B rejects. Move the prose into `**Notes**` (or the field the check
   accepts for it) and set the two fields to the values the entry supports, touching nothing else; `check:docs` B green.

6. **The two 2026-12-04 entries of `docs/claude-code-log.md` (lines 18 and 28)** lack `**Corregge**` and `**Causa**`
   (`check:docs` B). That log is add-only: the first merge of P-2026-12-13-1210 added the two fields in place and the
   gate `check:addonly` rolled the trunk back. Repair them in one commit of its own that touches only those two entries
   (add `**Corregge**: —` and `**Causa**: —`, nothing else) and carries the trailer
   `Log-Repair: 2026-12-04 entries lacked Corregge and Causa (check:docs B), fields added as em-dash, P-2026-12-13-1300`
   (read `frontend/scripts/gates/check-addonly.ts` around line 33 for the exact trailer form). Then `check:addonly` and
   `check:docs` B both green.

## DOVE

The two test files, the new shared module, `docs/log-inbox/simulation.md` (one entry), `docs/claude-code-log.md` (two fields, point 6), the report
`docs/discovery/discovery_2026-12-13_seeded_corpus.md` (short). No code outside `__tests__`.

## COME

Before: both files on both engines, red names recorded. After: both green on both engines, `npx tsc --noEmit` clean,
`npm run check:docs` green on B. Commits with `git add <file>`: generator and re-pins in one `test(codegen):` commit,
the docs fix, the report, the log entry at the end of `docs/log-inbox/codegen.md`, the Status flip. Hard stop after it.

## RIFERIMENTI

`docs/discovery/discovery_2026-12-13_trunk_reds.md` §1, prompts P-2026-12-13-0608 (slice 3) and P-2026-12-13-1210,
R-TXT-118 in `docs/decisions.md`.
