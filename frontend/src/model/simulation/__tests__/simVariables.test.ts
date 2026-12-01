/**
 * The variable roles (R-SIM-148, slice S4 of docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md,
 * P-2026-11-29-0858): a model declares globals as M1 objects too.
 *
 * Executes the public functions (P11) on a fixture that is not a demo model: the turnstile lecture example
 * (codegen/examples/turnstile), DemoESM-shaped, read fresh and given a `Variable` metaclass
 * `{ name, domain, initial: EString }`, the three roles bound to it and one instance `level` (`0..3`, initial `2`),
 * read and written by the transitions as `model.[level]` (the Tank of the report's §3: coin drains, push refills).
 * The run (`startRun`), the codegen target (`compileModelRun`) and the helper `modelGlobals` are compared on the
 * same lookup. Each test name says which break kills it; the mutation bench is in the commit message.
 */

import { describe, it, expect } from 'vitest';
import { JjelEvaluator } from '../../../jjel/evaluator';
import { parseExpressionStrict } from '../../../jjel/parser';
import { buildGuardContext, toJjelStateAccess } from '../guardContext';
import { stateAccess, step as coreStep } from '../netStep';
import type { NetConfiguration, SimState } from '../netTypes';
import { modelGlobals } from '../variableDomain';
import { ROLE_IDS, roleDescriptor } from '../roleCatalog';
import type { RoleId } from '../roleCatalog';
import { SYSTEM_PROFILES, systemProfile } from '../simProfiles';
import type { RoleMode, SimProfile } from '../simProfiles';
import { decodeProfile, encodeProfile } from '../profileCodec';
import { STATE_ATTRIBUTES_KEY } from '../stateAttributesCodec';
import { runSignature, startRun } from '../../../components/editor-v2/sim/simBridge';
import { boardContextOf } from '../../../components/editor-v2/sim/simBoard';
import { modelDeclarationScope, variableScope } from '../../../components/editor-v2/sim/simStateUsage';
import { compileModelRun } from '../../../codegen/target/js/access';
import { simulate } from '../../../codegen/oracle/oracle';
import { observeSim } from '../../../codegen/oracle/observe';
import { loadExample, recordOf } from '../../../codegen/oracle/__tests__/exampleFixture';
import type { ScenarioRecord } from '../scenarioCodec';

type Lookup = Record<string, any>;

const VARIABLE_ROLES = ['variable', 'variableDomain', 'variableInitial'] as RoleId[];

// ── the fixture ─────────────────────────────────────────────────────────────

interface VariableSpec { id: string; name: string; domain?: string; initial?: string }

/** The turnstile, read fresh, with the Variable metaclass, its roles and `variables` as instances of the model. */
function fixture(variables: VariableSpec[] = [{ id: 'var_level', name: 'level', domain: '0..3', initial: '2' }]): Lookup {
    const L: Lookup = loadExample('turnstile').lookup;
    L.C_Variable = { className: 'DClass', id: 'C_Variable', name: 'Variable', extends: [], abstract: false };
    for (const f of ['name', 'domain', 'initial']) {
        L[`F_Variable_${f}`] = { className: 'DAttribute', id: `F_Variable_${f}`, name: f, father: 'C_Variable', type: 'Pointer_ESTRING', upperBound: 1 };
    }
    L.MM._state = { ...L.MM._state, simVariable: 'C_Variable', simVariableDomain: 'F_Variable_domain', simVariableInitial: 'F_Variable_initial' };
    for (const v of variables) addVariable(L, v);
    // coin drains the tank while it is not empty, push refills it.
    L.V_tc_guard.values = ['model.[level] > 0'];
    L.V_tc_effect.values = ['model.[coins] := model.[coins] + 1', 'model.[level] := model.[level] - 1'];
    L.V_tp_effect.values = ['model.[coins] := 0', 'model.[level] := 3'];
    return L;
}

