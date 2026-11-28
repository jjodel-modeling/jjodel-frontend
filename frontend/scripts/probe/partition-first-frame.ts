// Gate of P-2026-11-28-0205: the first painted frame of a partitions container is its settled size.
// On the DCN class viewpoint (the draft of P-2026-11-27-2058, `content: 'above'` on StaticClass, R-GV-19), at a
// viewpoint switch and at a real reload after a save, a requestAnimationFrame sampler records the boxes of Drone, its
// partition Mode and Mode's four children. It asserts, per scene: each box in the first frame where it is painted equals
// its box one second later within 0.5 px; no child sticks out of its container in any frame. The switch starts from a
// canvas named here, whatever the export opens on: the abstract syntax in the START_NOTATION notation, picked and settled
// before the sampler starts. The first frame of the switch is the first where a tracked box differs from the sampler's
// frame 0 (the settled start, which paints no `.ir-label`). On the settled start and after the switch the read set equals
// the wanted set of the child-size registry (irContainerContent.ts): counts read on the page, none tied to one export.
// Not the export's own `DCN class diagram`, which it opens on since 13:10 (23 nodes, 7 read): it paints the same names,
// and a switch from it shows a frame with the children where that viewpoint put them (P-2026-11-28-1726, ticket).
// Run: node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/partition-first-frame.ts --port <n>
// Needs ~/jjodel-demo-exports/dcn/dcn-drone.jjodel. Exit 1 on a failed assertion.
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';

const LANE = process.env.PROBE_LANE_DIR || `${homedir()}/.jjodel-lanes/P-2026-11-28-0205`;
const CROPS = `${LANE}/crops`;
mkdirSync(CROPS, { recursive: true });
process.env.GV_OUT = process.env.GV_OUT || `/tmp/partition-first-frame-gv`;
process.env.UML_OUT = process.env.UML_OUT || `/tmp/partition-first-frame-uml`;
const URL = (process.env.PROBE_URL || 'http://localhost:3149/').replace(/\/$/, '');
if (/:(3000|3001|3005|3015)$/.test(URL)) throw new Error('forbidden port');
const { buildViewpoint, ev, openPage, pickAbstractSyntax, readNodes } = await import('../probe/bpmn-lanes-fixture.ts');
const { CLASS_VIEWS } = await import('../probe/uml-class-object-fixture.ts');
const { setTheme } = await import('../smoke/states.ts');
const FILE = `${homedir()}/jjodel-demo-exports/dcn/dcn-drone.jjodel`;
const meas = (n: string, v: unknown) => console.log(`MEAS  ${n}  ${JSON.stringify(v).slice(0, 6000)}`);
const out: Record<string, unknown> = {};

const I = (prop: string) => ({ from: 'intrinsic', prop });
const P = (expr: string) => ({ from: 'path', expr });
const L = (text: string) => ({ from: 'literal', text });
const lit = (v: string | number | boolean) => typeof v === 'string' ? { kind: 'string', value: v } : typeof v === 'number' ? { kind: 'number', value: v } : { kind: 'boolean', value: v };
const eq = (path: string, v: string | number | boolean) => ({ op: 'eq', left: path, right: lit(v) });
const and = (...args: unknown[]) => ({ op: 'and', args });
const or = (...args: unknown[]) => ({ op: 'or', args });
const not = (arg: unknown) => ({ op: 'not', arg });
const exists = (path: string) => ({ op: 'exists', path });
const kind = (c: string, path?: string) => path ? { op: 'isKind', class: c, path } : { op: 'isKind', class: c };
const hidden = (cls: string): [string, Record<string, unknown>] =>
    [cls, { kind: 'vertex', metaclasses: [cls], label: `${cls} (not drawn)`, visible: false, priority: 5, shape: { form: 'rect' } }];
