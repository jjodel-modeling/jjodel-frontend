import { Fragment, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useSelector } from 'react-redux';
import type { NotationMode, ActiveColorScheme, CustomColorScheme, NodeStyle, ActiveColorSet } from './types';
import { DEFAULT_COLOR_SET, DEFAULT_NODE_STYLE } from './types';
import ColorSchemeSelector from './components/ColorSchemeSelector';
import HighlightPalette from './components/HighlightPalette';
// Geometry of the portalled syntax menu. Imported, not re-derived: this helper is the
// one implementation `InlineObjectSelect`, `InlineEnumSelect` and `ReferencePicker`
// already share, so the flip-up, the viewport clamp and the `fixed` frame stay one
// thing. A fourth copy is exactly what the prompt asked not to write.
import { computeListStyle } from './components/InlineObjectSelect';
import { LayoutMode, getSavedLayoutMode, saveLayoutMode } from '../abstract/Dock';
import { isProjectOverviewPage } from '../../utils/navigationUtils';
import { Defaults, isDataManagerViewpoint, isDataManagerViewpointId, LPointerTargetable, LViewPoint, store } from '../../joiner';
import type { DViewPoint, LModel } from '../../joiner';
import {
    DATA_MANAGER_OPTION_ICON,
    DATA_MANAGER_OPTION_LABEL,
    DATA_MANAGER_OPTION_VALUE,
    isDataManagerOption,
    isTextualOption,
    TEXTUAL_OPTION_ICON,
    TEXTUAL_OPTION_VALUE,
    textualLanguageNameOf,
    textualOptionLabel,
} from './dataManagerOption';
import { codegenAvailable, useCodegenEnabled } from '../../codegen/setting';
import { activateViewpoint } from '../../utils/lastViewpoint';
import DockManager from '../abstract/DockManager';
import { saveViewpointPreference } from '../abstract/tabs/EditorSwitch';
import { useEditorContextSafe } from './contexts/EditorContext';
import EditorBar, { RepresentationSwitch } from './EditorBar';
import LanguageChip, { languageName as languageChipName } from './LanguageChip';
import { languageTabTarget } from '../abstract/tabs/languageOfTab';
import { textAvailability } from './representationSwitch';
import { JjodelEvents } from '../../events/registry';
import { runValidationOnModel } from '../../model/validation/validationContext';
import { publishValidationProblems } from './problems/validationToProblems';
import { buildVertexResolver } from './problems/vertexResolver';
import { buildValidationSignature, noteValidationRun, resetFreshness } from './problems/validationFreshness';
import { useValidationFreshness } from './problems/ValidationFreshnessSync';
// The syntax chip, its popover and View › Syntax read one entry list (P-2026-11-20-2310).
import { COLOR_SET_OPTIONS, NOTATION_OPTIONS, publishCanvasView, retractCanvasView, syntaxChipChoices, syntaxChipLabel, syntaxChipLabels } from './canvasViewChoices';
import type { CanvasView, CanvasViewActions, ConcreteSyntaxOption, ViewChoice } from './canvasViewChoices';
import ToolbarOverflow, { useOverflowFit } from './ToolbarOverflow';
import type { OverflowEntry } from './ToolbarOverflow';
import './CanvasViewControls.scss';
// TODO: cleanup — `ValidationPill` is no longer rendered here (2026-08-26). The import is
// dropped, the component is not: it is the only conformance summary in the codebase and
// the aggregated Problems panel it defers to (WP2-D) is still to be built.

interface ToolbarProps {
    /** The inactive pane of a split: every control disabled, tooltips kept (P-2026-11-08-2045). */
    commandsDisabled?: boolean;
    snapEnabled: boolean;
    onToggleSnap: () => void;
    // TODO: cleanup — `onFitView` has had no call site since the fit button left the
    // command group (2026-08-26). Kept, with the prop EditorV2 passes, until the bar
    // is settled at screen: the handler behind it is one line and reinstating the
    // button must not mean re-plumbing it.
    onFitView: () => void;
    onDeleteSelected: () => void;
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
    notation: NotationMode;
    onNotationChange: (notation: NotationMode) => void;
    onAutoLayout?: () => void;
    onDuplicateSelected?: () => void;
    colorScheme: ActiveColorScheme;
    onColorSchemeChange: (scheme: ActiveColorScheme) => void;
    /** Whether the abstract syntax nodes show their members (P-2026-11-29-1740); absent is shown. Published only. */
    showMembers?: boolean;
    /** Sets it on the tab's canvas (P-2026-11-29-1740); reached only through the published canvas view. */
    onShowMembersChange?: (show: boolean) => void;
    /** The node style of the abstract syntax (P-2026-11-30-1343); absent is the default. Published only. */
    nodeStyle?: NodeStyle;
    /** Sets it on the tab's canvas (P-2026-11-30-1343); reached only through the published canvas view. */
    onNodeStyleChange?: (style: NodeStyle) => void;
    /** The color set of the abstract syntax (P-2026-11-30-1343), a custom palette id too (P-2026-11-30-1750); absent is the default. */
    colorSet?: ActiveColorSet;
    /** Sets it on the tab's canvas (P-2026-11-30-1343); reached through the published canvas view and the palette editor. */
    onColorSetChange?: (set: ActiveColorSet) => void;
    customPalettes: CustomColorScheme[];
    onCreateCustomPalette: (name: string, seed: string) => void;
    onRenamePalette: (id: string, name: string) => void;
    onDeletePalette: (id: string) => void;
    // Zoom controls
    zoomLevel?: number;
    onZoomIn?: () => void;
    onZoomOut?: () => void;
    onResetZoom?: () => void;
    /** Split Right (R-MT-30): a new editor group right of this one, holding a copy of the tab. Omitted: no icon. */
    onSplitRight?: () => void;
    // Alignment (inline — replaces undo/redo group when 2+ selected)
    selectedCount?: number;
    onAlignLeft?: () => void;
    onAlignCenterV?: () => void;
    onAlignRight?: () => void;
    onAlignTop?: () => void;
    onAlignCenterH?: () => void;
    onAlignBottom?: () => void;
    onDistributeH?: () => void;
    onDistributeV?: () => void;
    /** Metamodel tab. Also picks the `M` / `m` letter of the identity badge. */
    isMetamodel?: boolean;
    /** Open model id — resolves the model name shown in the identity block, flush right. */
    modelId?: string;
    /** Il DGraph aperto sul canvas. Serve al solo comando Validate, per tradurre l'id di
     *  un'istanza in quello del suo DVertex e accendere il pallino sul nodo (R-VAL-18):
     *  il registro dei problemi e' chiavato per id di nodo React Flow, che e' il vertice.
     *  Assente — nessun grafo aperto — le violazioni restano nella lista e sul rail. */
    graphId?: string | null;
    editorMode?: 'flow' | 'classic' | 'split';
    hasViewpoint?: boolean;
    onEditorModeChange?: (mode: 'flow' | 'classic' | 'split') => void;
    // Highlight mode palette (rendered only when highlight mode is active)
    highlightModeActive?: boolean;
    activeHighlightColor?: number;
    onSelectHighlightColor?: (n: number) => void;
    onClearHighlights?: () => void;
    /** The dock tab this canvas renders in: the View menu finds the canvas of the active tab by it (P-2026-11-20-2310).
     *  Omitted (the standalone route): the canvas is not offered to the View menu. */
    tabId?: string;
}

/* ── Syntax picker (NAV2) ────────────────────────────────────────────────────
   The entries of the viewpoint picker, and the ids the listbox needs.

   The VOCABULARY is NAV1's, unchanged: the empty string is «Abstract syntax», one
   entry per non-system `DViewPoint`, and the `@data-manager` sentinel last. What
   NAV2 adds is what a native `<option>` could not carry — a glyph per entry, and a
   selected state drawn in the ratified cyan.

   `bi-eye` for the concrete syntaxes because that is already the viewpoint glyph in
   this bar: it sits on the picker itself and on every entry of the views menu beside
   it. `bi-diagram-3` for the abstract syntax is the class-diagram glyph the notation
   selector uses for `uml`, the notation abstract syntax draws through. */
interface SyntaxEntry {
    /** The value handed to `handleViewpointChange`: '' , a viewpoint id, or the sentinel. */
    value: string;
    label: string;
    /** Bootstrap class, without the `bi ` prefix. */
    icon: string;
    /** A hairline is drawn ABOVE this entry. Not an entry of its own — see below. */
    sep?: boolean;
}

const ABSTRACT_SYNTAX_ENTRY: SyntaxEntry = { value: '', label: 'Abstract syntax', icon: 'bi-diagram-3' };
const VIEWPOINT_ENTRY_ICON = 'bi-eye';

