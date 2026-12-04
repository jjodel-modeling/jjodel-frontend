/**
 * build-syncrtl-example (P-2026-12-04-1905, lane L1): builds the example «SyncRTL to SystemVerilog» in a running app
 * and saves it as the project file the gallery stores, frontend/public/examples/syncrtl/syncrtl-sv.jjodel.
 *
 * Modeled on build-codegen-examples.ts: the file is written by the app's own importers and export, not by hand. In a
 * fresh browser context (so the store holds that project alone):
 *   - a project named as the catalog label is created through the dashboard's New Project;
 *   - the metamodel is imported through the project page's `.ecore` input, then each model through the `.xmi` input
 *     (the XMI resolves its metamodel by nsURI), and each model is renamed after the expected files (`arb3`,
 *     `battery-alu`);
 *   - the generator file is imported as the Generators panel imports it (`decodeGeneratorFile`, `planImport`,
 *     `applyImportPlan`): it lands in the metamodel's `genGenerators`;
 *   - the expression binding is written on the metamodel by `importExprBinding` (R-EXP-13), the import the editor runs;
 *   - Navbar's File, «Download Project» is clicked, and the browser's download is the file.
 * The models' editors are not opened here: the gallery build opens them under the example's own viewpoint, and a
 * layout of the Default viewpoint would only add weight to the file.
 *
 * Run:  ~/.local/bin/node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/examples/build-syncrtl-example.ts \
 *         --port 3105 --id P-2026-12-04-1905
 * Env:  SRE_OUT  the output file (default frontend/public/examples/syncrtl/syncrtl-sv.jjodel)
 */
import { chromium, type Page } from '@playwright/test';
import { readFileSync, statSync } from 'node:fs';
import { seed } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3105/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const SRC = (file: string) => new globalThis.URL(`../../public/examples/syncrtl/${file}`, import.meta.url).pathname;
const OUT = process.env.SRE_OUT || SRC('syncrtl-sv.jjodel');
const LABEL = 'SyncRTL to SystemVerilog';
/** Each model's file and the name it takes: the stem of its expected files. */
const MODELS: [string, string][] = [['arb3-syncrtl.xmi', 'arb3'], ['battery-alu.xmi', 'battery-alu']];

let failures = 0;
const check = (label: string, ok: boolean, detail: unknown) => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
};
const wait = (page: Page, ms: number) => page.waitForTimeout(ms);

async function poll<T>(page: Page, expr: string, ms: number): Promise<T | null> {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        const v = await page.evaluate(expr).catch(() => null) as T | null;
        if (v) return v;
        await wait(page, 250);
    }
    return null;
}

// ── Page side (plain strings: no transform) ─────────────────────────────────────────────────────

/** The open project's metamodels and models, each model with the count of objects under it (build-gallery.ts). */
const INFO = String.raw`(async () => {
  try {
    const j = await import('/src/joiner/index.ts');
    const lk = window.windoww.store.getState().idlookup;
    const p = j.L.fromPointer(j.DUser.current).project;
    if (!p) return null;
    const under = (id, root) => { let d = lk[id]; for (let i = 0; d && i < 200; i++) { if (d.father === root) return true; d = lk[d.father]; } return false; };
    const objs = Object.values(lk).filter((d) => d && d.className === 'DObject');
    return {
      id: p.id, name: p.name,
      metamodels: (p.metamodels || []).map((m) => ({ id: m.id, name: m.name })),
      models: (p.models || []).filter((m) => !m.isMetamodel).map((m) => ({ id: m.id, name: m.name, objects: objs.filter((o) => under(o.id, m.id)).length })),
    };
  } catch (e) { return null; }
})()`;

const RENAME = (id: string, name: string) => String.raw`(async () => {
  window.LPointerTargetable.fromPointer(${JSON.stringify(id)}).name = ${JSON.stringify(name)};
  await new Promise((r) => setTimeout(r, 500));
  return window.windoww.store.getState().idlookup[${JSON.stringify(id)}].name;
})()`;

/** The Generators panel's import of a generator file into the metamodel `mmId`. */
const IMPORT_GENERATOR = (text: string, mmId: string) => String.raw`(async () => {
  const gf = await import('/src/codegen/engine/generatorFile.ts');
  const gt = await import('/src/codegen/ui/generatorTransfer.ts');
  const gc = await import('/src/codegen/engine/generatorCodec.ts');
  const decoded = gf.decodeGeneratorFile(${JSON.stringify(text)});
  if (decoded.problems.length || decoded.generators.length !== 1) return { error: 'decode', problems: decoded.problems, n: decoded.generators.length };
  const plan = gf.planImport(decoded.generators, [${JSON.stringify(mmId)}], gt.storedGenerators);
  if (plan.errors.length) return { error: 'plan', errors: plan.errors };
  if (!gt.applyImportPlan(plan)) return { error: 'apply' };
  await new Promise((r) => setTimeout(r, 600));
  const read = gc.readGenerators(window.windoww.store.getState().idlookup, ${JSON.stringify(mmId)});
  return { generators: read.generators.map((g) => ({ id: g.id, name: g.name, files: g.files.map((f) => f.path), templates: g.templates.length })) };
})()`;

