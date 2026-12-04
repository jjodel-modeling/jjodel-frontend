/**
 * roleCatalog — the catalog of the simulation roles (P-2026-09-25-1805, R-SIM-47,
 * R-SIM-52, R-SIM-38). Pure data: ids, groups, bag keys, kinds, dependencies.
 * The existing-key test reads the sources of the simulation modules as text, it
 * does not import the panel.
 */

import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { ROLE_CATALOG, ROLE_IDS, dependentsOf, encodeRoleValues, roleDescriptor, roleOfKey, roleValues } from '../roleCatalog';
import type { RoleId } from '../roleCatalog';
import { closureRoles } from '../simProfiles';

/**
 * The keys R-SIM-50..53 introduce: provisional, nothing reads or writes them yet.
 * `simAction`, `simEntry`, `simExit` and `simStateAttributes` left the list with the
 * commit that wires them (lane C1, R-SIM-68, R-SIM-69); `simActivityFinal` with the
 * engine's reading of it (lane E1, R-SIM-53); `simAccepting`, `simStateOutput` and
 * `simTransitionOutput` with the engine's (lane S4, R-SIM-50, R-SIM-51). The keys
 * of the dcn group (R-DCN-8) are the new ones now.
 */
const NEW_KEYS: string[] = [
    // The dcn group (P-2026-11-07-0941): read by `dcnStcFromRoles` (dcn/dcnRoles.ts) through the catalog, by no run yet.
    'simStaticClass', 'simViewpoints', 'simDynamicClasses', 'simInvariant', 'simOperation', 'simPrecondition',
    'simBody', 'simRedefines', 'simMonitor', 'simOverlapping', 'simComplete',
    // The coherence roles (P-2026-11-09-0124): read through the catalog as well, by no run yet.
    'simCoherence', 'simCoherenceContext', 'simCoherencePointwise', 'simCoherencePattern',
    'simPersistenceCondition', 'simPersistenceBound', 'simResponseTrigger', 'simResponseResponse', 'simResponseBound',
    // The step mode role (R-DCN-63, P-2026-12-01-0700): read through the catalog (`DcnStc.dcnStep`), never by its key.
    'simDcnStep',
];

/** The files of this lane: they name every key, so they are not evidence that the code does. */
const OWN_FILES = new Set(['roleCatalog.ts', 'simProfiles.ts', 'profileCodec.ts']);

const SOURCE_DIRS = [
    path.resolve(__dirname, '..'),
    path.resolve(__dirname, '../../../components/editor-v2/sim'),
];

/** The non-test sources of the simulation modules, by path. */
function readSources(): Map<string, string> {
    const out = new Map<string, string>();
    for (const dir of SOURCE_DIRS) {
        for (const name of fs.readdirSync(dir)) {
            if (!/\.tsx?$/.test(name) || OWN_FILES.has(name)) continue;
            const file = path.join(dir, name);
            if (fs.statSync(file).isFile()) out.set(file, fs.readFileSync(file, 'utf8'));
        }
    }
    return out;
}

function quoted(source: string, key: string): boolean {
    return new RegExp(`['"\`]${key}['"\`]`).test(source);
}

