import { createContext, ReactNode, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import DockManager from '../DockManager';
import { layoutTabIds } from './modelTabId';
import { forgetTabSplit, getTabSplit, singlePaneSplit, subscribeSplitTabs, type SplitPane } from './splitTabs';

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

function StagePane({ tabId, pane, children }: { tabId: string; pane: SplitPane; children: ReactNode }) {
    const context = useMemo(() => ({ tabId, paneKey: pane.key }), [tabId, pane.key]);
    return (
        <div className="split-stage__pane" data-split-pane-key={pane.key}>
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

    useLayoutEffect(() => { DockManager.refreshCanvasSplit(); }, [split]);
    // After its commit, when rc-dock's layout no longer lists a closed tab; a tab moved between panels stays listed.
    useEffect(() => () => {
        queueMicrotask(() => {
            const dock = DockManager.dock;
            if (dock && !layoutTabIds(dock.getLayout()).includes(tabId)) forgetTabSplit(tabId);
        });
    }, [tabId]);

    return (
        <div className="split-stage" data-split-tab-id={tabId}>
            {split.panes.map(pane => <StagePane key={pane.key} tabId={tabId} pane={pane}>{renderPane(pane)}</StagePane>)}
        </div>
    );
}

export default SplitStage;
