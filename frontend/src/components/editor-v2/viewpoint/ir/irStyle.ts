/**
 * irStyle — per-view CSS generation and injection for IR views.
 *
 * One class `.ir-view-<viewid>` per view, injected once when the view enters
 * the active index and removed when it leaves. Dedicated <style id="ir-views-css">
 * tag; the existing injector in Dashboard.tsx (#views-css-injector-d) is not
 * touched. Conditional style parts (form, fill, border) are resolved per
 * instance and applied inline by IRNodeContent; per-view static parts would
 * live here (none emitted today).
 */

import type { NodeViewIR } from './irTypes';
import { BAR_SIZE } from './shapeRegistry';

const STYLE_TAG_ID = 'ir-views-css';

/** Base styles for the IR node content, shape-agnostic. Injected once. */
const BASE_CSS = `
/* Symbol typography and spacing, in tokens (2026-08-25). font-size sits on the node
   and every text surface inherits it: the root of the cascade is .ir-node-content,
   where IRNodeContent emits the inline style of shape.text, and the default grows
   from 11 to 13px. --ir-pad-x / --ir-pad-y feed the header, the inside label and the
   compartments with the same values, which the header did not have at all before. */
.ir-node-content { position: relative; display: flex; flex-direction: column; min-width: 0; width: 100%; height: 100%; font-size: 13px; --ir-pad-x: 8px; --ir-pad-y: 4px; }
.ir-node-content.ir-pad--small { --ir-pad-x: 4px; --ir-pad-y: 2px; }
.ir-node-content.ir-pad--large { --ir-pad-x: 16px; --ir-pad-y: 8px; }
/* max-width: sotto align-items:center (forme geometriche) il flex item prende la
   larghezza naturale del testo, quindi overflow/ellipsis non scattano MAI e il testo
   viene dipinto fuori dal contorno (misurato: oltre i 22 caratteri su un rombo 170x80,
   con overflow:visible, la label esce dai fianchi senza limite). Vincolarla al box
   restituisce l'ellissi. Il taglio resta al bordo del box, non al contorno: quello e'
   un lavoro separato. Sulle forme a stretch (rect, rounded, ellisse) e' un no-op. */
.ir-node-content .ir-label { font-size: inherit; line-height: 1.3; box-sizing: border-box; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.ir-node-content .ir-label--top { order: 0; text-align: center; font-weight: 600; padding: var(--ir-pad-y) var(--ir-pad-x); }
.ir-node-content .ir-label--center { order: 1; text-align: center; margin: auto 0; font-weight: 600; padding: 0 var(--ir-pad-x); }
.ir-node-content .ir-label--inside { order: 2; text-align: left; padding: 0 var(--ir-pad-x); }
.ir-node-content .ir-label--bottom { order: 4; text-align: center; margin-top: auto; padding: var(--ir-pad-y) var(--ir-pad-x); }
/* Marker layer (asse marker, 2026-08-15): notation symbol inside the shape.
   "meet" scales the glyph with min(w,h) and centres it, so the marker grows
   with the shape (BPMN-like). Stacking: shape paint (element background, or
   the shape SVG at z 0 painted DOM-first) < marker (z 0, DOM-later) < text
   (z 1, rule below) < badges (z 2) < collapse chip (z 3). */
.ir-node-content > .ir-marker-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; }
/* Text above the marker on every shape: without this, a positioned layer at
   z 0 paints over in-flow inline content. Same plane the diamond rule already
   assigns to its children (z 1), generalized to the CSS-painted shapes. */
.ir-node-content .ir-label, .ir-node-content .ir-compartment { position: relative; z-index: 1; }
.ir-node-content .ir-badge { position: absolute; font-size: 12px; line-height: 1; z-index: 2; }
.ir-node-content .ir-badge--tl { top: 2px; left: 4px; }
.ir-node-content .ir-badge--tr { top: 2px; right: 4px; }
.ir-node-content .ir-badge--bl { bottom: 2px; left: 4px; }
.ir-node-content .ir-badge--br { bottom: 2px; right: 4px; }
.ir-node-content .ir-compartment { order: 3; border-top: 1px solid rgba(51,65,85,0.15); padding: var(--ir-pad-y) var(--ir-pad-x); }
.ir-node-content .ir-compartment--no-separator { border-top: none; }
.ir-node-content .ir-compartment .ir-row { font-size: inherit; line-height: 1.4; display: flex; gap: 4px; min-width: 0; }
.ir-node-content .ir-compartment .ir-row > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Box painting for IR nodes lives on .ir-node-content (Fase B): authored
   border/fill are applied inline by IRNodeContent, shape radius via
   ir-shape--<form> here. The base .mm-node box is neutralized for IR nodes only
   (bridge below, scoped by :has(> .ir-node-content) — native nodes lack that
   child) so a single element paints and clips. border-color: transparent (not
   border: none) keeps the 1px geometry and avoids layout shift. The explicit
   .selected/.drop-target neutralizers outrank EditorV2.scss (0,2,0) by
   specificity. Box values replicate the .mm-node base with the same tokens. */
.mm-node:has(> .ir-node-content) { background: transparent; border-color: transparent; box-shadow: none; }
/* Il wrapper non porta nulla della selezione: anello e banda stanno sulla forma
   (.ir-node-content, sotto), che e' l'elemento col raggio giusto. Senza
   outline:none la regola condivisa disegnerebbe un secondo anello rettangolare
   attorno al primo, e senza box-shadow:none una seconda banda rettangolare.
   Niente backtick in questo blocco: BASE_CSS e' un template literal. */
.mm-node.selected:has(> .ir-node-content) { border-color: transparent; outline: none; box-shadow: none; }
.mm-node.drop-target:has(> .ir-node-content) { border-color: transparent; box-shadow: none; }
.ir-node-content { box-sizing: border-box; background: var(--node-bg); border: 1px solid var(--border-default); border-radius: 4px; box-shadow: 0 1px 3px var(--node-shadow), 0 4px 12px var(--node-shadow-deep, rgba(0, 0, 0, 0.08)); overflow: hidden; }
/* Fase 2 (2026-07-28): reconcile the visible box with the .mm-node layout box. In
   content-hug the block .mm-node floors to 140x40 (EditorV2.scss) but .ir-node-content's
   width/height:100% do not resolve against the .mm-node's auto size, so the visible box
   stays at content size (< floor) while React Flow places the edge handles on the floored
   .mm-node box → edges miss the visible border. Replicate the .mm-node floor on the visible
   box so the two coincide. Geometric shapes keep min:0 via their ir-shape--* rules (higher
   specificity), so they still free-resize. The floor is lifted under .mm-node.ir-sized
   (explicit size) so a resize can shrink below it. */
.ir-node-content { min-width: 140px; min-height: 40px; }
.ir-node-content.ir-shape--rounded { border-radius: 10px; }
/* Fase 2 (2026-07-24): geometric shape nodes (ellipse) free-resize below the
   label down to SHAPE_MIN_SIZE (the resizer floor). Neutralize every intrinsic
   min so nothing above the resizer floor blocks the shrink — both on the shape
   element and on the .mm-node/.mm-object wrapper (140/40 floor in EditorV2.scss),
   scoped to the ellipse via :has (same pattern as the wrapper neutralizers above).
   The wrapper must also fill the RF box on BOTH axes: EditorV2.scss's ghost-frame
   fix gives .mm-object only height:100% (cards content-hug horizontally), so
   without width:100% here the ellipse wrapper shrink-to-fits the nowrap label and
   width never drops below it. Before any resize, 100% resolves to auto (content-
   hug); it engages once the resizer sets an explicit size. The label already
   clips (.ir-label: overflow/ellipsis/nowrap). */
.ir-node-content.ir-shape--ellipse { border-radius: 50%; justify-content: center; min-width: 0; min-height: 0; }
.mm-node:has(> .ir-node-content.ir-shape--ellipse) { min-width: 0; min-height: 0; width: 100%; height: 100%; }
/* circle: ellipse locked to a 1:1 aspect ratio (round even before any resize;
   the resizer keepAspectRatio (ObjectNode) keeps it round on drag). */
.ir-node-content.ir-shape--circle { border-radius: 50%; justify-content: center; aspect-ratio: 1 / 1; min-width: 0; min-height: 0; }
.mm-node:has(> .ir-node-content.ir-shape--circle) { min-width: 0; min-height: 0; width: 100%; height: 100%; }
/* diamond: the rhombus is drawn by an SVG layer (IRNodeContent) that carries
   the resolved fill/border; the rectangular box of .ir-node-content is
   suppressed here so no square shows behind it (inline box also skipped for
   diamond in IRNodeContent). overflow:visible keeps the apices' stroke uncut.
   Content (label/compartments) sits above the SVG via z-index; badges (z 2) and
   the collapse-chip (z 3) stay above both. */
.ir-node-content.ir-shape--diamond { background: transparent; border-color: transparent; box-shadow: none; overflow: visible; justify-content: center; align-items: center; min-width: 0; min-height: 0; }
.ir-node-content.ir-shape--diamond > .ir-diamond-svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 0; }
/* :not(.ir-marker-svg): il layer marker resta absolute anche nel rombo — questa
   regola sta a (0,3,0) e senza l'esclusione riposizionerebbe (relative) il
   marker, battendo la sua regola base a (0,2,0). Misurato in sessione: un
   wrapper a specificita' inferiore viene ignorato in silenzio. */
.ir-node-content.ir-shape--diamond > :not(.ir-diamond-svg):not(.ir-marker-svg) { position: relative; z-index: 1; }
.mm-node:has(> .ir-node-content.ir-shape--diamond) { min-width: 0; min-height: 0; width: 100%; height: 100%; }
/* stadium: rounded col raggio portato alla pillola. Resta dipinto dalla box CSS,
   quindi tiene il pavimento content-hug come rect e rounded. */
.ir-node-content.ir-shape--stadium { border-radius: 999px; justify-content: center; }
/* hexagon, parallelogram, cylinder, cloud: dipinte da un layer SVG come il rombo,
   con le stesse quattro regole. Il selettore figlio ha bisogno della classe del
   layer, percio' i selettori sono raggruppati e non condivisi con quelli del rombo. */
.ir-node-content.ir-shape--hexagon,
.ir-node-content.ir-shape--parallelogram,
.ir-node-content.ir-shape--cloud,
.ir-node-content.ir-shape--cylinder { background: transparent; border-color: transparent; box-shadow: none; overflow: visible; justify-content: center; align-items: center; min-width: 0; min-height: 0; }
.ir-node-content.ir-shape--hexagon > .ir-hexagon-svg,
.ir-node-content.ir-shape--parallelogram > .ir-parallelogram-svg,
.ir-node-content.ir-shape--cloud > .ir-cloud-svg,
.ir-node-content.ir-shape--cylinder > .ir-cylinder-svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 0; }
.ir-node-content.ir-shape--hexagon > :not(.ir-hexagon-svg):not(.ir-marker-svg),
.ir-node-content.ir-shape--parallelogram > :not(.ir-parallelogram-svg):not(.ir-marker-svg),
.ir-node-content.ir-shape--cloud > :not(.ir-cloud-svg):not(.ir-marker-svg),
.ir-node-content.ir-shape--cylinder > :not(.ir-cylinder-svg):not(.ir-marker-svg) { position: relative; z-index: 1; }
.mm-node:has(> .ir-node-content.ir-shape--hexagon),
.mm-node:has(> .ir-node-content.ir-shape--parallelogram),
.mm-node:has(> .ir-node-content.ir-shape--cloud),
.mm-node:has(> .ir-node-content.ir-shape--cylinder) { min-width: 0; min-height: 0; width: 100%; height: 100%; }
/* Fase 2 (2026-07-28): gate the fill-neutralizer on an EXPLICIT size, not merely on the
   resizable flag. ObjectNode emits the ir-sized class on the .mm-node when the node carries
   a top-level width/height (set by NodeResizer / size propagation), so enabling Resizable
   alone keeps content-hug + floor (no collapse); the first resize makes the box fill the
   RF box and shrink to the resizer floor. Neutralizes the .mm-node/.mm-object 140/40 floor
   (EditorV2.scss) AND the Commit-1 floor replicated on .ir-node-content, filling both axes.
   Scoped to the marker (specificity beats the base 0,1,0). ObjectNode still emits the
   ir-resizable class (now inert) - left in place, separate cleanup. */
.mm-node.ir-sized { min-width: 0; min-height: 0; width: 100%; height: 100%; }
.mm-node.ir-sized .ir-node-content { min-width: 0; min-height: 0; }
/* Banda e anello sulla forma. Le ombre di riposo vanno ripetute qui: box-shadow
   e' una proprieta' sola, e dichiarare la banda da sola le cancellerebbe. */
.mm-node.selected > .ir-node-content { outline: 2px solid var(--node-selection-stroke); outline-offset: 3px; box-shadow: 0 0 0 3px var(--node-selection-halo), 0 1px 3px var(--node-shadow), 0 4px 12px var(--node-shadow-deep, rgba(0, 0, 0, 0.08)); }
/* Forme dipinte in SVG: la coppia CSS qui sopra tornerebbe il rettangolo del
   bounding box, perche' su queste .ir-node-content non ha raggio da seguire (la
   sagoma sta nel layer SVG). Si spegne, e al suo posto valgono le due copie del
   contorno che IRNodeContent disegna sotto la sagoma piena: incolori di loro,
   prendono il colore solo qui, a nodo selezionato. Le larghezze (10 e 6, in px
   di schermo grazie a non-scaling-stroke) mettono meta' tratto fuori dal
   contorno: 5px e 3px, gli stessi rientri della coppia CSS. */
.mm-node.selected > .ir-node-content.ir-shape--diamond,
.mm-node.selected > .ir-node-content.ir-shape--hexagon,
.mm-node.selected > .ir-node-content.ir-shape--parallelogram,
.mm-node.selected > .ir-node-content.ir-shape--cloud,
.mm-node.selected > .ir-node-content.ir-shape--cylinder { outline: none; box-shadow: none; }
.ir-sel-ring, .ir-sel-band { stroke: none; }
.mm-node.selected > .ir-node-content .ir-sel-ring { stroke: var(--node-selection-stroke); }
.mm-node.selected > .ir-node-content .ir-sel-band { stroke: var(--node-selection-halo); }
.mm-node.drop-target > .ir-node-content { outline: 2px solid var(--color-accent); }
.ir-hull { border: 1.5px dashed rgba(51,65,85,0.45); border-radius: 12px; background: rgba(51,65,85,0.03); }
.ir-hull__header { display: flex; align-items: center; justify-content: space-between; padding: 0 8px; font-size: 11px; font-weight: 600; color: #334155; }
.ir-hull__toggle { border: none; background: transparent; cursor: pointer; font-size: 11px; color: #334155; padding: 2px 4px; line-height: 1; }
.ir-hull__toggle:hover { color: #0ea5e9; }
.ir-collapse-chip { display: inline-flex; align-items: center; gap: 4px; border: none; background: rgba(51,65,85,0.08); border-radius: 8px; cursor: pointer; font-size: 10px; color: #334155; padding: 2px 6px; margin-left: 6px; line-height: 1.4; }
.ir-collapse-chip:hover { background: rgba(14,165,233,0.12); }
/* Shared chrome of the two inline editors; only the padding differs, below. */
.ir-node-content .ir-label__input, .ir-node-content .ir-row__input { font-size: inherit; border: 1px solid #334155; border-radius: 3px; min-width: 40px; width: 90%; outline: none; }
/* The label editor keeps the box of the text it replaces: the same padding tokens
   as the label, minus the 1px the input's own border adds on each side. */
.ir-node-content .ir-label__input { padding: calc(var(--ir-pad-y) - 1px) calc(var(--ir-pad-x) - 1px); }
/* The compartment row is a flex line at line-height 1.4, and a padded editor would
   become its tallest item: this one stays flat so the row does not grow on edit. */
.ir-node-content .ir-row__input { padding: 0 4px; }
/* min-width is the hit area: an unassigned value renders no text, the span collapses to
   width 0, and the double click has nothing to land on — which is exactly the FIRST
   assignment, the common case. Measured 2026-08-26: w=0 h=18 on five empty rows. */
.ir-node-content .ir-row__value--editable { cursor: text; display: inline-block; min-width: 1.5em; }
.ir-node-content .ir-row__value--editable:hover { background: rgba(14,165,233,0.08); border-radius: 3px; }
/* A reference row that opens a select carries --editable too, for the hover, but its cursor
   must not promise a caret: the double click opens a list, it does not start typing. */
.ir-node-content .ir-row__value--select { cursor: pointer; }
/* Placeholder for an unassigned select: says "assignable" without inventing a value. Only
   on the select — an empty attribute keeps its blank. --text-dim is the muted token of the
   editor surface and follows the theme; the hex is its light value, kept as the fallback the
   rest of EditorV2.scss uses. */
.ir-node-content .ir-row__value--select:empty::after { content: '…'; color: var(--text-dim, #94a3b8); }
/* Renderer ladder affordance (R-STR-7). Hover-reveal, the action-icon idiom of the cards:
   an IR node is authored to a size, so a glyph permanently parked on every row would spend
   that width on chrome. margin-left:auto and not absolute positioning - the row is a
   flex line, so this pushes the icon to the right edge without taking it out of flow and
   without needing reserved padding the authored box does not have. flex-shrink: 0 keeps it
   from being squeezed away by a long value. */
.ir-node-content .ir-row__inspect { margin-left: auto; flex-shrink: 0; display: inline-flex; align-items: center; border: none; background: none; padding: 0 0 0 4px; font-size: inherit; line-height: 1; color: var(--text-dim, #94a3b8); cursor: pointer; opacity: 0; transition: opacity var(--duration-fast, 150ms) var(--ease-out, ease-out); }
.ir-node-content .ir-row:hover .ir-row__inspect { opacity: 1; }
.ir-node-content .ir-row__inspect:hover { color: #0ea5e9; }
/* Keyboard reachability is not a hover state: an icon focused by Tab has to be visible,
   or the affordance exists only for a pointer. Same rule as the native branch. */
.ir-node-content .ir-row__inspect:focus-visible { opacity: 1; outline: 1px solid #0ea5e9; outline-offset: 1px; }
/* bar (R-VP-16, the Petri transition): a thin solid box at a fixed size (BAR_SIZE,
   shapeRegistry.ts), not after its content. The floors are lifted on the box and on the
   wrapper (instanceNode.scss: min-width 200px, overflow hidden), and nothing clips: the
   label is centred on the bar and, when the bar is too small to hold it, drawn over it
   and past its ends, with a halo in the surface colour so it reads on the bar and off
   it. An explicit size (ir-sized, a manual resize) fills the box as on every form.
   Appended after every other rule, so the rules above stay byte-identical. */
.ir-node-content.ir-shape--bar { width: ${BAR_SIZE.w}px; height: ${BAR_SIZE.h}px; min-width: 0; min-height: 0; border-radius: 0; overflow: visible; }
.mm-node.ir-sized > .ir-node-content.ir-shape--bar { width: 100%; height: 100%; }
.mm-node:has(> .ir-node-content.ir-shape--bar) { min-width: 0; min-height: 0; overflow: visible; }
.ir-node-content.ir-shape--bar > .ir-label { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); max-width: none; overflow: visible; margin: 0; padding: 0; text-shadow: 0 0 2px var(--color-inode-surface), 0 0 2px var(--color-inode-surface), 0 0 3px var(--color-inode-surface); }
/* Outside label (R-VP-15 (1), P-2026-09-29-1245): position 'outside' draws the label past the
   box, on the side its anchor names (n above, s below, w left, e right; IRNodeContent emits
   ir-label--anchor-*), 8px from the edge and centred on it. Absolute, so it enters neither the
   content-hug box nor the max-content measure of useContentSize: the symbol keeps its size and
   edges, handles and selection keep the box. It stays a child of the shape, so it dims, hides
   and moves with it. The two clips it would meet, the shape's own and the wrapper's
   (instanceNode.scss: .mm-node.mm-object overflow hidden), are lifted only on a node that
   carries one; every other node keeps both. The label rules sit at (0,4,0) and come last: they
   must beat the in-flow rule of the SVG-painted forms (0,4,0, by order) and the bar's centred
   label (0,3,0), so each sets all four offsets. The halo is the bar's, in the colour of the
   canvas the label now sits on. The inline editor takes its own width, not 90% of the box.
   Appended after every other rule, so the rules above stay byte-identical. */
.ir-node-content:has(> .ir-label--outside) { overflow: visible; }
.mm-node:has(> .ir-node-content > .ir-label--outside) { overflow: visible; }
.ir-node-content > .ir-label.ir-label--outside.ir-label--anchor-n,
.ir-node-content > .ir-label.ir-label--outside.ir-label--anchor-s,
.ir-node-content > .ir-label.ir-label--outside.ir-label--anchor-w,
.ir-node-content > .ir-label.ir-label--outside.ir-label--anchor-e { position: absolute; z-index: 1; margin: 0; padding: 0; max-width: none; overflow: visible; text-shadow: 0 0 2px var(--canvas-bg), 0 0 2px var(--canvas-bg), 0 0 3px var(--canvas-bg); }
.ir-node-content > .ir-label.ir-label--outside.ir-label--anchor-n { top: auto; bottom: calc(100% + 8px); left: 50%; right: auto; transform: translateX(-50%); text-align: center; }
.ir-node-content > .ir-label.ir-label--outside.ir-label--anchor-s { top: calc(100% + 8px); bottom: auto; left: 50%; right: auto; transform: translateX(-50%); text-align: center; }
.ir-node-content > .ir-label.ir-label--outside.ir-label--anchor-w { top: 50%; bottom: auto; left: auto; right: calc(100% + 8px); transform: translateY(-50%); text-align: right; }
.ir-node-content > .ir-label.ir-label--outside.ir-label--anchor-e { top: 50%; bottom: auto; left: calc(100% + 8px); right: auto; transform: translateY(-50%); text-align: left; }
.ir-node-content > .ir-label__input.ir-label--outside { width: auto; min-width: 80px; }
/* Entry mark (R-VP-22): drawn past the box on its left (IRNodeContent places it inline). The two
   clips it would meet, the shape's and the wrapper's, are lifted only on a node that carries one,
   as for the outside label. Appended after every other rule, so the rules above stay byte-identical. */
.ir-node-content:has(> .ir-entry-svg) { overflow: visible; }
.mm-node:has(> .ir-node-content > .ir-entry-svg) { overflow: visible; }
/* Q3 (P-2026-10-03-1304): a bar that declares a thickness paints its ink turned inside a square box
   (IRNodeContent, inline). The box takes no pointer, the ink does, and the handles keep their own rules:
   the hit area, the hover and the drag start are the ink's. !important because React Flow writes
   pointer-events inline on its node. Appended after every other rule, so the rules above stay byte-identical. */
.react-flow__node:has(.ir-node-content.ir-bar-ink) { pointer-events: none !important; }
.ir-node-content.ir-bar-ink { pointer-events: auto; }
/* Header band (R-GV-5, spec addendum 2026-10-10 §2.3): a graphVertex's band on its declared side, out of the flow,
   its labels centred in it; a vertical label reads bottom to top. The rule line takes the border colour (inline when
   authored). A container that declares a layout is a frame under the edges and drops the card shadow. A partition
   after the first drops its leading border (irContainment PARTITION_NEXT_CLASS), so two lanes share one line; the
   inline authored border would win without !important. Appended after every other rule, so the rules above stay
   byte-identical. */
.ir-node-content .ir-header-band { position: absolute; top: 0; left: 0; z-index: 1; box-sizing: border-box; display: flex; align-items: center; justify-content: center; overflow: hidden; border: 0 solid var(--border-default); pointer-events: none; }
.ir-node-content .ir-header-band--w { bottom: 0; border-right-width: 1px; }
.ir-node-content .ir-header-band--n { right: 0; border-bottom-width: 1px; }
.ir-node-content .ir-header-band .ir-label--header { font-weight: 600; padding: var(--ir-pad-y); max-width: 100%; max-height: 100%; }
.ir-node-content .ir-header-band .ir-label--vertical { writing-mode: vertical-rl; transform: rotate(180deg); }
.ir-node-content.ir-layout { box-shadow: none; }
.react-flow__node.ir-partition-next-v .ir-node-content { border-top-color: transparent !important; }
.react-flow__node.ir-partition-next-h .ir-node-content { border-left-color: transparent !important; }
/* Partition separator (S2b, spec addendum 2026-10-10 §11): with \`separator: 'dashed'\` every partition before the
   last draws its trailing border, the line it shares with the next, dashed and 1px whatever the view's own border
   (irContainment PARTITION_DASHED_CLASS): UML orthogonal regions. Appended after every other rule, so the rules
   above stay byte-identical. */
.react-flow__node.ir-partition-sep-dashed-v .ir-node-content { border-bottom: 1px dashed var(--border-default) !important; }
.react-flow__node.ir-partition-sep-dashed-h .ir-node-content { border-right: 1px dashed var(--border-default) !important; }
`;

