/**
 * dcn-oracle-mutants (P-2026-12-01-1040, slice f2 of dcn_to_esm): the mutation bench of the trace oracle
 * (src/model/dcn/dcnOracle.ts, R-DCN-67) on the ranged drone, node only, no browser.
 *
 * The drone is planned once (the plan cache of dcn-oracle-probe.ts, same signature key), `dcn_to_esm.jjtl` runs once,
 * the generated model is materialized once into GeneratedESM. Each mutant is one systematic change to that
 * materialized lookup (never to the DCN source): a shallow copy of the lookup whose touched entries are replaced, never
 * edited in place. The DCN run is started once; per mutant only the ESM run is started, and the oracle runs the walks
 * of f1 (seeds 1000..1199, at most 500 steps).
 *
 * A mutant is killed by divergence when the walks report one, killed by refusal when the oracle does not certify with
 * no divergence (a bridge defect), or when the ESM run of the mutant does not start (recorded apart, `refusal: start`).
 * Every other mutant survives. A survivor counts as equivalent only with an argument: the mechanical check below
 * (equivalenceOf, against the unmutated ESM over its reachable configurations), or one written per mutant in
 * EQUIVALENT; a survivor the check finds a witness for is reported as surviving, with the witness.
 *
 * Operators, each at every site where it applies:
 *   effect   an integer constant `+ k` in an effect becomes `+ (k+1)`; a string literal assigned becomes every other
 *            literal of the variable's enumeration (its Variable `domain`);
 *   guard    a comparison operator flipped (< <=, > >=, == !=, each way), one conjunct of a top-level `and` dropped;
 *   target   a transition's nextState retargeted to every other state of its machine;
 *   halting  a Halting state removed, its incoming transitions retargeted to their source state;
 *   event    a transition's event rewired to every other event of the alphabet (an ε transition: to every event);
 *   classes  the `classes` of two states of one machine swapped, every unordered pair.
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/dcn-oracle-mutants.ts
 * Env:  MUTANTS   one operator (`effect`, `guard`, `target`, `halting`, `event`, `classes`), `sites` (list the
 *                 mutants, run none), `bfs` (the reduced BFS on the one mutant named by ID), or `summary` (fold the
 *                 per-operator JSONs and the BFS JSON into the summary JSON and the kill matrix)
 *       ID        with `bfs`: the mutant id; BFS_SECONDS its time cap (default 400)
 *       SLICE     `a:b`, the mutants a..b-1 of the operator only (a run split across invocations; the JSON is per slice)
 * Out:  .agent-logs/dcn-oracle-mutants-<operator>[-a-b].json, .agent-logs/dcn-oracle-mutants-summary.json
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { collectModelObjectIds, runSignature, startRun } from '../../src/components/editor-v2/sim/simBridge.ts';
import { dcnRunOf } from '../../src/components/editor-v2/sim/simDcnRuns.ts';
import { dcnCoherenceFromRoles } from '../../src/model/simulation/dcn/dcnRoles.ts';
import { planDcnToEsm } from '../../src/model/dcn/dcnToEsm.ts';
import type { DcnToEsmInput, EsmPlan } from '../../src/model/dcn/dcnToEsm.ts';
import { createOracle, generatedViewOf } from '../../src/model/dcn/dcnOracle.ts';
import type { DcnOracleSide, OracleDivergence, OracleRun } from '../../src/model/dcn/dcnOracle.ts';
import { candidates as netCandidates, step as netStep } from '../../src/model/simulation/netStep.ts';
import type { SimState, StepOutcome } from '../../src/model/simulation/netTypes.ts';
import { ORACLE_CONTEXT, generatedOf, materialize, recordOf, runDcnToEsm } from './dcn-to-esm-probe.ts';
import type { EsmScene } from './generated-esm-fixture.ts';
import { loadRangedDrone } from './dcn-drone-ranged-fixture.ts';
import type { DroneScene } from './dcn-drone-ranged-fixture.ts';

const LOGS = new URL('../../../.agent-logs/', import.meta.url);
const SEEDS = Array.from({ length: 200 }, (_, i) => 1000 + i);
const MAX_STEPS = 500;
const OPERATORS = ['effect', 'guard', 'target', 'halting', 'event', 'classes'] as const;
type Operator = typeof OPERATORS[number];

/**
 * The arguments of equivalence, one per surviving mutant id, written after the run that showed it surviving.
 * A survivor with no entry here is reported as surviving.
 */
const EQUIVALENT: Readonly<Record<string, string>> = {};

/**
 * The operators the bench samples instead of covering, each with its reason (P-2026-12-01-1450). The summary accepts
 * their runs as a sample: distinct ids, no more than the sites, a slice cut before its end allowed.
 */
const PARTIAL: Readonly<Partial<Record<Operator, string>>> = {
    event: 'blind spot of the oracle, cause known: it pairs steps by dcnEntry only and never compares the DCN input with '
        + 'the ESM event, so a rewired event cannot diverge; the fix is an event bridge in dcnOracle.ts, a separate lane; '
        + 'the remaining event mutants are not run here',
};

let failures = 0;
const check = (label: string, ok: boolean, detail = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};
const note = (label: string, d: unknown): void => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);

// ── the generated model, read off the materialized lookup ─────────────────────────────────────────

type Lookup = Record<string, any>;

interface Site {
    readonly id: string;
    readonly operator: Operator;
    readonly site: string;
    readonly change: string;
    /** The transitions the change touches: the equivalence check compares the steps wherever one of their sources is marked. */
    readonly touches: readonly string[];
    readonly apply: (L: Lookup) => void;
}

