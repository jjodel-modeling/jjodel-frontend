import {
    Dictionary,
    DModel,
    DProject,
    GObject,
    LProject,
    Pointer,
} from '../../joiner';
import {
    CreateElementAction,
    L,
    Log,
    R,
    RuntimeAccessible,
    SetFieldAction,
    store,
    TRANSACTION,
    U,
    ProjectPointers
} from '../../joiner';
import Storage from "../../data/storage";

import {UpdateProjectRequest} from "../DTO/UpdateProjectRequest";
import Api from "../api";
import {duplicateProject} from "../../pages/components/Project";
import {CollabClearHistoryAction, CollabRefreshAction, COMMIT} from "../../redux/action/action";
import {DTOProjectGetAll} from "../DTO/GetAllProjects";
import {ProjectResponseDTO} from "../DTO/ProjectResponseDTO";
import { getNextVersionNumber, formatVersion } from '../../utils/versionUtils';
import ActivityLogger from '../../services/ActivityLogger';
import {importJjodelFiles, requireStoredProject} from './jjodelImport';
import { ActivityType } from '../../types/activity';
import {
    extractMegamodelFromProjectJson,
    registerSerializedMegamodel,
} from '../../model/megamodelPersistence';
import {VersionFixer} from "../../redux/VersionFixer";
import { markProjectSaved } from "../../common/libraries/lastSaved";
import {compressToUTF16} from "async-lz-string";

@RuntimeAccessible('ProjectsApi')
class ProjectsApi {
    static isLoading: boolean = true;
    /** Why the current open failed; the loading screen shows it in place of the spinner (P-2026-09-25-0030). */
    static loadError?: {kind: 'unreadable' | 'not-found', details?: string, projectId: Pointer<DProject>};

    static async create(type: DProject['type'], name?: DProject['name'], m2: Pointer<DModel>[] = [], m1: Pointer<DModel>[] = [], otherProjects?: LProject[]): Promise<void> {
        const project = DProject.new(type, name, undefined, m2, m1, undefined, otherProjects);
        if(U.isOffline()) {
            Offline.create(project);
        }
        else {
            await Online.create(project);
            R.navigate('/allProjects');
        }

        // Log activity
        ActivityLogger.log({
            type: ActivityType.PROJECT_CREATED,
            projectId: project.id,
            projectName: project.name || 'Unnamed Project',
        });
    }


    static async getAll(): Promise<void> {
        let isOffline = U.isOffline();
        if(isOffline) Offline.getAll();
        else await Online.getAll();
    }

    static async delete(project: LProject): Promise<void> {
        const projectName = project.name || 'Unnamed Project';
        const projectId = project.id;

        if(U.isOffline()) {
            Offline.delete(project.__raw as DProject);
        }
        else {
            await Online.delete((project as any)._Id || project.id);
        }

        // Log activity
        ActivityLogger.log({
            type: ActivityType.PROJECT_DELETED,
            projectId,
            projectName,
        });
    }


    // NB: returned value is not yet persistent, and is a dto in case of online getone
    static async getOne(id: DProject['id']): Promise<null|DProject> {
        const project = U.isOffline() ? Offline.getOne(id) : await Online.getOne(id);
        // An empty state is a new project only when the record claims no content. One that lists models, or counted
        // them at a save, lost its state: opening it as new mounted the editor on pointers no state holds, and the
        // page went white. The throw lands in stateInitializer's catch: the error screen (P-2026-09-30-1540).
        if (project && isEmptyState(project.state) && claimsContent(project)) {
            throw new Error('The saved state of this project is empty, but the project lists '
                + (project.metamodels?.length || project.metamodelsNumber || 0) + ' metamodel(s) and '
                + (project.models?.length || project.modelsNumber || 0) + ' model(s). Nothing was loaded.');
        }
        return project;
    }


