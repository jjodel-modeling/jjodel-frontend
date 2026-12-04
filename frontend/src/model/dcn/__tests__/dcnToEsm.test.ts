/**
 * The `dcn_to_esm` planner (slice e1, P-2026-11-30-1320) on the drone.
 *
 * The view is a synthetic copy of the drone of `frontend/scripts/probe/dcn-drone-fixture.ts`
 * (classes 264-284, objects 1227-1303), in the shape of dcnHandles.test.ts (copied: a test file is not
 * imported by another), with the texts of `jjel/transform/__tests__/droneTexts.ts`. `ranged: true`
 * builds the ranged copy of R-DCN-62 and R-DCN-58 (power -1..15); the plain drone has the fixture's ranges only.
 *
 * Expected values: docs/discovery/discovery_2026-11-30_dcn_to_esm.md §4 (machines) and §5 (terms).
 * The planned guards are in the source vocabulary (R-DCN-56); `translateGuard` and `translateEffect`
 * stand for the `.jjtl`'s `translate(term, map)` with the machine's map: a place substitution.
 */

import { createHash } from 'node:crypto';
import { describe, it, expect, beforeAll } from 'vitest';
import type { JjelValue } from '../../../jjel/evaluator';
import { parseAction, parseExpressionStrict } from '../../../jjel/parser';
import type { JjelPlace } from '../../../jjel/transform';
import { printAction, printJjel, slotPlace, statePlace, substitute, substituteAction, SubstitutionMap } from '../../../jjel/transform';
import { encodeRoleValues } from '../../simulation/roleCatalog';
import { dcnStcFromRoles } from '../../simulation/dcn/dcnRoles';
import type { DcnStc } from '../../simulation/dcn/dcnRoles';
import { compileDcn } from '../../simulation/dcn/dcnCompile';
import type { DcnCompileInput, DcnReadView } from '../../simulation/dcn/dcnCompile';
import { freezeSnapshot } from '../../simulation/guardContext';
import type { SimSnapshot } from '../../simulation/guardContext';
import type { OntoBinding } from '../../ontological/bindingCodec';
import { ALERT_JJEL, BODIES, INVARIANTS } from '../../../jjel/transform/__tests__/droneTexts';
import { planDcnToEsm } from '../dcnToEsm';
import type { EsmPlan, EsmPlanMachine } from '../dcnToEsm';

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

// ── the drone ────────────────────────────────────────────────────────────────

interface Obj { meta: string; name?: string; refs?: Record<string, string[]>; attrs?: Record<string, unknown> }
type Model = Record<string, Obj>;
type Range = [number, number];

/** R-DCN-62 and R-DCN-58: the ranges the ranged copy adds. */
const COPY_RANGES: Record<string, Range> = {
    p_Drone_distance: [0, 100], p_Drone_speed: [0, 15], p_Drone_power: [-1, 15],
    p_WindSensor_speed: [0, 30], p_TempSensor_value: [-20, 50], p_RainSensor_intensity: [0, 10],
};

