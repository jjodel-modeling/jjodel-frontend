# DCN concrete syntax, class level: the viewpoint «DCN class diagram»

Status: in force, ratified 2026-11-27 23:26 (Alfonso, «ok alle raccomandazioni»), decisions R-DCN-38..43 in
`docs/decisions.md`. Not implemented. Front `dcn`; written by the chat C-2026-11-27-2037.
Extends: `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md` (§3, abstract syntax of the class level). That
spec has no concrete syntax for the class level; its §7 and R-DCN-25..29 cover only the object diagram during a run.
Measured by: `docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md` (P-2026-11-27-2058).
Sources: the notation used for the drone example before the front existed, as written down in the chat of 2026-02-24
(static class as a table, viewpoint as a container, dynamic classes inside it with an `inv:` row). It was not checked
against the figures of the LNCS 16470 chapter.

## 1. Scope

One viewpoint, `DCN class diagram`, for the class level of a model of the DCN metamodel (R-DCN-38). It is a set of
views in the IR that imports `CLASS_VIEWS` from `frontend/scripts/probe/uml-class-object-fixture.ts` and adds the DCN
views; it declares `ontoLevel: class`. The object level stays in `UML object diagram` with the run card (R-DCN-29).

## 2. Principles

- **Superset of the UML class diagram.** An element that is not specific to the DCN is drawn as `UML class diagram`
  draws it.
- **Nesting mirrors containment.** A static class contains its viewpoints and a viewpoint contains its dynamic classes,
  as `StaticClass.viewpoints` and `Viewpoint.classes` do.
- **Shape before color.** Every distinction is readable in greyscale and in print. Color comes from the color scheme of
  the tab (R-MT-39, R-MT-40), never from the views alone.
- **UML text marks where UML has one.** Keywords in guillemets, property strings in braces.

## 3. Elements

| Element | Drawing | Text |
|---|---|---|
| `StaticClass` | Rectangle, square corners. One compartment with its attributes and operations, then one partition per viewpoint, stacked top to bottom below the rows and separated by dashed lines, as UML orthogonal regions are (R-DCN-39). A static class with no viewpoint is drawn by the UML `Class` view. | Name bold and centered, italic when `isAbstract`. The keyword `«singleton»` above the name when `isSingleton`. Attribute and operation rows as in `UML class diagram`. |
| `Viewpoint` | A partition of its static class, with a header band of 24 px on top. The dynamic classes sit inside it, stacked top to bottom by the layout of the viewpoint and movable inside the partition. | In the band, two labels: the name, then a property string with both tokens always written, from `isComplete` and `isOverlapping`: `{complete, disjoint}`, `{complete, overlapping}`, `{incomplete, disjoint}` or `{incomplete, overlapping}`. |
| `DynamicClass` | Rounded rectangle (corner radius 8) inside its viewpoint (R-DCN-40). The invariant compartment first, then one compartment with attributes, operations and monitors in model order. The creation class carries the UML initial dot outside its box, on the left (R-DCN-41). | Name bold and centered. Invariant: one row `inv: <expression>` in the monospace family, shown in full and wrapped at a maximum width. |
| Attribute of a dynamic class | A row. | `name : Type = default`, as for a static class; a range as `Integer [lo..hi]`, with ` = default` only when a default is set. |
| `Operation` | A row. | `name(parameters)` as in `UML class diagram`. A redefinition reads `name(...) {redefines}` (R-DCN-42). Preconditions and bodies are not drawn; they stay in the Properties panel. |
| `Monitor` | A row. | `«monitor» name`. The body is not drawn. |
| `CoherenceConstraint` | Rectangle (R-DCN-43). Its `context` class is reached by the reference edge as the canvas draws it, solid. | The keyword `«coherence»`, the name, then `φ: <pointwise>` only when `pointwise` is set, and one row per pattern: `ψ: persistence(<condition>, k)`, `ψ: response(<trigger>, <response>, k)`. |
| `Enumeration`, `PrimitiveType`, `DataType`, `Generalization`, `Association` | As in `UML class diagram`. | As in `UML class diagram`. |
| Everything else (`Package`, `Parameter`, monitors and trajectory patterns as nodes, instance-level metaclasses, literal values) | Hidden. | |

