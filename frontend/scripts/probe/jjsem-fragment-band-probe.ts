/**
 * jjsem-fragment-band probe (P-2026-12-18-1351, R-OPS-78): the band of each fragment card of Pascal-0, in the real app.
 *
 * As jjsem-else-drawn-probe.ts steps 1-4 with pascal0.frag.opsem as it is: the Fragments view. Measured: each of the
 * seven cards has a band whose text is its rule of pascal0.ebnf up to the `(* extends *)` comment, `extends Stmt` or
 * `frame` beside the title, the feature names set apart, no band wider than its card and no card wider than its graph
 * and title need (or the 280 px floor), the band neither focusable nor a selectable part, its text selectable; one
 * long rule wrapped; the stored EBNF edited (as the EBNF editor's Apply writes it) and the band redrawn with no reload.
 * Crops: `jjsem_fragment_band_view.png` (the whole view), `jjsem_fragment_band_wrapped.png` (a card whose rule wraps).
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/jjsem-fragment-band-probe.ts \
 *         --port 3751 --id P-2026-12-18-1351
 * Env:  OS_SHOTS  the folder of the crops and the JSON (default ~/.jjodel-lanes/P-2026-12-18-1351/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, BOOT_MS } from '../smoke/states.ts';
import { JjodelEvents } from '../../src/events/registry';

const URL = (process.env.PROBE_URL || 'http://localhost:3751/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.OS_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-18-1351/shots`;
const OUT = `${SHOTS}/jjsem-fragment-band-probe.json`;
mkdirSync(SHOTS, { recursive: true });

const FIX = join(dirname(fileURLToPath(import.meta.url)), '../../src/model/opsem/__tests__/fixtures/pascal0');
const read = (n: string) => readFileSync(join(FIX, n), 'utf8');
const EBNF = read('pascal0.ebnf');
const FRAG = read('pascal0.frag.opsem');
const SEM = FRAG;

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

const SEVEN = ['Block', 'Compound', 'If', 'While', 'Repeat', 'For', 'Assign'];
/** The line of `cls` as the band shows it: the `(* extends *)` after `;` dropped, the names' alignment one space. */
const lineOf = (ebnf: string, cls: string): string => {
    const line = ebnf.split('\n').find(l => new RegExp(`^${cls}\\s+::=`).test(l))!;
    return line.replace(/\s*\(\*\s*extends[^*]*\*\)\s*$/, '').replace(/^(\S+)\s+::=/, '$1 ::=');
};
const VIEW = `document.querySelector('.opsem-frags')`;
const BANDS = String.raw`(() => [...document.querySelectorAll('article.opsem-frag')].map((c) => {
  const b = c.querySelector('.opsem-frag__band'); const head = c.querySelector('.opsem-frag__head'); const svg = c.querySelector('svg.opsem-frag__svg');
  const lh = b ? parseFloat(getComputedStyle(b).lineHeight) : 0;
  return { card: c.getAttribute('aria-label'), text: b ? b.textContent.replace(/\s+/g, ' ').trim() : null,
    feats: b ? [...b.querySelectorAll('.opsem-frag__band-feat')].map((f) => f.textContent) : [],
    featColor: b && b.querySelector('.opsem-frag__band-feat') ? getComputedStyle(b.querySelector('.opsem-frag__band-feat')).color : null,
    plainColor: b ? getComputedStyle(b).color : null, font: b ? getComputedStyle(b).fontFamily : null,
    mark: ((c.querySelector('.opsem-frag__extends') || c.querySelector('.opsem-frag__kind')) || {}).textContent || null,
    cardW: c.getBoundingClientRect().width, bandW: b ? b.getBoundingClientRect().width : 0, bandScrollW: b ? b.scrollWidth : 0,
    svgW: svg ? svg.getBoundingClientRect().width : 0,
    headW: head ? [...head.children].reduce((s, x) => s + x.getBoundingClientRect().width, 0) : 0,
    lines: b && lh ? Math.round((b.getBoundingClientRect().height - parseFloat(getComputedStyle(b).paddingTop) - parseFloat(getComputedStyle(b).paddingBottom)) / lh) : 0,
    itemMax: b ? Math.max(0, ...[...b.querySelectorAll('.opsem-frag__band-item')].map((i) => i.getBoundingClientRect().width)) : 0,
    itemLines: b && lh ? Math.max(0, ...[...b.querySelectorAll('.opsem-frag__band-item')].map((i) => Math.round(i.getBoundingClientRect().height / lh))) : 0,
    tabIndex: b ? b.tabIndex : null, role: b ? b.getAttribute('role') : null, select: b ? getComputedStyle(b).userSelect : null,
  }; }))()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 2100 } });
await seed(ctx, true);
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await ctx.addInitScript(`(() => { if (!sessionStorage.getItem('os.a')) { sessionStorage.setItem('os.a', '1'); localStorage.setItem('jjodel.experimental.codegen', 'true'); } })()`);
await ctx.route(/\/src\/utils\/__tests__\/UDComparator\.test\.ts/, (route: any) => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export {};\n' }));
const page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message.slice(0, 300)));
page.on('console', (m: any) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });

async function run(): Promise<void> {
    // 1. New project, metamodel.
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store)`, 120000);
    await wait(page, BOOT_MS + 3000);
    await page.locator('button', { hasText: /New Project/i }).first().click();
    await wait(page, 1200);
    await page.locator('input[type="text"]').first().fill('Pascal-0');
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
    check('the EBNF import dialog opens', !!dialog, '');
    await page.mouse.move(5, 500);
    await setEditor(page, '.ebnf-import__editor', EBNF);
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
    if (!semOpen) return;
    await wait(page, 1500);
    await setEditor(page, SEM_EDITOR, SEM);
    const saved = await poll<boolean>(page, `(() => { const b = [...document.querySelectorAll('.textual-tab__semantics .textual-tab__draft-button--primary')].find((x) => x.getBoundingClientRect().width > 0 && !x.disabled); if (!b) return false; b.click(); return true; })()`, 15000);
    note('Save clicked', saved);
    await wait(page, 1500);
    const frag = await page.evaluate(`(() => { const b = [...document.querySelectorAll('.textual-tab__semantics .textual-tab__mode')].find((x) => /^Fragments$/.test(x.textContent.trim()) && x.getBoundingClientRect().width > 0); if (!b) return false; b.click(); return true; })()`);
    check('the Fragments view toggle is there', !!frag, '');
    if (!frag) return;
    path('fragments', 'ui: Semantics view › Fragments');

    const bands = await poll<any[]>(page, String.raw`(() => { const b = ${BANDS}; return b.filter((x) => x.text).length >= 7 ? b : null; })()`, 20000);
    result.bands = bands;
    note('bands', bands);
    check('the seven cards draw a band', !!bands, bands?.length ?? 0);
    if (!bands) return;
    const prim = await page.evaluate(String.raw`(() => { const L = window.windoww.store.getState().idlookup; const m = Object.values(L).find((d) => d && d.className === 'DModel' && d.isMetamodel); return { stored: typeof ((m && m._state) || {}).textEbnf === 'string' }; })()`);
    note('stored EBNF on the metamodel', prim);
    for (const cls of SEVEN) {
        const b = bands.find((x: any) => x.card === `Fragment of ${cls}` || (x.card || '').startsWith(`Frame of ${cls}:`));
        check(`${cls}: band equals its rule up to the comment`, !!b && b.text === lineOf(EBNF, cls), { band: b?.text, rule: lineOf(EBNF, cls) });
        const mark = cls === 'Block' ? 'frame' : 'extends Stmt';
        check(`${cls}: ${mark} beside the title`, !!b && b.mark === mark, b?.mark);
        check(`${cls}: no band wider than its card`, !!b && b.bandScrollW <= b.bandW + 1 && b.bandW <= b.cardW + 1, b && { bandW: b.bandW, scroll: b.bandScrollW, cardW: b.cardW });
        check(`${cls}: the card no wider than its graph, its title or 280 px`, !!b && b.cardW <= Math.max(280, b.svgW + 4, b.headW + 40) + 1, b && { cardW: b.cardW, svgW: b.svgW, headW: b.headW });
        check(`${cls}: read-only band (no tab stop, no role), its text selectable`, !!b && b.tabIndex === -1 && b.role === null && b.select !== 'none', b && { tabIndex: b.tabIndex, role: b.role, select: b.select });
    }
    const ifBand = bands.find((x: any) => x.card === 'Fragment of If');
    check('If: the feature names set apart, in another colour, mono font', !!ifBand && JSON.stringify(ifBand.feats) === '["cond","then","else"]' && ifBand.featColor !== ifBand.plainColor && /Plex Mono/.test(ifBand.font), ifBand && { feats: ifBand.feats, feat: ifBand.featColor, plain: ifBand.plainColor, font: ifBand.font });
    const wrapped = bands.filter((x: any) => x.lines >= 2).map((x: any) => ({ card: x.card, lines: x.lines, cardW: x.cardW }));
    note('wrapped bands', wrapped);
    check('one long rule wraps', wrapped.length > 0, wrapped);
    check('a line breaks only between items: no item breaks inside', bands.every((x: any) => x.itemLines <= 1), bands.map((x: any) => ({ card: x.card, itemLines: x.itemLines })));
    note('widest item of each band against the band (the readable minimum)', bands.map((x: any) => ({ card: x.card, itemMax: x.itemMax, bandW: x.bandW })));

    // A click on the band selects nothing (the card's empty area does what it did); the band takes no focus.
    await page.evaluate(String.raw`document.querySelector('article.opsem-frag[aria-label="Fragment of If"] .opsem-frag__band').click()`);
    await wait(page, 300);
    const pressed = await page.evaluate(`[...document.querySelectorAll('.opsem-frags [aria-pressed="true"]')].length`);
    const focusIn = await page.evaluate(`!!(document.activeElement && document.activeElement.closest && document.activeElement.closest('.opsem-frag__band'))`);
    check('a click on the band selects no item and does not focus it', pressed === 0 && !focusIn, { pressed, focusIn });

    // Crops: the whole view, then a wrapped card.
    await page.evaluate(String.raw`${VIEW}.scrollTo(0, 0)`);
    await wait(page, 500);
    await crop(page, 'jjsem_fragment_band_view.png', VIEW, 0);
    if (wrapped.length) {
        // The longest rule of Pascal-0 (For) when it wraps, else the first band that does.
        const long = (wrapped.find((x: any) => x.card === 'Fragment of For') ?? wrapped[0]).card;
        const sel = `[...document.querySelectorAll('article.opsem-frag')].find((c) => c.getAttribute('aria-label') === ${JSON.stringify(long)})`;
        await page.evaluate(String.raw`${sel}.scrollIntoView({ block: 'start' })`);
        await wait(page, 500);
        await crop(page, 'jjsem_fragment_band_wrapped.png', sel);
    }

    // The grammar changes: the stored EBNF edited as the EBNF editor's Apply writes it (openTextualTab.tsx), no reload.
    const edited = EBNF.replace('While     ::= "while" cond=Expr_', 'While     ::= "while" guard=Expr_');
    if (edited === EBNF) { check('the While rule is in the fixture as written', false, ''); return; }
    await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); j.LPointerTargetable.fromPointer(${JSON.stringify(mmId)}).state = { textEbnf: ${JSON.stringify(edited)} }; })()`);
    path('grammar change', 'internal: metamodel state textEbnf = the text with While.cond renamed guard (what the EBNF editor Apply writes)');
    const live = await poll<string>(page, String.raw`(() => { const b = document.querySelector('article.opsem-frag[aria-label="Fragment of While"] .opsem-frag__band'); const t = b ? b.textContent.replace(/\s+/g, ' ').trim() : ''; return /guard=/.test(t) ? t : null; })()`, 10000);
    note('While band after the edit', live);
    check('the band follows the changed grammar with no reload', live === lineOf(edited, 'While'), { live, expected: lineOf(edited, 'While') });
    await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); j.LPointerTargetable.fromPointer(${JSON.stringify(mmId)}).state = { textEbnf: ${JSON.stringify(EBNF)} }; })()`);
}

try {
    await run();
} catch (e) {
    check('the probe runs to the end', false, String(e).slice(0, 400));
}
result.errors = errors.slice(0, 20);
result.failures = failures;
writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}  ${OUT}`);
await browser.close();
process.exit(failures === 0 ? 0 : 1);
