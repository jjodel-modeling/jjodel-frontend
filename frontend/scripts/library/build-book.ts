/**
 * build-book (P-2026-12-10-1400): the book's gallery projects, built in a running app from the published version 1
 * of «Traffic light» and saved as the project files the Templates page clones (R-LIB-9: a new version, never a
 * rewrite). Plan and API map: docs/discovery/discovery_2026-12-10_book_projects_build.md.
 *
 * For each project, in a fresh browser context: the base package is stored as the browser stores a saved project and
 * opened; the label is set; then every addition goes through the app's own write paths, the ones the gestures of
 * the book's chapters use:
 *   - a metamodel: New metamodel (`createM2`), then its classes by the Console's JjScript executor at M2;
 *   - a model: New model (`createM1`, named), then its objects by JjScript at M1;
 *   - Chapter 9 rules: `createValidationRule` + `updateValidationRule` (the rule authoring surface);
 *   - Chapter 12 generator: the import dialog's commit (`decodeGeneratorFile` → `planImport` → `applyImportPlan`);
 *   - Chapter 14 environment: the configuration wizard's writes (`DEnvironmentConfig`, `DProfile`, permissions);
 *   - Chapter 16 Timing: the Dependencies field and the cross flags of the properties panel, the slots by the
 *     reference picker's write;
 *   - saved scripts: the script list's `addScript`, written as `writeProjectScripts` writes it (no tab opened);
 *   - Chapter 11 transformations: `createTransformation`, written on `DProject.transformations` as ProjectEditor does.
 * The Chapter 10 binding needs no build: «Traffic light (initial state)» version 1 carries it (`_state` of StateMachine).
 * Each new model's editor is opened once, the first viewpoint stays active, and Navbar's File → «Download Project»
 * writes the file.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe <worktree> frontend/scripts/library/build-book.ts --port 3098 --id <P-id>
 * Env:  BOOK_ID       one project id (default: all)
 *       BOOK_REWRITE  the outputs it may overwrite, `<id>@<n>` comma separated
 */
import { chromium, type Browser, type Page } from '@playwright/test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { seed } from '../smoke/states.ts';
import {
    CH9_RULES, CH11_METAMODELS, CH11_MODELS, CH11_TRANSFORMATIONS, ENVIRONMENT, SCRIPTS, TIMING,
    type BookMetamodel, type BookModel, type BookRule, type BookScript, type BookTransformation,
} from './gallery/book/sources.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3098/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const GALLERY = new globalThis.URL('../../public/library/gallery', import.meta.url).pathname;
const BOOK = '/Users/juridirocco/Desktop/jjodel_book/author/examples';

interface Project {
    id: string; version: number; label: string; base: string;
    metamodels?: BookMetamodel[]; models?: BookModel[]; rules?: BookRule[]; generator?: string;
    environment?: boolean; timing?: boolean; scripts?: BookScript[]; transformations?: BookTransformation[];
}

const PROJECTS: Project[] = [
    { id: 'book-traffic-light', version: 2, label: 'Traffic light', base: `${GALLERY}/book-traffic-light/1.jjodel`,
      rules: CH9_RULES, generator: `${BOOK}/StateMachine.StateMachineJs.generator.json`, environment: true, timing: true, scripts: SCRIPTS },
    { id: 'book-transformations', version: 1, label: 'Book transformations', base: `${GALLERY}/book-traffic-light/1.jjodel`,
      metamodels: CH11_METAMODELS, models: CH11_MODELS, transformations: CH11_TRANSFORMATIONS },
];

const IDS = process.env.BOOK_ID ? [process.env.BOOK_ID] : PROJECTS.map(p => p.id);
const REWRITE = new Set((process.env.BOOK_REWRITE || '').split(',').filter(Boolean));

let failures = 0;
const check = (label: string, ok: boolean, detail: unknown) => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
};
const wait = (page: Page, ms: number) => page.waitForTimeout(ms);
const J = JSON.stringify;

async function poll<T>(page: Page, expr: string, ms: number): Promise<T | null> {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        const v = await page.evaluate(expr).catch(() => null) as T | null;
        if (v) return v;
        await wait(page, 250);
    }
    return null;
}