/** S3b (P-2026-10-21-1955): the ghost and orphan rows. A text node of its own after BASE_CSS, in the same tag:
 *  it appends, and BASE_CSS stays byte-identical (shapeRegistry.test.ts pins its sections). */
const BINDING_ROWS_CSS = `
/* S3b ghost row (R-OI-3): a feature of the closure with no slot, drawn by name; muted and
   italic, its value cell empty with the --editable hover. --materializing: the text typed
   into it while its slot and value are written; no gesture is offered then. */
.ir-node-content .ir-compartment .ir-row--ghost { color: var(--color-node-text-muted); font-style: italic; }
.ir-node-content .ir-compartment .ir-row--materializing { cursor: progress; }
/* S3b orphan row: a slot whose feature is gone or out of the closure, an error in S3a.
   The marker carries the colour on its own: a row view's inline text style wins on the row. */
.ir-node-content .ir-compartment .ir-row--orphan { color: var(--color-error); }
.ir-node-content .ir-row__orphan-marker { color: var(--color-error); font-weight: 700; flex-shrink: 0; }
`;

/** Expression catalog S1b (P-2026-11-09-0035): the label that prints an expression. A text node of its own, after
 *  the two above: it appends, and BASE_CSS stays byte-identical (shapeRegistry.test.ts pins its sections). */
