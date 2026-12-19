/**
 * jjsem-fragment-run probe (P-2026-12-19-1415, R-OPS-79): the run inside the fragments, in the real app on Pascal-0.
 *
 * `Pascal-0.jjodel` in a fresh profile (as jjsem-breakpoint-turn-probe): goldbach's canvas, its Text tab beside it, the
 * tab's Semantics mode, the Fragments view. With no run the view is today's. Then the Simulation pill, Debug, Reset, three
 * Steps (crop demo_step3), Step back, the breakpoint on the For line and Play (crop goldbach_for), «All fragments» (the
 * cards of today) and «Run», a click on a name of the path, one Step; Steps until the path is deeper than four
 * (crop deep); Play until the run ends (crop end). At every stop: one filled node; the innermost card is the statement
 * the Text tab marks; between two steps in the same construct the cards do not move.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/jjsem-fragment-run-probe.ts \
 *         --port 3761 --id P-2026-12-19-1415
 * Env:  FR_SHOTS  the folder of the crops and the JSON (default ~/.jjodel-lanes/P-2026-12-19-1415/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed, BOOT_MS } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3761/').replace(/\/$/, '');
if (/:(3000|3001|3003|3080)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3080');
const SHOTS = process.env.FR_SHOTS || `${homedir()}/.jjodel-lanes/P-2026-12-19-1415/shots`;
const OUT = `${SHOTS}/jjsem-fragment-run-probe.json`;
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

const BOX = (expr: string) => String.raw`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`;
const VIEW = `document.querySelector('.opsem-frags__view')`;
/** The view cut at the bottom of its lowest card and at the right of its rightmost one: a crop with no empty margin. */
const VIEW_CARDS = String.raw`(() => { const v = ${VIEW}; if (!v) return null; const r = v.getBoundingClientRect(); const cs = [...v.querySelectorAll('article.opsem-frag')].map((c) => c.getBoundingClientRect()); const bar = v.querySelector('.opsem-frags__run-bar'); const right = Math.min(r.right, Math.max(r.left + 1, ...cs.map((c) => c.right), bar ? bar.getBoundingClientRect().right : 0)); const bottom = Math.min(r.bottom, Math.max(r.top + 1, ...cs.map((c) => c.bottom))); return { getBoundingClientRect: () => ({ x: r.x, y: r.y, width: right - r.x, height: bottom - r.y }) }; })()`;

async function crop(page: Page, file: string, expr: string, pad = 1) {
    const box = await page.evaluate(BOX(expr)) as { x: number; y: number; w: number; h: number } | null;
    if (!box || box.w === 0 || box.h === 0) { check(`crop ${file} has a box`, false, box); return; }
    const vp = page.viewportSize() ?? { width: 1800, height: 1200 };
    const x = Math.max(0, Math.floor(box.x - pad));
    const y = Math.max(0, Math.floor(box.y - pad));
    const width = Math.min(vp.width - x, Math.ceil(box.w + 2 * pad));
    const height = Math.min(vp.height - y, Math.ceil(box.h + 2 * pad));
    if (width <= 0 || height <= 0) { check(`crop ${file} is on screen`, false, box); return; }
    await page.screenshot({ path: `${SHOTS}/${file}`, clip: { x, y, width, height } });
    console.log(`CROP  ${SHOTS}/${file}  ${width}x${height}`);
}

/** The run of `modelId`: steps and the position. */
const RUN = (modelId: string) => String.raw`(async () => {
  const s = await import('/src/components/editor-v2/sim/simRunState.ts');
  const r = s.getSimRun(${JSON.stringify(modelId)});
  if (!r) return null;
  return { steps: (r.trace || []).length };
})()`;