describe('roleCatalog: shape of the catalog', () => {
    it('has one descriptor per RoleId, in the order of ROLE_IDS, with unique ids', () => {
        expect(ROLE_CATALOG.map(d => d.id)).toEqual([...ROLE_IDS]);
        expect(new Set(ROLE_IDS).size).toBe(ROLE_IDS.length);
        expect(ROLE_IDS).toHaveLength(53);
    });

    it('has unique non-null keys, and simEvent is not one of them (R-SIM-38)', () => {
        const keys = ROLE_CATALOG.map(d => d.key).filter((k): k is string => k !== null);
        expect(new Set(keys).size).toBe(keys.length);
        expect(keys).not.toContain('simEvent');
        expect(ROLE_CATALOG.filter(d => d.key === null).map(d => d.id)).toEqual(['event']);
    });

    it('points every dependsOn to an existing id', () => {
        const ids = new Set<string>(ROLE_IDS);
        for (const d of ROLE_CATALOG) for (const dep of d.dependsOn) expect(ids.has(dep), `${d.id} -> ${dep}`).toBe(true);
    });

    it('has an acyclic dependency graph', () => {
        const state = new Map<RoleId, 'open' | 'done'>();
        const visit = (id: RoleId, trail: RoleId[]): void => {
            if (state.get(id) === 'done') return;
            expect(state.get(id), `cycle through ${[...trail, id].join(' -> ')}`).not.toBe('open');
            state.set(id, 'open');
            for (const dep of roleDescriptor(id).dependsOn) visit(dep, [...trail, id]);
            state.set(id, 'done');
        };
        for (const id of ROLE_IDS) visit(id, []);
        expect(state.size).toBe(ROLE_IDS.length);
    });

    it('carries a label and a one-line description for every role', () => {
        for (const d of ROLE_CATALOG) {
            expect(d.label.trim(), d.id).not.toBe('');
            expect(d.description.trim(), d.id).not.toBe('');
            expect(d.description, d.id).not.toMatch(/\n/);
        }
        expect(roleDescriptor('ownedTransitions').label).toBe('Owned transitions');
        expect(roleDescriptor('nextState').label).toBe('Next state');
    });

    it('matches the rows of the table that drive the profiles', () => {
        expect(roleDescriptor('event')).toMatchObject({ group: 'events', key: null, kind: 'derived', dependsOn: ['trigger'] });
        expect(roleDescriptor('ownedTransitions')).toMatchObject({ group: 'controlFlow', key: 'simOwnedTransitions', kind: 'reference', dependsOn: ['node', 'transition'] });
        expect(roleDescriptor('arcWeight')).toMatchObject({ group: 'petri', key: 'simArcWeight', kind: 'intAttribute', dependsOn: ['arc'] });
        expect(roleDescriptor('bound')).toMatchObject({ group: 'general', key: 'simBound', kind: 'int', dependsOn: [] });
        expect(roleDescriptor('stateAttributes')).toMatchObject({ group: 'data', key: 'simStateAttributes', kind: 'declarations', dependsOn: [] });
        expect(roleDescriptor('guard')).toMatchObject({ group: 'data', key: 'simGuard', kind: 'expressionAttribute', dependsOn: ['transition'] });
        expect(roleDescriptor('entry')).toMatchObject({ group: 'data', key: 'simEntry', kind: 'actionListAttribute', dependsOn: ['node', 'stateAttributes'] });
        expect(roleDescriptor('action').dependsOn).toEqual(['transition', 'stateAttributes']);
        expect(roleDescriptor('exit').dependsOn).toEqual(['node', 'stateAttributes']);
        expect(roleDescriptor('transitionOutput')).toMatchObject({ group: 'output', key: 'simTransitionOutput', kind: 'attribute', dependsOn: ['transition'] });
    });
});

describe('roleCatalog: lookups', () => {
    it('finds the role of a key, and none for simEvent or a stranger', () => {
        expect(roleOfKey('simNextState')).toBe('nextState');
        expect(roleOfKey('simAccepting')).toBe('accepting');
        expect(roleOfKey('simEvent')).toBeUndefined();
        expect(roleOfKey('simProfile')).toBeUndefined();
    });

    it('lists the direct dependents of a role', () => {
        expect(dependentsOf('arc')).toEqual(['arcSource', 'arcTarget', 'arcWeight', 'inhibitorArc']);
        expect(dependentsOf('trigger')).toEqual(['event', 'eventIdentifier']);
        expect(dependentsOf('bound')).toEqual([]);
    });
});

