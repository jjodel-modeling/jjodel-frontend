/**
 * dcnOracle — the trace oracle of `dcn_to_esm` (R-DCN-67, slice f1, P-2026-12-01-0926).
 *
 * Given a started DCN run, a started run of the generated ESM and the generated model, the oracle drives both nuclei
 * side by side and compares them at every configuration (docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md §6):
 *
 * - The bridge is read off the generated model's own slots, never off the JjTL `TraceModel` (report §5):
 *   `Machine.object/viewpoint/states`, `State.classes`, the class and `reason` of a Halting state,
 *   `Variable.name/object/feature`, `Transition.dcnEntry`. Objects are resolved by name in the DCN model; a name
 *   that is not unique, a name that resolves to nothing, a DCN slot no Variable mirrors that a DCN body writes, a
 *   (object, viewpoint) with no machine or two, and a plan that reports defects are bridge defects, and the oracle
 *   never certifies with one. A DCN slot no Variable mirrors and no body writes (a constant, a link) is a bridge
 *   constant: at every configuration it must hold its value of the DCN run's start, or that is a `slot` divergence.
 * - Enabledness (the bisimulation condition): over ε and the run's alphabet, the DCN candidates (redefinitions folded
 *   by the nucleus, R-DCN-22) and the ESM candidates keyed by their transition's `dcnEntry` must be the same set of
 *   entries, each exactly once on each side, so every DCN step has one ESM image and back.
 * - Events (P-2026-12-01-1451): the bridge maps each DCN input to its ESM event, the one trigger of the net
 *   transitions whose `dcnEntry` is an entry pressed by that input (an operation's to `<object>_<operation>`,
 *   `dcn-tick` to `tick`); an input that maps to no event, to ε or to several is a bridge defect. At each
 *   configuration, for each input, the enabled DCN candidates and the ESM transitions enabled by the mapped event
 *   must be the same entries, and an enabled ESM event no input maps to is a divergence; the step taken must use the
 *   mapped event. A mismatch is an `event` divergence, with the input and both events.
 * - After the pair of steps: the outcome kind, then on a halt the reason mapped (`unclassified` and `ambiguous` to the
 *   Halting state of the machine of that object and viewpoint with that reason, `domain` to the Variable of that slot),
 *   on a fired step the classification of every (object, viewpoint), as the `_`-joined sorted active classes against
 *   the marked state's `classes`, and every variable.
 * - A product machine (R-DCN-72) owns several (object, viewpoint): its `Machine.pairs`, one MachinePair each. The
 *   bridge keys every pair to it, and a product state is projected onto each pair through its `State.parts`: the
 *   classification of a pair is compared against its part's `classes`, a halt against its halting part's `reason`.
 *   A machine with no pairs is read as before.
 *
 * Both nuclei are driven directly (`nucleus.step`, and the candidates the way `runCandidates` of simBridge.ts
 * dispatches them: the DCN nucleus's own, the net's otherwise), never through the store nor `pressInput`, so the
 * oracle steps from any configuration (BFS). The walks draw their own choices with mulberry32 from the given seeds;
 * the runs' RNG is not used.
 *
 * The reduction of report §8 (BFS): the dropped slots are projected out of the state keys. It is sound when no
 * guard, precondition, invariant, coherence constraint nor right-hand side of an effect reads them; the oracle checks
 * that on every BFS run by a scan of the names over the texts of both models (conservative: a mention is a read),
 * with a positive control (texts that mention a kept slot), and says in the result whether it held.
 *
 * Pure: no store, no React, no joiner. The DCN context the run was started with is the caller's to declare
 * (`OracleOptions.context`): the app's `buildEvalContext` or a builder declared equivalent, never a probe's record.
 */

import { printJjel } from '../../jjel/transform';
import { candidates as netCandidates, step as netStep } from '../simulation/netStep';
import type {
    ActionOracle, CandidateSet, CompiledNet, DerivedOracle, GuardOracle, HaltReason, NetConfiguration, SimState, StepOutcome,
} from '../simulation/netTypes';
import type { DcnNucleus, DcnStepModel } from '../simulation/dcn/dcnStep';

// ── inputs ───────────────────────────────────────────────────────────────────

/** What the oracle reads of a run: the fields of `SimRun` it needs (simRunState.ts), so a started run passes as is. */
export interface OracleRun {
    readonly net: CompiledNet;
    readonly nucleus?: { step(cfg: NetConfiguration, selector: string | null, guards: GuardOracle, actions: ActionOracle, derived?: DerivedOracle): StepOutcome };
    readonly config: NetConfiguration;
    readonly guards: GuardOracle;
    readonly actions: ActionOracle;
    readonly derived?: DerivedOracle;
    readonly alphabet: readonly string[];
}

/** The DCN side: the run, its nucleus and step model (`dcnRunOf(run.net)` in the app), the coherence constraints' texts. */
export interface DcnOracleSide {
    readonly run: OracleRun;
    readonly nucleus: DcnNucleus;
    readonly model: DcnStepModel;
    readonly coherence?: readonly string[];
}

/** The generated model as the oracle reads it: M1 objects, their metaclass name, a slot's values by feature name. */
export interface GeneratedView {
    objects(): readonly string[];
    classOf(id: string): string | undefined;
    /** The values of the slot named `feature`, `null`, `undefined` and `''` left out; a reference's are object ids. */
    values(id: string, feature: string): readonly unknown[];
    nameOf(id: string): string | undefined;
}

export interface EsmOracleSide {
    readonly run: OracleRun;
    readonly view: GeneratedView;
}

export interface OracleOptions {
    /** The model's name, for the report. */
    readonly model: string;
    /** The context builder the DCN run was started with: `buildEvalContext`, or one declared equivalent. */
    readonly context: string;
    /** The planner's defects: non-empty, the oracle never certifies, and walks, BFS and replay are skipped unless forced. */
    readonly planDefects?: readonly unknown[];
}

/**
 * A mode's call options (P-2026-12-02-1000, D4). `force`: walk, explore or replay even when the plan has defects, for
 * diagnosis; the report still never certifies, since the bridge carries the plan's defects.
 */
export interface OracleModeOptions {
    readonly force?: boolean;
}

