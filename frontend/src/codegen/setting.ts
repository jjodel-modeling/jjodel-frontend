/**
 * setting — the code generation setting, and the rule of its «Code» pill (slice S5, P-2026-10-10-1825;
 * spec §2, R-GEN-2, discovery §E.1-§E.2, U4). On by default in Advanced mode from 3.2 (P-2026-11-15-1730,
 * docs/discovery/discovery_2026-11-15_advanced_default_text_codegen.md).
 *
 * The one module of `src/codegen/` that loads with the setting off: Settings → Advanced reads and writes it, and
 * EditorV2 reads it to decide whether to mount the pill and, once pressed, the lazy code panel
 * (`React.lazy(() => import('../../codegen/ui/CodePanel'))`). So it imports nothing of the generator, and the lazy
 * gate (`scripts/gates/check-codegen-lazy.ts`) allows it alone in the entry's closure.
 *
 * Per browser, like every preference (the `useInterfaceMode` precedent, hooks/useInterfaceMode.ts): one localStorage
 * key, on unless it holds `'false'`, the value the Settings switch writes when the user turns it off. A change in this
 * tab is announced by `JjodelEvents.EXPERIMENTAL_CODEGEN_CHANGED`, one in another tab by the `storage` event; «Clear
 * local data» removes the key, which is on again. Advanced mode is not read here: the callers read the Redux root
 * `state.advanced` and combine it through `codegenAvailable`, so this module stays free of the store.
 */

import { useSyncExternalStore } from 'react';
import { JjodelEvents } from '../events/registry';

/** The localStorage key of the setting (0 hits before this slice, discovery §E.2). */
export const CODEGEN_SETTING_KEY = 'jjodel.experimental.codegen';

/**
 * The setting, the user's switch: on when the build carries the flag and the key does not hold `'false'`, so on with
 * no key and with no storage at all; off with a storage that throws. The flag (P-2026-10-12-0012, release 3.1): `VITE_CODEGEN=true` at build time, unset in 3.1 and
 * in vitest; read on every call, so `vi.stubEnv` reaches it. Written as the bare text `import.meta.env.VITE_CODEGEN`:
 * Vite's build replaces that form with a literal and vitest's env replacer matches that text, while a cast such as
 * `(import.meta as any).env` or a `?.` is seen by neither. tsconfig has no vite/client types, hence the ts-ignore.
 */
export function getCodegenEnabled(): boolean {
    try {
        // @ts-ignore -- `env` is not on ImportMeta for tsc here (vite-env.d.ts); see above.
        if (import.meta.env.VITE_CODEGEN !== 'true') return false;
        if (typeof localStorage === 'undefined') return true;
        return localStorage.getItem(CODEGEN_SETTING_KEY) !== 'false';
    } catch {
        return false;
    }
}

/**
 * Textual notation and code generation are available (3.2, P-2026-11-15-1730): the setting on, and Advanced mode, the
 * Redux root `state.advanced` the caller reads. In Basic mode they stay hidden whatever the key holds.
 */
export function codegenAvailable(enabled: boolean, advanced: boolean): boolean {
    return enabled && advanced;
}

/** Writes the setting and announces it in this tab. */
export function setCodegenEnabled(enabled: boolean): void {
    localStorage.setItem(CODEGEN_SETTING_KEY, String(enabled));
    window.dispatchEvent(new CustomEvent(JjodelEvents.EXPERIMENTAL_CODEGEN_CHANGED, { detail: { enabled } }));
}

/**
 * Calls `onChange` when the setting may have changed: the event of this tab, or a `storage` event of another tab on
 * the key (or on the whole storage, `key` null, a `clear()`). Returns the unsubscribe.
 */
export function subscribeCodegenEnabled(onChange: () => void): () => void {
    const onStorage = (e: StorageEvent) => {
        if (e.key === CODEGEN_SETTING_KEY || e.key === null) onChange();
    };
    window.addEventListener(JjodelEvents.EXPERIMENTAL_CODEGEN_CHANGED, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
        window.removeEventListener(JjodelEvents.EXPERIMENTAL_CODEGEN_CHANGED, onChange);
        window.removeEventListener('storage', onStorage);
    };
}

/** The setting, re-read on every change `subscribeCodegenEnabled` reports. */
export function useCodegenEnabled(): boolean {
    return useSyncExternalStore(subscribeCodegenEnabled, getCodegenEnabled, getCodegenEnabled);
}

/**
 * The «Code» pill of an editor (discovery §I.5): the setting on, and either the metamodel holds `genTemplates` or
 * `genGenerators` in its `_state` (R-GEN-12, R-GEN-32, P-2026-10-24-0001), or Advanced mode (Redux `state.advanced`, as `simPillVisible`), where the first template is
 * written. The metamodel is the one the model is an instance of on an M1, the editor's own on an M2 (R-GEN-19,
 * P-2026-10-23-1910: the templates live there). The key is read as stored, never decoded: the codec is the
 * generator's, and this module loads without it.
 */
