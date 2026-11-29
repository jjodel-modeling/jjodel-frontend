/**
 * The halting role (R-SIM-149, P-2026-11-29-0056) and the codec fill-in for late roles (slice S1).
 *
 * Executes the public functions (P11): the step on hand-built nets, the compiler on raw lookups, the profiles
 * and the codec on their own values. The Tank is the probe's of the discovery
 * (docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md §3): locked = Low, unlocked = High, off = the
 * unclassified state; coin fills, push drains; `level` a model global in 0..3. Each test name says which break
 * kills it; the mutation bench is in the commit message.
 */

import { describe, it, expect } from 'vitest';
import { netRunStatus, step, terminated } from '../netStep';
import { compileNet, netStcFromRoles } from '../netCompile';
import { isKindOf } from '../isKindOf';
import { objectReferences, objectSlotValues } from '../objectSlots';
import { roleOverlaps } from '../stcFromRoles';
import { ROLE_IDS, roleDescriptor } from '../roleCatalog';
import type { RoleId } from '../roleCatalog';
import { SYSTEM_PROFILES, systemProfile } from '../simProfiles';
import type { RoleMode, SimProfile } from '../simProfiles';
import { decodeProfile, encodeProfile } from '../profileCodec';
import type {
    ActionOracle, ActionSite, CompiledNet, DerivedOracle, GuardOracle, NetConfiguration, NetModelView, NetStc, NetTransition, SimState, SimValue,
    StateAttributeDecl, StepOutcome,
} from '../netTypes';

const HALTING = 'halting' as RoleId;

// ── the Tank, hand-built ────────────────────────────────────────────────────

const LEVEL: StateAttributeDecl = { name: 'level', metaclass: null, space: 'semantic', domain: { kind: 'range', min: 0, max: 3 }, initial: 0 };

function tr(id: string, pre: string[], post: string[], triggers: string[], x: Partial<NetTransition> = {}): NetTransition {
    return {
        id, origin: [id],
        preset: pre.map(place => ({ place, weight: 1 })), postset: post.map(place => ({ place, weight: 1 })),
        inhibitors: [], triggers, guardSites: [id], elseOf: null,
        actionSites: [{ element: id, role: 'transition' }],
        ...x,
    };
}

/** tc locked→locked, tp locked→unlocked, ts unlocked→off on coin; tu unlocked→locked on push. */
const TANK_TRANSITIONS: NetTransition[] = [
    tr('tc', ['locked'], ['locked'], ['coin']),
    tr('tp', ['locked'], ['unlocked'], ['coin']),
    tr('ts', ['unlocked'], ['off'], ['coin']),
    tr('tu', ['unlocked'], ['locked'], ['push']),
];

function tankNet(o: { halting?: string[] | null; final?: string[] | null; transitions?: NetTransition[]; marking?: Record<string, number> } = {}): CompiledNet {
    const transitions = o.transitions ?? TANK_TRANSITIONS;
    const places = new Set<string>();
    for (const t of transitions) for (const a of [...t.preset, ...t.postset]) places.add(a.place);
    return {
        modelId: 'M', places, transitions, bound: 1,
        final: o.final === undefined ? new Set(['off']) : o.final === null ? null : new Set(o.final),
        halting: o.halting === undefined ? new Set(['off']) : o.halting === null ? null : new Set(o.halting),
        hasEventRole: true, attributes: [LEVEL], declared: new Map([['M', new Map([['level', LEVEL]])]]),
        initial: {
            marking: new Map(Object.entries(o.marking ?? { locked: 1 })),
            attrs: new Map([['M', new Map<string, SimValue>([['level', 0]])]]),
            presentation: new Map(),
        },
        defects: [],
    };
}

const levelOf = (s: SimState): SimValue | undefined => s.attrs.get('M')?.get('level');

/** The guards of the probe: `model.[level] + 1 <= 1` (tc), `== 2` (tp), `== 3` (ts); tu always. */
const GUARDS: GuardOracle = (site, _event, access) => {
    const level = access.read('M', 'level') as number;
    const ok = site === 'tc' ? level + 1 <= 1 : site === 'tp' ? level + 1 === 2 : site === 'ts' ? level + 1 === 3 : true;
    return ok ? { kind: 'true' } : { kind: 'false' };
};

