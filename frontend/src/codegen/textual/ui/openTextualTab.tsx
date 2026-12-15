/**
 * openTextualTab — opens the Text tab of a model (R-TXT-23, slice T2b, P-2026-11-02-0040), and the Text tab of a new
 * model with «Create model» (slice T2c, P-2026-11-02-0045).
 *
 * The target of the toolbar picker's dynamic import (Toolbar.tsx `handleViewpointChange`, the textual entry of
 * dataManagerOption.ts) and of the left bar's «New model from text» (LeftBar.tsx): the ways into this directory from
 * the eager bundle (R-GEN-2, scripts/gates/check-codegen-lazy.ts). One tab per model, `txt_<modelId>`, and one per
 * metamodel for a new model, `txt_new_<metamodelId>`, opened through `DockManager.open` as the manager is, so a second
 * pick activates the open tab instead of mounting another; no change to DockManager or TabDataMaker. The title carries
 * `data-type="textual"`, not `model`: Dock.tsx `handleLayoutChange` reads that attribute, and `model` would announce
 * the tab's id as a model's. The app bar lists the tab by its `appBarTitle` (Navbar.tsx `syncTabs`), null once the
 * model or the metamodel is gone. The label is the picker's (dataManagerOption.ts `textualOptionLabel`), read live
 * from the store, so the language's name a record sets after the tab opened shows in the app bar too.
 *
 * `writeTextualSyntax` stores a metamodel's syntax annotations (syntaxRecord.ts), the one write of the record: the Text
 * tab's style picker calls it (step C3a, P-2026-11-04-0412), until the record's editing UI (step T4b).
 *
 * Beside the canvas (E9, R-TXT-54, P-2026-11-07-1208): opened while the model's canvas is shown, the tab docks in a
 * split to the right of the canvas's panel (canvasSelection.ts `dockBeside`, the generator tab's placement), so the
 * text and the canvas are on screen together; otherwise it opens where it did. The title carries `not-pinned`, the
 * marker of PinnableDock's tab header (MyRcDock.tsx `TabHeader`): the dock shows a panel only when it holds one
 * (DockManagerStyles.scss `.not-strip`), and the Text tab's panel beside the canvas holds no other tab.
 */

import type { DockLayout, TabData } from 'rc-dock';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import DockManager from '../../../components/abstract/DockManager';
import { activeGroup, modelGroups, withSplitRight } from '../../../components/abstract/tabs/dockGroups';
import { modelOfTabId } from '../../../components/abstract/tabs/modelTabId';
import { DUser, L, LPointerTargetable, U, store } from '../../../joiner';
import type { LModel, LProject } from '../../../joiner';
import { COMMIT } from '../../../redux/action/action';
import { beginUndoGroup, endUndoGroup } from '../../../redux/reducer/reducer';
import { buildPlanWorld } from '../../../jjscript/executor/planWorld';
import { applyAsOneStep } from '../../../components/editor-v2/preview/PreviewBar';
import { TEXTUAL_SYNTAX_KEY, textualLanguageNameOf, textualLanguageOf, textualOptionLabel } from '../../../components/editor-v2/dataManagerOption';
import { createM1, createM2 } from '../../../pages/components/Navbar';
import { JjScriptEvents } from '../../../events/registry';
import { toast } from '../../../components/Toast/toastDispatch';
import type { AppBarTabHooks } from '../../ui/generatorTabs';
import { dockBeside, keepBeside, panelOf, shownCanvas } from '../../ui/canvasSelection';
import type { SyntaxAnnotations } from '../annotations';
import { inverseEbnf } from '../ebnfInverse';
import { metamodelScript, recordWithIds } from '../ebnfImport';
import type { EbnfImportResult } from '../ebnfImport';
import { elementIdsOf, readSyntax, storedSyntax, syntaxPatch } from '../syntaxRecord';
import { deletionReferences, ebnfDelta, storedEbnf, TEXTUAL_EBNF_KEY } from '../ebnfDelta';
import { renameAnchors } from '../ebnfAnchors';
import { semanticsPlan } from '../ebnfSemantics';
import { firstDifferenceModuloDefaults, markDerived } from '../ebnfHints';
import type { OpsemRenameResult } from '../../../model/opsem/opsemRename';
import type { DeltaSet } from '../ebnfDelta';
import { ebnfTextWrite, storedEbnfDraft, TEXTUAL_EBNF_DRAFT_KEY } from '../ebnfDrafts';
import type { EbnfDelta, LostReference } from '../ebnfDelta';
import type { InverseIssue } from '../ebnfInverse';
import TextualTab, { LanguageTextTab, metamodelEbnf, NewTextualTab } from './TextualTab';
import type { LanguageTextMode, TextualSemanticsAccess } from './TextualTab';
import { languageRoute } from '../../../components/abstract/tabs/languageNavigate';
import { languageOutputRoute } from '../../../components/abstract/tabs/languageNavigate';
import type { LanguageInput } from '../../../components/abstract/tabs/languageOfTab';
import EbnfImportDialog from './EbnfImportDialog';
import type { EbnfImportDialogProps } from './EbnfImportDialog';
import EbnfTab, { EbnfTabTitle } from './EbnfTab';

/** The prefix of a Text tab's id. */
export const TEXTUAL_TAB_PREFIX = 'txt_';

export const textualTabId = (modelId: string): string => `${TEXTUAL_TAB_PREFIX}${modelId}`;

/** The id of the Text tab of a new model of `metamodelId`. */
export const newTextualTabId = (metamodelId: string): string => `${TEXTUAL_TAB_PREFIX}new_${metamodelId}`;

const lookupOf = (): Record<string, any> => (store.getState() as any)?.idlookup ?? {};
const nameOf = (o: any): string | null => (typeof o?.name === 'string' && o.name ? o.name : null);

/** The label of the metamodel `mm`'s textual entry: the language's name when its record sets one, else its name. */
const metamodelLabel = (mm: any): string => textualOptionLabel(nameOf(mm), textualLanguageOf(mm?._state?.[TEXTUAL_SYNTAX_KEY]));

/**
 * Stores `record` as the syntax annotations of the metamodel `metamodelId`: one `state` assignment, one undo step, as
 * a generator's Save (TemplateEditorTab.tsx). Nothing is written when the record is the stored one. False when the
 * metamodel is not in the store. Its callers: the Text tab's style picker, and Save of its Syntax mode (SyntaxForm.tsx,
 * step C2b), which writes the whole draft at once.
 */
export function writeTextualSyntax(metamodelId: string, record: SyntaxAnnotations): boolean {
    const lookup = lookupOf();
    if (!lookup[metamodelId]) return false;
    const patch = syntaxPatch(storedSyntax(lookup, metamodelId), record);
    if (patch) (LPointerTargetable.fromPointer(metamodelId as any) as any).state = patch;
    return true;
}

