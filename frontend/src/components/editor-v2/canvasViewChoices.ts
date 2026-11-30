/**
 * How a diagram canvas is seen: its syntax (the one notation of the abstract syntax, the viewpoints, and the
 * entries that open a sibling tab) and its colors (P-2026-11-20-2310).
 *
 * One definition for the two places that offer these choices: the syntax chip of the editor bar, which acts on its
 * own canvas, and the View menu of the topbar (Syntax, Colors), which acts on the canvas of the active tab. Neither
 * holds a list of its own; both render what `syntaxChoices` and `colorChoices` return.
 *
 * No state lives here. Notation and colors stay EditorV2 state seeded from their global localStorage keys, the
 * syntax stays the tab's viewpoint (EditorSwitch): each canvas publishes what it shows and the setters it already
 * has, keyed by its tab id, and the View menu reads the entry of the active tab.
 */

import { useSyncExternalStore } from 'react';
import type { NotationMode, ActiveColorScheme, CustomColorScheme, NodeStyle, ColorSet } from './types';
import { DEFAULT_COLOR_SET, DEFAULT_NODE_STYLE, readColorSet, readNodeStyle } from './types';
import { MAIN_OPTIONS, PALETTE_OPTIONS } from './components/ColorSchemeSelector';
import { JjodelEvents } from '../../events/registry';
import { openingShowMembers, openingViewPref, tabViewPrefsOf } from '../abstract/tabs/groupPersistence';

/**
 * The notations of the abstract syntax. Moved here from Toolbar.tsx, where the notation dropdown used it. One since
 * P-2026-11-29-1742: the four others are retired (`RETIRED_NOTATIONS`); the label stays «Structured» until the lane
 * of the style and color set selectors.
 */
export const NOTATION_OPTIONS: Array<{ id: NotationMode; name: string; desc: string; icon: string }> = [
    { id: 'uml',        name: 'Structured',        desc: 'Class diagram like',  icon: 'bi-diagram-3' },
];

/**
 * The retired notation ids (P-2026-11-29-1742): a stored one opens as `uml`; `compact` also hides the members unless
 * the tab stores its own `showMembers`. Their code stays, unreachable, until the deletion lane.
 */
export const RETIRED_NOTATIONS: Readonly<Record<string, { readonly showMembers?: boolean }>> = {
    simplified: {},
    compact: { showMembers: false },
    wireframe: {},
    er: {},
};

const isRetiredNotation = (id: string): boolean => Object.prototype.hasOwnProperty.call(RETIRED_NOTATIONS, id);

/**
 * What a canvas of the tab `tabId` opens on, notation and members together: the stored notation (the tab's, else the
 * global key, through `openingViewPref`) with a retired id mapped, and the members from the tab's own value, else the
 * mapping, else `openingShowMembers`. The global key is mapped on every read, never rewritten.
 */
export function openingNotationView(tabId: string | null | undefined, storage?: Storage | null): { notation: NotationMode; showMembers: boolean } {
    const stored = openingViewPref<string>(tabId, 'notation', v => v === 'uml' || isRetiredNotation(v), 'uml', storage);
    const own = tabId ? tabViewPrefsOf(tabId)?.showMembers : undefined;
    const mapped = isRetiredNotation(stored) ? RETIRED_NOTATIONS[stored].showMembers : undefined;
    return { notation: 'uml', showMembers: typeof own === 'boolean' ? own : mapped ?? openingShowMembers(tabId, storage) };
}

/**
 * The node style and color set a canvas of the tab `tabId` opens on (P-2026-11-30-1343): each axis the tab's own value,
 * else its global key, else the default (Accent bar plus Blue). Every value passes through `readNodeStyle` and
 * `readColorSet`, so an unknown one counts as absent and the end of the chain is the default.
 */
