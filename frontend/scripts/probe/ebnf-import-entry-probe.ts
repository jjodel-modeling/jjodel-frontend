/**
 * ebnf-import-entry probe (P-2026-12-04-1640): «Import from EBNF» from where the metamodel is edited, in the real app.
 *
 * Fresh context, Advanced mode, the experimental codegen setting on. New Project on the dashboard, «Create Your First
 * Metamodel», its canvas in editor v2. Then:
 *   - Tools › «Import from EBNF…» on the active, empty metamodel: enabled (crop entry_tools_menu.png), opens the dialog
 *     (crop entry_dialog_tools.png), Cancel;
 *   - the Megamodel tree's metamodel row, right click › «Import from EBNF»: enabled (crop entry_tree_item.png), opens the
 *     dialog (crop entry_dialog_tree.png); the §A.2 fixture's EBNF (spec.ts FIXTURE, printed by ebnfInverse.ts
 *     `forwardEbnf` with no record) is imported from there: every line applied, one undo entry, and the canvas status
 *     line counts the classes the metamodel holds;
 *   - on the built metamodel both entries are disabled with the reason as tooltip (crops entry_tools_disabled.png,
 *     entry_tree_disabled.png);
 *   - the dialog closed, the canvas focused, one Cmd+Z: no class, no enumeration, the status line at 0 classes.
 * 0 page errors and 0 console errors over the run. The trunk's dev boot pulled a vitest file at lane d (ticket in
 * docs/log-inbox/codegen.md): served empty when requested, and recorded in `stubbed`.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/ebnf-import-entry-probe.ts \
 *         --port 3640 --id P-2026-12-04-1640
 * Env:  EIEP_OUT    JSON output (default ~/.jjodel-lanes/P-2026-12-04-1640/shots/ebnf-import-entry-probe.json)
 *       EIEP_SHOTS  the folder of the crops (default ~/.jjodel-lanes/P-2026-12-04-1640/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed, BOOT_MS } from '../smoke/states.ts';
import { forwardEbnf } from '../../src/codegen/textual/ebnfInverse';
import { FIXTURE, metamodelOf } from '../../src/codegen/textual/__tests__/spec';
import { JjodelEvents } from '../../src/events/registry';

const URL = (process.env.PROBE_URL || 'http://localhost:3640/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.EIEP_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-04-1640/shots`;
const OUT = process.env.EIEP_OUT || `${SHOTS}/ebnf-import-entry-probe.json`;
mkdirSync(SHOTS, { recursive: true });

const A2 = forwardEbnf(metamodelOf(FIXTURE), null);

const note = (label: string, d: unknown) => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);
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

const BOX = (expr: string) => String.raw`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`;

/** A crop of the element `expr` selects, padded by `pad`, or around a union with `withExpr` when given. */
async function crop(page: Page, file: string, expr: string, pad = 8) {
    const box = await page.evaluate(BOX(expr)) as { x: number; y: number; w: number; h: number } | null;
    if (!box || box.w === 0 || box.h === 0) { check(`crop ${file} has a box`, false, box); return; }
    const vp = page.viewportSize() ?? { width: 1600, height: 1000 };
    const x = Math.max(0, Math.floor(box.x - pad));
    const y = Math.max(0, Math.floor(box.y - pad));
    const width = Math.min(vp.width - x, Math.ceil(box.w + 2 * pad));
    const height = Math.min(vp.height - y, Math.ceil(box.h + 2 * pad));
    await page.screenshot({ path: `${SHOTS}/${file}`, clip: { x, y, width, height } });
    console.log(`CROP  ${SHOTS}/${file}  ${width}x${height}`);
}

const DIALOG = `document.querySelector('.ebnf-import__content')`;
const TOOLS_MENU = String.raw`[...document.querySelectorAll('.nav-hamburger')].find((m) => (m.querySelector(':scope > .menu-title') || {}).textContent === 'Tools')`;
const TOOLS_ITEM = `document.querySelector('#navbar_tools_import_ebnf')`;
const TREE_MENU = `document.querySelector('.tree-node__context-menu')`;
const TREE_ITEM = `document.querySelector('.tree-node__context-menu [data-action="import-ebnf"]')`;

/** The Monaco editor of the dialog. */
const DIALOG_EDITOR = String.raw`(() => {
  const host = document.querySelector('.ebnf-import__editor');
  const eds = (window.monaco && window.monaco.editor.getEditors()) || [];
  return eds.find((e) => host && host.contains(e.getDomNode())) || null;
})()`;

