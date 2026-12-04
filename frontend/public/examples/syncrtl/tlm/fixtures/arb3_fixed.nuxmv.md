# arb3_fixed: nuXmv verdicts, coverage and counterexamples

From `arb3_fixed.traces.log`. 85 traces (45 counterexamples, 40 simulations), 1143 cycles replayed by `tb_arb3_fixed_nuxmv.sv`.

## Verdicts

- mutex (Requirement:mutex): holds
- no_spurious_grant (Requirement:no_spurious_grant): holds
- priority (Requirement:priority): holds
- bounded_wait_cpu (Requirement:bounded_wait_cpu): holds
- bounded_wait_dma (Requirement:bounded_wait_dma): FAILS
- bounded_wait_io (Requirement:bounded_wait_io): FAILS

## Coverage (trap properties)

43 of 57 values reached. Never reachable, proved by nuXmv: wait_cpu = 2, wait_cpu = 3, wait_cpu = 4, wait_cpu = 5, wait_cpu = 6, wait_cpu = 7, wait_cpu = 8, wait_cpu = 9, wait_cpu = 10, wait_cpu = 11, wait_cpu = 12, wait_cpu = 13, wait_cpu = 14, wait_cpu = 15.

## Counterexamples, in the names of the high-level model

### bounded_wait_dma (Requirement:bounded_wait_dma)

- cycle 1: inputs not 0: req_cpu [Requester:cpu], req_dma [Requester:dma]
- cycle 2: now grant_cpu_r = 1 [Requester:cpu], wait_cpu = 1 [Requirement:bounded_wait_cpu], wait_dma = 1 [Requirement:bounded_wait_dma]; inputs not 0: req_cpu [Requester:cpu], req_dma [Requester:dma]
- cycle 3: now wait_cpu = 0 [Requirement:bounded_wait_cpu], wait_dma = 2 [Requirement:bounded_wait_dma]; inputs not 0: req_cpu [Requester:cpu], req_dma [Requester:dma]
- cycle 4: now wait_dma = 3 [Requirement:bounded_wait_dma]; inputs not 0: req_cpu [Requester:cpu], req_dma [Requester:dma]
- cycle 5: now wait_dma = 4 [Requirement:bounded_wait_dma]

### bounded_wait_io (Requirement:bounded_wait_io)

- cycle 1: inputs not 0: req_cpu [Requester:cpu], req_dma [Requester:dma], req_io [Requester:io]
- cycle 2: now grant_cpu_r = 1 [Requester:cpu], wait_cpu = 1 [Requirement:bounded_wait_cpu], wait_dma = 1 [Requirement:bounded_wait_dma], wait_io = 1 [Requirement:bounded_wait_io]; inputs not 0: req_dma [Requester:dma], req_io [Requester:io]
- cycle 3: now grant_cpu_r = 0 [Requester:cpu], grant_dma_r = 1 [Requester:dma], wait_cpu = 0 [Requirement:bounded_wait_cpu], wait_dma = 2 [Requirement:bounded_wait_dma], wait_io = 2 [Requirement:bounded_wait_io]; inputs not 0: req_dma [Requester:dma], req_io [Requester:io]
- cycle 4: now wait_dma = 0 [Requirement:bounded_wait_dma], wait_io = 3 [Requirement:bounded_wait_io]; inputs not 0: req_cpu [Requester:cpu], req_io [Requester:io]
- cycle 5: now grant_cpu_r = 1 [Requester:cpu], grant_dma_r = 0 [Requester:dma], wait_cpu = 1 [Requirement:bounded_wait_cpu], wait_io = 4 [Requirement:bounded_wait_io]