/** The effects: `model.[level] := model.[level] ± 1`; `over` replaces the value written by a transition. */
function actionsWith(over: Partial<Record<string, SimValue>> = {}): ActionOracle {
    return (site: ActionSite, _event, access) => {
        const level = access.read('M', 'level') as number;
        const value = site.element in over ? over[site.element] as SimValue : site.element === 'tu' ? level - 1 : level + 1;
        return { kind: 'ok', assignments: [{ element: 'M', attr: 'level', value }] };
    };
}
const ACTIONS = actionsWith();

/** The step's own candidate set, read from an inadmissible probe: a selector no transition has. */
function candidatesOf(net: CompiledNet, cfg: NetConfiguration): readonly string[] {
    return step(net, cfg, '\u0000none', GUARDS, ACTIONS).label.candidates;
}

/** A path from σ0, the first candidate chosen at each press: every outcome and the σ before it; a halt ends it. */
function runPath(net: CompiledNet, path: string[], actions: ActionOracle = ACTIONS, derived?: DerivedOracle) {
    let cfg: NetConfiguration = { state: net.initial, event: null };
    const outcomes: StepOutcome[] = [];
    const before: SimState[] = [];
    for (const event of path) {
        const at: NetConfiguration = { state: cfg.state, event };
        before.push(cfg.state);
        const out = step(net, at, candidatesOf(net, at)[0] ?? null, GUARDS, actions, derived);
        if (out.kind === 'inadmissible') throw new Error(`inadmissible at ${event}`);
        outcomes.push(out);
        cfg = out.next;
        if (out.kind === 'halted') break;
    }
    return { outcomes, before, cfg };
}

const PATH = ['coin', 'coin', 'push', 'coin', 'coin', 'coin'];

