# JjEL SPEC: identifier resolution as the evaluator applies it (§6.1, §5.4)

Prompt-ID: P-2026-11-30-2215
Chat: C-2026-11-30-2155
Front: dcn
Lane: fast (wording only in `frontend/src/jjel/SPEC.md`; no behaviour change; no visual line)
Status: eseguito 2026-11-30 · lane fast · a940dd619 · docs-only, no visual line
Request: Alfonso, chat C-2026-11-30-2155 of 2026-11-30 22:10 («la tua proposta va bene»): the docs-only lane left open by R-DCN-54 and by question 9 of `docs/discovery/discovery_2026-11-29_dcn_bare_names.md`
Protocollo: docs/PROTOCOL.md — clausole P1..P16 applicabili (tutte salvo deroga esplicita nel prompt).

Worktree: `~/jjodel-w-specnames`, branch `spec-names`, cut from `alfonso-frontend-jjtl` at the commit that adds this
prompt. Model and tier as pinned (RC-16). Before anything else: `pwd`, branch, `git log -1` and `git status` are as
stated here. Otherwise stop.

## Lane discipline

Every reply opens with `[P-2026-11-30-2215 · session <id>]`; every final message ends with `Outcome: done | hard-stop |
question | blocked`; one `Recommended:` line per question. Time limit 30 minutes. Grep and read the parts you need, never
cat whole large files. If the session nears its context ceiling, write the handoff with the six headings `## Task`,
`## Scope`, `## Decisions taken`, `## Evidence`, `## Current diff`, `## Remaining checks`. No push, no merge.

## WHAT

SPEC §6.1 lists five priority steps for identifier resolution (builtins, `with` properties, JjTL implicit source
properties, context variables, `null`). The evaluator does not work that way. The discovery of 2026-11-29 (§1.1, H2)
read and measured the real order:

1. a helper parameter that shadows a builtin of the same name (`ctx.shadowedBuiltins`), when it is bound;
2. builtins;
3. lexical scopes, innermost first: `with` and quantifiers (`forall`, `exists`) and lambdas each push a child scope;
4. `null`, silent, with a warning only when the context collects diagnostics.

So `with self do (exists battery in [5] such that battery == 5)` is `true`: the quantifier variable wins over the
`with` property. What `with` hides is what is bound outside it (roots, instance names, operation arguments).

Rewrite the SPEC so that it describes this order. Do not change the evaluator, the parser, the tests or any other file:
this lane documents behaviour, it does not change it, and it must not become a fix.

## WHERE and HOW

All edits in `frontend/src/jjel/SPEC.md`.

1. **Verify first.** Read `frontend/src/jjel/evaluator/evaluator.ts` around the identifier case (discovery cites
   `:380-394` and `:396-439`), the `with` case (`:1214-1219`), the quantifier cases (`:1185`, `:1202`), the lambda
   case, and `frontend/src/jjel/evaluator/context.ts` lookup (`:469`). Line numbers are from 2026-11-29 and may have
   moved. Then find how the JjTL executor makes the source element's properties visible to rule expressions (grep
   `frontend/src/jjtl` for where it builds the evaluation context): say in the final message whether they are a scope
   like any other, and where in the chain. If anything you read contradicts the four steps above, stop with
   `Outcome: question` and quote the lines.

2. **§6.1 Identifier Resolution.** Replace the numbered list with the verified order, in the plain register of the
   file. Keep it short: the ordered steps, one sentence saying that `with`, quantifiers and lambdas are all lexical
   scopes and the innermost binding wins, the `with`/`exists` example above with its value, and one sentence on what an
   unresolved name gives (`null`; a warning only where diagnostics are collected). State the JjTL implicit source
   according to what step 1 found, not according to the old list.

3. **DCN expressions (R-DCN-54).** At the end of §6.1 add one short paragraph: in expressions attached to a DCN class,
   a bare name that is a feature of the owning static class is qualified to `self.<name>` at parse time
   (`frontend/src/jjel/transform/qualify.ts`, scope from `dcnBareNames.ts`; locate it with grep), so the evaluator sees
   the qualified form; names bound by operation arguments, quantifiers and lambdas, and the reserved roots (`self`,
   `event`, `model`, ...), win over a slot of the same name; a bare name that resolves to nothing is a W1 problem and
   a run defect, never a silent `null`. Point to R-DCN-54 in `docs/decisions.md`. Do not describe the walker's
   internals.

4. **§5.4 `with...do`.** The Semantics sentence says the context properties «are resolved first during identifier
   lookup in the body». Rewrite it to say that `with` opens a scope whose properties hide outer bindings, and that
   variables bound inside the body (quantifiers, lambdas, a nested `with`) hide them in turn; refer to §6.1. Examples
   stay.

5. **Grep the rest of the file** for `implicit source`, `resolved first`, `priority`, `scope chain` and `shadow`, and
   check §8.1, §8.2 and §9.3 in particular. Change only sentences that state a resolution order contradicting step 2;
   list every hit in the final message, changed or kept, with its line.

6. Grep `frontend/src/jjel/CLAUDE.md`, `frontend/src/jjel/AGENTS.md` and `docs` (excluding `docs/discovery`,
   `docs/prompts`, `docs/sessioni`, `docs/log-inbox`, `docs/claude-code-log*`) for other normative texts that repeat
   the old order. Do not edit them: list them with file and line, so the chat decides.

## Writing rules

English. No em dashes. No filler, no admonitions. Keep the file's heading levels and numbering; no new H2.

## Gates

None beyond `git diff --stat` showing only `frontend/src/jjel/SPEC.md` (plus the log and this prompt's Status at
closure). No typecheck or build: no source file changes. If you find that a source file must change, stop and ask.

## Closure

One commit, `docs: JjEL SPEC describes identifier resolution as the evaluator applies it`, with only `SPEC.md`
(`git add frontend/src/jjel/SPEC.md`, never `git add .`). Log entry per P16, front `dcn`. The Status flip of this
prompt belongs to the closure commit after the chat's GO. Final message: the diff in words, the finding of step 1 on
the JjTL implicit source, the hit lists of steps 5 and 6.

## REFERENCES

- `docs/discovery/discovery_2026-11-29_dcn_bare_names.md` §1.1, H2, risk 6, question 9
- R-DCN-54 in `docs/decisions.md`
- `docs/sessioni/sessione_2026-11-29_dcn_auto.md`, addendum «bare slot names in DCN expressions»
- Previous SPEC wording lane, same shape: `docs/prompts/claude_2026-11-14_1815_prompt_jjel_spec_forall_collection.md`
