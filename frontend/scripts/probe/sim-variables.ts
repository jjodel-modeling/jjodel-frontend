/**
 * sim-variables probe (P-2026-11-29-0858, R-SIM-148): a model global declared as an object of the model, in the app.
 *
 * Scene: DemoESM imported from `fixtures/scene_3_DemoESM.jjodel` (never saved), its metamodel given a `Variable`
 * metaclass with two EString attributes `domain` and `initial` through the L proxy, configured as the panel's Apply
 * writes it (the Extended state machine preset), then `simVariable`, `simVariableDomain`, `simVariableInitial` bound
 * to that class and its two attributes. The model gets one `Variable` instance named `level`, domain `0..3`, initial
 * `2`, and no `simStateAttributes` of its own. Checks: `modelGlobals` reads the instance as the global `level`; after
 * Reset the run holds level 2 and the panel's Watch list shows a `level` row with value 2; the model tab's Configure
 * (SimDataModal, the State page) is dumped and checked for `level` and its domain text `0..3`.
 *
 * Crops 600 px wide in ~/.jjodel-lanes/P-2026-11-29-0858/crops/: watch_600.png, state_page_600.png.
 * The roles dialog is not probed (ticket of P-2026-11-29-0056: no probe has reached SimRolesModal).
 *
 * Status (retry 1, 2026-11-29): every check green but the State page, which reads «No globals»: SimDataModal renders
 * the model bag's rows only, and the variables reach it only through a change to SimDataModal.tsx (open question).
 * Status (retry 2, 2026-11-29, after 3b7876eb4): the State page lists «level : 0..3 · initial 2» (crop and dumped
 * text), yet its check failed: textContent joins the header note and the row («…on the objectlevel»), so `\blevel\b`
 * found no boundary. The check now reads the row text `level : 0..3`; validated on the dumped text of retry 2, not
 * rerun (retry budget spent).
 * Status (owner rerun, 2026-11-29, after cde98a416): every check PASS, 0 page errors; crops overwritten. Visual GO by
 * the owner 2026-11-30 on state_page_600.png and watch_600.png.
 *
 * Run:  ~/.local/bin/node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/sim-variables.ts \
 *         --port 3084
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3084/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const CROPS = `${homedir()}/.jjodel-lanes/P-2026-11-29-0858/crops`;
const OUT = new globalThis.URL('../smoke/_tmp_sim-variables.json', import.meta.url).pathname;
const FIXTURE = new globalThis.URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url).pathname;
mkdirSync(CROPS, { recursive: true });

const note = (label: string, d: unknown) => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);
let failures = 0;
const check = (label: string, ok: boolean, detail: string) => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${detail}`);
};
const wait = (page: Page, ms: number) => page.waitForTimeout(ms);

// ── Page side (plain strings: no transform) ────────────────────────────────────────────────────
const IMPORT = (text: string) => String.raw`(async () => {
  const api = await import('/src/api/persistance/projects.ts');
  const count = () => JSON.parse(localStorage.getItem('projects') || '[]').length;
  const before = count();
  await api.ProjectsApi.importFromText(${JSON.stringify(text)});
  for (let i = 0; i < 75 && count() <= before; i++) await new Promise(r => setTimeout(r, 200));
  const a = JSON.parse(localStorage.getItem('projects') || '[]');
  return a.length > before ? a[a.length - 1].id : null;
})()`;

const LOADED = String.raw`(() => {
  const w = window;
  try {
    const all = Object.values(w.windoww.store.getState().idlookup).filter((d) => d && typeof d === 'object');
    const a = all.find((d) => d.className === 'DModel' && d.isMetamodel && d.name === 'DemoESM');
    const b = all.find((d) => d.className === 'DModel' && !d.isMetamodel && d.name === 'demoESM');
    return a && b ? { mm: a.id, m1: b.id } : null;
  } catch (e) { return null; }
})()`;

/** The M2 edit: a `Variable` class with EString `domain` and `initial`, in the metamodel's first package. */
const ADD_CLASS = (mmId: string) => String.raw`(async () => {
  const w = window;
  const idl = () => w.windoww.store.getState().idlookup;
  const all = () => Object.values(idl()).filter((d) => d && typeof d === 'object');
  const L = (x) => w.LPointerTargetable.fromPointer(x);
  const pkg = L(${JSON.stringify(mmId)}).packages[0];
  pkg.addClass('Variable');
  await new Promise((r) => setTimeout(r, 800));
  const cls = all().find((d) => d.className === 'DClass' && d.name === 'Variable');
  if (!cls) return { error: 'no Variable class' };
  L(cls.id).addAttribute('domain', 'Pointer_ESTRING');
  L(cls.id).addAttribute('initial', 'Pointer_ESTRING');
  await new Promise((r) => setTimeout(r, 800));
  const attr = (n) => all().find((d) => d.className === 'DAttribute' && d.father === cls.id && d.name === n);
  return { cls: cls.id, domain: attr('domain') ? attr('domain').id : null, initial: attr('initial') ? attr('initial').id : null };
})()`;

