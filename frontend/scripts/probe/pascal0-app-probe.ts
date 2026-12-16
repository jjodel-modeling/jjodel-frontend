/**
 * pascal0-app probe (P-2026-12-16-2040): Pascal-0 built in the real app by the path a user takes, Goldbach run to its
 * end, divzero halted, the project downloaded as `Pascal-0.jjodel` and run again from the file in a second profile.
 *
 * Profile A, fresh context, Advanced mode, the experimental codegen setting on:
 *   1. dashboard «New Project» named Pascal-0, «Create Your First Metamodel»;
 *   2. Tools › «Import from EBNF…», the text of pascal0.ebnf pasted, Import (crop pascal0_app_grammar.png);
 *   3. the Simulation profile «Operational semantics» on the metamodel (the bag write the roles dialog's Apply makes);
 *   4. the language chip › Semantics, the text of pascal0.frag.opsem pasted, Save (crops pascal0_app_semantics.png and,
 *      in the Fragments view, pascal0_app_fragments.png);
 *   5. the Megamodel row's «New model from text», the text of goldbach.pas pasted, «Create model» (crop
 *      pascal0_app_program.png), then divzero.pas the same way;
 *   6. each model's canvas: the Simulation pill, Run mode, Run; the panel at the end (crops pascal0_app_run_end.png,
 *      pascal0_app_halt_zero.png), with the run's values read from the run state;
 *   7. File › «Download Project», saved as Pascal-0.jjodel.
 * Profile B, a second fresh context: the dashboard's file input given Pascal-0.jjodel, the project opened, Goldbach's
 * canvas, Run, the same values (crop pascal0_app_reload_run_end.png).
 * Every step says the path it took: `ui` when driven by clicks and typing, `internal` with the function the entry calls.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/pascal0-app-probe.ts \
 *         --port 3742 --id P-2026-12-16-2040
 * Env:  P0_SHOTS  the folder of the crops, the JSON and the file (default ~/.jjodel-lanes/P-2026-12-16-2040/shots)
 */
import { chromium, type BrowserContext, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, BOOT_MS } from '../smoke/states.ts';
import { JjodelEvents } from '../../src/events/registry';

const URL = (process.env.PROBE_URL || 'http://localhost:3742/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.P0_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-16-2040/shots`;
const OUT = `${SHOTS}/pascal0-app-probe.json`;
const FILE = `${SHOTS}/Pascal-0.jjodel`;
mkdirSync(SHOTS, { recursive: true });

const FIX = join(dirname(fileURLToPath(import.meta.url)), '../../src/model/opsem/__tests__/fixtures/pascal0');
const read = (n: string) => readFileSync(join(FIX, n), 'utf8');
const EBNF = read('pascal0.ebnf');
const SEM = read('pascal0.frag.opsem');
const GOLDBACH = read('goldbach.pas');
const DIVZERO = read('divzero.pas');
const EXPECTED: Record<string, number | boolean> = { k: 15, n: 30, p: 8, q: 23, d: 5, r: 3, prime: true, found: true, ok: true };

const note = (label: string, d: unknown) => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);
let failures = 0;
const check = (label: string, ok: boolean, detail: unknown) => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
};
const result: Record<string, any> = { url: URL, paths: {} as Record<string, string> };
const path = (step: string, how: string) => { result.paths[step] = how; console.log(`PATH  ${step}  ${how}`); };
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

const BOX = (expr: string) => String.raw`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`;

async function crop(page: Page, file: string, expr: string, pad = 8) {
    const box = await page.evaluate(BOX(expr)) as { x: number; y: number; w: number; h: number } | null;
    if (!box || box.w === 0 || box.h === 0) { check(`crop ${file} has a box`, false, box); return; }
    const vp = page.viewportSize() ?? { width: 1600, height: 1000 };
    const x = Math.max(0, Math.floor(box.x - pad));
    const y = Math.max(0, Math.floor(box.y - pad));
    const width = Math.min(vp.width - x, Math.ceil(box.w + 2 * pad), 1600);
    const height = Math.min(vp.height - y, Math.ceil(box.h + 2 * pad));
    if (width <= 0 || height <= 0) { check(`crop ${file} is on screen`, false, box); return; }
    await page.screenshot({ path: `${SHOTS}/${file}`, clip: { x, y, width, height } });
    console.log(`CROP  ${SHOTS}/${file}  ${width}x${height}`);
}

async function shotPanel(page: Page, file: string) {
    const h = (await page.evaluateHandle('window.__p0panel')).asElement();
    if (!h) { check(`crop ${file} has the panel`, false, ''); return; }
    await h.screenshot({ path: `${SHOTS}/${file}` }).then(() => console.log(`CROP  ${SHOTS}/${file}  panel`)).catch((e) => check(`crop ${file}`, false, String(e).slice(0, 200)));
}

/** The Monaco editor inside the element `hostExpr` selects. */
const EDITOR_IN = (hostExpr: string) => String.raw`(() => {
  const hosts = [...document.querySelectorAll(${JSON.stringify(hostExpr)})].filter((h) => h.getBoundingClientRect().width > 0);
  const eds = (window.monaco && window.monaco.editor.getEditors()) || [];
  for (const host of hosts.reverse()) { const e = eds.find((x) => host.contains(x.getDomNode())); if (e) return e; }
  return null;
})()`;

