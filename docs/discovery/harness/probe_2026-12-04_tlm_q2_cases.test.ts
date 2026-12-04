/**
 * Probe of P-2026-12-04-1906 (Transaction-Level Modeling discovery, lane L3), question 2. Read-only on the product
 * code and on micron-proto; runs from this folder with vitest's globals:
 *
 *   cd frontend && PROTO=/Users/alfonso/Downloads/micron-proto node scripts/run-quiet.mjs tlm-q2 -- \
 *     node node_modules/vitest/vitest.mjs run --root ../docs/discovery/harness --globals --environment node \
 *     probe_2026-12-04_tlm_q2
 *
 * The TLM models of arb3_rr and rv_pf4, written by hand as data in the vocabulary of the report's question 1, are
 * OL-Core programs (`OlProgram`, front end A): this probe measures whether OL-Core holds them as they are, by running
 * the trunk's back end `olToSmv` on them and nuXmv on the result. What the Brief gives directly (requesters,
 * priorities, bounds, instruction encodings) is read from the kernel Brief's XMI by regular expressions; what is
 * written here by hand stands for what Brief to TLM, or a library, would have to provide.
 *
 * Writes only the `.out.txt` beside this file and scratch files under the system temp folder (never into
 * micron-proto). nuXmv is `$NUXMV`, else `nuXmv` on the PATH; without it the verdict lines say so.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { olToSmv } from '../../../frontend/src/model/objectLayer/olToSmv';
import { parseAction, parseExpressionStrict } from '../../../frontend/src/jjel/parser/parser';
import type { JjelExpression } from '../../../frontend/src/jjel/types/ast';
import type {
    OlAction, OlAttribute, OlClass, OlFormula, OlObject, OlOperation, OlProgram, OlReference, OlType,
} from '../../../frontend/src/model/objectLayer/olTypes';

const PROTO = process.env.PROTO ?? '/Users/alfonso/Downloads/micron-proto';
const OUT = join(__dirname, 'probe_2026-12-04_tlm_q2_cases.out.txt');
const SCRATCH = join(tmpdir(), 'tlm_probe_2026-12-04');
const lines: string[] = [];
const log = (s = '') => lines.push(s);

// ---------------------------------------------------------------- fixture helpers (as olFixture.ts, front end A)
function expr(source: string): JjelExpression {
    const r = parseExpressionStrict(source);
    if (!r.expression || r.errors.length > 0) throw new Error(`cannot parse '${source}': ${r.errors.map(e => e.message).join('; ')}`);
    return r.expression;
}
function act(source: string): OlAction {
    const r = parseAction(source);
    if (!r.action || r.errors.length > 0) throw new Error(`cannot parse '${source}': ${r.errors.map(e => e.message).join('; ')}`);
    return { kind: 'assign', op: ':=', target: r.action.target as unknown as JjelExpression, value: r.action.value };
}
const state = (name: string, type: OlType, init?: string): OlAttribute =>
    ({ kind: 'attribute', name, type, isFrozen: false, ...(init ? { defaultValue: expr(init) } : {}) });
const ref = (name: string, target: string, lower = 1, upper = 1): OlReference => ({ kind: 'reference', name, target, lower, upper });
const word = (width: number): OlType => ({ kind: 'word', width, signed: false });
const range = (lo: number, hi: number): OlType => ({ kind: 'range', lo, hi });
const bool: OlType = { kind: 'boolean' };
const atom = (source: string): OlFormula => ({ kind: 'atom', expr: expr(source) });

// ---------------------------------------------------------------- nuXmv
function nuxmvBin(): string | null {
    if (process.env.NUXMV && existsSync(process.env.NUXMV)) return process.env.NUXMV;
    for (const dir of (process.env.PATH ?? '').split(':')) if (dir && existsSync(join(dir, 'nuXmv'))) return join(dir, 'nuXmv');
    return null;
}
function runNuxmv(name: string, smv: string, commands: string[], timeoutMs = 240_000): string[] {
    mkdirSync(SCRATCH, { recursive: true });
    const smvPath = join(SCRATCH, `${name}.smv`);
    const cmdPath = join(SCRATCH, `${name}.cmd`);
    writeFileSync(smvPath, smv);
    writeFileSync(cmdPath, commands.join('\n') + '\n');
    const bin = nuxmvBin();
    if (!bin) return ['nuXmv not found: no verdict'];
    const t0 = Date.now();
    let text: string;
    try {
        text = execFileSync(bin, ['-source', cmdPath, smvPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: timeoutMs, maxBuffer: 64 << 20 });
    } catch (e: any) {
        text = `${e.stdout ?? ''}${e.stderr ?? ''}\n[nuXmv exit: ${e.status ?? e.signal ?? 'error'}]`;
    }
    writeFileSync(join(SCRATCH, `${name}.log`), text);
    // First step of the first counterexample: the chosen operation and, for the core, the instruction.
    let firstStep = 0;
    const verdicts = text.split('\n')
        .filter(l => !l.startsWith("***")).filter(l => /^-- (invariant|specification) /.test(l) || /is (true|false)$/.test(l) || /\[nuXmv exit/.test(l) || /^(\*\*\*|ERROR|file .* line)/i.test(l) || /no admissible|deadlock|fair states/i.test(l)
            || (/^\s+(sel|input_instr) = /.test(l) && firstStep++ < 2))
        .map(l => l.length > 220 ? `${l.slice(0, 200)} ... ${l.slice(-18)}` : l);
    return [`nuXmv ${Date.now() - t0} ms, log ${join(SCRATCH, `${name}.log`)}`, ...verdicts];
}

function measure(p: OlProgram): string {
    const instances = p.objects.reduce((n, o) => {
        const c = p.classes.find(k => k.name === o.class)!;
        return n + (c.operations?.length ?? 0);
    }, 0);
    const stateAttrs = p.objects.reduce((n, o) => {
        const c = p.classes.find(k => k.name === o.class)!;
        return n + (c.features ?? []).filter(f => f.kind === 'attribute' && !f.isFrozen).length;
    }, 0);
    return `classes ${p.classes.length}, objects ${p.objects.length}, operations ${p.classes.reduce((n, c) => n + (c.operations?.length ?? 0), 0)}, ` +
        `operation instances ${instances}, state variables ${stateAttrs}, inputs ${p.inputs?.length ?? 0}, properties ${p.properties?.length ?? 0}`;
}

function translate(p: OlProgram): string | null {
    const r = olToSmv(p);
    if (!r.ok) {
        log(`olToSmv: REFUSED, ${r.defects.length} defect(s)`);
        for (const d of r.defects.slice(0, 12)) log(`  ${d.code}: ${d.message.slice(0, 200)}`);
        return null;
    }
    const smvLines = r.smv.split('\n').length;
    log(`olToSmv: ok, ${smvLines} lines, ${r.smv.length} bytes`);
    return r.smv;
}

// ================================================================= arb3_rr
interface Requester { name: string; priority: number }
function readArbiterBrief(file: string) {
    const x = readFileSync(join(PROTO, 'models/kernel', file), 'utf8');
    const head = x.slice(0, x.indexOf('<lib'));
    const requesters: Requester[] = [...head.matchAll(/<items xsi:type="Item" [^>]*name="([^"]+)">\s*<props [^>]*key="priority" value="(\d+)"/g)]
        .map(m => ({ name: m[1], priority: Number(m[2]) }));
    const reqs = [...head.matchAll(/<requirements xsi:type="Requirement" [^>]*name="([^"]+)" kind="([^"]+)"/g)].map(m => ({ name: m[1], kind: m[2] }));
    const bounds = [...head.matchAll(/key="bound" value="(\d+)"\/>\s*<texts [^>]*key="requester" value="([^"]+)"/g)].map(m => ({ requester: m[2], bound: Number(m[1]) }));
    const template = /<realization xsi:type="Template" [^>]*name="([^"]+)"/.exec(x)?.[1];
    return { requesters, reqs, bounds, template };
}

type Policy = 'round_robin' | 'fixed' | 'free';

/** Does q win over r when the round-robin pointer is `last`? The order starts after `last`. */
function rrBeats(q: Requester, r: Requester, last: number, n: number): boolean {
    const d = (p: number) => (p - last - 1 + n) % n;
    return d(q.priority) < d(r.priority);
}