/** What the Fragments view shows: the run bar, the path, the cards with their boxes, the filled nodes, the open parts. */
const SHOWN = String.raw`(() => {
  const v = document.querySelector('.opsem-frags__view');
  if (!v) return null;
  const cards = [...v.querySelectorAll('article.opsem-frag')];
  return {
    run: v.classList.contains('opsem-frags__view--run'),
    bar: !!v.querySelector('.opsem-frags__run-bar'),
    toggle: (v.querySelector('.opsem-frags__run-toggle') || {}).textContent || null,
    path: [...v.querySelectorAll('.opsem-frags__run-step')].map((b) => b.textContent),
    shownSteps: [...v.querySelectorAll('.opsem-frags__run-step--shown')].map((b) => b.textContent),
    cards: cards.map((c) => { const r = c.getBoundingClientRect(); return { label: c.getAttribute('aria-label'), cls: (c.querySelector('.opsem-frag__cls') || {}).textContent, place: (c.querySelector('.opsem-frag__run-place') || {}).textContent || null, band: (c.querySelector('.opsem-frag__band--run') || {}).title || null, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }),
    filled: v.querySelectorAll('.opsem-frag__run-current').length,
    filledIn: cards.findIndex((c) => !!c.querySelector('.opsem-frag__run-current')),
    open: v.querySelectorAll('.opsem-frag__run-open').length,
    taken: v.querySelectorAll('.opsem-graph__edge--taken').length,
    ofList: [...v.querySelectorAll('.opsem-frag__note--run')].map((t) => t.textContent + ' ' + getComputedStyle(t).fill),
    editBar: !!v.querySelector('.opsem-frags__bar'),
    innerInPane: (() => { const row = v.querySelector('.opsem-frags--run'); const c = cards[cards.length - 1]; if (!row || !c) return null; const a = row.getBoundingClientRect(), b = c.getBoundingClientRect(); return b.left >= a.left - 1 && b.right <= a.right + 1; })(),
  };
})()`;