    /**
     * Serialize and persist the project.
     *
     * `opts.silent` makes it a SILENT save: same serialization, same target, but the
     * project version does not advance, nothing is written back into the store, and
     * the project is NOT reported as clean. Everything else — `lastModified`, the
     * counters, `compressedState`, the Offline/Online branch — is identical either way.
     *
     * WHY. The version bump is not only a number: it is a `SetFieldAction` into Redux,
     * i.e. a state delta, i.e. a step of the D-layer undo history. The layout autosave
     * fires 1000ms after a gesture (`useLayoutAutosave.ts`), well past the 450ms
     * coalescing window of `isRelevantChangeCheck` (reducer.ts:1278), so each autosave
     * became an undo step of its own: the first Cmd+Z undid an invisible version bump
     * instead of the gesture. Ratified 2026-08-24: the project version advances only on
     * an explicit save (Cmd+S, toolbar); a layout autosave is silent.
     *
     * Omitting `opts` keeps the pre-existing behavior byte for byte, so the explicit-save
     * callers are unaffected and untouched.
     */
    static async save(project: LProject, opts?: { silent?: boolean; note?: string }): Promise<DProject> {
        // A project whose open failed is not in the store: what is there (the dashboard's stub, or nothing
        // of it) must not overwrite its saved state. loadError is reset by every project open, so it
        // speaks for the current one (P-2026-09-25-0030).
        const failed = ProjectsApi.loadError;
        if (failed && failed.projectId === project.id) {
            Log.ww('ProjectsApi.save: not saving a project whose open failed', {id: project.id, loadError: failed});
            return {...project.__raw} as DProject;
        }
        // F2. Copy the live project, not `project.__raw`. The Cmd+S handler holds the
        // `LProject` of Navbar's last render, and once the reducer has copied the project
        // along the path that proxy's target is a detached object: `compressedState`
        // wrote it over the live entry, and a viewpoint added in between was lost
        // (P-2026-09-29-2120). `__raw` remains the fallback for a project that is not in
        // `idlookup`.
        const liveProject = (store.getState() as GObject).idlookup?.[project.id] as DProject | undefined;
        const dProject = {...(liveProject ?? project.__raw)} as DProject;
        dProject.lastModified = Date.now();
        dProject.viewpointsNumber = project.viewpoints.length;
        dProject.metamodelsNumber = project.metamodels.length;
        dProject.modelsNumber = project.models.length;

        // Auto-increment version on save (vX.Y format, stored as number e.g. 3.4).
        // Skipped on a silent save: the version keeps its current value, in the
        // serialized state too.
        const silent = opts?.silent === true;
        // VER2. Read from Redux, not from `project.__raw`: the proxy target is a mirror
        // that goes stale the moment the reducer copies along the path, and this method
        // no longer writes the advanced value back onto that mirror (see the block at
        // the end of the method). `dProject.version` remains the fallback for a project
        // that is not in `idlookup`.
        const currentVersion = ((store.getState() as GObject).idlookup?.[dProject.id]?.version) ?? dProject.version;
        const nextVersion = silent ? currentVersion : getNextVersionNumber(currentVersion);
        dProject.version = nextVersion;
        // console.log(`[Version] Project saved: ${formatVersion(currentVersion)} → ${formatVersion(nextVersion)}`);

        const state = await U.compressedState(dProject);
        // A state is never saved empty: an empty string reads back as a new project with no content
        // (P-2026-09-30-1540). Refused before the write, the version bump and the dirty-flag reset.
        if (isEmptyState(state)) {
            Log.ee('ProjectsApi.save: the serialized state is empty, not saved; the stored copy is kept', {id: dProject.id});
            U.alert('e', 'Not saved', 'The project serialized to an empty state. The stored copy was kept.');
            return dProject;
        }
        dProject.state = state;
        const persisted = U.isOffline() ? await Offline.save(dProject) : await Online.save(dProject);

        // SAVE2. Il feedback di salvataggio riuscito sta QUI, non piu' in
        // `Offline.save` / `Online.save`.
        //
        // WHY. I due `U.alert('i', 'Project Saved!', '')` stavano nel layer di
        // persistenza, che non sa se il salvataggio l'ha chiesto un umano: l'autosave
        // del layout passa dalla stessa `save`, quindi il toast compariva a ogni gesto.
        // La correzione non e' un flag in piu' dentro `U.alert` — e' che la decisione
        // torna a chi ha l'informazione. `Offline` e `Online` non sono esportate
        // (`class Offline` :268, `class Online` :360, nessun `export`) e questa e' la
        // loro UNICA chiamata in tutto il sorgente: il chiamante esplicito non le
        // raggiunge, quindi la silenziosita' scende fin qui e la notifica sale fin qui.
        // I due metodi ora dicono soltanto se hanno persistito.
        //
        // Il perimetro del cambiamento e' esattamente il ramo silenzioso: ogni altro
        // chiamante (menu File, Ctrl/Cmd+S, il bottone del Data Manager, Download
        // Project, Export Project) chiama `save` senza `opts` e vede lo stesso toast di
        // prima, alla stessa condizione di prima — solo il salvataggio riuscito.
        if (persisted) {
            // Anche sul ramo silenzioso: l'autosave non notifica piu', e l'indicatore
            // di «ultimo salvataggio» e' l'unico posto in cui il fatto resta leggibile.
            // Non e' una scrittura in Redux (vedi `lastSaved.ts`), quindi non e' un
            // delta di stato e non diventa un passo di undo.
            markProjectSaved(dProject.lastModified);
            // P-2026-12-06-2335: `note` is the toast's body (a Semantics draft saved with lint errors); '' as before without.
            if (!silent) U.alert('i', 'Project Saved!', opts?.note ?? '');
        }

        // Clear the dirty flag. NOT on a silent save: the layout autosave persists the
        // current state but the user has not saved, so the project stays dirty and the
        // "Unsaved changes" prompt on close keeps firing after a node drag.
        if (!silent) U.isProjectModified = false;

        // Update the version in Redux state. NOT on a silent save: this write is a
        // state delta and would become a step of the D-layer undo history.
        //
        // VER1. The `SetFieldAction` reaches Redux, but NOT the object the caller is
        // holding. The reducer copies along the path (`deepCopyButOnlyFollowingPath`,
        // reducer.ts:540), so `idlookup[id]` becomes a NEW object while the proxy stays
        // bound to the previous one — measured: `project.__raw === idlookup[id]` is true
        // before the first save and false after it. Every field read on the proxy goes to
        // that detached target (`proxy.ts:323` for `__raw`, `defaultGetter` for the rest),
        // so `project.version` and `project.__raw.version` both keep the OLD number, and
        // the next `save` on the same `LProject` recomputes `nextVersion` from it: two
        // explicit saves produced 1.1 twice instead of 1.1 then 1.2.
        //
        // The realignment writes the advanced value back onto that detached target, so a
        // second call reads the value the first one produced. It is deliberately NOT a
        // write through the proxy (`project.version = ...` would fire a second
        // `SetFieldAction`, i.e. a second undo step), and it is deliberately NOT on the
        // silent branch: a silent save does not advance the version, so there is nothing
        // to realign.
        if (!silent) {
            SetFieldAction.new(dProject.id, 'version', nextVersion, '', false);
            // VER2. The realignment writes ONLY on a target that is no longer the store's.
            // Measured 2026-09-02: the app sits permanently at
            // `transactionStatus.transactionDepthLevel === 1` — `reducer.ts:1443` commits on
            // a `U.UpdatingTimer` (300ms) interval and `COMMIT` re-opens the block with
            // `BEGIN()` (`action.ts:137`) — so the action above is QUEUED, not dispatched.
            // At this line the store is still untouched and `project.__raw` IS
            // `idlookup[id]` for every production call site (they all take a fresh
            // `LProject.getProject()`). The unguarded write therefore mutated the live
            // store object outside the reducer, and poisoned the reducer's own `oldState`:
            // when the queued action flushed it found nothing left to change. Measured over
            // one explicit save: `clonedCounter` +0 and zero undo steps, against +1 and one
            // step for the same `SetFieldAction` fired without the in-place write.
            const raw = project.__raw as DProject | undefined;
            const live = (store.getState() as GObject).idlookup?.[dProject.id];
            if (raw && raw !== live) raw.version = nextVersion;
        }

        return dProject;
    }