function addVariable(L: Lookup, v: VariableSpec): void {
    const slots: Array<[string, string | undefined]> = [['name', v.name], ['domain', v.domain], ['initial', v.initial]];
    L[v.id] = { className: 'DObject', id: v.id, name: v.name, instanceof: 'C_Variable', father: 'M', features: slots.map(([f]) => `S_${v.id}_${f}`) };
    for (const [f, value] of slots) {
        L[`S_${v.id}_${f}`] = { className: 'DValue', id: `S_${v.id}_${f}`, instanceof: `F_Variable_${f}`, father: v.id, values: value === undefined ? [] : [value] };
    }
}

const raw = (L: Lookup) => L.MM._state as Record<string, unknown>;

function started(L: Lookup) {
    const s = startRun(L, 'M', 'MM', '', () => recordOf(L, 'M') as any, 1);
    if (s.kind !== 'started') throw new Error(`the bridge refused: ${(s as any).reason}`);
    return s.run;
}

const attrsOf = (state: SimState, element = 'M') => Object.fromEntries(state.attrs.get(element) ?? new Map());

/** The five steps of the parity test: drain twice, a coin on the empty tank discarded, pay, pass back. */
const SCENARIO: ScenarioRecord = {
    name: 'Drain, refill',
    steps: [
        { event: 'coin', selector: 'tc', kind: 'fired' },
        { event: 'coin', selector: 'tc', kind: 'fired' },
        { event: 'coin', selector: null, kind: 'discard' },
        { event: 'push', selector: 'tp', kind: 'fired' },
        { event: 'push', selector: 'tu', kind: 'fired' },
    ],
} as ScenarioRecord;

// ── the helper ──────────────────────────────────────────────────────────────

describe('modelGlobals: the bag globals, then the variable instances in model order', () => {
    it('gives the bag globals first, then each instance as a global of its name, domain and initial (mutant: variables before the bag globals)', () => {
        const L = fixture([
            { id: 'var_level', name: 'level', domain: '0..3', initial: '2' },
            { id: 'var_mode', name: 'mode', domain: '{Idle, Busy}', initial: 'Busy' },
            { id: 'var_flag', name: 'flag', domain: 'boolean', initial: 'true' },
        ]);
        const out = modelGlobals(L, 'M', raw(L));
        expect(out.defects).toEqual([]);
        expect(out.decls.map(d => d.name)).toEqual(['coins', 'paid', 'level', 'mode', 'flag']);
        expect(out.decls.slice(2)).toEqual([
            { name: 'level', metaclass: null, space: 'semantic', domain: { kind: 'range', min: 0, max: 3 }, initial: 2, variable: 'var_level' },
            { name: 'mode', metaclass: null, space: 'semantic', domain: { kind: 'enum', literals: ['Idle', 'Busy'] }, initial: 'Busy', variable: 'var_mode' },
            { name: 'flag', metaclass: null, space: 'semantic', domain: { kind: 'boolean' }, initial: true, variable: 'var_flag' },
        ]);
    });

    it('drops the variables with the bag globals when the profile turns stateAttributes off (mutant: the off drop forgotten)', () => {
        const L = fixture();
        const off = modelGlobals(L, 'M', { ...raw(L), simProfile: 'stateMachine' });
        expect(off).toEqual({ decls: [], defects: [] });
    });

    it('drops the variables alone when a profile turns the variable role off, the bag globals kept', () => {
        const L = fixture();
        const profile = userCopy('extendedStateMachine', { variable: { mode: 'off', reason: 'Not wanted' } });
        const out = modelGlobals(L, 'M', { ...raw(L), simProfile: encodeProfile(profile) });
        expect(out.decls.map(d => d.name)).toEqual(['coins', 'paid']);
    });

    it('reads no variable when the role is not bound', () => {
        const L = fixture();
        delete L.MM._state.simVariable;
        expect(modelGlobals(L, 'M', raw(L)).decls.map(d => d.name)).toEqual(['coins', 'paid']);
    });
});

// ── the run ─────────────────────────────────────────────────────────────────

