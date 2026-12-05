/**
 * Probe P-2026-12-04-1809, questions 1, 3 and 4: what the editor-group rules of today do with a tab that is not a
 * model's or a metamodel's. The subjects are executed, not read: `modelTabId.ts` (the further-tab id scheme),
 * `dockGroups.ts` (the dock veto, the active group with the artifact predicate DockManager sets) and
 * `groupPersistence.ts` (`buildGroupsRecord`, the editor groups record). All three import nothing that needs a window.
 *
 * The artifact predicate is DockManager.tsx:792 verbatim in its logic (`idlookup[modelOfTabId(id)].className ===
 * 'DModel'`), over a lookup this probe builds; DockManager itself does not import outside the browser (joiner barrel).
 *
 * Run from frontend/:
 *   node scripts/run-quiet.mjs split-ids -- node node_modules/vitest/vitest.mjs run \
 *     --root ../docs/discovery/harness --globals --environment node probe_2026-12-04_split_all_tab_ids
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { modelOfTabId, nextModelTabId } from '../../../frontend/src/components/abstract/tabs/modelTabId';
import {
    activeGroup, dockMoveAllowed, isModelGroup, modelGroups, noteActiveTab, resetDockGroups, setArtifactTabPredicate,
} from '../../../frontend/src/components/abstract/tabs/dockGroups';
import { buildGroupsRecord } from '../../../frontend/src/components/abstract/tabs/groupPersistence';

const lookup: Record<string, { className: string }> = { m1: { className: 'DModel' }, mm: { className: 'DModel' } };
const isArtifactTabId = (tabId: string): boolean => lookup[modelOfTabId(tabId)]?.className === 'DModel';

/** One tab id per kind an editor group can hold today (inventory of §1 of the report). */
const KINDS: Record<string, string> = {
    'model canvas': 'm1',
    'model canvas, further tab': 'm1~tab2',
    'metamodel canvas': 'mm',
    'Text tab': 'txt_m1',
    'New model from text': 'txt_new_mm',
    'JjScript script': 'jjs_s1',
    'JjTL transformation': 'jjtl_t1',
    'Documentation': 'doc_p1',
    'Instance manager': 'mgr_m1',
};

beforeEach(() => {
    resetDockGroups();
    setArtifactTabPredicate(isArtifactTabId);
});

describe('the further-tab id scheme on every kind', () => {
    it('reads the subject of each kind and round-trips a second tab of it', () => {
        const rows = Object.entries(KINDS).map(([kind, id]) => {
            const second = nextModelTabId(id, [id]);
            return { kind, id, subject: modelOfTabId(id), second, back: modelOfTabId(second), artifact: isArtifactTabId(id) };
        });
        console.log(JSON.stringify(rows, null, 1));
        // Every kind gets a distinct second id that decodes back to the first one: the scheme is kind-agnostic.
        for (const r of rows) {
            expect(r.second).not.toBe(r.id);
            expect(r.back).toBe(modelOfTabId(r.id));
        }
        // Only canvas tabs pass the artifact test: DockManager.splitRightOf -> makeModelTab refuses every other kind.
        expect(rows.filter(r => r.artifact).map(r => r.kind)).toEqual(['model canvas', 'model canvas, further tab', 'metamodel canvas']);
    });
});

describe('the dock veto', () => {
    it('lets a `right` move of a models-group tab through only inside Split Right, whatever its kind', () => {
        for (const id of Object.values(KINDS)) {
            expect(dockMoveAllowed({ kind: 'tab', id, group: 'models', direction: 'right', targetGroup: 'models', splitting: true })).toBe(true);
            expect(dockMoveAllowed({ kind: 'tab', id, group: 'models', direction: 'right', targetGroup: 'models', splitting: false })).toBe(false);
        }
    });

    it('does not police the generator tabs, whose rc-dock group is `codegen`, and their panel is no editor group', () => {
        expect(dockMoveAllowed({ kind: 'tab', id: 'gen_mm', group: 'codegen', direction: 'right', targetGroup: 'models' })).toBe(true);
        expect(isModelGroup({ group: 'codegen', tabs: [{ id: 'gen_mm', group: 'codegen' }] })).toBe(false);
    });
});

/** Two groups: a canvas on the left, a group holding only the Text tab of the same model on the right. */
const layout = () => ({
    dockbox: {
        mode: 'horizontal',
        children: [
            { id: 'g1', group: 'models', activeId: 'm1', size: 500, tabs: [{ id: 'm1', group: 'models' }] },
            { id: 'g2', group: 'models', activeId: 'txt_m1~tab2', size: 500, tabs: [{ id: 'txt_m1~tab2', group: 'models' }] },
        ],
    },
});

describe('a group holding only a text tab', () => {
    it('never becomes the active group under the artifact predicate of R-MT-32', () => {
        expect(modelGroups(layout()).map(g => g.id)).toEqual(['g1', 'g2']);
        expect(noteActiveTab('m1')).toBe(true);
        // Positive control: the recorded tab moves the active group when it is an artifact one.
        expect(noteActiveTab('txt_m1~tab2')).toBe(false);
        expect(activeGroup(layout())?.id).toBe('g1');
    });

    it('is the active group once the predicate counts it (the change slice 1 needs)', () => {
        setArtifactTabPredicate(id => isArtifactTabId(id) || id.startsWith('txt_'));
        noteActiveTab('m1');
        expect(noteActiveTab('txt_m1~tab2')).toBe(true);
        expect(activeGroup(layout())?.id).toBe('g2');
    });

    it('is dropped by the editor groups record (R-MT-33 keeps artifact tabs only)', () => {
        const record = buildGroupsRecord(layout(), 'g2', { isArtifactTab: isArtifactTabId, viewpointOf: () => null });
        const groups = (record.layout as any).dockbox.children;
        console.log(JSON.stringify(record));
        expect(groups.length).toBe(1);
        expect(groups[0].tabs.map((t: any) => t.id)).toEqual(['m1']);
        // Positive control: with the predicate widened the second group is kept.
        const wide = buildGroupsRecord(layout(), 'g2', { isArtifactTab: id => isArtifactTabId(id) || id.startsWith('txt_'), viewpointOf: () => null });
        expect((wide.layout as any).dockbox.children.length).toBe(2);
    });
});
