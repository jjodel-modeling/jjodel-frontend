/**
 * The halting role through the bridge (R-SIM-149, P-2026-11-29-0056): Reset, the press, the halt line, the
 * defects line, the profile's `off`, and the coverage of the halted step.
 *
 * Executes the bridge (P11) on the turnstile lookup of simBridge.test.ts, with a class C_Off extends C_State
 * for Unlocked, so `simHalting` can name it. Each test name says which break kills it; the mutation bench is in
 * the commit message.
 */

import { beforeEach, describe, it, expect } from 'vitest';
import { defectsLine, haltMessage, pressInput, runBag, runStatus, startRun } from '../simBridge';
import type { ContextBuilder } from '../simBridge';
import { __resetSimRunsForTests, getSimRun, simReset } from '../simRunState';
import type { SimRun } from '../simRunState';
import { __resetSimCoverageForTests, getSimCoverage, simObserveRun } from '../simCoverage';

type Lookup = Record<string, any>;

interface Obj {
    cls: string;
    slots?: Record<string, unknown[]>;
}

const CLASSES: Lookup = {
    C_State: { className: 'DClass', name: 'State', extends: [] },
    C_Init: { className: 'DClass', name: 'Init', extends: ['C_State'] },
    C_Off: { className: 'DClass', name: 'Off', extends: ['C_State'] },
    C_Event: { className: 'DClass', name: 'Event', extends: [] },
    C_Trans: { className: 'DClass', name: 'Trans', extends: [] },
    R_out: { className: 'DReference', name: 'out' },
    R_next: { className: 'DReference', name: 'next' },
    R_trigger: { className: 'DReference', name: 'trigger', type: 'C_Event' },
    A_label: { className: 'DAttribute', name: 'label' },
};

const ROLES = {
    simInitial: 'C_Init', simOwnedTransitions: 'R_out', simNextState: 'R_next',
    simTrigger: 'R_trigger', simEventIdentifier: 'A_label',
};

/** Locked -coin-> Unlocked -push-> Locked, Locked -push-> Locked; Unlocked of C_Off. */
const TURNSTILE: Record<string, Obj> = {
    Locked: { cls: 'C_Init', slots: { R_out: ['tCoin', 'tPushL'] } },
    Unlocked: { cls: 'C_Off', slots: { R_out: ['tPushU'] } },
    coin: { cls: 'C_Event', slots: { A_label: ['Coin'] } },
    push: { cls: 'C_Event', slots: { A_label: ['Push'] } },
    tCoin: { cls: 'C_Trans', slots: { R_next: ['Unlocked'], R_trigger: ['coin'] } },
    tPushU: { cls: 'C_Trans', slots: { R_next: ['Locked'], R_trigger: ['push'] } },
    tPushL: { cls: 'C_Trans', slots: { R_next: ['Locked'], R_trigger: ['push'] } },
};

function buildLookup(bag: Record<string, unknown>): Lookup {
    const lookup: Lookup = {};
    for (const [id, d] of Object.entries(CLASSES)) lookup[id] = { ...d, id };
    lookup.MM = { className: 'DModel', id: 'MM', name: 'Turn', _state: { ...bag } };
    lookup.M = { className: 'DModel', id: 'M', name: 'turnstile', instanceof: 'MM' };
    for (const [id, o] of Object.entries(TURNSTILE)) {
        const features: string[] = [];
        for (const [f, values] of Object.entries(o.slots ?? {})) {
            const vid = `v_${id}_${f}`;
            features.push(vid);
            lookup[vid] = { className: 'DValue', id: vid, instanceof: f, values: [...values], father: id };
        }
        lookup[id] = { className: 'DObject', id, instanceof: o.cls, father: 'M', name: id, features };
    }
    return lookup;
}

function record(): Record<string, any> {
    const h: Record<string, any> = {};
    for (const id of Object.keys(TURNSTILE)) h[id] = { id, __type: 'Object', name: id };
    h.coin.label = 'Coin';
    h.push.label = 'Push';
    h.tCoin.trigger = h.coin; h.tCoin.next = h.Unlocked;
    h.tPushU.trigger = h.push; h.tPushU.next = h.Locked;
    h.tPushL.trigger = h.push; h.tPushL.next = h.Locked;
    return { instances: Object.values(h), classes: [] };
}

const build: ContextBuilder = () => record();

function reset(lookup: Lookup) {
    const r = startRun(lookup, 'M', 'MM', 'P', build);
    if (r.kind !== 'started') throw new Error(`refused: ${r.reason}`);
    simReset('M', r.run);
    return r;
}

