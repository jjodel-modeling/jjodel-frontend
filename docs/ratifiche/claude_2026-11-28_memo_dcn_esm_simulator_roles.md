# Memo: two simulation roles requested by `dcn_to_esm`

From: project chat C-2026-11-28-1305 (front `dcn`, transformation `dcn_to_esm`). To: the owner chat of the
simulator front. Date: 2026-11-28. Basis: R-DCN-53, discovery
`docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md` §4 (rows M1 and M4) and §8.6.

`dcn_to_esm` generates, from a DCN model with an object diagram, an extended state machine meant to be
bisimilar to the DCN nucleus in Interleave mode. Two needs fall in the simulator's domain.

1. **Variables declared by the model.** Today the variables of an extended state machine are state-attribute
   records of the STC (R-SIM-19, R-SIM-94), one set per metamodel. A generated machine has variables per object
   of the source (the drone's `battery`, the wind sensor's `speed`), so they must live in the M1 model. Proposal:
   a dedicated metamodel for generated machines with a `Variable` metaclass (name, domain: boolean, enum or
   integer range, initial value), and a new role of the simulation STC that reads model-level variables into σ
   beside the declared ones. DemoESM stays unchanged.
2. **A state that halts the run.** The DCN nucleus halts with `unclassified` and keeps σ. In the Petri nucleus a
   run terminates only when every marked place is final (`netStep.ts:77-90`); one machine in a Terminal state
   does not stop it. Proposal: an ESM role whose states halt the run when marked, with the semantics of the
   activity final of R-SIM-53.

Nothing here changes the step or the compiled net. The front `dcn` will not implement either role before the
simulator front ratifies or amends this memo.
