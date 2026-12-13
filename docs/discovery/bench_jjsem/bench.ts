/**
 * P-2026-12-13-0115, JjSem efficiency discovery, bench A (execution) and the `.smv` generation of bench B.
 * Built and run by `build.mjs` (esbuild bundle, node). Read-only on `frontend/src`: it imports the modules and the
 * oracle test's reference interpreter and nucleus driver (sliced verbatim by `build.mjs` into `@oracle`).
 *
 * Output: a JSON report on stdout (`--json`) or a table; the `.smv` of every program in $TMPDIR/bench_jjsem/gen/.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
// @ts-ignore alias resolved by build.mjs
import { nucleusSuccessors, olEval, enabled, fire, tinyReference, toText } from '@oracle';
import { inverseEbnf, namedIds } from '@src/codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '@src/codegen/textual/annotations';
import { deriveBaseGrammar } from '@src/codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '@src/codegen/textual/concreteGrammar';
import { styleOf } from '@src/codegen/textual/style';
import { parseText } from '@src/codegen/textual/parser';
import type { TextMetamodel, TextObject } from '@src/codegen/textual/metamodel';
import { compileOpsem, opsemDynEval, opsemPositionName } from '@src/model/opsem/opsemCompile';
import type { OpsemCompileResult, OpsemDyn } from '@src/model/opsem/opsemCompile';
import { opsemToSmv } from '@src/model/opsem/opsemSmv';
import { olFlatten } from '@src/model/objectLayer/olFlatten';
import type { OlFlatOperation, OlFlatProgram } from '@src/model/objectLayer/olFlatten';
import { olNucleus } from '@src/model/objectLayer/olNucleus';
import { smvStateName } from '@src/model/objectLayer/olExprToSmv';
import { stateAccess } from '@src/model/simulation/netStep';
import { tinyTuned } from './tuned';

type Vals = Record<string, string>;
const ROOT = process.env.BENCH_ROOT!;
const FIX = join(ROOT, 'frontend/src/model/opsem/__tests__/fixtures');
const GEN = join(tmpdir(), 'bench_jjsem', 'gen');
mkdirSync(GEN, { recursive: true });
const RUNS = 5;

// ── the two Tiny dialects ────────────────────────────────────────────────────

interface Lang { readonly mm: TextMetamodel; readonly parse: (t: string) => readonly TextObject[]; readonly opsem: string; readonly frag?: string }
function lang(dir: string, ebnf: string, opsem: string, frag?: string): Lang {
    const f = (n: string): string => readFileSync(join(FIX, dir, n), 'utf8');
    const inv = inverseEbnf(f(ebnf));
    const r = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
    const g = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(r.style.base), r), r);
    return {
        mm: inv.metamodel, opsem: f(opsem), frag: frag ? f(frag) : undefined,
        parse: t => { const p = parseText(t, g); if (p.errors.length) throw new Error(JSON.stringify(p.errors)); return p.objects; },
    };
}
const T1 = lang('tiny', 'tiny.ebnf', 'tiny.opsem');
const T4 = lang('tiny4', 'tiny4.ebnf', 'tiny4.opsem', 'tiny4.frag.opsem');

// ── workload ─────────────────────────────────────────────────────────────────

interface Prog { readonly id: string; readonly lang: 'tiny' | 'tiny4'; readonly text: string; readonly hand?: string }
const count1 = (n: number): string => `program count {\n  var i : 0..${n} = 0\n  while {\n    { i < ${n} }\n    do { set i := i + 1 }\n  }\n}\n`;
const gcd1 = (a: number, b: number, hi: number): string =>
    `program gcd {\n  var a : 0..${hi} = ${a}\n  var b : 0..${hi} = ${b}\n  while {\n    { !(a == b) }\n    do {\n      if {\n        { b < a }\n        then { set a := a - b }\n        else { set b := b - a }\n      }\n    }\n  }\n}\n`;
const nest1 = (n: number, m: number): string =>
    `program nest {\n  var i : 0..${n} = 0\n  var j : 0..${m} = 0\n  while {\n    { i < ${n} }\n    do {\n      set j := 0\n      while { { j < ${m} } do { set j := j + 1 } }\n      set i := i + 1\n    }\n  }\n}\n`;
const nest4w = (n: number, m: number): string =>
    `program nest {\n  var i : 0..${n} = 0\n  var j : 0..${m} = 0\n  while (i < ${n})\n    do {\n      set j := 0\n      while (j < ${m}) do set j := j + 1\n      set i := i + 1\n    }\n}\n`;
const nest4f = (n: number, m: number): string =>
    `program nest {\n  var i : 0..${n} = 0\n  var j : 0..${m} = 0\n  for (set i := 0 ; i < ${n} ; set i := i + 1)\n    do for (set j := 0 ; j < ${m} ; set j := j + 1) do set i := i\n}\n`;

const PROGS: Prog[] = [
    ...[10, 100, 1000].map(n => ({ id: `count${n}`, lang: 'tiny' as const, text: count1(n) })),
    { id: 'gcd.tiny', lang: 'tiny', text: readFileSync(join(FIX, 'tiny/gcd.tiny'), 'utf8') },
    { id: 'gcd_12_8_w15', lang: 'tiny', text: gcd1(12, 8, 15) },
    { id: 'gcd_15_1_w15', lang: 'tiny', text: gcd1(15, 1, 15) },
    { id: 'gcd_240_18_w255', lang: 'tiny', text: gcd1(240, 18, 255) },
    { id: 'gcd_255_1_w255', lang: 'tiny', text: gcd1(255, 1, 255) },
    { id: 'gcd_1000_1_w1023', lang: 'tiny', text: gcd1(1000, 1, 1023) },
    { id: 'nest_10x10', lang: 'tiny', text: nest1(10, 10) },
    { id: 'nest_30x30', lang: 'tiny', text: nest1(30, 30) },
    { id: 'nest_10x10.t4while', lang: 'tiny4', text: nest4w(10, 10) },
    { id: 'nest_30x30.t4while', lang: 'tiny4', text: nest4w(30, 30) },
    { id: 'nest_10x10.t4for', lang: 'tiny4', text: nest4f(10, 10) },
    { id: 'nest_30x30.t4for', lang: 'tiny4', text: nest4f(30, 30) },
    { id: 'for4.tiny', lang: 'tiny4', text: readFileSync(join(FIX, 'tiny4/for4.tiny'), 'utf8') },
];

// ── helpers ──────────────────────────────────────────────────────────────────

const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
function timed<T>(f: () => T): { ms: number; v: T } { const t = performance.now(); const v = f(); return { ms: performance.now() - t, v }; }
/** Warm-up, then the median of RUNS samples; a sample repeats `f` until it lasts >= 20 ms and reports ms per call. */
function bench<T>(f: () => T): { ms: number; v: T; reps: number } {
    const w = timed(f); // warm-up, also sizes the sample
    timed(f);
    const reps = Math.max(1, Math.ceil(20 / Math.max(w.ms, 0.001)));
    const ts: number[] = [];
    let v!: T;
    for (let i = 0; i < RUNS; i++) {
        const t = performance.now();
        for (let k = 0; k < reps; k++) v = f();
        ts.push((performance.now() - t) / reps);
    }
    return { ms: median(ts), v, reps };
}

