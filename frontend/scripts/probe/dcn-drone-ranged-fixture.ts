/**
 * dcn-drone-ranged-fixture (P-2026-11-30-2135, slice e3 of dcn_to_esm): the ranged copy of the drone (R-DCN-48,
 * R-DCN-62, R-DCN-58), node only, no browser.
 *
 * The plain drone is the object-level export of dcn-drone-fixture.ts (`dcn-drone-objects.jjodel`, the file
 * dcn-drone-run.ts imports); it is read, never written. The copy is its idlookup with a range declared where the
 * fixture declares `battery [0, 100]`: the `rangeMin` and `rangeMax` slots of the Property object (fixture `prop`,
 * attrs `rangeMin`/`rangeMax`), which the planner reads through `features.rangeMin`/`rangeMax` (`dcnInputOf`, the
 * compile's declared domain). Ranges, by owning class and property:
 *   Drone.distance 0..100, Drone.speed 0..15, Drone.power -1..15 (R-DCN-58), WindSensor.speed 0..30,
 *   TempSensor.value -20..50, RainSensor.intensity 0..10. Battery and humidity keep their own (R-DCN-62).
 *
 * `loadRangedDrone()` gives the copy and what the planner needs: the compile input of the app's DCN run
 * (simBridge `startDcnRun`: `dcnInputOf`, the `upper` feature found by name) and a frozen snapshot.
 *
 * Env: DCN_FILE  the export (default fixtures/dcn-drone-objects.jjodel, the copy committed by P-2026-12-04-1605 of
 *                ~/jjodel-demo-exports/dcn/dcn-drone-objects.jjodel)
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import lz from 'async-lz-string';
import { dcnInputOf } from '../../src/components/editor-v2/problems/dcnToProblems.ts';
import { collectModelObjectIds } from '../../src/components/editor-v2/sim/simBridge.ts';
import { freezeSnapshot } from '../../src/model/simulation/guardContext.ts';
import type { SimSnapshot } from '../../src/model/simulation/guardContext.ts';
import type { DcnToEsmInput } from '../../src/model/dcn/dcnToEsm.ts';

type Lookup = Record<string, any>;
const decompressFromUTF16: (s: string) => Promise<string> = (lz as any).decompressFromUTF16 ?? (lz as any).default?.decompressFromUTF16;

export const DRONE_FILE = process.env.DCN_FILE || fileURLToPath(new URL('./fixtures/dcn-drone-objects.jjodel', import.meta.url));

/** [owning class, property, min, max]: R-DCN-62, and `power` of R-DCN-58. */
export const DRONE_RANGES: ReadonlyArray<readonly [string, string, number, number]> = [
    ['Drone', 'distance', 0, 100],
    ['Drone', 'speed', 0, 15],
    ['Drone', 'power', -1, 15],
    ['WindSensor', 'speed', 0, 30],
    ['TempSensor', 'value', -20, 50],
    ['RainSensor', 'intensity', 0, 10],
];

export interface DroneScene { lookup: Lookup; projectId: string; mmId: string; m1Id: string }

/**
 * Exits with one line, not a stack trace, when the drone export is missing: by default the committed fixture
 * (`fixtures/dcn-drone-objects.jjodel`), or the file `DCN_FILE` names.
 */
export function requireDroneFile(file: string = DRONE_FILE): void {
    if (existsSync(file)) return;
    console.error(`missing DCN export: ${file} (set DCN_FILE to the path of dcn-drone-objects.jjodel)`);
    process.exit(2);
}

export async function loadDrone(file: string = DRONE_FILE): Promise<DroneScene> {
    requireDroneFile(file);
    const project = JSON.parse(readFileSync(file, 'utf8'));
    const state = JSON.parse(await decompressFromUTF16(project.state));
    return { lookup: state.idlookup ?? state, projectId: project.id, mmId: project.metamodels[0], m1Id: project.models[0] };
}

const slotOf = (lookup: Lookup, objectId: string, feature: string): string | undefined =>
    (lookup[objectId]?.features ?? []).find((v: string) => lookup[lookup[v]?.instanceof]?.name === feature);

/** The class object owning a Property object: its father is the `ownedAttributes` slot, whose father is the class. */
const ownerName = (lookup: Lookup, propertyId: string): string | undefined => lookup[lookup[lookup[propertyId]?.father]?.father]?.name;

/**
 * Writes the ranges of DRONE_RANGES into `s` (a fresh copy: the plain drone on disk is never written). Returns the
 * Property objects written, `Class.property` to id; throws when a property or a range slot is missing.
 */
export function applyDroneRanges(s: DroneScene): Record<string, string> {
    const written: Record<string, string> = {};
    const props = collectModelObjectIds(s.lookup, s.m1Id).filter(id => s.lookup[s.lookup[id]?.instanceof]?.name === 'Property');
    for (const [cls, prop, min, max] of DRONE_RANGES) {
        const hits = props.filter(id => s.lookup[id].name === prop && ownerName(s.lookup, id) === cls);
        if (hits.length !== 1) throw new Error(`${cls}.${prop}: ${hits.length} Property objects`);
        for (const [feature, value] of [['rangeMin', min], ['rangeMax', max]] as const) {
            const v = slotOf(s.lookup, hits[0], feature);
            if (!v) throw new Error(`${cls}.${prop}: no ${feature} slot`);
            s.lookup[v] = { ...s.lookup[v], values: [value] };
        }
        written[`${cls}.${prop}`] = hits[0];
    }
    return written;
}

/** The M2 feature of a property's upper bound, found by name (simBridge `upperFeatureOf`, not exported). */
function upperFeature(lookup: Lookup, mmId: string): string | undefined {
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

/** A snapshot of the model's instances by name (the context builder of sim-dcn-halting.ts `recordOf`). */
function snapshotOf(s: DroneScene): SimSnapshot {
    const h: Record<string, any> = {};
    for (const id of collectModelObjectIds(s.lookup, s.m1Id)) h[id] = { id, __type: 'Object', name: s.lookup[id]?.name ?? id };
    const rec: Record<string, any> = { instances: Object.values(h), classes: [] };
    for (const x of Object.values(h)) rec[x.name] = x;
    return freezeSnapshot(rec, { id: s.m1Id, name: String(s.lookup[s.m1Id]?.name ?? '') });
}

/** The planner's input on a drone scene, as the app's DCN run builds its compile input; `null` when no binding fits. */
export function plannerInput(s: DroneScene): DcnToEsmInput | null {
    const found = dcnInputOf(s.lookup, s.m1Id);
    if (found === null) return null;
    return {
        compile: { modelId: s.m1Id, stc: found.stc, binding: found.binding, view: found.view, features: found.features },
        snapshot: snapshotOf(s),
        options: { upper: upperFeature(s.lookup, s.mmId) },
    };
}

/** The ranged copy, loaded and written, with the planner's input. */
export async function loadRangedDrone(file: string = DRONE_FILE): Promise<{ scene: DroneScene; written: Record<string, string>; input: DcnToEsmInput | null }> {
    const scene = await loadDrone(file);
    const written = applyDroneRanges(scene);
    return { scene, written, input: plannerInput(scene) };
}
