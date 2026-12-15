# CLAUDE.md — Jjodel Project Reference

> Operational reference for Claude Code. Captures what cannot be inferred from reading the code: conventions, critical patterns, language boundaries, gotchas. Everything else lives in `docs/` or the source.
>
> After modifying this file, run `npm run gen:agents` to regenerate `AGENTS.md`, then verify with `npm run check:agents`.

---

```
═══════════════════════════════════════════════════════════════════
NON-NEGOTIABLE RULES — re-read before every task
═══════════════════════════════════════════════════════════════════
Canonical list — §20.1 points here; rules are not restated there.
Shared engagement rules live in docs/PROTOCOL.md (P1..P16); see §1.

— Scope & preservation —
 1. Touch only files explicitly listed in the prompt. A broader
    change "would be better" → ask first; never do it silently.
 1b. Critical-zone rules (§3.x) override Rule 1. If a §3 rule requires
     touching a file outside the listed scope, follow the §3 rule and
     report the scope expansion in the closing diff.
 1c. When the scope includes a file whose change triggers a
     regeneration rule (CLAUDE.md → AGENTS.md, §17), the prompt names
     the regenerated artifact in the scope too, so no lane has to
     choose between the scope and the rule. If a prompt omits it,
     regenerate anyway, never hand-edit, and report the expansion the
     way 1b does.
 2. Never rename existing identifiers (CSS classes, vars, functions,
    props, components, exported names) unless the prompt asks.
 3. Committed behavior is verified. Never degrade it. In doubt: STOP.
 4. No new dependencies / external libraries (no new package.json
    entries) without approval.
 5. No core changes without approval.
 6. Don't over-engineer simple features.
 7. Don't reorder imports of files not being modified.
 8. Don't "clean up" adjacent code, comments, or whitespace.
 9. Don't remove "apparently unused" code (use `// TODO: cleanup`).
10. Don't reformat blocks not directly involved in the change.
11. Don't modify exported TypeScript interfaces except to add
    optional properties.

— Critical zone (§3) —
12. Never wrap DVertex.new / DVoidEdge.new2 / DVoidEdge.new3 in an
    outer TRANSACTION near the sync layer (coordinate loss).
    TRANSACTIONs containing only SetFieldAction / SetRootFieldAction /
    DeleteElementAction (no creators) are safe even in sync-adjacent
    code.
13. M1 reference edges: guard with hasCanvasEdgePair using pair-key
    src→tgt (see useM1ReferenceEdges.ts). M2 reference edges: use
    composite key refId:src→tgt and protect via idlookup scan +
    existingEdgeKeys (see useJjomSync.ts Step 3). Do not apply M1
    pair-based guards to M2 edges — they would block sibling refs.
14. Touching default-view source (DV.tsx, defaultViewTemplate.ts) →
    add a VersionFixer migration that rewrites jsxString.

— Workflow & hard-stops —
15. Discovery before action: grep paths from the prompt; never
    assume a path is correct. A cited path that doesn't exist → STOP.
16. Read docs/claude-code-log.md (last 5–10 entries) at session
    start. Update it at task end. A discovery report is committed
    in the task that produced it, never left untracked (P4).
    Read docs/decisions.md too: the active operational constraints,
    one line per decision; prompts cite the ids.
17. `git add <specific-file>` only: the deny list refuses the rest (§6.1).
18. Show the diff of touched files in the closing report. The
    diff does not hold the commit (docs/PROTOCOL.md P6).
19. A task touching more than 5 files → pause, list them with what
    changes in each, and get confirmation before proceeding.
20. A change that propagates to a layer not named in the prompt
    (D-layer, L-layer, sync, view, JjOM) → pause and report.

— Technical anti-patterns —
21. Don't use createM1() to create target models (auto names).
22. Don't use require() in the frontend (returns {}; use ES module
    imports).
23. Don't use model.addChild() in canvasToJjom (nested TRANSACTION;
    use .new() directly).
24. Don't reintroduce removed Editor V3 components or events (§10).
25. No hardcoded 'jjodel:...' event strings — use events/registry.ts.
    If you find one in existing code, leave it (migration tracked
    elsewhere).

— Style & design-system —
26. No emojis in code (OK in chat responses).
27. Don't reintroduce legacy CSS tokens (--accent, --bg-1..5,
    --secondary, --terziary, --radius, --color).
