/**
 * `omitSelf` on the value piece of an IR row (P-2026-11-29-0850): the text rule, the shown/edit pair, the render
 * and the validator.
 *
 * ── The subjects ──
 * `omitSelfText` and `valuePieceText` (omitSelf.ts), executed; IRNodeContent rendered by `renderToStaticMarkup` in
 * node, on the bench of `irRowGap.test.ts` (the joiner barrel and the canvas write-back mocked, the view compiled by
 * the real `compileView`). The bench has no DOM, so it cannot double-click: the text the inline edit opens on is
 * pinned on `valuePieceText().edit`, the value IRNodeContent seeds the input with; the gesture itself is driven in
 * Chromium by irOmitSelfEdit.test.ts (P-2026-11-30-1350) and end to end by the lane probes.
 *
 * «Absent» is measured against the tip before the key: the three digests below were taken on `643db9f9a`, before any
 * edit of this lane, so a value piece without `omitSelf` renders the bytes it rendered.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';

const state: { idlookup: Record<string, any> } = { idlookup: {} };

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
vi.mock('../irResolve', () => ({ useIRRowView: () => null }));
vi.mock('@xyflow/react', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@xyflow/react')>();
    return { ...actual, useReactFlow: () => ({ setEdges: () => {}, getNodes: () => [] }), useStoreApi: () => ({}), useInternalNode: () => undefined, useEdges: () => [] };
});

import IRNodeContent from '../IRNodeContent';
import { clearCompileCache, compileView } from '../irCompile';
import { validateIR } from '../irValidate';
import { makeDrawReadCtx } from '../irReadCtx';
import { omitSelfText, valuePieceText } from '../omitSelf';
import type { VertexViewIR } from '../irTypes';

const digest = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const INV = "self.color == 'R' and self.queue > 5";

describe('omitSelfText: every self. prefix goes, outside string literals', () => {
    it('the invariants of the two DCN fixtures', () => {
        expect(omitSelfText('self.battery == 0')).toBe('battery == 0');
        expect(omitSelfText("self.color == 'R'")).toBe("color == 'R'");
        expect(omitSelfText("self.opposite.color == 'R'")).toBe("opposite.color == 'R'");
        expect(omitSelfText('not self.fault and not self.intersection.night')).toBe('not fault and not intersection.night');
        expect(omitSelfText('self.distance == 0 && self.speed == 0 && self.battery < 100')).toBe('distance == 0 && speed == 0 && battery < 100');
        expect(omitSelfText('(self.a+self.b)')).toBe('(a+b)');
    });

    it('inside a string literal it stays, both quotes, an escaped quote honoured', () => {
        expect(omitSelfText("self.name == 'self.x'")).toBe("name == 'self.x'");
        expect(omitSelfText('self.name == "self.x"')).toBe('name == "self.x"');
        expect(omitSelfText("self.s == 'it\\'s self.x' and self.t")).toBe("s == 'it\\'s self.x' and t");
        expect(omitSelfText("'self.x")).toBe("'self.x");
    });

    it('not a prefix: no identifier after the dot, or an identifier or a dot before self', () => {
        for (const keep of ['self', 'self == other', 'self.', 'self. x', 'self .x', 'myself.x', 'a.self.x', 'self_.x', '']) {
            expect(omitSelfText(keep)).toBe(keep);
        }
        expect(omitSelfText('self.self.x')).toBe('self.x');
        expect(omitSelfText('self._x + self.x1')).toBe('_x + x1');
    });
});

describe('valuePieceText: only omitSelf === true shortens; the edit opens short only when that keeps the meaning', () => {
    it('omitSelf true: shown short, edit short (P-2026-11-30-1350: the check holds on INV)', () => {
        expect(valuePieceText({ omitSelf: true }, INV)).toEqual({ shown: "color == 'R' and queue > 5", edit: "color == 'R' and queue > 5" });
    });
    it('omitSelf true, the check refuses: shown short, edit stored', () => {
        const bound = 'self.items.all(queue => queue > self.queue)';
        expect(valuePieceText({ omitSelf: true }, bound)).toEqual({ shown: 'items.all(queue => queue > queue)', edit: bound });
    });
    it('absent, false, or not a boolean: both stored', () => {
        for (const seg of [undefined, {}, { omitSelf: false }, { omitSelf: 'true' }, { omitSelf: 1 }]) {
            expect(valuePieceText(seg, INV)).toEqual({ shown: INV, edit: INV });
        }
    });
});

function lookup(): Record<string, any> {
    return {
        T_str: { id: 'T_str', className: 'DClass', name: 'EString' },
        cls_DC: { id: 'cls_DC', className: 'DClass', name: 'DynamicClass', extends: [] },
        A_inv: { id: 'A_inv', className: 'DAttribute', name: 'invariant', type: 'T_str' },
        dc1: { id: 'dc1', className: 'DObject', instanceof: 'cls_DC', name: 'Red', features: ['dv_inv'] },
        dv_inv: { id: 'dv_inv', className: 'DValue', instanceof: 'A_inv', values: [INV] },
    };
}

/** The `inv:` compartment of the DCN class diagram, the value piece carrying `value`. */
function view(value: Record<string, unknown>, wrap: boolean): VertexViewIR {
    return {
        irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['DynamicClass'],
        shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'intrinsic', prop: 'name' } }] },
        fieldCompartments: [{ id: 'inv', source: { from: 'attributes' }, separator: true,
            rowFormat: { segments: [{ kind: 'literal', text: 'inv:' }, { kind: 'value', ...value } as any], style: { fontFamily: 'mono', ...(wrap ? { wrap: { maxWidth: 480 } } : {}) } } }],
    };
}

