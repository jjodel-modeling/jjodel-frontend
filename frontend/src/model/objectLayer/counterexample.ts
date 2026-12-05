/**
 * counterexample — nuXmv's text trace, and a counterexample of an OL program as a scenario (memo D4, lane L6a,
 * P-2026-12-05-0450; docs/discovery/discovery_2026-12-05_opsem_counterexample.md).
 *
 * - `parseSmvTrace` reads the blocks of one trace (`-> State: i.j <-`, `-> Input: i.j <-`, `-- Loop starts here`)
 *   from a given line. nuXmv's default trace plugin prints only the variables that change, plugin 1 prints all of
 *   them: values are carried forward, which is a no-op on plugin 1, so the oracle script and a user's paste share it.
 *   An input after the last state leads nowhere and is dropped: `inputs[i]` is the step `states[i] -> states[i + 1]`.
 * - `parseCounterexample` reads a paste: the first trace, after the first `is false` verdict when there is one.
 * - `traceSteps` turns a trace into scenario steps through two resolvers (`sel` to a transition id, `ev` to an
 *   event): the steps up to the first halted state, later steps only stutter (the shape of `stepsOf` of
 *   `__tests__/smvOracle.test.ts`, which now calls it).
 * - `olCounterexampleScenario` resolves through the OL nucleus' stable ids (`olNucleus.ts` `instances`) and the
 *   back end's name table (`olToSmv.ts` `names`), and adds the scenario's `initial`, the first state's values of the
 *   variables without an initial value (R-OL-20, D3a), and `loop`, the configuration where the lasso starts.
 * - `readOlSmvNames` reads back the name table `exportOlSmv` (`olSmvExport.ts`) writes as a comment header.
 *
 * Pure, and no runtime import: `scripts/oracle/smv-nuxmv.mjs` imports this file under Node's type stripping, which
 * does not resolve the extension-less imports of `src/`. The type imports are erased.
 */

import type { OlFlatProgram } from './olFlatten';
import type { OlSmvName } from './olToSmv';
import type { ScenarioInput, ScenarioRecord, ScenarioStep } from '../simulation/scenarioCodec';

/** One state or one input of a trace: name to nuXmv text. */
export type SmvValues = Record<string, string>;

/** A trace: `inputs[i]` leads from `states[i]` to `states[i + 1]`; `loop` the state where the lasso starts. */
export interface SmvTrace {
    readonly loop: number | null;
    readonly states: readonly SmvValues[];
    readonly inputs: readonly SmvValues[];
}

/** Which names to keep: every one when a list is absent. */
export interface SmvTracePick {
    readonly vars?: readonly string[];
    readonly ivars?: readonly string[];
}

const STATE = /^\s*-> State: \d+\.\d+ <-/;
const INPUT = /^\s*-> Input: \d+\.\d+ <-/;
const LOOP = /^\s*-- Loop starts here/;
const VALUE = /^\s+([A-Za-z][A-Za-z0-9_]*) = (.*?)\s*$/;
const VERDICT = /^-- (invariant|specification) (.*?) is (true|false)\s*$/;
const END = (line: string): boolean => /^-- (invariant|specification)\b/.test(line) || /^#{5,}/.test(line) || /^nuXmv >/.test(line);

const carried = (blocks: readonly SmvValues[]): SmvValues[] => {
    const out: SmvValues[] = [];
    blocks.forEach((b, k) => out.push({ ...(k > 0 ? out[k - 1] : {}), ...b }));
    return out;
};

const pick = (o: SmvValues, names: readonly string[] | undefined): SmvValues =>
    (names ? Object.fromEntries(names.filter(n => n in o).map(n => [n, o[n]])) : { ...o });

/** The blocks of one trace from line `start`, and the line where it stopped. */
export function parseSmvTrace(lines: readonly string[], start: number, keep: SmvTracePick = {}): { next: number; trace: SmvTrace } {
    const states: SmvValues[] = [];
    const inputs: SmvValues[] = [];
    let loop: number | null = null;
    let pendingLoop = false;
    let current: SmvValues | null = null;
    let i = start;
    for (; i < lines.length; i++) {
        const line = lines[i];
        if (END(line)) break;
        if (LOOP.test(line)) { pendingLoop = true; continue; }
        if (STATE.test(line)) {
            current = {};
            if (pendingLoop) { loop = states.length; pendingLoop = false; }
            states.push(current);
            continue;
        }
        if (INPUT.test(line)) { current = {}; inputs.push(current); continue; }
        const kv = VALUE.exec(line);
        if (kv && current) current[kv[1]] = kv[2];
    }
    const steps = carried(inputs).slice(0, Math.max(0, states.length - 1));
    return {
        next: i,
        trace: { loop, states: carried(states).map(s => pick(s, keep.vars)), inputs: steps.map(s => pick(s, keep.ivars)) },
    };
}

