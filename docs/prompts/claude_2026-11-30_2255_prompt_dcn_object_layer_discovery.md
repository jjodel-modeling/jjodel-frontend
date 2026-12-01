# DCN to nuXmv through the object layer: discovery (slice 3 of OL, step mode as a model property, JjTL form)

Prompt-ID: P-2026-11-30-2255
Chat: C-2026-11-30-2155
Front: dcn
Lane: discovery (read-only; one report; no source change)
Status: eseguito 2026-11-30 · discovery · 0ab0c02a6 · questions 1-10 open for Alfonso
Request: Alfonso, chat C-2026-11-30-2155, 2026-11-30 22:53: «va bene la 2, poi però voglio anche la trasformazione JjTL»; 23:00: the JjTL form targets an OL-Core metamodel with a bridge to `OlProgram`. Route 2: DCN reaches nuXmv through the object layer (OL-Core, `frontend/src/model/objectLayer/`), not through a dedicated `dcnToSmv.ts` and not through `dcn_to_esm`. The TypeScript front end comes first; a JjTL form of the same mapping comes after it.
Protocollo: docs/PROTOCOL.md — clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-dcnol`, branch `dcn-ol-disc`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-11-30-2255 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 45 minutes. Read-only: no edit outside the
report and the closure files. Grep and read the parts you need, never cat whole large files. If the session nears its
context ceiling, write the handoff with the six headings `## Task`, `## Scope`, `## Decisions taken`, `## Evidence`,
`## Current diff`, `## Remaining checks`. No push, no merge.

## Discovery report (mandatory)

Save the report at `docs/discovery/discovery_2026-11-30_dcn_object_layer.md`. Minimum content: goal, every file read
with its full path, findings per question below with file:line evidence, dependencies and risks, open questions for
Alfonso each with a `Recommended:` line. The hard stop of this lane is not complete until the report is written and
committed.

## WHAT

The object layer has a kernel (OL-Core, `olTypes.ts`), a back end (`olToSmv.ts`, `olExprToSmv.ts`), and front end C
for the Petri nucleus only (`fromCompiledNet.ts`). Its design note
`docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` maps DCN onto OL-Core in §9.4 (a table, not yet ratified)
and orders the DCN through front end C after the Petri one (§9.5). Ticket C7 in `docs/log-inbox/object-layer.md`
(2026-11-27) says the DCN step mode is a run parameter, never Sync from the bridge (`dcnStep.ts:227`,
`simBridge.ts:868`), while R-OL-1 needs it declared by the model. Find what slice 3 needs, so that the chat can write
the implementation prompts and Alfonso can ratify §9.4.

## Questions

Q1. **§9.4 against the code.** For each row of the table, say whether the trunk supports it as written, with
evidence: static class, attribute and operation; dynamic class folded into the static class (dormant slots, R-DCN-3);
classification as a `DEFINE`; redefinition as a guarded contribution (R-OL-2) against how `dcnStep.ts` and the
compiler (`model/simulation/dcn/dcnCompile.ts`) apply it; monitors on the tick input; Interleave and Sync; W6;
`Integer` not exported (R-DCN-6). Name every row that the code contradicts or that the table omits (coherence
verdicts, ψ properties, `halted` and the R-SIM-149 halting role, enumerations as string literals of R-DCN-60, the
R-DCN-54 qualification of bare names).

Q2. **Front end C for DCN.** Does `compileModelRun` give a DCN run in a shape `fromCompiledNet.ts` can read, or does
DCN need its own front-end function in `model/objectLayer/`? List what would be shared with the Petri path and what
would be new. Which OL-Core features the DCN path is the first to exercise (the Sync translation, `replaces`,
inheritance of operations): for each, does the back end have a test today?