describe('the run reads the variables', () => {
    it('σ0 holds the instance\'s initial beside the bag globals (mutant: startRun reads the bag alone)', () => {
        const run = started(fixture());
        expect(attrsOf(run.net.initial)).toEqual({ coins: 0, level: 2 });
        expect(run.net.declarationDefects ?? []).toEqual([]);
    });

    it('the machine reads and writes model.[level]: two coins drain it, the third is discarded', () => {
        const run = started(fixture());
        let cfg: NetConfiguration = { state: run.net.initial, event: null };
        const levels: unknown[] = [];
        for (const s of SCENARIO.steps.slice(0, 3)) {
            const o = coreStep(run.net, { state: cfg.state, event: s.event }, s.selector, run.guards as any, run.actions as any, run.derived);
            if (o.kind === 'inadmissible') throw new Error('inadmissible');
            expect(o.kind).toBe(s.kind);
            cfg = o.next;
            levels.push(attrsOf(cfg.state).level);
        }
        expect(levels).toEqual([1, 0, 0]);
    });

    it('a variable shadows a metamodel global of the same name, with no defect (R-SIM-94 unchanged)', () => {
        const L = fixture();
        L.MM._state[STATE_ATTRIBUTES_KEY] = JSON.stringify({ v: 1, attrs: [{ name: 'level', metaclass: null, space: 'semantic', domain: { kind: 'range', min: 0, max: 9 }, initial: '7' }] });
        const run = started(L);
        expect(attrsOf(run.net.initial).level).toBe(2);
        expect(run.net.declarationDefects ?? []).toEqual([]);
        expect(run.net.attributes.filter(d => d.name === 'level')).toHaveLength(1);
    });

    it('the board sees the variable without a run (mutant: boardContextOf reads the bag alone)', () => {
        const L = fixture();
        const ctx = boardContextOf(L, 'M', 'MM');
        expect(ctx).not.toBeNull();
        expect(JSON.stringify((ctx as any).net?.attributes ?? (ctx as any).attributes ?? ctx)).toContain('"level"');
    });

    it('an edit of an instance\'s domain slot moves runSignature (R-SIM-34)', () => {
        const L = fixture();
        const before = runSignature(L, 'M', 'MM');
        L.S_var_level_domain.values = ['0..5'];
        expect(runSignature(L, 'M', 'MM')).not.toBe(before);
    });
});

// ── the defects ─────────────────────────────────────────────────────────────

