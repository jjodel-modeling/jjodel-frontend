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
    openingColorView,
    RETIRED_COLOR_SCHEMES,
    styleChoices,
    NODE_STYLE_OPTIONS,
    COLOR_SET_OPTIONS,
    STYLE_DISABLED_TITLE,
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
    it('keeps one entry, uml, labelled «Abstract syntax» since P-2026-12-01-1225, described «Class diagram like»', () => {
        expect(NOTATION_OPTIONS.map(o => [o.id, o.name, o.desc])).toEqual([['uml', 'Abstract syntax', 'Class diagram like']]);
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
            'Abstract syntax', 'Blueprint', 'A much longer viewpoint name', 'Text (Families)', 'Data manager',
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
        expect(list.map(c => [c.label, c.section ?? null])).toEqual([['Abstract syntax', ABSTRACT_SYNTAX_SECTION]]);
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
        expect(list.filter(c => c.checked).map(c => c.label)).toEqual(['Abstract syntax']);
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
        expect(syntaxChipLabel(makeView({ notation: 'uml' }).view.state)).toBe('Abstract syntax');
        expect(syntaxChipLabel(makeView({ shownViewpointId: 'Pointer_vp_a' }).view.state)).toBe('Blueprint');
    });

    it('falls back to the notation when the viewpoint shown has no entry', () => {
        expect(syntaxChipLabel(makeView({ notation: 'uml', shownViewpointId: 'Pointer_gone' }).view.state)).toBe('Abstract syntax');
    });

    it('reads «Abstract syntax» on an unknown or a retired notation', () => {
        expect(syntaxChipLabel(makeView({ notation: 'nope' as never }).view.state)).toBe('Abstract syntax');
        for (const id of ['simplified', 'compact', 'wireframe', 'er'] as const) {
            expect(syntaxChipLabel(makeView({ notation: id }).view.state)).toBe('Abstract syntax');
        }
    });

    it('lists every label the chip can read, the tab entries excluded, so the chip is as wide as the longest', () => {
        const labels = syntaxChipLabels(makeView().view.state);
        expect(labels).toEqual(['Abstract syntax', 'Blueprint', 'A much longer viewpoint name']);
        expect(syntaxChipLabels(makeView({ concreteSyntaxes: [] }).view.state)).toEqual(['Abstract syntax']);
        const state = makeView({ shownViewpointId: 'Pointer_vp_b' }).view.state;
        expect(syntaxChipLabels(state)).toContain(syntaxChipLabel(state));
    });
});

