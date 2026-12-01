/**
 * Prerequisite PR for the `self` keyword feature: verify that the executor
 * entry points propagate `targetMetamodelId` into the ExecutionContext.
 *
 * No behavioral change for callers that don't bind — those tests live elsewhere.
 * This file asserts only the plumbing: value in → value on context.
 *
 * It tests `executor/executorContext.ts`, the pure module the `JjScriptExecutor`
 * constructor and `getExecutor` call (P-2026-12-01-2222): the executor itself does not
 * load in the node bench (`window is not defined` through the `joiner` barrel). Not
 * covered here: that the constructor and `getExecutor` call it, and the singleton
 * identity `getExecutor` returns.
 */

import { describe, it, expect } from 'vitest';
import { createExecutionContext, needsNewExecutor } from '../executor/executorContext';

describe('ExecutionContext.targetMetamodelId plumbing', () => {
    it('propagates targetMetamodelId into the context the JjScriptExecutor constructor builds', () => {
        const ctx = createExecutionContext('proj-1', 'model-a', 'metamodel-host-1');
        expect(ctx.projectId).toBe('proj-1');
        expect(ctx.modelId).toBe('model-a');
        expect(ctx.targetMetamodelId).toBe('metamodel-host-1');
    });

    it('omitted targetMetamodelId leaves the field undefined', () => {
        expect(createExecutionContext('proj-1', 'model-a').targetMetamodelId).toBeUndefined();
    });

    it('getExecutor rebuilds the singleton when targetMetamodelId changes', () => {
        // First call binds host A.
        const ctxA = createExecutionContext('proj-1', 'model-a', 'metamodel-host-A');
        expect(needsNewExecutor(undefined, 'proj-1', 'model-a', 'metamodel-host-A')).toBe(true);

        // Same project, different host → new instance (cache invalidated).
        expect(needsNewExecutor(ctxA, 'proj-1', 'model-a', 'metamodel-host-B')).toBe(true);
        expect(createExecutionContext('proj-1', 'model-a', 'metamodel-host-B').targetMetamodelId).toBe('metamodel-host-B');
    });

    it('getExecutor reuses the instance when nothing changes', () => {
        const ctx = createExecutionContext('proj-2', 'model-x', 'metamodel-host-stable');
        expect(needsNewExecutor(ctx, 'proj-2', 'model-x', 'metamodel-host-stable')).toBe(false);
    });

    it('getExecutor rebuilds the singleton when projectId changes', () => {
        const ctx = createExecutionContext('proj-1', 'model-a', 'mm-1');
        expect(needsNewExecutor(ctx, 'proj-2', 'model-a', 'mm-1')).toBe(true);
    });

    it('getExecutor rebuilds the singleton when level changes', () => {
        const ctx = createExecutionContext('proj-1', 'model-a', 'mm-1', 'M2');
        expect(needsNewExecutor(ctx, 'proj-1', 'model-a', 'mm-1', 'M1')).toBe(true);
    });

    it('getExecutor rebuilds the singleton when modelId changes', () => {
        const ctx = createExecutionContext('proj-1', 'model-a', 'mm-1');
        expect(needsNewExecutor(ctx, 'proj-1', 'model-b', 'mm-1')).toBe(true);
    });

    it('getExecutor rebuilds the singleton when scopeBound changes, an absent flag reading as false', () => {
        const unbound = createExecutionContext('proj-1', 'model-a', 'mm-1', 'M1');
        expect(needsNewExecutor(unbound, 'proj-1', 'model-a', 'mm-1', 'M1', true)).toBe(true);
        expect(needsNewExecutor(unbound, 'proj-1', 'model-a', 'mm-1', 'M1', false)).toBe(false);
    });
});
