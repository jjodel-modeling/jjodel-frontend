/**
 * Lane L5 (P-2026-12-05-0302), the design part of the q5 gate: for every kernel Brief, Brief2TLM.jjtl then
 * TLM2SyncRTL.jjtl (with the Brief's realization as parameter) yields the design Brief2SyncRTL.jjtl yields: name,
 * origin, inputs, outputs, and the registers and wires of the template. What the library's requirement patterns add
 * (monitors and properties) is the observers' part, compared by verdict in tlm2syncrtl.refinement.test.ts.
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../joiner', () => new Proxy({}, {
    get: (_t, k) => (k === 'then' ? undefined : k === 'U' ? { asNumber: (v: unknown) => (typeof v === 'number' ? v : +(v as number)) } : class Stub { static cname = String(k); }),
    has: () => true,
}));

import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BRIEFS, briefToSyncRtl, briefToTlm, norm, readBrief, realizationOf, tlmToSyncRtl, walk } from './tlm2syncrtl.harness';

/** DUMP=1 writes the TLM model and both modules of every Brief to the temporary directory, for inspection. */
const DUMP = process.env.DUMP === '1' ? join(tmpdir(), 'tlm2syncrtl_P-2026-12-05-0302') : null;
const ONLY = process.env.MODELS ? new Set(process.env.MODELS.split(',')) : null;

/** The design of a module: the pattern part dropped (monitors, and every property). */
export const designOf = (m: any) => norm({
    name: m.name, origin: m.origin, inputs: m.inputs ?? [], outputs: m.outputs ?? [],
    regs: (m.regs ?? []).filter((x: any) => !x.monitor), wires: (m.wires ?? []).filter((x: any) => !x.monitor),
});

describe('TLM2SyncRTL, the design against Brief2SyncRTL', () => {
    for (const b of BRIEFS.filter(x => !ONLY || ONLY.has(x))) {
        it(b, async () => {
            const brief = readBrief(b);
            const one = await briefToSyncRtl(brief);
            expect(one.errors).toEqual([]);
            const tlm = await briefToTlm(brief);
            expect(tlm.errors).toEqual([]);
            const two = await tlmToSyncRtl(tlm.root, realizationOf(brief));
            if (DUMP) {
                mkdirSync(DUMP, { recursive: true });
                for (const [k, v] of [['tlm', tlm.root], ['one', one.root], ['two', two.root ?? two.errors]] as const) writeFileSync(join(DUMP, `${b}.${k}.json`), JSON.stringify(v, null, 1));
            }
            expect(two.errors.slice(0, 3)).toEqual([]);
            expect(two.root).toBeTruthy();
            const diffs: string[] = [];
            walk(designOf(one.root), designOf(two.root), '', diffs);
            expect(diffs.slice(0, 8)).toEqual([]);
        }, 300_000);
    }
});
