/**
 * classificationSpace (P-2026-11-28-1800, R-DCN-47, R-DCN-48): the satisfiable classifications of a viewpoint.
 *
 * Every witness is checked against a predicate written here in TypeScript, not by the JjEL evaluator the module
 * uses, so a wrong context or a wrong evaluation shows as a disagreement.
 */

import { describe, it, expect } from 'vitest';
import { parseExpressionStrict } from '../../../jjel/parser';
import type { JjelExpression } from '../../../jjel/types/ast';
import { slotPlace, statePlace } from '../../../jjel/transform';
import type { JjelPlace } from '../../../jjel/transform';
import { classificationSpace, CLASSIFICATION_SPACE_CAP } from '../classificationSpace';
import type { Classification, ClassificationSpace, ClassificationSpaceDefect, ClassificationSpaceInput, PlaceDomain, PlaceValue } from '../classificationSpace';

function parse(text: string): JjelExpression {
    const r = parseExpressionStrict(text);
    expect(r.errors, text).toEqual([]);
    return r.expression!;
}

function space(input: ClassificationSpaceInput): ClassificationSpace {
    const out = classificationSpace(input);
    if (out.kind === 'defect') throw new Error(`unexpected defect: ${out.detail}`);
    return out;
}

function defect(input: ClassificationSpaceInput): ClassificationSpaceDefect {
    const out = classificationSpace(input);
    if (out.kind !== 'defect') throw new Error(`expected a defect, got ${out.classifications.length} classifications`);
    return out;
}

const range = (min: number, max: number): PlaceDomain => ({ kind: 'range', min, max });
const names = (cs: Classification[]) => cs.map(c => c.classes);
const num = (w: Map<JjelPlace, PlaceValue>, p: JjelPlace) => w.get(p) as number;

// ── Mode (fixture dcn-drone-fixture.ts, JjEL spelling) ────────────────────────────────────────────────────────────

const battery = slotPlace('battery'), distance = slotPlace('distance'), speed = slotPlace('speed');
const MODE: Record<string, string> = {
    Charging: 'self.distance == 0 and self.speed == 0 and self.battery < 100',
    Ready: 'self.distance == 0 and self.speed == 0 and self.battery == 100',
    Flying: 'self.battery > 0 and self.speed > 0',
    Empty: 'self.battery == 0',
};
const MODE_ORACLE: Record<string, (b: number, d: number, s: number) => boolean> = {
    Charging: (b, d, s) => d === 0 && s === 0 && b < 100,
    Ready: (b, d, s) => d === 0 && s === 0 && b === 100,
    Flying: (b, _d, s) => b > 0 && s > 0,
    Empty: b => b === 0,
};
const modeInput = (): ClassificationSpaceInput => ({
    classes: Object.entries(MODE).map(([name, text]) => ({ name, invariant: parse(text) })),
    domains: new Map([[battery, range(0, 100)], [distance, range(0, 50)], [speed, range(0, 10)]]),
    overlapping: true,
    complete: true,
});

describe('classificationSpace — Mode', () => {
    it('has exactly the six classifications of the discovery §8.5, the empty set last and unclassified', () => {
        const s = space(modeInput());
        expect(names(s.classifications)).toEqual([['Charging'], ['Empty'], ['Flying'], ['Ready'], ['Charging', 'Empty'], []]);
        expect(s.classifications.map(c => c.kind)).toEqual(['classified', 'classified', 'classified', 'classified', 'classified', 'unclassified']);
    });

    it('every witness satisfies exactly its classes', () => {
        for (const c of space(modeInput()).classifications) {
            const [b, d, sp] = [num(c.witness, battery), num(c.witness, distance), num(c.witness, speed)];
            const holding = Object.keys(MODE_ORACLE).filter(k => MODE_ORACLE[k](b, d, sp)).sort();
            expect(holding, `witness b=${b} d=${d} s=${sp}`).toEqual(c.classes);
            // Keyed by the caller's own place objects.
            expect(c.witness.size).toBe(3);
            for (const p of [battery, distance, speed]) expect(c.witness.has(p)).toBe(true);
        }
    });

    it('uses the representatives: 4 x 3 x 3 = 36 valuations, three orders below the product 51 x 11 x 101', () => {
        const s = space(modeInput());
        expect(s.method).toBe('representatives');
        // battery {0,1,99,100}, distance {0,1,50}, speed {0,1,10}.
        expect(s.valuations).toBe(36);
        expect(s.valuations * 100).toBeLessThan(51 * 11 * 101);
    });
});

