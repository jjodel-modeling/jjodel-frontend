/**
 * syncrtl-example probe (P-2026-12-04-1905, lane L1 of the SyncRTL discovery): the gallery example «SyncRTL to
 * SystemVerilog» as a user meets it.
 *
 * Fresh context, Advanced mode (code generation on by default there). Then:
 *   - the Templates page shows the card syncrtl-sv in «Examples» (crop gallery_card.png);
 *   - «Clone», «Clone & open»: the project opens with the metamodel SyncRTL and the models arb3 and
 *     battery-alu, its viewpoint «SyncRTL module» active;
 *   - arb3's editor shows the module frame with its members, the expressions as text (crop canvas_arb3.png);
 *   - the Code pill opens the generator «syncrtl» (its menu item when the metamodel holds several), arb3 chosen; the
 *     Files tablist lists design.sv, design.sva.sv, design.smv, design.rtl; design.sv in `pre[aria-label="Generated
 *     text"]` equals frontend/public/examples/syncrtl/expected/arb3.sv, no generation error (crop design_sv.png, the tab
 *     with its splitter at the editor column's minimum; crop design_sv_right.png, the code view scrolled one view width right);
 *   - no page error and no console error over the whole run.
 *
 * Run:  ~/.local/bin/node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/syncrtl-example.ts \
 *         --port 3105 --id P-2026-12-04-1905
 * Env:  SRX_SHOTS  the folder of the crops (default ~/.jjodel-lanes/P-2026-12-04-1905/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3105/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const SHOTS = process.env.SRX_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-04-1905/shots`;
const ID = 'syncrtl-sv';
const MODEL = 'arb3';
const EXPECTED = readFileSync(new globalThis.URL('../../public/examples/syncrtl/expected/arb3.sv', import.meta.url), 'utf8');
mkdirSync(SHOTS, { recursive: true });

let failures = 0;
const check = (label: string, ok: boolean, detail: unknown) => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
};
const note = (label: string, d: unknown) => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);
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

async function crop(page: Page, file: string, box: { x: number; y: number; w: number; h: number } | null, pad = 8) {
    if (!box) { check(`crop ${file}: its element is on screen`, false, ''); return; }
    const vp = page.viewportSize() ?? { width: 2400, height: 1400 };
    const x = Math.max(0, Math.floor(box.x - pad));
    const y = Math.max(0, Math.floor(box.y - pad));
    const width = Math.min(vp.width - x, Math.ceil(box.w + 2 * pad));
    const height = Math.min(vp.height - y, Math.ceil(box.h + 2 * pad));
    await page.screenshot({ path: `${SHOTS}/${file}`, clip: { x, y, width, height } });
    console.log(`CROP  ${SHOTS}/${file}  ${width}x${height}`);
}

const CLICK = (expr: string) => String.raw`(() => { const el = ${expr}; if (!el) return { found: false }; el.click(); return { found: true }; })()`;
const BOX = (expr: string) => String.raw`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`;
const PANE = (m1Id: string) => `(document.querySelector('[role="tabpanel"][aria-labelledby$="-tab-${m1Id}"]'))`;

/** The Quick Tip and the donation banner, closed by their own buttons, as library-gallery-clone.ts does. */
async function closePopups(page: Page): Promise<void> {
    for (let pass = 0; pass < 2; pass++) {
        await wait(page, 1000);
        await page.evaluate(`document.querySelectorAll('.tips-card__close, .donation-banner__close').forEach((b) => b.click())`);
        await poll(page, `!document.querySelector('.tips-card') && !document.querySelector('.donation-banner')`, 5000);
    }
}

const INFO = String.raw`(async () => {
  try {
    const j = await import('/src/joiner/index.ts');
    const lk = window.windoww.store.getState().idlookup;
    const p = j.L.fromPointer(j.DUser.current).project;
    if (!p) return null;
    return {
      id: p.id, name: p.name,
      active: (lk[(lk[p.id] || {}).activeViewpoint] || {}).name ?? null,
      metamodels: (p.metamodels || []).map((m) => m.name).sort(),
      models: (p.models || []).filter((m) => !m.isMetamodel).map((m) => ({ id: m.id, name: m.name })),
    };
  } catch (e) { return null; }
})()`;