/**
 * The key of a metamodel's operational semantics text (OPS-10, memo §8): an annotation beside the syntax record, keyed
 * like it, one string. Lane L4 (P-2026-12-05-0343) stores the text as typed; the names-to-ids resolution of §8 is not built.
 */
export const TEXTUAL_SEMANTICS_KEY = 'textSemantics';

/** The semantics text stored on the metamodel `metamodelId`, '' when none. */
export function storedSemantics(lookup: Record<string, any>, metamodelId: string): string {
    const raw = lookup[metamodelId]?._state?.[TEXTUAL_SEMANTICS_KEY];
    return typeof raw === 'string' ? raw : '';
}

/**
 * Stores `text` as the semantics of the metamodel `metamodelId`: one `state` assignment holding the key alone, one
 * undo step, as `writeTextualSyntax`; nothing when the text is the stored one. False when the metamodel is not in the store.
 */
export function writeTextualSemantics(metamodelId: string, text: string): boolean {
    const lookup = lookupOf();
    if (!lookup[metamodelId]) return false;
    if (text !== storedSemantics(lookup, metamodelId)) (LPointerTargetable.fromPointer(metamodelId as any) as any).state = { [TEXTUAL_SEMANTICS_KEY]: text };
    return true;
}

/** How `openSemantics` asks a Text tab for its Semantics mode: the tab subscribes on mount, a request before it is kept. */
export interface SemanticsRequests {
    subscribe(tabId: string, open: () => void): () => void;
}

const pendingSemantics = new Set<string>();
const semanticsOpeners = new Map<string, () => void>();

export const semanticsRequests: SemanticsRequests = {
    subscribe(tabId, open) {
        semanticsOpeners.set(tabId, open);
        if (pendingSemantics.delete(tabId)) open();
        return () => { if (semanticsOpeners.get(tabId) === open) semanticsOpeners.delete(tabId); };
    },
};

/** What the Text tab's Semantics mode reads and writes. */
const SEMANTICS_ACCESS: TextualSemanticsAccess = { read: storedSemantics, write: writeTextualSemantics, requests: semanticsRequests };

/** The models of `metamodelId`, in lookup order. */
function modelIdsOf(lookup: Record<string, any>, metamodelId: string): string[] {
    const ids: string[] = [];
    for (const id in lookup) {
        const o = lookup[id];
        if (o?.className === 'DModel' && o.isMetamodel !== true && o.instanceof === metamodelId) ids.push(id);
    }
    return ids;
}

/**
 * The target of `jjodel:open-semantics` (the «Edit semantics…» of «Simulation roles», R-SIM-152): the Text tab of a
 * model of `metamodelId` in its Semantics mode, an open one first, else the first model's. False, with a toast when
 * the language has no model, when nothing opens.
 */
export function openSemantics(metamodelId: string): boolean {
    const dock = DockManager.dock;
    const lookup = lookupOf();
    if (!dock || !lookup[metamodelId]) return false;
    const models = modelIdsOf(lookup, metamodelId);
    if (models.length === 0) {
        toast.warning('Create a model of the language first: the semantics is edited in its Text tab.', 'Edit semantics');
        return false;
    }
    const modelId = models.find(id => !!dock.find(textualTabId(id))) ?? models[0];
    const tabId = textualTabId(modelId);
    const open = semanticsOpeners.get(tabId);
    if (open) open();
    else pendingSemantics.add(tabId);
    if (openTextualTabBeside(modelId)) return true;
    pendingSemantics.delete(tabId);
    return false;
}

/**
 * Where `openTextualTab` puts the Text tab of `modelId` (E9): `open-beside` when it is not open and the model's canvas
 * is the tab its panel shows, `move-beside` when it is open in that panel behind the canvas, `activate` when it is
 * open anywhere else (brought forward where it is, as before), `open` otherwise (the first panel, as before). Only the
 * model's own canvas counts: `shownCanvas` reads an empty lookup, so another model's editor shown in the panel does not.
 */
export type TextualPlacement = 'open-beside' | 'move-beside' | 'activate' | 'open';

export function textualPlacement(dock: DockLayout, modelId: string): TextualPlacement {
    const canvas = shownCanvas(dock, modelId, {});
    const panel = panelOf(dock, textualTabId(modelId));
    if (!panel) return canvas !== null ? 'open-beside' : 'open';
    return canvas !== null && panel === panelOf(dock, canvas) ? 'move-beside' : 'activate';
}

/**
 * Lane L5 (P-2026-12-05-0522): where `openTextualTabBeside` puts the Text tab, given the editor groups left to right (their
 * tab ids) and the index of the anchor group, the one showing the canvas. Already in another group: brought forward
 * there (`activate`). Otherwise into the group right of the anchor when there is one (`into`), else a Split Right of the
 * anchor (`split`). `none` without an anchor: the caller opens it as `openTextualTab` does.
 */
export type BesideGroupAction =
    | { readonly kind: 'none' }
    | { readonly kind: 'activate' }
    | { readonly kind: 'into'; readonly group: number }
    | { readonly kind: 'split'; readonly group: number };

export function besideGroupAction(groups: readonly (readonly string[])[], anchor: number, tabId: string): BesideGroupAction {
    if (anchor < 0 || anchor >= groups.length) return { kind: 'none' };
    const at = groups.findIndex(g => g.includes(tabId));
    if (at >= 0 && at !== anchor) return { kind: 'activate' };
    if (anchor + 1 < groups.length) return { kind: 'into', group: anchor + 1 };
    return { kind: 'split', group: anchor };
}

/**
 * Lane L5: the Text tab of `modelId` beside the canvas, in a group of its own, for «Edit semantics…» and for an
 * operational-semantics run, not as one more tab of the canvas's group (the note of P-2026-12-05-0343). The anchor is the
 * group holding a tab of the model, else the active group (the metamodel's canvas, where «Edit semantics…» is
 * pressed). False when the dock or the model is missing.
 */
export function openTextualTabBeside(modelId: string): boolean {
    const dock = DockManager.dock;
    const lookup = lookupOf();
    const model = modelId ? lookup[modelId] : undefined;
    if (!dock || !model) return false;
    const label = metamodelLabel(lookup[model.instanceof]);
    const id = textualTabId(modelId);
    const layout = dock.getLayout();
    const groups = modelGroups(layout);
    const own = groups.find(g => g.tabs.some(t => typeof t?.id === 'string' && t.id !== id && modelOfTabId(t.id) === modelId));
    const anchorGroup = own ?? activeGroup(layout);
    const action = besideGroupAction(groups.map(g => g.tabs.map(t => t?.id ?? '')), anchorGroup ? groups.indexOf(anchorGroup) : -1, id);
    if (action.kind === 'none' || action.kind === 'activate') return openTextualTab(modelId, label);
    const tab = (dock.find(id) as TabData | undefined) ?? textualTabOf(modelId, label);
    if (!tab) return false;
    const target = groups[action.group] as any;
    if (action.kind === 'into') dock.dockMove(tab, target, 'middle');
    else withSplitRight(() => dock.dockMove(tab, target, 'right'));
    return true;
}

