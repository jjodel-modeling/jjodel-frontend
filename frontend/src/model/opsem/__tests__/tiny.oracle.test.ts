/**
 * Acceptance of P-2026-12-05-0215 (memo §12): Tiny's `gcd` from text through `inverseEbnf`, `parseText`, the semantics
 * compiler, `olToSmv` and nuXmv.
 *
 * Three semantics meet here, each written without the others: the OL nucleus (an OL-Core interpreter over
 * `olFlatten`, as `objectLayer/__tests__/smvOracle.test.ts` has it), a reference interpreter of Tiny written from memo
 * §6 directly over the `TextObject`s, and nuXmv on the `.smv` (and on memo §7's model, verbatim). Under
 * `OPSEM_WRITE_ORACLE=1` this file runs nuXmv and writes `fixtures/tiny/opsem-oracle.json`; the normal run checks that
 * the oracle is current (sha256 of each `.smv`), that the reachable sets agree by hash, that the verdicts are the ones
 * the memo demands, and replays every counterexample step by step on the nucleus.
 */

import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EvaluationContext, JjelEvaluator } from '../../../jjel/evaluator';
import type { JjelValue } from '../../../jjel/evaluator';
import type { JjelExpression } from '../../../jjel/types/ast';
import type { TextObject } from '../../../codegen/textual/metamodel';
import { smvStateName } from '../../objectLayer/olExprToSmv';
import { olFlatten, olLeafOf } from '../../objectLayer/olFlatten';
import type { OlFlatOperation, OlFlatProgram } from '../../objectLayer/olFlatten';
import type { OlType } from '../../objectLayer/olTypes';
import { compileOpsem, opsemPositionName } from '../opsemCompile';
import type { OpsemCompileResult } from '../opsemCompile';
import { opsemToSmv } from '../opsemSmv';
import { TINY_DIR, tiny, tinyFile } from './tinyFixture';

type Vals = Record<string, string>;
interface Trace { readonly loop: number | null; readonly states: readonly Vals[]; readonly inputs: readonly Vals[] }
interface Verdict { readonly property: string; readonly holds: boolean; readonly counterexample?: Trace }
interface ModelOracle {
    readonly sha256: string;
    readonly reachable: { readonly count: number; readonly sha256: string };
    readonly verdicts: readonly Verdict[];
}
interface Oracle { readonly nuxmv: string; readonly memo7Verbatim: string; readonly models: Record<string, ModelOracle> }

const ORACLE = join(TINY_DIR, 'opsem-oracle.json');
const WRITE = Boolean(process.env.OPSEM_WRITE_ORACLE);
const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');

// ── the three Tiny programs, compiled ────────────────────────────────────────

interface Case {
    readonly file: string;
    readonly objects: readonly TextObject[];
    readonly compiled: OpsemCompileResult;
    readonly smv: string;
    readonly flat: OlFlatProgram;
    /** The LTL property of memo §7, over this program's names; `null` where it means nothing. */
    readonly ltl: string | null;
}

function compileCase(file: string): Case {
    const t = tiny();
    const objects = t.parse(tinyFile(file));
    const compiled = compileOpsem(tinyFile('tiny.opsem'), t.mm, objects);
    if (!compiled.ok || !compiled.program) throw new Error(`${file}: ${JSON.stringify(compiled.diagnostics)}`);
    const s = opsemToSmv(compiled);
    if (!s.ok) throw new Error(`${file}: ${JSON.stringify(s.defects)}`);
    const f = olFlatten(compiled.program);
    if (!f.ok) throw new Error(`${file}: ${JSON.stringify(f.defects)}`);
    const o = compiled.trace!.object.name;
    return { file, objects, compiled, smv: s.smv, flat: f.program, ltl: file.startsWith('gcd') ? `F (${o}_pc = done & ${o}_a = ${o}_b)` : null };
}

const CASES = ['gcd.tiny', 'gcd_free.tiny', 'overflow.tiny'] as const;
const compiled = new Map(CASES.map(f => [f, compileCase(f)]));
const get = (f: (typeof CASES)[number]): Case => compiled.get(f)!;

// ── the OL nucleus: an OL-Core interpreter over the flat program ─────────────

const toJjel = (t: string): JjelValue => (t === 'TRUE' ? true : t === 'FALSE' ? false : /^-?\d+$/.test(t) ? Number(t) : t);
const toText = (v: JjelValue): string => (typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(v));