const classOf = (L: Lookup, id: string): string | undefined => L[L[id]?.instanceof]?.name;
const slotOf = (L: Lookup, id: string, feature: string): string => {
    const v = (L[id]?.features ?? []).find((x: string) => L[x]?.name === feature);
    if (!v) throw new Error(`no slot ${L[id]?.name}.${feature}`);
    return v;
};
const valuesOf = (L: Lookup, id: string, feature: string): unknown[] => {
    const v = L[slotOf(L, id, feature)]?.values;
    return (Array.isArray(v) ? v : []).filter((x: unknown) => x !== null && x !== undefined && x !== '');
};
/** Replace the slot's entry (the lookup is a shallow copy shared with the base: never edit an entry in place). */
const write = (L: Lookup, id: string, feature: string, values: unknown[]): void => {
    const v = slotOf(L, id, feature);
    L[v] = { ...L[v], values };
};

interface Shape {
    machines: Array<{ id: string; name: string; states: string[] }>;
    /** Transition id to its source state, machine, label. */
    transitions: Array<{ id: string; source: string; machine: string; label: string }>;
    events: string[];
    /** Variable name to its enumeration literals (a `{A, B}` domain), when it has one. */
    enumerations: Map<string, string[]>;
}

function shapeOf(e: EsmScene): Shape {
    const L = e.lookup;
    const ids = collectModelObjectIds(L, e.m1Id);
    const machines = ids.filter(id => classOf(L, id) === 'Machine')
        .map(id => ({ id, name: String(valuesOf(L, id, 'name')[0] ?? L[id].name), states: valuesOf(L, id, 'states').map(String) }));
    const transitions: Shape['transitions'] = [];
    for (const m of machines) {
        for (const s of m.states) {
            const seen = new Map<string, number>();
            for (const t of valuesOf(L, s, 'transitions').map(String)) {
                const entry = String(valuesOf(L, t, 'dcnEntry')[0] ?? '?');
                const k = (seen.get(entry) ?? 0) + 1;
                seen.set(entry, k);
                transitions.push({ id: t, source: s, machine: m.id, label: `${L[s].name}/${entry}${k > 1 ? `#${k}` : ''}` });
            }
        }
    }
    const root = ids.find(id => classOf(L, id) === 'EsmModel')!;
    const events = valuesOf(L, root, 'events').map(String);
    const enumerations = new Map<string, string[]>();
    for (const v of valuesOf(L, root, 'variables').map(String)) {
        const domain = String(valuesOf(L, v, 'domain')[0] ?? '').trim();
        const m = /^\{(.*)\}$/.exec(domain);
        if (!m) continue;
        const literals = m[1].split(',').map(x => x.trim().replace(/^"(.*)"$/, '$1')).filter(Boolean);
        if (literals.length > 0 && literals.every(x => /^[A-Za-z_]\w*$/.test(x))) enumerations.set(String(valuesOf(L, v, 'name')[0] ?? L[v].name), literals);
    }
    return { machines, transitions, events, enumerations };
}

// ── the operators ────────────────────────────────────────────────────────────────────────────────

const FLIP: Readonly<Record<string, string>> = { '<': '<=', '<=': '<', '>': '>=', '>=': '>', '==': '!=', '!=': '==' };

/** Every comparison operator of a text, with its offset: `<=`, `>=`, `==`, `!=` before `<` and `>`; `:=` and `=>` are not comparisons. */
function comparisons(text: string): Array<{ at: number; op: string }> {
    const out: Array<{ at: number; op: string }> = [];
    let quote: string | null = null;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quote) { if (c === quote) quote = null; continue; }
        if (c === '"' || c === '\'') { quote = c; continue; }
        const two = text.slice(i, i + 2);
        if (two === '<=' || two === '>=' || two === '==' || two === '!=') { out.push({ at: i, op: two }); i++; continue; }
        if (two === ':=' || two === '=>' || two === '->') { i++; continue; }
        if (c === '<' || c === '>') out.push({ at: i, op: c });
    }
    return out;
}

/** The top-level conjuncts of a guard (`and` outside parentheses and strings); one conjunct: the guard is no conjunction. */
function conjuncts(text: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let quote: string | null = null;
    let last = 0;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quote) { if (c === quote) quote = null; continue; }
        if (c === '"' || c === '\'') { quote = c; continue; }
        if (c === '(') depth++;
        else if (c === ')') depth--;
        else if (depth === 0 && /^\sand\s/.test(text.slice(i, i + 5))) { parts.push(text.slice(last, i).trim()); last = i + 5; i += 3; }
    }
    parts.push(text.slice(last).trim());
    // A guard wrapped whole in parentheses: its inside.
    if (parts.length === 1 && /^\(.*\)$/.test(parts[0])) {
        const inner = parts[0].slice(1, -1);
        let d = 0;
        let whole = true;
        for (let i = 0; i < inner.length && whole; i++) { if (inner[i] === '(') d++; else if (inner[i] === ')') { d--; if (d < 0) whole = false; } }
        if (whole) return conjuncts(inner);
    }
    return parts;
}