export function codePillVisible(
    enabled: boolean, advanced: boolean, lookup: Readonly<Record<string, any>>, modelid: string, isModelMode: boolean,
): boolean {
    if (!enabled) return false;
    if (advanced) return true;
    const metamodelId = isModelMode ? lookup[modelid]?.instanceof : modelid;
    if (typeof metamodelId !== 'string') return false;
    const bag = lookup[metamodelId]?._state;
    const present = (stored: unknown) => typeof stored === 'string' && stored !== '';
    return present(bag?.genTemplates) || present(bag?.genGenerators);
}

/**
 * Why «Import from EBNF» is disabled on the metamodel `metamodelId`, or null, for its entries outside the textual tab
 * (the Megamodel tree's row menu and Tools, P-2026-12-04-1640): the rule of TextualTab.tsx `ebnfImportBlocker`, with
 * its messages, read off the D-layer records as openTextualTab.tsx `importEbnf` refuses (syntaxRecord.ts
 * `elementIdsOf`: a class or an enumeration in a package or a subpackage, cycle-safe). Not imported from there: this
 * module loads with the setting off and holds nothing of the generator (R-GEN-2).
 */
export function ebnfImportEntryBlocker(lookup: Readonly<Record<string, any>>, metamodelId: string): string | null {
    const mm = lookup[metamodelId];
    if (!mm || mm.className !== 'DModel' || mm.isMetamodel !== true) return 'The metamodel cannot be read.';
    const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((p): p is string => typeof p === 'string') : []);
    const seen = new Set<string>();
    const pending = ids(mm.packages);
    while (pending.length) {
        const pkgId = pending.pop() as string;
        if (seen.has(pkgId)) continue;
        seen.add(pkgId);
        const pkg = lookup[pkgId];
        if (!pkg) continue;
        for (const id of [...ids(pkg.classes), ...ids(pkg.enumerators), ...ids(pkg.classifiers)]) {
            const kind = lookup[id]?.className;
            if (kind === 'DClass' || kind === 'DEnumerator') return 'Import from EBNF builds a metamodel: this one already has classes or enumerations.';
        }
        pending.push(...ids(pkg.subpackages));
    }
    return null;
}

/** The id of the default generator, as `engine/generatorCodec.ts` names it (`DEFAULT_GENERATOR_ID`), not imported. */
const DEFAULT_ENTRY_ID = 'default';

/** A generator row of the left bar's GENERATORS section (R-GEN-42). */
export interface GeneratorEntry {
    readonly id: string;
    readonly name: string;
}

/**
 * The generators of the metamodel `metamodelId` for the left bar (R-GEN-42, P-2026-10-24-0004): the default first,
 * named by `genGenerators` or «Default», then the others in their stored order; none when the metamodel holds neither
 * key. A key read and a guarded `JSON.parse` of `genGenerators` only, never the codec (this module loads with the
 * setting off): a key that does not parse, or has no version 1 and no list, gives the default alone, as
 * `decodeGenerators` does. A row is kept with a non-empty id and name and an id no earlier kept row holds; the
 * codec's finer checks (root, files, target, templates) are not repeated, so a hand-broken generator can be listed
 * here and refused by the tab.
 */
export function generatorEntries(lookup: Readonly<Record<string, any>>, metamodelId: string): GeneratorEntry[] {
    const bag = lookup[metamodelId]?._state;
    const present = (stored: unknown) => typeof stored === 'string' && stored !== '';
    if (!present(bag?.genTemplates) && !present(bag?.genGenerators)) return [];
    let defaultName = 'Default';
    const others: GeneratorEntry[] = [];
    let parsed: any = null;
    try {
        parsed = present(bag.genGenerators) ? JSON.parse(bag.genGenerators) : null;
    } catch {
        parsed = null;
    }
    if (parsed && typeof parsed === 'object' && parsed.v === 1 && Array.isArray(parsed.generators)) {
        const ids = new Set<string>();
        for (const g of parsed.generators) {
            if (!g || typeof g !== 'object') continue;
            if (typeof g.id !== 'string' || g.id === '' || ids.has(g.id)) continue;
            if (typeof g.name !== 'string' || g.name === '') continue;
            ids.add(g.id);
            if (g.id === DEFAULT_ENTRY_ID) defaultName = g.name;
            else others.push({ id: g.id, name: g.name });
        }
    }
    return [{ id: DEFAULT_ENTRY_ID, name: defaultName }, ...others];
}