28. No CSS variables in component files — always in styles/tokens/.
═══════════════════════════════════════════════════════════════════
```

## 0. Runtime — model & effort

The model is named in one place only: `model` in `.claude/settings.json`. Run `claude update` if a session opens on another model, or if the installed Claude Code does not know the pinned ID. The `Model:` trailer of a commit records the model the session banner shows, not this file (`docs/PROTOCOL.md` P6).

Effort is set with `/effort` and persists across sessions:
- **Default: high** — the working level for real tasks (`effortLevel` in `.claude/settings.json`).
- **xhigh** for critical-zone work (§3) and visual-bug diagnosis (§5): set it with `/effort xhigh` at the start of such a task, and lower it back to `high` afterwards.
- **medium** for trivial work outside the critical zone (a CSS tweak, a doc fix, a single `str_replace`).
- **Never max** unless the prompt explicitly asks for it.

Note: switching model can reset effort to the model's default (high), which is also the project default; a critical-zone or visual-bug task still sets `/effort xhigh` before working.

### 0.1 Output discipline

Tool output is context, and context is most of a session's cost (token audit 2026-09-07 to 2026-10-12, P-2026-10-13-1930).
- Read code with the Read tool and `offset`/`limit`, never `cat` or a wide `sed -n`. Keep searches bounded: `grep -r` with `-l`, `-c` or `-m N`, or piped into `head -n N`.
- Run builds, tests and type-checks through the quiet runner: `node scripts/run-quiet.mjs LABEL -- npm run build` from `frontend/`. It keeps the whole log in `.agent-logs/` at the repo root and prints the exit code, the error lines and the tail; read the log with Read and `offset`/`limit`.
- `# allow-large-output` in a command lets it through and is logged in `.agent-logs/guard-overrides.log`. It is for exceptional cases, and the reply says why it was needed.
- For broad searches and long logs prefer the `explorer` subagent (`.claude/agents/explorer.md`): it returns conclusions with `file:line`, not file contents.

---

## 1. Protocollo di esecuzione

Le regole di ingaggio condivise (scope, lettura preventiva, two-phase e discovery
report, commit, build, smoke visivo, prompt log) stanno in `docs/PROTOCOL.md`
come clausole P1..P16. I prompt le citano per numero. Questo file non le duplica.

Where the rest lives (moved out of this file on the dates in `docs/harness/claude-md-map.md`):

| Topic | File |
|---|---|
| Engagement clauses P1..P16, log entry format and self-assessment (P9) | `docs/PROTOCOL.md` |
| Active operational constraints, one line per decision | `docs/decisions.md` |
| Critical-zone roles and the Layer Impact Report template | `docs/lir/README.md` |
| Evidence rules: visual bugs, searches, probes, tests (§5 in full) | `docs/harness/evidence-rules.md` |
| Conventions, removed Editor V3, gotchas, best practices (§8, §10, §15, §20.2) | `frontend/src/CLAUDE.md` |
| AI provider system (§16) | `frontend/src/services/ai/CLAUDE.md` |
| Sync-layer rules (§3.3-3.5, 3.10, 3.11) | `frontend/src/components/editor-v2/CLAUDE.md` |
| Model and persistence rules (§3.6-3.8, 3.12, 3.13, §9) | `frontend/src/model/CLAUDE.md` |
| VersionFixer and jsxString (§3.9) | `frontend/src/redux/CLAUDE.md` |
| Design system (§7) | `frontend/src/styles/CLAUDE.md` |
| JjEL, JjTL, JjScript (§11, §12, §13) | `frontend/src/{jjel,jjtl,jjscript}/CLAUDE.md` |
| Ecore / XMI I/O (§14) | `frontend/src/services/export/CLAUDE.md` |
| Codebase map, active areas (§2.5, §18, §19) | `docs/CODEBASE-MAP.md` |

A nested `CLAUDE.md` loads when a file under its directory is read, and `rule-trigger.mjs` denies the
first write there naming it (map: `docs/harness/rule-triggers.json`).

Una parte di queste regole non poggia sulla sola disciplina: la tiene una macchina,
in `.claude/settings.json` (la deny list, che fallisce chiusa, e gli hook
`PreToolUse`, che falliscono aperti e lo dichiarano), con gli script in
`frontend/scripts/hooks/` e le skill di progetto in `.claude/skills/`
(`log-entry`, `discovery-report`, `status-flip`). Cosa tiene ciascuna, con quale
clausola: `docs/HARNESS-DOCS.md` §6.

---

## 2. Preservation first — committed code is verified

Committed behavior represents verified state. A modification never degrades it.

**Rules**
- Do not introduce new dependencies without explicit approval.
- Do not commit instrumentation (`console.log`, `[diagN]` blocks). These are removed in a dedicated cleanup commit after the fix is confirmed.

