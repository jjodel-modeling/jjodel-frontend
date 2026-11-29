/**
 * The State page (SimDataModal) lists the model's variables read-only (R-SIM-148, P-2026-11-29-0858): the instances
 * of the metaclass bound to `variable`, each with its name, domain text and initial, below the globals table, which
 * stays as it was. The dialog is rendered with `renderToStaticMarkup` over the turnstile with one `Variable`
 * instance; the joiner's store is a stub over that lookup and the portal renders in place.
 */
import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadExample } from '../../../../codegen/oracle/__tests__/exampleFixture';
import { systemProfile } from '../../../../model/simulation/simProfiles';
import type { SimProfile } from '../../../../model/simulation/simProfiles';
import { encodeProfile } from '../../../../model/simulation/profileCodec';

type Lookup = Record<string, any>;

let current: Lookup = {};
vi.mock('../../../../joiner', () => ({
    LPointerTargetable: { fromPointer: () => null },
    store: { getState: () => ({ idlookup: current }) },
}));
vi.mock('react-dom', async (original) => ({ ...(await original<typeof import('react-dom')>()), createPortal: (node: unknown) => node }));

// The portal's target is `document.body`, read at render; the node environment has no document, and the
// mocked createPortal ignores the target, so a bare stub is enough.
(globalThis as any).document ??= { body: null };

const { SimDataModal } = await import('../SimDataModal');

/** The turnstile with a Variable metaclass, its roles, and the instance `level` (0..3, initial 2) in the model. */
function fixture(): Lookup {
    const L: Lookup = loadExample('turnstile').lookup;
    L.C_Variable = { className: 'DClass', id: 'C_Variable', name: 'Variable', extends: [], abstract: false };
    for (const f of ['name', 'domain', 'initial']) {
        L[`F_Variable_${f}`] = { className: 'DAttribute', id: `F_Variable_${f}`, name: f, father: 'C_Variable', type: 'Pointer_ESTRING', upperBound: 1 };
    }
    L.MM._state = { ...L.MM._state, simVariable: 'C_Variable', simVariableDomain: 'F_Variable_domain', simVariableInitial: 'F_Variable_initial' };
    const slots: Array<[string, string]> = [['name', 'level'], ['domain', '0..3'], ['initial', '2']];
    L.var_level = { className: 'DObject', id: 'var_level', name: 'level', instanceof: 'C_Variable', father: 'M', features: slots.map(([f]) => `S_level_${f}`) };
    for (const [f, value] of slots) {
        L[`S_level_${f}`] = { className: 'DValue', id: `S_level_${f}`, instanceof: `F_Variable_${f}`, father: 'var_level', values: [value] };
    }
    return L;
}

function render(L: Lookup): string {
    current = L;
    const stored = (L.M._state ?? {}).simStateAttributes;
    return renderToStaticMarkup(createElement(SimDataModal, {
        modelId: 'M', modelName: 'demo', stateAttributesRaw: typeof stored === 'string' ? stored : null, undeclared: [],
        onClose: () => {}, onApplied: () => {},
    }));
}

const BLOCK = '<div class="sim-roles-modal__variables" aria-label="Variables">';

/** The markup with the Variables block cut out: what the dialog shows of everything else. */
function withoutVariables(html: string): string {
    const start = html.indexOf(BLOCK);
    if (start < 0) return html;
    // The block closes right before the end of the data column, which the footer follows.
    const end = html.indexOf('</div></div><div class="sim-roles-modal__footer"', start);
    return html.slice(0, start) + html.slice(end);
}

describe('the State page lists the variables read-only (R-SIM-148)', () => {
    it('shows level with its domain text 0..3 and initial 2 (mutant: the list not rendered, or the domain not printed)', () => {
        const html = render(fixture());
        expect(html).toContain(BLOCK);
        expect(html).toContain('<code>level</code>');
        expect(html).toContain(' : 0..3 · initial 2');
        // Display only: no control inside the block.
        const block = html.slice(html.indexOf(BLOCK), html.indexOf('sim-roles-modal__footer'));
        expect(block).not.toMatch(/<(input|select|textarea|button)\b/);
    });

    it('leaves the globals table as it was (mutant: the variables counted as rows or added to the draft)', () => {
        const without = fixture();
        delete without.MM._state.simVariable;
        const plain = render(without);
        expect(plain).not.toContain('sim-roles-modal__variables');
        // control: the bag globals of the turnstile are there, so the table is not trivially empty
        expect(plain).toContain('coins');
        expect(withoutVariables(render(fixture()))).toBe(plain);
    });

    it('drops the list when the profile turns stateAttributes off (mutants: modelGlobals bypassed, the off drop forgotten)', () => {
        // A user copy of Extended state machine with stateAttributes off and the variable roles still edit: only the
        // off drop of modelGlobals removes the list (a system profile with stateAttributes off has the roles off too).
        const base = systemProfile('extendedStateMachine')!;
        const profile: SimProfile = {
            id: 'u-esm', name: 'Mine', system: false, basedOn: base.id as SimProfile['basedOn'], shape: base.shape,
            modes: { ...base.modes, stateAttributes: { mode: 'off', reason: 'Not wanted' } },
            params: base.params, constraints: base.constraints, addedRequired: base.addedRequired,
        };
        expect(profile.modes.variable.mode).toBe('edit');
        const L = fixture();
        L.MM._state = { ...L.MM._state, simProfile: encodeProfile(profile) };
        expect(render(L)).not.toContain('sim-roles-modal__variables');
        // control: the same fixture under its own profile lists it
        expect(render(fixture())).toContain(BLOCK);
    });
});
