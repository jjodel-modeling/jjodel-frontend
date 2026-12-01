/**
 * sim-dcn-halting probe (P-2026-11-29-0056, R-SIM-149): the halting role on the Tank of the discovery
 * (docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md §3), with the real role, no emulation.
 *
 * Node only, in the form of sim-dcn-esm-roles.ts, whose ESM Tank it repeats: the committed DemoESM scene rewritten in
 * place, locked (Initial) = Low, unlocked (State) = High, off (Terminal) = the unclassified state; coin fills, push
 * drains; `level` a model global 0..3. The system ESM profile, `simHalting` bound to the class of off. Path coin, coin,
 * push, coin, coin, coin: step 5 halts `halting` on off, level kept at 2, status Halted, step 6 has its input off.
 * Controls: the same run without the role ends Terminated at level 3; DemoESM as committed, the bench's step 10 line.
 *
 * Run (from frontend/): npx --no-install tsx scripts/probe/sim-dcn-halting.ts
 */
import { readFileSync } from 'node:fs';
import lz from 'async-lz-string';
import {
    collectModelObjectIds, defectsLine, haltMessage, makeNetModelView, panelInputs, pressInput, runBag, runStatus, startRun,
} from '../../src/components/editor-v2/sim/simBridge.ts';
import type { ContextBuilder } from '../../src/components/editor-v2/sim/simBridge.ts';
import { configAt, getSimRun, simReset, simStepBack } from '../../src/components/editor-v2/sim/simRunState.ts';
import type { SimRun } from '../../src/components/editor-v2/sim/simRunState.ts';
import { profileBindings, profilePatch } from '../../src/components/editor-v2/sim/simRoleStatus.ts';
import { sketchOfMetamodel } from '../../src/components/editor-v2/sim/metamodelSketch.ts';
import { nucleusOf } from '../../src/components/editor-v2/sim/simNucleus.ts';
import { systemProfile } from '../../src/model/simulation/simProfiles.ts';
import { eventAlphabet, netStcFromRoles } from '../../src/model/simulation/netCompile.ts';
import type { SimState } from '../../src/model/simulation/netTypes.ts';

type Lookup = Record<string, any>;
const decompressFromUTF16: (s: string) => Promise<string> = (lz as any).decompressFromUTF16 ?? (lz as any).default?.decompressFromUTF16;

let failures = 0;
const check = (label: string, ok: boolean, detail = ''): void => {
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};
const note = (label: string, d: unknown): void => console.log(`MEAS  ${label}  ${typeof d === 'string' ? d : JSON.stringify(d)}`);

interface Scene { lookup: Lookup; projectId: string; mmId: string; m1Id: string }
async function loadEsm(): Promise<Scene> {
    const project = JSON.parse(readFileSync(new URL('./fixtures/scene_3_DemoESM.jjodel', import.meta.url), 'utf8'));
    const state = JSON.parse(await decompressFromUTF16(project.state));
    return { lookup: state.idlookup ?? state, projectId: project.id, mmId: project.metamodels[0], m1Id: project.models[0] };
}
const objByName = (s: Scene, name: string): string => {
    const id = collectModelObjectIds(s.lookup, s.m1Id).find(i => s.lookup[i]?.name === name);
    if (!id) throw new Error(`no object ${name}`);
    return id;
};
function setSlot(s: Scene, obj: string, feature: string, values: unknown[]): void {
    const o = s.lookup[objByName(s, obj)];
    const vid = (o.features ?? []).find((v: string) => s.lookup[s.lookup[v]?.instanceof]?.name === feature);
    if (!vid) throw new Error(`no slot ${obj}.${feature}`);
    s.lookup[vid] = { ...s.lookup[vid], values };
}
/** The generated machine: tc locked→locked, tp locked→unlocked, ts unlocked→off on coin; tu unlocked→locked on push. */
function rewrite(s: Scene): void {
    const id = (n: string) => objByName(s, n);
    setSlot(s, 'locked', 'transitions', [id('tc'), id('tp')]);
    setSlot(s, 'unlocked', 'transitions', [id('tu'), id('ts')]);
    setSlot(s, 'tc', 'guard', ['model.[level] + 1 <= 1']);
    setSlot(s, 'tc', 'effect', ['model.[level] := model.[level] + 1']);
    setSlot(s, 'tp', 'guard', ['model.[level] + 1 == 2']);
    setSlot(s, 'tp', 'effect', ['model.[level] := model.[level] + 1']);
    setSlot(s, 'tp', 'event', [id('coin')]);
    setSlot(s, 'ts', 'guard', ['model.[level] + 1 == 3']);
    setSlot(s, 'ts', 'effect', ['model.[level] := model.[level] + 1']);
    setSlot(s, 'ts', 'event', [id('coin')]);
    setSlot(s, 'tu', 'guard', []);
    setSlot(s, 'tu', 'effect', ['model.[level] := model.[level] - 1']);
}
const LEVEL = [{ name: 'level', metaclass: null, space: 'semantic', domain: { kind: 'range', min: 0, max: 3 }, initial: '0' }];