/** Why a mode did not run: the plan has defects and the call was not forced. Its counts are then all zero. */
export type OracleSkip = 'plan defects';

// ── the bridge ───────────────────────────────────────────────────────────────

export interface BridgePair {
    readonly object: string;
    readonly viewpoint: string | null;
}

/** A product state seen from one pair of its machine (R-DCN-72). */
export interface BridgePart extends BridgePair {
    readonly classes: string;
    readonly reason: string | null;
}

export interface BridgeMachine {
    readonly id: string;
    readonly name: string;
    readonly object: string;
    readonly viewpoint: string | null;
    readonly states: readonly string[];
    /** A product machine's (object, viewpoint) pairs (R-DCN-72); absent for one machine. */
    readonly pairs?: readonly BridgePair[];
}

export interface BridgeState {
    readonly id: string;
    readonly machine: string;
    readonly classes: string;
    readonly kind: string;
    readonly reason: string | null;
    /** A product state's parts, one per pair of its machine (R-DCN-72); absent for a state of one machine. */
    readonly parts?: readonly BridgePart[];
}

export interface BridgeVariable {
    readonly name: string;
    readonly object: string;
    readonly feature: string;
    /** The DCN instance id the object name resolves to; `null` when it does not. */
    readonly instance: string | null;
}

export interface OracleBridge {
    readonly machines: readonly BridgeMachine[];
    readonly states: ReadonlyMap<string, BridgeState>;
    readonly variables: readonly BridgeVariable[];
    /** Transition object id to its `dcnEntry`. */
    readonly entryOf: ReadonlyMap<string, string>;
    /** DCN instance name to id, unique names only. */
    readonly instanceByName: ReadonlyMap<string, string>;
    readonly defects: readonly string[];
    /** The DCN slots no Variable mirrors and no DCN body writes: each must keep its start value (P-2026-12-01-0926). */
    readonly constants?: ReadonlyArray<{ readonly instance: string; readonly feature: string; readonly name: string }>;
    /** DCN input (an invocation's id, `dcn-tick`) to the one ESM event its entries' transitions are triggered by (P-2026-12-01-1451). */
    readonly eventOf?: ReadonlyMap<string, string>;
}

/** `name` as a whole word of `text` (conservative: a mention is a read, or on a left-hand side a write). */
const mentions = (text: string, name: string): boolean =>
    new RegExp(`(^|[^A-Za-z0-9_])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z0-9_])`).test(text);

const first = (xs: readonly unknown[]): string | null => (xs.length > 0 && xs[0] !== null && xs[0] !== undefined ? String(xs[0]) : null);

/** The bridge: see the module comment. */
export function buildBridge(dcn: DcnOracleSide, esm: EsmOracleSide, planDefects: readonly unknown[] = []): OracleBridge {
    const defects: string[] = [];
    if (planDefects.length > 0) defects.push(`the plan reports ${planDefects.length} defect(s)`);

    const byName = new Map<string, string[]>();
    for (const info of dcn.model.model.instances.values()) byName.set(info.name, [...(byName.get(info.name) ?? []), info.id]);
    const instanceByName = new Map<string, string>();
    for (const [name, ids] of byName) {
        if (ids.length === 1) instanceByName.set(name, ids[0]);
        else defects.push(`the DCN name '${name}' is not unique (${ids.length} instances)`);
    }
    const resolve = (name: string | null, where: string): string | null => {
        if (name === null) { defects.push(`${where}: no object`); return null; }
        const id = instanceByName.get(name);
        if (id === undefined && !byName.has(name)) defects.push(`${where}: the object '${name}' is no DCN instance`);
        return id ?? null;
    };

    const v = esm.view;
    const objects = v.objects();
    const nameOf = (id: string): string => first(v.values(id, 'name')) ?? v.nameOf(id) ?? id;
    const machines: BridgeMachine[] = [];
    const states = new Map<string, BridgeState>();
    const pairOf = (id: string): BridgePair => ({ object: first(v.values(id, 'object')) ?? '', viewpoint: first(v.values(id, 'viewpoint')) });
    const partOf = (id: string): BridgePart => ({ ...pairOf(id), classes: first(v.values(id, 'classes')) ?? '', reason: first(v.values(id, 'reason')) });
    for (const id of objects) {
        if (v.classOf(id) !== 'Machine') continue;
        const pairIds = v.values(id, 'pairs').map(String);
        const m: BridgeMachine = {
            id, name: nameOf(id), object: first(v.values(id, 'object')) ?? '', viewpoint: first(v.values(id, 'viewpoint')),
            states: v.values(id, 'states').map(String),
            ...(pairIds.length > 0 ? { pairs: pairIds.map(pairOf) } : {}),
        };
        resolve(m.object || null, `machine ${m.name}`);
        for (const p of m.pairs ?? []) if (p.object !== m.object) resolve(p.object || null, `machine ${m.name}`);
        machines.push(m);
        for (const s of m.states) {
            const kind = v.classOf(s) ?? '?';
            const partIds = v.values(s, 'parts').map(String);
            states.set(s, {
                id: s, machine: id, classes: first(v.values(s, 'classes')) ?? '', kind, reason: kind === 'Halting' ? first(v.values(s, 'reason')) : null,
                ...(partIds.length > 0 ? { parts: partIds.map(partOf) } : {}),
            });
        }
    }
    const variables: BridgeVariable[] = [];
    for (const id of objects) {
        if (v.classOf(id) !== 'Variable') continue;
        const name = nameOf(id);
        const object = first(v.values(id, 'object')) ?? '';
        const feature = first(v.values(id, 'feature')) ?? '';
        if (!feature) defects.push(`variable ${name}: no feature`);
        variables.push({ name, object, feature, instance: resolve(object || null, `variable ${name}`) });
    }
    const entryOf = new Map<string, string>();
    for (const id of objects) {
        if (v.classOf(id) !== 'Transition') continue;
        const entry = first(v.values(id, 'dcnEntry'));
        if (entry === null) defects.push(`transition ${nameOf(id)}: no dcnEntry`);
        else entryOf.set(id, entry);
    }

    // Every DCN input that some entry is pressed by maps to the one ESM event of the transitions of its entries
    // (P-2026-12-01-1451): an operation to `<object>_<operation>`, `dcn-tick` to `tick`; ε is no event.
    const inputOfEntry = new Map<string, string>();
    const dcnTriggers = new Map(dcn.model.model.compiled.net.transitions.map(t => [t.id, t.triggers] as const));
    for (const id of dcn.model.model.compiled.entries.keys()) {
        const input = dcn.model.redefines.get(id) ?? dcnTriggers.get(id)?.[0];
        if (input !== undefined) inputOfEntry.set(id, input);
    }
    const eventsOf = new Map<string, Set<string | null>>();
    for (const input of inputOfEntry.values()) if (!eventsOf.has(input)) eventsOf.set(input, new Set());
    for (const t of esm.run.net.transitions) {
        const entry = netEntryOf(entryOf, t);
        const input = entry === null ? undefined : inputOfEntry.get(entry);
        if (input === undefined) continue;
        for (const e of t.triggers.length > 0 ? t.triggers : [null]) eventsOf.get(input)!.add(e);
    }
    const eventOf = new Map<string, string>();
    for (const [input, events] of eventsOf) {
        const list = [...events];
        if (list.length === 1 && list[0] !== null) eventOf.set(input, list[0]);
        else if (list.length === 0) defects.push(`the DCN input ${input} maps to no ESM event`);
        else if (list.length === 1) defects.push(`the DCN input ${input} maps to no ESM event (ε)`);
        else defects.push(`the DCN input ${input} maps to ${list.length} ESM events (${list.map(e => e ?? 'ε').sort().join(', ')})`);
    }

    // Every (object, viewpoint) with classes has one machine, and back.
    const pairs = new Map<string, number>();
    for (const m of machines) {
        for (const p of m.pairs ?? [m]) if (p.viewpoint !== null) pairs.set(`${p.object}/${p.viewpoint}`, (pairs.get(`${p.object}/${p.viewpoint}`) ?? 0) + 1);
    }
    const dcnPairs = new Set<string>();
    for (const info of dcn.model.model.instances.values()) {
        for (const [vp, dcs] of info.viewpoints) if (dcs.size > 0) dcnPairs.add(`${info.name}/${vp}`);
    }
    for (const p of dcnPairs) {
        const k = pairs.get(p) ?? 0;
        if (k !== 1) defects.push(`the DCN pair ${p} has ${k} machine(s)`);
    }
    for (const p of pairs.keys()) if (!dcnPairs.has(p)) defects.push(`the machine pair ${p} is no DCN (object, viewpoint)`);

    // Every DCN slot a body writes mirrored by one Variable; the others are constants, checked at every configuration.
    const lhs: string[] = [];
    for (const e of dcn.model.model.compiled.entries.values()) for (const b of e.body) if (b.includes(':=')) lhs.push(b.slice(0, b.indexOf(':=')));
    const mirrored = new Set(variables.filter(x => x.instance !== null).map(x => `${x.instance}\u0000${x.feature}`));
    const constants: Array<{ instance: string; feature: string; name: string }> = [];
    for (const [instance, attrs] of dcn.run.config.state.attrs) {
        for (const feature of attrs.keys()) {
            if (mirrored.has(`${instance}\u0000${feature}`)) continue;
            const name = `${dcn.model.model.instances.get(instance)?.name ?? instance}.${feature}`;
            if (lhs.some(t => mentions(t, feature))) defects.push(`the DCN slot ${name} has no Variable`);
            else constants.push({ instance, feature, name });
        }
    }
    return { machines, states, variables, entryOf, instanceByName, defects, constants, eventOf };
}