function droneModel(ranged: boolean): Model {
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
    const prop = (owner: string, ref: string, id: string, name: string, type: string, range?: Range, def?: string, extra: Record<string, unknown> = {}) => {
        const r = range ?? (ranged ? COPY_RANGES[id] : undefined);
        const attrs: Record<string, unknown> = { ...extra };
        if (r) { attrs['Property.rangeMin'] = r[0]; attrs['Property.rangeMax'] = r[1]; }
        if (def !== undefined) attrs['Property.defaultValue'] = def;
        add(id, { meta: 'Property', name, refs: { 'TypedElement.type': [type] }, attrs });
        push(owner, ref, id);
    };
    const op = (owner: string, ref: string, id: string, name: string, body: string[]) => {
        add(id, { meta: 'Operation', name, attrs: { 'Operation.body': body } });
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

    // Drone and Mode (fixture 265-275).
    add('Drone', { meta: 'StaticClass', name: 'Drone', attrs: { 'Classifier.isAbstract': false } });
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_distance', 'distance', 'Integer');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_speed', 'speed', 'Integer');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_power', 'power', 'Integer', undefined, '0');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_battery', 'battery', 'Integer', [0, 100]);
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_vmax', 'vmax', 'Integer');
    prop('Drone', 'Class.ownedAttributes', 'p_Drone_WAU', 'WAU', 'WeatherAssessmentUnit', undefined, undefined, { [UPPER]: 1 });
    add('Mode', { meta: 'Viewpoint', name: 'Mode', attrs: { 'Viewpoint.isOverlapping': true, 'Viewpoint.isComplete': true } });
    push('Drone', 'StaticClass.viewpoints', 'Mode');
    dyn('Mode', 'Charging', INVARIANTS.Charging);
    prop('Charging', 'DynamicClass.attributes', 'p_Charging_chargeRate', 'chargeRate', 'Integer', [0, 10], '1');
    monitor('Charging', 'mon_charge', 'charge', BODIES.charge);
    dyn('Mode', 'Ready', INVARIANTS.Ready);
    op('Ready', 'DynamicClass.operations', 'op_takeOff', 'takeOff', BODIES.takeOff);
    dyn('Mode', 'Flying', INVARIANTS.Flying);
    op('Flying', 'DynamicClass.operations', 'op_rampUp', 'rampUp', BODIES.rampUp);
    op('Flying', 'DynamicClass.operations', 'op_rampDown', 'rampDown', BODIES.rampDown);
    monitor('Flying', 'mon_drain', 'drain', BODIES.drain);
    dyn('Mode', 'Empty', INVARIANTS.Empty);

    // WeatherAssessmentUnit and Alert (276-279), the invariants in the firstSingle form.
    add('WeatherAssessmentUnit', { meta: 'StaticClass', name: 'WeatherAssessmentUnit' });
    prop('WeatherAssessmentUnit', 'Class.ownedAttributes', 'p_WAU_ownedSensors', 'ownedSensors', 'Sensor', undefined, undefined, { [UPPER]: -1 });
    add('Alert', { meta: 'Viewpoint', name: 'Alert', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    push('WeatherAssessmentUnit', 'StaticClass.viewpoints', 'Alert');
    dyn('Alert', 'Safe', ALERT_JJEL.Safe);
    dyn('Alert', 'Moderate', ALERT_JJEL.Moderate);
    dyn('Alert', 'Adverse', ALERT_JJEL.Adverse);

    // The sensors (280-284): no viewpoint, injectFailure and reset each.
    add('Sensor', { meta: 'StaticClass', name: 'Sensor', attrs: { 'Classifier.isAbstract': true } });
    const SENSORS: Array<[string, string, Range | undefined, string]> = [
        ['TempSensor', 'value', undefined, '°C'], ['WindSensor', 'speed', undefined, 'm/s'],
        ['RainSensor', 'intensity', undefined, 'mm/h'], ['HumiditySensor', 'relative', [0, 100], '%'],
    ];
    for (const [s, reading, range, unit] of SENSORS) {
        add(s, { meta: 'StaticClass', name: s, attrs: { 'Classifier.isAbstract': false } });
        prop(s, 'Class.ownedAttributes', `p_${s}_${reading}`, reading, 'Integer', range);
        prop(s, 'Class.ownedAttributes', `p_${s}_unit`, 'unit', 'String', undefined, unit);
        prop(s, 'Class.ownedAttributes', `p_${s}_status`, 'status', 'SensorStatus', undefined, 'OK');
        if (s === 'RainSensor') prop(s, 'Class.ownedAttributes', 'p_RainSensor_presence', 'presence', 'Boolean', undefined, 'false');
        op(s, 'Class.ownedOperations', `op_${s}_injectFailure`, 'injectFailure', BODIES.injectFailure);
        op(s, 'Class.ownedOperations', `op_${s}_reset`, 'reset', BODIES.reset);
        add(`gen_${s}`, { meta: 'Generalization', refs: { 'Generalization.general': ['Sensor'] } });
        push(s, 'Classifier.generalizations', `gen_${s}`);
    }

    // The objects (1227-1303).
    const slot = (inst: string, id: string, feature: string, ...values: Obj[]) => {
        const ids = values.map((v, i) => { add(`${id}_v${i}`, v); return `${id}_v${i}`; });
        add(id, { meta: 'Slot', refs: { 'Slot.definingFeature': [feature], 'Slot.values': ids } });
        push(inst, 'InstanceSpecification.slots', id);
    };
    const int = (n: number): Obj => ({ meta: 'LiteralInteger', attrs: { 'LiteralInteger.value': n } });
    const ref = (target: string): Obj => ({ meta: 'InstanceValue', refs: { 'InstanceValue.instance': [target] } });
    const instance = (id: string, cls: string) => add(id, { meta: 'InstanceSpecification', name: id, refs: { 'InstanceSpecification.classifier': [cls] } });
    instance('dji', 'Drone');
    slot('dji', 's_dji_distance', 'p_Drone_distance', int(0));
    slot('dji', 's_dji_speed', 'p_Drone_speed', int(0));
    slot('dji', 's_dji_battery', 'p_Drone_battery', int(80));
    slot('dji', 's_dji_vmax', 'p_Drone_vmax', int(15));
    slot('dji', 's_dji_power', 'p_Drone_power', int(0));
    slot('dji', 's_dji_chargeRate', 'p_Charging_chargeRate', int(1));
    slot('dji', 's_dji_WAU', 'p_Drone_WAU', ref('wau1'));
    instance('wau1', 'WeatherAssessmentUnit');
    slot('wau1', 's_wau1_sensors', 'p_WAU_ownedSensors', ref('temp'), ref('wind'), ref('rain'), ref('humidity'));
    const READINGS: Array<[string, string, string, number]> = [
        ['temp', 'TempSensor', 'value', 20], ['wind', 'WindSensor', 'speed', 3],
        ['rain', 'RainSensor', 'intensity', 0], ['humidity', 'HumiditySensor', 'relative', 45],
    ];
    for (const [o, cls, reading, v] of READINGS) {
        instance(o, cls);
        slot(o, `s_${o}_${reading}`, `p_${cls}_${reading}`, int(v));
        slot(o, `s_${o}_status`, `p_${cls}_status`, ref('lit_OK'));
    }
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

/** A `buildEvalContext`-shaped record: a linguistic pool handle per object, the names at the top. */
function snapshotOf(m: Model): SimSnapshot {
    const instances = Object.entries(m).map(([id, o]) => ({ __type: 'Object', id, name: o.name ?? id, metaclass: o.meta }));
    const globals: Record<string, JjelValue> = { instances };
    for (const h of instances) if (m[h.id].name) globals[h.name] = h;
    return freezeSnapshot(globals, { id: 'drone', name: 'Drones' });
}

function plan(ranged: boolean, edit?: (m: Model) => void): EsmPlan {
    const m = droneModel(ranged);
    edit?.(m);
    const compile: DcnCompileInput = { modelId: 'drone', stc: STC, binding: BINDING, view: viewOf(m), features: FEATURES };
    return planDcnToEsm({ compile, snapshot: snapshotOf(m), options: { upper: UPPER } });
}

// ── the translation the .jjtl does (R-DCN-56) ────────────────────────────────

function placeOf(text: string): { place: JjelPlace; expr: ReturnType<typeof parseExpressionStrict>['expression'] } {
    const r = parseExpressionStrict(text);
    const e = r.expression!;
    if (e.type === 'MemberAccess' && e.object.type === 'Identifier') return { place: slotPlace(e.property), expr: e };
    if (e.type === 'StateAccess' && e.object.type === 'Identifier') return { place: statePlace(e.object.name, e.attribute), expr: e };
    throw new Error(`not a place: ${text}`);
}

function mapOf(machine: EsmPlanMachine): SubstitutionMap {
    const map = new SubstitutionMap();
    for (const [k, v] of Object.entries(machine.translate)) map.set(placeOf(k).place, parseExpressionStrict(v).expression!);
    return map;
}

function translateGuard(machine: EsmPlanMachine, guard: string): string {
    const r = parseExpressionStrict(guard);
    expect(r.errors, guard).toEqual([]);
    return printJjel(substitute(r.expression!, mapOf(machine)));
}

function translateEffect(machine: EsmPlanMachine, effect: string): string {
    const r = parseAction(effect, { dcn: true });
    expect(r.errors, effect).toEqual([]);
    return printAction(substituteAction(r.action!, mapOf(machine)));
}

const machine = (p: EsmPlan, name: string): EsmPlanMachine => {
    const m = p.machines.find(x => x.name === name);
    expect(m, name).toBeDefined();
    return m!;
};

const arrow = (t: { from: string; element: string; to: string }) => `${t.from} --${t.element}--> ${t.to}`;

// ── the ranged drone ─────────────────────────────────────────────────────────

let RANGED: EsmPlan;
beforeAll(() => {
    RANGED = plan(true);
}, 300_000);

describe('dcnToEsm: the machines of the ranged drone (report §4)', () => {
    it('no defect; one machine per (object, viewpoint), one per sensor (R-DCN-51)', () => {
        expect(RANGED.defects).toEqual([]);
        expect(RANGED.machines.map(m => m.name)).toEqual(['dji_Mode', 'wau1_Alert', 'temp', 'wind', 'rain', 'humidity']);
    });

    it('Mode: six states, the empty set halting unclassified, initial Charging (mutant: halting states dropped)', () => {
        const m = machine(RANGED, 'dji_Mode');
        expect(m.states.map(s => [s.name, s.halting])).toEqual([
            ['Charging', null], ['Empty', null], ['Flying', null], ['Ready', null], ['Charging_Empty', null], ['none', 'unclassified'],
        ]);
        expect(m.initial).toBe('Charging');
    });

    it('Mode: the 11 transitions kept and 25 pruned (mutant: no prune gives 36 and 0)', () => {
        const m = machine(RANGED, 'dji_Mode');
        expect(m.transitions.map(arrow).sort()).toEqual([
            'Charging --charge--> Charging', 'Charging --charge--> Ready', 'Charging_Empty --charge--> Charging',
            'Flying --drain--> Empty', 'Flying --drain--> Flying',
            'Flying --rampDown--> Charging', 'Flying --rampDown--> Flying', 'Flying --rampDown--> Ready', 'Flying --rampDown--> none',
            'Flying --rampUp--> Flying', 'Ready --takeOff--> Flying',
        ]);
        expect(m.pruned).toBe(25);
        expect(m.transitions.every(t => t.from !== 'none')).toBe(true);
        expect(new Set(m.transitions.filter(t => t.kind === 'tick').map(t => t.event))).toEqual(new Set(['tick']));
        expect(m.transitions.find(t => t.element === 'takeOff')!.event).toBe('dji_takeOff');
    });

    it('Alert: four states, initial Safe, no transition', () => {
        const m = machine(RANGED, 'wau1_Alert');
        expect(m.states.map(s => [s.name, s.halting])).toEqual([['Adverse', null], ['Moderate', null], ['Safe', null], ['none', 'unclassified']]);
        expect(m.initial).toBe('Safe');
        expect(m.transitions).toEqual([]);
        expect(m.pruned).toBe(0);
    });

    it('a sensor: one state, two self-loops with guard true, enumeration values as strings (R-DCN-51, R-DCN-60)', () => {
        for (const o of ['temp', 'wind', 'rain', 'humidity']) {
            const m = machine(RANGED, o);
            expect(m.states).toEqual([{ name: 'none', classes: [], halting: null }]);
            expect(m.initial).toBe('none');
            expect(m.transitions.map(t => [arrow(t), t.event, t.guard, t.effect])).toEqual([
                ['none --injectFailure--> none', `${o}_injectFailure`, 'true', ['self.status := "Fault"']],
                ['none --reset--> none', `${o}_reset`, 'true', ['self.status := "OK"']],
            ]);
            expect(m.translate).toEqual({ 'self.status': `model.[${o}_status]` });
        }
    });

    it('the translate maps: Mode its own slots, Alert the folded sensor slots (R-DCN-49, R-DCN-56)', () => {
        expect(machine(RANGED, 'dji_Mode').translate).toEqual({
            'self.battery': 'model.[dji_battery]', 'self.distance': 'model.[dji_distance]',
            'self.power': 'model.[dji_power]', 'self.speed': 'model.[dji_speed]',
        });
        expect(machine(RANGED, 'wau1_Alert').translate).toEqual({
            'self.intensity': 'model.[rain_intensity]', 'self.relative': 'model.[humidity_relative]',
            'self.speed': 'model.[wind_speed]', 'self.value': 'model.[temp_value]',
        });
    });

    it('the variables: read or written slots only, vmax and chargeRate out (R-DCN-58, R-DCN-61)', () => {
        const status = (o: string) => [`${o}_status`, '{OK, Fault, Calibrating}', '"OK"'];
        expect(RANGED.variables.map(v => [v.name, v.domain, v.initial]).sort()).toEqual([
            ['dji_battery', '0..100', '80'], ['dji_distance', '0..100', '0'], ['dji_power', '-1..15', '0'], ['dji_speed', '0..15', '0'],
            ['humidity_relative', '0..100', '45'], status('humidity'), ['rain_intensity', '0..10', '0'], status('rain'),
            ['temp_value', '-20..50', '20'], status('temp'), ['wind_speed', '0..30', '3'], status('wind'),
        ].sort());
        expect(RANGED.variables.find(v => v.name === 'wind_speed')).toMatchObject({ object: 'wind', feature: 'speed' });
    });

    it('the events: one tick, one per (object, operation)', () => {
        expect(RANGED.events.map(e => e.name).sort()).toEqual([
            'dji_rampDown', 'dji_rampUp', 'dji_takeOff', 'humidity_injectFailure', 'humidity_reset', 'rain_injectFailure', 'rain_reset',
            'temp_injectFailure', 'temp_reset', 'tick', 'wind_injectFailure', 'wind_reset',
        ]);
        expect(RANGED.events.find(e => e.name === 'tick')!.kind).toBe('tick');
    });
});

describe('dcnToEsm: the terms (report §5)', () => {
    it('every guard strict-parses and every effect parses, before and after translation', () => {
        for (const m of RANGED.machines) {
            for (const t of m.transitions) {
                expect(parseExpressionStrict(t.guard).errors, t.guard).toEqual([]);
                const g = translateGuard(m, t.guard);
                expect(parseExpressionStrict(g).errors, g).toEqual([]);
                expect(g).not.toMatch(/\bself\b/);
                for (const a of t.effect) {
                    expect(parseAction(a, { dcn: true }).errors, a).toEqual([]);
                    const e = translateEffect(m, a);
                    expect(parseAction(e).errors, e).toEqual([]);
                }
            }
        }
    });

    it('Ready --takeOff--> Flying: source guard and the §5 target text', () => {
        const m = machine(RANGED, 'dji_Mode');
        const t = m.transitions.find(x => arrow(x) === 'Ready --takeOff--> Flying')!;
        expect(t.guard).toBe('not (self.distance == 0 and 1 == 0 and self.battery < 100) and not (self.distance == 0 and 1 == 0 and self.battery == 100) and (self.battery > 0 and 1 > 0) and not (self.battery == 0)');
        expect(translateGuard(m, t.guard)).toBe('not (model.[dji_distance] == 0 and 1 == 0 and model.[dji_battery] < 100) and not (model.[dji_distance] == 0 and 1 == 0 and model.[dji_battery] == 100) and (model.[dji_battery] > 0 and 1 > 0) and not (model.[dji_battery] == 0)');
        expect(t.effect).toEqual(['self.speed := 1']);
        expect(translateEffect(m, t.effect[0])).toBe('model.[dji_speed] := 1');
    });

    it('Flying --drain--> Flying: the §5 target guard and effects', () => {
        const m = machine(RANGED, 'dji_Mode');
        const t = m.transitions.find(x => arrow(x) === 'Flying --drain--> Flying')!;
        expect(t.kind).toBe('tick');
        const d = 'model.[dji_distance] + model.[dji_speed] == 0 and model.[dji_speed] == 0';
        expect(translateGuard(m, t.guard)).toBe(
            `not (${d} and model.[dji_battery] - 1 < 100) and not (${d} and model.[dji_battery] - 1 == 100) and (model.[dji_battery] - 1 > 0 and model.[dji_speed] > 0) and not (model.[dji_battery] - 1 == 0)`);
        expect(t.effect.map(a => translateEffect(m, a))).toEqual([
            'model.[dji_battery] := model.[dji_battery] - 1', 'model.[dji_distance] := model.[dji_distance] + model.[dji_speed]',
        ]);
    });

    it('Safe folded through bindDcn, and translated: the §5 target text', () => {
        const m = machine(RANGED, 'wau1_Alert');
        const safe = m.classes.find(c => c.name === 'Safe')!.invariant;
        expect(safe).toBe('self.speed <= 8 and self.value >= 0 and self.value <= 35 and self.relative <= 60 and self.intensity == 0');
        expect(translateGuard(m, safe)).toBe('model.[wind_speed] <= 8 and model.[temp_value] >= 0 and model.[temp_value] <= 35 and model.[humidity_relative] <= 60 and model.[rain_intensity] == 0');
    });

    it('temp.injectFailure translated: the §5 string form', () => {
        const m = machine(RANGED, 'temp');
        expect(translateEffect(m, m.transitions[0].effect[0])).toBe('model.[temp_status] := "Fault"');
    });
});

// ── the plain drone and the defects ──────────────────────────────────────────

describe('dcnToEsm: defects, not throws', () => {
    it('the plain drone fails R-DCN-48 on distance, speed and the three readings; power has no domain for its variable', () => {
        const p = plan(false);
        expect(p.defects.map(d => [d.code, d.machine, `${d.object}.${d.feature}`]).sort()).toEqual([
            ['no-range', 'dji_Mode', 'dji.distance'], ['no-range', 'dji_Mode', 'dji.power'], ['no-range', 'dji_Mode', 'dji.speed'],
            ['no-range', 'wau1_Alert', 'rain.intensity'], ['no-range', 'wau1_Alert', 'temp.value'], ['no-range', 'wau1_Alert', 'wind.speed'],
        ]);
        expect(p.defects.find(d => d.feature === 'power')!.detail).toContain('written');
        expect(p.defects.find(d => d.feature === 'distance')!.detail).toContain('read by an invariant');
        expect(machine(p, 'dji_Mode').states).toEqual([]);
        expect(machine(p, 'wau1_Alert').states).toEqual([]);
        expect(machine(p, 'temp').transitions).toHaveLength(2);
    });

    it('a navigation that is not single-valued at σ0 is a defect', () => {
        const p = plan(false, m => { m.Safe.attrs!['DynamicClass.invariant'] = 'self.ownedSensors.speed <= 8'; });
        const d = p.defects.filter(x => x.code === 'navigation');
        expect(d).toHaveLength(1);
        expect(d[0].detail).toContain('not single-valued');
        expect(d[0].machine).toBe('wau1_Alert');
    });

    it('a sensor operation that writes a reading Alert reads moves two machines: one product machine, no defect (R-DCN-72, was R-DCN-50)', () => {
        const p = plan(true, m => {
            // `cool` itself gets no transition: `wp` leaves atoms like `0 >= 0`, which classificationSpace does not fold,
            // and the product's domains are past its cap (a `space` defect per candidate); measured, out of S2's scope.
            m.op_TempSensor_cool = { meta: 'Operation', name: 'cool', attrs: { 'Operation.body': ['self.value := 0'] } };
            m.TempSensor.refs!['Class.ownedOperations'].push('op_TempSensor_cool');
        });
        expect(p.defects.filter(x => x.code !== 'space')).toEqual([]);
        expect(p.machines.map(m => m.name)).not.toContain('temp');
        const product = p.machines.find(m => m.pairs?.some(x => x.object === 'temp'))!;
        expect(product.pairs!.map(x => `${x.object}/${x.viewpoint}`).sort()).toEqual(['temp/null', 'wau1/Alert']);
        expect([...new Set(product.transitions.map(t => t.element))]).toEqual(expect.arrayContaining(['injectFailure', 'reset']));
        expect(p.defects.every(x => x.machine === product.name && /cool/.test(x.detail))).toBe(true);
    });

    it('the input model is not mutated', () => {
        const m = droneModel(false);
        const before = JSON.stringify(m);
        const compile: DcnCompileInput = { modelId: 'drone', stc: STC, binding: BINDING, view: viewOf(m), features: FEATURES };
        planDcnToEsm({ compile, snapshot: snapshotOf(m), options: { upper: UPPER } });
        expect(JSON.stringify(m)).toBe(before);
    });
});

// ── redefinitions, classification tests, foreign slots (slice S1, P-2026-12-02-1001) ──

/**
 * A hand-made fragment of the crossing (docs/discovery/discovery_2026-12-02_dcn_crossing_planner.md §1): two lights
 * `a` and `b`, opposite of each other, both Red at σ0. `Light` has the static `switch` (pre `false` by default, empty
 * body), `arrive` and `breakDown`; Aspect {Red, Green} redefines `switch` (and `arrive` when asked); Mode {Normal,
 * Flashing} reads `fault`.
 */
interface OpText { pre?: string; body: string[] }
interface Fragment {
    staticSwitchPre?: string;
    redSwitchPre?: string;
    greenSwitchPre?: string;
    staticArrive?: OpText;
    redArrive?: OpText;
    /** S2: a viewpoint Demand {Waiting, Flowing} reading `queue` and `color`, so `switch` moves Aspect and Demand. */
    demand?: boolean;
    /** S2: Mode reads `self.opposite.fault` too, so `breakDown` of a moves a_Mode and b_Mode. */
    modeReadsOpposite?: boolean;
}

function fragmentModel(f: Fragment): Model {
    const m: Model = {};
    const add = (id: string, o: Obj) => { m[id] = o; };
    const push = (id: string, ref: string, ...targets: string[]) => {
        const refs = (m[id].refs ??= {});
        (refs[ref] ??= []).push(...targets);
    };
    for (const p of ['Integer', 'Boolean']) add(p, { meta: 'PrimitiveType', name: p });
    add('Color', { meta: 'Enumeration', name: 'Color' });
    for (const l of ['R', 'G', 'Y']) {
        add(`lit_${l}`, { meta: 'EnumerationLiteral', name: l, refs: { 'InstanceSpecification.classifier': ['Color'] } });
        push('Color', 'Enumeration.ownedLiterals', `lit_${l}`);
    }
    const prop = (owner: string, ref: string, id: string, name: string, type: string, range?: Range, extra: Record<string, unknown> = {}) => {
        const attrs: Record<string, unknown> = { ...extra };
        if (range) { attrs['Property.rangeMin'] = range[0]; attrs['Property.rangeMax'] = range[1]; }
        add(id, { meta: 'Property', name, refs: { 'TypedElement.type': [type] }, attrs });
        push(owner, ref, id);
    };
    const op = (owner: string, ref: string, id: string, name: string, t: OpText, redefines?: string) => {
        const attrs: Record<string, unknown> = { 'Operation.body': t.body };
        if (t.pre !== undefined) attrs['Operation.pre'] = t.pre;
        add(id, { meta: 'Operation', name, attrs, ...(redefines ? { refs: { 'Operation.redefines': [redefines] } } : {}) });
        push(owner, ref, id);
    };
    const dyn = (vp: string, id: string, inv: string) => {
        add(id, { meta: 'DynamicClass', name: id, attrs: { 'DynamicClass.invariant': inv } });
        push(vp, 'Viewpoint.classes', id);
    };

    add('Light', { meta: 'StaticClass', name: 'Light', attrs: { 'Classifier.isAbstract': false } });
    prop('Light', 'Class.ownedAttributes', 'p_color', 'color', 'Color');
    prop('Light', 'Class.ownedAttributes', 'p_timer', 'timer', 'Integer', [0, 3]);
    prop('Light', 'Class.ownedAttributes', 'p_queue', 'queue', 'Integer', [0, 3]);
    prop('Light', 'Class.ownedAttributes', 'p_fault', 'fault', 'Boolean');
    prop('Light', 'Class.ownedAttributes', 'p_opposite', 'opposite', 'Light', undefined, { [UPPER]: 1 });
    op('Light', 'Class.ownedOperations', 'op_switch', 'switch', { pre: f.staticSwitchPre ?? 'false', body: [] });
    op('Light', 'Class.ownedOperations', 'op_arrive', 'arrive', f.staticArrive ?? { body: [] });
    op('Light', 'Class.ownedOperations', 'op_breakDown', 'breakDown', { body: ['self.fault := true'] });

    add('Aspect', { meta: 'Viewpoint', name: 'Aspect', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    push('Light', 'StaticClass.viewpoints', 'Aspect');
    dyn('Aspect', 'Red', "self.color == 'R'");
    op('Red', 'DynamicClass.operations', 'op_Red_switch', 'switch',
        { pre: f.redSwitchPre ?? 'self.timer == 0', body: ["self.color := 'G'", 'self.timer := 3'] }, 'op_switch');
    if (f.redArrive) op('Red', 'DynamicClass.operations', 'op_Red_arrive', 'arrive', f.redArrive, 'op_arrive');
    dyn('Aspect', 'Green', "self.color == 'G'");
    op('Green', 'DynamicClass.operations', 'op_Green_switch', 'switch',
        { pre: f.greenSwitchPre ?? 'self.timer == 0', body: ["self.color := 'R'"] }, 'op_switch');
    add('Mode', { meta: 'Viewpoint', name: 'Mode', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
    push('Light', 'StaticClass.viewpoints', 'Mode');
    dyn('Mode', 'Normal', f.modeReadsOpposite ? 'not self.fault and not self.opposite.fault' : 'not self.fault');
    dyn('Mode', 'Flashing', f.modeReadsOpposite ? 'self.fault or self.opposite.fault' : 'self.fault');
    if (f.demand) {
        add('Demand', { meta: 'Viewpoint', name: 'Demand', attrs: { 'Viewpoint.isOverlapping': false, 'Viewpoint.isComplete': true } });
        push('Light', 'StaticClass.viewpoints', 'Demand');
        dyn('Demand', 'Waiting', "self.queue > 0 and self.color == 'R'");
        dyn('Demand', 'Flowing', "not (self.queue > 0 and self.color == 'R')");
    }

    const slot = (inst: string, id: string, feature: string, v: Obj) => {
        add(`${id}_v0`, v);
        add(id, { meta: 'Slot', refs: { 'Slot.definingFeature': [feature], 'Slot.values': [`${id}_v0`] } });
        push(inst, 'InstanceSpecification.slots', id);
    };
    const int = (n: number): Obj => ({ meta: 'LiteralInteger', attrs: { 'LiteralInteger.value': n } });
    const bool = (b: boolean): Obj => ({ meta: 'LiteralBoolean', attrs: { 'LiteralBoolean.value': b } });
    const ref = (target: string): Obj => ({ meta: 'InstanceValue', refs: { 'InstanceValue.instance': [target] } });
    for (const [o, other] of [['a', 'b'], ['b', 'a']]) {
        add(o, { meta: 'InstanceSpecification', name: o, refs: { 'InstanceSpecification.classifier': ['Light'] } });
        slot(o, `s_${o}_color`, 'p_color', ref('lit_R'));
        slot(o, `s_${o}_timer`, 'p_timer', int(0));
        slot(o, `s_${o}_queue`, 'p_queue', int(0));
        slot(o, `s_${o}_fault`, 'p_fault', bool(false));
        slot(o, `s_${o}_opposite`, 'p_opposite', ref(other));
    }
    return m;
}

function fragmentInput(f: Fragment): DcnCompileInput {
    return { modelId: 'fragment', stc: STC, binding: BINDING, view: viewOf(fragmentModel(f)), features: FEATURES };
}

function planFragment(f: Fragment): EsmPlan {
    const m = fragmentModel(f);
    const compile: DcnCompileInput = { modelId: 'fragment', stc: STC, binding: BINDING, view: viewOf(m), features: FEATURES };
    return planDcnToEsm({ compile, snapshot: snapshotOf(m), options: { upper: UPPER } });
}

/** The entry id of the static operation `op` of instance `o`. */
function staticEntry(f: Fragment, o: string, op: string): string {
    const e = [...compileDcn(fragmentInput(f)).entries.values()].find(x => x.instance === o && x.element === op);
    expect(e, `${o}.${op}`).toBeDefined();
    return e!.id;
}

const switches = (m: EsmPlanMachine) => m.transitions.filter(t => t.element === 'switch');

describe('dcnToEsm: self.in in a precondition (D5)', () => {
    it('another viewpoint: substituted by the folded invariant of the class, read by the guard (mutant: no rewrite is a space defect)', () => {
        const p = planFragment({ redSwitchPre: 'self.timer == 0 and not self.in(Mode::Flashing)' });
        expect(p.defects).toEqual([]);
        const m = machine(p, 'a_Aspect');
        const fromRed = switches(m).filter(t => t.from === 'Red');
        expect(fromRed.map(arrow)).toEqual(['Red --switch--> Green']);
        expect(fromRed[0].guard).not.toMatch(/\.in\(/);
        expect(fromRed[0].guard).toMatch(/self\.fault/);
        expect(m.translate['self.fault']).toBe('model.[a_fault]');
        expect(parseExpressionStrict(fromRed[0].guard).errors).toEqual([]);
    });

    it('its own viewpoint: decided by the from-state (mutant: a test decided true everywhere enables Green.switch)', () => {
        const never = machine(planFragment({ greenSwitchPre: 'self.timer == 0 and self.in(Aspect::Red)' }), 'a_Aspect');
        expect(switches(never).filter(t => t.from === 'Green')).toEqual([]);
        const always = machine(planFragment({ greenSwitchPre: 'self.timer == 0 or self.in(Aspect::Green)' }), 'a_Aspect');
        const fromGreen = switches(always).filter(t => t.from === 'Green');
        expect(fromGreen.map(arrow)).toEqual(['Green --switch--> Red']);
        expect(fromGreen[0].guard).not.toMatch(/\.in\(/);
        expect(fromGreen[0].guard).not.toMatch(/timer/);
    });
});

describe('dcnToEsm: a foreign slot is keyed by its instance', () => {
    it('self.opposite.color is self.b_color in a_Aspect, translated to model.[b_color] (mutant: feature keying is a fold-collision)', () => {
        const p = planFragment({ redSwitchPre: "self.timer == 0 and self.opposite.color == 'R'" });
        expect(p.defects).toEqual([]);
        const a = machine(p, 'a_Aspect');
        expect(a.translate).toMatchObject({ 'self.color': 'model.[a_color]', 'self.b_color': 'model.[b_color]' });
        expect(machine(p, 'b_Aspect').translate).toMatchObject({ 'self.color': 'model.[b_color]', 'self.a_color': 'model.[a_color]' });
        expect(a.classes.map(c => c.invariant)).toEqual(['self.color == "R"', 'self.color == "G"']);
        const t = switches(a).find(x => x.from === 'Red')!;
        expect(t.guard).toMatch(/self\.b_color == "R"/);
        expect(translateGuard(a, t.guard)).toMatch(/model\.\[b_color\] == "R"/);
        expect(p.variables.map(v => v.name)).toContain('b_color');
    });
});

describe('dcnToEsm: an invocation folded with its redefinitions (D1, R-DCN-22)', () => {
    it('static pre false: each redefinition fires alone, stamped with the static entry and event (mutant: static pre AND redefinition pres gives no switch)', () => {
        const f: Fragment = {};
        const p = planFragment(f);
        expect(p.defects).toEqual([]);
        const m = machine(p, 'a_Aspect');
        expect(switches(m).map(arrow).sort()).toEqual(['Green --switch--> Red', 'Red --switch--> Green']);
        const id = staticEntry(f, 'a', 'op_switch');
        for (const t of switches(m)) expect(t).toMatchObject({ entry: id, event: 'a_switch', kind: 'invocation' });
        expect(switches(m).find(t => t.from === 'Red')!.effect).toEqual(['self.color := "G"', 'self.timer := 3']);
        expect(p.events.map(e => e.name)).toEqual(expect.arrayContaining(['a_switch', 'b_switch']));
    });

    it('two contributions writing one slot under exclusive preconditions: no defect, one transition per enabled subset', () => {
        const f: Fragment = {
            staticArrive: { pre: 'self.queue < 2', body: ['self.queue := self.queue + 1'] },
            redArrive: { pre: 'self.queue >= 2', body: ['self.queue := self.queue + 1'] },
        };
        const p = planFragment(f);
        expect(p.defects).toEqual([]);
        const arrives = machine(p, 'a_Aspect').transitions.filter(t => t.element === 'arrive');
        expect(arrives.filter(t => t.from === 'Red').map(arrow)).toEqual(['Red --arrive--> Red', 'Red --arrive--> Red']);
        expect(arrives.filter(t => t.from === 'Green').map(arrow)).toEqual(['Green --arrive--> Green']);
        expect(new Set(arrives.map(t => t.entry))).toEqual(new Set([staticEntry(f, 'a', 'op_arrive')]));
        for (const t of arrives) expect(t.effect).toEqual(['self.queue := self.queue + 1']);
    });

    it('two contributions writing one slot, both enabled at once: a double-assignment defect for that subset only', () => {
        const f: Fragment = {
            staticArrive: { pre: 'self.queue < 2', body: ['self.queue := self.queue + 1'] },
            redArrive: { pre: 'self.queue < 3', body: ['self.queue := self.queue + 1'] },
        };
        const p = planFragment(f);
        const d = p.defects.filter(x => x.code === 'double-assignment');
        expect(d.map(x => [x.machine, x.entry])).toEqual([['a_Aspect', staticEntry(f, 'a', 'op_arrive')], ['b_Aspect', staticEntry(f, 'b', 'op_arrive')]]);
        expect(d[0].detail).toMatch(/queue/);
        expect(p.defects.filter(x => x.code !== 'double-assignment')).toEqual([]);
        // Of the two subsets with one writer, the satisfiable one ({Red}: 2 <= queue < 3) is still planned.
        expect(machine(p, 'a_Aspect').transitions.filter(t => t.element === 'arrive' && t.from === 'Red')).toHaveLength(1);
    });
});

// ── two-machine steps: a product machine per component (slice S2, P-2026-12-04-1745, R-DCN-72) ──

const sha = (p: EsmPlan): string => createHash('sha256').update(JSON.stringify(p)).digest('hex').slice(0, 16);

describe('dcnToEsm: a step that moves several machines plans on a product machine (R-DCN-72)', () => {
    it('no step moves two machines: the plan is byte-identical to the trunk (fragment, ranged drone)', () => {
        // Hashes measured on the trunk at f5ccb09f1, before S2.
        expect(sha(planFragment({}))).toBe('25656edda1253506');
        expect(sha(plan(true))).toBe('86f0d94c9b61d1f5');
    });

    it('switch writes color, which Demand reads: a_Aspect and a_Demand become one machine, Green+Waiting and none+Waiting pruned (mutant: no pruning keeps six states)', () => {
        const f: Fragment = { demand: true, staticArrive: { pre: 'self.queue < 3', body: ['self.queue := self.queue + 1'] } };
        const p = planFragment(f);
        expect(p.defects).toEqual([]);
        expect(p.machines.map(m => m.name)).toEqual(['a_Aspect+a_Demand', 'a_Mode', 'b_Aspect+b_Demand', 'b_Mode']);
        const m = machine(p, 'a_Aspect+a_Demand');
        expect(m.pairs).toEqual([{ object: 'a', objectId: 'a', viewpoint: 'Aspect' }, { object: 'a', objectId: 'a', viewpoint: 'Demand' }]);
        expect(m.states.map(s => s.name).sort()).toEqual(['Green+Flowing', 'Red+Flowing', 'Red+Waiting', 'none+Flowing']);
        expect(m.states.find(s => s.name === 'none+Flowing')!.halting).toBe('unclassified');
        expect(m.initial).toBe('Red+Flowing');
        const waiting = m.states.find(s => s.name === 'Red+Waiting')!;
        expect(waiting.parts).toEqual([
            { object: 'a', viewpoint: 'Aspect', state: 'Red', classes: ['Red'], halting: null },
            { object: 'a', viewpoint: 'Demand', state: 'Waiting', classes: ['Waiting'], halting: null },
        ]);
        expect(m.translate).toEqual({ 'self.color': 'model.[a_color]', 'self.queue': 'model.[a_queue]', 'self.timer': 'model.[a_timer]' });
        const names = new Set(m.states.map(s => s.name));
        for (const t of m.transitions) {
            expect(names.has(t.from) && names.has(t.to), arrow(t)).toBe(true);
            expect(parseExpressionStrict(t.guard).errors).toEqual([]);
        }
        const id = staticEntry(f, 'a', 'op_switch');
        expect(switches(m).filter(t => t.from === 'Red+Waiting').map(arrow)).toEqual(['Red+Waiting --switch--> Green+Flowing']);
        for (const t of switches(m)) expect(t).toMatchObject({ entry: id, event: 'a_switch' });
        const arrives = m.transitions.filter(t => t.element === 'arrive' && t.from === 'Red+Flowing').map(arrow).sort();
        expect(arrives).toEqual(['Red+Flowing --arrive--> Red+Waiting']);
        expect(machine(p, 'a_Mode').states.map(s => s.name)).toEqual(['Flashing', 'Normal'].filter(n => machine(p, 'a_Mode').states.some(s => s.name === n)));
        expect(machine(p, 'a_Mode').pairs).toBeUndefined();
    });

    it('breakDown of a writes a.fault, which both Modes read: one machine over a and b, slots keyed by instance (mutant: feature keying is a fold-collision)', () => {
        const p = planFragment({ modeReadsOpposite: true });
        expect(p.defects).toEqual([]);
        expect(p.machines.map(m => m.name)).toEqual(['a_Aspect', 'a_Mode+b_Mode', 'b_Aspect']);
        const m = machine(p, 'a_Mode+b_Mode');
        expect(m.pairs!.map(x => `${x.object}/${x.viewpoint}`)).toEqual(['a/Mode', 'b/Mode']);
        // (Normal, Flashing) and (Flashing, Normal) are unsatisfiable: each Mode reads both faults.
        expect(m.states.map(s => s.name).sort()).toEqual(['Flashing+Flashing', 'Normal+Normal']);
        expect(m.initial).toBe('Normal+Normal');
        expect(m.translate).toEqual({ 'self.a_fault': 'model.[a_fault]', 'self.b_fault': 'model.[b_fault]' });
        for (const c of m.classes) expect(c.invariant).not.toMatch(/self\.fault/);
        const downs = m.transitions.filter(t => t.element === 'breakDown').map(t => `${arrow(t)} ${t.event} ${t.effect.join('; ')}`).sort();
        expect(downs).toEqual([
            'Flashing+Flashing --breakDown--> Flashing+Flashing a_breakDown self.a_fault := true',
            'Flashing+Flashing --breakDown--> Flashing+Flashing b_breakDown self.b_fault := true',
            'Normal+Normal --breakDown--> Flashing+Flashing a_breakDown self.a_fault := true',
            'Normal+Normal --breakDown--> Flashing+Flashing b_breakDown self.b_fault := true',
        ]);
        expect(p.variables.map(v => v.name)).toEqual(expect.arrayContaining(['a_fault', 'b_fault']));
    });
});