// The textual entry (R-TXT-23, P-2026-11-02-0040) opens a tab whose module lives in src/codegen/, reached by dynamic
// import only (R-GEN-2, scripts/gates/check-codegen-lazy.ts). Under the build flag, as EditorV2's `CODEGEN_BUILD`:
// without `VITE_CODEGEN=true` Vite turns the literal into `undefined === 'true'` and Rollup drops the import. The bare
// text `import.meta.env.X` is the form Vite replaces; tsconfig has no vite/client types, hence the ts-ignore.
// @ts-ignore
const CODEGEN_BUILD: boolean = import.meta.env.VITE_CODEGEN === 'true';

/** The name of the metamodel `modelId` is an instance of, '' when there is none: the textual entry's default label. */
function metamodelNameOf(lookup: Readonly<Record<string, any>> | undefined, modelId: string | undefined): string {
    const mm = modelId ? lookup?.[lookup?.[modelId]?.instanceof] : undefined;
    return typeof mm?.name === 'string' ? mm.name : '';
}

/** `aria-controls` / `aria-activedescendant` need ids, and the listbox is portalled onto
 *  `document.body` — outside the toolbar's subtree, where a scoped id would not help. One
 *  picker is on screen per active pane, so a constant is enough. */
const SYNTAX_LISTBOX_ID = 'toolbar-syntax-listbox';
const syntaxOptionId = (i: number) => `toolbar-syntax-option-${i}`;

/** One button of the bar's left zone, in priority order, with the entry the overflow lists when it leaves the bar
 *  (P-2026-11-20-2310). `group` is the bordered group it draws in; a run of the same group draws as one. */
interface BarItem {
    readonly key: string;
    readonly group: 'align' | 'history' | 'layout' | 'selection' | 'rules' | 'validate' | 'views';
    readonly node: ReactNode;
    readonly entry: OverflowEntry;
}

const LAYOUT_DISABLED_TITLE = 'Layout controls only available with the flow editor';

// NOTATION_OPTIONS moved to canvasViewChoices.ts (P-2026-11-20-2310): the chip and the View menu read it there.

/**
 * Compact toolbar (Row 2) for the editor.
 *
 * Layout:
 * [↶][↷][⧉][🗑] | VIEW [Structured ▾] [Theme: X ▾] | LAYOUT [⊞][⊟] | [👁 Abstract syntax ▾] | ——spacer—— | ┌[−] 100% [+] ┊ [»]┐ │(m) model_1            ⌄
 *
 * The viewpoint selector is the syntax control (R-IRN-10): it replaced the separate
 * [● Abstract syntax] pill that used to sit beside it and only restated its state.
 *
 * The right end is the chrome of the canvas as a surface (2026-08-26): one bordered
 * group for zoom and the rail collapse, then the identity of the open model. It
 * absorbed the rail's own 44px header, which used to repeat that identity a second
 * time one column over.
 *
 * Revision 2b: that identity is no longer an item flush with the bar's right edge but
 * a CELL the width of the rail below it (`--jj-rail-width`), sharing the rail's left
 * hairline — so the bar is split into a canvas zone, which the command group closes,
 * and a rail zone, which the model name heads. Collapse the rail and the cell goes
 * with it, leaving the group flush right as before.
 */
// SVG icons for alignment tools (moved from AlignmentToolbar)
const AlignIcons = {
    left: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="1" y="1" width="1.5" height="14" rx="0.5" />
            <rect x="4" y="3" width="10" height="3" rx="0.5" />
            <rect x="4" y="9" width="7" height="3" rx="0.5" />
        </svg>
    ),
    centerV: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="7.25" y="1" width="1.5" height="14" rx="0.5" opacity="0.4" />
            <rect x="2" y="3" width="12" height="3" rx="0.5" />
            <rect x="3.5" y="9" width="9" height="3" rx="0.5" />
        </svg>
    ),
    right: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="13.5" y="1" width="1.5" height="14" rx="0.5" />
            <rect x="2" y="3" width="10" height="3" rx="0.5" />
            <rect x="5" y="9" width="7" height="3" rx="0.5" />
        </svg>
    ),
    top: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="1" y="1" width="14" height="1.5" rx="0.5" />
            <rect x="3" y="4" width="3" height="10" rx="0.5" />
            <rect x="9" y="4" width="3" height="7" rx="0.5" />
        </svg>
    ),
    centerH: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="1" y="7.25" width="14" height="1.5" rx="0.5" opacity="0.4" />
            <rect x="3" y="2" width="3" height="12" rx="0.5" />
            <rect x="9" y="3.5" width="3" height="9" rx="0.5" />
        </svg>
    ),
    bottom: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="1" y="13.5" width="14" height="1.5" rx="0.5" />
            <rect x="3" y="2" width="3" height="10" rx="0.5" />
            <rect x="9" y="5" width="3" height="7" rx="0.5" />
        </svg>
    ),
    distributeH: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="1" y="1" width="1.5" height="14" rx="0.5" opacity="0.4" />
            <rect x="13.5" y="1" width="1.5" height="14" rx="0.5" opacity="0.4" />
            <rect x="4" y="3" width="3" height="10" rx="0.5" />
            <rect x="9" y="5" width="3" height="6" rx="0.5" />
        </svg>
    ),
    distributeV: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="1" y="1" width="14" height="1.5" rx="0.5" opacity="0.4" />
            <rect x="1" y="13.5" width="14" height="1.5" rx="0.5" opacity="0.4" />
            <rect x="3" y="4" width="10" height="3" rx="0.5" />
            <rect x="5" y="9" width="6" height="3" rx="0.5" />
        </svg>
    ),
};

