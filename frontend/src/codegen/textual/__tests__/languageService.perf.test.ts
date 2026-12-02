/**
 * The wall-clock budget of languageService.test.ts 'measured', run by `npm run test:perf` outside the merge gate
 * (RC-54, P-2026-12-02-0916). The object and symbol counts of the same text stay in languageService.test.ts.
 * The 6,000-object figures followed it under RC-55 (P-2026-12-02-1550); their symbol count stays there.
 */

import { describe, it, expect } from 'vitest';
import { analyzeText } from '../languageService';
import type { TextSymbol } from '../languageService';
import { parseText } from '../parser';
import { printTextModel } from '../printer';
import { libraryObjects, tolerantCases } from './tolerantCorpus';

const [LIB] = tolerantCases();
const flat = (ss: readonly TextSymbol[]): TextSymbol[] => ss.flatMap(s => [s, ...flat(s.children)]);

describe('measured', () => {
    /** The least of seven runs: the noise of a shared machine only adds time. */
    const best = (f: () => void): number => {
        let least = Infinity;
        for (let i = 0; i < 7; i++) { const s = performance.now(); f(); least = Math.min(least, performance.now() - s); }
        return least;
    };

    it('1,000 objects: a parse and the analysis within the 50 ms budget per keystroke (measured)', () => {
        const text = printTextModel(LIB.g, libraryObjects(833, 166)).text;
        const p = parseText(text, LIB.g);
        expect(p.objects).toHaveLength(1000);
        const a = analyzeText(text, p, LIB.g, LIB.mm);
        expect(flat(a.symbols)).toHaveLength(1000);
        const parse = best(() => parseText(text, LIB.g));
        const analysis = best(() => analyzeText(text, p, LIB.g, LIB.mm).encodedTokens());
        expect(parse + analysis, `parse ${parse.toFixed(1)} ms, analysis ${analysis.toFixed(1)} ms`).toBeLessThan(50);
    });

    it('6,000 objects: figures (measured)', () => {
        const text = printTextModel(LIB.g, libraryObjects(5000, 999)).text;
        const p = parseText(text, LIB.g);
        const parse = best(() => parseText(text, LIB.g));
        const analysis = best(() => analyzeText(text, p, LIB.g, LIB.mm).encodedTokens());
        // A guard against a blow-up, not a budget: the figures are the result (#205: no time ratio).
        expect(analysis, `6,000 objects: parse ${parse.toFixed(1)} ms, analysis ${analysis.toFixed(1)} ms`).toBeLessThan(1000);
    }, 60_000);
});