function sitesOf(e: EsmScene, op: Operator): Site[] {
    const L0 = e.lookup;
    const sh = shapeOf(e);
    const name = (id: string) => String(L0[id]?.name ?? id);
    const eventName = (id: string) => String(valuesOf(L0, id, 'name')[0] ?? name(id));
    const out: Site[] = [];
    let touches: readonly string[] = [];
    const add = (id: string, site: string, change: string, apply: (L: Lookup) => void) => out.push({ id: `${op}:${id}`, operator: op, site, change, touches, apply });

    for (const t of sh.transitions) {
        touches = [t.id];
        const effects = valuesOf(L0, t.id, 'effect').map(String);
        const guards = valuesOf(L0, t.id, 'guard').map(String);
        if (op === 'effect') {
            effects.forEach((text, i) => {
                for (const m of text.matchAll(/\+\s*(\d+)(?![\d.])/g)) {
                    const k = Number(m[1]);
                    const next = text.slice(0, m.index!) + `+ ${k + 1}` + text.slice(m.index! + m[0].length);
                    add(`${t.label}:e${i}@${m.index}:+${k}`, `${t.label} effect[${i}] '${text}'`, `+ ${k} to + ${k + 1}`,
                        L => write(L, t.id, 'effect', effects.map((x, j) => (j === i ? next : x))));
                }
                // The target as the plan writes it, `model.[x]`, or bare.
                const asg = /^\s*(?:model\.\[([A-Za-z_]\w*)\]|([A-Za-z_]\w*))\s*:=\s*"([^"]*)"\s*$/.exec(text);
                if (asg) {
                    const [variable, literal] = [asg[1] ?? asg[2], asg[3]];
                    for (const lit of (sh.enumerations.get(variable) ?? []).filter(x => x !== literal)) {
                        const next = text.replace(`"${literal}"`, `"${lit}"`);
                        add(`${t.label}:e${i}:${literal}->${lit}`, `${t.label} effect[${i}] '${text}'`, `"${literal}" to "${lit}"`,
                            L => write(L, t.id, 'effect', effects.map((x, j) => (j === i ? next : x))));
                    }
                }
            });
        }
        if (op === 'guard') {
            guards.forEach((text, i) => {
                for (const c of comparisons(text)) {
                    const next = text.slice(0, c.at) + FLIP[c.op] + text.slice(c.at + c.op.length);
                    add(`${t.label}:g${i}@${c.at}:${c.op}`, `${t.label} guard[${i}] '${text}'`, `'${c.op}' to '${FLIP[c.op]}' at ${c.at}`,
                        L => write(L, t.id, 'guard', guards.map((x, j) => (j === i ? next : x))));
                }
                const parts = conjuncts(text);
                if (parts.length > 1) {
                    parts.forEach((p, k) => {
                        const next = parts.filter((_, j) => j !== k).map(x => `(${x})`).join(' and ');
                        add(`${t.label}:g${i}:drop${k}`, `${t.label} guard[${i}] '${text}'`, `conjunct ${k} '${p}' dropped`,
                            L => write(L, t.id, 'guard', guards.map((x, j) => (j === i ? next : x))));
                    });
                }
            });
        }
        if (op === 'target') {
            const to = String(valuesOf(L0, t.id, 'nextState')[0] ?? '');
            const machine = sh.machines.find(m => m.id === t.machine)!;
            for (const s of machine.states.filter(x => x !== to)) {
                add(`${t.label}->${name(s)}`, `${t.label} nextState ${name(to)}`, `nextState to ${name(s)}`, L => write(L, t.id, 'nextState', [s]));
            }
        }
        if (op === 'event') {
            const ev = valuesOf(L0, t.id, 'event').map(String);
            for (const x of sh.events.filter(x => !ev.includes(x))) {
                add(`${t.label}:${ev.length ? eventName(ev[0]) : 'eps'}->${eventName(x)}`, `${t.label} event ${ev.length ? eventName(ev[0]) : 'ε'}`,
                    `event to ${eventName(x)}`, L => write(L, t.id, 'event', [x]));
            }
        }
    }
    if (op === 'halting') {
        for (const m of sh.machines) {
            for (const h of m.states.filter(s => classOf(L0, s) === 'Halting')) {
                const incoming = sh.transitions.filter(t => String(valuesOf(L0, t.id, 'nextState')[0] ?? '') === h);
                touches = incoming.map(t => t.id);
                add(`${name(h)}`, `${m.name} Halting ${name(h)} (${incoming.length} incoming)`, `removed, ${incoming.length} incoming to their source`, L => {
                    for (const t of incoming) write(L, t.id, 'nextState', [t.source]);
                    write(L, m.id, 'states', valuesOf(L, m.id, 'states').filter(x => x !== h));
                    for (const v of L[h].features ?? []) delete L[v];
                    delete L[h];
                });
            }
        }
    }
    if (op === 'classes') {
        touches = [];
        for (const m of sh.machines) {
            for (let i = 0; i < m.states.length; i++) {
                for (let j = i + 1; j < m.states.length; j++) {
                    const [a, b] = [m.states[i], m.states[j]];
                    const ca = valuesOf(L0, a, 'classes');
                    const cb = valuesOf(L0, b, 'classes');
                    add(`${name(a)}<->${name(b)}`, `${m.name} ${name(a)} '${ca.join()}' / ${name(b)} '${cb.join()}'`, 'classes swapped', L => {
                        write(L, a, 'classes', [...cb]);
                        write(L, b, 'classes', [...ca]);
                    });
                }
            }
        }
    }
    return out;
}

// ── the equivalence check ────────────────────────────────────────────────────────────────────────
//
// A survivor of the walks is checked against the unmutated ESM over the configurations the unmutated ESM reaches from
// Reset (BFS over every input), the `*_status` slots projected out of the state keys. The projection is sound when no
// guard of either model mentions a projected slot (checked per mutant): then candidates do not depend on them. At every
// reached configuration where the source of a touched transition is marked, the candidates of every input and, for
// each, the step outcome (kind, next marking and slots, halt reason) must be equal; at every reached configuration the
// `classes` of each marked state must be equal. All equal: the two ESMs have the same steps from every configuration
// the unmutated one reaches, so by induction on the steps the same reachable configurations, steps and classifications,
// and the oracle's verdict on the mutant is its verdict on the unmutated ESM; that is the argument of equivalence.
// One difference: a witness, the configuration's BFS depth and what differs; the mutant is not equivalent.

