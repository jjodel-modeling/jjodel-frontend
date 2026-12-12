/**
 * Acceptance of P-2026-12-06-1940: Tiny in form 2 (`fixtures/tiny2/`), its grammar the primary artifact. The metamodel
 * is derived by «Import from EBNF» with the precedence cascade collapsed (R-TXT-83), gcd2 is parsed by the Text tab
 * parser, `tiny2.opsem` compiles it to OL-Core, and the OL nucleus (an OL-Core interpreter over `olFlatten`, as in
 * `tiny.oracle.test.ts`) explores it; nuXmv checks the same property on the `.smv` where it is installed.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EvaluationContext, JjelEvaluator } from '../../../jjel/evaluator';
import type { JjelValue } from '../../../jjel/evaluator';
import type { JjelExpression } from '../../../jjel/types/ast';
import { inverseEbnf, namedIds } from '../../../codegen/textual/ebnfInverse';
import { resolveAnnotations, withStyleOptions } from '../../../codegen/textual/annotations';
import { deriveBaseGrammar } from '../../../codegen/textual/baseGrammar';
import { deriveConcreteGrammar } from '../../../codegen/textual/concreteGrammar';
import { styleOf } from '../../../codegen/textual/style';
import { parseText } from '../../../codegen/textual/parser';
import { smvStateName } from '../../objectLayer/olExprToSmv';
import { olFlatten, olLeafOf } from '../../objectLayer/olFlatten';
import type { OlFlatOperation, OlFlatProgram } from '../../objectLayer/olFlatten';
import type { OlType } from '../../objectLayer/olTypes';
import { compileOpsem } from '../opsemCompile';
import { opsemToSmv } from '../opsemSmv';

const DIR = join(__dirname, 'fixtures', 'tiny2');
const file = (name: string): string => readFileSync(join(DIR, name), 'utf8');

type Vals = Record<string, string>;

const inv = inverseEbnf(file('tiny2.ebnf'));
const resolved = resolveAnnotations(inv.record, namedIds(inv.metamodel), inv.metamodel);
const grammar = deriveConcreteGrammar(deriveBaseGrammar(inv.metamodel), withStyleOptions(styleOf(resolved.style.base), resolved), resolved);

function compileCase(name: string, semantics = 'tiny2.opsem') {
    const r = parseText(file(name), grammar);
    if (r.errors.length) throw new Error(`${name}: ${JSON.stringify(r.errors)}`);
    const compiled = compileOpsem(file(semantics), inv.metamodel, r.objects);
    if (!compiled.ok || !compiled.program) throw new Error(`${name}: ${JSON.stringify(compiled.diagnostics)}`);
    const smv = opsemToSmv(compiled);
    if (!smv.ok) throw new Error(`${name}: ${JSON.stringify(smv.defects)}`);
    const f = olFlatten(compiled.program);
    if (!f.ok) throw new Error(`${name}: ${JSON.stringify(f.defects)}`);
    return { objects: r.objects, compiled, smv: smv.smv, flat: f.program, o: compiled.trace!.object.name };
}

// ── the OL nucleus, as in tiny.oracle.test.ts ──────────────────────────────────

const toJjel = (t: string): JjelValue => (t === 'TRUE' ? true : t === 'FALSE' ? false : /^-?\d+$/.test(t) ? Number(t) : t);
const toText = (v: JjelValue): string => (typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : String(v));

function bindLeaves(e: unknown, s: Vals, bindings: Record<string, JjelValue>): unknown {
    if (Array.isArray(e)) return e.map(x => bindLeaves(x, s, bindings));
    if (e === null || typeof e !== 'object') return e;
    const leaf = olLeafOf(e as JjelExpression);
    if (leaf) {
        if (leaf.leaf !== 'state') throw new Error(`unexpected leaf ${leaf.leaf}`);
        const name = smvStateName(leaf.object, leaf.attribute);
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

const inType = (v: JjelValue, t: OlType): boolean =>
    t.kind === 'boolean' ? typeof v === 'boolean'
        : t.kind === 'range' ? typeof v === 'number' && Number.isInteger(v) && v >= t.lo && v <= t.hi
            : t.kind === 'enum' ? typeof v === 'string' && t.literals.includes(v) : false;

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

const successors = (p: OlFlatProgram, s: Vals): Vals[] => {
    const ops = p.operations.filter(op => enabled(op, s));
    return ops.length === 0 ? [s] : ops.map(op => fire(op, s));
};

function domainOf(t: OlType): string[] {
    if (t.kind === 'boolean') return ['FALSE', 'TRUE'];
    if (t.kind === 'range') return Array.from({ length: t.hi - t.lo + 1 }, (_, i) => String(t.lo + i));
    if (t.kind === 'enum') return [...t.literals];
    throw new Error('no word variable here');
}

function initial(p: OlFlatProgram): Vals[] {
    let states: Vals[] = [{ halted: 'FALSE' }];
    for (const v of p.stateVars) {
        const name = smvStateName(v.object, v.attribute);
        const values = v.initial === undefined ? domainOf(v.type) : [toText(olEval(v.initial, {}))];
        states = states.flatMap(s => values.map(x => ({ ...s, [name]: x })));
    }
    return states;
}

const names = (p: OlFlatProgram): string[] => [...p.stateVars.map(v => smvStateName(v.object, v.attribute)), 'halted'];
const line = (s: Vals, ns: readonly string[]): string => ns.map(n => `${n}=${s[n]}`).join(' ');

function reach(p: OlFlatProgram): Map<string, Vals> {
    const ns = names(p);
    const seen = new Map<string, Vals>();
    const queue = initial(p);
    while (queue.length) {
        const s = queue.shift()!;
        const k = line(s, ns);
        if (seen.has(k)) continue;
        seen.set(k, s);
        queue.push(...successors(p, s));
    }
    return seen;
}

/** `F (pc = done & a = b)` on the nucleus: no path from an initial state avoids the goal forever (finite graph). */
function eventually(p: OlFlatProgram, goal: (s: Vals) => boolean): boolean {
    const ns = names(p);
    const all = reach(p);
    // The states from which every path reaches the goal: a least fixpoint over the reachable graph.
    const good = new Set([...all].filter(([, s]) => goal(s)).map(([k]) => k));
    for (let changed = true; changed;) {
        changed = false;
        for (const [k, s] of all) {
            if (good.has(k)) continue;
            if (successors(p, s).every(t => good.has(line(t, ns)))) { good.add(k); changed = true; }
        }
    }
    return initial(p).every(s => good.has(line(s, ns)));
}

