/**
 * ViewpointIR — TypeScript types for the v1 subset interpreted by EditorV2.
 *
 * Source of truth: spec_2026-06-08_ir_schema_v1_1.md (project KB) restricted to
 * the vertex subset defined in the Fase 1 spike prompt (2026-07-17).
 *
 * The interpreter compiles these declarative structures once per view
 * (see irCompile.ts); nothing here is evaluated at render time directly.
 */

/**
 * Path expression over model element features.
 * Examples: "$name.value", "$tags.values[0]".
 * Forbidden constructs (rejected by the validator in irCompile):
 * optional chaining (?.), nullish coalescing (??), ternaries, function calls.
 */
export type PathExpr = string;

export type Literal =
    | { kind: 'string'; value: string }
    | { kind: 'number'; value: number }
    | { kind: 'boolean'; value: boolean };

export type Predicate =
    | { op: 'and' | 'or'; args: Predicate[] }
    | { op: 'not'; arg: Predicate }
    | { op: 'eq' | 'neq' | 'lt' | 'lte' | 'gt' | 'gte'; left: PathExpr | Literal; right: PathExpr | Literal }
    | { op: 'exists'; path: PathExpr }
    | { op: 'empty'; path: PathExpr }
    | { op: 'isKind'; class: string; path?: PathExpr }
    /**
     * Marking predicate (R-MK-1): true when the element carries the ephemeral
     * marking of the session — today the simulation run-state singleton, read
     * through ReadCtx.isMarked. Not a value: a marking is boolean by
     * construction, so it composes with and/or/not and slots into every
     * Conditional<T> of the schema, but never interpolates into a label.
     *
     * `path` (optional, R-MK-10) asks the marking of ANOTHER element: a single
     * reference hop from self, resolved with ReadCtx.getRef (draw semantics on
     * both backends). Multi-hop is rejected at compile in v1. A path that
     * dead-ends yields false, never a throw (R-MK-7).
     *
     * Reserved, NOT implemented (R-MK-3): a future `mark?: string` for named
     * markings, defaulting to today's single one. Declared so the shape can grow
     * without a break; saved IR has no VersionFixer (R-B9).
     */
    | { op: 'marked'; path?: PathExpr }
    /**
     * Run predicate (P-2026-10-19-0930): true while a simulation run is active on
     * the model the element belongs to, from its Reset until its Stop, whatever
     * step it shows; false on every element when no run exists. Read through
     * ReadCtx.isRunActive, on the `'mark'` channel of `marked`. A view uses it to
     * step aside for what the run draws itself (the Petri place's initial tokens
     * beside the run's count). No `path` in v1.
     */
    | { op: 'simActive' }
    | { op: 'literal'; value: boolean };

export type Conditional<T> =
    | T
    | { when: Predicate; then: T; else?: T }
    | { rules: { when: Predicate; then: T }[]; default?: T };

/** `bar` (R-VP-16): a thin solid box at a fixed size, the Petri transition. Persisted, never renamed (R-B9). */
export type ShapeForm = 'rect' | 'rounded' | 'ellipse' | 'circle' | 'diamond'
    | 'stadium' | 'hexagon' | 'parallelogram' | 'cylinder' | 'cloud' | 'bar';
/** `outside` (R-VP-15 (1), P-2026-09-29-1245): the label is drawn outside the box, on the
 *  side its `anchor` names, and does not enter the box size. Persisted, never renamed (R-B9).
 *  `header` (R-GV-5): inside the header band of a graphVertex `containment.layout.header`; legal
 *  only there (irValidate), drawn as `top` where no band is declared. Additive widening. */
export type LabelPosition = 'top' | 'center' | 'inside' | 'bottom' | 'outside' | 'header';
/** Text direction of a `header` label (R-GV-5): `vertical` reads bottom to top. Absent = 'horizontal'. */
export type LabelOrientation = 'horizontal' | 'vertical';
/** Side of the box an `outside` label sits on, as a compass point: n above, s below, w left,
 *  e right. Absent = 's'. Persisted, never renamed (R-B9); diagonals would be an additive widening. */
export type LabelAnchor = 'n' | 'e' | 's' | 'w';
export type BadgePosition = 'tl' | 'tr' | 'bl' | 'br';

/** Spacing preset of the symbol (header, compartments, inside label). Absent = 'normal'. */
export type PaddingToken = 'small' | 'normal' | 'large';

/** Entry mark of a shape (R-VP-22): see `ShapeSpec.entry`. Persisted, never renamed (R-B9). */
export type EntryMark = 'dot' | 'arrow';

/** Curve of an edge (R-VP-22): see `EdgeViewIR.edge.curve`. Persisted, never renamed (R-B9). */
export type EdgeCurve = 'arc';

/**
 * Text source of a label. 'intrinsic' reads element-level properties that are
 * not feature slots (spec v1.2: needed by default views — DObject.name is the
 * identity, not necessarily a $name feature):
 *   name          → element display name
 *   metaclassName → name of the instantiated metaclass
 *   qualifiedName → "name : MetaclassName" (UML instance notation)
 */
export type TextSource =
    | { from: 'path'; expr: PathExpr }
    | { from: 'literal'; text: string }
    | { from: 'intrinsic'; prop: 'name' | 'metaclassName' | 'qualifiedName' }
    /** The text the metamodel's expression binding prints for the slot named `slot` of the object (R-EXP-2);
     *  `caption` is the small heading of a vertex label, ignored on an edge. Empty with no valid binding. */
    | { from: 'expression'; slot: string; caption?: string };

/** Font family tokens mapped to design-system CSS vars at render:
 *  'sans' -> var(--font-sans), 'mono' -> var(--font-mono). */
export type FontFamilyToken = 'sans' | 'mono';

/** Named weights mapped to numeric CSS weights at render:
 *  normal 400, medium 500, semibold 600, bold 700. */
export type FontWeightToken = 'normal' | 'medium' | 'semibold' | 'bold';

/** Case transform of a text surface (R-VP-20, P-2026-09-30-0150): the rendered text only, the source
 *  string is left as written. Persisted, never renamed (R-B9). */
export type TextTransformToken = 'uppercase' | 'lowercase' | 'none';

/**
 * Typographic style for a text surface (spec ir-1.3 addendum sez. 2). Every axis
 * is optional and Conditional; an absent axis inherits the surface's CSS default
 * (no override emitted). TS1 wires it on LabelSpec (vertex label) only.
 */
export interface TextStyle {
    fontFamily?: Conditional<FontFamilyToken>;
    fontSize?: Conditional<number>;              // px
    fontWeight?: Conditional<FontWeightToken>;
    fontStyle?: Conditional<'normal' | 'italic'>;
    color?: Conditional<string>;                 // same shape as ShapeSpec.fill
    underline?: Conditional<boolean>;            // ir-1.3 addendum sez. 7 — additive, no migration
    /** Letter spacing in em (R-VP-20). A plain number, not Conditional: widening it to
     *  Conditional<number> later stays additive, a number being a Conditional. Absent = the surface's CSS. */
    letterSpacing?: number;
    /** Case transform (R-VP-20), scalar like `letterSpacing`. Absent = the surface's CSS. */
    textTransform?: TextTransformToken;
    /** Wrap at a maximum width in px (R-GV-20, P-2026-11-28-0105): the row breaks between words, and
     *  inside a token longer than the width, and grows in height instead. Honoured on a row surface only
     *  (`rowFormat.style`, a row view's `style`); `validateIR` refuses it elsewhere. Absent = no wrap. */
    wrap?: { maxWidth: number };
}

