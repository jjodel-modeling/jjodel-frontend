/**
 * Front end C for the DCN nucleus (slice 3a, P-2026-12-04-1605; discovery
 * docs/discovery/discovery_2026-12-04_object_layer_dcn_3a.md §4).
 *
 * The goldens are the `.smv` of the committed ranged drone and of its reduced
 * copy; regenerate them with OL_WRITE_GOLDENS=1 and check them by hand. The
 * rule tests read the generated text of the reduced drone: each names the
 * mapping rule it pins, so that a mutation of the rule changes what it reads.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { dcnPersistence, dcnResponse, dcnRunToSmv, fromDcnRun } from '../fromDcnRun';
import type { DcnRunSmvResult } from '../fromDcnRun';
import { olToSmv } from '../olToSmv';
import { olPrintFormula } from '../olPrint';
import type { OlFormula, OlProgram } from '../olTypes';
import { SmvNamer } from '../smvNames';
import { loadDroneRun } from './fixtures/dcn/droneDcn';
import type { DroneRun } from './fixtures/dcn/droneDcn';
import type { DcnStepModel } from '../../simulation/dcn/dcnStep';

const goldenUrl = (name: string): URL => new URL(`./fixtures/dcn/${name}.smv`, import.meta.url);

const ok = (r: DcnRunSmvResult): Extract<DcnRunSmvResult, { ok: true }> => {
    if (!r.ok) throw new Error(JSON.stringify(r.defects));
    return r;
};

/** The lines of section `head` (up to the next top-level keyword), trimmed. */
function section(smv: string, head: string): string[] {
    const out: string[] = [];
    let inside = false;
    for (const line of smv.split('\n')) {
        if (/^[A-Z]+\b/.test(line)) {
            inside = line.startsWith(head);
            if (inside && line.trim() !== head) out.push(line.slice(head.length).trim());
            continue;
        }
        if (inside && line.trim() !== '') out.push(line.trim());
    }
    return out;
}

let reduced: DroneRun;
let full: DroneRun;
let smvReduced: Extract<DcnRunSmvResult, { ok: true }>;

beforeAll(async () => {
    reduced = await loadDroneRun({ reduced: true });
    full = await loadDroneRun();
    smvReduced = ok(dcnRunToSmv(reduced.step, reduced.snapshot, { coherence: reduced.coherence }));
}, 60_000);

describe('fromDcnRun: goldens', () => {
    for (const name of ['drone_reduced', 'drone'] as const) {
        it(`${name}.smv is byte-identical`, () => {
            const run = name === 'drone' ? full : reduced;
            const text = ok(dcnRunToSmv(run.step, run.snapshot, { coherence: run.coherence })).smv;
            if (process.env.OL_WRITE_GOLDENS) writeFileSync(goldenUrl(name), text);
            expect(text).toBe(readFileSync(goldenUrl(name), 'utf8'));
        });
    }
});

