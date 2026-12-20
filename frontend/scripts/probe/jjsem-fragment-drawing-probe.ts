/**
 * jjsem-fragment-drawing probe (P-2026-12-18-1555): the new drawing of the Fragments view in the real app.
 *
 * One fresh context, Advanced mode, the experimental codegen setting on. For Pascal-0, then tiny4:
 *   dashboard «New Project», «Create Your First Metamodel», Tools › «Import from EBNF…», the Simulation profile, the
 *   language chip › Semantics, the text pasted, Save, the Fragments view (the setup of jjsem-optional-slot-probe).
 * Pascal-0 (acceptance 4, by clicks): the white node of While, Edit test; the connector of For, Wire final, then Guard on
 * the new arc; the guard `f.var.[value] < f.[limit]` edited; Fallback of If; Undo after each: the text equals the
 * fixture again, and the drawing says what the text says every time. Crops: the whole view, If, For with the connector
 * selected and the bar open. tiny4: the fragments view, then the rules form (tiny4.opsem) as derived cards.
 * P-2026-12-20-0055: every opening of the Fragments view timed in the page (click to the first card, the long tasks from
 * the click), the opening again after Text, a store change not of the language, the getComputedTextLength calls; the
 * budgets are for an idle machine.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/jjsem-fragment-drawing-probe.ts \
 *         --port 3745 --id P-2026-12-18-1555
 * Env:  OS_SHOTS  the folder of the crops and the JSON (default ~/.jjodel-lanes/P-2026-12-18-1555/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, BOOT_MS } from '../smoke/states.ts';
import { JjodelEvents } from '../../src/events/registry';

const URL = (process.env.PROBE_URL || 'http://localhost:3742/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.OS_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-18-1555/shots`;
const OUT = `${SHOTS}/jjsem-fragment-drawing-probe.json`;
mkdirSync(SHOTS, { recursive: true });

const FIX = join(dirname(fileURLToPath(import.meta.url)), '../../src/model/opsem/__tests__/fixtures');
const read = (d: string, n: string) => readFileSync(join(FIX, d, n), 'utf8');
const EBNF = read('pascal0', 'pascal0.ebnf');
const SEM = read('pascal0', 'pascal0.frag.opsem');
const EBNF4 = read('tiny4', 'tiny4.ebnf');
const SEM4 = read('tiny4', 'tiny4.frag.opsem');
const RULES4 = read('tiny4', 'tiny4.opsem');
/** P-2026-12-20-1058: the Pascal-0 semantics with the For written until 2026-12-18, as saved projects still hold it. */
const OLD_SEM = execFileSync('git', ['show', '6ad2dc0f4:frontend/src/model/opsem/__tests__/fixtures/pascal0/pascal0.frag.opsem'],
    { cwd: FIX, encoding: 'utf8' });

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

/** The Monaco editor inside the element `hostExpr` selects; `hidden` takes a host not displayed (the Semantics editor is
 *  `display: none` while the Fragments view takes its column, and stays mounted). */
const EDITOR_IN = (hostExpr: string, hidden = false) => String.raw`(() => {
  const hosts = [...document.querySelectorAll(${JSON.stringify(hostExpr)})].filter((h) => ${hidden} || h.getBoundingClientRect().width > 0);
  const eds = (window.monaco && window.monaco.editor.getEditors()) || [];
  for (const host of hosts.reverse()) { const e = eds.find((x) => host.contains(x.getDomNode())); if (e) return e; }
  return null;
})()`;
const SEM_EDITOR = '.textual-tab__semantics-editor';

async function setEditor(page: Page, hostExpr: string, text: string, hidden = false): Promise<boolean> {
    return page.evaluate(String.raw`(() => {
      const ed = ${EDITOR_IN(hostExpr, hidden)};
      if (!ed) return false;
      const m = ed.getModel();
      ed.focus();
      ed.executeEdits('paste', [{ range: m.getFullModelRange(), text: ${JSON.stringify(text)} }]);
      return true;
    })()`) as Promise<boolean>;
}
const SEM_ED = EDITOR_IN(SEM_EDITOR, true);
const editorText = (page: Page) => page.evaluate(String.raw`(() => { const e = ${SEM_ED}; return e ? e.getModel().getValue() : null; })()`) as Promise<string | null>;
/** The markers of the Semantics editor: message, line, column of each. */
const MARKERS = String.raw`(() => { const e = ${SEM_ED}; if (!e) return null; return window.monaco.editor.getModelMarkers({ resource: e.getModel().uri }).map((m) => ({ message: m.message, line: m.startLineNumber, col: m.startColumn, endCol: m.endColumn, severity: m.severity })); })()`;

const hideToasts = (page: Page) => page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner, .tips-card { pointer-events: none !important; display: none !important; }' }).catch(() => {});
const browser = await chromium.launch();
/**
 * P-2026-12-20-0055: the long tasks of the page (start, duration) and the calls of getComputedTextLength by the class of
 * the measured tspan and its text, so a check can say what an opening of the Fragments view costs in the browser.
 */