export interface LabelSpec {
    position: LabelPosition;
    source: TextSource;
    visible?: Conditional<boolean>;
    /** spec v1.2 sez. 5 — absent = default: intrinsic name labels are editable. */
    editable?: boolean | { widget: 'text' | 'textarea' | 'select' | 'checkbox' | 'color' };
    /** spec ir-1.3 addendum sez. 3.1 — typographic style (TS1). Absent = CSS default. */
    style?: TextStyle;
    /** Side of an `outside` label (R-VP-15 (1)). Absent = 's'; ignored on the inside positions,
     *  and never written for them (the label editor drops it). */
    anchor?: LabelAnchor;
    /** Text direction of a `header` label (R-GV-5); legal with `position: 'header'` only. Absent = 'horizontal'.
     *  Additive optional field: no irVersion bump, no migration. */
    orientation?: LabelOrientation;
}

export interface BadgeSpec {
    icon: Conditional<string>;
    position: BadgePosition;
    visible: Conditional<boolean>;
    tooltip?: string;
}

export type FieldSegment =
    | { kind: 'name' }
    | { kind: 'type' }
    /** `omitSelf` (P-2026-11-29-0850): paint the slot text with every `self.` prefix removed outside string
     *  literals (omitSelf.ts); the stored value keeps it. The inline edit opens on the painted text when that keeps
     *  the meaning, on the stored text otherwise (P-2026-11-30-1350). Absent = the stored text. Additive, no
     *  migration. */
    | { kind: 'value'; editable?: boolean | { widget: 'text' | 'textarea' | 'select' | 'checkbox' | 'color' }; omitSelf?: boolean }
    /** `style` (R-VP-20): the literal's own typographic style, inline on its span, over the row's (a
     *  grey `attr` prefix). Absent = the row's style. Additive, no migration. */
    | { kind: 'literal'; text: string; style?: TextStyle };

export interface FieldCompartmentSpec {
    id: string;
    /**
     * `attributes`/`references` = self's own slots (slot-mode rows).
     * `children` (Fase R2) = containment children of the self, each rendered by the
     * row view resolved for its concrete metaclass (dispatch-mode); `filter` is an
     * optional predicate over the child (absent = all containment children). For a
     * `children` source `rowFormat` is ignored (the row format comes from the child's
     * row view) but stays required by the contract.
     *
     * `exclude` (R-VP-20, the `attributes` source only): feature names whose slot draws no
     * row, the identity slot the name label already shows. The symbol only: a form lists
     * every feature (R-FRM-1). Absent = every slot. Additive, no migration.
     */
    source: { from: 'attributes'; exclude?: string[] } | { from: 'references' } | { from: 'children'; filter?: Predicate };
    /**
     * `style` (ir-1.3 TS2): typographic style of the compartment rows. Rendered
     * inline on the compartment and inherited by its rows, so it wins over
     * `ShapeSpec.text` and loses to a dispatched row view's own `style`. Absent =
     * the node style, or the CSS default. Unlike `segments` it is NOT ignored for a
     * `children` source: there it is the compartment's level of the cascade, which
     * the child's row view can still override. Additive optional field: no
     * irVersion bump, no migration.
     *
     * `gap` (R-GV-23, P-2026-11-28-1250): the space between the segments of each row, in px,
     * a finite number >= 0; the row's spans then keep their own spaces, so a literal writes
     * the spacing. Like `style` it reaches the dispatched rows of a `children` source, whose
     * row view's own `gap` wins. Absent = the 4 px of the row CSS. Additive, no migration.
     */
    rowFormat: { segments: FieldSegment[]; style?: TextStyle; gap?: number };
    /**
     * Section heading when this compartment is rendered as a form group (2026-08-26).
     * Absent = the `id` with its first letter capitalized. Ignored by the symbol
     * renderer, which draws no compartment heading. Additive optional field: no
     * irVersion bump, no migration.
     */
    title?: string;
    visible?: Conditional<boolean>;
    separator?: boolean;
}

export interface ShapeSpec {
    form: Conditional<ShapeForm>;
    fill?: Conditional<string>;
    /**
     * Border, conditional PER AXIS (D1, slice 2 2026-09-16): each of the three axes
     * carries its own `Conditional`, the same shape as `EdgeViewIR.line` below plus
     * `'double'`. A scalar `{color, width, style}` therefore stays a valid value and
     * reads back identical — additive, no `irVersion` bump and no VersionFixer.
     *
     * Per axis and NOT `Conditional<BorderSpec>`: a single conditional on the whole
     * border would force an author who varies the width to restate colour and style in
     * every branch. An absent axis falls back to the CSS box, as an absent `border`
     * always has.
     *
     * `double` (asse bordo, 2026-08-15): CSS-native sulle forme CSS (due linee da
     * width >= 3), overdraw a due polygon sulle forme SVG (IRNodeContent).
     */
    border?: {
        color?: Conditional<string>;
        width?: Conditional<number>;
        style?: Conditional<'solid' | 'dashed' | 'dotted' | 'double'>;
    };
    /**
     * Corner radius in px, applied to every vertex of the shape (ir-1.3 addendum, asse
     * raggio; slice 3 of Symbol Editor 1b, decision D5; Conditional by R-IRN-35).
     * Sibling of `border`, not a field on it: the radius belongs to the box, not the
     * stroke, and would be unreachable with no border declared if it lived inside
     * `border`. Conditional like every border axis, so a rule can vary it per instance.
     *
     * ABSENT IS NOT ZERO. Absent keeps the form's base radius, which is what every
     * saved view renders today: 4px on `rect` (irStyle.ts, `.ir-node-content`), 10px on
     * `rounded` (`.ir-shape--rounded`), sharp on the polygons. A written value, 0
     * included, replaces that base and is persisted as typed. The same holds after
     * compile: a conditional with no matching branch resolves to `undefined`, never 0.
     *
     * Honored by `rect`, `rounded` (inline `border-radius`) and by `diamond`, `hexagon`,
     * `parallelogram` (a rounded path, `roundedPolygonPath` in shapeRegistry.ts).
     * Ignored by `ellipse`, `circle` and `stadium`, whose `border-radius` (50%, 50%,
     * 999px) is what constitutes the shape rather than a decoration of it, and by
     * `cylinder` and `cloud`, which are paths with arcs of their own.
     *
     * Clamped to `min(w, h) / 4` at render only. Not a recognition axis: a preset stays
     * recognized whatever the radius. Additive optional field: no irVersion bump, no
     * migration.
     */
    cornerRadius?: Conditional<number>;
    /**
     * Notation marker drawn inside the shape (asse marker, 2026-08-15): id from
     * markerRegistry.ts (gateway x/plus, timer clock, history H, ...). Open
     * vocabulary like BadgeSpec.icon — an id outside the registry renders
     * nothing. Conditional so the same view can switch marker per instance
     * (e.g. gateway kind by attribute). Absent = no marker. Additive optional
     * field: no irVersion bump, no VersionFixer migration (same precedent as
     * authoringMetaclassPins).
     */
    marker?: Conditional<string>;
    /**
     * Spacing preset applied to every padded surface of the symbol (top/bottom
     * label, inside label, compartments). Scalar like `border`, never Conditional.
     * Absent = 'normal'. Additive optional field: no irVersion bump, no migration
     * (same precedent as `marker`).
     */
    padding?: PaddingToken;
    /**
     * Entry mark (R-VP-22, P-2026-09-30-0355): a mark drawn OUTSIDE the box, on its left, whose
     * arrow ends on the box's border. `dot` is the UML initial pseudostate, a small filled dot
     * with a short arrow into the state (Statechart (UML)); `arrow` is the arrow alone, the start
     * arrow of an automaton. Drawn in the border colour, as the marker is; it enters neither the
     * box size nor the handles (irStyle.ts places it, IRNodeContent draws it). Scalar like
     * `padding`, never Conditional. Absent = no mark. Persisted, never renamed (R-B9); additive
     * optional field: no irVersion bump, no migration.
     */
    entry?: EntryMark;
    /**
     * Drawn thickness of a `bar` (Q3, P-2026-10-03-1304, docs/lir/lir_2026-10-03_bar_orientation.md):
     * a bar that declares it keeps a square box and paints its ink this many px across, upright or
     * lying inside the box, turned automatically so its long sides face its connected neighbours
     * (barOrientation.ts; recomputed on open, after Auto layout and at drag release, never persisted).
     * Absent = the bar of before, drawn as its box, never turned (every view saved before Q3).
     * Ignored by every other form. Scalar, never Conditional. Persisted, never renamed (R-B9);
     * additive optional field: no irVersion bump, no migration.
     */
    barThickness?: number;
    /**
     * Typographic style of the whole symbol (ir-1.3, node-level cascade root).
     * Applied inline on `.ir-node-content` and inherited by every text surface
     * (labels, compartment rows, inline editors). A label's own `style` wins over
     * it (inline on the span). Absent = CSS defaults of irStyle.ts. Additive.
     */
    text?: TextStyle;
    labels?: LabelSpec[];
    badges?: BadgeSpec[];
}

