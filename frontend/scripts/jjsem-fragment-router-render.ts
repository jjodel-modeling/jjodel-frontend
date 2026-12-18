/**
 * jjsem-fragment-router render (P-2026-12-18-1352): dev only, for the eye. Lays out the hand-written inputs of
 * `opsemFragRoute.fixtures.ts` with `opsemFragRoute`, draws each result as SVG in one HTML page, and with playwright
 * crops each of the seven fragments of Pascal-0 beside its card of `docs/design/jjsem-fragments-visual/main.html`.
 *
 * Run (from frontend/):
 *   node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/jjsem-fragment-router-render.ts [outDir]
 * Writes: <outDir>/fragments.html (every input, with its quality), and the crops
 *   docs/discovery/crops/jjsem_fragment_router_<fragment>.png (at most 1600 px wide) and ..._stress.png.
 * outDir defaults to ~/.jjodel-lanes/P-2026-12-18-1352/render. No server, no port: file:// pages only.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { opsemFragRoute, opsemFragRouteQuality, type FragRouteResult } from '../src/codegen/textual/ui/opsemFragRoute.ts';
import { PASCAL0, STRESS, TINY, labelMeasure, type NamedInput } from '../src/codegen/textual/ui/__tests__/opsemFragRoute.fixtures.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
const OUT = resolve(process.argv[2] || join(homedir(), '.jjodel-lanes/P-2026-12-18-1352/render'));
const CROPS = join(REPO, 'docs/discovery/crops');
const DESIGN = join(REPO, 'docs/design/jjsem-fragments-visual/main.html');
mkdirSync(OUT, { recursive: true });
mkdirSync(CROPS, { recursive: true });

/** The cards of main.html (left, top, width, height), read from its markup. */
const DESIGN_CARDS: Record<string, [number, number, number, number]> = {
  If: [24, 152, 794, 364], While: [836, 152, 580, 364], Block: [24, 534, 281, 406], Compound: [323, 534, 281, 406],
  Assign: [622, 534, 378, 406], Repeat: [1018, 534, 398, 406], For: [24, 958, 1392, 328],
};

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MONO = "font-family=\"'IBM Plex Mono', Monaco, Consolas, monospace\"";

// The head of the app, in its size: an open chevron HEAD_LEN long and 2 * HEAD_HALF wide at the tip, fill none, the
// line drawn to the tip (opsemFragLayout.ts HEAD_LEN, HEAD_HALF, opsemArcHeadOfCubics). Copied, not imported: that
// module pulls dagre and extensionless imports, which this node script cannot load.
const HEAD_LEN = 9;
const HEAD_HALF = 4.5;

function headOf(points: ReadonlyArray<{ x: number; y: number }>): string {
  if (points.length < 2) return '';
  const tip = points[points.length - 1]; const from = points[points.length - 2];
  const len = Math.hypot(tip.x - from.x, tip.y - from.y) || 1;
  const ux = (tip.x - from.x) / len; const uy = (tip.y - from.y) / len;
  const wing = (side: number) => `${tip.x - HEAD_LEN * ux - side * HEAD_HALF * uy} ${tip.y - HEAD_LEN * uy + side * HEAD_HALF * ux}`;
  return `M${wing(1)} L${tip.x} ${tip.y} L${wing(-1)}`;
}

function svgOf(input: NamedInput, r: FragRouteResult): string {
  const text = new Map(input.nodes.map((n) => [n.id, n.text]));
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${r.width}" height="${r.height}" viewBox="0 0 ${r.width} ${r.height}">`);
  out.push(`<rect x="0.5" y="0.5" width="${r.width - 1}" height="${r.height - 1}" rx="8" fill="#ffffff" stroke="#d1d9e3"/>`);
  for (const a of r.arcs) {
    const d = a.points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ');
    out.push(`<path d="${d}" fill="none" stroke="#475569" stroke-width="1.5" stroke-linejoin="round"/>`);
    out.push(`<path d="${headOf(a.points)}" fill="none" stroke="#475569" stroke-width="1.5" stroke-linejoin="round"/>`);
  }
  for (const n of r.nodes) {
    const cx = n.x + n.w / 2; const cy = n.y + n.h / 2;
    if (n.kind === 'initial') out.push(`<circle cx="${cx}" cy="${cy}" r="${n.w / 2}" fill="#334155"/>`);
    else if (n.kind === 'final') out.push(`<circle cx="${cx}" cy="${cy}" r="${n.w / 2 - 1}" fill="#ffffff" stroke="#334155" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${n.w / 2 - 6}" fill="#334155"/>`);
    else if (n.kind === 'connector') out.push(`<circle cx="${cx}" cy="${cy}" r="${n.w / 2 - 1}" fill="#ffffff" stroke="#334155" stroke-width="1.5"/>`);
    else {
      const fill = n.kind === 'part' ? '#f1f5f9' : '#ffffff';
      const dash = n.kind === 'ghost' ? ' stroke-dasharray="4 3"' : '';
      out.push(`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" fill="${fill}" stroke="#334155" stroke-width="1.5"${dash}/>`);
      out.push(`<text x="${cx}" y="${cy + 4.5}" text-anchor="middle" font-size="13" fill="#0f172a" ${MONO}>${esc(text.get(n.id) || n.id)}</text>`);
      if (n.kind === 'part') {
        const mx = n.x + n.w - 26; const my = n.y + n.h - 9;
        out.push(`<g fill="none" stroke="#64748b" stroke-width="1.2"><circle cx="${mx + 4}" cy="${my}" r="2.8"/><path d="M${mx + 7} ${my} H${mx + 13}"/><circle cx="${mx + 16}" cy="${my}" r="2.8"/></g>`);
      }
    }
    if (n.note) out.push(`<text x="${n.note.x}" y="${n.note.y + 12}" font-size="12" fill="#475569" ${MONO}>${esc(n.note.text)}</text>`);
  }
  for (const a of r.arcs) {
    for (const l of a.label?.lines ?? []) {
      const fill = l.role === 'guard' ? '#334155' : '#475569';
      out.push(`<text x="${l.x}" y="${l.y + 12}" font-size="12" fill="${fill}" xml:space="preserve" ${MONO}>${esc(l.text)}</text>`);
    }
  }
  out.push('</svg>');
  return out.join('\n');
}

