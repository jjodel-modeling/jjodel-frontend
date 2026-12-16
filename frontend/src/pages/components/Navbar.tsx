import './style.scss';
import './navbar.scss';
import jjodelLogo from '../../static/img/logo-light-150.png';
import {
    Dictionary,
    DModel,
    DProject,
    DState,
    DUser,
    Input,
    Keystrokes,
    L,
    LGraph,
    LModel,
    LPackage,
    LProject,
    LUser,
    Selectors,
    SetRootFieldAction,
    TRANSACTION,
    store,
    U,
    R,
    Pointer, Pointers, Log,
    UndoAction,
    RedoAction,
    GraphPoint
} from '../../joiner';

import {icon} from '../components/icons/Icons';
import {useNavigate} from 'react-router-dom';

import React, {Component, Dispatch, ReactElement, ReactNode, useState, useEffect, useMemo, useCallback, useRef} from 'react';
import ReactDOM from 'react-dom';
import {FakeStateProps} from '../../joiner/types';
import {connect, useSelector} from 'react-redux';
import {AuthApi, ProjectsApi} from '../../api/persistance';
import DockManager from "../../components/abstract/DockManager";
import { MANAGER_TAB_PREFIX, modelIdOfManagerTab } from '../../components/abstract/tabs/instanceManagerModel';
import { modelOfTabId } from '../../components/abstract/tabs/modelTabId';
import { activeTabId, modelGroups, SUMMARY_TAB_ID } from '../../components/abstract/tabs/dockGroups';
import { colorChoices, showMembersChoice, styleChoices, syntaxChoices, useCanvasViewOf } from '../../components/editor-v2/canvasViewChoices';
import type { ViewChoice } from '../../components/editor-v2/canvasViewChoices';

import {Item, Menu, UserHeader} from '../components/menu/Menu';

import Collaborative from "../../components/collaborative/Collaborative";
import { isProjectModified } from '../../common/libraries/projectModified';
import { saveProjectWithFeedback } from '../../common/libraries/saveProject';
import { AboutDialog, AboutDialogController } from './about/AboutDialog';
import {Undoredocomponent} from "../../components/topbar/undoredocomponent";
import {LastSavedIndicator} from "../../components/topbar/LastSavedIndicator";
import {BEGIN, CollabRefreshAction, COMMIT, END} from "../../redux/action/action";
import {Tooltip} from "../../components/forEndUser/Tooltip";
import {VersionFixer} from "../../redux/VersionFixer";
import ActivityLogger from '../../services/ActivityLogger';
import { ActivityType } from '../../types/activity';
import { LayoutMode, getSavedLayoutMode, saveLayoutMode, getInitialPanelWidth } from '../../components/abstract/Dock';
import { isProjectOverviewPage } from '../../utils/navigationUtils';
import { formatShortcutPills, getRedoShortcutPills, SHORTCUTS, matchesShortcut, detectCurrentContext, matchesZoomIn, matchesZoomOut, matchesZoomReset, isMac, isOwnUndoKey } from '../../utils/keyboardShortcuts';
import { AdvancedModeTutorial, shouldShowAdvancedModeTutorial } from '../../components/AdvancedModeTutorial';
import { M2AnalyticsModal, M2AnalyticsData } from '../../components/M2AnalyticsModal';
import { ShortcutsReference } from '../../components/ShortcutsReference';
import { useGlobalDrawer } from '../../contexts/GlobalDrawerContext';
import { useSettingsModal } from '../../contexts/SettingsModalContext';
import { buildProjectExportJson } from '../../model/megamodelPersistence';
import { getRuntimeMegamodel } from '../../model/megamodelRuntime';
import { useAvatar } from '../../hooks/useAvatar';
import { isAdvancedMode } from '../../hooks/useInterfaceMode';
import { AVATAR_COLORS, AVATAR_ICONS } from '../../constants/avatarConfig';
import { JjodelEvents, EnvGenEvents } from '../../events/registry';
import { isConsumerMode } from '../../components/environment/consumerMode';
import { NewRefactoringDialog } from '../../components/scripts/NewRefactoringDialog';
import RunRefactoringMenu from '../../components/scripts/RunRefactoringMenu';
import { projectRefactoringsFor, projectTargetCandidates, runScriptOnModel } from '../../components/scripts/scriptFiles';
import { refactoringChoice, toolsRefactoringEntry } from '../../components/scripts/projectScripts';
import { DOCUMENT_TYPES, DocumentTypeEntry } from '../../constants/documentTypes';
import { ebnfImportEntryBlocker, useCodegenEnabled } from '../../codegen/setting';

// Tools › «Import from EBNF» (P-2026-12-04-1640) opens a dialog whose module lives in src/codegen/, reached by dynamic
// import only (R-GEN-2), under the build flag as LeftBar.tsx's `CODEGEN_BUILD`.
// @ts-ignore
const CODEGEN_BUILD: boolean = import.meta.env.VITE_CODEGEN === 'true';


let windoww = window as any;

export function createM2(project: LProject, name0?: string) {
    let name = name0 || 'metamodel_' + 1;
    let names: string[] = Selectors.getAllMetamodels().map(m => m.name);
    name = U.increaseEndingNumber(name, false, false, newName => names.indexOf(newName) >= 0);
    const dModel = DModel.new(name, undefined, true);
    const lModel: LModel = LModel.fromD(dModel);
    project.metamodels = [...project.metamodels, lModel];
    project.graphs = [...project.graphs, lModel.node as LGraph];
    const dPackage = lModel.addChild('package');
    const lPackage: LPackage = LPackage.fromD(dPackage);
    lPackage.name = 'default';
    // Use open2() so EDITOR_TYPE_CHANGE dispatches and Dashboard hides the LeftBar.
    DockManager.open2(lModel);

    // Log activity
    ActivityLogger.log({
        type: ActivityType.METAMODEL_CREATED,
        projectId: project.id,
        projectName: project.name || 'Unnamed Project',
        entityId: dModel.id,
        entityName: name,
    });
}

/** `open` (#157, 2026-10-01): false creates the model without opening its editor. The
 *  Configurator's «Create model» needs it: opening the editor hides the LeftBar, which hosts
 *  the Configurator, so the overlay closed under the user (measured by probe). Default true:
 *  every menu path is unchanged.
 *  `name0` (P-2026-10-19-1618): the name typed in the New model dialog. Kept when unique among
 *  `metamodel.models`, otherwise the same ending-number rule as the auto name applies to it;
 *  `DModel.new` then makes it unique among every model and metamodel (` (n)`, nameLookup.ts). */
export function createM1(project: LProject, metamodel: LModel, open: boolean = true, name0?: string): LModel {
    let name = (name0 && name0.trim()) || 'model_' + 1;
    let modelNames: (string)[] = metamodel.models.map(m => m.name);
    name = U.increaseEndingNumber(name, false, false, newName => modelNames.indexOf(newName) >= 0);
    const dModel: DModel = DModel.new(name, metamodel.id, false, true);
    const lModel: LModel = LModel.fromD(dModel);
    project.models = [...project.models, lModel];
    project.graphs = [...project.graphs, lModel.node as LGraph];
    // Use open2() so EDITOR_TYPE_CHANGE dispatches and Dashboard hides the LeftBar.
    if (open) DockManager.open2(lModel);

    // Log activity
    ActivityLogger.log({
        type: ActivityType.MODEL_CREATED,
        projectId: project.id,
        projectName: project.name || 'Unnamed Project',
        entityId: dModel.id,
        entityName: name,
    });
    // The created model (P-2026-11-02-0045): «New model from text» writes its objects into it.
    return lModel;
}
interface NewDocumentButtonProps {
    project: LProject;
    metamodels: LModel[];
}
// The glyphs of the badge icons, as bootstrap-icons draws them (`bi-table`, `bi-file-earmark-text`):
// the badge is a pseudo-element of rc-dock's tab, so it takes the character, not the class.
const BADGE_GLYPHS: Record<string, string> = { 'bi-table': '\uF5AA', 'bi-file-earmark-text': '\uF38B' };

const setOrDrop = (el: Element, name: string, value: string | null | undefined): void => {
    if (value === null || value === undefined || value === '') { if (el.hasAttribute(name)) el.removeAttribute(name); }
    else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
};

/**
 * Writes on rc-dock's tab of a group strip (multi-tab lane 2b, R-MT-30) what the app bar tab showed: the kind and
 * the id (`data-jj-kind`, `data-jj-tab-id`, read by the strip CSS and the right-click menu), the tooltip, and on the
 * title the badge where it draws none (`data-jj-badge`, a letter or an icon glyph) and the viewpoint of a model shown
 * in more than one tab (`data-jj-viewpoint`, drawn after the name: `<model> · <viewpoint>`, G5). Attributes only: rc-dock
 * owns the element and redraws a moved tab, and the next sync writes them again.
 */
function decorateGroupTab(panelId: string, t: { id: string; title: string; type: string; viewpoint?: string },
                          badge: { letter: string; icon?: string }, typeLabel: string): void {
    const btn = document.querySelector(`.dock-panel[data-dockid="${CSS.escape(panelId)}"] [role="tab"][id$="-tab-${CSS.escape(t.id)}"]`);
    if (!btn) return;
    setOrDrop(btn, 'data-jj-tab-id', t.id);
    setOrDrop(btn, 'data-jj-kind', t.type);
    // The badge only where the title draws none (tab-title.scss draws M, m, D, V and the transformation's icon; a
    // generator's title its own icon): the instance manager and the text tab.
    const glyph = t.type === 'manager' || t.type === 'textual' ? (badge.icon ? BADGE_GLYPHS[badge.icon] : badge.letter) : '';
    setOrDrop(btn, 'title', typeLabel ? `${t.title} — ${typeLabel}` : t.title);
    const title = btn.querySelector('.tab-title');
    if (!title) return;
    setOrDrop(title, 'data-jj-badge', glyph);
    setOrDrop(title, 'data-jj-badge-icon', glyph && badge.icon ? 'on' : null);
    setOrDrop(title, 'data-jj-viewpoint', t.viewpoint ? ` · ${t.viewpoint}` : null);
}

