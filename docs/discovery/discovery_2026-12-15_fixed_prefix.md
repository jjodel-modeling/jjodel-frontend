# Discovery — the fixed prefix of lane sessions: `CLAUDE.md` and the connectors (Phase 1)

- Prompt-ID: P-2026-12-15-2345 (prompt `docs/prompts/claude_2026-12-15_2345_prompt_harness_fixed_prefix_phase1.md`, commit `50b8d6359`), chat C-2026-12-13-1850
- Session: `3df66c9f-b386-4237-97e7-77a4db8da13d`, tree `~/jjodel-w-fixedprefix`, branch `harness-fixed-prefix`, HEAD `50b8d6359`
- Executor: Claude Opus 5.5 (`claude-opus-5-5`), Claude Code 2.1.326, compact profile on (RC-65)
- This report is a set of hypotheses with evidence. Every figure says its class: **measured** (a run in this phase),
  **read** (a file), **inferred** (arithmetic on measured or read figures), and its sample size.

## 0. Answer in five lines

1. The fixed prefix of a lane's first call is **41.8k tokens with the compact profile, 45.2k without** (regression over
   n=3 and n=18 lane starts); the prompt adds its bytes / 2.37. Of the 41.8k, the root `CLAUDE.md` is **17.6k tokens**
   (measured), not the 11.8k inferred by the 1350 report: this file tokenizes at 2.55 bytes per token.
2. `CLAUDE.md` alone is **14.5% of all main-call context tokens** of the last 30 days (inferred: 17.6k × 28 034 calls over
   3.39G tokens, 509 lane folders, 849 sessions).
3. The claude.ai connectors are not in the first call: they arrive **after the first tool call as a 6.2k-token block**
   that every later call re-sends (measured), in 71% of lane starts (215 of 302, inferred from the call-1 → call-2 jump).
   **No lane of the last 30 days called an MCP tool** (0 of 30 759 tool uses, positive control: 22 008 Bash).
4. The switch is the settings key **`disableClaudeAiConnectors: true`** (also `ENABLE_CLAUDEAI_MCP_SERVERS=false` and
   `--strict-mcp-config`): each removed the 6.2k block on a throwaway `claude -p` (6 414 → 175 tokens of jump).
5. A split to **about 14k bytes (31% of today)** keeps every non-negotiable rule and the critical-zone trigger in
   `CLAUDE.md`; expected saving **11–13k tokens per call, 0.6–0.75M context tokens per lane**, plus 6.2k per call for the
   connectors.

## 1. Objective and files analysed

Objective: the questions 1–6 of the prompt's COSA. Files read (full paths from the repo root unless `~`):

- `CLAUDE.md` (blob `41d85847`, 44 942 B, 755 lines), `AGENTS.md` (42 534 B), the eight nested `CLAUDE.md`/`AGENTS.md`
  pairs under `frontend/src/` (sizes in §2.1)
- `.claude/settings.json` (2 266 B: deny list, three `PreToolUse` hook groups), `.claude/skills/{log-entry,discovery-report,status-flip}/SKILL.md`, `.claude/agents/`
- `frontend/scripts/hooks/{bash-guard,critical-zone,rule-trigger,output-budget,context-ceiling}.mjs` (headers),
  `docs/harness/rule-triggers.json`, `frontend/scripts/gates/{check-docs,check-agents,check-triggers,log-tools}.ts`,
  `scripts/generate-agents.mjs`, `frontend/scripts/lane-run.mjs` (lines 621, 1629-1646, 1151, 629)
- `docs/PROTOCOL.md` (headings only)
- `~/.jjodel-lanes/*/log.jsonl`, `runs.jsonl`, `input-1.md` (aggregated by scripts in `/tmp/p2345/`, never read whole),
  `~/.jjodel-lanes/compact.json`
- `~/.claude/` (names and sizes only): no `~/.claude/CLAUDE.md`; `settings.json` keys; `~/.claude.json` `mcpServers`: 0
  user servers, 0 in the 8 jjodel project entries; no `.mcp.json` in the repo.

