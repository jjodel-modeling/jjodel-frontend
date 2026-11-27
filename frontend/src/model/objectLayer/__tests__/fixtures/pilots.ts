/**
 * The four pilot programs of docs/pilots/nuxmv-object-layer/ as `OlProgram`
 * values (front end A). Their goldens, `<name>.smv` beside this file, follow
 * the note's §10, so they differ from the pilot files: `halted` and
 * `INVARSPEC !halted`, the Petri bound as a halting branch instead of a guard,
 * the marking written with `+=`.
 */

import type { OlProgram } from '../../olTypes';
import { act, atom, expr, F, forEach, G, implies, range, ref, state, word8, X } from './olFixture';

/** Pilot 1, note §5 amended by §10.3: a two-place net, capacity 3. */
export const petri: OlProgram = {
    name: 'petri',
    classes: [
        { name: 'Place', features: [state('tokens', range(0, 3), '0')] },
        {
            name: 'Transition',
            features: [ref('pre', 'Place'), ref('post', 'Place')],
            operations: [{
                name: 'fire',
                pre: expr('self.pre.all(p => p.[tokens] > 0)'),
                body: [
                    forEach('p', 'self.pre', [act('p.[tokens] += -1')]),
                    forEach('q', 'self.post', [act('q.[tokens] += 1')]),
                ],
            }],
        },
    ],
    objects: [
        { name: 'p1', class: 'Place', values: [{ feature: 'tokens', expr: expr('1') }] },
        { name: 'p2', class: 'Place' },
        { name: 't1', class: 'Transition', values: [{ feature: 'pre', objects: ['p1'] }, { feature: 'post', objects: ['p2'] }] },
        { name: 't2', class: 'Transition', values: [{ feature: 'pre', objects: ['p2'] }, { feature: 'post', objects: ['p1'] }] },
    ],
    properties: [
        { kind: 'invar', formula: atom('p1.[tokens] + p2.[tokens] == 1') },
        { kind: 'ltl', formula: G(F(atom('p2.[tokens] == 1'))) },
        // Expected false: the net never idles.
        { kind: 'ltl', formula: F(G(atom('p1.[tokens] == 1'))) },
    ],
};

/** Pilot 2, note §6: extension over a word attribute. */
export const counterWord: OlProgram = {
    name: 'counter_word',
    classes: [
        {
            name: 'Counter',
            features: [state('n', word8, 'bits(8, 0)')],
            operations: [
                { name: 'inc', pre: expr('self.[n] < bits(8, 255)'), body: [act('self.[n] := self.[n] + bits(8, 1)')] },
                { name: 'reset', pre: expr('self.[n] == bits(8, 255)'), body: [act('self.[n] := bits(8, 0)')] },
            ],
        },
        {
            name: 'LoggedCounter',
            supers: ['Counter'],
            features: [state('last', { kind: 'enum', literals: ['none', 'up', 'down'] }, "'none'")],
            operations: [
                { name: 'inc', body: [act("self.[last] := 'up'")] },
                { name: 'reset', body: [act("self.[last] := 'down'")] },
            ],
        },
    ],
    objects: [{ name: 'c', class: 'LoggedCounter' }],
    properties: [
        { kind: 'invar', formula: atom("c.[last] == 'down' implies c.[n] == bits(8, 0)") },
        { kind: 'invar', formula: atom("c.[last] == 'none' implies c.[n] == bits(8, 0)") },
        { kind: 'ltl', formula: G(implies(atom('c.[n] == bits(8, 255)'), X(atom('c.[n] == bits(8, 0)')))) },
    ],
};

/** Pilot 3a, Q6: a two-stage shift register, the first stage reading the environment. */
export const shiftInterleave: OlProgram = {
    name: 'shift_interleave',
    inputs: [{ name: 'data', type: word8 }],
    classes: [{
        name: 'Stage',
        features: [ref('src', 'Stage', 0, 1), state('v', word8, 'bits(8, 0)')],
        operations: [{ name: 'shift', body: [act('self.[v] := if self.src == null then input.data else self.src.[v]')] }],
    }],
    objects: [
        { name: 's1', class: 'Stage' },
        { name: 's2', class: 'Stage', values: [{ feature: 'src', objects: ['s1'] }] },
    ],
    properties: [
        // False under Interleave, true under Sync (R-OL-1).
        { kind: 'ltl', formula: G(implies(atom('s1.[v] == bits(8, 5)'), X(atom('s2.[v] == bits(8, 5)')))) },
    ],
};

/** Pilot 3b: the same program under Sync. */
export const shiftSync: OlProgram = { ...shiftInterleave, name: 'shift_sync', stepMode: 'sync' };

export const PILOTS: ReadonlyArray<readonly [file: string, program: OlProgram]> = [
    ['petri', petri],
    ['counter_word', counterWord],
    ['shift_interleave', shiftInterleave],
    ['shift_sync', shiftSync],
];
