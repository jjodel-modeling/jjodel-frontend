// Probe P-2026-12-04-1906, question 4: refinement TLM -> SyncRTL for arb3_rr, measured exhaustively.
//
// The TLM side is the round-robin guard of the q2 probe (same rule, restated here so that this file
// does not import a test file): grant_q is enabled when q is pending and every other pending r loses
// to q in the order that starts after `last`. The SyncRTL side is read from micron-proto
// `out/arb3_rr.rtl`: the three `wire sel_*` expressions and the `next case` of `reg last`.
// Abstraction map: TLM pending(q) <-> RTL req_q in the cycle of the choice; TLM last <-> RTL last;
// one TLM grant_q step <-> one cycle in which sel_q holds (grant_q_r rises one cycle later).
// For every (req, last) in 8 x 3 the probe checks: the RTL selects at most one requester; the set of
// enabled TLM grants is empty iff no req; when it is not empty the TLM leaves no choice (exactly one
// grant enabled) and it equals the RTL selection; the next `last` agrees.
//
// Run from frontend/:
//   PROTO=/Users/alfonso/Downloads/micron-proto node scripts/run-quiet.mjs tlm-q4 -- node node_modules/vitest/vitest.mjs run --root ../docs/discovery/harness --globals --environment node probe_2026-12-04_tlm_q4
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const PROTO = process.env.PROTO ?? '/Users/alfonso/Downloads/micron-proto';
const OUT = join(__dirname, 'probe_2026-12-04_tlm_q4_refinement.out.txt');
const lines: string[] = [];
const log = (s: string) => { lines.push(s); };

const NAMES = ['cpu', 'dma', 'io'];
const N = NAMES.length;

/** TLM: does q win over r when the pointer is `last`? The order starts after `last` (as in q2). */
function rrBeats(q: number, r: number, last: number): boolean {
    const d = (p: number) => (p - last - 1 + N) % N;
    return d(q) < d(r);
}
function tlmEnabled(pending: boolean[], last: number): number[] {
    return [...Array(N).keys()].filter(q => pending[q] && [...Array(N).keys()].every(r => r === q || !pending[r] || rrBeats(q, r, last)));
}

/** SyncRTL: translate one expression of the textual view into a JS function of (req, last). */
function rtlExpr(src: string): (req: Record<string, boolean>, last: number) => boolean {
    const js = src
        .replace(/\bor\(/g, '(')
        .replace(/\band\(\)/g, 'true')
        .replace(/\band\(/g, '(')
        .replace(/==/g, '===')
        .replace(/\|/g, '||')
        .replace(/&/g, '&&')
        .replace(/\breq_(\w+)/g, 'req.$1');
    // eslint-disable-next-line no-new-func
    return new Function('req', 'last', `return (${js});`) as any;
}

test('arb3_rr: TLM round-robin grant refines to SyncRTL sel and last, exhaustively', () => {
    const path = join(PROTO, 'out', 'arb3_rr.rtl');
    if (!existsSync(path)) { log(`missing ${path}: no verdict`); writeFileSync(OUT, lines.join('\n') + '\n'); return; }
    const rtl = readFileSync(path, 'utf8');
    const sel = NAMES.map(n => {
        const m = new RegExp(`wire sel_${n} : bool = (.*?) @`).exec(rtl);
        if (!m) throw new Error(`sel_${n} not found`);
        return rtlExpr(m[1]);
    });
    const lastCase = /reg last : word<2> reset (\d+) next case \{ (.*?) \}/.exec(rtl);
    if (!lastCase) throw new Error('reg last not found');
    const arms = lastCase[2].split(';').map(s => s.trim()).filter(Boolean).map(s => s.split(':').map(t => t.trim()));
    const nextLast = (sels: boolean[], last: number): number => {
        for (const [c, v] of arms) {
            if (c === 'else') return v === 'last' ? last : Number(v);
            const i = NAMES.indexOf(c.replace(/^sel_/, ''));
            if (sels[i]) return Number(v);
        }
        return last;
    };
    log(`SyncRTL read from ${path}: sel_cpu, sel_dma, sel_io, last reset ${lastCase[1]} with ${arms.length} arms`);

    let cases = 0, agree = 0, rtlMulti = 0, tlmNonDet = 0, lastAgree = 0;
    const diffs: string[] = [];
    for (let bits = 0; bits < 1 << N; bits++) {
        const pending = NAMES.map((_, i) => ((bits >> i) & 1) === 1);
        const req = Object.fromEntries(NAMES.map((n, i) => [n, pending[i]]));
        for (let last = 0; last < N; last++) {
            cases++;
            const sels = sel.map(f => f(req, last));
            const rtlChosen = sels.flatMap((s, i) => (s ? [i] : []));
            const tlmChosen = tlmEnabled(pending, last);
            if (rtlChosen.length > 1) rtlMulti++;
            if (tlmChosen.length > 1) tlmNonDet++;
            const same = rtlChosen.length === tlmChosen.length && rtlChosen.every((v, k) => v === tlmChosen[k]);
            if (same) agree++;
            else diffs.push(`req=${bits.toString(2).padStart(N, '0')} last=${last}: RTL ${rtlChosen} TLM ${tlmChosen}`);
            const tlmLast = tlmChosen.length === 1 ? tlmChosen[0] : last;
            if (nextLast(sels, last) === tlmLast) lastAgree++;
        }
    }
    log(`cases ${cases}: grant choice agrees ${agree}; next last agrees ${lastAgree}; RTL selects more than one ${rtlMulti}; TLM leaves a choice ${tlmNonDet}`);
    for (const d of diffs) log(`  differs: ${d}`);
    // Positive control: the same comparison against the fixed-priority TLM guard must disagree somewhere,
    // otherwise the comparison has no signal.
    let fixedAgree = 0;
    for (let bits = 0; bits < 1 << N; bits++) {
        const pending = NAMES.map((_, i) => ((bits >> i) & 1) === 1);
        const req = Object.fromEntries(NAMES.map((n, i) => [n, pending[i]]));
        for (let last = 0; last < N; last++) {
            const rtlChosen = sel.map(f => f(req, last)).flatMap((s, i) => (s ? [i] : []));
            const fixed = pending.indexOf(true);
            const fixedChosen = fixed < 0 ? [] : [fixed];
            if (rtlChosen.length === fixedChosen.length && rtlChosen.every((v, k) => v === fixedChosen[k])) fixedAgree++;
        }
    }
    log(`control: fixed-priority TLM agrees with the round-robin SyncRTL in ${fixedAgree} of ${cases} cases`);
    writeFileSync(OUT, lines.join('\n') + '\n');
    expect(cases).toBe(24);
});