/** Bits of the `VAR`/`IVAR` declarations of an `.smv`: ceil(log2 |domain|) each. */
function smvBits(smv: string): { vars: number; bits: number; ivarBits: number; decls: string[] } {
    let bits = 0, ivarBits = 0, vars = 0;
    let section = '';
    const decls: string[] = [];
    for (const l of smv.split('\n')) {
        const t = l.trim();
        if (/^(VAR|IVAR|FROZENVAR)\b/.test(t)) { section = t.split(/\s/)[0]; continue; }
        if (/^(ASSIGN|DEFINE|INIT|TRANS|INVAR|INVARSPEC|LTLSPEC|CTLSPEC|MODULE|JUSTICE|FAIRNESS)\b/.test(t)) { section = ''; continue; }
        if (!section) continue;
        const m = /^([A-Za-z_][\w.]*)\s*:\s*(.+?);/.exec(t);
        if (!m) continue;
        const dom = m[2];
        let size = 0;
        if (dom === 'boolean') size = 2;
        else if (/^-?\d+\s*\.\.\s*-?\d+$/.test(dom)) { const [lo, hi] = dom.split('..').map(Number); size = hi - lo + 1; }
        else if (dom.startsWith('{')) size = dom.slice(1, -1).split(',').length;
        const b = Math.ceil(Math.log2(Math.max(size, 2)));
        decls.push(`${section} ${m[1]}:${size}`);
        if (section === 'IVAR') ivarBits += b; else { bits += b; vars++; }
    }
    return { vars, bits, ivarBits, decls };
}

// ── one program ──────────────────────────────────────────────────────────────

