/**
 * as-style probe (P-2026-11-30-1205): node styles and color sets of the abstract syntax.
 *
 * DemoESM imported (fixtures/scene_3_DemoESM.jjodel), Advanced mode, 1600x1000. A JjScript seed adds a concrete class
 * with two attributes (AsConcrete), a concrete class without members (AsEmpty), an abstract class with one attribute
 * (AsAbstract) and an enumeration with two literals (AsColor). The metamodel opens in a tab; a model tab on a new
 * viewpoint (ProbeVP) gives the IR rendering. Every pair is selected through the two global keys and a reload.
 *
 * Two modes:
 *   AS_STYLE_BASELINE=1  records, before the SCSS of the lane, the header fill of AsConcrete under `scheme-monochrome`,
 *                        the computed fill and border of one IR node and the four root variables the IR nodes read;
 *                        writes baseline.json and stops.
 *   default              asserts: the default pair resolves to the values of the prompt; for each of the nine pairs the
 *                        name on header contrast is at least 4.5:1 and concrete, abstract and enumeration differ by shape
 *                        or by at least 12 points of L* on bar or header; the attribute type is primary-700 of the
 *                        set with contrast at least 4.5:1, and the three ink pairs differ in it; ink+slate paints no
 *                        hue; the ink enumeration icon is the same neutral in the three sets; Monochrome and IR
 *                        unchanged against the baseline; a member-less class has no body strip; an unknown stored
 *                        style or set renders the default; 0 page errors, 0 console errors. Writes
 *                        as-style-probe.json, default.png, pairs.png.
 *
 * Edge ink (P-2026-11-30-1338): the seed adds two classes that specialize AsAbstract (AsLeafA, AsLeafB) and one
 * reference AsLeafA.peer to AsEmpty. The baseline also records the computed resting paint of the generalization lines,
 * trunks, junction dots and triangles and of the reference lines and markers, under the default pair and under
 * `scheme-monochrome`, and saves edges-before.png. The assert mode checks, under each pair, that the generalization
 * line, trunk, junction and triangle outline compute to neutral-500 rgb(100, 116, 139) with at least 3:1 on the canvas,
 * that references and the triangle fill equal the baseline, that Monochrome equals its baseline, and that a selected
 * generalization computes to --edge-selected; it saves edges-default.png.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe ~/jjodel-w-asedge scripts/probe/as-style-probe.ts --port 3160 --id P-2026-11-30-1338
 * Env:  AS_STYLE_OUT   folder of the JSON results and the images (default ~/.jjodel-lanes/P-2026-11-30-1338/shots)
 */
import { chromium, type Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3160/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const OUT = process.env.AS_STYLE_OUT || `${homedir()}/.jjodel-lanes/P-2026-11-30-1338/shots`;
const BASELINE = process.env.AS_STYLE_BASELINE === '1';
const BASELINE_FILE = `${OUT}/baseline.json`;
const FIXTURE = new globalThis.URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url).pathname;
const MM = 'DemoESM', M1 = 'demoESM';
const VIEWPORT = { width: 1600, height: 1000 };
const SEED = [
    'create class AsConcrete',
    'create attribute width in AsConcrete type Integer',
    'create attribute label in AsConcrete type String',
    'create class AsEmpty',
    'create abstract class AsAbstract',
    'create attribute title in AsAbstract type String',
    'create enum AsColor',
    'create literal RED in AsColor',
    'create literal GREEN in AsColor value 1',
    'create class AsLeafA extends AsAbstract',
    'create class AsLeafB extends AsAbstract',
    'create reference peer in AsLeafA type AsEmpty',
];
const GEN_INK = 'rgb(100, 116, 139)'; // --as-neutral-500, #64748b
const PROBE_NODES = ['AsConcrete', 'AsEmpty', 'AsAbstract', 'AsColor'];
const STYLES = ['bar', 'ink', 'solid'] as const;
const PRIMARY_700: Record<string, string> = { blue: '#2f5887', slate: '#334155', 'high-contrast': '#0f172a' };
const SETS = ['blue', 'slate', 'high-contrast'] as const;
mkdirSync(OUT, { recursive: true });

let failures = 0;
let passes = 0;
const result: any = { url: URL, mode: BASELINE ? 'baseline' : 'assert', checks: [] as any[], meas: {} as Record<string, unknown>, errors: [] as string[], consoleErrors: [] as string[] };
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