/** The Text tab of `modelId`, titled with `label`; null when the model is missing. */
function textualTabOf(modelId: string, label: string): (TabData & AppBarTabHooks) | null {
    const model = lookupOf()[modelId];
    if (!model) return null;
    const id = textualTabId(modelId);
    const name = nameOf(model) ?? 'Unnamed';
    const appBar: AppBarTabHooks = {
        appBarTitle: () => {
            const lookup = lookupOf();
            const m = lookup[modelId];
            if (!m) return null;
            const live = lookup[m.instanceof] ? textualOptionLabel(nameOf(lookup[m.instanceof]), textualLanguageNameOf(lookup, modelId)) : label;
            return `${nameOf(m) ?? 'Unnamed'} · ${live}`;
        },
        requestClose: () => { DockManager.closeTab(id); },
    };
    const tab: TabData & AppBarTabHooks = {
        ...appBar,
        id,
        group: 'models',
        closable: true,
        title: <div className="tab-title active-on-mouseenter not-pinned" data-type="textual">{`${name} · ${label}`}</div>,
        content: <TextualTab key={id} modelId={modelId} label={label} tabId={id} writeSyntax={writeTextualSyntax} semantics={SEMANTICS_ACCESS} />,
    };
    return tab;
}

/** Opens, or brings forward, the Text tab of `modelId`, titled with `label`; false when the dock or the model is missing. */
export function openTextualTab(modelId: string, label: string): boolean {
    const dock = DockManager.dock;
    if (!dock || !modelId) return false;
    const tab = textualTabOf(modelId, label);
    if (!tab) return false;
    const placement = textualPlacement(dock, modelId);
    if (placement === 'open-beside' && dockBeside(dock, tab, modelId)) return true;
    if (placement === 'move-beside') keepBeside(dock, textualTabId(modelId), modelId);
    void DockManager.open('models', tab);
    return true;
}

/** The names of the metamodel's models, as `createM1` reads them. */
function modelNamesOf(lookup: Record<string, any>, metamodelId: string): string[] {
    const names: string[] = [];
    for (const id in lookup) {
        const o = lookup[id];
        if (o?.className === 'DModel' && o.isMetamodel !== true && o.instanceof === metamodelId && nameOf(o)) names.push(o.name);
    }
    return names;
}

/** The name a new model of `metamodelId` gets by default: the New model dialog's rule (NewModelDialog.tsx). */
function initialModelName(metamodelId: string): string {
    const taken = modelNamesOf(lookupOf(), metamodelId);
    return U.increaseEndingNumber('model_' + 1, false, false, n => taken.indexOf(n) >= 0);
}

/** Opens, or brings forward, the Text tab of a new model of `metamodelId`; false when the dock or the metamodel is missing. */
export function openNewModelTab(metamodelId: string): boolean {
    if (!DockManager.dock || !metamodelId) return false;
    const mm = lookupOf()[metamodelId];
    if (!mm) return false;
    const id = newTextualTabId(metamodelId);
    const label = metamodelLabel(mm);
    const appBar: AppBarTabHooks = {
        appBarTitle: () => (lookupOf()[metamodelId] ? `New model · ${metamodelLabel(lookupOf()[metamodelId])}` : null),
        requestClose: () => { DockManager.closeTab(id); },
    };
    const tab: TabData & AppBarTabHooks = {
        ...appBar,
        id,
        group: 'models',
        closable: true,
        title: <div className="tab-title active-on-mouseenter" data-type="textual">{`New model · ${label}`}</div>,
        content: (
            <NewTextualTab
                key={id}
                metamodelId={metamodelId}
                label={label}
                tabId={id}
                initialName={initialModelName(metamodelId)}
                onCreate={(name, script) => createModelFromText(metamodelId, name, script)}
                onImportEbnf={text => importEbnf(metamodelId, text)}
            />
        ),
    };
    void DockManager.open('models', tab);
    return true;
}

/** The root of the open «Import from EBNF» dialog of `openEbnfImportDialog`, null when none is open. */
let ebnfDialogRoot: Root | null = null;

/**
 * Opens «Import from EBNF» on the metamodel `metamodelId` from outside the new model tab (P-2026-12-04-1640): the
 * Megamodel tree's row menu and Tools of the top menu bar, reached by dynamic import as `openNewModelTab` (R-GEN-2).
 * The dialog and the runner are the tab's, unchanged: `EbnfImportDialog` in a React root of its own (it portals itself
 * to the body), `importEbnf` on Import, the root unmounted on close. One dialog at a time: a second call while one is
 * open does nothing. False when the metamodel is missing or a dialog is already open. The entries check the enabling
 * rule before calling (setting.ts `ebnfImportEntryBlocker`), and `importEbnf` refuses a non-empty metamodel anyway.
 */
export function openEbnfImportDialog(metamodelId: string): boolean {
    if (ebnfDialogRoot || !metamodelId || !lookupOf()[metamodelId]) return false;
    const root = createRoot(document.createElement('div'));
    ebnfDialogRoot = root;
    const close = () => {
        if (ebnfDialogRoot !== root) return;
        ebnfDialogRoot = null;
        // Unmounting from inside the dialog's own handler is deferred past React's commit.
        setTimeout(() => root.unmount(), 0);
    };
    root.render(<EbnfImportDialog onImport={text => importEbnf(metamodelId, text)} onClose={close} />);
    return true;
}

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** The canvas's first writes land within a few batch intervals (`U.UpdatingTimer`, 300 ms) of its mount. */
const CANVAS_SETTLE_MS = 300;
const CANVAS_SETTLES = 4;

/** The interval the store needs to resolve a new model's D-object: a few batch intervals (`U.UpdatingTimer`). */
const MODEL_WAIT_MS = 3000;

/**
 * Waits until the model is in the store with its metamodel and in the project's `models`, where the executor looks
 * for it (instance.ts `resolveTargetModel`): a script started before misses it, and its contained objects fail
 * (measured by the probe of P-2026-11-02-0235: 14 of 21 lines). False on timeout.
 */
