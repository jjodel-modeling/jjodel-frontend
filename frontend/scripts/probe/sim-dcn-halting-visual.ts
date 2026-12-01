/**
 * sim-dcn-halting-visual probe (P-2026-11-29-0056, R-SIM-149): the halting role in the app, on the Tank of
 * docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md §3 (the in-app twin of sim-dcn-halting.ts).
 *
 * Scene: DemoESM imported from `fixtures/scene_3_DemoESM.jjodel`, rewritten in the page through the L proxy as
 * sim-dcn-halting.ts rewrites it (locked = Low, unlocked = High, off = the unclassified state; coin fills, push drains;
 * `level` a model global 0..3), configured as the panel's Apply writes it (the Extended state machine preset), then
 * `simHalting` bound to the class of off. Reset, then coin, coin, push, coin, coin through the panel's input buttons:
 * the halt line reads «Halted: off is a halting state.», the run keeps level 2 with unlocked marked (σ as before the
 * step), status Halted, the inputs off, Step's top as at Reset. Then the roles dialog (Configure…) shows the Halting row.
 *
 * Crops 600 px wide in ~/.jjodel-lanes/P-2026-11-29-0056/crops/: halt_line_600.png, roles_dialog_600.png.
 *
 * Status (run 6, 2026-11-29): every check is green except the roles dialog. The model tab's Configure opens
 * SimDataModal, not the roles (run 5); in the metamodel tab, opened with DockManager.open2, the pane query finds no
 * Configure button (run 6). The Halting row has not been reached in the app; roles_dialog_600.png is not produced.
 *
 * Run:  ~/.local/bin/node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/probe/sim-dcn-halting-visual.ts \
 *         --port 3080 --id P-2026-11-29-0056
 */
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { seed } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3080/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const CROPS = `${homedir()}/.jjodel-lanes/P-2026-11-29-0056/crops`;
const OUT = new globalThis.URL('../smoke/_tmp_sim-dcn-halting-visual.json', import.meta.url).pathname;
const FIXTURE = new globalThis.URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url).pathname;
mkdirSync(CROPS, { recursive: true });

const note = (label: string, d: unknown) => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);
let failures = 0;
const check = (label: string, ok: boolean, detail: string) => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${detail}`);
};
const wait = (page: Page, ms: number) => page.waitForTimeout(ms);

const LEVEL = [{ name: 'level', metaclass: null, space: 'semantic', domain: { kind: 'range', min: 0, max: 3 }, initial: '0' }];
const PATH = ['coin', 'coin', 'push', 'coin', 'coin'];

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
    // No tab is required: the project opens on its dashboard (37a3dc87f), the model tab is opened below.
    return a && b ? { mm: a.id, m1: b.id } : null;
  } catch (e) { return null; }
})()`;

/** The Tank: the slots of sim-dcn-halting.ts rewrite(), written through the L proxy, then the deferred commit. */
const REWRITE = String.raw`(async () => {
  const w = window;
  const all = () => Object.values(w.windoww.store.getState().idlookup).filter((d) => d && typeof d === 'object');
  const L = (x) => w.LPointerTargetable.fromPointer(x);
  const obj = (n) => all().find((d) => d.className === 'DObject' && d.name === n);
  const id = (n) => obj(n).id;
  const set = (o, f, v) => { L(id(o))['$' + f].values = v; };
  set('locked', 'transitions', [id('tc'), id('tp')]);
  set('unlocked', 'transitions', [id('tu'), id('ts')]);
  set('tc', 'guard', ['model.[level] + 1 <= 1']);
  set('tc', 'effect', ['model.[level] := model.[level] + 1']);
  set('tp', 'guard', ['model.[level] + 1 == 2']);
  set('tp', 'effect', ['model.[level] := model.[level] + 1']);
  set('tp', 'event', [id('coin')]);
  set('ts', 'guard', ['model.[level] + 1 == 3']);
  set('ts', 'effect', ['model.[level] := model.[level] + 1']);
  set('ts', 'event', [id('coin')]);
  set('tu', 'guard', ['']);
  set('tu', 'effect', ['model.[level] := model.[level] - 1']);
  await new Promise((r) => setTimeout(r, 900));
  const idl = w.windoww.store.getState().idlookup;
  const read = (o, f) => { const x = idl[id(o)]; const v = (x.features || []).map((y) => idl[y]).find((y) => y && idl[y.instanceof] && idl[y.instanceof].name === f); return v ? v.values : 'no slot'; };
  const names = (vs) => (Array.isArray(vs) ? vs.map((p) => (idl[p] && idl[p].name) || p) : vs);
  return { locked: names(read('locked', 'transitions')), unlocked: names(read('unlocked', 'transitions')), tp: names(read('tp', 'event')), tu: read('tu', 'effect'), offClass: obj('off').instanceof, off: id('off') };
})()`;