// In-page helpers: window.__st.
const H = String.raw`(() => {
  const vis = (el) => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : true); };
  const editors = () => [...document.querySelectorAll('.editor-v2')].filter(vis);
  const nameOf = (n) => n.querySelector('.mm-node__name')?.textContent?.trim() ?? null;
  // The metamodel canvas: the visible editor that shows AsConcrete.
  const mmEditor = () => editors().find((ed) => [...ed.querySelectorAll('.mm-node.mm-class')].some((n) => nameOf(n) === 'AsConcrete')) || null;
  const rgba = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(',').map((x) => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const lstar = (c) => { const y = lum(c); return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const effBg = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c && c.a > 0.99) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const hex = (c) => c ? '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('') : null;
  const node = (name) => {
    const ed = mmEditor(); if (!ed) return null;
    const n = [...ed.querySelectorAll('.mm-node')].find((x) => nameOf(x) === name); if (!n) return null;
    const cs = getComputedStyle(n);
    const h = n.querySelector('.mm-node__header'); const hs = h ? getComputedStyle(h) : null;
    const nm = n.querySelector('.mm-node__name'); const ns = nm ? getComputedStyle(nm) : null;
    const icon = h ? h.querySelector('i.bi') : null; const is = icon ? getComputedStyle(icon) : null;
    const empty = n.querySelector('.mm-node__empty');
    const nr = n.getBoundingClientRect(); const hr = h ? h.getBoundingClientRect() : null;
    const hbg = hs ? rgba(hs.backgroundColor) : null;
    const bar = hs && parseFloat(hs.borderTopWidth) > 0 && hs.borderTopStyle !== 'none' ? { width: parseFloat(hs.borderTopWidth), color: hex(rgba(hs.borderTopColor)), L: lstar(rgba(hs.borderTopColor)) } : null;
    const headerEff = h ? effBg(h) : null;
    const nameColor = ns ? rgba(ns.color) : null;
    const iconBg = is ? rgba(is.backgroundColor) : null;
    return {
      name, classes: n.className,
      border: { width: cs.borderTopWidth, style: cs.borderTopStyle, color: hex(rgba(cs.borderTopColor)), bottomStyle: cs.borderBottomStyle },
      outline: { width: cs.outlineWidth, style: cs.outlineStyle, color: hex(rgba(cs.outlineColor)) },
      radius: cs.borderTopLeftRadius, shadow: cs.boxShadow, bodyBg: hex(rgba(cs.backgroundColor)),
      header: hs ? { bg: hs.backgroundColor, bgHex: hbg && hbg.a > 0.99 ? hex(hbg) : null, effHex: hex(headerEff), effL: headerEff ? lstar(headerEff) : null, borderBottom: hs.borderBottomWidth + ' ' + hs.borderBottomStyle + ' ' + hex(rgba(hs.borderBottomColor)) } : null,
      bar,
      nameStyle: ns ? { color: hex(nameColor), weight: ns.fontWeight, italic: ns.fontStyle === 'italic' } : null,
      contrast: nameColor && headerEff ? contrast(nameColor, headerEff) : null,
      icon: icon ? { color: hex(rgba(is.color)), opacity: is.opacity, box: !!(iconBg && iconBg.a > 0), boxBg: iconBg && iconBg.a > 0 ? hex(iconBg) : null } : null,
      type: (() => { const t = [...n.querySelectorAll('.mm-field__type')].find(vis); if (!t) return null; const c = rgba(getComputedStyle(t).color); return { color: hex(c), contrast: contrast(c, effBg(t)) }; })(),
      hasBody: !!n.querySelector('.mm-node__body'),
      emptyStrip: empty ? Math.round(empty.getBoundingClientRect().height) : 0,
      nodeH: Math.round(nr.height), headerH: hr ? Math.round(hr.height) : null,
      // Below the header, inside the node's border box: what a body strip would occupy.
      belowHeader: hr ? Math.round(nr.bottom - hr.bottom - parseFloat(cs.borderBottomWidth)) : null,
      rect: { x: nr.x, y: nr.y, w: nr.width, h: nr.height },
    };
  };
  const rootVars = (ed) => { const s = getComputedStyle(ed); const o = {}; for (const v of ['--node-bg', '--border-default', '--canvas-bg', '--node-shadow']) o[v] = s.getPropertyValue(v).trim(); return o; };
  // The IR canvas: the visible editor whose panel chip names ProbeVP.
  const vpEditor = () => { for (const ed of editors()) { const p = ed.closest('.dock-panel'); const chip = p && [...p.querySelectorAll('.syntax-chip')].find(vis); if (chip && /ProbeVP/.test(chip.getAttribute('aria-label') || chip.textContent || '')) return ed; } return null; };
  const ir = () => {
    const ed = vpEditor(); if (!ed) return null;
    const o = [...ed.querySelectorAll('.mm-object')].find(vis); const c = [...ed.querySelectorAll('.ir-node-content')].find(vis);
    const pick = (el) => { if (!el) return null; const s = getComputedStyle(el); return { cls: el.className.toString().slice(0, 160), bg: s.backgroundColor, border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor, radius: s.borderTopLeftRadius, shadow: s.boxShadow }; };
    return { root: ed.className, vars: rootVars(ed), object: pick(o), content: pick(c), nObjects: ed.querySelectorAll('.mm-object').length, nContent: ed.querySelectorAll('.ir-node-content').length };
  };
  const mm = () => { const ed = mmEditor(); if (!ed) return null; return { root: ed.className, vars: rootVars(ed), nodes: Object.fromEntries(${JSON.stringify(PROBE_NODES)}.map((n) => [n, node(n)])) }; };
  const box = () => { const ed = mmEditor(); if (!ed) return null; const r = ed.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const probeBox = () => { const rs = ${JSON.stringify(PROBE_NODES)}.map((n) => node(n)).filter(Boolean).map((n) => n.rect); if (!rs.length) return null; const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y }; };
  const allBox = () => { const ed = mmEditor(); if (!ed) return null; const rs = [...ed.querySelectorAll('.mm-node')].filter(vis).map((n) => n.getBoundingClientRect()); if (!rs.length) return null; const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - y }; };
  const tabs = () => [...document.querySelectorAll('.dock-tab')].map((t) => t.textContent.trim());
  // LCh chroma of an sRGB colour (D65).
  const chroma = (c) => { const X = (0.4124 * lin(c.r) + 0.3576 * lin(c.g) + 0.1805 * lin(c.b)) / 0.95047, Y = 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b), Z = (0.0193 * lin(c.r) + 0.1192 * lin(c.g) + 0.9505 * lin(c.b)) / 1.08883; const f = (t) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116; const a = 500 * (f(X) - f(Y)), b = 200 * (f(Y) - f(Z)); return Math.hypot(a, b); };
  // The hue budget: the most chromatic step of the shared slate scale (neutral), plus 0.5.
  const SLATE = ['#f8fafc', '#f1f5f9', '#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b', '#475569', '#334155', '#1e293b', '#0f172a'];
  const slateMax = Math.max(...SLATE.map((h) => chroma({ r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16) })));
  const hues = () => {
    const ed = mmEditor(); if (!ed) return null;
    const out = [];
    const shown = (el) => el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true, opacityProperty: true }) : vis(el);
    for (const nd of ed.querySelectorAll('.mm-node.mm-class:not(.viewpoint-wrapper), .mm-node.mm-enum')) {
      for (const el of [nd, ...nd.querySelectorAll('*')]) {
        if (!shown(el)) continue;
        const s = getComputedStyle(el);
        const paints = [['color', s.color, !!el.textContent.trim() && el.children.length === 0 || el.tagName === 'I']];
        paints.push(['background', s.backgroundColor, true]);
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) paints.push(['border' + side, s['border' + side + 'Color'], parseFloat(s['border' + side + 'Width']) > 0 && s['border' + side + 'Style'] !== 'none']);
        for (const [prop, val, painted] of paints) {
          if (!painted) continue; const c = rgba(val); if (!c || c.a === 0) continue;
          const C = chroma(c);
          if (C > slateMax + 0.5) out.push({ node: nameOf(nd), el: (el.className && el.className.toString().slice(0, 40)) || el.tagName, prop, color: hex(c), alpha: c.a, chroma: +C.toFixed(1) });
        }
      }
    }
    return { slateMax: +slateMax.toFixed(1), offenders: out };
  };
  // Edge ink on the metamodel canvas (P-2026-11-30-1338): resting paint only, a selected element is skipped.
  const varColor = (ed, v) => { const t = document.createElement('div'); t.style.color = 'var(' + v + ')'; ed.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; };
  const resting = (ed, sel) => [...ed.querySelectorAll(sel)].filter((e) => !e.classList.contains('selected'));
  const uniq = (els, prop) => [...new Set([...els].map((e) => getComputedStyle(e)[prop]))].sort();
  const edgeInk = () => {
    const ed = mmEditor(); if (!ed) return null;
    const lines = resting(ed, 'path.inheritance-edge');
    const trunks = lines.filter((p) => p.hasAttribute('marker-end'));
    const junctions = resting(ed, 'circle.inheritance-junction');
    const tri = resting(ed, 'marker[id^="inheritance-triangle"] path.inheritance-marker');
    const refs = resting(ed, 'path.reference-edge');
    const rm = (k) => [...ed.querySelectorAll('marker:not([id^="ir-"]) path.reference-marker.' + k)];
    const refMarkers = Object.fromEntries(['filled', 'hollow', 'arrow'].map((k) => [k, { n: rm(k).length, stroke: uniq(rm(k), 'stroke'), fill: uniq(rm(k), 'fill') }]));
    const ink = lines[0] ? rgba(getComputedStyle(lines[0]).stroke) : null;
    const canvasVar = rgba(varColor(ed, '--canvas-bg'));
    const canvasEff = lines[0] && lines[0].ownerSVGElement ? effBg(lines[0].ownerSVGElement) : null;
    return {
      n: { lines: lines.length, trunks: trunks.length, junctions: junctions.length, triangles: tri.length, refs: refs.length },
      genLine: uniq(lines, 'stroke'), genTrunk: uniq(trunks, 'stroke'), genJunction: uniq(junctions, 'fill'),
      genTriangleStroke: uniq(tri, 'stroke'), genTriangleFill: uniq(tri, 'fill'),
      refLine: uniq(refs, 'stroke'), refMarkers,
      canvasBg: { var: hex(canvasVar), eff: hex(canvasEff) },
      genContrast: ink && canvasVar && canvasEff ? Math.min(contrast(ink, canvasVar), contrast(ink, canvasEff)) : null,
    };
  };
  // Screen point at the middle of the longest generalization line: a click there selects that edge.
  const genPoint = () => {
    const ed = mmEditor(); if (!ed) return null;
    const ps = [...ed.querySelectorAll('path.inheritance-edge')].sort((a, b) => b.getTotalLength() - a.getTotalLength());
    const p = ps[0]; if (!p) return null;
    const q = p.getPointAtLength(p.getTotalLength() / 2); const m = p.getScreenCTM();
    return { x: m.a * q.x + m.c * q.y + m.e, y: m.b * q.x + m.d * q.y + m.f };
  };
  const selectedInk = () => {
    const ed = mmEditor(); if (!ed) return null;
    return { edgeSelected: varColor(ed, '--edge-selected'), lines: uniq(ed.querySelectorAll('path.inheritance-edge.selected'), 'stroke'), n: ed.querySelectorAll('path.inheritance-edge.selected').length };
  };
  window.__st = { vis, mm, ir, box, probeBox, allBox, tabs, mmEditor, vpEditor, hues, edgeInk, genPoint, selectedInk };
  return true;
})()`;

