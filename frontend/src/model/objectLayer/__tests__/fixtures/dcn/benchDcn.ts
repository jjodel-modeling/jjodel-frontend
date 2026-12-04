/**
 * The bench model of `simulation/dcn/__tests__/dcnStep.test.ts` (the drone with `land` and its redefinition in
 * Flying), as a DCN run for front end C (slice 3b, P-2026-12-04-1737).
 *
 * Copied, since a test file is not imported by another: the metamodel, the binding, the model and its snapshot,
 * verbatim, with what the translation needs and the nucleus does not change (R-DCN-6 wants a finite domain on every
 * written slot): ranges on distance, speed, power and the wind speed, and, so that a full search fits a test, the
 * battery on 0..10 starting at 8, the two invariants that read 100 reading 10, and `vmax` 3.
 *
 * `land` is the knob of the slice: `landPre` gives the static operation a precondition (the bench has none, so its
 * guard is always true and a redefinition never fires alone) and `landBody` replaces its body; `flyingLandBody`
 * replaces the body of the redefinition (a write of `speed` makes a double write with the static operation) and
 * `flyingLandPre` gives it a precondition.
 */

import type { JjelValue } from '../../../../../jjel/evaluator';
import { encodeRoleValues } from '../../../../simulation/roleCatalog';
import { dcnStcFromRoles } from '../../../../simulation/dcn/dcnRoles';
import type { DcnStc } from '../../../../simulation/dcn/dcnRoles';
import { compileDcn } from '../../../../simulation/dcn/dcnCompile';
import type { DcnCompileInput, DcnReadView } from '../../../../simulation/dcn/dcnCompile';
import { readDcnModel } from '../../../../simulation/dcn/dcnHandles';
import { readDcnStep } from '../../../../simulation/dcn/dcnStep';
import type { DcnStepModel } from '../../../../simulation/dcn/dcnStep';
import { freezeSnapshot } from '../../../../simulation/guardContext';
import type { SimSnapshot } from '../../../../simulation/guardContext';
import type { OntoBinding } from '../../../../ontological/bindingCodec';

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

interface Obj { meta: string; name?: string; refs?: Record<string, string[]>; attrs?: Record<string, unknown> }
type Model = Record<string, Obj>;

const WIND = 'self.ownedSensors.last.speed';
const range = (min: number, max: number) => ({ 'Property.rangeMin': min, 'Property.rangeMax': max });

export interface BenchOptions {
    /** The precondition of the static `land` of Drone; the bench has none. */
    readonly landPre?: string;
    /** The body of the static `land` of Drone; the bench's is `self.speed := 0`. */
    readonly landBody?: readonly string[];
    /** The body of the redefinition of `land` in Flying; the bench's is `self.distance := 0`. */
    readonly flyingLandBody?: readonly string[];
    /** The precondition of the redefinition of `land` in Flying; the bench's has none. */
    readonly flyingLandPre?: string;
}

/** The variants of slice 3b (discovery §8): as written; the static `land` with a precondition; and a double write. */
export type BenchVariant = 'bench' | 'pre' | 'double';
export const BENCH_VARIANTS: Record<BenchVariant, BenchOptions> = {
    bench: {},
    pre: { landPre: 'self.speed < 2' },
    double: { landPre: 'self.speed < 2', flyingLandBody: ['self.speed := 0', 'self.distance := 0'] },
};