**Test before considering a task done**
- `npm run typecheck` must exit 0. There is no baseline of pre-existing errors (§17).
- `npm run build` must pass.
- If tests exist for the touched area, `npm run test` must pass for those files.

---

## 3. Sync layer & D-L proxy — the critical zone

The roles of these files, the cross-reference for `portDistribution.ts` and the report template are in
`docs/lir/README.md`. The trigger stays here: a session must know it before its first write.

### 3.1 Files in the critical zone

`frontend/src/components/editor-v2/hooks/useJjomSync.ts`, `frontend/src/components/editor-v2/hooks/useM1ReferenceEdges.ts`,
`frontend/src/components/editor-v2/sync/syncState.ts`, `frontend/src/components/editor-v2/sync/canvasToJjom.ts`,
`frontend/src/components/editor-v2/utils/portDistribution.ts`, `frontend/src/redux/VersionFixer.tsx`,
`frontend/src/utils/defaultViewTemplate.ts`, `frontend/src/common/DV.tsx`,
`frontend/src/components/editor-v2/viewpoint/authoring/`, `frontend/src/components/editor-v2/viewpoint/ir/`,
`frontend/src/components/editor-v2/problems/`.

### 3.2 Layer Impact Report — mandatory for sync/D-L tasks

If the task explicitly touches `useJjomSync.ts`, `syncState.ts`, `canvasToJjom.ts`, `portDistribution.ts`, `useM1ReferenceEdges.ts`, `VersionFixer.tsx`, or D-layer write paths (`DVoidEdge.new2`, `DVertex.new`, `SetFieldAction` near sync), produce this report **before writing any diff**:

The template is in `docs/lir/README.md` §3.2.

The report goes in chat before the diff. Not in a commit.

§3.3-3.13 live in the nested files of §1; rule 14 also covers `frontend/src/common/DV.tsx`, which sits
under none of them (known gap).

---

## 5. Visual bugs: specify before diagnosing

The full text, with the measurement behind each rule, is `docs/harness/evidence-rules.md`: read it
before a visual-bug diagnosis, a claim of absence, or a test that reads source text. In short:

- A visual bug starts from the reporter's observed and expected state, with numbers, and a one-sentence
  acceptance criterion. Without them, ask before searching.
- Before fixing an output that looks wrong, trace a consumer that reads it. Validate a sort by running it
  on real input. Reproduce a past session's bad state on the current code before building on it.
- "X does not exist" needs the exit status or a positive control through the same tool. `grep` here is
  `ugrep --ignore-files` (gitignored paths skipped, `--include` ignored); `command grep` is BSD grep.
  A count over a partial read is a count over that window.
- A test that asserts on source text needs a mutation bench showing it dies with the mutant; a test is
  judged by the mutations it kills.

---

## 6. Commit discipline

### 6.1 Staging

- `git add <paths>` is not enough: `git commit` commits the whole index, including work another session staged. Either pass the pathspec to the commit itself (`git commit -- <paths>`) or diff `git diff --cached --name-only` against the declared file list before committing.

### 6.2 Commit messages

- Subject line ≤ 72 chars, measured without a trailing ` (P-YYYY-MM-DD-HHmm)` prompt-ID suffix; the suffix stays, because it lets the log chains resolve from `git log --oneline`. Scope where useful: `fix(editor-v2): role-aware bucket keys`.
- Split commits thematically. Do not bundle unrelated changes.

### 6.3 Around the commit

- Never use `--no-verify` or skip pre-commit hooks.
- After commit: update `docs/claude-code-log.md`.

§6.4-6.6 are `docs/PROTOCOL.md` P13 (lane concurrency), P14 (worktrees, cherry-picks), P15 (where the rules live).

---

## 10. Removed components — do not reintroduce

Editor V3 (removed 2026-04-06) and its events: `frontend/src/CLAUDE.md` §10.

---

## 12. JjTL — Transformation Language

### 12.6 Language boundaries — JjEL / JjTL / JjScript

The table and the measured notes: `frontend/src/jjtl/CLAUDE.md` §12.6. Kept here, as they govern all three languages:

**JjEL has no `forAll`.** Its `forall` is a set comprehension, not a boolean quantifier — an
explicit design decision (`docs/spec/concern_languages.md:53`). The boolean quantifier is
`coll.all(x => pred)`, with `coll.any` / `coll.none` alongside it; the existential also reads
`exists x in coll such that P`, and the negated universal `(forall x in coll such that P).isEmpty`.