const browser = await chromium.launch();
// Device scale 3: the canvas fits the metamodel at about 30%, so the crops are read at three times the CSS pixels.
const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 3 });
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await seed(ctx, true);
// A patch left in localStorage rewrites the colorScheme of every tab in the editor-groups record before the app reads it.
await ctx.addInitScript(() => {
    const raw = localStorage.getItem('__asStylePatch');
    if (!raw) return;
    localStorage.removeItem('__asStylePatch');
    const scheme = JSON.parse(raw) as string;
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('jjodel.editorGroups.')) continue;
        const rec = JSON.parse(localStorage.getItem(k) as string);
        const walk = (n: any) => {
            if (!n) return;
            if (Array.isArray(n.tabs)) n.tabs.forEach((t: any) => { if (t) t.colorScheme = scheme; });
            (n.children || []).forEach(walk);
        };
        walk(rec.layout && rec.layout.dockbox);
        localStorage.setItem(k, JSON.stringify(rec));
    }
});
const page = await ctx.newPage();
page.on('pageerror', (e: Error) => result.errors.push('pageerror: ' + e.message.slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error') result.consoleErrors.push(m.text().slice(0, 300)); });

const dm = (body: string) => page.evaluate(String.raw`(async () => { const dm = (await import('/src/components/abstract/DockManager.tsx')).default; ${body} })()`);
const MMR = () => page.evaluate(`window.__st.mm()`) as Promise<any>;
const IRR = () => page.evaluate(`window.__st.ir()`) as Promise<any>;
const EDG = () => page.evaluate(`window.__st.edgeInk()`) as Promise<any>;

/** Reload with the given global keys (null removes a key) and an optional colorScheme patch on every tab. */
async function reloadWith(keys: Record<string, string | null>, scheme?: string) {
    await page.evaluate(`(() => { const k = ${JSON.stringify(keys)}; for (const n in k) { if (k[n] === null) localStorage.removeItem(n); else localStorage.setItem(n, k[n]); } ${scheme ? `localStorage.setItem('__asStylePatch', ${JSON.stringify(JSON.stringify(scheme))});` : ''} })()`);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && document.querySelector('.editor-v2'))`, 180000);
    await wait(page, 6000);
    await page.evaluate(H);
    await poll(page, `!!window.__st.mm()`, 20000);
}

async function shot(path: string, clip: { x: number; y: number; w: number; h: number }) {
    const x = Math.max(0, Math.round(clip.x)), y = Math.max(0, Math.round(clip.y));
    await page.screenshot({ path, clip: { x, y, width: Math.min(VIEWPORT.width - x, Math.round(clip.w)), height: Math.min(VIEWPORT.height - y, Math.round(clip.h)) } });
    console.log(`SHOT  ${path}`);
}

const near = (a: string | null | undefined, b: string) => (a || '').toLowerCase() === b.toLowerCase();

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

    // The metamodel in group A, a second group on it, then the model tab on a new viewpoint in the active group.
    await dm(`await dm.open2(window.LPointerTargetable.fromPointer(${JSON.stringify(ids.mm)}));`);
    await wait(page, 4000);
    const split = await dm(`return dm.splitRight(${JSON.stringify(ids.mm)}, null);`);
    check('split right made a second group', split === true, split);
    await wait(page, 4000);
    const vpId = await page.evaluate(String.raw`(async () => { const j = await import('/src/joiner/index.ts'); return j.DViewPoint.newVP('ProbeVP', undefined, true, 'Pointer_AsStyleProbeVP').id; })()`);
    await wait(page, 1500);
    await dm(`await dm.openModelTab(${JSON.stringify(ids.m1)}, ${JSON.stringify(vpId)});`);
    await wait(page, 5000);
    await page.evaluate(H);
    // openModelTab opens the model on the abstract syntax: pick the viewpoint from the chip of its panel.
    const chip = page.locator('.dock-panel', { has: page.locator('.dock-tab-active', { hasText: new RegExp(`^\\s*${M1}\\s*$`) }) }).locator('.syntax-chip:visible').first();
    await chip.click().catch(() => {});
    await wait(page, 400);
    await page.locator('.toolbar-viewpoint-menu [role=option]', { hasText: 'ProbeVP' }).first().click().catch(() => {});
    await wait(page, 3000);
    await page.locator('button', { hasText: /^\s*Save\s*$/ }).first().click().catch(() => page.keyboard.press('Meta+s'));
    await wait(page, 3000);
    await reloadWith({ 'editor-v2-node-style': null, 'editor-v2-color-set': null });
    note('tabs', await page.evaluate(`window.__st.tabs()`));

    const irNow = await IRR();
    const mmNow = await MMR();
    const edgesNow = await EDG();
    note('ir', irNow);
    note('edgesDefault', edgesNow);
    check('the metamodel canvas shows generalization lines, their triangles and reference lines',
        !!edgesNow && edgesNow.n.lines > 0 && edgesNow.n.trunks > 0 && edgesNow.n.triangles > 0 && edgesNow.n.refs > 0, edgesNow?.n);
    {
        // edges-before.png (baseline) and edges-default.png: the metamodel in the default pair, cropped to its nodes.
        const b = await page.evaluate(`window.__st.allBox()`) as any;
        if (b) await shot(`${OUT}/${BASELINE ? 'edges-before' : 'edges-default'}.png`, { x: b.x - 24, y: b.y - 24, w: b.w + 48, h: b.h + 48 });
    }
    check('the metamodel canvas shows the four probe nodes', !!mmNow && PROBE_NODES.every((n) => !!mmNow.nodes[n]), mmNow && Object.keys(mmNow.nodes).filter((n) => !mmNow.nodes[n]));
    check('a canvas shows the model on ProbeVP with at least one IR node', !!irNow && (irNow.nObjects > 0 || irNow.nContent > 0), irNow);

    await reloadWith({}, 'monochrome');
    const mono = await MMR();
    const monoFill = mono?.nodes?.AsConcrete?.header?.bg ?? null;
    const monoEdges = await EDG();
    note('monochrome', { root: mono?.root, headerFill: monoFill, edges: monoEdges });
    check('monochrome: the root carries scheme-monochrome and neither style nor set class',
        !!mono && /\bscheme-monochrome\b/.test(mono.root) && !/\b(nodestyle|colorset)-/.test(mono.root), mono?.root);
    await reloadWith({ 'editor-v2-color-scheme': 'default' }, 'default');

    if (BASELINE) {
        writeFileSync(BASELINE_FILE, JSON.stringify({ monochromeHeaderFill: monoFill, ir: irNow, mmRootVars: mmNow?.vars ?? null, edges: { default: edgesNow, monochrome: monoEdges }, recordedAt: new Date().toISOString() }, null, 2));
        console.log(`BASELINE  ${BASELINE_FILE}`);
    } else {
        if (!existsSync(BASELINE_FILE)) throw new Error(`no baseline at ${BASELINE_FILE}: run with AS_STYLE_BASELINE=1 before the SCSS`);
        const base = JSON.parse(readFileSync(BASELINE_FILE, 'utf8'));
        note('baseline', base);
        check('monochrome header fill unchanged against the baseline', monoFill === base.monochromeHeaderFill, { now: monoFill, base: base.monochromeHeaderFill });
        const irPart = (x: any) => x && { vars: x.vars, object: x.object, content: x.content };
        check('IR node fill and border, and the four root variables, unchanged against the baseline',
            JSON.stringify(irPart(irNow)) === JSON.stringify(irPart(base.ir)), { now: irPart(irNow), base: irPart(base.ir) });
        check('metamodel root variables read by the IR unchanged against the baseline',
            JSON.stringify(mmNow?.vars) === JSON.stringify(base.mmRootVars), { now: mmNow?.vars, base: base.mmRootVars });
        const eb = base.edges?.default, em = base.edges?.monochrome;
        if (!eb || !em) throw new Error('the baseline has no edge ink: rerun with AS_STYLE_BASELINE=1 before the SCSS');
        check('monochrome: generalization and reference ink unchanged against the baseline',
            JSON.stringify(monoEdges) === JSON.stringify(em), { now: monoEdges, base: em });
        const one = (xs: any, v: string) => Array.isArray(xs) && xs.length === 1 && xs[0] === v;
        // Under one pair: generalization in neutral-500, references and the triangle fill as in the baseline.
        const edgeChecks = (pair: string, e: any) => {
            const gen = e && { line: e.genLine, trunk: e.genTrunk, junction: e.genJunction, triangle: e.genTriangleStroke, contrast: e.genContrast, canvasBg: e.canvasBg, n: e.n };
            check(`${pair}: generalization line, trunk${e?.n?.junctions ? ', junction' : ''} and triangle outline compute to ${GEN_INK}, contrast >= 3:1 on the canvas`,
                !!e && one(e.genLine, GEN_INK) && one(e.genTrunk, GEN_INK) && (e.n.junctions === 0 || one(e.genJunction, GEN_INK)) && one(e.genTriangleStroke, GEN_INK)
                && typeof e.genContrast === 'number' && e.genContrast >= 3, gen);
            const refNow = e && { line: e.refLine, markers: e.refMarkers, triangleFill: e.genTriangleFill };
            const refBase = { line: eb.refLine, markers: eb.refMarkers, triangleFill: eb.genTriangleFill };
            check(`${pair}: reference line, its markers and the triangle fill equal the baseline`,
                JSON.stringify(refNow) === JSON.stringify(refBase), { now: refNow, base: refBase });
        };
        note('edgeBaseline', { default: eb, monochrome: em });
        edgeChecks('default', edgesNow);

        // Default pair: no key stored.
        const d = mmNow;
        note('default', d);
        check('default: the root carries nodestyle-bar colorset-blue', !!d && /\bnodestyle-bar\b/.test(d.root) && /\bcolorset-blue\b/.test(d.root), d?.root);
        const C = d?.nodes?.AsConcrete, A = d?.nodes?.AsAbstract, E = d?.nodes?.AsColor;
        check('default concrete: bar 4px #3d6fa8, header #e4edf7, name #0f172a 600',
            C?.bar?.width === 4 && near(C?.bar?.color, '#3d6fa8') && near(C?.header?.bgHex, '#e4edf7') && near(C?.nameStyle?.color, '#0f172a') && C?.nameStyle?.weight === '600', C);
        check('default abstract: bar 4px #a9c1dc, header #ffffff, name italic #334155 500',
            A?.bar?.width === 4 && near(A?.bar?.color, '#a9c1dc') && near(A?.header?.bgHex, '#ffffff') && near(A?.nameStyle?.color, '#334155') && A?.nameStyle?.weight === '500' && A?.nameStyle?.italic === true, A);
        check('default enumeration: bar 4px #d97706, header #fcefd9, name #0f172a 600, icon #b45309',
            E?.bar?.width === 4 && near(E?.bar?.color, '#d97706') && near(E?.header?.bgHex, '#fcefd9') && near(E?.nameStyle?.color, '#0f172a') && E?.nameStyle?.weight === '600' && near(E?.icon?.color, '#b45309'), E);
        check('default frame: white body, 1px solid #cfd8e3, radius 4px, light shadow',
            [C, A, E].every((n) => n && near(n.bodyBg, '#ffffff') && n.border.width === '1px' && n.border.style === 'solid' && near(n.border.color, '#cfd8e3') && n.radius === '4px' && /rgba\(15, 23, 42, 0\.07\) 0px 1px 2px/.test(n.shadow)), [C, A, E].map((n) => n && { body: n.bodyBg, border: n.border, radius: n.radius, shadow: n.shadow }));
        check('default: the attribute type reads #2f5887 (blue primary-700)',
            near(C?.type?.color, '#2f5887') && near(A?.type?.color, '#2f5887'), [C?.type, A?.type]);
        check('default hairline neutral-200 under the header of a node with members',
            [C, A, E].every((n) => n && n.header.borderBottom === '1px solid #e2e8f0'), [C, A, E].map((n) => n?.header?.borderBottom));

        const pairs: any[] = [];
        const inkTypes: Record<string, string | null> = {};
        const inkIcons: Record<string, any> = {};
        for (const s of STYLES) {
            for (const set of SETS) {
                await reloadWith({ 'editor-v2-node-style': s, 'editor-v2-color-set': set });
                const m = await MMR();
                const pair = `${s}+${set}`;
                const ok = !!m && new RegExp(`\\bnodestyle-${s}\\b`).test(m.root) && new RegExp(`\\bcolorset-${set}\\b`).test(m.root);
                check(`${pair}: root classes`, ok, m?.root);
                const n = m?.nodes ?? {};
                const kinds: Record<string, any> = { concrete: n.AsConcrete, abstract: n.AsAbstract, enumeration: n.AsColor };
                const contrasts = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v?.contrast ?? null]));
                check(`${pair}: name on header contrast >= 4.5:1`, Object.values(contrasts).every((c) => typeof c === 'number' && c >= 4.5), contrasts);
                const frame = (v: any) => v && JSON.stringify([v.border.style, v.border.width, v.outline.style === 'none' ? 'none' : v.outline.width, v.bar ? v.bar.width : 0]);
                const glyph = (v: any) => v && JSON.stringify([!!v.icon, v.icon ? v.icon.box : false]);
                const differ = (a: any, b: any) => {
                    if (!a || !b) return { ok: false, by: 'missing' };
                    if (frame(a) !== frame(b)) return { ok: true, by: 'shape:frame' };
                    if (a.bar && b.bar && Math.abs(a.bar.L - b.bar.L) >= 12) return { ok: true, by: `L*bar ${Math.abs(a.bar.L - b.bar.L).toFixed(1)}` };
                    if (Math.abs(a.header.effL - b.header.effL) >= 12) return { ok: true, by: `L*header ${Math.abs(a.header.effL - b.header.effL).toFixed(1)}` };
                    if (glyph(a) !== glyph(b)) return { ok: true, by: 'shape:glyph' };
                    return { ok: false, by: `none (bar ${a.bar && b.bar ? Math.abs(a.bar.L - b.bar.L).toFixed(1) : '-'}, header ${Math.abs(a.header.effL - b.header.effL).toFixed(1)})` };
                };
                const dist = { 'concrete-abstract': differ(kinds.concrete, kinds.abstract), 'concrete-enumeration': differ(kinds.concrete, kinds.enumeration), 'abstract-enumeration': differ(kinds.abstract, kinds.enumeration) };
                check(`${pair}: concrete, abstract and enumeration differ by shape or by >= 12 L*`, Object.values(dist).every((x) => x.ok), dist);
                const z = n.AsEmpty;
                check(`${pair}: a member-less class shows its header only`, !!z && !z.hasBody && z.emptyStrip === 0 && z.belowHeader !== null && z.belowHeader <= 0, z && { hasBody: z.hasBody, emptyStrip: z.emptyStrip, nodeH: z.nodeH, headerH: z.headerH, belowHeader: z.belowHeader });
                const types = [n.AsConcrete?.type, n.AsAbstract?.type];
                check(`${pair}: attribute type is primary-700 of the set (${PRIMARY_700[set]}), contrast >= 4.5:1 on the body`,
                    types.every((t: any) => t && near(t.color, PRIMARY_700[set]) && t.contrast >= 4.5), types);
                const hue = s === 'ink' && set === 'slate' ? await page.evaluate(`window.__st.hues()`) as any : null;
                if (hue) {
                    note('inkSlateHues', hue);
                    check('ink+slate: no hue on class and enumeration nodes (every painted colour within the chroma of the slate scale)', hue.offenders.length === 0, hue);
                }
                if (s === 'ink') inkTypes[set] = n.AsConcrete?.type?.color ?? null;
                if (s === 'ink') inkIcons[set] = n.AsColor?.icon ?? null;
                const pe = await EDG();
                edgeChecks(pair, pe);
                pairs.push({ pair, contrasts, dist, types, nodes: n, edges: pe });
                const pb = await page.evaluate(`window.__st.probeBox()`) as any;
                if (pb) await shot(`${OUT}/_cell-${s}-${set}.png`, { x: pb.x - 24, y: pb.y - 24, w: pb.w + 48, h: pb.h + 48 });
                if (s === 'bar' && set === 'blue') {
                    // The whole metamodel, cropped to its nodes: about 400 CSS px, about 1200 px at device scale 3.
                    const b = await page.evaluate(`window.__st.allBox()`) as any;
                    if (b) await shot(`${OUT}/default.png`, { x: b.x - 24, y: b.y - 24, w: b.w + 48, h: b.h + 48 });
                }
            }
        }
        note('pairs', pairs);
        check('the three ink pairs differ from each other in type color', new Set(Object.values(inkTypes).filter(Boolean)).size === 3, inkTypes);
        check('ink: the enumeration icon is the same neutral in the three sets (#334155 on a #e2e8f0 square)',
            SETS.every((set) => near(inkIcons[set]?.color, '#334155') && inkIcons[set]?.box === true && near(inkIcons[set]?.boxBg, '#e2e8f0')), inkIcons);

        // Unknown stored values render the default.
        await reloadWith({ 'editor-v2-node-style': 'outlined', 'editor-v2-color-set': 'sapphire' });
        const u = await MMR();
        const sameAsDefault = (a: any, b: any) => a && b && near(a.header?.bgHex, b.header?.bgHex) && near(a.bar?.color, b.bar?.color) && near(a.nameStyle?.color, b.nameStyle?.color);
        check('an unknown stored style and set render the default pair',
            !!u && /\bnodestyle-bar\b/.test(u.root) && /\bcolorset-blue\b/.test(u.root) && sameAsDefault(u.nodes.AsConcrete, C) && sameAsDefault(u.nodes.AsColor, E), u?.root);
        await reloadWith({ 'editor-v2-node-style': null, 'editor-v2-color-set': null });

        // A selected generalization keeps --edge-selected.
        const gp = await page.evaluate(`window.__st.genPoint()`) as any;
        if (gp) await page.mouse.click(gp.x, gp.y);
        await wait(page, 800);
        const sel = await page.evaluate(`window.__st.selectedInk()`) as any;
        note('selectedGeneralization', { point: gp, sel });
        check('a selected generalization computes to --edge-selected',
            !!sel && sel.n > 0 && one(sel.lines, sel.edgeSelected), sel);
        await page.keyboard.press('Escape');

        // pairs.png: the nine cells in a 3x3 grid, each labelled.
        const cell = (s: string, set: string) => { const p = `${OUT}/_cell-${s}-${set}.png`; return existsSync(p) ? `data:image/png;base64,${readFileSync(p).toString('base64')}` : ''; };
        const html = `<html><body style="margin:0;background:#fff;font:13px system-ui"><table style="border-collapse:collapse">${STYLES.map((s) => `<tr>${SETS.map((set) => `<td style="border:1px solid #e2e8f0;padding:8px;vertical-align:top"><div style="font-weight:600;margin-bottom:6px">${s} + ${set}</div><img src="${cell(s, set)}" style="width:400px"></td>`).join('')}</tr>`).join('')}</table></body></html>`;
        const grid = await ctx.newPage();
        await grid.setContent(html);
        await grid.waitForTimeout(500);
        const t = await grid.locator('table').boundingBox();
        await grid.screenshot({ path: `${OUT}/pairs.png`, clip: t ? { x: 0, y: 0, width: Math.ceil(t.width), height: Math.ceil(t.height) } : undefined, fullPage: !t });
        await grid.close();
        console.log(`SHOT  ${OUT}/pairs.png`);
    }
} catch (e) {
    check('probe ran to the end', false, String(e));
}
check('no page errors', result.errors.length === 0, result.errors);
check('no console errors', result.consoleErrors.length === 0, result.consoleErrors);
result.passes = passes;
result.failures = failures;
writeFileSync(`${OUT}/${BASELINE ? 'as-style-baseline-run' : 'as-style-probe'}.json`, JSON.stringify(result, null, 2));
console.log(`RESULT  ${passes}/${passes + failures}  ${OUT}`);
await browser.close();
process.exit(failures ? 1 : 0);
