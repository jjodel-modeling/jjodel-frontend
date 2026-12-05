/**
 * Shared harness of the lane L5 tests (P-2026-12-05-0302): the XMI and Ecore reader of fromTlm.test.ts, and the three
 * transformations the gate composes: Brief2SyncRTL.jjtl (the q5 oracle, fixtures/), Brief2TLM.jjtl (L4) and
 * TLM2SyncRTL.jjtl. Not a test file: every test that imports it mocks the joiner first, as fromTlm.test.ts does.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { JjtlLexer } from '../../../jjtl/lexer/lexer';
import { JjtlParser } from '../../../jjtl/parser/parser';
import { execute } from '../../../jjtl/executor/executor';
import { decodeGeneratorFile, resolveImported } from '../../../codegen/engine/generatorFile';
import { generateGenerator } from '../../../codegen/engine/generateFiles';

export const SYNCRTL_DIR = resolve(__dirname, '../../../../public/examples/syncrtl');
export const TLM_DIR = join(SYNCRTL_DIR, 'tlm');
export const FIX = join(TLM_DIR, 'fixtures');
export const REFINEMENT = join(TLM_DIR, 'refinement');

// ---------------------------------------------------------------- XML and Ecore (fromTlm.test.ts lines 40-138)
type El = { tag: string; attrs: Record<string, string>; children: El[] };
const ent = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#10;/g, '\n').replace(/&amp;/g, '&');
function parseXml(xml: string): El {
    const body = xml.replace(/<\?[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '');
    const root: El = { tag: '#doc', attrs: {}, children: [] };
    const stack: El[] = [root];
    for (const tok of body.match(/<[^>]+>/g) ?? []) {
        if (tok.startsWith('</')) { stack.pop(); continue; }
        const selfClosing = tok.endsWith('/>');
        const inner = tok.slice(1, selfClosing ? -2 : -1).trim();
        const tag = inner.split(/\s+/)[0];
        const attrs = Object.fromEntries([...inner.slice(tag.length).matchAll(/([\w:.-]+)\s*=\s*"([^"]*)"/g)].map(m => [m[1], ent(m[2])]));
        const el: El = { tag, attrs, children: [] };
        stack[stack.length - 1].children.push(el);
        if (!selfClosing) stack.push(el);
    }
    return root.children[0];
}
const local = (s: string) => s.split(':').pop()!;

interface EFeature { name: string; type: string; ref: boolean; many: boolean; containment: boolean }
interface EClass { name: string; features: EFeature[]; supers: string[]; abstract: boolean }
export function readEcore(path: string): Map<string, EClass> {
    const pkg = parseXml(readFileSync(path, 'utf8'));
    const own = new Map<string, EClass>();
    for (const c of pkg.children.filter(x => x.tag === 'eClassifiers' && x.attrs['xsi:type'] === 'ecore:EClass')) {
        own.set(c.attrs.name, {
            name: c.attrs.name,
            abstract: c.attrs.abstract === 'true',
            supers: (c.attrs.eSuperTypes ?? '').split(/\s+/).filter(Boolean).map(s => s.replace('#//', '')),
            features: c.children.filter(f => f.tag === 'eStructuralFeatures').map(f => ({
                name: f.attrs.name, type: (f.attrs.eType ?? '').split('//').pop()!, ref: f.attrs['xsi:type'] === 'ecore:EReference',
                many: f.attrs.upperBound === '-1' || Number(f.attrs.upperBound ?? 1) > 1, containment: f.attrs.containment === 'true',
            })),
        });
    }
    const all = (n: string): EFeature[] => { const c = own.get(n)!; return [...c.supers.flatMap(all), ...c.features]; };
    const ancestors = (n: string): string[] => own.get(n)!.supers.flatMap(s => [s, ...ancestors(s)]);
    return new Map([...own.values()].map(c => [c.name, { ...c, features: all(c.name), supers: ancestors(c.name) }]));
}

/** An XMI element as a nested object `{ __type, feature: value }`, typed by the metamodel. */
function nested(mm: Map<string, EClass>, el: El, fallback: string): any {
    const type = local(el.attrs['xsi:type'] ?? fallback);
    const cls = mm.get(type);
    if (!cls) throw new Error(`no class ${type} in the metamodel`);
    const o: any = { __type: type };
    for (const f of cls.features) {
        if (!f.ref) {
            const v = el.attrs[f.name];
            if (v !== undefined) o[f.name] = f.type === 'EInt' || f.type === 'ELong' ? parseInt(v, 10) : f.type === 'EBoolean' ? v === 'true' : v;
        } else {
            const kids = el.children.filter(ch => local(ch.tag) === f.name).map(ch => nested(mm, ch, f.type));
            if (f.many) o[f.name] = kids;
            else if (kids.length) o[f.name] = kids[0];
        }
    }
    return o;
}

