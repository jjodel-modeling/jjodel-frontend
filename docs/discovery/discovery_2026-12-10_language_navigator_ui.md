# Discovery: language chip and navigator UI (S3), Phase 1 delta check

- Prompt-ID: P-2026-12-10-1730 (`docs/prompts/claude_2026-12-10_1730_prompt_language_navigator_ui.md`)
- Chat: C-2026-12-10-1315
- Session: bd9162a1-ae12-4d40-b6c2-68e91f8016a2
- Tree: `~/jjodel-w-lnui`, branch `language-navigator-ui`, HEAD `bb089aff9`, clean at start
- Executor: Anthropic Claude Opus 5.5 (`claude-opus-5-5`)
- Phase 1 only, read-only. Every claim is **read** at `bb089aff9` unless marked **inferred**; identifier counts are **measured** with `command grep` (BSD grep), each with a positive control. No build, typecheck, test or dev server was run.

This report is a set of hypotheses with evidence, not a reference. Phase 2 rereads the files.

## 0. Goal and answer in brief

Slice S3 of `discovery_2026-12-10_language_navigator_run_pill.md` §8 (`12f539668`): a language chip in the left zone of the editor bar on four hosts (R-LN-3), its popover with the entries of `languageEntries` (R-LN-1), one listener of `jjodel:language-navigate`, Syntax and Semantics in a metamodel-level textual tab (R-LN-2), the EBNF tab on `EditorBar` (R4).

1. **Point 3, decided: a new tab kind**, `LanguageTextTab`, a metamodel-level textual tab with two modes, Syntax and Semantics, addressed by the existing Text tab id spelling `textualTabId(metamodelId)` = `txt_<metamodelId>`. Not the model's `TextualTab` opened with a metamodel id: that component is built on a model (§3.3). The id spelling needs no change to S1: `languageTabTarget` already reads `txt_<id>` of a metamodel as that metamodel's language (`languageOfTab.ts:95-98`).
2. **The canvas host is `Toolbar.tsx`, not `EditorV2.tsx`**: the toolbar already receives `tabId`, `modelId`, `isMetamodel` (`EditorV2.tsx:5692-5693`, `Toolbar.tsx:107`, `:125`). `EditorV2.tsx` is not touched.
3. **No "beside" modifier exists in the editor groups** (§3.5). The prompt's premise does not hold at this commit; the modifier is Q2.
4. Eleven code files (four new), over the rule-19 threshold: listed in §5 for the GO.

## 1. Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | B1 holds: Syntax and Semantics open only as modes of a model's Text tab; `openSemantics` needs a model | **holds**, §3.1 |
| H2 | B2 holds: the Text tab's left zone shows the `primary:` label; the canvas's syntax chip is in the right zone | **holds**, §3.2 |
| H3 | B3 holds: no generic "open tab X beside" exists; only model tabs and the M1 Text tab can go beside | **holds**, §3.5 |
| H4 | R4 holds: the EBNF tab does not use `EditorBar` | **holds**, §3.4 |
| H5 | R5 holds: the openers live in `codegen/` and the shell reaches them by lazy import | **holds**, §3.6 |
| H6 | The model `TextualTab` can serve as the metamodel-level tab with a metamodel id | **falsified**: model-centric throughout, §3.3 |
| H7 | The editor groups already have a modifier for "open beside" (R-MT-34, per the prompt) | **falsified**: none found; R-MT-34 is the project dashboard, §3.5 |
| H8 | The S1 module and event are on the tip and unused | **holds**: `languageOfTab.ts` exists; the event is registered with no sender and no listener, §3.6 |

## 2. Files read (full paths, at `bb089aff9`)

