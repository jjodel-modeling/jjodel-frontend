/**
 * profileCodec — the `simProfile` key of the M2 bag (R-SIM-55).
 *
 * The value is the id of a system profile, or the JSON of a user profile. A bag
 * without the key gets a «Custom» profile rebuilt from the role keys it holds:
 * no migration, no VersionFixer step, as for `simSource` (R-SIM-10). The shape
 * comes from `simArc` (R-SIM-31(4)).
 *
 * The dcn group (P-2026-11-07-0941) came after user profiles were stored. A
 * control-flow or Petri profile holds its roles as `DCN_OFF`: the decoder fills
 * them in when they are missing and the encoder leaves them out, so a profile
 * stored before the group re-encodes to the same string. The coherence roles
 * (P-2026-11-09-0124) came after dcn user profiles were stored: one without them
 * holds them as `COHERENCE_OFF`, filled and left out the same way. The halting
 * role (R-SIM-149, P-2026-11-29-0056) came after both: a profile of any shape
 * without it holds it as `HALTING_OFF`. The variable roles (R-SIM-148,
 * P-2026-11-29-0858) came after them all, `VARIABLE_OFF` in any shape. The four are one declared table of late
 * roles (`LATE_ROLES`): a role a stored profile may lack, and the `off` it then
 * holds; a missing late role decodes to that `off`, and the encoder leaves out a
 * mode equal to it, so old JSON round-trips byte-identical.
 *
 * Pure: nothing here reads or writes the store.
 */

import { ROLE_CATALOG, ROLE_IDS, roleDescriptor } from './roleCatalog';
import type { RoleId } from './roleCatalog';
import {
    CONTROL_FLOW_DERIVED, DCN_OFF, EVENT_FROM_TRIGGER, OTHER_SHAPE_GROUP, closureRoles, isSystemProfileId, systemProfile,
} from './simProfiles';
import type { ProfileConstraint, ProfileShape, RoleMode, SimProfile } from './simProfiles';

const SHAPES: readonly string[] = ['controlFlow', 'petri', 'dcn', 'opsem'] satisfies ProfileShape[];
const CONSTRAINTS: readonly string[] = ['noEpsilon', 'deterministic', 'singleToken'] satisfies ProfileConstraint[];

const COHERENCE_ROLES: ReadonlySet<RoleId> = new Set<RoleId>([
    'coherence', 'coherenceContext', 'coherencePointwise', 'coherencePattern',
    'persistenceCondition', 'persistenceBound', 'responseTrigger', 'responseResponse', 'responseBound',
]);

const COHERENCE_OFF: Extract<RoleMode, { mode: 'off' }> = { mode: 'off', reason: 'Off in a profile saved before coherence constraints' };

const HALTING_OFF: Extract<RoleMode, { mode: 'off' }> = { mode: 'off', reason: 'Off in a profile saved before the halting role' };

const VARIABLE_ROLES: ReadonlySet<RoleId> = new Set<RoleId>(['variable', 'variableDomain', 'variableInitial']);

const VARIABLE_OFF: Extract<RoleMode, { mode: 'off' }> = { mode: 'off', reason: 'Off in a profile saved before the variable roles' };

const DCN_STEP_OFF: Extract<RoleMode, { mode: 'off' }> = { mode: 'off', reason: 'Off in a profile saved before the step mode role' };

/** A role that came after user profiles were stored: the profiles it applies to, and the `off` they hold it as. */
interface LateRole {
    readonly applies: (shape: unknown, role: RoleId) => boolean;
    readonly off: Extract<RoleMode, { mode: 'off' }>;
}

/**
 * The late roles, in the order they came: the dcn group under a shape that hides it, the coherence roles of a dcn
 * profile, the halting role of any profile, the variable roles of any profile, the step mode role of a dcn profile
 * (R-DCN-63). At most one applies to a role.
 */
const LATE_ROLES: readonly LateRole[] = [
    { applies: (shape, role) => shape !== 'dcn' && roleDescriptor(role).group === 'dcn', off: DCN_OFF },
    { applies: (shape, role) => shape === 'dcn' && COHERENCE_ROLES.has(role), off: COHERENCE_OFF },
    { applies: (_shape, role) => role === 'halting', off: HALTING_OFF },
    { applies: (_shape, role) => VARIABLE_ROLES.has(role), off: VARIABLE_OFF },
    { applies: (shape, role) => shape === 'dcn' && role === 'dcnStep', off: DCN_STEP_OFF },
];