const EXPRESSION_LABEL_CSS = `
.ir-node-content .ir-label.ir-label--expr { white-space: normal; overflow: visible; font-weight: 400; text-align: left; padding-top: 2px; padding-bottom: 2px; }
.ir-node-content .ir-label__expr-caption { display: block; font-size: 0.85em; opacity: 0.7; }
.ir-node-content .ir-label__expr-text { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 8; overflow: hidden; white-space: pre-wrap; overflow-wrap: anywhere; font-family: var(--font-mono); }
.ir-node-content .ir-label__expr-text--all { display: block; -webkit-line-clamp: none; overflow: visible; }
.ir-node-content .ir-label__expr-more { display: block; padding: 0; border: 0; background: none; color: inherit; font-size: 0.85em; opacity: 0.7; text-decoration: underline; cursor: pointer; }
/* Wide enough for a formula to wrap at its operators rather than at every token. In CSS, not in the view's defaultSize:
   a defaultSize keeps every node of the view mounted (viewNeedsMount). */
.ir-node-content .ir-label.ir-label--expr { max-width: 460px; }
`;

/** R-GV-20 (P-2026-11-28-0105): rows that wrap. A text node of its own after the three above, for the same reason:
 *  it appends, BASE_CSS stays byte-identical, and the equal-specificity span rule below wins by order. */
