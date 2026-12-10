import {useState, useEffect, MouseEventHandler, JSX} from 'react';
import {shallowEqual, useSelector} from 'react-redux';
import {DProject, LProject, LUser, R, U, findEnvironmentConfig, findProfile, visibleTopLevelTypes} from '../../joiner';

import {DashProps} from "./Dashboard";
import Collaborative from "../../components/collaborative/Collaborative";
import {ProjectsApi} from "../../api/persistance";
import { isProjectModified } from '../../common/libraries/projectModified';
import {useLocation, useNavigate, useSearchParams} from "react-router-dom";
import { DevModeLabel } from '../../components/DevModeLabel/DevModeLabel';
import { buildProjectExportJson } from '../../model/megamodelPersistence';
import { getRuntimeMegamodel } from '../../model/megamodelRuntime';
import DockManager from '../../components/abstract/DockManager';
import { syntaxPrimaryOf } from '../../components/abstract/tabs/languageOfTab';
import { createM2 } from './Navbar';
import { JjodelEvents, EnvGenEvents } from '../../events/registry';
import ConfiguratorTab from '../../components/environment/ConfiguratorTab';
import { activeProfileId, isConsumerMode } from '../../components/environment/consumerMode';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { deleteProjectScript, readProjectScripts, renameProjectScript } from '../../components/scripts/scriptFiles';
import { NewRefactoringDialog } from '../../components/scripts/NewRefactoringDialog';
import { SCRIPT_EXTENSION } from '../../components/scripts/projectScripts';
import type { DProjectScript } from '../../joiner/classes';
import { codegenAvailable, generatorEntries, useCodegenEnabled } from '../../codegen/setting';

const SHARE_DISABLED_HINT = 'Only public projects can be shared';

// «New model from text» (R-TXT-23, P-2026-11-02-0045) opens a tab whose module lives in src/codegen/, reached by dynamic
// import only (R-GEN-2, scripts/gates/check-codegen-lazy.ts), under the build flag as Toolbar.tsx's `CODEGEN_BUILD`:
// without `VITE_CODEGEN=true` Vite turns the literal into `undefined === 'true'` and Rollup drops the import.
// @ts-ignore
const CODEGEN_BUILD: boolean = import.meta.env.VITE_CODEGEN === 'true';

function relativeTime(date: number | string | Date): string {
    const d = typeof date === 'number' ? date : (typeof date === 'string' ? new Date(date).getTime() : date.getTime());
    const diff = Date.now() - d;
    const h = Math.floor(diff / 3600000);
    const days = Math.floor(h / 24);
    if (h < 1) return 'now';
    if (h < 24) return `${h}h`;
    if (days < 7) return `${days}d`;
    return `${Math.floor(days / 7)}w`;
}

export type LeftBarProps = {
    user?: LUser;
    active: DashProps['active']; // prende il tipo dal parent-component, così si evita di aggiornare entrambi o avere tipi discordanti.
    projects?: LProject[];
    project?: LProject;

};


type ItemProps = {
    children: string;
    icon?: any;
    action?: string | MouseEventHandler;
    dot?: boolean;
    onClick?: MouseEventHandler;
    active?: boolean;
    // The dashboard page this item leads to is the one shown: active style plus aria-current.
    current?: boolean;
    count?: number;
    muted?: boolean;
    danger?: boolean;
};

const Item = (props: ItemProps) => {
    let action: (e:any)=>any = props.action as any;
    let navigate = useNavigate();
    if (typeof action === 'string') action = (e => R.navigate(`/${props.action}`, navigate));
    let finalaction = (e:any) =>{ props.onClick?.(e); action?.(e); }

    const cls = [
        'item',
        props.dot ? 'red-dot' : '',
        props.active || props.current ? 'active' : '',
        props.muted ? 'item--muted' : '',
        props.danger ? 'item--danger' : '',
    ].filter(Boolean).join(' ');

    return (
        <div onClick={finalaction} className={cls} aria-current={props.current ? 'page' : undefined}>
            {props.icon && props.icon}&nbsp;<span>{props.children}</span>
            {props.count !== undefined && <span className="item-count">{props.count}</span>}
        </div>
    );
}

type MenuProps = {
    children: any;
    title?: string;
    mode?: "collapsable";
};

const Menu = (props: MenuProps) => {
    const [open,setOpen] = useState(true);

    return (
        <div className='menu border-bottom'>
            {/* Only render title section if title exists */}
            {props.title && (
                <div className="menu-header" onClick={props.mode ? () => setOpen(!open) : undefined} style={props.mode ? {cursor: 'pointer'} : {}}>
                    <h1>
                        {props.title}
                    </h1>
                    {props.mode && (
                        <i className={`bi ${open ? 'bi-chevron-down' : 'bi-chevron-right'}`} />
                    )}
                </div>
            )}
            <div>
                {open && props.children}
            </div>
        </div>
    );
}

