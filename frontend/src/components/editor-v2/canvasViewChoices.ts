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
import type { NotationMode, ActiveColorScheme, CustomColorScheme, NodeStyle, ColorSet, ActiveColorSet } from './types';
import { CUSTOM_PALETTE_PREFIX, DEFAULT_COLOR_SET, DEFAULT_NODE_STYLE, readActiveColorSet, readNodeStyle } from './types';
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
 * `readActiveColorSet`, so an unknown one counts as absent and the end of the chain is the default. A custom palette id
 * is a set while `isCustomSet` says the palette exists (P-2026-11-30-1750); without it, none is.
 */
export function openingAbstractSyntaxLook(
    tabId: string | null | undefined, storage?: Storage | null, isCustomSet: (id: string) => boolean = () => false,
): { nodeStyle: NodeStyle; colorSet: ActiveColorSet } {
    const nodeStyle = openingViewPref<string>(tabId, 'nodeStyle', v => readNodeStyle(v) === v, DEFAULT_NODE_STYLE, storage);
    const colorSet = openingViewPref<string>(tabId, 'colorSet', v => readActiveColorSet(v, isCustomSet) === v, DEFAULT_COLOR_SET, storage);
    return { nodeStyle: readNodeStyle(nodeStyle), colorSet: readActiveColorSet(colorSet, isCustomSet) };
}

/**
 * The color schemes folded into a pair (P-2026-11-30-1438): a stored one opens as `default` with the node style and
 * color set below, each axis unless the tab stores its own. They are no longer listed; their SCSS stays, unreachable,
 * until the deletion lane. The five curated palettes joined them on Alfonso's decision of 2026-11-30 15:24: no pair of
 * their own, so they open on the tab's pair or the default one (memo point 6).
 */
export const RETIRED_COLOR_SCHEMES: Readonly<Record<string, { readonly nodeStyle?: NodeStyle; readonly colorSet?: ColorSet }>> = {
    monochrome: { colorSet: 'slate' },
    'high-contrast': { colorSet: 'high-contrast' },
    print: { nodeStyle: 'ink', colorSet: 'slate' },
    sapphire: {},
    amethyst: {},
    jade: {},
    terracotta: {},
    crimson: {},
};

/**
 * What a canvas of the tab `tabId` opens on, color scheme and pair together (P-2026-11-30-1438), in the shape of
 * `openingNotationView`: the stored scheme (the tab's, else the global key) with a retired one mapped to `default`,
 * and each axis from the tab's own value, else the mapping, else `openingAbstractSyntaxLook`. `isValidScheme` is the
 * caller's. The global key is mapped on every read, never rewritten.
 *
 * A stored scheme `custom-<uuid>` (P-2026-11-30-1750) opens as `default`: with that palette as the set and the tab's own
 * style while `isCustomSet` says it exists, with the tab's pair or the default pair once it is gone.
 */
export function openingColorView(
    tabId: string | null | undefined, isValidScheme: (value: string) => boolean, storage?: Storage | null,
    isCustomSet: (id: string) => boolean = () => false,
): { colorScheme: ActiveColorScheme; nodeStyle: NodeStyle; colorSet: ActiveColorSet } {
    const isCustomScheme = (v: string) => v.startsWith(CUSTOM_PALETTE_PREFIX);
    const stored = openingViewPref<ActiveColorScheme>(tabId, 'colorScheme', v => isValidScheme(v) || isCustomScheme(v), 'default', storage);
    const look = openingAbstractSyntaxLook(tabId, storage, isCustomSet);
    if (isCustomScheme(stored)) {
        return { colorScheme: 'default', nodeStyle: look.nodeStyle, colorSet: isCustomSet(stored) ? stored : look.colorSet };
    }
    if (!Object.prototype.hasOwnProperty.call(RETIRED_COLOR_SCHEMES, stored)) return { colorScheme: stored, ...look };
    const mapped = RETIRED_COLOR_SCHEMES[stored];
    const own = tabId ? tabViewPrefsOf(tabId) : undefined;
    const ownStyle = own?.nodeStyle !== undefined && readNodeStyle(own.nodeStyle) === own.nodeStyle;
    const ownSet = own?.colorSet !== undefined && readActiveColorSet(own.colorSet, isCustomSet) === own.colorSet;
    return {
        colorScheme: 'default',
        nodeStyle: ownStyle ? look.nodeStyle : mapped.nodeStyle ?? look.nodeStyle,
        colorSet: ownSet ? look.colorSet : mapped.colorSet ?? look.colorSet,
    };
}

/** The node styles of the abstract syntax (P-2026-11-30-1438), listed by View › Style. */
export const NODE_STYLE_OPTIONS: ReadonlyArray<{ readonly id: NodeStyle; readonly name: string; readonly desc: string; readonly icon: string }> = [
    { id: 'bar',   name: 'Accent bar', desc: 'White node, colored top bar', icon: 'bi-window' },
    { id: 'ink',   name: 'Ink',        desc: 'Outline only, no fills',      icon: 'bi-square' },
    { id: 'solid', name: 'Solid',      desc: 'Filled header',               icon: 'bi-square-fill' },
];

