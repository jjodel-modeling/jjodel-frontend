/**
 * bindingCheck — whether a binding can be read against a metamodel (R-OI-2, R-OI-7; discovery 2026-10-20 §3.1,
 * §3.7, slice S1). The `bindingCompat` pattern: a pure judge over a `MetamodelSketch`, no store.
 *
 * Every bound element (an id of a role, of a part of the generalization, of a value kind) gets a graded verdict
 * (P-2026-11-28-1200, decision 4): `ok`, `warn` (the services read the role through it, but some instances fall
 * outside it), `incompatible` (they cannot). A finding is one per element, its grade the worst of its rules, its
 * message theirs. The rules are the simulation's (bindingCompat.ts: owner, reference type, containment, attribute
 * type), applied with the catalog's contexts and targets (ontoCatalog.ts):
 * - sort: every id exists in the sketch and has a sort its role allows, else it is incompatible and no other rule runs;
 * - owner: a feature is declared on the lineage of its role's context class, the instance, classifier, feature, slot,
 *   generalization or literal class derived from the bound references (`ONTO_CLASS_ROLES`); on a proper subclass of it,
 *   or on a class with a common concrete descendant, it warns; else it is incompatible. A context not derivable (its
 *   reference unbound or of the wrong sort) skips the rule. This covers what two equality checks did before (the type
 *   reference and the slot container share the instance class; the defining feature is owned by the slot class);
 * - reference type: the general end of the generalization, and its direct form, lead to the classifier class; the
 *   defining feature to the feature class; a wider type warns, an unrelated one is incompatible;
 * - containment: the slot container is a composition (the catalog's `composition`), else it warns;
 * - data type: the abstract flag is a boolean attribute; potency, feature potency, lower and upper an integer one (a
 *   decimal type warns). Visibility's type is not judged: the sketch records an enumeration-typed attribute's type as
 *   the bare enumerator id, which it does not list, so an enumeration cannot be told from any other pointer.
 * Per record, still incompatible as before:
 * - the three slot roles (slot container, defining feature, value holder) all come or none does (R-OI-7), so a record
 *   may bind the type reference alone; the value kinds are a parameter of the service now (decision 6), judged where a
 *   record still carries them;
 * - each path of `featureSources` (R-DCN-10) is a list of references, the type of hop i owns hop i+1 or inherits it,
 *   and, when the record has a defining feature, the type of the last hop conforms to the type that feature points to;
 * - with `featurePotency` the owner of the feature container conforms to the owner of the type reference (else a
 *   classifier has no type, and no feature is ever due more than one level below it); `featurePotency` together with
 *   `featureSources` is a defect until a front gives the pair a meaning.
 * Across records: a name is held once.
 * The value kinds as a parameter (P-2026-11-28-2352): `checkBindings(bindings, sketch, params)` judges the kinds of the
 * parameters once, on the record that holds the value holder (`object` first), and no record's own; parameters with no
 * kinds leave each record its own (as `valueKindsOf` reads them). Every kind so judged, each failure incompatible:
 * - its `create` a class, its field a feature of that class (the owner rule, the derived role `literalValue` in the
 *   context of the literal class), as a record's kinds are judged;
 * - one `literalValue` per literal class: a second kind on one `create` with another field is a defect;
 * - one kind per `when`: a second is a defect, every reader takes the first;
 * - the literal class is concrete and a kind of the type of the value holder (when it is a reference to a class).
 * Without `params` the function is what it was: a record's kinds get the first rule only.
 *
 * `checkBinding` returns the incompatible findings, `gradeBinding` every finding. `checkBindings` keeps the
 * incompatible ones in `defects` (so `ok` means what it meant), the warnings apart, and the checkability of the whole
 * binding, as the simulation's (R-SIM-48): not checkable when a finding is incompatible, or a record fits no shape of
 * the catalog, or misses an item of its shape's closure; with warnings when a finding warns; checkable otherwise.
 *
 * `checkLevels` judges the M1 objects of a model instead, over the reader's view (R-OI-26..28): every type cycle, once,
 * as an error; with `featurePotency`, every feature whose potency is below 1 or above its classifier's potency, which is
 * never due, as a warning. Its findings are data for the caller to word and anchor.
 *
 * Wording (P-2026-11-29-1146): a message names elements as a reader of the metamodel does, a class by its name, a
 * feature as `Owner.feature`, a path as its steps joined by dots, never by id. A rule that fails against a derived class
 * role names the derivation (`the classifier class of this record is X (the type of Type reference = Y)`), and the row
 * the class is read from gets one warning listing the rows that fail with it, unless it has an incompatible finding of
 * its own: the failing rows already make the record not checkable, the warning only says where they come from.
 *
 * Defects are data and block nothing (R-VAL-4): the caller shows them.
 *
 * Pure: the imports are the simulation's verdict rules and sketch types, the reader's functions and the catalog.
 */