// ── Alert, the sensor reads folded to places by hand ─────────────────────────────────────────────────────────────

// Three readings as slots of self, the rain as a state access, so both kinds of place are evaluated.
const wind = slotPlace('wind'), temperature = slotPlace('temperature'), humidity = slotPlace('humidity'), rain = statePlace('self', 'rain');
const W = 'self.wind', T = 'self.temperature', H = 'self.humidity', R = 'self.[rain]';
const ALERT: Record<string, string> = {
    Safe: `${W} <= 8 and ${T} >= 0 and ${T} <= 35 and ${H} <= 60 and ${R} == 0`,
    Moderate: `${W} > 8 and ${W} <= 12 and ${T} >= -5 and ${T} <= 35 and ${H} <= 80 and ${R} <= 2`,
    Adverse: `${W} > 12 and (${T} < -5 or ${T} > 35) and ${H} > 80 and ${R} > 2`,
};
const ALERT_ORACLE: Record<string, (w: number, t: number, h: number, r: number) => boolean> = {
    Safe: (w, t, h, r) => w <= 8 && t >= 0 && t <= 35 && h <= 60 && r === 0,
    Moderate: (w, t, h, r) => w > 8 && w <= 12 && t >= -5 && t <= 35 && h <= 80 && r <= 2,
    Adverse: (w, t, h, r) => w > 12 && (t < -5 || t > 35) && h > 80 && r > 2,
};
const alertInput = (): ClassificationSpaceInput => ({
    classes: Object.entries(ALERT).map(([name, text]) => ({ name, invariant: parse(text) })),
    domains: new Map([[wind, range(0, 30)], [temperature, range(-20, 50)], [humidity, range(0, 100)], [rain, range(0, 10)]]),
    overlapping: false,
    complete: true,
});

describe('classificationSpace — Alert', () => {
    it('finds Adverse, Moderate, Safe and the unclassified empty set, none ambiguous', () => {
        // By hand: the wind splits the three classes (<= 8, 9..12, > 12), so no two hold together; each is satisfiable
        // (e.g. Adverse at wind 13, temperature -20, humidity 81, rain 3), and wind 0 with temperature -20 is none.
        const s = space(alertInput());
        expect(names(s.classifications)).toEqual([['Adverse'], ['Moderate'], ['Safe'], []]);
        expect(s.classifications.map(c => c.kind)).toEqual(['classified', 'classified', 'classified', 'unclassified']);
    });

    it('every witness, the unclassified one included, has exactly its classes', () => {
        for (const c of space(alertInput()).classifications) {
            const v = [wind, temperature, humidity, rain].map(p => num(c.witness, p)) as [number, number, number, number];
            const holding = Object.keys(ALERT_ORACLE).filter(k => ALERT_ORACLE[k](...v)).sort();
            expect(holding, `witness ${v.join(', ')}`).toEqual(c.classes);
            if (c.kind === 'unclassified') expect(holding).toEqual([]);
            if (c.kind === 'ambiguous') expect(holding.length).toBeGreaterThan(1);
        }
    });

    it('uses the representatives: 8 x 11 x 8 x 5 = 3520 valuations', () => {
        const s = space(alertInput());
        expect(s.method).toBe('representatives');
        // wind {0,7,8,9,11,12,13,30}; temperature {-20,-6,-5,-4,-1,0,1,34,35,36,50}; humidity {0,59,60,61,79,80,81,100}; rain {0,1,2,3,10}.
        expect(s.valuations).toBe(3520);
    });

    it('in an overlapping viewpoint a pair that holds together is classified; in a non-overlapping one it is ambiguous', () => {
        const input = (overlapping: boolean): ClassificationSpaceInput => ({
            classes: [{ name: 'Calm', invariant: parse(`${W} <= 10`) }, { name: 'Gusty', invariant: parse(`${W} >= 5`) }],
            domains: new Map([[wind, range(0, 30)]]),
            overlapping,
            complete: false,
        });
        const amb = space(input(false)).classifications;
        expect(names(amb)).toEqual([['Calm'], ['Gusty'], ['Calm', 'Gusty']]);
        const pair = amb[2];
        expect(pair.kind).toBe('ambiguous');
        const w = num(pair.witness, wind);
        expect(w <= 10 && w >= 5).toBe(true);
        expect(space(input(true)).classifications[2].kind).toBe('classified');
    });
});

