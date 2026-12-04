/**
 * as-custom probe (P-2026-11-30-1750): a custom palette is a color set derived from its seed, and one store serves
 * every canvas.
 *
 * DemoESM imported (fixtures/scene_3_DemoESM.jjodel), Advanced mode, 1600x1000. A JjScript seed adds a class, an
 * abstract class and an enumeration to the metamodel, then Save. The metamodel opens in group A, Split Right puts a
 * second tab on it in group B. Checks, all by mouse on the menus and the palette editor:
 *   - a palette created in the palette editor of A is picked in A only (`colorset-custom-<uuid>`, no scheme class),
 *     and B lists it in View › Colors and in the palette editor without a reload;
 *   - the store writes one `<style id="jjodel-custom-palettes">` holding `.editor-v2.colorset-<id>` and no
 *     `scheme-custom-` block;
 *   - with the custom set each of the three styles puts `nodestyle-<id> colorset-custom-<uuid>` on the root; the ramps
 *     on the root equal `deriveColorSetRamps(seed)`; the class header, the enumeration header and the attribute type
 *     read their colors from those ramps; the attribute type reaches 4.5:1 against the node body; the enumeration
 *     hue differs from the class hue by more than 120 degrees in bar and solid;
 *   - a reload keeps the custom set in A and the other pair in B;
 *   - a stored `colorScheme` `custom-<uuid>` on B opens as default plus that set, and the record is rewritten;
 *   - closing group B leaves the style element in place for A;
 *   - deleting the palette sends A back to `colorset-blue` at once;
 *   - 0 page errors, 0 console errors.
 * Crops: custom-bar.png, custom-ink.png, custom-solid.png, view-colors-custom.png, palette-editor-custom.png.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe ~/jjodel-w-ascustom scripts/probe/as-custom-probe.ts --port 3172
 * Env:  AS_CUSTOM_OUT   folder of the JSON result and the crops (default ~/.jjodel-lanes/P-2026-11-30-1750/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3172/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const OUT = process.env.AS_CUSTOM_OUT || `${homedir()}/.jjodel-lanes/P-2026-11-30-1750/shots`;
const FIXTURE = new globalThis.URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url).pathname;
const MM = 'DemoESM';
const VIEWPORT = { width: 1600, height: 1000 };
const SEED = [
    'create class PickConcrete',
    'create attribute width in PickConcrete type Integer',
    'create abstract class PickAbstract',
    'create attribute title in PickAbstract type String',
    'create enum PickColor',
    'create literal RED in PickColor',
];
const PALETTE_NAME = 'Probe teal';
const PALETTE_SEED = '#2a9d8f';
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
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

// Color arithmetic on #rrggbb, node side.
const rgbOf = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
const lum = (hex: string) => { const [r, g, b] = rgbOf(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hue = (hex: string) => {
    const [r, g, b] = rgbOf(hex); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d === 0) return 0;
    const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
};
const hueDist = (a: string, b: string) => { const d = Math.abs(hue(a) - hue(b)) % 360; return d > 180 ? 360 - d : d; };
const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/.test(s);

// In-page helpers: window.__ac. Groups are the dock panels that show a visible canvas, left to right.
const H = String.raw`(() => {
  const vis = (el) => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : true); };
  const panels = () => [...document.querySelectorAll('.dock-panel')].filter((p) => [...p.querySelectorAll('.editor-v2')].some(vis)).sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x);
  const edOf = (i) => { const p = panels()[i]; return p ? [...p.querySelectorAll('.editor-v2')].find(vis) : null; };
  const group = (i) => {
    const p = panels()[i]; if (!p) return null;
    const ed = edOf(i);
    const root = ed.className;
    const m = (re) => (root.match(re) || [])[1] || null;
    return {
      tab: p.querySelector('.dock-tab-active')?.textContent?.trim() ?? null,
      root, style: m(/(?:^|\s)nodestyle-(\S+)/), set: m(/(?:^|\s)colorset-(\S+)/), scheme: m(/(?:^|\s)scheme-(\S+)/),
      nodes: [...ed.querySelectorAll('.mm-node')].filter(vis).length,
    };
  };
  const hex = (c) => { if (!c) return null; const s = String(c).trim().toLowerCase(); if (/^#[0-9a-f]{6}$/.test(s)) return s; const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return s; const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); if (p.length > 3 && p[3] === 0) return 'transparent'; return '#' + p.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); };
  const look = (i) => {
    const ed = edOf(i); if (!ed) return null;
    const cs = getComputedStyle(ed);
    const ramps = {};
    for (const r of ['primary', 'accent', 'neutral']) { ramps[r] = {}; for (const s of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]) ramps[r][s] = hex(cs.getPropertyValue('--as-' + r + '-' + s)); }
    const node = (name) => { const n = [...ed.querySelectorAll('.mm-node__name')].find((e) => vis(e) && e.textContent.trim() === name); return n ? n.closest('.mm-node') : null; };
    const read = (name) => {
      const n = node(name); if (!n) return null;
      const h = n.querySelector('.mm-node__header'); const hs = h ? getComputedStyle(h) : null;
      const icon = h ? h.querySelector('i.bi') : null; const is = icon ? getComputedStyle(icon) : null;
      const t = n.querySelector('.mm-field__type');
      return { body: hex(getComputedStyle(n).backgroundColor), headerBg: hs && hex(hs.backgroundColor), top: hs && hex(hs.borderTopColor), bottom: hs && hex(hs.borderBottomColor),
        iconColor: is && hex(is.color), iconBg: is && hex(is.backgroundColor), type: t ? hex(getComputedStyle(t).color) : null, rect: n.getBoundingClientRect().toJSON() };
    };
    const nodes = { cls: read('PickConcrete'), abs: read('PickAbstract'), enm: read('PickColor') };
    const rs = Object.values(nodes).filter(Boolean).map((n) => n.rect);
    const rect = rs.length ? (() => { const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - y }; })() : null;
    return { ramps, nodes, rect };
  };
  const styleEl = () => { const els = document.querySelectorAll('style#jjodel-custom-palettes'); return { count: els.length, text: els[0] ? els[0].textContent : null }; };
  const records = () => { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith('jjodel.editorGroups.')) continue; const rec = JSON.parse(localStorage.getItem(k)); const walk = (n) => { if (!n) return; if (Array.isArray(n.tabs)) n.tabs.forEach((t) => o.push({ id: t.id, viewpointId: t.viewpointId ?? null, colorScheme: t.colorScheme, nodeStyle: t.nodeStyle, colorSet: t.colorSet })); (n.children || []).forEach(walk); }; walk(rec.layout && rec.layout.dockbox); } return o; };
  const sub = (id) => { const li = document.getElementById(id); if (!li) return null; const ul = li.querySelector(':scope > .content > ul'); if (!ul) return { parentDisabled: !!li.querySelector(':scope > label.disabled'), entries: [] }; return { parentDisabled: !!li.querySelector(':scope > label.disabled'), entries: [...ul.children].filter((x) => x.tagName === 'LI' && !x.classList.contains('divisor') && !x.classList.contains('section-label')).map((x) => ({ id: x.id, text: x.querySelector(':scope > label')?.textContent.trim() ?? '', title: x.getAttribute('title'), disabled: !!x.querySelector(':scope > label.disabled') })) }; };
  const viewMenuRect = () => { const top = [...document.querySelectorAll('.nav-hamburger')].find((h) => h.querySelector(':scope > .menu-title')?.textContent.trim() === 'View'); if (!top) return null; const els = [...top.querySelectorAll('ul.context-menu')].filter(vis); if (!els.length) return null; const rs = els.map((e) => e.getBoundingClientRect()); const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - y }; };
  const editor = () => { const m = document.querySelector('.toolbar-palette-manager'); if (!m) return null; const dd = m.querySelector('.scheme-selector__dropdown'); const rs = [m.querySelector('.scheme-selector__trigger'), dd, m.querySelector('.scheme-selector__submenu')].filter(Boolean).map((e) => e.getBoundingClientRect()); const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { trigger: m.querySelector('.scheme-selector__trigger span')?.textContent.trim() ?? null, options: [...m.querySelectorAll('.scheme-selector__option')].map((o) => ({ set: o.getAttribute('data-color-set'), name: o.querySelector('.scheme-selector__option-name')?.textContent.trim(), active: o.classList.contains('active') })), names: [...m.querySelectorAll('.scheme-selector__option-name, .scheme-selector__group-label, .scheme-selector__sub-option-name')].map((e) => e.textContent.trim()), activeCustom: [...m.querySelectorAll('.scheme-selector__custom-row.active .scheme-selector__sub-option-name')].map((e) => e.textContent.trim()), rect: { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - y } }; };
  window.__ac = { vis, panels, group, look, styleEl, records, sub, viewMenuRect, editor };
  return true;
})()`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VIEWPORT });
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await seed(ctx, true);
// A patch left in localStorage rewrites the editor-groups record before the app reads it, after any flush the unloading
// page made: { tabs: { [tabId]: { [field]: value | null } } }; null deletes the field.
await ctx.addInitScript(() => {
    const raw = localStorage.getItem('__asCustomPatch');
    if (!raw) return;
    localStorage.removeItem('__asCustomPatch');
    const patch = JSON.parse(raw) as { tabs?: Record<string, Record<string, string | null>> };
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

const G = (i: number) => page.evaluate(`window.__ac.group(${i})`) as Promise<any>;
const L = (i: number) => page.evaluate(`window.__ac.look(${i})`) as Promise<any>;
const styleEl = () => page.evaluate(`window.__ac.styleEl()`) as Promise<{ count: number; text: string | null }>;
const dm = (body: string) => page.evaluate(String.raw`(async () => { const dm = (await import('/src/components/abstract/DockManager.tsx')).default; ${body} })()`);
async function panel(i: number) {
    await page.evaluate(`window.__ac.panels().forEach((p, k) => p.setAttribute('data-ac-group', String(k)))`);
    return page.locator(`.dock-panel[data-ac-group="${i}"]`);
}
async function activate(i: number) {
    await (await panel(i)).locator('.dock-tab-active').first().click();
    await wait(page, 600);
}
const away = async () => { await page.mouse.move(VIEWPORT.width / 2, VIEWPORT.height - 6); await wait(page, 300); };
const viewTop = () => page.locator('.nav-hamburger', { has: page.locator(':scope > .menu-title', { hasText: /^\s*View\s*$/ }) }).first();
const crop = async (name: string, r: { x: number; y: number; w: number; h: number } | null, pad = 8) => {
    if (!r) return;
    const file = `${OUT}/${name}.png`;
    await page.screenshot({ path: file, clip: { x: Math.max(0, Math.round(r.x) - pad), y: Math.max(0, Math.round(r.y) - pad), width: Math.round(r.w) + 2 * pad, height: Math.round(r.h) + 2 * pad } });
    console.log(`CROP  ${file}`);
    result.meas['crop:' + name] = file;
};

/** View › <path...> by mouse: hover View and each submenu of the path, then click the last id, or crop and leave. */
async function viewMenu(path: string[], opts: { click?: boolean; crop?: string } = {}) {
    await viewTop().hover();
    await wait(page, 400);
    for (const id of path.slice(0, -1)) { await page.locator('#navbar_' + id).first().hover(); await wait(page, 400); }
    const last = page.locator('#navbar_' + path[path.length - 1]).first();
    await last.hover();
    await wait(page, 400);
    if (opts.crop) await crop(opts.crop, await page.evaluate(`window.__ac.viewMenuRect()`) as any);
    const visible = await last.isVisible().catch(() => false);
    if (opts.click && visible) { await last.click(); await wait(page, 1200); }
    await away();
    return visible;
}
const sub = (id: string) => page.evaluate(`window.__ac.sub(${JSON.stringify('navbar_' + id)})`) as Promise<any>;