const TIMING_INIT = String.raw`(() => {
  const w = window; w.__long = []; w.__gctl = new Map();
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => w.__long.push({ t: e.startTime, d: e.duration }))).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  const P = w.SVGTextContentElement && w.SVGTextContentElement.prototype;
  if (P && P.getComputedTextLength) {
    const orig = P.getComputedTextLength;
    P.getComputedTextLength = function () { const s = this.firstElementChild; const k = ((s && s.getAttribute('class')) || '') + '|' + this.textContent; w.__gctl.set(k, (w.__gctl.get(k) || 0) + 1); return orig.call(this); };
  }
})()`;
// Each language gets its own browser context: a second project in the same page lands on the first one.
const errors: string[] = [];
async function freshPage(): Promise<Page> {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 2400 } });
    await seed(ctx, true);
    await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
    await ctx.addInitScript(`(() => { if (!sessionStorage.getItem('os.a')) { sessionStorage.setItem('os.a', '1'); localStorage.setItem('jjodel.experimental.codegen', 'true'); } })()`);
    // P-2026-12-20-0055: the long tasks with their start, and every getComputedTextLength by font class and text.
    await ctx.addInitScript(TIMING_INIT);
    await ctx.route(/\/src\/utils\/__tests__\/UDComparator\.test\.ts/, (route: any) => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export {};\n' }));
    const p = await ctx.newPage();
    p.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message.slice(0, 300)));
    p.on('console', (m: any) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });
    return p;
}
let page = await freshPage();

const cardSel = (cls: string, derived = false) => `article.opsem-frag[aria-label="${derived ? 'Derived fragment' : 'Fragment'} of ${cls}"]`;
const CARD = (cls: string) => `document.querySelector('${cardSel(cls)}')`;
/** What a card draws: its nodes (key and text), its arcs and their labels, the selected parts. */
const DRAWN = (cls: string) => String.raw`(() => { const c = ${CARD(cls)}; if (!c) return null; return {
  nodes: [...c.querySelectorAll('g[data-node]')].map((g) => g.getAttribute('data-node') + '=' + [...g.querySelectorAll('text')].map((t) => t.textContent).join('|')),
  arcs: [...c.querySelectorAll('g.opsem-graph__edge[data-edge]')].length,
  labels: [...c.querySelectorAll('g.opsem-graph__tag')].map((g) => [...g.querySelectorAll('text')].map((t) => t.textContent).join(' ')),
  selected: [...c.querySelectorAll('.opsem-frag__selected, .opsem-graph__edge--selected')].map((g) => g.getAttribute('data-node') || g.getAttribute('data-edge')),
}; })()`;
const BAR = `document.querySelector('.opsem-frags__bar')`;
const VIEW = `document.querySelector('.opsem-frags')`;
/** P-2026-12-18-2335: the view cut at the bottom of its lowest card (at most its own bottom), so a crop has no empty lower half. */
const VIEW_CARDS = String.raw`(() => { const v = ${VIEW}; if (!v) return null; const r = v.getBoundingClientRect(); const bottom = Math.min(r.bottom, Math.max(r.top + 1, ...[...v.querySelectorAll('article.opsem-frag')].map((c) => c.getBoundingClientRect().bottom))); return { getBoundingClientRect: () => ({ x: r.x, y: r.y, width: r.width, height: bottom - r.y }) }; })()`;
const sameAs = (t: string) => `(async () => (${JSON.stringify(t)}) === (${SEM_ED})?.getModel().getValue())()`;

const MODE_BTN = (n: string) => `[...document.querySelectorAll('.textual-tab__semantics .textual-tab__mode')].find((x) => x.textContent.trim() === '${n}' && x.getBoundingClientRect().width > 0)`;
/** The getComputedTextLength calls so far: in all, the distinct font class and text pairs, the most calls of one. */
const GCTL = `(() => { const v = [...window.__gctl.values()]; return { calls: v.reduce((a, b) => a + b, 0), distinct: v.length, maxPer: Math.max(0, ...v) }; })()`;
type Opening = { ms: number; cards: number; longSum: number; longMax: number; calls: number };
/** The long tasks that end after `t0`, waited for `ms` first: their sum and the longest. */
async function longSince(t0: number, ms: number): Promise<{ longSum: number; longMax: number }> {
    await wait(page, ms);
    const d = await page.evaluate(`window.__long.filter((e) => e.t + e.d >= ${t0}).map((e) => Math.round(e.d))`) as number[];
    return { longSum: d.reduce((a, b) => a + b, 0), longMax: Math.max(0, ...d) };
}
/**
 * P-2026-12-20-0055: a click on the Fragments mode, timed to the first painted card; then the long tasks from the click
 * on, a later layout (the fonts) included, and the getComputedTextLength calls it made.
 */
