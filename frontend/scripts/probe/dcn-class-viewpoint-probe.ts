/**
 * dcn-class-viewpoint-probe (P-2026-11-28-0310, R-DCN-38..43; P-2026-11-28-0810, R-DCN-44): the acceptance of
 * docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md §6, as amended by §8, on the class-level export of dcn-drone-fixture
 * (`dcn-drone.jjodel`, regenerated with GV_SAVE), imported into the real app on its own dev server.
 *
 * Checks (PASS/FAIL), on the canvas of the model tab with the viewport fitted to the whole class level:
 *   - A-1 the export opens in `DCN class diagram`, which declares ontoLevel class;
 *   - K-1 census: 7 static classes, 1 enumeration, 2 viewpoints, 7 dynamic classes, 3 coherence constraints, each drawn
 *     once, and no node of another metaclass except the types `UML class diagram` draws;
 *   - K-2 every dynamic class inside its viewpoint at rest (spec §8);
 *   - K-3 no two sibling boxes overlap, no viewpoint (no node) over a class box (spec §8);
 *   - K-4 every invariant's full text in the DOM, one `inv:` span with no trailing space, every dynamic class at most
 *     480 px plus its padding and border wide;
 *   - K-5 `Mode` reads `{complete, overlapping}`, `Alert` `{complete, disjoint}`;
 *   - K-6 zero SimNodeRunState cards;
 *   - K-7 every own label and row of a node lies inside the node (no box clips its text);
 *   - K-8 no drawn edge path crosses a node box other than its two ends (and their containers), sampled every 2 px;
 *   - K-9 each viewpoint has exactly one edge to its static class, solid, no label, `hollowTriangleBar` at the class end
 *     and no end at the viewpoint, touching the viewpoint outside its header band (spec §8);
 *   - K-10 the range rows carry the visibility symbol;
 *   - K-11 (P-2026-11-28-1250, R-GV-23) the two ψ rows and the rows of `battery` and `chargeRate` read, in textContent and in
 *     what paints (their spans' innerText joined), `ψ: persistence(self.battery < 20, 10)`,
 *     `ψ: response(self.battery < 20, self.speed == 0, 15)`, `+ battery : Integer [0..100]`, `+ chargeRate : Integer [0..10] = 1`,
 *     with a column gap of 0 and no space painted between consecutive spans (box to box, 0.5 px);
 *   - K-12 (P-2026-11-29-0850, P-2026-11-30-1350) no `inv:` row and no φ row contains `self.`, the model keeping it; a double
 *     click on Empty's value opens the input on `battery == 0` (the painted text: dropping `self.` keeps the meaning),
 *     Escape closes it with nothing written. The ψ rows print through row views, not a value piece, and keep `self.` (K-11);
 *   - D-1 after a drag of `Mode` with the viewport fitted to it: Mode moved, its dynamic classes with it, containment holds;
 *   - R-1 after a save and a real reload: the tab back on the viewpoint, the dragged position kept, containment holds.
 *   - bare names (P-2026-11-29-1810, R-DCN-54), on the object export in a page of its own: every invariant written without
 *     `self.`, saved, reloaded: stored as typed, and 20 ticks, dji.takeOff(), 3 ticks give the same run as the `self.` form;
 *     K-12b (P-2026-11-30-1350) Empty's written through its row in «DCN class diagram» (the input opens on `battery == 0`,
 *     `battery==0` typed, Enter), the others through the model: stored as typed before and after the reload.
 * The first painted frame is not asserted: the gate of branch `partition-fix` (`partition-first-frame.ts`) is not on
 * this trunk, so the jump is known and recorded as a MEAS line.
 * Crops, light theme, viewport fitted: 1-drone-mode, 2-wau-alert, 3-coherence, 4-whole-class-level, and
 * 1-coherence-and-ranges (P-2026-11-28-1250: the coherence constraints with Drone and Charging, the K-11 rows).
 *
 * Run:  node frontend/scripts/lane-run.mjs probe ~/jjodel-w-dcnviews frontend/scripts/probe/dcn-class-viewpoint-probe.ts \
 *         --port 3171 --id P-2026-11-28-0810
 * Env:  DCN_EXPORT  the export (default ~/jjodel-demo-exports/dcn/dcn-drone.jjodel)
 *       DCN_OBJECTS_EXPORT  the object export of the bare-name check (default dcn-drone-objects.jjodel next to DCN_EXPORT)
 *       DCN_SEED    the seed of Reset (default 4242)
 *       DCN_CROPS   directory of the crops (default ~/.jjodel-lanes/P-2026-11-28-0810/crops)
 */
import { chromium, type Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname } from 'node:path';

const URL = (process.env.PROBE_URL || 'http://localhost:3171/').replace(/\/$/, '');
if (/:(3000|3001|3005|3015)$/.test(URL)) throw new Error('never 3000, 3001, 3005 or 3015');
const FILE = process.env.DCN_EXPORT || `${homedir()}/jjodel-demo-exports/dcn/dcn-drone.jjodel`;
const OBJECTS = process.env.DCN_OBJECTS_EXPORT || `${dirname(FILE)}/dcn-drone-objects.jjodel`;
for (const [file, env] of [[FILE, 'DCN_EXPORT'], [OBJECTS, 'DCN_OBJECTS_EXPORT']]) {
    if (!existsSync(file)) { console.error(`missing DCN export: ${file} (set ${env} to its path)`); process.exit(2); }
}
const SEED = Number(process.env.DCN_SEED || 4242);
const CROPS = (process.env.DCN_CROPS || `${homedir()}/.jjodel-lanes/P-2026-11-28-0810/crops`).replace(/\/$/, '');
mkdirSync(CROPS, { recursive: true });
// The BPMN module writes into its GV_OUT at load: kept out of the tree.
process.env.GV_OUT = '/tmp/P-2026-11-28-0310-gv';
const { ev, openPage, pickViewpoint } = await import('./bpmn-lanes-fixture.ts');
const { setTheme, SETTLE_MS } = await import('../smoke/states.ts');

