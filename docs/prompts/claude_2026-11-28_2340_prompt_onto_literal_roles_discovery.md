# Prompt: the literal class and its payload as derived roles of the instantiation STC, and the checker against the paper (discovery)

Prompt-ID: P-2026-11-28-2340
Chat: C-2026-11-27-1925
Request: https://claude.ai/code/session_01DQt9R4EocpAW69zEwue5e7 (Alfonso, 2026-11-28 23:28: «vai», on the plan to align code and paper before the evaluation of the STC paper is run)
Lane: discovery (read-only, one report, one log entry)
Depends: P-2026-11-28-1652
Front: instance-of
Status: eseguito 2026-11-28 · discovery · 34bcbc38c

Worktree: `/Users/alfonso/jjodel-w-ostc`, branch `onto-stc-graded`, head `6430defc3` or later. Before anything
else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`.

No subagents, no background tasks. No change to any file outside `docs/discovery/` and `docs/log-inbox/`. No
merge, no push.

## COSA

The paper on semantic type classes (revision 9, 2026-11-28) will be evaluated at one frozen commit. Before that,
the instantiation STC in the code has to say what the paper says, in three places. This lane measures the
distance and proposes how to close it. It changes no code: Phase 2 is a separate prompt, after Alfonso has read
the report.

**A. The payload of a literal.** The paper presents the value-kind parameter as the source of two derived
roles: `literal`, a class role, multi-valued, resolved to the classes the kinds create; and `literalValue`, a
feature role (reference or attribute), multi-valued, resolved to the fields the kinds write, read as the
relation from a literal to the data value or the object it holds. The table of kinds stays a parameter, because
it keeps which field goes with which class. Three consequences are stated in the paper:

1. a creation of a literal names its kind, the table gives the class, and that class carries exactly one field
   of `literalValue`, which is the one a write sets;
2. each field is judged against the class of its own kind (owner rule), not against the union of the literal
   classes;
3. a kind whose field is not a feature of its class is a defect of the parameter that the checker reports.

In the code the kinds are records `{ when, create, field }` of `ontoParameters`; `literal` is listed among the
derived class roles; there is no role for the payload, and this chat does not know whether a kind is checked at
all.

**B. The verdict rules.** Definition 6 of the paper gives three coverage and structure rules in one form:

- owner: ok when the feature is declared on the lineage of the owner class; incompatible when the owner class
  and the declaring class share no concrete descendant; warn in between (declared on a proper subclass, or on an
  unrelated class with a common concrete subclass);
- reference type: ok when the type is a kind of the target class; incompatible when the two share no concrete
  descendant; warn in between (a wider type, or an unrelated type with a common concrete subclass);
- subclass: ok when the class is a proper kind of the parent; incompatible when it shares no concrete descendant
  with the parent; warn otherwise.

The simulation checker (`frontend/src/model/simulation/bindingCompat.ts`) follows the first and is stricter on
the other two; that is put to the simulator front in
`docs/ratifiche/claude_2026-11-27_memo_stc_paper_evaluation_requests.md` (request 5, on the trunk). Say where the
checker of the instantiation STC stands on each of the three.

**C. The state of the branch.** Alfonso has to decide the merge of `onto-stc-graded` into
`alfonso-frontend-jjtl`. Give him the facts: commits ahead and behind, files touched on both sides, and whether
the merge is clean (`git merge-tree`, read-only; do not merge).

## DOVE

Read, do not edit:

- `frontend/src/model/ontological/ontoCatalog.ts` and whatever defines `ontoParameters`, the value kinds and the
  default feature type;
- the checker of the instantiation bindings (`checkBindings` and the rules it applies) and the function that
  resolves the derived class roles;
- `frontend/src/components/editor-v2/hooks/instantiate.ts`: where a kind is chosen for a value, where its class
  is created and its field written, and where a payload is read back;
- `frontend/src/components/editor-v2/hooks/__tests__/metamodelIndependence.test.ts`: the two fixtures and their
  `kinds`;
- the dialog or panel where a user sets the value kinds, if there is one;
- R-OI-32 and later in `docs/decisions.md`.

New: `docs/discovery/discovery_2026-11-28_onto_literal_roles.md` (the report). `docs/log-inbox/instance-of.md`:
one entry at the end.

## COME

1. **Kinds today.** Where the kinds are declared, stored and read; what `when`, `create` and `field` may be;
   what happens, at each reader, with a kind whose `field` is not a feature of `create`, with two kinds for the
   same `when`, and with a value for which no kind applies. Name the function and the line for each answer.
   Say whether any of these cases is reported to the user today, and where.
2. **Derived roles today.** How the six derived class roles are declared and resolved; whether the checker
   gives them a verdict; whether `literal` resolves to one class or to several.
3. **The distance on A.** For each of the three consequences above: already true in the code, true in effect
   but not named, or false. For what is not already true, the smallest change that makes it true, with the
   files it touches and the tests that would show it. Two designs at most, with your recommendation: for
   instance `literalValue` as a seventh derived role of the catalog with a per-kind owner check in the checker,
   against a check of the parameter outside the catalog with the paper reworded. Say what each costs and what
   each leaves the paper unable to claim.
4. **The distance on B.** A table with one row per rule (owner, reference type, subclass, and the others the
   checker has): what the code answers in the three cases of each rule, the function and line, and whether it
   agrees with the definition above. Include the case of two unrelated classes with a common concrete subclass
   for each rule, and say whether a test covers it.
5. **The branch.** The facts of C.
6. **Counts.** The earlier report (`discovery_2026-11-28_instantiation_write_back_tests.md`) left one question
   open: an earlier count of 157 service tests against 150 at the head for the five files that import the
   services. Settle it: which files, which counts, at which commit.

Run the existing tests of the ontological folder and of `metamodelIndependence.test.ts` once, to report their
counts at the head; change nothing if one fails, report it.

## The report

`docs/discovery/discovery_2026-11-28_onto_literal_roles.md`: objective; files read, with paths; findings for
points 1 to 6, each with function names and lines; dependencies and risks; open questions for Alfonso, as a
numbered list with your recommendation for each. Every number in it is one you measured. The hard stop of this
lane is not complete until the report is written and committed.

One commit for the report: `docs(onto): literal roles and checker against the STC paper, discovery (P-2026-11-28-2340)`.
Then one entry in `docs/log-inbox/instance-of.md` in the format of its neighbours, the docs gate, and one commit
`docs(log): discovery of the literal roles of the instantiation STC (P-2026-11-28-2340)`. `git add` the files by
name, never `git add .`. This prompt file lives on the trunk: do not edit it from the worktree, and do not touch
the trunk.

## RIFERIMENTI

- `docs/discovery/discovery_2026-11-28_instantiation_stc_against_paper.md` and
  `docs/discovery/discovery_2026-11-28_instantiation_write_back_tests.md`: read only the sections on the catalog,
  the checker and the value kinds.
- `docs/ratifiche/claude_2026-11-27_memo_stc_paper_evaluation_requests.md`, request 5, for the wording of the
  rules on the simulation side.
- Hard stops: wrong worktree or branch; any need to change a file outside `docs/`; a test that fails at the
  head.

End your last message with the line `Outcome: done`, `Outcome: hard-stop` or `Outcome: question`, as the harness
expects.