function qualityLine(r: FragRouteResult): string {
  const q = opsemFragRouteQuality(r);
  return `${r.orientation}, ${q.width}x${q.height}, crossings ${q.crossings}, overlaps ${q.overlaps}, bends ${q.bends} (max ${q.maxBends}), `
    + `lines through nodes ${q.linesThroughNodes}, labels on lines ${q.labelsOnLines}, on nodes ${q.labelsOnNodes}, on labels ${q.labelsOnLabels}`;
}

const groups: Array<[string, NamedInput[]]> = [['Pascal-0', PASCAL0], ['tiny family', TINY], ['stress', STRESS]];
const sections: string[] = [];
const svgs = new Map<string, string>();
for (const [title, inputs] of groups) {
  sections.push(`<h2>${title}</h2>`);
  for (const input of inputs) {
    const r = opsemFragRoute(input, { measure: labelMeasure });
    const svg = svgOf(input, r);
    svgs.set(`${title}:${input.name}`, svg);
    const id = `${title}-${input.name}`.replace(/[^A-Za-z0-9]+/g, '-');
    sections.push(`<div class="card" id="${id}"><div class="t">${esc(input.name)}</div><div class="q">${esc(qualityLine(r))}</div>${svg}</div>`);
    console.log(`${title.padEnd(12)} ${input.name.padEnd(18)} ${qualityLine(r)}`);
  }
}
const STYLE = 'body{margin:16px;background:#f8fafc;font-family:Inter,system-ui,sans-serif;color:#334155}'
  + '.card{display:inline-block;vertical-align:top;margin:0 16px 16px 0}.t{font-weight:600;font-size:13px}.q{font-size:11px;color:#64748b;margin:2px 0 6px;max-width:560px}';
const page = join(OUT, 'fragments.html');
writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>${STYLE}</style>${sections.join('\n')}`);

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1354 }, deviceScaleFactor: 1 });
  const design = await ctx.newPage();
  await design.goto(`file://${DESIGN}`, { waitUntil: 'load', timeout: 15000 }).catch(() => undefined);
  const side = await ctx.newPage();
  for (const input of PASCAL0) {
    const [x, y, w, h] = DESIGN_CARDS[input.name];
    const shot = await design.screenshot({ clip: { x, y, width: w, height: h } });
    const png = join(OUT, `design_${input.name}.png`);
    writeFileSync(png, shot);
    const svg = svgs.get(`Pascal-0:${input.name}`)!;
    const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#f8fafc;font-family:Inter,system-ui,sans-serif}`
      + `#w{display:inline-flex;gap:24px;padding:16px;align-items:flex-start}.c{display:flex;flex-direction:column;gap:6px}`
      + `.l{font-size:12px;color:#475569}img{max-width:1000px}</style><div id="w">`
      + `<div class="c"><div class="l">${input.name}: main.html</div><img src="file://${png}"></div>`
      + `<div class="c"><div class="l">${input.name}: opsemFragRoute</div>${svg}</div></div>`;
    writeFileSync(join(OUT, `side_${input.name}.html`), html);
    await side.setViewportSize({ width: 2400, height: 1400 });
    await side.goto(`file://${join(OUT, `side_${input.name}.html`)}`);
    const box = await side.locator('#w').boundingBox();
    if (!box) throw new Error(`no box for ${input.name}`);
    const scale = Math.min(1, 1600 / box.width);
    await side.evaluate((s) => { (document.getElementById('w') as HTMLElement).style.zoom = String(s); }, scale);
    const box2 = await side.locator('#w').boundingBox();
    await side.locator('#w').screenshot({ path: join(CROPS, `jjsem_fragment_router_${input.name.toLowerCase()}.png`) });
    console.log(`crop ${input.name}: ${Math.round(box2!.width)}x${Math.round(box2!.height)}`);
  }
  await side.setViewportSize({ width: 1600, height: 1400 });
  await side.goto(`file://${page}`);
  const stress = side.locator('h2', { hasText: 'stress' });
  const top = (await stress.boundingBox())!.y;
  const full = await side.evaluate(() => document.body.scrollHeight);
  await side.screenshot({ path: join(CROPS, 'jjsem_fragment_router_stress.png'), clip: { x: 0, y: top, width: 1600, height: Math.min(1400, full - top) }, fullPage: true });
} finally {
  await browser.close();
}
console.log(`page: ${page}`);
