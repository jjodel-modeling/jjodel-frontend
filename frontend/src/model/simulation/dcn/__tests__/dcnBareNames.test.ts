/**
 * dcnBareNames — bare feature names in the DCN funnels are qualified to
 * `self.` at parse time (R-DCN-54, P-2026-11-29-1810): invariants, the
 * precondition and the body of a transition, and the bare action target.
 *
 * The view is the synthetic drone model of dcnStep.test.ts, copied (a test
 * file is not imported by another). The rows C1, C2, C5 and C6 are those of
 * docs/discovery/discovery_2026-11-29_dcn_bare_names.md §1.3, rerun: before
 * R-DCN-54 a bare `battery == 0` read the Property element named `battery`
 * and was `false` on Empty; a bare action target did not parse; `wp` left a
 * bare condition unchanged. Each test names the mutant that kills it (the
 * bench is in the commit message).
 */

import { describe, it, expect } from 'vitest';
import type { JjelValue } from '../../../../jjel/evaluator';
import { parseAction, parseExpressionStrict } from '../../../../jjel/parser';
import { printAction, printJjel, qualifyBareNames, weakestPrecondition } from '../../../../jjel/transform';
import { encodeRoleValues } from '../../roleCatalog';
import { dcnStcFromRoles } from '../dcnRoles';
import type { DcnStc } from '../dcnRoles';
import { compileDcn, DCN_TICK_EVENT } from '../dcnCompile';
import type { DcnCompileInput, DcnCompiled, DcnReadView } from '../dcnCompile';
import { readDcnModel } from '../dcnHandles';
import type { DcnModel } from '../dcnHandles';
import { dcnNucleus, readDcnStep } from '../dcnStep';
import type { DcnNucleus } from '../dcnStep';
import { dcnBareNameScopes } from '../../../dcn/dcnBareNames';
import { freezeSnapshot } from '../../guardContext';
import type { SimSnapshot } from '../../guardContext';
import type { SimState, SimValue, StepOutcome } from '../../netTypes';
import type { OntoBinding } from '../../../ontological/bindingCodec';

// ── the metamodel: M2 classes and their supertypes ───────────────────────────

const SUPERS: Record<string, string[]> = {
    NamedElement: [], Classifier: ['NamedElement'], Class: ['Classifier'], StaticClass: ['Class'],
    DataType: ['Classifier'], PrimitiveType: ['DataType'], Enumeration: ['DataType'],
    InstanceSpecification: ['NamedElement'], EnumerationLiteral: ['InstanceSpecification'], Slot: [],
    ValueSpecification: [], LiteralInteger: ['ValueSpecification'], LiteralString: ['ValueSpecification'],
    LiteralBoolean: ['ValueSpecification'], InstanceValue: ['ValueSpecification'],
    Property: ['NamedElement'], Parameter: ['NamedElement'], Operation: ['NamedElement'], Generalization: [],
    Viewpoint: ['NamedElement'], DynamicClass: ['NamedElement'], Monitor: ['NamedElement'],
};
const conformsTo = (m: string, s: string): boolean => m === s || (SUPERS[m] ?? []).some(x => conformsTo(x, s));

const STC = dcnStcFromRoles({
    simStaticClass: 'StaticClass',
    simViewpoints: 'StaticClass.viewpoints',
    simDynamicClasses: 'Viewpoint.classes',
    simInvariant: 'DynamicClass.invariant',
    simOperation: encodeRoleValues(['Class.ownedOperations', 'DynamicClass.operations']),
    simPrecondition: 'Operation.pre',
    simBody: encodeRoleValues(['Operation.body', 'Monitor.body']),
    simRedefines: 'Operation.redefines',
    simMonitor: 'DynamicClass.monitors',
    simOverlapping: 'Viewpoint.isOverlapping',
    simComplete: 'Viewpoint.isComplete',
}) as DcnStc;

const BINDING: OntoBinding = {
    name: 'object',
    typeReference: 'InstanceSpecification.classifier',
    slotContainer: 'InstanceSpecification.slots',
    definingFeature: 'Slot.definingFeature',
    valueHolder: 'Slot.values',
    featureContainer: 'Class.ownedAttributes',
    generalization: { via: 'Classifier.generalizations', general: 'Generalization.general' },
    abstractFlag: 'Classifier.isAbstract',
    featureType: 'TypedElement.type',
    defaultValue: 'Property.defaultValue',
    valueKinds: [
        { when: 'primitive:Boolean', create: 'LiteralBoolean', field: 'LiteralBoolean.value' },
        { when: 'primitive:String', create: 'LiteralString', field: 'LiteralString.value' },
        { when: 'primitive:Integer', create: 'LiteralInteger', field: 'LiteralInteger.value' },
        { when: 'instance', create: 'InstanceValue', field: 'InstanceValue.instance' },
    ],
    featureSources: [{ path: ['StaticClass.viewpoints', 'Viewpoint.classes', 'DynamicClass.attributes'] }],
};

