/**
 * dcn-crossing-fixture (P-2026-11-28-1655, P-2026-11-28-2025): the second DCN example, a traffic-light intersection, built in the real app on
 * its own dev server like dcn-drone-fixture, whose generic parts it copies (the DCN metamodel tables and builder, the
 * object record with featureSources, the dcn roles under the «Dynamic classification» profile, the UML object viewpoint,
 * the «DCN class diagram» viewpoint over the imported `CLASS_VIEWS`, the exports). The drone fixture is not touched.
 *
 * Spec: docs/spec/claude_spec_2026-11-28_dcn_traffic_light_example.md §2-§5 as amended by §7; discovery
 * docs/discovery/discovery_2026-11-28_dcn_crossing_example.md (the bench of P-2026-11-28-1510, M8 = the texts below).
 * Model:
 *   - `Intersection` with `night : Boolean = false`, the class-owned ends `ns`, `ew : TrafficLight [1]` and static
 *     `toggleNight()` (§7.6, no precondition, body `self.night := not self.night`);
 *   - `TrafficLight` with `color : Color = R`, `timer : Integer [0..10] = 0`, `queue : Integer [0..9] = 0`,
 *     `fault : Boolean = false`, the class-owned ends `intersection : Intersection [1]` and `opposite : TrafficLight [1]`
 *     (self-association, §7.3); static `arrive()` (pre `self.queue < 9`, empty body) and `switch()` (pre `false`, §7.2);
 *     static `breakDown()` and `repair()` (§7.6, no precondition, bodies `self.fault := true` / `false`);
 *   - Aspect {complete, disjoint}: Red (creation), Green (monitor `drive`), Yellow (monitor `clear`), each redefining
 *     `switch()` and `arrive()` (§7.1); Mode {complete, disjoint}: Normal, Flashing; Demand {incomplete, disjoint}: Congested;
 *   - the coherence constraints φ1 exclusiveGreen (Intersection), ψ1 shortYellow, ψ2 servedQueue, ψ3 flashingEndsGreen
 *     (TrafficLight).
 * Object level: `x1 : Intersection`, `ns`, `ew : TrafficLight`, made by S2 `instantiate` (the defaults: both red, timers
 * and queues 0, `fault` and `night` false), the links as InstanceValues (`createInstance`), then «Sync slots».
 * Checks as in the drone fixture: parse, bindings, roles, coherence read back, featureClosure, conformance, dcn
 * well-formedness, the DCN class diagram laid out (CV-1..4), the object diagram in the UML object viewpoint (O-1..8).
 * With GV_SAVE set the project is exported as dcn-crossing.jjodel (class level) and dcn-crossing-objects.jjodel (with the
 * object level); dcn-crossing-probe.ts judges both.
 *
 * Run:  GV_SAVE=~/jjodel-demo-exports/dcn node frontend/scripts/lane-run.mjs probe ~/jjodel-w-crossing \
 *         frontend/scripts/probe/dcn-crossing-fixture.ts --port 3187 --id P-2026-11-28-2025
 * Env:  DCN_OUT   output directory of screenshots and measures (default /tmp/P-2026-11-28-1655-crossing)
 *       DCN_CROPS directory of the object-diagram screenshot (default ~/.jjodel-lanes/P-2026-11-28-2025/crops)
 *       GV_SAVE   opt-in: the directory the project is exported to (bpmn-lanes-fixture `saveScene`)
 */
