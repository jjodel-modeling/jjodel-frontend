/**
 * The example «SyncRTL to SystemVerilog» (P-2026-12-04-1905, lane L1): the project files built by the app's own
 * importers and export, frontend/public/examples/syncrtl/syncrtl-sv.jjodel (scripts/examples/build-syncrtl-example.ts)
 * and the gallery's copy with its viewpoint, frontend/public/library/gallery/syncrtl-sv/1.jjodel
 * (scripts/library/build-gallery.ts), generate the four files of each model byte for byte as the micron-proto
 * prototype did (frontend/public/examples/syncrtl/expected/).
 *
 * Each file's store is read back as the import reads it. The generator is the one stored on the metamodel
 * (`readGenerators`, `genGenerators`), run by `generateGenerator` over a record shaped like `buildEvalContext`'s:
 * `buildEvalContext` does not load in node (the joiner writes on `window`), so the record is built here from the
 * file's D-layer, as the q1 probe of the discovery did (docs/discovery/harness/probe_2026-12-04_syncrtl_q1_*):
 * one shell per class with its `superTypes` and `instances`, one handle per object with its `instanceOf` shell and
 * its features by name, references resolved to the same handles, enum values as their literal's name, a feature of
 * upper bound other than 1 a list. The app's own record is the probe's, scripts/probe/syncrtl-example.ts.
 * Each test name says which break kills it.
 */

import { existsSync, readFileSync } from 'node:fs';
import lz from 'async-lz-string';
import { describe, it, expect } from 'vitest';
import { readGenerators } from '../../engine/generatorCodec';
import { generateGenerator } from '../../engine/generateFiles';

type Lookup = Record<string, any>;

const PUBLIC = (path: string) => new URL(`../../../../public/${path}`, import.meta.url);
/** The built files, the example's and the gallery's. */
const FILES = ['examples/syncrtl/syncrtl-sv.jjodel', 'library/gallery/syncrtl-sv/1.jjodel'];
const MODELS = ['arb3', 'battery-alu'];
/** Each declared file of the generator and the suffix of its expected file. */
const SUFFIX: Record<string, string> = { 'design.sv': '.sv', 'design.sva.sv': '_sva.sv', 'design.smv': '.smv', 'design.rtl': '.rtl' };

async function readLookup(file: string): Promise<Lookup> {
    const json = JSON.parse(readFileSync(PUBLIC(file), 'utf8'));
    return JSON.parse(await lz.decompressFromUTF16(json.state)).idlookup;
}

const ofClass = (lookup: Lookup, className: string) => Object.values(lookup).filter((d: any) => d?.className === className) as any[];

/** The record the templates read for the model `modelId` of the metamodel `mmId`. */
function recordOf(lookup: Lookup, mmId: string, modelId: string): Record<string, any> {
    const inMetamodel = (id: string) => { let d = lookup[id]; for (let i = 0; d && i < 40; i++) { if (d.id === mmId) return true; d = lookup[d.father]; } return false; };
    const classes = ofClass(lookup, 'DClass').filter(c => inMetamodel(c.id));
    const shells = new Map<string, any>(classes.map(c => [c.id, { name: c.name, isAbstract: !!c.abstract, isInterface: !!c.interface, superTypes: [] as any[], instances: [] as any[], allInstances: [] as any[] }]));
    for (const c of classes) shells.get(c.id).superTypes = (c.extends ?? []).map((s: string) => shells.get(s)).filter(Boolean);
    const ancestors = (id: string, seen = new Set<string>()): Set<string> => { for (const s of lookup[id]?.extends ?? []) if (!seen.has(s)) { seen.add(s); ancestors(s, seen); } return seen; };
    const lineage = (id: string) => [...[...ancestors(id)].reverse(), id];
    const features = (id: string) => lineage(id).flatMap(c => [...(lookup[c].attributes ?? []), ...(lookup[c].references ?? [])]).map((f: string) => lookup[f]);
    const owner = (id: string) => { let d = lookup[id]; for (let i = 0; d && d.className !== 'DModel' && i < 200; i++) d = lookup[d.father]; return d?.id; };
    const ids = ofClass(lookup, 'DObject').filter(o => owner(o.id) === modelId).map(o => o.id as string);
    const handles = new Map<string, any>(ids.map(id => [id, { id, __type: 'Object', name: null, instanceOf: shells.get(lookup[id].instanceof) }]));
    for (const id of ids) {
        const h = handles.get(id);
        const slots = new Map((lookup[id].features ?? []).map((v: string) => [lookup[v]?.instanceof, lookup[v]]));
        for (const f of features(lookup[id].instanceof)) {
            const many = f.upperBound !== 1;
            const isEnum = lookup[f.type]?.className === 'DEnumerator';
            const vals = ((slots.get(f.id) as any)?.values ?? []).map((x: any) => (f.className === 'DReference' ? handles.get(x) ?? null : isEnum ? lookup[x]?.name ?? x : x));
            h[f.name] = many ? vals : vals[0] ?? null;
        }
    }
    for (const id of ids) {
        const h = handles.get(id);
        shells.get(lookup[id].instanceof).instances.push(h);
        for (const c of lineage(lookup[id].instanceof)) shells.get(c)?.allInstances.push(h);
    }
    const out: Record<string, any> = { instances: [...handles.values()], classes: [...shells.values()] };
    for (const s of shells.values()) out[s.name] = s;
    return out;
}

describe.each(FILES)('the project file %s', file => {
    it('holds the metamodel SyncRTL, the models arb3 and battery-alu, the generator «syncrtl» and the binding (mutant: the build drops the generator or a model)', async () => {
        expect(existsSync(PUBLIC(file)), file).toBe(true);
        const lookup = await readLookup(file);
        const mms = ofClass(lookup, 'DModel').filter(m => m.isMetamodel);
        expect(mms.map(m => m.name)).toEqual(['SyncRTL']);
        expect(ofClass(lookup, 'DModel').filter(m => !m.isMetamodel).map(m => m.name).sort()).toEqual([...MODELS].sort());
        const syncrtl = readGenerators(lookup, mms[0].id).generators.find(g => g.name === 'syncrtl');
        expect(syncrtl?.files.map(f => f.path).sort()).toEqual(Object.keys(SUFFIX).sort());
        expect(typeof mms[0]._state?.exprBinding).toBe('string');
    });

    it.each(MODELS)('generates the four files of %s byte-identical to the prototype\'s (mutant: a template edited, a reference or an enum value lost by the import)', async model => {
        const lookup = await readLookup(file);
        const mm = ofClass(lookup, 'DModel').find(m => m.isMetamodel);
        const m = ofClass(lookup, 'DModel').find(d => !d.isMetamodel && d.name === model);
        const generator = readGenerators(lookup, mm.id).generators.find(g => g.name === 'syncrtl')!;
        const result = generateGenerator(recordOf(lookup, mm.id, m.id), lookup, m.id, generator);
        expect(result.files.map(f => f.path).sort()).toEqual(Object.keys(SUFFIX).sort());
        for (const f of result.files) {
            expect(f.result.errors, `${model} ${f.path}`).toEqual([]);
            const expected = readFileSync(PUBLIC(`examples/syncrtl/expected/${model}${SUFFIX[f.path]}`), 'utf8');
            expect(f.result.code, `${model} ${f.path}`).toBe(expected);
        }
    });
});