function bindLeaves(e: unknown, s: Vals, bindings: Record<string, JjelValue>): unknown {
    if (Array.isArray(e)) return e.map(x => bindLeaves(x, s, bindings));
    if (e === null || typeof e !== 'object') return e;
    const leaf = olLeafOf(e as JjelExpression);
    if (leaf) {
        if (leaf.leaf !== 'state') throw new Error(`unexpected leaf ${leaf.leaf}`);
        const name = smvStateName(leaf.object, leaf.attribute);
        if (s[name] === undefined) throw new Error(`no value for ${name}`);
        bindings[`ol__${name}`] = toJjel(s[name]);
        return { type: 'Identifier', name: `ol__${name}` };
    }
    return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, bindLeaves(v, s, bindings)]));
}

function olEval(e: JjelExpression, s: Vals): JjelValue {
    const bindings: Record<string, JjelValue> = {};
    const bound = bindLeaves(e, s, bindings) as JjelExpression;
    return new JjelEvaluator().evaluate(bound, new EvaluationContext(bindings));
}

function inType(v: JjelValue, t: OlType): boolean {
    if (t.kind === 'boolean') return typeof v === 'boolean';
    if (t.kind === 'range') return typeof v === 'number' && Number.isInteger(v) && v >= t.lo && v <= t.hi;
    if (t.kind === 'enum') return typeof v === 'string' && t.literals.includes(v);
    return false;
}

const opName = (op: OlFlatOperation): string => `${op.object}_${op.operation}`;
const enabled = (op: OlFlatOperation, s: Vals): boolean => s.halted !== 'TRUE' && olEval(op.pre, s) === true;

function fire(op: OlFlatOperation, s: Vals): Vals {
    const out: Vals = {};
    for (const w of op.writes) {
        const v = olEval(w.values[0], s);
        if (!inType(v, w.type)) return { ...s, halted: 'TRUE' };
        out[smvStateName(w.object, w.attribute)] = toText(v);
    }
    return { ...s, ...out };
}

/** σ′ for `sel`; throws when the step is no step of the program (the back end's interleave, R-OL-1). */
function nucleusStep(p: OlFlatProgram, s: Vals, sel: string): Vals {
    if (sel === 'idle') {
        if (s.halted !== 'TRUE' && p.operations.some(op => enabled(op, s))) throw new Error('idle with an enabled instance');
        return s;
    }
    const op = p.operations.find(x => opName(x) === sel);
    if (!op || !enabled(op, s)) throw new Error(`${sel} is not enabled`);
    return fire(op, s);
}

function nucleusSuccessors(p: OlFlatProgram, s: Vals): Vals[] {
    const ops = p.operations.filter(op => enabled(op, s));
    return ops.length === 0 ? [s] : ops.map(op => fire(op, s));
}

function domainOf(t: OlType): string[] {
    if (t.kind === 'boolean') return ['FALSE', 'TRUE'];
    if (t.kind === 'range') return Array.from({ length: t.hi - t.lo + 1 }, (_, i) => String(t.lo + i));
    if (t.kind === 'enum') return [...t.literals];
    throw new Error('no word variable here');
}

/** The initial states: the program's values, every free variable over its domain (D3a). */
function nucleusInitial(c: Case): Vals[] {
    let states: Vals[] = [{ halted: 'FALSE' }];
    for (const v of c.flat.stateVars) {
        const name = smvStateName(v.object, v.attribute);
        // R-OL-20: no initial value is a free variable, and the compiler lists exactly those.
        expect(v.initial === undefined).toBe(c.compiled.free.includes(v.attribute));
        const values = v.initial === undefined ? domainOf(v.type) : [toText(olEval(v.initial, {}))];
        states = states.flatMap(s => values.map(x => ({ ...s, [name]: x })));
    }
    return states;
}

const vars = (c: Case): string[] => [...c.flat.stateVars.map(v => smvStateName(v.object, v.attribute)), 'halted'];
const line = (s: Vals, names: readonly string[]): string => names.map(n => `${n}=${s[n]}`).join(' ');

function search(initial: readonly Vals[], succ: (s: Vals) => Vals[], names: readonly string[]): Map<string, Vals> {
    const seen = new Map<string, Vals>();
    const queue = [...initial];
    while (queue.length > 0) {
        const s = queue.shift()!;
        const k = line(s, names);
        if (seen.has(k)) continue;
        seen.set(k, s);
        queue.push(...succ(s));
    }
    return seen;
}

