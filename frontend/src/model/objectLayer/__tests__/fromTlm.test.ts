/**
 * fromTlm: the bridge TLM -> OlProgram, and the gate of lane L4 (P-2026-12-05-0006) on the 21 kernel Briefs:
 * Brief2TLM.jjtl runs on every Brief (with the template-free library rv32i.tlm as a second root of the source),
 * the bridge and olToSmv accept every result, the arbiters' nuXmv verdicts equal micron-proto's, every core pick
 * has its decode and `not halted` holds.
 *
 * nuXmv runs only with TLM_WRITE_ORACLE=1: each run (60 s at most, else recorded as skipped) writes its verdicts
 * and the sha256 of the .smv it checked to fixtures/nuxmv-oracle.json. Without it the test checks that every .smv
 * still has the sha256 the oracle recorded, and reads the verdicts from the oracle.
 *
 * The joiner is mocked as in docs/discovery/harness/probe_2026-12-04_syncrtl_q5_jjtl.test.ts: the JjTL executor
 * needs U.asNumber only. XMI and Ecore are read by a small reader of this file, driven by Brief.ecore.
 */
import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

vi.mock('../../../joiner', () => new Proxy({}, {
    get: (_t, k) => (k === 'then' ? undefined : k === 'U' ? { asNumber: (v: unknown) => (typeof v === 'number' ? v : +(v as number)) } : class Stub { static cname = String(k); }),
    has: () => true,
}));

import { JjtlLexer } from '../../../jjtl/lexer/lexer';
import { JjtlParser } from '../../../jjtl/parser/parser';
import { execute } from '../../../jjtl/executor/executor';
import { parseExpressionStrict } from '../../../jjel/parser/parser';
import { decodeConditions, formulaOf, fromTlm } from '../fromTlm';
import type { TlmElement } from '../fromTlm';
import { olToSmv } from '../olToSmv';

const TLM_DIR = resolve(__dirname, '../../../../public/examples/syncrtl/tlm');
const FIX = join(TLM_DIR, 'fixtures');
const ORACLE = join(FIX, 'nuxmv-oracle.json');
const WRITE = process.env.TLM_WRITE_ORACLE === '1';
const NUXMV_MS = 60_000;

// ---------------------------------------------------------------- XML and Ecore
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
function readEcore(path: string): Map<string, EClass> {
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

/** TLM.ecore as the executor's target metamodel. */
function targetOf(mm: Map<string, EClass>): any {
    return {
        classes: [...mm.values()].map(c => ({
            className: 'DClass', name: c.name, isAbstract: c.abstract, extends: c.supers.map(name => ({ name })),
            allAttributes: c.features.filter(f => !f.ref).map(f => ({ name: f.name, type: { name: f.type }, upperBound: f.many ? -1 : 1 })),
            allReferences: c.features.filter(f => f.ref).map(f => ({ name: f.name, type: { name: f.type }, composition: f.containment, upperBound: f.many ? -1 : 1 })),
        })),
    };
}

const strip = (x: any): any => Array.isArray(x) ? x.map(strip)
    : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => (!k.startsWith('__') || k === '__type') && k !== 'className').map(([k, v]) => [k, strip(v)]))
    : x;
const strings = (x: any): string[] => Array.isArray(x) ? x.flatMap(strings)
    // `name` is an identifier, not an expression: the rv32i items `and` and `or` are operation names.
    : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => k === 'name' ? [] : strings(v)) : typeof x === 'string' ? [x] : [];

// ---------------------------------------------------------------- nuXmv
interface OracleEntry { sha256: string; verdicts?: { name: string; holds: boolean }[]; skipped?: string; ms?: number }
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
function nuxmvBin(): string | null {
    if (process.env.NUXMV && existsSync(process.env.NUXMV)) return process.env.NUXMV;
    for (const dir of (process.env.PATH ?? '').split(':')) if (dir && existsSync(join(dir, 'nuXmv'))) return join(dir, 'nuXmv');
    return null;
}
let nuxmvVersion = 'nuXmv';
function runNuxmv(name: string, smv: string, names: string[]): OracleEntry {
    const dir = join(tmpdir(), 'brief2tlm_P-2026-12-05-0006');
    mkdirSync(dir, { recursive: true });
    const smvPath = join(dir, `${name}.smv`), cmdPath = join(dir, `${name}.cmd`);
    writeFileSync(smvPath, smv);
    writeFileSync(cmdPath, ['go', 'check_invar', 'quit'].join('\n') + '\n');
    const bin = nuxmvBin();
    if (!bin) throw new Error('nuXmv not found: TLM_WRITE_ORACLE=1 needs it');
    const t0 = Date.now();
    let text: string;
    try {
        text = execFileSync(bin, ['-source', cmdPath, smvPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: NUXMV_MS, maxBuffer: 64 << 20 });
    } catch (e: any) {
        const ms = Date.now() - t0;
        if (ms >= NUXMV_MS - 500) return { sha256: sha(smv), skipped: `over ${NUXMV_MS / 1000} s`, ms };
        throw new Error(`nuXmv failed on ${name}: ${String(e.stderr ?? e).slice(0, 400)}`);
    }
    writeFileSync(join(dir, `${name}.log`), text);
    nuxmvVersion = text.split('\n').find(l => /This is nuXmv/.test(l))?.replace(/^\*+\s*/, '').trim() ?? nuxmvVersion;
    // olToSmv prints its own INVARSPEC !halted first, then the program's properties in order.
    const all = text.split('\n').filter(l => /^-- invariant .* is (true|false)$/.test(l));
    if (!/^-- invariant !halted /.test(all[0] ?? '')) throw new Error(`${name}: the back end's !halted is not the first invariant`);
    const lines = all.slice(1);
    if (lines.length !== names.length) throw new Error(`${name}: ${lines.length} verdicts for ${names.length} properties`);
    return { sha256: sha(smv), verdicts: names.map((n, i) => ({ name: n, holds: lines[i].endsWith('is true') })), ms: Date.now() - t0 };
}

