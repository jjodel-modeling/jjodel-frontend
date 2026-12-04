/**
 * dcn-crossing-probe (P-2026-11-28-1655, P-2026-11-28-2025): the acceptance of the second DCN example, the traffic-light intersection of
 * docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md (§2-§5 as amended by §7), on the two exports of
 * dcn-crossing-fixture (`dcn-crossing.jjodel`, `dcn-crossing-objects.jjodel`), imported into the real app on its own dev
 * server. Checks are numbered C-1.. in the order they run, each PASS, FAIL or KNOWN (an engine finding reported, not fixed
 * here; it does not fail the run), and the last line reads `n/m`.
 *
 *   - Well-formedness: W1..W6 report nothing on the metamodel (dcnInputOf + checkDcnWellFormedness), one check per rule.
 *   - Class diagram: the acceptance K-1..K-11 of dcn-class-viewpoint-probe.ts applied to the crossing (census, containment,
 *     overlaps, invariants in full, property strings, no run card, no text clipped, no edge crossing a box, one
 *     hollowTriangleBar edge per viewpoint, range rows with their visibility, the ψ and range rows' spacing); K-7b no title
 *     under a compartment; K-12 no two edge labels overlap and the creation class's entry mark inside its viewpoint frame;
 *     K-13 (P-2026-11-29-0850, P-2026-11-30-1350) no `inv:` row and no φ row contains `self.`, the model keeping it, φ1 reads
 *     `φ: not (ns.color == 'G' and ew.color == 'G')`; a double click on Red's value opens `color == 'R'`, Escape writes
 *     nothing. The ψ rows print through row views, not a value piece, and keep `self.` (K-11).
 *   - Normal run (the object export, the Simulation panel): per light ns, ew, ns, ew a switch, 10 ticks, a switch,
 *     3 ticks, a switch, with a few arrivals kept under 6; both lights through R, G, Y twice; φ1, ψ1, ψ3 never hit;
 *     Demand unclassified throughout and the run never halts.
 *   - ψ2 hit: ns.switch, 6 ew.arrive, 20 ticks; the hit of servedQueue@ew and its step.
 *   - ψ3 (spec §7.6, fault is an event): ns.switch, Tick, ns.breakDown(), Tick, ns.switch in the run: the faulty green
 *     light leaves green within 2 steps with a switch, no ψ3 hit; ns.switch, ns.breakDown(), 3 ticks with the light kept
 *     green is a ψ3 hit (the constraint is live).
 *   - Scenario round trip: the ψ2 run saved as a scenario (the inspector's «Save as scenario»), replayed once before the
 *     reload, the project saved, the page reloaded, the scenario replayed: the same hit at the same step. The replay reads
 *     the press's own candidates (P-2026-11-29-0920); the persistence half is its own check.
 *   - Bare names (P-2026-11-29-1810, R-DCN-54): every invariant written without `self.`, saved, reloaded: stored as typed,
 *     and a walk of ten presses gives the same run as the `self.` form, press by press; K-13b (P-2026-11-30-1350) Red's
 *     written through its row in «DCN class diagram» (the input opens on `color == 'R'`, `color=='R'` typed, Enter), the
 *     others through the model: stored as typed before and after the reload.
 *   - φ1 demo, last, in memory only (never saved, never exported): W2 fires on a class test of the opposite light (the
 *     control of the W checks), then Red.switch without the opposite-red guard, and φ1 hits.
 * Crops, light theme: 1-class-diagram, 1c-coherence (the φ and ψ rows, P-2026-11-30-1350), 2-objects-green (normal run,
 * one light green), 3-psi2-hit (the hit line and the inspector's watch rows).
 *
 * Run:  node frontend/scripts/lane-run.mjs probe ~/jjodel-w-crossing frontend/scripts/probe/dcn-crossing-probe.ts \
 *         --port 3187 --id P-2026-11-28-2025
 * Env:  DCN_EXPORT          the class-level export (default ~/jjodel-demo-exports/dcn/dcn-crossing.jjodel)
 *       DCN_OBJECTS_EXPORT  the object-level export (default ~/jjodel-demo-exports/dcn/dcn-crossing-objects.jjodel)
 *       DCN_CROPS           the crops directory (default ~/.jjodel-lanes/P-2026-11-28-2025/crops)
 *       DCN_SEED            the seed of Reset (default 4242)
 */