## 4. What changes from the February notation

- Static and dynamic classes were told apart by fill color (slate against light blue). Here the difference is the
  shape: square corners for a static class, rounded corners for a dynamic class, as a state is drawn in a state machine.
  Color alone is lost in print and in greyscale figures.
- The viewpoint was a container of its own with a cyan border and a tab. Here it is a partition of the class that owns
  it. The February text does not say where the container sat relative to its class.
- Marks that did not exist: attributes of a dynamic class, monitors (February drew a `Monitor()` operation, and the
  metaclass was `Handler`), `{redefines}`, the property string of the viewpoint, the creation dot, the coherence
  constraint.

## 5. Color

Default scheme: white fills, the border color of `UML class diagram`, the header band of a viewpoint in the neutral
surface token. An accent scheme may tint the band and the border of a viewpoint cyan, as in February. The views carry
no color beyond what `CLASS_VIEWS` already carries.

## 6. Acceptance on the drone fixture

With the class level of `dcn-drone.jjodel` open in `DCN class diagram`: every `StaticClass`, `Enumeration`, `Viewpoint`,
`DynamicClass` and `CoherenceConstraint` of the model is drawn exactly once; the box of each viewpoint lies inside the
box of its static class, below the class's last row, and the box of each dynamic class inside the box of its
viewpoint, at rest, after a drag of the class and after a reload; no two sibling boxes overlap; the text of every
invariant is in the DOM in full and no dynamic class is wider than the maximum width of its invariant row plus its
padding; no node of another metaclass is drawn, except the types `UML class diagram` draws; no run card is drawn.

Counts, measured on the import (discovery §2.1): 7 static classes, 1 enumeration, 2 viewpoints (`Mode` in `Drone` with
4 dynamic classes, `{complete, overlapping}`; `Alert` in `WeatherAssessmentUnit` with 3, `{complete, disjoint}`), 3
coherence constraints on `Drone`.

## 7. What the engine owes, and the order of the lanes

The draft is expressible with the IR as it is except for two points, which Alfonso chose to close in the engine before
the views are written (2026-11-27 23:26), each as an additive and optional key under `viewpoint/ir/`:

1. **Partitions below the container's own content.** Today a `partitions` container lays its partitions over its own
   rows (discovery §3a). Lane P-2026-11-27-2340.
2. **Row wrap at a maximum width.** Today a long invariant grows the node sideways: `Moderate` is 3844 px wide
   (discovery §3e). Its own lane, after the first.

Then the views in the drone fixture with a class-level layout and regenerated exports, and the probe of §6
(discovery §7, L1 and L2). A style for reference edges (the dashed `context` line) is not owed: R-DCN-43 keeps the
solid edge.

## 8. Amendment of 2026-11-28 (R-DCN-44)

Supersedes the rows `StaticClass` and `Viewpoint` of §3 and the nesting clause of §2 and §6. A static class is a
plain UML class box (name, attributes, operations). Each viewpoint is a container of its own, outside the class,
sized by its children: a 24 px band on top with the name and the property string, its dynamic classes stacked inside.
Several viewpoints of one class are separate containers placed beside it. Each viewpoint is joined to its static
class by an edge, solid, no label, whose end at the static class is a hollow triangle with a bar across its base,
the line meeting the bar: a new end glyph, distinct from the generalization triangle. Acceptance of §6 reads: the box
of each dynamic class lies inside the box of its viewpoint; no viewpoint box overlaps a class box; each viewpoint has
exactly one such edge to its static class; no edge crosses a box that is not one of its ends.
