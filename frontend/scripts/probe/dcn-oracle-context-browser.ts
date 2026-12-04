/**
 * dcn-oracle-context-browser (P-2026-12-01-1041, slice f3 of dcn_to_esm): the app half of the context comparison of
 * dcn-oracle-context.ts. Run that file first: it writes the ranged drone export and the stand-in's measure.
 *
 * The ranged drone export (`.agent-logs/dcn-drone-ranged.jjodel`) imported on this probe's dev server, the project
 * opened, then in the page the DCN run started as SimulationPanel.tsx starts it: `startRun(lookup, modelid,
 * configModelId, projectIdOfUser(), buildEvalContext)`, seed 4242 as the oracle's. `measureContext` (its source, with
 * its imports from the dev server) runs on that run, and its result is compared with the stand-in's, name by name, at
 * Reset and after the same 20 seeded steps; the walk and σ after it are compared too.
 *
 * Zero differences: the stand-in is equivalent to `buildEvalContext` on the drone for every name the DCN texts read.
 * Any difference is printed with the site, the name and the configuration. The control: the same run started on an
 * empty pool (`{ instances: [], classes: [] }`) must differ from the app's, or the comparison is blind.
 *
 * Run:  node frontend/scripts/lane-run.mjs probe ~/jjodel-w-dcnf3 frontend/scripts/probe/dcn-oracle-context-browser.ts \
 *         --port 3173 --id P-2026-12-01-1041
 * Out:  .agent-logs/dcn-oracle-context-app.json
 */
import { chromium } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { seed } from '../smoke/states.ts';
import { compareMeasures, CONTEXT_FIRST_SEED, CONTEXT_STEPS, LOGS, measureContext, NODE_OUT, RANGED_EXPORT } from './dcn-oracle-context.ts';
import type { ContextMeasure } from './dcn-oracle-context.ts';

const URL_ = (process.env.PROBE_URL || 'http://localhost:3173/').replace(/\/$/, '');
const APP_OUT = new URL('dcn-oracle-context-app.json', LOGS);

const { ev } = await import('./bpmn-lanes-fixture.ts');