/** A net transition's entry: its own id's, else that of the first Transition object it was compiled from. */
function netEntryOf(entryOf: ReadonlyMap<string, string>, t: { readonly id: string; readonly origin?: readonly string[] } | undefined): string | null {
    if (t === undefined) return null;
    const own = entryOf.get(t.id);
    if (own !== undefined) return own;
    for (const o of t.origin ?? []) {
        const e = entryOf.get(o);
        if (e !== undefined) return e;
    }
    return null;
}

/** A GeneratedView over a raw idlookup (the shape of the app's store): `objectIds` the generated model's objects. */
export function generatedViewOf(lookup: Record<string, any>, objectIds: readonly string[]): GeneratedView {
    return {
        objects: () => objectIds,
        classOf: id => lookup[lookup[id]?.instanceof]?.name,
        values: (id, feature) => {
            for (const valueId of lookup[id]?.features ?? []) {
                const slot = lookup[valueId];
                if (slot?.name !== feature) continue;
                return (Array.isArray(slot.values) ? slot.values : []).filter((x: unknown) => x !== null && x !== undefined && x !== '');
            }
            return [];
        },
        nameOf: id => lookup[id]?.name,
    };
}

// ── observations ─────────────────────────────────────────────────────────────

export type DivergenceKind = 'enabled' | 'image' | 'kind' | 'halt' | 'class' | 'slot' | 'event';

/** A DCN step: the input pressed and the entry chosen (the candidate's transition id). */
export interface DcnChoice {
    readonly input: string | null;
    readonly entry: string;
}

export interface OracleDivergence {
    readonly kind: DivergenceKind;
    /** The step it was found at: 0 is the initial configuration, n the configuration after the n-th step. */
    readonly step: number;
    readonly seed?: number;
    /** The DCN choice of the step; `null` for a divergence found before any step of the configuration. */
    readonly choice: DcnChoice | null;
    /** An `event` divergence: the DCN input it is about (`null` for ε, or an ESM event no input stands for). */
    readonly input?: string | null;
    readonly cause: string;
    readonly dcn: unknown;
    readonly esm: unknown;
}

export type OracleFinding = Omit<OracleDivergence, 'step' | 'seed' | 'choice'>;

export interface ProductState {
    readonly dcn: SimState;
    readonly esm: SimState;
}

export interface EsmStep { readonly event: string | null; readonly transition: string; readonly entry: string | null }

function valueKey(v: unknown): string {
    if (v === undefined) return 'undefined';
    if (typeof v === 'string') return JSON.stringify(v);
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    try {
        return JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? `${x}n` : x));
    } catch {
        return String(v);
    }
}
const plain = (v: unknown): unknown => (v === undefined ? null : typeof v === 'object' && v !== null ? valueKey(v) : v);