/** What the dialog shows. */
const DIALOG_STATE = String.raw`(() => {
  const d = ${DIALOG};
  if (!d) return null;
  const buttons = [...d.querySelectorAll('.confirm-dialog-actions button')];
  const imp = buttons.find((b) => /Import/.test(b.textContent));
  return {
    status: (d.querySelector('.ebnf-import__status') || {}).textContent || '',
    issues: [...d.querySelectorAll('.ebnf-import__issue')].map((li) => li.className.replace(/.*--/, '') + ' ' + li.textContent.trim()),
    importDisabled: imp ? imp.disabled : null,
    run: (d.querySelector('.ebnf-import__run') || {}).textContent || null,
    verdict: (d.querySelector('.ebnf-import__verdict') || {}).textContent || null,
  };
})()`;

/** The metamodel's classes and enumerations, the user's undo/redo lengths, and the canvas status line. */
const MM_STATE = (mmId: string) => String.raw`(async () => {
  const j = await import('/src/joiner/index.ts');
  const sr = await import('/src/codegen/textual/syntaxRecord.ts');
  const L = j.store.getState().idlookup;
  const ids = sr.elementIdsOf(L, ${JSON.stringify(mmId)});
  const h = (window.statehistory && window.statehistory[j.DUser.current]) || { undoable: [], redoable: [] };
  const stats = (document.querySelector('.app-statusbar__stats') || {}).textContent || null;
  const m = stats && stats.match(/(\d+)\s+class(es)?\b/);
  return { classes: Object.keys(ids.classes).length, enums: Object.keys(ids.enums).length, features: Object.keys(ids.features).length,
    undo: h.undoable.length, redo: h.redoable.length, statusClasses: m ? Number(m[1]) : null, stats };
})()`;

/** An entry's enabled state and tooltip. */
const ENTRY_STATE = (expr: string, disabledClass: string) => String.raw`(() => {
  const el = ${expr};
  if (!el) return null;
  const label = el.querySelector('label') || el;
  return { disabled: el.classList.contains(${JSON.stringify(disabledClass)}) || label.classList.contains('disabled') || el.getAttribute('aria-disabled') === 'true',
    title: el.getAttribute('title'), text: el.textContent.trim() };
})()`;

/** Replaces the dialog's text, as a paste does: one edit of the whole model. */
async function setText(page: Page, text: string): Promise<boolean> {
    return page.evaluate(String.raw`(() => {
      const ed = ${DIALOG_EDITOR};
      if (!ed) return false;
      const m = ed.getModel();
      ed.focus();
      ed.executeEdits('paste', [{ range: m.getFullModelRange(), text: ${JSON.stringify(text)} }]);
      return true;
    })()`) as Promise<boolean>;
}

async function closeDialog(page: Page) {
    await page.evaluate(String.raw`[...(${DIALOG}).querySelectorAll('.confirm-dialog-actions button')].find((b) => /Close|Cancel/.test(b.textContent)).click()`);
    await poll<boolean>(page, `!(${DIALOG})`, 5000);
}

/** Hovers Tools so its list shows; the entry's state, or null when Tools or the entry is missing. */
async function openTools(page: Page): Promise<any> {
    await page.mouse.move(5, 500);
    await wait(page, 200);
    const box = await page.evaluate(BOX(`(${TOOLS_MENU})`)) as any;
    if (!box) return null;
    await page.mouse.move(box.x + box.w / 2, box.y + box.h / 2);
    await wait(page, 500);
    return page.evaluate(ENTRY_STATE(TOOLS_ITEM, 'disabled'));
}

/** Opens the tree panel when it is closed, and the metamodel row's context menu; the entry's state, or null. */
async function openTreeMenu(page: Page, mmId: string): Promise<any> {
    await page.keyboard.press('Escape');
    const row = `document.querySelector('.tree-node[data-element-id="${mmId}"] [data-element-id="${mmId}"]') || document.querySelector('.tree-node[data-element-id="${mmId}"]')`;
    if (!(await page.evaluate(`!!(${row})`))) {
        await page.evaluate(`window.dispatchEvent(new CustomEvent(${JSON.stringify(JjodelEvents.TOGGLE_TREE_VIEW)}))`);
        await poll<boolean>(page, `!!(${row})`, 10000);
    }
    const box = await page.evaluate(BOX(`(${row})`)) as any;
    result.treeRow = box;
    if (!box) return null;
    await page.mouse.click(box.x + Math.min(60, box.w / 2), box.y + box.h / 2, { button: 'right' });
    await poll<boolean>(page, `!!(${TREE_MENU})`, 5000);
    return page.evaluate(ENTRY_STATE(TREE_ITEM, 'tree-node__context-item--disabled'));
}

