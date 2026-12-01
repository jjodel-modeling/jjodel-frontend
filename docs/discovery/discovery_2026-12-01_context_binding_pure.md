# Discovery: a pure module for the context construction of the JjScript executor

- Prompt-ID: P-2026-12-01-2222, `docs/prompts/claude_2026-12-01_2222_prompt_context_binding_import.md`
- Session: fd436428-9e8c-488c-bd1c-ff12b0b730b8
- Tree: `/Users/alfonso/jjodel-w-ctxbind`, branch `ctx-binding-pure`, HEAD `3b10a9b29`
- Executor model: Opus 5.5 (`claude-opus-5-5`)
- Phase 1, read-only. This report is a set of hypotheses with evidence, not a definitive reference: whoever uses it downstream rereads the real files.

## 0. Answer in brief

- **Which executor.** The prompt title says "JjTL executor"; the test and the code are the **JjScript** one, `frontend/src/jjscript/executor/executor.ts` (read). Everything below is about that file.
- **What builds the context and applies the rule.** Two places, both small:
  1. the constructor of `JjScriptExecutor`, `executor.ts:61-71`, which builds the `ExecutionContext` literal;
  2. the predicate `needsNew` inside `getExecutor`, `executor.ts:444-450`, the singleton-rebuild rule.
  Nothing else in the file assigns `this.context` (`command grep -n "this\.context *="` gives `:62` only; the same search found that one, so it ran).
- **Dependencies.** Both pieces are pure. The constructor reads only its five arguments, and so does the predicate, plus the current context. The only type is `ExecutionContext` from `jjscript/types.ts:507`. `types.ts` imports only `./reservedIdentifiers` (`types.ts:6`), and that file says it imports nothing (`reservedIdentifiers.ts:15` «Pure: no imports.»). Neither piece touches the store, `joiner` or the DOM. Only the *file* around them does: `executor.ts:48` `import { store } from '../../joiner';`, `:42` `getProject` from `./utils`, and the command handlers.
- **Proposed module.** `frontend/src/jjscript/executor/executorContext.ts`, imports `import type { ExecutionContext } from '../types'` only. Exports:
  - `createExecutionContext(projectId: string, modelId?: string, targetMetamodelId?: string, level?: 'M1' | 'M2', scopeBound?: boolean): ExecutionContext`, the literal of `:62-70` verbatim;
  - `needsNewExecutor(current: ExecutionContext | undefined, projectId?: string, modelId?: string, targetMetamodelId?: string, level?: 'M1' | 'M2', scopeBound?: boolean): boolean`, the disjunction of `:445-450` verbatim. `!executorInstance` becomes `current === undefined`, and the result is wrapped in `!!(…)` because the original expression can evaluate to `''`.
- **Call sites in `executor.ts`** (2 edits + 1 import): `:62-70` becomes `this.context = createExecutionContext(projectId, modelId, targetMetamodelId, level, scopeBound);`. `:444-450` becomes `const needsNew = needsNewExecutor(executorInstance?.getContext(), projectId, modelId, targetMetamodelId, level, scopeBound);`. `:452-455` stay as they are, `projectId || ''` included.
- **Test.** `context-binding.test.ts` drops the `window` stub (`:8-17`) and the executor import (`:20`) and imports `createExecutionContext` and `needsNewExecutor` from `../executor/executorContext`. The four cases become: fields from `createExecutionContext('proj-1','model-a','metamodel-host-1')`; `targetMetamodelId` undefined when omitted; `needsNewExecutor(ctxA, 'proj-1','model-a','metamodel-host-B') === true`, with the rebuilt context carrying host B; `needsNewExecutor(ctx, <same args>) === false`.
- **What the test would no longer cover:** (a) that the constructor actually calls `createExecutionContext` and `getContext()` returns it; (b) that `getExecutor` consults the predicate, stores the new instance and returns the cached one (the `toBe` / `not.toBe` identity of `:44` and `:50`); (c) `projectId || ''` at `:453`, which was never covered. (a) and (b) are three lines of wiring, and no executing test checks them: every test that reaches `getExecutor` mocks `../executor` (§2.4).
- **Size.** 2 product files (`executorContext.ts` new, `executor.ts`) plus the test. Under the five-file stop. Behaviour is unchanged (§3). The HARD STOP conditions do not fire.

## Hypotheses under test

1. The context construction and the rebuild rule can move into a module that loads in node without `window`. **Holds**: §2.1, §2.2, §2.3, read.
2. The extraction does not change behaviour. **Holds**: §3, read (equivalence argued line by line; it will be measured in Phase 2 by the suites).
3. At most three files change (report of 2026-12-01 §1.4, «3 files, not measured»). **Holds**: 2 product files + the test, §0.
4. No other test executes the real `getExecutor`, so the wiring loses its only test. **Partly**: in the old test it was never executed either, because the file is red at import. The four tests under `executor/__tests__/` that name `getExecutor` mock `../executor` (§2.4).

## 1. Files read

- `frontend/src/jjscript/executor/executor.ts` (567 lines): `:1-101`, `:300-524`; import list `:6-48` in full
- `frontend/src/jjscript/__tests__/context-binding.test.ts` (52 lines, whole)
- `frontend/src/jjscript/types.ts`: import lines (grep `^import`), `:500-540`
- `frontend/src/jjscript/reservedIdentifiers.ts`: `import` occurrences (grep)
- `frontend/src/jjscript/executor/__tests__/consoleDefects.test.ts:1-80`; `vi.mock` lines of `forallById.test.ts`, `renameExpression.test.ts`, `forallMultivar.test.ts`
- `frontend/src/jjscript/executor/scopeGuard.ts`: import lines
- `docs/discovery/discovery_2026-12-01_test_flakes.md` §1.4 (`:98-120`)
- `frontend/src/jjscript/CLAUDE.md` §13.2