/** The executor's flat source: one record per object, children by `{ __ref }`; ids unique across the roots. */
function flatten(roots: any[]): any[] {
    const out: any[] = [];
    let n = 0;
    const visit = (o: any, container: string | null): string => {
        const id = `S${++n}`;
        const rec: any = { id, name: o.name ?? null, className: o.__type, __type: o.__type };
        out.push(rec);
        if (container) rec._containerId = container;
        for (const [k, v] of Object.entries(o)) {
            if (k === '__type') continue;
            if (v && typeof v === 'object' && !Array.isArray(v) && '__type' in (v as any)) rec[k] = { __ref: visit(v, id) };
            else if (Array.isArray(v) && v.length && v[0] && typeof v[0] === 'object') rec[k] = v.map(c => ({ __ref: visit(c, id) }));
            else rec[k] = v;
        }
        return id;
    };
    for (const r of roots) visit(r, null);
    return out;
}

function targetOf(mm: Map<string, EClass>): any {
    return {
        classes: [...mm.values()].map(c => ({
            className: 'DClass', name: c.name, isAbstract: c.abstract, extends: c.supers.map(name => ({ name })),
            allAttributes: c.features.filter(f => !f.ref).map(f => ({ name: f.name, type: { name: f.type }, upperBound: f.many ? -1 : 1 })),
            allReferences: c.features.filter(f => f.ref).map(f => ({ name: f.name, type: { name: f.type }, composition: f.containment, upperBound: f.many ? -1 : 1 })),
        })),
    };
}

export const strip = (x: any): any => Array.isArray(x) ? x.map(strip)
    : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => (!k.startsWith('__') || k === '__type') && k !== 'className').map(([k, v]) => [k, strip(v)]))
    : x;

/** kcompare.py's normal form (q5 probe): no bookkeeping keys, no null values, no `monitor: false`. */
export const norm = (x: any): any => Array.isArray(x) ? x.map(norm)
    : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k, v]) => !(k.startsWith('__') && k !== '__type') && k !== 'className' && !(k === 'monitor' && v === false) && v !== null && v !== undefined).map(([k, v]) => [k, norm(v)]))
    : x;