describe('R-SIM-149: a step whose post-marking marks a halting place halts, σ kept', () => {
    it('the Tank: steps 1-4 fire, step 5 halts with reason halting on off, level kept at 2, status Halted (mutant: σ′ kept)', () => {
        const net = tankNet();
        const { outcomes, before } = runPath(net, PATH);
        expect(outcomes.map(o => o.kind)).toEqual(['fired', 'fired', 'fired', 'fired', 'halted']);
        expect(outcomes.slice(0, 4).map(o => (o.kind === 'fired' ? levelOf(o.next.state) : null))).toEqual([1, 2, 1, 2]);
        const halt = outcomes[4];
        if (halt.kind !== 'halted') throw new Error('not halted');
        expect(halt.reason).toEqual({ kind: 'halting', place: 'off' });
        expect(halt.label.selector).toBe('ts');
        // σ and the marking as before the step: level 2, unlocked marked, off not
        expect(halt.next.state).toBe(before[4]);
        expect(levelOf(halt.next.state)).toBe(2);
        expect([...halt.next.state.marking]).toEqual([['unlocked', 1]]);
        expect(halt.next.event).toBeNull();
        // nothing consumed, produced or assigned
        expect(halt.label.consumed).toEqual([]);
        expect(halt.label.produced).toEqual([]);
        expect(halt.label.assignments).toEqual([]);
        expect(netRunStatus(net, halt.next, ['coin', 'push'], GUARDS, halt.reason)).toBe('Halted');
    });

    it('control: without the role step 5 fires into off with level 3 and the run is Terminated (mutant: the check ignores a null set)', () => {
        const net = tankNet({ halting: null });
        const { outcomes, cfg } = runPath(net, PATH.slice(0, 5));
        expect(outcomes.map(o => o.kind)).toEqual(['fired', 'fired', 'fired', 'fired', 'fired']);
        expect(levelOf(cfg.state)).toBe(3);
        expect(terminated(net, cfg.state)).toBe(true);
        expect(netRunStatus(net, cfg, ['coin', 'push'], GUARDS, null)).toBe('Terminated');
        // and a net with no `halting` field at all reads as the role unset
        const { halting: _h, ...bare } = tankNet();
        expect(runPath(bare as CompiledNet, PATH.slice(0, 5)).outcomes[4].kind).toBe('fired');
    });

    it('the check follows the domain halt: a firing into off that also leaves the domain halts domain (mutant: the check before the domain halt)', () => {
        const net = tankNet();
        const last = runPath(net, PATH.slice(0, 5), actionsWith({ ts: 4 })).outcomes[4];
        expect(last.kind === 'halted' && last.reason.kind).toBe('domain');
        // control: with an in-domain value the same step halts on the halting place
        const ok = runPath(net, PATH.slice(0, 5)).outcomes[4];
        expect(ok.kind === 'halted' && ok.reason.kind).toBe('halting');
    });

    it('the check follows the derived halt: a semantic derived failure on σ′ wins (mutant: the check before the derived block)', () => {
        const net = tankNet();
        const failing: DerivedOracle = state => ({
            derived: { attrs: new Map(), presentation: new Map() },
            failures: state.marking.has('off') ? [{ element: 'M', attr: 'x', space: 'semantic', detail: 'boom' }] : [],
        });
        const last = runPath(net, PATH.slice(0, 5), ACTIONS, failing).outcomes[4];
        expect(last.kind === 'halted' && last.reason.kind).toBe('derived');
    });

    it('the check follows the unsafe halt: a firing that puts two tokens on off with k = 1 halts unsafe (mutant: the check before the unsafe test)', () => {
        const t = tr('tx', ['a'], [], [], { postset: [{ place: 'off', weight: 2 }], guardSites: [], actionSites: [] });
        const net = tankNet({ transitions: [t], marking: { a: 1 }, final: null });
        const out = step(net, { state: net.initial, event: null }, 'tx', GUARDS, ACTIONS);
        expect(out.kind === 'halted' && out.reason.kind).toBe('unsafe');
    });

    it('a firing that marks a halting place and another place is refused whole: nothing of the fork lands (mutant: a partial marking)', () => {
        const fork = tr('tf', ['a'], ['off', 'b'], [], { guardSites: [], actionSites: [] });
        const net = tankNet({ transitions: [fork], marking: { a: 1 }, final: null });
        const out = step(net, { state: net.initial, event: null }, 'tf', GUARDS, ACTIONS);
        if (out.kind !== 'halted') throw new Error(out.kind);
        expect(out.reason).toEqual({ kind: 'halting', place: 'off' });
        expect([...out.next.state.marking]).toEqual([['a', 1]]);
        // control: a firing into b alone fires
        const plain = tankNet({ transitions: [tr('tb', ['a'], ['b'], [], { guardSites: [], actionSites: [] })], marking: { a: 1 }, final: null });
        expect(step(plain, { state: plain.initial, event: null }, 'tb', GUARDS, ACTIONS).kind).toBe('fired');
    });

    it('a halting place marked in σ0: Reset is not Halted, and the first step that leaves it marked halts', () => {
        const net = tankNet({ marking: { locked: 1, off: 1 }, final: null });
        expect(netRunStatus(net, { state: net.initial, event: null }, ['coin', 'push'], GUARDS, null)).toBe('Running');
        const out = step(net, { state: net.initial, event: 'coin' }, 'tc', GUARDS, ACTIONS);
        expect(out.kind === 'halted' && out.reason).toEqual({ kind: 'halting', place: 'off' });
    });

    it('discard and quiescence do not fire: no halt, even with a halting place marked (mutant: the check on every outcome)', () => {
        const net = tankNet({ marking: { off: 1 }, final: null });
        expect(step(net, { state: net.initial, event: 'coin' }, null, GUARDS, ACTIONS).kind).toBe('discard');
        expect(step(net, { state: net.initial, event: null }, null, GUARDS, ACTIONS).kind).toBe('quiescence');
    });
});

// ── the compiler ────────────────────────────────────────────────────────────

interface Spec {
    classes: Record<string, string[]>;
    objects: Record<string, { cls: string; slots?: Record<string, unknown[]> }>;
}

