/**
 * Rows that wrap at a maximum width (P-2026-11-28-0105, R-GV-20, R-DCN-40): `TextStyle.wrap`.
 *
 * ── The subjects are IRNodeContent and IRRow, rendered, plus the compile and the validator ──
 * The bench of `irC2Render.test.ts`: `renderToStaticMarkup` in node, the joiner barrel and the canvas
 * write-back mocked, the view compiled by the real `compileView` / `compileRowView`. The dispatched rows
 * need two more stubs: `rowRenderedChildren` answers the one child `c1`, and `useIRRowView` answers the
 * row view under test. The bench sees markup, not layout: the widths, heights and line counts are the
 * lane probe's (the DCN class viewpoint), not these tests'.
 *
 * «Absent» is measured against the tip before the key: the digests below were taken on `0f046464b`
 * before any edit of this lane, so a style without `wrap` renders the bytes it rendered.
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
import { clearCompileCache, compileRowView, compileView, wrapMaxWidth } from '../irCompile';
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

/** The dynamic class box: the `inv:` slot compartment, then (on request) a children compartment. */
function view(invStyle: TextStyle, children?: TextStyle): VertexViewIR {
    return {
        irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['DynamicClass'],
        shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'intrinsic', prop: 'name' } }] },
        fieldCompartments: [
            { id: 'inv', source: { from: 'attributes' }, rowFormat: { segments: [{ kind: 'literal', text: 'inv: ' }, { kind: 'value' }], style: invStyle }, separator: true },
            ...(children ? [{ id: 'features', source: { from: 'children' as const }, rowFormat: { segments: [{ kind: 'name' as const }], style: children }, separator: true }] : []),
        ],
    };
}

function rowIR(style?: TextStyle): RowViewIR {
    return { irVersion: 'ir-1.0', kind: 'row', metaclasses: ['DynamicClass'], template: [{ from: 'literal', text: '«monitor» ' }, { from: 'intrinsic', prop: 'name' }], ...(style ? { style } : {}) };
}

function setRow(style?: TextStyle) {
    rowView.current = { compiled: compileRowView('rw', rowIR(style)), objectId: 'c1', readCtx: makeDrawReadCtx(state.idlookup) };
}

function renderNode(ir: VertexViewIR, row?: TextStyle): string {
    clearCompileCache();
    state.idlookup = lookup();
    setRow(row);
    const reduxStore = { getState: () => state, subscribe: () => () => {}, dispatch: (a: unknown) => a } as any;
    return renderToStaticMarkup(createElement(Provider, {
        store: reduxStore,
        children: createElement(IRNodeContent, { compiled: compileView('dc', ir), objectId: 'dc1', vertexId: 'v_dc1', readCtx: makeDrawReadCtx(state.idlookup) }),
    }));
}

function renderRow(style?: TextStyle, wrapMax?: number): string {
    clearCompileCache();
    state.idlookup = lookup();
    setRow(style);
    return renderToStaticMarkup(createElement(IRRow, { childObjectId: 'c1', ...(wrapMax !== undefined ? { wrapMaxWidth: wrapMax } : {}) } as any));
}

