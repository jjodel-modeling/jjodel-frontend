import {DModel, LModel} from '../../../model/logicWrapper';
import {TabData} from 'rc-dock';
import MetamodelTab from './MetamodelTab';
import ModelTab from './ModelTab';
import SplitStage from './SplitStage';
import DocumentationTab from './DocumentationTab';
import InstanceManagerTab from './InstanceManagerTab';
import ScriptTab, { ScriptTabTitle } from './ScriptTab';
import { managerTabId } from './instanceManagerModel';
// Viewpoint editing is handled inline in the right-panel "Viewpoints" tab —
// no dedicated dock tab is created.
// ViewpointEditorPanel files in src/components/panels/viewpoint-editor/ are
// intentionally kept in the codebase (post-release cleanup).
import { ConformanceIndicator } from '../../../model/conformance/ConformanceIndicator';
import './tab-title.scss';

// The content of a model and of a metamodel tab: its panes (multi-tab L6f), each one the tab's editor as it was.
function ModelStage(props: Parameters<typeof ModelTab>[0]) {
    const { modelid, metamodelid, tabId, initialViewpointId } = props;
    return <SplitStage tabId={tabId ?? modelid} modelId={modelid} renderPane={(pane) => <ModelTab modelid={pane.modelId} metamodelid={metamodelid} tabId={tabId} initialViewpointId={pane.content !== undefined ? pane.content : initialViewpointId} />} />;
}

function MetamodelStage({ modelid }: { modelid: string }) {
    return <SplitStage tabId={modelid} modelId={modelid} renderPane={(pane) => <MetamodelTab modelid={pane.modelId} />} />;
}

// CSS-only approach: uses data attribute and ::before pseudo-element
// This avoids React re-rendering issues with rc-dock
class TabDataMaker {
    static metamodel (model: DModel|LModel): TabData {
        return {
            id: model.id,
            title: <div className="tab-title active-on-mouseenter" data-type="metamodel">{model.name}</div>,
            group: 'models',
            closable: true,
            content: <MetamodelStage modelid={model.id} key={model.id} />
        };
    }

    /**
     * @param options A tab beyond the model's first (R-MT-9): its id (`modelTabId.ts`) and the
     * viewpoint it starts on, null for abstract syntax. Omitted, the tab is the model's only one.
     */
    static model(model: DModel|LModel, options?: { tabId?: string; viewpointId?: string | null }): TabData {
        return {
            id: options?.tabId ?? model.id,
            title: <div className="tab-title active-on-mouseenter" data-type="model">{model.name}<ConformanceIndicator modelId={model.id} /></div>,
            group: 'models',
            closable: true,
            content: <ModelStage modelid={model.id} metamodelid={(model.instanceof as any)?.id || model.instanceof} tabId={options?.tabId} initialViewpointId={options?.viewpointId} />
        };
    }

    /**
     * The instance manager of an M1 model — sister surface of `model()`, same
     * subject (Q2), different reading of it.
     *
     * The id is PREFIXED, unlike `metamodel()` and `model()` which use the bare
     * `model.id`. It has to be: `DockManager.open` activates any tab whose id
     * already exists, so an unprefixed manager on a model whose canvas is open
     * would silently raise the canvas instead of opening anything. `doc_`,
     * `jjtl_` and `vp_` are prefixed for the same reason; the spelling lives in
     * `instanceManagerModel.managerTabId` so the prefix has one owner.
     *
     * `data-type="manager"` is read by Dock's `handleLayoutChange`, which hides
     * the floating rail while this tab is active (ratified Q1(b)).
     */
    static instanceManager(model: DModel|LModel): TabData {
        const tabId = managerTabId(model.id);
        return {
            id: tabId,
            title: <div className="tab-title active-on-mouseenter" data-type="manager">{model.name} Instances</div>,
            group: 'models',
            closable: true,
            content: <InstanceManagerTab modelid={model.id} key={tabId} />
        };
    }

    /**
     * The editor of a project script file (S6a, R-JJD-5). Prefixed `jjs_` for the reason given at
     * `instanceManager()`: the entry id must not collide with any other tab id.
     */
    static script(script: { id: string; name: string }): TabData {
        const tabId = `jjs_${script.id}`;
        return {
            id: tabId,
            title: <ScriptTabTitle scriptId={script.id} name={script.name} />,
            group: 'models',
            closable: true,
            content: <ScriptTab scriptId={script.id} key={tabId} />
        };
    }

    // NOTE: TabDataMaker.viewpoint() was removed — viewpoint editing lives in the
    // right-panel "Viewpoints" tab. See DockManager.openViewpoint() which now
    // activates that tab instead of creating a dedicated dock tab.

    static documentation(model?: DModel|LModel): TabData {
        const tabId = model ? `doc_${model.id}` : 'documentation';
        const tabTitle = model ? `${model.name} Docs` : 'Documentation';
        return {
            id: tabId,
            title: <div className="tab-title active-on-mouseenter" data-type="documentation">{tabTitle}</div>,
            group: 'editors',
            closable: true,
            content: <DocumentationTab modelid={model?.id} key={tabId} />
        };
    }
}


export default TabDataMaker;