async function timedOpen(label: string): Promise<Opening | null> {
    const before = await page.evaluate(GCTL) as { calls: number };
    const t = await page.evaluate(String.raw`new Promise((done) => { const b = ${MODE_BTN('Fragments')}; if (!b) { done(null); return; } const t0 = performance.now(); b.click();
      const tick = () => { const n = document.querySelectorAll('article.opsem-frag').length; if (n > 0) requestAnimationFrame(() => done({ t0, ms: Math.round(performance.now() - t0), cards: n })); else if (performance.now() - t0 > 180000) done({ t0, ms: -1, cards: 0 }); else setTimeout(tick, 5); }; tick(); })`) as { t0: number; ms: number; cards: number } | null;
    if (!t) return null;
    const long = await longSince(t.t0, 2500);
    const after = await page.evaluate(GCTL) as { calls: number };
    const o = { ms: t.ms, cards: t.cards, ...long, calls: after.calls - before.calls };
    note(`opening ${label}`, o);
    (result.openings ??= {})[label] = o;
    return o;
}
let firstOpening: Opening | null = null;

async function setup(name: string, ebnf: string, sem: string): Promise<boolean> {
    // 1. New project, metamodel.
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store)`, 120000);
    await wait(page, BOOT_MS + 3000);
    await page.locator('button', { hasText: /New Project/i }).first().click();
    await wait(page, 1200);
    await page.locator('input[type="text"]').first().fill(name);
    await page.locator('button', { hasText: /^\s*\+?\s*Create/ }).last().click();
    await wait(page, 5000);
    const pid = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('projects') || '[]'); return a.length ? a[a.length - 1].id : null; });
    check('the project is created', !!pid, String(pid));
    path('new project', 'ui: dashboard New Project, name, Create');
    await page.goto(`${URL}/#/project?id=${pid}`, { waitUntil: 'domcontentloaded' });
    await wait(page, 9000);
    await hideToasts(page);
    await page.locator('button', { hasText: 'Create Your First Metamodel' }).first().click();
    const mmId = await poll<string>(page, String.raw`(() => { const L = window.windoww.store.getState().idlookup; const m = Object.values(L).find((d) => d && d.className === 'DModel' && d.isMetamodel); return m ? m.id : null; })()`, 30000);
    check('the metamodel is created', !!mmId, String(mmId));
    path('metamodel', 'ui: Create Your First Metamodel');
    if (!mmId) return false;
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
    check('the EBNF import dialog opens', !!dialog, '');
    await page.mouse.move(5, 500);
    await setEditor(page, '.ebnf-import__editor', ebnf);
    const ready = await poll<boolean>(page, String.raw`(() => { const d = ${DIALOG}; if (!d) return null; const b = [...d.querySelectorAll('.confirm-dialog-actions button')].find((x) => /Import/.test(x.textContent)); return !!b && !b.disabled; })()`, 20000);
    check('Import is enabled on the pasted grammar', !!ready, '');
    await wait(page, 600);
    await page.evaluate(String.raw`[...(${DIALOG}).querySelectorAll('.confirm-dialog-actions button')].find((b) => /Import/.test(b.textContent)).click()`);
    const imported = await poll<any>(page, String.raw`(() => { const d = ${DIALOG}; if (!d) return null; const run = (d.querySelector('.ebnf-import__run') || {}).textContent; return run ? { run, verdict: (d.querySelector('.ebnf-import__verdict') || {}).textContent || null } : null; })()`, 180000);
    note('import', imported);
    check('every line of the import applied', !!imported && /, 0 failed/.test(imported.run ?? ''), imported);
    await page.evaluate(String.raw`[...(${DIALOG}).querySelectorAll('.confirm-dialog-actions button')].find((b) => /Close|Cancel/.test(b.textContent))?.click()`);
    await wait(page, 1500);

    // 3. The Simulation profile.
    await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); j.LPointerTargetable.fromPointer(${JSON.stringify(mmId)}).state = { simEnabled: true, simProfile: 'operationalSemantics' }; })()`);
    path('simulation profile', "internal: metamodel state = { simEnabled: true, simProfile: 'operationalSemantics' } (what the Properties «Simulation» toggle writes)");
    await wait(page, 800);

    // 4. Semantics, Save, Fragments.
    await hideToasts(page);
    let semOpen = false;
    const chipLoc = page.locator('.language-chip:visible').first();
    const chip = await chipLoc.count().then((n) => n > 0).catch(() => false);
    if (chip) {
        await chipLoc.click().catch((e) => note('chip click', String(e).slice(0, 200)));
        const rowLoc = page.locator('.language-chip-menu__row', { has: page.locator('.language-chip-menu__name', { hasText: /^Semantics$/ }) }).first();
        const row = await rowLoc.click({ timeout: 5000 }).then(() => true).catch(() => false);
        semOpen = row && !!(await poll<boolean>(page, `!!(${EDITOR_IN(SEM_EDITOR)})`, 30000));
        if (semOpen) path('semantics', 'ui: language chip › Semantics, text pasted, Save');
    }
    if (!semOpen) {
        await page.evaluate(`window.dispatchEvent(new CustomEvent(${JSON.stringify(JjodelEvents.LANGUAGE_NAVIGATE)}, { detail: { metamodelId: ${JSON.stringify(mmId)}, entry: 'semantics' } }))`);
        semOpen = !!(await poll<boolean>(page, `!!(${EDITOR_IN(SEM_EDITOR)})`, 30000));
        path('semantics', `internal: LANGUAGE_NAVIGATE semantics (chip ${chip ? 'found, row not' : 'not found'}), text pasted, Save`);
    }
    check('the Semantics editor opens', semOpen, '');
    if (!semOpen) return false;
    await wait(page, 1500);
    await setEditor(page, SEM_EDITOR, sem);
    const saved = await poll<boolean>(page, `(() => { const b = [...document.querySelectorAll('.textual-tab__semantics .textual-tab__draft-button--primary')].find((x) => x.getBoundingClientRect().width > 0 && !x.disabled); if (!b) return false; b.click(); return true; })()`, 15000);
    note('Save clicked', saved);
    await wait(page, 1500);
    firstOpening = await timedOpen(`${name} first`);
    const frag = !!firstOpening;
    check('the Fragments view toggle is there', frag, '');
    if (!frag) return false;
    return true;
}

async function op(o: string): Promise<boolean> {
    const b = page.locator(`.opsem-frags__bar [data-op="${o}"]:not([disabled])`);
    return b.click({ timeout: 5000 }).then(() => true).catch(() => false);
}
async function boxType(label: string, text: string): Promise<boolean> {
    const box = page.locator(`input.opsem-frags__box-input[aria-label="${label}"]`);
    if (!(await box.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false))) return false;
    await box.fill(text);
    await box.press('Enter');
    return true;
}
async function undoTo(text: string, label: string, times = 1): Promise<void> {
    for (let i = 0; i < times; i++) {
        await page.locator('.opsem-frags__bar button[title^="Undo the last edit"]').click({ timeout: 5000 }).catch(() => {});
        await wait(page, 600);
    }
    check(`${label}: Undo gives the fixture back`, !!(await poll<boolean>(page, sameAs(text), 10000)), '');
}
async function clickIn(cls: string, sel: string): Promise<boolean> {
    return page.locator(`${cardSel(cls)} ${sel}`).first().dispatchEvent('click').then(() => true).catch(() => false);
}
async function clear(): Promise<void> {
    await page.keyboard.press('Escape').catch(() => {});
    await page.locator('.opsem-frags').first().dispatchEvent('click').catch(() => {});
    await wait(page, 300);
}

async function pascal(): Promise<void> {
    if (!(await setup('Pascal-0', EBNF, SEM))) return;
    // P-2026-12-20-0055 (acceptance 1, idle machine): the first opening, the opening again after Text, a store change.
    const first = firstOpening;
    // Click to cards is noted, not checked: on the first opening it includes the dev server's fetch of the lazy view module.
    check('Pascal-0 first opening: no long task above 400 ms, long tasks under 600 ms in all', !!first && first.ms >= 0 && first.longMax <= 400 && first.longSum < 600, first);
    await page.evaluate(`${MODE_BTN('Text')}.click()`);
    await wait(page, 1500);
    const again = await timedOpen('Pascal-0 again');
    check('Pascal-0 opened again: under 150 ms, no getComputedTextLength', !!again && again.ms >= 0 && again.ms < 150 && again.longSum < 150 && again.calls === 0, again);
    const t0 = await page.evaluate('performance.now()') as number;
    const g0 = await page.evaluate(GCTL) as { calls: number };
    await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); const L = window.windoww.store.getState().idlookup; const m = Object.values(L).find((d) => d && d.className === 'DModel' && d.isMetamodel); j.LPointerTargetable.fromPointer(m.id).state = { simEnabled: true, simProfile: 'operationalSemantics', probeTick: 1 }; })()`);
    const store = { ...(await longSince(t0, 2500)), calls: (await page.evaluate(GCTL) as { calls: number }).calls - g0.calls, cards: await page.evaluate(`document.querySelectorAll('article.opsem-frag').length`) };
    note('store change not of the language', store);
    check('a store change not of the language lays no card out again', store.longSum < 150 && store.calls === 0 && store.cards === (again?.cards ?? -1), store);
    const ok = await poll<boolean>(page, `!!document.querySelector('${cardSel('For')} g[data-node="conn:body"]')`, 30000);
    check('the For card draws the connector of f.body', !!ok, '');
    const cards = await page.evaluate(`[...document.querySelectorAll('article.opsem-frag')].map((c) => c.getAttribute('aria-label'))`) as string[];
    note('cards', cards);
    const drawn: Record<string, unknown> = {};
    for (const c of ['Program', 'Compound', 'Assign', 'If', 'While', 'Repeat', 'For']) drawn[c] = await page.evaluate(DRAWN(c));
    note('drawn', drawn);
    result.pascal0 = drawn;
    check('While: the white node says eval(w.cond)', JSON.stringify(drawn.While).includes('self=eval(w.cond)'), drawn.While);
    check('Assign: the white node says its effects', JSON.stringify(drawn.Assign).includes('self=a.target.[value] := eval(a.value)'), drawn.Assign);
    check('Compound: no white node', !JSON.stringify(drawn.Compound).includes('"self='), drawn.Compound);
    check('no pill, no first/element/following/last place on Pascal-0', !/test:\d|place:/.test(JSON.stringify(drawn)), '');
    await page.evaluate(`window.scrollTo(0, 0)`);
    await crop(page, 'jjsem_fragment_drawing_pascal0.png', VIEW_CARDS);
    await page.evaluate(`${CARD('If')}?.scrollIntoView({ block: 'center' })`);
    await wait(page, 400);
    await crop(page, 'jjsem_fragment_drawing_if.png', CARD('If'));

    // P-2026-12-19-0705 (R-OPS-53 amended): every arc of every card, line and head, takes one stroke; a selected attr arc
    // takes the accent stroke and width of a selected plain arc; the Model view's attr links keep their stroke and dash,
    // measured on a node with the DOM of that view (the Model view needs a program of the language open).
    const STROKES = String.raw`(() => { const m = new Map(); for (const p of document.querySelectorAll('article.opsem-frag g.opsem-graph__edge path.opsem-graph__line')) { const g = p.closest('g.opsem-graph__edge'); const kind = ([...g.classList].find((c) => /--(attr|rule|start)$/.test(c)) || '?--?').split('--')[1]; const s = getComputedStyle(p).stroke; m.set(s, [...(m.get(s) || []), kind]); } return [...m].map(([stroke, ks]) => ({ stroke, n: ks.length, kinds: [...new Set(ks)].sort() })); })()`;
    const strokes = await page.evaluate(STROKES) as { stroke: string; n: number; kinds: string[] }[];
    const SEL = (kind: string) => String.raw`(() => { const p = document.querySelector('article.opsem-frag g.opsem-graph__edge--${kind}.opsem-graph__edge--selected path.opsem-graph__line:not(.opsem-graph__head)'); if (!p) return null; const s = getComputedStyle(p); return { stroke: s.stroke, width: s.strokeWidth }; })()`;
    const selectedOf = async (kind: string): Promise<{ stroke: string; width: string } | null> => {
        const arcs = page.locator(`article.opsem-frag g.opsem-graph__edge--${kind}.opsem-frag__selectable`);
        const n = Math.min(await arcs.count(), 6);
        for (let i = 0; i < n; i++) {
            await arcs.nth(i).dispatchEvent('click').catch(() => {});
            const s = await poll<{ stroke: string; width: string }>(page, SEL(kind), 2000);
            await clear();
            if (s) return s;
        }
        return null;
    };
    const selAttr = await selectedOf('attr');
    const selRule = await selectedOf('rule');
    const MODEL_ATTR = String.raw`(() => { const d = document.createElement('div'); d.className = 'opsem-graph'; d.innerHTML = '<svg class="opsem-graph__svg"><g class="opsem-graph__edge opsem-graph__edge--attr"><path class="opsem-graph__line" d="M0 0 L10 10"/><path class="opsem-graph__line" style="stroke: var(--color-border-hover)" d="M0 0 L10 10"/></g></svg>'; document.body.appendChild(d); const [a, ref] = d.querySelectorAll('path'); const r = { stroke: getComputedStyle(a).stroke, dash: getComputedStyle(a).strokeDasharray, borderHover: getComputedStyle(ref).stroke }; d.remove(); return r; })()`;
    const modelAttr = await page.evaluate(MODEL_ATTR) as { stroke: string; dash: string; borderHover: string };
    note('arc strokes', { cards: strokes, selAttr, selRule, modelAttr });
    check('every arc of every card has one stroke; a selected attr arc is drawn as a selected plain arc; the Model view keeps its attr links',
        strokes.length === 1 && !!selAttr && !!selRule && selAttr.stroke === selRule.stroke && selAttr.width === selRule.width
        && modelAttr.stroke === modelAttr.borderHover && modelAttr.dash === '5px, 4px',
        { cards: strokes, selAttr, selRule, modelAttr });

    // a. the white node of While: Edit test.
    path('edit test', 'ui: click on the white node of While, the bar button Edit test, `true`, Enter');
    await clickIn('While', 'g[data-node="self"]');
    check('a click on the white node of While selects it', !!(await poll<boolean>(page, `!!document.querySelector('${cardSel('While')} g[data-node="self"].opsem-frag__selected')`, 5000)), '');
    check('Edit test opens its box', await op('edit-test') && await boxType('Test expression', 'true'), '');
    const testText = SEM.replace('w -> test eval(w.cond) {', 'w -> test true {');
    check('the text says w -> test true', !!(await poll<boolean>(page, sameAs(testText), 10000)), '');
    const whileAfter = await poll<any>(page, String.raw`(() => { const d = ${DRAWN('While')}; return d && d.nodes.includes('self=true') ? d : null; })()`, 10000);
    check('the drawing agrees: the white node says true, still selected', !!whileAfter && whileAfter.selected.includes('self'), whileAfter);
    await undoTo(SEM, 'edit test');
    check('the drawing agrees after Undo', !!(await poll<boolean>(page, `(${DRAWN('While')})?.nodes.includes('self=eval(w.cond)')`, 10000)), '');
    await clear();

    // b. the connector of For: Wire final to done, the guard asked for at once (the arcs out of a connector carry one each).
    path('add a guarded arc', 'ui: click on the connector of For, Wire final, the bar target done, `f.[limit] > 0` in the guard box, Enter');
    await page.evaluate(`${CARD('For')}?.scrollIntoView({ block: 'center' })`);
    await clickIn('For', 'g[data-node="conn:body"]');
    check('a click on the connector selects it', !!(await poll<boolean>(page, `!!document.querySelector('${cardSel('For')} g[data-node="conn:body"].opsem-frag__selected')`, 5000)), '');
    const barOps = await page.evaluate(`[...document.querySelectorAll('.opsem-frags__bar [data-op]')].map((b) => b.getAttribute('data-op'))`);
    check('the bar offers Wire final and Add else on the connector', JSON.stringify(barOps) === JSON.stringify(['wire', 'wire-else']), barOps);
    await wait(page, 300);
    const wired = await op('wire') && await page.locator('.opsem-frags__bar-target[title="Pick done as the target"]').click({ timeout: 5000 }).then(() => true).catch(() => false);
    check('Wire final picks done, then opens the guard box', wired && !!(await page.locator('input.opsem-frags__box-input[aria-label="Guard of the new arc"]').waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)), '');
    await crop(page, 'jjsem_fragment_drawing_for_connector.png', String.raw`(() => { const a = ${BAR}, b = ${CARD('For')}; if (!a || !b) return null; const r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect(); return { getBoundingClientRect: () => ({ x: Math.min(r1.x, r2.x), y: Math.min(r1.y, r2.y), width: Math.max(r1.right, r2.right) - Math.min(r1.x, r2.x), height: Math.max(r1.bottom, r2.bottom) - Math.min(r1.y, r2.y) }) }; })()`);
    const guarded = await boxType('Guard of the new arc', 'f.[limit] > 0');
    // The text after: the fixture with one line more, wherever the patch puts it; the detail names the lines that differ.
    const linesDiff = (line: string) => String.raw`(() => { const t = (${SEM_ED})?.getModel().getValue() ?? ''; const have = t.split('\n').map((l) => l.trim()).filter(Boolean); const want = ${JSON.stringify([...SEM.split('\n'), line].map((l) => l.trim()).filter(Boolean))}; const count = (a) => a.reduce((m, l) => m.set(l, (m.get(l) || 0) + 1), new Map()); const h = count(have), w = count(want); return { missing: [...w].filter(([l, n]) => (h.get(l) || 0) < n).map(([l]) => l), extra: [...h].filter(([l, n]) => (w.get(l) || 0) < n).map(([l]) => l) }; })()`;
    const newLine = 'final(f.body) -> done [f.[limit] > 0]';
    const sameLines = await poll<any>(page, `(() => { const d = ${linesDiff(newLine)}; return d.missing.length === 0 && d.extra.length === 0 ? d : null; })()`, 10000);
    check('the guarded arc is written: final(f.body) -> done [f.[limit] > 0], nothing else changes', guarded && !!sameLines, sameLines ?? await page.evaluate(linesDiff(newLine)));
    const forAfter = await poll<any>(page, String.raw`(() => { const d = ${DRAWN('For')}; return d && d.labels.some((l) => l.includes('[f.[limit] > 0]')) ? d : null; })()`, 10000);
    check('the drawing agrees: a third arc out of the connector, labelled [f.[limit] > 0]', !!forAfter, forAfter ?? await page.evaluate(DRAWN('For')));
    const afterOps = await page.evaluate(`[...document.querySelectorAll('.opsem-frags__bar [data-op]')].map((b) => b.getAttribute('data-op') + (b.disabled ? '(off)' : ''))`) as string[];
    check('the new arc stays selected and takes a guard', !!forAfter && forAfter.selected.length === 1 && afterOps.includes('guard'), { selected: forAfter?.selected, ops: afterOps });
    await undoTo(SEM, 'add a guarded arc', guarded ? 1 : 0);
    await clear();

    // c. the guard f.var.[value] < f.[limit] edited.
    path('edit a guard', 'ui: click on the label [f.var.[value] < f.[limit]], Guard, `f.var.[value] <= f.[limit]`, Enter');
    await page.locator(`${cardSel('For')} g.opsem-graph__tag`, { hasText: 'f.var.[value] < f.[limit]' }).first().dispatchEvent('click', undefined, { timeout: 5000 }).catch((e) => note('guard label click', String(e).slice(0, 200)));
    const edited = await op('guard') && await boxType('Guard', 'f.var.[value] <= f.[limit]');
    const editText = SEM.replace('[f.var.[value] < f.[limit]]', '[f.var.[value] <= f.[limit]]');
    check('the guard is edited on its arc, the [else] arc untouched', edited && !!(await poll<boolean>(page, sameAs(editText), 10000)), '');
    check('the drawing agrees', !!(await poll<boolean>(page, `(${DRAWN('For')})?.labels.some((l) => l.includes('f.var.[value] <= f.[limit]'))`, 10000)), '');
    await undoTo(SEM, 'edit a guard');
    await clear();

    // d. Fallback of If.
    path('fallback', 'ui: click on the arc labelled `false & i.else = null`, Fallback, `done`, Enter');
    await page.evaluate(`${CARD('If')}?.scrollIntoView({ block: 'center' })`);
    await page.locator(`${cardSel('If')} g.opsem-graph__tag`, { hasText: 'i.else = null' }).first().dispatchEvent('click', undefined, { timeout: 5000 }).catch((e) => note('fallback label click', String(e).slice(0, 200)));
    const fb = await op('fallback') && await boxType('Fallback', 'done');
    const fbText = SEM.replace('false -> i.else ?? final', 'false -> i.else ?? done');
    check('Fallback writes i.else ?? done', fb && !!(await poll<boolean>(page, sameAs(fbText), 10000)), '');
    const ifAfter = await poll<any>(page, String.raw`(() => { const d = ${DRAWN('If')}; return d && d.nodes.some((n) => n.startsWith('done')) ? d : null; })()`, 10000);
    check('the drawing agrees: the null arc goes to done', !!ifAfter, ifAfter);
    await undoTo(SEM, 'fallback');
    await clear();
    // P-2026-12-20-0055 (acceptance 4): a class of the metamodel renamed is a change of the language, the cards follow it;
    // renamed back, they are the cards of before.
    const CARDS = `[...document.querySelectorAll('article.opsem-frag')].map((c) => c.getAttribute('aria-label')).join(',') + '|' + (document.querySelector('.opsem-frags')?.textContent || '').length`;
    const RENAME = (from: string, to: string) => String.raw`(async () => { const j = await import('/src/joiner/index.ts'); const L = window.windoww.store.getState().idlookup; const c = Object.values(L).find((d) => d && d.className === 'DClass' && d.name === ${JSON.stringify(from)}); if (!c) return false; j.LPointerTargetable.fromPointer(c.id).name = ${JSON.stringify(to)}; return true; })()`;
    const cardsBefore = await page.evaluate(CARDS) as string;
    const renamed = await page.evaluate(RENAME('Assign', 'AssignR')) as boolean;
    const cardsRenamed = await poll<string>(page, `(() => { const v = ${CARDS}; return v !== ${JSON.stringify(cardsBefore)} ? v : null; })()`, 15000);
    check('a class renamed in the metamodel redraws the view', renamed && !!cardsRenamed, { renamed, cardsBefore, cardsRenamed });
    await page.evaluate(RENAME('AssignR', 'Assign'));
    const cardsBack = await poll<string>(page, `(() => { const v = ${CARDS}; return v === ${JSON.stringify(cardsBefore)} ? v : null; })()`, 15000);
    check('renamed back, the view draws the cards of before', !!cardsBack, { cardsBefore, now: await page.evaluate(CARDS) });
}