/** kcompare.py's structural walk (q5 probe): one line per difference, by path. */
export function walk(a: any, b: any, p: string, diffs: string[]): void {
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

// ---------------------------------------------------------------- the transformations
const briefMM = readEcore(join(TLM_DIR, 'Brief.ecore'));
const tlmMM = readEcore(join(TLM_DIR, 'TLM.ecore'));
const rtlMM = readEcore(join(SYNCRTL_DIR, 'SyncRTL.ecore'));
const tlmLibrary = nested(briefMM, parseXml(readFileSync(join(TLM_DIR, 'library-tlm.xmi'), 'utf8')), 'Library');

const parsed = new Map<string, any>();
function astOf(path: string): any {
    if (!parsed.has(path)) {
        const src = readFileSync(path, 'utf8');
        const { tokens } = new JjtlLexer(src).tokenize();
        const { ast, errors } = new JjtlParser(tokens, src).parse();
        if (errors.length) throw new Error(`${path} does not parse: ${JSON.stringify(errors).slice(0, 600)}`);
        parsed.set(path, ast);
    }
    return parsed.get(path);
}

export interface Run { root: any; warnings: string[]; errors: string[] }
async function run(path: string, roots: any[], target: Map<string, EClass>, rootType: string): Promise<Run> {
    const res: any = await execute(astOf(path), flatten(roots), targetOf(target));
    const out = strip(res.targetModel?.roots ?? []);
    return { root: out.find((x: any) => x?.__type === rootType), warnings: (res.warnings ?? []).map(String), errors: (res.errors ?? []).map(String) };
}

export const BRIEFS = readdirSync(FIX).filter(f => f.endsWith('.xmi')).map(f => f.slice(0, -4)).sort();
export function readBrief(brief: string): any {
    return nested(briefMM, parseXml(readFileSync(join(FIX, `${brief}.xmi`), 'utf8')), 'Brief');
}

/** The q5 oracle: the Brief lowered in one step by micron-proto's Brief2SyncRTL.jjtl. */
export const briefToSyncRtl = (brief: any): Promise<Run> => run(join(FIX, 'Brief2SyncRTL.jjtl'), [brief], rtlMM, 'Module');
/** Lane L4: the Brief to its TLM model, with the template-free library as a second root. */
export const briefToTlm = (brief: any): Promise<Run> => run(join(TLM_DIR, 'Brief2TLM.jjtl'), [brief, tlmLibrary], tlmMM, 'Program');
/**
 * The realization a TLM model is lowered with: a Brief holding the kernel Brief's template and its library without
 * requirement patterns, and nothing else (the name, items, picks, parameters and requirements are the TLM model's).
 */
export const realizationOf = (brief: any) => ({
    __type: 'Brief', name: brief.realization?.name ?? 'realization', params: [], picks: [], items: [], requirements: [],
    lib: { ...brief.lib, patterns: [] }, realization: brief.realization,
});
/** Lane L5: the TLM model and a realization to SyncRTL (the design; observers are added by tlmObservers). */
export const tlmToSyncRtl = (tlm: any, realization: any): Promise<Run> =>
    run(join(TLM_DIR, 'TLM2SyncRTL.jjtl'), [tlm, realization], rtlMM, 'Module');

// ---------------------------------------------------------------- SyncRTL to SMV, and nuXmv
const syncrtlGenerator = (() => {
    const d = decodeGeneratorFile(readFileSync(join(SYNCRTL_DIR, 'generator-syncrtl.json'), 'utf8'));
    return resolveImported(d.generators[0], 'syncrtl').generator;
})();

/**
 * The record the generator's templates read (syncrtl.test.ts recordOf, built here from a nested module instead of a
 * D-layer): one shell per class with its supertypes and instances, one handle per object with its `instanceOf` and
 * every feature of its class by name (a reference to the handle, a many-valued feature a list).
 */
function recordOfModule(module: any): Record<string, any> {
    const shells = new Map<string, any>([...rtlMM.values()].map(c => [c.name, { name: c.name, isAbstract: c.abstract, isInterface: false, superTypes: [] as any[], instances: [] as any[], allInstances: [] as any[] }]));
    for (const c of rtlMM.values()) shells.get(c.name).superTypes = c.supers.map(s => shells.get(s));
    const handles: any[] = [];
    let n = 0;
    const visit = (o: any): any => {
        const cls = rtlMM.get(o.__type);
        if (!cls) throw new Error(`no SyncRTL class ${o.__type}`);
        const h: any = { id: `R${++n}`, __type: 'Object', name: o.name ?? null, instanceOf: shells.get(cls.name) };
        handles.push(h);
        shells.get(cls.name).instances.push(h);
        for (const c of [cls.name, ...cls.supers]) shells.get(c).allInstances.push(h);
        for (const f of cls.features) {
            const v = o[f.name];
            if (f.ref) h[f.name] = f.many ? (v ?? []).map(visit) : v ? visit(v) : null;
            else h[f.name] = f.many ? (v ?? []) : v ?? null;
        }
        return h;
    };
    visit(module);
    const out: Record<string, any> = { instances: handles, classes: [...shells.values()] };
    for (const s of shells.values()) out[s.name] = s;
    return out;
}

/** The nuXmv text of a SyncRTL module, by the generator stored with the SyncRTL example (entry `smv`). */
export function smvOf(module: any): string {
    const res = generateGenerator(recordOfModule(module), {}, '', syncrtlGenerator);
    const f = res.files.find(x => x.path === 'design.smv');
    if (!f || f.result.errors.length) throw new Error(`smv generation failed: ${JSON.stringify(f?.result.errors ?? res).slice(0, 600)}`);
    return f.result.code;
}

export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const NUXMV_MS = 60_000;
export function nuxmvBin(): string | null {
    if (process.env.NUXMV && existsSync(process.env.NUXMV)) return process.env.NUXMV;
    for (const dir of (process.env.PATH ?? '').split(':')) if (dir && existsSync(join(dir, 'nuXmv'))) return join(dir, 'nuXmv');
    return null;
}
export interface Verdicts { sha256: string; verdicts?: Record<string, boolean>; skipped?: string; ms?: number; skippedProps?: string[] }
/** nuXmv on `smv`, one check per property (INVAR by check_invar, LTL by check_ltlspec), 60 s at most. */
export function runNuxmv(name: string, smv: string, props: { name: string; kind: string }[], engine: 'bdd' | 'ic3' = 'bdd'): Verdicts {
    if (engine === 'ic3') {
        // IC3 runs one property at a time, 60 s each: a property over the cap is recorded as skipped, the others keep
        // their verdicts.
        const verdicts: Record<string, boolean> = {}, skippedProps: string[] = [];
        const t0 = Date.now();
        for (const p of props.filter(q => q.kind !== 'ASSUME')) {
            const v = runNuxmv(`${name}.${p.name}`, smv, [p, ...props.filter(q => q.kind === 'ASSUME')], 'ic3-one' as any);
            if (v.skipped) skippedProps.push(p.name);
            else verdicts[p.name] = v.verdicts![p.name];
        }
        return { sha256: sha(smv), verdicts, ...(skippedProps.length ? { skippedProps } : {}), ms: Date.now() - t0 };
    }
    const dir = join(tmpdir(), 'tlm2syncrtl_P-2026-12-05-0302', 'smv');
    mkdirSync(dir, { recursive: true });
    const smvPath = join(dir, `${name}.smv`), cmdPath = join(dir, `${name}.cmd`);
    writeFileSync(smvPath, smv);
    const checked = props.filter(p => p.kind !== 'ASSUME');
    const check = (p: { name: string; kind: string }) => ((engine as string) === 'ic3-one' ? (p.kind === 'INVAR' ? 'check_invar_ic3' : 'check_ltlspec_ic3')
        : p.kind === 'INVAR' ? 'check_invar' : 'check_ltlspec');
    writeFileSync(cmdPath, [(engine as string) === 'ic3-one' ? 'go_msat' : 'go', ...checked.map(p => `${check(p)} -P ${p.name}`), 'quit'].join('\n') + '\n');
    const bin = nuxmvBin();
    if (!bin) throw new Error('nuXmv not found');
    const t0 = Date.now();
    let text: string;
    try {
        text = execFileSync(bin, ['-source', cmdPath, smvPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: NUXMV_MS, maxBuffer: 64 << 20 });
    } catch (e: any) {
        const ms = Date.now() - t0;
        if (ms >= NUXMV_MS - 500) return { sha256: sha(smv), skipped: `over ${NUXMV_MS / 1000} s`, ms };
        throw new Error(`nuXmv failed on ${name}: ${String(e.stderr ?? e).slice(0, 600)}`);
    }
    writeFileSync(join(dir, `${name}.log`), text);
    // A property may print over several lines (an SMV case): one verdict per `-- invariant ... is <v>` block.
    const lines = [...text.matchAll(/^-- (?:invariant|specification) [\s\S]*? is (true|false)\s*$/gm)].map(m => m[1]);
    if (lines.length !== checked.length) throw new Error(`${name}: ${lines.length} verdicts for ${checked.length} properties (log ${join(dir, name + '.log')})`);
    return { sha256: sha(smv), verdicts: Object.fromEntries(checked.map((p, i) => [p.name, lines[i] === 'true'])), ms: Date.now() - t0 };
}