import { SKETCH_TYPE } from '../simulation/profileBinder';
import type { MetamodelSketch, SketchAttribute, SketchReference } from '../simulation/profileBinder';
import { Index, attributeTypeRule, containmentRule, ownerRule, referenceTypeRule } from '../simulation/bindingCompat';
import type { CandidateVerdict, Issue } from '../simulation/bindingCompat';
import type { CheckabilityStatus } from '../simulation/simProfiles';
import type { OntoBinding, OntoParameters, OntoValueKind } from './bindingCodec';
import { clabjectPotency, featurePotencyOf, typeChain, type OntoReadView } from './bindingReader';
import {
    ONTO_CATALOG, ONTO_CLASS_ROLES, ONTO_FEATURE_ROLES, ONTO_RECORDS, isOntoRoleId, ontoRole, rolesOfGroup, shapeOf, missingOf,
    type OntoClassRole, type OntoElementSort, type OntoRequiredItem, type OntoRoleId, type OntoShapeId, type OntoTarget,
} from './ontoCatalog';

/** The grade of a finding: an element with none is `ok`. */
export type BindingGrade = Exclude<CandidateVerdict['verdict'], 'ok'>;

export interface BindingDefect {
    /** The record's name. */
    binding: string;
    /** The role at fault, `name` for the duplicate. */
    role: string;
    message: string;
    /** Set by this module on every finding (P-2026-11-28-1200); absent reads as `incompatible`. */
    grade?: BindingGrade;
    /** The row of the finding, a part of a value kind of the parameters (`valueKinds.<i>.create`), where the checker
     *  knows it (P-2026-11-28-2352): two kinds may share an id, so the message alone does not tell the row. */
    path?: string;
}

/** The checkability of a binding (R-SIM-48, decision 4): its status, and per record its shape and what it misses. */
export interface OntoCheckability {
    status: CheckabilityStatus;
    records: { binding: string; shape: OntoShapeId | null; missing: OntoRequiredItem[] }[];
}

export interface BindingVerdict {
    ok: boolean;
    /** The incompatible findings. */
    defects: BindingDefect[];
    /** The findings that warn (P-2026-11-28-1200); set by `checkBindings`. */
    warnings?: BindingDefect[];
    checkability?: OntoCheckability;
}

/** A finding of `checkLevels`; every id is an M1 id. */
export type LevelFinding =
    /** A type cycle, as the ids around it, the first one repeated at the end (R-OI-27). */
    | { kind: 'type-cycle'; severity: 'error'; cycle: string[] }
    /** A feature of `classifier` that is never due (R-OI-26): its potency is below 1 or above the classifier's. */
    | { kind: 'potency'; severity: 'warning'; classifier: string; feature: string; potency: number; classifierPotency: number };

type Sort = OntoElementSort;

/** The slot group of the catalog: all or none (R-OI-7). */
const SLOT_ROLES = rolesOfGroup('slots');

/** What a part of the catalog asks of the element bound to it. */
interface ElementRule {
    readonly sorts: readonly Sort[];
    readonly context: OntoClassRole | null;
    readonly target: OntoTarget | null;
    readonly composition?: boolean;
}

/** A derived class role of a record: the class, and the bound reference it is read from. */
interface DerivedClass {
    readonly cls: string;
    /** The reference whose owner or type the class is. */
    readonly ref: string;
}