describe('roleCatalog: the keys against the code', () => {
    const sources = readSources();

    it('reads the simulation sources (control: the scan is not empty)', () => {
        expect(sources.size).toBeGreaterThan(5);
        expect([...sources.values()].some(s => quoted(s, 'simNode'))).toBe(true);
    });

    it('finds every existing key of the catalog as a string literal in the code', () => {
        const existing = ROLE_CATALOG.map(d => d.key).filter((k): k is string => k !== null && !NEW_KEYS.includes(k));
        expect(existing).toHaveLength(31);
        for (const key of existing) {
            expect([...sources.values()].some(s => quoted(s, key)), key).toBe(true);
        }
    });

    it('finds none of the new keys in the code (nothing reads or writes them, R-SIM-52)', () => {
        for (const key of NEW_KEYS) {
            expect(ROLE_CATALOG.some(d => d.key === key), key).toBe(true);
            expect([...sources.values()].some(s => quoted(s, key)), key).toBe(false);
        }
    });
});

describe('R-SIM-90: Guard, Action, Entry and Exit hold a list of attributes (P-2026-09-29-0010)', () => {
    it('multi is set on the four Data roles, Operation and Body, and on no other (mutant: an output role flagged)', () => {
        expect(ROLE_CATALOG.filter(d => d.multi).map(d => d.id)).toEqual(['guard', 'action', 'entry', 'exit', 'operation', 'body']);
        // control: the single-valued roles of the amendment stay single
        for (const id of ['eventIdentifier', 'stateOutput', 'transitionOutput', 'arcWeight', 'bound'] as const) {
            expect(roleDescriptor(id).multi, id).toBeUndefined();
        }
    });

    it('roleValues: unset reads [], a plain id one element, a JSON array its elements in order', () => {
        expect(roleValues(undefined)).toEqual([]);
        expect(roleValues(null)).toEqual([]);
        expect(roleValues('')).toEqual([]);
        expect(roleValues(42)).toEqual([]);
        expect(roleValues('A')).toEqual(['A']);
        expect(roleValues('["A","B"]')).toEqual(['A', 'B']);
        expect(roleValues(' ["B", "A"] ')).toEqual(['B', 'A']);
    });

    it('roleValues drops a repeated attribute, the first kept (mutant: the list left as parsed)', () => {
        expect(roleValues('["A","A"]')).toEqual(['A']);
        expect(roleValues('["B","A","B"]')).toEqual(['B', 'A']);
    });

    it('roleValues drops an element that is not a non-empty string', () => {
        expect(roleValues('["A","",3,null,"B"]')).toEqual(['A', 'B']);
    });

    it('a text that does not parse reads as one bad value, never as unset (mutant: [] on a parse error)', () => {
        expect(roleValues('[bad')).toEqual(['[bad']);
        expect(roleValues('["A",')).toEqual(['["A",']);
    });

    it('encodeRoleValues: none is undefined, one the plain id, two or more a JSON array (mutant: a single element encoded as JSON)', () => {
        expect(encodeRoleValues([])).toBeUndefined();
        expect(encodeRoleValues(['A'])).toBe('A');
        expect(encodeRoleValues(['A', 'B'])).toBe('["A","B"]');
        // a repeated or empty id is dropped before the choice of the form
        expect(encodeRoleValues(['A', 'A'])).toBe('A');
        expect(encodeRoleValues(['', 'B', ''])).toBe('B');
    });

    it('decode after encode is the identity on lists of distinct ids', () => {
        for (const ids of [[], ['A'], ['A', 'B'], ['Pointer1_x', 'Pointer2_y', 'Pointer3_z']]) {
            expect(roleValues(encodeRoleValues(ids))).toEqual(ids);
        }
    });
});

