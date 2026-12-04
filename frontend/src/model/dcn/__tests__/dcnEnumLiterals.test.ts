/**
 * The DCN binding resolves enumeration literals (R-DCN-66, P-2026-12-01-0925, slice f0).
 *
 * `E.L`, with `E` a UML-level Enumeration of the model and `L` one of its literals, is the literal's name as a
 * string in every DCN expression, the value the slots store and the one the generated ESM writes (R-DCN-60).
 * Report: docs/discovery/discovery_2026-12-01_dcn_enum_literals.md; the defect: finding 6b of
 * docs/discovery/discovery_2026-12-01_dcn_trace_oracle.md.
 *
 * Two models, both synthetic views in the shape of dcnToEsm.test.ts (copied: a test file is not imported by
 * another). The snapshot binds every M1 object by name to an `Object` handle that carries no literal, as the app's
 * `buildEvalContext` does, so before the fix `SensorStatus.Fault` is absent there.
 * - a lamp: one static class with an enumeration-typed `status`, a complete viewpoint whose invariants compare it
 *   with a literal, operations assigning literals and a precondition comparing one;
 * - the ranged drone of dcnToEsm.test.ts, where the oracle found every sensor operation halting.
 * Each test names the mutant of dcnHandles.ts that kills it (the bench is in the commit).
 */

import { describe, it, expect } from 'vitest';
import type { JjelValue } from '../../../jjel/evaluator';
import { ALERT_JJEL, BODIES, INVARIANTS } from '../../../jjel/transform/__tests__/droneTexts';
import { encodeRoleValues } from '../../simulation/roleCatalog';
import { dcnStcFromRoles } from '../../simulation/dcn/dcnRoles';
import type { DcnStc } from '../../simulation/dcn/dcnRoles';
import { compileDcn } from '../../simulation/dcn/dcnCompile';
import type { DcnCompileInput, DcnCompiled, DcnReadView } from '../../simulation/dcn/dcnCompile';
import { bindDcn, readDcnModel } from '../../simulation/dcn/dcnHandles';
import type { DcnModel } from '../../simulation/dcn/dcnHandles';
import { dcnNucleus, readDcnStep } from '../../simulation/dcn/dcnStep';
import type { DcnNucleus } from '../../simulation/dcn/dcnStep';
import { freezeSnapshot } from '../../simulation/guardContext';
import type { SimSnapshot } from '../../simulation/guardContext';
import type { SimState, StepOutcome } from '../../simulation/netTypes';
import type { OntoBinding } from '../../ontological/bindingCodec';

// ── the metamodel ────────────────────────────────────────────────────────────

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

// ── the M1 objects ───────────────────────────────────────────────────────────

interface Obj { meta: string; name?: string; refs?: Record<string, string[]>; attrs?: Record<string, unknown> }
type Model = Record<string, Obj>;
type Range = [number, number];