// ── Tiny by hand, from memo §6 of D1 to D5: no attribute, no rule, no compiler ──

function tinyReference(objects: readonly TextObject[]): { initial: Vals[]; succ: (s: Vals) => Vals[] } {
    const byId = new Map(objects.map(o => [o.id, o]));
    const BLOCKS: Record<string, readonly string[]> = { Program: ['body'], While: ['body'], If: ['then', 'else'] };
    const where = new Map<string, { owner: string; feature: string; index: number }>();
    for (const o of objects) {
        for (const f of BLOCKS[o.cls] ?? []) {
            ((o.slots[f] as string[] | undefined) ?? []).forEach((id, index) => where.set(id, { owner: o.id, feature: f, index }));
        }
    }
    const program = objects.find(o => o.cls === 'Program')!;
    const name = (o: TextObject): string => o.slots.name as string;
    const varName = (varId: string): string => smvStateName(name(program), name(byId.get(varId)!));
    const block = (owner: string, feature: string): string[] => (byId.get(owner)!.slots[feature] as string[] | undefined) ?? [];
    const pos = (id: string | 'done'): string => (id === 'done' ? 'done' : opsemPositionName(id));

    const afterBlock = (owner: string): string => {
        const o = byId.get(owner)!;
        if (o.cls === 'Program') return 'done';
        if (o.cls === 'While') return owner;
        return next(owner);
    };
    const next = (s: string): string => {
        const w = where.get(s)!;
        const b = block(w.owner, w.feature);
        return w.index + 1 < b.length ? b[w.index + 1] : afterBlock(w.owner);
    };
    const entry = (owner: string, feature: string): string => block(owner, feature)[0] ?? afterBlock(owner);

    const value = (e: string, s: Vals): number | boolean => {
        const o = byId.get(e)!;
        const sub = (f: string): number | boolean => value(o.slots[f] as string, s);
        switch (o.cls) {
            case 'IntLit': return o.slots.value as number;
            case 'VarRef': return toJjel(s[varName(o.slots.var as string)]) as number | boolean;
            case 'Add': return (sub('left') as number) + (sub('right') as number);
            case 'Sub': return (sub('left') as number) - (sub('right') as number);
            case 'Mul': return (sub('left') as number) * (sub('right') as number);
            case 'Neg': return -(sub('operand') as number);
            case 'Lt': return (sub('left') as number) < (sub('right') as number);
            case 'Eq': return sub('left') === sub('right');
            case 'And': return (sub('left') as boolean) && (sub('right') as boolean);
            case 'Or': return (sub('left') as boolean) || (sub('right') as boolean);
            case 'Not': return !(sub('operand') as boolean);
            default: throw new Error(`no value for ${o.cls}`);
        }
    };
    const pcName = smvStateName(name(program), 'pc');
    const byPos = new Map(objects.map(o => [opsemPositionName(o.id), o.id]));

    const succ = (s: Vals): Vals[] => {
        if (s.halted === 'TRUE' || s[pcName] === 'done') return [s];
        const id = byPos.get(s[pcName])!;
        const o = byId.get(id)!;
        const go = (to: string): Vals => ({ ...s, [pcName]: pos(to) });
        switch (o.cls) {
            case 'Skip': return [go(next(id))];
            case 'While': return [value(o.slots.cond as string, s) ? go(entry(id, 'body')) : go(next(id))];
            case 'If': return [value(o.slots.cond as string, s) ? go(entry(id, 'then')) : go(entry(id, 'else'))];
            case 'Assign': {
                const target = byId.get(o.slots.target as string)!;
                const type = byId.get(target.slots.type as string)!;
                const v = value(o.slots.value as string, s);
                const ok = type.cls === 'BoolType' ? typeof v === 'boolean'
                    : typeof v === 'number' && v >= (type.slots.lo as number) && v <= (type.slots.hi as number);
                if (!ok) return [{ ...s, halted: 'TRUE' }];
                return [{ ...go(next(id)), [varName(target.id)]: toText(v) }];
            }
            default: throw new Error(`no statement ${o.cls}`);
        }
    };

    let initial: Vals[] = [{ halted: 'FALSE', [pcName]: pos(entry(program.id, 'body')) }];
    for (const v of (program.slots.vars as string[] | undefined) ?? []) {
        const type = byId.get(byId.get(v)!.slots.type as string)!;
        const init = type.slots.init;
        const values = init !== undefined ? [toText(init as number | boolean)]
            : type.cls === 'BoolType' ? ['FALSE', 'TRUE']
            : Array.from({ length: (type.slots.hi as number) - (type.slots.lo as number) + 1 }, (_, i) => String((type.slots.lo as number) + i));
        initial = initial.flatMap(s => values.map(x => ({ ...s, [varName(v)]: x })));
    }
    return { initial, succ };
}