const VP = 'DCN class diagram';
/** The viewpoint the object export opens in (dcn-drone-fixture.ts VP_OBJECT). */
const OBJECT_VP = 'UML object diagram';
const MAX_W = 480;
const ACTIVE = '.dock-tabpane-active .react-flow';
const EXPECTED: Record<string, number> = { StaticClass: 7, Enumeration: 1, Viewpoint: 2, DynamicClass: 7, CoherenceConstraint: 3 };
/** The types `UML class diagram` draws besides those above (CLASS_VIEWS). */
const UML_TYPES = new Set(['Class', 'PrimitiveType', 'DataType']);

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail: unknown) => {
    if (ok) pass++; else fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${JSON.stringify(detail ?? null).slice(0, 3000)}`);
};
const meas = (name: string, v: unknown) => console.log(`MEAS  ${name}  ${JSON.stringify(v ?? null).slice(0, 4000)}`);

type R = { x0: number; y0: number; x1: number; y1: number };
type T = R & { t: string };
type G = { vertex: string; obj: string; name: string; mc: string; x: number; y: number; w: number; h: number; labels: T[]; rows: T[];
    header: string[]; inv: { spans: string[]; text: string; w: number } | null; chrome: number };

/** Every drawn node of the active canvas in flow coordinates, with its visible labels and rows (flow coordinates too). */
const geom = (page: Page) => page.evaluate((root) => {
    const idl = (window as any).store.getState().idlookup;
    const vp = document.querySelector(`${root} .react-flow__viewport`) as HTMLElement | null;
    const zm = vp ? /scale\(([\d.e-]+)\)/.exec(vp.style.transform) : null; const z = zm ? +zm[1] : 1;
    const px = (s: string) => parseFloat(s) || 0;
    return Array.from(document.querySelectorAll(`${root} .react-flow__node`)).flatMap((el) => {
        const e = el as HTMLElement;
        if (e.style.visibility === 'hidden' || getComputedStyle(e).display === 'none' || e.offsetWidth === 0) return [];
        const tr = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(e.style.transform); const nx = tr ? +tr[1] : NaN, ny = tr ? +tr[2] : NaN;
        const nr = e.getBoundingClientRect();
        const vis = (q: Element) => { const r = q.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(q).visibility !== 'hidden'; };
        const f = (q: Element) => { const r = q.getBoundingClientRect();
            return { t: (q.textContent ?? '').trim(), x0: nx + (r.left - nr.left) / z, y0: ny + (r.top - nr.top) / z, x1: nx + (r.right - nr.left) / z, y1: ny + (r.bottom - nr.top) / z }; };
        const rowsEl = Array.from(e.querySelectorAll('.ir-row')).filter(vis);
        const invEl = rowsEl.find((r) => /^inv:/.test((r.textContent ?? '').trim())) as HTMLElement | undefined;
        const content = e.querySelector('.ir-node-content') as HTMLElement | null;
        const comp = invEl?.closest('.ir-compartment') as HTMLElement | null;
        const side = (q: HTMLElement | null) => { if (!q) return 0; const cs = getComputedStyle(q);
            return px(cs.paddingLeft) + px(cs.paddingRight) + px(cs.borderLeftWidth) + px(cs.borderRightWidth); };
        const vertex = e.dataset.id ?? ''; const obj = idl[vertex]?.model; const o = obj && idl[obj];
        return [{ vertex, obj: obj ?? '', name: o?.name ?? '', mc: (o && idl[o.instanceof]?.name) ?? '', x: nx, y: ny, w: e.offsetWidth, h: e.offsetHeight,
            labels: Array.from(e.querySelectorAll('.ir-label')).filter(vis).map(f), rows: rowsEl.map(f),
            header: Array.from(e.querySelectorAll('.ir-header-band .ir-label')).filter(vis).map((l) => (l.textContent ?? '').trim()),
            inv: invEl ? { spans: Array.from(invEl.children).map((s) => s.textContent ?? ''), text: invEl.textContent ?? '', w: invEl.offsetWidth } : null,
            // Padding and border of the node, of its content box and of the invariant's compartment: what may sit beside the row.
            chrome: side(e) + side(content) + side(comp) }];
    });
}, ACTIVE) as Promise<G[]>;

/** The model's own structure and texts: static class -> viewpoint -> dynamic classes, the invariants, the counts. */
const modelOf = (page: Page) => ev<{ structure: Record<string, Record<string, string[]>>; invariants: Record<string, string>; count: Record<string, number>;
    flags: Record<string, [unknown, unknown]>; level: unknown }>(page, `
    const idl = w.store.getState().idlookup; const structure = {}, invariants = {}, count = {}, flags = {};
    for (const id of Object.keys(idl)) { const o = idl[id]; if (!o || !/Object$/.test(String(o.className)) || !idl[o.instanceof]) continue;
        const mc = idl[o.instanceof].name; count[mc] = (count[mc] || 0) + 1; const l = w.LPointerTargetable.fromPointer(id);
        if (mc === 'StaticClass') structure[l.name] = Object.fromEntries((l.$viewpoints ? l.$viewpoints.values.filter(Boolean) : [])
            .map((v) => [v.name, v.$classes ? v.$classes.values.filter(Boolean).map((c) => c.name) : []]));
        if (mc === 'DynamicClass') invariants[l.name] = l.$invariant ? String(l.$invariant.value) : '';
        if (mc === 'Viewpoint') flags[l.name] = [l.$isComplete && l.$isComplete.value, l.$isOverlapping && l.$isOverlapping.value]; }
    const vp = Object.keys(idl).find((k) => idl[k] && idl[k].className === 'DViewPoint' && idl[k].name === a);
    return { structure, invariants, count, flags, level: vp ? (idl[vp]._state && idl[vp]._state.ontoLevel) ?? null : 'no viewpoint' };`, VP, 0);

/** React Flow's viewport on the flow box of the named nodes (every node when none named), through its store; zoom at most 1. */
async function fitFlow(page: Page, names: string[] = [], pad = 40) {
    const z = await page.evaluate(async ([root, ns, p]) => {
        const rf = document.querySelector(root as string) as any;
        const key = rf && Object.keys(rf).find((k) => k.startsWith('__reactFiber$'));
        let f = key && rf[key]; let st: any = null;
        for (let i = 0; f && i < 80 && !st; i++, f = f.return) { const v = f.memoizedProps && f.memoizedProps.value; if (v && typeof v.getState === 'function' && v.getState().panZoom) st = v; }
        if (!st) return null;
        const s = st.getState(); const idl = (window as any).store.getState().idlookup; const want = ns as string[];
        const nodes = (s.nodes as any[]).filter((n) => !n.hidden && (want.length === 0 || want.includes(idl[idl[n.id]?.model]?.name)));
        if (nodes.length === 0) return null;
        const wOf = (n: any) => n.measured?.width ?? n.width ?? 0; const hOf = (n: any) => n.measured?.height ?? n.height ?? 0;
        const x0 = Math.min(...nodes.map((n) => n.position.x)), y0 = Math.min(...nodes.map((n) => n.position.y));
        const x1 = Math.max(...nodes.map((n) => n.position.x + wOf(n))), y1 = Math.max(...nodes.map((n) => n.position.y + hOf(n)));
        // Fit into the part of the pane that is not covered (the properties panel overlays its right side): the
        // rightmost point, scanned from the right edge at mid height, whose top element is inside the pane.
        const pr = (rf as HTMLElement).getBoundingClientRect(); let vw = s.width;
        for (let x = pr.right - 2; x > pr.left + 40; x -= 8) { const hit = document.elementFromPoint(x, pr.top + pr.height / 2);
            if (hit && (rf as HTMLElement).contains(hit)) { vw = Math.min(s.width, x - pr.left + 2); break; } }
        const zoom = Math.min(1, vw / (x1 - x0 + 2 * (p as number)), s.height / (y1 - y0 + 2 * (p as number)));
        await s.panZoom.setViewport({ x: vw / 2 - ((x0 + x1) / 2) * zoom, y: s.height / 2 - ((y0 + y1) / 2) * zoom, zoom });
        return zoom;
    }, [ACTIVE, names, pad] as const);
    await page.waitForTimeout(1200);
    return z;
}

const tol = 0.5;
const box = (n: G): R => ({ x0: n.x, y0: n.y, x1: n.x + n.w, y1: n.y + n.h });
const overlap = (a: R, b: R) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > tol && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > tol;
const inside = (a: R, b: R) => a.x0 >= b.x0 - tol && a.y0 >= b.y0 - tol && a.x1 <= b.x1 + tol && a.y1 <= b.y1 + tol;
const r1 = (v: number) => Math.round(v * 10) / 10;
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
/** P-2026-11-29-0850: the stored invariant as the `inv:` row paints it (`omitSelf`), every `self.` prefix removed. A regex of
 *  the probe's own, not the app's omitSelf.ts: no invariant of this fixture holds a `self.` inside a string literal. */
const shortInv = (s: string) => s.replace(/(^|[^A-Za-z0-9_.])self\.(?=[A-Za-z0-9_])/g, '$1');

/** Spec §8: every dynamic class inside its viewpoint; the viewpoint is drawn, and is not inside its static class. */
function containment(g: G[], st: Record<string, Record<string, string[]>>) {
    const by = (n: string) => g.find((x) => x.name === n);
    const bad: unknown[] = [];
    for (const [sc, vps] of Object.entries(st)) {
        const s = by(sc); if (!s) { bad.push([sc, 'not drawn']); continue; }
        for (const [vp, cs] of Object.entries(vps)) {
            const v = by(vp); if (!v) { bad.push([vp, 'not drawn']); continue; }
            if (overlap(box(v), box(s))) bad.push([vp, 'over its class', sc]);
            for (const c of cs) { const d = by(c); if (!d) bad.push([c, 'not drawn']); else if (!inside(box(d), box(v))) bad.push([c, 'outside', vp]); }
        }
    }
    return { ok: bad.length === 0, bad };
}

/** No two siblings overlap (top level, viewpoints included, and the classes of a viewpoint); no node over a class box (spec §8). */
function overlaps(g: G[], st: Record<string, Record<string, string[]>>) {
    const parent: Record<string, string> = {};
    for (const vps of Object.values(st)) for (const [vp, cs] of Object.entries(vps)) for (const c of cs) parent[c] = vp;
    const siblings: string[] = []; const intruders: string[] = [];
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
        const a = g[i], b = g[j];
        if ((parent[a.name] ?? null) === (parent[b.name] ?? null) && overlap(box(a), box(b))) siblings.push(`${a.name}/${b.name}`);
    }
    for (const s of g.filter((n) => n.mc === 'StaticClass')) for (const n of g) {
        if (n !== s && overlap(box(n), box(s))) intruders.push(`${n.name} over ${s.name}`);
    }
    return { ok: siblings.length === 0 && intruders.length === 0, siblings, intruders };
}

type E = { id: string; src: string; tgt: string; srcName: string; tgtName: string; srcEnd: unknown; tgtEnd: unknown; dash: unknown; label: string;
    ref: unknown; paths: Array<Array<[number, number]>> };
/** Every drawn edge of the active canvas: its ends (vertex ids, names), its IR ends, its visible label, its paths sampled every 2 px. */
const edgesOf = (page: Page) => page.evaluate((root) => {
    const rf = document.querySelector(root) as any;
    const key = rf && Object.keys(rf).find((k) => k.startsWith('__reactFiber$'));
    let f = key && rf[key]; let st: any = null;
    for (let i = 0; f && i < 80 && !st; i++, f = f.return) { const v = f.memoizedProps && f.memoizedProps.value; if (v && typeof v.getState === 'function' && v.getState().panZoom) st = v; }
    if (!st) return [];
    const idl = (window as any).store.getState().idlookup;
    const nameOf = (vid: string) => idl[idl[vid]?.model]?.name ?? vid;
    return (st.getState().edges as any[]).filter((e) => !e.hidden).flatMap((e) => {
        const g = document.querySelector(`${root} .react-flow__edge[data-id="${CSS.escape(e.id)}"]`) as SVGGElement | null;
        if (!g || getComputedStyle(g).display === 'none' || getComputedStyle(g).visibility === 'hidden') return [];
        const paths = (Array.from(g.querySelectorAll('path')) as SVGPathElement[])
            .filter((p) => !p.closest('marker') && !p.closest('defs') && !p.classList.contains('react-flow__edge-interaction')
                && getComputedStyle(p).visibility !== 'hidden' && getComputedStyle(p).display !== 'none' && getComputedStyle(p).stroke !== 'none'
                && getComputedStyle(p).strokeOpacity !== '0' && (p.getAttribute('d') ?? '') !== '')
            .map((p) => { const n = p.getTotalLength(); const out: Array<[number, number]> = [];
                for (let l = 0; l <= n; l += 2) { const q = p.getPointAtLength(l); out.push([q.x, q.y]); }
                return out; });
        const lbl = Array.from(g.querySelectorAll('text, .react-flow__edge-text')).map((t) => (t.textContent ?? '').trim()).filter(Boolean).join(' ');
        const htmlLbl = Array.from(document.querySelectorAll(`${root} .react-flow__edgelabel-renderer [data-edge-id="${CSS.escape(e.id)}"], ${root} .react-flow__edgelabel-renderer .edge-label-${CSS.escape(e.id)}`))
            .map((t) => (t.textContent ?? '').trim()).filter(Boolean).join(' ');
        return [{ id: e.id, src: e.source, tgt: e.target, srcName: nameOf(e.source), tgtName: nameOf(e.target),
            srcEnd: e.data?.irSourceTermination ?? null, tgtEnd: e.data?.irTargetTermination ?? null, dash: e.data?.irStrokeDasharray ?? null,
            label: [lbl, htmlLbl, e.data?.irLabelAlwaysVisible ? String(e.data?.irLabelText ?? '') : ''].filter(Boolean).join(' '), ref: e.data?.referenceName ?? null, paths }];
    });
}, ACTIVE) as Promise<E[]>;

/** K-8: the sampled points of each edge that fall inside a node box (1.5 px inset) other than its two ends and the boxes enclosing them. */
function crossings(es: E[], g: G[], st: Record<string, Record<string, string[]>>) {
    const parent: Record<string, string> = {};
    for (const vps of Object.values(st)) for (const [vp, cs] of Object.entries(vps)) for (const c of cs) parent[c] = vp;
    const chain = (n: string) => { const out = [n]; let p = n; while (parent[p]) { p = parent[p]; out.push(p); } return out; };
    const IN = 1.5;
    const bad: Array<{ edge: string; crosses: string; points: number; first: [number, number] }> = [];
    for (const e of es) {
        const free = new Set([...chain(e.srcName), ...chain(e.tgtName)]);
        for (const n of g) {
            if (free.has(n.name)) continue;
            const pts = e.paths.flat().filter(([x, y]) => x > n.x + IN && x < n.x + n.w - IN && y > n.y + IN && y < n.y + n.h - IN);
            if (pts.length) bad.push({ edge: `${e.srcName}->${e.tgtName}${e.ref ? ` (${e.ref})` : ''}`, crosses: n.name, points: pts.length, first: [r1(pts[0][0]), r1(pts[0][1])] });
        }
    }
    return { ok: bad.length === 0 && es.length > 0, edges: es.length, sampled: es.reduce((s, e) => s + e.paths.flat().length, 0), bad };
}

const BAND = 24;
/** K-9: per viewpoint, the edges between it and its static class; exactly one, solid, unlabelled, the triangle-bar at the class, off the band. */
function viewpointEdges(es: E[], g: G[], st: Record<string, Record<string, string[]>>) {
    const rows: Array<Record<string, unknown>> = []; let ok = true;
    for (const [sc, vps] of Object.entries(st)) for (const vp of Object.keys(vps)) {
        const v = g.find((n) => n.name === vp);
        const mine = es.filter((e) => (e.srcName === sc && e.tgtName === vp) || (e.srcName === vp && e.tgtName === sc));
        const e = mine[0];
        const classEnd = e ? (e.srcName === sc ? e.srcEnd : e.tgtEnd) : null, vpEnd = e ? (e.srcName === sc ? e.tgtEnd : e.srcEnd) : null;
        // The point of the path nearest the viewpoint's box: off the band (below its bottom, or on a side outside its height).
        const pts = e ? e.paths.flat() : [];
        const atVp = v && pts.length ? pts.reduce((b, p) => { const d = (q: [number, number]) => Math.hypot(Math.max(v.x - q[0], 0, q[0] - v.x - v.w), Math.max(v.y - q[1], 0, q[1] - v.y - v.h));
            return d(p) < d(b) ? p : b; }) : null;
        const offBand = !!atVp && !!v && atVp[1] > v.y + BAND + tol;
        const good = mine.length === 1 && classEnd === 'hollowTriangleBar' && (vpEnd === 'none' || vpEnd === null) && !e.dash && e.label === '' && offBand;
        if (!good) ok = false;
        rows.push({ vp, sc, count: mine.length, classEnd, vpEnd, dash: e?.dash ?? null, label: e?.label ?? null, ref: e?.ref ?? null,
            atViewpoint: atVp && [r1(atVp[0]), r1(atVp[1])], bandBottom: v ? r1(v.y + BAND) : null, offBand });
    }
    const all = es.filter((e) => e.srcEnd === 'hollowTriangleBar' || e.tgtEnd === 'hollowTriangleBar').length;
    return { ok: ok && all === rows.length, withTheEnd: all, rows };
}

async function crop(page: Page, names: string[], file: string) {
    await fitFlow(page, names);
    const g = await geom(page);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of g.filter((m) => names.length === 0 || names.includes(m.name))) {
        const bb = await page.locator(`${ACTIVE} .react-flow__node[data-id="${n.vertex}"]`).first().boundingBox(); if (!bb) continue;
        x0 = Math.min(x0, bb.x); y0 = Math.min(y0, bb.y); x1 = Math.max(x1, bb.x + bb.width); y1 = Math.max(y1, bb.y + bb.height);
    }
    if (!Number.isFinite(x0)) { meas('crop failed', file); return; }
    const pane = (await page.locator(ACTIVE).first().boundingBox())!;
    const c = { x: Math.max(pane.x, x0 - 16), y: Math.max(pane.y, y0 - 16) };
    const clip = { ...c, width: Math.min(pane.x + pane.width, x1 + 16) - c.x, height: Math.min(pane.y + pane.height, y1 + 16) - c.y };
    await page.screenshot({ path: `${CROPS}/${file}`, clip });
    meas('crop', { file: `${CROPS}/${file}`, clip });
}

async function openModel(page: Page) {
    await page.waitForTimeout(9000);
    await page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner { pointer-events: none !important; display: none !important; }' }).catch(() => {});
    await ev(page, `const m = w.LProject.getProject().models.find((x) => !x.isMetamodel);
        const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(w.LPointerTargetable.fromPointer(m.id)); return 1;`, undefined, 6000);
}
const chip = (page: Page) => page.locator('.dock-tabpane-active button.syntax-chip').first().textContent().catch(() => null);
/** The syntax the active pane shows, `Syntax: <label>` (P-2026-11-30-1350): the chip's aria-label; its textContent stacks
 *  every label the chip can read, so a test on it matches whatever is shown. */
const syntaxNow = (page: Page) => page.locator('.dock-tabpane-active button.syntax-chip').first().getAttribute('aria-label').catch(() => null);

// ── Run helpers, copied from dcn-crossing-probe.ts (P-2026-11-29-1810) ─────────────────────────────────────────

const panel = (page: Page) => page.locator('.sim-panel--open').filter({ visible: true }).first();
async function press(page: Page, match: RegExp) {
    const btn = panel(page).locator('.sim-panel__events .sim-panel__event').filter({ has: page.locator('span', { hasText: match }) }).first();
    if (await btn.isDisabled()) throw new Error(`disabled input ${match}`);
    await btn.click();
    await page.waitForTimeout(500);
}
const TICK = /^Tick$/;
async function reset(page: Page) {
    await page.evaluate((s) => {
        const c = window.crypto; const orig = c.getRandomValues.bind(c);
        (window as any).__restoreRng = () => { c.getRandomValues = orig; };
        c.getRandomValues = ((x: any) => { if (x instanceof Uint32Array && x.length === 1) { x[0] = s; return x; } return orig(x); }) as any;
    }, SEED);
    await panel(page).locator('.sim-panel__btn[title="Reset"]').first().click();
    await page.waitForTimeout(1200);
    await page.evaluate(() => (window as any).__restoreRng());
}

async function openPanel(page: Page) {
    // The tips card sits over the Simulation chip and takes its clicks: turned off first (the probe's own browser context).
    const tipsOff = page.locator('.tips-card__off').filter({ visible: true }).first();
    if (await tipsOff.count()) { await tipsOff.click(); await page.waitForTimeout(300); }
    await page.locator('.sim-panel--closed .sim-panel__chip').filter({ visible: true }).first().click();
    await page.waitForTimeout(900);
    const sel = panel(page).locator('select[aria-label="Choices"]');
    if (await sel.count()) { await sel.selectOption('random'); await page.waitForTimeout(300); }
}
async function importFile(page: Page, file: string) {
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await page.waitForTimeout(6000);
    const imp = await ev<{ id: string | null }>(page, `
        const api = await import('/src/api/persistance/projects.ts');
        const list = () => JSON.parse(localStorage.getItem('projects') || '[]');
        const before = list().length; await api.ProjectsApi.importFromText(a);
        for (let i = 0; i < 75 && list().length <= before; i++) await new Promise((r) => setTimeout(r, 200));
        const l = list(); return { id: l.length > before ? l[l.length - 1].id : null };`, readFileSync(file, 'utf8'), 0);
    meas('import', { file, ...imp });
    if (!imp.id) throw new Error(`import failed: ${file}`);
    await page.goto(`${URL}/#/project?id=${imp.id}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    return imp.id;
}

