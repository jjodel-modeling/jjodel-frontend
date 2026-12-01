/**
 * as-clean probe (P-2026-11-30-2205): deleting the retired notations, color schemes and palettes changes no pixel.
 *
 * DemoESM imported (fixtures/scene_3_DemoESM.jjodel), Advanced mode, 1600x1000. A JjScript seed adds a class, an
 * abstract class, an enumeration, a generalization and a reference to the metamodel, then Save. The metamodel opens in
 * one group, where Auto layout (by mouse), Save and a reload pin the layout and the zoom before any shot. Shots, all
 * reached by mouse on the menus, the chip and the palette editor, of the canvas pane at that zoom:
 *   - the nine pairs, three node styles by three color sets (View › Style, View › Colors);
 *   - one custom palette, created in the palette editor, with each of the three styles;
 *   - the tab stored with each retired notation (er, simplified, wireframe, compact) and each retired scheme
 *     (monochrome, high-contrast, print, sapphire), set through the tab record before a reload, with the global keys
 *     cleared, so each opens on its mapping alone;
 *   - View › Style, View › Colors, the palette editor, the syntax chip popover;
 *   - a model tab on a viewpoint.
 * Checks: each retired id opens as its mapping says (root classes and the rewritten tab record); 0 page errors, 0
 * console errors. AS_CLEAN_PHASE=after also compares every shot with its baseline pixel by pixel, tolerance 0, and
 * saves `<name>.diff.png` beside a shot that differs.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe ~/jjodel-w-asclean scripts/probe/as-clean-probe.ts --port 3174
 * Env:  AS_CLEAN_PHASE  baseline (default) or after
 *       AS_CLEAN_OUT    root of the shot folders (default ~/.jjodel-lanes/P-2026-11-30-2205/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3174/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const PHASE = process.env.AS_CLEAN_PHASE === 'after' ? 'after' : 'baseline';
const ROOT = process.env.AS_CLEAN_OUT || `${homedir()}/.jjodel-lanes/P-2026-11-30-2205/shots`;
const OUT = `${ROOT}/${PHASE}`;
const BASE = `${ROOT}/baseline`;
const FIXTURE = new globalThis.URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url).pathname;
const MM = 'DemoESM', M1 = 'demoESM';
const VIEWPORT = { width: 1600, height: 1000 };
const SEED = [
    'create class CleanConcrete',
    'create attribute width in CleanConcrete type Integer',
    'create abstract class CleanAbstract',
    'create attribute title in CleanAbstract type String',
    'create enum CleanColor',
    'create literal RED in CleanColor',
    'create class CleanLeaf extends CleanAbstract',
    'create reference peer in CleanLeaf type CleanConcrete',
];
const PALETTE_NAME = 'Probe teal';
const PALETTE_SEED = '#2a9d8f';
const STYLES = ['bar', 'ink', 'solid'] as const;
const SETS = ['blue', 'slate', 'high-contrast'] as const;
const GLOBAL_KEYS = ['editor-v2-notation', 'editor-v2-color-scheme', 'editor-v2-show-members', 'editor-v2-node-style', 'editor-v2-color-set'];
mkdirSync(OUT, { recursive: true });

let failures = 0;
let passes = 0;
const result: any = { url: URL, phase: PHASE, checks: [] as any[], meas: {} as Record<string, unknown>, shots: [] as string[], diffs: {} as Record<string, unknown>, errors: [] as string[], consoleErrors: [] as string[] };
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

// In-page helpers: window.__cl. Groups are the dock panels that show a visible canvas, left to right.
const H = String.raw`(() => {
  const vis = (el) => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : true); };
  const panels = () => [...document.querySelectorAll('.dock-panel')].filter((p) => [...p.querySelectorAll('.editor-v2')].some(vis)).sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x);
  const edOf = (i) => { const p = panels()[i]; return p ? [...p.querySelectorAll('.editor-v2')].find(vis) : null; };
  const rectOf = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const group = (i) => {
    const p = panels()[i]; if (!p) return null;
    const ed = edOf(i);
    const root = ed.className;
    const m = (re) => (root.match(re) || [])[1] || null;
    return {
      tab: p.querySelector('.dock-tab-active')?.textContent?.trim() ?? null,
      chip: [...p.querySelectorAll('.syntax-chip')].find(vis)?.getAttribute('aria-label') ?? null,
      root, notation: m(/(?:^|\s)notation-(\S+)/), style: m(/(?:^|\s)nodestyle-(\S+)/), set: m(/(?:^|\s)colorset-(\S+)/), scheme: m(/(?:^|\s)scheme-(\S+)/),
      nodes: [...ed.querySelectorAll('.mm-node')].filter(vis).length,
      bodies: [...ed.querySelectorAll('.mm-node__body')].filter(vis).length,
      seeded: ['CleanConcrete', 'CleanAbstract', 'CleanColor', 'CleanLeaf'].filter((n) => [...ed.querySelectorAll('.mm-node__name')].some((e) => vis(e) && e.textContent.trim() === n)),
      viewport: ed.querySelector('.react-flow__viewport')?.style.transform ?? null,
      layout: [...ed.querySelectorAll('.react-flow__node')].map((n) => (n.querySelector('.mm-node__name')?.textContent.trim() ?? '?') + '@' + n.style.transform).sort().join('|'),
    };
  };
  const pane = (i) => { const ed = edOf(i); return ed ? rectOf(ed.querySelector('.react-flow')) : null; };
  const records = () => { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith('jjodel.editorGroups.')) continue; const rec = JSON.parse(localStorage.getItem(k)); const walk = (n) => { if (!n) return; if (Array.isArray(n.tabs)) n.tabs.forEach((t) => o.push({ id: t.id, modelId: t.modelId ?? null, viewpointId: t.viewpointId ?? null, notation: t.notation, showMembers: t.showMembers, colorScheme: t.colorScheme, nodeStyle: t.nodeStyle, colorSet: t.colorSet })); (n.children || []).forEach(walk); }; walk(rec.layout && rec.layout.dockbox); } return o; };
  const viewMenuRect = () => { const top = [...document.querySelectorAll('.nav-hamburger')].find((h) => h.querySelector(':scope > .menu-title')?.textContent.trim() === 'View'); if (!top) return null; const els = [...top.querySelectorAll('ul.context-menu')].filter(vis); if (!els.length) return null; const rs = els.map((e) => e.getBoundingClientRect()); const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - y }; };
  const editor = () => { const m = document.querySelector('.toolbar-palette-manager'); if (!m) return null; const rs = [m.querySelector('.scheme-selector__trigger'), m.querySelector('.scheme-selector__dropdown'), m.querySelector('.scheme-selector__submenu')].filter(Boolean).map((e) => e.getBoundingClientRect()); const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { names: [...m.querySelectorAll('.scheme-selector__option-name, .scheme-selector__group-label, .scheme-selector__sub-option-name')].map((e) => e.textContent.trim()), rect: { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - y } }; };
  const chipMenu = () => { const m = document.querySelector('.toolbar-viewpoint-menu'); return m && vis(m) ? { rect: rectOf(m), options: [...m.querySelectorAll('[role=option]')].map((o) => o.textContent.trim()) } : null; };
  window.__cl = { vis, panels, group, pane, records, viewMenuRect, editor, chipMenu };
  return true;
})()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VIEWPORT });
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await seed(ctx, true);
// A patch left in localStorage rewrites the editor-groups record and the global keys before the app reads them, after
// any flush the unloading page made: { tabs: { [tabId]: { [field]: value | null } }, global: { [key]: value | null } }.
await ctx.addInitScript(() => {
    const raw = localStorage.getItem('__asCleanPatch');
    if (!raw) return;
    localStorage.removeItem('__asCleanPatch');
    const patch = JSON.parse(raw) as { tabs?: Record<string, Record<string, unknown>>; global?: Record<string, string | null> };
    for (const [k, v] of Object.entries(patch.global || {})) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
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

const G = (i: number) => page.evaluate(`window.__cl.group(${i})`) as Promise<any>;
const dm = (body: string) => page.evaluate(String.raw`(async () => { const dm = (await import('/src/components/abstract/DockManager.tsx')).default; ${body} })()`);
async function panel(i: number) {
    await page.evaluate(`window.__cl.panels().forEach((p, k) => p.setAttribute('data-cl-group', String(k)))`);
    return page.locator(`.dock-panel[data-cl-group="${i}"]`);
}
async function activate(i: number) {
    await (await panel(i)).locator('.dock-tab-active').first().click();
    await wait(page, 600);
}
const away = async () => { await page.mouse.move(VIEWPORT.width / 2, VIEWPORT.height - 6); await wait(page, 300); };
const viewTop = () => page.locator('.nav-hamburger', { has: page.locator(':scope > .menu-title', { hasText: /^\s*View\s*$/ }) }).first();
const shot = async (name: string, r: { x: number; y: number; w: number; h: number } | null, pad = 8) => {
    if (!r) { check(`shot ${name} taken`, false, 'no rect'); return; }
    const file = `${OUT}/${name}.png`;
    await page.screenshot({ timeout: 180000, path: file, clip: { x: Math.max(0, Math.round(r.x) - pad), y: Math.max(0, Math.round(r.y) - pad), width: Math.round(r.w) + 2 * pad, height: Math.round(r.h) + 2 * pad } });
    console.log(`SHOT  ${file}`);
    result.shots.push(name);
};
/** The «Support Jjodel» toast shows on a timer: closed before a canvas shot, so no shot depends on when it came. */
const dismissToast = async () => {
    const closed = await page.evaluate(`(() => { const t = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Support Jjodel'); if (!t) return false; let c = t.parentElement; while (c && !c.querySelector('button')) c = c.parentElement; const b = c && c.querySelector('button'); if (!b) return false; b.click(); return true; })()`);
    if (closed) { result.meas.toastClosed = ((result.meas.toastClosed as number) || 0) + 1; await wait(page, 600); }
};
/** The canvas pane of group i, after the transitions settle and with the pointer off the canvas. */
const canvasShot = async (name: string, i = 0) => {
    await activate(i);
    await page.evaluate(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
    await dismissToast();
    await away();
    await wait(page, 1200);
    const g = await G(i);
    note(`state:${name}`, { root: g?.root, nodes: g?.nodes, bodies: g?.bodies, seeded: g?.seeded, viewport: g?.viewport, layout: g?.layout });
    await shot(name, await page.evaluate(`window.__cl.pane(${i})`) as any, 0);
};

/** View › <path...> by mouse: hover View and each submenu of the path, then click the last id, or shoot and leave. */
async function viewMenu(path: string[], opts: { click?: boolean; shot?: string } = {}) {
    await viewTop().hover();
    await wait(page, 400);
    for (const id of path.slice(0, -1)) { await page.locator('#navbar_' + id).first().hover(); await wait(page, 400); }
    const last = page.locator('#navbar_' + path[path.length - 1]).first();
    await last.hover();
    await wait(page, 600);
    if (opts.shot) await shot(opts.shot, await page.evaluate(`window.__cl.viewMenuRect()`) as any);
    const visible = await last.isVisible().catch(() => false);
    if (opts.click && visible) { await last.click(); await wait(page, 1200); }
    await away();
    return visible;
}

async function openEditor(i: number) {
    await activate(i);
    await viewMenu(['view_colors', 'view_color_manage'], { click: true });
    await poll(page, `!!document.querySelector('.toolbar-palette-manager .scheme-selector__dropdown')`, 5000);
    await page.evaluate(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
    await wait(page, 400);
    return page.evaluate(`window.__cl.editor()`) as Promise<any>;
}
const closeEditor = async () => { await page.keyboard.press('Escape'); await wait(page, 400); await away(); };

const reload = async () => {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && document.querySelectorAll('.editor-v2').length >= 1)`, 180000);
    await wait(page, 8000);
    await page.evaluate(H);
};
const reloadWith = async (tab: Record<string, unknown>, tabId: string) => {
    const global = Object.fromEntries(GLOBAL_KEYS.map((k) => [k, null]));
    await page.evaluate(`localStorage.setItem('__asCleanPatch', ${JSON.stringify(JSON.stringify({ tabs: { [tabId]: tab }, global }))})`);
    await reload();
};
const recordOf = async (tabId: string) => ((await page.evaluate(`window.__cl.records()`)) as any[]).find((r) => r.id === tabId) ?? null;

/** In a blank page: the count of differing pixels of two PNGs, tolerance 0, and a diff image (red where they differ). */
async function pixelDiff(a: string, b: string): Promise<{ sameSize: boolean; size: string; diff: number; image: string | null }> {
    const p = await ctx.newPage();
    try {
        await p.setContent('<html><body></body></html>');
        return await p.evaluate(async ([x, y]) => {
            const load = (s: string) => new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/png;base64,' + s; });
            const [ia, ib] = await Promise.all([load(x), load(y)]);
            const size = `${ia.width}x${ia.height} vs ${ib.width}x${ib.height}`;
            if (ia.width !== ib.width || ia.height !== ib.height) return { sameSize: false, size, diff: -1, image: null };
            const data = (im: HTMLImageElement) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d')!; g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height); };
            const da = data(ia), db = data(ib);
            const out = document.createElement('canvas'); out.width = ia.width; out.height = ia.height;
            const og = out.getContext('2d')!; const od = og.createImageData(ia.width, ia.height);
            let diff = 0;
            for (let k = 0; k < da.data.length; k += 4) {
                const same = da.data[k] === db.data[k] && da.data[k + 1] === db.data[k + 1] && da.data[k + 2] === db.data[k + 2] && da.data[k + 3] === db.data[k + 3];
                if (!same) diff++;
                od.data[k] = same ? da.data[k] : 255; od.data[k + 1] = same ? da.data[k + 1] : 0; od.data[k + 2] = same ? da.data[k + 2] : 0; od.data[k + 3] = same ? 60 : 255;
            }
            og.putImageData(od, 0, 0);
            return { sameSize: true, size, diff, image: diff ? out.toDataURL('image/png').split(',')[1] : null };
        }, [a, b] as [string, string]);
    } finally { await p.close(); }
}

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
    check('seed script ran: class, abstract class, enumeration, generalization, reference', seeded.every(Boolean), seeded);

    await dm(`await dm.open2(window.LPointerTargetable.fromPointer(${JSON.stringify(ids.mm)}));`);
    await wait(page, 5000);
    await page.evaluate(H);
    await page.locator('button', { hasText: /^\s*Save\s*$/ }).first().click().catch(() => page.keyboard.press('Meta+s'));
    await wait(page, 3000);
    const recs0 = (await page.evaluate(`window.__cl.records()`)) as any[];
    const TAB: string | null = recs0.find((r) => r.modelId === ids.mm)?.id ?? null;
    note('records', recs0);
    check('the metamodel tab is in the editor-groups record', !!TAB, recs0);
    if (!TAB) throw new Error('no metamodel tab');
    // Every state starts from the same record: the defaults, global keys cleared.
    await reloadWith({ notation: null, showMembers: null, colorScheme: null, nodeStyle: null, colorSet: null }, TAB);
    // The open-time layout of the seeded vertices depends on timing, so every run pins it the same way: Auto layout by
    // mouse, the positions left to settle, Save, and a reload on the same record. The baseline and the after run then
    // shoot the same layout at the same zoom, and `layoutPinned` lets the after run compare the two.
    const settle = async (): Promise<string | null> => {
        let prev: string | null = null;
        for (let k = 0; k < 60; k++) { await wait(page, 1500); const cur = ((await G(0)) as any)?.layout ?? null; if (cur && cur === prev) return cur; prev = cur; }
        return null;
    };
    await activate(0);
    await settle();
    await page.locator('.dock-panel button.toolbar-btn[title="Auto layout"]').first().click();
    const laidOut = await settle();
    check('Auto layout settled', !!laidOut, laidOut);
    await page.locator('button', { hasText: /^\s*Save\s*$/ }).first().click().catch(() => page.keyboard.press('Meta+s'));
    await wait(page, 3000);
    await reloadWith({ notation: null, showMembers: null, colorScheme: null, nodeStyle: null, colorSet: null }, TAB);
    const pinned = await settle();
    note('layoutPinned', { layout: pinned, viewport: ((await G(0)) as any)?.viewport ?? null });
    check('the layout survives the reload', !!pinned && pinned === laidOut, { laidOut, pinned });
    const g0 = await G(0);
    note('opening', g0);
    check('the metamodel opens with notation-uml nodestyle-bar colorset-blue, no scheme class, the four seeded nodes shown',
        g0?.notation === 'uml' && g0?.style === 'bar' && g0?.set === 'blue' && !g0?.scheme && (g0?.seeded?.length ?? 0) === 4, g0);

    // 1. The nine pairs, by mouse.
    for (const s of STYLES) {
        for (const c of SETS) {
            await activate(0);
            await viewMenu(['view_style', `view_style_${s}`], { click: true });
            await viewMenu(['view_colors', `view_colorset_${c}`], { click: true });
            const g = await G(0);
            check(`pair ${s} + ${c} on the root`, g?.style === s && g?.set === c && !g?.scheme, g?.root);
            await canvasShot(`pair-${s}-${c}`);
        }
    }

    // 2. The UI: View › Style, View › Colors (on bar + blue), the syntax chip popover.
    await activate(0);
    await viewMenu(['view_style', 'view_style_bar'], { click: true });
    await activate(0);
    await viewMenu(['view_colors', 'view_colorset_blue'], { click: true });
    await activate(0);
    await viewMenu(['view_style', 'view_style_solid'], { shot: 'ui-view-style' });
    await activate(0);
    await viewMenu(['view_colors', 'view_color_manage'], { shot: 'ui-view-colors' });
    await activate(0);
    await (await panel(0)).locator('.syntax-chip:visible').first().click();
    await wait(page, 600);
    const chip = await page.evaluate(`window.__cl.chipMenu()`) as any;
    note('chipMenu', chip);
    check('the syntax chip popover lists Abstract syntax and Show members', !!chip && chip.options.some((o: string) => /Abstract syntax/.test(o)) && chip.options.some((o: string) => /Show members/.test(o)), chip);
    await shot('ui-syntax-chip', chip?.rect ?? null);
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await away();

    // 3. One custom palette, created in the palette editor, with the three styles; the editor shot holds it.
    await openEditor(0);
    await page.locator('.toolbar-palette-manager .scheme-selector__new-btn').first().click();
    await wait(page, 300);
    await page.locator('.toolbar-palette-manager .scheme-selector__editor-name').first().fill(PALETTE_NAME);
    await page.locator('.toolbar-palette-manager .scheme-selector__editor-seed').first().fill(PALETTE_SEED);
    await wait(page, 200);
    await page.locator('.toolbar-palette-manager .scheme-selector__editor-btn--primary').first().click();
    await wait(page, 1500);
    await away();
    const pal = (JSON.parse(await page.evaluate(`localStorage.getItem('jjodel.customPalettes') || '[]'`) as string) as any[]).find((p) => p && p.name === PALETTE_NAME);
    check('the custom palette was created', !!pal, pal);
    for (const s of STYLES) {
        await activate(0);
        await viewMenu(['view_style', `view_style_${s}`], { click: true });
        const g = await G(0);
        check(`custom set with ${s} on the root`, g?.style === s && g?.set === pal?.id && !g?.scheme, g?.root);
        await canvasShot(`custom-${s}`);
    }
    const ed = await openEditor(0);
    note('paletteEditor', ed);
    await page.locator('.toolbar-palette-manager .scheme-selector__group-item').first().hover();
    await wait(page, 600);
    const ed2 = await page.evaluate(`window.__cl.editor()`) as any;
    await shot('ui-palette-editor', ed2?.rect ?? ed?.rect ?? null);
    await closeEditor();

    // 4. The retired notations, stored on the tab, global keys cleared.
    const notations: Array<[string, boolean]> = [['er', true], ['simplified', true], ['wireframe', true], ['compact', false]];
    for (const [n, members] of notations) {
        await reloadWith({ notation: n, showMembers: null, colorScheme: 'default', nodeStyle: 'bar', colorSet: 'blue' }, TAB);
        const g = await G(0);
        const rec = await recordOf(TAB);
        note(`retired-notation:${n}`, { root: g?.root, bodies: g?.bodies, rec });
        check(`stored ${n} opens as uml with members ${members ? 'shown' : 'hidden'}, the record rewritten`,
            g?.notation === 'uml' && rec?.notation === 'uml' && rec?.showMembers === members && (members ? (g?.bodies ?? 0) > 0 : g?.bodies === 0), { root: g?.root, bodies: g?.bodies, rec });
        await canvasShot(`notation-${n}`);
    }

    // 5. The retired schemes, stored on the tab with no pair of its own, global keys cleared.
    const schemes: Array<[string, string, string]> = [['monochrome', 'bar', 'slate'], ['high-contrast', 'bar', 'high-contrast'], ['print', 'ink', 'slate'], ['sapphire', 'bar', 'blue']];
    for (const [sc, style, set] of schemes) {
        await reloadWith({ notation: 'uml', showMembers: null, colorScheme: sc, nodeStyle: null, colorSet: null }, TAB);
        const g = await G(0);
        const rec = await recordOf(TAB);
        note(`retired-scheme:${sc}`, { root: g?.root, rec });
        check(`stored ${sc} opens as default plus ${style} and ${set}, the record rewritten`,
            !g?.scheme && g?.style === style && g?.set === set && rec?.colorScheme === 'default' && rec?.nodeStyle === style && rec?.colorSet === set, { root: g?.root, rec });
        await canvasShot(`scheme-${sc}`);
    }

    // 6. A model tab on a viewpoint.
    await reloadWith({ notation: 'uml', showMembers: null, colorScheme: 'default', nodeStyle: 'bar', colorSet: 'blue' }, TAB);
    const vpId = await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); return j.DViewPoint.newVP('CleanVP', undefined, true, 'Pointer_AsCleanProbeVP').id; })()`);
    await wait(page, 1500);
    await dm(`await dm.openModelTab(${JSON.stringify(ids.m1)}, ${JSON.stringify(vpId)});`);
    await wait(page, 5000);
    await page.evaluate(H);
    const groups = (await page.evaluate(`window.__cl.panels().map((p, i) => window.__cl.group(i))`)) as any[];
    const mi = groups.findIndex((g) => g && g.tab === M1);
    if (mi >= 0) {
        await activate(mi);
        await (await panel(mi)).locator('.syntax-chip:visible').first().click();
        await wait(page, 400);
        await page.locator('.toolbar-viewpoint-menu [role=option]', { hasText: 'CleanVP' }).first().click();
        await wait(page, 3000);
    }
    const vpGroups = (await page.evaluate(`window.__cl.panels().map((p, i) => window.__cl.group(i))`)) as any[];
    const vi = vpGroups.findIndex((g) => g && /CleanVP/.test(g.chip || ''));
    note('viewpointTab', { vpId, groups: vpGroups });
    check('a group shows the model tab on the viewpoint', vi >= 0, vpGroups);
    if (vi >= 0) await canvasShot('viewpoint-tab', vi);
} catch (e) {
    check('probe ran to the end', false, String(e));
}
check('no page errors', result.errors.length === 0, result.errors);
check('no console errors in the whole run', result.consoleErrors.length === 0, result.consoleErrors);