describe('defects: a malformed instance is a defect of that record, the others compile (R-SIM-68)', () => {
    const LEVEL: VariableSpec = { id: 'var_level', name: 'level', domain: '0..3', initial: '2' };
    it.each([
        ['record', { id: 'var_bad', name: 'bad', domain: 'word', initial: '0' }],
        ['record', { id: 'var_bad', name: 'bad', domain: '{A, A}', initial: 'A' }],
        ['record', { id: 'var_bad', name: '', domain: '0..3', initial: '0' }],
        ['no-domain', { id: 'var_bad', name: 'bad', domain: '', initial: '0' }],
        ['no-domain', { id: 'var_bad', name: 'bad', initial: '0' }],
        ['bounds', { id: 'var_bad', name: 'bad', domain: '3..1', initial: '2' }],
        ['initial', { id: 'var_bad', name: 'bad', domain: '0..3', initial: '7' }],
        ['initial', { id: 'var_bad', name: 'bad', domain: '{A, B}', initial: 'C' }],
        ['initial', { id: 'var_bad', name: 'bad', domain: '0..3', initial: '1 +' }],
        ['initial', { id: 'var_bad', name: 'bad', domain: 'boolean' }],
        ['reserved', { id: 'var_bad', name: 'marked', domain: '0..3', initial: '0' }],
        ['reserved', { id: 'var_bad', name: 'tokens', domain: '0..3', initial: '0' }],
    ] as Array<[string, VariableSpec]>)('%s, named by its element: %j', (code, bad) => {
        const L = fixture([bad, LEVEL]);
        const out = modelGlobals(L, 'M', raw(L));
        expect(out.defects).toHaveLength(1);
        expect(out.defects[0]).toMatchObject({ code, element: 'var_bad' });
        expect(out.defects[0].message).not.toContain('var_bad');
        expect(out.decls.map(d => d.name)).toEqual(['coins', 'paid', 'level']);
        expect(attrsOf(started(L).net.initial)).toEqual({ coins: 0, level: 2 });
    });

    it('self, event, model and node stay legal names, as for any global', () => {
        const L = fixture([{ id: 'var_self', name: 'self', domain: 'boolean', initial: 'false' }]);
        expect(modelGlobals(L, 'M', raw(L)).defects).toEqual([]);
    });

    it('twice against a bag global: the bag global kept, the defect named by the instance (mutant: variables first, or the element the model)', () => {
        const L = fixture([LEVEL, { id: 'var_coins', name: 'coins', domain: '0..3', initial: '3' }]);
        const run = started(L);
        expect(attrsOf(run.net.initial)).toEqual({ coins: 0, level: 2 });
        expect(run.net.declarationDefects).toEqual([expect.objectContaining({ code: 'twice', name: 'coins', element: 'var_coins' })]);
    });

    it('twice between two instances: the first kept, the defect named by the second', () => {
        const L = fixture([LEVEL, { id: 'var_level2', name: 'level', domain: '0..3', initial: '0' }]);
        const run = started(L);
        expect(attrsOf(run.net.initial)).toEqual({ coins: 0, level: 2 });
        expect(run.net.declarationDefects).toEqual([expect.objectContaining({ code: 'twice', name: 'level', element: 'var_level2' })]);
    });

    it('the panel line names the instance', () => {
        const L = fixture([LEVEL, { id: 'var_bad', name: 'bad', domain: '3..1', initial: '2' }]);
        const s = startRun(L, 'M', 'MM', '', () => recordOf(L, 'M') as any, 1) as any;
        const line = (s.compileDefects ?? []).find((d: any) => d.element === 'bad');
        expect(line).toMatchObject({ role: 'declaration', detail: 'min 3 > max 1 on bad' });
    });
});

// ── the JjEL context ────────────────────────────────────────────────────────

describe('the JjEL context of a guard (report §1.4)', () => {
    it('a bare `level` is the instance object, `model.[level]` its value', () => {
        const run = started(fixture());
        const ctx = buildGuardContext(run.snapshot!, { transitionId: 'tc' }, { event: null }, toJjelStateAccess(stateAccess(run.net.initial, 'tc'), run.net.places));
        if (ctx === null) throw new Error('no context');
        const ev = new JjelEvaluator();
        const bare = ev.evaluateWithDiagnostics(parse('level'), ctx).value as any;
        expect(bare?.id).toBe('var_level');
        expect(ev.evaluateWithDiagnostics(parse('model.[level]'), ctx).value).toBe(2);
    });
});

// ── the codegen target ──────────────────────────────────────────────────────

describe('the JS codegen target agrees with the run (oracle parity)', () => {
    it('σ0 and the first five steps of the fixture (mutant: access.ts bypasses modelGlobals)', () => {
        const L = fixture();
        const r = compileModelRun(L, 'M', recordOf(L, 'M'));
        if (r.kind !== 'ok') throw new Error(r.reason);
        const bridge = started(fixture());
        expect(observeSim(r.run.net.initial)).toEqual(observeSim(bridge.net.initial));
        let cfg: NetConfiguration = { state: bridge.net.initial, event: null };
        const expected = [observeSim(cfg.state)];
        for (const s of SCENARIO.steps) {
            const o = coreStep(bridge.net, { state: cfg.state, event: s.event }, s.selector, bridge.guards, bridge.actions, bridge.derived);
            if (o.kind === 'inadmissible') throw new Error('the bridge refuses the scenario');
            expect(o.kind).toBe(s.kind);
            expected.push(observeSim(o.next.state));
            cfg = o.next;
        }
        const replay = simulate(r.run, SCENARIO);
        expect(replay.failure).toBeNull();
        expect(replay.trace.map(s => s.observed)).toEqual(expected);
        expect(attrsOf(cfg.state).level).toBe(3);
    });
});

