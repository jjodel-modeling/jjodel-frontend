/**
 * The context construction of the JjScript executor and the rule that rebuilds its singleton,
 * extracted from `executor.ts` so they load in the node bench (P-2026-12-01-2222).
 *
 * Pure: a type-only import, no store, no `joiner`, no DOM.
 */

import type { ExecutionContext } from '../types';

/**
 * A fresh `ExecutionContext` for a `JjScriptExecutor`: the arguments, an empty history and
 * no variables.
 */
export function createExecutionContext(
    projectId: string,
    modelId?: string,
    targetMetamodelId?: string,
    level?: 'M1' | 'M2',
    scopeBound?: boolean
): ExecutionContext {
    return {
        projectId,
        modelId,
        targetMetamodelId,
        level,
        scopeBound,
        history: [],
        variables: new Map()
    };
}

/**
 * Whether `getExecutor` must build a new executor instead of returning the one whose context
 * is `current` (`undefined`: there is none yet). The rule is documented on `getExecutor`.
 */
export function needsNewExecutor(
    current: ExecutionContext | undefined,
    projectId?: string,
    modelId?: string,
    targetMetamodelId?: string,
    level?: 'M1' | 'M2',
    scopeBound?: boolean
): boolean {
    return !!(current === undefined
        || (projectId && current.projectId !== projectId)
        || (targetMetamodelId !== undefined && current.targetMetamodelId !== targetMetamodelId)
        || (level !== undefined && current.level !== level)
        || (modelId !== undefined && current.modelId !== modelId)
        || (scopeBound !== undefined && !!current.scopeBound !== scopeBound));
}
