import React, { useCallback, useRef, useState, useMemo, useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { useSelector } from 'react-redux';
import { createPortal } from 'react-dom';
import { isAdvancedMode } from '../../hooks/useInterfaceMode';
import {
    ReactFlow,
    MiniMap,
    useNodesState,
    useEdgesState,
    useReactFlow,
    useUpdateNodeInternals,
    ReactFlowProvider,
    useStoreApi,
    useStore,
    SelectionMode,
    ConnectionMode,
    PanOnScrollMode,
    applyEdgeChanges,
    type Node,
    type Edge,
    type EdgeChange,
    type Connection,
    type NodeTypes,
    type EdgeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import ClassNode from './nodes/ClassNode';
import EnumNode from './nodes/EnumNode';
import PackageNode from './nodes/PackageNode';
import ObjectNode from './nodes/ObjectNode';
import UnifiedEdge from './edges/UnifiedEdge';
import PalettePanel from './panels/PalettePanel';
// PropertiesPanel removed — properties editing is handled by the dock-based Info panel
import Toolbar from './Toolbar';
import { useIRContainment, useIRInteractionPlan } from './viewpoint/ir/useIRContainment';
import { applyIRPaletteFilter, deriveDroppableChildMetaclasses, matchConnectRules, type IRConnectRuleMatch, type IRInteractionPlan } from './viewpoint/ir/irInteraction';
import IRContainmentHulls from './viewpoint/ir/IRContainmentHulls';
import { clearSyntheticEdgeSelection, getIREdgeAnchorOverride, hydrateIREdgeAnchorOverrides, irEdgeLayoutFromOverride, setIREdgeAnchorOverride, setSyntheticEdgeSelected, type IRAnchorOverride } from './viewpoint/ir/irEdgeInteraction';
import { hydrateCollapsed, isCollapsed } from './viewpoint/ir/irCollapseState';
import { computeIRSignature, getIRIndex, resolveObjectAsEdgeView, resolveIRView } from './viewpoint/ir/irResolveCore';
import { irViewpointArg } from './viewpoint/ir/irResolve';
import { makeReadCtx } from './viewpoint/ir/irReadCtxLproxy';
import { descendantsOf, setDragPointer } from './viewpoint/ir/irContainment';
import {
    compositionSlotFor, containedInSlot, createOwnerSlotOf, isRootFathered, nextValues, ownerSlotForNewObject, planDrop,
    resolveDropTarget, slotAccepts, slotRefOf, terminalSlotOf, type DropCandidate, type MembershipEnd, type MembershipOp,
} from './viewpoint/ir/irMembership';
import { useActiveEditor, CLASSIC_ZOOM_MIN, CLASSIC_ZOOM_MAX, type ZoomController } from './ActiveEditorContext';
import ContextMenu, { type ContextMenuItem } from './ContextMenu';
import { useHistory } from './hooks/useHistory';
import { useAlignment } from './hooks/useAlignment';
import { useAutoAnchor, computeAnchorsWithHysteresis, getNodeRect, computeGeometricAnchorsForAllEdges } from './hooks/useAutoAnchor';
import { computeLaneShifts, laneEdgesFromLayout, setLaneShifts } from './utils/edgeLanes';
import { reduceReLayout, countReferenceEdges, INITIAL_RELAYOUT_STATE, type ReLayoutState, type ReLayoutEvent } from './utils/reLayoutWatcher';
import { shouldAutoLayoutOnOpen } from './utils/autoLayoutOnOpen';
import { clientCentre } from './utils/canvasCentre';
import { orderSelection, sameIdList, resolveElementIds, type CanvasSelectionDetail } from './utils/canvasSelection';
import { revealViewport } from './utils/revealNode';
// Viewport-only helper (F3): reserve room for the floating overlay in fit/centering.
import { fitPadding, getCanvasRightInset, useFitViewOptions } from './viewportInset';
import { openViewportFallback, type NodeRect } from './openViewport';
import { canRenderOnlyVisible } from './onlyRenderVisible';
import { allMeasured, decorateUnmeasured, isDecorated, shouldDecorate, undecorate, type DecorationEntry } from './unmeasuredNodes';
import { getActiveLayoutKey, getLayoutKeyFor } from './viewpoint/layout/vertexLayoutAdapter';
import { readVertexLayout } from './viewpoint/layout/vertexLayout';
import { EditorContext } from './contexts/EditorContext';
import { HighlightProvider, type HighlightState } from './contexts/HighlightContext';
import { getNextFreeHandleIndex, computePortDistribution } from './utils/portDistribution';
import { distributeWithApproachSwitch } from './utils/approachSideSwitch';
import { getSideFromHandle } from './utils/edgeUtils';
import { isMetamodelConnectionValid } from './utils/connectionValidity';

import type { ClassNodeData, EnumNodeData, PackageNodeData, ObjectNodeData, ReferenceEdgeData, InheritanceEdgeData, CompositionEdgeData, InstanceReferenceEdgeData, AnchorConfig, ReferenceKind, NotationMode, ColorScheme, ActiveColorScheme, NodeStyle, ActiveColorSet } from './types';
import { readNodeStyle, readActiveColorSet, abstractSyntaxLookClasses, DEFAULT_COLOR_SET } from './types';

import { EdgeTypePopup, type EdgeTypeChoice } from './components/EdgeTypePopup';
import { M1ReferencePopup } from './components/M1ReferencePopup';
import { useJjomSync } from './hooks/useJjomSync';
import { useM1ReferenceEdges } from './hooks/useM1ReferenceEdges';
import { useLayoutAutosave } from './hooks/useLayoutAutosave';
import { createCustomPalette, customPaletteExists, deleteCustomPalette, isCustomPaletteId, renameCustomPalette, useCustomPalettes } from './hooks/customPaletteStore';
import { useJjomSelection } from './hooks/useJjomSelection';
import { useEditorMode, type MetaclassInfo, type MetaclassReference } from './hooks/useEditorMode';
import { useClassRemoval } from './hooks/useClassRemoval';
import { clabjectPropertyGroup, classDragPayload, classDropRequest, classElementPlan, classRail, createClassElement, creationOptions, generalizationSlot, instanceObjectRecord, instantiate, instantiateLink, linkOptions, linkRecord, objectRecord, ONTO_DRAG_MIME, ontoDragPayload, ontoDropRequest, ontoLevelOf, ontoRailSections, propertyPlan, selectionTakesProperty, syncSlots, syncSlotsPlan, viewCentre, type ClassElementPlan, type CreationOption, type LinkOption, type PropertyPlan } from './hooks/instantiate';
import { CLASS_RAIL_HINTS, type ClassRailGroup, type ClassRailKind } from '../../model/ontological/classRail';
import OntoBindingModal from './onto/OntoBindingModal';
import type { OntoBinding } from '../../model/ontological/bindingCodec';
import { useConformanceGuard } from '../../model/conformance/useConformanceGuard';
import { useOrphanFeatures } from './hooks/useOrphanFeatures';
import { UniquenessProblemSync } from './problems/UniquenessProblemSync';
import { ConformanceProblemSync } from './problems/ConformanceProblemSync';
import { InstantiationProblemSync } from './problems/InstantiationProblemSync';
import { SimCheckProblemSync } from './problems/SimCheckProblemSync';
import { DcnProblemSync } from './problems/DcnProblemSync';
import { ValidationFreshnessSync } from './problems/ValidationFreshnessSync';
import { getSyncMode, markDropCreated, suppressSingleton, unsuppressSingleton, clearSuppressedSingletons, getSuppressedSingletonIds, getEdgeRefId, clearCanvasEdgePair } from './sync/syncState';
import {
    syncPositionToJjom,
    syncPositionBatchToJjom,
    syncSizeToJjom,
    syncSizeBatchToJjom,
    syncSizeResetToJjom,
    syncIREdgeLayoutToJjom,
    syncEdgeLayoutToJjom,
    syncInheritanceEdge,
    syncReferenceEdge,
    syncDeleteVertex,
    syncDeleteEdge,
    syncDeleteReferenceById,
    resolveObjectAsEdge,
    syncDeleteObjectAsEdge,
    syncCreateClass,
    syncCreateEnum,
    syncCreatePackage,
    syncCreateObject,
    syncCreateCompositionLink,
    syncCreateReferenceLink,
    planSlotAppend,
    syncEdgeRefKind,
    syncRemoveAttribute,
    syncRemoveOperation,
    nextUniqueName,
    getModelInfo,
    setModelName,
    setModelUri,
    reconcileJjomAfterUndoRedo,
} from './sync/canvasToJjom';
import { computeElkLayout, computeElkAutoLayout, setElkRoutes, measureOutsideLabels, labelPathSamples, CLASS_VIEW_PROFILE, type ElkLayoutProfile, type ElkLabelInput, type ElkRoute } from './utils/elkLayout';
import { computeContainedAutoLayout } from './utils/elkContainers';
import { DERIVED_LAYOUT_KEY, DERIVED_ROLE_PREFIX } from './viewpoint/derive/notations';
import { rafThrottle, cancelThrottle } from '../../utils/DragThrottle';
import { getCompositionChildOptions, getCompatibleReferences, getCompatibleContainmentRefs, isDropCompatible, type CompatibleReference } from './utils/compositionCompat';
import { mergeEdgeAnchorChange } from './utils/syncPatchIdentity';
import { LPointerTargetable, store, DState, SetRootFieldAction, DVertex, GraphSize, GraphPoint, SetFieldAction, DeleteElementAction, TRANSACTION, U, DUser, UndoAction, RedoAction, statehistory } from '../../joiner';
import { beginUndoGroup, endUndoGroup } from '../../redux/reducer/reducer';
import { jjomVertexToRFNode } from './utils/jjomTransformers';
import { getDraggedMetaclassId } from './utils/dragState';
import { paneAcceptsPaletteDrop, paneEventVerdict, paneIsInactive, paneIsUnderRail, type PaneActivation } from './utils/canvasSplit';
import { useCanvasSplit } from './hooks/useCanvasSplit';
import { PolymetricView } from '../polymetric';
import { POLYMETRIC_MIN_METACLASSES, countPolymetricMetaclasses } from '../polymetric/polymetricMetrics';
import { ConfirmDialog } from '../ConfirmDialog/ConfirmDialog';
import { createViewInWorkbench, hasCreatableViewpoint, resolveParentViewpoint } from '../../utils/lastViewpoint';
import DockManager from '../abstract/DockManager';
import { chooseShowMembers, chooseViewPref, noteTabViewPref } from '../abstract/tabs/groupPersistence';
import { openingColorView, openingNotationView } from './canvasViewChoices';
import SimulationPanel from './sim/SimulationPanel';
import { simPillVisible } from './sim/simRoleStatus';
import { getSimRun, useSimVersion } from './sim/simRunState';
import { hideRunEvents, occupiesCanvas } from './sim/simHideEvents';
import { appendPreview, buildPreviewElements, drawnNodes, isPreviewId, measureObstacles } from './preview/previewElements';
import { PreviewEdge } from './preview/PreviewEdge';
import { installScriptPreviewListener, useScriptPreview } from './preview/scriptPreviewStore';
import { PreviewBar } from './preview/PreviewBar';
import { codegenAvailable, codePillVisible, useCodegenEnabled } from '../../codegen/setting';
import { isConsumerMode } from '../environment/consumerMode';
// BottomDrawer import removed — bottom property drawer disabled (duplicates right Properties panel)
// ElementPropertiesDrawer import removed — bottom drawer disabled (see BottomDrawer removal)

import { JjodelEvents } from '../../events/registry';
import { toast } from '../Toast/toastDispatch';
import './EditorV2.scss';

// Register custom node types (M2 + M1)
const nodeTypes: NodeTypes = {
    classNode: ClassNode,
    enumNode: EnumNode,
    packageNode: PackageNode,
    objectNode: ObjectNode,         // M1: instance of a metaclass
};

// Register custom edge types — all map to UnifiedEdge which handles all variants
// De-overlap steps for edge labels (assigned in applyDistribution, consumed by UnifiedEdge):
const CARD_STAGGER_STEP = 11; // px extra depth per extra cardinality on the same target side
const ROLE_ARC_STEP = 22;     // px arc-length separation between bundled roles
// The longest the auto-layout waits for React Flow to measure the nodes it had not mounted (unmeasuredNodes.ts).
const AUTO_LAYOUT_MEASURE_WAIT_MS = 5000;

// ─── Viewport persistence ────────────────────────────────────────────
// Pan and zoom are pure view state: they live in localStorage, never in the D-layer
// and never in undo. The key is (model, layout key), where the layout key is the
// active exclusive viewpoint id — or ABSTRACT_SYNTAX_LAYOUT_KEY when there is none,
// exactly what the layout resolver keys records by (R-LAY-14, R-LAY-16). Two exclusive
// viewpoints on one model therefore keep two viewports, and when the canvas owns its
// viewpoint (R-LAY-19 slice 2) this key follows for free: it never reads
// `state.viewpoint` itself. Two NON-exclusive viewpoints share one viewport, the same
// way they already share one layout.
// Restore-if-present, fit otherwise: a stored viewport is never overwritten by a fit.
const VIEWPORT_KEY_PREFIX = 'jjodel.viewport.';

function readStoredViewport(modelid: string | undefined, layoutKey: string): { x: number; y: number; zoom: number } | null {
    if (!modelid) return null;   // standalone canvas: nothing to key a viewport by
    try {
        const raw = localStorage.getItem(`${VIEWPORT_KEY_PREFIX}${modelid}.${layoutKey}`);
        if (!raw) return null;
        const v = JSON.parse(raw);
        const ok = (n: any) => typeof n === 'number' && Number.isFinite(n);
        if (!ok(v?.x) || !ok(v?.y) || !ok(v?.zoom) || v.zoom <= 0) return null;
        return { x: v.x, y: v.y, zoom: v.zoom };
    } catch { return null; }
}

function writeStoredViewport(modelid: string | undefined, layoutKey: string, v: { x: number; y: number; zoom: number }): void {
    if (!modelid) return;
    try {
        localStorage.setItem(
            `${VIEWPORT_KEY_PREFIX}${modelid}.${layoutKey}`,
            JSON.stringify({ x: v.x, y: v.y, zoom: v.zoom }),
        );
    } catch { /* quota / private mode: the viewport is not worth failing a session for */ }
}

const edgeTypes: EdgeTypes = {
    reference: UnifiedEdge,
    inheritance: UnifiedEdge,
    composition: UnifiedEdge,       // M1: containment edge
    instanceRef: UnifiedEdge,       // M1: non-containment reference
    preview: PreviewEdge,           // M2 ghost edge on its own orthogonal route (P-2026-10-25-1005)
};

// ---------------------------------------------------------------------------
// IR layout persistence (discovery 2026-07-19)
// ---------------------------------------------------------------------------

// Graphs whose persisted DVertex overrides (irEdgeLayout / irCollapsed) have
// already been seeded into the IR session stores. Once per graph per session:
// re-seeding would override session gestures (e.g. re-collapse a container the
// user expanded). The session stores stay the runtime source of truth.
const irLayoutHydratedGraphs = new Set<string>();

/** vertexId of the graph's DVertex carrying the given M1 object, or null. */
function irVertexIdForObject(graphId: string | null, objectId: string): string | null {
    if (!graphId) return null;
    const lookup: any = (store.getState() as any).idlookup ?? {};
    const subs: string[] = lookup[graphId]?.subElements ?? [];
    for (const vid of subs) {
        const v = lookup[vid];
        if (v?.className === 'DVertex' && v.model === objectId) return vid;
    }
    return null;
}

/**
 * persistWaypoints gate (spec v1.2 sez. 7, extended reading 2026-07-19): false
 * on the resolved object-as-edge view keeps the whole layout override
 * (waypoints AND side pins) session-only. Default true (no IR index / no
 * resolved view / resolution error → persist).
 */
function isIREdgeLayoutPersistable(objectId: string, state?: DState, viewpointId?: string): boolean {
    try {
        const s: any = state ?? store.getState();
        // `viewpointId` is the IR core's argument for the tab's viewpoint (L5, irViewpointArg); absent, the root.
        const sig = computeIRSignature(s, viewpointId);
        if (!sig) return true;
        const index = getIRIndex(s, sig, viewpointId);
        if (!index) return true;
        const metaclassId = s.idlookup?.[objectId]?.instanceof;
        if (typeof metaclassId !== 'string') return true;
        const cv = resolveObjectAsEdgeView(objectId, metaclassId, index, makeReadCtx(s.idlookup), s.idlookup);
        return cv?.persistWaypoints !== false;
    } catch {
        return true;
    }
}

// Initial nodes for metamodel demonstration
const initialNodes: Node[] = [
    // Package — container
    {
        id: 'pkg_1',
        type: 'packageNode',
        position: { x: 20, y: 20 },
        style: { zIndex: -1, width: 520, height: 280 },
        data: { label: 'myMetamodel' } satisfies PackageNodeData,
    },
    // Person — top left
    {
        id: 'class_1',
        type: 'classNode',
        position: { x: 50, y: 60 },
        data: {
            label: 'Person',
            isAbstract: false,
            attributes: [
                { id: 'a1', name: 'name', type: 'EString', lowerBound: 1, upperBound: 1 },
                { id: 'a2', name: 'age', type: 'EInt', lowerBound: 0, upperBound: 1 },
            ],
        } satisfies ClassNodeData,
    },
    // Address — right of Person
    {
        id: 'class_2',
        type: 'classNode',
        position: { x: 330, y: 60 },
        data: {
            label: 'Address',
            isAbstract: false,
            attributes: [
                { id: 'a3', name: 'street', type: 'EString', lowerBound: 1, upperBound: 1 },
                { id: 'a4', name: 'city', type: 'EString', lowerBound: 1, upperBound: 1 },
                { id: 'a5', name: 'zipCode', type: 'EString', lowerBound: 0, upperBound: 1 },
            ],
        } satisfies ClassNodeData,
    },
    // NamedElement — below Person
    {
        id: 'class_3',
        type: 'classNode',
        position: { x: 50, y: 200 },
        data: {
            label: 'NamedElement',
            isAbstract: true,
            attributes: [
                { id: 'a6', name: 'name', type: 'EString', lowerBound: 1, upperBound: 1 },
            ],
        } satisfies ClassNodeData,
    },
    // Gender — below Address
    {
        id: 'enum_1',
        type: 'enumNode',
        position: { x: 350, y: 200 },
        data: {
            label: 'Gender',
            literals: [
                { id: 'l1', name: 'MALE', value: 0 },
                { id: 'l2', name: 'FEMALE', value: 1 },
                { id: 'l3', name: 'OTHER', value: 2 },
            ],
        } satisfies EnumNodeData,
    },
];

// Initial edges for demonstration
const initialEdges: Edge[] = [
    // Person -> Address (association)
    {
        id: 'ref_1',
        source: 'class_1',
        target: 'class_2',
        sourceHandle: 'right-0',
        targetHandle: 'left-0',
        type: 'reference',
        label: 'addresses',
        data: {
            reference: {
                id: 'ref_1',
                name: 'addresses',
                kind: 'association',
                targetClassId: 'class_2',
                lowerBound: 0,
                upperBound: -1,
                containment: false,
            },
        } as ReferenceEdgeData,
    },
    // Person extends NamedElement (inheritance)
    {
        id: 'inh_1',
        source: 'class_1',
        target: 'class_3',
        sourceHandle: 'bottom-0',
        targetHandle: 'top-0',
        type: 'inheritance',
        data: {} as InheritanceEdgeData,
    },
];

// Default edge options
const defaultEdgeOptions = {
    type: 'reference',
};

// Context menu state type
interface ContextMenuState {
    x: number;
    y: number;
    nodeId?: string;
    edgeId?: string;
    childId?: string;
    childKind?: 'attr' | 'op' | 'ref';
    isMultiSelect?: boolean;
    selectedCount?: number;
    /** Pane menu of the ontological instantiation: the record and its classifiers. */
    pane?: { record: OntoBinding; options: CreationOption[] };
    /** Pane menu at the `class` level (R-OI-23): the groups of the rail, and whether the selection takes a property. */
    classPane?: { groups: ClassRailGroup[]; propertyEnabled: boolean };
}

// Clipboard state type
interface ClipboardState {
    nodes: Node[];
    edges: Edge[];
}

// Pending connection waiting for user to pick edge type via popup
interface PendingConnection {
    connection: Connection;
    position: { x: number; y: number };
}

export interface EditorV2Props {
    /** Model ID from JjOM. When provided, the editor will read from Redux (Phase 2). */
    modelid?: string;
    /** Callback to switch back to the classic editor. */
    onSwitchEditor?: () => void;
    /** Classic editor content rendered in `classic` and `split` modes. */
    classicSlot?: React.ReactNode;
    /** Current editor mode. Falsy/`'flow'` keeps the existing flow-only layout. */
    editorMode?: 'flow' | 'classic' | 'split';
    /** Whether a viewpoint is active — controls visibility of the mode toggle. */
    hasViewpoint?: boolean;
    /** Handler invoked when the user clicks the segmented mode toggle. */
    onEditorModeChange?: (mode: 'flow' | 'classic' | 'split') => void;
    /** The viewpoint of the tab this canvas belongs to (R-MT-1, R-LAY-19), exposed by
     *  EditorContext: `null` is abstract syntax, `undefined` means no tab (standalone route), and
     *  then the readers below fall back to the root as before. */
    viewpointId?: string | null;
    /** Sets the tab's viewpoint, for the toolbar picker (through EditorContext). */
    onViewpointChange?: (viewpointId: string | null) => void;
    /** Split Right of this canvas's tab (R-MT-30): a new group right of it, a copy on the same viewpoint. Omitted: no split icon. */
    onSplitRight?: () => void;
    /** The dock tab this canvas renders in, for the View menu's Syntax and Colors (P-2026-11-20-2310). Omitted: the
     *  standalone route, and the View menu does not reach this canvas. */
    tabId?: string;
}

/**
 * Error boundary around the React Flow canvas (P-2026-10-01-1655). A render loop in the
 * canvas («Maximum update depth exceeded», thrown from React Flow's StoreUpdater) used to
 * reach the tab's `<Try>`, which replaced the whole editor pane. Caught here, it costs the
 * canvas only: toolbar, rail and tabs stay, and «Reload canvas» mounts React Flow again
 * from the editor's state, which nothing here touched.
 */
class CanvasErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
    state: { error: Error | null } = { error: null };

    static getDerivedStateFromError(error: Error) {
        return { error };
    }

    componentDidCatch(error: Error, info: React.ErrorInfo) {
        console.error('[EditorV2] canvas error, caught inside the canvas:', error, info?.componentStack);
    }

    render() {
        const { error } = this.state;
        if (!error) return this.props.children;
        return (
            <div className="editor-v2__canvas-error" role="alert" style={{ padding: 24, textAlign: 'center' }}>
                <p>The canvas stopped: {String(error.message ?? error).split('\n')[0].slice(0, 160)}</p>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => this.setState({ error: null })}>
                    Reload canvas
                </button>
            </div>
        );
    }
}

// Code generation (P-2026-10-10-1825, R-GEN-2): the one way into src/codegen/ beyond setting.ts. The lazy gate
// (scripts/gates/check-codegen-lazy.ts) fails on any static import of the generator from the entry.
// Only under the build flag (P-2026-10-12-0012): without `VITE_CODEGEN=true` Vite turns the literal below into
// `undefined === 'true'`, and Rollup drops the dynamic import and the panel's chunk; the runner worker file is still
// emitted by Vite, named by no chunk, so never fetched (the gate's off mode). The bare text `import.meta.env.X` is the
// form Vite replaces; tsconfig has no vite/client types (vite-env.d.ts), hence the ts-ignore.
// @ts-ignore
const CODEGEN_BUILD: boolean = import.meta.env.VITE_CODEGEN === 'true';
const CodePanel = CODEGEN_BUILD ? React.lazy(() => import('../../codegen/ui/CodePanel')) : null;

/** The Simulation pill's own slot (simulation-panel.scss `.sim-panel`), for the Code pill when there is no Simulation pill. */
const SIM_SLOT_LEFT = 'calc(200px + 16px + 48px + 16px)';

/**
 * The cards the panel floats beside its own box (P-2026-12-06-2336): the run inspector and the board, both at
 * `left: 584px`, right of the panel. The pill follows the rightmost, so it never sits over their rows.
 */
const SIM_CARDS = ':scope > .sim-panel, :scope > .sim-inspector, :scope > .sim-board';

/**
 * The «Code» pill, and the code panel in its place once pressed: 8px right of the Simulation panel's box, chip or
 * open panel, or of its inspector or board when one is open (SIM_CARDS), followed as they open, close and grow; in
 * the Simulation pill's slot when there is none. The chip is
 * the Simulation chip's (`sim-panel__chip`), so the two read as a pair; the place is inline, no stylesheet loads here.
 */
function CodegenSlot({ modelid, isMetamodel, offPalette = false }: { modelid: string; isMetamodel: boolean; offPalette?: boolean }) {
    const anchor = useRef<HTMLDivElement>(null);
    const pill = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [left, setLeft] = useState<number | null>(null);
    const [bottom, setBottom] = useState(24);
    useLayoutEffect(() => {
        const host = anchor.current?.parentElement;
        if (!host) return;
        let seen: HTMLElement[] = [];
        const resize = new ResizeObserver(() => place());
        // The panel moves over the palette by class and narrows inline, with no child change (P-2026-12-06-2336, item 3).
        const attrs = new MutationObserver(() => place());
        const place = () => {
            const boxes = [...host.querySelectorAll<HTMLElement>(SIM_CARDS)];
            for (const b of seen) if (!boxes.includes(b)) resize.unobserve(b);
            for (const b of boxes) if (!seen.includes(b)) resize.observe(b);
            if (boxes.length !== seen.length || boxes.some((b, i) => b !== seen[i])) {
                attrs.disconnect();
                for (const b of boxes) attrs.observe(b, { attributes: true, attributeFilter: ['class', 'style'] });
            }
            seen = boxes;
            const sim = boxes.find(b => b.classList.contains('sim-panel'));
            if (!sim) { setLeft(null); setBottom(24); return; }
            setLeft(Math.max(...boxes.map(b => b.offsetLeft + b.offsetWidth)) + 8);
            // Beside a wide card the pill can reach the MiniMap's column (bottom-right): then it sits 8px above it.
            const map = host.querySelector<HTMLElement>('.react-flow__minimap');
            const frame = sim.offsetParent;
            // The panel's own bottom, 8px higher beside the open panel: 24 in both states beside the palette, as before;
            // over the palette it rises with the panel.
            const simBottom = parseFloat(getComputedStyle(sim).bottom);
            let up = Number.isFinite(simBottom) ? simBottom + (sim.classList.contains('sim-panel--open') ? 8 : 0) : 24;
            if (map && frame && pill.current) {
                const m = map.getBoundingClientRect();
                const from = Math.max(...boxes.map(b => b.getBoundingClientRect().right)) + 8;
                if (from < m.right && from + pill.current.offsetWidth > m.left) up = Math.max(up, frame.getBoundingClientRect().bottom - m.top + 8);
            }
            setBottom(up);
        };
        const children = new MutationObserver(place);
        children.observe(host, { childList: true });
        place();
        return () => { children.disconnect(); resize.disconnect(); attrs.disconnect(); };
        // offPalette moves the Simulation pill with no resize and no child change: place again (P-2026-12-02-0953).
    }, [offPalette]);
    // A split pane that does not host the palette keeps no room for it: the pill's slot is 16px in (simulation-panel.scss).
    const place = left === null ? (offPalette ? '16px' : SIM_SLOT_LEFT) : `${left}px`;
    return (
        <div ref={anchor} style={{ display: 'contents' }}>
            {open && CodePanel ? (
                <React.Suspense fallback={null}>
                    <CodePanel modelid={modelid} isMetamodel={isMetamodel} left={place} onClose={() => setOpen(false)} />
                </React.Suspense>
            ) : (
                <div ref={pill} className="codegen-pill" style={{ position: 'absolute', left: place, bottom, zIndex: 850 }}>
                    <button type="button" className="sim-panel__chip" title="Code generation" onClick={() => setOpen(true)}>
                        <i className="bi bi-code-slash" />
                        <span>Code</span>
                    </button>
                </div>
            )}
        </div>
    );
}

/**
 * Inner editor component that uses React Flow hooks.
 * Must be wrapped in ReactFlowProvider.
 */