// ── nuXmv ────────────────────────────────────────────────────────────────────

function runNuxmv(smv: string, commands: readonly string[], tag: string): string {
    const bin = process.env.NUXMV ?? join(homedir(), '.local/bin/nuXmv');
    const model = join(tmpdir(), `opsem-oracle-${tag}.smv`);
    const cmd = join(tmpdir(), `opsem-oracle-${tag}.cmd`);
    writeFileSync(model, smv);
    writeFileSync(cmd, ['set on_failure_script_quits 1', `read_model -i ${model}`, ...commands, 'quit', ''].join('\n'));
    const r = spawnSync(bin, ['-source', cmd], { encoding: 'utf8', maxBuffer: 1 << 30 });
    if (r.status !== 0) throw new Error(`nuXmv ${tag}: exit ${r.status}\n${r.stderr}`);
    return r.stdout;
}

function parseTrace(lines: readonly string[], start: number, names: readonly string[]): { next: number; trace: Trace } {
    const states: Vals[] = [];
    const inputs: Vals[] = [];
    let loop: number | null = null;
    let pendingLoop = false;
    let current: Vals | null = null;
    let i = start;
    for (; i < lines.length; i++) {
        const l = lines[i];
        if (/^-- (invariant|specification)\b/.test(l) || /^nuXmv >/.test(l)) break;
        if (/^\s*-- Loop starts here/.test(l)) { pendingLoop = true; continue; }
        if (/^\s*-> State: \d+\.\d+ <-/.test(l)) {
            current = {};
            if (pendingLoop) { loop = states.length; pendingLoop = false; }
            states.push(current);
            continue;
        }
        if (/^\s*-> Input: \d+\.\d+ <-/.test(l)) { current = {}; inputs.push(current); continue; }
        const kv = /^\s+([A-Za-z][A-Za-z0-9_]*) = (.*?)\s*$/.exec(l);
        if (kv && current) current[kv[1]] = kv[2];
    }
    // nuXmv prints only the variables that change: carry the others forward.
    const full: Vals[] = [];
    states.forEach((s, k) => full.push({ ...(k > 0 ? full[k - 1] : {}), ...s }));
    const pick = (o: Vals, ns: readonly string[]): Vals => Object.fromEntries(ns.filter(n => n in o).map(n => [n, o[n]]));
    const fullInputs: Vals[] = [];
    inputs.forEach((s, k) => fullInputs.push({ ...(k > 0 ? fullInputs[k - 1] : {}), ...s }));
    return { next: i, trace: { loop, states: full.map(s => pick(s, names)), inputs: fullInputs.map(s => pick(s, ['sel'])) } };
}

function verdictsOf(out: string, names: readonly string[], properties: readonly string[]): Verdict[] {
    const lines = out.split('\n');
    const verdicts: Verdict[] = [];
    for (let i = 0; i < lines.length; i++) {
        const m = /^-- (invariant|specification) (.*?) is (true|false)\s*$/.exec(lines[i]);
        if (!m) continue;
        const property = properties[verdicts.length];
        if (m[3] === 'true') { verdicts.push({ property, holds: true }); continue; }
        const r = parseTrace(lines, i + 1, names);
        verdicts.push({ property, holds: false, counterexample: r.trace });
        i = r.next - 1;
    }
    if (verdicts.length !== properties.length) throw new Error(`${verdicts.length} verdicts for ${properties.length} properties`);
    return verdicts;
}

function reachableLines(out: string, names: readonly string[]): string[] {
    const states: Vals[] = [];
    let current: Vals | null = null;
    for (const l of out.split('\n')) {
        if (/^\s*-+ State\s+\d+ -+/.test(l)) { current = {}; states.push(current); continue; }
        const kv = /^\s+([A-Za-z][A-Za-z0-9_]*) = (.*?)\s*$/.exec(l);
        if (kv && current) current[kv[1]] = kv[2];
    }
    return states.map(s => line(s, names)).sort();
}

// ── memo §7 ──────────────────────────────────────────────────────────────────