describe('fromDcnRun: mapping rules on the reduced drone', () => {
    const define = (name: string): string => {
        const line = section(smvReduced.smv, 'DEFINE').find(l => l.startsWith(`${name} :=`));
        if (line === undefined) throw new Error(`no ${name}`);
        return line.slice(name.length + 3).trim().replace(/;$/, '');
    };

    it('state variables: the written slots with their ranges and enums, then halted (R-DCN-64)', () => {
        expect(section(smvReduced.smv, 'VAR')).toEqual([
            'dji_battery : 0..20;', 'dji_speed : 0..15;', 'dji_power : -1..15;', 'dji_distance : 0..10;',
            'temp_status : {OK, Fault, Calibrating};', 'wind_status : {OK, Fault, Calibrating};',
            'rain_status : {OK, Fault, Calibrating};', 'humidity_status : {OK, Fault, Calibrating};', 'halted : boolean;',
        ]);
    });

    it('initial values of the written slots, and !halted', () => {
        expect(section(smvReduced.smv, 'INIT')).toEqual([
            'dji_battery = 15 & dji_speed = 0 & dji_power = 0 & dji_distance = 0 & temp_status = OK & wind_status = OK & rain_status = OK & humidity_status = OK & !halted;',
        ]);
    });

    it('events: dcn_tick for monitors, call_<obj>_<op> for invocations', () => {
        expect(define('en_dji_charge')).toMatch(/^ev = dcn_tick & /);
        expect(define('en_dji_drain')).toMatch(/^ev = dcn_tick & /);
        expect(define('en_dji_takeOff')).toMatch(/^ev = call_dji_takeOff & /);
        expect(define('en_temp_reset')).toBe('ev = call_temp_reset');
    });

    it('pre: the folded invariant of the classifying dynamic class (takeOff from Ready, battery == 20)', () => {
        expect(define('en_dji_takeOff')).toBe('ev = call_dji_takeOff & (((dji_distance = 0) & (dji_speed = 0)) & (dji_battery = 20))');
        expect(define('en_dji_charge')).toBe('ev = dcn_tick & (((dji_distance = 0) & (dji_speed = 0)) & (dji_battery < 20))');
    });

    it('halts: domain of each written slot, then unclassified as the OR of the invariants on the post-state', () => {
        const h = define('halt_dji_charge');
        expect(h.startsWith('!((dji_battery + 1) in 0..20) | !((((((dji_distance = 0) & (dji_speed = 0)) & ((dji_battery + 1) < 20))')).toBe(true);
    });

    it('halts: ambiguous as the pairwise conjunction, only for non-overlapping classifications', () => {
        const h = define('halt_temp_reset');
        expect(h.endsWith('| !!((3 <= 8) & ((3 > 8) & (3 <= 12)))')).toBe(true);
    });

    it('body: the post-state of a write, kept on halt', () => {
        expect(smvReduced.smv).toContain('next(dji_battery) = (halt_dji_charge ? dji_battery : (dji_battery + 1))');
        expect(smvReduced.smv).toContain('next(dji_speed) = (halt_dji_takeOff ? dji_speed : 1)');
    });

    it('enum literals: a write of SensorStatus.Fault is the literal Fault', () => {
        expect(smvReduced.smv).toContain('next(temp_status) = (halt_temp_injectFailure ? temp_status : Fault)');
    });

    it('coherence: phi reads the unwritten vmax as 15 (R-DCN-6 narrowed)', () => {
        expect(section(smvReduced.smv, 'INVARSPEC')).toEqual(['!halted;', '(dji_speed <= 15);']);
    });
});

describe('fromDcnRun: patched entries of the reduced drone', () => {
    type Patch = { readonly precondition?: string; readonly body?: readonly string[] };
    const patched = (element: string, p: Patch): DcnStepModel => {
        const c = reduced.step.model.compiled;
        const entries = new Map([...c.entries].map(([k, e]) => [k, reduced.nameOf(e.element) !== element ? e : {
            ...e, body: p.body ?? e.body, guard: { ...e.guard, precondition: p.precondition ?? e.guard.precondition },
        }]));
        return { ...reduced.step, model: { ...reduced.step.model, compiled: { ...c, entries } } } as DcnStepModel;
    };
    const program = (element: string, p: Patch) => {
        const r = fromDcnRun(patched(element, p), reduced.snapshot);
        if (!r.ok) throw new Error(JSON.stringify(r.defects));
        const dji = r.program.objects.find(o => o.name === 'dji');
        const op = (r.program.classes ?? []).find(c => c.name === dji?.class)?.operations?.find(o => o.name === element);
        return { op, comment: dji?.comments?.[element] ?? '', smv: ok(dcnRunToSmv(patched(element, p), reduced.snapshot)).smv };
    };

    it('precondition: folded and conjoined after the invariant', () => {
        expect(program('rampUp', { precondition: 'self.speed < 3' }).smv)
            .toContain('en_dji_rampUp := ev = call_dji_rampUp & (((dji_battery > 0) & (dji_speed > 0)) & (dji_speed < 3));');
    });

    it('precondition: an unwritten attribute folds to its constant (vmax is 15)', () => {
        expect(program('rampUp', { precondition: 'self.vmax > self.speed' }).smv)
            .toContain('en_dji_rampUp := ev = call_dji_rampUp & (((dji_battery > 0) & (dji_speed > 0)) & (15 > dji_speed));');
    });

    it('a guard defect: pre FALSE and the reason as a comment (R-OL-6)', () => {
        const p = program('rampUp', { precondition: 'self.nosuch > 0' });
        expect(p.op?.pre).toEqual({ type: 'Literal', value: false, dataType: 'EBoolean' });
        expect(p.comment).toMatch(/^never enabled, guard defect/);
    });

    it('a slot written twice: the operation halts on every firing (A1)', () => {
        const p = program('takeOff', { body: ['self.speed := 1', 'self.speed := 2'] });
        expect(p.op?.halt).toBe(true);
        expect(p.op?.body).toEqual([]);
        expect(p.comment).toMatch(/double-assignment/);
    });

    it('an undeclared slot: the operation halts on every firing', () => {
        const p = program('takeOff', { body: ['self.nosuch := 1'] });
        expect(p.op?.halt).toBe(true);
        expect(p.comment).toMatch(/^halts on every firing/);
    });

    it('a single write: no halt', () => {
        const p = program('takeOff', { body: ['self.speed := 2'] });
        expect(p.op?.halt).toBeUndefined();
        expect(p.op?.body).toHaveLength(1);
    });
});