function buildLookup(spec: Spec): Record<string, any> {
    const lookup: Record<string, any> = {};
    for (const [c, ext] of Object.entries(spec.classes)) lookup[c] = { className: 'DClass', extends: ext };
    for (const [id, o] of Object.entries(spec.objects)) {
        const features: string[] = [];
        for (const [f, values] of Object.entries(o.slots ?? {})) {
            const vid = `v_${id}_${f}`;
            features.push(vid);
            lookup[vid] = { className: 'DValue', instanceof: f, values };
        }
        lookup[id] = { className: 'DObject', instanceof: o.cls, features };
    }
    return lookup;
}

function rawView(lookup: Record<string, any>): NetModelView {
    return {
        exists: id => !!lookup[id],
        isInstanceOf: (id, classId) => isKindOf(lookup, id, classId),
        outgoingTransitions: () => [],
        transitionTarget: () => null,
        references: (o, f) => objectReferences(lookup, o, f),
        values: (o, f) => objectSlotValues(lookup, o, f),
    };
}

const CF: NetStc = { shape: 'control-flow', bound: 1, initial: 'C_Init', ownedTransitions: 'R_out', nextState: 'R_next' };
const CLASSES = { C_Node: [], C_Init: ['C_Node'], C_End: ['C_Node'], C_Halt: ['C_Node'], C_SubHalt: ['C_Halt'], C_Tr: [] };

function compile(stc: NetStc, spec: Spec) {
    return compileNet(stc, rawView(buildLookup(spec)), 'M', Object.keys(spec.objects));
}

describe('R-SIM-149: the compiler reads the halting role', () => {
    it('simHalting reaches the STC as halting, optional (mutant: the ROLE_KEYS pair dropped)', () => {
        const cf = { simInitial: 'C_Init', simOwnedTransitions: 'R_out', simNextState: 'R_next' };
        expect(netStcFromRoles({ ...cf, simHalting: 'C_Halt' })?.halting).toBe('C_Halt');
        expect(netStcFromRoles(cf)).not.toHaveProperty('halting');
    });

    it('the halting places are the kind-of places of simHalting, apart from F, null without the role (mutant: exact class instead of kind-of)', () => {
        const spec: Spec = {
            classes: CLASSES,
            objects: { A: { cls: 'C_Init' }, H: { cls: 'C_Halt' }, S: { cls: 'C_SubHalt' }, E: { cls: 'C_End' } },
        };
        const net = compile({ ...CF, terminal: 'C_End', halting: 'C_Halt' }, spec);
        expect([...net.halting!].sort()).toEqual(['H', 'S']);
        expect([...net.final!]).toEqual(['E']);
        expect(net.declarationDefects ?? []).toEqual([]);
        expect(compile({ ...CF, terminal: 'C_End' }, spec).halting).toBeNull();
    });

    it('a halting place marked in σ0 is the declaration defect halting-initial; σ0 keeps it marked (mutant: no defect, or the token dropped)', () => {
        const spec: Spec = { classes: { ...CLASSES, C_InitHalt: ['C_Init', 'C_Halt'] }, objects: { A: { cls: 'C_InitHalt' }, B: { cls: 'C_Init' } } };
        const net = compile({ ...CF, halting: 'C_Halt' }, spec);
        expect(net.declarationDefects).toEqual([
            { index: null, name: null, code: 'halting-initial', message: 'a halting state marked at Reset', element: 'A' },
        ]);
        expect(net.initial.marking.get('A')).toBe(1);
        // control: without the role, no defect
        expect(compile(CF, spec).declarationDefects ?? []).toEqual([]);
    });

    it('the halting role shares the node sort with Terminal, Accepting and Activity final: no overlap; with the transition sort it overlaps', () => {
        const lookup = buildLookup({ classes: CLASSES, objects: {} });
        for (const key of ['simTerminal', 'simAccepting', 'simActivityFinal']) {
            expect(roleOverlaps(lookup, { simNode: 'C_Node', simHalting: 'C_Halt', [key]: 'C_Halt' }, [])).toBeNull();
        }
        expect(roleOverlaps(lookup, { simTransition: 'C_Halt', simHalting: 'C_Halt' }, [])).toEqual({ classId: 'C_Halt', sorts: ['node', 'transition'] });
    });
});

