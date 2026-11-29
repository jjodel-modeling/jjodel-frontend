# Discovery — abstract syntax notations and color schemes, before the two theme axes

- Prompt-ID: P-2026-11-29-1405 (`docs/prompts/claude_2026-11-29_1405_prompt_abstract_syntax_theme_discovery.md`)
- Chat: C-2026-11-29-1405
- Session: 1cf51e8b-fbc0-4a75-b39c-82389c23a7ba
- Tree: `/Users/alfonso/jjodel-w-astheme`, branch `as-theme`, HEAD `78b9cafeb` (code identical to trunk `5b6027483`: the two commits after it are docs only)
- Executor: Opus 5.5 (`claude-opus-5-5`)
- Lane: discovery, read-only. No tracked file changed except this report and its log entry.

This report is a set of hypotheses with evidence, not a reference. Whoever uses it downstream rereads the real files.

Tags: **[read]** = read in a file in this phase; **[measured]** = a run in this phase, on HEAD `78b9cafeb`, vite dev server on port 3147, Chromium through Playwright, a throwaway probe under `/tmp/astheme/` (not committed).

## 0. Answer in brief

**Answer.** The direction can be cut into lanes without a data migration. No project file carries a notation or scheme id. They live only in the browser's `localStorage` (§4.1, §4.3). An unknown stored id already opens on Structured + Default, with 0 page errors and 0 console errors (§4.2). The abstract syntax is drawn from code and SCSS, so no VersionFixer migration is needed, and no file of the critical zone has to be touched. The one indirect contact is the IR reading four root variables (§6). `er` has node and edge code of its own. `simplified` and `wireframe` are SCSS only, and both also drop composition diamonds (§1, H2). Edge ink, edge labels, cardinality text and the selection rings bypass the schemes (§2.4). Today only the `compact` notation hides attributes (§7).

**Recommendation.** Option A. It adds two root classes, `nodestyle-<id>` and `colorset-<id>`. The ramps live in tokens, and each style maps fixed steps onto today's consumer variables. Custom palettes keep their stored shape `{id, name, seed}` (§8). Slicing (§8): 1 retire-notations; 2 attributes-toggle; 3 attributes-toggle-ui; 4 ramps-and-styles; 5 style-and-set-selector; 6 custom-palettes-as-ramps; 7 retire-old-schemes (a deletion that waits for a yes). Start with lane 1.

**Decisions awaiting Alfonso.** Ratify the direction and Option A. Give a yes before any narrowing of the exported `NotationMode` / `ColorScheme` unions (Rule 11) and before any deletion (Rule 9, lane 7). Answer the seven questions below.

1. Ramp roles: primary, neutral and enum accent. Is a fourth role needed for packages and objects?
   Recommended: none, Alfonso decides
2. Should the edge ink follow the color set, or stay the neutral slate-900 ink?
   Recommended: none, Alfonso decides
3. High Contrast and Print: keep both as color sets, turn Print into a style plus a set, or retire them?
   Recommended: Print becomes the outlined style plus a neutral set (Option A). High Contrast: none, Alfonso decides
4. The five curated palettes (Sapphire to Crimson): do they become color sets, or go?
   Recommended: they go in lane 7 after a yes, with stored ids falling back to Default (§4.2)
5. Compact as a toggle: hide attributes only, or attributes and operations?
   Recommended: none, Alfonso decides
6. Where do the ramps live: `styles/tokens/` (Rule 28) or beside `_themes.scss`?
   Recommended: none, Alfonso decides
7. Delete the `er`, `simplified` and `wireframe` code in the same series, or leave it unreachable?
   Recommended: leave it unreachable with `// TODO: cleanup` until a yes. The deletion is lane 7 (§8)

## Goal

Measure what the five notations and the nine built-in color schemes do today, where their ids are stored and who names them, so that the agreed direction can be cut into lanes: one notation (Structured), `compact` as a View toggle, and two independent axes, node style and color set as tonal ramps.

## Hypotheses under test