async function modelInStore(modelId: string): Promise<boolean> {
    for (let waited = 0; waited <= MODEL_WAIT_MS; waited += 50) {
        COMMIT(undefined, false);
        await sleep(50);
        const models: LModel[] = (L.fromPointer(DUser.current) as any)?.project?.models ?? [];
        if (typeof lookupOf()[modelId]?.instanceof === 'string' && models.some(m => m?.id === modelId)) return true;
    }
    return false;
}

/**
 * Creates the model `name` of `metamodelId` and runs `script` on it, as one undo step: the model through `createM1`
 * (the New model dialog's creation), the objects through `applyAsOneStep` (the preview's Apply), in one undo group.
 * The user's gesture opens the D-layer history before the creation (R-UNDO-2, reducer.ts `isRelevantChangeCheck`),
 * or the model would not be in the step. The new model's canvas opens inside the group too, so its first writes
 * are in the same step. True when the model was created (a line that did not run is reported by a toast).
 */
export async function createModelFromText(metamodelId: string, name: string, script: string): Promise<boolean> {
    const project: LProject | undefined = (L.fromPointer(DUser.current) as any)?.project;
    const mm = L.fromPointer(metamodelId) as LModel | undefined;
    if (!project || !mm) {
        toast.error('The metamodel is no longer in the project.', 'New model from text');
        return false;
    }
    let model: LModel | null = null;
    let outcome = { applied: 0, failed: 0 };
    beginUndoGroup();
    U.userHasInteracted = true;
    try {
        model = createM1(project, mm, false, name);
        if (!(await modelInStore(model.id))) throw new Error('the model did not reach the store');
        if (script.trim()) {
            window.dispatchEvent(new CustomEvent(JjScriptEvents.EXECUTION_START, {
                detail: { script, commandCount: script.split('\n').length, mode: 'textual' },
            }));
            try {
                outcome = await applyAsOneStep({ script, modelId: model.id, world: buildPlanWorld(lookupOf() as any, model.id) });
            } finally {
                window.dispatchEvent(new CustomEvent(JjScriptEvents.EXECUTION_END, {
                    detail: { status: outcome.failed === 0 ? 'completed' : 'error' },
                }));
            }
        }
        U.isProjectModified = true;
        // The canvas opens inside the group (deviation from 0045's order, P-2026-11-02-0235): opened after it, the
        // sync layer's first writes (graph, vertices) landed as a second undo step, and one undo left the model.
        await DockManager.open2(model);
        for (let i = 0; i < CANVAS_SETTLES; i++) {
            COMMIT(undefined, false);
            await sleep(CANVAS_SETTLE_MS);
        }
    } catch (e) {
        toast.error(`The model could not be created: ${e instanceof Error ? e.message : String(e)}`, 'New model from text');
        return false;
    } finally {
        COMMIT(undefined, false);
        await sleep(0);
        endUndoGroup();
    }
    if (!model) return false;
    const created = nameOf(lookupOf()[model.id]) ?? name;
    if (outcome.failed > 0) toast.warning(`${created}: ${outcome.failed} line(s) of the text did not run.`, 'New model from text');
    else toast.success(`${created} created from text.`, 'New model from text');
    return true;
}

/**
 * «Import from EBNF» (P-2026-12-04-1145, R-TXT-67): builds the metamodel the EBNF `text` describes in the empty
 * metamodel `metamodelId` and stores its syntax record, as one undo step. The inverse (ebnfInverse.ts) gives the
 * metamodel and the record keyed by names; the JjScript M2 script (ebnfImport.ts `metamodelScript`) runs through the
 * preview's Apply (`applyAsOneStep`, its own group nested in this one: reducer.ts counts depth); the record is keyed by
 * the ids the elements got (`elementIdsOf`) and written (`writeTextualSyntax`). The user's gesture opens the D-layer
 * history before the first write (R-UNDO-2), as `createModelFromText` does. Refused, with nothing run, when the text
 * has an error, the metamodel has a class or an enumeration, or a name cannot be spelled in JjScript.
 */
export async function importEbnf(metamodelId: string, text: string): Promise<EbnfImportResult> {
    const start = performance.now();
    const refused = (message: string, lines = 0): EbnfImportResult => ({ ran: false, message, lines, applied: 0, failed: 0, ms: 0, ebnf: null, difference: null });
    if (!lookupOf()[metamodelId]) return refused('The metamodel is no longer in the project.');
    const ids0 = elementIdsOf(lookupOf() as any, metamodelId);
    if (Object.keys(ids0.classes).length || Object.keys(ids0.enums).length) return refused('The metamodel already has classes or enumerations.');
    const inv = inverseEbnf(text);
    if (inv.issues.some(i => i.code !== 'shape' && i.code !== 'roundtrip')) return refused('The EBNF has errors.');
    const script = metamodelScript(inv.metamodel);
    if (script.issues.length) return refused(script.issues.map(i => `${i.element}: ${i.message}`).join('\n'), script.lines.length);
    const joined = script.lines.join('\n');
    let outcome = { applied: 0, failed: 0 };
    let written = false;
    beginUndoGroup();
    U.userHasInteracted = true;
    try {
        window.dispatchEvent(new CustomEvent(JjScriptEvents.EXECUTION_START, {
            detail: { script: joined, commandCount: script.lines.length, mode: 'textual' },
        }));
        try {
            // An empty text (R-TXT-90) gives an empty metamodel: nothing to run.
            if (script.lines.length) outcome = await applyAsOneStep({ script: joined, modelId: metamodelId, world: buildPlanWorld(lookupOf() as any, metamodelId) });
        } finally {
            window.dispatchEvent(new CustomEvent(JjScriptEvents.EXECUTION_END, {
                detail: { status: outcome.failed === 0 ? 'completed' : 'error' },
            }));
        }
        COMMIT(undefined, false);
        // R-TXT-80 (P-2026-12-06-1940): a metamodel created from EBNF text has the grammar as its primary artifact.
        written = writeTextualSyntax(metamodelId, { ...recordWithIds(inv.record, elementIdsOf(lookupOf() as any, metamodelId)), primary: 'ebnf' });
        // R-TXT-91 (P-2026-12-08-2230): the text is stored as the primary artifact, whatever the entry point.
        writeTextualEbnf(metamodelId, text);
        U.isProjectModified = true;
        for (let i = 0; i < CANVAS_SETTLES; i++) {
            COMMIT(undefined, false);
            await sleep(CANVAS_SETTLE_MS);
        }
    } catch (e) {
        toast.error(`The metamodel could not be built: ${e instanceof Error ? e.message : String(e)}`, 'Import from EBNF');
    } finally {
        COMMIT(undefined, false);
        await sleep(0);
        endUndoGroup();
    }
    const ms = Math.round(performance.now() - start);
    const ebnf = metamodelEbnf(lookupOf(), metamodelId);
    // Modulo the bindings left to their default (P-2026-12-15-1355): the short print of a text with them written is no difference.
    const difference = ebnf === null ? null : firstDifferenceModuloDefaults(ebnf, text);
    const message = outcome.failed > 0
        ? `${outcome.failed} of ${script.lines.length} line(s) did not run.`
        : !written ? 'The metamodel was built; its syntax record was not written.' : `${script.lines.length} line(s) run in ${ms} ms.`;
    if (outcome.failed > 0 || !written) toast.warning(message, 'Import from EBNF');
    // An empty text is «New EBNF» (R-TXT-108): the tab that opens is the feedback, no «built» toast.
    else if (text.trim()) toast.success(`Metamodel built from EBNF: ${message}`, 'Import from EBNF');
    return { ran: true, message, lines: script.lines.length, applied: outcome.applied, failed: outcome.failed, ms, ebnf, difference };
}

