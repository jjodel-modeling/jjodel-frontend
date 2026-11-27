/**
 * The nuXmv oracle replayed without nuXmv (slice 4, P-2026-11-27-1750; discovery D7, both directions).
 *
 * `fixtures/smv-oracle.json` is written by `npm run oracle:smv`: this file under `OL_WRITE_ORACLE=1` writes the
 * scenario replays (the only inputs the script cannot compute), then `scripts/oracle/smv-nuxmv.mjs` runs nuXmv on
 * every golden. Here: the fixture is current (sha256 of each golden, and the back end regenerates it); its verdicts
 * are the ones the slice reports recorded; every counterexample is a run of the simulator core (lecture examples) or
 * of OL-Core (pilots, a small interpreter over `olFlatten`); the reachable sets equal a search of the simulator core.
 */

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EvaluationContext, JjelEvaluator } from '../../../jjel/evaluator';
import type { JjelValue } from '../../../jjel/evaluator';
import type { JjelExpression } from '../../../jjel/types/ast';
import { simulate } from '../../../codegen/oracle/oracle';
import type { Observation } from '../../../codegen/oracle/observe';
import { compileModelRun } from '../../../codegen/target/js/access';
import type { ModelRun } from '../../../codegen/target/js/access';
import { loadExample, recordOf } from '../../../codegen/oracle/__tests__/exampleFixture';
import type { ScenarioStep } from '../../simulation/scenarioCodec';
import { compiledNetToSmv } from '../fromCompiledNet';
import { smvInputName, smvParamName, smvStateName } from '../olExprToSmv';
import { olFlatten, olLeafOf } from '../olFlatten';
import type { OlFlatOperation, OlFlatProgram } from '../olFlatten';
import { olToSmv } from '../olToSmv';
import type { OlSmvName } from '../olToSmv';
import type { OlType } from '../olTypes';
import type { SmvNameTable } from '../smvNames';
import { PILOTS } from './fixtures/pilots';

// ── the fixture ──────────────────────────────────────────────────────────────

type Vals = Record<string, string>;
interface Trace { readonly loop: number | null; readonly states: readonly Vals[]; readonly inputs: readonly Vals[] }
interface Property { readonly kind: string; readonly source: string; readonly nuxmv: string; readonly holds: boolean; readonly counterexample?: Trace }
interface GoldenOracle {
    readonly sha256: string;
    readonly fsm: { readonly total: boolean; readonly deadlock: boolean };
    readonly properties: readonly Property[];
    readonly reachable?: { readonly count: number; readonly states: readonly string[] };
    readonly replay?: { readonly scenario: boolean; readonly control: boolean };
}
interface Oracle {
    readonly nuxmv: string;
    readonly scenarios: Record<string, { readonly spec: string; readonly control: string }>;
    readonly goldens: Record<string, GoldenOracle>;
}

const ORACLE_URL = new URL('./fixtures/smv-oracle.json', import.meta.url);
const WRITE = Boolean(process.env.OL_WRITE_ORACLE);

/** The verdicts the slice reports recorded by hand: slice 1 §7.1, slice 2 §8.2, in file order. */
const EXPECTED: Record<string, readonly boolean[]> = {
    counter_word: [true, true, true, true],
    petri: [true, true, true, false],
    'petri-producer-consumer': [true],
    shift_interleave: [true, false],
    shift_sync: [true, true],
    turnstile: [false],
};
/** Slice 2 §8.2: reachable states of the lecture examples. */
const REACHABLE: Record<string, number> = { 'petri-producer-consumer': 12, turnstile: 10 };

type ExampleName = 'turnstile' | 'petri-producer-consumer';
const EXAMPLES: readonly ExampleName[] = ['petri-producer-consumer', 'turnstile'];

/** VAR and IVAR names of a golden, in declaration order (the script's reading). */
function declarations(text: string): { vars: string[]; ivars: string[] } {
    const vars: string[] = [];
    const ivars: string[] = [];
    let section: string | null = null;
    for (const line of text.split('\n')) {
        const head = /^(IVAR|VAR|DEFINE|INIT|TRANS|ASSIGN|MODULE|INVARSPEC|LTLSPEC|CTLSPEC)\b/.exec(line);
        if (head) { section = head[1]; continue; }
        const decl = /^\s+([A-Za-z][A-Za-z0-9_]*)\s*:/.exec(line);
        if (decl && section === 'VAR') vars.push(decl[1]);
        if (decl && section === 'IVAR') ivars.push(decl[1]);
    }
    return { vars, ivars };
}