/** The panel's Apply (console-errors-demo.ts CONFIGURE), the globals, then simHalting on the class of off. */
const CONFIGURE = (mmId: string, m1Id: string, offClass: string) => String.raw`(async () => {
  const w = window;
  const idl = () => w.windoww.store.getState().idlookup;
  const all = () => Object.values(idl()).filter((d) => d && typeof d === 'object');
  const L = (x) => w.LPointerTargetable.fromPointer(x);
  const RS = await import('/src/components/editor-v2/sim/simRoleStatus.ts');
  const SK = await import('/src/components/editor-v2/sim/metamodelSketch.ts');
  const MK = await import('/src/components/editor-v2/sim/modelMarkings.ts');
  const PR = await import('/src/model/simulation/simProfiles.ts');
  const C = await import('/src/model/simulation/stateAttributesCodec.ts');
  const mm = ${JSON.stringify(mmId)}, m1 = ${JSON.stringify(m1Id)};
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
  L(m1).state = { simStateAttributes: C.encodeStateAttributes(${JSON.stringify(LEVEL)}) };
  await new Promise((r) => setTimeout(r, 300));
  L(mm).state = { simHalting: ${JSON.stringify(offClass)} };
  await new Promise((r) => setTimeout(r, 500));
  const s = idl()[mm]._state || {};
  return { patch: Object.keys(res.patch).sort(), simHalting: s.simHalting || null, simProfile: s.simProfile || null };
})()`;

const PANE = (m1Id: string) => `(document.querySelector('[role="tabpanel"][aria-labelledby$="-tab-${m1Id}"]'))`;
const CLICK = (expr: string) => String.raw`(() => { const el = ${expr}; if (!el) return { found: false }; el.click(); return { found: true }; })()`;
const EVENT = (m1Id: string, label: string) =>
    `(${PANE(m1Id)} && [...${PANE(m1Id)}.querySelectorAll('button.sim-panel__event')].find((b) => (b.querySelector('span') || b).textContent.trim() === ${JSON.stringify(label)}))`;

