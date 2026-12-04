/**
 * Probe of P-2026-12-04-1748 (SyncRTL in Jjodel discovery), question 1. Read-only on the product code; runs from this
 * folder with vitest's globals:
 *
 *   cd frontend && PROTO=/Users/alfonso/Downloads/micron-proto node scripts/run-quiet.mjs syncrtl-q1 -- \
 *     node node_modules/vitest/vitest.mjs run --root ../docs/discovery/harness --globals --environment node \
 *     probe_2026-12-04_syncrtl_q1
 *
 * Writes the generated files to .agent-logs/syncrtl/q1/ and its findings to .agent-logs/probe_syncrtl_q1.txt.
 *
 * The app's import path, as far as it loads in node. The joiner barrel writes on `window` and does not load, so the
 * D-layer constructors are replaced by a recorder that keeps a lookup (DModel, DObject with one conformity slot per
 * feature as LObject._forceConformity mints them, DValue, SetFieldAction). What runs for real:
 *   - EcoreService.importFromXML up to the JSON it hands to EcoreParser.parse (api/data.ts, joiner: not run); the
 *     metamodel the XMI importer resolves against is built by the probe from that JSON;
 *   - XMIService.importM1FromXML, whole: root resolution, xsi:type, conformity slots, enum names to literal ids,
 *     primitive casts (#607), containment;
 *   - decodeGeneratorFile and resolveImported (the Generators panel's import), then generateGenerator per file;
 *   - the record the templates read is built like buildEvalContext (jjscript/executor/commands/eval.ts): class shells
 *     with superTypes, instances; objects with instanceOf, features by name, enum literals as names.
 * A second path feeds the prototype's JSON object graphs straight to the generator, as its own probes did, for the
 * battery models that have no XMI.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const fake = vi.hoisted(() => {
    const S = {
        lookup: {} as Record<string, any>,
        pending: {} as Record<string, any>,
        seq: 0,
        packages: [] as any[],
        classesById: new Map<string, any>(),
        ecoreJson: null as any,
    };
    const nid = (p: string) => `${p}_${++S.seq}`;
    class DModel {
        static cname = 'DModel';
        static new(name: string, metamodelId: string) {
            const d = { id: nid('M'), className: 'DModel', name, metamodel: metamodelId, objects: [] as string[] };
            S.lookup[d.id] = d;
            return d;
        }
    }
    class DValue {
        static cname = 'DValue';
        static new(_n: any, instanceofId: string, values: any[], fatherId: string) {
            const d = { id: nid('V'), className: 'DValue', instanceof: instanceofId, father: fatherId, values: [...values] };
            S.lookup[d.id] = d;
            return d;
        }
    }
    const modelOf = (id: string): any => {
        let d = S.lookup[id];
        for (let i = 0; d && d.className !== 'DModel' && i < 200; i++) d = S.lookup[d.father];
        return d;
    };
    class DObject {
        static cname = 'DObject';
        static new(classId: string, fatherId: string) {
            const d = { id: nid('O'), className: 'DObject', instanceof: classId, father: fatherId, features: [] as string[] };
            S.lookup[d.id] = d;
            const father = S.lookup[fatherId];
            if (father?.className === 'DValue') father.values.push(d.id);
            modelOf(fatherId)?.objects.push(d.id);
            const cls = S.classesById.get(classId);
            for (const f of [...(cls?.allAttributes ?? []), ...(cls?.allReferences ?? [])]) {
                const slot = { id: nid('V'), className: 'DValue', instanceof: f.id, father: d.id, values: [] as any[] };
                S.pending[slot.id] = slot;
                S.lookup[slot.id] = slot;
                d.features.push(slot.id);
            }
            return d;
        }
    }
    const SetFieldAction = {
        new(id: string, field: string, value: any, op: string) {
            const t = S.lookup[id];
            if (!t) return;
            if (op === '+=') t[field] = [...(t[field] ?? []), ...(Array.isArray(value) ? value : [value])];
            else t[field] = value;
        },
    };
    const stubs: Record<string, any> = {
        DModel, DValue, DObject, DPackage: class DPackage { static cname = 'DPackage'; }, SetFieldAction,
        DPointerTargetable: { get pendingCreation() { return S.pending; } },
        LPointerTargetable: { fromD: (d: any) => ({ fromD: d.id, id: d.id, name: d.name }) },
        Selectors: { getAll: () => S.packages },
        store: { getState: () => ({ idlookup: {}, m2models: [] }) },
        EcoreParser: { parse: (json: any) => { S.ecoreJson = json; return [{ id: 'MM_SyncRTL', className: 'DModel', name: 'SyncRTL' }]; } },
        Defaults: { primitiveTypeIds: new Set<string>(), Pointer_EXPRESSION: 'Pointer_EXPRESSION', Pointer_ACTION: 'Pointer_ACTION' },
    };
    return { S, stubs };
});

vi.mock('../../../frontend/src/joiner', () => new Proxy({}, {
    get: (_t, k) => (k === 'then' ? undefined : k in fake.stubs ? fake.stubs[k as string] : class Stub { static cname = String(k); }),
    has: () => true,
}));

// ---- Minimal DOMParser: elements, attributes, comments, the five predefined entities. ----
type El = { tagName: string; attributes: { name: string; value: string }[]; children: El[]; textContent: string };
const ent = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#10;/g, '\n').replace(/&amp;/g, '&');
function parseXml(xml: string): El {
    const body = xml.replace(/<\?[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '');
    const root: El = { tagName: '#doc', attributes: [], children: [], textContent: '' };
    const stack: El[] = [root];
    for (const tok of body.match(/<[^>]+>|[^<]+/g) ?? []) {
        if (tok.startsWith('</')) { stack.pop(); continue; }
        if (tok.startsWith('<')) {
            const selfClosing = tok.endsWith('/>');
            const inner = tok.slice(1, selfClosing ? -2 : -1).trim();
            const tagName = inner.split(/\s+/)[0];
            const attributes = [...inner.slice(tagName.length).matchAll(/([\w:.-]+)\s*=\s*"([^"]*)"/g)].map(m => ({ name: m[1], value: ent(m[2]) }));
            const el: El = { tagName, attributes, children: [], textContent: '' };
            stack[stack.length - 1].children.push(el);
            if (!selfClosing) stack.push(el);
            continue;
        }
        for (const el of stack) el.textContent += ent(tok);
    }
    return root.children[0];
}
(globalThis as any).DOMParser = class { parseFromString(xml: string) { return { documentElement: parseXml(xml), querySelector: () => null }; } };

import { EcoreService } from '../../../frontend/src/services/export/EcoreService';
import { XMIService } from '../../../frontend/src/services/export/XMIService';
import { decodeGeneratorFile, resolveImported } from '../../../frontend/src/codegen/engine/generatorFile';
import { generateGenerator } from '../../../frontend/src/codegen/engine/generateFiles';

const PROTO = process.env.PROTO ?? '/Users/alfonso/Downloads/micron-proto';
const OUTDIR = new URL('../../../.agent-logs/syncrtl/q1/', import.meta.url);
const LOG = new URL('../../../.agent-logs/probe_syncrtl_q1.txt', import.meta.url);
const lines: string[] = [];
const log = (s = ''): void => { lines.push(s); };
const many = (v: any): any[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

// ---- The metamodel the XMI importer sees, built from the JSON EcoreService hands to EcoreParser. ----
function metamodelFromEcoreJson(json: any): any {
    const classes: any[] = [];
    const byName = new Map<string, any>();
    const enums = new Map<string, any>();
    const dataTypes = new Map<string, any>();
    for (const c of many(json.eClassifiers)) {
        const kind = c['-xsi:type'];
        const name = c['-name'];
        if (kind === 'ecore:EEnum') {
            enums.set(name, { id: `E_${name}`, name, isEnum: true, literals: many(c.eLiterals).map((l: any) => ({ id: `L_${name}_${l['-name']}`, name: l['-name'] })) });
        } else if (kind === 'ecore:EDataType') {
            dataTypes.set(name, { id: `T_${name}`, name, isEnum: false });
        } else {
            const cls = { id: `C_${name}`, name, abstract: c['-abstract'] === 'true', interface: c['-interface'] === 'true', raw: c, superclasses: [] as any[], ownAttributes: [] as any[], ownReferences: [] as any[], allAttributes: [] as any[], allReferences: [] as any[] };
            classes.push(cls);
            byName.set(name, cls);
        }
    }
    const typeOf = (eType: string): any => {
        const local = /^#\/\/(\w+)$/.exec(eType);
        if (local) return byName.get(local[1]) ?? enums.get(local[1]) ?? dataTypes.get(local[1]) ?? null;
        const prim = /#\/\/(\w+)$/.exec(eType);
        return prim ? { id: `P_${prim[1]}`, name: prim[1], isEnum: false } : null;
    };
    for (const cls of classes) {
        for (const f of many(cls.raw.eStructuralFeatures)) {
            const isRef = f['-xsi:type'] === 'ecore:EReference';
            const rec = {
                id: `F_${cls.name}_${f['-name']}`, name: f['-name'], className: isRef ? 'DReference' : 'DAttribute',
                type: typeOf(f['-eType'] ?? ''), upperBound: f['-upperBound'] !== undefined ? Number(f['-upperBound']) : 1,
                lowerBound: f['-lowerBound'] !== undefined ? Number(f['-lowerBound']) : 0,
                containment: f['-containment'] === 'true', composition: f['-containment'] === 'true',
            };
            (isRef ? cls.ownReferences : cls.ownAttributes).push(rec);
        }
    }
    const direct = (cls: any): any[] => String(cls.raw['-eSuperTypes'] ?? '').split(/\s+/).filter(Boolean).map((s: string) => byName.get(s.replace('#//', ''))).filter(Boolean);
    const ancestors = (cls: any, seen = new Set<any>()): any[] => {
        for (const s of direct(cls)) if (!seen.has(s)) { seen.add(s); ancestors(s, seen); }
        return [...seen];
    };
    for (const cls of classes) {
        cls.directSupers = direct(cls);
        cls.superclasses = ancestors(cls);
        const chain = [...cls.superclasses.slice().reverse(), cls];
        cls.allAttributes = chain.flatMap((c: any) => c.ownAttributes);
        cls.allReferences = chain.flatMap((c: any) => c.ownReferences);
    }
    return { id: 'MM_SyncRTL', name: json['-name'], uri: json['-nsURI'], classes, enums, byName };
}

// ---- The record the templates read, shaped like buildEvalContext. ----
function recordFromLookup(lookup: Record<string, any>, mm: any, modelId: string): Record<string, any> {
    const shells = new Map<string, any>();
    for (const c of mm.classes) shells.set(c.id, { name: c.name, isAbstract: c.abstract, isInterface: c.interface, superTypes: [] as any[], instances: [] as any[], allInstances: [] as any[] });
    for (const c of mm.classes) shells.get(c.id).superTypes = c.directSupers.map((s: any) => shells.get(s.id));
    const featById = new Map<string, any>();
    for (const c of mm.classes) for (const f of [...c.allAttributes, ...c.allReferences]) featById.set(f.id, f);
    const literalName = new Map<string, string>();
    for (const e of mm.enums.values()) for (const l of e.literals) literalName.set(l.id, l.name);
    const ids = lookup[modelId].objects as string[];
    const handles = new Map<string, any>(ids.map(id => [id, { id, __type: 'Object', name: null, instanceOf: shells.get(lookup[id].instanceof) }]));
    for (const id of ids) {
        const h = handles.get(id);
        for (const vid of lookup[id].features) {
            const v = lookup[vid];
            const f = featById.get(v.instanceof);
            const vals = (v.values ?? []).map((x: any) => (f.className === 'DReference' ? handles.get(x) ?? null : f.type?.isEnum ? literalName.get(x) ?? x : x));
            h[f.name] = f.upperBound === -1 || f.upperBound > 1 ? vals : vals[0] ?? null;
        }
    }
    for (const [id, h] of handles) {
        const cls = mm.classes.find((c: any) => c.id === lookup[id].instanceof);
        shells.get(cls.id).instances.push(h);
        for (const s of [cls, ...cls.superclasses]) shells.get(s.id).allInstances.push(h);
    }
    const out: Record<string, any> = { instances: [...handles.values()], classes: [...shells.values()] };
    for (const s of shells.values()) out[s.name] = s;
    return out;
}

// ---- The prototype's own path: its JSON object graph as handles (probes/hwproto_print.test.ts). ----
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

function compare(label: string, got: string, expectedPath: string): string {
    if (!existsSync(expectedPath)) return `${label}: no expected file`;
    const exp = readFileSync(expectedPath, 'utf8');
    if (exp === got) return `${label}: byte-identical (${got.length} bytes)`;
    const a = exp.split('\n');
    const b = got.split('\n');
    const diff: number[] = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) diff.push(i);
    const first = diff[0];
    return `${label}: DIFFERS, expected ${exp.length} bytes / ${a.length} lines, got ${got.length} / ${b.length}; ${diff.length} line positions differ; first at ${first + 1}:\n    exp: ${JSON.stringify(a[first])}\n    got: ${JSON.stringify(b[first])}`;
}

describe('SyncRTL on the trunk: Ecore, generator and XMI import, generation, comparison with out/', () => {
    it('runs and writes its findings', () => {
        mkdirSync(OUTDIR, { recursive: true });
        const silence = [vi.spyOn(console, 'warn').mockImplementation(() => {}), vi.spyOn(console, 'info').mockImplementation(() => {}), vi.spyOn(console, 'log').mockImplementation(() => {})];

        // (1) Ecore
        const ecore = EcoreService.importFromXML(readFileSync(`${PROTO}/metamodels/SyncRTL.ecore`, 'utf8'), 'SyncRTL');
        log(`## Ecore import: success=${ecore.success} errors=${JSON.stringify(ecore.errors)} warnings=${JSON.stringify(ecore.warnings)}`);
        const mm = metamodelFromEcoreJson(fake.S.ecoreJson);
        log(`metamodel ${mm.name} nsURI ${mm.uri}: ${mm.classes.length} classes (${mm.classes.filter((c: any) => c.abstract).length} abstract), ${mm.enums.size} enums, ` +
            `${mm.classes.reduce((n: number, c: any) => n + c.ownAttributes.length, 0)} attributes, ${mm.classes.reduce((n: number, c: any) => n + c.ownReferences.length, 0)} references ` +
            `(${mm.classes.reduce((n: number, c: any) => n + c.ownReferences.filter((r: any) => r.containment).length, 0)} containment)`);
        const untyped = mm.classes.flatMap((c: any) => [...c.ownAttributes, ...c.ownReferences].filter((f: any) => !f.type).map((f: any) => `${c.name}.${f.name}`));
        log(`features with an unresolved eType: ${JSON.stringify(untyped)}`);
        const primTypes = new Set<string>();
        for (const c of mm.classes) for (const a of c.ownAttributes) if (a.type && !a.type.isEnum) primTypes.add(a.type.name);
        log(`attribute types: ${[...primTypes].join(', ')}`);
        fake.S.packages = [{ __raw: { uri: mm.uri, name: mm.name }, model: mm }];
        for (const c of mm.classes) fake.S.classesById.set(c.id, c);

        // (2) Generator
        const text = readFileSync(`${PROTO}/templates/generator-syncrtl.json`, 'utf8');
        const decoded = decodeGeneratorFile(text);
        log('');
        log(`## Generator import: ${decoded.generators.length} generator(s), problems: ${JSON.stringify(decoded.problems)}`);
        const { generator, defects } = resolveImported(decoded.generators[0], 'g_syncrtl');
        log(`resolved: id=${generator.id} name=${generator.name} root=${generator.root} target=${generator.target} files=${JSON.stringify(generator.files)} templates=${generator.templates.length} defects=${JSON.stringify(defects)}`);

        // (3) XMI models through the importer, then generation
        const XMI_CASES: [string, string, string][] = [
            ['arb3', `${PROTO}/out/arb3-syncrtl.xmi`, `${PROTO}/out/arb3`],
            ['arb3_fixed', `${PROTO}/out/arb3_fixed-syncrtl.xmi`, `${PROTO}/out/arb3_fixed`],
            ['arb3_rr', `${PROTO}/out/arb3_rr-syncrtl.xmi`, `${PROTO}/out/arb3_rr`],
            ['battery-alu', `${PROTO}/out/battery/battery-alu.xmi`, `${PROTO}/out/battery/battery-alu`],
            ['battery-regfile', `${PROTO}/out/battery/battery-regfile.xmi`, `${PROTO}/out/battery/battery-regfile`],
        ];
        const viaXmi: Record<string, Record<string, string>> = {};
        for (const [c, xmiPath, expBase] of XMI_CASES) {
            log('');
            fake.S.pending = {};
            const r = (XMIService as any).importM1FromXML(readFileSync(xmiPath, 'utf8'), c);
            const modelId = Object.values(fake.S.lookup).filter((d: any) => d.className === 'DModel' && d.name === c).pop()?.id as string;
            const objs = modelId ? fake.S.lookup[modelId].objects.length : 0;
            log(`## ${c} (XMI import): success=${r.success} pattern=${r.pattern} objects=${objs} errors=${JSON.stringify(r.errors)} warnings=${JSON.stringify(r.warnings)}`);
            if (!r.success) continue;
            const globals = recordFromLookup(fake.S.lookup, mm, modelId);
            const res = generateGenerator(globals, fake.S.lookup, modelId, generator);
            viaXmi[c] = {};
            for (const f of res.files) {
                const name = `${c}${SUFFIX[f.path]}`;
                writeFileSync(new URL(name, OUTDIR), f.result.code);
                viaXmi[c][f.path] = f.result.code;
                if (f.result.errors.length) log(`  ${f.path} errors: ${JSON.stringify(f.result.errors).slice(0, 600)}`);
                log('  ' + compare(f.path, f.result.code, `${expBase}${SUFFIX[f.path]}`));
            }
        }

        // (4) The prototype's JSON object graphs, every JSON model with expected outputs; same generator record.
        const JSON_CASES: [string, string, string][] = [
            ['arb3', `${PROTO}/out/arb3-syncrtl.json`, `${PROTO}/out/arb3`],
            ['arb3_fixed', `${PROTO}/out/arb3_fixed-syncrtl.json`, `${PROTO}/out/arb3_fixed`],
            ['arb3_rr', `${PROTO}/out/arb3_rr-syncrtl.json`, `${PROTO}/out/arb3_rr`],
            ...['alu', 'assume', 'regfile', 'shift', 'good', 'bad_name', 'bad_temporal', 'bad_type', 'ivar_in_invar', 'output_in_invar']
                .map(b => [`battery-${b}`, `${PROTO}/out/battery/battery-${b}.json`, `${PROTO}/out/battery/battery-${b}`] as [string, string, string]),
        ];
        log('');
        log('## JSON object graphs (the prototype probes\' path, no importer)');
        for (const [c, jsonPath, expBase] of JSON_CASES) {
            const all: any[] = [];
            const m = toHandle(JSON.parse(readFileSync(jsonPath, 'utf8')), all);
            const globals = { instances: all, Module: { name: 'Module', instances: [m], allInstances: [m] } };
            const res = generateGenerator(globals as any, {}, 'M', generator);
            log(`- ${c}`);
            for (const f of res.files) {
                writeFileSync(new URL(`json-${c}${SUFFIX[f.path]}`, OUTDIR), f.result.code);
                if (f.result.errors.length) log(`  ${f.path} errors: ${JSON.stringify(f.result.errors).slice(0, 400)}`);
                log('  ' + compare(f.path, f.result.code, `${expBase}${SUFFIX[f.path]}`));
                if (viaXmi[c]) log(`    same as the XMI path: ${viaXmi[c][f.path] === f.result.code}`);
            }
        }
        for (const s of silence) s.mockRestore();
        writeFileSync(LOG, lines.join('\n') + '\n');
    });
});