| # | Hypothesis | Verdict |
|---|---|---|
| H1 | No saved project carries a notation other than Structured (Alfonso's belief). | **Holds, and more strongly than stated**: no project file carries a notation or scheme id at all (§4). The ids live only in the browser's `localStorage`. A user's own localStorage may hold `er` etc.; that cannot be measured from the repo. |
| H2 | `er`, `simplified`, `wireframe` are self-contained and can be retired without touching other code. | **Partly**. `er` has its own node and edge code in three components (§1). `simplified` and `wireframe` are SCSS only, but the uml-only test of composition diamonds means today's `wireframe` and `simplified` also drop diamonds (§1). |
| H3 | A color scheme is a class on `.editor-v2` that sets custom properties, and every abstract-syntax color reads them. | **Partly**. The mechanism holds (§2). The edge ink, edge label, cardinality text, selection and drop rings read design-system tokens or literals that no scheme sets (§2.4). |
| H4 | The abstract syntax nodes are drawn from code and SCSS, not from persisted templates, so no VersionFixer migration is needed. | **Holds** (§6). |
| H5 | Nothing exists today to hide attributes apart from the `compact` notation. | **Holds** (§7). |

## Files read (full paths)

- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/types.ts` (1-30)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/canvasViewChoices.ts` (whole, 201 lines)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/_notations.scss` (whole, 199 lines)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/_color-schemes.scss` (1-269 read; 270-701 outlined by selector only: they are the selector UI styles)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/_themes.scss` (whole, 199 lines)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/EditorV2.scss` (windows 2100-2240, 2486-2545, 3005-3274, 4566-4640; hard-coded colors scanned over 2150-3280)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/EditorV2.tsx` (windows 1160-1254, 3690-3712, 5543, 5560-5575; grep for notation and scheme)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/nodes/ClassNode.tsx` (415-447, 730-770, 900-904)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/nodes/EnumNode.tsx` (148-150, 185-215)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/edges/UnifiedEdge.tsx` (201-204, 760-771, 810-813, 860-970, 1010-1050, 1275-1290, 1380-1450; grep)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/components/ColorSchemeSelector.tsx` (25-56, 300-460)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/Toolbar.tsx` (1355-1375)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/utils/derivePalette.ts` (48-120)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/hooks/useCustomPaletteStyleSheet.ts` (whole)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/abstract/tabs/groupPersistence.ts` (whole, 359 lines)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/abstract/DockManager.tsx` (392-406)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/pages/components/Navbar.tsx` (816-820, 1620-1690)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/styles/tokens/_colors-light.scss` (grep: 29-34, 118, 238, 446-452)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/components/editor-v2/viewpoint/ir/irStyle.ts`, `IRNodeContent.tsx` (grep only)
- `/Users/alfonso/jjodel-w-astheme/frontend/src/services/CanvasExportService.ts` (grep only)
- `/Users/alfonso/jjodel-w-astheme/frontend/scripts/smoke/states.ts` (100-261), `frontend/scripts/probe/stale-m1-edge.ts` (50-69, 162-177, 290-349): harness patterns reused by the throwaway probe

---

## 1. What each notation changes

The notation is applied two ways: a root class and a context value.

- Root class **[read]** `EditorV2.tsx:5543`: `` className={`editor-v2 theme-light notation-${notation}${colorScheme !== 'default' ? ` scheme-${colorScheme}` : ''}... ``
- Context **[read]** `EditorV2.tsx:5253`: `editorContextValue = useMemo(() => ({ takeSnapshot, notation, ...`

Every branch, found by `command grep -rn -E "notation(Mode)?\s*===?\s*'|notation-(uml|simplified|compact|wireframe|er)\b|case '(uml|...)'"` over `frontend/src` (`.ts`, `.tsx`, `.scss`), plus a grep of `\bnotation\b` in `nodes`, `edges`, `components`, `hooks`, `utils`, `layout`. Hits outside this list are a different namespace (`roles.notation === 'statechart'` etc. in `viewpoint/derive/`, the derived viewpoint notations of R-VP, not `NotationMode`). Positive control: the same grep returned the known `_notations.scss:11`.

| Site | Code (verbatim) | Effect |
|---|---|---|
| `nodes/ClassNode.tsx:446` | `const showBody = notation !== 'compact';` | compact: no body |
| `nodes/ClassNode.tsx:739-745` | `{showBody && hasContent && notation === 'er' && (` … `{attributes.map(a => a.name).join(', ')}` | er: comma list of attribute names, operations dropped |
| `nodes/ClassNode.tsx:747` | `{showBody && hasContent && notation !== 'er' && (` | every other notation: compartments |
| `nodes/EnumNode.tsx:150` | `const showBody = notation !== 'compact';` | compact: no literals |
| `nodes/EnumNode.tsx:190-196` | `{showBody && hasLiterals && notation === 'er' && (` … `{data.literals.map(l => l.name).join(', ')}` | er: comma list of literals |
| `edges/UnifiedEdge.tsx:204` | `const isERNotation = notation === 'er';` | er flag |
| `edges/UnifiedEdge.tsx:812` | `const showDiamonds = notation === 'uml' && !isInheritance && !isM1Edge;` | **diamonds only in Structured** |
| `edges/UnifiedEdge.tsx:813` | `const showCardinality = (notation === 'uml' \|\| notation === 'wireframe') && !isInheritance && !isM1Edge;` | multiplicity text in Structured and Wireframe only |
| `edges/UnifiedEdge.tsx:865, 914, 1023, 1119` | `{!isERNotation && (` / `markerEnd={isERNotation ? undefined : ...}` / `(isERNotation ? undefined : \`url(#${markerTriangleId})\`)` / `{isInheritance && !isERNotation && (` | er: no generalization triangle |
| `edges/UnifiedEdge.tsx:952-966, 1431-1443` | `{/* ISA label for ER notation on trunk */}` … `<span className="edge-label__text edge-label__isa">ISA</span>` | er: «ISA» label on inheritance |
| `edges/UnifiedEdge.tsx:1066` | `const isaLabelVisible = isInheritance && isERNotation;` | er: label portal mounts |
| `_notations.scss:11-19` | `.editor-v2.notation-simplified { .mm-node__stereotype { display: none; } .mm-field__type { display: none; } ... .edge-cardinality { display: none; } }` | simplified |
| `_notations.scss:22-28` | `.editor-v2.notation-compact { .mm-node { min-width: 100px; } .mm-node__stereotype { display: none; } }` | compact |
| `_notations.scss:31-66` | `--class-header-bg: transparent; ... --node-bg: transparent; ... .mm-node { border-width: 1.5px; } .mm-package .mm-node__container { border-style: dashed; }` | wireframe |
| `_notations.scss:69-105` | `.mm-node { border-radius: 12px; } ... .mm-node__body--er { ... } .edge-label__isa { ... }` | er |

No layout code branches on the notation: `utils/elkLayout.ts:174,185` speak of a viewpoint notation's profile, not `NotationMode` **[read]**.

**What the user sees** (from the code above; only Structured was rendered in this phase):

- **Structured (`uml`)**: header (stereotype, name), attribute and operation compartments with name, `:` separator, type, bound; composition and aggregation diamonds; multiplicity text; inheritance triangle.
- **Simplified**: compartments kept, attribute *names only* (type, separator, bound hidden), no stereotype, no header badge; no diamonds (JS, `:812`), no multiplicity (JS `:813` and CSS `:18`, redundant).
- **Compact**: header only; the body is not rendered, not hidden by CSS (`ClassNode.tsx:446`, `EnumNode.tsx:150`), so the empty drop zone `ClassNode.tsx:902` (`{showBody && !hasContent && (`) also goes; min width 100px; no stereotype; no diamonds, no multiplicity.
- **Simplified vs Compact, exactly**: Simplified keeps the attribute and literal compartments with names only; Compact removes the body. Both lose stereotype, diamonds and multiplicity. Compact keeps the header badge, Simplified hides it (`_notations.scss:16`).
- **Wireframe**: transparent headers and node fill, no shadows, 1.5px borders, dashed package frame; multiplicity shown; **no diamonds** (`:812` is uml-only). So today Wireframe is not a pure look: it changes what the edge says.
- **ER**: rounded 12px nodes, body as a comma list of names, operations not shown, no stereotype, no diamonds, no multiplicity, inheritance without triangle and with «ISA».

**Lines that exist only for one notation** **[read]**:

| Notation | TS/TSX lines of its own | SCSS lines of its own | Shared lines carrying a branch |
|---|---|---|---|
| `er` | 53: `ClassNode.tsx:739-745` (7), `EnumNode.tsx:189-196` (8), `UnifiedEdge.tsx:204` (1), `:763-771` `midPoint` (9; used only at `:1437`, 2 hits for `midPoint` in the file), `:952-966` (15), `:1431-1443` (13) | 38: `_notations.scss:68-105` | 6: `UnifiedEdge.tsx:865, 914, 1023, 1066, 1119`; `ClassNode.tsx:747`, `EnumNode.tsx:198` carry `notation !== 'er'` |
| `simplified` | 0 | 10: `_notations.scss:10-19` | — |
| `wireframe` | 0 | 37: `_notations.scss:30-66` | 1: `UnifiedEdge.tsx:813` |
| `compact` | 0 of its own | 8: `_notations.scss:21-28` | 2: `ClassNode.tsx:446`, `EnumNode.tsx:150` |

Plus the classes `mm-node__body--er` and `mm-node__er-attrs` (only in `ClassNode.tsx:740-741`, `EnumNode.tsx:191-192`, `_notations.scss:86,93`) and a comment `EditorV2.tsx:3700-3702` that names `er` and `compact` as hosts without row entries.

## 2. How a color scheme is applied

### 2.1 Mechanism [read]

- A class `scheme-<id>` on the `.editor-v2` root, omitted for `default` (`EditorV2.tsx:5543`, quoted in §1). The same root always carries `theme-light`.
- Each scheme is a block `.editor-v2.scheme-<id> { &.theme-light { --var: value; ... } }` that overrides custom properties (`_color-schemes.scss:12-269`). Sapphire to Crimson also nest re-overrides under `.mm-class.abstract`, `.mm-enum`, `.mm-package` (e.g. `_color-schemes.scss:55-66`). Print and Wireframe-like overrides also set non-color properties: `_color-schemes.scss:252-268`, `.mm-node__header { border-bottom: 1px solid var(--border-default); }`, `box-shadow: none !important`, `.mm-node { border-width: 1.5px; }`.
- Default: no block. The values are the map `$editor-v2-theme-light` (`_themes.scss:24-182`), emitted on `.editor-v2.theme-light` and on `:root` (`_themes.scss:185-199`).
- Custom palettes: same class mechanism, rules injected at runtime into `<style id="jjodel-custom-palettes">` (`hooks/useCustomPaletteStyleSheet.ts:17, 31-35`).
- The three partials are imported in order by `EditorV2.scss:4-6`: `@import './themes'; @import './notations'; @import './color-schemes';`.
- The scheme class stays on the root while a viewpoint is shown (`:5543` does not look at the viewpoint); only the menu entries are disabled (`canvasViewChoices.ts:142`). IR nodes read `--node-bg` and `--border-default` (`viewpoint/ir/irStyle.ts:73`, `IRNodeContent.tsx:557, 608-609, 629`), so Print and High Contrast, which set `--border-default` (`_color-schemes.scss:220, 250`), reach viewpoint rendering too. **[read]**, not rendered.

### 2.2 Variables a scheme sets [read]

Distinct names set by the eight built-in blocks, counted with `awk 'NR>=12 && NR<=269' _color-schemes.scss | grep -o -E "^\s*--[a-z0-9-]+" | sort | uniq -c` (25 names):

`--node-header-text` (17 decls), `--stereotype-color` (12), `--class-header-bg`, `--class-abstract-header-bg`, `--enum-header-bg`, `--package-header-bg`, `--object-header-bg`, `--orphan-header-bg`, `--orphan-border-color`, `--field-type-color` (8 each), `--package-header-text` (7), `--enum-accent`, `--package-accent` (6), `--border-default` (2), and once each `--package-body-bg`, `--node-shadow`, `--node-shadow-deep`, `--node-bg`, `--field-name-color`, `--edge-selected`, `--edge-marker-stroke`, `--edge-color`, `--accent`, `--accent-hover`, `--accent-muted`.

Per scheme (distinct / declarations): monochrome 14/14, sapphire 13/16, amethyst 13/16, jade 13/16, terracotta 13/16, crimson 13/16, high-contrast 15/15, print 16/16. Only High Contrast touches edges (`--edge-color`, `--edge-marker-stroke`, `_color-schemes.scss:218-219`); only Monochrome sets `--edge-selected` and the legacy `--accent` trio (`:26-29`; `--accent-hover` has 0 consumers, see below). Monochrome writes the legacy token `--accent`, which Rule 27 forbids reintroducing.

### 2.3 Who reads them [read]

Consumers counted with `/tmp/varuse.sh` (`grep -rn -E "var\(--<name>[,)]"` over `frontend/src`, `.scss/.tsx/.ts`); positive control in the same run: `--class-header-bg` 1 hit, `--border-default` 40.

- Node headers: `EditorV2.scss:2493` `background: var(--class-header-bg);`, `:2500` abstract, `:2521` enum, `:2291` package, `:2596` object, `:2661` orphan; header text `:2189` `color: var(--node-header-text);`; stereotype `:2227` `color: var(--stereotype-color, rgba(255, 255, 255, 0.6));`.
- Node body and frame: `EditorV2.scss:2136-2138` `background: var(--node-bg); border: 1px solid var(--border-default); border-radius: 4px;`.
- Rows: name `:2734, :2803, :2848` `var(--field-name-color)`; type `:2756, :2826` `var(--field-type-color)`; bound `:2791`; literal `:2963, :2978`.
- Edges: `:3013-3021` `.reference-edge { stroke: var(--edge-color); stroke-width: 1; ... &.selected { stroke: var(--edge-selected); stroke-width: 1.5; } }`; `.inheritance-edge` the same (`:3030-3039`); markers `:3055-3073` (`.reference-marker.filled|hollow|arrow` on `--edge-marker-stroke` / `--edge-marker-fill`); triangle `:3093-3103`.
- Edge labels: `:3150-3160` `.edge-label__text { ... color: var(--text-secondary); background: var(--color-edge-label-bg); ... }`; multiplicity `:3177-3188` `.edge-cardinality { ... color: var(--text-muted); background: var(--canvas-bg); ... }`.
- Canvas: `:20, :1895, :1898` `background: var(--canvas-bg);`.
- 0 consumers: `--canvas-dots`, `--accent-hover` (same run).

### 2.4 Colors of the abstract syntax that bypass the schemes [read]

- **Edge ink** is a design-system token, not a canvas token: `_themes.scss:97` `'edge-color': var(--color-inode-name),` and `:101` `'edge-marker-stroke': var(--color-inode-name),`; `--color-inode-name: #{$slate-900};` (`styles/tokens/_colors-light.scss:449`). It is the same ink as IR instance names; only High Contrast overrides it.
- **Edge label text and box**: `--text-secondary` and `--color-edge-label-bg` (`EditorV2.scss:3153-3154`), no scheme sets them.
- **Multiplicity**: `--text-muted` on `--canvas-bg` (`EditorV2.scss:3181-3182`), no scheme sets them.
- **Selection and drop rings, literal rgba**: `EditorV2.scss:2483` `rgba(14, 165, 233, 0.25)`, `:2530` `rgba(124, 58, 237, 0.3)` (enum, violet whatever the scheme), `:2535`, `:2560` `rgba(16, 185, 129, 0.3)` (package), `:2700, :2705` amber (object). Scan: `awk 'NR>=2150 && NR<=3280 && /#hex|rgba?\(/ && !/var\(--x, *(#|rgba)/'` over `EditorV2.scss`, 6 lines printed.
- **Fallbacks inside `var()`** (inert while the token is defined): `:2227`, `:2596`, `:2661`.
- **Inline in TSX**: `UnifiedEdge.tsx:1312` `style={{ fill: 'var(--color-inode-surface)', stroke: irStroke ?? 'var(--color-inode-name)', ... }}` (IR junction, not abstract syntax).
- **Header badge**: `_themes.scss:75-76` `'header-badge-bg': rgba(0, 0, 0, 0.2), 'header-badge-color': rgba(255, 255, 255, 0.85),` no scheme sets them.
- `.react-flow__edge-path { stroke-width: 1.5; }` (`EditorV2.scss:3131-3134`) does not reach the abstract-syntax path: measured width is 1px (below).

### 2.5 Values of the Default scheme [measured]

Computed styles on a metamodel imported from `/tmp/astheme/Theme.ecore` (abstract `Shape` with `name: EString`, `color: Color`; `Circle extends Shape` with `radius: EInt`; `Drawing` with containment `shapes 0..*` and reference `focus 0..1`; enum `Color {RED, GREEN}`). Root class measured: `editor-v2 theme-light notation-uml`.

| Part | Value |
|---|---|
| Concrete class header (`Circle`) | bg `rgb(123, 175, 212)` = `#7bafd4`, text `rgb(30, 41, 59)` = `#1e293b` |
| Abstract class header (`Shape`) | bg `#a8b5c4`, text `#1e293b` (name italic, `EditorV2.scss:2503-2505`) |
| Enumeration header (`Color`) | bg `#a595c9`, text `#1e293b` |
| Node body | bg `#ffffff`, border `1px rgba(0, 0, 0, 0.12)`, radius 4px |
| Attribute name | `#1e293b`, 12px |
| Attribute type | `rgb(3, 105, 161)` = `#0369a1`, 12px |
| Edge stroke and width | `rgb(15, 23, 42)` = `#0f172a`, 1px (reference and inheritance alike) |
| Generalization triangle | fill `#f8fafc`, stroke `#0f172a`, 1px |
| Composition diamond (filled) | fill `#0f172a`, stroke `#0f172a`, 1px |
| Reference arrowhead | fill none, stroke `#0f172a`, 1.5px |
| Role label (`shapes`, `focus`) | text `rgb(71, 85, 105)` = `#475569`, box `rgba(255, 255, 255, 0.9)`, 10px |
| Multiplicity (`0..*`, `0..1`) | text `rgb(100, 116, 139)` = `#64748b`, bg `#f1f5f9`, 10px |
| Canvas background | `#f1f5f9` |

The three header fills differ in hue and only a little in lightness (`#7bafd4`, `#a8b5c4`, `#a595c9`): concrete vs abstract is carried mostly by hue plus the italic name; in grayscale they are close. This is the property the new axes must fix (direction point 2).

**Prior art, not wired**: `EditorV2.scss:4569-4631` holds three header variants toggled from DevTools on `body` (`// Usage:  document.body.classList.add('header-variant-a')`). Variant B is `border-top: 4px solid var(--variant-b-accent, #5b8fb9);` over `#f8fafc` headers, close to the «thin accent bar over a light tint» candidate. `header-variant` has no TS consumer (grep over `.ts/.tsx/.scss`: only `EditorV2.scss:4572-4612`).

## 3. Custom palettes [read]

- Shape (`types.ts:17-21`): `export interface CustomColorScheme { id: string; // 'custom-<uuid>' ... name: string; seed: string; // hex seed color }`.
- Storage: `localStorage['jjodel.customPalettes']`, a JSON array, global per browser (not per user, not per project): `EditorV2.tsx:1202` `localStorage.getItem('jjodel.customPalettes')`, written at `:1209`. Measured in the probe: `jjodel.customPalettes []` after a canvas mounts.
- What the editor lets a user set: a name and one seed color, at creation only (`ColorSchemeSelector.tsx:424-440`, `type="color"` `title="Seed color"`); afterwards rename and delete only (`:388-401`); the seed cannot be edited. Delete of the active palette falls back to `default` in this tab only (`EditorV2.tsx:1246-1249`).
- Derivation (`utils/derivePalette.ts:65-99`): HSL from the seed, 12 root vars + 2 under `.mm-class.abstract` + 1 under `.mm-enum` + 1 under `.mm-package`, i.e. **13 distinct variables** (`--class-header-bg`, `--class-abstract-header-bg`, `--enum-header-bg`, `--package-header-bg`, `--object-header-bg`, `--orphan-border-color`, `--orphan-header-bg`, `--node-header-text`, `--stereotype-color`, `--field-type-color`, `--enum-accent`, `--package-accent`, `--package-header-text`). A curated palette sets the same 13 (§2.2): `derivePalette.ts:63` `Mirrors the structure of the curated palette blocks 1:1.` Neither touches edges, labels or node body.
- The derivation is already ramp-like (fixed lightness steps per role: header L92/95/93/97, text L26/35/27/28, accents L41-47), but it emits role-specific vars, not a ramp.

## 4. Persistence and fallback

### 4.1 Where an id is stored [read]

| Store | Key / field | Written by | Unknown id |
|---|---|---|---|
| Global, last choice | `localStorage['editor-v2-notation']`, `['editor-v2-color-scheme']` (`groupPersistence.ts:72-75`) | a choice only (`chooseViewPref`, `:114-117`) | ignored by `openingViewPref` (`:101-111`: `return global !== null && isValid(global) ? global as T : fallback;`) |
| Per tab (R-MT-40) | `localStorage['jjodel.editorGroups.<userId\|anon>.<projectId>']`, each artifact tab `{ notation?, colorScheme? }` (`:28`) | mount and every change (`noteTabViewPref`, `EditorV2.tsx:1190, 1221`), 400 ms persister | accepted by the record validator as any string (`:215` `if (!isOptString(t.notation) \|\| !isOptString(t.colorScheme)) return false;`), passed through by prune (`:267` `// Notation and colors pass as they are: the canvas checks them when it opens`), seeded by `DockManager.tsx:401-402`, rejected at canvas open by `VALID_NOTATIONS` / `VALID_SCHEMES` (`EditorV2.tsx:1186-1188, 1216-1219`) |
| Custom palettes | `localStorage['jjodel.customPalettes']` | `EditorV2.tsx:1209` | a non-array is read as `[]` (`:1204`); an entry without `id` or `seed` is skipped by the injector (`useCustomPaletteStyleSheet.ts:29`) |
| In memory | `tabViewPrefs` map (`groupPersistence.ts:77`), `views` map (`canvasViewChoices.ts:167`) | — | — |

**Not stored anywhere else.** `command grep -rln -E "editor-v2-notation|editor-v2-color-scheme|jjodel\.customPalettes|colorScheme|NotationMode"` over the whole repo (`.ts .tsx .js .java .py .json`, `node_modules` and `dist` excluded) lists only `groupPersistence.ts` (+ test), `DockManager.tsx`, `EditorContext.tsx`, `Toolbar.tsx`, `canvasViewChoices.ts` (+ test), `EditorV2.tsx`, `types.ts`, `ColorSchemeSelector.tsx`, and two probes where `colorScheme` is Playwright's `newContext({ colorScheme: 'light' })` (`frontend/scripts/probe/dark-theme-removal.ts:124`). No hit in `frontend/src/redux`, `joiner`, `services`, `persistance`, `cloudflare-worker`, `tools` (a second grep over those dirs for `scheme-|notation-|colorScheme|editor-v2-notation` returned nothing; positive control in the same command, `VersionFixer` in `redux/VersionFixer.tsx`, returned 79). The two loops that walk all of `localStorage` filter by their own prefix (`jjodie/rag/vectorStore.ts:213-216`, `services/PromptService.ts:408-410`). Image export (`services/CanvasExportService.ts:6`, `html-to-image`) captures the rendered colors and carries no id. Server side: none.

### 4.2 Fallback in a running dev build [measured]

Probe `/tmp/astheme/probe.ts`: new project, import `Theme.ecore`, the metamodel tab opens, Save, then set `editor-v2-notation = 'bogus-notation'`, `editor-v2-color-scheme = 'bogus-scheme'`, and the same two values on the tab of the `jjodel.editorGroups.*` record; reload, wait 15 s.

- Seeded record (verbatim): `{"tabs":[{"id":"Pointer1795960203780_USER_4",...,"viewpointId":null,"notation":"bogus-notation","colorScheme":"bogus-scheme"}]`.
- After reload: the tab is restored, root class `editor-v2 theme-light notation-uml` (no `scheme-` class), nodes `Shape, Circle, Drawing, Color`, every color identical to §2.5. So: Structured and Default.
- The tab's record entry is rewritten to `"notation":"uml","colorScheme":"default"` (mount note + persister); the global keys stay `bogus-notation` / `bogus-scheme` until the next choice.
- Page errors 0, console errors 0, over the whole run.
- First attempt without Save: the reload showed the project with 0 metamodels (screenshot `/tmp/astheme/after-reload.png`), because an import is not persisted until saved; that run measured nothing about the fallback and is not counted.

### 4.3 Can a saved project file carry either id? [measured + read]

No. After Save, the project entry in `localStorage['projects']` (15 015 bytes, `state` present) does not match `/notation|colorScheme|editor-v2-/` (probe field `savedProject: {"len":15015,"hasNotation":false,"hasState":true}`), and §4.1's grep finds no writer in the D-layer, the export services or the server. So H1 holds for every project file; a browser that chose ER keeps `er` in its own localStorage only.

## 5. Who else names the ids [measured, grep]

Counts by `/tmp/idcount.sh` (system `grep -rE`, pattern `(['"\`])<id>\1|notation-<id>\b|scheme-<id>\b|notation:<id>\b`); format files/occurrences. Areas: tests = `frontend/src` files under `__tests__` or `*.test.*`; probes = `frontend/scripts`; docs = `docs`; `scripts`, `tools` at repo root.

| id | tests | probes | docs | scripts | tools |
|---|---|---|---|---|---|
| uml | 3/13 | 0 | 9/15 | 0 | 0 |
| simplified | 2/2 | 0 | 3/7 | 0 | 0 |
| compact | 6/33 | 0 | 22/42 | 0 | 0 |
| wireframe | 1/2 | 0 | 6/17 | 0 | 0 |
| er | 3/17 | 0 | 8/14 | 0 | 0 |
| default | 38/106 | 8/24 | 75/177 | 0 | 2/2 |
| monochrome | 1/9 | 0 | 4/5 | 0 | 0 |
| sapphire | 0 | 0 | 3/10 | 0 | 0 |
| amethyst | 0 | 0 | 2/4 | 0 | 0 |
| jade | 1/1 | 0 | 2/4 | 0 | 0 |
| terracotta | 0 | 0 | 2/4 | 0 | 0 |
| crimson | 0 | 0 | 2/4 | 0 | 0 |
| high-contrast | 0 | 0 | 5/9 | 0 | 0 |
| print | 5/10 | 0 | 7/16 | 0 | 0 |

The pattern is lexical, so generic words over-count. Files that really name a notation or scheme id (per-file listing, `grep -c`):

- `frontend/src/components/abstract/tabs/__tests__/groupPersistence.test.ts`: uml 9 lines, simplified 1, compact 10, wireframe 2, er 14, monochrome 9.
- `frontend/src/components/editor-v2/__tests__/canvasViewChoices.test.ts`: uml 1, simplified 1, compact 2, er 2, jade 1, print 1.
- `frontend/src/components/editor-v2/utils/__tests__/derivePaletteLight.test.ts` (custom palettes; named by the `--field-type-color` search, not by an id).
- Unrelated namespaces, not ids of ours: `compact` in `viewpoint/ir/__tests__/formAutoLayout.test.ts`, `irFormControlPadding.test.ts`, `authoring/__tests__/formAuthoring.test.ts`, `jjform/__tests__/themes.test.ts`; `print` in `sim/__tests__/*`, `model/simulation/__tests__/boardCodec.test.ts`; `er` in `viewpoint/derive/__tests__/notations.test.ts:416` (`derivedNotation: 'er'`, a derived viewpoint notation); `uml` in `jjscript/executor/__tests__/classShellFlags.test.ts:71-72` (a package named `uml`); every `default`.
- Probes: 0 name a notation or scheme id (positive control: `ls frontend/scripts/probe` lists 89 files and finds `derived-notations-edges.ts` by name). The probes of P-2026-11-20-2310 and P-2026-11-21-0100 are not in the repo.
- Docs that name the retiring ids: `simplified` in `EDITOR-V3-DESIGN.md`, `claude-code-log-archive.md`, this prompt; `wireframe` adds `discovery/2026-06-06_canvas_color_schemes.md`, `discovery_2026-07-22_ir_box_layering.md`, `discovery_2026-09-22_ir_default_fill.md`; `er` adds prompts and discoveries of 2026-07-22 and 2026-09-16; `high-contrast` in `discovery/2026-06-06_custom_palettes_verify.md`, `2026-06-06_canvas_color_schemes.md`, `discovery_2026-10-19_tack_settings_notifications.md`. History, none normative.

## 6. Persisted views [read]

The abstract syntax is drawn from code and SCSS only. `ClassNode` takes the template path only when the node carries a viewpoint template: `ClassNode.tsx:424-437` `if (data.jsxString) { return ( <div className={\`mm-node mm-class viewpoint-wrapper ...\`}> ... <ViewpointRenderer jsxString={data.jsxString} context={data} />`; otherwise it renders the header and compartments from JSX (`:442` on). `common/DV.tsx` and `utils/defaultViewTemplate.ts` carry the classic default views (`DV.tsx:101-138` are textual templates, `'Class':\`{{>Annotations}}{{#if isAbstract}}abstract ...`) and name no header class or notation (grep `class-header-bg|mm-node__header|notation` over both: 0 hits; positive control in the same command, `jsxString` in `VersionFixer.tsx` and `defaultViewTemplate.ts`: 2 files). So Rule 14 (VersionFixer migration) does not apply to a restyle of headers and edge strokes.

Files of the critical zone (CLAUDE.md §3.1) such a restyle touches: **none by necessity**. `_themes.scss`, `_color-schemes.scss`, `_notations.scss`, `EditorV2.scss`, `ClassNode.tsx`, `EnumNode.tsx`, `UnifiedEdge.tsx`, `ColorSchemeSelector.tsx`, `canvasViewChoices.ts`, `groupPersistence.ts` are not in the table. One indirect contact: `viewpoint/ir/` (critical zone) reads `--node-bg`, `--border-default`, `--canvas-bg`, `--node-shadow` (`irStyle.ts:73` and others). A node style that redefines those four on the root changes IR rendering on viewpoint tabs; the safe path is to leave them untouched and move the style onto header and frame variables only, or to scope the style class so it does not reach `.ir-node-content`.

## 7. `compact` as a toggle [read]

- No other way exists to hide attribute compartments: `command grep -rn -E "collapsed|hideAttributes|showAttributes|attributesHidden|showFields|showOperations|showBody|isCollapsed"` over `nodes`, `contexts`, `EditorV2.tsx`, `Toolbar.tsx` finds only `showBody = notation !== 'compact'` (`ClassNode.tsx:446`, `EnumNode.tsx:150`) and the IR containment collapse of `ObjectNode.tsx:39, 922-995` (`irCollapseState`, M1 viewpoint objects, a different feature).
- The existing View toggles are not per tab: `Show edge labels`, `Show background`, `Show dot grid` live in the topbar (`Navbar.tsx:1671-1688`), each in a global key (`jjodel.showEdgeLabels`, `jjodel.showBackground`, `EditorV2.tsx:911-915`) broadcast by an event (`Navbar.tsx:819-820` `localStorage.setItem('jjodel.showEdgeLabels', ...); window.dispatchEvent(new CustomEvent(JjodelEvents.TOGGLE_EDGE_LABELS, ...))`). `Show singleton instances` is per model (`jjodel.showSingletons.${modelid}`, `EditorV2.tsx:926`).
- Per-tab path that follows R-MT-40: exactly the notation's. Read and write would go through `openingViewPref` / `noteTabViewPref` / `chooseViewPref` with a third `TabViewPref` (`groupPersistence.ts:68` `export type TabViewPref = 'notation' | 'colorScheme';`), a third optional field on `SavedGroupTab` (`:28`), `viewPrefFields` (`:149-154`), the validator (`:215`), `GLOBAL_VIEW_PREF_KEYS` (`:72-75`), the seeding in `DockManager.loadTab` (`DockManager.tsx:401-402`), the state and context in `EditorV2.tsx` (`:1186-1196` pattern; context `:5253`), the published `CanvasViewState`/`CanvasViewActions` (`canvasViewChoices.ts:47-65`) so the View menu (`Navbar.tsx:1650-1661`) and the chip can show it. The node reads it from the editor context exactly where it reads `notation` today (`ClassNode.tsx:442-446`, `EnumNode.tsx:148-150`).
- A stored `notation: 'compact'` would map to `uml` + attributes hidden, once, at open (the `isValid` hook of `openingViewPref` is the place).

## 8. Options

Common to all three: `NotationMode`, `ColorScheme` are exported type unions and `CustomColorScheme` an exported interface (`types.ts:2-24`). Narrowing a union is not «adding an optional property» (Rule 11): the options below keep the unions as they are and add new types beside them; retiring members of a union waits for Alfonso's yes. Deleting the `er`, `simplified`, `wireframe` code is a deletion (RC-26 / Rule 9): until a yes, the code is unreachable and marked `// TODO: cleanup`. Any stored retired id already falls back safely (§4.2).

### Option A — two root classes, ramps in tokens, styles map steps onto today's variables

- Color set = a block of ramp variables per role (e.g. `--as-<role>-<step>`, roles: primary, neutral, enum accent, ink) on `.editor-v2.colorset-<id>`; node style = a block on `.editor-v2.nodestyle-<id>` that sets today's consumer variables (`--class-header-bg`, `--class-abstract-header-bg`, `--enum-header-bg`, `--node-header-text`, `--field-type-color`, `--edge-color`, `--edge-marker-stroke`, ...) to fixed steps, plus the structural rules a style needs (accent bar as `border-top`, as `header-variant-b` does at `EditorV2.scss:4590-4609`). `EditorV2.scss` consumers stay untouched.
- Files: `types.ts` (add `NodeStyle`, `ColorSet`), a new tokens partial for ramps and styles (where: question 6), `EditorV2.scss` (one `@import`), `EditorV2.tsx` (state, root class), `groupPersistence.ts` (third/fourth pref), `DockManager.tsx`, `canvasViewChoices.ts`, `Navbar.tsx`, `ColorSchemeSelector.tsx`, `derivePalette.ts`, `useCustomPaletteStyleSheet.ts`.
- Exported interfaces: `CanvasViewState`, `CanvasViewActions` gain optional members; `SavedGroupTab`, `TabViewPrefs` gain optional fields; `TabViewPref` union widens.
- Custom palettes: same stored shape `{id, name, seed}`; the seed generates a ramp instead of 13 role variables, so no data migration.
- High Contrast and Print: Print becomes the outlined style plus a neutral set (it is already «no fills», `_color-schemes.scss:229-268`); High Contrast becomes a color set with darker steps, or the solid style plus a strong set (question 3).
- Proof: a vitest on the ramp/step mapping (pure TS, like `derivePaletteLight.test.ts`); a probe like §4.2 that renders each style × set pair, reads the three header fills and asserts a minimum lightness gap between concrete, abstract and enum (grayscale legibility), and asserts `.ir-node-content` computed fill unchanged on a viewpoint tab.

### Option B — one composite id in today's `colorScheme` slot

- Keep one stored value, `colorScheme = '<style>:<set>'`; no new pref in the record. Fewer files (`groupPersistence.ts` and `DockManager.tsx` untouched), but the axes are coupled in storage, every old id must be parsed, and «the last value chosen» cannot remember the style and the set independently across tabs. Same SCSS as A.

### Option C — retire first, restyle later, axes as a third step

- Lane 1 only removes `er`, `simplified`, `wireframe` from `NOTATION_OPTIONS` and maps them to `uml` at open; lane 2 makes Compact a toggle; lane 3 redesigns the Default scheme alone (one style, one set) with no new selector. The axes come after a visual check of the new default. Lowest risk per lane, but the selector UI is rebuilt twice.

### Proposed slicing (Option A, at most four files per lane)

1. **retire-notations**: `canvasViewChoices.ts` (`NOTATION_OPTIONS` to Structured only; the chip still shows the label), `EditorV2.tsx` (`isValid` maps `er|simplified|wireframe` to `uml`), `canvasViewChoices.test.ts`, `groupPersistence.test.ts` if it asserts the list. Dead code left with `// TODO: cleanup`.
2. **attributes-toggle**: `groupPersistence.ts` (pref `attributes`), `DockManager.tsx` (seed), `EditorV2.tsx` (state, context, `compact` mapped to attributes hidden), `ClassNode.tsx` + `EnumNode.tsx` read the context instead of `notation` (five files: split the node read into a lane 2b, or ask).
3. **attributes-toggle-ui**: `canvasViewChoices.ts`, `Navbar.tsx`, tests.
4. **ramps-and-styles**: new tokens partial, `EditorV2.scss` import line, `types.ts`, `EditorV2.tsx` root classes; probe for grayscale gap and IR isolation.
5. **style-and-set-selector**: `canvasViewChoices.ts`, `ColorSchemeSelector.tsx`, `Navbar.tsx` (View › Style, View › Colors), `groupPersistence.ts`.
6. **custom-palettes-as-ramps**: `derivePalette.ts`, `useCustomPaletteStyleSheet.ts`, `derivePaletteLight.test.ts`.
7. **retire-old-schemes** (deletion, waits for a yes): `_color-schemes.scss` blocks Sapphire to Crimson, `PALETTE_OPTIONS`, `VALID_SCHEMES`, and `_notations.scss` / `er` code from lane 1.

Recommended: Option A, sliced as above, starting with lane 1 (retire the three notations, stored ids mapped to Structured), because the fallback is already safe (§4.2), no project file carries an id (§4.3), and the axes then land on one notation.

## Dependencies and risks

- **Diamonds**: today only Structured draws composition and aggregation diamonds (`UnifiedEdge.tsx:812`). A style that wants a «wireframe look» must not reuse `notation-wireframe`, or it loses them.
- **IR bleed**: root-level redefinition of `--node-bg`, `--border-default`, `--canvas-bg`, `--node-shadow` reaches viewpoint rendering (§6). Print and High Contrast already do it for `--border-default`.
- **Edge ink coupling**: `--edge-color` is `--color-inode-name` (§2.4); a color set that recolors abstract-syntax edges must override `--edge-color` on the root, not the design-system token, or it recolors IR instance names everywhere.
- **Rule 28 vs location**: ramps are CSS variables; Rule 28 puts variables in `styles/tokens/`, while today's canvas map lives in `components/editor-v2/_themes.scss`.
- **Rule 27**: Monochrome writes `--accent` (`_color-schemes.scss:27-29`); a rewrite should not carry it over.
- **Global keys keep a retired id** until the next choice (§4.2); harmless, but a test reading the global key after lane 1 sees the old value.
- **Untested here**: only Structured and Default were rendered; the other four notations and eight schemes were read, not rendered.

## Questions for Alfonso

1. The roles of a ramp: primary (concrete classes), neutral (abstract, frames, ink), enum accent; is a fourth role needed for packages and objects, which the abstract syntax also draws?
2. Should the edge ink follow the color set, or stay the neutral slate-900 ink it is today in every scheme but High Contrast?
3. High Contrast and Print: keep both as color sets, turn Print into the outlined style plus a neutral set, or retire them?
4. The five curated palettes (Sapphire to Crimson): become color sets, or go, with users' stored ids falling back to Default?
5. Compact as a toggle: hide attributes only, or attributes and operations (today Compact hides the whole body, Simplified kept names)?
6. Where should the ramps live: `styles/tokens/` (Rule 28) or beside `_themes.scss` in `components/editor-v2/`?
7. Delete the `er`, `simplified`, `wireframe` code in the same series, or leave it unreachable with `// TODO: cleanup` until a later yes?