async function setEditor(page: Page, hostExpr: string, text: string): Promise<boolean> {
    return page.evaluate(String.raw`(() => {
      const ed = ${EDITOR_IN(hostExpr)};
      if (!ed) return false;
      const m = ed.getModel();
      ed.focus();
      ed.executeEdits('paste', [{ range: m.getFullModelRange(), text: ${JSON.stringify(text)} }]);
      return true;
    })()`) as Promise<boolean>;
}

async function newContext(browser: any, tag: string): Promise<{ ctx: BrowserContext; page: Page; errors: string[] }> {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true });
    await seed(ctx, true);
    await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
    await ctx.addInitScript(`(() => { if (!sessionStorage.getItem('p0.${tag}')) { sessionStorage.setItem('p0.${tag}', '1'); localStorage.setItem('jjodel.experimental.codegen', 'true'); } })()`);
    await ctx.route(/\/src\/utils\/__tests__\/UDComparator\.test\.ts/, (route: any) => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export {};\n' }));
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e: Error) => errors.push(`${tag} pageerror: ` + e.message.slice(0, 300)));
    page.on('console', (m: any) => { if (m.type() === 'error') errors.push(`${tag} console: ` + m.text().slice(0, 300)); });
    return { ctx, page, errors };
}

const hideToasts = (page: Page) => page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner { pointer-events: none !important; display: none !important; }' }).catch(() => {});

/** The model ids of the metamodel, by name. */
const MODELS = (mmId: string) => String.raw`(() => { const L = window.windoww.store.getState().idlookup; const o = {}; for (const id in L) { const d = L[id]; if (d && d.className === 'DModel' && !d.isMetamodel && d.instanceof === ${JSON.stringify(mmId)}) o[d.name] = id; } return o; })()`;

/** The run of `modelId`: status, step count, halt, and every attribute of its configuration. */
const RUN = (modelId: string) => String.raw`(async () => {
  const s = await import('/src/components/editor-v2/sim/simRunState.ts');
  const r = s.getSimRun(${JSON.stringify(modelId)});
  if (!r) return null;
  const attrs = {};
  const A = r.config && r.config.state && r.config.state.attrs;
  if (A && A.forEach) A.forEach((m, o) => { if (m && m.forEach) m.forEach((v, k) => { attrs[o + '.' + k] = typeof v === 'number' ? v + 0 : v; }); });
  return { steps: (r.trace || []).length, halt: r.halt ? { kind: r.halt.kind, transition: r.halt.transition || null } : null, attrs };
})()`;

/** The diagnostics of the semantics compiled on the model's objects, as the run's Reset compiles them (simBridge compileOl). */
const DIAG = (modelId: string) => String.raw`(async () => {
  const c = await import('/src/model/opsem/opsemCompile.ts');
  const t = await import('/src/codegen/textual/ui/TextualTab.tsx');
  const sb = await import('/src/components/editor-v2/sim/simBridge.ts');
  const js = await import('/src/jjscript/index.ts');
  const x = await import('/src/components/editor-v2/sim/simSmvExport.ts');
  const L = window.windoww.store.getState().idlookup;
  const m = L[${JSON.stringify(modelId)}];
  const mm = L[m.instanceof];
  const text = mm._state && mm._state.textualSemantics;
  const key = Object.keys(mm._state || {}).filter((k) => /seman/i.test(k));
  const sem = key.map((k) => mm._state[k]).find((v) => typeof v === 'string');
  const input = t.textInputOf(js.buildEvalContext(sb.evalContextFor(L, m.id, x.projectIdOfUser()), { extentModelId: m.id }), L);
  const r = c.compileOpsem(sem, input.metamodel, input.objects);
  const ifs = input.objects.filter((o) => o.cls === 'If').slice(0, 3);
  return { keys: key, ok: r.ok, diags: r.diagnostics.slice(0, 5).map((d) => d.severity + ' ' + d.line + ':' + d.col + ' ' + d.message), classes: input.metamodel.classes ? input.metamodel.classes.map((k) => k.name).join(',') : null, ifs: JSON.stringify(ifs).slice(0, 900) };
})()`;

const PANEL = String.raw`(() => {
  const ps = [...document.querySelectorAll('.sim-panel--open')].filter((x) => x.getBoundingClientRect().width > 0 && x.querySelector('.sim-panel__modes'));
  const p = window.__p0panel && document.contains(window.__p0panel) ? window.__p0panel : ps[ps.length - 1];
  if (!p) return null;
  const t = (sel) => [...p.querySelectorAll(sel)].map((e) => e.textContent.trim().replace(/\s+/g, ' '));
  return { status: t('.sim-panel__status-text')[0] || null, line: t('.sim-panel__status')[0] || null, halt: t('.sim-panel__hint--halt'), watch: t('.sim-panel__watch-row'), chips: t('.sim-panel__section ~ *').slice(0, 3), hints: t('.sim-panel__hint') };
})()`;