export type ParsedCounterexample =
    | { readonly ok: true; readonly trace: SmvTrace; readonly property: string | null }
    | { readonly ok: false; readonly message: string };

/** The first counterexample of a paste: after the first false verdict when the paste has one, else from the top. */
export function parseCounterexample(text: string): ParsedCounterexample {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    let start = 0;
    let property: string | null = null;
    for (let i = 0; i < lines.length; i++) {
        const m = VERDICT.exec(lines[i]);
        if (m && m[3] === 'false') { start = i + 1; property = m[2].trim(); break; }
    }
    const { trace } = parseSmvTrace(lines, start);
    if (trace.states.length === 0) return { ok: false, message: 'No trace: the text has no «-> State: …» block.' };
    return { ok: true, trace, property };
}

// ── steps ────────────────────────────────────────────────────────────────────────────────────

/** How the names of a trace's inputs become the scenario's: `null` for `idle` and `eps`; a throw for a stranger. */
export interface TraceStepResolvers {
    readonly selectorOf: (sel: string | undefined) => string | null;
    readonly eventOf: (ev: string | undefined) => string | null;
    /** The step's inputs, when it has any. */
    readonly inputsOf?: (input: SmvValues, selector: string | null) => readonly ScenarioInput[] | undefined;
}

/** A counterexample as scenario steps: up to the first halted state; later steps only stutter. */
export function traceSteps(t: SmvTrace, r: TraceStepResolvers): ScenarioStep[] {
    const steps: ScenarioStep[] = [];
    for (let i = 0; i < t.inputs.length; i++) {
        if (t.states[i].halted === 'TRUE') break;
        const selector = r.selectorOf(t.inputs[i].sel);
        const event = r.eventOf(t.inputs[i].ev);
        const kind: ScenarioStep['kind'] = selector === null
            ? (event === null ? 'quiescence' : 'discard')
            : t.states[i + 1].halted === 'TRUE' ? 'halted' : 'fired';
        const inputs = r.inputsOf?.(t.inputs[i], selector);
        steps.push({ event, selector, kind, ...(inputs && inputs.length > 0 ? { inputs } : {}) });
    }
    return steps;
}

// ── an OL program's counterexample ───────────────────────────────────────────────────────────

/** `SCENARIO_MAX_STEPS` of `scenarioCodec.ts`, copied: this file imports nothing at run time (a test pins the two). */
export const COUNTEREXAMPLE_MAX_STEPS = 1000;

/** What the conversion reads of the OL nucleus (`olNucleus.ts`): the flat program, the instances by id, the net's model id. */
export interface OlCounterexampleTarget {
    readonly program: Pick<OlFlatProgram, 'name' | 'stepMode' | 'stateVars'>;
    readonly instances: ReadonlyMap<string, { readonly object: string; readonly operation: string }>;
    readonly net: { readonly modelId: string };
}

export type OlScenarioResult =
    | { readonly ok: true; readonly scenario: ScenarioRecord }
    | { readonly ok: false; readonly message: string };

/** A scalar of nuXmv text as a scenario value; enum literals through the name table; a word value is refused. */
function scalarOf(text: string, names: ReadonlyMap<string, OlSmvName>): boolean | number | string {
    if (text === 'TRUE') return true;
    if (text === 'FALSE') return false;
    if (/^-?\d+$/.test(text)) return Number(text);
    if (/^-?0[us]?[bBoOdDhH]\d*_/.test(text)) throw new Error(`the word value ${text} has no scenario value`);
    const n = names.get(text);
    return n?.kind === 'literal' ? n.name : text;
}

const key = (a: string, b: string): string => `${a}\u0000${b}`;

/**
 * The scenario `name` of a counterexample of an OL program under Interleave: per input, the transition id of the
 * instance `sel` names (`idle` a quiescence step), the event `ev` names, the inputs and the selected instance's
 * parameters; `initial` the first state's free variables, by (object, attribute); `loop` when the lasso starts at a
 * kept configuration.
 */
