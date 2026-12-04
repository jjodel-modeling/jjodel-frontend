/**
 * Probe P-2026-12-04-1809, questions 2 and 3: what `@monaco-editor/react` 4.7.0 (the `<Editor>` of TextualTab,
 * ScriptTab and DocumentationTab) does with the Monaco model when two editors show one document and one unmounts.
 *
 * The subject is the library's `<Editor>`, mounted twice with React 18 `createRoot` in headless Chromium (the
 * repository has no jsdom; same route as irOmitSelfEdit.test.ts). Monaco itself is replaced by a recorder handed to
 * the library's loader (`loader.config({ monaco })`): it counts `createModel` and `dispose` per model URI and lets an
 * editor read its model, which is all the lifecycle question needs. What a real Monaco does after a model is disposed
 * under a live editor (it detaches it: the editor shows nothing) is not measured here.
 *
 * Run from frontend/:
 *   node scripts/run-quiet.mjs split-monaco -- node node_modules/vitest/vitest.mjs run \
 *     --root ../docs/discovery/harness --globals --environment node probe_2026-12-04_split_all_monaco
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const FRONTEND = fileURLToPath(new URL('../../../frontend/', import.meta.url));
const requireFe = createRequire(FRONTEND + 'package.json');
const { build } = requireFe('esbuild');
const { chromium } = requireFe('@playwright/test');

const HARNESS = `
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import Editor, { loader } from '@monaco-editor/react';

const log = window.__log = [];
let next = 0;
const models = new Map();
const makeModel = (value, language, uri) => {
    const id = uri ? uri.toString() : 'inmemory://model/' + (++next);
    const m = { id, uri: { toString: () => id, path: id }, value, disposed: false,
        getValue: () => m.value, setValue: v => { m.value = v; }, getFullModelRange: () => ({}),
        dispose: () => { m.disposed = true; models.delete(id); log.push(['dispose', id]); } };
    models.set(id, m);
    log.push(['create', id]);
    return m;
};
const monaco = {
    Uri: { parse: s => ({ toString: () => s, path: s }) },
    editor: {
        EditorOption: { readOnly: 90 },
        getModel: uri => models.get(uri.toString()) ?? null,
        createModel: makeModel,
        create: (_el, opts) => {
            let model = opts.model;
            return { getModel: () => model, setModel: m => { model = m; }, getValue: () => model?.value ?? '',
                setValue: v => { if (model) model.value = v; }, getOption: () => false, updateOptions: () => {},
                saveViewState: () => ({}), restoreViewState: () => {}, revealLine: () => {}, executeEdits: () => true,
                pushUndoStop: () => {}, onDidChangeModelContent: () => ({ dispose() {} }), dispose: () => { log.push(['editor.dispose', model?.id]); } };
        },
        setTheme: () => {}, setModelLanguage: () => {}, onDidChangeMarkers: () => ({ dispose() {} }), getModelMarkers: () => [],
    },
};
loader.config({ monaco });

const roots = {};
window.__editors = {};
window.__mount = (key, props) => {
    const el = document.createElement('div');
    el.style.cssText = 'width:200px;height:100px';
    document.body.appendChild(el);
    roots[key] = createRoot(el);
    flushSync(() => roots[key].render(createElement(Editor, { ...props, onMount: ed => { window.__editors[key] = ed; } })));
};
window.__unmount = key => { flushSync(() => roots[key].unmount()); };
window.__modelOf = key => { const m = window.__editors[key]?.getModel(); return m ? { id: m.id, disposed: m.disposed } : null; };
window.__live = () => [...models.keys()];
`;

let browser: any;
let page: any;

beforeAll(async () => {
    const out = await build({
        stdin: { contents: HARNESS, loader: 'tsx', resolveDir: FRONTEND + 'src', sourcefile: 'split-all-harness.tsx' },
        bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', jsx: 'automatic', logLevel: 'silent',
        define: { 'process.env.NODE_ENV': '"development"', global: 'globalThis' },
    });
    browser = await chromium.launch();
    page = await browser.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e: unknown) => errors.push(String(e)));
    await page.setContent('<html><body></body></html>');
    await page.addScriptTag({ content: out.outputFiles[0].text });
    expect(errors).toEqual([]);
}, 60000);

afterAll(async () => { await browser?.close(); }, 60000);

const mount = (key: string, props: Record<string, unknown>) => page.evaluate(([k, p]: any) => (window as any).__mount(k, p), [key, props]);
const unmount = (key: string) => page.evaluate((k: string) => (window as any).__unmount(k), key);
const modelOf = (key: string) => page.evaluate((k: string) => (window as any).__modelOf(k), key);
const ready = (key: string) => page.waitForFunction((k: string) => !!(window as any).__editors[k], key);
const live = () => page.evaluate(() => (window as any).__live());
const logged = () => page.evaluate(() => (window as any).__log.slice());

describe('@monaco-editor/react 4.7.0, two editors on one document', () => {
    it('without `path` (TextualTab, ScriptTab, DocumentationTab today): one model per editor, nothing shared', async () => {
        await mount('a', { defaultValue: 'x = 1' });
        await mount('b', { defaultValue: 'x = 1' });
        await ready('a'); await ready('b');
        const a = await modelOf('a');
        const b = await modelOf('b');
        expect(a.id).not.toBe(b.id);
        await unmount('a');
        expect((await modelOf('b')).disposed).toBe(false);
        await unmount('b');
        console.log('no path', JSON.stringify(await logged()));
    });

    it('with one `path`: one model, and the first unmount disposes it under the editor still showing it', async () => {
        await mount('c', { path: 'jj://doc/txt_m1', defaultValue: 'x = 1' });
        await mount('d', { path: 'jj://doc/txt_m1', defaultValue: 'x = 1' });
        await ready('c'); await ready('d');
        expect((await modelOf('c')).id).toBe((await modelOf('d')).id);
        await unmount('c');
        const d = await modelOf('d');
        console.log('path', JSON.stringify(await logged()), JSON.stringify(d));
        expect(d.disposed).toBe(true);
        await unmount('d');
    });

    it('with one `path` and `keepCurrentModel`: shared, never disposed by the library (the owner must dispose)', async () => {
        await mount('e', { path: 'jj://doc/jjs_s1', defaultValue: 'x = 1', keepCurrentModel: true });
        await mount('f', { path: 'jj://doc/jjs_s1', defaultValue: 'x = 1', keepCurrentModel: true });
        await ready('e'); await ready('f');
        expect((await modelOf('e')).id).toBe((await modelOf('f')).id);
        await unmount('e');
        expect((await modelOf('f')).disposed).toBe(false);
        await unmount('f');
        // Positive control for the leak: the model outlives both editors.
        expect(await live()).toContain('jj://doc/jjs_s1');
        console.log('keep', JSON.stringify(await logged()));
    });
});
