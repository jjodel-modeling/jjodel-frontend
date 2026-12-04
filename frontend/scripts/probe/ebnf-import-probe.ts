/**
 * ebnf-import probe (P-2026-12-04-1145): «Import from EBNF» on an empty metamodel, in the real app.
 *
 * Fresh context, Advanced mode, the experimental codegen setting on. New Project on the dashboard, «Create Your First
 * Metamodel», the metamodel row's «New model from text» in the left bar, then the bar's «Import from EBNF»:
 *   - the dialog opens empty (crop dialog_empty.png);
 *   - a broken EBNF lists an error, Import is disabled, a click on the issue moves the cursor (crop dialog_issue.png);
 *   - the §A.2 fixture's EBNF (spec.ts FIXTURE, printed by ebnfInverse.ts `forwardEbnf` with no record) is pasted and
 *     imported: the EBNF the metamodel prints equals the input up to runs of spaces (crop dialog_imported.png); the
 *     import added exactly one undo entry;
 *   - the dialog closed, the metamodel's canvas focused, one Cmd+Z: the metamodel has no class and no enumeration;
 *   - the largest fixture that imports (ebnfFixtures.ts «annotations CORE», no record) is imported into the same,
 *     empty again, metamodel and timed.
 * 0 page errors and 0 console errors over the run. The trunk's dev boot breaks on a vitest file (see `stubbed` below).
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/ebnf-import-probe.ts \
 *         --port 3145 --id P-2026-12-04-1145
 * Env:  EIP_OUT    JSON output (default ~/.jjodel-lanes/P-2026-12-04-1145/shots/ebnf-import-probe.json)
 *       EIP_SHOTS  the folder of the crops (default ~/.jjodel-lanes/P-2026-12-04-1145/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed, BOOT_MS } from '../smoke/states.ts';
import { forwardEbnf, spaces } from '../../src/codegen/textual/ebnfInverse';
import { FIXTURE, metamodelOf } from '../../src/codegen/textual/__tests__/spec';
import { fixtures } from '../../src/codegen/textual/__tests__/ebnfFixtures';

const URL = (process.env.PROBE_URL || 'http://localhost:3145/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.EIP_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-04-1145/shots`;
const OUT = process.env.EIP_OUT || `${SHOTS}/ebnf-import-probe.json`;
mkdirSync(SHOTS, { recursive: true });

const A2 = forwardEbnf(metamodelOf(FIXTURE), null);
const coreFixture = (await fixtures()).find(f => f.name === 'annotations CORE');
if (!coreFixture) throw new Error('no fixture «annotations CORE»');
const LARGEST = forwardEbnf(coreFixture.mm, null);
const BROKEN = 'Model ::= {Sys ;\nSys ::= "Sys" ;\n';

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

async function crop(page: Page, file: string, pad = 8) {
    const box = await page.evaluate(BOX(DIALOG)) as { x: number; y: number; w: number; h: number } | null;
    if (!box) { check(`crop ${file} has a box`, false, 'null'); return; }
    const vp = page.viewportSize() ?? { width: 1600, height: 1000 };
    const x = Math.max(0, Math.floor(box.x - pad));
    const y = Math.max(0, Math.floor(box.y - pad));
    const width = Math.min(vp.width - x, Math.ceil(box.w + 2 * pad));
    const height = Math.min(vp.height - y, Math.ceil(box.h + 2 * pad));
    await page.screenshot({ path: `${SHOTS}/${file}`, clip: { x, y, width, height } });
    console.log(`CROP  ${SHOTS}/${file}  ${width}x${height}`);
}

const DIALOG = `document.querySelector('.ebnf-import__content')`;
const BAR_BUTTON = `document.querySelector('.textual-tab__import-ebnf')`;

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
    derived: (d.querySelector('.ebnf-import__derived') || {}).textContent || null,
  };
})()`;

/** The metamodel's classes and enumerations, and the user's undo/redo lengths. */
const MM_STATE = (mmId: string) => String.raw`(async () => {
  const j = await import('/src/joiner/index.ts');
  const sr = await import('/src/codegen/textual/syntaxRecord.ts');
  const L = j.store.getState().idlookup;
  const ids = sr.elementIdsOf(L, ${JSON.stringify(mmId)});
  const h = (window.statehistory && window.statehistory[j.DUser.current]) || { undoable: [], redoable: [] };
  return { classes: Object.keys(ids.classes).length, enums: Object.keys(ids.enums).length, features: Object.keys(ids.features).length, undo: h.undoable.length, redo: h.redoable.length };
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

/** The metamodel row's «New model from text» in the left bar (a hover action, clicked in the DOM); the module's own
 * entry when the row is not found, recorded in `result.newModelTextVia`. */
async function openNewModelText(page: Page, mmId: string): Promise<void> {
    if (!result.leftBar) result.leftBar = await page.evaluate(`(() => ({ advanced: !!window.windoww.store.getState().advanced, codegen: localStorage.getItem('jjodel.experimental.codegen'), rows: document.querySelectorAll('.psb-item').length, actions: [...document.querySelectorAll('.psb-item-action')].map((b) => b.title) }))()`);
    const via = await page.evaluate(String.raw`(async () => {
      const b = [...document.querySelectorAll('[title="New model from text"]')][0];
      if (b) { b.click(); return 'left bar'; }
      const t = await import('/src/codegen/textual/ui/openTextualTab.tsx');
      t.openNewModelTab(${JSON.stringify(mmId)});
      return 'openNewModelTab';
    })()`) as string;
    result.newModelTextVia = [...(result.newModelTextVia ?? []), via];
}

async function openDialog(page: Page): Promise<boolean> {
    await page.evaluate(`(${BAR_BUTTON})?.click()`);
    return !!(await poll<boolean>(page, `!!(${DIALOG_EDITOR})`, 15000));
}

async function importText(page: Page, label: string, text: string): Promise<{ ms: number; state: any }> {
    await setText(page, text);
    const ready = await poll<any>(page, String.raw`(() => { const s = ${DIALOG_STATE}; return s && s.importDisabled === false ? s : null; })()`, 15000);
    check(`${label}: Import is enabled on the pasted EBNF`, !!ready, ready);
    const t0 = Date.now();
    await page.evaluate(String.raw`[...(${DIALOG}).querySelectorAll('.confirm-dialog-actions button')].find((b) => /Import/.test(b.textContent)).click()`);
    const done = await poll<any>(page, String.raw`(() => { const s = ${DIALOG_STATE}; return s && s.run ? s : null; })()`, 180000);
    return { ms: Date.now() - t0, state: done };
}

async function closeDialog(page: Page) {
    await page.evaluate(String.raw`[...(${DIALOG}).querySelectorAll('.confirm-dialog-actions button')].find((b) => /Close|Cancel/.test(b.textContent)).click()`);
    await poll<boolean>(page, `!(${DIALOG})`, 5000);
}

// ── Main ──────────────────────────────────────────────────────────────────────────────────────

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
await seed(ctx, true);
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await ctx.addInitScript(() => { if (!sessionStorage.getItem('eip.started')) { sessionStorage.setItem('eip.started', '1'); localStorage.setItem('jjodel.experimental.codegen', 'true'); } });
// The trunk's dev boot imports a vitest file (src/index.tsx:109, `./utils/__tests__/UDComparator.test`): since a2a10dc13
// its module-level `test()` throws in the browser and the app stays blank. Not this lane's to fix: the module, which only
// exposes a console runner, is served empty, and the JSON records that it was (`stubbed`).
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
    await page.locator('input[type="text"]').first().fill(`EIP_${Date.now()}`);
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
    const s0 = await page.evaluate(MM_STATE(mmId)) as any;
    note('the metamodel before', s0);
    check('the metamodel starts empty', s0.classes === 0 && s0.enums === 0, s0);

    await openNewModelText(page, mmId);
    const button = await poll<any>(page, String.raw`(() => { const b = ${BAR_BUTTON}; return b ? { disabled: b.disabled, title: b.title } : null; })()`, 30000);
    note('the bar button', button);
    check('«Import from EBNF» is in the bar of the new-model Text tab, enabled', !!button && button.disabled === false, button);

    check('the dialog opens with a Monaco editor', await openDialog(page), '');
    await wait(page, 800);
    const empty = await page.evaluate(DIALOG_STATE) as any;
    check('empty: Import disabled, no issue', !!empty && empty.importDisabled === true && empty.issues.length === 0, empty);
    await crop(page, 'dialog_empty.png');

    // A broken EBNF: an error, Import disabled, a click on the issue moves the cursor.
    await setText(page, BROKEN);
    const broken = await poll<any>(page, String.raw`(() => { const s = ${DIALOG_STATE}; return s && s.issues.some((i) => i.startsWith('error')) ? s : null; })()`, 15000);
    result.broken = broken;
    note('broken EBNF', broken);
    check('broken: an error is listed and Import is disabled', !!broken && broken.importDisabled === true, broken);
    await page.evaluate(String.raw`(${DIALOG}).querySelector('.ebnf-import__issue--error .ebnf-import__issue-button')?.click()`);
    await wait(page, 300);
    const pos = await page.evaluate(`(() => { const ed = ${DIALOG_EDITOR}; const p = ed && ed.getPosition(); return p ? { line: p.lineNumber, column: p.column } : null; })()`) as any;
    const at = broken?.issues?.[0]?.match(/(\d+):(\d+)/);
    note('cursor after the click', pos);
    check('the click moves the cursor to the issue', !!pos && !!at && pos.line === Number(at[1]) && pos.column === Number(at[2]), { pos, issue: broken?.issues?.[0] });
    await crop(page, 'dialog_issue.png');

    // The §A.2 fixture.
    const a2 = await importText(page, '§A.2', A2);
    result.a2 = { ms: a2.ms, run: a2.state?.run, verdict: a2.state?.verdict };
    note('§A.2 import', result.a2);
    check('§A.2: every line applied', !!a2.state && /, 0 failed/.test(a2.state.run ?? ''), a2.state?.run);
    const derived: string | null = a2.state?.derived ?? null;
    check('§A.2: the metamodel prints the input EBNF up to runs of spaces', derived !== null && spaces(derived) === spaces(A2), { verdict: a2.state?.verdict });
    if (derived !== null && spaces(derived) !== spaces(A2)) result.a2.derived = derived;
    await wait(page, 500);
    await crop(page, 'dialog_imported.png');
    const s1 = await page.evaluate(MM_STATE(mmId)) as any;
    note('the metamodel after the import', s1);
    check('the import built classes and enumerations', s1.classes > 0 && s1.enums > 0, s1);
    check('the import is one undo entry', s1.undo === s0.undo + 1, { before: s0.undo, after: s1.undo });
    const after = await page.evaluate(`(() => { const b = ${BAR_BUTTON}; return b ? { disabled: b.disabled, title: b.title } : null; })()`) as any;
    check('the bar button is disabled on the built metamodel, with the reason', !!after && after.disabled && /already has/.test(after.title), after);
    await closeDialog(page);

    // One Cmd+Z on the metamodel's canvas.
    await page.evaluate(`document.querySelector('.leftbar--project [title="New model from text"]')?.closest('.psb-item')?.querySelector('.psb-item-name')?.click()`);
    await wait(page, 1500);
    await page.evaluate(`(document.querySelector('.dock-tabpane-active .editor-v2') || document.querySelector('.editor-v2'))?.focus()`);
    await wait(page, 400);
    await page.keyboard.press('Meta+z');
    const s2 = await poll<any>(page, String.raw`(async () => { const s = await ${MM_STATE(mmId)}; return s.classes === 0 && s.enums === 0 ? s : null; })()`, 10000)
        ?? await page.evaluate(MM_STATE(mmId)) as any;
    note('after one Cmd+Z', s2);
    check('one Cmd+Z leaves the metamodel empty', s2.classes === 0 && s2.enums === 0 && s2.features === 0, s2);
    result.undo = s2;

    // The largest fixture, timed, into the same metamodel, empty again.
    await openNewModelText(page, mmId);
    const again = await poll<any>(page, String.raw`(() => { const b = ${BAR_BUTTON}; return b && !b.disabled ? true : null; })()`, 15000);
    check('after the undo the bar button is enabled again', !!again, String(again));
    if (!again || !(await openDialog(page))) return;
    const big = await importText(page, 'largest', LARGEST);
    result.largest = { fixture: 'annotations CORE (no record)', inputLines: LARGEST.split('\n').length, ms: big.ms, run: big.state?.run, verdict: big.state?.verdict };
    note('largest import', result.largest);
    check('largest: every line applied and the EBNF is the input up to spaces', !!big.state && /, 0 failed/.test(big.state.run ?? '') && big.state.derived !== null && spaces(big.state.derived) === spaces(LARGEST), result.largest);
    await closeDialog(page);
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
