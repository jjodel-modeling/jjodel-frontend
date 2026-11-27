# DCN concrete syntax, class level: the viewpoint «DCN class diagram»

Status: draft, proposed by the chat C-2026-11-27-2037 on 2026-11-27. Not ratified, no R-DCN row, not implemented.
Front `dcn`, owner chat C-2026-11-06-2159.
Extends: `docs/spec/claude_spec_2026-11-06_dcn_metamodel_simulation.md` (§3, abstract syntax of the class level). That
spec has no concrete syntax for the class level; its §7 and R-DCN-25..29 cover only the object diagram during a run.
Sources: the notation used for the drone example before the front existed, as written down in the chat of 2026-02-24
(static class as a table, viewpoint as a container, dynamic classes inside it with an `inv:` row). It was not checked
against the figures of the LNCS 16470 chapter.

## 1. Scope

One viewpoint, `DCN class diagram`, for the class level of a model of the DCN metamodel. It is a set of views in the
IR, built like `UML class diagram` (`CLASS_VIEWS` in `frontend/scripts/probe/uml-class-object-fixture.ts`). The object
level stays in `UML object diagram` with the run card (R-DCN-29). No change to the rendering engine is intended: a mark
the IR cannot express is reported, not forced.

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
| `StaticClass` | Rectangle, square corners. Compartments for attributes and operations, then one partition per viewpoint, stacked top to bottom and separated by dashed lines, as UML orthogonal regions are. | Name bold and centered, italic when `isAbstract`. The keyword `«singleton»` above the name when `isSingleton`. Attribute and operation rows as in `UML class diagram`. |
| `Viewpoint` | A partition of its static class, with a header band on top. The dynamic classes sit inside it, stacked top to bottom by default and movable inside the partition. | In the band: the name, then a property string with both tokens always written, from `isComplete` and `isOverlapping`: `{complete, disjoint}`, `{complete, overlapping}`, `{incomplete, disjoint}` or `{incomplete, overlapping}`. |
| `DynamicClass` | Rounded rectangle (corner radius 8) inside its viewpoint. Compartments in this order: invariant, attributes, operations, monitors. An empty compartment is not drawn. | Name bold and centered, preceded by a filled dot `●` when `isCreation`. Invariant: one row `inv: <expression>` in the monospace family, shown in full. |
| Attribute of a dynamic class | A row of the attributes compartment. | `name : Type = default`, as for a static class; a range as `Integer [lo..hi]`. |
| `Operation` | A row of the operations compartment. | `name(parameters)`. A redefinition ends with `{redefines}`. Preconditions and bodies are not drawn; they stay in the Properties panel. |
| `Monitor` | A row of the monitors compartment. | `«monitor» name`. The body is not drawn. |
| `CoherenceConstraint` | Rectangle, joined to its `context` class by a dashed line with no arrowheads. | The keyword `«coherence»`, the name, then one row per part: `φ: <pointwise>`, `ψ: persistence(<condition>, k)`, `ψ: response(<trigger>, <response>, k)`. |
| `Enumeration`, `PrimitiveType`, `DataType`, `Generalization`, `Association` | As in `UML class diagram`. | As in `UML class diagram`. |
| Everything else (`Package`, `Parameter`, trajectory patterns, instance-level metaclasses, literal values) | Hidden. | |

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
box of its static class and the box of each dynamic class inside the box of its viewpoint; no two sibling boxes
overlap; the text of every invariant is in the DOM in full; no node of another metaclass is drawn, except the types
`UML class diagram` draws.

Expected counts, to be confirmed from the model: 7 static classes, 1 enumeration, 2 viewpoints (`Mode` in `Drone` with
4 dynamic classes, `Alert` in `WeatherAssessmentUnit` with 3), 3 coherence constraints on `Drone`.

## 7. Open points for ratification

1. Viewpoint as a partition of its class (proposed) or as a free container inside the class box.
2. The property string with both tokens always (proposed) or only the tokens that differ from the defaults.
3. The creation mark: the filled dot (proposed) or the keyword `«creation»`.
4. Preconditions hidden in the diagram (proposed) or shown after the signature.
5. The coherence constraint as a plain rectangle (proposed): the shape registry has no note shape (`rect`, `rounded`,
   `ellipse`, `circle`, `diamond`, `stadium`, `hexagon`, `parallelogram`, `cylinder`, `cloud`, `bar`).
