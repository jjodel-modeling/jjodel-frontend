/**
 * Probe of P-2026-12-04-1748 (SyncRTL in Jjodel discovery), question 5. Read-only on the product code; runs from this
 * folder with vitest's globals:
 *
 *   cd frontend && PROTO=/Users/alfonso/Downloads/micron-proto [MODELS=arb3_rr,rv_pf4] node scripts/run-quiet.mjs \
 *     syncrtl-q5 -- node node_modules/vitest/vitest.mjs run --root ../docs/discovery/harness --globals \
 *     --environment node probe_2026-12-04_syncrtl_q5
 *
 * Replaces the prototype's Python front end of tools/kernel/regress.sh (kxmi.py read, kflatten.py, kcompare.py) with
 * the trunk's importers, so that no Python runs:
 *   - metamodels/Brief.ecore through EcoreService.importFromXML (up to the JSON handed to EcoreParser, as in q1);
 *   - each models/kernel/<t>.xmi through XMIService.importM1FromXML (path A), and, as a control, through a direct
 *     port of kxmi.py read driven by the same Ecore (path B); A and B are compared;
 *   - the nested model flattened as kflatten.py does, then transformation/Brief2SyncRTL.jjtl through the trunk's
 *     JjtlLexer, JjtlParser and execute with probes/syncrtl-classes.json, as probes/hwproto_kernel.test.ts does;
 *   - the Module root compared with the prototype's reference by kcompare.py's norm and walk.
 * Expected differences per regress.sh: 0, except *_p<k> (2) and *_a<k> (1).
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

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
        for (let i = 0; d && d.className !== 'DModel' && i < 400; i++) d = S.lookup[d.father];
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
        EcoreParser: { parse: (json: any) => { S.ecoreJson = json; return [{ id: 'MM_Brief', className: 'DModel', name: 'Brief' }]; } },
        Defaults: { primitiveTypeIds: new Set<string>(), Pointer_EXPRESSION: 'Pointer_EXPRESSION', Pointer_ACTION: 'Pointer_ACTION' },
        U: { asNumber: (v: any) => (typeof v === 'number' ? v : +v) },
    };
    return { S, stubs };
});

vi.mock('../../../frontend/src/joiner', () => new Proxy({}, {
    get: (_t, k) => (k === 'then' ? undefined : k in fake.stubs ? fake.stubs[k as string] : class Stub { static cname = String(k); }),
    has: () => true,
}));

// ---- Minimal DOMParser (as in q1): elements, attributes, comments, the five predefined entities. ----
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
import { JjtlLexer } from '../../../frontend/src/jjtl/lexer/lexer';
import { JjtlParser } from '../../../frontend/src/jjtl/parser/parser';
import { execute } from '../../../frontend/src/jjtl/executor/executor';

const PROTO = process.env.PROTO ?? '/Users/alfonso/Downloads/micron-proto';
const LOG = new URL('./probe_2026-12-04_syncrtl_q5_jjtl.out.txt', import.meta.url);
const lines: string[] = [];
const log = (s = ''): void => { lines.push(s); };
const many = (v: any): any[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

// ---- The metamodel from the JSON EcoreService hands to EcoreParser (as in q1). ----
function metamodelFromEcoreJson(json: any): any {
    const classes: any[] = [];
    const byName = new Map<string, any>();
    const enums = new Map<string, any>();
    for (const c of many(json.eClassifiers)) {
        const kind = c['-xsi:type'];
        const name = c['-name'];
        if (kind === 'ecore:EEnum') {
            enums.set(name, { id: `E_${name}`, name, isEnum: true, literals: many(c.eLiterals).map((l: any) => ({ id: `L_${name}_${l['-name']}`, name: l['-name'] })) });
        } else if (kind !== 'ecore:EDataType') {
            const cls = { id: `C_${name}`, name, abstract: c['-abstract'] === 'true', interface: c['-interface'] === 'true', raw: c, superclasses: [] as any[], ownAttributes: [] as any[], ownReferences: [] as any[], allAttributes: [] as any[], allReferences: [] as any[] };
            classes.push(cls);
            byName.set(name, cls);
        }
    }
    const typeOf = (eType: string): any => {
        const local = /^#\/\/(\w+)$/.exec(eType);
        if (local) return byName.get(local[1]) ?? enums.get(local[1]) ?? null;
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
    return { id: 'MM_Brief', name: json['-name'], uri: json['-nsURI'], classes, enums, byName };
}

const isMany = (f: any) => f.upperBound === -1 || f.upperBound > 1;

// ---- Path A: the importer's lookup back to the nested JSON kxmi.py read writes. ----
function nestedFromLookup(mm: any, objId: string): any {
    const featById = new Map<string, any>();
    for (const c of mm.classes) for (const f of [...c.allAttributes, ...c.allReferences]) featById.set(f.id, f);
    const literalName = new Map<string, string>();
    for (const e of mm.enums.values()) for (const l of e.literals) literalName.set(l.id, l.name);
    const visit = (id: string): any => {
        const d = fake.S.lookup[id];
        const cls = mm.classes.find((c: any) => c.id === d.instanceof);
        const o: any = { __type: cls.name };
        const slots = new Map<string, any>(d.features.map((vid: string) => [fake.S.lookup[vid].instanceof, fake.S.lookup[vid]]));
        for (const f of cls.allAttributes) {
            const v = slots.get(f.id)?.values ?? [];
            if (v.length) o[f.name] = f.type?.isEnum ? literalName.get(v[0]) ?? v[0] : v[0];
        }
        for (const f of cls.allReferences) {
            const kids = (slots.get(f.id)?.values ?? []).map(visit);
            if (isMany(f)) o[f.name] = kids;
            else if (kids.length) o[f.name] = kids[0];
        }
        return o;
    };
    return visit(objId);
}

// ---- Path B: a port of kxmi.py read, driven by the same Ecore. ----
function nestedFromXml(mm: any, el: El, fallback: string): any {
    const xsiType = el.attributes.find(a => a.name === 'xsi:type')?.value;
    const name = (xsiType ?? fallback).split(':').pop()!;
    const cls = mm.byName.get(name);
    const o: any = { __type: name };
    for (const f of cls.allAttributes) {
        const a = el.attributes.find(x => x.name === f.name);
        if (!a) continue;
        const t = f.type?.name;
        o[f.name] = t === 'EInt' || t === 'ELong' ? parseInt(a.value, 10) : t === 'EBoolean' ? a.value === 'true' : a.value;
    }
    for (const f of cls.allReferences) {
        const kids = el.children.filter(ch => ch.tagName.split(':').pop() === f.name).map(ch => nestedFromXml(mm, ch, f.type.name));
        if (isMany(f)) o[f.name] = kids;
        else if (kids.length) o[f.name] = kids[0];
    }
    return o;
}

// ---- kflatten.py ----
function flatten(root: any): any[] {
    const out: any[] = [];
    let n = 0;
    const visit = (o: any, container: string | null): string => {
        const oid = `S${++n}`;
        const rec: any = { id: oid, name: o.name ?? null, className: o.__type, __type: o.__type };
        out.push(rec);
        if (container) rec._containerId = container;
        for (const [k, v] of Object.entries(o)) {
            if (k === '__type') continue;
            if (v && typeof v === 'object' && !Array.isArray(v) && '__type' in (v as any)) rec[k] = { __ref: visit(v, oid) };
            else if (Array.isArray(v) && v.length && v[0] && typeof v[0] === 'object') rec[k] = v.map(c => ({ __ref: visit(c, oid) }));
            else rec[k] = v;
        }
        return oid;
    };
    visit(root, null);
    return out;
}

// ---- kcompare.py ----
const norm = (x: any): any => Array.isArray(x) ? x.map(norm)
    : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k, v]) => !(k.startsWith('__') && k !== '__type') && k !== 'className' && !(k === 'monitor' && v === false) && v !== null && v !== undefined).map(([k, v]) => [k, norm(v)]))
    : x;
const count = (x: any): number => Array.isArray(x) ? x.reduce((n, v) => n + count(v), 0)
    : x && typeof x === 'object' ? ('__type' in x ? 1 : 0) + Object.values(x).reduce((n: number, v) => n + count(v), 0) : 0;
function walk(a: any, b: any, p: string, diffs: string[]): void {
    const kind = (v: any) => (Array.isArray(v) ? 'list' : v === null ? 'null' : typeof v);
    const show = (v: any) => (v && typeof v === 'object' ? 'obj' : JSON.stringify(v));
    if (kind(a) !== kind(b)) { diffs.push(`${p}: ${show(a)} vs ${show(b)}`); return; }
    if (Array.isArray(a)) {
        if (a.length !== b.length) diffs.push(`${p}: len ${a.length} vs len ${b.length}`);
        for (let i = 0; i < Math.min(a.length, b.length); i++) walk(a[i], b[i], `${p}[${i}]`, diffs);
    } else if (a && typeof a === 'object') {
        for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
            if (!(k in a) || !(k in b)) diffs.push(`${p}.${k}: ${k in a ? show(a[k]) : '<absent>'} vs ${k in b ? show(b[k]) : '<absent>'}`);
            else walk(a[k], b[k], `${p}.${k}`, diffs);
        }
    } else if (a !== b) diffs.push(`${p}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
}

const refOf = (base: string) => base.startsWith('rv_') ? `${PROTO}/out/rv/${base}-syncrtl.json`
    : base.startsWith('core_') ? `${PROTO}/out/core/${base}-syncrtl.json`
    : base === 'arbiter3' ? `${PROTO}/out/arb3-syncrtl.json` : `${PROTO}/out/${base}-syncrtl.json`;

describe('Brief2SyncRTL.jjtl on the trunk, kernel Briefs read by the trunk importers', () => {
    it('runs and writes its findings', async () => {
        const silence = [vi.spyOn(console, 'warn').mockImplementation(() => {}), vi.spyOn(console, 'info').mockImplementation(() => {}), vi.spyOn(console, 'log').mockImplementation(() => {})];
        const ecore = EcoreService.importFromXML(readFileSync(`${PROTO}/metamodels/Brief.ecore`, 'utf8'), 'Brief');
        const mm = metamodelFromEcoreJson(fake.S.ecoreJson);
        log(`## Brief.ecore: success=${ecore.success} errors=${JSON.stringify(ecore.errors)}; ${mm.classes.length} classes, nsURI ${mm.uri}`);
        fake.S.packages = [{ __raw: { uri: mm.uri, name: mm.name }, model: mm }];
        for (const c of mm.classes) fake.S.classesById.set(c.id, c);

        const src = readFileSync(`${PROTO}/transformation/Brief2SyncRTL.jjtl`, 'utf8').trim();
        const { tokens } = new JjtlLexer(src).tokenize();
        const { ast, errors } = new JjtlParser(tokens, src).parse();
        log(`## Brief2SyncRTL.jjtl: ${src.split('\n').length} lines, ${tokens.length} tokens, parse errors ${errors.length}${errors.length ? ' ' + JSON.stringify(errors).slice(0, 600) : ''}`);
        const classes = JSON.parse(readFileSync(`${PROTO}/probes/syncrtl-classes.json`, 'utf8'));

        const only = process.env.MODELS ? new Set(process.env.MODELS.split(',')) : null;
        const names = readdirSync(`${PROTO}/models/kernel`).filter(f => f.endsWith('.xmi')).map(f => f.slice(0, -4)).filter(t => !only || only.has(t)).sort();
        let ok = 0;
        for (const t of names) {
            log('');
            const base = t.replace(/_[pa][0-9]+$/, '');
            const want = /_p[0-9]+$/.test(t) ? 2 : /_a[0-9]+$/.test(t) ? 1 : 0;
            const text = readFileSync(`${PROTO}/models/kernel/${t}.xmi`, 'utf8');
            fake.S.pending = {};
            const r = (XMIService as any).importM1FromXML(text, t);
            const modelId = Object.values(fake.S.lookup).filter((d: any) => d.className === 'DModel' && d.name === t).pop()?.id as string;
            const objs: string[] = modelId ? fake.S.lookup[modelId].objects : [];
            const rootIds = objs.filter(id => fake.S.lookup[fake.S.lookup[id].father]?.className === 'DModel');
            const viaA = rootIds.length === 1 ? nestedFromLookup(mm, rootIds[0]) : null;
            const viaB = nestedFromXml(mm, parseXml(text), parseXml(text).tagName);
            const ab: string[] = [];
            if (viaA) walk(norm(viaB), norm(viaA), '', ab);
            log(`### ${t}: XMI import success=${r.success} objects=${objs.length} roots=${rootIds.length} errors=${JSON.stringify(r.errors ?? []).slice(0, 300)}; ` +
                `importer vs kxmi port: ${viaA ? `${ab.length} differences` : 'no single root'}${ab.length ? ' ' + ab.slice(0, 5).join(' | ') : ''}`);
            const flat = flatten(viaA && ab.length === 0 ? viaA : viaB);
            const t0 = performance.now();
            let res: any;
            try { res = await execute(ast!, JSON.parse(JSON.stringify(flat)), classes); }
            catch (e: any) { log(`execute threw: ${String(e?.stack ?? e).slice(0, 600)}`); continue; }
            const ms = Math.round(performance.now() - t0);
            log(`source ${flat.length} flat objects (${viaA && ab.length === 0 ? 'importer' : 'kxmi port'}); execute ${ms} ms, success=${res.success}, warnings ${res.warnings?.length ?? 0}, errors ${(res.errors ?? []).length}`);
            for (const w of (res.warnings ?? []).slice(0, 3)) log(`  WARN ${String(w).slice(0, 300)}`);
            for (const e of (res.errors ?? []).slice(0, 3)) log(`  ERR ${String(e).slice(0, 300)}`);
            const strip = (x: any): any => Array.isArray(x) ? x.map(strip) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => (!k.startsWith('__') || k === '__type') && k !== 'className').map(([k, v]) => [k, strip(v)])) : x;
            const roots = strip(res.targetModel?.roots ?? []);
            const mod = roots.find((x: any) => x?.__type === 'Module');
            const refPath = refOf(base);
            if (!mod || !existsSync(refPath)) { log(`no Module root (${roots.length} roots) or no reference ${refPath}`); continue; }
            const a = norm(JSON.parse(readFileSync(refPath, 'utf8')));
            const b = norm(mod);
            const diffs: string[] = [];
            walk(a, b, '', diffs);
            const verdict = diffs.length === want ? 'OK' : 'FAIL';
            if (verdict === 'OK') ok++;
            log(`${verdict} vs ${refPath.replace(PROTO + '/', '')}: objects ref ${count(a)} out ${count(b)}, differences ${diffs.length} (expected ${want})`);
            for (const d of diffs.slice(0, 8)) log(`  ${d.slice(0, 300)}`);
        }
        log('');
        log(`## ${ok} of ${names.length} kernel Briefs match their reference as regress.sh defines it`);
        silence.forEach(s => s.mockRestore());
        writeFileSync(LOG, lines.join('\n') + '\n');
    }, 1_800_000);
});