/** The class roles a record derives from its bound references (the literal class is per value kind). */
function classRolesOf(ix: Index, binding: OntoBinding): Partial<Record<OntoClassRole, DerivedClass>> {
    const out: Partial<Record<OntoClassRole, DerivedClass>> = {};
    for (const [role, { from, end }] of Object.entries(ONTO_CLASS_ROLES) as Array<[OntoClassRole, typeof ONTO_CLASS_ROLES[OntoClassRole]]>) {
        if (end === 'class') continue;
        const [r, part] = from.split('.');
        const value = part ? (binding[r] as Record<string, unknown> | undefined)?.[part] : binding[r];
        const ref = typeof value === 'string' ? ix.references.get(value) : undefined;
        const cls = ref && (end === 'owner' ? ref.owner : ref.type);
        if (ref && cls && ix.classes.has(cls)) out[role] = { cls, ref: ref.id };
    }
    return out;
}

/** The dialog label of a role or of a part of one: `Type reference`, `General`. */
function pathLabel(path: string): string {
    const [r, part] = path.split('.');
    if (!isOntoRoleId(r)) return path;
    const d = ontoRole(r);
    return (part ? d.parts?.[part]?.label : d.label) ?? path;
}

/** How a message names where a derived class comes from: `the type of Type reference = Enumeration.ownedLiterals`. */
function originWording(ix: Index, role: OntoClassRole, d: DerivedClass): string {
    const { from, end } = ONTO_CLASS_ROLES[role];
    return `the ${end} of ${pathLabel(from)} = ${ix.name(d.ref)}`;
}

/** `a reference`, `an attribute`, `a class`. */
const aSort = (s: Sort): string => (s === 'attribute' ? 'an attribute' : `a ${s}`);

/** The sort of `id` in the sketch, `null` when it is not there. */
function sortIn(ix: Index, id: string): Sort | null {
    return ix.references.has(id) ? 'reference' : ix.attributes.has(id) ? 'attribute' : ix.classes.has(id) ? 'class' : null;
}

/** Judges one element against a rule: one finding, the worst grade, the messages in rule order. `literal` is the class
 *  a value kind creates; `extra` holds issues of the caller's (the value-kind checks), added after the sort. */
type Judge = (role: string, path: string, id: string | undefined, rule: ElementRule, literal?: string, extra?: readonly Issue[]) => void;

/** Per row a derived class is read from (`typeReference`, `generalization.via`): the rows whose rules fail against it,
 *  by label, and the classes it derives for them, in the order met (P-2026-11-29-1146). */
type Blame = Map<string, { rows: string[]; classes: Array<[OntoClassRole, DerivedClass]> }>;