/** Closes the Tip card with its own «Turn off tips» button, so it covers neither the pill nor a crop (F5). */
async function closeTip(page: Page): Promise<boolean> {
    const off = page.locator('.tips-card__off:visible').first();
    if (await off.count().catch(() => 0) === 0) return false;
    return off.click({ timeout: 3000 }).then(() => true).catch(() => false);
}

/**
 * Opens the model's canvas tab, the Simulation pill, Run mode, presses Run. `fill`: Choices stays Ask, and «Initial
 * values» is answered row by row (the lowest value of each range, false for a boolean), then its Reset; `random`: the
 * Choices select is clicked with the mouse and set to Random, so no dialog opens. The run, the panel, the time to the end.
 */
async function runModel(page: Page, modelId: string, label: string, how: 'fill' | 'random', again = false): Promise<{ run: any; panel: any; ms: number; dialog: any } | null> {
    await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); const D = await import('/src/components/abstract/DockManager.tsx'); const L = j.LPointerTargetable.fromPointer(${JSON.stringify(modelId)}); await D.default.open2(L); })()`).catch((e) => note(`${label} open canvas`, String(e)));
    await wait(page, 4000);
    await hideToasts(page);
    note(`${label} tip closed`, await closeTip(page));
    const closed = await poll<boolean>(page, `!!document.querySelector('.sim-panel')`, 20000);
    check(`${label}: the Simulation pill shows on the model's canvas`, !!closed, '');
    if (!closed) return null;
    await page.evaluate(`window.__p0panel = null; [...document.querySelectorAll('.sim-panel--closed .sim-panel__chip')].filter((x) => x.getBoundingClientRect().width > 0).forEach((b) => b.click())`);
    const pick = await poll<boolean>(page, `(() => { const ps = [...document.querySelectorAll('.sim-panel--open')].filter((x) => x.getBoundingClientRect().width > 0 && x.querySelector('.sim-panel__modes')); const free = ${again} ? ps : ps.filter((x) => !/Terminated|Halted/.test((x.querySelector('.sim-panel__status-text') || {}).textContent || '')); const p = free[free.length - 1]; if (!p) return false; window.__p0panel = p; p.setAttribute('data-p0', '1'); document.querySelectorAll('[data-p0]').forEach((x) => { if (x !== p) x.removeAttribute('data-p0'); }); return true; })()`, 10000);
    note(`${label} panel picked`, pick);
    await page.evaluate(`(() => { const p = window.__p0panel; if (!p) return; const b = [...p.querySelectorAll('.sim-panel__mode')].find((x) => x.textContent.trim() === 'Run'); if (b) b.click(); })()`);
    const runBtn = await poll<boolean>(page, `!!(window.__p0panel && window.__p0panel.querySelector('.sim-panel__btn--run'))`, 10000);
    check(`${label}: Run mode shows the Run button`, !!runBtn, '');
    if (!runBtn) return null;
    const ph = (await page.evaluateHandle('window.__p0panel')).asElement();
    const choices = ph ? await ph.$('select[aria-label="Choices"]') : null;
    if (choices && how === 'random') {
        // A real mouse click on the control, then the option, as a user picks it from the open list.
        const box = await choices.boundingBox();
        if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await choices.selectOption('random', { timeout: 5000 }).catch((e) => note(`${label} select Random`, String(e).slice(0, 200)));
        await page.keyboard.press('Escape').catch(() => {});
    } else if (choices) await choices.selectOption('ask', { timeout: 5000 }).catch((e) => note(`${label} select Ask`, String(e).slice(0, 200)));
    note(`${label} Choices`, choices ? await choices.inputValue().catch((e) => String(e).slice(0, 120)) : 'no select');
    await wait(page, 800);
    let t0 = Date.now();
    const runH = ph ? await ph.$('.sim-panel__btn--run') : null;
    await (runH ? runH.click({ timeout: 5000 }) : Promise.reject(new Error('no Run'))).catch(async () => { await page.evaluate(`window.__p0panel.querySelector('.sim-panel__btn--run').click()`); });
    let dialog: any = null;
    const DLG = '.sim-roles-modal.sim-input-dialog';
    const opened = await poll<boolean>(page, `!!document.querySelector('${DLG}')`, how === 'fill' ? 15000 : 3000);
    if (opened) {
        dialog = await page.evaluate(`(() => { const d = document.querySelector('${DLG}'); return { title: d.querySelector('.sim-roles-modal__title').textContent, subtitle: d.querySelector('.sim-roles-modal__subtitle').textContent, rows: [...d.querySelectorAll('.sim-input-dialog__row')].map((r) => { const i = r.querySelector('input'); return { label: r.querySelector('.sim-input-dialog__label').textContent, range: i ? i.placeholder : null, kind: i ? 'range' : (r.querySelector('.sim-roles-modal__chip') ? 'boolean' : 'other') }; }) }; })()`);
        note(`${label} Initial values`, dialog);
        check(`${label}: «Initial values» opens only under Ask`, how === 'fill', dialog?.rows?.length);
        const rows = page.locator(`${DLG} .sim-input-dialog__row`);
        const n = await rows.count();
        for (let i = 0; i < n; i++) {
            const row = rows.nth(i);
            const input = row.locator('input[type="number"]');
            if (await input.count()) await input.fill(String(await input.getAttribute('min')));
            else await row.locator('.sim-roles-modal__chip', { hasText: /^false$/ }).click();
        }
        await wait(page, 500);
        if (label === 'A goldbach') {
            await page.locator(`${DLG} .sim-roles-modal__body`).evaluate((b) => { b.scrollTop = 0; });
            await crop(page, 'pascal0_app_initial_values.png', `document.querySelector('${DLG}')`, 12);
        }
        t0 = Date.now();
        await page.locator(`${DLG} .sim-roles-modal__btn--primary`).click({ timeout: 5000 });
    } else check(`${label}: no «Initial values» under ${how}`, how === 'random', '');
    const panel = await poll<any>(page, String.raw`(() => { const p = ${PANEL}; return p && p.status && p.status !== 'Running' && p.status !== 'Not started' ? p : null; })()`, Number(process.env.P0_RUN_MS || 180000));
    const ms = Date.now() - t0;
    await wait(page, 800);
    const run = await page.evaluate(RUN(modelId));
    const shown = await page.evaluate(PANEL);
    const text = await page.evaluate(`window.__p0panel ? window.__p0panel.innerText.trim() : null`);
    note(`${label} run`, { ms, run, panel: shown, text });
    if (!run) note(`${label} compile diagnostics`, await page.evaluate(DIAG(modelId)).catch((e) => String(e).slice(0, 300)));
    return { run, panel: shown ?? panel, ms, dialog, text } as any;
}

