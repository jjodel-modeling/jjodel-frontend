/**
 * The wall-clock budgets of outline.test.ts 'measured', run by `npm run test:perf` outside the merge gate (RC-54,
 * P-2026-12-02-0916). The object count of the same outline stays in outline.test.ts.
 */

import { describe, it, expect, vi } from 'vitest';

// The tab's module imports the app at load, as in outline.test.ts: only its pure functions are read here.
vi.mock('@monaco-editor/react', () => ({ default: () => null }));
vi.mock('../../../jjscript', () => ({ buildEvalContext: () => ({}) }));
vi.mock('../../../components/editor-v2/sim/simBridge', () => ({ evalContextFor: () => ({}) }));
vi.mock('../../../components/abstract/DockManager', () => ({ default: { closeTab: () => true } }));

import { textOutline } from '../languageService';
import type { OutlineNode } from '../languageService';
import { parseText } from '../parser';
import { printTextModel } from '../printer';
import { outlineRows } from '../ui/TextualTab';
import { libraryObjects, tolerantCases } from './tolerantCorpus';

const LIB = tolerantCases().find(c => c.name === 'library, plain')!;
const flat = (ss: readonly OutlineNode[]): OutlineNode[] => ss.flatMap(s => [s, ...flat(s.children)]);

describe('measured', () => {
    it('1,000 objects: the outline within 10 ms (measured)', () => {
        const text = printTextModel(LIB.g, libraryObjects(833, 166)).text;
        const p = parseText(text, LIB.g);
        expect(flat(textOutline(text, p, LIB.g).nodes).filter(s => s.kind === 'object')).toHaveLength(1000);
        let least = Infinity;
        for (let i = 0; i < 7; i++) { const s = performance.now(); textOutline(text, p, LIB.g); least = Math.min(least, performance.now() - s); }
        expect(least, `outline ${least.toFixed(1)} ms`).toBeLessThan(10);
        const nodes = textOutline(text, p, LIB.g).nodes;
        let rows = Infinity;
        for (let i = 0; i < 7; i++) { const s = performance.now(); outlineRows(nodes, new Set(), 'book7'); rows = Math.min(rows, performance.now() - s); }
        expect(rows, `rows with a filter ${rows.toFixed(1)} ms`).toBeLessThan(4);
    });
});