/**
 * Which concrete class each name in `metaclasses` stands for: metaclass name ->
 * M2 class pointer (a DClass id).
 *
 * Born as authoring metadata: the authoring layer needs the identity to read the
 * right feature set when two metamodels of the same project declare a class of
 * the same name (discovery 2026-07-23 §9: two `USER_185` metamodels, each with
 * its own `State`). That identity used to come from `view.appliableToClasses`,
 * which the IR resolver ignores and the tab partition retired as a control.
 *
 * SINCE 2026-08-13 IT IS ALSO READ AT RESOLUTION. `metaclasses` stays a list of
 * names and the index stays keyed by name, but a pinned view matches only the
 * instances whose ancestry reaches that name through the pinned class
 * (`irResolveCore.pinAccepts`). Without it a view authored on one `Person`
 * applied to the instances of the other, which is the defect this closes.
 *
 * Optional and additive: an IR without it matches by name exactly as before, and
 * on a project with a single metamodel the pin can only agree with the name. No
 * irVersion bump, no migration, no backfill.
 *
 * SINCE 2026-09-19 (R-MCID-1) A NAME MAY HOLD SEVERAL IDENTITIES. Two metaclasses
 * declared by different metamodels are different metaclasses even when they share
 * a name, and one view may list both: the value is a class id (the single pin, as
 * always) or an ARRAY of class ids, the set of classes pinned under that name.
 * `metaclasses` stays a deduplicated list of names and the resolver index stays
 * keyed by name. Normalization on write: an array of length 1 is written as the
 * plain string, an empty array is never written (the key is dropped), so an ir
 * with one identity per name is byte-identical to what it was before.
 *
 * An empty array is not written by the authoring layer; if a hand-written ir holds
 * one, `pinAccepts` matches nothing (`[].includes(id)`), whereas `withMetaclassPins`
 * reads it as unpinned and falls through to the chain. The two differ on purpose.
 */
export type AuthoringMetaclassPins = { [metaclassName: string]: string | string[] };

/** Panel skin of a form rendering. Absent = the host decides ('plain' in the rail,
 *  'card' in the form document): the default belongs to the host, not to the view,
 *  so the compile does NOT materialize one here. */
export type FormTheme = 'plain' | 'card' | 'compact' | 'inspector';

/**
 * Widget vocabulary of a form field.
 *
 * The first five names are EXACTLY the ones already persisted by
 * `FieldSegment.value.editable` and `LabelSpec.editable` (see both above): a
 * compatible superset, never a diverging vocabulary for the same concept. Two
 * vocabularies would both be irreversible (R-B9: saved IR has no VersionFixer)
 * and would have to be kept in step by hand forever.
 *
 * 'number', 'reference' and 'link' are new with the form.
 */
export type WidgetKind =
    | 'text' | 'textarea' | 'select' | 'checkbox' | 'color'
    | 'number' | 'reference' | 'link';

/** How a reference or containment feature renders in a form. */
export type FeatureTreatment = 'inline' | 'list' | 'hidden';

/**
 * FormSpec (2026-08-26) — OPTIONAL supplement describing how the same view renders
 * as a form of editable widgets instead of a symbol on the canvas. A view may carry
 * only `shape`, only `form`, or both; the applicability half (metaclasses, predicate,
 * priority, compartments) is shared and unchanged.
 *
 * Additive: no irVersion bump and no VersionFixer migration, same precedent as
 * `marker`, `ShapeSpec.padding` and `RowViewIR.style`. Since the saved IR has no
 * VersionFixer at all (R-B9), every literal below is DEFINITIVE once written.
 *
 * CONSTRAINT — no key named `op` carrying a string value may appear anywhere inside
 * this structure, at any depth. `irValidate.findUnknownPredicateOp` walks the whole
 * ir and treats every string `op` as a predicate operator, rejecting the entire view
 * with a message about predicates. See irValidate.ts (the `op` scan).
 */
export interface FormSpec {
    /** Absent = host default (see FormTheme). */
    theme?: FormTheme;
    /** Absent = 'above'. 'left' is honoured by the 'compact' theme only. */
    labelPlacement?: 'above' | 'left';
    /**
     * Override of the widget derived from the feature's type. Key: the feature NAME,
     * not a PathExpr. The form enumerates self's own slots (LObject.features) and
     * writes them by index; it never navigates, so a multi-hop path would have no
     * writable value. Keying by name is also what the rest of the codebase already
     * does for features (syncUpdateFeatureValue, resolveReferenceIdByName, the
     * conformance `metamodelElementName`). Absent = derived from the type (spec
     * v1.2 sez. 10, explicit fallback).
     */
    widgets?: Record<string, WidgetKind>;
    /** References and containment children, keyed by feature name like `widgets`.
     *  Absent = 'inline' for upperBound 1, 'list' for the multivalued ones. */
    features?: Record<string, FeatureTreatment>;
    /** Feature names visible in Basic. Absent = heuristic `lowerBound >= 1`. */
    basic?: string[];
    /**
     * Feature names in display order (2026-09-03, R-VP-8, R-VP-13). `order` sorts the
     * fields INSIDE the section their type assigns them; it moves none across sections
     * and removes none: the names not listed follow the listed ones in today's order.
     * The section partition of `formSections.buildFormSections` (attributes, references,
     * children) is untouched, and R-FRM-1 holds: ordering never filters.
     */
    order?: string[];
    /**
     * Label override per feature name (R-VP-8). Absent = the feature name, as today.
     * Only the printed label changes: writes, offers and diagnostics keep the name.
     */
    labels?: Record<string, string>;
    /**
     * Feature names NOT rendered in this form (R-VP-8). EXPLICIT: a feature is hidden
     * only when listed here (or as `features: 'hidden'`, which stays the channel for
     * references and containment); omission from `order` or `basic` never hides
     * (R-FRM-1). Applied in both modes, in the same place as `features: 'hidden'`.
     */
    hidden?: string[];
    /**
     * Per-host override (2026-09-03, R-VP-12), resolved field by field over this base
     * spec by `formHosts.resolveFormSpec`: the manager's drawer form → base `FormSpec`
     * → type-derived default. Only `manager` is admitted in this slice; the type
     * excludes the rail and the node form on purpose, not by convention. The word is
     * `hosts`, never `surfaces`: `VertexViewIR.surface` (R-FORM-3, Q5) is a different,
     * ratified thing, and the two must not sit one letter apart.
     */
    hosts?: { manager?: FormHostOverride };
}