interface Reach {
    readonly states: readonly SimState[];
    readonly depth: readonly number[];
    readonly steps: number;
    readonly seconds: number;
    readonly projected: readonly string[];
}

const vk = (v: unknown): string => (typeof v === 'string' ? JSON.stringify(v) : v === undefined ? 'undefined' : JSON.stringify(v) ?? String(v));
const markingKey = (st: SimState): string => [...st.marking].filter(([, k]) => k !== 0).map(([p, k]) => `${p}:${k}`).sort().join(',');
const attrsKey = (st: SimState, skip: (el: string, a: string) => boolean): string => {
    const out: string[] = [];
    for (const el of [...st.attrs.keys()].sort()) {
        const m = st.attrs.get(el)!;
        for (const a of [...m.keys()].sort()) if (!skip(el, a)) out.push(`${el}.${a}=${vk(m.get(a))}`);
    }
    return out.join(',');
};
const inputsOf = (run: OracleRun): Array<string | null> => [null, ...run.alphabet];
const stepOf = (run: OracleRun, st: SimState, event: string | null, t: string): StepOutcome => {
    const cfg = { state: st, event };
    return run.nucleus ? run.nucleus.step(cfg, t, run.guards, run.actions, run.derived) : netStep(run.net, cfg, t, run.guards, run.actions, run.derived);
};
const outcomeKey = (o: StepOutcome): string => {
    if (o.kind === 'inadmissible') return 'inadmissible';
    const next = `${markingKey(o.next.state)}|${attrsKey(o.next.state, () => false)}`;
    return o.kind === 'halted' ? `halted ${JSON.stringify(o.reason)}` : `${o.kind} ${next}`;
};

function reachOf(run: OracleRun, projected: readonly string[]): Reach {
    const t0 = Date.now();
    const globals = run.net.modelId;
    const drop = new Set(projected);
    const key = (st: SimState) => `${markingKey(st)}|${attrsKey(st, (el, a) => el === globals && drop.has(a))}`;
    const states: SimState[] = [run.config.state];
    const depth: number[] = [0];
    const seen = new Set([key(run.config.state)]);
    let steps = 0;
    for (let i = 0; i < states.length; i++) {
        for (const event of inputsOf(run)) {
            for (const c of netCandidates(run.net, { state: states[i], event }, run.guards).candidates) {
                steps++;
                const o = stepOf(run, states[i], event, c.transition);
                if (o.kind === 'halted' || o.kind === 'inadmissible') continue;
                const k = key(o.next.state);
                if (seen.has(k)) continue;
                seen.add(k);
                states.push(o.next.state);
                depth.push(depth[i] + 1);
            }
        }
    }
    return { states, depth, steps, seconds: (Date.now() - t0) / 1000, projected };
}

interface Equivalence {
    readonly equivalent: boolean;
    readonly argument?: string;
    readonly witness?: { depth: number; input?: string | null; differs: string };
    readonly compared: number;
}

function equivalenceOf(base: OracleRun, mut: OracleRun, L0: Lookup, L1: Lookup, sh: Shape, reach: Reach, site: Site): Equivalence {
    const mentions = (L: Lookup) => sh.transitions.some(t => {
        if (!L[t.id]) return false;
        const guards = valuesOf(L, t.id, 'guard').map(String);
        return reach.projected.some(p => guards.some(g => new RegExp(`(^|[^A-Za-z0-9_])${p}($|[^A-Za-z0-9_])`).test(g)));
    });
    if (mentions(L0) || mentions(L1)) return { equivalent: false, witness: { depth: -1, differs: 'a guard mentions a projected slot: the check does not apply' }, compared: 0 };
    const name = (id: string | undefined) => (id === undefined ? 'none' : String(L0[id]?.name ?? L1[id]?.name ?? id));
    const sources = new Set(site.touches.map(t => sh.transitions.find(x => x.id === t)!.source));
    // With no `else` transition, a transition's candidacy reads only itself and the configuration (netStep.candidates):
    // the untouched transitions are the same lookup entries in both models, so only the touched ones are compared.
    const elses = [...base.net.transitions, ...mut.net.transitions].filter(t => t.elseOf !== null).length;
    if (elses > 0) return { equivalent: false, witness: { depth: -1, differs: `${elses} else transition(s): the check does not apply` }, compared: 0 };
    const touched = (run: OracleRun) => ({ ...run.net, transitions: run.net.transitions.filter((t: { id: string; origin?: readonly string[] }) => site.touches.some(o => t.id === o || (t.origin ?? []).includes(o))) });
    const baseNet = touched(base);
    const mutNet = touched(mut);
    if (baseNet.transitions.length !== site.touches.length) {
        return { equivalent: false, witness: { depth: -1, differs: `${baseNet.transitions.length} net transitions for ${site.touches.length} touched: the check does not apply` }, compared: 0 };
    }
    const classesOf = (L: Lookup, st: string) => (L[st] ? valuesOf(L, st, 'classes').join() : '<removed>');
    let compared = 0;
    for (let i = 0; i < reach.states.length; i++) {
        const st = reach.states[i];
        for (const m of sh.machines) {
            for (const x of m.states) {
                if ((st.marking.get(x) ?? 0) === 0) continue;
                if (classesOf(L0, x) !== classesOf(L1, x)) {
                    return { equivalent: false, witness: { depth: reach.depth[i], differs: `${name(x)} marked, classes '${classesOf(L0, x)}' vs '${classesOf(L1, x)}'` }, compared };
                }
            }
        }
        if (![...sources].some(x => (st.marking.get(x) ?? 0) !== 0)) continue;
        compared++;
        for (const event of inputsOf(base)) {
            const cb = netCandidates(baseNet, { state: st, event }, base.guards).candidates.map((c: { transition: string }) => c.transition).sort();
            const cm = netCandidates(mutNet, { state: st, event }, mut.guards).candidates.map((c: { transition: string }) => c.transition).sort();
            if (cb.join() !== cm.join()) {
                return { equivalent: false, witness: { depth: reach.depth[i], input: event === null ? null : name(event), differs: `candidates [${cb.map(name).join(', ')}] vs [${cm.map(name).join(', ')}]` }, compared };
            }
            for (const t of cb) {
                const ob = outcomeKey(stepOf(base, st, event, t));
                const om = outcomeKey(stepOf(mut, st, event, t));
                if (ob !== om) return { equivalent: false, witness: { depth: reach.depth[i], input: event === null ? null : name(event), differs: `step ${name(t)}: ${ob.slice(0, 160)} vs ${om.slice(0, 160)}` }, compared };
            }
        }
    }
    const where = site.touches.length === 0 ? 'no transition touched' : `${compared} of them with the source of ${site.touches.map(t => sh.transitions.find(x => x.id === t)!.label).join(', ')} marked`;
    return {
        equivalent: true, compared,
        argument: `mechanical: over the ${reach.states.length} configurations the unmutated ESM reaches (${reach.projected.join(', ')} projected, read by no guard of either model), `
            + `${where}: the touched transitions equally candidate for every input with equal step outcomes (no else transition, so the untouched ones, `
            + `the same lookup entries, are candidates alike), equal classes of every marked state; so equal reachable steps and classifications from Reset`,
    };
}

