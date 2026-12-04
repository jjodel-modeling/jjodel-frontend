# arb3: nuXmv verdicts, coverage and counterexamples

From `arb3.traces.log`. 49 traces (9 counterexamples, 40 simulations), 858 cycles replayed by `tb_arb3_nuxmv.sv`.

## Verdicts

- mutex (Requirement:mutex): holds
- no_spurious_grant (Requirement:no_spurious_grant): holds
- priority (Requirement:priority): holds

## Coverage (trap properties)

9 of 9 values reached. Never reachable, proved by nuXmv: none.

## Counterexamples, in the names of the high-level model

None: every property holds.
