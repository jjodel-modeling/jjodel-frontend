# Object layer over nuXmv: hand-translation pilot

Hand translations of object-layer programs into nuXmv, following the rules of
`docs/spec/claude_spec_2026-11-27_nuxmv_object_layer.md` §4. Each `.smv` file carries the
source program as a comment. Run on 2026-11-27 with nuXmv 2.2.0 (BDD engine) by
`go; check_fsm; check_invar; check_ltlspec`.

| File | What it exercises | Result |
|------|-------------------|--------|
| `petri.smv` | §5: selector `IVAR`, enabledness `DEFINE`s, `TRANS` as a case over `sel`, idle branch | transition relation total; `INVARSPEC p1+p2 = 1` true; `G F p2 = 1` true; `F G p1 = 1` false as expected (the net never idles) |
| `counter_word.smv` | §6 extension flattened at translation time, an `unsigned word[8]` attribute | total; both invariants true; `G (n = 255 -> X n = 0)` true |
| `shift_interleave.smv` | Q6, a two-stage shift register under the interleaving step | total; `G (s1 = 5 -> X s2 = 5)` false, counterexample where `s1` shifts twice before `s2` |
| `shift_sync.smv` | Q6, the same program under a synchronous step (Sync, R-DCN-22; W6 holds) | total; the same property true |

What the pilot shows:

- The idle branch guarded by `!any_enabled` keeps the transition relation total on every case, as
  `check_fsm` reports. This is the progress constraint of the simulator expressed in nuXmv with no
  extra machinery.
- A `case` over an `IVAR` inside `TRANS` is accepted, and a selector value whose guard is false is
  simply an impossible input, so enabledness needs no separate constraint.
- Under interleaving a pipeline property fails, under the synchronous step it holds. The RISC-V case
  needs the synchronous step (Q6).

Not done yet: the microwave (needs its project export) and the parity run against the simulator's
traces.