function recordOf(lookup: Lookup, modelId: string): ContextBuilder {
    return () => {
        const ids = collectModelObjectIds(lookup, modelId);
        const h: Record<string, any> = {};
        for (const id of ids) h[id] = { id, __type: 'Object', name: lookup[id]?.name ?? id };
        const rec: Record<string, any> = { instances: Object.values(h), classes: [] };
        for (const x of Object.values(h)) rec[x.name] = x;
        return rec;
    };
}

/** The ESM preset as the panel's Apply writes it, then `extra` on the bag; `globals` the model's own declarations. */
function configure(s: Scene, extra: Record<string, unknown>, globals: unknown[]): void {
    const mm = s.lookup[s.mmId];
    mm._state = { ...(mm._state ?? {}) };
    const esm = systemProfile('extendedStateMachine')!;
    const bindings = profileBindings(esm, sketchOfMetamodel(s.lookup, s.mmId), mm._state)!;
    const classIds = Object.keys(s.lookup).filter(id => s.lookup[id]?.className === 'DClass' && !s.lookup[id].abstract);
    const first = profilePatch(esm, mm._state, bindings, s.lookup, classIds);
    if (first.kind !== 'write') throw new Error('refused');
    mm._state = { ...mm._state, ...first.patch, simEnabled: true, ...extra };
    s.lookup[s.m1Id]._state = { simStateAttributes: JSON.stringify({ v: 1, attrs: globals }) };
}

function start(s: Scene): { run: SimRun; defects: string | null } {
    const r = startRun(s.lookup, s.m1Id, s.mmId, s.projectId, recordOf(s.lookup, s.m1Id), 12345);
    if (r.kind !== 'started') throw new Error(`start: ${r.reason}`);
    simReset(s.m1Id, r.run);
    return { run: r.run, defects: defectsLine(r.run.net, s.lookup, r.compileDefects) };
}
function eventId(s: Scene, label: string): string {
    const stc = netStcFromRoles(runBag(s.lookup[s.mmId]._state, s.lookup))!;
    const hit = eventAlphabet(stc, makeNetModelView(s.lookup, stc.eventIdentifier), collectModelObjectIds(s.lookup, s.m1Id)).find(e => e.label === label);
    if (!hit) throw new Error(`no event ${label}`);
    return hit.id;
}
const marked = (s: Scene, st: SimState): string => [...st.marking].filter(([, k]) => k !== 0).map(([p]) => s.lookup[p]?.name ?? p).join(',');
const levelGlobal = (s: Scene, st: SimState): unknown => st.attrs.get(s.m1Id)?.get('level');

const PATH = ['coin', 'coin', 'push', 'coin', 'coin', 'coin'];

interface Row { step: number; kind: string; level: unknown; marking: string; status: string; line: string }

function runEsm(tag: string, s: Scene): Row[] {
    const rows: Row[] = [];
    PATH.forEach((e, i) => {
        const run0 = getSimRun(s.m1Id)!;
        const ev = eventId(s, e);
        // The panel's gate (R-SIM-29): a stopped run has no input on; the probe presses only what the panel would.
        const on = panelInputs(runStatus(run0), nucleusOf(run0).structuralInputs(run0.config.state)).events.has(ev);
        if (!on) {
            rows.push({ step: i + 1, kind: 'input off', level: levelGlobal(s, run0.config.state), marking: marked(s, run0.config.state), status: runStatus(run0), line: '' });
            return;
        }
        const before = run0.trace?.length ?? 0;
        const p = pressInput(s.m1Id, ev, undefined, s.lookup, e);
        const run = getSimRun(s.m1Id)!;
        const committed = (run.trace?.length ?? 0) > before;
        const kind = committed ? run.trace![run.trace!.length - 1].kind : 'not committed';
        rows.push({ step: i + 1, kind, level: levelGlobal(s, run.config.state), marking: marked(s, run.config.state), status: runStatus(run), line: p.lastStep ?? '' });
    });
    for (const r of rows) note(`${tag} step ${r.step}`, r);
    return rows;
}

