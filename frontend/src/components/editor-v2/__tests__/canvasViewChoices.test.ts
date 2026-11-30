/**
 * The one entry list behind the syntax chip, View › Syntax and View › Colors (P-2026-11-20-2310), and the registry the
 * View menu reaches the active canvas through. canvasViewChoices.ts imports no store, so it runs here as a unit: every
 * assertion is on what the functions return or call, not on their source.
 */

import { describe, it, expect, vi } from 'vitest';
import {
    ABSTRACT_SYNTAX_SECTION,
    COLORS_DISABLED_TITLE,
    CUSTOM_PALETTES_SECTION,
    NOTATION_OPTIONS,
    SHOW_MEMBERS_DISABLED_TITLE,
    VIEWPOINTS_SECTION,
    canvasViewOf,
    colorChoices,
    publishCanvasView,
    retractCanvasView,
    showMembersChoice,
    subscribeCanvasViews,
    syntaxChipChoices,
    syntaxChipLabel,
    syntaxChipLabels,
    syntaxChoices,
    RETIRED_NOTATIONS,
    openingNotationView,
    openingAbstractSyntaxLook,
} from '../canvasViewChoices';
import type { CanvasView, CanvasViewState } from '../canvasViewChoices';
import { GLOBAL_VIEW_PREF_KEYS, noteTabViewPref, resetTabViewPrefs } from '../../abstract/tabs/groupPersistence';

const VIEWPOINTS = [
    { value: 'Pointer_vp_a', label: 'Blueprint', icon: 'bi-eye' },
    { value: 'Pointer_vp_b', label: 'A much longer viewpoint name', icon: 'bi-eye' },
];
const TAB_ENTRIES = [
    { value: '@textual', label: 'Text (Families)', icon: 'bi-file-earmark-text', opensTab: true },
    { value: '@data-manager', label: 'Data manager', icon: 'bi-table', opensTab: true },
];

function makeView(state: Partial<CanvasViewState> = {}) {
    const calls: string[] = [];
    const actions = {
        setNotation: vi.fn((n: string) => { calls.push('setNotation:' + n); }),
        pickSyntax: vi.fn((v: string) => { calls.push('pickSyntax:' + v); }),
        setColorScheme: vi.fn((c: string) => { calls.push('setColorScheme:' + c); }),
        managePalettes: vi.fn(() => { calls.push('managePalettes'); }),
        setShowMembers: vi.fn((s: boolean) => { calls.push('setShowMembers:' + s); }),
        setNodeStyle: vi.fn((n: string) => { calls.push('setNodeStyle:' + n); }),
        setColorSet: vi.fn((c: string) => { calls.push('setColorSet:' + c); }),
    };
    const view: CanvasView = {
        state: {
            notation: 'uml',
            colorScheme: 'default',
            customPalettes: [],
            shownViewpointId: '',
            concreteSyntaxes: [...VIEWPOINTS, ...TAB_ENTRIES],
            showMembers: true,
            nodeStyle: 'bar',
            colorSet: 'blue',
            ...state,
        },
        actions: actions as unknown as CanvasView['actions'],
    };
    return { view, actions, calls };
}

describe('NOTATION_OPTIONS — one notation for the abstract syntax (P-2026-11-29-1742)', () => {
    it('keeps one entry, uml, with the label and description it had («Structured», «Class diagram like»)', () => {
        expect(NOTATION_OPTIONS.map(o => [o.id, o.name, o.desc])).toEqual([['uml', 'Structured', 'Class diagram like']]);
    });

    it('lists none of the four retired ids, which are the keys of RETIRED_NOTATIONS', () => {
        expect(Object.keys(RETIRED_NOTATIONS).sort()).toEqual(['compact', 'er', 'simplified', 'wireframe']);
        expect(NOTATION_OPTIONS.some(o => o.id in RETIRED_NOTATIONS)).toBe(false);
    });
});