function arbiterTlm(name: string, rs: Requester[], policy: Policy): OlProgram {
    const n = rs.length;
    const guard = (q: Requester): string => {
        const others = rs.filter(r => r !== q);
        const parts = others.map(r => {
            if (policy === 'free') return null;
            if (policy === 'fixed') return r.priority < q.priority ? `not self.${r.name}.[pending]` : null;
            const lasts = [...Array(n).keys()].filter(l => rrBeats(q, r, l, n));
            if (lasts.length === n) return null;
            const when = lasts.length === 0 ? 'false' : lasts.map(l => `self.[last] == ${l}`).join(' or ');
            return `(not self.${r.name}.[pending] or ${when})`;
        }).filter(Boolean);
        return [`self.${q.name}.[pending]`, ...parts].join(' and ');
    };
    const grant = (q: Requester): OlOperation => {
        const others = rs.filter(r => r !== q);
        const higher = rs.filter(r => r.priority < q.priority);
        const body: OlAction[] = [
            act(`self.${q.name}.[pending] := false`),
            act(`self.${q.name}.[waited] := 0`),
            act(`self.[last] := ${q.priority}`),
            ...others.map(r => act(`self.${r.name}.[waited] := if self.${r.name}.[pending] then self.${r.name}.[waited] + 1 else self.${r.name}.[waited]`)),
        ];
        if (higher.length > 0) {
            body.push(act(`self.[prio_violated] := self.[prio_violated] or ${higher.map(r => `self.${r.name}.[pending]`).join(' or ')}`));
        }
        return { name: `grant_${q.name}`, pre: expr(guard(q)), body };
    };
    const classes: OlClass[] = [
        {
            name: 'Requester',
            features: [state('pending', bool, 'false'), state('waited', range(0, 7), '0')],
            operations: [{ name: 'request', pre: expr('not self.[pending]'), body: [act('self.[pending] := true')] }],
        },
        {
            name: 'Arbiter',
            features: [
                ...rs.map(r => ref(r.name, 'Requester')),
                state('last', range(0, n - 1), String(n - 1)),
                state('prio_violated', bool, 'false'),
            ],
            operations: rs.map(grant),
        },
    ];
    const objects: OlObject[] = [
        ...rs.map(r => ({ name: r.name, class: 'Requester' })),
        { name: 'arb', class: 'Arbiter', values: rs.map(r => ({ feature: r.name, objects: [r.name] })) },
    ];
    return {
        name: `${name}_tlm_${policy}`,
        classes,
        objects,
        properties: [
            // BOUNDED_WAIT, in transactions: while q is pending, at most n - 1 grants go to others.
            ...rs.map(r => ({ kind: 'invar' as const, formula: atom(`${r.name}.[waited] <= ${n - 1}`) })),
            // PRIORITY, in transactions: no grant while a requester of higher priority is pending.
            { kind: 'invar', formula: atom('not arb.[prio_violated]') },
        ],
    };
}