describe('colorChoices (P-2026-11-30-1438)', () => {
    const MINE = [{ id: 'custom-1', name: 'Mine', seed: '#123456' }, { id: 'custom-2', name: 'Yours', seed: '#654321' }];
    const RETIRED_LABELS = ['Default', 'Monochrome', 'High Contrast', 'Print', 'Sapphire', 'Amethyst', 'Jade', 'Terracotta', 'Crimson'];
    const RETIRED_IDS = ['default', 'monochrome', 'high-contrast', 'print', 'sapphire', 'amethyst', 'jade', 'terracotta', 'crimson'];

    it('lists the three color sets, then «Manage palettes…»; no Palette submenu, none of the nine retired entries', () => {
        const list = colorChoices(makeView().view);
        expect(list.map(c => c.label)).toEqual(['Blue', 'Slate', 'High contrast', 'Manage palettes…']);
        expect(list.map(c => c.value).slice(0, 3)).toEqual(['blue', 'slate', 'high-contrast']);
        expect(list.some(c => c.children !== undefined)).toBe(false);
        for (const retired of RETIRED_IDS) expect(list.some(c => c.key === 'color:' + retired)).toBe(false);
        expect(list.some(c => RETIRED_LABELS.includes(c.label))).toBe(false);
        expect(new Set(list.map(c => c.key)).size).toBe(list.length);
        expect(list.slice(0, 3).map(c => c.icon)).toEqual(COLOR_SET_OPTIONS.map(o => o.icon));
        expect(COLOR_SET_OPTIONS.map(o => o.id)).toEqual(['blue', 'slate', 'high-contrast']);
        expect(list[3].sep).toBe(true);
    });

    it('lists the custom palettes under their heading after a hairline, then «Manage palettes…» after another', () => {
        const list = colorChoices(makeView({ customPalettes: MINE }).view);
        expect(list.map(c => c.label)).toEqual(['Blue', 'Slate', 'High contrast', 'Mine', 'Yours', 'Manage palettes…']);
        expect(list.map(c => c.section ?? null)).toEqual([null, null, null, CUSTOM_PALETTES_SECTION, null, null]);
        expect(list.map(c => c.sep === true)).toEqual([false, false, false, true, false, true]);
        expect(list.some(c => c.children !== undefined)).toBe(false);
    });

    it('checks the tab\'s set only while the scheme is default; a custom palette is checked as a set (P-2026-11-30-1750)', () => {
        const onDefault = colorChoices(makeView({ colorSet: 'slate' }).view);
        expect(onDefault.filter(c => c.checked).map(c => c.label)).toEqual(['Slate']);
        const custom = colorChoices(makeView({ colorScheme: 'default', colorSet: 'custom-1', customPalettes: MINE }).view);
        expect(custom.filter(c => c.checked).map(c => c.label)).toEqual(['Mine']);
        const oldScheme = colorChoices(makeView({ colorScheme: 'custom-1', colorSet: 'slate', customPalettes: MINE }).view);
        expect(oldScheme.filter(c => c.checked).map(c => c.label)).toEqual([]);
    });

    it('a set and a custom palette both set the scheme to default and then the set; «Manage palettes…» opens the editor', () => {
        const { view, calls } = makeView({ colorSet: 'custom-1', customPalettes: MINE });
        const list = colorChoices(view);
        list[2].run?.();
        list[4].run?.();
        list[list.length - 1].run?.();
        expect(calls).toEqual(['setColorScheme:default', 'setColorSet:high-contrast', 'setColorScheme:default', 'setColorSet:custom-2', 'managePalettes']);
    });

    it('is disabled, with the old tooltip, while a viewpoint is shown, and live on abstract syntax', () => {
        const onVp = colorChoices(makeView({ shownViewpointId: 'Pointer_vp_a', customPalettes: MINE }).view);
        expect(onVp.every(c => c.disabled === true && c.title === COLORS_DISABLED_TITLE)).toBe(true);
        expect(colorChoices(makeView({ customPalettes: MINE }).view).some(c => c.disabled)).toBe(false);
    });
});