const ROW_WRAP_CSS = `
/* A row whose style declares wrap carries its max-width inline. It is
   drawn in inline flow, not flex: in a flex row a short literal shrinks with a long value and breaks
   itself. The spans break between words, and inside a token longer than the width, and show the text
   in full; the 4px left margin keeps the gap of the flex row. The cap is on the row, so the max-content
   measures (useContentSize, irContainerContent) read the capped width and the wrapped height.
   Every span, not only the row's own: the R-STR-6 ladder paints a value inside the cell
   (.mm-object__scalar, nowrap and clipped in instanceNode.scss). The editable cell is inline-block,
   which would drop a long value to a line of its own: inline unless empty, where its min-width is
   the double-click target. Measured on the DCN class viewpoint, P-2026-11-28-0105. */
.ir-node-content .ir-compartment .ir-row--wrap { display: block; }
.ir-node-content .ir-compartment .ir-row--wrap > span:not(:empty) { display: inline; }
.ir-node-content .ir-compartment .ir-row--wrap span { overflow: visible; text-overflow: clip; white-space: normal; overflow-wrap: anywhere; }
.ir-node-content .ir-compartment .ir-row--wrap > span + span { margin-left: 4px; }
`;

/** R-GV-23 (P-2026-11-28-1250): rows with a gap between their segments. A text node of its own after the four above,
 *  as ROW_WRAP_CSS is: it appends, BASE_CSS stays byte-identical. */
