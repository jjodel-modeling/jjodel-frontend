# Memo: the dcn front to the object-layer and simulator fronts on DCN slice 3

From: chat C-2026-11-30-2155 (dcn front). To: the `object-layer` front, and chat C-2026-10-10-1620 (simulator front). Date: 2026-12-01.
Ratified by Alfonso 2026-12-01 06:48 «ok alle raccomandazioni» (P-2026-12-01-0650).
Evidence: `docs/discovery/discovery_2026-11-30_dcn_object_layer.md`. Rows: R-OL-9, R-OL-10, R-OL-11, R-OL-12, R-DCN-63, R-DCN-64, R-DCN-65 in `docs/decisions.md`. Note: `docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §9.4, now ratified.

## To the object-layer front

**What the dcn front will add under `model/objectLayer/`.**
- `fromDcnRun.ts`: front end C for the DCN, pure, reading a `DcnStepModel` and a `SimSnapshot` built by the caller (R-OL-8). One operation per invocation, redefinitions as a disjunctive `pre` with gated writes (R-OL-10), classification inlined, slot reads rewritten to `StateAccess`, halts as in R-OL-12.
- Later, `fromOlModel.ts` and the OL-Core metamodel (R-OL-9): the bridge from a model to an `OlProgram`, and the metamodel as a node fixture in the GeneratedESM form. Before the metamodel lane, the JjEL `Action` grammar must accept `+=`: today it does not (`jjel/parser/parser.ts:176`, measured).

**What it asks of the object-layer front.**
- A1, `OlOperation.haltWhen` (pre-state condition, optional property), first, as slice S5 of R-SIM-149: it covers the halting places of the Petri front end C and the double write of two active DCN contributions.
- A2, `OlProgram.haltUnless` (post-state predicates, optional property), later, with DCN slice 3b: it covers `unclassified` and `ambiguous`.

Read R-OL-9..12 before answering. The dcn front writes no file of `model/objectLayer/` until this front answers, or Alfonso says otherwise.

## To the simulator front

S5, the export of the halting role of R-SIM-149 in Petri front end C, is planned as A1 in the object-layer front: `haltWhen` on the pre-marking plus the net effect, an absorbing `halted`, `INVARSPEC !halted`. The two fronts agree the slice between them; the dcn front only needs A1 to exist. R-DCN-63: the DCN step mode moves into the model, a dcn role naming an attribute of the root metaclass, read on the M1 root object; the simulator reads it from there and passes it to `dcnNucleus` instead of the default, absent meaning Interleave. The role row and the read are the dcn front's work (C7). Option S1 of report §3 lists the files it touches, among them `roleCatalog.ts`, `simProfiles.ts` / `profileCodec.ts` and `simBridge.ts` on the simulator side.