Docs:
- `/Users/alfonso/jjodel-w-lnui/CLAUDE.md`, `/Users/alfonso/jjodel-w-lnui/frontend/src/components/editor-v2/CLAUDE.md` (loaded by the harness)
- `/Users/alfonso/jjodel-w-lnui/docs/PROTOCOL.md` (lines 18-107; section headings)
- `/Users/alfonso/jjodel-w-lnui/docs/decisions.md` (lines 8584-8586 R-MT-40; 8863-8883 R-LN-1..7, R-GEN-45); R-MT-31, R-MT-34, R-MT-38, R-MT-39 as injected in the prompt
- `git show 12f539668:docs/discovery/discovery_2026-12-10_language_navigator_run_pill.md` (whole, 250 lines)
- `/Users/alfonso/jjodel-w-lnui/docs/discovery/discovery_2026-12-10_language_navigator_core.md` (whole, 223 lines)
- `/Users/alfonso/jjodel-w-lnui/docs/claude-code-log.md`, `/Users/alfonso/jjodel-w-lnui/docs/log-inbox/multi-tab.md` (headings; the S1 entry in full as injected)

Code (`/Users/alfonso/jjodel-w-lnui/frontend/src/...`):
- `components/abstract/tabs/languageOfTab.ts` (whole, 143)
- `components/editor-v2/EditorBar.tsx` (whole, 84), `components/editor-v2/EditorBar.scss` (whole, 223)
- `events/registry.ts` (110-134)
- `codegen/textual/ui/TextualTab.tsx` (1040-1109, 1277-1356, 2310-2514, 2735-2804, 2950-3024; grep)
- `codegen/textual/ui/openTextualTab.tsx` (55-323, 528-540, 590-756)
- `codegen/textual/ui/EbnfTab.tsx` (whole, 324), `codegen/textual/ui/EbnfTab.scss` (1-68; selector list)
- `codegen/textual/ui/SyntaxForm.tsx` (grep: props, preview)
- `components/editor-v2/Toolbar.tsx` (1180-1250, 1280-1447; grep of props and gates)
- `components/editor-v2/ToolbarOverflow.tsx` (grep: `useOverflowFit`)
- `components/abstract/DockManager.tsx` (325-382; grep of static methods)
- `components/abstract/tabs/dockGroups.ts` (grep of exports)
- `pages/components/Navbar.tsx` (755-780, 1935-1964), `pages/components/LeftBar.tsx` (grep 14, 371-385, 597-643)
- `styles/tokens/_layout.scss` (grep, `--jj-toolbar-height`)

Not read: `SyntaxForm.tsx` beyond its props and preview, `useSyntaxDraft.ts` beyond its signature, `SemanticsEditor` beyond line 3024, `DockManager.open` and `makeModelTab` bodies, `EditorSwitch.tsx`. Phase 2 reads them before writing.

## 3. Delta check

### 3.1 B1, how Syntax and Semantics open (read): holds

- `TextualTab.tsx:1078-1085`, `MODES` with `ebnf`, `syntax` (`// Step C2b ... only where the record can be written`), `semantics`; `:1088-1090` `shownModes`. Unchanged.
- `openTextualTab.tsx:144-152`: `export function openSemantics(metamodelId: string): boolean { ... if (models.length === 0) { toast.warning('Create a model of the language first: the semantics is edited in its Text tab.', 'Edit semantics'); return false; }`. Unchanged.
- Openers that S3 reuses, all in `openTextualTab.tsx`: `openEbnfTab` `:648` (`void DockManager.open('models', tab);` `:666`, the active group), `openTextualTab` `:253`, `openTextualTabBeside` `:204`, `newEbnfLanguage` `:721`, `ebnfTabId` `:645`, `textualTabId` `:62`, `newTextualTabId` `:65`.
- `baseEbnf` `:528-529`: `return storedEbnf(lookup, metamodelId) ?? metamodelEbnf(lookup, metamodelId) ?? '';`. So the EBNF tab of a primary-`metamodel` language with no stored text opens on the canonical print. **Inferred**: the creation action «Derive EBNF» is `openEbnfTab` with no write (Q4).