// ── the runs ─────────────────────────────────────────────────────────────────────────────────────

interface MutantResult {
    readonly id: string;
    readonly site: string;
    readonly change: string;
    readonly verdict: 'divergence' | 'refusal' | 'survived';
    readonly refusal?: 'bridge' | 'start';
    readonly cause?: string;
    /** The first divergence in seed order: its seed, step, kind. */
    readonly first?: { seed: number | undefined; step: number; kind: string; cause: string };
    /** The earliest step any seed diverged at. */
    readonly minStep?: number;
    readonly divergingWalks?: number;
    readonly compileDefects?: number;
    readonly steps?: number;
    readonly seconds: number;
    /** A survivor's argument of equivalence: the mechanical check's, or one written in EQUIVALENT. */
    readonly equivalent?: string;
    /** A survivor the check found not equivalent: where the mutant first differs from the unmutated ESM. */
    readonly witness?: Equivalence['witness'];
    /** The seconds of the walks alone (`seconds` adds the start and the equivalence check). */
    readonly walkSeconds?: number;
}

function dcnSideOf(scene: DroneScene, input: DcnToEsmInput): DcnOracleSide {
    const d0 = startRun(scene.lookup, scene.m1Id, scene.mmId, scene.projectId, recordOf(scene.lookup, scene.m1Id), 4242);
    if (d0.kind !== 'started') throw new Error(`the DCN run does not start: ${JSON.stringify(d0)}`);
    const d = dcnRunOf(d0.run.net);
    if (!d) throw new Error('the DCN run registered no DCN part');
    const coherence = dcnCoherenceFromRoles(input.compile.stc, input.compile.view).constraints.flatMap(c => [
        c.pointwise,
        ...(c.pattern === null ? [] : c.pattern.kind === 'persistence' ? [c.pattern.condition] : [c.pattern.trigger, c.pattern.response]),
    ]).filter((x): x is string => typeof x === 'string' && x.trim() !== '');
    return { run: d0.run as any, nucleus: d.nucleus, model: d.model, coherence };
}

interface Bench {
    readonly dcn: DcnOracleSide;
    readonly base: EsmScene;
    readonly plan: EsmPlan;
    readonly shape: Shape;
    /** The unmutated ESM run and its reach, built at the first survivor. */
    baseRun?: OracleRun;
    reach?: Reach;
}

function runMutant(bench: Bench, s: Site | null): MutantResult {
    const { dcn, base, plan } = bench;
    const t0 = Date.now();
    const lookup: Lookup = { ...base.lookup };
    s?.apply(lookup);
    const e: EsmScene = { ...base, lookup };
    const id = s?.id ?? 'base';
    const head = { id, site: s?.site ?? 'none', change: s?.change ?? 'none' };
    const r = startRun(e.lookup, e.m1Id, e.mmId, e.projectId, recordOf(e.lookup, e.m1Id), 4242);
    if (r.kind !== 'started') {
        return { ...head, verdict: 'refusal', refusal: 'start', cause: `the ESM run does not start: ${(r as any).reason ?? r.kind}`, seconds: (Date.now() - t0) / 1000 };
    }
    const compileDefects = (r as any).compileDefects?.length ?? 0;
    const oracle = createOracle(dcn, { run: r.run as any, view: generatedViewOf(e.lookup, collectModelObjectIds(e.lookup, e.m1Id)) },
        { model: `ranged drone, mutant ${id}`, context: ORACLE_CONTEXT, planDefects: plan.defects });
    const walks = oracle.walks(SEEDS, MAX_STEPS);
    const walkSeconds = walks.seconds;
    const report = oracle.report({ walks });
    const seconds = (Date.now() - t0) / 1000;
    if (walks.divergences > 0) {
        const f: OracleDivergence = walks.firstDivergences[0];
        const minStep = Math.min(...walks.perWalk.filter(w => w.end === 'divergence').map(w => w.steps));
        return {
            ...head, verdict: 'divergence', cause: f.cause, first: { seed: f.seed, step: f.step, kind: f.kind, cause: f.cause },
            minStep, divergingWalks: walks.divergences, compileDefects, steps: walks.steps, seconds,
        };
    }
    if (!report.certified) return { ...head, verdict: 'refusal', refusal: 'bridge', cause: report.bridge.defects.join('; '), compileDefects, steps: walks.steps, seconds };
    if (s === null) {
        bench.baseRun = r.run as any;
        return { ...head, verdict: 'survived', compileDefects, steps: walks.steps, seconds };
    }
    if (EQUIVALENT[id]) return { ...head, verdict: 'survived', compileDefects, steps: walks.steps, seconds, equivalent: EQUIVALENT[id] };
    if (!bench.reach) {
        bench.reach = reachOf(bench.baseRun!, [...bench.shape.enumerations.keys()]);
        note('reach of the unmutated ESM', { states: bench.reach.states.length, steps: bench.reach.steps, depth: bench.reach.depth.reduce((a, b) => Math.max(a, b), 0), seconds: bench.reach.seconds, projected: bench.reach.projected });
    }
    const q = equivalenceOf(bench.baseRun!, r.run as any, base.lookup, lookup, bench.shape, bench.reach, s);
    return {
        ...head, verdict: 'survived', compileDefects, steps: walks.steps, seconds: (Date.now() - t0) / 1000, walkSeconds,
        ...(q.equivalent ? { equivalent: q.argument } : { witness: q.witness }),
    };
}