**Symbol ownership**:
- `do` — only in JjEL `with...do`. Nowhere else.
- `->` — only in JjTL (mapping arrow). Not in JjEL.
- `:` — JjEL forall projection + JjTL conversion/value mapping (distinguished by context).
- `=>` — lambda in both JjEL and JjTL.
- `--` — comments in both JjEL and JjTL.

---

## 17. Development commands

```bash
npm start            # Vite dev server
npm run build        # vite build (production bundle)
npm run typecheck    # tsc --noEmit (real type gate; vite/esbuild does not type-check)
npm run test         # vitest run
npm run test:watch   # vitest (watch mode)
npm run test:perf    # vitest --mode perf: only the *.perf.test.ts wall-clock budgets
npm run smoke        # smoke tests (frontend/scripts/smoke/)
npm run dev          # docker-compose dev stack, not the dev server (use npm start)
```

No `lint` script: ESLint is not installed, so do not run it. No coverage script.

Verification gates before commit:
- `npm run build` must pass (exit 0, only the pre-existing chunk-size warning).
- `npm run typecheck` must exit 0, with no `error TS` line. The baseline is **zero** from 2026-10-12: P-2026-10-12-2000 and P-2026-10-12-2001 cleared the 14 errors it had carried (RC-48, `docs/decisions.md`); measured 0 again on 2026-12-02 (P-2026-12-02-0916). An error on your tree is yours, or a regression of the tip that you prove by running the typecheck on the tip; it is never recorded as pre-existing, and no list of known errors is kept here again. Fix it or stop.
- `npm run test` where the touched area has tests. No vitest file fails at import since `d67309174` (measured 2026-12-02, P-2026-12-02-0916: 670 files passed, 17320 tests passed, 3 skipped). Do not treat any red as pre-existing without checking. Wall-clock budgets live in `*.perf.test.ts` files, outside the default run and the gates: `npm run test:perf` runs only them (RC-54).
- `npm run check:agents` must pass when you touch any `CLAUDE.md`. It regenerates every `AGENTS.md` into a temp directory and compares it byte for byte with the committed one. When red, run `npm run gen:agents` and include the regenerated files in the same commit — never hand-edit them.
- `npm run check:docs` must pass when you touch `CLAUDE.md`, `docs/PROTOCOL.md`, `docs/claude-code-log.md` or a lane inbox `docs/log-inbox/*.md`. It verifies that the §21.2 entry-format block is byte-identical to `docs/PROTOCOL.md` P9, and that recent entries, in the active log and in the inboxes alike, carry the fields of their type (`Corregge` and `Causa` for a task; `Ticket`, `Priority` and `Found in` for a ticket). If a recent entry uses prose instead of the strict format, note it in `**Notes**` rather than failing the gate.
- `npm run check:scripts` must pass when you add or edit any file under `frontend/scripts/`. It rejects a compound assignment, or `x = x <op> ...`, whose right side awaits: `failures += await run()` reads the counter before the await and overwrites the increments made during it, and printed ALL GREEN over failures on 2026-09-24. Fix: `const r = await run(); failures += r;`. It reads the disk, gitignored `_tmp_*` probes included, so its verdict depends on the untracked files of the worktree it runs in, and it runs only when someone runs it.

---

## 20. Workflow & anti-patterns

> At the end of any task that introduces new patterns or conventions, propose an update to this file.

### 20.1 Do NOT

These anti-patterns are consolidated in the canonical **NON-NEGOTIABLE RULES** block at the top of this file (*Technical anti-patterns* and *Style & design-system* groups; the core-change, over-engineering and dependency items live under *Scope & preservation*).

---

## 21. Prompt log

Claude Code maintains `docs/claude-code-log.md` as an add-only operational log: entries are never amended, and a new entry goes at the TOP of the file, newest-first per day (R-RAIL-45).

### 21.2 Entry format

```
## YYYY-MM-DD — type: short description
**Prompt**: summary of received prompt
**Files touched**: list of modified files
**Outcome**: ✅ completed | ⚠️ partial | ❌ problems
**Corregge**: <name of the prompt document this task corrects> | —
**Causa**: <letter from the §21.3 taxonomy> | —
**Regressions**: yes | no | unknown
**Out-of-scope changes**: yes | no
**Layer Impact Report**: produced | not-required | skipped
**Smoke visivo**: passato | fallito (dettaglio) | non applicabile
**Notes**: (optional, max 500 characters; longer reasoning goes in the cited document)
**Prompt document name**: YYYY-MM-DD HH:mm
```

This block is the canonical format, mirrored verbatim in `docs/PROTOCOL.md` P9.