/** The generator pane of the open generator tab, as the user reads it. */
const PANE_STATE = String.raw`(() => {
  const t = [...document.querySelectorAll('.codegen-tpl')].find((x) => x.offsetParent !== null);
  if (!t) return null;
  const sel = t.querySelector('select[aria-label="Generator"]');
  const pane = t.querySelector('.codegen-pane');
  const model = pane && pane.querySelector('select[aria-label="Model"]');
  const pre = pane && pane.querySelector('pre[aria-label="Generated text"]');
  return {
    generator: sel ? (sel.selectedOptions[0] || {}).textContent || sel.value : null,
    generators: sel ? [...sel.options].map((o) => o.textContent) : null,
    model: model ? (model.selectedOptions[0] || {}).textContent || model.value : null,
    files: pane ? [...pane.querySelectorAll('[role="tablist"][aria-label="Files"] [role="tab"]')].map((f) => ({ path: f.textContent, selected: f.getAttribute('aria-selected') === 'true' })) : [],
    errors: pane ? [...pane.querySelectorAll('.codegen-panel__error')].map((e) => e.textContent) : [],
    text: pre ? [...pre.querySelectorAll('.codegen-panel__line')].map((l) => (l.querySelector('.codegen-panel__text') || {}).textContent ?? '').join('\n') : null,
  };
})()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 2400, height: 1400 } });
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await seed(ctx, true);
const page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });

try {
    // The gallery: the card in «Examples».
    await page.goto(`${URL}/#/templates`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    const card = `document.querySelector('[data-gallery-id="${ID}"]')`;
    const ready = await poll(page, `(() => { const c = ${card}; const t = c && c.querySelector('.templates-card__counts'); return !!(t && /metamodel/.test(t.textContent)); })()`, 120000);
    check(`the Templates page shows the card ${ID} with its counts`, !!ready, '');
    const cardInfo = await page.evaluate(String.raw`(() => { const c = ${card}; if (!c) return null; return { tier: (c.closest('.templates-section') || {}).dataset?.galleryTier ?? null, label: (c.querySelector('.templates-card__label') || {}).textContent ?? null, ref: (c.querySelector('.tpl-card__id') || {}).textContent ?? null, counts: (c.querySelector('.templates-card__counts') || {}).textContent ?? null }; })()`) as any;
    note('the card', cardInfo);
    check('the card is in «Examples», «SyncRTL to SystemVerilog», syncrtl-sv@1', !!cardInfo && cardInfo.tier === 'example' && cardInfo.label === 'SyncRTL to SystemVerilog' && cardInfo.ref === `${ID}@1`, cardInfo);
    await closePopups(page);
    await page.evaluate(`(${card}) && (${card}).scrollIntoView({ block: 'center' })`);
    await wait(page, 500);
    await crop(page, 'gallery_card.png', await page.evaluate(BOX(card)) as any);

    // Clone and open.
    await page.locator(`[data-gallery-id="${ID}"] button[aria-label="Clone SyncRTL to SystemVerilog"]`).click();
    await page.locator('#templates-clone-name').waitFor({ timeout: 10000 });
    const before = await page.evaluate(`JSON.parse(localStorage.getItem('projects') || '[]').map((r) => r.id)`) as string[];
    await page.locator('.templates-clone-dialog button[type="submit"]').click();
    await page.waitForURL(/project\?id=/, { timeout: 60000 }).catch(() => undefined);
    await wait(page, 3000);
    const info = await poll<any>(page, `(async () => { if (!location.hash.includes('project?id=')) return null; const i = await ${INFO}; return i && !${JSON.stringify(before)}.includes(i.id) && i.models.length > 0 ? i : null; })()`, 120000);
    note('the clone', info);
    check('«Clone & open» opens a new project: SyncRTL, arb3 and battery-alu, «SyncRTL module» active',
        !!info && JSON.stringify(info.metamodels) === '["SyncRTL"]' && JSON.stringify(info.models.map((m: any) => m.name).sort()) === '["arb3","battery-alu"]' && info.active === 'SyncRTL module',
        info && { metamodels: info.metamodels, models: info.models.map((m: any) => m.name), active: info.active });
    if (!info) note('after the clone', await page.evaluate(String.raw`(async () => ({ hash: location.hash, dialog: !!document.querySelector('.templates-clone-dialog'), tabs: document.querySelectorAll('.dock-tab').length,
      added: JSON.parse(localStorage.getItem('projects') || '[]').map((r) => r.id).filter((id) => !${JSON.stringify(before)}.includes(id)), info: await ${INFO}, errors: ${JSON.stringify(errors.slice(0, 3))} }))()`));
    const m1 = info?.models.find((m: any) => m.name === MODEL)?.id;
    if (!m1) throw new Error(`no model ${MODEL}`);

    // arb3 on the canvas.
    await page.evaluate(String.raw`(async () => { const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(window.LPointerTargetable.fromPointer(${JSON.stringify(m1)})); })()`);
    const pane = PANE(m1);
    const nodes = await poll<number>(page, `(() => { const p = ${pane}; const n = p ? p.querySelectorAll('.react-flow__node').length : 0; return n > 0 ? n : 0; })()`, 60000);
    await wait(page, 2500);
    await closePopups(page);
    const canvas = await page.evaluate(String.raw`(() => {
      const p = ${pane};
      const ns = p ? [...p.querySelectorAll('.react-flow__node')].filter((n) => n.offsetParent !== null) : [];
      const text = (n) => [...n.querySelectorAll('.ir-label')].map((l) => l.textContent.trim()).filter(Boolean);
      return { nodes: ns.length, labels: ns.map((n) => text(n).slice(0, 4).join(' | ')).slice(0, 20) };
    })()`) as any;
    note(`${MODEL} on the canvas`, canvas);
    check(`${MODEL}'s editor draws the module and its members (16 nodes: frame, 12 signals, 3 properties)`, (nodes ?? 0) > 0 && canvas?.nodes === 16, { nodes, drawn: canvas?.nodes });
    check(`${MODEL}'s canvas shows an expression as text: «req_dma & !req_cpu»`, (canvas?.labels ?? []).some((l: string) => l.includes('req_dma & !req_cpu')), canvas?.labels?.slice(0, 6));
    // The module frame: the widest node, the members inside it; the rail and the minimap stay outside the crop.
    const frame = await page.evaluate(String.raw`(() => { const ns = [...${pane}.querySelectorAll('.react-flow__node')].map((n) => n.getBoundingClientRect()); const r = ns.sort((a, b) => b.width * b.height - a.width * a.height)[0]; const rail = document.querySelector('.properties-tree-overlay:not(.properties-tree-overlay--collapsed)'); return r ? { x: r.x, y: r.y, w: r.width, h: r.height, railX: rail ? rail.getBoundingClientRect().x : null } : null; })()`) as any;
    note('the module frame on screen', frame);
    check('the module frame is whole on screen, left of the rail', !!frame && frame.x >= 0 && frame.y >= 0 && frame.y + frame.h <= 1400 && (frame.railX === null || frame.x + frame.w <= frame.railX), frame);
    await crop(page, 'canvas_arb3.png', frame, 12);

    // The Code pill, the generator «syncrtl», design.sv.
    check('the Code pill is on the model\'s editor', !!(await poll(page, `!!(${pane} && ${pane}.querySelector('.codegen-pill button'))`, 30000)), '');
    await page.evaluate(CLICK(`${pane}.querySelector('.codegen-pill button')`));
    const menu = await poll<string[]>(page, `(() => { const m = document.querySelector('.codegen-panel__menu[aria-label="Generators"]'); return m ? [...m.querySelectorAll('.codegen-panel__item-name')].map((n) => n.textContent) : null; })()`, 3000);
    note('the pill menu', menu ?? 'none: one generator, its tab at once');
    if (menu) await page.evaluate(CLICK(`[...document.querySelectorAll('.codegen-panel__menu-item')].find((b) => b.querySelector('.codegen-panel__item-name').textContent === 'syncrtl')`));
    const opened = await poll<any>(page, `(() => { const s = ${PANE_STATE}; return s && s.files.length > 0 && s.text !== null ? s : null; })()`, 90000);
    note('the generator pane', opened && { generator: opened.generator, generators: opened.generators, model: opened.model, files: opened.files, errors: opened.errors.slice(0, 3) });
    check('the generator «syncrtl» opens with arb3 chosen', !!opened && /syncrtl/.test(opened.generator ?? '') && opened.model === MODEL, opened && { generator: opened.generator, model: opened.model });
    check('the Files tablist lists design.sv, design.sva.sv, design.smv, design.rtl',
        !!opened && JSON.stringify(opened.files.map((f: any) => f.path).sort()) === JSON.stringify(['design.rtl', 'design.smv', 'design.sv', 'design.sva.sv']), opened?.files);
    await page.evaluate(CLICK(`[...document.querySelectorAll('[role="tablist"][aria-label="Files"] [role="tab"]')].find((b) => b.offsetParent !== null && b.textContent === 'design.sv')`));
    const sv = await poll<any>(page, `(() => { const s = ${PANE_STATE}; return s && s.files.some((f) => f.path === 'design.sv' && f.selected) ? s : null; })()`, 15000);
    const text = sv?.text ?? null;
    const exact = text === EXPECTED, noFinalNewline = text === EXPECTED.replace(/\n$/, '');
    let firstDiff = -1;
    if (text !== null && !exact && !noFinalNewline) { const a = text.split('\n'), b = EXPECTED.split('\n'); firstDiff = a.findIndex((l: string, i: number) => l !== b[i]); }
    note('design.sv', { chars: text?.length ?? null, expected: EXPECTED.length, exact, noFinalNewline, firstDiff, line: firstDiff >= 0 ? [text!.split('\n')[firstDiff], EXPECTED.split('\n')[firstDiff]] : null });
    check('design.sv equals expected/arb3.sv (the pane\'s lines, the file\'s final newline aside)', exact || noFinalNewline, { exact, noFinalNewline, firstDiff });
    check('design.sv: no generation error', !!sv && sv.errors.length === 0, sv?.errors?.slice(0, 3));
    // The tab beside the canvas has three columns: its splitter dragged to the editor column's minimum, so the
    // preview column shows design.sv's lines whole (codegen-generator-tab.ts does the same for its crops).
    const bar = await page.evaluate(BOX(`[...document.querySelectorAll('.codegen-tpl')].find((x) => x.offsetParent !== null).querySelector('.codegen-tpl__splitter')`)) as any;
    if (bar) {
        await page.mouse.move(bar.x + bar.w / 2, bar.y + bar.h / 2);
        await page.mouse.down();
        await page.mouse.move(bar.x - 600, bar.y + bar.h / 2, { steps: 8 });
        await page.mouse.up();
        await wait(page, 500);
    }
    const tabBox = await page.evaluate(BOX(`[...document.querySelectorAll('.codegen-tpl')].find((x) => x.offsetParent !== null)`)) as any;
    note('the generator tab on screen', tabBox);
    await crop(page, 'design_sv.png', tabBox, 0);
    // The long lines (the trailing comments) end past the pane: the code view scrolled one view width right, a
    // margin of overlap kept (the header comments run longer still).
    const code = `[...document.querySelectorAll('.codegen-tpl')].find((x) => x.offsetParent !== null).querySelector('pre[aria-label="Generated text"]')`;
    await page.evaluate(`(() => { const c = ${code}; c.scrollLeft = c.clientWidth - 80; })()`);
    await wait(page, 300);
    await crop(page, 'design_sv_right.png', await page.evaluate(BOX(code)) as any, 0);

    note('page and console errors', { total: errors.length, sample: errors.slice(0, 5) });
    check('no page error and no console error', errors.length === 0, errors.slice(0, 5));
} finally {
    await ctx.close();
    await browser.close();
}
console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}`);
process.exit(failures === 0 ? 0 : 1);