describe('the dcn group (P-2026-11-07-0941, R-DCN-8): the roles of the «Dynamic classification» profile', () => {
    const DCN: RoleId[] = [
        'staticClass', 'viewpoints', 'dynamicClasses', 'invariant', 'operation', 'precondition', 'body',
        'redefines', 'monitor', 'overlapping', 'complete', 'dcnStep',
        'coherence', 'coherenceContext', 'coherencePointwise', 'coherencePattern',
        'persistenceCondition', 'persistenceBound', 'responseTrigger', 'responseResponse', 'responseBound',
    ];

    it('are the last twenty-one ids of the catalog, in this order, and the only roles of the group', () => {
        expect(ROLE_IDS.slice(32)).toEqual(DCN);
        expect(ROLE_CATALOG.filter(d => d.group === 'dcn').map(d => d.id)).toEqual(DCN);
    });

    it('carry the key, kind and dependencies of the prompt (mutant: a kind or a dependency changed)', () => {
        expect(DCN.map(r => [r, roleDescriptor(r).key, roleDescriptor(r).kind, roleDescriptor(r).dependsOn])).toEqual([
            ['staticClass', 'simStaticClass', 'class', []],
            ['viewpoints', 'simViewpoints', 'reference', ['staticClass']],
            ['dynamicClasses', 'simDynamicClasses', 'reference', ['viewpoints']],
            ['invariant', 'simInvariant', 'expressionAttribute', ['dynamicClasses']],
            ['operation', 'simOperation', 'reference', ['staticClass']],
            ['precondition', 'simPrecondition', 'expressionAttribute', ['operation']],
            ['body', 'simBody', 'actionListAttribute', ['operation']],
            ['redefines', 'simRedefines', 'reference', ['operation']],
            ['monitor', 'simMonitor', 'reference', ['dynamicClasses']],
            ['overlapping', 'simOverlapping', 'attribute', ['viewpoints']],
            ['complete', 'simComplete', 'attribute', ['viewpoints']],
            ['dcnStep', 'simDcnStep', 'attribute', ['staticClass']],
            ['coherence', 'simCoherence', 'class', ['staticClass']],
            ['coherenceContext', 'simCoherenceContext', 'reference', ['coherence']],
            ['coherencePointwise', 'simCoherencePointwise', 'expressionAttribute', ['coherence']],
            ['coherencePattern', 'simCoherencePattern', 'reference', ['coherence']],
            ['persistenceCondition', 'simPersistenceCondition', 'expressionAttribute', ['coherencePattern']],
            ['persistenceBound', 'simPersistenceBound', 'intAttribute', ['coherencePattern']],
            ['responseTrigger', 'simResponseTrigger', 'expressionAttribute', ['coherencePattern']],
            ['responseResponse', 'simResponseResponse', 'expressionAttribute', ['coherencePattern']],
            ['responseBound', 'simResponseBound', 'intAttribute', ['coherencePattern']],
        ]);
    });

    it('list the coherence roles as optional: none is in the closure of the dcn shape (mutant: a coherence role in the closure)', () => {
        for (const r of DCN.slice(12)) expect(closureRoles('dcn'), r).not.toContain(r);
    });

    it('are single-valued but Operation and Body (R-SIM-90), and no role of the other groups depends on them', () => {
        for (const r of DCN) expect(roleDescriptor(r).multi, r).toBe(r === 'operation' || r === 'body' ? true : undefined);
        for (const d of ROLE_CATALOG) {
            if (d.group === 'dcn') continue;
            for (const dep of d.dependsOn) expect(DCN.includes(dep), `${d.id} -> ${dep}`).toBe(false);
        }
    });

    it('are found by their keys, and leave the lookups of the existing roles as they were', () => {
        expect(roleOfKey('simInvariant')).toBe('invariant');
        expect(roleOfKey('simComplete')).toBe('complete');
        expect(dependentsOf('viewpoints')).toEqual(['dynamicClasses', 'overlapping', 'complete']);
        expect(dependentsOf('operation')).toEqual(['precondition', 'body', 'redefines']);
        // control: the dependents of an existing role are unchanged
        expect(dependentsOf('transition')).toEqual(['ownedTransitions', 'source', 'nextState', 'trigger', 'guard', 'action', 'transitionOutput']);
    });
});