/** Shared in-page helpers: the project, a metamodel by name, its classes, an object of a model by name. */
const PRELUDE = String.raw`
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const P = () => window.LProject.getProject();
  const lk = () => window.windoww.store.getState().idlookup;
  const mmNamed = (n) => P().metamodels.find((m) => m.name === n);
  const modelNamed = (n) => P().models.find((m) => !m.isMetamodel && m.name === n);
  const classesOf = (mm) => mm.packages.flatMap((k) => k.classes);
  const classNamed = (mm, n) => classesOf(mm).find((c) => c.name === n);
  const objectNamed = (m, n) => (m.allSubObjects || m.objects || []).find((o) => o.name === n);
  const failed = (res) => res.filter((r) => !r.success).map((r) => r.message || r.error || JSON.stringify(r).slice(0, 200));
  // One line at a time, as a user types them in the Console: a batch resolves a class created on the line before
  // against a store that has not caught up (BOOK_BATCH=1 runs the batch, to measure it).
  const runLines = async (js, text, pid, modelId, mmId, level) => {
    if (${process.env.BOOK_BATCH === '1'}) return js.executeScript(text, pid, modelId, mmId, level);
    const out = [];
    for (const line of text.split('\n').filter((l) => l.trim())) { out.push(...await js.executeScript(line, pid, modelId, mmId, level)); await sleep(/^create (abstract )?class /.test(line.trim()) ? 800 : 250); }
    return out;
  };
`;

const INFO = String.raw`(async () => {
  try {
    ${PRELUDE}
    const p = P(); if (!p) return null;
    const objs = Object.values(lk()).filter((d) => d && d.className === 'DObject');
    const under = (id, root) => { let d = lk()[id]; for (let i = 0; d && i < 60; i++) { if (d.father === root) return true; d = lk()[d.father]; } return false; };
    return { id: p.id, name: p.name,
      metamodels: p.metamodels.map((m) => ({ id: m.id, name: m.name, classes: classesOf(m).length })),
      models: p.models.filter((m) => !m.isMetamodel).map((m) => ({ id: m.id, name: m.name, objects: objs.filter((o) => under(o.id, m.id)).length })),
      viewpoint: window.windoww.store.getState().viewpoint, active: lk()[p.id].activeViewpoint };
  } catch (e) { return null; }
})()`;

const STORE = (text: string) => String.raw`(() => {
  const json = JSON.parse(${J(text)});
  const a = JSON.parse(localStorage.getItem('projects') || '[]').filter((p) => p.id !== json.id);
  a.push(json);
  localStorage.setItem('projects', JSON.stringify(a));
  return json.id;
})()`;

const DOWNLOAD_ENTRY = String.raw`(() => {
  const li = [...document.querySelectorAll('li')].find((l) => { const s = l.querySelector(':scope > label span span'); return s && s.textContent.trim() === 'Download Project'; });
  if (!li) return false;
  li.click();
  return true;
})()`;

const METAMODEL = (m: BookMetamodel) => String.raw`(async () => {
  ${PRELUDE}
  const nav = await import('/src/pages/components/Navbar.tsx');
  const js = await import('/src/jjscript/index.ts');
  nav.createM2(P(), ${J(m.name)});
  await sleep(1500);
  const mm = mmNamed(${J(m.name)});
  if (!mm) return { error: 'no metamodel' };
  const res = await runLines(js, ${J(m.m2)}, P().id, undefined, mm.id, 'M2');
  await sleep(500);
  return { id: mm.id, commands: res.length, failed: failed(res), classes: classesOf(mmNamed(${J(m.name)})).map((c) => c.name) };
})()`;

const MODEL = (m: BookModel) => String.raw`(async () => {
  ${PRELUDE}
  const nav = await import('/src/pages/components/Navbar.tsx');
  const js = await import('/src/jjscript/index.ts');
  const mm = mmNamed(${J(m.of)});
  if (!mm) return { error: 'no metamodel ${m.of}' };
  const lm = nav.createM1(P(), mm, false, ${J(m.name)});
  await sleep(1000);
  const res = await runLines(js, ${J(m.m1)}, P().id, lm.id, mm.id, 'M1');
  await sleep(500);
  return { id: lm.id, commands: res.length, failed: failed(res) };
})()`;