/** The value of `v` among the run's attributes, whatever the object key: the VarDecl objects are named by their variable. */
function valueOf(attrs: Record<string, unknown>, v: string): unknown {
    const k = Object.keys(attrs).find((x) => x === `${v}.value` || x.endsWith(`.${v}`) || x.split('.')[0] === v);
    return k === undefined ? undefined : attrs[k];
}

const browser = await chromium.launch();

// ── Profile A ──────────────────────────────────────────────────────────────────────────────────
const A = await newContext(browser, 'a');
let mmId: string | null = null;

async function profileA(): Promise<void> {
    const page = A.page;
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store)`, 120000);
    await wait(page, BOOT_MS + 3000);
    await page.locator('button', { hasText: /New Project/i }).first().click();
    await wait(page, 1200);
    await page.locator('input[type="text"]').first().fill('Pascal-0');
    await page.locator('button', { hasText: /^\s*\+?\s*Create/ }).last().click();
    await wait(page, 5000);
    const pid = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('projects') || '[]'); return a.length ? a[a.length - 1].id : null; });
    check('A: the project Pascal-0 is created', !!pid, String(pid));
    path('new project', 'ui: dashboard New Project, name, Create');
    await page.goto(`${URL}/#/project?id=${pid}`, { waitUntil: 'domcontentloaded' });
    await wait(page, 9000);
    await hideToasts(page);
    await page.locator('button', { hasText: 'Create Your First Metamodel' }).first().click();
    mmId = await poll<string>(page, String.raw`(() => { const L = window.windoww.store.getState().idlookup; const m = Object.values(L).find((d) => d && d.className === 'DModel' && d.isMetamodel); return m ? m.id : null; })()`, 30000);
    check('A: the metamodel is created', !!mmId, String(mmId));
    path('metamodel', 'ui: Create Your First Metamodel');
    if (!mmId) return;
    await wait(page, 6000);

    // 2. Tools › Import from EBNF…
    const DIALOG = `document.querySelector('.ebnf-import__content')`;
    await page.mouse.move(5, 500);
    const toolsBox = await page.evaluate(BOX(String.raw`[...document.querySelectorAll('.nav-hamburger')].find((m) => (m.querySelector(':scope > .menu-title') || {}).textContent === 'Tools')`)) as any;
    if (toolsBox) { await page.mouse.move(toolsBox.x + toolsBox.w / 2, toolsBox.y + toolsBox.h / 2); await wait(page, 500); }
    await page.evaluate(`document.querySelector('#navbar_tools_import_ebnf')?.click()`);
    let dialog = await poll<boolean>(page, `!!(${EDITOR_IN('.ebnf-import__editor')})`, 15000);
    if (dialog) path('EBNF import', 'ui: Tools › Import from EBNF…, text pasted, Import');
    else {
        await page.evaluate(String.raw`(async () => { const t = await import('/src/codegen/textual/ui/openTextualTab.tsx'); t.openEbnfImportDialog(${JSON.stringify(mmId)}); })()`);
        dialog = await poll<boolean>(page, `!!(${EDITOR_IN('.ebnf-import__editor')})`, 15000);
        path('EBNF import', 'internal: openEbnfImportDialog (the Tools entry did not open the dialog), text pasted, Import');
    }
    check('A: the EBNF import dialog opens', !!dialog, '');
    await page.mouse.move(5, 500);
    await setEditor(page, '.ebnf-import__editor', EBNF);
    const ready = await poll<any>(page, String.raw`(() => { const d = ${DIALOG}; if (!d) return null; const b = [...d.querySelectorAll('.confirm-dialog-actions button')].find((x) => /Import/.test(x.textContent)); return b && !b.disabled ? { issues: [...d.querySelectorAll('.ebnf-import__issue')].map((li) => li.textContent.trim()) } : null; })()`, 20000);
    check('A: Import is enabled on the pasted grammar', !!ready, ready);
    await wait(page, 600);
    await crop(page, 'pascal0_app_grammar.png', DIALOG);
    await page.evaluate(String.raw`[...(${DIALOG}).querySelectorAll('.confirm-dialog-actions button')].find((b) => /Import/.test(b.textContent)).click()`);
    const imported = await poll<any>(page, String.raw`(() => { const d = ${DIALOG}; if (!d) return null; const run = (d.querySelector('.ebnf-import__run') || {}).textContent; return run ? { run, verdict: (d.querySelector('.ebnf-import__verdict') || {}).textContent || null } : null; })()`, 180000);
    note('A: import', imported);
    result.import = imported;
    check('A: every line of the import applied, and the metamodel prints the same EBNF', !!imported && /, 0 failed/.test(imported.run ?? '') && /same EBNF/.test(imported.verdict ?? ''), imported);
    await crop(page, 'pascal0_app_grammar_imported.png', DIALOG);
    await page.evaluate(String.raw`[...(${DIALOG}).querySelectorAll('.confirm-dialog-actions button')].find((b) => /Close|Cancel/.test(b.textContent))?.click()`);
    await wait(page, 1500);

    // 3. The Simulation profile through the UI: Properties › «Simulation», the metamodel's pill, Configure…, the
    //    header's «Simulation profile» select on Operational semantics, Apply. The internal write only as a fallback.
    await closeTip(page);
    const HAS_OPSEM = String.raw`JSON.stringify((window.windoww.store.getState().idlookup[${JSON.stringify(mmId)}] || {})._state || {}).includes('operationalSemantics')`;
    const steps: string[] = [];
    const toggle = () => page.locator('.jj-toggle-row:visible', { has: page.locator('.jj-toggle-row__label', { hasText: /^\s*Simulation/ }) }).first();
    if (await toggle().count() === 0) {
        // The Properties show the metamodel once its row in the Megamodel tree is clicked.
        await page.locator('text=metamodel_1').nth(1).click({ timeout: 3000 }).then(() => steps.push('tree row metamodel_1')).catch(() => {});
        await wait(page, 1500);
    }
    if (await toggle().count() > 0) {
        await toggle().scrollIntoViewIfNeeded().catch(() => {});
        await toggle().click({ timeout: 3000 }).then(() => steps.push('Properties › Simulation toggle')).catch(() => {});
        await wait(page, 1500);
    }
    await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); const D = await import('/src/components/abstract/DockManager.tsx'); await D.default.open2(j.LPointerTargetable.fromPointer(${JSON.stringify(mmId)})); })()`).catch(() => {});
    await wait(page, 2500);
    await closeTip(page);
    await poll<boolean>(page, `[...document.querySelectorAll('.sim-panel')].some((x) => x.getBoundingClientRect().width > 0)`, 8000);
    note('A: metamodel pills', await page.evaluate(`[...document.querySelectorAll('.sim-panel')].map((x) => x.className + ' ' + Math.round(x.getBoundingClientRect().width))`));
    const mmPill = page.locator('.sim-panel--closed .sim-panel__chip:visible').first();
    if (await mmPill.count() > 0) { await mmPill.click({ timeout: 3000 }).then(() => steps.push('metamodel pill')).catch(() => {}); await wait(page, 1000); }
    const configure = page.locator('.sim-panel__configure:visible').first();
    if (await configure.count() > 0) { await configure.click({ timeout: 3000 }).then(() => steps.push('Configure…')).catch(() => {}); await wait(page, 1500); }
    const kind = page.locator('.sim-roles-modal__kind', { hasText: 'Operational semantics' }).locator('.sim-roles-modal__chip').first();
    if (await kind.count() > 0) {
        await kind.click({ timeout: 3000 }).then(() => steps.push('kind chip Operational semantics')).catch(() => {});
        await page.locator('.sim-roles-modal__btn--primary', { hasText: 'Continue' }).click({ timeout: 3000 }).then(() => steps.push('Continue')).catch(() => {});
        await wait(page, 1000);
    }
    const preset = page.locator('select.sim-roles-modal__preset:visible').first();
    if (await preset.count() > 0 && await preset.inputValue().catch(() => '') !== 'operationalSemantics') {
        await preset.selectOption('operationalSemantics').then(() => steps.push('header select Operational semantics')).catch(() => {});
        await wait(page, 800);
    }
    await page.screenshot({ path: `${SHOTS}/profile_ui_before_apply.png` });
    const apply = page.locator('.sim-roles-modal .sim-roles-modal__btn--primary', { hasText: /^\s*Apply\s*$/ }).first();
    if (await apply.count() > 0) { await apply.click({ timeout: 3000 }).then(() => steps.push('Apply')).catch((e) => steps.push('Apply failed ' + String(e).slice(0, 80))); await wait(page, 1500); }
    const viaUi = !!(await poll<boolean>(page, HAS_OPSEM, 4000));
    note('A: profile UI steps', { steps, viaUi, state: await page.evaluate(String.raw`JSON.stringify((window.windoww.store.getState().idlookup[${JSON.stringify(mmId)}] || {})._state || {}).slice(0, 300)`) });
    if (viaUi) path('simulation profile', `ui: ${steps.join(' › ')}`);
    else {
        await page.keyboard.press('Escape').catch(() => {});
        await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); j.LPointerTargetable.fromPointer(${JSON.stringify(mmId)}).state = { simEnabled: true, simProfile: 'operationalSemantics' }; })()`);
        path('simulation profile', `internal: metamodel state = { simEnabled: true, simProfile: 'operationalSemantics' } (UI got as far as: ${steps.join(' › ') || 'nothing'})`);
    }
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 800);

    // 4. Semantics: the language chip › Semantics.
    await hideToasts(page);
    let semOpen = false;
    const chipLoc = page.locator('.language-chip:visible').first();
    const chip = await chipLoc.count().then((n) => n > 0).catch(() => false);
    if (chip) {
        await chipLoc.click().catch((e) => note('A: chip click', String(e).slice(0, 200)));
        const rowLoc = page.locator('.language-chip-menu__row', { has: page.locator('.language-chip-menu__name', { hasText: /^Semantics$/ }) }).first();
        const rows = await page.evaluate(`[...document.querySelectorAll('.language-chip-menu__row')].map((r) => r.textContent.trim().replace(/\\s+/g, ' '))`);
        note('A: chip rows', rows);
        const row = await rowLoc.click({ timeout: 5000 }).then(() => true).catch(() => false);
        semOpen = row && !!(await poll<boolean>(page, `!!(${EDITOR_IN('.textual-tab__semantics-editor')})`, 30000));
        if (semOpen) path('semantics', 'ui: language chip › Semantics, text pasted, Save');
    }
    if (!semOpen) {
        await page.evaluate(`window.dispatchEvent(new CustomEvent(${JSON.stringify(JjodelEvents.LANGUAGE_NAVIGATE)}, { detail: { metamodelId: ${JSON.stringify(mmId)}, entry: 'semantics' } }))`);
        semOpen = !!(await poll<boolean>(page, `!!(${EDITOR_IN('.textual-tab__semantics-editor')})`, 30000));
        path('semantics', `internal: LANGUAGE_NAVIGATE semantics (chip ${chip ? 'found, row not' : 'not found'}), text pasted, Save`);
    }
    check('A: the Semantics editor opens', semOpen, '');
    await wait(page, 1500);
    await setEditor(page, '.textual-tab__semantics-editor', SEM);
    const saved = await poll<boolean>(page, `(() => { const b = [...document.querySelectorAll('.textual-tab__semantics .textual-tab__draft-button--primary')].find((x) => x.getBoundingClientRect().width > 0 && !x.disabled); if (!b) return false; b.click(); return true; })()`, 15000);
    const stored = await poll<boolean>(page, String.raw`(async () => { const t = await import('/src/codegen/textual/ui/openTextualTab.tsx'); return t.storedSemantics(window.windoww.store.getState().idlookup, ${JSON.stringify(mmId)}) === ${JSON.stringify(SEM)}; })()`, 10000);
    if (!stored) {
        await page.evaluate(String.raw`(async () => { const t = await import('/src/codegen/textual/ui/openTextualTab.tsx'); t.writeTextualSemantics(${JSON.stringify(mmId)}, ${JSON.stringify(SEM)}); })()`);
        await wait(page, 1500);
        path('semantics save', `internal: writeTextualSemantics (Save ${saved ? 'clicked but the text was not stored' : 'not enabled'})`);
    }
    check('A: the semantics text is stored on the metamodel', !!stored || !!(await page.evaluate(String.raw`(async () => { const t = await import('/src/codegen/textual/ui/openTextualTab.tsx'); return t.storedSemantics(window.windoww.store.getState().idlookup, ${JSON.stringify(mmId)}) === ${JSON.stringify(SEM)}; })()`)), { saved, stored });
    await wait(page, 1500);
    const diags = await page.evaluate(`[...document.querySelectorAll('.textual-tab .textual-tab__status, .textual-tab [class*="problem"]')].map((e) => e.textContent.trim()).filter(Boolean).slice(0, 6)`);
    note('A: semantics status', diags);
    await crop(page, 'pascal0_app_semantics.png', `[...document.querySelectorAll('.textual-tab')].find((x) => x.getBoundingClientRect().width > 0)`);
    // The Fragments view, when the Semantics mode offers it.
    const frag = await page.evaluate(`(() => { const b = [...document.querySelectorAll('.textual-tab__semantics .textual-tab__mode')].find((x) => /^Fragments$/.test(x.textContent.trim()) && x.getBoundingClientRect().width > 0); if (!b) return false; b.click(); return true; })()`);
    note('A: Fragments view toggle found', frag);
    if (frag) {
        await wait(page, 2500);
        await crop(page, 'pascal0_app_fragments.png', `[...document.querySelectorAll('.textual-tab')].find((x) => x.getBoundingClientRect().width > 0)`);
    }

    // 5. New model from text: goldbach, then divzero.
    for (const [name, text] of [['goldbach', GOLDBACH], ['divzero', DIVZERO]] as const) {
        await hideToasts(page);
        // The previous New-model tab is closed first, by its tab's close button, so the paste goes into this one.
        const prev = page.locator('.dock-tab', { hasText: 'New model ·' });
        for (let i = await prev.count(); i > 0; i--) {
            const t = prev.first();
            await t.hover().catch(() => {});
            await t.locator('.dock-tab-close-btn').click({ timeout: 3000, force: true }).catch((e) => note(`A: close New-model tab before ${name}`, String(e).slice(0, 160)));
            await wait(page, 1000);
        }
        note(`A: New-model tabs open before ${name}`, await prev.count());
        const icon = await page.evaluate(`(() => { const b = [...document.querySelectorAll('[title="New model from text"]')].find((x) => x.getBoundingClientRect().width > 0); if (!b) return false; b.click(); return true; })()`);
        let tab = icon && await poll<boolean>(page, `!!document.querySelector('.textual-tab__create')`, 10000);
        if (tab) path(`new model ${name}`, 'ui: Megamodel row «New model from text», name, text pasted, Create model');
        else {
            await page.evaluate(String.raw`(async () => { const t = await import('/src/codegen/textual/ui/openTextualTab.tsx'); t.openNewModelTab(${JSON.stringify(mmId)}); })()`);
            tab = await poll<boolean>(page, `!!document.querySelector('.textual-tab__create')`, 10000);
            path(`new model ${name}`, `internal: openNewModelTab (the row icon ${icon ? 'did not open the tab' : 'was not found'}), name, text pasted, Create model`);
        }
        check(`A: the New model tab opens for ${name}`, !!tab, '');
        await page.locator('input[aria-label="Model name"]').last().fill(name);
        const NEWHOST = '.textual-tab:has(.textual-tab__create) .textual-tab__body';
        const hasEd = await poll<boolean>(page, `!!(${EDITOR_IN(NEWHOST)})`, 30000);
        const pasted = hasEd && await setEditor(page, NEWHOST, text);
        await wait(page, 2500);
        const objs = await page.evaluate(`[...document.querySelectorAll('.textual-tab:has(.textual-tab__create) .textual-tab__status')].map((e) => e.textContent.trim())`);
        note(`A: ${name} pasted`, { hasEd, pasted, objs });
        const can = await poll<boolean>(page, `(() => { const b = [...document.querySelectorAll('.textual-tab__create')].find((x) => x.getBoundingClientRect().width > 0); return !!b && !b.disabled; })()`, 20000);
        const status = await page.evaluate(`[...document.querySelectorAll('.textual-tab:has(.textual-tab__create) .textual-tab__status')].map((e) => e.textContent.trim()).filter(Boolean)`);
        check(`A: ${name} reads with no problem, Create model enabled`, !!can, status);
        if (name === 'goldbach') await crop(page, 'pascal0_app_program.png', `[...document.querySelectorAll('.textual-tab')].find((x) => x.getBoundingClientRect().width > 0)`);
        await page.evaluate(`[...document.querySelectorAll('.textual-tab__create')].find((x) => x.getBoundingClientRect().width > 0)?.click()`);
        const id = await poll<string>(page, String.raw`(() => { const m = ${MODELS(mmId)}; return m[${JSON.stringify(name)}] || null; })()`, 30000);
        check(`A: the model ${name} is created`, !!id, String(id));
        // The creation applies its lines over seconds after the model exists: wait until the lookup stops growing.
        let last = -1, stable = 0;
        const t0 = Date.now();
        while (Date.now() - t0 < 90000 && stable < 6) {
            const n = await page.evaluate(`Object.keys(window.windoww.store.getState().idlookup).length`) as number;
            stable = n === last ? stable + 1 : 0;
            last = n;
            await wait(page, 1000);
        }
        const toast = await page.evaluate(`[...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /line\(s\) of the text did not run/.test(e.textContent)).map((e) => e.textContent.trim()).slice(0, 2)`);
        note(`A: ${name} creation settled`, { ms: Date.now() - t0, lookup: last, toast });
        check(`A: ${name} is created with every line of its text`, (toast as string[]).length === 0, toast);
    }
    const models = await page.evaluate(MODELS(mmId)) as Record<string, string>;
    result.models = models;

    // 6. Goldbach twice: run 1 answers «Initial values» (lowest values, false), run 2 sets Choices to Random; then divzero.
    const runs: Record<string, any> = {};
    for (const [how, tag] of [['fill', 'A goldbach'], ['random', 'A goldbach random']] as const) {
        const g = models.goldbach ? await runModel(page, models.goldbach, tag, how, how === 'random') : null;
        if (!g) continue;
        runs[how] = g;
        const got = Object.fromEntries(Object.keys(EXPECTED).map((v) => [v, valueOf(g.run?.attrs ?? {}, v)]));
        note(`${tag} values`, { got, steps: g.run?.steps, ms: g.ms });
        check(`${tag}: Goldbach ends (Terminated) with the nine values`, g.panel?.status === 'Terminated' && Object.keys(EXPECTED).every((v) => got[v] === EXPECTED[v]), { status: g.panel?.status, got });
        if (how === 'fill') {
            await closeTip(page);
            await shotPanel(page, 'pascal0_app_run_end.png');
            await page.screenshot({ path: `${SHOTS}/pascal0_app_run_end_full.png` });
        }
    }
    result.goldbach = runs;
    if (runs.fill && runs.random) {
        const a = runs.fill.run?.attrs ?? {}, b = runs.random.run?.attrs ?? {};
        const same = Object.keys(EXPECTED).every((v) => valueOf(a, v) === valueOf(b, v));
        check('A: the values at the end do not depend on the initial ones (fill vs Random)', same, { fill: runs.fill.run?.steps, random: runs.random.run?.steps });
    }
    const z = models.divzero ? await runModel(page, models.divzero, 'A divzero', 'random') : null;
    if (z) {
        result.divzero = z;
        check('A: divzero halts on the zero divisor', z.panel?.status === 'Halted' && !!z.run?.halt, { status: z.panel?.status, halt: z.run?.halt, line: z.panel?.halt });
        await closeTip(page);
        await shotPanel(page, 'pascal0_app_halt_zero.png');
        await page.screenshot({ path: `${SHOTS}/pascal0_app_halt_zero_full.png` });
    }

    // 7. File › Download Project.
    await hideToasts(page);
    const dl = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
    const clicked = await page.evaluate(`(() => { const li = [...document.querySelectorAll('li')].find((x) => x.textContent.trim() === 'Download Project'); if (!li) return false; li.click(); return true; })()`);
    const download = await dl;
    if (download) {
        await download.saveAs(FILE);
        path('download', `ui: File › Download Project (suggested ${download.suggestedFilename()})`);
        result.suggested = download.suggestedFilename();
    } else path('download', `failed (entry ${clicked ? 'clicked' : 'not found'})`);
    check('A: Download Project gives Pascal-0.jjodel', !!download && download.suggestedFilename() === 'Pascal-0.jjodel', download?.suggestedFilename());
}