// ── Bare names (P-2026-11-29-1810, R-DCN-54) ─────────────────────────────────────────────────────────────────────
// Every invariant written without `self.` through the model (`.in(` kept), saved, reloaded: the stored text stays as
// typed and the run is the run of the `self.` form, press by press. Copied in dcn-crossing-probe.ts and
// dcn-class-viewpoint-probe.ts.

type BareStep = { press: string; ok: boolean; trace: number | null; status: string | null; hits: string[]; halt: string | null;
    inst: Record<string, { attrs: Record<string, unknown>; classes: Record<string, string[]> }> };
const readBare = (page: Page, mid: string, names: string[]) => ev<Omit<BareStep, 'press' | 'ok'> | null>(page, `
    const s = await import('/src/components/editor-v2/sim/simRunState.ts'); const b = await import('/src/components/editor-v2/sim/simBridge.ts');
    const idl = w.store.getState().idlookup; const r = s.getSimRun(a.mid); if (!r) return null;
    const nm = (id) => (idl[id] && idl[id].name) || id; const st = r.config.state;
    const cls = r.nucleus && r.nucleus.classify ? r.nucleus.classify(st) : null; const inst = {};
    for (const [id, attrs] of st.attrs) { const name = nm(id); if (!a.names.includes(name)) continue; const c = cls && cls.classes.get(id);
        inst[name] = { attrs: Object.fromEntries([...attrs].map(([k, v]) => [k, v !== null && typeof v === 'object' ? JSON.stringify(v) : v])),
            classes: c ? Object.fromEntries([...c].map(([vp, ds]) => [nm(vp), ds.map(nm)])) : {} }; }
    return { trace: (r.trace || []).length, status: b.runStatus(r), hits: b.watchResults(r, idl).filter((x) => x.hit).map((x) => x.watch.name),
        halt: cls && cls.halt ? JSON.stringify(cls.halt) : null, inst };`, { mid, names }, 0);