describe('syntaxChoices — the order and the headings', () => {
    it('lists the one notation first, under «Abstract syntax», then the viewpoints, then the tab entries', () => {
        const list = syntaxChoices(makeView().view);
        expect(list.map(c => c.label)).toEqual([
            'Structured', 'Blueprint', 'A much longer viewpoint name', 'Text (Families)', 'Data manager',
        ]);
        expect(list.map(c => c.section ?? null)).toEqual([ABSTRACT_SYNTAX_SECTION, VIEWPOINTS_SECTION, null, null, null]);
        // One hairline, above the first entry that opens a tab.
        expect(list.map(c => !!c.sep)).toEqual([false, false, false, true, false]);
        expect(list.map(c => !!c.opensTab)).toEqual([false, false, false, true, true]);
    });

    it('carries the notations\' one-line descriptions and icons', () => {
        const list = syntaxChoices(makeView().view);
        NOTATION_OPTIONS.forEach((o, i) => {
            expect(list[i].desc).toBe(o.desc);
            expect(list[i].icon).toBe(o.icon);
        });
    });

    it('on a metamodel (no concrete syntax) is the one notation, under its heading, and nothing else', () => {
        const list = syntaxChoices(makeView({ concreteSyntaxes: [] }).view);
        expect(list.map(c => [c.label, c.section ?? null])).toEqual([['Structured', ABSTRACT_SYNTAX_SECTION]]);
    });

    it('puts the hairline on the first tab entry when there is no viewpoint, and no «Viewpoints» heading', () => {
        const list = syntaxChoices(makeView({ concreteSyntaxes: TAB_ENTRIES }).view);
        expect(list.filter(c => c.section === VIEWPOINTS_SECTION)).toHaveLength(0);
        expect(list[1].sep).toBe(true);
    });

    it('gives every entry a distinct key', () => {
        const list = syntaxChoices(makeView().view);
        expect(new Set(list.map(c => c.key)).size).toBe(list.length);
    });
});

describe('syntaxChoices — the check mark', () => {
    it('on abstract syntax, checks the notation and only it', () => {
        const list = syntaxChoices(makeView({ notation: 'uml' }).view);
        expect(list.filter(c => c.checked).map(c => c.label)).toEqual(['Structured']);
    });

    it('on a viewpoint, checks the viewpoint and no notation', () => {
        const list = syntaxChoices(makeView({ notation: 'uml', shownViewpointId: 'Pointer_vp_b' }).view);
        expect(list.filter(c => c.checked).map(c => c.label)).toEqual(['A much longer viewpoint name']);
    });

    it('never checks an entry that opens a tab, even if its value were the one shown', () => {
        const list = syntaxChoices(makeView({ shownViewpointId: '@data-manager' }).view);
        expect(list.filter(c => c.checked)).toHaveLength(0);
    });
});

describe('syntaxChoices — what an entry runs', () => {
    it('a notation on abstract syntax sets the notation and does not touch the syntax', () => {
        const { view, actions, calls } = makeView();
        syntaxChoices(view)[0].run?.();
        expect(calls).toEqual(['setNotation:uml']);
        expect(actions.pickSyntax).not.toHaveBeenCalled();
    });

    it('a notation on a viewpoint brings the tab back to abstract syntax first, then sets the notation', () => {
        const { view, calls } = makeView({ shownViewpointId: 'Pointer_vp_a' });
        syntaxChoices(view)[0].run?.();
        expect(calls).toEqual(['pickSyntax:', 'setNotation:uml']);
    });

    it('a viewpoint or a tab entry goes to the old picker handler with its own value', () => {
        const { view, calls } = makeView();
        const list = syntaxChoices(view);
        list[1].run?.();
        list[4].run?.();
        expect(calls).toEqual(['pickSyntax:Pointer_vp_a', 'pickSyntax:@data-manager']);
    });
});

