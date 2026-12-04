/**
 * The inline editor of an `omitSelf` row, driven in Chromium (P-2026-11-30-1350): a double click opens it on the
 * painted text when dropping `self.` keeps the meaning, on the stored text otherwise; Enter or blur writes what was
 * typed; an input left as it opened writes the stored text and marks nothing modified; Escape writes nothing.
 *
 * ── The subject is IRNodeContent, mounted ──
 * irOmitSelf.test.ts renders the node with `renderToStaticMarkup`, which cannot double-click. Here IRNodeContent is
 * bundled with esbuild for the browser (the repository has no jsdom, and adds none) and mounted with `createRoot` in
 * headless Chromium, as irCollapsedRender.test.ts lays a node out there. The bundle stubs four modules, CommonJS so
 * that every named import resolves: the joiner barrel (it pulls Monaco; `store` and `U` come from the page), the
 * canvas write-back (`syncUpdateFeatureValue` records `[vertexId, feature, value]` in `window.__writes`), irResolve
 * (no row view) and hooks/instantiate (no binding rows). The view is compiled in the page by the real `compileView`,
 * read through the real draw ReadCtx, over the lookup and the `inv:` compartment of irOmitSelf.test.ts.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'esbuild';
import { chromium, type Browser, type Page } from '@playwright/test';

const IR_DIR = fileURLToPath(new URL('..', import.meta.url));

const STORED = "self.color == 'R' and self.queue > 5";
const SHORT = "color == 'R' and queue > 5";
/** `queue` is bound by the lambda: stripped, `self.queue` would read the parameter. */
const BOUND = 'self.items.all(queue => queue > self.queue)';

/** The stubbed modules, by the tail of the import path. */
const STUBS: Array<[RegExp, string]> = [
    [/(^|\/)joiner$/, `module.exports = {
        store: { getState: () => window.__state, subscribe: () => () => {}, dispatch: (a) => a },
        U: window.__U,
        LPointerTargetable: { from: () => null, fromPointer: () => null, fromD: () => null, wrap: () => null },
    };`],
    [/\/sync\/canvasToJjom$/, `module.exports = {
        syncUpdateFeatureValue: (vertexId, feature, value) => { window.__writes.push([vertexId, feature, value]); },
        syncNodeLabel: () => {}, syncSetReferenceValue: () => {}, syncEdgeRefProperty: () => {}, syncIRCollapsedToJjom: () => {},
    };`],
    [/\/irResolve$/, `module.exports = { useIRRowView: () => null, useIRView: () => null, useIRViewpointActive: () => true };`],
    // It imports the redux reducer, which esbuild refuses (a default import Collaborative.tsx does not export). It
    // feeds only a `children` compartment, which the view below does not have.
    [/\/hooks\/instantiate$/, `module.exports = {
        instanceFlight: () => undefined, instanceRows: () => null, materializeSlot: () => {}, subscribeInstanceFlights: () => () => {},
    };`],
];

const stubPlugin: Plugin = {
    name: 'p1350-stubs',
    setup(b) {
        b.onResolve({ filter: /.*/ }, (args) => {
            const i = STUBS.findIndex(([re]) => re.test(args.path));
            return i < 0 ? undefined : { path: String(i), namespace: 'p1350-stub' };
        });
        b.onLoad({ filter: /.*/, namespace: 'p1350-stub' }, (args) => ({ contents: STUBS[Number(args.path)][1], loader: 'js' }));
    },
};

/** Mounts IRNodeContent for object `dc1` over a lookup and a view, both handed in from the test. */
const HARNESS = `
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { ReactFlowProvider } from '@xyflow/react';
import IRNodeContent from './IRNodeContent';
import { clearCompileCache, compileView } from './irCompile';
import { makeDrawReadCtx } from './irReadCtx';

let root = null;
window.__mount = (lookup, ir) => {
    clearCompileCache();
    window.__state.idlookup = lookup;
    window.__writes.length = 0;
    window.__U.isProjectModified = false;
    if (root) root.unmount();
    root = createRoot(document.getElementById('root'));
    const store = { getState: () => window.__state, subscribe: () => () => {}, dispatch: (a) => a };
    const node = createElement(IRNodeContent, { compiled: compileView('dc', ir), objectId: 'dc1', vertexId: 'v_dc1', readCtx: makeDrawReadCtx(lookup) });
    flushSync(() => root.render(createElement(Provider, { store, children: createElement(ReactFlowProvider, { children: node }) })));
};
`;

function lookup(stored: string): Record<string, unknown> {
    return {
        T_str: { id: 'T_str', className: 'DClass', name: 'EString' },
        cls_DC: { id: 'cls_DC', className: 'DClass', name: 'DynamicClass', extends: [] },
        A_inv: { id: 'A_inv', className: 'DAttribute', name: 'invariant', type: 'T_str' },
        dc1: { id: 'dc1', className: 'DObject', instanceof: 'cls_DC', name: 'Red', features: ['dv_inv'] },
        dv_inv: { id: 'dv_inv', className: 'DValue', instanceof: 'A_inv', values: [stored] },
    };
}