/**
 * What a host may override in the base `FormSpec` (R-VP-12): every key but `hosts`
 * itself, each optional. Merge rule (see `formHosts.resolveFormSpec`): the records
 * `widgets`, `features`, `labels` merge per feature with the override winning; the
 * lists `order`, `hidden`, `basic` and the scalars `theme`, `labelPlacement` replace
 * the base value whole when present.
 *
 * `widgets` here reaches the drawer form only; the manager table does not map rung 0
 * yet (R-VP-9, slice 1b).
 */
export type FormHostOverride = Partial<Omit<FormSpec, 'hosts'>>;

/**
 * TableSpec (2026-09-03, R-VP-3) — OPTIONAL supplement declaring how the DATA MANAGER
 * shows the instances of this metaclass. The manager has no viewpoint of its own: its
 * visual aspects are a section of the same per-class view, additive over ir-1.3 in the
 * style of `FormSpec`.
 *
 * Additive: no irVersion bump and no VersionFixer migration, same precedent as `form`
 * and `structure`. Since the saved IR has no VersionFixer at all (R-B9), every literal
 * below is DEFINITIVE once written.
 *
 * CONSTRAINT — the same one `FormSpec` carries, for the same reason: no key named `op`
 * with a string value, at any depth. `irValidate.findUnknownPredicateOp` walks the whole
 * ir and would reject the entire view with a message about predicates.
 *
 * OVERRIDE, NEVER PREREQUISITE (R-VP-4): a manager whose class declares no `table`
 * works on the type-derived default, which is what every project has today.
 */
export interface TableSpec {
    /**
     * Feature names, in the order they lead the table. Absent = `tableColumns(cls)` as
     * today.
     *
     * ORDERS, DOES NOT FILTER (R-VP-10). A column not named here follows the named ones
     * in today's order and stays VISIBLE: what removes a column is the automatic
     * reduction (empty columns, the duplicated name) with the session choice above it,
     * and that must stay the only channel — a second place where a column can disappear
     * is what `InstanceManagerTab.tsx` (the `hiddenColumnKeys` comment) exists to refuse.
     *
     * A name matching no feature of the class is IGNORED, never a throw: a view is
     * persisted for good and a metaclass can lose a feature after the view was authored.
     *
     * `name` is not here to be governed: it is not a feature of the metamodel and does
     * not appear in `tableColumns` — the table prints it apart, and the panel offers it
     * as a locked entry (`instanceTable.NAME_COLUMN_KEY`).
     */
    columns?: string[];
}

/**
 * Level-2 structure vocabulary (design handoff `Instance Node Proposal.dc.html`,
 * Turno 7, and README.md "Level 2 - Structure (shape-dependent)").
 *
 * These five names are deliberately the ones `nodes/instanceNodeStyle.ts` already
 * declares for the render side, which states of itself that «the shape is here so
 * the next slice adds a source, not a mechanism». This is that source: the
 * authoring panel writes them, and wiring them into
 * `resolveInstanceNodeStyle` as the viewpoint layer is the render slice that
 * follows. Two members are new here and NOT yet in that union - `ring` on the
 * accent, `hidden` on the type - because widening the render union without a
 * renderer for either would be a silent promise. The unions are declared
 * separately rather than imported from the node module: `irTypes` is a pure
 * schema, and importing a canvas module into it would invert the layering.
 *
 * The saved IR has no VersionFixer (R-B9), so every literal below is DEFINITIVE.
 */
export type NamePosition = 'header-band' | 'center' | 'below' | 'external';
export type NameTypeDisplay = 'inline' | 'chip' | 'badge' | 'hidden';
export type AccentPlacement = 'none' | 'top' | 'left' | 'ring';
export type CompartmentMode = 'inline' | 'popover' | 'none';
export type CompartmentColumns = 2 | 3;
export type EmptyBehavior = 'dash' | 'collapse' | 'hide';

/**
 * StructureSpec (2026-08-29) - where the name goes, where the accent goes, and what
 * the compartment does with unset slots. Nested groups (`name.*`, `compartment.*`)
 * rather than eight flat keys on `ShapeSpec`: these are structure, not geometry of
 * the symbol, and `ShapeSpec` is the geometry.
 *
 * EVERY field is optional and a default is NEVER persisted - the `padding`/`marker`
 * idiom: the key is absent, never an empty value, so a view whose field was set and
 * put back round-trips byte-identical to one that never carried it. The defaults
 * themselves are per Symbol and live in `structureCapabilities.ts`, not here: a
 * default that depends on the shape cannot be a constant of the schema.
 *
 * Additive optional field: no irVersion bump, no VersionFixer migration - same
 * precedent as `marker`, `ShapeSpec.padding` and `FormSpec`.
 *
 * CONSTRAINT (inherited from FormSpec): no key named `op` carrying a string value,
 * at any depth. `irValidate.findUnknownPredicateOp` walks the whole ir and reads
 * every string `op` as a predicate operator.
 */
export interface StructureSpec {
    name?: {
        position?: NamePosition;
        typeDisplay?: NameTypeDisplay;
    };
    accentPlacement?: AccentPlacement;
    /** Any CSS colour, `var(--token)` included - same vocabulary as `ShapeSpec.fill`. */
    accent?: string;
    compartment?: {
        mode?: CompartmentMode;
        columns?: CompartmentColumns;
    };
    emptyBehavior?: EmptyBehavior;
    edgeMarker?: boolean;
}

/**
 * The provenance of a view a derivation created (slice D, P-2026-09-30-0255, R-VP-21): `by`
 * names the derivation (`'derive-2'`, «Derive viewpoint» with its notation dialog), `notation`
 * the notation picked there (`generic`, `stateMachine`, `petri`, `flowchart`), `role` the
 * class's role in the dialog's metaclass → role table when it has one, and `hash` the view's
 * `structuralHash` (irDefaults.ts) at creation, which leaves this key out, so a later
 * regeneration can tell an untouched view from an edited one.
 *
 * Describes the ir, as `migratedFrom` does, and is not part of it: the resolver, the compiler
 * and the renderers never read it. Absent on every view written by hand. Additive optional
 * field: no irVersion bump, no migration; the spelling is permanent (R-B9).
 */
export interface GeneratedProvenance {
    by: string;
    notation: string;
    role?: string;
    hash: string;
}