describe('syntaxChipLabel / syntaxChipLabels', () => {
    it('reads the notation on abstract syntax and the viewpoint name on a viewpoint', () => {
        expect(syntaxChipLabel(makeView({ notation: 'uml' }).view.state)).toBe('Structured');
        expect(syntaxChipLabel(makeView({ shownViewpointId: 'Pointer_vp_a' }).view.state)).toBe('Blueprint');
    });

    it('falls back to the notation when the viewpoint shown has no entry', () => {
        expect(syntaxChipLabel(makeView({ notation: 'uml', shownViewpointId: 'Pointer_gone' }).view.state)).toBe('Structured');
    });

    it('reads «Structured» on an unknown or a retired notation', () => {
        expect(syntaxChipLabel(makeView({ notation: 'nope' as never }).view.state)).toBe('Structured');
        for (const id of ['simplified', 'compact', 'wireframe', 'er'] as const) {
            expect(syntaxChipLabel(makeView({ notation: id }).view.state)).toBe('Structured');
        }
    });

    it('lists every label the chip can read, the tab entries excluded, so the chip is as wide as the longest', () => {
        const labels = syntaxChipLabels(makeView().view.state);
        expect(labels).toEqual(['Structured', 'Blueprint', 'A much longer viewpoint name']);
        expect(syntaxChipLabels(makeView({ concreteSyntaxes: [] }).view.state)).toEqual(['Structured']);
        const state = makeView({ shownViewpointId: 'Pointer_vp_b' }).view.state;
        expect(syntaxChipLabels(state)).toContain(syntaxChipLabel(state));
    });
});

describe('colorChoices', () => {
    it('keeps ColorSchemeSelector\'s order: Default, Monochrome, Palette, High Contrast, Print', () => {
        const list = colorChoices(makeView().view);
        expect(list.map(c => c.label)).toEqual(['Default', 'Monochrome', 'Palette', 'High Contrast', 'Print']);
        expect(list[0].desc).toBe('Theme colors');
    });

    it('lists the built-in palettes, the custom ones under their heading, then «Manage palettes…» after a hairline', () => {
        const { view } = makeView({ customPalettes: [{ id: 'custom-1', name: 'Mine', seed: '#123456' }, { id: 'custom-2', name: 'Yours', seed: '#654321' }] });
        const palette = colorChoices(view)[2];
        const children = palette.children ?? [];
        expect(children.map(c => c.label)).toEqual(['Sapphire', 'Amethyst', 'Jade', 'Terracotta', 'Crimson', 'Mine', 'Yours', 'Manage palettes…']);
        expect(children.map(c => c.section ?? null)).toEqual([null, null, null, null, null, CUSTOM_PALETTES_SECTION, null, null]);
        expect(children[children.length - 1].sep).toBe(true);
    });

    it('checks the current scheme, and Palette when the current scheme is one of its children', () => {
        const top = colorChoices(makeView({ colorScheme: 'print' }).view);
        expect(top.filter(c => c.checked).map(c => c.label)).toEqual(['Print']);
        const inPalette = colorChoices(makeView({ colorScheme: 'jade' }).view);
        expect(inPalette.filter(c => c.checked).map(c => c.label)).toEqual(['Palette']);
        expect(inPalette[2].children?.filter(c => c.checked).map(c => c.label)).toEqual(['Jade']);
    });

    it('sets the scheme, and opens the palette editor from «Manage palettes…»', () => {
        const { view, calls } = makeView();
        const list = colorChoices(view);
        list[1].run?.();
        const children = list[2].children ?? [];
        children[0].run?.();
        children[children.length - 1].run?.();
        expect(calls).toEqual(['setColorScheme:monochrome', 'setColorScheme:sapphire', 'managePalettes']);
    });

    it('is disabled, with the old tooltip, while a viewpoint is shown, and live on abstract syntax', () => {
        const onVp = colorChoices(makeView({ shownViewpointId: 'Pointer_vp_a' }).view);
        const all = [...onVp, ...(onVp[2].children ?? [])];
        expect(all.every(c => c.disabled === true && c.title === COLORS_DISABLED_TITLE)).toBe(true);
        const onAbstract = colorChoices(makeView().view);
        expect([...onAbstract, ...(onAbstract[2].children ?? [])].some(c => c.disabled)).toBe(false);
    });
});

