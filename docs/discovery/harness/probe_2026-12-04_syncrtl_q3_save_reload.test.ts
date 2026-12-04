/**
 * Probe P-2026-12-04-1748, question 3: does the SyncRTL generator survive a save and a reload, and what does a SyncRTL
 * example weigh?
 *
 * Path run (all pure, no joiner):
 *   - decodeGeneratorFile on micron-proto templates/generator-syncrtl.json, then planImport into a metamodel whose bag
 *     holds no generator key (the Generators panel's import), the patch written into `_state` as the `state` setter
 *     writes it;
 *   - the save: JSON.stringify of the store, then compressToUTF16 (U.compressedState);
 *   - the reload as a clone: decompressFromUTF16, then duplicateProject's text pass (every `Pointer...` id of the
 *     lookup replaced in the JSON text, Project.tsx:161-180), then JSON.parse;
 *   - readGenerators on the reloaded metamodel, generateGenerator on the prototype's JSON graph of arb3_rr, bytes
 *     compared with out/; the generator re-exported (generatorDocument, encodeGeneratorFile) and compared with the
 *     file imported.
 * Sizes: the two codegen example files and the gallery example, decompressed, per D-object.
 *
 * Run from frontend/:
 *   PROTO=/Users/alfonso/Downloads/micron-proto node scripts/run-quiet.mjs q3 -- node node_modules/vitest/vitest.mjs run \
 *     --root ../docs/discovery/harness --globals --environment node probe_2026-12-04_syncrtl_q3
 */
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import lz from '../../../frontend/node_modules/async-lz-string/libs/async-lz-string.js';
import { decodeGeneratorFile, planImport, generatorDocument, encodeGeneratorFile } from '../../../frontend/src/codegen/engine/generatorFile';
import { readGenerators, encodeGenerators } from '../../../frontend/src/codegen/engine/generatorCodec';
import { generateGenerator } from '../../../frontend/src/codegen/engine/generateFiles';

const PROTO = process.env.PROTO ?? '/Users/alfonso/Downloads/micron-proto';
const REPO = new URL('../../../', import.meta.url).pathname;
const LOG = new URL('./probe_2026-12-04_syncrtl_q3_save_reload.out.txt', import.meta.url);
const lines: string[] = [];
const log = (s: string) => lines.push(s);

let hn = 0;
function toHandle(o: any, all: any[]): any {
    if (Array.isArray(o)) return o.map(x => toHandle(x, all));
    if (o === null || typeof o !== 'object') return o;
    const h: any = { id: `o${++hn}`, __type: 'Object', name: o.name ?? null, instanceOf: { name: o.__type } };
    all.push(h);
    for (const [k, v] of Object.entries(o)) { if (k.startsWith('__') || k === 'className') continue; h[k] = toHandle(v, all); }
    return h;
}
const SUFFIX: Record<string, string> = { 'design.smv': '.smv', 'design.sv': '.sv', 'design.sva.sv': '_sva.sv', 'design.rtl': '.rtl' };

function generateAll(generator: any, base: string): string[] {
    const all: any[] = [];
    const m = toHandle(JSON.parse(readFileSync(`${PROTO}/out/arb3_rr-syncrtl.json`, 'utf8')), all);
    const globals = { instances: all, Module: { name: 'Module', instances: [m], allInstances: [m] } };
    const res = generateGenerator(globals as any, {}, 'M', generator);
    return res.files.map(f => {
        const exp = `${base}${SUFFIX[f.path]}`;
        const same = existsSync(exp) && readFileSync(exp, 'utf8') === f.result.code;
        return `${f.path}: ${same ? 'byte-identical' : 'DIFFERS'} (${f.result.code.length} chars, errors ${f.result.errors.length})`;
    });
}

/** duplicateProject's text pass (Project.tsx:166-180): every pointer key of the lookup replaced in the JSON text. */
function cloneText(str: string, ids: string[]): string {
    let n = 0;
    for (const id of ids) {
        if (!id.startsWith('Pointer')) continue;
        str = str.split(id).join(`Pointer9999999999999_USER_${n++}`);
    }
    return str;
}