import { chromium, type Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';

const URL = (process.env.PROBE_URL || 'http://localhost:3187/').replace(/\/$/, '');
if (/:(3000|3001|3003|3005)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3005');
const FILE = process.env.DCN_EXPORT || `${homedir()}/jjodel-demo-exports/dcn/dcn-crossing.jjodel`;
const OBJECTS = process.env.DCN_OBJECTS_EXPORT || `${homedir()}/jjodel-demo-exports/dcn/dcn-crossing-objects.jjodel`;
for (const [file, env] of [[FILE, 'DCN_EXPORT'], [OBJECTS, 'DCN_OBJECTS_EXPORT']]) {
    if (!existsSync(file)) { console.error(`missing DCN export: ${file} (set ${env} to its path)`); process.exit(2); }
}
const CROPS = (process.env.DCN_CROPS || `${homedir()}/.jjodel-lanes/P-2026-11-28-2025/crops`).replace(/\/$/, '');
const SEED = Number(process.env.DCN_SEED || 4242);
mkdirSync(CROPS, { recursive: true });
// The BPMN module writes into its GV_OUT at load: kept out of the tree.
process.env.GV_OUT = '/tmp/P-2026-11-28-1655-gv';
const { ev, openPage, pickViewpoint } = await import('./bpmn-lanes-fixture.ts');
const { setTheme, SETTLE_MS } = await import('../smoke/states.ts');

const VP = 'DCN class diagram';
/** The viewpoint the object export opens in (dcn-crossing-fixture.ts VP_OBJECT). */
const OBJECT_VP = 'UML object diagram';
const MAX_W = 480;
const ACTIVE = '.dock-tabpane-active .react-flow';
const EXPECTED: Record<string, number> = { StaticClass: 2, Enumeration: 1, Viewpoint: 3, DynamicClass: 6, CoherenceConstraint: 4 };
/** The types `UML class diagram` draws besides those above (CLASS_VIEWS). */
const UML_TYPES = new Set(['Class', 'PrimitiveType', 'DataType']);

let pass = 0, fail = 0, known = 0, n = 0;
const table: string[] = [];
/** `knownFailing`: an engine finding reported, not fixed in this lane; its failure prints KNOWN and does not fail the run. */
const check = (name: string, ok: boolean, detail: unknown, knownFailing = false) => {
    const verdict = ok ? 'PASS' : knownFailing ? 'KNOWN' : 'FAIL';
    if (ok) pass++; else if (knownFailing) known++; else fail++;
    const id = `C-${++n}`;
    table.push(`${id} ${verdict} ${name.slice(0, 110)}`);
    console.log(`${verdict}  ${id} ${name}  ${JSON.stringify(detail ?? null).slice(0, 3000)}`);
};
const meas = (name: string, v: unknown) => console.log(`MEAS  ${name}  ${JSON.stringify(v ?? null).slice(0, 4000)}`);

// ── Class diagram helpers, copied from dcn-class-viewpoint-probe.ts ──────────────────────────────────────────────────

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
async function fitFlow(page: Page, names: string[] = [], pad = 40, below = 0) {
    const z = await page.evaluate(async ([root, ns, p, b]) => {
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
        // `below`: room under the lowest node, in flow units, for what hangs under it (the run cards, the panel chips).
        const x1 = Math.max(...nodes.map((n) => n.position.x + wOf(n))), y1 = Math.max(...nodes.map((n) => n.position.y + hOf(n))) + (b as number);
        const pr = (rf as HTMLElement).getBoundingClientRect(); let vw = s.width;
        for (let x = pr.right - 2; x > pr.left + 40; x -= 8) { const hit = document.elementFromPoint(x, pr.top + pr.height / 2);
            if (hit && (rf as HTMLElement).contains(hit)) { vw = Math.min(s.width, x - pr.left + 2); break; } }
        const zoom = Math.min(1, vw / (x1 - x0 + 2 * (p as number)), s.height / (y1 - y0 + 2 * (p as number)));
        await s.panZoom.setViewport({ x: vw / 2 - ((x0 + x1) / 2) * zoom, y: s.height / 2 - ((y0 + y1) / 2) * zoom, zoom });
        return zoom;
    }, [ACTIVE, names, pad, below] as const);
    await page.waitForTimeout(1200);
    return z;
}

const tol = 0.5;
const box = (g: G): R => ({ x0: g.x, y0: g.y, x1: g.x + g.w, y1: g.y + g.h });
const overlap = (a: R, b: R) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > tol && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > tol;
const inside = (a: R, b: R) => a.x0 >= b.x0 - tol && a.y0 >= b.y0 - tol && a.x1 <= b.x1 + tol && a.y1 <= b.y1 + tol;
const r1 = (v: number) => Math.round(v * 10) / 10;
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
/** P-2026-11-29-0850: the stored invariant as the `inv:` row paints it (`omitSelf`), every `self.` prefix removed. A regex of
 *  the probe's own, not the app's omitSelf.ts: no invariant of this fixture holds a `self.` inside a string literal. */
const shortInv = (s: string) => s.replace(/(^|[^A-Za-z0-9_.])self\.(?=[A-Za-z0-9_])/g, '$1');

function containment(g: G[], st: Record<string, Record<string, string[]>>) {
    const by = (nm: string) => g.find((x) => x.name === nm);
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

function overlaps(g: G[], st: Record<string, Record<string, string[]>>) {
    const parent: Record<string, string> = {};
    for (const vps of Object.values(st)) for (const [vp, cs] of Object.entries(vps)) for (const c of cs) parent[c] = vp;
    const siblings: string[] = []; const intruders: string[] = [];
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
        const a = g[i], b = g[j];
        if ((parent[a.name] ?? null) === (parent[b.name] ?? null) && overlap(box(a), box(b))) siblings.push(`${a.name}/${b.name}`);
    }
    for (const s of g.filter((x) => x.mc === 'StaticClass')) for (const x of g) {
        if (x !== s && overlap(box(x), box(s))) intruders.push(`${x.name} over ${s.name}`);
    }
    return { ok: siblings.length === 0 && intruders.length === 0, siblings, intruders };
}

type E = { id: string; src: string; tgt: string; srcName: string; tgtName: string; srcEnd: unknown; tgtEnd: unknown; dash: unknown; label: string;
    ref: unknown; paths: Array<Array<[number, number]>> };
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
            .map((p) => { const len = p.getTotalLength(); const out: Array<[number, number]> = [];
                for (let l = 0; l <= len; l += 2) { const q = p.getPointAtLength(l); out.push([q.x, q.y]); }
                return out; });
        const lbl = Array.from(g.querySelectorAll('text, .react-flow__edge-text')).map((t) => (t.textContent ?? '').trim()).filter(Boolean).join(' ');
        const htmlLbl = Array.from(document.querySelectorAll(`${root} .react-flow__edgelabel-renderer [data-edge-id="${CSS.escape(e.id)}"], ${root} .react-flow__edgelabel-renderer .edge-label-${CSS.escape(e.id)}`))
            .map((t) => (t.textContent ?? '').trim()).filter(Boolean).join(' ');
        return [{ id: e.id, src: e.source, tgt: e.target, srcName: nameOf(e.source), tgtName: nameOf(e.target),
            srcEnd: e.data?.irSourceTermination ?? null, tgtEnd: e.data?.irTargetTermination ?? null, dash: e.data?.irStrokeDasharray ?? null,
            label: [lbl, htmlLbl, e.data?.irLabelAlwaysVisible ? String(e.data?.irLabelText ?? '') : ''].filter(Boolean).join(' '), ref: e.data?.referenceName ?? null, paths }];
    });
}, ACTIVE) as Promise<E[]>;

function crossings(es: E[], g: G[], st: Record<string, Record<string, string[]>>) {
    const parent: Record<string, string> = {};
    for (const vps of Object.values(st)) for (const [vp, cs] of Object.entries(vps)) for (const c of cs) parent[c] = vp;
    const chain = (nm: string) => { const out = [nm]; let p = nm; while (parent[p]) { p = parent[p]; out.push(p); } return out; };
    const IN = 1.5;
    const bad: Array<{ edge: string; crosses: string; points: number; first: [number, number] }> = [];
    for (const e of es) {
        const free = new Set([...chain(e.srcName), ...chain(e.tgtName)]);
        for (const x of g) {
            if (free.has(x.name)) continue;
            const pts = e.paths.flat().filter(([px, py]) => px > x.x + IN && px < x.x + x.w - IN && py > x.y + IN && py < x.y + x.h - IN);
            if (pts.length) bad.push({ edge: `${e.srcName}->${e.tgtName}${e.ref ? ` (${e.ref})` : ''}`, crosses: x.name, points: pts.length, first: [r1(pts[0][0]), r1(pts[0][1])] });
        }
    }
    return { ok: bad.length === 0 && es.length > 0, edges: es.length, sampled: es.reduce((s, e) => s + e.paths.flat().length, 0), bad };
}