/** The SCRIPTS list of a project with none, one reference for every render (S6b). */
const NO_SCRIPTS: DProjectScript[] = [];

function LeftBar(props: LeftBarProps): JSX.Element {

    const {active, project} = props;
    let user: LUser = props.user || LUser.getUser();
    const navigate = useNavigate();
    const location = useLocation();

    // Read/write filter from URL to sync with toolbar (no page reload)
    const [searchParams, setSearchParams] = useSearchParams();
    const currentFilter = searchParams.get('filter') || 'all';

    // Mirrors the Catalog filter tabs (Catalog.tsx:179): when already on /allProjects,
    // just setSearchParams — no reload, no remount. When on another page, React Router's
    // navigate() does the URL change without a full reload (unlike R.navigate, which
    // hard-reloads via window.location.reload()). In HashRouter useLocation().pathname
    // returns the route inside the hash, so '/allProjects' matches correctly here —
    // window.location.pathname does not (it's '/' for HashRouter apps).
    const handleFilterChange = (filter: 'all' | 'public' | 'private' | 'collaborative') => {
        if (location.pathname === '/allProjects') {
            const newParams = new URLSearchParams(searchParams);
            if (filter === 'all') newParams.delete('filter');
            else newParams.set('filter', filter);
            setSearchParams(newParams);
        } else {
            const filterParam = filter === 'all' ? '' : `?filter=${filter}`;
            navigate(`/allProjects${filterParam}`);
        }
    };

    const selectProject= (project: LProject) => {
        R.navigate(`/project?id=${project.id}`, true);
        U.resetState();
    };

    const closeProject = () => {
        function doclose(){
            // Disable browser's beforeunload warning BEFORE navigating
            U.disableUnsavedChangesWarning();
            U.isProjectModified = false;
            // Use setTimeout to ensure the bypass flag is set before navigation triggers beforeunload
            setTimeout(() => {
                R.navigate('/allProjects', true);
                Collaborative.disconnect();
                U.resetState();
            }, 0);
        }

        async function saveAndClose() {
            if (project) {
                await ProjectsApi.save(project);
                U.isProjectModified = false;
            }
            // Disable browser's beforeunload warning BEFORE navigating
            U.disableUnsavedChangesWarning();
            doclose();
        }

        // Check for unsaved changes before closing
        if (isProjectModified()) {
            U.dialog2(
                'Unsaved changes',
                'You have unsaved changes. What do you want to do?',
                [
                    { txt: 'Cancel' },
                    { txt: "Don't save", action: doclose as any },
                    { txt: 'Save & Exit', action: saveAndClose as any }
                ]
            );
        } else {
            doclose();
        }
    }

    // "← All projects" reuses the same unsaved-check flow as closeProject
    const handleBackToProjects = closeProject;

    // Rail actions whose UI is owned by ProjectEditor (modals, the metamodel-selection
    // dropdown) are requested by CustomEvent, mirroring the OPEN_MEGAMODEL path below.
    // The tab is activated first because that UI renders inside `project_summary`, which
    // is not necessarily the active tab when the rail is visible (Documentation is).
    const requestFromProjectEditor = (eventName: string) => {
        DockManager.activateProjectSummary();
        window.dispatchEvent(new CustomEvent(eventName));
    };

    const toggleFavorite = async() => {
        await ProjectsApi.favorite(project?.__raw as DProject);
    };
    const exportProject = async() => {
        if(project) {
            await ProjectsApi.save(project);
            U.download(`${project?.name}.jjodel`, JSON.stringify(buildProjectExportJson(project?.__raw as unknown as Record<string, unknown>, project ? getRuntimeMegamodel(project.id) : undefined)));
        }
    }

    // Export Metamodel as .jmm file
    const exportMetamodel = async() => {
        if (!project) {
            U.alert('e', 'Error', 'No project open');
            return;
        }

        const metamodels = project.metamodels || [];
        if (metamodels.length === 0) {
            U.alert('w', 'No Metamodel', 'This project does not contain any metamodels to export.');
            return;
        }

        try {
            // Get the first metamodel (or could let user choose if multiple)
            const metamodel = metamodels[0];

            // Build the .jmm file structure
            const jmmData = {
                format_version: '1.0',
                metadata: {
                    name: metamodel.name || project.name + '-metamodel',
                    version: project.version?.toString() || '1.0.0',
                    author: project.author?.name || 'Unknown',
                    description: project.description || '',
                    exported_at: new Date().toISOString(),
                    source_project: project.id,
                    jjodel_version: '2.0'
                },
                metamodel: metamodel.__raw || metamodel
            };

            // Convert to JSON string (formatted)
            const jsonString = JSON.stringify(jmmData, null, 2);

            // Generate filename
            const filename = `${metamodel.name || project.name}-metamodel.jmm`;

            // Trigger download
            U.download(filename, jsonString);

            // Show success notification
            U.alert('i', 'Exported', `Metamodel exported: ${filename}`);

        } catch (error) {
            console.error('Export metamodel error:', error);
            U.alert('e', 'Export Failed', 'Error exporting metamodel. Please try again.');
        }
    }

    // Check if there are any projects for "Recently Modified" section
    const hasProjects = props.projects && props.projects.length > 0;

    // Collapsed state for project-sidebar sections (local-only)
    const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
    const [showConfigurator, setShowConfigurator] = useState(false);
    const toggleSection = (key: string) =>
        setCollapsedSections(prev => ({ ...prev, [key]: !prev[key] }));

    const openMegamodel = () => {
        window.dispatchEvent(new CustomEvent(JjodelEvents.OPEN_MEGAMODEL));
    };
    // Listener: ProjectEditor, which owns ShareProjectModal.
    const openShareModal = () => {
        requestFromProjectEditor(JjodelEvents.SHARE_PROJECT);
    };
    // ShareProjectModal renders nothing unless the project is public
    // (ShareProjectModal.tsx: `if (project.type !== 'public') return null`), so the rail
    // gates on the same condition rather than firing an event that produces no modal.
    //
    // Read the type from the D-layer instead of the `project` prop: ProjectDashboard
    // (Dashboard.tsx) rebuilds that proxy on render but is not connected to Redux, so it
    // only re-renders on a tab event — flipping the project to public from the visibility
    // badge would otherwise leave this entry greyed out until a tab opens or closes.
    const canShare = useSelector((state: any) =>
        (project?.id ? state?.idlookup?.[project.id]?.type : undefined) === 'public');

    // #157 Fase 3 (A): isConsumerMode() reads the hash live, but this component only re-renders
    // on prop/Redux changes — so adding or removing ?profile= would not toggle the developer
    // surfaces until an unrelated re-render (leaving the rail stuck in the restricted state after
    // the profile is removed). Subscribe to hashchange to re-evaluate on profile add/remove.
    const [, forceHashTick] = useState(0);
    useEffect(() => {
        const onHash = () => forceHashTick((t) => t + 1);
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);

    // #157 Fase 3: consumer (stand-alone) mode when a ?profile= is in the URL — hide the
    // developer surfaces (metamodels, transformations, viewpoints, megamodel, env authoring).
    const consumer = isConsumerMode();

    // #157 R5 — consumer: this column lists the types the profile may see and picks one on the
    // Configurator page, whose own type bar is gone; the page says which type is on screen.
    // Selected as one string so the column re-renders only when the list itself changes.
    const consumerTypesKey: string = useSelector((state: any) => {
        if (!consumer || !project?.id) return '';
        const idl = state?.idlookup;
        return visibleTopLevelTypes(findEnvironmentConfig(idl, project.id), findProfile(idl, activeProfileId()))
            .map((id) => `${id}\u0001${idl?.[id]?.name || id}`).join('\u0002');
    });
    const consumerTypes = consumerTypesKey
        ? consumerTypesKey.split('\u0002').map((row) => { const [id, name] = row.split('\u0001'); return { id, name }; })
        : [];
    // S6b (R-JJD-5): the project's script files. One empty array for "none", so the selector
    // does not hand back a new reference on every store change.
    const pScripts: DProjectScript[] = useSelector((state: any) => {
        const list = readProjectScripts(state);
        return list.length ? list : NO_SCRIPTS;
    });
    const [scriptMenu, setScriptMenu] = useState<{ id: string; x: number; y: number } | null>(null);
    const [renamingScriptId, setRenamingScriptId] = useState<string | null>(null);
    const [scriptRenameValue, setScriptRenameValue] = useState('');
    const [deletingScript, setDeletingScript] = useState<DProjectScript | null>(null);
    const [refactoringDialogOpen, setRefactoringDialogOpen] = useState(false);
    useEffect(() => {
        if (!scriptMenu) return;
        const close = () => setScriptMenu(null);
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
        document.addEventListener('click', close);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('click', close);
            document.removeEventListener('keydown', onKey);
        };
    }, [scriptMenu]);
    const startScriptRename = (sc: DProjectScript) => {
        setScriptMenu(null);
        setRenamingScriptId(sc.id);
        setScriptRenameValue(sc.name.endsWith(SCRIPT_EXTENSION) ? sc.name.slice(0, -SCRIPT_EXTENSION.length) : sc.name);
    };
    const commitScriptRename = () => {
        if (!renamingScriptId) return;
        const sc = pScripts.find(x => x.id === renamingScriptId);
        // An empty name keeps the old one: the pure rename would turn it into `script.jjs`.
        if (sc && scriptRenameValue.trim()) renameProjectScript(sc.id, scriptRenameValue);
        setRenamingScriptId(null);
    };
    const [shownTypeId, setShownTypeId] = useState<string | null>(null);
    useEffect(() => {
        const onShown = (e: Event) => setShownTypeId((e as CustomEvent).detail?.typeId ?? null);
        window.addEventListener(EnvGenEvents.CONFIGURATOR_TYPE_CHANGED, onShown);
        return () => window.removeEventListener(EnvGenEvents.CONFIGURATOR_TYPE_CHANGED, onShown);
    }, []);
    // Before the page announces anything it shows the first type, the page's own default.
    const markedTypeId = shownTypeId ?? consumerTypes[0]?.id ?? null;
    const pickType = (typeId: string) =>
        window.dispatchEvent(new CustomEvent(EnvGenEvents.CONFIGURATOR_SELECT_TYPE, { detail: { typeId } }));

    // An absent target is left out: a pointer no state holds is `undefined` here, and `.id` on it
    // white-paged the project (P-2026-09-30-1540).
    const pMetamodels = (project?.metamodels || []).filter(m => !!m);
    const pModels = (project?.models || []).filter(m => !!m);
    const pViewpoints = project?.viewpoints || [];
    // LProject.transformations is synced by ProjectEditor via SetFieldAction (see ProjectEditor.tsx:169)
    const pTransformations = (((project as any)?.transformations) || []) as Array<{ id: string; name: string }>;

    // R-GEN-42: the GENERATORS section, with the experimental setting on (and the build flag) only, never in
    // consumer mode (R-GEN-23). The keys are read through codegen/setting.ts, the only codegen module this eager
    // file may import; the tab is reached by a dynamic import, so the lazy gate (R-GEN-2) stays green.
    // In Advanced mode only (3.2, P-2026-11-15-1730): Redux `advanced`, which also gates «New model from text».
    const codegenAdvanced = useSelector((state: any) => !!state.advanced) as boolean;
    const codegenOn = codegenAvailable(useCodegenEnabled(), codegenAdvanced);
    const showGenerators = codegenOn && !consumer;
    const generatorBags: unknown[] = useSelector((state: any) =>
        (showGenerators ? pMetamodels.map(m => state?.idlookup?.[m.id]?._state) : []), shallowEqual);
    // R-TXT-92 (P-2026-12-08-2230): which languages have the EBNF as primary artifact, read off the stored record.
    const ebnfPrimary: boolean[] = useSelector((state: any) =>
        (codegenOn ? pMetamodels.map(m => syntaxPrimaryOf(state?.idlookup?.[m.id]?._state?.textSyntax) === 'ebnf') : []), shallowEqual);
    const generatorGroups = showGenerators
        ? pMetamodels.map((m, i) => ({ id: m.id, name: m.name, entries: generatorEntries({ [m.id]: { _state: generatorBags[i] } }, m.id) }))
        : [];
    const [pickingGeneratorMetamodel, setPickingGeneratorMetamodel] = useState(false);
    const openGenerator = (metamodelId: string, metamodelName: string, generatorId: string) => {
        if (CODEGEN_BUILD) void import('../../codegen/ui/openTemplateEditor').then(m => m.openTemplateEditor(metamodelId, metamodelName, null, generatorId));
    };
    const newGenerator = (metamodelId: string) => {
        setPickingGeneratorMetamodel(false);
        if (CODEGEN_BUILD) void import('../../codegen/ui/openTemplateEditor').then(m => m.createGenerator(metamodelId));
    };
    const onNewGeneratorClick = () => {
        if (pMetamodels.length === 1) newGenerator(pMetamodels[0].id);
        else if (pMetamodels.length > 1) setPickingGeneratorMetamodel(p => !p);
    };

    /**
     * `itemAction` is the row's SECOND door: a hover-revealed button that opens a
     * different surface on the same subject, next to the arrow that opens the
     * default one. Optional, so the three sections that have only one door are
     * untouched. Today the only user is Models → instance manager.
     */
    const renderSection = (
        key: string,
        label: string,
        badge: 'M' | 'm' | 'T' | 'V',
        items: Array<{ id: string; name: string; marker?: { icon: string; title: string; onClick: () => void } }>,
        onItemClick: (item: any) => void,
        onNewClick: () => void,
        newLabel: string,
        itemAction?: { icon: string; title: string; onClick: (item: any) => void },
        // A second «New» row (P-2026-12-08-2230): Metamodels → «New EBNF».
        extraNew?: { icon: string; label: string; onClick: () => void },
    ) => {
        const isCollapsed = !!collapsedSections[key];
        return (
            <div className={`psb-section${isCollapsed ? ' collapsed' : ''}`}>
                <div className="psb-section-header" onClick={() => toggleSection(key)}>
                    <span className="psb-section-label">{label}</span>
                    <i className="bi bi-chevron-down psb-chevron" />
                </div>
                <div className="psb-section-body">
                    {items.map(item => (
                        <div
                            key={item.id}
                            className="psb-item"
                            onClick={() => onItemClick(item)}
                            title={item.name}
                        >
                            <span className={`psb-badge psb-badge--${badge}`}>{badge}</span>
                            <span className="psb-item-name">{item.name}</span>
                            {/* R-TXT-92: the language's primary artifact, shown when it is not the metamodel; opens it. */}
                            {item.marker && (
                                <button
                                    type="button"
                                    className="psb-item-action psb-item-action--primary"
                                    title={item.marker.title}
                                    aria-label={item.marker.title}
                                    onClick={(e) => { e.stopPropagation(); item.marker!.onClick(); }}
                                >
                                    <i className={`bi ${item.marker.icon}`} />
                                </button>
                            )}
                            {itemAction && (
                                <button
                                    type="button"
                                    className="psb-item-action"
                                    title={itemAction.title}
                                    aria-label={itemAction.title}
                                    // The row itself opens the canvas; without this the
                                    // click would do both.
                                    onClick={(e) => { e.stopPropagation(); itemAction.onClick(item); }}
                                >
                                    <i className={`bi ${itemAction.icon}`} />
                                </button>
                            )}
                            <i className="bi bi-arrow-right psb-item-arrow" />
                        </div>
                    ))}
                    <div className="psb-new" onClick={onNewClick}>
                        <i className="bi bi-plus" />
                        <span>{newLabel}</span>
                    </div>
                    {extraNew && (
                        <div className="psb-new" onClick={extraNew.onClick}>
                            <i className={`bi ${extraNew.icon}`} />
                            <span>{extraNew.label}</span>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    /**
     * SCRIPTS (S6b): the markup of `renderSection`, plus what a script row needs and the other
     * rows do not: a context menu with Rename and Delete, and an inline rename field.
     */
    const renderScriptsSection = () => {
        const isCollapsed = !!collapsedSections['scripts'];
        const menuScript = scriptMenu ? pScripts.find(x => x.id === scriptMenu.id) : undefined;
        return (
            <div className={`psb-section${isCollapsed ? ' collapsed' : ''}`} data-psb-section="scripts">
                <div className="psb-section-header" onClick={() => toggleSection('scripts')}>
                    <span className="psb-section-label">Refactorings</span>
                    <i className="bi bi-chevron-down psb-chevron" />
                </div>
                <div className="psb-section-body">
                    {pScripts.map(sc => (
                        <div
                            key={sc.id}
                            className="psb-item"
                            data-script-id={sc.id}
                            onClick={() => { if (renamingScriptId !== sc.id) DockManager.openScript(sc.id); }}
                            onContextMenu={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                const menuW = 160, menuH = 80;
                                setScriptMenu({
                                    id: sc.id,
                                    x: Math.min(e.clientX, window.innerWidth - menuW - 8),
                                    y: Math.min(e.clientY, window.innerHeight - menuH - 8),
                                });
                            }}
                            title={sc.name}
                        >
                            <span className="psb-badge psb-badge--S">R</span>
                            {renamingScriptId === sc.id ? (
                                <input
                                    className="psb-rename-input"
                                    autoFocus
                                    value={scriptRenameValue}
                                    aria-label="Refactoring name"
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) => setScriptRenameValue(e.target.value)}
                                    onBlur={commitScriptRename}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') commitScriptRename();
                                        else if (e.key === 'Escape') setRenamingScriptId(null);
                                    }}
                                />
                            ) : (
                                <span className="psb-item-name">{sc.name}</span>
                            )}
                            <i className="bi bi-arrow-right psb-item-arrow" />
                        </div>
                    ))}
                    {/* R-JJD-14: the same dialog as the «+» artifact menu, which asks the target level. */}
                    <div className="psb-new" onClick={() => setRefactoringDialogOpen(true)}>
                        <i className="bi bi-plus" />
                        <span>New refactoring</span>
                    </div>
                </div>
                {scriptMenu && menuScript && (
                    <div
                        className="tree-node__context-menu psb-script-menu"
                        style={{ position: 'fixed', top: scriptMenu.y, left: scriptMenu.x, zIndex: 9999 }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="tree-node__context-item" onClick={() => startScriptRename(menuScript)}>
                            <i className="bi bi-pencil" />
                            <span>Rename</span>
                        </div>
                        <div className="tree-node__context-item" onClick={() => { setScriptMenu(null); setDeletingScript(menuScript); }}>
                            <i className="bi bi-trash3" />
                            <span>Delete</span>
                        </div>
                    </div>
                )}
                <ConfirmDialog
                    isOpen={!!deletingScript}
                    title="Delete refactoring"
                    message={`Delete "${deletingScript?.name ?? ''}"? This cannot be undone.`}
                    confirmText="Delete"
                    variant="danger"
                    onConfirm={() => { if (deletingScript) deleteProjectScript(deletingScript.id); setDeletingScript(null); }}
                    onCancel={() => setDeletingScript(null)}
                />
                <NewRefactoringDialog isOpen={refactoringDialogOpen} onClose={() => setRefactoringDialogOpen(false)} />
            </div>
        );
    };

    const isProjectActionsCollapsed = !!collapsedSections['project'];

    return(<>
        {/* Dev Mode Label */}
        <DevModeLabel componentId="T2.3" position="top-left" />

        {active === 'Project' ?
            <div className={'leftbar leftbar--project'}>
                {/* Back to all projects — with unsaved check. Not in consumer (R5, decision of
                    2026-10-01): it leads to the developer's catalogue; «My models» comes with F4b. */}
                {!consumer && <div className="psb-back" onClick={handleBackToProjects}>
                    <i className="bi bi-chevron-left" />
                    <span>All projects</span>
                </div>}

                {/* Project Megamodel — single entry (listener in ProjectEditor.tsx:360) */}
                {!consumer && <div className="psb-megamodel" onClick={openMegamodel} title="Project Megamodel">
                    <i className="bi bi-diagram-3" />
                    <span className="psb-item-name">{project?.name || 'Project Megamodel'}</span>
                    <i className="bi bi-arrow-right psb-item-arrow" />
                </div>}

                {!consumer && renderSection(
                    'metamodels', 'Metamodels', 'M',
                    pMetamodels.map((m, i) => ({
                        id: m.id, name: m.name,
                        ...(ebnfPrimary[i] ? { marker: {
                            icon: 'bi-braces', title: 'Primary artifact: EBNF. Open the EBNF',
                            onClick: () => { if (CODEGEN_BUILD) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openEbnfTab(m.id)); },
                        } } : {}),
                    })),
                    (m) => { const lm = pMetamodels.find(x => x.id === m.id); if (lm) DockManager.open2(lm); },
                    () => { if (project) createM2(project); },
                    'New metamodel',
                    codegenOn ? {
                        icon: 'bi-file-earmark-plus',
                        title: 'New model from text',
                        onClick: (m) => {
                            if (CODEGEN_BUILD) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openNewModelTab(m.id));
                        },
                    } : undefined,
                    codegenOn ? {
                        icon: 'bi-braces',
                        label: 'New EBNF',
                        onClick: () => { if (CODEGEN_BUILD) void import('../../codegen/textual/ui/openTextualTab').then(t => t.newEbnfLanguage()); },
                    } : undefined,
                )}

                {/* #157 R5 — consumer: the types of the profile, in place of the models. */}
                {consumer && (
                    <div className={`psb-section${collapsedSections['types'] ? ' collapsed' : ''}`}>
                        <div className="psb-section-header" onClick={() => toggleSection('types')}>
                            <span className="psb-section-label">Types</span>
                            <i className="bi bi-chevron-down psb-chevron" />
                        </div>
                        <div className="psb-section-body">
                            {consumerTypes.map(t => (
                                <div
                                    key={t.id}
                                    className={`psb-item${markedTypeId === t.id ? ' active' : ''}`}
                                    onClick={() => pickType(t.id)}
                                    title={t.name}
                                >
                                    <span className="psb-item-name">{t.name}</span>
                                    <i className="bi bi-arrow-right psb-item-arrow" />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {!consumer && renderSection(
                    'models', 'Models', 'm',
                    pModels.map(m => ({ id: m.id, name: m.name })),
                    (m) => { const lm = pModels.find(x => x.id === m.id); if (lm) DockManager.open2(lm); },
                    () => requestFromProjectEditor(JjodelEvents.CREATE_MODEL),
                    'New model',
                    // Second door onto the model the row already opens: same subject,
                    // catalogue instead of diagram. Here rather than in a context menu
                    // because this row IS where a model is opened today, and putting
                    // the sister surface anywhere else would make the two look
                    // unrelated. Models only — an M2 has no instances.
                    {
                        icon: 'bi-table',
                        title: 'Open instance manager',
                        onClick: (m) => { const lm = pModels.find(x => x.id === m.id); if (lm) DockManager.openManager(lm); },
                    },
                )}

                {!consumer && renderSection(
                    'transformations', 'Transforms', 'T',
                    pTransformations.map(t => ({ id: t.id, name: t.name })),
                    // Opening a transformation needs source/target metamodels + the execute
                    // callback, all of which live in ProjectEditor: ask it to run its own
                    // handleOpenTransformation, the same path the Tree View entries use.
                    // No tab activation here — the handler opens (and activates) its own
                    // jjtl_* tab, so forcing the summary first would only flash it.
                    (t) => window.dispatchEvent(new CustomEvent(JjodelEvents.OPEN_TRANSFORMATION, { detail: { id: t.id } })),
                    () => requestFromProjectEditor(JjodelEvents.OPEN_NEW_TRANSFORMATION_DIALOG),
                    'New transform',
                )}

                {showGenerators && (
                    <div className={`psb-section psb-section--generators${collapsedSections['generators'] ? ' collapsed' : ''}`}>
                        <div className="psb-section-header" onClick={() => toggleSection('generators')}>
                            <span className="psb-section-label">Generators</span>
                            <i className="bi bi-chevron-down psb-chevron" />
                        </div>
                        <div className="psb-section-body">
                            {generatorGroups.map(g => (
                                <div key={g.id} className="psb-generator-group" data-metamodel={g.id}>
                                    {generatorGroups.length > 1 && g.entries.length > 0 && (
                                        <div className="psb-group" title={g.name}>{g.name}</div>
                                    )}
                                    {g.entries.map(e => (
                                        <div
                                            key={e.id}
                                            className="psb-item"
                                            data-generator={e.id}
                                            onClick={() => openGenerator(g.id, g.name, e.id)}
                                            title={e.name}
                                        >
                                            <span className="psb-badge psb-badge--G">G</span>
                                            <span className="psb-item-name">{e.name}</span>
                                            <i className="bi bi-arrow-right psb-item-arrow" />
                                        </div>
                                    ))}
                                </div>
                            ))}
                            {pMetamodels.length > 0 && (
                                <div className="psb-new" onClick={onNewGeneratorClick}>
                                    <i className="bi bi-plus" />
                                    <span>New generator</span>
                                </div>
                            )}
                            {/* More than one metamodel: «New generator» asks which one first. */}
                            {pickingGeneratorMetamodel && pMetamodels.length > 1 && pMetamodels.map(m => (
                                <div
                                    key={m.id}
                                    className="psb-item psb-generator-pick"
                                    onClick={() => newGenerator(m.id)}
                                    title={`New generator on ${m.name}`}
                                >
                                    <span className="psb-badge psb-badge--M">M</span>
                                    <span className="psb-item-name">{m.name}</span>
                                    <i className="bi bi-arrow-right psb-item-arrow" />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {!consumer && renderScriptsSection()}

                {!consumer && renderSection(
                    'viewpoints', 'Viewpoints', 'V',
                    pViewpoints.map(v => ({ id: v.id, name: v.name })),
                    (v) => { const lv = pViewpoints.find(x => x.id === v.id); if (lv) DockManager.openViewpoint(lv); },
                    () => requestFromProjectEditor(JjodelEvents.CREATE_VIEWPOINT),
                    'New viewpoint',
                )}

                {/* Project actions — collapsable, pushed to bottom by auto margin */}
                <div className={`psb-section psb-section--actions${isProjectActionsCollapsed ? ' collapsed' : ''}`}>
                    <div className="psb-section-header" onClick={() => toggleSection('project')}>
                        <span className="psb-section-label">Project</span>
                        <i className="bi bi-chevron-down psb-chevron" />
                    </div>
                    <div className="psb-section-body">
                        <div className="psb-action" onClick={exportProject}>
                            <i className="bi bi-download" />
                            <span>Download</span>
                        </div>
                        <div className="psb-action" onClick={toggleFavorite}>
                            <i className={`bi ${project?.isFavorite ? 'bi-star-fill' : 'bi-star'}`} />
                            <span>{project?.isFavorite ? 'Remove from favorites' : 'Add to favorites'}</span>
                        </div>
                        <div
                            className={`psb-action${canShare ? '' : ' psb-action--disabled'}`}
                            onClick={canShare ? openShareModal : undefined}
                            title={canShare ? undefined : SHARE_DISABLED_HINT}
                        >
                            <i className="bi bi-share" />
                            <span>Share</span>
                        </div>
                        {/* In consumer the Configurator is the page itself (R5). */}
                        {!consumer && <div className="psb-action" onClick={() => setShowConfigurator(true)}>
                            <i className="bi bi-grid-1x2" />
                            <span>Open Configurator</span>
                        </div>}
                        {!consumer && <div className="psb-action" onClick={() => window.dispatchEvent(new CustomEvent(EnvGenEvents.OPEN_WIZARD))}>
                            <i className="bi bi-shield-lock" />
                            <span>Configure environment</span>
                        </div>}
                        <div className="psb-action psb-action--danger" onClick={closeProject}>
                            <i className="bi bi-x-circle" />
                            <span>Close project</span>
                        </div>
                    </div>
                </div>
                {!consumer && <ConfiguratorTab open={showConfigurator} onClose={() => setShowConfigurator(false)} />}
            </div>
            :
            <div className={'leftbar'}>

                {user && user.email === 'admin@gmail.it' && <Menu title={'Administration'} mode={'collapsable'}>
                    <Item action={'usersInfo'} icon={<i className="bi bi-people" />}>Users</Item>
                    <Item action={'projectsInfo'} icon={<i className="bi bi-folder" />}>Projects</Item>
                    <Item action={'news'} icon={<i className="bi bi-newspaper" />}>News</Item>
                </Menu>}

                {/* Main Navigation - Workspace */}
                <Menu>
                    <Item action={'allProjects'} icon={<i className="bi bi-folder" />} current={active === 'All' && currentFilter === 'all'}>All projects</Item>
                </Menu>

                {/* Filters Section - Quick access to filtered views (synced with toolbar); not on Templates (handoff §2.4) */}
                {active !== 'Templates' && <Menu title={'Filters'} mode={'collapsable'}>
                    <Item
                        action={() => handleFilterChange('private')}
                        icon={<i className="bi bi-lock" />}
                        active={currentFilter === 'private'}
                    >Private</Item>
                    <Item
                        action={() => handleFilterChange('public')}
                        icon={<i className="bi bi-globe" />}
                        active={currentFilter === 'public'}
                    >Public</Item>
                    <Item
                        action={() => handleFilterChange('collaborative')}
                        icon={<i className="bi bi-people" />}
                        active={currentFilter === 'collaborative'}
                    >Collaborative</Item>
                </Menu>}

                {/* Favorites Section */}
                <Menu title={'Favorites'} mode={'collapsable'}>
                    {props.projects && props.projects.filter(p => p.isFavorite).length > 0 ? (
                        props.projects
                            .filter(p => p.isFavorite)
                            .map(p => <Item key={p.id} icon={<i className="bi bi-file-earmark" />} action={e => selectProject(p)}>{p.name}</Item>)
                    ) : (
                        <div className="sidebar-empty-text">No favorites yet</div>
                    )}
                </Menu>

                {/* Browse Section - Templates & Explore (moved from navbar tabs) */}
                <Menu title={'Browse'} mode={'collapsable'}>
                    <Item action={'templates'} icon={<i className="bi bi-grid-3x3-gap" />} current={active === 'Templates'}>Templates</Item>
                    <Item action={'explore'} icon={<i className="bi bi-compass" />} current={active === 'Explore'}>Explore</Item>
                </Menu>

                {/* Recently Modified - ONLY show if projects exist */}
                {hasProjects && props.projects &&
                    <Menu title={"Recently Modified"} mode={'collapsable'}>
                        {[...props.projects]
                            .sort((a,b) => (b.lastModified > a.lastModified) ?  1 : -1)
                            .slice(0,5)
                            .map(p => (
                                <div key={p.id} className="recmod-item" onClick={() => selectProject(p)}>
                                    <div className="recmod-left">
                                        <span className={`recmod-dot${p.isFavorite ? ' recmod-dot--favorite' : ''}`} />
                                        <span className="recmod-name">{p.name}</span>
                                    </div>
                                    <span className="recmod-time">{relativeTime(p.lastModified)}</span>
                                </div>
                            ))}
                    </Menu>
                }

                {/* Resources Section */}
                <Menu title={'Resources'} mode={'collapsable'}>
                    <Item
                        action={() => window.open('https://docs.jjodel.io/user-guide/dashboard/', '_blank')}
                        icon={<i className="bi bi-book" />}
                    >Documentation</Item>
                    <Item
                        action={() => window.open('https://docs.jjodel.io/getting-started/', '_blank')}
                        icon={<i className="bi bi-mortarboard" />}
                    >Tutorials</Item>
                    <Item
                        action={() => window.open('https://docs.jjodel.io/reference/jjom-api/', '_blank')}
                        icon={<i className="bi bi-code-square" />}
                    >API Reference</Item>
                    <Item
                        action={() => window.open('https://github.com/jjodel-modeling/repositories', '_blank')}
                        icon={<i className="bi bi-github" />}
                    >GitHub</Item>
                </Menu>

            </div>
        }

    </>)
}

export {LeftBar};
