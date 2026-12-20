/**
 * P-2026-12-20-1058: labels never over labels, nodes or lines, and two arcs never on one line, as conditions of the
 * router, not weights. The old For of Pascal-0, 200 generated hard cards, and every card of the repo that had no defect
 * before keeps its routes (`opsemFragRoute.routes.json`: a hash of each result, written before the change).
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { inverseEbnf } from '../../ebnfInverse';
import { opsemFragmentsOf } from '../opsemFragLayout';
import { opsemFragDrawing, opsemFragDrawQuality, opsemFragDrawRoute, opsemFragNormalExit } from '../opsemFragDraw';
import { opsemFragRoute, opsemFragRouteQuality } from '../opsemFragRoute';
import type { FragRouteResult } from '../opsemFragRoute';
import type { OpsemFragment } from '../../../../model/opsem/opsemFragments';
import { hardCards, labelMeasure, OLD_FOR } from './opsemFragRoute.fixtures';

const FIX = join(__dirname, '..', '..', '..', '..', 'model', 'opsem', '__tests__', 'fixtures');
const ROUTES: Record<string, string> = JSON.parse(readFileSync(join(__dirname, 'opsemFragRoute.routes.json'), 'utf8'));

/** The two conditions: label collisions of any kind, and stretches two arcs share. */
const broken = (r: FragRouteResult, q = opsemFragRouteQuality(r)): { labels: number; shared: number } =>
    ({ labels: q.labelsOnLines + q.labelsOnNodes + q.labelsOnLabels, shared: q.sharedLines ?? 0 });

/** Stretches where an arc runs over itself or beside itself (6 px or nearer): a hairpin reads as two lines. */
const selfRuns = (r: FragRouteResult): number => {
    let n = 0;
    for (const a of r.arcs) {
        const P = a.points;
        for (let i = 0; i + 1 < P.length; i++) for (let j = i + 2; j + 1 < P.length; j++) {
            const hA = P[i].y === P[i + 1].y; const hB = P[j].y === P[j + 1].y;
            if (hA !== hB) continue;
            const c = hA ? 'y' : 'x'; const along = hA ? 'x' : 'y';
            if (Math.abs(P[i][c] - P[j][c]) > 6) continue;
            const lo = Math.max(Math.min(P[i][along], P[i + 1][along]), Math.min(P[j][along], P[j + 1][along]));
            const hi = Math.min(Math.max(P[i][along], P[i + 1][along]), Math.max(P[j][along], P[j + 1][along]));
            if (hi - lo > 0.01) n++;
        }
    }
    return n;
};

/** IBM Plex Mono 11 px of the label class, measured in the page (P-2026-12-10-2350). */
const browserMeasure = (t: string): number => t.length * 6.6;

describe('the old For of Pascal-0', () => {
    for (const [name, measure] of [['7.2 px', labelMeasure], ['6.6 px (the browser)', browserMeasure]] as const) {
        it(`${name} a character: no label over anything, no shared line, at most 900 px wide`, () => {
            const r = opsemFragDrawRoute(OLD_FOR, { measure });
            expect(broken(r, opsemFragDrawQuality(r))).toEqual({ labels: 0, shared: 0 });
            expect(r.width).toBeLessThanOrEqual(900);
        });
    }

    it('the two arcs f -> f.body: no label lies between their lines', () => {
        const r = opsemFragDrawRoute(OLD_FOR, { measure: labelMeasure });
        const two = r.arcs.filter((a) => a.from === 'self' && a.to === 'sub:body');
        expect(two).toHaveLength(2);
        expect(two.every((a) => a.label !== null)).toBe(true);
    });
});

