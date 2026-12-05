/**
 * Lane L5 (P-2026-12-05-0302), the verification part of the q5 gate: the module TLM2SyncRTL makes of a Brief's TLM
 * model, with the refinement observers of tlmObservers.ts in place of the library's requirement patterns, gives each
 * requirement the nuXmv verdict Brief2SyncRTL's module gives it. A requirement holds on the composed module when its
 * observer checks hold and every refinement obligation holds (they are what makes a TLM verdict transfer).
 *
 * Arbiter product check: the refinement obligations alone say that the cycle-level grant choice refines the TLM one;
 * positive control, the round-robin TLM model's observers over the fixed-priority design must fail them.
 *
 * nuXmv runs only with TLM_WRITE_ORACLE=1: each run (60 s at most, else recorded as skipped) writes its verdicts and
 * the sha256 of the .smv to fixtures/tlm2syncrtl-oracle.json. Without it the test checks that every .smv still has
 * the recorded sha256 and reads the verdicts from the file, as fromTlm.test.ts does for L4.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../joiner', () => new Proxy({}, {
    get: (_t, k) => (k === 'then' ? undefined : k === 'U' ? { asNumber: (v: unknown) => (typeof v === 'number' ? v : +(v as number)) } : class Stub { static cname = String(k); }),
    has: () => true,
}));

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BRIEFS, FIX, briefToSyncRtl, briefToTlm, readBrief, realizationOf, runNuxmv, sha, smvOf, tlmToSyncRtl } from './tlm2syncrtl.harness';
import type { Verdicts } from './tlm2syncrtl.harness';
import { tlmObservers, withObservers } from '../tlmObservers';

const ORACLE = join(FIX, 'tlm2syncrtl-oracle.json');
const WRITE = process.env.TLM_WRITE_ORACLE === '1';
const ONLY = process.env.MODELS ? new Set(process.env.MODELS.split(',')) : null;
const ARBITERS = ['arb3_fixed', 'arb3_fixed_a1', 'arb3_rr', 'arb3_rr_a1', 'arbiter3'];
const CORES = BRIEFS.filter(b => /^(core|rv)_/.test(b));

const oracle: Record<string, Verdicts> = existsSync(ORACLE) ? JSON.parse(readFileSync(ORACLE, 'utf8')) : {};
function verdicts(key: string, module: any, engine: 'bdd' | 'ic3' = 'bdd'): Verdicts {
    const smv = smvOf(module);
    const props = (module.properties ?? []).map((p: any) => ({ name: p.name, kind: p.kind }));
    // A .smv already recorded with the same sha256 keeps its verdicts: nuXmv runs again only on what changed.
    if (WRITE && oracle[key]?.sha256 !== sha(smv)) {
        oracle[key] = runNuxmv(key, smv, props, engine);
        writeFileSync(ORACLE, JSON.stringify(oracle, null, 1) + '\n');
    }
    const rec = oracle[key];
    expect(rec, `${key}: no recorded verdicts (run with TLM_WRITE_ORACLE=1)`).toBeTruthy();
    expect(rec.sha256, `${key}: the .smv changed since the verdicts were recorded`).toBe(sha(smv));
    return rec;
}

/** DUMP=1 writes the observers of every Brief to the temporary directory, for inspection. */
const DUMP = process.env.DUMP === '1' ? join(tmpdir(), 'tlm2syncrtl_P-2026-12-05-0532') : null;

/**
 * The observers generated for a Brief are not kept (they would ship with the build under public/): the oracle keeps
 * their sha256 under `<brief>.observers`, written with TLM_WRITE_ORACLE=1, otherwise the generated ones must match it.
 */
function observersFile(b: string, obs: any): void {
    const text = JSON.stringify(obs) + '\n';
    if (DUMP) { mkdirSync(DUMP, { recursive: true }); writeFileSync(join(DUMP, `${b}.observers.json`), text); }
    const key = `${b}.observers`;
    if (WRITE) {
        oracle[key] = { sha256: sha(text), bytes: text.length } as Verdicts;
        writeFileSync(ORACLE, JSON.stringify(oracle, null, 1) + '\n');
    }
    expect(oracle[key], `${key}: no recorded sha256 (run with TLM_WRITE_ORACLE=1)`).toBeTruthy();
    expect(sha(text), `${b}: the generated observers changed since they were recorded`).toBe(oracle[key].sha256);
}