export function openingAbstractSyntaxLook(tabId: string | null | undefined, storage?: Storage | null): { nodeStyle: NodeStyle; colorSet: ColorSet } {
    const nodeStyle = openingViewPref<string>(tabId, 'nodeStyle', v => readNodeStyle(v) === v, DEFAULT_NODE_STYLE, storage);
    const colorSet = openingViewPref<string>(tabId, 'colorSet', v => readColorSet(v) === v, DEFAULT_COLOR_SET, storage);
    return { nodeStyle: readNodeStyle(nodeStyle), colorSet: readColorSet(colorSet) };
}

export const ABSTRACT_SYNTAX_SECTION = 'Abstract syntax';
export const VIEWPOINTS_SECTION = 'Viewpoints';
export const CUSTOM_PALETTES_SECTION = 'Your palettes';
/** The tooltip ColorSchemeSelector's trigger carried while a viewpoint was active, unchanged. */
export const COLORS_DISABLED_TITLE = 'The active viewpoint defines the colors — switch to Abstract syntax to change them';
const NOTATION_VALUE_PREFIX = 'notation:';

/** A syntax the canvas can show beside its notations: a viewpoint, or an entry that opens a sibling tab. */
export interface ConcreteSyntaxOption {
    /** A viewpoint id, or a sentinel of dataManagerOption.ts. */
    readonly value: string;
    readonly label: string;
    /** Bootstrap class, without the `bi ` prefix. */
    readonly icon: string;
    /** Opens another tab (Text, Data manager) instead of changing what this canvas shows. */
    readonly opensTab?: boolean;
}

/** What a canvas shows, as far as the choices need to know. */
export interface CanvasViewState {
    readonly notation: NotationMode;
    readonly colorScheme: ActiveColorScheme;
    readonly customPalettes: readonly CustomColorScheme[];
    /** '' is abstract syntax, otherwise the viewpoint id the tab shows. */
    readonly shownViewpointId: string;
    /** In picker order: the viewpoints, then the entries that open a tab. Empty on a metamodel. */
    readonly concreteSyntaxes: readonly ConcreteSyntaxOption[];
    /** Whether the abstract syntax nodes show their members (P-2026-11-29-1740); read by `showMembersChoice`. */
    readonly showMembers: boolean;
    /** The node style of the abstract syntax (P-2026-11-30-1343); no choice reads it yet. */
    readonly nodeStyle: NodeStyle;
    /** The color set of the abstract syntax (P-2026-11-30-1343); no choice reads it yet. */
    readonly colorSet: ColorSet;
}

/** The setters the canvas already had; nothing here writes state of its own. */
export interface CanvasViewActions {
    setNotation(notation: NotationMode): void;
    /** '' (abstract syntax), a viewpoint id, or a sentinel: the old picker's handler. */
    pickSyntax(value: string): void;
    setColorScheme(scheme: ActiveColorScheme): void;
    /** Opens the palette editor (create, rename, delete), the one ColorSchemeSelector already holds. */
    managePalettes(): void;
    /** Shows or hides the members of the abstract syntax nodes (P-2026-11-29-1740); called by `showMembersChoice`. */
    setShowMembers(show: boolean): void;
    /** Sets the node style of the abstract syntax (P-2026-11-30-1343); no choice calls it yet. */
    setNodeStyle(style: NodeStyle): void;
    /** Sets the color set of the abstract syntax (P-2026-11-30-1343); no choice calls it yet. */
    setColorSet(set: ColorSet): void;
}

export interface CanvasView {
    readonly state: CanvasViewState;
    readonly actions: CanvasViewActions;
}