function EditorV2Inner({ modelid, onSwitchEditor, classicSlot, editorMode, hasViewpoint, onEditorModeChange, viewpointId, onViewpointChange, onSplitRight, tabId }: EditorV2Props) {
    // Phase 3: React Flow state — initialised from demo data when standalone,
    // or populated by useJjomSync when modelid is provided.
    const [nodes, setNodes, onNodesChange] = useNodesState(modelid ? [] : initialNodes);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [edges, setEdgesRaw, _onEdgesChangeRaw] = useEdgesState(modelid ? [] : initialEdges);

    // Track manually-selected edges to preserve selection through Redux patches.
    // This is a workaround for useJjomSync's edge updates destroying React Flow's selected state.
    const selectedEdgeIdRef = useRef<string | null>(null);

    // Deduplicate an edge array, keeping the FIRST occurrence of each ID.
    const deduplicateEdges = useCallback((edgeArray: Edge[]): Edge[] => {
        const seen = new Set<string>();
        const result: Edge[] = [];
        for (const edge of edgeArray) {
            if (seen.has(edge.id)) {
                console.warn('[DEDUP] Caught duplicate edge:', edge.id,
                    'stack:', new Error().stack?.split('\n').slice(1, 4).join('\n'));
                continue;
            }
            seen.add(edge.id);
            result.push(edge);
        }
        return result.length === edgeArray.length ? edgeArray : result;
    }, []);

    // Dedup wrapper: shadows the raw setter so every imperative call automatically deduplicates.
    // Also preserves the selected edge ID through patches.
    const setEdges = useCallback(
        (updater: Edge[] | ((eds: Edge[]) => Edge[])) => {
            setEdgesRaw((currentEdges) => {
                const next = typeof updater === 'function' ? updater(currentEdges) : updater;
                const deduped = deduplicateEdges(next);
                
                // Re-apply selection to the preserved edge ID
                // This ensures selection survives Redux patches from useJjomSync
                // An edge whose flag is already the forced one keeps its object, and the
                // array its reference when none moves (P-2026-10-01-1655): rebuilt on
                // every call, it turned an updater that returned its input into a new
                // state, voiding every equality guard upstream of this wrapper.
                if (selectedEdgeIdRef.current) {
                    const sel = selectedEdgeIdRef.current;
                    let moved = false;
                    const reselected = deduped.map(e => {
                        if (e.selected === (e.id === sel)) return e;
                        moved = true;
                        return { ...e, selected: e.id === sel };
                    });
                    return moved ? reselected : deduped;
                }
                return deduped;
            });
        },
        [setEdgesRaw, deduplicateEdges],
    );

    // Dedup-aware onEdgesChange: applies React Flow's internal edge changes,
    // then deduplicates the result before committing to state.
    const onEdgesChange = useCallback(
        (changes: EdgeChange[]) => {
            // Synthetic IR edges (object-as-edge, ids irobj_*) exist only in the
            // decorated array: their selection changes are tracked in the IR
            // interaction store (re-applied by the decoration pass), everything
            // else about them is ignored here.
            const baseChanges: EdgeChange[] = [];
            for (const ch of changes) {
                const id = (ch as any).id as string | undefined;
                if (id && id.startsWith('irobj_')) {
                    if (ch.type === 'select') setSyntheticEdgeSelected(id, (ch as any).selected);
                    continue;
                }
                baseChanges.push(ch);
            }
            if (baseChanges.length === 0) return;
            setEdgesRaw((currentEdges) => {
                const updated = applyEdgeChanges(baseChanges, currentEdges);
                return deduplicateEdges(updated);
            });
        },
        [setEdgesRaw, deduplicateEdges],
    );

    // Phase 3: bidirectional incremental sync with JjOM/Redux
    // This editor's place in a split of canvases (multi-tab L6c, P-2026-11-08-1855): one palette, the active pane's.
    const [paneEl, setPaneEl] = useState<HTMLDivElement | null>(null);
    const canvasSplit = useCanvasSplit(paneEl);
    // R-MT-30 (Q6): while a group without a canvas is active, the palette of the last active canvas shows collapsed.
    const paletteCollapsedBySplit = useSyncExternalStore(DockManager.subscribeCanvasSplit, DockManager.getPaletteCollapsed);
    const inCanvasSplit = paneEl !== null && canvasSplit.panes.includes(paneEl);
    const activatePane = useCallback(() => { if (paneEl) DockManager.activateCanvasPane(paneEl); }, [paneEl]);
    const paneActivationRef = useRef<PaneActivation>('none');
    const paneAcceptsDropRef = useRef(true);
    paneAcceptsDropRef.current = paneEl === null || paneAcceptsPaletteDrop(canvasSplit, paneEl);
    // The rail covers only the last pane of a split (P-2026-11-08-1729): any other canvas reserves nothing for it (D6).
    // The last dock row's canvas, not the last canvas: a textual last group leaves no pane under the rail (P-2026-12-02-0953).
    const paneUnderRail = paneEl === null || paneIsUnderRail(canvasSplit, paneEl);
    // The palette shows in the first pane's slot (below); any other pane keeps no room for it (P-2026-12-02-0953, Q2).
    const paneOffPalette = inCanvasSplit && canvasSplit.panes[0] !== paneEl;
    const paneUnderRailRef = useRef(paneUnderRail);
    paneUnderRailRef.current = paneUnderRail;
    const paneRightInset = () => paneUnderRailRef.current ? getCanvasRightInset() : 0;
    const paneFitPadding = () => paneUnderRailRef.current ? fitPadding() : 0.2;

    // fitViewRef / applyDistributionRef bridge hook ordering: useJjomSync's
    // onInit callback fires after init, but fitView and applyDistribution
    // are defined later.
    const fitViewRef = useRef<(() => void) | null>(null);
    // True when the current viewport frames no node (ticket #419); set beside fitViewRef below.
    const viewportShowsNoNodeRef = useRef<(() => boolean) | null>(null);
    // Viewport restored from a previous session, read ONCE at mount: it feeds
    // `defaultViewport` (so the canvas opens where it was left, with no flash at the
    // origin) and suppresses the opening fit. Null = first ever opening under this
    // (model, layout key) → the fit is the fallback, unchanged.
    // The tab's viewpoint, through a ref so that the callbacks reading it keep their deps. The
    // viewport key is the layout key of THAT viewpoint (R-LAY-19); with no tab, the root's.
    const viewpointIdRef = useRef(viewpointId);
    viewpointIdRef.current = viewpointId;
    const tabLayoutKey = (): string => viewpointIdRef.current === undefined
        ? getActiveLayoutKey()
        : getLayoutKeyFor(store.getState(), viewpointIdRef.current);
    // The IR index of the tab's viewpoint (L5), read through the same ref: a tab on abstract syntax
    // has none, and with no tab it is the root's, as before.
    const tabIRViewpoint = (): string | undefined => irViewpointArg(viewpointIdRef.current);
    const tabIRIndex = (state: any) => getIRIndex(state, computeIRSignature(state, tabIRViewpoint()), tabIRViewpoint());
    const restoredViewportRef = useRef<{ x: number; y: number; zoom: number } | null | undefined>(undefined);
    if (restoredViewportRef.current === undefined) {
        restoredViewportRef.current = readStoredViewport(modelid, tabLayoutKey());
    }
    const applyDistributionRef = useRef<((eds: Edge[]) => Edge[]) | null>(null);
    const setEdgesRef = useRef(setEdges);
    setEdgesRef.current = setEdges;
    const autoLayoutRef = useRef<(() => Promise<void>) | null>(null);
    // Re-run auto-layout ONCE when the asynchronously-materialized M1 edges arrive after
    // the first (edge-less) layout. Set below; armed only on the justCreated path. See
    // docs/discovery/2026-07-07-s4b-recalc-bypass.md (H2).
    const armReLayoutRef = useRef<(() => void) | null>(null);
    // The tab's viewpoint (L2) gives the sync its layout key (L3): passed here, because this component
    // renders the EditorContext.Provider below this call and the hook cannot read it.
    const { isJjomMode, graphId, justCreatedGraphRef } = useJjomSync(modelid, setNodes, setEdges, () => {
        // Delay slightly so RF has measured nodes before fitting
        setTimeout(async () => {
            // If the graph was just auto-created, apply ELK layout first. The flag is raised by any
            // creating populate run, so the layout runs only on a graph no vertex of which has a layout
            // record yet; otherwise the new vertices keep their default placement and nothing else moves
            // (utils/autoLayoutOnOpen, P-2026-10-10-1155). Above a size cap it does not run either
            // (P-2026-11-04-0926).
            const createdOnOpen = justCreatedGraphRef.current;
            justCreatedGraphRef.current = false;
            const size = { nodes: getNodes().length, edges: getEdges().length };
            if (autoLayoutRef.current && shouldAutoLayoutOnOpen(createdOnOpen, graphId, store.getState()?.idlookup ?? {}, size)) {
                await autoLayoutRef.current();
                // The M1 reference edges materialize asynchronously AFTER this first
                // layout; watch for them and re-run the layout once when they land.
                armReLayoutRef.current?.();
                return; // autoLayout already does fitView + distribution
            }
            // Restore-if-present, fit otherwise. A stored viewport already came in
            // through `defaultViewport`, so there is nothing to re-apply here — the
            // only thing to do is NOT fit over it (R-LAY-18: no new fitView sites).
            // Unless it frames no node: then it goes through the open fit and its fallback (ticket #419).
            if (!restoredViewportRef.current || viewportShowsNoNodeRef.current?.()) fitViewRef.current?.();
            // Apply port distribution to edges loaded from JjOM.
            // Initial sync assigns all edges handle index 0; distribution
            // assigns correct indices based on spatial ordering.
            if (applyDistributionRef.current) {
                setEdges(eds => applyDistributionRef.current!(eds));
            }
        }, 50);
    }, undefined, viewpointId);
    useM1ReferenceEdges(modelid, graphId);

    // Debounced autosave of node positions on drag-end (gated by autosaveLayout)
    const { scheduleLayoutSave } = useLayoutAutosave();

    // M1/M2 mode detection — resolves metamodel classes, rootable classes, hierarchy
    const modeInfo = useEditorMode(modelid);
    const isModelMode = modeInfo.mode === 'model';
    // The Simulation pill: Advanced mode and the metamodel's Simulation toggle (P-2026-09-29-1225, R-SIM-99). A boolean
    // per dispatch; Redux `advanced`, not isAdvancedMode(), which reads localStorage and is not reactive in this tab.
    const simPill = useSelector((state: any) => !!modelid && simPillVisible(!!state.advanced, state.idlookup ?? {}, modelid, isModelMode));
    // The Code pill (R-GEN-2): the setting in Advanced mode (3.2, P-2026-11-15-1730, so hidden in Basic whatever the
    // metamodel holds), then the rule of codegen/setting.ts, a boolean per dispatch.
    const codegenEnabled = useCodegenEnabled();
    const codePill = useSelector((state: any) => !!modelid && codePillVisible(codegenAvailable(codegenEnabled, !!state.advanced), !!state.advanced, state.idlookup ?? {}, modelid, isModelMode));
    // The «Instances of» rail (R-OI-18): a string per dispatch, the groups rebuilt only when it changes; Redux
    // `advanced` gates the empty state with «Declare binding…», so Basic shows no section without a binding.
    const ontoRailSig = useSelector((state: any) => isModelMode && !!modelid ? ontoRailSections((id: string) => state.idlookup?.[id], modelid, viewpointId).signature : '');
    // The level of the tab's viewpoint (R-OI-19): at `class` no instance surface, the empty state included (R-OI-20).
    const ontoClassLevel = useSelector((state: any) => ontoLevelOf((id: string) => state.idlookup?.[id], viewpointId) === 'class');
    const ontoSections = useMemo(
        () => (isModelMode && modelid && !ontoClassLevel ? ontoRailSections((id: string) => (store.getState() as any)?.idlookup?.[id], modelid, viewpointId).sections : []),
        [ontoRailSig, isModelMode, modelid, ontoClassLevel, viewpointId]
    );
    // The «Attributes» group below the top level, for a clabject (R-OI-29): `null` at `class` and on UML.
    const ontoPropertySig = useSelector((state: any) => isModelMode && !!modelid
        ? clabjectPropertyGroup(state.idlookup ?? {}, modelid, viewpointId)?.items.map(i => `${i.metaclass}=${i.name}`).join(',') ?? '' : '');
    const ontoPropertyGroup = useMemo(
        () => (isModelMode && modelid && ontoPropertySig ? clabjectPropertyGroup((store.getState() as any)?.idlookup ?? {}, modelid, viewpointId) : null),
        [ontoPropertySig, isModelMode, modelid, viewpointId]
    );
    // The groups of the `class` level (R-OI-21), `null` at any other: the same string-per-dispatch shape as «Instances of».
    const classRailSig = useSelector((state: any) => isModelMode && !!modelid && ontoClassLevel ? classRail(state.idlookup ?? {}, modelid)?.signature ?? '' : '');
    const classGroups = useMemo(
        () => (isModelMode && modelid && ontoClassLevel ? classRail((store.getState() as any)?.idlookup ?? {}, modelid)?.groups ?? [] : null),
        [classRailSig, isModelMode, modelid, ontoClassLevel]
    );
    const advancedMode = useSelector((state: any) => !!state.advanced);
    const [bindingMetamodel, setBindingMetamodel] = useState<string | null>(null);

    // Orphan feature co-evolution: soft-delete + restore by attribute name
    useOrphanFeatures(modelid, nodes);

    // ── Live reference name sync ────────────────────────────────────
    // When a reference is renamed in the metamodel, update edge labels automatically.
    // Collect reference IDs from current edges, subscribe to their Redux names,
    // and patch edges when names change.
    const edgeRefIds = useMemo(() => {
        const ids = new Set<string>();
        for (const e of edges) {
            const d = e.data as any;
            // M2 reference edges
            if (d?.reference?.id) ids.add(d.reference.id);
            if (d?.jjomRefId) ids.add(d.jjomRefId);
            // M1 composition/instanceRef edges
            if (d?.referenceId) ids.add(d.referenceId);
        }
        return ids;
    }, [edges]);

    const liveRefNameSig = useSelector((state: any) => {
        const lookup = state.idlookup;
        if (!lookup || edgeRefIds.size === 0) return '';
        const parts: string[] = [];
        for (const refId of edgeRefIds) {
            const raw = lookup[refId];
            if (raw?.name != null) parts.push(`${refId}:${raw.name}`);
        }
        return parts.join('|');
    });

    const liveRefNameMap = useMemo(() => {
        const map = new Map<string, string>();
        if (!liveRefNameSig) return map;
        for (const entry of liveRefNameSig.split('|')) {
            const sep = entry.indexOf(':');
            if (sep > 0) map.set(entry.slice(0, sep), entry.slice(sep + 1));
        }
        return map;
    }, [liveRefNameSig]);

    useEffect(() => {
        if (liveRefNameMap.size === 0) return;
        setEdges(currentEdges => {
            let changed = false;
            const result = currentEdges.map(e => {
                const d = e.data as any;
                // Determine the reference ID for this edge
                const refId = d?.reference?.id || d?.jjomRefId || d?.referenceId;
                if (!refId) return e;
                const liveName = liveRefNameMap.get(refId);
                if (liveName == null) return e;

                // Check if any name field is stale
                const labelStale = e.label != null && String(e.label) !== liveName;
                const m2NameStale = d?.reference?.name != null && d.reference.name !== liveName;
                const m1NameStale = d?.referenceName != null && d.referenceName !== liveName;

                if (!labelStale && !m2NameStale && !m1NameStale) return e;

                changed = true;
                const newData = { ...d };
                if (m2NameStale) {
                    newData.reference = { ...d.reference, name: liveName };
                }
                if (m1NameStale) {
                    newData.referenceName = liveName;
                }
                return { ...e, label: liveName, data: newData };
            });
            return changed ? result : currentEdges;
        });
    }, [liveRefNameMap, setEdges]);

    // Conformance guard — upper-bound checks for M1 link creation
    const { guardLink } = useConformanceGuard(modelid ?? '');

    // Stable ref for modeInfo — used in event handlers to avoid unstable deps
    // (modeInfo is a new object each render; putting it in useCallback deps
    //  causes ReactFlow's StoreUpdater to loop infinitely)
    const modeInfoRef = useRef(modeInfo);
    modeInfoRef.current = modeInfo;

    // ─── Highlight mode (figure authoring) ──────────────────────────
    // Mode on/off: effimero+globale, mirror del toggle in Navbar (View menu).
    // Tagging multi-colore manuale: mappa id->colore (1..5) persistita in
    // localStorage keyed per modello; NON viaggia col file di progetto. Click su
    // nodo o edge assegna il colore attivo (stesso colore = rimuove). La
    // colorazione è render-time via HighlightContext (no patch node.data/edge.data,
    // no modifiche al transform). Il colore attivo si sceglie dalla palette in toolbar.
    const [highlightModeActive, setHighlightModeActive] = useState<boolean>(() => {
        try { return localStorage.getItem('jjodel.highlightMode') === 'true'; } catch { return false; }
    });
    const [highlightColors, setHighlightColors] = useState<Record<string, number>>(() => {
        try { return JSON.parse(localStorage.getItem(`jjodel.highlight.${modelid}`) || '{}'); }
        catch { return {}; }
    });
    const [activeHighlightColor, setActiveHighlightColor] = useState<number>(1);
    const activeColorRef = useRef(activeHighlightColor);
    useEffect(() => { activeColorRef.current = activeHighlightColor; }, [activeHighlightColor]);
    useEffect(() => {
        try { localStorage.setItem(`jjodel.highlight.${modelid}`, JSON.stringify(highlightColors)); } catch {}
    }, [highlightColors, modelid]);
    useEffect(() => {
        const onToggleHL = (e: Event) => setHighlightModeActive(!!(e as CustomEvent).detail?.active);
        window.addEventListener(JjodelEvents.TOGGLE_HIGHLIGHT_MODE, onToggleHL);
        return () => window.removeEventListener(JjodelEvents.TOGGLE_HIGHLIGHT_MODE, onToggleHL);
    }, []);
    const assignHighlight = useCallback((id: string) => {
        setHighlightColors(prev => {
            const next = { ...prev };
            if (next[id] === activeColorRef.current) delete next[id];
            else next[id] = activeColorRef.current;
            return next;
        });
    }, []);
    const clearHighlights = useCallback(() => setHighlightColors({}), []);
    const highlightState = useMemo<HighlightState>(
        () => ({ active: highlightModeActive, colorById: highlightColors }),
        [highlightModeActive, highlightColors],
    );

    // Selection sync: standalone hook — updates Properties panel via _lastSelected
    const jjomSelection = useJjomSelection(modelid, isJjomMode, highlightModeActive, assignHighlight);

    const { screenToFlowPosition, getNodes: getFlowNodes, getNode, getEdges: getFlowEdges, zoomIn, zoomOut, fitView, getViewport, setViewport } = useReactFlow();
    // The ghost preview's synthetic nodes and edges (S4b, R-JJD-2) are on React Flow's arrays but
    // are no canvas state: every reader below (layout, distribution, history, gestures) sees the
    // canvas without them, so none of them can be laid out, snapshotted or written back.
    // Undecorated (unmeasuredNodes.ts): no reader of getNodes() sees the estimated size of a never-measured node.
    const getNodes = useCallback(() => getFlowNodes().filter((n) => !isPreviewId(n.id)).map(undecorate), [getFlowNodes]);
    const getEdges = useCallback(() => getFlowEdges().filter((e) => !isPreviewId(e.id)), [getFlowEdges]);
    const updateNodeInternals = useUpdateNodeInternals();
    const storeApi = useStoreApi();
    // Ticket #419: a fit that frames no node (the box centre between the nodes at minZoom) pans, same zoom, onto
    // the node nearest the box centre (openViewport.ts). R-LAY-18: a setViewport after the existing fits, no new fit.
    const openFallbackViewport = useCallback(() => {
        const { nodeLookup, width, height } = storeApi.getState();
        const rects: NodeRect[] = [];
        for (const n of nodeLookup.values()) {
            if (n.hidden || isPreviewId(n.id)) continue;
            const p = n.internals.positionAbsolute;
            rects.push({ id: n.id, x: p.x, y: p.y, w: n.measured?.width ?? 0, h: n.measured?.height ?? 0 });
        }
        return openViewportFallback(rects, getViewport(), { width, height, rightInset: paneRightInset() }, paneFitPadding());
    }, [storeApi, getViewport]);
    const ensureNodeInView = useCallback((duration?: number) => {
        const next = openFallbackViewport();
        if (next) setViewport(next, { duration });
    }, [openFallbackViewport, setViewport]);
    viewportShowsNoNodeRef.current = () => openFallbackViewport() !== null;
    fitViewRef.current = () => fitView({ padding: paneFitPadding(), maxZoom: 1 }).then(() => ensureNodeInView());
    // The ReactFlow prop, without the body style read per render (P-2026-10-21-1010).
    const railFitViewOptions = useFitViewOptions();
    const fitViewOptions = useMemo(() => paneUnderRail ? railFitViewOptions : { padding: 0.2, maxZoom: 1 }, [paneUnderRail, railFitViewOptions]);
    // A pane entering a split refits once, to its own visible area (E2, P-2026-11-08-2025): when it has nodes, two
    // frames on, so that the dock's layout and React Flow's measure of the new size have landed. Later resizes do not refit.
    const wasInCanvasSplitRef = useRef(false);
    const splitFitDueRef = useRef(false);
    const hasNodes = nodes.length > 0;
    useEffect(() => {
        if (inCanvasSplit !== wasInCanvasSplitRef.current) splitFitDueRef.current = inCanvasSplit;
        wasInCanvasSplitRef.current = inCanvasSplit;
        if (!splitFitDueRef.current || !hasNodes) return;
        splitFitDueRef.current = false;
        let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => fitViewRef.current?.()); });
        return () => cancelAnimationFrame(frame);
    }, [inCanvasSplit, hasNodes]);

    const {
        activeEditorId,
        setActive,
        registerZoomController,
        unregisterZoomController,
        getActiveZoomController,
    } = useActiveEditor();
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
    const [snapEnabled, setSnapEnabled] = useState(true);
    // ─── View toggles — mirror state ────────────────────────────────
    // Source of truth lives in Navbar.tsx (View menu). EditorV2 mirrors
    // the values for wrapper-class application; Navbar dispatches a
    // CustomEvent on each toggle, EditorV2 listens and updates its mirror.
    const [gridVisible, setGridVisible] = useState(() => {
        try { return localStorage.getItem('jjodel.showGrid') !== 'false'; } catch { return true; }
    });
    const [showEdgeLabels, setShowEdgeLabels] = useState(() => {
        try { return localStorage.getItem('jjodel.showEdgeLabels') === 'true'; } catch { return false; }
    });
    const [showBackground, setShowBackground] = useState(() => {
        try { return localStorage.getItem('jjodel.showBackground') !== 'false'; } catch { return true; }
    });
    const [minimapVisible, setMinimapVisible] = useState(() => {
        try { return localStorage.getItem('jjodel.showMinimap') !== 'false'; } catch { return true; }
    });
    // Unlike the four above, this toggle is PER MODEL: its key and its event detail carry the
    // model id, so the mirror both filters the event and reseeds when modelid changes (the
    // useState initializer runs once). Read by the IR reference rows through EditorContext —
    // the singleton nodes themselves are moved by handleToggleSingletons below, which is a
    // different job and stays separate.
    const [showSingletons, setShowSingletons] = useState(() => {
        try { return localStorage.getItem(`jjodel.showSingletons.${modelid}`) === 'true'; } catch { return false; }
    });
    useEffect(() => {
        const handleGrid = (e: Event) => setGridVisible(!!(e as CustomEvent).detail?.show);
        const handleEdgeLabels = (e: Event) => setShowEdgeLabels(!!(e as CustomEvent).detail?.show);
        const handleBackground = (e: Event) => setShowBackground(!!(e as CustomEvent).detail?.show);
        const handleMinimap = (e: Event) => setMinimapVisible(!!(e as CustomEvent).detail?.show);
        window.addEventListener(JjodelEvents.TOGGLE_GRID, handleGrid);
        window.addEventListener(JjodelEvents.TOGGLE_EDGE_LABELS, handleEdgeLabels);
        window.addEventListener(JjodelEvents.TOGGLE_BACKGROUND, handleBackground);
        window.addEventListener(JjodelEvents.TOGGLE_MINIMAP, handleMinimap);
        return () => {
            window.removeEventListener(JjodelEvents.TOGGLE_GRID, handleGrid);
            window.removeEventListener(JjodelEvents.TOGGLE_EDGE_LABELS, handleEdgeLabels);
            window.removeEventListener(JjodelEvents.TOGGLE_BACKGROUND, handleBackground);
            window.removeEventListener(JjodelEvents.TOGGLE_MINIMAP, handleMinimap);
        };
    }, []);

    // Singleton mirror — separate effect because it depends on modelid, and the four
    // model-agnostic toggles above must not re-register on every model change.
    useEffect(() => {
        try { setShowSingletons(localStorage.getItem(`jjodel.showSingletons.${modelid}`) === 'true'); } catch { /* keep current */ }
        const handleSingletons = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.modelId !== modelid) return;
            setShowSingletons(!!detail.show);
        };
        window.addEventListener(JjodelEvents.TOGGLE_SINGLETONS, handleSingletons);
        return () => window.removeEventListener(JjodelEvents.TOGGLE_SINGLETONS, handleSingletons);
    }, [modelid]);

    // Singleton-conforming reference types (R-SGL-4 / R-SGL-10(2)), derived ONCE from the
    // memoized modeInfo: a row then costs a Set lookup. `concreteSubclasses.length > 0` is the
    // guard against conformance by vacuity — an abstract type with no concrete descendant has
    // no instances at all, and `every` on an empty array would say yes.
    const { singletonConformTypeIds, singletonClassIdsByType } = useMemo(() => {
        const byType = new Map<string, ReadonlySet<string>>();
        for (const c of modeInfo.allClasses) {
            const conforms = c.isSingleton
                || (c.concreteSubclasses.length > 0 && c.concreteSubclasses.every(s => s.isSingleton));
            if (!conforms) continue;
            // The classes that satisfy the type, restricted to singletons: the same conformance
            // conformsToRefTarget uses (the declared target, or a concrete descendant).
            const ids = new Set<string>();
            if (c.isSingleton) ids.add(c.id);
            for (const s of c.concreteSubclasses) if (s.isSingleton) ids.add(s.id);
            if (ids.size > 0) byType.set(c.id, ids);
        }
        return { singletonConformTypeIds: new Set(byType.keys()) as ReadonlySet<string>, singletonClassIdsByType: byType as ReadonlyMap<string, ReadonlySet<string>> };
    }, [modeInfo.allClasses]);

    // Bottom drawer removed — properties editing handled by right-side dock Info panel
    // ── Singleton instance toggle ──────────────────────────────────────
    // Listens for the View menu toggle and shows/hides singleton instance
    // nodes on the M1 canvas. DVertices persist in Redux (positions preserved);
    // hiding only suppresses RF rendering via syncState.
    useEffect(() => {
        if (!isJjomMode || !graphId || !isModelMode) return;

        const handleToggleSingletons = (e: Event) => {
            const { show, modelId: eventModelId } = (e as CustomEvent).detail;
            if (eventModelId !== modelid) return;

            const state = store.getState() as any;
            const lookup = state.idlookup ?? {};
            const mi = modeInfoRef.current;

            // Find singleton classes from the metamodel
            const singletonClassIds = new Set<string>();
            for (const cls of mi.allClasses) {
                const dClass = lookup[cls.id] as any;
                if (dClass?.isSingleton) singletonClassIds.add(cls.id);
            }
            if (singletonClassIds.size === 0) return;

            if (show) {
                // ── SHOW: reveal or create singleton instances ──
                // 1. Find existing DVertices for singleton instances in this graph
                const graph = lookup[graphId] as any;
                const subElements = graph?.subElements ?? [];
                const existingVertexIds = new Map<string, string>(); // metaclassId → vertexId

                for (const seId of subElements) {
                    const se = lookup[seId] as any;
                    if (!se?.className?.includes('Vertex')) continue;
                    const obj = lookup[se.model] as any;
                    if (!obj) continue;
                    const instOf = typeof obj.instanceof === 'string' ? obj.instanceof
                        : Array.isArray(obj.instanceof) ? obj.instanceof[0] : null;
                    if (instOf && singletonClassIds.has(instOf)) {
                        existingVertexIds.set(instOf, seId);
                    }
                }

                // 2. Clear suppression for existing vertices and add RF nodes
                for (const [metaclassId, vertexId] of existingVertexIds) {
                    unsuppressSingleton(vertexId);
                    // Transform and add RF node if not already present
                    try {
                        const lProxy: any = LPointerTargetable.fromPointer(vertexId);
                        if (lProxy) {
                            const rfNode = jjomVertexToRFNode(lProxy);
                            if (rfNode) {
                                setNodes(nds => {
                                    if (nds.some(n => n.id === rfNode.id)) return nds;
                                    return [...nds, rfNode];
                                });
                            }
                        }
                    } catch { /* skip */ }
                }

                // 3. Fallback, not the primary path: after R-SGL-2 instances exist by
                //    construction. This branch repairs M1s saved before the feature and
                //    M1s re-pointed via LModel.set_instanceof, which does not seed
                //    singletons. For those, create DObject + DVertex.
                const existingNodes = getNodes();
                let maxY = 0;
                for (const n of existingNodes) {
                    const bottom = n.position.y + (n.measured?.height ?? 80);
                    if (bottom > maxY) maxY = bottom;
                }
                let nextX = 40;
                const startY = maxY + 60;

                for (const metaclassId of singletonClassIds) {
                    if (existingVertexIds.has(metaclassId)) continue;
                    const dClass = lookup[metaclassId] as any;
                    const className = dClass?.name ?? 'Singleton';
                    // Pass undefined so DObject.new owns the name (defaultname
                    // "<ClassName>_<N>") → data.name === initialName. Read it back for
                    // the node label (see discovery §11/§12).
                    const vertexId = syncCreateObject(graphId, metaclassId, nextX, startY);
                    if (vertexId) {
                        markDropCreated(vertexId, modelidRef.current);
                        const createdName = (LPointerTargetable.fromPointer(vertexId) as any)?.model?.name ?? className;
                        const newNode: Node = {
                            id: vertexId,
                            type: 'objectNode',
                            position: { x: nextX, y: startY },
                            data: {
                                label: createdName,
                                instanceOfClassName: className,
                                instanceOfClassId: metaclassId,
                                features: [],
                            } as ObjectNodeData,
                        };
                        setNodes(nds => [...nds, newNode]);
                        nextX += 220;
                    }
                }
                // console.log(`[singleton] shown ${singletonClassIds.size} singleton class(es) for model ${modelid}`);
            } else {
                // ── HIDE: suppress singleton instance vertices ──
                const graph = lookup[graphId] as any;
                const subElements = graph?.subElements ?? [];
                const vertexIdsToHide: string[] = [];

                for (const seId of subElements) {
                    const se = lookup[seId] as any;
                    if (!se?.className?.includes('Vertex')) continue;
                    const obj = lookup[se.model] as any;
                    if (!obj) continue;
                    const instOf = typeof obj.instanceof === 'string' ? obj.instanceof
                        : Array.isArray(obj.instanceof) ? obj.instanceof[0] : null;
                    if (instOf && singletonClassIds.has(instOf)) {
                        vertexIdsToHide.push(seId);
                    }
                }

                for (const vid of vertexIdsToHide) {
                    suppressSingleton(vid);
                }
                setNodes(nds => nds.filter(n => !vertexIdsToHide.includes(n.id)));
                // console.log(`[singleton] hidden ${vertexIdsToHide.length} singleton node(s) for model ${modelid}`);
            }
        };

        // Read initial state from localStorage
        const initialShow = localStorage.getItem(`jjodel.showSingletons.${modelid}`) === 'true';
        if (!initialShow) {
            // Suppress any existing singleton vertices on mount when toggle is off
            const state = store.getState() as any;
            const lookup = state.idlookup ?? {};
            const mi = modeInfoRef.current;
            const graph = lookup[graphId] as any;
            const subElements = graph?.subElements ?? [];

            for (const seId of subElements) {
                const se = lookup[seId] as any;
                if (!se?.className?.includes('Vertex')) continue;
                const obj = lookup[se.model] as any;
                if (!obj) continue;
                const instOf = typeof obj.instanceof === 'string' ? obj.instanceof
                    : Array.isArray(obj.instanceof) ? obj.instanceof[0] : null;
                if (!instOf) continue;
                const dClass = lookup[instOf] as any;
                if (dClass?.isSingleton) {
                    suppressSingleton(seId);
                }
            }
        }

        window.addEventListener(JjodelEvents.TOGGLE_SINGLETONS, handleToggleSingletons);
        return () => {
            window.removeEventListener(JjodelEvents.TOGGLE_SINGLETONS, handleToggleSingletons);
            clearSuppressedSingletons();
        };
    }, [isJjomMode, graphId, isModelMode, modelid, setNodes, getNodes]);

    const clipboard = useRef<ClipboardState>({ nodes: [], edges: [] });

    // Temporal guard: edges created in the last 300ms are protected from
    // hysteresis recalc which fires with stale handleBounds before React Flow
    // has re-measured the new handles.
    const recentlyCreatedEdgesRef = useRef<Map<string, number>>(new Map());

    // Reentrance guard: prevents handleNodesChange from cascading edge recalc
    // when re-entered from updateNodeInternals → dimension changes.
    const isProcessingNodesChangeRef = useRef(false);

    // Tracks last-known measured dimensions per node (by ID).
    // Used to filter out redundant auto-measurement dimension changes that
    // would otherwise cause: React setNodes → StoreUpdater → RF measure →
    // onNodesChange({type:'dimensions'}) → setNodes → infinite loop.
    // First measurement passes through; only duplicates are skipped.
    const lastMeasuredDimsRef = useRef<Map<string, { w: number; h: number }>>(new Map());

    // Rate limiter for dimension changes: breaks infinite loops where
    // dimensions oscillate by >0.5px between cycles (e.g. ErrorDisplay
    // badge, font loading, CSS transitions).  Max 3 dimension changes
    // per node per 500ms; subsequent ones are dropped.
    const dimRateLimitRef = useRef<Map<string, { count: number; start: number }>>(new Map());

    // Edge type popup: pending connection waiting for user to pick edge type
    const [pendingConnection, setPendingConnection] = useState<PendingConnection | null>(null);
    const pendingConnectionRef = useRef<Connection | null>(null);
    const editorContainerRef = useRef<HTMLDivElement>(null);

    // M1 reference popup: pending connection waiting for user to pick reference
    const [pendingM1Connection, setPendingM1Connection] = useState<{
        connection: Connection;
        position: { x: number; y: number };
        compatibleRefs: CompatibleReference[];
        /** IR connect rules applicable to this pair (object-as-edge creation entries). */
        objectEdgeMatches?: IRConnectRuleMatch[];
        /** Associations a link can be made of between the pair (S4, R-OI-24). */
        linkMatches?: LinkOption[];
    } | null>(null);
    const runLinkRef = useRef<(option: LinkOption) => void>(() => {});
    const handleM1ReferenceSelectedRef = useRef<(ref: MetaclassReference, conn?: Connection) => void>(() => {});
    const handleObjectEdgeSelectedRef = useRef<(match: IRConnectRuleMatch, conn?: Connection) => void>(() => {});
    // Mirror of the IR interaction plan for stable-dep callbacks (same pattern as modeInfoRef).
    const irPlanRef = useRef<IRInteractionPlan | null>(null);

    // Notation and colors are per tab (P-2026-11-21-0100): a canvas opens on its tab's value (the editor groups record),
    // else on the last value chosen anywhere (the global key), else on the default. The tab's value is noted at mount
    // and on every change, as EditorSwitch notes the viewpoint; only a choice writes the global key, so a reload that
    // mounts several tabs leaves it on the last choice.
    // One notation since P-2026-11-29-1742: a retired id, on the tab or in the global key, opens as uml, and compact
    // with members hidden (openingNotationView). Both states are seeded from one read; the effects below rewrite the
    // tab record to the mapped values at mount, as for an unknown id.
    const [openingView] = useState(() => openingNotationView(tabId));
    const [notation, setNotation] = useState<NotationMode>(openingView.notation);

    useEffect(() => { noteTabViewPref(tabId, 'notation', notation); }, [tabId, notation]);

    // A choice (the chip, View › Syntax): the tab's value and the global key.
    const chooseNotation = useCallback((next: NotationMode) => {
        setNotation(next);
        chooseViewPref(tabId, 'notation', next);
    }, [tabId]);

    // Members shown or hidden, the third per-tab view pref (P-2026-11-29-1740): seeded and noted as the notation,
    // default shown. No menu entry sets it yet; the canvas view publishes it.
    const [showMembers, setShowMembers] = useState<boolean>(openingView.showMembers);

    useEffect(() => { noteTabViewPref(tabId, 'showMembers', showMembers); }, [tabId, showMembers]);

    const chooseMembersShown = useCallback((next: boolean) => {
        setShowMembers(next);
        chooseShowMembers(tabId, next);
    }, [tabId]);

    // User-created (seed-driven) palettes: one store for every canvas since P-2026-11-30-1750, which also owns the
    // one runtime <style> of their color sets. Declared above colorScheme so the opening read below sees the list.
    const customPalettes = useCustomPalettes();

    // Color scheme: per tab, as the notation above.
    // Monochrome, High Contrast and Print open as `default` with a pair since P-2026-11-30-1438 (openingColorView):
    // the scheme and the pair below are seeded from one read, and the effects rewrite the tab record to the mapped values.
    // A stored custom palette scheme opens as `default` with the palette as the set while it exists (P-2026-11-30-1750).
    const VALID_SCHEMES: ColorScheme[] = ['default', 'monochrome', 'sapphire', 'amethyst', 'jade', 'terracotta', 'crimson', 'high-contrast', 'print'];
    const [openingColors] = useState(() => openingColorView(tabId,
        v => VALID_SCHEMES.includes(v as ColorScheme), undefined, customPaletteExists));
    const [colorScheme, setColorScheme] = useState<ActiveColorScheme>(openingColors.colorScheme);

    useEffect(() => { noteTabViewPref(tabId, 'colorScheme', colorScheme); }, [tabId, colorScheme]);

    // Node style and color set of the abstract syntax (P-2026-11-30-1205): on the root only while the scheme is
    // `default`. Per tab since P-2026-11-30-1343, as the notation: the tab's value, else the global keys
    // `editor-v2-node-style` and `editor-v2-color-set`, else Accent bar plus Blue; an unknown value is the default.
    // View › Style and View › Colors set them (P-2026-11-30-1438), seeded with the scheme by `openingColorView`. The
    // editor context does not carry them: no node reads the pair, the look is the root classes below.
    const [nodeStyle, setNodeStyle] = useState<NodeStyle>(openingColors.nodeStyle);
    const [colorSet, setColorSet] = useState<ActiveColorSet>(openingColors.colorSet);

    useEffect(() => { noteTabViewPref(tabId, 'nodeStyle', nodeStyle); }, [tabId, nodeStyle]);
    useEffect(() => { noteTabViewPref(tabId, 'colorSet', colorSet); }, [tabId, colorSet]);

    // A choice: the tab's value and the global key, as a notation or colors choice.
    const chooseNodeStyle = useCallback((next: NodeStyle) => {
        const style = readNodeStyle(next);
        setNodeStyle(style);
        chooseViewPref(tabId, 'nodeStyle', style);
    }, [tabId]);
    const chooseColorSet = useCallback((next: ActiveColorSet) => {
        const set = readActiveColorSet(next, customPaletteExists);
        setColorSet(set);
        chooseViewPref(tabId, 'colorSet', set);
    }, [tabId]);

    // A choice (View › Colors, its Palette submenu, the palette manager, a new palette): the tab's value and the global key.
    const chooseColorScheme = useCallback((next: ActiveColorScheme) => {
        setColorScheme(next);
        chooseViewPref(tabId, 'colorScheme', next);
    }, [tabId]);

    // Create a seed-driven palette in the shared store and pick it, as a color set, in this tab only.
    const handleCreateCustomPalette = useCallback((name: string, seed: string) => {
        const id = createCustomPalette(name, seed);
        chooseColorScheme('default');
        chooseColorSet(id);
    }, [chooseColorScheme, chooseColorSet]);

    // Rename a custom palette (name only, id and seed unchanged): every canvas reads the new label at once.
    const handleRenameCustomPalette = useCallback((id: string, name: string) => {
        renameCustomPalette(id, name);
    }, []);

    // Delete a custom palette: every canvas whose set it was falls back to Blue at once (the effect below).
    const handleDeleteCustomPalette = useCallback((id: string) => {
        deleteCustomPalette(id);
    }, []);

    useEffect(() => {
        if (isCustomPaletteId(colorSet) && !customPalettes.some(p => p.id === colorSet)) setColorSet(DEFAULT_COLOR_SET);
    }, [customPalettes, colorSet]);

    // Block native text selection on the canvas. CSS `user-select: none` is
    // not enough — the browser ignores it once a drag is already in flight,
    // so dragging from a node to draw an edge would still highlight the
    // node's text. Inputs/textareas/contenteditable opt out so inline
    // editing keeps working. Re-runs on mode change because the canvas div
    // (and its ref) is unmounted in `classic` mode.
    useEffect(() => {
        const container = editorContainerRef.current;
        if (!container) return;
        const onSelectStart = (e: Event) => {
            const t = e.target as HTMLElement | null;
            if (!t) return;
            if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) return;
            e.preventDefault();
        };
        container.addEventListener('selectstart', onSelectStart);
        return () => container.removeEventListener('selectstart', onSelectStart);
    }, [editorMode]);

    // Listen for jjodel:selectNode events from the TreeView to select nodes on canvas
    useEffect(() => {
        const handleSelectNode = (event: Event) => {
            const { nodeId, modelId } = (event as CustomEvent).detail || {};
            if (!nodeId || modelId !== modelid) return;
            setNodes(nds => nds.map(n => ({ ...n, selected: n.id === nodeId })));
            setEdges(eds => eds.map(e => ({ ...e, selected: false })));
            // Bring the selected node into view on React Flow's own pane (P-2026-10-25-1441):
            // same zoom, no move when it is already fully inside.
            const targetNode = getNodes().find(n => n.id === nodeId);
            if (targetNode) {
                const box = {
                    x: targetNode.position?.x ?? 0,
                    y: targetNode.position?.y ?? 0,
                    width: targetNode.measured?.width ?? 150,
                    height: targetNode.measured?.height ?? 50,
                };
                const { width, height } = storeApi.getState();
                const next = revealViewport(box, getViewport(), { width, height }, paneRightInset());
                if (next) setViewport(next, { duration: 300 });
            }
        };
        window.addEventListener(JjodelEvents.SELECT_NODE, handleSelectNode);
        return () => window.removeEventListener(JjodelEvents.SELECT_NODE, handleSelectNode);
    }, [modelid, setNodes, setEdges, getNodes, getViewport, setViewport, storeApi]);

    // Polymetric view modal (triggered via Tools menu CustomEvent)
    const [polymetricOpen, setPolymetricOpen] = useState(false);
    // Small-metamodel guard (P-2026-10-19-1745): same count PolymetricView renders
    const [polymetricGuardOpen, setPolymetricGuardOpen] = useState(false);

    useEffect(() => {
        const handlePolymetric = () => {
            if (!modelid) return;
            if (!isModelMode && countPolymetricMetaclasses(modelid) < POLYMETRIC_MIN_METACLASSES) {
                setPolymetricGuardOpen(true);
                return;
            }
            setPolymetricOpen(true);
        };
        window.addEventListener(JjodelEvents.OPEN_POLYMETRIC, handlePolymetric);
        return () => window.removeEventListener(JjodelEvents.OPEN_POLYMETRIC, handlePolymetric);
    }, [modelid, isModelMode]);

    // History for undo/redo
    const { takeSnapshot, undo, redo, canUndo, canRedo } = useHistory(getNodes, getEdges);
    // Force re-render to update canUndo/canRedo
    const [, forceUpdate] = useState({});

    // ── D-layer undo/redo in JjOM mode (R-UNDO-1) ────────────────────────
    // In JjOM mode editor-v2 runs NO history of its own: Cmd+Z is swallowed by
    // Navbar, which listens in the CAPTURE phase on `window` (Navbar.tsx:1278-1279)
    // and calls stopImmediatePropagation for 'Z' (Navbar.tsx:962-964) before any
    // context logic, so the onKeyDown below never fires for it and the keystroke
    // becomes an UndoAction on the D-layer. A session history would therefore be a
    // second, divergent undo that the keyboard never reaches. The toolbar buttons
    // drive the same D-layer stack instead. `useHistory` above stays in force for
    // non-JjOM mode, untouched.

    // `U.userHasInteracted` gates the D-layer undo (isRelevantChangeCheck, reducer.ts:1277).
    // The 2026-08-24 kill-switch was retired after the runtime measurement of addendum §8 in docs/discovery/discovery_2026-08-24_undo_reducer_rename.md.
    // Raising it on the first pointerdown/keydown on the panel keeps the programmatic boot writes (ELK auto-layout, deferred re-layout) out of the undo stack.
    const markUserInteracted = useCallback(() => {
        if (!U.userHasInteracted) U.userHasInteracted = true;
    }, []);

    // `statehistory` is a module singleton, not part of the Redux state, so it cannot
    // be selected in the ordinary sense. It can be SAMPLED: a useSelector body runs on
    // every store notification, and UndoAction/RedoAction go through the store, so this
    // is a read-after-dispatch. Format "undoable:redoable".
    const dHistorySig = useSelector(() => {
        const h = (statehistory as any)[DUser.current];
        return `${h?.undoable?.length ?? 0}:${h?.redoable?.length ?? 0}`;
    });
    const [dUndoLen, dRedoLen] = dHistorySig.split(':').map(Number);

    // Persistence after an undo/redo. The Navbar path does not call scheduleLayoutSave,
    // and doUndoRedo cannot be observed through the state: the branch that would write
    // `action_title = 'undone N steps'` is commented out (reducer.ts:1139-1146). What is
    // observable is the stack itself. An ordinary action only ever GROWS `undoable` and
    // never touches `redoable`; an undo pops `undoable` and pushes `redoable`, a redo the
    // mirror. So "either length decreased" fires on undo/redo and on nothing else.
    const prevHistLenRef = useRef<{ u: number; r: number } | null>(null);
    useEffect(() => {
        const prev = prevHistLenRef.current;
        prevHistLenRef.current = { u: dUndoLen, r: dRedoLen };
        if (!prev) return; // first render: nothing happened yet
        if (dUndoLen < prev.u || dRedoLen < prev.r) scheduleLayoutSave();
    }, [dUndoLen, dRedoLen, scheduleLayoutSave]);

    // Alignment tools
    const {
        alignLeft,
        alignCenterVertical,
        alignRight,
        alignTop,
        alignCenterHorizontal,
        alignBottom,
        distributeHorizontally,
        distributeVertically,
    } = useAlignment();

    // Auto-anchor for optimal edge routing
    const { getOptimalAnchors } = useAutoAnchor();

    // Propagate the selected instance's size to all instances of an IR view.
    // Fired by the "Propaga dimensione" button in VertexAuthoringPanel (which only
    // knows view.id, not the canvas): source and targets are resolved here.
    // Object nodes do NOT read w/h back from the DVertex (discovery 2026-07-27), so
    // the size is applied to the live RF nodes; syncSizeBatchToJjom persists it in
    // the D-layer for edge geometry and parity with manual resize.
    useEffect(() => {
        const handlePropagateSize = (event: Event) => {
            const { viewId } = (event as CustomEvent).detail || {};
            if (!viewId) return;

            const state: any = store.getState();
            const lookup = state.idlookup;
            const index = tabIRIndex(state);
            if (!index || !lookup) return;
            const readCtx = makeReadCtx(lookup);

            const resolvesToView = (n: Node): boolean => {
                if (n.type !== 'objectNode') return false;
                const objectId = lookup?.[n.id]?.model;
                const classId = (n.data as any)?.instanceOfClassId;
                if (typeof objectId !== 'string' || !classId) return false;
                return resolveIRView(objectId, classId, index, readCtx, lookup)?.viewId === viewId;
            };

            // Targets = every object node resolving to this view. None → the view is
            // not rendered in this editor, stay silent (no spurious cross-editor warn).
            const targets = getNodes().filter(resolvesToView);
            if (targets.length === 0) return;

            // Source = the single SELECTED instance of this view. 0 or >1 → no-op + warn.
            const sources = targets.filter(n => n.selected);
            if (sources.length !== 1) {
                toast.warning('Select exactly one instance of this view as the size source.');
                return;
            }
            const src = sources[0];
            const w = src.measured?.width ?? (src as any).width;
            const h = src.measured?.height ?? (src as any).height;
            if (w == null || h == null) {
                toast.warning('The source size is not available.');
                return;
            }

            const targetIds = new Set(targets.map(n => n.id));
            takeSnapshot();
            // In-session render: size applied top-level on the RF node (measured reset
            // forces re-measure), the same channel the NodeResizer uses.
            setNodes(nds => nds.map(n =>
                targetIds.has(n.id) ? { ...n, width: w, height: h, measured: undefined } : n
            ));
            // D-layer persistence (single TRANSACTION).
            syncSizeBatchToJjom([...targetIds].map(id => ({ vertexId: id, w, h })), undefined, modelidRef.current);
            scheduleLayoutSave();
        };
        window.addEventListener(JjodelEvents.PROPAGATE_VIEW_SIZE, handlePropagateSize);
        return () => window.removeEventListener(JjodelEvents.PROPAGATE_VIEW_SIZE, handlePropagateSize);
    }, [getNodes, setNodes, scheduleLayoutSave, takeSnapshot]);


    // Helper: build node positions map for spatial port ordering
    // The measured size travels with the centre: portDistribution needs the side
    // LENGTH to know how many anchors physically fit on it (sideCapacity), and
    // without it falls back to the fixed pool capacity. Both values were already
    // read here to compute the centre — they were just being discarded.
    const buildNodePositions = useCallback((nodeList: Node[]) => {
        const map = new Map<string, { centerX: number; centerY: number; width: number; height: number }>();
        for (const n of nodeList) {
            const w = ((n.measured?.width ?? (n as any).width ?? 180) as number);
            const h = ((n.measured?.height ?? (n as any).height ?? 80) as number);
            map.set(n.id, {
                centerX: n.position.x + w / 2,
                centerY: n.position.y + h / 2,
                width: w,
                height: h,
            });
        }
        return map;
    }, []);

    // Apply port distribution — assigns indexed handle IDs to edges.
    // All handles are pre-allocated in the DOM (pool pattern), so we can
    // assign the correct indexed handles immediately without waiting.
    const applyDistribution = useCallback((edgeList: Edge[]): Edge[] => {
        const currentNodes = getNodes();
        const nodeIds = currentNodes.map(n => n.id);
        const positions = buildNodePositions(currentNodes);

        // Pinned endpoints are declared to the distribution so the capacity spill
        // leaves them where the user put them. A pin is explicit — written only by
        // a manual EndpointHandles gesture — so an absent flag means "auto".
        const distributable = edgeList.map(e => {
            const d = e.data as { sourceAnchor?: AnchorConfig; targetAnchor?: AnchorConfig } | undefined;
            return {
                ...e,
                sourcePinned: d?.sourceAnchor?.mode === 'pinned',
                targetPinned: d?.targetAnchor?.mode === 'pinned',
            };
        });

        const { edgeHandles } = distributeWithApproachSwitch(distributable, nodeIds, positions);

        const handleIdx = (h?: string | null): number => {
            const m = h?.match(/-(\d+)$/);
            return m ? parseInt(m[1], 10) : 0;
        };

        // Only reference edges draw a cardinality and a (non-hover) role. The
        // composition/instanceRef types are M1 (no cardinality); M2 containments are
        // themselves reference edges with kind='composition'. See 2c discovery.
        const CARD_TYPES = new Set(['reference']);
        const ROLE_TYPES = new Set(['reference']);

        // (A) Cardinality depth stagger — grouped by (target node, target side).
        const cardGroups = new Map<string, string[]>();
        for (const edge of edgeList) {
            if (!CARD_TYPES.has(edge.type ?? '')) continue;
            const th = edgeHandles.get(edge.id)?.targetHandle ?? edge.targetHandle ?? null;
            if (!th) continue;
            const key = `${edge.target}:${getSideFromHandle(th)}`;
            if (!cardGroups.has(key)) cardGroups.set(key, []);
            cardGroups.get(key)!.push(edge.id);
        }
        const cardShift = new Map<string, number>();
        for (const ids of cardGroups.values()) {
            if (ids.length < 2) continue; // single cardinality: no stagger
            ids.sort((a, b) =>
                handleIdx(edgeHandles.get(a)?.targetHandle) - handleIdx(edgeHandles.get(b)?.targetHandle));
            ids.forEach((id, i) => cardShift.set(id, i * CARD_STAGGER_STEP));
        }

        // (B) Role arc-slide — grouped by unordered {source, target} pair (bundles).
        const pairKey = (e: { source: string; target: string }): string =>
            e.source < e.target ? `${e.source}|${e.target}` : `${e.target}|${e.source}`;
        const roleGroups = new Map<string, string[]>();
        for (const edge of edgeList) {
            if (!ROLE_TYPES.has(edge.type ?? '')) continue;
            const key = pairKey(edge);
            if (!roleGroups.has(key)) roleGroups.set(key, []);
            roleGroups.get(key)!.push(edge.id);
        }
        const roleShift = new Map<string, number>();
        for (const ids of roleGroups.values()) {
            if (ids.length < 2) continue; // lone edge: midpoint unchanged
            ids.sort(); // deterministic by edge id
            const center = (ids.length - 1) / 2;
            ids.forEach((id, i) => roleShift.set(id, (i - center) * ROLE_ARC_STEP));
        }

        // (C) Corsie — separazione dei corridoi condivisi da archi DIVERSI.
        // `applyBundleSpread` copre solo gli archi della stessa coppia di nodi; fra
        // coppie diverse i corridoi si sovrapponevano (misurato: 44 coppie sotto gli
        // 8px su 95 segmenti). Qui la geometria si ricostruisce con la stessa catena
        // che `UnifiedEdge` percorre — gli handle appena distribuiti, non quelli
        // dell'arco in ingresso — e i tratti d'approccio entrano come ostacoli fissi.
        // A node the run hides keeps its box (P-2026-10-04-0935), so the lanes do not move with the events.
        // The same boxes bound the lane shifts, so no shift moves a detour into a body (P-2026-12-11-1935).
        const laneRects = currentNodes.filter(occupiesCanvas).map(n => getNodeRect(n)).filter(r => r.width > 0 && r.height > 0);
        setLaneShifts(computeLaneShifts(laneEdgesFromLayout(
            edgeList.map(e => ({
                id: e.id,
                source: e.source,
                target: e.target,
                sourceHandle: edgeHandles.get(e.id)?.sourceHandle ?? e.sourceHandle,
                targetHandle: edgeHandles.get(e.id)?.targetHandle ?? e.targetHandle,
                type: e.type,
                data: e.data,
            })),
            positions,
            laneRects,
            // The drawn inheritance trees are fixed lane occupants (P-2026-12-13-1345).
            currentNodes.filter(occupiesCanvas).map(n => ({ id: n.id, type: n.type ?? '', rect: getNodeRect(n) })).filter(r => r.rect.width > 0 && r.rect.height > 0),
        ), laneRects));

        return edgeList.map(edge => {
            const distributed = edgeHandles.get(edge.id);
            const cShift = cardShift.get(edge.id) ?? 0;
            const rShift = roleShift.get(edge.id) ?? 0;
            const handlesChanged = !!distributed &&
                (edge.sourceHandle !== distributed.sourceHandle ||
                 edge.targetHandle !== distributed.targetHandle);
            const data = edge.data as { cardinalityShift?: number; roleArcShift?: number } | undefined;
            const cChanged = (data?.cardinalityShift ?? 0) !== cShift;
            const rChanged = (data?.roleArcShift ?? 0) !== rShift;
            if (!handlesChanged && !cChanged && !rChanged) return edge; // preserve identity → no re-render
            return {
                ...edge,
                ...(distributed
                    ? { sourceHandle: distributed.sourceHandle, targetHandle: distributed.targetHandle }
                    : {}),
                data: { ...edge.data, cardinalityShift: cShift, roleArcShift: rShift },
            };
        });
    }, [getNodes, buildNodePositions]);
    applyDistributionRef.current = applyDistribution;

    // Co-evolution: class removal with hierarchy collapse + orphan instances
    const { handleClassRemoval } = useClassRemoval(
        modelid, isJjomMode, setNodes, setEdges,
        getNodes, getEdges, takeSnapshot, applyDistribution,
    );

    // ── Reactive distribution guard ─────────────────────────────────────
    // Ensures edges always have correctly distributed handle indices.
    // Safety net for code paths that set edges without applyDistribution
    // (JjOM initial/incremental sync, undo/redo, paste, etc.).
    // Uses useLayoutEffect to apply distribution BEFORE browser paint,
    // eliminating flicker where edges briefly appear at center (index 0).
    // After distribution, explicitly calls updateNodeInternals so React Flow
    // re-measures handle DOM positions and redraws edges at correct anchors.
    //
    // IMPORTANT: uses refs for setEdges and applyDistribution to keep deps
    // minimal ([edges, storeApi]) and avoid re-entrance loops.  Pending
    // rAF/setTimeout handles are tracked and cancelled on re-entry to
    // prevent cascading updateNodeInternals calls that accumulate over time.
    const lastDistributionKeyRef = useRef<string>('');
    const pendingMeasureCleanupRef = useRef<(() => void) | null>(null);

    useLayoutEffect(() => {
        if (edges.length === 0) {
            lastDistributionKeyRef.current = '';
            return;
        }

        // Fingerprint from edge IDs + handles — changes on add/remove/handle reassignment
        const topologyKey = edges
            .map(e => `${e.id}|${e.sourceHandle ?? ''}|${e.targetHandle ?? ''}`)
            .sort()
            .join('||');

        if (topologyKey === lastDistributionKeyRef.current) return;

        // Cancel any pending measurement from a previous distribution cycle
        // to prevent cascading updateNodeInternals calls accumulating over time.
        pendingMeasureCleanupRef.current?.();
        pendingMeasureCleanupRef.current = null;

        const distribute = applyDistributionRef.current;
        if (!distribute) return;

        const distributed = distribute(edges);

        // Check if distribution would actually change any handles
        const affectedNodeIds = new Set<string>();
        let needsUpdate = false;
        for (let i = 0; i < edges.length; i++) {
            if (edges[i].sourceHandle !== distributed[i].sourceHandle) {
                needsUpdate = true;
                affectedNodeIds.add(edges[i].source);
            }
            if (edges[i].targetHandle !== distributed[i].targetHandle) {
                needsUpdate = true;
                affectedNodeIds.add(edges[i].target);
            }
        }

        if (needsUpdate) {
            setEdgesRef.current(distributed);
            lastDistributionKeyRef.current = distributed
                .map(e => `${e.id}|${e.sourceHandle ?? ''}|${e.targetHandle ?? ''}`)
                .sort()
                .join('||');

            // Force React Flow to re-measure handle DOM positions.
            //
            // Timing chain: setEdges (React state) → StoreUpdater useEffect
            // syncs to RF store → DynamicHandles re-renders handles at new
            // CSS positions → DOM committed → browser paints → measure.
            //
            // Double-rAF ensures measurement happens AFTER the browser has
            // painted the new CSS positions. Without this, getBoundingClientRect
            // returns stale values (handles at 50%) because CSS percentage
            // positions haven't been resolved yet.
            const allNodeIds = new Set<string>();
            for (const edge of distributed) {
                allNodeIds.add(edge.source);
                allNodeIds.add(edge.target);
            }
            const nodeIdList = Array.from(allNodeIds);

            // Track whether this measurement cycle has been superseded
            let cancelled = false;

            const measureAndUpdate = () => {
                if (cancelled) return;
                const state = storeApi.getState();
                const domNode = state.domNode;
                if (!domNode) return;
                // One DOM pass for all nodes instead of one full-DOM
                // querySelector per node (leva 4, micro-fix).
                const elementsById = new Map<string, Element>();
                domNode.querySelectorAll('.react-flow__node').forEach((el: Element) => {
                    const did = el.getAttribute('data-id');
                    if (did) elementsById.set(did, el);
                });
                const updates = new Map();
                for (const nodeId of nodeIdList) {
                    const nodeElement = elementsById.get(nodeId);
                    if (nodeElement) {
                        updates.set(nodeId, { id: nodeId, nodeElement, force: true });
                    }
                }
                if (updates.size > 0) {
                    state.updateNodeInternals(updates);
                }
            };

            // Double-rAF: first rAF fires before next paint, second fires
            // after that paint — guaranteeing CSS percentages are resolved.
            const rafId1 = requestAnimationFrame(() => {
                if (cancelled) return;
                requestAnimationFrame(measureAndUpdate);
            });
            // Safety net: in case the render chain needs extra cycles
            // (e.g. StoreUpdater → zustand → DynamicHandles → paint)
            const timerId = setTimeout(() => {
                if (cancelled) return;
                requestAnimationFrame(() => {
                    if (cancelled) return;
                    requestAnimationFrame(measureAndUpdate);
                });
            }, 100);

            pendingMeasureCleanupRef.current = () => {
                cancelled = true;
                cancelAnimationFrame(rafId1);
                clearTimeout(timerId);
            };
        } else {
            lastDistributionKeyRef.current = topologyKey;
        }

        return () => {
            // Cleanup on unmount or before next effect execution
            pendingMeasureCleanupRef.current?.();
            pendingMeasureCleanupRef.current = null;
        };
    }, [edges, storeApi]);

    // Get selected nodes and edges for properties panel
    const selectedNodes = useMemo(() => nodes.filter((n) => n.selected), [nodes]);
    const selectedEdges = useMemo(() => edges.filter((e) => e.selected), [edges]);

    // Publish React Flow's multi-selection (R-JJD-3): one emission per animation frame at most,
    // none when the ordered list is unchanged. Read-only: `_lastSelected` and selectElement are
    // untouched, so single selection works as before.
    const publishedSelectionRef = useRef<string[]>([]);
    const selectionFrameRef = useRef<number | null>(null);
    const selectedNodesRef = useRef(selectedNodes);
    selectedNodesRef.current = selectedNodes;
    useEffect(() => {
        if (selectionFrameRef.current !== null) return;
        selectionFrameRef.current = requestAnimationFrame(() => {
            selectionFrameRef.current = null;
            const prev = publishedSelectionRef.current;
            const next = orderSelection(prev, selectedNodesRef.current.map((n) => n.id));
            if (sameIdList(prev, next)) return;
            publishedSelectionRef.current = next;
            const detail: CanvasSelectionDetail = {
                modelId: modelid ?? '',
                nodeIds: next,
                elementIds: resolveElementIds(next, (store.getState() as any).idlookup),
            };
            window.dispatchEvent(new CustomEvent(JjodelEvents.CANVAS_SELECTION_CHANGED, { detail }));
        });
    }, [selectedNodes, modelid]);
    useEffect(() => () => {
        if (selectionFrameRef.current !== null) cancelAnimationFrame(selectionFrameRef.current);
        selectionFrameRef.current = null;
        if (publishedSelectionRef.current.length === 0) return;
        publishedSelectionRef.current = [];
        const detail: CanvasSelectionDetail = { modelId: modelid ?? '', nodeIds: [], elementIds: [] };
        window.dispatchEvent(new CustomEvent(JjodelEvents.CANVAS_SELECTION_CHANGED, { detail }));
    }, [modelid]);

    // Canonical selection channel — `_lastSelected.modelElement` is written by both
    // flow (`useJjomSelection.selectElement`) and classic (`graphElement.select` /
    // `onMouseDown`). Used to drive PalettePanel's context-aware sections so the
    // palette reacts to selection from either editor. React Flow's `n.selected`
    // (above) only tracks flow-initiated selection and is unsuitable for this.
    const lastSelectedModelElement = useSelector((s: DState) =>
        (s as any)._lastSelected?.modelElement as string | undefined
    );
    const classPropertyEnabled = useSelector((state: any) =>
        isModelMode && !!modelid && ontoClassLevel && selectionTakesProperty(state.idlookup ?? {}, modelid, lastSelectedModelElement));
    const ontoPropertyEnabled = useSelector((state: any) =>
        !!modelid && !!ontoPropertySig && selectionTakesProperty(state.idlookup ?? {}, modelid, lastSelectedModelElement));

    // ── Reference stabilizer for ReactFlow props ─────────────────────
    // StoreUpdater compares nodes/edges by REFERENCE. If the reference
    // changes (even with identical content), it calls setNodes() → re-render
    // → new reference → infinite loop. The Jjodel action system dispatches
    // via setTimeout (action.ts:349) causing updates outside React's batch,
    // which can create reference-only changes.
    //
    // This guard returns the SAME array reference when the structural
    // content hasn't changed, breaking the StoreUpdater feedback loop.
    const stableNodesRef = useRef<Node[]>([]);
    const stableEdgesRef = useRef<Edge[]>([]);

    const stableNodes = useMemo(() => {
        const prev = stableNodesRef.current;
        if (prev.length !== nodes.length) { stableNodesRef.current = nodes; return nodes; }
        for (let i = 0; i < nodes.length; i++) {
            const p = prev[i], n = nodes[i];
            if (p === n) continue; // same object — fast path
            if (p.id !== n.id
                || p.type !== n.type
                || p.data !== n.data
                || p.selected !== n.selected
                || p.dragging !== n.dragging
                || p.hidden !== n.hidden
                || Math.abs((p.position?.x ?? 0) - (n.position?.x ?? 0)) > 0.1
                || Math.abs((p.position?.y ?? 0) - (n.position?.y ?? 0)) > 0.1
                || (p.measured?.width ?? 0) !== (n.measured?.width ?? 0)
                || (p.measured?.height ?? 0) !== (n.measured?.height ?? 0)
            ) {
                stableNodesRef.current = nodes;
                return nodes;
            }
        }
        return prev; // structurally identical → return SAME reference
    }, [nodes]);

    const stableEdges = useMemo(() => {
        const prev = stableEdgesRef.current;
        if (prev.length !== edges.length) { stableEdgesRef.current = edges; return edges; }
        for (let i = 0; i < edges.length; i++) {
            const p = prev[i], e = edges[i];
            if (p === e) continue;
            if (p.id !== e.id
                || p.source !== e.source
                || p.target !== e.target
                || p.sourceHandle !== e.sourceHandle
                || p.targetHandle !== e.targetHandle
                || p.type !== e.type
                || p.data !== e.data
                || p.selected !== e.selected
                || p.hidden !== e.hidden
            ) {
                stableEdgesRef.current = edges;
                return edges;
            }
        }
        return prev;
    }, [edges]);

    // IR containment decoration (Fase 2b): hidden subtrees + lifted edges when
    // the active viewpoint has IR graphVertex views. Pass-through (same array
    // references) otherwise — zero cost for non-IR sessions.
    const irContainment = useIRContainment(stableNodes, stableEdges, viewpointId);
    // The containment model of the last decoration, read by the graphVertex gestures (S3, R-GV-8) in the drag-end,
    // resize, drop and connect paths below.
    const irContainmentRef = useRef(irContainment);
    irContainmentRef.current = irContainment;

    // React Flow renders only the elements in view (P-2026-11-02-0020) unless a view that can draw an object on
    // canvas needs its node mounted: a graphVertex container, or a box derived from content (onlyRenderVisible.ts).
    // Keyed on the containment model, which follows the viewpoint and the node set; with no IR viewpoint it is the
    // same empty model on every render, so this runs once.
    const onlyRenderVisible = useMemo(() => {
        const model = irContainment.model;
        if (model.objByVertex.size === 0) return true;
        const state: any = store.getState();
        const index = tabIRIndex(state);
        return canRenderOnlyVisible(index, state.idlookup ?? {}, model.objByVertex.values(), model.containers.size);
    }, [irContainment.model]);

    /**
     * Membership slot edits of a graphVertex gesture (S3, R-GV-8): an append through the L-proxy `.values` setter, as
     * handleReconnect writes a slot, a removal by value (LIR §4). The caller wraps them in ONE SetField-only
     * TRANSACTION (no creator inside, §3.3): one composite action, one undo (docs/lir/lir_2026-10-10_graphvertex_s3.md
     * §1). An op that would change nothing is skipped.
     */
    const applyMembershipOps = useCallback((ops: MembershipOp[]) => {
        for (const op of ops) {
            const owner: any = LPointerTargetable.fromPointer(op.slot.ownerId as any);
            const slot = owner?.['$' + op.slot.feature];
            if (!slot) continue;
            const next = nextValues(slot.__raw?.values ?? [], op);
            if (!next) continue;
            // A removal goes by value: `set_values` cannot shrink a list (its excess '-=' carries no value and
            // the reducer reports no change), so a shorter array would leave the old tail in place. An append keeps
            // the L setter, which re-fathers on a containment slot (setValueAtPosition).
            if (op.op === 'remove') SetFieldAction.new(slot.id, 'values', op.value as any, '-=', true);
            else slot.values = next;
        }
    }, []);

    // The run's events are not drawn while a run of this model exists (R-SIM-16, R-SIM-29; P-2026-10-04-0935):
    // flagged hidden on the arrays handed to React Flow only, so nothing is written, laid out or persisted. Keyed on
    // the run's alphabet, which a step keeps: a step recomputes nothing, and Stop gives back the arrays of before.
    useSimVersion();
    const simEvents = modelid ? getSimRun(modelid)?.alphabet : undefined;
    const flowElements = useMemo(
        () => hideRunEvents(irContainment.nodes, irContainment.edges, simEvents,
            nodeId => (store.getState() as any).idlookup?.[nodeId]?.model),
        [irContainment.nodes, irContainment.edges, simEvents],
    );

    // Ghost preview of a planned script (S4b, R-JJD-2): synthetic nodes and edges appended to the arrays handed to
    // React Flow, as the run's events are hidden above. No D-object, never draggable or selectable, ids prefixed and
    // filtered out of getNodes/getEdges and of every handler below. Same arrays as before when there is no preview.
    useEffect(() => installScriptPreviewListener(() => (store.getState() as any).idlookup ?? {}), []);
    const scriptPreview = useScriptPreview(modelid);
    // The ghosts read the rows, edge labels and edges the canvas has drawn (P-2026-10-25-0110): one more pass
    // two frames after a new preview, when the DOM shows what the first pass was computed before.
    const [previewLayoutPass, setPreviewLayoutPass] = useState(0);
    useEffect(() => {
        if (!scriptPreview) return;
        let second = 0;
        const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setPreviewLayoutPass((n) => n + 1)); });
        return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
    }, [scriptPreview]);
    const canvasElements = useMemo(() => {
        if (!scriptPreview) return flowElements;
        const idlookup = (store.getState() as any).idlookup ?? {};
        const drawn = drawnNodes(flowElements.nodes, (nodeId) => {
            const model = idlookup[nodeId]?.model;
            return typeof model === 'string' && model ? model : undefined;
        });
        return appendPreview(flowElements, buildPreviewElements(scriptPreview.plan, scriptPreview.world, drawn, scriptPreview.script, measureObstacles(drawn)));
    }, [flowElements, scriptPreview, previewLayoutPass]);

    // A large canvas that renders only the visible elements hands React Flow its never-measured nodes with the
    // handles of the DynamicHandles pool and an estimated size, so React Flow does not mount every one of them to
    // measure it (P-2026-11-04-0901, LIR docs/discovery/lir_2026-11-04_canvas_mount_unmeasured.md). The canvas state
    // never holds the estimate. `mountAll` suspends the decoration while the auto-layout waits for real sizes.
    const [mountAll, setMountAll] = useState(false);
    const decorationCacheRef = useRef(new Map<string, DecorationEntry>());
    // Ids React Flow has measured at least once, and ids that went in decorated and are not measured yet.
    const measuredIdsRef = useRef(new Set<string>());
    const decoratedIdsRef = useRef(new Set<string>());
    const rfNodes = useMemo(() => {
        if (mountAll || !shouldDecorate(onlyRenderVisible, canvasElements.nodes.length)) {
            decorationCacheRef.current.clear();
            decoratedIdsRef.current.clear();
            return canvasElements.nodes;
        }
        const out = decorateUnmeasured(canvasElements.nodes, canvasElements.edges, decorationCacheRef.current, measuredIdsRef.current);
        decoratedIdsRef.current.clear();
        if (out !== canvasElements.nodes) for (const n of out) if (isDecorated(n)) decoratedIdsRef.current.add(n.id);
        return out;
    }, [canvasElements, onlyRenderVisible, mountAll]);

    // The first measurement of a node that went in decorated: one more port distribution, coalesced on two frames,
    // reads its real size once the canvas state holds it. Distribution never runs on the estimate.
    const measuredRedistributionRafRef = useRef(0);
    const noteMeasurements = useCallback((changes: any[]) => {
        let first = false;
        for (const c of changes) {
            if (c?.type !== 'dimensions' || !c.dimensions) continue;
            measuredIdsRef.current.add(c.id);
            if (decoratedIdsRef.current.delete(c.id)) first = true;
        }
        if (!first || measuredRedistributionRafRef.current) return;
        measuredRedistributionRafRef.current = requestAnimationFrame(() => {
            measuredRedistributionRafRef.current = requestAnimationFrame(() => {
                measuredRedistributionRafRef.current = 0;
                if (applyDistributionRef.current) setEdges(eds => applyDistributionRef.current!(eds));
            });
        });
    }, [setEdges]);
    useEffect(() => () => cancelAnimationFrame(measuredRedistributionRafRef.current), []);

    // Persist the merged session override of a synthetic edge on the hidden
    // edge-object's DVertex (gesture end; ghostOffsets pattern, discovery
    // 2026-07-19). Skipped when the resolved view opts out via persistWaypoints.
    const persistIREdgeLayout = useCallback((objectId: string) => {
        const merged = getIREdgeAnchorOverride(objectId);
        if (!merged) return;
        const layout = irEdgeLayoutFromOverride(merged);
        if (!layout || !isIREdgeLayoutPersistable(objectId, undefined, tabIRViewpoint())) return;
        const vertexId = irVertexIdForObject(graphId, objectId);
        if (!vertexId) return;
        syncIREdgeLayoutToJjom(vertexId, layout);
        scheduleLayoutSave();
    }, [graphId, scheduleLayoutSave]);

    // One-time hydration of the IR session stores from the persisted DVertex
    // fields (discovery 2026-07-19 §5). Deferred until an IR viewpoint is
    // active (the persistWaypoints gate needs the resolved index; without an IR
    // viewpoint the overrides are unused anyway). Session wins: only missing
    // keys are seeded, and the per-graph guard prevents any re-seed.
    useEffect(() => {
        if (!graphId || irLayoutHydratedGraphs.has(graphId)) return;
        const state: any = store.getState();
        if (!computeIRSignature(state, tabIRViewpoint())) return;
        irLayoutHydratedGraphs.add(graphId);
        const lookup = state.idlookup ?? {};
        const subs: string[] = lookup[graphId]?.subElements ?? [];
        const layoutEntries: Array<[string, IRAnchorOverride]> = [];
        const collapsedIds: string[] = [];
        for (const vid of subs) {
            const v = lookup[vid];
            if (!v || v.className !== 'DVertex' || typeof v.model !== 'string') continue;
            if (v.irEdgeLayout && isIREdgeLayoutPersistable(v.model, state, tabIRViewpoint())) {
                layoutEntries.push([v.model, {
                    sourceSide: v.irEdgeLayout.sourceSide,
                    targetSide: v.irEdgeLayout.targetSide,
                    waypoints: v.irEdgeLayout.waypoints,
                }]);
            }
            if (v.irCollapsed === true) collapsedIds.push(v.model);
        }
        if (layoutEntries.length) hydrateIREdgeAnchorOverrides(layoutEntries);
        if (collapsedIds.length) hydrateCollapsed(collapsedIds);
    }, [graphId, irContainment]);

    // IR-derived interaction plan (Fase 3): restricts the M1 palette to the
    // metaclasses the active IR viewpoint declares views for. Null = no IR
    // viewpoint → unrestricted palette (current behavior).
    const irInteractionPlan = useIRInteractionPlan(viewpointId);
    irPlanRef.current = irInteractionPlan;

    // Palette intersection with the rootable classes, with normative fallback
    // (spec v1.2 sez. 6): empty intersection → full palette + notice.
    // With an IR plan declaring drop containers, the candidate list also
    // includes the concrete metaclasses droppable inside them (decision D4,
    // discovery 2026-07-20): contained-only classes get a palette entry whose
    // drop is gated to compatible containers by onDrop/onDragOver.
    const irPalette = useMemo(() => {
        let candidates = modeInfo.rootableClasses;
        if (irInteractionPlan && irInteractionPlan.dropContainers.length > 0 && modeInfo.mode === 'model') {
            const droppable = deriveDroppableChildMetaclasses(irInteractionPlan, modeInfo.allClasses);
            if (droppable.size > 0) {
                const present = new Set(candidates.map(c => c.id));
                const extra = modeInfo.allClasses.filter(
                    c => !present.has(c.id) && !c.isAbstract && !c.isSingleton && droppable.has(c.name),
                );
                if (extra.length > 0) candidates = [...candidates, ...extra];
            }
        }
        return applyIRPaletteFilter(candidates, irInteractionPlan);
    }, [modeInfo.rootableClasses, modeInfo.allClasses, modeInfo.mode, irInteractionPlan]);

    // R-EDGE-1: in a metamodel both ends must be class nodes, else xyflow refuses the
    // connection (no snap, no onConnect, no popup). Runs on every pointer move of a
    // connect or reconnect gesture: getNode is a lookup, the mode comes from the editor.
    const isValidConnection = useCallback(
        (connection: Edge | Connection) => isMetamodelConnectionValid(
            modeInfoRef.current.mode,
            getNode(connection.source)?.type,
            getNode(connection.target)?.type,
        ),
        [getNode]
    );

    // Handle new connections: save the valid connection, then show edge type popup on drop
    const onConnect = useCallback(
        (connection: Connection) => {
            // Store the valid connection; onConnectEnd will show the popup
            pendingConnectionRef.current = connection;
        },
        []
    );

    const onConnectEnd = useCallback(
        (event: MouseEvent | TouchEvent) => {
            const connection = pendingConnectionRef.current;
            pendingConnectionRef.current = null;

            // If onConnect never fired, connection will be null here (drop on empty canvas).
            if (!connection || !connection.source || !connection.target) {
                // Invalid connection (dropped on empty canvas) — ignore
                return;
            }

            const clientX = 'touches' in event ? event.changedTouches[0].clientX : event.clientX;
            const clientY = 'touches' in event ? event.changedTouches[0].clientY : event.clientY;

            // ── M1 mode: ObjectNode → ObjectNode connection ──
            const mi = modeInfoRef.current;
            if (mi.mode === 'model') {
                const currentNodes = getNodes();
                const sourceNode = currentNodes.find(n => n.id === connection.source);
                const targetNode = currentNodes.find(n => n.id === connection.target);

                if (sourceNode?.type === 'objectNode' && targetNode?.type === 'objectNode') {
                    const sourceData = sourceNode.data as ObjectNodeData;
                    const targetData = targetNode.data as ObjectNodeData;
                    const sourceMetaclass = mi.allClasses.find(c => c.id === sourceData.instanceOfClassId);
                    const targetMetaclass = mi.allClasses.find(c => c.id === targetData.instanceOfClassId);

                    if (sourceMetaclass) {
                        const compatibleRefs = getCompatibleReferences(
                            sourceMetaclass,
                            targetData.instanceOfClassId,
                            mi.allClasses,
                        );

                        // IR connect rules applicable to this metaclass pair
                        // (object-as-edge creation; wiring cantiere 2026-07-20).
                        const connectMatches = matchConnectRules(
                            irPlanRef.current,
                            sourceData.instanceOfClassId,
                            targetData.instanceOfClassId,
                            mi.allClasses,
                        );

                        // S4 (R-OI-24): at `instance` and `both` a drag between two instances also offers a link
                        // of every association whose ends accept them. At `class` the drag stays as it was.
                        const get = (id: string) => (store.getState() as any)?.idlookup?.[id];
                        const linkMatches = ontoLevelOf(get, viewpointIdRef.current) === 'class'
                            ? []
                            : linkOptions(get, get(connection.source)?.model, get(connection.target)?.model);

                        if (compatibleRefs.length === 0 && connectMatches.length === 0) {
                            // No match opens nothing; one is auto-selected (Q7); two up go to the popup below.
                            if (linkMatches.length === 0) return; // no compatible refs — ignore
                            if (linkMatches.length === 1) {
                                runLinkRef.current(linkMatches[0]);
                                return;
                            }
                        }

                        if (compatibleRefs.length === 1 && connectMatches.length === 0 && linkMatches.length === 0) {
                            // Auto-select: skip popup, create edge directly
                            handleM1ReferenceSelectedRef.current(compatibleRefs[0].ref, connection);
                            return;
                        }

                        if (compatibleRefs.length === 0 && connectMatches.length === 1 && linkMatches.length === 0) {
                            // Auto-create: single applicable IR rule, no direct reference
                            handleObjectEdgeSelectedRef.current(connectMatches[0], connection);
                            return;
                        }

                        // Multiple options: show picker popup (references + IR object-as-edge entries)
                        setPendingM1Connection({
                            connection,
                            position: { x: clientX, y: clientY },
                            compatibleRefs,
                            objectEdgeMatches: connectMatches,
                            linkMatches,
                        });
                    }
                    return;
                }
            }

            // ── M2 flow (existing behavior) ──
            setPendingConnection({
                connection,
                position: { x: clientX, y: clientY },
            });
        },
        [getNodes]
    );

    // Called when user picks an edge type from the popup
    const handleEdgeTypeSelected = useCallback(
        (choice: EdgeTypeChoice) => {
            if (!pendingConnection) return;

            const { connection } = pendingConnection;
            takeSnapshot();

            const isInheritance = choice === 'inheritance';
            const edgeType = isInheritance ? 'inheritance' : 'reference';

            // Normalize inheritance direction: UML convention requires
            // source = child, target = parent (△ appears at target).
            // If user dragged from parent to child (source is ABOVE target), swap.
            let edgeSource = connection.source!;
            let edgeTarget = connection.target!;

            if (isInheritance) {
                const sourceNode = getNodes().find(n => n.id === edgeSource);
                const targetNode = getNodes().find(n => n.id === edgeTarget);
                if (sourceNode && targetNode) {
                    const sourceCenter = sourceNode.position.y +
                        ((sourceNode.measured?.height ?? 80) / 2);
                    const targetCenter = targetNode.position.y +
                        ((targetNode.measured?.height ?? 80) / 2);
                    // Source above target means user dragged parent→child; swap.
                    if (sourceCenter < targetCenter) {
                        [edgeSource, edgeTarget] = [edgeTarget, edgeSource];
                    }
                }
            }

            const currentEdges = getEdges();

            // For inheritance, compute sides directly here using getNodes()
            // (always-current store) instead of getOptimalAnchors which uses
            // useNodes() (React state, potentially one render behind).
            // This eliminates stale-closure risk for the vertical constraint.
            let sourceSide: string;
            let targetSide: string;

            if (isInheritance) {
                // Inheritance always anchors child=top, parent=bottom
                sourceSide = 'top';
                targetSide = 'bottom';
            } else {
                const optimal = getOptimalAnchors(
                    edgeSource,
                    edgeTarget,
                    edgeType,
                    currentEdges,
                );
                sourceSide = optimal.sourceHandle;
                targetSide = optimal.targetHandle;
            }

            const sourceAnchor: AnchorConfig = { mode: 'pinned', side: sourceSide as AnchorConfig['side'] };
            const targetAnchor: AnchorConfig = { mode: 'pinned', side: targetSide as AnchorConfig['side'] };
            const sourceIndex = getNextFreeHandleIndex(edgeSource, sourceSide, 'source', currentEdges);
            const targetIndex = getNextFreeHandleIndex(edgeTarget, targetSide, 'target', currentEdges);

            // ── JjOM mode: create in JjOM FIRST, then use the real IDs ──
            // This avoids a race condition where the sync sees the DEdge
            // before markDropCreated is called, causing duplicates.
            let edgeId: string;

            let refLabel = choice === 'composition' ? 'newComposition'
                : choice === 'aggregation' ? 'newAggregation'
                : 'newAssociation';

            if (isJjomMode) {
                if (isInheritance) {
                    const dEdgeId = syncInheritanceEdge(edgeSource, edgeTarget, modelidRef.current);
                    if (!dEdgeId) {
                        console.warn('[EditorV2] Failed to create JjOM edge');
                        setPendingConnection(null);
                        return;
                    }
                    edgeId = dEdgeId;
                } else {
                    const result = syncReferenceEdge(edgeSource, edgeTarget, refLabel, choice as any, modelidRef.current);
                    if (!result) {
                        console.warn('[EditorV2] Failed to create JjOM edge');
                        setPendingConnection(null);
                        return;
                    }
                    edgeId = result.edgeId;
                    refLabel = result.refName; // use unique name from JjOM
                }
                // Mark as drop-created so the incremental sync (useJjomSync)
                // adds the DVoidEdge to its cache without creating a duplicate
                // RF edge. Without this, the sync detects the new DVoidEdge in
                // subElementIds and appends a second RF edge to the canvas.
                markDropCreated(edgeId, modelidRef.current);

            } else {
                edgeId = isInheritance ? `inh_${Date.now()}` : `ref_${Date.now()}`;
            }

            const newEdge: Edge = {
                id: edgeId,
                source: edgeSource,
                target: edgeTarget,
                sourceHandle: `${sourceSide}-${sourceIndex}`,
                targetHandle: `${targetSide}-${targetIndex}`,
                type: edgeType,
                ...(edgeType === 'reference' ? {
                    label: refLabel,
                    data: {
                        reference: {
                            id: edgeId,
                            name: refLabel,
                            kind: choice as ReferenceKind,
                            targetClassId: edgeTarget,
                            lowerBound: 0,
                            upperBound: -1,
                            containment: choice === 'composition',
                        },
                        sourceAnchor,
                        targetAnchor,
                        autoEdit: true,
                    } as ReferenceEdgeData,
                } : {
                    data: {
                        sourceAnchor,
                        targetAnchor,
                    } as InheritanceEdgeData,
                }),
            };

            setEdges((eds) => {
                return applyDistribution([...eds, newEdge]);
            });

            // Temporal guard: protect the new edge from hysteresis recalc
            // which fires before React Flow has re-measured the new handles.
            recentlyCreatedEdgesRef.current.set(edgeId, Date.now());
            setTimeout(() => {
                recentlyCreatedEdgesRef.current.delete(edgeId);
            }, 500);

            // Force React Flow to re-measure handle positions for connected nodes.
            // DynamicHandles will re-render with the new active handle, but RF's
            // internal handleBounds are stale until updateNodeInternals runs.
            // Double-rAF ensures CSS positions are painted before measuring.
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    const state = storeApi.getState();
                    const domNode = state.domNode;
                    if (!domNode) return;
                    const updates = new Map();
                    for (const nid of [edgeSource, edgeTarget]) {
                        const el = domNode.querySelector(`.react-flow__node[data-id="${nid}"]`);
                        if (el) updates.set(nid, { id: nid, nodeElement: el, force: true });
                    }
                    if (updates.size > 0) state.updateNodeInternals(updates);
                });
            });

            setPendingConnection(null);
        },
        [pendingConnection, setEdges, getEdges, getNodes, takeSnapshot, getOptimalAnchors, applyDistribution, isJjomMode, storeApi]
    );

    const handleEdgeTypeCancelled = useCallback(() => {
        setPendingConnection(null);
    }, []);

    // ── M1: create reference edge between two ObjectNodes ──
    const handleM1ReferenceSelected = useCallback(
        (metaRef: MetaclassReference, connectionOverride?: Connection) => {
            const conn = connectionOverride ?? pendingM1Connection?.connection;
            if (!conn || !conn.source || !conn.target) {
                setPendingM1Connection(null);
                return;
            }

            // ── Upper-bound guard ──
            // conn.source is a DVertex ID; guardLink needs the DObject ID
            const dVertex = LPointerTargetable.fromPointer(conn.source!) as any;
            const sourceObjectId: string = dVertex?.model?.id ?? dVertex?.__raw?.model ?? conn.source!;
            const guardResult = guardLink(sourceObjectId, metaRef.name);
            if (!guardResult.allowed) {
                console.warn('[EditorV2] Upper bound violated:', guardResult.message);
                setPendingM1Connection(null);
                return;
            }

            takeSnapshot();

            const edgeSource = conn.source;
            const edgeTarget = conn.target;
            const currentEdges = getEdges();

            // Compute optimal anchor sides (use 'reference' for routing — same as M2)
            const rfType = metaRef.containment ? 'composition' : 'instanceRef';
            const optimal = getOptimalAnchors(edgeSource, edgeTarget, 'reference', currentEdges);
            const sourceSide = optimal.sourceHandle;
            const targetSide = optimal.targetHandle;
            const sourceAnchor: AnchorConfig = { mode: 'pinned', side: sourceSide as AnchorConfig['side'] };
            const targetAnchor: AnchorConfig = { mode: 'pinned', side: targetSide as AnchorConfig['side'] };
            const sourceIndex = getNextFreeHandleIndex(edgeSource, sourceSide, 'source', currentEdges);
            const targetIndex = getNextFreeHandleIndex(edgeTarget, targetSide, 'target', currentEdges);

            // Create in JjOM
            const edgeId = metaRef.containment
                ? syncCreateCompositionLink(edgeSource, edgeTarget, metaRef.name, modelidRef.current)
                : syncCreateReferenceLink(edgeSource, edgeTarget, metaRef.name, modelidRef.current);

            if (!edgeId) {
                console.warn('[EditorV2] Failed to create M1 reference edge');
                setPendingM1Connection(null);
                return;
            }

            markDropCreated(edgeId, modelidRef.current);


            const newEdge: Edge = {
                id: edgeId,
                source: edgeSource,
                target: edgeTarget,
                sourceHandle: `${sourceSide}-${sourceIndex}`,
                targetHandle: `${targetSide}-${targetIndex}`,
                type: rfType,
                label: metaRef.name,
                data: {
                    referenceName: metaRef.name,
                    referenceId: metaRef.id,
                    sourceAnchor,
                    targetAnchor,
                } as CompositionEdgeData | InstanceReferenceEdgeData,
            };

            setEdges(eds => applyDistribution([...eds, newEdge]));

            // Temporal guard (same as M2 flow)
            recentlyCreatedEdgesRef.current.set(edgeId, Date.now());
            setTimeout(() => recentlyCreatedEdgesRef.current.delete(edgeId), 500);

            // Force handle measurement (double-rAF pattern)
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    const state = storeApi.getState();
                    const domNode = state.domNode;
                    if (!domNode) return;
                    const updates = new Map();
                    for (const nid of [edgeSource, edgeTarget]) {
                        const el = domNode.querySelector(`.react-flow__node[data-id="${nid}"]`);
                        if (el) updates.set(nid, { id: nid, nodeElement: el, force: true });
                    }
                    if (updates.size > 0) state.updateNodeInternals(updates);
                });
            });

            setPendingM1Connection(null);
        },
        [pendingM1Connection, setEdges, getEdges, takeSnapshot, getOptimalAnchors, applyDistribution, storeApi, guardLink]
    );
    handleM1ReferenceSelectedRef.current = handleM1ReferenceSelected;

    // Create an object-as-edge instance from the connect gesture (IR connect
    // rule; wiring cantiere 2026-07-20). Sequence per discovery
    // 2026-07-20_wiring_connect_containment_ir: create the edge-object, write
    // both endpoint slots through the canonical write path, THEN add the RF
    // node — at its first render the IR decoration already resolves the
    // endpoints, hides the vertex and synthesizes the edge (no fallback flash).
    const handleObjectEdgeSelected = useCallback(
        (match: IRConnectRuleMatch, connectionOverride?: Connection) => {
            const conn = connectionOverride ?? pendingM1Connection?.connection;
            setPendingM1Connection(null);
            if (!conn || !conn.source || !conn.target || !graphId) return;

            // Endpoint DObject ids from the vertex ids (same resolution as guardLink prep)
            const srcObjectId: string | undefined = (LPointerTargetable.fromPointer(conn.source) as any)?.model?.id;
            const tgtObjectId: string | undefined = (LPointerTargetable.fromPointer(conn.target) as any)?.model?.id;
            if (!srcObjectId || !tgtObjectId) return;

            takeSnapshot();

            // At `class` the drag is one undo entry with an exact inverse (R-OI-22): outside a group the reducer's legacy
            // merge of the deferred writes leaves the new object in the store after the undo (S2-L28).
            const grouped = !!generalizationSlot((store.getState() as any).idlookup ?? {}, viewpointIdRef.current, match.edgeClass.id, srcObjectId);
            if (grouped) beginUndoGroup();
            const closeGroup = (landed: () => boolean, attempt = 0) => {
                if (!grouped) return;
                if (landed() || attempt >= 80) endUndoGroup();
                else setTimeout(() => closeGroup(landed, attempt + 1), 100);
            };

            // Hidden vertex position: midpoint between the two endpoint nodes
            const currentNodes = getNodes();
            const sn = currentNodes.find(n => n.id === conn.source);
            const tn = currentNodes.find(n => n.id === conn.target);
            const midX = ((sn?.position.x ?? 0) + (tn?.position.x ?? 0)) / 2;
            const midY = ((sn?.position.y ?? 0) + (tn?.position.y ?? 0)) / 2;

            const vertexId = syncCreateObject(graphId, match.edgeClass.id, midX, midY);
            if (!vertexId) {
                console.warn('[EditorV2] Failed to create object-as-edge instance');
                closeGroup(() => true);
                return;
            }
            markDropCreated(vertexId, modelidRef.current);

            // The creation TRANSACTION commits in a microtask (CLAUDE.md §9.2):
            // the endpoint slot proxies are not writable synchronously here
            // (verified E2E 2026-07-20). Defer the slot writes until the slots
            // resolve (bounded retry), then add the RF node LAST so its first
            // render already synthesizes the edge (no fallback flash).
            // Write shape: `.values = [...meaningful, id]` like
            // syncCreateReferenceLink — on an EMPTY reference slot `.value =`
            // is a silent no-op (verified with an in-browser probe 2026-07-20).
            const writeSlot = (lObject: any, featName: string, objId: string) => {
                const slot = lObject['$' + featName];
                if (!slot) return;
                slot.values = planSlotAppend(slot, objId);
            };
            let landed = () => true;
            const writeSlotsAndMount = (attempt: number) => {
                const lObject = (LPointerTargetable.fromPointer(vertexId) as any)?.model;
                const ready = lObject
                    && (lObject as any)['$' + match.sourceRef.name]
                    && (lObject as any)['$' + match.targetRef.name];
                if (!ready) {
                    if (attempt < 40) setTimeout(() => writeSlotsAndMount(attempt + 1), 25);
                    else console.warn('[EditorV2] object-as-edge: endpoint slots unavailable, node left as fallback');
                    if (attempt < 40) return;
                } else {
                    writeSlot(lObject, match.sourceRef.name, srcObjectId);
                    writeSlot(lObject, match.targetRef.name, tgtObjectId);
                    // The edge object belongs where its source's container chain says (R-GV-8, spec addendum §6.1;
                    // S3): a SequenceFlow in its Process's flowElements, not at the root. SetField-only, no creator.
                    const idl = (store.getState() as any).idlookup ?? {};
                    // At `class` with a declared binding a Generalization is owned by its specific classifier
                    // (R-OI-22); every other notation and level keeps the container chain.
                    const classSlot = generalizationSlot(idl, viewpointIdRef.current, match.edgeClass.id, srcObjectId);
                    const owner = classSlot
                        ? slotRefOf(idl, classSlot.ownerId, classSlot.feature)
                        : ownerSlotForNewObject(idl, irContainmentRef.current.model, srcObjectId);
                    const edgeObjectId: string | undefined = lObject?.id;
                    if (owner && edgeObjectId && slotAccepts(idl, owner, match.edgeClass.id)) {
                        TRANSACTION('graphVertex edge object owner', () => {
                            applyMembershipOps([{ op: 'append', slot: owner, value: edgeObjectId }]);
                        });
                        // The owner's write is the last one queued: once it is in the store, the slots' are.
                        if (classSlot) landed = () => !!(LPointerTargetable.fromPointer(classSlot.ownerId) as any)?.['$' + classSlot.feature]?.__raw?.values?.includes(edgeObjectId);
                    }
                }
                const createdName = (LPointerTargetable.fromPointer(vertexId) as any)?.model?.name ?? match.edgeClass.name;
                const newNode: Node = {
                    id: vertexId,
                    type: 'objectNode',
                    position: { x: midX, y: midY },
                    data: {
                        label: createdName,
                        instanceOfClassName: match.edgeClass.name,
                        instanceOfClassId: match.edgeClass.id,
                        features: [],
                    } as ObjectNodeData,
                };
                setNodes(nds => nds.some(n => n.id === vertexId) ? nds : [...nds, newNode]);
                closeGroup(landed);
            };
            setTimeout(() => writeSlotsAndMount(0), 0);
        },
        [pendingM1Connection, graphId, getNodes, setNodes, takeSnapshot, applyMembershipOps]
    );
    handleObjectEdgeSelectedRef.current = handleObjectEdgeSelected;

    // IR containment drop (wiring cantiere 2026-07-20): pending drop waiting
    // for the user to pick one of several compatible composition references.
    const [pendingContainmentDrop, setPendingContainmentDrop] = useState<{
        position: { x: number; y: number };
        flowPosition: { x: number; y: number };
        containerNodeId: string;
        childClass: MetaclassInfo;
        compatibleRefs: CompatibleReference[];
    } | null>(null);

    // Hit-test: smallest visible IR drop-container node whose bbox contains the
    // flow position. Hulls are pointer-transparent and drawn only when children
    // exist (discovery 2026-07-20 B1): the reliable target is the container
    // node's bbox. Collapsed containers are not targets in v1 (decision D3).
    const findIRDropContainerAt = useCallback((flowPos: { x: number; y: number }): Node | null => {
        const plan = irPlanRef.current;
        if (!plan || plan.dropContainers.length === 0) return null;
        const lookup = (store.getState() as any).idlookup ?? {};
        let best: Node | null = null;
        let bestArea = Infinity;
        for (const n of getNodes()) {
            if (n.type !== 'objectNode' || n.hidden) continue;
            const data = n.data as ObjectNodeData;
            if (!plan.dropContainers.includes(data.instanceOfClassName)) continue;
            const w = (n.measured?.width ?? n.width ?? 160) as number;
            const h = (n.measured?.height ?? n.height ?? 60) as number;
            if (flowPos.x < n.position.x || flowPos.x > n.position.x + w) continue;
            if (flowPos.y < n.position.y || flowPos.y > n.position.y + h) continue;
            const objectId = lookup[n.id]?.model;
            if (typeof objectId === 'string' && isCollapsed(objectId)) continue;
            const area = w * h;
            if (area < bestArea) { best = n; bestArea = area; }
        }
        return best;
    }, [getNodes]);

    // Handle edge reconnection (drag endpoint to a new target/source)
    const handleReconnect = useCallback(
        (oldEdge: Edge, newConnection: Connection) => {
            // Synthetic IR edge (object-as-edge): the gesture edits the edge-object.
            // - endpoint moved to another node → rewrite the src/tgt reference slot
            //   through the L proxy (canonical write path, same family as the
            //   Properties panel); the slots-snapshot subscription re-routes.
            // - same nodes, different handle → session anchor override.
            if ((oldEdge.data as any)?.irObjectAsEdge) {
                const objectId = (oldEdge.data as any).irObjectId as string;
                try {
                    const sourceMoved = newConnection.source !== oldEdge.source;
                    const targetMoved = newConnection.target !== oldEdge.target;
                    if (sourceMoved || targetMoved) {
                        const movedEnd: 'source' | 'target' = sourceMoved ? 'source' : 'target';
                        const newVertexId = movedEnd === 'source' ? newConnection.source : newConnection.target;
                        if (!newVertexId) return;
                        const featName = movedEnd === 'source'
                            ? (oldEdge.data as any).irSourceFeature
                            : (oldEdge.data as any).irTargetFeature;
                        // No feature on that end = a `container` endpoint (R-B13): there
                        // is no slot to rewrite, and re-parenting is not what this gesture
                        // does (R-B16, connect rule off on that end). The model write is
                        // skipped — the anchor override below is NOT: aborting the whole
                        // callback here dropped the side pin along with the write, which
                        // is the only half of the gesture that end can still carry.
                        if (featName) {
                            const droppedVertex: any = LPointerTargetable.fromPointer(newVertexId);
                            const newObjId: string | undefined = droppedVertex?.model?.id;
                            if (!newObjId) return;
                            const rawObj = (store.getState() as any).idlookup[newObjId];
                            if (!rawObj || rawObj.className !== 'DObject') return;   // only M1 objects
                            const lObj: any = LPointerTargetable.fromPointer(objectId);
                            const slot = lObj?.['$' + featName];
                            if (!slot) return;
                            slot.value = newObjId;
                        }
                    }
                    setIREdgeAnchorOverride(objectId, {
                        sourceHandle: newConnection.sourceHandle ?? undefined,
                        targetHandle: newConnection.targetHandle ?? undefined,
                    });
                    persistIREdgeLayout(objectId);
                } catch (err) {
                    console.warn('[ir object-as-edge] reconnect aborted', err);
                }
                return;
            }

            // Re-target di una reference M2: cambia DReference.type alla nuova classe.
            // Stessa mutazione del property panel (lRef.type = classId); il sync re-instrada.
            // Non muta gli edge ReactFlow.

            if (oldEdge.type !== 'reference') return;            // solo reference M2
            if (!newConnection.target) return;                   // serve un target
            if (newConnection.source !== oldEdge.source) return; // solo il capo target si muove
            if (newConnection.target === oldEdge.target) return; // no-op se invariato

            try {
                // DReference dall'edge: canale primario jjomRefId, fallback registry
                const refId = (oldEdge.data as any)?.jjomRefId ?? getEdgeRefId(oldEdge.id);
                if (!refId) return;
                const lRef: any = LPointerTargetable.fromPointer(refId);
                if (!lRef) return;

                // Nuova classe dal vertice droppato (newConnection.target è un VERTEX id)
                const targetVertex: any = LPointerTargetable.fromPointer(newConnection.target);
                const newClassId: string | undefined = targetVertex?.model?.id;
                if (!newClassId) return;

                // Spec C — solo EClass: rifiuta enum/package/object
                const rawClass = (store.getState() as any).idlookup[newClassId];
                if (!rawClass || rawClass.className !== 'DClass') return;

                // Mutazione: identica a canvasToJjom.ts:212 e al property panel
                lRef.type = newClassId;
            } catch (err) {
                console.warn('[reference re-target] reconnect aborted', err);
            }
        },
        [persistIREdgeLayout]
    );

    const handleReconnectStart = useCallback(() => {
        takeSnapshot();
    }, [takeSnapshot]);

    // Create a palette element at a client point: the body of the palette drop, shared by the
    // drop (at the cursor) and by a click or Enter/Space on a palette entry (at the canvas centre).
    const createFromPalette = useCallback(
        (rawType: string, metaclassId: string | undefined, client: { x: number; y: number }) => {
            // Members must be dropped on nodes, not canvas
            if (['attribute', 'operation', 'literal'].includes(rawType)) return;

            const position = screenToFlowPosition({
                x: client.x,
                y: client.y,
            });

            // Center node under cursor instead of placing top-left at cursor
            const defaultNodeWidth = rawType === 'packageNode' ? 200 : 140;
            const defaultNodeHeight = rawType === 'packageNode' ? 120 : 40;
            position.x -= defaultNodeWidth / 2;
            position.y -= defaultNodeHeight / 2;

            // ── JjOM mode: create real model+vertex in JjOM ──────────────
            // We also create the RF node directly for instant feedback (no flicker).
            // markCanvasUpdated prevents useJjomSync from duplicating the node.
            if (isJjomMode && graphId) {
                let vertexId: string | false = false;
                let nodeType: string = 'classNode';
                let defaultLabel = 'NewClass';
                let nodeData: any = {};

                // M1: objectNode from palette
                if (rawType === 'objectNode') {
                    if (!metaclassId) return;
                    const mi = modeInfoRef.current;
                    const metaclass = mi.allClasses.find(c => c.id === metaclassId);
                    if (!metaclass) return;
                    const className = metaclass.name;

                    // IR containment drop (wiring cantiere 2026-07-20): a drop
                    // landing on a compatible container node creates the child
                    // INSIDE the container (composition), for rootable and
                    // non-rootable classes alike. Falls through to the canvas
                    // semantics when no compatible container is under the cursor.
                    const cursorFlow = { x: position.x + defaultNodeWidth / 2, y: position.y + defaultNodeHeight / 2 };
                    const containerNode = findIRDropContainerAt(cursorFlow);
                    // A container whose view names a creation owner (R-GV-8, spec addendum §6.1; S3): the new object is
                    // created as the canvas creates any root (bare, its own TRANSACTION), then, once it resolves, appended
                    // to the owner's slot and to the container's channel slot in one SetField-only TRANSACTION.
                    if (containerNode) {
                        const model = irContainmentRef.current.model;
                        const containerObjectId = model.objByVertex.get(containerNode.id);
                        const info = containerObjectId ? model.containers.get(containerObjectId) : undefined;
                        const create = info?.membership?.mode === 'reference' ? info.membership.create : undefined;
                        if (containerObjectId && info?.channelSteps && create) {
                            const idl = (store.getState() as any).idlookup ?? {};
                            const terminal = terminalSlotOf(idl, containerObjectId, info.channelSteps);
                            const owner = createOwnerSlotOf(idl, model.containerOf, containerObjectId, create);
                            if (terminal && owner && slotAccepts(idl, terminal, metaclassId) && slotAccepts(idl, owner, metaclassId)) {
                                takeSnapshot();
                                const created = syncCreateObject(graphId, metaclassId, position.x, position.y);
                                if (!created) return;
                                markDropCreated(created, modelidRef.current);
                                const name = (LPointerTargetable.fromPointer(created as any) as any)?.model?.name ?? className;
                                setNodes((nds) => [...nds, {
                                    id: created, type: 'objectNode', position,
                                    data: { label: name, instanceOfClassName: className, instanceOfClassId: metaclassId, features: [], autoEdit: true } as ObjectNodeData,
                                }]);
                                // The creation commits in a microtask (as in handleObjectEdgeSelected): bounded retry.
                                const appendWhenReady = (attempt: number) => {
                                    const objectId: string | undefined = (LPointerTargetable.fromPointer(created as any) as any)?.model?.id;
                                    if (!objectId || !(store.getState() as any).idlookup?.[objectId]) {
                                        if (attempt < 40) setTimeout(() => appendWhenReady(attempt + 1), 25);
                                        return;
                                    }
                                    TRANSACTION('graphVertex create in container', () => {
                                        applyMembershipOps([
                                            { op: 'append', slot: owner, value: objectId },
                                            { op: 'append', slot: terminal, value: objectId },
                                        ]);
                                    });
                                    scheduleLayoutSave();
                                };
                                setTimeout(() => appendWhenReady(0), 0);
                                return;
                            }
                        }
                    }
                    if (containerNode) {
                        const containerData = containerNode.data as ObjectNodeData;
                        const containerMeta = mi.allClasses.find(c => c.id === containerData.instanceOfClassId);
                        const compatRefs = containerMeta
                            ? getCompatibleContainmentRefs(containerMeta, metaclassId, mi.allClasses)
                            : [];
                        if (compatRefs.length === 1) {
                            performContainmentDrop(containerNode, metaclass, compatRefs[0].ref.name, position);
                            return;
                        }
                        if (compatRefs.length > 1) {
                            setPendingContainmentDrop({
                                position: { x: client.x, y: client.y },
                                flowPosition: position,
                                containerNodeId: containerNode.id,
                                childClass: metaclass,
                                compatibleRefs: compatRefs.map(c => ({ ref: c.ref, isContainment: true })),
                            });
                            return;
                        }
                        // incompatible container under the cursor → canvas semantics below
                    }

                    // Only rootable classes can be placed on the canvas
                    const isRootable = mi.rootableClasses.some(c => c.id === metaclassId);
                    if (!isRootable) return; // non-rootable → use context menu instead

                    // Pass undefined so DObject.new owns the name (defaultname
                    // "<ClassName>_<N>") → data.name === initialName. Read it back for
                    // the node label (see discovery §11/§12).
                    vertexId = syncCreateObject(graphId, metaclassId, position.x, position.y);
                    const createdName = (LPointerTargetable.fromPointer(vertexId as any) as any)?.model?.name ?? className;
                    nodeType = 'objectNode';
                    defaultLabel = createdName;
                    nodeData = {
                        label: createdName,
                        instanceOfClassName: className,
                        instanceOfClassId: metaclassId,
                        features: [],
                        autoEdit: true,
                    } as ObjectNodeData;
                } else {
                    // M2: standard metamodel elements
                    switch (rawType) {
                        case 'classNode':
                            defaultLabel = nextUniqueName(graphId, 'NewClass');
                            vertexId = syncCreateClass(graphId, position.x, position.y, false, defaultLabel);
                            nodeType = 'classNode';
                            nodeData = { label: defaultLabel, isAbstract: false, isSingleton: false, attributes: [], autoEdit: true };
                            break;
                        case 'classNode:abstract':
                            defaultLabel = nextUniqueName(graphId, 'NewAbstractClass');
                            vertexId = syncCreateClass(graphId, position.x, position.y, true, defaultLabel);
                            nodeType = 'classNode';
                            nodeData = { label: defaultLabel, isAbstract: true, isSingleton: false, attributes: [], autoEdit: true };
                            break;
                        case 'enumNode':
                            defaultLabel = nextUniqueName(graphId, 'NewEnum');
                            vertexId = syncCreateEnum(graphId, position.x, position.y, defaultLabel);
                            nodeType = 'enumNode';
                            nodeData = { label: defaultLabel, literals: [], autoEdit: true };
                            break;
                        case 'packageNode':
                            defaultLabel = nextUniqueName(graphId, 'NewPackage');
                            vertexId = syncCreatePackage(graphId, position.x, position.y, defaultLabel);
                            nodeType = 'packageNode';
                            nodeData = { label: defaultLabel, autoEdit: true };
                            break;
                        default:
                            return;
                    }
                }

                // Create RF node instantly at drop position
                if (vertexId) {
                    markDropCreated(vertexId, modelidRef.current);
                    const newNode: Node = {
                        id: vertexId,
                        type: nodeType,
                        position,
                        ...(nodeType === 'packageNode' ? { style: { zIndex: -1 } } : {}),
                        data: nodeData,
                    };
                    setNodes((nds) => [...nds, newNode]);
                }
                return;
            }

            // ── Standalone mode: create RF-only nodes ────────────────────
            takeSnapshot();

            let newNode: Node;

            switch (rawType) {
                case 'classNode':
                    newNode = {
                        id: `class_${Date.now()}`,
                        type: 'classNode',
                        position,
                        data: {
                            label: 'NewClass',
                            isAbstract: false,
                            attributes: [],
                            autoEdit: true,
                        } as ClassNodeData,
                    };
                    break;

                case 'classNode:abstract':
                    newNode = {
                        id: `class_${Date.now()}`,
                        type: 'classNode',
                        position,
                        data: {
                            label: 'NewAbstractClass',
                            isAbstract: true,
                            attributes: [],
                            autoEdit: true,
                        } as ClassNodeData,
                    };
                    break;

                case 'enumNode':
                    newNode = {
                        id: `enum_${Date.now()}`,
                        type: 'enumNode',
                        position,
                        data: {
                            label: 'NewEnum',
                            literals: [],
                            autoEdit: true,
                        } as EnumNodeData,
                    };
                    break;

                case 'packageNode':
                    newNode = {
                        id: `pkg_${Date.now()}`,
                        type: 'packageNode',
                        position,
                        style: { zIndex: -1 },
                        data: {
                            label: 'NewPackage',
                            autoEdit: true,
                        } as PackageNodeData,
                    };
                    break;

                default:
                    return;
            }

            setNodes((nds) => [...nds, newNode]);
        },
        [screenToFlowPosition, setNodes, takeSnapshot, isJjomMode, graphId, getNodes, applyMembershipOps, scheduleLayoutSave]
    );

    const runOntoPayloadRef = useRef<(payload: string, click: { x: number; y: number }) => void>(() => {});

    // Handle drop from palette
    const onDrop = useCallback(
        (event: React.DragEvent) => {
            event.preventDefault();

            // A drag from «Instances of» (R-OI-18): its own key, the pane menu's path (runInstantiate, defined below).
            const ontoPayload = event.dataTransfer.getData(ONTO_DRAG_MIME);
            if (ontoPayload) {
                if (paneAcceptsDropRef.current) runOntoPayloadRef.current(ontoPayload, { x: event.clientX, y: event.clientY });
                return;
            }

            const rawType = event.dataTransfer.getData('application/reactflow');
            if (!rawType || !paneAcceptsDropRef.current) return;

            createFromPalette(rawType, event.dataTransfer.getData('metaclassId') || undefined, { x: event.clientX, y: event.clientY });
        },
        [createFromPalette]
    );

    // Click or Enter/Space on a palette entry: the drop at the centre of the canvas the overlay leaves
    // visible, on the drop's grid.
    const onPaletteActivate = useCallback(
        (type: string, metaclassId?: string) => {
            const canvas = editorContainerRef.current;
            if (!canvas) return;
            createFromPalette(type, metaclassId, clientCentre(canvas.getBoundingClientRect(), paneRightInset()));
        },
        [createFromPalette]
    );

    // Allow drop — with M1 cursor feedback for non-rootable classes
    const onDragOver = useCallback((event: React.DragEvent) => {
        // In a split only the active pane takes a palette drop (L6c): no preventDefault, no drop, no-drop cursor.
        if (!paneAcceptsDropRef.current && (event.dataTransfer.types.includes('application/reactflow') || event.dataTransfer.types.includes(ONTO_DRAG_MIME))) {
            event.dataTransfer.dropEffect = 'none';
            return;
        }
        event.preventDefault();

        // M1: show not-allowed cursor for non-rootable classes (they need context menu)
        const mi = modeInfoRef.current;
        const draggedId = getDraggedMetaclassId();
        if (mi.mode === 'model' && draggedId) {
            const isRootable = mi.rootableClasses.some(c => c.id === draggedId);
            if (isRootable) {
                event.dataTransfer.dropEffect = 'move';
                return;
            }
            // Non-rootable: droppable only over a compatible IR container
            // (containment drop feedback, decision D5, discovery 2026-07-20).
            const flowPos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
            const containerNode = findIRDropContainerAt(flowPos);
            const containerMeta = containerNode
                ? mi.allClasses.find(c => c.id === (containerNode.data as ObjectNodeData).instanceOfClassId)
                : undefined;
            const compatible = !!containerMeta && isDropCompatible(containerMeta, draggedId, mi.allClasses);
            event.dataTransfer.dropEffect = compatible ? 'move' : 'none';
            return;
        }

        event.dataTransfer.dropEffect = 'move';
    }, [screenToFlowPosition, findIRDropContainerAt]);

    // Drop handler for the classic editor wrapper (used in 'classic' and 'split' modes).
    // Reads the metaclassId from dataTransfer (set by PalettePanel under
    // 'application/jjodel-classic'), resolves the LModel, and creates a DObject.
    // The classic view engine handles positioning automatically; drop coordinates
    // are intentionally ignored here.
    const onClassicDrop = useCallback((event: React.DragEvent) => {
        event.preventDefault();
        const metaclassId = event.dataTransfer.getData('application/jjodel-classic');
        if (!metaclassId || !modelid || !paneAcceptsDropRef.current) return;

        try {
            const lModel: any = LPointerTargetable.fromPointer(modelid);
            const lClass: any = LPointerTargetable.fromPointer(metaclassId);
            if (!lModel || !lClass) {
                console.warn('[EditorV2] Classic drop: cannot resolve LModel/LClass', { modelid, metaclassId });
                return;
            }
            lModel.addObject({}, lClass);
        } catch (err) {
            console.warn('[EditorV2] Classic drop failed:', err);
        }
    }, [modelid]);

    // Allow drop only when the dataTransfer carries the classic payload.
    // dataTransfer.types is readable during dragOver (unlike getData), so we
    // can filter out unrelated drags (e.g. files from the desktop) early.
    const onClassicDragOver = useCallback((event: React.DragEvent) => {
        if (!event.dataTransfer.types.includes('application/jjodel-classic') || !paneAcceptsDropRef.current) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    // Delete an object rendered as an edge (`irobj_<objectId>`, P-2026-10-04-0130): the edge IS the M1
    // object, deleted with its hidden vertex and that vertex's edges (syncDeleteObjectAsEdge). No React
    // Flow filter here: the sync drops them when their ids leave subElements, and a local filter of the
    // hidden vertex was measured to send the canvas into an update-depth loop (report §10).
    const deleteObjectAsEdge = useCallback(
        (edgeId: string) => {
            const target = resolveObjectAsEdge(edgeId, (store.getState() as any).idlookup);
            if (!target) return;
            takeSnapshot();
            setSyntheticEdgeSelected(edgeId, false);
            if (isJjomMode) syncDeleteObjectAsEdge(target.objectId);
        },
        [takeSnapshot, isJjomMode]
    );

    // Delete selected nodes and edges
    const deleteSelected = useCallback(() => {
        const selectedNodes = getNodes().filter((n) => n.selected);
        // A selected object-as-edge is an M1 object, not an edge: it leaves with its object.
        const objectAsEdges = getEdges().filter((e) => e.selected && e.id.startsWith('irobj_'));
        const selectedEdges = getEdges().filter((e) => e.selected && !e.id.startsWith('irobj_'));

        for (const e of objectAsEdges) deleteObjectAsEdge(e.id);
        if (selectedNodes.length === 0 && selectedEdges.length === 0) return;

        // In JjOM mode, route classNode deletions through co-evolution
        if (isJjomMode) {
            const classNodes = selectedNodes.filter(n => n.type === 'classNode');
            const otherNodes = selectedNodes.filter(n => n.type !== 'classNode');

            // Handle class removals with co-evolution (each takes its own snapshot)
            for (const cn of classNodes) {
                handleClassRemoval(cn.id);
            }

            // Handle non-class nodes and edges normally
            if (otherNodes.length > 0 || selectedEdges.length > 0) {
                takeSnapshot();
                const otherIds = new Set(otherNodes.map(n => n.id));

                if (otherNodes.length > 0) {
                    setNodes(nds => nds.filter(n => !otherIds.has(n.id)));
                }
                setEdges(eds => applyDistribution(
                    eds.filter(e =>
                        !selectedEdges.some(se => se.id === e.id) &&
                        !otherIds.has(e.source) &&
                        !otherIds.has(e.target)
                    )
                ));

                for (const edge of selectedEdges) {
                    syncDeleteEdge(edge.id, edge.type === 'inheritance');
                }
                for (const node of otherNodes) {
                    syncDeleteVertex(node.id);
                }
            }
        } else {
            // Non-JjOM mode: simple delete
            takeSnapshot();
            const nodeIds = new Set(selectedNodes.map(n => n.id));
            setNodes(nds => nds.filter(n => !nodeIds.has(n.id)));
            setEdges(eds => applyDistribution(
                eds.filter(e =>
                    !selectedEdges.some(se => se.id === e.id) &&
                    !nodeIds.has(e.source) &&
                    !nodeIds.has(e.target)
                )
            ));
        }
    }, [getNodes, getEdges, setNodes, setEdges, takeSnapshot, applyDistribution, isJjomMode, handleClassRemoval, deleteObjectAsEdge]);

    // Delete specific node by ID
    const deleteNode = useCallback(
        (nodeId: string) => {
            // Route classNode deletions through co-evolution in JjOM mode
            if (isJjomMode) {
                const node = getNodes().find(n => n.id === nodeId);
                if (node?.type === 'classNode') {
                    handleClassRemoval(nodeId);
                    return;
                }
            }
            takeSnapshot();
            setNodes((nds) => nds.filter((n) => n.id !== nodeId));
            setEdges((eds) => applyDistribution(
                eds.filter((e) => e.source !== nodeId && e.target !== nodeId)
            ));
            // Phase 3: sync to JjOM
            if (isJjomMode) syncDeleteVertex(nodeId);
        },
        [setNodes, setEdges, getNodes, takeSnapshot, applyDistribution, isJjomMode, handleClassRemoval]
    );

    // Delete specific edge by ID
    const deleteEdge = useCallback(
        (edgeId: string) => {
            takeSnapshot();
            const edge = getEdges().find(e => e.id === edgeId);
            setEdges((eds) => applyDistribution(
                eds.filter((e) => e.id !== edgeId)
            ));
            // Phase 3: sync to JjOM
            if (isJjomMode && edge) syncDeleteEdge(edgeId, edge.type === 'inheritance');
        },
        [setEdges, getEdges, takeSnapshot, applyDistribution, isJjomMode]
    );

    // #225 "Hide inheritance": the arrow is deleted and the inheritance becomes a ghost-parent chip,
    // permanently (the marker `DVertex.hiddenExtends` is pruned only when the `extends` itself goes).
    // One pure-action TRANSACTION (SetFieldAction + DeleteElementAction, no creator: §3.3-safe), so a
    // single undo step restores marker and arrow together. `extends` is NOT touched (unlike
    // syncDeleteEdge, which removes it).
    const hideInheritance = useCallback(
        (edgeId: string) => {
            if (!isJjomMode) return;
            const edge = getEdges().find(e => e.id === edgeId);
            if (!edge || edge.type !== 'inheritance') return;
            const idlookup: any = (store.getState() as any).idlookup;
            const edgeRaw = idlookup?.[edgeId];
            const srcVertexRaw = idlookup?.[edge.source];
            const parentClassId = idlookup?.[edge.target]?.model;
            if (!edgeRaw || !srcVertexRaw || typeof parentClassId !== 'string') return;
            const hidden: string[] = srcVertexRaw.hiddenExtends ?? [];
            TRANSACTION('Hide inheritance', () => {
                if (!hidden.includes(parentClassId)) {
                    SetFieldAction.new(edge.source as any, 'hiddenExtends' as any, [...hidden, parentClassId] as any, '', false);
                }
                DeleteElementAction.new(edgeRaw);
            });
            clearCanvasEdgePair(edge.source, edge.target);
            setEdges((eds) => applyDistribution(eds.filter((e) => e.id !== edgeId)));
        },
        [setEdges, getEdges, applyDistribution, isJjomMode]
    );

    // Duplicate a node
    const duplicateNode = useCallback(
        (nodeId: string) => {
            const node = getNodes().find((n) => n.id === nodeId);
            if (!node) return;

            takeSnapshot();
            const newNode: Node = {
                ...node,
                id: `${node.type}_${Date.now()}`,
                position: {
                    x: node.position.x + 50,
                    y: node.position.y + 50,
                },
                selected: false,
            };

            setNodes((nds) => [...nds, newNode]);
        },
        [getNodes, setNodes, takeSnapshot]
    );

    // Reset a manually-resized node back to its content-driven size. A NodeResizer
    // drag writes explicit width/height on the node (top-level, via applyNodeChanges);
    // object/class/enum have no transformer style size, so dropping those keys lets
    // the card hug its content again (the `.mm-node { height:100% }` rule goes inert
    // once the wrapper has no explicit height). After React Flow re-measures the now
    // unsized node, refresh its handle bounds so connected edges follow the new size.
    const resetNodeSize = useCallback(
        (nodeId: string) => {
            takeSnapshot();
            setNodes((nds) => nds.map((n) => {
                if (n.id !== nodeId) return n;
                const { width, height, measured, ...rest } = n as any;
                return rest as Node;
            }));
            // Clear the persisted manual-resize flag and save, so the reset
            // survives a reload (the transformers gate width/height on it).
            if (isJjomMode) {
                syncSizeResetToJjom(nodeId, undefined, modelidRef.current);
                scheduleLayoutSave();
            }
            requestAnimationFrame(() => requestAnimationFrame(() => updateNodeInternals(nodeId)));
        },
        [setNodes, takeSnapshot, updateNodeInternals, isJjomMode, scheduleLayoutSave]
    );

    // Duplicate all selected nodes
    const duplicateSelected = useCallback(() => {
        const selected = getNodes().filter((n) => n.selected);
        if (selected.length === 0) return;
        for (const node of selected) {
            duplicateNode(node.id);
        }
    }, [getNodes, duplicateNode]);

    // Undo handler
    const handleUndo = useCallback(() => {
        // JjOM mode: a single undo system, the D-layer's (R-UNDO-1) — the very stack the
        // keyboard already drives through Navbar, so button and Cmd+Z can never diverge.
        // doUndoRedo tolerates an empty stack (reducer.ts:1129, `if (!delta) continue`),
        // but `statehistory[forUser]` itself is undefined until the first delta lands,
        // and indexing it would throw: guard on the stack, as undoredocomponent does.
        if (isJjomMode) {
            if (!(statehistory as any)[DUser.current]?.undoable?.length) return;
            UndoAction.new(1, DUser.current, false).commit();
            return;
        }
        const state = undo();
        if (state) {
            setNodes(state.nodes);
            setEdges(state.edges);
            forceUpdate({});

            // Reconcile JjOM with restored RF state — re-create deleted
            // attributes, remove extra ones, sync renames.
            if (isJjomMode) {
                setTimeout(() => {
                    const idMap = reconcileJjomAfterUndoRedo(state.nodes);
                    if (idMap.size > 0) {
                        // Patch RF nodes with new JjOM attribute IDs
                        setNodes(nds => nds.map(n => {
                            if (n.type !== 'classNode') return n;
                            const data = n.data as ClassNodeData;
                            const attrs = data.attributes;
                            if (!attrs?.some(a => idMap.has(a.id))) return n;
                            return {
                                ...n,
                                data: {
                                    ...data,
                                    attributes: attrs.map(a =>
                                        idMap.has(a.id) ? { ...a, id: idMap.get(a.id)! } : a
                                    ),
                                },
                            };
                        }));
                    }
                }, 50);
            }
        }
    }, [undo, setNodes, setEdges, isJjomMode]);

    // Redo handler
    const handleRedo = useCallback(() => {
        // Mirror of handleUndo (R-UNDO-1).
        if (isJjomMode) {
            if (!(statehistory as any)[DUser.current]?.redoable?.length) return;
            RedoAction.new(1, DUser.current, false).commit();
            return;
        }
        const state = redo();
        if (state) {
            setNodes(state.nodes);
            setEdges(state.edges);
            forceUpdate({});

            // Same reconciliation for redo
            if (isJjomMode) {
                setTimeout(() => {
                    const idMap = reconcileJjomAfterUndoRedo(state.nodes);
                    if (idMap.size > 0) {
                        setNodes(nds => nds.map(n => {
                            if (n.type !== 'classNode') return n;
                            const data = n.data as ClassNodeData;
                            const attrs = data.attributes;
                            if (!attrs?.some(a => idMap.has(a.id))) return n;
                            return {
                                ...n,
                                data: {
                                    ...data,
                                    attributes: attrs.map(a =>
                                        idMap.has(a.id) ? { ...a, id: idMap.get(a.id)! } : a
                                    ),
                                },
                            };
                        }));
                    }
                }, 50);
            }
        }
    }, [redo, setNodes, setEdges, isJjomMode]);

    // Copy selected nodes and edges
    const copySelected = useCallback(() => {
        const selectedNodes = getNodes().filter((n) => n.selected);
        const selectedEdges = getEdges().filter((e) => e.selected);

        const nodeIds = new Set(selectedNodes.map((n) => n.id));
        const connectedEdges = getEdges().filter(
            (e) => nodeIds.has(e.source) && nodeIds.has(e.target)
        );

        clipboard.current = {
            nodes: JSON.parse(JSON.stringify(selectedNodes)),
            edges: JSON.parse(JSON.stringify([...selectedEdges, ...connectedEdges])),
        };
    }, [getNodes, getEdges]);

    // Cut selected nodes and edges
    const cutSelected = useCallback(() => {
        copySelected();
        deleteSelected();
    }, [copySelected, deleteSelected]);

    // Paste from clipboard
    const pasteClipboard = useCallback(() => {
        if (clipboard.current.nodes.length === 0) return;

        takeSnapshot();
        const now = Date.now();
        const idMap = new Map<string, string>();

        const newNodes = clipboard.current.nodes.map((node, i) => {
            const newId = `${node.type}_${now}_${i}`;
            idMap.set(node.id, newId);
            return {
                ...node,
                id: newId,
                position: {
                    x: node.position.x + 50,
                    y: node.position.y + 50,
                },
                selected: true,
            };
        });

        const newEdges = clipboard.current.edges
            .filter((e) => idMap.has(e.source) && idMap.has(e.target))
            .map((edge, i) => ({
                ...edge,
                id: `ref_${now}_${i}`,
                source: idMap.get(edge.source)!,
                target: idMap.get(edge.target)!,
                selected: false,
            }));

        setNodes((nds) => [
            ...nds.map((n) => ({ ...n, selected: false })),
            ...newNodes,
        ]);
        setEdges((eds) => [
            ...eds.map((e) => ({ ...e, selected: false })),
            ...newEdges,
        ]);
    }, [setNodes, setEdges, takeSnapshot]);

    // Select all nodes
    const selectAll = useCallback(() => {
        setNodes((nds) => nds.map((n) => ({ ...n, selected: true })));
        setEdges((eds) => eds.map((e) => ({ ...e, selected: true })));
    }, [setNodes, setEdges]);

    // Keyboard handler
    const onKeyDown = useCallback(
        (event: React.KeyboardEvent) => {
            if ((event.target as HTMLElement).tagName === 'INPUT') return;
            if ((event.target as HTMLElement).tagName === 'SELECT') return;

            const isMod = event.ctrlKey || event.metaKey;

            if (event.key === 'Delete' || event.key === 'Backspace') {
                deleteSelected();
                return;
            }

            if (isMod && event.key === 'z' && !event.shiftKey) {
                event.preventDefault();
                handleUndo();
                return;
            }

            if (isMod && ((event.key === 'z' && event.shiftKey) || event.key === 'y')) {
                event.preventDefault();
                handleRedo();
                return;
            }

            if (isMod && event.key === 'c') {
                event.preventDefault();
                copySelected();
                return;
            }

            if (isMod && event.key === 'x') {
                event.preventDefault();
                cutSelected();
                return;
            }

            if (isMod && event.key === 'v') {
                event.preventDefault();
                pasteClipboard();
                return;
            }

            if (isMod && event.key === 'a') {
                event.preventDefault();
                selectAll();
                return;
            }
        },
        [deleteSelected, handleUndo, handleRedo, copySelected, cutSelected, pasteClipboard, selectAll]
    );

    // Wrap alignment actions with snapshot for undo support
    const withSnapshot = useCallback((action: () => void) => {
        takeSnapshot();
        action();
    }, [takeSnapshot]);

    // Context menu handlers
    const onNodeContextMenu = useCallback(
        (event: React.MouseEvent, node: Node) => {
            event.preventDefault();
            const selectedCount = getNodes().filter(n => n.selected).length;
            setContextMenu({
                x: event.clientX,
                y: event.clientY,
                nodeId: node.id,
                isMultiSelect: selectedCount > 1,
                selectedCount,
            });
        },
        [getNodes]
    );

    const onEdgeContextMenu = useCallback(
        (event: React.MouseEvent, edge: Edge) => {
            event.preventDefault();
            setContextMenu({
                x: event.clientX,
                y: event.clientY,
                edgeId: edge.id,
            });
        },
        []
    );

    // Pane menu of the ontological instantiation (R-OI-10, hooks/instantiate.ts). It opens
    // only when the metamodel's bag declares an `object` record and the tab's viewpoint is not at
    // `class` (R-OI-20); otherwise the pane right click is left alone, as before.
    const onPaneContextMenu = useCallback(
        (event: MouseEvent | React.MouseEvent) => {
            if (!isModelMode || !modelid) return;
            const get = (id: string) => (store.getState() as any)?.idlookup?.[id];
            const record = objectRecord(get, modelid);
            if (!record) return;
            if (ontoLevelOf(get, viewpointIdRef.current) === 'class') {
                const lookup = (store.getState() as any)?.idlookup ?? {};
                const groups = classRail(lookup, modelid)?.groups ?? [];
                if (groups.length === 0) return;
                event.preventDefault();
                const propertyEnabled = selectionTakesProperty(lookup, modelid, (store.getState() as any)?._lastSelected?.modelElement);
                setContextMenu({ x: event.clientX, y: event.clientY, classPane: { groups, propertyEnabled } });
                return;
            }
            event.preventDefault();
            setContextMenu({
                x: event.clientX,
                y: event.clientY,
                pane: { record, options: creationOptions(get, record, modelid, viewpointIdRef.current) },
            });
        },
        [isModelMode, modelid]
    );

    // One instantiation with its slots, one undo entry; its vertex is the one useJjomSync Step 2bis
    // gives a new root, placed by the layout write of instantiate (hooks/instantiate.ts header):
    // at the right click under the layout in force, at the centre of the view under any other
    // layout that draws it and when there is no click (ticket (a), P-2026-10-21-1016). The
    // viewports and the pane are read at the click, not when the write lands. The layout in force is the tab's
    // (P-2026-11-07-1620): its viewpoint goes to instantiate, its key decides where the click lands.
    const placementAt = useCallback((click?: { x: number; y: number }) => {
        const activeKey = tabLayoutKey();
        const clickAt = click ? screenToFlowPosition(click) : null;
        const current = getViewport();
        const el = editorContainerRef.current;
        const pane = { width: el?.clientWidth ?? 0, height: el?.clientHeight ?? 0 };
        return (layoutKey: string) => {
            if (layoutKey === activeKey && clickAt) return clickAt;
            if (pane.width <= 0 || pane.height <= 0) return null;
            return viewCentre((layoutKey === activeKey ? null : readStoredViewport(modelid, layoutKey)) ?? current, pane);
        };
    }, [screenToFlowPosition, getViewport, modelid]);

    const runInstantiate = useCallback((classifierId: string, record: OntoBinding, click?: { x: number; y: number }) => {
        void instantiate(classifierId, record, placementAt(click), viewpointIdRef.current).then(result => {
            if (!result.ok) console.warn('[EditorV2] instantiate:', result.problems);
        });
    }, [placementAt]);

    // A link between two instances (R-OI-24): the record re-read from the store, the queue of instantiate, one undo entry.
    const runLink = useCallback((option: LinkOption) => {
        if (!modelid) return;
        const record = linkRecord((id: string) => (store.getState() as any)?.idlookup?.[id], modelid);
        if (!record) return;
        void instantiateLink(option.id, record, option.ends, viewpointIdRef.current).then(result => {
            if (!result.ok) console.warn('[EditorV2] link:', result.problems);
        });
    }, [modelid]);
    runLinkRef.current = runLink;

    // A class-level element (R-OI-21): one undo entry, the queue of instantiate, the plan read at the gesture.
    const runClassPlan = useCallback((plan: ClassElementPlan | PropertyPlan | { error: string }, click?: { x: number; y: number }) => {
        if ('error' in plan) { console.warn('[EditorV2] class element:', plan.error); return; }
        void createClassElement(plan, click ? placementAt(click) : undefined, viewpointIdRef.current).then(result => {
            if (!result.ok) console.warn('[EditorV2] class element:', result.problems);
        });
    }, [placementAt]);

    const runClassifier = useCallback((metaclassId: string, click: { x: number; y: number }) => {
        if (!modelid) return;
        runClassPlan(classElementPlan((store.getState() as any)?.idlookup ?? {}, modelid, metaclassId), click);
    }, [modelid, runClassPlan]);

    // An attribute of the selected class: the row draws inside its node, so no position is written.
    const runProperty = useCallback((metaclassId: string) => {
        if (!modelid) return;
        const state = store.getState() as any;
        runClassPlan(propertyPlan(state?.idlookup ?? {}, modelid, metaclassId, state?._lastSelected?.modelElement));
    }, [modelid, runClassPlan]);

    // A drop or a click on «Instances of» (R-OI-18): the record re-read from the store by name, then the pane menu's
    // path, so the queue, the deadline, the one undo entry and the tab's layout come with it. The click lands where a
    // linguistic palette click does, the centre of the canvas the overlay leaves visible.
    const runOntoPayload = useCallback((payload: string, click: { x: number; y: number }) => {
        if (!isModelMode || !modelid) return;
        const get = (id: string) => (store.getState() as any)?.idlookup?.[id];
        // The level read at the drop (R-OI-20, R-OI-21): a drag can be held across a tab switch, so a payload of the other
        // level writes nothing.
        if (ontoLevelOf(get, viewpointIdRef.current) === 'class') {
            const metaclass = classDropRequest((store.getState() as any)?.idlookup ?? {}, modelid, payload);
            if (metaclass) runClassifier(metaclass, click);
            return;
        }
        const request = ontoDropRequest(get, modelid, payload, viewpointIdRef.current);
        if (request) runInstantiate(request.classifierId, request.record, click);
    }, [isModelMode, modelid, runInstantiate, runClassifier]);
    runOntoPayloadRef.current = runOntoPayload;

    const onOntoActivate = useCallback((record: OntoBinding, classifierId: string) => {
        const canvas = editorContainerRef.current;
        if (!canvas) return;
        runOntoPayload(ontoDragPayload(record, classifierId), clientCentre(canvas.getBoundingClientRect(), paneRightInset()));
    }, [runOntoPayload]);

    const onClassActivate = useCallback((kind: ClassRailKind, metaclassId: string) => {
        if (kind === 'property') { runProperty(metaclassId); return; }
        const canvas = editorContainerRef.current;
        if (!canvas) return;
        runOntoPayload(classDragPayload(metaclassId), clientCentre(canvas.getBoundingClientRect(), paneRightInset()));
    }, [runProperty, runOntoPayload]);

    const onDeclareBinding = useCallback(() => {
        const metamodel = modelid ? (store.getState() as any)?.idlookup?.[modelid]?.instanceof : undefined;
        if (typeof metamodel === 'string' && metamodel !== '') setBindingMetamodel(metamodel);
    }, [modelid]);

    const onPaneClick = useCallback(() => {
        selectedEdgeIdRef.current = null;  // Clear edge selection
        clearSyntheticEdgeSelection();     // IR object-as-edge selection lives outside the base state
        setNodes(nds => nds.map(n => (n.selected ? { ...n, selected: false } : n)));
        setEdges(eds => eds.map(e => (e.selected ? { ...e, selected: false } : e)));
        setContextMenu(null);
        jjomSelection.onPaneClick();
    }, [setNodes, setEdges, jjomSelection]);

    // Keep React Flow edge selection explicit so custom manipulation handles
    // (SegmentHandles/EndpointHandles) are always available after click.
    const onEdgeClick = useCallback((event: React.MouseEvent, edge: Edge) => {
        event.stopPropagation();
        // Synthetic IR edge (object-as-edge): selection lives in the IR
        // interaction store (the id does not exist in the base edge state);
        // the decoration pass re-applies the flag so RF shows the selected
        // styling and the reconnect anchors.
        if (edge.id.startsWith('irobj_')) {
            selectedEdgeIdRef.current = edge.id;
            setNodes(nds => nds.map(n => (n.selected ? { ...n, selected: false } : n)));
            setEdges(eds => eds.map(e => (e.selected ? { ...e, selected: false } : e)));
            clearSyntheticEdgeSelection();
            setSyntheticEdgeSelected(edge.id, true);
            jjomSelection.onObjectAsEdgeClick(edge.id);
            return;
        }
        clearSyntheticEdgeSelection();
        selectedEdgeIdRef.current = edge.id;  // Preserve selection through Redux patches
        setNodes(nds => nds.map(n => (n.selected ? { ...n, selected: false } : n)));
        setEdges(eds => eds.map(e => ({ ...e, selected: e.id === edge.id })));
        jjomSelection.onEdgeClick(event, edge);
    }, [setNodes, setEdges, jjomSelection]);

    // Select an edge from a non-RF gesture (UnifiedEdge label / hit-path click).
    // Mirrors onEdgeClick so the selection is identical to a native edge click,
    // including the highlight/assign guard living inside jjomSelection.onEdgeClick.
    const selectEdge = useCallback((edgeId: string) => {
        selectedEdgeIdRef.current = edgeId;
        setNodes(nds => nds.map(n => (n.selected ? { ...n, selected: false } : n)));
        // Synthetic IR edge: selection tracked in the IR interaction store
        // (id absent from the base edge state); see onEdgeClick.
        if (edgeId.startsWith('irobj_')) {
            setEdges(eds => eds.map(e => (e.selected ? { ...e, selected: false } : e)));
            clearSyntheticEdgeSelection();
            setSyntheticEdgeSelected(edgeId, true);
            jjomSelection.onObjectAsEdgeClick(edgeId);
            return;
        }
        clearSyntheticEdgeSelection();
        setEdges(eds => eds.map(e => ({ ...e, selected: e.id === edgeId })));
        jjomSelection.onEdgeClick(
            { stopPropagation() {} } as unknown as React.MouseEvent,
            { id: edgeId } as unknown as Edge,
        );
    }, [setNodes, setEdges, jjomSelection]);

    const closeContextMenu = useCallback(() => {
        setContextMenu(null);
    }, []);

    // Listen for child-element context menu events from ClassNode.
    // The event is global (window) and hidden dock tabs keep their EditorV2
    // mounted, so every mounted editor would otherwise open a stacked copy of
    // the same menu (issue #216): only the editor whose canvas owns the node
    // may open it.
    useEffect(() => {
        const handler = (e: Event) => {
            const { childId, childKind, nodeId, x, y } = (e as CustomEvent).detail;
            if (!nodeId || !getFlowNodes().some(n => n.id === nodeId)) return;
            setContextMenu({
                x,
                y,
                nodeId,
                childId,
                childKind,
            });
        };
        window.addEventListener(JjodelEvents.CHILD_CONTEXT_MENU, handler);
        return () => window.removeEventListener(JjodelEvents.CHILD_CONTEXT_MENU, handler);
    }, [getFlowNodes]);

    // Shared helper: create a composition child on a parent node
    // Containment drop entry point (wiring cantiere 2026-07-20): upper-bound
    // guard (parity with the context menu path), snapshot, then the same
    // creation path as the context menu with the drop position.
    const performContainmentDrop = (parentNode: Node, childClass: MetaclassInfo, refName: string, atPosition: { x: number; y: number }) => {
        const dVertex = LPointerTargetable.fromPointer(parentNode.id) as any;
        const parentObjectId: string = dVertex?.model?.id ?? dVertex?.__raw?.model ?? parentNode.id;
        const guardResult = guardLink(parentObjectId, refName);
        if (!guardResult.allowed) {
            console.warn('[EditorV2] Containment drop refused (upper bound):', guardResult.message);
            return;
        }
        takeSnapshot();
        createCompositionChild(parentNode, childClass, refName, atPosition);
    };

    const createCompositionChild = (parentNode: Node, childClass: MetaclassInfo, refName: string, atPosition?: { x: number; y: number }) => {
        if (!graphId) return;
        // Count existing composition children to stack vertically
        const currentEdges = getEdges();
        const existingChildCount = currentEdges.filter(
            e => e.source === parentNode.id && e.type === 'composition'
        ).length;

        const parentW = parentNode.measured?.width ?? 140;
        const childX = atPosition?.x ?? parentNode.position.x + parentW + 80;
        const childY = atPosition?.y ?? parentNode.position.y + existingChildCount * 80;

        // Pass undefined so DObject.new owns the name → data.name === initialName.
        // Read it back for the node label (see discovery §11/§12).
        const vertexId = syncCreateObject(graphId, childClass.id, childX, childY);
        if (vertexId) {
            markDropCreated(vertexId, modelidRef.current);
            const createdName = (LPointerTargetable.fromPointer(vertexId) as any)?.model?.name ?? childClass.name;
            const childNode: Node = {
                id: vertexId,
                type: 'objectNode',
                position: { x: childX, y: childY },
                data: {
                    label: createdName,
                    instanceOfClassName: childClass.name,
                    instanceOfClassId: childClass.id,
                    features: [],
                    autoEdit: true,
                } as ObjectNodeData,
            };
            setNodes(nds => [...nds, childNode]);
            const edgeId = syncCreateCompositionLink(parentNode.id, vertexId, refName, modelidRef.current);
            // Immediately create RF edge with proper anchoring (closest sides)
            if (edgeId) {
                markDropCreated(edgeId, modelidRef.current);
                // Child is to the right → parent-right, child-left
                const srcSide = 'right';
                const tgtSide = 'left';
                const srcIdx = getNextFreeHandleIndex(parentNode.id, srcSide, 'source', currentEdges);
                const tgtIdx = getNextFreeHandleIndex(vertexId, tgtSide, 'target', currentEdges);
                setEdges(eds => [...eds, {
                    id: edgeId,
                    source: parentNode.id,
                    target: vertexId,
                    sourceHandle: `${srcSide}-${srcIdx}`,
                    targetHandle: `${tgtSide}-${tgtIdx}`,
                    type: 'composition',
                    data: {
                        kind: 'composition' as ReferenceKind,
                        referenceName: refName,
                        sourceAnchor: { mode: 'auto', side: srcSide } as AnchorConfig,
                        targetAnchor: { mode: 'auto', side: tgtSide } as AnchorConfig,
                    },
                }]);
            }
        }
    };

    const getContextMenuItems = (): ContextMenuItem[] => {
        // Multi-select context menu with alignment options
        if (contextMenu?.isMultiSelect && contextMenu.selectedCount && contextMenu.selectedCount > 1) {
            const items: ContextMenuItem[] = [
                { label: 'Align left', icon: 'bi-align-start', onClick: () => withSnapshot(alignLeft) },
                { label: 'Align center', icon: 'bi-align-center', onClick: () => withSnapshot(alignCenterVertical) },
                { label: 'Align right', icon: 'bi-align-end', onClick: () => withSnapshot(alignRight) },
                { divider: true },
                { label: 'Align top', icon: 'bi-align-top', onClick: () => withSnapshot(alignTop) },
                { label: 'Align middle', icon: 'bi-align-middle', onClick: () => withSnapshot(alignCenterHorizontal) },
                { label: 'Align bottom', icon: 'bi-align-bottom', onClick: () => withSnapshot(alignBottom) },
            ];

            // Distribution only with 3+ nodes
            if (contextMenu.selectedCount >= 3) {
                items.push(
                    { divider: true },
                    { label: 'Distribute horizontally', icon: 'bi-distribute-horizontal', onClick: () => withSnapshot(distributeHorizontally) },
                    { label: 'Distribute vertically', icon: 'bi-distribute-vertical', onClick: () => withSnapshot(distributeVertically) },
                );
            }

            items.push(
                { divider: true },
                { label: `Delete ${contextMenu.selectedCount} nodes`, icon: 'bi-trash', danger: true, onClick: deleteSelected },
            );

            return items;
        }

        // Child element context menu (attribute/operation)
        // Cross-metamodel ghost-target chip: a single "Delete reference" item that
        // reuses the canonical refId-keyed cascade (syncDeleteReferenceById). The chip
        // has no RF edge, so childId is the DReference id directly.
        if (contextMenu?.nodeId && contextMenu.childId && contextMenu.childKind === 'ref') {
            const refId = contextMenu.childId;
            const nodeId = contextMenu.nodeId;
            // #225: a chip made by "Hide relation" (same-metamodel target) can be turned back into an arrow.
            const hiddenRel: any = LPointerTargetable.fromPointer(refId);
            return [
                ...(hiddenRel?.hideRelation ? [{
                    label: 'Show relation',
                    icon: 'bi-eye',
                    onClick: () => { hiddenRel.hideRelation = false; },
                }] : []),
                {
                    label: 'Delete reference',
                    icon: 'bi-trash',
                    danger: true,
                    onClick: () => {
                        takeSnapshot();
                        // Optimistically drop the ghost-target chip + its reference row so the
                        // chip/connector vanish instantly; the model delete re-derives the node
                        // without them on the next sync (mirrors the attribute-delete path).
                        setNodes(nds => nds.map(n => {
                            if (n.id !== nodeId) return n;
                            const data = n.data as ClassNodeData;
                            return {
                                ...n,
                                data: {
                                    ...data,
                                    ghostTargets: (data.ghostTargets || []).filter(g => g.refId !== refId),
                                    references: (data.references || []).filter(r => r.id !== refId),
                                },
                            };
                        }));
                        syncDeleteReferenceById(refId);
                    },
                },
            ];
        }

        if (contextMenu?.nodeId && contextMenu.childId) {
            const childLabel = contextMenu.childKind === 'attr' ? 'Attribute' : 'Operation';
            // Resolved once, as in the edge branch. The row entry exists for attributes only:
            // the rows themselves are rendered only when the body is shown and the notation is
            // not `er` (ClassNode.tsx:442-446, :739-747), so in ER and compact notations there
            // is no host for it — declared limit, not worked around (report `dbfeb67ac`).
            const rowViewVp = hasCreatableViewpoint() ? resolveParentViewpoint() : null;
            const rowViewName = contextMenu.childKind === 'attr'
                ? ((store.getState() as any)?.idlookup?.[contextMenu.childId]?.name ?? 'unnamed')
                : '';
            return [
                {
                    label: `Delete ${childLabel}`,
                    icon: 'bi-trash',
                    danger: true,
                    onClick: () => {
                        takeSnapshot();
                        if (contextMenu.childKind === 'attr') {
                            syncRemoveAttribute(contextMenu.childId!, contextMenu.nodeId!);
                        } else {
                            syncRemoveOperation(contextMenu.childId!, contextMenu.nodeId!);
                        }
                        setNodes(nds => nds.map(n => {
                            if (n.id !== contextMenu.nodeId) return n;
                            const data = n.data as ClassNodeData;
                            return {
                                ...n,
                                data: {
                                    ...data,
                                    attributes: contextMenu.childKind === 'attr'
                                        ? data.attributes.filter(a => a.id !== contextMenu.childId)
                                        : data.attributes,
                                    operations: contextMenu.childKind === 'op'
                                        ? (data.operations || []).filter(o => o.id !== contextMenu.childId)
                                        : data.operations,
                                },
                            };
                        }));
                    },
                },
                ...(contextMenu.childKind === 'attr' ? [{
                    label: rowViewVp ? 'Create row view' : 'Create row view (no viewpoint available)',
                    icon: 'bi-eye',
                    disabled: !rowViewVp,
                    onClick: () => {
                        createViewInWorkbench(contextMenu.childId!, rowViewName, 'DAttribute', rowViewVp!.dViewpoint.id);
                    },
                }] : []),
                { divider: true },
                {
                    label: 'Help',
                    icon: 'bi-question-circle',
                    onClick: () => {
                        const helpKey = contextMenu.childKind === 'attr' ? 'element-attribute' : 'element-operation';
                        window.dispatchEvent(new CustomEvent(JjodelEvents.HELP_OPEN, { detail: { helpKey } }));
                    },
                },
            ];
        }

        // Single node context menu
        if (contextMenu?.nodeId) {
            const node = getNodes().find(n => n.id === contextMenu.nodeId);
            const items: ContextMenuItem[] = [];

            // "Reset size" only for content-hug node types that were actually
            // resized by hand (width/height set only by a NodeResizer drag).
            const canResetSize = !!node
                && (node.type === 'objectNode' || node.type === 'classNode' || node.type === 'enumNode')
                && ((node as any).width != null || (node as any).height != null);

            // «New instance» on a node whose object is a classifier the metamodel's `object`
            // record lets be instantiated (R-OI-10), except under a viewpoint at `class` (R-OI-20).
            if (isModelMode && modelid && node) {
                const get = (id: string) => (store.getState() as any)?.idlookup?.[id];
                const record = objectRecord(get, modelid);
                const objectId: unknown = get(node.id)?.model;
                if (record && typeof objectId === 'string' && ontoLevelOf(get, viewpointIdRef.current) !== 'class'
                    && creationOptions(get, record, modelid, viewpointIdRef.current).some(o => o.id === objectId)) {
                    items.push(
                        { label: 'New instance', icon: 'bi-plus-square', onClick: () => runInstantiate(objectId, record) },
                        { divider: true },
                    );
                }
                // «Sync slots» on an instance the `object` record judges (S3a, R-OI-9): only the missing slots;
                // disabled when none is missing. The same function the missing-slot problem's action runs.
                const instanceRecord = typeof objectId === 'string' ? instanceObjectRecord(get, modelid, objectId) : null;
                if (instanceRecord && typeof objectId === 'string') {
                    const plan = syncSlotsPlan(get, instanceRecord, objectId);
                    const missing = 'error' in plan ? 0 : plan.slots.length;
                    items.push(
                        {
                            label: 'Sync slots', icon: 'bi-arrow-repeat', disabled: missing === 0,
                            tooltip: missing === 0 ? 'Every feature of the classifier has a slot' : undefined,
                            onClick: () => void syncSlots(objectId, instanceRecord).then(result => {
                                if (!result.ok) console.warn('[EditorV2] syncSlots:', result.problems);
                            }),
                        },
                        { divider: true },
                    );
                }
            }

            // M1: composition children for object nodes (uses compositionCompat utility)
            if (isModelMode && node?.type === 'objectNode') {
                const objData = node.data as ObjectNodeData;
                const metaclass = modeInfo.allClasses.find(c => c.id === objData.instanceOfClassId);
                if (metaclass) {
                    // Resolve DObject ID for upper-bound guard checks
                    const dVertex = LPointerTargetable.fromPointer(node.id) as any;
                    const sourceObjectId: string = dVertex?.model?.id ?? dVertex?.__raw?.model ?? node.id;

                    const childOptions = getCompositionChildOptions(metaclass, modeInfo.allClasses);
                    for (const { ref, concreteOptions } of childOptions) {
                        const guardResult = guardLink(sourceObjectId, ref.name);
                        const isFull = !guardResult.allowed;

                        if (concreteOptions.length === 1) {
                            // Single concrete option → direct menu item
                            const cls = concreteOptions[0];
                            items.push({
                                label: `Add ${cls.name} (${ref.name})`,
                                icon: isFull ? 'bi-slash-circle' : 'bi-plus-circle',
                                disabled: isFull,
                                onClick: () => createCompositionChild(node, cls, ref.name),
                            });
                        } else {
                            // Multiple options → header + sub-items
                            // Section header for the reference the options below belong to.
                            // The two em-dashes that used to fake the rule are now hairlines
                            // drawn by `.context-menu__header`; the icon logic is unchanged.
                            items.push({ header: true, label: ref.name, icon: isFull ? 'bi-slash-circle' : 'bi-arrow-down-right' });
                            for (const cls of concreteOptions) {
                                items.push({
                                    label: `  Add ${cls.name}`,
                                    icon: isFull ? 'bi-slash-circle' : 'bi-plus-circle',
                                    disabled: isFull,
                                    onClick: () => createCompositionChild(node, cls, ref.name),
                                });
                            }
                        }
                    }
                    if (items.length > 0) {
                        items.push({ divider: true });
                    }
                }
            }

            // Add a reference to a class node. Creates the model feature only
            // (no edge): a self-loop, if rendered, is drawn by the sync layer.
            // Mirrors the composition-children block above for gating/structure.
            if (node?.type === 'classNode') {
                items.push({
                    label: 'Add reference',
                    icon: 'bi-link-45deg',
                    onClick: () => {
                        const lClass: any = (LPointerTargetable.fromPointer(node.id) as any)?.model;
                        if (!lClass || typeof lClass.addReference !== 'function') return;
                        // Unique name among the class's existing references
                        // (mirror canvasToJjom.ts uniqueName via raw store lookup).
                        const baseName = 'newReference';
                        let uniqueName = baseName;
                        try {
                            const state = store.getState();
                            const rawVertex = state.idlookup?.[node.id] as any;
                            const classId = rawVertex?.model;
                            const dClass = classId ? state.idlookup?.[classId] as any : null;
                            if (dClass) {
                                const refNames = new Set<string>();
                                for (const rid of (dClass.references ?? [])) {
                                    const r = state.idlookup?.[rid] as any;
                                    if (r?.name) refNames.add(r.name);
                                }
                                if (refNames.has(uniqueName)) {
                                    let i = 1;
                                    while (refNames.has(`${baseName}${i}`)) i++;
                                    uniqueName = `${baseName}${i}`;
                                }
                            }
                        } catch { /* fall back to base name */ }
                        const lRef: any = lClass.addReference(uniqueName);
                        const refId = lRef?.id ?? lRef;
                        if (refId) {
                            SetRootFieldAction.new('_lastSelected' as any, { node: '', view: '', modelElement: refId });
                        }
                    },
                });
                items.push({ divider: true });
            }

            const classicTooltip = 'Available in classic editor';
            items.push(
                {
                    label: 'Edit',
                    icon: 'bi-pencil-square',
                    disabled: true,
                    tooltip: classicTooltip,
                },
                {
                    label: 'Duplicate',
                    icon: 'bi-copy',
                    onClick: () => duplicateNode(contextMenu.nodeId!),
                },
                {
                    label: 'Delete',
                    icon: 'bi-trash',
                    danger: true,
                    onClick: () => deleteNode(contextMenu.nodeId!),
                },
                { divider: true },
                {
                    label: 'Up',
                    icon: 'bi-arrow-up',
                    disabled: true,
                    tooltip: classicTooltip,
                },
                {
                    label: 'Down',
                    icon: 'bi-arrow-down',
                    disabled: true,
                    tooltip: classicTooltip,
                },
                { divider: true },
                ...(canResetSize ? [{
                    label: 'Reset size',
                    icon: 'bi-aspect-ratio',
                    onClick: () => resetNodeSize(contextMenu.nodeId!),
                }] : []),
                {
                    label: 'Disable auto-sizing',
                    icon: 'bi-arrows-angle-expand',
                    disabled: true,
                    tooltip: classicTooltip,
                },
                { divider: true },
                {
                    label: 'Help',
                    icon: 'bi-question-circle',
                    onClick: () => {
                        const helpKey =
                            node?.type === 'classNode'   ? 'element-class'
                          : node?.type === 'enumNode'    ? 'element-enum'
                          : node?.type === 'packageNode' ? 'element-package'
                          : node?.type === 'objectNode'  ? 'element-object'
                          : 'properties-panel';
                        window.dispatchEvent(new CustomEvent(JjodelEvents.HELP_OPEN, { detail: { helpKey } }));
                    },
                },
                {
                    label: 'Explain this',
                    icon: 'bi-stars',
                    onClick: () => {
                        const data = node?.data as any;
                        const elementName = data?.label ?? 'Unknown';
                        const elementType =
                            node?.type === 'classNode'   ? 'Class'
                          : node?.type === 'enumNode'    ? 'Enum'
                          : node?.type === 'packageNode' ? 'Package'
                          : node?.type === 'objectNode'  ? 'Object'
                          : 'Element';
                        const metamodelName = modelid ? (getModelInfo(modelid)?.name ?? 'Unknown') : 'Unknown';
                        const properties: Record<string, any> = {};
                        if (data?.isAbstract) properties.isAbstract = true;
                        if (data?.isSingleton) properties.isSingleton = true;
                        if (data?.attributes?.length) {
                            properties.attributes = data.attributes.map((a: any) => ({
                                name: a.name, type: a.type,
                                ...(a.lowerBound !== undefined && { lowerBound: a.lowerBound }),
                                ...(a.upperBound !== undefined && { upperBound: a.upperBound }),
                            }));
                        }
                        if (data?.references?.length) {
                            properties.references = data.references.map((r: any) => ({
                                name: r.name, kind: r.kind, targetType: r.type?.name,
                                containment: r.containment,
                            }));
                        }
                        if (data?.operations?.length) {
                            properties.operations = data.operations.map((o: any) => ({
                                name: o.name, returnType: o.returnType,
                            }));
                        }
                        if (data?.literals?.length) {
                            properties.literals = data.literals.map((l: any) => l.name);
                        }
                        if (data?.instanceOfClassName) {
                            properties.instanceOf = data.instanceOfClassName;
                        }
                        if (data?.features?.length) {
                            properties.features = data.features.map((f: any) => ({
                                name: f.featureName, value: f.value,
                            }));
                        }
                        window.dispatchEvent(new CustomEvent(JjodelEvents.EXPLAIN_OPEN, {
                            detail: { elementName, elementType, metamodelName, properties },
                        }));
                    },
                },
            );

            // "Create View" — only for classifiers (classNode, enumNode), not objectNode/packageNode.
            // View authoring is an Advanced-mode feature (hidden in Basic).
            if ((node?.type === 'classNode' || node?.type === 'enumNode') && isAdvancedMode()) {
                // ONE resolution for the label AND the destination (2026-09-16). This entry used
                // to read `resolveParentViewpoint()` for the label and then let
                // `createViewInWorkbench` resolve again on its own: two answers to the same
                // question, so a viewpoint change between the render and the click could file the
                // view somewhere other than the place the label promised.
                //
                // `hasCreatableViewpoint()` is the same gate the tree entry uses, so the two menus
                // agree on what «creatable» means, and the entry can no longer offer priority 3 of
                // the chain — the system `Default`, which the toolbar, the megamodel and the
                // dashboard all refuse to show (R-IRN-9). The chain itself is untouched.
                const resolved = hasCreatableViewpoint() ? resolveParentViewpoint() : null;
                const vpName = resolved?.vpName;
                const data = node.data as any;
                items.push(
                    { divider: true },
                    {
                        label: resolved ? `Create View${vpName ? ` in "${vpName}"` : ''}` : 'Create View (no viewpoint available)',
                        icon: 'bi-eye',
                        disabled: !resolved,
                        onClick: () => {
                            // console.log('[EditorV2] Create View clicked, node:', node.id, node.type);
                            // node.id is a vertex ID; resolve to the DClass model element ID
                            const vertexProxy: any = LPointerTargetable.fromPointer(node.id);
                            const modelElement = vertexProxy?.model;
                            const classId = modelElement?.id ?? node.id;
                            const className = modelElement?.__raw?.className ?? 'DClass';
                            // console.log('[EditorV2] resolved classId:', classId, 'className:', className);
                            // Fourth argument: the viewpoint resolved for the label, so the
                            // destination cannot drift from what the entry promised.
                            createViewInWorkbench(classId, data?.label ?? 'unnamed', className, resolved?.dViewpoint?.id);
                        },
                    },
                );
            }

            // ── Views editor, canvas entry (Fase 2) ──
            // Object nodes only: the IR resolver answers for M1 instances, and the whole
            // block is gated on `index`, which getIRIndex returns null for whenever no IR
            // viewpoint is active. That single null IS the "no viewpoint / classic
            // viewpoint" gate, and it costs no second read of `state.viewpoint` — the
            // active id is carried by the index itself (R-LAY-19, 2026-08-25).
            // Degradation is by absence: anything that does not resolve adds no item.
            if (node?.type === 'objectNode') {
                const st: any = store.getState();
                const lookup = st?.idlookup;
                const index = lookup ? tabIRIndex(st) : null;
                const objectId = lookup?.[node.id]?.model;
                const classId = (node.data as any)?.instanceOfClassId;
                if (index && typeof objectId === 'string' && classId) {
                    const viewId = resolveIRView(objectId, classId, index, makeReadCtx(lookup), lookup)?.viewId;
                    if (viewId) {
                        const viewName = lookup?.[viewId]?.name || 'view';
                        items.push(
                            { divider: true },
                            {
                                label: `Edit view · ${viewName}`,
                                icon: 'bi-eye',
                                onClick: () => DockManager.openView(viewId),
                            },
                        );
                    } else if (isAdvancedMode()) {
                        // No declared view for this metaclass. Authoring one is the same
                        // Advanced-mode feature the classifier-side "Create View" above is
                        // gated on, so the same gate applies here rather than a second policy.
                        const metaclassName = (node.data as any)?.instanceOfClassName || 'class';
                        items.push(
                            { divider: true },
                            {
                                label: `Create view for ${metaclassName}`,
                                icon: 'bi-eye',
                                onClick: () => {
                                    // The draft is born in the ACTIVE viewpoint, the one the
                                    // user is looking at — not in the "last edited workbench"
                                    // viewpoint the no-argument resolution would pick.
                                    // The D-layer discriminator comes off the metaclass itself,
                                    // as the "Create View" branch above already reads it, rather
                                    // than being assumed from the node type.
                                    const metaclassKind = lookup?.[classId]?.className ?? 'DClass';
                                    const newViewId = createViewInWorkbench(classId, metaclassName, metaclassKind, index.viewpointId);
                                    if (newViewId) DockManager.openView(newViewId);
                                },
                            },
                        );
                    }
                }
            }

            return items;
        }

        // Edge context menu
        if (contextMenu?.edgeId) {
            const edge = getEdges().find((e) => e.id === contextMenu.edgeId);
            const isInheritance = edge?.type === 'inheritance';
            const edgeData = edge?.data as ReferenceEdgeData | InheritanceEdgeData | undefined;
            const hasWaypoints = edgeData?.waypoints && edgeData.waypoints.length > 0;
            // An object-as-edge (`irobj_<objectId>`) is an M1 object, not a reference or an inheritance,
            // and it already has its view: its menu resets the route it keeps in the IR session store
            // (handleEdgeChange's synthetic branch) and deletes the object (P-2026-10-04-0130).
            const objectAsEdge = resolveObjectAsEdge(contextMenu.edgeId, (store.getState() as any).idlookup);
            if (objectAsEdge) {
                return [
                    ...(hasWaypoints ? [{
                        label: 'Reset routing',
                        icon: 'bi-arrow-counterclockwise',
                        onClick: () => handleEdgeChange(contextMenu.edgeId!, { data: { waypoints: [] } }),
                    }] : []),
                    {
                        label: `Delete ${objectAsEdge.metaclassName}`,
                        icon: 'bi-trash',
                        danger: true,
                        onClick: () => deleteObjectAsEdge(contextMenu.edgeId!),
                    },
                ];
            }
            // Resolved ONCE for the «Create edge view» entry below: gate and destination from
            // the same answer, so the view cannot land anywhere but where the entry promised.
            const edgeViewVp = hasCreatableViewpoint() ? resolveParentViewpoint() : null;

            return [
                {
                    label: isInheritance ? 'Convert to Reference' : 'Convert to Inheritance',
                    icon: isInheritance ? 'bi-arrow-right' : 'bi-triangle',
                    onClick: () => {
                        if (isInheritance) {
                            convertToReference(contextMenu.edgeId!);
                        } else {
                            convertToInheritance(contextMenu.edgeId!);
                        }
                    },
                },
                ...(hasWaypoints ? [{
                    label: 'Reset routing',
                    icon: 'bi-arrow-counterclockwise',
                    onClick: () => {
                        takeSnapshot();
                        setEdges((eds) =>
                            eds.map((ed) =>
                                ed.id === contextMenu.edgeId
                                    ? { ...ed, data: { ...ed.data, waypoints: [] } }
                                    : ed
                            )
                        );
                    },
                }] : []),
                // «Create edge view» (2026-09-16). The host is this menu and not the child
                // menu's `ref` branch: that one is fed by the cross-metamodel ghost chip
                // alone, so an ordinary reference — which lives on the canvas as its edge —
                // would never have shown it (report `dbfeb67ac`). One resolution for the gate
                // and the destination, as the other four entries do since `86f822d50`.
                ...(!isInheritance && (edgeData as ReferenceEdgeData | undefined)?.reference?.id ? [{
                    label: edgeViewVp ? 'Create edge view' : 'Create edge view (no viewpoint available)',
                    icon: 'bi-eye',
                    disabled: !edgeViewVp,
                    onClick: () => {
                        const ref = (edgeData as ReferenceEdgeData).reference;
                        createViewInWorkbench(ref.id, ref.name ?? 'unnamed', 'DReference', edgeViewVp!.dViewpoint.id);
                    },
                }] : []),
                ...(isInheritance && isJjomMode ? [{
                    label: 'Hide inheritance',
                    icon: 'bi-eye-slash',
                    tooltip: 'Show it as a cross-inheritance chip. Permanent: to get the arrow back, delete and re-create the inheritance.',
                    onClick: () => hideInheritance(contextMenu.edgeId!),
                }] : []),
                {
                    label: isInheritance ? 'Delete inheritance' : 'Delete reference',
                    icon: 'bi-trash',
                    danger: true,
                    onClick: () => deleteEdge(contextMenu.edgeId!),
                },
            ];
        }

        // Pane menu at the `class` level: «New ▸ <metaclass>», the items of the rail (R-OI-23).
        if (contextMenu?.classPane) {
            const { groups, propertyEnabled } = contextMenu.classPane;
            const click = { x: contextMenu.x, y: contextMenu.y };
            return [{
                label: 'New',
                icon: 'bi-plus-square',
                children: groups.flatMap(group => group.items.map((item): ContextMenuItem => {
                    if (group.kind === 'classifier') return { label: item.name, icon: 'bi-box', onClick: () => runClassifier(item.metaclass, click) };
                    if (group.kind === 'property' && propertyEnabled) return { label: item.name, icon: 'bi-list-ul', onClick: () => runProperty(item.metaclass) };
                    return { label: item.name, disabled: true, tooltip: CLASS_RAIL_HINTS[group.kind] };
                })),
            }];
        }

        // Pane menu: the cascade «New instance of ▸ <Class>» (R-OI-10).
        if (contextMenu?.pane) {
            const { record, options } = contextMenu.pane;
            const click = { x: contextMenu.x, y: contextMenu.y };
            return [{
                label: 'New instance of',
                icon: 'bi-plus-square',
                disabled: options.length === 0,
                tooltip: options.length === 0 ? 'No class to instantiate' : undefined,
                children: options.map(o => ({
                    label: o.name,
                    icon: 'bi-box',
                    onClick: () => runInstantiate(o.id, record, click),
                })),
            }];
        }
        return [];
    };

    // Flow zoom level (reactive via useStore, snapped to 10% for display)
    const flowZoomFromStore = useStore((s) => Math.round(s.transform[2] * 100 / 10) * 10);

    // Zoom handlers — step by 10%
    const handleZoomIn = useCallback(() => {
        const current = storeApi.getState().transform[2];
        const next = Math.min(Math.round(current * 10 + 1) / 10, 2); // +10%, max 200%
        setViewport({ ...getViewport(), zoom: next }, { duration: 150 });
    }, [storeApi, setViewport, getViewport]);
    const handleZoomOut = useCallback(() => {
        const current = storeApi.getState().transform[2];
        const next = Math.max(Math.round(current * 10 - 1) / 10, 0.1); // -10%, min 10%
        setViewport({ ...getViewport(), zoom: next }, { duration: 150 });
    }, [storeApi, setViewport, getViewport]);
    const handleResetZoom = useCallback(() => {
        fitView({ padding: paneFitPadding(), maxZoom: 1, duration: 200 });
    }, [fitView]);
    const handleFitView = useCallback(() => fitView({ padding: paneFitPadding(), maxZoom: 1, duration: 200 }), [fitView]);

    // Persist pan/zoom at the end of every move (React Flow fires onMoveEnd once per
    // gesture, so no debounce is needed) and once more on unmount, which covers a
    // programmatic change — zoom buttons, fit, centre-on-element — still in flight when
    // the tab closes. The key is read at write time, so a viewpoint switch mid-session
    // writes under the new key.
    //
    // The unmount write uses the LAST OBSERVED viewport, not `getViewport()`: measured
    // 2026-08-25, closing the tab and reopening it came back at the origin, because at
    // unmount React Flow is already tearing its store down and `getViewport()` answers
    // the identity transform — which was then written over the good value. `onMove`
    // fires for user gestures and for programmatic transitions alike, so the ref is
    // always the last viewport the canvas actually had.
    const lastViewportRef = useRef<{ x: number; y: number; zoom: number } | null>(null);
    const handleMove = useCallback((_e: unknown, vp: { x: number; y: number; zoom: number }) => {
        lastViewportRef.current = { x: vp.x, y: vp.y, zoom: vp.zoom };
    }, []);
    const saveViewport = useCallback(() => {
        const vp = getViewport();
        lastViewportRef.current = { x: vp.x, y: vp.y, zoom: vp.zoom };
        writeStoredViewport(modelid, tabLayoutKey(), vp);
    }, [modelid, getViewport]);
    const modelidRef = useRef(modelid);
    modelidRef.current = modelid;
    useEffect(() => () => {
        const vp = lastViewportRef.current;
        if (vp) writeStoredViewport(modelidRef.current, tabLayoutKey(), vp);
    }, []);

    // Register the flow editor as a ZoomController with the active-editor context.
    useEffect(() => {
        const controller: ZoomController = {
            getZoom: () => getViewport().zoom,
            zoomIn: handleZoomIn,
            zoomOut: handleZoomOut,
            resetZoom: handleResetZoom,
            setZoom: (z) => setViewport({ ...getViewport(), zoom: z }, { duration: 150 }),
        };
        registerZoomController('flow', controller);
        return () => unregisterZoomController('flow');
    }, [getViewport, setViewport, handleZoomIn, handleZoomOut, handleResetZoom, registerZoomController, unregisterZoomController]);

    // Classic editor zoom controller registration via CustomEvent.
    // The bridge in DV.tsx jsxString cannot use hooks, so it dispatches
    // JjodelEvents.CLASSIC_NODE_MOUNTED with the graph node payload, and
    // we register the controller from here (real React tree).
    const classicNodeRef = useRef<any>(null);
    useEffect(() => {
        const handleNodeMounted = (e: Event) => {
            const { node } = (e as CustomEvent).detail || {};
            if (!node) return;
            if (classicNodeRef.current === node) return;
            classicNodeRef.current = node;

            const clamp = (v: number) => Math.max(CLASSIC_ZOOM_MIN, Math.min(CLASSIC_ZOOM_MAX, v));

            const controller: ZoomController = {
                getZoom: () => node?.zoom?.x ?? 1,
                zoomIn: () => {
                    const next = clamp((node?.zoom?.x ?? 1) * 1.1);
                    TRANSACTION('Zoom in', () => {
                        SetFieldAction.new(node, 'zoom.x' as any, next, '');
                        SetFieldAction.new(node, 'zoom.y' as any, next, '');
                    });
                },
                zoomOut: () => {
                    const next = clamp((node?.zoom?.x ?? 1) / 1.1);
                    TRANSACTION('Zoom out', () => {
                        SetFieldAction.new(node, 'zoom.x' as any, next, '');
                        SetFieldAction.new(node, 'zoom.y' as any, next, '');
                    });
                },
                resetZoom: () => {
                    TRANSACTION('Zoom reset', () => {
                        node.zoom = new GraphPoint(1, 1);
                    });
                },
                setZoom: (z) => {
                    const next = clamp(z);
                    TRANSACTION('Zoom set', () => {
                        SetFieldAction.new(node, 'zoom.x' as any, next, '');
                        SetFieldAction.new(node, 'zoom.y' as any, next, '');
                    });
                },
            };
            registerZoomController('classic', controller);
        };

        window.addEventListener(JjodelEvents.CLASSIC_NODE_MOUNTED, handleNodeMounted);
        return () => {
            window.removeEventListener(JjodelEvents.CLASSIC_NODE_MOUNTED, handleNodeMounted);
        };
    }, [registerZoomController]);

    // Unregister classic controller when the classic editor is no longer mounted.
    useEffect(() => {
        const classicMounted = (editorMode === 'classic' || editorMode === 'split') && hasViewpoint;
        if (!classicMounted && classicNodeRef.current) {
            unregisterZoomController('classic');
            classicNodeRef.current = null;
        }
    }, [editorMode, hasViewpoint, unregisterZoomController]);

    // Reset on modelid change (defensive — covers viewpoint switches that
    // don't go through the editorMode/hasViewpoint guard above).
    useEffect(() => {
        return () => {
            if (classicNodeRef.current) {
                unregisterZoomController('classic');
                classicNodeRef.current = null;
            }
        };
    }, [modelid, unregisterZoomController]);

    // Bridge active controller -> Toolbar zoom props. zoomTick forces re-read
    // when the classic editor mutates its zoom (no reactive subscription).
    const [zoomTick, setZoomTick] = useState(0);
    const activeController = getActiveZoomController();
    const activeZoomLevel = useMemo(() => {
        if (!activeController) return 100;
        if (activeEditorId === 'flow') return flowZoomFromStore;
        return Math.round(activeController.getZoom() * 100);
    }, [activeController, activeEditorId, flowZoomFromStore, zoomTick]);
    const handleActiveZoomIn = useCallback(() => {
        activeController?.zoomIn();
        setZoomTick((t) => t + 1);
    }, [activeController]);
    const handleActiveZoomOut = useCallback(() => {
        activeController?.zoomOut();
        setZoomTick((t) => t + 1);
    }, [activeController]);
    const handleActiveResetZoom = useCallback(() => {
        // Reset the active editor to 100% via an absolute setter — no fit-view,
        // no recentering (resetZoom on the flow controller would fit-to-view).
        activeController?.setZoom?.(1);
        setZoomTick((t) => t + 1);
    }, [activeController]);
    const handleToggleSnap = useCallback(() => setSnapEnabled((prev) => !prev), []);

    // Auto-layout handler: compute ELK layout, apply to RF, sync to JjOM.
    // `full` is the toolbar's (P-2026-10-01-2215 Phase 2): real sizes, labels, the viewpoint's profile, the 8 px grid
    // and ELK's routes. Without it (the first open, the late-edge re-layout) the layout is today's, unchanged.
    const handleAutoLayout = useCallback(async (opts?: { full?: boolean }) => {
        // ELK reads real sizes only: with never-measured nodes decorated, mount them all as before, wait until the
        // canvas state holds their measurement (capped), then lay out.
        if (decoratedIdsRef.current.size > 0) {
            setMountAll(true);
            const start = performance.now();
            await new Promise<void>((resolve) => {
                const tick = () => {
                    const pending = getNodes().filter((n) => !measuredIdsRef.current.has(n.id));
                    if (allMeasured(pending) || performance.now() - start > AUTO_LAYOUT_MEASURE_WAIT_MS) resolve();
                    else requestAnimationFrame(tick);
                };
                requestAnimationFrame(tick);
            });
            setMountAll(false);
        }
        const currentNodes = getNodes();
        const currentEdges = getEdges();
        if (currentNodes.length === 0) return;

        if (opts?.full) {
            const state: any = store.getState();
            const lookup = state?.idlookup ?? {};
            // The tab's viewpoint (R3 of the multi-tab discovery); the root only with no tab.
            const vpId: unknown = viewpointIdRef.current === undefined ? state?.viewpoint : viewpointIdRef.current;
            const vpState: Record<string, unknown> = (typeof vpId === 'string' && lookup[vpId]?._state) || {};
            // The profile the derived viewpoint was derived with; a metamodel without one takes the class view's;
            // any other canvas keeps today's strategy (null).
            let profile: ElkLayoutProfile | null = null;
            const stored = vpState[DERIVED_LAYOUT_KEY];
            if (typeof stored === 'string') {
                try { profile = JSON.parse(stored) as ElkLayoutProfile; } catch { profile = null; }
            }
            if (!profile && modelid && lookup[modelid]?.isMetamodel) profile = CLASS_VIEW_PROFILE;
            const classOf = new Map(currentNodes.map(n => [n.id, (n.data as any)?.instanceOfClassId as string | undefined]));
            const roleOf = (nodeId: string) => {
                const classId = classOf.get(nodeId);
                const role = classId ? vpState[`${DERIVED_ROLE_PREFIX}${classId}`] : undefined;
                return typeof role === 'string' ? role : undefined;
            };
            // The labels as drawn (label divs carry no edge id; the edge's markup stays as it is): a centre label to the
            // edge whose own label text it shows, the nearest drawn path breaking a tie; an end label to the nearest
            // path, by the nearer end of it. Hidden ones (M1 hover) stay out.
            const labelMap = new Map<string, ElkLabelInput[]>();
            const container = editorContainerRef.current;
            const textOfEdge = new Map(currentEdges.map(e => {
                const d = e.data as { reference?: { name?: string }; referenceName?: string } | undefined;
                return [e.id, String(e.label || d?.reference?.name || d?.referenceName || '').trim()] as const;
            }));
            if (container) {
                const paths: Array<{ id: string; pts: DOMPoint[] }> = [];
                container.querySelectorAll<SVGGElement>('g.react-flow__edge').forEach(g => {
                    const id = g.getAttribute('data-id');
                    const p = g.querySelector<SVGPathElement>('path.reference-edge, path.inheritance-edge');
                    if (!id || !p) return;
                    const len = p.getTotalLength();
                    const n = labelPathSamples(len);
                    const m = p.getScreenCTM();
                    if (!m) return;
                    const pts: DOMPoint[] = [];
                    for (let i = 0; i <= n; i++) pts.push(p.getPointAtLength((len * i) / n).matrixTransform(m));
                    paths.push({ id, pts });
                });
                container.querySelectorAll<HTMLElement>('.react-flow__edgelabel-renderer .edge-label, .react-flow__edgelabel-renderer .edge-cardinality, .react-flow__edgelabel-renderer .edge-end-label').forEach(el => {
                    const text = (el.textContent ?? '').trim();
                    if (!text || !el.offsetWidth || !el.offsetHeight) return;
                    const ink = (el.querySelector('.edge-label__text') as HTMLElement | null) ?? el;
                    const check = (ink as any).checkVisibility;
                    if (typeof check === 'function' && !check.call(ink, { opacityProperty: true, visibilityProperty: true })) return;
                    const r = el.getBoundingClientRect();
                    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                    let best: { id: string; d: number; atStart: boolean } | null = null;
                    const isCentre = el.classList.contains('edge-label');
                    const sameText = isCentre ? paths.filter(p => textOfEdge.get(p.id) === text) : [];
                    for (const { id, pts } of sameText.length ? sameText : paths) {
                        pts.forEach((q, i) => {
                            const d = Math.hypot(q.x - cx, q.y - cy);
                            if (!best || d < best.d) best = { id, d, atStart: i < pts.length / 2 };
                        });
                    }
                    if (!best) return;
                    const { id, atStart } = best as { id: string; d: number; atStart: boolean };
                    const kind: ElkLabelInput['kind'] = isCentre ? 'center' : atStart ? 'source' : 'target';
                    const list = labelMap.get(id) ?? [];
                    if (list.some(l => l.kind === kind)) return;
                    list.push({ kind, text, width: el.offsetWidth, height: el.offsetHeight });
                    labelMap.set(id, list);
                });
            }

            // The vertices' outside labels (R-VP-53), measured on the same container: ELK reserves their room.
            const outsideMap = container ? measureOutsideLabels(container) : new Map();
            // Across graphVertex containers (S6): bottom-up by container, each laid-out container a block one level up;
            // with no container that declares a layout, today's flat run (utils/elkContainers.ts).
            // The canvas's own key, the one its sync reads (E4, P-2026-11-08-2025): the root's would move the other pane of a split.
            const layoutKey = tabLayoutKey();
            const result = await computeContainedAutoLayout(currentNodes, currentEdges, {
                profile, roleOf, labelsOf: id => labelMap.get(id), outsideLabelsOf: id => outsideMap.get(id),
                containment: irContainmentRef.current.model,
                storedOf: v => { const r = readVertexLayout(lookup[v] ?? {}, layoutKey); return { w: r.w, h: r.h, isResized: !!r.isResized }; },
            });
            // ELK ran in a worker and the canvas stayed live: what changed meanwhile is kept, only what is still there moves.
            const placed = getNodes().map(n => {
                const p = result.positions.get(n.id);
                return p ? { ...n, position: p } : n;
            });
            setNodes(placed);
            // A box the layout grew travels with its position, one record per vertex: written by two calls in one tick,
            // the size write took back the position (P-2026-10-11-1156, LIR 2026-10-11 §1). The size batch is left for a
            // resized vertex the layout did not move.
            const moved = placed.filter(n => result.positions.has(n.id)).map(n => {
                const s = result.sizes.get(n.id);
                return { id: n.id, x: n.position.x, y: n.position.y, ...(s ? { w: s.w, h: s.h } : {}) };
            });
            if (moved.length > 0) syncPositionBatchToJjom(moved, layoutKey, modelidRef.current);
            // A partition or a container sized by hand that its content outgrew (S6): its new size, still by hand. The
            // presentation pass reads boxes off the records, which land a dispatch later: once they show the new sizes
            // (bounded retry), those nodes are handed back with a new `data` (the stabilizer above lets a node through on
            // its data's identity, not on a copy of the node) so the pass runs on them.
            if (result.sizes.size > 0) {
                const unmoved = [...result.sizes].filter(([v]) => !result.positions.has(v));
                if (unmoved.length > 0) syncSizeBatchToJjom(unmoved.map(([vertexId, s]) => ({ vertexId, w: s.w, h: s.h })), layoutKey, modelidRef.current);
                const redraw = (attempt: number) => {
                    const idl = (store.getState() as any).idlookup ?? {};
                    const landed = [...result.sizes].every(([v, s]) => {
                        const r = readVertexLayout(idl[v] ?? {}, layoutKey);
                        return Math.abs(r.w - s.w) < 0.5 && Math.abs(r.h - s.h) < 0.5;
                    });
                    if (!landed && attempt < 40) { setTimeout(() => redraw(attempt + 1), 25); return; }
                    setNodes(nds => nds.map(n => (result.sizes.has(n.id) ? { ...n, data: { ...n.data } } : n)));
                };
                setTimeout(() => redraw(0), 0);
            }

            // Routes for the edges the layout owns: not pinned (mirrors the recalc below), no manual waypoints.
            const unpinned = currentEdges.filter(e => {
                const d = e.data as { sourceAnchor?: AnchorConfig; targetAnchor?: AnchorConfig } | undefined;
                return d?.sourceAnchor?.mode !== 'pinned' && d?.targetAnchor?.mode !== 'pinned';
            });
            const routed = new Map<string, ElkRoute>();
            for (const e of unpinned) {
                const r = result.routes.get(e.id);
                const wps = (e.data as any)?.waypoints;
                if (r && !(Array.isArray(wps) && wps.length > 0)) routed.set(e.id, r);
            }
            setElkRoutes(currentEdges.map(e => e.id), routed);
            // Sides: from the route where there is one (Q5), else geometry on the final rects, as below.
            const placedRects = new Map(placed.map(n => [n.id, getNodeRect(n)]));
            const geometric = computeGeometricAnchorsForAllEdges(unpinned.filter(e => !routed.has(e.id)), placedRects);
            const unpinnedIds = new Set(unpinned.map(e => e.id));
            setEdges(eds => applyDistribution(eds.map(edge => {
                if (!unpinnedIds.has(edge.id)) return edge;
                const route = routed.get(edge.id);
                const a = route ? { sourceHandle: route.sourceSide, targetHandle: route.targetSide } : geometric.get(edge.id);
                if (!a) return edge;
                const sidesChanged = edge.sourceHandle?.split('-')[0] !== a.sourceHandle || edge.targetHandle?.split('-')[0] !== a.targetHandle;
                return {
                    ...edge,
                    sourceHandle: `${a.sourceHandle}-0`,
                    targetHandle: `${a.targetHandle}-0`,
                    data: {
                        ...edge.data,
                        sourceAnchor: { mode: 'auto', side: a.sourceHandle } as AnchorConfig,
                        targetAnchor: { mode: 'auto', side: a.targetHandle } as AnchorConfig,
                        ...(sidesChanged ? { waypoints: [] } : {}),
                    },
                };
            })));
            requestAnimationFrame(() => fitView({ padding: paneFitPadding(), maxZoom: 1, duration: 300 }).then(() => ensureNodeInView(300)));
            return;
        }

        const layoutedNodes = await computeElkLayout(currentNodes, currentEdges);
        setNodes(layoutedNodes);

        // Sync all new positions to JjOM
        const updates: Array<{ id: string; x: number; y: number }> = [];
        for (const n of layoutedNodes) {
            updates.push({ id: n.id, x: n.position.x, y: n.position.y });
        }
        if (updates.length > 0) syncPositionBatchToJjom(updates, tabLayoutKey(), modelidRef.current);

        // Recalc non-pinned edge sides on the FINAL ELK geometry, then re-index.
        // applyDistribution alone only re-indexes handles and inherits the side that
        // was chosen at first build on the stale grid positions (Step 2bis), which ELK
        // then contradicts → U-turns. Reading rects from layoutedNodes (which carry the
        // new positions and preserve measured sizes) sidesteps the async setNodes above.
        // Side choice is geometry-only + deconfliction (no occupancy / same-side U).
        const layoutRects = new Map(layoutedNodes.map(n => [n.id, getNodeRect(n)]));
        setEdges(eds => {
            const recalcable = eds.filter(e => {
                const d = e.data as { sourceAnchor?: AnchorConfig; targetAnchor?: AnchorConfig } | undefined;
                // Leave manually pinned anchors untouched (mirrors hysteresis :314).
                return d?.sourceAnchor?.mode !== 'pinned' && d?.targetAnchor?.mode !== 'pinned';
            });
            const anchorMap = computeGeometricAnchorsForAllEdges(recalcable, layoutRects);
            const recomputed = eds.map(edge => {
                const a = anchorMap.get(edge.id);
                if (!a) return edge; // pinned (filtered out) or unresolved → untouched
                const newSrcSide = a.sourceHandle;
                const newTgtSide = a.targetHandle;
                const curSrcSide = edge.sourceHandle?.split('-')[0];
                const curTgtSide = edge.targetHandle?.split('-')[0];
                const sidesChanged = curSrcSide !== newSrcSide || curTgtSide !== newTgtSide;
                return {
                    ...edge,
                    sourceHandle: `${newSrcSide}-0`,
                    targetHandle: `${newTgtSide}-0`,
                    data: {
                        ...edge.data,
                        sourceAnchor: { mode: 'auto', side: newSrcSide } as AnchorConfig,
                        targetAnchor: { mode: 'auto', side: newTgtSide } as AnchorConfig,
                        // R2: a side flip invalidates manual waypoints (indexed against the
                        // old path shape) — clear them, mirroring the drag path (:3016).
                        ...(sidesChanged ? { waypoints: [] } : {}),
                    },
                };
            });
            return applyDistribution(recomputed);
        });
        requestAnimationFrame(() => fitView({ padding: paneFitPadding(), maxZoom: 1, duration: 300 }).then(() => ensureNodeInView(300)));
    }, [getNodes, getEdges, setNodes, setEdges, fitView, applyDistribution, modelid, ensureNodeInView]);
    autoLayoutRef.current = handleAutoLayout;
    // The toolbar's button runs the full layout; the first open and the re-layout keep autoLayoutRef's (P-2026-10-01-2215).
    // A layout ELK cannot finish is reported, not thrown into the page (P-2026-11-04-1443): nothing moved.
    // ELK runs in a worker, so the page can click again meanwhile: the ref drops that click before the toolbar is disabled.
    const [autoLayoutBusy, setAutoLayoutBusy] = useState(false);
    const autoLayoutBusyRef = useRef(false);
    const handleToolbarAutoLayout = useCallback(() => {
        if (autoLayoutBusyRef.current) return;
        autoLayoutBusyRef.current = true;
        setAutoLayoutBusy(true);
        handleAutoLayout({ full: true }).catch((err: unknown) => {
            console.warn('[EditorV2] auto layout failed:', err);
            toast.error(err instanceof RangeError
                ? 'Auto layout: this diagram is too large for the layout engine. Nothing was moved.'
                : 'Auto layout failed. Nothing was moved.');
        }).finally(() => {
            autoLayoutBusyRef.current = false;
            setAutoLayoutBusy(false);
        });
    }, [handleAutoLayout]);

    // ── Re-run auto-layout once late M1 edges materialize (S4b) ──────────────
    // handleAutoLayout runs ~50ms after mount, before the async M1 reference edges reach
    // RF state, so ELK lays out an edge-less graph. This watcher (armed only on the
    // justCreated path, in the onInit callback above) waits for the reference edges to
    // arrive, debounces to collect the incremental-sync bundle, then re-runs the SAME
    // handleAutoLayout exactly once. A manual drag or the window timeout disarms it.
    // Pure transitions live in utils/reLayoutWatcher (unit-tested); timers live here.
    const RELAYOUT_WINDOW_MS = 3000;
    const RELAYOUT_DEBOUNCE_MS = 150;
    const reLayoutStateRef = useRef<ReLayoutState>(INITIAL_RELAYOUT_STATE);
    const reLayoutWindowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const reLayoutDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const clearReLayoutTimers = useCallback(() => {
        if (reLayoutWindowTimerRef.current) { clearTimeout(reLayoutWindowTimerRef.current); reLayoutWindowTimerRef.current = null; }
        if (reLayoutDebounceTimerRef.current) { clearTimeout(reLayoutDebounceTimerRef.current); reLayoutDebounceTimerRef.current = null; }
    }, []);
    const dispatchReLayout = useCallback((event: ReLayoutEvent) => {
        const { state, effect } = reduceReLayout(reLayoutStateRef.current, event);
        reLayoutStateRef.current = state;
        switch (effect) {
            case 'arm_window':
                if (reLayoutWindowTimerRef.current) clearTimeout(reLayoutWindowTimerRef.current);
                reLayoutWindowTimerRef.current = setTimeout(() => dispatchReLayout({ type: 'WINDOW_TIMEOUT' }), RELAYOUT_WINDOW_MS);
                break;
            case 'start_debounce':
                if (reLayoutDebounceTimerRef.current) clearTimeout(reLayoutDebounceTimerRef.current);
                reLayoutDebounceTimerRef.current = setTimeout(() => dispatchReLayout({ type: 'DEBOUNCE_FIRE' }), RELAYOUT_DEBOUNCE_MS);
                break;
            case 'rerun':
                clearReLayoutTimers();
                autoLayoutRef.current?.();
                break;
            case 'cleanup':
                clearReLayoutTimers();
                break;
            default:
                break;
        }
    }, [clearReLayoutTimers]);
    // Arm entry (called from the onInit justCreated path via armReLayoutRef).
    armReLayoutRef.current = () => dispatchReLayout({ type: 'ARM', refEdgeCount: countReferenceEdges(getEdges()) });
    // Feed edge-count changes to the watcher; a no-op unless armed.
    useEffect(() => {
        dispatchReLayout({ type: 'EDGES', refEdgeCount: countReferenceEdges(edges) });
    }, [edges, dispatchReLayout]);
    // Clear pending timers on unmount.
    useEffect(() => clearReLayoutTimers, [clearReLayoutTimers]);

    // Properties panel handlers
    const handleNodeChange = useCallback(
        (nodeId: string, data: any) => {
            takeSnapshot();
            // In JjOM mode, read fresh data from Redux first so that the
            // snapshot captures up-to-date values — then layer the user's
            // changes on top. Merged into a SINGLE setNodes call to avoid
            // cascading re-renders (the old two-call pattern could trigger
            // useJjomSync between the two updates, causing an infinite loop).
            setNodes((nds) =>
                nds.map((n) => {
                    if (n.id !== nodeId) return n;
                    let base = n.data;
                    if (isJjomMode) {
                        try {
                            const lProxy = LPointerTargetable.fromPointer(nodeId);
                            if (lProxy) {
                                const freshNode = jjomVertexToRFNode(lProxy);
                                if (freshNode) base = freshNode.data;
                            }
                        } catch { /* ignore */ }
                    }
                    return { ...n, data: { ...base, ...data } };
                })
            );
        },
        [setNodes, takeSnapshot, isJjomMode]
    );

    const handleEdgeChange = useCallback(
        (edgeId: string, data: Partial<Edge>) => {
            // Synthetic IR edge (object-as-edge): the id does not exist in the
            // base edge state. The anchor pins coming from EndpointHandles
            // (sourceAnchor/targetAnchor in data.data) become session anchor
            // overrides consumed by the synthesis pass.
            if (edgeId.startsWith('irobj_')) {
                const objectId = edgeId.slice('irobj_'.length);
                const d: any = (data as any).data ?? {};
                const override: { sourceSide?: string; targetSide?: string; waypoints?: unknown[] } = {};
                if (d.sourceAnchor?.side) override.sourceSide = d.sourceAnchor.side;
                if (d.targetAnchor?.side) override.targetSide = d.targetAnchor.side;
                if (Array.isArray(d.waypoints)) override.waypoints = d.waypoints;
                if (override.sourceSide || override.targetSide || override.waypoints) {
                    setIREdgeAnchorOverride(objectId, override);
                    persistIREdgeLayout(objectId);
                }
                return;
            }
            takeSnapshot();
            const incomingData = (data as any)?.data;
            let edgeChange = data;
            if (incomingData && typeof incomingData === 'object') {
                const current = getEdges().find((e) => e.id === edgeId);
                const mergedData = mergeEdgeAnchorChange(
                    (current?.data as Record<string, unknown> | undefined),
                    incomingData as Record<string, unknown>,
                );
                edgeChange = { ...data, data: mergedData };
            }
            if (isJjomMode) {
                const current = getEdges().find((e) => e.id === edgeId);
                const next = current ? { ...current, ...edgeChange } : null;
                const nextData = (next?.data as any) ?? {};
                const sourceSide = nextData.sourceAnchor?.mode === 'pinned'
                    ? nextData.sourceAnchor.side
                    : undefined;
                const targetSide = nextData.targetAnchor?.mode === 'pinned'
                    ? nextData.targetAnchor.side
                    : undefined;
                const waypoints = Array.isArray(nextData.waypoints) && nextData.waypoints.length > 0
                    ? nextData.waypoints
                    : undefined;
                syncEdgeLayoutToJjom(edgeId, sourceSide || targetSide || waypoints
                    ? { sourceSide, targetSide, waypoints }
                    : undefined);
                scheduleLayoutSave();
            }
            setEdges((eds) => {
                const updated = eds.map((e) => (e.id === edgeId ? { ...e, ...edgeChange } : e));
                return applyDistribution(updated);
            });
        },
        [setEdges, takeSnapshot, applyDistribution, persistIREdgeLayout, isJjomMode, getEdges, scheduleLayoutSave]
    );

    // Convert edge to inheritance
    const convertToInheritance = useCallback(
        (edgeId: string) => {
            takeSnapshot();
            setEdges((eds) =>
                eds.map((e) =>
                    e.id === edgeId
                        ? { ...e, type: 'inheritance', label: undefined, data: {} as InheritanceEdgeData }
                        : e
                )
            );
        },
        [setEdges, takeSnapshot]
    );

    // Convert edge to reference
    const convertToReference = useCallback(
        (edgeId: string) => {
            takeSnapshot();
            setEdges((eds) =>
                eds.map((e) =>
                    e.id === edgeId
                        ? {
                              ...e,
                              type: 'reference',
                              label: 'newAssociation',
                              data: {
                                  reference: {
                                      id: e.id,
                                      name: 'newAssociation',
                                      kind: 'association',
                                      targetClassId: e.target,
                                      lowerBound: 0,
                                      upperBound: -1,
                                      containment: false,
                                  },
                                  autoEdit: true,
                              } as ReferenceEdgeData,
                          }
                        : e
                )
            );
        },
        [setEdges, takeSnapshot]
    );

    // ── graphVertex gestures (R-GV-8, P-2026-10-10-0105 S3, docs/lir/lir_2026-10-10_graphvertex_s3.md) ──────────
    /** Where each node stood when its drag began (snap back, container delta); cleared at its drag end. */
    const gvDragStartRef = useRef(new Map<string, { x: number; y: number }>());

    /** The cursor of a node drag, in flow coordinates, for the follow test of the presentation pass (R-GV-17: a frame
     *  follows its child while the pointer stays within a band of the box it had before the drag). */
    const handleNodeDragPointer = useCallback((event: React.MouseEvent) => {
        setDragPointer(screenToFlowPosition({ x: event.clientX, y: event.clientY }));
    }, [screenToFlowPosition]);
    const handleNodeDragPointerEnd = useCallback(() => setDragPointer(null), []);

    /**
     * What a single-node drag end does under the graphVertex rules; null = today's behaviour. A lane under a
     * `partitions` container goes back (its place is computed, R-GV-6); a container that declares a layout carries its
     * descendants; any other node is planned from the membership modes of the container that draws it and the
     * container under its centre that accepts it (irMembership.resolveDropTarget, planDrop).
     */
    const resolveGraphVertexDragEnd = useCallback((change: { id: string; position: { x: number; y: number } }):
        | { kind: 'snap'; to: { x: number; y: number } }
        | { kind: 'edit'; ops: MembershipOp[] }
        | { kind: 'container'; objectId: string; dx: number; dy: number }
        | null => {
        const model = irContainmentRef.current.model;
        if (model.containers.size === 0) return null;
        const objectId = model.objByVertex.get(change.id);
        if (!objectId) return null;
        const start = gvDragStartRef.current.get(change.id);
        const parent = model.parentOf.get(objectId);
        if (parent !== undefined && model.containers.get(parent)?.layout?.mode === 'partitions') return start ? { kind: 'snap', to: start } : null;
        if (model.containers.get(objectId)?.layout) {
            if (!start) return null;
            const dx = change.position.x - start.x;
            const dy = change.position.y - start.y;
            return dx === 0 && dy === 0 ? null : { kind: 'container', objectId, dx, dy };
        }
        const state: any = store.getState();
        const idlookup = state.idlookup ?? {};
        const index = tabIRIndex(state);
        if (!index) return null;
        const readCtx = makeReadCtx(idlookup);
        const rendered = getNodes();
        const byId = new Map(rendered.map(n => [n.id, n] as const));
        const self = byId.get(change.id);
        const centre = {
            x: change.position.x + ((self?.measured?.width ?? self?.width ?? 0) as number) / 2,
            y: change.position.y + ((self?.measured?.height ?? self?.height ?? 0) as number) / 2,
        };
        const depthOf = (o: string) => {
            let d = 0;
            const seen = new Set<string>();
            for (let c = model.parentOf.get(o); c !== undefined && !seen.has(c); c = model.parentOf.get(c)) { seen.add(c); d++; }
            return d;
        };
        const candidates: DropCandidate[] = [];
        let order = 0;
        for (const [cid, info] of model.containers) {
            const n = byId.get(info.vertexId);
            order++;
            if (!n || n.hidden) continue;
            candidates.push({
                containerId: cid, depth: depthOf(cid), order,
                box: { x: n.position.x, y: n.position.y, w: (n.measured?.width ?? n.width ?? 0) as number, h: (n.measured?.height ?? n.height ?? 0) as number },
            });
        }
        const accepts = (cid: string) => {
            const cls = idlookup[cid]?.instanceof;
            if (typeof cls !== 'string') return false;
            const cv = resolveIRView(cid, cls, index, readCtx, idlookup);
            try { return !!cv?.containment && cv.containment.childFilter(readCtx, objectId) !== false; } catch { return false; }
        };
        const target = resolveDropTarget(centre, candidates, accepts, new Set([objectId, ...descendantsOf(model, objectId)]));
        const classId: unknown = idlookup[objectId]?.instanceof;
        const endOf = (cid: string): MembershipEnd => {
            const info = model.containers.get(cid)!;
            const mode = info.membership?.mode ?? 'none';
            const terminal = info.channelSteps ? terminalSlotOf(idlookup, cid, info.channelSteps)
                : mode === 'reparent' && typeof classId === 'string' ? compositionSlotFor(idlookup, cid, classId) : null;
            const createOwner = info.membership?.create ? createOwnerSlotOf(idlookup, model.containerOf, cid, info.membership.create) : null;
            return { containerId: cid, mode, terminal, createOwner };
        };
        const plan = planDrop({
            objectId,
            source: parent !== undefined ? endOf(parent) : null,
            target: target !== null ? endOf(target) : null,
            containedIn: containedInSlot(idlookup, model.containerOf, objectId),
            rootFather: isRootFathered(idlookup, objectId),
        });
        if (plan.kind === 'move') return null;
        if (plan.kind === 'snapBack') return start ? { kind: 'snap', to: start } : null;
        // A slot whose type does not take the object's class refuses the edit: back to where it was.
        if (typeof classId === 'string' && plan.ops.some(op => op.op === 'append' && !slotAccepts(idlookup, op.slot, classId))) {
            return start ? { kind: 'snap', to: start } : null;
        }
        return { kind: 'edit', ops: plan.ops };
    }, [getNodes]);

    /** The two sizes a partition's resize writes at its end (S3, spec addendum §7.5): itself and the next partition, as
     *  the presentation pass shows them (the live border, the neighbour compensated). Empty for any other node. */
    const pairedPartitionSizes = useCallback((vertexId: string): Array<{ vertexId: string; w: number; h: number }> => {
        const model = irContainmentRef.current.model;
        const objectId = model.objByVertex.get(vertexId);
        const parent = objectId !== undefined ? model.parentOf.get(objectId) : undefined;
        if (parent === undefined || model.containers.get(parent)?.layout?.mode !== 'partitions') return [];
        const rendered = new Map(getNodes().map(n => [n.id, n] as const));
        const kids = (model.childrenOf.get(parent) ?? [])
            .map(k => model.vertexByObj.get(k))
            .filter((v): v is string => v !== undefined && !!rendered.get(v) && !rendered.get(v)!.hidden);
        const i = kids.indexOf(vertexId);
        if (i === -1) return [];
        return kids.slice(i, i + 2).map(v => {
            const n = rendered.get(v)!;
            return { vertexId: v, w: (n.width ?? n.measured?.width ?? 0) as number, h: (n.height ?? n.measured?.height ?? 0) as number };
        });
    }, [getNodes]);

    // Take snapshot on node changes (drag end, resize end)
    const handleNodesChange = useCallback(
        (changes: any[]) => {
            // Reentrance guard: if we're already processing node changes
            // (e.g. from updateNodeInternals → dimension changes triggered
            // by our own setEdges), just apply the changes without edge recalc.
            if (isProcessingNodesChangeRef.current) {
                noteMeasurements(changes);
                onNodesChange(changes);
                return;
            }
            isProcessingNodesChangeRef.current = true;

            try {

            // A manual node drag (active or on release) invalidates the pending auto-layout
            // re-run: the user has taken control of the layout. Programmatic setNodes (ELK)
            // does not emit position changes with a `dragging` flag, so this is user-only.
            if (changes.some((c) => c.type === 'position' && (c as any).dragging !== undefined)) {
                dispatchReLayout({ type: 'DRAG' });
            }

            const hasDragEnd = changes.some(
                (c) => c.type === 'position' && c.dragging === false
            );
            // Only trigger on EXPLICIT user resize, not React Flow auto-measurement.
            // Auto-measurement fires {type:'dimensions'} after updateNodeInternals
            // (from DynamicHandles) with resizing === undefined.
            // User resize has resizing === true (during) or false (end).
            const hasResize = changes.some(
                (c) => c.type === 'dimensions' && (c as any).resizing !== undefined
            );

            // graphVertex gestures (S3): the start of each drag, then, at a single-node drag end, what the drop does.
            // A snap back rewrites the change itself, so the node lands where it started and nothing is written.
            for (const c of changes) {
                if (c.type === 'position' && c.dragging === true && !gvDragStartRef.current.has(c.id)) {
                    const n = getNodes().find((m) => m.id === c.id);
                    if (n) gvDragStartRef.current.set(c.id, { x: n.position.x, y: n.position.y });
                }
            }
            let gvDrop: ReturnType<typeof resolveGraphVertexDragEnd> = null;
            if (hasDragEnd) {
                const ends = changes.filter((c: any) => c.type === 'position' && c.dragging === false && c.position);
                if (isJjomMode && ends.length === 1) gvDrop = resolveGraphVertexDragEnd(ends[0]);
                if (gvDrop?.kind === 'snap') ends[0].position = { ...gvDrop.to };
                // A container lands with its record moved by the drag delta, not where its box was dropped: the box may be
                // drawn off the record, grown by its children (R-GV-17), and the record keeps what was set by hand. The
                // presentation pass draws the box from there; the write below takes this position.
                if (gvDrop?.kind === 'container') {
                    const own = irContainmentRef.current.model.vertexByObj.get(gvDrop.objectId);
                    const src = own !== undefined ? (store.getState() as any).idlookup?.[own] : undefined;
                    if (own === ends[0].id && src) {
                        const rec = readVertexLayout(src, tabLayoutKey());
                        ends[0].position = { x: rec.x + gvDrop.dx, y: rec.y + gvDrop.dy };
                    }
                }
                for (const c of ends) gvDragStartRef.current.delete(c.id);
            }

            // React may replay a state updater on a rebase, when an update of lower priority (useJjomSync's batched
            // patch, flushed in a frame) waits ahead of it: each replay that builds new arrays is a new state, the
            // canvas re-renders on it and replays again, until the update depth limit (S3, measured on the BPMN
            // fixture). The same input hands back the same output, so a replay settles.
            const replaySafe = <T extends object>(fn: (prev: T) => T) => {
                const seen = new WeakMap<T, T>();
                return (prev: T): T => {
                    const hit = seen.get(prev);
                    if (hit) return hit;
                    const out = fn(prev);
                    seen.set(prev, out);
                    return out;
                };
            };

            if (hasDragEnd || hasResize) {
                takeSnapshot();

                const movedNodeIds = new Set(
                    changes
                        .filter((c) => c.type === 'position' || c.type === 'dimensions')
                        .map((c) => c.id)
                );

                // Use getNodes() (always-current store) instead of `nodes`
                // (React state, potentially stale by one render cycle).
                // Then overlay positions from the current changes so we use
                // the ACTUAL final positions, not the pre-batch ones.
                const nodeRects = new Map(
                    getNodes().map((n) => [n.id, getNodeRect(n)])
                );
                for (const c of changes) {
                    if (c.type === 'position' && c.position) {
                        const existing = nodeRects.get(c.id);
                        if (existing) {
                            nodeRects.set(c.id, {
                                ...existing,
                                x: c.position.x,
                                y: c.position.y,
                                centerX: c.position.x + existing.width / 2,
                                centerY: c.position.y + existing.height / 2,
                            });
                        }
                    }
                }

                setEdges(replaySafe((currentEdges: Edge[]) => {
                    const now = Date.now();
                    const edgesToRecalculate = currentEdges.filter(
                        (e) => (movedNodeIds.has(e.source) || movedNodeIds.has(e.target))
                            // Skip edges optimized by OAA — let the hook handle them
                            && !(e.data as any)?.oaaOptimized
                            // Temporal guard: skip edges created in the last 300ms —
                            // handleBounds are stale until React Flow re-measures
                            && !(recentlyCreatedEdgesRef.current.has(e.id)
                                && (now - recentlyCreatedEdgesRef.current.get(e.id)!) < 300)
                    );

                    if (edgesToRecalculate.length === 0) return currentEdges;

                    const anchorResults = computeAnchorsWithHysteresis(edgesToRecalculate, nodeRects, currentEdges);

                    const updated = currentEdges.map((edge) => {
                        const result = anchorResults.get(edge.id);
                        if (result) {
                            let newSrcSide = result.sourceHandle;
                            let newTgtSide = result.targetHandle;

                            const currentSrcSide = edge.sourceHandle?.split('-')[0];
                            const currentTgtSide = edge.targetHandle?.split('-')[0];
                            const sidesChanged = currentSrcSide !== newSrcSide
                                || currentTgtSide !== newTgtSide;

                            return {
                                ...edge,
                                sourceHandle: `${newSrcSide}-0`,
                                targetHandle: `${newTgtSide}-0`,
                                data: {
                                    ...edge.data,
                                    sourceAnchor: result.sourceAnchor,
                                    targetAnchor: result.targetAnchor,
                                    ...(sidesChanged ? { waypoints: [] } : {}),
                                },
                            };
                        }
                        return edge;
                    });

                    // Guard: deduplicate edges by ID — hysteresis recalc can
                    // produce duplicates in edge cases with concurrent state updates
                    const seenIds = new Set<string>();
                    const deduped = updated.filter(edge => {
                        if (seenIds.has(edge.id)) {
                            console.warn('[EditorV2] Removed duplicate edge:', edge.id);
                            return false;
                        }
                        seenIds.add(edge.id);
                        return true;
                    });

                    return applyDistribution(deduped);
                }));
            }

            // Phase 3: sync position/size changes to JjOM
            if (isJjomMode) {
                // -- Drag sync --
                if (hasDragEnd) {
                    // Lazy mode: sync final position on drag end
                    const dragEndChanges = changes.filter(
                        (c: any) => c.type === 'position' && c.dragging === false && c.position
                    );
                    const lazyUpdates = dragEndChanges.filter(
                        (c: any) => getSyncMode(c.id) === 'lazy' && gvDrop?.kind !== 'snap'
                    );
                    const positionWrites = lazyUpdates.map((c: any) => ({ id: c.id, x: c.position.x, y: c.position.y }));
                    // A container that declares a layout carries every descendant by its own delta (S3): records written
                    // in the same batch, base nodes moved at once so nothing waits for the sync.
                    if (gvDrop?.kind === 'container') {
                        const model = irContainmentRef.current.model;
                        const idl = (store.getState() as any).idlookup ?? {};
                        const key = tabLayoutKey();
                        const moved = new Map<string, { x: number; y: number }>();
                        for (const d of descendantsOf(model, gvDrop.objectId)) {
                            const v = model.vertexByObj.get(d);
                            if (!v || !idl[v]) continue;
                            const rec = readVertexLayout(idl[v], key);
                            moved.set(v, { x: rec.x + gvDrop.dx, y: rec.y + gvDrop.dy });
                        }
                        for (const [id, p] of moved) positionWrites.push({ id, ...p });
                        if (moved.size > 0) setNodes(replaySafe((nds: Node[]) => nds.map((n) => moved.has(n.id) ? { ...n, position: moved.get(n.id)! } : n)));
                    }
                    if (gvDrop?.kind === 'edit') {
                        // The position and the membership in ONE composite action: one undo restores both (LIR §1).
                        const ops = gvDrop.ops;
                        TRANSACTION('graphVertex membership', () => {
                            if (positionWrites.length > 0) syncPositionBatchToJjom(positionWrites, tabLayoutKey(), modelidRef.current);
                            applyMembershipOps(ops);
                        });
                    } else if (positionWrites.length > 0) {
                        // The canvas's own key, as the batch write above: with no key the root's was written, the
                        // viewpoint of whichever MODEL tab set it, so a metamodel drag landed on that viewpoint's record.
                        syncPositionBatchToJjom(positionWrites, tabLayoutKey(), modelidRef.current);
                    }
                    // Faithful mode: flush any pending RAF-throttled writes
                    for (const c of dragEndChanges) {
                        if (getSyncMode(c.id) === 'faithful') {
                            cancelThrottle(`jjom_drag_${c.id}`);
                            syncPositionToJjom(c.id, c.position.x, c.position.y, undefined, modelidRef.current);
                        }
                    }
                    // Positions are now committed to the D-layer — debounce a
                    // full project save so the new layout survives a reload.
                    scheduleLayoutSave();
                }

                // -- Faithful drag: during drag, dispatch position via RAF throttle --
                const draggingChanges = changes.filter(
                    (c: any) => c.type === 'position' && c.dragging === true && c.position
                        && getSyncMode(c.id) === 'faithful'
                );
                for (const c of draggingChanges) {
                    rafThrottle(
                        `jjom_drag_${c.id}`,
                        (pos: { x: number; y: number }) => {
                            syncPositionToJjom(c.id, pos.x, pos.y, undefined, modelidRef.current);
                        },
                        32, // ~30fps matching classic editor
                    )({ x: c.position.x, y: c.position.y });
                }

                // -- Resize sync (only on explicit user resize, NOT on RF
                // auto-measurement which fires dimensions for every setNodes) --
                if (hasResize) {
                    let sizeSynced = false;
                    for (const c of changes.filter((ch: any) => ch.type === 'dimensions' && ch.resizing)) {
                        // A partition is written once, paired with its neighbour, at the end of the gesture (S3).
                        if (pairedPartitionSizes(c.id).length > 0) continue;
                        const node = getNodes().find((n) => n.id === c.id);
                        const w = c.dimensions?.width ?? node?.measured?.width;
                        const h = c.dimensions?.height ?? node?.measured?.height;
                        if (w !== undefined && h !== undefined) {
                            syncSizeToJjom(c.id, w, h, undefined, modelidRef.current);
                            sizeSynced = true;
                        }
                    }
                    for (const c of changes.filter((ch: any) => ch.type === 'dimensions' && ch.resizing === false)) {
                        const pair = pairedPartitionSizes(c.id);
                        if (pair.length > 0) {
                            syncSizeBatchToJjom(pair, undefined, modelidRef.current);
                            sizeSynced = true;
                        }
                    }
                    // Sizes are now committed to the D-layer — debounce a full
                    // project save so the resize survives a reload (same
                    // pattern as the drag-end path above; without it the new
                    // w/h live only in Redux until the next drag or Ctrl+S).
                    if (sizeSynced) scheduleLayoutSave();
                }
            }

            // Deduplicate auto-measurement dimension changes to break the
            // StoreUpdater infinite loop:
            //   React setNodes → StoreUpdater → store.setNodes → RF measure
            //   → onNodesChange({type:'dimensions'}) → setNodes → repeat
            //
            // Two layers of protection:
            // 1. Dimension dedup: identical measurements (within 0.5px) are
            //    filtered — they'd create a new nodes reference without any
            //    actual data change.
            // 2. Rate limiter: max 3 dimension changes per node per 500ms.
            //    Breaks oscillation loops where dimensions genuinely differ
            //    by >0.5px between cycles (ErrorDisplay badge, font loading,
            //    CSS transitions).
            // User-initiated resize (resizing !== undefined) always passes.
            const now = Date.now();
            const changesToApply = changes.filter((c: any) => {
                if (c.type !== 'dimensions') return true;
                if (c.resizing !== undefined) return true; // user resize

                const dims = c.dimensions;
                if (!dims) return false;

                // Rate limit: max 3 auto-measurement dimension changes per
                // node per 500ms.  Prevents oscillation-driven infinite loops.
                const rl = dimRateLimitRef.current.get(c.id);
                if (rl && now - rl.start < 500) {
                    rl.count++;
                    if (rl.count > 3) return false; // rate-limited
                } else {
                    dimRateLimitRef.current.set(c.id, { count: 1, start: now });
                }

                // Dimension dedup: skip if identical to last measurement
                const prev = lastMeasuredDimsRef.current.get(c.id);
                if (prev
                    && Math.abs(prev.w - dims.width) < 0.5
                    && Math.abs(prev.h - dims.height) < 0.5) {
                    return false; // redundant — same dimensions already applied
                }

                lastMeasuredDimsRef.current.set(c.id, { w: dims.width, h: dims.height });
                return true; // first measurement or actual size change
            });
            if (changesToApply.length > 0) {
                noteMeasurements(changesToApply);
                onNodesChange(changesToApply);
            }

            } finally {
                isProcessingNodesChangeRef.current = false;
            }
        },
        [onNodesChange, takeSnapshot, setEdges, getNodes, applyDistribution, isJjomMode, scheduleLayoutSave, dispatchReLayout,
            resolveGraphVertexDragEnd, pairedPartitionSizes, applyMembershipOps, setNodes, noteMeasurements]
    );

    // Recalculate anchors for a specific edge (called by SegmentHandles after drag).
    // If the optimal anchor side changes, clear waypoints since they'd be invalid.
    const recalculateAnchors = useCallback(
        (edgeId: string) => {
            const nodeRectsMap = new Map(nodes.map((n) => [n.id, getNodeRect(n)]));
            setEdges((currentEdges) => {
                const edge = currentEdges.find(e => e.id === edgeId);
                if (!edge) return currentEdges;

                // Skip edges optimized by OAA — let the hook handle them
                if ((edge.data as any)?.oaaOptimized) return currentEdges;

                const anchorResults = computeAnchorsWithHysteresis([edge], nodeRectsMap, currentEdges);
                const result = anchorResults.get(edgeId);
                if (!result) return currentEdges;

                let newSrcSide = result.sourceHandle;
                let newTgtSide = result.targetHandle;

                // Inheritance edges: enforce top→bottom convention
                if (edge.type === 'inheritance') {
                    newSrcSide = 'top';
                    newTgtSide = 'bottom';
                }

                const currentSrcSide = edge.sourceHandle?.split('-')[0];
                const currentTgtSide = edge.targetHandle?.split('-')[0];
                const sidesChanged = currentSrcSide !== newSrcSide
                    || currentTgtSide !== newTgtSide;

                if (!sidesChanged) return currentEdges;

                const updated = currentEdges.map(e => {
                    if (e.id !== edgeId) return e;
                    return {
                        ...e,
                        sourceHandle: `${newSrcSide}-0`,
                        targetHandle: `${newTgtSide}-0`,
                        data: {
                            ...e.data,
                            sourceAnchor: result.sourceAnchor,
                            targetAnchor: result.targetAnchor,
                            // Preserve existing waypoints — only clear if anchor sides changed significantly
                            waypoints: e.data?.waypoints || [],
                        },
                    };
                });
                return applyDistribution(updated);
            });
        },
        [nodes, setEdges, applyDistribution]
    );

    // Update Properties panel to show a child element (attr/op/literal) without changing graph selection.
    // Uses requestAnimationFrame so it runs AFTER onNodeClick's selectElement sets modelElement to parent.
    const selectChildElement = useCallback((childModelElementId: string) => {
        requestAnimationFrame(() => {
            const st: DState = store.getState() as DState;
            const currentNode = (st as any)._lastSelected?.node ?? '';
            SetRootFieldAction.new('_lastSelected' as any, {
                node: currentNode,
                view: '',
                modelElement: childModelElementId,
            });
        });
    }, []);

    const editorContextValue = useMemo(() => ({ takeSnapshot, notation, onEdgeDataChange: handleEdgeChange, recalculateAnchors, selectChildElement, selectEdge, showEdgeLabels, showSingletons, singletonConformTypeIds, singletonClassIdsByType, modelId: modelid, viewpointId, onViewpointChange, showMembers }), [takeSnapshot, notation, handleEdgeChange, recalculateAnchors, selectChildElement, selectEdge, showEdgeLabels, showSingletons, singletonConformTypeIds, singletonClassIdsByType, modelid, viewpointId, onViewpointChange, showMembers]);

    // Model info for PropertiesPanel (when nothing is selected)
    const modelInfoData = useMemo(() => {
        if (!modelid || !isJjomMode) return null;
        return getModelInfo(modelid);
    }, [modelid, isJjomMode, nodes.length]); // re-compute when nodes change

    const handleModelNameChange = useCallback((name: string) => {
        if (modelid) setModelName(modelid, name);
    }, [modelid]);

    const handleModelUriChange = useCallback((uri: string) => {
        if (modelid) setModelUri(modelid, uri);
    }, [modelid]);

    // Split-mode divider drag — resizes the classic/flow ratio between 15–85%.
    // Resets to 40 every time the user re-enters split mode (no persistence).
    const [splitPercent, setSplitPercent] = useState(40);
    const handleDividerMouseDown = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        const container = e.currentTarget.parentElement;
        if (!container) return;
        const containerRect = container.getBoundingClientRect();

        const onMouseMove = (moveEvent: MouseEvent) => {
            const deltaX = moveEvent.clientX - containerRect.left;
            const percent = Math.min(Math.max((deltaX / containerRect.width) * 100, 15), 85);
            setSplitPercent(percent);
        };

        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };

        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }, []);

    // Ghost preview ids (S4b) never reach a handler: their changes, clicks, menus and connections are dropped here.
    const handleCanvasNodesChange = useCallback((changes: any[]) => {
        // A `replace` or `add` React Flow builds from a decorated node goes in undecorated: no estimate in the canvas state.
        const own = changes.filter((c) => !isPreviewId(c?.id ?? c?.item?.id))
            .map((c) => (c?.item && isDecorated(c.item) ? { ...c, item: undecorate(c.item) } : c));
        if (own.length > 0) handleNodesChange(own);
    }, [handleNodesChange]);
    const handleCanvasEdgesChange = useCallback((changes: EdgeChange[]) => {
        const own = changes.filter((c) => !isPreviewId((c as any)?.id ?? (c as any)?.item?.id));
        if (own.length > 0) onEdgesChange(own);
    }, [onEdgesChange]);
    const handleCanvasConnect = useCallback((connection: Connection) => {
        if (isPreviewId(connection.source) || isPreviewId(connection.target)) return;
        onConnect(connection);
    }, [onConnect]);
    const isValidCanvasConnection = useCallback((connection: Edge | Connection) =>
        !isPreviewId(connection.source) && !isPreviewId(connection.target) && isValidConnection(connection),
    [isValidConnection]);
    const handleCanvasReconnect = useCallback((oldEdge: Edge, connection: Connection) => {
        if (isPreviewId(oldEdge.id) || isPreviewId(connection.source) || isPreviewId(connection.target)) return;
        handleReconnect(oldEdge, connection);
    }, [handleReconnect]);
    const handleCanvasNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
        if (!isPreviewId(node.id)) jjomSelection.onNodeClick(event, node);
    }, [jjomSelection]);
    const handleCanvasEdgeClick = useCallback((event: React.MouseEvent, edge: Edge) => {
        if (!isPreviewId(edge.id)) onEdgeClick(event, edge);
    }, [onEdgeClick]);
    const handleCanvasNodeContextMenu = useCallback((event: React.MouseEvent, node: Node) => {
        if (isPreviewId(node.id)) { event.preventDefault(); return; }
        onNodeContextMenu(event, node);
    }, [onNodeContextMenu]);
    const handleCanvasEdgeContextMenu = useCallback((event: React.MouseEvent, edge: Edge) => {
        if (isPreviewId(edge.id)) { event.preventDefault(); return; }
        onEdgeContextMenu(event, edge);
    }, [onEdgeContextMenu]);

    // Canvas inner JSX — extracted so the same React Flow tree can be embedded
    // either in the standalone `.editor-v2__canvas` (flow / no-viewpoint) or
    // inside the `.editor-split-flow` pane (split mode).

    const flowCanvas = (
        <HighlightProvider value={highlightState}>
            <ReactFlow
                nodes={rfNodes}
                edges={canvasElements.edges}
                onNodesChange={handleCanvasNodesChange}
                onNodeDrag={handleNodeDragPointer}
                onNodeDragStop={handleNodeDragPointerEnd}
                onEdgesChange={handleCanvasEdgesChange}
                onConnect={handleCanvasConnect}
                onConnectEnd={onConnectEnd}
                isValidConnection={isValidCanvasConnection}
                onReconnect={handleCanvasReconnect}
                onReconnectStart={handleReconnectStart}
                edgesReconnectable={true}
                reconnectRadius={20}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onNodeContextMenu={handleCanvasNodeContextMenu}
                onEdgeContextMenu={handleCanvasEdgeContextMenu}
                onPaneContextMenu={onPaneContextMenu}
                onNodeClick={handleCanvasNodeClick}
                onEdgeClick={handleCanvasEdgeClick}
                onPaneClick={onPaneClick}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                defaultEdgeOptions={defaultEdgeOptions}
                connectionMode={ConnectionMode.Loose}
                onMove={handleMove}
                onMoveEnd={saveViewport}
                fitView={!isJjomMode && nodes.length > 0 && !restoredViewportRef.current}
                fitViewOptions={fitViewOptions}
                // A split's canvas is narrow, so its fit goes below the default floor; 0.5 is that default, spelled out because the store skips an undefined prop (D6).
                minZoom={inCanvasSplit ? 0.05 : 0.5}
                defaultViewport={restoredViewportRef.current ?? { x: 0, y: 0, zoom: 1 }}
                snapToGrid={snapEnabled}
                snapGrid={[16, 16]}
                multiSelectionKeyCode="Shift"
                selectionMode={SelectionMode.Partial}
                panOnDrag={[0, 1]}
                zoomOnScroll={false}
                panOnScroll={false}
                panOnScrollMode={PanOnScrollMode.Free}
                zoomActivationKeyCode="Shift"
                preventScrolling={false}
                zoomOnPinch={true}
                deleteKeyCode={null}
                connectionRadius={40}
                onlyRenderVisibleElements={onlyRenderVisible}
            >
                <svg className="editor-v2__dot-grid" style={{ opacity: gridVisible ? 1 : 0 }}>
                    <defs>
                        <pattern id="dot-grid-pattern" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
                            <circle cx="12" cy="12" r="1"
                                fill="#cbd5e1"
                                fillOpacity={0.55}
                            />
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#dot-grid-pattern)" />
                </svg>
                {/* IR containment hulls (Fase 2b): visual containment for IR graphVertex views */}
                {irContainment.model.containers.size > 0 && (
                    <IRContainmentHulls
                        nodes={irContainment.nodes}
                        model={irContainment.model}
                        names={irContainment.names}
                    />
                )}
                {/* Zoom controls moved to toolbar */}
                {/* Background and mask come from the design-system tokens (--color-minimap-bg,
                    --minimap-mask); React Flow routes both through CSS custom properties, so a
                    var() reaches the paint and the theme swap costs no JS branch. The per-type
                    node colours stay literal on purpose: colouring them by metaclass depends on
                    the IR resolution and is a front of its own. */}
                {minimapVisible && (
                <MiniMap
                    pannable
                    zoomable
                    style={{ position: 'absolute', margin: 0, right: 'calc(var(--jj-canvas-right-inset, 0px) + 16px)', bottom: '16px', borderRadius: '4px', opacity: 0.8 }}
                    nodeStrokeWidth={3}
                    nodeColor={(node) => {
                        if (node.type === 'classNode') return '#0284c7';
                        if (node.type === 'enumNode') return '#7c3aed';
                        if (node.type === 'packageNode') return '#94a3b8';
                        if (node.type === 'objectNode') return '#d97706';
                        return '#e2e8f0';
                    }}
                    bgColor="var(--color-minimap-bg)"
                    maskColor="var(--minimap-mask)"
                />
                )}
            </ReactFlow>

            {/* A preview another view drives (the Refactoring tab, P-2026-10-25-0020) keeps its bar there. */}
            {scriptPreview && !scriptPreview.owner && <PreviewBar preview={scriptPreview} />}

            {pendingConnection && (
                <EdgeTypePopup
                    position={pendingConnection.position}
                    containerRef={editorContainerRef}
                    onSelect={handleEdgeTypeSelected}
                    onCancel={handleEdgeTypeCancelled}
                />
            )}

            {pendingM1Connection && (
                <M1ReferencePopup
                    position={pendingM1Connection.position}
                    containerRef={editorContainerRef}
                    options={pendingM1Connection.compatibleRefs}
                    onSelect={(ref) => handleM1ReferenceSelected(ref)}
                    onCancel={() => setPendingM1Connection(null)}
                    objectEdgeOptions={[
                        ...(pendingM1Connection.objectEdgeMatches ?? []).map((m, i) => ({
                            key: `${m.edgeClass.id}_${i}`,
                            label: `New ${m.edgeClass.name}`,
                        })),
                        ...(pendingM1Connection.linkMatches ?? []).map(o => ({ key: `link:${o.id}`, label: `New ${o.name}` })),
                    ]}
                    onSelectObjectEdge={(key) => {
                        const link = (pendingM1Connection.linkMatches ?? []).find(o => `link:${o.id}` === key);
                        if (link) {
                            setPendingM1Connection(null);
                            runLink(link);
                            return;
                        }
                        const matches = pendingM1Connection.objectEdgeMatches ?? [];
                        const idx = matches.findIndex((m, i) => `${m.edgeClass.id}_${i}` === key);
                        if (idx >= 0) handleObjectEdgeSelected(matches[idx]);
                    }}
                />
            )}

            {pendingContainmentDrop && (
                <M1ReferencePopup
                    position={pendingContainmentDrop.position}
                    containerRef={editorContainerRef}
                    options={pendingContainmentDrop.compatibleRefs}
                    onSelect={(ref) => {
                        const p = pendingContainmentDrop;
                        setPendingContainmentDrop(null);
                        const parentNode = getNodes().find(n => n.id === p.containerNodeId);
                        if (parentNode) performContainmentDrop(parentNode, p.childClass, ref.name, p.flowPosition);
                    }}
                    onCancel={() => setPendingContainmentDrop(null)}
                />
            )}
        </HighlightProvider>
    );

    const palette = (
        <PalettePanel
            editorMode={modeInfo.mode}
            rootableClasses={irPalette.classes}
            irPaletteFallback={irPalette.fallback}
            undeclaredClasses={irPalette.undeclared}
            allClasses={modeInfo.allClasses}
            selectedDObjectId={lastSelectedModelElement ?? null}
            onItemActivate={onPaletteActivate}
            collapsed={!!scriptPreview?.owner || paletteCollapsedBySplit}
            ontoSections={ontoSections}
            onOntoActivate={onOntoActivate}
            onDeclareBinding={advancedMode ? onDeclareBinding : undefined}
            classGroups={classGroups}
            onClassActivate={onClassActivate}
            classPropertyEnabled={classPropertyEnabled}
            ontoPropertyGroup={ontoPropertyGroup}
            ontoPropertyEnabled={ontoPropertyEnabled}
            viewpointName={inCanvasSplit ? (viewpointId ? (LPointerTargetable.fromPointer(viewpointId) as any)?.name : 'Abstract syntax') : undefined}
        />
    );
    // In a split the inactive pane runs no command: its first press only activates it (P-2026-11-08-2045). Wheel events are not guarded, so it can still be looked at.
    const guardPaneEvent = (event: React.SyntheticEvent) => {
        if (!paneEl) return;
        const verdict = paneEventVerdict(DockManager.getCanvasSplit(), paneEl, paneActivationRef.current, { type: event.type, detail: (event.nativeEvent as UIEvent).detail });
        paneActivationRef.current = verdict.activation;
        if (!verdict.consume) return;
        event.stopPropagation();
        // A cancelled pointerdown would suppress the mousedown the verdict counts on; a key keeps its browser default.
        if (event.type !== 'pointerdown' && event.type !== 'keydown') event.preventDefault();
        if (verdict.activate) {
            DockManager.activateCanvasPane(paneEl);
            paneEl.focus({ preventScroll: true });
        }
    };
    const paneGuardProps = {
        onPointerDownCapture: (event: React.PointerEvent) => { markUserInteracted(); guardPaneEvent(event); },
        onKeyDownCapture: (event: React.KeyboardEvent) => { markUserInteracted(); guardPaneEvent(event); },
        onMouseDownCapture: guardPaneEvent,
        onPointerUpCapture: guardPaneEvent,
        onMouseUpCapture: guardPaneEvent,
        onClickCapture: guardPaneEvent,
        onDoubleClickCapture: guardPaneEvent,
        onContextMenuCapture: guardPaneEvent,
        onDragStartCapture: guardPaneEvent,
    };

    // In a split the active pane shows its palette in the first pane's slot, at the window's left edge; the other pane shows none.
    const paletteSlot = inCanvasSplit && canvasSplit.active === paneEl
        ? canvasSplit.panes[0].querySelector<HTMLElement>(':scope > .editor-v2-palette-slot')
        : null;

    return (
        <EditorContext.Provider value={editorContextValue}>
            <div ref={setPaneEl} className={`editor-v2 theme-light notation-${notation}${colorScheme !== 'default' ? ` scheme-${colorScheme}` : ''}${abstractSyntaxLookClasses(colorScheme, nodeStyle, colorSet)}${showEdgeLabels ? ' show-edge-labels' : ''}${showBackground ? '' : ' hide-background'}${highlightModeActive ? ' highlight-mode' : ''}${inCanvasSplit ? ' editor-v2--split-pane' : ''}${inCanvasSplit && canvasSplit.active === paneEl ? ' editor-v2--active-pane' : ''}${paneUnderRail ? '' : ' editor-v2--off-rail'}${paneOffPalette ? ' editor-v2--off-palette' : ''}`} tabIndex={0} onKeyDown={onKeyDown} {...paneGuardProps}>
                <UniquenessProblemSync modelid={modelid} />
                <ConformanceProblemSync modelid={modelid} graphId={graphId} />
                <InstantiationProblemSync modelid={modelid} graphId={graphId} />
                <SimCheckProblemSync modelid={modelid} graphId={graphId} />
                <DcnProblemSync modelid={modelid} graphId={graphId} />
                <ValidationFreshnessSync modelid={modelid} />
                <div className="editor-v2-palette-slot" />
                {inCanvasSplit ? (paletteSlot && createPortal(palette, paletteSlot)) : palette}
                {bindingMetamodel && <OntoBindingModal modelId={bindingMetamodel} onClose={() => setBindingMetamodel(null)} />}
                <div className="editor-v2__main" onPointerDownCapture={activatePane} onFocusCapture={activatePane}>
                    <Toolbar
                        tabId={tabId}
                        commandsDisabled={autoLayoutBusy || (paneEl !== null && paneIsInactive(canvasSplit, paneEl))}
                        snapEnabled={snapEnabled}
                        onToggleSnap={handleToggleSnap}
                        onFitView={handleFitView}
                        onAutoLayout={handleToolbarAutoLayout}
                        onDuplicateSelected={duplicateSelected}
                        onDeleteSelected={deleteSelected}
                        onUndo={handleUndo}
                        onRedo={handleRedo}
                        canUndo={isJjomMode ? dUndoLen > 0 : canUndo}
                        canRedo={isJjomMode ? dRedoLen > 0 : canRedo}
                        notation={notation}
                        onNotationChange={chooseNotation}
                        colorScheme={colorScheme}
                        onColorSchemeChange={chooseColorScheme}
                        showMembers={showMembers}
                        onShowMembersChange={chooseMembersShown}
                        nodeStyle={nodeStyle}
                        onNodeStyleChange={chooseNodeStyle}
                        colorSet={colorSet}
                        onColorSetChange={chooseColorSet}
                        customPalettes={customPalettes}
                        onCreateCustomPalette={handleCreateCustomPalette}
                        onRenamePalette={handleRenameCustomPalette}
                        onDeletePalette={handleDeleteCustomPalette}
                        zoomLevel={activeController ? activeZoomLevel : undefined}
                        onZoomIn={activeController ? handleActiveZoomIn : undefined}
                        onZoomOut={activeController ? handleActiveZoomOut : undefined}
                        onSplitRight={onSplitRight}
                        onResetZoom={activeController ? handleActiveResetZoom : undefined}
                        selectedCount={selectedNodes.length}
                        onAlignLeft={() => withSnapshot(alignLeft)}
                        onAlignCenterV={() => withSnapshot(alignCenterVertical)}
                        onAlignRight={() => withSnapshot(alignRight)}
                        onAlignTop={() => withSnapshot(alignTop)}
                        onAlignCenterH={() => withSnapshot(alignCenterHorizontal)}
                        onAlignBottom={() => withSnapshot(alignBottom)}
                        onDistributeH={() => withSnapshot(distributeHorizontally)}
                        onDistributeV={() => withSnapshot(distributeVertically)}
                        isMetamodel={!isModelMode}
                        modelId={modelid}
                        graphId={graphId}
                        editorMode={editorMode}
                        hasViewpoint={hasViewpoint}
                        onEditorModeChange={onEditorModeChange}
                        highlightModeActive={highlightModeActive}
                        activeHighlightColor={activeHighlightColor}
                        onSelectHighlightColor={setActiveHighlightColor}
                        onClearHighlights={clearHighlights}
                    />
                    {(editorMode === 'classic' && classicSlot) ? (
                        <div
                            className={`editor-classic-only${activeEditorId === 'classic' ? ' is-active-editor' : ''}`}
                            onMouseDownCapture={() => setActive('classic')}
                            onDrop={onClassicDrop}
                            onDragOver={onClassicDragOver}
                        >
                            {classicSlot}
                        </div>
                    ) : (editorMode === 'split' && classicSlot) ? (
                        <div className="editor-split-container">
                            <div
                                className={`editor-split-classic${activeEditorId === 'classic' ? ' is-active-editor' : ''}`}
                                style={{ flex: `0 0 ${splitPercent}%` }}
                                onMouseDownCapture={() => setActive('classic')}
                                onDrop={onClassicDrop}
                                onDragOver={onClassicDragOver}
                            >
                                {classicSlot}
                            </div>
                            <div
                                className="editor-split-divider"
                                onMouseDown={handleDividerMouseDown}
                                role="separator"
                                aria-orientation="vertical"
                                title="Drag to resize"
                            />
                            <div className="editor-split-flow">
                                <div
                                    className={`editor-v2__canvas${activeEditorId === 'flow' ? ' is-active-editor' : ''}`}
                                    ref={editorContainerRef}
                                    style={{ position: 'relative' }}
                                    onMouseDownCapture={() => setActive('flow')}
                                >
                                    <CanvasErrorBoundary>{flowCanvas}</CanvasErrorBoundary>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div
                            className={`editor-v2__canvas${activeEditorId === 'flow' ? ' is-active-editor' : ''}`}
                            ref={editorContainerRef}
                            style={{ position: 'relative' }}
                            onMouseDownCapture={() => setActive('flow')}
                        >
                            <CanvasErrorBoundary>{flowCanvas}</CanvasErrorBoundary>
                        </div>
                    )}

                    {/* Bottom drawer removed — right-side Info panel handles properties */}
                </div>

                {/* PropertiesPanel removed — properties editing handled by dock-based Info panel */}

                {contextMenu && createPortal(
                    <ContextMenu
                        x={contextMenu.x}
                        y={contextMenu.y}
                        items={getContextMenuItems()}
                        onClose={closeContextMenu}
                    />,
                    document.body,
                )}

                {modelid && createPortal(
                    <PolymetricView
                        isOpen={polymetricOpen}
                        onClose={() => setPolymetricOpen(false)}
                        modelId={modelid}
                        modelName={modelInfoData?.name ?? 'Model'}
                        target={isModelMode ? 'model' : 'metamodel'}
                    />,
                    document.body,
                )}

                {modelid && createPortal(
                    <ConfirmDialog
                        isOpen={polymetricGuardOpen}
                        title="Small metamodel"
                        message={`This metamodel has fewer than ${POLYMETRIC_MIN_METACLASSES} metaclasses. The polymetric rendering is not informative at this size.`}
                        confirmText="Open anyway"
                        cancelText="Cancel"
                        variant="info"
                        onConfirm={() => { setPolymetricGuardOpen(false); setPolymetricOpen(true); }}
                        onCancel={() => setPolymetricGuardOpen(false)}
                    />,
                    document.body,
                )}

                {/* Inside the editor, not portaled: a hidden dock tab hides it with its editor (P-2026-09-24-1005). */}
                {/* Gated (R-SIM-97, R-SIM-99): unmounting clears the run of this model (SimulationPanel's cleanup). */}
                {/* S4 (P-2026-12-10-1731, R-LN-7): the pill is execution only, so a metamodel canvas shows none; its roles face
                    is the Semantics layer's card (TextualTab.tsx LanguageTextTab). */}
                {modelid && simPill && isModelMode && <SimulationPanel modelid={modelid} isModelMode={isModelMode} />}
                {/* S4 (R-GEN-45): the Code pill left the canvas; the generators open from the language menu's Output group.
                    CodegenSlot, codePill and the lazy CodePanel stay (check-codegen-lazy clause 3). TODO: cleanup */}

            </div>
        </EditorContext.Provider>
    );
}

/**
 * Editor V2 - Metamodel Editor based on React Flow.
 * Supports Package, Class, Enumeration nodes and Reference edges.
 */
function EditorV2({ modelid, onSwitchEditor, classicSlot, editorMode, hasViewpoint, onEditorModeChange, viewpointId, onViewpointChange, onSplitRight, tabId }: EditorV2Props) {
    return (
        <ReactFlowProvider>
            <EditorV2Inner
                modelid={modelid}
                onSwitchEditor={onSwitchEditor}
                classicSlot={classicSlot}
                editorMode={editorMode}
                hasViewpoint={hasViewpoint}
                onEditorModeChange={onEditorModeChange}
                viewpointId={viewpointId}
                onViewpointChange={onViewpointChange}
                onSplitRight={onSplitRight}
                tabId={tabId}
            />
        </ReactFlowProvider>
    );
}

export default EditorV2;
export { EditorV2 };