/** The invariants of every dynamic class, by name; with `strip`, each is first written back without `self.` (`self.in(` kept). */
const invariantsOf = (page: Page, strip: boolean) => ev<Record<string, { before: string; after: string }>>(page, `
    const idl = w.store.getState().idlookup; const out = {};
    for (const k of Object.keys(idl)) { const d = idl[k]; if (!d || !/Object$/.test(String(d.className))) continue;
        const l = w.LPointerTargetable.fromPointer(k); const mc = l.instanceof; if (!mc || mc.name !== 'DynamicClass') continue;
        const slot = l.$invariant; if (!slot) continue; const before = String(slot.value ?? '');
        const after = a ? before.replace(/(^|[^A-Za-z0-9_.])self\\.(?!in\\()(?=[A-Za-z_])/g, '$1') : before;
        if (after !== before) slot.values = [after]; out[l.name] = { before, after }; }
    return out;`, strip, 800);

/** `between` (P-2026-11-30-1350) runs after the `self.` walk and before the model writes: an edit made through the UI. */
async function bareRoundTrip(page: Page, mid: string, names: string[], presses: RegExp[], between?: () => Promise<void>) {
    const walk = async () => {
        await reset(page);
        const steps: BareStep[] = [];
        for (const m of presses) {
            let ok = true;
            try { await press(page, m); } catch { ok = false; }
            const r = await readBare(page, mid, names);
            steps.push({ press: m.source, ok, ...(r ?? { trace: null, status: null, hits: [], halt: null, inst: {} }) });
        }
        return steps;
    };
    const canonical = await walk();
    if (between) await between();
    const written = await invariantsOf(page, true);
    const saved = await ev<boolean>(page, `const api = await import('/src/api/persistance/projects.ts'); const d = await api.ProjectsApi.save(w.LProject.getProject()); return !!d;`, undefined, 1500);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await openModel(page);
    await page.waitForTimeout(SETTLE_MS);
    await openPanel(page);
    const stored = await invariantsOf(page, false);
    const bare = await walk();
    const rewritten = Object.entries(written).filter(([, v]) => v.after !== v.before).map(([k]) => k);
    const asTyped = Object.entries(written).every(([k, v]) => stored[k]?.after === v.after);
    const firstDiff = bare.findIndex((s, i) => JSON.stringify(s) !== JSON.stringify(canonical[i]));
    meas('bare names: written', written);
    meas('bare names: the self. run', canonical.map((s) => [s.press, s.ok, s.trace, s.status, s.hits.join(), s.halt, s.inst]));
    meas('bare names: first divergence', firstDiff < 0 ? null : { step: firstDiff, canonical: canonical[firstDiff], bare: bare[firstDiff] });
    check('bare names (R-DCN-54): every invariant written without self., saved, reloaded: stored as typed, the same run as the self. form, press by press',
        saved && rewritten.length > 0 && asTyped && canonical.length === presses.length && canonical.every((s) => s.ok && s.trace !== null)
        && JSON.stringify(bare) === JSON.stringify(canonical),
        { saved, rewritten, asTyped, presses: presses.length, firstDiff });
    return { written, stored };
}