const BOX = { form: 'rect', fill: '#ffffff', border: { width: 1 }, cornerRadius: 0 };
const MONO = { fontFamily: 'mono' };
const nameLabel = { position: 'top', source: I('name'), style: { fontWeight: 'bold', fontStyle: { when: eq('$isAbstract.value', true), then: 'italic', else: 'normal' } } };
const singleton = { position: 'top', source: L('«singleton»'), visible: { when: eq('$isSingleton.value', true), then: true, else: false }, style: { fontWeight: 'normal' } };
const features = { id: 'features', title: 'Attributes and operations', separator: true, rowFormat: { segments: [{ kind: 'name' }] },
    source: { from: 'children', filter: or(and(kind('Property'), not(exists('$association.value'))), kind('Operation')) } };
const tokens: Array<[boolean, boolean, string]> = [[true, false, '{complete, disjoint}'], [true, true, '{complete, overlapping}'], [false, false, '{incomplete, disjoint}'], [false, true, '{incomplete, overlapping}']];
const dcBody = (entry: boolean) => ({
    kind: 'vertex', metaclasses: ['DynamicClass'], label: `DynamicClass${entry ? ' (creation)' : ''}`, priority: entry ? 1 : 0,
    ...(entry ? { predicate: eq('$isCreation.value', true) } : {}),
    shape: { form: 'rounded', fill: '#ffffff', border: { width: 1 }, cornerRadius: 8, ...(entry ? { entry: 'dot' } : {}),
        labels: [{ position: 'top', source: I('name'), style: { fontWeight: 'bold' } }] },
    fieldCompartments: [
        { id: 'inv', title: 'Invariant', separator: true, rowFormat: { segments: [{ kind: 'literal', text: 'inv: ' }, { kind: 'value' }], style: MONO },
            source: { from: 'attributes', exclude: ['name', 'isCreation'] } },
        { id: 'features', title: 'Features', separator: true, rowFormat: { segments: [{ kind: 'name' }] },
            source: { from: 'children', filter: or(kind('Property'), kind('Operation'), kind('Monitor')) } }],
});
const DCN_VIEWS: Array<[string, Record<string, unknown>]> = [
    ...CLASS_VIEWS,
    ['StaticClass', { kind: 'graphVertex', metaclasses: ['StaticClass'], label: 'Static class with viewpoints', priority: 1,
        predicate: exists('$viewpoints.values[0]'),
        shape: { ...BOX, labels: [singleton, nameLabel] }, fieldCompartments: [features],
        containment: { children: '$viewpoints.values', childFilter: kind('Viewpoint'),
            layout: { mode: 'partitions', axis: 'vertical', separator: 'dashed', ...(process.env.NO_CONTENT ? {} : { content: 'above' }) }, membership: { mode: 'forbid' }, edges: 'hide', collapsible: false } }],
    ['Viewpoint', { kind: 'graphVertex', metaclasses: ['Viewpoint'], label: 'Viewpoint', resizable: true,
        shape: { form: 'rect', fill: '#ffffff', border: { width: 0 }, labels: [
            { position: 'header', source: I('name'), style: { fontWeight: 'bold' } },
            ...tokens.map(([c, o, t]) => ({ position: 'header', source: L(t), visible: { when: and(eq('$isComplete.value', c), eq('$isOverlapping.value', o)), then: true, else: false } }))] },
        containment: { children: '$classes.values', childFilter: kind('DynamicClass'), layout: { mode: 'free', header: { side: 'n', size: 24 } },
            membership: { mode: 'forbid' }, edges: 'hide', collapsible: false } }],
    ['DynamicClass', dcBody(false)],
    ['DynamicClass', dcBody(true)],
    ['Monitor', { kind: 'row', metaclasses: ['Monitor'], label: 'Monitor', template: [L('«monitor» '), P('$name.value')] }],
    ['Operation', { kind: 'row', metaclasses: ['Operation'], label: 'Operation (redefines)', priority: 3, predicate: exists('$redefines.value'),
        template: [P('$name.value'), L('() {redefines}')] }],
    ['Property', { kind: 'row', metaclasses: ['Property'], label: 'Property (range)', priority: 3, predicate: exists('$rangeMin.value'),
        template: [P('$name.value'), L(' : '), P('$type.value.$name.value'), L(' ['), P('$rangeMin.value'), L('..'), P('$rangeMax.value'), L('] = '), P('$defaultValue.value')] }],
    ['CoherenceConstraint', { kind: 'vertex', metaclasses: ['CoherenceConstraint'], label: 'Coherence constraint',
        shape: { ...BOX, labels: [{ position: 'top', source: L('«coherence»'), style: { fontWeight: 'normal' } }, { position: 'top', source: I('name'), style: { fontWeight: 'bold' } }] },
        fieldCompartments: [
            { id: 'phi', title: 'Pointwise', separator: true, rowFormat: { segments: [{ kind: 'literal', text: 'φ: ' }, { kind: 'value' }], style: MONO },
                source: { from: 'attributes', exclude: ['name'] } },
            { id: 'psi', title: 'Pattern', separator: true, rowFormat: { segments: [{ kind: 'name' }] }, source: { from: 'children', filter: kind('TrajectoryPattern') } }] }],
    ['BoundedPersistence', { kind: 'row', metaclasses: ['BoundedPersistence'], label: 'Persistence', style: MONO,
        template: [L('ψ: persistence('), P('$condition.value'), L(', '), P('$k.value'), L(')')] }],
    ['BoundedResponse', { kind: 'row', metaclasses: ['BoundedResponse'], label: 'Response', style: MONO,
        template: [L('ψ: response('), P('$trigger.value'), L(', '), P('$response.value'), L(', '), P('$k.value'), L(')')] }],
    ...['Monitor', 'BoundedPersistence', 'BoundedResponse'].map(hidden),
];