// ── values: nuXmv text and JjEL ──────────────────────────────────────────────

function toJjel(text: string): JjelValue {
    if (text === 'TRUE') return true;
    if (text === 'FALSE') return false;
    if (/^-?\d+$/.test(text)) return Number(text);
    const w = /^0([us])d(\d+)_(\d+)$/.exec(text);
    if (w) return { __type: 'BitVector', width: Number(w[2]), signed: w[1] === 's', bits: BigInt(w[3]) } as JjelValue;
    return text;
}

function toText(v: unknown, literal: (s: string) => string = s => s): string {
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number') return String(v);
    if (typeof v === 'string') return literal(v);
    const bv = v as { __type?: string; width: number; signed: boolean; bits: bigint } | null;
    if (bv && bv.__type === 'BitVector') return `0${bv.signed ? 's' : 'u'}d${bv.width}_${bv.bits.toString()}`;
    throw new Error(`no nuXmv text for ${String(v)}`);
}

// ── the lecture examples: names and the simulator ────────────────────────────

interface Example {
    readonly run: ModelRun;
    readonly smv: string;
    readonly names: ReadonlyMap<string, OlSmvName>;
    readonly table: SmvNameTable;
    readonly vars: readonly string[];
    readonly hasEv: boolean;
}

function exampleOf(name: ExampleName): Example {
    const ex = loadExample(name);
    const r = compileModelRun(ex.lookup, 'M', recordOf(ex.lookup, 'M'));
    if (r.kind !== 'ok') throw new Error(r.reason);
    const out = compiledNetToSmv(r.run);
    if (!out.ok) throw new Error(out.defects.map(d => d.message).join('\n'));
    const d = declarations(out.smv);
    return { run: r.run, smv: out.smv, names: out.names, table: out.table, vars: d.vars, hasEv: d.ivars.includes('ev') };
}

/** The element id an object name of the `.smv` stands for. */
function elementOf(ex: Example, object: string): string {
    const id = ex.table.elementOf.get(object);
    if (id === undefined) throw new Error(`no element for ${object}`);
    return id;
}

/** σ of the simulator as the `.smv` state, every VAR. */
function smvStateOf(ex: Example, o: Observation, halted: boolean): Vals {
    const out: Vals = {};
    for (const v of ex.vars) {
        if (v === 'halted') { out[v] = halted ? 'TRUE' : 'FALSE'; continue; }
        const n = ex.names.get(v);
        if (n?.kind !== 'state') throw new Error(`${v} is not a state variable`);
        const id = elementOf(ex, n.object);
        const value = n.attribute === 'tokens' ? (o.marking[id] ?? 0) : o.attrs[id]?.[n.attribute];
        if (value === undefined) throw new Error(`no value for ${v}`);
        out[v] = toText(value, s => ex.table.literal.get(s) ?? s);
    }
    return out;
}

function instanceOf(ex: Example, transition: string | null): string {
    if (transition === null) return 'idle';
    for (const [smv, n] of ex.names) if (n.kind === 'instance' && elementOf(ex, n.object) === transition) return smv;
    throw new Error(`no instance for ${transition}`);
}

function selectorOf(ex: Example, sel: string | undefined): string | null {
    if (sel === undefined || sel === 'idle') return null;
    const n = ex.names.get(sel);
    if (n?.kind !== 'instance') throw new Error(`${sel} is not an instance`);
    return elementOf(ex, n.object);
}

/** The simulator's event a constant of `ev` stands for, and back. */
function eventOf(ex: Example, ev: string | undefined): string | null {
    if (ev === undefined || ev === 'eps') return null;
    const n = ex.names.get(ev);
    if (n?.kind !== 'event') throw new Error(`${ev} is not an event`);
    return ex.table.literalOf.get(n.name) ?? n.name;
}

function evOf(ex: Example, event: string | null): string {
    if (event === null) return 'eps';
    const lit = ex.table.literal.get(event) ?? event;
    for (const [smv, n] of ex.names) if (n.kind === 'event' && n.name === lit) return smv;
    throw new Error(`no constant for event ${event}`);
}