const RULES = (rules: BookRule[]) => String.raw`(async () => {
  ${PRELUDE}
  const va = await import('/src/model/validation/validationAuthoring.ts');
  const sm = mmNamed('StateMachine');
  const made = [];
  for (const r of ${J(rules)}) {
    const cls = classNamed(sm, r.context);
    if (!cls) return { error: 'no class ' + r.context };
    const rule = va.createValidationRule(cls.id);
    await sleep(300);
    va.updateValidationRule(rule.id, { name: r.name, body: r.body, message: r.message, enabled: r.enabled });
    await sleep(200);
    const d = lk()[rule.id];
    made.push(d.name + ':' + d.enabled);
  }
  return { made, all: Object.values(lk()).filter((d) => d && d.className === 'DValidationRule').map((d) => d.name) };
})()`;

const GENERATOR = (text: string) => String.raw`(async () => {
  ${PRELUDE}
  const gf = await import('/src/codegen/engine/generatorFile.ts');
  const gt = await import('/src/codegen/ui/generatorTransfer.ts');
  const sm = mmNamed('StateMachine');
  const decoded = gf.decodeGeneratorFile(${J(text)});
  const plan = gf.planImport(decoded.generators, decoded.generators.map(() => sm.id), gt.storedGenerators, {}, undefined);
  const ok = gt.applyImportPlan(plan);
  await sleep(500);
  return { ok, problems: decoded.problems.map((p) => p.message), errors: plan.errors, collisions: plan.collisions.length,
           stored: Object.keys(gt.storedGenerators(sm.id) || {}).length };
})()`;

const ENV = String.raw`(async () => {
  ${PRELUDE}
  const j = await import('/src/joiner/index.ts');
  const env = ${J(ENVIRONMENT)};
  const sm = mmNamed('StateMachine');
  const id = (n) => classNamed(sm, n).id;
  const cfg = j.DEnvironmentConfig.getOrCreate(P().id);
  j.SetFieldAction.new(cfg.id, 'topLevelTypes', env.topLevel.map(id), '', true);
  const prof = j.DProfile.new(cfg.id, env.profile);
  await sleep(200);
  j.SetFieldAction.new(cfg.id, 'profiles', [...(lk()[cfg.id].profiles || []), prof.id], '', true);
  const perms = {};
  for (const [n, v] of Object.entries(env.permissions)) perms[id(n)] = v;
  j.SetFieldAction.new(prof.id, 'typePermissions', perms, '', false);
  await sleep(300);
  const c = lk()[cfg.id], pr = lk()[prof.id];
  return { topLevel: c.topLevelTypes.map((x) => lk()[x].name), profiles: c.profiles.map((x) => lk()[x].name),
           permissions: Object.fromEntries(Object.entries(pr.typePermissions).map(([k, v]) => [lk()[k].name, v])) };
})()`;

/** Chapter 16: Timing depends on StateMachine; Timer extends NamedElement and points at State and Event across the
 *  boundary (cross flags); TrafficLightTiming depends on TrafficLight; three timers, their slots set as the
 *  reference picker sets them (JjScript's set cannot reach another model, the book says so). */