/** One entry of the chip's popover, of View › Syntax, or of View › Colors. */
export interface ViewChoice {
    readonly key: string;
    /** For the syntax entries: `notation:<id>`, a viewpoint id or a sentinel. For colors: the scheme id. */
    readonly value: string;
    readonly label: string;
    readonly desc?: string;
    /** Bootstrap class, without the `bi ` prefix. */
    readonly icon: string;
    readonly checked: boolean;
    readonly disabled?: boolean;
    /** Why the entry is disabled, when it is. */
    readonly title?: string;
    /** A heading drawn above this entry. Not an entry: no focus, no click. */
    readonly section?: string;
    /** A hairline drawn above this entry. */
    readonly sep?: boolean;
    readonly opensTab?: boolean;
    /** An on/off setting rather than one choice of a list (Show members): `checked` is its state, not a selection. */
    readonly toggle?: boolean;
    /** A submenu (Colors › Palette). */
    readonly children?: readonly ViewChoice[];
    readonly run?: () => void;
}

/** The syntax entries: the notation under «Abstract syntax», the viewpoints, then the entries that open a tab. */
export function syntaxChoices({ state, actions }: CanvasView): ViewChoice[] {
    const abstract = state.shownViewpointId === '';
    const out: ViewChoice[] = NOTATION_OPTIONS.map((o, i) => ({
        key: NOTATION_VALUE_PREFIX + o.id,
        value: NOTATION_VALUE_PREFIX + o.id,
        label: o.name,
        desc: o.desc,
        icon: o.icon,
        checked: abstract && state.notation === o.id,
        section: i === 0 ? ABSTRACT_SYNTAX_SECTION : undefined,
        // A notation is a variant of the abstract syntax: chosen on a viewpoint, it brings the tab back to it.
        run: () => { if (!abstract) actions.pickSyntax(''); actions.setNotation(o.id); },
    }));
    const firstViewpoint = state.concreteSyntaxes.findIndex(c => !c.opensTab);
    const firstTabEntry = state.concreteSyntaxes.findIndex(c => !!c.opensTab);
    state.concreteSyntaxes.forEach((c, i) => out.push({
        key: 'syntax:' + c.value,
        value: c.value,
        label: c.label,
        icon: c.icon,
        checked: !c.opensTab && c.value === state.shownViewpointId,
        section: i === firstViewpoint ? VIEWPOINTS_SECTION : undefined,
        sep: i === firstTabEntry,
        opensTab: c.opensTab,
        run: () => actions.pickSyntax(c.value),
    }));
    return out;
}

/** Why «Show members» is disabled on a viewpoint, built like COLORS_DISABLED_TITLE (P-2026-11-29-1741). */
export const SHOW_MEMBERS_DISABLED_TITLE = 'The active viewpoint defines what a node shows — switch to Abstract syntax to change it';

/**
 * «Show members»: whether the class and enum nodes of the abstract syntax show their body (P-2026-11-29-1741).
 * View lists it beside Syntax and Colors; the chip, below the notations (`syntaxChipChoices`). A viewpoint draws its
 * own nodes, so the toggle is inert while one is shown.
 */
export function showMembersChoice({ state, actions }: CanvasView): ViewChoice {
    const disabled = state.shownViewpointId !== '';
    return {
        key: 'show_members',
        value: 'show-members',
        label: 'Show members',
        desc: 'Attributes, operations and literals',
        icon: 'bi-card-list',
        checked: state.showMembers,
        toggle: true,
        disabled,
        title: disabled ? SHOW_MEMBERS_DISABLED_TITLE : undefined,
        run: () => actions.setShowMembers(!state.showMembers),
    };
}

/** The chip's popover: the notations, «Show members» after a hairline, then the rest of `syntaxChoices`. */
export function syntaxChipChoices(view: CanvasView): ViewChoice[] {
    const syntax = syntaxChoices(view);
    const n = NOTATION_OPTIONS.length;
    return [...syntax.slice(0, n), { ...showMembersChoice(view), sep: true }, ...syntax.slice(n)];
}

/** What the chip reads: the notation on abstract syntax, the viewpoint's name otherwise. */
export function syntaxChipLabel(state: CanvasViewState): string {
    if (state.shownViewpointId !== '') {
        const vp = state.concreteSyntaxes.find(c => !c.opensTab && c.value === state.shownViewpointId);
        if (vp) return vp.label;
    }
    return (NOTATION_OPTIONS.find(o => o.id === state.notation) ?? NOTATION_OPTIONS[0]).name;
}