function judgeOf(ix: Index, cx: Partial<Record<OntoClassRole, DerivedClass>>, name: string, findings: BindingDefect[], blame?: Blame): Judge {
    const { attributes, references } = ix;
    const sentence = (why: string) => `${why}.`;
    return (role, path, id, rule, literal, extra = []) => {
        if (id === undefined) return;
        // A part of the generalization carries its row: the message names elements, not the id the row holds.
        const at = path.startsWith('generalization.') ? { path } : {};
        const defect = (message: string) => findings.push({ binding: name, role, message, grade: 'incompatible', ...at });
        const sort = sortIn(ix, id);
        if (sort === null) return void defect('The bound element is not in the metamodel: it was deleted, or it belongs to another one.');
        if (!rule.sorts.includes(sort)) return void defect(`${ix.name(id)} is ${aSort(sort)}, the role needs ${rule.sorts.map(aSort).join(' or ')}.`);
        const issues: Issue[] = [];
        /** A failure against the derived class `against`: blamed on the row it is read from. */
        const blamed = (against: OntoClassRole, d: DerivedClass) => {
            const from = ONTO_CLASS_ROLES[against].from;
            if (!blame || from === path) return;
            const entry = blame.get(from) ?? { rows: [], classes: [] };
            if (!entry.rows.includes(pathLabel(path))) entry.rows.push(pathLabel(path));
            if (!entry.classes.some(([r]) => r === against)) entry.classes.push([against, d]);
            blame.set(from, entry);
        };
        if (sort !== 'class') {
            const f = (references.get(id) ?? attributes.get(id)) as SketchReference | SketchAttribute;
            const derived = rule.context && rule.context !== 'literal' ? cx[rule.context] : undefined;
            const owner = rule.context === 'literal' ? literal : derived?.cls;
            if (owner && rule.context) {
                const issue = ownerRule(ix, f, owner);
                const declared = `${ix.name(f.id)} is declared on ${ix.name(f.owner)}`;
                if (issue && derived && rule.context !== 'literal') {
                    const label = ONTO_CLASS_ROLES[rule.context].label;
                    const origin = originWording(ix, rule.context, derived);
                    if (issue.verdict === 'warn') issues.push({ verdict: 'warn', why: `${sentence(issue.why)} ${ix.name(owner)} is the ${label} of this record, ${origin}.` });
                    else {
                        issues.push({ verdict: 'incompatible', why: `${declared}; the ${label} of this record is ${ix.name(owner)} (${origin}), which is not a kind of ${ix.name(f.owner)}.` });
                        blamed(rule.context, derived);
                    }
                } else if (issue) {
                    issues.push(issue.verdict === 'warn' ? { verdict: 'warn', why: sentence(issue.why) }
                        : { verdict: 'incompatible', why: `${declared}; this value kind creates ${ix.name(owner)}, which is not a kind of ${ix.name(f.owner)}.` });
                }
            }
            const push = (issue: Issue | null) => { if (issue) issues.push({ verdict: issue.verdict, why: sentence(issue.why) }); };
            if (sort === 'reference') {
                const r = f as SketchReference;
                if (rule.composition) push(containmentRule(ix, r, true));
                // The target class of a role that defines it (the type reference defines the classifier) is not judged.
                const target = rule.target !== null && rule.target in ONTO_CLASS_ROLES ? rule.target as OntoClassRole : undefined;
                const values = target && ONTO_CLASS_ROLES[target].from !== path ? cx[target] : undefined;
                const issue = target && values ? referenceTypeRule(ix, r, values.cls) : null;
                if (target && values && issue) {
                    issues.push({ verdict: issue.verdict, why: `${issue.why} (the ${ONTO_CLASS_ROLES[target].label} of this record, ${originWording(ix, target, values)}).` });
                    if (issue.verdict === 'incompatible') blamed(target, values);
                }
            } else {
                const a = f as SketchAttribute;
                if (rule.target === 'boolean' && a.type !== SKETCH_TYPE.boolean) push({ verdict: 'incompatible', why: `${ix.name(a.id)} is not a boolean attribute` });
                if (rule.target === 'integer') push(attributeTypeRule(ix, a, 'intAttribute'));
            }
        }
        issues.push(...extra);
        if (issues.length === 0) return;
        const grade: BindingGrade = issues.some(i => i.verdict === 'incompatible') ? 'incompatible' : 'warn';
        findings.push({ binding: name, role, message: issues.map(i => i.why).join(' '), grade, ...at });
    };
}

/** The warning on each row a derived class is read from, listing the rows that fail against it (P-2026-11-29-1146);
 *  none on a row with an incompatible finding of its own. */
function blameFindings(ix: Index, name: string, findings: readonly BindingDefect[], blame: Blame): BindingDefect[] {
    const out: BindingDefect[] = [];
    for (const [from, { rows, classes }] of blame) {
        const role = from.split('.')[0];
        const at = from.includes('.') ? { path: from } : {};
        if (findings.some(f => f.grade === 'incompatible' && f.role === role && (f.path ?? f.role) === from)) continue;
        const makes = classes.map(([r, d]) => `${ix.name(d.cls)} the ${ONTO_CLASS_ROLES[r].label}`).join(' and ');
        const n = rows.length;
        out.push({
            binding: name, role, grade: 'warn', ...at,
            message: `${n} ${n === 1 ? 'row depends' : 'rows depend'} on this choice and ${n === 1 ? 'fails' : 'fail'}: ${rows.join(', ')}. `
                + `${ix.name(classes[0][1].ref)} makes ${makes}.`,
        });
    }
    return out;
}