const TIMING_STEP = String.raw`(async () => {
  ${PRELUDE}
  const nav = await import('/src/pages/components/Navbar.tsx');
  const js = await import('/src/jjscript/index.ts');
  const t = ${J(TIMING)};
  const sm = mmNamed('StateMachine'), tl = modelNamed('TrafficLight');
  nav.createM2(P(), t.metamodel);
  await sleep(1500);
  const tm = mmNamed(t.metamodel);
  const r1 = await runLines(js, t.m2, P().id, undefined, tm.id, 'M2');
  tm.dependencies = [sm.id];
  await sleep(300);
  const timer = classNamed(mmNamed(t.metamodel), 'Timer');
  timer.allowCrossReference = true;
  await sleep(300);
  const r2 = await runLines(js, 'Timer extends NamedElement\ncreate reference state in Timer type State [1]\ncreate reference fires in Timer type Event [1]', P().id, undefined, tm.id, 'M2');
  await sleep(500);
  const timer2 = classNamed(mmNamed(t.metamodel), 'Timer');
  for (const r of timer2.references) { r.allowCrossReference = true; }
  await sleep(300);
  const lm = nav.createM1(P(), mmNamed(t.metamodel), false, t.model);
  await sleep(1000);
  lm.dependencies = [tl.id];
  await sleep(300);
  const lines = t.timers.flatMap((x) => ['create instance of Timer "' + x.name + '"', 'set ' + x.name + '.name = "' + x.name + '"', 'set ' + x.name + '.duration = ' + x.duration]);
  const r3 = await runLines(js, lines.join('\n'), P().id, lm.id, tm.id, 'M1');
  await sleep(500);
  const tlm = modelNamed('TrafficLight'), tim = modelNamed(t.model);
  const event = objectNamed(tlm, 'timerExpired');
  await sleep(1500);
  const slots = [];
  for (const pass of [1, 2]) for (const x of t.timers) {
    const o = objectNamed(tim, x.name), s = objectNamed(tlm, x.state);
    if (!o || !s || !event) { if (pass === 2) slots.push(x.name + ': missing'); continue; }
    o.features.find((f) => f.name === 'state').values = [s.id];
    o.features.find((f) => f.name === 'fires').values = [event.id];
    await sleep(200);
    const fv = (n) => (lk()[o.features.find((f) => f.name === n).id].values || []).map((v) => lk()[v] && lk()[v].name);
    if (pass === 2) slots.push(x.name + ': ' + fv('state').join() + '/' + fv('fires').join());
  }
  const cls = classNamed(mmNamed(t.metamodel), 'Timer');
  return { failed: [...failed(r1), ...failed(r2), ...failed(r3)], extends: (cls.extends || []).map((c) => c.name),
           refs: cls.references.map((r) => r.name + ':' + (r.type && r.type.name) + ':' + r.allowCrossReference),
           mmDeps: (lk()[tm.id].dependencies || []).map((x) => lk()[x].name), mDeps: (lk()[lm.id].dependencies || []).map((x) => lk()[x].name), slots };
})()`;

const SCRIPTS_STEP = (scripts: BookScript[]) => String.raw`(async () => {
  ${PRELUDE}
  const ps = await import('/src/components/scripts/projectScripts.ts');
  const j = await import('/src/joiner/index.ts');
  const sm = mmNamed('StateMachine');
  let list = ps.readScripts(lk()[P().id]);
  for (const s of ${J(scripts)}) {
    const out = ps.addScript(list, { name: s.name, text: s.text, level: s.level, metamodelId: s.level === 'M1' ? sm.id : undefined });
    list = out.scripts;
  }
  j.SetFieldAction.new(P().id, 'scripts', list, '', false);
  await sleep(300);
  return (lk()[P().id].scripts || []).map((s) => s.name + ':' + s.level);
})()`;

const TRANSFORMATIONS = (ts: BookTransformation[]) => String.raw`(async () => {
  ${PRELUDE}
  const tt = await import('/src/jjtl/types/transformation.ts');
  const j = await import('/src/joiner/index.ts');
  const list = [...(lk()[P().id].transformations || [])];
  for (const t of ${J(ts)}) {
    const src = mmNamed(t.from), tgt = mmNamed(t.to);
    if (!src || !tgt) return { error: 'no metamodel ' + t.from + ' or ' + t.to };
    const e = tt.createTransformation(t.name, src.id, src.name, tgt.id, tgt.name);
    e.code = t.code;
    list.push(e);
  }
  j.SetFieldAction.new(P().id, 'transformations', list, '', false);
  await sleep(300);
  return (lk()[P().id].transformations || []).map((t) => t.name + ':' + t.sourceMetamodelName + '->' + t.targetMetamodelName);
})()`;