function NewDocumentButton({ project, metamodels }: NewDocumentButtonProps) {
    const [open, setOpen] = useState(false);
    const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
    const [submenuOpen, setSubmenuOpen] = useState(false);
    const [submenuPos, setSubmenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
    const [refactoringDialogOpen, setRefactoringDialogOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const btnRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const modelItemRef = useRef<HTMLButtonElement>(null);
    const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const hasMetamodel = metamodels.length > 0;
    const isModelSubmenu = metamodels.length > 1;
    // DModel has no lastModified/createdAt field — sort alphabetically by name (user choice).
    const sortedMetamodels = useMemo(
        () => (isModelSubmenu ? [...metamodels].sort((a, b) => a.name.localeCompare(b.name)) : []),
        [metamodels, isModelSubmenu]
    );

    const clearTimers = useCallback(() => {
        if (openTimerRef.current) { clearTimeout(openTimerRef.current); openTimerRef.current = null; }
        if (closeTimerRef.current) { clearTimeout(closeTimerRef.current); closeTimerRef.current = null; }
    }, []);

    const computeSubmenuPos = useCallback((): { top: number; left: number } => {
        if (!modelItemRef.current || !menuRef.current) return { top: 0, left: 0 };
        const itemRect = modelItemRef.current.getBoundingClientRect();
        const menuRect = menuRef.current.getBoundingClientRect();
        const SUBMENU_WIDTH = 240;
        const rightSideX = menuRect.right + 4;
        const fitsRight = rightSideX + SUBMENU_WIDTH + 8 <= window.innerWidth;
        return {
            top: itemRect.top,
            left: fitsRight ? rightSideX : Math.max(8, menuRect.left - SUBMENU_WIDTH - 4),
        };
    }, []);

    const openSubmenuNow = useCallback(() => {
        setSubmenuPos(computeSubmenuPos());
        setSubmenuOpen(true);
    }, [computeSubmenuPos]);

    const scheduleOpenSubmenu = useCallback(() => {
        if (closeTimerRef.current) { clearTimeout(closeTimerRef.current); closeTimerRef.current = null; }
        if (openTimerRef.current || submenuOpen) return;
        openTimerRef.current = setTimeout(() => {
            openTimerRef.current = null;
            openSubmenuNow();
        }, 150);
    }, [submenuOpen, openSubmenuNow]);

    const scheduleCloseSubmenu = useCallback(() => {
        if (openTimerRef.current) { clearTimeout(openTimerRef.current); openTimerRef.current = null; }
        if (closeTimerRef.current) return;
        closeTimerRef.current = setTimeout(() => {
            closeTimerRef.current = null;
            setSubmenuOpen(false);
        }, 100);
    }, []);

    const cancelCloseSubmenu = useCallback(() => {
        if (closeTimerRef.current) { clearTimeout(closeTimerRef.current); closeTimerRef.current = null; }
    }, []);

    // When opening, snapshot the trigger's viewport rect so the menu can render with
    // position: fixed and escape the .appbar-tabs { overflow: hidden } clipping context.
    useEffect(() => {
        if (!open) return;
        if (btnRef.current) {
            const rect = btnRef.current.getBoundingClientRect();
            setMenuPos({ top: rect.bottom + 6, left: rect.left });
        }
        const handleMouseDown = (e: MouseEvent) => {
            if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleMouseDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleMouseDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    useEffect(() => {
        if (!open) {
            setSubmenuOpen(false);
            clearTimers();
        }
    }, [open, clearTimers]);

    useEffect(() => () => clearTimers(), [clearTimers]);

    // Build runtime entries: apply project-state gates on top of DOCUMENT_TYPES defaults.
    // model behavior branches on metamodel count (0 → disabled with tooltip; 1 → direct create; N>1 → submenu).
    // transformation requires ≥1 metamodel (the NewTransformationDialog needs source + target pickers).
    const entries: Array<DocumentTypeEntry & { onCreate?: () => void; disabledReason?: string }> = DOCUMENT_TYPES.map(entry => {
        switch (entry.type) {
            case 'metamodel':
                return { ...entry, onCreate: () => createM2(project) };
            case 'model':
                if (!hasMetamodel) return { ...entry, available: false, disabledReason: 'Create a metamodel first' };
                if (isModelSubmenu) return { ...entry };
                return { ...entry, onCreate: () => createM1(project, metamodels[0]) };
            case 'transformation':
                return hasMetamodel
                    ? { ...entry, onCreate: () => window.dispatchEvent(new CustomEvent(JjodelEvents.OPEN_NEW_TRANSFORMATION_DIALOG)) }
                    : { ...entry, available: false, disabledReason: 'Create a metamodel first' };
            case 'refactoring':
                // R-JJD-14: the dialog asks the target level, then creates the entry and opens its tab.
                return { ...entry, onCreate: () => setRefactoringDialogOpen(true) };
            default:
                return entry;
        }
    });

    const firstUnavailableIdx = entries.findIndex(e => !e.available);

    return (
        <div className="new-document" ref={containerRef}>
            <button
                ref={btnRef}
                className={`new-document__btn ${open ? 'new-document__btn--open' : ''}`}
                onClick={() => setOpen(v => !v)}
                title="New document"
                aria-haspopup="menu"
                aria-expanded={open}
            >
                <i className="bi bi-plus-lg" />
            </button>
            {open && (
                <div
                    className="new-document__menu"
                    role="menu"
                    ref={menuRef}
                    style={{ top: menuPos.top, left: menuPos.left }}
                >
                    {entries.map((entry, i) => {
                        const isModelWithSubmenu = entry.type === 'model' && isModelSubmenu;
                        return (
                            <React.Fragment key={entry.type}>
                                {firstUnavailableIdx > 0 && i === firstUnavailableIdx && (
                                    <div className="new-document__divider" />
                                )}
                                <button
                                    ref={isModelWithSubmenu ? modelItemRef : undefined}
                                    type="button"
                                    role="menuitem"
                                    aria-haspopup={isModelWithSubmenu ? 'menu' : undefined}
                                    aria-expanded={isModelWithSubmenu ? submenuOpen : undefined}
                                    className={`new-document__item ${!entry.available ? 'new-document__item--disabled' : ''}`}
                                    onClick={() => {
                                        if (isModelWithSubmenu) {
                                            clearTimers();
                                            if (!submenuOpen) openSubmenuNow();
                                            return;
                                        }
                                        if (!entry.available || !entry.onCreate) return;
                                        entry.onCreate();
                                        setOpen(false);
                                    }}
                                    onMouseEnter={isModelWithSubmenu ? scheduleOpenSubmenu : undefined}
                                    onMouseLeave={isModelWithSubmenu ? scheduleCloseSubmenu : undefined}
                                    disabled={!entry.available}
                                    title={entry.disabledReason}
                                >
                                    {/* R-RAIL-32: the five types are one colour family, so here the
                                        badge carries the glyph and not the letter — the shape is the
                                        channel that tells them apart on the one surface that shows
                                        all five at once. The letter stays the badge's identity
                                        everywhere a type appears alone. */}
                                    <span
                                        className="new-document__badge"
                                        style={{ background: entry.badgeBg, color: entry.badgeColor }}
                                        aria-hidden="true"
                                    ><i className={`bi bi-${entry.icon}`} /></span>
                                    <span className="new-document__text">
                                        <span className="new-document__label">
                                            {entry.label}
                                            {entry.comingSoon && <span className="new-document__soon">coming soon</span>}
                                        </span>
                                        <span className="new-document__desc">{entry.description}</span>
                                    </span>
                                    {isModelWithSubmenu && <i className="bi bi-chevron-right new-document__chevron" />}
                                </button>
                            </React.Fragment>
                        );
                    })}
                </div>
            )}
            {open && submenuOpen && isModelSubmenu && (
                <div
                    className="new-document__submenu"
                    role="menu"
                    style={{ top: submenuPos.top, left: submenuPos.left }}
                    onMouseEnter={cancelCloseSubmenu}
                    onMouseLeave={scheduleCloseSubmenu}
                >
                    {sortedMetamodels.map(mm => (
                        <button
                            key={mm.id}
                            type="button"
                            role="menuitem"
                            className="new-document__submenu-item"
                            onClick={() => {
                                createM1(project, mm);
                                setSubmenuOpen(false);
                                setOpen(false);
                            }}
                        >
                            <span
                                className="new-document__badge"
                                style={{ background: '#E9D5FF', color: '#7C3AED' }}
                            >{(mm.name || 'M').charAt(0).toUpperCase()}</span>
                            <span className="new-document__submenu-label">{mm.name}</span>
                        </button>
                    ))}
                </div>
            )}
            <NewRefactoringDialog isOpen={refactoringDialogOpen} onClose={() => setRefactoringDialogOpen(false)} />
        </div>
    );
}

function getKeyStrokes(keys?: string[], shortcutPills?: string[]){
    // Use new shortcut pills if provided (adaptive to OS)
    if (shortcutPills && shortcutPills.length > 0) {
        return <div className="keystrokes">
            {shortcutPills.map((pill, index) => (
                <kbd key={index} className="keystroke-pill">{pill}</kbd>
            ))}
        </div>;
    }

    // Fallback to old format for backward compatibility
    if (!keys || !keys.length) return undefined;
    return <div className={"keystrokes"}>
        {keys.map(k => Keystrokes.getKeystrokeJsx(k))}
    </div>
}

let globalProject: LProject|undefined = undefined as any;
function makeEntry(i: MenuEntry|null|undefined, index: number) {
    if (!i) return null;
    let wasdis = i.disabled;
    if (i.function === placeholder) {
        if (!allowPlaceholders) return null;
        else i.disabled = true;
    }

    let isUndo = (i.name === "Undo" || i.name === "Redo");
    // if (true as any) return <li >{i.name}</li>;

    if (i.name === "Redo") { return null; }
    if (i.name === "Undo") {
        if (!globalProject) return null;
        return <Undoredocomponent key={'undo'} project={globalProject} />
    }
    // Section label (R-LIB-18): a heading row inside a submenu, not an item; no focus, no click, no submenu.
    if (i.section) {
        return <li key={index} className='section-label' role='presentation'>{i.name}</li>;
    }
    if (i.name === "divisor") {
        return (
            <li key={index} className='divisor'>
                <hr />
            </li>
        );
    } else {
        if (i.subItems && i.subItems.length === 0) return undefined;
        let slength = i.subItems ? i.subItems.length : 0;

        let hasSubItems = (!i.disabled && slength > 0) || isUndo;

        return (
            <li className={hasSubItems ? "hoverable" : ""} key={i.id||i.name} tabIndex={0} onClick={()=>i.function?.()} id={i.id ? 'navbar_'+i.id : undefined} title={i.title}>
                <label className={`highlight ${i.disabled ? 'disabled' : ''}`}>
                    <span>{i.icon || <i className="bi bi-app hidden"/>} {i.jsx || <span>{i.name}</span>}</span>
                    {!i.disabled && slength > 0 ?
                        <i className='bi bi-chevron-right icon-expand-submenu'/> :
                        getKeyStrokes(i.keystroke, i.shortcutPills)
                    }
                </label>
            {hasSubItems &&
                <div className='content right'>
                    <ul className='context-menu right'>
                        {i.subItems && i.subItems.map((si, index) => {
                            if (i.disabled && si) si.disabled = true; // if parent is disabled, so are childrens
                            return makeEntry(si, index)
                        })}
                    </ul>
                </div>
            }
            </li>
        );
    }
}



/* User badge component - now used as menu trigger */
const UserBadge = (props: {name: string, initials: string, color?: string, icon?: string | null}) => {
    return (
        <div className={'user-badge'} title={props.name}
             style={props.color ? { backgroundColor: props.color } : undefined}>
            {props.icon
                ? <i className={`bi ${props.icon}`} style={{ fontSize: 16 }} />
                : props.initials.toUpperCase()
            }
        </div>
    );
};

type MenuEntry = {
    id?: string,
    name: string,
    jsx?: ReactNode,
    icon?: any,
    function?: ()=>any,
    keystroke?: string[],
    shortcutPills?: string[],  // New: array of pills for keyboard shortcut (adaptive to OS)
    subItems?: (MenuEntry|undefined|null)[],
    disabled?: boolean;
    section?: boolean;  // renders `name` as a non-interactive section label (uppercase via CSS)
    title?: string;     // native tooltip, e.g. the reason a disabled entry is disabled
} | null;

/* File › New › Model lists at most this many metamodels; above it, the most recent ones plus More… (handoff §6). */
const MODEL_MENU_LIMIT = 5;

/* The creation dialogs listen in ProjectEditor, which lives in the project summary tab: bring it forward first,
   as LeftBar's requestFromProjectEditor does. */
function dispatchToProjectEditor(eventName: string) {
    DockManager.activateProjectSummary();
    window.dispatchEvent(new CustomEvent(eventName));
}

/* NEW_PROJECT is heard only by AllProjects. Elsewhere File › New › Project… goes to the dashboard (a page reload,
   R.navigate) and leaves this request behind; the Navbar mounted there consumes it and opens the create dialog.
   The timestamp keeps a request cancelled at the unsaved-changes prompt from firing on a later visit. */
const NEW_PROJECT_REQUEST_KEY = 'jjodel_file_new_project';
function isAllProjectsPage(): boolean { return window.location.hash.startsWith('#/allProjects'); }
function newProjectFromMenu() {
    if (isAllProjectsPage()) { window.dispatchEvent(new CustomEvent(JjodelEvents.NEW_PROJECT)); return; }
    sessionStorage.setItem(NEW_PROJECT_REQUEST_KEY, String(Date.now()));
    R.navigate('/allProjects');
}

// Simple menu components (inline, no complex memoization)
function Submenu({ title, items }: { title?: string; items: (MenuEntry|null|undefined)[] }) {
    return (
        <div className='nav-hamburger hoverable inline' tabIndex={0}>
            {title && <span className={'menu-title'}>{title}</span>}
            <div className={'content context-menu'}>
                <ul>
                    {items && items.map((i, index) => i ? makeEntry(i, index) : null)}
                </ul>
            </div>
        </div>
    );
}

function MainMenu({ items }: { items: (MenuEntry|null|undefined)[] }) {
    return (
        <>
            {items.map(m => !m || !m.subItems?.length ? null :
                <Submenu key={m.name} title={m.name} items={m.subItems} />
            )}
        </>
    );
}

type DProps = {}

windoww.updateDebuggerComponent = () => {};
function DebuggerComponent(props: DProps) {
    let [depth, setDepth] = useState(windoww.transactionStatus.transactionDepthLevel);
    // let depth = windoww.transactionStatus.transactionDepthLevel;
    windoww.updateDebuggerComponent = () => {
        let d = windoww.transactionStatus.transactionDepthLevel;
        // removed if bc during a transaction setState gets called twice going back. so the set going back is not executed.
        /*if (d !== oldDepth) */setDepth(d);
    }

    return <section className={'debugger'}><>
        <Tooltip tooltip={'Step-By-Step'} inline={true} position={'bottom'}>
            <label onClick={()=> {
                if (depth <= 1) BEGIN(); // pause before triggering step-by-step
                else COMMIT();
            }} className={'debug-icon me-1'}>{icon.stepsquare}</label>
        </Tooltip>
        <Tooltip tooltip={'Pause actions'} inline={true} position={'bottom'}>
            <label className={'debug-icon me-1' + (depth > 1 ? ' disabled' : '')} onClick={()=> BEGIN()}>{icon.pausesquare}</label>
        </Tooltip>
        <Tooltip tooltip={'Resume actions (depth: ' + (depth-1) + ')'} inline={true} position={'bottom'}>
            <label className={'debug-icon me-1' + (depth <= 1 ? ' disabled' : '')} onClick={()=> END()}>{icon.playsquare}</label>
        </Tooltip></>
    </section>
}

const CloseProject = async()=> {
    // Disabilita il prompt del browser PRIMA di navigare
    U.disableUnsavedChangesWarning();
    U.isProjectModified = false;

    await Collaborative.disconnect();
    U.resetState();

    // Usa setTimeout per assicurarti che il flag sia impostato prima della navigazione
    setTimeout(() => {
        R.navigate('/allProjects', true);
    }, 0);
};

const SaveAndCloseProject = async(project: LProject | undefined) => {
    // SAVE1-bis: la quarta copia del blocco di salvataggio e' diventata
    // `saveProjectWithFeedback`. Qui ci si guadagna il `clearTimeout` sul ramo
    // di errore, che mancava: dopo un save fallito il timer restava armato e
    // dieci secondi dopo arrivava anche un «Request timed out» che non
    // descriveva niente.
    // `U.isProjectModified = false` non si riscrive qui: lo azzera gia'
    // `ProjectsApi.save` (`api/persistance/projects.ts:133`), e subito dopo di
    // nuovo `CloseProject`.
    if (project) {
        const saved = await saveProjectWithFeedback(project);
        if (!saved) return; // Non chiudere se il salvataggio fallisce
    }

    // Disabilita il prompt del browser e chiudi
    U.disableUnsavedChangesWarning();
    await CloseProject();
};

function placeholder(){}
const allowPlaceholders = true;
function open (url: string) { window.open(url, '_blank'); }

/** View › Syntax and View › Colors when no tab shows a diagram (P-2026-11-20-2310). */
const NO_CANVAS_TITLE = 'No diagram is active';

/**
 * View › Syntax and View › Colors (P-2026-11-20-2310): the entries canvasViewChoices.ts defines for the canvas of the
 * active tab, the same list the syntax chip of its editor bar opens, as menu entries. A heading is a `section` row,
 * a hairline a divisor, the check mark the `  \u2713` suffix of the other toggles of this menu. The description's
 * class is styled in editor-v2/CanvasViewControls.scss, loaded with the canvas these entries need.
 */
function viewChoiceEntries(choices: readonly ViewChoice[]): MenuEntry[] {
    const out: MenuEntry[] = [];
    for (const c of choices) {
        const id = 'view_' + c.key.replace(/[^A-Za-z0-9_-]/g, '_');
        if (c.sep) out.push({name: 'divisor', function: placeholder});
        if (c.section) out.push({id: id + '_section', name: c.section, section: true});
        out.push({
            id,
            name: c.checked ? `${c.label}  \u2713` : c.label,
            jsx: <span>{c.checked ? `${c.label}  \u2713` : c.label}{c.desc && <span className="view-menu-choice__desc">{c.desc}</span>}</span>,
            icon: <i className={`bi ${c.icon}`} />,
            title: c.title ?? c.desc,
            disabled: c.disabled,
            subItems: c.children ? viewChoiceEntries(c.children) : undefined,
            // A disabled row still takes the click of its <li>; a parent opens its submenu and runs nothing.
            function: c.disabled || c.children ? undefined : c.run,
        });
    }
    return out;
}

// Helper function to perform zoom on active graph
function performGraphZoom(metamodels: LModel[], action: 'in' | 'out' | 'reset') {
    const activeMetamodel = metamodels.find(m => m);
    if (!activeMetamodel) return;

    const graph = activeMetamodel.node as LGraph;
    if (!graph) return;

    const oldZoom = graph.zoom;
    let newZoom: GraphPoint;

    switch (action) {
        case 'in':
            newZoom = new GraphPoint(oldZoom.x * 1.1, oldZoom.y * 1.1);
            break;
        case 'out':
            newZoom = new GraphPoint(oldZoom.x / 1.1, oldZoom.y / 1.1);
            break;
        case 'reset':
            newZoom = new GraphPoint(1, 1);
            break;
    }

    TRANSACTION('zoom ' + action, () => graph.zoom = newZoom);
}

function NavbarComponent(props: AllProps) {
    const [debuggerr, setDebugger] = useState(false);
    const navigate = useNavigate();
    let user: LUser = LUser.getUser();
    let project: LProject | undefined = user?.project || undefined;
    let projectid = U.getProjectID_URL();
    // No id in the URL (null) and no project on the user (undefined) agree: the dashboard pages.
    Log.eDev((projectid ?? undefined) !== project?.id, 'wrong project setup in navbar', {projectid, project});
    let metamodels: LModel[] = L.fromArr(props.metamodels);
    // Parse mmNames from string (joined with '|||') to avoid array reference changes
    const mmNamesArray = useMemo(() => props.mmNames ? props.mmNames.split('|||') : [], [props.mmNames]);
    globalProject = project;
    const recentProjects: MenuEntry[] = [];
    const [isFullscreen, setFullscreen] = useState(false);
    const toggleFullScreen = () => setFullscreen(U.toggleFullscreen(document.body));

    // #157 Fase 3b: consumer (stand-alone) mode when a ?profile= is in the URL — trim the
    // developer surfaces from the Navbar (New Project, New Metamodel, Tools, Analyze, and the
    // developer-artifact tabs). isConsumerMode() reads the hash live; subscribe to hashchange so
    // adding/removing ?profile= re-evaluates without a reload, consistent with LeftBar (F3-A).
    const [, forceHashTick] = useState(0);
    useEffect(() => {
        const onHash = () => forceHashTick((t) => t + 1);
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);
    const consumer = isConsumerMode();

    // File › New › Project… from outside the dashboard (newProjectFromMenu): open the create dialog once
    // AllProjects has mounted its NEW_PROJECT listener. The Navbar can mount before AllProjects does (measured:
    // a dispatch one tick after this mount found no listener), so wait until the page's heading has been in the
    // DOM for two consecutive polls, which leaves AllProjects' passive effects time to run. The request is removed
    // only when dispatched, so a Navbar that unmounts first leaves it to the next one (a second open is a no-op).
    useEffect(() => {
        const requested = Number(sessionStorage.getItem(NEW_PROJECT_REQUEST_KEY));
        if (!requested || !isAllProjectsPage()) return;
        if (Date.now() - requested > 30000) { sessionStorage.removeItem(NEW_PROJECT_REQUEST_KEY); return; }
        let seen = 0, polls = 0;
        const t = setInterval(() => {
            seen = document.querySelector('.dashboard-page-title') ? seen + 1 : 0;
            if (seen >= 2 && sessionStorage.getItem(NEW_PROJECT_REQUEST_KEY)) {
                sessionStorage.removeItem(NEW_PROJECT_REQUEST_KEY);
                window.dispatchEvent(new CustomEvent(JjodelEvents.NEW_PROJECT));
            }
            if (seen >= 2 || ++polls > 75 || !isAllProjectsPage()) clearInterval(t);
        }, 200);
        return () => clearInterval(t);
    }, []);

    // Advanced Mode Tutorial state
    const [showAdvancedTutorial, setShowAdvancedTutorial] = useState(false);

    // M2 Analytics Modal state
    const [showM2Analytics, setShowM2Analytics] = useState(false);
    const [m2AnalyticsData, setM2AnalyticsData] = useState<M2AnalyticsData>({
        metamodelName: 'metamodel_1',
        classification: { score: 0, category: 'small' },
        metrics: { PKG: 0, MC: 0, AMC: 0, CMC: 0, IFLMC: 0, MCWS: 0, LMC: null, SF: 0, ASF: null, EN: 0, LIT: 0 }
    });

    // Keyboard Shortcuts Reference state
    const [showShortcutsReference, setShowShortcutsReference] = useState(false);

    // Hoisted hooks from formerly-inner components (HelpMenu, UserMenu, LevelBadge, TreeViewToggle)
    // Defining function components inside render causes React to unmount/remount them on every re-render.
    // See comment at line ~1162 about MainLogo having the same issue.
    const { openDrawer } = useGlobalDrawer();
    const { openSettings } = useSettingsModal();
    const [avatarConfig] = useAvatar();

    // TreeViewToggle state (hoisted)
    const [isTreeViewOpen, setIsTreeViewOpen] = useState(() => {
        const saved = localStorage.getItem('jjodel_tree_view_open');
        return saved === 'true';
    });
    useEffect(() => {
        const handleStorageChange = () => {
            const saved = localStorage.getItem('jjodel_tree_view_open');
            setIsTreeViewOpen(saved === 'true');
        };
        window.addEventListener('storage', handleStorageChange);
        const handleTreeViewToggle = () => {
            setTimeout(() => {
                const saved = localStorage.getItem('jjodel_tree_view_open');
                setIsTreeViewOpen(saved === 'true');
            }, 50);
        };
        window.addEventListener(JjodelEvents.TOGGLE_TREE_VIEW, handleTreeViewToggle);
        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener(JjodelEvents.TOGGLE_TREE_VIEW, handleTreeViewToggle);
        };
    }, []);

    // «Edit semantics…» of «Simulation roles» (R-SIM-152): the Text tab's Semantics mode, a lazy import (R-GEN-2, P-2026-12-05-0343).
    useEffect(() => {
        const onOpenSemantics = (e: Event) => {
            const metamodelId = (e as CustomEvent<{ metamodelId?: string }>).detail?.metamodelId;
            if (CODEGEN_BUILD && metamodelId) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openSemantics(metamodelId));
        };
        window.addEventListener(JjodelEvents.OPEN_SEMANTICS, onOpenSemantics);
        return () => window.removeEventListener(JjodelEvents.OPEN_SEMANTICS, onOpenSemantics);
    }, []);

    // The language chip's entries (R-LN-1, R-LN-2): the route and the opening live in the codegen module, a lazy import (R-GEN-2, P-2026-12-10-1730).
    useEffect(() => {
        const onLanguageNavigate = (e: Event) => {
            const detail = (e as CustomEvent<unknown>).detail;
            if (CODEGEN_BUILD && detail) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openLanguageNavigate(detail));
        };
        window.addEventListener(JjodelEvents.LANGUAGE_NAVIGATE, onLanguageNavigate);
        return () => window.removeEventListener(JjodelEvents.LANGUAGE_NAVIGATE, onLanguageNavigate);
    }, []);

    // The language chip's outputs (S4, P-2026-12-10-1731, R-GEN-45): a generator's tab, the nuXmv export; a lazy import (R-GEN-2).
    useEffect(() => {
        const onLanguageOutput = (e: Event) => {
            const detail = (e as CustomEvent<unknown>).detail;
            if (CODEGEN_BUILD && detail) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openLanguageOutput(detail));
        };
        window.addEventListener(JjodelEvents.LANGUAGE_OUTPUT, onLanguageOutput);
        return () => window.removeEventListener(JjodelEvents.LANGUAGE_OUTPUT, onLanguageOutput);
    }, []);

    // The code generation setting, for Tools › «Import from EBNF» (P-2026-12-04-1640).
    const codegenEnabled = useCodegenEnabled();

    // ─── Show singleton instances toggle (per-model, localStorage-backed) ───
    const getActiveModelTab = useCallback((): { id: string; isModel: boolean } | null => {
        if (!DockManager.dock) return null;
        try {
            const layout = DockManager.dock.getLayout();
            const modelsPanel = layout?.dockbox?.children?.[0];
            const tabs = (modelsPanel as any)?.tabs || [];
            const activeId: string = (modelsPanel as any)?.activeId || tabs[0]?.id;
            if (!activeId) return null;
            const state = store.getState() as any;
            const modelId = modelOfTabId(activeId);
            const raw = state[modelId] || state.idlookup?.[modelId];
            if (!raw) return null;
            return { id: modelId, isModel: raw.isMetamodel === false };
        } catch { return null; }
    }, []);

    // Tools › «Import from EBNF» (P-2026-12-04-1640): its blocker for the active tab, read on every store change, as the
    // menu's other entries are not: an import fills the metamodel without re-rendering Navbar otherwise (probe of this lane).
    const ebnfBlockerNow = useSelector((state: any): string | null => {
        if (!codegenEnabled) return null;
        const tab = getActiveModelTab();
        return !tab || tab.isModel ? 'Open a metamodel first' : ebnfImportEntryBlocker(state.idlookup ?? {}, tab.id);
    });

    // View › Syntax and View › Colors act on the canvas of the active tab, found by its tab id (P-2026-11-20-2310).
    const activeCanvasView = useCanvasViewOf(() => activeTabId(DockManager.dock?.getLayout?.()));

    const [showSingletons, setShowSingletons] = useState<boolean>(() => {
        const tab = getActiveModelTab();
        if (!tab) return false;
        return localStorage.getItem(`jjodel.showSingletons.${tab.id}`) === 'true';
    });

    // Sync singleton toggle when active tab changes
    useEffect(() => {
        const syncSingletonState = () => {
            const tab = getActiveModelTab();
            if (!tab) { setShowSingletons(false); return; }
            setShowSingletons(localStorage.getItem(`jjodel.showSingletons.${tab.id}`) === 'true');
        };
        window.addEventListener(JjodelEvents.ACTIVE_TAB, syncSingletonState);
        return () => window.removeEventListener(JjodelEvents.ACTIVE_TAB, syncSingletonState);
    }, [getActiveModelTab]);

    const toggleShowSingletons = useCallback(() => {
        const tab = getActiveModelTab();
        if (!tab || !tab.isModel) return;
        const newVal = !showSingletons;
        localStorage.setItem(`jjodel.showSingletons.${tab.id}`, String(newVal));
        setShowSingletons(newVal);
        // console.log(`[singleton] show=${newVal}, modelId=${tab.id}`);
        window.dispatchEvent(new CustomEvent(JjodelEvents.TOGGLE_SINGLETONS, { detail: { modelId: tab.id, show: newVal } }));
    }, [getActiveModelTab, showSingletons]);

    // ─── View toggles (edge labels / background / dot grid) ─────────
    // Functional setState keeps the callback identity stable so the keydown
    // listener (registered once per useEffect run) doesn't capture stale state.
    const [showEdgeLabels, setShowEdgeLabels] = useState<boolean>(() => {
        try { return localStorage.getItem('jjodel.showEdgeLabels') === 'true'; } catch { return false; }
    });
    const toggleShowEdgeLabels = useCallback(() => {
        setShowEdgeLabels(prev => {
            const next = !prev;
            try { localStorage.setItem('jjodel.showEdgeLabels', String(next)); } catch {}
            window.dispatchEvent(new CustomEvent(JjodelEvents.TOGGLE_EDGE_LABELS, { detail: { show: next } }));
            return next;
        });
    }, []);

    const [showBackground, setShowBackground] = useState<boolean>(() => {
        try { return localStorage.getItem('jjodel.showBackground') !== 'false'; } catch { return true; }
    });
    const toggleShowBackground = useCallback(() => {
        setShowBackground(prev => {
            const next = !prev;
            try { localStorage.setItem('jjodel.showBackground', String(next)); } catch {}
            window.dispatchEvent(new CustomEvent(JjodelEvents.TOGGLE_BACKGROUND, { detail: { show: next } }));
            return next;
        });
    }, []);

    // Minimap: visible by default (it has always been mounted unconditionally), so
    // the stored value is read with the same !== 'false' polarity as the dot grid.
    const [minimapVisible, setMinimapVisible] = useState<boolean>(() => {
        try { return localStorage.getItem('jjodel.showMinimap') !== 'false'; } catch { return true; }
    });
    const toggleMinimapVisible = useCallback(() => {
        setMinimapVisible(prev => {
            const next = !prev;
            try { localStorage.setItem('jjodel.showMinimap', String(next)); } catch {}
            window.dispatchEvent(new CustomEvent(JjodelEvents.TOGGLE_MINIMAP, { detail: { show: next } }));
            return next;
        });
    }, []);

    const [gridVisible, setGridVisible] = useState<boolean>(() => {
        try { return localStorage.getItem('jjodel.showGrid') !== 'false'; } catch { return true; }
    });
    const toggleGridVisible = useCallback(() => {
        setGridVisible(prev => {
            const next = !prev;
            try { localStorage.setItem('jjodel.showGrid', String(next)); } catch {}
            window.dispatchEvent(new CustomEvent(JjodelEvents.TOGGLE_GRID, { detail: { show: next } }));
            return next;
        });
    }, []);

    // ─── Highlight mode (figure authoring) ──────────────────────────
    // Effimero e globale (come gli altri toggle): localStorage + CustomEvent.
    // La selezione/colorazione e la clear sono gestite in-editor (palette in
    // toolbar); qui si governa solo on/off del mode.
    const [highlightMode, setHighlightMode] = useState<boolean>(() => {
        try { return localStorage.getItem('jjodel.highlightMode') === 'true'; } catch { return false; }
    });
    const toggleHighlightMode = useCallback(() => {
        setHighlightMode(prev => {
            const next = !prev;
            try { localStorage.setItem('jjodel.highlightMode', String(next)); } catch {}
            window.dispatchEvent(new CustomEvent(JjodelEvents.TOGGLE_HIGHLIGHT_MODE, { detail: { active: next } }));
            return next;
        });
    }, []);

    // Function to open M2 Analytics with computed data
    const openM2Analytics = () => {
        if (!project || metamodels.length === 0) return;

        const metamodel = metamodels[0];

        // Get classes (LClass instances) and their raw data (DClass)
        const classes = metamodel.classes || [];
        const dclasses = classes.map((c: any) => c.__raw);

        // DEBUG: Log metamodel structure
        // console.log('[M2 Analytics] Metamodel:', metamodel.name);
        // console.log('[M2 Analytics] Classes count:', classes.length);
        if (classes.length > 0) {
            const firstClass = classes[0];
            const firstDClass = dclasses[0];
            // console.log('[M2 Analytics] First LClass:', firstClass);
            // console.log('[M2 Analytics] First LClass keys:', Object.keys(firstClass || {}));
            // console.log('[M2 Analytics] First DClass:', firstDClass);
            // console.log('[M2 Analytics] First DClass keys:', Object.keys(firstDClass || {}));
            // console.log('[M2 Analytics] First class attributes:', firstClass?.attributes);
            // console.log('[M2 Analytics] First class allAttributes:', firstClass?.allAttributes);
            // console.log('[M2 Analytics] First class references:', firstClass?.references);
            // console.log('[M2 Analytics] First class extends:', firstClass?.extends);
            // console.log('[M2 Analytics] First class extendedBy:', firstClass?.extendedBy);
        }

        // PKG: # Packages (including nested)
        const PKG = metamodel.allSubPackages?.length || 0;

        // MC: # Metaclasses
        const MC = classes.length;

        // AMC: # Abstract Metaclasses (use DClass for the 'abstract' boolean)
        const AMC = dclasses.filter((c: any) => c?.abstract === true).length;

        // CMC: # Concrete Metaclasses
        const CMC = MC - AMC;

        // IFLMC: # Concrete Featureless Metaclasses
        // Use DClass attributes/references (direct features only, not inherited)
        const IFLMC = dclasses.filter((c: any) => {
            if (c?.abstract === true) return false;
            const attrLen = Array.isArray(c?.attributes) ? c.attributes.length : 0;
            const refLen = Array.isArray(c?.references) ? c.references.length : 0;
            return attrLen + refLen === 0;
        }).length;

        // MCWS: # Metaclasses with Superclass
        // Use DClass extends array
        const MCWS = dclasses.filter((c: any) => {
            const extendsArr = c?.extends;
            return Array.isArray(extendsArr) && extendsArr.length > 0;
        }).length;

        // LMC: % Isolated Metaclasses (no superclass and no subclasses)
        // Use LClass for computed properties (extends and extendedBy)
        const isolated = classes.filter((c: any) => {
            const extendsArr = c.extends;
            const extendedByArr = c.extendedBy;
            const hasSuper = Array.isArray(extendsArr) && extendsArr.length > 0;
            const hasSub = Array.isArray(extendedByArr) && extendedByArr.length > 0;
            return !hasSuper && !hasSub;
        }).length;
        const LMC = MC > 0 ? (isolated / MC) * 100 : null;

        // SF: # Structural Features (all attributes + references, including inherited)
        // Use LClass allAttributes/allReferences for inherited features
        let allAttrCount = 0;
        let allRefCount = 0;
        classes.forEach((c: any) => {
            const attrs = c.allAttributes;
            const refs = c.allReferences;
            allAttrCount += Array.isArray(attrs) ? attrs.length : 0;
            allRefCount += Array.isArray(refs) ? refs.length : 0;
        });
        const SF = allAttrCount + allRefCount;

        // console.log('[M2 Analytics] SF calculation - attrs:', allAttrCount, 'refs:', allRefCount, 'total:', SF);

        // ASF: Avg # Structural Features per concrete metaclass
        const ASF = CMC > 0 ? SF / CMC : null;

        // EN: # Enumerations
        const EN = metamodel.enumerators?.length || 0;

        // LIT: # Literals
        const LIT = metamodel.literals?.length || 0;

        // console.log('[M2 Analytics] Final metrics:', { PKG, MC, AMC, CMC, IFLMC, MCWS, LMC, SF, ASF, EN, LIT });

        // Calculate EMF classification score (based on # metaclasses)
        // Small: 0-30, Medium: 30-80, Large: 80+
        let score = Math.min(MC * 2.5, 100);
        if (SF > 0) score = Math.min(score + SF * 0.5, 100);
        score = Math.round(score);

        const category: 'small' | 'medium' | 'large' =
            score < 30 ? 'small' : score < 80 ? 'medium' : 'large';

        const data: M2AnalyticsData = {
            metamodelName: metamodel.name || 'Unnamed Metamodel',
            classification: { score, category },
            metrics: {
                PKG,
                MC,
                AMC,
                CMC,
                IFLMC,
                MCWS,
                LMC: LMC !== null ? Math.round(LMC * 100) / 100 : null,
                SF,
                ASF: ASF !== null ? Math.round(ASF * 100) / 100 : null,
                EN,
                LIT
            }
        };
        setM2AnalyticsData(data);
        setShowM2Analytics(true);
    };

    // Function to enable advanced mode (with tutorial check)
    const enableAdvancedMode = (showTutorial: boolean = true) => {
        SetRootFieldAction.new('advanced', true);
        windoww.advanced = true;
        localStorage.setItem('jjodel.interfaceMode', 'advanced');
        U.interfaceMode = 'advanced';

        // Show tutorial if it's the first time and showTutorial is true
        if (showTutorial && shouldShowAdvancedModeTutorial()) {
            setShowAdvancedTutorial(true);
        } else {
            U.alert('i', 'Advanced Mode', 'All features and options are now visible');
        }
    };

    const disableAdvancedMode = () => {
        SetRootFieldAction.new('advanced', false);
        windoww.advanced = false;
        localStorage.setItem('jjodel.interfaceMode', 'basic');
        U.interfaceMode = 'basic';
        U.alert('i', 'Basic Mode', 'Simplified interface active');
    };

    const toggleAdvancedMode = () => {
        if (props.advanced) {
            disableAdvancedMode();
        } else {
            enableAdvancedMode();
        }
    };

    // Direct selection for the app bar's Basic|Advanced segmented control. Routes to the
    // same two writers as the View menu entry and Cmd+Shift+M — no second write path — and
    // no-ops when the requested mode is already active, so re-clicking the active segment
    // does not replay the toast or the first-time tutorial.
    const selectInterfaceMode = (next: 'basic' | 'advanced') => {
        const isAdv = next === 'advanced';
        if (isAdv === !!props.advanced) return;
        if (isAdv) enableAdvancedMode(); else disableAdvancedMode();
    };

    // Restore the persisted mode whenever Redux `advanced` reads false. Redux `advanced` has
    // no boot-time initializer (default `false`, store.tsx:215) while the user's last explicit
    // choice lives in localStorage, so without this a reload silently drops Advanced everywhere.
    // Not once per mount: a page change runs `U.resetState()` (PathChecker.tsx:14), whose
    // deferred LOAD of `DState.new()` lands after the new page's Navbar has mounted with the
    // stale `true`, so a mount-only restore misses it (P-2026-10-22-1150). Every explicit
    // switch to Basic (disableAdvancedMode, BottomBar, ProfileSection) writes 'basic' to
    // localStorage first, so false here with 'advanced' persisted is always a reset.
    // Owned by the app bar because the mode is global: the Navbar is the only component
    // mounted on every view (dashboard included), whereas the Properties card — where this
    // effect used to live — mounts only inside the project editor. Only the positive
    // direction is restored: a `false` in Redux is indistinguishable from "never set", so a
    // project state loaded with advanced:true is never downgraded.
    useEffect(() => {
        if (!props.advanced && isAdvancedMode()) {
            SetRootFieldAction.new('advanced', true);
            windoww.advanced = true;
        }
    }, [props.advanced]);

    // Mirror the mode on <html> for the shell density tokens (styles/tokens/_shell.scss).
    // documentElement, not an app div: the rail and the context menu portal to body.
    useEffect(() => {
        document.documentElement.dataset.mode = props.advanced ? 'advanced' : 'basic';
    }, [props.advanced]);

    // Layout mode state
    const [layoutMode, setLayoutModeState] = useState<LayoutMode>(() => {
        const mode = getSavedLayoutMode();
        // Apply initial layout mode to body
        document.body.setAttribute('data-layout-mode', mode);
        return mode;
    });

    const handleLayoutModeChange = (mode: LayoutMode, resetToDefault: boolean = false) => {
        setLayoutModeState(mode);
        saveLayoutMode(mode);
        // Apply layout mode to body for CSS targeting
        document.body.setAttribute('data-layout-mode', mode);
        // Dispatch event to notify dock to update (includes resetToDefault flag)
        window.dispatchEvent(new CustomEvent(JjodelEvents.LAYOUT_MODE_CHANGE, {
            detail: { mode, resetToDefault }
        }));
    };

    // Handle double-click to reset to default size
    const handleLayoutModeDoubleClick = (mode: LayoutMode) => {
        handleLayoutModeChange(mode, true);
    };

    // Global context-aware keyboard shortcut handler - prevents browser defaults
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            // DEBUG: Log all Cmd/Ctrl key events
            const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const modKey = isMac ? event.metaKey : event.ctrlKey;

            if (modKey) {
                // console.log('[Jjodel Shortcuts] Handler called:', {
                //     key: event.key,
                //     code: event.code,
                //     altKey: event.altKey,
                //     shiftKey: event.shiftKey,
                //     hash: window.location.hash,
                //     projectInClosure: project ? project.name : 'undefined'
                // });
            }

            const target = event.target as HTMLElement;
            const isInputField = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

            // R-OPS-64: an element that declares its own undo (data-own-undo) gets the Undo and Redo keys itself.
            if (isOwnUndoKey(event)) {
                return;
            }

            // ========================================
            // IMMEDIATELY block browser shortcuts BEFORE any other processing
            // NOTE: We use Alt+CMD for NEW, CLOSE, SIGN_OUT to avoid Chrome interception
            // NOTE: On Mac, Alt modifies the key character, so we use event.code for Alt shortcuts
            // ========================================
            if (modKey && !isInputField) {
                const key = event.key.toUpperCase();
                const code = event.code; // e.g., "KeyN", "KeyW", "KeyQ"

                // Block Jjodel shortcuts (with Alt for NEW/CLOSE/SIGNOUT)
                // Use event.code for Alt shortcuts since Alt changes the character on Mac
                const isAltShortcut = event.altKey && (code === 'KeyN' || code === 'KeyW' || code === 'KeyQ');
                const isCmdOnlyShortcut = !event.altKey && (key === 'S' || key === 'Z' || key === 'Y' ||
                    key === '+' || key === '=' || key === '-' || key === '0' || key === 'B');
                const isHelpShortcut = event.shiftKey && event.key === '?';

                if (isAltShortcut || isCmdOnlyShortcut || isHelpShortcut) {
                    event.preventDefault();
                    event.stopPropagation();
                    event.stopImmediatePropagation();
                }
            }

            // Skip processing if user is typing in an input/textarea
            if (isInputField) {
                return;
            }

            // Detect current context for context-aware shortcuts
            const context = detectCurrentContext();

            // DEBUG: Log shortcut detection
            // if (modKey && event.altKey) {
            //     // console.log('[Jjodel Shortcuts] Alt+Cmd pressed:', {
            //         code: event.code,
            //         key: event.key,
            //         context,
            //         matchesNEW: matchesShortcut(event, SHORTCUTS.NEW),
            //         matchesSAVE: matchesShortcut(event, SHORTCUTS.SAVE),
            //         matchesCLOSE: matchesShortcut(event, SHORTCUTS.CLOSE),
            //         project: project ? project.name : 'undefined',
            //         metamodelsCount: metamodels?.length || 0
            //     });
            // }

            // ========================================
            // CMD/Ctrl + N - Context-Aware NEW
            // ========================================
            if (matchesShortcut(event, SHORTCUTS.NEW)) {
                event.preventDefault();
                event.stopPropagation();
                // console.log('[Jjodel Shortcuts] NEW shortcut matched! Context:', context, 'Project:', project?.name);

                switch (context) {
                    case 'DASHBOARD':
                        // Dispatch event for AllProjects to handle (opens Create Project dialog)
                        window.dispatchEvent(new CustomEvent(JjodelEvents.NEW_PROJECT));
                        break;
                    case 'PROJECT_EDITOR':
                        // console.log('[Jjodel Shortcuts] Creating M2, project:', project);
                        if (project) createM2(project);
                        break;
                    case 'METAMODEL_EDITOR':
                        // Add new class to the active metamodel's default package
                        // Try to find the metamodel from last selected element, fallback to first metamodel
                        let activeMetamodel = metamodels.find(m => m);
                        // Get lastSelectedModelElement directly from store to avoid re-renders
                        const currentState = store.getState();
                        let lastSelectedModelElement: string | undefined;
                        if (currentState._lastSelected?.modelElement) {
                            try {
                                const lastSelectedElem = currentState.idlookup[currentState._lastSelected.modelElement];
                                if (lastSelectedElem) {
                                    let current: any = lastSelectedElem;
                                    while (current) {
                                        if (current.className === 'DModel') {
                                            lastSelectedModelElement = current.id;
                                            break;
                                        }
                                        current = current.father ? currentState.idlookup[current.father] : null;
                                    }
                                }
                            } catch (e) { /* ignore */ }
                        }
                        if (lastSelectedModelElement) {
                            const selectedMetamodel = metamodels.find(m => m.id === lastSelectedModelElement);
                            if (selectedMetamodel) {
                                activeMetamodel = selectedMetamodel;
                            }
                        }
                        // console.log('[Jjodel Shortcuts] Creating class, activeMetamodel:', activeMetamodel?.name, 'lastSelectedModel:', lastSelectedModelElement);
                        if (activeMetamodel) {
                            const defaultPkg = activeMetamodel.packages?.[0];
                            // console.log('[Jjodel Shortcuts] defaultPkg:', defaultPkg?.name, 'packages count:', activeMetamodel.packages?.length);
                            if (defaultPkg) {
                                // console.log('[Jjodel Shortcuts] Calling defaultPkg.addClass()');
                                const newClass = defaultPkg.addClass();
                                // console.log('[Jjodel Shortcuts] addClass() returned:', newClass?.name, 'id:', newClass?.__raw?.id);
                                // Select the newly created class to make it visible on the canvas
                                if (newClass && newClass.__raw?.id) {
                                    setTimeout(() => {
                                        const selector = ".Graph [data-dataid='" + newClass.__raw.id + "']";
                                        const elem = document.querySelector(selector);
                                        // console.log('[Jjodel Shortcuts] Selecting element:', selector, 'found:', !!elem);
                                        if (elem) {
                                            (elem as HTMLElement).click();
                                        }
                                    }, 100);
                                }
                            } else {
                                console.warn('[Jjodel Shortcuts] No default package found!');
                            }
                        }
                        break;
                }
                return;
            }

            // ========================================
            // CMD/Ctrl + Shift + N - NEW MODEL (Project context only)
            // ========================================
            if (matchesShortcut(event, SHORTCUTS.NEW_MODEL)) {
                event.preventDefault();
                event.stopPropagation();

                if (context === 'PROJECT_EDITOR' && project && metamodels.length > 0) {
                    // Create model from first metamodel (or could show selector)
                    createM1(project, metamodels[0]);
                }
                return;
            }

            // ========================================
            // CMD/Ctrl + S - Context-Aware SAVE
            // ========================================
            if (matchesShortcut(event, SHORTCUTS.SAVE)) {
                // console.log('[Jjodel Shortcuts] SAVE shortcut matched! Context:', context, 'Project:', project?.name);
                event.preventDefault();
                event.stopPropagation();

                if (context === 'PROJECT_EDITOR' || context === 'METAMODEL_EDITOR') {
                    // SAVE1: stessa funzione del menu File e del bottone del Data
                    // Manager. La scorciatoia ci guadagna la guardia di timeout,
                    // che qui non c'era.
                    void saveProjectWithFeedback(project);
                } else if (context === 'USER_PROFILE') {
                    // Profile changes are auto-saved, show confirmation
                    U.alert('i', 'Profile Saved', 'Your profile changes are saved automatically.');
                }
                return;
            }

            // ========================================
            // CMD/Ctrl + W - Context-Aware CLOSE
            // ========================================
            if (matchesShortcut(event, SHORTCUTS.CLOSE)) {
                event.preventDefault();
                event.stopPropagation();

                if (context === 'PROJECT_EDITOR' || context === 'METAMODEL_EDITOR') {
                    if (project) {
                        if (isProjectModified()) {
                            U.dialog2(
                                'Unsaved changes',
                                'You have unsaved changes. What do you want to do?',
                                [
                                    { txt: 'Cancel' },
                                    { txt: "Don't save", action: CloseProject as any },
                                    { txt: 'Save & Exit', action: (() => SaveAndCloseProject(project)) as any }
                                ]
                            );
                        } else {
                            CloseProject();
                        }
                    }
                } else if (context === 'USER_PROFILE') {
                    // Go back from profile
                    R.navigate('/allProjects');
                }
                return;
            }

            // ========================================
            // CMD/Ctrl + Q - SIGN OUT (all contexts)
            // ========================================
            if (matchesShortcut(event, SHORTCUTS.SIGN_OUT)) {
                event.preventDefault();
                event.stopPropagation();

                if (isProjectModified()) {
                    U.dialog('You are about to log out without saving your project. Do you want to proceed?', 'logout', async () => {
                        await AuthApi.logout();
                    });
                } else {
                    (async () => {
                        await AuthApi.logout();
                    })();
                }
                return;
            }

            // ========================================
            // Alt + CMD/Ctrl + M - New Metamodel (specific shortcut, any context)
            // ========================================
            if (matchesShortcut(event, SHORTCUTS.NEW_METAMODEL)) {
                event.preventDefault();
                event.stopPropagation();
                if (project) {
                    createM2(project);
                }
                return;
            }

            // ========================================
            // Shift + CMD/Ctrl + M - Toggle Advanced Mode
            // ========================================
            if (matchesShortcut(event, SHORTCUTS.ADVANCED_MODE)) {
                event.preventDefault();
                event.stopPropagation();
                toggleAdvancedMode();
                return;
            }

            // ========================================
            // CMD/Ctrl + ? (Shift + /) - Show Keyboard Shortcuts
            // ========================================
            const isMacOS = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
            const cmdOrCtrl = isMacOS ? event.metaKey : event.ctrlKey;
            if (cmdOrCtrl && event.shiftKey && event.key === '?') {
                event.preventDefault();
                event.stopPropagation();
                setShowShortcutsReference(true);
                return;
            }

            // ========================================
            // CMD/Ctrl + Z - UNDO (Editor contexts only)
            // ========================================
            if (context === 'METAMODEL_EDITOR' || context === 'PROJECT_EDITOR') {
                if (matchesShortcut(event, SHORTCUTS.UNDO)) {
                    event.preventDefault();
                    event.stopPropagation();
                    UndoAction.new(1, user?.id, false).commit();
                    return;
                }

                // CMD/Ctrl + Shift + Z (Mac) or CMD/Ctrl + Y (Windows) - REDO
                if (matchesShortcut(event, SHORTCUTS.REDO_MAC) || matchesShortcut(event, SHORTCUTS.REDO_WIN)) {
                    event.preventDefault();
                    event.stopPropagation();
                    RedoAction.new(1, user?.id, false).commit();
                    return;
                }
            }

            // ========================================
            // ZOOM SHORTCUTS (Editor contexts only)
            // ========================================
            if (context === 'METAMODEL_EDITOR' || context === 'PROJECT_EDITOR') {
                // CMD/Ctrl + Plus (+) or (=) - ZOOM IN
                if (matchesZoomIn(event)) {
                    event.preventDefault();
                    event.stopPropagation();
                    performGraphZoom(metamodels, 'in');
                    return;
                }

                // CMD/Ctrl + Minus (-) - ZOOM OUT
                if (matchesZoomOut(event)) {
                    event.preventDefault();
                    event.stopPropagation();
                    performGraphZoom(metamodels, 'out');
                    return;
                }

                // CMD/Ctrl + Zero (0) - RESET ZOOM
                if (matchesZoomReset(event)) {
                    event.preventDefault();
                    event.stopPropagation();
                    performGraphZoom(metamodels, 'reset');
                    return;
                }

                // ========================================
                // CMD/Ctrl + B - TOGGLE TREE VIEW
                // ========================================
                if (matchesShortcut(event, SHORTCUTS.TOGGLE_TREE_VIEW)) {
                    event.preventDefault();
                    event.stopPropagation();
                    window.dispatchEvent(new CustomEvent(JjodelEvents.TOGGLE_TREE_VIEW));
                    return;
                }

                // ========================================
                // Shift + CMD/Ctrl + L - SHOW EDGE LABELS
                // ========================================
                if (matchesShortcut(event, SHORTCUTS.SHOW_EDGE_LABELS)) {
                    event.preventDefault();
                    event.stopPropagation();
                    toggleShowEdgeLabels();
                    return;
                }

                // ========================================
                // Shift + CMD/Ctrl + B - SHOW BACKGROUND
                // ========================================
                if (matchesShortcut(event, SHORTCUTS.SHOW_BACKGROUND)) {
                    event.preventDefault();
                    event.stopPropagation();
                    toggleShowBackground();
                    return;
                }

                // ========================================
                // Shift + CMD/Ctrl + G - SHOW DOT GRID
                // ========================================
                if (matchesShortcut(event, SHORTCUTS.SHOW_DOT_GRID)) {
                    event.preventDefault();
                    event.stopPropagation();
                    toggleGridVisible();
                    return;
                }
            }
        };

        // Register on both window and document for maximum coverage
        window.addEventListener('keydown', handleKeyDown, true); // Use capture phase
        document.addEventListener('keydown', handleKeyDown, true); // Also on document
        return () => {
            window.removeEventListener('keydown', handleKeyDown, true);
            document.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [project, metamodels, props.advanced, user]);

    if (user?.projects) {
        user.projects
            .sort((a, b) => (b.lastModified > a.lastModified) ?  1 : -1)
            .slice(0,7)
            .forEach(p => {
                    let pid = Pointers.from(p);
                    recentProjects.push({
                        id: 'project_' + pid,
                        icon: <i className="bi bi-folder" />, name: p.name, disabled: pid === projectid,
                        function: ()=> R.navigate('/project?id=' + pid)
                    })
                }
            );
    }

    let newModel: MenuEntry;
    if (project && metamodels.length > 0) {
        const mmEntries: MenuEntry[] = metamodels.map((m2, i)=>({
            name: mmNamesArray[i], function: () => createM1(project, m2), id: 'mmid_'+ props.metamodels[i],
        }));
        // Above the limit: the most recently created metamodels (the tail of the project's list, in its order) plus More….
        const overflow = mmEntries.length > MODEL_MENU_LIMIT;
        newModel = {
            id: 'new_model',
            name: 'Model',
            icon: <i className="bi bi-box" />,
            subItems: [
                {name: 'Conforming to', section: true},
                ...(overflow ? mmEntries.slice(-MODEL_MENU_LIMIT) : mmEntries),
                overflow ? {id: 'new_model_more', name: 'More…', function: () => dispatchToProjectEditor(JjodelEvents.OPEN_NEW_MODEL_DIALOG)} : null,
            ]
        };
    } else {
        newModel = {
            id: 'new_model',
            name: 'Model',
            icon: <i className="bi bi-box" />,
            disabled: true
        }
    }

    const isActiveTabModel = getActiveModelTab()?.isModel === true;

    // Tools › «Import from EBNF» (P-2026-12-04-1640): the active tab's metamodel, under the code generation gate of the
    // left bar's «New model from text» (Tools is Advanced only); disabled with its reason when the active tab is not a
    // metamodel or the metamodel is not empty (`ebnfBlockerNow`, read on every store change). The click reads the active
    // tab and the rule again, so a stale render never opens the dialog. The dialog's module is reached by dynamic
    // import only (R-GEN-2).
    const importEbnfEntry: MenuEntry | null = !(CODEGEN_BUILD && codegenEnabled && project) ? null : {id: 'tools_import_ebnf', name: 'Import from EBNF…',
        icon: <i className="bi bi-box-arrow-in-down" />, disabled: ebnfBlockerNow !== null,
        title: ebnfBlockerNow ?? 'Build this empty metamodel from an EBNF grammar',
        function: ebnfBlockerNow !== null ? undefined : () => {
            const tab = getActiveModelTab();
            if (!tab || tab.isModel || ebnfImportEntryBlocker((store.getState() as any).idlookup ?? {}, tab.id) !== null) return;
            if (CODEGEN_BUILD) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openEbnfImportDialog(tab.id));
        }};

    // Tools › «Run refactoring on <name>…» (R-JJD-17): the artifact of the active tab and the Refactorings
    // the tab's right-click menu lists for it, run by the same request function.
    const activeArtifactId = project ? getActiveModelTab()?.id : undefined;
    const activeArtifact = activeArtifactId ? projectTargetCandidates().find(c => c.id === activeArtifactId) : undefined;
    const activeRefactorings = activeArtifact ? projectRefactoringsFor(activeArtifact.id) : [];
    const runRefactoring = toolsRefactoringEntry(activeArtifact, activeRefactorings);
    const runRefactoringEntry: MenuEntry = {id: 'tools_run_refactoring', name: runRefactoring.label,
        icon: <i className="bi bi-arrow-repeat" />, disabled: runRefactoring.disabled, title: runRefactoring.title,
        subItems: runRefactoring.disabled || !activeArtifact ? undefined : activeRefactorings.map(r => {
            const choice = refactoringChoice(r);
            return {id: 'tools_run_refactoring_' + r.id, name: choice.label, disabled: choice.disabled, title: choice.title,
                icon: <i className="bi bi-arrow-repeat" />,
                function: choice.disabled ? undefined : () => { void runScriptOnModel(r.text, activeArtifact.id); }};
        })};
    const isDashboard = !project;
    const isProject = !!project;
    const isFavorite = project?.isFavorite;

    const items: MenuEntry[] = [
        // Jjodel Menu
        {name: 'Jjodel',
            subItems: [
                {name: 'About Jjodel', function: () => {AboutDialogController.open();}, icon: <i className="bi bi-shield" />},
                {name: 'Roadmap', function: () => open('https://github.com/jjodel-modeling/jjodel-frontend/milestones'), icon: <i className="bi bi-calendar3" />},
                {name: 'divisor'},
                {name: 'Sign-out', function: async () => {
                    if (isProjectModified()) {
                        U.dialog('You are about to log out without saving your project. Do you want to proceed?', 'logout', async () => {
                            await AuthApi.logout();
                        });
                    } else {
                        await AuthApi.logout();
                    }
                }, icon: <i className="bi bi-box-arrow-right" />, shortcutPills: formatShortcutPills(SHORTCUTS.SIGN_OUT)}
            ]},

        /* File */

        {name: 'File',
            subItems: [
                /* New › (handoff §6, R-LIB-18, cut to 3.2 by R-LIB-20: no built-in notations). Advanced adds
                   Metamodel, Viewpoint and Transformation; outside a project only Project… and From template… act. */
                {name: 'New', icon: <i className="bi bi-plus-circle" />,
                    subItems: consumer ? [newModel] : [
                        {name: 'Project…',
                            function: newProjectFromMenu,
                            icon: <i className="bi bi-file-earmark-plus" />,
                            shortcutPills: formatShortcutPills(SHORTCUTS.NEW),
                        },
                        {name: 'divisor'},
                        !props.advanced ? null : {name: 'Metamodel', icon: <i className="bi bi-diagram-3" />, disabled: !project,
                            function: ()=> { project && createM2(project); }, shortcutPills: formatShortcutPills(SHORTCUTS.NEW_METAMODEL)},
                        newModel,
                        !props.advanced ? null : {name: 'Viewpoint', icon: <i className="bi bi-eye" />, disabled: !project,
                            function: () => { if (project) dispatchToProjectEditor(JjodelEvents.CREATE_VIEWPOINT); }},
                        // The transformation dialog needs a source and a target metamodel, as in the app-bar New document menu.
                        !props.advanced ? null : {name: 'Transformation', icon: <i className="bi bi-arrow-left-right" />, disabled: !project || metamodels.length === 0,
                            function: () => { if (project && metamodels.length) dispatchToProjectEditor(JjodelEvents.OPEN_NEW_TRANSFORMATION_DIALOG); }},
                        {name: 'divisor'},
                        {name: 'From template…', icon: <i className="bi bi-grid-3x3-gap" />, function: () => R.navigate('/templates')},
                    ]
                },
                {name: 'Recent Projects', icon: <i className="bi bi-clock-history" />, subItems: recentProjects},

                /* Import Project */
                isProject ? null : {name: 'Import Project', function: ProjectsApi.import, icon: <i className="bi bi-upload" />},
                isDashboard ? null : {name: 'divisor'},

                /* Save Project */
                isDashboard ? null : {name: 'Save Project',
                    // SAVE1: il blocco che stava qui e' diventato
                    // `saveProjectWithFeedback`. Il menu ci guadagna il
                    // ripristino di `isLoading` sul ramo di errore, che qui
                    // mancava.
                    function: () => { void saveProjectWithFeedback(project); }
                    , icon: <i className="bi bi-floppy" />, shortcutPills: formatShortcutPills(SHORTCUTS.SAVE)},

                isDashboard ? null : {name: 'Download Project', function: async()=> {
                        if (project) {
                            let dproject = await ProjectsApi.save(project);
                            U.download(`${project.name}.jjodel`, JSON.stringify(buildProjectExportJson(dproject as unknown as Record<string, unknown>, getRuntimeMegamodel(project.id))));
                        }
                    }, icon: <i className="bi bi-download" />},

                /* Export Canvas as Image */
                isDashboard ? null : {name: 'Export Canvas', icon: <i className="bi bi-image" />,
                    disabled: metamodels.length === 0,
                    subItems: [
                        {name: 'Export as PNG', function: () => window.dispatchEvent(new CustomEvent(JjodelEvents.EXPORT_CANVAS, { detail: { format: 'png' } })), icon: <i className="bi bi-file-image" />, disabled: metamodels.length === 0},
                        {name: 'Export as JPEG', function: () => window.dispatchEvent(new CustomEvent(JjodelEvents.EXPORT_CANVAS, { detail: { format: 'jpeg' } })), icon: <i className="bi bi-file-image" />, disabled: metamodels.length === 0},
                        {name: 'Export as SVG', function: () => window.dispatchEvent(new CustomEvent(JjodelEvents.EXPORT_CANVAS, { detail: { format: 'svg' } })), icon: <i className="bi bi-filetype-svg" />, disabled: metamodels.length === 0},
                        {name: 'divisor'},
                        {name: 'Copy to Clipboard', function: () => window.dispatchEvent(new CustomEvent(JjodelEvents.EXPORT_CANVAS, { detail: { format: 'clipboard' } })), icon: <i className="bi bi-clipboard" />, disabled: metamodels.length === 0},
                    ]
                },
                isDashboard ? null : {name: 'divisor'},

                isDashboard ? null : {name: 'Close Project', function: async() => {
    if (isProjectModified()) {
        U.dialog2(
            'Unsaved changes',
            'You have unsaved changes. What do you want to do?',
            [
                { txt: 'Cancel' },
                { txt: "Don't save", action: CloseProject as any },
                { txt: 'Save & Exit', action: (() => SaveAndCloseProject(project)) as any }
            ]
        );
    } else {
        CloseProject();
    }
}, icon: <i className="bi bi-x-lg" />, shortcutPills: formatShortcutPills(SHORTCUTS.CLOSE)},

                /* Delete Project - temporarily disabled */
                isDashboard ? null : {name: 'Delete Project', function: placeholder, icon: <i className="bi bi-trash" />, disabled: true},

            ]},


        /* Edit - editor-only items hidden on dashboard; Copy Public Link is a permanent stub */
        {name: 'Edit',
            subItems: [
                isDashboard ? null : {name: 'Undo', icon: <i className="bi bi-arrow-counterclockwise" />, shortcutPills: formatShortcutPills(SHORTCUTS.UNDO)},
                isDashboard ? null : {name: 'Redo', icon: <i className="bi bi-arrow-clockwise" />, shortcutPills: getRedoShortcutPills(), subItems:[{name:"i"}]},
                isDashboard ? null : {name: 'divisor', function: placeholder},
                isDashboard ? null : {name: (isFavorite ? 'Remove from' : 'Add to') +' Favorites', function: ()=> ProjectsApi.favorite(project?.__raw as DProject),
                    icon: <i className={`bi ${isFavorite ? 'bi-star-fill' : 'bi-star'}`} />},
                {name: 'Copy Public Link', function: placeholder, icon: <i className="bi bi-link-45deg" />, shortcutPills: formatShortcutPills(SHORTCUTS.COPY_LINK), disabled: true}
            ]
        },

        /* View - always visible, items disabled on dashboard */
        {name: 'View',
            subItems: [
                {name: props.advanced ? 'Switch to Basic Mode' : 'Switch to Advanced Mode',
                    function: toggleAdvancedMode,
                    icon: props.advanced ? <i className="bi bi-sliders" /> : <i className="bi bi-lightning-charge" />,
                    shortcutPills: formatShortcutPills(SHORTCUTS.ADVANCED_MODE)
                },
                {name: 'divisor', function: placeholder},
                {name: 'Zoom-in',
                    function: () => performGraphZoom(metamodels, 'in'),
                    icon: <i className="bi bi-zoom-in" />,
                    shortcutPills: formatShortcutPills(SHORTCUTS.ZOOM_IN),
                    disabled: isDashboard
                },
                {name: 'Zoom-out',
                    function: () => performGraphZoom(metamodels, 'out'),
                    icon: <i className="bi bi-zoom-out" />,
                    shortcutPills: formatShortcutPills(SHORTCUTS.ZOOM_OUT),
                    disabled: isDashboard
                },
                {name: 'Reset Zoom',
                    function: () => performGraphZoom(metamodels, 'reset'),
                    icon: <i className="bi bi-arrow-counterclockwise" />,
                    shortcutPills: formatShortcutPills(SHORTCUTS.ZOOM_RESET),
                    disabled: isDashboard
                },
                {name: 'divisor', function: placeholder},
                /* View settings of the active diagram, in Basic and Advanced alike (P-2026-11-20-2310): the syntax
                   chip of its editor bar opens the same list. */
                {id: 'view_syntax', name: 'Syntax',
                    icon: <i className="bi bi-diagram-3" />,
                    disabled: !activeCanvasView,
                    title: activeCanvasView ? undefined : NO_CANVAS_TITLE,
                    subItems: activeCanvasView ? viewChoiceEntries(syntaxChoices(activeCanvasView)) : undefined
                },
                /* Style (P-2026-11-30-1438): the node style of the abstract syntax, per tab, beside Colors. */
                {id: 'view_style', name: 'Style',
                    icon: <i className="bi bi-window" />,
                    disabled: !activeCanvasView,
                    title: activeCanvasView ? undefined : NO_CANVAS_TITLE,
                    subItems: activeCanvasView ? viewChoiceEntries(styleChoices(activeCanvasView)) : undefined
                },
                {id: 'view_colors', name: 'Colors',
                    icon: <i className="bi bi-palette" />,
                    disabled: !activeCanvasView,
                    title: activeCanvasView ? undefined : NO_CANVAS_TITLE,
                    subItems: activeCanvasView ? viewChoiceEntries(colorChoices(activeCanvasView)) : undefined
                },
                /* Show members (P-2026-11-29-1741): per tab, the same entry the chip lists below the notations. */
                activeCanvasView ? viewChoiceEntries([showMembersChoice(activeCanvasView)])[0] : {id: 'view_show_members', name: 'Show members',
                    icon: <i className="bi bi-card-list" />,
                    disabled: true,
                    title: NO_CANVAS_TITLE
                },
                {name: 'divisor', function: placeholder},
                {name: `${isFullscreen ? 'Exit Fullscreen Mode' : 'Fullscreen Mode [F11]'}`, function: toggleFullScreen, icon: <i className="bi bi-arrows-fullscreen" />},
                {name: 'divisor', function: placeholder},
                /* Advanced-only: singleton instances are an expert concept */
                !props.advanced ? null : {name: showSingletons ? 'Show singleton instances  \u2713' : 'Show singleton instances',
                    function: toggleShowSingletons,
                    icon: <i className={`bi ${showSingletons ? 'bi-diamond-fill' : 'bi-diamond'}`} />,
                    disabled: isDashboard || !isActiveTabModel
                },
                {name: showEdgeLabels ? 'Show edge labels  \u2713' : 'Show edge labels',
                    function: toggleShowEdgeLabels,
                    icon: <i className={`bi ${showEdgeLabels ? 'bi-tag-fill' : 'bi-tag'}`} />,
                    shortcutPills: formatShortcutPills(SHORTCUTS.SHOW_EDGE_LABELS),
                    disabled: isDashboard
                },
                {name: showBackground ? 'Show background  \u2713' : 'Show background',
                    function: toggleShowBackground,
                    icon: <i className={`bi ${showBackground ? 'bi-image-fill' : 'bi-image'}`} />,
                    shortcutPills: formatShortcutPills(SHORTCUTS.SHOW_BACKGROUND),
                    disabled: isDashboard
                },
                {name: gridVisible ? 'Show dot grid  \u2713' : 'Show dot grid',
                    function: toggleGridVisible,
                    icon: <i className={`bi ${gridVisible ? 'bi-grid-3x3-gap-fill' : 'bi-grid-3x3-gap'}`} />,
                    shortcutPills: formatShortcutPills(SHORTCUTS.SHOW_DOT_GRID),
                    disabled: isDashboard
                },
                {name: minimapVisible ? 'Show minimap  \u2713' : 'Show minimap',
                    function: toggleMinimapVisible,
                    icon: <i className={`bi ${minimapVisible ? 'bi-map-fill' : 'bi-map'}`} />,
                    disabled: isDashboard
                },
                {name: highlightMode ? 'Highlight mode  \u2713' : 'Highlight mode',
                    function: toggleHighlightMode,
                    icon: <i className="bi bi-highlighter" />,
                    disabled: isDashboard
                },
            ]
        },

        /* Tools - hidden entirely on dashboard, in Basic mode, and in consumer mode (#157 F3b);
           in editor with no metamodels shows only empty-state hint */
        (isDashboard || !props.advanced || consumer) ? null : {name: 'Tools',
            subItems: [
                runRefactoringEntry,
                {name: 'divisor'},
                ...(metamodels.length === 0 ? [
                    {name: 'No metamodel tools', disabled: true, icon: <i className="bi bi-tools" />}
                ] : []),
                // Environment Generation - hidden when no metamodels
                ...(metamodels.length === 0 ? [] : [
                    {name: 'Configure Environment...',
                        function: () => {
                            window.dispatchEvent(new CustomEvent(EnvGenEvents.OPEN_WIZARD));
                        },
                        icon: <i className="bi bi-box-seam" />
                    },
                    {name: 'divisor'},
                    {name: 'Polymetric View',
                        function: () => {
                            window.dispatchEvent(new CustomEvent(JjodelEvents.OPEN_POLYMETRIC));
                        },
                        icon: <i className="bi bi-grid-3x3-gap" />
                    },
                    ...(importEbnfEntry ? [{name: 'divisor'}, importEbnfEntry] : []),
                ])
            ]
        },

        /* Endpoints (#186, R-CFG-5) - the stand-alone environment's window, opened on a tab through the
           event ProjectEditor listens to; hidden on dashboard and in consumer mode, shown in Basic and Advanced */
        (isDashboard || consumer) ? null : {name: 'Endpoints',
            subItems: [
                {name: 'Editable metaclasses',
                    function: () => {
                        window.dispatchEvent(new CustomEvent(EnvGenEvents.OPEN_WIZARD, { detail: { tab: 'metaclasses' } }));
                    },
                    icon: <i className="bi bi-grid-1x2" />
                },
                {name: 'Roles',
                    function: () => {
                        window.dispatchEvent(new CustomEvent(EnvGenEvents.OPEN_WIZARD, { detail: { tab: 'roles' } }));
                    },
                    icon: <i className="bi bi-people" />
                },
            ]
        },

        /* Analyze - Live Validation/Validate are permanent stubs; advanced items hidden on dashboard;
           hidden entirely in consumer mode (#157 F3b: validation is a developer concern) */
        consumer ? null : {name: 'Analyze',
            subItems: [
                {name: 'Live Validation', function: placeholder, icon: <i className="bi bi-check-circle" />, disabled: true},
                {name: 'Validate', function: placeholder, icon: <i className="bi bi-clipboard-check" />, disabled: true},
                // Advanced-only items below (additionally hidden on dashboard)
                ...(props.advanced ? [
                    isDashboard ? null : {name: 'divisor', function: placeholder},
                    (isDashboard || metamodels.length === 0) ? null : {name: 'M2 Analytics', function: openM2Analytics, icon: <i className="bi bi-graph-up" />},
                    isDashboard ? null : {name: 'Check integrity', function: ()=> VersionFixer.autocorrect(undefined, true, true), icon: <i className="bi bi-tools" />},
                ] : []),
            ]
        },

        // Help is now a separate component (HelpMenu) on the right side

    ];


    let itemsToRegister: MenuEntry[] = items; // [...items]; // [...dashboardItems, ...projectItems];
    let keybindings = U.flattenObjectByKey(itemsToRegister, 'subItems')
        .filter(e=> e && (e.keystroke?.length) && !e.disabled);
    Keystrokes.register('#root', 'navbar', keybindings);


    // MainLogo inlined below — defining it as a function component inside render
    // caused React to unmount/remount it on every re-render, making the <img> flicker.

    // Help dropdown menu items (inlined to avoid inner component flicker)
    const helpMenuMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const helpMenuModKey = helpMenuMac ? '\u2318' : 'Ctrl';
    const helpItems: MenuEntry[] = [
        {name: 'Keyboard Shortcuts', function: () => setShowShortcutsReference(true), icon: <i className="bi bi-keyboard" />, keystroke: [helpMenuModKey, '?']},
        {name: 'divisor'},
        {name: 'What\'s New in Jjodel', function: ()=> open("https://github.com/jjodel-modeling/jjodel-frontend/releases"), icon: <i className="bi bi-bell" />},
        {name: 'Tips', function: () => window.dispatchEvent(new CustomEvent(JjodelEvents.TIPS_BROWSER_OPEN)), icon: <i className="bi bi-lightbulb" />},
        {name: 'Homepage', function: ()=> open("https://jjodel.io"), icon: <i className="bi bi-house" />},
        {name: 'divisor'},
        {name: 'Learn Jjodel', function: ()=> open("https://docs.jjodel.io/getting-started/"), icon: <i className="bi bi-infinity" />},
        {name: 'Getting Started', function: ()=> open("https://docs.jjodel.io/getting-started/"), icon: <i className="bi bi-rocket-takeoff" />},
        {name: 'User Guide', function: ()=> open('https://docs.jjodel.io/user-guide/dashboard/'), icon: <i className="bi bi-journal-text" />},
        {name: 'Glossary', function: ()=> open('https://docs.jjodel.io/concepts/glossary/'), icon: <i className="bi bi-book" />},
        {name: 'FAQ', function: ()=> open('https://docs.jjodel.io/faq/'), icon: <i className="bi bi-chat-left-dots" />},
        {name: 'divisor'},
        {name: 'Support', icon: <i className="bi bi-life-preserver" />,
            subItems: [
                {name: 'Report a Bug', function: ()=> open('https://github.com/jjodel-modeling/jjodel-frontend/issues/new?labels=bug'), icon: <i className="bi bi-bug" />},
                {name: 'Request a Feature', function: ()=> open('https://github.com/jjodel-modeling/jjodel-frontend/issues/new?labels=enhancement'), icon: <i className="bi bi-hand-index" />},
                {name: 'Contact', function: ()=> open('mailto:info@jjodel.io'), icon: <i className="bi bi-envelope" />}
            ]}
    ];

    // Commands inlined below to avoid inner component flicker

    // TreeViewToggle and LayoutControls were inner components that are no longer rendered
    // (TreeView renders nothing, LayoutControls moved to EditorV2 Toolbar).

    // UserMenu — inlined below to avoid inner component flicker.
    // Hooks (useGlobalDrawer, useSettingsModal, useAvatar) are hoisted above.
    const userName = `${user?.name || ''} ${user?.surname || ''}`.trim();
    const userEmail = user?.email || '';
    const userInitials = userName.split(' ').map(n => n[0] || '').join('');

    // ─── Group strips (multi-tab lane 2b, R-MT-30) ───
    // Each editor group shows rc-dock's own tab bar; the app bar no longer lists tabs. This loop reads the tabs of
    // every group and writes on rc-dock's tab element what the app bar tab showed: the badge, the
    // `<model> · <viewpoint>` title and the tooltip (`decorateGroupTab`). Attributes only: the element is rc-dock's.
    // `html[data-group-strips]` shows the strips: a project open, and not in consumer, where there are no tabs (R5).
    useEffect(() => {
        const root = document.documentElement;
        if (project && !consumer) root.setAttribute('data-group-strips', 'on');
        else root.removeAttribute('data-group-strips');
        return () => root.removeAttribute('data-group-strips');
    }, [project, consumer]);

    // Sync the strip decorations from DockManager on layout changes
    useEffect(() => {
        const syncTabs = () => {
            if (!DockManager.dock) return;
            try {
                const layout = DockManager.dock.getLayout();
                const groups = modelGroups(layout);
                if (!groups.length) return;

                const tabs: any[] = groups.flatMap(g => g.tabs);
                const shownIds = new Set(groups.map(g => g.activeId || g.tabs[0]?.id));
                const panelOf = new Map<string, string>();
                groups.forEach(g => g.tabs.forEach(t => { if (t.id && g.id) panelOf.set(t.id, g.id); }));
                const state = store.getState();

                type TabListItem = { id: string; title: string; type: string; active: boolean; closable: boolean; viewpoint?: string };
                const tabList: TabListItem[] = (tabs.map((tab: any): TabListItem | null => {
                    const id = tab.id || '';
                    let title = '';
                    let type = 'project';
                    let closable = tab.closable !== false;

                    // Determine type and title from tab ID
                    if (id.startsWith('DockComponent_rightbar_')) {
                        // Project summary tab
                        title = project?.name || 'Project';
                        type = 'project';
                    } else if (id.startsWith('jjtl_')) {
                        type = 'transformation';
                        // Try to find transformation name
                        const rawTitle = tab.title;
                        if (typeof rawTitle === 'string') {
                            title = rawTitle;
                        } else if (rawTitle?.props?.children) {
                            // React element — extract text
                            const children = rawTitle.props.children;
                            if (Array.isArray(children)) {
                                title = children.filter((c: any) => typeof c === 'string').join('');
                            } else if (typeof children === 'string') {
                                title = children;
                            }
                        }
                        if (!title) title = 'Transformation';
                    } else if (id.startsWith('doc_')) {
                        type = 'documentation';
                        title = 'Documentation';
                    } else if (id.startsWith(MANAGER_TAB_PREFIX)) {
                        // Instance manager. Without this branch the id falls through to
                        // the model lookup below, misses (the id is prefixed), and the
                        // tab is dropped from the strip as a ghost — measured: the tab
                        // opened, was active, and had no way back to it or to close it.
                        // Same shape as the four prefixes above; the title repeats the
                        // one TabDataMaker builds, because this strip reads ids, not JSX.
                        type = 'manager';
                        const mid = modelIdOfManagerTab(id);
                        const rawModel = mid ? ((state as any)[mid] || (state as any).idlookup?.[mid]) : null;
                        // A manager whose model is gone is a ghost like any other: drop
                        // it rather than print a placeholder (the model branch's rule).
                        if (!rawModel) return null;
                        title = `${rawModel.name || 'Unnamed'} Instances`;
                    } else if (id.startsWith('codegen_tpl_')) {
                        // A generator tab (codegen, P-2026-10-25-1200), docked here when no canvas
                        // was. This file is eager and imports no generator module: the tab carries
                        // its title and its close (openTemplateEditor.ts). rc-dock's own close is
                        // off on it, its close asks before dropping drafts, so the strip offers it.
                        // A tab with no title (metamodel or generator gone) is a ghost.
                        type = 'generator';
                        const named = typeof tab.appBarTitle === 'function' ? tab.appBarTitle() : null;
                        if (typeof named !== 'string' || !named) return null;
                        title = named;
                        closable = true;
                    } else if (id.startsWith('txt_')) {
                        // A Text tab (R-TXT-23, P-2026-11-02-0040 and 0045): a model's text, or the text of a new
                        // model. Its module is lazy, so the tab carries its title (openTextualTab.tsx); a tab with
                        // no title (model or metamodel gone) is a ghost, as the generator's.
                        type = 'textual';
                        const named = typeof tab.appBarTitle === 'function' ? tab.appBarTitle() : null;
                        if (typeof named !== 'string' || !named) return null;
                        title = named;
                    } else if (id.startsWith('vp_')) {
                        type = 'viewpoint';
                        // Extract title from React element or look up viewpoint
                        const vpId = id.slice(3); // strip 'vp_' prefix
                        const rawVp = (state as any)[vpId] || (state as any).idlookup?.[vpId];
                        title = rawVp?.name || 'Viewpoint';
                        if (!title || title === 'Viewpoint') {
                            // Try extracting from tab title JSX
                            const rawTitle = tab.title;
                            if (rawTitle?.props?.children) {
                                const children = rawTitle.props.children;
                                if (Array.isArray(children)) {
                                    title = children.filter((c: any) => typeof c === 'string').join('').trim() || 'Viewpoint';
                                } else if (typeof children === 'string') {
                                    title = children;
                                }
                            }
                        }
                    } else {
                        // Model/Metamodel — look up in state. If the id does not resolve,
                        // the backing DModel was deleted (or never existed) and the tab is
                        // a ghost: skip it instead of fabricating a placeholder "Unnamed M".
                        // Same existence-check pattern used in ProjectEditor.tsx:2343.
                        const raw = (state as any)[modelOfTabId(id)] || (state as any).idlookup?.[modelOfTabId(id)];
                        if (raw) {
                            title = raw.name || 'Unnamed';
                            type = raw.isMetamodel ? 'metamodel' : 'model';
                        } else {
                            return null;
                        }
                    }

                    return { id, title, type, active: shownIds.has(id), closable };
                }) as (TabListItem | null)[]).filter((t): t is TabListItem => t !== null);

                // A generator tab beside the canvas (codegen) is in a panel of its own rc-dock group, which shows its own
                // strip (DockManagerStyles.scss); a model tab beside another is in a group of its own, read above.

                // Two tabs on one model or metamodel (R-MT-31) read `<model> · <viewpoint>` (multi-tab L6c, P-2026-11-08-1855). A tab's viewpoint is its
                // editor's state, and this strip reads it where the editor shows it; a tab with no editor mounted keeps the plain name.
                const tabsPerModel = new Map<string, number>();
                const isCanvasTab = (t: TabListItem) => t.type === 'model' || t.type === 'metamodel';
                tabList.forEach(t => { if (isCanvasTab(t)) tabsPerModel.set(modelOfTabId(t.id), (tabsPerModel.get(modelOfTabId(t.id)) || 0) + 1); });
                tabList.forEach(t => {
                    if (!isCanvasTab(t) || (tabsPerModel.get(modelOfTabId(t.id)) || 0) < 2) return;
                    const pane = document.querySelector(`[role="tabpanel"][aria-labelledby$="-tab-${CSS.escape(t.id)}"]`);
                    const viewpoint = pane?.querySelector('.toolbar-viewpoint-trigger__label')?.textContent?.trim();
                    if (viewpoint) { t.title = `${t.title} · ${viewpoint}`; t.viewpoint = viewpoint; }
                });

                tabList.forEach(t => {
                    const panelId = panelOf.get(t.id);
                    if (panelId) decorateGroupTab(panelId, t, getTabBadge(t.type), getTabTypeLabel(t.type));
                });
                // A group whose only tab is the project summary (not on the strip, Q4) shows no empty strip.
                groups.forEach(g => {
                    const el = g.id ? document.querySelector(`.dock-panel[data-dockid="${CSS.escape(g.id)}"]`) : null;
                    if (el) setOrDrop(el, 'data-jj-strip-empty', g.tabs.every(t => t.id === SUMMARY_TAB_ID) ? 'on' : null);
                });
            } catch (e) {
                // Ignore errors during sync
            }
        };

        // Sync on layout changes
        const handleActiveTab = () => setTimeout(syncTabs, 50);
        window.addEventListener(JjodelEvents.ACTIVE_TAB, handleActiveTab);

        // Initial sync
        const initialTimer = setTimeout(syncTabs, 200);
        // Periodic sync (layout changes don't always fire events)
        const interval = setInterval(syncTabs, 1000);

        return () => {
            window.removeEventListener(JjodelEvents.ACTIVE_TAB, handleActiveTab);
            clearTimeout(initialTimer);
            clearInterval(interval);
        };
    }, [project]);

    const handleTabClick2 = useCallback((tabId: string) => {
        if (!DockManager.dock) return;
        try {
            const layout = DockManager.dock.getLayout();
            const modelsPanel = layout?.dockbox?.children?.[0];
            if (modelsPanel) {
                const updated = JSON.parse(JSON.stringify(layout));
                updated.dockbox.children[0].activeId = tabId;
                DockManager.dock.loadLayout(updated);
            }
        } catch (e) {
            console.warn('[Navbar] Error switching tab:', e);
        }
    }, []);

    // The right-click menu of a metamodel or model tab (R-JJD-14), now on the group strips: rc-dock's tab carries
    // the kind and the id `decorateGroupTab` wrote on it.
    useEffect(() => {
        if (!project || consumer) return;
        const onContextMenu = (e: MouseEvent) => {
            const btn = (e.target as Element | null)?.closest?.('.dock-panel.dock-style-models [role="tab"][data-jj-tab-id]');
            const kind = btn?.getAttribute('data-jj-kind');
            const tabId = btn?.getAttribute('data-jj-tab-id');
            if (!tabId || (kind !== 'metamodel' && kind !== 'model')) return;
            e.preventDefault();
            setArtifactMenu({ modelId: modelOfTabId(tabId), x: e.clientX, y: e.clientY });
        };
        document.addEventListener('contextmenu', onContextMenu);
        return () => document.removeEventListener('contextmenu', onContextMenu);
    }, [project, consumer]);

    // Tab type badge letter or icon
    const getTabBadge = (type: string): { letter: string; icon?: string; className: string } => {
        switch (type) {
            case 'metamodel': return { letter: 'M', className: 'appbar-tab__badge--metamodel' };
            case 'model': return { letter: 'm', className: 'appbar-tab__badge--model' };
            case 'transformation': return { letter: 'T', className: 'appbar-tab__badge--transformation' };
            case 'documentation': return { letter: 'D', className: 'appbar-tab__badge--documentation' };
            // The manager's subject IS a model, so it takes the model badge colour and
            // says which of the two surfaces it is with the icon — the same `bi-table`
            // that opens it from the project rail.
            case 'manager': return { letter: '', icon: 'bi-table', className: 'appbar-tab__badge--model' };
            case 'viewpoint': return { letter: 'V', className: 'appbar-tab__badge--viewpoint' };
            case 'generator': return { letter: '', icon: 'bi-code-slash', className: 'appbar-tab__badge--generator' };
            // A Text tab (R-TXT-25 (4)): a model's text, so the model colour, as the manager's, with the glyph its
            // own header shows.
            case 'textual': return { letter: '', icon: 'bi-file-earmark-text', className: 'appbar-tab__badge--model' };
            default: return { letter: '', className: '' };
        }
    };

    // Human-readable artifact type for tab tooltips (e.g. "SM2PN — JjTL Transformation").
    const getTabTypeLabel = (type: string): string => {
        switch (type) {
            case 'metamodel': return 'Metamodel';
            case 'model': return 'Model';
            case 'transformation': return 'JjTL Transformation';
            case 'viewpoint': return 'Viewpoint';
            case 'manager': return 'Instance manager';
            case 'generator': return 'Generator';
            case 'textual': return 'Text';
            default: return '';
        }
    };

    /** The right-click menu of a metamodel or model tab: «Run refactoring…» (R-JJD-14). */
    const [artifactMenu, setArtifactMenu] = useState<{ modelId: string; x: number; y: number } | null>(null);
    const closeArtifactMenu = useCallback(() => setArtifactMenu(null), []);
    /** #157 R1 — the topbar «Save» is busy for the duration of one save, nothing more. */
    const [savingProject, setSavingProject] = useState(false);
    const saveFromTopbar = async () => {
        if (savingProject || !project) return;
        setSavingProject(true);
        try {
            await saveProjectWithFeedback(project);
        } finally {
            setSavingProject(false);
        }
    };

    return(<>
        <nav id={'navbar'} className={'w-100 nav-container d-flex appbar'}>
            {/* #157 R5: inert in consumer — the catalogue is the developer's (decision of 2026-10-01). */}
            <div className='nav-logo' onClick={() => { if (!consumer) R.navigate('/allProjects'); }}>
                <div className={"aligner"}>
                    <img
                        src={jjodelLogo}
                        alt="Jjodel"
                        className="nav-logo__image"
                    />
                </div>
            </div>
            <div className="appbar__sep" />
            {/* #157 R5 (mockup of @tmaog): no Jjodel/File/Edit/View menus in consumer. Ctrl/Cmd+S
                still saves: the shortcut reads the URL, not the menu. */}
            {!consumer && <MainMenu items={items} />}
            <section className='nav-commands d-flex'>
                {project && debuggerr ? <DebuggerComponent /> : null}
            </section>

            {/* Project label — click opens the project dashboard full screen over the editor groups, or closes it
                (P-2026-11-20-1632; Esc closes it too). Not in consumer (R5): there the Configurator is the page and
                there are no tabs. */}
            {project && !consumer && (
                <div
                    className="project-label"
                    onClick={() => DockManager.toggleDashboard()}
                    title="Project overview"
                >
                    <div className="project-icon">
                        <i className="bi bi-collection" />
                    </div>
                    <span className="project-name">{project.name || 'Unnamed'}</span>
                </div>
            )}

            {/* The tabs are on the group strips (lane 2b, R-MT-30); this box keeps the «+» new-document button and the
                tab right-click menu. Not in consumer (R5). */}
            {project && !consumer && (
                <div className="appbar-tabs">
                    {artifactMenu && (
                        <RunRefactoringMenu key={artifactMenu.modelId + artifactMenu.x + artifactMenu.y}
                                            modelId={artifactMenu.modelId} x={artifactMenu.x} y={artifactMenu.y}
                                            onClose={closeArtifactMenu} />
                    )}
                    {/* New document dropdown — trigger lives inside .appbar-tabs after the last tab.
                        The menu uses position:fixed (top/left computed from the trigger's
                        getBoundingClientRect) to escape .appbar-tabs { overflow: hidden } clipping. */}
                    <NewDocumentButton project={project} metamodels={metamodels} />
                </div>
            )}

            <div className="main-header-right">
                {/* DOC2 — l'ultimo salvataggio del progetto. Qui e non in testata al
                    Data Manager: l'autosave lo innesca il canvas, e lo stato di
                    salvataggio e' del progetto, non di una vista, quindi vale per
                    tutte le tab. Consumatore di `JjodelEvents.PROJECT_SAVED`, non
                    una seconda fonte di verita'; si rende da solo `null` finche' non
                    c'e' niente da raccontare. #187: not in consumer mode, where the save and its
                    status sit in the Configurator's element panel. */}
                {project && !consumer && <LastSavedIndicator />}
                {/* #157 R1 (field test 2026-09-29, decision of 2026-10-01): a visible «Save»
                    beside the save state, for developer and consumer alike. Fourth caller of
                    `saveProjectWithFeedback`, not a fourth save: menu, Ctrl/Cmd+S and the Data
                    Manager's button go through the same function. Always enabled but while
                    saving, as the Data Manager's: `U.isProjectModified` is not subscribable.
                    #187: the developer's only; Ctrl/Cmd+S still saves for the consumer. */}
                {project && !consumer && (
                    <button
                        type="button"
                        className="appbar-save"
                        title="Save the project (Ctrl/Cmd+S)"
                        disabled={savingProject}
                        onClick={saveFromTopbar}
                    >
                        <i className="bi bi-floppy" aria-hidden="true" /> Save
                    </button>
                )}
                {project && !consumer && <div className="appbar__sep" />}
                {/* Basic/Advanced mode switch — the single visible writer for the global
                    interface mode (2026-07-30). Replaces the former read-only level badge:
                    same state, now actionable in place instead of bouncing to Settings.
                    #187: not in consumer mode, and neither are the separators it leaves. */}
                {!consumer && (
                <div className="appbar-mode-switch" role="group" aria-label="Interface mode">
                    {(['basic', 'advanced'] as const).map((m) => (
                        <button
                            key={m}
                            type="button"
                            className={`appbar-mode-switch__opt${(m === 'advanced') === !!props.advanced ? ' appbar-mode-switch__opt--active' : ''}`}
                            onClick={() => selectInterfaceMode(m)}
                            aria-pressed={(m === 'advanced') === !!props.advanced}
                            title={m === 'basic' ? 'Basic — essential options only' : 'Advanced — all options and expert sections'}
                        >
                            {m === 'basic' ? 'Basic' : 'Advanced'}
                        </button>
                    ))}
                </div>
                )}
                {!consumer && <div className="appbar__sep" />}
                {/* Layout Controls moved to EditorV2 Toolbar */}
                {/* Tree View Toggle — currently renders nothing (commented out) */}
                {/* Divider */}
                {project && !consumer && <div className="appbar__sep" />}
                {/* Help menu — inlined */}
                <div className='nav-hamburger hoverable inline help-menu' tabIndex={0}>
                    <span className={'menu-title'}>
                        <i className="bi bi-question-circle" style={{marginRight: '6px'}} />
                        Help
                    </span>
                    <div className={'content context-menu'}>
                        <ul>
                            {helpItems.map((i, index) => i ? makeEntry(i, index) : null)}
                        </ul>
                    </div>
                </div>
                {/* User menu — inlined */}
                <div className='user-menu-container' id={'navusermenu'}>
                    <Menu
                        position={'left'}
                        trigger={<UserBadge name={userName} initials={userInitials} color={AVATAR_COLORS[avatarConfig.colorIndex].hex} icon={AVATAR_ICONS[avatarConfig.iconIndex]} />}
                    >
                        <UserHeader name={userName} email={userEmail} />
                        <Item icon={<i className="bi bi-grid" />} action={async()=> {
                            Collaborative.client.off('pullAction');
                            await Collaborative.client.disconnect();
                            U.resetState();
                            R.navigate('/allProjects');
                        }}>Dashboard</Item>
                        <Item icon={<i className="bi bi-person-circle" />} action={()=> {
                            openSettings('profile');
                        }}>Profile</Item>
                        <Item icon={<i className="bi bi-gear" />} action={()=> {
                            openSettings();
                        }}>Settings</Item>
                        <Item icon={<i className="bi bi-box-arrow-left" />} action={async ()=> {
                            if (isProjectModified()) {
                                U.dialog('You are about to log out without saving your project. Do you want to proceed?', 'logout', async ()=>{
                                    await AuthApi.logout();
                                    R.navigate('/auth');
                                });
                            } else {
                                await AuthApi.logout();
                                R.navigate('/auth');
                            }
                        }}>Sign out</Item>
                    </Menu>
                </div>
            </div>
        </nav>
        <AboutDialog />
        <AdvancedModeTutorial
            isOpen={showAdvancedTutorial}
            onClose={() => setShowAdvancedTutorial(false)}
        />
        <M2AnalyticsModal
            isOpen={showM2Analytics}
            onClose={() => setShowM2Analytics(false)}
            data={m2AnalyticsData}
        />
        <ShortcutsReference
            isOpen={showShortcutsReference}
            onClose={() => setShowShortcutsReference(false)}
        />
    </>);
}