function builder(m: Model) {
    const add = (id: string, o: Obj) => { m[id] = o; };
    const push = (id: string, ref: string, ...targets: string[]) => {
        const refs = (m[id].refs ??= {});
        (refs[ref] ??= []).push(...targets);
    };
    const enumeration = (id: string, literals: string[]) => {
        add(id, { meta: 'Enumeration', name: id });
        for (const l of literals) {
            add(`lit_${l}`, { meta: 'EnumerationLiteral', name: l, refs: { 'InstanceSpecification.classifier': [id] } });
            push(id, 'Enumeration.ownedLiterals', `lit_${l}`);
        }
    };
    const prop = (owner: string, ref: string, id: string, name: string, type: string, range?: Range, def?: string, extra: Record<string, unknown> = {}) => {
        const attrs: Record<string, unknown> = { ...extra };
        if (range) { attrs['Property.rangeMin'] = range[0]; attrs['Property.rangeMax'] = range[1]; }
        if (def !== undefined) attrs['Property.defaultValue'] = def;
        add(id, { meta: 'Property', name, refs: { 'TypedElement.type': [type] }, attrs });
        push(owner, ref, id);
    };
    const op = (owner: string, ref: string, id: string, name: string, body: string[], pre?: string) => {
        add(id, { meta: 'Operation', name, attrs: { 'Operation.body': body, ...(pre !== undefined ? { 'Operation.pre': pre } : {}) } });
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
    const slot = (inst: string, id: string, feature: string, ...values: Obj[]) => {
        const ids = values.map((v, i) => { add(`${id}_v${i}`, v); return `${id}_v${i}`; });
        add(id, { meta: 'Slot', refs: { 'Slot.definingFeature': [feature], 'Slot.values': ids } });
        push(inst, 'InstanceSpecification.slots', id);
    };
    const int = (n: number): Obj => ({ meta: 'LiteralInteger', attrs: { 'LiteralInteger.value': n } });
    const ref = (target: string): Obj => ({ meta: 'InstanceValue', refs: { 'InstanceValue.instance': [target] } });
    const instance = (id: string, cls: string) => add(id, { meta: 'InstanceSpecification', name: id, refs: { 'InstanceSpecification.classifier': [cls] } });
    return { add, push, enumeration, prop, op, dyn, monitor, slot, int, ref, instance };
}

/** The lamp: `status : Status` in {On, Off}, the viewpoint Health {Working, Broken}, `fail` and `fix`. */
function lampModel(): Model {
    const m: Model = {};
    const b = builder(m);
    b.enumeration('Status', ['On', 'Off']);
    b.add('Lamp', { meta: 'StaticClass', name: 'Lamp', attrs: { 'Classifier.isAbstract': false } });
    b.prop('Lamp', 'Class.ownedAttributes', 'p_Lamp_status', 'status', 'Status', undefined, 'On');
    b.add('Health', { meta: 'Viewpoint', name: 'Health', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    b.push('Lamp', 'StaticClass.viewpoints', 'Health');
    b.dyn('Health', 'Working', 'self.status == Status.On');
    b.dyn('Health', 'Broken', 'self.status == Status.Off');
    b.op('Lamp', 'Class.ownedOperations', 'op_fail', 'fail', ['self.status := Status.Off'], 'self.status == Status.On');
    b.op('Lamp', 'Class.ownedOperations', 'op_fix', 'fix', ['self.status := Status.On']);
    b.instance('lamp1', 'Lamp');
    b.slot('lamp1', 's_lamp1_status', 'p_Lamp_status', b.ref('lit_On'));
    return m;
}

/** R-DCN-62 and R-DCN-58: the ranges the ranged copy adds (dcnToEsm.test.ts). */
const COPY_RANGES: Record<string, Range> = {
    p_Drone_distance: [0, 100], p_Drone_speed: [0, 15], p_Drone_power: [-1, 15],
    p_WindSensor_speed: [0, 30], p_TempSensor_value: [-20, 50], p_RainSensor_intensity: [0, 10],
};

const SENSORS: Array<[string, string, string, Range | undefined, string, number]> = [
    ['temp', 'TempSensor', 'value', undefined, '°C', 20], ['wind', 'WindSensor', 'speed', undefined, 'm/s', 3],
    ['rain', 'RainSensor', 'intensity', undefined, 'mm/h', 0], ['humidity', 'HumiditySensor', 'relative', [0, 100], '%', 45],
];

/** The ranged drone of dcnToEsm.test.ts (fixture classes 264-284, objects 1227-1303), `bodies` its sensor bodies. */
function rangedDrone(bodies: { injectFailure: string[]; reset: string[] } = BODIES): Model {
    const m: Model = {};
    const b = builder(m);
    const prop = (owner: string, ref: string, id: string, name: string, type: string, range?: Range, def?: string, extra?: Record<string, unknown>) =>
        b.prop(owner, ref, id, name, type, range ?? COPY_RANGES[id], def, extra);
    for (const p of ['Integer', 'Boolean', 'String']) b.add(p, { meta: 'PrimitiveType', name: p });
    b.enumeration('SensorStatus', ['OK', 'Fault', 'Calibrating']);

    b.add('Drone', { meta: 'StaticClass', name: 'Drone', attrs: { 'Classifier.isAbstract': false } });
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_distance', 'distance', 'Integer');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_speed', 'speed', 'Integer');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_power', 'power', 'Integer', undefined, '0');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_battery', 'battery', 'Integer', [0, 100]);
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_vmax', 'vmax', 'Integer');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_WAU', 'WAU', 'WeatherAssessmentUnit', undefined, undefined, { [UPPER]: 1 });
    b.add('Mode', { meta: 'Viewpoint', name: 'Mode', attrs: { 'Viewpoint.isOverlapping': true, 'Viewpoint.isComplete': true } });
    b.push('Drone', 'StaticClass.viewpoints', 'Mode');
    b.dyn('Mode', 'Charging', INVARIANTS.Charging);
    prop('Charging', 'DynamicClass.attributes', 'p_Charging_chargeRate', 'chargeRate', 'Integer', [0, 10], '1');
    b.monitor('Charging', 'mon_charge', 'charge', BODIES.charge);
    b.dyn('Mode', 'Ready', INVARIANTS.Ready);
    b.op('Ready', 'DynamicClass.operations', 'op_takeOff', 'takeOff', BODIES.takeOff);
    b.dyn('Mode', 'Flying', INVARIANTS.Flying);
    b.op('Flying', 'DynamicClass.operations', 'op_rampUp', 'rampUp', BODIES.rampUp);
    b.op('Flying', 'DynamicClass.operations', 'op_rampDown', 'rampDown', BODIES.rampDown);
    b.monitor('Flying', 'mon_drain', 'drain', BODIES.drain);
    b.dyn('Mode', 'Empty', INVARIANTS.Empty);

    b.add('WeatherAssessmentUnit', { meta: 'StaticClass', name: 'WeatherAssessmentUnit' });
    prop('WeatherAssessmentUnit', 'Class.ownedAttributes', 'p_WAU_ownedSensors', 'ownedSensors', 'Sensor', undefined, undefined, { [UPPER]: -1 });
    b.add('Alert', { meta: 'Viewpoint', name: 'Alert', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    b.push('WeatherAssessmentUnit', 'StaticClass.viewpoints', 'Alert');
    b.dyn('Alert', 'Safe', ALERT_JJEL.Safe);
    b.dyn('Alert', 'Moderate', ALERT_JJEL.Moderate);
    b.dyn('Alert', 'Adverse', ALERT_JJEL.Adverse);

    b.add('Sensor', { meta: 'StaticClass', name: 'Sensor', attrs: { 'Classifier.isAbstract': true } });
    for (const [, s, reading, range, unit] of SENSORS) {
        b.add(s, { meta: 'StaticClass', name: s, attrs: { 'Classifier.isAbstract': false } });
        prop(s, 'Class.ownedAttributes', `p_${s}_${reading}`, reading, 'Integer', range);
        prop(s, 'Class.ownedAttributes', `p_${s}_unit`, 'unit', 'String', undefined, unit);
        prop(s, 'Class.ownedAttributes', `p_${s}_status`, 'status', 'SensorStatus', undefined, 'OK');
        if (s === 'RainSensor') prop(s, 'Class.ownedAttributes', 'p_RainSensor_presence', 'presence', 'Boolean', undefined, 'false');
        b.op(s, 'Class.ownedOperations', `op_${s}_injectFailure`, 'injectFailure', bodies.injectFailure);
        b.op(s, 'Class.ownedOperations', `op_${s}_reset`, 'reset', bodies.reset);
        b.add(`gen_${s}`, { meta: 'Generalization', refs: { 'Generalization.general': ['Sensor'] } });
        b.push(s, 'Classifier.generalizations', `gen_${s}`);
    }

    b.instance('dji', 'Drone');
    b.slot('dji', 's_dji_distance', 'p_Drone_distance', b.int(0));
    b.slot('dji', 's_dji_speed', 'p_Drone_speed', b.int(0));
    b.slot('dji', 's_dji_battery', 'p_Drone_battery', b.int(80));
    b.slot('dji', 's_dji_vmax', 'p_Drone_vmax', b.int(15));
    b.slot('dji', 's_dji_power', 'p_Drone_power', b.int(0));
    b.slot('dji', 's_dji_chargeRate', 'p_Charging_chargeRate', b.int(1));
    b.slot('dji', 's_dji_WAU', 'p_Drone_WAU', b.ref('wau1'));
    b.instance('wau1', 'WeatherAssessmentUnit');
    b.slot('wau1', 's_wau1_sensors', 'p_WAU_ownedSensors', b.ref('temp'), b.ref('wind'), b.ref('rain'), b.ref('humidity'));
    for (const [o, cls, reading, , , v] of SENSORS) {
        b.instance(o, cls);
        b.slot(o, `s_${o}_${reading}`, `p_${cls}_${reading}`, b.int(v));
        b.slot(o, `s_${o}_status`, `p_${cls}_status`, b.ref('lit_OK'));
    }
    return m;
}

// ── the run ──────────────────────────────────────────────────────────────────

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

/** A `buildEvalContext`-shaped record: an `Object` handle per M1 object, no literal on it, the names at the top. */
function snapshotOf(m: Model): SimSnapshot {
    const instances = Object.entries(m).map(([id, o]) => ({ __type: 'Object', id, name: o.name ?? id, metaclass: o.meta }));
    const globals: Record<string, JjelValue> = { instances };
    for (const h of instances) if (m[h.id].name) globals[h.name] = h;
    return freezeSnapshot(globals, { id: 'm1', name: 'M1' });
}

interface Fixture { input: DcnCompileInput; compiled: DcnCompiled; model: DcnModel; snapshot: SimSnapshot; nucleus: DcnNucleus }

function fixture(m: Model): Fixture {
    const input: DcnCompileInput = { modelId: 'm1', stc: STC, binding: BINDING, view: viewOf(m), features: FEATURES };
    const compiled = compileDcn(input);
    const model = readDcnModel(input, compiled, { upper: UPPER });
    const snapshot = snapshotOf(m);
    return { input, compiled, model, snapshot, nucleus: dcnNucleus(readDcnStep(input, model), snapshot, 'interleave') };
}

const idOf = (c: DcnCompiled, instance: string, element: string) =>
    [...c.entries.values()].find(e => e.instance === instance && e.element === element)!.id;

const read = (s: SimState, instance: string, attr: string) => s.attrs.get(instance)?.get(attr);

function press(n: DcnNucleus, state: SimState, event: string): StepOutcome {
    const cs = n.candidates({ state, event }, n.guards);
    return n.step({ state, event }, cs.candidates[0]?.transition ?? null, n.guards, n.actions);
}

function fired(out: StepOutcome): SimState {
    expect(out.kind === 'halted' ? out.reason : out.kind).toBe('fired');
    return (out as Extract<StepOutcome, { kind: 'fired' }>).next.state;
}

/** σ0 of `f` with `over` written on `instance`. */
function sigma(f: Fixture, instance: string, over: Record<string, string>): SimState {
    const attrs = new Map([...f.compiled.net.initial.attrs].map(([i, a]) => [i, new Map(a)]));
    for (const [k, v] of Object.entries(over)) attrs.get(instance)!.set(k, v);
    return { ...f.compiled.net.initial, attrs };
}

const isIn = (f: Fixture, state: SimState, instance: string, vp: string, dc: string): boolean => {
    const b = bindDcn(f.model, state, f.snapshot);
    return b.classification.isIn(b.handles.get(instance), vp, dc);
};

// ── the lamp ─────────────────────────────────────────────────────────────────

describe('E.L in the DCN binding: the lamp (R-DCN-66)', () => {
    it('the enumeration is bound by name to its literals as strings, frozen (mutants: not bound; the literal id as value; not frozen)', () => {
        const f = fixture(lampModel());
        const b = bindDcn(f.model, f.compiled.net.initial, f.snapshot);
        expect(b.named.Status).toEqual({ On: 'On', Off: 'Off' });
        expect(Object.isFrozen(b.named.Status)).toBe(true);
    });

    it('an assignment writes the literal name: fail then fix, Off then On (mutant: not bound)', () => {
        const f = fixture(lampModel());
        const n = f.nucleus;
        expect(read(n.initial, 'lamp1', 'status')).toBe('On');
        const off = fired(press(n, n.initial, idOf(f.compiled, 'lamp1', 'op_fail')));
        expect(read(off, 'lamp1', 'status')).toBe('Off');
        const on = fired(press(n, off, idOf(f.compiled, 'lamp1', 'op_fix')));
        expect(read(on, 'lamp1', 'status')).toBe('On');
    });

    it('a precondition compares with a literal: fail is a discard once Off, not a defect (mutant: not bound)', () => {
        const f = fixture(lampModel());
        const fail = idOf(f.compiled, 'lamp1', 'op_fail');
        const out = press(f.nucleus, sigma(f, 'lamp1', { status: 'Off' }), fail);
        expect(out.kind).toBe('discard');
        expect(out.label.evaluated.find(e => e.transition === fail)?.outcome).toEqual({ kind: 'false' });
    });

    it('an invariant compares with a literal: Working at On, Broken at Off (mutant: not bound)', () => {
        const f = fixture(lampModel());
        const at = (status: string) => sigma(f, 'lamp1', { status });
        expect([isIn(f, at('On'), 'lamp1', 'Health', 'Working'), isIn(f, at('On'), 'lamp1', 'Health', 'Broken')]).toEqual([true, false]);
        expect([isIn(f, at('Off'), 'lamp1', 'Health', 'Working'), isIn(f, at('Off'), 'lamp1', 'Health', 'Broken')]).toEqual([false, true]);
    });

    it('E.L agrees with the string literal of R-DCN-60, in a body, a precondition and an invariant (mutant: the literal id as value)', () => {
        const strings = lampModel();
        strings.op_fail.attrs = { 'Operation.body': ["self.status := 'Off'"], 'Operation.pre': "self.status == 'On'" };
        strings.op_fix.attrs = { 'Operation.body': ["self.status := 'On'"] };
        strings.Working.attrs = { 'DynamicClass.invariant': "self.status == 'On'" };
        strings.Broken.attrs = { 'DynamicClass.invariant': "self.status == 'Off'" };
        const e = fixture(lampModel());
        const s = fixture(strings);
        const walk = (f: Fixture) => {
            const off = fired(press(f.nucleus, f.nucleus.initial, idOf(f.compiled, 'lamp1', 'op_fail')));
            const again = press(f.nucleus, off, idOf(f.compiled, 'lamp1', 'op_fail')).kind;
            const on = fired(press(f.nucleus, off, idOf(f.compiled, 'lamp1', 'op_fix')));
            return [read(off, 'lamp1', 'status'), isIn(f, off, 'lamp1', 'Health', 'Broken'), again, read(on, 'lamp1', 'status'), isIn(f, on, 'lamp1', 'Health', 'Working')];
        };
        expect(walk(e)).toEqual(['Off', true, 'discard', 'On', true]);
        expect(walk(e)).toEqual(walk(s));
    });

    it('an unknown literal stays a defect naming it, in a body (with the enumeration), a precondition and an invariant (mutant: any name resolves to itself)', () => {
        const m = lampModel();
        m.op_fix.attrs = { 'Operation.body': ['self.status := Status.Flickering'] };
        m.op_fail.attrs = { 'Operation.body': ['self.status := Status.Off'], 'Operation.pre': 'self.status == Status.Flickering' };
        m.Broken.attrs = { 'DynamicClass.invariant': 'self.status == Status.Flickering' };
        const f = fixture(m);
        const n = f.nucleus;

        const body = press(n, n.initial, idOf(f.compiled, 'lamp1', 'op_fix'));
        expect(body.kind).toBe('halted');
        expect(JSON.stringify((body as Extract<StepOutcome, { kind: 'halted' }>).reason))
            .toContain("'self.status := Status.Flickering': 'Flickering' does not exist");

        const fail = idOf(f.compiled, 'lamp1', 'op_fail');
        const pre = press(n, n.initial, fail);
        expect(pre.kind).toBe('discard');
        expect(pre.label.evaluated.find(e => e.transition === fail)?.outcome)
            .toEqual({ kind: 'defect', reason: 'absent-identifier', detail: "'Status.Flickering' does not exist: no literal 'Flickering' in the enumeration 'Status'" });

        expect(() => isIn(f, n.initial, 'lamp1', 'Health', 'Broken'))
            .toThrow("lamp1 in Health::Broken: the invariant reads 'Flickering', which does not exist");
    });

    it('a name two objects share binds no enumeration (mutant: the uniqueness check dropped)', () => {
        const m = lampModel();
        m.other = { meta: 'PrimitiveType', name: 'Status' };
        const f = fixture(m);
        expect(bindDcn(f.model, f.compiled.net.initial, f.snapshot).named.Status).toBeUndefined();
    });

    it('without the literals feature no enumeration is bound (mutant: literals read through another feature)', () => {
        const m = lampModel();
        const input: DcnCompileInput = { modelId: 'm1', stc: STC, binding: BINDING, view: viewOf(m), features: { ...FEATURES, literals: undefined } };
        const compiled = compileDcn(input);
        const model = readDcnModel(input, compiled, { upper: UPPER });
        expect(bindDcn(model, compiled.net.initial, snapshotOf(m)).named.Status).toBeUndefined();
    });
});

// ── the ranged drone (finding 6b of the trace oracle) ────────────────────────

describe('E.L in the DCN binding: the ranged drone, every sensor operation after Reset (oracle 6b)', () => {
    it.each(SENSORS.map(([o, cls]) => [o, cls]))('%s: injectFailure fires, Fault; reset fires, OK (mutant: not bound)', (o, cls) => {
        const f = fixture(rangedDrone());
        const n = f.nucleus;
        expect(read(n.initial, o, 'status')).toBe('OK');
        const failed = fired(press(n, n.initial, idOf(f.compiled, o, `op_${cls}_injectFailure`)));
        expect(read(failed, o, 'status')).toBe('Fault');
        const back = fired(press(n, failed, idOf(f.compiled, o, `op_${cls}_reset`)));
        expect(read(back, o, 'status')).toBe('OK');
        expect(read(fired(press(n, n.initial, idOf(f.compiled, o, `op_${cls}_reset`))), o, 'status')).toBe('OK');
    });

    it('the enumeration form and the string form of R-DCN-60 give the same states (mutant: the literal id as value)', () => {
        const e = fixture(rangedDrone());
        const s = fixture(rangedDrone({ injectFailure: ["self.status := 'Fault'"], reset: ["self.status := 'OK'"] }));
        const walk = (f: Fixture) => {
            let st = f.nucleus.initial;
            const seen: unknown[] = [];
            for (const [o, cls] of SENSORS) {
                st = fired(press(f.nucleus, st, idOf(f.compiled, o, `op_${cls}_injectFailure`)));
                seen.push(SENSORS.map(([x]) => read(st, x, 'status')));
            }
            for (const [o, cls] of SENSORS) {
                st = fired(press(f.nucleus, st, idOf(f.compiled, o, `op_${cls}_reset`)));
                seen.push(SENSORS.map(([x]) => read(st, x, 'status')));
            }
            return seen;
        };
        const states = walk(e);
        expect(states[3]).toEqual(['Fault', 'Fault', 'Fault', 'Fault']);
        expect(states[7]).toEqual(['OK', 'OK', 'OK', 'OK']);
        expect(states).toEqual(walk(s));
    });
});
