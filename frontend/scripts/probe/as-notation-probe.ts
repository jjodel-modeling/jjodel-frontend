/**
 * as-notation probe (P-2026-11-29-1741, extended by P-2026-11-29-1742): «Show members», per tab, in the syntax chip
 * and in View; one notation for the abstract syntax, the retired notation ids mapped when a canvas opens.
 *
 * DemoESM imported (fixtures/scene_3_DemoESM.jjodel), Advanced mode, 1600x1000. A JjScript seed adds one class with
 * two attributes and one enumeration with two literals to the metamodel, then Save. The metamodel opens in group A,
 * Split Right puts a second tab on it in group B. Checks:
 *   - the chip popover lists «Show members» right after the one notation, with a hairline above it;
 *   - toggled off in A by mouse (chip): no class or enum node of A shows a body (`.mm-node__body`), B still does;
 *   - the two groups keep different values, in the DOM and in the editor-groups record;
 *   - a reload keeps each (A off, B on);
 *   - View › Show members on the active group A turns it back on: the bodies return, B unchanged;
 *   - P-2026-11-29-1742: the two metamodel tabs of the record rewritten to `compact` and `er` (their showMembers
 *     dropped) before a reload: the compact tab opens with the members hidden, the er tab with them shown and the
 *     composition diamonds drawn, both with class `notation-uml` on the root; the record holds `uml` for both; the
 *     chip popover and View › Syntax list no retired notation (crop of the popover); 0 console errors;
 *   - on a model tab showing a viewpoint the chip entry is aria-disabled with its title, and the View entry disabled.
 * Every read is from the DOM or localStorage. Crops of group A with the toggle on and off.
 * P-2026-12-01-2223: no heading above «Abstract syntax», the one option of its section; «Show members» not truncated
 * (the width of its text, read from a Range, within the fractional width of its label box: scrollWidth rounds); crops of the popover, `chip-popover` and `chip-popover-viewpoint`.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe ~/jjodel-w-asnotation scripts/probe/as-notation-probe.ts --port 3150 --id P-2026-11-29-1742
 * Env:  AS_NOTATION_OUT   folder of the JSON result and the crops (default ~/.jjodel-lanes/P-2026-11-29-1742/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3150/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const OUT = process.env.AS_NOTATION_OUT || `${homedir()}/.jjodel-lanes/P-2026-11-29-1742/shots`;
const FIXTURE = new globalThis.URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url).pathname;
const MM = 'DemoESM', M1 = 'demoESM';
const VIEWPORT = { width: 1600, height: 1000 };
const SEED = [
    'create class ProbeShape',
    'create attribute width in ProbeShape type Integer',
    'create attribute label in ProbeShape type String',
    'create enum ProbeColor',
    'create literal RED in ProbeColor',
    'create literal GREEN in ProbeColor value 1',
    // P-2026-11-29-1742: a containment, so the abstract syntax draws a composition diamond (none in the fixture).
    'create class ProbePart',
    'create reference parts in ProbeShape type ProbePart [0..*] containment',
];
const RETIRED_LABELS = ['Simplified', 'Compact', 'Wireframe', 'ER'];
mkdirSync(OUT, { recursive: true });

let failures = 0;
let passes = 0;
const result: any = { url: URL, checks: [] as any[], meas: {} as Record<string, unknown>, errors: [] as string[], consoleErrors: [] as string[], consoleErrorsAll: [] as string[] };
const note = (label: string, d: unknown) => { result.meas[label] = d; console.log(`MEAS  ${label}  ${JSON.stringify(d)}`); };
const check = (label: string, ok: boolean, detail: unknown) => {
    if (ok) passes++; else failures++;
    result.checks.push({ label, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : '  ' + JSON.stringify(detail)}`);
};
const wait = (page: Page, ms: number) => page.waitForTimeout(ms);

async function poll(page: Page, expr: string, ms: number): Promise<any> {
    const end = Date.now() + ms;
    while (Date.now() < end) { const v = await page.evaluate(expr).catch(() => null); if (v) return v; await wait(page, 250); }
    return null;
}

// In-page helpers: window.__sm. Groups are the dock panels that show a visible canvas, left to right.
const H = String.raw`(() => {
  const vis = (el) => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : true); };
  const panels = () => [...document.querySelectorAll('.dock-panel')].filter((p) => [...p.querySelectorAll('.editor-v2')].some(vis)).sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x);
  const group = (i) => {
    const p = panels()[i]; if (!p) return null;
    const ed = [...p.querySelectorAll('.editor-v2')].find(vis);
    const nodes = [...ed.querySelectorAll('.mm-node')].filter(vis);
    const name = (n) => n.querySelector('.mm-node__name')?.textContent?.trim() ?? null;
    const r = p.getBoundingClientRect();
    return {
      x: Math.round(r.x), w: Math.round(r.width),
      tab: p.querySelector('.dock-tab-active')?.textContent?.trim() ?? null,
      chip: [...p.querySelectorAll('.syntax-chip')].find(vis)?.getAttribute('aria-label') ?? null,
      classes: nodes.filter((n) => n.classList.contains('mm-class')).map(name),
      enums: nodes.filter((n) => n.classList.contains('mm-enum')).map(name),
      withBody: nodes.filter((n) => n.querySelector('.mm-node__body')).map(name),
      fields: ed.querySelectorAll('.mm-field').length,
      literals: ed.querySelectorAll('.mm-literal').length,
      probeShapeBody: !!nodes.find((n) => name(n) === 'ProbeShape')?.querySelector('.mm-node__body'),
      probeColorBody: !!nodes.find((n) => name(n) === 'ProbeColor')?.querySelector('.mm-node__body'),
      root: ed.className,
      diamonds: ed.querySelectorAll('path[marker-start^="url(#diamond-filled-"]').length,
    };
  };
  const rect = (i) => { const p = panels()[i]; const ed = p && [...p.querySelectorAll('.editor-v2')].find(vis); if (!ed) return null; const r = ed.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const records = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith('jjodel.editorGroups.')) continue; const rec = JSON.parse(localStorage.getItem(k)); const tabs = []; const walk = (n) => { if (!n) return; if (Array.isArray(n.tabs)) n.tabs.forEach((t) => tabs.push({ id: t.id, viewpointId: t.viewpointId ?? null, showMembers: t.showMembers, notation: t.notation })); (n.children || []).forEach(walk); }; walk(rec.layout && rec.layout.dockbox); o[k] = tabs; } return o; };
  const menu = () => { const m = document.querySelector('.toolbar-viewpoint-menu'); if (!m) return null; const out = []; for (const el of m.children) { if (el.classList.contains('toolbar-viewpoint-menu__sep')) out.push({ sep: true }); else if (el.getAttribute('role') === 'option') out.push({ label: el.querySelector('.toolbar-viewpoint-menu__label')?.textContent, selected: el.getAttribute('aria-selected'), checked: el.getAttribute('aria-checked'), disabled: el.getAttribute('aria-disabled'), title: el.getAttribute('title'), opacity: getComputedStyle(el).opacity }); } return out; };
  const viewEntry = () => { const li = document.getElementById('navbar_view_show_members'); if (!li) return null; return { text: li.textContent.trim(), title: li.getAttribute('title'), disabled: !!li.querySelector('label.disabled') }; };
  const menuRect = () => { const m = document.querySelector('.toolbar-viewpoint-menu'); if (!m) return null; const r = m.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const syntaxEntries = () => { const li = document.getElementById('navbar_view_syntax'); if (!li) return null; return [...li.querySelectorAll('li')].map((x) => x.textContent.trim()); };
  // P-2026-12-01-2223: the section headings of the popover, each with the option right below it, and the fit of a row.
  const menuHeads = () => { const m = document.querySelector('.toolbar-viewpoint-menu'); if (!m) return null; const kids = [...m.children]; const out = []; kids.forEach((el, i) => { if (!el.classList.contains('toolbar-viewpoint-menu__section')) return; const next = kids.slice(i + 1).find((k) => k.getAttribute('role') === 'option'); out.push({ text: el.textContent, above: next?.querySelector('.toolbar-viewpoint-menu__label')?.textContent ?? null }); }); return out; };
  const rowFit = (text) => { const o = [...document.querySelectorAll('.toolbar-viewpoint-menu [role=option]')].find((x) => x.querySelector('.toolbar-viewpoint-menu__label')?.textContent === text); if (!o) return null; const l = o.querySelector('.toolbar-viewpoint-menu__label'); const d = o.querySelector('.toolbar-viewpoint-menu__desc'); const w = (e) => e ? Math.round(e.getBoundingClientRect().width) : null; const rg = document.createRange(); rg.selectNodeContents(l); const textW = rg.getBoundingClientRect().width; const boxW = l.getBoundingClientRect().width; return { labelW: w(l), labelTextW: Math.round(textW * 100) / 100, labelBoxW: Math.round(boxW * 100) / 100, truncated: textW > boxW + 0.01, descW: w(d), descH: d ? Math.round(d.getBoundingClientRect().height) : null, rowW: w(o), rowH: Math.round(o.getBoundingClientRect().height), menuW: w(document.querySelector('.toolbar-viewpoint-menu')) }; };
  window.__sm = { vis, panels, group, rect, records, menu, viewEntry, menuRect, syntaxEntries, menuHeads, rowFit };
  return true;
})()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VIEWPORT });
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await seed(ctx, true);
// P-2026-11-29-1742: a patch left in localStorage rewrites the editor-groups record before the app reads it, after any
// flush the unloading page made: { [tabId]: notation }, each patched tab losing its showMembers.
await ctx.addInitScript(() => {
    const raw = localStorage.getItem('__asNotationPatch');
    if (!raw) return;
    localStorage.removeItem('__asNotationPatch');
    const patch = JSON.parse(raw) as Record<string, string>;
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('jjodel.editorGroups.')) continue;
        const rec = JSON.parse(localStorage.getItem(k) as string);
        const walk = (n: any) => {
            if (!n) return;
            if (Array.isArray(n.tabs)) n.tabs.forEach((t: any) => { if (t && patch[t.id]) { t.notation = patch[t.id]; delete t.showMembers; } });
            (n.children || []).forEach(walk);
        };
        walk(rec.layout && rec.layout.dockbox);
        localStorage.setItem(k, JSON.stringify(rec));
    }
});
const page = await ctx.newPage();
page.on('pageerror', (e: Error) => result.errors.push('pageerror: ' + e.message.slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') { result.consoleErrors.push(m.text().slice(0, 300)); result.consoleErrorsAll.push(m.text().slice(0, 300)); } });

const G = (i: number) => page.evaluate(`window.__sm.group(${i})`) as Promise<any>;
const dm = (body: string) => page.evaluate(String.raw`(async () => { const dm = (await import('/src/components/abstract/DockManager.tsx')).default; ${body} })()`);
/** Group i, left to right: the page tags the panels each time, so a reload or a new tab cannot shift the index. */
async function panel(i: number) {
    await page.evaluate(`window.__sm.panels().forEach((p, k) => p.setAttribute('data-sm-group', String(k)))`);
    return page.locator(`.dock-panel[data-sm-group="${i}"]`);
}