import { chromium, type Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { setTheme, SETTLE_MS } from '../smoke/states.ts';

const URL = (process.env.PROBE_URL || 'http://localhost:3187/').replace(/\/$/, '');
if (/:(3000|3001|3003|3005)$/.test(URL)) throw new Error('never 3000, 3001, 3003 or 3005');
const OUT = (process.env.DCN_OUT || '/tmp/P-2026-11-28-1655-crossing').replace(/\/$/, '');
mkdirSync(OUT, { recursive: true });
const CROPS = (process.env.DCN_CROPS || `${homedir()}/.jjodel-lanes/P-2026-11-28-2025/crops`).replace(/\/$/, '');
// The BPMN fixture's `shoot` writes into its GV_OUT: set before it is loaded, so the screenshots land here.
process.env.GV_OUT = OUT;
const { buildLinks, buildMetamodel, buildModelShell, buildObjects, buildViewpoint, createProject, ev, openPage, pickAbstractSyntax, pickViewpoint, saveScene, shoot } = await import('./bpmn-lanes-fixture.ts');
// R-DCN-38: `CLASS_VIEWS` is imported, not copied (discovery_2026-11-27_dcn_class_viewpoint.md §4). After the BPMN module,
// so the GV_OUT it read stays this fixture's; the UML module writes its own output folder at load, pointed here.
process.env.UML_OUT = OUT;
const { CLASS_VIEWS } = await import('./uml-class-object-fixture.ts');

const PROJECT = 'DCN crossing';
const EXPORT_FILE = 'dcn-crossing.jjodel';
const EXPORT_OBJECTS_FILE = 'dcn-crossing-objects.jjodel';

let pass = 0; let fail = 0;
const check = (name: string, ok: boolean, detail: unknown) => {
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${JSON.stringify(detail).slice(0, 1500)}`);
    if (ok) pass++; else fail++;
};
const meas = (name: string, v: unknown) => console.log(`MEAS  ${name}  ${JSON.stringify(v).slice(0, 3000)}`);

// ── The metamodel: UML (copied from uml-class-object-fixture), then DCN (spec §3) ──────────────────────────────────

/** [class, abstract, supertypes]. */
const UML_CLASSES: Array<[string, boolean, string[]]> = [
    ['NamedElement', true, []], ['PackageableElement', true, ['NamedElement']], ['Package', false, ['PackageableElement']],
    ['Type', true, ['PackageableElement']], ['Classifier', true, ['Type']], ['Class', false, ['Classifier']],
    ['DataType', false, ['Classifier']], ['PrimitiveType', false, ['DataType']], ['Enumeration', false, ['DataType']],
    ['Association', false, ['Classifier']], ['Generalization', false, []],
    ['TypedElement', true, ['NamedElement']], ['MultiplicityElement', true, []],
    ['Property', false, ['TypedElement', 'MultiplicityElement']], ['Operation', false, ['NamedElement']],
    ['Parameter', false, ['TypedElement', 'MultiplicityElement']],
    ['InstanceSpecification', false, ['PackageableElement']], ['EnumerationLiteral', false, ['InstanceSpecification']],
    ['Slot', false, []], ['ValueSpecification', true, ['TypedElement']],
    ['LiteralInteger', false, ['ValueSpecification']], ['LiteralString', false, ['ValueSpecification']],
    ['LiteralBoolean', false, ['ValueSpecification']], ['LiteralNull', false, ['ValueSpecification']],
    ['InstanceValue', false, ['ValueSpecification']],
];
const DCN_CLASSES: Array<[string, boolean, string[]]> = [
    ['StaticClass', false, ['Class']], ['Viewpoint', false, ['NamedElement']],
    // R-DCN-10: a feature source, not a Classifier.
    ['DynamicClass', false, ['NamedElement']], ['Monitor', false, ['NamedElement']],
    ['CoherenceConstraint', false, ['NamedElement']], ['TrajectoryPattern', true, []],
    ['BoundedPersistence', false, ['TrajectoryPattern']], ['BoundedResponse', false, ['TrajectoryPattern']],
];

/** [owner, reference, type, containment, many, lower, upper]. */
const UML_REFS: Array<[string, string, string, boolean, boolean, number, number]> = [
    ['Package', 'packagedElements', 'PackageableElement', true, true, 0, -1],
    ['Classifier', 'generalizations', 'Generalization', true, true, 0, -1],
    ['Class', 'ownedAttributes', 'Property', true, true, 0, -1],
    ['Class', 'ownedOperations', 'Operation', true, true, 0, -1],
    ['Enumeration', 'ownedLiterals', 'EnumerationLiteral', true, true, 0, -1],
    ['Association', 'memberEnds', 'Property', false, true, 2, 2],
    ['Association', 'ownedEnds', 'Property', true, true, 0, -1],
    ['Generalization', 'specific', 'Classifier', false, false, 1, 1],
    ['Generalization', 'general', 'Classifier', false, false, 1, 1],
    ['TypedElement', 'type', 'Type', false, false, 0, 1],
    ['Property', 'association', 'Association', false, false, 0, 1],
    ['Operation', 'ownedParameters', 'Parameter', true, true, 0, -1],
    ['Operation', 'type', 'Type', false, false, 0, 1],
    ['InstanceSpecification', 'classifier', 'Classifier', false, false, 1, 1],
    ['InstanceSpecification', 'slots', 'Slot', true, true, 0, -1],
    ['Slot', 'definingFeature', 'Property', false, false, 1, 1],
    ['Slot', 'values', 'ValueSpecification', true, true, 0, -1],
    ['InstanceValue', 'instance', 'InstanceSpecification', false, false, 1, 1],
];
const DCN_REFS: Array<[string, string, string, boolean, boolean, number, number]> = [
    ['StaticClass', 'viewpoints', 'Viewpoint', true, true, 0, -1],
    ['Viewpoint', 'classes', 'DynamicClass', true, true, 1, -1],
    ['DynamicClass', 'attributes', 'Property', true, true, 0, -1],
    ['DynamicClass', 'operations', 'Operation', true, true, 0, -1],
    ['DynamicClass', 'monitors', 'Monitor', true, true, 0, -1],
    ['Operation', 'redefines', 'Operation', false, false, 0, 1],
    ['CoherenceConstraint', 'context', 'StaticClass', false, false, 1, 1],
    ['CoherenceConstraint', 'pattern', 'TrajectoryPattern', true, false, 0, 1],
];
const ENUMS: Array<[string, string[]]> = [
    ['VisibilityKind', ['public', 'private', 'protected', 'package']],
    ['AggregationKind', ['none', 'shared', 'composite']],
];
/** [owner, attribute, type (Ecore primitive, core type or enumeration), lower, upper, default]. */
const UML_ATTRS: Array<[string, string, string, number, number, number | boolean | null]> = [
    ['NamedElement', 'name', 'EString', 1, 1, null],
    ['Classifier', 'isAbstract', 'EBoolean', 1, 1, null],
    ['MultiplicityElement', 'lower', 'EInt', 1, 1, 1], ['MultiplicityElement', 'upper', 'EInt', 1, 1, 1],
    ['Property', 'visibility', 'VisibilityKind', 1, 1, null], ['Property', 'aggregation', 'AggregationKind', 1, 1, null],
    ['Property', 'isDerived', 'EBoolean', 1, 1, null], ['Property', 'defaultValue', 'EString', 0, 1, null],
    ['Operation', 'visibility', 'VisibilityKind', 1, 1, null],
    ['LiteralInteger', 'value', 'EInt', 1, 1, null], ['LiteralString', 'value', 'EString', 1, 1, null],
    ['LiteralBoolean', 'value', 'EBoolean', 1, 1, null],
];
const DCN_ATTRS: Array<[string, string, string, number, number, number | boolean | null]> = [
    ['StaticClass', 'isSingleton', 'EBoolean', 1, 1, false],
    ['Viewpoint', 'isOverlapping', 'EBoolean', 1, 1, false], ['Viewpoint', 'isComplete', 'EBoolean', 1, 1, true],
    ['DynamicClass', 'invariant', 'Expression', 1, 1, null], ['DynamicClass', 'isCreation', 'EBoolean', 1, 1, false],
    ['Operation', 'pre', 'Expression', 0, 1, null], ['Operation', 'body', 'Action', 0, -1, null],
    ['Monitor', 'body', 'Action', 0, -1, null],
    // R-DCN-13: two optional integer bounds, named apart from the multiplicity lower/upper.
    ['Property', 'rangeMin', 'EInt', 0, 1, null], ['Property', 'rangeMax', 'EInt', 0, 1, null],
    ['CoherenceConstraint', 'pointwise', 'Expression', 0, 1, null],
    ['BoundedPersistence', 'condition', 'Expression', 1, 1, null], ['BoundedPersistence', 'k', 'EInt', 1, 1, null],
    ['BoundedResponse', 'trigger', 'Expression', 1, 1, null], ['BoundedResponse', 'response', 'Expression', 1, 1, null],
    ['BoundedResponse', 'k', 'EInt', 1, 1, null],
];
const TYPE_PTR: Record<string, string> = {
    EString: 'Pointer_ESTRING', EInt: 'Pointer_EINT', EBoolean: 'Pointer_EBOOLEAN', Expression: 'Pointer_EXPRESSION', Action: 'Pointer_ACTION',
};
const CLASSES = [...UML_CLASSES, ...DCN_CLASSES];
const REFS = [...UML_REFS, ...DCN_REFS];
const ATTRS = [...UML_ATTRS, ...DCN_ATTRS];

/** uml-class-object-fixture `buildUmlMetamodel` over the joined tables; the types of the new attributes read back. */
async function buildDcnMetamodel(page: Page) {
    const classes = await buildMetamodel(page, CLASSES, REFS.map(([o, r, t, c, m]): [string, string, string, boolean, boolean] => [o, r, t, c, m]), 'NamedElement');
    const pkgJs = `const pkg = w.LProject.getProject().metamodels[0].packages[0]; const cls = (n) => pkg.classes.find((c) => c.name === n);
        const en = (n) => pkg.enumerators.find((e) => e.name === n);`;
    await ev(page, `const mm = w.LProject.getProject().metamodels[0]; mm.name = 'DCN'; mm.packages[0].name = 'DCN'; return 1;`);
    for (const [name, lits] of ENUMS) {
        await ev(page, `${pkgJs} const e = pkg.addEnumerator(a[0]); for (const l of a[1]) e.addLiteral(l); return 1;`, [name, lits], 600);
    }
    const attrs: Record<string, unknown> = {};
    for (const [owner, name, type, lower, upper, dflt] of ATTRS) {
        if (name !== 'name') await ev(page, `${pkgJs} const t = a.ptr || en(a.type).id; cls(a.owner).addAttribute(a.name, t); return 1;`,
            { owner, name, type, ptr: TYPE_PTR[type] ?? null });
        attrs[`${owner}.${name}`] = await ev(page, `${pkgJs} const idl = w.store.getState().idlookup;
            const at = cls(a.owner).attributes.find((x) => x.name === a.name);
            at.lowerBound = a.lower; at.upperBound = a.upper;
            let d = 'none'; if (a.dflt !== null) { try { at.defaultValue = a.dflt; d = 'ok'; } catch (e) { d = String(e && e.message || e); } }
            return { type: at.type?.name, typeId: idl[at.id].type, d };`, { owner, name, lower, upper, dflt });
    }
    for (const [owner, ref, , , , lower, upper] of REFS) {
        await ev(page, `${pkgJs} const r = cls(a[0]).references.find((x) => x.name === a[1]); r.lowerBound = a[2]; r.upperBound = a[3]; return 1;`,
            [owner, ref, lower, upper], 250);
    }
    const bounds = await ev<string[]>(page, `const idl = w.store.getState().idlookup; const pkg = w.LProject.getProject().metamodels[0].packages[0];
        return pkg.classes.flatMap((c) => [...c.attributes, ...c.references].map((f) => c.name + '.' + f.name + ' ' + idl[f.id].lowerBound + '..' + idl[f.id].upperBound
            + ' : ' + (f.type?.name ?? '?') + (idl[f.id].composition ? ' contains' : '')));`);
    return { classes, attrs, bounds };
}

// ── The crossing class level (spec §2-§4 as amended by §7) ────────────────────────────────────────────────────────

type Vis = 'public' | 'private' | 'protected' | 'package';
interface EnumValue { enum: string; lit: string }
type AttrValue = string | number | boolean | EnumValue | string[];
const V = (lit: Vis): EnumValue => ({ enum: 'VisibilityKind', lit });
const AGG = (lit: string): EnumValue => ({ enum: 'AggregationKind', lit });

/** [attribute, type, range, default (Property.defaultValue, a text)]. */
type DynAttr = [string, string, [number, number]?, string?];
/** An operation: its name, its precondition, its body, the static operation it redefines (`op_<Static>_<name>`). */
interface OpSpec { name: string; pre?: string; body: string[]; redefines?: string }
interface DynSpec { key: string; inv: string; creation?: boolean; attrs?: DynAttr[]; ops?: OpSpec[]; monitors?: Array<[string, string[]]> }
interface VpSpec { key: string; overlapping: boolean; complete: boolean; classes: DynSpec[] }
interface StaticSpec { key: string; abstract?: boolean; singleton?: boolean; general?: string; attrs: DynAttr[]; ops?: OpSpec[]; viewpoints?: VpSpec[] }

/** §7.4 and §7.5: every feature through `self.`, the colors as string literals; the decrements guarded (§7, last line). */
const DEC = (f: string) => `self.${f} := if self.${f} > 0 then self.${f} - 1 else 0`;
const ARRIVE: OpSpec = { name: 'arrive', pre: 'self.queue < 9', body: ['self.queue := self.queue + 1'], redefines: 'op_TrafficLight_arrive' };
/** Red.switch: the static `timer == 0` of §2, the opposite light red by attribute (§7.3), not flashing (§3). */
const RED_SWITCH_PRE = "self.timer == 0 and self.opposite.color == 'R' and not self.in(Mode::Flashing)";
function staticClasses(redSwitchPre = RED_SWITCH_PRE): StaticSpec[] {
    return [
        // §7.6: night is an event of the intersection, no precondition; no viewpoint writes `night` (W6).
        { key: 'Intersection', attrs: [['night', 'Boolean', undefined, 'false']], ops: [{ name: 'toggleNight', body: ['self.night := not self.night'] }] },
        { key: 'TrafficLight',
            attrs: [['color', 'Color', undefined, 'R'], ['timer', 'Integer', [0, 10], '0'], ['queue', 'Integer', [0, 9], '0'], ['fault', 'Boolean', undefined, 'false']],
            // §7.1: the static arrive keeps an empty body; §7.2: the static switch is never enabled on its own.
            // §7.6: fault is an event, breakDown and repair with no precondition; no viewpoint writes `fault` (W6).
            ops: [{ name: 'arrive', pre: 'self.queue < 9', body: [] }, { name: 'switch', pre: 'false', body: [] },
                { name: 'breakDown', body: ['self.fault := true'] }, { name: 'repair', body: ['self.fault := false'] }],
            viewpoints: [
                { key: 'Aspect', overlapping: false, complete: true, classes: [
                    { key: 'Red', inv: "self.color == 'R'", creation: true, ops: [
                        { name: 'switch', pre: redSwitchPre, body: ["self.color := 'G'", 'self.timer := 10'], redefines: 'op_TrafficLight_switch' }, ARRIVE] },
                    { key: 'Green', inv: "self.color == 'G'", ops: [
                        { name: 'switch', pre: 'self.timer == 0 or self.in(Mode::Flashing)', body: ["self.color := 'Y'", 'self.timer := 3'], redefines: 'op_TrafficLight_switch' }, ARRIVE],
                        monitors: [['drive', [DEC('timer'), DEC('queue')]]] },
                    { key: 'Yellow', inv: "self.color == 'Y'", ops: [
                        { name: 'switch', pre: 'self.timer == 0', body: ["self.color := 'R'"], redefines: 'op_TrafficLight_switch' }, ARRIVE],
                        monitors: [['clear', [DEC('timer')]]] },
                ] },
                { key: 'Mode', overlapping: false, complete: true, classes: [
                    { key: 'Normal', inv: 'not self.fault and not self.intersection.night' },
                    { key: 'Flashing', inv: 'self.fault or self.intersection.night' },
                ] },
                { key: 'Demand', overlapping: false, complete: false, classes: [{ key: 'Congested', inv: 'self.queue > 5' }] },
            ] },
    ];
}
const PRIMITIVES = ['String', 'Integer', 'Boolean'];
const COLOR = { key: 'Color', literals: ['R', 'G', 'Y'] };
/** [association, [end name, type, lower, upper, aggregation, owner] x 2]. R-DCN-24: a navigable end is owned by the class
 *  at the other end (`Class.ownedAttributes`, with `Property.association`); the other end stays in `Association.ownedEnds`. */
type EndOwner = 'class' | 'association';
const ASSOCS: Array<[string, Array<[string, string, number, number, string, EndOwner]>]> = [
    ['NS', [['nsOf', 'Intersection', 0, 1, 'none', 'association'], ['ns', 'TrafficLight', 1, 1, 'none', 'class']]],
    ['EW', [['ewOf', 'Intersection', 0, 1, 'none', 'association'], ['ew', 'TrafficLight', 1, 1, 'none', 'class']]],
    ['Control', [['lights', 'TrafficLight', 0, -1, 'none', 'association'], ['intersection', 'Intersection', 1, 1, 'none', 'class']]],
    // §7.3: the self-association; its class-owned end `opposite`, the other end association-owned.
    ['Opposite', [['oppositeOf', 'TrafficLight', 0, 1, 'none', 'association'], ['opposite', 'TrafficLight', 1, 1, 'none', 'class']]],
];

/** A coherence constraint of the class level (R-DCN-28) with its context: φ, or a pattern it contains. */
interface CoherenceSpec {
    key: string; context: string;
    pointwise?: string;
    pattern?: { cls: 'BoundedPersistence'; condition: string; k: number } | { cls: 'BoundedResponse'; trigger: string; response: string; k: number };
}
/** §4 as amended by §7.3: φ1 reads the colors by attribute. */
const COHERENCE: CoherenceSpec[] = [
    { key: 'exclusiveGreen', context: 'Intersection', pointwise: "not (self.ns.color == 'G' and self.ew.color == 'G')" },
    { key: 'shortYellow', context: 'TrafficLight', pattern: { cls: 'BoundedPersistence', condition: 'self.in(Aspect::Yellow)', k: 4 } },
    { key: 'servedQueue', context: 'TrafficLight', pattern: { cls: 'BoundedResponse', trigger: 'self.in(Demand::Congested)', response: 'self.in(Aspect::Green)', k: 20 } },
    { key: 'flashingEndsGreen', context: 'TrafficLight', pattern: { cls: 'BoundedResponse', trigger: 'self.in(Mode::Flashing)', response: 'not self.in(Aspect::Green)', k: 2 } },
];

interface ModelPlan {
    objects: Array<[string, string, string, number, number, null]>;
    containment: Array<[string, string, string]>;
    references: Array<[string, string, string]>;
    attrs: Array<[string, Array<[string, AttrValue]>]>;
}

function modelPlan(statics: StaticSpec[], coherence: CoherenceSpec[]): ModelPlan {
    const objects: ModelPlan['objects'] = [];
    const containment: ModelPlan['containment'] = [];
    const references: ModelPlan['references'] = [];
    const attrs: ModelPlan['attrs'] = [];
    let n = 0;
    const add = (key: string, cls: string, name: string) => { const i = n++; objects.push([key, cls, name, 60 + (i % 10) * 300, 60 + Math.floor(i / 10) * 220, null]); };
    const prop = (key: string, name: string, type: string, vis: Vis, lower: number, upper: number, agg: string, range?: [number, number], dflt?: string) => {
        add(key, 'Property', name);
        references.push([key, 'type', type]);
        attrs.push([key, [['visibility', V(vis)], ['aggregation', AGG(agg)], ['isDerived', false], ['lower', lower], ['upper', upper],
            ...(range ? [['rangeMin', range[0]], ['rangeMax', range[1]]] as Array<[string, AttrValue]> : []),
            ...(dflt !== undefined ? [['defaultValue', dflt]] as Array<[string, AttrValue]> : [])]]);
    };
    const op = (owner: string, ref: string, key: string, o: OpSpec) => {
        add(key, 'Operation', o.name);
        containment.push([owner, ref, key]);
        attrs.push([key, [['visibility', V('public')], ['body', o.body], ...(o.pre !== undefined ? [['pre', o.pre]] as Array<[string, AttrValue]> : [])]]);
        if (o.redefines) references.push([key, 'redefines', o.redefines]);
    };
    add('pkg', 'Package', 'CrossingModel');
    const packaged: string[] = [];
    for (const p of PRIMITIVES) { add(p, 'PrimitiveType', p); attrs.push([p, [['isAbstract', false]]]); packaged.push(p); }
    add(COLOR.key, 'Enumeration', COLOR.key); attrs.push([COLOR.key, [['isAbstract', false]]]); packaged.push(COLOR.key);
    for (const l of COLOR.literals) {
        add(`lit_${l}`, 'EnumerationLiteral', l);
        containment.push([COLOR.key, 'ownedLiterals', `lit_${l}`]);
        references.push([`lit_${l}`, 'classifier', COLOR.key]);
    }
    for (const c of statics) {
        add(c.key, 'StaticClass', c.key); packaged.push(c.key);
        attrs.push([c.key, [['isAbstract', !!c.abstract], ['isSingleton', !!c.singleton]]]);
        for (const [a, type, range, dflt] of c.attrs) {
            prop(`p_${c.key}_${a}`, a, type, 'public', 1, 1, 'none', range, dflt);
            containment.push([c.key, 'ownedAttributes', `p_${c.key}_${a}`]);
        }
        for (const o of c.ops ?? []) op(c.key, 'ownedOperations', `op_${c.key}_${o.name}`, o);
    }
    // The viewpoints after every static operation, so a redefinition's target exists before its reference is set.
    for (const c of statics) for (const vp of c.viewpoints ?? []) {
        add(vp.key, 'Viewpoint', vp.key);
        containment.push([c.key, 'viewpoints', vp.key]);
        attrs.push([vp.key, [['isOverlapping', vp.overlapping], ['isComplete', vp.complete]]]);
        for (const d of vp.classes) {
            add(d.key, 'DynamicClass', d.key);
            containment.push([vp.key, 'classes', d.key]);
            attrs.push([d.key, [['invariant', d.inv], ['isCreation', !!d.creation]]]);
            for (const [a, type, range, dflt] of d.attrs ?? []) {
                prop(`p_${d.key}_${a}`, a, type, 'public', 1, 1, 'none', range, dflt);
                containment.push([d.key, 'attributes', `p_${d.key}_${a}`]);
            }
            for (const o of d.ops ?? []) op(d.key, 'operations', `op_${d.key}_${o.name}`, o);
            for (const [m, body] of d.monitors ?? []) {
                add(`mon_${d.key}_${m}`, 'Monitor', m);
                containment.push([d.key, 'monitors', `mon_${d.key}_${m}`]);
                attrs.push([`mon_${d.key}_${m}`, [['body', body]]]);
            }
        }
    }
    for (const [a, ends] of ASSOCS) {
        add(a, 'Association', a); attrs.push([a, [['isAbstract', false]]]); packaged.push(a);
        for (const [en, type, lower, upper, agg, owner] of ends) {
            const ek = `end_${a}_${en}`;
            prop(ek, en, type, 'public', lower, upper, agg);
            // The class at the other end owns a class-owned end (R-DCN-24).
            const other = ends.find((e) => e[0] !== en)![1];
            containment.push(owner === 'class' ? [other, 'ownedAttributes', ek] : [a, 'ownedEnds', ek]);
            references.push([ek, 'association', a], [a, 'memberEnds', ek]);
        }
    }
    for (const p of packaged) containment.push(['pkg', 'packagedElements', p]);
    for (const cc of coherence) {
        add(cc.key, 'CoherenceConstraint', cc.key);
        references.push([cc.key, 'context', cc.context]);
        if (cc.pointwise !== undefined) attrs.push([cc.key, [['pointwise', cc.pointwise]]]);
        if (cc.pattern) {
            const { cls, ...vals } = cc.pattern;
            add(`pat_${cc.key}`, cls, `pat_${cc.key}`);
            containment.push([cc.key, 'pattern', `pat_${cc.key}`]);
            attrs.push([`pat_${cc.key}`, Object.entries(vals) as Array<[string, AttrValue]>]);
        }
    }
    return { objects, containment, references, attrs };
}
const SINGLE_REFS = new Set(REFS.filter((r) => !r[4]).map((r) => r[1]));

type Ids = Record<string, { obj: string; vertex: string }>;

async function setReferences(page: Page, ids: Ids, refs: Array<[string, string, string]>) {
    for (const [owner, ref, target] of refs) {
        await ev(page, `const c2j = await import('/src/components/editor-v2/sync/canvasToJjom.ts');
            c2j.syncSetReferenceValue(a[0], a[1], a[2], a[3]); return 1;`, [ids[owner].vertex, ref, ids[target].obj, SINGLE_REFS.has(ref) ? 'replace' : 'append'], 250);
    }
}

/** Attribute values through the L-API, one object per call; an enumeration value is its literal's id, a list is the whole list. */
async function setAttrs(page: Page, ids: Ids, attrs: ModelPlan['attrs']) {
    const errs: string[] = [];
    for (const [key, vals] of attrs) {
        const r = await ev<string[]>(page, `const pkg = w.LProject.getProject().metamodels[0].packages[0]; const errs = [];
            const o = w.LPointerTargetable.fromPointer(a.obj);
            for (const [f, v] of a.vals) {
                try {
                    if (Array.isArray(v)) { o['$' + f].values = v; continue; }
                    const val = v && typeof v === 'object' ? pkg.enumerators.find((e) => e.name === v.enum).literals.find((l) => l.name === v.lit).id : v;
                    o['$' + f].values = [val];
                } catch (e) { errs.push(a.key + '.' + f + ': ' + (e && e.message || e)); }
            }
            return errs;`, { obj: ids[key].obj, key, vals }, 150);
        errs.push(...r);
    }
    return errs;
}

// ── Reads over the store ─────────────────────────────────────────────────────────────────────────────────────────

/** In the page: `idl`, `slot(o, featureName)` (the DValue of the feature, by name), and `view`, an OntoReadView over the
 *  raw idlookup (this branch has no store adapter: the R-OI one, instantiate.ts, lives on oi-s3b). */
const VIEW_JS = `const idl = w.store.getState().idlookup;
    const slot = (o, n) => { const d = idl[o]; for (const vid of (d && d.features) || []) { const v = idl[vid]; if (v && idl[v.instanceof] && idl[v.instanceof].name === n) return v; } return null; };
    const byId = (o, f) => { const d = idl[o]; for (const vid of (d && d.features) || []) { const v = idl[vid]; if (v && v.instanceof === f) return v; } return null; };
    const view = {
        metaclassOf: (o) => (idl[o] ? idl[o].instanceof : undefined),
        referenceTargets: (o, r) => { const v = byId(o, r); return v ? (v.values || []).filter((x) => typeof x === 'string' && x !== '') : []; },
        attributeValue: (o, at) => { const v = byId(o, at); return v ? (v.values || [])[0] : undefined; },
        ownerOf: (f) => (idl[f] ? idl[f].father : undefined),
        conformsTo: (c, s) => { const seen = new Set(); const st = [c]; while (st.length) { const x = st.pop(); if (x === s) return true;
            if (!x || seen.has(x)) continue; seen.add(x); st.push(...((idl[x] && idl[x].extends) || [])); } return false; },
    };`;

/** The M2 ids of the metamodel's features and classes, by `Class.feature` and `Class`. */
async function m2Ids(page: Page, mmId: string) {
    return ev<{ cls: Record<string, string>; f: Record<string, string> }>(page, `const idl = w.store.getState().idlookup;
        const sk = (await import('/src/components/editor-v2/sim/metamodelSketch.ts')).sketchOfMetamodel(idl, a);
        const cls = {}; for (const c of sk.classes) cls[c.name] = c.id;
        const f = {}; for (const x of [...sk.attributes, ...sk.references]) f[idl[x.owner].name + '.' + x.name] = x.id;
        return { cls, f };`, mmId, 0);
}

async function parseAll(page: Page, exprs: Record<string, string>, actions: Record<string, string>) {
    return ev<Record<string, { ok: boolean; err: string | null }>>(page, `const p = await import('/src/jjel/parser/parser.ts'); const out = {};
        const fmt = (e) => (e && e[0] ? e[0].line + ':' + e[0].column + ' ' + e[0].message : null);
        for (const [k, t] of Object.entries(a.exprs)) { const r = p.parseExpressionStrict(t); out['expr ' + k] = { ok: r.expression !== null && r.errors.length === 0, err: fmt(r.errors) }; }
        for (const [k, t] of Object.entries(a.actions)) { const r = p.parseAction(t); out['action ' + k] = { ok: r.action !== null && r.errors.length === 0, err: fmt(r.errors) }; }
        return out;`, { exprs, actions }, 0);
}

/** The registry entries of `kind` owned by the model, and those not resolved (`window._jjNodeProblems`, the id map). */
const REGISTRY_JS = `const reg = await import('/src/components/editor-v2/problems/registry.ts');
    const owned = (kind, model) => { const ids = reg.getProblemIdsOwnedBy(kind, model); const g = w._jjNodeProblems;
        const readable = !!(g && typeof g.get === 'function');
        const active = ids.filter((id) => { const p = readable ? g.get(id) : null; return !p || p.resolvedAt === undefined; })
            .map((id) => { const p = readable ? g.get(id) : null; return p ? { id, severity: p.severity, title: p.title, description: p.description } : { id }; });
        return { owned: ids.length, readable, active }; };`;

/** The canvas of the active tab (bpmn-lanes-fixture `ACTIVE`). */
const ACTIVE_PANE = '.dock-tabpane-active .react-flow';

/**
 * The object level on a grid of its own below the class level: one column per instance (at its own top when given), its slots under it, the values
 * of each slot to its right, past the slot's chips. S2 places the instance (`placeAt`) and leaves its slots and values where the create put
 * them, over the class level. The writes are S2's (`resolveVertexLayoutWrite` under the layout in force, one
 * TRANSACTION of SetFieldAction only, rule 12). Returns the objects laid out and the vertices of the first and last cell.
 */
async function layoutObjectLevel(page: Page, columns: Array<[string, number, number?]>, y0: number, withSlots = true) {
    return ev<{ objects: string[]; vertices: number; first: string | null; last: string | null }>(page, `
        const j = await import('/src/joiner/index.ts');
        const lk = await import('/src/components/editor-v2/viewpoint/layout/vertexLayoutAdapter.ts');
        const lay = await import('/src/components/editor-v2/viewpoint/layout/vertexLayout.ts');
        const st = w.store.getState(); const idl = st.idlookup; const key = lk.getLayoutKeyOf(st);
        const vOf = (o) => Object.keys(idl).filter((id) => idl[id] && idl[id].model === o && /Vertex/.test(String(idl[id].className)));
        const fv = (o, n) => { for (const vid of (idl[o] && idl[o].features) || []) { const v = idl[vid]; if (v && idl[v.instanceof] && idl[v.instanceof].name === n) return (v.values || []).filter((x) => typeof x === 'string' && idl[x]); } return []; };
        const pos = [];
        for (const [obj, x, top] of a.columns) { const y0 = top ?? a.y0;
            pos.push([obj, x, y0]);
            if (a.withSlots) fv(obj, 'slots').forEach((sl, i) => { const y = y0 + 300 + i * 170; pos.push([sl, x, y]);
                const vs = fv(sl, 'values'); const vx = x + 330 + Math.max(0, vs.length - 1) * 150;
                vs.forEach((v, k) => pos.push([v, vx, y + k * 170])); });
        }
        let n = 0;
        j.TRANSACTION('fixture: object level layout', () => {
            for (const [o, x, y] of pos) for (const vid of vOf(o)) {
                n++; const wr = lay.resolveVertexLayoutWrite(idl[vid], { x, y }, key);
                if (wr.target === 'dictionary') { j.SetFieldAction.new(vid, 'layoutByViewpoint', { [wr.vpId]: wr.record }, '+=', false); continue; }
                for (const [k, v] of Object.entries(wr.patch)) j.SetFieldAction.new(vid, k, v, undefined, false);
            }
        });
        const far = pos.reduce((m, p) => (p[1] + p[2] > m[1] + m[2] ? p : m), pos[0]);
        return { objects: pos.map((p) => p[0]), vertices: n, first: vOf(pos[0][0])[0] ?? null, last: vOf(far[0])[0] ?? null };`,
        { columns, y0, withSlots }, 1500);
}

/**
 * The object level shot in a 2560x1600 page: zoomed out with the toolbar until it fits, brought into React Flow's own
 * view by the tree's reveal (`SELECT_NODE`: the far cell, then the first, so every node of it is mounted, the canvas
 * rendering only the visible ones), then the picture framed on its drawn nodes (as `shoot` frames every node).
 */
async function shootObjects(page: Page, objectIds: string[], path: string, modelId: string, reveal: Array<string | null>, atFrame?: () => Promise<void>) {
    const hide = page.locator('button[aria-label="Hide the side panel"]:visible');
    if (await hide.count()) { await hide.first().click(); await page.waitForTimeout(900); }
    const size0 = page.viewportSize();
    await page.setViewportSize({ width: 2560, height: 1600 });
    await page.waitForTimeout(1200);
    const scale = () => page.evaluate((root) => {
        const vp = document.querySelector(`${root} .react-flow__viewport`) as HTMLElement | null;
        const m = vp?.style.transform.match(/scale\(([\d.]+)\)/); return m ? +m[1] : 1;
    }, ACTIVE_PANE);
    const zoomOut = page.locator('button[title="Zoom out"]:visible');
    for (let i = 0; i < 12 && (await scale()) > 0.6 && (await zoomOut.count()); i++) { await zoomOut.first().click(); await page.waitForTimeout(500); }
    for (const vid of reveal) {
        if (!vid) continue;
        await ev(page, `const r = await import('/src/events/registry.ts');
            w.dispatchEvent(new CustomEvent(r.JjodelEvents.SELECT_NODE, { detail: { nodeId: a.vid, modelId: a.model } })); return 1;`, { vid, model: modelId }, 900);
    }
    meas('object diagram zoom before framing', await scale());
    const framed = await page.evaluate(([ids, root]) => {
        const w = window as any; const idl = w.store.getState().idlookup; const want = new Set(ids);
        for (const id of Object.keys(idl)) { const r = idl[id]; if (r && want.has(r.model) && /Vertex/.test(String(r.className))) want.add(id); }
        const pane = document.querySelector(root) as HTMLElement | null;
        const vp = pane?.querySelector('.react-flow__viewport') as HTMLElement | null;
        if (!pane || !vp) return { nodes: 0 };
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, n = 0;
        for (const el of Array.from(pane.querySelectorAll('.react-flow__node')) as HTMLElement[]) {
            if (!want.has(el.getAttribute('data-id') ?? '')) continue;
            const m = el.style.transform.match(/translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\)/);
            if (!m) continue;
            n++; x0 = Math.min(x0, +m[1]); y0 = Math.min(y0, +m[2]); x1 = Math.max(x1, +m[1] + el.offsetWidth); y1 = Math.max(y1, +m[2] + el.offsetHeight);
        }
        if (n === 0) return { nodes: 0 };
        const k = Math.min(1, (pane.clientWidth - 80) / (x1 - x0), (pane.clientHeight - 80) / (y1 - y0));
        vp.style.transform = `translate(${40 - x0 * k}px, ${40 - y0 * k}px) scale(${k})`;
        return { nodes: n, box: [x0, y0, x1, y1], k };
    }, [objectIds, ACTIVE_PANE] as const);
    meas('object diagram framed', framed);
    await page.waitForTimeout(400);
    await page.locator(ACTIVE_PANE).first().screenshot({ path });
    meas('screenshot', path);
    if (atFrame) await atFrame();
    if (size0) await page.setViewportSize(size0);
}

/**
 * A containment write of `syncCreateCompositionLink` is lost about once per build (P-2026-11-08-1939, ticket in its log entry). Each link
 * missing from its slot after the settle is written again, one MEAS line per loss, at most three rounds; then the slot gets the plan's order,
 * since a late write lands last. The edge is created only if the loss took it too: a second one would be drawn twice. Returns the losses.
 */
async function repairContainment(page: Page, ids: Record<string, { obj: string; vertex: string }>, containment: Array<[string, string, string]>) {
    await page.waitForTimeout(SETTLE_MS);
    const lost: Array<{ link: string; attempt: number; edges: number }> = [];
    const touched = new Set<string>();
    const pairs = containment.map(([o, f, t]) => [ids[o].obj, f, ids[t].obj]);
    for (let attempt = 1; attempt <= 3; attempt++) {
        const gone = await ev<number[]>(page, `${VIEW_JS}
            return a.map(([o, f, t], i) => { const v = slot(o, f); return v && (v.values || []).includes(t) ? -1 : i; }).filter((i) => i >= 0);`, pairs, 0);
        if (!gone.length) break;
        for (const i of gone) {
            const [o, f, t] = containment[i];
            const link = `${o}.${f}->${t}`;
            const edges = await ev<number>(page, `const idl = w.store.getState().idlookup;
                const edges = Object.keys(idl).filter((id) => idl[id] && /Edge/.test(String(idl[id].className)) && idl[id].start === a.pv && idl[id].end === a.cv).length;
                if (edges === 0) { const c2j = await import('/src/components/editor-v2/sync/canvasToJjom.ts'); c2j.syncCreateCompositionLink(a.pv, a.cv, a.f); }
                else { const r = w.LPointerTargetable.fromPointer(a.po)['$' + a.f]; r.values = [...(r.__raw.values || []).filter((v) => v != null && v !== ''), a.co]; }
                return edges;`, { pv: ids[o].vertex, cv: ids[t].vertex, po: ids[o].obj, co: ids[t].obj, f }, 700);
            meas('lost containment write', { link, attempt, edges });
            lost.push({ link, attempt, edges });
            touched.add(`${o}\n${f}`);
        }
        await page.waitForTimeout(SETTLE_MS);
    }
    for (const key of touched) {
        const [o, f] = key.split('\n');
        await ev(page, `const r = w.LPointerTargetable.fromPointer(a.po)['$' + a.f]; r.values = a.order; return 1;`,
            { po: ids[o].obj, f, order: containment.filter((c) => c[0] === o && c[1] === f).map((c) => ids[c[2]].obj) }, 700);
    }
    if (containment.length) {
        const [o, , t] = containment[0];
        meas('edge query control (edges of the first containment link)', await ev<number>(page, `const idl = w.store.getState().idlookup;
            return Object.keys(idl).filter((id) => idl[id] && /Edge/.test(String(idl[id].className)) && idl[id].start === a[0] && idl[id].end === a[1]).length;`, [ids[o].vertex, ids[t].vertex], 0));
    }
    return lost;
}

// ── The UML object diagram viewpoint (R-DCN-29), copied from uml-class-object-fixture: importing it sets GV_OUT ─────

const VP_OBJECT = 'UML object diagram';
const I = (prop: string) => ({ from: 'intrinsic', prop });
const P = (expr: string) => ({ from: 'path', expr });
const L = (text: string) => ({ from: 'literal', text });
const not = (arg: unknown) => ({ op: 'not', arg });
const exists = (path: string) => ({ op: 'exists', path });
const kind = (c: string, path?: string) => path ? { op: 'isKind', class: c, path } : { op: 'isKind', class: c };
const hidden = (cls: string): [string, Record<string, unknown>] =>
    [cls, { kind: 'vertex', metaclasses: [cls], label: `${cls} (not drawn)`, visible: false, priority: 5, shape: { form: 'rect' } }];
const BOX = { form: 'rect', fill: '#ffffff', border: { width: 1 }, cornerRadius: 0 };
const IS_LINK = exists('$classifier.value.$memberEnds.values[0]');
const slotHead = [P('$definingFeature.value.$name.value'), L(' = ')];
const OBJECT_VIEWS: Array<[string, Record<string, unknown>]> = [
    ['InstanceSpecification', { kind: 'vertex', metaclasses: ['InstanceSpecification'], label: 'Object', predicate: not(IS_LINK),
        shape: { ...BOX, labels: [
            { position: 'top', source: I('name'), style: { fontWeight: 'normal', underline: true } },
            { position: 'top', source: P('$classifier.value.$name.value'), style: { fontWeight: 'normal', underline: true } }] },
        fieldCompartments: [{ id: 'slots', title: 'Slots', separator: true, rowFormat: { segments: [{ kind: 'name' }] },
            source: { from: 'children', filter: kind('Slot') } }] }],
    ['InstanceSpecification', { kind: 'edge', metaclasses: ['InstanceSpecification'], label: 'Link', priority: 1, predicate: IS_LINK,
        edge: { source: '$slots.values[0].$values.values[0].$instance.value', target: '$slots.values[1].$values.values[0].$instance.value',
            line: { style: 'solid', width: 1 }, terminations: { sourceEnd: 'none', targetEnd: 'none' },
            labels: { center: P('$classifier.value.$name.value'),
                sourceEnd: { role: P('$slots.values[0].$definingFeature.value.$name.value') },
                targetEnd: { role: P('$slots.values[1].$definingFeature.value.$name.value') } } } }],
    ['Slot', { kind: 'row', metaclasses: ['Slot'], label: 'Slot (instance value)', priority: 1, predicate: exists('$values.values[0].$instance.value'),
        template: [...slotHead, P('$values.values[0].$instance.value.$name.value')] }],
    ['Slot', { kind: 'row', metaclasses: ['Slot'], label: 'Slot (null)', priority: 1, predicate: kind('LiteralNull', '$values.values[0]'),
        template: [...slotHead, L('null')] }],
    ['Slot', { kind: 'row', metaclasses: ['Slot'], label: 'Slot (literal)', template: [...slotHead, P('$values.values[0].$value.value')] }],
    ...['Package', 'Class', 'DataType', 'PrimitiveType', 'Enumeration', 'Association', 'Generalization', 'Property', 'Operation',
        'Parameter', 'EnumerationLiteral', 'Slot', 'LiteralInteger', 'LiteralString', 'LiteralBoolean', 'LiteralNull', 'InstanceValue',
        // The DCN metaclasses, which the UML fixture does not have.
        'StaticClass', 'Viewpoint', 'DynamicClass', 'Monitor', 'CoherenceConstraint', 'BoundedPersistence', 'BoundedResponse'].map(hidden),
];

// ── The DCN class diagram viewpoint (R-DCN-38..43), a superset of the UML class diagram ────────────────────────────
// Spec docs/spec/claude_spec_2026-11-27_dcn_concrete_syntax.md §3; mapping onto the IR measured in
// docs/discovery/discovery_2026-11-27_dcn_class_viewpoint.md §3. Shape before color: no fill or tint beyond CLASS_VIEWS.

const VP_DCN_CLASS = 'DCN class diagram';
const lit = (v: string | number | boolean) => typeof v === 'string' ? { kind: 'string', value: v } : typeof v === 'number' ? { kind: 'number', value: v } : { kind: 'boolean', value: v };
const eq = (path: string, v: string | number | boolean) => ({ op: 'eq', left: path, right: lit(v) });
const and = (...args: unknown[]) => ({ op: 'and', args });
const or = (...args: unknown[]) => ({ op: 'or', args });
const shown = (when: unknown) => ({ when, then: true, else: false });
const MONO = { fontFamily: 'mono' };
const PROPERTY_STRINGS: Array<[boolean, boolean, string]> = [[true, false, '{complete, disjoint}'], [true, true, '{complete, overlapping}'],
    [false, false, '{incomplete, disjoint}'], [false, true, '{incomplete, overlapping}']];
const DCN_INV_MAX_W = 480;
/**
 * P-2026-11-28-2025: the viewpoint frame's padding. The entry mark of a creation class (R-DCN-41) is drawn 40 px outside
 * its box (IRNodeContent.tsx ENTRY_W) and the frame boxes the children only (irFrame.ts), so 16 left it outside the frame.
 */
const VP_PAD = 52;
/** R-DCN-40, R-DCN-41: rounded r = 8, the `inv:` row in mono wrapped at 480 px (R-GV-20), the creation class with the entry dot. */
const dynamicClassView = (creation: boolean): [string, Record<string, unknown>] => ['DynamicClass', {
    kind: 'vertex', metaclasses: ['DynamicClass'], label: `DynamicClass${creation ? ' (creation)' : ''}`, priority: creation ? 1 : 0,
    ...(creation ? { predicate: eq('$isCreation.value', true) } : {}),
    shape: { form: 'rounded', fill: '#ffffff', border: { width: 1 }, cornerRadius: 8, ...(creation ? { entry: 'dot' } : {}),
        labels: [{ position: 'top', source: I('name'), style: { fontWeight: 'bold' } }] },
    fieldCompartments: [
        // No trailing space after `inv:`: a wrapped row already keeps a 4 px gap between its spans (irStyle.ts ROW_WRAP_CSS).
        { id: 'inv', title: 'Invariant', separator: true, rowFormat: { segments: [{ kind: 'literal', text: 'inv:' }, { kind: 'value', omitSelf: true }], style: { ...MONO, wrap: { maxWidth: DCN_INV_MAX_W } } },
            source: { from: 'attributes', exclude: ['name', 'isCreation'] } },
        // Only the first `children` compartment renders (discovery §3f): attributes, operations and monitors share one, in model order.
        { id: 'features', title: 'Features', separator: true, rowFormat: { segments: [{ kind: 'name' }] },
            source: { from: 'children', filter: or(kind('Property'), kind('Operation'), kind('Monitor')) } }],
}];
/** The visibility symbols of the UML rows (uml-class-object-fixture.ts `VIS`, not exported). */
const RANGE_VIS: Array<[string, string]> = [['public', '+'], ['private', '-'], ['protected', '#'], ['package', '~']];
// P-2026-11-28-1250 (R-GV-23): the range and ψ rows set `gap: 0`, so their spacing is the literals' own: `[0..100]`.
const rangeHead = [P('$name.value'), L(' : '), P('$type.value.$name.value'), L(' ['), P('$rangeMin.value'), L('..'), P('$rangeMax.value'), L(']')];
const DCN_CLASS_VIEWS: Array<[string, Record<string, unknown>]> = [
    ...CLASS_VIEWS,
    // R-DCN-44 (amends R-DCN-39): a static class is drawn by the inherited UML `Class` view. Each viewpoint is a container
    // of its own, outside the class, framing its dynamic classes, joined to its class by the `viewpoints` edge.
    ['Viewpoint', { kind: 'graphVertex', metaclasses: ['Viewpoint'], label: 'Viewpoint', resizable: true,
        shape: { ...BOX, labels: [
            { position: 'header', source: I('name'), style: { fontWeight: 'bold' } },
            ...PROPERTY_STRINGS.map(([c, o, t]) => ({ position: 'header', source: L(t), visible: shown(and(eq('$isComplete.value', c), eq('$isOverlapping.value', o))) }))] },
        containment: { children: '$classes.values', childFilter: kind('DynamicClass'), layout: { mode: 'free', frame: 'self', header: { side: 'n', size: 24 }, padding: VP_PAD },
            membership: { mode: 'forbid' }, edges: 'hide', collapsible: false } }],
    // R-DCN-44: the containment edge static class -> viewpoint, solid, no label, the hollow triangle with a bar at the class (its source).
    ['StaticClass', { kind: 'edge', metaclasses: ['StaticClass'], reference: 'viewpoints', label: 'Viewpoint of its static class',
        edge: { line: { style: 'solid', width: 1 }, terminations: { sourceEnd: 'hollowTriangleBar', targetEnd: 'none' } } }],
    dynamicClassView(false),
    dynamicClassView(true),
    ['Monitor', { kind: 'row', metaclasses: ['Monitor'], label: 'Monitor', template: [L('«monitor» '), P('$name.value')] }],
    // R-DCN-42: the redefinition replaces the whole operation row, so its parameters read `(...)`.
    ['Operation', { kind: 'row', metaclasses: ['Operation'], label: 'Operation (redefines)', priority: 3, predicate: exists('$redefines.value'),
        template: [P('$name.value'), L('(...) {redefines}')] }],
    // P-2026-11-28-0810: the range rows keep the visibility symbol of the UML rows; the two below stay for a property with none.
    ...RANGE_VIS.flatMap(([vis, sym]): Array<[string, Record<string, unknown>]> => [
        ['Property', { kind: 'row', metaclasses: ['Property'], label: `Property (${vis}, range, default)`, priority: 6, gap: 0,
            predicate: and(eq('$visibility.value', vis), exists('$rangeMin.value'), exists('$defaultValue.value')), template: [L(`${sym} `), ...rangeHead, L(' = '), P('$defaultValue.value')] }],
        ['Property', { kind: 'row', metaclasses: ['Property'], label: `Property (${vis}, range)`, priority: 5, gap: 0,
            predicate: and(eq('$visibility.value', vis), exists('$rangeMin.value')), template: [L(`${sym} `), ...rangeHead] }]]),
    ['Property', { kind: 'row', metaclasses: ['Property'], label: 'Property (range, default)', priority: 4, gap: 0,
        predicate: and(exists('$rangeMin.value'), exists('$defaultValue.value')), template: [...rangeHead, L(' = '), P('$defaultValue.value')] }],
    ['Property', { kind: 'row', metaclasses: ['Property'], label: 'Property (range)', priority: 3, gap: 0, predicate: exists('$rangeMin.value'), template: rangeHead }],
    // R-DCN-43: «coherence», the name, φ only when set, one ψ row per pattern.
    ['CoherenceConstraint', { kind: 'vertex', metaclasses: ['CoherenceConstraint'], label: 'Coherence constraint',
        shape: { ...BOX, labels: [{ position: 'top', source: L('«coherence»'), style: { fontWeight: 'normal' } }, { position: 'top', source: I('name'), style: { fontWeight: 'bold' } }] },
        fieldCompartments: [
            // P-2026-11-30-1350: φ without `self.`, as inv: (omitSelf); the ψ rows print through row views
            // (P('$condition.value')), not a value piece, and keep it.
            { id: 'phi', title: 'Pointwise', separator: true, visible: shown(exists('$pointwise.value')),
                rowFormat: { segments: [{ kind: 'literal', text: 'φ: ' }, { kind: 'value', omitSelf: true }], style: MONO }, source: { from: 'attributes', exclude: ['name'] } },
            { id: 'psi', title: 'Pattern', separator: true, rowFormat: { segments: [{ kind: 'name' }] }, source: { from: 'children', filter: kind('TrajectoryPattern') } }] }],
    ['BoundedPersistence', { kind: 'row', metaclasses: ['BoundedPersistence'], label: 'Persistence', style: MONO, gap: 0,
        template: [L('ψ: persistence('), P('$condition.value'), L(', '), P('$k.value'), L(')')] }],
    ['BoundedResponse', { kind: 'row', metaclasses: ['BoundedResponse'], label: 'Response', style: MONO, gap: 0,
        template: [L('ψ: response('), P('$trigger.value'), L(', '), P('$response.value'), L(', '), P('$k.value'), L(')')] }],
    ...['Monitor', 'BoundedPersistence', 'BoundedResponse'].map(hidden),
];

type ClassNode = { vertex: string; obj: string; name: string; mc: string; x: number; y: number; w: number; h: number; contentBottom: number; contentTop: number; contentLeft: number; contentRight: number; rowTop: number; rowBottom: number };
/** Every drawn node of the active canvas, in flow coordinates, with the bottom of its own labels and rows (relative to its top). */
const classNodes = (page: Page) => page.evaluate((root) => {
    const idl = (window as any).store.getState().idlookup;
    const vp = document.querySelector(`${root} .react-flow__viewport`) as HTMLElement | null;
    const zm = vp ? /scale\(([\d.e-]+)\)/.exec(vp.style.transform) : null; const z = zm ? +zm[1] : 1;
    return Array.from(document.querySelectorAll(`${root} .react-flow__node`)).flatMap((el) => {
        const e = el as HTMLElement;
        if (e.style.visibility === 'hidden' || getComputedStyle(e).display === 'none' || e.offsetWidth === 0) return [];
        const vertex = e.dataset.id ?? ''; const obj = idl[vertex]?.model; const o = obj && idl[obj];
        const tr = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(e.style.transform); const nr = e.getBoundingClientRect();
        const own = Array.from(e.querySelectorAll('.ir-label, .ir-row')).filter((q) => { const r = q.getBoundingClientRect(); return r.height > 0 && getComputedStyle(q).visibility !== 'hidden'; });
        const rel = (f: (r: DOMRect) => number, base: number, pick: (a: number, b: number) => number, init: number) =>
            own.reduce((m, q) => pick(m, (f(q.getBoundingClientRect()) - base) / z), init);
        const contentBottom = rel((r) => r.bottom, nr.top, Math.max, 0);
        // The extent of the own labels and rows, in flow units from the node's top-left: an overflowing box shows it.
        const contentTop = rel((r) => r.top, nr.top, Math.min, 0), contentLeft = rel((r) => r.left, nr.left, Math.min, 0);
        const contentRight = rel((r) => r.right, nr.left, Math.max, 0);
        // The rows' extent, in flow units from the node's top: a static class's height is set from it (layoutClassLevel).
        const rowRects = own.filter((q) => q.classList.contains('ir-row')).map((q) => q.getBoundingClientRect());
        const rowTop = rowRects.length ? Math.min(...rowRects.map((r) => (r.top - nr.top) / z)) : 0;
        const rowBottom = rowRects.length ? Math.max(...rowRects.map((r) => (r.bottom - nr.top) / z)) : 0;
        return [{ vertex, obj: obj ?? '', name: o?.name ?? '', mc: (o && idl[o.instanceof]?.name) ?? '', x: tr ? +tr[1] : NaN, y: tr ? +tr[2] : NaN, w: e.offsetWidth, h: e.offsetHeight, contentBottom, contentTop, contentLeft, contentRight, rowTop, rowBottom }];
    });
}, ACTIVE_PANE) as Promise<ClassNode[]>;

/** React Flow's own viewport on the flow box of the named nodes (all nodes when none named), through its store (zoom at most 1). */
async function fitFlow(page: Page, names: string[] = [], pad = 40) {
    const z = await page.evaluate(async ([root, ns, p]) => {
        const rf = document.querySelector(root as string) as any;
        const key = rf && Object.keys(rf).find((k) => k.startsWith('__reactFiber$'));
        let f = key && rf[key]; let st: any = null;
        for (let i = 0; f && i < 80 && !st; i++, f = f.return) { const v = f.memoizedProps && f.memoizedProps.value; if (v && typeof v.getState === 'function' && v.getState().panZoom) st = v; }
        if (!st) return null;
        const s = st.getState(); const idl = (window as any).store.getState().idlookup;
        const want = ns as string[];
        const nodes = (s.nodes as any[]).filter((n) => !n.hidden && (want.length === 0 || want.includes(idl[idl[n.id]?.model]?.name)));
        if (nodes.length === 0) return null;
        const wOf = (n: any) => n.measured?.width ?? n.width ?? 0; const hOf = (n: any) => n.measured?.height ?? n.height ?? 0;
        const x0 = Math.min(...nodes.map((n) => n.position.x)), y0 = Math.min(...nodes.map((n) => n.position.y));
        const x1 = Math.max(...nodes.map((n) => n.position.x + wOf(n))), y1 = Math.max(...nodes.map((n) => n.position.y + hOf(n)));
        // Fit into the part of the pane that is not covered (the properties panel overlays its right side): the
        // rightmost point, scanned from the right edge at mid height, whose top element is inside the pane.
        const pr = (rf as HTMLElement).getBoundingClientRect(); let vw = s.width;
        for (let x = pr.right - 2; x > pr.left + 40; x -= 8) { const hit = document.elementFromPoint(x, pr.top + pr.height / 2);
            if (hit && (rf as HTMLElement).contains(hit)) { vw = Math.min(s.width, x - pr.left + 2); break; } }
        const zoom = Math.min(1, vw / (x1 - x0 + 2 * (p as number)), s.height / (y1 - y0 + 2 * (p as number)));
        await s.panZoom.setViewport({ x: vw / 2 - ((x0 + x1) / 2) * zoom, y: s.height / 2 - ((y0 + y1) / 2) * zoom, zoom });
        return zoom;
    }, [ACTIVE_PANE, names, pad] as const);
    await page.waitForTimeout(900);
    return z;
}

/** Writes x, y (and a floor size when given) under the layout in force: S2's write, one TRANSACTION of SetFieldAction only (rule 12). */
async function writeLayout(page: Page, pos: Array<[string, number, number, number?, number?, boolean?]>) {
    return ev<number>(page, `
        const j = await import('/src/joiner/index.ts');
        const lk = await import('/src/components/editor-v2/viewpoint/layout/vertexLayoutAdapter.ts');
        const lay = await import('/src/components/editor-v2/viewpoint/layout/vertexLayout.ts');
        const st = w.store.getState(); const idl = st.idlookup; const key = lk.getLayoutKeyOf(st); let n = 0;
        j.TRANSACTION('fixture: DCN class level layout', () => {
            for (const [vid, x, y, ww, hh, manual] of a) { if (!idl[vid]) continue; n++;
                const patch = ww === undefined ? { x, y } : manual ? { x, y, w: ww, h: hh, isResized: true } : { x, y, w: ww, h: hh };
                const wr = lay.resolveVertexLayoutWrite(idl[vid], patch, key);
                if (wr.target === 'dictionary') { j.SetFieldAction.new(vid, 'layoutByViewpoint', { [wr.vpId]: wr.record }, '+=', false); continue; }
                for (const [k, v] of Object.entries(wr.patch)) j.SetFieldAction.new(vid, k, v, undefined, false); }
        });
        return n;`, pos, 1500);
}

/**
 * The class level of `DCN class diagram`, laid out in that viewpoint (R-LAY-14, R-DCN-44), for the crossing. TrafficLight
 * in the middle of a column as wide as the row of its three ψ constraints, which sit under it so their `context` edges
 * rise into it with nothing in between (the drone's coherence row). Each viewpoint beside or above its class, so its edge
 * runs straight and meets the viewpoint off its header band: Aspect right of the column, Mode above TrafficLight, Demand
 * left of the column above Intersection. Intersection left of the column, its ports level with TrafficLight's (the ends ns,
 * ew and intersection run straight), φ1 right-aligned under it, the types in a row at the bottom. Two passes, as for the drone:
 * every box sized to its text and the dynamic classes stacked in their viewpoint, then the places from the measured boxes.
 */
async function layoutClassLevel(page: Page, structure: Record<string, Record<string, string[]>>) {
    const X0 = 60, Y0 = 60, GAP = 120, ROW_GAP = 60, BAND = 24, PADV = 16, STACK = 24, LONG = 72, LEFT_PORTS = 6;
    const measure = async () => { await fitFlow(page); await page.waitForTimeout(SETTLE_MS); return classNodes(page); };
    const by = (ns: ClassNode[], n: string) => ns.find((x) => x.name === n);
    type Pos = [string, number, number, number?, number?, boolean?];
    const PAD = 12;
    const fits = (n: ClassNode) => n.contentTop >= 0 && n.contentLeft >= 0 && n.contentBottom <= n.h && n.contentRight <= n.w;
    const sized = (n: ClassNode, x: number, y: number): Pos => fits(n) ? [n.vertex, x, y]
        : [n.vertex, x, y, Math.ceil(Math.max(n.w, n.contentRight - Math.min(0, n.contentLeft) + 2 * PAD)),
            Math.ceil(Math.max(n.h, n.contentBottom - Math.min(0, n.contentTop) + 2 * PAD)), true];
    const vps = structure.TrafficLight;
    // Pass 1: every box sized to its text, each viewpoint's dynamic classes stacked from its future corner.
    let ns = await measure();
    const pass1: Pos[] = [];
    let ox = X0;
    for (const classes of Object.values(vps)) {
        let y = Y0 + BAND + PADV;
        for (const c of classes) { const d = by(ns, c); if (!d) continue; const p = sized(d, ox + PADV, y); pass1.push(p); y += (p[4] ?? d.h) + STACK; }
        ox += 1600;
    }
    for (const n of ns.filter((m) => !['Viewpoint', 'DynamicClass'].includes(m.mc))) { const p = sized(n, n.x, n.y); if (p.length > 3) pass1.push(p); }
    await writeLayout(page, pass1);
    ns = await measure();
    // Pass 2: the places, from the measured boxes.
    const need = (n: string) => { const b = by(ns, n); if (!b) throw new Error(`layoutClassLevel: no box for ${n}`); return b; };
    const T = need('TrafficLight'), X = need('Intersection'), fA = need('Aspect'), fM = need('Mode'), fD = need('Demand');
    // A static class shorter than its rows squeezes its title under them, with every text still inside the box (Intersection
    // with night and toggleNight at the default 60): its height is TrafficLight's header and bottom margin around its own rows.
    const XH0 = Math.max(X.h, Math.ceil(T.rowTop + (X.rowBottom - X.rowTop) + (T.h - T.rowBottom)));
    // P-2026-11-28-2025: TrafficLight taller than its text, so the six ports of its left side (Demand, ns, ew, lights, the
    // self association, ψ1, top to bottom) spread and their end labels do not stack (K-12 of the probe). The ports of a
    // side are evenly spaced (handlePosition.ts), s apart: Intersection 4 s tall, s below TrafficLight's top, puts its
    // three ports level with ports 2..4, so nsOf/ns, ewOf/ew and intersection/lights run straight.
    const TH = Math.max(T.h, XH0) + LONG, PORT = TH / (LEFT_PORTS + 1);
    const XH = Math.max(XH0, Math.round(4 * PORT));
    const cohs = ns.filter((n) => n.mc === 'CoherenceConstraint');
    const phi = cohs.filter((n) => n.name === 'exclusiveGreen'), psi = cohs.filter((n) => n.name !== 'exclusiveGreen');
    const types = ns.filter((n) => ['Enumeration', 'PrimitiveType', 'DataType'].includes(n.mc));
    const pos: Pos[] = [];
    // A `frame: 'self'` viewpoint is the box of its children; its own record gets the drawn box too (drone fixture).
    const frameAt = (f: ClassNode, classes: string[], x: number, y: number) => {
        for (const c of classes) { const d = need(c); pos.push([d.vertex, d.x + x - f.x, d.y + y - f.y]); }
        pos.push([f.vertex, x, y, f.w, f.h]);
    };
    const rowWidth = (bs: ClassNode[]) => bs.reduce((s, b) => s + b.w, 0) + ROW_GAP * Math.max(0, bs.length - 1);
    const colL = X0 + Math.max(X.w, fD.w, ...phi.map((p) => p.w)) + GAP;
    const cw = Math.max(T.w, fM.w, rowWidth(psi));
    const colR = colL + cw, cx = colL + cw / 2;
    const top = Math.max(fM.h, fD.h) + GAP;
    const cy = Y0 + top + TH / 2, xTop = cy - TH / 2 + PORT;
    pos.push([T.vertex, cx - T.w / 2, cy - TH / 2, T.w, TH, true]);
    frameAt(fM, vps.Mode, cx - fM.w / 2, cy - TH / 2 - GAP - fM.h);
    frameAt(fA, vps.Aspect, colR + GAP, cy - fA.h / 2);
    const xR = colL - GAP;
    pos.push([X.vertex, xR - X.w, xTop, X.w, XH, true]);
    frameAt(fD, vps.Demand, xR - fD.w, xTop - GAP - fD.h);
    for (const p of phi) pos.push([p.vertex, xR - p.w, xTop + XH + GAP]);
    const psiY = cy + TH / 2 + GAP;
    // ψ2 one row lower, in its slot of the row: the context edges of ψ1 and ψ3 run clear of its box (K-8 of the probe),
    // and its own edge rises through the empty slot.
    const lowY = psiY + Math.max(...psi.filter((c) => c.name !== 'servedQueue').map((c) => c.h)) + ROW_GAP;
    const yOf = (c: ClassNode) => (c.name === 'servedQueue' ? lowY : psiY);
    let x = cx - rowWidth(psi) / 2;
    for (const c of psi) { pos.push([c.vertex, x, yOf(c)]); x += c.w + ROW_GAP; }
    const bottom = Math.max(cy + fA.h / 2, ...psi.map((c) => yOf(c) + c.h), ...phi.map((p) => xTop + XH + GAP + p.h));
    x = X0;
    for (const t of types) { pos.push([t.vertex, x, bottom + GAP]); x += t.w + ROW_GAP; }
    await writeLayout(page, pos);
    ns = await measure();
    return { cy, colL, colR, nodes: ns.map((n) => ({ name: n.name, mc: n.mc, x: n.x, y: n.y, w: n.w, h: n.h })) };
}

type ObjectCensus = { active: string | null; instances: Array<{ name: string; ir: boolean; rows: string[] }>; others: string[]; overlaps: string[] };
/** What the canvas of the active pane draws for the object level: the instances with their rows, any other node, overlapping boxes. */
const objectCensus = (page: Page) => page.evaluate((root) => {
    const w = window as any; const idl = w.store.getState().idlookup;
    const instances: ObjectCensus['instances'] = []; const others: string[] = []; const boxes: Array<[string, number, number, number, number]> = [];
    for (const el of Array.from(document.querySelectorAll(`${root} .react-flow__node`)) as HTMLElement[]) {
        const obj = idl[idl[el.dataset.id ?? '']?.model]; const meta = obj && idl[obj.instanceof]?.name;
        if (meta !== 'InstanceSpecification') { others.push(`${meta}:${obj?.name}`); continue; }
        instances.push({ name: obj.name, ir: !!el.querySelector('.ir-node-content'),
            rows: Array.from(el.querySelectorAll('.ir-compartment .ir-row')).map((r) => r.textContent ?? '') });
        const m = el.style.transform.match(/translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\)/);
        if (m) boxes.push([obj.name, +m[1], +m[2], el.offsetWidth, el.offsetHeight]);
    }
    const overlaps = boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a[1] < b[1] + b[3] && b[1] < a[1] + a[3] && a[2] < b[2] + b[4] && b[2] < a[2] + a[4]).map((b) => `${a[0]}/${b[0]}`));
    return { active: w.LProject.getProject().activeViewpoint?.name ?? null, instances, others, overlaps };
}, ACTIVE_PANE) as Promise<ObjectCensus>;
/** The instances, each drawn by the IR with `rows[name]` slot rows, and nothing else on the canvas. */
const censusOk = (c: ObjectCensus, rows: Record<string, number>) => c.active === VP_OBJECT && c.others.length === 0 && c.overlaps.length === 0
    && c.instances.length === Object.keys(rows).length && c.instances.every((i) => i.ir && i.rows.length === rows[i.name]);

/** The export imported in a new page, no viewpoint picked: its object diagram as it opens. */
async function reimported(file: string, shot: string, rows: Record<string, number>) {
    const { page, errors } = await openPage(browser);
    await page.goto(`${URL}/#/allProjects`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await page.waitForTimeout(5000);
    const imported = await ev<{ id: string | null }>(page, `
        const api = await import('/src/api/persistance/projects.ts');
        const list = () => JSON.parse(localStorage.getItem('projects') || '[]');
        const before = list().length;
        await api.ProjectsApi.importFromText(a);
        for (let i = 0; i < 75 && list().length <= before; i++) await new Promise((r) => setTimeout(r, 200));
        const l = list(); return { id: l.length > before ? l[l.length - 1].id : null };`, readFileSync(file, 'utf8'), 0);
    if (!imported.id) { check('RT-1 the export opens in the UML object viewpoint', false, imported); await page.context().close(); return; }
    await page.goto(`${URL}/#/project?id=${imported.id}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await page.waitForTimeout(9000);
    await page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner { pointer-events: none !important; display: none !important; }' }).catch(() => {});
    const opened = await ev<{ model: string; objects: string[]; vertices: string[] }>(page, `
        const m = w.LProject.getProject().models.find((x) => !x.isMetamodel);
        const dm = await import('/src/components/abstract/DockManager.tsx'); await dm.default.open2(w.LPointerTargetable.fromPointer(m.id));
        const idl = w.store.getState().idlookup;
        const objects = Object.keys(idl).filter((id) => idl[id] && idl[idl[id].instanceof] && idl[idl[id].instanceof].name === 'InstanceSpecification');
        const set = new Set(objects);
        return { model: m.id, objects, vertices: Object.keys(idl).filter((id) => idl[id] && set.has(idl[id].model) && /Vertex/.test(String(idl[id].className))) };`, undefined, 8000);
    let census: ObjectCensus | null = null;
    await shootObjects(page, opened.objects, shot, opened.model, [opened.vertices[opened.vertices.length - 1] ?? null, opened.vertices[0] ?? null], async () => { census = await objectCensus(page); });
    meas('object diagram of the export', census);
    check('RT-1 the export opens in the UML object viewpoint: the three instances drawn with it, their slots as rows, no other node, no overlap',
        !!census && censusOk(census, rows) && errors.length === 0, { census, errors: errors.slice(0, 3) });
    await page.context().close();
}

// ── The scene ────────────────────────────────────────────────────────────────────────────────────────────────────

const browser = await chromium.launch();
const out: Record<string, unknown> = { url: URL, at: new Date().toISOString() };
try {
    const { page, errors } = await openPage(browser);
    await page.context().addInitScript(() => { localStorage.setItem('jjodel_welcome_3_1_1_seen', '1'); localStorage.setItem('jjodel_welcome_3_2_seen', '1'); });
    const pid = await createProject(page, PROJECT);
    await page.goto(`${URL}/#/project?id=${pid}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await page.waitForTimeout(4000);
    await page.addStyleTag({ content: '.notification-widget, .notification-content, .donation-banner { pointer-events: none !important; display: none !important; }' }).catch(() => {});

    // (1) The metamodel, Expression and Action as attribute types.
    const mm = await buildDcnMetamodel(page);
    out.metamodel = mm;
    const coreTyped = Object.fromEntries(Object.entries(mm.attrs).filter(([k]) => DCN_ATTRS.some(([o, n, t]) => `${o}.${n}` === k && (t === 'Expression' || t === 'Action'))));
    check('M-1 every Expression / Action attribute holds its core type pointer',
        Object.entries(coreTyped).every(([k, v]) => (v as { typeId: string }).typeId === TYPE_PTR[DCN_ATTRS.find(([o, n]) => `${o}.${n}` === k)![2]]), coreTyped);

    // The model, in the root form of the UML fixture.
    const statics = staticClasses();
    const shell = await buildModelShell(page);
    if (!shell.graphId) throw new Error(`no v2-flow graph: ${JSON.stringify(shell)}`);
    await ev(page, `w.LProject.getProject().models[0].name = 'crossing'; return 1;`);
    const plan = modelPlan(statics, COHERENCE);
    const ids = await buildObjects(page, shell.graphId, plan.objects);
    check('every object of the plan was created with its vertex', Object.keys(ids).length === plan.objects.length,
        { planned: plan.objects.length, made: Object.keys(ids).length, missing: plan.objects.map((o) => o[0]).filter((k) => !ids[k]) });
    await buildLinks(page, ids, plan.containment, []);
    const lostLinks = await repairContainment(page, ids, plan.containment);
    out.lostContainment = lostLinks;
    check('L-1 containment writes lost by the build, counted (a report, it never fails: the checks below judge the final state)', true, { losses: lostLinks.length, lost: lostLinks });
    await setReferences(page, ids, plan.references);
    const unnamed = await ev<string[]>(page, `const skipped = [];
        for (const [key, obj, n] of a) { const o = w.LPointerTargetable.fromPointer(obj); if (o.$name) o.$name.values = [n]; else skipped.push(key); }
        return skipped;`, plan.objects.filter((o) => ids[o[0]]).map((o) => [o[0], ids[o[0]].obj, o[2]]), 0);
    meas('objects without a name slot', unnamed);
    const attrErrors = await setAttrs(page, ids, plan.attrs);
    check('every attribute value was written', attrErrors.length === 0, attrErrors);
    out.ids = ids;
    await page.waitForTimeout(SETTLE_MS);

    // Every containment and reference of the plan, read back on the raw slots (by feature name).
    const landed = await ev<string[]>(page, `${VIEW_JS} const bad = [];
        for (const [o, f, t, k] of a) { const v = slot(o, f); if (!v || !(v.values || []).includes(t)) bad.push(k); }
        return bad;`, [...plan.containment, ...plan.references].map(([o, f, t]) => [ids[o].obj, f, ids[t].obj, `${o}.${f}->${t}`]), 0);
    check('every containment and reference of the plan is on its slot', landed.length === 0, landed);

    // A multivalued Action attribute keeps its order; an empty body stays empty; the preconditions read back as written.
    const readBack = await ev<Record<string, unknown>>(page, `${VIEW_JS} const out = {};
        for (const [k, o, f] of a) { const v = slot(o, f); out[k] = v ? (v.values || []) : null; }
        return out;`, [
        ['Green.drive.body', ids['mon_Green_drive'].obj, 'body'], ['Red.switch.body', ids['op_Red_switch'].obj, 'body'],
        ['Red.switch.pre', ids['op_Red_switch'].obj, 'pre'], ['TrafficLight.switch.pre', ids['op_TrafficLight_switch'].obj, 'pre'],
        ['TrafficLight.arrive.body', ids['op_TrafficLight_arrive'].obj, 'body'], ['Red.isCreation', ids['Red'].obj, 'isCreation'],
    ], 0);
    meas('read back', readBack);
    const green = statics[1].viewpoints![0].classes[1];
    check('M-2 the bodies keep their order (Green.drive, Red.switch), the static arrive body is empty, the preconditions and isCreation read back',
        JSON.stringify(readBack['Green.drive.body']) === JSON.stringify(green.monitors![0][1])
        && JSON.stringify(readBack['Red.switch.body']) === JSON.stringify(["self.color := 'G'", 'self.timer := 10'])
        && JSON.stringify(readBack['TrafficLight.arrive.body']) === '[]' && JSON.stringify(readBack['Red.switch.pre']) === JSON.stringify([RED_SWITCH_PRE])
        && JSON.stringify(readBack['TrafficLight.switch.pre']) === '["false"]' && JSON.stringify(readBack['Red.isCreation']) === '[true]', readBack);

    // Every stored invariant, precondition and body: does it parse.
    const storedExprs: Record<string, string> = {}; const storedActions: Record<string, string> = {};
    for (const c of statics) {
        for (const o of c.ops ?? []) { if (o.pre) storedExprs[`${c.key}.${o.name}.pre`] = o.pre; o.body.forEach((b, i) => { storedActions[`${c.key}.${o.name}[${i}]`] = b; }); }
        for (const vp of c.viewpoints ?? []) for (const d of vp.classes) {
            storedExprs[`${d.key}.invariant`] = d.inv;
            for (const o of d.ops ?? []) { if (o.pre) storedExprs[`${d.key}.${o.name}.pre`] = o.pre; o.body.forEach((b, i) => { storedActions[`${d.key}.${o.name}[${i}]`] = b; }); }
            for (const [m, body] of d.monitors ?? []) body.forEach((b, i) => { storedActions[`${d.key}.${m}[${i}]`] = b; });
        }
    }
    const parsedStored = await parseAll(page, storedExprs, storedActions);
    out.parseStored = parsedStored;
    // The bodies are a measure, as for the drone: JjEL's `parseAction` wants `self.[attribute]` targets (R-SIM-18), the
    // DCN engine compiles `self.attribute :=` itself; the runs of dcn-crossing-probe.ts judge them.
    meas('body lines through parseAction', Object.fromEntries(Object.entries(parsedStored).filter(([k]) => k.startsWith('action '))));
    check('M-3 every invariant and precondition parses as Expression',
        Object.keys(storedExprs).every((k) => parsedStored[`expr ${k}`]?.ok),
        Object.fromEntries(Object.entries(parsedStored).filter(([k, v]) => k.startsWith('expr ') && !v.ok)));
    const coherenceExprs: Record<string, string> = {};
    for (const cc of COHERENCE) {
        if (cc.pointwise !== undefined) coherenceExprs[`${cc.key}.pointwise`] = cc.pointwise;
        if (cc.pattern?.cls === 'BoundedPersistence') coherenceExprs[`${cc.key}.condition`] = cc.pattern.condition;
        if (cc.pattern?.cls === 'BoundedResponse') { coherenceExprs[`${cc.key}.trigger`] = cc.pattern.trigger; coherenceExprs[`${cc.key}.response`] = cc.pattern.response; }
    }
    const parsedCoherence = await parseAll(page, coherenceExprs, {});
    out.coherenceExprs = coherenceExprs;
    check('CC-1 the coherence expressions parse as Expression', Object.keys(coherenceExprs).every((k) => parsedCoherence[`expr ${k}`]?.ok), parsedCoherence);

    // (2) The binding: object (with featureSources), M2 ids, through mm.state.
    const mmId = await ev<string>(page, `return w.store.getState().idlookup[a].instanceof;`, shell.modelId, 0);
    const m2 = await m2Ids(page, mmId);
    const F = (k: string) => { if (!m2.f[k]) throw new Error(`no M2 feature ${k}`); return m2.f[k]; };
    const C = (k: string) => { if (!m2.cls[k]) throw new Error(`no M2 class ${k}`); return m2.cls[k]; };
    const shared = { typeReference: F('InstanceSpecification.classifier'), slotContainer: F('InstanceSpecification.slots'),
        definingFeature: F('Slot.definingFeature'), valueHolder: F('Slot.values') };
    const objectRecord = { name: 'object', ...shared, featureContainer: F('Class.ownedAttributes'),
        generalization: { via: F('Classifier.generalizations'), general: F('Generalization.general') },
        abstractFlag: F('Classifier.isAbstract'), featureType: F('TypedElement.type'), defaultValue: F('Property.defaultValue'),
        valueKinds: [
            { when: 'primitive:Boolean', create: C('LiteralBoolean'), field: F('LiteralBoolean.value') },
            { when: 'primitive:String', create: C('LiteralString'), field: F('LiteralString.value') },
            { when: 'primitive:Integer', create: C('LiteralInteger'), field: F('LiteralInteger.value') },
            { when: 'instance', create: C('InstanceValue'), field: F('InstanceValue.instance') },
        ],
        featureSources: [{ path: [F('StaticClass.viewpoints'), F('Viewpoint.classes'), F('DynamicClass.attributes')] }] };
    const binding = await ev<{ raw: string | null; decoded: { ok: boolean; errors?: string[] }; defects: unknown[] }>(page, `
        const codec = await import('/src/model/ontological/bindingCodec.ts');
        const bc = await import('/src/model/ontological/bindingCheck.ts');
        const ms = await import('/src/components/editor-v2/sim/metamodelSketch.ts');
        w.LPointerTargetable.fromPointer(a.mm).state = { [codec.ONTO_BINDINGS_KEY]: codec.encodeOntoBindings({ v: 1, bindings: a.records }) };
        await new Promise((r) => setTimeout(r, 600));
        const idl = w.store.getState().idlookup; const s = idl[a.mm]._state; const raw = s ? s[codec.ONTO_BINDINGS_KEY] ?? null : null;
        const decoded = codec.decodeOntoBindings(raw);
        const defects = decoded.ok ? bc.checkBindings(decoded.value.bindings, ms.sketchOfMetamodel(idl, a.mm)).defects : [];
        return { raw, decoded: { ok: decoded.ok, errors: decoded.ok ? undefined : decoded.errors }, defects };`,
        { mm: mmId, records: [objectRecord] }, 400);
    out.binding = { objectRecord, ...binding };
    check('B-1 the record object, with featureSources, is in the metamodel bag and decodes', !!binding.raw && binding.decoded.ok, binding.decoded);
    check('B-2 checkBindings on the object record: zero defects', binding.decoded.ok && binding.defects.length === 0, binding.defects);
    // The dcn roles under the «Dynamic classification» profile, as the roles dialog's Apply writes them (drone fixture).
    const roleIds = {
        simStaticClass: C('StaticClass'), simViewpoints: F('StaticClass.viewpoints'), simDynamicClasses: F('Viewpoint.classes'),
        simInvariant: F('DynamicClass.invariant'), simPrecondition: F('Operation.pre'), simRedefines: F('Operation.redefines'),
        simMonitor: F('DynamicClass.monitors'), simOverlapping: F('Viewpoint.isOverlapping'), simComplete: F('Viewpoint.isComplete'),
        simCoherence: C('CoherenceConstraint'), simCoherenceContext: F('CoherenceConstraint.context'),
        simCoherencePointwise: F('CoherenceConstraint.pointwise'), simCoherencePattern: F('CoherenceConstraint.pattern'),
        simPersistenceCondition: F('BoundedPersistence.condition'), simPersistenceBound: F('BoundedPersistence.k'),
        simResponseTrigger: F('BoundedResponse.trigger'), simResponseResponse: F('BoundedResponse.response'), simResponseBound: F('BoundedResponse.k'),
    };
    const roleLists = { simOperation: [F('Class.ownedOperations'), F('DynamicClass.operations')], simBody: [F('Operation.body'), F('Monitor.body')] };
    const roles = await ev<{ keys: string[]; stc: unknown; ontoKept: boolean }>(page, `
        const pc = await import('/src/model/simulation/profileCodec.ts'); const sp = await import('/src/model/simulation/simProfiles.ts');
        const rc = await import('/src/model/simulation/roleCatalog.ts'); const dr = await import('/src/model/simulation/dcn/dcnRoles.ts');
        const patch = { simProfile: pc.encodeProfile(sp.systemProfile('dynamicClassification')), ...a.ids };
        for (const [k, v] of Object.entries(a.lists)) patch[k] = rc.encodeRoleValues(v);
        w.LPointerTargetable.fromPointer(a.mm).state = patch;
        await new Promise((r) => setTimeout(r, 600));
        const raw = w.store.getState().idlookup[a.mm]._state || {};
        return { keys: Object.keys(raw).sort(), stc: dr.dcnStcFromRoles(raw), ontoKept: !!raw.ontoBindings };`,
        { mm: mmId, ids: roleIds, lists: roleLists }, 400);
    out.roles = roles;
    check('R-1 the dcn roles resolve (dcnStcFromRoles) and the bindings stay in the bag', roles.stc !== null && roles.ontoKept, { stc: roles.stc, keys: roles.keys });

    // The coherence constraints as the reader returns them (kinds, texts, k; the context by name), against the plan.
    const coherenceRead = await ev<{ constraints: unknown[]; defects: unknown[] } | null>(page, `
        const dr = await import('/src/model/simulation/dcn/dcnRoles.ts'); const dp = await import('/src/components/editor-v2/problems/dcnToProblems.ts');
        const idl = w.store.getState().idlookup; const stc = dr.dcnStcFromRoles(idl[a.mm]._state || {}); if (!stc) return null;
        const r = dr.dcnCoherenceFromRoles(stc, dp.dcnReadView(idl, a.model));
        return { defects: r.defects, constraints: r.constraints.map((c) => { const { id: _c, ...p } = c.pattern || {};
            return { name: c.name, context: c.context && idl[c.context] ? idl[c.context].name : c.context, pointwise: c.pointwise, pattern: c.pattern ? p : null }; }) };`,
        { mm: mmId, model: shell.modelId }, 0);
    const coherenceExpected = COHERENCE.map((cc) => ({ name: cc.key, context: cc.context, pointwise: cc.pointwise ?? null,
        pattern: !cc.pattern ? null : cc.pattern.cls === 'BoundedPersistence' ? { kind: 'persistence', condition: cc.pattern.condition, k: cc.pattern.k }
            : { kind: 'response', trigger: cc.pattern.trigger, response: cc.pattern.response, k: cc.pattern.k } }));
    out.coherence = coherenceRead;
    check('CC-2 dcnCoherenceFromRoles returns the four constraints with their contexts, kinds, texts and k', JSON.stringify(coherenceRead?.constraints) === JSON.stringify(coherenceExpected), { read: coherenceRead?.constraints, expected: coherenceExpected });
    check('CC-3 dcnCoherenceFromRoles reports no defect', coherenceRead !== null && coherenceRead.defects.length === 0, coherenceRead?.defects);

    // Model objects (roots, then contained), names by id.
    const census = await ev<{ objects: string[]; names: Record<string, string> }>(page, `${VIEW_JS}
        const objects = []; const seen = new Set(); const q = [...(idl[a].objects || [])];
        while (q.length) { const id = q.shift(); const o = idl[id]; if (seen.has(id) || !o || o.className !== 'DObject') continue; seen.add(id); objects.push(id);
            for (const vid of o.features || []) for (const c of (idl[vid] && idl[vid].values) || []) if (typeof c === 'string' && idl[c] && idl[c].className === 'DObject') q.push(c); }
        const names = {}; for (const id of objects) names[id] = idl[id].name;
        return { objects, names };`, shell.modelId, 0);
    const nameOf = (id: string) => census.names[id] ?? id;
    check('the census reaches every object of the plan', Object.values(ids).every((x) => census.objects.includes(x.obj)), { census: census.objects.length, planned: plan.objects.length });

    const reader = (body: string, arg: unknown) => ev<any>(page, `${VIEW_JS} const br = await import('/src/model/ontological/bindingReader.ts');
        const codec = await import('/src/model/ontological/bindingCodec.ts');
        const b = codec.decodeOntoBindings(idl[a.mm]._state[codec.ONTO_BINDINGS_KEY]).value.bindings.find((x) => x.name === 'object');
        ${body}`, { mm: mmId, ...(arg as object) }, 0);

    // instantiableClassifiers: the two static classes, never a DynamicClass (R-DCN-10).
    const inst = (await reader(`return br.instantiableClassifiers(view, b, a.objects);`, { objects: census.objects }) as string[]).map(nameOf);
    check('B-3 instantiableClassifiers offers Intersection and TrafficLight, no DynamicClass',
        JSON.stringify([...inst].sort()) === JSON.stringify(['Intersection', 'TrafficLight']), { inst });

    // featureClosure at class level: own attributes, then the class-owned ends (R-DCN-24); no dynamic class owns an attribute.
    const closureOf = async (key: string) => {
        const r = await reader(`return br.featureClosure(view, b, a.c);`, { c: ids[key].obj }) as { features: string[]; cycles: string[][]; dormantOwner?: Record<string, string> };
        return { features: r.features.map(nameOf), cycles: r.cycles, dormantOwner: Object.fromEntries(Object.entries(r.dormantOwner ?? {}).map(([f, o]) => [nameOf(f), nameOf(o)])) };
    };
    const closures = { Intersection: await closureOf('Intersection'), TrafficLight: await closureOf('TrafficLight') };
    out.closures = closures;
    const lightOwn = ['color', 'timer', 'queue', 'fault', 'intersection', 'opposite'];
    check('C-1 featureClosure(Intersection): night, then the ends ns and ew; none dormant',
        JSON.stringify(closures.Intersection.features) === JSON.stringify(['night', 'ns', 'ew']) && Object.keys(closures.Intersection.dormantOwner).length === 0, closures.Intersection);
    check('C-2 featureClosure(TrafficLight): color, timer, queue, fault, then the ends intersection and opposite; none dormant',
        JSON.stringify(closures.TrafficLight.features) === JSON.stringify(lightOwn) && Object.keys(closures.TrafficLight.dormantOwner).length === 0, closures.TrafficLight);

    // The conformance validator on the class-level model.
    const conformanceOf = () => ev<{ status: string; n: number; violations: Array<{ objectName: string; violationType: string; severity: string; message: string; meta: string | null }> }>(page, `
        const cv = await import('/src/model/conformance/ConformanceValidator.ts'); const idl = w.store.getState().idlookup;
        const p = w.LProject.getProject(); const m = p.models.find((x) => x.id === a.model); const mm = p.metamodels.find((x) => x.id === a.mm);
        const r = cv.validateConformance(m, mm);
        return { status: r.status, n: r.violations.length, violations: r.violations.map((v) => ({ objectName: v.objectName, violationType: v.violationType, severity: v.severity,
            message: v.message, meta: v.objectId && idl[v.objectId] && idl[idl[v.objectId].instanceof] ? idl[idl[v.objectId].instanceof].name : null })) };`,
        { model: shell.modelId, mm: mmId }, 0);
    const conformance = await conformanceOf();
    out.conformance = conformance;
    for (const v of conformance.violations) meas('conformance problem', v);
    check('V-2 conformance clean on the class level, the coherence constraints included', conformance.status === 'conformant' && conformance.n === 0, conformance.violations);

    // R-DCN-38: the class level in `DCN class diagram`, ontoLevel class, laid out in it and active in the export.
    const vpDcn = await buildViewpoint(page, VP_DCN_CLASS, DCN_CLASS_VIEWS);
    check('CV-1 every view of the DCN class diagram viewpoint is built (CLASS_VIEWS imported, then the DCN views)',
        vpDcn.made.length === DCN_CLASS_VIEWS.length && vpDcn.made.every((m) => !/:undefined$/.test(m)), { n: vpDcn.made.length, of: DCN_CLASS_VIEWS.length });
    const dcnInvalid = await ev<Array<[string, unknown]>>(page, `
        const v = await import('/src/components/editor-v2/viewpoint/ir/irValidate.ts'); const idl = w.store.getState().idlookup; const res = [];
        for (const id of Object.keys(idl).filter((k) => idl[k]?.ir && idl[k].viewpoint === a)) { const r = v.validateIR(id, idl[id].ir); if (!r.ok) res.push([idl[id].name, r.error]); }
        return res;`, vpDcn.vpId, 0);
    check('CV-2 validateIR accepts every view of the DCN class diagram', dcnInvalid.length === 0, dcnInvalid);
    const dcnLevel = await ev<unknown>(page, `w.LPointerTargetable.fromPointer(a).state = { ontoLevel: 'class' };
        await new Promise((r) => setTimeout(r, 600)); return w.store.getState().idlookup[a]._state?.ontoLevel ?? null;`, vpDcn.vpId, 0);
    check('CV-3 the DCN class diagram declares ontoLevel class', dcnLevel === 'class', dcnLevel);
    await pickViewpoint(page, VP_DCN_CLASS);
    const structureDcn = Object.fromEntries(statics.map((c) => [c.key, Object.fromEntries((c.viewpoints ?? []).map((vp) => [vp.key, vp.classes.map((d) => d.key)]))]));
    const laidDcn = await layoutClassLevel(page, structureDcn);
    meas('DCN class level layout', laidDcn);
    const boxOf = (n: string) => laidDcn.nodes.find((m) => m.name === n);
    const insideBox = (a?: { x: number; y: number; w: number; h: number }, b?: { x: number; y: number; w: number; h: number }) => !!a && !!b
        && a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.w <= b.x + b.w + 0.5 && a.y + a.h <= b.y + b.h + 0.5;
    const nested = Object.values(structureDcn).flatMap((vps) => Object.entries(vps).flatMap(([vp, cs]) =>
        cs.map((c) => [c, vp, insideBox(boxOf(c), boxOf(vp))])));
    const tops = laidDcn.nodes.filter((n) => ['StaticClass', 'Viewpoint', 'Enumeration', 'PrimitiveType', 'DataType', 'CoherenceConstraint'].includes(n.mc));
    const clashes = tops.flatMap((a, i) => tops.slice(i + 1).filter((b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.5
        && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.5).map((b) => `${a.name}/${b.name}`));
    check('CV-4 the class level laid out: every dynamic class inside its viewpoint, no two top-level boxes (viewpoints included) overlapping',
        nested.every((r) => r[2] === true) && clashes.length === 0, { nested: nested.filter((r) => r[2] !== true), clashes });
    await setTheme(page, 'light');
    await page.waitForTimeout(SETTLE_MS);
    await shoot(page, 'dcn-crossing-class-level-light.png', true, 2);

    // Export of the class level.
    await saveScene(page, EXPORT_FILE);
    const file = process.env.GV_SAVE ? `${process.env.GV_SAVE.replace(/\/$/, '')}/${EXPORT_FILE}` : null;
    check('EX-1 the project is exported with the class level', !!file && existsSync(file), { file });
    // The object level below is made on the abstract syntax, as for the drone.
    await pickAbstractSyntax(page);
    await page.waitForTimeout(SETTLE_MS);

    // The dcn checks on the class level: computed (dcnInputOf, checkDcnWellFormedness) and read from the registry.
    const dcnRead = () => ev<{ input: boolean; diagnostics: Array<{ rule: string; element: string; message: string }> | null; registry: { owned: number; readable: boolean; active: unknown[] } }>(page, `
        ${REGISTRY_JS} const dp = await import('/src/components/editor-v2/problems/dcnToProblems.ts');
        const wf = await import('/src/model/dcn/dcnWellFormedness.ts'); const idl = w.store.getState().idlookup;
        const input = dp.dcnInputOf(idl, a); const diags = input ? wf.checkDcnWellFormedness(input) : null;
        return { input: !!input, diagnostics: diags && diags.map((d) => ({ rule: d.rule, element: idl[d.element] ? idl[d.element].name : d.element, message: d.message })),
            registry: owned('dcn', a) };`, shell.modelId, 0);
    const dcnClass = await dcnRead();
    out.dcnClassLevel = dcnClass;
    check('D-1 zero dcn problems on the class level (computed and in the registry)',
        dcnClass.input && (dcnClass.diagnostics ?? []).length === 0 && dcnClass.registry.active.length === 0, dcnClass);

    // The object level through the R-OI surfaces: S2 `instantiate` per instance.
    const INSTANCES: Array<[string, string]> = [['x1', 'Intersection'], ['ns', 'TrafficLight'], ['ew', 'TrafficLight']];
    const made: Record<string, { instance: string | null; ok: boolean; slots: number; values: number; problems: string[] }> = {};
    for (const [i, [name, cls]] of INSTANCES.entries()) {
        made[name] = await ev<typeof made[string]>(page, `const ins = await import('/src/components/editor-v2/hooks/instantiate.ts');
            const get = (id) => w.store.getState().idlookup[id]; const rec = ins.objectRecord(get, a.model);
            const r = await ins.instantiate(a.cls, rec, () => ({ x: a.x, y: a.y }));
            if (r.instance) { const o = w.LPointerTargetable.fromPointer(r.instance); if (o.$name) o.$name.values = [a.name]; }
            return { instance: r.instance, ok: r.ok, slots: r.slots.length, values: r.values.length, problems: r.problems };`,
            { model: shell.modelId, cls: ids[cls].obj, name, x: 60 + i * 420, y: 3400 }, 800);
    }
    meas('instantiate', made);
    out.instantiate = made;
    check('O-1 instantiate made every instance with no problem', INSTANCES.every(([n]) => made[n].ok && !!made[n].instance), made);
    const instOf = (n: string) => made[n].instance!;

    // The links: one InstanceValue per end slot S2 made, by the host's create primitive (S2's default write).
    const slotWrites: Array<[string, string, string, Record<string, unknown>]> = [
        ['x1', 'end_NS_ns', 'InstanceValue', { instance: instOf('ns') }], ['x1', 'end_EW_ew', 'InstanceValue', { instance: instOf('ew') }],
        ['ns', 'end_Control_intersection', 'InstanceValue', { instance: instOf('x1') }], ['ew', 'end_Control_intersection', 'InstanceValue', { instance: instOf('x1') }],
        ['ns', 'end_Opposite_opposite', 'InstanceValue', { instance: instOf('ew') }], ['ew', 'end_Opposite_opposite', 'InstanceValue', { instance: instOf('ns') }],
    ];
    const written = await ev<string[]>(page, `const ca = await import('/src/components/editor-v2/hooks/createAdapter.ts');
        const idl = () => w.store.getState().idlookup; const errs = [];
        const featureValue = (o, n) => { for (const vid of (idl()[o] && idl()[o].features) || []) { const v = idl()[vid]; if (v && idl()[v.instanceof] && idl()[v.instanceof].name === n) return v; } return null; };
        for (const [inst, feature, metaclass, seed] of a.writes) {
            const slot = ((featureValue(inst, 'slots') || {}).values || []).find((s) => ((featureValue(s, 'definingFeature') || {}).values || []).includes(feature));
            if (!slot) { errs.push('no slot of ' + feature + ' on ' + inst); continue; }
            const r = ca.createInstance(a.model, metaclass, slot, 'values', seed);
            if (!r.ok) errs.push(feature + ': ' + r.reason);
            await new Promise((res) => setTimeout(res, 700));
        }
        return errs;`, { model: shell.modelId, writes: slotWrites.map(([n, f, m, seed]) => [instOf(n), ids[f].obj, m, seed]) }, 800);
    check('O-2 every link was written into its slot', written.length === 0, written);

    // «Sync slots» on every instance (R-OI-9).
    const synced = await ev<Record<string, unknown>>(page, `const ins = await import('/src/components/editor-v2/hooks/instantiate.ts');
        const get = (id) => w.store.getState().idlookup[id]; const out = {};
        for (const [n, id] of a.insts) { const rec = ins.instanceObjectRecord(get, a.model, id);
            const r = rec ? await ins.syncSlots(id, rec) : null; out[n] = r ? { ok: r.ok, slots: r.slots.length, problems: r.problems } : 'no object record'; }
        return out;`, { model: shell.modelId, insts: INSTANCES.map(([n]) => [n, instOf(n)]) }, 0);
    meas('Sync slots', synced);
    await page.waitForTimeout(SETTLE_MS + 1500);

    // The slots of every instance: defining feature, value metaclass and value, in slot order.
    const slotsOf = await ev<Record<string, Array<{ feature: string; values: Array<[string, unknown]> }>>>(page, `${VIEW_JS} const out = {};
        for (const [n, id] of a) {
            out[n] = ((slot(id, 'slots') || {}).values || []).map((s) => ({
                feature: (idl[((slot(s, 'definingFeature') || {}).values || [])[0]] || {}).name,
                values: ((slot(s, 'values') || {}).values || []).map((v) => { const vv = slot(v, 'value') || slot(v, 'instance');
                    const x = vv && (vv.values || [])[0]; return [idl[idl[v].instanceof].name, idl[x] ? idl[x].name : x]; }),
            }));
        }
        return out;`, INSTANCES.map(([n]) => [n, instOf(n)]), 0);
    out.slots = slotsOf;
    for (const [n] of INSTANCES) meas(`slots of ${n}`, slotsOf[n]);
    const held = Object.fromEntries(INSTANCES.map(([n]) => [n, Object.fromEntries(slotsOf[n].map((x) => [x.feature, x.values]))]));
    const lightHeld = (other: string) => ({ color: [['InstanceValue', 'R']], timer: [['LiteralInteger', 0]], queue: [['LiteralInteger', 0]],
        fault: [['LiteralBoolean', false]], intersection: [['InstanceValue', 'x1']], opposite: [['InstanceValue', other]] });
    const expectedHeld = { x1: { night: [['LiteralBoolean', false]], ns: [['InstanceValue', 'ns']], ew: [['InstanceValue', 'ew']] }, ns: lightHeld('ew'), ew: lightHeld('ns') };
    check('O-3 S2 synthesized the closure of each class with its defaults (both red, timers and queues 0, fault and night false), the links in the end slots',
        JSON.stringify(slotsOf.x1.map((s) => s.feature)) === JSON.stringify(['night', 'ns', 'ew'])
        && ['ns', 'ew'].every((n) => JSON.stringify(slotsOf[n].map((s) => s.feature)) === JSON.stringify(lightOwn))
        && JSON.stringify(held) === JSON.stringify(expectedHeld), { held, expectedHeld });

    // Zero instantiation findings on every instance: computed (detectInstantiationProblems) and in the registry.
    const instProblems = await ev<{ findings: unknown[]; onInstances: Record<string, unknown[]>; registry: { owned: number; readable: boolean; active: unknown[] } }>(page, `
        ${REGISTRY_JS} const ip = await import('/src/components/editor-v2/problems/instantiationToProblems.ts');
        const lookup = w.store.getState().idlookup; const get = (id) => (Object.prototype.hasOwnProperty.call(lookup, id) ? lookup[id] : undefined);
        const findings = ip.detectInstantiationProblems(get, a.model).map((f) => ({ kind: f.kind, severity: f.severity, instance: f.instance && lookup[f.instance] ? lookup[f.instance].name : f.instance, description: f.description }));
        const onInstances = {}; for (const [n, id] of a.insts) onInstances[n] = reg.getNodeProblemsSnapshot(id).filter((p) => p.kind === 'instantiation' && p.resolvedAt === undefined).map((p) => p.title + ': ' + p.description);
        return { findings, onInstances, registry: owned('instantiation', a.model) };`, { model: shell.modelId, insts: INSTANCES.map(([n]) => [n, instOf(n)]) }, 0);
    out.instantiationProblems = instProblems;
    check('O-5 zero instantiation problems on every instance (no orphan, no missing), computed and in the registry',
        instProblems.findings.length === 0 && Object.values(instProblems.onInstances).every((x) => x.length === 0) && instProblems.registry.active.length === 0, instProblems);

    // The dcn checks again, with the instances in the model; conformance with the object level.
    const dcnObjects = await dcnRead();
    out.dcnObjectLevel = dcnObjects;
    const conformanceObjects = await conformanceOf();
    out.conformanceObjects = conformanceObjects;
    for (const v of conformanceObjects.violations) meas('conformance problem left', v);
    check('D-2 zero dcn problems with the object level (computed and in the registry)',
        dcnObjects.input && (dcnObjects.diagnostics ?? []).length === 0 && dcnObjects.registry.active.length === 0, dcnObjects);
    check('V-3 conformance clean with the object level', conformanceObjects.status === 'conformant' && conformanceObjects.n === 0, conformanceObjects.violations);

    // The object diagram, light theme, in the UML object viewpoint (R-DCN-29), active in the export.
    await setTheme(page, 'light');
    await page.waitForTimeout(SETTLE_MS);
    mkdirSync(CROPS, { recursive: true });
    const laid = await layoutObjectLevel(page, INSTANCES.map(([n], i): [string, number, number?] => [instOf(n), 60 + i * 700]), 2600);
    meas('object level laid out', { objects: laid.objects.length, vertices: laid.vertices });
    await page.waitForTimeout(SETTLE_MS);
    const vpObject = await buildViewpoint(page, VP_OBJECT, OBJECT_VIEWS);
    check('O-7 every view of the UML object viewpoint is built', vpObject.made.length === OBJECT_VIEWS.length && vpObject.made.every((m) => !/:undefined$/.test(m)), vpObject.made);
    await pickViewpoint(page, VP_OBJECT);
    await page.waitForTimeout(SETTLE_MS);
    // x1 above, the two lights side by side under it.
    const grid = await layoutObjectLevel(page, [[instOf('x1'), 330, 2600], [instOf('ns'), 60, 2960], [instOf('ew'), 600, 2960]], 2600, false);
    meas('object level laid out in the UML object viewpoint', { objects: grid.objects.length, vertices: grid.vertices });
    await page.waitForTimeout(SETTLE_MS);
    const rowsOf = Object.fromEntries(INSTANCES.map(([n]) => [n, slotsOf[n].length]));
    let drawn: ObjectCensus | null = null;
    await shootObjects(page, grid.objects, `${OUT}/dcn-crossing-objects-light.png`, shell.modelId, [grid.last, grid.first], async () => { drawn = await objectCensus(page); });
    meas('object diagram', drawn);
    out.objectDiagram = drawn;
    check('O-8 the object diagram uses the UML object viewpoint: the three instances drawn with it, their slots as rows, no other node, no overlap', !!drawn && censusOk(drawn, rowsOf), { drawn, rowsOf });
    await saveScene(page, EXPORT_OBJECTS_FILE);
    const fileObjects = process.env.GV_SAVE ? `${process.env.GV_SAVE.replace(/\/$/, '')}/${EXPORT_OBJECTS_FILE}` : null;
    check('EX-2 the project is exported with the object level', !!fileObjects && existsSync(fileObjects), { file: fileObjects });
    if (fileObjects && existsSync(fileObjects)) await reimported(fileObjects, `${OUT}/dcn-crossing-objects-reimported-light.png`, rowsOf);

    out.errors = errors.slice(0, 20);
    meas('page errors', errors.slice(0, 5));
    await page.context().close();
} finally {
    out.checks = { pass, fail };
    writeFileSync(`${OUT}/dcn-crossing.json`, JSON.stringify(out, null, 2));
    meas('json', `${OUT}/dcn-crossing.json`);
    await browser.close();
}
console.log(`DONE pass=${pass} fail=${fail}`);
process.exit(fail === 0 ? 0 : 1);