/** P-2026-12-20-0055 (acceptance 3): every font class and text measured at most once in the page. */
async function measuredOnce(label: string): Promise<void> {
    const g = await page.evaluate(GCTL) as { calls: number; distinct: number; maxPer: number };
    check(`${label}: getComputedTextLength at most once per text and class`, g.maxPer <= 1, g);
}

async function tiny4(): Promise<void> {
    await measuredOnce('Pascal-0');
    await page.context().close();
    page = await freshPage();
    if (!(await setup('tiny4', EBNF4, SEM4))) return;
    const ok = await poll<boolean>(page, `document.querySelectorAll('article.opsem-frag svg').length > 3`, 30000);
    check('tiny4: the fragment cards are drawn', !!ok, '');
    await page.evaluate(`window.scrollTo(0, 0)`);
    await crop(page, 'jjsem_fragment_drawing_tiny4.png', VIEW_CARDS);
    // The rules form: the cards derived from the rules.
    path('rules form', 'ui: the editor text replaced (as a paste) by tiny4.opsem');
    // P-2026-12-20-0055 (acceptance 2): pasted and saved in the Text mode, so the next click is a first opening of the rules form.
    await page.evaluate(`${MODE_BTN('Text')}.click()`);
    await wait(page, 800);
    const pasted = await setEditor(page, SEM_EDITOR, RULES4, true);
    check('the editor takes the rules form', pasted, '');
    await wait(page, 800);
    const saved = await poll<boolean>(page, `(() => { const b = [...document.querySelectorAll('.textual-tab__semantics .textual-tab__draft-button--primary')].find((x) => x.getBoundingClientRect().width > 0 && !x.disabled); if (!b) return false; b.click(); return true; })()`, 15000);
    note('rules form Save clicked', saved);
    check('the editor holds the rules form, saved', !!(await poll<boolean>(page, sameAs(RULES4), 10000)), '');
    await wait(page, 1500);
    const rules = await timedOpen('tiny4 rules first');
    check('tiny4 rules form first opening: under 2.5 s in all', !!rules && rules.ms >= 0 && rules.ms < 2500 && rules.longSum < 2500, rules);
    const derived = await poll<number>(page, `document.querySelectorAll('article.opsem-frag svg').length || null`, 30000);
    const marks = await page.evaluate(`[...document.querySelectorAll('article.opsem-frag')].map((c) => c.getAttribute('aria-label'))`);
    note('rules-form cards', { svgs: derived, marks });
    // A derived card is read-only: a click on its white node answers with the read-only tone of the bar.
    await clickIn('While', 'g[data-node="self"]');
    const ro = await poll<string>(page, `document.querySelector('.opsem-frags__bar-text--readonly')?.textContent || null`, 5000);
    check('the rules form draws its cards, read-only', !!derived && !!ro, { svgs: derived, bar: ro });
    await clear();
    // P-2026-12-18-2335 (the derived cards carry the label `Fragment of`): the derived If ends in one final; break and continue are named exits with their name.
    const ends = await poll<any>(page, String.raw`(() => { const c = document.querySelector('${cardSel('If')}'); if (!c) return null; const named = [...c.querySelectorAll('g[data-exit]')].map((g) => g.getAttribute('data-exit')).sort(); const finals = c.querySelectorAll('g[data-node^="exit:"]:not([data-exit])').length; return named.length ? { named, finals } : null; })()`, 15000);
    check('the derived If: one final, break and continue named', JSON.stringify(ends) === JSON.stringify({ named: ['break', 'continue'], finals: 1 }), ends);
    await page.evaluate(`window.scrollTo(0, 0)`);
    await crop(page, 'jjsem_fragment_drawing_rules.png', VIEW_CARDS);
    await page.evaluate(`document.querySelector('${cardSel('If')}')?.scrollIntoView({ block: 'center' })`);
    await wait(page, 400);
    await crop(page, 'jjsem_fragment_drawing_rules_if.png', `document.querySelector('${cardSel('If')}')`);
    await measuredOnce('tiny4');
}