function Toolbar({
    commandsDisabled,
    snapEnabled,
    onToggleSnap,
    onFitView,
    onDeleteSelected,
    onUndo,
    onRedo,
    canUndo,
    canRedo,
    notation,
    onNotationChange,
    onAutoLayout,
    onDuplicateSelected,
    colorScheme,
    onColorSchemeChange,
    showMembers,
    onShowMembersChange,
    nodeStyle,
    onNodeStyleChange,
    colorSet,
    onColorSetChange,
    customPalettes,
    onCreateCustomPalette,
    onRenamePalette,
    onDeletePalette,
    zoomLevel,
    onZoomIn,
    onZoomOut,
    onResetZoom,
    onSplitRight,
    selectedCount = 0,
    onAlignLeft,
    onAlignCenterV,
    onAlignRight,
    onAlignTop,
    onAlignCenterH,
    onAlignBottom,
    onDistributeH,
    onDistributeV,
    isMetamodel = false,
    modelId,
    graphId,
    editorMode,
    hasViewpoint = false,
    onEditorModeChange,
    highlightModeActive = false,
    activeHighlightColor = 1,
    onSelectHighlightColor,
    onClearHighlights,
    tabId,
}: ToolbarProps) {
    // Toggle is always rendered. When no viewpoint is active the buttons are
    // visible but inert (greyed out, "flow" stays highlighted as the default).
    const activeEditorMode = editorMode ?? 'flow';
    const modeToggleDisabled = !hasViewpoint;
    const layoutDisabled = editorMode === 'classic';
    // TODO: cleanup — the notation dropdown left the bar (P-2026-11-20-2310): `notationOpen`, `dropdownRef`,
    // `currentNotation`, `handleSelect` and their two closing effects have no reader since.
    const [notationOpen, setNotationOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    // TODO: cleanup — no reader since the fullscreen toggle was retired (2026-08-26).
    const prevPanelMode = useRef<LayoutMode>('sidebar');

    const currentNotation = NOTATION_OPTIONS.find(n => n.id === notation) ?? NOTATION_OPTIONS[0];

    // ── Viewpoint selector ──
    // The root `state.viewpoints` array is a different source from LProject.viewpoints:
    // the reducer pushes every DViewPoint into it (reducer.ts:465-469) and R-IRN-9 does
    // not reach it, so the seeded ids are filtered again here. Not a redundancy.
    //
    // The filter here is UNCONDITIONAL, unlike LProject.viewpoints, which keeps a
    // seeded viewpoint that holds authored views. The asymmetry is deliberate: this
    // array feeds a rendering selector, not a navigation tree. A `Default` holding
    // authored views is reached through the view tree, not activated as the viewpoint
    // things render through.
    //
    // The value shown is the tab's viewpoint (R-MT-1, multi-tab L2), from EditorContext; the root
    // only when no tab owns this canvas (the standalone route), as before.
    const editorContext = useEditorContextSafe();
    const rootViewpointId = useSelector((state: any) => state.viewpoint) as string;
    const tabViewpointId = editorContext?.viewpointId;
    const rawActiveViewpointId = (tabViewpointId === undefined ? rootViewpointId : tabViewpointId) as string;
    // Read through a ref by the picker handler, which keeps its `[modelId]` deps.
    const onTabViewpointChangeRef = useRef(editorContext?.onViewpointChange);
    onTabViewpointChangeRef.current = editorContext?.onViewpointChange;
    const viewpointPointers = useSelector((state: any) => state.viewpoints) as string[];
    const viewpoints = (viewpointPointers || [])
        .filter(ptr => !Defaults.isSystemViewpoint(ptr) && !isDataManagerViewpointId(ptr))
        .map(ptr => {
            try {
                const lVp = LPointerTargetable.fromPointer(ptr) as LViewPoint;
                if (!lVp) return null;
                // R-DMV-1: the Data Manager singleton is not a syntax of the canvas and
                // never becomes `state.viewpoint`. Excluded here and not only by pointer
                // above, because the pointer test answers «which one» and this one
                // answers «what kind»: a singleton reached through a path that did not
                // set the fixed id would still be caught.
                if (isDataManagerViewpoint(lVp.__raw as any)) return null;
                return { id: ptr, name: lVp.name || 'Unnamed' };
            } catch { return null; }
        }).filter(Boolean) as Array<{ id: string; name: string }>;

    // A saved project can carry a system viewpoint as the active one: measured,
    // examples/statechartplus.ts has activeViewpoint = Pointer_ViewPointDefault, and
    // get_activeViewpoint falls back to the seeded id when the field is empty
    // (classes.ts:3334). Since the filter above leaves it without an <option>, a
    // controlled <select> would set selectedIndex to -1 and draw EMPTY rather than
    // falling back to the first entry. Reading it as "no viewpoint" shows
    // "Abstract syntax" instead. Read-only on purpose: writing here would mutate
    // activeViewpoint on every open of an old project.
    const activeViewpointId = Defaults.isSystemViewpoint(rawActiveViewpointId)
        ? '' : rawActiveViewpointId;

    // On a metamodel the list is not rendered, so an active viewpoint would be a value
    // without an <option> — the same empty-select failure the line above exists to
    // prevent, reached from the other direction. Collapsing it to '' also keeps the
    // --active state off, which is correct: M2 renders in abstract syntax whatever the
    // project-global viewpoint happens to be. The store is not written.
    // The `|| ''` is the render boundary, not a normalization: the root carries `null` for "no
    // viewpoint" since 2.228 (R-IRN-21), isSystemViewpoint(null) is false so the line above lets it
    // through, and value={null} would turn the controlled <select> into an uncontrolled one — React
    // warns and the selection stops tracking the store. Coerced here and nowhere upstream.
    const shownViewpointId = isMetamodel ? '' : (activeViewpointId || '');
    // The textual entry shows only when the setting and the build flag are on (R-GEN-2), in Advanced mode (3.2,
    // P-2026-11-15-1730): Redux `advanced`, reactive in this tab.
    const codegenAdvanced = useSelector((state: any) => !!state.advanced) as boolean;
    const codegenEnabled = codegenAvailable(useCodegenEnabled(), codegenAdvanced) && CODEGEN_BUILD;
    const metamodelName = useSelector((state: any) => metamodelNameOf(state.idlookup, modelId)) as string;
    // The language's name, when the metamodel's syntax annotations set one (R-TXT-25 (12)): the entry's label then.
    const languageName = useSelector((state: any) => textualLanguageNameOf(state.idlookup, modelId)) as string | null;

    // ── VIEW group enablement ──
    // Notation and Theme govern the abstract-syntax rendering. As soon as a concrete-syntax
    // viewpoint is active they no longer decide how anything draws — the viewpoint does
    // (R-IRN-10: the viewpoint selector IS the syntax control) — so leaving them live would
    // offer a choice with no effect. Keyed on shownViewpointId, not on the raw root: '' is
    // exactly "Abstract syntax", and the metamodel case collapses to '' one line above, which
    // keeps the controls live on M2 where abstract syntax is all there is.
    const viewControlsDisabled = !!shownViewpointId;

    // The picker carries one synthetic entry, «Data manager», which is NOT a viewpoint
    // (dataManagerOption.ts says why). It is intercepted HERE, before `activateViewpoint`,
    // so the sentinel never reaches `state.viewpoint` and no fake DViewPoint is needed.
    //
    // The manager is not mounted here: this delegates to `DockManager.openManager`, the
    // same door the models rail uses (LeftBar.tsx), and `DockManager.open` activates a tab
    // whose id already exists — so picking the entry twice, or picking it on a model whose
    // manager was opened from the rail, converges on ONE tab instead of remounting.
    //
    // The picker stays controlled on `shownViewpointId`, so it snaps back to the active
    // syntax on the next render. That is correct and not a bug to fix: the canvas tab this
    // toolbar belongs to keeps rendering that syntax underneath, and the manager tab is a
    // sibling of it, not a mode of it. Going back to a syntax means activating the canvas
    // tab — the manager tab is left open, never closed from here.
    const handleViewpointChange = useCallback((vpId: string) => {
        if (isDataManagerOption(vpId)) {
            if (!modelId) return;
            try {
                const lm = LPointerTargetable.fromPointer(modelId) as LModel;
                if (lm) DockManager.openManager(lm);
            } catch (e) {
                console.warn('[Toolbar] Data manager: model not resolvable', modelId, e);
            }
            return;
        }
        // The textual entry is not a viewpoint either: it opens the read-only Text tab, a sibling of the canvas tab as
        // the manager is. The label is read from the store here, so the handler keeps its `[modelId]` deps.
        if (isTextualOption(vpId)) {
            if (!modelId) return;
            const lookup = (store.getState() as any).idlookup;
            const label = textualOptionLabel(metamodelNameOf(lookup, modelId), textualLanguageNameOf(lookup, modelId));
            if (CODEGEN_BUILD) void import('../../codegen/textual/ui/openTextualTab').then(m => m.openTextualTab(modelId, label));
            return;
        }
        activateViewpoint(vpId || null);
        // Q2: the pick is this tab's viewpoint too; the root and the project follow it because
        // the tab whose picker is used is the focused one.
        onTabViewpointChangeRef.current?.(vpId || null);
        // The pick is this model's preference and no other's: the mounted EditorSwitch of every
        // open tab sees the root change, so the write lives here, with the picker (R-MT-16).
        // isMetamodel stays out of the deps: it is fixed for a given modelId.
        if (modelId && !isMetamodel) saveViewpointPreference(modelId, vpId || null);
    }, [modelId]);

    // The Text entry of the bar's `Diagram | Text` (R-MT-35, P-2026-11-20-1610): the picker's textual entry through
    // another door, so the Text tab opens, or comes forward, exactly as it does from the picker.
    const textEntry = textAvailability({ isMetamodel: !!isMetamodel, modelId, textualEnabled: codegenEnabled });
    const openTextView = useCallback(() => handleViewpointChange(TEXTUAL_OPTION_VALUE), [handleViewpointChange]);

    // ── The picker itself: a custom listbox, no longer a <select> (NAV2) ──
    //
    // Only the SURFACE changed. The vocabulary above, `handleViewpointChange`, the
    // sentinel interception and the convergence on one manager tab are NAV1's, and this
    // block calls into them unmodified — a viewpoint id still reaches `activateViewpoint`,
    // the sentinel still returns before it.
    //
    // Why a custom control at all: a native `<option>` renders text only, so the mock's
    // per-entry glyphs and the cyan selected row cannot live inside one. NAV1 said so and
    // left the glyph on the rail; NAV2 is the control that can hold it.
    //
    // What a `<select>` gave for free, and is therefore re-earned by hand below, item by
    // item — anything missing here is a REGRESSION against the control it replaces, not a
    // nicety skipped: `role=listbox` / `role=option` with `aria-selected` and
    // `aria-activedescendant`, arrows, Home, End, Enter, Space, Escape (which restores
    // focus to the trigger), Tab, and type-ahead.
    //
    // The separator is NOT an entry. In a `<select>` it had to be an `<option disabled>`,
    // the only rule a native list can draw; here it is a hairline `role="presentation"`
    // div, so it cannot be highlighted, cannot be counted into the indices the arrow keys
    // walk, and cannot be read out.
    const [syntaxOpen, setSyntaxOpen] = useState(false);
    /** Viewport rect of the trigger, read once at open: the panel is portalled onto
     *  `document.body` and framed `fixed`, so this is the only thing its geometry can be
     *  born from. */
    const [syntaxRect, setSyntaxRect] = useState<DOMRect | null>(null);
    const [syntaxHighlighted, setSyntaxHighlighted] = useState(0);
    const syntaxTriggerRef = useRef<HTMLButtonElement>(null);
    const syntaxListRef = useRef<HTMLDivElement>(null);
    /** Type-ahead buffer and the moment it was last fed. A `<select>` jumps to the entry
     *  whose label starts with what you type, and repeating one letter cycles the entries
     *  that start with it; without this the custom control is strictly worse than the one
     *  it replaces on a list of ten viewpoints. */
    const syntaxTypeahead = useRef<{ buf: string; at: number }>({ buf: '', at: 0 });

    const syntaxEntries: SyntaxEntry[] = [ABSTRACT_SYNTAX_ENTRY];
    if (!isMetamodel) {
        for (const vp of viewpoints) {
            syntaxEntries.push({ value: vp.id, label: vp.name, icon: VIEWPOINT_ENTRY_ICON });
        }
        // Same guard as NAV1: off on metamodels, which have no instances and whose manager
        // `DockManager.openManager` refuses anyway, and off without a `modelId`, which is
        // what the entry has to resolve to open the tab.
        if (modelId) {
            // One hairline above the synthetic entries: the textual one first when codegen is on, then the manager.
            if (codegenEnabled) {
                syntaxEntries.push({
                    value: TEXTUAL_OPTION_VALUE,
                    label: textualOptionLabel(metamodelName, languageName),
                    icon: TEXTUAL_OPTION_ICON,
                    sep: true,
                });
            }
            syntaxEntries.push({
                value: DATA_MANAGER_OPTION_VALUE,
                label: DATA_MANAGER_OPTION_LABEL,
                icon: DATA_MANAGER_OPTION_ICON,
                sep: !codegenEnabled,
            });
        }
    }
    /** What the trigger reads. Falls back to «Abstract syntax» for the same reason the
     *  `<select>` was normalized to '' upstream: an active id with no entry would otherwise
     *  leave the control blank. */
    // TODO: cleanup — the eye trigger's label, no reader since the chip reads `chipLabel` (P-2026-11-20-2310).
    const currentSyntax = syntaxEntries.find(e => e.value === shownViewpointId) ?? ABSTRACT_SYNTAX_ENTRY;

    // ── The canvas view: what this canvas shows and the setters it already has (P-2026-11-20-2310) ──
    // The picker's vocabulary after «Abstract syntax» is the concrete part of the one syntax list; the five notations
    // take the place of «Abstract syntax» itself. The chip's popover and View › Syntax both render `syntaxChoices`,
    // and the View menu reaches this canvas through the registry, by tab id. No state of its own: notation and colors
    // stay EditorV2's, the viewpoint stays the tab's.
    const concreteSyntaxes: ConcreteSyntaxOption[] = syntaxEntries.slice(1).map(e => ({
        value: e.value,
        label: e.label,
        icon: e.icon,
        opensTab: isTextualOption(e.value) || isDataManagerOption(e.value),
    }));
    const concreteSignature = concreteSyntaxes.map(c => `${c.value}\u0001${c.label}\u0001${c.opensTab ? 1 : 0}`).join('\u0002');
    /** The bar's viewport rect while View › Colors › Manage palettes… holds ColorSchemeSelector open under it. */
    const [paletteManagerRect, setPaletteManagerRect] = useState<DOMRect | null>(null);
    const viewActionsRef = useRef<CanvasViewActions | null>(null);
    viewActionsRef.current = {
        setNotation: onNotationChange,
        pickSyntax: handleViewpointChange,
        setColorScheme: onColorSchemeChange,
        setShowMembers: show => onShowMembersChange?.(show),
        setNodeStyle: style => onNodeStyleChange?.(style),
        setColorSet: set => onColorSetChange?.(set),
        managePalettes: () => {
            const bar = syntaxTriggerRef.current?.closest('.editor-v2-toolbar');
            if (bar) setPaletteManagerRect(bar.getBoundingClientRect());
        },
    };
    // Stable, so what is published changes with what the canvas shows and not with every render of the bar.
    const viewActions = useMemo<CanvasViewActions>(() => ({
        setNotation: n => viewActionsRef.current?.setNotation(n),
        pickSyntax: v => viewActionsRef.current?.pickSyntax(v),
        setColorScheme: c => viewActionsRef.current?.setColorScheme(c),
        managePalettes: () => viewActionsRef.current?.managePalettes(),
        setShowMembers: s => viewActionsRef.current?.setShowMembers(s),
        setNodeStyle: s => viewActionsRef.current?.setNodeStyle(s),
        setColorSet: s => viewActionsRef.current?.setColorSet(s),
    }), []);
    // `concreteSyntaxes` is rebuilt every render; its signature is the dependency.
    const canvasView = useMemo<CanvasView>(() => ({
        state: { notation, colorScheme, customPalettes, shownViewpointId, concreteSyntaxes, showMembers: showMembers ?? true,
            nodeStyle: nodeStyle ?? DEFAULT_NODE_STYLE, colorSet: colorSet ?? DEFAULT_COLOR_SET },
        actions: viewActions,
    }), [notation, colorScheme, customPalettes, shownViewpointId, concreteSignature, viewActions, showMembers, nodeStyle, colorSet]);
    useEffect(() => {
        if (!tabId) return;
        publishCanvasView(tabId, canvasView);
        return () => retractCanvasView(tabId, canvasView);
    }, [tabId, canvasView]);
    // The popover adds «Show members» below the notations (P-2026-11-29-1741); View › Syntax stays `syntaxChoices`.
    const syntaxList = syntaxChipChoices(canvasView);
    const chipLabel = syntaxChipLabel(canvasView.state);
    const chipLabels = syntaxChipLabels(canvasView.state);
    const chipCurrent = chipLabels.indexOf(chipLabel);

    const openSyntaxMenu = () => {
        const el = syntaxTriggerRef.current;
        if (!el) return;
        setSyntaxRect(el.getBoundingClientRect());
        // The cursor opens on the syntax shown, never on the toggle's check.
        const i = syntaxList.findIndex(e => e.checked && !e.toggle);
        setSyntaxHighlighted(i >= 0 ? i : 0);
        syntaxTypeahead.current = { buf: '', at: 0 };
        setSyntaxOpen(true);
    };

    const pickSyntax = (choice: ViewChoice | undefined) => {
        // A disabled entry (Show members on a viewpoint) takes no pick, and the listbox stays open, as a <select> does.
        if (choice?.disabled) return;
        setSyntaxOpen(false);
        if (!choice) return;
        // Focus goes back to the trigger, as it does when a `<select>` closes — except for
        // the manager entry, which moves to another tab: pulling focus back onto a control
        // of the tab just left is worse than leaving it where the dock puts it. The textual entry opens a tab too.
        if (!choice.opensTab) syntaxTriggerRef.current?.focus();
        choice.run?.();
    };

    /* Closing. `mousedown` and not `click`: a press that starts inside the panel and ends
     * outside (dragging across a label) reaches `window` as a click on the document and
     * would close the panel mid-gesture. The trigger is excluded from "outside" or the
     * toggle would fight itself — mousedown closes, click reopens.
     *
     * Scroll, wheel and resize CLOSE instead of repositioning: the geometry is computed
     * once from the trigger's rect, and a `fixed` panel that stays put while its anchor
     * slides away is worse than a panel that is gone. Gestures INSIDE the panel are
     * ignored, or a long list could not be scrolled. Capture on BOTH add and remove — an
     * ancestor's scroll does not bubble, and a listener added in capture is not removed by
     * a bubble-phase removal.
     *
     * Escape is global and in capture for the reason §15.1 gives: Monaco stops keydown in
     * bubble phase, and this bar sits above editors that embed it. Mounted only while
     * open. */
    useEffect(() => {
        if (!syntaxOpen) return;
        const onDown = (e: MouseEvent) => {
            const t = e.target as Node;
            if (syntaxTriggerRef.current?.contains(t) || syntaxListRef.current?.contains(t)) return;
            setSyntaxOpen(false);
        };
        const onAnchorMove = (e: Event) => {
            if (syntaxListRef.current?.contains(e.target as Node)) return;
            setSyntaxOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            setSyntaxOpen(false);
            syntaxTriggerRef.current?.focus();
        };
        window.addEventListener('mousedown', onDown, true);
        window.addEventListener('keydown', onKey, true);
        window.addEventListener('scroll', onAnchorMove, true);
        window.addEventListener('wheel', onAnchorMove, true);
        window.addEventListener('resize', onAnchorMove);
        return () => {
            window.removeEventListener('mousedown', onDown, true);
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('scroll', onAnchorMove, true);
            window.removeEventListener('wheel', onAnchorMove, true);
            window.removeEventListener('resize', onAnchorMove);
        };
    }, [syntaxOpen]);

    // Focus the list on open, so the keyboard works without a second gesture — the same
    // rAF the inline selects use, because the portal is not in the DOM on the tick the
    // state flips.
    useEffect(() => {
        if (!syntaxOpen) return;
        const raf = requestAnimationFrame(() => syntaxListRef.current?.focus());
        return () => cancelAnimationFrame(raf);
    }, [syntaxOpen]);

    // Keep the highlighted entry inside the scroll box: with ten viewpoints the arrow keys
    // walk past the panel's max-height, and a highlight that cannot be seen is not one.
    useEffect(() => {
        if (!syntaxOpen) return;
        const items = syntaxListRef.current?.querySelectorAll('.toolbar-viewpoint-menu__option');
        (items?.[syntaxHighlighted] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' });
    }, [syntaxOpen, syntaxHighlighted]);

    /** Enter and Space open the menu because the trigger is a `<button>`; the arrows are
     *  what a `<select>` adds on top, and they open it too. */
    const onSyntaxTriggerKeyDown = (e: React.KeyboardEvent) => {
        // A metamodel has the five notations to choose from now, so the chip opens there too (P-2026-11-20-2310).
        if (syntaxOpen) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openSyntaxMenu(); }
    };

    const onSyntaxListKeyDown = (e: React.KeyboardEvent) => {
        e.stopPropagation();
        const last = syntaxList.length - 1;
        switch (e.key) {
            case 'ArrowDown': e.preventDefault(); setSyntaxHighlighted(h => Math.min(h + 1, last)); return;
            case 'ArrowUp': e.preventDefault(); setSyntaxHighlighted(h => Math.max(h - 1, 0)); return;
            case 'Home': e.preventDefault(); setSyntaxHighlighted(0); return;
            case 'End': e.preventDefault(); setSyntaxHighlighted(last); return;
            case 'Enter':
            case ' ': e.preventDefault(); pickSyntax(syntaxList[syntaxHighlighted]); return;
            case 'Escape': e.preventDefault(); setSyntaxOpen(false); syntaxTriggerRef.current?.focus(); return;
            case 'Tab': setSyntaxOpen(false); return;
            default: break;
        }
        // Type-ahead. One character restarts the search AFTER the current entry, so pressing
        // the same letter cycles; two or more within the window extend the buffer and search
        // from the current entry, so a longer prefix narrows instead of jumping.
        if (e.key.length !== 1 || e.altKey || e.ctrlKey || e.metaKey) return;
        const now = Date.now();
        const t = syntaxTypeahead.current;
        t.buf = now - t.at > 700 ? e.key : t.buf + e.key;
        t.at = now;
        const q = t.buf.toLowerCase();
        const from = q.length === 1 ? syntaxHighlighted + 1 : syntaxHighlighted;
        for (let k = 0; k < syntaxList.length; k++) {
            const i = (from + k) % syntaxList.length;
            if (syntaxList[i].label.toLowerCase().startsWith(q)) { setSyntaxHighlighted(i); break; }
        }
    };

    // ── Views menu (edit entry next to the selector) ──
    // The list is built at render straight from the store instead of through a selector:
    // it is only ever read while the menu is open, and opening it goes through this
    // component's own state, so the read always happens on a fresh render. `d.viewpoint`
    // is the same field the IR signature groups views by (irResolveCore.ts).
    // `hasIr` is what separates an IR viewpoint from a classic one: the menu edits IR
    // views, so a viewpoint with none of them gets no button at all.
    const [viewsMenuOpen, setViewsMenuOpen] = useState(false);
    const viewsMenuRef = useRef<HTMLDivElement>(null);

    const viewpointViews: Array<{ id: string; name: string; hasIr: boolean }> = [];
    if (shownViewpointId) {
        const st: any = store.getState();
        const lookup: any = st?.idlookup ?? {};
        for (const vid of (st?.viewelements ?? []) as string[]) {
            const d: any = lookup[vid];
            if (!d || d.viewpoint !== shownViewpointId) continue;
            viewpointViews.push({
                id: vid,
                name: d.name || 'Unnamed',
                hasIr: !!d.ir && typeof d.ir === 'object',
            });
        }
    }
    const showViewsMenu = !isMetamodel && !!shownViewpointId && viewpointViews.some(v => v.hasIr);

    const handleOpenViewsEditor = useCallback(() => {
        setViewsMenuOpen(false);
        const dVp = (store.getState() as any)?.idlookup?.[shownViewpointId];
        if (dVp) DockManager.openViewpoint(dVp as DViewPoint);
        // openViewpoint predates the rail's collapse model and does not expand it, and its
        // three existing callers are left alone. The expansion is asked for here, where the
        // entry needs to land on screen.
        window.dispatchEvent(new CustomEvent(JjodelEvents.PROPERTIES_SHOW));
    }, [shownViewpointId]);

    // Same two guards the notation dropdown has: click outside, and Escape.
    useEffect(() => {
        if (!viewsMenuOpen) return;
        const handleClick = (e: MouseEvent) => {
            if (viewsMenuRef.current && !viewsMenuRef.current.contains(e.target as Node)) {
                setViewsMenuOpen(false);
            }
        };
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setViewsMenuOpen(false);
        };
        document.addEventListener('mousedown', handleClick, true);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleClick, true);
            document.removeEventListener('keydown', handleKey);
        };
    }, [viewsMenuOpen]);

    // A menu left hanging open after its trigger stops rendering would still take clicks.
    useEffect(() => {
        if (!showViewsMenu) setViewsMenuOpen(false);
    }, [showViewsMenu]);

    // ── Layout mode state (synced via CustomEvent + localStorage) ──
    // TODO: cleanup — `layoutMode` is written by the listener below and read by nobody
    // since the fullscreen toggle was retired (2026-08-26). `handleLayoutModeChange` IS
    // still live: the `canvas-only` escape hatch below calls it.
    const [layoutMode, setLayoutMode] = useState<LayoutMode>(getSavedLayoutMode);

    useEffect(() => {
        const handleLayoutChange = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.mode) setLayoutMode(detail.mode);
        };
        window.addEventListener(JjodelEvents.LAYOUT_MODE_CHANGE, handleLayoutChange);
        return () => window.removeEventListener(JjodelEvents.LAYOUT_MODE_CHANGE, handleLayoutChange);
    }, []);

    const handleLayoutModeChange = useCallback((mode: LayoutMode, resetToDefault = false) => {
        setLayoutMode(mode);
        saveLayoutMode(mode);
        document.body.setAttribute('data-layout-mode', mode);
        window.dispatchEvent(new CustomEvent(JjodelEvents.LAYOUT_MODE_CHANGE, {
            detail: { mode, resetToDefault }
        }));
    }, []);

    // TODO: cleanup — no call site since the fullscreen toggle was retired (2026-08-26).
    const handleLayoutModeDoubleClick = useCallback((mode: LayoutMode) => {
        handleLayoutModeChange(mode, true);
    }, [handleLayoutModeChange]);

    // TODO: cleanup — same, `showLayoutControls` gated the fullscreen toggle only.
    const showLayoutControls = !isProjectOverviewPage();

    /**
     * Escape hatch for `canvas-only`, once (2026-08-26).
     *
     * The retired fullscreen button was the ONLY writer of that layout mode and the only
     * way out of it: `Navbar`'s own `handleLayoutModeChange` has no call site either, and
     * `properties-with-tree-view.scss:1487` hides BOTH the rail and its reopen pill under
     * `body[data-layout-mode="canvas-only"]`. Anyone whose localStorage holds that value
     * would open the app with no right column and no control able to bring it back.
     *
     * So the mode is normalised to the default on mount. It is not a migration in the
     * VersionFixer sense — the value is in localStorage, not in project state — and it is
     * self-clearing: with no writer left, nobody reaches `canvas-only` again.
     */
    useEffect(() => {
        if (getSavedLayoutMode() !== 'canvas-only') return;
        handleLayoutModeChange('split');
    }, [handleLayoutModeChange]);

    /**
     * Name of the model this editor tab is open on. Bounded walk up `father` to the
     * owning DModel — the raw D-layer read of CLAUDE.md §3.6, which does not wait on the
     * L-layer forward collections. Returns a primitive, so the toolbar does not re-render
     * on unrelated store writes.
     *
     * `modelId` is already the DModel in the common case; the walk covers the tab being
     * opened on something below it.
     */
    const editorTitle = useSelector((state: any) => {
        const lookup = state.idlookup || {};
        let id: string | undefined = modelId;
        for (let hops = 0; id && hops < 64; hops++) {
            const e = lookup[id];
            if (!e) return '';
            if (e.className === 'DModel') return e.name || '';
            id = e.father;
        }
        return '';
    });

    /**
     * L'id del DModel su cui girare la validazione. Stessa risalita di `editorTitle`
     * — `modelId` e' gia' il DModel nel caso comune, la risalita copre la tab aperta
     * su qualcosa piu' in basso — ma restituisce l'id invece del nome, perche' il
     * perimetro e' il MODELLO APERTO (R-VAL-14) e le regole si valutano sulle sue
     * istanze.
     */
    /** La modalita' Advanced, letta come booleano: l'ambiente delle regole vive li'
     *  (spec §7, progressive disclosure). */
    const advancedMode = useSelector((state: any) => !!state.advanced);

    const validationModelId = useSelector((state: any) => {
        const lookup = state.idlookup || {};
        let id: string | undefined = modelId;
        for (let hops = 0; id && hops < 64; hops++) {
            const e = lookup[id];
            if (!e) return '';
            if (e.className === 'DModel') return e.id || '';
            id = e.father;
        }
        return '';
    });

    /**
     * Il comando «Validate» (R-VAL, Step 3): esplicito, e nient'altro.
     *
     * Nessun debounce, nessuna rivalutazione automatica, nessun `AFTER_TRANSACTION`:
     * il costo della rivalutazione totale va misurato prima di renderla automatica
     * (spec §9), e finche' resta a comando quella misura non e' bloccante.
     *
     * Due uscite, e sono due cose diverse: le violazioni entrano nel registro dei
     * problemi come voci, l'esito intero va alla superficie che dichiara i TRE numeri
     * (R-VAL-14). Le non valutabili NON diventano voci del registro: sono un
     * contatore.
     */
    /**
     * L'ambiente di authoring delle regole (R-VAL, Step 4). Vive sul METAMODELLO, perche'
     * una regola predica su una classe M2, e in modalita' Advanced, perche' e' materia da
     * language designer (spec §7, progressive disclosure). Non e' nel rail: R-VAL-1 e
     * R-VAL-11 lo escludono per decisione, non per mancanza di spazio.
     */
    const handleOpenRules = useCallback(() => {
        window.dispatchEvent(new CustomEvent(JjodelEvents.VALIDATION_RULES_OPEN, {
            detail: { metamodelId: modelId ?? '', metamodelName: editorTitle },
        }));
    }, [modelId, editorTitle]);

    /**
     * LA dichiarazione di freschezza (R-VAL-18): una, accanto al comando che la produce,
     * mai sul nodo. Senza di questa il ritiro dei pallini sarebbe un difetto — l'assenza
     * di pallini sarebbe indistinguibile da un modello validato e pulito, che e' la
     * malattia di R-VAL-14 e R-VAL-17 un piano piu' in la'.
     */
    const freshness = useValidationFreshness(validationModelId);

    const handleValidate = useCallback(() => {
        const result = validationModelId ? runValidationOnModel(validationModelId) : null;
        if (!result) {
            // «Non ho potuto guardare» non e' «va tutto bene»: si torna a «mai validato»
            // e si ritirano le voci di un giro precedente, che non rispondono piu' di
            // niente (R-VAL-18).
            if (validationModelId) resetFreshness(validationModelId);
        }
        if (result) {
            // Il risolutore si costruisce QUI, una volta per comando, sullo stato del
            // momento: e' una fotografia di `idlookup` e non e' reattiva, quindi va
            // ricostruita a ogni giro. Il `graphId` e' cosa dell'editor e arriva come
            // prop; senza, il pallino sul canvas non si accende e le violazioni restano
            // nella lista e sul rail (R-VAL-18).
            const state = store.getState();
            const resolveVertex = buildVertexResolver(state.idlookup, graphId);
            publishValidationProblems(validationModelId, result.violations, resolveVertex);
            // La firma si prende QUI, sullo stato che il giro ha guardato, e non al primo
            // render successivo: fra la corsa e quel render c'e' una finestra, e una
            // modifica caduta li' dentro non verrebbe mai vista (R-VAL-18).
            noteValidationRun(
                validationModelId,
                result.violations.length,
                buildValidationSignature(state.idlookup),
            );
        }
        window.dispatchEvent(new CustomEvent(JjodelEvents.VALIDATION_RESULTS, {
            detail: result ? { ...result, modelId: validationModelId, modelName: editorTitle } : null,
        }));
    }, [validationModelId, editorTitle, graphId]);

    // Close dropdown on click outside
    useEffect(() => {
        if (!notationOpen) return;
        const handleClick = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setNotationOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClick, true);
        return () => document.removeEventListener('mousedown', handleClick, true);
    }, [notationOpen]);

    // Close dropdown on Escape
    useEffect(() => {
        if (!notationOpen) return;
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setNotationOpen(false);
        };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [notationOpen]);

    // A dropdown left hanging open under a now-disabled trigger would still take clicks.
    useEffect(() => {
        if (viewControlsDisabled) setNotationOpen(false);
    }, [viewControlsDisabled]);

    const handleSelect = useCallback((id: NotationMode) => {
        onNotationChange(id);
        setNotationOpen(false);
    }, [onNotationChange]);

    // ── The left zone, by priority (P-2026-11-20-2310) ──
    // Drawn in priority order, so the overflow trims from the end: undo, redo | grid, auto-layout | delete, duplicate |
    // rules or validate | views. At 2+ selected the ALIGN group stands in for undo, redo, delete and duplicate, as it
    // did. Every button carries the entry the overflow menu lists once it leaves the bar; none hides on selection.
    const glyph = (cls: string) => <i className={`bi ${cls}`} />;
    const alignMode = selectedCount >= 2 && !!onAlignLeft;
    const barItems: BarItem[] = [];
    if (alignMode) {
        const align = (key: string, label: string, svg: ReactNode, onClick: (() => void) | undefined, divider = false) => barItems.push({
            key,
            group: 'align',
            node: (
                <Fragment key={key}>
                    {divider && <div className="toolbar-align-divider" />}
                    <button className="toolbar-btn" onClick={onClick} title={label}>{svg}</button>
                </Fragment>
            ),
            entry: { key, label, icon: svg, onClick },
        });
        align('align-left', 'Align left', AlignIcons.left, onAlignLeft);
        align('align-center-v', 'Align center (vertical axis)', AlignIcons.centerV, onAlignCenterV);
        align('align-right', 'Align right', AlignIcons.right, onAlignRight);
        align('align-top', 'Align top', AlignIcons.top, onAlignTop, true);
        align('align-center-h', 'Align center (horizontal axis)', AlignIcons.centerH, onAlignCenterH);
        align('align-bottom', 'Align bottom', AlignIcons.bottom, onAlignBottom);
        if (selectedCount >= 3 && onDistributeH) {
            align('distribute-h', 'Distribute horizontally', AlignIcons.distributeH, onDistributeH, true);
            align('distribute-v', 'Distribute vertically', AlignIcons.distributeV, onDistributeV);
        }
    } else {
        barItems.push({
            key: 'undo',
            group: 'history',
            node: (
                <button key="undo" className="toolbar-btn" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
                    {glyph('bi-arrow-counterclockwise')}
                </button>
            ),
            entry: { key: 'undo', label: 'Undo', icon: glyph('bi-arrow-counterclockwise'), onClick: onUndo, disabled: !canUndo },
        });
        barItems.push({
            key: 'redo',
            group: 'history',
            node: (
                <button key="redo" className="toolbar-btn" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
                    {glyph('bi-arrow-clockwise')}
                </button>
            ),
            entry: { key: 'redo', label: 'Redo', icon: glyph('bi-arrow-clockwise'), onClick: onRedo, disabled: !canRedo },
        });
    }
    const snapLabel = snapEnabled ? 'Disable snap to grid' : 'Enable snap to grid';
    barItems.push({
        key: 'snap',
        group: 'layout',
        node: (
            <button key="snap" className={`toolbar-btn ${snapEnabled ? 'active' : ''}`} onClick={onToggleSnap}
                    disabled={layoutDisabled} title={layoutDisabled ? LAYOUT_DISABLED_TITLE : snapLabel}>
                {glyph('bi-grid-3x3')}
            </button>
        ),
        entry: { key: 'snap', label: snapLabel, icon: glyph('bi-grid-3x3'), onClick: onToggleSnap, disabled: layoutDisabled },
    });
    if (onAutoLayout) {
        barItems.push({
            key: 'auto-layout',
            group: 'layout',
            node: (
                <button key="auto-layout" className="toolbar-btn" onClick={onAutoLayout} disabled={layoutDisabled}
                        title={layoutDisabled ? LAYOUT_DISABLED_TITLE : 'Auto layout'}>
                    {glyph('bi-diagram-3')}
                </button>
            ),
            entry: { key: 'auto-layout', label: 'Auto layout', icon: glyph('bi-diagram-3'), onClick: onAutoLayout, disabled: layoutDisabled },
        });
    }
    if (!alignMode) {
        barItems.push({
            key: 'delete',
            group: 'selection',
            node: (
                <button key="delete" className="toolbar-btn danger" onClick={onDeleteSelected} title="Delete selected (Delete/Backspace)">
                    {glyph('bi-trash')}
                </button>
            ),
            entry: { key: 'delete', label: 'Delete selected', icon: glyph('bi-trash'), onClick: onDeleteSelected, danger: true },
        });
        if (onDuplicateSelected) {
            barItems.push({
                key: 'duplicate',
                group: 'selection',
                node: (
                    <button key="duplicate" className="toolbar-btn" onClick={onDuplicateSelected} title="Duplicate selected">
                        {glyph('bi-copy')}
                    </button>
                ),
                entry: { key: 'duplicate', label: 'Duplicate selected', icon: glyph('bi-copy'), onClick: onDuplicateSelected },
            });
        }
    }
    // REGOLE DI VALIDAZIONE (R-VAL, Step 4): solo sui metamodelli e solo in Advanced, come prima.
    if (isMetamodel && advancedMode && !!modelId) {
        barItems.push({
            key: 'rules',
            group: 'rules',
            node: (
                <button key="rules" className="toolbar-btn" onClick={handleOpenRules} title="Validation rules of this metamodel">
                    {glyph('bi-list-check')}
                </button>
            ),
            entry: { key: 'rules', label: 'Validation rules', icon: glyph('bi-list-check'), onClick: handleOpenRules },
        });
    }
    // VALIDATE (R-VAL, Step 3): solo sui modelli, come prima. The freshness pill goes with the button; in the overflow
    // its state is the entry's second line.
    const freshnessText = freshness.status === 'never' ? 'Not validated'
        : freshness.status === 'stale' ? 'Changed since validation'
        : freshness.violationCount === 0 ? 'No violations'
        : `${freshness.violationCount} ${freshness.violationCount === 1 ? 'violation' : 'violations'}`;
    if (!isMetamodel && !!validationModelId) {
        barItems.push({
            key: 'validate',
            group: 'validate',
            node: (
                <Fragment key="validate">
                    <button
                        className="toolbar-btn"
                        onClick={handleValidate}
                        title="Validate the open model against the active rules"
                    >
                        <i className="bi bi-shield-check" />
                    </button>
                    {/* I tre stati sono distinti a vista, e «mai validato» non e'
                        «pulito»: il verde arriva solo dopo un giro che ha guardato. */}
                    {freshness.status === 'never' && (
                        <span
                            className="validation-freshness validation-freshness--never"
                            title="This model has not been validated in this session. No dots means nothing has been checked."
                        >
                            <i className="bi bi-shield" aria-hidden="true" /> Not validated
                        </span>
                    )}
                    {freshness.status === 'fresh' && (
                        <span
                            className={`validation-freshness validation-freshness--${freshness.violationCount > 0 ? 'violated' : 'clean'}`}
                            title={freshness.violationCount > 0
                                ? 'Validated against the active rules. The dots on the canvas are the violations of this run.'
                                : 'Validated against the active rules: no violations.'}
                        >
                            <i
                                className={`bi ${freshness.violationCount > 0 ? 'bi-shield-exclamation' : 'bi-shield-check'}`}
                                aria-hidden="true"
                            />{' '}
                            {freshness.violationCount === 0
                                ? 'No violations'
                                : `${freshness.violationCount} ${freshness.violationCount === 1 ? 'violation' : 'violations'}`}
                        </span>
                    )}
                    {freshness.status === 'stale' && (
                        <span
                            className="validation-freshness validation-freshness--stale"
                            title="The model or the rules changed after the last run: the dots were withdrawn rather than left to age. Validate again."
                        >
                            <i className="bi bi-shield-slash" aria-hidden="true" /> Changed since validation
                        </span>
                    )}
                </Fragment>
            ),
            entry: { key: 'validate', label: 'Validate', icon: glyph('bi-shield-check'), onClick: handleValidate, desc: freshnessText },
        });
    }
    // The views menu (bi-pencil) edits the views of the viewpoint shown: an editing command, so it stays in the bar.
    if (showViewsMenu) {
        barItems.push({
            key: 'views',
            group: 'views',
            node: (
                <Fragment key="views">
                    <div className="notation-selector" ref={viewsMenuRef}>
                        <button
                            className="toolbar-dropdown-btn toolbar-dropdown-btn--icon"
                            onClick={() => setViewsMenuOpen(prev => !prev)}
                            title="Edit the views of this viewpoint"
                            aria-haspopup="menu"
                            aria-expanded={viewsMenuOpen}
                        >
                            <i className="bi bi-pencil" />
                        </button>
                        {viewsMenuOpen && (
                            <div className="notation-selector__dropdown">
                                {viewpointViews.map(v => (
                                    <button
                                        key={v.id}
                                        className="notation-selector__option"
                                        onClick={() => { setViewsMenuOpen(false); DockManager.openView(v.id); }}
                                    >
                                        <i className="bi bi-eye" />
                                        <div>
                                            <div className="notation-selector__option-name">{v.name}</div>
                                        </div>
                                    </button>
                                ))}
                                <button
                                    className="notation-selector__option"
                                    onClick={handleOpenViewsEditor}
                                >
                                    <i className="bi bi-pencil-square" />
                                    <div>
                                        <div className="notation-selector__option-name">Open views editor</div>
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>
                </Fragment>
            ),
            entry: {
                key: 'views',
                label: 'Views of this viewpoint',
                icon: glyph('bi-pencil'),
                children: [
                    ...viewpointViews.map(v => ({ key: 'view:' + v.id, label: v.name, icon: glyph('bi-eye'), onClick: () => DockManager.openView(v.id) })),
                    { key: 'views-editor', label: 'Open views editor', icon: glyph('bi-pencil-square'), onClick: handleOpenViewsEditor },
                ],
            },
        });
    }

    // How many fit: the scroll box of the bar is measured, the buttons that do not fit become the overflow's entries.
    const overflowRef = useRef<HTMLSpanElement>(null);
    // The language chip (R-LN-3, P-2026-12-10-1730) is first in the left zone and never overflows: its label is in the
    // signature, so a rename of the language refits the buttons after it. Shown only where textual notation is on (Q3).
    const showLanguageChip = codegenEnabled && !!tabId;
    const languageChipLabel = useSelector((s: any) => {
        if (!showLanguageChip || !s?.idlookup) return '';
        const target = languageTabTarget(tabId!, s.idlookup);
        return target ? languageChipName(s.idlookup, target.metamodelId) : '';
    });
    const fitSignature = barItems.map(i => i.key).join(',') + '|' + freshnessText + '|' + (highlightModeActive ? 'h' : '')
        + '|' + chipLabels.join('\u0001') + '|' + languageChipLabel;
    const fit = useOverflowFit(barItems.length, fitSignature, overflowRef);
    const overflowEntries = barItems.slice(fit).map(i => i.entry);
    const barRuns: Array<{ group: BarItem['group']; nodes: ReactNode[] }> = [];
    for (const item of barItems.slice(0, fit)) {
        const last = barRuns[barRuns.length - 1];
        if (last && last.group === item.group) last.nodes.push(item.node);
        else barRuns.push({ group: item.group, nodes: [item.node] });
    }
    const renderRun = (run: { group: BarItem['group']; nodes: ReactNode[] }) => {
        switch (run.group) {
            case 'align':
                return (
                    <div className="toolbar-group toolbar-group--align">
                        <span className="toolbar-group__label">ALIGN</span>
                        {run.nodes}
                        <span className="toolbar-selection-count">{selectedCount} selected</span>
                    </div>
                );
            case 'layout':
                return (
                    <div className="toolbar-group toolbar-group--labeled">
                        <span className="toolbar-group__label">LAYOUT</span>
                        {run.nodes}
                    </div>
                );
            case 'views':
                return <div className="toolbar-viewpoint-group">{run.nodes}</div>;
            default:
                return <div className="toolbar-group">{run.nodes}</div>;
        }
    };

    return (
        // The shared editor bar (R-MT-38, P-2026-11-20-1610): editing actions left, zoom in the middle, the representation,
        // Split Right and the rail collapse right, the rail's identity cell after them. The root and the fieldset keep the
        // classes the sheets are written against; the inactive pane of a split disables every control at once.
        <EditorBar className="editor-v2-toolbar" controlsClassName="editor-v2-toolbar__commands" disabled={!!commandsDisabled}
                   ariaLabel="Diagram editor"
            left={<>
            {/* The VIEW group (notation, colors) and the eye left this zone (P-2026-11-20-2310): the syntax is the chip
                at the right end, both are View › Syntax and View › Colors in the topbar. What stays is editing. */}
            {showLanguageChip && languageChipLabel && (
                <>
                    <LanguageChip tabId={tabId!} current={isMetamodel ? 'metamodel' : null} />
                    {barRuns.length > 0 && <div className="toolbar-separator" />}
                </>
            )}
            {barRuns.map((run, i) => (
                <Fragment key={run.group}>
                    {i > 0 && <div className="toolbar-separator" />}
                    {renderRun(run)}
                </Fragment>
            ))}

            {/* Highlight mode palette — only while highlight mode is active. Never in the overflow. */}
            {highlightModeActive && (
                <>
                    {barRuns.length > 0 && <div className="toolbar-separator" />}
                    <HighlightPalette
                        activeColor={activeHighlightColor}
                        onSelect={(n) => onSelectHighlightColor?.(n)}
                        onClear={() => onClearHighlights?.()}
                    />
                </>
            )}

            <ToolbarOverflow rootRef={overflowRef} entries={overflowEntries} />
            </>}
            middle={<>
            {/* Retired from this bar on 2026-08-26, and not relocated:
                — the conformance pill (`ValidationPill`), whose counts read as a
                  notifications badge next to the identity of the open model. The
                  per-node badges on the canvas and the status bar's conformance dot
                  remain. `ValidationPill` itself is left in the tree, unrendered.
                — the fullscreen / show-panel toggle, which drove layout mode
                  `canvas-only`. It read as a second way of doing what the rail
                  collapse below does, so one of the two had to go. See the
                  `canvas-only` normalisation effect above for the escape hatch. */}

            {/* Classic shutdown (Fase 5a): the flow/classic/split mode toggle is
                gone — concrete syntax renders via the IR interpreter behind the
                active viewpoint. TODO: cleanup — remove editorMode/hasViewpoint/
                onEditorModeChange plumbing once the removal layer lands. */}

            {/* ── Command group: one bordered box, at the right end of the CANVAS zone ──
                Zoom out / level / zoom in, a hairline, then the rail collapse.
                The two families sit together because they are the only two controls
                that act on the CANVAS AS A SURFACE rather than on its contents — the
                hairline keeps "how big is what I see" apart from "how much room does
                it get".

                Since 2b it is no longer flush with the toolbar's right edge: the rail
                cell below claims that end, and the group stops just short of the rail
                boundary. With the rail collapsed the cell is not rendered and the group
                falls back to being the last item, i.e. flush right again — the spacer
                above it does that on its own, no branch here. */}
            <div className="toolbar-commands">
                {onZoomOut && onZoomIn && onResetZoom && zoomLevel !== undefined && (
                    <>
                        <button
                            className="toolbar-commands__btn"
                            onClick={onZoomOut}
                            title="Zoom out"
                        >
                            <i className="bi bi-dash" />
                        </button>
                        <button
                            className="toolbar-commands__level"
                            onClick={onResetZoom}
                            title="Reset zoom to 100%"
                        >
                            {zoomLevel}%
                        </button>
                        <button
                            className="toolbar-commands__btn"
                            onClick={onZoomIn}
                            title="Zoom in"
                        >
                            <i className="bi bi-plus" />
                        </button>
                    </>
                )}
                {/* Fit to view retired from this group on 2026-08-26 (mockup 1c): the
                    group is zoom and nothing else. The level button beside it does NOT
                    fit the view: it runs `handleActiveResetZoom` (EditorV2.tsx), which
                    calls `activeController.setZoom(1)` — an absolute 100%, no fit, no
                    recentering. `handleFitView` (`fitView({padding, maxZoom: 1,
                    duration: 200})`) is a separate handler, not reachable from this group. */}
            </div>
            </>}
            right={<>
            {/* R-MT-35: the other tab of the same artifact, the Text tab of a model; Text disabled on a metamodel. */}
            {/* The syntax chip (P-2026-11-20-2310): the syntax this canvas shows, the eye's job, in the zone that never
                scrolls. As wide as its longest label, every label stacked in one cell, so a change does not shift the
                bar. The popover is the picker's listbox, with the notations folded in. */}
            <button
                ref={syntaxTriggerRef}
                type="button"
                className={'syntax-chip' + (shownViewpointId ? ' syntax-chip--active' : '')}
                aria-haspopup="listbox"
                aria-expanded={syntaxOpen}
                aria-controls={SYNTAX_LISTBOX_ID}
                aria-label={`Syntax: ${chipLabel}`}
                title="Change syntax"
                onClick={() => (syntaxOpen ? setSyntaxOpen(false) : openSyntaxMenu())}
                onKeyDown={onSyntaxTriggerKeyDown}
            >
                <span className="syntax-chip__labels" aria-hidden="true">
                    {chipLabels.map((label, i) => (
                        <span key={i} className={'syntax-chip__label' + (i === chipCurrent ? ' syntax-chip__label--current' : '')}>{label}</span>
                    ))}
                </span>
                <i className="bi bi-chevron-down syntax-chip__chevron" aria-hidden="true" />
            </button>
            {/* Portalled onto `document.body`, and `fixed` from the trigger's rect.
                Inside the bar it would be clipped: the toolbar is a flex row in an
                rc-dock pane, the trap the Columns panel of 10k hit from the other
                side of the app. The portal also settles the rail: the views menu
                beside this one is anchored right because the rail overlay is
                `position: fixed` on <body> and forms a stacking context ABOVE the
                toolbar's, so its 900 paints over a 1000 that lives inside the bar.
                A panel that is itself on <body> is that overlay's sibling, and
                `computeListStyle`'s z-index 10000 then means what it says.

                The theme lives on `html[data-theme]`, so the tokens follow the panel
                out of the subtree; its rules are flat BEM classes, not descendants of
                `.editor-v2-toolbar`, and reach it by construction. */}
            {syntaxOpen && syntaxRect && createPortal(
                <div
                    id={SYNTAX_LISTBOX_ID}
                    ref={syntaxListRef}
                    className="toolbar-viewpoint-menu"
                    role="listbox"
                    aria-label="Syntax"
                    aria-activedescendant={syntaxOptionId(syntaxHighlighted)}
                    tabIndex={0}
                    style={computeListStyle(syntaxRect)}
                    onKeyDown={onSyntaxListKeyDown}
                >
                    {syntaxList.map((entry, i) => (
                        <Fragment key={entry.key}>
                            {entry.sep && (
                                <div className="toolbar-viewpoint-menu__sep" role="presentation" />
                            )}
                            {entry.section && (
                                <div className="toolbar-viewpoint-menu__section" role="presentation">{entry.section}</div>
                            )}
                            <div
                                id={syntaxOptionId(i)}
                                className={'toolbar-viewpoint-menu__option'
                                    + (i === syntaxHighlighted ? ' toolbar-viewpoint-menu__option--highlighted' : '')}
                                role="option"
                                aria-selected={entry.toggle ? false : entry.checked}
                                aria-checked={entry.toggle ? entry.checked : undefined}
                                aria-disabled={entry.disabled || undefined}
                                title={entry.title}
                                onClick={() => pickSyntax(entry)}
                                onMouseEnter={() => setSyntaxHighlighted(i)}
                            >
                                <i className={`bi ${entry.icon} toolbar-viewpoint-menu__icon`} aria-hidden="true" />
                                <span className="toolbar-viewpoint-menu__label">{entry.label}</span>
                                {entry.desc && <span className="toolbar-viewpoint-menu__desc">{entry.desc}</span>}
                                {entry.checked && (
                                    <i className="bi bi-check-lg toolbar-viewpoint-menu__check" aria-hidden="true" />
                                )}
                            </div>
                        </Fragment>
                    ))}
                </div>,
                document.body,
            )}
            {/* View › Colors › Manage palettes…: the palette editor ColorSchemeSelector already holds, mounted open
                under the bar, and gone when it closes. */}
            {paletteManagerRect && createPortal(
                <div
                    className="toolbar-palette-manager"
                    style={{ left: paletteManagerRect.left + 8, top: paletteManagerRect.top, height: paletteManagerRect.height }}
                >
                    <ColorSchemeSelector
                        defaultOpen
                        onOpenChange={(open) => { if (!open) setPaletteManagerRect(null); }}
                        disabled={viewControlsDisabled}
                        colorScheme={colorScheme}
                        onColorSchemeChange={onColorSchemeChange}
                        customPalettes={customPalettes}
                        onCreateCustomPalette={onCreateCustomPalette}
                        onRenamePalette={onRenamePalette}
                        onDeletePalette={onDeletePalette}
                        colorSetOptions={COLOR_SET_OPTIONS}
                        colorSet={colorSet ?? DEFAULT_COLOR_SET}
                        onColorSetChange={set => onColorSetChange?.(set)}
                    />
                </div>,
                document.body,
            )}
            <RepresentationSwitch active="diagram" text={textEntry} onText={openTextView} />
            {/* R-MT-38: zoom moved to the middle zone, its own box; Split Right and the rail collapse shared this one,
                so the hairline that kept zoom apart from them went with it.
                The rail collapse left the bar on 2026-11-21 (P-2026-11-20-2250): the rail is one column for every
                canvas open, so its toggle lives on the rail (`.rail-collapse-toggle` in PropertiesWithTreeView.tsx),
                and a collapsed rail leaves only its reopen button, floating, as the way back. It moved, it did not go
                (R-MT-39). The box is
                rendered only with Split Right in it, so it never stands empty. */}
            {onSplitRight && (
                <div className="toolbar-commands">
                    {/* Split Right (R-MT-30): the only way to make an editor group, as in VS Code. */}
                    <button
                        className="toolbar-commands__btn"
                        onClick={onSplitRight}
                        aria-label="Split editor right"
                        title="Split Right"
                    >
                        <i className="bi bi-layout-split" />
                    </button>
                </div>
            )}
            </>}
            /* The identity cell at the end of the bar (revision 2b: badge, name, inert chevron) is gone at every width
               and rail state (Alfonso's visual check, P-2026-11-20-1610, R-MT-38): the tab already names the artifact
               and carries its letter badge, so the cell repeated it. Its styles stay in EditorV2.scss (Rule 9).
               What stays is the room it held: the rail overlay starts inside this bar's band (its top does not count
               the tab strip), so without an empty reserve as wide as the rail, Split Right and the rail collapse
               would sit under the rail and take no click (measured at 1600: hit test on `.tree-scope-bar`).
               Rendered in every rail state since P-2026-11-20-2250: a collapsed rail leaves only its reopen button over
               this bar's right end, and the rail writer publishes the room it needs as --jj-rail-reopen-width, so the
               reserve follows that or the rail width with no branch here. */
            trailing={<span className="editor-bar__rail-reserve" aria-hidden="true" />}
        />
    );
}

export default Toolbar;