function runProgram(p: Prog): Record<string, unknown> {
    const L = p.lang === 'tiny' ? T1 : T4;
    // compile phases (each median of 5 after a warm-up)
    const parse = bench(() => L.parse(p.text));
    const objects = parse.v;
    const comp = bench(() => compileOpsem(L.opsem, L.mm, objects));
    const c: OpsemCompileResult = comp.v;
    if (!c.ok || !c.program) throw new Error(`${p.id}: ${JSON.stringify(c.diagnostics)}`);
    const frag = L.frag ? bench(() => compileOpsem(L.frag!, L.mm, objects)) : undefined;
    const flatR = bench(() => olFlatten(c.program!));
    if (!flatR.v.ok) throw new Error(`${p.id}: flatten ${JSON.stringify(flatR.v.defects)}`);
    const flat: OlFlatProgram = flatR.v.program;
    const smvR = bench(() => opsemToSmv(c));
    if (!smvR.v.ok) throw new Error(`${p.id}: smv ${JSON.stringify(smvR.v.defects)}`);
    writeFileSync(join(GEN, `${p.id}.smv`), smvR.v.smv);

    const o = c.trace!.object.name;
    const pcName = smvStateName(o, 'pc');
    const byPos = new Map(objects.map(x => [opsemPositionName(x.id), x]));
    const clsOfPc = (pc: string): string => byPos.get(pc)?.cls ?? pc;

    // initial state (values of the program; a free variable takes the low end of its domain)
    const initial: Vals = { halted: 'FALSE' };
    for (const v of flat.stateVars) {
        const name = smvStateName(v.object, v.attribute);
        initial[name] = v.initial === undefined ? (v.type.kind === 'boolean' ? 'FALSE' : String((v.type as { lo: number }).lo)) : toText(olEval(v.initial, {}));
    }
    const finished = (s: Vals): boolean => s.halted === 'TRUE' || s[pcName] === 'done';

    // 1. the oracle's nucleus driver: every guard of every operation per step, JjEL re-bound per evaluation
    const runDriver = (): { steps: number; s: Vals; byCls: Record<string, number> } => {
        let s = initial; let steps = 0; const byCls: Record<string, number> = {};
        while (!finished(s)) {
            byCls[clsOfPc(s[pcName])] = (byCls[clsOfPc(s[pcName])] ?? 0) + 1;
            const next = nucleusSuccessors(flat, s);
            if (next.length !== 1) throw new Error(`${p.id}: ${next.length} successors`);
            s = next[0]; steps++;
        }
        return { steps, s, byCls };
    };
    const driver = bench(runDriver);

    // 1b. same driver, dispatch on pc: only the operations whose guard names the current position (fix estimate)
    const pcOfOp = new Map<string, string>();
    for (const [op, t] of c.trace!.operations) pcOfOp.set(op, opsemPositionName(t.id));
    const byPc = new Map<string, OlFlatOperation[]>();
    for (const op of flat.operations) { const k = pcOfOp.get(op.operation) ?? '?'; byPc.set(k, [...(byPc.get(k) ?? []), op]); }
    const runDispatch = (): { steps: number; s: Vals; guards: number } => {
        let s = initial; let steps = 0; let guards = 0;
        while (!finished(s)) {
            const ops = byPc.get(s[pcName]) ?? [];
            guards += ops.length;
            const en = ops.filter((op: OlFlatOperation) => enabled(op, s));
            if (en.length !== 1) throw new Error(`${p.id}: ${en.length} enabled at ${s[pcName]}`);
            s = fire(en[0], s); steps++;
        }
        return { steps, s, guards };
    };
    const dispatch = bench(runDispatch);

    // 1c. dispatch on pc and no JjEL: the compiler's own OpsemDyn tree-walker (opsemDynEval) on the same guards/effects
    const dynByPc = new Map<string, { guard: OpsemDyn; writes: [string, OpsemDyn][] }[]>();
    for (const [op, d] of c.dyn!) {
        const k = pcOfOp.get(op) ?? '?';
        dynByPc.set(k, [...(dynByPc.get(k) ?? []), { guard: d.guard, writes: [...d.writes] }]);
    }
    const attrs = flat.stateVars.filter(v => v.attribute !== 'pc').map(v => v.attribute);
    const runDyn = (): { steps: number; pc: string; vars: Record<string, number | boolean> } => {
        let pc = initial[pcName]; let vars: Record<string, number | boolean> = {};
        for (const a of attrs) { const t = initial[smvStateName(o, a)]; vars[a] = t === 'TRUE' ? true : t === 'FALSE' ? false : Number(t); }
        let steps = 0;
        while (pc !== 'done') {
            const s = { pc, vars };
            const en = (dynByPc.get(pc) ?? []).filter(x => opsemDynEval(x.guard, s) === true);
            if (en.length !== 1) throw new Error(`${p.id}: dyn ${en.length} enabled at ${pc}`);
            const nv = { ...vars }; let npc = pc;
            for (const [k, e] of en[0].writes) { const v = opsemDynEval(e, s); if (k === 'pc') npc = v as string; else nv[k] = v as number | boolean; }
            pc = npc; vars = nv; steps++;
        }
        return { steps, pc, vars };
    };
    const dyn = bench(runDyn);

    // 2. the production nucleus (olNucleus.ts): candidates + step, as the simulator drives it
    const nuc = olNucleus(c.program, { choose: v => (v.type.kind === 'boolean' ? false : (v.type as { lo: number }).lo) });
    if (!nuc.ok) throw new Error(`${p.id}: nucleus ${JSON.stringify(nuc.defects)}`);
    const N = nuc.nucleus;
    const runProd = (): { steps: number; pc: unknown } => {
        let cfg: any = { state: N.initial, event: null }; let steps = 0;
        for (;;) {
            if (cfg.state.attrs.get(o)?.get('pc') === 'done') break;
            const cs = N.candidates(cfg, N.guards);
            if (cs.candidates.length === 0) break;
            const out = N.step(cfg, cs.candidates[0].transition, N.guards, N.actions);
            if (out.kind !== 'fired') break;
            cfg = out.next; steps++;
        }
        return { steps, pc: cfg.state.attrs.get(o)?.get('pc') };
    };
    const prod = bench(runProd);
    // where a production step goes: candidates() alone and step() alone, on the initial configuration
    const cfg0: any = { state: N.initial, event: null };
    const cand0 = N.candidates(cfg0, N.guards).candidates[0].transition;
    const prodCandidates = bench(() => N.candidates(cfg0, N.guards));
    const prodStep = bench(() => N.step(cfg0, cand0, N.guards, N.actions));
    const access0 = stateAccess(N.initial);
    const oneGuard = bench(() => N.guards(cand0, null, access0));

    // 3. the reference interpreter of tiny.oracle.test.ts (dialect 1 only)
    let ref: { ms: number; v: { steps: number; s: Vals } } | undefined;
    // 4. the tuned hand interpreter of tuned.ts (dialect 1 only, P-2026-12-13-0311): must agree with the reference
    let tuned: { ms: number } | undefined;
    if (p.lang === 'tiny') {
        const R = tinyReference(objects);
        const start: Vals = R.initial.find((s: Vals) => Object.entries(initial).every(([k, v]) => s[k] === v)) ?? R.initial[0];
        ref = bench(() => { let s = start; let steps = 0; while (!finished(s)) { s = R.succ(s)[0]; steps++; } return { steps, s }; });
        const line = (s: Vals): string => Object.keys(initial).sort().map(k => `${k}=${s[k]}`).join(' ');
        if (line(ref.v.s) !== line(driver.v.s)) throw new Error(`${p.id}: final states differ\n${line(ref.v.s)}\n${line(driver.v.s)}`);
        const TT = tinyTuned(objects);
        const tb = bench(() => TT.run());
        if (line(TT.vals(tb.v)) !== line(ref.v.s) || tb.v.steps !== ref.v.steps) {
            throw new Error(`${p.id}: tuned differs from reference\n${line(TT.vals(tb.v))} steps ${tb.v.steps}\n${line(ref.v.s)} steps ${ref.v.steps}`);
        }
        tuned = { ms: tb.ms };
    }
    if (dispatch.v.steps !== driver.v.steps || dyn.v.steps !== driver.v.steps || prod.v.steps !== driver.v.steps) {
        throw new Error(`${p.id}: step counts differ driver ${driver.v.steps} dispatch ${dispatch.v.steps} dyn ${dyn.v.steps} prod ${prod.v.steps}`);
    }

    // statements executed: steps at a position that is a source statement (Block is structure, not a statement)
    const stmts = Object.entries(driver.v.byCls).filter(([k]) => k !== 'Block').reduce((a, [, n]) => a + n, 0);
    const sps = (ms: number, n: number): number => Math.round(n / (ms / 1000));
    const sb = smvBits(smvR.v.smv);
    return {
        id: p.id, lang: p.lang,
        structure: {
            objects: objects.length, pcValues: c.trace!.positions.size, operations: flat.operations.length,
            stateVars: flat.stateVars.length, smvStateBits: sb.bits, smvIvarBits: sb.ivarBits, smvDecls: sb.decls,
            smvLines: smvR.v.smv.split('\n').length, freeVars: c.free,
        },
        compileMs: { parse: parse.ms, compile: comp.ms, compileFragForm: frag?.ms, flatten: flatR.ms, smv: smvR.ms },
        steps: driver.v.steps, stmtsExecuted: stmts, stepsByClass: driver.v.byCls, final: driver.v.s,
        runMs: { driver: driver.ms, dispatch: dispatch.ms, dynDispatch: dyn.ms, production: prod.ms, reference: ref?.ms, tuned: tuned?.ms },
        stmtsPerSec: {
            driver: sps(driver.ms, stmts), dispatch: sps(dispatch.ms, stmts), dynDispatch: sps(dyn.ms, stmts),
            production: sps(prod.ms, stmts), reference: ref ? sps(ref.ms, ref.v.steps) : undefined, tuned: tuned && ref ? sps(tuned.ms, ref.v.steps) : undefined,
        },
        productionSplitUs: { candidates: prodCandidates.ms * 1000, step: prodStep.ms * 1000, oneGuard: oneGuard.ms * 1000 },
        guardsPerStep: { scan: flat.operations.length, dispatch: dispatch.v.guards / Math.max(1, dispatch.v.steps) },
        ratioVsReference: ref ? {
            driver: driver.ms / ref.ms, production: prod.ms / ref.ms, dispatch: dispatch.ms / ref.ms, dynDispatch: dyn.ms / ref.ms,
            tuned: tuned ? tuned.ms / ref.ms : undefined,
        } : undefined,
        ratioVsTuned: tuned ? { production: prod.ms / tuned.ms, reference: ref!.ms / tuned.ms, dynDispatch: dyn.ms / tuned.ms } : undefined,
    };
}

