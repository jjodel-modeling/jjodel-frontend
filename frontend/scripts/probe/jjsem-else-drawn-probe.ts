/**
 * jjsem-else-drawn probe (P-2026-12-18-0815): the If of Pascal-0 in rules form, in the real app, by the path a user takes.
 *
 * As jjsem-optional-slot-probe.ts steps 1-4, with the text of pascal0.frag.opsem whose `fragment If` is replaced by the
 * rules form it replaced (`case i.else of Stmt s: initial(s) ; else: final(i)`): the Fragments view, the If card cropped
 * to `jjsem_else_drawn_<ELSE_SHOT>.png` (`before` on the trunk file, `after` with the fix). The card is measured: its
 * choice nodes, the exits of the choice with their labels, the ghosts.
 *
 * Run:  ELSE_SHOT=after node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/jjsem-else-drawn-probe.ts \
 *         --port 3743 --id P-2026-12-18-0815
 * Env:  OS_SHOTS  the folder of the crops and the JSON (default ~/.jjodel-lanes/P-2026-12-18-0815/shots)
 *       ELSE_SHOT the crop's suffix, `before` or `after` (default `after`)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, BOOT_MS } from '../smoke/states.ts';
import { JjodelEvents } from '../../src/events/registry';

const URL = (process.env.PROBE_URL || 'http://localhost:3743/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.OS_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-18-0815/shots`;
const SHOT = process.env.ELSE_SHOT || 'after';
const OUT = `${SHOTS}/jjsem-else-drawn-probe-${SHOT}.json`;
mkdirSync(SHOTS, { recursive: true });

const FIX = join(dirname(fileURLToPath(import.meta.url)), '../../src/model/opsem/__tests__/fixtures/pascal0');
const read = (n: string) => readFileSync(join(FIX, n), 'utf8');
const EBNF = read('pascal0.ebnf');
const FRAG = read('pascal0.frag.opsem');
const IF_FRAGMENT = `fragment If i {
  i -> test eval(i.cond) {
    true  -> i.then
    false -> i.else ?? final
  }
  final(i.then) -> final
  final(i.else) -> final
}
`;
const IF_RULES = `rule If i: pc = i &  eval(i.cond) -> pc := initial(i.then)
rule If i: pc = i & !eval(i.cond) -> pc := case i.else of Stmt s: initial(s) ; else: final(i)
attr final(If i . then s) = final(i)
attr final(If i . else s) = final(i)
`;
const SEM = FRAG.replace(IF_FRAGMENT, IF_RULES);
if (SEM === FRAG) throw new Error('the fixture holds no fragment If as written here');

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

const CARD = `document.querySelector('article.opsem-frag[aria-label="Fragment of If"]')`;
const CARD_STATE = String.raw`(() => { const c = ${CARD}; if (!c) return null; return {
  choice: [...c.querySelectorAll('g[data-node^="choice:"]')].map((g) => (g.querySelector('text') || {}).textContent),
  ghosts: [...c.querySelectorAll('g[data-node^="ghost:"]')].map((g) => g.getAttribute('data-node')),
  nodes: [...c.querySelectorAll('g[data-node]')].map((g) => g.getAttribute('data-node')),
  exits: [...c.querySelectorAll('g.opsem-graph__edge[data-edge^="link:choice:"]')].map((g) => g.getAttribute('data-edge')),
  labels: [...c.querySelectorAll('g.opsem-graph__tag[data-edge^="link:choice:"] text')].map((t) => t.textContent),
  error: (c.querySelector('.opsem-frag__error') || {}).textContent || null,
}; })()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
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
    const card = await poll<any>(page, String.raw`(() => { const s = ${CARD_STATE}; return s && s.nodes.length > 2 ? s : null; })()`, 20000);
    result.card = card;
    note(`If card (${SHOT})`, card);
    check('the If card draws', !!card, card);
    if (!card) return;
    if (SHOT === 'after') {
        check('after: one choice, i.else ?', JSON.stringify(card.choice) === JSON.stringify(['i.else ?']), card.choice);
        check('after: two exits of the choice, one labelled null', card.exits.length === 2 && JSON.stringify(card.labels) === JSON.stringify(['null']), { exits: card.exits, labels: card.labels });
        check('after: no ghost', card.ghosts.length === 0, card.ghosts);
    }
    await page.evaluate(String.raw`${CARD}.scrollIntoView({ block: 'start' })`);
    await wait(page, 800);
    await crop(page, `jjsem_else_drawn_${SHOT}.png`, CARD);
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