/** Group i: View › Colors › Manage palettes…, by mouse; returns what the palette editor shows. */
async function openEditor(i: number) {
    await activate(i);
    await viewMenu(['view_colors', 'view_color_manage'], { click: true });
    await poll(page, `!!document.querySelector('.toolbar-palette-manager .scheme-selector__dropdown')`, 5000);
    await page.evaluate(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
    await wait(page, 300);
    return page.evaluate(`window.__ac.editor()`) as Promise<any>;
}
const closeEditor = async () => { await page.keyboard.press('Escape'); await wait(page, 400); await away(); };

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
    const ids = await poll(page, String.raw`(() => { try { const all = Object.values(window.windoww.store.getState().idlookup).filter((d) => d && typeof d === 'object'); const a = all.find((d) => d.className === 'DModel' && d.isMetamodel && d.name === ${JSON.stringify(MM)}); return a && document.querySelector('.dock-layout') ? { mm: a.id } : null; } catch { return null; } })()`, 120000) as { mm: string } | null;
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

    // 1. A palette created in A's palette editor, by mouse.
    const ed0 = await openEditor(0);
    check('the palette editor opens on A', !!ed0, ed0);
    await page.locator('.toolbar-palette-manager .scheme-selector__new-btn').first().click();
    await wait(page, 300);
    await page.locator('.toolbar-palette-manager .scheme-selector__editor-name').first().fill(PALETTE_NAME);
    await page.locator('.toolbar-palette-manager .scheme-selector__editor-seed').first().fill(PALETTE_SEED);
    await wait(page, 200);
    await page.locator('.toolbar-palette-manager .scheme-selector__editor-btn--primary').first().click();
    await wait(page, 1500);
    await away();
    const stored = JSON.parse(await page.evaluate(`localStorage.getItem('jjodel.customPalettes') || '[]'`) as string);
    note('storedPalettes', stored);
    const pal = stored.find((p: any) => p && p.name === PALETTE_NAME);
    const PID: string = pal?.id ?? 'custom-missing';
    check('localStorage jjodel.customPalettes holds one record {id, name, seed} with the seed', stored.length === 1 && !!pal && /^custom-/.test(PID) && String(pal.seed).toLowerCase() === PALETTE_SEED, stored);
    const a1 = await G(0), b1 = await G(1);
    note('afterCreate', { a: a1?.root, b: b1?.root });
    check('A picks the new palette: nodestyle-bar colorset-<id>, no scheme class', a1?.style === 'bar' && a1?.set === PID && !a1?.scheme, a1?.root);
    check('B is untouched: nodestyle-bar colorset-blue', b1?.style === 'bar' && b1?.set === 'blue' && !b1?.scheme, b1?.root);
    const st1 = await styleEl();
    note('styleElement', st1);
    check('one style element holds .editor-v2.colorset-<id> and no scheme-custom- block', st1.count === 1
        && (st1.text || '').includes(`.editor-v2.colorset-${PID} {`) && !(st1.text || '').includes('scheme-custom-'), st1);

    // 2. B lists the palette without a reload.
    await activate(1);
    const colorsB = await sub('view_colors');
    note('viewColorsOnB', colorsB);
    const textsB = (colorsB?.entries || []).map((e: any) => e.text);
    check('B: View › Colors lists the new palette unchecked and Blue checked', textsB.some((t: string) => t === PALETTE_NAME)
        && textsB.some((t: string) => /^Blue\s+✓/.test(t)), textsB);
    const edB = await openEditor(1);
    note('paletteEditorOnB', edB);
    check('B: the palette editor lists the new palette, not active', !!edB && edB.names.includes(PALETTE_NAME) && edB.activeCustom.length === 0 && edB.trigger === 'Theme: Blue', edB);
    await closeEditor();

    // 3. The three styles on A with the custom set.
    const expected = await page.evaluate(String.raw`(async () => { const m = await import('/src/components/editor-v2/utils/derivePalette.ts'); return m.deriveColorSetRamps(${JSON.stringify(PALETTE_SEED)}); })()`) as any;
    const exp = (r: string, s: number) => String(expected?.[r]?.[s] ?? '').toLowerCase();
    note('expectedRamps', expected);
    let rampsChecked = false;
    for (const s of ['bar', 'ink', 'solid'] as const) {
        await activate(0);
        const ok = await viewMenu(['view_style', `view_style_${s}`], { click: true });
        await wait(page, 600);
        const g = await G(0);
        check(`custom set, View › Style › ${s}: root has nodestyle-${s} colorset-${PID}`, ok && g?.style === s && g?.set === PID && !g?.scheme, g?.root);
        const lk = await L(0);
        note(`look:${s}`, { ramps: rampsChecked ? undefined : lk?.ramps, nodes: lk?.nodes });
        if (!rampsChecked) {
            const diff: string[] = [];
            for (const r of ['primary', 'accent', 'neutral']) for (const st of STEPS) if (lk?.ramps?.[r]?.[st] !== exp(r, st)) diff.push(`${r}-${st}: ${lk?.ramps?.[r]?.[st]} vs ${exp(r, st)}`);
            check('the ramps on the root equal deriveColorSetRamps(seed)', diff.length === 0, diff);
            rampsChecked = true;
        }
        const n = lk?.nodes || {};
        const cls = n.cls, enm = n.enm;
        check(`${s}: the attribute type reads primary-700`, !!cls && cls.type === exp('primary', 700), { type: cls?.type, want: exp('primary', 700) });
        const cr = cls && isHex(cls.type) && isHex(cls.body) ? contrast(cls.type, cls.body) : 0;
        note(`contrast:${s}`, { type: cls?.type, body: cls?.body, ratio: Number(cr.toFixed(2)) });
        check(`${s}: the attribute type reaches 4.5:1 against the node body`, cr >= 4.5, { type: cls?.type, body: cls?.body, ratio: cr });
        if (s === 'bar') {
            check('bar: class header top border primary-600, background primary-100', cls?.top === exp('primary', 600) && cls?.headerBg === exp('primary', 100), cls);
            check('bar: enumeration header top border accent-600, background accent-100, icon accent-700',
                enm?.top === exp('accent', 600) && enm?.headerBg === exp('accent', 100) && enm?.iconColor === exp('accent', 700), enm);
            const d = isHex(cls?.top) && isHex(enm?.top) ? hueDist(cls.top, enm.top) : 0;
            note('hueDistance:bar', d);
            check('bar: enumeration hue differs from class hue by more than 120 degrees', d > 120, { cls: cls?.top, enm: enm?.top, d });
        } else if (s === 'ink') {
            check('ink: class and enumeration headers transparent, class bottom border neutral-200',
                cls?.headerBg === 'transparent' && enm?.headerBg === 'transparent' && cls?.bottom === exp('neutral', 200), { cls, enm });
            check('ink: enumeration icon neutral-700 on neutral-200', enm?.iconColor === exp('neutral', 700) && enm?.iconBg === exp('neutral', 200), enm);
        } else {
            check('solid: class header background primary-700, enumeration header accent-700',
                cls?.headerBg === exp('primary', 700) && enm?.headerBg === exp('accent', 700), { cls, enm });
            const d = isHex(cls?.headerBg) && isHex(enm?.headerBg) ? hueDist(cls.headerBg, enm.headerBg) : 0;
            note('hueDistance:solid', d);
            check('solid: enumeration hue differs from class hue by more than 120 degrees', d > 120, { cls: cls?.headerBg, enm: enm?.headerBg, d });
        }
        const styleList = await sub('view_style');
        check(`${s}: View › Style entries enabled, one checked`, styleList?.entries.length === 3 && styleList.entries.every((e: any) => !e.disabled)
            && styleList.entries.filter((e: any) => /✓/.test(e.text)).length === 1, styleList);
        // The View menu stays painted while focus sits in it: drop the focus so only the nodes are in the crop.
        await page.evaluate(`document.activeElement && document.activeElement.blur && document.activeElement.blur()`);
        await away();
        check(`${s}: the View menu is closed when the nodes are cropped`, (await page.evaluate(`window.__ac.viewMenuRect()`)) === null, null);
        await crop(`custom-${s}`, lk?.rect, 16);
    }

    // 4. A: View › Colors checks the palette; the palette editor shows it active.
    await activate(0);
    const colorsA = await sub('view_colors');
    note('viewColorsOnA', colorsA);
    const textsA = (colorsA?.entries || []).map((e: any) => e.text);
    check('A: View › Colors checks the palette and no set', textsA.some((t: string) => new RegExp('^' + PALETTE_NAME + '\\s+✓').test(t))
        && !textsA.some((t: string) => /^(Blue|Slate|High contrast)\s+✓/.test(t)), textsA);
    const colorKey = ('view_color:' + PID).replace(/[^A-Za-z0-9_-]/g, '_'); // Navbar: 'view_' + key, key 'color:<id>'
    await viewMenu(['view_colors', colorKey], { crop: 'view-colors-custom' });
    const edA = await openEditor(0);
    note('paletteEditorOnA', edA);
    check('A: the palette editor reads «Theme: Probe teal» and its row is active', edA?.trigger === `Theme: ${PALETTE_NAME}` && edA?.activeCustom?.[0] === PALETTE_NAME, edA);
    if (edA?.rect) await crop('palette-editor-custom', edA.rect);
    await closeEditor();

    // 5. B on ink plus slate; a reload keeps both pairs.
    await activate(1);
    await viewMenu(['view_style', 'view_style_ink'], { click: true });
    await activate(1);
    await viewMenu(['view_colors', 'view_colorset_slate'], { click: true });
    await wait(page, 1500);
    const recs = (await page.evaluate(`window.__ac.records()`) as any[]).filter((t) => typeof t.id === 'string' && t.id.startsWith(ids.mm));
    note('recordTwoPairs', recs);
    const recA = recs.find((t) => t.colorSet === PID), recB = recs.find((t) => t.colorSet === 'slate');
    check('the record holds A solid plus the palette and B ink plus slate, both on scheme default', !!recA && !!recB
        && recA.nodeStyle === 'solid' && recA.colorScheme === 'default' && recB.nodeStyle === 'ink' && recB.colorScheme === 'default', recs);
    await reload();
    const a5 = await G(0), b5 = await G(1);
    note('afterReload', { a: a5?.root, b: b5?.root });
    check('after a reload A keeps solid plus the palette and B ink plus slate', a5?.style === 'solid' && a5?.set === PID && b5?.style === 'ink' && b5?.set === 'slate', { a: a5?.root, b: b5?.root });
    const lk5 = await L(0);
    check('after a reload A\'s class header reads primary-700 of the derived ramp', lk5?.nodes?.cls?.headerBg === exp('primary', 700), lk5?.nodes?.cls);

    // 6. A stored scheme custom-<uuid> on B opens as default plus that set.
    const tabB = recB?.id;
    await page.evaluate(`localStorage.setItem('__asCustomPatch', ${JSON.stringify(JSON.stringify({ tabs: { [tabB]: { colorScheme: PID, colorSet: 'slate' } } }))})`);
    await reload();
    await wait(page, 1500);
    const b6 = await G(1);
    const recB6 = (await page.evaluate(`window.__ac.records()`) as any[]).find((t) => t.id === tabB);
    note('storedCustomScheme', { root: b6?.root, rec: recB6 });
    check('stored colorScheme custom-<uuid> opens B as nodestyle-ink colorset-<id>, no scheme class', b6?.style === 'ink' && b6?.set === PID && !b6?.scheme, b6?.root);
    check('the record of B is rewritten to default plus the palette set', recB6?.colorScheme === 'default' && recB6?.colorSet === PID && recB6?.nodeStyle === 'ink', recB6);

    // 7. Closing group B leaves the style element for A.
    const pB = await panel(1);
    await pB.locator('.dock-tab-active').first().hover();
    await wait(page, 300);
    await pB.locator('.dock-tab-active .dock-tab-close-btn').first().click();
    await wait(page, 2500);
    const groupsLeft = await page.evaluate(`window.__ac.panels().length`);
    const st7 = await styleEl();
    const lk7 = await L(0);
    note('afterCloseB', { groupsLeft, count: st7.count, a: (await G(0))?.root });
    check('closing B leaves one group', groupsLeft === 1, groupsLeft);
    check('the style element survives the unmount of B and still holds the set', st7.count === 1 && (st7.text || '').includes(`.editor-v2.colorset-${PID} {`), st7);
    check('A still paints the class header from the derived ramp', lk7?.nodes?.cls?.headerBg === exp('primary', 700), lk7?.nodes?.cls);

    // 8. Delete the palette from a new group B: A falls back to blue at once.
    const split2 = await dm(`return dm.splitRight(${JSON.stringify(ids.mm)}, null);`);
    await wait(page, 5000);
    await page.evaluate(H);
    check('split right made a new group B', split2 === true && (await page.evaluate(`window.__ac.panels().length`)) === 2, split2);
    await openEditor(1);
    const row = page.locator('.toolbar-palette-manager .scheme-selector__custom-row', { hasText: PALETTE_NAME }).first();
    await row.hover();
    await wait(page, 300);
    await row.locator('[title="Delete"]').first().click();
    await wait(page, 300);
    // In the confirm state the row reads «Delete?» instead of the name: the one palette's row is the only one asking.
    await page.locator('.toolbar-palette-manager .scheme-selector__custom-row [title="Confirm delete"]').first().click();
    await wait(page, 1200);
    await closeEditor();
    const a8 = await G(0);
    const key8 = await page.evaluate(`localStorage.getItem('jjodel.customPalettes')`);
    note('afterDelete', { a: a8?.root, key: key8 });
    check('deleting the palette sends A back to colorset-blue at once, no scheme class', a8?.set === 'blue' && a8?.style === 'solid' && !a8?.scheme, a8?.root);
    check('the store key is empty after the delete', key8 === '[]', key8);
    await activate(0);
    const colors8 = await sub('view_colors');
    const texts8 = (colors8?.entries || []).map((e: any) => e.text);
    check('A: View › Colors no longer lists the palette and checks Blue', !texts8.some((t: string) => t.startsWith(PALETTE_NAME)) && texts8.some((t: string) => /^Blue\s+✓/.test(t)), texts8);
    const st8 = await styleEl();
    check('the style element stays, without the deleted set', st8.count === 1 && !(st8.text || '').includes(PID), st8);
} catch (e) {
    check('probe ran to the end', false, String(e));
}
check('no page errors', result.errors.length === 0, result.errors);
check('no console errors in the whole run', result.consoleErrors.length === 0, result.consoleErrors);
result.passes = passes;
result.failures = failures;
writeFileSync(`${OUT}/as-custom-probe.json`, JSON.stringify(result, null, 2));
console.log(`RESULT  ${passes}/${passes + failures}  ${OUT}/as-custom-probe.json`);
await browser.close();
process.exit(failures ? 1 : 0);
