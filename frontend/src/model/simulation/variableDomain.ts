/**
 * variableDomain — the domain text of a variable instance (R-SIM-148, slice S3 of
 * docs/discovery/discovery_2026-11-28_sim_dcn_esm_roles.md).
 *
 * A `Variable` instance writes its domain as text, encoding (i) of the report
 * §1.2: `boolean`, `m..n` with integers `m <= n`, or `{A, B}` with distinct
 * identifiers. A domain is finite: no `word`, no unbounded range, no real.
 * `parseDomainText` gives the domain in the shape the codec's `domainOf` gives
 * (`stateAttributesCodec.ts`), or a typed failure; `printDomainText` writes the
 * text the board prints, so parse then print is the identity on the accepted
 * forms.
 *
 * `modelGlobals` (slice S4) is the one reader of a model's globals: the
 * decoded records of its bag (R-SIM-94), then each instance of the metaclass
 * bound to the `variable` role (R-SIM-148), in model order. The run, the board,
 * the watches, the State page and the JS codegen target read it.
 *
 * Pure: the lookup is read, never written; JjEL's parser for the initial literal.
 */

import { STATE_RESERVED } from '../../jjel/stateReserved';
import { isKindOf } from './isKindOf';
import { inDomain } from './netStep';
import type { DeclarationDefect, Domain, StateAttributeDecl } from './netTypes';
import { objectSlotValues } from './objectSlots';
import { decodeProfile, inferCustomProfile } from './profileCodec';
import type { RoleId } from './roleCatalog';
import type { SimProfile } from './simProfiles';
import { STATE_ATTRIBUTES_KEY, decodeStateAttributes, parseInitialLiteral } from './stateAttributesCodec';
import type { DecodedStateAttributes } from './stateAttributesCodec';

/**
 * Why a text is not a domain: `empty` (no text), `bounds` (a range whose
 * minimum is above its maximum), `enum` (an enumeration with no literal or a
 * repeated one), `syntax` (anything else: a word, a real, an unbounded range).
 */
export type DomainTextFailure = 'empty' | 'syntax' | 'bounds' | 'enum';

export type DomainTextResult =
    | { readonly ok: true; readonly domain: Domain }
    | { readonly ok: false; readonly reason: DomainTextFailure; readonly message: string };

const RANGE = /^(-?\d+)\s*\.\.\s*(-?\d+)$/;
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
/** Literals JjEL reads as something else than an enumeration literal (`parseInitialLiteral`). */
const NOT_LITERALS = new Set(['true', 'false', 'null']);

const fail = (reason: DomainTextFailure, message: string): DomainTextResult => ({ ok: false, reason, message });

/** The domain the text writes, or why it writes none. */
export function parseDomainText(text: string): DomainTextResult {
    const t = text.trim();
    if (t === '') return fail('empty', 'no domain text');
    if (t === 'boolean') return { ok: true, domain: { kind: 'boolean' } };
    const range = RANGE.exec(t);
    if (range) {
        const min = Number(range[1]);
        const max = Number(range[2]);
        if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max)) return fail('syntax', `bounds of ${t} are not integers`);
        if (min > max) return fail('bounds', `min ${min} > max ${max}`);
        return { ok: true, domain: { kind: 'range', min, max } };
    }
    if (t.startsWith('{') && t.endsWith('}')) {
        const inner = t.slice(1, -1).trim();
        if (inner === '') return fail('enum', 'an enumeration with no literal');
        const literals = inner.split(',').map(l => l.trim());
        for (const l of literals) {
            if (!IDENTIFIER.test(l) || NOT_LITERALS.has(l)) return fail('syntax', l === '' ? 'an empty literal' : `${l} is not an identifier`);
        }
        const repeated = literals.find((l, i) => literals.indexOf(l) !== i);
        if (repeated !== undefined) return fail('enum', `${repeated} repeated`);
        return { ok: true, domain: { kind: 'enum', literals } };
    }
    return fail('syntax', `${t} is not boolean, m..n or {A, B}`);
}

/** The domain as the board prints it: `boolean`, `0..3`, `{A, B}`, `unsigned word`. */
export function printDomainText(domain: Domain): string {
    switch (domain.kind) {
        case 'boolean': return 'boolean';
        case 'range': return `${domain.min}..${domain.max}`;
        case 'enum': return `{${domain.literals.join(', ')}}`;
        case 'word': return `${domain.signed ? 'signed' : 'unsigned'} word`;
    }
}

// ---------------------------------------------------------------------------
// The globals of a model (slice S4)
// ---------------------------------------------------------------------------

type Lookup = Record<string, any>;

/** The profile of a metamodel bag: `simProfile` decoded, else «Custom» from the bag (simRoleStatus.ts `storedProfile`). */
function profileOf(bag: Readonly<Record<string, unknown>>): SimProfile {
    const raw = bag.simProfile;
    const profile = raw === undefined || raw === null || raw === '' ? null : decodeProfile(raw);
    return profile ?? inferCustomProfile(bag).profile;
}