/** The opening tag of each row div, in order. */
const rowTags = (html: string) => [...html.matchAll(/<div class="ir-row[^"]*"[^>]*>/g)].map(m => m[0]);

describe('absent: every row renders the bytes of the tip before the key', () => {
    it('the slot row in mono, no wrap: markup digest measured on 0f046464b', () => {
        const html = renderNode(view(MONO));
        expect(digest(html)).toBe('dce76b8a20651125');
        expect(rowTags(html)).toEqual(['<div class="ir-row">']);
        expect(html).not.toContain('ir-row--wrap');
        expect(html).not.toContain('max-width');
    });

    it('a dispatched row in a children compartment, no wrap: markup digest measured on 0f046464b', () => {
        const html = renderNode(view(MONO, MONO), MONO);
        expect(digest(html)).toBe('00cc0f10af06659c');
        expect(html).toContain('«monitor» ');
        expect(html).not.toContain('ir-row--wrap');
    });

    it('IRRow alone, with and without a style: digests measured on 0f046464b', () => {
        expect(digest(renderRow())).toBe('9c5978fd5c69e87c');
        expect(digest(renderRow(MONO))).toBe('672fc4e823fc4305');
    });
});

const WRAP: TextStyle = { fontFamily: 'mono', wrap: { maxWidth: 480 } };

describe('present on a compartment rowFormat.style: the slot rows wrap at the width', () => {
    it('each slot row carries the wrap class and its max-width in px; the full text stays in the DOM', () => {
        const html = renderNode(view(WRAP));
        expect(rowTags(html)).toEqual(['<div class="ir-row ir-row--wrap" style="max-width:480px">']);
        expect(html).toContain(`<span>inv: </span><span class="ir-row__value--editable">${INV.replace(/>/g, '&gt;').replace(/</g, '&lt;')}</span>`);
    });

    it('the compartment itself takes no max-width, so its separator spans the node', () => {
        const html = renderNode(view(WRAP));
        const comp = html.match(/<div class="ir-compartment"[^>]*>/)?.[0] ?? '';
        expect(comp).not.toBe('');
        expect(comp).not.toContain('max-width');
    });

    it('a children compartment passes its width to the dispatched rows', () => {
        const html = renderNode(view(MONO, { wrap: { maxWidth: 300 } }));
        expect(rowTags(html)).toEqual(['<div class="ir-row">', '<div class="ir-row ir-row--wrap" style="max-width:300px">']);
    });

    it('the row view\'s own wrap wins over the compartment\'s', () => {
        const html = renderNode(view(MONO, { wrap: { maxWidth: 300 } }), { wrap: { maxWidth: 200 } });
        expect(rowTags(html)[1]).toBe('<div class="ir-row ir-row--wrap" style="max-width:200px">');
    });
});

describe('present on a row view: IRRow wraps', () => {
    it('own wrap: class and max-width on the row, with the row\'s other axes', () => {
        expect(rowTags(renderRow({ fontFamily: 'mono', wrap: { maxWidth: 240 } }))).toEqual(['<div class="ir-row ir-row--wrap" style="font-family:var(--font-mono);max-width:240px">']);
    });

    it('a width passed by the host, with no own wrap', () => {
        expect(rowTags(renderRow(MONO, 320))).toEqual(['<div class="ir-row ir-row--wrap" style="font-family:var(--font-mono);max-width:320px">']);
        expect(rowTags(renderRow(undefined, 320))).toEqual(['<div class="ir-row ir-row--wrap" style="max-width:320px">']);
    });
});

describe('compile: a valid width is kept, anything else drops the wrap', () => {
    const cs = (wrap: unknown) => compileRowView('rw', rowIR({ wrap } as TextStyle)).style;
    it('a finite positive width', () => {
        expect(wrapMaxWidth(cs({ maxWidth: 480 }))).toBe(480);
    });
    it('absent, zero, negative, not a number, not an object: no wrap', () => {
        expect(wrapMaxWidth(compileRowView('rw', rowIR(MONO)).style)).toBeUndefined();
        expect(wrapMaxWidth(undefined)).toBeUndefined();
        for (const bad of [{ maxWidth: 0 }, { maxWidth: -5 }, { maxWidth: '480' }, { maxWidth: Infinity }, {}, 480, true]) {
            expect(wrapMaxWidth(cs(bad))).toBeUndefined();
        }
    });
});

describe('validateIR: wrap on the two row surfaces only', () => {
    const node = (over: Partial<VertexViewIR>): VertexViewIR => ({ ...view(MONO), ...over });
    it('accepted on rowFormat.style and on a row view\'s style', () => {
        expect(validateIR('v', view(WRAP)).ok).toBe(true);
        expect(validateIR('r', rowIR({ wrap: { maxWidth: 200 } })).ok).toBe(true);
    });
    it('refused with a malformed width on a row surface', () => {
        for (const bad of [{ maxWidth: 0 }, { maxWidth: '480' }, {}, 480]) {
            const r = validateIR('v', view({ wrap: bad } as TextStyle));
            expect(r.ok).toBe(false);
            if (!r.ok) expect(r.error).toContain('fieldCompartments[0].rowFormat.style.wrap');
            expect(validateIR('r', rowIR({ wrap: bad } as TextStyle)).ok).toBe(false);
        }
    });
    it('refused on a label, on shape.text and on a literal segment', () => {
        const label = validateIR('v', node({ shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'intrinsic', prop: 'name' }, style: { wrap: { maxWidth: 100 } } }] } }));
        expect(label.ok).toBe(false);
        if (!label.ok) expect(label.error).toContain('shape.labels[0].style.wrap');
        expect(validateIR('v', node({ shape: { form: 'rounded', text: { wrap: { maxWidth: 100 } } } })).ok).toBe(false);
        const lit = view(MONO);
        lit.fieldCompartments![0].rowFormat.segments[0] = { kind: 'literal', text: 'inv: ', style: { wrap: { maxWidth: 100 } } };
        expect(validateIR('v', lit).ok).toBe(false);
    });
});