async function build(browser: Browser, spec: Project): Promise<void> {
    const ref = `${spec.id}@${spec.version}`;
    const out = `${GALLERY}/${spec.id}/${spec.version}.jjodel`;
    if (existsSync(out) && !REWRITE.has(ref)) { check(`${ref}: is not rewritten (BOOK_REWRITE=${ref} to overwrite)`, false, out); return; }
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
    await seed(ctx, true);
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e: Error) => errors.push('pageerror: ' + e.message));
    try {
        await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
        await poll(page, `!!(window.windoww && window.windoww.store && window.LPointerTargetable)`, 120000);
        const json = JSON.parse(readFileSync(spec.base, 'utf8'));
        const pid = await page.evaluate(STORE(JSON.stringify(json))) as string;
        await page.goto(`${URL}/?open=${encodeURIComponent(pid)}#/project?id=${pid}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
        const opened = await poll<any>(page, `(async () => { const i = await ${INFO}; return i && i.id === ${J(pid)} ? i : null; })()`, 120000);
        check(`${ref}: the base ${spec.base.split('/').slice(-2).join('/')} is open`, !!opened, opened?.name ?? '');
        if (!opened) return;
        await wait(page, 3000);
        if (opened.name !== spec.label) {
            await page.evaluate(`window.LProject.getProject().name = ${J(spec.label)}`);
            await wait(page, 300);
        }

        for (const m of spec.metamodels ?? []) {
            const got = await page.evaluate(METAMODEL(m)) as any;
            check(`${ref}: metamodel ${m.name} built by JjScript`, !!got && !got.error && got.failed.length === 0, got);
            await page.keyboard.press('Escape');
        }
        for (const m of spec.models ?? []) {
            const got = await page.evaluate(MODEL(m)) as any;
            check(`${ref}: model ${m.name} of ${m.of} built by JjScript`, !!got && !got.error && got.failed.length === 0, got);
        }
        if (spec.rules) {
            const got = await page.evaluate(RULES(spec.rules)) as any;
            check(`${ref}: the Chapter 9 rules`, !!got && !got.error && got.made.length === spec.rules.length, got);
        }
        if (spec.generator) {
            const got = await page.evaluate(GENERATOR(readFileSync(spec.generator, 'utf8'))) as any;
            check(`${ref}: the Chapter 12 generator is imported`, !!got && got.ok && got.problems.length === 0 && got.errors.length === 0, got);
        }
        if (spec.environment) {
            const got = await page.evaluate(ENV) as any;
            check(`${ref}: the Chapter 14 environment`, !!got && got.profiles?.[0] === ENVIRONMENT.profile, got);
        }
        if (spec.timing) {
            const got = await page.evaluate(TIMING_STEP) as any;
            const ok = !!got && got.failed.length === 0 && got.extends.includes('NamedElement') && got.slots.every((s: string) => !s.includes('missing') && /\/timerExpired$/.test(s));
            check(`${ref}: the Chapter 16 Timing and TrafficLightTiming`, ok, got);
        }
        if (spec.scripts) {
            const got = await page.evaluate(SCRIPTS_STEP(spec.scripts)) as any;
            check(`${ref}: ${spec.scripts.length} saved scripts`, Array.isArray(got) && got.length === spec.scripts.length, got);
        }
        if (spec.transformations) {
            const got = await page.evaluate(TRANSFORMATIONS(spec.transformations)) as any;
            check(`${ref}: ${spec.transformations.length} transformations`, Array.isArray(got) && got.length === spec.transformations.length, got);
        }

        const info = await page.evaluate(INFO) as any;
        for (const m of info.models) {
            await page.evaluate(String.raw`(async () => { const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(window.LPointerTargetable.fromPointer(${J(m.id)})); })()`);
            await wait(page, 2500);
        }
        const after = await page.evaluate(INFO) as any;
        check(`${ref}: the first viewpoint is still the active one`, after.viewpoint === opened.viewpoint && after.active === opened.active, { before: opened.active, after: after.active });
        console.log(`INFO  ${ref}  ${J({ metamodels: after.metamodels.map((m: any) => `${m.name}:${m.classes}`), models: after.models.map((m: any) => `${m.name}:${m.objects}`) })}`);

        const download = page.waitForEvent('download', { timeout: 60000 });
        const clicked = await page.evaluate(DOWNLOAD_ENTRY) as boolean;
        check(`${ref}: File → Download Project`, clicked, '');
        if (!clicked) return;
        const file = await download;
        await file.saveAs(out);
        const saved = JSON.parse(readFileSync(out, 'utf8'));
        check(`${ref}: the download is a project file named ${spec.label}`, saved.name === spec.label && typeof saved.state === 'string', `${statSync(out).size} bytes`);
        check(`${ref}: no page error`, errors.length === 0, errors.slice(0, 3));
    } finally {
        await ctx.close();
    }
}

const browser = await chromium.launch();
console.log(`url=${URL}`);
try {
    for (const id of IDS) {
        const spec = PROJECTS.find(p => p.id === id);
        if (!spec) { check(`${id}: is a book project`, false, ''); continue; }
        await build(browser, spec);
    }
} finally {
    await browser.close();
}
console.log(failures ? `FAILURES ${failures}` : 'ALL GREEN');
process.exit(failures ? 1 : 0);
