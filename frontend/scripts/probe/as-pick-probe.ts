/**
 * as-pick probe (P-2026-11-30-1438): View › Style, the color sets in View › Colors and in the palette editor (View ›
 * Colors › Manage palettes…), and the retired schemes mapped when a canvas opens. The canvas bar has no colors chip
 * since P-2026-11-20-2310 and none is added: the palette editor stands in for it (ACK of C-2026-11-29-1405). The five
 * curated palettes left the lists on Alfonso's decision of 2026-11-30 15:24.
 *
 * DemoESM imported (fixtures/scene_3_DemoESM.jjodel), Advanced mode, 1600x1000. A JjScript seed adds a class, an
 * abstract class and an enumeration to the metamodel, then Save. The metamodel opens in group A, Split Right puts a
 * second tab on it in group B. Checks, all by mouse on the menus:
 *   - each style picked from View › Style puts `nodestyle-<id>` on the canvas root (A);
 *   - each set picked from View › Colors puts `colorset-<id>` (A), and from the palette editor (B), whose button reads
 *     the set's name; neither lists Default, Monochrome, High Contrast, Print or the five curated palettes, and
 *     View › Colors has no Palette submenu;
 *   - the two groups keep different pairs, in the DOM and in the editor-groups record, and a reload keeps each;
 *   - a custom palette created in the palette editor by mouse: the root carries its color set
 *     `colorset-custom-<uuid>` and no scheme- class, View › Style's three entries stay enabled (R-MT-48),
 *     View › Colors checks it under «Your palettes»;
 *   - the record rewritten to `monochrome` (A) and `print` (B), their pairs dropped, opens as default plus slate, and
 *     default plus ink plus slate; the global key `high-contrast` with A's scheme dropped opens A on colorset
 *     high-contrast and the key is not rewritten, while B stored as sapphire opens as default with its own pair;
 *     the record holds the mapped values;
 *   - on a model tab showing a viewpoint, View › Style and View › Colors entries are disabled with their titles;
 *   - 0 page errors, 0 console errors.
 * Every read is from the DOM or localStorage. Crops: view-style-menu.png, view-colors-menu.png, palette-editor.png.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe ~/jjodel-w-aspick scripts/probe/as-pick-probe.ts --port 3171
 * Env:  AS_PICK_OUT   folder of the JSON result and the crops (default ~/.jjodel-lanes/P-2026-11-30-1438/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3171/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const OUT = process.env.AS_PICK_OUT || `${homedir()}/.jjodel-lanes/P-2026-11-30-1438/shots`;
const FIXTURE = new globalThis.URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url).pathname;
const MM = 'DemoESM', M1 = 'demoESM';
const VIEWPORT = { width: 1600, height: 1000 };
const SEED = [
    'create class PickConcrete',
    'create attribute width in PickConcrete type Integer',
    'create abstract class PickAbstract',
    'create attribute title in PickAbstract type String',
    'create enum PickColor',
    'create literal RED in PickColor',
];
const SETS = ['blue', 'slate', 'high-contrast'] as const;
const SET_NAMES: Record<string, string> = { blue: 'Blue', slate: 'Slate', 'high-contrast': 'High contrast' };
const RETIRED_LABELS = ['Default', 'Monochrome', 'High Contrast', 'Print', 'Sapphire', 'Amethyst', 'Jade', 'Terracotta', 'Crimson'];
// TODO: cleanup, no check reads it since a custom palette is a color set (R-MT-48, P-2026-11-30-2205).
const STYLE_PALETTE_TITLE = 'A custom palette has its own node look. Choose Blue, Slate or High contrast to pick a style';
const CUSTOM_NAME = 'Probe mine';
const STYLE_VP_TITLE = 'The active viewpoint defines the node look. Switch to Abstract syntax to change it';
const COLORS_VP_TITLE = /viewpoint defines the colors/;
mkdirSync(OUT, { recursive: true });

let failures = 0;
let passes = 0;
const result: any = { url: URL, checks: [] as any[], meas: {} as Record<string, unknown>, errors: [] as string[], consoleErrors: [] as string[] };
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

// In-page helpers: window.__ap. Groups are the dock panels that show a visible canvas, left to right.
const H = String.raw`(() => {
  const vis = (el) => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : true); };
  const panels = () => [...document.querySelectorAll('.dock-panel')].filter((p) => [...p.querySelectorAll('.editor-v2')].some(vis)).sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x);
  const group = (i) => {
    const p = panels()[i]; if (!p) return null;
    const ed = [...p.querySelectorAll('.editor-v2')].find(vis);
    const root = ed.className;
    const m = (re) => (root.match(re) || [])[1] || null;
    return {
      tab: p.querySelector('.dock-tab-active')?.textContent?.trim() ?? null,
      chip: [...p.querySelectorAll('.syntax-chip')].find(vis)?.getAttribute('aria-label') ?? null,
      root, style: m(/(?:^|\s)nodestyle-(\S+)/), set: m(/(?:^|\s)colorset-(\S+)/), scheme: m(/(?:^|\s)scheme-(\S+)/),
      nodes: [...ed.querySelectorAll('.mm-node')].filter(vis).length,
    };
  };
  const records = () => { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith('jjodel.editorGroups.')) continue; const rec = JSON.parse(localStorage.getItem(k)); const walk = (n) => { if (!n) return; if (Array.isArray(n.tabs)) n.tabs.forEach((t) => o.push({ id: t.id, viewpointId: t.viewpointId ?? null, colorScheme: t.colorScheme, nodeStyle: t.nodeStyle, colorSet: t.colorSet })); (n.children || []).forEach(walk); }; walk(rec.layout && rec.layout.dockbox); } return o; };
  const sub = (id) => { const li = document.getElementById(id); if (!li) return null; const ul = li.querySelector(':scope > .content > ul'); if (!ul) return { parentDisabled: !!li.querySelector(':scope > label.disabled'), entries: [] }; return { parentDisabled: !!li.querySelector(':scope > label.disabled'), entries: [...ul.children].filter((x) => x.tagName === 'LI' && !x.classList.contains('divisor') && !x.classList.contains('section-label')).map((x) => ({ id: x.id, text: x.querySelector(':scope > label')?.textContent.trim() ?? '', title: x.getAttribute('title'), disabled: !!x.querySelector(':scope > label.disabled') })) }; };
  const viewMenuRect = () => { const top = [...document.querySelectorAll('.nav-hamburger')].find((h) => h.querySelector(':scope > .menu-title')?.textContent.trim() === 'View'); if (!top) return null; const els = [...top.querySelectorAll('ul.context-menu')].filter(vis); if (!els.length) return null; const rs = els.map((e) => e.getBoundingClientRect()); const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - y }; };
  const editor = () => { const m = document.querySelector('.toolbar-palette-manager'); if (!m) return null; const dd = m.querySelector('.scheme-selector__dropdown'); const rs = [m.querySelector('.scheme-selector__trigger'), dd, m.querySelector('.scheme-selector__submenu')].filter(Boolean).map((e) => e.getBoundingClientRect()); const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { trigger: m.querySelector('.scheme-selector__trigger span')?.textContent.trim() ?? null, options: [...m.querySelectorAll('.scheme-selector__option')].map((o) => ({ set: o.getAttribute('data-color-set'), name: o.querySelector('.scheme-selector__option-name')?.textContent.trim(), active: o.classList.contains('active') })), names: [...m.querySelectorAll('.scheme-selector__option-name, .scheme-selector__group-label, .scheme-selector__sub-option-name')].map((e) => e.textContent.trim()), rect: { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - y } }; };
  window.__ap = { vis, panels, group, records, sub, viewMenuRect, editor };
  return true;
})()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VIEWPORT });
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await seed(ctx, true);
// A patch left in localStorage rewrites the editor-groups record before the app reads it, after any flush the unloading
// page made: { tabs: { [tabId]: { [field]: value | null } }, global: { [key]: value } }; null deletes the field.
await ctx.addInitScript(() => {
    const raw = localStorage.getItem('__asPickPatch');
    if (!raw) return;
    localStorage.removeItem('__asPickPatch');
    const patch = JSON.parse(raw) as { tabs?: Record<string, Record<string, string | null>>; global?: Record<string, string> };
    for (const [k, v] of Object.entries(patch.global || {})) localStorage.setItem(k, v);
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('jjodel.editorGroups.')) continue;
        const rec = JSON.parse(localStorage.getItem(k) as string);
        const walk = (n: any) => {
            if (!n) return;
            if (Array.isArray(n.tabs)) n.tabs.forEach((t: any) => {
                const p = t && patch.tabs?.[t.id];
                if (p) for (const [f, v] of Object.entries(p)) { if (v === null) delete t[f]; else t[f] = v; }
            });
            (n.children || []).forEach(walk);
        };
        walk(rec.layout && rec.layout.dockbox);
        localStorage.setItem(k, JSON.stringify(rec));
    }
});
const page = await ctx.newPage();
page.on('pageerror', (e: Error) => result.errors.push('pageerror: ' + e.message.slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') result.consoleErrors.push(m.text().slice(0, 300)); });

const G = (i: number) => page.evaluate(`window.__ap.group(${i})`) as Promise<any>;
const dm = (body: string) => page.evaluate(String.raw`(async () => { const dm = (await import('/src/components/abstract/DockManager.tsx')).default; ${body} })()`);
async function panel(i: number) {
    await page.evaluate(`window.__ap.panels().forEach((p, k) => p.setAttribute('data-ap-group', String(k)))`);
    return page.locator(`.dock-panel[data-ap-group="${i}"]`);
}
async function activate(i: number) {
    await (await panel(i)).locator('.dock-tab-active').first().click();
    await wait(page, 600);
}
const away = async () => { await page.mouse.move(VIEWPORT.width / 2, VIEWPORT.height - 6); await wait(page, 300); };
const viewTop = () => page.locator('.nav-hamburger', { has: page.locator(':scope > .menu-title', { hasText: /^\s*View\s*$/ }) }).first();

/** View › <path...> by mouse: hover View and each submenu of the path, then click the last id, or crop and leave. */
async function viewMenu(path: string[], opts: { click?: boolean; crop?: string } = {}) {
    await viewTop().hover();
    await wait(page, 400);
    for (const id of path.slice(0, -1)) { await page.locator('#navbar_' + id).first().hover(); await wait(page, 400); }
    const last = page.locator('#navbar_' + path[path.length - 1]).first();
    await last.hover();
    await wait(page, 400);
    if (opts.crop) {
        const r = await page.evaluate(`window.__ap.viewMenuRect()`) as any;
        if (r) {
            const file = `${OUT}/${opts.crop}.png`;
            await page.screenshot({ path: file, clip: { x: Math.max(0, Math.round(r.x) - 8), y: Math.max(0, Math.round(r.y) - 8), width: Math.round(r.w) + 16, height: Math.round(r.h) + 16 } });
            console.log(`CROP  ${file}`);
            result.meas['crop:' + opts.crop] = file;
        }
    }
    const visible = await last.isVisible().catch(() => false);
    if (opts.click && visible) { await last.click(); await wait(page, 1200); }
    await away();
    return visible;
}
const sub = (id: string) => page.evaluate(`window.__ap.sub(${JSON.stringify('navbar_' + id)})`) as Promise<any>;