export interface VertexViewIR {
    irVersion: string;               // "ir-1.0" | "ir-1.2"
    kind: 'vertex';
    /** Metamodel metaclass names, or '*' (default-view wildcard: minimum specificity). */
    metaclasses: string[] | '*';
    /** Which class each name above stands for — see AuthoringMetaclassPins. */
    authoringMetaclassPins?: AuthoringMetaclassPins;
    /** Written by a derivation, never by hand — see GeneratedProvenance. */
    generated?: GeneratedProvenance;
    predicate?: Predicate;
    priority?: number;
    exclusive?: boolean;             // spike: only exclusive views are rendered; decorative ones are ignored
    label?: string;
    resizable?: boolean;             // v1: override esplicito del gate resize (undefined = default per forma)
    /**
     * Default box of the instances with no manual size (P-2026-09-29-1230), px per axis.
     * An absent axis stays derived from content. Absent key = no default. Additive
     * optional field: no irVersion bump, no migration.
     */
    defaultSize?: { width?: number; height?: number };
    shape: ShapeSpec;
    /**
     * Whether an object this view resolves is drawn (P-2026-10-03-1304, Q7): false hides its node (the containment pass,
     * irContainment `computeViewHidden`); the object stays in the model and in the tree. A Conditional decides per object.
     * Absent = drawn. Additive optional field: no irVersion bump, no migration; the spelling is permanent (R-B9).
     */
    visible?: Conditional<boolean>;
    /**
     * Level-2 structure supplement (2026-08-29, Turno 7). Absent = every field at its
     * per-Symbol default. Additive optional field: no irVersion bump, no migration.
     */
    structure?: StructureSpec;
    fieldCompartments?: FieldCompartmentSpec[];
    /**
     * Form rendering supplement (2026-08-26). Absent = this view renders as a symbol
     * only; the form host falls back to the metamodel-derived default form (spec v1.2
     * sez. 10). Additive optional field: no irVersion bump, no migration.
     */
    form?: FormSpec;
    /**
     * Data Manager supplement (2026-09-03, R-VP-3). Absent = the manager shows this
     * metaclass with the columns it derives from the type. Additive optional field:
     * no irVersion bump, no migration.
     */
    table?: TableSpec;
}

/** Arrangement of a graphVertex's children (R-GV-5, spec addendum 2026-10-10 §2.2). */
export type ContainmentLayoutMode = 'free' | 'partitions';
/** Stacking axis of `partitions`: `vertical` stacks top to bottom, `horizontal` left to right. */
export type PartitionAxis = 'vertical' | 'horizontal';
/** Side of the header band: `w` a band on the left, `n` a band on top. */
export type HeaderSide = 'w' | 'n';
/** How a `free` container is framed (S2b, spec addendum §11): `hull` as today, `self` sized to its children. */
export type ContainerFrame = 'hull' | 'self';
/** The line between two partitions (S2b, spec addendum §11): `dashed` for UML orthogonal regions. */
export type PartitionSeparator = 'solid' | 'dashed';
/** Where a `partitions` container's own content sits (R-GV-19): `above` its partitions, which start under it. */
export type ContainmentContent = 'above';

export interface ContainmentLayout {
    mode: ContainmentLayoutMode;
    /** `partitions` only. Absent = 'vertical'. */
    axis?: PartitionAxis;
    /** Header band, thickness in px. Absent = no band. */
    header?: { side: HeaderSide; size: number };
    /** px, >= 0. Absent = 0. */
    padding?: number;
    /** `free` only. Absent = 'hull' (today's). `self`: the node is the box of its visible children, plus `padding` and
     *  the band (S2b, spec addendum §11). Partitions are always their own frame. */
    frame?: ContainerFrame;
    /** `partitions` only. Absent = 'solid' (today's). */
    separator?: PartitionSeparator;
    /** `partitions` on a vertical stack only (R-GV-19). Absent = the partitions lay over the container's content, as
     *  today. `above`: they start under the content the node measures (its name and rows), the frame grows by it. */
    content?: ContainmentContent;
}

/** What a drop across a container boundary does to the model (R-GV-8, spec addendum §6). */
export type MembershipMode = 'none' | 'forbid' | 'reference' | 'reparent';

export interface ContainmentMembership {
    mode: MembershipMode;
    /** `reference` only: a new child is created in `feature` of the nearest composition ancestor of kind `ownerKind`. */
    create?: { ownerKind: string; feature: string };
}

/** Whether the edges that draw the channel itself are drawn (R-GV-4). */
export type ChannelEdges = 'show' | 'hide';

/**
 * graphVertex view (spec v1.2 sez. 8): shape + containment.
 * Fase 2b renders containment as a hull (container drawn as a bounding box
 * around its children, absolute coordinates unchanged); true RF reparenting is
 * deferred because it changes the coordinate semantics of the canvas→JjOM
 * write-back (critical zone). Collapse semantics (lift-to-ancestor) are fixed
 * by the interpreter, not per-view.
 *
 * R-GV (spec addendum 2026-10-10): absolute coordinates stay (computed placement,
 * R-GV-6); the children channel, layout, membership and channel edges are optional
 * keys of `containment`, and `visible`, `resizable`, `defaultSize` mirror the vertex
 * kind (R-GV-9). Every key absent = the behaviour above.
 */
export interface GraphVertexViewIR {
    irVersion: string;
    kind: 'graphVertex';
    metaclasses: string[] | '*';
    /** Which class each name above stands for — see AuthoringMetaclassPins. */
    authoringMetaclassPins?: AuthoringMetaclassPins;
    /** Written by a derivation, never by hand — see GeneratedProvenance. */
    generated?: GeneratedProvenance;
    predicate?: Predicate;
    priority?: number;
    exclusive?: boolean;
    label?: string;
    /** As on VertexViewIR (R-GV-9): explicit resize gate; absent = the per-form default. */
    resizable?: boolean;
    /** As on VertexViewIR (R-GV-9): default box of the instances with no manual size; absent = from content. */
    defaultSize?: { width?: number; height?: number };
    shape: ShapeSpec;
    /** As on VertexViewIR (R-GV-9): false hides the node through the containment pass; absent = drawn. */
    visible?: Conditional<boolean>;
    fieldCompartments?: FieldCompartmentSpec[];
    /**
     * Form rendering supplement (2026-08-26). Absent = this view renders as a symbol
     * only; the form host falls back to the metamodel-derived default form (spec v1.2
     * sez. 10). Additive optional field: no irVersion bump, no migration.
     */
    form?: FormSpec;
    /**
     * Data Manager supplement (2026-09-03, R-VP-3). Both node views share the byMetaclass
     * bucket in irResolveCore (:210) and the manager lists objects, not edges;
     * object-as-edge is a canvas rendering choice, in the manager the object is a row.
     * EdgeViewIR lives in objectAsEdgeByMetaclass and is out.
     */
    table?: TableSpec;
    containment: {
        /**
         * Children channel (R-GV-1): the objects this path reaches from the container, containment or not.
         * Absent = all containment-reference children. Hops take `value` or `values[N]`; the terminal may
         * read the whole list. The `container` token and `node.[x]` are illegal here.
         */
        children?: PathExpr;
        /** Which contained children render inside the hull; absent = all containment-reference children. */
        childFilter?: Predicate;
        /** Arrangement (R-GV-5). Absent = 'free' with no band: the hull. */
        layout?: ContainmentLayout;
        /** Membership edit (R-GV-8). Absent = 'none': a drag moves the node, the model is untouched. */
        membership?: ContainmentMembership;
        /** Channel-edge suppression (R-GV-4). Absent = 'show'. */
        edges?: ChannelEdges;
        collapsible?: boolean;
        collapsed?: {
            /** Shape override when collapsed (partial; merged over `shape`). */
            form?: Conditional<ShapeForm>;
            fill?: Conditional<string>;
            /** Badge shown when collapsed (defaults to a child-count badge). */
            badge?: BadgeSpec;
        };
    };
}