async function main(): Promise<void> {
    // Positive control: the ESM scene as committed, the bench's step 10 line.
    console.log('== Positive control: DemoESM as committed');
    {
        const s = await loadEsm();
        configure(s, {}, [
            { name: 'coins', metaclass: null, space: 'semantic', domain: { kind: 'range', min: 0, max: 3 }, initial: '0' },
            { name: 'paid', metaclass: null, space: 'semantic', domain: { kind: 'boolean' }, equation: 'model.[coins] >= 2' },
        ]);
        start(s);
        let last = '';
        for (const e of ['push', 'coin', 'push', 'coin', 'push', 'push', 'coin', 'coin', 'coin', 'coin']) last = pressInput(s.m1Id, eventId(s, e), undefined, s.lookup, e).lastStep ?? '';
        check('control: DemoESM step 10 reads «coin: tc (locked → locked) halted the run»', last === 'coin: tc (locked → locked) halted the run', last);
    }

    // Control: the Tank without the role, off a Terminal.
    console.log('== Control: the Tank under the system ESM profile, no simHalting');
    const b = await loadEsm();
    rewrite(b);
    configure(b, {}, LEVEL);
    const nb = start(b);
    check('control: no halting set without the role', (nb.run.net.halting ?? null) === null);
    const rowsB = runEsm('B', b);
    check('control: step 5 fires into off, level 3, Terminated', rowsB[4].kind === 'fired' && rowsB[4].level === 3 && rowsB[4].status === 'Terminated', JSON.stringify(rowsB[4]));

    // H1: the real role, bound to the class of off.
    console.log('== H1: the Tank under the system ESM profile, simHalting = the class of off');
    const h = await loadEsm();
    rewrite(h);
    const offClass = h.lookup[objByName(h, 'off')].instanceof;
    configure(h, { simHalting: offClass }, LEVEL);
    check('runBag keeps simHalting under the system ESM profile (edit there)', runBag(h.lookup[h.mmId]._state, h.lookup).simHalting === offClass);
    const nh = start(h);
    note('H1 net.halting', [...(nh.run.net.halting ?? [])].map(p => h.lookup[p]?.name));
    check('H1: no defect at Reset (off is not marked in σ0)', nh.defects === null, String(nh.defects));
    const rowsH = runEsm('H1', h);
    const runH = getSimRun(h.m1Id)!;
    check('H1: steps 1-4 fire, levels 1, 2, 1, 2', rowsH.slice(0, 4).every(r => r.kind === 'fired') && rowsH.slice(0, 4).map(r => r.level).join() === '1,2,1,2');
    check('H1: step 5 is halted, level 2 kept, unlocked marked, status Halted', rowsH[4].kind === 'halted' && rowsH[4].level === 2 && rowsH[4].marking === 'unlocked' && rowsH[4].status === 'Halted', JSON.stringify(rowsH[4]));
    check('H1: run.halt is { halting, off }', runH.halt?.kind === 'halting' && runH.halt.place === objByName(h, 'off'), JSON.stringify(runH.halt));
    const msg = haltMessage(runH.halt!, h.lookup);
    check('H1: the halt line reads «Halted: off is a halting state.»', msg === 'Halted: off is a halting state.', msg);
    check('H1: step 6 has its input off (Halted until Reset)', rowsH[5].kind === 'input off', JSON.stringify(rowsH[5]));
    const n = runH.trace!.length;
    check('H1: configAt replays every step of the halted record', Array.from({ length: n + 1 }, (_, k) => configAt(runH, k)).every(c => c !== null));
    simStepBack(h.m1Id);
    const afterBack = getSimRun(h.m1Id)!;
    check('H1: step back drops the halt with its step (status Running)', (afterBack.halt ?? null) === null && runStatus(afterBack) === 'Running');

    // σ0: the role on the class of locked, marked at Reset.
    console.log('== σ0: simHalting = the class of locked');
    {
        const s = await loadEsm();
        rewrite(s);
        configure(s, { simHalting: s.lookup[objByName(s, 'locked')].instanceof }, LEVEL);
        const r = start(s);
        note('σ0 defects line', String(r.defects));
        check('σ0: a defect names locked, and Reset is not Halted', (r.defects ?? '').includes('locked (a halting state marked at Reset)') && runStatus(getSimRun(s.m1Id)!) !== 'Halted', String(r.defects));
    }

    console.log(failures === 0 ? 'ALL GREEN' : `${failures} FAILED`);
    process.exitCode = failures === 0 ? 0 : 1;
}

void main();
