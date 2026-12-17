/**
 * jjsem-optional-slot probe (P-2026-12-16-2202): `x.f ?? T` in the real app, on Pascal-0, by the path a user takes.
 *
 * One fresh context, Advanced mode, the experimental codegen setting on:
 *   1. dashboard «New Project», «Create Your First Metamodel»;
 *   2. Tools › «Import from EBNF…», the text of pascal0.ebnf pasted, Import;
 *   3. the Simulation profile «Operational semantics» on the metamodel;
 *   4. the language chip › Semantics, the text of pascal0.frag.opsem pasted, Save, the Fragments view: the If card
 *      draws the choice on else beside the test (crop jjsem_optional_slot_choice.png);
 *   5. the text without the fallback (`false -> i.else`): the If card's To complete names `i.else ?? ...` and the
 *      editor marks the target (crop jjsem_optional_slot_error.png);
 *   6. a click on the choice node selects the false branch; the bar's Fallback opens its box (crop
 *      jjsem_optional_slot_bar.png); `final`, Enter: the editor text is the fixture again; the bar's Undo gives the
 *      text without the fallback back.
 * Every step says the path it took: `ui` when driven by clicks and typing, `internal` with the function the entry calls.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/jjsem-optional-slot-probe.ts \
 *         --port 3742 --id P-2026-12-16-2202
 * Env:  OS_SHOTS  the folder of the crops and the JSON (default ~/.jjodel-lanes/P-2026-12-16-2202/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, BOOT_MS } from '../smoke/states.ts';
import { JjodelEvents } from '../../src/events/registry';

const URL = (process.env.PROBE_URL || 'http://localhost:3742/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.OS_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-16-2202/shots`;
const OUT = `${SHOTS}/jjsem-optional-slot-probe.json`;
mkdirSync(SHOTS, { recursive: true });

const FIX = join(dirname(fileURLToPath(import.meta.url)), '../../src/model/opsem/__tests__/fixtures/pascal0');
const read = (n: string) => readFileSync(join(FIX, n), 'utf8');
const EBNF = read('pascal0.ebnf');
const SEM = read('pascal0.frag.opsem');
const ALONE = SEM.replace('false -> i.else ?? final', 'false -> i.else');
if (ALONE === SEM) throw new Error('the fixture holds no `false -> i.else ?? final`');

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
  choice: [...c.querySelectorAll('g[data-node^="choice:"]')].map((g) => ({ node: g.getAttribute('data-node'), rule: g.getAttribute('data-rule'), text: (g.querySelector('text') || {}).textContent })),
  tests: [...c.querySelectorAll('g[data-node^="test:"]')].map((g) => (g.querySelector('text') || {}).textContent),
  labels: [...c.querySelectorAll('g.opsem-graph__tag[data-edge^="link:choice:"] text')].map((t) => t.textContent),
  exits: [...c.querySelectorAll('g.opsem-graph__edge[data-edge^="link:choice:"]')].map((g) => g.getAttribute('data-edge')),
  todo: [...c.querySelectorAll('.opsem-frag__todo-item')].map((li) => ({ text: li.textContent, message: li.getAttribute('aria-label') })),
  error: (c.querySelector('.opsem-frag__error') || {}).textContent || null,
}; })()`;
const BAR = `document.querySelector('.opsem-frags__bar')`;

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
    const withFallback = await poll<any>(page, String.raw`(() => { const s = ${CARD_STATE}; return s && s.choice.length ? s : null; })()`, 20000);
    note('If card, with the fallback', withFallback);
    check('the If card draws the choice on else beside the test, two exits, one label `null`, no To complete, no error',
        !!withFallback && withFallback.choice.length === 1 && withFallback.tests.length === 1 && withFallback.exits.length === 2
        && withFallback.labels.length === 1 && withFallback.labels[0] === 'null'
        && withFallback.todo.length === 0 && withFallback.error === null, withFallback);
    const markersOk = await page.evaluate(MARKERS) as any[] | null;
    note('markers with the fallback', markersOk);
    check('no error marker in the editor with the fallback', !!markersOk && markersOk.filter((m) => m.severity === 8).length === 0, markersOk);
    await page.evaluate(`${CARD}?.scrollIntoView({ block: 'center' })`);
    await wait(page, 500);
    await crop(page, 'jjsem_optional_slot_choice.png', CARD);
    // Alfonso 2026-12-17 13:49: the exit to else has no label; a click on its edge still selects the arc.
    const bare = await page.evaluate(String.raw`(() => { const c = ${CARD}; if (!c) return null; const g = [...c.querySelectorAll('g.opsem-graph__edge[data-edge^="link:choice:"]')].find((x) => !c.querySelector('g.opsem-graph__tag[data-edge="' + x.getAttribute('data-edge') + '"]')); return g ? g.getAttribute('data-edge') : null; })()`) as string | null;
    note('the unlabelled exit of the choice', bare);
    if (bare) await page.locator(`article.opsem-frag[aria-label="Fragment of If"] g.opsem-graph__edge[data-edge="${bare}"]`).dispatchEvent('click');
    const bareSel = await poll<string[]>(page, String.raw`(() => { const s = [...(${CARD}?.querySelectorAll('g.opsem-graph__edge--selected') ?? [])].map((g) => g.getAttribute('data-edge')); return s.length ? s : null; })()`, 5000);
    check('a click on the unlabelled exit selects the arc of the false branch (its exits drawn selected)',
        !!bare && !!bareSel && bareSel.includes(bare) && bareSel.some((k) => /^rule:\d+$/.test(k)), bareSel);
    // A second click on the selected arc takes the selection back (the reducer's toggle): the next steps start from none.
    if (bare) await page.locator(`article.opsem-frag[aria-label="Fragment of If"] g.opsem-graph__edge[data-edge="${bare}"]`).dispatchEvent('click');
    const deselected = await poll<boolean>(page, String.raw`(() => !${CARD}?.querySelector('g.opsem-graph__edge--selected'))()`, 5000);
    check('a second click on it takes the selection back', !!deselected, '');

    // 5. The text without the fallback: the error at the target, To complete names the fix.
    const pasted = await setEditor(page, SEM_EDITOR, ALONE, true);
    check('the editor takes the text without the fallback', pasted, '');
    path('the text without the fallback', 'ui: the editor text replaced (as a paste) by the fixture without `?? final`');
    const alone = await poll<any>(page, String.raw`(() => { const s = ${CARD_STATE}; return s && s.todo.length ? s : null; })()`, 20000);
    note('If card, without the fallback', alone);
    check('To complete in If names i.else ?? ...', !!alone && alone.todo.some((t: any) => t.text === 'i.else ?? ...'), alone);
    const markers = await poll<any[]>(page, String.raw`(() => { const m = ${MARKERS}; return m && m.some((x) => /else/.test(x.message)) ? m : null; })()`, 10000);
    note('markers without the fallback', markers);
    const line = ALONE.split('\n').findIndex((l) => /false -> i\.else\s*$/.test(l)) + 1;
    const col = (ALONE.split('\n')[line - 1] ?? '').indexOf('i.else') + 1;
    const at = markers?.find((m) => m.line === line && m.col === col);
    check('the editor marks the target i.else of the false branch, its message names the fallback', !!at && /\?\?/.test(at.message), { line, col, at });
    await page.evaluate(`${CARD}?.scrollIntoView({ block: 'center' })`);
    await wait(page, 500);
    await crop(page, 'jjsem_optional_slot_error.png', CARD);
    const problems = await page.evaluate(`[...document.querySelectorAll('.textual-tab__problems')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.textContent.trim().replace(/\\s+/g, ' ').slice(0, 400))`);
    note('the Problems of the semantics', problems);
    await crop(page, 'jjsem_optional_slot_error_problems.png', `[...document.querySelectorAll('.textual-tab__problems')].find((x) => x.getBoundingClientRect().width > 0)`);

    // 6. The bar on the fallback: the false branch selected by a click on its label (no choice node without a fallback).
    const falseTag = page.locator('article.opsem-frag[aria-label="Fragment of If"] g.opsem-graph__tag', { hasText: /\bfalse\b/ }).first();
    const clicked = await falseTag.click({ timeout: 5000 }).then(() => true).catch((e) => { note('false label click', String(e).slice(0, 200)); return false; });
    check('a click on the label of the false branch', clicked, '');
    const selected = await poll<string>(page, String.raw`(() => { const g = ${CARD}?.querySelector('g.opsem-graph__edge--selected'); return g ? g.getAttribute('data-edge') : null; })()`, 5000);
    check('it selects the arc of the false branch', !!selected, String(selected));
    const offered = await poll<boolean>(page, `!!document.querySelector('.opsem-frags__bar [data-op="fallback"]:not([disabled])')`, 5000);
    check('the bar offers Fallback on it', !!offered, '');
    if (!offered) return;
    await page.locator('.opsem-frags__bar [data-op="fallback"]').click();
    path('fallback', 'ui: the bar button Fallback, `final` typed, Enter');
    const box = page.locator('.opsem-frags__bar-box input[aria-label="Fallback"]');
    const boxOpen = await box.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
    check('the Fallback box opens in the bar', boxOpen, '');
    if (!boxOpen) return;
    await box.fill('final');
    await wait(page, 300);
    await crop(page, 'jjsem_optional_slot_bar.png', BAR);
    await box.press('Enter');
    const written = await poll<boolean>(page, `(async () => (${JSON.stringify(SEM)}) === (${SEM_ED})?.getModel().getValue())()`, 10000);
    const after = await editorText(page);
    check('Enter writes the fix: the editor text equals the fixture', !!written, after === null ? null : { len: after.length, hasFix: after.includes('false -> i.else ?? final') });
    const fixed = await poll<any>(page, String.raw`(() => { const s = ${CARD_STATE}; return s && s.choice.length && !s.todo.length ? s : null; })()`, 10000);
    check('the If card is complete again', !!fixed, fixed);
    // With the fallback written, a click on the choice node selects its arc and Fallback opens on the fallback written.
    const choice = page.locator('article.opsem-frag[aria-label="Fragment of If"] g[data-node^="choice:"]').first();
    // The selection stays on the arc after the patch, so the choice is lit already; a click on a selected item clears it
    // (the reducer's toggle), the next one selects again.
    const CHOICE_SEL = String.raw`(() => { const g = ${CARD}?.querySelector('g[data-node^="choice:"]'); return g && g.classList.contains('opsem-frag__selected') ? g.getAttribute('data-rule') : null; })()`;
    const kept = await page.evaluate(CHOICE_SEL);
    note('the selection after the patch lights the choice', kept);
    if (kept) await choice.click({ timeout: 5000 }).catch(() => {});
    await wait(page, 300);
    const cleared = await page.evaluate(CHOICE_SEL);
    const onChoice = await choice.click({ timeout: 5000 }).then(() => true).catch((e) => { note('choice click', String(e).slice(0, 200)); return false; });
    const choiceSel = cleared === null ? await poll<string>(page, CHOICE_SEL, 5000) : null;
    check('a click on the choice node selects its arc', onChoice && !!choiceSel, String(choiceSel));
    const reopen = await page.locator('.opsem-frags__bar [data-op="fallback"]').click({ timeout: 5000 }).then(() => true).catch(() => false);
    const value = reopen ? await box.inputValue({ timeout: 5000 }).catch(() => null) : null;
    check('Fallback opens on the fallback written', value === 'final', String(value));
    if (value !== null) await box.press('Escape');
    await wait(page, 300);
    const undo = page.locator('.opsem-frags__bar button[title^="Undo the last edit"]');
    await undo.click();
    path('undo', 'ui: the bar button Undo');
    const undone = await poll<boolean>(page, `(async () => (${JSON.stringify(ALONE)}) === (${SEM_ED})?.getModel().getValue())()`, 10000);
    check('Undo gives the text without the fallback back, in one step', !!undone, '');
}

try {
    await run();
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
