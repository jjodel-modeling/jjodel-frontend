#!/usr/bin/env node
/**
 * P-2026-12-13-0146: the deterministic variant of a generated Interleave `.smv`, the design of the discovery report
 * §6 written out for the bench. Input: the `.smv` that `olToSmv` prints today ($TMPDIR/bench_jjsem/gen, written by
 * `docs/discovery/bench_jjsem/build.mjs`). Output, next to this file: `<id>.gen.smv` (the input, copied verbatim) and
 * `<id>.det.smv` (the variant). The rewrite is mechanical on the text olToSmv prints (olToSmv.ts:448-465), and it
 * refuses any shape it does not recognise:
 *
 * - `IVAR sel` is dropped; `sel` comes back as a state `DEFINE` (`case en_a : a; ...; TRUE : idle; esac`), so a trace
 *   still names the instance that fires from each state;
 * - `halting := (en_a & halt_a) | ...` when the program has a halting condition;
 * - `TRANS case sel = ...` becomes `ASSIGN`: per state variable, `case halted | halting : v; en_a : e_a; ...; TRUE : v;
 *   esac` over the instances that write it (a frame `next(v) = v` is no write), and `next(halted) := halted | halting`;
 * - everything else (VAR, the other DEFINEs, INIT, the specs) is kept byte for byte.
 *
 * Usage, from the repo root, after build.mjs: node docs/discovery/bench_ol_det/gen_det.mjs [ids...]
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const GEN = join(tmpdir(), 'bench_jjsem', 'gen');
const IDS = process.argv.slice(2).length > 0 ? process.argv.slice(2) : ['count1000', 'gcd_255_1_w255', 'gcd_1000_1_w1023'];

function det(text, id, variant = 'det') {
    const lines = text.split('\n');
    const at = l => { const i = lines.indexOf(l); if (i < 0) throw new Error(`${id}: no line '${l}'`); return i; };
    const iIvar = at('IVAR'), iVar = at('VAR'), iDefine = at('DEFINE'), iInit = at('INIT'), iTrans = at('TRANS');
    const ivars = lines.slice(iIvar + 1, iVar);
    if (ivars.length !== 1 || !/^ {2}sel : \{/.test(ivars[0])) throw new Error(`${id}: IVAR other than sel`);
    const stateVars = lines.slice(iVar + 1, iDefine).map(l => /^ {2}(\w+) : /.exec(l)?.[1]).filter(v => v && v !== 'halted');
    const iEsac = lines.indexOf('  esac;', iTrans);
    // Branches: `    sel = X :` then `      <conjunct>` lines.
    const branches = [];
    for (let i = iTrans + 2; i < iEsac; i++) {
        const head = /^ {4}sel = (\w+) :$/.exec(lines[i]);
        if (head) { branches.push({ op: head[1], parts: [] }); continue; }
        const part = /^ {6}(?:& )?(.*?);?$/.exec(lines[i]);
        if (!part || branches.length === 0) throw new Error(`${id}: unreadable TRANS line '${lines[i]}'`);
        branches[branches.length - 1].parts.push(part[1]);
    }
    const ops = branches.filter(b => b.op !== 'idle');
    const halts = new Map();
    const writes = new Map(stateVars.map(v => [v, []]));
    for (const b of ops) {
        if (b.parts[0] !== '!halted' || b.parts[1] !== `en_${b.op}`) throw new Error(`${id}: branch ${b.op} does not open with !halted & en_${b.op}`);
        const h = /^next\(halted\) = (\w+)$/.exec(b.parts[2]);
        if (!h) throw new Error(`${id}: branch ${b.op} has no next(halted)`);
        if (h[1] !== 'FALSE') halts.set(b.op, h[1]);
        for (const p of b.parts.slice(3)) {
            const m = /^next\((\w+)\) = (.*)$/.exec(p);
            if (!m || !writes.has(m[1])) throw new Error(`${id}: branch ${b.op}: '${p}'`);
            const [, v, rhs] = m;
            if (rhs === v) continue; // a frame condition
            const hv = halts.get(b.op);
            const kept = hv && rhs.startsWith(`(${hv} ? ${v} : `) && rhs.endsWith(')') ? rhs.slice(`(${hv} ? ${v} : `.length, -1) : rhs;
            // det: the halt is the first arm of every case; deti: inside the arm, as olToSmv's branch has it; detn: no halt.
            // detr: no halted, the arm guarded by !halt (a write that would leave its range does not fire; nuXmv
            // refuses an ASSIGN that can leave the range in any state, so detn, unguarded, does not load).
            const g = variant === 'detr' && hv ? `en_${b.op} & !${hv}` : `en_${b.op}`;
            writes.get(v).push(variant === 'deti' ? `en_${b.op} : ${rhs};` : `${g} : ${kept};`);
        }
    }
    const stop = variant === 'det' && halts.size > 0 ? 'halted | halting' : 'halted';
    const halting = halts.size > 0 ? 'halted | halting' : 'halted';
    const defines = [...lines.slice(iDefine + 1, iInit)];
    if (variant === 'detn') for (let k = defines.length - 1; k >= 0; k--) if (/^ {2}halt_/.test(defines[k])) defines.splice(k, 1);
    if (halts.size > 0 && variant !== 'detn' && variant !== 'detr') defines.push(`  halting := ${[...halts].map(([op, h]) => `(en_${op} & ${h})`).join(' | ')};`);
    defines.push(`  sel := case ${ops.map(b => `en_${b.op} : ${b.op};`).join(' ')} TRUE : idle; esac;`);
    const assign = ['ASSIGN'];
    for (const v of stateVars) {
        if (writes.get(v).length === 0) { assign.push(`  next(${v}) := ${v};`); continue; }
        assign.push(`  next(${v}) :=`, '    case', ...(variant === 'detn' || variant === 'detr' ? [] : [`      ${stop} : ${v};`]), ...writes.get(v).map(w => `      ${w}`), `      TRUE : ${v};`, '    esac;');
    }
    if (variant !== 'detn' && variant !== 'detr') assign.push(`  next(halted) := ${halting};`);
    const header = lines[0].replace('Generated by olToSmv; do not edit.', 'Deterministic variant by gen_det.mjs (P-2026-12-13-0146).');
    // The instance constants lost their declaration with the IVAR: nuXmv refuses an undeclared symbolic constant.
    const constants = `CONSTANTS ${[...ops.map(b => b.op), 'idle'].join(', ')};`;
    let vars = lines.slice(iVar + 1, iDefine);
    let init = lines.slice(iInit, iTrans);
    let tail = lines.slice(iEsac + 1);
    if (variant === 'detn' || variant === 'detr') {
        // The hand-model shape: no halted (valid only where no write can leave its range, report §5.2 cause 2).
        vars = vars.filter(l => l !== '  halted : boolean;');
        init = init.map(l => l.replace(' & !halted;', ';'));
        tail = tail.filter(l => l !== 'INVARSPEC !halted;');
    }
    return [header, ...lines.slice(1, iIvar), constants, 'VAR', ...vars, 'DEFINE', ...defines, ...init, ...assign, ...tail].join('\n');
}

for (const id of IDS) {
    const text = readFileSync(join(GEN, `${id}.smv`), 'utf8');
    const put = (name, content) => { const f = join(HERE, name); if (!existsSync(f) || readFileSync(f, 'utf8') !== content) writeFileSync(f, content); };
    put(`${id}.gen.smv`, text);
    for (const v of ['det', 'deti', 'detn', 'detr']) put(`${id}.${v}.smv`, det(text, id, v));
    process.stderr.write(`wrote ${id}.{gen,det,deti,detn,detr}.smv\n`);
}
