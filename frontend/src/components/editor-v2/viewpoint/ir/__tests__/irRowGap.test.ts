/**
 * Rows whose segments run together (P-2026-11-28-1250, R-GV-23): `rowFormat.gap` and a row view's `gap`.
 *
 * ── The subjects are IRNodeContent and IRRow, rendered, plus the compile and the validator ──
 * The bench of `irRowWrap.test.ts`: `renderToStaticMarkup` in node, the joiner barrel and the canvas write-back
 * mocked, the view compiled by the real `compileView` / `compileRowView`; `rowRenderedChildren` answers the one
 * child `c1`, `useIRRowView` the row view under test. The bench sees markup, not layout: that the spans keep their
 * spaces (the `white-space: pre` of irStyle.ts) and that no space paints between them is the lane probe's
 * (dcn-class-viewpoint-probe K-10, the spans' innerText and boxes), not these tests'.
 *
 * «Absent» is measured against the tip before the key: the digests below were taken on `f9f96b135` before any edit
 * of this lane (they equal irRowWrap's, taken on `0f046464b`), so a view without `gap` renders the bytes it rendered.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';

const state: { idlookup: Record<string, any> } = { idlookup: {} };
const rowView: { current: any } = { current: null };

vi.mock('../../../../../joiner', () => ({
    store: { getState: () => state, subscribe: () => () => {}, dispatch: (a: unknown) => a },
    U: {},
    LPointerTargetable: { from: () => null, fromPointer: () => null, fromD: () => null, wrap: () => null },
}));
vi.mock('../../../sync/canvasToJjom', () => ({
    syncNodeLabel: () => {},
    syncUpdateFeatureValue: () => {},
    syncSetReferenceValue: () => {},
    syncEdgeRefProperty: () => {},
}));
vi.mock('../irResolve', () => ({ useIRRowView: () => rowView.current }));
vi.mock('@xyflow/react', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@xyflow/react')>();
    return { ...actual, useReactFlow: () => ({ setEdges: () => {}, getNodes: () => [] }), useStoreApi: () => ({}), useInternalNode: () => undefined, useEdges: () => [] };
});
vi.mock('../irContainment', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../irContainment')>();
    return { ...actual, rowRenderedChildren: (compiled: any) => (compiled.fieldCompartments.some((fc: any) => fc.source === 'children') ? ['c1'] : []) };
});

import IRNodeContent from '../IRNodeContent';
import IRRow from '../IRRow';
import { clearCompileCache, compileRowView, compileView } from '../irCompile';
import { validateIR } from '../irValidate';
import { makeDrawReadCtx } from '../irReadCtx';
import type { RowViewIR, TextStyle, VertexViewIR } from '../irTypes';

const digest = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const INV = 'self.battery > 20 and self.speed <= self.vmax and not self.alert';

/** A DynamicClass `Safe` with one string slot `invariant`, and a child `c1` drawn as a dispatched row. */
function lookup(): Record<string, any> {
    return {
        T_str: { id: 'T_str', className: 'DClass', name: 'EString' },
        cls_DC: { id: 'cls_DC', className: 'DClass', name: 'DynamicClass', extends: [] },
        A_inv: { id: 'A_inv', className: 'DAttribute', name: 'invariant', type: 'T_str' },
        dc1: { id: 'dc1', className: 'DObject', instanceof: 'cls_DC', name: 'Safe', features: ['dv_inv'] },
        dv_inv: { id: 'dv_inv', className: 'DValue', instanceof: 'A_inv', values: [INV] },
        c1: { id: 'c1', className: 'DObject', instanceof: 'cls_DC', name: 'charge', features: [] },
    };
}

const MONO: TextStyle = { fontFamily: 'mono' };
type Gap = { gap?: unknown };

/** The dynamic class box: the `inv:` slot compartment, then (on request) a children compartment. */
function view(slot: Gap = {}, children?: Gap): VertexViewIR {
    return {
        irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['DynamicClass'],
        shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'intrinsic', prop: 'name' } }] },
        fieldCompartments: [
            { id: 'inv', source: { from: 'attributes' }, rowFormat: { segments: [{ kind: 'literal', text: 'inv: ' }, { kind: 'value' }], style: MONO, ...slot } as any, separator: true },
            ...(children ? [{ id: 'features', source: { from: 'children' as const }, rowFormat: { segments: [{ kind: 'name' as const }], style: MONO, ...children } as any, separator: true }] : []),
        ],
    };
}

function rowIR(own: Gap & { style?: TextStyle } = {}): RowViewIR {
    return { irVersion: 'ir-1.0', kind: 'row', metaclasses: ['DynamicClass'], template: [{ from: 'literal', text: '«monitor» ' }, { from: 'intrinsic', prop: 'name' }], ...own } as RowViewIR;
}

function renderNode(ir: VertexViewIR, row: Gap & { style?: TextStyle } = {}): string {
    clearCompileCache();
    state.idlookup = lookup();
    rowView.current = { compiled: compileRowView('rw', rowIR(row)), objectId: 'c1', readCtx: makeDrawReadCtx(state.idlookup) };
    const reduxStore = { getState: () => state, subscribe: () => () => {}, dispatch: (a: unknown) => a } as any;
    return renderToStaticMarkup(createElement(Provider, {
        store: reduxStore,
        children: createElement(IRNodeContent, { compiled: compileView('dc', ir), objectId: 'dc1', vertexId: 'v_dc1', readCtx: makeDrawReadCtx(state.idlookup) }),
    }));
}

