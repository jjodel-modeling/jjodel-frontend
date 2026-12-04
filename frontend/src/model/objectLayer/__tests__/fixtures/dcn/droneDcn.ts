/**
 * The ranged drone as a DCN run, for the tests and the probe of front end C on the DCN nucleus (P-2026-12-04-1605).
 *
 * `loadDroneRun()` reads the committed export through `scripts/probe/dcn-drone-ranged-fixture.ts` and compiles it
 * as the app's DCN run does (simBridge `startDcnRun`): `compileDcn`, `readDcnModel`, `readDcnStep`, the coherence
 * constraints of the roles. `reduced: true` builds the reduced copy of the reachable-set test in memory: distance
 * 0..10, battery 0..20, battery starting at 15, and the two invariants that read 100 (Charging `< 100`, Ready
 * `== 100`) read 20, so that the drone still charges, takes off, flies and drains. The file on disk is never written.
 *
 * `reachable()` is the breadth-first search of `dcnNucleus` under Interleave over every event and every candidate.
 */

import { dcnInputOf } from '../../../../../components/editor-v2/problems/dcnToProblems';
import { compileDcn } from '../../../../simulation/dcn/dcnCompile';
import { compileDcnCoherence } from '../../../../simulation/dcn/dcnCoherence';
import type { DcnCompiledCoherence } from '../../../../simulation/dcn/dcnCoherence';
import { readDcnModel } from '../../../../simulation/dcn/dcnHandles';
import { dcnCoherenceFromRoles } from '../../../../simulation/dcn/dcnRoles';
import { readDcnStep } from '../../../../simulation/dcn/dcnStep';
import type { DcnNucleus, DcnStepModel } from '../../../../simulation/dcn/dcnStep';
import type { SimSnapshot } from '../../../../simulation/guardContext';
import type { SimState } from '../../../../simulation/netTypes';
import { readFileSync } from 'node:fs';
import lz from 'async-lz-string';
import { collectModelObjectIds } from '../../../../../components/editor-v2/sim/simBridge';
import { freezeSnapshot } from '../../../../simulation/guardContext';

/**
 * The loader of `scripts/probe/dcn-drone-ranged-fixture.ts`, copied: a probe is not imported from `src/` (its `.ts`
 * import paths fail the typecheck). Same file, same ranges, same planner input.
 */
export interface DroneScene { lookup: Record<string, any>; projectId: string; mmId: string; m1Id: string }

const DRONE_FILE = new URL('../../../../../../scripts/probe/fixtures/dcn-drone-objects.jjodel', import.meta.url);
const decompressFromUTF16: (s: string) => Promise<string> = (lz as any).decompressFromUTF16 ?? (lz as any).default?.decompressFromUTF16;

const DRONE_RANGES: ReadonlyArray<readonly [string, string, number, number]> = [
    ['Drone', 'distance', 0, 100], ['Drone', 'speed', 0, 15], ['Drone', 'power', -1, 15],
    ['WindSensor', 'speed', 0, 30], ['TempSensor', 'value', -20, 50], ['RainSensor', 'intensity', 0, 10],
];

async function loadDrone(): Promise<DroneScene> {
    const project = JSON.parse(readFileSync(DRONE_FILE, 'utf8'));
    const state = JSON.parse(await decompressFromUTF16(project.state));
    return { lookup: state.idlookup ?? state, projectId: project.id, mmId: project.metamodels[0], m1Id: project.models[0] };
}

function applyDroneRanges(s: DroneScene): Record<string, string> {
    const written: Record<string, string> = {};
    const props = collectModelObjectIds(s.lookup, s.m1Id).filter(id => s.lookup[s.lookup[id]?.instanceof]?.name === 'Property');
    for (const [cls, prop, min, max] of DRONE_RANGES) {
        const hits = props.filter(id => s.lookup[id].name === prop && s.lookup[s.lookup[s.lookup[id]?.father]?.father]?.name === cls);
        if (hits.length !== 1) throw new Error(`${cls}.${prop}: ${hits.length} Property objects`);
        write(s, slotOf(s, hits[0], 'rangeMin'), min);
        write(s, slotOf(s, hits[0], 'rangeMax'), max);
        written[`${cls}.${prop}`] = hits[0];
    }
    return written;
}

function upperFeature(lookup: Record<string, any>, mmId: string): string | undefined {
    const found = new Map<string, string>();
    for (const id in lookup) {
        const d = lookup[id];
        if (d?.className !== 'DAttribute' || d.name !== 'upper') continue;
        const owner = lookup[d.father];
        if (owner?.className !== 'DClass' || (owner.name !== 'MultiplicityElement' && owner.name !== 'Property')) continue;
        let m: any = owner;
        for (let depth = 0; m && m.className !== 'DModel' && depth < 40; depth++) m = lookup[m.father];
        if (m?.id === mmId && !found.has(owner.name)) found.set(owner.name, id);
    }
    return found.get('MultiplicityElement') ?? found.get('Property');
}

function snapshotOf(s: DroneScene): SimSnapshot {
    const h: Record<string, any> = {};
    for (const id of collectModelObjectIds(s.lookup, s.m1Id)) h[id] = { id, __type: 'Object', name: s.lookup[id]?.name ?? id };
    const rec: Record<string, any> = { instances: Object.values(h), classes: [] };
    for (const x of Object.values(h)) rec[x.name] = x;
    return freezeSnapshot(rec, { id: s.m1Id, name: String(s.lookup[s.m1Id]?.name ?? '') });
}