const IMPORT_BINDING = (doc: unknown, mmId: string) => String.raw`(async () => {
  const dv = await import('/src/utils/deriveViewpoint.ts');
  const errors = dv.importExprBinding(${JSON.stringify(mmId)}, ${JSON.stringify(doc)});
  await new Promise((r) => setTimeout(r, 600));
  const bag = window.windoww.store.getState().idlookup[${JSON.stringify(mmId)}]._state || {};
  return { errors, keys: Object.keys(bag).sort() };
})()`;

/** Navbar's File, «Download Project», the entry a user clicks (Navbar.tsx, `name: 'Download Project'`). */
const DOWNLOAD_ENTRY = String.raw`(() => {
  const li = [...document.querySelectorAll('li')].find((l) => { const s = l.querySelector(':scope > label span span'); return s && s.textContent.trim() === 'Download Project'; });
  if (!li) return false;
  li.click();
  return true;
})()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await seed(ctx, true);
await ctx.addInitScript(() => { localStorage.setItem('jjodel.experimental.codegen', 'true'); });
const page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message));
try {
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && window.LPointerTargetable)`, 120000);
    await wait(page, 3000);
    await page.locator('button', { hasText: 'New Project' }).first().click();
    await wait(page, 1500);
    await page.locator('input[type="text"]').first().fill(LABEL);
    await page.locator('button', { hasText: /^Create/ }).last().click();
    const pid = await poll<string>(page, `(() => { const a = JSON.parse(localStorage.getItem('projects') || '[]'); return a.length ? a[a.length - 1].id : null; })()`, 30000);
    check(`the project «${LABEL}» is created`, !!pid, String(pid));
    if (!pid) throw new Error('no project');
    await page.goto(`${URL}/?open=${encodeURIComponent(pid)}#/project?id=${pid}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    const opened = await poll(page, `(async () => { const i = await ${INFO}; return i && i.id === ${JSON.stringify(pid)} && document.querySelector('input[type="file"][accept=".ecore"]') ? i : null; })()`, 120000);
    check('the project page is open', !!opened, '');
    if (!opened) throw new Error('no project page');
    await wait(page, 3000);

    await page.locator('input[type="file"][accept=".ecore"]').setInputFiles(SRC('SyncRTL.ecore'));
    const mm = await poll<any>(page, `(async () => { const i = await ${INFO}; return i && i.metamodels.length >= 1 ? i : null; })()`, 30000);
    check('the metamodel SyncRTL.ecore is imported', !!mm && mm.metamodels[0].name === 'SyncRTL', mm ? mm.metamodels : '');
    await page.keyboard.press('Escape');
    await wait(page, 1500);
    if (!mm) throw new Error('no metamodel');
    const mmId = mm.metamodels[0].id as string;

    for (const [i, [file, name]] of MODELS.entries()) {
        await page.locator('input[type="file"][accept=".xmi,.xml"]').setInputFiles(SRC(file));
        const got = await poll<any>(page, `(async () => { const i = await ${INFO}; return i && i.models.length >= ${i + 1} ? i : null; })()`, 60000);
        check(`the model ${file} is imported`, !!got, got ? got.models : '');
        await page.keyboard.press('Escape');
        await wait(page, 1500);
        if (!got) continue;
        const renamed = await page.evaluate(RENAME(got.models[i].id, name));
        check(`the model of ${file} is named ${name}`, renamed === name, String(renamed));
    }

    const gen = await page.evaluate(IMPORT_GENERATOR(readFileSync(SRC('generator-syncrtl.json'), 'utf8'), mmId)) as any;
    const syncrtl = gen.generators?.find((g: any) => g.name === 'syncrtl');
    check('the generator «syncrtl» is imported with its four files', !!syncrtl && syncrtl.files.length === 4 && syncrtl.templates > 0, gen);
    const bind = await page.evaluate(IMPORT_BINDING(JSON.parse(readFileSync(SRC('syncrtl.binding.json'), 'utf8')), mmId)) as any;
    check('the expression binding is written on the metamodel', bind.errors.length === 0 && bind.keys.includes('exprBinding'), bind);

    const project = await page.evaluate(RENAME(pid, LABEL));
    check(`the project is named ${LABEL}`, project === LABEL, String(project));
    const info = await page.evaluate(INFO) as any;
    check('one metamodel and the two models, each with its objects', info.metamodels.length === 1
        && JSON.stringify(info.models.map((m: any) => m.name)) === JSON.stringify(MODELS.map(m => m[1])) && info.models.every((m: any) => m.objects > 0),
        info.models.map((m: any) => `${m.name}:${m.objects}`));

    const download = page.waitForEvent('download', { timeout: 60000 });
    const clicked = await page.evaluate(DOWNLOAD_ENTRY) as boolean;
    check('the Download Project entry of the File menu is clicked', clicked, '');
    if (clicked) {
        const file = await download;
        await file.saveAs(OUT);
        let parsed: Record<string, any> | null = null;
        try { parsed = JSON.parse(readFileSync(OUT, 'utf8')); } catch { parsed = null; }
        check(`the download, ${file.suggestedFilename()}, is a project file`,
            !!parsed && typeof parsed.state === 'string' && parsed.state.length > 0 && parsed.name === LABEL, `${OUT} ${statSync(OUT).size} bytes`);
    }
    check('no page error', errors.length === 0, errors.slice(0, 3));
} catch (e) {
    check('the build runs to the end', false, String(e));
} finally {
    await ctx.close();
    await browser.close();
}
console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}  (${OUT})`);
process.exit(failures === 0 ? 0 : 1);
