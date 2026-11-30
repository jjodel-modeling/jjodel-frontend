# Prompt: optional host builtins for the JjTL executor (slice e2)

Prompt-ID: P-2026-11-30-1321
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-30 13:16: «ok alle raccomandazioni procedi in /lane auto»; question 1 of the dcn_to_esm discovery approves the host-builtin option)
Lane: full
Depends: P-2026-11-30-1215
Front: dcn

Worktree: `/Users/alfonso/jjodel-w-dcnhost`, branch `dcn-esm-host`, cut from `dcn-esm` at `f414c0b43`. Before anything
else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`,
`frontend/src/jjtl/CLAUDE.md`, the last entries of `docs/log-inbox/dcn.md`, and
`docs/discovery/discovery_2026-11-30_dcn_to_esm.md` §1 and §8.

No subagents, no background tasks. One test run per tool call. Commit as soon as the gates are green.

## Context

Architecture A' of the report: the `dcn_to_esm` planner (sibling lane P-2026-11-30-1320, not merged) is a TS library
that the `.jjtl` rules call. Today a host cannot add a builtin: the executor takes only the AST
(`constructor(ast: TransformationAST)`, `executor.ts` about 777) and `execute(sourceModel, targetMetamodel?)` (about
788); builtins are registered on the evaluation context (`registerBuiltin`, about 437). This lane adds the general
mechanism only; it registers no DCN builtin.

## COSA

1. `frontend/src/jjtl/executor/executor.ts`: an optional, additive way for the caller to pass host builtins, a map
   from name to a synchronous JjEL function, registered on the root context after the executor's own builtins.
   Choose constructor option or `execute` option, whichever is the smaller diff, and say why. A host builtin whose name
   equals an executor builtin, a helper or a called rule is an error at registration, not a silent shadow. Errors
   thrown inside a host builtin surface as `JjtlBuiltinError` with the binding's location, like the existing ones.
   No change to existing signatures: every current caller compiles and behaves as before.
2. `frontend/src/jjtl/SPEC.md` §7.2: one subsection, "Host builtins", with the rules above.
3. Tests in `frontend/src/jjtl/executor/__tests__/` (new file `host-builtins.test.ts`): a host builtin called from a
   binding and from a helper; its result bound into an attribute and into an `Expression` feature through `translate`;
   a name clash refused; a throwing builtin reported with its location; no host builtins gives the same result as
   today on one existing fixture.

Files: the three above and `docs/log-inbox/dcn.md`. Before naming the option, search the codebase for the name. Not
critical zone; core-adjacent API addition approved by Alfonso (question 1).

## Gates

`npm run typecheck`; the new test file; `npx vitest run src/jjtl` once; `npm run check:docs`; `npm run build` once
before the last commit.

## Closing

Entry in `docs/log-inbox/dcn.md` (format of `CLAUDE.md` §21.2). Commits by name:
`feat(jjtl): optional host builtins (P-2026-11-30-1321)`, `docs(jjtl): SPEC for host builtins (P-2026-11-30-1321)`,
then the log entry. The sibling lane also appends to `docs/log-inbox/dcn.md`: append only, never rewrite other
entries. Do not merge, do not push.
