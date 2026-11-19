import { createContext, CSSProperties, Fragment, PointerEvent as ReactPointerEvent, ReactNode, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
    fitTabSplit, getTabSplit, MIN_PANE_WIDTH, PANE_DIVIDER_WIDTH, paneWeights, resizeTabPanes, restoreTabSplit, roomForPane,
    singlePaneSplit, subscribeSplitTabs, type SplitPane,
} from './splitTabs';

export interface SplitPaneContextValue {
    readonly tabId: string;
    readonly paneKey: string;
    /** False when the tab has no room for one more pane (R-MT-28, 280 px); undefined outside a measured stage. */
    readonly canSplit?: boolean;
}

/** The pane an editor is mounted in; null outside a `SplitStage`. */
export const SplitPaneContext = createContext<SplitPaneContextValue | null>(null);

export interface SplitStageProps {
    tabId: string;
    modelId: string;
    renderPane: (pane: SplitPane) => ReactNode;
}

const DIVIDER_WIDTH = PANE_DIVIDER_WIDTH;

/** The width the tab's panes share, the rail's column left out whether or not the tab is split. */
function rowWidthOf(stage: HTMLElement): number {
    const rail = parseFloat(getComputedStyle(document.body).getPropertyValue('--jj-rail-width')) || 0;
    return Math.max(0, Math.round(stage.getBoundingClientRect().width - rail));
}

function StagePane({ tabId, pane, canSplit, style, children }: { tabId: string; pane: SplitPane; canSplit: boolean; style?: CSSProperties; children: ReactNode }) {
    const context = useMemo(() => ({ tabId, paneKey: pane.key, canSplit }), [tabId, pane.key, canSplit]);
    return (
        <div className="split-stage__pane" data-split-pane-key={pane.key} style={style}>
            <div className="split-stage__content">
                <SplitPaneContext.Provider value={context}>{children}</SplitPaneContext.Provider>
            </div>
        </div>
    );
}

/**
 * The content of a model or metamodel tab (multi-tab L6f, P-2026-11-08-2235): its panes, always through the same keyed
 * list, so a toggle never remounts the canvas that stays. One pane fills the tab, as the canvas did.
 */
export function SplitStage({ tabId, modelId, renderPane }: SplitStageProps) {
    // The tab's split in memory, else the one kept across reloads (R-MT-28), seeded before the panes mount.
    const [restored] = useState(() => { const held = getTabSplit(tabId); return held ? undefined : restoreTabSplit(tabId); });
    const [fallback] = useState(() => singlePaneSplit(modelId));
    const split = useSyncExternalStore(subscribeSplitTabs, () => getTabSplit(tabId)) ?? fallback;

    // The pane row's width, for the 280 px rule (R-MT-28): the stage's own size, and the rail's, published on <body>.
    const stageRef = useRef<HTMLDivElement | null>(null);
    const [rowWidth, setRowWidth] = useState(0);
    useLayoutEffect(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const measure = () => setRowWidth(rowWidthOf(stage));
        measure();
        const resize = new ResizeObserver(measure);
        resize.observe(stage);
        const rail = new MutationObserver(measure);
        rail.observe(document.body, { attributes: true, attributeFilter: ['style'] });
        return () => { resize.disconnect(); rail.disconnect(); };
    }, []);
    // A restored split narrower than the minimum at this window is clamped once, proportionally, dropping no pane (Q9).
    const fittedRef = useRef(restored === undefined);
    useLayoutEffect(() => {
        if (fittedRef.current || rowWidth <= 0) return;
        fittedRef.current = true;
        const shared = rowWidth - (split.panes.length - 1) * DIVIDER_WIDTH;
        if (shared > 0) fitTabSplit(tabId, MIN_PANE_WIDTH / shared);
    }, [rowWidth]);

    const two = split.panes.length > 1;
    const canSplit = roomForPane(rowWidth, split.panes.length);
    const weights = paneWeights(split);
    // The divider before pane `index` moves only that pane and the one at its left; the panes share what the rail leaves
    // (the stage's padding) less the dividers, and none goes below the minimum.
    const dragDivider = (event: ReactPointerEvent<HTMLDivElement>, index: number) => {
        const divider = event.currentTarget;
        if (!divider.hasPointerCapture(event.pointerId)) return;
        const stage = divider.parentElement as HTMLElement;
        const left = (divider.previousElementSibling as HTMLElement).getBoundingClientRect().left;
        const shared = stage.getBoundingClientRect().width - parseFloat(getComputedStyle(stage).paddingRight) - (split.panes.length - 1) * DIVIDER_WIDTH;
        if (shared <= 0) return;
        resizeTabPanes(tabId, index, (event.clientX - left - DIVIDER_WIDTH / 2) / shared, MIN_PANE_WIDTH / shared);
    };

    return (
        <div ref={stageRef} className={`split-stage${two ? ' split-stage--two' : ''}`} data-split-tab-id={tabId}>
            {split.panes.map((pane, index) => (
                <Fragment key={pane.key}>
                    {index >= 1 && (
                        <div
                            className="split-stage__divider"
                            role="separator"
                            aria-orientation="vertical"
                            onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); }}
                            onPointerMove={(event) => dragDivider(event, index)}
                        />
                    )}
                    <StagePane tabId={tabId} pane={pane} canSplit={canSplit} style={two ? { flex: `${weights[index]} 1 0` } : undefined}>
                        {renderPane(pane)}
                    </StagePane>
                </Fragment>
            ))}
        </div>
    );
}

export default SplitStage;