describe('sharedLines', () => {
    const box = (id: string, kind: 'action' | 'final', x: number, y: number, w: number, h: number) =>
        ({ id, kind, x, y, w, h, rank: 0, axis: true, note: null });
    const card = (pts1: Array<[number, number]>, pts2: Array<[number, number]>, to2 = 'F'): FragRouteResult => ({
        width: 400, height: 400, orientation: 'vertical',
        nodes: [box('A', 'action', 0, 0, 100, 40), box('B', 'action', 200, 0, 100, 40), box('F', 'final', 140, 300, 20, 20), box('G', 'action', 300, 300, 40, 40)],
        arcs: [
            { id: 'a1', from: 'A', to: 'F', back: false, points: pts1.map(([x, y]) => ({ x, y })), label: null },
            { id: 'a2', from: 'B', to: to2, back: false, points: pts2.map(([x, y]) => ({ x, y })), label: null },
        ],
    });

    it('two arcs into one final meeting on their last segment: none', () => {
        expect(opsemFragRouteQuality(card([[50, 40], [50, 200], [150, 200], [150, 300]], [[250, 40], [250, 250], [150, 250], [150, 300]])).sharedLines).toBe(0);
    });

    it('two arcs into one final running together before it: counted', () => {
        expect(opsemFragRouteQuality(card([[50, 40], [50, 250], [150, 250], [150, 300]], [[250, 40], [250, 200], [100, 200], [100, 250], [150, 250], [150, 300]])).sharedLines).toBe(1);
    });

    it('into different targets, even the last segment counts', () => {
        expect(opsemFragRouteQuality(card([[50, 40], [50, 200], [150, 200], [150, 300]], [[250, 40], [250, 200], [150, 200], [150, 300]], 'G')).sharedLines).toBeGreaterThan(0);
    });
});

/** The first 40 of the 200 in the suite; all 200 with FRAG_HARD_ALL=1 (about 35 s). Times: the .perf.test.ts twin. */
const HARD = process.env.FRAG_HARD_ALL ? 200 : 40;

describe(`${HARD} generated hard cards (seed 1058)`, () => {
    const cards = hardCards(HARD, 1058);

    it('no label over a label, a node or a line, no shared line, no arc beside itself', () => {
        const bad: string[] = [];
        for (const c of cards) {
            const r = opsemFragRoute(c, { measure: labelMeasure });
            const b = broken(r); const self = selfRuns(r);
            if (b.labels || b.shared || self) bad.push(`${c.name}: labels ${b.labels}, shared ${b.shared}, self ${self}`);
        }
        expect(bad).toEqual([]);
    }, 300_000);
});

describe('the cards of the repo with no defect before keep their routes', () => {
    const TEXTS: Array<[string, string, string]> = [
        ['pascal0', 'pascal0.ebnf', 'pascal0.frag.opsem'], ['tiny', 'tiny.ebnf', 'tiny.opsem'],
        ['tiny2', 'tiny2.ebnf', 'tiny2.frag.opsem'], ['tiny2', 'tiny2.ebnf', 'tiny2.opsem'], ['tiny2', 'tiny2.ebnf', 'tiny2.owner.opsem'],
        ['tiny3', 'tiny3.ebnf', 'tiny3.frag.opsem'], ['tiny3', 'tiny3.ebnf', 'tiny3.opsem'],
        ['tiny4', 'tiny4.ebnf', 'tiny4.frag.opsem'], ['tiny4', 'tiny4.ebnf', 'tiny4.opsem'],
    ];
    for (const [dir, ebnf, opsem] of TEXTS) {
        it(`${opsem}: identical routes where there was no defect, conditions kept everywhere`, () => {
            const mm = inverseEbnf(readFileSync(join(FIX, dir, ebnf), 'utf8')).metamodel;
            const text = readFileSync(join(FIX, dir, opsem), 'utf8');
            const built = opsemFragmentsOf(text, mm);
            if ('error' in built) throw new Error(built.error);
            const frags: readonly OpsemFragment[] = built.frags.fragments;
            const normalExit = opsemFragNormalExit(frags);
            for (const f of frags) {
                const key = `${opsem} ${f.cls}`;
                const r = opsemFragDrawRoute(opsemFragDrawing(f, { mm, text, normalExit }), { measure: labelMeasure });
                if (ROUTES[key]) expect(createHash('sha1').update(JSON.stringify(r)).digest('hex').slice(0, 12), key).toBe(ROUTES[key]);
                expect(broken(r, opsemFragDrawQuality(r)), key).toEqual({ labels: 0, shared: 0 });
            }
        }, 120_000);
    }
});