    static async favorite(project: DProject): Promise<void> {
        if(U.isOffline()) return Offline.favorite(project);
        else return await Online.favorite(project);
    }

    static async updateTags(project: DProject, tags: string[]): Promise<void> {
        // console.log('[DEBUG ProjectsApi.updateTags] Called with project:', project);
        // console.log('[DEBUG ProjectsApi.updateTags] Tags to save:', tags);
        // console.log('[DEBUG ProjectsApi.updateTags] Is offline:', U.isOffline());
        if(U.isOffline()) return Offline.updateTags(project, tags);
        else return await Online.updateTags(project, tags);
    }


    /**
     * Resolves once the project is stored, with its new id; rejects if its transaction did not store it
     * (P-2026-11-08-2015). `clone` makes the import a gallery clone (P-2026-10-18-1800): the project takes `name` as it
     * is, without the import's « copy» suffix. Without it, `name` stays unused.
     */
    static async importFromText(content: string, name: string = '', date: number = Date.now(), clone?: { clonedFrom: string }): Promise<DProject['id']> {
        const json = JSON.parse(content) as Record<string, unknown>;

        // Extract and register the megamodel (user-defined edges) for this project.
        // The full megamodel (derived + user-defined) is computed later via loadMegamodel()
        // once the project's Redux state is populated and artifacts are accessible.
        const megamodelData = extractMegamodelFromProjectJson(json);
        if (megamodelData && json.id && typeof json.id === 'string') {
            registerSerializedMegamodel(json.id, megamodelData);
        }

        let project = json as unknown as DProject;
        project.isFavorite = false;
        let state = store.getState();
        let resp_replace = 'Replace';
        let resp_dup = 'Duplicate';
        let response: string = resp_dup;
        // Not project.id: until duplicateProject succeeds that is the file's own id, which the store may hold already.
        let storedId: DProject['id'] | undefined;
        const done = TRANSACTION('import project', async ()=>{
            // console.log('importing project:', {id:project.id, project, projects: state.projects, included: state.projects.includes(project.id)});
            let dialogDuplicate: boolean = false;
            if (dialogDuplicate && state.projects.includes(project.id)) {
                // console.log('awaiting...')
                let promise = U.dialog2('Project already imported', '', [{txt:resp_replace}, {txt:resp_dup}]);
                COMMIT();
                response = await promise;
                // console.log('awaiting... COMPLETED ', response)
            }
            if (response === resp_dup) {
                let ret = duplicateProject(project);
                project = await ret;
                if (clone) project = await asClone(project, name, clone.clonedFrom);
            }
            if (response === resp_replace){
                let old = L.from(project.id);
                if (old) {
                    old.delete();
                    COMMIT();
                }
            }
            if (U.isOffline()) Offline.import(project);
            else await Online.import(project);
            CreateElementAction.new(project);
            storedId = project.id;
            })
        await done;
        // Depth rests at 1 and the interval of reducer.ts flushes it, so the actions are still pending here. This is
        // one tick of that interval, so an aborted import cannot abort the next one; Action.fire dispatches in a
        // setTimeout 0, so the store is current only after one of ours.
        COMMIT(undefined, false);
        await new Promise(resolve => setTimeout(resolve, 0));
        return requireStoredProject(storedId, store.getState().projects);
        }