/** The scenario's states as the `.smv` states, with the inputs of every step. */
function scenarioTrace(ex: Example, steps: readonly ScenarioStep[]): { states: Vals[]; inputs: Vals[] } {
    const sim = simulate(ex.run, { name: 'oracle', steps });
    if (sim.failure) throw new Error(sim.failure.message);
    let halted = false;
    const states = [smvStateOf(ex, sim.trace[0].observed!, false)];
    const inputs: Vals[] = [];
    steps.forEach((s, i) => {
        halted = halted || s.kind === 'halted';
        states.push(smvStateOf(ex, sim.trace[i + 1].observed!, halted));
        inputs.push(ex.hasEv ? { sel: instanceOf(ex, s.selector), ev: evOf(ex, s.event) } : { sel: instanceOf(ex, s.selector) });
    });
    return { states, inputs };
}

const conj = (o: Vals): string => Object.entries(o).map(([k, v]) => `${k} = ${v}`).join(' & ');

/** `!(σ0 & in0 & X(σ1 & in1 & X(… σn)))`: false iff the sequence is a run of the model. */
function replaySpec(states: readonly Vals[], inputs: readonly Vals[]): string {
    let body = `(${conj(states[states.length - 1])})`;
    for (let i = states.length - 2; i >= 0; i--) body = `(${conj(states[i])} & ${conj(inputs[i])} & X ${body})`;
    return `LTLSPEC !${body};`;
}

function scenarioSpecs(name: ExampleName): { spec: string; control: string } {
    const ex = exampleOf(name);
    const { states, inputs } = scenarioTrace(ex, loadExample(name).scenario.steps);
    const last = { ...states[states.length - 1] };
    const place = ex.vars.find(v => v.endsWith('_tokens'))!;
    last[place] = last[place] === '0' ? '1' : String(Number(last[place]) - 1);
    return { spec: replaySpec(states, inputs), control: replaySpec([...states.slice(0, -1), last], inputs) };
}

/** A counterexample as a scenario: the steps up to the first halted state; later steps stutter. */
function stepsOf(ex: Example, t: Trace): ScenarioStep[] {
    const steps: ScenarioStep[] = [];
    for (let i = 0; i < t.inputs.length; i++) {
        if (t.states[i].halted === 'TRUE') break;
        const selector = selectorOf(ex, t.inputs[i].sel);
        const event = eventOf(ex, t.inputs[i].ev);
        const kind: ScenarioStep['kind'] = selector === null
            ? (event === null ? 'quiescence' : 'discard')
            : t.states[i + 1].halted === 'TRUE' ? 'halted' : 'fired';
        steps.push({ event, selector, kind });
    }
    return steps;
}

/** Breadth-first search of the simulator core: every (event, transition), halted states included. */
function reachableStates(ex: Example): string[] {
    const events = [null, ...[...ex.names].filter(([, n]) => n.kind === 'event').map(([smv]) => eventOf(ex, smv))];
    const transitions = ex.run.net.transitions.map(t => t.id);
    const key = (v: Vals): string => ex.vars.map(n => `${n}=${v[n]}`).join(' ');
    const seen = new Set<string>();
    const queue: ScenarioStep[][] = [];
    const visit = (path: ScenarioStep[], state: Vals): void => {
        const k = key(state);
        if (seen.has(k)) return;
        seen.add(k);
        if (state.halted !== 'TRUE') queue.push(path);
    };
    visit([], scenarioTrace(ex, []).states[0]);
    while (queue.length > 0) {
        const path = queue.shift()!;
        for (const event of events) {
            for (const selector of transitions) {
                for (const kind of ['fired', 'halted'] as const) {
                    const steps = [...path, { event, selector, kind }];
                    if (simulate(ex.run, { name: 'bfs', steps }).failure) continue;
                    visit(steps, scenarioTrace(ex, steps).states[steps.length]);
                }
            }
        }
    }
    return [...seen].sort();
}

// ── the pilots: an OL-Core interpreter over the flat program ─────────────────