// ── Profile B ──────────────────────────────────────────────────────────────────────────────────
const B = await newContext(browser, 'b');

async function profileB(): Promise<void> {
    const page = B.page;
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store)`, 120000);
    await wait(page, BOOT_MS + 3000);
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('projects') || '[]').length);
    check('B: the second profile starts with no project', before === 0, before);
    await page.locator('.dashboard-cta-right button', { hasText: 'Import' }).first().click();
    await page.locator('input.project-dropping-input').first().setInputFiles(FILE, { timeout: 15000 });
    path('B import', 'ui: dashboard Import, the dialog\'s file input given Pascal-0.jjodel');
    const pid = await poll<string>(page, `(() => { const a = JSON.parse(localStorage.getItem('projects') || '[]'); const p = a.find((x) => /^Pascal-0/.test(x.name)); return p ? p.id + ' ' + p.name : null; })()`, 30000);
    if (!pid) note('B: after the import', await page.evaluate(`({ keys: Object.keys(localStorage), projects: (localStorage.getItem('projects') || '').slice(0, 300), text: document.body.innerText.slice(0, 1200) })`));
    await page.screenshot({ path: `${SHOTS}/b_after_import.png` });
    check('B: the project Pascal-0 is imported', !!pid, String(pid));
    if (!pid) return;
    note('B: the imported project', pid);
    await page.goto(`${URL}/#/project?id=${pid.split(' ')[0]}`, { waitUntil: 'domcontentloaded' });
    await wait(page, 12000);
    await hideToasts(page);
    const mm = await poll<string>(page, String.raw`(() => { const L = window.windoww.store.getState().idlookup; const m = Object.values(L).find((d) => d && d.className === 'DModel' && d.isMetamodel && d.name !== 'M3'); return m ? m.id : null; })()`, 30000);
    const sem = mm ? await page.evaluate(String.raw`(async () => { const t = await import('/src/codegen/textual/ui/openTextualTab.tsx'); return t.storedSemantics(window.windoww.store.getState().idlookup, ${JSON.stringify(mm)}); })()`) : '';
    check('B: the file carries the semantics', sem === SEM, { length: (sem as string).length });
    const models = mm ? await page.evaluate(MODELS(mm)) as Record<string, string> : {};
    check('B: the file carries goldbach and divzero', !!models.goldbach && !!models.divzero, models);
    const g = models.goldbach ? await runModel(page, models.goldbach, 'B goldbach', 'fill') : null;
    if (g) {
        result.reload = g;
        const got = Object.fromEntries(Object.keys(EXPECTED).map((v) => [v, valueOf(g.run?.attrs ?? {}, v)]));
        check('B: Goldbach from the file ends with the nine values', g.panel?.status === 'Terminated' && Object.keys(EXPECTED).every((v) => got[v] === EXPECTED[v]), { status: g.panel?.status, got, steps: g.run?.steps });
        await shotPanel(page, 'pascal0_app_reload_run_end.png');
    }
}

for (const [name, fn, page] of [['A', profileA, A.page], ['B', profileB, B.page]] as const) {
    try {
        await fn();
    } catch (e) {
        check(`profile ${name} ran to its end`, false, String((e as Error).stack ?? e).slice(0, 600));
        await page.screenshot({ path: `${SHOTS}/failure_${name}.png` }).catch(() => {});
    }
}
result.errors = [...A.errors, ...B.errors];
note('errors', { total: result.errors.length, first: result.errors.slice(0, 6) });
result.failures = failures;
writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}  (${OUT})`);
await browser.close();
process.exit(failures === 0 ? 0 : 1);