/** Group i: View › Colors › Manage palettes…, by mouse; returns what the palette editor shows. */
async function openEditor(i: number) {
    await activate(i);
    await viewMenu(['view_colors', 'view_color_manage'], { click: true });
    await poll(page, `!!document.querySelector('.toolbar-palette-manager .scheme-selector__dropdown')`, 5000);
    // The View menu stays painted while focus sits in it: drop the focus so only the editor is on screen.
    await page.evaluate(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
    await wait(page, 300);
    return page.evaluate(`window.__ap.editor()`) as Promise<any>;
}

const reload = async () => {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && document.querySelectorAll('.editor-v2').length >= 2)`, 180000);
    await wait(page, 8000);
    await page.evaluate(H);
};

try {
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && window.LPointerTargetable)`, 180000);
    await wait(page, 2000);
    const text = readFileSync(FIXTURE, 'utf8');
    const pid = await page.evaluate(String.raw`(async () => { const api = await import('/src/api/persistance/projects.ts'); const c = () => JSON.parse(localStorage.getItem('projects') || '[]').length; const b = c(); await api.ProjectsApi.importFromText(${JSON.stringify(text)}); for (let i = 0; i < 75 && c() <= b; i++) await new Promise(r => setTimeout(r, 200)); const a = JSON.parse(localStorage.getItem('projects') || '[]'); return a.length > b ? a[a.length - 1].id : null; })()`);
    if (!pid) throw new Error('import failed');
    await page.goto(`${URL}/?open=${encodeURIComponent(pid as string)}#/project?id=${pid}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    const ids = await poll(page, String.raw`(() => { try { const all = Object.values(window.windoww.store.getState().idlookup).filter((d) => d && typeof d === 'object'); const a = all.find((d) => d.className === 'DModel' && d.isMetamodel && d.name === ${JSON.stringify(MM)}); const b = all.find((d) => d.className === 'DModel' && !d.isMetamodel && d.name === ${JSON.stringify(M1)}); return a && b && document.querySelector('.dock-layout') ? { mm: a.id, m1: b.id } : null; } catch { return null; } })()`, 120000) as { mm: string; m1: string } | null;
    if (!ids) throw new Error('project did not load');
    note('ids', ids);
    await wait(page, 3000);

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
    check('seed script ran: a class, an abstract class, an enumeration', seeded.every(Boolean), seeded);

    await dm(`await dm.open2(window.LPointerTargetable.fromPointer(${JSON.stringify(ids.mm)}));`);
    await wait(page, 4000);
    const split = await dm(`return dm.splitRight(${JSON.stringify(ids.mm)}, null);`);
    check('split right made group B', split === true, split);
    await wait(page, 5000);
    await page.evaluate(H);
    await page.locator('button', { hasText: /^\s*Save\s*$/ }).first().click().catch(() => page.keyboard.press('Meta+s'));
    await wait(page, 3000);
    await reload();

    const a0 = await G(0), b0 = await G(1);
    note('opening', { a: a0, b: b0 });
    check('two groups open on the metamodel with nodestyle-bar colorset-blue', !!a0 && !!b0 && [a0, b0].every((g) => g.style === 'bar' && g.set === 'blue' && !g.scheme && g.nodes > 0), { a0, b0 });

    // View › Style on A: each style by mouse.
    const styleList = await sub('view_style');
    note('viewStyleEntries', styleList);
    check('View › Style lists Accent bar, Ink, Solid, enabled', !!styleList && !styleList.parentDisabled
        && styleList.entries.length === 3 && ['Accent bar', 'Ink', 'Solid'].every((l, k) => styleList.entries[k]?.text.startsWith(l)) && styleList.entries.every((e: any) => !e.disabled), styleList);
    for (const s of ['ink', 'solid', 'bar'] as const) {
        await activate(0);
        const ok = await viewMenu(['view_style', `view_style_${s}`], { click: true, crop: s === 'ink' ? 'view-style-menu' : undefined });
        const a = await G(0);
        check(`View › Style › ${s} on A puts nodestyle-${s} on A's root`, ok && a?.style === s && a?.set === 'blue', a?.root);
    }
    const styleChecked = await sub('view_style');
    check('View › Style checks the tab\'s style (Accent bar)', /^Accent bar\s+✓/.test(styleChecked?.entries[0]?.text || '') && !/✓/.test(styleChecked?.entries[1]?.text || ''), styleChecked);
    await activate(0);
    await viewMenu(['view_style', 'view_style_ink'], { click: true });

    // View › Colors on A: each set by mouse; the nine retired entries are not listed, and there is no Palette submenu.
    const colorsList = await sub('view_colors');
    note('viewColorsEntries', colorsList);
    const colorTexts = (colorsList?.entries || []).map((e: any) => e.text.replace(/\s+✓$/, ''));
    check('View › Colors lists Blue, Slate, High contrast, then Manage palettes…', ['Blue', 'Slate', 'High contrast', 'Manage palettes'].every((l, k) => (colorTexts[k] || '').startsWith(l)) && colorTexts.length === 4, colorTexts);
    check('View › Colors has no Palette submenu', (await sub('view_color_palette')) === null, null);
    check('View › Colors lists none of the nine retired entries', !colorTexts.some((t: string) => RETIRED_LABELS.some((l) => t.startsWith(l))), colorTexts);
    for (const s of ['slate', 'high-contrast', 'blue', 'slate'] as const) {
        await activate(0);
        const ok = await viewMenu(['view_colors', `view_colorset_${s}`], { click: true });
        const a = await G(0);
        check(`View › Colors › ${SET_NAMES[s]} on A puts colorset-${s} on A's root`, ok && a?.set === s && a?.style === 'ink' && !a?.scheme, a?.root);
    }

    // The palette editor on B: each set by mouse; its button reads the set's name.
    for (const s of ['high-contrast', 'slate', 'blue', 'high-contrast'] as const) {
        const ed = await openEditor(1);
        if (s === 'high-contrast' && !result.meas['paletteEditor'] && ed?.rect) {
            note('paletteEditor', ed);
            check('palette editor lists Blue, Slate, High contrast first and none of the nine retired entries',
                JSON.stringify(ed.options.map((o: any) => o.set)) === JSON.stringify(SETS) && !ed.names.some((n: string) => RETIRED_LABELS.includes(n)), ed);
            check('palette editor button reads «Theme: Blue» and checks Blue', ed.trigger === 'Theme: Blue' && ed.options.find((o: any) => o.active)?.set === 'blue', ed);
        }
        if (!ed) { check(`palette editor opened for ${s}`, false, null); continue; }
        await page.locator(`.toolbar-palette-manager .scheme-selector__option[data-color-set="${s}"]`).first().click();
        await wait(page, 1200);
        await away();
        const b = await G(1);
        check(`palette editor › ${SET_NAMES[s]} on B puts colorset-${s} on B's root`, b?.set === s && b?.style === 'bar' && !b?.scheme, b?.root);
    }
    const edLabel = await openEditor(1);
    check('palette editor button reads the set name after a pick («Theme: High contrast»)', edLabel?.trigger === 'Theme: High contrast', edLabel?.trigger);
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await away();
    await activate(1);
    await viewMenu(['view_style', 'view_style_solid'], { click: true });

    // Two groups, two pairs; the record and a reload keep each.
    const a1 = await G(0), b1 = await G(1);
    note('twoPairs', { a: a1?.root, b: b1?.root });
    check('A holds ink plus slate, B solid plus high-contrast', a1?.style === 'ink' && a1?.set === 'slate' && b1?.style === 'solid' && b1?.set === 'high-contrast', { a: a1?.root, b: b1?.root });
    await wait(page, 1500);
    const rec1 = await page.evaluate(`window.__ap.records()`) as any[];
    note('recordTwoPairs', rec1);
    const mmTabs = rec1.filter((t) => typeof t.id === 'string' && t.id.startsWith(ids.mm));
    check('the record holds the two pairs on the two metamodel tabs', mmTabs.length === 2
        && mmTabs.some((t) => t.nodeStyle === 'ink' && t.colorSet === 'slate' && t.colorScheme === 'default')
        && mmTabs.some((t) => t.nodeStyle === 'solid' && t.colorSet === 'high-contrast' && t.colorScheme === 'default'), mmTabs);
    await reload();
    const a2 = await G(0), b2 = await G(1);
    note('afterReload', { a: a2?.root, b: b2?.root });
    check('after a reload A keeps ink plus slate and B solid plus high-contrast', a2?.style === 'ink' && a2?.set === 'slate' && b2?.style === 'solid' && b2?.set === 'high-contrast', { a: a2?.root, b: b2?.root });

    // A custom palette on A, created in the palette editor by mouse: its color set on the root, the styles enabled (R-MT-48).
    const edNew = await openEditor(0);
    check('the palette editor opens on A', !!edNew, edNew);
    await page.locator('.toolbar-palette-manager .scheme-selector__new-btn').first().click();
    await wait(page, 300);
    await page.locator('.toolbar-palette-manager .scheme-selector__editor-name').first().fill(CUSTOM_NAME);
    await page.locator('.toolbar-palette-manager .scheme-selector__editor-btn--primary').first().click();
    await wait(page, 1500);
    await away();
    const a3 = await G(0);
    note('customPalette', a3?.root);
    check('with a custom palette the root carries colorset-custom- and no scheme- class', !a3?.scheme && /^custom-/.test(a3?.set || ''), a3?.root);
    const styleOnPalette = await sub('view_style');
    note('viewStyleOnCustom', styleOnPalette);
    check('with a custom palette the three styles stay enabled, one checked', styleOnPalette?.entries.length === 3
        && styleOnPalette.entries.every((e: any) => !e.disabled) && styleOnPalette.entries.filter((e: any) => /✓/.test(e.text)).length === 1, styleOnPalette);
    const colorsOnPalette = await sub('view_colors');
    note('viewColorsOnCustom', colorsOnPalette);
    const onCustom = (colorsOnPalette?.entries || []).map((e: any) => e.text);
    check('with a custom palette View › Colors lists the sets, the palette checked, then Manage palettes…',
        onCustom.length === 5 && !onCustom.slice(0, 3).some((t: string) => /✓/.test(t)) && new RegExp('^' + CUSTOM_NAME + '\\s+✓').test(onCustom[3] || '') && /^Manage palettes/.test(onCustom[4] || ''), onCustom);
    // The crops of the Colors menu and of the palette editor, now that «Your palettes» has an entry.
    await activate(0);
    await viewMenu(['view_colors', 'view_colorset_blue'], { crop: 'view-colors-menu' });
    const edCrop = await openEditor(0);
    if (edCrop?.rect) {
        const file = `${OUT}/palette-editor.png`;
        await page.screenshot({ path: file, clip: { x: Math.max(0, Math.round(edCrop.rect.x) - 8), y: Math.max(0, Math.round(edCrop.rect.y) - 8), width: Math.round(edCrop.rect.w) + 16, height: Math.round(edCrop.rect.h) + 16 } });
        console.log(`CROP  ${file}`);
        result.meas['crop:palette-editor'] = file;
        note('paletteEditorCrop', edCrop);
        const menuLeft = await page.evaluate(`window.__ap.viewMenuRect()`);
        check('the View menu is closed when the palette editor is cropped', menuLeft === null, menuLeft);
        check('the palette editor lists the custom palette under «Your palettes» and none of the nine retired entries',
            edCrop.names.includes(CUSTOM_NAME) && !edCrop.names.some((n: string) => RETIRED_LABELS.includes(n)), edCrop.names);
    }
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await away();

    // The retired schemes at open: A monochrome, B print on the tab, their pairs dropped.
    const [tabA, tabB] = [mmTabs[0].id, mmTabs[1].id];
    await page.evaluate(`localStorage.setItem('__asPickPatch', ${JSON.stringify(JSON.stringify({ tabs: {
        [tabA]: { colorScheme: 'monochrome', nodeStyle: null, colorSet: null },
        [tabB]: { colorScheme: 'print', nodeStyle: null, colorSet: null },
    } }))})`);
    const consoleBefore = result.consoleErrors.length;
    await reload();
    const r = [await G(0), await G(1)];
    note('retiredReopened', r.map((g) => g?.root));
    await wait(page, 1500);
    const rec2 = await page.evaluate(`window.__ap.records()`) as any[];
    note('retiredRecord', rec2);
    const recA = rec2.find((t) => t.id === tabA), recB = rec2.find((t) => t.id === tabB);
    check('stored monochrome opens as default plus slate (bar kept from the global key chain)', !!recA && recA.colorScheme === 'default' && recA.colorSet === 'slate', recA);
    check('stored print opens as default plus ink plus slate', !!recB && recB.colorScheme === 'default' && recB.nodeStyle === 'ink' && recB.colorSet === 'slate', recB);
    check('neither reopened root carries a scheme- class; one is colorset-slate with ink, both slate',
        r.every((g) => !!g && !g.scheme && g.set === 'slate') && r.some((g) => g?.style === 'ink'), r.map((g) => g?.root));
    check('the roots match the rewritten record', r.every((g) => rec2.some((t) => t.id.startsWith(ids.mm) && t.nodeStyle === g?.style && t.colorSet === g?.set)), { roots: r.map((g) => g?.root), rec2 });

    // high-contrast from the global key: A drops its scheme and pair. B stored as sapphire, its pair (ink, slate) kept.
    await page.evaluate(`localStorage.setItem('__asPickPatch', ${JSON.stringify(JSON.stringify({ tabs: { [tabA]: { colorScheme: null, nodeStyle: null, colorSet: null }, [tabB]: { colorScheme: 'sapphire' } }, global: { 'editor-v2-color-scheme': 'high-contrast' } }))})`);
    await reload();
    await wait(page, 1500);
    const rec3 = await page.evaluate(`window.__ap.records()`) as any[];
    const recA3 = rec3.find((t) => t.id === tabA);
    const roots3 = [await G(0), await G(1)];
    note('globalHighContrast', { recA3, roots: roots3.map((g) => g?.root) });
    check('the global key high-contrast opens A as default plus colorset high-contrast', !!recA3 && recA3.colorScheme === 'default' && recA3.colorSet === 'high-contrast'
        && roots3.some((g) => g?.set === 'high-contrast' && !g?.scheme), { recA3, roots: roots3.map((g) => g?.root) });
    const recB3 = rec3.find((t) => t.id === tabB);
    check('stored sapphire opens B as default with its own pair, ink plus slate', !!recB3 && recB3.colorScheme === 'default' && recB3.nodeStyle === 'ink' && recB3.colorSet === 'slate'
        && roots3.some((g) => g?.style === 'ink' && g?.set === 'slate' && !g?.scheme), { recB3, roots: roots3.map((g) => g?.root) });
    const globalAfter = await page.evaluate(`localStorage.getItem('editor-v2-color-scheme')`);
    check('the global key is not rewritten at open', globalAfter === 'high-contrast', globalAfter);
    check('no console errors while the retired schemes reopen', result.consoleErrors.length === consoleBefore, result.consoleErrors.slice(consoleBefore));

    // A viewpoint tab: View › Style and View › Colors disabled with their titles.
    const vpId = await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); return j.DViewPoint.newVP('PickVP', undefined, true, 'Pointer_AsPickProbeVP').id; })()`);
    await wait(page, 1500);
    await dm(`await dm.openModelTab(${JSON.stringify(ids.m1)}, ${JSON.stringify(vpId)});`);
    await wait(page, 5000);
    await page.evaluate(H);
    const modelIndex = ((await page.evaluate(`window.__ap.panels().map((p, i) => window.__ap.group(i))`)) as any[]).findIndex((g) => g && g.tab === M1);
    if (modelIndex >= 0) {
        await activate(modelIndex);
        await (await panel(modelIndex)).locator('.syntax-chip:visible').first().click();
        await wait(page, 400);
        await page.locator('.toolbar-viewpoint-menu [role=option]', { hasText: 'PickVP' }).first().click();
        await wait(page, 3000);
    }
    const vpGroups = await page.evaluate(`window.__ap.panels().map((p, i) => window.__ap.group(i))`) as any[];
    const vpIndex = vpGroups.findIndex((g) => g && /PickVP/.test(g.chip || ''));
    note('viewpointTab', { vpId, groups: vpGroups });
    check('a group shows the model tab on the viewpoint', vpIndex >= 0, vpGroups);
    if (vpIndex >= 0) {
        await activate(vpIndex);
        const st = await sub('view_style');
        const co = await sub('view_colors');
        note('viewMenusOnViewpoint', { st, co });
        check('on a viewpoint tab the three styles are disabled with the viewpoint title',
            st?.entries.length === 3 && st.entries.every((e: any) => e.disabled && e.title === STYLE_VP_TITLE), st);
        check('on a viewpoint tab the colors entries are disabled with the colors title',
            (co?.entries.length ?? 0) >= 4 && co.entries.every((e: any) => e.disabled && COLORS_VP_TITLE.test(e.title || '')), co);
    }
} catch (e) {
    check('probe ran to the end', false, String(e));
}
check('no page errors', result.errors.length === 0, result.errors);
check('no console errors in the whole run', result.consoleErrors.length === 0, result.consoleErrors);
result.passes = passes;
result.failures = failures;
writeFileSync(`${OUT}/as-pick-probe.json`, JSON.stringify(result, null, 2));
console.log(`RESULT  ${passes}/${passes + failures}  ${OUT}/as-pick-probe.json`);
await browser.close();
process.exit(failures ? 1 : 0);