/** The line the Text tab marks as current (its decoration `textual-tab__sim-current`), from any Monaco editor showing it. */
const MARKED = String.raw`(() => {
  const eds = (window.monaco && window.monaco.editor.getEditors()) || [];
  for (const e of eds) {
    const m = e.getModel();
    if (!m) continue;
    const d = m.getAllDecorations().find((x) => x.options.className === 'textual-tab__sim-current');
    if (d) return { line: d.range.startLineNumber, text: m.getLineContent(d.range.startLineNumber).trim(), readOnly: e.getOption(window.monaco.editor.EditorOption.readOnly) };
  }
  return null;
})()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1800, height: 1200 }, acceptDownloads: true });
await seed(ctx, true);
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await ctx.addInitScript(`(() => { if (!sessionStorage.getItem('fr')) { sessionStorage.setItem('fr', '1'); localStorage.setItem('jjodel.experimental.codegen', 'true'); } })()`);
await ctx.route(/\/src\/utils\/__tests__\/UDComparator\.test\.ts/, (route: any) => route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export {};\n' }));
const page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message.slice(0, 300)));
page.on('console', (m: any) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });
const hideToasts = () => page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner, .tips-card { pointer-events: none !important; display: none !important; }' }).catch(() => {});

type Shown = { run: boolean; bar: boolean; toggle: string | null; path: string[]; shownSteps: string[]; cards: { label: string; cls: string; place: string | null; band: string | null; x: number; y: number; w: number; h: number }[]; filled: number; filledIn: number; open: number; taken: number; ofList: string[]; editBar: boolean; innerInPane: boolean | null };
const shown = () => page.evaluate(SHOWN) as Promise<Shown | null>;
const btn = (title: string) => `[...window.__fr.querySelectorAll('button.sim-panel__btn')].find((b) => ${title === 'Step' ? `/^Step/.test(b.title) && b.title !== 'Step back'` : `b.title === ${JSON.stringify(title)}`})`;
const stepTimes: number[] = [];

/** One press of a panel button; for Step and Step back, the time from the click to the frame after the view changed. */
async function press(title: string): Promise<number | null> {
    const ms = await page.evaluate(String.raw`(async () => {
      const b = ${btn(title)};
      if (!b || b.disabled) return null;
      const v = document.querySelector('.opsem-frags__view');
      const before = v ? v.innerHTML : '';
      const t0 = performance.now();
      b.click();
      const end = t0 + 5000;
      while (performance.now() < end) {
        await new Promise((r) => requestAnimationFrame(r));
        const w = document.querySelector('.opsem-frags__view');
        if (w && w.innerHTML !== before) { await new Promise((r) => requestAnimationFrame(r)); return performance.now() - t0; }
      }
      return -1;
    })()`) as number | null;
    if (ms !== null && ms >= 0 && /^Step$/.test(title)) stepTimes.push(ms);
    await wait(page, 250);
    return ms;
}

/** The invariants of one stop of the run: one filled node, on the innermost card, which is the statement the Text tab marks. */
async function invariants(label: string): Promise<Shown | null> {
    const s = await shown();
    const marked = await page.evaluate(MARKED) as { line: number; text: string; readOnly: boolean } | null;
    if (!s || !s.run) { check(`${label}: the view shows the run`, false, s ? { run: s.run, bar: s.bar } : null); return s; }
    check(`${label}: one filled node, on the innermost card shown`, s.filled === 1 && s.filledIn === s.cards.length - 1, { filled: s.filled, filledIn: s.filledIn, cards: s.cards.length });
    const inner = s.cards[s.cards.length - 1];
    check(`${label}: the innermost card is inside the pane, not scrolled out`, s.innerInPane === true, s.innerInPane);
    // The marked line's first words are inside the innermost card's piece of program (its band text).
    const head = marked ? marked.text.replace(/\s+/g, ' ').replace(/[;]$/, '').slice(0, 18) : null;
    const band = (inner?.band ?? '').replace(/\s+/g, ' ');
    // The Text tab marks a whole line, which may hold several statements (`repeat prime := true; d := 2; ...`): the
    // statement's text up to its first cut list is inside the marked line, or the line's first words inside the statement.
    const line = marked ? marked.text.replace(/\s+/g, ' ') : '';
    const lead = band.split('…')[0].trim();
    check(`${label}: the innermost card is the statement the Text tab marks`, !!head && (band.includes(head) || (lead.length > 0 && line.includes(lead))), { marked: marked?.text ?? null, inner: inner ? `${inner.cls} ${inner.place}` : null, band: inner?.band?.slice(0, 80) ?? null });
    return s;
}

const sameBoxes = (a: Shown | null, b: Shown | null) => !!a && !!b && a.cards.length === b.cards.length && a.cards.every((c, i) => c.label === b.cards[i].label && c.x === b.cards[i].x && c.y === b.cards[i].y);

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
    path('canvas', 'internal: DockManager.open2 on goldbach, as jjsem-breakpoint-turn-probe');
    await wait(page, 4000);
    await hideToasts();
    const beside = await page.evaluate(String.raw`(async () => { const o = await import('/src/codegen/textual/ui/openTextualTab.tsx'); return o.openTextualTabBeside(${JSON.stringify(goldbach)}); })()`);
    path('text', `internal: openTextualTabBeside on goldbach (${String(beside)})`);
    await wait(page, 5000);

    // The breakpoint slot of the For line, read now while the Text mode shows (clicked later).
    const FOR_SLOT = String.raw`(() => {
      for (const ed of document.querySelectorAll('.monaco-editor')) {
        if (ed.getBoundingClientRect().width === 0) continue;
        const line = [...ed.querySelectorAll('.view-lines .view-line')].find((l) => /for\s+k\s+:=\s+2\s+to\s+15\s+do/.test(l.textContent || ''));
        if (!line) continue;
        const row = [...ed.querySelectorAll('.margin-view-overlays > div')].find((d) => d.style.top === line.style.top);
        const bp = row && row.querySelector('.textual-tab__bp');
        if (!bp) return null;
        const r = bp.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
      return null;
    })()`;
    const slot = await poll<{ x: number; y: number }>(page, FOR_SLOT, 30000);
    check('the For line of the Text tab holds a breakpoint slot', !!slot, slot);
    if (!slot) { await page.screenshot({ path: `${SHOTS}/jjsem_fragment_run_failure.png` }).catch(() => {}); return; }
    await page.mouse.click(slot.x, slot.y);
    path('breakpoint', 'ui: a click in the gutter of the line `for k := 2 to 15 do`');
    check('the gutter shows the breakpoint on', !!await poll<boolean>(page, `!!document.querySelector('.textual-tab__bp--on')`, 5000), '');

    // The Semantics mode of the Text tab, then the Fragments view.
    const sem = await page.evaluate(`(() => { const b = [...document.querySelectorAll('.textual-tab__modes[aria-label="Shown text"] .textual-tab__mode')].find((x) => /Semantics/.test(x.textContent) && x.getBoundingClientRect().width > 0); if (!b) return false; b.click(); return true; })()`);
    check('the Text tab has the Semantics mode', !!sem, '');
    path('semantics', 'ui: the Semantics mode of the Text tab of goldbach');
    await wait(page, 2500);
    const frag = await poll<boolean>(page, `(() => { const b = [...document.querySelectorAll('.textual-tab__semantics .textual-tab__mode')].find((x) => /^Fragments$/.test(x.textContent.trim()) && x.getBoundingClientRect().width > 0); if (!b) return false; b.click(); return true; })()`, 10000);
    check('the Fragments view toggle is there', !!frag, '');
    path('fragments', 'ui: the Fragments view of the Semantics mode');
    await poll<boolean>(page, `!!document.querySelector('article.opsem-frag')`, 20000);
    await wait(page, 1000);
    const today = await shown();
    note('no run', today && { bar: today.bar, cards: today.cards.map((c) => c.cls) });
    check('with no run the view is today\'s: no run bar, one card per fragment, the edit bar', !!today && !today.run && !today.bar && today.cards.length >= 7 && today.editBar, today && { run: today.run, bar: today.bar, cards: today.cards.length, editBar: today.editBar });

    // The pill, Debug, Reset.
    check('the Simulation pill shows', !!await poll<boolean>(page, `!!document.querySelector('.sim-panel')`, 20000), '');
    await page.evaluate(`[...document.querySelectorAll('.sim-panel--closed .sim-panel__chip')].filter((x) => x.getBoundingClientRect().width > 0).forEach((b) => b.click())`);
    const picked = await poll<boolean>(page, `(() => { const ps = [...document.querySelectorAll('.sim-panel--open')].filter((x) => x.getBoundingClientRect().width > 0 && x.querySelector('.sim-panel__modes')); const p = ps[ps.length - 1]; if (!p) return false; window.__fr = p; return true; })()`, 10000);
    check('the panel opens', !!picked, '');
    if (!picked) return;
    await page.evaluate(`(() => { const b = [...window.__fr.querySelectorAll('.sim-panel__mode')].find((x) => x.textContent.trim() === 'Debug'); if (b) b.click(); })()`);
    await wait(page, 800);
    await page.evaluate(`(() => { const s = window.__fr.querySelector('select[aria-label="Choices"]'); if (s) { s.value = 'random'; s.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
    const limit = page.locator('input[aria-label="Play step limit"]').first();
    if (await limit.count()) { await limit.fill('2000'); await limit.press('Enter').catch(() => {}); }
    await press('Reset');
    path('reset', 'ui: the pill, Debug, Reset');
    await poll<boolean>(page, `!!document.querySelector('.opsem-frags__view--run')`, 15000);
    const s0 = await invariants('start');
    note('start', s0 && { path: s0.path, cards: s0.cards.map((c) => `${c.cls} ${c.place}`) });

    // Three Steps, the crop of step 3, Step back.
    for (let i = 1; i <= 3; i++) note(`step ${i} ms`, await press('Step'));
    const s3 = await invariants('step 3');
    note('step 3', s3 && { path: s3.path, cards: s3.cards.map((c) => `${c.cls} ${c.place}`), ofList: s3.ofList, taken: s3.taken });
    await crop(page, 'jjsem_fragment_run_demo_step3.png', VIEW_CARDS);
    note('step back ms', await press('Step back'));
    const sb = await invariants('step back');
    const s2Path = sb?.path.join(' › ');
    await press('Step');
    const again = await shown();
    check('Step back then Step gives step 3 again', !!s3 && !!again && again.path.join(' › ') === s3.path.join(' › ') && sameBoxes(again, s3), { back: s2Path, again: again?.path });

    // Play to the breakpoint inside the For.
    const before = (await page.evaluate(RUN(goldbach)) as any)?.steps ?? 0;
    await page.evaluate(`${btn('Play')}?.click()`);
    path('play', 'ui: Play, to the breakpoint on the For line');
    await poll<boolean>(page, String.raw`(async () => { const b = ${btn('Play')}; if (!b) return false; const r = await (${RUN(goldbach)}); return !!r && r.steps > ${before}; })()`, 60000);
    await wait(page, 800);
    const sf = await invariants('breakpoint in the For');
    note('breakpoint', sf && { path: sf.path, cards: sf.cards.map((c) => `${c.cls} ${c.place}`), ofList: sf.ofList });
    check('the path names the For', !!sf && sf.path.some((p) => /^For /.test(p)), sf?.path);
    await crop(page, 'jjsem_fragment_run_goldbach_for.png', VIEW_CARDS);

    // «All fragments»: the cards of today, editable; «Run» goes back.
    await page.locator('.opsem-frags__run-toggle').first().click();
    await wait(page, 600);
    const all = await shown();
    check('«All fragments» shows the cards of today with the edit bar, the toggle reads Run', !!all && !all.run && all.cards.length === (today?.cards.length ?? -1) && all.editBar && all.toggle === 'Run', all && { cards: all.cards.length, editBar: all.editBar, toggle: all.toggle });
    const editable = await page.evaluate(`(() => { const b = document.querySelector('.opsem-frags__bar'); if (!b) return null; return { enabled: [...b.querySelectorAll('button[data-op]')].filter((x) => !x.disabled).length, lock: (b.querySelector('.opsem-frags__bar-message, [role="status"]') || {}).textContent || null }; })()`);
    note('All fragments, the edit bar', editable);
    await page.locator('.opsem-frags__run-toggle').first().click();
    await wait(page, 600);
    const back = await shown();
    check('«Run» gives the run cards back, unmoved', !!back && back.run && sameBoxes(back, sf), back && { run: back.run, path: back.path });

    // A click on a name inside the last three keeps the innermost window (opsemFragRunWindow).
    await page.locator('.opsem-frags__run-step').first().click();
    await wait(page, 500);
    const inside = await shown();
    check('a click on a name inside the last three keeps the cards where they are', sameBoxes(inside, sf) && inside?.filled === 1, inside && { cards: inside.cards.map((c) => c.cls), filled: inside.filled });
    path('path click', 'ui: a click on a name of the path, inside the last three, then (deeper) on the first name');
    await press('Step');
    const after = await invariants('one step after the breakpoint');

    // Steps until two consecutive stops in the same construct (cards unmoved), and until the path is deeper than three.
    let still: { a: string; b: string } | null = null;
    let deep: Shown | null = null;
    let prev = after;
    for (let i = 0; i < 300 && (!deep || !still); i++) {
        await press('Step');
        const s = await shown();
        if (!s || !s.run) break;
        // The same construct: the same open constructs around the innermost, the same classes of cards.
        if (!still && prev && prev.path.length === s.path.length && prev.path.slice(0, -2).join(' › ') === s.path.slice(0, -2).join(' › ') && prev.cards.map((c) => c.cls).join() === s.cards.map((c) => c.cls).join()) {
            check('two steps in the same construct: the cards do not move', sameBoxes(prev, s), { path: s.path, a: prev.cards.map((c) => [c.x, c.y]), b: s.cards.map((c) => [c.x, c.y]) });
            still = { a: prev.path.join(' › '), b: s.path.join(' › ') };
        }
        if (!deep && s.path.length > 4) {
            deep = await invariants('deep');
            note('deep', deep && { path: deep.path, shownSteps: deep.shownSteps, cards: deep.cards.map((c) => `${c.cls} ${c.place}`) });
            check('deep: three cards, the last three of the path', !!deep && deep.cards.length === 3 && deep.shownSteps.length === 3 && deep.shownSteps[2] === deep.path[deep.path.length - 1], deep && { shown: deep.shownSteps });
            await crop(page, 'jjsem_fragment_run_deep.png', VIEW_CARDS);
            // A click on the first name, outside the last three: the cards that end with it, no filled node; one Step
            // and the view follows the run again.
            const first = deep?.path[0].split(/[ ,]/)[0];
            await page.locator('.opsem-frags__run-step').first().click();
            await wait(page, 500);
            const pinned = await shown();
            check('a click on the first name of a deep path shows the cards that end with it', !!pinned && pinned.cards[pinned.cards.length - 1]?.cls === first && pinned.filled === 0 && pinned.open === pinned.cards.length, pinned && { first, cards: pinned.cards.map((c) => c.cls), filled: pinned.filled, open: pinned.open });
            await press('Step');
            const follows = await invariants('one step after the click on the path');
            check('after one step the view follows the run again', !!follows && follows.cards.length === Math.min(3, follows.path.length), follows && { path: follows.path, cards: follows.cards.length });
            prev = follows;
            continue;
        }
        prev = s;
    }
    check('a pair of steps in the same construct was met', !!still, still);
    check('a path deeper than four was met', !!deep, '');

    // The Text tab marks and is read-only during the run; the Model view draws.
    const marked = await page.evaluate(MARKED) as { readOnly: boolean } | null;
    check('the Text tab marks the current line and is read-only during the run', !!marked && marked.readOnly, marked);

    // Play until the run ends: the breakpoint stops it each turn of the For.
    let last = -1;
    for (let n = 0; n < 60; n++) {
        const st = (await page.evaluate(RUN(goldbach)) as any)?.steps ?? 0;
        if (st === last) break;
        last = st;
        await page.evaluate(`${btn('Play')}?.click()`);
        await poll<boolean>(page, String.raw`(async () => { const b = ${btn('Play')}; if (!b) return false; const r = await (${RUN(goldbach)}); return !!r && r.steps > ${st}; })()`, 30000);
        await wait(page, 300);
    }
    note('steps at the end', last);
    await wait(page, 800);
    const se = await shown();
    note('end', se && { run: se.run, path: se.path, cards: se.cards.map((c) => `${c.cls} ${c.place}`), filled: se.filled });
    check('at the end the view shows the frame with one filled node (done)', !!se && se.filled <= 1 && se.cards.length >= 1, se && { run: se.run, filled: se.filled, cards: se.cards.length });
    await crop(page, 'jjsem_fragment_run_end.png', VIEW_CARDS);

    // The Model view, then Fragments again; the run pill still steps back.
    const model = await page.evaluate(`(() => { const b = [...document.querySelectorAll('.textual-tab__semantics .textual-tab__mode')].find((x) => /^Model$/.test(x.textContent.trim()) && x.getBoundingClientRect().width > 0); if (!b || b.disabled) return false; b.click(); return true; })()`);
    await wait(page, 2500);
    const modelDrawn = await page.evaluate(`!!document.querySelector('.textual-tab__semantics .opsem-view-pane svg, .textual-tab__semantics .opsem-graph')`);
    check('the Model view draws during the run', !!model && !!modelDrawn, { model, modelDrawn });
    await page.evaluate(`(() => { const b = [...document.querySelectorAll('.textual-tab__semantics .textual-tab__mode')].find((x) => /^Fragments$/.test(x.textContent.trim())); if (b) b.click(); })()`);
    await wait(page, 1000);
    const endSteps = (await page.evaluate(RUN(goldbach)) as any)?.steps ?? 0;
    await press('Step back');
    const sbEnd = (await page.evaluate(RUN(goldbach)) as any)?.steps ?? 0;
    check('the run pill still steps back at the end', sbEnd === endSteps - 1, { endSteps, sbEnd });
    await invariants('one step before the end');

    // Stop: the view of today again.
    await page.evaluate(`${btn('Stop')}?.click()`);
    await wait(page, 1200);
    const stopped = await shown();
    check('after Stop the view is today\'s', !!stopped && !stopped.run && !stopped.bar && stopped.cards.length === (today?.cards.length ?? -1), stopped && { run: stopped.run, bar: stopped.bar, cards: stopped.cards.length });

    const sorted = [...stepTimes].sort((a, b) => a - b);
    result.stepMs = { n: sorted.length, median: sorted[Math.floor(sorted.length / 2)] ?? null, p90: sorted[Math.floor(sorted.length * 0.9)] ?? null, max: sorted[sorted.length - 1] ?? null };
    note('Step, click to the frame after the view changed (ms)', result.stepMs);
}

try {
    await main();
} catch (e) {
    check('the probe ran to its end', false, String((e as Error).stack ?? e).slice(0, 600));
    await page.screenshot({ path: `${SHOTS}/jjsem_fragment_run_failure.png` }).catch(() => {});
}
const pageErrors = errors.filter((e) => e.startsWith('pageerror'));
check('0 page errors', pageErrors.length === 0, pageErrors.slice(0, 4));
result.errors = errors;
note('errors', { total: errors.length, first: errors.slice(0, 6) });
result.failures = failures;
writeFileSync(OUT, JSON.stringify(result, null, 1));
console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}  (${OUT})`);
await browser.close();
process.exit(failures === 0 ? 0 : 1);