describe('SyncRTL generator: save, reload as a clone, regenerate; example sizes', () => {
    it('runs and writes its findings', async () => {
        // (1) The import into an empty metamodel bag.
        const fileText = readFileSync(`${PROTO}/templates/generator-syncrtl.json`, 'utf8');
        const decoded = decodeGeneratorFile(fileText);
        const MM = 'Pointer1700000000000_USER_1';
        const M1 = 'Pointer1700000000000_USER_2';
        const PRJ = 'Pointer1700000000000_USER_0';
        const store: any = {
            projects: [PRJ],
            idlookup: {
                [PRJ]: { className: 'DProject', id: PRJ, name: 'SyncRTL', metamodels: [MM], models: [M1], state: '' },
                [MM]: { className: 'DModel', id: MM, name: 'SyncRTL', isMetamodel: true, _state: {} },
                [M1]: { className: 'DModel', id: M1, name: 'arb3_rr', isMetamodel: false, instanceof: MM, _state: {} },
            },
        };
        const plan = planImport(decoded.generators, [MM], id => ({
            rawTemplates: store.idlookup[id]._state.genTemplates, rawGenerators: store.idlookup[id]._state.genGenerators,
        }));
        log(`## Import: problems=${JSON.stringify(decoded.problems)} errors=${JSON.stringify(plan.errors)} collisions=${plan.collisions.length} ` +
            `imported=${JSON.stringify(plan.imported)} writes=${plan.writes.length} keys=${JSON.stringify(plan.writes.map(w => Object.keys(w.patch)))}`);
        for (const w of plan.writes) Object.assign(store.idlookup[w.metamodelId]._state, w.patch);
        const stored = store.idlookup[MM]._state.genGenerators as string;
        log(`genGenerators stored: ${stored.length} chars; the file: ${fileText.length} chars`);
        const pointerInTemplates = decoded.generators[0].templates.filter(t => t.body.includes('Pointer')).map(t => t.name);
        log(`templates whose body holds the text «Pointer» (the clone's text pass would rewrite it): ${JSON.stringify(pointerInTemplates)}`);
        const before = readGenerators(store.idlookup, MM);
        const g0 = before.generators.find(g => g.id === plan.imported[0].generatorId)!;
        log(`before save: generators ${JSON.stringify(before.generators.map(g => [g.id, g.name, g.templates.length]))} defects=${before.defects.length}`);
        for (const l of generateAll(g0, `${PROTO}/out/arb3_rr`)) log(`  ${l}`);

        // (2) Save: the store as U.compressedState writes it.
        const json = JSON.stringify(store);
        const compressed = await lz.compressToUTF16(json);
        log('');
        log(`## Save: store JSON ${json.length} chars, compressed ${compressed.length} UTF-16 chars (${Buffer.byteLength(compressed, 'utf8')} bytes as UTF-8 in the .jjodel)`);

        // (3) Reload as a clone: decompress, the text pass, parse.
        const text = await lz.decompressFromUTF16(compressed);
        log(`decompressed equals the saved JSON: ${text === json}`);
        const reloaded = JSON.parse(cloneText(text, Object.keys(store.idlookup)));
        const mmNew = Object.keys(reloaded.idlookup).find(k => reloaded.idlookup[k].name === 'SyncRTL' && reloaded.idlookup[k].isMetamodel)!;
        const after = readGenerators(reloaded.idlookup, mmNew);
        const g1 = after.generators.find(g => g.id === plan.imported[0].generatorId)!;
        log(`after reload: metamodel id ${mmNew}, generators ${JSON.stringify(after.generators.map(g => [g.id, g.name, g.templates.length]))} defects=${after.defects.length}`);
        log(`encodeGenerators before === after: ${encodeGenerators(before.generators) === encodeGenerators(after.generators)}`);
        for (const l of generateAll(g1, `${PROTO}/out/arb3_rr`)) log(`  ${l}`);

        // (4) Re-export from the panel, compared with the imported file.
        const reexport = encodeGeneratorFile(generatorDocument('SyncRTL', g1));
        const a = JSON.parse(fileText);
        const b = JSON.parse(reexport);
        const fields = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
        log('');
        log(`## Re-export: byte-identical to the imported file: ${reexport === fileText}; top-level fields that differ: ${JSON.stringify(fields)}`);
        for (const k of fields) if (k !== 'templates') log(`  ${k}: file ${JSON.stringify(a[k])} / re-export ${JSON.stringify(b[k])}`);
        if (fields.includes('templates')) {
            const diffs = a.templates.map((t: any, i: number) => JSON.stringify(t) === JSON.stringify(b.templates[i]) ? null : t.name).filter(Boolean);
            log(`  templates that differ: ${diffs.length} of ${a.templates.length} ${JSON.stringify(diffs.slice(0, 5))}`);
        }

        // (5) Sizes of today's example files, and of the SyncRTL sources.
        log('');
        log('## Sizes');
        for (const f of ['frontend/public/examples/codegen/turnstile.jjodel', 'frontend/public/examples/codegen/petri-producer-consumer.jjodel',
            'frontend/public/library/gallery/petri-producer-consumer/1.jjodel']) {
            const pj = JSON.parse(readFileSync(REPO + f, 'utf8'));
            const st = await lz.decompressFromUTF16(pj.state);
            const lk = JSON.parse(st).idlookup;
            const byClass: Record<string, number> = {};
            for (const v of Object.values(lk) as any[]) byClass[v?.className] = (byClass[v?.className] ?? 0) + 1;
            const mms = (Object.values(lk) as any[]).filter(v => v?.className === 'DModel' && v.isMetamodel);
            const keys = mms.map(m => [m.name, Object.keys(m._state ?? {})]);
            log(`- ${f}: ${statSync(REPO + f).size} bytes on disk, store ${st.length} chars, ${Object.keys(lk).length} D-records ` +
                `(DObject ${byClass.DObject ?? 0}, DValue ${byClass.DValue ?? 0}, DGraphVertex ${byClass.DGraphVertex ?? 0}, DVoidVertex ${byClass.DVoidVertex ?? 0}, DEdge ${byClass.DEdge ?? 0}); ` +
                `store chars per D-record ${Math.round(st.length / Object.keys(lk).length)}; metamodel _state keys ${JSON.stringify(keys)}`);
        }
        for (const f of ['metamodels/SyncRTL.ecore', 'templates/generator-syncrtl.json', 'out/arb3-syncrtl.xmi', 'out/arb3_rr-syncrtl.xmi',
            'out/battery/battery-alu.xmi', 'out/battery/battery-regfile.xmi']) {
            log(`- micron-proto ${f}: ${statSync(`${PROTO}/${f}`).size} bytes`);
        }
        writeFileSync(LOG, lines.join('\n') + '\n');
    });
});
