# Prompt: continue the DCN crossing example from the handoff of P-2026-11-28-1655

Prompt-ID: P-2026-11-28-2025
Chat: C-2026-11-27-2037
Request: https://claude.ai/code/session_01DQt9R74Kg6JUVh5k7wSJtf (Alfonso, 20:17: «riprendi e procedi, sulle decisioni decidi tu»)
Front: dcn
Lane: full (continuation of P-2026-11-28-1655)
Status: eseguito 2026-11-28 · lane full · 9ff329a9f · verifica visiva passata 2026-11-28

Worktree: `/Users/alfonso/jjodel-w-crossing`, branch `dcn-crossing`, a fresh session started by `lane-run`. Before anything else run `pwd` and `git branch --show-current`: if the answer is not `/Users/alfonso/jjodel-w-crossing` on `dcn-crossing`, stop with `Outcome: blocked`. Every reply opens with `[P-2026-11-28-2025 · session <id>]` and ends with an `Outcome:` line (P16). Run gates in the foreground, never as a background task. No push.

**Why a new Prompt-ID.** P-2026-11-28-1655 went through three sessions, each stopped by the context ceiling; the last one passed the lane's 90-minute limit, so `lane-run` cannot open a fourth session on it. This lane takes over its work and its closure. Its prompt, `docs/prompts/claude_2026-11-28_1655_prompt_dcn_crossing_fixture.md`, stays the specification: read it first, it is the COSA of this lane too.

**Context budget.** Read only what you need. Start from `~/.jjodel-lanes/P-2026-11-28-1655/handoff.md` (sections Decisions taken, Evidence, Remaining checks) and `handoff.diff`; do not re-read the drone fixture in full. If you approach the ceiling, update that handoff and stop with `Outcome: hard-stop` before it, not after.

## COSA

The worktree already holds the uncommitted work of 1655: `frontend/scripts/probe/dcn-crossing-fixture.ts` (34/0 on its last run) and `frontend/scripts/probe/dcn-crossing-probe.ts` (17/19 on its only complete run, two causes fixed since and not yet re-checked). Both exports were written from the 34/0 run.

1. **Spec amendment 6** (`docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md` §7, committed as `b8624ea3d`). `TrafficLight` gets static `breakDown()` with body `self.fault := true` and `repair()` with body `self.fault := false`, no precondition; `Intersection` gets `toggleNight()` with body `self.night := not self.night`. Add them to the fixture, re-run it, re-write both exports. W1..W6 must stay clean.
2. **ψ3 in a real run.** Drive ψ3 with a `breakDown()` invocation on a green light in the run; the hand-set state and its finding go away.
3. **Finish the probe**: K-8 after the ψ2 box was moved, the object level in its own page, the normal run, the ψ2 hit with its step, ψ3, the φ1 demo, the scenario round trip. If ψ1 (k = 4) fires in the normal run, report it as a model finding with the trace; do not change k.
4. **Crops** under `~/.jjodel-lanes/P-2026-11-28-2025/crops/`, light theme: the whole class diagram; the object diagram during the normal run with one light green; the ψ2 hit with the watch visible. Check the class diagram for overlapping association labels between `Intersection` and `TrafficLight` and for a stray edge stub next to the Aspect box; fix them in the fixture layout if they are there.
5. **Non-regression**: drone fixture 40/0, `dcn-class-viewpoint-probe.ts` 14/0.

The machine was overloaded this afternoon. Check `uptime` before each browser run; if the 1-minute load is above 40, wait and retry rather than burn a run. One dev server at a time, on a free 30xx port other than 3000, 3001, 3003, 3005.

## Gates

typecheck:scripts, check:docs, check:agents, check:scripts, check:addonly. No file under `frontend/src/` changes, so full vitest and build are not needed; if you find that one must change, stop and report.

## Hard stop

Commits, each with its own `git add <files>`: the fixture and the probe; then one docs commit with the log entries of both 1655 and this lane in `docs/log-inbox/dcn.md`. Then stop with `Outcome: hard-stop` and a report: shas, probe table with the final `n/m`, the ψ2 step, the ψ3 run, the scenario round trip, crop paths, gate table. Wait for the GO: the Status flips of 1655 and of this prompt come after Alfonso has seen the crops.

## RIFERIMENTI

`docs/prompts/claude_2026-11-28_1655_prompt_dcn_crossing_fixture.md`; `docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md` (§7 first); `docs/discovery/discovery_2026-11-28_dcn_crossing_example.md`; `~/.jjodel-lanes/P-2026-11-28-1655/handoff.md` and `handoff.diff`.
