/**
 * Probe of P-2026-12-02-0953 (canvas overlays drift in split view, discovery). Read-only on the product code: a browser
 * probe run by `npx tsx` through lane-run (not a vitest file, despite the name the prompt fixes for the harness):
 *
 *   node frontend/scripts/lane-run.mjs probe ~/jjodel-w-ovlsplit \
 *     ~/jjodel-w-ovlsplit/docs/discovery/harness/probe_2026-12-02_canvas_overlays_split.test.ts --port 3093 --id P-2026-12-02-0953
 *
 * Scene: the DCN drone export (object level), its M1 model opened, the Simulation panel opened, Reset, collapsed again
 * to its chip, so a run exists and SimCanvasLayer («Inspect node.[x]») shows; then Split Right on the same model.
 *
 * Steps, each one MEAS line per pane (left to right) plus the globals, and crops in docs/discovery/harness/shots/:
 *   1-single     one pane;
 *   2-split      after Split Right (the new right group is active);
 *   3-zoom90     the left pane's flow zoom set to 90% by its toolbar (Reset zoom, Zoom out);
 *   4-drag       the divider dragged 200 px left;
 *   6-three      Split Right again: three groups, the middle pane neither first nor last.
 *   5-control    step 4 with `--jj-canvas-right-inset: 0px` set inline on the left pane's `.editor-v2` (probe-only DOM
 *                write, removed after): the candidate fix, measured before any product change.
 *
 * Per overlay the offsets that matter are taken from the box of the editor (`.editor-switch-container`, the containing
 * block of the absolute overlays): `right` = editor right minus overlay right, `left` = overlay left minus editor left,
 * `bottom` = editor bottom minus overlay bottom.
 *
 * Checks (the acceptance criterion of the report, §2):
 *   OV-1  in every pane of the split, the switch's right offset equals its own pane's reservation: the single view's
 *         offset in the last pane, 16 in any other pane (no rail over it); same for the MiniMap;
 *   OV-2  the Simulation chip's left offset: the single view's in the first pane (it hosts the palette), 16 in any other
 *         pane (Phase 2, Q2); the Code pill, when shown, 8 px right of the chip's box;
 *   OV-3  zoom does not move any overlay (step 3 equals step 2, per pane, within 1 px);
 *   OV-C  with the inline override, the left pane's switch and MiniMap sit 16 px from its right edge.
 *   OV-K  the pane classes follow the same rule: `editor-v2--off-rail` on every pane but the last, `editor-v2--off-palette`
 *         on every pane but the first.
 * Phase 1 (HEAD 5df3120b1) reported FAIL for OV-1: that was the defect. Phase 2 expects every check to PASS.
 * PreviewBar (Q3, not changed in this lane): after step 6 a script preview is requested on the model and the bar's
 * offsets are recorded per pane (MEAS 7-preview), no check.
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// tsx runs this file as CommonJS (no package.json of type module under docs/): no top-level await, no import.meta.
const REPO = resolve(dirname(resolve(process.argv[1])), '../../..');
const FRONTEND = join(REPO, 'frontend');
const req = createRequire(join(FRONTEND, 'package.json'));
const { chromium } = req('@playwright/test') as typeof import('@playwright/test');
type Page = import('@playwright/test').Page;

const URL = (process.env.PROBE_URL || 'http://localhost:3093/').replace(/\/$/, '');
if (/:(3000|3001|3003)$/.test(URL)) throw new Error('never 3000, 3001 or 3003');
const FILE = process.env.DCN_FILE || `${homedir()}/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel`;
if (!existsSync(FILE)) { console.error(`missing export: ${FILE}`); process.exit(2); }
const SHOTS = join(REPO, 'docs/discovery/harness/shots');
mkdirSync(SHOTS, { recursive: true });
const OUT = join(REPO, '.agent-logs/probe_2026-12-02_canvas_overlays.json');


let pass = 0; let fail = 0;
const check = (name: string, ok: boolean, detail: unknown) => {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${JSON.stringify(detail).slice(0, 1200)}`);
    if (ok) pass++; else fail++;
};
const meas = (name: string, v: unknown) => console.log(`MEAS  ${name}  ${JSON.stringify(v).slice(0, 4000)}`);
const wait = (page: Page, ms: number) => page.waitForTimeout(ms);

interface Box { l: number; t: number; r: number; b: number; w: number; h: number }
interface Off { left: number; right: number; bottom: number; box: Box }
interface PaneM {
    editor: Box; canvas: Box | null; palette: Box | null; zoom: string | null; scale: number | null; active: boolean;
    insetOnLayer: string | null; layerRightCss: string | null;
    switchCtl: Off | null; switchLabel: Off | null; simChip: Off | null; codePill: Off | null; minimap: Off | null;
    offRail: boolean; offPalette: boolean; previewBar: Off | null;
}
interface Step { innerWidth: number; bodyInset: string; railWidth: string; rail: Box | null; jodie: Box | null; dividers: Box[]; panes: PaneM[] }

/** Every visible editor, left to right, with its overlays' offsets from the editor's box. */
const MEASURE = `
    const bx = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return null;
        return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
    const panes = [...document.querySelectorAll('.dock-tabpane-active .editor-v2')]
        .filter((p) => p.getBoundingClientRect().width > 0).sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left);
    const dm = await import('/src/components/abstract/DockManager.tsx');
    const split = dm.default.getCanvasSplit();
    const out = panes.map((p) => {
        const host = p.closest('.editor-switch-container') || p.parentElement;
        const E = bx(host);
        const off = (e) => { const b = bx(e); return b ? { left: b.l - E.l, right: E.r - b.r, bottom: E.b - b.b, box: b } : null; };
        const q = (s) => host.querySelector(s);
        const layer = q('.sim-canvas-layer');
        const zoomBtn = p.querySelector('button[title="Reset zoom to 100%"]');
        return { editor: E, canvas: bx(p.querySelector('.editor-v2__canvas')), palette: bx(p.querySelector('.editor-v2-palette')),
            zoom: zoomBtn ? zoomBtn.textContent.trim() : null,
            scale: (() => { const v = p.querySelector('.react-flow__viewport'); return v ? Math.round(new DOMMatrixReadOnly(getComputedStyle(v).transform).a * 1000) / 1000 : null; })(), active: split.active === p,
            insetOnLayer: layer ? getComputedStyle(layer).getPropertyValue('--jj-canvas-right-inset').trim() : null,
            layerRightCss: layer ? getComputedStyle(layer).right : null,
            switchCtl: off(q('.sim-canvas-layer__controls')), switchLabel: off(q('.sim-canvas-layer__switch-label')),
            simChip: off(q('.sim-panel')), codePill: off(q('.codegen-pill')), minimap: off(p.querySelector('.react-flow__minimap')),
            offRail: p.classList.contains('editor-v2--off-rail'), offPalette: p.classList.contains('editor-v2--off-palette'),
            previewBar: off(q('.jj-preview-bar')) };
    });
    const cs = getComputedStyle(document.body);
    return { innerWidth: window.innerWidth, bodyInset: cs.getPropertyValue('--jj-canvas-right-inset').trim(),
        railWidth: cs.getPropertyValue('--jj-rail-width').trim(), rail: bx(document.querySelector('.properties-with-tree-view--rail')),
        jodie: bx(document.querySelector('.jodie-minimized')),
        dividers: [...document.querySelectorAll('.dock-hbox > .dock-divider')].map(bx).filter(Boolean), panes: out };`;