export type EdgeTermination =
    | 'none'
    | 'openArrow'
    | 'closedArrow'
    | 'hollowTriangle'
    | 'filledDiamond'
    | 'hollowDiamond'
    /** R-VP-24 (P-2026-09-30-1521): a hollow circle, the inhibitor arc's end in «Petri net (classic)».
     *  The name of R-VP-15 (1). Persisted, never renamed (R-B9); additive, no migration. */
    | 'hollowCircle'
    /**
     * Slice E (P-2026-09-30-1810): a filled disc, a bar across the line, the UML non-navigable cross, and
     * the four crow's foot ends, composed from bar, crow and circle: the part nearest the node gives the
     * maximum (bar one, crow many), the part farther along the edge the minimum (circle zero, bar one).
     * Drawn from the glyph table of `edges/edgeEndGlyphs.ts`. `bar` is also a ShapeForm value (R-VP-16): a
     * different vocabulary on a different key. Persisted, never renamed (R-B9); additive, no migration.
     */
    | 'filledCircle'
    | 'bar'
    | 'cross'
    | 'erZeroOrOne'
    | 'erExactlyOne'
    | 'erZeroOrMany'
    | 'erOneOrMany'
    /**
     * R-DCN-44 (P-2026-11-28-0810): a hollow triangle with a bar across its base, the line ending on the bar; the end of
     * a viewpoint's edge at its static class, distinct from the generalization triangle. Drawn from the glyph table of
     * `edges/edgeEndGlyphs.ts`. Persisted, never renamed (R-B9); additive, no migration.
     */
    | 'hollowTriangleBar';

/**
 * The labels at one end of an edge (slice E, P-2026-09-30-1810): the multiplicity (UML `0..*`, ER Chen `N`,
 * `(0,N)`) on the side of the line R-VP-23 puts an end label, the role name on the other side. Both optional.
 * `edge.labels.sourceEnd` / `targetEnd` also take a bare TextSource, the R-VP-23 form, read as the multiplicity.
 * Persisted, never renamed (R-B9); additive, no migration.
 */
export interface EdgeEndLabels {
    multiplicity?: TextSource;
    role?: TextSource;
}

/**
 * Reserved endpoint token of an object-as-edge view (R-B13): resolves to the
 * containment parent of the edge-object instead of navigating a PathExpr.
 *
 * The endpoint type is conceptually `EndpointExpr = PathExpr | 'container'`; the
 * two fields below stay declared `PathExpr` here because the formal spec
 * amendment (v1.2 sez. 7) belongs to a later slice. `PathExpr` itself (spec v1.1
 * sez. 3.1) is NOT widened: the token is illegal in predicates, labels,
 * conditionals, TextSource and childFilter, and `$container.value` remains an
 * ordinary feature path — the two spellings do not collide.
 *
 * Persisted verbatim in the saved IR, which has no VersionFixer: the spelling
 * (lowercase, bare) is definitive (R-B9).
 */
export const CONTAINER_ENDPOINT = 'container' as const;

/**
 * Edge view (spec v1.2 sez. 7). Two substrates:
 * - reference-as-edge: styles the RF edges derived from M1 references.
 *   `metaclasses` = metaclass of the SOURCE object; `reference` restricts to a
 *   named reference (absent = any reference of that source).
 * - object-as-edge: the metaclass instance IS the edge (Transition pattern).
 *   `metaclasses` = the edge-object metaclass; `edge.source`/`edge.target` are
 *   PathExprs on the object resolving to the endpoint objects; the object's
 *   node is hidden and a synthetic edge is drawn.
 */
export interface EdgeViewIR {
    irVersion: string;
    kind: 'edge';
    metaclasses: string[] | '*';
    /** Which class each name above stands for — see AuthoringMetaclassPins. */
    authoringMetaclassPins?: AuthoringMetaclassPins;
    /** Written by a derivation, never by hand — see GeneratedProvenance. */
    generated?: GeneratedProvenance;
    reference?: string;
    predicate?: Predicate;
    priority?: number;
    exclusive?: boolean;
    label?: string;
    edge: {
        /** object-as-edge only. A PathExpr, or the reserved CONTAINER_ENDPOINT
         *  token — see its doc above for the `PathExpr | 'container'` union. */
        source?: PathExpr;
        /** object-as-edge only. Same vocabulary as `source`; both ends may carry
         *  the token (self-loop on the container, legitimate — R-B13). */
        target?: PathExpr;
        line?: {
            color?: Conditional<string>;
            width?: Conditional<number>;
            style?: Conditional<'solid' | 'dashed' | 'dotted'>;
        };
        /** Each end a plain EdgeTermination or a Conditional of them (slice E), resolved per edge instance,
         *  as `line.color`; `Conditional<T>` admits a plain `T`, so every saved end stays valid. */
        terminations?: { sourceEnd?: Conditional<EdgeTermination>; targetEnd?: Conditional<EdgeTermination> };
        /** Path shape drawn by UnifiedEdge (E-route). Absent ≡ 'orthogonal' (Manhattan
         *  router); 'straight' and 'curved' reuse the same handles and only change the
         *  curve, which drops waypoints and crossing bridges for that edge. */
        routing?: 'orthogonal' | 'straight' | 'curved';
        /**
         * R-VP-22 (P-2026-09-30-0355): `arc` draws the edge between the centres of its two
         * handles, off the Manhattan router: straight when it is the only edge between its two
         * nodes; a quadratic bowed away from the other edge when one runs between the same two
         * nodes the other way, its label at the apex; a cubic loop over the top edge of the node
         * for a self-loop, which then takes two top handles (irEdgeViews), its label above the
         * loop. No waypoints, no crossing bridges, no snap. Wins over `routing`. Absent = the
         * `routing` path, as before. Persisted, never renamed (R-B9); additive, no migration.
         */
        curve?: EdgeCurve;
        labels?: {
            center?: TextSource;
            placement?: 'auto' | 'above' | 'below';
            /**
             * R-VP-20: the centre label as segments concatenated, the precedent of a row view's
             * `template`; it wins over `center`. A value segment (path, intrinsic) that resolves
             * empty draws nothing and takes with it the literal right before it, its caption
             * (`weight = ` with no weight); a template left with no text draws no label, as an
             * empty `center` path; one of literals only always draws.
             */
            template?: TextSource[];
            /**
             * R-VP-20 (TS3 of the TextStyle addendum): the centre label's typographic style.
             * Declared, the label drops its box for a halo in the canvas surface colour
             * (EditorV2.scss `.edge-label__text--halo`); `style.color` wins over `line.color`
             * for the text only, the terminations keep the line colour. Absent = the label box.
             */
            style?: TextStyle;
            /**
             * R-VP-23 (P-2026-09-30-0440): a label at the source end and one at the target end, the
             * multiplicities of a relationship line (Chen's `1`, `N`, `M`) or a UML role. Each is read
             * on the edge's evaluation object (the source object of a reference edge, the edge-object
             * of an object-as-edge) and drawn just outside the node at that end, beside the line, where
             * the classic cardinality badge sits (edgeUtils `computeCardinalityAnchor`); in the style
             * of `style` above when declared (the halo), else as that badge. An empty text draws
             * nothing. Absent = no end label, as before. Persisted, never renamed (R-B9); additive, no
             * migration. Slice E (P-2026-09-30-1810) widens each to `EdgeEndLabels`, a multiplicity and a
             * role on the two sides of the line; the bare TextSource stays, read as the multiplicity.
             */
            sourceEnd?: TextSource | EdgeEndLabels;
            targetEnd?: TextSource | EdgeEndLabels;
        };
        /** spec v1.2 sez. 7 (extended reading, 2026-07-19): default true; false =
         *  the whole layout override (waypoints AND side pins) stays session-only. */
        persistWaypoints?: boolean;
    };
    /**
     * Form rendering supplement (2026-08-26). Absent = this view renders as a symbol
     * only; the form host falls back to the metamodel-derived default form (spec v1.2
     * sez. 10). Additive optional field: no irVersion bump, no migration.
     */
    form?: FormSpec;
}

