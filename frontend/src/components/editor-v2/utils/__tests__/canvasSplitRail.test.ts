import { describe, expect, it } from 'vitest';
import { activateCanvasPane, NO_CANVAS_SPLIT, paneIsUnderRail, railPaneOf, reconcileCanvasSplit, type CanvasSplit } from '../canvasSplit';

// Which pane the Properties rail lies over (P-2026-12-02-0953): the last dock row's canvas, not the last canvas.

describe('railPaneOf', () => {
    it('two canvases: the last one', () => {
        expect(railPaneOf(['left', 'right'])).toBe('right');
    });
    it('a textual last row: no canvas under the rail', () => {
        expect(railPaneOf(['left', null])).toBeNull();
    });
    it('three canvases: the third', () => {
        expect(railPaneOf(['left', 'middle', 'right'])).toBe('right');
    });
    it('no rows: none', () => {
        expect(railPaneOf([])).toBeNull();
    });
});

describe('paneIsUnderRail', () => {
    it('outside a split every canvas is under the rail', () => {
        expect(paneIsUnderRail(NO_CANVAS_SPLIT, 'left')).toBe(true);
    });
    it('two canvases: only the last', () => {
        const s: CanvasSplit<string> = { panes: ['left', 'right'], active: 'left', railPane: 'right' };
        expect(['left', 'right'].map(p => paneIsUnderRail(s, p))).toEqual([false, true]);
    });
    it('a textual last group: no canvas, not even the last one', () => {
        const s = reconcileCanvasSplit(NO_CANVAS_SPLIT, ['left', 'right'], railPaneOf(['left', 'right', null]));
        expect(['left', 'right'].map(p => paneIsUnderRail(s, p))).toEqual([false, false]);
    });
    it('three canvases: only the third', () => {
        const s = reconcileCanvasSplit(NO_CANVAS_SPLIT, ['left', 'middle', 'right'], railPaneOf(['left', 'middle', 'right']));
        expect(['left', 'middle', 'right'].map(p => paneIsUnderRail(s, p))).toEqual([false, false, true]);
    });
    it('a split made without the field reads the last pane as under the rail', () => {
        const s: CanvasSplit<string> = { panes: ['left', 'right'], active: 'left' };
        expect(['left', 'right'].map(p => paneIsUnderRail(s, p))).toEqual([false, true]);
    });
});

describe('railPane through reconcile and activation', () => {
    it('a change of the rail pane alone is a new split, so subscribers re-render', () => {
        const s = reconcileCanvasSplit(NO_CANVAS_SPLIT, ['left', 'right'], 'right');
        const next = reconcileCanvasSplit(s, ['left', 'right'], null);
        expect(next).not.toBe(s);
        expect(next.railPane).toBeNull();
    });
    it('the same rows give the same object', () => {
        const s = reconcileCanvasSplit(NO_CANVAS_SPLIT, ['left', 'right'], 'right');
        expect(reconcileCanvasSplit(s, ['left', 'right'], 'right')).toBe(s);
    });
    it('activating a pane keeps the rail pane', () => {
        const s = reconcileCanvasSplit(NO_CANVAS_SPLIT, ['left', 'right'], null);
        expect(activateCanvasPane(s, 'right').railPane).toBeNull();
    });
});