/**
 * P-2026-11-30-1350: an invariant edited through its row in «DCN class diagram», on the object page: the text the input
 * opens on, the text typed (no `self.`), what Enter stores; then back to the object viewpoint the export opens in.
 * Copied in dcn-crossing-probe.ts.
 */
async function editInvariantRow(page: Page, name: string, typed: string, objectVp: string) {
    // The run inspector, left open by the checks before, can cover the node: closed first (a view; the run is kept).
    const closeInspector = page.locator('[role="dialog"][aria-label="Run inspector"] button[aria-label="Close the inspector"]').filter({ visible: true }).first();
    const inspectorClosed = (await closeInspector.count()) > 0;
    if (inspectorClosed) { await closeInspector.click(); await page.waitForTimeout(300); }
    await pickViewpoint(page, VP);
    const chipIn = await syntaxNow(page);
    await fitFlow(page, [name]);
    const node = (await geom(page)).find((n) => n.name === name);
    const span = node ? page.locator(`${ACTIVE} .react-flow__node[data-id="${node.vertex}"] .ir-row`, { hasText: /^inv:/ }).locator('.ir-row__value--editable').first() : null;
    let seed: string | null = null;
    if (span && await span.count()) {
        await span.dblclick();
        const input = page.locator(`${ACTIVE} .react-flow__node[data-id="${node!.vertex}"] input.ir-row__input`).first();
        seed = await input.inputValue({ timeout: 3000 }).catch(() => null);
        if (seed !== null) { await input.fill(typed); await input.press('Enter'); await page.waitForTimeout(800); }
    }
    const storedNow = (await modelOf(page)).invariants[name] ?? null;
    const rowNow = (await geom(page)).find((n) => n.name === name)?.inv?.spans ?? null;
    await pickViewpoint(page, objectVp);
    return { inspectorClosed, chip: chipIn, seed, typed, storedNow, rowNow, back: await syntaxNow(page) };
}