    static import() {
        // Its own input: the one of U.fileRead cannot take several files.
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.jjodel';
        input.multiple = true;
        input.onchange = async () => {
            if (!input.files?.length) return;
            const results = await importJjodelFiles(input.files, ProjectsApi.importFromText);
            for (const result of results) {
                if (!result.ok) U.alert('e', 'Invalid File.', 'Something went wrong ...');
            }
        };
        input.click();
        // U.resetState();
    }



}

/* Gallery clone (P-2026-10-18-1800). The chosen name replaces the « copy» one duplicateProject gave, made unique
 * with (1), (2) against the workspace; the catalog id goes on the DProject entry inside the state blob, because the
 * online DTO drops the unknown top-level fields. */
async function asClone(project: DProject, name: string, clonedFrom: string): Promise<DProject> {
    const state = store.getState();
    const taken = new Set<string>([
        ...state.projects.map(p => (state.idlookup[p] as DProject | undefined)?.name || ''),
        ...(Storage.read<DProject[]>('projects') || []).map(p => p.name || ''),
    ]);
    const base = name.trim() || project.name;
    let unique = base;
    for (let i = 1; taken.has(unique); i++) unique = `${base} (${i})`;
    const blob = JSON.parse(await U.decompressState(project.state));
    const entry = blob.idlookup[project.id];
    if (entry) {
        entry.name = unique;
        entry._clonedFrom = clonedFrom;
    }
    project.name = unique;
    project.state = await compressToUTF16(JSON.stringify(blob));
    return project;
}