const ACTIVE = '.dock-tabpane-active .react-flow';
const STORE = `(sel) => {
  const rf = document.querySelector(sel);
  const key = rf && Object.keys(rf).find((k) => k.startsWith('__reactFiber$'));
  let f = key && rf[key];
  for (let i = 0; f && i < 80; i++, f = f.return) {
    const v = f.memoizedProps && f.memoizedProps.value;
    if (v && typeof v.getState === 'function' && typeof v.getState().triggerNodeChanges === 'function') return v;
  }
  return null;
}`;
async function openModel(page: Page, pid: string) {
    await page.goto(`${URL}/#/project?id=${pid}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await page.waitForTimeout(9000);
    await page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner { pointer-events: none !important; display: none !important; }' }).catch(() => {});
    await ev(page, `const m = w.LProject.getProject().models.find((x) => !x.isMetamodel);
        const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(w.LPointerTargetable.fromPointer(m.id)); return 1;`, undefined, 6000);
}
const VPNAME = 'DCN class diagram (probe)';
/** The canvas the switch starts from: the abstract syntax in this notation, no viewpoint (measured 2026-11-28: 71 nodes, none read). */
const START_NOTATION = 'Structured';
/** Every node's box on the active canvas, polled until unchanged for a second (at most 20 s); the last reading. */
async function settle(page: Page): Promise<{ stable: boolean; ms: number }> {
    const snap = () => page.evaluate((root) => Array.from(document.querySelectorAll(`${root} .react-flow__node`))
        .map((e) => `${e.getAttribute('data-id')}:${(e as HTMLElement).style.transform}:${(e as HTMLElement).offsetWidth}x${(e as HTMLElement).offsetHeight}`).join('|'), ACTIVE);
    const t0 = Date.now(); let last = await snap(); let same = 0;
    while (Date.now() - t0 < 20000) {
        await page.waitForTimeout(250);
        const now = await snap();
        same = now === last && now !== '' ? same + 1 : 0; last = now;
        if (same >= 4) return { stable: true, ms: Date.now() - t0 };
    }
    return { stable: false, ms: Date.now() - t0 };
}
/** Nodes on the active canvas, and how many the child-size registry wants and has read; the two sets compared. */
async function reads(page: Page) {
    return ev<{ nodes: number; wanted: number; read: number; readNotWanted: number; wantedNotRead: number }>(page, `const m = await import('${REG}');
        const ids = Array.from(document.querySelectorAll('${ACTIVE} .react-flow__node')).map((e) => e.getAttribute('data-id'));
        if (typeof m.isChildSizeWanted !== 'function') return { nodes: ids.length, wanted: -1, read: -1, readNotWanted: -1, wantedNotRead: -1 };
        const wanted = ids.filter((i) => m.isChildSizeWanted(i)), read = ids.filter((i) => m.childSizeOf(i));
        return { nodes: ids.length, wanted: wanted.length, read: read.length,
            readNotWanted: read.filter((i) => !wanted.includes(i)).length, wantedNotRead: wanted.filter((i) => !read.includes(i)).length };`, undefined, 0);
}
const readsOk = (r: Awaited<ReturnType<typeof reads>>) => r.nodes > 0 && r.wanted >= 0 && r.readNotWanted === 0 && r.wantedNotRead === 0;
const NAMES = ['Drone', 'Mode', 'Charging', 'Ready', 'Flying', 'Empty'];
const KIDS = ['Charging', 'Ready', 'Flying', 'Empty'];
const REG = '/src/components/editor-v2/viewpoint/ir/irContainerContent.ts';
const EPS = 0.5;
/** Per frame, the box [x, y, w, h, painted] of every name (flow px, from the node's transform and offset size). */
const SAMPLER = ({ root, ms, names }: { root: string; ms: number; names: string[] }) => {
    const W: any = window;
    W.__pff = []; W.__pffDone = false; W.__pffFonts = [];
    const t0 = performance.now();
    const fontsOf = (e: any) => (e.fontfaces ?? []).map((ff: FontFace) => `${ff.family} ${ff.weight} ${ff.style}`);
    const onFonts = () => { if (!document.fonts) return setTimeout(onFonts, 10);
        document.fonts.addEventListener('loadingdone', (e: any) => W.__pffFonts.push({ t: performance.now() - t0, done: fontsOf(e) })); };
    onFonts();
    const box = (e: HTMLElement) => { const tr = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(e.style.transform);
        return [tr ? +tr[1] : NaN, tr ? +tr[2] : NaN, e.offsetWidth, e.offsetHeight, getComputedStyle(e).visibility === 'hidden' ? 0 : 1]; };
    const tick = () => {
        const t = performance.now() - t0; const rf = document.querySelector(root); const f: Record<string, unknown> = { t };
        if (rf) {
            const labels = Array.from(rf.querySelectorAll('.ir-label'));
            for (const n of names) { const l = labels.find((q) => (q.textContent ?? '').trim() === n);
                const e = l ? (l.closest('.react-flow__node') as HTMLElement | null) : null; if (e) f[n] = box(e); }
        }
        W.__pff.push(f);
        if (t < ms) requestAnimationFrame(tick); else W.__pffDone = true;
    };
    const wait = () => (document.body ? requestAnimationFrame(tick) : setTimeout(wait, 10));
    wait();
};
type Frame = { t: number } & Record<string, number[] | number>;
async function collect(page: Page): Promise<Frame[]> {
    for (let i = 0; i < 150 && !(await page.evaluate(() => (window as any).__pffDone)); i++) await page.waitForTimeout(200);
    meas('fonts loaded while sampling', await page.evaluate(() => (window as any).__pffFonts));
    return page.evaluate(() => (window as any).__pff as Frame[]);
}
const r1 = (v: number) => Math.round(v * 10) / 10;
const boxOf = (f: Frame, n: string) => (Array.isArray(f[n]) ? (f[n] as number[]) : null);
const inside = (a: number[], b: number[]) => a[0] >= b[0] - EPS && a[1] >= b[1] - EPS && a[0] + a[2] <= b[0] + b[2] + EPS && a[1] + a[3] <= b[1] + b[3] + EPS;
const failures: string[] = [];
const sameBox = (a: number[] | null, b: number[] | null) => (!a || !b) ? a === b : a[4] === b[4] && a.slice(0, 4).every((v, i) => Math.abs(v - b[i]) <= EPS);
/**
 * The frames from the switch's first: frame 0 is sampled on the settled start, so the first frame where any name's box
 * differs from frame 0 (a box appears, moves or resizes) is the first the switch painted.
 */
function fromSwitch(frames: Frame[]): Frame[] {
    const i = frames.findIndex((f) => NAMES.some((n) => !sameBox(boxOf(f, n), boxOf(frames[0], n))));
    meas('switch first frame', i < 0 ? null : { index: i, t: r1(frames[i].t), start: Object.fromEntries(NAMES.map((n) => [n, boxOf(frames[0], n)?.slice(0, 4).map(r1) ?? null])) });
    if (i < 0) { failures.push('switch: no tracked box differs from the start in any frame'); return []; }
    return frames.slice(i);
}
function judge(tag: string, frames: Frame[]) {
    const res: Record<string, unknown> = { frames: frames.length };
    for (const n of NAMES) {
        const first = frames.find((f) => boxOf(f, n)?.[4] === 1);
        if (!first) { failures.push(`${tag}: ${n} never painted`); res[n] = null; continue; }
        const later = frames.find((f) => f.t >= first.t + 1000 && boxOf(f, n)?.[4] === 1);
        if (!later) { failures.push(`${tag}: ${n} has no frame one second after its first`); res[n] = null; continue; }
        const a = boxOf(first, n)!.slice(0, 4), b = boxOf(later, n)!.slice(0, 4);
        const ok = a.every((v, i) => Math.abs(v - b[i]) <= EPS);
        if (!ok) failures.push(`${tag}: ${n} first painted ${a.map(r1).join(',')} at t ${r1(first.t)}, one second later ${b.map(r1).join(',')}`);
        const moved = frames.find((f) => f.t > first.t && boxOf(f, n)?.[4] === 1 && boxOf(f, n)!.slice(0, 4).some((v, i) => Math.abs(v - a[i]) > EPS));
        res[n] = { firstT: r1(first.t), first: a.map(r1), later: b.map(r1), ok, movedAt: moved ? r1(moved.t) : null };
    }
    let out = 0; let firstOut: unknown = null;
    for (const f of frames) {
        const d = boxOf(f, 'Drone'), m = boxOf(f, 'Mode');
        const pairs: Array<[string, number[] | null, number[] | null]> = [['Mode', m, d], ...KIDS.map((k) => [k, boxOf(f, k), m] as [string, number[] | null, number[] | null])];
        for (const [n, c, p] of pairs) {
            if (!c || !p || c[4] !== 1 || p[4] !== 1 || inside(c, p)) continue;
            out++; firstOut = firstOut ?? { t: r1(f.t), n, child: c.slice(0, 4), parent: p.slice(0, 4) };
        }
    }
    if (out > 0) failures.push(`${tag}: ${out} frame-child pairs stick out of their container, first ${JSON.stringify(firstOut)}`);
    res.stickOut = out;
    meas(`${tag} judged`, res);
    return res;
}
async function cropDrone(page: Page, file: string) {
    const drone = page.locator(`${ACTIVE} .react-flow__node`, { has: page.locator('.ir-label', { hasText: /^Drone$/ }) }).first();
    for (let i = 0; i < 200 && !(await drone.isVisible().catch(() => false)); i++) await page.waitForTimeout(25);
    // The canvas pane, not Drone's own box: that box is in canvas coordinates and may sit under the app header.
    await page.locator(ACTIVE).first().screenshot({ path: `${CROPS}/${file}.png` }).catch((e) => meas(`crop ${file} failed`, String(e)));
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
    if (!imp.id) throw new Error('import failed');
    await openModel(page, imp.id);
    await setTheme(page, 'light');
    const vp = await buildViewpoint(page, VPNAME, DCN_VIEWS);
    meas('viewpoint built', { n: vp.made.length, of: DCN_VIEWS.length });
    // The class rows are set in IBM Plex Mono, which the page fetches on first use: arriving during the switch, it changes
    // every row's height by 1 px one frame later (measured, P-2026-11-28-0205), a text metric, not the layout under test.
    // Loaded before the start viewpoint settles by default, as a returning session has it; PFF_NO_FONT_PRELOAD=1 shows the swap.
    if (!process.env.PFF_NO_FONT_PRELOAD) meas('mono preloaded', await page.evaluate(async () => {
        const got = await Promise.all(['400', '500', '700'].map((wt) => document.fonts.load(`${wt} 12px "IBM Plex Mono"`)));
        return got.map((g) => g.length);
    }));
    // The start, picked by name whatever the export opens on, and settled: what it reads is what it wants.
    meas('opened on', await ev<string | null>(page, `return w.LProject.getProject().activeViewpoint?.name ?? null;`, undefined, 0));
    await pickAbstractSyntax(page, START_NOTATION);
    const settled = await settle(page);
    const start = { active: await ev<string | null>(page, `return w.LProject.getProject().activeViewpoint?.name ?? null;`, undefined, 0), settled, ...(await reads(page)) };
    meas(`before the switch, abstract syntax ${START_NOTATION} settled`, start);
    if (start.active !== null || !settled.stable || !readsOk(start)) failures.push(`start: ${JSON.stringify(start)}`);
    // Scene 1: the viewpoint switch.
    await page.evaluate(SAMPLER, { root: ACTIVE, ms: 5000, names: NAMES });
    await page.locator('.dock-tabpane-active button.syntax-chip:enabled').first().click();
    await page.waitForTimeout(500);
    await page.locator('.toolbar-viewpoint-menu__option', { hasText: VPNAME }).first().click();
    await cropDrone(page, '1-switch-first-frame');
    out.switch = judge('switch', fromSwitch(await collect(page)));
    const after = { active: await ev<string | null>(page, `return w.LProject.getProject().activeViewpoint?.name ?? null;`, undefined, 0), ...(await reads(page)) };
    meas('after the switch', after);
    if (after.active !== VPNAME || !readsOk(after)) failures.push(`after the switch: ${JSON.stringify(after)}`);
    // Scene 2: save, reload, reopen with the viewpoint stored as active; the sampler starts with the page.
    await page.waitForTimeout(1500);
    meas('save', await ev(page, `const api = await import('/src/api/persistance/projects.ts');
        const r = await api.ProjectsApi.save(w.LProject.getProject(), { silent: true }); return { ok: !!r };`, undefined, 3000).catch((e) => String(e)));
    await page.context().addInitScript(SAMPLER, { root: ACTIVE, ms: 22000, names: NAMES });
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 300000 });
    await page.waitForTimeout(9000);
    await page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner { pointer-events: none !important; display: none !important; }' }).catch(() => {});
    const opened = ev(page, `const m = w.LProject.getProject().models.find((x) => !x.isMetamodel);
        const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(w.LPointerTargetable.fromPointer(m.id)); return 1;`, undefined, 0).catch((e) => String(e));
    await cropDrone(page, '2-reload-first-frame');
    meas('reopened', await opened);
    out.reload = judge('reload', await collect(page));
    meas('page errors', errors.slice(0, 8));
    if (errors.length) failures.push(`page errors: ${errors.length}`);
} catch (e) {
    failures.push(`probe error: ${String(e)}`);
} finally {
    writeFileSync(`${LANE}/partition-first-frame-out.json`, JSON.stringify(out, null, 1));
    await browser.close();
}
meas('verdict', { pass: failures.length === 0, failures });
process.exit(failures.length === 0 ? 0 : 1);
