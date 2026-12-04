import { describe, it, expect } from 'vitest';

/**
 * dcnToEsmBuiltins (P-2026-11-30-2200, slice e4 of dcn_to_esm): the host builtins `dcn_to_esm.jjtl` enumerates the
 * plan with. A hand-built plan, no planner run: one machine with a viewpoint (an initial state, a plain one, a
 * halting one, a tick self-loop and an operation transition) and one sensor machine with no viewpoint.
 */
import { dcnToEsmBuiltins, DCN_TO_ESM_BUILTINS } from '../dcnToEsmBuiltins';
import type { EsmPlan } from '../dcnToEsm';
import type { JjelFunction, JjelValue } from '../../../jjel';

const PLAN: EsmPlan = {
    machines: [
        {
            name: 'd_Mode', object: 'd', objectId: 'P_d', viewpoint: 'Mode', classes: [], initial: 'Charging', pruned: 0,
            states: [
                { name: 'Charging', classes: ['Charging'], halting: null },
                { name: 'Low_Ready', classes: ['Low', 'Ready'], halting: null },
                { name: 'none', classes: [], halting: 'unclassified' },
            ],
            transitions: [
                { from: 'Charging', to: 'Charging', event: 'tick', entry: 'dcn-charge', kind: 'tick', element: 'charge', guard: 'self.b < 100', effect: ['self.b := self.b + 1'] },
                { from: 'Charging', to: 'Low_Ready', event: 'd_unplug', entry: 'dcn-unplug', kind: 'invocation', element: 'unplug', guard: 'true', effect: [] },
                { from: 'Low_Ready', to: 'none', event: 'd_crash', entry: 'dcn-crash', kind: 'invocation', element: 'crash', guard: 'self.b == 0', effect: ['self.b := 0'] },
            ],
            translate: { 'self.b': 'model.[d_b]' },
        },
        {
            name: 's', object: 's', objectId: 'P_s', viewpoint: null, classes: [], initial: 'none', pruned: 0,
            states: [{ name: 'none', classes: [], halting: null }],
            transitions: [
                { from: 'none', to: 'none', event: 's_fail', entry: 'dcn-fail', kind: 'invocation', element: 'fail', guard: 'true', effect: ['self.status := "Fault"'] },
            ],
            translate: { 'self.status': 'model.[s_status]' },
        },
    ],
    events: [{ name: 'tick', kind: 'tick' }, { name: 'd_unplug', kind: 'operation' }, { name: 'd_crash', kind: 'operation' }, { name: 's_fail', kind: 'operation' }],
    variables: [
        { name: 'd_b', object: 'd', feature: 'b', domain: '0..100', initial: '80' },
        { name: 's_status', object: 's', feature: 'status', domain: '{OK, Fault}', initial: '"OK"' },
    ],
    defects: [],
} as unknown as EsmPlan;

/** `unplug` and `crash` have their operation; `charge` and `fail` have none (the fallback to the object). */
const ENTRY_ELEMENTS = new Map([['dcn-unplug', 'P_op_unplug'], ['dcn-crash', 'P_op_crash']]);

const call = (f: JjelFunction, ...args: JjelValue[]): any => f.call(args, undefined as any);

