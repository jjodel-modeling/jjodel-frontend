/**
 * jjsem-part-exit probe (P-2026-12-18-0816, R-OPS-75): the regenerated `Pascal-0.jjodel`, whose For leaves its body by
 * guards, in a fresh profile. Goldbach's canvas, the Simulation pill, Debug, Choices Random, then Step until the panel's At
 * chip names the position after a body: `for #1 · after body`, never the compiler's literal nor `after:`. The run state
 * must be at the For's position after its body (trace.connectors). Then Run: Goldbach ends with the nine values.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/jjsem-part-exit-probe.ts \
 *         --port 3748 --id P-2026-12-18-0816
 * Env:  PE_SHOTS  the folder of the crops and the JSON (default ~/.jjodel-lanes/P-2026-12-18-0816/shots)
 */
import { chromium, type ElementHandle, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, BOOT_MS } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3748/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.PE_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-18-0816/shots`;
const OUT = `${SHOTS}/jjsem-part-exit-probe.json`;
const FILE = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'Pascal-0.jjodel');
mkdirSync(SHOTS, { recursive: true });
const EXPECTED: Record<string, number | boolean> = { k: 15, n: 30, p: 8, q: 23, d: 5, r: 3, prime: true, found: true, ok: true };

let failures = 0;
const check = (label: string, ok: boolean, detail: unknown) => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
};
const note = (label: string, d: unknown) => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);
const result: Record<string, unknown> = { url: URL, paths: {} as Record<string, string> };
const path = (step: string, how: string) => { (result.paths as Record<string, string>)[step] = how; console.log(`PATH  ${step}  ${how}`); };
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

/** The open panel picked for the run, its At chip and its whole text. */
const PANEL = String.raw`(() => {
  const p = window.__pe;
  if (!p || !document.contains(p)) return null;
  const t = (sel) => [...p.querySelectorAll(sel)].map((e) => e.textContent.trim().replace(/\s+/g, ' '));
  return { status: t('.sim-panel__status-text')[0] || null, text: p.innerText.trim().replace(/\s+/g, ' ') };
})()`;

/** The run of `modelId`: steps, pc, its position after a part when it is one, and the attributes. */
const RUN = (modelId: string) => String.raw`(async () => {
  const s = await import('/src/components/editor-v2/sim/simRunState.ts');
  const r = s.getSimRun(${JSON.stringify(modelId)});
  if (!r) return null;
  const attrs = {};
  let pc = null;
  const A = r.config && r.config.state && r.config.state.attrs;
  if (A && A.forEach) A.forEach((m, o) => { if (m && m.forEach) m.forEach((v, k) => { if (k === 'pc') pc = v; else attrs[o + '.' + k] = typeof v === 'number' ? v + 0 : v; }); });
  const o = await import('/src/components/editor-v2/sim/simOlRuns.ts');
  const ol = r.net ? o.olRunOf(r.net) : null;
  const trace = ol && ol.trace ? ol.trace : null;
  const after = trace && trace.connectors && pc !== null ? trace.connectors.get(pc) || null : null;
  return { steps: (r.trace || []).length, pc, after, connectors: trace && trace.connectors ? trace.connectors.size : null, attrs };
})()`;

function valueOf(attrs: Record<string, unknown>, v: string): unknown {
    const k = Object.keys(attrs).find((x) => x === `${v}.value` || x.endsWith(`.${v}`) || x.split('.')[0] === v);
    return k === undefined ? undefined : attrs[k];
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true });
await seed(ctx, true);
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await ctx.addInitScript(`(() => { if (!sessionStorage.getItem('pe')) { sessionStorage.setItem('pe', '1'); localStorage.setItem('jjodel.experimental.codegen', 'true'); } })()`);
await ctx.route(/\/src\/utils\/__tests__\/UDComparator\.test\.ts/, (route: any) => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export {};\n' }));
const page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message.slice(0, 300)));
page.on('console', (m: any) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });
const hideToasts = () => page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner { pointer-events: none !important; display: none !important; }' }).catch(() => {});

async function main(): Promise<void> {
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store)`, 120000);
    await wait(page, BOOT_MS + 3000);
    await page.locator('.dashboard-cta-right button', { hasText: 'Import' }).first().click();
    await page.locator('input.project-dropping-input').first().setInputFiles(FILE, { timeout: 15000 });
    path('import', 'ui: dashboard Import, the file input given scripts/probe/fixtures/Pascal-0.jjodel');
    const pid = await poll<string>(page, `(() => { const a = JSON.parse(localStorage.getItem('projects') || '[]'); const p = a.find((x) => /^Pascal-0/.test(x.name)); return p ? p.id : null; })()`, 30000);
    check('the project Pascal-0 is imported', !!pid, String(pid));
    if (!pid) return;
    await page.goto(`${URL}/#/project?id=${pid}`, { waitUntil: 'domcontentloaded' });
    await wait(page, 12000);
    await hideToasts();
    const goldbach = await poll<string>(page, String.raw`(() => { const L = window.windoww.store.getState().idlookup; for (const id in L) { const d = L[id]; if (d && d.className === 'DModel' && !d.isMetamodel && d.name === 'goldbach') return id; } return null; })()`, 30000);
    check('the file carries goldbach', !!goldbach, String(goldbach));
    if (!goldbach) return;

    await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); const D = await import('/src/components/abstract/DockManager.tsx'); await D.default.open2(j.LPointerTargetable.fromPointer(${JSON.stringify(goldbach)})); })()`);
    path('canvas', 'internal: DockManager.open2 on goldbach, as the probe pascal0-app does');
    await wait(page, 4000);
    await hideToasts();
    await page.locator('.tips-card__off:visible').first().click({ timeout: 3000 }).catch(() => {});
    check('the Simulation pill shows', !!await poll<boolean>(page, `!!document.querySelector('.sim-panel')`, 20000), '');
    await page.evaluate(`[...document.querySelectorAll('.sim-panel--closed .sim-panel__chip')].filter((x) => x.getBoundingClientRect().width > 0).forEach((b) => b.click())`);
    const picked = await poll<boolean>(page, `(() => { const ps = [...document.querySelectorAll('.sim-panel--open')].filter((x) => x.getBoundingClientRect().width > 0 && x.querySelector('.sim-panel__modes')); const p = ps[ps.length - 1]; if (!p) return false; window.__pe = p; return true; })()`, 10000);
    check('the panel opens', !!picked, '');
    if (!picked) return;
    await page.evaluate(`(() => { const b = [...window.__pe.querySelectorAll('.sim-panel__mode')].find((x) => x.textContent.trim() === 'Debug'); if (b) b.click(); })()`);
    path('debug', 'ui: the pill, the Debug tab');
    await wait(page, 800);
    const panel = (await page.evaluateHandle('window.__pe')).asElement() as ElementHandle<Element>;
    const choices = await panel.$('select[aria-label="Choices"]');
    if (choices) await choices.selectOption('random', { timeout: 5000 }).catch((e: unknown) => note('Choices Random', String(e).slice(0, 200)));
    note('Choices', choices ? await choices.inputValue().catch(() => '?') : 'no select');

    // Reset starts the run at step 0; Step is off before it.
    const reset = await panel.$('button.sim-panel__btn[title="Reset"]');
    if (reset) await reset.click({ timeout: 5000 });
    path('reset', reset ? 'ui: Reset' : 'no Reset button');
    await poll<boolean>(page, String.raw`(() => { const p = ${PANEL}; return !!p && p.status !== 'Not started'; })()`, 15000);
    note('after Reset', await page.evaluate(PANEL));

    // Step until the At chip names the position after a body.
    const STEP = `button.sim-panel__btn[title^="Step"]:not([title^="Step back"])`;
    let at: any = null;
    let clicks = 0;
    for (; clicks < 400; clicks++) {
        const b = await panel.$(STEP);
        if (!b) { check('Debug shows the Step button', false, ''); return; }
        await b.click({ timeout: 5000 });
        await wait(page, 120);
        const p = await page.evaluate(PANEL) as { text: string } | null;
        if (p && /after body/.test(p.text)) { at = p; break; }
    }
    path('step', `ui: Step clicked ${clicks + 1} times`);
    await wait(page, 600);
    const run = await page.evaluate(RUN(goldbach)) as any;
    const shown = await page.evaluate(PANEL) as { text: string } | null;
    note('rest after the body', { clicks: clicks + 1, run: run && { steps: run.steps, pc: run.pc, after: run.after, connectors: run.connectors }, panel: shown?.text.slice(0, 600) });
    result.after = { clicks: clicks + 1, run, panel: shown };
    check('the panel names the position after the body: `for #1 · after body`', !!at && /for #1 · after body/.test(shown?.text ?? ''), shown?.text.match(/.{0,40}after body.{0,20}/)?.[0] ?? null);
    check('the panel shows neither `after:` nor the literal of the position', !!shown && !/after:/.test(shown.text) && !(run?.pc && shown.text.includes(String(run.pc))), run?.pc);
    if (run && run.connectors !== null) check('the run rests at the For\'s position after its body', run.after?.slot === 'body', run.after);
    else note('run state', 'the run does not expose its trace to the probe: the panel text is the evidence');
    await page.locator('.tips-card__off:visible').first().click({ timeout: 3000 }).catch(() => {});
    await panel.screenshot({ path: `${SHOTS}/jjsem_part_exit_panel.png`, timeout: 30000 })
        .then(() => console.log(`CROP  ${SHOTS}/jjsem_part_exit_panel.png  panel`))
        .catch((e: unknown) => check('crop jjsem_part_exit_panel.png', false, String(e).slice(0, 200)));
    await page.screenshot({ path: `${SHOTS}/jjsem_part_exit_full.png` });

    // Run to the end: the nine values.
    await page.evaluate(`(() => { const b = [...window.__pe.querySelectorAll('.sim-panel__mode')].find((x) => x.textContent.trim() === 'Run'); if (b) b.click(); })()`);
    await wait(page, 800);
    const runBtn = await panel.$('.sim-panel__btn--run');
    if (runBtn) await runBtn.click({ timeout: 5000 });
    path('run', 'ui: the Run tab, Run');
    const end = await poll<any>(page, String.raw`(() => { const p = ${PANEL}; return p && /Terminated|Halted/.test(p.status || '') ? p : null; })()`, 180000);
    await wait(page, 800);
    const fin = await page.evaluate(RUN(goldbach)) as any;
    const got = Object.fromEntries(Object.keys(EXPECTED).map((v) => [v, valueOf(fin?.attrs ?? {}, v)]));
    result.end = { status: end?.status ?? null, steps: fin?.steps, got };
    check('Goldbach ends (Terminated) at step 710 with the nine values', end?.status === 'Terminated' && fin?.steps === 710 && Object.keys(EXPECTED).every((v) => got[v] === EXPECTED[v]), { status: end?.status, steps: fin?.steps, got });
}

try {
    await main();
} catch (e) {
    check('the probe ran to its end', false, String((e as Error).stack ?? e).slice(0, 600));
    await page.screenshot({ path: `${SHOTS}/jjsem_part_exit_failure.png` }).catch(() => {});
}
result.errors = errors;
note('errors', { total: errors.length, first: errors.slice(0, 6) });
result.failures = failures;
writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}  (${OUT})`);
await browser.close();
process.exit(failures === 0 ? 0 : 1);