/** Every finding of one record against the sketch, graded; the name clash is `checkBindings`'s. */
export function gradeBinding(binding: OntoBinding, sketch: MetamodelSketch): BindingDefect[] {
    return gradeRecord(binding, sketch, true);
}

/** `gradeBinding`, with the record's own value kinds judged or not (`checkBindings` with parameters judges them apart). */
function gradeRecord(binding: OntoBinding, sketch: MetamodelSketch, withKinds: boolean): BindingDefect[] {
    const findings: BindingDefect[] = [];
    const defect = (role: string, message: string) => findings.push({ binding: binding.name, role, message, grade: 'incompatible' });
    const ix = new Index(sketch);
    const { classes, references } = ix;
    const cx = classRolesOf(ix, binding);
    const blame: Blame = new Map();
    const judge = judgeOf(ix, cx, binding.name, findings, blame);
    const sortOf = (id: string): Sort | null => sortIn(ix, id);

    // The roles in catalog order, the generalization's parts in their order, then the value kinds.
    for (const d of ONTO_CATALOG) {
        if (d.value === 'id') judge(d.id, d.id, binding[d.id] as string | undefined, d);
        else if (d.value === 'generalization' && binding.generalization) {
            const g = binding.generalization as Record<string, unknown>;
            const parts = g.direct !== undefined ? ['direct'] : ['via', 'general'];
            for (const p of parts) {
                const part = d.parts?.[p];
                if (part) judge(d.id, `${d.id}.${p}`, g[p] as string | undefined, part);
            }
        }
    }
    const kindParts = ontoRole('valueKinds').parts ?? {};
    // Each finding of a kind carries its row (P-2026-11-29-1146), as the kinds of the parameters do.
    const at = (from: number, path: string) => { for (let i = from; i < findings.length; i++) findings[i].path = path; };
    (withKinds ? binding.valueKinds ?? [] : []).forEach((kind, i) => {
        let from = findings.length;
        judge('valueKinds', 'valueKinds.create', kind.create, kindParts.create);
        at(from, `valueKinds.${i}.create`);
        from = findings.length;
        judge('valueKinds', 'valueKinds.field', kind.field, kindParts.field, classes.has(kind.create) ? kind.create : undefined);
        at(from, `valueKinds.${i}.field`);
    });

    const present = SLOT_ROLES.filter(r => binding[r] !== undefined);
    if (present.length > 0 && present.length < SLOT_ROLES.length) {
        const absent = SLOT_ROLES.filter(r => binding[r] === undefined);
        defect('slotRoles', `The slot roles come together or not at all; missing: ${absent.map(pathLabel).join(', ')}.`);
    }

    const typeRef = references.get(binding.typeReference);
    const definingFeature = binding.definingFeature !== undefined ? references.get(binding.definingFeature) : undefined;
    const conforms = (id: string, superId: string): boolean => ix.isKind(id, superId);
    const name = (id: string): string => ix.name(id);
    (binding.featureSources ?? []).forEach(({ path }, i) => {
        // A path as its steps joined by dots: the first as `Owner.feature`, the others by name; a step not there is `?`.
        const steps = path.map((id, j) => {
            const f = references.get(id) ?? ix.attributes.get(id);
            return f ? (j === 0 ? name(f.id) : f.name) : ix.classes.has(id) ? name(id) : '?';
        });
        const at = `Feature source ${i + 1} (${steps.join('.')})`;
        const hops = path.map((id, j) => {
            const sort = sortOf(id);
            if (sort === null) defect('featureSources', `${at}: step ${j + 1} is not in the metamodel.`);
            else if (sort !== 'reference') defect('featureSources', `${at}: step ${j + 1}, ${name(id)}, is ${aSort(sort)}; a path needs references.`);
            return references.get(id);
        });
        for (let j = 0; j + 1 < hops.length; j++) {
            const hop = hops[j], nextHop = hops[j + 1];
            if (hop && nextHop && !conforms(hop.type, nextHop.owner)) {
                defect('featureSources', `${at}: ${name(nextHop.id)} is declared on ${name(nextHop.owner)}, which ${name(hop.type)} (the type of ${name(hop.id)}) neither is nor inherits.`);
            }
        }
        const lastHop = hops[hops.length - 1];
        if (lastHop && definingFeature && !conforms(lastHop.type, definingFeature.type)) {
            defect('featureSources', `${at}: ${name(lastHop.id)} holds ${name(lastHop.type)}, the defining feature ${name(definingFeature.id)} points to ${name(definingFeature.type)}.`);
        }
    });

    const featureContainer = binding.featureContainer !== undefined ? references.get(binding.featureContainer) : undefined;
    if (binding.featurePotency !== undefined && featureContainer && typeRef && !conforms(featureContainer.owner, typeRef.owner)) {
        defect('featurePotency', `The feature container ${name(featureContainer.id)} is declared on ${name(featureContainer.owner)}, which is no ${name(typeRef.owner)} (the instance class of this record, the owner of Type reference = ${name(typeRef.id)}): a classifier has no type, so no feature is due more than one level below it.`);
    }
    if (binding.featurePotency !== undefined && binding.featureSources !== undefined) {
        defect('featurePotency', 'A feature potency and feature sources together have no meaning yet: one of the two goes.');
    }
    return [...findings, ...blameFindings(ix, binding.name, findings, blame)];
}