beforeEach(() => {
    __resetSimRunsForTests();
    __resetSimCoverageForTests();
});

describe('R-SIM-149: the halting role through the bridge', () => {
    it('coin into a halting Unlocked halts: σ kept, status Halted, the halt line names the state (mutant: the case missing in haltMessage)', () => {
        const lookup = buildLookup({ ...ROLES, simHalting: 'C_Off' });
        reset(lookup);
        const r = pressInput('M', 'coin', undefined, lookup, 'Coin');
        expect(r.outcome?.kind).toBe('halted');
        expect(r.lastStep).toBe('Coin: tCoin (Locked → Unlocked) halted the run');
        const run = getSimRun('M')!;
        expect(run.halt).toEqual({ kind: 'halting', place: 'Unlocked' });
        expect([...run.config.state.marking]).toEqual([['Locked', 1]]);
        expect(runStatus(run)).toBe('Halted');
        expect(haltMessage(run.halt!, lookup)).toBe('Halted: Unlocked is a halting state.');
    });

    it('control: without the role the same press fires into Unlocked', () => {
        const lookup = buildLookup(ROLES);
        reset(lookup);
        expect(pressInput('M', 'coin', undefined, lookup, 'Coin').outcome?.kind).toBe('fired');
        expect(getSimRun('M')!.halt).toBeNull();
    });

    it('the profile decides: Extended state machine reads simHalting, State machine drops it (mutant: the role on where it is off)', () => {
        const esm = buildLookup({ ...ROLES, simHalting: 'C_Off', simProfile: 'extendedStateMachine' });
        expect(runBag(esm.MM._state, esm).simHalting).toBe('C_Off');
        reset(esm);
        expect(pressInput('M', 'coin', undefined, esm, 'Coin').outcome?.kind).toBe('halted');
        const sm = buildLookup({ ...ROLES, simHalting: 'C_Off', simProfile: 'stateMachine' });
        expect(runBag(sm.MM._state, sm)).not.toHaveProperty('simHalting');
        reset(sm);
        expect(pressInput('M', 'coin', undefined, sm, 'Coin').outcome?.kind).toBe('fired');
    });

    it('a halting state marked at Reset is a defect on the line, and Reset does not halt (mutant: no defect, or Reset halted)', () => {
        const lookup = buildLookup({ ...ROLES, simHalting: 'C_Init' });
        const r = reset(lookup);
        expect(defectsLine(r.run.net, lookup, r.compileDefects)).toBe('1 defect: Locked (a halting state marked at Reset).');
        const run = getSimRun('M')!;
        expect(run.halt).toBeNull();
        expect(runStatus(run)).toBe('Running');
        // control: the role on a class nothing marked at Reset, no defect
        const plain = buildLookup({ ...ROLES, simHalting: 'C_Off' });
        const p = reset(plain);
        expect(defectsLine(p.run.net, plain, p.compileDefects)).toBeNull();
    });
});

describe('R-SIM-149: the coverage counts the halted step\'s selector as reaching the halting state', () => {
    it('the halted coin: tCoin fired once, Unlocked visited once, Locked once from σ0 (mutant: the halted step counting nothing)', () => {
        const lookup = buildLookup({ ...ROLES, simHalting: 'C_Off' });
        reset(lookup);
        pressInput('M', 'coin', undefined, lookup, 'Coin');
        expect(getSimRun('M')!.halt?.kind).toBe('halting');
        simObserveRun('M', getSimRun('M')!);
        const c = getSimCoverage('M');
        expect(c.firings.get('tCoin')).toBe(1);
        expect(c.visits.get('Unlocked')).toBe(1);
        expect(c.visits.get('Locked')).toBe(1);
        // observing again counts nothing more
        simObserveRun('M', getSimRun('M')!);
        expect(getSimCoverage('M').firings.get('tCoin')).toBe(1);
    });

    it('control: a halted step of another kind still counts nothing (mutant: every halted step counted)', () => {
        const lookup = buildLookup(ROLES);
        reset(lookup);
        const run = getSimRun('M')!;
        const unsafe: SimRun = {
            ...run,
            trace: [{ event: 'coin', selector: 'tCoin', kind: 'halted' }],
            halt: { kind: 'unsafe', place: 'Unlocked', value: 2, bound: 1 },
        };
        simObserveRun('M2', unsafe);
        const c = getSimCoverage('M2');
        expect(c.firings.get('tCoin')).toBeUndefined();
        expect(c.visits.get('Unlocked')).toBeUndefined();
        expect(c.visits.get('Locked')).toBe(1);
    });
});