// ── Main ──────────────────────────────────────────────────────────────────────────────────────

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
await seed(ctx, true);
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await ctx.addInitScript(() => { if (!sessionStorage.getItem('eiep.started')) { sessionStorage.setItem('eiep.started', '1'); localStorage.setItem('jjodel.experimental.codegen', 'true'); } });
// Lane d found the dev boot importing a vitest file (src/index.tsx, `./utils/__tests__/UDComparator.test`) whose
// module-level `test()` throws in the browser. Served empty if it is still requested; `stubbed` records whether it was.
const stubbed: string[] = [];
await ctx.route(/\/src\/utils\/__tests__\/UDComparator\.test\.ts/, (route) => {
    stubbed.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export {};\n' });
});
const page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message.slice(0, 200) + ' @ ' + String(e.stack ?? '').split('\n').filter((l) => /^\s+at /.test(l)).slice(0, 6).join(' | ')));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 400)); });
const result: Record<string, any> = { url: URL, inputLines: A2.split('\n').length };

async function main(): Promise<void> {
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store)`, 120000);
    await wait(page, BOOT_MS + 3000);
    await page.locator('button', { hasText: /New Project/i }).first().click();
    await wait(page, 1200);
    await page.locator('input[type="text"]').first().fill(`EIEP_${Date.now()}`);
    await page.locator('button', { hasText: /^\s*\+?\s*Create/ }).last().click();
    await wait(page, 5000);
    const pid = await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('projects') || '[]'); return a.length ? a[a.length - 1].id : null; });
    check('the project is created', !!pid, String(pid));
    await page.goto(`${URL}/#/project?id=${pid}`, { waitUntil: 'domcontentloaded' });
    await wait(page, 9000);
    await page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner { pointer-events: none !important; display: none !important; }' }).catch(() => {});
    await page.locator('button', { hasText: 'Create Your First Metamodel' }).first().click();
    const mmId = await poll<string>(page, String.raw`(() => { const L = window.windoww.store.getState().idlookup; const m = Object.values(L).find((d) => d && d.className === 'DModel' && d.isMetamodel); return m ? m.id : null; })()`, 30000);
    check('the metamodel is created', !!mmId, String(mmId));
    if (!mmId) return;
    await wait(page, 6000);
    const canvas = await poll<boolean>(page, `!!document.querySelector('.editor-v2')`, 20000);
    check('the metamodel is open in editor v2', !!canvas, String(canvas));
    const s0 = await page.evaluate(MM_STATE(mmId)) as any;
    note('the metamodel before', s0);
    check('the metamodel starts empty, the status line at 0 classes', s0.classes === 0 && s0.enums === 0 && s0.statusClasses === 0, s0);

    // Tools › Import from EBNF… on the empty metamodel.
    const tools = await openTools(page);
    note('Tools entry, empty metamodel', tools);
    check('Tools › «Import from EBNF…» is shown and enabled', !!tools && tools.disabled === false, tools);
    await crop(page, 'entry_tools_menu.png', `(${TOOLS_ITEM})?.closest('ul')`);
    await page.evaluate(`(${TOOLS_ITEM})?.click()`);
    check('Tools: the dialog opens with a Monaco editor', !!(await poll<boolean>(page, `!!(${DIALOG_EDITOR})`, 15000)), '');
    await page.mouse.move(5, 500);
    await wait(page, 800);
    const fromTools = await page.evaluate(DIALOG_STATE) as any;
    check('Tools: the dialog opens empty, Import disabled', !!fromTools && fromTools.importDisabled === true && fromTools.issues.length === 0, fromTools);
    await crop(page, 'entry_dialog_tools.png', DIALOG);
    await closeDialog(page);
    check('Tools: Cancel closes the dialog', !(await page.evaluate(`!!(${DIALOG})`)), '');

    // The tree's metamodel row › Import from EBNF, then the §A.2 fixture from there.
    const tree = await openTreeMenu(page, mmId);
    note('tree entry, empty metamodel', tree);
    check('tree › «Import from EBNF» is shown and enabled', !!tree && tree.disabled === false, tree);
    await crop(page, 'entry_tree_item.png', TREE_MENU);
    await page.evaluate(`(${TREE_ITEM})?.click()`);
    check('tree: the dialog opens with a Monaco editor', !!(await poll<boolean>(page, `!!(${DIALOG_EDITOR})`, 15000)), '');
    await wait(page, 800);
    await setText(page, A2);
    const ready = await poll<any>(page, String.raw`(() => { const s = ${DIALOG_STATE}; return s && s.importDisabled === false ? s : null; })()`, 15000);
    check('§A.2: Import is enabled on the pasted EBNF', !!ready, ready);
    await crop(page, 'entry_dialog_tree.png', DIALOG);
    const t0 = Date.now();
    await page.evaluate(String.raw`[...(${DIALOG}).querySelectorAll('.confirm-dialog-actions button')].find((b) => /Import/.test(b.textContent)).click()`);
    const done = await poll<any>(page, String.raw`(() => { const s = ${DIALOG_STATE}; return s && s.run ? s : null; })()`, 180000);
    result.a2 = { ms: Date.now() - t0, run: done?.run, verdict: done?.verdict };
    note('§A.2 import', result.a2);
    check('§A.2: every line applied', !!done && /, 0 failed/.test(done.run ?? ''), done?.run);
    check('§A.2: the metamodel prints the input EBNF', !!done && /same EBNF/.test(done.verdict ?? ''), done?.verdict);
    await closeDialog(page);
    const s1 = await poll<any>(page, String.raw`(async () => { const s = await ${MM_STATE(mmId)}; return s.classes > 0 && s.statusClasses === s.classes ? s : null; })()`, 10000)
        ?? await page.evaluate(MM_STATE(mmId)) as any;
    note('the metamodel after the import', s1);
    check('the import built classes and enumerations', s1.classes > 0 && s1.enums > 0, s1);
    check('the status line counts the classes the metamodel holds', s1.statusClasses === s1.classes, { status: s1.stats, classes: s1.classes });
    check('the import is one undo entry', s1.undo === s0.undo + 1, { before: s0.undo, after: s1.undo });

    // Both entries disabled on the built metamodel, with the reason.
    const tools2 = await openTools(page);
    note('Tools entry, built metamodel', tools2);
    check('Tools entry disabled on a non-empty metamodel, with the reason', !!tools2 && tools2.disabled && /already has/.test(tools2.title ?? ''), tools2);
    await crop(page, 'entry_tools_disabled.png', `(${TOOLS_ITEM})?.closest('ul')`);
    await page.evaluate(`(${TOOLS_ITEM})?.click()`);
    await wait(page, 800);
    check('Tools: a click on the disabled entry opens nothing', !(await page.evaluate(`!!(${DIALOG})`)), '');
    await page.mouse.move(5, 500);
    const tree2 = await openTreeMenu(page, mmId);
    note('tree entry, built metamodel', tree2);
    check('tree entry disabled on a non-empty metamodel, with the reason', !!tree2 && tree2.disabled && /already has/.test(tree2.title ?? ''), tree2);
    await crop(page, 'entry_tree_disabled.png', TREE_MENU);
    await page.evaluate(`(${TREE_ITEM})?.click()`);
    await wait(page, 800);
    check('tree: a click on the disabled entry opens nothing', !(await page.evaluate(`!!(${DIALOG})`)), '');
    await page.keyboard.press('Escape');

    // One Cmd+Z on the metamodel's canvas.
    await page.evaluate(`(document.querySelector('.dock-tabpane-active .editor-v2') || document.querySelector('.editor-v2'))?.focus()`);
    await wait(page, 400);
    await page.keyboard.press('Meta+z');
    const s2 = await poll<any>(page, String.raw`(async () => { const s = await ${MM_STATE(mmId)}; return s.classes === 0 && s.enums === 0 && s.statusClasses === 0 ? s : null; })()`, 10000)
        ?? await page.evaluate(MM_STATE(mmId)) as any;
    note('after one Cmd+Z', s2);
    check('one Cmd+Z leaves the metamodel empty, the status line at 0 classes', s2.classes === 0 && s2.enums === 0 && s2.features === 0 && s2.statusClasses === 0, s2);
    result.undo = s2;
    const tools3 = await openTools(page);
    check('after the undo the Tools entry is enabled again', !!tools3 && tools3.disabled === false, tools3);
    await page.mouse.move(5, 500);
}

try {
    await main();
} catch (e) {
    check('the probe ran to its end', false, String((e as Error).stack ?? e).slice(0, 400));
    await page.screenshot({ path: `${SHOTS}/failure.png` }).catch(() => {});
}
result.errors = errors;
result.stubbed = stubbed;
note('errors', { total: errors.length });
check('0 page errors and 0 console errors', errors.length === 0, errors.slice(0, 5));
result.failures = failures;
writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}  (${OUT})`);
await browser.close();
process.exit(failures === 0 ? 0 : 1);