// ---------------------------------------------------------------- the pipeline
const briefMM = readEcore(join(TLM_DIR, 'Brief.ecore'));
const tlmMM = readEcore(join(TLM_DIR, 'TLM.ecore'));
const library = nested(briefMM, parseXml(readFileSync(join(TLM_DIR, 'library-tlm.xmi'), 'utf8')), 'Library');
const source = readFileSync(join(TLM_DIR, 'Brief2TLM.jjtl'), 'utf8');

async function briefToTlm(brief: string): Promise<{ tlm: any; warnings: string[]; errors: string[] }> {
    const root = nested(briefMM, parseXml(readFileSync(join(FIX, `${brief}.xmi`), 'utf8')), 'Brief');
    const { tokens } = new JjtlLexer(source).tokenize();
    const { ast, errors } = new JjtlParser(tokens, source).parse();
    if (errors.length) throw new Error(`Brief2TLM.jjtl does not parse: ${JSON.stringify(errors).slice(0, 600)}`);
    const res: any = await execute(ast!, flatten([root, library]), targetOf(tlmMM));
    const roots = strip(res.targetModel?.roots ?? []);
    return { tlm: roots.find((x: any) => x?.__type === 'Program'), warnings: (res.warnings ?? []).map(String), errors: (res.errors ?? []).map(String) };
}

const BRIEFS = readdirSync(FIX).filter(f => f.endsWith('.xmi')).map(f => f.slice(0, -4)).sort();
const expected = JSON.parse(readFileSync(join(FIX, 'expected-verdicts.json'), 'utf8')).briefs as Record<string, { source: string; verdicts: Record<string, 'holds' | 'fails'> }>;

// ---------------------------------------------------------------- the bridge on its own
describe('fromTlm, the bridge', () => {
    const tiny = (extra: Partial<Record<string, unknown>> = {}): TlmElement => ({
        name: 'tiny',
        inputs: [{ name: 'instr', type: 'word', width: 8 }],
        classes: [{
            name: 'C',
            states: [{ name: 'n', type: 'range', lo: 0, hi: 3, init: '0' }],
            operations: [{
                name: 'inc', origin: 'Item:INC', guard: 'self.[n] < 3', body: [{ target: 'self.[n]', value: 'self.[n] + 1' }],
                decode: { inputName: 'instr', mask: 0b11110001, match: 0b10100001 }, transaction: { initiator: 'cpu' },
            }],
        }],
        objects: [{ name: 'c', type: 'C' }],
        properties: [{ name: 'p', kind: 'invar', formula: 'c.[n] <= 3' }, { name: 'no_halt', kind: 'invar', formula: 'not halted' }],
        ...extra,
    });

    it('decode is one slice comparison per maximal run of mask bits', () => {
        expect(decodeConditions('instr', 0b11110001n, 0b10100001n, 8)).toEqual(['input.instr.slice(0, 0) == bits(1, 1)', 'input.instr.slice(7, 4) == bits(4, 10)']);
        expect(decodeConditions('instr', 0n, 5n, 8)).toEqual([]);
    });

    it('formulas: halted and temporal calls are the skeleton, the rest atoms', () => {
        const f = (s: string) => formulaOf(parseExpressionStrict(s).expression!);
        expect(f('not halted')).toEqual({ kind: 'not', arg: { kind: 'halted' } });
        expect(f('c.[n] <= 3').kind).toBe('atom');
        const g = f('G(F(c.[n] == 0))');
        expect(g.kind).toBe('G');
        expect((g as any).arg.kind).toBe('F');
    });

    it('a small model: guard with decode, transaction and origin as comments, interleave', () => {
        const r = fromTlm(tiny());
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        expect(r.program.stepMode).toBe('interleave');
        expect(r.program.objects[0].comments).toEqual({ inc: 'transaction, initiator cpu; origin Item:INC' });
        const smv = olToSmv(r.program);
        expect(smv.ok).toBe(true);
    });

    it('a text that does not parse is a defect, not a throw', () => {
        const r = fromTlm(tiny({ properties: [{ name: 'bad', kind: 'invar', formula: 'c.[n] <=' }] }));
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.defects[0].code).toBe('tlm-parse');
    });
});

