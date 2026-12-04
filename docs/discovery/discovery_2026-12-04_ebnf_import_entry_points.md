# Discovery: «Import from EBNF» entry points in editor v2

- Prompt-ID: P-2026-12-04-1640 (`docs/prompts/claude_2026-12-04_1640_prompt_ebnf_import_entry_points.md`)
- Session: 45b71cb5-0624-4c34-ac62-93d87e05d0ad
- Tree: `/Users/alfonso/jjodel-w-ebnfentry`, branch `ebnf-import-entry-points`, HEAD `e9eb18b76`
- Executor: Opus 5.5 (`claude-opus-5-5`)
- This report is a set of hypotheses with evidence, not a reference: who uses it rereads the real files.

All claims below are **read** on `e9eb18b76` unless marked **measured**.

## Hypotheses under test

1. The dialog is mounted only inside `TextualTab` (the «new» mode), so a host is needed. **Holds.**
   Measured: `command grep -rln "EbnfImportDialog" src scripts` (exit 0) lists only `EbnfImportDialog.tsx`, its `.scss` and
   `TextualTab.tsx`. Positive control in the same run: the dialog's own file is found.
   `codegen/textual/ui/TextualTab.tsx:2618`: `{importing && onImportEbnf && <EbnfImportDialog onImport={onImportEbnf} onClose={() => setImporting(false)} />}`
2. The import runner can be reused unchanged from another entry. **Holds.**
   `codegen/textual/ui/openTextualTab.tsx:260`: `export async function importEbnf(metamodelId: string, text: string): Promise<EbnfImportResult> {`
   It needs only the metamodel id; the dialog needs only `onImport` and `onClose` (`EbnfImportDialog.tsx:22-26`).
3. The Megamodel tree has an extension point for a metamodel row action. **Holds.**
   `components/TreeViewSidebar/TreeViewContent.tsx:624`: `function useClassifierContextMenu(elementId: string, name: string, className: string) {`
   used by the metamodel row at `:1733` (`useClassifierContextMenu(mm.id, mm.name, 'DModel')`). It already holds a
   metamodel-only entry: `:698` `{ctxMenu.canDerive && (` ... `Derive viewpoint`. The whole menu is Advanced only (`:654`
   `if (!isAdvancedMode()) return;`), as is the code generation gate (below).
4. The editor's top menu bar has a menu of metamodel-level actions. **Holds: Tools.**
   `pages/components/Navbar.tsx:1717`: `(isDashboard || !props.advanced || consumer) ? null : {name: 'Tools',` holding
   «Configure Environment...» and «Polymetric View» (`:1726`, `:1733`) under `metamodels.length === 0 ? [] : [`.
   The active artifact is read by `getActiveModelTab` (`:764`), which returns `{ id, isModel: raw.isMetamodel === false }`,
   already used by Tools › Run refactoring (`:1491`).
5. The new entries can reach `src/codegen/` only by dynamic import. **Holds** (R-GEN-2).
   `scripts/gates/check-codegen-lazy.ts:50`: `const EAGER_ALLOWED = 'src/codegen/setting.ts';`
   LeftBar's precedent, `pages/components/LeftBar.tsx:577`:
   `if (CODEGEN_BUILD) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openNewModelTab(m.id));`
   with the gate `codegenOn = codegenAvailable(useCodegenEnabled(), codegenAdvanced)` (`:378`).
6. The enabling rule can be evaluated eagerly (before the lazy module loads). **Partly**: `ebnfImportBlocker`
   (`TextualTab.tsx:2505`) takes a `TextMetamodel`, a lazy type; `importEbnf` refuses on `elementIdsOf`
   (`syntaxRecord.ts:163`), a key walk of the packages (`classes`, `enumerators`, `classifiers`, `subpackages`). That walk
   can be repeated in `codegen/setting.ts`, which already holds an eager lookup reader for an entry point
   (`generatorEntries`, `setting.ts:114`).

## Design chosen

- Host: `openEbnfImportDialog(metamodelId)` in `openTextualTab.tsx`, beside `openNewModelTab`: mounts `EbnfImportDialog`
  in its own React root (precedent `components/metrics/Metrics.tsx:72`, `createRoot(...).render(...)`), `onImport` is
  `importEbnf(metamodelId, text)`, `onClose` unmounts. One dialog at a time. The dialog and the runner are not edited;
  `TextualTab` keeps its own mount.
- Enabling rule, eager: `ebnfImportEntryBlocker(lookup, metamodelId)` in `codegen/setting.ts`, the same messages as
  `ebnfImportBlocker`, emptiness by the walk of `elementIdsOf`; a unit test pins the agreement with `elementIdsOf`.
- Tree: one item in `useClassifierContextMenu`, on a metamodel row, shown when the build flag and the code generation
  setting are on; disabled with the blocker as tooltip.
- Menu: Tools, one item after the metamodel tools, acting on `getActiveModelTab()`; disabled when the active tab is not
  a metamodel or the metamodel is not empty, the reason as `title`; shown under the same gate.

## Risks

- `TreeViewContent.tsx` is an active area (CLAUDE.md §2.5), not the critical zone; no file of §3.1 is touched.
- The menu's disabled state is computed at render of Navbar; staleness after an import is checked by the probe.

## Open questions

1. None blocking; the prompt asks to implement without stopping.