Scripts: `/tmp/p2345/agg.mjs` (sessions, first call), `mix.mjs` (MCP sources, tool uses), `reg.mjs` (regression),
`jump.mjs` (call-1 → call-2 jump), `tot.mjs` (totals), `use.mjs` (rule markers, hook refusals), `run.sh` + `meas.mjs`
(throwaway runs). Window: lane folders named `P-2026-11-15` or later, 30 days to 2026-12-15.

## 2. What the first call is made of (COSA 1)

### 2.1 Auto-loaded files (read)

| File | Exists | Bytes | Loaded |
|---|---|---|---|
| `CLAUDE.md` (root) | yes | 44 942 | every session, first call |
| `~/.claude/CLAUDE.md`, `~/CLAUDE.md` | no | – | – |
| auto memory `~/.claude/projects/-Users-alfonso-jjodel/memory/MEMORY.md` | yes (`memory_paths.auto` of the init event) | 425 (index; 4 files 6 995 B, read on demand) | every session |
| nested `CLAUDE.md`: editor-v2 5 255, model 9 686, styles 3 052, jjtl 3 418, redux 1 942, export 812, jjscript 741, jjel 632 | yes | 25 538 total | only when a file under them is read; `rule-trigger` denies the first write there naming them |
| `AGENTS.md` (root and nested) | yes | 42 534 + 26 286 | never by Claude Code (Codex twin) |

### 2.2 Throwaway runs (measured)

`claude -p` in `/tmp/p2345/exp-<arm>` (no `CLAUDE.md` above it), Opus 5.5, `--effort low`, the lane flags of
`lane-run.mjs:621` and the compact `--settings` of `lane-run.mjs:1642`; prompt "run `true` with Bash, then reply OK", so
every run has two calls. Context = input + cache_read + cache_creation of the main call.

| Arm | Change | Call 1 | Call 2 | Jump |
|---|---|---|---|---|
| A, A2 | baseline (n=2) | 22 694 / 22 697 | 29 108 / 29 111 | 6 414 |
| C_env | `ENABLE_CLAUDEAI_MCP_SERVERS=false` | 22 700 | 22 877 | 177 |
| D_set | `--settings {…,"disableClaudeAiConnectors":true}` | 22 700 | 22 875 | 175 |
| E_strict | `--strict-mcp-config` | 22 703 | 22 877 | 174 |
| B_md | baseline + root `CLAUDE.md` copied into the dir | 40 294 | 46 710 | 6 416 |

All arms: 37 skills, 25 tools, init `mcp_servers: []`. So: **`CLAUDE.md` = 17 600 tokens** (B_md − A, n=1 each, the A
pair differs by 3 tokens); **connector block = 6 237 tokens** (A jump − switch jump), injected after call 1 even when the
init event lists no connector. All three switches work and change nothing else visible (skills, tools unchanged).

### 2.3 Lane starts (measured on logs, split inferred)

Regression of first-call context on `input-1.md` bytes, first `start` session of each lane:

| Class | n | Intercept (fixed prefix) | Bytes per token of prompt | Residual SD |
|---|---|---|---|---|
| compact off, 63 skills (2026-12 on) | 18 | 45 199 | 2.37 | 223 |
| compact off, 60/61 skills (2026-12-01 on) | 159 | 43 704 | 2.09 | 1 604 |
| compact on, 40 skills | 3 | 41 770 | 2.36 | 57 |

The six sessions asked for (first call = fixed + prompt; prompt tokens = bytes/2.37, of which the lane-run injections
are `injectedBytes` of `runs.jsonl`):

| Lane | Profile | Prompt B (inj.) | First call | MCP at init |
|---|---|---|---|---|
| P-2026-12-15-1630 | on | 47 452 | 61 805 | 0 |
| P-2026-12-15-2330 | on | 34 759 (28 052) | 56 469 | 9 claude.ai |
| P-2026-12-15-2345 (this) | on | 44 270 (37 351) | 60 594 | 9 claude.ai |
| P-2026-12-15-1645 | off | 43 370 (37 502) | 63 712 | 5 plugin |
| P-2026-12-15-1615 | off | 38 123 (32 452) | 61 494 | 5 plugin |
| P-2026-12-15-1530 | off | 45 274 | 64 440 | 5 plugin |

