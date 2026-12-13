#!/usr/bin/env node
/**
 * P-2026-12-13-0311: the two markdown tables of the idle rerun, from `results/idle/benchA.json` and `benchB.json`.
 * Usage, from the repo root: node docs/discovery/bench_jjsem/tables.mjs
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), 'results', 'idle');
const f = (x, d = 2) => (x === undefined || x === null || Number.isNaN(x) ? '-' : x.toFixed(d));
const k = x => (x === undefined ? '-' : x >= 1e6 ? `${(x / 1e6).toFixed(2)} M` : `${Math.round(x / 1000)} k`);

const A = JSON.parse(readFileSync(join(R, 'benchA.json'), 'utf8'));
console.log('| program | steps | production ms | reference ms | tuned ms | dyn ms | dispatch ms | production µs/step | production stmts/s | reference stmts/s | tuned stmts/s | production / reference | production / tuned | reference / tuned | dyn / tuned |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of A) {
    const m = r.runMs, s = r.stmtsPerSec;
    console.log(`| ${r.id} | ${r.steps} | ${f(m.production)} | ${f(m.reference)} | ${f(m.tuned, 3)} | ${f(m.dynDispatch, 3)} | ${f(m.dispatch)} | ${f(m.production * 1000 / r.steps)} | ${k(s.production)} | ${k(s.reference)} | ${k(s.tuned)} | ` +
        `${f(r.ratioVsReference?.production, 1)} | ${f(r.ratioVsTuned?.production, 1)} | ${f(r.ratioVsTuned?.reference, 1)} | ${f(r.ratioVsTuned?.dynDispatch, 2)} |`);
}

if (existsSync(join(R, 'benchB.json'))) {
    const B = JSON.parse(readFileSync(join(R, 'benchB.json'), 'utf8'));
    const get = (id, side, engine) => B.find(x => x.id === id && x.side === side && x.engine === engine);
    const ms = r => (!r ? '-' : r.timeout ? '> 120 s' : r.exit !== 0 ? `exit ${r.exit}` : String(Math.round(r.ms)));
    const ratio = (a, b) => (!a || !b || a.timeout || b.timeout || a.exit || b.exit ? '-' : (a.ms / b.ms).toFixed(2));
    const v = r => (!r || r.timeout ? '-' : (r.verdicts ?? []).map(x => (x.holds ? 'T' : 'F')).join('') + (r.verdictMismatch ? ' MISMATCH' : ''));
    const ids = [...new Set(B.map(x => x.id))];
    console.log('');
    console.log('| program | reach / diam J, H, D | BDD ms J | BDD ms H | BDD ms D | J / H | D / J | peak nodes J / H / D | IC3 ms J | IC3 ms H | IC3 ms D | J / H | D / J | verdicts J H D |');
    console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const id of ids) {
        const [bj, bh, bd] = ['jjsem', 'hand', 'detr'].map(s => get(id, s, 'bdd'));
        const [ij, ih, id3] = ['jjsem', 'hand', 'detr'].map(s => get(id, s, 'ic3'));
        const rd = r => (r && !r.timeout ? `${r.reachable ?? '-'}/${r.diameter ?? '-'}` : '-');
        console.log(`| ${id} | ${[bj, bh, bd].map(rd).join(', ')} | ${ms(bj)} | ${ms(bh)} | ${ms(bd)} | ${ratio(bj, bh)} | ${ratio(bd, bj)} | ` +
            `${[bj, bh, bd].map(r => r?.peakNodes ?? '-').join(' / ')} | ${ms(ij)} | ${ms(ih)} | ${ms(id3)} | ${ratio(ij, ih)} | ${ratio(id3, ij)} | ` +
            `${[bj, bh, bd].map(v).join(' ')} / ${[ij, ih, id3].map(v).join(' ')} |`);
    }
}