/* Empty-state guard (P-2026-09-30-1540). Every saved state holds the project's own entry with `state: ''`
 * (`U.compressedState`), so after an open the store's entry has an empty state; a write that spreads that entry
 * (the in-editor favorite, `LeftBar.tsx:190`, `Navbar.tsx:1438`) emptied the stored record: measured 21850 -> 0. */
function isEmptyState(state: unknown): boolean { return typeof state !== 'string' || state.length === 0; }

/** The record lists content only a saved state can hold. Viewpoints are left out: defaults are in every state. */
function claimsContent(p: Partial<DProject>): boolean {
    return !!(p.metamodels?.length || p.models?.length || (p.metamodelsNumber || 0) > 0 || (p.modelsNumber || 0) > 0);
}

/** A record never replaces a stored non-empty state with an empty one: the stored state is kept. */
function keepStoredState<T extends {id: string, state?: unknown}>(projects: DProject[], record: T): T {
    if (!isEmptyState(record.state)) return record;
    const stored = projects.find(p => p.id === record.id);
    if (!stored || isEmptyState(stored.state)) return record;
    Log.ww('Offline: a write with an empty state kept the stored one', {id: record.id});
    return {...record, state: stored.state};
}

class Offline {
    static create (project: DProject): void {
        const projects = Storage.read<DProject[]>('projects') || [];
        projects.push(project);
        Storage.write('projects', projects);
    }
    static getAll(): void {
        const projects = Storage.read<DProject[]>('projects') || [];
        // console.log('[DEBUG Offline.getAll] Projects from localStorage:', projects);
        TRANSACTION('loading projects (offline)', () => {
            for (const project of projects) {
                // console.log('[DEBUG Offline.getAll] Loading project:', project.name, 'tags:', project.tagNames);
                /*if (!project._Id || !project.id && project.state) {
                   let decompressed = U.decompressState(project.state);
                   decompressed it is pointless, the db does not have the jid anyway and cannot single get it.

                }*/
                DProject.new(project.type, project.name, project.state, [], [], project.id);
                SetFieldAction.new(project.id, 'creation', project.creation, '', false);
                SetFieldAction.new(project.id, 'lastModified', project.lastModified, '', false);
                SetFieldAction.new(project.id, 'description', project.description, '', false);
                SetFieldAction.new(project.id, 'viewpointsNumber', project.viewpointsNumber, '', false);
                SetFieldAction.new(project.id, 'metamodelsNumber', project.metamodelsNumber, '', false);
                SetFieldAction.new(project.id, 'modelsNumber', project.modelsNumber, '', false);
                SetFieldAction.new(project.id, 'isFavorite', project.isFavorite, '', false);
                SetFieldAction.new(project.id, 'tagNames', project.tagNames || [], '', false);
                // Load version from saved project, default to 1.0 if not present
                SetFieldAction.new(project.id, 'version', project.version || 1.0, '', false);
            }
        });
    }

    static delete(project: DProject): void {
        const projects = Storage.read<DProject[]>('projects') || [];
        const filteredProjects = projects.filter(p => p.id !== project.id);
        Storage.write('projects', filteredProjects);
    }