/** `e` with every residual leaf an identifier bound in `bindings`. */
function bindLeaves(e: unknown, s: Vals, inputs: Vals, bindings: Record<string, JjelValue>): unknown {
    if (Array.isArray(e)) return e.map(x => bindLeaves(x, s, inputs, bindings));
    if (e === null || typeof e !== 'object') return e;
    const leaf = olLeafOf(e as JjelExpression);
    if (leaf) {
        let name: string;
        let text: string | undefined;
        if (leaf.leaf === 'state') { name = smvStateName(leaf.object, leaf.attribute); text = s[name]; }
        else if (leaf.leaf === 'input') { name = smvInputName(leaf.name); text = inputs[name]; }
        else if (leaf.leaf === 'param') { name = smvParamName(leaf.object, leaf.operation, leaf.name); text = inputs[name]; }
        else throw new Error('an object leaf is never printed');
        if (text === undefined) throw new Error(`no value for ${name}`);
        bindings[`ol__${name}`] = toJjel(text);
        return { type: 'Identifier', name: `ol__${name}` };
    }
    return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, bindLeaves(v, s, inputs, bindings)]));
}

function olEval(e: JjelExpression, s: Vals, inputs: Vals): JjelValue {
    const bindings: Record<string, JjelValue> = {};
    const bound = bindLeaves(e, s, inputs, bindings) as JjelExpression;
    return new JjelEvaluator().evaluate(bound, new EvaluationContext(bindings));
}

function inType(v: JjelValue, t: OlType): boolean {
    switch (t.kind) {
        case 'boolean': return typeof v === 'boolean';
        case 'range': return typeof v === 'number' && v >= t.lo && v <= t.hi;
        case 'enum': return typeof v === 'string' && t.literals.includes(v);
        case 'word': return toText(v).startsWith(`0${t.signed ? 's' : 'u'}d${t.width}_`);
    }
}

const enabled = (op: OlFlatOperation, s: Vals, inputs: Vals): boolean => s.halted !== 'TRUE' && olEval(op.pre, s, inputs) === true;

/** The writes of `op` on σ: the values, or `null` when the step halts (a value out of its domain). */
function writesOf(op: OlFlatOperation, s: Vals, inputs: Vals): Vals | null {
    const out: Vals = {};
    for (const w of op.writes) {
        if (w.guard && olEval(w.guard, s, inputs) !== true) continue;
        const name = smvStateName(w.object, w.attribute);
        const terms = w.values.map(v => olEval(v, s, inputs));
        const value = w.op === ':=' ? terms[0] : terms.reduce<number>((a, b) => a + (b as number), Number(s[name]));
        if (!inType(value, w.type)) return null;
        out[name] = toText(value);
    }
    return out;
}

/** σ′ of one OL-Core step; throws when the step is not one. Interleave fires `sel`, sync every enabled instance. */
function olStep(p: OlFlatProgram, s: Vals, inputs: Vals): Vals {
    const ops = p.operations;
    const name = (op: OlFlatOperation): string => `${op.object}_${op.operation}`;
    let writes: Vals = {};
    if (p.stepMode === 'interleave') {
        const sel = inputs.sel;
        if (sel === 'idle') {
            if (s.halted !== 'TRUE' && ops.some(op => enabled(op, s, inputs))) throw new Error('idle with an enabled instance');
            return s;
        }
        const op = ops.find(x => name(x) === sel);
        if (!op || !enabled(op, s, inputs)) throw new Error(`${sel} is not enabled`);
        const w = writesOf(op, s, inputs);
        if (w === null) return { ...s, halted: 'TRUE' };
        writes = w;
    } else {
        if (s.halted === 'TRUE') return s;
        for (const op of ops.filter(x => enabled(x, s, inputs))) {
            const w = writesOf(op, s, inputs);
            if (w === null) return { ...s, halted: 'TRUE' };
            writes = { ...writes, ...w };
        }
    }
    return { ...s, ...writes };
}

// ── the tests ────────────────────────────────────────────────────────────────

const backEnd: Record<string, () => string> = {
    ...Object.fromEntries(PILOTS.map(([file, program]) => [file, (): string => {
        const r = olToSmv(program);
        if (!r.ok) throw new Error(r.defects.map(d => d.message).join('\n'));
        return r.smv;
    }])),
    ...Object.fromEntries(EXAMPLES.map(name => [name, (): string => exampleOf(name).smv])),
};