/**
 * The color sets of the abstract syntax (P-2026-11-30-1438), listed first by View › Colors and by the palette editor.
 * The icons are those of the schemes they replace: Default, Monochrome, High Contrast.
 */
export const COLOR_SET_OPTIONS: ReadonlyArray<{ readonly id: ColorSet; readonly name: string; readonly icon: string }> = [
    { id: 'blue',          name: 'Blue',          icon: 'bi-palette' },
    { id: 'slate',         name: 'Slate',         icon: 'bi-circle-half' },
    { id: 'high-contrast', name: 'High contrast', icon: 'bi-brightness-high' },
];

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
    /** The node style of the abstract syntax (P-2026-11-30-1343); read by `styleChoices`. */
    readonly nodeStyle: NodeStyle;
    /** The color set of the abstract syntax (P-2026-11-30-1343), a custom palette id too (P-2026-11-30-1750); read by `colorChoices`. */
    readonly colorSet: ActiveColorSet;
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
    /** Sets the node style of the abstract syntax (P-2026-11-30-1343); called by `styleChoices`. */
    setNodeStyle(style: NodeStyle): void;
    /** Sets the color set of the abstract syntax (P-2026-11-30-1343), a custom palette id too (P-2026-11-30-1750); called by `colorChoices`. */
    setColorSet(set: ActiveColorSet): void;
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

/** Why View › Style is disabled on a viewpoint, built like COLORS_DISABLED_TITLE (P-2026-11-30-1438). */
export const STYLE_DISABLED_TITLE = 'The active viewpoint defines the node look. Switch to Abstract syntax to change it';
/**
 * Why View › Style was disabled while a custom palette was active (P-2026-11-30-1438). Unused since a custom palette is
 * a color set (P-2026-11-30-1750). TODO: cleanup in the deletion lane.
 */
export const STYLE_PALETTE_TITLE = 'A custom palette has its own node look. Choose Blue, Slate or High contrast to pick a style';

/**
 * The style entries (P-2026-11-30-1438): the three node styles, the tab's checked while the scheme is `default`. A
 * viewpoint draws its own nodes, so the styles are inert while one is shown. A custom palette is a color set since
 * P-2026-11-30-1750 and no longer disables them.
 */
export function styleChoices({ state, actions }: CanvasView): ViewChoice[] {
    const onDefault = state.colorScheme === 'default';
    const title = state.shownViewpointId !== '' ? STYLE_DISABLED_TITLE : undefined;
    return NODE_STYLE_OPTIONS.map(o => ({
        key: 'style:' + o.id, value: o.id, label: o.name, desc: o.desc, icon: o.icon,
        checked: onDefault && state.nodeStyle === o.id,
        disabled: title !== undefined, title,
        run: () => actions.setNodeStyle(o.id),
    }));
}

/**
 * The color entries (P-2026-11-30-1438): the three color sets, the custom palettes under «Your palettes» after a
 * hairline, then «Manage palettes…». Default, Monochrome, High Contrast, Print and the five curated palettes are no
 * longer listed; a stored one opens as a pair (`openingColorView`). PALETTE_OPTIONS stays in ColorSchemeSelector,
 * unread here, until the deletion lane.
 */
export function colorChoices({ state, actions }: CanvasView): ViewChoice[] {
    // As before: a viewpoint defines its own colors, so the scheme is inert while one is shown.
    const disabled = state.shownViewpointId !== '';
    const title = disabled ? COLORS_DISABLED_TITLE : undefined;
    const sets: ViewChoice[] = COLOR_SET_OPTIONS.map(o => ({
        key: 'colorset:' + o.id, value: o.id, label: o.name, icon: o.icon, disabled, title,
        checked: state.colorScheme === 'default' && state.colorSet === o.id,
        run: () => { actions.setColorScheme('default'); actions.setColorSet(o.id); },
    }));
    const custom: ViewChoice[] = state.customPalettes.map((p, i) => ({
        key: 'color:' + p.id, value: p.id, label: p.name, icon: 'bi-gem', disabled, title,
        section: i === 0 ? CUSTOM_PALETTES_SECTION : undefined, sep: i === 0 ? true : undefined,
        // A custom palette is a color set (P-2026-11-30-1750): picked and checked like the three above.
        checked: state.colorScheme === 'default' && state.colorSet === p.id,
        run: () => { actions.setColorScheme('default'); actions.setColorSet(p.id); },
    }));
    return [
        ...sets,
        ...custom,
        { key: 'color:manage', value: '', label: 'Manage palettes…', icon: 'bi-sliders', checked: false, sep: true, disabled, title, run: () => actions.managePalettes() },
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