describe('styleChoices (P-2026-11-30-1438)', () => {
    it('lists Accent bar, Ink and Solid with their descriptions and distinct icons', () => {
        const list = styleChoices(makeView().view);
        expect(list.map(c => [c.value, c.label, c.desc])).toEqual([
            ['bar', 'Accent bar', 'White node, colored top bar'],
            ['ink', 'Ink', 'Outline only, no fills'],
            ['solid', 'Solid', 'Filled header'],
        ]);
        expect(new Set(list.map(c => c.icon)).size).toBe(3);
        expect(list.every(c => c.icon.startsWith('bi-'))).toBe(true);
        expect(new Set(list.map(c => c.key)).size).toBe(3);
        expect(NODE_STYLE_OPTIONS.map(o => o.id)).toEqual(['bar', 'ink', 'solid']);
    });

    it('checks the tab\'s style while the scheme is default', () => {
        expect(styleChoices(makeView({ nodeStyle: 'ink' }).view).filter(c => c.checked).map(c => c.value)).toEqual(['ink']);
        expect(styleChoices(makeView().view).filter(c => c.checked).map(c => c.value)).toEqual(['bar']);
    });

    it('runs setNodeStyle with its own id, and nothing else', () => {
        const { view, calls } = makeView();
        styleChoices(view).forEach(c => c.run?.());
        expect(calls).toEqual(['setNodeStyle:bar', 'setNodeStyle:ink', 'setNodeStyle:solid']);
    });

    it('is disabled with a viewpoint title on a viewpoint tab, and live on abstract syntax with the default scheme', () => {
        const onVp = styleChoices(makeView({ shownViewpointId: 'Pointer_vp_a' }).view);
        expect(onVp.every(c => c.disabled === true && c.title === STYLE_DISABLED_TITLE)).toBe(true);
        expect(STYLE_DISABLED_TITLE).not.toContain('—');
        expect(styleChoices(makeView().view).some(c => c.disabled || c.title)).toBe(false);
    });

    it('is live and checked with a custom palette as the set (P-2026-11-30-1750)', () => {
        const mine = [{ id: 'custom-1', name: 'Mine', seed: '#123456' }];
        const list = styleChoices(makeView({ colorScheme: 'default', colorSet: 'custom-1', nodeStyle: 'ink', customPalettes: mine }).view);
        expect(list.some(c => c.disabled || c.title)).toBe(false);
        expect(list.filter(c => c.checked).map(c => c.value)).toEqual(['ink']);
    });

    it('only a viewpoint tab disables it, with or without a custom set', () => {
        const mine = [{ id: 'custom-1', name: 'Mine', seed: '#123456' }];
        const list = styleChoices(makeView({ shownViewpointId: 'Pointer_vp_a', colorSet: 'custom-1', customPalettes: mine }).view);
        expect(list.every(c => c.disabled === true && c.title === STYLE_DISABLED_TITLE)).toBe(true);
        expect(styleChoices(makeView({ colorScheme: 'custom-1', customPalettes: mine }).view).some(c => c.disabled)).toBe(false);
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
        expect(SHOW_MEMBERS_DISABLED_TITLE).toMatch(/Switch to Abstract syntax/);
        expect([SHOW_MEMBERS_DISABLED_TITLE, COLORS_DISABLED_TITLE].some(t => t.includes('\u2014'))).toBe(false);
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
        expect(chip.map(c => c.label)).toEqual(['Abstract syntax', 'Show members']);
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

    it('drops the heading of a section with one option and keeps it on two (P-2026-12-01-2223)', () => {
        // The one notation, cut off by the hairline of «Show members»: no «Abstract syntax» above «Abstract syntax».
        const two = syntaxChipChoices(makeView().view);
        expect(two.map(c => c.section ?? null)).toEqual([null, null, VIEWPOINTS_SECTION, null, null, null]);
        // One viewpoint, cut off by the hairline above the tab entries: no «Viewpoints» either.
        const one = syntaxChipChoices(makeView({ concreteSyntaxes: [VIEWPOINTS[0], ...TAB_ENTRIES] }).view);
        expect(one.some(c => c.section)).toBe(false);
        // A lone viewpoint at the end of the list: nothing follows it.
        const last = syntaxChipChoices(makeView({ concreteSyntaxes: [VIEWPOINTS[0]] }).view);
        expect(last.some(c => c.section)).toBe(false);
        // View › Syntax keeps every heading.
        expect(syntaxChoices(makeView({ concreteSyntaxes: [VIEWPOINTS[0]] }).view).map(c => c.section ?? null))
            .toEqual([ABSTRACT_SYNTAX_SECTION, VIEWPOINTS_SECTION]);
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

describe('openingColorView — the retired color schemes mapped at open (P-2026-11-30-1438)', () => {
    const fresh = () => { resetTabViewPrefs(); return new MemoryStorage() as unknown as Storage; };
    const BUILT_IN = ['default', 'monochrome', 'sapphire', 'amethyst', 'jade', 'terracotta', 'crimson', 'high-contrast', 'print'];
    const valid = (v: string) => BUILT_IN.includes(v) || v === 'custom-1';

    it('opens on default, Accent bar plus Blue when nothing is stored', () => {
        expect(openingColorView('T', valid, fresh())).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'blue' });
    });

    it('maps monochrome, high-contrast and print on the tab to default with their pair', () => {
        const expected: Record<string, { nodeStyle: string; colorSet: string }> = {
            monochrome: { nodeStyle: 'bar', colorSet: 'slate' },
            'high-contrast': { nodeStyle: 'bar', colorSet: 'high-contrast' },
            print: { nodeStyle: 'ink', colorSet: 'slate' },
        };
        for (const [id, pair] of Object.entries(expected)) {
            const storage = fresh();
            noteTabViewPref('T', 'colorScheme', id);
            expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', ...pair });
        }
        expect(Object.keys(RETIRED_COLOR_SCHEMES).sort()).toEqual(
            ['amethyst', 'crimson', 'high-contrast', 'jade', 'monochrome', 'print', 'sapphire', 'terracotta']);
    });

    it('maps the five curated palettes, on the tab or in the global key, to default with the tab\'s pair or the default pair', () => {
        for (const id of ['sapphire', 'amethyst', 'jade', 'terracotta', 'crimson']) {
            let storage = fresh();
            noteTabViewPref('T', 'colorScheme', id);
            expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'blue' });
            noteTabViewPref('T', 'nodeStyle', 'solid');
            noteTabViewPref('T', 'colorSet', 'slate');
            expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'solid', colorSet: 'slate' });
            storage = fresh();
            storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorScheme, id);
            expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'blue' });
            expect(storage.getItem(GLOBAL_VIEW_PREF_KEYS.colorScheme)).toBe(id);
        }
    });

    it('maps the global key the same way when the tab has no scheme of its own, and never rewrites it', () => {
        for (const [id, pair] of [['monochrome', ['bar', 'slate']], ['high-contrast', ['bar', 'high-contrast']], ['print', ['ink', 'slate']]] as const) {
            const storage = fresh();
            storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorScheme, id);
            expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: pair[0], colorSet: pair[1] });
            expect(openingColorView(undefined, valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: pair[0], colorSet: pair[1] });
            expect(storage.getItem(GLOBAL_VIEW_PREF_KEYS.colorScheme)).toBe(id);
        }
    });

    it('the mapping wins over the global style and set keys', () => {
        const storage = fresh();
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorScheme, 'print');
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.nodeStyle, 'solid');
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorSet, 'blue');
        expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'ink', colorSet: 'slate' });
    });

    it('a tab that stores its own style or set keeps it for that axis', () => {
        const storage = fresh();
        noteTabViewPref('T', 'colorScheme', 'print');
        noteTabViewPref('T', 'nodeStyle', 'solid');
        expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'solid', colorSet: 'slate' });
        noteTabViewPref('T', 'colorSet', 'blue');
        expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'solid', colorSet: 'blue' });
        resetTabViewPrefs();
        noteTabViewPref('T', 'colorScheme', 'monochrome');
        noteTabViewPref('T', 'colorSet', 'high-contrast');
        expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'high-contrast' });
    });

    it('keeps default as it is, with the pair of openingAbstractSyntaxLook', () => {
        const storage = fresh();
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.nodeStyle, 'solid');
        noteTabViewPref('T', 'colorScheme', 'sapphire');
        expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'solid', colorSet: 'blue' });
        noteTabViewPref('T', 'colorScheme', 'default');
        expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'solid', colorSet: 'blue' });
        noteTabViewPref('T', 'colorScheme', 'custom-gone');
        expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'solid', colorSet: 'blue' });
    });

    it('reads the tab scheme before the global key, and treats a prototype key as unknown', () => {
        const storage = fresh();
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorScheme, 'print');
        noteTabViewPref('T', 'colorScheme', 'jade');
        expect(openingColorView('T', valid, storage)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'blue' });
        resetTabViewPrefs();
        const anyValid = () => true;
        noteTabViewPref('T', 'colorScheme', 'toString');
        expect(openingColorView('T', anyValid, fresh()).nodeStyle).toBe('bar');
    });
});