describe('fromDcnRun: refusals', () => {
    it('a redefinition of a transition that is not in the run is untranslatable (3b)', () => {
        const real = reduced.step.model.compiled.net.transitions[0].id;
        const step = { ...reduced.step, redefines: new Map([[real, 'nope']]) } as unknown as typeof reduced.step;
        const r = fromDcnRun(step, reduced.snapshot);
        expect(r.ok).toBe(false);
        if (!r.ok) {
            expect(r.defects[0].code).toBe('untranslatable');
            expect(r.defects[0].message).toMatch(/redefines nope, which is no transition of the run/);
        }
    });
});

describe('R-OL-17 encodings', () => {
    const c: OlFormula = { kind: 'atom', expr: { type: 'Literal', value: true, dataType: 'EBoolean' } } as unknown as OlFormula;
    type Unary = Extract<OlFormula, { readonly arg: OlFormula }>;
    const depth = (f: OlFormula): number => (f.kind === 'X' ? 1 + depth(f.arg) : 0);
    const conj = (f: OlFormula): OlFormula[] => (f.kind === 'and' ? [...conj(f.left), ...conj(f.right)] : [f]);
    const body = (f: OlFormula): OlFormula[] => {
        expect(f.kind).toBe('G');
        const inner = (f as Unary).arg;
        expect(inner.kind).toBe('not');
        return conj((inner as Unary).arg);
    };

    for (const k of [0, 1, 2]) {
        it(`persistence k=${k}: k+1 shifted copies and a live guard at max(k-1, 0)`, () => {
            const parts = body(dcnPersistence(c, k));
            expect(parts).toHaveLength(k + 2);
            expect(parts.slice(0, k + 1).map(depth)).toEqual(Array.from({ length: k + 1 }, (_, j) => j));
            expect(depth(parts[k + 1])).toBe(Math.max(k - 1, 0));
        });

        it(`response k=${k}: the trigger, k+1 negated responses and the live guard`, () => {
            const parts = body(dcnResponse(c, c, k));
            expect(parts).toHaveLength(k + 3);
            expect(depth(parts[0])).toBe(0);
            expect(parts.slice(1, k + 2).map(depth)).toEqual(Array.from({ length: k + 1 }, (_, j) => j));
            expect(depth(parts[k + 2])).toBe(Math.max(k - 1, 0));
        });
    }
});

describe('the halted formula atom (R-OL-18)', () => {
    const program = {
        name: 'h', stepMode: 'interleave', events: [{ name: 'e' }],
        classes: [{ name: 'C', features: [{ kind: 'attribute', name: 'b', type: { kind: 'boolean' }, isFrozen: false }], operations: [] }],
        objects: [{ name: 'o', class: 'C', values: [{ feature: 'b', expr: { type: 'Literal', value: false, dataType: 'EBoolean' } }] }],
        properties: [{ kind: 'invar', formula: { kind: 'halted' } }],
    } as unknown as OlProgram;

    it('olToSmv prints it as halted', () => {
        const out = olToSmv(program);
        if (!out.ok) throw new Error(JSON.stringify(out.defects));
        expect(section(out.smv, 'INVARSPEC')).toEqual(['!halted;', 'halted;']);
    });

    it('olPrint prints it as halted', () => {
        expect(olPrintFormula({ kind: 'halted' })).toBe('halted');
    });
});

describe('SmvNamer.elementAs', () => {
    it('names an element by the given raw name, once and uniquely', () => {
        const n = new SmvNamer({} as never);
        const a = n.elementAs('id1', 'call_x');
        const b = n.elementAs('id2', 'call_x');
        expect(a).toBe('call_x');
        expect(b).not.toBe(a);
        expect(n.elementAs('id1', 'other')).toBe(a);
    });
});