/** Focus group i by its active tab header, so the bar's fieldset of that group is live. */
async function activate(i: number) {
    await (await panel(i)).locator('.dock-tab-active').first().click();
    await wait(page, 600);
}

/** What the last `chip` call read of the open popover beside its entries: the headings and the fit of «Show members». */
let lastMenu: any = null;

/** The chip popover of group i, its entries, and optionally a click on «Show members»; `shot` crops the open popover. */
async function chip(i: number, pick: boolean, shot?: string) {
    await activate(i);
    await (await panel(i)).locator('.syntax-chip:visible').first().click();
    await wait(page, 400);
    const entries = await page.evaluate(`window.__sm.menu()`);
    lastMenu = await page.evaluate(`({ heads: window.__sm.menuHeads(), fit: window.__sm.rowFit('Show members') })`);
    if (shot) {
        const mr = await page.evaluate(`window.__sm.menuRect()`) as any;
        const path = `${OUT}/${shot}.png`;
        if (mr) await page.screenshot({ path, clip: { x: Math.max(0, Math.round(mr.x) - 8), y: Math.max(0, Math.round(mr.y) - 8), width: Math.round(mr.w) + 16, height: Math.round(mr.h) + 16 } });
        console.log(`CROP  ${path}`);
        result.meas['crop:' + shot] = path;
    }
    if (pick) {
        await page.locator('.toolbar-viewpoint-menu [role=option]', { hasText: 'Show members' }).first().click();
        await wait(page, 900);
    } else {
        await page.keyboard.press('Escape');
        await wait(page, 300);
    }
    return entries as any[];
}