const FEATURES = {
    rangeMin: 'Property.rangeMin', rangeMax: 'Property.rangeMax',
    literals: 'Enumeration.ownedLiterals', parameters: 'Operation.ownedParameters',
};
const UPPER = 'Property.upper';

// ── the model: M1 objects ────────────────────────────────────────────────────

interface Obj { meta: string; name?: string; refs?: Record<string, string[]>; attrs?: Record<string, unknown> }
type Model = Record<string, Obj>;

const WIND = 'self.ownedSensors.last.speed';

function droneModel(): Model {
    const m: Model = {};
    const add = (id: string, o: Obj) => { m[id] = o; };
    const push = (id: string, ref: string, ...targets: string[]) => {
        const refs = (m[id].refs ??= {});
        (refs[ref] ??= []).push(...targets);
    };
    for (const p of ['Integer', 'Boolean', 'String']) add(p, { meta: 'PrimitiveType', name: p });
    add('SensorStatus', { meta: 'Enumeration', name: 'SensorStatus' });
    for (const l of ['OK', 'Fault', 'Calibrating']) {
        add(`lit_${l}`, { meta: 'EnumerationLiteral', name: l, refs: { 'InstanceSpecification.classifier': ['SensorStatus'] } });
        push('SensorStatus', 'Enumeration.ownedLiterals', `lit_${l}`);
    }
    const prop = (owner: string, ref: string, id: string, name: string, type: string, attrs: Record<string, unknown> = {}) => {
        add(id, { meta: 'Property', name, refs: { 'TypedElement.type': [type] }, attrs });
        push(owner, ref, id);
    };
    const op = (owner: string, ref: string, id: string, name: string, body: string[], pre?: string) => {
        add(id, { meta: 'Operation', name, attrs: { 'Operation.body': body, ...(pre ? { 'Operation.pre': pre } : {}) } });
        push(owner, ref, id);
    };
    const dyn = (vp: string, id: string, inv: string) => {
        add(id, { meta: 'DynamicClass', name: id, attrs: { 'DynamicClass.invariant': inv } });
        push(vp, 'Viewpoint.classes', id);
    };
    const monitor = (dc: string, id: string, name: string, body: string[]) => {
        add(id, { meta: 'Monitor', name, attrs: { 'Monitor.body': body } });
        push(dc, 'DynamicClass.monitors', id);
    };

    // Drone and its viewpoint Mode (chapter Fig. 6), with a link to its weather unit; `land` redefined in Flying.
    add('Drone', { meta: 'StaticClass', name: 'Drone', attrs: { 'Classifier.isAbstract': false } });
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_distance', 'distance', 'Integer');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_speed', 'speed', 'Integer');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_power', 'power', 'Integer');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_battery', 'battery', 'Integer', { 'Property.rangeMin': 0, 'Property.rangeMax': 100 });
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_vmax', 'vmax', 'Integer', { 'Property.defaultValue': '15' });
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_wau', 'wau', 'WeatherAssessmentUnit', { [UPPER]: 1 });
    op('Drone', 'Class.ownedOperations', 'op_Drone_land', 'land', ['self.speed := 0']);
    add('Mode', { meta: 'Viewpoint', name: 'Mode', attrs: { 'Viewpoint.isOverlapping': true, 'Viewpoint.isComplete': true } });
    push('Drone', 'StaticClass.viewpoints', 'Mode');
    dyn('Mode', 'Charging', 'self.distance == 0 and self.speed == 0 and self.battery < 100');
    monitor('Charging', 'mon_Charging_charge', 'charge', ['self.battery := self.battery + 1']);
    prop('Charging', 'DynamicClass.attributes', 'p_Charging_plugged', 'plugged', 'Boolean', { 'Property.defaultValue': 'false' });
    dyn('Mode', 'Ready', 'self.distance == 0 and self.speed == 0 and self.battery == 100');
    op('Ready', 'DynamicClass.operations', 'op_Ready_takeOff', 'takeOff', ['self.speed := 1']);
    dyn('Mode', 'Flying', 'self.battery > 0 and self.speed > 0');
    op('Flying', 'DynamicClass.operations', 'op_Flying_rampUp', 'rampUp',
        ['self.speed := self.speed + 1', 'self.power := self.power + 1'], 'self.speed < self.vmax');
    op('Flying', 'DynamicClass.operations', 'op_Flying_land', 'land', ['self.distance := 0']);
    push('op_Flying_land', 'Operation.redefines', 'op_Drone_land');
    monitor('Flying', 'mon_Flying_drain', 'drain', ['self.battery := self.battery - 1', 'self.distance := self.distance + self.speed']);
    prop('Flying', 'DynamicClass.attributes', 'p_Flying_altitude', 'altitude', 'Integer', { 'Property.rangeMin': 0, 'Property.rangeMax': 120 });
    dyn('Mode', 'Empty', 'self.battery == 0');

    // WeatherAssessmentUnit and Alert on the last sensor's speed, with a gap at 20.
    add('WeatherAssessmentUnit', { meta: 'StaticClass', name: 'WeatherAssessmentUnit' });
    prop('WeatherAssessmentUnit', 'Class.ownedAttributes', 'p_WAU_ownedSensors', 'ownedSensors', 'Sensor', { [UPPER]: -1 });
    add('Alert', { meta: 'Viewpoint', name: 'Alert', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    push('WeatherAssessmentUnit', 'StaticClass.viewpoints', 'Alert');
    dyn('Alert', 'Safe', `${WIND} < 10`);
    dyn('Alert', 'Moderate', `${WIND} >= 10 and ${WIND} < 20`);
    dyn('Alert', 'Adverse', `${WIND} > 20`);

    // The sensors, under the abstract Sensor; Sensor owns the viewpoint Health, inherited by every sensor (R-DCN-17).
    add('Sensor', { meta: 'StaticClass', name: 'Sensor', attrs: { 'Classifier.isAbstract': true } });
    op('Sensor', 'Class.ownedOperations', 'op_Sensor_selfTest', 'selfTest', ['self.status := SensorStatus.Calibrating']);
    add('Health', { meta: 'Viewpoint', name: 'Health', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    push('Sensor', 'StaticClass.viewpoints', 'Health');
    dyn('Health', 'Faulty', "self.status == 'Fault'");
    dyn('Health', 'Nominal', "self.status != 'Fault'");
    const SENSORS: Array<[string, string]> = [['TempSensor', 'value'], ['WindSensor', 'speed']];
    for (const [s, reading] of SENSORS) {
        add(s, { meta: 'StaticClass', name: s, attrs: { 'Classifier.isAbstract': false } });
        prop(s, 'Class.ownedAttributes', `p_${s}_${reading}`, reading, 'Integer');
        prop(s, 'Class.ownedAttributes', `p_${s}_unit`, 'unit', 'String');
        prop(s, 'Class.ownedAttributes', `p_${s}_status`, 'status', 'SensorStatus');
        add(`gen_${s}`, { meta: 'Generalization', refs: { 'Generalization.general': ['Sensor'] } });
        push(s, 'Classifier.generalizations', `gen_${s}`);
    }
    op('WindSensor', 'Class.ownedOperations', 'op_WindSensor_gust', 'gust', ['self.speed := self.speed + 8']);

    // The object level: dji, every slot but vmax; wau1 and its two sensors.
    const slot = (inst: string, id: string, feature: string, ...values: Obj[]) => {
        const ids = values.map((v, i) => { add(`${id}_v${i}`, v); return `${id}_v${i}`; });
        add(id, { meta: 'Slot', refs: { 'Slot.definingFeature': [feature], 'Slot.values': ids } });
        push(inst, 'InstanceSpecification.slots', id);
    };
    const int = (n: number): Obj => ({ meta: 'LiteralInteger', attrs: { 'LiteralInteger.value': n } });
    const ref = (target: string): Obj => ({ meta: 'InstanceValue', refs: { 'InstanceValue.instance': [target] } });
    add('dji', { meta: 'InstanceSpecification', name: 'dji', refs: { 'InstanceSpecification.classifier': ['Drone'] } });
    slot('dji', 's_dji_distance', 'p_Drone_distance', int(0));
    slot('dji', 's_dji_speed', 'p_Drone_speed', int(0));
    slot('dji', 's_dji_power', 'p_Drone_power', int(0));
    slot('dji', 's_dji_battery', 'p_Drone_battery', int(80));
    slot('dji', 's_dji_plugged', 'p_Charging_plugged', { meta: 'LiteralBoolean', attrs: { 'LiteralBoolean.value': true } });
    slot('dji', 's_dji_altitude', 'p_Flying_altitude', int(7));
    slot('dji', 's_dji_wau', 'p_Drone_wau', ref('wau1'));
    add('wau1', { meta: 'InstanceSpecification', name: 'wau1', refs: { 'InstanceSpecification.classifier': ['WeatherAssessmentUnit'] } });
    slot('wau1', 's_wau1_sensors', 'p_WAU_ownedSensors', ref('temp1'), ref('wind1'));
    add('temp1', { meta: 'InstanceSpecification', name: 'temp1', refs: { 'InstanceSpecification.classifier': ['TempSensor'] } });
    slot('temp1', 's_temp1_value', 'p_TempSensor_value', int(20));
    slot('temp1', 's_temp1_unit', 'p_TempSensor_unit', { meta: 'LiteralString', attrs: { 'LiteralString.value': 'C' } });
    slot('temp1', 's_temp1_status', 'p_TempSensor_status', ref('lit_Fault'));
    add('wind1', { meta: 'InstanceSpecification', name: 'wind1', refs: { 'InstanceSpecification.classifier': ['WindSensor'] } });
    slot('wind1', 's_wind1_speed', 'p_WindSensor_speed', int(4));
    slot('wind1', 's_wind1_unit', 'p_WindSensor_unit', { meta: 'LiteralString', attrs: { 'LiteralString.value': 'm/s' } });
    slot('wind1', 's_wind1_status', 'p_WindSensor_status', ref('lit_OK'));
    return m;
}

/** A second viewpoint of Drone, `Link`, whose one class `Online` always holds and whose monitor `ping` copies the battery. */
function withLink(body: string = 'self.power := self.battery') {
    return (m: Model) => {
        m.Link = { meta: 'Viewpoint', name: 'Link', refs: { 'Viewpoint.classes': ['Online'] } };
        m.Drone.refs!['StaticClass.viewpoints'].push('Link');
        m.Online = { meta: 'DynamicClass', name: 'Online', attrs: { 'DynamicClass.invariant': 'true' }, refs: { 'DynamicClass.monitors': ['mon_Online_ping'] } };
        m.mon_Online_ping = { meta: 'Monitor', name: 'ping', attrs: { 'Monitor.body': [body] } };
    };
}

function viewOf(m: Model): DcnReadView {
    return {
        objects: () => Object.keys(m),
        metaclassOf: id => m[id]?.meta,
        referenceTargets: (id, r) => [...(m[id]?.refs?.[r] ?? [])],
        attributeValue: (id, attr) => m[id]?.attrs?.[attr],
        ownerOf: f => (f.includes('.') ? f.split('.')[0] : undefined),
        conformsTo,
        nameOf: id => m[id]?.name,
    };
}

function snapshotOf(m: Model): SimSnapshot {
    const instances = Object.entries(m).map(([id, o]) => ({ __type: 'Object', id, name: o.name ?? id, metaclass: o.meta }));
    const globals: Record<string, JjelValue> = { instances };
    for (const h of instances) if (m[h.id].name) globals[h.name] = h;
    return freezeSnapshot(globals, { id: 'drone', name: 'Drones' });
}

interface Fixture { input: DcnCompileInput; compiled: DcnCompiled; model: DcnModel; snapshot: SimSnapshot }

function fixture(edit?: (m: Model) => void): Fixture {
    const m = droneModel();
    edit?.(m);
    const input: DcnCompileInput = { modelId: 'drone', stc: STC, binding: BINDING, view: viewOf(m), features: FEATURES };
    const compiled = compileDcn(input);
    return { input, compiled, model: readDcnModel(input, compiled, { upper: UPPER }), snapshot: snapshotOf(m) };
}

const nucleus = (f: Fixture): DcnNucleus => dcnNucleus(readDcnStep(f.input, f.model), f.snapshot, 'interleave');

function sigma(f: Fixture, over: Record<string, Record<string, SimValue>> = {}): SimState {
    const attrs = new Map([...f.compiled.net.initial.attrs].map(([i, a]) => [i, new Map(a)]));
    for (const [i, values] of Object.entries(over)) for (const [k, v] of Object.entries(values)) attrs.get(i)!.set(k, v);
    return { ...f.compiled.net.initial, attrs };
}

const idOf = (c: DcnCompiled, instance: string, element: string) =>
    [...c.entries.values()].find(e => e.instance === instance && e.element === element)!.id;

const read = (s: SimState, instance: string, attr: string) => s.attrs.get(instance)?.get(attr);

function press(n: DcnNucleus, state: SimState, event: string | null): StepOutcome {
    const cs = n.candidates({ state, event }, n.guards);
    return n.step({ state, event }, cs.candidates[0]?.transition ?? null, n.guards, n.actions);
}

function fired(out: StepOutcome): SimState {
    expect(out.kind === 'halted' ? out.reason : out.kind).toBe('fired');
    return (out as Extract<StepOutcome, { kind: 'fired' }>).next.state;
}

const reasonOf = (out: StepOutcome) => (out.kind === 'halted' ? out.reason : null);

const inv = (dc: string, text: string) => (m: Model) => { m[dc].attrs!['DynamicClass.invariant'] = text; };
const pre = (op: string, text: string) => (m: Model) => { m[op].attrs!['Operation.pre'] = text; };
const body = (element: string, ...actions: string[]) => (m: Model) => {
    m[element].attrs![m[element].meta === 'Monitor' ? 'Monitor.body' : 'Operation.body'] = actions;
};

const modeOf = (n: DcnNucleus, s: SimState) => n.classify(s).classes.get('dji')!.get('Mode');
const EMPTY = { dji: { battery: 0 } };

// ── C2: the invariant ────────────────────────────────────────────────────────

describe('C2: a bare name in an invariant reads the slot (R-DCN-54)', () => {
    it('Empty with the invariant battery == 0 holds at battery 0, as self.battery == 0 does (mutant: invariants not qualified, the Property element read)', () => {
        const bare = fixture(inv('Empty', 'battery == 0'));
        const canonical = fixture();
        expect(modeOf(nucleus(bare), sigma(bare, EMPTY))).toEqual(['Charging', 'Empty']);
        expect(modeOf(nucleus(bare), sigma(bare, EMPTY))).toEqual(modeOf(nucleus(canonical), sigma(canonical, EMPTY)));
        expect(modeOf(nucleus(bare), sigma(bare))).toEqual(['Charging']);
        const empty = bare.model.instances.get('dji')!.viewpoints.get('Mode')!.get('Empty')!;
        expect(empty.problem).toBeNull();
        expect(printJjel(empty.invariant!)).toBe('self.battery == 0');
    });

    it('a bare name that resolves to nothing is the class problem, naming it and the static class (mutant: unresolved names dropped, the invariant kept)', () => {
        const f = fixture(inv('Empty', 'batery == 0'));
        const empty = f.model.instances.get('dji')!.viewpoints.get('Mode')!.get('Empty')!;
        expect(empty.invariant).toBeNull();
        expect(empty.problem).toBe('its invariant reads the bare name batery, which is no feature of Drone, no argument and no element of the model');
    });

    it('an enumeration and its literal by name stay elements (mutant: every non-feature head reported)', () => {
        const f = fixture(inv('Empty', 'self.battery == 0 and SensorStatus.Fault != null'));
        expect(f.model.instances.get('dji')!.viewpoints.get('Mode')!.get('Empty')!.problem).toBeNull();
    });
});

// ── C1: the precondition ─────────────────────────────────────────────────────

describe('C1: a bare name in a precondition reads the slot (R-DCN-54)', () => {
    it('land with the precondition battery == 0 fires at battery 0 and is a discard at 80, as self.battery == 0 (mutant: preconditions not qualified)', () => {
        for (const text of ['battery == 0', 'self.battery == 0']) {
            const f = fixture(pre('op_Drone_land', text));
            const n = nucleus(f);
            const land = idOf(f.compiled, 'dji', 'op_Drone_land');
            expect(read(fired(press(n, sigma(f, EMPTY), land)), 'dji', 'speed')).toBe(0);
            expect(press(n, n.initial, land).kind).toBe('discard');
        }
    });

    it('a bare name that resolves to nothing is a guard defect naming it, so the press is a discard (mutant: the unresolved guard evaluated)', () => {
        const f = fixture(pre('op_Drone_land', 'batery == 0'));
        const n = nucleus(f);
        const land = idOf(f.compiled, 'dji', 'op_Drone_land');
        const out = press(n, sigma(f, EMPTY), land);
        expect(out.kind).toBe('discard');
        expect(out.label.evaluated.find(e => e.transition === land)?.outcome).toEqual({
            kind: 'defect', reason: 'absent-identifier',
            detail: 'the precondition reads the bare name batery, which is no feature of Drone, no argument and no element of the model',
        });
    });

    it('the scope of a transition binds the arguments of its operation and of the one it redefines (mutant: bound left empty)', () => {
        const f = fixture(m => {
            m.par_rate = { meta: 'Parameter', name: 'rate', refs: { 'TypedElement.type': ['Integer'] }, attrs: { 'Property.rangeMin': 0, 'Property.rangeMax': 10 } };
            m.op_Drone_land.refs = { 'Operation.ownedParameters': ['par_rate'] };
        });
        const step = readDcnStep(f.input, f.model);
        expect(step.bareNames!.get(idOf(f.compiled, 'dji', 'op_Drone_land'))!.scope.bound.has('rate')).toBe(true);
        expect(step.bareNames!.get(idOf(f.compiled, 'dji', 'op_Flying_land'))!.scope.bound.has('rate')).toBe(true);
        expect(step.bareNames!.get(idOf(f.compiled, 'dji', 'op_Flying_land'))!.owner).toBe('Drone');
    });
});

// ── C5: the bare action target ───────────────────────────────────────────────

describe('C5: a bare action target is a slot of self in DCN mode (R-DCN-54)', () => {
    it('battery := battery - 1 parses with dcn and bareTarget only (mutants: bareTarget ignored, bareTarget without dcn)', () => {
        expect(parseAction('battery := battery - 1', { dcn: true }).errors).not.toEqual([]);
        expect(parseAction('battery := battery - 1', { bareTarget: true }).errors).not.toEqual([]);
        const parsed = parseAction('battery := battery - 1', { dcn: true, bareTarget: true });
        expect(parsed.errors).toEqual([]);
        expect(printAction(parsed.action!)).toBe('self.battery := battery - 1');
    });

    it.each(['self', 'event', 'model', 'node'])('the reserved name %s is no bare target (mutant: the reserved check dropped)', name => {
        const parsed = parseAction(`${name} := 1`, { dcn: true, bareTarget: true });
        expect(parsed.errors.map(e => e.message).join()).toContain(`'${name}' is a reserved name`);
    });

    it('the Flying monitor with the bare body drains as the self. body does (mutant: bodies compiled without bareTarget or not qualified)', () => {
        const bare = fixture(body('mon_Flying_drain', 'battery := battery - 1', 'distance := distance + speed'));
        const flying = { dji: { battery: 50, speed: 2 } };
        const s = fired(press(nucleus(bare), sigma(bare, flying), DCN_TICK_EVENT));
        expect([read(s, 'dji', 'battery'), read(s, 'dji', 'distance')]).toEqual([49, 2]);
        const canonical = fixture();
        const c = fired(press(nucleus(canonical), sigma(canonical, flying), DCN_TICK_EVENT));
        expect([read(c, 'dji', 'battery'), read(c, 'dji', 'distance')]).toEqual([49, 2]);
    });

    it('an action reading a bare name that resolves to nothing halts the step naming it (mutant: the defect dropped)', () => {
        const f = fixture(body('mon_Flying_drain', 'self.battery := batery - 1'));
        const out = press(nucleus(f), sigma(f, { dji: { battery: 50, speed: 2 } }), DCN_TICK_EVENT);
        expect(out.kind).toBe('halted');
        expect(JSON.stringify(reasonOf(out))).toContain('the bare name batery');
    });
});

// ── C6: the transform layer ──────────────────────────────────────────────────

describe('C6: wp on a qualified body is the wp of the self. form (R-DCN-54)', () => {
    it('wp(battery := battery - 1, battery == 0) is self.battery - 1 == 0 (mutant: the condition left bare, wp returning it unchanged)', () => {
        const f = fixture();
        const scope = dcnBareNameScopes(f.input.view, BINDING, STC).scope('Drone');
        const action = qualifyBareNames(parseAction('battery := battery - 1', { dcn: true, bareTarget: true }).action!, scope);
        const cond = qualifyBareNames(parseExpressionStrict('battery == 0').expression!, scope);
        expect([...action.unresolved, ...cond.unresolved]).toEqual([]);
        const canonical = weakestPrecondition([parseAction('self.battery := self.battery - 1', { dcn: true }).action!], parseExpressionStrict('self.battery == 0').expression!);
        expect(printJjel(weakestPrecondition([action.ast], cond.ast))).toBe(printJjel(canonical));
        expect(printJjel(canonical)).toBe('self.battery - 1 == 0');
    });
});