const browser = await chromium.launch();
try {
    const { page, errors } = await openPage(browser);
    await page.setViewportSize({ width: 2560, height: 1600 });
    await page.context().addInitScript(() => { localStorage.setItem('jjodel_welcome_3_1_1_seen', '1'); localStorage.setItem('jjodel_welcome_3_2_seen', '1'); });
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await page.waitForTimeout(6000);
    const imp = await ev<{ id: string | null }>(page, `
        const api = await import('/src/api/persistance/projects.ts');
        const list = () => JSON.parse(localStorage.getItem('projects') || '[]');
        const before = list().length; await api.ProjectsApi.importFromText(a);
        for (let i = 0; i < 75 && list().length <= before; i++) await new Promise((r) => setTimeout(r, 200));
        const l = list(); return { id: l.length > before ? l[l.length - 1].id : null };`, readFileSync(FILE, 'utf8'), 0);
    meas('import', { file: FILE, ...imp });
    if (!imp.id) throw new Error('import failed');
    await page.goto(`${URL}/#/project?id=${imp.id}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await openModel(page);
    await setTheme(page, 'light');
    meas('first painted frame', 'not asserted: the partition-fix gate (partition-first-frame.ts, R-GV-21) is not on this trunk; the jump is known');
    const model = await modelOf(page);
    meas('model', model);
    const active = await chip(page);
    check('A-1 the export opens in DCN class diagram, ontoLevel class', /DCN class diagram/.test(active ?? '') && model.level === 'class', { chip: active, level: model.level });

    await fitFlow(page);
    await page.waitForTimeout(SETTLE_MS);
    const rest = await geom(page);
    meas('rest nodes', rest.map((n) => [n.name, n.mc, r1(n.x), r1(n.y), n.w, n.h]));

    // K-1 census.
    const per: Record<string, string[]> = {};
    for (const n of rest) (per[n.mc] ??= []).push(n.name);
    const counts = Object.fromEntries(Object.keys(EXPECTED).map((mc) => [mc, per[mc]?.length ?? 0]));
    const once = Object.keys(EXPECTED).every((mc) => new Set(per[mc] ?? []).size === (per[mc] ?? []).length);
    const others = Object.keys(per).filter((mc) => !(mc in EXPECTED) && !UML_TYPES.has(mc));
    check('K-1 census: 7 static classes, 1 enumeration, 2 viewpoints, 7 dynamic classes, 3 coherence constraints, each once; no other metaclass but the UML types',
        JSON.stringify(counts) === JSON.stringify(EXPECTED) && once && others.length === 0
        && Object.keys(EXPECTED).every((mc) => (model.count[mc] ?? 0) === EXPECTED[mc]),
        { counts, model: Object.fromEntries(Object.keys(EXPECTED).map((mc) => [mc, model.count[mc] ?? 0])), others: Object.fromEntries(others.map((mc) => [mc, per[mc]])),
            types: Object.fromEntries([...UML_TYPES].map((mc) => [mc, per[mc] ?? []])) });

    // K-2, K-3 at rest.
    const cRest = containment(rest, model.structure);
    check('K-2 at rest: every dynamic class inside its viewpoint, no viewpoint over its class (spec §8)', cRest.ok, cRest);
    const oRest = overlaps(rest, model.structure);
    check('K-3 at rest: no two sibling boxes overlap, the viewpoints among them; no node over a class box (spec §8)', oRest.ok, oRest);

    // K-4 invariants and widths. Padding and border: what a dynamic class adds around an invariant row below the cap, measured
    // in the DOM (node width minus row width), the smallest over those classes; the CSS sum misses the border the shape draws.
    const dcs = rest.filter((n) => n.mc === 'DynamicClass');
    const uncapped = dcs.filter((n) => n.inv && n.inv.w < MAX_W - tol).map((n) => n.w - n.inv!.w);
    const chrome = uncapped.length ? Math.min(...uncapped) : Math.max(0, ...dcs.map((n) => n.chrome));
    const inv = dcs.map((n) => {
        // P-2026-11-29-0850: the row paints the stored text without its `self.` prefixes (omitSelf on the value piece).
        const want = norm(shortInv(model.invariants[n.name] ?? ''));
        const shown = n.inv ? norm(n.inv.spans.slice(1).join(' ')) : '';
        return { name: n.name, full: !!n.inv && want.length > 0 && shown === want, lead: n.inv?.spans[0] ?? null, rowW: n.inv?.w ?? null,
            w: n.w, limit: r1(MAX_W + chrome), ok: !!n.inv && n.w <= MAX_W + chrome + tol && n.inv.w <= MAX_W + tol && n.inv.spans[0] === 'inv:',
            ...(shown === want ? {} : { shown: shown.slice(0, 200), want: want.slice(0, 200) }) };
    });
    meas('dynamic class padding and border', { chrome: r1(chrome), cssChrome: dcs.map((n) => [n.name, r1(n.chrome)]) });
    check('K-4 every invariant in full in the DOM, `inv:` with no trailing space, every dynamic class at most 480 px plus padding and border wide',
        inv.length === 7 && inv.every((r) => r.full && r.ok), { chrome: r1(chrome), inv });

    // K-5 property strings.
    const band = (n: string) => rest.find((x) => x.name === n)?.header ?? null;
    const bands = { Mode: band('Mode'), Alert: band('Alert') };
    check('K-5 Mode reads {complete, overlapping}, Alert {complete, disjoint}',
        JSON.stringify(bands) === JSON.stringify({ Mode: ['Mode', '{complete, overlapping}'], Alert: ['Alert', '{complete, disjoint}'] }), { bands, flags: model.flags });

    // K-6 no run card.
    const cards = await page.locator(`${ACTIVE} [class*="sim-node-run"], ${ACTIVE} [data-sim-dcn]`).count();
    check('K-6 zero SimNodeRunState cards', cards === 0, { cards });

    // K-7 no box clips its own text: every own label and row of a node lies inside it.
    const spill = rest.flatMap((n) => [...n.labels, ...n.rows].filter((q) => !inside(q, box(n))).map((q) => ({ node: n.name, text: q.t.slice(0, 60),
        at: [r1(q.x0 - n.x), r1(q.y0 - n.y), r1(q.x1 - n.x), r1(q.y1 - n.y)], box: [n.w, n.h] })));
    check('K-7 every own label and row of a node lies inside the node', spill.length === 0, { spill: spill.slice(0, 20), count: spill.length });

    // K-8 no edge crosses a box that is not one of its ends; K-9 the viewpoint edges (spec §8).
    const es = await edgesOf(page);
    meas('edges', es.map((e) => [e.srcName, e.tgtName, e.ref, e.srcEnd, e.tgtEnd, e.label, e.paths.length]));
    const cross = crossings(es, rest, model.structure);
    check('K-8 no edge path crosses a node box other than its two ends, sampled every 2 px', cross.ok, cross);
    const vpe = viewpointEdges(es, rest, model.structure);
    check('K-9 each viewpoint has exactly one edge to its static class: solid, no label, hollowTriangleBar at the class, off the band', vpe.ok, vpe);
    meas('viewpoint edges in the flow store (handles, end nodes as the handle choice reads them)', await page.evaluate(([root, ids]) => {
        const rf = document.querySelector(root as string) as any;
        const key = rf && Object.keys(rf).find((k) => k.startsWith('__reactFiber$'));
        let f = key && rf[key]; let st: any = null;
        for (let i = 0; f && i < 80 && !st; i++, f = f.return) { const v = f.memoizedProps && f.memoizedProps.value; if (v && typeof v.getState === 'function' && v.getState().panZoom) st = v; }
        if (!st) return null;
        const s = st.getState(); const idl = (window as any).store.getState().idlookup;
        const node = (id: string) => { const n = (s.nodes as any[]).find((m) => m.id === id); const i = s.nodeLookup?.get?.(id);
            return n && { name: idl[idl[id]?.model]?.name, pos: n.position, w: n.width, h: n.height, measured: n.measured, style: n.style && { w: n.style.width, h: n.style.height },
                parentId: n.parentId ?? null, type: n.type, abs: i?.internals?.positionAbsolute }; };
        return (ids as string[]).map((id) => { const e = (s.edges as any[]).find((m) => m.id === id);
            return e && { sh: e.sourceHandle, th: e.targetHandle, type: e.type, src: node(e.source), tgt: node(e.target) }; });
    }, [ACTIVE, es.filter((e) => e.srcEnd === 'hollowTriangleBar' || e.tgtEnd === 'hollowTriangleBar').map((e) => e.id)] as const));

    // K-10 the two marks of the crops of P-2026-11-28-0310: the range row's visibility; the ψ rows measured.
    const rowsOf = (mc: string) => rest.filter((n) => n.mc === mc).flatMap((n) => n.rows.map((r) => ({ node: n.name, t: norm(r.t) })));
    const ranges = [...rowsOf('StaticClass'), ...rowsOf('DynamicClass')].filter((r) => /\[\s*-?\d+\s*\.\.\s*-?\d+\s*\]/.test(r.t) && !/\(/.test(r.t));
    check('K-10 every range row starts with its visibility symbol', ranges.length >= 3 && ranges.every((r) => /^[+\-#~] /.test(r.t)), { ranges });
    // K-11 the rows whose segments run together (R-GV-23): the text, what paints, and no space between the spans.
    const RUN_ROWS = ['ψ: persistence(self.battery < 20, 10)', 'ψ: response(self.battery < 20, self.speed == 0, 15)',
        '+ battery : Integer [0..100]', '+ chargeRate : Integer [0..10] = 1'];
    const run = await page.evaluate(([root, want]) => (want as string[]).map((t) => {
        const r = Array.from(document.querySelectorAll(`${root} .ir-row`)).find((q) => q.textContent === t) as HTMLElement | undefined;
        if (!r) return { t, found: false };
        const spans = Array.from(r.children) as HTMLElement[];
        const bx = spans.map((q) => q.getBoundingClientRect());
        const between = bx.slice(1).map((b, i) => Math.round((b.left - bx[i].right) * 10) / 10);
        return { t, found: true, painted: spans.map((q) => q.innerText).join(''), gap: getComputedStyle(r).columnGap, between, cls: r.className };
    }), [ACTIVE, RUN_ROWS] as const);
    check('K-11 the ψ and range rows read their literals\' spacing: textContent and painted text equal, column gap 0, no space between spans',
        run.every((r: any) => r.found && r.painted === r.t && r.gap === '0px' && r.between.every((d: number) => Math.abs(d) <= 0.5)), run);

    // K-12 (P-2026-11-29-0850, P-2026-11-30-1350) the `inv:` and φ rows without `self.`, the model keeping it; a double click on
    // Empty's value opens the input on the painted text (dropping `self.` keeps its meaning), Escape closes it with nothing written.
    const invRows = dcs.map((n) => ({ name: n.name, row: n.inv ? norm(n.inv.spans.join(' ')) : null, stored: model.invariants[n.name] ?? '' }));
    const phiRows = await page.evaluate((root) => Array.from(document.querySelectorAll(`${root} .ir-row`))
        .map((q) => (q.textContent ?? '').replace(/\s+/g, ' ').trim()).filter((t) => t.startsWith('φ:')), ACTIVE);
    const pointwise = await ev<string[]>(page, `const idl = w.store.getState().idlookup; const out = [];
        for (const k of Object.keys(idl)) { const o = idl[k]; if (!o || !/Object$/.test(String(o.className)) || !idl[o.instanceof] || idl[o.instanceof].name !== 'CoherenceConstraint') continue;
            const l = w.LPointerTargetable.fromPointer(k); if (l.$pointwise && l.$pointwise.value) out.push(String(l.$pointwise.value)); }
        return out;`, undefined, 0);
    const empty = dcs.find((n) => n.name === 'Empty');
    const valueSpan = empty ? page.locator(`${ACTIVE} .react-flow__node[data-id="${empty.vertex}"] .ir-row`, { hasText: /^inv:/ }).locator('.ir-row__value--editable').first() : null;
    let seed: string | null = null, openAfterEscape = -1;
    if (valueSpan && await valueSpan.count()) {
        await valueSpan.dblclick();
        const input = page.locator(`${ACTIVE} .react-flow__node[data-id="${empty!.vertex}"] input.ir-row__input`).first();
        seed = await input.inputValue({ timeout: 3000 }).catch(() => null);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
        openAfterEscape = await page.locator(`${ACTIVE} input.ir-row__input`).count();
    }
    const afterEdit = await modelOf(page);
    const emptyAfter = (await geom(page)).find((n) => n.name === 'Empty');
    check('K-12 no `inv:` or φ row contains `self.`, Empty reads `inv: battery == 0`, φ reads `φ: speed <= vmax`, every stored text keeps `self.`; the inline edit opens on `battery == 0`, Escape writes nothing',
        invRows.length === 7 && invRows.every((r) => r.row !== null && !r.row.includes('self.') && r.stored.includes('self.'))
        && norm(empty?.inv?.spans.join(' ') ?? '') === 'inv: battery == 0' && model.invariants['Empty'] === 'self.battery == 0'
        && JSON.stringify(phiRows) === JSON.stringify(['φ: speed <= vmax']) && JSON.stringify(pointwise) === JSON.stringify(['self.speed <= self.vmax'])
        && seed === 'battery == 0' && openAfterEscape === 0 && afterEdit.invariants['Empty'] === 'self.battery == 0'
        && norm(emptyAfter?.inv?.spans.join(' ') ?? '') === 'inv: battery == 0',
        { invRows, phiRows, pointwise, seed, openAfterEscape, storedAfter: afterEdit.invariants['Empty'], rowAfter: emptyAfter?.inv?.spans ?? null });

    // Crops at rest, light theme, viewport fitted.
    const st = model.structure;
    const family = (sc: string) => [sc, ...Object.entries(st[sc] ?? {}).flatMap(([vp, cs]) => [vp, ...cs])];
    await crop(page, family('Drone'), '1-drone-mode.png');
    await crop(page, family('WeatherAssessmentUnit'), '2-wau-alert.png');
    await crop(page, rest.filter((n) => n.mc === 'CoherenceConstraint').map((n) => n.name), '3-coherence.png');
    await crop(page, [], '4-whole-class-level.png');
    await crop(page, [...rest.filter((n) => n.mc === 'CoherenceConstraint').map((n) => n.name), 'Drone', 'Charging'], '1-coherence-and-ranges.png');
    await crop(page, ['Mode'], '5-mode-viewpoint.png');

    // D-1 drag Mode on its name label in the band, the viewport fitted to it and its class.
    const vpFamily = (vp: string) => [vp, ...Object.values(st).flatMap((vps) => vps[vp] ?? [])];
    const zoom = (await fitFlow(page, family('Drone'))) ?? 1;
    const before = await geom(page);
    const d0 = before.find((n) => n.name === 'Mode')!;
    const nameLbl = page.locator(`${ACTIVE} .react-flow__node[data-id="${d0.vertex}"] .ir-header-band .ir-label`, { hasText: /^Mode$/ }).first();
    const lb = await nameLbl.boundingBox();
    const DX = -100, DY = -60;
    if (lb) {
        const sx = lb.x + lb.width / 2, sy = lb.y + lb.height / 2;
        await page.mouse.move(sx, sy); await page.mouse.down();
        for (let i = 1; i <= 10; i++) await page.mouse.move(sx + (DX * zoom * i) / 10, sy + (DY * zoom * i) / 10, { steps: 2 });
        await page.mouse.up();
    }
    await page.waitForTimeout(SETTLE_MS);
    await fitFlow(page);
    await page.waitForTimeout(1500);
    const dragged = await geom(page);
    const moved = vpFamily('Mode').map((n) => { const a = before.find((x) => x.name === n), b = dragged.find((x) => x.name === n);
        return { n, dx: a && b ? r1(b.x - a.x) : null, dy: a && b ? r1(b.y - a.y) : null }; });
    const cDrag = containment(dragged, st);
    const dronePos = dragged.find((n) => n.name === 'Mode');
    const droneStill = (() => { const a = before.find((x) => x.name === 'Drone'), b = dragged.find((x) => x.name === 'Drone'); return !!a && !!b && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1; })();
    check('D-1 after a drag of Mode fitted to it: Mode moved and its dynamic classes with it by the same delta, Drone stayed, containment holds',
        !!lb && cDrag.ok && droneStill && Math.abs(moved[0].dx ?? 0) + Math.abs(moved[0].dy ?? 0) > 20
        && moved.every((m) => m.dx !== null && Math.abs(m.dx - moved[0].dx!) <= 1 && Math.abs((m.dy ?? 0) - (moved[0].dy ?? 0)) <= 1), { zoom, label: lb, gesture: [DX, DY], moved, droneStill, containment: cDrag });

    // R-1 save, then a real reload.
    const saved = await ev<boolean>(page, `const api = await import('/src/api/persistance/projects.ts'); const d = await api.ProjectsApi.save(w.LProject.getProject()); return !!d;`, undefined, 1500);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await openModel(page);
    const chipAfter = await chip(page);
    await fitFlow(page);
    await page.waitForTimeout(SETTLE_MS);
    const reloaded = await geom(page);
    const cReload = containment(reloaded, st);
    const droneAfter = reloaded.find((n) => n.name === 'Mode');
    check('R-1 after a save and a real reload: the tab on DCN class diagram, Mode where it was dropped, containment holds',
        saved && /DCN class diagram/.test(chipAfter ?? '') && !!droneAfter && !!dronePos && Math.abs(droneAfter.x - dronePos.x) <= 1 && Math.abs(droneAfter.y - dronePos.y) <= 1 && cReload.ok,
        { saved, chip: chipAfter, dropped: dronePos && [r1(dronePos.x), r1(dronePos.y)], after: droneAfter && [r1(droneAfter.x), r1(droneAfter.y)], containment: cReload });
    meas('page errors', errors.slice(0, 8));

    // Bare names on the object level, a page of its own: a hash navigation in the same document keeps this project loaded.
    await page.close();
    const second = await openPage(browser);
    const page2 = second.page;
    await page2.setViewportSize({ width: 1800, height: 1100 });
    await page2.context().addInitScript(() => { localStorage.setItem('jjodel_welcome_3_1_1_seen', '1'); localStorage.setItem('jjodel_welcome_3_2_seen', '1'); });
    await importFile(page2, OBJECTS);
    await openModel(page2);
    await setTheme(page2, 'light');
    await page2.waitForTimeout(SETTLE_MS);
    const mid = await ev<string>(page2, `return w.LProject.getProject().models.find((x) => !x.isMetamodel).id;`, undefined, 0);
    await openPanel(page2);
    // K-12b (P-2026-11-30-1350): Empty's invariant written through its row, between the `self.` walk and the model writes.
    let rowEdit: Awaited<ReturnType<typeof editInvariantRow>> | null = null;
    const objectVp = await syntaxNow(page2);
    const trip = await bareRoundTrip(page2, mid, ['dji', 'wau1'], [...Array(20).fill(TICK), /^dji\.takeOff\(/, TICK, TICK, TICK],
        async () => { rowEdit = await editInvariantRow(page2, 'Empty', 'battery==0', OBJECT_VP); });
    const re = rowEdit as Awaited<ReturnType<typeof editInvariantRow>> | null;
    check('K-12b on the object page, in DCN class diagram: a double click on Empty opens `battery == 0`; `battery==0` typed and Enter store it as typed (no self. put back), the row reads it; back on UML object diagram; after the save and the reload still as typed (the run: the bare-names check)',
        !!re && re.chip === `Syntax: ${VP}` && re.seed === 'battery == 0' && re.storedNow === 'battery==0'
        && norm((re.rowNow ?? []).join(' ')) === 'inv: battery==0' && objectVp === `Syntax: ${OBJECT_VP}` && re.back === `Syntax: ${OBJECT_VP}`
        && trip.written['Empty']?.before === 'battery==0' && trip.stored['Empty']?.after === 'battery==0',
        { rowEdit: re, objectVp, written: trip.written['Empty'] ?? null, reloaded: trip.stored['Empty'] ?? null });
    meas('page errors (object level)', second.errors.slice(0, 8));
} catch (e) {
    check('the probe ran to its end', false, String(e));
} finally {
    await browser.close();
}
console.log(`DONE pass=${pass} fail=${fail}`);
process.exit(fail === 0 ? 0 : 1);