### 3.2 B2, the bars (read): holds

- Text tab left zone, `TextualTab.tsx:2325-2327`:
  ```
  <span className="textual-tab__language">{shownLabel}</span>
  {/* R-TXT-80 (P-2026-12-06-1940): the language's primary artifact, read-only. */}
  <span className="textual-tab__language" title="The primary artifact of the language (R-TXT-80)">primary: {decoded.record?.primary ?? 'metamodel'}</span>
  ```
  The second span is what the chip replaces; the first (the language name) stays.
- Text tab right zone `:2415-2431`: `textual-tab__modes` (`EBNF | Syntax | Semantics`) and `RepresentationSwitch`. S3 does not change them (Q5).
- Canvas: `Toolbar.tsx:1219-1244`, `EditorBar` left zone = `barRuns` then `ToolbarOverflow`; right zone `:1307-1432`, syntax chip `:1312-1330` (`title="Change syntax"`), `RepresentationSwitch` `:1412`, Split Right `:1420-1432`. The syntax chip's popover is portalled to `document.body` and placed `fixed` from the trigger's rect (`:1344-1353`, `computeListStyle`); the comment at `:1331-1343` gives the reason (the rail overlay's stacking context). The language chip's popover follows the same pattern.
- The left zone's overflow: `ToolbarOverflow.tsx:42-44` `const box = anchorRef.current?.closest('.editor-bar__scroll') ...; if (box.scrollWidth > box.clientWidth + 1 && shown > 0) setShown(shown - 1);`. A chip placed first in the left zone takes room from the editing buttons, which move into the `⋯` menu earlier; the chip itself is never moved. The fit runs again on `fitSignature` (`Toolbar.tsx:1181-1182`), which does not hold the chip's label: Phase 2 appends it, so a rename of the language refits.
- Gate: `Toolbar.tsx:394` `const codegenEnabled = codegenAvailable(useCodegenEnabled(), codegenAdvanced) && CODEGEN_BUILD;` (the Text entry's gate, `:454`). `codegen/setting` is already imported eagerly by the toolbar (`:29`).

### 3.3 H6, the model Text tab as a metamodel tab (read): falsified

`TextualTab` reads a model throughout:
- `TextualTab.tsx:1311` `const read = useMemo(() => modelReading(lookup ?? {}, modelId), ...)`, and `:277-279` `modelReading` builds the eval context with `{ extentModelId: modelId }`;
- `:1316` `const metamodel = lookup?.[model?.instanceof];`, `:1320` `const metamodelId ... = typeof model?.instanceof === 'string' ? model.instanceof : undefined;` (a metamodel id passed as `modelId` gives `undefined`, so the Syntax and Semantics layers at `:2489` and `:2497`, gated on `metamodelId && read.input`, never render);
- `:2436-2440` `{!model ? ( ... The model is no longer in the project.` and the text mode, outline, import, export, conformance and simulation readers (`:2449-2476`).

What a model-free host needs already exists:
- `TextualTab.tsx:2742` `const NO_MODEL_EXTENT = '\u0000no-model';` and `:2745-2751` `metamodelGrammar(lookup, metamodelId)`, "The grammar of the metamodel `metamodelId`, read as the Text tab reads a model's, with no object", used by `NewTextualTab` (`:2804`), the precedent of a metamodel-level tab in the same file.
- `SyntaxForm` takes `objects` only for its preview (`SyntaxForm.tsx:36` `/** The open model's objects, printed by the preview. */`); an empty list prints an empty text preview, the EBNF preview stays.
- `SemanticsEditor` (`TextualTab.tsx:2972`, module-private) needs `mm` and `metamodelId`; `modelId` and `tabId` are optional (`:2957-2959`).

Decision: `LanguageTextTab` in `TextualTab.tsx` beside `NewTextualTab`, so `SemanticsEditor`, `useSyntaxDraft` and the preview helpers are reused without being exported or moved. Its bar is an `EditorBar`: left the language chip and the save state; right `Syntax | Semantics` (Syntax absent when the EBNF is primary, R-LN-1). It opens on the mode it was asked for, and a request on an open tab switches its mode.

Id: `txt_<metamodelId>` through `textualTabId`. Every reader of the prefix treats it generically: `Navbar.tsx:1951-1958` (`id.startsWith('txt_')` → type `textual`, title from `appBarTitle`), `languageOfTab.ts:95-98`. The model-side callers build `textualTabId(modelId)` from model ids only (`openTextualTab.tsx:153`, `:173`, `:210`, `:229`, `:260`). Search: `command grep -rn -E "TEXTUAL_TAB_PREFIX|'txt_|\"txt_|textualTabId\(" frontend/src` (no `__tests__`), 13 lines, all listed above; the search is its own control (it found the definitions). Alternative: a prefix of its own, `txt_lang_<mm>`, at the cost of a line and a test case in the S1 module (Q1).

### 3.4 R4, the EBNF tab's bar (read): holds

`EbnfTab.tsx:222` `<div className="ebnf-tab__bar" role="toolbar" aria-label="EBNF">` with sync state (`:223-226`), status (`:227`), Apply (`:228-231`). Its geometry, `EbnfTab.scss:12-21`: `height: 32px; padding: 0 8px; gap: 8px; border-bottom: 1px solid var(--color-border-secondary); font-size: 12px;`. `EditorBar`'s, `EditorBar.scss:5-15`: `height: var(--jj-toolbar-height)` (40px, `styles/tokens/_layout.scss:18`), `padding: 0 12px 0 20px`, `gap: 4px`, `border-bottom: 1px solid var(--color-panel-border)`.

Adoption, Phase 2: left zone = chip, sync state, status (`ebnf-tab__status` keeps `flex: 1` inside the scroll box); right zone = Apply, so it never scrolls out. `EbnfTab` gets an optional `tabId` prop (rule 11), set by `openEbnfTab`, since it cannot import `ebnfTabId` from the module that imports it. The `.ebnf-tab__bar` rule is no longer applied and stays (rule 9, `// TODO: cleanup`).

**Visible changes, expected** (crops in Phase 2): bar 32 → 40px tall; left inset 8 → 20px; gap 8 → 4px; bottom border `--color-border-secondary` → `--color-panel-border`; Apply moves to the right end, after a 1px divider. Text sizes and colours of sync, status and Apply unchanged (their own classes).

### 3.5 B3 and H7, opening beside (read and measured): holds, and no modifier exists

- APIs: `DockManager.openModelTabBeside(modelId, viewpointId)` (`DockManager.tsx:338-342`, falls back to a tab in the active group), `splitRight` `:355`, `splitRightModel` `:362`; `openTextualTabBeside` (`openTextualTab.tsx:204-223`), whose tail is the general pattern: `besideGroupAction` (`:190-196`, pure) then `dock.dockMove(tab, target, 'middle')` or `withSplitRight(() => dock.dockMove(tab, target, 'right'))`. No equivalent for the EBNF tab or a non-model tab: `command grep -n -E "static [a-zA-Z0-9]+\(|^export function"` over `DockManager.tsx` and `dockGroups.ts`, filtered on `split|beside|open`, lists only the methods above and `openBeside` (`:289`, the Refactoring tab's).
- Modifier: none. `command grep -rln -E "altKey|metaKey"` over `frontend/src` (no tests) → 14 files; filtered to lines that also mention `tab|dock|open|group`, two hits, neither about placement: `TemplateEditorTab.tsx:678` (Cmd/Ctrl+S) and `ObjectNode.tsx:1378` (`if (e.altKey) { openInspector(row, e); return; }`). The same search over `components/abstract` (holds `EditorSwitch.tsx`, `DockManager.tsx`, `tabs/`), `LeftBar.tsx` and `codegen/textual/ui` → 0 lines; the control is the 14-file count from the same tool. «Open beside ▸ <viewpoint>» of the Tree View is a menu item (`DockManager.tsx:334`). R-MT-34, cited by the prompt for the modifier, is the project dashboard. Q2.

### 3.6 R5 and S1 (read and measured): holds

- `LeftBar.tsx:597`, `:607`, `:613`: `if (CODEGEN_BUILD) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openEbnfTab(m.id))` and the same for `openNewModelTab`, `newEbnfLanguage`; `LeftBar.tsx:385` uses `syntaxPrimaryOf` (S1). Gate script present: `frontend/scripts/gates/check-codegen-lazy.ts`.
- Listener precedent, `Navbar.tsx:769-777`: `// «Edit semantics…» of «Simulation roles» (R-SIM-152): the Text tab's Semantics mode, a lazy import (R-GEN-2, P-2026-12-05-0343).` `useEffect(() => { const onOpenSemantics = ... if (CODEGEN_BUILD && metamodelId) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openSemantics(metamodelId)); ...`.
- `registry.ts:124-128`: `LANGUAGE_NAVIGATE: 'jjodel:language-navigate'`, detail `{ metamodelId; entry; create?; fromTabId? }`, "No sender and no listener yet". `command grep -rln "language-navigate\|LANGUAGE_NAVIGATE" frontend/src --include='*.tsx'` → 0; the same tool over `registry.ts` found the entry earlier in this session.
- Codegen already imports shell modules (`TextualTab.tsx:37-41`: `DockManager`, `dockGroups`, `modelTabId`, `EditorBar`), so a chip in `components/editor-v2/` is legal in all four hosts.

### 3.7 Identifiers (measured)

`command grep -r -l -F -- <term> frontend/src frontend/scripts | wc -l`:

| Candidate | Files |
|---|---|
| `language-chip` / `languageChip` / `LanguageChip` | 0 / 0 / 0 |
| `LanguageTextTab` / `language-text-tab` | 0 / 0 |
| `languageNavigate` / `languageRoute` / `LanguageNavigateDetail` | 0 / 0 / 0 |
| `openLanguageEntry` / `openLanguageTextTab` / `openEbnfTabBeside` / `dockTabBeside` | 0 / 0 / 0 / 0 |
| control `sim-panel__chip` | 14 (as in the S1 report) |
| control `jjodel:open-semantics` | 4 |

## 4. Design

### 4.1 Pure routing, `components/abstract/tabs/languageNavigate.ts` (new, bench-executable)

Imports only `./languageOfTab` (types and `languageEntries`, `languageOfTab`). No React, store or `codegen/`.

```ts
import type { LanguageCreateAction, LanguageEntry, LanguageEntryKind, LanguageInput, TabLanguage } from './languageOfTab';

/** The detail of `JjodelEvents.LANGUAGE_NAVIGATE` (R-LN-1); `beside` added by S3. */
export interface LanguageNavigateDetail {
    readonly metamodelId: string;
    readonly entry: LanguageEntryKind;
    readonly create?: LanguageCreateAction;
    readonly fromTabId?: string;
    /** Open in the group right of the active one, splitting it when there is none (Q2); else in the active group. */
    readonly beside?: boolean;
}

/** Where an entry opens. Navigation never writes: a creation action opens the place where the artifact is made (Q4). */
export type LanguageRoute =
    | { readonly kind: 'metamodel'; readonly metamodelId: string; readonly beside: boolean }
    | { readonly kind: 'ebnf'; readonly metamodelId: string; readonly beside: boolean }
    | { readonly kind: 'language-text'; readonly metamodelId: string; readonly mode: 'syntax' | 'semantics'; readonly beside: boolean }
    | { readonly kind: 'none'; readonly reason: string };

/** The route of a `jjodel:language-navigate` detail: unknown or malformed detail, missing metamodel, Syntax of an EBNF-primary language → none; Semantics on its `definedOn` (R-LN-4). */
export function languageRoute(detail: unknown, input: LanguageInput): LanguageRoute;

/** One row of the chip's popover. */
export interface LanguageChipRow {
    readonly entry: LanguageEntry;
    readonly label: 'Metamodel' | 'EBNF' | 'Syntax' | 'Semantics';
    /** «primary» / «derived», or the creation action's label when missing: «Derive EBNF», «New syntax», «New JjSem». */
    readonly state: string;
    /** «on <name>» when `definedOn` is not the language's metamodel (Semantics through `desugaring`). */
    readonly on?: string;
    /** The entry this editor shows (checked, still clickable: it focuses the tab). */
    readonly current: boolean;
}
export function languageChipRows(language: TabLanguage, current: LanguageEntryKind | null, nameOf: (id: string) => string): readonly LanguageChipRow[];
```

`current`: metamodel canvas → `metamodel`; EBNF tab → `ebnf`; `LanguageTextTab` → its mode; model canvas and M1 Text tab → none.

### 4.2 Chip, `components/editor-v2/LanguageChip.tsx` and `LanguageChip.scss` (new)

```ts
export interface LanguageChipProps {
    /** The dock tab hosting the bar: the chip reads its language with `languageOfTab`. */
    readonly tabId: string;
    /** The entry the host shows, checked in the popover. */
    readonly current?: LanguageEntryKind | null;
}
export default function LanguageChip({ tabId, current }: LanguageChipProps): JSX.Element | null;
```

- Reads `idlookup` and the project's `transformations` with `useSelector`; `languageOfTab(tabId, { lookup, transformations })`; renders nothing when null.
- Trigger: `button.language-chip`, icon, the language label (`textualOptionLabel` rule: the record's language name, else the metamodel's name), chevron; 11px, bordered 26px as the other dropdowns (`EditorBar.scss:175-180` gets `.language-chip` in its `:is(...)` list: one selector, so the bar's control grammar holds). `aria-haspopup="menu"`, `title="Language: <name>"`.
- Popover: portalled to `document.body`, `position: fixed` from the trigger's rect (the syntax chip's reason, §3.2); `role="menu"`, rows `role="menuitem"`; Arrow keys, Enter, Escape, Home/End; Alt+Enter and Alt/Option+click = beside (Q2); a footer hint «Alt-click opens beside». A click dispatches `JjodelEvents.LANGUAGE_NAVIGATE` with `{ metamodelId, entry, create?, fromTabId: tabId, beside }` and closes.
- Inside the bar's `fieldset`: disabled with it on an inactive split pane, as the syntax chip.
- Tokens only, no variable defined (rule 28); classes `language-chip`, `language-chip__label`, `language-chip__chevron`, `language-chip-menu`, `language-chip-menu__row`, `__icon`, `__name`, `__state`, `__on`, `__check`, `__hint`.

### 4.3 Hosts

| Host | File | Where | Gate |
|---|---|---|---|
| Model and metamodel canvas | `Toolbar.tsx` | first item of `left`, before `barRuns`; label appended to `fitSignature` | `codegenEnabled && tabId` (Q3) |
| M1 Text tab | `TextualTab.tsx` | replaces the `primary:` span at `:2327`, in the title cell | the Text tab exists only when codegen is on |
| EBNF tab | `EbnfTab.tsx` | first item of the new `EditorBar`'s `left` | as above |
| Language text tab | `TextualTab.tsx` (`LanguageTextTab`) | first item of `left`, `current` = its mode | as above |

### 4.4 Listener and executor

- `Navbar.tsx`, one `useEffect` beside the `OPEN_SEMANTICS` one (`:769-777`): on `JjodelEvents.LANGUAGE_NAVIGATE`, `languageRoute(detail, input from the store)`; `metamodel` → `DockManager.openModelTab(id, null)` or `DockManager.openModelTabBeside(id, null)` (shell, no import); `ebnf` and `language-text` → `if (CODEGEN_BUILD) void import('../../codegen/textual/ui/openTextualTab').then(t => t.openLanguageRoute(route))`.
- `openTextualTab.tsx`, additive: `openLanguageTextTab(metamodelId, mode, beside)`; `openEbnfTab(metamodelId, beside?: boolean)` (optional parameter, existing callers unchanged); one private `placeBeside(tab)` taking the tail of `openTextualTabBeside` with the active group as anchor (`besideGroupAction`, `withSplitRight`), `activate` → `DockManager.open`; `openLanguageRoute(route)`.
- `registry.ts`: the comment of `LANGUAGE_NAVIGATE` gets `beside?: boolean` and loses "No sender and no listener yet". Value unchanged.
- `openSemantics` and its caller «Edit semantics…» unchanged (Q5).

### 4.5 Mockups (ASCII)

M1 Text tab, the chip in place of `primary: metamodel`:

```
┌───────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ ▤ family1  Families  [⌘ Families ▾]  Up to date  │  [T Structured ▾]  ⤓ ⤒ ▥  │ [EBNF|Syntax|Semantics] [◇|▤] │
└───────────────────────────────────────────────────────────────────────────────────────────────────────┘
                       ┌───────────────────────────────────────────────┐
                       │ LANGUAGE  Families                            │
                       ├───────────────────────────────────────────────┤
                       │ ◆   Metamodel    primary                      │
                       │ { } EBNF         Derive EBNF                  │
                       │ ⚙   Syntax       derived                      │
                       │ </> Semantics    New JjSem      on FamilyCore │
                       ├───────────────────────────────────────────────┤
                       │ Alt-click opens beside                        │
                       └───────────────────────────────────────────────┘
```

Model canvas, the chip first in the left zone:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│ [⌘ Families ▾] ↶ ↷ ▦ ⟲ 🗑 ⧉ │ LAYOUT … ⋯ │  − 100% +  │ [Abstract syntax ▾] [◇|▤] [⫼] │░rail░│
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

Metamodel canvas: the same, with ✓ on Metamodel. EBNF tab on `EditorBar` (EBNF-primary language, no Syntax row):

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ [⌘ language_1 ▾]  ✓ In step   In step with the metamodel                      │ [☑ Apply] │
└─────────────────────────────────────────────────────────────────────────────────────────┘
   ┌──────────────────────────────────────┐
   │ LANGUAGE  language_1                 │
   │ ◆   Metamodel    derived             │
   │ { } EBNF         primary          ✓  │
   │ </> Semantics    New JjSem           │
   └──────────────────────────────────────┘
```

Language text tab (`txt_<mm>`):

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ ⌘ Families · language   [⌘ Families ▾]  Saved                     │ [Syntax|Semantics] │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

### 4.6 Tests

`components/abstract/tabs/__tests__/languageNavigate.test.ts`: routes for each entry, plain and beside; Syntax of an EBNF-primary language → none; Semantics through `desugaring` on MM2; each creation action routes where its entry opens, no write; malformed detail and unknown metamodel → none; `languageChipRows` states, `on`, `current`. Mutation bench on `languageNavigate.ts`, results in the commit message (CLAUDE.md §5). The opener side (`openTextualTab.tsx`) does not import in the bench (it imports `DockManager`): a stated gap, not a source-text test.

## 5. Files Phase 2 touches (rule 19)

1. `frontend/src/components/abstract/tabs/languageNavigate.ts` (new): `languageRoute`, `languageChipRows`, types.
2. `frontend/src/components/abstract/tabs/__tests__/languageNavigate.test.ts` (new).
3. `frontend/src/components/editor-v2/LanguageChip.tsx` (new): trigger, portalled menu, dispatch.
4. `frontend/src/components/editor-v2/LanguageChip.scss` (new).
5. `frontend/src/components/editor-v2/EditorBar.scss`: `.language-chip` added to the bordered-control `:is(...)` list.
6. `frontend/src/components/editor-v2/Toolbar.tsx`: chip first in `left`, gated; label in `fitSignature`.
7. `frontend/src/codegen/textual/ui/TextualTab.tsx`: chip in place of the `primary:` span; new `LanguageTextTab`.
8. `frontend/src/codegen/textual/ui/EbnfTab.tsx`: `EditorBar`, chip, Apply in `right`, optional `tabId` prop.
9. `frontend/src/codegen/textual/ui/EbnfTab.scss`: `// TODO: cleanup` on `.ebnf-tab__bar` only if a rule no longer applies; no rule removed.
10. `frontend/src/codegen/textual/ui/openTextualTab.tsx`: `openLanguageTextTab`, `openEbnfTab(…, beside?)`, `placeBeside`, `openLanguageRoute`; `tabId` passed to `EbnfTab`.
11. `frontend/src/pages/components/Navbar.tsx`: the listener.
12. `frontend/src/events/registry.ts`: comment of `LANGUAGE_NAVIGATE` only.

Docs, own commit (P13): `docs/log-inbox/multi-tab.md`, the Status line of the prompt.

Not touched: `EditorV2.tsx`, `EditorBar.tsx`, `languageOfTab.ts` (with Q1 as recommended), any §3.1 file. No Layer Impact Report is owed: no file of the §3.2 trigger.

## 6. Risks

- R1. **Left-zone room on the canvas**: the chip moves editing buttons into `⋯` sooner, more so in a split. Smoke at 1600 and 1280, single and split.
- R2. **`txt_<mm>` double meaning**: a model id and a metamodel id under one prefix. Ids are distinct pointers (`joiner/classes.ts:598`, S1 report §3.3), and every reader of the prefix is generic (§3.3). A future reader that assumes "a model" would be wrong silently: the id function gets a doc line.
- R3. **Two Syntax/Semantics editors of one language open at once** (the M1 Text tab's modes and `LanguageTextTab`): each keeps its draft; `trackSemanticsDraft` is keyed by metamodel (`TextualTab.tsx:3000`), so two dirty drafts of one metamodel register twice. **Inferred**, not measured; Phase 2 reads `semanticsDrafts.ts` and states what Save does with two.
- R4. **EBNF tab look** changes (§3.4), for Alfonso's visual check.
- R5. **Basic mode or opt-out**: with the gate of Q3 the chip is absent there, so R-LN-1 «every editor» holds only where textual notation is on.

## 7. Questions

1. Id of the metamodel-level tab: `txt_<metamodelId>` (S1 resolves it unchanged) or a prefix of its own `txt_lang_<metamodelId>` (one more line and case in `languageOfTab.ts`)? Recommended: `txt_<metamodelId>`.
2. No "beside" modifier exists (§3.5): which one opens an entry in Split Right? Recommended: Alt/Option+click and Alt+Enter in the popover, with a hint row; VS Code's Explorer uses Alt+click for "open to the side".
3. Show the chip only where textual notation is on (Advanced, setting on, codegen build), as the Text entry of `Diagram | Text`? Recommended: yes; three of four entries open codegen modules.
4. Do creation actions write on click, or open where the artifact is made (Derive EBNF opens the EBNF tab on the canonical print; New syntax and New JjSem open the language text tab, empty)? Recommended: open only, nothing written until Save or Apply.
5. Keep, in S3, the M1 Text tab's `EBNF | Syntax | Semantics` modes and `openSemantics` («Edit semantics…», a model's Text tab) as they are? Recommended: keep both; S4 moves role configuration and can retarget «Edit semantics…».
6. Accept the EBNF tab's visible changes of §3.4 (40px bar, 20px inset, panel-border token, Apply at the right end)? Recommended: yes, they are the shared bar's geometry (R-MT-38).