describe('dcnToEsmBuiltins', () => {
    const b = dcnToEsmBuiltins(PLAN, { entryElements: ENTRY_ELEMENTS });

    it('registers the eight names of the header, nothing else', () => {
        expect(Object.keys(b).sort()).toEqual([...DCN_TO_ESM_BUILTINS].sort());
    });

    it('esmMachines: the machines of an object, [] for an id that owns none (mutant: no objectId filter)', () => {
        expect(call(b.esmMachines, 'P_d')).toEqual([{ name: 'd_Mode', object: 'd', objectId: 'P_d', viewpoint: 'Mode', initial: 'Charging' }]);
        expect(call(b.esmMachines, 'P_s').map((m: any) => m.viewpoint)).toEqual([null]);
        expect(call(b.esmMachines, 'P_other')).toEqual([]);
    });

    it('esmStates: kind Initial for the planner initial, Halting for a halting reason, State otherwise; classes joined by _, empty for none', () => {
        expect(call(b.esmStates, 'd_Mode')).toEqual([
            { machine: 'd_Mode', name: 'Charging', classes: 'Charging', halting: null, kind: 'Initial' },
            { machine: 'd_Mode', name: 'Low_Ready', classes: 'Low_Ready', halting: null, kind: 'State' },
            { machine: 'd_Mode', name: 'none', classes: '', halting: 'unclassified', kind: 'Halting' },
        ]);
        expect(call(b.esmState, 's', 'none').kind).toBe('Initial');
    });

    it('esmTransitions: only those leaving the state, subject the entry element, else the object (mutant: no from filter, no fallback)', () => {
        const ts = call(b.esmTransitions, 'd_Mode', 'Charging');
        expect(ts.map((t: any) => [t.from, t.to, t.event, t.entry, t.subjectId, t.elementId])).toEqual([
            ['Charging', 'Charging', 'tick', 'dcn-charge', 'P_d', null],
            ['Charging', 'Low_Ready', 'd_unplug', 'dcn-unplug', 'P_op_unplug', 'P_op_unplug'],
        ]);
        expect(ts[0]).toMatchObject({ machine: 'd_Mode', objectId: 'P_d', kind: 'tick', element: 'charge', guard: 'self.b < 100', effect: ['self.b := self.b + 1'] });
        expect(call(b.esmTransitions, 'd_Mode', 'none')).toEqual([]);
    });

    it('the effect is a fresh list (mutant: the plan array handed out)', () => {
        const t = call(b.esmTransitions, 'd_Mode', 'Charging')[0];
        expect(t.effect).not.toBe(PLAN.machines[0].transitions[0].effect);
    });

    it('esmEvents / esmEvent: tick has subject null; an operation event, the element of its first transition, else the object', () => {
        expect(call(b.esmEvents)).toEqual([
            { name: 'tick', kind: 'tick', subjectId: null },
            { name: 'd_unplug', kind: 'operation', subjectId: 'P_op_unplug' },
            { name: 'd_crash', kind: 'operation', subjectId: 'P_op_crash' },
            { name: 's_fail', kind: 'operation', subjectId: 'P_s' },
        ]);
        expect(call(b.esmEvent, 's_fail')).toEqual({ name: 's_fail', kind: 'operation', subjectId: 'P_s' });
    });

    it('without entryElements every transition and operation event falls back to its object', () => {
        const plain = dcnToEsmBuiltins(PLAN);
        expect(call(plain.esmTransitions, 'd_Mode', 'Charging').map((t: any) => t.subjectId)).toEqual(['P_d', 'P_d']);
        expect(call(plain.esmEvent, 'd_unplug').subjectId).toBe('P_d');
        expect(call(plain.esmEvent, 'tick').subjectId).toBeNull();
    });

    it('esmVariables: the plan variables with the id of their object', () => {
        expect(call(b.esmVariables)).toEqual([
            { name: 'd_b', object: 'd', objectId: 'P_d', feature: 'b', domain: '0..100', initial: '80' },
            { name: 's_status', object: 's', objectId: 'P_s', feature: 'status', domain: '{OK, Fault}', initial: '"OK"' },
        ]);
    });

    it('esmTranslateMap: the machine map, as a copy (mutant: the plan object handed out)', () => {
        const m = call(b.esmTranslateMap, 'd_Mode');
        expect(m).toEqual({ 'self.b': 'model.[d_b]' });
        expect(m).not.toBe(PLAN.machines[0].translate);
    });

    it('an unknown machine, state or event throws, naming it', () => {
        expect(() => call(b.esmStates, 'x_Mode')).toThrow('no planned machine "x_Mode"');
        expect(() => call(b.esmState, 'd_Mode', 'Flying')).toThrow('machine d_Mode has no planned state "Flying"');
        expect(() => call(b.esmTransitions, 'd_Mode', 'Flying')).toThrow('no planned state');
        expect(() => call(b.esmEvent, 'd_fly')).toThrow('no planned event "d_fly"');
        expect(() => call(b.esmTranslateMap, 42)).toThrow('no planned machine 42');
    });

    it('a single machine record and its state records carry no pairs, no parts (mutant: fields always emitted)', () => {
        expect(Object.keys(call(b.esmMachines, 'P_d')[0]).sort()).toEqual(['initial', 'name', 'object', 'objectId', 'viewpoint']);
        expect(call(b.esmStates, 'd_Mode').every((x: any) => !('parts' in x))).toBe(true);
    });
});

/** A product machine (R-DCN-72): a's Aspect and b's Mode, one halting tuple. */
const PRODUCT: EsmPlan = {
    machines: [{
        name: 'a_Aspect+b_Mode', object: 'a', objectId: 'P_a', viewpoint: null, classes: [], initial: 'Red+Normal', pruned: 2,
        pairs: [{ object: 'a', objectId: 'P_a', viewpoint: 'Aspect' }, { object: 'b', objectId: 'P_b', viewpoint: 'Mode' }],
        states: [
            {
                name: 'Red+Normal', classes: ['a_Aspect::Red', 'b_Mode::Normal'], halting: null, parts: [
                    { object: 'a', viewpoint: 'Aspect', state: 'Red', classes: ['Red'], halting: null },
                    { object: 'b', viewpoint: 'Mode', state: 'Normal', classes: ['Normal'], halting: null },
                ],
            },
            {
                name: 'none+Normal', classes: ['b_Mode::Normal'], halting: 'unclassified', parts: [
                    { object: 'a', viewpoint: 'Aspect', state: 'none', classes: [], halting: 'unclassified' },
                    { object: 'b', viewpoint: 'Mode', state: 'Normal', classes: ['Normal'], halting: null },
                ],
            },
        ],
        transitions: [],
        translate: {},
    }],
    events: [],
    variables: [],
    defects: [],
} as unknown as EsmPlan;

describe('dcnToEsmBuiltins: a product machine (R-DCN-72)', () => {
    const b = dcnToEsmBuiltins(PRODUCT);

    it('the machine record lists its pairs with their objectIds', () => {
        expect(call(b.esmMachines, 'P_a')[0].pairs).toEqual([
            { object: 'a', objectId: 'P_a', viewpoint: 'Aspect' }, { object: 'b', objectId: 'P_b', viewpoint: 'Mode' },
        ]);
        expect(call(b.esmMachines, 'P_b')).toEqual([]);
    });

    it('a state record lists its parts, classes joined by _, the objectId of the pair (mutant: the machine objectId for every part)', () => {
        expect(call(b.esmState, 'a_Aspect+b_Mode', 'none+Normal')).toEqual({
            machine: 'a_Aspect+b_Mode', name: 'none+Normal', classes: 'b_Mode::Normal', halting: 'unclassified', kind: 'Halting',
            parts: [
                { object: 'a', objectId: 'P_a', viewpoint: 'Aspect', state: 'none', classes: '', halting: 'unclassified' },
                { object: 'b', objectId: 'P_b', viewpoint: 'Mode', state: 'Normal', classes: 'Normal', halting: null },
            ],
        });
    });
});