The `**Outcome**` field above belongs to the log entry only. It is not the closing line of a session: every final message (hard stop, question, closing report) ends with one line `Outcome: done | hard-stop | question | blocked`, one of those four words and no other (RC-20, `docs/PROTOCOL.md`). `lane-run` reads that line; any other word, `completed` included, reads `unparsed`.

A **ticket** is an entry of its own type, for a finding that has to be found on its own and outlives the lane that made it. The heading is `## YYYY-MM-DD — ticket: short description` (the colon form, from 2026-09-24) and the fields are four, not twelve:

```
## YYYY-MM-DD — ticket: short description
**Ticket**: the finding, in one or more lines
**Priority**: high | medium | low
**Found in**: P-YYYY-MM-DD-HHmm | C-YYYY-MM-DD-HHmm
**Detail**: <path of the document that holds the evidence>   (optional)
```

A ticket carries no `Corregge`, `Causa`, `Regressions`, `Out-of-scope changes`, `Layer Impact Report`, `Smoke visivo` or `Prompt document name`: they measure a task. It has no status either: the log is add-only, so closure is read from the entry of the lane that closes it. It counts toward the 40 entries and rotates by position, verbatim, like any other. The paragraph `**Ticket** (` after the last field of a task entry stays legal and is not linted. `npm run check:docs` lints the entries waiting in `docs/log-inbox/*.md` by the same rules as the active log, and `npm run log:rotate -- --fold` refuses to fold an inbox entry that would fail them.

The cap on `Notes` is a budget, not a style rule. Measured 2026-08-18: 26 active entries, 136518
bytes or roughly 33k tokens, median entry 4050 bytes, three `Notes` above 6000 characters. Beyond
500 characters the reasoning goes in the discovery report, the ratification memo or the session
file, and `Notes` cites that document by name. The rotation threshold is set in `docs/PROTOCOL.md`
P9, not here.

### 21.3 Self-assessment — fill the metrics honestly

These fields exist to measure whether CLAUDE.md and the workflow are reducing regressions and scope creep over time. They are useful only if filled honestly. A compliant-looking log that hides issues defeats the purpose.

**Corregge / Causa**

The first-try success rate of past months had to be reconstructed by archaeology — inferring rework chains from prompt names and checkpoint prose. These two fields turn the same measurement into a grep, and make it possible to check in a month's time whether a rule actually worked.

- `Corregge` — the name of the prompt document this task exists to remedy. Fill it whenever the task was born to fix the result of a previous one, **even if that task's outcome was ✅**. Otherwise `—`.
- `Causa` — one letter from the taxonomy below. Fill it when the outcome is ⚠️ or ❌, **or** when `Corregge` is filled. Otherwise `—`.

Taxonomy:

```
(a) ambiguous or incomplete specification in the prompt
(b) scope exceeded: files touched that were not declared
(c) insufficient discovery, or a wrong assumption about existing code
(d) visual regression found only at manual verification
(e) conflict with uncommitted git state
(f) architectural decision changed midway
(g) environmental or operational (port, dev server, build, quota, cache)
```

One letter per entry: the prevailing one. If there genuinely are two, the second goes in `**Notes**`.

No back-filling: existing entries stay as they are. These fields apply from the tasks that follow the commit introducing them.

**Regressions**
- `yes` — the change broke something that worked before the task. Detected during the task, by tests, in CI, or reported by the user in the next turn.
- `no` — nothing broke, as far as you can tell.
- `unknown` — the task was not directly verifiable (no tests for that area, no manual smoke test possible).

If you are uncertain whether something broke, prefer `unknown` over `no`. `no` means "I verified nothing broke," not "I hope nothing broke."

**Out-of-scope changes**
- `yes` — at least one file or function was modified that the prompt did not list, even if the change felt necessary or minor.
- `no` — the diff is strictly limited to what the prompt requested.

Adding a missing import in a file the prompt did list does **not** count as out-of-scope (it is normal completion). Modifying a separate file to "improve" something adjacent **does** count, regardless of intent.

**Layer Impact Report**
Applies only to tasks that explicitly touch the sync layer or D-L proxy (see §3.1 and §3.2).
- `produced` — the report was written in chat before the diff.
- `not-required` — the task did not touch sync/D-L files.
- `skipped` — the task touched sync/D-L but no report was produced. This is a process violation; mark it honestly.

**Honesty principle.** If you have a doubt, mark the worse option (`yes`, `unknown`, `skipped`). An honest negative signal is more useful than a compliant positive one. Nobody is grading the entries — they exist to surface patterns over time.