export interface DroneRun {
    readonly scene: DroneScene;
    readonly step: DcnStepModel;
    readonly snapshot: SimSnapshot;
    readonly coherence: DcnCompiledCoherence;
    readonly nameOf: (id: string) => string;
}

const slotOf = (s: DroneScene, objectId: string, feature: string): string => {
    const hits = (s.lookup[objectId]?.features ?? []).filter((v: string) => s.lookup[s.lookup[v]?.instanceof]?.name === feature);
    if (hits.length !== 1) throw new Error(`${s.lookup[objectId]?.name}.${feature}: ${hits.length} slots`);
    return hits[0];
};

const write = (s: DroneScene, slot: string, value: unknown): void => {
    s.lookup[slot] = { ...s.lookup[slot], values: [value] };
};

/** The reduced copy, written into `s` (see the module comment); throws when a slot is not where it is expected. */
export function reduceDrone(s: DroneScene, written: Record<string, string>): void {
    write(s, slotOf(s, written['Drone.distance'], 'rangeMax'), 10);
    const ids = Object.keys(s.lookup);
    const ranges = ids.filter(id => s.lookup[id]?.className === 'DValue' && s.lookup[s.lookup[id].father]?.name === 'battery'
        && s.lookup[s.lookup[id].instanceof]?.name === 'rangeMax');
    if (ranges.length !== 1) throw new Error(`Drone.battery: ${ranges.length} rangeMax slots`);
    write(s, ranges[0], 20);
    const initial = ids.filter(id => s.lookup[id]?.className === 'DValue' && s.lookup[s.lookup[id].instanceof]?.name === 'value'
        && s.lookup[id].values?.length === 1 && Number(s.lookup[id].values[0]) === 80);
    if (initial.length !== 1) throw new Error(`the initial battery 80: ${initial.length} value slots`);
    write(s, initial[0], 15);
    const invariants: Record<string, [string, string]> = { Charging: ['self.battery < 100', 'self.battery < 20'], Ready: ['self.battery == 100', 'self.battery == 20'] };
    for (const [cls, [from, to]] of Object.entries(invariants)) {
        const hits = ids.filter(id => s.lookup[id]?.className === 'DValue' && s.lookup[s.lookup[id].father]?.name === cls
            && typeof s.lookup[id].values?.[0] === 'string' && s.lookup[id].values[0].includes(from));
        if (hits.length !== 1) throw new Error(`the invariant of ${cls}: ${hits.length} slots`);
        write(s, hits[0], s.lookup[hits[0]].values[0].replace(from, to));
    }
}

/** The drone as the app's DCN run compiles it; the reduced copy with `reduced`. */
export async function loadDroneRun(options: { readonly reduced?: boolean } = {}): Promise<DroneRun> {
    const scene = await loadDrone();
    const written = applyDroneRanges(scene);
    if (options.reduced) reduceDrone(scene, written);
    const found = dcnInputOf(scene.lookup, scene.m1Id);
    if (found === null) throw new Error('the drone has no DCN binding');
    const compile = { modelId: scene.m1Id, stc: found.stc, binding: found.binding, view: found.view, features: found.features };
    const snapshot = snapshotOf(scene);
    const compiled = compileDcn(compile);
    const model = readDcnModel(compile, compiled, { upper: upperFeature(scene.lookup, scene.mmId) });
    const step = readDcnStep(compile, model);
    const coherence = compileDcnCoherence({
        constraints: dcnCoherenceFromRoles(found.stc, found.view).constraints, model, view: found.view, binding: found.binding, snapshot,
    });
    return { scene, step, snapshot, coherence, nameOf: id => String(scene.lookup[id]?.name ?? id) };
}

/** σ as a key over the slots of the compiled run, in slot order. */
export function stateKey(step: DcnStepModel, state: Pick<SimState, 'attrs'>): string {
    const parts: string[] = [];
    for (const [instance, slots] of step.model.compiled.slots) {
        for (const attr of slots.keys()) parts.push(String(state.attrs.get(instance)?.get(attr)));
    }
    return parts.join('|');
}

export interface Reachable {
    /** Key to σ: the initial σ and every σ a fired step reaches. */
    readonly states: Map<string, SimState>;
    /** The keys of the σ from which some step halts. */
    readonly halting: Set<string>;
    /** Steps taken. */
    readonly steps: number;
}

/** The breadth-first search of `n` over every event of `events` and every candidate. */
export function reachable(step: DcnStepModel, n: DcnNucleus, events: readonly string[]): Reachable {
    const states = new Map<string, SimState>();
    const halting = new Set<string>();
    const queue: SimState[] = [n.initial];
    states.set(stateKey(step, n.initial), n.initial);
    let steps = 0;
    for (let i = 0; i < queue.length; i++) {
        const state = queue[i];
        const key = stateKey(step, state);
        for (const event of events) {
            const cfg = { state, event };
            for (const c of n.candidates(cfg, n.guards).candidates) {
                steps++;
                const out = n.step(cfg, c.transition, n.guards, n.actions);
                if (out.kind === 'halted') halting.add(key);
                if (out.kind !== 'fired') continue;
                const k = stateKey(step, out.next.state);
                if (!states.has(k)) {
                    states.set(k, out.next.state);
                    queue.push(out.next.state);
                }
            }
        }
    }
    return { states, halting, steps };
}