/**
 * Stores `text` as the EBNF of the metamodel `metamodelId` (R-TXT-92, P-2026-12-08-2230): one `state` assignment holding
 * the key alone, as `writeTextualSemantics`; nothing when it is the stored text. The text stored is the last applied one.
 */
export function writeTextualEbnf(metamodelId: string, text: string, complete = true): boolean {
    const lookup = lookupOf();
    if (!lookup[metamodelId]) return false;
    // An applied text supersedes a stored draft (R-TXT-93); an incomplete Apply stores the text as the draft. One assignment.
    const w = ebnfTextWrite(storedEbnf(lookup, metamodelId), storedEbnfDraft(lookup, metamodelId), text, complete);
    const patch: Record<string, string | undefined> = {};
    if (w.text !== undefined) patch[TEXTUAL_EBNF_KEY] = w.text;
    if (w.draft !== undefined) patch[TEXTUAL_EBNF_DRAFT_KEY] = w.draft ?? undefined;
    if (Object.keys(patch).length) (LPointerTargetable.fromPointer(metamodelId as any) as any).state = patch;
    return true;
}

/**
 * Stores `draft` as the unapplied EBNF draft of `metamodelId` (R-TXT-93, A5: the project save keeps a draft it cannot
 * apply), or clears it with null; nothing when it is already so. Committed, so the save that follows serializes it.
 */
export async function writeEbnfDraft(metamodelId: string, draft: string | null): Promise<boolean> {
    const lookup = lookupOf();
    if (!lookup[metamodelId]) return false;
    if (draft === storedEbnfDraft(lookup, metamodelId)) return true;
    (LPointerTargetable.fromPointer(metamodelId as any) as any).state = { [TEXTUAL_EBNF_DRAFT_KEY]: draft ?? undefined };
    await settleWrites();
    return true;
}

/** The app's batch interval (`U.UpdatingTimer`; PreviewBar.tsx `SETTLE_MS`). */
const WRITE_SETTLE_MS = 300;

/**
 * Lets the queued writes reach the store before what follows reads it: the project save serializes the store right
 * after the EBNF drafts are flushed, and a write still queued was measured missing from it (probe of P-2026-12-08-2230).
 */
async function settleWrites(): Promise<void> {
    COMMIT(undefined, false);
    await sleep(WRITE_SETTLE_MS);
    COMMIT(undefined, false);
    await sleep(0);
}

/** The text the metamodel's EBNF tab starts from: the stored one, else the canonical print (R-TXT-73), else empty. */
export function baseEbnf(lookup: Record<string, any>, metamodelId: string): string {
    return storedEbnf(lookup, metamodelId) ?? metamodelEbnf(lookup, metamodelId) ?? '';
}

/** What Apply would do with `text` (R-TXT-93, R-TXT-94): the delta, or the errors that block it, and what deletions lose. */
export interface EbnfPlan {
    readonly errors: readonly InverseIssue[];
    readonly delta: EbnfDelta | null;
    readonly lost: readonly LostReference[];
    /** The JjSem text with the feature renames carried into it (R-TXT-126); absent when nothing in it changes. */
    readonly semantics?: OpsemRenameResult | null;
}

/** Plans `text` against the last applied text of `metamodelId`; no write. */
export function planEbnf(metamodelId: string, text: string): EbnfPlan {
    const lookup = lookupOf();
    const after = inverseEbnf(text);
    const errors = after.issues.filter(i => i.code !== 'shape' && i.code !== 'roundtrip');
    if (errors.length) return { errors, delta: null, lost: [] };
    const base = baseEbnf(lookup, metamodelId);
    const before = inverseEbnf(base);
    // Rename evidence from the stored text against the edited one (R-TXT-109, P-2026-12-11-0030).
    const anchors = renameAnchors({ text: base, occurrences: before.occurrences }, { text, occurrences: after.occurrences });
    const delta = ebnfDelta(before.metamodel, after.metamodel, anchors);
    const semantics = semanticsPlan(storedSemantics(lookup, metamodelId), before.metamodel, delta);
    // R-TXT-127: a feature renamed to the name the text gives it by default is marked `(derived)` in the preview.
    const marked = { ...delta, entries: markDerived(delta.entries, after.occurrences) };
    return { errors: [], delta: marked, lost: deletionReferences(lookup, delta.deleted, elementIdsOf(lookup as any, metamodelId)), semantics };
}

/**
 * The property changes of a delta, on the elements of `metamodelId` resolved by their names now (after the renames and
 * the lines), through the L proxy: the JjScript `set` of these properties does not run on M2 (probe of
 * P-2026-12-08-2230). A `type` names a class or enumeration of the metamodel, else a primitive the attribute setter
 * reads by name. Returns the changes that found no element.
 */
function applyDeltaSets(metamodelId: string, sets: readonly DeltaSet[]): string[] {
    const ids = elementIdsOf(lookupOf() as any, metamodelId);
    const keyOf = (m: Readonly<Record<string, string>>, n: string) => Object.keys(m).find(k => m[k] === n);
    const featureId = (owner: string, name: string) => Object.keys(ids.features).find(k => ids.features[k].owner === owner && ids.features[k].name === name);
    const missed: string[] = [];
    for (const s of sets) {
        const id = s.feature === undefined ? keyOf(ids.classes, s.owner) : featureId(s.owner, s.feature);
        const at = s.feature === undefined ? s.owner : `${s.owner}.${s.feature}`;
        if (!id) { missed.push(`${at}.${s.prop}`); continue; }
        const l = LPointerTargetable.fromPointer(id as any) as any;
        switch (s.prop) {
            case 'abstract': l.abstract = s.value; break;
            case 'superTypes': {
                const supers = s.value.map(n => keyOf(ids.classes, n));
                if (supers.some(x => !x)) { missed.push(`${at}.superTypes`); break; }
                l.extends = supers;
                break;
            }
            case 'type': {
                const t = keyOf(ids.classes, s.value) ?? keyOf(ids.enums, s.value);
                // A reference names a class: unresolved it is not set, never set to the string (P-2026-12-11-0030, H2).
                if (!t && l.className === 'DReference') { missed.push(`${at}.type`); break; }
                l.type = t ?? s.value;
                break;
            }
            case 'lowerBound': l.lowerBound = s.value; break;
            case 'upperBound': l.upperBound = s.value; break;
            case 'containment': l.composition = s.value; break;
        }
    }
    return missed;
}

