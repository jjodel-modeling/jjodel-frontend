#!/usr/bin/env node
/**
 * P-2026-12-13-0311: wait for an idle machine before a bench. Polls every 60 s, at most 15 minutes, while the 1-minute
 * load average is above 2 or another lane's process (lane-run, vitest, nuXmv) is alive; then prints `uptime` and the
 * verdict on one line, the value recorded at the start of the bench. It never fails: after 15 minutes it lets the
 * bench start and says so.
 *
 * Usage: node docs/discovery/bench_jjsem/waitidle.mjs <label>
 */
import { execFileSync } from 'node:child_process';
import { loadavg } from 'node:os';

const label = process.argv[2] ?? 'bench';
const others = () => {
    try { return execFileSync('pgrep', ['-fl', 'lane-run|vitest|nuXmv'], { encoding: 'utf8' }).split('\n').filter(l => l && !l.includes('waitidle')).length; }
    catch { return 0; } // pgrep exits 1 when nothing matches
};
const t0 = Date.now();
let polls = 0;
while ((loadavg()[0] > 2 || others() > 0) && Date.now() - t0 < 15 * 60_000) {
    process.stderr.write(`[waitidle ${label}] load ${loadavg()[0].toFixed(2)}, other processes ${others()}, waiting 60 s\n`);
    execFileSync('sleep', ['60']);
    polls++;
}
const idle = loadavg()[0] <= 2 && others() === 0;
const up = execFileSync('uptime', { encoding: 'utf8' }).trim();
console.log(`[${label}] start ${new Date().toISOString()} after ${polls} polls (${Math.round((Date.now() - t0) / 1000)} s); ${idle ? 'idle' : 'NOT idle (15 min cap)'}; other processes ${others()}; uptime: ${up}`);