// ================================================================= rv_pf4
interface Instr { name: string; mask: number; match: number }
function readCoreBrief(file: string) {
    const x = readFileSync(join(PROTO, 'models/kernel', file), 'utf8');
    const head = x.slice(0, x.indexOf('<lib'));
    const params = Object.fromEntries([...head.matchAll(/<params [^>]*name="([^"]+)" value="(\d+)"/g)].map(m => [m[1], Number(m[2])]));
    const picks = [...head.matchAll(/<picks [^>]*name="([^"]+)"/g)].map(m => m[1]);
    const reqs = [...head.matchAll(/<requirements [^>]*name="([^"]+)" kind="([^"]+)"/g)].map(m => ({ name: m[1], kind: m[2] }));
    const lib = x.slice(x.indexOf('<lib'), x.indexOf('<realization'));
    const items: Instr[] = [...lib.matchAll(/<items xsi:type="Item" [^>]*name="([^"]+)">\s*<props [^>]*key="mask" value="(\d+)"\/>\s*<props [^>]*key="match" value="(\d+)"/g)]
        .map(m => ({ name: m[1], mask: Number(m[2]), match: Number(m[3]) }));
    const sets = Object.fromEntries([...lib.matchAll(/<sets [^>]*name="([^"]+)" names="([^"]*)"/g)].map(m => [m[1], m[2].split(' ')]));
    // Slots per item and the free names their bodies read (names of the template or of the observation contract).
    const itemBlocks = lib.split(/<items xsi:type="Item" /).slice(1).map(b => b.slice(0, b.indexOf('</items>')));
    const slotCount: Record<string, number> = {};
    const freeRefs: Record<string, number> = {};
    for (const b of itemBlocks) {
        for (const m of b.matchAll(/<slots [^>]*name="([^"]+)"/g)) slotCount[m[1]] = (slotCount[m[1]] ?? 0) + 1;
        for (const m of b.matchAll(/xsi:type="Ref" [^>]*name="([^"]+)"/g)) freeRefs[m[1]] = (freeRefs[m[1]] ?? 0) + 1;
    }
    const template = /<realization xsi:type="Template" [^>]*name="([^"]+)"/.exec(x)?.[1];
    const tpl = x.slice(x.indexOf('<realization'));
    const tplRegs = [...tpl.matchAll(/<regs xsi:type="Register" [^>]*name="([^"]+)"/g)].map(m => m[1]);
    return { params, picks, reqs, items, sets, slotCount, freeRefs, template, tplRegs };
}