    static getOne(id: string): DProject|null {
        const projects = Storage.read<DProject[]>('projects') || [];
        let filtered: DProject|DProject[] = projects.filter(p => p.id === id);
        if(filtered.length <= 0) return null;
        return filtered[0];
    }

    /** SAVE2: ritorna se ha persistito; la notifica la decide `ProjectsApi.save`,
     *  che e' l'unico chiamante e il solo a sapere se il save e' esplicito. */
    static async save(project: DProject): Promise<boolean> {
        const projects = Storage.read<DProject[]>('projects') || [];
        const filtered = projects.filter(p => p.id !== project.id);
        Storage.write('projects', [...filtered, project]);
        return true;
    }

    static async favorite(project: DProject): Promise<void> {
        const projects = Storage.read<DProject[]>('projects') || [];
        const filtered = projects.filter(p => p.id !== project.id);
        Storage.write('projects', [...filtered, keepStoredState(projects, {...project, isFavorite: !project.isFavorite})]);
        SetFieldAction.new(project.id, 'isFavorite', !project.isFavorite);
    }

    static async updateTags(project: DProject, tags: string[]): Promise<void> {
        // console.log('[DEBUG Offline.updateTags] Called');
        // console.log('[DEBUG Offline.updateTags] Project:', project);
        // console.log('[DEBUG Offline.updateTags] Tags:', tags);

        const projects = Storage.read<DProject[]>('projects') || [];
        // console.log('[DEBUG Offline.updateTags] Projects from storage:', projects);

        const filtered = projects.filter(p => p.id !== project.id);
        // console.log('[DEBUG Offline.updateTags] Filtered projects (without current):', filtered);

        const updatedProject = keepStoredState(projects, {...project, tags});
        // console.log('[DEBUG Offline.updateTags] Updated project to save:', updatedProject);

        const newProjectsList = [...filtered, updatedProject];
        // console.log('[DEBUG Offline.updateTags] New projects list to write:', newProjectsList);

        Storage.write('projects', newProjectsList);
        // console.log('[DEBUG Offline.updateTags] Storage.write completed');

        SetFieldAction.new(project.id, 'tagNames', tags, '', false);
        // console.log('[DEBUG Offline.updateTags] SetFieldAction completed');
    }

    static import(project: DProject): void {
        const projects = Storage.read<DProject[]>('projects') || [];
        const filtered = projects.filter(p => p.id !== project.id);
        filtered.push(project);
        Storage.write('projects', filtered);
    }
}


class Online {

    static async create (project: DProject): Promise<void> {
        const creationProjectRequest : UpdateProjectRequest = new UpdateProjectRequest(project);
        await Api.post(`${U.env('JODEL_PERSISTANCE')}/project`, creationProjectRequest);
    }

    static async getAll(): Promise<void> {
        const response = await Api.get(`${U.env('JODEL_PERSISTANCE')}/project/`);
        // console.log('loading projects getall', {response, user: windoww.DUser.current, DUser:windoww});
        if (response.code !== 200) {
            Log.ee('Project.getAll() invalid token', {response});
            /* 401: Unauthorized -> Invalid Token (Local Storage)  */
            return Promise.reject('Invalid Token');
        }
    

        // Check if the received data is a valid array
        if (!Array.isArray(response.data)) {
            Log.ee('Project.getAll() invalid response format', {response});
        }

        // Cast the raw data to an array, bypassing type safety
        const rawProjects = response.data as unknown as DTOProjectGetAll[];

        // Wrap all operations in a transaction to ensure atomic updates
        TRANSACTION('loading projects', () => {
            let debugidmap: Dictionary = {};
            for (const raw of rawProjects as GObject<DTOProjectGetAll>[]) {
                if (debugidmap[raw.id]) {
                    Log.eDevv('duplicate project id', {raw});
                    continue;
                }
                debugidmap[raw.id] = raw;
                raw.creation = new Date(raw.creation).getTime();
                raw.lastModified = new Date(raw.lastModified).getTime();
                raw.type = ['public', 'private', 'collaborative'].includes(raw.type) ? raw.type : 'private';
                let pointers: ProjectPointers = {} as any;
                pointers.id = raw.id;
                pointers.favorite = raw.favorite;
                pointers.models = raw.models;
                pointers.metamodels = raw.metamodels;
                pointers.graphs = raw.graphs;
                pointers.viewpoints = raw.viewpoints;
                pointers.activeViewpoint = raw.activeViewpoint;

                //const dproject = DProject.new(raw.type as 'public' |'private' | 'collaborative', raw.name , raw.state, [], [], raw.id);
                DProject.new2(pointers, (d: GObject<DProject>)=>{
                    for (let k in raw) {
                        if (k in pointers) continue;
                        d[k] = raw[k];
                    }
                }, rawProjects as any, true);
            }
        });
    }


