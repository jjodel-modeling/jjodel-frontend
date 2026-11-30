# Prompt: a `unique` rule returns its target while it is still being applied

Prompt-ID: P-2026-11-30-2225
Chat: C-2026-11-28-1305
Request: https://claude.ai/code/session_01DQt9R3MjKAEbFjm8saBcP6 (Alfonso, 2026-11-30 22:21: «ok in /lane auto» to the separate JjTL lane recommended by P-2026-11-30-2200)
Lane: full
Depends: P-2026-11-30-2156
Front: dcn
Status: eseguito 2026-11-30 · lane P-2026-11-30-2225 · 54b853a6d

Worktree: `/Users/alfonso/jjodel-w-jjtluniq`, branch `jjtl-unique-cycle`, cut from the trunk at `d832247e5`. Before anything
else run `pwd` and `git branch --show-current`; if either differs, stop and say so. Read `CLAUDE.md`,
`frontend/src/jjtl/CLAUDE.md`, `frontend/src/jjtl/SPEC.md` §5.3 (the `unique` and `lazy` bullets) and the result of
lane P-2026-11-30-2200 in `~/.jjodel-lanes/P-2026-11-30-2200/log.jsonl` (last `result` event: the diagnosis).

No subagents, no background tasks. One test run per tool call. Commit as soon as the gates are green.

## Context

`dcn_to_esm.jjtl` (slice e4) fails on the ranged drone with "Rule application depth limit (256) exceeded" through
`unique rule stateOf` / `mkTransition` / `mkInitial`. `realizeCall` (`executor.ts` about 4121-4132) stores a `unique`
rule's result in `realized` only after `applyRule` has written all bindings; `realizeSource` (about 4169-4174) does the
same for `unique lazy`. A state creates its transitions, each transition asks for its `nextState`, and any cycle
(self-loop, Charging to Ready to Charging) re-enters a state rule that is still running, which applies it again.

## COSA

1. In `executor.ts`, create-then-bind for `unique` called and lazy rules: `applyRule` hands the new target back (a
   callback or a split into create and bind; pick the smallest diff) before it evaluates bindings, and `realizeCall` /
   `realizeSource` store the key at that point. A repeated identical call during the rule's own run returns the same
   target, still being filled. Non-`unique` rules unchanged. The depth limit stays as it is and still catches
   non-`unique` recursion. The trace records one link per created target, as today.
2. SPEC §5.3: one or two sentences on the order (the target exists and is registered before its bindings run, so cycles
   through `unique` rules terminate; a binding may see a partially filled target).
3. Tests in `frontend/src/jjtl/__tests__/called-lazy-rules.test.ts` (or the file that holds the `unique` tests): a
   self-loop (state whose transition targets itself), a two-state cycle, the same for a `unique lazy` rule, and a
   non-`unique` recursive rule that still hits the depth limit. Each asserts identity of targets and the element count.

Files: `executor.ts`, `SPEC.md`, the test file, `docs/log-inbox/dcn.md`. Nothing else; if more is needed, stop and say
why. Not critical zone.

## Gates

`npm run typecheck`; the touched test file; `npx vitest run src/jjtl` once; `npm run check:docs`; `npm run build` once
before the last commit.

## Closing

Entry in `docs/log-inbox/dcn.md` (format of `CLAUDE.md` §21.2) with the test counts. Commits by name:
`fix(jjtl): unique rules register their target before bindings (P-2026-11-30-2225)`, `docs(jjtl): SPEC §5.3 unique
cycles (P-2026-11-30-2225)`, then the log entry. Do not merge, do not push.