// ---------------------------------------------------------------- the gate on the 21 kernel Briefs
describe('Brief2TLM on the 21 kernel Briefs', () => {
    it('the expected verdicts transcribe the micron-proto copies', () => {
        for (const [brief, e] of Object.entries(expected)) {
            if (!e.source.endsWith('.nuxmv.md') || e.source.includes('/')) continue;
            const md = readFileSync(join(FIX, e.source), 'utf8');
            const read = Object.fromEntries([...md.matchAll(/^- (\w+) \(Requirement:\w+\): (holds|FAILS)$/gm)].map(m => [m[1], m[2] === 'holds' ? 'holds' : 'fails']));
            expect(read, brief).toEqual(e.verdicts);
        }
    });

    it('every Brief translates, bridges and prints; verdicts as recorded', async () => {
        expect(BRIEFS.length).toBe(21);
        const silence = [vi.spyOn(console, 'warn').mockImplementation(() => {}), vi.spyOn(console, 'info').mockImplementation(() => {}), vi.spyOn(console, 'log').mockImplementation(() => {})];
        const oracle: Record<string, OracleEntry> = WRITE || !existsSync(ORACLE) ? {} : JSON.parse(readFileSync(ORACLE, 'utf8')).briefs;
        const written: Record<string, OracleEntry> = {};
        try {
            for (const brief of BRIEFS) {
                const { tlm, errors } = await briefToTlm(brief);
                if (process.env.TLM_DUMP) writeFileSync(join(process.env.TLM_DUMP, `${brief}.tlm.json`), JSON.stringify(tlm, null, 1));
                expect(errors, brief).toEqual([]);
                expect(tlm, `${brief}: no Program`).toBeTruthy();
                // No placeholder left, no empty n-ary and()/or() (Alfonso, C-2026-12-04-0035, 2026-12-05 00:16).
                for (const s of strings(tlm)) {
                    expect(s, brief).not.toMatch(/[{}]|\bnull\b|\bundefined\b/);
                    expect(s, brief).not.toMatch(/\b(and|or)\s*\(\s*\)|\b(and|or)\s*(\)|$)|(^|\()\s*(and|or)\b|\(\s*\)\s*(and|or)\b/);
                }
                const r = fromTlm(tlm);
                expect(r.ok ? [] : r.defects.slice(0, 3), brief).toEqual([]);
                if (!r.ok) continue;
                const smv = olToSmv(r.program);
                expect(smv.ok ? [] : smv.defects.slice(0, 3), brief).toEqual([]);
                if (!smv.ok) continue;
                const names = (tlm.properties ?? []).map((p: any) => p.name as string);
                expect(names[names.length - 1], brief).toBe('no_halt');

                const isCore = (tlm.inputs ?? []).length > 0;
                if (isCore) {
                    const picks = (readFileSync(join(FIX, `${brief}.xmi`), 'utf8').match(/<picks /g) ?? []).length;
                    const ops = tlm.classes.find((c: any) => c.name === 'Hart').operations;
                    expect(ops.length, brief).toBe(picks);
                    for (const o of ops) expect(o.decode?.mask > 0, `${brief}.${o.name}: no decode`).toBe(true);
                }

                const entry = WRITE ? runNuxmv(brief, smv.smv, names) : oracle[brief];
                if (WRITE) written[brief] = entry;
                expect(entry, `${brief}: not in the oracle, run with TLM_WRITE_ORACLE=1`).toBeTruthy();
                expect(entry.sha256, `${brief}: the .smv changed since the oracle`).toBe(sha(smv.smv));
                if (entry.skipped) continue;
                const verdict = Object.fromEntries(entry.verdicts!.map(v => [v.name, v.holds]));
                expect(verdict.no_halt, `${brief}: not halted`).toBe(true);
                if (!isCore) {
                    const want = Object.fromEntries(Object.entries(expected[brief].verdicts).map(([k, v]) => [k, v === 'holds']));
                    const got = Object.fromEntries(Object.entries(verdict).filter(([k]) => k !== 'no_halt'));
                    expect(got, brief).toEqual(want);
                }
            }
        } finally {
            silence.forEach(s => s.mockRestore());
        }
        if (WRITE) {
            writeFileSync(ORACLE, JSON.stringify({
                comment: 'nuXmv verdicts on the SMV of Brief2TLM -> fromTlm -> olToSmv, written by fromTlm.test.ts with TLM_WRITE_ORACLE=1 (commands go, check_invar; 60 s each at most). Verdicts in property order.',
                nuxmv: nuxmvVersion,
                briefs: written,
            }, null, 1) + '\n');
        }
    }, 1_800_000);
});