/** The panel's Apply (sim-dcn-halting-visual.ts CONFIGURE), then the three variable roles. */
const CONFIGURE = (mmId: string, v: { cls: string; domain: string; initial: string }) => String.raw`(async () => {
  const w = window;
  const idl = () => w.windoww.store.getState().idlookup;
  const all = () => Object.values(idl()).filter((d) => d && typeof d === 'object');
  const L = (x) => w.LPointerTargetable.fromPointer(x);
  const RS = await import('/src/components/editor-v2/sim/simRoleStatus.ts');
  const SK = await import('/src/components/editor-v2/sim/metamodelSketch.ts');
  const MK = await import('/src/components/editor-v2/sim/modelMarkings.ts');
  const PR = await import('/src/model/simulation/simProfiles.ts');
  const mm = ${JSON.stringify(mmId)};
  L(mm).state = { simEnabled: true };
  await new Promise((r) => setTimeout(r, 300));
  const lookup = idl();
  const bag = lookup[mm]._state || {};
  const profile = PR.systemProfile('extendedStateMachine');
  const bindings = RS.profileBindings(profile, SK.sketchOfMetamodel(lookup, mm), bag);
  const boundBag = RS.boundProposalInputs(profile, bag, bindings) ? RS.boundProposalBag(profile, bag, bindings) : null;
  const largest = boundBag ? MK.boundEstimate(lookup, mm, boundBag) : null;
  const classIds = all().filter((d) => d.className === 'DClass' && !d.abstract).map((d) => d.id);
  const res = RS.profilePatch(profile, bag, bindings, lookup, classIds, largest);
  if (res.kind !== 'write') return { error: 'profile refused' };
  L(mm).state = res.patch;
  await new Promise((r) => setTimeout(r, 300));
  L(mm).state = { simVariable: ${JSON.stringify(v.cls)}, simVariableDomain: ${JSON.stringify(v.domain)}, simVariableInitial: ${JSON.stringify(v.initial)} };
  await new Promise((r) => setTimeout(r, 500));
  const s = idl()[mm]._state || {};
  return { simProfile: typeof s.simProfile === 'string' && s.simProfile.startsWith('{') ? JSON.parse(s.simProfile).id : s.simProfile || null, simVariable: s.simVariable || null, simVariableDomain: s.simVariableDomain || null, simVariableInitial: s.simVariableInitial || null };
})()`;

/** The M1 edit: one `Variable` named `level`, domain `0..3`, initial `2`; then what `modelGlobals` reads. */
const ADD_VARIABLE = (mmId: string, m1Id: string, clsId: string) => String.raw`(async () => {
  const w = window;
  const idl = () => w.windoww.store.getState().idlookup;
  const all = () => Object.values(idl()).filter((d) => d && typeof d === 'object');
  const L = (x) => w.LPointerTargetable.fromPointer(x);
  const cls = ${JSON.stringify(clsId)}, m1 = ${JSON.stringify(m1Id)}, mm = ${JSON.stringify(mmId)};
  L(m1).addObject({}, cls);
  await new Promise((r) => setTimeout(r, 1000));
  const d = all().find((x) => x.className === 'DObject' && x.instanceof === cls);
  if (!d) return { error: 'no Variable instance' };
  const o = L(d.id);
  o.name = 'level';
  o.$domain.value = '0..3';
  o.$initial.value = '2';
  await new Promise((r) => setTimeout(r, 900));
  const VD = await import('/src/model/simulation/variableDomain.ts');
  const lookup = idl();
  const g = VD.modelGlobals(lookup, m1, lookup[mm]._state);
  const slot = (f) => { const x = lookup[d.id]; const v = (x.features || []).map((y) => lookup[y]).find((y) => y && lookup[y.instanceof] && lookup[y.instanceof].name === f); return v ? v.values : 'no slot'; };
  return { id: d.id, name: lookup[d.id].name, domain: slot('domain'), initial: slot('initial'), decls: g.decls, defects: g.defects };
})()`;