// ── the reduced BFS on one survivor (P-2026-12-01-1450) ──────────────────────────────────────────
//
// The walks miss a survivor whose witness lies deeper than they reach. `MUTANTS=bfs ID=<mutant id>` runs the oracle's
// reduced BFS (the four sensor `status` slots dropped, as dcn-oracle-probe.ts does) on that one mutant, under a time
// cap, and folds the verdict into dcn-oracle-mutants-bfs.json keyed by id. One mutant per invocation.

interface BfsResult {
    readonly id: string;
    readonly verdict: 'killed' | 'survived' | 'cut' | 'refusal';
    readonly first?: { step: number; kind: string; cause: string };
    readonly states?: number;
    readonly edges?: number;
    readonly depth?: number;
    readonly cut?: string | null;
    readonly reductionHeld?: boolean;
    readonly cause?: string;
    readonly seconds: number;
}

const BFS_OUT = new URL('dcn-oracle-mutants-bfs.json', LOGS);

function bfsMutant(bench: Bench, s: Site, maxSeconds: number): BfsResult {
    const { dcn, base, plan } = bench;
    const t0 = Date.now();
    const lookup: Lookup = { ...base.lookup };
    s.apply(lookup);
    const e: EsmScene = { ...base, lookup };
    const r = startRun(e.lookup, e.m1Id, e.mmId, e.projectId, recordOf(e.lookup, e.m1Id), 4242);
    if (r.kind !== 'started') return { id: s.id, verdict: 'refusal', cause: `the ESM run does not start: ${(r as any).reason ?? r.kind}`, seconds: (Date.now() - t0) / 1000 };
    const oracle = createOracle(dcn, { run: r.run as any, view: generatedViewOf(e.lookup, collectModelObjectIds(e.lookup, e.m1Id)) },
        { model: `ranged drone, mutant ${s.id}`, context: ORACLE_CONTEXT, planDefects: plan.defects });
    const reduction = plan.variables.filter(v => v.feature === 'status').map(v => ({ object: String(v.object), feature: 'status' }));
    check('the reduction drops the four sensor status slots', reduction.length === 4, JSON.stringify(reduction));
    const b = oracle.bfs({ reduction, maxSeconds });
    const head = { id: s.id, states: b.states, edges: b.edges, depth: b.depth, cut: b.cut, reductionHeld: b.reduction?.held, seconds: (Date.now() - t0) / 1000 };
    if (b.divergences > 0) {
        const f = b.firstDivergences[0];
        return { ...head, verdict: 'killed', first: { step: f.step, kind: f.kind, cause: f.cause } };
    }
    return { ...head, verdict: b.exhausted ? 'survived' : 'cut' };
}

// ── summary ──────────────────────────────────────────────────────────────────────────────────────