/** The incompatible findings of one record against the sketch: see the module comment. */
export function checkBinding(binding: OntoBinding, sketch: MetamodelSketch): BindingDefect[] {
    return gradeBinding(binding, sketch).filter(d => d.grade !== 'warn');
}

/** The level findings on the M1 objects `objectIds` under `binding`: see the module comment. */
export function checkLevels(view: OntoReadView, binding: OntoBinding, objectIds: readonly string[]): LevelFinding[] {
    const findings: LevelFinding[] = [];
    const seenCycles = new Set<string>();
    for (const id of objectIds) {
        const { cycle } = typeChain(view, binding, id);
        if (cycle === null) continue;
        const key = [...new Set(cycle)].sort().join('\u0000');
        if (seenCycles.has(key)) continue;
        seenCycles.add(key);
        findings.push({ kind: 'type-cycle', severity: 'error', cycle });
    }
    if (binding.featurePotency === undefined || binding.featureContainer === undefined) return findings;
    for (const classifier of objectIds) {
        const features = view.referenceTargets(classifier, binding.featureContainer);
        if (features.length === 0) continue;
        const classifierPotency = clabjectPotency(view, binding, classifier);
        for (const feature of features) {
            const potency = featurePotencyOf(view, binding, feature);
            if (potency < 1 || potency > classifierPotency) findings.push({ kind: 'potency', severity: 'warning', classifier, feature, potency, classifierPotency });
        }
    }
    return findings;
}

/** The checkability of `bindings` given their graded findings: see the module comment. */
export function checkabilityOf(bindings: readonly OntoBinding[], defects: readonly BindingDefect[], warnings: readonly BindingDefect[]): OntoCheckability {
    const records = bindings.map(b => {
        const shape = shapeOf(b);
        return { binding: b.name, shape: shape?.id ?? null, missing: shape ? missingOf(shape, b) : [] };
    });
    const broken = bindings.length === 0 || defects.length > 0 || records.some(r => r.shape === null || r.missing.length > 0);
    return { status: broken ? 'notCheckable' : warnings.length > 0 ? 'warnings' : 'checkable', records };
}

/** The derived role the field of a value kind binds (ontoCatalog.ts): its sorts, and the literal class as context. */
const LITERAL_VALUE = ONTO_FEATURE_ROLES.literalValue;