/**
 * memo §7 verbatim is refused by nuXmv: it range-checks `a - b` over every state, not the reachable ones ("cannot
 * assign value -8 to variable a", recorded in the oracle). The oracle runs a copy whose two assignment cases carry the
 * condition of their branch; `s3` is entered only with `a > b` and `s4` only with `a <= b`, so no reachable transition
 * changes.
 */
const MEMO7_VERBATIM = tinyFile('memo7.smv');
const MEMO7 = MEMO7_VERBATIM.replace('case pc = s3 : a - b;', 'case pc = s3 & a > b : a - b;').replace('case pc = s4 : b - a;', 'case pc = s4 & a <= b : b - a;');
const MEMO7_FREE = MEMO7.replace(/^\s*init\(a\).*\n/m, '').replace(/^\s*init\(b\).*\n/m, '');

/** memo §7's names to the compiled `gcd`'s: s1..s4 are the statements in preorder (while, if, then, else). */
function memo7Map(c: Case): (l: string) => string {
    const stmts = [...c.compiled.trace!.positions.keys()].filter(k => k !== 'done');
    const o = c.compiled.trace!.object.name;
    const pcs = new Map<string, string>([...stmts.map((lit, i) => [`s${i + 1}`, lit] as const), ['done', 'done'] as const]);
    return l => l.replace(/^pc=(\S+) a=(\S+) b=(\S+)$/, (_, pc: string, a: string, b: string) => `${o}_pc=${pcs.get(pc)} ${o}_a=${a} ${o}_b=${b}`);
}

const projection = (c: Case, states: Iterable<Vals>): string[] => {
    const o = c.compiled.trace!.object.name;
    return [...new Set([...states].map(s => line(s, [`${o}_pc`, `${o}_a`, `${o}_b`])))].sort();
};

// ── write ────────────────────────────────────────────────────────────────────

function properties(c: Case): string[] {
    return ['!halted', ...(c.ltl ? [c.ltl] : [])];
}

function writeOracle(): Oracle {
    let version = 'unknown';
    const models: Record<string, ModelOracle> = {};
    for (const f of CASES) {
        const c = get(f);
        const out = runNuxmv(c.smv, ['set default_trace_plugin 1', 'go', 'check_invar', ...(c.ltl ? [`check_ltlspec -p "${c.ltl}"`] : [])], f);
        version = /This is nuXmv (\S+)/.exec(out)?.[1] ?? version;
        const all = reachableLines(runNuxmv(c.smv, ['go', 'print_reachable_states -v'], `${f}-reach`), vars(c));
        models[f] = { sha256: sha256(c.smv), reachable: { count: all.length, sha256: sha256(all.join('\n')) }, verdicts: verdictsOf(out, [...vars(c)], properties(c)) };
    }
    const g = get('gcd.tiny');
    for (const [key, text] of [['memo7.smv', MEMO7], ['memo7_free.smv', MEMO7_FREE]] as const) {
        const out = runNuxmv(text, ['set default_trace_plugin 1', 'go', 'check_ltlspec'], key);
        const all = reachableLines(runNuxmv(text, ['go', 'print_reachable_states -v'], `${key}-reach`), ['pc', 'a', 'b']).map(memo7Map(g)).sort();
        models[key] = { sha256: sha256(text), reachable: { count: all.length, sha256: sha256(all.join('\n')) }, verdicts: verdictsOf(out, ['pc', 'a', 'b'], ['F (pc = done & a = b)']) };
    }
    let memo7Verbatim = 'accepted';
    try { runNuxmv(MEMO7_VERBATIM, ['go'], 'memo7-verbatim'); } catch (e) { memo7Verbatim = /cannot assign value .*/.exec((e as Error).message)?.[0] ?? 'refused'; }
    return { nuxmv: version, memo7Verbatim, models };
}

if (WRITE) {
    describe('tiny oracle: write (OPSEM_WRITE_ORACLE=1)', () => {
        it('runs nuXmv and writes opsem-oracle.json', () => {
            writeFileSync(ORACLE, `${JSON.stringify(writeOracle(), null, 1)}\n`);
        }, 600_000);
    });
}

// ── check ────────────────────────────────────────────────────────────────────

