# Chat C-2026-11-28-1305: DCN to extended state machine (`dcn_to_esm`) and the expression-propagation paper (2026-11-28 13:05 to 18:40)

Session https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6. Front `dcn` (lanes filed there; the slug
`dcn-esm` does not exist in `docs/harness/fronts.json`, opening it needs a milestone and Alfonso's call).

## State at the end

- Trunk `alfonso-frontend-jjtl`: merged `dcn-esm-subst` (`d374d99a9`, docs `7db2d12fa`), new module
  `frontend/src/jjel/transform/` (printer with round trip, substitution respecting binders, weakest precondition over
  parallel assignment, `readsOf`/`writesOf`, typed key `JjelPlace`). Merged `dcn-esm-class` (`7d1324847`, docs
  `daed9d2d4`; the lane stalled while the Mac slept and finished at 20:30, vitest 16815 passed):
  `frontend/src/model/dcn/classificationSpace.ts`. Nothing pushed by the chat.
- Decision rows R-DCN-45..53 on the trunk (`cf9053c3e`). Memo for the simulator front
  `docs/ratifiche/claude_2026-11-28_memo_dcn_esm_simulator_roles.md`: Alfonso must hand it to the simulator owner chat.
- Worktrees `~/jjodel-w-esmsubst` and `~/jjodel-w-esmclass` removed; branches `dcn-esm-subst` and `dcn-esm-class` kept.

## Decisions (Alfonso)

- 13:05 goal: for every DCN model with an object diagram, generate with JjTL an extended state machine with the same
  behaviour.
- 15:39 «decidi tu» on the three design points, 16:20 «va bene tutto» on the discovery's recommendations: R-DCN-45
  `Expression`/`Action` first-class in JjTL, translated along the trace with static totality and type checks;
  R-DCN-46 explicit weakest-precondition operator; R-DCN-47 one state per satisfiable classification (Mode has six);
  R-DCN-48 ranges are a precondition of `dcn_to_esm` only, R-DCN-6 unchanged; R-DCN-49 link navigations folded
  against the object diagram, rejected if a navigated link is written; R-DCN-50 label synchronisation deferred;
  R-DCN-51 objects without viewpoint get a one-state machine with self-loops; R-DCN-52 Interleave only; R-DCN-53
  variables as M1 objects of a dedicated ESM metamodel and a halting state for unclassified, proposed to the
  simulator front.
- 17:08 (chat, delegated): printer keeps its own precedence table, checked against the parser by a pairwise test.
- Paper: target SoSyM with the article as is; TOSEM only with a corpus evaluation (Alfonso asked about JLAMP, JSS,
  IST; metrics compared in chat).

## Lanes

| Prompt-ID | What | Result |
|---|---|---|
| P-2026-11-28-1545 | discovery dcn_to_esm | report `docs/discovery/discovery_2026-11-28_dcn_esm_foundations.md` (`dfb0fa0d0`); one context-ceiling handoff |
| P-2026-11-28-1630 | slice (a)+(c): printer, substitution, wp | `39d5ac5ff`, `9fd16df73`; one question stop, one ceiling handoff; round trip on 2990 expressions and 87 actions |
| P-2026-11-28-1749 | merge dcn-esm-subst | `d374d99a9`, `7db2d12fa`; 16802 tests green |
| P-2026-11-28-1800 | slice (c'): classification space | `a1211a369`, `f57bc9d40`; Mode 6 classifications in 36 valuations; Alert 4 |
| P-2026-11-28-1833 | merge dcn-esm-class | `7d1324847`, `daed9d2d4`; vitest 16815 passed |

## Research outputs (outside the repo)

- Review doc «Expression propagation along transformation traces: related work»
  (https://claude.ai/artifact/EAbJX3GYLXvZVZ25GnrPx1): DPF, OCL backwards reasoning (Clarisó, Cabot et al.),
  OCL to graph constraints, co-evolution, institutions, Diskin's query mappings, behaviour preservation, MPS checked
  in source (`ReferenceInfo_CopiedInputNode`), ATL Zoo pilot (13 of 80 projects with expression attributes; none
  propagates textual expressions; Monitor2Semaphore narrows the claim to textual expressions).
- Pilot data `classification.csv` sent in chat.

## Next

1. Slice (b): `Expression` propagation along the trace in JjTL (bind-time typed term in `resolveBinding`, post-pass
   after pass 2, totality and type checks; discovery §2). Two-phase prompt.
2. Then (d') ESM target metamodel with variables (after the simulator front answers the memo), (e) `dcn_to_esm` on a
   drone copy with ranges, (f) trace oracle DCN versus ESM.
3. Evidence track for the paper: second human rater on the 13 Zoo projects; corpus on Epsilon, QVTo, Henshin, GitHub.

## Lessons

- A question stop is answered with `lane-run resume <id> --text '[<id>] ...'`; `handoff` and `resume --fresh` work
  only after a context-ceiling stop, and the handoff headings must be exactly Task, Scope, Decisions taken, Evidence,
  Current diff, Remaining checks.
- `lane-run wait` is capped at 170 s; poll `status` between sleeps instead.
- A new front slug must exist in `docs/harness/fronts.json` before a prompt can name it.
- Prompt-IDs collide across chats (another chat also took 1630 and renamed to 1652): check `~/.jjodel-lanes/` and
  `docs/prompts/` right before committing.