/** mulberry32: the walks' draws, so a seed gives the same walk on any machine. */
export function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// ── reports ──────────────────────────────────────────────────────────────────

export interface WalkResult {
    readonly seed: number;
    readonly steps: number;
    readonly end: 'halt' | 'deadlock' | 'max' | 'divergence';
    readonly halt: string | null;
}

export interface WalksReport {
    readonly seeds: readonly number[];
    readonly maxSteps: number;
    readonly walks: number;
    readonly steps: number;
    readonly halts: Readonly<Record<string, number>>;
    readonly haltsByReason: Readonly<Record<string, number>>;
    readonly deadlocks: number;
    readonly maxed: number;
    readonly entriesTaken: number;
    readonly divergences: number;
    readonly firstDivergences: readonly OracleDivergence[];
    readonly seconds: number;
    readonly perWalk: readonly WalkResult[];
    /** Set when the walks did not run (P-2026-12-02-1000): no seed was walked, `walks` and `perWalk` are empty. */
    readonly skipped?: OracleSkip;
}

export interface ReductionSlot {
    /** The DCN object's name. */
    readonly object: string;
    readonly feature: string;
}

export interface ReductionCheck {
    readonly slots: readonly ReductionSlot[];
    /** No text reads a dropped slot, every invariant was readable, and the control saw reads. */
    readonly held: boolean;
    readonly texts: number;
    /** Texts that mention a slot the reduction keeps: the scan's positive control, > 0 when it works. */
    readonly controlHits: number;
    readonly reads: ReadonlyArray<{ readonly where: string; readonly slot: string }>;
    readonly unreadable: readonly string[];
}

export interface BfsCaps {
    readonly maxStates?: number;
    readonly maxEdges?: number;
    readonly maxSeconds?: number;
    readonly maxDepth?: number;
    /** The slots the reduction drops from the state keys; none: the product itself. */
    readonly reduction?: readonly ReductionSlot[];
    /** Stop at the first divergence (default true). */
    readonly stopAtFirst?: boolean;
}

export interface BfsReport {
    readonly states: number;
    readonly edges: number;
    readonly haltingEdges: number;
    readonly halts: Readonly<Record<string, number>>;
    readonly deadlocks: number;
    readonly depth: number;
    readonly frontier: number;
    readonly exhausted: boolean;
    readonly cut: 'states' | 'edges' | 'seconds' | 'depth' | 'divergence' | null;
    readonly seconds: number;
    readonly reduction: ReductionCheck | null;
    readonly divergences: number;
    readonly firstDivergences: readonly OracleDivergence[];
    /** Set when the BFS did not run (P-2026-12-02-1000): 0 states, not exhausted, `cut` null. */
    readonly skipped?: OracleSkip;
}

export interface ReplayReport {
    readonly steps: number;
    readonly end: WalkResult['end'];
    readonly divergences: readonly OracleDivergence[];
    /** Set when the replay did not run (P-2026-12-02-1000): 0 steps, `end` is then meaningless. */
    readonly skipped?: OracleSkip;
}

export interface OracleReport {
    readonly model: string;
    readonly context: string;
    readonly certified: boolean;
    readonly bridge: { readonly machines: number; readonly states: number; readonly variables: number; readonly transitions: number; readonly defects: readonly string[]; readonly constants?: readonly string[]; readonly planDefects?: readonly unknown[] };
    readonly walks: WalksReport | null;
    readonly bfs: BfsReport | null;
    readonly replay: ReplayReport | null;
}

export interface LockstepResult {
    readonly kind: StepOutcome['kind'];
    readonly next: ProductState | null;
    /** The DCN halt's key, `kind object/viewpoint` or `domain object.feature`; `null` unless both halted. */
    readonly halt: string | null;
    readonly haltKind: string | null;
    readonly divergence: OracleFinding | null;
}

export interface Oracle {
    readonly bridge: OracleBridge;
    readonly initial: ProductState;
    /** The divergence of a configuration, its classifications and variables; `null` when they agree. */
    observe(pair: ProductState): OracleFinding | null;
    /** The enabled steps of a configuration, the DCN ones sorted, and the divergence of the two sets. */
    enabled(pair: ProductState): { readonly dcn: readonly DcnChoice[]; readonly esm: ReadonlyMap<string, EsmStep>; readonly divergence: OracleFinding | null };
    /** One step of both nuclei, given the DCN choice; its ESM image is the enabled transition of that entry. */
    lockstep(pair: ProductState, choice: DcnChoice): LockstepResult;
    /** A fixed DCN scenario from Reset: the entries in order, each the candidate of that entry. */
    replay(entries: readonly string[], mode?: OracleModeOptions): ReplayReport;
    walks(seeds: readonly number[], maxSteps: number, mode?: OracleModeOptions): WalksReport;
    bfs(caps?: BfsCaps, mode?: OracleModeOptions): BfsReport;
    /** The reduction's mechanical check alone. */
    checkReduction(slots: readonly ReductionSlot[]): ReductionCheck;
    report(parts: { walks?: WalksReport; bfs?: BfsReport; replay?: ReplayReport }): OracleReport;
}

const KEEP_DIVERGENCES = 20;

type WalkEnd = { steps: number; end: WalkResult['end']; halt: string | null; haltKind: string | null; divergence: OracleDivergence | null; taken: string[] };

// ── the oracle ───────────────────────────────────────────────────────────────