function renderRow(own: Gap & { style?: TextStyle } = {}, hostGap?: number): string {
    clearCompileCache();
    state.idlookup = lookup();
    rowView.current = { compiled: compileRowView('rw', rowIR(own)), objectId: 'c1', readCtx: makeDrawReadCtx(state.idlookup) };
    return renderToStaticMarkup(createElement(IRRow, { childObjectId: 'c1', ...(hostGap !== undefined ? { segmentGap: hostGap } : {}) } as any));
}

/** The opening tag of each row div, in order. */
const rowTags = (html: string) => [...html.matchAll(/<div class="ir-row[^"]*"[^>]*>/g)].map(m => m[0]);

describe('absent: every row renders the bytes of the tip before the key', () => {
    it('the slot row and a dispatched row: markup digests measured on f9f96b135', () => {
        expect(digest(renderNode(view()))).toBe('dce76b8a20651125');
        const html = renderNode(view({}, {}), { style: MONO });
        expect(digest(html)).toBe('00cc0f10af06659c');
        expect(html).not.toContain('ir-row--gap');
        expect(html).not.toContain('gap:');
    });

    it('IRRow alone, with and without a style: digests measured on f9f96b135', () => {
        expect(digest(renderRow())).toBe('9c5978fd5c69e87c');
        expect(digest(renderRow({ style: MONO }))).toBe('672fc4e823fc4305');
    });
});

describe('present on a row view: IRRow draws the gap', () => {
    it('own gap 0: the gap class and an inline gap of 0px, the spans as before', () => {
        const html = renderRow({ gap: 0 });
        expect(rowTags(html)).toEqual(['<div class="ir-row ir-row--gap" style="gap:0px">']);
        expect(html).toContain('<span>«monitor» </span><span>charge</span>');
    });

    it('own gap with the row\'s style: the style first, then the gap', () => {
        expect(rowTags(renderRow({ gap: 2, style: MONO }))).toEqual(['<div class="ir-row ir-row--gap" style="font-family:var(--font-mono);gap:2px">']);
    });

    it('a gap passed by the host, with no own gap; the own gap wins over it', () => {
        expect(rowTags(renderRow({}, 6))).toEqual(['<div class="ir-row ir-row--gap" style="gap:6px">']);
        expect(rowTags(renderRow({ gap: 0 }, 6))).toEqual(['<div class="ir-row ir-row--gap" style="gap:0px">']);
    });

    it('with a wrap: both classes, the max-width then the gap', () => {
        expect(rowTags(renderRow({ gap: 0, style: { wrap: { maxWidth: 240 } } }))).toEqual(['<div class="ir-row ir-row--wrap ir-row--gap" style="max-width:240px;gap:0px">']);
    });
});

describe('present on a compartment rowFormat: the slot rows and the dispatched rows', () => {
    it('each slot row carries the gap class and its inline gap; the compartment does not', () => {
        const html = renderNode(view({ gap: 0 }));
        expect(rowTags(html)).toEqual(['<div class="ir-row ir-row--gap" style="gap:0px">']);
        const comp = html.match(/<div class="ir-compartment"[^>]*>/)?.[0] ?? '';
        expect(comp).not.toBe('');
        expect(comp).not.toContain('gap');
    });

    it('a children compartment passes its gap to the dispatched rows; the row view\'s own wins', () => {
        expect(rowTags(renderNode(view({}, { gap: 1 })))).toEqual(['<div class="ir-row">', '<div class="ir-row ir-row--gap" style="gap:1px">']);
        expect(rowTags(renderNode(view({}, { gap: 1 }), { gap: 0 }))[1]).toBe('<div class="ir-row ir-row--gap" style="gap:0px">');
    });
});

describe('compile: a finite gap >= 0 is kept, anything else drops it', () => {
    const ofRow = (gap: unknown) => compileRowView('rw', rowIR({ gap })).segmentGap;
    const ofSlot = (gap: unknown) => compileView('dc', view({ gap })).fieldCompartments[0].segmentGap;
    it('0 and a positive number, on both surfaces', () => {
        clearCompileCache();
        for (const ok of [0, 2.5, 12]) {
            expect(ofRow(ok)).toBe(ok);
            expect(ofSlot(ok)).toBe(ok);
        }
    });
    it('absent, negative, not finite, not a number: no gap', () => {
        clearCompileCache();
        for (const bad of [undefined, -1, NaN, Infinity, '0', null, {}]) {
            expect(ofRow(bad)).toBeUndefined();
            expect(ofSlot(bad)).toBeUndefined();
        }
    });
});

describe('validateIR: gap is absent or a number of px >= 0', () => {
    it('accepted on rowFormat and on a row view', () => {
        for (const ok of [0, 4, 1.5]) {
            expect(validateIR('v', view({ gap: ok })).ok).toBe(true);
            expect(validateIR('r', rowIR({ gap: ok })).ok).toBe(true);
        }
        expect(validateIR('v', view()).ok).toBe(true);
        expect(validateIR('r', rowIR()).ok).toBe(true);
    });
    it('refused otherwise, naming the surface', () => {
        for (const bad of [-1, NaN, Infinity, '0', null, { px: 0 }]) {
            const v = validateIR('v', view({ gap: bad }));
            expect(v.ok).toBe(false);
            if (!v.ok) expect(v.error).toContain('fieldCompartments[0].rowFormat.gap');
            const r = validateIR('r', rowIR({ gap: bad }));
            expect(r.ok).toBe(false);
            if (!r.ok) expect(r.error).toContain('gap must be a number of px >= 0');
        }
    });
});
