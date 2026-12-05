# arb3_rr: nuXmv verdicts, coverage and counterexamples

From `arb3_rr.traces.log`. 65 traces (25 counterexamples, 40 simulations), 904 cycles replayed by `tb_arb3_rr_nuxmv.sv`.

## Verdicts

- mutex (Requirement:mutex): holds
- no_spurious_grant (Requirement:no_spurious_grant): holds
- priority (Requirement:priority): FAILS
- bounded_wait_cpu (Requirement:bounded_wait_cpu): holds
- bounded_wait_dma (Requirement:bounded_wait_dma): holds
- bounded_wait_io (Requirement:bounded_wait_io): holds

## Coverage (trap properties)

24 of 61 values reached. Never reachable, proved by nuXmv: last = 3, wait_cpu = 4, wait_cpu = 5, wait_cpu = 6, wait_cpu = 7, wait_cpu = 8, wait_cpu = 9, wait_cpu = 10, wait_cpu = 11, wait_cpu = 12, wait_cpu = 13, wait_cpu = 14, wait_cpu = 15, wait_dma = 4, wait_dma = 5, wait_dma = 6, wait_dma = 7, wait_dma = 8, wait_dma = 9, wait_dma = 10, wait_dma = 11, wait_dma = 12, wait_dma = 13, wait_dma = 14, wait_dma = 15, wait_io = 4, wait_io = 5, wait_io = 6, wait_io = 7, wait_io = 8, wait_io = 9, wait_io = 10, wait_io = 11, wait_io = 12, wait_io = 13, wait_io = 14, wait_io = 15.

## Counterexamples, in the names of the high-level model

### priority (Requirement:priority)

- cycle 1: inputs not 0: req_cpu [Requester:cpu], req_dma [Requester:dma], req_io [Requester:io]
- cycle 2: now grant_cpu_r = 1 [Requester:cpu], last = 0 [Arbiter.policy:ROUND_ROBIN], wait_cpu = 1 [Requirement:bounded_wait_cpu], wait_dma = 1 [Requirement:bounded_wait_dma], wait_io = 1 [Requirement:bounded_wait_io]; inputs not 0: req_cpu [Requester:cpu], req_dma [Requester:dma], req_io [Requester:io]
- cycle 3: now grant_cpu_r = 0 [Requester:cpu], grant_dma_r = 1 [Requester:dma], last = 1 [Arbiter.policy:ROUND_ROBIN], wait_cpu = 0 [Requirement:bounded_wait_cpu], wait_dma = 2 [Requirement:bounded_wait_dma], wait_io = 2 [Requirement:bounded_wait_io]; inputs not 0: req_cpu [Requester:cpu], req_dma [Requester:dma]
- cycle 4: now grant_cpu_r = 1 [Requester:cpu], grant_dma_r = 0 [Requester:dma], last = 0 [Arbiter.policy:ROUND_ROBIN], wait_cpu = 1 [Requirement:bounded_wait_cpu], wait_dma = 0 [Requirement:bounded_wait_dma], wait_io = 0 [Requirement:bounded_wait_io]; inputs not 0: req_dma [Requester:dma], req_io [Requester:io]
- cycle 5: now grant_cpu_r = 0 [Requester:cpu], grant_dma_r = 1 [Requester:dma], last = 1 [Arbiter.policy:ROUND_ROBIN], wait_cpu = 0 [Requirement:bounded_wait_cpu], wait_dma = 1 [Requirement:bounded_wait_dma], wait_io = 1 [Requirement:bounded_wait_io]; inputs not 0: req_cpu [Requester:cpu], req_dma [Requester:dma]
- cycle 6: now grant_cpu_r = 1 [Requester:cpu], grant_dma_r = 0 [Requester:dma], last = 0 [Arbiter.policy:ROUND_ROBIN], wait_cpu = 1 [Requirement:bounded_wait_cpu], wait_dma = 0 [Requirement:bounded_wait_dma], wait_io = 0 [Requirement:bounded_wait_io]