/** mask/match as field comparisons: one slice per maximal run of mask bits (JjEL cannot parse `x.and(y)`). */
function decode(i: Instr): string {
    const conds: string[] = [];
    let b = 0;
    while (b < 32) {
        if (((i.mask >>> b) & 1) === 0) { b++; continue; }
        let hi = b;
        while (hi + 1 < 32 && ((i.mask >>> (hi + 1)) & 1) === 1) hi++;
        const w = hi - b + 1;
        const v = Number((BigInt(i.match) >> BigInt(b)) & ((1n << BigInt(w)) - 1n));
        conds.push(`input.instr.slice(${hi}, ${b}) == bits(${w}, ${v})`);
        b = hi + 1;
    }
    return conds.join(' and ');
}

function coreTlm(name: string, xlen: number, nregs: number, picks: string[], items: Instr[], writers: Set<string>): { program: OlProgram; handWritten: string[] } {
    if (xlen !== 4 || nregs !== 4) throw new Error('the hand-written immediates below assume xlen = 4 and nregs = 4');
    const W = (v: number) => `bits(4, ${v})`;
    const I = 'input.instr';
    const regs = [1, 2, 3];
    const read = (field: string) => regs.reduceRight((acc, k) => `if ${field} == bits(2, ${k}) then self.x${k}.[val] else ${acc}`, W(0));
    const X = `(${read(`${I}.slice(16, 15)`)})`;
    const Y = `(${read(`${I}.slice(21, 20)`)})`;
    const rd = `${I}.slice(8, 7)`;
    const pc = 'self.[pc]';
    // The immediates truncated to xlen = 4 bits (the reference's r_imm_* of the Brief, lowered by hand).
    const immI = `${I}.slice(23, 20)`;
    const immS = `${I}.slice(10, 7)`;
    const immB = `${I}.slice(10, 8).concat(bits(1, 0))`;
    const immJ = `${I}.slice(23, 21).concat(bits(1, 0))`;
    const shamtI = `${I}.slice(21, 20)`;
    // A shift by a variable amount, unrolled: bvToSmv takes literal amounts only.
    const shift = (op: 'shl' | 'shr' | 'ashr', v: string, amt: string) =>
        `(if ${amt} == bits(2, 0) then ${v} else if ${amt} == bits(2, 1) then ${v}.${op}(1) else if ${amt} == bits(2, 2) then ${v}.${op}(2) else ${v}.${op}(3))`;
    const b01 = (c: string) => `(if ${c} then ${W(1)} else ${W(0)})`;
    const result: Record<string, string> = {
        ADD: `${X} + ${Y}`, SUB: `${X} - ${Y}`,
        ADDI: `${X} + ${immI}`,
        SLT: b01(`${X}.asSigned() < ${Y}.asSigned()`), SLTU: b01(`${X} < ${Y}`),
        SLTI: b01(`${X}.asSigned() < ${immI}.asSigned()`), SLTIU: b01(`${X} < ${immI}`),
        SLL: shift('shl', X, `${Y}.slice(1, 0)`), SRL: shift('shr', X, `${Y}.slice(1, 0)`), SRA: shift('ashr', X, `${Y}.slice(1, 0)`),
        SLLI: shift('shl', X, shamtI), SRLI: shift('shr', X, shamtI), SRAI: shift('ashr', X, shamtI),
        LUI: W(0), AUIPC: pc, JAL: `${pc} + ${W(4)}`, JALR: `${pc} + ${W(4)}`, LW: 'input.ldata',
    };
    // and / or / xor lex as keywords after a dot (ticket of P-2026-10-20-2331): written bit by bit with concat.
    const bitwise = (a: string, b: string, op: 'and' | 'or' | 'xor') => {
        const bit = (k: number) => {
            const x = `${a}.slice(${k}, ${k})`, y = `${b}.slice(${k}, ${k})`;
            const c = op === 'and' ? `${x} == bits(1, 1) and ${y} == bits(1, 1)` : op === 'or' ? `${x} == bits(1, 1) or ${y} == bits(1, 1)` : `${x} != ${y}`;
            return `(if ${c} then bits(1, 1) else bits(1, 0))`;
        };
        return `${bit(3)}.concat(${bit(2)}, ${bit(1)}, ${bit(0)})`;
    };
    result.AND = bitwise(X, Y, 'and'); result.OR = bitwise(X, Y, 'or'); result.XOR = bitwise(X, Y, 'xor');
    result.ANDI = bitwise(X, immI, 'and'); result.ORI = bitwise(X, immI, 'or'); result.XORI = bitwise(X, immI, 'xor');
    const cond: Record<string, string> = {
        BEQ: `${X} == ${Y}`, BNE: `${X} != ${Y}`, BLT: `${X}.asSigned() < ${Y}.asSigned()`, BGE: `${X}.asSigned() >= ${Y}.asSigned()`,
        BLTU: `${X} < ${Y}`, BGEU: `${X} >= ${Y}`,
    };
    const nextPc = (op: string): string => {
        if (op in cond) return `if ${cond[op]} then ${pc} + ${immB} else ${pc} + ${W(4)}`;
        if (op === 'JAL') return `${pc} + ${immJ}`;
        if (op === 'JALR') return `(${X} + ${immI}).slice(3, 1).concat(bits(1, 0))`;
        return `${pc} + ${W(4)}`;
    };
    const handWritten: string[] = [];
    const ops: OlOperation[] = [];
    for (const op of picks) {
        const it = items.find(i => i.name === op);
        if (!it) throw new Error(`no library item ${op}`);
        const body: OlAction[] = [act(`self.[pc] := ${nextPc(op)}`)];
        if (writers.has(op)) {
            if (!(op in result)) throw new Error(`no hand-written result for ${op}`);
            for (const k of regs) body.push(act(`self.x${k}.[val] := if ${rd} == bits(2, ${k}) then ${result[op]} else self.x${k}.[val]`));
            handWritten.push(op);
        } else if (op in cond) handWritten.push(op);
        if (op === 'SW') {
            body.push(act(`self.dm.[kind] := 'store'`), act(`self.dm.[addr] := ${X} + ${immS}`), act(`self.dm.[data] := ${Y}`));
            handWritten.push(op);
        } else if (op === 'LW') {
            body.push(act(`self.dm.[kind] := 'load'`), act(`self.dm.[addr] := ${X} + ${immI}`));
        } else {
            body.push(act(`self.dm.[kind] := 'none'`));
        }
        ops.push({ name: op.toLowerCase(), pre: expr(decode(it)), body });
    }
    const classes: OlClass[] = [
        { name: 'Reg', features: [state('val', word(4), 'bits(4, 0)')] },
        { name: 'DataPort', features: [state('kind', { kind: 'enum', literals: ['none', 'load', 'store'] }, "'none'"), state('addr', word(4), 'bits(4, 0)'), state('data', word(4), 'bits(4, 0)')] },
        { name: 'Hart', features: [...regs.map(k => ref(`x${k}`, 'Reg')), ref('dm', 'DataPort'), state('pc', word(4), 'bits(4, 0)')], operations: ops },
    ];
    const objects: OlObject[] = [
        ...regs.map(k => ({ name: `x${k}`, class: 'Reg' })),
        { name: 'dm', class: 'DataPort' },
        { name: 'hart', class: 'Hart', values: [...regs.map(k => ({ feature: `x${k}`, objects: [`x${k}`] })), { feature: 'dm', objects: ['dm'] }] },
    ];
    return {
        program: {
            name: `${name}_tlm`,
            inputs: [{ name: 'instr', type: word(32) }, { name: 'ldata', type: word(4) }],
            classes,
            objects,
            properties: [
                // The no-exception convention: is the pc always 4-aligned? (the cosimulation stops a run when it is not)
                { kind: 'invar', formula: atom('hart.[pc].slice(1, 0) == bits(2, 0)') },
                // A sanity property that must hold: the data port always carries one of its three kinds.
                { kind: 'invar', formula: atom("dm.[kind] == 'store' or dm.[kind] == 'load' or dm.[kind] == 'none'") },
            ],
        },
        handWritten,
    };
}