/** The panel's lines, the inputs and Step's top from the DOM; level, marking and halt from the run. */
const READ = (m1Id: string) => String.raw`(async () => {
  const RS = await import('/src/components/editor-v2/sim/simRunState.ts');
  const pane = ${PANE(m1Id)};
  if (!pane) return { pane: false };
  const step = pane.querySelector('button.sim-panel__btn[title^="Step"]');
  const halt = pane.querySelector('.sim-panel__hint--halt');
  const hr = halt ? halt.getBoundingClientRect() : null;
  const events = [...pane.querySelectorAll('button.sim-panel__event')].map((b) => ({ label: ((b.querySelector('span') || b).textContent || '').trim(), on: !b.disabled }));
  const status = [...pane.querySelectorAll('.sim-panel__status-line')].map((e) => (e.getAttribute('title') || e.textContent || '').trim());
  const panel = pane.querySelector('.sim-panel');
  const r = panel ? panel.getBoundingClientRect() : null;
  const run = RS.getSimRun(${JSON.stringify(m1Id)});
  const idl = window.windoww.store.getState().idlookup;
  const st = run ? run.config.state : null;
  const level = st && st.attrs.get(${JSON.stringify(m1Id)}) ? st.attrs.get(${JSON.stringify(m1Id)}).get('level') : null;
  const marking = st ? [...st.marking].filter(([, k]) => k !== 0).map(([p]) => (idl[p] && idl[p].name) || p).join(',') : null;
  return {
    pane: true, stepTop: step ? step.getBoundingClientRect().top : null,
    halt: halt ? { text: (halt.textContent || '').trim(), title: halt.getAttribute('title') || '', top: hr.top, height: hr.height } : null,
    events, status, level, marking, runHalt: run && run.halt ? run.halt : null, trace: run && run.trace ? run.trace.length : 0,
    lastKind: run && run.trace && run.trace.length ? run.trace[run.trace.length - 1].kind : null,
    panel: r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null,
  };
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
    if (!ids) note('not loaded', await page.evaluate(String.raw`(() => { try { const all = Object.values(window.windoww.store.getState().idlookup).filter((d) => d && d.className === 'DModel'); return { models: all.map((d) => d.name + (d.isMetamodel ? ':mm' : '')), tabs: document.querySelectorAll('.dock-tab').length, hash: location.hash }; } catch (e) { return String(e); } })()`).catch((e) => String(e)));
    await wait(page, 3000);
    check('DemoESM opened', !!ids, JSON.stringify(ids));
    if (!ids) throw new Error('no DemoESM');

    result.rewrite = await page.evaluate(REWRITE);
    note('rewrite', result.rewrite);
    // A shorter list written through the proxy leaves a trailing null (measured, retry 2: locked read [tc, tp, null]); the run drops it.
    const named = (v: unknown) => JSON.stringify(Array.isArray(v) ? v.filter((x) => x != null) : v);
    check('the Tank rewrite landed', named(result.rewrite.locked) === '["tc","tp"]' && JSON.stringify(result.rewrite.unlocked) === '["tu","ts"]' && JSON.stringify(result.rewrite.tp) === '["coin"]', JSON.stringify(result.rewrite));
    result.configure = await page.evaluate(CONFIGURE(ids.mm, ids.m1, result.rewrite.offClass));
    note('configure', result.configure);
    check('simHalting bound to the class of off', result.configure.simHalting === result.rewrite.offClass, JSON.stringify(result.configure));

    const tab = await page.evaluate(CLICK(`[...document.querySelectorAll('.dock-tab')].find((t) => t.textContent.trim() === 'demoESM')`)) as any;
    if (!tab.found) await page.evaluate(String.raw`(async () => { const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(window.LPointerTargetable.fromPointer(${JSON.stringify(ids.m1)})); })()`);
    await wait(page, 2000);
    await page.evaluate(CLICK(`${PANE(ids.m1)} && ${PANE(ids.m1)}.querySelector('.sim-panel__chip')`));
    await wait(page, 1500);
    await page.evaluate(CLICK(`${PANE(ids.m1)} && ${PANE(ids.m1)}.querySelector('button.sim-panel__btn[title="Reset"]')`));
    await wait(page, 1500);
    const base: any = await page.evaluate(READ(ids.m1));
    result.base = base;
    note('Reset', base);
    check('Reset: no halt line, level 0, locked marked', base.pane && base.halt === null && base.level === 0 && base.marking === 'locked', JSON.stringify({ halt: base.halt, level: base.level, marking: base.marking, status: base.status }));

    result.steps = [];
    for (const [i, e] of PATH.entries()) {
        const c = await page.evaluate(CLICK(EVENT(ids.m1, e))) as any;
        await wait(page, 1200);
        const r: any = await page.evaluate(READ(ids.m1));
        result.steps.push({ input: e, found: c.found, ...r });
        note(`step ${i + 1} ${e}`, { found: c.found, kind: r.lastKind, level: r.level, marking: r.marking, halt: r.halt?.text ?? null, status: r.status, stepTop: r.stepTop });
    }
    const s4 = result.steps.slice(0, 4);
    check('steps 1-4 fire, levels 1, 2, 1, 2', s4.every((r: any) => r.found && r.lastKind === 'fired') && s4.map((r: any) => r.level).join() === '1,2,1,2', JSON.stringify(s4.map((r: any) => [r.lastKind, r.level])));
    const h = result.steps[4];
    check('step 5: the halt line reads «Halted: off is a halting state.»', h.halt?.text === 'Halted: off is a halting state.', JSON.stringify(h.halt));
    check('step 5: halted, σ as before the step (level 2, unlocked marked)', h.lastKind === 'halted' && h.level === 2 && h.marking === 'unlocked', JSON.stringify({ kind: h.lastKind, level: h.level, marking: h.marking }));
    check('step 5: run.halt is { halting, off }', h.runHalt?.kind === 'halting' && h.runHalt?.place === result.rewrite.off, JSON.stringify(h.runHalt));
    check('step 5: every input off', h.events.length > 0 && h.events.every((x: any) => !x.on), JSON.stringify(h.events));
    // Reset's one-line status sits Step 28 px lower than any fired step (measured, retry 2: 873 at Reset, 845 at steps 1-4):
    // the halt is measured against the step before it.
    const prev = result.steps[3];
    check('step 5: Step\'s top unchanged from step 4', h.stepTop === prev.stepTop, `${prev.stepTop} → ${h.stepTop} (Reset ${base.stepTop})`);
    if (h.halt && h.panel) await clip(page, 'halt_line_600.png', { x: h.panel.x, y: h.halt.top - 12, w: h.panel.w, h: (h.stepTop ?? h.halt.top + 40) - h.halt.top + 40 });

    // ── the roles dialog: the Halting row ──────────────────────────────────────────────────────
    // The model tab's Configure opens SimDataModal (measured, run 5: only `Add attribute` and the declarations); the roles
    // dialog, SimRolesModal, opens from the metamodel tab's panel.
    await page.keyboard.press('Escape');
    await page.evaluate(String.raw`(async () => { const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(window.LPointerTargetable.fromPointer(${JSON.stringify(ids.mm)})); })()`);
    await wait(page, 3000);
    const cfg = await page.evaluate(CLICK(`${PANE(ids.mm)} && ${PANE(ids.mm)}.querySelector('.sim-panel__configure')`)) as any;
    await wait(page, 1500);
    // Halting is an edit role of the ESM profile: its row sits in the Optional fold, closed at open (SimRolesModal.tsx).
    result.optional = await page.evaluate(CLICK(`[...document.querySelectorAll('.sim-roles-modal__fold')].find((b) => /Optional/.test(b.textContent || '') && b.getAttribute('aria-expanded') === 'false')`));
    await wait(page, 800);
    // What the dialog shows (measured, run 4: no Optional fold found, roles view expected since the bag holds simProfile).
    result.dialogDump = await page.evaluate(String.raw`(() => { const dlg = document.querySelector('.sim-roles-modal[aria-labelledby="sim-roles-modal-title"]'); if (!dlg) return null; return { picker: !!dlg.querySelector('.sim-roles-modal__kinds'), folds: [...dlg.querySelectorAll('.sim-roles-modal__fold')].map((b) => [(b.textContent || '').trim(), b.getAttribute('aria-expanded')]), labels: [...dlg.querySelectorAll('.sim-roles-modal__label')].map((l) => (l.textContent || '').trim()), buttons: [...dlg.querySelectorAll('button')].map((b) => (b.textContent || '').trim()).filter(Boolean).slice(0, 30) }; })()`);
    note('dialog dump', result.dialogDump);
    const row: any = await page.evaluate(String.raw`(() => {
      const dlg = document.querySelector('.sim-roles-modal[aria-labelledby="sim-roles-modal-title"]');
      if (!dlg) return { dialog: false };
      const label = [...dlg.querySelectorAll('.sim-roles-modal__label')].find((l) => (l.textContent || '').trim() === 'Halting');
      const r = label ? label.closest('.sim-roles-modal__row') : null;
      if (r) r.scrollIntoView({ block: 'center' });
      const b = r ? r.getBoundingClientRect() : null;
      const d = dlg.getBoundingClientRect();
      return { dialog: true, row: !!r, text: r ? (r.textContent || '').trim().slice(0, 160) : null, box: b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null, dlg: { x: d.x, y: d.y, w: d.width, h: d.height } };
    })()`);
    await wait(page, 500);
    const row2: any = row.row ? await page.evaluate(String.raw`(() => { const dlg = document.querySelector('.sim-roles-modal[aria-labelledby="sim-roles-modal-title"]'); const label = [...dlg.querySelectorAll('.sim-roles-modal__label')].find((l) => (l.textContent || '').trim() === 'Halting'); const b = label.closest('.sim-roles-modal__row').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; })()`) : null;
    result.roles = { configure: cfg.found, ...row, after: row2 };
    note('roles dialog', result.roles);
    check('the roles dialog shows the Halting row', cfg.found && row.dialog && row.row, JSON.stringify({ configure: cfg.found, dialog: row.dialog, text: row.text }));
    if (row2) await clip(page, 'roles_dialog_600.png', { x: row2.x, y: row2.y - 80, w: row2.w, h: row2.h + 160 });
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