/**
 * Row view (Fase R1, spec delta 2026-07-25): renders a containment child as an
 * inline text row inside a fieldCompartment. A row view NEVER renders on the canvas
 * (no shape/badge/resize) and a node view NEVER renders as a row — the two resolve in
 * separate buckets (rowByMetaclass/rowWildcard). `template` segments are TextSources
 * rooted on the row's own object. R1 lands schema + resolver context only; the
 * compartment dispatch (source `children`) and the renderer arrive in R2.
 */
export interface RowViewIR {
    irVersion: string;               // "ir-1.0" — no bump
    kind: 'row';
    metaclasses: string[] | '*';
    /** Which class each name above stands for — see AuthoringMetaclassPins. */
    authoringMetaclassPins?: AuthoringMetaclassPins;
    /** Written by a derivation, never by hand — see GeneratedProvenance. */
    generated?: GeneratedProvenance;
    predicate?: Predicate;
    priority?: number;
    label?: string;
    template: TextSource[];
    visible?: Conditional<boolean>;
    /**
     * Typographic style of the dispatched row (ir-1.3 TS2). Rendered inline on the
     * `.ir-row` of this row view, so it wins over both the host compartment's
     * `rowFormat.style` and the host node's `ShapeSpec.text`. Absent = whatever the
     * host cascade hands down. Additive.
     */
    style?: TextStyle;
    /** The space between the template's segments, in px (R-GV-23, P-2026-11-28-1250): wins over the
     *  host compartment's `rowFormat.gap`. Absent = the host's, else the 4 px of the row CSS. Additive. */
    gap?: number;
}

export type NodeViewIR = VertexViewIR | GraphVertexViewIR;
export type AnyViewIR = NodeViewIR | EdgeViewIR | RowViewIR;

/**
 * One compiled step of a PathExpr: the feature read and how its value is taken.
 * `take`: 'value' = single slot value, 'values' = the whole array, N = values[N].
 */
export interface CompiledPathStep {
    feature: string;
    take: 'value' | 'values' | number;
}

/**
 * A multi-hop PathExpr decomposed for cross-object dependency tracking
 * (spec v1.2 sez. 9). `hops` are the navigation steps (each resolves a pointer
 * to the next element); `terminal` is the last step (the feature actually read
 * on the final navigated object). Single-hop self paths produce NO
 * CompiledCrossPath — the self subscription already covers them.
 */
export interface CompiledCrossPath {
    hops: CompiledPathStep[];      // length >= 1: the navigation prefix
    terminal: CompiledPathStep;    // the feature read on the last hop's target
}

export interface CompiledEdgeView {
    viewId: string;
    ir: EdgeViewIR;
    priority: number;
    predicate: CompiledPredicate;
    dependencySet: string[];
    /**
     * Non-feature dependencies of this view: the CHANNELS it declares (R-MK-5).
     *
     * A channel is a global version counter the interpreter can subscribe to,
     * named in a closed vocabulary — `mark` (the marking singleton) at birth.
     * Kept SEPARATE from `dependencySet` on purpose: irCrossDeps concretizes
     * feature names into DValue ids, and a prefixed pseudo-feature (`@mark`)
     * would poison that concretization with a spurious `unresolved`.
     *
     * Optional and additive: absent (never []) when the view declares none, so
     * an ir without `marked` compiles exactly as before. The restrictive clause
     * of spec sez. 9 holds on this half too — an element must NOT re-render for a
     * channel it does not declare, which is why the consumers gate on it.
     */
    channels?: string[];
    /** Multi-hop paths read by this edge view (spec v1.2 sez. 9); [] when none. */
    crossPaths: CompiledCrossPath[];
    reference: string | null;
    isObjectAsEdge: boolean;
    sourceExpr: CompiledAccessor | null;   // object-as-edge
    targetExpr: CompiledAccessor | null;   // object-as-edge
    /** Endpoint declared as CONTAINER_ENDPOINT (R-B13): the matching *Expr stays
     *  null (the token never reaches the PathExpr parser) and the endpoint is
     *  resolved at synthesis time against the containment map, not by an accessor. */
    sourceIsContainer?: boolean;
    targetIsContainer?: boolean;
    lineColor: CompiledConditional<string> | null;
    lineWidth: CompiledConditional<number> | null;
    lineStyle: CompiledConditional<'solid' | 'dashed' | 'dotted'> | null;
    terminations: { sourceEnd: EdgeTermination; targetEnd: EdgeTermination };
    /** Slice E: the resolver of a Conditional end, present only when the view declares one; `terminations`
     *  then holds its `else` / `default` (else the default end), and irEdgeViews resolves it per instance. */
    sourceEndTermination?: CompiledConditional<EdgeTermination>;
    targetEndTermination?: CompiledConditional<EdgeTermination>;
    routing: 'orthogonal' | 'straight' | 'curved' | null;
    /** `edge.curve` (R-VP-22); absent when the view declares none, or a value outside the vocabulary. */
    curve?: EdgeCurve;
    labelText: CompiledAccessor | null;
    labelPlacement: 'auto' | 'above' | 'below';
    /** Compiled `edge.labels.style` (R-VP-20); absent when the view declares none. */
    labelStyle?: CompiledTextStyle;
    /** Compiled `edge.labels.sourceEnd` / `targetEnd` (R-VP-23); each absent when the view declares none, or not a text source. */
    sourceEndText?: CompiledAccessor;
    targetEndText?: CompiledAccessor;
    /** Compiled role of `EdgeEndLabels` (slice E); each absent when the view declares none. */
    sourceEndRole?: CompiledAccessor;
    targetEndRole?: CompiledAccessor;
    /** persistWaypoints ?? true — gates persistence/hydration of layout overrides. */
    persistWaypoints: boolean;
}

/** Result of compiling a RowViewIR (see irCompile.ts). A row view is inline text:
 *  the compiled `template` is the per-segment accessor list; `visible` gates the row. */
export interface CompiledRowView {
    viewId: string;
    ir: RowViewIR;
    /** Discriminator copied from ir.kind. */
    kind: 'row';
    /** Explicit priority (0 when absent) — first key of the resolution order. */
    priority: number;
    /** Compiled predicate; always callable (returns true when no predicate declared). */
    predicate: CompiledPredicate;
    /** Feature names read by every PathExpr in this view (self only). */
    dependencySet: string[];
    /** Channels declared by this view — see CompiledEdgeView.channels (R-MK-5). */
    channels?: string[];
    /** Multi-hop paths read by this view (spec v1.2 sez. 9); [] when self-only. */
    crossPaths: CompiledCrossPath[];
    /** One accessor per template segment, rooted on the row's object. */
    template: CompiledAccessor[];
    visible: CompiledConditional<boolean>;
    /** Compiled row style (ir-1.3 TS2); undefined when the row view declares none. */
    style?: CompiledTextStyle;
    /** R-GV-23: the row view's `gap` in px when valid; absent otherwise. */
    segmentGap?: number;
}