describe('TLM probe, question 2', () => {
    afterAll(() => writeFileSync(OUT, lines.join('\n') + '\n'));

    it('arb3_rr: the TLM as an OL-Core program, three policies', () => {
        const b = readArbiterBrief('arb3_rr.xmi');
        log('== arb3_rr');
        log(`Brief (read from the XMI): requesters ${b.requesters.map(r => `${r.name}:${r.priority}`).join(' ')}; requirements ${b.reqs.map(r => `${r.name}/${r.kind}`).join(' ')}; bounds ${b.bounds.map(x => `${x.requester}=${x.bound}`).join(' ')}; template ${b.template}`);
        expect(b.requesters.length).toBe(3);
        for (const policy of ['round_robin', 'fixed', 'free'] as Policy[]) {
            const p = arbiterTlm('arb3_rr', b.requesters, policy);
            log(`-- policy ${policy}: ${measure(p)}`);
            const smv = translate(p);
            if (!smv) continue;
            for (const l of runNuxmv(p.name, smv, ['set default_trace_plugin 1', 'go', 'check_fsm', 'check_invar', 'quit'])) log(`   ${l}`);
        }
    });

    it('rv_pf4: the TLM as an OL-Core program', () => {
        const b = readCoreBrief('rv_pf4.xmi');
        log('');
        log('== rv_pf4');
        log(`Brief (read from the XMI): params ${JSON.stringify(b.params)}; picks ${b.picks.length}; requirements ${b.reqs.map(r => `${r.name}/${r.kind}`).join(' ')}; template ${b.template}`);
        log(`Library: items with mask and match ${b.items.length}; sets ${Object.entries(b.sets).map(([k, v]) => `${k}(${v.length})`).join(' ')}`);
        log(`Library item slots: ${JSON.stringify(b.slotCount)}`);
        log(`Free names read by the item slots (not parameters): ${JSON.stringify(b.freeRefs)}`);
        log(`Template registers: ${b.tplRegs.join(' ')}`);
        const writers = new Set<string>(b.sets.writers ?? []);
        const { program, handWritten } = coreTlm('rv_pf4', b.params.xlen, b.params.nregs, b.picks, b.items, writers);
        log(`Operations whose decode comes from the Brief's mask and match: ${program.classes.find(c => c.name === 'Hart')!.operations!.length} of ${b.picks.length}`);
        log(`Operations whose effect was written by hand (result, branch condition or store): ${handWritten.length}`);
        log(`-- ${measure(program)}`);
        const smv = translate(program);
        expect(smv).not.toBeNull();
        if (!smv) return;
        log(`   VAR lines ${smv.split('\n').filter(l => /^\s+\w+ : /.test(l)).length}; DEFINE en_ lines ${smv.split("\n").filter(l => /^\s*en_hart_\w+ :=/.test(l)).length}`);
        for (const l of runNuxmv(program.name, smv, ['set default_trace_plugin 1', 'go', 'check_fsm', 'check_invar', 'quit'])) log(`   ${l}`);
    }, 600_000);
});