const PANE = (m1Id: string) => `(document.querySelector('[role="tabpanel"][aria-labelledby$="-tab-${m1Id}"]'))`;
const CLICK = (expr: string) => String.raw`(() => { const el = ${expr}; if (!el) return { found: false }; el.click(); return { found: true }; })()`;

/** The Watch list from the DOM, level from the run. */
const READ = (m1Id: string) => String.raw`(async () => {
  const RS = await import('/src/components/editor-v2/sim/simRunState.ts');
  const pane = ${PANE(m1Id)};
  if (!pane) return { pane: false };
  const watch = pane.querySelector('.sim-panel__watch');
  const rows = watch ? [...watch.querySelectorAll('.sim-panel__watch-row')].map((r) => ({
    name: ((r.querySelector('.sim-panel__watch-name') || {}).textContent || '').trim(),
    value: ((r.querySelector('.sim-panel__watch-value') || {}).textContent || '').trim(),
    text: (r.textContent || '').trim(),
  })) : null;
  const head = watch ? watch.previousElementSibling : null;
  const hb = head ? head.getBoundingClientRect() : null;
  const wb = watch ? watch.getBoundingClientRect() : null;
  const panel = pane.querySelector('.sim-panel');
  const pb = panel ? panel.getBoundingClientRect() : null;
  const run = RS.getSimRun(${JSON.stringify(m1Id)});
  const st = run ? run.config.state : null;
  const level = st && st.attrs.get(${JSON.stringify(m1Id)}) ? st.attrs.get(${JSON.stringify(m1Id)}).get('level') : null;
  return {
    pane: true, run: !!run, level, rows, defects: run && run.compileDefects ? run.compileDefects.map((d) => d.element + ': ' + d.detail) : null,
    box: hb && wb ? { x: pb ? pb.x : wb.x, y: hb.top, w: pb ? pb.width : wb.width, h: wb.bottom - hb.top } : null,
  };
})()`;

/** The State page (SimDataModal): its text, whether `level` and `0..3` appear, and its box. */
const STATE_PAGE = String.raw`(() => {
  const dlg = document.querySelector('.sim-roles-modal[aria-labelledby="sim-data-modal-title"]');
  if (!dlg) return { dialog: false };
  const text = (dlg.textContent || '').replace(/\s+/g, ' ').trim();
  const inputs = [...dlg.querySelectorAll('input, select, textarea')].map((e) => e.value).filter(Boolean);
  const b = dlg.getBoundingClientRect();
  return { dialog: true, text: text.slice(0, 600), inputs: inputs.slice(0, 30), level: /level : 0\.\.3/.test(text) || inputs.includes('level'), domain: text.includes('0..3') || inputs.includes('0..3'), box: { x: b.x, y: b.y, w: b.width, h: b.height } };
})()`;

async function clip(page: Page, file: string, box: { x: number; y: number; w: number; h: number }) {
    const x = Math.max(0, Math.round(box.x + box.w / 2 - 300));
    await page.screenshot({ path: `${CROPS}/${file}`, clip: { x, y: Math.max(0, Math.round(box.y)), width: 600, height: Math.max(40, Math.round(box.h)) } });
}

async function poll<T>(page: Page, expr: string, ms: number): Promise<T | null> {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        const v = await page.evaluate(expr).catch(() => null) as T | null;
        if (v) return v;
        await wait(page, 250);
    }
    return null;
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
await seed(ctx, true);
const page: Page = await ctx.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });
const result: any = { url: URL };