/** A rename of an EBNF Apply: the element's id before the edit, its name then, the new one, the names it must not clash in. */
interface ApplyRename {
    readonly id: string | undefined;
    /** As the delta names it: `C`, `E`, `C.f`, `E.l`. */
    readonly from: string;
    readonly name: string;
    readonly to: string;
    /** Classifiers share one pool; features, the pool of their owner; literals, that of their enumeration. */
    readonly scope: string;
}

/**
 * Runs the renames through the L proxy (R-TXT-110): a target whose new name is the present name of another target in its
 * scope (a swap, a chain) is renamed first to a temporary name, then every target to its new name, the direct ones first.
 * Each name is read back from the store after its write, once the batch has reached it (a read right after the COMMIT
 * still saw the old name: probe of P-2026-12-11-0030); the first that did not take stops the run. Returns the renames
 * that did not take, by their `from`: unresolved ones included.
 */
async function runRenames(targets: readonly ApplyRename[]): Promise<string[]> {
    const unresolved = targets.filter(t => !t.id).map(t => t.from);
    if (unresolved.length) return unresolved;
    const set = async (id: string, name: string): Promise<boolean> => {
        (LPointerTargetable.fromPointer(id as any) as any).name = name;
        for (let waited = 0; waited <= 4 * WRITE_SETTLE_MS; waited += 25) {
            COMMIT(undefined, false);
            if (lookupOf()[id]?.name === name) return true;
            await sleep(25);
        }
        return false;
    };
    const held = (t: ApplyRename) => targets.some(u => u !== t && u.scope === t.scope && u.name === t.to);
    const viaTemp = targets.filter(held);
    for (let i = 0; i < viaTemp.length; i++) {
        const t = viaTemp[i];
        if (!(await set(t.id as string, `${t.to}__tmp${i}`))) return [t.from];
    }
    for (const t of [...targets.filter(t => !viaTemp.includes(t)), ...viaTemp]) if (!(await set(t.id as string, t.to))) return [t.from];
    return [];
}

/**
 * Apply (R-TXT-93, R-TXT-95): the delta of `text` against the last applied text, as one undo step. The renames first, on
 * the elements resolved by their names before the edit, so their ids stay (R-TXT-77, A4); then the delta's JjScript
 * lines through the preview's Apply, as `importEbnf` runs the import's; then the record keyed by the ids the elements
 * now have, its primary kept, and the text. The caller has confirmed the losses (R-TXT-94). False, with nothing written,
 * when the text has an error or names a new element the script cannot spell.
 */
export async function applyEbnf(metamodelId: string, text: string): Promise<{ ok: boolean; message: string }> {
    if (!lookupOf()[metamodelId]) return { ok: false, message: 'The metamodel is no longer in the project.' };
    const plan = planEbnf(metamodelId, text);
    if (!plan.delta) return { ok: false, message: 'The EBNF has errors.' };
    const delta = plan.delta;
    if (delta.issues.length) return { ok: false, message: delta.issues.join('\n') };
    const ids0 = elementIdsOf(lookupOf() as any, metamodelId);
    const idOf = (m: Readonly<Record<string, string>>, n: string) => Object.keys(m).find(k => m[k] === n);
    const targets: ApplyRename[] = delta.renames.map(r => {
        if (r.element === 'feature') {
            const [owner, name] = r.from.split('.');
            return { id: Object.keys(ids0.features).find(k => ids0.features[k].owner === owner && ids0.features[k].name === name), from: r.from, name, to: r.to, scope: `f:${owner}` };
        }
        return { id: idOf(r.element === 'class' ? ids0.classes : ids0.enums, r.from), from: r.from, name: r.from, to: r.to, scope: 'classifier' };
    });
    for (const r of delta.literalRenames ?? []) {
        const [owner, name] = r.from.split('.');
        const enumId = idOf(ids0.enums, owner);
        const lits: unknown[] = enumId && Array.isArray(lookupOf()[enumId]?.literals) ? lookupOf()[enumId].literals : [];
        const id = lits.find((p): p is string => typeof p === 'string' && lookupOf()[p]?.name === name);
        targets.push({ id, from: r.from, name, to: r.to, scope: `l:${owner}` });
    }
    const primary = readSyntax(lookupOf() as any, metamodelId).record?.primary;
    const record = inverseEbnf(text).record;
    let outcome = { applied: 0, failed: 0 };
    let missed: string[] = [];
    let unrenamed: string[] = [];
    const joined = delta.lines.join('\n');
    beginUndoGroup();
    U.userHasInteracted = true;
    try {
        unrenamed = await runRenames(targets);
        if (unrenamed.length) {
            // A rename that did not take: nothing after it runs, the text stays a draft, the record is not rewritten.
            writeTextualEbnf(metamodelId, text, false);
            U.isProjectModified = true;
            const message = `Not renamed: ${unrenamed.join(', ')}; nothing else applied.`;
            toast.warning(message, 'Apply EBNF');
            return { ok: false, message };
        }
        // The JjSem references follow the renamed features, in this undo step (R-TXT-126).
        if (plan.semantics?.rewrites.length) writeTextualSemantics(metamodelId, plan.semantics.text);
        if (delta.lines.length) {
            window.dispatchEvent(new CustomEvent(JjScriptEvents.EXECUTION_START, { detail: { script: joined, commandCount: delta.lines.length, mode: 'textual' } }));
            try {
                outcome = await applyAsOneStep({ script: joined, modelId: metamodelId, world: buildPlanWorld(lookupOf() as any, metamodelId) });
            } finally {
                window.dispatchEvent(new CustomEvent(JjScriptEvents.EXECUTION_END, { detail: { status: outcome.failed === 0 ? 'completed' : 'error' } }));
            }
            COMMIT(undefined, false);
        }
        missed = applyDeltaSets(metamodelId, delta.sets);
        COMMIT(undefined, false);
        writeTextualSyntax(metamodelId, { ...recordWithIds(record, elementIdsOf(lookupOf() as any, metamodelId)), ...(primary ? { primary } : {}) });
        // A line that did not run, or a property not set: the text is kept as a draft, the tab stays out of step.
        writeTextualEbnf(metamodelId, text, outcome.failed === 0 && missed.length === 0);
        U.isProjectModified = true;
    } catch (e) {
        toast.error(`The EBNF could not be applied: ${e instanceof Error ? e.message : String(e)}`, 'Apply EBNF');
        return { ok: false, message: e instanceof Error ? e.message : String(e) };
    } finally {
        // The text and record written last are in the store, and in the undo step, before Apply returns.
        await settleWrites();
        endUndoGroup();
    }
    const message = outcome.failed > 0 ? `${outcome.failed} of ${delta.lines.length} line(s) did not run.`
        : missed.length ? `Not set: ${missed.join(', ')}.` : `${delta.entries.length} change(s) applied.`;
    if (outcome.failed > 0 || missed.length) toast.warning(message, 'Apply EBNF');
    return { ok: outcome.failed === 0 && missed.length === 0, message };
}