describe('showMembersChoice (P-2026-11-29-1741)', () => {
    it('is «Show members», described as «Attributes, operations and literals», and a toggle', () => {
        const entry = showMembersChoice(makeView().view);
        expect(entry.label).toBe('Show members');
        expect(entry.desc).toBe('Attributes, operations and literals');
        expect(entry.toggle).toBe(true);
        expect(entry.children).toBeUndefined();
    });

    it('is checked when members are shown and unchecked when they are hidden', () => {
        expect(showMembersChoice(makeView({ showMembers: true }).view).checked).toBe(true);
        expect(showMembersChoice(makeView({ showMembers: false }).view).checked).toBe(false);
    });

    it('flips the value it reads: hides shown members, shows hidden ones', () => {
        const shown = makeView({ showMembers: true });
        showMembersChoice(shown.view).run?.();
        expect(shown.calls).toEqual(['setShowMembers:false']);
        const hidden = makeView({ showMembers: false });
        showMembersChoice(hidden.view).run?.();
        expect(hidden.calls).toEqual(['setShowMembers:true']);
        expect(hidden.actions.setNotation).not.toHaveBeenCalled();
        expect(hidden.actions.pickSyntax).not.toHaveBeenCalled();
    });

    it('is disabled, with a title of its own, while a viewpoint is shown, and live on abstract syntax', () => {
        const onVp = showMembersChoice(makeView({ shownViewpointId: 'Pointer_vp_a' }).view);
        expect(onVp.disabled).toBe(true);
        expect(onVp.title).toBe(SHOW_MEMBERS_DISABLED_TITLE);
        expect(SHOW_MEMBERS_DISABLED_TITLE).not.toBe(COLORS_DISABLED_TITLE);
        expect(SHOW_MEMBERS_DISABLED_TITLE).toMatch(/switch to Abstract syntax/);
        const onAbstract = showMembersChoice(makeView().view);
        expect(onAbstract.disabled).toBe(false);
        expect(onAbstract.title).toBeUndefined();
    });
});

describe('syntaxChipChoices — the chip popover (P-2026-11-29-1741)', () => {
    it('puts «Show members» right after the one notation, above a hairline of its own, then the rest of the syntax list', () => {
        const { view } = makeView();
        const chip = syntaxChipChoices(view);
        const syntax = syntaxChoices(view);
        const n = NOTATION_OPTIONS.length;
        expect(chip.map(c => c.label)).toEqual([
            ...syntax.slice(0, n).map(c => c.label), 'Show members', ...syntax.slice(n).map(c => c.label),
        ]);
        expect(chip[n].sep).toBe(true);
        expect(chip[n].toggle).toBe(true);
        // The rest keeps its own headings and hairline.
        expect(chip.slice(n + 1).map(c => [c.section ?? null, !!c.sep])).toEqual(syntax.slice(n).map(c => [c.section ?? null, !!c.sep]));
    });

    it('on a metamodel is the one notation, then «Show members» last', () => {
        const chip = syntaxChipChoices(makeView({ concreteSyntaxes: [] }).view);
        expect(chip.map(c => c.label)).toEqual(['Structured', 'Show members']);
    });

    it('leaves View › Syntax without it: the menu places it beside Syntax and Colors', () => {
        expect(syntaxChoices(makeView().view).some(c => c.label === 'Show members')).toBe(false);
    });

    it('gives every entry a distinct key, and its toggle runs the same flip as the menu entry', () => {
        const { view, calls } = makeView({ showMembers: false });
        const chip = syntaxChipChoices(view);
        expect(new Set(chip.map(c => c.key)).size).toBe(chip.length);
        expect(chip[NOTATION_OPTIONS.length].key).toBe(showMembersChoice(view).key);
        chip[NOTATION_OPTIONS.length].run?.();
        expect(calls).toEqual(['setShowMembers:true']);
    });

    it('carries the disabled state on a viewpoint, without changing the check marks of the syntax entries', () => {
        const chip = syntaxChipChoices(makeView({ shownViewpointId: 'Pointer_vp_b' }).view);
        expect(chip[NOTATION_OPTIONS.length].disabled).toBe(true);
        expect(chip.filter(c => c.checked && !c.toggle).map(c => c.label)).toEqual(['A much longer viewpoint name']);
    });
});