function benchModel(o: BenchOptions): Model {
    const m: Model = {};
    const add = (id: string, x: Obj) => { m[id] = x; };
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
    const op = (owner: string, ref: string, id: string, name: string, body: readonly string[], pre?: string) => {
        add(id, { meta: 'Operation', name, attrs: { 'Operation.body': [...body], ...(pre ? { 'Operation.pre': pre } : {}) } });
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

    add('Drone', { meta: 'StaticClass', name: 'Drone', attrs: { 'Classifier.isAbstract': false } });
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_distance', 'distance', 'Integer', range(0, 10));
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_speed', 'speed', 'Integer', range(0, 3));
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_power', 'power', 'Integer', range(0, 5));
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_battery', 'battery', 'Integer', range(0, 10));
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_vmax', 'vmax', 'Integer', { 'Property.defaultValue': '3' });
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_wau', 'wau', 'WeatherAssessmentUnit', { [UPPER]: 1 });
    op('Drone', 'Class.ownedOperations', 'op_Drone_land', 'land', o.landBody ?? ['self.speed := 0'], o.landPre);
    add('Mode', { meta: 'Viewpoint', name: 'Mode', attrs: { 'Viewpoint.isOverlapping': true, 'Viewpoint.isComplete': true } });
    push('Drone', 'StaticClass.viewpoints', 'Mode');
    dyn('Mode', 'Charging', 'self.distance == 0 and self.speed == 0 and self.battery < 10');
    monitor('Charging', 'mon_Charging_charge', 'charge', ['self.battery := self.battery + 1']);
    prop('Charging', 'DynamicClass.attributes', 'p_Charging_plugged', 'plugged', 'Boolean', { 'Property.defaultValue': 'false' });
    dyn('Mode', 'Ready', 'self.distance == 0 and self.speed == 0 and self.battery == 10');
    op('Ready', 'DynamicClass.operations', 'op_Ready_takeOff', 'takeOff', ['self.speed := 1']);
    dyn('Mode', 'Flying', 'self.battery > 0 and self.speed > 0');
    op('Flying', 'DynamicClass.operations', 'op_Flying_rampUp', 'rampUp',
        ['self.speed := self.speed + 1', 'self.power := self.power + 1'], 'self.speed < self.vmax');
    op('Flying', 'DynamicClass.operations', 'op_Flying_land', 'land', o.flyingLandBody ?? ['self.distance := 0'], o.flyingLandPre);
    push('op_Flying_land', 'Operation.redefines', 'op_Drone_land');
    monitor('Flying', 'mon_Flying_drain', 'drain', ['self.battery := self.battery - 1', 'self.distance := self.distance + self.speed']);
    prop('Flying', 'DynamicClass.attributes', 'p_Flying_altitude', 'altitude', 'Integer', range(0, 120));
    dyn('Mode', 'Empty', 'self.battery == 0');

    add('WeatherAssessmentUnit', { meta: 'StaticClass', name: 'WeatherAssessmentUnit' });
    prop('WeatherAssessmentUnit', 'Class.ownedAttributes', 'p_WAU_ownedSensors', 'ownedSensors', 'Sensor', { [UPPER]: -1 });
    add('Alert', { meta: 'Viewpoint', name: 'Alert', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    push('WeatherAssessmentUnit', 'StaticClass.viewpoints', 'Alert');
    dyn('Alert', 'Safe', `${WIND} < 10`);
    dyn('Alert', 'Moderate', `${WIND} >= 10 and ${WIND} < 20`);
    dyn('Alert', 'Adverse', `${WIND} > 20`);

    add('Sensor', { meta: 'StaticClass', name: 'Sensor', attrs: { 'Classifier.isAbstract': true } });
    op('Sensor', 'Class.ownedOperations', 'op_Sensor_selfTest', 'selfTest', ['self.status := SensorStatus.Calibrating']);
    add('Health', { meta: 'Viewpoint', name: 'Health', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    push('Sensor', 'StaticClass.viewpoints', 'Health');
    dyn('Health', 'Faulty', "self.status == 'Fault'");
    dyn('Health', 'Nominal', "self.status != 'Fault'");
    const SENSORS: Array<[string, string]> = [['TempSensor', 'value'], ['WindSensor', 'speed']];
    for (const [s, reading] of SENSORS) {
        add(s, { meta: 'StaticClass', name: s, attrs: { 'Classifier.isAbstract': false } });
        prop(s, 'Class.ownedAttributes', `p_${s}_${reading}`, reading, 'Integer', s === 'WindSensor' ? range(0, 30) : {});
        prop(s, 'Class.ownedAttributes', `p_${s}_unit`, 'unit', 'String');
        prop(s, 'Class.ownedAttributes', `p_${s}_status`, 'status', 'SensorStatus');
        add(`gen_${s}`, { meta: 'Generalization', refs: { 'Generalization.general': ['Sensor'] } });
        push(s, 'Classifier.generalizations', `gen_${s}`);
    }
    op('WindSensor', 'Class.ownedOperations', 'op_WindSensor_gust', 'gust', ['self.speed := self.speed + 8']);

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
    slot('dji', 's_dji_battery', 'p_Drone_battery', int(8));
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
    const instances = Object.entries(m).map(([id, x]) => ({ __type: 'Object', id, name: x.name ?? id, metaclass: x.meta }));
    const globals: Record<string, JjelValue> = { instances };
    for (const h of instances) if (m[h.id].name) globals[h.name] = h;
    return freezeSnapshot(globals, { id: 'drone', name: 'Drones' });
}

export interface BenchRun {
    readonly step: DcnStepModel;
    readonly snapshot: SimSnapshot;
    /** The transition id of `element` (an operation or a monitor id of the model) on `instance`. */
    readonly idOf: (instance: string, element: string) => string;
}

/** The bench model as a DCN run, with the options applied. */
export function loadBenchRun(o: BenchOptions = {}): BenchRun {
    const m = benchModel(o);
    const input: DcnCompileInput = { modelId: 'drone', stc: STC, binding: BINDING, view: viewOf(m), features: FEATURES };
    const compiled = compileDcn(input);
    const step = readDcnStep(input, readDcnModel(input, compiled, { upper: UPPER }));
    const idOf = (instance: string, element: string): string => {
        const e = [...compiled.entries.values()].find(x => x.instance === instance && x.element === element);
        if (!e) throw new Error(`${instance}.${element}: no transition`);
        return e.id;
    };
    return { step, snapshot: snapshotOf(m), idOf };
}
