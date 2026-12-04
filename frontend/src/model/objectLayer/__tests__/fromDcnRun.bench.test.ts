/**
 * Front end C on the bench model with `land` and its redefinition in Flying
 * (slice 3b, P-2026-12-04-1737, R-OL-10; discovery
 * docs/discovery/discovery_2026-12-04_object_layer_dcn_3b.md).
 *
 * The goldens are the `.smv` of the three variants of `fixtures/dcn/benchDcn.ts`;
 * regenerate them with OL_WRITE_GOLDENS=1 on this file only and check them by
 * hand. Each rule test builds its run inside the test and names the mapping
 * rule it pins, so that a mutation of the rule fails an assertion, not the load.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dcnRunToSmv, fromDcnRun } from '../fromDcnRun';
import type { DcnRunSmvResult } from '../fromDcnRun';
import { BENCH_VARIANTS, loadBenchRun } from './fixtures/dcn/benchDcn';
import type { BenchOptions, BenchVariant } from './fixtures/dcn/benchDcn';

const goldenUrl = (name: string): URL => new URL(`./fixtures/dcn/${name}.smv`, import.meta.url);
const GOLDEN: Record<BenchVariant, string> = { bench: 'bench', pre: 'bench_pre', double: 'bench_double' };

const smvOf = (o: BenchOptions): string => {
    const run = loadBenchRun(o);
    const r: DcnRunSmvResult = dcnRunToSmv(run.step, run.snapshot);
    if (!r.ok) throw new Error(JSON.stringify(r.defects));
    return r.smv;
};

/** The right-hand side of `name := ...;` in the DEFINE section. */
const define = (smv: string, name: string): string => {
    const line = smv.split('\n').map(l => l.trim()).find(l => l.startsWith(`${name} :=`));
    if (line === undefined) throw new Error(`no ${name}`);
    return line.slice(name.length + 3).trim().replace(/;$/, '');
};

/** The operation `land` of dji and its comment. */
const land = (o: BenchOptions) => {
    const run = loadBenchRun(o);
    const r = fromDcnRun(run.step, run.snapshot);
    if (!r.ok) throw new Error(JSON.stringify(r.defects));
    const dji = r.program.objects.find(x => x.name === 'dji');
    const ops = (r.program.classes ?? []).find(c => c.name === dji?.class)?.operations ?? [];
    return { ops, op: ops.find(x => x.name === 'land'), comment: dji?.comments?.land ?? '' };
};

const STATIC = '(dji_speed < 2)';
const FLYING = '((dji_battery > 0) & (dji_speed > 0))';

describe('fromDcnRun bench: goldens', () => {
    for (const v of Object.keys(GOLDEN) as BenchVariant[]) {
        it(`${GOLDEN[v]}.smv is byte-identical`, () => {
            const text = smvOf(BENCH_VARIANTS[v]);
            if (process.env.OL_WRITE_GOLDENS) writeFileSync(goldenUrl(GOLDEN[v]), text);
            expect(text).toBe(readFileSync(goldenUrl(GOLDEN[v]), 'utf8'));
        });
    }
});

