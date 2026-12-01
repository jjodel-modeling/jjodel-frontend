# Object layer: discovery for the OL-Core back end and the simulator front end

Prompt-ID: P-2026-11-27-1430
Chat: C-2026-11-27-1430
Status: eseguito 2026-11-27 · lane full · 9c3ae99bb · hard stop after discovery, closure by the chat (context ceiling)
Lane: full (discovery opening a new front; reads simulator internals, touches no code)
Depends: none
Request: https://claude.ai/code/session_01DQt9R6Nqck63bNfjwzaS2Q
Front: object-layer

## COSA

Phase 1 only, read-only. The design note `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` (read it first, in full) defines an object layer over nuXmv: a kernel OL-Core held as a TypeScript IR `OlProgram` (§9.2), one back end from `OlProgram` to `.smv` text (§4), and front ends that produce an `OlProgram` (§9.3). Decisions R-OL-1 (step modes Interleave and Sync) and R-OL-2 (extension as a guarded contribution) are in `docs/decisions.md`. A hand-translation pilot checked in nuXmv 2.2.0 is in `docs/pilots/nuxmv-object-layer/`.

This discovery measures what the first two slices need: the back end, and front end C, which reads a run's `CompiledNet` plus the guard and action expressions of its sites. It does not design them again: where a finding contradicts the note, report the contradiction and the evidence, and leave the note unchanged.

Answer each item with `file:line` evidence.

- **D1. CompiledNet and sites.** For every field of `CompiledNet` (`frontend/src/model/simulation/netTypes.ts`), whether front end C needs it and how it maps to OL-Core. How a guard site and an action site become a JjEL AST: which module reads the expression text from the model (`guardEvaluator.ts`, `actionEvaluator.ts`, `guardContext.ts`), whether a pure function can return the AST of a site without running the evaluator, and what the parse entry point is.
- **D2. Events.** Triggers, the discard step and ε (R-SIM-16) in `netStep.ts`: what the step does when an event is not accepted, and what that requires in the `.smv` (an event `IVAR`, a discard branch). Event attributes `event.a` (R-SIM-144).
- **D3. Beyond the kernel.** `else` guards (R-SIM-25), inhibitors, weights, the bound and the unsafe halt (R-SIM-23), the five run states (R-SIM-29), terminal and accepting places. For each, where the step handles it and whether the absorbing `halted` of Q13 reproduces the simulator exactly.
- **D4. State attributes.** Stored and derived attributes (R-SIM-19, R-SIM-73..75), their domains (boolean, enum, range, word with widths, R-BV-8), `model.[i]`, and why `node.[x]` stays out (R-SIM-18). What becomes `VAR`, `DEFINE` or `FROZENVAR`.
- **D5. bvToSmv.** Which fragment of the guard core it already prints (negation, and, or, comparisons, range arithmetic) and what is missing; how the `SmvLeaves` hook would name `self.[x]`, `self.target.[visits]`, `model.[i]` and frozen navigations as flat variables.
- **D6. DCN nucleus.** What `frontend/src/model/simulation/dcn/` compiles to (a `CompiledNet` or another type), where Interleave and Sync are decided, how monitors and the tick enter the step. Check the mapping table of note §9.4 against the code.
- **D7. Parity oracle.** The step's signature, the selector policies (Ask, Random, `simRandom.ts`), and whether scenarios (`scenarioCodec.ts`, R-SIM-137..141) give a state sequence that can be replayed against a nuXmv trace. Name the smallest harness that compares one simulator run with one nuXmv trace.
- **D8. Running nuXmv.** nuXmv 2.2.0 is installed at `~/.local/bin/nuXmv`. Find how `npm run oracle:bv` drives Verilator (R-BV-10) and say whether the same pattern serves an `oracle:smv` script, run outside the normal suite.
- **D9. SyncRTL.** What the generator in `frontend/src/codegen/engine/__tests__/fixtures/generator-smv.json` prints, which step semantics it encodes, and where its metamodel lives. Short: it is a later oracle, not this lane's subject.
- **D10. Placement.** Whether `frontend/src/model/objectLayer/` is free, and a global grep for every identifier the note introduces (`OlProgram`, `OlClass`, `OlOperation`, `OlObject`, `objectLayer`) before anyone uses it. Use `command grep` where flags matter (CLAUDE.md §5).
- **D11. Cases.** Where the Petri demo and the microwave exist as files (repo fixtures, `docs/`, or outside the repo), and which existing test fixtures compile through `netCompile.ts` today.

## DOVE

Read-only everywhere. Start from: the note and the pilot above; `docs/spec/claude_spec_2026-09-13_computational_model.md`; `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md`; `frontend/src/model/simulation/` (`netTypes.ts`, `netCompile.ts`, `netStep.ts`, `guardEvaluator.ts`, `guardContext.ts`, `actionEvaluator.ts`, `derivedEvaluator.ts`, `stateAttributesCodec.ts`, `bvToSmv.ts`, `scenarioCodec.ts`, `simRandom.ts`, `dcn/`); the codegen fixture of D9; the rows R-SIM, R-BV, R-DCN and R-OL of `docs/decisions.md`. Paths cited here are claims: verify each before relying on it (CLAUDE.md rule 15).

The lane writes exactly three things: the discovery report, its log-inbox entry, and the `Status` line of this file. No code, no test, no change to the note or to `docs/decisions.md`.

The simulator front (R-SIM) belongs to another chat. This lane reads its code and changes nothing there.

## COME

- Write the report to `docs/discovery/discovery_2026-11-27_object_layer_backend_and_simulator_frontend.md`, with: objective; files read, with full paths; findings D1 to D11; the file list proposed for Phase 2, split into slices (back end on fixtures; front end C for the Petri nucleus; front end C for the DCN nucleus; the `oracle:smv` script), each slice with the files it creates and the existing files it would touch; risks; a recommended answer to each of Q2, Q3, Q5, Q8, Q9, Q11, Q12 and Q13 of note §8; then «Decisions taken (unattended)» and «Decisions awaiting Alfonso». The phase is not complete until the file is written (P4).
- Hard stop after the report. Do not cascade into Phase 2: the Phase 2 prompts are written by the chat from the report.
- If a cited path does not exist, record it and continue with the rest; stop only if the note itself is missing.

## Lane discipline

- No background tasks. The `explorer` subagent is allowed for broad searches; bounded output otherwise (CLAUDE.md §0.1).
- One docs-only commit at the end: `git add` the report, the inbox entry and this file only.
- Commit message: `docs(object-layer): discovery for the back end and the simulator front end (P-2026-11-27-1430)`
- Log entry in `docs/log-inbox/object-layer.md` with the `log-entry` skill; flip `Status` in this file in the same commit.
- Final line of the last message: `Outcome: hard-stop`.