const median = (xs: number[]): number | null => {
    if (xs.length === 0) return null;
    const s = [...xs].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

function summary(): void {
    const bfsById = new Map<string, BfsResult>((existsSync(BFS_OUT) ? JSON.parse(readFileSync(BFS_OUT, 'utf8')).mutants as BfsResult[] : []).map(x => [x.id, x]));
    const files = readdirSync(LOGS).filter(f => /^dcn-oracle-mutants-(effect|guard|target|halting|event|classes)(-\d+-\d+)?\.json$/.test(f)).sort();
    const rows = OPERATORS.map(op => {
        const runs = files.filter(f => f.startsWith(`dcn-oracle-mutants-${op}`)).map(f => JSON.parse(readFileSync(new URL(f, LOGS), 'utf8')));
        const results: MutantResult[] = runs.flatMap(x => x.mutants as MutantResult[]);
        // The slices cover the operator's sites once each, and every slice ran to its end.
        const ids = results.map(r => r.id);
        const sites = runs.length > 0 ? Number(runs[0].sites) : 0;
        const partial = PARTIAL[op] ?? null;
        if (partial) {
            check(`${op}: partial, a sample of its ${sites} sites, each once`,
                new Set(ids).size === ids.length && ids.length > 0 && ids.length <= sites, `${ids.length} sampled, ${new Set(ids).size} distinct`);
        } else {
            check(`${op}: the runs cover its ${sites} sites once each, every slice complete`,
                new Set(ids).size === ids.length && ids.length === sites && runs.every(x => x.complete !== false), `${ids.length} results, ${new Set(ids).size} distinct`);
        }
        // A survivor's argument is read from EQUIVALENT now, so an argument written after the run counts.
        const survivors = results.filter(r => r.verdict === 'survived');
        const equivalent = survivors.filter(r => r.equivalent || EQUIVALENT[r.id]);
        return {
            operator: op, sites: results.length,
            ...(partial ? { partial, sampled: results.length, ofSites: sites } : {}),
            killedByDivergence: results.filter(r => r.verdict === 'divergence').length,
            killedByRefusal: results.filter(r => r.verdict === 'refusal').length,
            refusalsAtStart: results.filter(r => r.refusal === 'start').length,
            survived: survivors.length - equivalent.length,
            killedByBfs: survivors.filter(r => bfsById.get(r.id)?.verdict === 'killed').length,
            equivalentWithArgument: equivalent.length,
            medianKillStep: median(results.filter(r => r.verdict === 'divergence').map(r => r.minStep!)),
            medianFirstSeedStep: median(results.filter(r => r.verdict === 'divergence').map(r => r.first!.step)),
            survivors: survivors.map(r => ({ id: r.id, site: r.site, change: r.change, equivalent: r.equivalent ?? EQUIVALENT[r.id] ?? null, witness: r.witness ?? null, bfs: bfsById.get(r.id) ?? null })),
        };
    });
    for (const r of rows) note(r.operator, { ...r, survivors: r.survivors.length });
    // The kill matrix, one line per operator: sites (killed, equivalent, survived) for a covered operator; for the
    // sampled event operator, the blind spot that P-2026-12-01-1451 closed and the rerun it leaves pending.
    for (const r of rows) {
        const killed = r.killedByDivergence + r.killedByRefusal;
        note(`matrix ${r.operator}`, r.operator === 'event' && r.partial
            ? `blind spot of the oracle before P-2026-12-01-1451, ${r.sampled} of ${r.ofSites} sampled, ${r.survived + r.equivalentWithArgument} survived, rerun pending`
            : `${r.sites} (${killed} killed, ${r.equivalentWithArgument} equivalent, ${r.survived} survived)`);
    }
    // The walk survivors of the covered operators, each with its reduced-BFS verdict from dcn-oracle-mutants-bfs.json.
    for (const r of rows.filter(x => !x.partial)) {
        for (const s of r.survivors.filter(x => !x.equivalent)) {
            note(`bfs ${s.id}`, s.bfs
                ? `${s.bfs.verdict}${s.bfs.first ? ` at step ${s.bfs.first.step} (${s.bfs.first.kind})` : ''}${s.bfs.cause ? `: ${s.bfs.cause}` : ''}, ${s.bfs.seconds}s`
                : 'not run');
        }
    }
    const missing = OPERATORS.filter(op => !files.some(f => f.startsWith(`dcn-oracle-mutants-${op}`)));
    check('every operator has a run', missing.length === 0, missing.join());
    const out = new URL('dcn-oracle-mutants-summary.json', LOGS);
    writeFileSync(out, JSON.stringify({ seeds: '1000..1199', maxSteps: MAX_STEPS, files, rows }, null, 1));
    note('summary', out.pathname);
}

// ── main ─────────────────────────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
    const mode = (process.env.MUTANTS ?? '').trim();
    mkdirSync(LOGS, { recursive: true });
    if (mode === 'summary') { summary(); return; }
    if (mode !== 'sites' && mode !== 'bfs' && !(OPERATORS as readonly string[]).includes(mode)) {
        check(`MUTANTS is one of ${OPERATORS.join(', ')}, sites, bfs, summary`, false, mode);
        return;
    }
    const { scene, input } = await loadRangedDrone();
    if (!input) { check('the ranged drone has a DCN binding', false); return; }

    // The plan, from the cache of dcn-oracle-probe.ts (same key).
    const signature = createHash('sha256').update(runSignature(scene.lookup, scene.m1Id, scene.mmId)).digest('hex').slice(0, 16);
    const cache = new URL(`dcn-oracle-plan-${signature}.json`, LOGS);
    const cached = existsSync(cache);
    const plan: EsmPlan = cached ? JSON.parse(readFileSync(cache, 'utf8')) : planDcnToEsm(input);
    if (!cached) writeFileSync(cache, JSON.stringify(plan));
    note('plan', { signature, cached, defects: plan.defects.length });

    const { parseErrors, res } = await runDcnToEsm(scene, input, plan);
    check('the .jjtl parses and runs with no error', parseErrors.length === 0 && !!res?.success && res.errors.length === 0, JSON.stringify(parseErrors.slice(0, 3)));
    if (!res?.success || !res.targetModel) return;
    const { e } = await materialize(generatedOf(res.targetModel.roots[0]));

    if (mode === 'sites') {
        const sh = shapeOf(e);
        note('shape', { machines: sh.machines.map(m => `${m.name}:${m.states.length}`), transitions: sh.transitions.length, events: sh.events.length, enumerations: Object.fromEntries(sh.enumerations) });
        for (const t of sh.transitions) {
            note(`t ${t.label}`, { to: e.lookup[String(valuesOf(e.lookup, t.id, 'nextState')[0])]?.name, event: valuesOf(e.lookup, t.id, 'event').map(x => e.lookup[String(x)]?.name), guard: valuesOf(e.lookup, t.id, 'guard'), effect: valuesOf(e.lookup, t.id, 'effect') });
        }
        const root = collectModelObjectIds(e.lookup, e.m1Id).find(id => classOf(e.lookup, id) === 'EsmModel')!;
        for (const v of valuesOf(e.lookup, root, 'variables').map(String)) {
            note(`v ${valuesOf(e.lookup, v, 'name')[0]}`, { domain: valuesOf(e.lookup, v, 'domain'), initial: valuesOf(e.lookup, v, 'initial') });
        }
        for (const m of sh.machines) note(`m ${m.name}`, m.states.map(s => `${e.lookup[s].name}:${classOf(e.lookup, s)}:'${valuesOf(e.lookup, s, 'classes').join()}'${classOf(e.lookup, s) === 'Halting' ? `:${valuesOf(e.lookup, s, 'reason').join()}` : ''}`));
        for (const op of OPERATORS) note(`sites ${op}`, sitesOf(e, op).length);
        return;
    }

    if (mode === 'bfs') {
        const id = (process.env.ID ?? '').trim();
        const op = id.split(':')[0] as Operator;
        const site = (OPERATORS as readonly string[]).includes(op) ? sitesOf(e, op).find(x => x.id === id) : undefined;
        if (!site) { check('ID names a mutant', false, id); return; }
        const maxSeconds = Number(process.env.BFS_SECONDS ?? 400);
        const bench: Bench = { dcn: dcnSideOf(scene, input), base: e, plan, shape: shapeOf(e) };
        const r = bfsMutant(bench, site, maxSeconds);
        console.log(`${r.verdict === 'killed' ? 'KILL' : 'SURV'}  ${r.id}  bfs ${r.verdict}${r.first ? ` step ${r.first.step} ${r.first.kind}: ${r.first.cause}` : ''}${r.cause ? `: ${r.cause}` : ''}  states ${r.states} depth ${r.depth} cut ${r.cut} ${r.seconds}s`);
        const prev: BfsResult[] = existsSync(BFS_OUT) ? JSON.parse(readFileSync(BFS_OUT, 'utf8')).mutants : [];
        const mutants = [...prev.filter(x => x.id !== r.id), r];
        writeFileSync(BFS_OUT, JSON.stringify({ planSignature: signature, reduction: 'sensor status x4', maxSeconds, mutants }, null, 1));
        note('report', BFS_OUT.pathname);
        return;
    }

    const op = mode as Operator;
    const all = sitesOf(e, op);
    const [a, b] = (process.env.SLICE ?? '').split(':').map(x => (x.trim() === '' ? NaN : Number(x)));
    const from = Number.isFinite(a) ? a : 0;
    const to = Number.isFinite(b) ? b : all.length;
    const sites = all.slice(from, to);
    note('mutants', { operator: op, sites: all.length, slice: [from, to] });

    const bench: Bench = { dcn: dcnSideOf(scene, input), base: e, plan, shape: shapeOf(e) };
    const suffix = process.env.SLICE ? `-${from}-${to}` : '';
    const out = new URL(`dcn-oracle-mutants-${op}${suffix}.json`, LOGS);
    // A slice cut before its end resumes: the mutants its JSON already holds are kept and not run again, and the
    // control it already passed is kept (the unmutated ESM run is started again, without its walks).
    const previous = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : null;
    const resumed = !!previous && previous.complete === false && previous.planSignature === signature && previous.control?.verdict === 'survived';
    const mutants: MutantResult[] = resumed ? previous.mutants : [];
    let base: MutantResult;
    if (resumed) {
        base = previous.control;
        const r = startRun(e.lookup, e.m1Id, e.mmId, e.projectId, recordOf(e.lookup, e.m1Id), 4242);
        if (r.kind !== 'started') { check('the unmutated ESM run starts', false, JSON.stringify(r)); return; }
        bench.baseRun = r.run as any;
        note('resumed', { kept: mutants.length, control: { steps: base.steps, seconds: base.seconds } });
    } else {
        // The positive control: the unmutated model, rebuilt the same way, certifies with no divergence.
        base = runMutant(bench, null);
        check('control: the unmutated ESM, rebuilt as a mutant is, certifies', base.verdict === 'survived', JSON.stringify(base));
        if (base.verdict !== 'survived') return;
        note('control', { steps: base.steps, seconds: base.seconds });
    }
    const done = new Set(mutants.map(r => r.id));
    const save = (complete: boolean) => writeFileSync(out, JSON.stringify({ operator: op, seeds: '1000..1199', maxSteps: MAX_STEPS, planSignature: signature, sites: all.length, slice: [from, to], complete, control: base, mutants }, null, 1));
    for (const s of sites) {
        if (done.has(s.id)) continue;
        const r = runMutant(bench, s);
        mutants.push(r);
        const tail = r.first ? ` step ${r.first.step} (min ${r.minStep}, ${r.divergingWalks}/200) ${r.first.kind}: ${r.first.cause}`
            : r.cause ? `: ${r.cause}` : r.equivalent ? ' EQUIVALENT' : r.witness ? ` WITNESS depth ${r.witness.depth} input ${r.witness.input}: ${r.witness.differs}` : '';
        console.log(`${r.verdict === 'survived' ? 'SURV' : 'KILL'}  ${r.id}  ${r.verdict}${tail}  ${r.seconds}s`);
        save(false);
    }
    save(true);
    note('counts', {
        sites: sites.length, divergence: mutants.filter(r => r.verdict === 'divergence').length, refusal: mutants.filter(r => r.verdict === 'refusal').length,
        survived: mutants.filter(r => r.verdict === 'survived').length,
    });
    note('report', out.pathname);
}

void (async () => {
    try {
        await main();
    } catch (x: any) {
        failures++;
        console.log(`FAIL  exception  ${x?.stack ?? String(x)}`);
    }
    console.log(failures === 0 ? 'ALL GREEN' : `${failures} FAILED`);
    process.exitCode = failures === 0 ? 0 : 1;
})();