const BAND = 24;
function viewpointEdges(es: E[], g: G[], st: Record<string, Record<string, string[]>>) {
    const rows: Array<Record<string, unknown>> = []; let ok = true;
    for (const [sc, vps] of Object.entries(st)) for (const vp of Object.keys(vps)) {
        const v = g.find((x) => x.name === vp);
        const mine = es.filter((e) => (e.srcName === sc && e.tgtName === vp) || (e.srcName === vp && e.tgtName === sc));
        const e = mine[0];
        const classEnd = e ? (e.srcName === sc ? e.srcEnd : e.tgtEnd) : null, vpEnd = e ? (e.srcName === sc ? e.tgtEnd : e.srcEnd) : null;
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
    for (const x of g.filter((m) => names.length === 0 || names.includes(m.name))) {
        const bb = await page.locator(`${ACTIVE} .react-flow__node[data-id="${x.vertex}"]`).first().boundingBox(); if (!bb) continue;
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
    return ev<{ id: string; mm: string | null }>(page, `let p = w.LProject.getProject(); let m = p && p.models.find((x) => !x.isMetamodel);
        for (let i = 0; i < 60 && !m; i++) { await new Promise((r) => setTimeout(r, 500)); p = w.LProject.getProject(); m = p && p.models.find((x) => !x.isMetamodel); }
        if (!m) throw new Error('no M1 model in the project');
        const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(w.LPointerTargetable.fromPointer(m.id));
        return { id: m.id, mm: (p.metamodels[0] && p.metamodels[0].id) || null };`, undefined, 6000);
}
const chip = (page: Page) => page.locator('.dock-tabpane-active button.syntax-chip').first().textContent().catch(() => null);
/** The syntax the active pane shows, `Syntax: <label>` (P-2026-11-30-1350): the chip's aria-label; its textContent stacks
 *  every label the chip can read, so a test on it matches whatever is shown. */
const syntaxNow = (page: Page) => page.locator('.dock-tabpane-active button.syntax-chip').first().getAttribute('aria-label').catch(() => null);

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

// ── Run helpers (dcn-drone-run.ts) ───────────────────────────────────────────────────────────────────────────────────

const panel = (page: Page) => page.locator('.sim-panel--open').filter({ visible: true }).first();
type PanelState = { chips: string[]; pill: string | null; line: string | null; inputs: Array<{ text: string; on: boolean }>; hit: string | null; hasReset: boolean };
const readPanel = (page: Page): Promise<PanelState> => page.evaluate(() => {
    const p = [...document.querySelectorAll('.sim-panel--open')].find((e) => (e as HTMLElement).offsetParent !== null);
    const txt = (e: Element | null | undefined) => (e ? (e.textContent ?? '').trim() : null);
    return {
        chips: [...(p?.querySelectorAll('.sim-panel__chips .sim-panel__marking-chip') ?? [])].map((e) => (e.textContent ?? '').trim()),
        pill: txt(p?.querySelector('.sim-panel__status-pill')),
        line: txt(p?.querySelector('.sim-panel__status-line')),
        inputs: [...(p?.querySelectorAll('.sim-panel__events .sim-panel__event') ?? [])]
            .map((e) => ({ text: (e.textContent ?? '').trim(), on: !(e as HTMLButtonElement).disabled })),
        hit: txt(p?.querySelector('.sim-panel__hint--error.sim-panel__hint--line, .sim-panel__hint--warning.sim-panel__hint--line')),
        hasReset: !!p?.querySelector('.sim-panel__btn[title="Reset"]'),
    };
});

type RunRead = {
    trace: number | null; status: string | null; hits: string[];
    lights: Record<string, { color: unknown; timer: unknown; queue: unknown; fault: unknown; classes: Record<string, string[]> }>; halt: unknown;
};
/** The live run: trace length, the watch hits of the live step (simBridge `watchResults`), the lights' attributes and classes. */
const readRun = (page: Page, mid: string) => ev<RunRead>(page, `
    const s = await import('/src/components/editor-v2/sim/simRunState.ts'); const b = await import('/src/components/editor-v2/sim/simBridge.ts');
    const idl = w.store.getState().idlookup; const r = s.getSimRun(a); if (!r) return { trace: null, status: null, hits: [], lights: {}, halt: null };
    const nm = (id) => (idl[id] && idl[id].name) || id; const st = r.config.state;
    const cls = r.nucleus && r.nucleus.classify ? r.nucleus.classify(st) : null; const lights = {};
    for (const [id, attrs] of st.attrs) { const name = nm(id); if (name !== 'ns' && name !== 'ew') continue;
        const c = cls && cls.classes.get(id); lights[name] = { color: attrs.get('color'), timer: attrs.get('timer'), queue: attrs.get('queue'), fault: attrs.get('fault'),
            classes: c ? Object.fromEntries([...c].map(([vp, ds]) => [nm(vp), ds.map(nm)])) : {} }; }
    return { trace: (r.trace || []).length, status: b.runStatus(r), hits: b.watchResults(r, idl).filter((x) => x.hit).map((x) => x.watch.name),
        lights, halt: cls ? cls.halt : null };`, mid, 0);

async function press(page: Page, match: RegExp) {
    const btn = panel(page).locator('.sim-panel__events .sim-panel__event').filter({ has: page.locator('span', { hasText: match }) }).first();
    if (await btn.isDisabled()) throw new Error(`disabled input ${match}`);
    await btn.click();
    await page.waitForTimeout(500);
}
const TICK = /^Tick$/;
const SW = (l: string) => new RegExp(`^${l}\\.switch\\(`);
const ARR = (l: string) => new RegExp(`^${l}\\.arrive\\(`);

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
async function openInspector(page: Page) {
    if (await page.locator('[role="dialog"][aria-label="Run inspector"]').filter({ visible: true }).count()) return;
    await panel(page).locator('button[title^="Open the run inspector"]').first().click();
    await page.waitForTimeout(900);
}

async function shootPage(page: Page, file: string) {
    await page.screenshot({ path: `${CROPS}/${file}` });
    meas('crop', `${CROPS}/${file}`);
}

// Well-formedness, on the model the dcn roles read (the M1 of the DCN metamodel holding the class level).
const wfRead = (page: Page, mid: string) => ev<{ input: boolean; diagnostics: Array<{ rule: string; element: string; message: string }> | null }>(page, `
    const dp = await import('/src/components/editor-v2/problems/dcnToProblems.ts'); const wf = await import('/src/model/dcn/dcnWellFormedness.ts');
    const idl = w.store.getState().idlookup; const input = dp.dcnInputOf(idl, a); const d = input ? wf.checkDcnWellFormedness(input) : null;
    return { input: !!input, diagnostics: d && d.map((x) => ({ rule: x.rule, element: idl[x.element] ? idl[x.element].name : x.element, message: x.message })) };`, mid, 0);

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
 * Copied in dcn-class-viewpoint-probe.ts.
 */
async function editInvariantRow(page: Page, name: string, typed: string, objectVp: string) {
    // The run inspector, left open by the checks before, can cover the node: closed first (a view; the run is kept).
    const closeInspector = page.locator('[role="dialog"][aria-label="Run inspector"] button[aria-label="Close the inspector"]').filter({ visible: true }).first();
    const inspectorClosed = (await closeInspector.count()) > 0;
    if (inspectorClosed) { await closeInspector.click(); await page.waitForTimeout(300); }
    await pickViewpoint(page, VP);
    const chipIn = await syntaxNow(page);
    await fitFlow(page, [name]);
    const node = (await geom(page)).find((x) => x.name === name);
    const span = node ? page.locator(`${ACTIVE} .react-flow__node[data-id="${node.vertex}"] .ir-row`, { hasText: /^inv:/ }).locator('.ir-row__value--editable').first() : null;
    let seed: string | null = null;
    if (span && await span.count()) {
        await span.dblclick();
        const input = page.locator(`${ACTIVE} .react-flow__node[data-id="${node!.vertex}"] input.ir-row__input`).first();
        seed = await input.inputValue({ timeout: 3000 }).catch(() => null);
        if (seed !== null) { await input.fill(typed); await input.press('Enter'); await page.waitForTimeout(800); }
    }
    const storedNow = (await modelOf(page)).invariants[name] ?? null;
    const rowNow = (await geom(page)).find((x) => x.name === name)?.inv?.spans ?? null;
    await pickViewpoint(page, objectVp);
    return { inspectorClosed, chip: chipIn, seed, typed, storedNow, rowNow, back: await syntaxNow(page) };
}

const browser = await chromium.launch();
try {
    const { page, errors } = await openPage(browser);
    await page.setViewportSize({ width: 2560, height: 1600 });
    await page.context().addInitScript(() => { localStorage.setItem('jjodel_welcome_3_1_1_seen', '1'); localStorage.setItem('jjodel_welcome_3_2_seen', '1'); });

    // ── Class level ──
    await importFile(page, FILE);
    const opened = await openModel(page);
    await setTheme(page, 'light');
    const model = await modelOf(page);
    meas('model', model);
    const active = await chip(page);
    check('the export opens in DCN class diagram, ontoLevel class', /DCN class diagram/.test(active ?? '') && model.level === 'class', { chip: active, level: model.level });

    const wfClass = await wfRead(page, opened.id);
    meas('well-formedness', wfClass);
    for (const rule of ['W1', 'W2', 'W3', 'W4', 'W5', 'W6']) {
        const mine = (wfClass.diagnostics ?? []).filter((d) => d.rule === rule);
        check(`${rule} reports no problem on the crossing (the checker ran on the dcn input)`, wfClass.input && wfClass.diagnostics !== null && mine.length === 0, { input: wfClass.input, mine });
    }

    await fitFlow(page);
    await page.waitForTimeout(SETTLE_MS);
    const rest = await geom(page);
    meas('rest nodes', rest.map((x) => [x.name, x.mc, r1(x.x), r1(x.y), x.w, x.h]));

    // K-1 census.
    const per: Record<string, string[]> = {};
    for (const x of rest) (per[x.mc] ??= []).push(x.name);
    const counts = Object.fromEntries(Object.keys(EXPECTED).map((mc) => [mc, per[mc]?.length ?? 0]));
    const once = Object.keys(EXPECTED).every((mc) => new Set(per[mc] ?? []).size === (per[mc] ?? []).length);
    const others = Object.keys(per).filter((mc) => !(mc in EXPECTED) && !UML_TYPES.has(mc));
    check('K-1 census: 2 static classes, 1 enumeration, 3 viewpoints, 6 dynamic classes, 4 coherence constraints, each once; no other metaclass but the UML types',
        JSON.stringify(counts) === JSON.stringify(EXPECTED) && once && others.length === 0
        && Object.keys(EXPECTED).every((mc) => (model.count[mc] ?? 0) === EXPECTED[mc]),
        { counts, model: Object.fromEntries(Object.keys(EXPECTED).map((mc) => [mc, model.count[mc] ?? 0])), others: Object.fromEntries(others.map((mc) => [mc, per[mc]])) });

    const cRest = containment(rest, model.structure);
    check('K-2 every dynamic class inside its viewpoint, no viewpoint over its static class', cRest.ok, cRest);
    const oRest = overlaps(rest, model.structure);
    check('K-3 no two sibling boxes overlap, the viewpoints among them; no node over a class box', oRest.ok, oRest);

    const dcs = rest.filter((x) => x.mc === 'DynamicClass');
    const uncapped = dcs.filter((x) => x.inv && x.inv.w < MAX_W - tol).map((x) => x.w - x.inv!.w);
    const chrome = uncapped.length ? Math.min(...uncapped) : Math.max(0, ...dcs.map((x) => x.chrome));
    const inv = dcs.map((x) => {
        // P-2026-11-29-0850: the row paints the stored text without its `self.` prefixes (omitSelf on the value piece).
        const want = norm(shortInv(model.invariants[x.name] ?? ''));
        const shown = x.inv ? norm(x.inv.spans.slice(1).join(' ')) : '';
        return { name: x.name, full: !!x.inv && want.length > 0 && shown === want, lead: x.inv?.spans[0] ?? null, rowW: x.inv?.w ?? null,
            w: x.w, limit: r1(MAX_W + chrome), ok: !!x.inv && x.w <= MAX_W + chrome + tol && x.inv.w <= MAX_W + tol && x.inv.spans[0] === 'inv:',
            ...(shown === want ? {} : { shown: shown.slice(0, 200), want: want.slice(0, 200) }) };
    });
    check('K-4 every invariant in full in the DOM, `inv:` with no trailing space, every dynamic class at most 480 px plus padding and border wide',
        inv.length === 6 && inv.every((r) => r.full && r.ok), { chrome: r1(chrome), inv });

    const band = (nm: string) => rest.find((x) => x.name === nm)?.header ?? null;
    const bands = { Aspect: band('Aspect'), Mode: band('Mode'), Demand: band('Demand') };
    check('K-5 Aspect and Mode read {complete, disjoint}, Demand {incomplete, disjoint}',
        JSON.stringify(bands) === JSON.stringify({ Aspect: ['Aspect', '{complete, disjoint}'], Mode: ['Mode', '{complete, disjoint}'], Demand: ['Demand', '{incomplete, disjoint}'] }),
        { bands, flags: model.flags });

    const cards = await page.locator(`${ACTIVE} [class*="sim-node-run"], ${ACTIVE} [data-sim-dcn]`).count();
    check('K-6 zero SimNodeRunState cards on the class diagram', cards === 0, { cards });

    const spill = rest.flatMap((x) => [...x.labels, ...x.rows].filter((q) => !inside(q, box(x))).map((q) => ({ node: x.name, text: q.t.slice(0, 60),
        at: [r1(q.x0 - x.x), r1(q.y0 - x.y), r1(q.x1 - x.x), r1(q.y1 - x.y)], box: [x.w, x.h] })));
    check('K-7 every own label and row of a node lies inside the node (no text clipped)', spill.length === 0, { spill: spill.slice(0, 20), count: spill.length });
    // A box shorter than its text squeezes its header: a compartment paints over the title, every text still inside the box.
    const titles = await page.evaluate((root) => {
        const idl = (window as any).store.getState().idlookup;
        return Array.from(document.querySelectorAll(`${root} .react-flow__node`)).flatMap((e) => {
            const name = idl[idl[(e as HTMLElement).dataset.id ?? '']?.model]?.name; if (!name) return [];
            const l = Array.from(e.querySelectorAll('.ir-label')).find((q) => (q.textContent ?? '').trim() === name && !q.closest('.ir-row'));
            if (!l) return [{ name, found: false, over: [] as string[] }];
            const r = l.getBoundingClientRect();
            const over = Array.from(e.querySelectorAll('.ir-compartment')).filter((c) => !c.contains(l)).flatMap((c) => {
                const q = c.getBoundingClientRect(); const dy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
                return q.left < r.right && r.left < q.right && dy > 0.5 ? [`${(c.textContent ?? '').trim().slice(0, 30)} (${Math.round(dy * 10) / 10} px)`] : [];
            });
            return [{ name, found: true, over }];
        });
    }, ACTIVE);
    const covered = titles.filter((t) => t.found && t.over.length > 0);
    check('K-7b no compartment overlaps a node title (no box squeezed under its text)', titles.some((t) => t.found) && covered.length === 0,
        { covered, missing: titles.filter((t) => !t.found).map((t) => t.name) });

    const es = await edgesOf(page);
    meas('edges', es.map((e) => [e.srcName, e.tgtName, e.ref, e.srcEnd, e.tgtEnd, e.label, e.paths.length]));
    const cross = crossings(es, rest, model.structure);
    check('K-8 no edge path crosses a node box other than its two ends, sampled every 2 px', cross.ok, cross);
    const vpe = viewpointEdges(es, rest, model.structure);
    check('K-9 each viewpoint has exactly one edge to its static class: solid, no label, hollowTriangleBar at the class, off the band', vpe.ok, vpe);
    // P-2026-11-28-2025: the edge labels (names and end labels) do not overlap one another, and the entry mark of a creation
    // class (R-DCN-41, 40 px outside its box) lies inside the frame of its viewpoint.
    const marks = await page.evaluate((root) => {
        const idl = (window as any).store.getState().idlookup;
        // The name labels (`.edge-label__text`) and the end labels (`.edge-end-label`, its halo span when styled): each text once.
        const texts = [...Array.from(document.querySelectorAll(`${root} .edge-label__text`)).filter((q) => !q.closest('.edge-end-label')),
            ...Array.from(document.querySelectorAll(`${root} .edge-end-label`)).map((q) => q.querySelector('.edge-label__text') ?? q)];
        const labels = texts.flatMap((q) => {
            const t = (q.textContent ?? '').trim(); const r = q.getBoundingClientRect();
            return t && r.width > 0 && getComputedStyle(q).visibility !== 'hidden' ? [{ t, end: !!q.closest('.edge-end-label'), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }] : [];
        });
        const hits = labels.flatMap((a, i) => labels.slice(i + 1).filter((b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5
            && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5).map((b) => `${a.t}/${b.t}`));
        const frames = Array.from(document.querySelectorAll(`${root} .react-flow__node`)).filter((e) =>
            idl[idl[idl[(e as HTMLElement).dataset.id ?? '']?.model]?.instanceof]?.name === 'Viewpoint').map((e) => e.getBoundingClientRect());
        const dots = Array.from(document.querySelectorAll(`${root} .ir-entry-svg`)).map((s) => {
            const r = s.getBoundingClientRect(); const box = (s.closest('.react-flow__node') as HTMLElement).getBoundingClientRect();
            const f = frames.find((q) => q.left <= box.left && box.right <= q.right && q.top <= box.top && box.bottom <= q.bottom);
            return { inside: !!f && f.left <= r.left && r.right <= f.right && f.top <= r.top && r.bottom <= f.bottom, gapLeft: f ? Math.round(r.left - f.left) : null };
        });
        return { labels: labels.length, ends: labels.filter((l) => l.end).length, texts: labels.map((l) => l.t), hits, dots };
    }, ACTIVE);
    check('K-12 no two edge labels overlap; every entry mark inside its viewpoint frame', marks.ends > 0 && marks.hits.length === 0
        && marks.dots.length > 0 && marks.dots.every((d) => d.inside), marks);

    const rowsOf = (mc: string) => rest.filter((x) => x.mc === mc).flatMap((x) => x.rows.map((r) => ({ node: x.name, t: norm(r.t) })));
    const ranges = [...rowsOf('StaticClass'), ...rowsOf('DynamicClass')].filter((r) => /\[\s*-?\d+\s*\.\.\s*-?\d+\s*\]/.test(r.t) && !/\(/.test(r.t));
    check('K-10 every range row starts with its visibility symbol (timer, queue)', ranges.length >= 2 && ranges.every((r) => /^[+\-#~] /.test(r.t)), { ranges });
    const RUN_ROWS = ['ψ: persistence(self.in(Aspect::Yellow), 4)', 'ψ: response(self.in(Demand::Congested), self.in(Aspect::Green), 20)',
        '+ timer : Integer [0..10] = 0', '+ queue : Integer [0..9] = 0'];
    const run = await page.evaluate(([root, want]) => (want as string[]).map((t) => {
        const r = Array.from(document.querySelectorAll(`${root} .ir-row`)).find((q) => q.textContent === t) as HTMLElement | undefined;
        if (!r) return { t, found: false, near: Array.from(document.querySelectorAll(`${root} .ir-row`)).map((q) => q.textContent ?? '').filter((x) => x.slice(0, 6) === t.slice(0, 6)).slice(0, 4) };
        const spans = Array.from(r.children) as HTMLElement[];
        const bx = spans.map((q) => q.getBoundingClientRect());
        const between = bx.slice(1).map((b, i) => Math.round((b.left - bx[i].right) * 10) / 10);
        return { t, found: true, painted: spans.map((q) => q.innerText).join(''), gap: getComputedStyle(r).columnGap, between };
    }), [ACTIVE, RUN_ROWS] as const);
    check('K-11 the ψ and range rows: textContent and painted text equal, column gap 0, no space between spans',
        run.every((r: any) => r.found && r.painted === r.t && r.gap === '0px' && r.between.every((d: number) => Math.abs(d) <= 0.5)), run);

    // K-13 (P-2026-11-29-0850, P-2026-11-30-1350) the `inv:` and φ rows without `self.`, the model keeping it; a double click
    // on Red's value opens the input on the painted text (dropping `self.` keeps its meaning), Escape writes nothing.
    const invRows = dcs.map((x) => ({ name: x.name, row: x.inv ? norm(x.inv.spans.join(' ')) : null, stored: model.invariants[x.name] ?? '' }));
    const red = dcs.find((x) => x.name === 'Red');
    const phiRows = await page.evaluate((root) => Array.from(document.querySelectorAll(`${root} .ir-row`))
        .map((q) => (q.textContent ?? '').replace(/\s+/g, ' ').trim()).filter((t) => t.startsWith('φ:')), ACTIVE);
    const pointwise = await ev<string[]>(page, `const idl = w.store.getState().idlookup; const out = [];
        for (const k of Object.keys(idl)) { const o = idl[k]; if (!o || !/Object$/.test(String(o.className)) || !idl[o.instanceof] || idl[o.instanceof].name !== 'CoherenceConstraint') continue;
            const l = w.LPointerTargetable.fromPointer(k); if (l.$pointwise && l.$pointwise.value) out.push(String(l.$pointwise.value)); }
        return out;`, undefined, 0);
    const redSpan = red ? page.locator(`${ACTIVE} .react-flow__node[data-id="${red.vertex}"] .ir-row`, { hasText: /^inv:/ }).locator('.ir-row__value--editable').first() : null;
    let seed: string | null = null, openAfterEscape = -1;
    if (redSpan && await redSpan.count()) {
        await redSpan.dblclick();
        seed = await page.locator(`${ACTIVE} .react-flow__node[data-id="${red!.vertex}"] input.ir-row__input`).first().inputValue({ timeout: 3000 }).catch(() => null);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
        openAfterEscape = await page.locator(`${ACTIVE} input.ir-row__input`).count();
    }
    const redAfter = (await modelOf(page)).invariants['Red'];
    check('K-13 no `inv:` or φ row contains `self.`, Red reads `inv: color == \'R\'`, φ1 reads `φ: not (ns.color == \'G\' and ew.color == \'G\')`, every stored text keeps `self.`; the inline edit opens on `color == \'R\'`, Escape writes nothing',
        invRows.length === 6 && invRows.every((r) => r.row !== null && !r.row.includes('self.') && r.stored.includes('self.'))
        && norm(red?.inv?.spans.join(' ') ?? '') === "inv: color == 'R'" && model.invariants['Red'] === "self.color == 'R'"
        && JSON.stringify(phiRows) === JSON.stringify(["φ: not (ns.color == 'G' and ew.color == 'G')"])
        && JSON.stringify(pointwise) === JSON.stringify(["not (self.ns.color == 'G' and self.ew.color == 'G')"])
        && seed === "color == 'R'" && openAfterEscape === 0 && redAfter === "self.color == 'R'",
        { invRows, phiRows, pointwise, seed, openAfterEscape, redAfter });

    await crop(page, [], '1-class-diagram.png');
    await crop(page, ['Aspect'], '1b-aspect-viewpoint.png');
    // P-2026-11-30-1350: the coherence constraints, φ1 without `self.`, the ψ rows as their row views print them.
    await crop(page, rest.filter((x) => x.mc === 'CoherenceConstraint').map((x) => x.name), '1c-coherence.png');

    // ── Object level, the runs ──
    // A new page: a hash navigation in the same document keeps the class-level project loaded.
    meas('page errors (class level)', errors.slice(0, 8));
    await page.close();
    const second = await openPage(browser);
    const page2 = second.page;
    await page2.setViewportSize({ width: 1800, height: 1100 });
    await page2.context().addInitScript(() => { localStorage.setItem('jjodel_welcome_3_1_1_seen', '1'); localStorage.setItem('jjodel_welcome_3_2_seen', '1'); });
    await objectLevel(page2, second.errors);
} catch (e) {
    check('the probe ran to its end', false, String((e as Error)?.stack ?? e).slice(0, 1500));
} finally {
    await browser.close();
}

async function objectLevel(page: Page, errors: string[]) {
    await importFile(page, OBJECTS);
    const om = await openModel(page);
    await setTheme(page, 'light');
    await page.waitForTimeout(SETTLE_MS);
    await fitFlow(page);
    await openPanel(page);
    const p0 = await readPanel(page);
    meas('panel opened', p0);
    if (!p0.hasReset) throw new Error('no Reset in the panel');
    await reset(page);
    const mid = om.id;
    const s0 = await readRun(page, mid);
    meas('after Reset', { s0, inputs: (await readPanel(page)).inputs });

    // Normal run.
    const colors: Record<string, string[]> = { ns: [String(s0.lights.ns?.color)], ew: [String(s0.lights.ew?.color)] };
    const seenHits = new Set<string>(); const statuses = new Set<string>(); const demand: unknown[] = []; const halts: unknown[] = [];
    let greenShot = false; let maxQueue = 0;
    const observe = async (label: string) => {
        const r = await readRun(page, mid);
        for (const h of r.hits) seenHits.add(`${h}@${r.trace}`);
        if (r.status) statuses.add(r.status);
        if (r.halt) halts.push([label, r.halt]);
        for (const l of ['ns', 'ew']) {
            const c = String(r.lights[l]?.color); if (colors[l][colors[l].length - 1] !== c) colors[l].push(c);
            if (r.lights[l]?.classes?.Demand?.length) demand.push([label, l, r.lights[l].classes.Demand]);
            maxQueue = Math.max(maxQueue, Number(r.lights[l]?.queue ?? 0));
        }
        return r;
    };
    const cycle = async (l: string, other: string, arrivals: number) => {
        await press(page, SW(l)); await observe(`${l}.switch`);
        for (let i = 0; i < arrivals; i++) { await press(page, ARR(other)); await observe(`${other}.arrive`); }
        for (let i = 0; i < 10; i++) {
            await press(page, TICK); const r = await observe('tick');
            if (!greenShot && i === 4) {
                // The open panel covers the left light: collapsed for the shot (the run stays), opened again after it.
                greenShot = true; meas('green moment', r.lights);
                await panel(page).locator('.sim-panel__collapse[title="Collapse"]').first().click(); await page.waitForTimeout(800);
                // The run cards hang under the lights and the collapsed chips sit at the pane's bottom left: room for both.
                await fitFlow(page, [], 40, 320);
                const seen = await page.evaluate((root) => {
                    const pane = (document.querySelector(root) as HTMLElement).getBoundingClientRect();
                    const chips = Array.from(document.querySelectorAll('button, [role="button"]')).filter((b) => /^(Simulation|Code)$/.test((b.textContent ?? '').trim()))
                        .map((b) => b.getBoundingClientRect()).filter((r) => r.width > 0);
                    const boxes = Array.from(document.querySelectorAll(`${root} .react-flow__node, ${root} [class*="sim-node-run"], ${root} [data-sim-dcn]`))
                        .map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
                    const hit = (a: DOMRect, c: DOMRect) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
                    const out = boxes.filter((r) => r.left < pane.left || r.right > pane.right || r.top < pane.top || r.bottom > pane.bottom || chips.some((c) => hit(r, c)));
                    return { boxes: boxes.length, chips: chips.length, out: out.map((r) => [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]) };
                }, ACTIVE);
                check('crop 2: x1, ns, ew and their run cards inside the pane, none under the panel chips', seen.boxes >= 3 && seen.out.length === 0, seen);
                await shootPage(page, '2-objects-green.png');
                await openPanel(page);
            }
        }
        await press(page, SW(l)); await observe(`${l}.switch`);
        for (let i = 0; i < 3; i++) { await press(page, TICK); await observe('tick'); }
        await press(page, SW(l)); await observe(`${l}.switch`);
    };
    await press(page, ARR('ns')); await observe('ns.arrive');
    await press(page, ARR('ns')); await observe('ns.arrive');
    await cycle('ns', 'ew', 2);
    await cycle('ew', 'ns', 3);
    await cycle('ns', 'ew', 1);
    await cycle('ew', 'ns', 0);
    const sN = await readRun(page, mid);
    meas('normal run', { trace: sN.trace, colors, hits: [...seenHits], statuses: [...statuses], demand, halts, maxQueue, final: sN.lights });
    const twice = (cs: string[]) => cs.join('') .includes('RGYRGYR');
    check('normal run: both lights cycle R, G, Y at least twice', twice(colors.ns) && twice(colors.ew), colors);
    check('normal run: φ1, ψ1, ψ3 never hit (no watch hit at any step)', [...seenHits].filter((h) => /exclusiveGreen|shortYellow|flashingEndsGreen/.test(h)).length === 0 && seenHits.size === 0, [...seenHits]);
    check('normal run: Demand unclassified throughout (queues at most 5), the run never halts', demand.length === 0 && halts.length === 0 && maxQueue <= 5
        && [...statuses].every((s) => s === 'Running'), { demand, halts, maxQueue, statuses: [...statuses] });

    // ψ2 hit.
    await reset(page);
    await press(page, SW('ns'));
    for (let i = 0; i < 6; i++) await press(page, ARR('ew'));
    let psi2: { step: number | null; hits: string[] } = { step: null, hits: [] };
    const psi2Trail: unknown[] = [];
    for (let i = 0; i < 20; i++) {
        await press(page, TICK);
        const r = await readRun(page, mid);
        psi2Trail.push([r.trace, r.lights.ew?.queue, (r.lights.ew?.classes?.Demand ?? []).join(), r.hits.join()]);
        if (psi2.step === null && r.hits.some((h) => /servedQueue/.test(h))) psi2 = { step: r.trace, hits: r.hits };
    }
    const pHit = await readPanel(page);
    meas('ψ2 trail [trace, ew.queue, ew.Demand, hits]', psi2Trail);
    meas('ψ2', { ...psi2, line: pHit.hit });
    check('ψ2: ns.switch, 6 ew.arrive, 20 ticks give a hit of servedQueue@ew', psi2.step !== null && psi2.hits.some((h) => /servedQueue@ew/.test(h)), { psi2, line: pHit.hit });
    // Keep the trace at the step of the hit for the crop and the scenario: step back to it.
    const traceNow = (await readRun(page, mid)).trace ?? 0;
    for (let k = traceNow; psi2.step !== null && k > psi2.step; k--) {
        await panel(page).locator('.sim-panel__btn[title="Step back"]').first().click(); await page.waitForTimeout(500);
    }
    const atHit = await readRun(page, mid);
    await openInspector(page);
    await page.waitForTimeout(600);
    await shootPage(page, '3-psi2-hit.png');
    meas('at the hit', { trace: atHit.trace, hits: atHit.hits, line: (await readPanel(page)).hit });

    // Scenario round trip: save the trace as a scenario, save the project, reload, replay.
    const saveBtn = page.locator('[role="dialog"][aria-label="Run inspector"] button[aria-label="Save as scenario"]').filter({ visible: true }).first();
    const canSave = (await saveBtn.count()) > 0 && !(await saveBtn.isDisabled());
    if (canSave) { await saveBtn.click(); await page.waitForTimeout(800); }
    const stored = await ev<{ raw: string | null; saved: boolean }>(page, `const idl = w.store.getState().idlookup; const raw = idl[a]?._state?.runScenarios ?? null;
        const api = await import('/src/api/persistance/projects.ts'); const d = await api.ProjectsApi.save(w.LProject.getProject()); return { raw: typeof raw === 'string' ? raw.slice(0, 400) : raw, saved: !!d };`, mid, 1500);
    meas('scenario stored', { canSave, ...stored });
    // The same scenario replayed before the reload: a divergence here is the replay's, not the persistence's.
    await reset(page);
    await openInspector(page);
    const replay0 = page.locator('[role="dialog"][aria-label="Run inspector"] button[aria-label="Replay Scenario 1"]').filter({ visible: true }).first();
    if (await replay0.count()) { await replay0.click(); await page.waitForTimeout(1500); }
    const before = await readRun(page, mid);
    meas('replayed before the reload', { result: await page.locator('.sim-inspector__scenario-result').first().textContent().catch(() => null), trace: before.trace, hits: before.hits,
        scenario: await ev<unknown>(page, `const s = await import('/src/components/editor-v2/sim/simRunState.ts'); const r = s.getSimRun(a);
            return { alphabet: r.alphabet.slice(0, 12), offered: r.net.transitions.slice(0, 12).map((t) => t.id) };`, mid, 0) });
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await openModel(page);
    await page.waitForTimeout(SETTLE_MS);
    await openPanel(page);
    await reset(page);
    const afterReload = await readRun(page, mid);
    meas('after reload and Reset', { trace: afterReload.trace, lights: afterReload.lights, inputs: (await readPanel(page)).inputs.slice(0, 12) });
    await openInspector(page);
    const replay = page.locator('[role="dialog"][aria-label="Run inspector"] button[aria-label="Replay Scenario 1"]').filter({ visible: true }).first();
    const hasReplay = (await replay.count()) > 0;
    if (hasReplay) { await replay.click(); await page.waitForTimeout(1500); }
    const replayed = await readRun(page, mid);
    const result = await page.locator('.sim-inspector__scenario-result').first().textContent().catch(() => null);
    meas('replayed', { hasReplay, result, trace: replayed.trace, hits: replayed.hits, line: (await readPanel(page)).hit });
    // Known-failing until P-2026-11-29-0920: checkScenarioStep read netStep `candidates` over run.net and diverged at step 1;
    // it now reads `runCandidates`, the DCN nucleus's folded choices a press reads. The persistence half is its own check.
    check('scenario round trip: saved, reloaded, replayed: the same servedQueue@ew hit at the same step',
        canSave && stored.saved && !!stored.raw && hasReplay
        && replayed.trace === psi2.step && replayed.hits.some((h) => /servedQueue@ew/.test(h)) && /^Passed/.test(result ?? ''),
        { canSave, saved: stored.saved, hasReplay, result, replayedAt: replayed.trace, hitAt: psi2.step, hits: replayed.hits });
    check('scenario persistence: the saved scenario is stored on the model and offered for replay after the reload', canSave && stored.saved && !!stored.raw && hasReplay,
        { canSave, saved: stored.saved, stored: !!stored.raw, hasReplay });

    // ψ3 in a real run (§7.6): breakDown() on a green light, the light leaves green with a switch within 2 steps.
    const BRK = (l: string) => new RegExp(`^${l}\\.breakDown\\(`);
    const walk = async (label: string, presses: RegExp[]) => {
        await reset(page);
        const steps: Array<[number | null, string, string, unknown, string]> = []; const hits: string[] = [];
        for (const m of presses) {
            await press(page, m); const r = await readRun(page, mid);
            for (const h of r.hits) hits.push(`${h}@${r.trace}`);
            steps.push([r.trace, m.source, String(r.lights.ns?.color), r.lights.ns?.fault, (r.lights.ns?.classes?.Mode ?? []).join()]);
        }
        meas(`ψ3 ${label} [trace, press, ns.color, ns.fault, ns.Mode]`, { steps, hits });
        return { steps, hits };
    };
    const ends = await walk('ends', [SW('ns'), TICK, BRK('ns'), TICK, SW('ns')]);
    const endColors = ends.steps.map((x) => x[2]);
    check('ψ3: ns.switch, Tick, ns.breakDown(), Tick, ns.switch: G until the fault, Flashing after it, Y at the switch; no flashingEndsGreen hit',
        JSON.stringify(endColors) === JSON.stringify(['G', 'G', 'G', 'G', 'Y']) && ends.steps[2][3] === true && /Flashing/.test(ends.steps[2][4])
        && !ends.hits.some((h) => /flashingEndsGreen/.test(h)), ends);
    const kept = await walk('kept', [SW('ns'), BRK('ns'), TICK, TICK, TICK]);
    check('ψ3 control: ns.switch, ns.breakDown(), 3 ticks with the light kept green: a flashingEndsGreen@ns hit',
        kept.hits.some((h) => /^flashingEndsGreen@ns/.test(h)), kept);

    // Bare names, before the φ1 demo: the round trip saves the project, and the demo must stay in memory only.
    // K-13b (P-2026-11-30-1350): Red's invariant written through its row, between the `self.` walk and the model writes.
    let rowEdit: Awaited<ReturnType<typeof editInvariantRow>> | null = null;
    const objectVp = await syntaxNow(page);
    const trip = await bareRoundTrip(page, mid, ['ns', 'ew', 'x1'], [SW('ns'), ARR('ew'), TICK, TICK, BRK('ns'), TICK, SW('ns'), TICK, ARR('ew'), TICK],
        async () => { rowEdit = await editInvariantRow(page, 'Red', "color=='R'", OBJECT_VP); });
    const re = rowEdit as Awaited<ReturnType<typeof editInvariantRow>> | null;
    check('K-13b on the object page, in DCN class diagram: a double click on Red opens `color == \'R\'`; `color==\'R\'` typed and Enter store it as typed (no self. put back), the row reads it; back on UML object diagram; after the save and the reload still as typed (the run: the bare-names check)',
        !!re && re.chip === `Syntax: ${VP}` && re.seed === "color == 'R'" && re.storedNow === "color=='R'"
        && norm((re.rowNow ?? []).join(' ')) === "inv: color=='R'" && objectVp === `Syntax: ${OBJECT_VP}` && re.back === `Syntax: ${OBJECT_VP}`
        && trip.written['Red']?.before === "color=='R'" && trip.stored['Red']?.after === "color=='R'",
        { rowEdit: re, objectVp, written: trip.written['Red'] ?? null, reloaded: trip.stored['Red'] ?? null });

    // φ1 demo, in memory only: never saved, never exported after this point.
    const setRedSwitchPre = (text: string) => ev<string | null>(page, `const idl = w.store.getState().idlookup;
        const red = Object.keys(idl).find((k) => idl[k] && idl[k].name === 'Red' && /Object$/.test(String(idl[k].className)));
        const l = w.LPointerTargetable.fromPointer(red); const op = l.$operations.values.find((o) => o && o.name === 'switch');
        const before = String(op.$pre.value); op.$pre.values = [a]; return before;`, text, 600);
    const original = await setRedSwitchPre("self.timer == 0 and self.opposite.in(Aspect::Red) and not self.in(Mode::Flashing)");
    const wfCycle = await wfRead(page, mid);
    meas('W2 control', { original, wfCycle });
    check('W control: a class test on the opposite light (Aspect reads Aspect) is a W2 problem, in memory', (wfCycle.diagnostics ?? []).some((x) => x.rule === 'W2'), wfCycle.diagnostics);
    await setRedSwitchPre('self.timer == 0 and not self.in(Mode::Flashing)');
    await reset(page);
    await press(page, SW('ns'));
    const ewOn = (await readPanel(page)).inputs.find((i) => SW('ew').test(i.text));
    let phi: RunRead | null = null;
    if (ewOn?.on) { await press(page, SW('ew')); phi = await readRun(page, mid); }
    meas('φ1 demo', { ewOn, phi, line: (await readPanel(page)).hit });
    check('φ1 demo: Red.switch without the opposite-red guard (in memory), ns.switch then ew.switch: both green, exclusiveGreen@x1 hits',
        !!phi && phi.lights.ns?.color === 'G' && phi.lights.ew?.color === 'G' && phi.hits.some((h) => /exclusiveGreen@x1/.test(h)), { ewOn, phi });
    meas('page errors', errors.slice(0, 8));
}
console.log('TABLE\n' + table.join('\n'));
console.log(`DONE pass=${pass} fail=${fail} known=${known} ${pass}/${pass + fail + known}`);
process.exit(fail === 0 ? 0 : 1);