/** Every finding of a value-kind table, on the record `name`, whose value holder is `holder`: see the module comment. */
function gradeKinds(ix: Index, kinds: readonly OntoValueKind[], name: string, holder: string | undefined): BindingDefect[] {
    const findings: BindingDefect[] = [];
    const judge = judgeOf(ix, {}, name, findings);
    const parts = ontoRole('valueKinds').parts ?? {};
    const field: ElementRule = { ...parts.field, sorts: LITERAL_VALUE.sorts, context: LITERAL_VALUE.context };
    const holderRef = holder !== undefined ? ix.references.get(holder) : undefined;
    const holderType = holderRef && ix.classes.has(holderRef.type) ? holderRef.type : undefined;
    const no = (why: string): Issue => ({ verdict: 'incompatible', why });
    const kindOfWhen = new Map<string, OntoValueKind>();
    const valueOf = new Map<string, OntoValueKind>();
    const at = (from: number, path: string) => { for (let i = from; i < findings.length; i++) findings[i].path = path; };
    kinds.forEach((kind, i) => {
        const cls = ix.classes.get(kind.create);
        const onCreate: Issue[] = [];
        if (cls?.abstract) onCreate.push(no(`${ix.name(kind.create)} is abstract: no value of the kind ${kind.when} can be created.`));
        if (cls && holderType && !ix.isKind(kind.create, holderType)) {
            onCreate.push(no(`${ix.name(kind.create)} is no ${ix.name(holderType)}, the type of the value holder ${ix.name(holder as string)}: a slot cannot hold it.`));
        }
        const first = kindOfWhen.get(kind.when);
        if (first) onCreate.push(no(`${ix.name(kind.create)}: the kind ${kind.when} is given twice, first to ${ix.name(first.create)}; every reader takes the first.`));
        else kindOfWhen.set(kind.when, kind);
        let from = findings.length;
        judge('valueKinds', 'valueKinds.create', kind.create, parts.create, undefined, onCreate);
        at(from, `valueKinds.${i}.create`);

        const onField: Issue[] = [];
        const held = cls ? valueOf.get(kind.create) : undefined;
        if (held && held.field !== kind.field) {
            onField.push(no(`${ix.name(kind.field)}: ${ix.name(kind.create)} holds its literal value in ${ix.name(held.field)} already (the kind ${held.when}); a literal class has one.`));
        } else if (cls && !held) valueOf.set(kind.create, kind);
        from = findings.length;
        judge('valueKinds', 'valueKinds.field', kind.field, field, cls ? kind.create : undefined, onField);
        at(from, `valueKinds.${i}.field`);
    });
    return findings;
}

/** The records' findings, their value kinds judged from `params`: see the module comment. */
function gradeWithParameters(bindings: readonly OntoBinding[], sketch: MetamodelSketch, params: OntoParameters): BindingDefect[] {
    const ix = new Index(sketch);
    const records = bindings.flatMap(b => gradeRecord(b, sketch, false));
    if (params.valueKinds === undefined) return [...records, ...bindings.flatMap(b => gradeKinds(ix, b.valueKinds ?? [], b.name, b.valueHolder))];
    const holder = bindings.find(b => b.name === ONTO_RECORDS[0] && b.valueHolder !== undefined) ?? bindings.find(b => b.valueHolder !== undefined);
    return [...records, ...gradeKinds(ix, params.valueKinds, holder?.name ?? bindings[0]?.name ?? ONTO_RECORDS[0], holder?.valueHolder)];
}

/**
 * The verdict on a list of records: each one's incompatible findings, then a defect for every name held more than
 * once; the warnings apart; the checkability of the whole. With `params`, the value kinds are the parameters'.
 */
export function checkBindings(bindings: readonly OntoBinding[], sketch: MetamodelSketch, params?: OntoParameters | null): BindingVerdict {
    const graded = params ? gradeWithParameters(bindings, sketch, params) : bindings.flatMap(b => gradeBinding(b, sketch));
    const defects = graded.filter(d => d.grade !== 'warn');
    const warnings = graded.filter(d => d.grade === 'warn');
    const seen = new Set<string>();
    for (const b of bindings) {
        if (seen.has(b.name)) defects.push({ binding: b.name, role: 'name', message: `The name ${b.name} is held by an earlier record.`, grade: 'incompatible' });
        seen.add(b.name);
    }
    return { ok: defects.length === 0, defects, warnings, checkability: checkabilityOf(bindings, defects, warnings) };
}