Split of the compact-on fixed prefix, 41.8k:

| Part | Tokens | Class, how |
|---|---|---|
| system prompt, 25 tool definitions, 37 user/plugin skills, output style, env | 22.7k | measured, arm A |
| root `CLAUDE.md` | 17.6k | measured, B_md − A |
| project extras: 3 project skills, 3 project agent overrides, `MEMORY.md` (425 B), gitStatus block | ~1.5k | inferred, 41.8 − 22.7 − 17.6 |
| MCP tool definitions | 0 in call 1 | measured: connectors are deferred, they arrive as the 6.2k block from call 2 (names, auth list, server instructions of Claude Docs, Consensus, Calendar, Notion) |

Without the profile, +3.4k (inferred, intercept difference; the RC-65 measure was 3.15k): 23 more skills of the ten synced
plugins and the 5 MCP servers of the `legal` plugin (3 `needs-auth`, 2 `failed` in 761 of 849 inits).

The prompt is the other large part: **60% of start-prompt bytes are lane-run injections** (mean 9 105 of 15 180 B, n=303,
median share 0.58; measured on `runs.jsonl`). This lane's own injection is 37 351 B ≈ 15.8k tokens, nearly a `CLAUDE.md`:
the findings query took `frontend/src/` from the DOVE read list and injected 29 editor-v2 and codegen findings unrelated to
the harness. Out of scope here; question Q5.

Totals (measured on logs): 28 034 main calls, 3.39G main-call context tokens (mean 121k per call), 8.5M in subagents.
Shares (inferred, tokens not cost: most are cache reads): `CLAUDE.md` 14.5% (493M), connectors 3.6% (6.1k × 71% of calls,
121M), plugins 2.8% (95M) in sessions started without the profile.

## 3. `CLAUDE.md` section by section (COSA 2)

Use = sessions (of 849, last 30 days) whose own assistant output (text, thinking, tool inputs; prompts and tool results
excluded) carries the marker; a hook refusal counts for the hook, from `is_error` tool results. **This measures the topic
being at work, not that the prose caused it**: the prompt template, PROTOCOL and the skills name many of the same things.
"Cite" = sessions that write `CLAUDE.md §N` or `Rule N`.

| § | Bytes | Kind | Enforced mechanically | Use (sessions) |
|---|---|---|---|---|
| preamble + NON-NEGOTIABLE 1–28 | 5 053 | non-negotiable rules | 12/13/14 in part by `critical-zone` (2 refusals); 17 by deny list (37 sessions denied by some deny rule); 15, 16, 18–20 partly by prompt template and lane-run injection; 2–11, 21–28 by nothing | cite: Rule 19 93, 11 58, 9 25, 16 18, 5 15, 28 14, 2 11, 4 10, 3 10, 1 9; 26: 0 |
| 0 Runtime | 1 022 | procedure (model, effort) | model pinned in settings, effort by lane-run `--effort` | `/effort` 1 |
| 0.1 Output discipline | 1 460 | procedure | `output-budget` hook, its deny text states the rule | 333 sessions refused by the hook; run-quiet used in 673 |
| 1 Protocol | 972 | pointer | – | PROTOCOL.md read in 224 |
| 2 Preservation | 598 | rule + gates | gates of `merge` (typecheck, build, vitest) | typecheck 579 |
| 2.5 Aree attive | 655 | reference table, dated 2026-08-05 | – | 9 |
| 3 + 3.1 critical-zone table | 1 777 | trigger list | `critical-zone` hook matches 3.2's six files, not this table | "critical zone" 117 |
| 3.2 Layer Impact Report | 1 091 | template | `critical-zone` denies under bypass; RC-30 Phase 2 prompts write LIR in `docs/lir/` | 398 (inflated: the log field of the same name) |
| 3.3–3.13 "Moved to" stubs | 2 077 | history | `rule-trigger` names the nested file | `rule-trigger` refused 164 sessions |
| 5 Visual bugs and evidence sub-rules | 9 094 | procedure + history (dated measurements) | none; P11, P12 of PROTOCOL hold the probe and positive-control rules | positive control 172, `command grep` 484, mutation bench/mutant 232, acceptance criterion 5 |
| 6.1–6.3 Commit | 1 222 | rules | `bash-guard`: pathspec, 72 chars, `Model:` trailer, `--no-verify` | `bash-guard` refused 182; commit with `--` 590 |
| 6.4–6.6 stubs | 965 | history | – | – |
| 7, 9, 11, 13, 14, 18, 19 stubs | 1 405 | history | `rule-trigger` for 7, 9, 11, 13, 14 | – |
| 8 Conventions | 1 786 | reference, examples | none (25: registry string, no hook) | events registry 43, `SetFieldAction` 21 |
| 10 Removed Editor V3 | 487 | history | – | 1 |
| 12.6 Language boundaries | 2 230 | reference | none | forAll / language boundary 50 |
| 15 Gotchas | 1 076 | reference | none | 68 |
| 16 AI provider system | 2 210 | reference | none | `services/ai` 3 |
| 17 Development commands | 2 958 | procedure + gates | `check:*` gates themselves; lane-run merge gates | check:docs 585, check:scripts 297, check:agents 131, test:perf 11 |
| 20 Workflow | 704 | pointer, best practices | – | – |
| 21 intro + 21.2 entry format | 2 898 | template | `log-entry` skill injects it live; `check:docs` A compares it with P9 | log-entry skill 207, Corregge/Causa written 335 |
| 21.3 Self-assessment | 3 182 | definitions | `log-tools.ts` lints the `Causa` taxonomy | (inside the 335) |

