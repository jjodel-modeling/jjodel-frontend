/**
 * P-2026-12-20-1058, wall clock (RC-54: outside the default run, `npm run test:perf`): the old For of Pascal-0 under
 * 300 ms; the 200 generated hard cards p90 under 400 ms and none over 700 ms, the labelled routing being the rare
 * fallback of the router.
 */

import { describe, expect, it } from 'vitest';
import { opsemFragDrawRoute } from '../opsemFragDraw';
import { opsemFragRoute } from '../opsemFragRoute';
import { hardCards, labelMeasure, OLD_FOR } from './opsemFragRoute.fixtures';

describe('labelled routing, time', () => {
    it('the old For: under 300 ms', () => {
        let best = Infinity;
        for (let k = 0; k < 3; k++) {
            const t0 = performance.now();
            opsemFragDrawRoute(OLD_FOR, { measure: labelMeasure });
            best = Math.min(best, performance.now() - t0);
        }
        expect(best).toBeLessThan(300);
    });

    it('200 hard cards (seed 1058): p90 under 400 ms, none over 700 ms', () => {
        const times: Array<[number, string]> = [];
        for (const c of hardCards(200, 1058)) {
            const t0 = performance.now();
            opsemFragRoute(c, { measure: labelMeasure });
            times.push([performance.now() - t0, c.name]);
        }
        times.sort((p, q) => p[0] - q[0]);
        const [slowest, slowName] = times[times.length - 1];
        expect(times[Math.floor(0.9 * (times.length - 1))][0]).toBeLessThan(400);
        expect(slowest, slowName).toBeLessThan(700);
    }, 300_000);
});