async function compose(brief: any, designOf: any = null) {
    const tlm = await briefToTlm(brief);
    expect(tlm.errors).toEqual([]);
    const two = await tlmToSyncRtl(tlm.root, realizationOf(designOf ?? brief));
    expect(two.errors).toEqual([]);
    const obs = tlmObservers(tlm.root, two.root, (designOf ?? brief).realization?.exposes ?? []);
    return { tlm: tlm.root, module: withObservers(two.root, obs), obs };
}

describe('TLM2SyncRTL with refinement observers, arbiters: same verdicts as Brief2SyncRTL', () => {
    for (const b of ARBITERS.filter(x => !ONLY || ONLY.has(x))) {
        it(b, async () => {
            const brief = readBrief(b);
            const one = await briefToSyncRtl(brief);
            const want = verdicts(`${b}.one`, one.root);
            const { module, obs } = await compose(brief);
            observersFile(b, obs);
            const got = verdicts(`${b}.two`, module);
            if (want.skipped || got.skipped) return;
            const refines = obs.refinement.every(n => got.verdicts![n]);
            const table = Object.fromEntries(Object.entries(obs.checks).filter(([, ps]) => ps.length > 0).map(([req, ps]) => [req, {
                oracle: want.verdicts![req], observers: refines && ps.every(n => got.verdicts![n]),
                each: Object.fromEntries(ps.map(n => [n, got.verdicts![n]])),
            }]));
            // Every requirement of the oracle with a verdict has observers, and every observer agrees with it.
            const missing = Object.keys(want.verdicts!).filter(n => !(n in table));
            expect(missing, `${b}: requirements without observers`).toEqual([]);
            for (const [req, row] of Object.entries(table)) {
                expect(row.oracle, `${b}.${req}: no oracle verdict`).not.toBeUndefined();
                for (const [n, v] of Object.entries(row.each)) expect(refines && v, `${b}.${req} by ${n}: ${JSON.stringify(row)}`).toBe(row.oracle);
            }
        }, 300_000);
    }

    it('product check: the round-robin TLM choice over the fixed-priority design fails a refinement obligation (positive control)', async () => {
        const { module, obs } = await compose(readBrief('arb3_rr'), readBrief('arb3_fixed'));
        const got = verdicts('control.rr_over_fixed', module);
        if (got.skipped) return;
        expect(obs.refinement.filter(n => !got.verdicts![n]).length).toBeGreaterThan(0);
    }, 300_000);
});

/**
 * Cores: the oracle's requirement verdict is the conjunction of its properties (origin `Requirement:<name>...`, one
 * per instruction for isa_conformance); nuXmv by IC3 over SMT (go_msat), the words being too wide for BDDs in 60 s.
 */
describe('TLM2SyncRTL with refinement observers, cores: same verdicts as Brief2SyncRTL', () => {
    for (const b of CORES.filter(x => !ONLY || ONLY.has(x))) {
        it(b, async () => {
            const brief = readBrief(b);
            const one = await briefToSyncRtl(brief);
            const want = verdicts(`${b}.one`, one.root, 'ic3');
            const { module, obs } = await compose(brief);
            observersFile(b, obs);
            const got = verdicts(`${b}.two`, module, 'ic3');
            if (want.skipped || got.skipped) return;
            const reqs = new Map<string, boolean>();
            for (const p of one.root.properties ?? []) {
                const req = /^Requirement:([A-Za-z0-9_]+)/.exec(String(p.origin))?.[1];
                if (req && p.kind !== 'ASSUME') reqs.set(req, (reqs.get(req) ?? true) && want.verdicts![p.name]);
            }
            // A requirement whose oracle or observer property ran over 60 s has no comparison (recorded as skipped).
            const skipped = new Set([...(want.skippedProps ?? []), ...(got.skippedProps ?? [])]);
            const refines = obs.refinement.every(n => got.verdicts![n]);
            for (const [req, v] of reqs) {
                const ps = obs.checks[req] ?? [];
                expect(ps.length, `${b}.${req}: no observers`).toBeGreaterThan(0);
                const oracleProps = (one.root.properties ?? []).filter((p: any) => String(p.origin).startsWith(`Requirement:${req}`)).map((p: any) => p.name);
                if ([...ps, ...obs.refinement, ...oracleProps].some(n => skipped.has(n))) continue;
                const each = Object.fromEntries(ps.map(n => [n, got.verdicts![n]]));
                expect(refines && ps.every(n => got.verdicts![n]), `${b}.${req}: oracle ${v}, observers ${JSON.stringify(each)}`).toBe(v);
            }
        }, WRITE ? 3_600_000 : 300_000); // nuXmv runs synchronously: 60 s for each of 30 to 40 properties
    }
});