if (WRITE) {
    describe('smvOracle: write the scenario replays (OL_WRITE_ORACLE=1)', () => {
        it('writes the scenarios into smv-oracle.json', () => {
            const previous = existsSync(ORACLE_URL) ? JSON.parse(readFileSync(ORACLE_URL, 'utf8')) : {};
            const scenarios = Object.fromEntries(EXAMPLES.map(name => [name, scenarioSpecs(name)]));
            writeFileSync(ORACLE_URL, `${JSON.stringify({ ...previous, scenarios }, null, 2)}\n`);
        });
    });
} else {
    const oracle = JSON.parse(readFileSync(ORACLE_URL, 'utf8')) as Oracle;

    describe('smvOracle: the fixture is current', () => {
        it('covers every golden, and nothing else', () => {
            expect(Object.keys(oracle.goldens).sort()).toEqual(Object.keys(EXPECTED).sort());
        });
        for (const name of Object.keys(EXPECTED)) {
            it(`${name}: the back end regenerates the golden nuXmv checked`, () => {
                const text = backEnd[name]();
                expect(createHash('sha256').update(text).digest('hex'), 'regenerate with npm run oracle:smv').toBe(oracle.goldens[name].sha256);
            });
        }
        for (const name of EXAMPLES) {
            it(`${name}: the stored scenario replay is the one the simulator gives`, () => {
                expect(scenarioSpecs(name)).toEqual(oracle.scenarios[name]);
            });
        }
    });

    describe('smvOracle: the verdicts are the slice reports\'', () => {
        for (const [name, verdicts] of Object.entries(EXPECTED)) {
            it(name, () => {
                const g = oracle.goldens[name];
                expect(g.fsm).toEqual({ total: true, deadlock: false });
                expect(g.properties.map(p => p.holds)).toEqual(verdicts);
                for (const p of g.properties) expect(p.counterexample !== undefined).toBe(!p.holds);
            });
        }
        for (const name of EXAMPLES) {
            it(`${name}: ${REACHABLE[name]} reachable states, the scenario is a trace, the control is not`, () => {
                const g = oracle.goldens[name];
                expect(g.reachable?.count).toBe(REACHABLE[name]);
                expect(g.replay).toEqual({ scenario: false, control: true });
            });
        }
    });

    describe('smvOracle: counterexamples of the lecture examples run in the simulator core', () => {
        for (const name of EXAMPLES) {
            for (const p of oracle.goldens[name]?.properties.filter(x => x.counterexample) ?? []) {
                it(`${name}: ${p.kind} ${p.source}`, () => {
                    const ex = exampleOf(name);
                    const t = p.counterexample!;
                    const steps = stepsOf(ex, t);
                    const { states } = scenarioTrace(ex, steps);
                    expect(states).toEqual(t.states.slice(0, steps.length + 1));
                    // After a halt the trace only stutters: σ and the flag stay.
                    for (const s of t.states.slice(steps.length + 1)) expect(s).toEqual(states[states.length - 1]);
                });
            }
        }
        for (const name of EXAMPLES) {
            it(`${name}: the reachable states are the simulator's`, () => {
                expect(reachableStates(exampleOf(name))).toEqual(oracle.goldens[name].reachable?.states);
            });
        }
    });

    describe('smvOracle: counterexamples of the pilots are OL-Core runs', () => {
        for (const [file, program] of PILOTS) {
            for (const p of oracle.goldens[file]?.properties.filter(x => x.counterexample) ?? []) {
                it(`${file}: ${p.kind} ${p.source}`, () => {
                    const flat = olFlatten(program);
                    if (!flat.ok) throw new Error(flat.defects.map(d => d.message).join('\n'));
                    expect(flat.program.events).toEqual([]);
                    const t = p.counterexample!;
                    expect(t.inputs.length).toBe(t.states.length - 1);
                    for (let i = 0; i < t.inputs.length; i++) expect(olStep(flat.program, t.states[i], t.inputs[i]), `step ${i + 1}`).toEqual(t.states[i + 1]);
                    if (t.loop !== null) expect(t.states[t.states.length - 1]).toEqual(t.states[t.loop]);
                });
            }
        }
    });
}
