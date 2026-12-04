/**
 * The wall-clock budget of tolerant.test.ts (v), run by `npm run test:perf` outside the merge gate (RC-54,
 * P-2026-12-02-0916). The lookup count of the same parse, which load cannot move, stays in tolerant.test.ts.
 * The print budget of tolerant.test.ts (viii) followed it under RC-55 (P-2026-12-02-1550); the tree of the print
 * and the lookup count stay there.
 */

import { describe, it, expect } from 'vitest';
import { parseText } from '../parser';
import { printTextModel } from '../printer';
import { libraryObjects, tolerantCases } from './tolerantCorpus';

const CASES = tolerantCases();

describe('(v) linear name resolution, measured', () => {
    const LIB = CASES[0];
    /** The least of seven runs: the noise of a shared machine only adds time. */
    const best = (text: string): number => {
        let least = Infinity;
        for (let i = 0; i < 7; i++) { const s = performance.now(); parseText(text, LIB.g); least = Math.min(least, performance.now() - s); }
        return least;
    };
    const small = printTextModel(LIB.g, libraryObjects(800, 200)).text;

    it('1,001 objects, a third of the books borrowed by name, parse within the 50 ms budget per keystroke (measured)', () => {
        expect(parseText(small, LIB.g).errors).toEqual([]);
        expect(best(small)).toBeLessThan(50);
    });
});

describe('(viii) linear name resolution in the printer, measured', () => {
    const LIB = CASES[0];
    /** The least of seven runs: the noise of a shared machine only adds time. */
    const best = (objects: ReturnType<typeof libraryObjects>): number => {
        let least = Infinity;
        for (let i = 0; i < 7; i++) { const s = performance.now(); printTextModel(LIB.g, objects); least = Math.min(least, performance.now() - s); }
        return least;
    };
    const small = libraryObjects(800, 200);

    it('1,001 objects, a third of the books borrowed by name, print within the 50 ms budget per keystroke (measured)', () => {
        expect(best(small)).toBeLessThan(50);
    });
});