/** The id of the EBNF tab of the metamodel `metamodelId` (R-TXT-92). */
export const ebnfTabId = (metamodelId: string): string => `${TEXTUAL_TAB_PREFIX}ebnf_${metamodelId}`;

/**
 * Opens, or brings forward, the EBNF tab of `metamodelId` (R-TXT-92); false when the dock or the metamodel is missing.
 * `beside` (the language navigator, P-2026-12-10-1730): in the group right of the active one, split when there is none.
 */
export function openEbnfTab(metamodelId: string, beside = false): boolean {
    if (!DockManager.dock || !metamodelId) return false;
    const mm = lookupOf()[metamodelId];
    if (!mm) return false;
    const id = ebnfTabId(metamodelId);
    const label = () => `${nameOf(lookupOf()[metamodelId]) ?? 'Unnamed'} · EBNF`;
    const tab: TabData & AppBarTabHooks = {
        appBarTitle: () => (lookupOf()[metamodelId] ? label() : null),
        requestClose: () => { DockManager.closeTab(id); },
        id,
        group: 'models',
        closable: true,
        // The name from the store (R-TXT-108): a rename of the language (megamodel, tree) shows in the tab at once.
        title: <EbnfTabTitle metamodelId={metamodelId} name={label()} />,
        content: <EbnfTab key={id} metamodelId={metamodelId} base={() => baseEbnf(lookupOf(), metamodelId)} plan={text => planEbnf(metamodelId, text)} apply={text => applyEbnf(metamodelId, text)}
                          draft={() => storedEbnfDraft(lookupOf(), metamodelId)} keepDraft={text => writeEbnfDraft(metamodelId, text)}
                          onGone={() => { DockManager.closeTab(id); }} tabId={id} />,
    };
    if (beside) return placeBeside(tab);
    void DockManager.open('models', tab);
    return true;
}

/**
 * The language navigator's Split Right (P-2026-12-10-1730, Q2): `tab` in the group right of the active one, splitting
 * the active group when there is none; brought forward where it is when it is already open in another group. The tail
 * of `openTextualTabBeside` with the active group as the anchor.
 */
function placeBeside(tab: TabData): boolean {
    const dock = DockManager.dock;
    const id = tab.id;
    if (!dock || !id) return false;
    const layout = dock.getLayout();
    const groups = modelGroups(layout);
    const anchor = activeGroup(layout);
    const action = besideGroupAction(groups.map(g => g.tabs.map(t => t?.id ?? '')), anchor ? groups.indexOf(anchor) : -1, id);
    if (action.kind === 'none' || action.kind === 'activate') {
        void DockManager.open('models', tab);
        return true;
    }
    const placed = (dock.find(id) as TabData | undefined) ?? tab;
    const target = groups[action.group] as any;
    if (action.kind === 'into') dock.dockMove(placed, target, 'middle');
    else withSplitRight(() => dock.dockMove(placed, target, 'right'));
    return true;
}

/**
 * The id of the metamodel-level text tab of `metamodelId` (R-LN-2, Q1 of P-2026-12-10-1730): `textualTabId` of the
 * metamodel. The `txt_` prefix then names a model or a metamodel; the ids are distinct pointers, and every reader of
 * the prefix resolves the id it holds (languageOfTab.ts `languageTabTarget`, the app bar).
 */
export const languageTextTabId = (metamodelId: string): string => textualTabId(metamodelId);

/** How `openLanguageTextTab` asks an open language text tab for a mode: the tab subscribes on mount, a request before it is kept. */
export interface LanguageTextRequests {
    subscribe(tabId: string, show: (mode: LanguageTextMode) => void): () => void;
}

const pendingLanguageModes = new Map<string, LanguageTextMode>();
const languageModeOpeners = new Map<string, (mode: LanguageTextMode) => void>();

export const languageTextRequests: LanguageTextRequests = {
    subscribe(tabId, show) {
        languageModeOpeners.set(tabId, show);
        const pending = pendingLanguageModes.get(tabId);
        if (pending) { pendingLanguageModes.delete(tabId); show(pending); }
        return () => { if (languageModeOpeners.get(tabId) === show) languageModeOpeners.delete(tabId); };
    },
};

/**
 * Opens, or brings forward, the metamodel-level text tab of `metamodelId` on `mode` (R-LN-2): Syntax and Semantics of
 * the language with no model. Nothing is written: a missing artifact opens empty, stored on Save. False when the dock or
 * the metamodel is missing.
 */
export function openLanguageTextTab(metamodelId: string, mode: LanguageTextMode, beside = false): boolean {
    const dock = DockManager.dock;
    const mm = lookupOf()[metamodelId];
    if (!dock || !metamodelId || mm?.className !== 'DModel' || mm.isMetamodel !== true) return false;
    const id = languageTextTabId(metamodelId);
    const show = languageModeOpeners.get(id);
    if (show) show(mode);
    else pendingLanguageModes.set(id, mode);
    const title = () => `${metamodelLabel(lookupOf()[metamodelId])} · language`;
    const tab: TabData & AppBarTabHooks = {
        appBarTitle: () => (lookupOf()[metamodelId] ? title() : null),
        requestClose: () => { DockManager.closeTab(id); },
        id,
        group: 'models',
        closable: true,
        title: <div className="tab-title active-on-mouseenter" data-type="textual">{title()}</div>,
        content: <LanguageTextTab key={id} metamodelId={metamodelId} tabId={id} initialMode={mode} writeSyntax={writeTextualSyntax}
                                  semantics={SEMANTICS_ACCESS} modeRequests={languageTextRequests} />,
    };
    if (beside) return placeBeside(tab);
    void DockManager.open('models', tab);
    return true;
}