/** The `inv:` compartment of the DCN class diagram, the value piece carrying `value`. */
function view(value: Record<string, unknown>): Record<string, unknown> {
    return {
        irVersion: 'ir-1.2', kind: 'vertex', metaclasses: ['DynamicClass'],
        shape: { form: 'rounded', labels: [{ position: 'top', source: { from: 'intrinsic', prop: 'name' } }] },
        fieldCompartments: [{ id: 'inv', source: { from: 'attributes' }, separator: true,
            rowFormat: { segments: [{ kind: 'literal', text: 'inv:' }, { kind: 'value', ...value }], style: { fontFamily: 'mono', wrap: { maxWidth: 480 } } } }],
    };
}

const VALUE = '.ir-row__value--editable';
const INPUT = 'input.ir-row__input';

let browser: Browser;
let page: Page;

beforeAll(async () => {
    const out = await build({
        stdin: { contents: HARNESS, loader: 'tsx', resolveDir: IR_DIR, sourcefile: 'p1350-harness.tsx' },
        bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', jsx: 'automatic',
        logLevel: 'silent', plugins: [stubPlugin],
        loader: { '.scss': 'empty', '.css': 'empty', '.svg': 'empty', '.png': 'empty' },
        define: { 'process.env.NODE_ENV': '"development"', 'import.meta.env': '{"DEV":true,"PROD":false,"MODE":"test"}', global: 'globalThis' },
    });
    browser = await chromium.launch();
    page = await browser.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setContent('<div id="root"></div>');
    await page.evaluate(() => { const w = window as any; w.__state = { idlookup: {} }; w.__U = {}; w.__writes = []; });
    await page.addScriptTag({ content: out.outputFiles[0].text });
    expect(errors).toEqual([]);
}, 60000);

afterAll(async () => { await browser?.close(); }, 60000);

async function mount(stored: string, value: Record<string, unknown>): Promise<void> {
    await page.evaluate(([l, v]) => (window as any).__mount(l, v), [lookup(stored), view(value)] as const);
}

async function writes(): Promise<{ writes: unknown[]; modified: unknown; open: boolean }> {
    return page.evaluate((sel) => {
        const w = window as any;
        return { writes: [...w.__writes], modified: w.__U.isProjectModified, open: !!document.querySelector(sel) };
    }, INPUT);
}

describe('the text the editor opens on', () => {
    it('omitSelf, dropping self. keeps the meaning: the painted text', async () => {
        await mount(STORED, { omitSelf: true });
        expect(await page.textContent(VALUE)).toBe(SHORT);
        await page.dblclick(VALUE);
        expect(await page.inputValue(INPUT)).toBe(SHORT);
    });

    it('omitSelf, a stripped name is bound by a lambda: the stored text', async () => {
        await mount(BOUND, { omitSelf: true });
        expect(await page.textContent(VALUE)).toBe('items.all(queue => queue > queue)');
        await page.dblclick(VALUE);
        expect(await page.inputValue(INPUT)).toBe(BOUND);
    });

    it('no omitSelf: the stored text, as before the key', async () => {
        await mount(STORED, {});
        await page.dblclick(VALUE);
        expect(await page.inputValue(INPUT)).toBe(STORED);
    });
});

describe('what a commit writes', () => {
    it('Enter after an edit: what was typed, no self. put back, the project modified', async () => {
        await mount(STORED, { omitSelf: true });
        await page.dblclick(VALUE);
        await page.fill(INPUT, "color == 'G'");
        await page.press(INPUT, 'Enter');
        expect(await writes()).toEqual({ writes: [['v_dc1', 'invariant', "color == 'G'"]], modified: true, open: false });
    });

    it('Enter on the text it opened with: the stored text, the project not modified', async () => {
        await mount(STORED, { omitSelf: true });
        await page.dblclick(VALUE);
        await page.press(INPUT, 'Enter');
        expect(await writes()).toEqual({ writes: [['v_dc1', 'invariant', STORED]], modified: false, open: false });
    });

    it('blur on the text it opened with: the stored text, the project not modified', async () => {
        await mount(STORED, { omitSelf: true });
        await page.dblclick(VALUE);
        await page.evaluate((sel) => (document.querySelector(sel) as HTMLInputElement).blur(), INPUT);
        expect(await writes()).toEqual({ writes: [['v_dc1', 'invariant', STORED]], modified: false, open: false });
    });

    it('blur after an edit: what was typed', async () => {
        await mount(STORED, { omitSelf: true });
        await page.dblclick(VALUE);
        await page.fill(INPUT, 'queue > 6');
        await page.evaluate((sel) => (document.querySelector(sel) as HTMLInputElement).blur(), INPUT);
        expect(await writes()).toEqual({ writes: [['v_dc1', 'invariant', 'queue > 6']], modified: true, open: false });
    });

    it('Escape after an edit: nothing written, the editor closed', async () => {
        await mount(STORED, { omitSelf: true });
        await page.dblclick(VALUE);
        await page.fill(INPUT, "color == 'G'");
        await page.press(INPUT, 'Escape');
        expect(await writes()).toEqual({ writes: [], modified: false, open: false });
    });
});
