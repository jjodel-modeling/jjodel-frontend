/**
 * jjsem-breakpoint-turn probe (P-2026-12-18-1350): `Pascal-0.jjodel` in a fresh profile. Goldbach's canvas, its Text tab
 * beside it, a click in the gutter of the For line (the line breakpoint `at("<For id>")`, stored by statement), then the
 * Simulation pill, Debug, Reset and Play: three consecutive stops, each read in the panel. The first rests on `for #1`
 * (the entry), the next two on `for #1 · after body` (one per turn of the body), each a breakpoint hit.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/jjsem-breakpoint-turn-probe.ts \
 *         --port 3749 --id P-2026-12-18-1350
 * Env:  BT_SHOTS  the folder of the crop and the JSON (default ~/.jjodel-lanes/P-2026-12-18-1350/shots)
 */
import { chromium, type ElementHandle, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, BOOT_MS } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3749/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.BT_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-18-1350/shots`;
const OUT = `${SHOTS}/jjsem-breakpoint-turn-probe.json`;
const FILE = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'Pascal-0.jjodel');
mkdirSync(SHOTS, { recursive: true });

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

/** The open panel picked for the run: its status, its At chips, its whole text. */
const PANEL = String.raw`(() => {
  const p = window.__bt;
  if (!p || !document.contains(p)) return null;
  const t = (sel) => [...p.querySelectorAll(sel)].map((e) => e.textContent.trim().replace(/\s+/g, ' '));
  return { status: t('.sim-panel__status-text')[0] || null, chips: t('.sim-panel__chips'), text: p.innerText.trim().replace(/\s+/g, ' ') };
})()`;

/** The run of `modelId`: steps, pc, and the position after a part when pc is one. */
const RUN = (modelId: string) => String.raw`(async () => {
  const s = await import('/src/components/editor-v2/sim/simRunState.ts');
  const r = s.getSimRun(${JSON.stringify(modelId)});
  if (!r) return null;
  let pc = null;
  const A = r.config && r.config.state && r.config.state.attrs;
  if (A && A.forEach) A.forEach((m) => { if (m && m.get && m.get('pc') !== undefined) pc = m.get('pc'); });
  const o = await import('/src/components/editor-v2/sim/simOlRuns.ts');
  const ol = r.net ? o.olRunOf(r.net) : null;
  const trace = ol ? ol.trace : null;
  const after = trace && trace.connectors && pc !== null ? trace.connectors.get(pc) || null : null;
  const own = trace && pc !== null ? trace.positions.get(pc) || null : null;
  return { steps: (r.trace || []).length, pc, own, after };
})()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true });
await seed(ctx, true);
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await ctx.addInitScript(`(() => { if (!sessionStorage.getItem('bt')) { sessionStorage.setItem('bt', '1'); localStorage.setItem('jjodel.experimental.codegen', 'true'); } })()`);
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
    const beside = await page.evaluate(String.raw`(async () => { const o = await import('/src/codegen/textual/ui/openTextualTab.tsx'); return o.openTextualTabBeside(${JSON.stringify(goldbach)}); })()`);
    path('text', `internal: openTextualTabBeside on goldbach (${String(beside)})`);
    await wait(page, 5000);

    // The gutter of the For line: the slot of the line breakpoint, in the decorations lane at the line's top.
    const slot = await poll<{ x: number; y: number; line: string }>(page, String.raw`(() => {
      for (const ed of document.querySelectorAll('.monaco-editor')) {
        const line = [...ed.querySelectorAll('.view-lines .view-line')].find((l) => /for\s+k\s+:=\s+2\s+to\s+15\s+do/.test(l.textContent || ''));
        if (!line) continue;
        const top = line.style.top;
        const row = [...ed.querySelectorAll('.margin-view-overlays > div')].find((d) => d.style.top === top);
        const bp = row && row.querySelector('.textual-tab__bp');
        if (!bp) return null;
        const r = bp.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, line: line.textContent.trim() };
      }
      return null;
    })()`, 30000);
    check('the For line of the Text tab holds a breakpoint slot in its gutter', !!slot, slot?.line ?? null);
    if (!slot) {
        note('gutter', await page.evaluate(`(() => [...document.querySelectorAll('.monaco-editor')].map((ed) => ({ lines: ed.querySelectorAll('.view-lines .view-line').length, bps: ed.querySelectorAll('.textual-tab__bp').length, first: [...ed.querySelectorAll('.view-lines .view-line')].slice(0, 8).map((l) => l.textContent) })))()`));
        await page.screenshot({ path: `${SHOTS}/jjsem_breakpoint_turn_failure.png` }).catch(() => {});
        return;
    }
    await page.mouse.move(slot.x, slot.y);
    await wait(page, 300);
    await page.mouse.down();
    await page.mouse.up();
    path('breakpoint', 'ui: a click in the gutter of the line `for k := 2 to 15 do`');
    const stored = await poll<{ watches: string; forId: string | null; cls: string | null }>(page, String.raw`(() => {
      const L = window.windoww.store.getState().idlookup;
      const raw = L[${JSON.stringify(goldbach)}] && L[${JSON.stringify(goldbach)}]._state ? L[${JSON.stringify(goldbach)}]._state.runWatches : null;
      if (!raw || !/breakpoint/.test(String(raw))) return null;
      const m = /at\(\\?"([^"\\]+)\\?"\)/.exec(String(raw));
      const forId = m ? m[1] : null;
      const d = forId ? L[forId] : null;
      const c = d && d.instanceof ? L[d.instanceof] : null;
      return { watches: String(raw), forId, cls: c ? c.name : null };
    })()`, 10000);
    note('stored watches', stored);
    check('the gutter stores the breakpoint by statement: at("<id>") of the For object', !!stored && !!stored.forId && (stored as any).cls === 'For', stored);
    await wait(page, 600);
    const textLine = await page.evaluate(`(() => { const b = document.querySelector('.textual-tab__bp--on'); return !!b; })()`);
    check('the gutter shows the breakpoint on', !!textLine, '');

    // The Simulation pill, Debug, Reset, then Play until three stops.
    check('the Simulation pill shows', !!await poll<boolean>(page, `!!document.querySelector('.sim-panel')`, 20000), '');
    await page.evaluate(`[...document.querySelectorAll('.sim-panel--closed .sim-panel__chip')].filter((x) => x.getBoundingClientRect().width > 0).forEach((b) => b.click())`);
    const picked = await poll<boolean>(page, `(() => { const ps = [...document.querySelectorAll('.sim-panel--open')].filter((x) => x.getBoundingClientRect().width > 0 && x.querySelector('.sim-panel__modes')); const p = ps[ps.length - 1]; if (!p) return false; window.__bt = p; return true; })()`, 10000);
    check('the panel opens', !!picked, '');
    if (!picked) return;
    await page.evaluate(`(() => { const b = [...window.__bt.querySelectorAll('.sim-panel__mode')].find((x) => x.textContent.trim() === 'Debug'); if (b) b.click(); })()`);
    path('debug', 'ui: the pill, the Debug tab');
    await wait(page, 800);
    const panel = (await page.evaluateHandle('window.__bt')).asElement() as unknown as ElementHandle<Element>;
    const choices = await panel.$('select[aria-label="Choices"]');
    if (choices) await choices.selectOption('random', { timeout: 5000 }).catch((e: unknown) => note('Choices Random', String(e).slice(0, 200)));
    const limit = await panel.$('input[aria-label="Play step limit"]');
    if (limit) { await limit.fill('500'); await limit.press('Enter').catch(() => {}); }
    note('policy', { choices: choices ? await choices.inputValue().catch(() => '?') : 'no select', limit: limit ? await limit.inputValue().catch(() => '?') : 'no input' });
    const reset = await panel.$('button.sim-panel__btn[title="Reset"]');
    if (reset) await reset.click({ timeout: 5000 });
    path('reset', reset ? 'ui: Reset' : 'no Reset button');
    await poll<boolean>(page, String.raw`(() => { const p = ${PANEL}; return !!p && p.status !== 'Not started'; })()`, 15000);

    const stops: { steps: number; pc: unknown; own: unknown; after: unknown; chips: string[]; hit: string | null }[] = [];
    for (let n = 0; n < 3; n++) {
        const before = (await page.evaluate(RUN(goldbach)) as any)?.steps ?? 0;
        const play = await panel.$('button.sim-panel__btn[title="Play"]');
        if (!play) { check('Debug shows the Play button', false, ''); return; }
        await play.click({ timeout: 5000 });
        path(`play ${n + 1}`, 'ui: Play');
        // Play has stopped when the button reads Play again and the run moved.
        await poll<boolean>(page, String.raw`(async () => { const p = window.__bt; const b = p && p.querySelector('button.sim-panel__btn[title="Play"]'); if (!b) return false; const r = await (${RUN(goldbach)}); return !!r && r.steps > ${before}; })()`, 60000);
        await wait(page, 500);
        const run = await page.evaluate(RUN(goldbach)) as any;
        const shown = await page.evaluate(PANEL) as { chips: string[]; text: string } | null;
        const hit = shown?.text.match(/Breakpoint [^.]{0,60}/)?.[0] ?? null;
        stops.push({ steps: run?.steps, pc: run?.pc, own: run?.own, after: run?.after, chips: shown?.chips ?? [], hit });
        note(`stop ${n + 1}`, stops[n]);
        if (n === 2) {
            await page.locator('.tips-card__off:visible').first().click({ timeout: 3000 }).catch(() => {});
            await panel.screenshot({ path: `${SHOTS}/jjsem_breakpoint_turn.png`, timeout: 30000 })
                .then(() => console.log(`CROP  ${SHOTS}/jjsem_breakpoint_turn.png  panel`))
                .catch((e: unknown) => check('crop jjsem_breakpoint_turn.png', false, String(e).slice(0, 200)));
            await page.screenshot({ path: `${SHOTS}/jjsem_breakpoint_turn_full.png` });
        }
    }
    result.stops = stops;
    const forId = stored?.forId;
    check('stop 1 rests on the For itself, read `for #1` in the panel', stops[0]?.own === forId && stops[0].chips.some((c) => /^for #1$/.test(c)), stops[0]);
    check('stops 2 and 3 rest after the body, read `for #1 · after body` in the panel', [stops[1], stops[2]].every((s) => (s?.after as any)?.id === forId && s.chips.some((c) => /for #1 · after body/.test(c))), [stops[1]?.chips, stops[2]?.chips]);
    check('the three stops are three steps, in order', stops.length === 3 && stops[0].steps < stops[1].steps && stops[1].steps < stops[2].steps, stops.map((s) => s.steps));
    check('each stop is a breakpoint hit in the panel', stops.every((s) => !!s.hit), stops.map((s) => s.hit));
}

try {
    await main();
} catch (e) {
    check('the probe ran to its end', false, String((e as Error).stack ?? e).slice(0, 600));
    await page.screenshot({ path: `${SHOTS}/jjsem_breakpoint_turn_failure.png` }).catch(() => {});
}
result.errors = errors;
note('errors', { total: errors.length, first: errors.slice(0, 6) });
result.failures = failures;
writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}  (${OUT})`);
await browser.close();
process.exit(failures === 0 ? 0 : 1);