/** View › Show members by mouse: hover View, then click the entry. */
async function viewMenu(click: boolean) {
    const top = page.locator('.nav-hamburger', { has: page.locator(':scope > .menu-title', { hasText: /^\s*View\s*$/ }) }).first();
    await top.hover();
    await wait(page, 400);
    const entry = page.locator('#navbar_view_show_members');
    const visible = await entry.isVisible().catch(() => false);
    const read = await page.evaluate(`window.__sm.viewEntry()`) as { text: string; title: string | null; disabled: boolean } | null;
    if (click && visible) { await entry.click(); await wait(page, 900); }
    await page.mouse.move(VIEWPORT.width / 2, VIEWPORT.height - 6);
    await wait(page, 300);
    return { visible, read };
}

async function crop(name: string) {
    const r = await page.evaluate(`window.__sm.rect(0)`) as any;
    const path = `${OUT}/${name}.png`;
    await page.screenshot({ path, clip: { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.w), height: Math.round(r.h) } });
    console.log(`CROP  ${path}`);
    result.meas['crop:' + name] = path;
}

const bodiesHidden = (g: any) => g && g.withBody.length === 0 && g.fields === 0 && g.literals === 0 && g.classes.length > 0 && g.enums.length > 0;
const bodiesShown = (g: any) => g && g.probeShapeBody && g.probeColorBody && g.fields > 0 && g.literals > 0;