/**
 * The DObjects whose `father` chain reaches the model, in lookup order (simBridge.ts `collectModelObjectIds`,
 * copied: the bridge imports the run singleton and React, and this module is read by the codegen target).
 */
function modelObjectIds(lookup: Lookup, modelId: string): string[] {
    const ids: string[] = [];
    for (const id in lookup) {
        const d = lookup[id];
        if (!d || d.className !== 'DObject') continue;
        let owner: any = d;
        let depth = 0;
        while (owner && owner.className !== 'DModel' && depth++ < 40) {
            const fatherId = typeof owner.father === 'string' ? owner.father : null;
            owner = fatherId ? lookup[fatherId] : null;
        }
        if (owner?.id === modelId) ids.push(id);
    }
    return ids;
}

/** The value of a role key the profile reads: a non-empty string, `undefined` when unset or off (R-SIM-78). */
function roleKey(bag: Readonly<Record<string, unknown>>, profile: SimProfile, role: RoleId, key: string): string | undefined {
    const value = bag[key];
    return profile.modes[role].mode !== 'off' && typeof value === 'string' && value !== '' ? value : undefined;
}

/** The first value of a slot as text, `''` for none. */
function slotText(lookup: Lookup, id: string, feature: string | undefined): string {
    if (feature === undefined) return '';
    const v = objectSlotValues(lookup, id, feature)[0];
    return v === undefined || v === null ? '' : String(v);
}

/** One variable instance: its global, or the first thing wrong with it, named by the instance (R-SIM-68). */
function variableOf(lookup: Lookup, id: string, domainFeature: string | undefined, initialFeature: string | undefined): StateAttributeDecl | DeclarationDefect {
    const raw = lookup[id]?.name;
    const name = typeof raw === 'string' && raw.trim() !== '' ? raw : null;
    const defect = (code: DeclarationDefect['code'], message: string): DeclarationDefect => ({ index: null, name, code, message, element: id });
    if (name === null) return defect('record', 'a variable with no name');
    if (STATE_RESERVED.readOnlyAttributes.includes(name)) return defect('reserved', 'reserved name');
    const parsed = parseDomainText(slotText(lookup, id, domainFeature));
    if (!parsed.ok) {
        return parsed.reason === 'empty' ? defect('no-domain', 'a variable with no domain')
            : defect(parsed.reason === 'bounds' ? 'bounds' : 'record', parsed.message);
    }
    const text = slotText(lookup, id, initialFeature);
    if (text.trim() === '') return defect('initial', 'no initial');
    const initial = parseInitialLiteral(text);
    if (initial === null) return defect('initial', `initial ${text} not a JjEL literal`);
    if (!inDomain(initial, parsed.domain)) return defect('initial', `initial ${String(initial)} outside ${printDomainText(parsed.domain)}`);
    return { name, metaclass: null, space: 'semantic', domain: parsed.domain, initial, variable: id };
}

/**
 * The globals of the model `modelId` (R-SIM-94, R-SIM-148): the decoded records of its own `simStateAttributes`,
 * then each instance of the `variable` metaclass in model order, a global of the instance's name, domain and
 * initial. `configRaw` is the metamodel's raw bag: when its profile turns `stateAttributes` off, both are dropped
 * (simBridge.ts `modelRunBag`); when it turns a variable role off, its key is not read. A malformed instance is a
 * defect named by the instance through `element`, and the others are read. A name met twice is not checked here:
 * the variables come after the bag globals so that the compiler's `twice` keeps the first (netCompile.ts).
 * Pass the result to `mergeDeclarations` as the model's side. Neither input is mutated.
 */
export function modelGlobals(lookup: Lookup, modelId: string, configRaw: Record<string, unknown> | undefined): DecodedStateAttributes {
    const bag = configRaw ?? {};
    const profile = profileOf(bag);
    if (profile.modes.stateAttributes.mode === 'off') return { decls: [], defects: [] };
    const own = lookup[modelId]?._state;
    const stored = own && typeof own === 'object' ? own[STATE_ATTRIBUTES_KEY] : undefined;
    const globals = decodeStateAttributes(stored === undefined || stored === null ? undefined : String(stored));
    const cls = roleKey(bag, profile, 'variable', 'simVariable');
    if (cls === undefined) return globals;
    const domainFeature = roleKey(bag, profile, 'variableDomain', 'simVariableDomain');
    const initialFeature = roleKey(bag, profile, 'variableInitial', 'simVariableInitial');
    const decls = [...globals.decls];
    const defects = [...globals.defects];
    for (const id of modelObjectIds(lookup, modelId)) {
        if (!isKindOf(lookup, id, cls)) continue;
        const out = variableOf(lookup, id, domainFeature, initialFeature);
        if ('code' in out) defects.push(out); else decls.push(out);
    }
    return { decls, defects };
}
