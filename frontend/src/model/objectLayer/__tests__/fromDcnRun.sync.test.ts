/**
 * Front end C under the Sync step mode on the pipe (slice 3c, P-2026-12-04-1858,
 * R-DCN-63; discovery docs/discovery/discovery_2026-12-04_object_layer_dcn_3c.md).
 *
 * The golden is the `.smv` of `fixtures/dcn/pipeDcn.ts` under Sync; regenerate
 * it with OL_WRITE_GOLDENS=1 on this file only and check it by hand. Each rule
 * test builds its run inside the test and names the mapping rule it pins, so
 * that a mutation of the rule fails an assertion, not the load.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dcnRunToSmv, fromDcnRun } from '../fromDcnRun';
import { olAnd, olOr } from '../olFlatten';
import { loadPipeRun } from './fixtures/dcn/pipeDcn';
import type { PipeOptions } from './fixtures/dcn/pipeDcn';

const GOLDEN = new URL('./fixtures/dcn/pipe.smv', import.meta.url);

const smvOf = (o?: PipeOptions): string => {
    const run = loadPipeRun(o);
    const r = dcnRunToSmv(run.step, run.snapshot);
    if (!r.ok) throw new Error(JSON.stringify(r.defects));
    return r.smv;
};

/** The program of the pipe, its operations by name and the comments of `pipe`. */
const pipe = (o?: PipeOptions) => {
    const run = loadPipeRun(o);
    const r = fromDcnRun(run.step, run.snapshot);
    if (!r.ok) throw new Error(JSON.stringify(r.defects));
    const obj = r.program.objects.find(x => x.name === 'pipe');
    const ops = (r.program.classes ?? []).find(c => c.name === obj?.class)?.operations ?? [];
    const op = (name: string) => {
        const x = ops.find(y => y.name === name);
        if (!x) throw new Error(`no operation ${name}`);
        return x;
    };
    return { program: r.program, op, comments: obj?.comments ?? {} };
};

describe('fromDcnRun pipe: golden', () => {
    it('pipe.smv is byte-identical', () => {
        const text = smvOf();
        if (process.env.OL_WRITE_GOLDENS) writeFileSync(GOLDEN, text);
        expect(text).toBe(readFileSync(GOLDEN, 'utf8'));
    });
});

describe('fromDcnRun pipe: Sync mapping rules', () => {
    it('the step mode is the one the model declares, Interleave when unset (R-DCN-63)', () => {
        expect(pipe({ step: 'sync' }).program.stepMode).toBe('sync');
        expect(pipe({ step: undefined }).program.stepMode).toBe('interleave');
        expect(smvOf({ step: 'sync' })).toContain('step mode sync.');
        expect(smvOf({ step: undefined })).toContain('step mode interleave.');
    });

    it('under Interleave no pair of operations halts: no haltWhen, no note', () => {
        const { op, comments } = pipe({ step: undefined });
        for (const name of ['feed', 'drop', 'shift1', 'clear', 'shift2', 'cap']) expect(op(name).haltWhen).toBeUndefined();
        expect(comments).toEqual({});
    });

    it('only operations of one event pair: feed and drop both write s0 on two events and do not halt', () => {
        const { op, comments } = pipe();
        expect(op('feed').haltWhen).toBeUndefined();
        expect(op('drop').haltWhen).toBeUndefined();
        expect(comments.feed).toBeUndefined();
    });

    it('a pair writing one slot halts on the first of the pair when both write it (and of the two guards)', () => {
        const { op, comments } = pipe();
        const pre = (name: string) => {
            const p = op(name).pre;
            if (p === undefined) throw new Error(`${name}: no pre`);
            return p;
        };
        const clear = pre('clear'), shift2 = pre('shift2'), cap = pre('cap');
        expect(op('clear').haltWhen).toEqual(olOr([olAnd([clear, shift2]), olAnd([clear, cap])]));
        expect(op('shift2').haltWhen).toEqual(olAnd([shift2, cap]));
        expect(op('cap').haltWhen).toBeUndefined();
        expect(op('shift1').haltWhen).toBeUndefined();
        expect(comments.clear).toBe('under Sync halts when it writes s2 with shift2, s2 with cap in one step: double-assignment (R-SIM-17)');
        expect(comments.shift2).toBe('under Sync halts when it writes s2 with cap in one step: double-assignment (R-SIM-17)');
    });

    it('a pair whose two guards are TRUE halts on every firing: halt, no body, no haltWhen', () => {
        const { op } = pipe({ step: 'sync', invariants: { Busy: 'true', High: 'true' } });
        expect(op('shift2').halt).toBe(true);
        expect(op('shift2').body).toEqual([]);
        expect(op('shift2').haltWhen).toBeUndefined();
        expect(op('cap').halt).toBeUndefined();
        expect(op('cap').body).not.toEqual([]);
    });
});