// `--agree`: the tuned interpreter against the reference on every `tiny/*.tiny` fixture (overflow.tiny halts), from the
// reference's initial state where every free variable takes the low end of its domain, then exit.
if (process.argv.includes('--agree')) {
    const { readdirSync } = await import('node:fs');
    for (const f of readdirSync(join(FIX, 'tiny')).filter(x => x.endsWith('.tiny')).sort()) {
        const objects = T1.parse(readFileSync(join(FIX, 'tiny', f), 'utf8'));
        const R = tinyReference(objects);
        const TT = tinyTuned(objects);
        const t = TT.run();
        const start: Vals = R.initial[0]; // the reference enumerates FALSE before TRUE and lo first: all free variables low
        let s = start, steps = 0;
        while (!(s.halted === 'TRUE' || Object.entries(s).some(([k, v]) => /_pc$/.test(k) && v === 'done')) && steps < 1e6) { s = R.succ(s)[0]; steps++; }
        const line = (x: Vals): string => Object.keys(x).sort().map(k => `${k}=${x[k]}`).join(' ');
        const got = TT.vals(t);
        const ok = line(got) === line(s) && t.steps === steps;
        console.log(`${ok ? 'agree' : 'DIFFER'} ${f} steps=${steps} halted=${s.halted}${ok ? '' : `\n  tuned ${line(got)} steps ${t.steps}\n  ref   ${line(s)}`}`);
        if (!ok) process.exitCode = 1;
    }
    process.exit();
}