function nuxmv(smv: string, ltl: string, tag: string): boolean | undefined {
    const bin = process.env.NUXMV ?? join(homedir(), '.local/bin/nuXmv');
    if (!existsSync(bin)) return undefined;
    const model = join(tmpdir(), `tiny2-${tag}.smv`);
    const cmd = join(tmpdir(), `tiny2-${tag}.cmd`);
    writeFileSync(model, smv);
    writeFileSync(cmd, ['set on_failure_script_quits 1', `read_model -i ${model}`, 'go', `check_ltlspec -p "${ltl}"`, 'quit', ''].join('\n'));
    const r = spawnSync(bin, ['-source', cmd], { encoding: 'utf8', maxBuffer: 1 << 28 });
    if (r.status !== 0) throw new Error(`nuXmv ${tag}: exit ${r.status}\n${r.stderr}`);
    const m = / is (true|false)\s*$/m.exec(r.stdout);
    if (!m) throw new Error(`nuXmv ${tag}: no verdict`);
    return m[1] === 'true';
}

describe('tiny2 oracle (form 2, P-2026-12-06-1940)', () => {
    it('tiny2.ebnf imports with no issue, the cascade collapsed to Expr, BinaryExpr, UnaryExpr', () => {
        expect(inv.issues).toEqual([]);
        const classes = inv.metamodel.classes.map(c => c.name);
        expect(classes).toEqual(expect.arrayContaining(['Expr', 'BinaryExpr', 'UnaryExpr', 'Block']));
        for (const level of ['Disj', 'Conj', 'Rel', 'Sum', 'Term', 'Factor', 'Atom']) expect(classes).not.toContain(level);
        expect(inv.record.primary).toBeUndefined();
    });

    const goal = (o: string) => (s: Vals): boolean => s[`${o}_pc`] === 'done' && s[`${o}_a`] === s[`${o}_b`];

    // P-2026-12-12-0200: the same acceptance on Tiny written in fragments, desugared before the check.
    for (const semantics of ['tiny2.opsem', 'tiny2.frag.opsem']) describe(semantics, () => {
        const gcd2 = compileCase('gcd2.tiny', semantics);
        const free = compileCase('gcd2_free.tiny', semantics);

        it('gcd2 terminates with a = b = 4 (one run, deterministic); state counts recorded', () => {
            const o = gcd2.o;
            const all = [...reach(gcd2.flat).values()];
            const done = all.filter(s => s[`${o}_pc`] === 'done');
            expect(new Set(done.map(s => `${s[`${o}_a`]},${s[`${o}_b`]}`))).toEqual(new Set(['4,4']));
            expect(all.some(s => s.halted === 'TRUE')).toBe(false);
            // even is free: two initial states, each run 10 states long (Block steps included).
            expect(gcd2.compiled.free).toEqual(['even']);
            expect(all.length).toBe(GCD2_STATES);
            expect(reach(free.flat).size).toBe(GCD2_FREE_STATES);
    });

    it('F (pc = done & a = b) holds with the initial values and fails without (nucleus)', () => {
        expect(eventually(gcd2.flat, goal(gcd2.o))).toBe(true);
        expect(eventually(free.flat, goal(free.o))).toBe(false);
    });

    it('nuXmv agrees on F (pc = done & a = b), where installed', () => {
        const v1 = nuxmv(gcd2.smv, `F (${gcd2.o}_pc = done & ${gcd2.o}_a = ${gcd2.o}_b)`, `gcd2-${semantics}`);
        const v2 = nuxmv(free.smv, `F (${free.o}_pc = done & ${free.o}_a = ${free.o}_b)`, `gcd2_free-${semantics}`);
        if (v1 === undefined || v2 === undefined) return;
        expect([v1, v2]).toEqual([true, false]);
    }, 120_000);
    });
});

const GCD2_STATES = 20;
const GCD2_FREE_STATES = 1984;
