import { createContext, CSSProperties, Fragment, PointerEvent as ReactPointerEvent, ReactNode, useMemo, useState, useSyncExternalStore } from 'react';
import { getTabSplit, resizeTabSplit, singlePaneSplit, subscribeSplitTabs, type SplitPane } from './splitTabs';

export interface SplitPaneContextValue {
    readonly tabId: string;
    readonly paneKey: string;
}

/** The pane an editor is mounted in; null outside a `SplitStage`. */
export const SplitPaneContext = createContext<SplitPaneContextValue | null>(null);

export interface SplitStageProps {
    tabId: string;
    modelId: string;
    renderPane: (pane: SplitPane) => ReactNode;
}

const DIVIDER_WIDTH = 6;

function StagePane({ tabId, pane, style, children }: { tabId: string; pane: SplitPane; style?: CSSProperties; children: ReactNode }) {
    const context = useMemo(() => ({ tabId, paneKey: pane.key }), [tabId, pane.key]);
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
    const [fallback] = useState(() => singlePaneSplit(modelId));
    const split = useSyncExternalStore(subscribeSplitTabs, () => getTabSplit(tabId)) ?? fallback;

    const two = split.panes.length > 1;
    // The panes share what the rail leaves (the stage's padding), as its share of the width says.
    const dragDivider = (event: ReactPointerEvent<HTMLDivElement>) => {
        const divider = event.currentTarget;
        if (!divider.hasPointerCapture(event.pointerId)) return;
        const stage = divider.parentElement as HTMLElement;
        const box = stage.getBoundingClientRect();
        const shared = box.width - parseFloat(getComputedStyle(stage).paddingRight) - DIVIDER_WIDTH;
        resizeTabSplit(tabId, (event.clientX - box.left - DIVIDER_WIDTH / 2) / shared);
    };

    return (
        <div className={`split-stage${two ? ' split-stage--two' : ''}`} data-split-tab-id={tabId}>
            {split.panes.map((pane, index) => (
                <Fragment key={pane.key}>
                    {index === 1 && (
                        <div
                            className="split-stage__divider"
                            role="separator"
                            aria-orientation="vertical"
                            onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); }}
                            onPointerMove={dragDivider}
                        />
                    )}
                    <StagePane tabId={tabId} pane={pane} style={two ? { flex: `${index === 0 ? split.ratio : 1 - split.ratio} 1 0` } : undefined}>
                        {renderPane(pane)}
                    </StagePane>
                </Fragment>
            ))}
        </div>
    );
}

export default SplitStage;