## 2. Findings

### 2.1 The constructor (read)

`executor.ts:61-71`:
```
    constructor(projectId: string, modelId?: string, targetMetamodelId?: string, level?: 'M1' | 'M2', scopeBound?: boolean) {
        this.context = {
            projectId,
            modelId,
            targetMetamodelId,
            level,
            scopeBound,
            history: [],
            variables: new Map()
        };
    }
```
Arguments only, plus a fresh array and `Map` for each call. Pure.

### 2.2 The rebuild rule (read)

`executor.ts:444-455`:
```
    const ctx = executorInstance?.getContext();
    const needsNew = !executorInstance
        || (projectId && ctx?.projectId !== projectId)
        || (targetMetamodelId !== undefined && ctx?.targetMetamodelId !== targetMetamodelId)
        || (level !== undefined && ctx?.level !== level)
        || (modelId !== undefined && ctx?.modelId !== modelId)
        || (scopeBound !== undefined && !!ctx?.scopeBound !== scopeBound);

    if (needsNew) {
        executorInstance = new JjScriptExecutor(projectId || '', modelId, targetMetamodelId, level, scopeBound);
    }
    return executorInstance!;
```
It reads the arguments and `ctx` only. The module-level `executorInstance` (`:424`) and the `new` stay in `executor.ts`. The doc comment of the rule (`:426-436`, «The singleton is invalidated when ANY of `projectId`, `targetMetamodelId`, `level`, or `modelId` changes») stays on `getExecutor`, and the predicate gets a one-line JSDoc that points to it.

### 2.3 Purity of the type chain (read)

`types.ts:6` `import { JJSCRIPT_COMMAND_WORDS, JJSCRIPT_ELEMENT_TYPE_WORDS, JJSCRIPT_KEYWORD_WORDS } from './reservedIdentifiers';`, the only `^import` of the file. `reservedIdentifiers.ts:15` «Pure: no imports.» The two occurrences of "import" in that file are that comment and the string `'import'` at `:22`. The new module would take only `import type`, erased at compile time, so it would not load even that.

### 2.4 Who executes the real `getExecutor` (read)

`command grep -rln -E "getExecutor|new JjScriptExecutor"` over `frontend/src` (positive control: it lists `executor.ts` itself) gives, under jjscript: `context-binding.test.ts`, `executor/__tests__/{consoleDefects,forallById,renameExpression,forallMultivar}.test.ts`, `commands/let.ts`, `commands/forall.ts`, `index.ts`. Each of the four executor tests mocks `../executor`: `consoleDefects.test.ts:69`, `forallById.test.ts:55`, `renameExpression.test.ts:46`, `forallMultivar.test.ts:22`. The report of the flakes lane records the same for `components/Jodie/__tests__/jjscriptConsoleMultiline.test.ts:5`.

### 2.5 An alternative that touches no product code (read, not measured)

`consoleDefects.test.ts:28-58` loads executor-side modules in node by mocking the `joiner` barrel with a `Proxy` that returns a stub class for every name (`:52-57`), together with `../utils` (`:59`). It mocks `../executor` too, so it does not prove that `executor.ts` itself would load that way: `executor.ts` also imports `components/environment/consumerMode` (`:46`), `joiner/environmentConfig` (`:47`) and all the command handlers (`:19-37`). The flakes report measured that a plain `vi.mock('../../joiner', …)` failed on `BasicReactOwnProps` (§1.4 of that report). The Proxy form was not tried there. It would keep the identity checks of `getExecutor` but would weld the test to a mock list of ~20 transitive modules. The prompt asks for the extraction, so this is recorded only.

## 3. Behaviour equivalence (read)

- Constructor: the same literal, built in a function. One fresh `history` and `variables` per call, as before.
- Predicate: `!executorInstance` ⇔ `current === undefined`. `getContext()` (`:305-307`) returns `this.context`, set in the constructor and never reassigned (only `:62` assigns it; `setContext` `:312-315` mutates fields). The other five disjuncts are copied verbatim. `if (needsNew)` tested truthiness; `!!(…)` keeps it.
- Evaluation order: the predicate has no side effects, so moving it into a call changes nothing.

## 4. Mutation reach of the rewritten test (read, to be measured in Phase 2)

The four cases kill: the predicate always `true` (case 4), the `targetMetamodelId` disjunct dropped (case 3), and a constructor that drops `targetMetamodelId`, `projectId` or `modelId` (cases 1-2). They do not kill dropping the `projectId`, `level`, `modelId` or `scopeBound` disjunct, nor `!!` dropped from the `scopeBound` comparison. Phase 2 runs the bench and states the result in the commit message (CLAUDE.md §5).

## 5. Risks

- Root `CLAUDE.md` §17 names `context-binding.test.ts` among the three files red at import. Once it goes green, that line is stale. The file is outside the prompt's scope (and would also need `AGENTS.md` regenerated): see Q3.
- No executing test guards the wiring in `executor.ts` (§0, (a)-(b)). A later edit that bypasses `needsNewExecutor` in `getExecutor` would pass the suite.

## 6. Questions for Alfonso

1. Add one case to the test for each disjunct the four cases do not kill (`projectId`, `level`, `modelId`, `scopeBound`), i.e. four more `it`s in the same file? Recommended: yes. It is test-only, and without it the module is guarded on one disjunct of six.
2. Module name `executorContext.ts` and exports `createExecutionContext` / `needsNewExecutor`: OK, or another name?
3. The stale line in root `CLAUDE.md` §17 (three red at import → two): fix it in this lane (scope expansion: `CLAUDE.md` + `AGENTS.md`, docs commit), or leave it as a ticket? Recommended: ticket, out of scope.