describe('the registry of canvases by tab id', () => {
    it('returns what a tab published, null for another tab and for no tab', () => {
        const { view } = makeView();
        publishCanvasView('tab-reg-1', view);
        expect(canvasViewOf('tab-reg-1')).toBe(view);
        expect(canvasViewOf('tab-reg-other')).toBeNull();
        expect(canvasViewOf(null)).toBeNull();
        retractCanvasView('tab-reg-1', view);
    });

    it('withdraws only the view still published: a remount that replaced it keeps its own', () => {
        const first = makeView().view;
        const second = makeView({ showMembers: false }).view;
        publishCanvasView('tab-reg-2', first);
        publishCanvasView('tab-reg-2', second);
        retractCanvasView('tab-reg-2', first);
        expect(canvasViewOf('tab-reg-2')).toBe(second);
        retractCanvasView('tab-reg-2', second);
        expect(canvasViewOf('tab-reg-2')).toBeNull();
    });

    it('tells its subscribers on publish and on retract, and stops after unsubscribe', () => {
        const listener = vi.fn();
        const unsubscribe = subscribeCanvasViews(listener);
        const { view } = makeView();
        publishCanvasView('tab-reg-3', view);
        retractCanvasView('tab-reg-3', view);
        expect(listener).toHaveBeenCalledTimes(2);
        retractCanvasView('tab-reg-3', view); // nothing published: no change, no call
        expect(listener).toHaveBeenCalledTimes(2);
        unsubscribe();
        publishCanvasView('tab-reg-3', view);
        expect(listener).toHaveBeenCalledTimes(2);
        retractCanvasView('tab-reg-3', view);
    });
});

class MemoryStorage {
    private data = new Map<string, string>();
    getItem(k: string): string | null { return this.data.has(k) ? this.data.get(k)! : null; }
    setItem(k: string, v: string): void { this.data.set(k, String(v)); }
    removeItem(k: string): void { this.data.delete(k); }
}

describe('openingNotationView — the retired notation ids mapped at open (P-2026-11-29-1742)', () => {
    const fresh = () => { resetTabViewPrefs(); return new MemoryStorage() as unknown as Storage; };

    it('opens on uml with members shown when nothing is stored', () => {
        expect(openingNotationView('T', fresh())).toEqual({ notation: 'uml', showMembers: true });
    });

    it('maps er, simplified and wireframe on the tab to uml, members as they were', () => {
        for (const id of ['er', 'simplified', 'wireframe']) {
            const storage = fresh();
            noteTabViewPref('T', 'notation', id);
            expect(openingNotationView('T', storage)).toEqual({ notation: 'uml', showMembers: true });
            storage.setItem(GLOBAL_VIEW_PREF_KEYS.showMembers, 'false');
            expect(openingNotationView('T', storage)).toEqual({ notation: 'uml', showMembers: false });
        }
    });

    it('maps compact on the tab to uml with members hidden', () => {
        const storage = fresh();
        noteTabViewPref('T', 'notation', 'compact');
        expect(openingNotationView('T', storage)).toEqual({ notation: 'uml', showMembers: false });
        // The global members key does not undo the mapping: only the tab's own value does.
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.showMembers, 'true');
        expect(openingNotationView('T', storage)).toEqual({ notation: 'uml', showMembers: false });
    });

    it('lets a showMembers stored on the tab win over the mapping from compact', () => {
        const storage = fresh();
        noteTabViewPref('T', 'notation', 'compact');
        noteTabViewPref('T', 'showMembers', true);
        expect(openingNotationView('T', storage)).toEqual({ notation: 'uml', showMembers: true });
    });

    it('maps the global key the same way when the tab has no notation of its own', () => {
        for (const [id, shown] of [['er', true], ['simplified', true], ['wireframe', true], ['compact', false]] as const) {
            const storage = fresh();
            storage.setItem(GLOBAL_VIEW_PREF_KEYS.notation, id);
            expect(openingNotationView('T', storage)).toEqual({ notation: 'uml', showMembers: shown });
            expect(openingNotationView(undefined, storage)).toEqual({ notation: 'uml', showMembers: shown });
        }
    });

    it('reads the tab notation before the global key, and skips an invalid one', () => {
        const storage = fresh();
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.notation, 'compact');
        noteTabViewPref('T', 'notation', 'er');
        expect(openingNotationView('T', storage).showMembers).toBe(true);
        noteTabViewPref('T', 'notation', 'nope');
        expect(openingNotationView('T', storage).showMembers).toBe(false);
    });

    it('keeps uml and the members pref as before, and treats a prototype key as unknown', () => {
        const storage = fresh();
        noteTabViewPref('T', 'notation', 'uml');
        noteTabViewPref('T', 'showMembers', false);
        expect(openingNotationView('T', storage)).toEqual({ notation: 'uml', showMembers: false });
        resetTabViewPrefs();
        noteTabViewPref('T', 'notation', 'toString');
        expect(openingNotationView('T', storage)).toEqual({ notation: 'uml', showMembers: true });
    });
});

