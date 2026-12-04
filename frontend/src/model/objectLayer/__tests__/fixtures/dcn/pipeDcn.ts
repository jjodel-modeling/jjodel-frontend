/**
 * The pipe: a three-stage shift register as a DCN run, for the Sync step mode of front end C (slice 3c,
 * P-2026-12-04-1858; docs/discovery/discovery_2026-12-04_object_layer_dcn_3c.md).
 *
 * One instance `pipe` of the static class `Pipe`, slots `s0`, `s1`, `s2` on 0..3, all 0 at the start. The static
 * operations write `s0` only (`feed`, `s0 < 3`, adds one; `drop` empties it). Two viewpoints tick, and each writes
 * its own stage (W6, R-DCN-23):
 * - `Front` (exclusive, complete): `Open` (always), monitor `shift1` `s1 := s0`;
 * - `Back` (overlapping, complete): `Idle` (`s1 == 0`), monitor `clear` `s2 := 0`; `Busy` (`s1 > 0`), monitor
 *   `shift2` `s2 := s1`; `High` (`s1 == 3 and s0 == 0`), monitor `cap` `s2 := 0`. `Busy` and `High` overlap, so a
 *   tick in both writes `s2` twice: the `double-assignment` of R-SIM-17 under Sync, nothing under Interleave.
 * Under Sync one tick fires `shift1` with `shift2` (or `clear`) in one parallel assignment read on σ.
 *
 * The step mode is the model's (R-DCN-63): the `simDcnStep` role names `System.step`, and the root object `sys`
 * carries `sync` unless `step` says otherwise (`undefined` leaves the attribute unset: Interleave). One coherence
 * constraint on `Pipe`: φ `self.s2 <= self.s1`, and the response «`s1 == 3` is answered by `s2 == 3` within 1».
 */

import type { JjelValue } from '../../../../../jjel/evaluator';
import { encodeRoleValues } from '../../../../simulation/roleCatalog';
import { dcnCoherenceFromRoles, dcnStcFromRoles } from '../../../../simulation/dcn/dcnRoles';
import type { DcnStc } from '../../../../simulation/dcn/dcnRoles';
import { compileDcn } from '../../../../simulation/dcn/dcnCompile';
import type { DcnCompileInput, DcnReadView } from '../../../../simulation/dcn/dcnCompile';
import { compileDcnCoherence } from '../../../../simulation/dcn/dcnCoherence';
import type { DcnCompiledCoherence } from '../../../../simulation/dcn/dcnCoherence';
import { readDcnModel } from '../../../../simulation/dcn/dcnHandles';
import { readDcnStep } from '../../../../simulation/dcn/dcnStep';
import type { DcnStepModel } from '../../../../simulation/dcn/dcnStep';
import { freezeSnapshot } from '../../../../simulation/guardContext';
import type { SimSnapshot } from '../../../../simulation/guardContext';
import type { OntoBinding } from '../../../../ontological/bindingCodec';