// 7. After: every shot pixel-identical to its baseline.
if (PHASE === 'after') {
    for (const name of result.shots as string[]) {
        const b = `${BASE}/${name}.png`;
        if (!existsSync(b)) { check(`${name}: baseline exists`, false, b); continue; }
        const d = await pixelDiff(readFileSync(b).toString('base64'), readFileSync(`${OUT}/${name}.png`).toString('base64'));
        if (d.image) writeFileSync(`${OUT}/${name}.diff.png`, Buffer.from(d.image, 'base64'));
        result.diffs[name] = { size: d.size, diff: d.diff };
        check(`${name}: pixel-identical to the baseline`, d.sameSize && d.diff === 0, { size: d.size, diff: d.diff });
    }
    const missing = ((): string[] => { try { return (JSON.parse(readFileSync(`${BASE}/as-clean-probe.json`, 'utf8')).shots as string[]).filter((n) => !result.shots.includes(n)); } catch { return ['<no baseline json>']; } })();
    check('every baseline shot was taken again', missing.length === 0, missing);
    const basePin = ((): any => { try { return JSON.parse(readFileSync(`${BASE}/as-clean-probe.json`, 'utf8')).meas.layoutPinned; } catch { return null; } })();
    check('the pinned layout and zoom equal the baseline', JSON.stringify(basePin) === JSON.stringify(result.meas.layoutPinned), { base: basePin, after: result.meas.layoutPinned });
}

result.passes = passes;
result.failures = failures;
writeFileSync(`${OUT}/as-clean-probe.json`, JSON.stringify(result, null, 2));
console.log(`RESULT  ${passes}/${passes + failures}  ${OUT}/as-clean-probe.json`);
await browser.close();
process.exit(failures ? 1 : 0);
