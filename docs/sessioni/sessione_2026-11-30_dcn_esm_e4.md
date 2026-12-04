# Session 2026-11-30 (evening): dcn_to_esm runs on the drone

Chat C-2026-11-28-1305 (session https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6), front `dcn`, 2026-11-30
21:55 to 23:50 (Rome). Continues `docs/sessioni/sessione_2026-11-30_dcn_esm.md`. `/lane auto` from 22:21 («ok in
/lane auto»), to the end from 23:01 («procedi in /lane auto fino alla fine»).

## State at the end

- Trunk `alfonso-frontend-jjtl` with three merges of this evening, nothing pushed by the chat:
  - `dcn-esm-e3` (P-2026-11-30-2156): merge `d832247e5`, close `62292baef`. GeneratedESM target and the ranged drone.
  - `jjtl-unique-cycle` (P-2026-11-30-2242): merge `99d2c95d4`, close `35ef8fde8`. JjTL executor fix.
  - `dcn-esm-e4` (P-2026-11-30-2318): merge `b549221c3`, then its Status flip. The transformation itself.
- `dcn_to_esm` exists and runs: `frontend/src/model/dcn/dcnToEsmBuiltins.ts` (planner result to host builtins),
  `frontend/scripts/probe/dcn_to_esm.jjtl`, probe `frontend/scripts/probe/dcn-to-esm-probe.ts`.
- Worktrees `jjodel-w-dcnesm3`, `jjodel-w-jjtluniq`, `jjodel-w-dcnesm4` removed; branches kept; their `.agent-logs`
  (with the e4 plan cache `e4plan.json`) archived in `~/.jjodel-lanes/agent-logs-archive/`.

## Decisions

- Alfonso 21:55: merge e3 and launch e4 (the `.jjtl`).
- Alfonso 22:21, on the e4 lane's recommendation: the `unique` cycle fix goes in a separate JjTL lane, then e4 resumes
  on top of it with the `.jjtl` unchanged. Semantics now in SPEC §5.3: a `unique` (called or lazy) rule creates and
  registers its target before its bindings run, so cycles through `unique` rules terminate and a binding may see a
  partly filled target (create-then-bind, as ATL does). Non-`unique` recursion still stops at depth 256.

## Results (e4 probe, live planner, ranged drone)

- Counts equal the planner: 6 machines; Mode 6 states and 11 transitions; Alert 4 and 0; each of 4 sensors 1 state
  and 2 self-loops; 12 variables, 12 events.
- 19 guards strict-parse, all effects parse, no `self` left: each guard and effect is translated by one `translate`
  call in the `.jjtl` (R-DCN-56). Example: Mode Charging to Charging on `tick`, `model.[dji_distance] == 0 and
  model.[dji_speed] == 0 and model.[dji_battery] + 1 < 100 and not (...)`; sensor self-loop `temp_injectFailure`,
  guard `true`, effect `model.[temp_status] := "Fault"`.
- Trace: 64 links for 64 generated elements, each from a DCN element.
- The generated model conforms and compiles in the ESM profile; Reset gives Mode Charging, Alert Safe; one Tick on
  both nuclei ends in Charging/Safe with battery 81.
- Planner run about 81 s on the drone.

## Lanes

| Lane | Prompt-ID | Commits | Result |
|---|---|---|---|
| Merge e3 | P-2026-11-30-2156 | `f6576cb07`, `d832247e5`, `62292baef` | GO 22:33, smoke 200 |
| e4 `dcn_to_esm.jjtl` | P-2026-11-30-2200 | `18fc7788d` (prompt), `5c4233502`, `724d05565`, `9ad75b1cf` | two ceiling stops, one question (unique cycle) |
| `unique` cycle fix | P-2026-11-30-2225 | `ddd0c4188`, `fb5358144`, `dd19dfd5b`, `54b853a6d`, `8b1511053` (Status by the chat) | 10 new tests, 966/966 jjtl |
| Merge fix | P-2026-11-30-2242 | `cae95042a`, `99d2c95d4`, `35ef8fde8` | GO 23:13 |
| Merge e4 | P-2026-11-30-2318 | `2f4d7e3b8`, `b549221c3`, flip | GO 23:43 |

## Open items and tickets

1. Conformance in the probe is a structural check written in the probe, not the app's `validateConformance` (needs
   the store). The bisimulation check covers one Tick only: (f) the trace oracle has to replace both.
2. A target descriptor must list inherited features in `allAttributes`/`allReferences`, otherwise a containment
   inherited from a superclass (`Initial.transitions`) is not treated as one and its targets land at the model root
   with no warning. Ticket in the e4 log entry; worth a warning in the executor.
3. Probe (c) of e3 reads `~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel` (env `DCN_FILE`); no tsconfig covers
   `scripts/probe/`.
4. Load-sensitive tests (Chromium teardown, 50 ms timing budget) went red in every merge at load 50 to 250 and passed
   alone.

## Next

1. e5: classification-sequence preview on the generated machines.
2. (f) Trace oracle: run DCN and generated ESM side by side over scenarios and compare classifications step by step
   through the trace; this is the paper's evaluation core.
3. ATL Zoo pilot: Cohen's kappa when `rater2_sheet.csv` comes back.
4. Push of the trunk (Alfonso).

## Lessons

- A prompt committed in the lane's own worktree is a branch prompt: `lane-run merge` refuses it until it carries a
  `Status: eseguito ...` line. Commit prompts on the trunk when no merge holds it, or add the line before the merge.
- A transformation lane that discovers an executor gap should stop and say so; splitting the fix into its own lane
  cost about 25 minutes and gave a citable semantic change with its own tests.
- With other chats' merges the load reached 250; launching merges only under 20 kept them from timing out.