Q3. **Step mode as a property of the model (C7).** Where could the mode live so that the simulator and the exporter
read the same value: an attribute of the model root, an STC role, a property of the DCN metamodel? Read R-DCN-22 and
R-DCN-52 in `docs/decisions.md` and the DCN metamodel. Give the options with their cost and which files each touches;
flag any that touches the critical zone (`useJjomSync.ts`, `portDistribution.ts`, `viewpoint/ir/`).

Q4. **Halting and S5.** The simulator front waits for S5 (`.smv` halt mapping, R-SIM-149) with the exporter owner;
see `docs/ratifiche/claude_2026-11-29_memo_simulator_answer_dcn_roles.md` and §10.2 of the note. Say whether
R-OL-5's absorbing `halted` already covers the DCN halting role or what is missing.

Q5. **First case and oracle.** Is the ranged drone copy of R-DCN-62 (from the `dcn_to_esm` lanes, check whether it is
on the trunk) the right first model? What would the parity oracle compare (the simulator's runs against nuXmv
traces, as `oracle:smv` does for Petri), and is the state space plausible for nuXmv with those ranges?

Q6. **The JjTL form (after the TypeScript front end).** Alfonso chose (2026-11-30 23:00) an OL-Core metamodel in
Jjodel as the JjTL target, plus a bridge from a conforming model to `OlProgram` for the back end. This amends §9.2 of
the note («no user-facing metamodel»); there is still no concrete syntax beyond what Jjodel gives any metamodel. Do
not argue the choice; scope it:
- the metamodel: which metaclasses and features mirror `olTypes.ts` (program, class, attribute and domain, object,
  operation with guard, effects `:=` and `+=`, `replaces`, inputs and events, step mode, properties), and how guards
  and effects are stored (features typed `Expression`/`Action`, as `dcn_to_esm` does, so that `translate` and the
  trace apply);
- where it lives (a library metamodel shipped with Jjodel, as the DCN metamodel is? check how DCN and the ESM target
  of P-2026-11-30-2135 are shipped) and which file would hold the bridge (`model/objectLayer/fromOlModel.ts` or
  similar; name only, nothing written);
- whether a print from `OlProgram` back to a model is worth having, so that the TypeScript front end gives the
  oracle: `dcn_to_ol.jjtl` and the TypeScript front end must yield the same `OlProgram` on the same input;
- what the `.jjtl` can reuse from `dcn_to_esm` (`dcnToEsm.ts` as planner through host builtins, R-DCN-55; the
  qualification of R-DCN-54 before `translate`) and what it cannot;
- the draft text of an R- row recording the choice and the amendment of §9.2, for the chat to register.

## Scope limits

Read-only. Do not touch `model/objectLayer/`, `model/simulation/`, `jjtl/` or any `docs/` file other than the report
and the closure files. The files of `model/objectLayer/` belong to the `object-layer` front, those of `dcnToEsm.ts`
to chat C-2026-11-28-1305: if a finding concerns them, write it in the report as a note for that front.

## Closure

Commit the report alone, `docs: discovery DCN to nuXmv through the object layer (P-2026-11-30-2255)`
(`git add docs/discovery/discovery_2026-11-30_dcn_object_layer.md`). Log entry per P16, front `dcn`. The Status flip
belongs to the closure commit after the chat's GO. Final message: one paragraph per question with the recommendation,
then the list of questions for Alfonso.

## REFERENCES

- `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §3, §4, §9, §10
- `docs/sessioni/sessione_2026-11-27_object-layer.md`; `docs/log-inbox/object-layer.md` (ticket C7)
- R-OL-1..8, R-DCN-3, R-DCN-6, R-DCN-22, R-DCN-52, R-DCN-54, R-DCN-55, R-DCN-60, R-DCN-62, R-SIM-149 in `docs/decisions.md`
- `frontend/src/model/objectLayer/fromCompiledNet.ts`, `olTypes.ts`, `olToSmv.ts`
- `frontend/src/model/simulation/dcn/dcnCompile.ts`, `dcnStep.ts`; `frontend/src/components/editor-v2/sim/simBridge.ts`