// ── The fallback to the full product ────────────────────────────────────────────────────────────────────────────

describe('classificationSpace — fallback', () => {
    const a = slotPlace('a'), b = slotPlace('b');
    const fallbackInput = (max: number): ClassificationSpaceInput => ({
        classes: [{ name: 'Big', invariant: parse('self.a + self.b > 5') }, { name: 'Twin', invariant: parse('self.a == self.b') }],
        domains: new Map([[a, range(0, max)], [b, range(0, max)]]),
        overlapping: true,
        complete: true,
    });

    it('goes to the full product and agrees with a brute-force oracle', () => {
        const s = space(fallbackInput(4));
        expect(s.method).toBe('product');
        expect(s.valuations).toBe(25);
        const oracle = new Set<string>();
        for (let x = 0; x <= 4; x++) {
            for (let y = 0; y <= 4; y++) oracle.add(JSON.stringify([...(x + y > 5 ? ['Big'] : []), ...(x === y ? ['Twin'] : [])]));
        }
        expect(new Set(s.classifications.map(c => JSON.stringify(c.classes)))).toEqual(oracle);
        for (const c of s.classifications) {
            const [x, y] = [num(c.witness, a), num(c.witness, b)];
            expect([...(x + y > 5 ? ['Big'] : []), ...(x === y ? ['Twin'] : [])]).toEqual(c.classes);
        }
    });

    it('returns a defect naming the atom and the size when the product exceeds the cap', () => {
        const d = defect(fallbackInput(999));
        expect(d.reason).toBe('too-large');
        expect(d.size).toBe(1_000_000);
        expect(d.size!).toBeGreaterThan(CLASSIFICATION_SPACE_CAP);
        expect(d.detail).toContain('self.a + self.b > 5');
        expect(d.atom).toBeDefined();
    });
});

// ── Defects ─────────────────────────────────────────────────────────────────────────────────────────────────────

describe('classificationSpace — defects', () => {
    it('a place read with no domain is a defect naming it (R-DCN-48)', () => {
        const input = modeInput();
        input.domains.delete(speed);
        const d = defect(input);
        expect(d.reason).toBe('no-domain');
        expect(d.place).toEqual(speed);
        expect(d.detail).toContain('self.speed');
    });

    it('an invariant that throws is a defect, not a false', () => {
        const x = slotPlace('x');
        const d = defect({
            classes: [{ name: 'Ok', invariant: parse('self.x > 1') }, { name: 'Bad', invariant: parse('self.x.[level] == 1') }],
            domains: new Map([[x, range(0, 3)]]), overlapping: false, complete: true,
        });
        expect(d.reason).toBe('evaluation');
        expect(d.className).toBe('Bad');
        expect(d.detail).toContain('exception');
    });

    it('an invariant that returns a number is a defect', () => {
        const x = slotPlace('x');
        const d = defect({ classes: [{ name: 'N', invariant: parse('self.x + 1') }], domains: new Map([[x, range(0, 3)]]), overlapping: false, complete: true });
        expect(d.reason).toBe('evaluation');
        expect(d.detail).toContain('non-boolean');
    });
});

// ── Purity ──────────────────────────────────────────────────────────────────────────────────────────────────────

describe('classificationSpace — purity', () => {
    it('leaves its input as it was', () => {
        for (const make of [modeInput, alertInput]) {
            const input = make();
            const before = JSON.stringify({ classes: input.classes, domains: [...input.domains], o: input.overlapping, c: input.complete });
            space(input);
            expect(JSON.stringify({ classes: input.classes, domains: [...input.domains], o: input.overlapping, c: input.complete })).toBe(before);
        }
    });
});