/** The oracle over two started runs: see the module comment. */
export function createOracle(dcn: DcnOracleSide, esm: EsmOracleSide, options: OracleOptions): Oracle {
    const bridge = buildBridge(dcn, esm, options.planDefects);
    const planDefects = options.planDefects ?? [];
    /** D4 (P-2026-12-02-1000): a plan with defects is not walked unless the call is forced. */
    const skip = (mode?: OracleModeOptions): boolean => planDefects.length > 0 && mode?.force !== true;
    const esmNet = esm.run.net;
    const globals = esmNet.modelId;
    const instName = (id: string): string => dcn.model.model.instances.get(id)?.name ?? id;
    /** Every (object, viewpoint) to its machine: a product machine under each of its pairs (R-DCN-72). */
    const machineOf = new Map(bridge.machines.flatMap(m => (m.pairs ?? [m]).map(p => [`${p.object}/${p.viewpoint}`, m] as const)));
    /** The classes of a state for one pair: its part's for a product state, its own otherwise; `null` with no such part. */
    const classesFor = (s: BridgeState, object: string, viewpoint: string): string | null =>
        s.parts === undefined ? s.classes : s.parts.find(x => x.object === object && x.viewpoint === viewpoint)?.classes ?? null;
    const variableBySlot = new Map(bridge.variables.map(x => [`${x.object}.${x.feature}`, x] as const));
    const variableByName = new Map(bridge.variables.map(x => [x.name, x] as const));
    const netTransitions = new Map(esmNet.transitions.map(t => [t.id, t] as const));

    /** A net transition's entry: its own id's, else that of the first Transition object it was compiled from. */
    const entryOfTransition = (id: string): string | null => netEntryOf(bridge.entryOf, netTransitions.get(id) ?? { id });
    /** The ESM event a DCN input stands for: ε for ε, `undefined` when the bridge has none (a defect). */
    const eventOfInput = (input: string | null): string | null | undefined => (input === null ? null : bridge.eventOf?.get(input));

    const dcnCandidates = (state: SimState, event: string | null): CandidateSet => dcn.nucleus.candidates({ state, event }, dcn.run.guards);
    const esmCandidates = (state: SimState, event: string | null): CandidateSet => netCandidates(esmNet, { state, event }, esm.run.guards);
    const dcnStep = (state: SimState, c: DcnChoice): StepOutcome =>
        dcn.nucleus.step({ state, event: c.input }, c.entry, dcn.run.guards, dcn.run.actions, dcn.run.derived);
    const esmStep = (state: SimState, s: EsmStep): StepOutcome => {
        const cfg = { state, event: s.event };
        return esm.run.nucleus
            ? esm.run.nucleus.step(cfg, s.transition, esm.run.guards, esm.run.actions, esm.run.derived)
            : netStep(esmNet, cfg, s.transition, esm.run.guards, esm.run.actions, esm.run.derived);
    };
    const dcnInputs: Array<string | null> = [null, ...dcn.run.alphabet];
    const esmInputs: Array<string | null> = [null, ...esm.run.alphabet];

    function enabled(pair: ProductState) {
        const dcnSteps: DcnChoice[] = [];
        for (const input of dcnInputs) for (const c of dcnCandidates(pair.dcn, input).candidates) dcnSteps.push({ input, entry: c.transition });
        dcnSteps.sort((a, b) => (a.entry < b.entry ? -1 : a.entry > b.entry ? 1 : String(a.input) < String(b.input) ? -1 : 1));
        const esmSteps = new Map<string, EsmStep>();
        let divergence: OracleFinding | null = null;
        const esmAll: EsmStep[] = [];
        for (const event of esmInputs) {
            for (const c of esmCandidates(pair.esm, event).candidates) esmAll.push({ event, transition: c.transition, entry: entryOfTransition(c.transition) });
        }
        const dcnEntries = dcnSteps.map(x => x.entry);
        const esmEntries = esmAll.map(x => x.entry ?? `<no dcnEntry: ${x.transition}>`).sort();
        for (const s of esmAll) {
            if (s.entry === null) continue;
            if (esmSteps.has(s.entry)) {
                divergence ??= { kind: 'image', cause: `the entry ${s.entry} has two ESM images`, dcn: s.entry, esm: [esmSteps.get(s.entry)!.transition, s.transition] };
            } else esmSteps.set(s.entry, s);
        }
        const dupDcn = dcnEntries.find((e, i) => dcnEntries.indexOf(e) !== i);
        if (dupDcn !== undefined) divergence ??= { kind: 'image', cause: `the DCN entry ${dupDcn} is enabled under two inputs`, dcn: dcnSteps.filter(x => x.entry === dupDcn), esm: null };
        if (dcnEntries.join('\u0000') !== esmEntries.join('\u0000')) {
            const missing = dcnEntries.filter(e => !esmEntries.includes(e));
            const extra = esmEntries.filter(e => !dcnEntries.includes(e));
            const parts = [missing.length ? `no ESM image for ${missing.join(', ')}` : '', extra.length ? `no DCN step for ${extra.join(', ')}` : ''].filter(Boolean);
            divergence ??= { kind: 'enabled', cause: `enabled sets differ: ${parts.join('; ') || 'multiplicities'}`, dcn: dcnEntries, esm: esmEntries };
        }
        // Per input: the DCN candidates and the ESM transitions enabled by its event, one to one (P-2026-12-01-1451).
        if (divergence === null) divergence = eventDivergence(dcnSteps, esmAll);
        return { dcn: dcnSteps, esm: esmSteps, divergence };
    }

    function eventDivergence(dcnSteps: readonly DcnChoice[], esmAll: readonly EsmStep[]): OracleFinding | null {
        const esmByEvent = new Map<string | null, string[]>();
        for (const s of esmAll) {
            const list = esmByEvent.get(s.event) ?? [];
            list.push(s.entry ?? `<no dcnEntry: ${s.transition}>`);
            esmByEvent.set(s.event, list);
        }
        const mapped = new Set<string | null>();
        for (const input of dcnInputs) {
            const event = eventOfInput(input);
            if (event !== undefined) mapped.add(event);
            const want = dcnSteps.filter(x => x.input === input).map(x => x.entry).sort();
            const got = event === undefined ? [] : [...(esmByEvent.get(event) ?? [])].sort();
            if (want.join('\u0000') === got.join('\u0000')) continue;
            const shown = event === undefined ? 'no event' : event ?? 'ε';
            return {
                kind: 'event', input,
                cause: `input ${input ?? 'ε'} (ESM event ${shown}): dcn enables [${want.join(', ')}], esm enables [${got.join(', ')}]`,
                dcn: { input, event: event ?? null, entries: want }, esm: { event: event ?? null, entries: got },
            };
        }
        for (const [event, entries] of esmByEvent) {
            if (mapped.has(event)) continue;
            return {
                kind: 'event', input: null,
                cause: `ESM event ${event ?? 'ε'} stands for no DCN input, and enables [${[...entries].sort().join(', ')}]`,
                dcn: null, esm: { event, entries: [...entries].sort() },
            };
        }
        return null;
    }

    function observe(pair: ProductState): OracleFinding | null {
        const classes = dcn.nucleus.classify(pair.dcn).classes;
        for (const [instance, byVp] of classes) {
            for (const [vp, active] of byVp) {
                const machine = machineOf.get(`${instName(instance)}/${vp}`);
                const want = [...active].sort().join('_');
                if (!machine) return { kind: 'class', cause: `no machine for ${instName(instance)}/${vp}`, dcn: want, esm: null };
                const marked = machine.states.filter(s => (pair.esm.marking.get(s) ?? 0) !== 0);
                const got = marked.length === 1 ? classesFor(bridge.states.get(marked[0])!, instName(instance), vp) : null;
                if (got !== want) {
                    const shown = got !== null ? `'${got}'` : marked.length === 1 ? `no part for the pair` : `${marked.length} marked states`;
                    return {
                        kind: 'class', cause: `classification ${instName(instance)}/${vp}: dcn '${want}', esm ${shown}`,
                        dcn: want, esm: got ?? marked,
                    };
                }
            }
        }
        const values = pair.esm.attrs.get(globals);
        for (const x of bridge.variables) {
            const d = x.instance === null ? undefined : pair.dcn.attrs.get(x.instance)?.get(x.feature);
            const e = values?.get(x.name);
            if (valueKey(d) !== valueKey(e)) return { kind: 'slot', cause: `slot ${x.name}: ${valueKey(d)} vs ${valueKey(e)}`, dcn: plain(d), esm: plain(e) };
        }
        for (const c of bridge.constants ?? []) {
            const now = pair.dcn.attrs.get(c.instance)?.get(c.feature);
            const was = dcn.run.config.state.attrs.get(c.instance)?.get(c.feature);
            if (valueKey(now) !== valueKey(was)) return { kind: 'slot', cause: `unmirrored slot ${c.name} changed: ${valueKey(was)} to ${valueKey(now)}`, dcn: plain(now), esm: null };
        }
        return null;
    }

    const dcnHaltKey = (r: HaltReason): string =>
        r.kind === 'unclassified' || r.kind === 'ambiguous' ? `${r.kind} ${instName(r.element)}/${r.viewpoint}`
            : r.kind === 'domain' ? `domain ${instName(r.element)}.${r.attr}` : r.kind;
    const esmHaltKey = (r: HaltReason): string => {
        if (r.kind === 'halting') {
            const s = bridge.states.get(r.place);
            const m = s ? bridge.machines.find(x => x.id === s.machine) : undefined;
            const part = s?.parts?.find(x => x.reason !== null);
            if (s && m && part) return `${part.reason} ${part.object}/${part.viewpoint}`;
            return s && m ? `${s.reason ?? 'halting'} ${m.object}/${m.viewpoint}` : `halting ${r.place}`;
        }
        if (r.kind === 'domain' && r.element === globals) {
            const x = variableByName.get(r.attr);
            return x ? `domain ${x.object}.${x.feature}` : `domain ${r.attr}`;
        }
        return r.kind;
    };
    const outcomeText = (o: StepOutcome): string => {
        if (o.kind !== 'halted') return o.kind;
        const detail = (o.reason as { detail?: string }).detail;
        return `halted ${o.reason.kind}${detail ? `: ${detail}` : ''}`;
    };

    function lockstep(pair: ProductState, choice: DcnChoice): LockstepResult {
        const image = enabled(pair).esm.get(choice.entry);
        if (!image) return { kind: 'inadmissible', next: null, halt: null, haltKind: null, divergence: { kind: 'image', cause: `no ESM image for ${choice.entry}`, dcn: choice.entry, esm: null } };
        const want = eventOfInput(choice.input);
        if (image.event !== want) {
            const cause = `step ${choice.entry} on input ${choice.input ?? 'ε'}: dcn event ${want === undefined ? 'none' : want ?? 'ε'}, esm event ${image.event ?? 'ε'} (${image.transition})`;
            return { kind: 'inadmissible', next: null, halt: null, haltKind: null, divergence: { kind: 'event', input: choice.input, cause, dcn: want ?? null, esm: image.event } };
        }
        const d = dcnStep(pair.dcn, choice);
        const e = esmStep(pair.esm, image);
        if (d.kind !== e.kind) {
            return { kind: d.kind, next: null, halt: null, haltKind: null, divergence: { kind: 'kind', cause: `outcome: dcn ${outcomeText(d)}, esm ${outcomeText(e)}`, dcn: outcomeText(d), esm: outcomeText(e) } };
        }
        if (d.kind === 'halted' && e.kind === 'halted') {
            const dk = dcnHaltKey(d.reason);
            const ek = esmHaltKey(e.reason);
            const divergence: OracleFinding | null = dk === ek ? null : { kind: 'halt', cause: `halt reason: dcn ${dk}, esm ${ek}`, dcn: dk, esm: ek };
            return { kind: 'halted', next: null, halt: dk, haltKind: d.reason.kind, divergence };
        }
        if (d.kind === 'inadmissible' || e.kind === 'inadmissible') return { kind: d.kind, next: null, halt: null, haltKind: null, divergence: null };
        const next = { dcn: d.next.state, esm: e.next.state };
        return { kind: d.kind, next, halt: null, haltKind: null, divergence: observe(next) };
    }

    const initial: ProductState = { dcn: dcn.run.config.state, esm: esm.run.config.state };
    const at = (f: OracleFinding, step: number, choice: DcnChoice | null, seed?: number): OracleDivergence =>
        ({ ...f, step, choice, ...(seed === undefined ? {} : { seed }) });

    /** One walk from Reset: `pick` chooses among the enabled DCN steps, `null` when there is none, `'end'` to stop. */
    function walk(pick: (steps: readonly DcnChoice[], n: number) => DcnChoice | null | 'end', maxSteps: number, seed?: number): WalkEnd {
        const end = (steps: number, kind: WalkResult['end'], rest: Partial<WalkEnd> = {}): WalkEnd =>
            ({ steps, end: kind, halt: null, haltKind: null, divergence: null, taken, ...rest });
        const taken: string[] = [];
        let pair = initial;
        const atStart = observe(pair);
        if (atStart) return end(0, 'divergence', { divergence: at(atStart, 0, null, seed) });
        for (let n = 0; n < maxSteps; n++) {
            const en = enabled(pair);
            if (en.divergence) return end(n, 'divergence', { divergence: at(en.divergence, n, null, seed) });
            const choice = pick(en.dcn, n);
            if (choice === 'end') return end(n, 'max');
            if (choice === null) return end(n, 'deadlock');
            taken.push(choice.entry);
            const r = lockstep(pair, choice);
            if (r.divergence) return end(n + 1, 'divergence', { divergence: at(r.divergence, n + 1, choice, seed) });
            if (r.kind === 'halted') return end(n + 1, 'halt', { halt: r.halt, haltKind: r.haltKind });
            if (r.next === null) return end(n + 1, 'deadlock');
            pair = r.next;
        }
        return end(maxSteps, 'max');
    }

    function replay(entries: readonly string[], mode?: OracleModeOptions): ReplayReport {
        if (skip(mode)) return { steps: 0, end: 'max', divergences: [], skipped: 'plan defects' };
        const w = walk((steps, n) => {
            if (n >= entries.length) return 'end';
            return steps.find(s => s.entry === entries[n]) ?? { input: entries[n], entry: entries[n] };
        }, entries.length);
        return { steps: w.steps, end: w.end, divergences: w.divergence ? [w.divergence] : [] };
    }

    function walks(seeds: readonly number[], maxSteps: number, mode?: OracleModeOptions): WalksReport {
        if (skip(mode)) {
            return {
                seeds: [...seeds], maxSteps, walks: 0, steps: 0, halts: {}, haltsByReason: {}, deadlocks: 0, maxed: 0,
                entriesTaken: 0, divergences: 0, firstDivergences: [], seconds: 0, perWalk: [], skipped: 'plan defects',
            };
        }
        const t0 = Date.now();
        const perWalk: WalkResult[] = [];
        const halts: Record<string, number> = {};
        const haltsByReason: Record<string, number> = {};
        const entries = new Set<string>();
        const found: OracleDivergence[] = [];
        let divergences = 0;
        let steps = 0;
        for (const seed of seeds) {
            const rng = mulberry32(seed);
            const w = walk(list => (list.length === 0 ? null : list[Math.floor(rng() * list.length)]), maxSteps, seed);
            steps += w.steps;
            for (const e of w.taken) entries.add(e);
            if (w.halt !== null && w.haltKind !== null) {
                halts[w.haltKind] = (halts[w.haltKind] ?? 0) + 1;
                haltsByReason[w.halt] = (haltsByReason[w.halt] ?? 0) + 1;
            }
            if (w.divergence) {
                divergences++;
                if (found.length < KEEP_DIVERGENCES) found.push(w.divergence);
            }
            perWalk.push({ seed, steps: w.steps, end: w.end, halt: w.halt });
        }
        return {
            seeds: [...seeds], maxSteps, walks: seeds.length, steps, halts, haltsByReason,
            deadlocks: perWalk.filter(w => w.end === 'deadlock').length, maxed: perWalk.filter(w => w.end === 'max').length,
            entriesTaken: entries.size, divergences, firstDivergences: found, seconds: (Date.now() - t0) / 1000, perWalk,
        };
    }

    function checkReduction(slots: readonly ReductionSlot[]): ReductionCheck {
        const texts: Array<{ where: string; text: string }> = [];
        const unreadable: string[] = [];
        // An effect's target is written, not read: only its right-hand side is scanned.
        const rhs = (body: string): string => {
            const i = body.indexOf(':=');
            return i < 0 ? body : body.slice(i + 2);
        };
        for (const info of dcn.model.model.instances.values()) {
            for (const [vp, dcs] of info.viewpoints) {
                for (const dc of dcs.values()) {
                    if (dc.invariant === null) { unreadable.push(`invariant ${info.name}/${vp}/${dc.name}: ${dc.problem ?? 'none'}`); continue; }
                    try {
                        texts.push({ where: `invariant ${vp}.${dc.name}`, text: printJjel(dc.invariant) });
                    } catch (e) {
                        unreadable.push(`invariant ${info.name}/${vp}/${dc.name}: ${(e as Error).message}`);
                    }
                }
            }
        }
        for (const e of dcn.model.model.compiled.entries.values()) {
            if (e.guard.precondition) texts.push({ where: `pre ${e.id}`, text: e.guard.precondition });
            for (const b of e.body) texts.push({ where: `body ${e.id}`, text: rhs(b) });
        }
        for (const c of dcn.coherence ?? []) texts.push({ where: 'coherence', text: c });
        for (const id of esm.view.objects()) {
            if (esm.view.classOf(id) !== 'Transition') continue;
            for (const g of esm.view.values(id, 'guard')) texts.push({ where: `guard ${id}`, text: String(g) });
            for (const a of esm.view.values(id, 'effect')) texts.push({ where: `effect ${id}`, text: rhs(String(a)) });
        }
        const word = (name: string) => new RegExp(`(^|[^A-Za-z0-9_])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z0-9_])`);
        const dropped = new Set(slots.map(s => `${s.object}.${s.feature}`));
        const droppedFeatures = new Set(slots.map(s => s.feature));
        const droppedNames = slots.flatMap(s => [s.feature, variableBySlot.get(`${s.object}.${s.feature}`)?.name].filter((x): x is string => !!x));
        // The control: a kept slot's Variable name, and its feature name unless a dropped slot shares it.
        const kept = bridge.variables.filter(x => !dropped.has(`${x.object}.${x.feature}`))
            .flatMap(x => (droppedFeatures.has(x.feature) ? [x.name] : [x.feature, x.name]));
        const droppedRe = droppedNames.map(n => [n, word(n)] as const);
        const keptRe = kept.map(word);
        const reads: Array<{ where: string; slot: string }> = [];
        let controlHits = 0;
        for (const t of texts) {
            for (const [n, re] of droppedRe) if (re.test(t.text)) reads.push({ where: t.where, slot: n });
            if (keptRe.some(re => re.test(t.text))) controlHits++;
        }
        for (const s of slots) if (!variableBySlot.has(`${s.object}.${s.feature}`)) unreadable.push(`${s.object}.${s.feature}: no Variable`);
        return { slots: [...slots], held: reads.length === 0 && unreadable.length === 0 && controlHits > 0, texts: texts.length, controlHits, reads, unreadable };
    }

    function bfs(caps: BfsCaps = {}, mode?: OracleModeOptions): BfsReport {
        if (skip(mode)) {
            return {
                states: 0, edges: 0, haltingEdges: 0, halts: {}, deadlocks: 0, depth: 0, frontier: 0, exhausted: false, cut: null,
                seconds: 0, reduction: null, divergences: 0, firstDivergences: [], skipped: 'plan defects',
            };
        }
        const t0 = Date.now();
        const slots = caps.reduction ?? [];
        const reduction = slots.length > 0 ? checkReduction(slots) : null;
        const dropDcn = new Set(slots.map(s => `${bridge.instanceByName.get(s.object) ?? s.object}\u0000${s.feature}`));
        const dropEsm = new Set(slots.map(s => variableBySlot.get(`${s.object}.${s.feature}`)?.name).filter((x): x is string => !!x));
        const attrsKey = (attrs: SimState['attrs'], drop: (el: string, attr: string) => boolean): string => {
            const out: string[] = [];
            for (const el of [...attrs.keys()].sort()) {
                const m = attrs.get(el)!;
                for (const a of [...m.keys()].sort()) if (!drop(el, a)) out.push(`${el}.${a}=${valueKey(m.get(a))}`);
            }
            return out.join(',');
        };
        const markingKey = (s: SimState): string => [...s.marking].filter(([, k]) => k !== 0).map(([p, k]) => `${p}:${k}`).sort().join(',');
        const keyOf = (p: ProductState): string =>
            `${markingKey(p.dcn)}|${attrsKey(p.dcn.attrs, (el, a) => dropDcn.has(`${el}\u0000${a}`))}#${markingKey(p.esm)}|${attrsKey(p.esm.attrs, (el, a) => el === globals && dropEsm.has(a))}`;

        const stopAtFirst = caps.stopAtFirst ?? true;
        const seen = new Set<string>();
        const found: OracleDivergence[] = [];
        const halts: Record<string, number> = {};
        let divergences = 0;
        let edges = 0;
        let haltingEdges = 0;
        let deadlocks = 0;
        let depth = 0;
        let cut: BfsReport['cut'] = null;
        const record = (d: OracleDivergence) => { divergences++; if (found.length < KEEP_DIVERGENCES) found.push(d); };

        const start = observe(initial);
        if (start) record(at(start, 0, null));
        let frontier: ProductState[] = [];
        if (start && stopAtFirst) cut = 'divergence';
        else { seen.add(keyOf(initial)); frontier = [initial]; }
        let level = 0;
        outer: while (frontier.length > 0) {
            if (caps.maxDepth !== undefined && level >= caps.maxDepth) { cut = 'depth'; break; }
            const next: ProductState[] = [];
            for (let i = 0; i < frontier.length; i++) {
                const rest = () => [...frontier.slice(i + 1), ...next];
                if (caps.maxSeconds !== undefined && (Date.now() - t0) / 1000 > caps.maxSeconds) { cut = 'seconds'; frontier = [frontier[i], ...rest()]; break outer; }
                const pair = frontier[i];
                const en = enabled(pair);
                if (en.divergence) {
                    record(at(en.divergence, level, null));
                    if (stopAtFirst) { cut = 'divergence'; frontier = rest(); break outer; }
                    continue;
                }
                if (en.dcn.length === 0) deadlocks++;
                for (const choice of en.dcn) {
                    edges++;
                    const r = lockstep(pair, choice);
                    if (r.divergence) {
                        record(at(r.divergence, level + 1, choice));
                        if (stopAtFirst) { cut = 'divergence'; frontier = rest(); break outer; }
                        continue;
                    }
                    if (r.kind === 'halted') {
                        haltingEdges++;
                        if (r.haltKind !== null) halts[r.haltKind] = (halts[r.haltKind] ?? 0) + 1;
                        continue;
                    }
                    if (r.next === null) continue;
                    const k = keyOf(r.next);
                    if (seen.has(k)) continue;
                    seen.add(k);
                    next.push(r.next);
                    depth = Math.max(depth, level + 1);
                }
                if (caps.maxStates !== undefined && seen.size >= caps.maxStates) { cut = 'states'; frontier = rest(); break outer; }
                if (caps.maxEdges !== undefined && edges >= caps.maxEdges) { cut = 'edges'; frontier = rest(); break outer; }
            }
            frontier = next;
            level++;
        }
        return {
            states: seen.size, edges, haltingEdges, halts, deadlocks, depth, frontier: cut === null ? 0 : frontier.length,
            exhausted: cut === null, cut, seconds: (Date.now() - t0) / 1000, reduction, divergences, firstDivergences: found,
        };
    }

    function report(parts: { walks?: WalksReport; bfs?: BfsReport; replay?: ReplayReport }): OracleReport {
        const w = parts.walks ?? null;
        const b = parts.bfs ?? null;
        const r = parts.replay ?? null;
        const ran = w !== null || b !== null || r !== null;
        // A skipped mode (P-2026-12-02-1000) proved nothing: never certified, whatever else ran.
        const skipped = w?.skipped !== undefined || b?.skipped !== undefined || r?.skipped !== undefined;
        const certified = ran && !skipped && bridge.defects.length === 0
            && (w === null || w.divergences === 0)
            && (b === null || (b.divergences === 0 && (b.reduction === null || b.reduction.held)))
            && (r === null || r.divergences.length === 0);
        return {
            model: options.model, context: options.context, certified,
            bridge: { machines: bridge.machines.length, states: bridge.states.size, variables: bridge.variables.length, transitions: bridge.entryOf.size, defects: bridge.defects, constants: (bridge.constants ?? []).map(c => c.name), ...(planDefects.length > 0 ? { planDefects: [...planDefects] } : {}) },
            walks: w, bfs: b, replay: r,
        };
    }

    return { bridge, initial, observe, enabled, lockstep, replay, walks, bfs, checkReduction, report };
}