/** Every label the chip can read for this canvas: the chip is as wide as the longest, so a change does not shift. */
export function syntaxChipLabels(state: CanvasViewState): string[] {
    return [...NOTATION_OPTIONS.map(o => o.name), ...state.concreteSyntaxes.filter(c => !c.opensTab).map(c => c.label)];
}

/** The color entries, in ColorSchemeSelector's order: Default, Monochrome, Palette ›, High Contrast, Print. */
export function colorChoices({ state, actions }: CanvasView): ViewChoice[] {
    // As before: a viewpoint defines its own colors, so the scheme is inert while one is shown.
    const disabled = state.shownViewpointId !== '';
    const title = disabled ? COLORS_DISABLED_TITLE : undefined;
    const scheme = (id: string, label: string, icon: string, desc?: string, section?: string): ViewChoice => ({
        key: 'color:' + id, value: id, label, desc, icon, section, disabled, title,
        checked: state.colorScheme === id,
        run: () => actions.setColorScheme(id as ActiveColorScheme),
    });
    const palettes: ViewChoice[] = PALETTE_OPTIONS.map(o => scheme(o.id, o.name, 'bi-gem'));
    state.customPalettes.forEach((p, i) => palettes.push(scheme(p.id, p.name, 'bi-gem', undefined, i === 0 ? CUSTOM_PALETTES_SECTION : undefined)));
    palettes.push({
        key: 'color:manage', value: '', label: 'Manage palettes…', icon: 'bi-sliders', checked: false, sep: true,
        disabled, title, run: () => actions.managePalettes(),
    });
    const [def, mono, contrast, print] = MAIN_OPTIONS;
    return [
        scheme(def.id, def.name, def.icon, def.desc),
        scheme(mono.id, mono.name, mono.icon, mono.desc),
        { key: 'color:palette', value: '', label: 'Palette', icon: 'bi-gem', checked: palettes.some(c => c.checked), disabled, title, children: palettes },
        scheme(contrast.id, contrast.name, contrast.icon, contrast.desc),
        scheme(print.id, print.name, print.icon, print.desc),
    ];
}

/* ── The canvases, by tab id ─────────────────────────────────────────────── */

const views = new Map<string, CanvasView>();
const listeners = new Set<() => void>();

/** A canvas publishes what it shows each time that changes; the View menu re-renders on it. */
export function publishCanvasView(tabId: string, view: CanvasView): void {
    views.set(tabId, view);
    listeners.forEach(l => l());
}

/** On unmount. Only the view still published is withdrawn: a remount of the same tab may have replaced it. */
export function retractCanvasView(tabId: string, view: CanvasView): void {
    if (views.get(tabId) !== view) return;
    views.delete(tabId);
    listeners.forEach(l => l());
}

export function canvasViewOf(tabId: string | null | undefined): CanvasView | null {
    return tabId ? views.get(tabId) ?? null : null;
}

/** Also fires on ACTIVE_TAB: the active tab moves without any canvas publishing. */
export function subscribeCanvasViews(listener: () => void): () => void {
    listeners.add(listener);
    const onTab = () => listener();
    if (typeof window !== 'undefined') window.addEventListener(JjodelEvents.ACTIVE_TAB, onTab);
    return () => {
        listeners.delete(listener);
        if (typeof window !== 'undefined') window.removeEventListener(JjodelEvents.ACTIVE_TAB, onTab);
    };
}

/** The canvas of the tab `resolveTabId` names (the View menu passes the dock's active tab), null when none is one. */
export function useCanvasViewOf(resolveTabId: () => string | null): CanvasView | null {
    return useSyncExternalStore(subscribeCanvasViews, () => canvasViewOf(resolveTabId()));
}