const SUPERS: Record<string, string[]> = {
    NamedElement: [], Classifier: ['NamedElement'], Class: ['Classifier'], StaticClass: ['Class'],
    DataType: ['Classifier'], PrimitiveType: ['DataType'],
    InstanceSpecification: ['NamedElement'], Slot: [], ValueSpecification: [], LiteralInteger: ['ValueSpecification'],
    Property: ['NamedElement'], Operation: ['NamedElement'],
    Viewpoint: ['NamedElement'], DynamicClass: ['NamedElement'], Monitor: ['NamedElement'],
    System: ['NamedElement'], Coherence: ['NamedElement'], Response: [],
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
    simMonitor: 'DynamicClass.monitors',
    simOverlapping: 'Viewpoint.isOverlapping',
    simComplete: 'Viewpoint.isComplete',
    simDcnStep: 'System.step',
    simCoherence: 'Coherence',
    simCoherenceContext: 'Coherence.context',
    simCoherencePointwise: 'Coherence.pointwise',
    simCoherencePattern: 'Coherence.pattern',
    simResponseTrigger: 'Response.trigger',
    simResponseResponse: 'Response.response',
    simResponseBound: 'Response.k',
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
        { when: 'primitive:Integer', create: 'LiteralInteger', field: 'LiteralInteger.value' },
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

export interface PipeOptions {
    /** The value of `System.step` on the root object; `sync` by default, `undefined` leaves it unset. */
    readonly step?: unknown;
    /** Overrides of the invariants of the dynamic classes of `Back`, by name. */
    readonly invariants?: Partial<Record<'Idle' | 'Busy' | 'High', string>>;
}

function pipeModel(o: PipeOptions): Model {
    const m: Model = {};
    const add = (id: string, x: Obj) => { m[id] = x; };
    const push = (id: string, ref: string, ...targets: string[]) => {
        const refs = (m[id].refs ??= {});
        (refs[ref] ??= []).push(...targets);
    };
    const op = (owner: string, ref: string, id: string, name: string, body: readonly string[], pre?: string) => {
        add(id, { meta: 'Operation', name, attrs: { 'Operation.body': [...body], ...(pre ? { 'Operation.pre': pre } : {}) } });
        push(owner, ref, id);
    };
    const viewpoint = (id: string, overlapping: boolean) => {
        add(id, { meta: 'Viewpoint', name: id, attrs: { 'Viewpoint.isOverlapping': overlapping, 'Viewpoint.isComplete': true } });
        push('Pipe', 'StaticClass.viewpoints', id);
    };
    const dyn = (vp: string, id: string, inv: string) => {
        const own = (o.invariants as Record<string, string | undefined> | undefined)?.[id];
        add(id, { meta: 'DynamicClass', name: id, attrs: { 'DynamicClass.invariant': own ?? inv } });
        push(vp, 'Viewpoint.classes', id);
    };
    const monitor = (dc: string, id: string, name: string, body: string[]) => {
        add(id, { meta: 'Monitor', name, attrs: { 'Monitor.body': body } });
        push(dc, 'DynamicClass.monitors', id);
    };

    add('sys', { meta: 'System', name: 'sys', attrs: o.step === undefined ? {} : { 'System.step': o.step } });
    add('Integer', { meta: 'PrimitiveType', name: 'Integer' });
    add('Pipe', { meta: 'StaticClass', name: 'Pipe', attrs: { 'Classifier.isAbstract': false } });
    for (const s of ['s0', 's1', 's2']) {
        add(`p_${s}`, { meta: 'Property', name: s, refs: { 'TypedElement.type': ['Integer'] }, attrs: { 'Property.rangeMin': 0, 'Property.rangeMax': 3 } });
        push('Pipe', 'Class.ownedAttributes', `p_${s}`);
    }
    op('Pipe', 'Class.ownedOperations', 'op_feed', 'feed', ['self.s0 := self.s0 + 1'], 'self.s0 < 3');
    op('Pipe', 'Class.ownedOperations', 'op_drop', 'drop', ['self.s0 := 0']);
    viewpoint('Front', false);
    dyn('Front', 'Open', 'self.s0 >= 0');
    monitor('Open', 'mon_shift1', 'shift1', ['self.s1 := self.s0']);
    viewpoint('Back', true);
    dyn('Back', 'Idle', 'self.s1 == 0');
    monitor('Idle', 'mon_clear', 'clear', ['self.s2 := 0']);
    dyn('Back', 'Busy', 'self.s1 > 0');
    monitor('Busy', 'mon_shift2', 'shift2', ['self.s2 := self.s1']);
    dyn('Back', 'High', 'self.s1 == 3 and self.s0 == 0');
    monitor('High', 'mon_cap', 'cap', ['self.s2 := 0']);

    add('resp1', { meta: 'Response', attrs: { 'Response.trigger': 'self.s1 == 3', 'Response.response': 'self.s2 == 3', 'Response.k': 1 } });
    add('coh1', {
        meta: 'Coherence', name: 'drained',
        refs: { 'Coherence.context': ['Pipe'], 'Coherence.pattern': ['resp1'] },
        attrs: { 'Coherence.pointwise': 'self.s2 <= self.s1' },
    });

    add('pipe', { meta: 'InstanceSpecification', name: 'pipe', refs: { 'InstanceSpecification.classifier': ['Pipe'] } });
    for (const s of ['s0', 's1', 's2']) {
        add(`s_${s}_v0`, { meta: 'LiteralInteger', attrs: { 'LiteralInteger.value': 0 } });
        add(`s_${s}`, { meta: 'Slot', refs: { 'Slot.definingFeature': [`p_${s}`], 'Slot.values': [`s_${s}_v0`] } });
        push('pipe', 'InstanceSpecification.slots', `s_${s}`);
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

function snapshotOf(m: Model): SimSnapshot {
    const instances = Object.entries(m).map(([id, x]) => ({ __type: 'Object', id, name: x.name ?? id, metaclass: x.meta }));
    const globals: Record<string, JjelValue> = { instances };
    for (const h of instances) if (m[h.id].name) globals[h.name] = h;
    return freezeSnapshot(globals, { id: 'pipes', name: 'Pipes' });
}

export interface PipeRun {
    readonly step: DcnStepModel;
    readonly snapshot: SimSnapshot;
    readonly coherence: DcnCompiledCoherence;
    /** The transition id of `element` (an operation or a monitor id of the model) on `pipe`. */
    readonly idOf: (element: string) => string;
}

/** The pipe as a DCN run, read as the app's run reads it (`readDcnStep` reads the step mode on `sys`). */
export function loadPipeRun(o: PipeOptions = { step: 'sync' }): PipeRun {
    const m = pipeModel(o);
    const view = viewOf(m);
    const input: DcnCompileInput = { modelId: 'pipes', stc: STC, binding: BINDING, view, features: FEATURES };
    const compiled = compileDcn(input);
    const model = readDcnModel(input, compiled, { upper: UPPER });
    const step = readDcnStep(input, model);
    const snapshot = snapshotOf(m);
    const coherence = compileDcnCoherence({ constraints: dcnCoherenceFromRoles(STC, view).constraints, model, view, binding: BINDING, snapshot });
    const idOf = (element: string): string => {
        const e = [...compiled.entries.values()].find(x => x.instance === 'pipe' && x.element === element);
        if (!e) throw new Error(`pipe.${element}: no transition`);
        return e.id;
    };
    return { step, snapshot, coherence, idOf };
}