let failures = 0;
const check = (label: string, ok: boolean, detail: unknown = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 3000)}`);
};
const meas = (label: string, v: unknown): void => console.log(`MEAS  ${label}  ${typeof v === 'string' ? v : JSON.stringify(v).slice(0, 4000)}`);

const browser = await chromium.launch();
try {
    if (!existsSync(NODE_OUT) || !existsSync(RANGED_EXPORT)) throw new Error('run dcn-oracle-context.ts first');
    const standIn: ContextMeasure = JSON.parse(readFileSync(NODE_OUT, 'utf8'));
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await seed(ctx, true);
    await ctx.addInitScript(() => { (globalThis as any).__name = (f: any) => f; });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(`${URL_}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await page.waitForTimeout(5000);
    const imported = await ev<{ id: string | null }>(page, `
        const api = await import('/src/api/persistance/projects.ts');
        const list = () => JSON.parse(localStorage.getItem('projects') || '[]');
        const before = list().length;
        await api.ProjectsApi.importFromText(a);
        for (let i = 0; i < 75 && list().length <= before; i++) await new Promise((r) => setTimeout(r, 200));
        const l = list(); return { id: l.length > before ? l[l.length - 1].id : null };`, readFileSync(RANGED_EXPORT, 'utf8'), 0);
    if (!imported.id) throw new Error('the export did not import');
    await page.goto(`${URL_}/#/project?id=${imported.id}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await page.waitForTimeout(9000);

    type PageOut = { error?: string; ids?: unknown; measure?: ContextMeasure; control?: ContextMeasure | null };
    const out: PageOut = await ev<PageOut>(page, `
        const bridge = await import('/src/components/editor-v2/sim/simBridge.ts');
        const runs = await import('/src/components/editor-v2/sim/simDcnRuns.ts');
        const js = await import('/src/jjscript/index.ts');
        const handles = await import('/src/model/simulation/dcn/dcnHandles.ts');
        const gc = await import('/src/model/simulation/guardContext.ts');
        const evaluator = await import('/src/jjel/evaluator/index.ts');
        const parser = await import('/src/jjel/parser/index.ts');
        const transform = await import('/src/jjel/transform/index.ts');
        const substitute = await import('/src/jjel/transform/substitute.ts');
        const oracle = await import('/src/model/dcn/dcnOracle.ts');
        const lookup = w.store.getState().idlookup;
        const project = w.LProject.getProject();
        const m1 = project.models.find((x) => !x.isMetamodel);
        const mmFromModel = lookup[m1.id]?.instanceof;
        const mm = typeof mmFromModel === 'string' ? mmFromModel : project.metamodels[0]?.id;
        // projectIdOfUser() of SimulationPanel.tsx.
        let pid = '';
        try { pid = w.LPointerTargetable.fromPointer(w.DUser.current)?.project?.id ?? ''; } catch { pid = ''; }
        const started = bridge.startRun(lookup, m1.id, mm, pid, js.buildEvalContext, 4242);
        const ids = { m1: m1.id, mm, mmFirst: project.metamodels[0]?.id, pid, project: project.id, started: started.kind };
        if (started.kind !== 'started') return { error: JSON.stringify(started), ids };
        const part = runs.dcnRunOf(started.run.net);
        if (!part) return { error: 'no DCN part', ids };
        const pool = new Set(bridge.collectModelObjectIds(lookup, m1.id));
        const nameOf = (id) => (pool.has(id) || lookup[id]?.className ? lookup[id]?.name ?? id : undefined);
        const deps = {
            bindDcn: handles.bindDcn, buildGuardContext: gc.buildGuardContext, toJjelStateAccess: gc.toJjelStateAccess,
            JjelEvaluator: evaluator.JjelEvaluator, parseAction: parser.parseAction, parseExpressionStrict: parser.parseExpressionStrict,
            printJjel: transform.printJjel, qualifyBareNames: transform.qualifyBareNames, mapJjelChildren: substitute.mapJjelChildren,
            mulberry32: oracle.mulberry32,
        };
        const measure = new Function('return (' + a.src + ')')();
        // The control: the same run on an empty pool, so the handles' classifiers are null; the comparison must see it.
        const empty = bridge.startRun(lookup, m1.id, mm, pid, () => ({ instances: [], classes: [] }), 4242);
        const emptyPart = empty.kind === 'started' ? runs.dcnRunOf(empty.run.net) : undefined;
        const control = emptyPart ? measure(empty.run, emptyPart, nameOf, deps, a.steps, a.seed) : null;
        return { ids, measure: measure(started.run, part, nameOf, deps, a.steps, a.seed), control };`,
    { src: measureContext.toString(), steps: CONTEXT_STEPS, seed: CONTEXT_FIRST_SEED }, 0).catch((x: any): PageOut => ({ error: String(x?.message ?? x) }));

    meas('ids', out.ids);
    meas('page errors', errors.slice(0, 5));
    if (out.error || !out.measure) throw new Error(`the app run: ${out.error ?? 'no measure'}`);
    const app = out.measure;
    meas('app', { seed: app.seed, walkEnd: app.walkEnd, texts: app.texts, unparsed: app.unparsed, samples: app.samples.length });
    writeFileSync(APP_OUT, JSON.stringify({ context: 'buildEvalContext (app, startRun as SimulationPanel.tsx)', ids: out.ids, ...app }, null, 1));

    check('the DCN texts are the same 27 on both sides', JSON.stringify(app.texts) === JSON.stringify(standIn.texts), { app: app.texts, standIn: standIn.texts });
    check('the same seed walks 20 steps on both sides', app.seed === standIn.seed && app.walkEnd === 'complete' && standIn.walkEnd === 'complete', { app: [app.seed, app.walkEnd], standIn: [standIn.seed, standIn.walkEnd] });
    const firstWalkDiff = app.walk.findIndex((x, i) => x !== standIn.walk[i]);
    check('the same 20 steps', firstWalkDiff < 0 && app.walk.length === standIn.walk.length, firstWalkDiff < 0 ? '' : { step: firstWalkDiff + 1, app: app.walk[firstWalkDiff], standIn: standIn.walk[firstWalkDiff] });
    check('the same σ after the walk', app.sigma === standIn.sigma, { app: app.sigma, standIn: standIn.sigma });
    const diffs = compareMeasures(standIn, app);
    meas('names compared', { names: standIn.samples.length, sites: new Set(standIn.samples.map(s => s.site)).size, distinctNames: new Set(standIn.samples.map(s => s.name)).size });
    for (const d of diffs) meas('difference', d);
    check('every name has the same value in both contexts, at Reset and after the walk', diffs.length === 0, `${diffs.length} difference(s)`);
    const control = out.control ? compareMeasures(app, out.control) : [];
    meas('control differences (empty pool)', { count: control.length, first: control.slice(0, 3) });
    check('control: an empty pool gives differences the comparison sees', control.length > 0, `${control.length}`);
    meas('out', APP_OUT.pathname);
} catch (x: any) {
    failures++;
    console.log(`FAIL  exception  ${x?.stack ?? String(x)}`);
} finally {
    await browser.close();
}
console.log(failures === 0 ? 'ALL GREEN' : `${failures} FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