async function main() {
const { ev, openPage } = await import(join(FRONTEND, 'scripts/probe/bpmn-lanes-fixture.ts'));
const { setTheme, SETTLE_MS } = await import(join(FRONTEND, 'scripts/smoke/states.ts'));
const measure = (page: Page) => ev(page, MEASURE, undefined, 0) as Promise<Step>;

async function shoot(page: Page, s: Step, name: string) {
    await page.screenshot({ path: join(SHOTS, `canvas_overlays_${name}_window.png`) });
    for (const [i, p] of s.panes.entries()) {
        const e = p.editor;
        await page.screenshot({ path: join(SHOTS, `canvas_overlays_${name}_pane${i}.png`), clip: { x: Math.max(0, e.l), y: Math.max(0, e.t), width: e.w, height: e.h } });
    }
}

const steps: Record<string, Step> = {};
async function record(page: Page, name: string) {
    await wait(page, SETTLE_MS);
    const s = await measure(page);
    steps[name] = s;
    meas(`${name} globals`, { innerWidth: s.innerWidth, bodyInset: s.bodyInset, railWidth: s.railWidth, rail: s.rail, jodie: s.jodie, dividers: s.dividers });
    s.panes.forEach((p, i) => meas(`${name} pane${i}`, {
        editor: p.editor, active: p.active, zoom: p.zoom, scale: p.scale, palette: p.palette, insetOnLayer: p.insetOnLayer, layerRightCss: p.layerRightCss,
        switch: p.switchCtl && { right: p.switchCtl.right, box: p.switchCtl.box }, label: p.switchLabel && { right: p.switchLabel.right },
        simChip: p.simChip && { left: p.simChip.left, bottom: p.simChip.bottom, box: p.simChip.box },
        codePill: p.codePill && { left: p.codePill.left, bottom: p.codePill.bottom },
        minimap: p.minimap && { right: p.minimap.right, bottom: p.minimap.bottom },
        offRail: p.offRail, offPalette: p.offPalette, previewBar: p.previewBar }));
    await shoot(page, s, name);
    return s;
}

const near = (a: number | undefined, b: number | undefined, tol = 1) => a !== undefined && b !== undefined && Math.abs(a - b) <= tol;

const browser = await chromium.launch();
try {
    const { page, errors } = await openPage(browser);
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await wait(page, 5000);
    const imported = await ev<{ id: string | null }>(page, `
        const api = await import('/src/api/persistance/projects.ts');
        const list = () => JSON.parse(localStorage.getItem('projects') || '[]');
        const before = list().length;
        await api.ProjectsApi.importFromText(a);
        for (let i = 0; i < 75 && list().length <= before; i++) await new Promise((r) => setTimeout(r, 200));
        const l = list(); return { id: l.length > before ? l[l.length - 1].id : null };`, readFileSync(FILE, 'utf8'), 0);
    if (!imported.id) throw new Error('the export did not import');
    await page.goto(`${URL}/#/project?id=${imported.id}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await wait(page, 9000);
    await page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner, .tips-card { pointer-events: none !important; display: none !important; }' }).catch(() => {});
    const model = await ev<{ id: string; name: string }>(page, `
        const m = w.LProject.getProject().models.find((x) => !x.isMetamodel);
        const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(w.LPointerTargetable.fromPointer(m.id));
        return { id: m.id, name: m.name };`, undefined, 8000);
    meas('model', model);
    await setTheme(page, 'light');
    await wait(page, SETTLE_MS);

    // A run: open the panel, Reset, collapse back to the chip (the layer shows whether the panel is open or closed).
    await page.locator('.sim-panel--closed .sim-panel__chip').filter({ visible: true }).first().click();
    await wait(page, 900);
    await page.locator('.sim-panel--open .sim-panel__btn[title="Reset"]').filter({ visible: true }).first().click();
    await wait(page, 1500);
    await page.locator('.sim-panel--open .sim-panel__collapse').filter({ visible: true }).first().click();
    await wait(page, 900);

    const s1 = await record(page, '1-single');
    check('OV-0 single view: one pane, the switch, the chip and the MiniMap shown', s1.panes.length === 1 && !!s1.panes[0].switchCtl && !!s1.panes[0].simChip && !!s1.panes[0].minimap,
        { panes: s1.panes.length, sw: !!s1.panes[0]?.switchCtl, chip: !!s1.panes[0]?.simChip, mm: !!s1.panes[0]?.minimap });

    const ok = await ev<boolean>(page, `const dm = await import('/src/components/abstract/DockManager.tsx'); return dm.default.splitRight(a, null);`, model.id, 6000);
    meas('splitRight', ok);
    const s2 = await record(page, '2-split');
    check('OV-0 split: two panes, each with its switch', s2.panes.length === 2 && s2.panes.every((p) => !!p.switchCtl), { panes: s2.panes.length, sw: s2.panes.map((p) => !!p.switchCtl) });

    // The left pane's flow zoom to 90%. Its toolbar's zoom buttons are not reachable at this pane width (the run of
    // 2026-12-05 00:02 timed out on them), so React Flow's own gesture: Ctrl+wheel over the pane, small steps, read back
    // from the viewport's transform, until the scale is within 0.88..0.92.
    const scaleOfLeft = () => page.evaluate(() => {
        const ps = [...document.querySelectorAll<HTMLElement>('.dock-tabpane-active .editor-v2')].filter((p) => p.getBoundingClientRect().width > 0)
            .sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left);
        const v = ps[0]?.querySelector<HTMLElement>('.react-flow__viewport');
        return v ? new DOMMatrixReadOnly(getComputedStyle(v).transform).a : null;
    });
    const lp = s2.panes[0].canvas ?? s2.panes[0].editor;
    await page.mouse.move(lp.l + lp.w / 2, lp.t + lp.h / 2);
    await page.keyboard.down('Control');
    for (let k = 0; k < 80; k++) {
        const z = await scaleOfLeft();
        if (z === null || (z >= 0.88 && z <= 0.92)) break;
        await page.mouse.wheel(0, z < 0.9 ? -6 : 6);
        await wait(page, 60);
    }
    await page.keyboard.up('Control');
    await wait(page, 700);
    meas('left pane scale', await scaleOfLeft());
    const s3 = await record(page, '3-zoom90');

    // The divider dragged 200 px left.
    const d = s3.dividers[0];
    if (d) {
        const x = d.l + d.w / 2; const y = d.t + d.h / 2;
        await page.mouse.move(x, y); await page.mouse.down();
        for (let k = 1; k <= 10; k++) await page.mouse.move(x - 20 * k, y);
        await page.mouse.up();
        await wait(page, 900);
    }
    const s4 = await record(page, '4-drag');

    // The candidate fix as a probe-only DOM write on the left pane's root, then removed.
    await page.evaluate(() => {
        const ps = [...document.querySelectorAll<HTMLElement>('.dock-tabpane-active .editor-v2')].filter((p) => p.getBoundingClientRect().width > 0)
            .sort((x, y) => x.getBoundingClientRect().left - y.getBoundingClientRect().left);
        ps[0]?.style.setProperty('--jj-canvas-right-inset', '0px');
    });
    const s5 = await record(page, '5-control');
    await page.evaluate(() => document.querySelectorAll<HTMLElement>('.editor-v2').forEach((p) => p.style.removeProperty('--jj-canvas-right-inset')));

    // Three groups: Split Right again from the active (right) group; the middle pane is neither first nor last.
    const ok3 = await ev<boolean>(page, `const dm = await import('/src/components/abstract/DockManager.tsx'); return dm.default.splitRightModel(a, null);`, model.id, 6000);
    meas('splitRight 3', ok3);
    const s6 = await record(page, '6-three');
    s6.panes.forEach((p, i) => {
        const last = i === s6.panes.length - 1;
        const want = last ? s1.panes[0].switchCtl?.right : 16;
        check(`OV-1 6-three pane${i} switch right offset = ${last ? 'single view' : '16 (no rail)'}`, near(p.switchCtl?.right, want), { got: p.switchCtl?.right, want, w: p.editor.w });
        const wantMm = last ? s1.panes[0].minimap?.right : 16;
        check(`OV-1 6-three pane${i} MiniMap right offset = ${last ? 'single view' : '16 (no rail)'}`, near(p.minimap?.right, wantMm), { got: p.minimap?.right, want: wantMm });
    });

    // Q3: a script preview on the model, its bar measured in every pane, then cleared. No check: PreviewBar is not changed here.
    const preview = await ev<{ cls: string | null; sent: boolean }>(page, `
        const reg = await import('/src/events/registry.ts');
        const p = w.LProject.getProject();
        const mms = (p.metamodels || []).filter(Boolean);
        let cls = null;
        for (const mm of mms) { const c = (mm.classes || []).find((x) => x && !x.abstract && !x.interface); if (c) { cls = c.name; break; } }
        if (!cls) return { cls, sent: false };
        window.dispatchEvent(new CustomEvent(reg.JjodelEvents.SCRIPT_PREVIEW_REQUEST, { detail: { script: 'create instance of ' + cls + ' "ProbePreview"', modelId: a } }));
        return { cls, sent: true };`, model.id, 3000);
    meas('preview request', preview);
    const s7 = await record(page, '7-preview');
    meas('7-preview bars', s7.panes.map((p) => p.previewBar && { left: p.previewBar.left, right: p.previewBar.right, w: p.previewBar.box.w, paneW: p.editor.w,
        centreOffset: Math.round(p.previewBar.left + p.previewBar.box.w / 2 - p.editor.w / 2) }));
    await ev(page, `const reg = await import('/src/events/registry.ts');
        window.dispatchEvent(new CustomEvent(reg.JjodelEvents.SCRIPT_PREVIEW_REQUEST, { detail: { script: '', modelId: a } })); return true;`, model.id, 1500);

    // Checks.
    const single = s1.panes[0];
    for (const [name, s] of [['2-split', s2], ['3-zoom90', s3], ['4-drag', s4]] as const) {
        s.panes.forEach((p, i) => {
            const last = i === s.panes.length - 1;
            const want = last ? single.switchCtl?.right : 16;
            check(`OV-1 ${name} pane${i} switch right offset = ${last ? 'single view' : '16 (no rail)'}`, near(p.switchCtl?.right, want), { got: p.switchCtl?.right, want, insetOnLayer: p.insetOnLayer });
            const wantMm = last ? single.minimap?.right : 16;
            check(`OV-1 ${name} pane${i} MiniMap right offset = ${last ? 'single view' : '16 (no rail)'}`, near(p.minimap?.right, wantMm), { got: p.minimap?.right, want: wantMm });
        });
    }
    for (const [name, s] of [['2-split', s2], ['3-zoom90', s3], ['4-drag', s4], ['6-three', s6]] as const) {
        s.panes.forEach((p, i) => {
            const first = i === 0; const last = i === s.panes.length - 1;
            const want = first ? single.simChip?.left : 16;
            check(`OV-2 ${name} pane${i} Simulation chip left offset = ${first ? 'single view' : '16 (no palette)'}`, near(p.simChip?.left, want), { got: p.simChip?.left, want, w: p.editor.w });
            if (p.codePill && p.simChip) {
                const wantCode = p.simChip.box.r - p.editor.l + 8;
                check(`OV-2 ${name} pane${i} Code pill 8 px right of the chip`, near(p.codePill.left, wantCode), { got: p.codePill.left, want: wantCode });
            }
            check(`OV-K ${name} pane${i} classes off-rail=${!last} off-palette=${!first}`, p.offRail === !last && p.offPalette === !first, { offRail: p.offRail, offPalette: p.offPalette });
        });
    }
    check('OV-K 1-single: neither class', !single.offRail && !single.offPalette, { offRail: single.offRail, offPalette: single.offPalette });
    s3.panes.forEach((p, i) => {
        const q = s2.panes[i];
        check(`OV-3 pane${i} zoom ${q?.zoom} -> ${p.zoom} moves no overlay`, near(p.switchCtl?.right, q?.switchCtl?.right) && near(p.simChip?.left, q?.simChip?.left) && near(p.codePill?.left, q?.codePill?.left),
            { sw: [q?.switchCtl?.right, p.switchCtl?.right], chip: [q?.simChip?.left, p.simChip?.left], code: [q?.codePill?.left, p.codePill?.left], editor: [q?.editor.w, p.editor.w] });
    });
    check('OV-C control: the left pane with the inline override puts the switch and MiniMap 16 px in', near(s5.panes[0]?.switchCtl?.right, 16) && near(s5.panes[0]?.minimap?.right, 16),
        { sw: s5.panes[0]?.switchCtl?.right, mm: s5.panes[0]?.minimap?.right, rightPaneSw: s5.panes[1]?.switchCtl?.right });
    check('OV-E page errors []', errors.length === 0, errors.slice(0, 5));
    writeFileSync(OUT, JSON.stringify(steps, null, 1));
} finally {
    await browser.close();
}
console.log(`RESULT pass=${pass} fail=${fail}`);
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