/**
 * P-2026-12-20-1058: the old For of Pascal-0 (two arcs f -> f.body with labels of 5 and 3 lines, two arcs f -> final).
 * In the page: no label line over another label line or a node, the card at most 900 px wide. Crop for the eye.
 */
async function oldFor(): Promise<void> {
    await page.context().close();
    page = await freshPage();
    if (!(await setup('Pascal-0 old For', EBNF, OLD_SEM))) return;
    const ok = await poll<boolean>(page, `!!document.querySelector('${cardSel('For')} svg')`, 30000);
    check('old For: the card is drawn', !!ok, '');
    const FREE = String.raw`(() => { const c = ${CARD('For')}; if (!c) return null; const svg = c.querySelector('svg');
        const box = (e) => { const b = e.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
        const hit = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
        const labels = [...c.querySelectorAll('text.opsem-graph__label')].map(box);
        const nodes = [...c.querySelectorAll('g[data-node]')].map((g) => g.querySelector('rect, circle')).filter(Boolean).map(box);
        let onLabels = 0; let onNodes = 0;
        for (let i = 0; i < labels.length; i++) { for (let j = i + 1; j < labels.length; j++) if (hit(labels[i], labels[j])) onLabels++; for (const n of nodes) if (hit(labels[i], n)) onNodes++; }
        return { labels: labels.length, nodes: nodes.length, onLabels, onNodes, width: Math.round(svg.getBoundingClientRect().width), height: Math.round(svg.getBoundingClientRect().height) }; })()`;
    const free = await page.evaluate(FREE) as { labels: number; nodes: number; onLabels: number; onNodes: number; width: number } | null;
    note('old For labels', free);
    check('old For: no label line over another or over a node, at most 900 px wide',
        !!free && free.labels >= 8 && free.onLabels === 0 && free.onNodes === 0 && free.width <= 900, free);
    await page.evaluate(`${CARD('For')}?.scrollIntoView({ block: 'center' })`);
    await wait(page, 400);
    await crop(page, 'jjsem_fragment_drawing_old_for.png', CARD('For'));
}

try {
    await pascal();
    await tiny4();
    await oldFor();
} catch (e) {
    check('the probe ran to its end', false, String((e as Error).stack ?? e).slice(0, 600));
    await page.screenshot({ path: `${SHOTS}/failure.png` }).catch(() => {});
}
result.errors = errors;
note('errors', { total: errors.length, first: errors.slice(0, 6) });
result.failures = failures;
writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}  (${OUT})`);
await browser.close();
process.exit(failures === 0 ? 0 : 1);