try {
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await poll(page, `!!(window.windoww && window.windoww.store && window.LPointerTargetable)`, 60000);
    await wait(page, 2000);
    const pid = await page.evaluate(IMPORT(readFileSync(FIXTURE, 'utf8'))) as string | null;
    if (!pid) throw new Error('import failed');
    await page.goto(`${URL}/#/project?id=${pid}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    const ids = await poll<{ mm: string; m1: string }>(page, LOADED, 120000);
    await wait(page, 3000);
    check('DemoESM opened', !!ids, JSON.stringify(ids));
    if (!ids) throw new Error('no DemoESM');

    result.cls = await page.evaluate(ADD_CLASS(ids.mm));
    note('Variable class', result.cls);
    check('the Variable class with domain and initial', !!(result.cls.cls && result.cls.domain && result.cls.initial), JSON.stringify(result.cls));
    if (!result.cls.cls) throw new Error('no Variable class');
    result.configure = await page.evaluate(CONFIGURE(ids.mm, result.cls));
    note('configure', result.configure);
    check('ESM profile and the three variable roles bound', result.configure.simProfile === 'extendedStateMachine'
        && result.configure.simVariable === result.cls.cls && result.configure.simVariableDomain === result.cls.domain
        && result.configure.simVariableInitial === result.cls.initial, JSON.stringify(result.configure));
    result.variable = await page.evaluate(ADD_VARIABLE(ids.mm, ids.m1, result.cls.cls));
    note('variable', result.variable);
    const decl = (result.variable.decls ?? []).find((d: any) => d.name === 'level');
    check('modelGlobals reads level: 0..3, initial 2, named by the instance', !!decl && decl.domain?.kind === 'range' && decl.domain.min === 0
        && decl.domain.max === 3 && decl.initial === 2 && decl.variable === result.variable.id && (result.variable.defects ?? []).length === 0,
        JSON.stringify({ decls: result.variable.decls, defects: result.variable.defects }));

    const tab = await page.evaluate(CLICK(`[...document.querySelectorAll('.dock-tab')].find((t) => t.textContent.trim() === 'demoESM')`)) as any;
    if (!tab.found) await page.evaluate(String.raw`(async () => { const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(window.LPointerTargetable.fromPointer(${JSON.stringify(ids.m1)})); })()`);
    await wait(page, 2000);
    await page.evaluate(CLICK(`${PANE(ids.m1)} && ${PANE(ids.m1)}.querySelector('.sim-panel__chip')`));
    await wait(page, 1500);
    await page.evaluate(CLICK(`${PANE(ids.m1)} && ${PANE(ids.m1)}.querySelector('button.sim-panel__btn[title="Reset"]')`));
    await wait(page, 1500);
    const r: any = await page.evaluate(READ(ids.m1));
    result.reset = r;
    note('Reset', r);
    check('Reset: the run holds level 2', r.run && r.level === 2, JSON.stringify({ run: r.run, level: r.level, defects: r.defects }));
    const row = (r.rows ?? []).find((x: any) => x.name === 'level');
    check('Watch list: a level row reading 2', !!row && /(^|\D)2(\D|$)/.test(row.value || row.text), JSON.stringify(r.rows));
    if (r.box) await clip(page, 'watch_600.png', { x: r.box.x, y: r.box.y - 8, w: r.box.w, h: r.box.h + 16 });

    // ── the State page: the model tab's Configure opens SimDataModal (sim-dcn-halting-visual.ts, run 5) ──
    const cfg = await page.evaluate(CLICK(`${PANE(ids.m1)} && ${PANE(ids.m1)}.querySelector('.sim-panel__configure')`)) as any;
    await wait(page, 1500);
    const sp: any = await page.evaluate(STATE_PAGE);
    result.statePage = { configure: cfg.found, ...sp };
    note('State page', result.statePage);
    check('State page: open', cfg.found && sp.dialog, JSON.stringify({ configure: cfg.found, dialog: sp.dialog }));
    check('State page: shows level and its domain text 0..3', !!sp.level && !!sp.domain, JSON.stringify({ level: sp.level, domain: sp.domain, text: sp.text }));
    // Anchored at the dialog's left edge: its globals list starts there (retry 1 centred it on a 1120 px dialog).
    if (sp.box) await clip(page, 'state_page_600.png', { x: sp.box.x, y: sp.box.y, w: 600, h: Math.min(sp.box.h, 700) });
    await page.keyboard.press('Escape');
} catch (e: any) {
    failures++;
    console.log(`FAIL  exception  ${e?.message ?? String(e)}`);
} finally {
    result.errors = errors;
    result.failures = failures;
    writeFileSync(OUT, JSON.stringify(result, null, 1));
    note('page errors', errors.length);
    for (const e of errors.slice(0, 8)) console.log(`      ${e}`);
    await browser.close();
    console.log(`${failures === 0 ? 'ALL GREEN' : `${failures} FAILED`}  out ${OUT}  crops ${CROPS}`);
    process.exit(failures === 0 ? 0 : 1);
}