interface OwnProps {}
interface StateProps {
    user: Pointer<DUser>;
    metamodels: Pointer<DModel>[];
    mmNames: string; // Joined with '|||' to avoid array reference changes causing re-renders
    version: DState['version'];
    advanced: boolean;
    debug: boolean;
    // NOTE: lastSelectedModelElement removed to prevent menu flickering
    // It's now accessed directly from store in the keyboard shortcut handler
}
interface DispatchProps {}
type AllProps = OwnProps & StateProps & DispatchProps;


function mapStateToProps(state: DState, ownProps: OwnProps): StateProps {
    const ret: StateProps = {} as FakeStateProps;
    // important: use only pointers here, do not set L elements in props.
    // otherwise navbar will update at EVERY state change.
    // other than performance, this would make "Analyze / Debug loops" impossible to click in case of loops.
    // because the dropdown is constantly re-created and disappears.
    ret.user = DUser.current;
    ret.metamodels = state.m2models;
    // Convert to string to avoid array reference changes causing re-renders
    // The string will be split back into array in the component
    ret.mmNames = L.fromArr(ret.metamodels).map((mm: any) => mm?.name).join('|||');
    ret.version = state.version;
    ret.advanced = state.advanced;
    ret.debug = state.debug;
    // NOTE: lastSelectedModelElement is now accessed directly from store in keyboard handler
    // to prevent menu flickering caused by frequent re-renders
    return ret;
}

function mapDispatchToProps(dispatch: Dispatch<any>): DispatchProps {
    const ret: DispatchProps = {};
    return ret;
}

const NavbarConnected = connect<StateProps, DispatchProps, OwnProps, DState>(
    mapStateToProps,
    mapDispatchToProps
)(NavbarComponent);

const Navbar = (props: OwnProps, children: ReactNode = []): ReactElement => {
    // @ts-ignore children
    return <NavbarConnected {...{...props, children}} />;
}

export {Navbar};
