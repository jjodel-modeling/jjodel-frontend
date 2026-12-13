/**
 * P-2026-12-13-0311, second baseline of bench A: a Tiny (dialect 1) interpreter written for speed, bench only.
 *
 * Same language and same answers as `tinyReference` of `tiny.oracle.test.ts`, built differently:
 * - the AST is flattened once: every statement gets an index, and its successors (next, body entry, then/else entry,
 *   the loop head after a `While` body, `done` after the program body) are resolved to indices at build time;
 * - each expression is compiled once to a closure over the state, each statement to a closure that returns the index
 *   of the next statement, so a step is one indirect call and no map lookup, no string, no object allocation;
 * - the state is a `Float64Array`, one slot per variable, booleans as 0/1. Float64 and not Int32 on purpose: the
 *   reference computes in JS numbers (doubles), so `a * b` past 2^31 must not wrap here either. The overflow behaviour
 *   is the reference's: an `Assign` whose value leaves `lo..hi` halts, with `pc` left on that statement, and counts as
 *   a step.
 *
 * One assumption the reference does not make: a well-typed program. The reference checks `typeof v === 'boolean'` on an
 * assignment to a `BoolType` variable; with booleans encoded as numbers this interpreter cannot, so a program that
 * assigns an integer to a boolean variable would diverge. Every bench program is well typed, and `bench.ts` checks the
 * final state and the step count of this interpreter against the reference on every program, or throws.
 */

import type { TextObject } from '@src/codegen/textual/metamodel';
import { smvStateName } from '@src/model/objectLayer/olExprToSmv';
import { opsemPositionName } from '@src/model/opsem/opsemCompile';

type Vals = Record<string, string>;
type Expr = (s: Float64Array) => number;
type Stmt = (s: Float64Array) => number;

const DONE = -1;
const HALT = -2;

export interface TunedRun { readonly steps: number; readonly pc: number; readonly halted: boolean; readonly state: Float64Array }
export interface TinyTuned {
    /** One run from the initial state (a free variable takes the low end of its domain, as in `bench.ts`). */
    readonly run: () => TunedRun;
    /** A run's final state in the reference's `Vals` form, for the agreement check. */
    readonly vals: (r: TunedRun) => Vals;
}