function renderNode(ir: VertexViewIR, renderRowValue?: (featureName: string) => unknown): string {
    clearCompileCache();
    state.idlookup = lookup();
    const reduxStore = { getState: () => state, subscribe: () => () => {}, dispatch: (a: unknown) => a } as any;
    return renderToStaticMarkup(createElement(Provider, { store: reduxStore,
        children: createElement(IRNodeContent, { compiled: compileView('dc', ir), objectId: 'dc1', vertexId: 'v_dc1', readCtx: makeDrawReadCtx(state.idlookup), ...(renderRowValue ? { renderRowValue } : {}) } as any) }));
}

const valueSpan = (html: string) => html.match(/<span>inv:<\/span>(<span[^>]*>[^<]*<\/span>)/)?.[1];

describe('absent: a value piece without omitSelf renders the bytes of the tip before the key', () => {
    it('plain, wrapped and non-editable rows: markup digests measured on 643db9f9a', () => {
        expect(digest(renderNode(view({}, false)))).toBe('e7d6f0d6e6fca7a6');
        expect(digest(renderNode(view({}, true)))).toBe('4fd116f55da7d255');
        expect(digest(renderNode(view({ editable: false }, true)))).toBe('a5b1b5807af1ea6f');
    });
    it('omitSelf false renders the same bytes as absent', () => {
        expect(renderNode(view({ omitSelf: false }, true))).toBe(renderNode(view({}, true)));
    });
});

describe('present: the painted text loses self., the span keeps its class', () => {
    it('editable row: same span, short text', () => {
        expect(valueSpan(renderNode(view({ omitSelf: true }, true)))).toBe('<span class="ir-row__value--editable">color == &#x27;R&#x27; and queue &gt; 5</span>');
    });
    it('non-editable row: a bare span, short text', () => {
        expect(valueSpan(renderNode(view({ omitSelf: true, editable: false }, true)))).toBe('<span>color == &#x27;R&#x27; and queue &gt; 5</span>');
    });
    it('only the value span changes: the rest of the markup is the absent one', () => {
        const on = renderNode(view({ omitSelf: true }, true));
        const off = renderNode(view({}, true));
        expect(on.replace(valueSpan(on)!, '')).toBe(off.replace(valueSpan(off)!, ''));
        expect(on).not.toContain('self.');
    });
});

describe('validateIR: omitSelf is a boolean or absent', () => {
    it('accepted', () => {
        for (const ok of [{}, { omitSelf: true }, { omitSelf: false }]) expect(validateIR('v', view(ok, true)).ok).toBe(true);
    });
    it('refused otherwise, naming the piece', () => {
        for (const bad of ['true', 1, null, {}]) {
            const v = validateIR('v', view({ omitSelf: bad }, true));
            expect(v.ok).toBe(false);
            if (!v.ok) expect(v.error).toContain('fieldCompartments[0].rowFormat.segments[1].omitSelf must be a boolean');
        }
    });
});

/** The canvas passes the R-STR-6 ladder (ObjectNode.tsx renderRowValue), which paints the stored values; a stand-in here. */
const ladder = (featureName: string) => featureName === 'invariant'
    ? createElement('span', { className: 'mm-object__scalar', title: INV }, INV) : null;

describe('with the ladder: omitSelf wins over renderRowValue, the ladder keeps every other row', () => {
    it('omitSelf true: the short text, the ladder not painted', () => {
        const html = renderNode(view({ omitSelf: true }, true), ladder);
        expect(valueSpan(html)).toBe('<span class="ir-row__value--editable">color == &#x27;R&#x27; and queue &gt; 5</span>');
        expect(html).not.toContain('mm-object__scalar');
        expect(html).not.toContain('self.');
    });
    it('absent or false: the ladder paints the stored text', () => {
        for (const value of [{}, { omitSelf: false }]) {
            const html = renderNode(view(value, true), ladder);
            expect(html).toContain('<span class="ir-row__value--editable"><span class="mm-object__scalar" title="self.color == &#x27;R&#x27; and self.queue &gt; 5">self.color == &#x27;R&#x27; and self.queue &gt; 5</span></span>');
        }
    });
});
