/**
 * The host builtins of `dcn_to_esm` (slice e4, P-2026-11-30-2200; R-DCN-55, R-DCN-56).
 *
 * Turns a plan of `planDcnToEsm` into the map `new JjtlExecutor(ast, { hostBuiltins })`
 * accepts (SPEC §7.2, "Host builtins"): functions the rules of `dcn_to_esm.jjtl` call to
 * enumerate what the planner decided. Every value is a fresh JjEL record of strings,
 * lists and nulls: no store handle, no planner object, reaches the target.
 *
 *   esmMachines(objectId)          the machines of an object, in plan order; [] for an id that owns none
 *   esmStates(machine)             the states of a machine
 *   esmState(machine, state)       one state
 *   esmTransitions(machine, state) the transitions leaving a state
 *   esmEvents()                    every event
 *   esmEvent(event)                one event
 *   esmVariables()                 every variable
 *   esmTranslateMap(machine)       the substitution `translate(term, map)` takes (R-DCN-56)
 *
 * A state's `kind` is the target class: `Halting` for an unclassified or ambiguous state,
 * `Initial` for the planner's initial state, `State` otherwise. Its `classes` are the class
 * names joined by `_` (the GeneratedESM fixture's `State.classes`), `''` for none.
 *
 * A product machine (R-DCN-72) adds `pairs` to its record, one `{ object, objectId, viewpoint }`
 * per (object, viewpoint) it owns, and `parts` to each of its states' records, the state seen from
 * each pair: `{ object, objectId, viewpoint, state, classes, halting }`, `classes` joined as above.
 * A single machine's records carry neither field: they are those of the plan before R-DCN-72.
 *
 * `subjectId` is the DCN element the generated element is traced back to, the first argument
 * of the rule that creates it: for a transition, the operation or monitor of its DCN entry
 * (`options.entryElements`, from `compileDcn`'s entries), else the machine's object; for an
 * event of an operation, the same element as its first transition; for `tick`, `null` (the
 * `.jjtl` takes the model root). Guards and effects stay in the source vocabulary: the `.jjtl`
 * translates them, one `translate` per binding.
 *
 * A machine or state name the plan does not hold is an error: the builtin throws and the run
 * stops, located, as any builtin failure does (R-FA-11).
 */

import { createFunction } from '../../jjel';
import type { JjelFunction, JjelValue } from '../../jjel';
import type { EsmPlan, EsmPlanMachine, EsmPlanState, EsmPlanTransition } from './dcnToEsm';

export interface DcnToEsmBuiltinsOptions {
    /** A DCN entry id to the id of the operation or monitor it fires (`DcnEntry.element`). */
    readonly entryElements?: ReadonlyMap<string, string>;
}

/** The names `dcnToEsmBuiltins` registers, in the order of the header. */
export const DCN_TO_ESM_BUILTINS = [
    'esmMachines', 'esmStates', 'esmState', 'esmTransitions', 'esmEvents', 'esmEvent', 'esmVariables', 'esmTranslateMap',
] as const;

export type DcnToEsmBuiltinName = typeof DCN_TO_ESM_BUILTINS[number];

export function dcnToEsmBuiltins(
    plan: EsmPlan, options: DcnToEsmBuiltinsOptions = {},
): Record<DcnToEsmBuiltinName, JjelFunction> {
    const machineByName = new Map(plan.machines.map(m => [m.name, m] as const));
    const objectIdByName = new Map(plan.machines.map(m => [m.object, m.objectId] as const));

    const machineOf = (name: JjelValue): EsmPlanMachine => {
        const m = typeof name === 'string' ? machineByName.get(name) : undefined;
        if (m === undefined) throw new Error(`no planned machine ${JSON.stringify(name)}`);
        return m;
    };
    const stateOf = (m: EsmPlanMachine, name: JjelValue): EsmPlanState => {
        const s = m.states.find(x => x.name === name);
        if (s === undefined) throw new Error(`machine ${m.name} has no planned state ${JSON.stringify(name)}`);
        return s;
    };

    const machineRecord = (m: EsmPlanMachine): JjelValue => ({
        name: m.name, object: m.object, objectId: m.objectId, viewpoint: m.viewpoint, initial: m.initial,
        ...(m.pairs ? { pairs: m.pairs.map(p => ({ object: p.object, objectId: p.objectId, viewpoint: p.viewpoint })) } : {}),
    });
    /** The objectId of a part of a product state: that of the machine's pair with its object and viewpoint. */
    const partObjectId = (m: EsmPlanMachine, object: string, viewpoint: string | null): string =>
        m.pairs?.find(p => p.object === object && p.viewpoint === viewpoint)?.objectId ?? m.objectId;
    const stateRecord = (m: EsmPlanMachine, s: EsmPlanState): JjelValue => ({
        machine: m.name, name: s.name, classes: s.classes.join('_'), halting: s.halting,
        kind: s.halting !== null ? 'Halting' : s.name === m.initial ? 'Initial' : 'State',
        ...(s.parts ? {
            parts: s.parts.map(x => ({
                object: x.object, objectId: partObjectId(m, x.object, x.viewpoint), viewpoint: x.viewpoint,
                state: x.state, classes: x.classes.join('_'), halting: x.halting,
            })),
        } : {}),
    });
    const elementOf = (t: EsmPlanTransition): string | null => options.entryElements?.get(t.entry) ?? null;
    const transitionRecord = (m: EsmPlanMachine, t: EsmPlanTransition): JjelValue => ({
        machine: m.name, objectId: m.objectId, from: t.from, to: t.to, event: t.event, entry: t.entry, kind: t.kind, element: t.element,
        elementId: elementOf(t), subjectId: elementOf(t) ?? m.objectId, guard: t.guard, effect: [...t.effect],
    });

    /** Event name to the element its first transition fires, `null` for `tick`. */
    const eventSubject = new Map<string, string | null>();
    for (const m of plan.machines) {
        for (const t of m.transitions) {
            if (!eventSubject.has(t.event)) eventSubject.set(t.event, t.kind === 'tick' ? null : elementOf(t) ?? m.objectId);
        }
    }
    const eventRecord = (name: string, kind: string): JjelValue => ({ name, kind, subjectId: eventSubject.get(name) ?? null });

    return {
        esmMachines: createFunction(['objectId'], ([id]) => plan.machines.filter(m => m.objectId === id).map(machineRecord)),
        esmStates: createFunction(['machine'], ([name]) => {
            const m = machineOf(name);
            return m.states.map(s => stateRecord(m, s));
        }),
        esmState: createFunction(['machine', 'state'], ([name, state]) => {
            const m = machineOf(name);
            return stateRecord(m, stateOf(m, state));
        }),
        esmTransitions: createFunction(['machine', 'state'], ([name, state]) => {
            const m = machineOf(name);
            const s = stateOf(m, state);
            return m.transitions.filter(t => t.from === s.name).map(t => transitionRecord(m, t));
        }),
        esmEvents: createFunction([], () => plan.events.map(e => eventRecord(e.name, e.kind))),
        esmEvent: createFunction(['event'], ([name]) => {
            const e = plan.events.find(x => x.name === name);
            if (e === undefined) throw new Error(`no planned event ${JSON.stringify(name)}`);
            return eventRecord(e.name, e.kind);
        }),
        esmVariables: createFunction([], () => plan.variables.map(v => ({
            name: v.name, object: v.object, objectId: objectIdByName.get(v.object) ?? null, feature: v.feature,
            domain: v.domain, initial: v.initial,
        }))),
        esmTranslateMap: createFunction(['machine'], ([name]) => ({ ...machineOf(name).translate })),
    };
}