describe('openingAbstractSyntaxLook — node style and color set per tab (P-2026-11-30-1343)', () => {
    const fresh = () => { resetTabViewPrefs(); return new MemoryStorage() as unknown as Storage; };

    it('opens on Accent bar plus Blue when nothing is stored', () => {
        expect(openingAbstractSyntaxLook('T', fresh())).toEqual({ nodeStyle: 'bar', colorSet: 'blue' });
    });

    it('opens on the global keys when the tab has no value of its own', () => {
        const storage = fresh();
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.nodeStyle, 'ink');
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorSet, 'high-contrast');
        expect(openingAbstractSyntaxLook('T', storage)).toEqual({ nodeStyle: 'ink', colorSet: 'high-contrast' });
        expect(openingAbstractSyntaxLook(undefined, storage)).toEqual({ nodeStyle: 'ink', colorSet: 'high-contrast' });
    });

    it('the tab value wins over the global key, each axis on its own; two tabs keep different pairs', () => {
        const storage = fresh();
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.nodeStyle, 'ink');
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorSet, 'slate');
        noteTabViewPref('T', 'nodeStyle', 'solid');
        expect(openingAbstractSyntaxLook('T', storage)).toEqual({ nodeStyle: 'solid', colorSet: 'slate' });
        noteTabViewPref('T~tab2', 'colorSet', 'blue');
        noteTabViewPref('T~tab2', 'nodeStyle', 'bar');
        expect(openingAbstractSyntaxLook('T~tab2', storage)).toEqual({ nodeStyle: 'bar', colorSet: 'blue' });
        expect(openingAbstractSyntaxLook('T', storage)).toEqual({ nodeStyle: 'solid', colorSet: 'slate' });
    });

    it('an unknown value is the default: in the global key, and on the tab when the global key is absent or unknown', () => {
        const storage = fresh();
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.nodeStyle, 'neon');
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorSet, 'monochrome');
        expect(openingAbstractSyntaxLook('T', storage)).toEqual({ nodeStyle: 'bar', colorSet: 'blue' });
        noteTabViewPref('T', 'nodeStyle', 'toString');
        noteTabViewPref('T', 'colorSet', '');
        expect(openingAbstractSyntaxLook('T', storage)).toEqual({ nodeStyle: 'bar', colorSet: 'blue' });
        expect(openingAbstractSyntaxLook('T', null)).toEqual({ nodeStyle: 'bar', colorSet: 'blue' });
    });
});