describe('fromDcnRun bench: R-OL-10 mapping rules', () => {
    it('a redefinition is no operation and no event of its own', () => {
        const smv = smvOf(BENCH_VARIANTS.pre);
        const ivar = (name: string): string[] => (new RegExp(`^\\s+${name} : \\{(.*)\\};`, 'm').exec(smv)?.[1] ?? '').split(', ');
        expect(ivar('sel').filter(s => s.startsWith('dji_land'))).toEqual(['dji_land']);
        expect(ivar('ev').filter(s => s.includes('land'))).toEqual(['call_dji_land']);
        expect(land(BENCH_VARIANTS.pre).ops.filter(o => o.name.startsWith('land')).map(o => o.name)).toEqual(['land']);
    });

    it('pre: the disjunction of the static guard and the redefinition guard', () => {
        expect(define(smvOf(BENCH_VARIANTS.pre), 'en_dji_land')).toBe(`ev = call_dji_land & (${STATIC} | ${FLYING})`);
    });

    it('a write is gated by the guard of the contribution that makes it', () => {
        const smv = smvOf(BENCH_VARIANTS.pre);
        expect(smv).toContain(`next(dji_speed) = (halt_dji_land ? dji_speed : (${STATIC} ? 0 : dji_speed))`);
        expect(smv).toContain(`next(dji_distance) = (halt_dji_land ? dji_distance : (${FLYING} ? 0 : dji_distance))`);
    });

    it('a write of a contribution whose guard is TRUE is ungated', () => {
        const smv = smvOf(BENCH_VARIANTS.bench);
        expect(smv).toContain('next(dji_speed) = (halt_dji_land ? dji_speed : 0)');
        expect(smv).toContain(`next(dji_distance) = (halt_dji_land ? dji_distance : (${FLYING} ? 0 : dji_distance))`);
        // The printer folds `TRUE ? v : x` too, so the rule is read on the program, not on the text.
        const speed = land(BENCH_VARIANTS.bench).op?.body.find(a => a.kind === 'assign' && (a.target as { attribute: string }).attribute === 'speed');
        expect(speed?.kind === 'assign' ? speed.value : null).toMatchObject({ type: 'Literal', value: 0 });
    });

    it('two contributions writing one slot: chained in order, and both active halts (haltWhen, A1)', () => {
        const smv = smvOf(BENCH_VARIANTS.double);
        expect(smv).toContain(`next(dji_speed) = (halt_dji_land ? dji_speed : (${STATIC} ? 0 : (${FLYING} ? 0 : dji_speed)))`);
        expect(define(smv, 'halt_dji_land')).toContain(`(${STATIC} & ${FLYING})`);
        expect(define(smvOf(BENCH_VARIANTS.pre), 'halt_dji_land')).not.toContain(`(${STATIC} & ${FLYING})`);
        expect(land(BENCH_VARIANTS.double).op?.haltWhen).toBeDefined();
        expect(land(BENCH_VARIANTS.pre).op?.haltWhen).toBeUndefined();
    });

    it('a redefinition whose body halts every time: haltWhen is its guard, its writes are dropped', () => {
        const { op, comment } = land({ landPre: 'self.speed < 2', flyingLandBody: ['self.nosuch := 1'] });
        expect(op?.halt).toBeUndefined();
        expect(op?.haltWhen).toBeDefined();
        expect(op?.body.map(a => (a.kind === 'assign' ? (a.target as { attribute: string }).attribute : a.kind))).toEqual(['speed']);
        expect(comment).toMatch(/^halts when the redefinition in Flying is enabled: /);
        const smv = smvOf({ landPre: 'self.speed < 2', flyingLandBody: ['self.nosuch := 1'] });
        expect(define(smv, 'halt_dji_land')).toContain(FLYING);
    });

    it('a contribution with guard TRUE whose body halts every time: the operation halts on every firing', () => {
        const { op, comment } = land({ landBody: ['self.nosuch := 1'] });
        expect(op?.halt).toBe(true);
        expect(op?.haltWhen).toBeUndefined();
        expect(op?.body).toEqual([]);
        expect(comment).toMatch(/^halts when the static operation is enabled: /);
    });

    it('a redefinition with a guard defect is dropped, with the reason as a comment (R-OL-6)', () => {
        const o = { landPre: 'self.speed < 2', flyingLandPre: 'self.nosuch > 0' };
        const { op, comment } = land(o);
        expect(comment).toMatch(/^the redefinition in Flying never enabled, guard defect \(R-OL-6\): /);
        expect(op?.body.map(a => (a.kind === 'assign' ? (a.target as { attribute: string }).attribute : a.kind))).toEqual(['speed']);
        expect(define(smvOf(o), 'en_dji_land')).toBe(`ev = call_dji_land & ${STATIC}`);
    });
});