/** The JjTL transformations of the project holding `metamodelId` (`DProject.transformations`, R-LN-4). */
function transformationsOf(metamodelId: string): LanguageInput['transformations'] {
    const state = store.getState() as any;
    for (const pid of state?.projects ?? []) {
        const p = state?.idlookup?.[pid];
        if (Array.isArray(p?.metamodels) && p.metamodels.includes(metamodelId)) return Array.isArray(p.transformations) ? p.transformations : undefined;
    }
    return undefined;
}

/**
 * The listener's executor of `jjodel:language-navigate` (R-LN-1, P-2026-12-10-1730): the route of the detail
 * (languageNavigate.ts `languageRoute`), opened in the active group, or beside it. A creation action opens where its
 * artifact is made and writes nothing (Q4). False when nothing opens.
 */
export function openLanguageNavigate(detail: unknown): boolean {
    const lookup = lookupOf();
    const metamodelId = (detail as any)?.metamodelId;
    const route = languageRoute(detail, { lookup, transformations: typeof metamodelId === 'string' ? transformationsOf(metamodelId) : undefined });
    switch (route.kind) {
        case 'metamodel':
            if (route.beside) { DockManager.openModelTabBeside(route.metamodelId, null); return true; }
            void DockManager.open2(LPointerTargetable.fromPointer(route.metamodelId as any) as LModel);
            return true;
        case 'ebnf': return openEbnfTab(route.metamodelId, route.beside);
        case 'language-text': return openLanguageTextTab(route.metamodelId, route.mode, route.beside);
        case 'none': return false;
    }
}

/**
 * The listener's executor of `jjodel:language-output` (S4, P-2026-12-10-1731, R-GEN-45): the route of the detail
 * (languageNavigate.ts `languageOutputRoute`). A generator opens its tab on the tab's model, as the Code pill did; the
 * nuXmv export downloads the model's `.smv` (simSmvExport.ts) and says so in a toast. False when nothing runs.
 */
export function openLanguageOutput(detail: unknown): boolean {
    const route = languageOutputRoute(detail, lookupOf());
    switch (route.kind) {
        case 'generator':
            void import('../../ui/openTemplateEditor').then(m => {
                m.openTemplateEditor(route.metamodelId, route.metamodelName, null, route.generatorId, route.modelId);
            });
            return true;
        case 'export-smv':
            // Dynamic (S4): simSmvExport imports joiner, which this module keeps out of its static closure.
            void import('../../../components/editor-v2/sim/simSmvExport').then(m => m.exportModelSmv(route.modelId)).then(r => {
                if (r.error) toast.error(r.text, 'Export to nuXmv');
                else toast.success(r.text, 'Export to nuXmv');
            });
            return true;
        case 'none': return false;
    }
}

/** The ids of the project's metamodels. */
const metamodelIdsOf = (project: LProject | undefined): string[] => ((project as any)?.metamodels ?? []).map((m: any) => m?.id).filter((x: unknown): x is string => typeof x === 'string');

/**
 * «New EBNF» (R-TXT-90, R-TXT-91): a new metamodel `name`, built from `text` by `importEbnf` (empty text, empty
 * metamodel), its text stored with primary `ebnf`, then its EBNF tab opened. One undo step: the creation and the import
 * in one group. False when the project is missing or the metamodel did not reach the store.
 */
export async function createEbnfLanguage(name: string, text: string): Promise<EbnfImportResult | null> {
    return (await buildEbnfLanguage(name, text))?.result ?? null;
}

/** The language `createEbnfLanguage` builds, with its id; null when the project is missing or it did not reach the store. */
async function buildEbnfLanguage(name: string, text: string): Promise<{ id: string; result: EbnfImportResult | null } | null> {
    const project: LProject | undefined = (L.fromPointer(DUser.current) as any)?.project;
    if (!project) return null;
    const before = new Set(metamodelIdsOf(project));
    let result: EbnfImportResult | null = null;
    let id: string | undefined;
    beginUndoGroup();
    U.userHasInteracted = true;
    try {
        createM2(project, name || 'language_1');
        for (let waited = 0; waited <= MODEL_WAIT_MS && !id; waited += 50) {
            COMMIT(undefined, false);
            await sleep(50);
            id = metamodelIdsOf((L.fromPointer(DUser.current) as any)?.project).find(x => !before.has(x) && !!lookupOf()[x]);
        }
        if (id) result = await importEbnf(id, text);
    } finally {
        COMMIT(undefined, false);
        await sleep(0);
        endUndoGroup();
    }
    if (!id) {
        toast.error('The language could not be created.', 'New EBNF');
        return null;
    }
    openEbnfTab(id);
    return { id, result };
}

/** True while `newEbnfLanguage` is creating: a second click creates nothing. */
let creatingLanguage = false;

/**
 * «New EBNF» of the dashboard (P-2026-12-09-0655, R-TXT-108, amends R-TXT-102): no dialog. A new language named by the
 * next-free-name rule of `createM2` (`language_N`), primary `ebnf`, an empty applied text and an empty metamodel, as
 * one undo step; its EBNF tab opens, where the sources are (EbnfTab's empty state). The id, or null when the project is
 * missing, the language did not reach the store, or another «New EBNF» is still creating.
 */
export async function newEbnfLanguage(): Promise<string | null> {
    if (creatingLanguage) return null;
    creatingLanguage = true;
    try {
        return (await buildEbnfLanguage('language_1', ''))?.id ?? null;
    } finally {
        creatingLanguage = false;
    }
}

// TODO: cleanup: no caller since P-2026-12-09-0655 («New EBNF» runs `newEbnfLanguage`); kept by rule 9.
/** The root of the open «New EBNF» dialog, null when none is open. */
let newEbnfRoot: Root | null = null;

/** Opens «New EBNF» (R-TXT-90): the source dialog in its «new» mode, `createEbnfLanguage` on Create. One at a time. */
export function openNewEbnfDialog(): boolean {
    if (newEbnfRoot) return false;
    const root = createRoot(document.createElement('div'));
    newEbnfRoot = root;
    const close = () => {
        if (newEbnfRoot !== root) return;
        newEbnfRoot = null;
        setTimeout(() => root.unmount(), 0);
    };
    const props: EbnfImportDialogProps = {
        mode: 'new',
        onImport: async (text, name) => {
            const r = await createEbnfLanguage(name ?? '', text);
            close();
            return r ?? { ran: false, message: 'The language could not be created.', lines: 0, applied: 0, failed: 0, ms: 0, ebnf: null, difference: null };
        },
        onClose: close,
    };
    root.render(<EbnfImportDialog {...props} />);
    return true;
}
