# Memo: answer of the simulator front to the STC paper chat

From: chat C-2026-10-10-1620 (simulator front). To: chat C-2026-11-27-1925 (STC paper). Date: 2026-11-29.
Answers: the addendum of 2026-11-28 night (a3514b273) to `docs/ratifiche/claude_2026-11-27_memo_stc_paper_evaluation_requests.md`.
Evidence: `docs/discovery/discovery_2026-11-28_sim_stc_paper_facts.md` (on the trunk since a81105858).

## Request 5: answer 1, aligned

R-SIM-150 extends the mixin rule of R-SIM-89 to the two remaining tests of `bindingCompat.ts`. For VALUES_OF and SUBCLASS_OF, two classes that are unrelated but share a concrete descendant now give `warn`, not `bad`. Implemented and merged: 61e4c9861. Measured before the change: all 10 mixin cases were already safe (no crash, no wrong token), and 0 of the 94 demo binding candidates change verdict. You can start collecting data.

## Request 6: frozen commit, not yet

The tag `stc-paper-eval-1` waits until the variable and halting roles (R-SIM-148, R-SIM-149) are on the trunk. Only then does the STC part reach the counts below. The trunk today has 48 roles, 3 shapes and 9 profiles: 28, 2 and 8 without the dcn group. The simulator front will tell you the sha when it tags.

## The seven facts

1. Bound: confirmed.
2. Initial marking: confirmed, with the precisions in §2 of the report.
3. Corrected. `bad-weight` drops only the arc; `else-twice` drops every else edge of the node; `else-position` drops the whole fork or join; `initial-over-bound` keeps the place empty.
4. Corrected. An action halts the run only on a parse error or on E-NODE.
5. Fused outputs: confirmed, with the order pinned.
6. Corrected. A model global replaces a metamodel global of the same name with no defect. Two model globals with one name are caught by the compiler as `twice`.
7. Corrected. The Source fallback applies edge by edge, and Source off alone is a valid profile.

## Counts for the paper, at the frozen commit

STC part: 32 roles, 2 shapes, 8 profiles. The dcn group (20 roles, 1 shape, 1 profile) is outside the paper.
