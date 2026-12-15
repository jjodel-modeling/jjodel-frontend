/**
 * ebnf-hints-jjsem probe (P-2026-12-15-1355): the EBNF tab's inlay hints (R-TXT-127) and the Apply's JjSem rewrite
 * (R-TXT-126), in the real app.
 *
 * Fresh context, Advanced mode, the experimental codegen setting on. New Project, «Create Your First Metamodel», then,
 * through the module's own entries: tiny2.ebnf with `Block.stmts` left to default (`{Stmt_}`) is imported, tiny2.opsem
 * written as the language's JjSem, the EBNF tab opened:
 *   - the editor shows the hint `stmts+=` before `Stmt_` (crop ebnf_inlay_hints.png);
 *   - the text is edited (`{statements+=Stmt_}`, While's `cond=` -> `test=`): the preview lists the two renames, neither
 *     marked (derived) since both names are written out, and one JjSem row per rewritten line (crop ebnf_jjsem_preview.png);
 *   - Apply: the JjSem text reads `k.statements` and `w.test`, the features are renamed, one undo entry more;
 *   - one undo: the JjSem text and the feature names are back.
 * 0 page errors and 0 console errors over the run.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/ebnf-hints-jjsem-probe.ts \
 *         --port 3146 --id P-2026-12-15-1355
 * Env:  EHP_SHOTS  the folder of the crops and the JSON (default ~/.jjodel-lanes/P-2026-12-15-1355/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, BOOT_MS } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3146/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.EHP_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-15-1355/shots`;
const OUT = `${SHOTS}/ebnf-hints-jjsem-probe.json`;
mkdirSync(SHOTS, { recursive: true });

const FIX = join(dirname(fileURLToPath(import.meta.url)), '../../src/model/opsem/__tests__/fixtures/tiny2');
const TINY2 = readFileSync(join(FIX, 'tiny2.ebnf'), 'utf8');
const SEM = readFileSync(join(FIX, 'tiny2.opsem'), 'utf8');
const BASE = TINY2.replace('{stmts+=Stmt_}', '{Stmt_}');
const EDITED = BASE.replace('{Stmt_}', '{statements+=Stmt_}').replace(/^(While .*)cond=/m, '$1test=');
if (BASE === TINY2 || EDITED === BASE) throw new Error('the fixture no longer has the bindings the probe edits');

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

const TAB = `document.querySelector('.ebnf-tab')`;
const EDITOR = String.raw`(() => {
  const host = document.querySelector('.ebnf-tab__editor');
  const eds = (window.monaco && window.monaco.editor.getEditors()) || [];
  return eds.find((e) => host && host.contains(e.getDomNode())) || null;
})()`;

async function crop(page: Page, expr: string, file: string, pad = 4) {
    const box = await page.evaluate(String.raw`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`) as { x: number; y: number; w: number; h: number } | null;
    if (!box) { check(`crop ${file} has a box`, false, 'null'); return; }
    const vp = page.viewportSize() ?? { width: 1600, height: 1000 };
    const x = Math.max(0, Math.floor(box.x - pad));
    const y = Math.max(0, Math.floor(box.y - pad));
    const width = Math.min(vp.width - x, Math.ceil(box.w + 2 * pad));
    const height = Math.min(vp.height - y, Math.ceil(box.h + 2 * pad));
    await page.screenshot({ path: `${SHOTS}/${file}`, clip: { x, y, width, height } });
    console.log(`CROP  ${SHOTS}/${file}  ${width}x${height}`);
}

/** The JjSem text, the features of Block and While, and the user's undo length. */
const STATE = (mmId: string) => String.raw`(async () => {
  const j = await import('/src/joiner/index.ts');
  const sr = await import('/src/codegen/textual/syntaxRecord.ts');
  const t = await import('/src/codegen/textual/ui/openTextualTab.tsx');
  const L = j.store.getState().idlookup;
  const ids = sr.elementIdsOf(L, ${JSON.stringify(mmId)});
  const feats = Object.values(ids.features).filter((f) => f.owner === 'Block' || f.owner === 'While').map((f) => f.owner + '.' + f.name).sort();
  const h = (window.statehistory && window.statehistory[j.DUser.current]) || { undoable: [] };
  return { sem: t.storedSemantics(L, ${JSON.stringify(mmId)}), feats, undo: h.undoable.length };
})()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
await seed(ctx, true);
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await ctx.addInitScript(() => { if (!sessionStorage.getItem('ehp.started')) { sessionStorage.setItem('ehp.started', '1'); localStorage.setItem('jjodel.experimental.codegen', 'true'); } });
// As ebnf-import-probe.ts: the dev boot imports a vitest file whose module-level `test()` throws in the browser.
const stubbed: string[] = [];
await ctx.route(/\/src\/utils\/__tests__\/UDComparator\.test\.ts/, (route) => {
    stubbed.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export {};\n' });
});
const page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message.slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 400)); });
const result: Record<string, any> = { url: URL };

async function main(): Promise<void> {
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store)`, 120000);
    await wait(page, BOOT_MS + 3000);
    await page.locator('button', { hasText: /New Project/i }).first().click();
    await wait(page, 1200);
    await page.locator('input[type="text"]').first().fill(`EHP_${Date.now()}`);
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

    const imported = await page.evaluate(String.raw`(async () => {
      const t = await import('/src/codegen/textual/ui/openTextualTab.tsx');
      const r = await t.importEbnf(${JSON.stringify(mmId)}, ${JSON.stringify(BASE)});
      const w = t.writeTextualSemantics(${JSON.stringify(mmId)}, ${JSON.stringify(SEM)});
      return { ran: r.ran, applied: r.applied, failed: r.failed, difference: r.difference, message: r.message, wrote: w };
    })()`);
    note('import + JjSem', imported);
    await wait(page, 1500);
    const s0 = await page.evaluate(STATE(mmId)) as any;
    note('before', { feats: s0.feats, undo: s0.undo, semHasStmts: s0.sem.includes('k.stmts') });
    check('tiny2 imported with Block.stmts defaulted and the JjSem text stored', s0.feats.includes('Block.stmts') && s0.feats.includes('While.cond') && s0.sem === SEM, s0.feats);

    await page.evaluate(String.raw`(async () => { const t = await import('/src/codegen/textual/ui/openTextualTab.tsx'); t.openEbnfTab(${JSON.stringify(mmId)}); })()`);
    const ready = await poll<boolean>(page, `!!(${EDITOR})`, 20000);
    check('the EBNF tab opens with a Monaco editor', !!ready, '');
    const shown = await poll<string>(page, String.raw`(() => { const v = document.querySelector('.ebnf-tab__editor .view-lines'); return v && /stmts\+=/.test(v.textContent) ? v.textContent : null; })()`, 15000);
    const editorText = await page.evaluate(`(() => { const e = ${EDITOR}; return e ? e.getModel().getValue() : null; })()`) as string | null;
    check('the hint `stmts+=` shows in the editor and is not in its text', !!shown && !!editorText && editorText.includes('{Stmt_}') && !editorText.includes('stmts+='), { shown: !!shown });
    await wait(page, 600);
    await crop(page, TAB, 'ebnf_inlay_hints.png');

    await page.evaluate(String.raw`(() => { const e = ${EDITOR}; const m = e.getModel(); e.focus(); e.executeEdits('probe', [{ range: m.getFullModelRange(), text: ${JSON.stringify(EDITED)} }]); })()`);
    const preview = await poll<string[]>(page, String.raw`(() => { const rows = [...document.querySelectorAll('.ebnf-tab .ebnf-tab__row')].map((r) => r.textContent.trim().replace(/\s+/g, ' ')); return rows.some((r) => r.startsWith('JjSem')) ? rows : null; })()`, 60000);
    note('preview rows', preview);
    result.preview = preview;
    // `statements+=` is written out, so the rename is not marked (derived): that mark is for a name the text gives by default.
    check('the preview lists the two renames (neither derived) and the JjSem lines',
        !!preview && preview.some((r) => /Block\.stmts → Block\.statements$/.test(r)) && preview.some((r) => /While\.cond → While\.test$/.test(r)) && preview.filter((r) => r.startsWith('JjSem')).length === 3, preview);
    await crop(page, TAB, 'ebnf_jjsem_preview.png');

    const enabled = await poll<boolean>(page, `(() => { const b = document.querySelector('.ebnf-tab__apply'); return b && !b.disabled; })()`, 15000);
    check('Apply is enabled', !!enabled, '');
    await page.evaluate(`document.querySelector('.ebnf-tab__apply').click()`);
    const s1 = await poll<any>(page, String.raw`(async () => { const s = await ${STATE(mmId)}; return s.feats.includes('Block.statements') && s.undo > ${s0.undo} ? s : null; })()`, 60000)
        ?? await page.evaluate(STATE(mmId)) as any;
    await wait(page, 1500);
    const s1b = await page.evaluate(STATE(mmId)) as any;
    const expected = SEM.replace('k.stmts', 'k.statements').replace(/w\.cond/g, 'w.test');
    note('after Apply', { feats: s1b.feats, undo: s1b.undo });
    check('Apply: features renamed, JjSem rewritten, one undo entry', s1b.feats.includes('Block.statements') && s1b.feats.includes('While.test') && s1b.sem === expected && s1b.undo === s0.undo + 1, { feats: s1b.feats, undo: [s0.undo, s1.undo, s1b.undo], sem: s1b.sem === expected });

    await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); j.UndoAction.new(1, j.DUser.current, false).commit(); })()`);
    const s2 = await poll<any>(page, String.raw`(async () => { const s = await ${STATE(mmId)}; return s.feats.includes('Block.stmts') ? s : null; })()`, 15000)
        ?? await page.evaluate(STATE(mmId)) as any;
    note('after one undo', { feats: s2.feats, undo: s2.undo });
    check('one undo: names and JjSem text back', s2.feats.includes('Block.stmts') && s2.feats.includes('While.cond') && s2.sem === SEM, { feats: s2.feats, sem: s2.sem === SEM });
    result.states = { before: s0.feats, applied: s1b.feats, undone: s2.feats };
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