try {
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && window.LPointerTargetable)`, 180000);
    await wait(page, 2000);
    const text = readFileSync(FIXTURE, 'utf8');
    const pid = await page.evaluate(String.raw`(async () => { const api = await import('/src/api/persistance/projects.ts'); const c = () => JSON.parse(localStorage.getItem('projects') || '[]').length; const b = c(); await api.ProjectsApi.importFromText(${JSON.stringify(text)}); for (let i = 0; i < 75 && c() <= b; i++) await new Promise(r => setTimeout(r, 200)); const a = JSON.parse(localStorage.getItem('projects') || '[]'); return a.length > b ? a[a.length - 1].id : null; })()`);
    if (!pid) throw new Error('import failed');
    const projectUrl = `${URL}/?open=${encodeURIComponent(pid as string)}#/project?id=${pid}`;
    await page.goto(projectUrl, { waitUntil: 'domcontentloaded', timeout: 300000 });
    const ids = await poll(page, String.raw`(() => { try { const all = Object.values(window.windoww.store.getState().idlookup).filter((d) => d && typeof d === 'object'); const a = all.find((d) => d.className === 'DModel' && d.isMetamodel && d.name === ${JSON.stringify(MM)}); const b = all.find((d) => d.className === 'DModel' && !d.isMetamodel && d.name === ${JSON.stringify(M1)}); return a && b && document.querySelector('.dock-layout') ? { mm: a.id, m1: b.id } : null; } catch { return null; } })()`, 120000) as { mm: string; m1: string } | null;
    if (!ids) throw new Error('project did not load');
    note('ids', ids);
    await wait(page, 3000);

    // Seed: one class with two attributes, one enumeration with two literals.
    const seeded = await page.evaluate(String.raw`(async () => {
      const svc = await import('/src/jjscript/services/JjScriptService.ts');
      const mm = window.LPointerTargetable.fromPointer(${JSON.stringify(ids.mm)});
      const out = [];
      for (const line of ${JSON.stringify(SEED)}) {
        const r = await svc.JjScriptService.execute(line, { level: 'M2', metamodelId: mm.id, metamodelName: mm.name });
        out.push(!!(r && r.success));
        await new Promise(r => setTimeout(r, 500));
      }
      return out;
    })()`) as boolean[];
    check('seed script ran', seeded.every(Boolean), seeded);

    // Metamodel in group A, Split Right: a second tab on it in group B.
    await dm(`await dm.open2(window.LPointerTargetable.fromPointer(${JSON.stringify(ids.mm)}));`);
    await wait(page, 4000);
    const split = await dm(`return dm.splitRight(${JSON.stringify(ids.mm)}, null);`);
    check('split right made group B', split === true, split);
    await wait(page, 5000);
    await page.evaluate(H);
    // Save, so the seed survives the reload.
    await page.locator('button', { hasText: /^\s*Save\s*$/ }).first().click().catch(() => page.keyboard.press('Meta+s'));
    await wait(page, 3000);
    // A reload mounts both groups after the seed: group A was mounted before it and does not frame the new nodes.
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && document.querySelectorAll('.editor-v2').length >= 2)`, 180000);
    await wait(page, 8000);
    await page.evaluate(H);

    const a0 = await G(0), b0 = await G(1);
    note('before', { a: a0, b: b0 });
    check('two groups, each a canvas on the metamodel', !!a0 && !!b0, { a0, b0 });
    check('A shows the seeded class and enum with their bodies', bodiesShown(a0), a0);
    check('B shows the seeded class and enum with their bodies', bodiesShown(b0), b0);
    await crop('show-members-on');

    // The chip popover: «Show members» right after the one notation, a hairline above it, a toggle.
    const entriesA = await chip(0, false, 'chip-popover');
    note('chipEntries', entriesA);
    // P-2026-12-01-2223: a section with one option has no heading; «Show members» reads in full.
    note('chipHeadsA', lastMenu.heads);
    note('showMembersFit', lastMenu.fit);
    check('no heading above «Abstract syntax», the one option of its section',
        Array.isArray(lastMenu.heads) && !lastMenu.heads.some((h: any) => h.above === 'Abstract syntax'), lastMenu.heads);
    check('«Show members» reads in full in the popover (label not truncated)', !!lastMenu.fit && !lastMenu.fit.truncated, lastMenu.fit);
    const labels = entriesA.filter((e: any) => !e.sep).map((e: any) => e.label);
    const at = entriesA.findIndex((e: any) => e.label === 'Show members');
    check('chip lists «Show members» after the one notation «Abstract syntax», above a hairline',
        labels[0] === 'Abstract syntax' && labels.indexOf('Show members') === 1 && !!entriesA[at - 1]?.sep, labels);
    check('chip entry is a checked toggle (aria-checked true, aria-selected false), not disabled',
        entriesA[at]?.checked === 'true' && entriesA[at]?.selected === 'false' && entriesA[at]?.disabled === null, entriesA[at]);

    // Off in A, by mouse.
    await chip(0, true);
    const a1 = await G(0), b1 = await G(1);
    note('afterOffInA', { a: a1, b: b1 });
    check('toggle off in A: no class or enum node of A shows body rows', bodiesHidden(a1), a1);
    check('B keeps its members (different value per group)', bodiesShown(b1), b1);
    await crop('show-members-off');
    await wait(page, 1200); // the 400 ms persister
    const rec1 = await page.evaluate(`window.__sm.records()`);
    note('recordAfterOff', rec1);
    const recTabs1 = Object.values(rec1 as Record<string, any[]>).flat();
    check('record holds false for one metamodel tab and not for the other',
        recTabs1.filter((t: any) => t.showMembers === false).length === 1 && recTabs1.some((t: any) => t.showMembers !== false), recTabs1);
    const entriesOff = await chip(0, false);
    check('chip entry reads unchecked after the toggle', entriesOff.find((e: any) => e.label === 'Show members')?.checked === 'false', entriesOff);

    // Reload: each group keeps its value.
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && document.querySelectorAll('.editor-v2').length >= 2)`, 180000);
    await wait(page, 8000);
    await page.evaluate(H);
    const a2 = await G(0), b2 = await G(1);
    note('afterReload', { a: a2, b: b2 });
    check('after reload A still hides the members', bodiesHidden(a2), a2);
    check('after reload B still shows the members', bodiesShown(b2), b2);

    // View › Show members on the active group A: back on.
    await activate(0);
    const v1 = await viewMenu(true);
    note('viewMenuOnA', v1);
    check('View › Show members is listed, enabled, unchecked on A', v1.visible && !!v1.read && !v1.read.disabled && !/✓/.test(v1.read.text), v1);
    const a3 = await G(0), b3 = await G(1);
    note('afterViewOnA', { a: a3, b: b3 });
    check('View entry on A brings the bodies back', bodiesShown(a3), a3);
    check('B unchanged by the View entry on A', bodiesShown(b3), b3);
    const v2 = await viewMenu(false);
    check('View entry reads checked on A', !!v2.read && /✓/.test(v2.read.text), v2);

    // P-2026-11-29-1742: the two metamodel tabs stored with retired notations, compact and er, then a reload.
    await wait(page, 1200); // the 400 ms persister
    const recBefore = Object.values(await page.evaluate(`window.__sm.records()`) as Record<string, any[]>).flat();
    const mmTabs = recBefore.filter((t: any) => typeof t.id === 'string' && t.id.startsWith(ids.mm)).map((t: any) => t.id as string);
    note('retiredPatchTabs', { recBefore, mmTabs });
    check('the record holds two metamodel tabs to rewrite', mmTabs.length === 2, recBefore);
    const [compactTab, erTab] = mmTabs;
    await page.evaluate(`localStorage.setItem('__asNotationPatch', ${JSON.stringify(JSON.stringify({ [compactTab]: 'compact', [erTab]: 'er' }))})`);
    result.consoleErrors.length = 0; // count the console errors of the reopen only
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && document.querySelectorAll('.editor-v2').length >= 2)`, 180000);
    await wait(page, 8000);
    await page.evaluate(H);
    const r0 = await G(0), r1 = await G(1);
    note('retiredReopened', { a: r0, b: r1 });
    const groups = [r0, r1].filter(Boolean);
    const hidden = groups.filter(bodiesHidden), shown = groups.filter(bodiesShown);
    check('both reopened canvases carry notation-uml on the root, none a retired class',
        groups.length === 2 && groups.every((g: any) => /(^|\s)notation-uml(\s|$)/.test(g.root) && !/notation-(compact|er|simplified|wireframe)/.test(g.root)), groups.map((g: any) => g.root));
    check('the compact tab opens with the members hidden', hidden.length === 1, groups);
    check('the er tab opens with the members shown and composition diamonds drawn', shown.length === 1 && shown[0].diamonds > 0, groups);
    await wait(page, 1200);
    const recAfter = Object.values(await page.evaluate(`window.__sm.records()`) as Record<string, any[]>).flat();
    note('retiredRecordAfter', recAfter);
    const cRec = recAfter.find((t: any) => t.id === compactTab), eRec = recAfter.find((t: any) => t.id === erTab);
    check('the record is rewritten at mount: compact → uml with showMembers false, er → uml with showMembers true',
        cRec?.notation === 'uml' && cRec?.showMembers === false && eRec?.notation === 'uml' && eRec?.showMembers === true, { cRec, eRec });
    // The chip popover and View › Syntax: no retired notation.
    await activate(0);
    await (await panel(0)).locator('.syntax-chip:visible').first().click();
    await wait(page, 400);
    const chipNow = (await page.evaluate(`window.__sm.menu()`) as any[]).filter((e) => !e.sep).map((e) => e.label);
    const mr = await page.evaluate(`window.__sm.menuRect()`) as any;
    if (mr) {
        const path = `${OUT}/chip-popover-one-notation.png`;
        await page.screenshot({ path, clip: { x: Math.max(0, Math.round(mr.x) - 8), y: Math.max(0, Math.round(mr.y) - 8), width: Math.round(mr.w) + 16, height: Math.round(mr.h) + 16 } });
        console.log(`CROP  ${path}`);
        result.meas['crop:chip-popover-one-notation'] = path;
    }
    await page.keyboard.press('Escape');
    await wait(page, 300);
    note('chipAfterRetire', chipNow);
    check('the chip popover lists «Abstract syntax» once and no retired notation',
        chipNow.filter((l: string) => l === 'Abstract syntax').length === 1 && !chipNow.some((l: string) => RETIRED_LABELS.includes(l)), chipNow);
    const top = page.locator('.nav-hamburger', { has: page.locator(':scope > .menu-title', { hasText: /^\s*View\s*$/ }) }).first();
    await top.hover();
    await wait(page, 400);
    await page.locator('#navbar_view_syntax').hover().catch(() => undefined);
    await wait(page, 400);
    const syntaxNow = await page.evaluate(`window.__sm.syntaxEntries()`) as string[] | null;
    await page.mouse.move(VIEWPORT.width / 2, VIEWPORT.height - 6);
    await wait(page, 300);
    note('viewSyntaxAfterRetire', syntaxNow);
    check('View › Syntax lists «Abstract syntax» and no retired notation',
        !!syntaxNow && syntaxNow.some((l) => /^Abstract syntax\b.*Class diagram like/.test(l)) && !syntaxNow.some((l) => RETIRED_LABELS.some((r) => new RegExp(`^${r}(\\b|$)`).test(l))), syntaxNow);
    check('no console errors while the retired tabs reopen', result.consoleErrors.length === 0, result.consoleErrors);

    // A viewpoint tab: a model tab on a viewpoint of its own.
    const vpId = await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); return j.DViewPoint.newVP('ProbeVP', undefined, true, 'Pointer_AsNotationProbeVP').id; })()`);
    await wait(page, 1500);
    await dm(`await dm.openModelTab(${JSON.stringify(ids.m1)}, ${JSON.stringify(vpId)});`);
    await wait(page, 5000);
    await page.evaluate(H);
    // With no tab on the model open, openModelTab opens its first tab on abstract syntax: pick the viewpoint from its chip.
    const modelIndex = ((await page.evaluate(`window.__sm.panels().map((p, i) => window.__sm.group(i))`)) as any[]).findIndex((g) => g && g.tab === M1);
    if (modelIndex >= 0) {
        await activate(modelIndex);
        await (await panel(modelIndex)).locator('.syntax-chip:visible').first().click();
        await wait(page, 400);
        await page.locator('.toolbar-viewpoint-menu [role=option]', { hasText: 'ProbeVP' }).first().click();
        await wait(page, 3000);
    }
    const vpGroups = await page.evaluate(`window.__sm.panels().map((p, i) => window.__sm.group(i))`);
    note('viewpointTab', { vpId, groups: vpGroups });
    // The active group holds the new tab: find its index by the chip's label.
    const vpIndex = (vpGroups as any[]).findIndex((g) => g && /ProbeVP/.test(g.chip || ''));
    check('a group shows the model tab on the viewpoint', vpIndex >= 0, vpGroups);
    if (vpIndex >= 0) {
        const entriesVp = await chip(vpIndex, false, 'chip-popover-viewpoint');
        const e = entriesVp.find((x: any) => x.label === 'Show members');
        note('chipOnViewpoint', entriesVp);
        note('chipHeadsOnViewpoint', lastMenu.heads);
        note('showMembersFitOnViewpoint', lastMenu.fit);
        check('on a viewpoint tab the chip entry is disabled, with its title, at half opacity',
            e?.disabled === 'true' && /viewpoint defines what a node shows/.test(e?.title || '') && e?.opacity === '0.5', e);
        await activate(vpIndex);
        const v3 = await viewMenu(false);
        note('viewMenuOnViewpoint', v3);
        check('on a viewpoint tab View › Show members is disabled with its title',
            !!v3.read && v3.read.disabled && /viewpoint defines what a node shows/.test(v3.read.title || ''), v3);
    }
} catch (e) {
    check('probe ran to the end', false, String(e));
}
check('no page errors', result.errors.length === 0, result.errors);
note('consoleErrorsWholeRun', result.consoleErrorsAll.length);
result.passes = passes;
result.failures = failures;
writeFileSync(`${OUT}/as-notation-probe.json`, JSON.stringify(result, null, 2));
console.log(`RESULT  ${passes}/${passes + failures}  ${OUT}/as-notation-probe.json`);
await browser.close();
process.exit(failures ? 1 : 0);