export function olCounterexampleScenario(
    name: string, trace: SmvTrace, target: OlCounterexampleTarget, names: ReadonlyMap<string, OlSmvName>,
): OlScenarioResult {
    if (target.program.stepMode !== 'interleave') return { ok: false, message: `${target.program.name} steps in Sync: a counterexample has no selector to read.` };
    if (trace.states.length === 0) return { ok: false, message: 'The trace has no state.' };
    const idOf = new Map<string, string>();
    for (const [id, i] of target.instances) idOf.set(key(i.object, i.operation), id);
    const stateNames = new Map<string, string>();
    for (const [smv, n] of names) if (n.kind === 'state') stateNames.set(key(n.object, n.attribute), smv);
    try {
        const transition = (object: string, operation: string): string => {
            const id = idOf.get(key(object, operation));
            if (id === undefined) throw new Error(`${object}.${operation} is no instance of the run`);
            return id;
        };
        const steps = traceSteps(trace, {
            selectorOf: sel => {
                if (sel === undefined) throw new Error('a step has no sel');
                if (sel === 'idle') return null;
                const n = names.get(sel);
                if (n?.kind !== 'instance') throw new Error(`${sel} is no operation instance`);
                return transition(n.object, n.operation);
            },
            eventOf: ev => {
                if (ev === undefined || ev === 'eps') return null;
                const n = names.get(ev);
                if (n?.kind !== 'event') throw new Error(`${ev} is no event`);
                return n.name;
            },
            inputsOf: (input, selector) => {
                const out: ScenarioInput[] = [];
                for (const [smv, text] of Object.entries(input)) {
                    const n = names.get(smv);
                    if (n?.kind === 'input') out.push({ element: target.net.modelId, attr: n.name, value: scalarOf(text, names) });
                    if (n?.kind === 'param' && selector !== null && transition(n.object, n.operation) === selector) {
                        out.push({ element: selector, attr: n.param, value: scalarOf(text, names) });
                    }
                }
                return out;
            },
        });
        if (steps.length > COUNTEREXAMPLE_MAX_STEPS) throw new Error(`${steps.length} steps, more than ${COUNTEREXAMPLE_MAX_STEPS}`);
        const initial: ScenarioInput[] = [];
        for (const v of target.program.stateVars) {
            if (v.initial !== undefined) continue;
            const smv = stateNames.get(key(v.object, v.attribute));
            const text = smv === undefined ? undefined : trace.states[0][smv];
            if (text === undefined) throw new Error(`the first state has no value for ${v.object}.${v.attribute}`);
            initial.push({ element: v.object, attr: v.attribute, value: scalarOf(text, names) });
        }
        const loop = trace.loop !== null && trace.loop <= steps.length ? trace.loop : undefined;
        return { ok: true, scenario: { name, steps, ...(initial.length > 0 ? { initial } : {}), ...(loop !== undefined ? { loop } : {}) } };
    } catch (e) {
        return { ok: false, message: `The counterexample is no run of ${target.program.name}: ${e instanceof Error ? e.message : String(e)}.` };
    }
}

// ── the header of an exported `.smv` ─────────────────────────────────────────────────────────

/** The first line of the header `exportOlSmv` writes; the next line holds the table as JSON. */
export const OL_SMV_NAMES_HEADER = '-- jjodel-ol-names v1';

/** The name table of an exported `.smv`, from its header; `null` when the text has none or it does not read. */
export function readOlSmvNames(smv: string): ReadonlyMap<string, OlSmvName> | null {
    const lines = smv.replace(/\r\n?/g, '\n').split('\n');
    const at = lines.indexOf(OL_SMV_NAMES_HEADER);
    const json = at < 0 ? undefined : /^-- (.*)$/.exec(lines[at + 1] ?? '')?.[1];
    if (json === undefined) return null;
    try {
        const entries = JSON.parse(json) as unknown;
        if (!Array.isArray(entries)) return null;
        const out = new Map<string, OlSmvName>();
        for (const e of entries) {
            if (!Array.isArray(e) || typeof e[0] !== 'string' || !e[1] || typeof e[1] !== 'object' || typeof e[1].kind !== 'string') return null;
            out.set(e[0], e[1] as OlSmvName);
        }
        return out;
    } catch {
        return null;
    }
}