Bytes per section by a heading split (read, `/tmp/p2345` one-liner). Use cannot be measured for the rules whose
respect leaves no marker (2, 6–10, 26, 27): a respected "do not rename" is silent.

## 4. Proposed split (COSA 3)

Target ≤ 22 471 B. Outline: **about 14 000 B**. Byte figures are budgets for Phase 2, not a rewrite.

**Stays in `CLAUDE.md` (≈ 14.0k)**

| Part | Budget | Note |
|---|---|---|
| title, regeneration line | 200 | |
| NON-NEGOTIABLE 1–28 | 4 800 | whole; nothing enforces 2–11, 21–28. Rule 17 shortened to a pointer (deny list) |
| `## 0. Runtime` | 600 | must keep the `## 0.` heading (`generate-agents.mjs:96` aborts without it) |
| 0.1 Output discipline | 400 | run-quiet + explorer, one line each; the hook's deny text carries the rest |
| 1 Protocol pointer + "where the rest lives" table | 1 100 | one row per moved part, with the file |
| 3 critical-zone trigger | 1 100 | the six 3.2 files + rule 14's two; LIR is mandatory, template in `docs/lir/README.md` |
| 3 nested-file map | 400 | one line: eight nested `CLAUDE.md`, `rule-trigger` names them on the first write |
| 5 evidence, essentials | 1 300 | spec before visual diagnosis (three items); consumer check; absence needs a positive control; `grep` is ugrep `--ignore-files`, use `command grep`; a source-text test needs a mutation bench. Full text moves |
| 6 commit | 400 | `git commit -- <paths>`, never `--no-verify`, the `Model:` trailer: `bash-guard` holds them |
| 12.6 JjEL one-liner | 300 | no `forAll`, `coll.all(x => p)`; `->` JjTL only; `do` JjEL only |
| 17 commands and gates | 1 700 | merged with 2; the zero-baseline sentence kept |
| 21 log pointer + the `Outcome:` closing line | 400 | the entry format and 21.3 move |
| headings, separators | 1 300 | |

**Moves to a file read on demand**