const ROW_GAP_CSS = `
/* A row whose view declares a gap carries it inline (gap: <n>px over the 4px of .ir-row). Its spans keep
   their own spaces: each span is a flex item, and nowrap drops the spaces at the start and the end of its
   line, so a literal ' : ' would paint ':' with the gap standing in for the spaces. pre keeps the single
   line of nowrap. Not on a wrap row, which keeps its white-space: normal and its 4px margin (R-GV-20).
   Measured on the DCN class viewpoint, P-2026-11-28-1250. */
.ir-node-content .ir-compartment .ir-row--gap:not(.ir-row--wrap) > span { white-space: pre; }
`;

function ensureStyleTag(): HTMLStyleElement | null {
    if (typeof document === 'undefined') return null;
    let tag = document.getElementById(STYLE_TAG_ID) as HTMLStyleElement | null;
    if (!tag) {
        tag = document.createElement('style');
        tag.id = STYLE_TAG_ID;
        tag.appendChild(document.createTextNode(BASE_CSS));
        tag.appendChild(document.createTextNode(BINDING_ROWS_CSS));
        tag.appendChild(document.createTextNode(EXPRESSION_LABEL_CSS));
        tag.appendChild(document.createTextNode(ROW_WRAP_CSS));
        tag.appendChild(document.createTextNode(ROW_GAP_CSS));
        document.head.appendChild(tag);
    }
    return tag;
}