describe('custom palettes as color sets at open (P-2026-11-30-1750)', () => {
    const fresh = () => { resetTabViewPrefs(); return new MemoryStorage() as unknown as Storage; };
    const BUILT_IN = ['default', 'monochrome', 'sapphire', 'amethyst', 'jade', 'terracotta', 'crimson', 'high-contrast', 'print'];
    const exists = (v: string) => v === 'custom-1';
    const valid = (v: string) => BUILT_IN.includes(v) || exists(v);

    it('a stored scheme custom-<uuid> whose palette exists opens as default with that set and the tab\'s own style', () => {
        const storage = fresh();
        noteTabViewPref('T', 'colorScheme', 'custom-1');
        expect(openingColorView('T', valid, storage, exists)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'custom-1' });
        noteTabViewPref('T', 'nodeStyle', 'solid');
        noteTabViewPref('T', 'colorSet', 'slate');
        expect(openingColorView('T', valid, storage, exists)).toEqual({ colorScheme: 'default', nodeStyle: 'solid', colorSet: 'custom-1' });
    });

    it('a stored scheme custom-<uuid> whose palette is gone opens as default with the tab\'s pair or the default pair', () => {
        const storage = fresh();
        noteTabViewPref('T', 'colorScheme', 'custom-gone');
        expect(openingColorView('T', valid, storage, exists)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'blue' });
        noteTabViewPref('T', 'nodeStyle', 'ink');
        noteTabViewPref('T', 'colorSet', 'high-contrast');
        expect(openingColorView('T', valid, storage, exists)).toEqual({ colorScheme: 'default', nodeStyle: 'ink', colorSet: 'high-contrast' });
    });

    it('maps the global key editor-v2-color-scheme the same way on every read and never rewrites it', () => {
        const storage = fresh();
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorScheme, 'custom-1');
        expect(openingColorView('T', valid, storage, exists)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'custom-1' });
        expect(openingColorView(undefined, valid, storage, exists)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'custom-1' });
        expect(storage.getItem(GLOBAL_VIEW_PREF_KEYS.colorScheme)).toBe('custom-1');
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorScheme, 'custom-gone');
        expect(openingColorView('T', valid, storage, exists)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'blue' });
        expect(storage.getItem(GLOBAL_VIEW_PREF_KEYS.colorScheme)).toBe('custom-gone');
    });

    it('a stored set naming a custom palette opens as that set while it exists, as blue once it is gone', () => {
        const storage = fresh();
        noteTabViewPref('T', 'colorSet', 'custom-1');
        expect(openingAbstractSyntaxLook('T', storage, exists)).toEqual({ nodeStyle: 'bar', colorSet: 'custom-1' });
        expect(openingColorView('T', valid, storage, exists)).toEqual({ colorScheme: 'default', nodeStyle: 'bar', colorSet: 'custom-1' });
        noteTabViewPref('T', 'colorSet', 'custom-gone');
        expect(openingAbstractSyntaxLook('T', storage, exists)).toEqual({ nodeStyle: 'bar', colorSet: 'blue' });
        expect(openingColorView('T', valid, storage, exists).colorSet).toBe('blue');
        resetTabViewPrefs();
        storage.setItem(GLOBAL_VIEW_PREF_KEYS.colorSet, 'custom-1');
        expect(openingAbstractSyntaxLook('T', storage, exists)).toEqual({ nodeStyle: 'bar', colorSet: 'custom-1' });
        expect(openingAbstractSyntaxLook('T', storage)).toEqual({ nodeStyle: 'bar', colorSet: 'blue' });
    });
});