// ── the State page ──────────────────────────────────────────────────────────

describe('the State page scope', () => {
    it('the variables are in scope as globals, shadowing a metamodel global of the same name', () => {
        const L = fixture();
        const vars = variableScope(modelGlobals(L, 'M', raw(L)).decls);
        expect(vars).toEqual([{ name: 'level', metaclass: null, space: 'semantic', domain: { kind: 'range', min: 0, max: 3 }, initial: '2' }]);
        const metamodel = [{ name: 'level', metaclass: null, space: 'semantic' as const, domain: { kind: 'boolean' as const }, initial: 'false' }];
        expect(modelDeclarationScope([], metamodel, vars)).toEqual(vars);
        expect(modelDeclarationScope([], metamodel)).toEqual(metamodel);
    });
});

// ── the roles and the profiles ──────────────────────────────────────────────

function userCopy(id: string, modes: Partial<Record<RoleId, RoleMode>> = {}): SimProfile {
    const base = systemProfile(id)!;
    return {
        id: `u-${id}`, name: `Mine ${id}`, system: false, basedOn: base.id as SimProfile['basedOn'], shape: base.shape,
        modes: { ...base.modes, ...modes }, params: base.params, constraints: base.constraints, addedRequired: base.addedRequired,
    };
}

/** The JSON a profile had when it was saved before the variable roles: the same string without their keys. */
function storedBefore(profile: SimProfile): string {
    const o = JSON.parse(encodeProfile(profile));
    for (const r of VARIABLE_ROLES) delete o.modes[r];
    return JSON.stringify(o);
}

describe('the roles', () => {
    it('are in the catalog after halting, in the data group, the class role depending on stateAttributes', () => {
        const at = (ROLE_IDS as readonly string[]).indexOf('halting');
        expect(ROLE_IDS.slice(at + 1, at + 4)).toEqual(VARIABLE_ROLES);
        expect(roleDescriptor('variable' as RoleId)).toMatchObject({ key: 'simVariable', kind: 'class', group: 'data', dependsOn: ['stateAttributes'] });
        expect(roleDescriptor('variableDomain' as RoleId)).toMatchObject({ key: 'simVariableDomain', kind: 'attribute', dependsOn: ['variable'] });
        expect(roleDescriptor('variableInitial' as RoleId)).toMatchObject({ key: 'simVariableInitial', kind: 'attribute', dependsOn: ['variable'] });
    });

    it('are edit in Flowchart / Activity and Extended state machine, off elsewhere', () => {
        for (const p of SYSTEM_PROFILES) {
            const want = p.id === 'flowchart' || p.id === 'extendedStateMachine' ? 'edit' : 'off';
            for (const r of VARIABLE_ROLES) expect(`${p.id}:${r}:${p.modes[r].mode}`).toBe(`${p.id}:${r}:${want}`);
        }
    });

    for (const id of ['extendedStateMachine', 'flowchart', 'stateMachine', 'petri', 'dynamicClassification']) {
        it(`${id}: a stored user profile without the roles decodes them off and re-encodes byte-identical`, () => {
            const old = storedBefore(userCopy(id));
            expect(old).not.toContain('"variable');
            const decoded = decodeProfile(old);
            expect(decoded).not.toBeNull();
            for (const r of VARIABLE_ROLES) expect(decoded!.modes[r].mode).toBe('off');
            expect(encodeProfile(decoded!)).toBe(old);
        });
    }
});

function parse(text: string) {
    const p = parseExpressionStrict(text);
    if (p.errors.length > 0 || !p.expression) throw new Error(`parse: ${text}`);
    return p.expression;
}