// ── catalog and profiles ────────────────────────────────────────────────────

describe('R-SIM-149: the role in the catalog and the profiles', () => {
    it('halting is a class role of the general group, key simHalting, depending on Node', () => {
        expect(ROLE_IDS).toContain(HALTING);
        const d = roleDescriptor(HALTING);
        expect([d.group, d.key, d.kind, d.dependsOn]).toEqual(['general', 'simHalting', 'class', ['node']]);
    });

    it('edit in Extended state machine, off in every other system profile (mutant: the role on in another profile)', () => {
        expect(systemProfile('extendedStateMachine')!.modes[HALTING]).toEqual({ mode: 'edit' });
        for (const p of SYSTEM_PROFILES.filter(p => p.id !== 'extendedStateMachine')) expect(p.modes[HALTING]?.mode, p.id).toBe('off');
    });
});

// ── S1: the codec fill-in for late roles ────────────────────────────────────

/** A user copy of a system profile, its keys in the order `decodeProfile` writes them. */
function userCopy(id: string, modes: Partial<Record<RoleId, RoleMode>> = {}): SimProfile {
    const base = systemProfile(id)!;
    return {
        id: `u-${id}`, name: `Mine ${id}`, system: false, basedOn: base.id as SimProfile['basedOn'], shape: base.shape,
        modes: { ...base.modes, ...modes }, params: base.params, constraints: base.constraints, addedRequired: base.addedRequired,
    };
}

/** The JSON a profile had when it was saved before the halting role: the same string without the key. */
function storedBefore(profile: SimProfile): string {
    const raw = JSON.parse(encodeProfile(profile));
    delete raw.modes.halting;
    return JSON.stringify(raw);
}

describe('S1: a stored user profile without a late role decodes it off and re-encodes byte-identical', () => {
    for (const id of ['extendedStateMachine', 'stateMachine', 'petri', 'flowchart', 'dynamicClassification']) {
        it(`${id}: halting missing → off, encode(decode(old)) === old (mutant: no fill-in, or the fill-in not stripped)`, () => {
            const old = storedBefore(userCopy(id));
            expect(old).not.toContain('"halting"');
            const decoded = decodeProfile(old);
            expect(decoded).not.toBeNull();
            expect(decoded!.modes[HALTING].mode).toBe('off');
            expect(encodeProfile(decoded!)).toBe(old);
        });
    }

    it('a halting mode stored explicitly is kept, an off with another reason included (mutant: every off stripped)', () => {
        const edit = encodeProfile(userCopy('stateMachine', { [HALTING]: { mode: 'edit' } }));
        expect(decodeProfile(edit)!.modes[HALTING]).toEqual({ mode: 'edit' });
        expect(encodeProfile(decodeProfile(edit)!)).toBe(edit);
        const off = encodeProfile(userCopy('extendedStateMachine', { [HALTING]: { mode: 'off', reason: 'Not wanted' } }));
        expect(off).toContain('"halting"');
        expect(encodeProfile(decodeProfile(off)!)).toBe(off);
    });

    it('control: a stored profile missing a role that is not late does not decode', () => {
        const raw = JSON.parse(encodeProfile(userCopy('stateMachine')));
        delete raw.modes.guard;
        expect(decodeProfile(JSON.stringify(raw))).toBeNull();
    });

    it('the earlier fill-ins still hold: DCN_OFF left out of a control-flow profile, COHERENCE_OFF filled in a dcn one', () => {
        const cf = JSON.parse(encodeProfile(userCopy('stateMachine')));
        expect(Object.keys(cf.modes)).not.toContain('staticClass');
        expect(decodeProfile(JSON.stringify(cf))!.modes.staticClass.mode).toBe('off');
        const dcn = JSON.parse(encodeProfile(userCopy('dynamicClassification')));
        delete dcn.modes.coherence;
        const old = JSON.stringify(dcn);
        expect(decodeProfile(old)!.modes.coherence.mode).toBe('off');
        expect(encodeProfile(decodeProfile(old)!)).toBe(old);
    });
});