/** Result of compiling a VertexViewIR / GraphVertexViewIR (see irCompile.ts). */
export interface CompiledView {
    viewId: string;
    ir: AnyViewIR;
    /** Discriminator copied from ir.kind. */
    kind: 'vertex' | 'graphVertex';
    /** graphVertex only: compiled containment info. */
    containment: CompiledContainment | null;
    /** Explicit priority (0 when absent) — first key of the resolution order. */
    priority: number;
    /** Compiled predicate; always callable (returns true when no predicate declared). */
    predicate: CompiledPredicate;
    /** Feature names read by every PathExpr in this view (flat; includes hop and terminal names). */
    dependencySet: string[];
    /** Channels declared by this view — see CompiledEdgeView.channels (R-MK-5). */
    channels?: string[];
    /** Multi-hop paths read by this view (spec v1.2 sez. 9); [] when the view reads only self. */
    crossPaths: CompiledCrossPath[];
    /**
     * FormSpec declared by this view; null when it declares none.
     *
     * Named `formSpec` and NOT `form` because `form` on this interface is already
     * taken, since the spike, by the compiled SHAPE form (rect / ellipse / diamond),
     * read as `compiled.form(readCtx, objectId)` in IRNodeContent. Renaming that one
     * is forbidden (CLAUDE.md rule 2) and would touch the canvas renderer, so the new
     * field takes the free name instead. The PERSISTED name is unaffected: on the IR
     * interfaces above the field is `form`, which is what lands in saved views.
     *
     * A passthrough of the authored FormSpec, not a compiled structure: FormSpec
     * carries no PathExpr and no Predicate, so it produces no accessor, extends no
     * dependency set, and declares no channel.
     */
    formSpec: FormSpec | null;
    form: CompiledConditional<ShapeForm>;
    fill: CompiledConditional<string> | null;
    /**
     * Border axes compiled one by one (slice 2), the same split `CompiledEdgeView`
     * already has for `line`: each is null when the view declares that axis, and the
     * renderer resolves it per instance. All three null = no authored border, where the
     * CSS box applies.
     */
    borderColor: CompiledConditional<string> | null;
    borderWidth: CompiledConditional<number> | null;
    borderStyle: CompiledConditional<'solid' | 'dashed' | 'dotted' | 'double'> | null;
    /** Compiled corner radius in px; undefined-returning function or null mean "no
     *  override" (see ShapeSpec.cornerRadius) — kept distinct from 0, a legitimate
     *  authored value (square corner). */
    cornerRadius: CompiledConditional<number | undefined> | null;
    /** Compiled marker id ('' = none); null when the view declares no marker. */
    marker: CompiledConditional<string> | null;
    /** shape.padding ?? 'normal' */
    padding: PaddingToken;
    /** `shape.entry` (R-VP-22); absent when the view declares none, or a value outside the vocabulary. */
    entry?: EntryMark;
    /** `visible` of a vertex view (Q7, P-2026-10-03-1304); absent when the view declares none. */
    visible?: CompiledConditional<boolean>;
    /** Compiled node-level text style; undefined when the view declares none. */
    text?: CompiledTextStyle;
    labels: CompiledLabel[];
    badges: CompiledBadge[];
    fieldCompartments: CompiledFieldCompartment[];
}

import type { ReadCtx } from './irReadCtx';

export type CompiledAccessor = (ctx: ReadCtx, elementId: string) => unknown;
export type CompiledPredicate = (ctx: ReadCtx, elementId: string) => boolean;
export type CompiledConditional<T> = (ctx: ReadCtx, elementId: string) => T;

/** Compiled TextStyle (ir-1.3): each authored axis resolved to a value function;
 *  an absent axis stays undefined (no override at render). The '' / 0 value a
 *  conditional returns when no branch matches means "no override" (mirrors the
 *  CompiledView.fill '' convention). */
export interface CompiledTextStyle {
    fontFamily?: CompiledConditional<FontFamilyToken | ''>;
    fontSize?: CompiledConditional<number>;
    fontWeight?: CompiledConditional<FontWeightToken | ''>;
    fontStyle?: CompiledConditional<'normal' | 'italic' | ''>;
    color?: CompiledConditional<string>;
    underline?: CompiledConditional<boolean>;
    /** R-VP-20: undefined / '' mean "no override", like the other axes' fallbacks. */
    letterSpacing?: CompiledConditional<number | undefined>;
    textTransform?: CompiledConditional<TextTransformToken | ''>;
    /** R-GV-20: kept verbatim when the width is finite and above 0, absent otherwise. Read by the row
     *  renderers through `wrapMaxWidth`, not by `resolveTextStyle`: it needs a class, not only a style. */
    wrap?: { maxWidth: number };
}

export interface CompiledLabel {
    position: LabelPosition;
    text: CompiledAccessor;
    visible: CompiledConditional<boolean>;
    /** True when double-click edits the element name (intrinsic name/qualifiedName, editable !== false). */
    editsName: boolean;
    /** The feature a double-click writes (R-IRN-41): set on a one-step path label that opts in with
     *  `editable`, absent on every other label. Whether the slot is a single string attribute is
     *  checked at the gesture, where the object is known. */
    editsFeature?: string;
    /** Compiled typographic style (ir-1.3 TS1); undefined when the label has no style. */
    style?: CompiledTextStyle;
    /** Resolved side of an `outside` label, always set for it ('s' when absent or unknown);
     *  undefined on the inside positions. */
    anchor?: LabelAnchor;
    /** Text direction of a `header` label (R-GV-5); set only when the label declares a known one. */
    orientation?: LabelOrientation;
    /** Set on a label of the `expression` source only: it draws wrapped, monospace and clamped (R-EXP-2). */
    expression?: { caption?: string };
}

export interface CompiledBadge {
    icon: CompiledConditional<string>;
    position: BadgePosition;
    visible: CompiledConditional<boolean>;
    tooltip?: string;
}

export interface CompiledFieldCompartment {
    id: string;
    source: 'attributes' | 'references' | 'children';
    segments: FieldSegment[];
    /** Authored section heading (form rendering); undefined when the compartment
     *  declares none — the form host then derives one from `id`. */
    title?: string;
    /** children source only: compiled child filter (absent = all containment children). */
    childFilter?: CompiledPredicate;
    visible: CompiledConditional<boolean>;
    separator: boolean;
    /** Compiled rowFormat.style (ir-1.3 TS2); undefined when the compartment declares none. */
    rowStyle?: CompiledTextStyle;
    /** R-GV-23: `rowFormat.gap` in px when valid; absent otherwise (the 4 px of the row CSS). */
    segmentGap?: number;
    /** `attributes` source only (R-VP-20): the feature names that draw no row; absent when none declared. */
    exclude?: string[];
    /** R-VP-20: the compiled style of each literal segment, by segment index; absent when no literal declares one. */
    segmentStyles?: (CompiledTextStyle | undefined)[];
}

export interface CompiledContainment {
    childFilter: CompiledPredicate;      // always callable (true when absent)
    collapsible: boolean;
    collapsedForm: CompiledConditional<ShapeForm> | null;
    collapsedFill: CompiledConditional<string> | null;
    collapsedBadge: CompiledBadge | null;
    /**
     * R-GV keys, each set only when the view declares it, so a view without them compiles to the key list it had
     * (the precedent of `entry` and `visible`). Read permissively: an out-of-vocabulary value reads as its default.
     */
    /** Declared children channel (R-GV-1): the expression and its parsed steps, read by irContainment. */
    channel?: { expr: string; steps: CompiledPathStep[] };
    /** Declared layout (R-GV-5), normalized: axis 'vertical', no header, padding 0 when absent or malformed. */
    layout?: CompiledContainmentLayout;
    /** Declared membership (R-GV-8); an unknown mode reads 'none'. */
    membership?: ContainmentMembership;
    /** Declared channel edges (R-GV-4); only a known value is set. */
    edges?: ChannelEdges;
}

export interface CompiledContainmentLayout {
    mode: ContainmentLayoutMode;
    axis: PartitionAxis;
    header: { side: HeaderSide; size: number } | null;
    padding: number;
    /** Set only to 'self' on a `free` layout that declares it (S2b): a layout without it compiles as before. */
    frame?: ContainerFrame;
    /** Set only to 'dashed' on a `partitions` layout that declares it (S2b). */
    separator?: PartitionSeparator;
    /** Set only to 'above' on a vertical `partitions` layout that declares it (R-GV-19). */
    content?: ContainmentContent;
}