export function tinyTuned(objects: readonly TextObject[]): TinyTuned {
    const byId = new Map(objects.map(o => [o.id, o]));
    const get = (id: string): TextObject => { const o = byId.get(id); if (!o) throw new Error(`tuned: no object ${id}`); return o; };
    const program = objects.find(o => o.cls === 'Program');
    if (!program) throw new Error('tuned: no Program');
    const pName = program.slots.name as string;

    // ── variables: one slot each ─────────────────────────────────────────────
    const varIds = (program.slots.vars as string[] | undefined) ?? [];
    const slotOf = new Map(varIds.map((v, i) => [v, i]));
    const typeOf = (v: string): TextObject => get(get(v).slots.type as string);
    const isBool = varIds.map(v => typeOf(v).cls === 'BoolType');
    const init = new Float64Array(varIds.length);
    varIds.forEach((v, i) => {
        const t = typeOf(v);
        const x = t.slots.init;
        init[i] = x === undefined ? (isBool[i] ? 0 : (t.slots.lo as number)) : typeof x === 'boolean' ? (x ? 1 : 0) : (x as number);
    });

    // ── statements: flattened to indices ─────────────────────────────────────
    const BLOCKS: Record<string, readonly string[]> = { Program: ['body'], While: ['body'], If: ['then', 'else'] };
    const block = (owner: string, feature: string): string[] => (get(owner).slots[feature] as string[] | undefined) ?? [];
    const where = new Map<string, { owner: string; feature: string; index: number }>();
    const stmtIds: string[] = [];
    const indexOf = new Map<string, number>();
    for (const o of objects) {
        for (const f of BLOCKS[o.cls] ?? []) {
            block(o.id, f).forEach((id, index) => {
                where.set(id, { owner: o.id, feature: f, index });
                if (!indexOf.has(id)) { indexOf.set(id, stmtIds.length); stmtIds.push(id); }
            });
        }
    }
    const afterBlock = (owner: string): number => {
        const o = get(owner);
        if (o.cls === 'Program') return DONE;
        if (o.cls === 'While') return indexOf.get(owner)!;
        return next(owner);
    };
    const next = (s: string): number => {
        const w = where.get(s)!;
        const b = block(w.owner, w.feature);
        return w.index + 1 < b.length ? indexOf.get(b[w.index + 1])! : afterBlock(w.owner);
    };
    const entry = (owner: string, feature: string): number => {
        const b = block(owner, feature);
        return b.length > 0 ? indexOf.get(b[0])! : afterBlock(owner);
    };

    // ── expressions: compiled once to closures ───────────────────────────────
    const expr = (e: string): Expr => {
        const o = get(e);
        const sub = (f: string): Expr => expr(o.slots[f] as string);
        switch (o.cls) {
            case 'IntLit': { const k = o.slots.value as number; return () => k; }
            case 'VarRef': { const i = slotOf.get(o.slots.var as string)!; return s => s[i]; }
            case 'Add': { const l = sub('left'), r = sub('right'); return s => l(s) + r(s); }
            case 'Sub': { const l = sub('left'), r = sub('right'); return s => l(s) - r(s); }
            case 'Mul': { const l = sub('left'), r = sub('right'); return s => l(s) * r(s); }
            case 'Neg': { const a = sub('operand'); return s => -a(s); }
            case 'Lt': { const l = sub('left'), r = sub('right'); return s => (l(s) < r(s) ? 1 : 0); }
            case 'Eq': { const l = sub('left'), r = sub('right'); return s => (l(s) === r(s) ? 1 : 0); }
            case 'And': { const l = sub('left'), r = sub('right'); return s => (l(s) !== 0 && r(s) !== 0 ? 1 : 0); }
            case 'Or': { const l = sub('left'), r = sub('right'); return s => (l(s) !== 0 || r(s) !== 0 ? 1 : 0); }
            case 'Not': { const a = sub('operand'); return s => (a(s) === 0 ? 1 : 0); }
            default: throw new Error(`tuned: no value for ${o.cls}`);
        }
    };

    // ── statements: compiled once to closures returning the next index ───────
    const code: Stmt[] = stmtIds.map(id => {
        const o = get(id);
        switch (o.cls) {
            case 'Skip': { const n = next(id); return () => n; }
            case 'While': { const c = expr(o.slots.cond as string), b = entry(id, 'body'), n = next(id); return s => (c(s) !== 0 ? b : n); }
            case 'If': { const c = expr(o.slots.cond as string), t = entry(id, 'then'), f = entry(id, 'else'); return s => (c(s) !== 0 ? t : f); }
            case 'Assign': {
                const slot = slotOf.get(o.slots.target as string)!;
                const v = expr(o.slots.value as string);
                const n = next(id);
                if (isBool[slot]) return s => { s[slot] = v(s); return n; };
                const t = typeOf(o.slots.target as string);
                const lo = t.slots.lo as number, hi = t.slots.hi as number;
                return s => { const x = v(s); if (x < lo || x > hi) return HALT; s[slot] = x; return n; };
            }
            default: throw new Error(`tuned: no statement ${o.cls}`);
        }
    });
    const start = entry(program.id, 'body');

    const run = (): TunedRun => {
        const s = init.slice();
        let pc = start, steps = 0, halted = false;
        while (pc >= 0) {
            const n = code[pc](s);
            steps++;
            if (n === HALT) { halted = true; break; }
            pc = n;
        }
        return { steps, pc, halted, state: s };
    };

    const pcName = smvStateName(pName, 'pc');
    const names = varIds.map(v => smvStateName(pName, get(v).slots.name as string));
    const vals = (r: TunedRun): Vals => {
        const out: Vals = { halted: r.halted ? 'TRUE' : 'FALSE', [pcName]: r.pc === DONE ? 'done' : opsemPositionName(stmtIds[r.pc]) };
        names.forEach((n, i) => { out[n] = isBool[i] ? (r.state[i] !== 0 ? 'TRUE' : 'FALSE') : String(r.state[i]); });
        return out;
    };
    return { run, vals };
}