/** The `off` a profile of `shape` holds `role` as when it was stored before the role, `null` when the role is not late for it. */
function lateOff(shape: unknown, role: RoleId): Extract<RoleMode, { mode: 'off' }> | null {
    return LATE_ROLES.find(l => l.applies(shape, role))?.off ?? null;
}

/** A late role holding exactly its fill-in, as the decoder writes it: left out by the encoder. */
function isLateOff(shape: unknown, role: RoleId, mode: unknown): boolean {
    const off = lateOff(shape, role);
    if (!off || !isRecord(mode)) return false;
    return mode.mode === off.mode && mode.reason === off.reason && Object.keys(mode).length === 2;
}

/** The `simProfile` value: the id for a system profile, the JSON otherwise, without the late roles holding their fill-in (`LATE_ROLES`). */
export function encodeProfile(profile: SimProfile): string {
    if (profile.system && isSystemProfileId(profile.id)) return profile.id;
    const modes: Partial<Record<RoleId, RoleMode>> = {};
    for (const [r, m] of Object.entries(profile.modes) as Array<[RoleId, RoleMode]>) {
        if (!isLateOff(profile.shape, r, m)) modes[r] = m;
    }
    return JSON.stringify({ ...profile, modes });
}

function isRecord(v: unknown): v is Record<string, unknown> {
    return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isRoleId(v: unknown): v is RoleId {
    return typeof v === 'string' && (ROLE_IDS as readonly string[]).includes(v);
}

function readMode(raw: unknown): RoleMode | null {
    if (!isRecord(raw)) return null;
    switch (raw.mode) {
        case 'edit':
            return { mode: 'edit' };
        case 'off':
            return typeof raw.reason === 'string' ? { mode: 'off', reason: raw.reason } : null;
        case 'derived': {
            const { value, from, note } = raw;
            if (typeof note !== 'string') return null;
            if (value !== undefined && !(typeof value === 'number' && Number.isFinite(value))) return null;
            if (from !== undefined && !isRoleId(from)) return null;
            // The order of RoleMode and of the system rows, so a decoded profile re-encodes to the stored string
            // and an applied user profile is not pending again (P-2026-09-28-0140).
            return {
                mode: 'derived',
                ...(value !== undefined ? { value } : {}),
                ...(from !== undefined ? { from } : {}),
                note,
            };
        }
        default:
            return null;
    }
}

/**
 * The profile a `simProfile` value names, or `null` when the value is not a
 * string, names no system profile and is not the JSON of a well-formed user
 * profile (every role with a mode, known shape, constraints and roles). A
 * well-formed profile can still have defects: that is `validateProfile`'s job.
 * Fields a profile does not have are dropped. Never throws.
 */
export function decodeProfile(value: unknown): SimProfile | null {
    if (typeof value !== 'string' || value === '') return null;
    if (isSystemProfileId(value)) return systemProfile(value) ?? null;
    let raw: unknown;
    try {
        raw = JSON.parse(value);
    } catch {
        return null;
    }
    if (!isRecord(raw)) return null;
    const { id, name, system, basedOn, shape, modes, params, constraints, addedRequired } = raw;
    if (typeof id !== 'string' || id === '' || typeof name !== 'string' || system !== false) return null;
    if (basedOn !== undefined && !(typeof basedOn === 'string' && isSystemProfileId(basedOn))) return null;
    if (typeof shape !== 'string' || !SHAPES.includes(shape)) return null;
    if (!isRecord(modes)) return null;
    const decoded = {} as Record<RoleId, RoleMode>;
    for (const r of ROLE_IDS) {
        // A profile stored before a late role, or written without its fill-in (`LATE_ROLES`).
        const mode = modes[r] === undefined ? lateOff(shape, r) ?? null : readMode(modes[r]);
        if (!mode) return null;
        decoded[r] = mode;
    }
    if (!isRecord(params) || params.selector !== 'list') return null;
    const bound = params.bound;
    if (typeof bound !== 'number' || !Number.isInteger(bound) || bound < 1) return null;
    if (!Array.isArray(constraints) || !constraints.every(c => typeof c === 'string' && CONSTRAINTS.includes(c))) return null;
    if (!Array.isArray(addedRequired) || !addedRequired.every(isRoleId)) return null;
    return {
        id,
        name,
        system: false,
        ...(basedOn !== undefined ? { basedOn } : {}),
        shape: shape as ProfileShape,
        modes: decoded,
        params: { bound, selector: 'list' },
        constraints: constraints as ProfileConstraint[],
        addedRequired,
    };
}

// ---------------------------------------------------------------------------
// «Custom» from a bag without `simProfile`
// ---------------------------------------------------------------------------

export interface InferredProfile {
    readonly profile: SimProfile;
    /** The role keys set in the bag that the profile does not read, in catalog order. */
    readonly ignoredKeys: readonly string[];
}

const EDIT: RoleMode = { mode: 'edit' };
const NOT_BOUND: RoleMode = { mode: 'off', reason: 'Not bound' };

/** A role value: a non-empty string, the filter of stcFromRoles.ts. */
function isSet(bag: Readonly<Record<string, unknown>>, key: string | null): boolean {
    if (key === null) return false;
    const value = bag[key];
    return typeof value === 'string' && value !== '';
}

/** k from `simBound`: an integer ≥ 1 written as digits, else 1 (as netCompile's default). */
function boundOf(raw: unknown): number {
    const n = typeof raw === 'string' && /^\s*\d+\s*$/.test(raw) ? Number(raw) : NaN;
    return Number.isInteger(n) && n >= 1 ? n : 1;
}

/**
 * The «Custom» profile of a bag without `simProfile`. The shape is Petri when
 * `simArc` is set, control flow otherwise. The closure roles of the shape are
 * `edit`; every other role whose key is set is `edit`; the rest is `off`. In
 * control flow Bound and Initial marking are `edit` when their key is set, and
 * derived as in the system profiles otherwise: the genre is not the shape
 * (R-SIM-56). As in the system profiles, Event is derived from Trigger when
 * Trigger is bound, and in Petri Initial is off. A set key the profile does
 * not read is listed in `ignoredKeys`: a key of the other shape's group or of
 * the dcn group (`DCN_OFF`: «Custom» is never of the dcn shape), Initial in Petri, and a role whose dependency ended up off. The result
 * always validates.
 */
export function inferCustomProfile(bag: Readonly<Record<string, unknown>>): InferredProfile {
    const shape: ProfileShape = isSet(bag, 'simArc') ? 'petri' : 'controlFlow';
    const closure = new Set<RoleId>(closureRoles(shape));
    const hidden = OTHER_SHAPE_GROUP[shape];
    const modes = {} as Record<RoleId, RoleMode>;
    const ignored = new Set<RoleId>();

    for (const d of ROLE_CATALOG) {
        const set = isSet(bag, d.key);
        const derived = shape === 'controlFlow' ? CONTROL_FLOW_DERIVED[d.id] : undefined;
        if (derived) {
            modes[d.id] = set ? EDIT : derived;
        } else if (closure.has(d.id)) {
            modes[d.id] = EDIT;
        } else if (!set) {
            modes[d.id] = NOT_BOUND;
        } else if (d.group === 'dcn') {
            modes[d.id] = DCN_OFF;
            ignored.add(d.id);
        } else if (hidden.includes(d.group)) {
            modes[d.id] = { mode: 'off', reason: shape === 'controlFlow' ? 'Compiled from control flow' : 'Not used by the Petri shape' };
            ignored.add(d.id);
        } else if (shape === 'petri' && d.id === 'initial') {
            modes[d.id] = { mode: 'off', reason: 'Petri shape uses Initial marking' };
            ignored.add(d.id);
        } else {
            modes[d.id] = EDIT;
        }
    }
    if (modes.trigger.mode === 'edit') modes.event = EVENT_FROM_TRIGGER;

    // A role left without a dependency goes off with it, so that the result validates.
    for (let changed = true; changed;) {
        changed = false;
        for (const d of ROLE_CATALOG) {
            if (modes[d.id].mode === 'off') continue;
            const dep = d.dependsOn.find(r => modes[r].mode === 'off');
            if (!dep) continue;
            modes[d.id] = { mode: 'off', reason: `Needs ${roleDescriptor(dep).label}` };
            if (isSet(bag, d.key)) ignored.add(d.id);
            changed = true;
        }
    }

    const profile: SimProfile = {
        id: 'custom',
        name: 'Custom',
        system: false,
        shape,
        modes,
        params: { bound: modes.bound.mode === 'edit' ? boundOf(bag.simBound) : 1, selector: 'list' },
        constraints: [],
        addedRequired: [],
    };
    const ignoredKeys = ROLE_CATALOG.filter(d => ignored.has(d.id) && d.key !== null).map(d => d.key as string);
    return { profile, ignoredKeys };
}