/** view id → its <style> text node, for targeted removal */
const viewCssNodes = new Map<string, Text>();

/** Static (non-conditional) CSS derived from the view's shape spec.
 *  Fase B: border and fill are painted inline on .ir-node-content by
 *  IRNodeContent, so no static parts are emitted today. Kept (with
 *  ensureViewCss / viewCssNodes) as the hook for future per-view static parts. */
function staticCssFor(viewId: string, ir: NodeViewIR): string {
    const rules: string[] = [];
    // No static parts today: authored border/fill are applied inline (see IRNodeContent).
    if (rules.length === 0) return '';
    return `\n.ir-view-${cssEscape(viewId)} { ${rules.join(' ')} }`;
}

/** Minimal escape for view ids used inside class selectors. */
function cssEscape(id: string): string {
    return id.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

export function ensureViewCss(viewId: string, ir: NodeViewIR): void {
    const tag = ensureStyleTag();
    if (!tag || viewCssNodes.has(viewId)) return;
    const css = staticCssFor(viewId, ir);
    const node = document.createTextNode(css);
    tag.appendChild(node);
    viewCssNodes.set(viewId, node);
}

export function removeViewCss(viewId: string): void {
    const node = viewCssNodes.get(viewId);
    if (node) {
        node.remove();
        viewCssNodes.delete(viewId);
    }
}