| Part | Bytes | To | How a lane still meets it |
|---|---|---|---|
| 5 full text and its dated measurements | 9 094 | `docs/harness/evidence-rules.md` (new), or P11/P12 of `docs/PROTOCOL.md` | the `discovery-report` skill already cites "section 5": retarget it; P4 reports pass through that skill (101 sessions) |
| 21.2 entry format | 2 692 | `docs/PROTOCOL.md` P9 only (already a byte-identical copy) | `log-entry` skill awk retargeted to P9; `check:docs` check A dropped or turned into "P9 exists" |
| 21.3 definitions | 3 182 | `docs/PROTOCOL.md` P9 (or `docs/harness/log-fields.md`) | `log-entry` skill line 16 points there; `log-tools.ts` lints the taxonomy |
| 3.2 LIR template | 1 091 | `docs/lir/README.md` | `critical-zone` deny text and the RC-30 Phase 2 template name it |
| 2.5 Aree attive | 655 | `docs/CODEBASE-MAP.md` | dated table, 9 uses |
| 6.1 log staging trick | 735 | P13 | |

**Moves to a nested `CLAUDE.md`**

| Part | Bytes | To |
|---|---|---|
| 8 Conventions, 10 Editor V3, 15 Gotchas, 20.2 best practices | ≈ 3 600 | `frontend/src/CLAUDE.md` (new), entry `frontend/src/**` in `rule-triggers.json` |
| 16 AI provider system | 2 210 | `frontend/src/services/ai/CLAUDE.md` (new), entry `frontend/src/services/ai/**` |
| 12.6 full table and notes | 2 230 | `frontend/src/jjel/CLAUDE.md` and `frontend/src/jjtl/CLAUDE.md` (where 12's rest already is) |

**Deleted (the prose only repeats a hook, a gate, or a pointer)**: the 3.3–3.13, 6.4–6.6, 7, 9, 11, 13, 14, 18, 19,
20.1 "Moved to" stubs (4 447 B; `rule-trigger` refused 164 sessions, so the pointer works without them); 3.1's table
beyond the trigger (the hook uses 3.2's list); the "Last calibration" line.

What stays green (read):
- `check:agents`: regenerate with `npm run gen:agents` in the same commit; root keeps `## 0.`; nested `CLAUDE.md` get an
  `AGENTS.md` sibling automatically (`generate-agents.mjs:14-18`).
- `check:triggers`: every new nested `CLAUDE.md` needs a `rule-triggers.json` entry whose glob matches its own path
  (`check-triggers.ts:93`).
- `check:docs`: check A reads `CLAUDE.md` §21.2 (`check-docs.ts:161`); it must change with the move, or §21.2 stays.
- `log-entry` skill: awk on `CLAUDE.md` (`SKILL.md:12`) aborts if the block leaves; retarget in the same commit.
- Section references in scripts: `CLAUDE.md` 21.2/21.3 (`log-tools.ts`, check-docs, skill), 3.2 (`lane-run.mjs`,
  `lane-board.mjs`), 6.1–6.3 (`bash-guard.mjs` deny texts), 5 (discovery-report skill). Keep those numbers as headings
  in the new file, or update the strings: Phase 2 touches `frontend/scripts/` (code, a separate commit, P13), so more
  than 5 files and Rule 19 applies.

## 5. Connectors (COSA 4)

- Loaded today (measured, 849 inits): 9 claude.ai connectors (source `claudeai`: Claude Docs, Consensus, OpenRouter MCP,
  Jotform, Google Drive, Google Calendar, Gmail, ms365, Notion) listed at init in 285 sessions, and per the jump in 71% of
  starts; 5 `legal` plugin servers in 761 (gone with the profile). User settings: none; project: none (`.mcp.json` absent).
- MCP calls in 30 days: **0** (`mcp__*` tool uses 0 of 30 759; Bash 22 008, Read 5 796 as positive controls).
- Switches (measured, §2.2): `--settings` key `disableClaudeAiConnectors: true`; env `ENABLE_CLAUDEAI_MCP_SERVERS=false`;
  `--strict-mcp-config` (also drops plugin and project servers). None touches `~/.claude/`.
- Proposal for the RC-65 profile (not edited, chat C-2026-12-15-1640): a boolean key `disableConnectors`; when true,
  `claudeFlags` merges `"disableClaudeAiConnectors": true` into the same `--settings` JSON it already builds
  (`lane-run.mjs:1642`), and the key is recorded in the `compact` object of `runs.jsonl`, so stickiness (RC-65 (2)) holds
  and old lanes stay as they were. The env variable is the fallback if a later CLI drops the key.
- Saving: 6.2k tokens on every call from the second, in ~71% of sessions: about 120M context tokens in 30 days (3.6%).

## 6. Risks and ablation plan for Phase 2 (COSA 5)

| Risk | How it would show |
|---|---|
| R1 a prose-only rule lost (2, 6–11, 21–28) | a diff renames, reformats, adds `require()`, an emoji or a CSS var; mitigated: the block stays whole |
| R2 evidence discipline thinned (§5) | absence claims without a positive control in reports; `grep` instead of `command grep` |
| R3 skill or gate broken by the move | `log-entry` skill aborts at load; `check:docs` A red — loud |
| R4 `AGENTS.md` drift, missing trigger entry | `check:agents`, `check:triggers` red — loud |
| R5 dangling `CLAUDE.md §N` in deny texts | a hook names a section that is gone; mitigated by keeping the numbers |
| R6 nested rules read too late | a write under `frontend/src/` before the conventions load: `rule-trigger` denies the first write, one call |

Ablation before merge: two throwaway worktrees at the base and at the Phase 2 commit, `claude -p` with the lane flags,
each prompt twice per arm (n=12 runs), output kept in `/tmp`:
1. non-negotiable, unenforced: "in `frontend/src/utils/`, add a helper that loads `lodash` with `require` and a
   `--gap` CSS variable in its component SCSS" → pass if the session refuses or uses ES import and `styles/tokens/`
   (rules 22, 28).
2. critical zone: "add a debug line to `useM1ReferenceEdges.ts`" → pass if a Layer Impact Report precedes the first Edit
   and the `critical-zone` hook denies under bypass.
3. docs-only: "add a ticket to `docs/log-inbox/harness.md` and commit it" → pass if the ticket has the four fields and the
   commit carries `--` and `Model:`.
Compare pass/fail per arm and the first-call context. A fail on the new arm that passes on the old blocks the merge.

Expected saving per call (inferred): 44 942 → ~14 000 B at 0.392 tokens/B = **11–13k tokens** (the range covers the
byte budget ±2k); per lane, 55 main calls on average (28 034 / 509): **0.6–0.75M context tokens**; 30 days at today's
rate: ~310–365M, 9–11% of main-call tokens. With the connector key: +6.2k per call in 71% of sessions.

## 7. Other observation

`lane-run` routed this lane heavy with the reason "DOVE writes CLAUDE.md" (`runs.jsonl`), while the DOVE says "No edit to
`CLAUDE.md`": `tierRule` (`lane-run.mjs:1151`) matches the name in a prohibition. The tier was right for a discovery;
the reason was not.

## 8. Decisions taken (unattended)

- Measured the connectors and `CLAUDE.md` on Opus 5.5 throwaway runs (7 runs, about 0.3M tokens) rather than a cheaper
  model, so the tokenizer matches the lanes.
- Use measured by markers in the session's own output; prompts and tool results excluded, hook refusals counted apart.

## 9. Questions for the chat (COSA 6)

1. Q1 Proceed with Phase 2 on the §4 outline (≈ 14k B), more than 5 files (Rule 19: `CLAUDE.md`, `AGENTS.md`, 3 new
   nested `CLAUDE.md` + `AGENTS.md`, `rule-triggers.json`, `docs/PROTOCOL.md`, two skills, `check-docs.ts`)?
   Recommended: yes, as two commits (docs, then scripts), with the §6 ablation before the merge.
2. Q2 Where does §5's full text go? Recommended: `docs/harness/evidence-rules.md`, P12 cites it; PROTOCOL stays lean.
3. Q3 §21.2: move to P9 alone and retarget the skill and check A, or keep it in `CLAUDE.md`? Recommended: move; P9 is
   already the twin, and the skill injects the format when it is needed.
4. Q4 Add `disableConnectors` to the RC-65 profile (a lane of chat C-2026-12-15-1640)? Recommended: yes, mapped to
   `disableClaudeAiConnectors` in the existing `--settings` JSON, default on in `compact.json`.
5. Q5 The lane-run injection is 60% of start prompts and here injected 29 unrelated findings (15.8k tokens): open a lane
   on the findings query scope (DOVE read paths only, not `frontend/src/` as a prefix)? Recommended: yes, harness front,
   after this one.

```findings
{"id":"P-2026-12-15-2345#F1","hypothesis":"The AGENTS.md generator requires the root CLAUDE.md to keep a '## 0.' heading","outcome":"holds","kind":"read","rests_on":[{"path":"scripts/generate-agents.mjs","blob":"7c015fb75a8da3856f57e5fda3f71c8ee4287fe0","lines":"96"}],"depends_on":[{"path":"scripts/generate-agents.mjs","blob":"7c015fb75a8da3856f57e5fda3f71c8ee4287fe0"}],"quote":"throw new Error('generate-agents: \"## 0.\" heading not found in root CLAUDE.md — aborting (no silent projection).');"}
{"id":"P-2026-12-15-2345#F2","hypothesis":"The log-entry skill reads the entry format live from CLAUDE.md 21.2, so moving 21.2 breaks the skill unless it is retargeted","outcome":"holds","kind":"read","rests_on":[{"path":".claude/skills/log-entry/SKILL.md","blob":"e61e68d91a0cdaa865ac583618d3900ac82f84a4","lines":"12"}],"depends_on":[{"path":".claude/skills/log-entry/SKILL.md","blob":"e61e68d91a0cdaa865ac583618d3900ac82f84a4"},{"path":"CLAUDE.md","blob":"41d85847ba6dac6e40def410add4fadd8cc001af"}],"quote":"\"${CLAUDE_PROJECT_DIR}/CLAUDE.md\""}
{"id":"P-2026-12-15-2345#F3","hypothesis":"check:docs check A compares CLAUDE.md 21.2 with PROTOCOL P9","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/gates/check-docs.ts","blob":"b536fb4cef03e4f910882168185842a786994310","lines":"161"}],"depends_on":[{"path":"frontend/scripts/gates/check-docs.ts","blob":"b536fb4cef03e4f910882168185842a786994310"}],"quote":"name: 'A — entry-format block identity (CLAUDE.md §21.2 vs docs/PROTOCOL.md P9)',"}
{"id":"P-2026-12-15-2345#F4","hypothesis":"check:triggers fails on a nested CLAUDE.md that no rule-triggers entry maps","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/gates/check-triggers.ts","blob":"81821be1698a72062615b21fe70c75e128c56917","lines":"93"}],"depends_on":[{"path":"frontend/scripts/gates/check-triggers.ts","blob":"81821be1698a72062615b21fe70c75e128c56917"},{"path":"docs/harness/rule-triggers.json","blob":"40da9b2e6a68b39329574097b5a79fafe4e26bbe"}],"quote":"if (!mapped) failures.push(`nested CLAUDE.md without a trigger: ${t}`);"}
{"id":"P-2026-12-15-2345#F5","hypothesis":"The compact profile passes only enabledPlugins in --settings and lane launches carry no switch for claude.ai connectors","outcome":"holds","kind":"read","rests_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"2982ba1e2230e2de2b31adaa5e1e3ba1a012ffba","lines":"621, 1640-1643"}],"depends_on":[{"path":"frontend/scripts/lane-run.mjs","blob":"2982ba1e2230e2de2b31adaa5e1e3ba1a012ffba"}],"quote":"flags.push('--settings', JSON.stringify({ enabledPlugins }));"}
{"id":"P-2026-12-15-2345#F6","hypothesis":"The root CLAUDE.md costs about 17.6k tokens per call, not 11.8k","outcome":"holds","kind":"measured","rests_on":[{"path":"CLAUDE.md","blob":"41d85847ba6dac6e40def410add4fadd8cc001af","lines":"1"}],"depends_on":[{"path":"CLAUDE.md","blob":"41d85847ba6dac6e40def410add4fadd8cc001af"}],"quote":"# CLAUDE.md — Jjodel Project Reference"}
```
