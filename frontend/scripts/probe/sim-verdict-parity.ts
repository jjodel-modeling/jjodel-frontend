/**
 * sim-verdict-parity probe (P-2026-11-29-0055, R-SIM-150): every verdict of every candidate of every role on the four
 * demo metamodels, configured as sim-verif-bench configures them (the scene setup of sim-stc-verdicts.ts, R5D).
 *
 * Prints one JSON object {scene: {role: {candidateId: verdict}}} and a count line on stderr. Run it at the base and
 * after the change and diff the two outputs: the parity condition of R-SIM-89 and R-SIM-150 is an empty diff.
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/sim-verdict-parity.ts > /tmp/verdicts.json
 */
import { readFileSync } from 'node:fs';
import lz from 'async-lz-string';
import { profileBindings, profilePatch } from '../../src/components/editor-v2/sim/simRoleStatus.ts';
import { sketchOfMetamodel } from '../../src/components/editor-v2/sim/metamodelSketch.ts';
import { boundEstimate } from '../../src/components/editor-v2/sim/modelMarkings.ts';
import { bindingVerdicts } from '../../src/model/simulation/bindingCompat.ts';
import { systemProfile } from '../../src/model/simulation/simProfiles.ts';
import type { SimProfile } from '../../src/model/simulation/simProfiles.ts';

const decompressFromUTF16: (s: string) => Promise<string> = (lz as any).decompressFromUTF16 ?? (lz as any).default?.decompressFromUTF16;

const SCENES = [
    ['scene_1_DemoPEST.jjodel', 'stateMachine'], ['scene_2_DemoPetri.jjodel', 'petri'],
    ['scene_3_DemoESM.jjodel', 'extendedStateMachine'], ['scene_4_DemoFlowB.jjodel', 'flowchart'],
] as const;

const out: Record<string, Record<string, Record<string, string>>> = {};
let count = 0;
for (const [file, preset] of SCENES) {
    const project = JSON.parse(readFileSync(new URL(`./fixtures/${file}`, import.meta.url), 'utf8'));
    const state = JSON.parse(await decompressFromUTF16(project.state));
    const lookup: Record<string, any> = state.idlookup ?? state;
    const mmId: string = project.metamodels[0];
    const mm = lookup[mmId];
    mm._state = { ...(mm._state ?? {}) };
    const profile = systemProfile(preset) as SimProfile;
    const sketch = sketchOfMetamodel(lookup, mmId);
    const bindings = profileBindings(profile, sketch, mm._state)!;
    const classIds = Object.keys(lookup).filter(id => lookup[id]?.className === 'DClass' && !lookup[id].abstract);
    const first = profilePatch(profile, mm._state, bindings, lookup, classIds);
    if (first.kind !== 'write') throw new Error(`${file}: refused`);
    let bag: Record<string, unknown> = { ...mm._state, ...first.patch };
    const again = profilePatch(profile, mm._state, bindings, lookup, classIds, boundEstimate(lookup, mmId, bag));
    if (again.kind === 'write') bag = { ...mm._state, ...again.patch };
    const v = bindingVerdicts(profile, bag, sketch);
    const scene: Record<string, Record<string, string>> = {};
    for (const [role, compat] of Object.entries(v)) {
        scene[role] = {};
        for (const c of compat!.candidates) { scene[role][c.id] = c.verdict; count++; }
    }
    out[file] = scene;
}
console.log(JSON.stringify(out, null, 1));
console.error(`verdicts: ${count}`);