describe('tiny oracle', () => {
    const oracle = (): Oracle => {
        if (!existsSync(ORACLE)) throw new Error('fixtures/tiny/opsem-oracle.json is missing: run with OPSEM_WRITE_ORACLE=1');
        return JSON.parse(readFileSync(ORACLE, 'utf8')) as Oracle;
    };
    const reach = (c: Case): Map<string, Vals> => search(nucleusInitial(c), s => nucleusSuccessors(c.flat, s), vars(c));

    it.each(CASES)('%s: the oracle is current (sha256 of the .smv)', f => {
        expect(sha256(get(f).smv)).toBe(oracle().models[f].sha256);
    });

    it.each(CASES)('%s: the nucleus reaches the states nuXmv reaches (count and hash)', f => {
        const all = [...reach(get(f)).keys()].sort();
        expect({ count: all.length, sha256: sha256(all.join('\n')) }).toEqual(oracle().models[f].reachable);
    });

    it.each(CASES)('%s: the nucleus and the Tiny reference have the same initial states and successors', f => {
        const c = get(f);
        const ref = tinyReference(c.objects);
        const names = vars(c);
        const key = (ss: Iterable<Vals>): string[] => [...new Set([...ss].map(s => line(s, names)))].sort();
        expect(key(ref.initial)).toEqual(key(nucleusInitial(c)));
        for (const s of reach(c).values()) expect(key(ref.succ(s))).toEqual(key(nucleusSuccessors(c.flat, s)));
    });

    it('gcd: the reachable (pc, a, b) are memo §7\'s under the name map, with the initial values and without', () => {
        for (const [f, key] of [['gcd.tiny', 'memo7.smv'], ['gcd_free.tiny', 'memo7_free.smv']] as const) {
            const p = projection(get(f), reach(get(f)).values());
            expect({ count: p.length, sha256: sha256(p.join('\n')) }).toEqual(oracle().models[key].reachable);
        }
        expect(oracle().models['memo7.smv'].sha256).toBe(sha256(MEMO7));
        expect(MEMO7).not.toBe(MEMO7_VERBATIM);
        expect(oracle().memo7Verbatim).toMatch(/^cannot assign value -\d+ to variable [ab]$/);
    });

    it('gcd: even is never written and ranges over both values in every reachable (pc, a, b)', () => {
        const c = get('gcd.tiny');
        expect(c.compiled.free).toEqual(['even']);
        const states = [...reach(c).values()];
        const o = c.compiled.trace!.object.name;
        expect(states.length).toBe(2 * projection(c, states).length);
        expect(new Set(states.map(s => s[`${o}_even`]))).toEqual(new Set(['TRUE', 'FALSE']));
    });

    it('verdicts: F (pc = done & a = b) holds with the initial values and fails without; memo §7 agrees; no halt in gcd', () => {
        const m = oracle().models;
        expect(m['gcd.tiny'].verdicts.map(v => v.holds)).toEqual([true, true]);
        expect(m['gcd_free.tiny'].verdicts.map(v => v.holds)).toEqual([true, false]);
        expect(m['memo7.smv'].verdicts.map(v => v.holds)).toEqual([true]);
        expect(m['memo7_free.smv'].verdicts.map(v => v.holds)).toEqual([false]);
    });

    it('overflow: writing past the range bound halts (INVARSPEC !halted fails), and the nucleus halts there too', () => {
        const c = get('overflow.tiny');
        expect(oracle().models['overflow.tiny'].verdicts.map(v => v.holds)).toEqual([false]);
        const halted = [...reach(c).values()].filter(s => s.halted === 'TRUE');
        expect(halted.map(s => line(s, vars(c)))).toEqual([`overflow_pc=${opsemPositionName(c.objects.find(o => o.cls === 'Assign')!.id)} overflow_n=3 halted=TRUE`]);
    });

    it('every counterexample is a run of the nucleus, step by step', () => {
        let replayed = 0;
        for (const f of CASES) {
            const c = get(f);
            const names = vars(c);
            const initial = new Set(nucleusInitial(c).map(s => line(s, names)));
            for (const v of oracle().models[f].verdicts) {
                const t = v.counterexample;
                if (!t) continue;
                expect(initial.has(line(t.states[0], names))).toBe(true);
                for (let k = 0; k + 1 < t.states.length; k++) {
                    expect(line(nucleusStep(c.flat, t.states[k], t.inputs[k].sel), names)).toBe(line(t.states[k + 1], names));
                }
                if (t.loop !== null) expect(line(t.states[t.states.length - 1], names)).toBe(line(t.states[t.loop], names));
                replayed++;
            }
        }
        expect(replayed).toBe(2);
    });
});