    static async delete(id :string): Promise<void> {
        // console.log(id);
        await Api.delete(`${U.env('JODEL_PERSISTANCE')}/project/${id}`);
    }


    static async getOne(id: string): Promise<DProject|null> {
        const response = await Api.get(`${U.env('JODEL_PERSISTANCE')}/project/jjodel/${id}`);
        if (response.code !== 200 || !response.data) {
            return null;
        }

        // console.log('api get one', {response});
        let ret = new ProjectResponseDTO(response.data).toJodelClass();
        // console.log('api get one ret', {ret});
        return ret;
    }

    /** SAVE2: ritorna se ha persistito. L'alert di ERRORE resta qui — descrive un
     *  fallimento della rete, che e' informazione di questo layer e va mostrata
     *  comunque; quello di successo e' salito a `ProjectsApi.save`. */
    static async save(project: DProject): Promise<boolean> {
        project = {...project} as any;
        if (!project.version) project.version = store.getState().version.n;
        if (!('_Id' in project)) (project as any)._Id = undefined;
        const updateProjectRequest = new UpdateProjectRequest(project);
        // console.log('online save request: ', {updateProjectRequest});
        const response = await Api.put(`${U.env('JODEL_PERSISTANCE')}/project/`, updateProjectRequest);

        if (response.code !== 200) {
            U.alert('e', 'Cannot Save','Something went wrong ...');
            Log.ee('Failed to save', {response, updateProjectRequest, project});
            return false;
        }
        else {
            if ((windoww as any).Collaborative?.online) {
                CollabClearHistoryAction.new();
                // CollabRefreshAction.new();
            }
            return true;
        }
    }



    static async favorite(project: DProject): Promise<void> {
        const updateProjectRequest = new UpdateProjectRequest(project);
        const response = await Api.put(`${U.env('JODEL_PERSISTANCE')}/project/`, updateProjectRequest);

        if(response.code !== 200) {
            U.alert('e', 'Cannot set the project as favorite!', 'Something went wrong ...');
        }
        SetFieldAction.new(project.id, 'isFavorite', !project.isFavorite);
    }

    static async updateTags(project: DProject, tags: string[]): Promise<void> {
        const updatedProject = {...project, tags};
        const updateProjectRequest = new UpdateProjectRequest(updatedProject);
        const response = await Api.put(`${U.env('JODEL_PERSISTANCE')}/project/`, updateProjectRequest);

        if(response.code !== 200) {
            U.alert('e', 'Cannot update tags!', 'Something went wrong ...');
        }
        SetFieldAction.new(project.id, 'tagNames', tags, '', false);
    }

    static async import(project: DProject): Promise<void> {
        const updateProjectRequest = new UpdateProjectRequest(project);
        delete (updateProjectRequest as GObject)._Id;
        const response = await Api.post(`${U.env('JODEL_PERSISTANCE')}/project/`, updateProjectRequest);
        if (response.code === 200) {
            // console.log('import', {project, updateProjectRequest, response});
        } else {
            U.alert('e', 'Cannot import project!', 'Something went wrong ...');
            Log.ee('failed to import project', {response, project});
            //await Online.create(project);
        }
    }


}

let windoww = window as any;
windoww.ProjectsApi = ProjectsApi;
windoww.Api = Api;
export {ProjectsApi};