const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const out = PROGS.filter(p => only.length === 0 || only.includes(p.id)).map(p => { const r = runProgram(p); process.stderr.write(`done ${p.id}\n`); return r; });
writeFileSync(join(tmpdir(), 'bench_jjsem', 'benchA.json'), JSON.stringify(out, null, 1));
const f = (x: number | undefined, d = 2): string => (x === undefined ? '-' : x.toFixed(d));
for (const r of out as any[]) {
    console.log(`${r.id.padEnd(20)} pc=${r.structure.pcValues} ops=${r.structure.operations} bits=${r.structure.smvStateBits}+${r.structure.smvIvarBits} steps=${r.steps} stmts=${r.stmtsExecuted} ` +
        `ms drv=${f(r.runMs.driver)} prod=${f(r.runMs.production)} disp=${f(r.runMs.dispatch)} dyn=${f(r.runMs.dynDispatch)} ref=${f(r.runMs.reference)} tun=${f(r.runMs.tuned, 3)} ` +
        `| us cand=${f(r.productionSplitUs.candidates)} step=${f(r.productionSplitUs.step)} guard=${f(r.productionSplitUs.oneGuard)} ` +
        `| compile parse=${f(r.compileMs.parse)} comp=${f(r.compileMs.compile)} frag=${f(r.compileMs.compileFragForm)} flat=${f(r.compileMs.flatten)} smv=${f(r.compileMs.smv)}`);
}
